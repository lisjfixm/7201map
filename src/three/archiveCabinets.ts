import * as THREE from 'three';
import type { ZoneId } from '../data/laboratoryData';
import type { ArchiveCabinetTarget, BuiltZoneResult } from './builders/types';
import type { ObstacleBox2D } from './firstPersonController';
import { setArchiveCabinetOpen } from './props';

const _corner = new THREE.Vector3();

function enableInteractiveLayerRecursive(obj: THREE.Object3D): void {
  obj.layers.enable(1);
  obj.traverse((child) => {
    child.layers.enable(1);
  });
}

/**
 * Computes an exact world-space 2D XZ bounding box for a local footprint rectangle
 * `[minLocalX, maxLocalX] x [minLocalZ, maxLocalZ]` transformed by `obj.matrixWorld`.
 */
export function computeWorldFootprintBox(
  obj: THREE.Object3D,
  id: string,
  minLocalX: number,
  maxLocalX: number,
  minLocalZ: number,
  maxLocalZ: number,
): ObstacleBox2D {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const xs = [minLocalX, maxLocalX];
  const zs = [minLocalZ, maxLocalZ];
  for (const lx of xs) {
    for (const lz of zs) {
      _corner.set(lx, 0, lz).applyMatrix4(obj.matrixWorld);
      if (_corner.x < minX) minX = _corner.x;
      if (_corner.x > maxX) maxX = _corner.x;
      if (_corner.z < minZ) minZ = _corner.z;
      if (_corner.z > maxZ) maxZ = _corner.z;
    }
  }

  return { id, minX, maxX, minZ, maxZ };
}

/**
 * Computes both the closed and fully-opened world-space collision boxes for an archive cabinet.
 * The open collider dynamically expands along the cabinet's local +Z front axis to encompass
 * all 15 pulled-out drawers.
 */
export function computeCabinetColliders(
  cabinetGroup: THREE.Group,
  id: string,
): { closedCollider: ObstacleBox2D; openCollider: ObstacleBox2D } {
  cabinetGroup.updateMatrixWorld(true);
  const taggedClosed = cabinetGroup.userData.closedHalfSize as [number, number] | undefined;
  const safeClosedHalf = (value: number, fallback: number): number =>
    Number.isFinite(value) && value > 0 ? Math.min(value, 2.5) : fallback;
  const halfW = safeClosedHalf(taggedClosed?.[0] ?? NaN, 0.6);
  const halfD = safeClosedHalf(taggedClosed?.[1] ?? NaN, 0.3);
  const openExtraFrontZ =
    typeof cabinetGroup.userData.openExtraFrontZ === 'number' &&
    Number.isFinite(cabinetGroup.userData.openExtraFrontZ) &&
    cabinetGroup.userData.openExtraFrontZ > 0
      ? cabinetGroup.userData.openExtraFrontZ
      : 0.36;

  const closedCollider = computeWorldFootprintBox(
    cabinetGroup,
    `${id}-closed`,
    -halfW,
    halfW,
    -halfD,
    halfD,
  );
  const openCollider = computeWorldFootprintBox(
    cabinetGroup,
    `${id}-open`,
    -halfW,
    halfW,
    -halfD,
    halfD + openExtraFrontZ,
  );
  return { closedCollider, openCollider };
}

/**
 * Scans a built zone's scene graph for dual-model archive cabinets and tagged solid obstacles
 * (such as hiding lockers), enables raycast layer 1 on interactive cabinets, and builds
 * their closed/open collision boxes.
 */
export function registerArchiveCabinets(
  zoneGroup: THREE.Group,
  zoneId: ZoneId,
): {
  interactiveCabinets: ArchiveCabinetTarget[];
  solidColliders: ObstacleBox2D[];
} {
  zoneGroup.updateMatrixWorld(true);

  const interactiveCabinets: ArchiveCabinetTarget[] = [];
  const solidColliders: ObstacleBox2D[] = [];
  let cabIndex = 0;
  let obstacleIndex = 0;

  zoneGroup.traverse((obj) => {
    if (obj instanceof THREE.Group && obj.userData.isArchiveCabinet === true) {
      const closedModel = obj.userData.cabinetClosedModel as THREE.Group | undefined;
      const openModel = obj.userData.cabinetOpenModel as THREE.Group | undefined;
      if (!closedModel || !openModel) return;

      cabIndex += 1;
      const id = `cabinet-${zoneId}-${cabIndex}`;
      const baseLabel =
        typeof obj.userData.cabinetLabel === 'string'
          ? obj.userData.cabinetLabel
          : '鋼製十五屜檔案櫃';
      const label = `${baseLabel} #${String(cabIndex).padStart(2, '0')}`;
      const isOpen = Boolean(obj.userData.cabinetIsOpen);

      // Ensure both models are strictly mutually exclusive and raycastable on layer 1
      setArchiveCabinetOpen(obj, isOpen);
      enableInteractiveLayerRecursive(obj);

      const { closedCollider, openCollider } = computeCabinetColliders(obj, id);
      interactiveCabinets.push({
        id,
        label,
        group: obj,
        closedModel,
        openModel,
        isOpen,
        closedCollider,
        openCollider,
      });
      return;
    }

    if (obj.userData.isSolidObstacle === true) {
      obstacleIndex += 1;
      const tagged = obj.userData.colliderHalfSize as [number, number] | undefined;
      const safeHalf = (value: number, fallback: number): number =>
        Number.isFinite(value) && value > 0 ? Math.min(value, 2.5) : fallback;
      const hw = safeHalf(tagged?.[0] ?? NaN, 0.45);
      const hd = safeHalf(tagged?.[1] ?? NaN, 0.38);
      solidColliders.push(
        computeWorldFootprintBox(
          obj,
          `obstacle-${zoneId}-${obstacleIndex}`,
          -hw,
          hw,
          -hd,
          hd,
        ),
      );
    }
  });

  return { interactiveCabinets, solidColliders };
}

/**
 * Toggles an archive cabinet between its closed model and fully-opened model.
 */
export function toggleArchiveCabinetTarget(cabinet: ArchiveCabinetTarget): boolean {
  cabinet.isOpen = !cabinet.isOpen;
  setArchiveCabinetOpen(cabinet.group, cabinet.isOpen);
  return cabinet.isOpen;
}

/**
 * Returns the live list of 2D collision boxes for the active zone, dynamically reflecting
 * whether each archive cabinet is currently showing its closed or opened model.
 *
 * When an `out` array is supplied it is cleared and refilled so the hot render
 * loop can reuse the same list instead of allocating one per frame.
 */
export function getActiveZoneColliders(
  zone: BuiltZoneResult | null,
  out?: ObstacleBox2D[],
): ObstacleBox2D[] {
  const boxes = out ?? [];
  boxes.length = 0;
  if (!zone) return boxes;
  // A partially-corrupt in-memory zone may carry a non-array list; skip it
  // instead of letting `push(...nonArray)` or a for-of throw mid-frame.
  if (Array.isArray(zone.solidColliders) && zone.solidColliders.length > 0) {
    boxes.push(...zone.solidColliders);
  }
  if (Array.isArray(zone.interactiveCabinets) && zone.interactiveCabinets.length > 0) {
    for (const cab of zone.interactiveCabinets) {
      boxes.push(cab.isOpen ? cab.openCollider : cab.closedCollider);
    }
  }
  return boxes;
}
