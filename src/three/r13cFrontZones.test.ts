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
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex' || prop === 'dustSpriteTex') return tex;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'getContactShadowMat') return () => mat;
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

/**
 * R13-C: shared primitives wired into the front-half builders. Each named piece
 * must produce a finite hierarchy, stay inside the data-layer shell bounds, and
 * grounded pieces must rest on the -0.02..0.04 m floor band; mounted pieces
 * must not pierce the ceiling.
 */
interface ExpectPiece {
  name: string;
  kind: 'grounded' | 'benchTop' | 'mounted';
}

const R13C_PLAN: Partial<Record<ZoneId, ExpectPiece[]>> = {
  Z04: [{ name: 'z04_supply_cart_01', kind: 'grounded' }],
  Z05: [
    { name: 'z05_specimen_jar_01', kind: 'benchTop' },
    { name: 'z05_crate_stack_01', kind: 'grounded' },
  ],
  Z07: [{ name: 'z07_supply_cart_01', kind: 'grounded' }],
  Z10: [
    { name: 'z10_cable_tray_01', kind: 'mounted' },
    { name: 'z10_cable_spool_01', kind: 'grounded' },
  ],
  Z11: [{ name: 'z11_cable_tray_01', kind: 'mounted' }],
  Z13: [
    { name: 'z13_cable_tray_01', kind: 'mounted' },
    { name: 'z13_vent_grille_01', kind: 'mounted' },
  ],
};

function indexByName(root: THREE.Group): Map<string, THREE.Object3D> {
  const byName = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (obj.name) byName.set(obj.name, obj);
  });
  return byName;
}

for (const [zoneId, pieces] of Object.entries(R13C_PLAN) as [ZoneId, ExpectPiece[]][]) {
  test(`${zoneId} R13-C primitives stay finite and inside the data shell bounds`, () => {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
    built.group.updateMatrixWorld(true);
    const byName = indexByName(built.group);

    for (const piece of pieces) {
      const obj = byName.get(piece.name);
      assert.ok(obj, `${zoneId} primitive ${piece.name} is present`);

      const box = new THREE.Box3().setFromObject(obj);
      assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x), `${piece.name} x finite`);
      assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${piece.name} y finite`);
      assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z), `${piece.name} z finite`);

      const tol = 0.05;
      assert.ok(box.min.x >= -geo.width / 2 - tol, `${piece.name} west edge inside bound`);
      assert.ok(box.max.x <= geo.width / 2 + tol, `${piece.name} east edge inside bound`);
      assert.ok(box.min.z >= -geo.depth / 2 - tol, `${piece.name} north edge inside bound`);
      assert.ok(box.max.z <= geo.depth / 2 + tol, `${piece.name} south edge inside bound`);
      assert.ok(box.max.y <= geo.height + tol, `${piece.name} top below ceiling`);

      if (piece.kind === 'grounded') {
        assert.ok(box.min.y > -0.02, `${piece.name} does not sink below the floor`);
        assert.ok(box.min.y < 0.04, `${piece.name} rests on the floor, not floating`);
      } else if (piece.kind === 'benchTop') {
        assert.ok(box.min.y > 0.05, `${piece.name} sits on a bench/plinth, not on the floor`);
      } else {
        assert.ok(box.max.y <= geo.height + 0.2, `${piece.name} does not pierce the ceiling`);
      }
    }
  });
}

test('R13-C front-half builders keep their creatures, CRT grid and key fixtures intact', () => {
  const built = buildZoneScene('Z13', mockMaterials(), 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const crtBoxes: THREE.Box3[] = [];
  built.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry) {
      const size = obj.geometry.parameters as { width?: number; height?: number; depth?: number };
      if (Math.abs((size.width ?? 0) - 0.54) < 1e-6 && Math.abs((size.height ?? 0) - 0.56) < 1e-6) {
        crtBoxes.push(new THREE.Box3().setFromObject(obj));
      }
    }
  });
  assert.equal(crtBoxes.length, 12, 'Z13 keeps the 4x3 CRT monitor grid');

  const z07 = buildZoneScene('Z07', mockMaterials(), 'F0', 'high');
  assert.ok(z07.creatureTargets && z07.creatureTargets.length === 1, 'Z07 keeps its muwen target');

  const z11 = buildZoneScene('Z11', mockMaterials(), 'F0', 'high');
  assert.ok(z11.creatureTargets && z11.creatureTargets.length === 1, 'Z11 keeps its gongzhan target');
});
