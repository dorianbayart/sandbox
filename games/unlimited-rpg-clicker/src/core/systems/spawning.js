import { ENEMIES } from '../../content/enemies.js';
import { BALANCE } from '../balance.js';
import { distance, pickWeighted } from '../math.js';
import { obstacleAt } from '../world.js';

const MAX_TRIES = 20;

const findSpot = ({ world, tank, rng }, radius) => {
  const margin = radius * 1.6;
  let spot;
  for (let i = 0; i < MAX_TRIES; i++) {
    spot = {
      x: margin + rng() * Math.max(0, world.width - 2 * margin),
      y: margin + rng() * Math.max(0, world.height - 2 * margin),
    };
    if (distance(spot, tank) >= BALANCE.spawnClearance && !obstacleAt(world, spot, radius)) break;
  }
  return spot;
};

export const createEnemy = (game, typeId, position) => {
  const type = ENEMIES[typeId];
  const { stage } = game.progress;
  const maxHp = BALANCE.enemyHp(stage) * type.hp;
  return {
    type,
    radius: type.radius,
    maxHp,
    hp: maxHp,
    gold: BALANCE.enemyGold(stage) * type.gold,
    chain: 1, // rank in a chain of explosions
    flash: 0,
    age: 0,
    ...(position ?? findSpot(game, type.radius)),
  };
};

const pickType = ({ mode, progress, rng, isBossStage }) =>
  isBossStage ? mode.boss : pickWeighted(mode.enemies.filter(({ from = 1 }) => progress.stage >= from), rng).type;

export const updateSpawning = (game, dt) => {
  game.spawnDelay -= dt;
  const crowd = game.isBossStage ? 1 : game.mode.crowd;
  if (game.spawnDelay > 0 || game.enemies.length >= crowd) return;
  game.spawnDelay = BALANCE.spawnInterval;
  game.enemies.push(createEnemy(game, pickType(game)));
};
