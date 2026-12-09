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

test('fractional counts are floored and a negative done clamps to zero', () => {
  const row = buildProgressRow('配比', 4.7, 9.2);
  assert.equal(row.done, 4);
  assert.equal(row.total, 9);
  const neg = buildProgressRow('負數', -3, 9);
  assert.equal(neg.done, 0);
  assert.equal(neg.percent, 0);
});

test('an over-counted done keeps its raw count but caps the percentage at 100', () => {
  const row = buildProgressRow('超額', 12, 9);
  assert.equal(row.done, 12);
  assert.equal(row.total, 9);
  assert.equal(row.percent, 100);
});

test('percent rounds to the nearest integer', () => {
  assert.equal(computeProgressPercent(1, 3), 33);
  assert.equal(computeProgressPercent(2, 3), 67);
  assert.equal(computeProgressPercent(1, 2), 50);
});

test('infinite completed counts or totals degrade to 0% instead of leaking Infinity', () => {
  assert.equal(computeProgressPercent(Number.POSITIVE_INFINITY, 9), 0);
  assert.equal(computeProgressPercent(5, Number.POSITIVE_INFINITY), 0);
  assert.equal(computeProgressPercent(Number.NEGATIVE_INFINITY, 9), 0);

  const row = buildProgressRow('無窮', Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  assert.equal(row.done, 0);
  assert.equal(row.total, 0);
  assert.equal(row.percent, 0);
});
