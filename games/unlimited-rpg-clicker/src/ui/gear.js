import { AFFIXES } from '../content/gear/affixes.js';
import { BASES } from '../content/gear/bases.js';
import { POWERS } from '../content/gear/powers.js';
import { RARITIES } from '../content/gear/rarities.js';
import { BAG_SIZE, SLOTS } from '../core/inventory.js';
import { itemBonuses, itemName } from '../core/items.js';
import { spriteCanvas } from '../view/sprites.js';
import { h, setText, wireDialog } from './dom.js';
import { formatNumber } from './format.js';

const signed = (value) => {
  const percent = Math.abs(value * 100);
  return `${value < 0 ? '−' : '+'}${percent < 10 ? percent.toFixed(1) : formatNumber(percent)}%`;
};

const describe = (id, value) => `${signed(value)} ${AFFIXES[id].label}`;

/** Breaks between the effects, never inside one. */
const line = (texts, className = '') => h('p', { className }, ...texts.flatMap((text) => [h('span', {}, text), ' ']));

const effects = (item) => [
  ...(item.power ? [line([POWERS[item.power].text], 'power')] : []),
  line(itemBonuses(item).map(({ id, value }) => describe(id, value))),
];

/**
 * The button of the HUD that shows what is worn, and the dialog where it is chosen.
 * Two steps: pick an item of the bag, then each slot shows what the swap would change, with its button.
 */
export class GearPanel {
  constructor(root, { getGame, getTheme }) {
    this.getGame = getGame;
    this.getTheme = getTheme;
    this.button = root.querySelector('#gear-button');
    this.worn = root.querySelector('#gear-worn');
    this.badge = root.querySelector('#gear-new');
    this.dialog = root.querySelector('#gear-dialog');
    this.slotsTitle = root.querySelector('#gear-slots-title');
    this.slots = root.querySelector('#gear-slots');
    this.bag = root.querySelector('#gear-bag');
    this.detail = root.querySelector('#gear-detail');
    this.selected = null; // an item of the bag
    this.justWorn = null;
    this.unseen = new Set();

    wireDialog(this.dialog);
    this.button.onclick = () => this.open();
    this.dialog.onclose = () => {
      this.unseen.clear();
      this.refreshButton();
    };
  }

  get isOpen() {
    return this.dialog.open;
  }

  get inventory() {
    return this.getGame().inventory;
  }

  reset() {
    this.unseen.clear();
    this.dialog.close();
    this.refreshButton();
  }

  onLoot(item) {
    if (this.inventory.bag.includes(item)) this.unseen.add(item);
    this.refreshButton();
  }

  open() {
    this.select(null);
    this.dialog.showModal();
  }

  select(item) {
    this.selected = item;
    this.justWorn = null;
    this.render();
  }

  swap(worn) {
    this.inventory.equip(this.selected, worn);
    this.justWorn = this.selected;
    this.selected = null;
    this.render();
  }

  scrap() {
    this.getGame().scrap(this.selected);
    this.select(null);
  }

  // --- HUD button ---

  refreshButton() {
    const { equipped, bag } = this.inventory;
    this.worn.replaceChildren(...Array.from({ length: SLOTS }, (_, i) => this.cell('i', equipped[i])));
    const fresh = bag.filter((item) => this.unseen.has(item)).length;
    setText(this.badge, fresh ? `${fresh} new` : 'Gear');
    this.badge.classList.toggle('fresh', fresh > 0);
  }

  // --- Dialog ---

  render() {
    const { equipped, bag } = this.inventory;
    setText(this.slotsTitle, this.selected ? 'Swap it with' : 'You wear');
    this.slots.replaceChildren(...Array.from({ length: SLOTS }, (_, i) => this.slot(equipped[i])));
    this.bag.replaceChildren(...Array.from({ length: BAG_SIZE }, (_, i) => this.bagCell(bag[i])));
    this.detail.replaceChildren(...(this.selected ? this.selectedCard(this.selected) : [h('p', {}, this.hint())]));
  }

  hint() {
    return this.inventory.bag.length
      ? 'Tap an item to compare it with what you wear.'
      : 'Your bag is empty. Enemies drop items, and bosses always do.';
  }

  cell(tag, item) {
    const cell = h(tag, { className: 'cell' });
    if (!item) return cell;
    const theme = this.getTheme();
    cell.append(spriteCanvas([BASES[item.base].sprite], { ...theme, rarity: theme[item.rarity] }));
    cell.dataset.rarity = item.rarity;
    return cell;
  }

  bagCell(item) {
    if (!item) return this.cell('i');
    const isSelected = item === this.selected;
    const cell = this.cell('button', item);
    cell.type = 'button';
    cell.classList.toggle('fresh', this.unseen.has(item));
    cell.ariaPressed = String(isSelected);
    cell.ariaLabel = `${itemName(item)}, ${RARITIES[item.rarity].label}, level ${item.level}`;
    cell.onclick = () => this.select(isSelected ? null : item);
    return cell;
  }

  /** What is worn there or, once an item is picked, what would change. */
  slot(worn) {
    const { selected } = this;
    const name = h('h4', {}, worn ? itemName(worn) : 'Empty slot');
    const body = selected ? this.changes(selected, worn) : worn ? [this.rarity(worn), ...effects(worn)] : [];
    const row = h('li', { className: 'slot' }, this.cell('i', worn), h('div', {}, name, ...body));
    row.classList.toggle('just-worn', Boolean(worn) && worn === this.justWorn);
    if (selected) {
      const button = h('button', { type: 'button', className: 'primary' }, worn ? 'Swap' : 'Equip');
      button.ariaLabel = worn ? `Swap ${itemName(worn)} for ${itemName(selected)}` : `Equip ${itemName(selected)}`;
      button.onclick = () => this.swap(worn);
      row.append(button);
    }
    return row;
  }

  rarity(item) {
    const label = h('small', { className: 'rarity' }, `${RARITIES[item.rarity].label}, level ${item.level}`);
    label.dataset.rarity = item.rarity;
    return label;
  }

  /** One line for what is won, one for what is lost, powers first. */
  changes(item, worn) {
    const entries = Object.entries(this.inventory.compare(item, worn));
    const list = (keep) => entries.filter(([, value]) => keep(value)).map(([id, value]) => describe(id, value));
    const gains = list((value) => value > 0);
    const losses = list((value) => value < 0);
    if (item.power !== worn?.power) {
      if (item.power) gains.unshift(`${POWERS[item.power].label} power`);
      if (worn?.power) losses.unshift(`${POWERS[worn.power].label} power lost`);
    }
    if (!gains.length && !losses.length) return [line(['No change'])];
    return [...(gains.length ? [line(gains, 'gain')] : []), ...(losses.length ? [line(losses, 'loss')] : [])];
  }

  selectedCard(item) {
    const scrap = h('button', { type: 'button' }, 'Scrap ', h('small', {}, `+${formatNumber(this.getGame().scrapValue(item))} gold`));
    scrap.onclick = () => this.scrap();
    return [h('div', {}, h('h4', {}, itemName(item)), this.rarity(item), ...effects(item)), scrap];
  }
}
