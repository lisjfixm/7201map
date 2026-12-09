/**
 * Pure formatting helpers for the PBR roughness / metalness gauges in the
 * material specimen drawer. Values are expressed as 0–1 ratios; the helpers
 * guard against non-finite / out-of-range input so the meter bar and caption
 * never leak NaN or a percentage outside 0–100.
 */

/** Clamp a ratio to the inclusive 0–1 range; non-finite input degrades to 0. */
export function clamp01(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/** Format a 0–1 PBR ratio as a two-decimal caption, e.g. 0.62 -> "0.62". */
export function formatMaterialStat(value: number): string {
  return clamp01(value).toFixed(2);
}

/** Convert a 0–1 PBR ratio to an integer percentage clipped to 0–100. */
export function materialStatPercent(value: number): number {
  return Math.round(clamp01(value) * 100);
}
