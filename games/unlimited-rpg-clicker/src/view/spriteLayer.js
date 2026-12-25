import { Container, Sprite } from '../../pixi.min.mjs';
import { pixelOf } from './sprites.js';

/** Keeps one sprite per entity, for a list whose entities come and go. `tintOf(entity)` colours it, white changing nothing. */
export class SpriteLayer extends Container {
  constructor({ tintOf = () => 0xffffff } = {}) {
    super();
    this.tintOf = tintOf;
    this.sprites = new Map();
  }

  sync(entities, textures) {
    const alive = new Set(entities);
    for (const [entity, sprite] of this.sprites) {
      if (alive.has(entity)) continue;
      sprite.destroy();
      this.sprites.delete(entity);
    }
    for (const entity of entities) {
      let sprite = this.sprites.get(entity);
      const { normal, flash } = textures[entity.type.sprite];
      if (!sprite) {
        sprite = this.addChild(new Sprite(normal));
        this.sprites.set(entity, sprite);
      }
      sprite.texture = entity.flash > 0 ? flash : normal;
      sprite.scale.set(pixelOf(entity));
      sprite.position.set(entity.x, entity.y);
      sprite.rotation = (entity.angle ?? 0) + (entity.type.spin ?? 0) * (entity.age ?? entity.life);
      sprite.tint = this.tintOf(entity);
    }
  }
}
