import { WEAPONS } from '../content/weapons/index.js';
import { BALANCE } from './balance.js';
import { clamp, pickWeighted, TAU } from './math.js';

const BARREL_GAP = 8; // world units between two barrels that point the same way

export const weaponsFor = (mode) => Object.keys(WEAPONS).filter((id) => !WEAPONS[id].fits || WEAPONS[id].fits(mode));

/** Barrels side by side, never fanned out: their shells would pass on each side of a distant target. */
const row = (count, turn) => Array.from({ length: count }, (_, i) => ({ turn, side: (i - (count - 1) / 2) * BARREL_GAP }));

/**
 * The special weapons of a run: the ones chosen after the bosses, plus the ones of the gear worn.
 * The same weapon twice is the same weapon with a higher rank.
 */
export class Arsenal {
  constructor(mode, { chosen = {}, offer = [] } = {}) {
    this.available = weaponsFor(mode);
    this.chosen = {}; // { id: rank }
    for (const id of this.available) {
      if (chosen[id] >= 1) this.chosen[id] = clamp(Math.floor(chosen[id]), 1, WEAPONS[id].max);
    }
    this.offer = [offer].flat().filter((id) => this.canTake(id)); // saved: closing the game must not deal other weapons
    this.active = [];
    this.refresh();
  }

  /** `worn`: the ids of the weapons that come with the gear. */
  refresh(worn = []) {
    const before = new Map(this.active.map(({ id, weapon }) => [id, weapon.state]));
    const ranks = { ...this.chosen };
    for (const id of worn) ranks[id] = (ranks[id] ?? 0) + 1;
    this.active = Object.entries(ranks).map(([id, rank]) => ({
      id,
      rank,
      type: WEAPONS[id],
      weapon: { ...WEAPONS[id].at(rank), state: before.get(id) ?? {} },
    }));
    this.byHook = new Map();
    this.barrels = [
      ...row(1 + this.sum('front'), 0),
      ...row(this.sum('rear'), TAU / 2),
      ...row(this.sum('sides'), TAU / 4),
      ...row(this.sum('sides'), -TAU / 4),
    ];
  }

  /** The weapons that have this hook: asked for each shell and each hit. */
  with(hook) {
    if (!this.byHook.has(hook)) this.byHook.set(hook, this.active.filter(({ type }) => type[hook]));
    return this.byHook.get(hook);
  }

  /** Total of a number that several weapons can give. */
  sum(field) {
    return this.active.reduce((total, { weapon }) => total + (weapon[field] ?? 0), 0);
  }

  /** Chosen and worn. */
  rank(id) {
    return this.active.find((entry) => entry.id === id)?.rank ?? 0;
  }

  /** How many choices were made. */
  get picks() {
    return Object.values(this.chosen).reduce((sum, rank) => sum + rank, 0);
  }

  canTake(id) {
    return this.available.includes(id) && (this.chosen[id] ?? 0) < WEAPONS[id].max;
  }

  get isFull() {
    return !this.available.some((id) => this.canTake(id));
  }

  /** Deals the weapons to choose from, once: the same ones stay until one is taken. */
  deal(rng) {
    const { size, ownedWeight } = BALANCE.weapons;
    const pool = this.available
      .filter((id) => this.canTake(id) && !this.offer.includes(id))
      .map((id) => ({ id, weight: (WEAPONS[id].weight ?? 1) * (this.chosen[id] ? ownedWeight : 1) }));
    while (this.offer.length < size && pool.length) {
      const picked = pickWeighted(pool, rng);
      pool.splice(pool.indexOf(picked), 1);
      this.offer.push(picked.id);
    }
    return this.offer;
  }

  take(id) {
    if (!this.offer.includes(id)) return false;
    this.chosen[id] = (this.chosen[id] ?? 0) + 1;
    this.offer = [];
    return true;
  }

  toJSON() {
    return { chosen: this.chosen, offer: this.offer };
  }
}
