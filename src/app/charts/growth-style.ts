/** Shared look for earnings growth and acceleration overlays on the charts. */

// Chosen to stay distinct from ECharts' default series palette (blue, green,
// yellow, red, light blue) used by the price and earnings lines.
export const GROWTH_COLORS = {
  yoyGrowth: '#00897b',
  ann3Growth: '#8e24aa',
  ann3Acceleration: '#616161',
  accelerating: '#2e7d32',
  decelerating: '#c62828',
};

/** Acceleration bars: green when growth is speeding up, red when it is slowing. */
export function accelerationBarColor(params: { value?: unknown }): string {
  return Number(params.value) >= 0 ? GROWTH_COLORS.accelerating : GROWTH_COLORS.decelerating;
}

/**
 * Legend entries for a chart's series. A series colored by a function (the
 * acceleration bars) would otherwise get an unrelated palette color in the
 * legend; its entry shows the "accelerating" green instead.
 */
export function legendItems(series: { name?: unknown, itemStyle?: { color?: unknown } }[]):
    { name: string, itemStyle?: { color: string } }[] {
  return series.map((s) => typeof s.itemStyle?.color === 'function'
    ? { name: String(s.name), itemStyle: { color: GROWTH_COLORS.accelerating } }
    : { name: String(s.name) });
}

export function formatPercent(value: unknown): string {
  return value == null || value === '-' ? 'n/a' : `${Number(value).toFixed(1)}%`;
}

/** Acceleration is a change in a growth rate, in percentage points. */
export function formatPoints(value: unknown): string {
  if (value == null || value === '-') {
    return 'n/a';
  }
  const v = Number(value);
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)} pts`;
}
