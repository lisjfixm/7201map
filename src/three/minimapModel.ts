import type { ScalePreset, ZoneId } from '../data/laboratoryData';
import type { CardinalSide } from './firstPersonController';
import type { FootstepSurface } from './footstepSystem';

export interface MinimapObstacleRect {
  id?: string;
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface MinimapDoorMarker {
  id: string;
  targetZone: ZoneId;
  side: CardinalSide;
  x: number;
  z: number;
  width: number;
  isOpen: boolean;
}

export interface MinimapPuzzleMarker {
  id: string;
  x: number;
  z: number;
  solved: boolean;
}

export interface ZoneMinimapSnapshot {
  zoneId: ZoneId;
  zoneName: string;
  scalePreset: ScalePreset;
  roomWidth: number;
  roomDepth: number;
  doors: MinimapDoorMarker[];
  obstacles: MinimapObstacleRect[];
  puzzles: MinimapPuzzleMarker[];
}

export interface MinimapPlayerPose {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  surface: FootstepSurface;
}

export interface MinimapProjection {
  viewSize: number;
  padding: number;
  scale: number;
  originX: number;
  originY: number;
  roomRectX: number;
  roomRectY: number;
  roomRectW: number;
  roomRectH: number;
}

/**
 * Test-only feature gate for the Play Mode minimap（「只在測試時生效，正式版將移除該功能。」）.
 * Enabled in development/test builds (`import.meta.env.DEV === true`) or when `?test=1` / `?minimap=1`
 * is explicitly passed in the query string, and automatically disabled in standard production builds.
 */
export function isTestMinimapEnabled(isDev: boolean, search = ''): boolean {
  if (isDev) return true;
  if (!search) return false;
  try {
    const params = new URLSearchParams(search);
    return params.get('test') === '1' || params.get('minimap') === '1';
  } catch {
    return false;
  }
}

/**
 * Computes a uniform aspect-ratio-preserving projection from room local `(x, z)` meters
 * into a square low-fidelity SVG map coordinate system (`0..viewSize`).
 */
export function computeMinimapProjection(
  roomWidth: number,
  roomDepth: number,
  viewSize = 168,
  padding = 22,
): MinimapProjection {
  const finitePositive = (value: number, fallback: number): number =>
    Number.isFinite(value) && value > 0 ? value : fallback;
  const safeW = finitePositive(roomWidth, 1);
  const safeD = finitePositive(roomDepth, 1);
  const safeView = finitePositive(viewSize, 168);
  const safePad = Math.max(0, Math.min(safeView / 2, finitePositive(padding, 22)));
  const inner = Math.max(32, safeView - safePad * 2);
  const scale = Math.min(inner / safeW, inner / safeD);
  const roomRectW = safeW * scale;
  const roomRectH = safeD * scale;
  const originX = safeView * 0.5;
  const originY = safeView * 0.5;

  return {
    viewSize: safeView,
    padding: safePad,
    scale,
    originX,
    originY,
    roomRectX: originX - roomRectW * 0.5,
    roomRectY: originY - roomRectH * 0.5,
    roomRectW,
    roomRectH,
  };
}

/**
 * Maps room-local `(x, z)` coordinates onto the 2D minimap SVG canvas.
 * World `-Z` (North) maps upward (`-Y`), and world `+X` (East) maps right (`+X`).
 */
export function projectWorldToMinimap(
  x: number,
  z: number,
  proj: MinimapProjection,
): { svgX: number; svgY: number } {
  const safeX = Number.isFinite(x) ? x : 0;
  const safeZ = Number.isFinite(z) ? z : 0;
  const rawX = proj.originX + safeX * proj.scale;
  const rawY = proj.originY + safeZ * proj.scale;
  return {
    svgX: Math.max(6, Math.min(proj.viewSize - 6, rawX)),
    svgY: Math.max(6, Math.min(proj.viewSize - 6, rawY)),
  };
}

/**
 * Converts Three.js first-person `yaw` (radians; 0 = North/-Z, +π/2 = West/-X, -π/2 = East/+X)
 * into clockwise SVG rotation degrees where 0° points straight up (North).
 */
export function computePlayerHeadingDeg(yaw: number): number {
  const safeYaw = Number.isFinite(yaw) ? yaw : 0;
  const deg = (-safeYaw * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}
