import { distance } from '../../core/math.js';
import { gapToSegment } from '../../core/world.js';
import { isCrowded, oneShotIn } from './helpers.js';

const BURST_DELAY = 0.07;
const PELLET_SPREAD = 0.9; // radians, from one side to the other
const RAIL_WIDTH = 8;

/** What leaves the tank when it fires. */
export const BARRELS = {
  twin: { max: 3, weight: 0.7, at: (rank) => ({ front: rank }) },
  allRound: { max: 2, fits: isCrowded, at: (rank) => ({ sides: rank, rear: rank }) },

  buckshot: {
    max: 4,
    at: (rank) => ({ every: 3, pellets: 3 + 2 * rank, share: 0.5 }),
    onFire: oneShotIn((game, { pellets, share }) => {
      for (let i = 0; i < pellets; i++) {
        const angle = game.tank.aim + PELLET_SPREAD * (i / (pellets - 1) - 0.5);
        game.launch('pellet', { angle, damage: game.stat('damage') * share });
      }
    }),
  },

  burst: {
    max: 4,
    at: (rank) => ({ chance: Math.min(1, 0.2 * rank) }),
    onFire(game, { chance }) {
      if (game.rng() < chance) game.schedule(BURST_DELAY, () => game.fireBarrels());
    },
  },

  overdrive: {
    max: 5,
    at: (rank) => ({ bonus: 0.2 * rank }),
    onFire(game, { bonus }) {
      game.tank.reload /= 1 + bonus;
    },
  },

  heavy: {
    max: 4,
    at: (rank) => ({ every: 6, factor: 2 + 2 * rank, through: 1 + rank }),
    onFire: oneShotIn((game, { factor, through }) => {
      game.launch('heavyShell', { damage: game.stat('damage') * factor, pierce: through });
    }),
  },

  rail: {
    max: 4,
    at: (rank) => ({ every: 5, factor: 1 + rank }),
    onFire: oneShotIn((game, { factor }) => {
      const { tank, world } = game;
      const length = world.width + world.height;
      const end = { x: tank.x + Math.cos(tank.aim) * length, y: tank.y + Math.sin(tank.aim) * length };
      game.emit('beam', { from: { x: tank.x, y: tank.y }, to: end });
      const pierced = game.enemies.filter((enemy) => gapToSegment(enemy, tank, end) < enemy.radius + RAIL_WIDTH / 2);
      pierced.sort((a, b) => distance(a, tank) - distance(b, tank));
      for (const enemy of pierced) game.damage(enemy, game.stat('damage') * factor);
    }),
  },
};
