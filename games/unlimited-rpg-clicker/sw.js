/**
 * Offline play. Everything the game needs is kept in one go, and served from there: old and new modules never mix.
 * The two constants are written by `npm run precache`, to run after any change (the tests check it).
 */
const VERSION = 'caf81bc34b9a';
const FILES = [
  './',
  'style.css',
  'manifest.json',
  'pixi.min.mjs',
  '../../assets/fonts/BricolageGrotesque-700-latin.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/icon.svg',
  'src/content/behaviors.js',
  'src/content/enemies.js',
  'src/content/gadgets.js',
  'src/content/gear/affixes.js',
  'src/content/gear/bases.js',
  'src/content/gear/rarities.js',
  'src/content/maps.js',
  'src/content/modes/bossRush.js',
  'src/content/modes/chainReaction.js',
  'src/content/modes/index.js',
  'src/content/modes/survivor.js',
  'src/content/projectiles.js',
  'src/content/upgrades.js',
  'src/content/weapons/barrels.js',
  'src/content/weapons/defences.js',
  'src/content/weapons/helpers.js',
  'src/content/weapons/index.js',
  'src/content/weapons/kills.js',
  'src/content/weapons/machines.js',
  'src/content/weapons/shells.js',
  'src/content/weapons/taps.js',
  'src/core/arsenal.js',
  'src/core/balance.js',
  'src/core/game.js',
  'src/core/inventory.js',
  'src/core/items.js',
  'src/core/math.js',
  'src/core/navigation.js',
  'src/core/systems/enemies.js',
  'src/core/systems/gadgets.js',
  'src/core/systems/projectiles.js',
  'src/core/systems/spawning.js',
  'src/core/systems/tank.js',
  'src/core/world.js',
  'src/demo/bot.js',
  'src/demo/demo.js',
  'src/demo/effects.js',
  'src/demo/ground.js',
  'src/demo/surface.js',
  'src/i18n/en.js',
  'src/i18n/fr.js',
  'src/i18n/index.js',
  'src/i18n/weapons.en.js',
  'src/i18n/weapons.fr.js',
  'src/input.js',
  'src/main.js',
  'src/pwa.js',
  'src/storage.js',
  'src/ui/arsenal.js',
  'src/ui/dom.js',
  'src/ui/format.js',
  'src/ui/gear.js',
  'src/ui/hud.js',
  'src/ui/language.js',
  'src/ui/menu.js',
  'src/ui/news.js',
  'src/ui/saves.js',
  'src/ui/stageBar.js',
  'src/view/camera.js',
  'src/view/debris.js',
  'src/view/effects.js',
  'src/view/ground.js',
  'src/view/icons.js',
  'src/view/renderer.js',
  'src/view/spriteLayer.js',
  'src/view/sprites.js',
  'src/view/tally.js',
  'src/view/terrain.js',
  'src/view/textures.js',
  'src/view/theme.js',
];

const PREFIX = 'unlimited-rpg-clicker:'; // the other projects of the site share the same storage
const CACHE = PREFIX + VERSION;

const fill = async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })));
};

const removeOldCaches = async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
};

const answer = async (request) => {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
  return kept ?? fetch(request);
};

addEventListener('install', (event) => event.waitUntil(fill()));
addEventListener('activate', (event) => event.waitUntil(removeOldCaches()));
addEventListener('fetch', (event) => {
  if (event.request.method === 'GET') event.respondWith(answer(event.request));
});

/** Sent by src/pwa.js when the player accepts the new version. Without it, it starts once the game is closed. */
addEventListener('message', ({ data }) => data === 'update' && skipWaiting());
