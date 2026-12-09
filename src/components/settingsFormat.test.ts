import assert from 'node:assert/strict';
import test from 'node:test';
import { formatSensitivity, formatVolumePercent, resetToDefaults } from './settingsFormat.ts';
import { defaultSettings } from '../data/settings.ts';

test('formatVolumePercent renders a rounded 0–100 integer', () => {
  assert.equal(formatVolumePercent(0.5), 50);
  assert.equal(formatVolumePercent(1), 100);
  assert.equal(formatVolumePercent(0), 0);
});

test('formatVolumePercent clamps out-of-range and guards non-finite input', () => {
  assert.equal(formatVolumePercent(1.2), 100);
  assert.equal(formatVolumePercent(-0.2), 0);
  assert.equal(formatVolumePercent(NaN), 0);
  assert.equal(formatVolumePercent(Number.POSITIVE_INFINITY), 0);
});

test('formatSensitivity renders a two-decimal caption', () => {
  assert.equal(formatSensitivity(1.25), '1.25');
  assert.equal(formatSensitivity(0.2), '0.20');
  assert.equal(formatSensitivity(NaN), '0.00');
});

test('resetToDefaults returns a deep-shaped copy of the baseline settings', () => {
  const restored = resetToDefaults();
  assert.deepEqual(restored, defaultSettings());
  assert.deepEqual(Object.keys(restored).sort(), Object.keys(defaultSettings()).sort());
});

test('mutating the reset result does not leak back into the shared defaults', () => {
  const restored = resetToDefaults();
  restored.bgmVolume = 0.2;
  restored.subtitles = false;
  restored.quality = 'ultra';
  assert.deepEqual(defaultSettings().bgmVolume, 0.8);
  assert.equal(defaultSettings().subtitles, true);
  assert.equal(defaultSettings().quality, 'standard');
});
