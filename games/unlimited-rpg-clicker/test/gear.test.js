import assert from 'node:assert/strict';
import test from 'node:test';
import { AFFIXES } from '../src/content/gear/affixes.js';
import { BASES } from '../src/content/gear/bases.js';
import { MODES } from '../src/content/modes/index.js';
import { Game } from '../src/core/game.js';
import { BAG_SIZE, Inventory, SLOTS } from '../src/core/inventory.js';
import { generateItem, isItem, itemBonuses } from '../src/core/items.js';
import { itemName, t } from '../src/i18n/index.js';
import { seededRng } from '../src/core/math.js';
import { createEnemy } from '../src/core/systems/spawning.js';

const barrel = (level, extra = {}) => ({ base: 'barrel', rarity: 'common', level, affixes: [{ id: 'damage', roll: 0.5 }], ...extra });
const create = (modeId, equipped = [], progress = {}) => {
  const game = new Game({ modeId, viewport: { width: 800, height: 600 }, progress: { ...progress, gear: { equipped } }, rng: () => 0.99 });
  game.spawnDelay = Infinity;
  return game;
};
const addMine = (game, x, y) => {
  const mine = createEnemy(game, 'mine', { x, y });
  game.enemies.push(mine);
  return mine;
};

test('generated items are valid, named, and useful in their mode', () => {
  const rng = seededRng(7);
  for (const mode of Object.values(MODES)) {
    for (let i = 0; i < 500; i++) {
      const item = generateItem({ mode, level: 1 + i * 10, fromBoss: i % 2 === 0, rng });
      assert.ok(isItem(item));
      assert.ok(itemName(item).includes(t.gear.bases[item.base]));
      const ids = item.affixes.map(({ id }) => id);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(!AFFIXES[id].needs || mode.shop.includes(AFFIXES[id].needs), id);
      assert.equal(item.rarity === 'legendary', item.power !== undefined);
      assert.ok(i % 2 || item.rarity !== 'common', 'a boss never drops a common item');
    }
  }
});

test('epic and legendary items wait for their stage', () => {
  const rng = seededRng(3);
  const found = (level) => {
    const drop = (_, i) => generateItem({ mode: MODES['boss-rush'], level, fromBoss: i % 2 === 0, rng }).rarity;
    return new Set(Array.from({ length: 1000 }, drop));
  };
  assert.deepEqual([...found(9)].sort(), ['common', 'rare']);
  assert.deepEqual([...found(19)].sort(), ['common', 'epic', 'rare']);
  assert.equal(found(20).size, 4);
});

test('cannon bonuses never stop growing, fire rate stays bounded', () => {
  const value = (id, level) => itemBonuses({ level, affixes: [{ id, roll: 1 }] })[0].value;
  assert.ok(value('damage', 10_000) > 100 * value('damage', 10));
  assert.ok(value('speed', 1e9) < 0.9);
});

test('slots fill first, then the bag, then the worst item goes', () => {
  const inventory = new Inventory();
  for (let level = 10; level < 10 + SLOTS + BAG_SIZE; level++) assert.equal(inventory.add(barrel(level)), null);
  assert.equal(inventory.equipped.length, SLOTS);
  const poor = barrel(1);
  assert.equal(inventory.add(poor), poor);
  assert.equal(inventory.add(barrel(50)).level, 10 + SLOTS);
  assert.equal(inventory.bag.length, BAG_SIZE);
});

test('an exchange does what the comparison announced', () => {
  const inventory = new Inventory({ equipped: [barrel(1), barrel(2), barrel(3)], bag: [barrel(40)] });
  const [item] = inventory.bag;
  const [worn] = inventory.equipped;
  const before = inventory.bonus('damage');
  const { damage } = inventory.compare(item, worn);
  assert.equal(inventory.equip(item), false, 'no free slot');
  assert.equal(inventory.equip(item, worn), true);
  assert.ok(Math.abs(inventory.bonus('damage') - before - damage) < 1e-9);
  assert.deepEqual(inventory.bag, [worn]);
});

test('gear survives a save, and invalid items are dropped', () => {
  const game = create('boss-rush', [barrel(20, { rarity: 'legendary', power: 'twin' })]);
  const gear = JSON.parse(JSON.stringify(game.progress)).gear;
  const again = create('boss-rush', [...gear.equipped, { base: 'nope' }, null, barrel(3, { power: 'toString' })]);
  assert.equal(again.inventory.equipped.length, 1);
  assert.equal(again.stat('damage'), game.stat('damage'));
  assert.ok(game.stat('damage') > 10);
});

test('a restart keeps what is worn, not the bag', () => {
  const game = create('boss-rush', [barrel(1)], { stage: 25, maxStage: 25 });
  game.inventory.bag.push(barrel(2));
  game.restart();
  assert.equal(game.inventory.equipped.length, 1);
  assert.equal(game.inventory.bag.length, 0);
});

test('powers: twin, piercing and conductor', () => {
  const legendary = (power) => ({ ...barrel(1), rarity: 'legendary', power });

  const twin = create('boss-rush', [legendary('twin')]);
  addMine(twin, twin.tank.x + 60, twin.tank.y);
  twin.step(0.001);
  assert.equal(twin.projectiles.length, 2);

  const far = create('boss-rush', [legendary('twin')], { levels: { range: 15 } });
  const target = addMine(far, far.tank.x + far.stat('range'), far.tank.y);
  far.step(0.001);
  far.tank.reload = 10;
  for (let i = 0; i < 60; i++) far.step(1 / 60);
  assert.ok(Math.abs(target.maxHp - target.hp - 2 * far.stat('damage')) < 1e-9, 'both shells hit at full range');

  const piercing = create('boss-rush', [legendary('piercing')]);
  const row = [50, 85, 120, 155].map((dx) => addMine(piercing, piercing.tank.x + dx, piercing.tank.y));
  piercing.step(0.001);
  piercing.tank.reload = 10;
  for (let i = 0; i < 40; i++) piercing.step(1 / 60);
  assert.deepEqual(row.map(({ hp, maxHp }) => hp < maxHp), [true, true, true, false]);

  const conductor = create('boss-rush', [legendary('conductor')]);
  const mines = [100, 150, 200, 250].map((x) => addMine(conductor, x, 100));
  conductor.tap(mines[0]);
  assert.deepEqual(mines.map(({ hp, maxHp }) => hp < maxHp), [true, true, true, false]);
});
