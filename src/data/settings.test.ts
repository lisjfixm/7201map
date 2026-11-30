import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SETTINGS_KEY,
  defaultSettings,
  loadSettings,
  normalizeSettings,
  persistSettings,
} from './settings.ts';

function stubStorage(store: Record<string, string>): void {
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => (key in store ? store[key] : null),
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
    },
  };
}

function restoreWindow(): void {
  delete (globalThis as unknown as Record<string, unknown>).window;
}

test('defaultSettings returns the baseline preferences', () => {
  const d = defaultSettings();
  assert.deepEqual(d, {
    quality: 'standard',
    filmFilter: true,
    bgmVolume: 0.8,
    sfxVolume: 0.8,
    subtitles: true,
    mouseSensitivity: 1,
    touchSensitivity: 1,
    headBob: true,
    touchHandedness: 'right',
  });
});

test('normalizeSettings fills missing fields from defaults and drops unknown keys', () => {
  const s = normalizeSettings({ bgmVolume: 0.3, unknownKey: 'x' });
  assert.equal(s.bgmVolume, 0.3);
  assert.equal(s.sfxVolume, 0.8);
  assert.equal(s.quality, 'standard');
  assert.equal(s.touchHandedness, 'right');
  assert.deepEqual(Object.keys(s).sort(), Object.keys(defaultSettings()).sort());
});

test('volumes and sensitivities are clamped to their valid ranges', () => {
  const s = normalizeSettings({
    bgmVolume: 5,
    sfxVolume: -2,
    mouseSensitivity: 5,
    touchSensitivity: 0.1,
  });
  assert.equal(s.bgmVolume, 1);
  assert.equal(s.sfxVolume, 0);
  assert.equal(s.mouseSensitivity, 2);
  assert.equal(s.touchSensitivity, 0.2);
});

test('non-object sources (null, number, string, array) degrade to defaults', () => {
  for (const raw of [null, undefined, 5, 'str', [1, 2]]) {
    assert.deepEqual(normalizeSettings(raw), defaultSettings(), `source ${JSON.stringify(raw)}`);
  }
});

test('non-finite numbers fall back to the default instead of being clamped', () => {
  const s = normalizeSettings({ bgmVolume: NaN, sfxVolume: Infinity, mouseSensitivity: NaN });
  assert.equal(s.bgmVolume, 0.8);
  assert.equal(s.sfxVolume, 0.8);
  assert.equal(s.mouseSensitivity, 1);
});

test('illegal handedness falls back to right; invalid quality falls back to standard', () => {
  const s = normalizeSettings({ touchHandedness: 'north', quality: 'ultra-plus' });
  assert.equal(s.touchHandedness, 'right');
  assert.equal(s.quality, 'standard');
});

test('loadSettings returns defaults on missing key or bad JSON', () => {
  stubStorage({});
  assert.deepEqual(loadSettings(), defaultSettings());

  stubStorage({ [SETTINGS_KEY]: '{ broken json' });
  assert.deepEqual(loadSettings(), defaultSettings());
  restoreWindow();
});

test('persistSettings then loadSettings round-trips a valid settings object', () => {
  stubStorage({});
  const settings = normalizeSettings({
    quality: 'ultra',
    filmFilter: false,
    bgmVolume: 0.4,
    sfxVolume: 0.6,
    subtitles: false,
    mouseSensitivity: 1.5,
    touchSensitivity: 0.8,
    headBob: false,
    touchHandedness: 'left',
  });
  persistSettings(settings);
  const restored = loadSettings();
  assert.deepEqual(restored, settings);
  restoreWindow();
});
