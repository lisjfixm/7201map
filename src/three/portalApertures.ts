import type { OpenDoorAperture } from './firstPersonController';

/**
 * Structural subset of the door-portal target needed to resolve an open
 * aperture. This module stays three-free: it must not import THREE or any
 * engine-built zone type, so the logic can be exercised headless in tests.
 */
export interface AperturePortalSpec {
  id: string;
  side: OpenDoorAperture['side'];
  targetZone: OpenDoorAperture['targetZone'];
  wallPosition: [number, number, number];
  normal: [number, number, number];
  width: number;
  floorY: number;
  openProgress: number;
}

/**
 * A portal counts as a navigable aperture once its door animation passes this
 * open-progress threshold. Mirrors the original per-frame engine check exactly;
 * the crossing-door threshold decision itself is unchanged.
 */
export const APERTURE_OPEN_PROGRESS = 0.55;

/** Adjacency look-up that accepts either a Set or the engine's mounted-adjacent Map. */
export interface AdjacencyLookup {
  has(id: string): boolean;
}

/**
 * Collect navigable open-door apertures for portals that are both past the
 * open-progress threshold and mounted as adjacent rooms. Pure: no DOM, no GL
 * state, safe to unit-test headless.
 *
 * The caller supplies a reusable `out` array; it is cleared and refilled so the
 * hot render loop can avoid allocating a fresh array every frame. Aperture
 * records are read synchronously within the same frame and are never retained
 * by the downstream collision / threshold helpers.
 */
export function collectOpenApertures(
  portals: readonly AperturePortalSpec[] | undefined,
  mountedAdjacents: AdjacencyLookup,
  out: OpenDoorAperture[],
): OpenDoorAperture[] {
  out.length = 0;
  if (!portals) return out;
  for (const p of portals) {
    if (p.openProgress > APERTURE_OPEN_PROGRESS && mountedAdjacents.has(p.id)) {
      out.push({
        id: p.id,
        side: p.side,
        targetZone: p.targetZone,
        wallPosition: p.wallPosition,
        normal: p.normal,
        width: p.width,
        floorY: p.floorY,
      });
    }
  }
  return out;
}
