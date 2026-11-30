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
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustSpriteTex') return tex;
        if (prop === 'getContactShadowMat') return () => shadowMat;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

function collectNamedObjects(root: THREE.Object3D): Map<string, THREE.Object3D> {
  const map = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (obj.name) {
      map.set(obj.name, obj);
    }
  });
  return map;
}

const REQUIRED_HIERARCHY = ['RoomShell', 'Furniture', 'Props', 'Fixtures', 'Lights'] as const;

test('Z30, Z31, and Z32 preserve exact RoomShell/Furniture/Props/Fixtures/Lights hierarchy with zero extraneous clutter', () => {
  const mats = createMockMaterials();

  for (const zoneId of ['Z30', 'Z31', 'Z32'] as const) {
    const built = buildZoneScene(zoneId, mats, 'F0', 'high');
    const childNames = built.group.children.map((c) => c.name);
    for (const bucket of REQUIRED_HIERARCHY) {
      assert.ok(childNames.includes(bucket), `${zoneId} missing top-level group ${bucket}`);
    }
    assert.equal(
      childNames.length,
      REQUIRED_HIERARCHY.length,
      `${zoneId} should keep clean 5-group hierarchy, got: ${childNames.join(', ')}`,
    );
  }
});

test('Z30 Security Guard Post contains all listed separable meshes grounded on y=0', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z30', mats, 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const byName = collectNamedObjects(built.group);

  const expected = [
    'duty_bench_01',
    'monitor_wall_frame_01',
    'key_cabinet_01',
    'baton_rack_01',
    'wooden_baton_01',
    'folding_chair_01',
    'register_book_01',
    'desk_radio_01',
    'cassette_recorder_01',
    'tin_mug_01',
    'wall_clock_01',
    'dropped_flashlight_01',
    'steel_door_01',
    't8_fixture_01',
    'cable_conduit_01',
  ];
  for (const name of expected) {
    assert.ok(byName.has(name), `Z30 missing named object: ${name}`);
  }
  for (let i = 1; i <= 12; i++) {
    const monName = `monitor_${String(i).padStart(2, '0')}`;
    const mon = byName.get(monName);
    assert.ok(mon, `Z30 missing separate monitor mesh: ${monName}`);
    const worldPos = new THREE.Vector3();
    mon.getWorldPosition(worldPos);
    assert.ok(worldPos.y >= 1.35 && worldPos.y <= 1.75, `${monName} height ${worldPos.y.toFixed(2)} out of 1.4-1.7 m band`);
  }

  for (const groundedName of ['duty_bench_01', 'folding_chair_01', 'dropped_flashlight_01']) {
    const box = new THREE.Box3().setFromObject(byName.get(groundedName)!);
    assert.ok(box.min.y >= -0.03 && box.min.y <= 0.04, `Z30 ${groundedName} not grounded: min.y=${box.min.y.toFixed(3)}`);
  }

  assert.ok((built.solidColliders?.length ?? 0) >= 2, 'Z30 must expose solid furniture colliders');
});

test('Z30 exposes one interactive cassette recorder wired to the tape asset with raycast layer', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z30', mats, 'F0', 'high');

  assert.equal(built.cassettePlayers?.length, 1, 'Z30 should register exactly one cassette recorder');
  const cassette = built.cassettePlayers![0];
  assert.equal(cassette.audioUrl, '/assets/audio/tape_01_copy.m4a');
  assert.equal(cassette.audioUrlEn, '/assets/audio/tape_01_en_project_mirror.m4a');
  assert.equal(cassette.isPlaying, false);
  assert.ok(cassette.reelLeft && cassette.reelRight, 'reel refs must resolve');
  assert.ok(cassette.lampMaterial, 'status lamp material must resolve');

  // Every recorder mesh must be on raycast interaction layer 1
  cassette.group.traverse((obj) => {
    assert.ok((obj.layers.mask & 1) !== 0, `${obj.name ?? 'child'} missing interaction layer 1`);
  });

  // Other zones must not carry a cassette recorder
  for (const zoneId of ['Z31', 'Z32', 'Z01'] as const) {
    const other = buildZoneScene(zoneId, mats, 'F0', 'high');
    assert.equal(other.cassettePlayers?.length ?? 0, 0, `${zoneId} should have no cassette recorder`);
  }
});

