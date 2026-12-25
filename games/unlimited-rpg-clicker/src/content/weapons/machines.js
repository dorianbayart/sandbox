import { angleTo, clamp, distance, nearest, TAU } from '../../core/math.js';
import { GADGETS } from '../gadgets.js';
import { isDriven, repeated, targetFrom, thickOf } from './helpers.js';

const DRONES = { orbit: 36, spin: 1.1 };
const SAWS = { spin: 1.6, closest: 45, pause: 0.35 }; // seconds before the same enemy is cut again
const BOMBS = { gap: 75, delay: 0.7, rhythm: 0.12 };

/** `count` gadgets around the tank, evenly spread on a circle that turns. */
const escort = (game, typeId, count, { orbit, spin }) => {
  const team = game.gadgets.filter(({ type }) => type === GADGETS[typeId]);
  while (team.length < count) team.push(game.deploy(typeId));
  team.forEach((gadget, i) => {
    const angle = game.time * spin + (TAU * i) / count;
    gadget.x = game.tank.x + Math.cos(angle) * orbit;
    gadget.y = game.tank.y + Math.sin(angle) * orbit;
  });
  return team;
};

const shootFrom = (game, { x, y }, target, damage) => game.launch('pellet', { x, y, angle: angleTo({ x, y }, target), damage, life: 1 });

/** What fights on its own. */
export const MACHINES = {
  drones: {
    max: 4,
    at: (rank) => ({ count: rank, share: 0.35, interval: 0.5 }),
    onUpdate(game, weapon, dt) {
      const { count, share, interval, state } = weapon;
      const range = game.stat('range');
      state.wait = (state.wait ?? interval) - dt;
      const fires = state.wait <= 0;
      if (fires) state.wait = interval;
      for (const drone of escort(game, 'drone', count, DRONES)) {
        const target = targetFrom(game, drone, range);
        drone.angle = target ? angleTo(drone, target) : game.tank.aim;
        if (target && fires) shootFrom(game, drone, target, game.firepower * share * interval);
      }
    },
  },

  saws: {
    max: 4,
    at: (rank) => ({ count: 1 + rank, share: 0.4 }),
    onUpdate(game, { count, share, state }, dt) {
      const { tank } = game;
      const enemy = nearest(game.enemies, tank);
      const orbit = enemy ? clamp(distance(enemy, tank), SAWS.closest, game.stat('range')) : SAWS.closest;
      state.orbit = (state.orbit ?? orbit) + (orbit - (state.orbit ?? orbit)) * Math.min(1, 4 * dt);
      state.cuts ??= new WeakMap(); // enemy -> when it was last cut
      for (const saw of escort(game, 'saw', count, { spin: SAWS.spin, orbit: state.orbit })) {
        for (const enemy of [...game.enemies]) {
          if (distance(saw, enemy) > saw.type.radius + enemy.radius) continue;
          if (game.time - (state.cuts.get(enemy) ?? -Infinity) < SAWS.pause) continue;
          state.cuts.set(enemy, game.time);
          game.damage(enemy, game.firepower * share);
        }
      }
    },
  },

  boomerang: {
    max: 4,
    at: (rank) => ({ interval: 3, share: 0.15 + 0.15 * rank }),
    onUpdate: repeated((game, { interval, share }) => {
      const { tank } = game;
      const angle = angleTo(tank, nearest(game.enemies, tank));
      game.launch('boomerang', { angle, damage: game.firepower * interval * share, reach: game.stat('range') * 1.4, pierce: Infinity });
    }),
  },

  lightning: {
    max: 4,
    at: (rank) => ({ interval: 1.5, count: 2 + rank, share: 0.2 + 0.05 * rank }),
    onUpdate: repeated((game, { interval, count, share }) => {
      const { tank } = game;
      const targets = game.enemies
        .filter((enemy) => distance(enemy, tank) < game.stat('range') * 1.2 + enemy.radius)
        .sort((a, b) => distance(a, tank) - distance(b, tank))
        .slice(0, count);
      let from = { x: tank.x, y: tank.y };
      for (const enemy of targets) {
        const to = { x: enemy.x, y: enemy.y };
        game.emit('bolt', { from, to });
        game.damage(enemy, game.firepower * interval * share);
        from = to;
      }
    }),
  },

  missiles: {
    max: 4,
    at: (rank) => ({ interval: 4, count: 1 + rank, share: 0.25 }),
    onUpdate: repeated((game, { interval, count, share }) => {
      for (let i = 0; i < count; i++) {
        const angle = game.tank.aim + (i - (count - 1) / 2) * 0.9;
        const target = game.enemies[Math.floor(game.rng() * game.enemies.length)];
        game.launch('missile', { angle, target, damage: game.firepower * interval * share });
      }
    }),
  },

  mortar: {
    max: 4,
    at: (rank) => ({ interval: 3, radius: 65 + 10 * rank, share: 0.2 + 0.1 * rank }),
    onUpdate: repeated((game, { interval, radius, share }) => {
      const { x, y } = thickOf(game, radius);
      game.deploy('beacon', { x, y, life: 0.6, radius, damage: game.firepower * interval * share });
    }),
  },

  bombing: {
    max: 4,
    at: (rank) => ({ interval: 9, count: 3 + 2 * rank, share: 0.35 }),
    onUpdate: repeated((game, { interval, count, share }) => {
      const { x, y } = thickOf(game, BOMBS.gap);
      const angle = game.rng() * TAU;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * BOMBS.gap;
        game.deploy('beacon', {
          x: x + Math.cos(angle) * offset,
          y: y + Math.sin(angle) * offset,
          life: BOMBS.delay + i * BOMBS.rhythm,
          radius: BOMBS.gap,
          damage: game.firepower * interval * share,
        });
      }
    }),
  },

  sentry: {
    max: 4,
    at: (rank) => ({ interval: 12, seconds: 10, share: 0.35 + 0.2 * rank }),
    onUpdate: repeated((game, { seconds, share }) => {
      const { x, y } = game.tank;
      game.deploy('sentry', { x, y, life: seconds, share });
    }),
  },

  vortex: {
    max: 4,
    at: (rank) => ({ interval: 9 - rank, radius: 120 + 20 * rank, share: 0.15 + 0.1 * rank }),
    onUpdate: repeated((game, { interval, radius, share }) => {
      const { x, y } = thickOf(game, radius);
      game.deploy('vortex', { x, y, life: 2, radius, damage: game.firepower * interval * share });
    }),
  },

  charges: {
    max: 4,
    fits: isDriven,
    at: (rank) => ({ interval: 2, radius: 55 + 5 * rank, share: 0.35 + 0.15 * rank }),
    onUpdate: repeated((game, { interval, radius, share }) => {
      const { x, y } = game.tank;
      game.deploy('charge', { x, y, life: 16, radius, damage: game.firepower * interval * share });
    }),
  },
};
