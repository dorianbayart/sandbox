import { BALANCE } from '../balance.js';
import { angleTo, distance } from '../math.js';
import { constrain } from '../world.js';

/** Hunters aim at the same point: without this they end up in a single pile. */
const separate = (enemies) => {
  const movers = enemies.filter((enemy) => enemy.type.speed);
  movers.forEach((a, i) => {
    for (const b of movers.slice(i + 1)) {
      const overlap = a.radius + b.radius - distance(a, b);
      if (overlap <= 0) continue;
      const angle = distance(a, b) ? angleTo(a, b) : i;
      const x = (Math.cos(angle) * overlap) / 2;
      const y = (Math.sin(angle) * overlap) / 2;
      a.x -= x;
      a.y -= y;
      b.x += x;
      b.y += y;
    }
  });
};

export const updateEnemies = (game, dt) => {
  const { tank, enemies, world, progress } = game;
  for (const enemy of enemies) {
    enemy.age += dt;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.type.behavior(game, enemy, dt);
  }
  separate(enemies);
  for (const enemy of enemies) {
    constrain(world, enemy);
    if (enemy.type.contactDamage && distance(enemy, tank) < enemy.radius + tank.radius) {
      tank.hp -= enemy.type.contactDamage * BALANCE.enemyDamage(progress.stage) * dt;
    }
  }
  if (tank.hp <= 0) game.lose('tank');
};
