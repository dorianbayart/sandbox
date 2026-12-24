import { distance, nearest } from '../core/math.js';

/** Goes round the arena, and gives way to what comes too close. Only matters in the modes where the tank is driven. */
export const patrol = ({ tank, enemies, world }, time) => {
  let x = (world.width * (0.5 + 0.3 * Math.sin(time * 0.6)) - tank.x) / 60;
  let y = (world.height * (0.5 + 0.28 * Math.sin(time * 0.93 + 1)) - tank.y) / 60;
  for (const enemy of enemies) {
    const d = distance(tank, enemy) || 1;
    const push = Math.max(0, 1 - d / 95) * 2.2;
    x += ((tank.x - enemy.x) / d) * push;
    y += ((tank.y - enemy.y) / d) * push;
  }
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
};

/** The enemy with the most neighbours, once the field is crowded enough for a chain. */
const bestFuse = (game) => {
  if (game.enemies.length < 10) return null;
  const neighbours = (enemy) => game.enemiesWithin(enemy, 80).length;
  return game.enemies.reduce((best, enemy) => (neighbours(enemy) > neighbours(best) ? enemy : best));
};

const closeShot = ({ projectiles, tank }) => {
  const shot = nearest(projectiles.filter(({ type }) => type.hostile), tank);
  return shot && distance(shot, tank) < 75 ? shot : null;
};

/**
 * What shows each mode at its best, by id of content/modes.
 * from, to: the stages played in a loop, `levels` of the upgrades being high enough to win.
 * target(game): what the bot taps, looked for every `tapEvery` seconds.
 */
export const SCRIPTS = {
  'boss-rush': { from: 5, to: 5, levels: { damage: 5, speed: 5, range: 1 }, tapEvery: 0.35, target: closeShot },
  'chain-reaction': { from: 2, to: 4, levels: { click: 25, blast: 1 }, tapEvery: 2.2, target: bestFuse },
  survivor: {
    from: 3,
    to: 5,
    levels: { damage: 5, speed: 5, click: 3, range: 1 },
    tapEvery: 0.5,
    target: (game) => (game.enemiesWithin(game.tank, 85).length > 2 ? game.tank : null),
  },
};
