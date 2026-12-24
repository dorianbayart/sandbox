const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 });

/** 45 min, 1h, 2h 30. */
export const formatDuration = (seconds) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
};

export const formatNumber = (value) => {
  if (value < 1000) return String(Math.floor(value));
  return value < 1e15 ? compact.format(value) : value.toExponential(2).replace('+', '');
};
