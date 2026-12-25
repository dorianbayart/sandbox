import { TAU } from '../core/math.js';
import { SPRITES } from './sprites.js';

const DRAG = 3;

/** The pieces of an enemy that has just been destroyed, `color` being a name of the theme. */
export const createDebris = ({ x, y, enemy }) => {
  const power = enemy.type.boss ? 5 : 1;
  const colors = [SPRITES[enemy.type.sprite].colors.fill, 'boss', 'line'];
  return Array.from({ length: 12 * power }, (_, i) => {
    const angle = Math.random() * TAU;
    const speed = (40 + Math.random() * 150) * Math.sqrt(power);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      color: colors[i % colors.length],
      life: 0.35 + Math.random() * 0.4,
      age: 0,
    };
  });
};

export const moveDebris = (piece, dt) => {
  piece.age += dt;
  piece.x += piece.vx * dt;
  piece.y += piece.vy * dt;
  piece.vx *= 1 - DRAG * dt;
  piece.vy *= 1 - DRAG * dt;
};

export const debrisAlpha = ({ age, life }) => Math.min(1, (1 - age / life) * 2);
