import { TAU } from '../../core/math.js';

const OVERLOAD = { radius: 90, cannon: 5, delay: 0.12 };

/** What happens when an enemy is destroyed. */
export const KILLS = {
  overload: {
    max: 4,
    at: (rank) => ({ chance: 0.05 + 0.1 * rank, cannon: OVERLOAD.cannon }),
    onKill(game, { chance, cannon }, { x, y }) {
      if (game.rng() >= chance) return;
      game.schedule(OVERLOAD.delay, () => game.blast({ x, y }, OVERLOAD.radius, game.stat('damage') * cannon));
    },
  },

  fury: {
    max: 4,
    at: (rank) => ({ bonus: 0.06 + 0.04 * rank, seconds: 4, limit: 0.25 + 0.25 * rank }),
    onKill(game, { state, bonus, seconds, limit }) {
      const { rage = 0, until = 0 } = state;
      state.rage = Math.min(limit, (game.time < until ? rage : 0) + bonus);
      state.until = game.time + seconds;
    },
    onFire(game, { state }) {
      if (game.time < state.until) game.tank.reload /= 1 + state.rage;
    },
  },

  fireworks: {
    max: 4,
    at: (rank) => ({ chance: 0.15 + 0.15 * rank, count: 8, share: 0.8 }),
    onKill(game, { chance, count, share }, { x, y }) {
      if (game.rng() >= chance) return;
      for (let i = 0; i < count; i++) {
        game.launch('pellet', { x, y, angle: (TAU * i) / count, damage: game.stat('damage') * share });
      }
    },
  },
};
