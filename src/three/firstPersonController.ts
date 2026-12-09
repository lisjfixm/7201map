import type { ScalePreset, ZoneId, ZoneSpec } from '../data/laboratoryData';
import { getZoneScaledMetrics } from '../data/laboratoryData';

export interface RoomWalkBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
  isStairwell: boolean;
  stairTotalRise: number;
}

export type CardinalSide = 'north' | 'south' | 'east' | 'west';

export interface DoorPortalSpec {
  id: string;
  targetZone: ZoneId;
  label: string;
  doorType: string;
  side: CardinalSide;
  /** Interaction center slightly inset inside the room */
  position: [number, number, number];
  /** Exact doorway floor-level center lying on the room's wall plane */
  wallPosition: [number, number, number];
  /** Outward inward-facing unit normal pointing into the room from the wall */
  normal: [number, number, number];
  /** Clear doorway aperture width (m) */
  width: number;
  /** Clear doorway aperture height (m) */
  height: number;
  /** Floor elevation of the doorway sill (m) */
  floorY: number;
}

export interface OpenDoorAperture {
  id: string;
  side: CardinalSide;
  targetZone: ZoneId;
  wallPosition: [number, number, number];
  normal: [number, number, number];
  width: number;
  floorY: number;
}

export interface ObstacleBox2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FirstPersonState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  crouching: boolean;
  bobPhase: number;
  bobOffsetY: number;
  bobOffsetX: number;
  stepAccumulator: number;
  /** Current planar velocity (m/s) used for acceleration / friction smoothing */
  velX?: number;
  velZ?: number;
}

export interface FirstPersonInput {
  /** -1 (backward) to +1 (forward) */
  forward: number;
  /** -1 (left) to +1 (right) */
  right: number;
  sprint: boolean;
  crouch: boolean;
  /** When false, head-bob offsets are held at zero (head-bob disabled). Defaults to true. */
  headBob?: boolean;
  /**
   * OS-level `prefers-reduced-motion: reduce`. When true head-bob / sway is
   * forced to zero regardless of the player's own head-bob switch. The player
   * setting is preserved; this flag only gates the per-frame motion branch.
   * Anything other than the literal `true` degrades to false.
   */
  reducedMotion?: boolean;
}

export interface FirstPersonStepResult {
  nextState: FirstPersonState;
  didFootstep: boolean;
  speed: number;
}

export const PLAYER_RADIUS = 0.42;
export const OBSTACLE_PLAYER_RADIUS = 0.34;
export const STANDING_EYE_HEIGHT = 1.55;
export const CROUCH_EYE_HEIGHT = 1.0;
export const WALK_SPEED = 2.45;
export const SPRINT_SPEED = 4.05;
export const CROUCH_SPEED = 1.45;
export const MAX_PITCH = 1.22; // ~70 deg up/down
export const DOOR_WALL_THICKNESS = 0.24;
/** Base mouse-look radians per pixel; multiplied by the caller's sensitivity scale. */
export const BASE_LOOK_SENSITIVITY = 0.0024;

/**
 * Resolve the planar speed limit (m/s) for the current input state. Pure:
 * crouch takes priority over sprint, so a crouched player cannot outrun the
 * crouch speed even while the sprint modifier is held.
 */
export function resolveMoveSpeed(input: FirstPersonInput): number {
  if (input.crouch) return CROUCH_SPEED;
  if (input.sprint) return SPRINT_SPEED;
  return WALK_SPEED;
}

/**
 * Pure gate deciding whether head-bob motion may run this frame. The OS
 * reduced-motion flag takes priority and forces bob to zero; it does not
 * overwrite the player's stored head-bob switch, only the per-frame branch.
 * A non-boolean / missing reduced-motion value degrades to false (motion keeps
 * the player's own switch).
 */
export function resolveHeadBobEnabled(
  headBob: boolean | undefined,
  reducedMotion: boolean | undefined,
): boolean {
  if (reducedMotion === true) return false;
  return headBob !== false;
}

/**
 * Pure yaw/pitch look-delta application. Negative dx turns left (+yaw convention matches the
 * controller's forward vector); pitch is clamped to MAX_PITCH.
 */
export function applyLookDelta(
  yaw: number,
  pitch: number,
  dx: number,
  dy: number,
  sensitivity: number,
): { yaw: number; pitch: number } {
  const s = Number.isFinite(sensitivity) ? Math.max(0, sensitivity) : 0;
  // Non-finite look deltas must not poison the heading; treat them as zero.
  const safeDx = Number.isFinite(dx) ? dx : 0;
  const safeDy = Number.isFinite(dy) ? dy : 0;
  const safeYaw = Number.isFinite(yaw) ? yaw : 0;
  const safePitch = Number.isFinite(pitch) ? pitch : 0;
  return {
    yaw: safeYaw - safeDx * s,
    pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, safePitch - safeDy * s)),
  };
}

