/**
 * Plays every mode with a bot and prints the best stage over time.
 * Usage: npm run balance -- [minutes] [taps per second]
 */
import { MODES } from '../src/content/modes/index.js';
import { Game } from '../src/core/game.js';
import { sumBonuses } from '../src/core/items.js';
import { distance, nearest, seededRng } from '../src/core/math.js';

const [minutes = 60, tapsPerSecond = 4] = process.argv.slice(2).map(Number);
const CHECKPOINTS = [1, 5, 10, 20, 30, 45, 60, 90, 120].filter((m) => m <= minutes);
const DT = 1 / 30;

const KITING_DISTANCE = 90;

/** Backs off from an enemy that gets close, without leaving its own range, and avoids the walls. */
const kite = ({ tank, enemies, world }) => {
  const threat = nearest(enemies, tank);
  if (!threat) return { x: 0, y: 0 };
  const d = distance(tank, threat) || 1;
  if (d > KITING_DISTANCE) return { x: 0, y: 0 };
  const x = (tank.x - threat.x) / d + ((world.width / 2 - tank.x) / world.width) * 2.5;
  const y = (tank.y - threat.y) / d + ((world.height / 2 - tank.y) / world.height) * 2.5;
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
};

/** Rough strength of a set of bonuses, for the modes where killing fast is all that matters. */
const strength = (bonus) =>
  (1 + (bonus.damage ?? 0)) * (1 + (bonus.speed ?? 0)) + 0.5 * (bonus.click ?? 0) + 0.3 * (bonus.gold ?? 0) + 0.2 * (bonus.armor ?? 0);

const wearBest = (inventory) => {
  for (const item of [...inventory.bag]) {
    const options = inventory.equipped.map((worn) => {
      const others = inventory.equipped.filter((other) => other !== worn);
      return { worn, value: strength(sumBonuses([...others, item])) };
    });
    const best = options.reduce((a, b) => (b.value > a.value ? b : a), { value: strength(inventory.bonuses) });
    if (best.worn) inventory.equip(item, best.worn);
  }
};

const play = (modeId, taps) => {
  const game = new Game({ modeId, viewport: { width: 780, height: 620 }, rng: seededRng(42) });
  const row = { mode: modeId, 'taps/s': taps };
  let pendingTaps = 0;

  for (let i = 1; i <= (minutes * 60) / DT; i++) {
    game.input = kite(game);
    game.update(DT);
    if (game.isOver) game.newRun();

    for (pendingTaps += taps * DT; pendingTaps >= 1; pendingTaps--) {
      const shot = nearest(game.projectiles.filter(({ type }) => type.hostile), game.tank);
      const target = shot ?? game.enemies[0];
      if (target) game.tap(target);
    }

    const cheapest = game.mode.shop.filter((id) => !game.isMaxed(id)).sort((a, b) => game.cost(a) - game.cost(b))[0];
    game.buy(cheapest);

    if (i % 300 === 0) wearBest(game.inventory);

    const minute = (i * DT) / 60;
    const checkpoint = CHECKPOINTS.find((m) => Math.abs(m - minute) < DT / 120);
    if (checkpoint) row[`${checkpoint} min`] = game.progress.bestStage;
  }
  return { ...row, chain: game.progress.bestChain };
};

console.table(Object.keys(MODES).flatMap((id) => [play(id, 0), play(id, tapsPerSecond)]));
