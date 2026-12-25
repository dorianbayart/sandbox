import { Game } from '../core/game.js';
import { pixelOf } from '../view/sprites.js';
import { patrol, SCRIPTS } from './bot.js';
import { Effects } from './effects.js';
import { Ground } from './ground.js';

const FACTORS = { range: 0.85 }; // a card is small: the tank has to come closer than in the game
const WARM_UP = { steps: 90, dt: 1 / 30 };

/** A mode played by a bot that never loses, with the real rules of the game. Saves nothing. */
export class Demo {
  constructor(modeId, viewport) {
    this.script = SCRIPTS[modeId];
    this.effects = new Effects();
    this.ground = new Ground();
    this.time = 0;
    this.tapIn = 1;
    const { from, levels } = this.script;
    this.game = new Game({ modeId, viewport, factors: FACTORS, progress: { stage: from, levels }, emit: (name, data) => this.handle(name, data) });
    for (let i = 0; i < WARM_UP.steps; i++) this.update(WARM_UP.dt); // starts in the middle of the action
  }

  handle(event, data) {
    if (event === 'damage') this.effects.damage(data);
    if (event === 'explosion') this.effects.explosion(data);
    if (event === 'kill') {
      this.effects.kill(data);
      this.ground.marks.crater(data);
    }
    if (event === 'stage' && data.stage > this.script.to) this.game.progress.stage = this.script.from;
  }

  resize(viewport) {
    this.game.resize(viewport);
  }

  update(dt) {
    const { game } = this;
    this.time += dt;
    game.tank.hp = game.stat('armor');
    game.input = patrol(game, this.time);
    this.tap(dt);
    game.update(dt);
    if (game.isOver) game.newRun();
    this.ground.marks.update(game.tank, dt);
    this.effects.update(dt);
  }

  tap(dt) {
    this.tapIn -= dt;
    if (this.tapIn > 0) return;
    this.tapIn = this.script.tapEvery;
    const target = this.script.target(this.game);
    if (target) this.game.tap({ x: target.x, y: target.y });
  }

  draw(surface) {
    const { tank, enemies, projectiles, world } = this.game;
    surface.begin();
    this.ground.draw(surface, world);
    surface.circle('tankAccent', { x: tank.x, y: tank.y, radius: this.game.stat('range'), line: 1.5, alpha: 0.35 });
    for (const enemy of enemies) this.drawEnemy(surface, enemy);
    for (const { type, x, y, angle } of projectiles) surface.sprite(type.sprite, { x, y, angle, pixel: type.pixel });
    surface.sprite('tank', { x: tank.x, y: tank.y, angle: tank.heading });
    for (const { turn, side } of this.game.arsenal.barrels) {
      const angle = tank.aim + turn;
      surface.sprite('cannon', { x: tank.x - Math.sin(angle) * side, y: tank.y + Math.cos(angle) * side, angle });
    }
    surface.sprite('turret', { x: tank.x, y: tank.y, angle: tank.aim });
    this.effects.draw(surface);
  }

  drawEnemy(surface, enemy) {
    const { type, x, y, angle, radius, hp, maxHp, flash } = enemy;
    surface.sprite(type.sprite, { x, y, angle, pixel: pixelOf(enemy), flash: flash > 0 });
    if (hp >= maxHp) return;
    const bar = { x: x - radius, y: y + radius + 8, width: radius * 2, height: 4 };
    surface.rect('track', bar);
    surface.rect('life', { ...bar, width: bar.width * Math.max(0, hp / maxHp) });
  }
}
