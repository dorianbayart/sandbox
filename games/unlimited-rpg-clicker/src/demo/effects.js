import { TAU } from '../core/math.js';
import { formatNumber } from '../ui/format.js';

const MAX_ITEMS = 200;
const DEBRIS_COLORS = ['mine', 'boss', 'line'];

const KINDS = {
  ring: {
    draw(surface, { x, y, radius }, left) {
      const ring = { x, y, radius: radius * (1 - 0.7 * left) };
      surface.circle('blast', { ...ring, alpha: left * 0.3 });
      surface.circle('blast', { ...ring, alpha: left, line: 2 });
    },
  },
  number: {
    move(item, dt) {
      item.y -= 45 * dt;
    },
    draw(surface, { x, y, amount, crit }, left) {
      surface.ctx.globalAlpha = Math.min(1, left * 3);
      surface.text(formatNumber(amount), { x, y, color: crit ? 'crit' : 'text', size: crit ? 22 : 14 });
    },
  },
  debris: {
    move(item, dt) {
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vx *= 1 - 3 * dt;
      item.vy *= 1 - 3 * dt;
    },
    draw(surface, { x, y, size, color }, left) {
      surface.ctx.globalAlpha = Math.min(1, left * 2);
      surface.rect(color, x - size / 2, y - size / 2, size, size);
    },
  },
};

/** Everything that lives less than a second: same role as view/effects.js, on a 2D canvas. */
export class Effects {
  items = [];

  add(kind, life, item) {
    this.items.push({ ...item, kind: KINDS[kind], life, age: 0 });
    if (this.items.length > MAX_ITEMS) this.items.shift();
  }

  explosion({ x, y, radius }) {
    this.add('ring', 0.35, { x, y, radius });
  }

  damage({ x, y, amount, crit }) {
    this.add('number', 0.7, { x: x + (Math.random() - 0.5) * 16, y, amount, crit });
  }

  kill({ x, y, enemy }) {
    const power = enemy.type.boss ? 5 : 1;
    for (let i = 0; i < 12 * power; i++) {
      const angle = Math.random() * TAU;
      const speed = (40 + Math.random() * 150) * Math.sqrt(power);
      this.add('debris', 0.35 + Math.random() * 0.4, {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 4,
        color: DEBRIS_COLORS[i % DEBRIS_COLORS.length],
      });
    }
  }

  update(dt) {
    for (const item of this.items) {
      item.age += dt;
      item.kind.move?.(item, dt);
    }
    this.items = this.items.filter(({ age, life }) => age < life);
  }

  draw(surface) {
    for (const item of this.items) item.kind.draw(surface, item, 1 - item.age / item.life);
    surface.ctx.globalAlpha = 1;
  }
}
