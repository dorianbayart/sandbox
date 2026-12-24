import { MODES } from '../content/modes/index.js';
import { t } from '../i18n/index.js';
import { loadSave } from '../storage.js';
import { spriteCanvas } from '../view/sprites.js';
import { h } from './dom.js';

const progressLabel = (modeId) => {
  const progress = loadSave(modeId)?.progress;
  if (!progress?.stage) return t.menu.newGame;
  return t.menu.progress(progress.stage, progress.bestStage ?? progress.stage);
};

const card = ([id, { icon }], theme) => {
  const { label, tagline, rule } = t.modes[id];
  return h(
    'li',
    {},
    h(
      'a',
      { className: 'mode', href: `#${id}` },
      spriteCanvas(icon, theme),
      h('h2', {}, label),
      h('p', { className: 'tagline' }, tagline),
      h('p', { className: 'rule' }, rule),
      h('p', { className: 'progress' }, progressLabel(id)),
    ),
  );
};

export const renderMenu = (list, theme) =>
  list.replaceChildren(...Object.entries(MODES).map((entry) => card(entry, theme)));