/**
 * Computes walkable inner room bounds for a given zone and scale preset, keeping the player
 * cleanly inside the room shell so they never clip through backface-culled walls.
 */
export function computeRoomWalkBounds(
  zone: ZoneSpec,
  scalePreset: ScalePreset,
): RoomWalkBounds {
  const m = getZoneScaledMetrics(zone, scalePreset);
  const safeW = Number.isFinite(m.width) && m.width > 0 ? m.width : 4;
  const safeD = Number.isFinite(m.depth) && m.depth > 0 ? m.depth : 4;
  const safeH = Number.isFinite(m.height) && m.height > 0 ? m.height : 2.6;
  const halfW = Math.max(0.55, safeW * 0.5 - PLAYER_RADIUS);
  const halfD = Math.max(0.55, safeD * 0.5 - PLAYER_RADIUS);

  const isStairwell = zone.id === 'Z03';
  const stairTotalRise = isStairwell
    ? scalePreset === 'F0'
      ? 2.2
      : scalePreset === 'A'
        ? 4.2
        : scalePreset === 'B'
          ? 8.4
          : 16.5
    : 0;

  return {
    minX: -halfW,
    maxX: halfW,
    minZ: -halfD,
    maxZ: halfD,
    floorY: 0,
    ceilingY: Math.max(2.2, safeH),
    isStairwell,
    stairTotalRise,
  };
}

/**
 * Computes walkable floor elevation at (x, z). Flat 0 for standard rooms,
 * smooth linear climb along -Z for Z03 stairwell.
 */
export function sampleFloorElevation(
  x: number,
  z: number,
  bounds: RoomWalkBounds,
): number {
  const b = normalizeRoomBounds(bounds);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return b.floorY;
  if (!b.isStairwell || b.stairTotalRise <= 0) {
    return b.floorY;
  }
  const span = Math.max(0.5, b.maxZ - b.minZ);
  const progress = Math.max(0, Math.min(1, (b.maxZ - z) / span));
  return b.floorY + progress * b.stairTotalRise;
}

/** True only when the obstacle box carries finite, non-degenerate planar coordinates. */
function isFiniteObstacle(box: ObstacleBox2D): boolean {
  return (
    Number.isFinite(box.minX) &&
    Number.isFinite(box.maxX) &&
    Number.isFinite(box.minZ) &&
    Number.isFinite(box.maxZ) &&
    box.minX <= box.maxX &&
    box.minZ <= box.maxZ
  );
}

interface NormalizedBounds extends RoomWalkBounds {}

/**
 * Defensively normalize walk bounds: replace non-finite fields with safe fallbacks and swap
 * inverted min/max pairs so a degenerate shell can never feed NaN through the clamps.
 */
function normalizeRoomBounds(bounds: RoomWalkBounds): NormalizedBounds {
  const num = (v: number, fallback: number): number => (Number.isFinite(v) ? v : fallback);
  let minX = num(bounds.minX, 0);
  let maxX = num(bounds.maxX, 0);
  let minZ = num(bounds.minZ, 0);
  let maxZ = num(bounds.maxZ, 0);
  if (minX > maxX) {
    const t = minX;
    minX = maxX;
    maxX = t;
  }
  if (minZ > maxZ) {
    const t = minZ;
    minZ = maxZ;
    maxZ = t;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    floorY: num(bounds.floorY, 0),
    ceilingY: num(bounds.ceilingY, 2.2),
    isStairwell: Boolean(bounds.isStairwell),
    stairTotalRise: num(bounds.stairTotalRise, 0),
  };
}

/**
 * Resolves planar circle-vs-AABB collisions against solid interior furniture/cabinets
 * so the player slides cleanly along faces and cannot clip inside closed or opened cabinets.
 */
export function resolveObstacleCollisions(
  x: number,
  z: number,
  obstacles: readonly ObstacleBox2D[],
  radius = OBSTACLE_PLAYER_RADIUS,
): { x: number; z: number } {
  let rx = Number.isFinite(x) ? x : 0;
  let rz = Number.isFinite(z) ? z : 0;
  const r = Number.isFinite(radius) && radius > 0 ? radius : OBSTACLE_PLAYER_RADIUS;
  const rSq = r * r;

  for (let pass = 0; pass < 3; pass++) {
    let adjusted = false;
    for (const box of obstacles) {
      if (!isFiniteObstacle(box)) continue;
      const cx = Math.max(box.minX, Math.min(box.maxX, rx));
      const cz = Math.max(box.minZ, Math.min(box.maxZ, rz));
      const dx = rx - cx;
      const dz = rz - cz;
      const distSq = dx * dx + dz * dz;

      if (distSq > 1e-8 && distSq < rSq) {
        const dist = Math.sqrt(distSq);
        const push = r - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
        adjusted = true;
      } else if (distSq <= 1e-8) {
        // Player center is inside the box (e.g. cabinet opened right in front of them): eject via nearest face
        const dLeft = rx - box.minX;
        const dRight = box.maxX - rx;
        const dNorth = rz - box.minZ;
        const dSouth = box.maxZ - rz;
        const minPen = Math.min(dLeft, dRight, dNorth, dSouth);
        if (minPen === dLeft) {
          rx = box.minX - r;
        } else if (minPen === dRight) {
          rx = box.maxX + r;
        } else if (minPen === dNorth) {
          rz = box.minZ - r;
        } else {
          rz = box.maxZ + r;
        }
        adjusted = true;
      }
    }
    if (!adjusted) break;
  }

  return { x: rx, z: rz };
}

