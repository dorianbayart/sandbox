import { clamp, TAU } from '../core/math.js';
import { spriteCanvas, spritePivot } from '../view/sprites.js';

const COMFORT_AREA = 150_000; // world units shown in a card: enough for the tank to have to drive
const SCALES = { min: 0.4, max: 0.8 };
const MAX_RATIO = 2;

/** A 2D canvas that fills its box, drawn in world units. One WebGL context, the one of the game, is enough. */
export class Surface {
  constructor(canvas, theme) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.theme = theme;
    this.flashTheme = Object.fromEntries(Object.keys(theme).map((name) => [name, theme.text]));
    this.sprites = new Map();
  }

  /** Follows the box and returns the part of the world it shows. */
  resize() {
    const { clientWidth, clientHeight } = this.canvas.parentElement;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
    this.canvas.width = Math.max(1, Math.round(clientWidth * ratio));
    this.canvas.height = Math.max(1, Math.round(clientHeight * ratio));
    this.scale = ratio * clamp(Math.sqrt((clientWidth * clientHeight) / COMFORT_AREA), SCALES.min, SCALES.max);
    this.width = this.canvas.width / this.scale;
    this.height = this.canvas.height / this.scale;
    return { width: this.width, height: this.height };
  }

  begin() {
    this.ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  sprite(id, { x, y, pixel = 2, angle = 0, flash = false }) {
    const { ctx } = this;
    const pivot = spritePivot(id);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(pixel, pixel);
    ctx.drawImage(this.bitmap(id, flash), -pivot.x, -pivot.y);
    ctx.restore();
  }

  bitmap(id, flash) {
    const key = `${id} ${flash}`;
    if (!this.sprites.has(key)) this.sprites.set(key, spriteCanvas(id, flash ? this.flashTheme : this.theme, 1));
    return this.sprites.get(key);
  }

  rect(color, { x, y, width, height }) {
    this.ctx.fillStyle = this.theme[color];
    this.ctx.fillRect(x, y, width, height);
  }

  /** Filled, or only its line when `line` is a width. */
  circle(color, { x, y, radius, alpha = 1, line = 0 }) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    if (line) {
      ctx.strokeStyle = this.theme[color];
      ctx.lineWidth = line;
      ctx.stroke();
    } else {
      ctx.fillStyle = this.theme[color];
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  text(message, { x, y, color, size }) {
    const { ctx } = this;
    ctx.fillStyle = this.theme[color];
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(message, x, y);
  }
}
