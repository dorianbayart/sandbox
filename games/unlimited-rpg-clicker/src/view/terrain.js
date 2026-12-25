import { distance } from '../core/math.js';

/** The ground of the field, drawn by view/ground.js in the game and by demo/ground.js in the menu. */

const TREAD = { gap: 9, life: 5 };
const CRATER_LIFE = 12;
const CELL = { width: 58, height: 46 };

/** One step of the two tracks, for a tank that goes to the right. */
export const TREAD_RECTS = [
  { x: -3, y: -13, width: 5, height: 6 },
  { x: -3, y: 7, width: 5, height: 6 },
];

/** What the fight leaves on the ground for a while: { kind: 'tread' | 'crater', x, y, ... }. */
export class Marks {
  items = [];
  last = null;

  crater({ x, y, enemy }) {
    this.items.push({ kind: 'crater', x, y, radius: enemy.radius, life: CRATER_LIFE, age: 0 });
  }

  update({ x, y, heading }, dt) {
    if (!this.last || distance(this.last, { x, y }) > TREAD.gap) {
      this.last = { kind: 'tread', x, y, heading, life: TREAD.life, age: 0 };
      this.items.push(this.last);
    }
    for (const mark of this.items) mark.age += dt;
    this.items = this.items.filter(({ age, life }) => age < life);
  }

  clear() {
    this.items = [];
    this.last = null;
  }
}

/** Fades during the second half of its life. */
export const markAlpha = ({ age, life }) => Math.min(1, (1 - age / life) * 2);

/** Tufts of grass as rectangles: scattered, but always at the same place. */
export const grassRects = ({ width, height }) => {
  const rects = [];
  for (let row = 0; row * CELL.height < height; row++) {
    for (let column = 0; column * CELL.width < width; column++) {
      const noise = Math.abs(Math.sin(column * 12.99 + row * 78.23) * 43758.5) % 1;
      if (noise > 0.6) continue;
      const x = column * CELL.width + noise * 60;
      const y = row * CELL.height + ((noise * 7) % 1) * 40;
      rects.push({ x: x - 4, y: y + 3, width: 3, height: 3 }, { x, y, width: 3, height: 6 }, { x: x + 4, y: y + 2, width: 3, height: 4 });
    }
  }
  return rects;
};

const BRICK = { width: 16, height: 8, joint: 2 };
const OUTLINE = 2;

/** An obstacle as rectangles of brickwork, from the back to the front: [{ color, x, y, width, height }]. */
export const wallRects = ({ x, y, width, height }) => {
  const inner = { x: x + OUTLINE, y: y + OUTLINE, width: width - 2 * OUTLINE, height: height - 2 * OUTLINE };
  const joints = [];
  for (let row = 0; row * BRICK.height < inner.height; row++) {
    const top = inner.y + row * BRICK.height;
    joints.push({ x: inner.x, y: top + BRICK.height - BRICK.joint, width: inner.width, height: BRICK.joint });
    for (let left = BRICK.width / (1 + (row % 2)); left < inner.width; left += BRICK.width) {
      joints.push({ x: inner.x + left - BRICK.joint, y: top, width: BRICK.joint, height: BRICK.height });
    }
  }
  return [{ color: 'line', x, y, width, height }, { color: 'obstacle', ...inner }, ...joints.map((joint) => ({ color: 'joint', ...joint }))];
};
