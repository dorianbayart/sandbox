import { angleTo, distance, nearest, turnTowards } from '../core/math.js';

/** Bends the path of a shot towards the tank, `turn` radians per second. */
const homing = (turn) => (game, shot, dt) => {
  shot.angle = turnTowards(shot.angle, angleTo(shot, game.tank), turn * dt);
};

/** Goes for the enemy it was sent to, or for the closest one if it is gone. */
const chaseTarget = (turn) => (game, shot, dt) => {
  if (!game.enemies.includes(shot.target)) shot.target = nearest(game.enemies, shot);
  if (shot.target) shot.angle = turnTowards(shot.angle, angleTo(shot, shot.target), turn * dt);
};

/** Flies `shot.reach` away, then back to the tank, and can hurt everyone a second time. */
const comeBack = (game, shot, dt) => {
  shot.reach -= shot.type.speed * dt;
  if (shot.reach > 0) return;
  if (!shot.isBack) shot.hit.clear();
  shot.isBack = true;
  shot.angle = angleTo(shot, game.tank);
  if (distance(shot, game.tank) < game.tank.radius) shot.life = 0;
};

const hurt = (game, shot, enemy) => game.damage(enemy, shot.damage);

/**
 * onHit(game, shot, target) decides what the impact does: damage, explosion, slow...
 * steer(game, shot, dt), optional, changes the path during the flight.
 * hostile: aims at the tank instead of the enemies, and a tap can destroy it (Game#tapShot).
 * isShell: sets off the special weapons that improve the shells (content/weapons/shells.js).
 * flies: over the walls, and even out of the screen. spin: radians per second, only for the eye.
 */
export const PROJECTILES = {
  shell: { sprite: 'shell', pixel: 2, speed: 700, radius: 4, life: 1, isShell: true, onHit: hurt },
  heavyShell: { sprite: 'heavyShell', pixel: 2, speed: 480, radius: 9, life: 1.5, isShell: true, onHit: hurt },
  pellet: { sprite: 'pellet', pixel: 2, speed: 620, radius: 3, life: 0.35, isShell: true, onHit: hurt },
  boomerang: { sprite: 'boomerang', pixel: 2, speed: 330, radius: 11, life: 6, flies: true, spin: 16, steer: comeBack, onHit: hurt },
  missile: {
    sprite: 'missile',
    pixel: 2,
    speed: 300,
    radius: 6,
    life: 4,
    flies: true,
    steer: chaseTarget(6),
    onHit: (game, shot, { x, y }) => game.blast({ x, y }, 55, shot.damage),
  },
  bossShot: {
    sprite: 'bossShot',
    pixel: 3,
    speed: 62,
    radius: 13,
    life: 15,
    hostile: true,
    steer: homing(1.1),
    onHit: (game, shot) => game.damageTank(shot.damage),
  },
  gunnerShot: {
    sprite: 'gunnerShot',
    pixel: 2,
    speed: 110,
    radius: 5,
    life: 4,
    hostile: true,
    onHit: (game, shot) => game.damageTank(shot.damage),
  },
};
