import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { createCreature, type CreatureHandle, type CreatureKind } from './creatures.ts';
import { isWithinShapeBounds } from './creatureShape.ts';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'getContactShadowMat') return () => mat;
        if (prop === 'materials') return [mat];
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

const KINDS: CreatureKind[] = ['muwen', 'gongzhan', 'qixun', 'luoyu'];

const SIGNATURE_PARTS: Record<CreatureKind, string[]> = {
  muwen: ['CreatureEarL', 'CreatureEarR', 'CreatureRib', 'CreatureSpine'],
  gongzhan: ['CreatureEyeStalk', 'CreatureEye', 'CreatureSocket', 'CreatureCollar'],
  qixun: ['CreatureNose', 'CreatureMist', 'CreatureSac', 'CreatureElbow'],
  luoyu: ['CreatureMouth', 'CreatureMouthInner', 'CreatureTeeth', 'CreatureJaw', 'CreatureSpine', 'CreatureCollar'],
};

test('each creature builds, ticks 30 frames, and disposes without throwing', () => {
  for (const kind of KINDS) {
    const mats = createMockMaterials();
    const creature: CreatureHandle = createCreature(kind, mats, { quality: 'high' });
    assert.ok(creature.group instanceof THREE.Group);
    for (let i = 0; i < 30; i++) {
      creature.tick(i / 30, 1 / 30);
    }
    creature.dispose();
    assert.equal(creature.group.children.length, 0);
  }
});

test('every creature carries its signature feature parts', () => {
  for (const kind of KINDS) {
    const mats = createMockMaterials();
    const creature = createCreature(kind, mats, { quality: 'high' });
    for (const partName of SIGNATURE_PARTS[kind]) {
      const part = creature.group.getObjectByName(partName);
      assert.ok(part, `${kind} should contain ${partName}`);
    }
    creature.dispose();
  }
});

test('overall silhouette height is about 1.7 m and rests on the ground', () => {
  for (const kind of KINDS) {
    const mats = createMockMaterials();
    const creature = createCreature(kind, mats, { quality: 'standard' });
    creature.tick(0, 1 / 30);
    const box = new THREE.Box3().setFromObject(creature.group);
    const height = box.max.y - box.min.y;
    assert.ok(height >= 1.45 && height <= 2.05, `${kind} height ${height} should be ~1.7m`);
    assert.ok(box.min.y >= -0.02, `${kind} should not sink below the floor`);
    creature.dispose();
  }
});

test('rest silhouette stays inside the per-kind shape guard window', () => {
  for (const kind of KINDS) {
    const mats = createMockMaterials();
    const creature = createCreature(kind, mats, { quality: 'high' });
    creature.tick(0, 1 / 30);
    const box = new THREE.Box3().setFromObject(creature.group);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(
      isWithinShapeBounds(kind, { height: size.y, width: size.x, depth: size.z }),
      `${kind} silhouette ${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)} out of bounds`,
    );
    creature.dispose();
  }
});

test('dispose releases self-built geometry and bespoke materials, keeps shared library mats', () => {
  const geoDisposed = new Set<THREE.BufferGeometry>();
  const matDisposed = new Set<THREE.Material>();
  const origGeoDispose = THREE.BufferGeometry.prototype.dispose;
  const origMatDispose = THREE.Material.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function () {
    geoDisposed.add(this);
    origGeoDispose.call(this);
  };
  THREE.Material.prototype.dispose = function () {
    matDisposed.add(this);
    origMatDispose.call(this);
  };

  try {
    for (const kind of KINDS) {
      const mats = createMockMaterials();
      const creature: CreatureHandle = createCreature(kind, mats, { quality: 'ultra' });
      const sharedSet = new Set<THREE.Material>(mats.materials);

      const geos = new Set<THREE.BufferGeometry>();
      const customMats = new Set<THREE.Material>();
      creature.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          geos.add(obj.geometry);
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            if (!sharedSet.has(m)) customMats.add(m);
          }
        }
      });

      creature.tick(1.2, 1 / 30);
      creature.dispose();

      for (const geo of geos) assert.ok(geoDisposed.has(geo), `${kind} geometry should be disposed`);
      for (const mat of customMats) assert.ok(matDisposed.has(mat), `${kind} bespoke material should be disposed`);
      assert.equal(matDisposed.has(mats.epoxyFloor as unknown as THREE.Material), false);
      assert.equal(creature.group.children.length, 0);
    }
  } finally {
    THREE.BufferGeometry.prototype.dispose = origGeoDispose;
    THREE.Material.prototype.dispose = origMatDispose;
  }
});

test('reduced motion leaves the head still and the mist invisible', () => {
  const mats = createMockMaterials();
  const creature = createCreature('qixun', mats, {
    quality: 'high',
    matchMedia: { matches: true },
  });
  for (let i = 0; i < 20; i++) creature.tick(i / 20, 1 / 20);

  const head = creature.group.getObjectByName('CreatureHead')!;
  assert.equal(head.rotation.z, 0);
  assert.equal(head.rotation.x, 0);

  const mistGroup = creature.group.getObjectByName('CreatureMist')!;
  mistGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      assert.equal((obj.material as THREE.MeshBasicMaterial).opacity, 0);
    }
  });
  creature.dispose();
});

test('explicit reducedMotion option holds body and head still across every creature kind', () => {
  for (const kind of KINDS) {
    const mats = createMockMaterials();
    const creature = createCreature(kind, mats, { quality: 'high', reducedMotion: true });
    for (let i = 0; i < 24; i++) creature.tick(i * 0.13, 1 / 30);

    const body = creature.group.getObjectByName('CreatureBody')!;
    const head = creature.group.getObjectByName('CreatureHead')!;
    assert.ok(body, `${kind} exposes CreatureBody`);
    assert.ok(head, `${kind} exposes CreatureHead`);
    assert.ok(Math.abs(body.position.y) < 1e-9, `${kind} body heave must be zero`);
    assert.ok(Math.abs(head.rotation.z) < 1e-9 && Math.abs(head.rotation.x) < 1e-9, `${kind} head sway must be zero`);
    creature.dispose();
  }
});
