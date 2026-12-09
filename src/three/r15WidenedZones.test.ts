import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry';
import { ZONE_BASE_GEOMETRY } from '../data/scaleExpansionData';
import { ZONE_MAP, computeScaledCameras } from '../data/laboratoryData';
import type { ZoneId } from '../data/laboratoryData';

/**
 * R15 (sprint slice 15): seven F0-widened zones — Z02, Z05, Z22, Z23, Z24, Z26, Z27.
 * Every grounded / hanging prop Box3 must stay inside the widened shell bounds;
 * camera presets must sit inside the room with their targets in-room.
 *
 * Exclusions from the strict Box3 loop:
 *  - room shell meshes and door assemblies (baseline wall/door thickness ~0.13 m)
 *  - InstancedMesh debris unions (paper / rubble / scuff decals distributed as batches)
 *  - invisible hit-proxy meshes (material.visible === false)
 *  - flat decals / contact shadows whose Box3 height is below 0.02 m
 */
const WIDENED_ZONES: ZoneId[] = ['Z02', 'Z05', 'Z22', 'Z23', 'Z24', 'Z26', 'Z27'];

const XZ_TOL = 0.05;
const HANGING_Y_PAD = 0.2;
const DEBRIS_Y_FLOOR = -0.1;

function mockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustSpriteTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'getContactShadowMat') return () => shadowMat;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

function ancestorFlag(obj: THREE.Object3D, flag: string): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.[flag]) return true;
    cur = cur.parent;
  }
  return false;
}

interface BoundsOffender {
  zoneId: ZoneId;
  path: string;
  detail: string;
}

function collectBoundsOffenders(zoneId: ZoneId): BoundsOffender[] {
  const geo = ZONE_BASE_GEOMETRY[zoneId];
  const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const offenders: BoundsOffender[] = [];

  built.group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (ancestorFlag(obj, 'isRoomShell') || ancestorFlag(obj, 'isDoorAssembly')) return;
    const mat = obj.material as THREE.MeshBasicMaterial;
    if (mat && mat.visible === false) return;

    const box = new THREE.Box3().setFromObject(obj);
    if (!Number.isFinite(box.min.x) || !Number.isFinite(box.max.x)) return;
    if (box.max.y - box.min.y < 0.02) return;

    const solid = ancestorFlag(obj, 'isSolidObstacle');
    const floorYMin = solid ? -0.02 : DEBRIS_Y_FLOOR;
    const problems: string[] = [];
    if (box.min.x < -geo.width / 2 - XZ_TOL) problems.push(`xMin ${box.min.x.toFixed(3)} < ${(-geo.width / 2).toFixed(3)}`);
    if (box.max.x > geo.width / 2 + XZ_TOL) problems.push(`xMax ${box.max.x.toFixed(3)} > ${(geo.width / 2).toFixed(3)}`);
    if (box.min.z < -geo.depth / 2 - XZ_TOL) problems.push(`zMin ${box.min.z.toFixed(3)} < ${(-geo.depth / 2).toFixed(3)}`);
    if (box.max.z > geo.depth / 2 + XZ_TOL) problems.push(`zMax ${box.max.z.toFixed(3)} > ${(geo.depth / 2).toFixed(3)}`);
    if (box.max.y > geo.height + HANGING_Y_PAD) problems.push(`yMax ${box.max.y.toFixed(3)} > ${(geo.height + HANGING_Y_PAD).toFixed(3)}`);
    if (box.min.y < floorYMin) problems.push(`yMin ${box.min.y.toFixed(3)} < ${floorYMin.toFixed(3)}`);

    if (problems.length) {
      let path = obj.type;
      let cur: THREE.Object3D | null = obj.parent;
      while (cur) {
        if (cur.name) path = `${cur.name}/${path}`;
        cur = cur.parent;
      }
      offenders.push({ zoneId, path, detail: problems.join('; ') });
    }
  });

  return offenders;
}

test('R15 widened zones: grounded and hanging props stay inside the new shell Box3', () => {
  const all: BoundsOffender[] = [];
  for (const zoneId of WIDENED_ZONES) {
    all.push(...collectBoundsOffenders(zoneId));
  }
  assert.deepEqual(
    all.map((o) => `${o.zoneId} ${o.path} :: ${o.detail}`),
    [],
    `R15 bounds offenders:\n${all.map((o) => `  ${o.zoneId} ${o.path} :: ${o.detail}`).join('\n')}`,
  );
});

test('R15 widened zones: camera presets are inside the shell and keep targets in-room', () => {
  for (const zoneId of WIDENED_ZONES) {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const cams = computeScaledCameras(ZONE_MAP[zoneId], 'F0');
    assert.ok(cams.length >= 1, `${zoneId} registers at least one camera preset`);
    for (const cam of cams) {
      const [px, py, pz] = cam.position;
      const [tx, ty, tz] = cam.target;
      assert.ok(Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz), `${zoneId} ${cam.id} position finite`);
      assert.ok(Number.isFinite(tx) && Number.isFinite(ty) && Number.isFinite(tz), `${zoneId} ${cam.id} target finite`);
      assert.ok(Math.abs(px) <= geo.width / 2 + XZ_TOL, `${zoneId} ${cam.id} preset x ${px} inside ±${(geo.width / 2).toFixed(3)}`);
      assert.ok(Math.abs(pz) <= geo.depth / 2 + XZ_TOL, `${zoneId} ${cam.id} preset z ${pz} inside ±${(geo.depth / 2).toFixed(3)}`);
      assert.ok(py >= 1.1 && py <= 1.75, `${zoneId} ${cam.id} eye height ${py} near the locked 1.7 m eye line`);
      assert.ok(Math.abs(tx) <= geo.width / 2 + HANGING_Y_PAD, `${zoneId} ${cam.id} target x ${tx} in-room`);
      assert.ok(Math.abs(tz) <= geo.depth / 2 + HANGING_Y_PAD, `${zoneId} ${cam.id} target z ${tz} in-room`);
      assert.ok(ty <= geo.height + HANGING_Y_PAD, `${zoneId} ${cam.id} target y ${ty} below ceiling`);
    }
  }
});

test('R15 widened zones: registered solid colliders are finite and non-degenerate', () => {
  for (const zoneId of WIDENED_ZONES) {
    const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
    for (const collider of built.solidColliders ?? []) {
      assert.ok(Number.isFinite(collider.minX) && Number.isFinite(collider.maxX), `${zoneId} ${collider.id} x finite`);
      assert.ok(Number.isFinite(collider.minZ) && Number.isFinite(collider.maxZ), `${zoneId} ${collider.id} z finite`);
      assert.ok(collider.maxX > collider.minX, `${zoneId} ${collider.id} x non-degenerate`);
      assert.ok(collider.maxZ > collider.minZ, `${zoneId} ${collider.id} z non-degenerate`);
    }
  }
});
