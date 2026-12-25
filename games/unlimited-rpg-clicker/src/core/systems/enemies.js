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

const BURN_TICK = 0.5; // seconds between two wounds

/** What the shells left on an enemy: `frost` slows it down (see also Game#damage), `burn` hurts it. */
const updateStatus = (game, enemy, dt) => {
  const { frost, burn } = enemy;
  if (frost && (frost.left -= dt) <= 0) enemy.frost = null;
  if (!burn) return;
  burn.left -= dt;
  burn.wait -= dt;
  if (burn.left <= 0) enemy.burn = null;
  if (burn.wait > 0) return;
  burn.wait = BURN_TICK;
  game.damage(enemy, burn.perSecond * BURN_TICK);
};

export const updateEnemies = (game, dt) => {
  for (const enemy of [...game.enemies]) updateStatus(game, enemy, dt); // may kill, and end the stage
  const { tank, enemies, world, progress } = game;
  for (const enemy of enemies) {
    enemy.age += dt;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.type.behavior(game, enemy, dt * (1 - (enemy.frost?.slow ?? 0)));
  }
  separate(enemies);
  for (const enemy of enemies) {
    constrain(world, enemy);
    if (enemy.type.contactDamage && distance(enemy, tank) < enemy.radius + tank.radius) {
      tank.hp -= enemy.type.contactDamage * BALANCE.enemyDamage(progress.stage) * dt;
      game.trigger('onTankHit');
    }
  }
  if (tank.hp <= 0) game.lose('tank');
};
