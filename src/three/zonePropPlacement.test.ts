import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry';
import { ZONE_BASE_GEOMETRY } from '../data/scaleExpansionData';
import type { ZoneId } from '../data/laboratoryData';

/** Headless mock library: every key resolves to one shared standard material. */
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

type PlacementKind = 'grounded' | 'benchTop' | 'mounted';

interface PlacementExpect {
  name: string;
  kind: PlacementKind;
}

/**
 * R12-D: shared low-poly primitives wired into the rear-half zone builders.
 * Grounded pieces must rest at y = 0; bench-top pieces sit on the counter;
 * mounted pieces hang from walls / ceiling. Every wrapped Box3 stays inside
 * the data-layer shell bounds from ZONE_BASE_GEOMETRY.
 */
const PLACEMENT_PLAN: Partial<Record<ZoneId, PlacementExpect[]>> = {
  Z02: [
    { name: 'z02_cable_bundle_01', kind: 'mounted' },
    { name: 'z02_junction_box_01', kind: 'mounted' },
    { name: 'z02_junction_box_02', kind: 'mounted' },
    { name: 'z02_wall_placard_01', kind: 'mounted' },
  ],
  Z03: [
    { name: 'z03_junction_box_01', kind: 'mounted' },
    { name: 'z03_cable_bundle_01', kind: 'mounted' },
  ],
  Z09: [
    { name: 'z09_hook_rail_01', kind: 'mounted' },
    { name: 'z09_cable_bundle_01', kind: 'mounted' },
  ],
  Z17: [
    { name: 'z17_oil_drum_1', kind: 'grounded' },
    { name: 'z17_oil_drum_2', kind: 'grounded' },
    { name: 'z17_oil_drum_3', kind: 'grounded' },
    { name: 'z17_oil_drum_4', kind: 'grounded' },
    { name: 'z17_crate_stack_1', kind: 'grounded' },
    { name: 'z17_crate_stack_2', kind: 'grounded' },
    { name: 'z17_crate_stack_3', kind: 'grounded' },
    { name: 'z17_cold_bench_01', kind: 'grounded' },
    { name: 'z17_specimen_jar_1', kind: 'benchTop' },
    { name: 'z17_specimen_jar_2', kind: 'benchTop' },
  ],
  Z19: [
    { name: 'z19_crate_stack_1', kind: 'grounded' },
    { name: 'z19_crate_stack_2', kind: 'grounded' },
    { name: 'z19_cable_tray_1', kind: 'mounted' },
    { name: 'z19_cable_tray_2', kind: 'mounted' },
    { name: 'z19_cable_tray_3', kind: 'mounted' },
  ],
  Z22: [{ name: 'z22_cable_spool_01', kind: 'grounded' }],
  Z24: [
    { name: 'z24_cable_tray_01', kind: 'mounted' },
    { name: 'z24_vent_grille_01', kind: 'mounted' },
  ],
  Z25: [
    { name: 'z25_specimen_jar_1', kind: 'benchTop' },
    { name: 'z25_specimen_jar_2', kind: 'benchTop' },
  ],
  Z26: [
    { name: 'z26_fume_hood_01', kind: 'grounded' },
    { name: 'z26_glassware_rack_01', kind: 'grounded' },
    { name: 'z26_titration_stand_01', kind: 'grounded' },
    { name: 'z26_analytical_balance_01', kind: 'grounded' },
    { name: 'z26_bench_beaker_01', kind: 'benchTop' },
    { name: 'z26_bench_flask_01', kind: 'benchTop' },
  ],
  Z27: [
    { name: 'z27_backup_boiler_01', kind: 'grounded' },
    { name: 'z27_spare_handwheel_01', kind: 'mounted' },
    { name: 'z27_spare_gauge_01', kind: 'mounted' },
  ],
  Z30: [{ name: 'tool_workbench_01', kind: 'grounded' }],
  Z31: [
    { name: 'z31_wall_placard_01', kind: 'mounted' },
    { name: 'z31_hook_rail_01', kind: 'mounted' },
  ],
  Z32: [{ name: 'z32_waste_bin_01', kind: 'grounded' }],
  Z35: [{ name: 'z35_wall_shelf_01', kind: 'mounted' }],
  Z38: [
    { name: 'cable_tray_north_01', kind: 'mounted' },
    { name: 'cable_tray_south_01', kind: 'mounted' },
  ],
  Z40: [
    { name: 'z40_glassware_rack_01', kind: 'grounded' },
    { name: 'specimen_jar_rack_1', kind: 'benchTop' },
    { name: 'specimen_jar_rack_2', kind: 'benchTop' },
    { name: 'specimen_jar_rack_3', kind: 'benchTop' },
    { name: 'processing_bench_beaker_01', kind: 'benchTop' },
    { name: 'processing_bench_flask_01', kind: 'benchTop' },
  ],
  Z43: [{ name: 'z43_vent_grille_01', kind: 'mounted' }],
};

