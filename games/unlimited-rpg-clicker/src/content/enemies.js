import { chase, idle, shoot } from './behaviors.js';

/**
 * hp and gold multiply the curves of the stage (core/balance.js).
 * contactDamage is per second, weapon.damage per hit, weapon.spread in radians on each side. sprite is a key of view/sprites.js, one sprite pixel measuring `pixel` world units.
 */
export const ENEMIES = {
  mine: { sprite: 'mine', pixel: 2, radius: 14, hp: 1, gold: 1, behavior: idle },
  hunter: { sprite: 'mine', pixel: 2, radius: 14, hp: 1, gold: 1, behavior: chase, speed: 34, contactDamage: 12 },
  bossMine: { sprite: 'boss', pixel: 4, radius: 38, hp: 8, gold: 12, behavior: idle, boss: true },
  bossGunner: {
    sprite: 'boss',
    pixel: 4,
    radius: 38,
    hp: 8,
    gold: 12,
    behavior: shoot,
    weapon: { projectile: 'bossShot', interval: 1.6, damage: 14, spread: 1.3 },
    boss: true,
  },
  bossHunter: { sprite: 'boss', pixel: 4, radius: 38, hp: 8, gold: 12, behavior: chase, speed: 48, contactDamage: 36, boss: true },
};
