import { BALANCE } from '../core/balance.js';
import { angleTo, moveTowards } from '../core/math.js';
import { PROJECTILES } from './projectiles.js';

/** What an enemy does each step: (game, enemy, dt) => void. */

export const idle = () => {};

export const chase = (game, enemy, dt) => moveTowards(enemy, game.tank, enemy.type.speed * dt);

/** Stays in place and fires `type.weapon`, from the edge of its body. */
export const shoot = (game, enemy, dt) => {
  const { projectile, interval, damage, spread } = enemy.type.weapon;
  enemy.reload = (enemy.reload ?? interval) - dt;
  if (enemy.reload > 0) return;
  enemy.reload = interval;

  const type = PROJECTILES[projectile];
  const angle = angleTo(enemy, game.tank) + (game.rng() - 0.5) * 2 * spread;
  game.projectiles.push({
    type,
    x: enemy.x + Math.cos(angle) * enemy.radius,
    y: enemy.y + Math.sin(angle) * enemy.radius,
    radius: type.radius,
    angle,
    damage: damage * BALANCE.enemyDamage(game.progress.stage),
    life: type.life,
  });
};
