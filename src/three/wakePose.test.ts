import test from 'node:test';
import assert from 'node:assert/strict';
import { lerpWakePose, smoothstep01, type WakeCutscenePose } from './wakePose.ts';

const A: WakeCutscenePose = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: 0, roll: 0 };
const B: WakeCutscenePose = { x: 1, y: 1.4, z: 2, yaw: Math.PI, pitch: 0.1, roll: -0.05 };

test('smoothstep01 clamps and eases without overshooting', () => {
  assert.equal(smoothstep01(0), 0);
  assert.equal(smoothstep01(1), 1);
  const mid = smoothstep01(0.5);
  assert.ok(mid > 0 && mid < 1);
  assert.equal(smoothstep01(NaN), 0);
  assert.equal(smoothstep01(Infinity), 1);
});

test('lerpWakePose interpolates linearly and keeps yaw on the short arc', () => {
  const half = lerpWakePose(A, B, 0.5);
  assert.ok(Math.abs(half.x - 0.5) < 1e-9);
  assert.ok(Math.abs(half.y - 1.55) < 1e-9);
  assert.ok(Math.abs(half.z - 1) < 1e-9);
  assert.ok(Math.abs(half.yaw - Math.PI / 2) < 1e-9);
});

test('lerpWakePose rejects non-finite k and pose fields without producing NaN', () => {
  const badK = lerpWakePose(A, B, NaN);
  assert.deepEqual(badK, A);

  const dirty: WakeCutscenePose = { x: NaN, y: Infinity, z: -Infinity, yaw: NaN, pitch: NaN, roll: NaN };
  const merged = lerpWakePose(A, dirty, 0.4);
  for (const v of Object.values(merged)) assert.ok(Number.isFinite(v), 'pose stays finite');
});
