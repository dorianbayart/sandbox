import { MODES } from '../content/modes/index.js';
import { loadSave } from '../storage.js';
import { spriteCanvas } from '../view/sprites.js';
import { h } from './dom.js';

const progressLabel = (modeId) => {
  const progress = loadSave(modeId)?.progress;
  if (!progress?.stage) return 'New game';
  return `Stage ${progress.stage}, best ${progress.bestStage ?? progress.stage}`;
};

const card = ([id, { label, tagline, rule, icon }], theme) =>
  h(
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

export const renderMenu = (list, theme) =>
  list.replaceChildren(...Object.entries(MODES).map((entry) => card(entry, theme)));
