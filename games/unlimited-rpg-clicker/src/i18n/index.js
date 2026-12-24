import { en } from './en.js';
import { fr } from './fr.js';

/** To add a language: a file with the same keys, and an entry here (the tests compare them). */
export const LANGUAGES = { en, fr };

/** The texts of the current language: `t.hud.stage(5)`. Read it when drawing, never keep a copy. */
export let t = en;

export const setLanguage = (id) => {
  t = LANGUAGES[id] ?? en;
};

/** The first language of the player that the game speaks. */
export const preferredLanguage = (languages) =>
  languages.map((tag) => tag.slice(0, 2).toLowerCase()).find((id) => Object.hasOwn(LANGUAGES, id)) ?? 'en';

/** The word order and the agreements belong to each language. */
export const itemName = ({ base, affixes: [, second, third], power }) =>
  t.itemName({ base, prefix: second?.id, suffix: third?.id, power });
