import assert from 'node:assert/strict';
import test from 'node:test';
import { SCRIPTS } from '../src/demo/bot.js';
import { Demo } from '../src/demo/demo.js';

const SHAPES = { 'wide card': { width: 380, height: 300 }, 'narrow card': { width: 220, height: 520 } };

for (const [modeId, { from, to }] of Object.entries(SCRIPTS)) {
  for (const [shape, viewport] of Object.entries(SHAPES)) {
    test(`menu demo of ${modeId}, ${shape}: the bot keeps winning, and nothing piles up`, () => {
      const demo = new Demo(modeId, viewport);
      let kills = 0;
      const { emit } = demo.game;
      demo.game.emit = (name, data) => {
        if (name === 'kill') kills++;
        assert.ok(!['defeat', 'gameOver'].includes(name), name);
        emit(name, data);
      };
      for (let i = 0; i < 180 * 30; i++) demo.update(1 / 30);
      const { stage } = demo.game.progress;
      assert.ok(stage >= from && stage <= to, `stage ${stage}`);
      assert.ok(kills > 10, `${kills} kills`);
      assert.ok(demo.ground.marks.items.length < 300, `${demo.ground.marks.items.length} marks`);
    });
  }
}
