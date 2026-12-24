import { distance } from '../../core/math.js';

const SPLASH = { radius: 60, share: 0.4 };
const SPARK = { count: 2, share: 0.5, radius: 200 };
const OVERLOAD = { chance: 0.15, radius: 90, cannon: 3, delay: 0.12 };

/**
 * Legendary powers: they change how the game plays, not only the numbers. All fields are optional:
 * extraShells, pierce: added up over the items worn.
 * onShellHit(game, shot, enemy), onTapHit(game, enemy, amount), onKill(game, enemy): hooks.
 */
export const POWERS = {
  twin: { label: 'Twin', text: 'Fires one more shell', extraShells: 1 },
  piercing: { label: 'Piercing', text: 'Shells go through 2 enemies', pierce: 2 },
  explosive: {
    label: 'Explosive',
    text: 'Shells explode for 40% of their damage',
    onShellHit(game, shot, target) {
      game.emit('explosion', { x: target.x, y: target.y, radius: SPLASH.radius });
      for (const enemy of game.enemiesWithin(target, SPLASH.radius)) {
        if (enemy !== target) game.damage(enemy, shot.damage * SPLASH.share);
      }
    },
  },
  conductor: {
    label: 'Conductor',
    text: 'Taps jump to 2 more enemies for 50%',
    onTapHit(game, target, amount) {
      game
        .enemiesWithin(target, SPARK.radius)
        .filter((enemy) => enemy !== target)
        .sort((a, b) => distance(a, target) - distance(b, target))
        .slice(0, SPARK.count)
        .forEach((enemy) => game.damage(enemy, amount * SPARK.share));
    },
  },
  overload: {
    label: 'Overload',
    text: 'Kills have a 15% chance to explode for 3 cannon hits',
    onKill(game, { x, y }) {
      if (game.rng() >= OVERLOAD.chance) return;
      game.schedule(OVERLOAD.delay, () => {
        game.emit('explosion', { x, y, radius: OVERLOAD.radius });
        for (const enemy of game.enemiesWithin({ x, y }, OVERLOAD.radius)) {
          game.damage(enemy, game.stat('damage') * OVERLOAD.cannon);
        }
      });
    },
  },
};
