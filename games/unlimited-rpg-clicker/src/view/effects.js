import { BitmapText, Container, Graphics } from '../../pixi.min.mjs';
import { formatNumber } from '../ui/format.js';

const MAX_NUMBERS = 60;
const NUMBER_LIFE = 0.7;
const RING_LIFE = 0.35;

/** Short-lived visuals: damage numbers (recycled) and explosion rings. */
export class Effects extends Container {
  constructor() {
    super();
    this.rings = [];
    this.numbers = [];
    this.pool = [];
    this.canvas = this.addChild(new Graphics());
  }

  damage({ x, y, amount, crit }, theme) {
    const text = this.pool.pop() ?? this.recycleOldest() ?? this.createNumber();
    text.text = formatNumber(amount);
    text.tint = crit ? theme.crit : theme.text;
    text.scale.set(crit ? 1 : 0.6);
    text.position.set(x + (Math.random() - 0.5) * 16, y);
    text.life = NUMBER_LIFE;
    text.visible = true;
    this.numbers.push(text);
  }

  createNumber() {
    const style = { fontFamily: 'system-ui, sans-serif', fontSize: 24, fontWeight: '700', fill: '#ffffff' };
    const text = this.addChild(new BitmapText({ text: '', style }));
    text.anchor.set(0.5, 1);
    return text;
  }

  recycleOldest() {
    return this.numbers.length >= MAX_NUMBERS ? this.numbers.shift() : undefined;
  }

  explosion({ x, y, radius }) {
    this.rings.push({ x, y, radius, life: RING_LIFE });
  }

  update(dt, theme) {
    for (const text of this.numbers) {
      text.life -= dt;
      text.y -= 45 * dt;
      text.alpha = Math.min(1, text.life * 3);
      if (text.life > 0) continue;
      text.visible = false;
      this.pool.push(text);
    }
    this.numbers = this.numbers.filter((text) => text.life > 0);

    this.canvas.clear();
    for (const ring of this.rings) {
      ring.life -= dt;
      const progress = 1 - Math.max(0, ring.life) / RING_LIFE;
      const alpha = 1 - progress;
      this.canvas
        .circle(ring.x, ring.y, ring.radius * (0.3 + 0.7 * progress))
        .fill({ color: theme.blast, alpha: alpha * 0.25 })
        .stroke({ color: theme.blast, width: 2, alpha });
    }
    this.rings = this.rings.filter((ring) => ring.life > 0);
  }

  clear() {
    this.rings = [];
    for (const text of this.numbers) text.life = 0;
  }
}
