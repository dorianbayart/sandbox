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
  damage: { label: 'cannon', prefix: 'Heavy', suffix: 'of Ruin', value: endless(0.15, 0.015) },
  click: { label: 'tap', prefix: 'Eager', suffix: 'of the Fist', value: endless(0.2, 0.02) },
  speed: { label: 'fire rate', prefix: 'Swift', suffix: 'of Haste', value: bounded(0.45) },
  range: { label: 'range', prefix: 'Keen', suffix: 'of the Hawk', value: bounded(0.4) },
  blast: { label: 'blast radius', prefix: 'Volatile', suffix: 'of Thunder', value: bounded(0.4), needs: 'blast' },
  armor: { label: 'armor', prefix: 'Sturdy', suffix: 'of the Bear', value: endless(0.2, 0.02), needs: 'armor' },
  critChance: { label: 'critical chance', prefix: 'Lucky', suffix: 'of Fortune', value: bounded(0.2) },
  critPower: { label: 'critical damage', prefix: 'Cruel', suffix: 'of Pain', value: endless(0.2, 0.02) },
  boss: { label: 'damage to bosses', prefix: 'Royal', suffix: 'of the Hunter', value: endless(0.25, 0.02) },
  offlineTime: { label: 'offline time', prefix: 'Patient', suffix: 'of the Long Night', value: endless(0.5, 0.03) },
  offlineRate: { label: 'offline gold', prefix: 'Tireless', suffix: 'of the Sleeper', value: endless(0.5, 0.03) },
  gold: { label: 'gold', prefix: 'Gilded', suffix: 'of Greed', value: endless(0.15, 0.01) },
};
