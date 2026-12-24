# Unlimited RPG Clicker

Tap the mines, upgrade your tank, beat the bosses. No build step: PixiJS and ES modules.
[Play](https://dorianbayart.github.io/sandbox/games/unlimited-rpg-clicker)

| Mode | What a tap does |
|---|---|
| **Boss Rush** | Hurts the enemy under it, 10% critical hits |
| **Chain Reaction** | Same, but dead mines blow up their neighbours: long chains pay more |
| **Survivor** | Shock wave around the tank, which you drive |

All modes: a timed boss every 5 stages, a restart bonus from stage 20, saves, offline earnings (50%, 8 hours at most).

## Controls

| | Touch | Mouse | Keyboard |
|---|---|---|---|
| Tap | Tap | Click | Space (Survivor) |
| Drive (Survivor) | Drag anywhere: a joystick appears under the thumb. A second finger can tap | The tank follows the pointer | Arrows or WASD (ZQSD on AZERTY) |

## Code

```
src/
  core/      rules and state, without DOM nor PixiJS (systems/: spawning, tank, projectiles, enemies)
  content/   what the game is made of: modes, enemies, behaviors, projectiles, maps, upgrades
  view/      PixiJS: reads the state, never changes it. Sprites are text in sprites.js
  ui/        HTML: menu, HUD
  input.js   pointers and keys -> taps and a direction
  main.js    wires everything, the URL hash is the current screen
```

`core` tells the view about instants (damage, explosion...) through `emit(name, data)`; everything else is read each frame.

## Adding content

| To add | Edit |
|---|---|
| An enemy | `content/enemies.js`, then the `enemies` table of a mode: `{ type, weight, from: <stage> }` |
| A way to move | `content/behaviors.js` |
| A projectile | `content/projectiles.js`: `onHit(game, shot, enemy)` decides of the effect, `game.enemiesWithin()` helps for an area |
| A map | `content/maps.js`: `size` larger than the screen makes the camera scroll, `obstacles` stop bodies and shells |
| A mode | `content/modes/`: data plus `onTap`, and optionally `onKill` and `reward` |
| A sprite | `view/sprites.js`, colours in `style.css` (`--game-*`) |

Not there yet: with obstacles, enemies and the automatic tank go straight and slide along the walls. They need a
pathfinding, and the tank a line of sight before it aims. A mode has one map and one projectile.

## Tools

```sh
npm test                  # node --test, nothing to install
npm run balance           # a bot plays every mode for an hour and prints the stages reached
npm run balance -- 20 6   # 20 minutes, 6 taps per second
node tools/icon.js        # icons/icon.svg from the boss sprite (the PNGs are exports of it)
```

Balancing lives in `core/balance.js` and `content/upgrades.js`.

PixiJS 8.8.0 is under the MIT license.
