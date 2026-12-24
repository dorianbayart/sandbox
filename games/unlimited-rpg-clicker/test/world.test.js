import assert from 'node:assert/strict';
import test from 'node:test';
import { constrain, createWorld, obstacleAt } from '../src/core/world.js';

const viewport = { width: 800, height: 600 };
const wall = { x: 100, y: 100, width: 50, height: 50 };
const world = createWorld({ size: null, obstacles: [wall] }, viewport);

test('a map without size fills the viewport, a map with one ignores it', () => {
  assert.equal(world.width, 800);
  assert.equal(createWorld({ size: { width: 2000, height: 2000 }, obstacles: [] }, viewport).width, 2000);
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