function clampToRoomShellOnly(
  x: number,
  z: number,
  bounds: NormalizedBounds,
  openApertures: readonly OpenDoorAperture[],
): { x: number; z: number } {
  const maxThroughDepth = DOOR_WALL_THICKNESS + 0.55;

  for (const ap of openApertures) {
    const [awx, , awz] = ap.wallPosition;
    if (!Number.isFinite(awx) || !Number.isFinite(awz) || !Number.isFinite(ap.width)) continue;
    const passHalfW = Math.max(0.3, ap.width * 0.5 - 0.12);
    const funnelHalfW = ap.width * 0.5 + 0.3;
    if (ap.side === 'north') {
      const cx = ap.wallPosition[0];
      const wallZ = ap.wallPosition[2];
      if (z < bounds.minZ + 0.08 && Math.abs(x - cx) <= funnelHalfW) {
        const clampedX = Math.max(cx - passHalfW, Math.min(cx + passHalfW, x));
        return {
          x: z < bounds.minZ ? clampedX : x + (clampedX - x) * 0.35,
          z: Math.max(wallZ - maxThroughDepth, Math.min(bounds.maxZ, z)),
        };
      }
    } else if (ap.side === 'south') {
      const cx = ap.wallPosition[0];
      const wallZ = ap.wallPosition[2];
      if (z > bounds.maxZ - 0.08 && Math.abs(x - cx) <= funnelHalfW) {
        const clampedX = Math.max(cx - passHalfW, Math.min(cx + passHalfW, x));
        return {
          x: z > bounds.maxZ ? clampedX : x + (clampedX - x) * 0.35,
          z: Math.min(wallZ + maxThroughDepth, Math.max(bounds.minZ, z)),
        };
      }
    } else if (ap.side === 'east') {
      const wallX = ap.wallPosition[0];
      const cz = ap.wallPosition[2];
      if (x > bounds.maxX - 0.08 && Math.abs(z - cz) <= funnelHalfW) {
        const clampedZ = Math.max(cz - passHalfW, Math.min(cz + passHalfW, z));
        return {
          x: Math.min(wallX + maxThroughDepth, Math.max(bounds.minX, x)),
          z: x > bounds.maxX ? clampedZ : z + (clampedZ - z) * 0.35,
        };
      }
    } else if (ap.side === 'west') {
      const wallX = ap.wallPosition[0];
      const cz = ap.wallPosition[2];
      if (x < bounds.minX + 0.08 && Math.abs(z - cz) <= funnelHalfW) {
        const clampedZ = Math.max(cz - passHalfW, Math.min(cz + passHalfW, z));
        return {
          x: Math.max(wallX - maxThroughDepth, Math.min(bounds.maxX, x)),
          z: x < bounds.minX ? clampedZ : z + (clampedZ - z) * 0.35,
        };
      }
    }
  }

  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  };
}

/**
 * Clamps horizontal player position inside the room's inner collision bounds and outside
 * solid interior obstacle boxes, while carving navigable corridors through open doorways.
 */
export function clampToWalkBounds(
  x: number,
  z: number,
  bounds: RoomWalkBounds,
  openApertures: readonly OpenDoorAperture[] = [],
  obstacles: readonly ObstacleBox2D[] = [],
): { x: number; z: number } {
  const b = normalizeRoomBounds(bounds);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const px = Number.isFinite(x) ? x : cx;
  const pz = Number.isFinite(z) ? z : cz;
  let hasFiniteObstacle = false;
  for (const box of obstacles) {
    if (isFiniteObstacle(box)) {
      hasFiniteObstacle = true;
      break;
    }
  }
  let pos = resolveObstacleCollisions(px, pz, obstacles);
  pos = clampToRoomShellOnly(pos.x, pos.z, b, openApertures);
  if (hasFiniteObstacle) {
    pos = resolveObstacleCollisions(pos.x, pos.z, obstacles);
    pos = clampToRoomShellOnly(pos.x, pos.z, b, openApertures);
  }
  return pos;
}

function inferDoorSide(label: string, index: number): CardinalSide {
  if (/北|盡頭|上端|前行|主廳/.test(label)) return 'north';
  if (/南|下端|回望|返程|返回/.test(label)) return 'south';
  if (/東|右|爬梯|合金門|閘門|傳遞窗/.test(label)) return 'east';
  if (/西|左|缺口|櫃間|入口|側門/.test(label)) return 'west';
  const fallback: CardinalSide[] = ['north', 'east', 'west', 'south'];
  return fallback[index % fallback.length];
}

