import assert from 'node:assert/strict';
import test from 'node:test';
import { MODES } from '../src/content/modes/index.js';
import { WEAPONS } from '../src/content/weapons/index.js';
import { weaponsFor } from '../src/core/arsenal.js';
import { Game } from '../src/core/game.js';
import { distance, seededRng } from '../src/core/math.js';
import { createEnemy } from '../src/core/systems/spawning.js';
import { SPRITES } from '../src/view/sprites.js';
import { ICONS } from '../src/view/icons.js';

const create = (modeId, { chosen = {}, emit, rng = () => 0.99, ...progress } = {}) =>
  new Game({ modeId, viewport: { width: 800, height: 600 }, rng, emit, progress: { ...progress, weapons: { chosen } } });

/** A game with only the enemies that are added: mines that survive anything. */
const createRange = (modeId, chosen, options) => {
  const game = create(modeId, { chosen, ...options });
  game.spawnDelay = Infinity;
  return game;
};
const addMine = (game, dx, dy = 0, type = 'mine') => {
  const mine = createEnemy(game, type, { x: game.tank.x + dx, y: game.tank.y + dy });
  mine.maxHp = mine.hp = 1e9;
  game.enemies.push(mine);
  return mine;
};
const lost = ({ hp, maxHp }) => maxHp - hp;
const run = (game, seconds) => {
  for (let i = 0; i < seconds * 60; i++) game.step(1 / 60);
};
/** The next shot of the tank and nothing else, until it is over. */
const fireOnce = (game, seconds = 1) => {
  game.step(0.001);
  game.tank.reload = Infinity;
  run(game, seconds);
};

test('every special weapon has an icon, which is not a duplicate', () => {
  for (const id of Object.keys(WEAPONS)) assert.ok(SPRITES[id] ?? ICONS[id], id);
  for (const id of Object.keys(ICONS)) assert.ok(WEAPONS[id] && !SPRITES[id], id);
});

test('each mode has a wide choice, and no weapon that is useless there', () => {
  for (const mode of Object.values(MODES)) assert.ok(weaponsFor(mode).length >= 30, String(weaponsFor(mode).length));
  assert.ok(!weaponsFor(MODES['chain-reaction']).includes('reactive'), 'nothing hurts the tank there');
  assert.ok(!weaponsFor(MODES['boss-rush']).includes('charges'), 'nobody would step on them');
});

for (const [modeId, mode] of Object.entries(MODES)) {
  test(`${modeId}: every weapon at once, at its best, and the game still holds`, () => {
    const chosen = Object.fromEntries(weaponsFor(mode).map((id) => [id, WEAPONS[id].max]));
    const game = create(modeId, { chosen, stage: 41, maxStage: 41, levels: { damage: 40, click: 30, speed: 20, armor: 60 }, rng: seededRng(4) });
    const start = performance.now();
    for (let i = 0; i < 40 * 60; i++) {
      game.update(1 / 60);
      if (game.isOver) game.newRun();
      assert.ok(game.projectiles.length < 260, `${game.projectiles.length} projectiles`);
      assert.ok(game.gadgets.length < 60, `${game.gadgets.length} gadgets`);
    }
    const perStep = (performance.now() - start) / (40 * 60);
    assert.ok(perStep < 8, `${perStep.toFixed(2)} ms per step`);
    const { gold } = game.progress;
    assert.ok(Number.isFinite(gold) && Number.isFinite(game.tank.x) && gold > 0);
  });
}

test('one choice for each boss beaten since the last restart, never twice for the same one', () => {
  const game = create('boss-rush', { stage: 5, maxStage: 5, rng: seededRng(1) });
  assert.equal(game.weaponsDue, 0);
  assert.deepEqual(game.offerWeapons(), []);
  game.enterStage(6);
  assert.equal(game.weaponsDue, 1);
  const offer = [...game.offerWeapons()];
  assert.equal(new Set(offer).size, 3);
  assert.deepEqual(game.offerWeapons(), offer, 'asking again deals nothing new');
  assert.equal(game.takeWeapon(Object.keys(WEAPONS).find((id) => !offer.includes(id))), false);
  assert.equal(game.takeWeapon(offer[1]), true);
  assert.equal(game.arsenal.rank(offer[1]), 1);
  assert.equal(game.weaponsDue, 0);
  game.lose('tank');
  game.enterStage(6);
  assert.equal(game.weaponsDue, 0, 'the same boss again');
  assert.equal(game.arsenal.rank(offer[1]), 1, 'a defeat takes no weapon');
});

