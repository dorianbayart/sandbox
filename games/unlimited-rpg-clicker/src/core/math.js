export const TAU = Math.PI * 2;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

/** What to add to `angle` to face `target` by the shortest way. */
export const angleGap = (angle, target) => Math.atan2(Math.sin(target - angle), Math.cos(target - angle));

/** Turns `angle` towards `target`, `maxStep` at most. */
export const turnTowards = (angle, target, maxStep) => angle + clamp(angleGap(angle, target), -maxStep, maxStep);

export const nearest = (items, point) => {
  let best = null;
  let bestDistance = Infinity;
  for (const item of items) {
    const d = distance(item, point);
    if (d < bestDistance) [best, bestDistance] = [item, d];
  }
  return best;
};

export const moveTowards = (body, target, maxStep) => {
  const step = Math.min(maxStep, distance(body, target));
  const angle = angleTo(body, target);
  body.x += Math.cos(angle) * step;
  body.y += Math.sin(angle) * step;
};

/** Picks one entry of `[{ weight }]`. */
export const pickWeighted = (entries, rng) => {
  let roll = rng() * entries.reduce((sum, entry) => sum + entry.weight, 0);
  return entries.find((entry) => (roll -= entry.weight) < 0) ?? entries.at(-1);
};

/** Small seeded generator (mulberry32): reproducible runs for tests and tools. */
export const seededRng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
