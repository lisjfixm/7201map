/**
 * Pure pose math for the Z01 wake cutscene (lie → sit → wall → turn → stand).
 * Three-free: this module has no `three` import so it can live in a separate
 * chunk from the engine that drives the camera; the easing and pose lerp do
 * not touch any engine state or scene object.
 */

/** Camera pose sampled along the wake cutscene timeline (radians for rotations). */
export interface WakeCutscenePose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
}

/** Clamped 0..1 smoothstep easing: k²(3 − 2k), never overshoots. */
export function smoothstep01(t: number): number {
  let safeT: number;
  if (!Number.isFinite(t)) {
    safeT = t > 0 ? 1 : 0;
  } else {
    safeT = Math.max(0, Math.min(1, t));
  }
  return safeT * safeT * (3 - 2 * safeT);
}

/**
 * Interpolate between two poses. Position, pitch and roll lerp linearly;
 * yaw takes the shortest angular path via atan2/sin/cos so a turn across the
 * ±π seam does not spin the long way around.
 */
export function lerpWakePose(a: WakeCutscenePose, b: WakeCutscenePose, k: number): WakeCutscenePose {
  const safeK = Number.isFinite(k) ? Math.max(0, Math.min(1, k)) : 0;
  const safe = (v: number): number => (Number.isFinite(v) ? v : 0);
  const pa = { x: safe(a.x), y: safe(a.y), z: safe(a.z), yaw: safe(a.yaw), pitch: safe(a.pitch), roll: safe(a.roll) };
  const pb = { x: safe(b.x), y: safe(b.y), z: safe(b.z), yaw: safe(b.yaw), pitch: safe(b.pitch), roll: safe(b.roll) };
  const yawDiff = Math.atan2(Math.sin(pb.yaw - pa.yaw), Math.cos(pb.yaw - pa.yaw));
  return {
    x: pa.x + (pb.x - pa.x) * safeK,
    y: pa.y + (pb.y - pa.y) * safeK,
    z: pa.z + (pb.z - pa.z) * safeK,
    yaw: pa.yaw + yawDiff * safeK,
    pitch: pa.pitch + (pb.pitch - pa.pitch) * safeK,
    roll: pa.roll + (pb.roll - pa.roll) * safeK,
  };
}
