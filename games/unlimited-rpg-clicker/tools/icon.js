/** Writes icons/icon.svg from the boss sprite. Usage: node tools/icon.js */
import { writeFileSync } from 'node:fs';
import { paintSprite, spriteSize } from '../src/view/sprites.js';

const SIZE = 25;
const COLORS = { line: '#eceef1', boss: '#d9577c', bossAccent: '#ffffff' };

const { width, height } = spriteSize('boss');
const pixels = [];
paintSprite('boss', COLORS, (x, y, length, color) => {
  pixels.push(`<path fill="${color}" d="M${x + (SIZE - width) / 2} ${y + (SIZE - height) / 2}h${length}v1h-${length}z"/>`);
});

writeFileSync(
  new URL('../icons/icon.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges">` +
    `<path fill="#111316" d="M0 0h${SIZE}v${SIZE}H0z"/>${pixels.join('')}</svg>\n`,
);
