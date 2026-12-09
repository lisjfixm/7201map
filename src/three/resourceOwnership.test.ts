import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATERIAL_MAP_FIELDS,
  collectDisposableTextures,
  isSharedMaterial,
  isSharedTexture,
  splitDisposableMaterials,
  type OwnedMaterialLike,
  type OwnedTextureLike,
} from './resourceOwnership.ts';

function makeTexture(label: string): OwnedTextureLike {
  return { uuid: label };
}

test('shared material gate keeps library materials and releases bespoke ones', () => {
  const shared = makeTexture('shared-mat-placeholder');
  const sharedSet = new Set<unknown>([shared]);
  const bespoke = { uuid: 'bespoke' };

  assert.equal(isSharedMaterial(shared, sharedSet), true);
  assert.equal(isSharedMaterial(bespoke, sharedSet), false);
  assert.equal(isSharedMaterial(null, sharedSet), false);
  assert.equal(isSharedMaterial(undefined, sharedSet), false);
});

test('shared texture gate keeps library textures and releases per-zone ones', () => {
  const shared = makeTexture('shared-tex');
  const sharedSet = new Set<unknown>([shared]);
  const bespoke = makeTexture('bespoke-tex');

  assert.equal(isSharedTexture(shared, sharedSet), true);
  assert.equal(isSharedTexture(bespoke, sharedSet), false);
  assert.equal(isSharedTexture(null, sharedSet), false);
  assert.equal(isSharedTexture(undefined, sharedSet), false);
});

test('collectDisposableTextures returns only non-shared map textures', () => {
  const sharedMap = makeTexture('shared-map');
  const sharedNormal = makeTexture('shared-normal');
  const sharedSet = new Set<unknown>([sharedMap, sharedNormal]);
  const bespokeRough = makeTexture('bespoke-rough');
  const bespokeEmissive = makeTexture('bespoke-emissive');

  const material: OwnedMaterialLike = {
    map: sharedMap,
    normalMap: sharedNormal,
    roughnessMap: bespokeRough,
    emissiveMap: bespokeEmissive,
    metalnessMap: null,
    aoMap: undefined,
    alphaMap: null,
    bumpMap: undefined,
    displacementMap: null,
  };

  const disposable = collectDisposableTextures(material, sharedSet);
  assert.deepEqual(disposable, [bespokeRough, bespokeEmissive]);
  assert.equal(disposable.includes(sharedMap), false);
  assert.equal(disposable.includes(sharedNormal), false);
});

test('splitDisposableMaterials separates shared bucket mats from bespoke ones', () => {
  const sharedA = { uuid: 'shared-a' };
  const sharedB = { uuid: 'shared-b' };
  const bespoke = { uuid: 'bespoke' };
  const sharedSet = new Set<unknown>([sharedA, sharedB]);

  const single = splitDisposableMaterials(sharedA, sharedSet);
  assert.deepEqual(single.shared, [sharedA]);
  assert.deepEqual(single.disposable, []);

  const bespokeOnly = splitDisposableMaterials(bespoke, sharedSet);
  assert.deepEqual(bespokeOnly.shared, []);
  assert.deepEqual(bespokeOnly.disposable, [bespoke]);

  const mixed = splitDisposableMaterials([sharedB, bespoke, null], sharedSet);
  assert.deepEqual(mixed.shared, [sharedB]);
  assert.deepEqual(mixed.disposable, [bespoke, null]);

  const none = splitDisposableMaterials(null, sharedSet);
  assert.deepEqual(none.shared, []);
  assert.deepEqual(none.disposable, []);
});

test('collectDisposableTextures skips null/undefined fields without mutating inputs', () => {
  const sharedSet = new Set<unknown>();
  const material: OwnedMaterialLike = {
    map: null,
    normalMap: undefined,
    roughnessMap: null,
    metalnessMap: undefined,
    aoMap: null,
    emissiveMap: undefined,
    alphaMap: null,
    bumpMap: undefined,
    displacementMap: undefined,
  };

  assert.deepEqual(collectDisposableTextures(material, sharedSet), []);
  // Inputs are untouched.
  assert.equal(material.map, null);
  assert.equal(sharedSet.size, 0);
});

test('collectDisposableTextures returns an empty list for a nullish or non-object material', () => {
  const sharedSet = new Set<unknown>();
  for (const bad of [null, undefined, 42, 'concrete', true] as unknown[]) {
    assert.deepEqual(collectDisposableTextures(bad as OwnedMaterialLike, sharedSet), []);
  }
  assert.equal(sharedSet.size, 0);
});

test('collectDisposableTextures scans every standard material map field', () => {
  const sharedSet = new Set<unknown>();
  const texByField = new Map<string, OwnedTextureLike>();
  const material: OwnedMaterialLike = {};
  for (const field of MATERIAL_MAP_FIELDS) {
    const tex = makeTexture(field);
    texByField.set(field, tex);
    material[field] = tex;
  }

  const disposable = collectDisposableTextures(material, sharedSet);
  assert.equal(disposable.length, MATERIAL_MAP_FIELDS.length);
  for (const tex of texByField.values()) {
    assert.ok(disposable.includes(tex));
  }
});

test('material map field list covers the nine standard GPU texture slots', () => {
  assert.deepEqual([...MATERIAL_MAP_FIELDS], [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'aoMap',
    'emissiveMap',
    'alphaMap',
    'bumpMap',
    'displacementMap',
  ]);
});
