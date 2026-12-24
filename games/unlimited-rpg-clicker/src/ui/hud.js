import { UPGRADES } from '../content/upgrades.js';
import { BALANCE } from '../core/balance.js';
import { h, setText } from './dom.js';
import { formatNumber } from './format.js';

const TOAST_MS = 3500;

/** Gold, stage, shop and restart, around the arena. */
export class Hud {
  constructor(root, { onBuy, onRestart }) {
    const find = (id) => root.querySelector(`#${id}`);
    this.title = find('mode-title');
    this.gold = find('gold');
    this.stage = find('stage');
    this.goal = find('goal');
    this.shop = find('shop');
    this.restart = find('restart');
    this.toast = find('toast');
    this.dialog = find('restart-dialog');
    this.dialogText = find('restart-text');
    this.onBuy = onBuy;
    this.restart.onclick = () => this.dialog.showModal();
    this.dialog.onclose = () => {
      if (this.dialog.returnValue === 'restart') onRestart();
      this.dialog.returnValue = '';
    };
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

  render(game) {
    const { progress } = game;
    setText(this.gold, formatNumber(progress.gold));
    setText(this.stage, `Stage ${progress.stage}`);
    setText(this.goal, game.isBossStage ? `Boss, ${Math.ceil(game.bossTime)}s` : `${progress.kills}/${game.quota}`);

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
