import assert from 'node:assert/strict';
import test from 'node:test';
import { LOOP_FOG_PER_LEVEL } from '../three/zoneLighting.ts';
import {
  computeLoopFogDensity,
  formatCeilingDelta,
  formatLoopFogDensity,
} from './auditFormat.ts';

test('computeLoopFogDensity adds the shared per-loop fog constant per extra loop', () => {
  assert.equal(computeLoopFogDensity(0.05, 1), 0.05);
  assert.equal(computeLoopFogDensity(0.05, 2), 0.05 + LOOP_FOG_PER_LEVEL);
  assert.equal(computeLoopFogDensity(0.05, 3), 0.05 + 2 * LOOP_FOG_PER_LEVEL);
});

test('computeLoopFogDensity degrades non-finite base and clamps loop level', () => {
  assert.equal(computeLoopFogDensity(NaN, 1), 0);
  assert.equal(computeLoopFogDensity(0.05, NaN), 0.05);
  assert.equal(computeLoopFogDensity(0.05, 7), 0.05 + 4 * LOOP_FOG_PER_LEVEL);
  assert.equal(computeLoopFogDensity(0.05, -2), 0.05);
});

test('formatLoopFogDensity renders the blueprint marker for a non-positive base fog', () => {
  assert.equal(formatLoopFogDensity(0, 1), '0.000（藍圖模式）');
  assert.equal(formatLoopFogDensity(-0.01, 3), '0.000（藍圖模式）');
  assert.equal(formatLoopFogDensity(NaN, 2), '0.000（藍圖模式）');
});

test('formatLoopFogDensity renders a three-decimal scaled density otherwise', () => {
  const expected = (0.05 + LOOP_FOG_PER_LEVEL).toFixed(3);
  assert.equal(formatLoopFogDensity(0.05, 2), expected);
  assert.equal(formatLoopFogDensity(0.05, 1), '0.050');
});

test('formatCeilingDelta prefixes a plus sign and one decimal metre caption', () => {
  assert.equal(formatCeilingDelta(1.4), '+1.4 m');
  assert.equal(formatCeilingDelta(0), '+0.0 m');
  assert.equal(formatCeilingDelta(NaN), '+0.0 m');
});
