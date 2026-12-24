const NAMES = ['line', 'tank', 'tankAccent', 'mine', 'mineAccent', 'boss', 'bossAccent', 'obstacle', 'text', 'crit', 'blast', 'life', 'track'];

const cssName = (name) => `--game-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** The colours live in style.css (--game-*), with their dark values. */
export const readTheme = () => {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(NAMES.map((name) => [name, style.getPropertyValue(cssName(name)).trim()]));
};

export const onThemeChange = (listener) =>
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', listener);
