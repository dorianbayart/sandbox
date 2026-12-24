import { distance } from '../math.js';
import { isInside, obstacleAt } from '../world.js';

const fly = (game, shot, dt) => {
  shot.x += Math.cos(shot.angle) * shot.type.speed * dt;
  shot.y += Math.sin(shot.angle) * shot.type.speed * dt;
  shot.life -= dt;
  if (!isInside(game.world, shot) || obstacleAt(game.world, shot, shot.radius)) shot.life = 0;
  if (shot.life <= 0) return;

  const enemy = game.enemies.find((e) => distance(e, shot) < e.radius + shot.radius);
  if (!enemy) return;
  shot.life = 0;
  shot.type.onHit(game, shot, enemy);
};

export const updateProjectiles = (game, dt) => {
  for (const shot of game.projectiles) fly(game, shot, dt);
  game.projectiles = game.projectiles.filter((shot) => shot.life > 0);
};
