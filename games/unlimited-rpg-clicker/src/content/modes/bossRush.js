export const bossRush = {
  label: 'Boss Rush',
  rule: 'Tap the enemies to help your tank. Every 5th stage is a boss: beat it in 30 seconds, and tap its shots before they hit you.',
  icon: ['boss'],
  map: 'field',
  control: 'auto',
  projectile: 'shell',
  enemies: [{ type: 'mine', weight: 1 }],
  boss: 'bossGunner',
  mortal: true, // the tank can be destroyed, only by the bosses here
  repairBeforeBoss: true,
  crowd: 5,
  killsPerStage: 8,
  tapCooldown: 0,
  shop: ['damage', 'click', 'speed', 'range', 'armor'],

  onTap: (game, point, reach) => game.tapShot(point, reach) || game.tapEnemy(point, reach),
};
