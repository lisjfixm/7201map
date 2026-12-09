import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clamp01,
  formatMaterialStat,
  materialStatPercent,
} from './materialStats.ts';

test('formatMaterialStat renders a two-decimal 0–1 ratio caption', () => {
  assert.equal(formatMaterialStat(0.618), '0.62');
  assert.equal(formatMaterialStat(0), '0.00');
  assert.equal(formatMaterialStat(1), '1.00');
});

test('formatMaterialStat clamps out-of-range and degrades non-finite input', () => {
  assert.equal(formatMaterialStat(1.4), '1.00');
  assert.equal(formatMaterialStat(-0.5), '0.00');
  assert.equal(formatMaterialStat(NaN), '0.00');
  assert.equal(formatMaterialStat(Number.POSITIVE_INFINITY), '0.00');
});

test('materialStatPercent returns a rounded 0–100 integer percentage', () => {
  assert.equal(materialStatPercent(0.33), 33);
  assert.equal(materialStatPercent(0.5), 50);
  assert.equal(materialStatPercent(0), 0);
  assert.equal(materialStatPercent(1), 100);
});

test('materialStatPercent clamps above 100 and below 0, guards non-finite', () => {
  assert.equal(materialStatPercent(1.2), 100);
  assert.equal(materialStatPercent(-0.2), 0);
  assert.equal(materialStatPercent(NaN), 0);
  assert.equal(materialStatPercent(Number.NEGATIVE_INFINITY), 0);
});

test('clamp01 keeps finite ratios inside the inclusive 0–1 range', () => {
  assert.equal(clamp01(0.42), 0.42);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(-2), 0);
  assert.equal(clamp01(NaN), 0);
});
