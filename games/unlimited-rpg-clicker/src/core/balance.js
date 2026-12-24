/** Every curve and constant shared by all modes. Tune here, then run `npm run balance`. */
export const BALANCE = {
  enemyHp: (stage) => 40 * 1.27 ** (stage - 1),
  enemyGold: (stage) => 5 * 1.2 ** (stage - 1),
  enemyDamage: (stage) => 1.1 ** (stage - 1),

  spawnInterval: 0.1,
  spawnClearance: 130,
  stagesLostOnDefeat: 10,
  respiteAfterDefeat: 2.5, // seconds without enemies, to read what happened

  bossEvery: 5,
  bossTime: 30,

  crit: { chance: 0.1, multiplier: 5 },
  repairPerSecond: 0.02,

  loot: {
    perStage: 0.5, // average number of items on a normal stage, a boss always drops one
    scrapKills: 3, // scrap is worth the gold of that many enemies, times the rarity
  },

  restart: {
    fromStage: 20,
    cores: (maxStage) => Math.floor((maxStage / 10) ** 1.5),
    damagePerCore: 0.25,
  },

  offline: { rate: 0.1, maxSeconds: 3600 }, // before the bonuses of the gear
};
