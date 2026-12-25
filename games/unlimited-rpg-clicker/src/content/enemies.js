import { chase, idle, shoot, snipe, splitInto } from './behaviors.js';

const small = { sprite: 'mine', pixel: 2, radius: 14, hp: 1, gold: 1 };
const cluster = { sprite: 'cluster', pixel: 2, radius: 16, hp: 1.5, gold: 1.2 };
const splinter = { sprite: 'splinter', pixel: 2, radius: 9, hp: 0.5, gold: 0.4 }; // what a cluster splits into
const brute = { sprite: 'brute', pixel: 2, radius: 19, hp: 3, gold: 3.5 };
const boss = { sprite: 'boss', pixel: 4, radius: 38, hp: 8, gold: 12, boss: true };

/**
 * hp and gold multiply the curves of the stage (core/balance.js).
 * contactDamage is per second, weapon.damage per hit, weapon.spread in radians on each side.
 * sprite is a key of view/sprites.js, one sprite pixel measuring `pixel` world units.
 * behavior is what it does each step, onDeath (optional) what it leaves. The hunters are the ones that chase the tank.
 */
export const ENEMIES = {
  mine: { ...small, behavior: idle },
  hunter: { ...small, behavior: chase, speed: 34, contactDamage: 12 },
  cluster: { ...cluster, behavior: idle, onDeath: splitInto('splinter', 3) },
  splinter: { ...splinter, behavior: idle },
  clusterHunter: { ...cluster, behavior: chase, speed: 28, contactDamage: 12, onDeath: splitInto('splinterHunter', 3) },
  splinterHunter: { ...splinter, behavior: chase, speed: 34, contactDamage: 6 },
  brute: { ...brute, behavior: idle },
  bruteHunter: { ...brute, behavior: chase, speed: 22, contactDamage: 24 },
  gunner: {
    sprite: 'gunner',
    pixel: 2,
    radius: 14,
    hp: 1.2,
    gold: 1.8,
    behavior: snipe,
    speed: 26,
    weapon: { projectile: 'gunnerShot', interval: 2.6, damage: 8, spread: 0.08, range: 190 },
  },
  bossMine: { ...boss, behavior: idle },
  bossGunner: { ...boss, behavior: shoot, weapon: { projectile: 'bossShot', interval: 1.6, damage: 14, spread: 1.3 } },
  bossHunter: { ...boss, behavior: chase, speed: 48, contactDamage: 36 },
};