function indexByName(root: THREE.Group): Map<string, THREE.Object3D> {
  const byName = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (obj.name) byName.set(obj.name, obj);
  });
  return byName;
}

for (const [zoneId, expects] of Object.entries(PLACEMENT_PLAN) as [ZoneId, PlacementExpect[]][]) {
  test(`${zoneId} R12-D primitives stay inside the data shell bounds`, () => {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
    built.group.updateMatrixWorld(true);
    const byName = indexByName(built.group);

    for (const expect of expects) {
      const obj = byName.get(expect.name);
      assert.ok(obj, `${zoneId} primitive ${expect.name} is present`);

      const box = new THREE.Box3().setFromObject(obj);
      assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x), `${expect.name} x bounds finite`);
      assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${expect.name} y bounds finite`);
      assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z), `${expect.name} z bounds finite`);

      const tol = 0.05;
      assert.ok(box.min.x >= -geo.width / 2 - tol, `${expect.name} west edge ${box.min.x.toFixed(3)} within ±${(geo.width / 2).toFixed(3)}`);
      assert.ok(box.max.x <= geo.width / 2 + tol, `${expect.name} east edge ${box.max.x.toFixed(3)} within ±${(geo.width / 2).toFixed(3)}`);
      assert.ok(box.min.z >= -geo.depth / 2 - tol, `${expect.name} north edge ${box.min.z.toFixed(3)} within ±${(geo.depth / 2).toFixed(3)}`);
      assert.ok(box.max.z <= geo.depth / 2 + tol, `${expect.name} south edge ${box.max.z.toFixed(3)} within ±${(geo.depth / 2).toFixed(3)}`);
      assert.ok(box.max.y <= geo.height + tol, `${expect.name} top ${box.max.y.toFixed(3)} below ceiling ${geo.height}`);

      if (expect.kind === 'grounded') {
        assert.ok(box.min.y > -0.02, `${expect.name} does not sink below the floor`);
        assert.ok(box.min.y < 0.04, `${expect.name} rests on the floor, not floating`);
      }
    }
  });
}

test('R13 rear-half wired primitives record mount origins and rest on their supports', () => {
  const mats = mockMaterials();

  const mountedMarkers: Array<[ZoneId, string, string]> = [
    ['Z02', 'z02_cable_bundle_01', 'run-centre'],
    ['Z02', 'z02_junction_box_01', 'wall-face'],
    ['Z02', 'z02_junction_box_02', 'wall-face'],
    ['Z02', 'z02_wall_placard_01', 'wall-face'],
    ['Z03', 'z03_junction_box_01', 'wall-face'],
    ['Z03', 'z03_cable_bundle_01', 'run-centre'],
    ['Z09', 'z09_hook_rail_01', 'wall-face'],
    ['Z09', 'z09_cable_bundle_01', 'run-centre'],
    ['Z19', 'z19_cable_tray_1', 'tray-centre'],
    ['Z19', 'z19_cable_tray_2', 'tray-centre'],
    ['Z19', 'z19_cable_tray_3', 'tray-centre'],
    ['Z24', 'z24_cable_tray_01', 'tray-centre'],
    ['Z24', 'z24_vent_grille_01', 'wall-face'],
    ['Z31', 'z31_wall_placard_01', 'wall-face'],
    ['Z31', 'z31_hook_rail_01', 'wall-face'],
    ['Z35', 'z35_wall_shelf_01', 'wall-face'],
    ['Z43', 'z43_vent_grille_01', 'wall-face'],
  ];
  for (const [zoneId, name, origin] of mountedMarkers) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    built.group.updateMatrixWorld(true);
    const obj = indexByName(built.group).get(name);
    assert.ok(obj, `${zoneId} ${name} is present`);
    assert.equal(obj!.userData.mountOrigin, origin, `${name} mount origin`);
    const box = new THREE.Box3().setFromObject(obj!);
    assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${name} y finite`);
  }

  const benchTopSupports: Array<[ZoneId, string, number]> = [
    ['Z17', 'z17_specimen_jar_1', 0.88],
    ['Z17', 'z17_specimen_jar_2', 0.88],
    ['Z25', 'z25_specimen_jar_1', 0.32],
    ['Z25', 'z25_specimen_jar_2', 0.32],
  ];
  for (const [zoneId, name, supportY] of benchTopSupports) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    built.group.updateMatrixWorld(true);
    const obj = indexByName(built.group).get(name);
    assert.ok(obj, `${zoneId} ${name} is present`);
    const box = new THREE.Box3().setFromObject(obj!);
    assert.ok(Math.abs(box.min.y - supportY) < 1e-6, `${name} bottom ${box.min.y} rests on support ${supportY}`);
  }
});

