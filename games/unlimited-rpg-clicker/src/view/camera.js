import { clamp } from '../core/math.js';

const COMFORT_AREA = 450_000; // world units seen on a laptop

/** Converts between screen and world. Follows the tank on maps larger than the screen. */
export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.scale = 1;
    this.width = 1;
    this.height = 1;
  }

  /** Small screens zoom out a little, big ones zoom in. */
  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.scale = clamp(Math.sqrt((this.width * this.height) / COMFORT_AREA), 0.7, 1.3);
  }

  get viewport() {
    return { width: this.width / this.scale, height: this.height / this.scale };
  }

  follow(target, world) {
    const { width, height } = this.viewport;
    this.x = clamp(target.x - width / 2, 0, Math.max(0, world.width - width));
    this.y = clamp(target.y - height / 2, 0, Math.max(0, world.height - height));
  }

  toWorld({ x, y }) {
    return { x: x / this.scale + this.x, y: y / this.scale + this.y };
  }
}
