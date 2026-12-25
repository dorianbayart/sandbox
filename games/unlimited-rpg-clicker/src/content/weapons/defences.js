import { nearest } from '../../core/math.js';
import { isAutomatic, repeated } from './helpers.js';

const REACH = 170;
const REACTION = { radius: 110, pause: 1 };

/** What protects the tank, where it can be destroyed. */
export const DEFENCES = {
  interceptor: {
    max: 3,
    fits: (mode) => mode.mortal && isAutomatic(mode), // where the bosses shoot
    at: (rank) => ({ interval: 3 / rank }),
    onUpdate: repeated((game, { state }) => {
      const { x, y } = game.tank;
      const shot = nearest(game.shotsWithin(game.tank, REACH), game.tank);
      if (!shot) {
        state.wait = 0; // ready for the next one
        return;
      }
      game.emit('bolt', { from: { x, y }, to: { x: shot.x, y: shot.y } });
      game.destroyShot(shot);
    }),
  },

  reactive: {
    max: 4,
    fits: (mode) => mode.mortal,
    at: (rank) => ({ share: rank }),
    onTankHit(game, { share, state }) {
      if (game.time < (state.readyAt ?? 0)) return;
      state.readyAt = game.time + REACTION.pause;
      const { x, y } = game.tank;
      game.schedule(0, () => game.blast({ x, y }, REACTION.radius, game.firepower * share));
    },
  },
};
