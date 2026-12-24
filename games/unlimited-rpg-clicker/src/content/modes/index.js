import { bossRush } from './bossRush.js';
import { chainReaction } from './chainReaction.js';
import { survivor } from './survivor.js';

/** The texts are in src/i18n. The keys are used in the URL (#survivor) and in the saves: do not rename them. */
export const MODES = {
  'boss-rush': bossRush,
  'chain-reaction': chainReaction,
  survivor,
};
