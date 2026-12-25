import { BARRELS } from './barrels.js';
import { DEFENCES } from './defences.js';
import { KILLS } from './kills.js';
import { MACHINES } from './machines.js';
import { SHELLS } from './shells.js';
import { TAPS } from './taps.js';

/**
 * The special weapons: one is chosen after each boss, and a legendary item brings one. They all add up.
 * To add one: an entry in a file of this folder, its texts in src/i18n and its icon in src/view/icons.js.
 *
 * max: the highest rank that can be chosen. The gear can add a few more.
 * at(rank): the numbers of a rank, used by the hooks below and by the texts. Some are read by the core:
 *   front, rear, sides: barrels added to the tank. shellBonus: more damage for what they fire.
 *   pierce, bounces: for all the shells.
 * weight: odds of being offered, 1 by default. fits(mode): where it is of any use, everywhere by default.
 *
 * Hooks, all optional. `weapon` is what at() returned, with `state`, an object of its own to remember things:
 * onUpdate(game, weapon, dt), onFire(game, weapon), onShellFly(game, weapon, shot, dt),
 * onShellHit(game, weapon, shot, enemy), onTapHit(game, weapon, enemy, amount), onKill(game, weapon, enemy),
 * onTankHit(game, weapon).
 *
 * `share` is a part of the shell or tap that set the weapon off or, for what acts on its own, of game.firepower.
 */
export const WEAPONS = { ...BARRELS, ...SHELLS, ...MACHINES, ...TAPS, ...KILLS, ...DEFENCES };
