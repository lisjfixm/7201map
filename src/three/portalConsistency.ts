import type { ZoneId, ZoneSpec } from '../data/laboratoryData';

/**
 * Three-free portal / zone-transition consistency audit. No THREE, no engine
 * state: the edge pairing and geometry guards run against plain data so they
 * can be exercised headless in regression tests.
 */

/** Design envelope for a clear doorway aperture (m), mirrored from the existing guards. */
export const PORTAL_WIDTH_BOUNDS = { min: 0.82, max: 1.04 } as const;
export const PORTAL_HEIGHT_BOUNDS = { min: 1.85, max: 2.15 } as const;

export type PortalSide = 'north' | 'south' | 'east' | 'west';

/** Structural subset of `DoorPortalSpec` needed for the geometry audit. */
export interface PortalGeometrySpec {
  id: string;
  targetZone: string;
  side: PortalSide;
  position: readonly [number, number, number];
  wallPosition: readonly [number, number, number];
  normal: readonly [number, number, number];
  width: number;
  height: number;
  floorY: number;
}

/** A directed navigable zone transition derived from a zone's connections. */
export interface ZoneEdge {
  source: ZoneId;
  target: ZoneId;
  label: string;
}

/** Collect navigable edges; sealed null targets and the Z00 blueprint view are excluded. */
export function collectNavigableEdges(zones: readonly ZoneSpec[]): ZoneEdge[] {
  const edges: ZoneEdge[] = [];
  for (const zone of zones) {
    for (const conn of zone.connections) {
      if (conn.targetId !== null && conn.targetId !== 'Z00') {
        edges.push({ source: zone.id, target: conn.targetId, label: conn.label });
      }
    }
  }
  return edges;
}

/** Edges whose target is not registered in the zone table (dangling references). */
export function findDanglingTargets(
  edges: readonly ZoneEdge[],
  registered: ReadonlySet<ZoneId>,
): ZoneEdge[] {
  return edges.filter((edge) => !registered.has(edge.target));
}

/** Edges without a matching reverse transition B -> A. */
export function findUnpairedEdges(edges: readonly ZoneEdge[]): ZoneEdge[] {
  const forward = new Set(edges.map((edge) => `${edge.source}->${edge.target}`));
  return edges.filter((edge) => !forward.has(`${edge.target}->${edge.source}`));
}

const CARDINAL_NORMALS: Record<PortalSide, readonly [number, number, number]> = {
  north: [0, 0, 1],
  south: [0, 0, -1],
  east: [-1, 0, 0],
  west: [1, 0, 0],
};

/**
 * Validate one portal's geometry: finite coordinates, unit cardinal normal
 * matching its wall side, aperture envelope, and grounded elevation. Returns
 * a list of issue codes; an empty list means the portal passes the guards.
 */
export function validatePortalGeometry(
  portal: PortalGeometrySpec,
  ceilingHeight?: number,
): string[] {
  const issues: string[] = [];
  const coords = [...portal.wallPosition, ...portal.position, ...portal.normal];
  if (!coords.every(Number.isFinite)) issues.push('non-finite coordinate');

  const normalLength = Math.hypot(portal.normal[0], portal.normal[1], portal.normal[2]);
  if (Math.abs(normalLength - 1) > 1e-6) issues.push('normal not unit length');

  const expected = CARDINAL_NORMALS[portal.side];
  if (
    portal.normal[0] !== expected[0] ||
    portal.normal[1] !== expected[1] ||
    portal.normal[2] !== expected[2]
  ) {
    issues.push('normal mismatched to wall side');
  }

  if (!Number.isFinite(portal.width) || !Number.isFinite(portal.height)) {
    issues.push('non-finite aperture dimension');
  } else {
    if (
      portal.width < PORTAL_WIDTH_BOUNDS.min ||
      portal.width > PORTAL_WIDTH_BOUNDS.max
    ) {
      issues.push(`width ${portal.width} outside design envelope`);
    }
    if (
      portal.height < PORTAL_HEIGHT_BOUNDS.min ||
      portal.height > PORTAL_HEIGHT_BOUNDS.max
    ) {
      issues.push(`height ${portal.height} outside design envelope`);
    }
  }

  if (!Number.isFinite(portal.floorY) || portal.floorY < 0) issues.push('invalid floorY');
  if (portal.position[1] < portal.floorY - 1e-6) issues.push('portal centre below floor');
  if (ceilingHeight !== undefined && portal.floorY > ceilingHeight - 0.5) {
    issues.push('floorY above usable ceiling');
  }

  return issues;
}

export interface PortalOverlap<T extends PortalGeometrySpec> {
  a: T;
  b: T;
}

/**
 * Detect two portals on the same wall whose apertures would overlap once
 * carved. Side-by-side portals sharing a wall are spread along the lateral
 * axis; gap below half-widths plus the margin is a collision.
 */
export function findOverlappingPortals<T extends PortalGeometrySpec>(
  portals: readonly T[],
  gapMargin = 0.06,
): PortalOverlap<T>[] {
  const safeMargin = Number.isFinite(gapMargin) && gapMargin >= 0 ? gapMargin : 0;
  const bySide = new Map<PortalSide, T[]>();
  const along = (portal: T) =>
    portal.side === 'north' || portal.side === 'south'
      ? portal.wallPosition[0]
      : portal.wallPosition[2];
  for (const portal of portals) {
    // Corrupt apertures (non-finite width or lateral position) cannot be ranked
    // against a finite gap; drop them from the overlap sweep instead of leaking NaN.
    if (!Number.isFinite(portal.width) || !Number.isFinite(along(portal))) continue;
    const list = bySide.get(portal.side) ?? [];
    list.push(portal);
    bySide.set(portal.side, list);
  }

  const overlaps: PortalOverlap<T>[] = [];
  for (const list of bySide.values()) {
    list.sort((a, b) => along(a) - along(b));
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1];
      const b = list[i];
      const gap = along(b) - along(a);
      const minGap = (a.width + b.width) * 0.5 + safeMargin;
      if (Number.isFinite(gap) && gap < minGap) overlaps.push({ a, b });
    }
  }
  return overlaps;
}
