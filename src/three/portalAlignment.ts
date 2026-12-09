import {
  ZONE_MAP,
  getZoneScaledMetrics,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData';
import {
  DOOR_WALL_THICKNESS,
  computeDoorPortalSpecs,
  type CardinalSide,
  type DoorPortalSpec,
  type FirstPersonState,
  type OpenDoorAperture,
} from './firstPersonController';

export interface AdjacentRoomTransform {
  offset: [number, number, number];
  rotationY: number;
}

/** Outward penetration depth past a doorway's wall plane required to seamlessly promote the adjacent room. */
export const PORTAL_CROSS_DEPTH = DOOR_WALL_THICKNESS * 0.72; // ~0.173m into 0.24m doorway throat

export function normalizeAngle(rad: number): number {
  // Non-finite input would otherwise spin forever on ±Infinity or leak NaN
  // through the rotation math; degrade to the neutral zero heading instead.
  if (!Number.isFinite(rad)) return 0;
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function oppositeCardinalSide(side: CardinalSide): CardinalSide {
  switch (side) {
    case 'north':
      return 'south';
    case 'south':
      return 'north';
    case 'east':
      return 'west';
    case 'west':
      return 'east';
  }
}

/**
 * Converts a doorway's room-local wall-plane position into the local horizontal `u` coordinate
 * of that wall's PlaneGeometry in `buildRoomShell`.
 *
 * Wall PlaneGeometry orientations in `buildRoomShell`:
 * - north (rotY = 0):     local +X -> world +X  => u = +x
 * - south (rotY = π):     local +X -> world -X  => u = -x
 * - east  (rotY = -π/2):  local +X -> world +Z  => u = +z
 * - west  (rotY = +π/2):  local +X -> world -Z  => u = -z
 */
export function worldPointToWallLocalU(
  side: CardinalSide,
  wallPos: readonly [number, number, number],
): number {
  switch (side) {
    case 'north':
      return wallPos[0];
    case 'south':
      return -wallPos[0];
    case 'east':
      return wallPos[2];
    case 'west':
      return -wallPos[2];
  }
}

/**
 * Rotates a 3D vector around the Y axis using Three.js right-handed convention:
 * x' =  x * cos(θ) + z * sin(θ)
 * z' = -x * sin(θ) + z * cos(θ)
 */
export function rotateVecY(
  v: readonly [number, number, number],
  angleY: number,
): [number, number, number] {
  // A non-finite angle would inject NaN through cos/sin; treat it as a zero turn.
  if (!Number.isFinite(angleY)) return [v[0], v[1], v[2]];
  const c = Math.cos(angleY);
  const s = Math.sin(angleY);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}

/**
 * Finds the matching return portal inside `targetZoneId` that connects back to `fromZoneId`.
 * If the destination room only defines a one-way connection, synthesizes a fallback doorway
 * centered on the opposite cardinal wall so every room pair aligns flush portal-to-portal.
 */
export function findMatchingReturnPortal(
  fromZoneId: ZoneId,
  targetZoneId: ZoneId,
  scalePreset: ScalePreset,
  sourcePortal: Pick<DoorPortalSpec, 'side' | 'width' | 'height'>,
  candidatePortals?: readonly DoorPortalSpec[],
): DoorPortalSpec {
  const portals =
    candidatePortals ?? computeDoorPortalSpecs(ZONE_MAP[targetZoneId], scalePreset);

  const exact = portals.find((p) => p.targetZone === fromZoneId);
  if (exact) return exact;

  const opp = oppositeCardinalSide(sourcePortal.side);
  const onOpposite = portals.find((p) => p.side === opp);
  if (onOpposite) return onOpposite;

  if (portals.length > 0) return portals[0];

  // Fallback synthetic return portal on the opposite wall of the destination room
  const m = getZoneScaledMetrics(ZONE_MAP[targetZoneId], scalePreset);
  const halfW = m.width * 0.5;
  const halfD = m.depth * 0.5;
  const inset = 0.24;
  let wallPosition: [number, number, number];
  let position: [number, number, number];
  let normal: [number, number, number];

  if (opp === 'north') {
    wallPosition = [0, 0, -halfD];
    position = [0, 1.15, -halfD + inset];
    normal = [0, 0, 1];
  } else if (opp === 'south') {
    wallPosition = [0, 0, halfD];
    position = [0, 1.15, halfD - inset];
    normal = [0, 0, -1];
  } else if (opp === 'east') {
    wallPosition = [halfW, 0, 0];
    position = [halfW - inset, 1.15, 0];
    normal = [-1, 0, 0];
  } else {
    wallPosition = [-halfW, 0, 0];
    position = [-halfW + inset, 1.15, 0];
    normal = [1, 0, 0];
  }

  return {
    id: `portal-${targetZoneId}-${fromZoneId}-fallback`,
    targetZone: fromZoneId,
    label: `返回 ${fromZoneId} ${ZONE_MAP[fromZoneId].name}`,
    doorType: '鋼製連接門',
    side: opp,
    position,
    wallPosition,
    normal,
    width: sourcePortal.width,
    height: Math.min(sourcePortal.height, Math.max(1.85, m.height - 0.25)),
    floorY: 0,
  };
}

/**
 * Computes the exact rigid transform `{ offset, rotationY }` that mounts Room B directly behind
 * Room A's doorway so that:
 * 1) Room B's rotated inward normal equals `-portalA.normal` (doorways face back-to-back).
 * 2) Room B's doorway wall point aligns flush at `portalA.wallPosition - portalA.normal * wallThickness`.
 * 3) Floor elevations match seamlessly across the threshold.
 */
export function computeAdjacentRoomTransform(
  portalA: Pick<DoorPortalSpec, 'wallPosition' | 'normal'>,
  portalB: Pick<DoorPortalSpec, 'wallPosition' | 'normal'>,
  wallThickness = DOOR_WALL_THICKNESS,
): AdjacentRoomTransform {
  const angleTarget = Math.atan2(-portalA.normal[0], -portalA.normal[2]);
  const angleB = Math.atan2(portalB.normal[0], portalB.normal[2]);
  const rotationY = normalizeAngle(angleTarget - angleB);

  const rotWallB = rotateVecY(portalB.wallPosition, rotationY);
  const targetX = portalA.wallPosition[0] - portalA.normal[0] * wallThickness;
  const targetY = portalA.wallPosition[1];
  const targetZ = portalA.wallPosition[2] - portalA.normal[2] * wallThickness;

  return {
    offset: [targetX - rotWallB[0], targetY - rotWallB[1], targetZ - rotWallB[2]],
    rotationY,
  };
}

/**
 * Converts a point from Room A's frame into Room B's local frame given Room B's transform in Room A.
 * Inverse of `world = offset + RotY(rotationY) * localB`.
 */
export function transformPointToAdjacentLocal(
  point: readonly [number, number, number],
  offset: readonly [number, number, number],
  rotationY: number,
): [number, number, number] {
  const dx = point[0] - offset[0];
  const dy = point[1] - offset[1];
  const dz = point[2] - offset[2];
  return rotateVecY([dx, dy, dz], -rotationY);
}

/**
 * Seamlessly transforms the player's first-person pose from Room A into Room B when crossing
 * an open doorway, preserving exact world camera position and world viewing direction (zero pop).
 */
export function transformPlayerAcrossPortal(
  fpState: FirstPersonState,
  offset: readonly [number, number, number],
  rotationY: number,
): FirstPersonState {
  const [nx, ny, nz] = transformPointToAdjacentLocal(
    [fpState.x, fpState.y, fpState.z],
    offset,
    rotationY,
  );
  return {
    ...fpState,
    x: nx,
    y: ny,
    z: nz,
    yaw: normalizeAngle(fpState.yaw - rotationY),
  };
}

/**
 * Detects whether the player has walked past the wall plane of an open doorway deep enough
 * into the doorway throat to seamlessly promote the connected adjacent room as the active zone.
 */
export function detectPortalThresholdCrossing(
  x: number,
  z: number,
  openApertures: readonly OpenDoorAperture[],
  crossDepth = PORTAL_CROSS_DEPTH,
): OpenDoorAperture | null {
  // Degenerate player coordinates or a corrupt threshold depth must never
  // register a phantom crossing; fall back to "still inside the room". A
  // non-positive penetration depth is also corrupt: it would move the trigger
  // plane inward and let a near-plane step promote the adjacent room early.
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const safeDepth =
    Number.isFinite(crossDepth) && crossDepth > 0 ? crossDepth : PORTAL_CROSS_DEPTH;
  for (const ap of openApertures) {
    const dx = x - ap.wallPosition[0];
    const dz = z - ap.wallPosition[2];
    // Signed depth outward past the wall plane (positive when stepping out of current room)
    const outwardDepth = -(dx * ap.normal[0] + dz * ap.normal[2]);
    if (outwardDepth < safeDepth) continue;

    // Lateral offset along the doorway width
    const lateral =
      ap.side === 'north' || ap.side === 'south'
        ? Math.abs(dx)
        : Math.abs(dz);
    const passHalfW = Math.max(0.32, ap.width * 0.5);
    if (lateral <= passHalfW) {
      return ap;
    }
  }
  return null;
}
