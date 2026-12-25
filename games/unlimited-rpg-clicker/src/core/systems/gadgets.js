/** The special weapons that act on their own, and what they have put on the field. */
export const updateGadgets = (game, dt) => {
  game.trigger('onUpdate', dt);
  for (const gadget of [...game.gadgets]) {
    gadget.age += dt;
    gadget.life -= dt;
    gadget.type.update?.(game, gadget, dt);
    if (gadget.life <= 0) gadget.type.onEnd?.(game, gadget);
  }
  game.gadgets = game.gadgets.filter(({ life }) => life > 0);
};
