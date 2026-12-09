import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dampProgress,
  needsDamp,
  occluderVisible,
  portalTarget,
  shouldReleaseMounted,
  slitVisible,
  snapToTarget,
  PORTAL_MOVE_THRESHOLD,
  PORTAL_OCCLUDER_VISIBLE_BELOW,
  PORTAL_SLIT_VISIBLE_BELOW,
  PORTAL_SNAP_THRESHOLD,
} from './portalAnimation.ts';

test('portalTarget maps open to 1 and closed to 0', () => {
  assert.equal(portalTarget(true), 1);
  assert.equal(portalTarget(false), 0);
});

test('needsDamp is strict beyond the move threshold and false within it', () => {
  assert.equal(needsDamp(0, 1), true);
  assert.equal(needsDamp(1, 1), false);
  const atThreshold = PORTAL_MOVE_THRESHOLD;
  assert.equal(needsDamp(atThreshold, 0), false);
  assert.equal(needsDamp(atThreshold + 0.0001, 0), true);
});

test('snapToTarget is true at or below the snap threshold, false above it', () => {
  assert.equal(snapToTarget(0, 0), true);
  assert.equal(snapToTarget(PORTAL_SNAP_THRESHOLD, 0), true);
  assert.equal(snapToTarget(PORTAL_SNAP_THRESHOLD + 0.001, 0), false);
});

test('dampProgress keeps current unchanged when dt is zero', () => {
  assert.equal(dampProgress(0.4, 1, 9.5, 0), 0.4);
});

test('dampProgress eases toward the target without overshooting past it', () => {
  const open = dampProgress(0, 1, 9.5, 0.016);
  assert.ok(open > 0 && open < 1);
  const closed = dampProgress(1, 0, 9.5, 0.016);
  assert.ok(closed > 0 && closed < 1);
  assert.ok(open > 0);
  // Repeated steps converge toward the target.
  let p = 0;
  for (let i = 0; i < 100; i += 1) p = dampProgress(p, 1, 9.5, 0.016);
  assert.ok(p > 0.999);
});

test('dampProgress matches the frame-rate independent lerp formula', () => {
  const current = 0.35;
  const target = 0.8;
  const lambda = 9.5;
  const dt = 0.02;
  const blend = 1 - Math.exp(-lambda * dt);
  const expected = current + (target - current) * blend;
  assert.equal(dampProgress(current, target, lambda, dt), expected);
});

test('dampProgress rejects non-finite dt, lambda, current and target without producing NaN', () => {
  for (const bad of [NaN, Infinity, -Infinity]) {
    const a = dampProgress(bad, 1, 9.5, 0.016);
    const b = dampProgress(0, bad, 9.5, 0.016);
    const c = dampProgress(0.4, 1, bad, 0.016);
    const d = dampProgress(0.4, 1, 9.5, bad);
    for (const v of [a, b, c, d]) {
      assert.ok(Number.isFinite(v), 'damped progress must stay finite');
      assert.ok(v >= 0 && v <= 1, 'damped progress stays within [0,1]');
    }
  }
  const huge = dampProgress(0, 1, 9.5, 1000);
  assert.ok(huge > 0 && huge <= 1);
});

test('slitVisible follows the below-slot cutoff', () => {
  assert.equal(slitVisible(0), true);
  assert.equal(slitVisible(PORTAL_SLIT_VISIBLE_BELOW - 0.001), true);
  assert.equal(slitVisible(PORTAL_SLIT_VISIBLE_BELOW), false);
  assert.equal(slitVisible(1), false);
});

test('occluderVisible follows the below-occluder cutoff', () => {
  assert.equal(occluderVisible(0), true);
  assert.equal(occluderVisible(PORTAL_OCCLUDER_VISIBLE_BELOW - 0.001), true);
  assert.equal(occluderVisible(PORTAL_OCCLUDER_VISIBLE_BELOW), false);
  assert.equal(occluderVisible(1), false);
});

test('shouldReleaseMounted only fires for a closed, settled, mounted portal', () => {
  assert.equal(shouldReleaseMounted(false, 0, true), true);
  assert.equal(shouldReleaseMounted(false, PORTAL_SNAP_THRESHOLD, true), true);
  assert.equal(shouldReleaseMounted(true, 0, true), false);
  assert.equal(shouldReleaseMounted(false, PORTAL_SNAP_THRESHOLD + 0.002, true), false);
  assert.equal(shouldReleaseMounted(false, 0, false), false);
});