/**
 * Generates grounded 3D doorway portal positions along the room's walls for every navigable
 * connection in Table 2.2 so players in first-person mode can open doors and walk directly through.
 */
export function computeDoorPortalSpecs(
  zone: ZoneSpec,
  scalePreset: ScalePreset,
): DoorPortalSpec[] {
  if (zone.id === 'Z00') return [];
  const m = getZoneScaledMetrics(zone, scalePreset);
  const halfW = m.width * 0.5;
  const halfD = m.depth * 0.5;
  const wallInset = 0.24;
  const defaultDoorW = Math.min(1.04, Math.max(0.84, Math.min(m.width, m.depth) * 0.44));
  const defaultDoorH = Math.min(2.15, Math.max(1.9, m.height - 0.35));

  const navigable = zone.connections.filter(
    (c): c is typeof c & { targetId: ZoneId } => c.targetId !== null && c.targetId !== 'Z00',
  );

  // Group by cardinal side to space multiple doors cleanly along the same wall
  const sideBuckets: Record<CardinalSide, typeof navigable> = {
    north: [],
    south: [],
    east: [],
    west: [],
  };

  const resolveDoorSide = (zoneId: ZoneId, targetId: ZoneId, label: string, idx: number): CardinalSide => {
    // Explicit architectural room-layout overrides so every portal aligns with hand-crafted doors & open wall spans
    if (zoneId === 'Z01' && targetId === 'Z02') return 'north';
    if (zoneId === 'Z02') {
      if (targetId === 'Z01') return 'west';
      if (targetId === 'Z22') return 'south';
      if (targetId === 'Z32') return 'south';
      if (targetId === 'Z06') return 'north';
      if (targetId === 'Z03') return 'east';
    }
    if (zoneId === 'Z03') {
      if (targetId === 'Z02') return 'south';
      if (targetId === 'Z04') return scalePreset === 'F0' ? 'north' : 'south';
    }
    if (zoneId === 'Z04') {
      if (targetId === 'Z05') return 'east';
      if (targetId === 'Z03') return 'west';
      if (targetId === 'Z28') return 'south'; // Behind reception counter (clear of SW jammed elevator!)
      if (targetId === 'Z30') return 'north'; // North-east wall to Z30 Security Guard Post
    }
    if (zoneId === 'Z05') {
      if (targetId === 'Z04') return 'west';
      if (targetId === 'Z31') return 'north'; // North-east span to Z31 Mailbox & Bulletin Corridor
    }
    if (zoneId === 'Z06') {
      if (targetId === 'Z02') return 'west';
      if (targetId === 'Z22') return 'south';
      if (targetId === 'Z07') return 'east';
    }
    if (zoneId === 'Z07') {
      if (targetId === 'Z09') return 'north';
      if (targetId === 'Z10') return 'east';
      if (targetId === 'Z08') return 'west';
      if (targetId === 'Z06') return 'south';
    }
    if (zoneId === 'Z08') {
      if (targetId === 'Z07') return 'south';
      if (targetId === 'Z23') return 'north';
    }
    if (zoneId === 'Z09' && targetId === 'Z07') return 'south'; // Matches Z09 wooden door beside observation window
    if (zoneId === 'Z11') {
      if (targetId === 'Z10') return 'west';
      if (targetId === 'Z13') return 'north'; // Matches Z11 hand-crafted acoustic sideDoor
      if (targetId === 'Z14') return 'east';  // Matches Z11 hand-crafted endAirlock
      if (targetId === 'Z12') return 'south'; // Matches Z11 south dark alcove recess
    }
    if (zoneId === 'Z12' && targetId === 'Z11') return 'north';
    if (zoneId === 'Z13') {
      if (targetId === 'Z11') return 'north';
      if (targetId === 'Z24') return 'east';
    }
    if (zoneId === 'Z14') {
      if (targetId === 'Z11') return 'north'; // Matches innerDoor
      if (targetId === 'Z15') return 'south'; // Matches outerDoor
    }
    if (zoneId === 'Z15') {
      if (targetId === 'Z14') return 'west';
      if (targetId === 'Z16') return 'east';  // Matches slidePrep
      if (targetId === 'Z17') return 'east';  // Matches slideCold
      if (targetId === 'Z25') return 'north';
    }
    if (zoneId === 'Z16') {
      if (targetId === 'Z15') return 'west';  // Matches Z16 sliding door
      if (targetId === 'Z26') return 'south'; // Clear of 3.8m east stainless workbench
    }
    if (zoneId === 'Z19') {
      if (targetId === 'Z18') return 'west';
      if (targetId === 'Z20') return 'east';  // Matches far-east stone arch
    }
    if (zoneId === 'Z20') {
      if (targetId === 'Z19') return 'south'; // Matches carved stone arch at +Z
      if (targetId === 'Z01') return 'east';
      if (targetId === 'Z21') return 'west';
    }
    if (zoneId === 'Z21') {
      if (targetId === 'Z29') return 'north'; // Matches choiceDoor
      if (targetId === 'Z20') return 'south'; // Clean mirror-free south end wall
    }
    if (zoneId === 'Z22') {
      if (targetId === 'Z06') return 'south'; // Matches Z22 airlock southDoor
      if (targetId === 'Z02') return 'west';
    }
    if (zoneId === 'Z23') {
      if (targetId === 'Z07') return 'south'; // Clear of 3.75m north archive drawers
      if (targetId === 'Z08') return 'west';
    }
    if (zoneId === 'Z25') {
      if (targetId === 'Z15') return 'west';
      if (targetId === 'Z26') return 'south'; // Clear of east 2.2m shelf
    }
    if (zoneId === 'Z26') {
      if (targetId === 'Z16') return 'west';
      if (targetId === 'Z15') return 'north'; // Clear of east pass-through window
    }
    if (zoneId === 'Z27' && targetId === 'Z18') return 'south'; // Clear of east control cabinet
    if (zoneId === 'Z28' && targetId === 'Z04') return 'south'; // Clear of north wall valve badges
    if (zoneId === 'Z29') {
      if (targetId === 'Z21') return 'west';
      if (targetId === 'Z20') return 'east';  // Matches Z29 monumental east double door
    }
    if (zoneId === 'Z30' && targetId === 'Z04') return 'south';
    if (zoneId === 'Z31' && targetId === 'Z05') return 'west';
    if (zoneId === 'Z32' && targetId === 'Z02') return 'south';
    return inferDoorSide(label, idx);
  };

  navigable.forEach((conn, idx) => {
    const side = resolveDoorSide(zone.id, conn.targetId, conn.label, idx);
    sideBuckets[side].push(conn);
  });

  // Z20 is a regular octagon of circumradius 5.1m -> cardinal wall apothem = 5.1 * cos(pi/8) ≈ 4.7118m
  const octApothem = zone.id === 'Z20' ? 5.1 * Math.cos(Math.PI / 8) : null;
  const effHalfW = octApothem ?? halfW;
  const effHalfD = octApothem ?? halfD;

  const portals: DoorPortalSpec[] = [];
  const addFromBucket = (side: CardinalSide) => {
    const items = sideBuckets[side];
    const count = items.length;
    items.forEach((conn, i) => {
      // Spread evenly within inner wall span if multiple doors share a wall
      const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * 1.1;
      let px = 0;
      let pz = 0;
      let wallX = 0;
      let wallZ = 0;
      let normal: [number, number, number] = [0, 0, 1];
      let doorW = defaultDoorW;

      // Exact anchors matching hand-crafted room architecture & avoiding wall-mounted fixtures
      if (zone.id === 'Z01' && conn.targetId === 'Z02') {
        wallX = scalePreset === 'F0' ? 0.95 : Math.min(effHalfW - 0.85, 0.95);
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
        doorW = 0.98;
      } else if (zone.id === 'Z02' && conn.targetId === 'Z01') {
        wallX = -effHalfW;
        wallZ = 0;
        px = -effHalfW + wallInset;
        pz = 0;
        normal = [1, 0, 0];
        doorW = 0.98;
      } else if (zone.id === 'Z02' && conn.targetId === 'Z22') {
        wallX = scalePreset === 'F0' ? -6.8 : -effHalfW * 0.65;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z02' && conn.targetId === 'Z32') {
        wallX = scalePreset === 'F0' ? 4.0 : effHalfW * 0.44;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z02' && conn.targetId === 'Z06') {
        wallX = scalePreset === 'F0' ? -0.3 : 0;
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
        doorW = 0.88;
      } else if (zone.id === 'Z03' && scalePreset !== 'F0' && conn.targetId === 'Z04') {
        wallX = 0.99;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z03' && scalePreset !== 'F0' && conn.targetId === 'Z02') {
        wallX = -0.99;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z04' && conn.targetId === 'Z05') {
        wallX = effHalfW;
        wallZ = Math.min(effHalfD - 1.0, 2.1); // Clear of east welded exit gate at z = -1.6
        px = effHalfW - wallInset;
        pz = wallZ;
        normal = [-1, 0, 0];
      } else if (zone.id === 'Z04' && conn.targetId === 'Z03') {
        wallX = -effHalfW;
        wallZ = -Math.min(effHalfD - 1.0, 2.2); // Clear of SW jammed elevator doors
        px = -effHalfW + wallInset;
        pz = wallZ;
        normal = [1, 0, 0];
      } else if (zone.id === 'Z04' && conn.targetId === 'Z28') {
        wallX = -0.8;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
      } else if (zone.id === 'Z04' && conn.targetId === 'Z30') {
        wallX = scalePreset === 'F0' ? 3.2 : Math.min(effHalfW - 1.2, 3.2);
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
        doorW = 0.95;
      } else if (zone.id === 'Z05' && conn.targetId === 'Z31') {
        wallX = scalePreset === 'F0' ? 7.6 : effHalfW * 0.65;
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
        doorW = 0.95;
      } else if (zone.id === 'Z30' && conn.targetId === 'Z04') {
        wallX = -0.35;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z31' && conn.targetId === 'Z05') {
        wallX = -effHalfW;
        wallZ = 0;
        px = -effHalfW + wallInset;
        pz = 0;
        normal = [1, 0, 0];
        doorW = 0.95;
      } else if (zone.id === 'Z32' && conn.targetId === 'Z02') {
        wallX = -0.4;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.95;
      } else if (zone.id === 'Z06' && conn.targetId === 'Z22') {
        wallX = 1.45;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
        doorW = 0.84;
      } else if (zone.id === 'Z06' && (conn.targetId === 'Z02' || conn.targetId === 'Z07')) {
        wallX = conn.targetId === 'Z02' ? -effHalfW : effHalfW;
        wallZ = 0;
        px = conn.targetId === 'Z02' ? -effHalfW + wallInset : effHalfW - wallInset;
        pz = 0;
        normal = conn.targetId === 'Z02' ? [1, 0, 0] : [-1, 0, 0];
        doorW = 0.82;
      } else if (zone.id === 'Z07' && conn.targetId === 'Z09') {
        wallX = scalePreset === 'F0' ? -1.5 : 0;
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
      } else if (zone.id === 'Z07' && conn.targetId === 'Z10') {
        wallX = effHalfW;
        wallZ = scalePreset === 'F0' ? 0.2 : 0;
        px = effHalfW - wallInset;
        pz = wallZ;
        normal = [-1, 0, 0];
      } else if (zone.id === 'Z09' && conn.targetId === 'Z07') {
        wallX = -1.9;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
      } else if (zone.id === 'Z11' && conn.targetId === 'Z13') {
        wallX = scalePreset === 'F0' ? 0.2 : 0;
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
      } else if (zone.id === 'Z11' && conn.targetId === 'Z12') {
        wallX = scalePreset === 'F0' ? -8.0 : -effHalfW * 0.45;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
      } else if (zone.id === 'Z15' && conn.targetId === 'Z16') {
        wallX = effHalfW;
        wallZ = scalePreset === 'F0' ? -2.6 : -2.8;
        px = effHalfW - wallInset;
        pz = wallZ;
        normal = [-1, 0, 0];
      } else if (zone.id === 'Z15' && conn.targetId === 'Z17') {
        wallX = effHalfW;
        wallZ = scalePreset === 'F0' ? 2.6 : 2.8;
        px = effHalfW - wallInset;
        pz = wallZ;
        normal = [-1, 0, 0];
      } else if (zone.id === 'Z16' && conn.targetId === 'Z15') {
        wallX = -effHalfW;
        wallZ = scalePreset === 'F0' ? 0.4 : 0;
        px = -effHalfW + wallInset;
        pz = wallZ;
        normal = [1, 0, 0];
      } else if (zone.id === 'Z16' && conn.targetId === 'Z26') {
        wallX = -0.85;
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
      } else if (zone.id === 'Z22' && conn.targetId === 'Z02') {
        wallX = -effHalfW;
        wallZ = 1.45; // Clear of west gauge board at z = -0.35 (span -1.33..+0.63)
        px = -effHalfW + wallInset;
        pz = wallZ;
        normal = [1, 0, 0];
      } else if (zone.id === 'Z23' && conn.targetId === 'Z08') {
        wallX = -effHalfW;
        wallZ = 0.65;
        px = -effHalfW + wallInset;
        pz = wallZ;
        normal = [1, 0, 0];
      } else if (side === 'north') {
        wallX = Math.max(-effHalfW + 0.72, Math.min(effHalfW - 0.72, t * effHalfW));
        wallZ = -effHalfD;
        px = wallX;
        pz = -effHalfD + wallInset;
        normal = [0, 0, 1];
      } else if (side === 'south') {
        wallX = Math.max(-effHalfW + 0.72, Math.min(effHalfW - 0.72, t * effHalfW));
        wallZ = effHalfD;
        px = wallX;
        pz = effHalfD - wallInset;
        normal = [0, 0, -1];
      } else if (side === 'east') {
        wallX = effHalfW;
        wallZ = Math.max(-effHalfD + 0.72, Math.min(effHalfD - 0.72, t * effHalfD));
        px = effHalfW - wallInset;
        pz = wallZ;
        normal = [-1, 0, 0];
      } else {
        wallX = -effHalfW;
        wallZ = Math.max(-effHalfD + 0.72, Math.min(effHalfD - 0.72, t * effHalfD));
        px = -effHalfW + wallInset;
        pz = wallZ;
        normal = [1, 0, 0];
      }

      const floorY =
        zone.id === 'Z03' && conn.targetId === 'Z04'
          ? scalePreset === 'F0'
            ? 2.16
            : computeRoomWalkBounds(zone, scalePreset).stairTotalRise
          : 0;
      const doorH = Math.min(defaultDoorH, Math.max(1.85, m.height - floorY - 0.25));

      portals.push({
        id: `portal-${zone.id}-${conn.targetId}-${i}`,
        targetZone: conn.targetId,
        label: conn.label,
        doorType: conn.doorType,
        side,
        position: [px, floorY + Math.min(1.15, doorH * 0.52), pz],
        wallPosition: [wallX, floorY, wallZ],
        normal,
        width: doorW,
        height: doorH,
        floorY,
      });
    });
  };

  addFromBucket('north');
  addFromBucket('east');
  addFromBucket('west');
  addFromBucket('south');

  return portals;
}

