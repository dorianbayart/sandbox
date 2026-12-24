/**
 * What an item can improve. A bonus adds up over the items worn, then multiplies the stat
 * of the same name (0.2 = +20%). crit*, offline*, gold and boss are read on their own by core/game.js.
 *
 * Without end: cannon, tap... grow with the level of the item, forever.
 * Bounded: what would break the game (fire rate, range...) gets closer and closer to a maximum.
 *
 * `needs`: only drops in modes whose shop sells this upgrade.
 */
const endless = (base, perLevel) => (level) => base + perLevel * level;
const bounded = (max) => (level) => max * ((level + 5) / (level + 30));

export const AFFIXES = {
  damage: { value: endless(0.15, 0.015) },
  click: { value: endless(0.2, 0.02) },
  speed: { value: bounded(0.45) },
  range: { value: bounded(0.4) },
  blast: { value: bounded(0.4), needs: 'blast' },
  armor: { value: endless(0.2, 0.02), needs: 'armor' },
  critChance: { value: bounded(0.2) },
  critPower: { value: endless(0.2, 0.02) },
  boss: { value: endless(0.25, 0.02) },
  offlineTime: { value: endless(0.5, 0.03) },
  offlineRate: { value: endless(0.5, 0.03) },
  gold: { value: endless(0.15, 0.01) },
};
