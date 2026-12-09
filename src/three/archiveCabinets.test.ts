import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { ObstacleBox2D } from './firstPersonController';
import type { BuiltZoneResult } from './builders/types';
import {
  computeCabinetColliders,
  computeWorldFootprintBox,
  getActiveZoneColliders,
} from './archiveCabinets';

function closeTo(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} !~= ${expected}`);
}

function makeCabinet(opts: {
  closedHalfSize?: [number, number];
  openExtraFrontZ?: number;
  position?: [number, number, number];
}): THREE.Group {
  const g = new THREE.Group();
  if (opts.closedHalfSize) g.userData.closedHalfSize = opts.closedHalfSize;
  if (opts.openExtraFrontZ !== undefined) g.userData.openExtraFrontZ = opts.openExtraFrontZ;
  if (opts.position) g.position.set(...opts.position);
  return g;
}

test('computeCabinetColliders: identity tagged box, open collider extends +Z', () => {
  const g = makeCabinet({ closedHalfSize: [0.6, 0.3], openExtraFrontZ: 0.36 });
  const { closedCollider, openCollider } = computeCabinetColliders(g, 'cab');

  assert.equal(closedCollider.id, 'cab-closed');
  assert.equal(openCollider.id, 'cab-open');
  assert.equal(closedCollider.minX, -0.6);
  assert.equal(closedCollider.maxX, 0.6);
  assert.equal(closedCollider.minZ, -0.3);
  assert.equal(closedCollider.maxZ, 0.3);
  // Open drawer run pushes the front edge outward along local +Z.
  assert.equal(openCollider.minZ, -0.3);
  closeTo(openCollider.maxZ, 0.66);
  assert.equal(openCollider.minX, -0.6);
  assert.equal(openCollider.maxX, 0.6);
});

test('computeCabinetColliders: translated group shifts world box', () => {
  const g = makeCabinet({
    closedHalfSize: [0.5, 0.25],
    openExtraFrontZ: 0.3,
    position: [2, 0, -1],
  });
  const { closedCollider, openCollider } = computeCabinetColliders(g, 'cab2');

  assert.equal(closedCollider.minX, 1.5);
  assert.equal(closedCollider.maxX, 2.5);
  assert.equal(closedCollider.minZ, -1.25);
  assert.equal(closedCollider.maxZ, -0.75);
  closeTo(openCollider.maxZ, -0.45);
});

test('computeCabinetColliders: missing / non-finite tags fall back to defaults', () => {
  // No tags at all.
  const bare = computeCabinetColliders(makeCabinet({}), 'bare');
  assert.equal(bare.closedCollider.minX, -0.6);
  assert.equal(bare.closedCollider.maxX, 0.6);
  assert.equal(bare.closedCollider.minZ, -0.3);
  assert.equal(bare.closedCollider.maxZ, 0.3);
  closeTo(bare.openCollider.maxZ, 0.66);

  // Non-finite / non-positive half sizes and front extension fall back too.
  const dirty = makeCabinet({
    closedHalfSize: [NaN, -2],
    openExtraFrontZ: Infinity,
  });
  const { closedCollider, openCollider } = computeCabinetColliders(dirty, 'dirty');
  assert.equal(closedCollider.minX, -0.6);
  assert.equal(closedCollider.maxX, 0.6);
  assert.equal(closedCollider.minZ, -0.3);
  assert.equal(closedCollider.maxZ, 0.3);
  closeTo(openCollider.maxZ, 0.66);
});

test('getActiveZoneColliders degrades a null zone to an empty list and clears a reused out array', () => {
  const reused: ObstacleBox2D[] = [{ id: 'stale', minX: 0, maxX: 1, minZ: 0, maxZ: 1 }];
  assert.deepEqual(getActiveZoneColliders(null, reused), []);

  const zone = {
    solidColliders: [{ id: 'obs', minX: -1, maxX: 1, minZ: -1, maxZ: 1 }],
    interactiveCabinets: [],
  } as unknown as BuiltZoneResult;
  const again = getActiveZoneColliders(zone, reused);
  assert.equal(again.length, 1);
  assert.equal(again[0].id, 'obs');
});

test('getActiveZoneColliders ignores non-array collider / cabinet lists instead of throwing', () => {
  const zone = {
    solidColliders: { length: 2, 0: { id: 'bogus' } },
    interactiveCabinets: 'not-an-array',
  } as unknown as BuiltZoneResult;
  const boxes = getActiveZoneColliders(zone);
  assert.deepEqual(boxes, []);
});

test('computeWorldFootprintBox: local rectangle maps through matrix world', () => {
  const obj = new THREE.Object3D();
  obj.position.set(4, 0, 5);
  obj.updateMatrixWorld(true);
  const box = computeWorldFootprintBox(obj, 'fp', -1, 1, -2, 2);
  assert.equal(box.minX, 3);
  assert.equal(box.maxX, 5);
  assert.equal(box.minZ, 3);
  assert.equal(box.maxZ, 7);
});
