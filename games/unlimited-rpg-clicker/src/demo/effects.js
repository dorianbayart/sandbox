import { formatNumber } from '../ui/format.js';
import { createDebris, debrisAlpha, moveDebris } from '../view/debris.js';
import { isCovered, Tally } from '../view/tally.js';

const MAX_ITEMS = 200;

const KINDS = {
  ring: {
    move(item, dt) {
      item.age += dt;
    },
    draw(surface, { x, y, radius }, left) {
      const ring = { x, y, radius: radius * (1 - 0.7 * left) };
      surface.circle('blast', { ...ring, alpha: left * 0.3 });
      surface.circle('blast', { ...ring, alpha: left, line: 2 });
    },
  },
  number: {
    move(item, dt) {
      item.age += dt;
      item.y -= 45 * dt;
    },
    draw(surface, { x, y, amount, crit }, left) {
      surface.ctx.globalAlpha = Math.min(1, left * 3);
      surface.text(formatNumber(amount), { x, y, color: crit ? 'crit' : 'text', size: crit ? 24 : 16 });
    },
  },
  debris: {
    move: moveDebris,
    draw(surface, { size, color, ...piece }) {
      surface.ctx.globalAlpha = debrisAlpha(piece);
      surface.rect(color, { x: piece.x - size / 2, y: piece.y - size / 2, width: size, height: size });
    },
  },
};

/** Everything that lives less than a second: same role as view/effects.js, on a 2D canvas. */
export class Effects {
  items = [];
  tally = new Tally();

  add(kind, item) {
    const added = { age: 0, ...item, kind: KINDS[kind] };
    this.items.push(added);
    if (this.items.length > MAX_ITEMS) this.items.shift();
    return added;
  }

  explosion({ x, y, radius }) {
    const rings = this.items.filter(({ kind }) => kind === KINDS.ring);
    if (!isCovered(rings, { x, y, radius }, ({ age }) => age < 0.17)) this.add('ring', { x, y, radius, life: 0.35 });
  }

  damage(hit) {
    this.tally.add(hit, ({ amount, crit }, running) => {
      const label = running ?? this.add('number', { x: hit.x + (Math.random() - 0.5) * 16, y: hit.y, life: 0.7 });
      return Object.assign(label, { amount, crit });
    });
  }

  kill(data) {
    for (const piece of createDebris(data)) this.add('debris', piece);
  }

  update(dt) {
    this.tally.update(dt);
    for (const item of this.items) item.kind.move(item, dt);
    this.items = this.items.filter(({ age, life }) => age < life);
  }

  draw(surface) {
    for (const item of this.items) item.kind.draw(surface, item, 1 - item.age / item.life);
    surface.ctx.globalAlpha = 1;
  }
}
