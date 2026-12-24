import { Graphics } from '../../pixi.min.mjs';
import { paintSprite, spritePivot, spriteSize, SPRITES } from './sprites.js';

const bake = (renderer, id, theme) => {
  const { width, height } = spriteSize(id);
  const graphics = new Graphics();
  graphics.rect(0, 0, width, height).fill({ color: 0, alpha: 0 }); // keeps the empty borders
  paintSprite(id, theme, (x, y, length, color) => graphics.rect(x, y, length, 1).fill(color));
  const pivot = spritePivot(id);
  const texture = renderer.generateTexture({
    target: graphics,
    textureSourceOptions: { scaleMode: 'nearest' },
    resolution: 1,
  });
  texture.defaultAnchor = { x: pivot.x / width, y: pivot.y / height };
  graphics.destroy();
  return texture;
};

/** { id: { normal, flash } }, flash being the silhouette shown when hit. */
export const createTextures = (renderer, theme) => {
  const flashTheme = Object.fromEntries(Object.keys(theme).map((name) => [name, theme.text]));
  return Object.fromEntries(
    Object.keys(SPRITES).map((id) => [
      id,
      { normal: bake(renderer, id, theme), flash: bake(renderer, id, flashTheme) },
    ]),
  );
};

export const destroyTextures = (textures) => {
  for (const { normal, flash } of Object.values(textures)) {
    normal.destroy(true);
    flash.destroy(true);
  }
};
