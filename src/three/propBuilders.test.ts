import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { InspectPropKind } from './inspectProps';
import {
  createPocketWatch,
  createKeyRing,
  createNotebook,
  createFountainPen,
  createLighter,
  createFlashlightProp,
} from './props.ts';

/** Invisible raycast proxy sizes mirror inspectProps HIT_PROXY. */
const PROXY_SIZE: Record<InspectPropKind, [number, number, number]> = {
  watch: [0.13, 0.05, 0.13],
  notebook: [0.19, 0.06, 0.16],
  lighter: [0.09, 0.08, 0.09],
  flashlight: [0.23, 0.06, 0.09],
  keys: [0.15, 0.05, 0.15],
  pen: [0.21, 0.05, 0.07],
};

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

const PROP_BUILDERS: Array<{
  kind: InspectPropKind;
  build: (mats: LabMaterialLibrary) => THREE.Group;
}> = [
  { kind: 'watch', build: (mats) => createPocketWatch(mats) },
  { kind: 'keys', build: (mats) => createKeyRing(mats) },
  { kind: 'notebook', build: (mats) => createNotebook(mats) },
  { kind: 'pen', build: (mats) => createFountainPen(mats) },
  { kind: 'lighter', build: (mats) => createLighter(mats) },
  { kind: 'flashlight', build: (mats) => createFlashlightProp(mats) },
];

test('every rest prop sits on the surface and stays inside its hit proxy box', () => {
  for (const { kind, build } of PROP_BUILDERS) {
    const mats = createMockMaterials();
    const group = build(mats);
    const [px, py, pz] = PROXY_SIZE[kind];

    const handle = group.userData.inspectProp as { kind: InspectPropKind } | undefined;
    assert.ok(handle, `${kind} should carry inspectProp metadata`);
    assert.equal(handle.kind, kind);

    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());

    // Props must not half-bury into the tabletop; a hair of embed is tolerated.
    assert.ok(box.min.y >= -0.005, `${kind} minY ${box.min.y} should rest on the surface`);
    // The invisible proxy is a generous pick volume; a few millimeters of
    // overhang around the fanned keys / clip are acceptable.
    const PROXY_TOLERANCE = 0.005;
    assert.ok(size.x <= px + PROXY_TOLERANCE, `${kind} width ${size.x} should fit the proxy x ${px}`);
    assert.ok(size.z <= pz + PROXY_TOLERANCE, `${kind} depth ${size.z} should fit the proxy z ${pz}`);
    assert.ok(size.y <= py + PROXY_TOLERANCE, `${kind} height ${size.y} should fit the proxy y ${py}`);
  }
});

test('the six props expose their named pulse targets', () => {
  const mats = createMockMaterials();
  const watch = createPocketWatch(mats);
  assert.ok((watch.userData.inspectProp as { face: THREE.Mesh }).face instanceof THREE.Mesh);

  const notebook = createNotebook(mats);
  assert.ok((notebook.userData.inspectProp as { coverPivot: THREE.Group }).coverPivot instanceof THREE.Group);

  const lighter = createLighter(mats);
  assert.ok((lighter.userData.inspectProp as { lidPivot: THREE.Group }).lidPivot instanceof THREE.Group);

  const flashlight = createFlashlightProp(mats);
  assert.ok((flashlight.userData.inspectProp as { lens: THREE.Mesh }).lens instanceof THREE.Mesh);
});
