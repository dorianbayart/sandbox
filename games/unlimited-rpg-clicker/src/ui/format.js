import { t } from '../i18n/index.js';

const formatters = new Map();

/** Intl formatters are slow to build, and these are used on every frame. */
const intl = (options) => {
  const key = `${t.locale} ${JSON.stringify(options)}`;
  if (!formatters.has(key)) formatters.set(key, new Intl.NumberFormat(t.locale, options));
  return formatters.get(key);
};

const COMPACT = { notation: 'compact', maximumFractionDigits: 2 };
const ONE_DIGIT = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
const TWO_DIGITS = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

export const formatNumber = (value) => {
  if (value < 1000) return String(Math.floor(value));
  return value < 1e15 ? intl(COMPACT).format(value) : value.toExponential(2).replace('+', '');
};

export const formatDuration = (seconds) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return t.duration(Math.floor(minutes / 60), minutes % 60);
};

/** +4.5%, −120% */
export const formatBonus = (value) => {
  const percent = Math.abs(value * 100);
  return `${value < 0 ? '−' : '+'}${t.percent(percent < 10 ? intl(ONE_DIGIT).format(percent) : formatNumber(percent))}`;
};

/** 2, 1.5, 28 */
export const formatFactor = (value) => (value < 10 ? intl({ maximumFractionDigits: 1 }).format(value) : formatNumber(value));

/** How to show a stat: the `format` of content/upgrades.js. */
export const STAT_FORMATS = {
  compact: formatNumber,
  round: (value) => value.toFixed(0),
  perSecond: (value) => `${intl(TWO_DIGITS).format(value)}/s`,
};
