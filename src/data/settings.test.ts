import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_TOUCH_HANDEDNESS,
  SETTINGS_KEY,
  defaultSettings,
  loadSettings,
  normalizeSettings,
  persistSettings,
  type GameSettings,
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

test('string-coerced booleans are rejected and fall back to the default rather than truthy-coerced', () => {
  const defaults = defaultSettings();
  for (const bad of ['true', 'false', '1', '0', 1, 0, [], {}, null, undefined]) {
    const s = normalizeSettings({
      filmFilter: bad,
      subtitles: bad,
      headBob: bad,
    });
    assert.equal(s.filmFilter, defaults.filmFilter, `filmFilter ${JSON.stringify(bad)}`);
    assert.equal(s.subtitles, defaults.subtitles, `subtitles ${JSON.stringify(bad)}`);
    assert.equal(s.headBob, defaults.headBob, `headBob ${JSON.stringify(bad)}`);
    assert.equal(typeof s.filmFilter, 'boolean');
    assert.equal(typeof s.subtitles, 'boolean');
    assert.equal(typeof s.headBob, 'boolean');
  }
});

test('clamp edge values are preserved exactly; just-out-of-range values are clamped', () => {
  const edge = normalizeSettings({
    bgmVolume: 0,
    sfxVolume: 1,
    mouseSensitivity: 0.2,
    touchSensitivity: 2,
  });
  assert.equal(edge.bgmVolume, 0);
  assert.equal(edge.sfxVolume, 1);
  assert.equal(edge.mouseSensitivity, 0.2);
  assert.equal(edge.touchSensitivity, 2);

  const beyond = normalizeSettings({
    bgmVolume: -0.001,
    sfxVolume: 1.001,
    mouseSensitivity: 0.19,
    touchSensitivity: 2.01,
  });
  assert.equal(beyond.bgmVolume, 0);
  assert.equal(beyond.sfxVolume, 1);
  assert.equal(beyond.mouseSensitivity, 0.2);
  assert.equal(beyond.touchSensitivity, 2);
});

test('finite out-of-range sensitivity clamps; non-finite / non-numeric values fall back to 1', () => {
  // Finite negatives and over-limit values are clamped to the 0.2..2 bounds.
  const clamped = normalizeSettings({ mouseSensitivity: -1, touchSensitivity: 3 });
  assert.equal(clamped.mouseSensitivity, 0.2);
  assert.equal(clamped.touchSensitivity, 2);

  // Non-finite and non-numeric inputs cannot be clamped and fall back to 1.
  for (const bad of [-Infinity, Infinity, NaN, '1', null, undefined, {}, []]) {
    const s = normalizeSettings({ mouseSensitivity: bad, touchSensitivity: bad });
    assert.equal(s.mouseSensitivity, 1, `mouse ${JSON.stringify(bad)}`);
    assert.equal(s.touchSensitivity, 1, `touch ${JSON.stringify(bad)}`);
    assert.equal(typeof s.mouseSensitivity, 'number');
  }
});

test('unknown keys do not leak into the normalized settings object', () => {
  const s = normalizeSettings({
    bgmVolume: 0.3,
    bogusKey: 'x',
    anotherUnknown: 42,
    nested: { quality: 'ultra' },
  });
  assert.deepEqual(Object.keys(s).sort(), Object.keys(defaultSettings()).sort());
  assert.equal('bogusKey' in s, false);
  assert.equal('anotherUnknown' in s, false);
  assert.equal('nested' in s, false);
});

test('non-primitive values in place of scalar fields fall back to defaults', () => {
  const s = normalizeSettings({
    quality: ['ultra'],
    bgmVolume: { level: 0.5 },
    sfxVolume: [0.6],
    mouseSensitivity: { v: 1 },
    touchHandedness: ['left'],
  });
  const d = defaultSettings();
  assert.equal(s.quality, d.quality);
  assert.equal(s.bgmVolume, d.bgmVolume);
  assert.equal(s.sfxVolume, d.sfxVolume);
  assert.equal(s.mouseSensitivity, d.mouseSensitivity);
  assert.equal(s.touchHandedness, d.touchHandedness);
});