test('the offer and the weapons survive a save, whatever was written in it', () => {
  const game = create('boss-rush', { stage: 11, maxStage: 11, rng: seededRng(1) });
  game.takeWeapon(game.offerWeapons()[0]);
  const offer = [...game.offerWeapons()];
  const save = JSON.parse(JSON.stringify(game.progress));
  const again = new Game({ modeId: 'boss-rush', viewport: game.viewport, progress: save, rng: seededRng(99) });
  assert.deepEqual(again.arsenal.chosen, game.arsenal.chosen);
  assert.deepEqual(again.offerWeapons(), offer);

  const odd = create('boss-rush', { chosen: { twin: 99, toString: 1, nope: 2, burn: 'x', charges: 1 } });
  assert.deepEqual(odd.arsenal.chosen, { twin: WEAPONS.twin.max });
});

test('a restart takes the special weapons away, and other ones are offered', () => {
  const game = create('boss-rush', { chosen: { saws: 2, homing: 1 }, stage: 26, maxStage: 26, rng: seededRng(8) });
  assert.ok(game.restart());
  assert.deepEqual(game.arsenal.active, []);
  assert.equal(game.weaponsDue, 0);
  const offers = Array.from({ length: 20 }, () => {
    game.start({ ...game.progress, stage: 6, maxStage: 6, gear: {}, weapons: {} });
    return game.offerWeapons().join();
  });
  assert.ok(new Set(offers).size > 15, 'at random');
});

test('nothing more to choose once every weapon is at its best', () => {
  const chosen = Object.fromEntries(weaponsFor(MODES.survivor).map((id) => [id, WEAPONS[id].max]));
  const game = create('survivor', { chosen, stage: 900, maxStage: 900 });
  assert.equal(game.weaponsDue, 0);
  assert.deepEqual(game.offerWeapons(), []);
});

test('a chosen weapon and the one of a legendary item add up', () => {
  const twin = { base: 'barrel', rarity: 'legendary', level: 20, affixes: [{ id: 'damage', roll: 0.5 }], power: 'twin' };
  const game = create('boss-rush', { chosen: { twin: 1 }, gear: { equipped: [twin] } });
  assert.equal(game.arsenal.rank('twin'), 2);
  assert.equal(game.arsenal.barrels.length, 3);
  game.inventory.bag.push({ ...twin, power: 'saws' });
  game.inventory.equip(game.inventory.bag[0]);
  assert.equal(game.arsenal.rank('saws'), 1, 'as soon as it is worn');
  assert.equal(game.progress.weapons.chosen.saws, undefined, 'without being kept for ever');
});

test('barrels: one shell each, all around', () => {
  const game = createRange('survivor', { twin: 1, allRound: 1 });
  const around = [addMine(game, 80), addMine(game, 0, 95), addMine(game, -95), addMine(game, 0, -95)];
  fireOnce(game);
  const damage = game.stat('damage');
  assert.deepEqual(around.map((mine) => Math.round(lost(mine) / damage)), [2, 1, 1, 1]);
});

test('the tank does not stop where a wall takes half of its shells', () => {
  const game = createRange('boss-rush', { twin: 1 });
  game.world = { ...game.world, obstacles: [{ x: 380, y: 200, width: 160, height: 28 }] };
  Object.assign(game.tank, { x: 460, y: 330 });
  const mine = createEnemy(game, 'mine', { x: 420, y: 150 });
  mine.maxHp = mine.hp = 1e9;
  game.enemies.push(mine);
  let launched = 0;
  const { launch } = game;
  game.launch = (...args) => {
    if (game.time > 6) launched++;
    launch.apply(game, args);
  };
  run(game, 6);
  const before = lost(mine);
  run(game, 6);
  const hits = (lost(mine) - before) / game.stat('damage');
  assert.ok(launched > 10 && hits > launched * 0.9, `${hits} hits for ${launched} shells`);
});

