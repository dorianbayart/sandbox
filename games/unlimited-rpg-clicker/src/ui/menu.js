import { MODES } from '../content/modes/index.js';
import { Demo } from '../demo/demo.js';
import { Surface } from '../demo/surface.js';
import { t } from '../i18n/index.js';
import { loadSave } from '../storage.js';
import { h } from './dom.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** Null when the mode was never played. */
export const progressLabel = (modeId) => {
  const progress = loadSave(modeId)?.progress;
  return progress?.stage ? t.menu.progress(progress.stage, progress.bestStage ?? progress.stage) : null;
};

/** The game opens from the card that was picked: see the `open` animation in style.css. */
const openFrom = (card) => {
  const { left, top, width, height } = card.getBoundingClientRect();
  document.documentElement.style.setProperty('--open-x', `${left + width / 2}px`);
  document.documentElement.style.setProperty('--open-y', `${top + height / 2}px`);
};

/** One card per mode, each being a window on its mode played by a bot. */
export class Menu {
  constructor(list) {
    this.list = list;
    this.demos = new Map(); // kept from one opening to the next
    this.views = [];
    new ResizeObserver(() => this.resize()).observe(list);
  }

  render(theme) {
    this.views = Object.keys(MODES).map((modeId) => {
      const canvas = h('canvas', { ariaHidden: 'true' });
      return { modeId, canvas, surface: new Surface(canvas, theme) };
    });
    this.list.replaceChildren(...this.views.map((view) => this.card(view)));
    this.resize();
  }

  card({ modeId, canvas }) {
    const { label, tagline } = t.modes[modeId];
    const link = h(
      'a',
      { className: 'mode', href: `#${modeId}`, onclick: () => openFrom(link) },
      h('div', { className: 'window' }, canvas),
      h('h2', {}, label),
      h('p', {}, tagline),
      h('p', { className: 'progress' }, progressLabel(modeId) ?? t.menu.newGame),
    );
    return h('li', {}, link);
  }

  resize() {
    if (!this.list.clientWidth) return; // hidden behind the game
    for (const { modeId, surface } of this.views) {
      const viewport = surface.resize();
      if (this.demos.has(modeId)) this.demos.get(modeId).resize(viewport);
      else this.demos.set(modeId, new Demo(modeId, viewport));
    }
    this.draw();
  }

  /** Called on every frame while the menu is open. */
  update(dt) {
    if (reducedMotion.matches) return;
    for (const demo of this.demos.values()) demo.update(dt);
    this.draw();
  }

  draw() {
    for (const { modeId, surface } of this.views) this.demos.get(modeId).draw(surface);
  }
}
