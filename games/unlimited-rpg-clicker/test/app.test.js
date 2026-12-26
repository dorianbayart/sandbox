import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { MODES } from '../src/content/modes/index.js';
import { buildServiceWorker } from '../tools/precache.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const modeIds = Object.keys(MODES);

const useStorage = (context, stored) => {
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  };
  context.after(() => delete globalThis.localStorage);
};

test('sw.js keeps the files of today: run `npm run precache` after a change', () => {
  assert.equal(read('sw.js'), buildServiceWorker());
});

test('everything index.html and the manifest ask for is there, and kept for offline play', () => {
  const kept = [...read('sw.js').matchAll(/^ {2}'([^']+)',$/gm)].map(([, url]) => url);
  const manifest = JSON.parse(read('manifest.json'));
  const asked = [...read('index.html').matchAll(/(?:src|href)="((?!https?:|#|\.\.\/)[^"]+)"/g)].map(([, url]) => url);
  for (const url of [...asked, ...manifest.icons.map(({ src }) => src)]) assert.ok(kept.includes(url), url);
  for (const url of kept) assert.ok(statSync(new URL(`../${url}`, import.meta.url)).size > 0, url);
});

test('the icons have the size that the manifest says', () => {
  for (const { src, sizes } of JSON.parse(read('manifest.json')).icons.filter(({ src }) => src.endsWith('.png'))) {
    const png = readFileSync(new URL(`../${src}`, import.meta.url));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
});

test('the games move from one device to another as a text', async (context) => {
  const stored = new Map();
  useStorage(context, stored);
  const { exportSaves, importSaves, loadSave, readCode, writeSave } = await import('../src/storage.js');

  assert.equal(exportSaves(modeIds), '');
  const progress = { stage: 47, gold: 1.5e20, levels: { damage: 60 }, weapons: { chosen: { twin: 2 }, offer: ['saws'] } };
  writeSave('survivor', progress);
  const code = exportSaves(modeIds);

  stored.clear();
  writeSave('boss-rush', { stage: 3 });
  importSaves(readCode(`  ${code.slice(0, 20)}\n${code.slice(20)} `, modeIds));
  assert.deepEqual(loadSave('survivor').progress, progress);
  assert.equal(loadSave('boss-rush').progress.stage, 3, 'a mode that is not in the code stays');

  const wrap = (saves) => `URPG1:${btoa(JSON.stringify(saves))}`;
  for (const bad of ['', 'hello', code.slice(0, -30), 'URPG1:@@', wrap({}), wrap({ survivor: {} }), wrap({ other: { progress: { stage: 4 } } }), wrap(null)]) {
    assert.equal(readCode(bad, modeIds), null, bad);
  }
});

test('erasing a game touches neither the other ones nor the language', async (context) => {
  useStorage(context, new Map());
  const { eraseSave, loadLanguage, loadSave, writeLanguage, writeSave } = await import('../src/storage.js');
  writeLanguage('fr');
  writeSave('survivor', { stage: 47, cores: 12 });
  writeSave('boss-rush', { stage: 31 });
  eraseSave('survivor');
  eraseSave('chain-reaction'); // never played
  assert.equal(loadSave('survivor'), null);
  assert.equal(loadSave('boss-rush').progress.stage, 31);
  assert.equal(loadLanguage(), 'fr');
});
