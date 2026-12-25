import { t } from '../i18n/index.js';
import { exportSaves, importSaves, readCode } from '../storage.js';
import { h, setText, wireDialog } from './dom.js';

/** Moves the games to another device, or from the browser to the installed app, as a text to copy and paste. */
export class SavesPanel {
  constructor(root, { modeIds, onImport }) {
    this.modeIds = modeIds;
    this.dialog = root.querySelector('#saves-dialog');
    this.code = root.querySelector('#saves-code');
    this.copy = root.querySelector('#saves-copy');
    this.input = root.querySelector('#saves-input');
    this.found = root.querySelector('#saves-found');
    this.confirm = root.querySelector('#saves-confirm');
    wireDialog(this.dialog);
    root.querySelector('#saves-button').onclick = () => this.open();
    this.copy.onclick = () => this.copyCode();
    this.input.oninput = () => this.check();
    this.confirm.onclick = () => {
      importSaves(this.saves);
      this.dialog.close();
      onImport();
    };
  }

  open() {
    this.code.value = exportSaves(this.modeIds);
    this.copy.disabled = !this.code.value;
    setText(this.copy, t.saves.copy);
    this.input.value = '';
    this.check();
    this.dialog.showModal();
  }

  /** The clipboard can be refused, in a frame for example: the code stays selected, ready to be copied by hand. */
  async copyCode() {
    this.code.select();
    const isCopied = await navigator.clipboard.writeText(this.code.value).then(() => true, () => document.execCommand('copy'));
    setText(this.copy, isCopied ? t.saves.copied : t.saves.byHand);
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
