import { angleTo } from '../../core/math.js';
import { push } from '../../core/world.js';

const WAVE = { radius: 110, push: 60, damage: 3 };

export const survivor = {
  maps: [{ map: 'field' }, { map: 'ruins', from: 11 }],
  control: 'manual',
  projectile: 'shell',
  enemies: [
    { type: 'hunter', weight: 1 },
    { type: 'clusterHunter', weight: 0.25, from: 11 },
    { type: 'bruteHunter', weight: 0.25, from: 13 },
    { type: 'gunner', weight: 0.2, from: 16 },
  ],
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
    for (const shot of game.shotsWithin(tank, WAVE.radius)) game.destroyShot(shot);
    for (const enemy of game.enemiesWithin(tank, WAVE.radius)) {
      if (!enemy.type.boss) push(game.world, enemy, angleTo(tank, enemy), WAVE.push);
      game.strike(enemy, game.stat('click') * WAVE.damage);
    }
  },
};
