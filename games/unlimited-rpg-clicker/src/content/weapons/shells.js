import { angleGap, angleTo, distance, nearest, TAU, turnTowards } from '../../core/math.js';
import { hasLineOfFire } from '../../core/navigation.js';
import { push } from '../../core/world.js';
import { isDriven } from './helpers.js';

const SIGHT = { range: 260, every: 0.1 }; // of a homing shell that has no target yet

/** The enemy that asks for the smallest turn: a shell that is well aimed must not go for another one. */
const preyOf = (game, shot) => {
  const turnTo = (enemy) => Math.abs(angleGap(shot.angle, angleTo(shot, enemy)));
  return game.enemies
    .filter((enemy) => distance(enemy, shot) < SIGHT.range && !shot.hit.has(enemy) && hasLineOfFire(game.world, shot, enemy, shot))
    .reduce((best, enemy) => (best && turnTo(best) <= turnTo(enemy) ? best : enemy), null);
};

/**
 * What the shells do on their way and when they hit. `shot.isMain` is false for the ones that a weapon added:
 * they do not break up nor bounce to someone else again, or there would be no end to it.
 */
export const SHELLS = {
  piercing: { max: 2, at: (rank) => ({ pierce: 2 * rank }) },

  bouncing: { max: 3, at: (rank) => ({ pierce: 1, bounces: rank, bounceBonus: 0.5 }) },

  homing: {
    max: 3,
    at: (rank) => ({ turn: 4 * rank, shellBonus: 0.15 * rank }),
    onShellFly(game, { turn }, shot, dt) {
      if (!shot.prey || shot.prey.hp <= 0 || shot.hit.has(shot.prey)) {
        if (game.time < (shot.looksAt ?? 0)) return;
        shot.looksAt = game.time + SIGHT.every;
        shot.prey = preyOf(game, shot);
      }
      if (shot.prey) shot.angle = turnTowards(shot.angle, angleTo(shot, shot.prey), turn * dt);
    },
  },

  ricochet: {
    max: 4,
    at: (rank) => ({ jumps: rank, share: 0.6 }),
    onShellHit(game, { jumps, share }, shot, enemy) {
      const jump = shot.isMain ? 1 : (shot.jump ?? Infinity);
      if (jump > jumps) return;
      const next = nearest(game.enemies.filter((other) => !shot.hit.has(other)), enemy);
      if (!next) return;
      const { x, y } = enemy;
      game.launch('shell', { x, y, angle: angleTo(enemy, next), damage: shot.damage * share, hit: new Set(shot.hit), jump: jump + 1 });
    },
  },

  fragments: {
    max: 4,
    at: (rank) => ({ count: 2 + rank, share: 0.4 }),
    onShellHit(game, { count, share }, shot, { x, y }) {
      if (!shot.isMain) return;
      for (let i = 0; i < count; i++) {
        const angle = shot.angle + (TAU * (i + 0.5)) / count;
        game.launch('pellet', { x, y, angle, damage: shot.damage * share, hit: new Set(shot.hit) });
      }
    },
  },

  explosive: {
    max: 4,
    at: (rank) => ({ radius: 50 + 10 * rank, share: 0.2 + 0.2 * rank }),
    onShellHit(game, { radius, share }, shot, enemy) {
      if (shot.isMain) game.blast(enemy, radius, shot.damage * share, { except: enemy });
    },
  },

  frost: {
    max: 4,
    at: (rank) => ({ slow: Math.min(0.8, 0.2 + 0.1 * rank), weakness: 0.15 * rank, seconds: 2 }),
    onShellHit(game, { slow, weakness, seconds }, shot, enemy) {
      enemy.frost = { slow, weakness, left: seconds };
    },
  },

  burn: {
    max: 4,
    at: (rank) => ({ share: 0.2 * rank, seconds: 3 }),
    onShellHit(game, { share, seconds }, shot, enemy) {
      enemy.burn = { wait: 0.5, ...enemy.burn, perSecond: game.firepower * share, left: seconds };
    },
  },

  execute: {
    max: 3,
    at: (rank) => ({ below: 0.1 + 0.05 * rank }),
    onShellHit(game, { below }, shot, enemy) {
      const limit = enemy.type.boss ? below / 2 : below;
      if (enemy.hp > 0 && enemy.hp < enemy.maxHp * limit) game.damage(enemy, enemy.hp, { crit: true });
    },
  },

  precision: {
    max: 4,
    at: (rank) => ({ chance: 0.08 * rank, factor: 4 }),
    onShellHit(game, { chance, factor }, shot, enemy) {
      if (game.rng() < chance) game.damage(enemy, shot.damage * (factor - 1), { crit: true });
    },
  },

  knockback: {
    max: 3,
    fits: isDriven,
    at: (rank) => ({ length: 5 * rank, shellBonus: 0.1 * rank }),
    onShellHit(game, { length }, shot, enemy) {
      if (!enemy.type.boss) push(game.world, enemy, shot.angle, length);
    },
  },
};
