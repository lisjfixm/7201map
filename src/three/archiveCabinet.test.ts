import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ZONE_MAP, computeScaledCameras, type ScalePreset } from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import { createArchiveCabinet, setArchiveCabinetOpen } from './props';
import {
  computeCabinetColliders,
  getActiveZoneColliders,
  toggleArchiveCabinetTarget,
} from './archiveCabinets';
import {
  OBSTACLE_PLAYER_RADIUS,
  STANDING_EYE_HEIGHT,
  clampToWalkBounds,
  computeRoomWalkBounds,
  resolveObstacleCollisions,
  stepFirstPersonMotion,
  type FirstPersonState,
  type ObstacleBox2D,
} from './firstPersonController';
import { buildZoneScene } from './zoneRegistry';

/** Minimal headless material proxy (same pattern as doorIntegrity.test.ts) */
function makeMockMaterialLibrary(): LabMaterialLibrary {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  return new Proxy({} as LabMaterialLibrary, {
    get(_target, prop) {
      if (prop === 'materials') return Array.from(cache.values());
      if (prop === 'getContactShadowMat') return () => shadowMat;
      if (prop === 'applyQualityProfile' || prop === 'dispose') return () => {};
      const key = String(prop);
      if (!cache.has(key)) {
        cache.set(key, new THREE.MeshStandardMaterial({ color: 0x808080 }));
      }
      return cache.get(key)!;
    },
  });
}

function makePlayerState(x: number, z: number, yaw = 0): FirstPersonState {
  return {
    x,
    y: STANDING_EYE_HEIGHT,
    z,
    yaw,
    pitch: 0,
    crouching: false,
    bobPhase: 0,
    bobOffsetY: 0,
    bobOffsetX: 0,
    stepAccumulator: 0,
  };
}

test('createArchiveCabinet builds two distinct models (closed & open) with all 15 drawers and interior items open in openModel', () => {
  const mats = makeMockMaterialLibrary();
  const cab = createArchiveCabinet(mats, { initialOpen: false, seed: 42 });

  const closedModel = cab.userData.cabinetClosedModel as THREE.Group;
  const openModel = cab.userData.cabinetOpenModel as THREE.Group;

  assert.ok(closedModel instanceof THREE.Group, 'closedModel must be a distinct THREE.Group');
  assert.ok(openModel instanceof THREE.Group, 'openModel must be a distinct THREE.Group');
  assert.notEqual(closedModel, openModel, 'closedModel and openModel must be two separate models');
  assert.equal(closedModel.visible, true, 'closedModel should be visible when initialOpen=false');
  assert.equal(openModel.visible, false, 'openModel should be hidden when initialOpen=false');

  // Count open drawers & verify EVERY single drawer (all 15) has opened interior contents
  let openDrawerCount = 0;
  let drawersWithOpenedContents = 0;
  let hasOpenTopBox = false;
  openModel.traverse((child) => {
    if (child.userData.isOpenDrawer === true) {
      openDrawerCount += 1;
      assert.ok(
        typeof child.userData.pullDistance === 'number' && child.userData.pullDistance >= 0.2,
        'Every open drawer must be pulled out >= 0.2m',
      );
      if (child.userData.hasOpenedContents === true) {
        drawersWithOpenedContents += 1;
      }
    }
    if (child.name === 'OpenTopArchiveBox') {
      hasOpenTopBox = true;
    }
  });

  assert.equal(openDrawerCount, 15, 'All 15 drawers in openModel must be in the open state');
  assert.equal(drawersWithOpenedContents, 15, 'Every single open drawer must contain opened items');
  assert.equal(hasOpenTopBox, true, 'Top archive box in openModel must also be opened');

  // Toggle to open model -> visibility flips mutually exclusively
  setArchiveCabinetOpen(cab, true);
  assert.equal(closedModel.visible, false);
  assert.equal(openModel.visible, true);
  assert.equal(cab.userData.cabinetIsOpen, true);

  // Measure bounding depths of closedModel vs openModel
  cab.updateMatrixWorld(true);
  const closedBox = new THREE.Box3().setFromObject(closedModel);
  const openBox = new THREE.Box3().setFromObject(openModel);
  const closedDepth = closedBox.max.z - closedBox.min.z;
  const openDepth = openBox.max.z - openBox.min.z;
  assert.ok(
    openDepth > closedDepth + 0.25,
    `openModel depth (${openDepth.toFixed(2)}m) should extend well beyond closedModel (${closedDepth.toFixed(2)}m)`,
  );
});

