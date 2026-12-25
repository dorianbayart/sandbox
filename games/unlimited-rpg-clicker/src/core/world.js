import { clamp } from './math.js';

const WALL = { thickness: 28, brick: 8 }; // world units
const TOLERANCE = 0.5; // a body that slides along a wall touches it, and is still free to go

/** Placed by share of the field, so that the same map suits every screen. */
const buildWall = (field, { x, y, length, vertical = false }) => {
  const long = Math.round((length * Math.min(field.width, field.height)) / WALL.brick) * WALL.brick + 4;
  const [width, height] = vertical ? [WALL.thickness, long] : [long, WALL.thickness];
  return { x: Math.round(x * field.width - width / 2), y: Math.round(y * field.height - height / 2), width, height };
};

/**
 * The playground: bounds and obstacles, in world units.
 * A map without `size` fills the screen, a map with one is scrolled by the camera.
 */
export const createWorld = ({ size, walls }, viewport) => {
  const { width, height } = size ?? viewport;
  return { width, height, obstacles: walls.map((wall) => buildWall({ width, height }, wall)) }; // [{ x, y, width, height }], from the top left corner
};

const closestPoint = (rect, { x, y }) => ({
  x: clamp(x, rect.x, rect.x + rect.width),
  y: clamp(y, rect.y, rect.y + rect.height),
});

const gapTo = (rect, point) => {
  const p = closestPoint(rect, point);
  return Math.hypot(point.x - p.x, point.y - p.y);
};

export const obstacleAt = (world, point, radius = 0) =>
  world.obstacles.find((rect) => {
    const gap = gapTo(rect, point);
    return gap < radius || gap === 0;
  });

export const isInside = (world, { x, y }) => x >= 0 && y >= 0 && x <= world.width && y <= world.height;

/** Distance between a point and the segment from `a` to `b`. */
export const gapToSegment = ({ x, y }, a, b) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const share = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(a.x + dx * share - x, a.y + dy * share - y);
};

const cornersOf = ({ x, y, width, height }, gap = 0) => [
  { x: x - gap, y: y - gap },
  { x: x + width + gap, y: y - gap },
  { x: x + width + gap, y: y + height + gap },
  { x: x - gap, y: y + height + gap },
];

/** Are the boxes around the segment and the rectangle less than `gap` apart? */
const isNear = (rect, a, b, gap) =>
  Math.max(a.x, b.x) + gap >= rect.x &&
  Math.min(a.x, b.x) - gap <= rect.x + rect.width &&
  Math.max(a.y, b.y) + gap >= rect.y &&
  Math.min(a.y, b.y) - gap <= rect.y + rect.height;

/** Does the segment go through the rectangle? Then it has corners on both sides. */
const crosses = (rect, corners, a, b) => {
  if (!isNear(rect, a, b, 0)) return false;
  const isLeft = ({ x, y }) => (b.x - a.x) * (y - a.y) > (b.y - a.y) * (x - a.x);
  const first = isLeft(corners[0]);
  return corners.some((corner) => isLeft(corner) !== first);
};

const blocks = (rect, a, b, radius) => {
  if (!isNear(rect, a, b, radius)) return false;
  const gap = radius - TOLERANCE;
  if (gapTo(rect, a) < gap || gapTo(rect, b) < gap) return true;
  const corners = cornersOf(rect);
  return crosses(rect, corners, a, b) || corners.some((corner) => gapToSegment(corner, a, b) < gap);
};

/** Can a round body go straight from `a` to `b`? */
export const isClear = (world, a, b, radius) => !world.obstacles.some((rect) => blocks(rect, a, b, radius));

/** Where a body of this size can turn around the obstacles, `margin` away from them. */
export const turningPoints = (world, radius, margin) =>
  world.obstacles
    .flatMap((rect) => cornersOf(rect, radius + margin))
    .map(({ x, y }) => ({ x: clamp(x, radius, world.width - radius), y: clamp(y, radius, world.height - radius) }))
    .filter((point) => !obstacleAt(world, point, radius));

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

/** Throws a body back, in steps too short to jump over a wall. */
export const push = (world, body, angle, length) => {
  const steps = Math.ceil(length / body.radius);
  for (let i = 0; i < steps; i++) {
    body.x += (Math.cos(angle) * length) / steps;
    body.y += (Math.sin(angle) * length) / steps;
    constrain(world, body);
  }
};
