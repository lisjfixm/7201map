/**
 * Pure progress-number helpers shared by the save/progress and puzzle drawers.
 *
 * DOM-free and allocation-light: the same math backs the on-screen ratio bar,
 * the `done/total` caption and any future progress summary, so an empty or
 * malformed denominator degrades to 0% instead of producing NaN.
 */

export interface ProgressRow {
  label: string;
  done: number;
  total: number;
  percent: number;
}

/**
 * Round a completed/total pair to a 0–100 integer percentage.
 * Non-finite or non-positive totals return 0; the completed count is clamped
 * into [0, total] so an over-counted state never renders >100%.
 */
export function computeProgressPercent(done: number, total: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return 0;
  const clampedDone = Math.max(0, Math.min(done, total));
  return Math.round((clampedDone / total) * 100);
}

/** Build a normalized progress row with a precomputed percentage. */
export function buildProgressRow(label: string, done: number, total: number): ProgressRow {
  const safeDone = Number.isFinite(done) ? Math.max(0, Math.floor(done)) : 0;
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  return {
    label,
    done: safeDone,
    total: safeTotal,
    percent: computeProgressPercent(safeDone, safeTotal),
  };
}
