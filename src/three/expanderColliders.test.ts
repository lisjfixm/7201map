import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { buildExpandedZoneScene } from './scaleExpander';
import { registerArchiveCabinets } from './archiveCabinets';
import type { ZoneId } from '../data/laboratoryData';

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

const EXPANDER_CASES: [ZoneId, 'A' | 'B' | 'C'][] = [
  ['Z02', 'A'],
  ['Z05', 'A'],
  ['Z05', 'C'],
  ['Z11', 'B'],
  ['Z15', 'A'],
  ['Z18', 'C'],
  ['Z23', 'B'],
];

test('expanded-zone solid colliders are finite, non-degenerate and uniquely identified', () => {
  const mats = createMockMaterials();
  for (const [zoneId, scale] of EXPANDER_CASES) {
    const built = buildExpandedZoneScene(zoneId, mats, scale);
    const { solidColliders } = registerArchiveCabinets(built.group, zoneId);

    const ids = new Set<string>();
    for (const c of solidColliders) {
      assert.ok(
        [c.minX, c.maxX, c.minZ, c.maxZ].every(Number.isFinite),
        `${zoneId} ${scale} has non-finite collider bounds`,
      );
      assert.ok(c.maxX > c.minX, `${zoneId} ${scale} has a degenerate X span`);
      assert.ok(c.maxZ > c.minZ, `${zoneId} ${scale} has a degenerate Z span`);
      assert.equal(ids.has(c.id), false, `${zoneId} ${scale} duplicate collider id ${c.id}`);
      ids.add(c.id);
    }
  }
});

test('Z05 expanded gallery registers its wall-fixed display cases as solid bodies', () => {
  const mats = createMockMaterials();
  const built = buildExpandedZoneScene('Z05', mats, 'A');
  const { solidColliders } = registerArchiveCabinets(built.group, 'Z05');
  assert.ok(solidColliders.length >= 2, 'Z05 A should keep its vitrines as solid obstacles');
});
