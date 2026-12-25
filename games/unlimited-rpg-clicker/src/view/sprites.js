import { ICONS } from './icons.js';

const ITEM = { fill: 'item', accent: 'rarity' };

/**
 * Pixel art as text, one character per pixel: `#` line, `o` fill, `+` accent, `.` empty.
 * Everything looks to the right. `pivot` (in pixels) defaults to the centre.
 */
export const SPRITES = {
  tank: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: [
      '################',
      '#o#o#o#o#o#o#o##',
      '################',
      '..#oooooooooo#..',
      '..#oooooooooo##.',
      '..#ooooooooooo#.',
      '..#ooooooooooo#.',
      '..#ooooooooooo#.',
      '..#oooooooooo##.',
      '..#oooooooooo#..',
      '################',
      '#o#o#o#o#o#o#o##',
      '################',
    ],
  },
  turret: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: ['.#####.', '#+++++#', '#+++++#', '#+++++#', '#+++++#', '#+++++#', '.#####.'],
  },
  // As many as the tank has barrels, from the middle of the turret, which hides their start.
  cannon: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    pivot: { x: 0.5, y: 1.5 },
    rows: ['###########', '#ooooooooo#', '###########'],
  },
  mine: {
    colors: { fill: 'mine', accent: 'mineAccent' },
    rows: [
      '.......#.......',
      '.##....#....##.',
      '.##..#####..##.',
      '....#ooooo#....',
      '...#ooooooo#...',
      '..#o++oooooo#..',
      '..#o++oooooo#..',
      '###ooooooooo###',
      '..#ooooooooo#..',
      '..#ooooooooo#..',
      '...#ooooooo#...',
      '....#ooooo#....',
      '.##..#####..##.',
      '.##....#....##.',
      '.......#.......',
    ],
  },
  cluster: {
    colors: { fill: 'cluster', accent: 'mineAccent' },
    rows: [
      '....#####........',
      '...#ooooo#.......',
      '..#o++oooo####...',
      '..#o++oooo#ooo#..',
      '..#ooooooo#oooo#.',
      '..#oooooo#o++ooo#',
      '...#ooooo#o++ooo#',
      '..#######ooooooo#',
      '.#ooooo#oooooooo#',
      '#o++oooo#ooooooo#',
      '#o++ooooo#ooooo#.',
      '#oooooooo#oooo#..',
      '#oooooooo#####...',
      '#oooooooo#.......',
      '.#oooooo#........',
      '..#oooo#.........',
      '...####..........',
    ],
  },
  splinter: {
    colors: { fill: 'cluster', accent: 'mineAccent' },
    rows: [
      '..#####..',
      '.#ooooo#.',
      '#o++oooo#',
      '#o++oooo#',
      '#ooooooo#',
      '#ooooooo#',
      '#ooooooo#',
      '.#ooooo#.',
      '..#####..',
    ],
  },
  brute: {
    colors: { fill: 'brute', accent: 'boss' },
    rows: [
      '...#############...',
      '..#ooooooooooooo#..',
      '.#oo#ooooooooo#oo#.',
      '#ooooooooooooooooo#',
      '#ooooooooooooooooo#',
      '#oo#############oo#',
      '#oo#++++###++++#oo#',
      '#oo#++++###++++#oo#',
      '#oo#############oo#',
      '#ooooooooooooooooo#',
      '#ooooooooooooooooo#',
      '#ooo###########ooo#',
      '#ooo#oo#ooo#oo#ooo#',
      '#ooo###########ooo#',
      '#ooooooooooooooooo#',
      '#ooooooooooooooooo#',
      '.#oo#ooooooooo#oo#.',
      '..#ooooooooooooo#..',
      '...#############...',
    ],
  },
  gunner: {
    colors: { fill: 'gunner', accent: 'boss' },
    pivot: { x: 6.5, y: 6.5 },
    rows: [
      '...#######..........',
      '..#ooooooo#.........',
      '.#ooooooooo#........',
      '#ooo#####ooo#.......',
      '#oo#+++++#oo########',
      '#oo#+++++#ooooooo#o#',
      '#oo#+++++#ooooooo#o#',
      '#oo#+++++#ooooooo#o#',
      '#oo#+++++#oo########',
      '#ooo#####ooo#.......',
      '.#ooooooooo#........',
      '..#ooooooo#.........',
      '...#######..........',
    ],
  },
  boss: {
    colors: { fill: 'boss', accent: 'bossAccent' },
    rows: [
      '.........#.........',
      '...#.....#.....#...',
      '....#..#####..#....',
      '.#...##ooooo##...#.',
      '..#.#ooooooooo#.#..',
      '...#ooooooooooo#...',
      '...#o##ooooo##o#...',
      '..#ooo##ooo##ooo#..',
      '..#ooo+#ooo#+ooo#..',
      '###ooooooooooooo###',
      '..#ooooooooooooo#..',
      '..#oo#########oo#..',
      '...#o#+#+#+#+#o#...',
      '...#oo#######oo#...',
      '..#.#ooooooooo#.#..',
      '.#...##ooooo##...#.',
      '....#..#####..#....',
      '...#.....#.....#...',
      '.........#.........',
    ],
  },
  shell: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: ['####.', '#+++#', '####.'],
  },
  heavyShell: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: [
      '########..',
      '#oooooo##.',
      '#ooo+++++#',
      '#ooo++++++',
      '#ooo+++++#',
      '#oooooo##.',
      '########..',
    ],
  },
  pellet: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: ['.#.', '#+#', '.#.'],
  },
  missile: {
    colors: { fill: 'item', accent: 'boss' },
    rows: [
      '##.......',
      '#o#####..',
      '.#ooo++#.',
      '+#ooo+++#',
      '.#ooo++#.',
      '#o#####..',
      '##.......',
    ],
  },
  boomerang: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: [
      '#####......',
      '#+oo###....',
      '#ooooo##...',
      '###oooo##..',
      '..###ooo#..',
      '....##oo##.',
      '.....#ooo#.',
      '.....##oo#.',
      '......#oo#.',
      '......#++#.',
      '......####.',
    ],
  },

  // What the special weapons put on the field: content/gadgets.js.
  drone: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    rows: [
      '.##....##.',
      '#++#..#++#',
      '.########.',
      '..#oooo##.',
      '..#oo++++#',
      '..#oooo##.',
      '.########.',
      '#++#..#++#',
      '.##....##.',
    ],
  },
  saw: {
    colors: { fill: 'item', accent: 'boss' },
    rows: [
      '...#.#.#...',
      '..#######..',
      '.##ooooo##.',
      '##ooooooo##',
      '.#oo###oo#.',
      '##oo#+#oo##',
      '.#oo###oo#.',
      '##ooooooo##',
      '.##ooooo##.',
      '..#######..',
      '...#.#.#...',
    ],
  },
  beacon: {
    colors: { fill: 'boss', accent: 'boss' },
    rows: [
      '.....+.....',
      '...+++++...',
      '..+..+..+..',
      '.+.......+.',
      '.+.......+.',
      '+++..+..+++',
      '.+.......+.',
      '.+.......+.',
      '..+..+..+..',
      '...+++++...',
      '.....+.....',
    ],
  },
  sentry: {
    colors: { fill: 'tank', accent: 'tankAccent' },
    pivot: { x: 5.5, y: 4.5 },
    rows: [
      '..#######......',
      '.#ooooooo#.....',
      '#ooooooooo#....',
      '#ooo###########',
      '#ooo#+++++++++#',
      '#ooo###########',
      '#ooooooooo#....',
      '.#ooooooo#.....',
      '..#######......',
    ],
  },
  vortex: {
    colors: { fill: 'epic', accent: 'epic' },
    rows: [
      '...+++++...',
      '..+.....+..',
      '.+..+++..+.',
      '+..+...+..+',
      '+.+..+..+.+',
      '+.+.+.+.+.+',
      '+.+..++.+.+',
      '.+.+...+..+',
      '..+.+++..+.',
      '...+....+..',
      '....++++...',
    ],
  },
  charge: {
    colors: { fill: 'item', accent: 'boss' },
    rows: [
      '....#....',
      '.#.###.#.',
      '..#ooo#..',
      '.#o+++o#.',
      '##o+++o##',
      '.#o+++o#.',
      '..#ooo#..',
      '.#.###.#.',
      '....#....',
    ],
  },

  bossShot: {
    colors: { fill: 'boss', accent: 'bossAccent' },
    rows: [
      '..#####..',
      '.#ooooo#.',
      '#oo+++oo#',
      '#o+++++o#',
      '#o+++++o#',
      '#o+++++o#',
      '#oo+++oo#',
      '.#ooooo#.',
      '..#####..',
    ],
  },

  gunnerShot: {
    colors: { fill: 'boss', accent: 'bossAccent' },
    rows: [
      '.###.',
      '#ooo#',
      '#o+o#',
      '#ooo#',
      '.###.',
    ],
  },

  // Items: 11 x 11, the accent is the colour of the rarity.
  barrel: {
    colors: ITEM,
    rows: [
      '...........',
      '...........',
      '####.......',
      '#oo########',
      '#o+oooooo+#',
      '#o+oooooo+#',
      '#o+oooooo+#',
      '#oo########',
      '####.......',
      '...........',
      '...........',
    ],
  },
  glove: {
    colors: ITEM,
    rows: [
      '...#.#.#...',
      '..#o#o#o#..',
      '..#o#o#o#..',
      '#.#o#o#o#..',
      'o##ooooo#..',
      '#oooooooo#.',
      '.#ooooooo#.',
      '..#oooooo#.',
      '..#++++++#.',
      '..#++++++#.',
      '..########.',
    ],
  },
  loader: {
    colors: ITEM,
    rows: [
      '...........',
      '.#########.',
      '#ooooooooo#',
      '#o#+#+#+#o#',
      '#o#+#+#+#o#',
      '#o#+#+#+#o#',
      '#o#+#+#+#o#',
      '#ooooooooo#',
      '.#########.',
      '..#.....#..',
      '..#.....#..',
    ],
  },
  scope: {
    colors: ITEM,
    rows: [
      '.....#.....',
      '..#######..',
      '.#+++#+++#.',
      '.#+++#+++#.',
      '.#+++#+++#.',
      '###########',
      '.#+++#+++#.',
      '.#+++#+++#.',
      '.#+++#+++#.',
      '..#######..',
      '.....#.....',
    ],
  },
  fuse: {
    colors: ITEM,
    rows: [
      '........+..',
      '.......+++.',
      '......#.+..',
      '.....#.....',
      '...###.....',
      '..#ooo#....',
      '.#o+ooo#...',
      '.#o+ooo#...',
      '.#ooooo#...',
      '..#ooo#....',
      '...###.....',
    ],
  },
  plate: {
    colors: ITEM,
    rows: [
      '...........',
      '.####.####.',
      '#+++###+++#',
      '#+ooo#ooo+#',
      '#+ooo#ooo+#',
      '#+ooo#ooo+#',
      '.#+oo#oo+#.',
      '.#+oo#oo+#.',
      '..#+o#o+#..',
      '...#+#+#...',
      '....###....',
    ],
  },
  battery: {
    colors: ITEM,
    rows: [
      '...##.##...',
      '.#########.',
      '#ooooooooo#',
      '#oooo+oooo#',
      '#ooo++oooo#',
      '#oo+++++oo#',
      '#oooo++ooo#',
      '#oooo+oooo#',
      '#ooooooooo#',
      '#ooooooooo#',
      '.#########.',
    ],
  },
  autopilot: {
    colors: ITEM,
    rows: [
      '..#..#..#..',
      '.#########.',
      '.#ooooooo#.',
      '##o#####o##',
      '.#o#+++#o#.',
      '##o#+++#o##',
      '.#o#+++#o#.',
      '##o#####o##',
      '.#ooooooo#.',
      '.#########.',
      '..#..#..#..',
    ],
  },
  magnet: {
    colors: ITEM,
    rows: [
      '.###...###.',
      '.#+#...#+#.',
      '.###...###.',
      '.#o#...#o#.',
      '.#o#...#o#.',
      '.#o#...#o#.',
      '.#oo###oo#.',
      '..#ooooo#..',
      '...#ooo#...',
      '....###....',
      '...........',
    ],
  },
};

