import { AFFIXES } from '../content/gear/affixes.js';
import { BASES } from '../content/gear/bases.js';
import { RARITIES } from '../content/gear/rarities.js';
import { WEAPONS } from '../content/weapons/index.js';
import { weaponsFor } from './arsenal.js';
import { pickWeighted } from './math.js';

/**
 * An item is plain data, saved as it is:
 * { base, rarity, level, affixes: [{ id, roll }], power? }, `power` being a special weapon (content/weapons).
 * `roll` (0 to 1) is the luck of the affix. Values are computed from it when read,
 * so that a change of balance also applies to the items already found.
 */

const MAIN_FACTOR = 1.5;
const rollFactor = (roll) => 0.75 + 0.5 * roll;

const fits = (mode, affixId) => {
  const { needs } = AFFIXES[affixId];
  return !needs || mode.shop.includes(needs);
};

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

const pickRarity = (level, fromBoss, rng) =>
  pickWeighted(
    Object.entries(RARITIES)
      .filter(([, { from }]) => level >= from)
      .map(([id, { weight, bossWeight }]) => ({ id, weight: fromBoss ? bossWeight : weight })),
    rng,
  ).id;

export const generateItem = ({ mode, level, fromBoss = false, rarity, rng }) => {
  rarity ??= pickRarity(level, fromBoss, rng);
  const base = pick(Object.keys(BASES).filter((id) => fits(mode, BASES[id].main)), rng);
  const { main } = BASES[base];
  const pool = Object.keys(AFFIXES).filter((id) => id !== main && fits(mode, id));
  const affixes = [{ id: main, roll: rng() }];
  while (affixes.length < RARITIES[rarity].affixes) {
    const [id] = pool.splice(Math.floor(rng() * pool.length), 1);
    affixes.push({ id, roll: rng() });
  }
  const item = { base, rarity, level, affixes };
  if (RARITIES[rarity].hasPower) item.power = pick(weaponsFor(mode), rng);
  return item;
};

/** Saves can be old or edited by hand. */
export const isItem = (item) =>
  Boolean(
    item &&
      Object.hasOwn(BASES, item.base) &&
      Object.hasOwn(RARITIES, item.rarity) &&
      Number.isFinite(item.level) &&
      Array.isArray(item.affixes) &&
      item.affixes.every((affix) => affix && Object.hasOwn(AFFIXES, affix.id) && affix.roll >= 0 && affix.roll <= 1) &&
      (item.power === undefined || Object.hasOwn(WEAPONS, item.power)),
  );

/** [{ id, value }], the main affix first. */
export const itemBonuses = ({ level, affixes }) =>
  affixes.map(({ id, roll }, index) => ({
    id,
    value: AFFIXES[id].value(level) * rollFactor(roll) * (index === 0 ? MAIN_FACTOR : 1),
  }));

/** { affixId: total } over several items. */
export const sumBonuses = (items) => {
  const total = {};
  for (const { id, value } of items.flatMap(itemBonuses)) total[id] = (total[id] ?? 0) + value;
  return total;
};

/** Rough value: decides what leaves a full bag. */
export const itemWorth = ({ level, rarity }) => (level + 5) * RARITIES[rarity].worth;
