import { Container, Graphics, GraphicsContext } from '../../pixi.min.mjs';
import { grassRects, markAlpha, Marks, TREAD_RECTS, wallRects } from './terrain.js';

const CRATER_RADIUS = 40; // of the shared drawing, scaled for each crater

/** Grass, the marks of the fight, and the walls over them. The colour of the field is the background of #arena. */
export class Ground extends Container {
  constructor() {
    super();
    this.grass = this.addChild(new Graphics());
    this.layer = this.addChild(new Container());
    this.walls = this.addChild(new Graphics());
    this.marks = new Marks();
    this.drawn = new Map(); // mark -> its Graphics
  }

  setTheme(theme) {
    this.clear();
    for (const shape of Object.values(this.shapes ?? {})) shape.destroy();
    const tread = new GraphicsContext();
    for (const { x, y, width, height } of TREAD_RECTS) tread.rect(x, y, width, height);
    this.shapes = {
      tread: tread.fill(theme.tread),
      crater: new GraphicsContext().circle(0, 0, CRATER_RADIUS).fill(theme.tread),
    };
    this.theme = theme;
    this.world = null; // draws the scenery again
  }

  update({ world, tank }, dt) {
    if (this.world !== world) this.drawScenery(world);
    this.marks.update(tank, dt);
    this.drawMarks();
  }

  drawScenery(world) {
    this.world = world;
    this.grass.clear();
    for (const { x, y, width, height } of grassRects(world)) this.grass.rect(x, y, width, height);
    this.grass.fill(this.theme.tuft);
    this.walls.clear();
    for (const { color, x, y, width, height } of world.obstacles.flatMap(wallRects)) this.walls.rect(x, y, width, height).fill(this.theme[color]);
  }

  drawMarks() {
    const alive = new Set(this.marks.items);
    for (const [mark, graphics] of this.drawn) {
      if (alive.has(mark)) continue;
      graphics.destroy();
      this.drawn.delete(mark);
    }
    for (const mark of this.marks.items) {
      if (!this.drawn.has(mark)) this.drawn.set(mark, this.addMark(mark));
      this.drawn.get(mark).alpha = markAlpha(mark);
    }
  }

  addMark({ kind, x, y, heading = 0, radius = CRATER_RADIUS }) {
    const graphics = this.layer.addChild(new Graphics(this.shapes[kind]));
    graphics.position.set(x, y);
    graphics.rotation = heading;
    graphics.scale.set(radius / CRATER_RADIUS);
    return graphics;
  }

  clear() {
    this.marks.clear();
    this.drawMarks();
  }
}
