/**
 * Pure caption formatting for the settings slider readouts. The local
 * clamp / policy gates live in the settings data layer; these helpers only
 * render the already-persisted numeric values safely.
 */

import { defaultSettings, type GameSettings } from '../data/settings';

/** Render a 0–1 volume ratio as an integer 0–100 percent caption number. */
export function formatVolumePercent(volume: number): number {
  const v = typeof volume === 'number' && Number.isFinite(volume) ? volume : 0;
  return Math.round(Math.max(0, Math.min(1, v)) * 100);
}

/** Render a sensitivity scalar as a two-decimal caption, e.g. 1.25 -> "1.25". */
export function formatSensitivity(value: number): string {
  const v = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return v.toFixed(2);
}

/**
 * Return a fresh copy of the baseline settings shape for a "restore defaults"
 * action. The object is a shallow clone so mutating the result never leaks
 * back into the shared defaults; the data-layer normalizer still validates the
 * patch on the way out.
 */
export function resetToDefaults(): GameSettings {
  return { ...defaultSettings() };
}

