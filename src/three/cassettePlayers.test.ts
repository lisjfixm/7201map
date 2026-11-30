import test from 'node:test';
import assert from 'node:assert/strict';
import { getCassetteVolume, setCassetteVolume } from './cassettePlayers.ts';

test('cassette master volume defaults to 1, is persisted via getter, and clamps to 0..1', () => {
  assert.equal(getCassetteVolume(), 1);

  setCassetteVolume(0.7);
  assert.equal(getCassetteVolume(), 0.7);

  setCassetteVolume(5);
  assert.equal(getCassetteVolume(), 1);

  setCassetteVolume(-1);
  assert.equal(getCassetteVolume(), 0);

  setCassetteVolume(NaN);
  assert.equal(getCassetteVolume(), 1, 'non-finite volume falls back to 1');

  setCassetteVolume(0);
  assert.equal(getCassetteVolume(), 0, 'volume 0 represents a muted master');
});
