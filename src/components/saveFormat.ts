/**
 * Pure display formatting for save-slot timestamps.
 *
 * DOM-free and headless-testable: only plain Date math and string padding back
 * the caption shown in the save/progress drawer, so a missing or corrupt slot
 * timestamp degrades to an em dash instead of rendering `NaN/NaN`.
 */

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Format an epoch-millis timestamp as `YYYY/MM/DD HH:mm`.
 *
 * Non-finite inputs (missing slot, `NaN`, `Infinity`) and dates the Date
 * normalizer cannot resolve (e.g. an out-of-range millis value) return the
 * em-dash placeholder instead of rendering `NaN/NaN`.
 */
export function formatSaveTimestamp(ts: number): string {
  if (!Number.isFinite(ts)) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '—';
  const date = `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return `${date} ${time}`;
}
