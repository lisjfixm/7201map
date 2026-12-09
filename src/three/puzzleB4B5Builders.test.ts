import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { ZoneId } from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry.ts';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (
          prop === 'contactShadowTex' ||
          prop === 'mistPuffTex' ||
          prop === 'dustSpriteTex' ||
          prop === 'dustMoteTex'
        ) {
          return tex;
        }
        if (prop === 'getContactShadowMat' || prop === 'dispose' || prop === 'applyQualityProfile') {
          return () => shadowMat;
        }
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

// Builders aligned this round: signature now accepts the second `quality` preset,
// defaulting to 'high' for backward compatibility. Expected native puzzle node counts
// are frozen here so a signature/rewiring regression cannot silently drop wiring.
// Enhancement clue nodes (DOC-*) are attached separately by applyZoneEnhancements and
// are excluded from the native count.
const ALIGNED_BUILDERS: Array<{ zoneId: ZoneId; expectedNodes: number }> = [
  { zoneId: 'Z21', expectedNodes: 0 },
  { zoneId: 'Z25', expectedNodes: 3 },
  { zoneId: 'Z26', expectedNodes: 3 },
  { zoneId: 'Z27', expectedNodes: 3 },
  { zoneId: 'Z29', expectedNodes: 4 },
];

// Clutter-connected B4B5 / puzzle rooms whose papers/rubble/scuffs already route through
// scaleInstancedClutterCount; the budget path must build cleanly on every tier.
const CLUTTER_ZONES: ZoneId[] = [
  'Z15',
  'Z16',
  'Z18',
  'Z19',
  'Z20',
  'Z22',
  'Z23',
  'Z24',
  'Z28',
];

const TIERS = ['standard', 'high', 'ultra'] as const;

test('aligned B4B5 / puzzle builders resolve on every quality tier and keep puzzle node wiring', () => {
  const mats = createMockMaterials();
  for (const { zoneId, expectedNodes } of ALIGNED_BUILDERS) {
    for (const quality of TIERS) {
      const built = buildZoneScene(zoneId, mats, 'F0', quality);
      assert.ok(built.group.children.length > 0, `${zoneId} ${quality} group must not be empty`);
      const nativeNodes = (built.puzzleNodes ?? []).filter((node) => node.id.startsWith(zoneId));
      assert.equal(nativeNodes.length, expectedNodes, `${zoneId} ${quality} puzzle node count`);
      for (const node of nativeNodes) {
        assert.ok(node.mesh, `${zoneId} ${node.id} must keep its interactive mesh`);
        assert.equal(node.zoneId, zoneId);
      }
    }
  }
});

test('aligned builders stay backward-compatible when the quality preset is omitted (default high)', () => {
  const mats = createMockMaterials();
  for (const { zoneId, expectedNodes } of ALIGNED_BUILDERS) {
    const built = buildZoneScene(zoneId, mats, 'F0');
    assert.ok(built.group.children.length > 0, `${zoneId} default group must not be empty`);
    const nativeNodes = (built.puzzleNodes ?? []).filter((node) => node.id.startsWith(zoneId));
    assert.equal(nativeNodes.length, expectedNodes, `${zoneId} default node count`);
  }
});

test('clutter-connected B4B5 / puzzle rooms build on every tier without dropping navigation fixtures', () => {
  const mats = createMockMaterials();
  for (const zoneId of CLUTTER_ZONES) {
    for (const quality of TIERS) {
      const built = buildZoneScene(zoneId, mats, 'F0', quality);
      assert.ok(built.group.children.length > 0, `${zoneId} ${quality} group must not be empty`);
      // Every room keeps at least its room shell + fixture lights after the budget trim.
      let meshCount = 0;
      built.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) meshCount += 1;
      });
      assert.ok(meshCount > 0, `${zoneId} ${quality} must retain meshes after clutter scaling`);
    }
  }
});
