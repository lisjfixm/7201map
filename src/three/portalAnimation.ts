/**
 * Pure door-portal animation thresholds and damp decisions for the engine's
 * per-frame portal loop. No THREE, DOM, or renderer dependency: this module only
 * owns the configuration/decisions, and the engine performs the resulting mesh
 * writes. Kept three-free so the logic can be exercised headless in tests.
 *
 * The damping formula mirrors `THREE.MathUtils.damp` exactly (frame-rate
 * independent lerp) without importing three here.
 */

/** Exponential damp lambda (rad/s ease) for portal leaves / occluders. */
export const PORTAL_DAMPING = 9.5;

/** Beyond this gap from the target, the portal still needs to ease this frame. */
export const PORTAL_MOVE_THRESHOLD = 0.002;

/** At or below this gap, the progress snaps to the open/closed target. */
export const PORTAL_SNAP_THRESHOLD = 0.005;

/** Door slit seam stays visible while the leaf has not opened past this fraction. */
export const PORTAL_SLIT_VISIBLE_BELOW = 0.06;

/** Solid occluder panels stay visible while the leaf has not opened past this fraction. */
export const PORTAL_OCCLUDER_VISIBLE_BELOW = 0.04;

/**
 * Frame-rate independent damp, matching `THREE.MathUtils.damp`:
 * `current + (target - current) * (1 - exp(-lambda * dt))`.
 */
export function dampProgress(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const safeCurrent = Number.isFinite(current) ? Math.max(0, Math.min(1, current)) : 0;
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0;
  const safeLambda = Number.isFinite(lambda) && lambda > 0 ? lambda : PORTAL_DAMPING;
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.5) : 0;
  const blend = Math.max(0, Math.min(1, 1 - Math.exp(-safeLambda * safeDt)));
  return safeCurrent + (safeTarget - safeCurrent) * blend;
}

/** Open doors ease toward 1, closed doors toward 0. */
export function portalTarget(open: boolean): number {
  return open ? 1 : 0;
}

/** True while the progress still differs from the open/closed target by the move threshold. */
export function needsDamp(progress: number, target: number): boolean {
  return Math.abs(progress - target) > PORTAL_MOVE_THRESHOLD;
}

/** True once the progress is close enough to the target to snap to it. */
export function snapToTarget(progress: number, target: number): boolean {
  return Math.abs(progress - target) <= PORTAL_SNAP_THRESHOLD;
}

/** Door slit seam visibility for the current progress. */
export function slitVisible(progress: number): boolean {
  return progress < PORTAL_SLIT_VISIBLE_BELOW;
}

/** Occluder panel visibility for the current progress. */
export function occluderVisible(progress: number): boolean {
  return progress < PORTAL_OCCLUDER_VISIBLE_BELOW;
}

/**
 * A fully closed portal whose adjacent room was already mounted can release it.
 * Mirrors the original per-frame disposal condition exactly.
 */
export function shouldReleaseMounted(open: boolean, progress: number, mounted: boolean): boolean {
  return !open && progress <= PORTAL_SNAP_THRESHOLD && mounted;
}
