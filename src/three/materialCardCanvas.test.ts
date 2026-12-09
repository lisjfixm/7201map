import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addNoise,
  createCanvas,
  drawMaterialCardCanvas,
  getMaterialCardPreviewUrl,
  makeRng,
  resolveCanvasSize,
} from './materialCardCanvas.ts';
import { makeRng as sharedMakeRng } from './seedRng.ts';
import type { MaterialId } from '../data/laboratoryData';

/**
 * Headless stub for the Canvas 2D surface. The card renderer only touches the
 * DOM canvas and the 2D context; there is no three.js renderer in this path.
 * The stub records little pixel state: methods are no-ops, getImageData hands
 * back a fresh zeroed buffer, and toDataURL returns a fixed data URL so the
 * cache-hit behaviour can be asserted without a real browser.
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
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    clip: noop,
    setLineDash: noop,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
    toDataURL: () => 'data:image/png;base64,stub-card',
  } as unknown as CanvasRenderingContext2D;
  return ctx;
}

function installDocumentStub(): void {
  let instance = 0;
  const createCanvasElement = () => {
    instance += 1;
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => stub2dContext(),
      toDataURL: () => `data:image/png;base64,stub-card-${instance}`,
    };
    return canvas;
  };
  (globalThis as unknown as Record<string, unknown>).document = {
    createElement: createCanvasElement,
  };
}

function uninstallDocumentStub(): void {
  delete (globalThis as unknown as Record<string, unknown>).document;
}

test('makeRng returns a deterministic [0, 1) sequence', () => {
  const rng = makeRng(7201);
  const a = [rng(), rng(), rng()];
  const rngAgain = makeRng(7201);
  const b = [rngAgain(), rngAgain(), rngAgain()];
  assert.deepEqual(a, b);
  for (const v of a) {
    assert.ok(v >= 0 && v < 1);
  }
});

test('makeRng exposed by the canvas module matches the shared seedRng sequence for the same seed', () => {
  // vdb 0.27 slice B: the canvas module no longer keeps its own LCG; the first
  // N draws per seed must line up 1:1 with the shared seedRng closure.
  for (const seed of [0, 1, 7201, 7232, 2020, 1313, 6601, 2 ** 31 - 1]) {
    const legacy = makeRng(seed);
    const shared = sharedMakeRng(seed);
    for (let i = 0; i < 40; i += 1) {
      assert.equal(legacy(), shared(), `seed ${seed} draw ${i} must match`);
    }
  }
});

test('createCanvas builds a sized canvas backed by the 2D stub context', () => {
  installDocumentStub();
  try {
    const [canvas, ctx] = createCanvas(256);
    assert.equal(canvas.width, 256);
    assert.equal(canvas.height, 256);
    assert.ok(ctx);
  } finally {
    uninstallDocumentStub();
  }
});

test('createCanvas clamps non-finite / out-of-range sizes to the safe 64..1024 band', () => {
  installDocumentStub();
  try {
    assert.equal(createCanvas(NaN)[0].width, 512);
    assert.equal(createCanvas(0)[0].width, 512);
    assert.equal(createCanvas(-20)[0].width, 512);
    assert.equal(createCanvas(Infinity)[0].width, 512);
    assert.equal(createCanvas(10)[0].width, 64);
    assert.equal(createCanvas(5000)[0].width, 1024);
    assert.equal(createCanvas(256)[0].width, 256);
    assert.equal(createCanvas(256)[0].height, 256);
  } finally {
    uninstallDocumentStub();
  }
});

test('addNoise tolerates non-finite size and amount without throwing or producing NaN pixels', () => {
  installDocumentStub();
  try {
    const [canvas, ctx] = createCanvas(128);
    addNoise(ctx, NaN, NaN, 42);
    addNoise(ctx, -7, Infinity, 42);
    addNoise(ctx, 128, -3, 42);
    const data = ctx.getImageData(0, 0, 128, 128).data;
    for (let i = 0; i < data.length; i += 4) {
      for (const channel of [0, 1, 2]) {
        assert.ok(Number.isFinite(data[i + channel]));
        assert.ok(data[i + channel] >= 0 && data[i + channel] <= 255);
      }
    }
    assert.equal(canvas.width, 128);
  } finally {
    uninstallDocumentStub();
  }
});

test('addNoise clamps degenerate and out-of-range sizes into the 64..1024 safe band without throwing', () => {
  installDocumentStub();
  try {
    const [, ctx] = createCanvas(128);
    let lastW = 0;
    let lastH = 0;
    const recordingCtx = {
      ...ctx,
      getImageData: (_x: number, _y: number, w: number, h: number) => {
        lastW = w;
        lastH = h;
        return { data: new Uint8ClampedArray(w * h * 4) };
      },
    } as unknown as CanvasRenderingContext2D;
    const degenerate = [0, -20, NaN, Infinity, 5000, 10];
    for (const size of degenerate) {
      addNoise(recordingCtx, size, 20, 7201);
      assert.ok(Number.isFinite(lastW) && lastW >= 64 && lastW <= 1024,
        `size ${size} width ${lastW} must stay in the safe band`);
      assert.ok(Number.isFinite(lastH) && lastH >= 64 && lastH <= 1024,
        `size ${size} height ${lastH} must stay in the safe band`);
      assert.equal(lastW, lastH, 'noise buffer must remain square');
    }
    // In-band sizes are preserved through the clamp.
    addNoise(recordingCtx, 256, 20, 7201);
    assert.equal(lastW, 256);
    assert.equal(lastH, 256);
  } finally {
    uninstallDocumentStub();
  }
});

test('drawMaterialCardCanvas renders every known material id under the 2D stub', () => {
  installDocumentStub();
  try {
    const ids = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12'] as const;
    for (const id of ids) {
      const canvas = drawMaterialCardCanvas(id, 160);
      assert.equal(canvas.width, 160);
      assert.equal(canvas.height, 160);
    }
  } finally {
    uninstallDocumentStub();
  }
});

test('drawMaterialCardCanvas degrades gracefully on an unknown material id', () => {
  installDocumentStub();
  try {
    const canvas = drawMaterialCardCanvas('M99' as MaterialId, 160);
    assert.equal(canvas.width, 160);
    assert.equal(canvas.height, 160);
  } finally {
    uninstallDocumentStub();
  }
});

test('drawMaterialCardCanvas renders a card canvas for a known material id', () => {
  installDocumentStub();
  try {
    const canvas = drawMaterialCardCanvas('M01', 384);
    assert.equal(canvas.width, 384);
    assert.equal(canvas.height, 384);
  } finally {
    uninstallDocumentStub();
  }
});

test('resolveCanvasSize applies the 64..1024 band and the 512 fallback', () => {
  assert.equal(resolveCanvasSize(NaN), 512);
  assert.equal(resolveCanvasSize(0), 512);
  assert.equal(resolveCanvasSize(-20), 512);
  assert.equal(resolveCanvasSize(Infinity), 512);
  assert.equal(resolveCanvasSize(5000), 1024);
  assert.equal(resolveCanvasSize(10), 64);
  assert.equal(resolveCanvasSize(64), 64);
  assert.equal(resolveCanvasSize(160), 160);
  assert.equal(resolveCanvasSize(384), 384);
  assert.equal(resolveCanvasSize(1024), 1024);
});

test('drawMaterialCardCanvas tolerates degenerate sizes without throwing or hanging, and stays in the safe band', () => {
  installDocumentStub();
  try {
    const ids = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12'] as const;
    const degenerate = [NaN, 0, -20, Infinity, 5000, 10];
    for (const size of degenerate) {
      for (const id of ids) {
        const canvas = drawMaterialCardCanvas(id, size);
        assert.ok(canvas.width >= 64 && canvas.width <= 1024, `id ${id} size ${size} width ${canvas.width}`);
        assert.ok(canvas.height >= 64 && canvas.height <= 1024, `id ${id} size ${size} height ${canvas.height}`);
      }
      // Unknown ids must also degrade safely instead of hanging or throwing.
      const fallback = drawMaterialCardCanvas('M99' as MaterialId, size);
      assert.ok(fallback.width >= 64 && fallback.width <= 1024);
      assert.ok(fallback.height >= 64 && fallback.height <= 1024);
    }
  } finally {
    uninstallDocumentStub();
  }
});

test('getMaterialCardPreviewUrl returns a non-empty data URL and the second call hits the cache', () => {
  installDocumentStub();
  try {
    const first = getMaterialCardPreviewUrl('M01');
    assert.ok(first.startsWith('data:image/png;base64,'));
    assert.ok(first.length > 'data:image/png;base64,'.length);

    const second = getMaterialCardPreviewUrl('M01');
    assert.equal(second, first, 'repeated call must return the cached preview URL');

    const other = getMaterialCardPreviewUrl('M02');
    assert.ok(other.startsWith('data:image/png;base64,'));
    assert.notEqual(other, first);
  } finally {
    uninstallDocumentStub();
  }
});
