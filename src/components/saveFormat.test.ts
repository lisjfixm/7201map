import assert from 'node:assert/strict';
import test from 'node:test';

// Headless stub: the formatter touches no browser global, but the stub keeps
// the module environment consistent with the other component tests.
;(globalThis as { window?: unknown }).window = undefined;

import { formatSaveTimestamp } from './saveFormat.ts';

test('a finite timestamp renders padded YYYY/MM/DD HH:mm', () => {
  // Local construction keeps the getters deterministic regardless of TZ.
  const ts = new Date(2026, 11, 1, 13, 5).getTime();
  assert.equal(formatSaveTimestamp(ts), '2026/12/01 13:05');
});

test('single-digit month, day, hour and minute are zero padded', () => {
  const ts = new Date(2026, 0, 3, 4, 9).getTime();
  assert.equal(formatSaveTimestamp(ts), '2026/01/03 04:09');
});

test('NaN falls back to the em-dash placeholder', () => {
  assert.equal(formatSaveTimestamp(Number.NaN), '—');
});

test('infinite timestamps fall back to the em-dash placeholder', () => {
  assert.equal(formatSaveTimestamp(Number.POSITIVE_INFINITY), '—');
  assert.equal(formatSaveTimestamp(Number.NEGATIVE_INFINITY), '—');
});

test('a local midnight timestamp renders 00:00', () => {
  const ts = new Date(1970, 0, 1, 0, 0, 0).getTime();
  assert.equal(formatSaveTimestamp(ts), '1970/01/01 00:00');
});

test('an out-of-range finite millis value renders the em-dash placeholder', () => {
  assert.equal(formatSaveTimestamp(1e150), '—');
});

test('non-number inputs fall back to the em-dash placeholder', () => {
  assert.equal(formatSaveTimestamp(true as unknown as number), '—');
  assert.equal(formatSaveTimestamp(null as unknown as number), '—');
  assert.equal(formatSaveTimestamp({} as unknown as number), '—');
  assert.equal(formatSaveTimestamp('2026' as unknown as number), '—');
});
