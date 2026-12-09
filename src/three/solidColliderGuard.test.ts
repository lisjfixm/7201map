import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { registerArchiveCabinets } from './archiveCabinets';

function closeTo(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} not close to ${expected}`);
}

test('malformed solid collider half sizes fall back to finite defaults', () => {
  const root = new THREE.Group();
  const bad = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  bad.userData.isSolidObstacle = true;
  bad.userData.colliderHalfSize = [Number.NaN, -2];
  root.add(bad);

  const { solidColliders } = registerArchiveCabinets(root, 'Z23');
  assert.equal(solidColliders.length, 1);
  const box = solidColliders[0];
  for (const v of [box.minX, box.maxX, box.minZ, box.maxZ]) {
    assert.ok(Number.isFinite(v), 'fallback collider must stay finite');
  }
  closeTo(box.maxX - box.minX, 0.9);
  closeTo(box.maxZ - box.minZ, 0.76);
});

test('an oversized tagged half size is clamped to a sane footprint', () => {
  const root = new THREE.Group();
  const big = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  big.userData.isSolidObstacle = true;
  big.userData.colliderHalfSize = [40, 40];
  root.add(big);

  const { solidColliders } = registerArchiveCabinets(root, 'Z23');
  const box = solidColliders[0];
  closeTo(box.maxX - box.minX, 5.0);
  closeTo(box.maxZ - box.minZ, 5.0);
});
