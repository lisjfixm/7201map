import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { ZoneId } from '../data/laboratoryData';
import { ZONE_BASE_GEOMETRY } from '../data/scaleExpansionData';
import { buildZoneScene } from './zoneRegistry';

/** Headless mock library: every key resolves to one shared standard material. */
function mockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'getContactShadowMat') return () => mat;
        if (prop === 'materials') return [mat];
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

const ALIGNED_ZONES = ['Z06', 'Z08', 'Z14', 'Z21'] as const;

const R12_PROP_ZONES = ['Z06', 'Z08', 'Z14', 'Z15', 'Z16', 'Z18'] as const;

interface FloorCeiling {
  floorWidth: number;
  floorDepth: number;
  ceilingY: number;
}

/**
 * Portal carving regroups portal walls into metadata-light groups, so the shell
 * truth is read from the never-carved floor plane and ceiling slab instead.
 */
function collectShell(root: THREE.Object3D): FloorCeiling {
  let floorWidth = 0;
  let floorDepth = 0;
  let ceilingY = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.userData.isRoomShell) return;
    const geo = obj.geometry as THREE.PlaneGeometry;
    if (!(geo instanceof THREE.PlaneGeometry)) return;
    const params = geo.parameters as { width?: number; height?: number };
    if (Math.abs(obj.rotation.x + Math.PI / 2) < 1e-4) {
      floorWidth = params.width ?? 0;
      floorDepth = params.height ?? 0;
    } else if (Math.abs(obj.rotation.x - Math.PI / 2) < 1e-4) {
      ceilingY = obj.position.y;
    }
  });
  return { floorWidth, floorDepth, ceilingY };
}

test('R12-aligned builders lay a floor and ceiling matching the ZONE_BASE_GEOMETRY truth', () => {
  const mats = mockMaterials();
  for (const zoneId of ALIGNED_ZONES) {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    built.group.updateMatrixWorld(true);
    const shell = collectShell(built.group);

    assert.ok(shell.floorWidth > 0 && shell.floorDepth > 0, `${zoneId} shell floor must be laid`);
    assert.ok(
      Math.abs(shell.floorWidth - geo.width) < 1e-6,
      `${zoneId} floor width ${shell.floorWidth} != ${geo.width}`,
    );
    assert.ok(
      Math.abs(shell.floorDepth - geo.depth) < 1e-6,
      `${zoneId} floor depth ${shell.floorDepth} != ${geo.depth}`,
    );
    assert.ok(
      Math.abs(shell.ceilingY - geo.height) < 1e-6,
      `${zoneId} ceiling height ${shell.ceilingY} != ${geo.height}`,
    );
  }
});

test('R12 attached furniture and fixtures stay finite and inside their zone bounds', () => {
  const mats = mockMaterials();
  // 0.12 m wall-fit band matches the door-seat budget; existing near-wall inline
  // furniture rides the perimeter trim rather than protruding into the corridor.
  const TOL = 0.12;

  for (const zoneId of R12_PROP_ZONES) {
    const geo = ZONE_BASE_GEOMETRY[zoneId as ZoneId];
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    built.group.updateMatrixWorld(true);

    built.group.traverse((obj) => {
      assert.ok(Number.isFinite(obj.position.x) && Number.isFinite(obj.position.y) && Number.isFinite(obj.position.z));
      assert.ok(Number.isFinite(obj.scale.x) && Number.isFinite(obj.scale.y) && Number.isFinite(obj.scale.z));
      assert.ok(
        Number.isFinite(obj.rotation.x) && Number.isFinite(obj.rotation.y) && Number.isFinite(obj.rotation.z),
      );
    });

    const grounded: THREE.Object3D[] = [];
    const mounted: THREE.Object3D[] = [];
    built.group.traverse((obj) => {
      if (obj.userData.isSolidObstacle === true) grounded.push(obj);
      else if (typeof obj.userData.mountOrigin === 'string') mounted.push(obj);
    });

    for (const group of grounded) {
      const box = new THREE.Box3().setFromObject(group);
      assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x));
      assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z));
      assert.ok(box.min.y >= -0.02, `${zoneId} grounded piece sinks below the floor: ${box.min.y}`);
      assert.ok(box.min.x >= -geo.width * 0.5 - TOL, `${zoneId} grounded piece exits west bound`);
      assert.ok(box.max.x <= geo.width * 0.5 + TOL, `${zoneId} grounded piece exits east bound`);
      assert.ok(box.min.z >= -geo.depth * 0.5 - TOL, `${zoneId} grounded piece exits north bound`);
      assert.ok(box.max.z <= geo.depth * 0.5 + TOL, `${zoneId} grounded piece exits south bound`);
    }

    for (const group of mounted) {
      const box = new THREE.Box3().setFromObject(group);
      assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x));
      assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z));
      assert.ok(box.min.x >= -geo.width * 0.5 - TOL, `${zoneId} mounted piece exits west bound`);
      assert.ok(box.max.x <= geo.width * 0.5 + TOL, `${zoneId} mounted piece exits east bound`);
      assert.ok(box.min.z >= -geo.depth * 0.5 - TOL, `${zoneId} mounted piece exits north bound`);
      assert.ok(box.max.z <= geo.depth * 0.5 + TOL, `${zoneId} mounted piece exits south bound`);
      assert.ok(box.max.y <= geo.height + 0.2, `${zoneId} mounted piece pierces the ceiling`);
    }
  }
});
