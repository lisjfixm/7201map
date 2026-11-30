import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { DoorPortalTarget } from './builders/types';
import {
  DOOR_WALL_THICKNESS,
  type CardinalSide,
  type DoorPortalSpec,
} from './firstPersonController';
import { worldPointToWallLocalU } from './portalAlignment';
import { createDoorAssembly } from './props';

type DoorStyle =
  | 'olive'
  | 'steel'
  | 'blast'
  | 'airlock'
  | 'sliding'
  | 'wooden'
  | 'welded'
  | 'doubleChoice';

function mapDoorTypeToStyle(doorType: string): DoorStyle {
  if (/橄欖綠/.test(doorType)) return 'olive';
  if (/氣密|舷窗/.test(doorType)) return 'airlock';
  if (/防爆|密碼|合金|重型|鐵閘|閘門/.test(doorType)) return 'blast';
  if (/感應|滑門|冷庫|冷藏/.test(doorType)) return 'sliding';
  if (/木門|吸音棉/.test(doorType)) return 'wooden';
  if (/雙門|抉擇/.test(doorType)) return 'doubleChoice';
  return 'steel';
}

function enableInteractiveLayer(obj: THREE.Object3D) {
  obj.layers.enable(1);
  obj.traverse((c) => c.layers.enable(1));
}

/**
 * Builds a PlaneGeometry segment covering `[u0, u1] x [v0, v1]` inside a wall of full size
 * `fullW x fullH` (centered at `(0, 0)`), remapping UVs proportionally so bricks, tiles,
 * concrete panels, and wainscoting align seamlessly with zero texture stretching.
 */
function createSubWallPlane(
  fullW: number,
  fullH: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
): { geo: THREE.PlaneGeometry; cx: number; cy: number } {
  const segW = Math.max(0.01, u1 - u0);
  const segH = Math.max(0.01, v1 - v0);
  const geo = new THREE.PlaneGeometry(segW, segH);

  const uMinNorm = (u0 + fullW * 0.5) / fullW;
  const uMaxNorm = (u1 + fullW * 0.5) / fullW;
  const vMinNorm = (v0 + fullH * 0.5) / fullH;
  const vMaxNorm = (v1 + fullH * 0.5) / fullH;

  const uv = geo.attributes.uv;
  // PlaneGeometry vertices order: 0=top-left, 1=top-right, 2=bottom-left, 3=bottom-right
  uv.setXY(0, uMinNorm, vMaxNorm);
  uv.setXY(1, uMaxNorm, vMaxNorm);
  uv.setXY(2, uMinNorm, vMinNorm);
  uv.setXY(3, uMaxNorm, vMinNorm);
  uv.needsUpdate = true;
  geo.setAttribute('uv2', uv.clone());

  return {
    geo,
    cx: (u0 + u1) * 0.5,
    cy: (v0 + v1) * 0.5,
  };
}

interface WallAperture {
  uL: number;
  uR: number;
  vBot: number;
  vTop: number;
}

/**
 * Carves real rectangular doorway openings into `buildRoomShell` wall meshes and adds recessed
 * 3D jamb throats (depth = half WALL_THICKNESS) so opening a door reveals the actual connected
 * adjacent room directly behind the wall with solid architectural thickness.
 */
