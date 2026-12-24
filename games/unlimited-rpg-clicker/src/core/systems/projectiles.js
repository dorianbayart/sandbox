import { distance } from '../math.js';
import { isInside, obstacleAt } from '../world.js';

const touches = (a, b) => distance(a, b) < a.radius + b.radius;

const fly = (game, shot, dt) => {
  shot.type.steer?.(game, shot, dt);
  shot.x += Math.cos(shot.angle) * shot.type.speed * dt;
  shot.y += Math.sin(shot.angle) * shot.type.speed * dt;
  shot.life -= dt;
  if (!isInside(game.world, shot) || obstacleAt(game.world, shot, shot.radius)) shot.life = 0;
  if (shot.life <= 0) return;

  if (shot.type.hostile) {
    if (!touches(shot, game.tank)) return;
    shot.life = 0;
    shot.type.onHit(game, shot, game.tank);
    return;
  }

  const enemy = game.enemies.find((e) => !shot.hit.has(e) && touches(shot, e));
  if (!enemy) return;
  shot.hit.add(enemy);
  if (shot.pierce-- <= 0) shot.life = 0;
  shot.type.onHit(game, shot, enemy);
  game.trigger('onShellHit', shot, enemy);
};

export const updateProjectiles = (game, dt) => {
  for (const shot of game.projectiles) fly(game, shot, dt);
  game.projectiles = game.projectiles.filter((shot) => shot.life > 0);
};