test('persist then load round-trip keeps exact field types and drops stray raw keys', () => {  stubStorage({});
  persistSettings({
    quality: 'high',
    filmFilter: false,
    bgmVolume: 0.25,
    sfxVolume: 0.75,
    subtitles: true,
    mouseSensitivity: 1.25,
    touchSensitivity: 0.5,
    headBob: false,
    touchHandedness: 'left',
    strayFlag: 'leak',
  } as GameSettings);
  const restored = loadSettings();
  assert.deepEqual(restored, {
    quality: 'high',
    filmFilter: false,
    bgmVolume: 0.25,
    sfxVolume: 0.75,
    subtitles: true,
    mouseSensitivity: 1.25,
    touchSensitivity: 0.5,
    headBob: false,
    touchHandedness: 'left',
  });
  for (const key of Object.keys(restored)) {
    const value = restored[key as keyof GameSettings];
    assert.ok(typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string');
  }
  assert.equal('strayFlag' in restored, false);
  restoreWindow();
});

test('loadSettings degrades to defaults when the stored root is an array, number or string', () => {
  for (const raw of [[1, 2], 42, 'settings', true]) {
    stubStorage({ [SETTINGS_KEY]: JSON.stringify(raw) });
    assert.deepEqual(loadSettings(), defaultSettings(), `root ${JSON.stringify(raw)}`);
  }
  restoreWindow();
});

test('persistSettings clamps out-of-range values before they reach the stored state', () => {
  stubStorage({});
  persistSettings({
    quality: 'ultra',
    filmFilter: true,
    bgmVolume: 9,
    sfxVolume: -4,
    subtitles: true,
    mouseSensitivity: 10,
    touchSensitivity: 0.01,
    headBob: true,
    touchHandedness: 'left',
  } as GameSettings);
  const restored = loadSettings();
  assert.equal(restored.bgmVolume, 1);
  assert.equal(restored.sfxVolume, 0);
  assert.equal(restored.mouseSensitivity, 2);
  assert.equal(restored.touchSensitivity, 0.2);
  assert.equal(restored.quality, 'ultra');
  assert.equal(restored.touchHandedness, 'left');
  restoreWindow();
});

test('a merged partial patch keeps known fields and falls back to defaults for illegal scalars', () => {
  const merged = normalizeSettings({
    ...defaultSettings(),
    quality: 'weird',
    bgmVolume: '0.5',
    subtitles: 1,
    touchHandedness: undefined,
  });
  const d = defaultSettings();
  assert.equal(merged.quality, d.quality);
  assert.equal(merged.bgmVolume, d.bgmVolume);
  assert.equal(merged.subtitles, d.subtitles);
  assert.equal(merged.touchHandedness, 'right');
  assert.deepEqual(Object.keys(merged).sort(), Object.keys(d).sort());
});

// --- vdb 0.27 slice A: shared touch-handedness default constant -------------

test('illegal touch handedness falls back to the shared default constant', () => {
  for (const bad of ['north', 'left-handed', '', 0, null, undefined, {}, []]) {
    const s = normalizeSettings({ touchHandedness: bad });
    assert.equal(
      s.touchHandedness,
      DEFAULT_TOUCH_HANDEDNESS,
      `input ${JSON.stringify(bad)}`,
    );
  }
});

test('defaultSettings and the normalized fallback both use DEFAULT_TOUCH_HANDEDNESS', () => {
  assert.equal(defaultSettings().touchHandedness, DEFAULT_TOUCH_HANDEDNESS);
  assert.equal(normalizeSettings({}).touchHandedness, DEFAULT_TOUCH_HANDEDNESS);
  assert.equal(DEFAULT_TOUCH_HANDEDNESS, 'right');
});

// --- R17 slice A: sensitivity normalization tied to defaultSettings ----------

test('omitted sensitivity fields fall back to defaultSettings() instead of a hard-coded 1', () => {
  const d = defaultSettings();
  const s = normalizeSettings({});
  assert.equal(s.mouseSensitivity, d.mouseSensitivity);
  assert.equal(s.touchSensitivity, d.touchSensitivity);
});

test('non-finite / non-numeric sensitivity falls back to the default settings value', () => {
  const d = defaultSettings();
  for (const bad of [NaN, Infinity, -Infinity, '1', null, undefined, {}, []]) {
    const s = normalizeSettings({ mouseSensitivity: bad, touchSensitivity: bad });
    assert.equal(s.mouseSensitivity, d.mouseSensitivity, `mouse ${JSON.stringify(bad)}`);
    assert.equal(s.touchSensitivity, d.touchSensitivity, `touch ${JSON.stringify(bad)}`);
  }
});

test('sensitivity fallback follows defaultSettings if the baseline default changes', () => {
  // Pin the contract: normalizeSettings reads the fallback from defaultSettings(),
  // not from a literal 1.
  const d = defaultSettings();
  assert.equal(d.mouseSensitivity, 1);
  assert.equal(d.touchSensitivity, 1);
  const s = normalizeSettings({ mouseSensitivity: 'bad', touchSensitivity: null });
  assert.equal(s.mouseSensitivity, d.mouseSensitivity);
  assert.equal(s.touchSensitivity, d.touchSensitivity);
});
