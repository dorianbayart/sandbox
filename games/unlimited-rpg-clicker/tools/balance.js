/**
 * Plays every mode with a bot and prints the best stage over time.
 * Usage: npm run balance -- [minutes] [taps per second]
 */
import { MODES } from '../src/content/modes/index.js';
import { Game } from '../src/core/game.js';
import { sumBonuses } from '../src/core/items.js';
import { seededRng } from '../src/core/math.js';
import { createTapper, kite } from './bot.js';

const [minutes = 60, tapsPerSecond = 4] = process.argv.slice(2).map(Number);
const CHECKPOINTS = [1, 5, 10, 20, 30, 45, 60, 90, 120].filter((m) => m <= minutes);
const DT = 1 / 30;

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
  const tap = createTapper(game, taps);
  const rng = seededRng(7);

  for (let i = 1; i <= (minutes * 60) / DT; i++) {
    game.input = kite(game);
    game.update(DT);
    if (game.isOver) game.newRun();

    tap(DT);

    const cheapest = game.mode.shop.filter((id) => !game.isMaxed(id)).sort((a, b) => game.cost(a) - game.cost(b))[0];
    game.buy(cheapest);

    if (i % 300 === 0) wearBest(game.inventory);
    if (game.weaponsDue) {
      const offer = game.offerWeapons();
      game.takeWeapon(offer[Math.floor(rng() * offer.length)]);
    }

    const minute = (i * DT) / 60;
    const checkpoint = CHECKPOINTS.find((m) => Math.abs(m - minute) < DT / 120);
    if (checkpoint) row[`${checkpoint} min`] = game.progress.bestStage;
  }
  return { ...row, chain: game.progress.bestChain };
};

console.table(Object.keys(MODES).flatMap((id) => [play(id, 0), play(id, tapsPerSecond)]));
