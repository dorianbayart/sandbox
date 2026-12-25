import assert from 'node:assert/strict';
import test from 'node:test';
import { ENEMIES } from '../src/content/enemies.js';
import { mapAt } from '../src/content/maps.js';
import { MODES } from '../src/content/modes/index.js';
import { PROJECTILES } from '../src/content/projectiles.js';
import { UPGRADES } from '../src/content/upgrades.js';
import { AFFIXES } from '../src/content/gear/affixes.js';
import { BASES } from '../src/content/gear/bases.js';
import { SCRIPTS } from '../src/demo/bot.js';
import { newsOf } from '../src/ui/news.js';
import { SPRITES } from '../src/view/sprites.js';

test('modes only refer to content that exists', () => {
  for (const [id, mode] of Object.entries(MODES)) {
    assert.ok(PROJECTILES[mode.projectile], `${id}: projectile`);
    assert.ok(SCRIPTS[id], `${id}: a script for the demo of the menu`);
    assert.ok(['auto', 'manual'].includes(mode.control), `${id}: control`);
    for (const upgrade of mode.shop) assert.ok(UPGRADES[upgrade], `${id}: ${upgrade}`);
    for (const enemy of [mode.boss, ...mode.enemies.map(({ type }) => type)]) assert.ok(ENEMIES[enemy], `${id}: ${enemy}`);
    assert.ok(mode.enemies.some(({ from = 1 }) => from === 1), `${id}: an enemy for stage 1`);
  }
});

test('novelties come one at a time, after the first ten stages', () => {
  assert.equal(mapAt(10).walls.length, 0);
  for (const [id, mode] of Object.entries(MODES)) {
    const news = [];
    for (let stage = 2; stage <= 100; stage++) {
      const newcomers = mode.enemies.filter(({ from }) => from === stage).length;
      const isNewMap = mapAt(stage) !== mapAt(stage - 1);
      assert.ok(newcomers + isNewMap <= 1, `${id}, stage ${stage}`);
      if (newcomers || isNewMap) news.push(stage);
      assert.equal(Boolean(newsOf(mode, stage)), Boolean(newcomers || isNewMap), `${id}, stage ${stage}: a text`);
    }
    assert.equal(news[0], 11, id);
    news.slice(1).forEach((stage, i) => assert.ok(stage - news[i] >= 5, `${id}: ${news[i]} then ${stage}`));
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
