# Unlimited RPG Clicker

Tap the mines, upgrade your tank, beat the bosses. No build step: PixiJS and ES modules.
[Play](https://dorianbayart.github.io/sandbox/games/unlimited-rpg-clicker)

| Mode | What a tap does |
|---|---|
| **Boss Rush** | Hurts the enemy under it, 10% critical hits. Destroys the shots of the bosses and gunners, which fire back |
| **Chain Reaction** | Same, but dead mines blow up their neighbours: long chains pay more |
| **Survivor** | Shock wave around the tank, which you drive. It also destroys the shots |

All modes: a timed boss every 5 stages, a restart bonus from stage 20, saves, offline earnings (10% of the income
for one hour at most, both improved by gear).

A destroyed tank or a boss that gets away is a defeat: it costs 10 stages, and in Survivor it ends the run (worn gear,
cores and records stay). The tank repairs slowly, and nothing heals it before a boss.

Novelties come one at a time. Walls from stage 11, other ones every ten stages: they stop the shots of both sides, and
everyone goes round them. In between, new enemies: clusters that split into three (stage 16), slow and tough brutes (26),
and gunners that keep their distance (36, not in Chain Reaction).

A restart multiplies the damage for good, by more the further the run went: the button says by how much.

In English and French: the menu has the setting, and the language of the browser is the default.

## Special weapons

After each boss, one weapon to choose out of three drawn at random. They all add up, and the same one twice gets a
higher rank. A restart takes them away, and so does the end of a run in Survivor: the next run is built with other ones.
A defeat elsewhere takes nothing, but a boss beaten twice gives one choice only.

38 of them: more barrels, shells that pierce, bounce, freeze or burn, drones, saws, missiles, black holes, taps that
spread... Each mode only offers the ones that are of some use there. The game waits for the choice; closing the dialog
leaves it for later, on a button.

## Gear

Enemies drop items, bosses always do. Three slots for any item, whatever its family, so something always stays out.
The bag holds six more and throws away the worst one when it overflows. A restart keeps what is worn, not the bag.

Epic items start at stage 10, legendary ones at stage 20. Items are generated without end: family x level (the stage) x rarity x random affixes. Cannon, tap, armor, gold,
critical and boss bonuses grow with the level forever; fire rate, range, blast radius and critical chance approach a
maximum. Legendary items also bring a special weapon, which adds up with the chosen ones and stays after a restart.

## Installed app

The game is a PWA: it installs from the menu, opens full screen and works offline. Its service worker only looks after its
own folder and its own cache, so the other projects of the repository are not concerned. A new version downloads in the
background, and the menu offers it. On an iPhone the installed game has its own storage: "My games", in the menu, moves
the games there or to another device, as a text to copy and paste.

"My games" also erases a mode, or all of them, after a confirmation. The language stays.

`sw.js` lists the files to keep and carries a version, both written by `npm run precache`: run it before each commit that
changes the game, or the players keep the old one. `npm test` fails when it was forgotten.

## Controls

| | Touch | Mouse | Keyboard |
|---|---|---|---|
| Tap | Tap | Click | Space (Survivor) |
| Drive (Survivor) | Drag anywhere: a joystick appears under the thumb. A second finger can tap | The tank follows the pointer | Arrows or WASD (ZQSD on AZERTY) |

## Code

```
src/
  core/      rules and state, without DOM nor PixiJS (systems/: spawning, tank, projectiles, gadgets, enemies). The ways around the walls are in navigation.js
  content/   what the game is made of: modes, enemies, behaviors, special weapons, projectiles, gadgets, maps, upgrades
  view/      PixiJS: reads the state, never changes it. Sprites are text in sprites.js, the ground is in terrain.js
  ui/        HTML: menu, HUD, gear, special weapons, saves
  demo/      the modes played by a bot in the menu, on 2D canvases, with the rules of core/
  i18n/      every text of the game, one file per language
  input.js   pointers and keys -> taps and a direction
  pwa.js     installation and updates, with sw.js
  main.js    wires everything, the URL hash is the current screen
```

`core` tells the view about instants (damage, explosion...) through `emit(name, data)`; everything else is read each frame.

## Adding content

| To add | Edit |
|---|---|
| An enemy | `content/enemies.js`, then the `enemies` table of a mode: `{ type, weight, from: <stage> }` |
| A way to move, attack or die | `content/behaviors.js`: `behavior` runs each step, `onDeath` once. `route()` finds the way, `hasLineOfFire()` tells whether a wall is in between |
| A projectile | `content/projectiles.js`: `onHit(game, shot, target)` decides of the effect, `game.enemiesWithin()` helps for an area, `hostile` for the enemies' ones |
| A special weapon | `content/weapons/`: the fields and hooks are described in its `index.js`. What it leaves on the field is in `content/gadgets.js`, its icon in `view/icons.js`. `npm run weapons` measures what it is worth |
| A map | `content/maps.js`: they follow one another every ten stages. `walls` are placed by share of the field, `size` larger than the screen makes the camera scroll. `npm test` checks that every enemy finds its way |
| A mode | `content/modes/`: data plus `onTap`, and optionally `onKill` and `reward`. Its demo for the menu is a script in `demo/bot.js` |
| A family of items, an affix | `content/gear/`: items drop with it at once, saves included |
| A text, a language | `i18n/`: one file per language, all with the same keys. Everything above needs its name there, and `npm test` says what is missing |
| A sprite | `view/sprites.js`, colours in `style.css` (`--game-*`) |

Not there yet: explosions and taps go through the walls.

## Tools

```sh
npm test                  # node --test, nothing to install
npm run balance           # a bot plays every mode for an hour and prints the stages reached
npm run balance -- 20 6   # 20 minutes, 6 taps per second
npm run weapons           # what each special weapon brings, against a boss and against a crowd
npm run icon              # all the icons, from the boss sprite
npm run precache          # sw.js: to run before a commit
```

Balancing lives in `core/balance.js` and `content/upgrades.js`.

PixiJS 8.8.0 is under the MIT license.
