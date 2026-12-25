import { BALANCE } from '../core/balance.js';
import { angleTo, distance, moveTowards, TAU } from '../core/math.js';
import { hasLineOfFire, route } from '../core/navigation.js';
import { PROJECTILES } from './projectiles.js';

/** What an enemy does each step: (game, enemy, dt) => void. */

export const idle = () => {};

/** Goes to the tank, around the walls. */
export const chase = (game, enemy, dt) => {
  const { next } = route(game.world, enemy, game.tank);
  moveTowards(enemy, next, enemy.type.speed * dt);
};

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

/** Comes within `weapon.range` of the tank, then stops and fires as long as no wall is in the way. */
export const snipe = (game, enemy, dt) => {
  const { tank, world } = game;
  const { projectile, range } = enemy.type.weapon;
  enemy.angle = angleTo(enemy, tank);
  if (distance(enemy, tank) < range && hasLineOfFire(world, enemy, tank, PROJECTILES[projectile])) shoot(game, enemy, dt);
  else chase(game, enemy, dt);
};

/** What happens when it is destroyed: (game, enemy) => void. */

export const splitInto = (typeId, count) => (game, { x, y, radius }) => {
  const start = game.rng() * TAU;
  for (let i = 0; i < count; i++) {
    const angle = start + (TAU * i) / count;
    game.spawn(typeId, { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius });
  }
};
