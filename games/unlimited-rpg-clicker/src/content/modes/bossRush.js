export const bossRush = {
  label: 'Boss Rush',
  rule: 'Tap the enemies to help your tank. Every 5th stage is a boss: you have 30 seconds.',
  icon: ['boss'],
  map: 'field',
  control: 'auto',
  projectile: 'shell',
  enemies: [{ type: 'mine', weight: 1 }],
  boss: 'bossMine',
  crowd: 5,
  killsPerStage: 8,
  tapCooldown: 0,
  shop: ['damage', 'click', 'speed', 'range'],

  onTap: (game, point, reach) => game.tapEnemy(point, reach),
};
