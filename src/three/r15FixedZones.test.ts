import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { ZoneId } from '../data/laboratoryData';
import { ZONE_BASE_GEOMETRY } from '../data/scaleExpansionData';
import { buildZoneScene } from './zoneRegistry';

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

interface ExpectPiece {
  name: string;
  kind: 'grounded' | 'benchTop' | 'mounted';
}

const PLAN: Partial<Record<ZoneId, ExpectPiece[]>> = {
  Z09: [
    { name: 'z09_junction_box_01', kind: 'mounted' },
    { name: 'z09_cable_bundle_02', kind: 'mounted' },
    { name: 'z09_crate_stack_01', kind: 'grounded' },
    { name: 'z09_wall_shelf_01', kind: 'mounted' },
  ],
  Z10: [
    { name: 'z10_cable_bundle_01', kind: 'mounted' },
    { name: 'z10_junction_box_01', kind: 'mounted' },
    { name: 'z10_crate_stack_01', kind: 'grounded' },
  ],
  Z12: [
    { name: 'z12_wall_crack_01', kind: 'mounted' },
    { name: 'z12_drip_streak_01', kind: 'mounted' },
  ],
  Z13: [
    { name: 'z13_cable_bundle_01', kind: 'mounted' },
    { name: 'z13_junction_box_01', kind: 'mounted' },
    { name: 'z13_supply_cart_01', kind: 'grounded' },
    { name: 'z13_wall_shelf_01', kind: 'mounted' },
  ],
  Z14: [
    { name: 'z14_junction_box_01', kind: 'mounted' },
    { name: 'z14_junction_box_02', kind: 'mounted' },
    { name: 'z14_cable_bundle_01', kind: 'mounted' },
  ],
  Z16: [
    { name: 'z16_wall_shelf_01', kind: 'mounted' },
    { name: 'z16_waste_bin_01', kind: 'grounded' },
    { name: 'z16_cable_bundle_01', kind: 'mounted' },
  ],
  Z17: [
    { name: 'z17_crate_stack_01', kind: 'grounded' },
    { name: 'z17_cable_bundle_01', kind: 'mounted' },
    { name: 'z17_junction_box_01', kind: 'mounted' },
    { name: 'z17_insulated_pipe_01', kind: 'mounted' },
  ],
  Z20: [
    { name: 'z20_paper_stack_01', kind: 'grounded' },
    { name: 'z20_wall_crack_01', kind: 'mounted' },
  ],
  Z21: [{ name: 'z21_cable_bundle_01', kind: 'mounted' }],
  Z30: [
    { name: 'z30_wall_shelf_01', kind: 'mounted' },
    { name: 'z30_wall_placard_01', kind: 'mounted' },
  ],
  Z31: [
    { name: 'z31_wall_shelf_01', kind: 'mounted' },
    { name: 'z31_junction_box_01', kind: 'mounted' },
  ],
  Z32: [
    { name: 'z32_floor_drain_grille_01', kind: 'grounded' },
    { name: 'z32_wall_shelf_01', kind: 'mounted' },
  ],
  Z35: [
    { name: 'z35_crate_stack_01', kind: 'grounded' },
    { name: 'z35_junction_box_01', kind: 'mounted' },
    { name: 'z35_cable_bundle_01', kind: 'mounted' },
  ],
  Z38: [
    { name: 'z38_cable_bundle_01', kind: 'mounted' },
    { name: 'z38_junction_box_01', kind: 'mounted' },
    { name: 'z38_waste_bin_01', kind: 'grounded' },
  ],
  Z40: [
    { name: 'z40_specimen_jar_trolley_01', kind: 'benchTop' },
    { name: 'z40_wall_shelf_01', kind: 'mounted' },
    { name: 'z40_junction_box_01', kind: 'mounted' },
  ],
  Z43: [
    { name: 'z43_junction_box_01', kind: 'mounted' },
    { name: 'z43_wall_placard_01', kind: 'mounted' },
    { name: 'z43_cable_bundle_01', kind: 'mounted' },
  ],
};

function indexByName(root: THREE.Group): Map<string, THREE.Object3D> {
  const byName = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (obj.name) byName.set(obj.name, obj);
  });
  return byName;
}

for (const [zoneId, pieces] of Object.entries(PLAN) as [ZoneId, ExpectPiece[]][]) {
  test(`${zoneId} R15 fixed-scale pieces stay finite and inside the data shell bounds`, () => {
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
      assert.ok(box.min.x >= -geo.width / 2 - tol, `${piece.name} west edge inside bound (min.x=${box.min.x})`);
      assert.ok(box.max.x <= geo.width / 2 + tol, `${piece.name} east edge inside bound (max.x=${box.max.x})`);
      assert.ok(box.min.z >= -geo.depth / 2 - tol, `${piece.name} north edge inside bound (min.z=${box.min.z})`);
      assert.ok(box.max.z <= geo.depth / 2 + tol, `${piece.name} south edge inside bound (max.z=${box.max.z})`);
      assert.ok(box.max.y <= geo.height + tol, `${piece.name} top below ceiling (max.y=${box.max.y})`);

      if (piece.kind === 'grounded') {
        assert.ok(box.min.y > -0.02, `${piece.name} does not sink below the floor`);
        assert.ok(box.min.y < 0.04, `${piece.name} rests on the floor, not floating`);
      } else if (piece.kind === 'benchTop') {
        assert.ok(box.min.y > 0.05, `${piece.name} sits on a bench/plinth, not on the floor`);
      } else {
        assert.ok(box.max.y <= geo.height + 0.2, `${piece.name} does not pierce the ceiling`);
      }

      const mountOrigin = obj.userData.mountOrigin as string | undefined;
      if (piece.kind === 'mounted') {
        assert.ok(mountOrigin, `${piece.name} carries a mountOrigin marker`);
      }
    }
  });
}

test('R15 fixed zones keep their native fixtures (Z32 five native facilities)', () => {
  const built = buildZoneScene('Z32', mockMaterials(), 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const byName = indexByName(built.group);
  for (const fixture of [
    'shower_partition_01',
    'shower_partition_02',
    'shower_partition_03',
    'shower_head_01',
    'shower_head_02',
    'shower_head_03',
    'shower_curtain_01',
    'shower_curtain_02',
    'shower_curtain_03',
    'washbasin_01',
    'washbasin_02',
    'washbasin_03',
    'long_mirror_01',
    'drain_channel_01',
    'mop_01',
    'bucket_01',
  ]) {
    assert.ok(byName.has(fixture), `Z32 missing native fixture ${fixture}`);
  }
});
