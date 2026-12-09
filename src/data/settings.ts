/**
 * Persisted player settings (graphics, audio, control preferences).
 *
 * Pure, DOM-free module: validation/normalization runs on plain objects so it
 * can be unit-tested without a browser. Storage is guarded for SSR/headless
 * hosts and fails silently on quota / private-mode errors.
 */

export type QualityPreset = 'standard' | 'high' | 'ultra';

export type TouchHandedness = 'left' | 'right';

export interface GameSettings {
  quality: QualityPreset;
  filmFilter: boolean;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  subtitles: boolean;
  mouseSensitivity: number; // 0.2..2
  touchSensitivity: number; // 0.2..2
  headBob: boolean;
  touchHandedness: TouchHandedness;
}

export const SETTINGS_KEY = 'lab7201_settings_v1';

/** Default touch handedness used when the stored preference is missing or illegal. */
export const DEFAULT_TOUCH_HANDEDNESS: TouchHandedness = 'right';

const QUALITY_PRESETS: readonly QualityPreset[] = ['standard', 'high', 'ultra'];

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function defaultSettings(): GameSettings {
  return {
    quality: 'standard',
    filmFilter: true,
    bgmVolume: 0.8,
    sfxVolume: 0.8,
    subtitles: true,
    mouseSensitivity: 1,
    touchSensitivity: 1,
    headBob: true,
    touchHandedness: DEFAULT_TOUCH_HANDEDNESS,
  };
}

/**
 * Validate an unknown parsed settings object: per-field coercion, defaults
 * for missing/invalid values, numeric clamp, and unknown keys are dropped.
 */
export function normalizeSettings(raw: unknown): GameSettings {
  const source: Record<string, unknown> =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const fallback = defaultSettings();

  const quality = QUALITY_PRESETS.includes(source.quality as QualityPreset)
    ? (source.quality as QualityPreset)
    : fallback.quality;

  const bgmVolume = clamp(finiteNumber(source.bgmVolume, fallback.bgmVolume), 0, 1);
  const sfxVolume = clamp(finiteNumber(source.sfxVolume, fallback.sfxVolume), 0, 1);
  const mouseSensitivity = clamp(finiteNumber(source.mouseSensitivity, fallback.mouseSensitivity), 0.2, 2);
  const touchSensitivity = clamp(finiteNumber(source.touchSensitivity, fallback.touchSensitivity), 0.2, 2);

  const touchHandedness: TouchHandedness =
    source.touchHandedness === 'left' || source.touchHandedness === 'right'
      ? source.touchHandedness
      : DEFAULT_TOUCH_HANDEDNESS;

  return {
    quality,
    filmFilter: asBoolean(source.filmFilter, fallback.filmFilter),
    bgmVolume,
    sfxVolume,
    subtitles: asBoolean(source.subtitles, fallback.subtitles),
    mouseSensitivity,
    touchSensitivity,
    headBob: asBoolean(source.headBob, fallback.headBob),
    touchHandedness,
  };
}

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function persistSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
