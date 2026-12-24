import { BitmapText, Container, Graphics, Sprite, Texture } from '../../pixi.min.mjs';
import { itemName } from '../i18n/index.js';
import { formatNumber } from '../ui/format.js';
import { createDebris, debrisAlpha, moveDebris } from './debris.js';

const MAX_TEXTS = 60;
const MAX_DEBRIS = 240;
const TEXT_LIFE = 0.7;
const LOOT_LIFE = 1.6;
const RING_LIFE = 0.35;

/** Short-lived visuals: floating texts and debris (recycled), and explosion rings. */
export class Effects extends Container {
  constructor() {
    super();
    this.rings = [];
    this.texts = [];
    this.pool = [];
    this.debris = []; // [{ piece, sprite }]
    this.spareSprites = [];
    this.debrisLayer = this.addChild(new Container());
    this.canvas = this.addChild(new Graphics());
  }

  damage({ x, y, amount, crit }, theme) {
    this.float(formatNumber(amount), {
      x: x + (Math.random() - 0.5) * 16,
      y,
      color: crit ? theme.crit : theme.text,
      scale: crit ? 1 : 0.6,
    });
  }

  tankHit({ x, y, amount }, theme) {
    this.float(`−${formatNumber(amount)}`, { x, y, color: theme.boss, scale: 0.9 });
  }

  loot({ x, y, item }, theme) {
    this.float(itemName(item), { x, y, color: theme[item.rarity], scale: 0.7, life: LOOT_LIFE });
  }

  float(message, { x, y, color, scale, life = TEXT_LIFE }) {
    const text = this.pool.pop() ?? this.recycleOldest() ?? this.createText();
    text.text = message;
    text.tint = color;
    text.scale.set(scale);
    text.position.set(x, y);
    text.life = life;
    text.visible = true;
    this.texts.push(text);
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
    this.rings.push({ x, y, radius, life: RING_LIFE });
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
  }

  clear() {
    this.rings = [];
    for (const text of this.texts) text.life = 0;
    for (const { piece } of this.debris) piece.age = piece.life;
  }
}
