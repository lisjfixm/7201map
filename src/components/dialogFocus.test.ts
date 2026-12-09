import assert from 'node:assert/strict';
import test from 'node:test';

// Headless stub: the helpers touch no browser global, but the stub keeps the
// module environment consistent with the other component tests.
;(globalThis as { window?: unknown }).window = undefined;

import {
  filterDialogFocusables,
  indexOfFocusable,
  isDialogFocusable,
  resolveDialogTabTarget,
  type FocusableElementLike,
} from './dialogFocus.ts';

/** Build a headless element stub recording the attributes the predicate reads. */
function makeStub(attrs: { disabled?: boolean } = {}, offsetParent: unknown = {}): FocusableElementLike {
  return {
    hasAttribute: (name: 'disabled') => (name === 'disabled' ? Boolean(attrs.disabled) : false),
    offsetParent,
    focus() {
      /* no-op in headless */
    },
  };
}

test('isDialogFocusable accepts an enabled rendered element', () => {
  assert.equal(isDialogFocusable(makeStub()), true);
});

test('isDialogFocusable rejects a disabled element', () => {
  assert.equal(isDialogFocusable(makeStub({ disabled: true })), false);
});

test('isDialogFocusable rejects a hidden element (offsetParent null)', () => {
  assert.equal(isDialogFocusable(makeStub({}, null)), false);
});

test('filterDialogFocusables drops disabled and hidden elements in place', () => {
  const enabled = makeStub();
  const disabled = makeStub({ disabled: true });
  const hidden = makeStub({}, null);
  const secondEnabled = makeStub();
  const result = filterDialogFocusables([enabled, disabled, hidden, secondEnabled]);
  assert.deepEqual(result, [enabled, secondEnabled]);
});

test('plain Tab on the last candidate wraps back to the first', () => {
  const items = [makeStub(), makeStub(), makeStub()];
  const target = resolveDialogTabTarget(items, items[2], false);
  assert.equal(target, items[0]);
});

test('Shift+Tab on the first candidate wraps back to the last', () => {
  const items = [makeStub(), makeStub(), makeStub()];
  const target = resolveDialogTabTarget(items, items[0], true);
  assert.equal(target, items[2]);
});

test('plain Tab on a middle candidate lets the browser default proceed', () => {
  const items = [makeStub(), makeStub(), makeStub()];
  assert.equal(resolveDialogTabTarget(items, items[1], false), null);
});

test('Shift+Tab on a middle candidate lets the browser default proceed', () => {
  const items = [makeStub(), makeStub(), makeStub()];
  assert.equal(resolveDialogTabTarget(items, items[1], true), null);
});

test('an empty candidate list returns null with no wrap target', () => {
  assert.equal(resolveDialogTabTarget([], null, false), null);
  assert.equal(resolveDialogTabTarget([], null, true), null);
});

test('a single candidate returns null so focus stays on it', () => {
  const only = makeStub();
  assert.equal(resolveDialogTabTarget([only], only, false), null);
  assert.equal(resolveDialogTabTarget([only], only, true), null);
});

test('focus outside the candidate list lets the browser default proceed', () => {
  const items = [makeStub(), makeStub()];
  assert.equal(resolveDialogTabTarget(items, null, false), null);
  assert.equal(resolveDialogTabTarget(items, null, true), null);
});

test('indexOfFocusable reports -1 for null or an out-of-list element', () => {
  const items = [makeStub(), makeStub()];
  const outside = makeStub();
  assert.equal(indexOfFocusable(items, null), -1);
  assert.equal(indexOfFocusable(items, outside), -1);
  assert.equal(indexOfFocusable(items, items[0]), 0);
});

test('list helpers degrade to an empty candidate set for nullish or non-array inputs', () => {
  for (const bad of [null, undefined, 'items', 42, {}]) {
    assert.deepEqual(filterDialogFocusables(bad as never), []);
    assert.equal(resolveDialogTabTarget(bad as never, null, false), null);
    assert.equal(resolveDialogTabTarget(bad as never, null, true), null);
    assert.equal(indexOfFocusable(bad as never, null), -1);
  }
});

test('isDialogFocusable rejects nullish or non-object candidates instead of throwing', () => {
  assert.equal(isDialogFocusable(null), false);
  assert.equal(isDialogFocusable(undefined), false);
  assert.equal(isDialogFocusable({} as never), false);
});

test('filterDialogFocusables drops nullish and non-object entries inside the candidate list', () => {
  const enabled = makeStub();
  const disabled = makeStub({ disabled: true });
  const result = filterDialogFocusables([null, undefined, 'el', 42, {}, disabled, enabled] as never);
  assert.deepEqual(result, [enabled]);
});
