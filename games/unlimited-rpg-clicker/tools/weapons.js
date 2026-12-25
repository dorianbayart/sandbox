/**
 * What each special weapon brings, alone: kills on a normal stage and damage to a boss, compared with the plain tank.
 * Usage: npm run weapons -- [mode] [seconds]
 */
import { MODES } from '../src/content/modes/index.js';
import { WEAPONS } from '../src/content/weapons/index.js';
import { weaponsFor } from '../src/core/arsenal.js';
import { Game } from '../src/core/game.js';
import { seededRng } from '../src/core/math.js';
import { createTapper, kite } from './bot.js';

const [only, seconds = 300] = process.argv.slice(2);
const DT = 1 / 30;
const BOSS_SECONDS = 40; // much more regular than a crowd
const LEVELS = { damage: 25, click: 20, speed: 8, range: 4, blast: 4, armor: 60 };
/** Fills the slots, so that what is found on the way changes nothing. */
const DULL = { base: 'magnet', rarity: 'common', level: 1, affixes: [{ id: 'gold', roll: 0 }] };
const STAGES = { crowd: 23, boss: 25 };

const play = (modeId, stage, chosen) => {
  let kills = 0;
  let dealt = 0;
  const emit = (name, data) => {
    if (name === 'kill') kills++;
    if (name === 'damage') dealt += data.amount;
  };
  const progress = { stage, maxStage: stage, levels: LEVELS, gear: { equipped: [DULL, DULL, DULL] }, weapons: { chosen } };
  const game = new Game({ modeId, viewport: { width: 514, height: 543 }, rng: seededRng(3), emit, progress });
  const tap = createTapper(game, 2);
  game.progress.kills = -Infinity; // stays on this stage
  for (let i = 0; i < (game.isBossStage ? BOSS_SECONDS : seconds) / DT; i++) {
    game.input = kite(game);
    game.update(DT);
    tap(DT);
    // Neither the tank nor the boss ever die.
    game.tank.hp = game.stat('armor');
    game.bossTime = 30;
    if (game.isBossStage) for (const enemy of game.enemies) enemy.maxHp = enemy.hp = 1e30;
  }
  return game.isBossStage ? dealt : kills;
};

for (const modeId of Object.keys(MODES).filter((id) => !only || id === only)) {
  const base = { crowd: play(modeId, STAGES.crowd, {}), boss: play(modeId, STAGES.boss, {}) };
  const gain = (stage, id, rank) => `×${(play(modeId, STAGES[stage], { [id]: rank }) / base[stage]).toFixed(2)}`;
  console.log(`\n${modeId}: ${base.crowd} kills in ${seconds} s without a weapon`);
  console.table(
    Object.fromEntries(
      weaponsFor(MODES[modeId]).map((id) => {
        const { max } = WEAPONS[id];
        return [id, { kills: gain('crowd', id, 1), 'kills, max rank': gain('crowd', id, max), boss: gain('boss', id, 1), 'boss, max rank': gain('boss', id, max) }];
      }),
    ),
  );
}
