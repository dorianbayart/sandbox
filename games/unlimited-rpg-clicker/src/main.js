import { MODES } from './content/modes/index.js';
import { WEAPONS } from './content/weapons/index.js';
import { Game } from './core/game.js';
import { itemName, preferredLanguage, setLanguage, t } from './i18n/index.js';
import { Input } from './input.js';
import { needsManualInstall, watchInstall, watchUpdates } from './pwa.js';
import { loadLanguage, loadSave, writeLanguage, writeSave } from './storage.js';
import { ArsenalPanel } from './ui/arsenal.js';
import { wireDialog } from './ui/dom.js';
import { GearPanel } from './ui/gear.js';
import { Hud } from './ui/hud.js';
import { renderLanguagePicker, translatePage } from './ui/language.js';
import { Menu } from './ui/menu.js';
import { newsOf } from './ui/news.js';
import { SavesPanel } from './ui/saves.js';
import { Renderer } from './view/renderer.js';
import { onThemeChange, readTheme } from './view/theme.js';

const SAVE_EVERY_MS = 2000;
const MAX_FRAME = 0.1; // a longer frame is a pause, not playing time
const AWAY_MIN_SECONDS = 60; // shorter, it is paid without a message

const arena = document.querySelector('#arena');
const languagePicker = document.querySelector('#language');

setLanguage(loadLanguage() ?? preferredLanguage(navigator.languages));
translatePage(); // before the await below: the page is already visible

const menu = new Menu(document.querySelector('#modes'));
let session = null; // { modeId, game } while a mode is open

const renderer = await Renderer.create(arena, readTheme());
const input = new Input(arena, renderer.camera, (point, reach) => session?.game.tap(point, reach));
const arsenal = new ArsenalPanel(document.body, { getGame: () => session?.game, getTheme: () => renderer.theme, onTake: () => save() });
const gear = new GearPanel(document.body, { getGame: () => session.game, getTheme: () => renderer.theme, onSwap: () => arsenal.refreshButton() });
const hud = new Hud(document.body, {
  onBuy: (id) => session.game.buy(id),
  onNewRun: () => session.game.newRun(),
  onRestart: () => {
    if (session.game.restart()) hud.notify(t.restart.done);
    gear.reset();
    arsenal.reset();
    save();
  },
});

const MESSAGES = {
  stage: ({ stage, boss, isRecord }) => (boss ? t.hud.bossArrives : isRecord && newsOf(session.game.mode, stage)),
  loot: ({ item }) => item.power && t.hud.legendary(itemName(item), t.weapons[item.power].text(WEAPONS[item.power].at(1))),
};

const onGameEvent = (event, data) => {
  renderer.handle(event, data);
  if (event === 'defeat') hud.showDefeat(data);
  if (event === 'gameOver') {
    hud.showGameOver(data);
    gear.reset(); // the bag is lost
    arsenal.reset(); // and so are the special weapons
    save();
  }
  if (event === 'stage') arsenal.announce();
  if (event === 'loot') gear.onLoot(data.item);
  const message = MESSAGES[event]?.(data);
  if (message) hud.notify(message);
};

/** The date of the save starts the offline earnings: never save again while hidden. */
const save = () => session && writeSave(session.modeId, session.game.progress);

const draw = (dt) => {
  renderer.draw(session.game, dt);
  hud.render(session.game, dt);
};

const payOffline = (savedAt) => {
  const { game } = session;
  const away = (Date.now() - savedAt) / 1000;
  const gold = game.grantOffline(away);
  if (away < AWAY_MIN_SECONDS || gold < 1) return;
  draw(0); // the dialog stops the game: show the new gold behind it
  hud.showAway({ gold, away, paid: Math.min(away, game.offlineMaxSeconds), rate: game.offlineRate });
};

const openMode = (modeId) => {
  document.body.dataset.screen = 'game'; // first: the arena needs its size
  const saved = loadSave(modeId);
  const game = new Game({ modeId, viewport: renderer.resize(), progress: saved?.progress, emit: onGameEvent });
  session = { modeId, game };
  renderer.clear();
  input.reset(game.mode.control === 'manual');
  hud.setMode(modeId, game.mode);
  gear.reset();
  arsenal.reset();
  if (saved) payOffline(saved.savedAt);
};

const openMenu = () => {
  if (session) {
    gear.reset();
    arsenal.reset();
  }
  hud.closeDialogs();
  session = null;
  document.body.dataset.screen = 'menu';
  menu.render(renderer.theme);
  renderLanguagePicker(languagePicker, pickLanguage);
};

/** Only from the menu: the texts of a mode are set when it opens. */
const pickLanguage = (id) => {
  setLanguage(id);
  writeLanguage(id);
  translatePage();
  openMenu();
  languagePicker.querySelector('[aria-pressed="true"]').focus();
};

/** The hash is the current screen, so that the back button of a phone returns to the menu. */
const route = () => {
  save();
  const modeId = location.hash.slice(1);
  if (Object.hasOwn(MODES, modeId)) openMode(modeId);
  else openMenu();
};

renderer.onFrame((elapsed) => {
  const dt = Math.min(elapsed, MAX_FRAME);
  if (!session) {
    menu.update(dt);
    return;
  }
  if (hud.isAsking || gear.isOpen) return;
  arsenal.update(dt);
  if (arsenal.isOpen) return;
  const { game } = session;
  game.input = input.direction(game.tank);
  game.update(dt);
  draw(dt);
});

new ResizeObserver(() => session?.game.resize(renderer.resize())).observe(arena);

onThemeChange(() => {
  renderer.setTheme(readTheme());
  if (session) {
    gear.refreshButton();
    arsenal.refreshButton();
  } else openMenu();
});

// --- The installed app: src/pwa.js ---

new SavesPanel(document.body, { modeIds: Object.keys(MODES), onImport: openMenu });

const installButton = document.querySelector('#install-button');
const installDialog = document.querySelector('#install-dialog');
const updateButton = document.querySelector('#update-button');
wireDialog(installDialog);

const offerInstall = (install) => {
  installButton.hidden = false;
  installButton.onclick = install;
};
if (needsManualInstall()) offerInstall(() => installDialog.showModal());
watchInstall({
  onInstallable: offerInstall,
  onInstalled: () => {
    installButton.hidden = true;
  },
});
watchUpdates((apply) => {
  updateButton.hidden = false;
  updateButton.onclick = apply;
});

// --- Time away ---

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
