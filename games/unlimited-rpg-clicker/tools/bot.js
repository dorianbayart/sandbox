import { distance, nearest } from '../src/core/math.js';

const KITING_DISTANCE = 90;

/** Backs off from an enemy that gets close, without leaving its own range, and avoids the walls. */
export const kite = ({ tank, enemies, world }) => {
  const threat = nearest(enemies, tank);
  if (!threat) return { x: 0, y: 0 };
  const d = distance(tank, threat) || 1;
  if (d > KITING_DISTANCE) return { x: 0, y: 0 };
  const x = (tank.x - threat.x) / d + ((world.width / 2 - tank.x) / world.width) * 2.5;
  const y = (tank.y - threat.y) / d + ((world.height / 2 - tank.y) / world.height) * 2.5;
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
};

/** Taps `perSecond` times, on the shots first. */
export const createTapper = (game, perSecond) => {
  let pending = 0;
  return (dt) => {
    for (pending += perSecond * dt; pending >= 1; pending--) {
      const shot = nearest(game.projectiles.filter(({ type }) => type.hostile), game.tank);
      const target = shot ?? game.enemies[0];
      if (target) game.tap(target);
    }
  };
};
