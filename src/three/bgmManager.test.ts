import test from 'node:test';
import assert from 'node:assert/strict';
import { getAudioAssetCount } from './bgmManager.ts';

test('preload manifest covers every bed theme, sting and cassette tape once', () => {
  // 10 bed themes + 2 stings + 2 cassette recordings.
  assert.equal(getAudioAssetCount(), 14);
});
