import { LANGUAGES, t } from '../i18n/index.js';
import { h } from './dom.js';

const read = (path) => path.split('.').reduce((node, key) => node[key], t);

/** Fills the fixed texts of index.html: data-t for the content, data-t-label for the aria-label. */
export const translatePage = (root = document) => {
  root.documentElement.lang = t.locale;
  for (const element of root.querySelectorAll('[data-t]')) element.textContent = read(element.dataset.t);
  for (const element of root.querySelectorAll('[data-t-label]')) element.ariaLabel = read(element.dataset.tLabel);
};

export const renderLanguagePicker = (parent, onPick) =>
  parent.replaceChildren(
    ...Object.entries(LANGUAGES).map(([id, { name, locale }]) =>
      h('button', { type: 'button', lang: locale, ariaPressed: String(locale === t.locale), onclick: () => onPick(id) }, name),
    ),
  );
