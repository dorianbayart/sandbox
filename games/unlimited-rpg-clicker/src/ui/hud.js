import { UPGRADES } from '../content/upgrades.js';
import { BALANCE } from '../core/balance.js';
import { h, setText, wireDialog } from './dom.js';
import { formatDuration, formatNumber } from './format.js';
import { StageBar } from './stageBar.js';

const TOAST_MS = 3500;
const DEFEAT_MS = 4500;
const REASONS = { tank: 'Tank destroyed', boss: 'The boss got away' };

/** Gold, stage, shop and restart, around the arena. */
export class Hud {
  constructor(root, { onBuy, onRestart, onNewRun }) {
    const find = (id) => root.querySelector(`#${id}`);
    this.title = find('mode-title');
    this.gold = find('gold');
    this.stageBar = new StageBar(root);
    this.shop = find('shop');
    this.restart = find('restart');
    this.toast = find('toast');
    this.defeat = find('defeat');
    this.defeatTitle = find('defeat-title');
    this.defeatStages = find('defeat-stages');
    this.defeatText = find('defeat-text');
    this.newRun = find('new-run');
    this.newRun.onclick = () => {
      this.hideDefeat();
      onNewRun();
    };
    // The arena must not take a touch on the button for the joystick.
    this.newRun.onpointerdown = (event) => event.stopPropagation();
    this.dialog = find('restart-dialog');
    this.dialogText = find('restart-text');
    this.awayDialog = find('away-dialog');
    this.awayGold = find('away-gold');
    this.awayText = find('away-text');
    wireDialog(this.awayDialog);
    this.onBuy = onBuy;
    this.restart.onclick = () => this.dialog.showModal();
    wireDialog(this.dialog);
    find('restart-confirm').onclick = onRestart;
  }

  /** True while a dialog is open: the game waits. */
  get isAsking() {
    return this.dialog.open || this.awayDialog.open;
  }

  setMode({ label, rule, shop }) {
    this.title.textContent = label;
    this.items = shop.map((id) => this.createItem(id));
    this.shop.replaceChildren(...this.items.map(({ button }) => button));
    this.notify(rule);
    this.hideDefeat();
    this.closeDialogs();
  }

  /** The back button of a phone leaves the game without closing them. */
  closeDialogs() {
    this.dialog.close();
    this.awayDialog.close();
  }

  /** Waits for the player: they have just come back, and must not miss it nor be attacked. */
  showAway({ gold, away, paid, rate }) {
    const limit = away > paid ? `, paid for ${formatDuration(paid)} at most` : '';
    this.awayGold.textContent = `+${formatNumber(gold)} gold`;
    this.awayText.textContent = `Earned while you were away for ${formatDuration(away)}${limit}, at ${Math.round(rate * 100)}% of your income. Some gear improves both.`;
    if (!this.awayDialog.open) this.awayDialog.showModal();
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

  /** Large, but not blocking: a game left alone has to go on. */
  showDefeat({ reason, from, to }) {
    const lost = from - to;
    this.openDefeat({
      title: REASONS[reason],
      stages: `Stage ${from} → ${to}`,
      text: lost ? `You lost ${lost} ${lost > 1 ? 'stages' : 'stage'}.` : 'You start the stage again.',
    });
    this.defeatTimer = setTimeout(() => this.hideDefeat(), DEFEAT_MS);
  }

  /** Stays until the player starts again. The shop and the gear can still be used. */
  showGameOver({ reason, stage, bestStage, cores }) {
    const record = stage >= bestStage ? 'Your best run so far.' : `Your best: stage ${bestStage}.`;
    const bonus = cores ? ` You earn ${cores} cores for the next runs.` : '';
    this.openDefeat({ title: 'Game over', stages: `${REASONS[reason]} at stage ${stage}`, text: `${record}${bonus} You keep the gear you wear.` });
    this.newRun.hidden = false;
  }

  openDefeat({ title, stages, text }) {
    clearTimeout(this.defeatTimer);
    this.defeatTitle.textContent = title;
    this.defeatStages.textContent = stages;
    this.defeatText.textContent = text;
    this.newRun.hidden = true;
    this.toast.classList.remove('visible');
    this.defeat.hidden = false;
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
