import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoplayGestureGate,
  shouldAdvanceAnimation,
  shouldClearInputOnBlur,
  shouldResumePlaybackOnVisible,
  shouldSuspendPlaybackOnHidden,
} from './lifecycleGuards.ts';

/** Degenerate / unknown inputs that must read as the safe neutral default. */
const NON_BOOLEAN_INPUTS: unknown[] = [
  undefined,
  null,
  false,
  0,
  1,
  NaN,
  Infinity,
  '',
  'true',
  'false',
  {},
  [],
  () => undefined,
];

test('shouldSuspendPlaybackOnHidden: only an explicit true suspends playback', () => {
  assert.equal(shouldSuspendPlaybackOnHidden(true), true);
  assert.equal(shouldSuspendPlaybackOnHidden(false), false);
  for (const bad of NON_BOOLEAN_INPUTS) {
    assert.equal(
      shouldSuspendPlaybackOnHidden(bad),
      bad === true,
      `degenerate input ${String(bad)} must not suspend`,
    );
  }
});

test('shouldSuspendPlaybackOnHidden: degenerate inputs do not throw', () => {
  for (const bad of NON_BOOLEAN_INPUTS) {
    assert.doesNotThrow(() => shouldSuspendPlaybackOnHidden(bad));
  }
});

test('shouldClearInputOnBlur: only an explicit true clears held input', () => {
  assert.equal(shouldClearInputOnBlur(true), true);
  assert.equal(shouldClearInputOnBlur(false), false);
  for (const bad of NON_BOOLEAN_INPUTS) {
    assert.equal(shouldClearInputOnBlur(bad), bad === true, `degenerate ${String(bad)}`);
  }
});

test('autoplayGestureGate: an explicit observed gesture is the only open path', () => {
  assert.equal(autoplayGestureGate(true), true);
  assert.equal(autoplayGestureGate(false), false);
  for (const bad of NON_BOOLEAN_INPUTS) {
    assert.equal(autoplayGestureGate(bad), bad === true, `degenerate ${String(bad)}`);
  }
});

test('shouldResumePlaybackOnVisible: resume needs visibility AND an observed gesture', () => {
  assert.equal(shouldResumePlaybackOnVisible(true, true), true);
  assert.equal(shouldResumePlaybackOnVisible(true, false), false);
  assert.equal(shouldResumePlaybackOnVisible(false, true), false);
  assert.equal(shouldResumePlaybackOnVisible(false, false), false);
  // A missing gesture must never auto-resume, even if the tab reports visible.
  assert.equal(shouldResumePlaybackOnVisible(true, undefined), false);
  assert.equal(shouldResumePlaybackOnVisible(undefined, undefined), false);
});

test('shouldResumePlaybackOnVisible: degenerate inputs do not throw', () => {
  for (const visible of NON_BOOLEAN_INPUTS) {
    for (const gesture of NON_BOOLEAN_INPUTS) {
      assert.doesNotThrow(() => shouldResumePlaybackOnVisible(visible, gesture));
    }
  }
});

test('shouldAdvanceAnimation: backdrop ticks advance while visible, skip while hidden', () => {
  assert.equal(shouldAdvanceAnimation(false), true);
  assert.equal(shouldAdvanceAnimation(true), false);
  // Neutral default for an unknown signal keeps the animation running.
  for (const bad of [undefined, null, '', 'true']) {
    assert.equal(shouldAdvanceAnimation(bad), true, `degenerate ${String(bad)}`);
  }
});

test('shouldAdvanceAnimation is the pure inverse of shouldSuspendPlaybackOnHidden', () => {
  for (const value of [true, false, undefined, null, 0, '', 'true']) {
    assert.equal(shouldAdvanceAnimation(value), !shouldSuspendPlaybackOnHidden(value));
  }
});