test('shells: piercing, ricochet, fragments and bouncing', () => {
  const piercing = createRange('boss-rush', { piercing: 1 });
  const row = [50, 85, 105, 140].map((dx) => addMine(piercing, dx));
  fireOnce(piercing);
  assert.deepEqual(row.map((mine) => lost(mine) > 0), [true, true, true, false]);

  const ricochet = createRange('boss-rush', { ricochet: 2 });
  const [first, second, third, fourth] = [addMine(ricochet, 80), addMine(ricochet, 80, 120), addMine(ricochet, 80, 240), addMine(ricochet, 200, 240)];
  fireOnce(ricochet, 2);
  assert.ok(lost(first) > lost(second) && lost(second) > lost(third) && lost(third) > 0);
  assert.equal(lost(fourth), 0, 'two jumps, no more');

  const fragments = createRange('boss-rush', { fragments: 4 });
  addMine(fragments, 80);
  fragments.step(0.001);
  fragments.tank.reload = Infinity;
  let most = 0;
  for (let i = 0; i < 60; i++) {
    fragments.step(1 / 60);
    most = Math.max(most, fragments.projectiles.length);
  }
  assert.equal(most, WEAPONS.fragments.at(4).count);

  const bouncing = createRange('boss-rush', { bouncing: 1 });
  bouncing.launch('shell', { x: 700, y: 300, angle: 0 });
  const target = addMine(bouncing, 100);
  bouncing.tank.reload = Infinity;
  run(bouncing, 0.8);
  assert.ok(Math.abs(lost(target) - 1.5 * bouncing.stat('damage')) < 1e-6, 'comes back from the edge, stronger');
});

test('homing shells keep to the enemy they were aimed at, and find one when there is none ahead', () => {
  const game = createRange('boss-rush', { homing: 1 });
  const [aimed, beside] = [addMine(game, 100), addMine(game, 75, 75)];
  fireOnce(game);
  assert.ok(lost(aimed) > 0);
  assert.equal(lost(beside), 0);
  game.launch('shell', { angle: Math.PI / 2 - 0.3 });
  run(game, 1);
  assert.ok(lost(beside) > 0);
});

test('frost slows and weakens, fire goes on for a while', () => {
  const frost = createRange('survivor', { frost: 4 });
  const [cold, warm] = [addMine(frost, 100, 0, 'hunter'), addMine(frost, 0, 200, 'hunter')];
  const [coldStart, warmStart] = [distance(cold, frost.tank), distance(warm, frost.tank)];
  fireOnce(frost);
  assert.ok(coldStart - distance(cold, frost.tank) < 0.7 * (warmStart - distance(warm, frost.tank)));
  const before = lost(cold);
  frost.damage(cold, 100);
  assert.equal(Math.round(lost(cold) - before), 160);

  const burn = createRange('boss-rush', { burn: 2 });
  const mine = addMine(burn, 90);
  fireOnce(burn, 5);
  const expected = burn.stat('damage') + 0.4 * 3 * burn.firepower;
  assert.ok(Math.abs(lost(mine) - expected) < 0.25 * burn.firepower, `${lost(mine)} for ${expected}`);
  assert.equal(mine.burn, null);
});

test('machines: drones and saws follow the tank, and leave with their weapon', () => {
  const game = createRange('boss-rush', { drones: 3, saws: 1 });
  const mine = addMine(game, 90);
  game.tank.reload = Infinity;
  run(game, 3);
  assert.equal(game.gadgets.length, 5);
  assert.ok(game.gadgets.every((gadget) => distance(gadget, game.tank) < 120));
  assert.ok(lost(mine) > 0);
  game.arsenal.chosen = {};
  game.refreshArsenal();
  run(game, 0.1);
  assert.equal(game.gadgets.length, 0);
});

