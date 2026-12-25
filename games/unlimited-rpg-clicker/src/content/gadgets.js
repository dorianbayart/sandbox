import { angleTo, distance, moveTowards } from '../core/math.js';
import { targetFrom } from './weapons/helpers.js';

const SENTRY = { interval: 0.4, range: 200 };
const VORTEX = { pull: 110, core: 14 };

/**
 * What the weapons put on the field: { x, y, life, age } and whatever their weapon gives them.
 * update(game, gadget, dt): what it does each step. onEnd(game, gadget): when its time is up.
 * spin: radians per second, only for the eye.
 */
export const GADGETS = {
  drone: { sprite: 'drone', pixel: 2 },
  saw: { sprite: 'saw', pixel: 2, radius: 11, spin: 14 },

  /** Marks the place where a bomb is about to fall. */
  beacon: {
    sprite: 'beacon',
    pixel: 2,
    spin: 3,
    onEnd: (game, { x, y, radius, damage }) => game.blast({ x, y }, radius, damage),
  },

  sentry: {
    sprite: 'sentry',
    pixel: 2,
    update(game, gadget, dt) {
      const target = targetFrom(game, gadget, SENTRY.range);
      if (target) gadget.angle = angleTo(gadget, target);
      gadget.reload = (gadget.reload ?? 0) - dt;
      if (!target || gadget.reload > 0) return;
      gadget.reload = SENTRY.interval;
      const { x, y, angle, share } = gadget;
      game.launch('pellet', { x, y, angle, life: 1, damage: game.firepower * share * SENTRY.interval });
    },
  },

  vortex: {
    sprite: 'vortex',
    pixel: 4,
    spin: -7,
    update(game, vortex, dt) {
      for (const enemy of game.enemiesWithin(vortex, vortex.radius)) {
        if (!enemy.type.boss && distance(enemy, vortex) > VORTEX.core) moveTowards(enemy, vortex, VORTEX.pull * dt);
      }
    },
    onEnd: (game, { x, y, radius, damage }) => game.blast({ x, y }, radius / 2, damage),
  },

  charge: {
    sprite: 'charge',
    pixel: 2,
    radius: 9,
    update(game, charge) {
      if (game.enemies.some((enemy) => distance(enemy, charge) < enemy.radius + charge.type.radius)) charge.life = 0;
    },
    onEnd: (game, { x, y, radius, damage }) => game.blast({ x, y }, radius, damage),
  },
};
