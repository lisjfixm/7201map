import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { ZONE_MAP, ZONES, type ZoneId } from '../data/laboratoryData';
import { CREATURE_INSPECTIONS, getCreatureInspection } from '../data/creatureInspections';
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

const EXPECTED: Record<string, { id: string; zoneId: ZoneId; label: string }> = {
  Z07: { id: 'creature-muwen', zoneId: 'Z07', label: '耳穆聞' },
  Z11: { id: 'creature-gongzhan', zoneId: 'Z11', label: '眼龔瞻' },
  Z15: { id: 'creature-qixun', zoneId: 'Z15', label: '鼻祁薰' },
  Z18: { id: 'creature-luoyu', zoneId: 'Z18', label: '口駱飫' },
};

test('Z07 / Z11 / Z15 / Z18 each register one creature target, split from the prop chain', () => {
  const mats = createMockMaterials();
  for (const [zoneId, expected] of Object.entries(EXPECTED)) {
    const built = buildZoneScene(zoneId as ZoneId, mats, 'F0', 'high');
    const creatures = built.creatureTargets ?? [];
    assert.equal(creatures.length, 1, `${zoneId} creature target count`);

    const creature = creatures[0];
    assert.equal(creature.id, expected.id);
    assert.equal(creature.zoneId, expected.zoneId);
    assert.equal(creature.label, expected.label);
    assert.ok(creature.label.trim().length > 0);
    assert.ok(creature.group instanceof THREE.Group, `${expected.id} target group`);
    assert.ok(creature.group.children.length > 0, `${expected.id} group carries the creature rig`);
    assert.ok(
      (creature.group.layers.mask & (1 << 1)) !== 0,
      `${expected.id} on interactive layer 1`,
    );

    // The creature group must be mounted under the zone group (existing release path covers it).
    let mounted = false;
    built.group.traverse((obj) => {
      if (obj === creature.group) mounted = true;
    });
    assert.ok(mounted, `${expected.id} group is attached to the zone group`);

    // Creature chain stays separate from inspectable props.
    const props = built.inspectableProps ?? [];
    assert.equal(props.includes(creature), false, `${expected.id} is not registered as a prop`);
  }
});

/** Creature kind suffix expected after the `creature-` id prefix, per locked copy. */
const EXPECTED_KIND: Record<string, 'muwen' | 'gongzhan' | 'qixun' | 'luoyu'> = {
  Z07: 'muwen',
  Z11: 'gongzhan',
  Z15: 'qixun',
  Z18: 'luoyu',
};

test('creature id prefix, zoneId and label all match the locked inspection specs', () => {
  const specs = new Map(CREATURE_INSPECTIONS.map((spec) => [spec.id, spec]));
  for (const zoneId of Object.keys(EXPECTED)) {
    const built = buildZoneScene(zoneId as ZoneId, createMockMaterials(), 'F0', 'high');
    const creature = (built.creatureTargets ?? [])[0];

    // Id suffix carries the locked kind; the prefix stays `creature-`.
    const kind = EXPECTED_KIND[zoneId];
    assert.equal(creature.id, `creature-${kind}`, `${zoneId} id prefix / kind`);

    // The target's registered zone exists in the laboratory data map.
    assert.ok(ZONE_MAP[creature.zoneId], `${zoneId} registers an unknown zone ${creature.zoneId}`);
    assert.equal(creature.zoneId, zoneId, `${zoneId} target zoneId matches its slot`);

    // Locked inspection spec resolves by id and agrees on zone + title.
    const spec = specs.get(creature.id);
    assert.ok(spec, `${creature.id} has a locked inspection spec`);
    assert.equal(spec!.kind, kind, `${creature.id} spec kind`);
    assert.equal(spec!.zoneId, creature.zoneId, `${creature.id} spec zoneId agrees with target`);
    assert.equal(creature.label, spec!.title, `${creature.id} label matches locked name`);

    // The resolver path used by the engine card chain agrees with the spec table.
    assert.equal(getCreatureInspection(creature.id)?.title, spec!.title);
  }
});

/** Locked local spawn position (x, z) and facing yaw for each aberration. */
const EXPECTED_SPAWN: Record<string, { x: number; z: number; yaw: number }> = {
  Z07: { x: -6.9, z: -5.5, yaw: Math.PI / 2 - 0.35 },
  Z11: { x: -8.0, z: 1.12, yaw: Math.PI + 0.18 },
  Z15: { x: -7.4, z: -4.7, yaw: Math.PI / 2 - 0.25 },
  Z18: { x: -8.4, z: -6.6, yaw: Math.PI / 2 + 0.3 },
};

function closeTo(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} !~= ${expected}`);
}

test('four aberrations hold the locked local spawn position and facing yaw', () => {
  for (const [zoneId, spawn] of Object.entries(EXPECTED_SPAWN)) {
    const built = buildZoneScene(zoneId as ZoneId, createMockMaterials(), 'F0', 'high');
    const creature = (built.creatureTargets ?? [])[0];
    assert.ok(creature, `${zoneId} registers a creature target`);

    closeTo(creature.group.position.x, spawn.x);
    closeTo(creature.group.position.z, spawn.z);
    // Feet sit on the zone floor; the rig raises its own torso via local offsets.
    closeTo(creature.group.position.y, 0);
    closeTo(creature.group.rotation.y, spawn.yaw);
  }
});

test('Z07 / Z11 / Z15 / Z18 are each reachable through at least one inbound door', () => {
  const inboundTargets = new Set<ZoneId>();
  for (const zone of ZONES) {
    for (const conn of zone.connections) {
      if (conn.targetId !== null && conn.targetId !== zone.id) {
        inboundTargets.add(conn.targetId);
      }
    }
  }

  for (const zoneId of Object.keys(EXPECTED) as ZoneId[]) {
    assert.ok(
      inboundTargets.has(zoneId),
      `${zoneId} creature zone is isolated: no inbound connection reaches it`,
    );
  }
});
