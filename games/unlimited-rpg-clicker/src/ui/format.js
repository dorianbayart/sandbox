const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 });

export const formatNumber = (value) => {
  if (value < 1000) return String(Math.floor(value));
  return value < 1e15 ? compact.format(value) : value.toExponential(2).replace('+', '');
};
