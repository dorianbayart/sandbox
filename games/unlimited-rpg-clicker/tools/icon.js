/** Draws the icons of the app from the boss sprite, without any dependency. Usage: npm run icon */
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { paintSprite, spriteSize } from '../src/view/sprites.js';

const SPRITE = 'boss';
const FIELD = '#17251d'; // also the background of the loading screens: manifest.json and #loading in style.css
const COLORS = { line: '#eceef1', boss: '#d9577c', bossAccent: '#ffffff' };

/** pixel: size of a pixel of the sprite. Android cuts a maskable icon in any shape: only its middle is safe. */
const PNGS = {
  'icon-192': { size: 192, pixel: 8 },
  'icon-512': { size: 512, pixel: 21 },
  'icon-maskable-512': { size: 512, pixel: 17 },
  'apple-touch-icon': { size: 180, pixel: 7 },
};

const { width, height } = spriteSize(SPRITE);
const runs = [];
paintSprite(SPRITE, COLORS, (x, y, length, color) => runs.push({ x, y, length, color }));

const save = (name, data) => writeFileSync(new URL(`../icons/${name}`, import.meta.url), data);

const svg = () => {
  const size = 25;
  const [left, top] = [(size - width) / 2, (size - height) / 2];
  const paths = runs.map(({ x, y, length, color }) => `<path fill="${color}" d="M${x + left} ${y + top}h${length}v1h-${length}z"/>`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<path fill="${FIELD}" d="M0 0h${size}v${size}H0z"/>${paths.join('')}</svg>\n`
  );
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
};

/** A PNG with a palette: one byte per pixel, before compression. */
const png = ({ size, pixel }) => {
  const palette = [FIELD, ...new Set(runs.map(({ color }) => color))];
  const rows = Array.from({ length: size }, () => Buffer.alloc(size + 1)); // the first byte is the filter
  const [left, top] = [Math.round((size - width * pixel) / 2), Math.round((size - height * pixel) / 2)];
  for (const { x, y, length, color } of runs) {
    for (let row = 0; row < pixel; row++) {
      const start = 1 + left + x * pixel;
      rows[top + y * pixel + row].fill(palette.indexOf(color), start, start + length * pixel);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 3, 0, 0, 0], 8); // 8 bits, palette
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(palette.map((color) => color.slice(1)).join(''), 'hex')),
    chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

save('icon.svg', svg());
for (const [name, options] of Object.entries(PNGS)) save(`${name}.png`, png(options));
