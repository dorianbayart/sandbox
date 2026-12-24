import { moveTowards } from '../core/math.js';

/** What an enemy does each step: (game, enemy, dt) => void. */

export const idle = () => {};

export const chase = (game, enemy, dt) => moveTowards(enemy, game.tank, enemy.type.speed * dt);
