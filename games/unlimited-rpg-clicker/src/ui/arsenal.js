import { WEAPONS } from '../content/weapons/index.js';
import { t } from '../i18n/index.js';
import { spriteCanvas } from '../view/sprites.js';
import { h, setText, wireDialog } from './dom.js';

const OPENS_AFTER = 0.8; // seconds, to see the boss explode
const GUARD_MS = 600; // the boss was being tapped: the first taps must not choose

/** The special weapons: the choice after a boss, and the ones that are owned. */
export class ArsenalPanel {
  constructor(root, { getGame, getTheme, onTake }) {
    this.getGame = getGame;
    this.getTheme = getTheme;
    this.onTake = onTake;
    this.button = root.querySelector('#arsenal-button');
    this.dialog = root.querySelector('#arsenal-dialog');
    this.title = root.querySelector('#arsenal-heading');
    this.note = root.querySelector('#arsenal-note');
    this.offer = root.querySelector('#arsenal-offer');
    this.ownedTitle = root.querySelector('#arsenal-owned-title');
    this.owned = root.querySelector('#arsenal-owned');
    wireDialog(this.dialog);
    this.button.onclick = () => this.open();
    this.dialog.onclose = () => {
      this.seen = this.getGame()?.weaponsDue ?? 0;
    };
    this.forget();
  }

  get isOpen() {
    return this.dialog.open;
  }

  forget() {
    this.opensIn = 0;
    this.seen = 0; // choices the player has already closed without an answer
  }

  reset() {
    this.dialog.close();
    this.forget();
    this.announce();
  }

  /** Opens soon if there is something new to choose. */
  announce() {
    this.refreshButton();
    if (this.getGame().weaponsDue > this.seen) this.opensIn ||= OPENS_AFTER;
  }

  /** Called on every frame of the game. */
  update(dt) {
    if (this.opensIn > 0 && (this.opensIn -= dt) <= 0) this.open();
  }

  open() {
    this.opensIn = 0;
    this.render();
    this.dialog.showModal();
  }

  take(id) {
    if (!this.getGame().takeWeapon(id)) return;
    this.refreshButton();
    if (this.getGame().weaponsDue) this.render();
    else this.dialog.close();
    this.onTake();
  }

  refreshButton() {
    const { weaponsDue, arsenal } = this.getGame();
    const count = arsenal.active.length;
    this.button.replaceChildren(this.icon('twin'), h('span', {}, weaponsDue ? `+${weaponsDue}` : String(count)));
    this.button.ariaLabel = weaponsDue ? t.arsenal.choose : t.arsenal.button(count);
    this.button.classList.toggle('due', weaponsDue > 0);
  }

  render() {
    const game = this.getGame();
    const offer = game.offerWeapons();
    const { active } = game.arsenal;
    setText(this.title, offer.length ? t.arsenal.choose : t.arsenal.title);
    this.writeNote();
    this.offer.replaceChildren(...offer.map((id) => this.choice(id)));
    this.ownedTitle.hidden = !active.length || !offer.length;
    this.owned.replaceChildren(...active.map(({ id, rank, weapon }) => h('li', { className: 'slot' }, ...this.describe(id, t.arsenal.rank(rank), weapon))));
    this.guard();
  }

  writeNote() {
    const { weaponsDue, arsenal } = this.getGame();
    const isEmpty = !weaponsDue && !arsenal.active.length;
    const text = isEmpty ? t.arsenal.none : weaponsDue > 1 ? t.arsenal.more(weaponsDue - 1) : '';
    setText(this.note, text);
    this.note.hidden = !text;
  }

  choice(id) {
    const rank = this.getGame().arsenal.rank(id);
    const status = rank ? t.arsenal.upgrade(rank, rank + 1) : t.arsenal.fresh;
    const button = h('button', { type: 'button', className: 'slot weapon' }, ...this.describe(id, status, WEAPONS[id].at(rank + 1)));
    button.onclick = () => this.take(id);
    return button;
  }

  describe(id, status, weapon) {
    const { label, text } = t.weapons[id];
    return [h('i', { className: 'cell' }, this.icon(id)), h('div', {}, h('h4', {}, label, ' ', h('small', {}, status)), h('p', {}, text(weapon)))];
  }

  icon(id) {
    return spriteCanvas(id, this.getTheme());
  }

  /** The dialog opens under a finger that is still tapping. */
  guard() {
    clearTimeout(this.guardTimer);
    this.dialog.inert = true;
    this.guardTimer = setTimeout(() => {
      this.dialog.inert = false;
    }, GUARD_MS);
  }
}
