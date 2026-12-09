import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLabMaterialLibrary, clampPbrScalar, isValidPbrRange } from './materials.ts';

/**
 * Broad headless 2D stub so the procedural canvas cards can run without a
 * browser; only no-op drawing and a zeroed pixel buffer are required here.
 */
function stub2dContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop() {} };
  const noop = () => {};
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    lineDashOffset: 0,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    closePath: noop,
    quadraticCurveTo: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    clip: noop,
    setLineDash: noop,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    drawImage: noop,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
  } as unknown as CanvasRenderingContext2D;
  return ctx;
}

function installDocumentStub(): void {
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => stub2dContext(),
    toDataURL: () => 'data:image/png;base64,stub',
  };
  (globalThis as unknown as Record<string, unknown>).document = {
    createElement: () => canvas,
  };
}

function uninstallDocumentStub(): void {
  delete (globalThis as unknown as Record<string, unknown>).document;
}

function asPbr(mat: THREE.Material): THREE.MeshStandardMaterial {
  assert.ok(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial);
  return mat as THREE.MeshStandardMaterial;
}

test('R12 adds brushed steel, clear glass, wet metal and frost keys with finite PBR values', () => {
  installDocumentStub();
  try {
    const lib = createLabMaterialLibrary(4);
    const r12Keys = ['brushedSteel', 'clearGlass', 'wetMetal', 'iceFrost'] as const;
    for (const key of r12Keys) {
      const mat = asPbr(lib[key]);
      assert.ok(Number.isFinite(mat.roughness), `${key} roughness must be finite`);
      assert.ok(Number.isFinite(mat.metalness), `${key} metalness must be finite`);
      assert.ok(mat.roughness >= 0 && mat.roughness <= 1, `${key} roughness in 0..1`);
      assert.ok(mat.metalness >= 0 && mat.metalness <= 1, `${key} metalness in 0..1`);
    }
    assert.equal(lib.clearGlass.transparent, true, 'clear glass must stay transparent');
    assert.ok(lib.clearGlass.opacity > 0 && lib.clearGlass.opacity < 1);
    lib.dispose();
  } finally {
    uninstallDocumentStub();
  }
});

test('R12 leaves the pre-existing metal, glass, amber and frost keys intact', () => {
  installDocumentStub();
  try {
    const lib = createLabMaterialLibrary(4);
    const preserved = ['darkMetal', 'rustedMetal', 'glassJar', 'amberPlastic', 'frostStainless', 'stainlessCartMat'];
    for (const key of preserved) {
      const mat = (lib as unknown as Record<string, THREE.Material>)[key];
      assert.ok(mat, `${key} must still be registered`);
      asPbr(mat);
    }
    assert.ok(lib.materials.length > 0, 'material bucket must be populated');
    lib.dispose();
  } finally {
    uninstallDocumentStub();
  }
});

test('clampPbrScalar keeps finite in-range values and guards non-finite / out-of-range input', () => {
  assert.equal(clampPbrScalar(0.5, 0.3), 0.5);
  assert.equal(clampPbrScalar(0, 0.3), 0);
  assert.equal(clampPbrScalar(1, 0.3), 1);
  assert.equal(clampPbrScalar(-0.4, 0.3), 0);
  assert.equal(clampPbrScalar(1.7, 0.3), 1);
  assert.equal(clampPbrScalar(NaN, 0.3), 0.3);
  assert.equal(clampPbrScalar(Infinity, 0.3), 0.3);
  assert.equal(clampPbrScalar(-Infinity, 0.3), 0.3);
});

test('isValidPbrRange accepts in-range finite pairs and rejects NaN / out-of-range metalness or roughness', () => {
  assert.equal(isValidPbrRange(0.4, 0.8), true);
  assert.equal(isValidPbrRange(0, 0), true);
  assert.equal(isValidPbrRange(1, 1), true);
  assert.equal(isValidPbrRange(-0.1, 0.5), false);
  assert.equal(isValidPbrRange(0.5, 1.2), false);
  assert.equal(isValidPbrRange(NaN, 0.5), false);
  assert.equal(isValidPbrRange(0.5, undefined as unknown as number), false);
});

test('every PBR material in the library keeps roughness, metalness and opacity within valid ranges', () => {
  installDocumentStub();
  try {
    const lib = createLabMaterialLibrary(4);
    for (const mat of lib.materials) {
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        assert.ok(
          Number.isFinite(mat.roughness) && mat.roughness >= 0 && mat.roughness <= 1,
          `roughness in range: ${mat.type}`,
        );
        assert.ok(
          Number.isFinite(mat.metalness) && mat.metalness >= 0 && mat.metalness <= 1,
          `metalness in range: ${mat.type}`,
        );
        if (typeof mat.opacity === 'number') {
          assert.ok(
            Number.isFinite(mat.opacity) && mat.opacity >= 0 && mat.opacity <= 1,
            `opacity in range: ${mat.type}`,
          );
        }
      }
    }
    // Translucent keys keep depthWrite false so they sort without self-occlusion artifacts.
    assert.equal(lib.clearGlass.depthWrite, false);
    assert.equal(lib.glassJar.depthWrite, false);
    assert.equal(lib.iceFrost.depthWrite, false);
    assert.equal(lib.reagentLiquidCyan.depthWrite, false);
    assert.equal(lib.reagentLiquidAmber.depthWrite, false);
    assert.equal(lib.reagentLiquidCrimson.depthWrite, false);
    lib.dispose();
  } finally {
    uninstallDocumentStub();
  }
});
