/** onHit(game, shot, enemy) decides what the impact does: damage, explosion, slow... */
export const PROJECTILES = {
  shell: {
    sprite: 'shell',
    pixel: 2,
    speed: 700,
    radius: 4,
    life: 1,
    onHit: (game, shot, enemy) => game.damage(enemy, shot.damage),
  },
};
