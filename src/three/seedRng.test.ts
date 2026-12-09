import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, clampDimension } from './seedRng.ts';

test('makeRng returns a deterministic [0, 1) sequence for equal seeds', () => {
  const a = makeRng(7201);
  const b = makeRng(7201);
  for (let i = 0; i < 40; i++) {
    const va = a();
    const vb = b();
    assert.equal(va, vb);
    assert.ok(va >= 0 && va < 1, `value ${va} should be inside [0, 1)`);
  }
});

test('makeRng differs across seeds and never hits 1 or negative', () => {
  const first = makeRng(1)();
  const second = makeRng(999983)();
  assert.notEqual(first, second);
  for (const seed of [0, 1, 42, 2 ** 31 - 1]) {
    const rng = makeRng(seed);
    for (let i = 0; i < 20; i++) {
      const v = rng();
      assert.ok(v >= 0 && v < 1);
      assert.ok(Number.isFinite(v));
    }
  }
});

test('makeRng normalizes non-finite seeds to the zero state without throwing', () => {
  for (const bad of [NaN, Infinity, -Infinity, -12.5]) {
    const rng = makeRng(bad);
    for (let i = 0; i < 5; i++) {
      const v = rng();
      assert.ok(v >= 0 && v < 1);
    }
  }
});

test('clampDimension keeps finite values inside [min, max] and falls back to min', () => {
  assert.equal(clampDimension(0.2, 0.1, 0.5), 0.2);
  assert.equal(clampDimension(0.05, 0.1, 0.5), 0.1);
  assert.equal(clampDimension(0.9, 0.1, 0.5), 0.5);
  assert.equal(clampDimension(NaN, 0.1, 0.5), 0.1);
  assert.equal(clampDimension(Infinity, 0.1, 0.5), 0.5);
  assert.equal(clampDimension(-Infinity, 0.1, 0.5), 0.1);
});