test('Z32 shared bathroom keeps its native fixtures and gains no lab furniture', () => {
  const built = buildZoneScene('Z32', mockMaterials(), 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const byName = indexByName(built.group);
  for (const fixture of ['shower_partition_01', 'shower_head_01', 'washbasin_01', 'long_mirror_01', 'drain_channel_01']) {
    assert.ok(byName.has(fixture), `${fixture} retained`);
  }
  const leftoverLabNames = [...byName.keys()].filter((n) =>
    /fume_hood|glassware_rack|titration|balance|boiler|specimen_jar|tool_workbench|cable_tray/.test(n),
  );
  assert.equal(leftoverLabNames.length, 0, 'Z32 carries no experimental furniture');
});

test('R12-D rear-half builders lay floor and ceiling matching the ZONE_BASE_GEOMETRY truth', () => {
  for (const zoneId of Object.keys(PLACEMENT_PLAN) as ZoneId[]) {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
    built.group.updateMatrixWorld(true);

    let floorWidth = 0;
    let floorDepth = 0;
    let ceilingY = 0;
    built.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.userData.isRoomShell !== true) return;
      const plane = obj.geometry as THREE.PlaneGeometry;
      if (!(plane instanceof THREE.PlaneGeometry)) return;
      const params = plane.parameters as { width?: number; height?: number };
      if (Math.abs(obj.rotation.x + Math.PI / 2) < 1e-4) {
        floorWidth = params.width ?? 0;
        floorDepth = params.height ?? 0;
      } else if (Math.abs(obj.rotation.x - Math.PI / 2) < 1e-4) {
        ceilingY = obj.position.y;
      }
    });

    assert.ok(floorWidth > 0 && floorDepth > 0, `${zoneId} shell floor is laid`);
    assert.ok(Math.abs(floorWidth - geo.width) < 1e-6, `${zoneId} floor width ${floorWidth} != ${geo.width}`);
    assert.ok(Math.abs(floorDepth - geo.depth) < 1e-6, `${zoneId} floor depth ${floorDepth} != ${geo.depth}`);
    assert.ok(Math.abs(ceilingY - geo.height) < 1e-6, `${zoneId} ceiling ${ceilingY} != ${geo.height}`);
  }
});

test('registered solid colliders for the R12-D zones are finite and non-degenerate', () => {
  for (const zoneId of Object.keys(PLACEMENT_PLAN) as ZoneId[]) {
    const built = buildZoneScene(zoneId, mockMaterials(), 'F0', 'high');
    for (const collider of built.solidColliders ?? []) {
      assert.ok(Number.isFinite(collider.minX) && Number.isFinite(collider.maxX), `${zoneId} ${collider.id} x finite`);
      assert.ok(Number.isFinite(collider.minZ) && Number.isFinite(collider.maxZ), `${zoneId} ${collider.id} z finite`);
      assert.ok(collider.maxX > collider.minX, `${zoneId} ${collider.id} x non-degenerate`);
      assert.ok(collider.maxZ > collider.minZ, `${zoneId} ${collider.id} z non-degenerate`);
    }
  }
});