const ROLES = { '#': 'line', o: 'fill', '+': 'accent' };

const drawingOf = (id) => SPRITES[id] ?? ICONS[id];

/** Calls draw(x, y, width, color) for each run of identical pixels. */
export const paintSprite = (id, theme, draw) => {
  const { rows, colors } = drawingOf(id);
  const palette = { line: theme.line, fill: theme[colors.fill], accent: theme[colors.accent] };
  rows.forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/#+|o+|\++/g)) draw(index, y, run.length, palette[ROLES[run[0]]]);
  });
};

export const spriteSize = (id) => ({ width: drawingOf(id).rows[0].length, height: drawingOf(id).rows.length });

export const spritePivot = (id) => {
  const { width, height } = spriteSize(id);
  return drawingOf(id).pivot ?? { x: width / 2, y: height / 2 };
};

/** Same drawing for the HTML pages and the 2D canvases, without PixiJS. */
export const spriteCanvas = (id, theme, pixel = 4) => {
  const { width, height } = spriteSize(id);
  const canvas = document.createElement('canvas');
  canvas.width = width * pixel;
  canvas.height = height * pixel;
  const ctx = canvas.getContext('2d');
  paintSprite(id, theme, (x, y, length, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * pixel, y * pixel, length * pixel, pixel);
  });
  return canvas;
};

const GROWTH_TIME = 0.25; // seconds

/** World units per sprite pixel. Enemies and gadgets grow when they appear, shells have no age. */
export const pixelOf = ({ type, age = GROWTH_TIME }) => type.pixel * Math.min(1, age / GROWTH_TIME);
