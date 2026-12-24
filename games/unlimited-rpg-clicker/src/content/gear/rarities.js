/** affixes: how many, the main one included. weight: odds on a normal enemy, bossWeight: on a boss. from: first stage. */
export const RARITIES = {
  common: { from: 1, affixes: 1, weight: 60, bossWeight: 0, worth: 1 },
  rare: { from: 1, affixes: 2, weight: 29, bossWeight: 60, worth: 1.4 },
  epic: { from: 10, affixes: 3, weight: 9, bossWeight: 30, worth: 1.9 },
  legendary: { from: 20, affixes: 3, weight: 2, bossWeight: 10, worth: 2.6, hasPower: true },
};
