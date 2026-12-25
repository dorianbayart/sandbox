import assert from 'node:assert/strict';
import test from 'node:test';
import { ENEMIES } from '../src/content/enemies.js';
import { MAPS } from '../src/content/maps.js';
import { MODES } from '../src/content/modes/index.js';
import { Game } from '../src/core/game.js';
import { distance, moveTowards, seededRng } from '../src/core/math.js';
import { hasLineOfFire, route } from '../src/core/navigation.js';
import { createEnemy } from '../src/core/systems/spawning.js';
import { constrain, createWorld } from '../src/core/world.js';

const SCREENS = {
  'small phone': { width: 457, height: 480 },
  'phone, portrait': { width: 514, height: 543 },
  'phone, landscape': { width: 571, height: 385 },
  laptop: { width: 803, height: 560 },
  desktop: { width: 1292, height: 770 },
};

const wall = { x: 200, y: 100, width: 28, height: 200 };
const world = { width: 400, height: 400, obstacles: [wall] };

const walk = (field, body, target, steps = 1000) => {
  for (let i = 0; i < steps; i++) {
    moveTowards(body, route(field, body, target).next, 2);
    constrain(field, body);
  }
  return distance(body, target);
};

test('nothing in between: straight to the target', () => {
  const { next, length } = route(world, { x: 100, y: 100, radius: 14 }, { x: 100, y: 300 });
  assert.deepEqual([next.x, next.y, length], [100, 300, 200]);
});

test('goes round a wall by its closest end', () => {
  const { next, length } = route(world, { x: 150, y: 150, radius: 14 }, { x: 300, y: 150 });
  assert.deepEqual(next, { x: 184, y: 84 });
  assert.ok(length > 150 && length < 260, `${length}`);
});

test('no way: as close as possible', () => {
  const closed = { ...world, obstacles: [{ x: 200, y: 0, width: 28, height: 400 }] };
  const [body, target] = [{ x: 100, y: 150, radius: 14 }, { x: 300, y: 150 }];
  assert.equal(route(closed, body, target).length, Infinity);
  assert.ok(walk(closed, body, target) < 115);
});

test('a target in a gap too narrow is approached by the closest end', () => {
  const narrow = { width: 514, height: 543, obstacles: [{ x: 305, y: 388, width: 140, height: 28 }] };
  for (const y of [100, 500]) assert.ok(walk(narrow, { x: 200, y, radius: 38 }, { x: 485, y: 402 }) < 38 + 14, `from y = ${y}`);
});

test('a wall stops the shots, not its surroundings', () => {
  assert.ok(!hasLineOfFire(world, { x: 100, y: 200 }, { x: 300, y: 200 }, { radius: 4 }));
  assert.ok(hasLineOfFire(world, { x: 100, y: 80 }, { x: 300, y: 80 }, { radius: 4 }));
});

for (const [screen, viewport] of Object.entries(SCREENS)) {
  for (const [id, map] of MAPS.entries()) {
    test(`map ${id}, ${screen}: every enemy reaches the tank from everywhere`, () => {
      const field = createWorld(map, viewport);
      const rng = seededRng(7);
      const place = (radius) => {
        const body = { x: rng() * field.width, y: rng() * field.height, radius };
        for (let i = 0; i < 5; i++) constrain(field, body);
        return body;
      };
      for (const { radius } of Object.values(ENEMIES)) {
        for (let i = 0; i < 40; i++) {
          const [enemy, tank] = [place(radius), place(14)];
          const start = { ...enemy };
          let steps = 0;
          while (distance(enemy, tank) > radius + tank.radius && steps++ < 1500) {
            moveTowards(enemy, route(field, enemy, tank).next, 2);
            constrain(field, enemy);
          }
          assert.ok(steps < 1500, `radius ${radius}, ${JSON.stringify({ start, enemy, tank })}`);
        }
      }
    });
  }
}

for (const modeId of Object.keys(MODES).filter((id) => MODES[id].control === 'auto')) {
  test(`${modeId}: the tank goes round the walls to fire at an enemy it does not see`, () => {
    for (const viewport of Object.values(SCREENS)) {
      const game = new Game({ modeId, viewport, progress: { stage: 11 }, rng: seededRng(3) });
      const hiding = game.world.obstacles[0];
      game.spawnDelay = Infinity;
      Object.assign(game.tank, { x: hiding.x + hiding.width / 2, y: hiding.y + hiding.height + 15 });
      const enemy = createEnemy(game, 'mine', { x: game.tank.x, y: hiding.y - 15 });
      game.enemies.push(enemy);
      game.step(0.01);
      assert.equal(game.projectiles.length, 0, 'not through the wall');
      for (let i = 0; i < 600 && enemy.hp === enemy.maxHp; i++) game.step(1 / 60);
      assert.ok(enemy.hp < enemy.maxHp, `${viewport.width} x ${viewport.height}`);
    }
  });
}
