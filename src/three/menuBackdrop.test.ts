import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { createMenuBackdrop, type MenuBackdropHandle } from './menuBackdrop.ts';
import { resolveMenuMotionParams } from './menuBackdropParams.ts';
import type { QualityPreset } from './qualityConfig';

function createMockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'materials') return [mat];
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

const QUALITIES: QualityPreset[] = ['standard', 'high', 'ultra'];

test('backdrop builds room shell, fixtures, lights and dust for every quality', () => {
  for (const quality of QUALITIES) {
    const mats = createMockMaterials();
    const backdrop = createMenuBackdrop(mats, { quality });
    const names = backdrop.group.children.map((c) => c.name);
    assert.deepEqual(names, ['BackdropRoom', 'BackdropFixtures', 'BackdropLights']);

    const dust = backdrop.group.getObjectByName('BackdropDust');
    assert.ok(dust instanceof THREE.Points);
    const expected = resolveMenuMotionParams({ reducedMotion: false, quality }).dustCount;
    assert.equal((dust.geometry.getAttribute('position') as THREE.BufferAttribute).count, expected);

    // No character / role silhouette node is introduced.
    const allNames: string[] = [];
    backdrop.group.traverse((o) => allNames.push(o.name));
    assert.ok(!allNames.some((n) => /character|person|figure|silhouette/i.test(n)));

    backdrop.dispose();
    assert.equal(backdrop.group.children.length, 0);
  }
});

test('tick advances sway, tube brightness and mist glow without throwing', () => {
  const mats = createMockMaterials();
  const backdrop = createMenuBackdrop(mats, { quality: 'high' });

  for (let i = 0; i < 30; i++) {
    backdrop.tick(i / 30, 1 / 30);
  }

  const pivots = backdrop.group.getObjectByName('BackdropFixtures')!.children.filter((c) =>
    /^Pivot/.test(c.name),
  );
  assert.ok(pivots.length >= 3);
  const swayed = pivots.some((p) => Math.abs(p.rotation.z) > 1e-6 || Math.abs(p.rotation.x) > 1e-6);
  assert.ok(swayed, 'at least one hanging pivot should sway');

  backdrop.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.MeshStandardMaterial;
      if ('emissiveIntensity' in mat) {
        assert.ok(mat.emissiveIntensity >= 0 && mat.emissiveIntensity <= 1);
      }
    }
  });

  backdrop.dispose();
});

test('mist, glow and dust opacity stay clamped to [0,1] across the motion cycle', () => {
  const mats = createMockMaterials();
  const backdrop = createMenuBackdrop(mats, { quality: 'ultra' });

  for (let i = 0; i < 120; i++) {
    backdrop.tick(i * 0.17, 1 / 30);
    backdrop.group.traverse((obj) => {
      const material = (obj as THREE.Mesh | THREE.Points).material as
        | THREE.MeshBasicMaterial
        | THREE.PointsMaterial
        | undefined;
      if (material && typeof material.opacity === 'number') {
        assert.ok(
          material.opacity >= 0 && material.opacity <= 1,
          `opacity ${material.opacity} out of [0,1] at t=${(i * 0.17).toFixed(2)}`,
        );
      }
    });
  }

  backdrop.dispose();
});

test('reduced motion via injected matchMedia freezes sway and trims dust', () => {
  const mats = createMockMaterials();
  const backdrop = createMenuBackdrop(mats, {
    quality: 'high',
    matchMedia: { matches: true },
  });

  for (let i = 0; i < 20; i++) backdrop.tick(i / 20, 1 / 20);

  const pivots = backdrop.group.getObjectByName('BackdropFixtures')!.children.filter((c) =>
    /^Pivot/.test(c.name),
  );
  for (const pivot of pivots) {
    assert.equal(pivot.rotation.z, 0);
    assert.equal(pivot.rotation.x, 0);
  }

  const dust = backdrop.group.getObjectByName('BackdropDust') as THREE.Points;
  const expected = resolveMenuMotionParams({ reducedMotion: true, quality: 'high' }).dustCount;
  assert.equal((dust.geometry.getAttribute('position') as THREE.BufferAttribute).count, expected);

  backdrop.dispose();
});

test('dispose releases every geometry and bespoke material, keeps shared library mats', () => {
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
    const mats = createMockMaterials();
    const backdrop: MenuBackdropHandle = createMenuBackdrop(mats, { quality: 'standard' });
    const sharedSet = new Set<THREE.Material>(mats.materials);

    const geos = new Set<THREE.BufferGeometry>();
    const customMats = new Set<THREE.Material>();
    backdrop.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        geos.add(obj.geometry);
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          if (!sharedSet.has(m)) customMats.add(m);
        }
      }
    });

    backdrop.tick(1.2, 1 / 30);
    backdrop.dispose();

    for (const geo of geos) assert.ok(geoDisposed.has(geo), 'geometry should be disposed');
    for (const mat of customMats) assert.ok(matDisposed.has(mat), 'bespoke material should be disposed');

    // Shared proxy material must not be disposed by the backdrop.
    assert.equal(matDisposed.has(mats.epoxyFloor as unknown as THREE.Material), false);
    assert.equal(backdrop.group.children.length, 0);
  } finally {
    THREE.BufferGeometry.prototype.dispose = origGeoDispose;
    THREE.Material.prototype.dispose = origMatDispose;
  }
});
