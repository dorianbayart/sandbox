/** Every curve and constant shared by all modes. Tune here, then run `npm run balance`. */
export const BALANCE = {
  enemyHp: (stage) => 40 * 1.27 ** (stage - 1),
  enemyGold: (stage) => 5 * 1.2 ** (stage - 1),
  contactDamage: (stage) => 1.1 ** (stage - 1),

  spawnInterval: 0.1,
  spawnClearance: 130,

  bossEvery: 5,
  bossTime: 30,

  crit: { chance: 0.1, multiplier: 5 },
  repairPerSecond: 0.02,

  restart: {
    fromStage: 20,
    cores: (maxStage) => Math.floor((maxStage / 10) ** 1.5),
    damagePerCore: 0.25,
  },

  offline: { rate: 0.5, maxSeconds: 8 * 3600 },
};
