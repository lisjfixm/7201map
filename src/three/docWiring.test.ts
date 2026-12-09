import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { ZoneId } from '../data/laboratoryData';
import { CLUE_DOCUMENTS, type ClueDocumentSpec } from '../data/puzzleData.ts';
import { buildZoneScene } from './zoneRegistry';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustSpriteTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'getContactShadowMat' || prop === 'dispose' || prop === 'applyQualityProfile') return () => shadowMat;
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

/**
 * Reward documents are granted by solving their puzzle, and the recorder tape
 * is collected through the Z30 cassette player; none of these three is mounted
 * as a physical collectible node in its zone. Mirrors the reward-grant map in
 * puzzleEngine and the cassette dispatch in App.
 */
const NON_NODE_DOC_IDS = new Set(['DOC-23-DOSSIER', 'DOC-28-MANUSCRIPT', 'DOC-30-TAPE']);

test('world collectible documents are mounted in their own zone; reward and tape specials are not nodes', () => {
  const mats = createMockMaterials();
  const docsByZone = new Map<ZoneId, ClueDocumentSpec[]>();
  for (const doc of CLUE_DOCUMENTS) {
    const list = docsByZone.get(doc.zoneId) ?? [];
    list.push(doc);
    docsByZone.set(doc.zoneId, list);
  }

  const nodeIdsByZone = new Map<ZoneId, string[]>();
  for (const zoneId of docsByZone.keys()) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    nodeIdsByZone.set(
      zoneId,
      (built.puzzleNodes ?? []).map((n) => n.id),
    );
  }

  for (const doc of CLUE_DOCUMENTS) {
    const nodeIds = nodeIdsByZone.get(doc.zoneId) ?? [];
    if (NON_NODE_DOC_IDS.has(doc.id)) {
      assert.equal(
        nodeIds.includes(doc.id),
        false,
        `${doc.id} must not be a physical collectible node in ${doc.zoneId}`,
      );
    } else {
      assert.ok(
        nodeIds.includes(doc.id),
        `${doc.id} is not mounted as a collectible node in ${doc.zoneId}`,
      );
    }
  }
});
