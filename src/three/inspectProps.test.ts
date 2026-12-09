import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { tickInspectProp, attachPropHitProxy, type InspectPropHandle } from './inspectProps';

function makeProp(kind: InspectPropHandle['kind']): {
  group: THREE.Group;
  face?: THREE.Mesh;
  coverPivot?: THREE.Group;
  lidPivot?: THREE.Group;
  lens?: THREE.Mesh;
} {
  const group = new THREE.Group();
  const out: {
    group: THREE.Group;
    face?: THREE.Mesh;
    coverPivot?: THREE.Group;
    lidPivot?: THREE.Group;
    lens?: THREE.Mesh;
  } = { group };
  if (kind === 'watch') {
    out.face = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.002, 12), new THREE.MeshStandardMaterial());
    group.add(out.face);
  } else if (kind === 'notebook') {
    out.coverPivot = new THREE.Group();
    group.add(out.coverPivot);
  } else if (kind === 'lighter') {
    out.lidPivot = new THREE.Group();
    group.add(out.lidPivot);
  } else if (kind === 'flashlight') {
    out.lens = new THREE.Mesh(new THREE.CircleGeometry(0.017, 12), new THREE.MeshStandardMaterial());
    group.add(out.lens);
  }
  group.userData.inspectProp = { kind, ...out };
  return out;
}

test('watch pulse tilts the case and lights the dial, then restores to base', () => {
  const { group, face } = makeProp('watch');
  group.rotation.y = 0.3;
  tickInspectProp(group, 1);
  assert.ok(Math.abs(group.rotation.y - (0.3 + 0.12)) < 1e-6);
  const faceMat = face!.material as THREE.MeshStandardMaterial;
  assert.ok(faceMat.emissiveIntensity > 0.5);
  tickInspectProp(group, 0);
  assert.equal(group.rotation.y, 0.3);
  assert.equal(faceMat.emissiveIntensity, 0);
});

test('non-finite pulse treats the prop as fully rested without rotating or lighting it', () => {
  const { group, face } = makeProp('watch');
  group.rotation.y = 0.3;
  tickInspectProp(group, NaN);
  assert.equal(group.rotation.y, 0.3);
  assert.equal((face!.material as THREE.MeshStandardMaterial).emissiveIntensity, 0);
  tickInspectProp(group, Infinity);
  assert.ok(Math.abs(group.rotation.y - 0.42) < 1e-6);
});

test('notebook cover pivot lifts open by the pulse angle and closes on rest', () => {
  const { group, coverPivot } = makeProp('notebook');
  tickInspectProp(group, 1);
  assert.ok(Math.abs(coverPivot!.rotation.z - 0.18) < 1e-6);
  tickInspectProp(group, 0);
  assert.equal(coverPivot!.rotation.z, 0);
});

test('lighter lid flips against its hinge and returns to rest', () => {
  const { group, lidPivot } = makeProp('lighter');
  tickInspectProp(group, 1);
  assert.ok(Math.abs(lidPivot!.rotation.z - (-0.5)) < 1e-6);
  tickInspectProp(group, 0);
  assert.equal(lidPivot!.rotation.z, 0);
});

test('flashlight lens brightens on pulse and dims on rest', () => {
  const { group, lens } = makeProp('flashlight');
  tickInspectProp(group, 1);
  const lensMat = lens!.material as THREE.MeshStandardMaterial;
  assert.ok(lensMat.emissiveIntensity > 1.0);
  tickInspectProp(group, 0);
  assert.equal(lensMat.emissiveIntensity, 0);
});

test('attachPropHitProxy enables interactive layer 1 and adds an invisible proxy', () => {
  const { group } = makeProp('keys');
  attachPropHitProxy(group, 'keys');
  assert.equal((group.layers.mask & (1 << 1)) !== 0, true);
  const proxy = group.children.find((c) => c.userData.isPropHitProxy);
  assert.ok(proxy, 'expected a hit proxy child');
});

test('tickInspectProp tolerates a missing handle without throwing', () => {
  const group = new THREE.Group();
  assert.doesNotThrow(() => tickInspectProp(group, 1));
  assert.equal(group.rotation.y, 0);
});
