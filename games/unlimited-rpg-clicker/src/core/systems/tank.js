import { PROJECTILES } from '../../content/projectiles.js';
import { BALANCE } from '../balance.js';
import { angleTo, distance, moveTowards, nearest } from '../math.js';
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

const drive = (game, target, range, dt) => {
  const { tank, mode, input } = game;
  const from = { x: tank.x, y: tank.y };

  if (mode.control === 'manual') {
    tank.x += input.x * tank.speed * dt;
    tank.y += input.y * tank.speed * dt;
  } else if (target && distance(tank, target) > range + target.radius) {
    moveTowards(tank, target, tank.speed * 0.7 * dt);
  }

  constrain(game.world, tank);
  if (distance(from, tank) > 0.01) tank.heading = angleTo(from, tank);
};

const fire = (game) => {
  const { tank, mode } = game;
  const type = PROJECTILES[mode.projectile];
  tank.reload = 1 / game.stat('speed');
  game.projectiles.push({
    type,
    x: tank.x,
    y: tank.y,
    radius: type.radius,
    angle: tank.aim,
    damage: game.stat('damage'),
    life: type.life,
  });
};

export const updateTank = (game, dt) => {
  const { tank } = game;
  const target = nearest(game.enemies, tank);
  const range = game.stat('range');

  tank.reload -= dt;
  tank.tapCooldown = Math.max(0, tank.tapCooldown - dt);
  drive(game, target, range, dt);

  if (target) {
    tank.aim = angleTo(tank, target);
    if (tank.reload <= 0 && distance(tank, target) <= range + target.radius) fire(game);
  }

  const maxHp = game.stat('armor');
  tank.hp = Math.min(maxHp, tank.hp + maxHp * BALANCE.repairPerSecond * dt);
};
