import { WEAPONS } from '../content/weapons/index.js';
import { t } from '../i18n/index.js';
import { spriteCanvas } from '../view/sprites.js';
import { h, setText, wireDialog } from './dom.js';

const OPENS_AFTER = 0.8; // seconds, to see the boss explode
const RESUMES_AFTER = 15; // seconds, for a game left alone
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
    this.isAlone = false; // nobody answered the last one: do not stop the game again
  }

  reset() {
    this.dialog.close();
    this.forget();
    this.announce();
  }

  /** Opens soon if there is something new to choose. */
  announce() {
    this.refreshButton();
    if (this.getGame().weaponsDue > this.seen && !this.isAlone) this.opensIn ||= OPENS_AFTER;
  }

  /** Called on every frame, even while the dialog stops the game. */
  update(dt) {
    if (this.isOpen) this.countDown(dt);
    else if (this.opensIn > 0 && (this.opensIn -= dt) <= 0) this.open();
  }

  open() {
    this.opensIn = 0;
    this.isAlone = false;
    this.resumesIn = this.getGame().mode.control === 'auto' ? RESUMES_AFTER : Infinity; // driving, one is never away
    this.render();
    this.dialog.showModal();
  }

  countDown(dt) {
    if (!this.getGame().weaponsDue || this.resumesIn === Infinity) return;
    this.resumesIn -= dt;
    this.writeNote();
    if (this.resumesIn > 0) return;
    this.isAlone = true;
    this.dialog.close();
  }

  take(id) {
    if (!this.getGame().takeWeapon(id)) return;
    this.resumesIn = Infinity; // someone is there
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
    const lines = [];
    if (!weaponsDue && !arsenal.active.length) lines.push(t.arsenal.none);
    if (weaponsDue > 1) lines.push(t.arsenal.more(weaponsDue - 1));
    if (weaponsDue && this.resumesIn < Infinity) lines.push(t.arsenal.resume(Math.ceil(this.resumesIn)));
    setText(this.note, lines.join(' '));
    this.note.hidden = !lines.length;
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
