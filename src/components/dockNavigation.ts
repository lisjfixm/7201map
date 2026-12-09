/**
 * Pure directory / route navigation helpers for the control dock.
 *
 * Both the zone floor grouping and the main-route prev/next wrap operate on
 * plain zone data with no DOM or renderer dependency, so they can be exercised
 * headless and reused by the studio dock, the keyboard shortcut handler and any
 * future route breadcrumb.
 */

import {
  FLOOR_META,
  MAIN_ROUTE_ORDER,
  type FloorKey,
  type ZoneId,
  type ZoneSpec,
} from '../data/laboratoryData';

/** Floor order used by the architectural directory (blueprint first, loop last). */
export const FLOOR_ORDER: FloorKey[] = [
  'PLAN',
  'B0',
  'B1',
  'B2',
  'B3',
  'B4',
  'B5',
  'LOOP5',
];

export interface FloorZoneGroup {
  floor: FloorKey;
  meta: (typeof FLOOR_META)[FloorKey];
  items: ZoneSpec[];
}

/**
 * Group zones by floor in the canonical directory order. Floors with no zones
 * still appear (with an empty list) so the directory layout stays stable.
 */
export function groupZonesByFloor(zones: readonly ZoneSpec[] | null | undefined): FloorZoneGroup[] {
  const safeZones: readonly ZoneSpec[] = Array.isArray(zones) ? zones : [];
  return FLOOR_ORDER.map((floor) => ({
    floor,
    meta: FLOOR_META[floor],
    items: safeZones.filter((zone) => zone.floor === floor),
  }));
}

export interface RouteNeighbors {
  prevId: ZoneId;
  nextId: ZoneId;
}

/**
 * Resolve the main-route previous / next zones with circular wrap-around.
 * An unknown zone id falls back to anchoring at the first route entry.
 */
export function resolveRouteNeighbors(zoneId: ZoneId): RouteNeighbors {
  const order = MAIN_ROUTE_ORDER;
  let idx = order.indexOf(zoneId);
  if (idx < 0) idx = 0;
  const prevId = order[(idx - 1 + order.length) % order.length];
  const nextId = order[(idx + 1) % order.length];
  return { prevId, nextId };
}
