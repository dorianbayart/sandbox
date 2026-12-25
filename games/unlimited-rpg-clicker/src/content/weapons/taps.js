import { distance, nearest } from '../../core/math.js';
import { isAutomatic, isDriven, repeated } from './helpers.js';

const SPARK_REACH = 200;
const ECHO_DELAY = 0.25;

/** What the taps of the player do, or what taps in their place. */
export const TAPS = {
  conductor: {
    max: 3,
    at: (rank) => ({ count: 2 * rank, share: 0.75 }),
    onTapHit(game, { count, share }, target, amount) {
      const from = { x: target.x, y: target.y };
      game
        .enemiesWithin(target, SPARK_REACH)
        .filter((enemy) => enemy !== target)
        .sort((a, b) => distance(a, target) - distance(b, target))
        .slice(0, count)
        .forEach((enemy) => {
          game.emit('bolt', { from, to: { x: enemy.x, y: enemy.y } });
          game.damage(enemy, amount * share);
        });
    },
  },

  echo: {
    max: 4,
    at: (rank) => ({ share: 0.75 * rank }),
    onTapHit(game, { share }, enemy, amount) {
      game.schedule(ECHO_DELAY, () => game.damage(enemy, amount * share));
    },
  },

  quake: {
    max: 4,
    fits: isAutomatic,
    at: (rank) => ({ radius: 55 + 10 * rank, share: 0.3 + 0.3 * rank }),
    onTapHit(game, { radius, share }, enemy, amount) {
      game.blast(enemy, radius, amount * share, { except: enemy });
    },
  },

  /** Leaves the shots to the player and to the interceptor. */
  ghost: {
    max: 4,
    fits: isAutomatic,
    at: (rank) => ({ perSecond: 3 * rank, interval: 1 / (3 * rank) }),
    onUpdate: repeated((game) => {
      const enemy = nearest(game.enemies, game.tank);
      game.emit('explosion', { x: enemy.x, y: enemy.y, radius: 16 });
      game.strike(enemy, game.stat('click'));
    }),
  },

  pulse: {
    max: 4,
    fits: isDriven,
    at: (rank) => ({ interval: 5, share: 0.05 + 0.1 * rank }),
    onUpdate: repeated((game, { interval, share }) => {
      const { x, y } = game.tank;
      game.mode.onTap(game);
      game.blast({ x, y }, 110, game.firepower * interval * share);
    }),
  },
};
