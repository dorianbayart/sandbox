import { t } from '../i18n/index.js';
import { eraseSave, exportSaves, importSaves, readCode } from '../storage.js';
import { guard, h, setText, wireDialog } from './dom.js';
import { progressLabel } from './menu.js';

const ALL = 'all';

/** The games of the player: erases them, one by one or all at once, and moves them to another device as a text. */
export class SavesPanel {
  constructor(root, { modeIds, onChange }) {
    this.modeIds = modeIds;
    this.onChange = onChange;
    this.dialog = root.querySelector('#saves-dialog');
    this.games = root.querySelector('#saves-games');
    this.copy = root.querySelector('#saves-copy');
    this.byHand = root.querySelector('#saves-by-hand');
    this.code = root.querySelector('#saves-code');
    this.paste = root.querySelector('#saves-paste');
    this.import = root.querySelector('#saves-import');
    this.input = root.querySelector('#saves-input');
    this.found = root.querySelector('#saves-found');
    this.confirm = root.querySelector('#saves-confirm');
    wireDialog(this.dialog);
    root.querySelector('#saves-button').onclick = () => this.open();
    this.copy.onclick = () => this.copyCode();
    this.paste.onclick = () => this.askCode();
    this.input.oninput = () => this.check();
    this.confirm.onclick = () => {
      importSaves(this.saves);
      this.dialog.close();
      onChange();
    };
  }

  open() {
    this.byHand.hidden = true;
    this.import.hidden = true;
    this.input.value = '';
    this.check();
    this.render();
    this.dialog.showModal();
  }

  // --- Erasing ---

  /** `asking`: the game that waits for a confirmation, or ALL. */
  render(asking = null) {
    const started = this.modeIds.filter((id) => progressLabel(id));
    const rows = this.modeIds.map((id) => (id === asking ? this.question(id, [id]) : this.row(id)));
    if (started.length > 1) rows.push(asking === ALL ? this.question(ALL, started) : h('li', { className: 'all' }, this.eraser(ALL, t.saves.eraseAll)));
    this.games.replaceChildren(...rows);
    this.copy.disabled = !started.length;
    setText(this.copy, t.saves.copy);
  }

  row(id) {
    const { label } = t.modes[id];
    const progress = progressLabel(id);
    const about = h('div', {}, h('b', {}, label), h('small', {}, progress ?? t.saves.none));
    return h('li', {}, about, ...(progress ? [this.eraser(id, t.saves.erase, `${t.saves.erase} ${label}`)] : []));
  }

  eraser(id, text, ariaLabel = text) {
    const button = h('button', { type: 'button', className: 'danger', ariaLabel, onclick: () => this.ask(id) }, text);
    button.dataset.erases = id;
    return button;
  }

  /** Takes the place of what is about to be erased. */
  question(id, erased) {
    const cancel = h('button', { type: 'button', className: 'cancel', onclick: () => this.cancel(id) }, t.saves.cancel);
    const confirm = h('button', { type: 'button', className: 'danger sure', onclick: () => this.erase(erased) }, t.saves.erase);
    guard(confirm);
    const title = id === ALL ? t.saves.askAll : t.saves.ask(t.modes[id].label);
    return h('li', { className: 'question' }, h('p', {}, h('b', {}, title), ' ', t.saves.loss), cancel, confirm);
  }

  ask(id) {
    this.render(id);
    this.games.querySelector('.cancel').focus();
  }

  cancel(id) {
    this.render();
    this.games.querySelector(`[data-erases="${id}"]`).focus();
  }

  erase(modeIds) {
    modeIds.forEach(eraseSave);
    this.render();
    this.dialog.querySelector('[data-close]').focus();
    this.onChange();
  }

  // --- Moving to another device ---

  /** The clipboard can be refused, in a frame for example: the code is then shown and selected, to be copied by hand. */
  async copyCode() {
    this.code.value = exportSaves(this.modeIds);
    const isCopied = await navigator.clipboard.writeText(this.code.value).then(() => true, () => this.copySelection());
    this.byHand.hidden = isCopied;
    setText(this.copy, isCopied ? t.saves.copied : t.saves.copy);
  }

  copySelection() {
    this.byHand.hidden = false;
    this.code.select();
    return document.execCommand('copy');
  }

  askCode() {
    this.import.hidden = false;
    this.input.focus();
  }

  /** Says what the code holds before anything is replaced. */
  check() {
    const code = this.input.value.trim();
    this.saves = readCode(code, this.modeIds);
    const games = Object.entries(this.saves ?? {}).map(([id, { progress }]) => h('li', {}, t.saves.game(t.modes[id].label, progress.stage)));
    this.found.replaceChildren(...(code && !this.saves ? [h('li', {}, t.saves.invalid)] : games));
    this.confirm.disabled = !this.saves;
  }
}
