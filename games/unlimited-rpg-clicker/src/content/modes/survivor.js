import { angleTo } from '../../core/math.js';

const WAVE = { radius: 110, push: 60, damage: 3 };

export const survivor = {
  label: 'Survivor',
  tagline: 'Drive and stay alive', // the rule in short, for the menu on phones
  rule: 'Drive the tank, everything hunts you. Tap anywhere to push the enemies away. One defeat ends the run.',
  icon: ['tank', 'turret'],
  map: 'field',
  control: 'manual',
  projectile: 'shell',
  enemies: [{ type: 'hunter', weight: 1 }],
  boss: 'bossHunter',
  mortal: true,
  endsOnDefeat: true, // a defeat ends the run, instead of costing stages
  crowd: 9,
  killsPerStage: 8,
  tapCooldown: 0.8,
  shop: ['damage', 'click', 'speed', 'armor'],

  // Centred on the tank: no need to aim, one thumb is enough.
  onTap(game) {
    const { tank } = game;
    game.emit('explosion', { x: tank.x, y: tank.y, radius: WAVE.radius });
    for (const enemy of game.enemiesWithin(tank, WAVE.radius)) {
      if (!enemy.type.boss) {
        const angle = angleTo(tank, enemy);
        enemy.x += Math.cos(angle) * WAVE.push;
        enemy.y += Math.sin(angle) * WAVE.push;
      }
      game.strike(enemy, game.stat('click') * WAVE.damage);
    }
  },
};
