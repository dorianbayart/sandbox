import assert from 'node:assert/strict';
import test from 'node:test';
import { AFFIXES } from '../src/content/gear/affixes.js';
import { BASES } from '../src/content/gear/bases.js';
import { WEAPONS } from '../src/content/weapons/index.js';
import { RARITIES } from '../src/content/gear/rarities.js';
import { MODES } from '../src/content/modes/index.js';
import { UPGRADES } from '../src/content/upgrades.js';
import { itemName, LANGUAGES, preferredLanguage, setLanguage } from '../src/i18n/index.js';
import { formatBonus, formatDuration, STAT_FORMATS } from '../src/ui/format.js';
import { readFileSync } from 'node:fs';

/** An adjective of a language can be one word or a list of agreements: both are a text. */
const paths = (node, path = '') =>
  typeof node === 'object' && !Array.isArray(node)
    ? Object.entries(node).flatMap(([key, child]) => paths(child, `${path}.${key}`))
    : [`${path}: ${typeof node === 'function' ? 'function' : 'text'}`];

test('all languages have the same texts', () => {
  for (const [id, texts] of Object.entries(LANGUAGES)) assert.deepEqual(paths(texts).sort(), paths(LANGUAGES.en).sort(), id);
});

test('everything in content/ has its texts', () => {
  const { gear, modes, upgrades, weapons } = LANGUAGES.en;
  const pairs = [[MODES, modes], [UPGRADES, upgrades], [BASES, gear.bases], [AFFIXES, gear.affixes], [WEAPONS, weapons], [RARITIES, gear.rarities]];
  for (const [content, texts] of pairs) assert.deepEqual(Object.keys(content).sort(), Object.keys(texts).sort());
  for (const [id, { format = 'compact' }] of Object.entries(UPGRADES)) assert.ok(STAT_FORMATS[format], id);
});

test('the texts named in index.html exist', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const names = [...html.matchAll(/data-t(?:-label)?="([^"]+)"/g)].map(([, name]) => name);
  assert.ok(names.length > 10);
  for (const name of names) assert.equal(typeof name.split('.').reduce((node, key) => node?.[key], LANGUAGES.en), 'string', name);
});

test('the language of the browser is used when the game speaks it', () => {
  assert.equal(preferredLanguage(['fr-CA', 'en']), 'fr');
  assert.equal(preferredLanguage(['de', 'fr']), 'fr');
  assert.equal(preferredLanguage(['de']), 'en');
  assert.equal(preferredLanguage([]), 'en');
});

test('the special weapons say what they do at any rank, without a hole in the text', () => {
  for (const { weapons } of Object.values(LANGUAGES)) {
    for (const [id, { at }] of Object.entries(WEAPONS)) {
      const texts = [1, 2, 3, 4, 5, 6, 7].map((rank) => weapons[id].text(at(rank)));
      for (const text of texts) assert.doesNotMatch(text, /undefined|NaN|Infinity|\d\.\d{3}| {2}/, `${id}: ${text}`);
      assert.notEqual(texts[0], texts[1], `${id}: rank 2 says what is better`);
    }
  }
});

test('names and numbers follow the language', (context) => {
  context.after(() => setLanguage('en'));
  const affixes = ['offlineTime', 'damage', 'armor'].map((id) => ({ id, roll: 0.5 }));
  const item = { base: 'battery', rarity: 'legendary', level: 20, affixes, power: 'twin' };
  assert.equal(itemName(item), 'Heavy Battery of the Bear (Twin Cannon)');
  assert.equal(formatBonus(0.045), '+4.5%');
  assert.equal(formatDuration(9000), '2h 30');
  setLanguage('fr');
  assert.equal(itemName(item), 'Batterie lourde de l’Ours (Tir jumelé)');
  assert.equal(itemName({ ...item, base: 'glove', power: undefined }), 'Gant lourd de l’Ours');
  assert.equal(formatBonus(0.045), '+4,5\u00a0%');
  assert.equal(LANGUAGES.fr.defeat.lost(1), 'Tu recules de 1\u00a0niveau.');
  assert.equal(LANGUAGES.fr.defeat.lost(10), 'Tu recules de 10\u00a0niveaux.');
  assert.equal(formatDuration(9000), '2\u00a0h\u00a030');
});
