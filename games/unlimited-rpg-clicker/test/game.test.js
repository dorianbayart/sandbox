import assert from 'node:assert/strict';
import test from 'node:test';
import { MODES } from '../src/content/modes/index.js';
import { BALANCE } from '../src/core/balance.js';
import { Game } from '../src/core/game.js';
import { seededRng } from '../src/core/math.js';
import { createEnemy } from '../src/core/systems/spawning.js';

const create = (modeId, progress, emit) =>
  new Game({ modeId, viewport: { width: 800, height: 600 }, progress, emit, rng: seededRng(1) });

const addEnemy = (game, type, x, y) => {
  const enemy = createEnemy(game, type, { x, y });
  game.enemies.push(enemy);
  return enemy;
};

// Survivor is left out: nobody drives, so its runs end early.
for (const modeId of Object.keys(MODES).filter((id) => !MODES[id].endsOnDefeat)) {
  test(`${modeId}: ten minutes without a tap still make progress`, () => {
    const game = create(modeId);
    for (let i = 0; i < 10 * 60 * 30; i++) {
      game.update(1 / 30);
      game.mode.shop.forEach((id) => game.buy(id));
    }
    assert.ok(game.progress.bestStage > 5, `stage ${game.progress.bestStage}`);
    assert.ok(Number.isFinite(game.progress.gold));
    assert.ok(game.enemies.length <= game.mode.crowd * 3, 'a cluster leaves three splinters');
  });
}

test('a tap hurts the enemy under it, not the others', () => {
  const game = create('boss-rush');
  const [target, other] = [addEnemy(game, 'mine', 100, 100), addEnemy(game, 'mine', 300, 100)];
  game.tap({ x: 105, y: 100 });
  game.tap({ x: 200, y: 300 });
  assert.ok(target.hp < target.maxHp);
  assert.equal(other.hp, other.maxHp);
});

test('the range that is shown is the range that is used', () => {
  const game = create('boss-rush', { gold: 1e6 });
  for (let i = 0; i < 10; i++) game.buy('range');
  assert.equal(game.stat('range'), 230);
  game.tank.x = 100;
  game.tank.y = 300;
  addEnemy(game, 'mine', 100 + 230 + 14 + 5, 300);
  game.spawnDelay = 10;
  game.step(0.001);
  assert.equal(game.projectiles.length, 0);
  game.enemies[0].x -= 10;
  game.step(0.001);
  assert.equal(game.projectiles.length, 1);
});

test('health, gold and prices grow without end', () => {
  const game = create('boss-rush', { stage: 51 });
  const enemy = createEnemy(game, 'mine', { x: 0, y: 0 });
  assert.ok(enemy.maxHp > 1e6 && enemy.gold > 1e4);
});

test('a chain spreads to the neighbours and pays more', () => {
  const game = create('chain-reaction');
  game.rng = () => 0.99; // no critical, no loot
  game.spawnDelay = 100;
  game.tank.reload = 100;
  const mines = [100, 150, 200].map((x) => addEnemy(game, 'mine', x, 100));
  for (const mine of mines) mine.hp = 1;
  game.tap(mines[0]);
  assert.equal(game.enemies.length, 2);
  for (let i = 0; i < 30; i++) game.update(1 / 60);
  assert.equal(game.enemies.length, 0);
  assert.equal(game.progress.bestChain, 3);
  assert.ok(Math.abs(game.progress.gold - 5 * 0.3 * (1 + 1.25 + 1.5)) < 1e-9);
});

test('survivor: a tap pushes small enemies, then has to recharge', () => {
  const game = create('survivor');
  const { x, y } = game.tank;
  const [hunter, boss] = [addEnemy(game, 'hunter', x + 50, y), addEnemy(game, 'bossHunter', x - 60, y)];
  game.tap({ x: 0, y: 0 });
  assert.equal(hunter.x, x + 110);
  assert.equal(boss.x, x - 60);
  const { hp } = boss;
  game.tap({ x: 0, y: 0 });
  assert.equal(boss.hp, hp);
});

