import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ZONE_MAP } from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import { buildZoneScene } from './zoneRegistry';
import { computeDoorPortalSpecs } from './firstPersonController';
import { computeAdjacentRoomTransform, findMatchingReturnPortal } from './portalAlignment';

function createMockMaterials(): LabMaterialLibrary {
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

const REQUIRED_HIERARCHY = ['RoomShell', 'Furniture', 'Props', 'Fixtures', 'Lights'] as const;

const NEW_ROOMS = ['Z35', 'Z38', 'Z40', 'Z43'] as const;

test('Z35/Z38/Z40/Z43 keep the five-group hierarchy and resolve a builder', () => {
  const mats = createMockMaterials();
  for (const zoneId of NEW_ROOMS) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    const childNames = built.group.children.map((c) => c.name);
    for (const bucket of REQUIRED_HIERARCHY) {
      assert.ok(childNames.includes(bucket), `${zoneId} missing top-level group ${bucket}`);
    }
    assert.ok(built.group.children.length >= REQUIRED_HIERARCHY.length, `${zoneId} group empty`);
  }
});

test('Z35 tape archive carries shelves, repair bench, reels, headphones and hiding cabinet', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z35', mats, 'F0', 'high');
  const byName = new Map<string, THREE.Object3D>();
  built.group.traverse((o) => o.name && byName.set(o.name, o));
  for (const name of [
    'shelf_row_north',
    'shelf_row_south',
    'repair_bench_01',
    'tape_deck_01',
    'tape_reel_left',
    'tape_reel_right',
    'headphones_01',
    'note_pad_01',
    'hiding_cabinet_01',
    'ceiling_pipe_01',
    'amber_work_lamp_01',
  ]) {
    assert.ok(byName.has(name), `Z35 missing ${name}`);
  }
});

test('Z38 machine room carries monitor wall, VTR racks, duty bed and hazard frame', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z38', mats, 'F0', 'high');
  const byName = new Map<string, THREE.Object3D>();
  built.group.traverse((o) => o.name && byName.set(o.name, o));
  for (const name of [
    'monitor_rack_frame',
    'vtr_rack_0',
    'vtr_rack_1',
    'vtr_rack_2',
    'duty_bed_01',
    'hazard_frame_floor',
    'cable_conduit_01',
    'bench_lamp_01',
  ]) {
    assert.ok(byName.has(name), `Z38 missing ${name}`);
  }
  let screens = 0;
  byName.forEach((_o, name) => {
    if (name.startsWith('monitor_screen_')) screens += 1;
  });
  assert.equal(screens, 12, 'Z38 should carry twelve monitor screens');
});

test('Z40 specimen room carries cabinets, processing bench, trolley, sink and apron', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z40', mats, 'F0', 'high');
  const byName = new Map<string, THREE.Object3D>();
  built.group.traverse((o) => o.name && byName.set(o.name, o));
  for (const name of [
    'specimen_cabinet_0',
    'specimen_cabinet_1',
    'processing_bench_01',
    'specimen_trolley_01',
    'sink_01',
    'tap_01',
    'worn_apron_01',
    'hood_lamp_01',
  ]) {
    assert.ok(byName.has(name), `Z40 missing ${name}`);
  }
});

test('Z43 observation corridor carries one-way glass, handrail, chair, record board and curtain', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z43', mats, 'F0', 'high');
  const byName = new Map<string, THREE.Object3D>();
  built.group.traverse((o) => o.name && byName.set(o.name, o));
  for (const name of [
    'one_way_glass_run',
    'handrail_01',
    'observation_chair_01',
    'record_board_01',
    'curtain_alcove_01',
  ]) {
    assert.ok(byName.has(name), `Z43 missing ${name}`);
  }
});

test('new rooms have valid bidirectional portals back to their hub zones', () => {
  const mats = createMockMaterials();
  const pairs: [keyof typeof ZONE_MAP, keyof typeof ZONE_MAP][] = [
    ['Z35', 'Z09'],
    ['Z38', 'Z13'],
    ['Z40', 'Z15'],
    ['Z43', 'Z18'],
  ];
  for (const [roomA, roomB] of pairs) {
    const portalsA = computeDoorPortalSpecs(ZONE_MAP[roomA], 'F0');
    const portalsB = computeDoorPortalSpecs(ZONE_MAP[roomB], 'F0');
    const aToB = portalsA.find((p) => p.targetZone === roomB);
    const bToA = portalsB.find((p) => p.targetZone === roomA);
    assert.ok(aToB, `${roomA} missing portal to ${roomB}`);
    assert.ok(bToA, `${roomB} missing portal to ${roomA}`);
    const ret = findMatchingReturnPortal(roomA, roomB, 'F0', aToB!, portalsB);
    assert.equal(ret.id, bToA!.id, `${roomA}→${roomB} return portal mismatch`);
    const tf = computeAdjacentRoomTransform(aToB!, ret, 0.24);
    assert.ok(Number.isFinite(tf.offset[0]) && Number.isFinite(tf.offset[2]), `${roomA}↔${roomB} invalid transform`);

    const builtA = buildZoneScene(roomA, mats, 'F0', 'high');
    const spawn = ZONE_MAP[roomA].cameras[0].position;
    for (const box of builtA.solidColliders ?? []) {
      const inside =
        spawn[0] > box.minX - 0.15 && spawn[0] < box.maxX + 0.15 &&
        spawn[2] > box.minZ - 0.15 && spawn[2] < box.maxZ + 0.15;
      assert.equal(inside, false, `${roomA} spawn overlaps collider ${box.id}`);
    }
  }
});
