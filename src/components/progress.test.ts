import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProgressRow, computeProgressPercent } from './progress.ts';

test('computeProgressPercent returns a rounded 0–100 ratio', () => {
  assert.equal(computeProgressPercent(3, 9), 33);
  assert.equal(computeProgressPercent(9, 9), 100);
  assert.equal(computeProgressPercent(0, 13), 0);
});

test('non-finite or non-positive denominators degrade to 0%', () => {
  assert.equal(computeProgressPercent(5, 0), 0);
  assert.equal(computeProgressPercent(5, NaN), 0);
  assert.equal(computeProgressPercent(NaN, 9), 0);
  assert.equal(computeProgressPercent(5, -4), 0);
});

test('an over-counted completed value is clamped to 100%', () => {
  assert.equal(computeProgressPercent(12, 9), 100);
  assert.equal(computeProgressPercent(-3, 9), 0);
});

test('buildProgressRow normalizes labels and numeric fields', () => {
  const row = buildProgressRow('主線謎題', 4, 9);
  assert.deepEqual(row, { label: '主線謎題', done: 4, total: 9, percent: 44 });
});

test('buildProgressRow handles empty and malformed inputs without NaN', () => {
  const empty = buildProgressRow('線索卷宗', 0, 0);
  assert.deepEqual(empty, { label: '線索卷宗', done: 0, total: 0, percent: 0 });

  const malformed = buildProgressRow('內白獨白', 'x' as unknown as number, undefined as unknown as number);
  assert.equal(malformed.percent, 0);
  assert.equal(malformed.done, 0);
  assert.equal(malformed.total, 0);
});