test('Z31 Mailbox and Bulletin Corridor contains 24 separate mailbox doors, bulletin boards, bench, umbrella bucket, and letters', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z31', mats, 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const byName = collectNamedObjects(built.group);

  const expected = [
    'mailbox_bank_01',
    'mailbox_bank_02',
    'bulletin_board_01',
    'bulletin_board_02',
    'long_bench_01',
    'umbrella_bucket_01',
    'folded_umbrella_01',
    'envelope_stack_01',
    'steel_door_01',
    't8_fixture_01',
    't8_fixture_02',
    't8_fixture_03',
    't8_fixture_04',
    'wall_conduit_01',
    'wall_conduit_02',
  ];
  for (const name of expected) {
    assert.ok(byName.has(name), `Z31 missing named object: ${name}`);
  }
  for (let i = 1; i <= 24; i++) {
    const doorName = `mailbox_door_${String(i).padStart(2, '0')}`;
    assert.ok(byName.has(doorName), `Z31 missing separate mailbox door: ${doorName}`);
  }
  for (let i = 1; i <= 10; i++) {
    const letterName = `dropped_letter_${String(i).padStart(2, '0')}`;
    assert.ok(byName.has(letterName), `Z31 missing floor letter: ${letterName}`);
  }

  for (const groundedName of ['long_bench_01', 'umbrella_bucket_01']) {
    const box = new THREE.Box3().setFromObject(byName.get(groundedName)!);
    assert.ok(box.min.y >= -0.03 && box.min.y <= 0.04, `Z31 ${groundedName} not grounded: min.y=${box.min.y.toFixed(3)}`);
  }

  assert.ok((built.solidColliders?.length ?? 0) >= 4, 'Z31 must expose mailbox/bench/bucket solid colliders');
});

test('Z32 Shared Bathroom contains 3 shower stalls (one curtain drawn aside), 3 pedestal basins, foggy mirror, drain, mop, and bucket', () => {
  const mats = createMockMaterials();
  const built = buildZoneScene('Z32', mats, 'F0', 'high');
  built.group.updateMatrixWorld(true);
  const byName = collectNamedObjects(built.group);

  const expected = [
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
    'steel_door_01',
  ];
  for (const name of expected) {
    assert.ok(byName.has(name), `Z32 missing named object: ${name}`);
  }

  // Verify shower_curtain_02 is visibly drawn aside (smaller Z span than closed shower_curtain_01)
  const c1Size = new THREE.Vector3();
  const c2Size = new THREE.Vector3();
  new THREE.Box3().setFromObject(byName.get('shower_curtain_01')!).getSize(c1Size);
  new THREE.Box3().setFromObject(byName.get('shower_curtain_02')!).getSize(c2Size);
  assert.ok(
    c2Size.z < c1Size.z * 0.55,
    `Z32 shower_curtain_02 should be drawn aside (c2.z=${c2Size.z.toFixed(2)} vs c1.z=${c1Size.z.toFixed(2)})`,
  );

  for (const groundedName of ['washbasin_01', 'washbasin_02', 'washbasin_03', 'shower_partition_01', 'bucket_01']) {
    const box = new THREE.Box3().setFromObject(byName.get(groundedName)!);
    assert.ok(box.min.y >= -0.03 && box.min.y <= 0.04, `Z32 ${groundedName} not grounded: min.y=${box.min.y.toFixed(3)}`);
  }

  assert.ok((built.solidColliders?.length ?? 0) >= 6, 'Z32 must expose washbasin & shower partition solid colliders');
});

test('Z30↔Z04, Z31↔Z05, and Z32↔Z02 have valid bidirectional portals and clear player spawns', () => {
  const mats = createMockMaterials();
  const pairs: [keyof typeof ZONE_MAP, keyof typeof ZONE_MAP][] = [
    ['Z30', 'Z04'],
    ['Z31', 'Z05'],
    ['Z32', 'Z02'],
  ];

  for (const [roomA, roomB] of pairs) {
    const portalsA = computeDoorPortalSpecs(ZONE_MAP[roomA], 'F0');
    const portalsB = computeDoorPortalSpecs(ZONE_MAP[roomB], 'F0');

    const aToB = portalsA.find((p) => p.targetZone === roomB);
    const bToA = portalsB.find((p) => p.targetZone === roomA);
    assert.ok(aToB, `${roomA} missing portal to ${roomB}`);
    assert.ok(bToA, `${roomB} missing portal to ${roomA}`);

    const ret = findMatchingReturnPortal(roomA, roomB, 'F0', aToB, portalsB);
    assert.equal(ret.id, bToA.id, `${roomA}→${roomB} return portal mismatch`);

    const tf = computeAdjacentRoomTransform(aToB, ret, 0.24);
    assert.ok(Number.isFinite(tf.offset[0]) && Number.isFinite(tf.offset[2]), `${roomA}↔${roomB} invalid adjacent transform`);

    // Verify main camera spawn in roomA is not inside any solid collider
    const builtA = buildZoneScene(roomA, mats, 'F0', 'high');
    const spawn = ZONE_MAP[roomA].cameras[0].position;
    for (const box of builtA.solidColliders ?? []) {
      const inside =
        spawn[0] > box.minX - 0.15 &&
        spawn[0] < box.maxX + 0.15 &&
        spawn[2] > box.minZ - 0.15 &&
        spawn[2] < box.maxZ + 0.15;
      assert.equal(inside, false, `${roomA} main spawn overlaps solid collider ${box.id}`);
    }
  }
});
