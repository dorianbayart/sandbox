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
    pivot: { x: 3.5, y: 3.5 },
    rows: [
      '.#####........',
      '#+++++#.......',
      '#+++++########',
      '#+++++ooooooo#',
      '#+++++########',
      '#+++++#.......',
      '.#####........',
    ],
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

/** Calls draw(x, y, width, color) for each run of identical pixels. */
export const paintSprite = (id, theme, draw) => {
  const { rows, colors } = SPRITES[id];
  const palette = { line: theme.line, fill: theme[colors.fill], accent: theme[colors.accent] };
  rows.forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/#+|o+|\++/g)) draw(index, y, run.length, palette[ROLES[run[0]]]);
  });
};

export const spriteSize = (id) => ({ width: SPRITES[id].rows[0].length, height: SPRITES[id].rows.length });

export const spritePivot = (id) => {
  const { width, height } = spriteSize(id);
  return SPRITES[id].pivot ?? { x: width / 2, y: height / 2 };
};

/** Same drawing for the HTML pages, without PixiJS. The sprites are stacked on their pivots. */
export const spriteCanvas = (ids, theme, pixel = 4) => {
  const layers = ids.map((id) => ({ id, pivot: spritePivot(id), size: spriteSize(id) }));
  const left = Math.max(...layers.map(({ pivot }) => pivot.x));
  const top = Math.max(...layers.map(({ pivot }) => pivot.y));
  const width = left + Math.max(...layers.map(({ pivot, size }) => size.width - pivot.x));
  const height = top + Math.max(...layers.map(({ pivot, size }) => size.height - pivot.y));

  const canvas = document.createElement('canvas');
  canvas.width = width * pixel;
  canvas.height = height * pixel;
  const ctx = canvas.getContext('2d');
  for (const { id, pivot } of layers) {
    paintSprite(id, theme, (x, y, length, color) => {
      ctx.fillStyle = color;
      ctx.fillRect((x + left - pivot.x) * pixel, (y + top - pivot.y) * pixel, length * pixel, pixel);
    });
  }
  return canvas;
};
