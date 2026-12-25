import { distance, nearest } from '../../core/math.js';
import { hasLineOfFire } from '../../core/navigation.js';
import { PROJECTILES } from '../projectiles.js';

export const isDriven = (mode) => mode.control === 'manual';
export const isAutomatic = (mode) => mode.control === 'auto';
export const isCrowded = (mode) => mode.crowd > 5;

/** An onUpdate hook: `action` every `weapon.interval` seconds, as long as there is someone to fight. */
export const repeated = (action) => (game, weapon, dt) => {
  const { state, interval } = weapon;
  state.wait = (state.wait ?? interval) - dt;
  if (state.wait > 0 || !game.enemies.length) return;
  state.wait = interval;
  action(game, weapon);
};

/** An onFire hook: `action` on one shot out of `weapon.every`. */
export const oneShotIn = (action) => (game, weapon) => {
  const { state, every } = weapon;
  state.shots = (state.shots ?? 0) + 1;
  if (state.shots % every === 0) action(game, weapon);
};

/** The closest enemy that a shell would reach from there. */
export const targetFrom = (game, point, range) => {
  const canHit = (enemy) => distance(enemy, point) < range + enemy.radius && hasLineOfFire(game.world, point, enemy, PROJECTILES.pellet);
  return nearest(game.enemies.filter(canHit), point);
};

/** The enemy with the most others around. */
export const thickOf = (game, radius) => {
  const crowd = (enemy) => game.enemiesWithin(enemy, radius).length;
  return game.enemies.reduce((best, enemy) => (crowd(enemy) > crowd(best) ? enemy : best));
};
