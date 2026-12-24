import { UPGRADES } from '../content/upgrades.js';
import { BALANCE } from '../core/balance.js';
import { t } from '../i18n/index.js';
import { h, setText, wireDialog } from './dom.js';
import { formatDuration, formatNumber, STAT_FORMATS } from './format.js';
import { StageBar } from './stageBar.js';

const TOAST_MS = 3500;
const READING_MS = 55; // per character: the rule of a mode is long
const DEFEAT_MS = 4500;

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

  setMode(modeId, { shop }) {
    const { label, rule } = t.modes[modeId];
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
    this.awayGold.textContent = t.away.gold(formatNumber(gold));
    this.awayText.textContent = t.away.text({
      away: formatDuration(away),
      paid: away > paid ? formatDuration(paid) : '',
      rate: t.percent(Math.round(rate * 100)),
    });
    if (!this.awayDialog.open) this.awayDialog.showModal();
  }

  createItem(id) {
    const price = h('b');
    const value = h('small');
    const button = h('button', { type: 'button', className: 'upgrade' }, h('span', {}, t.upgrades[id]), price, value);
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
    this.toastTimer = setTimeout(() => this.toast.classList.remove('visible'), Math.max(TOAST_MS, message.length * READING_MS));
  }

  /** Large, but not blocking: a game left alone has to go on. */
  showDefeat({ reason, from, to }) {
    this.openDefeat({
      title: t.defeat.reasons[reason],
      stages: t.defeat.stages(from, to),
      text: t.defeat.lost(from - to),
    });
    this.defeatTimer = setTimeout(() => this.hideDefeat(), DEFEAT_MS);
  }

  /** Stays until the player starts again. The shop and the gear can still be used. */
  showGameOver({ reason, stage, bestStage, cores }) {
    const { gameOver, at, record, best, cores: earned, gearKept } = t.defeat;
    const text = [stage >= bestStage ? record : best(bestStage), cores && earned(cores), gearKept].filter(Boolean).join(' ');
    this.openDefeat({ title: gameOver, stages: at(reason, stage), text });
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
      setText(price, game.isMaxed(id) ? t.hud.max : formatNumber(game.cost(id)));
      setText(value, t.hud.level(game.level(id), STAT_FORMATS[UPGRADES[id].format ?? 'compact'](game.stat(id))));
      button.classList.toggle('affordable', game.canBuy(id));
    }

    const cores = game.coresOnRestart;
    this.restart.disabled = !cores;
    setText(this.restart, cores ? t.restart.button(cores) : t.restart.locked(BALANCE.restart.fromStage));
    const percent = Math.round(cores * BALANCE.restart.damagePerCore * 100);
    setText(this.dialogText, t.restart.text(t.percent(percent)));
  }
}