function carveRoomWallOpenings(
  root: THREE.Group,
  portals: readonly DoorPortalSpec[],
  mats: LabMaterialLibrary,
): void {
  if (portals.length === 0) return;

  const portalsBySide = new Map<CardinalSide, DoorPortalSpec[]>();
  for (const p of portals) {
    const list = portalsBySide.get(p.side) ?? [];
    list.push(p);
    portalsBySide.set(p.side, list);
  }

  // Collect shell wall meshes first to avoid mutating scene graph during traverse
  const wallMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && typeof obj.userData.wallSide === 'string') {
      wallMeshes.push(obj);
    }
  });

  const halfThroat = DOOR_WALL_THICKNESS * 0.5 + 0.012;

  for (const wallMesh of wallMeshes) {
    const side = wallMesh.userData.wallSide as CardinalSide;
    const sidePortals = portalsBySide.get(side);
    if (!sidePortals || sidePortals.length === 0) continue;

    const fullW = Number(wallMesh.userData.wallSpan) || 4;
    const fullH = Number(wallMesh.userData.wallHeight) || 2.7;
    const parent = wallMesh.parent;
    if (!parent) continue;

    // Map each portal onto this wall's local (u, v) plane coordinates
    const rawApertures: WallAperture[] = [];
    for (const p of sidePortals) {
      const centerU = worldPointToWallLocalU(side, p.wallPosition);
      const halfOpenW = Math.min(p.width * 0.5, fullW * 0.5 - 0.06);
      const uL = THREE.MathUtils.clamp(centerU - halfOpenW, -fullW * 0.5 + 0.04, fullW * 0.5 - 0.08);
      const uR = THREE.MathUtils.clamp(centerU + halfOpenW, uL + 0.3, fullW * 0.5 - 0.04);
      const vBot = THREE.MathUtils.clamp(-fullH * 0.5 + p.floorY, -fullH * 0.5, fullH * 0.5 - 0.5);
      const vTop = THREE.MathUtils.clamp(vBot + p.height, vBot + 0.4, fullH * 0.5 - 0.04);
      rawApertures.push({ uL, uR, vBot, vTop });
    }

    // Sort left-to-right and resolve any overlap cleanly
    rawApertures.sort((a, b) => a.uL - b.uL);
    const apertures: WallAperture[] = [];
    for (const ap of rawApertures) {
      const prev = apertures[apertures.length - 1];
      if (prev && ap.uL < prev.uR + 0.04) {
        prev.uR = Math.max(prev.uR, ap.uR);
        prev.vBot = Math.min(prev.vBot, ap.vBot);
        prev.vTop = Math.max(prev.vTop, ap.vTop);
      } else {
        apertures.push({ ...ap });
      }
    }

    const wallGroup = new THREE.Group();
    wallGroup.position.copy(wallMesh.position);
    wallGroup.rotation.copy(wallMesh.rotation);
    wallGroup.userData.isRoomShell = true;
    wallGroup.userData.wallSide = side;

    const addSeg = (u0: number, u1: number, v0: number, v1: number) => {
      if (u1 - u0 < 0.02 || v1 - v0 < 0.02) return;
      const { geo, cx, cy } = createSubWallPlane(fullW, fullH, u0, u1, v0, v1);
      const seg = new THREE.Mesh(geo, wallMesh.material);
      seg.position.set(cx, cy, 0);
      seg.receiveShadow = true;
      seg.userData.isRoomShell = true;
      wallGroup.add(seg);
    };

    let cursorU = -fullW * 0.5;
    for (const ap of apertures) {
      // Solid full-height wall to the left of opening
      addSeg(cursorU, ap.uL, -fullH * 0.5, fullH * 0.5);
      // Sill below opening (only for elevated doors like Z03 upper stair landing)
      if (ap.vBot > -fullH * 0.5 + 0.04) {
        addSeg(ap.uL, ap.uR, -fullH * 0.5, ap.vBot);
      }
      // Lintel header above opening
      addSeg(ap.uL, ap.uR, ap.vTop, fullH * 0.5);

      // 3D recessed concrete/steel jamb throat extending outward (-Z in wall-local coords)
      // Two adjacent rooms each extrude halfThroat -> meet flush at wall midpoint with zero seam!
      const openW = ap.uR - ap.uL;
      const openH = ap.vTop - ap.vBot;
      const uMid = (ap.uL + ap.uR) * 0.5;
      const vMid = (ap.vBot + ap.vTop) * 0.5;
      const zMid = -halfThroat * 0.5;

      const leftJamb = new THREE.Mesh(new THREE.PlaneGeometry(halfThroat, openH), mats.darkMetal);
      leftJamb.rotation.y = Math.PI / 2;
      leftJamb.position.set(ap.uL + 0.002, vMid, zMid);
      leftJamb.receiveShadow = true;

      const rightJamb = new THREE.Mesh(new THREE.PlaneGeometry(halfThroat, openH), mats.darkMetal);
      rightJamb.rotation.y = -Math.PI / 2;
      rightJamb.position.set(ap.uR - 0.002, vMid, zMid);
      rightJamb.receiveShadow = true;

      const topSoffit = new THREE.Mesh(new THREE.PlaneGeometry(openW, halfThroat), mats.darkMetal);
      topSoffit.rotation.x = Math.PI / 2;
      topSoffit.position.set(uMid, ap.vTop - 0.002, zMid);
      topSoffit.receiveShadow = true;

      const floorSill = new THREE.Mesh(new THREE.PlaneGeometry(openW, halfThroat), mats.terrazzoFloor);
      floorSill.rotation.x = -Math.PI / 2;
      floorSill.position.set(uMid, ap.vBot + 0.004, zMid);
      floorSill.receiveShadow = true;

      wallGroup.add(leftJamb, rightJamb, topSoffit, floorSill);
      cursorU = ap.uR;
    }

    // Remaining solid wall to the right of the last opening
    addSeg(cursorU, fullW * 0.5, -fullH * 0.5, fullH * 0.5);

    parent.add(wallGroup);
    parent.remove(wallMesh);
    wallMesh.geometry.dispose();
  }
}

