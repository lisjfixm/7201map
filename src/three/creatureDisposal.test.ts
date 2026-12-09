import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { createCreature, type CreatureHandle, type CreatureKind } from './creatures.ts';
import {
  MATERIAL_MAP_FIELDS,
  collectDisposableTextures,
  isSharedTexture,
  splitDisposableMaterials,
  type OwnedMaterialLike,
} from './resourceOwnership.ts';

const KINDS: CreatureKind[] = ['muwen', 'gongzhan', 'qixun', 'luoyu'];

interface SharedBucket {
  mats: Record<string, THREE.Material>;
  texs: Record<string, THREE.DataTexture>;
}

function makeSharedBucket(): SharedBucket {
  const texs: Record<string, THREE.DataTexture> = {
    mist: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1),
    shadow: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1),
  };
  const mats: Record<string, THREE.Material> = {
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x1a1a1a }),
    rustedMetal: new THREE.MeshStandardMaterial({ color: 0x4a3222 }),
    fabricPale: new THREE.MeshStandardMaterial({ color: 0x9a9284 }),
    bioMembrane: new THREE.MeshPhysicalMaterial({ color: 0x6f8f7a }),
    stickyWall: new THREE.MeshStandardMaterial({ color: 0x3d4a3a }),
    leatherOld: new THREE.MeshPhysicalMaterial({ color: 0x5a4632 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, map: texs.shadow }),
  };
  return { mats, texs };
}

function makeMats(bucket: SharedBucket): LabMaterialLibrary {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'materials') return Object.values(bucket.mats);
        if (prop === 'textures') return Object.values(bucket.texs);
        if (prop === 'getContactShadowMat') return () => bucket.mats.shadow;
        if (prop === 'mistPuffTex') return bucket.texs.mist;
        if (prop === 'contactShadowTex') return bucket.texs.shadow;
        if (prop === 'applyQualityProfile' || prop === 'dispose') return () => {};
        return bucket.mats[prop as string] ?? bucket.mats.darkMetal;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

interface RigInventory {
  geos: Set<THREE.BufferGeometry>;
  sharedMats: Set<THREE.Material>;
  bespokeMats: Set<THREE.Material>;
  sharedTexRefs: Set<THREE.Texture>;
}

function inventoryRig(
  root: THREE.Object3D,
  sharedMatSet: ReadonlySet<unknown>,
  sharedTexSet: ReadonlySet<unknown>,
): RigInventory {
  const inv: RigInventory = {
    geos: new Set(),
    sharedMats: new Set(),
    bespokeMats: new Set(),
    sharedTexRefs: new Set(),
  };
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      inv.geos.add(obj.geometry);
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of list) {
        const { shared, disposable } = splitDisposableMaterials(mat, sharedMatSet);
        for (const m of shared) inv.sharedMats.add(m as THREE.Material);
        for (const m of disposable) inv.bespokeMats.add(m as THREE.Material);
        const record = mat as OwnedMaterialLike;
        for (const field of MATERIAL_MAP_FIELDS) {
          const tex = record[field];
          if (tex != null && isSharedTexture(tex, sharedTexSet)) {
            inv.sharedTexRefs.add(tex as unknown as THREE.Texture);
          }
        }
      }
    }
  });
  return inv;
}

/** Mirror of `SceneEngine.disposeBuiltZone` traverse, driven by the ownership gate. */
function engineStyleDispose(
  root: THREE.Object3D,
  sharedMatSet: ReadonlySet<unknown>,
  sharedTexSet: ReadonlySet<unknown>,
): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const { disposable } = splitDisposableMaterials(obj.material, sharedMatSet);
      for (const m of disposable) {
        const record = m as OwnedMaterialLike;
        for (const tex of collectDisposableTextures(record, sharedTexSet)) {
          (tex as unknown as THREE.Texture).dispose();
        }
        (m as THREE.Material).dispose();
      }
    }
  });
}

