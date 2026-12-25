import { PROJECTILES } from '../../content/projectiles.js';
import { BALANCE } from '../balance.js';
import { angleTo, distance, moveTowards } from '../math.js';
import { hasLineOfFire, route } from '../navigation.js';
import { constrain } from '../world.js';

export const createTank = ({ width, height }) => ({
  x: width / 2,
  y: height / 2,
  radius: 14,
  speed: 130,
  heading: 0, // hull
  aim: 0, // turret
  reload: 0,
  tapCooldown: 0,
  hp: 0,
});

/** The point to go to now, to take the shortest way to an enemy. `enemies` starts with the closest as the crow flies. */
const wayToEnemy = ({ world, tank }, enemies) => {
  let best = route(world, tank, enemies[0]);
  for (const enemy of enemies.slice(1)) {
    if (distance(tank, enemy) >= best.length) break; // and so are the next ones
    const way = route(world, tank, enemy);
    if (way.length < best.length) best = way;
  }
  return best.next;
};

const drive = (game, enemies, isBusy, dt) => {
  const { tank, mode, input } = game;
  const from = { x: tank.x, y: tank.y };

  if (mode.control === 'manual') {
    tank.x += input.x * tank.speed * dt;
    tank.y += input.y * tank.speed * dt;
  } else if (!isBusy && enemies.length) {
    moveTowards(tank, wayToEnemy(game, enemies), tank.speed * 0.7 * dt);
  }

  constrain(game.world, tank);
  if (distance(from, tank) > 0.01) tank.heading = angleTo(from, tank);
};

const SHELL_GAP = 12; // world units between two shells: side by side, or they pass on each side of a distant target

const fire = (game) => {
  const { tank, mode } = game;
  const type = PROJECTILES[mode.projectile];
  tank.reload = 1 / game.stat('speed');
  const shells = 1 + game.inventory.power('extraShells');
  for (let i = 0; i < shells; i++) {
    const side = (i - (shells - 1) / 2) * SHELL_GAP;
    game.projectiles.push({
      type,
      x: tank.x - Math.sin(tank.aim) * side,
      y: tank.y + Math.cos(tank.aim) * side,
      radius: type.radius,
      angle: tank.aim,
      damage: game.stat('damage'),
      life: type.life,
      pierce: game.inventory.power('pierce'),
      hit: new Set(), // enemies already gone through
    });
  }
};

export const updateTank = (game, dt) => {
  const { tank, world, mode } = game;
  const shell = PROJECTILES[mode.projectile];
  const enemies = [...game.enemies].sort((a, b) => distance(a, tank) - distance(b, tank));
  const target = enemies.find((enemy) => hasLineOfFire(world, tank, enemy, shell));
  const range = game.stat('range');
  const isInRange = () => target && distance(tank, target) <= range + target.radius;

  tank.reload -= dt;
  tank.tapCooldown = Math.max(0, tank.tapCooldown - dt);
  drive(game, enemies, isInRange(), dt);

  if (target) {
    tank.aim = angleTo(tank, target);
    if (tank.reload <= 0 && isInRange()) fire(game);
  }

  const maxHp = game.stat('armor');
  tank.hp = Math.min(maxHp, tank.hp + maxHp * BALANCE.repairPerSecond * dt);
};