for (const reason of ['tank', 'boss']) {
  test(`survivor: a defeat (${reason}) ends the run`, () => {
    const events = [];
    const worn = { base: 'barrel', rarity: 'common', level: 1, affixes: [{ id: 'damage', roll: 0 }] };
    const progress = { stage: 25, maxStage: 25, bestStage: 30, gold: 500, levels: { damage: 9 }, gear: { equipped: [worn], bag: [worn] } };
    const game = create('survivor', progress, (name, data) => events.push([name, data]));
    addEnemy(game, 'bossHunter', game.tank.x, game.tank.y);
    if (reason === 'tank') game.tank.hp = 0.01;
    else game.bossTime = 0.01;
    game.update(0.05);

    assert.deepEqual(events.at(-1), ['gameOver', { reason, stage: 25, bestStage: 30, gain: 3.25 }]);
    const { stage, gold, cores, bestStage } = game.progress;
    assert.deepEqual({ stage, gold, cores, bestStage }, { stage: 1, gold: 0, cores: 9, bestStage: 30 });
    assert.equal(game.inventory.equipped.length, 1);
    assert.equal(game.inventory.bag.length, 0);

    game.update(1);
    assert.equal(game.enemies.length, 0, 'nothing moves before the new run');
    game.newRun();
    game.update(1);
    assert.ok(game.enemies.length > 0);
  });
}

test('survivor: hunters do not pile up', () => {
  const game = create('survivor');
  const [a, b] = [addEnemy(game, 'hunter', 100, 100), addEnemy(game, 'hunter', 100, 100)];
  game.step(1 / 60);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 27);
});

test('a boss that gets away costs 10 stages too', () => {
  const game = create('chain-reaction', { stage: 25 });
  game.tank.reload = Infinity;
  for (let i = 0; i <= BALANCE.bossTime * 10 + 1; i++) game.update(0.1);
  assert.equal(game.progress.stage, 15);
});

test('boss rush: the boss fires, its shots reach the tank unless they are tapped', () => {
  const hpAfter = (defend) => {
    const game = create('boss-rush', { stage: 5 });
    game.tank.reload = Infinity;
    addEnemy(game, 'bossGunner', 400, 100);
    let shots = 0;
    for (let i = 0; i < 60 * 8; i++) {
      game.step(1 / 60);
      const shot = game.projectiles.find(({ type }) => type.hostile);
      if (shot && defend) {
        const { hp } = game.enemies[0];
        game.tap(shot);
        assert.equal(game.enemies[0].hp, hp, 'the tap is spent on the shot');
        shots++;
      }
    }
    return { hp: game.tank.hp, shots };
  };
  assert.equal(hpAfter(true).hp, 100);
  assert.ok(hpAfter(true).shots >= 4);
  assert.ok(hpAfter(false).hp < 90);
});

test('boss rush: losing the tank costs 10 stages and clears the shots', () => {
  const events = [];
  const game = create('boss-rush', { stage: 25, maxStage: 25 }, (name, data) => events.push([name, data]));
  addEnemy(game, 'bossGunner', 400, 100);
  for (let i = 0; i < 100; i++) game.step(1 / 60);
  game.damageTank(1000);
  game.step(1 / 60);
  assert.equal(game.progress.stage, 15);
  assert.equal(game.progress.maxStage, 25, 'the record stays');
  assert.deepEqual(events.at(-1), ['defeat', { reason: 'tank', from: 25, to: 15 }]);
  assert.equal(game.projectiles.length, 0);
  assert.equal(game.tank.hp, 100);

  for (let i = 0; i < 120; i++) game.step(1 / 60);
  assert.equal(game.enemies.length, 0, 'a moment of respite');
  assert.equal(game.bossTime, BALANCE.bossTime, 'the clock waits for the boss');
});

test('boss rush: never below stage 1, and no repair before a boss', () => {
  const game = create('boss-rush', { stage: 4 });
  game.tank.hp = 30;
  game.enterStage(5);
  assert.equal(game.tank.hp, 30);
  game.lose('tank');
  assert.equal(game.progress.stage, 1);
});

test('the boss health goes from full to empty', () => {
  const game = create('boss-rush', { stage: 5 });
  assert.equal(game.bossHealth, 1);
  const boss = addEnemy(game, 'bossMine', 100, 100);
  game.damage(boss, boss.maxHp / 4);
  assert.ok(Math.abs(game.bossHealth - 0.75) < 1e-9);
});

test('restart: not before stage 20, then keeps only the cores and the records', () => {
  assert.equal(create('boss-rush', { stage: 19, maxStage: 19 }).restart(), false);

  const game = create('boss-rush', { stage: 25, maxStage: 25, bestStage: 25, gold: 99, levels: { damage: 10 } });
  assert.equal(game.restartGain, 3.25);
  assert.equal(game.restart(), true);
  const { stage, gold, cores, bestStage, levels } = game.progress;
  assert.deepEqual({ stage, gold, cores, bestStage, levels }, { stage: 1, gold: 0, cores: 9, bestStage: 25, levels: {} });
  assert.equal(game.stat('damage'), 10 * 3.25);
});

