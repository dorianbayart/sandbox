import { grassRects, markAlpha, Marks, TREAD_RECTS, wallRects } from '../view/terrain.js';

/** Same field as view/ground.js, on a 2D canvas. */
export class Ground {
  marks = new Marks();

  draw(surface, { obstacles }) {
    surface.rect('field', { x: 0, y: 0, width: surface.width, height: surface.height });
    for (const rect of grassRects(surface)) surface.rect('tuft', rect);
    for (const mark of this.marks.items) {
      if (mark.kind === 'crater') surface.circle('tread', { ...mark, alpha: markAlpha(mark) });
      else this.drawTread(surface, mark);
    }
    for (const { color, ...rect } of obstacles.flatMap(wallRects)) surface.rect(color, rect);
  }

  drawTread(surface, mark) {
    const { ctx } = surface;
    ctx.save();
    ctx.globalAlpha = markAlpha(mark);
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.heading);
    for (const rect of TREAD_RECTS) surface.rect('tread', rect);
    ctx.restore();
  }
}
