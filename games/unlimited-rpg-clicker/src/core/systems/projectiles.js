import { distance } from '../math.js';
import { isInside, obstacleAt } from '../world.js';

const touches = (a, b) => distance(a, b) < a.radius + b.radius;

const isFree = (world, { x, y }, radius) => isInside(world, { x, y }) && !obstacleAt(world, { x, y }, radius);

/** Goes back to `from`, and leaves the wall or the edge like a ball. */
const bounce = (world, shot, from) => {
  const hitsSide = !isFree(world, { x: shot.x, y: from.y }, shot.radius);
  const hitsTop = !isFree(world, { x: from.x, y: shot.y }, shot.radius);
  const isCorner = hitsSide === hitsTop;
  if (hitsSide || isCorner) shot.angle = Math.PI - shot.angle;
  if (hitsTop || isCorner) shot.angle = -shot.angle;
  Object.assign(shot, from);
  shot.bounces--;
  shot.life = shot.type.life;
  shot.damage *= 1 + shot.bounceBonus;
  shot.hit.clear();
};

const fly = (game, shot, dt) => {
  const { type } = shot;
  const from = { x: shot.x, y: shot.y };
  type.steer?.(game, shot, dt);
  if (type.isShell) game.trigger('onShellFly', shot, dt);
  shot.x += Math.cos(shot.angle) * type.speed * dt;
  shot.y += Math.sin(shot.angle) * type.speed * dt;
  shot.life -= dt;
  if (!type.flies && !isFree(game.world, shot, shot.radius)) {
    if (shot.bounces > 0) bounce(game.world, shot, from);
    else shot.life = 0;
  }
  if (shot.life <= 0) return;

  if (type.hostile) {
    if (!touches(shot, game.tank)) return;
    shot.life = 0;
    type.onHit(game, shot, game.tank);
    return;
  }

  const enemy = game.enemies.find((e) => !shot.hit.has(e) && touches(shot, e));
  if (!enemy) return;
  shot.hit.add(enemy);
  if (shot.pierce-- <= 0) shot.life = 0;
  type.onHit(game, shot, enemy);
  if (type.isShell) game.trigger('onShellHit', shot, enemy);
};

export const updateProjectiles = (game, dt) => {
  for (const shot of [...game.projectiles]) fly(game, shot, dt); // a hit can launch others
  game.projectiles = game.projectiles.filter((shot) => shot.life > 0);
};
