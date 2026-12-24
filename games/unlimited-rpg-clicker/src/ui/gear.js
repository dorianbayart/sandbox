import { AFFIXES } from '../content/gear/affixes.js';
import { BASES } from '../content/gear/bases.js';
import { POWERS } from '../content/gear/powers.js';
import { RARITIES } from '../content/gear/rarities.js';
import { BAG_SIZE, SLOTS } from '../core/inventory.js';
import { itemBonuses, itemName } from '../core/items.js';
import { spriteCanvas } from '../view/sprites.js';
import { h, setText } from './dom.js';
import { formatNumber } from './format.js';

const signed = (value) => {
  const percent = Math.abs(value * 100);
  return `${value < 0 ? '−' : '+'}${percent < 10 ? percent.toFixed(1) : formatNumber(percent)}%`;
};

const describe = (id, value) => `${signed(value)} ${AFFIXES[id].label}`;

/** The button of the HUD that shows what is worn, and the dialog where it is chosen. */
export class GearPanel {
  constructor(root, { getGame, getTheme }) {
    this.getGame = getGame;
    this.getTheme = getTheme;
    this.button = root.querySelector('#gear-button');
    this.worn = root.querySelector('#gear-worn');
    this.badge = root.querySelector('#gear-new');
    this.dialog = root.querySelector('#gear-dialog');
    this.equippedList = root.querySelector('#gear-equipped');
    this.bagList = root.querySelector('#gear-bag');
    this.detail = root.querySelector('#gear-detail');
    this.selected = null;
    this.unseen = new Set();

    this.button.onclick = () => this.open();
    this.dialog.onclick = (event) => event.target === this.dialog && this.dialog.close(); // the backdrop
    this.dialog.onclose = () => this.refreshButton();
  }

  get isOpen() {
    return this.dialog.open;
  }

  get inventory() {
    return this.getGame().inventory;
  }

  reset() {
    this.unseen.clear();
    this.selected = null;
    if (this.isOpen) this.dialog.close();
    this.refreshButton();
  }

  onLoot(item) {
    if (this.inventory.bag.includes(item)) this.unseen.add(item);
    this.refreshButton();
  }

  open() {
    const { bag, equipped } = this.inventory;
    this.selected = bag.find((item) => this.unseen.has(item)) ?? bag[0] ?? equipped[0] ?? null;
    this.render();
    this.unseen.clear();
    this.dialog.showModal();
  }

  icon({ base, rarity }) {
    const theme = this.getTheme();
    return spriteCanvas([BASES[base].sprite], { ...theme, rarity: theme[rarity] });
  }

  refreshButton() {
    const { equipped, bag } = this.inventory;
    this.worn.replaceChildren(
      ...Array.from({ length: SLOTS }, (_, i) => {
        const cell = h('i', { className: 'cell' }, ...(equipped[i] ? [this.icon(equipped[i])] : []));
        if (equipped[i]) cell.dataset.rarity = equipped[i].rarity;
        return cell;
      }),
    );
    const fresh = bag.filter((item) => this.unseen.has(item)).length;
    setText(this.badge, fresh ? `${fresh} new` : 'Gear');
    this.badge.classList.toggle('fresh', fresh > 0);
  }

  render() {
    const { equipped, bag } = this.inventory;
    this.equippedList.replaceChildren(...this.cells(equipped, SLOTS));
    this.bagList.replaceChildren(...this.cells(bag, BAG_SIZE));
    this.detail.replaceChildren(...(this.selected ? this.details(this.selected) : [h('p', {}, 'Enemies drop items. Bosses always do.')]));
  }

  cells(items, size) {
    return Array.from({ length: size }, (_, i) => {
      const item = items[i];
      if (!item) return h('i', { className: 'cell' });
      const cell = h('button', { type: 'button', className: 'cell' }, this.icon(item));
      cell.dataset.rarity = item.rarity;
      cell.classList.toggle('fresh', this.unseen.has(item));
      cell.ariaPressed = String(item === this.selected);
      cell.ariaLabel = `${itemName(item)}, ${RARITIES[item.rarity].label}, level ${item.level}`;
      cell.onclick = () => this.select(item);
      return cell;
    });
  }

  select(item) {
    this.selected = item;
    this.render();
  }

  details(item) {
    const isWorn = this.inventory.equipped.includes(item);
    const subtitle = h('p', { className: 'rarity' }, `${RARITIES[item.rarity].label}, level ${item.level}`);
    subtitle.dataset.rarity = item.rarity;
    return [
      h('h3', {}, itemName(item)),
      subtitle,
      h(
        'ul',
        { className: 'affixes' },
        ...(item.power ? [h('li', { className: 'power' }, POWERS[item.power].text)] : []),
        ...itemBonuses(item).map(({ id, value }) => h('li', {}, describe(id, value))),
      ),
      ...(isWorn ? this.wornActions(item) : this.bagActions(item)),
    ];
  }

  action(label, run, { hint = [], disabled = false } = {}) {
    const button = h('button', { type: 'button', className: 'action', disabled }, h('span', {}, label), ...hint);
    button.onclick = () => {
      run();
      if (!this.inventory.bag.includes(this.selected) && !this.inventory.equipped.includes(this.selected)) {
        this.selected = this.inventory.bag[0] ?? this.inventory.equipped[0] ?? null;
      }
      this.render();
      this.refreshButton();
    };
    return button;
  }

  wornActions(item) {
    const { hasBagRoom } = this.inventory;
    return [
      this.action(hasBagRoom ? 'Take off' : 'Take off (the bag is full)', () => this.inventory.unequip(item), { disabled: !hasBagRoom }),
    ];
  }

  bagActions(item) {
    const game = this.getGame();
    const { inventory } = game;
    const equip = inventory.hasFreeSlot
      ? [this.action('Equip', () => inventory.equip(item))]
      : inventory.equipped.map((worn) =>
          this.action(`Replace ${itemName(worn)}`, () => inventory.equip(item, worn), { hint: this.difference(item, worn) }),
        );
    return [...equip, this.action(`Scrap for ${formatNumber(game.scrapValue(item))} gold`, () => game.scrap(item))];
  }

  /** What the exchange would win and lose, powers included. */
  difference(item, worn) {
    const lines = Object.entries(this.inventory.compare(item, worn))
      .sort(([, a], [, b]) => b - a)
      .map(([id, value]) => h('small', { className: value > 0 ? 'gain' : 'loss' }, describe(id, value)));
    if (item.power !== worn.power) {
      if (item.power) lines.unshift(h('small', { className: 'gain' }, `+ ${POWERS[item.power].label}`));
      if (worn.power) lines.push(h('small', { className: 'loss' }, `− ${POWERS[worn.power].label}`));
    }
    return lines.length ? lines : [h('small', {}, 'No change')];
  }
}
