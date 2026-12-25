import { BASES } from '../content/gear/bases.js';
import { WEAPONS } from '../content/weapons/index.js';
import { BAG_SIZE, SLOTS } from '../core/inventory.js';
import { itemBonuses } from '../core/items.js';
import { itemName, t } from '../i18n/index.js';
import { spriteCanvas } from '../view/sprites.js';
import { h, setText, wireDialog } from './dom.js';
import { formatBonus } from './format.js';

const describe = (id, value) => `${formatBonus(value)} ${t.gear.affixes[id].label}`;

/** Breaks between the effects, never inside one. */
const line = (texts, className = '') => h('p', { className }, ...texts.flatMap((text) => [h('span', {}, text), ' ']));

const effects = (item) => [
  ...(item.power ? [line([t.weapons[item.power].text(WEAPONS[item.power].at(1))], 'power')] : []),
  line(itemBonuses(item).map(({ id, value }) => describe(id, value))),
];

/**
 * The button of the HUD that shows what is worn, and the dialog where it is chosen.
 * Two steps: pick an item of the bag, then each slot shows what the swap would change, with its button.
 */
export class GearPanel {
  constructor(root, { getGame, getTheme, onSwap }) {
    this.getGame = getGame;
    this.onSwap = onSwap;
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
    this.onSwap(); // the special weapons may have changed
    this.justWorn = this.selected;
    this.selected = null;
    this.render();
  }

  discard() {
    this.inventory.remove(this.selected);
    this.select(null);
  }

  // --- HUD button ---

  refreshButton() {
    const { equipped, bag } = this.inventory;
    this.worn.replaceChildren(...Array.from({ length: SLOTS }, (_, i) => this.cell('i', equipped[i])));
    const fresh = bag.filter((item) => this.unseen.has(item)).length;
    setText(this.badge, fresh ? t.gear.fresh(fresh) : t.gear.title);
    this.button.ariaLabel = fresh ? `${t.gear.title}, ${t.gear.fresh(fresh)}` : t.gear.title; // phones hide the text
    this.badge.classList.toggle('fresh', fresh > 0);
  }

  // --- Dialog ---

  render() {
    const { equipped, bag } = this.inventory;
    setText(this.slotsTitle, this.selected ? t.gear.swapWith : t.gear.worn);
    this.slots.replaceChildren(...Array.from({ length: SLOTS }, (_, i) => this.slot(equipped[i])));
    this.bag.replaceChildren(...Array.from({ length: BAG_SIZE }, (_, i) => this.bagCell(bag[i])));
    this.detail.replaceChildren(...(this.selected ? this.selectedCard(this.selected) : [h('p', {}, this.hint())]));
  }

  hint() {
    return this.inventory.bag.length ? t.gear.hint : t.gear.empty;
  }

  cell(tag, item) {
    const cell = h(tag, { className: 'cell' });
    if (!item) return cell;
    const theme = this.getTheme();
    cell.append(spriteCanvas(BASES[item.base].sprite, { ...theme, rarity: theme[item.rarity] }));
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
    cell.ariaLabel = `${itemName(item)}, ${t.gear.rarityLevel(item.rarity, item.level)}`;
    cell.onclick = () => this.select(isSelected ? null : item);
    return cell;
  }

  /** What is worn there or, once an item is picked, what would change. */
  slot(worn) {
    const { selected } = this;
    const name = h('h4', {}, worn ? itemName(worn) : t.gear.emptySlot);
    const body = selected ? this.changes(selected, worn) : worn ? [this.rarity(worn), ...effects(worn)] : [];
    const row = h('li', { className: 'slot' }, this.cell('i', worn), h('div', {}, name, ...body));
    row.classList.toggle('just-worn', Boolean(worn) && worn === this.justWorn);
    if (selected) {
      const button = h('button', { type: 'button', className: 'primary' }, worn ? t.gear.swap : t.gear.equip);
      button.ariaLabel = worn ? t.gear.swapLabel(itemName(worn), itemName(selected)) : t.gear.equipLabel(itemName(selected));
      button.onclick = () => this.swap(worn);
      row.append(button);
    }
    return row;
  }

  rarity(item) {
    const label = h('small', { className: 'rarity' }, t.gear.rarityLevel(item.rarity, item.level));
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
      if (item.power) gains.unshift(t.gear.powerGained(item.power));
      if (worn?.power) losses.unshift(t.gear.powerLost(worn.power));
    }
    if (!gains.length && !losses.length) return [line([t.gear.noChange])];
    return [...(gains.length ? [line(gains, 'gain')] : []), ...(losses.length ? [line(losses, 'loss')] : [])];
  }

  selectedCard(item) {
    const discard = h('button', { type: 'button' }, t.gear.discard);
    discard.onclick = () => this.discard();
    return [h('div', {}, h('h4', {}, itemName(item)), this.rarity(item), ...effects(item)), discard];
  }
}
