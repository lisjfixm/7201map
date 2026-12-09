/**
 * Three-free interaction resolution: reach-distance gates, prompt visibility
 * and cross-kind target priority. No DOM, renderer or Object3D state lives in
 * this module, so the rules can be exercised headless in tests and reused by
 * every engine pick path (crosshair scan, studio hover, click dispatch).
 */

export type InteractionKind =
  | 'puzzle'
  | 'door'
  | 'cabinet'
  | 'cassette'
  | 'prop'
  | 'creature';

/**
 * Center-screen raycast reach (metres) per interaction kind.
 * Order mirrors the crosshair scan: puzzle documents first, then doorways,
 * archive cabinets, cassette players, pocket props, and zone aberrations last.
 */
export const INTERACTION_REACH: Readonly<Record<InteractionKind, number>> = {
  puzzle: 3.5,
  door: 3.6,
  cabinet: 3.2,
  cassette: 3.0,
  prop: 2.8,
  creature: 2.8,
};

/**
 * Doorway proximity fallback reach (m): a closed door the centre ray missed
 * but the player stands beside and is generally facing toward can still prompt.
 * Distinct from the raycast door reach in `INTERACTION_REACH.door`.
 */
export const DOOR_PROXIMITY_REACH = 2.75;

/**
 * Default aim-cone half-angle (rad) still considered aimed at a target when the
 * caller does not supply an explicit `maxAngle`. Roughly 34 degrees off centre.
 */
export const DEFAULT_INTERACTION_MAX_ANGLE = 0.6;

/**
 * Cross-kind priority: higher wins. Kept equal to the original scan order so
 * resolution output is unchanged when several kinds carry hits on screen.
 */
export const INTERACTION_PRIORITY: Readonly<Record<InteractionKind, number>> = {
  puzzle: 6,
  door: 5,
  cabinet: 4,
  cassette: 3,
  prop: 2,
  creature: 1,
};

/** A pickable candidate supplied by the engine's raycast or pose scan. */
export interface InteractionCandidate<T = unknown> {
  kind: InteractionKind;
  id: string;
  /** Raycast / pose distance in metres; non-finite or negative values are rejected. */
  distance: number;
  /** Optional angular offset from the view centre (rad); gated by `maxAngle`. */
  angle?: number;
  /** Opaque owner retained by the resolver so callers map the winner back. */
  owner?: T;
  /** Visibility / occlusion flag; `false` hides the prompt and rejects the candidate. */
  visible?: boolean;
  /** Optional explicit priority override; otherwise the kind's default applies. */
  priority?: number;
}

export interface InteractionResolveOptions {
  /** Maximum absolute angular offset (rad) still considered aimed at the target. */
  maxAngle?: number;
}

/** Reach gate: finite, non-negative distance within the kind's reach envelope. */
export function isWithinReach(kind: InteractionKind, distance: number): boolean {
  return Number.isFinite(distance) && distance >= 0 && distance <= INTERACTION_REACH[kind];
}

function candidatePriority(c: InteractionCandidate): number {
  // A non-finite explicit override cannot participate in the numeric comparison;
  // fall back to the kind's default priority instead of leaking NaN through the sort.
  if (c.priority !== undefined && Number.isFinite(c.priority)) return c.priority;
  return INTERACTION_PRIORITY[c.kind];
}

/**
 * Filter one candidate against the shared gates: finite reach, visibility, and
 * the aim cone. Pure boolean, no side effects. When the caller omits an explicit
 * `maxAngle`, the default aim cone `DEFAULT_INTERACTION_MAX_ANGLE` applies.
 */
export function isCandidatePickable(
  candidate: InteractionCandidate,
  options: InteractionResolveOptions = {},
): boolean {
  if (candidate.visible === false) return false;
  if (!isWithinReach(candidate.kind, candidate.distance)) return false;
  const explicitMax = options.maxAngle;
  const maxAngle =
    explicitMax !== undefined && Number.isFinite(explicitMax)
      ? explicitMax
      : DEFAULT_INTERACTION_MAX_ANGLE;
  if (candidate.angle !== undefined) {
    if (!Number.isFinite(candidate.angle) || Math.abs(candidate.angle) > maxAngle) {
      return false;
    }
  }
  return true;
}

/**
 * Resolve the single best interaction target from a list of raycast / pose
 * candidates. Picks the highest priority; ties break by nearest distance.
 * Unpickable candidates (out of reach, hidden, off-cone, non-finite) are
 * skipped. Returns null for an empty or fully filtered list.
 */
export function resolveInteractionTarget<T>(
  candidates: readonly InteractionCandidate<T>[],
  options: InteractionResolveOptions = {},
): InteractionCandidate<T> | null {
  let best: InteractionCandidate<T> | null = null;
  let bestPriority = -Infinity;
  let bestDistance = Infinity;

  for (const candidate of candidates) {
    if (!isCandidatePickable(candidate, options)) continue;
    const priority = candidatePriority(candidate);
    if (
      priority > bestPriority ||
      (priority === bestPriority && candidate.distance < bestDistance)
    ) {
      best = candidate;
      bestPriority = priority;
      bestDistance = candidate.distance;
    }
  }

  return best;
}
