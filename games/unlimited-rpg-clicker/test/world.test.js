import assert from 'node:assert/strict';
import test from 'node:test';
import { Tally } from '../src/view/tally.js';
import { constrain, createWorld, isClear, obstacleAt, push } from '../src/core/world.js';

const viewport = { width: 800, height: 600 };
const wall = { x: 100, y: 100, width: 50, height: 50 };
const world = { ...viewport, obstacles: [wall] };

test('a map without size fills the viewport, a map with one ignores it', () => {
  assert.equal(createWorld({ size: null, walls: [] }, viewport).width, 800);
  assert.equal(createWorld({ size: { width: 2000, height: 2000 }, walls: [] }, viewport).width, 2000);
});

test('bodies are pushed out of obstacles, from the edge and from the inside', () => {
  for (const start of [{ x: 95, y: 125 }, { x: 104, y: 125 }]) {
    const body = { ...start, radius: 10 };
    constrain(world, body);
    assert.deepEqual([body.x, body.y], [90, 125]);
  }
});

test('bodies stay in the bounds', () => {
  const body = { x: -50, y: 9999, radius: 10 };
  constrain(world, body);
  assert.deepEqual([body.x, body.y], [10, 590]);
});

test('obstacleAt takes the radius into account', () => {
  assert.equal(obstacleAt(world, { x: 125, y: 125 }), wall);
  assert.equal(obstacleAt(world, { x: 95, y: 125 }), undefined);
  assert.equal(obstacleAt(world, { x: 95, y: 125 }, 10), wall);
});

test('walls are placed by share of the field', () => {
  const { obstacles } = createWorld({ size: null, walls: [{ x: 0.5, y: 0.25, length: 0.2 }] }, viewport);
  assert.deepEqual(obstacles, [{ x: 338, y: 136, width: 124, height: 28 }]);
});

test('a way is clear when the whole body goes through', () => {
  const [left, right] = [{ x: 50, y: 80 }, { x: 250, y: 80 }];
  assert.ok(isClear(world, left, right, 20));
  assert.ok(!isClear(world, left, right, 25));
  assert.ok(!isClear(world, { x: 50, y: 125 }, { x: 250, y: 125 }, 1));
  assert.ok(isClear(world, { x: 90, y: 50 }, { x: 90, y: 200 }, 10), 'along the wall');
});

test('a body pushed against a wall does not jump over it', () => {
  const body = { x: 90, y: 125, radius: 10 };
  push(world, body, 0, 90);
  assert.deepEqual([body.x, body.y], [90, 125]);
});

test('hits in a row on the same enemy make one number, that grows', () => {
  const tally = new Tally();
  const [a, b] = [{}, {}];
  const labels = [];
  const hit = (enemy, amount, crit = false) =>
    tally.add({ enemy, amount, crit }, (total, running) => {
      const label = running ?? labels[labels.push({}) - 1];
      return Object.assign(label, { amount: total.amount, crit: total.crit });
    });
  hit(a, 10);
  hit(b, 5);
  tally.update(0.2);
  hit(a, 20, true);
  hit(a, 1);
  tally.update(0.2);
  hit(a, 7);
  assert.deepEqual(labels, [{ amount: 31, crit: true }, { amount: 5, crit: false }, { amount: 7, crit: false }]);
});