test('ten stages further, a restart is worth it again, however many there were', () => {
  let cores = 0;
  for (let stage = 40; stage <= 200; stage += 10) {
    const game = create('boss-rush', { stage, maxStage: stage, cores });
    assert.ok(game.restartGain > 4, `stage ${stage}: ${game.restartGain}`);
    cores += game.coresOnRestart;
  }
});

test('offline: 10% of the income for one hour, and a clock set back costs nothing', () => {
  const game = create('boss-rush', { income: 2 });
  assert.equal(game.grantOffline(100), 20);
  assert.equal(game.grantOffline(-100), 0);
  assert.equal(game.grantOffline(1e9), 720);
});

test('offline: gear improves the time and the rate, never beyond playing', () => {
  const wear = (id, level) => create('boss-rush', { income: 2, gear: { equipped: [{ base: 'battery', rarity: 'common', level, affixes: [{ id, roll: 0.5 }] }] } });
  assert.ok(wear('offlineTime', 10).offlineMaxSeconds > 2 * 3600);
  assert.ok(wear('offlineRate', 10).offlineRate > 0.2);
  assert.equal(wear('offlineRate', 1e6).offlineRate, 1);
});

test('projectiles stop on obstacles', () => {
  const game = create('boss-rush');
  game.world.obstacles = [{ x: 450, y: 0, width: 20, height: 600 }];
  game.spawnDelay = 10;
  const enemy = addEnemy(game, 'mine', 500, 300);
  for (let i = 0; i < 60; i++) game.update(1 / 60);
  assert.equal(enemy.hp, enemy.maxHp);
  assert.equal(game.projectiles.length < 2, true);
});

test('a chain that ends the stage does not end the one of the boss with it', () => {
  const stages = [];
  const game = create('chain-reaction', { stage: 4, kills: 20 }, (name, { stage } = {}) => name === 'stage' && stages.push(stage));
  game.rng = () => 0.99;
  game.spawnDelay = 100;
  game.tank.reload = 100;
  for (let i = 0; i < 10; i++) addEnemy(game, 'mine', 100 + i, 100).hp = 1;
  game.tap({ x: 100, y: 100 });
  for (let i = 0; i < 60; i++) game.update(1 / 60);
  assert.deepEqual(stages, [5]);
  assert.ok(game.enemies.length === 1 && game.enemies[0].type.boss);
});

test('the walls change every ten stages, and back after a defeat or a restart', () => {
  const records = [];
  const game = create('boss-rush', { stage: 10, bestStage: 10 }, (name, data) => name === 'stage' && records.push(data.isRecord));
  assert.equal(game.world.obstacles.length, 0);
  game.enterStage(11);
  const [first] = game.world.obstacles;
  assert.ok(first);
  game.enterStage(20);
  assert.deepEqual(game.world.obstacles[0], first);
  game.enterStage(21);
  assert.notDeepEqual(game.world.obstacles[0], first);
  game.lose('tank');
  assert.deepEqual(game.world.obstacles[0], first);
  assert.deepEqual(records, [true, true, true, false], 'news are only for the first time');

  const late = create('boss-rush', { stage: 25, maxStage: 25 });
  assert.ok(late.world.obstacles.length > 0, 'a save opens on its map');
  late.resize({ width: 500, height: 500 });
  assert.ok(late.world.obstacles.every(({ x, y, width, height }) => x + width < 500 && y + height < 500));
  late.restart();
  assert.equal(late.world.obstacles.length, 0);
});

test('a cluster leaves three splinters', () => {
  const game = create('survivor', { stage: 11 });
  game.spawnDelay = 100;
  const cluster = addEnemy(game, 'clusterHunter', 100, 100);
  game.damage(cluster, cluster.maxHp);
  assert.deepEqual(game.enemies.map(({ type }) => type.sprite), ['splinter', 'splinter', 'splinter']);
});

test('the wave of Survivor destroys the shots around the tank', () => {
  const game = create('survivor', { stage: 16 });
  game.spawnDelay = 100;
  const gunner = addEnemy(game, 'gunner', game.tank.x + 150, game.tank.y);
  gunner.reload = 0;
  game.step(0.001);
  assert.equal(game.shotsWithin(game.tank, 150).length, 1);
  game.shotsWithin(game.tank, 150)[0].x -= 60;
  game.tap(game.tank);
  assert.equal(game.shotsWithin(game.tank, 150).length, 0);
});
