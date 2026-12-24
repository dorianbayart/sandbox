import { POWERS } from '../content/gear/powers.js';
import { isItem, itemWorth, sumBonuses } from './items.js';

export const SLOTS = 3;
export const BAG_SIZE = 6;

/** Few slots, and a small bag that keeps the best: the player has to choose, never to tidy up. */
export class Inventory {
  constructor({ equipped = [], bag = [] } = {}) {
    this.equipped = equipped.filter(isItem).slice(0, SLOTS);
    this.bag = bag.filter(isItem).slice(0, BAG_SIZE);
    this.refresh();
  }

  refresh() {
    this.bonuses = sumBonuses(this.equipped);
    this.powers = this.equipped.filter(({ power }) => power).map(({ power }) => POWERS[power]);
  }

  get hasFreeSlot() {
    return this.equipped.length < SLOTS;
  }

  get hasBagRoom() {
    return this.bag.length < BAG_SIZE;
  }

  bonus(id) {
    return this.bonuses[id] ?? 0;
  }

  /** Sum of a numeric field over the powers worn. */
  power(field) {
    return this.powers.reduce((sum, power) => sum + (power[field] ?? 0), 0);
  }

  /** Wears the item if a slot is free, else puts it in the bag. Returns the item that had to go, if any. */
  add(item) {
    if (this.hasFreeSlot) {
      this.equipped.push(item);
      this.refresh();
      return null;
    }
    this.bag.push(item);
    if (this.bag.length <= BAG_SIZE) return null;
    const worst = this.bag.reduce((a, b) => (itemWorth(b) < itemWorth(a) ? b : a));
    this.remove(worst);
    return worst;
  }

  /** From the bag to a slot. `replaced` goes to the bag, it is required when no slot is free. */
  equip(item, replaced) {
    const from = this.bag.indexOf(item);
    const to = replaced ? this.equipped.indexOf(replaced) : this.equipped.length;
    if (from < 0 || to < 0 || to >= SLOTS) return false;
    this.bag.splice(from, 1, ...(replaced ? [replaced] : []));
    this.equipped[to] = item;
    this.refresh();
    return true;
  }

  unequip(item) {
    const index = this.equipped.indexOf(item);
    if (index < 0 || !this.hasBagRoom) return false;
    this.equipped.splice(index, 1);
    this.bag.push(item);
    this.refresh();
    return true;
  }

  /** Takes an item out of the bag. */
  remove(item) {
    const index = this.bag.indexOf(item);
    if (index < 0) return false;
    this.bag.splice(index, 1);
    return true;
  }

  /** Bonuses that would change if `item` took the place of `replaced`: { affixId: difference }. */
  compare(item, replaced) {
    const after = sumBonuses([...this.equipped.filter((worn) => worn !== replaced), item]);
    const ids = new Set([...Object.keys(this.bonuses), ...Object.keys(after)]);
    const entries = [...ids].map((id) => [id, (after[id] ?? 0) - this.bonus(id)]);
    return Object.fromEntries(entries.filter(([, difference]) => Math.abs(difference) > 1e-9));
  }

  toJSON() {
    return { equipped: this.equipped, bag: this.bag };
  }
}