test('drawer faceplates skip their own shadow pass while the carcass still casts', () => {
  const mats = makeMockMaterialLibrary();
  const cab = createArchiveCabinet(mats, { seed: 7 });
  const closedModel = cab.userData.cabinetClosedModel as THREE.Group;
  const openModel = cab.userData.cabinetOpenModel as THREE.Group;

  let faceplateCount = 0;
  let faceplateShadowViolation = false;
  let carcassCasts = false;

  closedModel.traverse((child) => {
    if (child.name === 'DrawerFaceplate') {
      faceplateCount += 1;
      if (child.castShadow) faceplateShadowViolation = true;
      assert.equal(child.receiveShadow, true, 'panel still receives contact light');
      assert.equal(child.userData.noShadowCast, true, 'panel opts out of shadow cast');
    }
  });
  openModel.traverse((child) => {
    if (child.name === 'DrawerFaceplate') {
      faceplateCount += 1;
      if (child.castShadow) faceplateShadowViolation = true;
      assert.equal(child.receiveShadow, true, 'panel still receives contact light');
      assert.equal(child.userData.noShadowCast, true, 'panel opts out of shadow cast');
    }
  });

  closedModel.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry.parameters?.width > 1) {
      carcassCasts = child.castShadow;
    }
  });

  assert.equal(faceplateCount, 30, '15 closed + 15 open faceplates are tagged');
  assert.equal(faceplateShadowViolation, false, 'no drawer panel may enter the shadow pass');
  assert.equal(carcassCasts, true, 'the cabinet body keeps its silhouette shadow');
});

test('computeCabinetColliders rotates accurately and expands along facing axis when opened', () => {
  const mats = makeMockMaterialLibrary();

  // Cabinet facing +X (rotated +PI/2 around Y, like Z08 left wall row)
  const cab = createArchiveCabinet(mats, { initialOpen: false, seed: 99 });
  cab.position.set(-0.92, 0, 0.5);
  cab.rotation.y = Math.PI / 2;
  cab.updateMatrixWorld(true);

  const { closedCollider, openCollider } = computeCabinetColliders(cab, 'test-cab');
  assert.ok(Math.abs(closedCollider.minX - (-1.22)) < 0.02);
  assert.ok(Math.abs(closedCollider.maxX - (-0.62)) < 0.02);
  assert.ok(Math.abs(closedCollider.minZ - (-0.1)) < 0.02);
  assert.ok(Math.abs(closedCollider.maxZ - 1.1) < 0.02);

  // Open collider expands toward +X (the rotated front face) while keeping back & sides fixed
  assert.ok(
    openCollider.maxX > closedCollider.maxX + 0.3,
    `Open collider maxX (${openCollider.maxX}) must extend beyond closed maxX (${closedCollider.maxX})`,
  );
  assert.ok(Math.abs(openCollider.minX - closedCollider.minX) < 0.001);
  assert.ok(Math.abs(openCollider.minZ - closedCollider.minZ) < 0.001);
  assert.ok(Math.abs(openCollider.maxZ - closedCollider.maxZ) < 0.001);
});