test('machines: a black hole pulls everyone but the boss together, then implodes', () => {
  const game = createRange('boss-rush', { vortex: 4 });
  game.tank.reload = Infinity;
  const mines = [addMine(game, 100, 100), addMine(game, 180, 100), addMine(game, 140, 160)];
  const boss = addMine(game, 140, 40, 'bossMine');
  const start = { x: boss.x, y: boss.y };
  run(game, 7.2); // comes after 5 s, and pulls for 2 s
  const spread = Math.max(...mines.map((a) => Math.max(...mines.map((b) => distance(a, b)))));
  assert.ok(spread < 40, `${spread}`);
  assert.deepEqual({ x: boss.x, y: boss.y }, start);
  assert.ok(mines.every((mine) => lost(mine) > 0));
});

test('machines: missiles, bombs and lightning reach what is behind a wall', () => {
  for (const id of ['missiles', 'mortar', 'lightning', 'rail']) {
    const game = createRange('boss-rush', { [id]: 1 });
    game.world = { ...game.world, obstacles: [{ x: 450, y: 100, width: 28, height: 400 }] };
    const hidden = addMine(game, 100);
    const visible = id === 'rail' && addMine(game, -90); // the tank needs someone to fire at
    if (visible) hidden.x = game.tank.x - 200;
    if (visible) game.world.obstacles = [{ x: 250, y: 280, width: 28, height: 40 }];
    game.tank.speed = 0;
    run(game, 8);
    assert.ok(lost(hidden) > 0, id);
  }
});

test('machines: a charge waits for someone to step on it', () => {
  const game = createRange('survivor', { charges: 1 });
  game.tank.reload = Infinity;
  const far = addMine(game, 300);
  run(game, 2.1);
  assert.equal(game.gadgets.length, 1);
  assert.equal(lost(far), 0);
  const [charge] = game.gadgets;
  Object.assign(far, { x: charge.x, y: charge.y });
  game.step(1 / 60);
  assert.ok(lost(far) > 0);
  assert.ok(!game.gadgets.includes(charge));
});

test('taps: conductor, echo and quake', () => {
  const click = (id, mines) => {
    const game = createRange('boss-rush', { [id]: 1 });
    game.tank.reload = Infinity;
    const targets = mines.map(([dx, dy]) => addMine(game, dx, dy));
    game.tap(targets[0]);
    run(game, 0.5);
    return targets.map((mine) => Number((lost(mine) / game.stat('click')).toFixed(2)));
  };
  assert.deepEqual(click('conductor', [[0, 100], [50, 100], [100, 100], [150, 100]]), [1, 0.75, 0.75, 0]);
  assert.deepEqual(click('echo', [[0, 100], [50, 100]]), [1.75, 0]);
  assert.deepEqual(click('quake', [[0, 100], [50, 100], [100, 100]]), [1, 0.6, 0]);
});

test('kills: fury speeds the cannon up for a while', () => {
  const reloadAfter = (kills) => {
    const game = createRange('boss-rush', { fury: 1 });
    addMine(game, 90);
    for (let i = 0; i < kills; i++) game.trigger('onKill', { x: 0, y: 0 });
    game.step(0.001);
    return game.tank.reload;
  };
  assert.ok(Math.abs(reloadAfter(0) / reloadAfter(2) - 1.2) < 1e-9);
  assert.ok(Math.abs(reloadAfter(0) / reloadAfter(50) - 1.5) < 1e-9, 'with a limit');
});

test('defences: the interceptor shoots down what the boss fires, the armor strikes back', () => {
  const hpAfter = (chosen) => {
    const game = createRange('boss-rush', chosen, { stage: 5 });
    game.tank.reload = Infinity;
    const boss = addMine(game, 0, -200, 'bossGunner');
    game.tank.speed = 0;
    run(game, 12);
    return { tank: game.tank.hp, boss: lost(boss) };
  };
  assert.ok(hpAfter({}).tank < 90);
  assert.equal(hpAfter({ interceptor: 2 }).tank, 100);

  const game = createRange('survivor', { reactive: 1 });
  game.tank.reload = Infinity;
  const hunter = addMine(game, 25, 0, 'hunter');
  run(game, 0.5);
  assert.ok(Math.abs(lost(hunter) - game.firepower) < 1e-6, 'once a second at most');
});
