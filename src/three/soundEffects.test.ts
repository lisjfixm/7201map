import assert from 'node:assert/strict';
import test from 'node:test';
import { getSfxVolume, setSfxVolume } from './soundEffects.ts';

test('SFX master volume defaults to 1 and clamps to 0..1', () => {
  assert.equal(getSfxVolume(), 1);

  setSfxVolume(0.4);
  assert.equal(getSfxVolume(), 0.4);

  setSfxVolume(2);
  assert.equal(getSfxVolume(), 1);

  setSfxVolume(-1);
  assert.equal(getSfxVolume(), 0);
});

test('non-finite and non-numeric volume fall back to 1 (unmuted master)', () => {
  setSfxVolume(0.5);
  assert.equal(getSfxVolume(), 0.5);

  setSfxVolume(NaN);
  assert.equal(getSfxVolume(), 1, 'NaN falls back to 1');

  setSfxVolume(Infinity);
  assert.equal(getSfxVolume(), 1, 'Infinity falls back to 1');

  setSfxVolume('0.8' as unknown as number);
  assert.equal(getSfxVolume(), 1, 'non-number falls back to 1');

  setSfxVolume(0);
  assert.equal(getSfxVolume(), 0, 'volume 0 represents a muted master');
});
