import { UPGRADES } from '../content/upgrades.js';
import { BALANCE } from '../core/balance.js';
import { h, setText, wireDialog } from './dom.js';
import { formatNumber } from './format.js';
import { StageBar } from './stageBar.js';

const TOAST_MS = 3500;
const DEFEAT_MS = 4500;

/** Gold, stage, shop and restart, around the arena. */
export class Hud {
  constructor(root, { onBuy, onRestart }) {
    const find = (id) => root.querySelector(`#${id}`);
    this.title = find('mode-title');
    this.gold = find('gold');
    this.stageBar = new StageBar(root);
    this.shop = find('shop');
    this.restart = find('restart');
    this.toast = find('toast');
    this.defeat = find('defeat');
    this.defeatStages = find('defeat-stages');
    this.defeatText = find('defeat-text');
    this.dialog = find('restart-dialog');
    this.dialogText = find('restart-text');
    this.onBuy = onBuy;
    this.restart.onclick = () => this.dialog.showModal();
    wireDialog(this.dialog);
    find('restart-confirm').onclick = onRestart;
  }

  /** True while the restart dialog is open: the game waits. */
  get isAsking() {
    return this.dialog.open;
  }

  setMode({ label, rule, shop }) {
    this.title.textContent = label;
    this.items = shop.map((id) => this.createItem(id));
    this.shop.replaceChildren(...this.items.map(({ button }) => button));
    this.notify(rule);
    this.hideDefeat();
  }

  createItem(id) {
    const price = h('b');
    const value = h('small');
    const button = h('button', { type: 'button', className: 'upgrade' }, h('span', {}, UPGRADES[id].label), price, value);
    button.onclick = () => {
      if (this.onBuy(id)) return;
      button.classList.remove('refused');
      void button.offsetWidth; // restarts the animation
      button.classList.add('refused');
    };
    return { id, button, price, value };
  }

  notify(message) {
    clearTimeout(this.toastTimer);
    this.toast.textContent = message;
    this.toast.classList.add('visible');
    this.toastTimer = setTimeout(() => this.toast.classList.remove('visible'), TOAST_MS);
  }

  /** Large, but never blocking: a game left alone has to go on. */
  showDefeat({ from, to }) {
    clearTimeout(this.defeatTimer);
    const lost = from - to;
    this.defeatStages.textContent = `Stage ${from} → ${to}`;
    this.defeatText.textContent = lost ? `You lost ${lost} ${lost > 1 ? 'stages' : 'stage'}.` : 'You start the stage again.';
    this.toast.classList.remove('visible');
    this.defeat.hidden = false;
    this.defeatTimer = setTimeout(() => this.hideDefeat(), DEFEAT_MS);
  }

  hideDefeat() {
    clearTimeout(this.defeatTimer);
    this.defeat.hidden = true;
  }

  render(game) {
    const { progress } = game;
    setText(this.gold, formatNumber(progress.gold));
    this.stageBar.render(game);

    for (const { id, button, price, value } of this.items) {
      const { format = formatNumber } = UPGRADES[id];
      setText(price, game.isMaxed(id) ? 'Max' : formatNumber(game.cost(id)));
      setText(value, `Lv ${game.level(id)}, ${format(game.stat(id))}`);
      button.classList.toggle('affordable', game.canBuy(id));
    }

    const cores = game.coresOnRestart;
    this.restart.disabled = !cores;
    setText(this.restart, cores ? `Restart for +${cores} cores` : `Restart bonus from stage ${BALANCE.restart.fromStage}`);
    const percent = Math.round(cores * BALANCE.restart.damagePerCore * 100);
    setText(this.dialogText, `You go back to stage 1 and lose your gold, your upgrades and your bag. You keep the gear you wear, and +${percent}% damage for good.`);
  }
}
