import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import {
  createEquipmentServerRack,
  createLabWorkstation,
  createOverturnedDeskAndChair,
  createUtilityPushCart,
  createWallNoticeBoard,
} from './detailDressing';

function mockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'getContactShadowMat') return () => mat;
        if (prop === 'materials') return [mat];
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex') return tex;
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

test('wall notice board builds a bounded prop with frame, backing, three slips and pins', () => {
  const board = createWallNoticeBoard(mockMaterials(), 11);
  assert.ok(board instanceof THREE.Group);

  const box = new THREE.Box3().setFromObject(board);
  const size = box.getSize(new THREE.Vector3());
  // Board stays a waist-height wall fixture: roughly 0.5 m wide, 0.36 m tall, shallow.
  assert.ok(size.x > 0.3 && size.x < 0.7, `board width ${size.x} out of range`);
  assert.ok(size.y > 0.2 && size.y < 0.5, `board height ${size.y} out of range`);
  assert.ok(size.z > 0.01 && size.z < 0.1, `board depth ${size.z} out of range`);

  const meshes: THREE.Mesh[] = [];
  board.traverse((obj) => {
    if (obj instanceof THREE.Mesh) meshes.push(obj);
  });
  // frame + cork backing + 3 paper slips + 3 push pins.
  assert.ok(meshes.length >= 8, `expected at least 8 meshes, got ${meshes.length}`);
});

test('upright lab furniture carries a solid collider; overturned debris does not', () => {
  const mats = mockMaterials();
  const workstation = createLabWorkstation(mats, 5);
  const rack = createEquipmentServerRack(mats);
  const cart = createUtilityPushCart(mats, 7);
  const debris = createOverturnedDeskAndChair(mats, 6);

  assert.equal(workstation.userData.isSolidObstacle, true);
  assert.deepEqual(workstation.userData.colliderHalfSize, [0.8, 0.36]);
  assert.equal(rack.userData.isSolidObstacle, true);
  assert.deepEqual(rack.userData.colliderHalfSize, [0.32, 0.34]);
  assert.equal(cart.userData.isSolidObstacle, true);
  assert.deepEqual(cart.userData.colliderHalfSize, [0.4, 0.24]);

  // Collapsed desk + chair are loose debris: the player may clip around them.
  assert.notEqual(debris.userData.isSolidObstacle, true);
});

test('notice board layout is deterministic for a fixed seed', () => {
  const a = createWallNoticeBoard(mockMaterials(), 42);
  const b = createWallNoticeBoard(mockMaterials(), 42);
  const collect = (g: THREE.Group) =>
    g.children.map((c) => {
      const p = c.position;
      return [Math.round(p.x * 1000), Math.round(p.y * 1000), Math.round(p.z * 1000)];
    });
  assert.deepEqual(collect(a), collect(b));
});
