/** affixes: how many, the main one included. weight: odds on a normal enemy, bossWeight: on a boss. */
export const RARITIES = {
  common: { label: 'Common', affixes: 1, weight: 60, bossWeight: 0, worth: 1 },
  rare: { label: 'Rare', affixes: 2, weight: 29, bossWeight: 60, worth: 1.4 },
  epic: { label: 'Epic', affixes: 3, weight: 9, bossWeight: 30, worth: 1.9 },
  legendary: { label: 'Legendary', affixes: 3, weight: 2, bossWeight: 10, worth: 2.6, hasPower: true },
};
