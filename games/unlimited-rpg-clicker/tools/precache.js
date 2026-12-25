/** Writes in sw.js the files to keep for offline play, and a version that changes with them. Usage: npm run precache */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const SW = new URL('sw.js', ROOT);

const filesIn = (folder) =>
  readdirSync(new URL(folder, ROOT), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(fileURLToPath(ROOT), join(entry.parentPath, entry.name)).replaceAll(sep, '/'))
    .sort();

/** The fonts of style.css are shared by the site, out of this folder. */
const fonts = () => [...readFileSync(new URL('style.css', ROOT), 'utf8').matchAll(/url\('([^']+)'\)/g)].map(([, url]) => url);

export const buildServiceWorker = () => {
  const files = ['index.html', 'style.css', 'manifest.json', 'pixi.min.mjs', ...fonts(), ...filesIn('icons'), ...filesIn('src')];
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update(readFileSync(new URL(file, ROOT)));
  const urls = files.map((file) => (file === 'index.html' ? './' : file));
  return readFileSync(SW, 'utf8')
    .replace(/const VERSION = .*;/, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`)
    .replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${urls.map((url) => `  '${url}',\n`).join('')}];`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(SW, buildServiceWorker());
