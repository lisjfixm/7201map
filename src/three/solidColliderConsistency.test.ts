import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustSpriteTex') return tex;
        if (prop === 'getContactShadowMat') return () => shadowMat;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

test('solid colliders in a lab zone are finite, non-degenerate and uniquely identified', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z15', mats, 'F0', 'high');
  const colliders = built.solidColliders ?? [];

  // Z15 is the reagent-lab zone: furniture (workstations, racks, carts, shelves) must
  // register a usable body of solid colliders beyond the archive cabinets.
  assert.ok(colliders.length >= 8, `expected a solid furniture body, got ${colliders.length}`);

  const ids = new Set<string>();
  for (const box of colliders) {
    for (const v of [box.minX, box.maxX, box.minZ, box.maxZ]) {
      assert.ok(Number.isFinite(v), `collider ${box.id} carries a non-finite bound`);
    }
    assert.ok(box.maxX > box.minX, `collider ${box.id} has a zero/negative X span`);
    assert.ok(box.maxZ > box.minZ, `collider ${box.id} has a zero/negative Z span`);
    assert.ok(!ids.has(box.id), `collider id ${box.id} is duplicated`);
    ids.add(box.id);
  }
});

test('every built zone keeps its registered solid colliders well-formed', () => {
  const mats = createMockMaterials();
  for (const zoneId of [
    'Z07', 'Z08', 'Z09', 'Z11', 'Z12', 'Z13',
    'Z14', 'Z16', 'Z17', 'Z18', 'Z19', 'Z20', 'Z21',
    'Z22', 'Z23', 'Z24', 'Z25', 'Z26', 'Z27', 'Z28', 'Z29',
  ] as const) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    for (const box of built.solidColliders ?? []) {
      for (const v of [box.minX, box.maxX, box.minZ, box.maxZ]) {
        assert.ok(Number.isFinite(v), `${zoneId} collider ${box.id} non-finite`);
      }
      assert.ok(box.maxX > box.minX && box.maxZ > box.minZ, `${zoneId} collider ${box.id} degenerate`);
    }
  }
});