interface DoorAssemblyInfo {
  group: THREE.Group;
  pivot: THREE.Object3D | null;
  secondaryPivot: THREE.Object3D | null;
  slit: THREE.Object3D | null;
  worldPos: THREE.Vector3;
  worldFwd: THREE.Vector3;
  style: DoorStyle;
  motion: 'hinge' | 'slide' | 'doubleHinge';
  used: boolean;
}

/**
 * Finds all hand-crafted `createDoorAssembly` groups inside a built zone, validates their wall
 * orientation (`dot(doorFwd, spec.normal) > 0.7`), snaps nearby portal anchors to match those
 * exact existing doors (so carved wall cutouts line up to the millimeter!), carves the actual
 * wall openings, binds or spawns hinged/sliding/double-leaf doors for every navigable doorway,
 * and collects any decorative opaque void backing boxes sitting inside doorway throats so they
 * hide cleanly when the door opens.
 */
export function buildConnectedRoomDoorways(
  root: THREE.Group,
  portalSpecs: DoorPortalSpec[],
  mats: LabMaterialLibrary,
): DoorPortalTarget[] {
  if (portalSpecs.length === 0) return [];

  root.updateMatrixWorld(true);

  // Measure available wall spans so sliding doors slide cleanly into the room's wall without poking past corners
  const wallSpanBySide = new Map<CardinalSide, number>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && typeof obj.userData.wallSide === 'string') {
      const side = obj.userData.wallSide as CardinalSide;
      const span = Number(obj.userData.wallSpan) || 4;
      wallSpanBySide.set(side, span);
    }
  });

  // 1) Discover existing door assemblies created by room builders
  const doorInfos: DoorAssemblyInfo[] = [];
  const tmpQuat = new THREE.Quaternion();
  root.traverse((obj) => {
    if (obj instanceof THREE.Group && obj.userData.isDoorAssembly) {
      let pivot: THREE.Object3D | null = null;
      let secondaryPivot: THREE.Object3D | null = null;
      let slit: THREE.Object3D | null = null;
      obj.traverse((child) => {
        if (child.userData.isDoorPivot && !pivot) pivot = child;
        if (child.userData.isSecondaryDoorPivot && !secondaryPivot) secondaryPivot = child;
        if (child.userData.isDoorSlit && !slit) slit = child;
      });
      const worldPos = new THREE.Vector3();
      obj.getWorldPosition(worldPos);
      obj.getWorldQuaternion(tmpQuat);
      const worldFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(tmpQuat).normalize();
      const style = (obj.userData.doorStyle as DoorStyle) ?? 'steel';
      const motion =
        (obj.userData.doorMotion as 'hinge' | 'slide' | 'doubleHinge') ??
        (style === 'sliding' ? 'slide' : style === 'doubleChoice' ? 'doubleHinge' : 'hinge');
      doorInfos.push({
        group: obj,
        pivot,
        secondaryPivot,
        slit,
        worldPos,
        worldFwd,
        style,
        motion,
        used: false,
      });
    }
  });

  // 2) Match portals to existing doors on the same wall & facing BEFORE carving wall apertures
  const matchedDoors = new Map<string, DoorAssemblyInfo>();
  for (const spec of portalSpecs) {
    // Count how many non-welded doors face inward on this exact wall & elevation
    const sameWallCandidates = doorInfos.filter((info) => {
      if (info.used) return false;
      // Decorative welded-shut exit gates (Z04/Z05) are sealed props, never navigable portals
      if (info.style === 'welded') return false;
      if (Math.abs(info.worldPos.y - spec.floorY) > 0.45) return false;
      const dot = info.worldFwd.x * spec.normal[0] + info.worldFwd.z * spec.normal[2];
      if (dot < 0.7) return false;
      const perpDist =
        spec.side === 'north' || spec.side === 'south'
          ? Math.abs(info.worldPos.z - spec.wallPosition[2])
          : Math.abs(info.worldPos.x - spec.wallPosition[0]);
      return perpDist <= 0.36;
    });

    let best: DoorAssemblyInfo | null = null;
    // Allow generous snapping when only 1-2 bespoke doors exist on that wall (covers F0/A/B/C scale shifts!)
    let bestDist = sameWallCandidates.length <= 2 ? 4.8 : 1.65;

    for (const info of sameWallCandidates) {
      const alongDist =
        spec.side === 'north' || spec.side === 'south'
          ? Math.abs(info.worldPos.x - spec.wallPosition[0])
          : Math.abs(info.worldPos.z - spec.wallPosition[2]);

      if (alongDist < bestDist) {
        bestDist = alongDist;
        best = info;
      }
    }

    if (best) {
      best.used = true;
      matchedDoors.set(spec.id, best);
      // Snap portal center along the wall to match the bespoke door assembly to the millimeter
      if (spec.side === 'north' || spec.side === 'south') {
        spec.wallPosition[0] = best.worldPos.x;
        spec.position[0] = best.worldPos.x;
      } else {
        spec.wallPosition[2] = best.worldPos.z;
        spec.position[2] = best.worldPos.z;
      }
      // Seat matched door flush against the wall plane (3cm proud) so frame wraps the carved throat tightly
      const targetPerpX = spec.wallPosition[0] + spec.normal[0] * 0.03;
      const targetPerpZ = spec.wallPosition[2] + spec.normal[2] * 0.03;
      if (best.group.parent === root) {
        best.group.position.set(targetPerpX, spec.floorY, targetPerpZ);
        best.group.rotation.y = Math.atan2(spec.normal[0], spec.normal[2]);
        best.worldPos.copy(best.group.position);
      }

      const dw = Number(best.group.userData.doorWidth);
      const dh = Number(best.group.userData.doorHeight);
      // Exact clear opening inside frame posts & header (0.075m frame posts cover the cutout perimeter with zero gaps!)
      if (dw > 0.5) spec.width = dw;
      if (dh > 1.2) spec.height = dh;
    }
  }

  // 3) Carve real UV-preserving rectangular apertures into room shell walls + 3D doorway throats
  carveRoomWallOpenings(root, portalSpecs, mats);

  // 4) Collect candidate fake-void backing meshes (like stairMouth/voidBox/Z12 farCorridorWall/Z19 archGlow)
  const candidateOccluders: { mesh: THREE.Mesh; center: THREE.Vector3; size: THREE.Vector3; explicit: boolean }[] = [];
  const tmpBox = new THREE.Box3();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.isRoomShell) return;
    if (obj.userData.isPortalOccluder) {
      tmpBox.setFromObject(obj);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      tmpBox.getCenter(center);
      tmpBox.getSize(size);
      candidateOccluders.push({ mesh: obj, center, size, explicit: true });
      return;
    }
    if (
      obj.geometry instanceof THREE.BoxGeometry &&
      obj.material instanceof THREE.MeshBasicMaterial &&
      obj.material.visible !== false &&
      !obj.material.transparent
    ) {
      const col = obj.material.color;
      // Dark opaque void backing box (luminance < 0.09)
      if (col.r < 0.09 && col.g < 0.09 && col.b < 0.09) {
        tmpBox.setFromObject(obj);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        tmpBox.getCenter(center);
        tmpBox.getSize(size);
        if (size.y > 1.2 && Math.min(size.x, size.z) < 0.45) {
          candidateOccluders.push({ mesh: obj, center, size, explicit: false });
        }
      }
    }
  });

  // Assign explicit occluders to their nearest aligned portal so a shared backing box only
  // drives the door it belongs to (F-23); an occluder is never matched to two doors.
  const explicitOccluderOwner = new Map<THREE.Mesh, string>();
  for (const occ of candidateOccluders) {
    if (!occ.explicit) continue;
    let bestSpecId: string | null = null;
    let bestScore = Infinity;
    for (const spec of portalSpecs) {
      const dx = occ.center.x - spec.wallPosition[0];
      const dz = occ.center.z - spec.wallPosition[2];
      const dist = Math.hypot(dx, dz);
      if (dist >= 3.5) continue;
      // Occluder should sit along the portal's wall-normal axis; reject grossly diagonal offsets
      const nDot = Math.abs(spec.normal[0] * dx + spec.normal[2] * dz);
      const tDot = Math.abs(spec.normal[2] * dx - spec.normal[0] * dz);
      if (tDot > 1.2 && nDot < 0.3) continue;
      const score = dist + tDot * 0.5;
      if (score < bestScore) {
        bestScore = score;
        bestSpecId = spec.id;
      }
    }
    if (bestSpecId) explicitOccluderOwner.set(occ.mesh, bestSpecId);
  }

  // 5) Bind or spawn real hinged/sliding/double-leaf doors + raycastable hit volumes for every portal
  const builtPortals: DoorPortalTarget[] = [];

  for (const spec of portalSpecs) {
    let matched = matchedDoors.get(spec.id) ?? null;

    if (!matched) {
      // Spawn a physical door flush inside the carved wall opening
      const style = mapDoorTypeToStyle(spec.doorType);
      const spawned = createDoorAssembly(mats, {
        style,
        width: Math.max(0.74, spec.width),
        height: Math.max(1.8, spec.height),
        hasBlankPlaque: style !== 'sliding' && style !== 'doubleChoice',
      });
      spawned.position.set(
        spec.wallPosition[0] + spec.normal[0] * 0.03,
        spec.floorY,
        spec.wallPosition[2] + spec.normal[2] * 0.03,
      );
      spawned.rotation.y = Math.atan2(spec.normal[0], spec.normal[2]);
      root.add(spawned);

      let pivot: THREE.Object3D | null = null;
      let secondaryPivot: THREE.Object3D | null = null;
      let slit: THREE.Object3D | null = null;
      spawned.traverse((child) => {
        if (child.userData.isDoorPivot && !pivot) pivot = child;
        if (child.userData.isSecondaryDoorPivot && !secondaryPivot) secondaryPivot = child;
        if (child.userData.isDoorSlit && !slit) slit = child;
      });
      const motion =
        (spawned.userData.doorMotion as 'hinge' | 'slide' | 'doubleHinge') ??
        (style === 'sliding' ? 'slide' : style === 'doubleChoice' ? 'doubleHinge' : 'hinge');
      matched = {
        group: spawned,
        pivot,
        secondaryPivot,
        slit,
        worldPos: spawned.position.clone(),
        worldFwd: new THREE.Vector3(spec.normal[0], 0, spec.normal[2]).normalize(),
        style,
        motion,
        used: true,
      };
    }

    // Find any opaque dark void backing box or explicit occluder obstructing this portal
    const occluderMeshes: THREE.Object3D[] = [];
    for (const occ of candidateOccluders) {
      if (occ.explicit) {
        // Explicit occluders (e.g. Z12 far corridor wall, Z19 archGlow) match only their owned,
        // nearest aligned portal within the 3.5m range.
        const distXZ = Math.hypot(
          occ.center.x - spec.wallPosition[0],
          occ.center.z - spec.wallPosition[2],
        );
        if (explicitOccluderOwner.get(occ.mesh) === spec.id && distXZ < 3.5) {
          occluderMeshes.push(occ.mesh);
        }
        continue;
      }
      const distXZ = Math.hypot(
        occ.center.x - spec.wallPosition[0],
        occ.center.z - spec.wallPosition[2],
      );
      if (distXZ < 1.05 && Math.abs(occ.center.y - (spec.floorY + spec.height * 0.5)) < 1.1) {
        occluderMeshes.push(occ.mesh);
      }
    }

    // Raycast hit volume + subtle diegetic floor threshold indicator
    const portalGroup = new THREE.Group();
    portalGroup.position.set(spec.position[0], spec.position[1], spec.position[2]);
    portalGroup.rotation.y = Math.atan2(spec.normal[0], spec.normal[2]);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.95, spec.width), Math.max(2.05, spec.height), 0.44),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    portalGroup.add(hitBox);

    const threshold = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.84, spec.width - 0.1), 0.14),
      new THREE.MeshBasicMaterial({
        color: 0x7cc4ab,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    threshold.rotation.x = -Math.PI / 2;
    threshold.position.set(0, -(spec.position[1] - spec.floorY) + 0.014, 0.14);
    portalGroup.add(threshold);

    enableInteractiveLayer(portalGroup);
    // Keep the moving door leaf(ves) interactive so players can aim at an open door leaf to close it
    if (matched.pivot) {
      enableInteractiveLayer(matched.pivot);
    }
    if (matched.secondaryPivot) {
      enableInteractiveLayer(matched.secondaryPivot);
    }
    portalGroup.name = `door_portal_${spec.id}`;
    const fixturesContainer = root.children.find((c) => c.name === 'Fixtures');
    (fixturesContainer ?? root).add(portalGroup);

    // Ensure initial ajar angle always swings inward (<= 0) so no door leaf clips through walls
    const rawAjar = Number(matched.pivot?.userData.baseAjarAngle) || 0;
    const baseAjar = matched.motion === 'hinge' ? -Math.abs(rawAjar) : 0;
    if (matched.pivot && matched.motion === 'hinge') {
      matched.pivot.rotation.y = baseAjar;
    }

    // For sliding doors, choose slide direction toward whichever side of the wall has more clearance
    const doorW = Number(matched.group.userData.doorWidth) || spec.width;
    const closedSlideX = matched.pivot ? matched.pivot.position.x : -doorW * 0.5;
    let openSlideX = closedSlideX + doorW * 0.88;
    if (matched.motion === 'slide') {
      const span = wallSpanBySide.get(spec.side) ?? 6;
      const localU = worldPointToWallLocalU(spec.side, spec.wallPosition);
      const roomRight = span * 0.5 - localU;
      const roomLeft = localU + span * 0.5;
      const dir = roomRight >= roomLeft ? 1 : -1;
      const maxSlide = Math.max(doorW * 0.72, Math.min(doorW * 0.92, (dir > 0 ? roomRight : roomLeft) - doorW * 0.5 - 0.08));
      openSlideX = closedSlideX + dir * maxSlide;
    }

    builtPortals.push({
      id: spec.id,
      targetZone: spec.targetZone,
      label: spec.label,
      doorType: spec.doorType,
      side: spec.side,
      position: spec.position,
      wallPosition: spec.wallPosition,
      normal: spec.normal,
      width: spec.width,
      height: spec.height,
      floorY: spec.floorY,
      mesh: portalGroup,
      doorwayHitBox: hitBox,
      doorPivot: matched.pivot,
      secondaryDoorPivot: matched.secondaryPivot,
      doorSlitMesh: matched.slit,
      occluderMeshes,
      doorMotion: matched.motion,
      isOpen: false,
      openProgress: 0,
      closedAngle: baseAjar,
      // Single hinged leaf swings wide open (~110 deg) cleanly inward; double leaves counter-swing ±105 deg!
      openAngle: matched.motion === 'doubleHinge' ? -1.84 : -1.92,
      secondaryClosedAngle: 0,
      secondaryOpenAngle: 1.84,
      closedSlideX,
      openSlideX,
    });
  }

  return builtPortals;
}
