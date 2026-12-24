import { Container, Sprite } from '../../pixi.min.mjs';

/** Keeps one sprite per entity, for a list whose entities come and go. */
export class SpriteLayer extends Container {
  constructor() {
    super();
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
        sprite.scale.set(entity.type.pixel);
        this.sprites.set(entity, sprite);
      }
      sprite.texture = entity.flash > 0 ? flash : normal;
      sprite.position.set(entity.x, entity.y);
      sprite.rotation = entity.angle ?? 0;
    }
  }
}
