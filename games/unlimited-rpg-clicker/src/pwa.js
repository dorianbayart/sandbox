/**
 * The installed app and offline play: see sw.js. Nothing here is needed to play, so every failure is silent.
 */
const DEV_HOSTS = ['localhost', '127.0.0.1']; // the cache would hide the changes being made

/** Calls onInstallable(install) when the browser can install the game, and onInstalled() once it is done. */
export const watchInstall = ({ onInstallable, onInstalled }) => {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // the menu has its own button
    onInstallable(() => event.prompt());
  });
  addEventListener('appinstalled', onInstalled);
};

/** Safari on iOS never offers anything: the player has to use its share menu. */
export const needsManualInstall = () => navigator.standalone === false;

/** Keeps the game for offline play, and calls onUpdate(apply) when a newer version is ready. */
export const watchUpdates = async (onUpdate) => {
  if (DEV_HOSTS.includes(location.hostname)) return;
  try {
    const { serviceWorker } = navigator; // refused in a sandboxed frame
    const registration = await serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const announce = () => {
      if (!registration.waiting || !serviceWorker.controller) return; // nothing new, or the first visit
      onUpdate(() => {
        serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        registration.waiting.postMessage('update');
      });
    };
    announce();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', announce));
    // An installed app can stay open for days.
    document.addEventListener('visibilitychange', () => document.hidden || registration.update().catch(() => {}));
    if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.(); // the saves are worth keeping
  } catch {
    // The game is played online.
  }
};
