export const bossRush = {
  maps: [{ map: 'field' }, { map: 'ruins', from: 11 }],
  control: 'auto',
  projectile: 'shell',
  enemies: [
    { type: 'mine', weight: 1 },
    { type: 'cluster', weight: 0.3, from: 11 },
    { type: 'brute', weight: 0.25, from: 13 },
    { type: 'gunner', weight: 0.2, from: 16 },
  ],
  boss: 'bossGunner',
  mortal: true, // the tank can be destroyed, by the bosses and the gunners
  crowd: 5,
  killsPerStage: 8,
  tapCooldown: 0,
  shop: ['damage', 'click', 'speed', 'range', 'armor'],

  onTap: (game, point, reach) => game.tapShot(point, reach) || game.tapEnemy(point, reach),
};
