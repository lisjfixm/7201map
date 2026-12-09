import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { releaseInstancedMeshBuffers } from './instanceDisposal.ts';

test('releaseInstancedMeshBuffers frees instanceMatrix and instanceColor buffers', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const mesh = new THREE.InstancedMesh(geo, mat, 3);
  mesh.setMatrixAt(0, new THREE.Matrix4().identity());
  mesh.setColorAt(0, new THREE.Color(0xffffff));

  const matrixDisposed: number[] = [];
  const colorDisposed: number[] = [];
  const geoDisposed: number[] = [];
  const matDisposed: number[] = [];

  const origMatrix = mesh.instanceMatrix.dispose.bind(mesh.instanceMatrix);
  mesh.instanceMatrix.dispose = () => {
    matrixDisposed.push(1);
    origMatrix();
  };
  const origColor = mesh.instanceColor!.dispose.bind(mesh.instanceColor!);
  mesh.instanceColor!.dispose = () => {
    colorDisposed.push(1);
    origColor();
  };
  const origGeo = geo.dispose.bind(geo);
  geo.dispose = () => {
    geoDisposed.push(1);
    origGeo();
  };
  const origMat = mat.dispose.bind(mat);
  mat.dispose = () => {
    matDisposed.push(1);
    origMat();
  };

  releaseInstancedMeshBuffers(mesh);

  assert.equal(matrixDisposed.length, 1, 'instanceMatrix buffer must be released');
  assert.equal(colorDisposed.length, 1, 'instanceColor buffer must be released');
  // The helper owns only InstancedMesh buffers; geometry and material disposal
  // stay with the zone traverse.
  assert.equal(geoDisposed.length, 0, 'geometry must not be disposed by this helper');
  assert.equal(matDisposed.length, 0, 'material must not be disposed by this helper');
});

test('releaseInstancedMeshBuffers works without an instanceColor attribute', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const mesh = new THREE.InstancedMesh(geo, mat, 2);
  mesh.setMatrixAt(0, new THREE.Matrix4().identity());

  const matrixDisposed: number[] = [];
  const origMatrix = mesh.instanceMatrix.dispose.bind(mesh.instanceMatrix);
  mesh.instanceMatrix.dispose = () => {
    matrixDisposed.push(1);
    origMatrix();
  };

  assert.doesNotThrow(() => releaseInstancedMeshBuffers(mesh));
  assert.equal(matrixDisposed.length, 1);
  assert.equal(mesh.instanceColor, null);
});