test('resolveObstacleCollisions and stepFirstPersonMotion block walking through closed and open cabinets', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z07, 'F0');
  const cabinetBox: ObstacleBox2D = {
    id: 'cab-1',
    minX: -0.6,
    maxX: 0.6,
    minZ: -0.3,
    maxZ: 0.3,
  };

  // Start in front of cabinet (z = 1.6) facing north (-Z, yaw = 0) and sprint straight into it
  let state = makePlayerState(0, 1.6, 0);
  for (let i = 0; i < 40; i++) {
    const res = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: true, crouch: false },
      bounds,
      0.05,
      [],
      [cabinetBox],
    );
    state = res.nextState;
  }

  assert.ok(
    state.z >= cabinetBox.maxZ + OBSTACLE_PLAYER_RADIUS - 0.005,
    `Player (z=${state.z.toFixed(3)}) must be stopped cleanly outside cabinet front (${(cabinetBox.maxZ + OBSTACLE_PLAYER_RADIUS).toFixed(3)})`,
  );

  // Opening the cabinet expands maxZ by +0.36 -> player standing right against closed front is smoothly pushed out
  const expandedBox: ObstacleBox2D = {
    ...cabinetBox,
    maxZ: cabinetBox.maxZ + 0.36,
  };
  const ejected = resolveObstacleCollisions(state.x, state.z, [expandedBox]);
  assert.ok(
    ejected.z >= expandedBox.maxZ + OBSTACLE_PLAYER_RADIUS - 0.005,
    `Opening cabinet must push player (z=${ejected.z.toFixed(3)}) outside open drawer collider (${(expandedBox.maxZ + OBSTACLE_PLAYER_RADIUS).toFixed(3)})`,
  );
});

test('Z07 and Z08 register interactive dual-model archive cabinets with live colliders across F0 and A scales', () => {
  const mats = makeMockMaterialLibrary();
  const scales: ScalePreset[] = ['F0', 'A'];

  for (const zoneId of ['Z07', 'Z08'] as const) {
    for (const scale of scales) {
      const built = buildZoneScene(zoneId, mats, scale, 'high');
      const cabinets = built.interactiveCabinets ?? [];
      assert.ok(cabinets.length > 0, `${zoneId} (${scale}) must expose interactive archive cabinets`);

      const closedCount = cabinets.filter((c) => !c.isOpen).length;
      const openCount = cabinets.filter((c) => c.isOpen).length;
      assert.ok(closedCount > 0, `${zoneId} (${scale}) should have closed cabinets initially`);
      assert.ok(openCount > 0, `${zoneId} (${scale}) should showcase open cabinets initially`);

      // Toggling a closed cabinet switches its visible model AND expands its active collider
      const targetCab = cabinets.find((c) => !c.isOpen)!;
      const beforeColliders = getActiveZoneColliders(built);
      assert.ok(beforeColliders.includes(targetCab.closedCollider));

      const nextOpen = toggleArchiveCabinetTarget(targetCab);
      assert.equal(nextOpen, true);
      assert.equal(targetCab.closedModel.visible, false);
      assert.equal(targetCab.openModel.visible, true);

      const afterColliders = getActiveZoneColliders(built);
      assert.ok(afterColliders.includes(targetCab.openCollider));
      assert.ok(!afterColliders.includes(targetCab.closedCollider));

      // Verify spawn camera lands in a clear, valid spot after collision clamping
      const spec = ZONE_MAP[zoneId];
      const bounds = computeRoomWalkBounds(spec, scale);
      const mainCam = computeScaledCameras(spec, scale)[0];
      const spawn = clampToWalkBounds(
        mainCam.position[0],
        mainCam.position[2],
        bounds,
        [],
        afterColliders,
      );
      for (const box of afterColliders) {
        const insideX = spawn.x > box.minX && spawn.x < box.maxX;
        const insideZ = spawn.z > box.minZ && spawn.z < box.maxZ;
        assert.equal(insideX && insideZ, false, `${zoneId} (${scale}) spawn must never lie inside a collider`);
      }
    }
  }
});
