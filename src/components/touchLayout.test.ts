import assert from 'node:assert/strict';
import test from 'node:test';
import { detectTouchLayout } from './touchLayout.ts';

test('coarse pointer enables the touch HUD', () => {
  const flags = detectTouchLayout({ coarse: true, width: 390, height: 844 });
  assert.equal(flags.isTouchHud, true);
  assert.equal(flags.isPortrait, true);
  assert.equal(flags.isCompactLandscape, false);
});

test('short coarse landscape is flagged as compact landscape', () => {
  const flags = detectTouchLayout({ coarse: true, width: 844, height: 390 });
  assert.equal(flags.isTouchHud, true);
  assert.equal(flags.isCompactLandscape, true);
  assert.equal(flags.isPortrait, false);
});

test('fine pointer with a tall viewport stays on the desktop HUD', () => {
  const flags = detectTouchLayout({ coarse: false, width: 1440, height: 900 });
  assert.equal(flags.isTouchHud, false);
  assert.equal(flags.isPortrait, false);
  assert.equal(flags.isCompactLandscape, false);
});

test('a very short fine-pointer viewport falls back to the touch HUD', () => {
  const flags = detectTouchLayout({ coarse: false, width: 800, height: 360 });
  assert.equal(flags.isTouchHud, true);
  assert.equal(flags.isCompactLandscape, true);
});

test('non-finite dimensions degrade to portrait desktop defaults', () => {
  const flags = detectTouchLayout({ coarse: false, width: NaN, height: NaN });
  assert.equal(flags.isTouchHud, false);
  assert.equal(flags.isPortrait, false);
  assert.equal(flags.isCompactLandscape, false);
});
