import { Application, Container, Graphics, Sprite } from '../../pixi.min.mjs';
import { TAU } from '../core/math.js';
import { Camera } from './camera.js';
import { Effects } from './effects.js';
import { Ground } from './ground.js';
import { SpriteLayer } from './spriteLayer.js';
import { createTextures, destroyTextures } from './textures.js';

const TANK_PIXEL = 2;

/**
 * Part of a circle, clockwise from the top. Not moveTo().arc(): PixiJS then gets the first point twice,
 * and the NaN vertices that come out are drawn from the corner of the screen by some GPUs.
 */
const arcPoints = ({ x, y }, radius, ratio) => {
  const steps = Math.max(2, Math.ceil(32 * ratio));
  const sweep = TAU * Math.max(ratio, 0.01);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (sweep * i) / steps - TAU / 4;
    return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
  });
};

/** Draws the state of a Game. Never changes it. */
export class Renderer {
  static async create(parent, theme) {
    const app = new Application();
    await app.init({
      resizeTo: parent,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 3),
    });
    parent.append(app.canvas);
    return new Renderer(app, theme);
  }

  constructor(app, theme) {
    this.app = app;
    this.canvas = app.canvas;
    this.camera = new Camera();

    // From the ground up: the order of the layers is the order of the drawing.
    this.world = app.stage.addChild(new Container());
    this.ground = this.world.addChild(new Ground());
    this.enemies = this.world.addChild(new SpriteLayer({ tintOf: (enemy) => this.statusTint(enemy) }));
    this.gadgets = this.world.addChild(new SpriteLayer());
    this.projectiles = this.world.addChild(new SpriteLayer());
    this.tank = this.world.addChild(new Container());
    this.gauges = this.world.addChild(new Graphics());
    this.effects = this.world.addChild(new Effects());

    this.hull = this.tank.addChild(new Sprite());
    this.barrels = this.tank.addChild(new Container());
    this.turret = this.tank.addChild(new Sprite());
    this.hull.scale.set(TANK_PIXEL);
    this.turret.scale.set(TANK_PIXEL);

    this.setTheme(theme);
  }

  setTheme(theme) {
    const old = this.textures;
    this.theme = theme;
    this.textures = createTextures(this.app.renderer, theme);
    this.ground.setTheme(theme);
    for (const [sprite, id] of [[this.hull, 'tank'], [this.turret, 'turret']]) {
      sprite.texture = this.textures[id].normal;
      sprite.anchor.copyFrom(sprite.texture.defaultAnchor);
    }
    // The others get their new textures at once, before the old ones go.
    for (const layer of [this.enemies, this.gadgets, this.projectiles]) layer.sync([], this.textures);
    this.mountBarrels([]);
    if (old) destroyTextures(old);
  }

  /** Fits the canvas to its parent and returns the part of the world it shows. */
  resize() {
    this.app.resize();
    this.camera.resize(this.app.screen.width, this.app.screen.height);
    return this.camera.viewport;
  }

  onFrame(listener) {
    this.app.ticker.add(({ deltaMS }) => listener(deltaMS / 1000));
  }

  /** Instants sent by Game#emit. */
  handle(event, data) {
    if (event === 'damage') this.effects.damage(data, this.theme);
    if (event === 'tankHit') this.effects.tankHit(data, this.theme);
    if (event === 'explosion') this.effects.explosion(data);
    if (event === 'beam') this.effects.beam(data);
    if (event === 'bolt') this.effects.bolt(data);
    if (event === 'kill') {
      this.effects.kill(data, this.theme);
      this.ground.marks.crater(data);
    }
    if (event === 'loot') this.effects.loot(data, this.theme);
  }

  draw(game, dt) {
    const { camera, world } = this;
    camera.follow(game.tank, game.world);
    world.scale.set(camera.scale);
    world.position.set(-camera.x * camera.scale, -camera.y * camera.scale);

    this.ground.update(game, dt);
    this.enemies.sync(game.enemies, this.textures);
    this.gadgets.sync(game.gadgets, this.textures);
    this.projectiles.sync(game.projectiles, this.textures);
    this.drawTank(game);
    this.drawGauges(game);
    this.effects.update(dt, this.theme);
  }

  /** Frozen or burning: see content/weapons/shells.js. */
  statusTint({ frost, burn }) {
    if (frost) return this.theme.rare;
    return burn ? this.theme.blast : 0xffffff;
  }

  drawTank({ tank, arsenal }) {
    if (this.mounted !== arsenal.barrels) this.mountBarrels(arsenal.barrels);
    this.tank.position.set(tank.x, tank.y);
    this.hull.rotation = tank.heading;
    this.turret.rotation = tank.aim;
    this.barrels.rotation = tank.aim;
  }

  mountBarrels(barrels) {
    this.mounted = barrels;
    for (const old of this.barrels.removeChildren()) old.destroy();
    const { normal } = this.textures.cannon;
    for (const { turn, side } of barrels) {
      const sprite = this.barrels.addChild(new Sprite({ texture: normal, anchor: normal.defaultAnchor, scale: TANK_PIXEL, rotation: turn }));
      sprite.position.set(-Math.sin(turn) * side, Math.cos(turn) * side);
    }
  }

  drawGauges(game) {
    const { gauges, theme } = this;
    const { tank, mode } = game;
    gauges.clear();

    gauges.circle(tank.x, tank.y, game.stat('range')).stroke({ color: theme.tankAccent, width: 1.5, alpha: 0.35 });

    for (const enemy of game.enemies) {
      if (enemy.hp < enemy.maxHp) this.bar(enemy, enemy.radius + 8, enemy.radius * 2, enemy.hp / enemy.maxHp);
    }
    if (mode.mortal) this.bar(tank, 26, 40, tank.hp / game.stat('armor'));

    if (mode.tapCooldown) {
      const ready = 1 - tank.tapCooldown / mode.tapCooldown;
      if (ready < 1) gauges.poly(arcPoints(tank, 24, ready), false).stroke({ color: theme.blast, width: 3, alpha: 0.5 });
      else gauges.circle(tank.x, tank.y, 24).stroke({ color: theme.blast, width: 3 });
    }
  }

  bar({ x, y }, offset, width, ratio) {
    const left = x - width / 2;
    this.gauges.rect(left, y + offset, width, 4).fill(this.theme.track);
    this.gauges.rect(left, y + offset, width * Math.max(0, ratio), 4).fill(this.theme.life);
  }

  clear() {
    this.ground.clear();
    this.effects.clear();
  }
}
