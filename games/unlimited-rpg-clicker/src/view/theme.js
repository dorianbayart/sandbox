const NAMES = ['line', 'tank', 'tankAccent', 'mine', 'mineAccent', 'cluster', 'brute', 'gunner', 'boss', 'bossAccent', 'obstacle', 'joint', 'text', 'crit', 'blast', 'life', 'track', 'field', 'tuft', 'tread', 'item', 'common', 'rare', 'epic', 'legendary'];

const cssName = (name) => `--game-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** The colours live in style.css (--game-*), with their dark values. */
export const readTheme = () => {
  const style = getComputedStyle(document.documentElement);
  const theme = Object.fromEntries(NAMES.map((name) => [name, style.getPropertyValue(cssName(name)).trim()]));
  return { ...theme, rarity: theme.common }; // default accent of the items
};

export const onThemeChange = (listener) =>
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', listener);