/**
 * Pure deterministic first-person movement, wall clamping (with open-doorway pass-through),
 * crouch eye-height damping, head-bobbing, and footstep cadence step function.
 */
export function stepFirstPersonMotion(
  state: FirstPersonState,
  input: FirstPersonInput,
  bounds: RoomWalkBounds,
  dt: number,
  openApertures: readonly OpenDoorAperture[] = [],
  obstacles: readonly ObstacleBox2D[] = [],
): FirstPersonStepResult {
  const b = normalizeRoomBounds(bounds);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const safeDt = Number.isFinite(dt) ? Math.max(0.001, Math.min(0.1, dt)) : 0.05;

  // Defensive state normalization: non-finite position / velocity / look fall back to the
  // bounds center (or a safe zero baseline) so a corrupted frame cannot poison the sim.
  const x0 = Number.isFinite(state.x) ? state.x : cx;
  const z0 = Number.isFinite(state.z) ? state.z : cz;
  const y0 = Number.isFinite(state.y) ? state.y : b.floorY + STANDING_EYE_HEIGHT;
  const yaw0 = Number.isFinite(state.yaw) ? state.yaw : 0;
  const pitch0 = Number.isFinite(state.pitch) ? state.pitch : 0;
  const prevVelX = Number.isFinite(state.velX ?? 0) ? (state.velX ?? 0) : 0;
  const prevVelZ = Number.isFinite(state.velZ ?? 0) ? (state.velZ ?? 0) : 0;
  const bobPhase0 = Number.isFinite(state.bobPhase) ? state.bobPhase : 0;
  const bobOffsetY0 = Number.isFinite(state.bobOffsetY) ? state.bobOffsetY : 0;
  const bobOffsetX0 = Number.isFinite(state.bobOffsetX) ? state.bobOffsetX : 0;
  const stepAccum0 = Number.isFinite(state.stepAccumulator) ? state.stepAccumulator : 0;
  const clampedPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch0));

  // Normalize planar move input; non-finite input components are treated as zero.
  const fwdRaw = Number.isFinite(input.forward) ? input.forward : 0;
  const rightRaw = Number.isFinite(input.right) ? input.right : 0;
  let fwd = fwdRaw;
  let right = rightRaw;
  const mag = Math.hypot(fwd, right);
  if (mag > 1) {
    fwd /= mag;
    right /= mag;
  }
  const inputScale = Math.min(1, mag);

  const speedLimit = resolveMoveSpeed(input);

  // Forward unit vector in Three.js Y-up right-handed coords (yaw=0 looks along -Z)
  const sinY = Math.sin(yaw0);
  const cosY = Math.cos(yaw0);
  const dirX = -sinY * fwd + cosY * right;
  const dirZ = -cosY * fwd - sinY * right;

  // Target planar velocity; accel/decel ease toward it so starting/stopping and
  // walk/sprint transitions feel smooth instead of snapping to full speed.
  const hasInput = mag > 0.01;
  const targetVelX = dirX * speedLimit * inputScale;
  const targetVelZ = dirZ * speedLimit * inputScale;
  const responseK = 1 - Math.exp(-(hasInput ? 9.0 : 12.0) * safeDt);
  let velX = prevVelX + (targetVelX - prevVelX) * responseK;
  let velZ = prevVelZ + (targetVelZ - prevVelZ) * responseK;
  if (!hasInput) {
    // Friction settles any residual drift to a full stop
    const stopK = 1 - Math.exp(-12 * safeDt);
    velX = prevVelX * (1 - stopK);
    velZ = prevVelZ * (1 - stopK);
  }
  if (!Number.isFinite(velX)) velX = 0;
  if (!Number.isFinite(velZ)) velZ = 0;

  const moveDist = Math.hypot(velX, velZ) * safeDt;
  const rawX = x0 + velX * safeDt;
  const rawZ = z0 + velZ * safeDt;

  const clamped = clampToWalkBounds(rawX, rawZ, b, openApertures, obstacles);
  const actualDist = Math.hypot(clamped.x - x0, clamped.z - z0);
  const actualSpeed = actualDist / safeDt;

  const floorY = sampleFloorElevation(clamped.x, clamped.z, b);
  const targetEyeH = Math.min(
    b.ceilingY - 0.35,
    input.crouch ? CROUCH_EYE_HEIGHT : STANDING_EYE_HEIGHT,
  );
  const targetY = floorY + targetEyeH;

  // Smooth exponential approach for crouch / stairs elevation
  const blend = 1 - Math.exp(-11 * safeDt);
  const nextY = y0 + (targetY - y0) * blend;

  // Natural survival-horror head-bobbing + footstep cadence
  let bobPhase = bobPhase0;
  let bobOffsetY = bobOffsetY0;
  let bobOffsetX = bobOffsetX0;
  let stepAccumulator = stepAccum0;
  let didFootstep = false;

  const bobEnabled = resolveHeadBobEnabled(input.headBob, input.reducedMotion);

  if (!bobEnabled) {
    // Head-bob disabled (player switch or OS reduced motion): hold offsets at
    // zero, keep the phase so re-enabling continues smoothly.
    bobOffsetY = 0;
    bobOffsetX = 0;
  } else if (actualDist > 0.002 && moveDist > 0.001) {
    const strideLen = input.crouch ? 0.95 : input.sprint ? 1.48 : 1.18;
    const bobRate = input.crouch ? 6.5 : input.sprint ? 12.2 : 8.6;
    const bobAmpY = input.crouch ? 0.022 : input.sprint ? 0.052 : 0.034;
    const bobAmpX = input.crouch ? 0.012 : input.sprint ? 0.028 : 0.018;

    bobPhase += safeDt * bobRate;
    bobOffsetY = Math.sin(bobPhase * 2) * bobAmpY;
    bobOffsetX = Math.cos(bobPhase) * bobAmpX;
    stepAccumulator += actualDist;
    if (stepAccumulator >= strideLen) {
      stepAccumulator -= strideLen;
      didFootstep = true;
    }
  } else {
    const idleDamp = 1 - Math.exp(-10 * safeDt);
    bobOffsetY += (0 - bobOffsetY) * idleDamp;
    bobOffsetX += (0 - bobOffsetX) * idleDamp;
  }

  return {
    nextState: {
      x: clamped.x,
      y: nextY,
      z: clamped.z,
      yaw: yaw0,
      pitch: clampedPitch,
      crouching: input.crouch,
      bobPhase,
      bobOffsetY,
      bobOffsetX,
      stepAccumulator,
      velX,
      velZ,
    },
    didFootstep,
    speed: actualSpeed,
  };
}

