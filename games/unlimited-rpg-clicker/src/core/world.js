import { clamp } from './math.js';

/**
 * The playground: bounds and obstacles, in world units.
 * A map without `size` fills the screen, a map with one is scrolled by the camera.
 */
export const createWorld = (map, viewport) => ({
  width: map.size?.width ?? viewport.width,
  height: map.size?.height ?? viewport.height,
  obstacles: map.obstacles, // [{ x, y, width, height }], x and y being the top left corner
});

const closestPoint = (rect, { x, y }) => ({
  x: clamp(x, rect.x, rect.x + rect.width),
  y: clamp(y, rect.y, rect.y + rect.height),
});

export const obstacleAt = (world, point, radius = 0) =>
  world.obstacles.find((rect) => {
    const p = closestPoint(rect, point);
    return Math.hypot(point.x - p.x, point.y - p.y) < radius || (p.x === point.x && p.y === point.y);
  });

export const isInside = (world, { x, y }) => x >= 0 && y >= 0 && x <= world.width && y <= world.height;

/** Pushes a round body out of the obstacles, then back inside the bounds. */
export const constrain = (world, body) => {
  for (const rect of world.obstacles) {
    const p = closestPoint(rect, body);
    const dx = body.x - p.x;
    const dy = body.y - p.y;
    const gap = Math.hypot(dx, dy);
    if (gap >= body.radius) continue;

    if (gap > 0) {
      body.x = p.x + (dx / gap) * body.radius;
      body.y = p.y + (dy / gap) * body.radius;
    } else {
      // The centre is inside: leave through the closest side.
      const exits = [
        { d: body.x - rect.x, x: rect.x - body.radius },
        { d: rect.x + rect.width - body.x, x: rect.x + rect.width + body.radius },
        { d: body.y - rect.y, y: rect.y - body.radius },
        { d: rect.y + rect.height - body.y, y: rect.y + rect.height + body.radius },
      ];
      const { d, ...exit } = exits.reduce((a, b) => (b.d < a.d ? b : a));
      Object.assign(body, exit);
    }
  }
  body.x = clamp(body.x, body.radius, Math.max(body.radius, world.width - body.radius));
  body.y = clamp(body.y, body.radius, Math.max(body.radius, world.height - body.radius));
};
