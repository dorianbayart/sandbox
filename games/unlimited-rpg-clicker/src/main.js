import { POWERS } from './content/gear/powers.js';
import { MODES } from './content/modes/index.js';
import { Game } from './core/game.js';
import { itemName } from './core/items.js';
import { Input } from './input.js';
import { loadSave, writeSave } from './storage.js';
import { formatDuration, formatNumber } from './ui/format.js';
import { GearPanel } from './ui/gear.js';
import { Hud } from './ui/hud.js';
import { renderMenu } from './ui/menu.js';
import { Renderer } from './view/renderer.js';
import { onThemeChange, readTheme } from './view/theme.js';

const SAVE_EVERY_MS = 2000;
const MAX_FRAME = 0.1; // a longer frame is a pause, not playing time
const AWAY_MIN_SECONDS = 60; // shorter, it is paid without a message

const arena = document.querySelector('#arena');
const modeList = document.querySelector('#modes');

let session = null; // { modeId, game } while a mode is open

const renderer = await Renderer.create(arena, readTheme());
const input = new Input(arena, renderer.camera, (point, reach) => session?.game.tap(point, reach));
const gear = new GearPanel(document.body, { getGame: () => session.game, getTheme: () => renderer.theme });
const hud = new Hud(document.body, {
  onBuy: (id) => session.game.buy(id),
  onNewRun: () => session.game.newRun(),
  onRestart: () => {
    if (session.game.restart()) hud.notify('Back to stage 1, stronger.');
    gear.reset();
    save();
  },
});

const MESSAGES = {
  stage: ({ boss }) => boss && 'Boss!',
  loot: ({ item }) => item.power && `Legendary! ${itemName(item)}: ${POWERS[item.power].text.toLowerCase()}`,
};

const onGameEvent = (event, data) => {
  renderer.handle(event, data);
  if (event === 'defeat') hud.showDefeat(data);
  if (event === 'gameOver') {
    hud.showGameOver(data);
    gear.reset(); // the bag is lost
    save();
  }
  if (event === 'loot') gear.onLoot(data.item);
  const message = MESSAGES[event]?.(data);
  if (message) hud.notify(message);
};

/** The date of the save starts the offline earnings: never save again while hidden. */
const save = () => session && writeSave(session.modeId, session.game.progress);

const payOffline = (savedAt) => {
  const { game } = session;
  const away = (Date.now() - savedAt) / 1000;
  const gold = game.grantOffline(away);
  if (away < AWAY_MIN_SECONDS || gold < 1) return;
  const paid = formatDuration(Math.min(away, game.offlineMaxSeconds));
  hud.notify(`While you were away: +${formatNumber(gold)} gold (${paid} at ${Math.round(game.offlineRate * 100)}%)`);
};

const openMode = (modeId) => {
  document.body.dataset.screen = 'game'; // first: the arena needs its size
  const saved = loadSave(modeId);
  const game = new Game({ modeId, viewport: renderer.resize(), progress: saved?.progress, emit: onGameEvent });
  session = { modeId, game };
  renderer.clear();
  input.reset(game.mode.control === 'manual');
  hud.setMode(game.mode);
  gear.reset();
  if (saved) payOffline(saved.savedAt);
};

const openMenu = () => {
  if (session) gear.reset();
  session = null;
  document.body.dataset.screen = 'menu';
  renderMenu(modeList, readTheme());
};

/** The hash is the current screen, so that the back button of a phone returns to the menu. */
const route = () => {
  save();
  const modeId = location.hash.slice(1);
  if (Object.hasOwn(MODES, modeId)) openMode(modeId);
  else openMenu();
};

renderer.onFrame((elapsed) => {
  if (!session || hud.isAsking || gear.isOpen) return;
  const { game } = session;
  const dt = Math.min(elapsed, MAX_FRAME);
  game.input = input.direction(game.tank);
  game.update(dt);
  renderer.draw(game, dt);
  hud.render(game);
});

new ResizeObserver(() => session?.game.resize(renderer.resize())).observe(arena);

onThemeChange(() => {
  renderer.setTheme(readTheme());
  if (session) gear.refreshButton();
  else openMenu();
});

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    save();
  } else if (session && hiddenAt) {
    payOffline(hiddenAt);
  }
});
setInterval(() => document.hidden || save(), SAVE_EVERY_MS);
addEventListener('pagehide', () => document.hidden || save());
addEventListener('hashchange', route);
route();
