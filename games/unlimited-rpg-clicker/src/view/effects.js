import { BitmapText, Container, Graphics, Sprite, Texture } from '../../pixi.min.mjs';
import { itemName } from '../i18n/index.js';
import { formatNumber } from '../ui/format.js';
import { createDebris, debrisAlpha, moveDebris } from './debris.js';
import { isCovered, Tally } from './tally.js';

const MAX_TEXTS = 60;
const MAX_DEBRIS = 240;
const TEXT_LIFE = 0.7;
const LOOT_LIFE = 1.6;
const RING_LIFE = 0.35;
const LINE_LIFE = 0.22;
const BOLT_STEP = 22; // world units between two bends of a flash of lightning

/** A straight line broken at random, but not at its ends. */
const zigzag = (from, to) => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const steps = Math.max(2, Math.round(Math.hypot(dx, dy) / BOLT_STEP));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const shift = i % steps ? (Math.random() - 0.5) * 0.7 : 0;
    return { x: from.x + (dx * i) / steps - (dy / steps) * shift, y: from.y + (dy * i) / steps + (dx / steps) * shift };
  });
};

/** Short-lived visuals: floating texts and debris (recycled), explosion rings, beams and lightning. */
export class Effects extends Container {
  constructor() {
    super();
    this.tally = new Tally();
    this.rings = [];
    this.lines = [];
    this.texts = [];
    this.pool = [];
    this.debris = []; // [{ piece, sprite }]
    this.spareSprites = [];
    this.debrisLayer = this.addChild(new Container());
    this.canvas = this.addChild(new Graphics());
  }

  damage(hit, theme) {
    this.tally.add(hit, ({ amount, crit }, running) => {
      const label = running ?? this.float('', { x: hit.x + (Math.random() - 0.5) * 16, y: hit.y });
      label.text = formatNumber(amount);
      label.tint = crit ? theme.crit : theme.text;
      label.scale.set(crit ? 1 : 0.6);
      return label;
    });
  }

  tankHit({ x, y, amount }, theme) {
    this.float(`−${formatNumber(amount)}`, { x, y, color: theme.boss, scale: 0.9 });
  }

  loot({ x, y, item }, theme) {
    this.float(itemName(item), { x, y, color: theme[item.rarity], scale: 0.7, life: LOOT_LIFE });
  }

  float(message, { x, y, color = 0xffffff, scale = 1, life = TEXT_LIFE }) {
    const text = this.pool.pop() ?? this.recycleOldest() ?? this.createText();
    text.text = message;
    text.tint = color;
    text.scale.set(scale);
    text.position.set(x, y);
    text.life = life;
    text.visible = true;
    this.texts.push(text);
    return text;
  }

  createText() {
    const style = { fontFamily: 'system-ui, sans-serif', fontSize: 24, fontWeight: '700', fill: '#ffffff' };
    const text = this.addChild(new BitmapText({ text: '', style }));
    text.anchor.set(0.5, 1);
    return text;
  }

  recycleOldest() {
    return this.texts.length >= MAX_TEXTS ? this.texts.shift() : undefined;
  }

  explosion({ x, y, radius }) {
    if (isCovered(this.rings, { x, y, radius }, ({ life }) => life > RING_LIFE / 2)) return;
    this.rings.push({ x, y, radius, life: RING_LIFE });
  }

  beam({ from, to }) {
    this.lines.push({ points: [from, to], width: 9, color: 'legendary', life: LINE_LIFE });
  }

  bolt({ from, to }) {
    this.lines.push({ points: zigzag(from, to), width: 3, color: 'legendary', life: LINE_LIFE });
  }

  kill(data, theme) {
    for (const piece of createDebris(data)) {
      if (this.debris.length >= MAX_DEBRIS) this.release(this.debris.shift());
      const sprite = this.spareSprites.pop() ?? this.debrisLayer.addChild(new Sprite({ texture: Texture.WHITE, anchor: 0.5 }));
      sprite.setSize(piece.size);
      sprite.tint = theme[piece.color];
      sprite.visible = true;
      this.debris.push({ piece, sprite });
    }
  }

  release({ sprite }) {
    sprite.visible = false;
    this.spareSprites.push(sprite);
  }

  updateDebris(dt) {
    for (const item of this.debris) {
      const { piece, sprite } = item;
      moveDebris(piece, dt);
      sprite.position.set(piece.x, piece.y);
      sprite.alpha = debrisAlpha(piece);
      if (piece.age >= piece.life) this.release(item);
    }
    this.debris = this.debris.filter(({ piece }) => piece.age < piece.life);
  }

  update(dt, theme) {
    this.tally.update(dt);
    this.updateDebris(dt);
    for (const text of this.texts) {
      text.life -= dt;
      text.y -= 45 * dt;
      text.alpha = Math.min(1, text.life * 3);
      if (text.life > 0) continue;
      text.visible = false;
      this.pool.push(text);
    }
    this.texts = this.texts.filter((text) => text.life > 0);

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
    for (const line of this.lines) {
      line.life -= dt;
      const left = Math.max(0, line.life) / LINE_LIFE;
      this.canvas.poly(line.points, false).stroke({ color: theme[line.color], width: line.width * left, alpha: 0.4 + 0.6 * left });
    }
    this.lines = this.lines.filter((line) => line.life > 0);
  }

  clear() {
    this.rings = [];
    this.lines = [];
    for (const text of this.texts) text.life = 0;
    for (const { piece } of this.debris) piece.age = piece.life;
  }
}
