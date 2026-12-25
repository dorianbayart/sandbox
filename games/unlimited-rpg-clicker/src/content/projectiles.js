import { angleTo, turnTowards } from '../core/math.js';

/** Bends the path of a shot towards the tank, `turn` radians per second. */
const homing = (turn) => (game, shot, dt) => {
  shot.angle = turnTowards(shot.angle, angleTo(shot, game.tank), turn * dt);
};

/**
 * onHit(game, shot, target) decides what the impact does: damage, explosion, slow...
 * steer(game, shot, dt), optional, changes the path during the flight.
 * hostile: aims at the tank instead of the enemies, and a tap can destroy it (Game#tapShot).
 */
export const PROJECTILES = {
  shell: {
    sprite: 'shell',
    pixel: 2,
    speed: 700,
    radius: 4,
    life: 1,
    onHit: (game, shot, enemy) => game.damage(enemy, shot.damage),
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
