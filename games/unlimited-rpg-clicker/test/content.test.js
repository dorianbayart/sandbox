import assert from 'node:assert/strict';
import test from 'node:test';
import { ENEMIES } from '../src/content/enemies.js';
import { MAPS } from '../src/content/maps.js';
import { MODES } from '../src/content/modes/index.js';
import { PROJECTILES } from '../src/content/projectiles.js';
import { UPGRADES } from '../src/content/upgrades.js';
import { AFFIXES } from '../src/content/gear/affixes.js';
import { BASES } from '../src/content/gear/bases.js';
import { SCRIPTS } from '../src/demo/bot.js';
import { SPRITES } from '../src/view/sprites.js';

test('modes only refer to content that exists', () => {
  for (const [id, mode] of Object.entries(MODES)) {
    for (const { map } of mode.maps) assert.ok(MAPS[map], `${id}: ${map}`);
    assert.ok(PROJECTILES[mode.projectile], `${id}: projectile`);
    assert.ok(SCRIPTS[id], `${id}: a script for the demo of the menu`);
    assert.ok(['auto', 'manual'].includes(mode.control), `${id}: control`);
    for (const upgrade of mode.shop) assert.ok(UPGRADES[upgrade], `${id}: ${upgrade}`);
    for (const enemy of [mode.boss, ...mode.enemies.map(({ type }) => type)]) assert.ok(ENEMIES[enemy], `${id}: ${enemy}`);
    for (const list of [mode.maps, mode.enemies]) assert.ok(list.some(({ from = 1 }) => from === 1), `${id}: something for stage 1`);
  }
});

test('the first ten stages have one kind of enemy and no obstacle', () => {
  for (const [id, { maps, enemies }] of Object.entries(MODES)) {
    assert.equal(enemies.filter(({ from = 1 }) => from <= 10).length, 1, id);
    for (const { map, from = 1 } of maps) assert.ok(from > 10 || !MAPS[map].walls.length, `${id}: ${map}`);
  }
});

test('enemies and projectiles have a sprite', () => {
  for (const { sprite } of [...Object.values(ENEMIES), ...Object.values(PROJECTILES)]) assert.ok(SPRITES[sprite], sprite);
});

test('armed enemies fire a hostile projectile', () => {
  for (const [id, { weapon }] of Object.entries(ENEMIES)) if (weapon) assert.ok(PROJECTILES[weapon.projectile]?.hostile, id);
});

test('families of items have a sprite and a main affix', () => {
  for (const [id, { sprite, main }] of Object.entries(BASES)) {
    assert.ok(SPRITES[sprite], id);
    assert.ok(AFFIXES[main], id);
  }
});

test('sprites are rectangles made of known characters', () => {
  for (const [id, { rows }] of Object.entries(SPRITES)) {
    for (const row of rows) {
      assert.equal(row.length, rows[0].length, id);
      assert.match(row, /^[#o+.]+$/, id);
    }
  }
});
