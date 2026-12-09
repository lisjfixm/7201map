import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DRIFT,
  MAX_SWAY,
  computeCameraDrift,
  computeSwayAngle,
  computeTubeIntensity,
  resolveMenuMotionParams,
  type MenuMotionParams,
} from './menuBackdropParams.ts';
import type { QualityPreset } from './qualityConfig';

const QUALITIES: QualityPreset[] = ['standard', 'high', 'ultra'];

test('reduced motion collapses drift, sway, flicker and mist breathing to rest', () => {
  for (const quality of QUALITIES) {
    const p = resolveMenuMotionParams({ reducedMotion: true, quality });
    assert.equal(p.driftAmplitude, 0);
    assert.equal(p.swayAmplitude, 0);
    assert.equal(p.flickerAmplitude, 0);
    assert.equal(p.mistBreathAmplitude, 0);
    assert.ok(p.dustCount > 0);

    for (const t of [0, 1.4, 7.2, 30.5]) {
      const drift = computeCameraDrift(t, p);
      assert.deepEqual(drift, { x: 0, y: 0, z: 0 });
      assert.equal(computeSwayAngle(t, p, 0), 0);
      assert.equal(computeSwayAngle(t, p, 1.7), 0);
      // Flickering and steady tubes converge to the same stable low level.
      assert.equal(computeTubeIntensity(t, p, 0, false), p.stableBase);
      assert.equal(computeTubeIntensity(t, p, 1.7, true), p.stableBase);
    }
  }
});

test('normal motion keeps drift / sway / flicker channels above rest', () => {
  for (const quality of QUALITIES) {
    const p = resolveMenuMotionParams({ reducedMotion: false, quality });
    assert.equal(p.driftAmplitude, MAX_DRIFT);
    assert.equal(p.swayAmplitude, MAX_SWAY);
    assert.ok(p.flickerAmplitude > 0);
    assert.ok(p.mistBreathAmplitude > 0);

    let sawNonZeroDrift = false;
    let sawNonZeroSway = false;
    for (let t = 0; t < 12; t += 0.31) {
      const drift = computeCameraDrift(t, p);
      if (Math.abs(drift.x) + Math.abs(drift.y) + Math.abs(drift.z) > 1e-6) sawNonZeroDrift = true;
      if (Math.abs(computeSwayAngle(t, p, 0)) > 1e-6) sawNonZeroSway = true;
    }
    assert.ok(sawNonZeroDrift, 'drift should move over time');
    assert.ok(sawNonZeroSway, 'sway should move over time');
  }
});

test('drift offsets stay within their meter bounds and sway within radians', () => {
  for (const quality of QUALITIES) {
    const p = resolveMenuMotionParams({ reducedMotion: false, quality });
    for (let t = 0; t < 120; t += 0.37) {
      const drift = computeCameraDrift(t, p);
      assert.ok(Math.abs(drift.x) <= p.driftAmplitude + 1e-9);
      assert.ok(Math.abs(drift.y) <= p.driftAmplitude + 1e-9);
      assert.ok(Math.abs(drift.z) <= p.driftAmplitude + 1e-9);
      assert.ok(Math.abs(computeSwayAngle(t, p, 0)) <= p.swayAmplitude + 1e-9);
      assert.ok(Math.abs(computeSwayAngle(t, p, 2.3)) <= p.swayAmplitude + 1e-9);
    }
  }
});

test('tube intensity always stays within [0, 1]', () => {
  for (const quality of QUALITIES) {
    const p = resolveMenuMotionParams({ reducedMotion: false, quality });
    for (let t = 0; t < 90; t += 0.23) {
      const flicker = computeTubeIntensity(t, p, 0, false);
      const steady = computeTubeIntensity(t, p, 1.7, true);
      assert.ok(flicker >= 0 && flicker <= 1);
      assert.ok(steady >= 0 && steady <= 1);
    }
  }
});

test('dust mote count grows with quality tier and shrinks under reduced motion', () => {
  const normal = QUALITIES.map((q) => resolveMenuMotionParams({ reducedMotion: false, quality: q }).dustCount);
  const reduced = QUALITIES.map((q) => resolveMenuMotionParams({ reducedMotion: true, quality: q }).dustCount);
  assert.ok(normal[0] < normal[1] && normal[1] < normal[2]);
  for (let i = 0; i < QUALITIES.length; i++) {
    assert.ok(reduced[i] < normal[i]);
    assert.ok(reduced[i] >= 12);
  }
});

test('non-finite or negative elapsed resolves to a safe rest frame', () => {
  const p = resolveMenuMotionParams({ reducedMotion: false, quality: 'high' });
  assert.deepEqual(computeCameraDrift(NaN, p), { x: 0, y: 0, z: 0 });
  assert.deepEqual(computeCameraDrift(-10, p), { x: 0, y: 0, z: 0 });
  assert.equal(computeSwayAngle(NaN, p, 0), 0);
  assert.ok(computeTubeIntensity(NaN, p, 0, false) >= 0);
});

test('non-finite amplitudes and brightness bases degrade to a safe finite frame', () => {
  const base = resolveMenuMotionParams({ reducedMotion: false, quality: 'high' });
  const corrupt: MenuMotionParams = {
    ...base,
    driftAmplitude: NaN,
    swayAmplitude: Infinity,
    flickerBase: NaN,
    flickerAmplitude: -Infinity,
    stableBase: NaN,
  };
  for (const t of [0, 1.2, 8.4]) {
    const drift = computeCameraDrift(t, corrupt);
    assert.deepEqual(drift, { x: 0, y: 0, z: 0 });
    assert.equal(computeSwayAngle(t, corrupt, 0.3), 0);
    const flicker = computeTubeIntensity(t, corrupt, 0, false);
    const steady = computeTubeIntensity(t, corrupt, 0, true);
    assert.ok(Number.isFinite(flicker) && flicker >= 0 && flicker <= 1);
    assert.ok(Number.isFinite(steady) && steady >= 0 && steady <= 1);
  }
  // Over-ceiling amplitudes are clamped back to the hard motion ceilings.
  const oversized: MenuMotionParams = { ...base, driftAmplitude: 9, swayAmplitude: 5 };
  for (const t of [0.5, 3.1]) {
    const drift = computeCameraDrift(t, oversized);
    assert.ok(Math.abs(drift.x) <= MAX_DRIFT + 1e-9);
    assert.ok(Math.abs(computeSwayAngle(t, oversized, 0)) <= MAX_SWAY + 1e-9);
  }
});

test('zero/non-finite periods and phases keep motion finite and bounded', () => {
  const p = resolveMenuMotionParams({ reducedMotion: false, quality: 'high' });
  p.driftPeriod = 0;
  p.swayPeriod = NaN;
  for (const t of [0, 1.2, 4.7]) {
    const drift = computeCameraDrift(t, p);
    assert.ok(Number.isFinite(drift.x) && Number.isFinite(drift.y) && Number.isFinite(drift.z));
    assert.ok(Math.abs(drift.x) <= p.driftAmplitude + 1e-9);
    const sway = computeSwayAngle(t, p, NaN);
    assert.ok(Number.isFinite(sway) && Math.abs(sway) <= p.swayAmplitude + 1e-9);
    const tube = computeTubeIntensity(t, p, Infinity, false);
    assert.ok(Number.isFinite(tube) && tube >= 0 && tube <= 1);
  }
});