test('handle dispose releases every self-built geometry and bespoke material; shared bucket survives', () => {
  const geoDisposed = new Set<THREE.BufferGeometry>();
  const matDisposed = new Set<THREE.Material>();
  const texDisposed = new Set<THREE.Texture>();
  const origGeoDispose = THREE.BufferGeometry.prototype.dispose;
  const origMatDispose = THREE.Material.prototype.dispose;
  const origTexDispose = THREE.Texture.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function () {
    geoDisposed.add(this);
    origGeoDispose.call(this);
  };
  THREE.Material.prototype.dispose = function () {
    matDisposed.add(this);
    origMatDispose.call(this);
  };
  THREE.Texture.prototype.dispose = function () {
    texDisposed.add(this);
    origTexDispose.call(this);
  };

  try {
    for (const kind of KINDS) {
      const bucket = makeSharedBucket();
      const mats = makeMats(bucket);
      const sharedMatSet = new Set<unknown>(Object.values(bucket.mats));
      const sharedTexSet = new Set<unknown>(Object.values(bucket.texs));

      const handle: CreatureHandle = createCreature(kind, mats, { quality: 'high' });
      handle.tick(0.8, 1 / 30);
      const inv = inventoryRig(handle.group, sharedMatSet, sharedTexSet);

      assert.ok(inv.geos.size > 0, `${kind} rig carries self-built geometry`);
      assert.ok(inv.sharedMats.size > 0, `${kind} rig references shared bucket materials`);

      handle.dispose();

      for (const geo of inv.geos) {
        assert.ok(geoDisposed.has(geo), `${kind} self-built geometry must be disposed`);
      }
      for (const mat of inv.bespokeMats) {
        assert.ok(matDisposed.has(mat), `${kind} bespoke material must be disposed`);
      }
      for (const mat of inv.sharedMats) {
        assert.equal(matDisposed.has(mat), false, `${kind} shared bucket material must survive`);
      }
      for (const tex of inv.sharedTexRefs) {
        assert.equal(texDisposed.has(tex), false, `${kind} shared bucket texture must survive`);
      }
      assert.equal(handle.group.children.length, 0, `${kind} group children cleared after dispose`);
    }
  } finally {
    THREE.BufferGeometry.prototype.dispose = origGeoDispose;
    THREE.Material.prototype.dispose = origMatDispose;
    THREE.Texture.prototype.dispose = origTexDispose;
  }
});

test('engine traverse gate releases the same owned resources and keeps the shared bucket', () => {
  const geoDisposed = new Set<THREE.BufferGeometry>();
  const matDisposed = new Set<THREE.Material>();
  const texDisposed = new Set<THREE.Texture>();
  const origGeoDispose = THREE.BufferGeometry.prototype.dispose;
  const origMatDispose = THREE.Material.prototype.dispose;
  const origTexDispose = THREE.Texture.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function () {
    geoDisposed.add(this);
    origGeoDispose.call(this);
  };
  THREE.Material.prototype.dispose = function () {
    matDisposed.add(this);
    origMatDispose.call(this);
  };
  THREE.Texture.prototype.dispose = function () {
    texDisposed.add(this);
    origTexDispose.call(this);
  };

  try {
    for (const kind of KINDS) {
      const bucket = makeSharedBucket();
      const mats = makeMats(bucket);
      const sharedMatSet = new Set<unknown>(Object.values(bucket.mats));
      const sharedTexSet = new Set<unknown>(Object.values(bucket.texs));

      const handle: CreatureHandle = createCreature(kind, mats, { quality: 'high' });
      handle.tick(0.8, 1 / 30);
      const inv = inventoryRig(handle.group, sharedMatSet, sharedTexSet);

      engineStyleDispose(handle.group, sharedMatSet, sharedTexSet);

      for (const geo of inv.geos) {
        assert.ok(geoDisposed.has(geo), `${kind} geometry released by engine traverse`);
      }
      for (const mat of inv.bespokeMats) {
        assert.ok(matDisposed.has(mat), `${kind} bespoke material released by engine traverse`);
      }
      for (const mat of inv.sharedMats) {
        assert.equal(matDisposed.has(mat), false, `${kind} shared material kept by engine traverse`);
      }
      for (const tex of inv.sharedTexRefs) {
        assert.equal(texDisposed.has(tex), false, `${kind} shared texture kept by engine traverse`);
      }
    }
  } finally {
    THREE.BufferGeometry.prototype.dispose = origGeoDispose;
    THREE.Material.prototype.dispose = origMatDispose;
    THREE.Texture.prototype.dispose = origTexDispose;
  }
});

test('gate classification agrees: shared kindMat / shadow materials stay in the bucket, bespoke rig mats fall outside', () => {
  for (const kind of KINDS) {
    const bucket = makeSharedBucket();
    const mats = makeMats(bucket);
    const sharedMatSet = new Set<unknown>(Object.values(bucket.mats));
    const sharedTexSet = new Set<unknown>(Object.values(bucket.texs));

    const handle = createCreature(kind, mats, { quality: 'high' });
    const inv = inventoryRig(handle.group, sharedMatSet, sharedTexSet);

    // Every shared-bucket material reachable in the rig must be one of the
    // tracked kindMat / contact-shadow instances; nothing bespoke leaks in.
    for (const mat of inv.sharedMats) {
      assert.ok(sharedMatSet.has(mat), `${kind} classified shared mat is in the tracked bucket`);
    }
    for (const mat of inv.bespokeMats) {
      assert.equal(sharedMatSet.has(mat), false, `${kind} bespoke mat is outside the shared bucket`);
    }
    // The contact-shadow texture is shared across every creature; the qixun
    // mist plane additionally reuses the shared mist puff texture.
    assert.ok(inv.sharedTexRefs.has(bucket.texs.shadow), `${kind} keeps shared contact-shadow texture`);
    if (kind === 'qixun') {
      assert.ok(inv.sharedTexRefs.has(bucket.texs.mist), 'qixun keeps shared mist puff texture');
    }
    handle.dispose();
  }
});