/**
 * Finds the best door portal within interaction reach that the player is generally looking toward.
 */
export function findNearestPortalInReach(
  playerPos: [number, number, number],
  lookDir: [number, number, number],
  portals: DoorPortalSpec[],
  maxDistance = 2.35,
): DoorPortalSpec | null {
  const posFinite = playerPos.every((v) => Number.isFinite(v));
  const dirFinite = lookDir.every((v) => Number.isFinite(v));
  const safeMax = Number.isFinite(maxDistance) && maxDistance > 0 ? maxDistance : 2.35;
  if (!posFinite || !dirFinite) return null;

  let best: DoorPortalSpec | null = null;
  let bestScore = Infinity;

  for (const portal of portals) {
    if (!portal.position.every((v) => Number.isFinite(v))) continue;
    const dx = portal.position[0] - playerPos[0];
    const dy = portal.position[1] - playerPos[1];
    const dz = portal.position[2] - playerPos[2];
    const dist = Math.hypot(dx, dy * 0.5, dz);
    if (!Number.isFinite(dist) || dist > safeMax) continue;

    const inv = dist > 0.001 ? 1 / dist : 1;
    const dot = (dx * lookDir[0] + dz * lookDir[2]) * inv;
    // Must be roughly facing the doorway (within ~65 deg) or standing right beside it (< 1.1m)
    if (!Number.isFinite(dot) || (dot < 0.35 && dist > 1.1)) continue;

    const score = dist - dot * 0.65;
    if (score < bestScore) {
      bestScore = score;
      best = portal;
    }
  }

  return best;
}

/**
 * Computes initial yaw and pitch from a camera position looking at a target point.
 */
export function computeYawPitchFromLook(
  pos: [number, number, number],
  target: [number, number, number],
): { yaw: number; pitch: number } {
  const posFinite = pos.every((v) => Number.isFinite(v));
  const targetFinite = target.every((v) => Number.isFinite(v));
  if (!posFinite || !targetFinite) return { yaw: 0, pitch: 0 };
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const horiz = Math.max(0.0001, Math.hypot(dx, dz));
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, horiz)));
  return { yaw, pitch };
}
