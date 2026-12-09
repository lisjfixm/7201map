/**
 * Pure raycast hit-resolution helpers shared by props, creatures, cassettes and
 * cabinets. The Raycaster itself owns angle / occlusion picking; this module
 * only applies the reach-distance gate and walks the parent chain to reverse
 * look up the owning target. No THREE import, so it stays headless-testable.
 */

/** Parent-chain node abstraction matching THREE.Object3D's `.parent` walk. */
export interface RayNode {
  parent: RayNode | null;
}

/** A raycast hit carrying the picked node and its world-space distance. */
export interface RayHit {
  object: RayNode;
  distance: number;
}

/**
 * Walk upward from the picked node through its parents and return the first
 * registered target whose group matches a node on the chain. Returns null when
 * no target owns the picked object.
 */
export function findTargetOwner<T>(
  object: RayNode,
  targets: readonly T[],
  groupOf: (target: T) => RayNode,
): T | null {
  let cur: RayNode | null = object;
  while (cur) {
    for (const target of targets) {
      if (groupOf(target) === cur) return target;
    }
    cur = cur.parent;
  }
  return null;
}

/**
 * Resolve the first raycast hit against the registered target list. Hits
 * beyond `maxDistance` are rejected; non-finite distances are treated as out of
 * reach. A non-finite or non-positive `maxDistance` degrades to the 2.8 m
 * default instead of bypassing the gate. Returns null when there is no hit, the
 * hit is too far, or no target owns it.
 */
export function resolveRayHitTarget<T>(
  hits: readonly RayHit[],
  targets: readonly T[],
  groupOf: (target: T) => RayNode,
  maxDistance = 2.8,
): T | null {
  if (hits.length === 0) return null;
  const safeMax = Number.isFinite(maxDistance) && maxDistance > 0 ? maxDistance : 2.8;
  const first = hits[0];
  if (
    !Number.isFinite(first.distance) ||
    first.distance < 0 ||
    first.distance > safeMax
  ) {
    return null;
  }
  return findTargetOwner(first.object, targets, groupOf);
}
