import { distance } from '../core/math.js';

const TREAD = { gap: 9, life: 5 };
const CRATER_LIFE = 12;
const CELL = { width: 58, height: 46 };

/** The field, and the marks that the fight leaves on it. */
export class Ground {
  marks = [];
  last = null;

  crater({ x, y, enemy }) {
    this.marks.push({ x, y, radius: enemy.radius, life: CRATER_LIFE, age: 0 });
  }

  update({ tank }, dt) {
    if (!this.last || distance(this.last, tank) > TREAD.gap) {
      this.last = { x: tank.x, y: tank.y, heading: tank.heading, life: TREAD.life, age: 0 };
      this.marks.push(this.last);
    }
    for (const mark of this.marks) mark.age += dt;
    this.marks = this.marks.filter(({ age, life }) => age < life);
  }

  draw(surface) {
    surface.rect('field', 0, 0, surface.width, surface.height);
    this.drawGrass(surface);
    for (const mark of this.marks) {
      const alpha = Math.min(1, (1 - mark.age / mark.life) * 2);
      if (mark.radius) surface.circle('tread', { ...mark, alpha });
      else this.drawTread(surface, mark, alpha);
    }
  }

  drawTread({ ctx, theme }, { x, y, heading }, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = theme.tread;
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.fillRect(-3, -13, 5, 6);
    ctx.fillRect(-3, 7, 5, 6);
    ctx.restore();
  }

  /** Scattered, but always at the same place. */
  drawGrass(surface) {
    for (let row = 0; row * CELL.height < surface.height; row++) {
      for (let column = 0; column * CELL.width < surface.width; column++) {
        const noise = Math.abs(Math.sin(column * 12.99 + row * 78.23) * 43758.5) % 1;
        if (noise > 0.6) continue;
        const x = column * CELL.width + noise * 60;
        const y = row * CELL.height + ((noise * 7) % 1) * 40;
        surface.rect('tuft', x - 4, y + 3, 3, 3);
        surface.rect('tuft', x, y, 3, 6);
        surface.rect('tuft', x + 4, y + 2, 3, 4);
      }
    }
  }
}
