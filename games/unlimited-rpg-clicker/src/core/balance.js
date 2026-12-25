/** Every curve and constant shared by all modes. Tune here, then run `npm run balance`. */
export const BALANCE = {
  enemyHp: (stage) => 40 * 1.27 ** (stage - 1),
  enemyGold: (stage) => 5 * 1.2 ** (stage - 1),
  enemyDamage: (stage) => 1.1 ** (stage - 1),

  spawnInterval: 0.1,
  spawnClearance: 130,
  stagesLostOnDefeat: 10,
  respiteAfterDefeat: 2.5, // seconds without enemies, to read what happened

  debut: { stages: 5, share: 0.5 }, // a new kind of enemy is less common at first

  bossEvery: 5,
  bossTime: 30,

  crit: { chance: 0.1, multiplier: 5 },
  repairPerSecond: 0.02,

  loot: {
    perStage: 0.5, // average number of items on a normal stage, a boss always drops one
  },

  /**
   * The health of the enemies is multiplied at each stage: so are the cores, or a restart soon changes nothing.
   * Closer to 1.2, each restart brings as many stages as the one before, for ever.
   */
  restart: {
    fromStage: 20,
    cores: (maxStage) => Math.floor(4 * 1.18 ** (maxStage - 20)),
    damagePerCore: 0.25,
  },

  /** Special weapons: how many are offered after a boss, and how much more often one that can still improve comes back. */
  weapons: { size: 3, ownedWeight: 1.5 },

  offline: { rate: 0.1, maxSeconds: 3600 }, // before the bonuses of the gear
};
