/** Doubles every 25 levels, so that an old upgrade stays worth buying. */
const milestone = (level) => 2 ** Math.floor(level / 25);

const round = (value) => value.toFixed(0);

/**
 * value(level): the stat. cost * growth ** level: the price. `max` caps the level.
 * `format` is only for stats that must not be shown as a compact number.
 */
export const UPGRADES = {
  damage: { label: 'Cannon', cost: 15, growth: 1.15, value: (l) => 10 * (l + 1) * milestone(l), boostedByCores: true },
  click: { label: 'Tap', cost: 10, growth: 1.15, value: (l) => 4 * (l + 1) * milestone(l), boostedByCores: true },
  speed: { label: 'Fire rate', cost: 60, growth: 1.6, value: (l) => 2.5 * 1.08 ** l, max: 20, format: (v) => `${v.toFixed(2)}/s` },
  range: { label: 'Range', cost: 40, growth: 1.5, value: (l) => 110 + 12 * l, max: 15, format: round },
  blast: { label: 'Blast radius', cost: 40, growth: 1.5, value: (l) => 70 + 6 * l, max: 15, format: round },
  armor: { label: 'Armor', cost: 30, growth: 1.3, value: (l) => 100 * 1.2 ** l },
};
