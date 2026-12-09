import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeDormWainscotCanvas,
  makeTileHalfWallCanvas,
  makeOliveKickWallCanvas,
  makeBathroomTileWallCanvas,
  makeWhiteLabTileCanvas,
  makeAcousticFoamCanvas,
  makeCarvedPlasterCanvas,
  makeStickyWallCanvas,
  makeTerrazzoCanvas,
  makeEpoxyCanvas,
  makeGratingCanvas,
  makeBlackMarbleCanvas,
  makeFrostStainlessCanvas,
  makeCrtCanvas,
  makeFirePlacardCanvas,
  makeElectricalBoxCanvas,
  makeServerRackCanvases,
  makeVentGrilleCanvas,
  makeWoodGrainCanvas,
  makeAntiSlipSteelCanvas,
  makeCorkBoardCanvas,
  makePipeDiagramCanvas,
  makeRubberMattingCanvas,
  makeWireCageCanvas,
} from './materialCanvasBuilders.ts';

/**
 * Headless stub for the Canvas 2D surface. These builders only touch the DOM
 * canvas and the 2D context; there is no three.js renderer in this path.
 * Methods are no-ops, gradients expose addColorStop, and getImageData hands
 * back a fresh zeroed buffer so the procedural draw calls run without a browser.
 */
function stub2dContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop() {} };
  const noop = () => {};
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    closePath: noop,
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
    drawImage: noop,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
  } as unknown as CanvasRenderingContext2D;
  return ctx;
}

function installDocumentStub(): void {
  const createCanvasElement = () => ({
    width: 0,
    height: 0,
    getContext: () => stub2dContext(),
  });
  (globalThis as unknown as Record<string, unknown>).document = {
    createElement: createCanvasElement,
  };
}

function uninstallDocumentStub(): void {
  delete (globalThis as unknown as Record<string, unknown>).document;
}

/** Invoke every single-canvas builder with the given size and collect results. */
function invokeSingleCanvasBuilders(size: number): HTMLCanvasElement[] {
  return [
    makeDormWainscotCanvas(size),
    makeTileHalfWallCanvas(size),
    makeOliveKickWallCanvas(size),
    makeBathroomTileWallCanvas(size),
    makeWhiteLabTileCanvas(size),
    makeAcousticFoamCanvas(size),
    makeCarvedPlasterCanvas(size),
    makeStickyWallCanvas(size),
    makeTerrazzoCanvas('grey', size),
    makeTerrazzoCanvas('green', size),
    makeEpoxyCanvas(size),
    makeGratingCanvas(size),
    makeBlackMarbleCanvas(size),
    makeFrostStainlessCanvas(size),
    makeCrtCanvas('static', size),
    makeCrtCanvas('corridor', size),
    makeFirePlacardCanvas(size),
    makeElectricalBoxCanvas(size),
    makeVentGrilleCanvas(size),
    makeWoodGrainCanvas('#634b35', '#2a1f15', 7711, size),
    makeAntiSlipSteelCanvas(size),
    makeCorkBoardCanvas(size),
    makePipeDiagramCanvas(size),
    makeRubberMattingCanvas(size),
    makeWireCageCanvas(size),
  ];
}

const DEGENERATE_SIZES = [NaN, 0, -20, Infinity, 5000, 10];

test('every single-canvas builder returns a sized canvas', () => {
  installDocumentStub();
  try {
    const size = 128;
    const canvases = [
      makeDormWainscotCanvas(size),
      makeTileHalfWallCanvas(size),
      makeOliveKickWallCanvas(size),
      makeBathroomTileWallCanvas(size),
      makeWhiteLabTileCanvas(size),
      makeAcousticFoamCanvas(size),
      makeCarvedPlasterCanvas(size),
      makeStickyWallCanvas(size),
      makeTerrazzoCanvas('grey', size),
      makeTerrazzoCanvas('green', size),
      makeEpoxyCanvas(size),
      makeGratingCanvas(size),
      makeBlackMarbleCanvas(size),
      makeFrostStainlessCanvas(size),
      makeCrtCanvas('static', size),
      makeCrtCanvas('corridor', size),
      makeFirePlacardCanvas(size),
      makeElectricalBoxCanvas(size),
      makeVentGrilleCanvas(size),
      makeWoodGrainCanvas('#634b35', '#2a1f15', 7711, size),
      makeAntiSlipSteelCanvas(size),
      makeCorkBoardCanvas(size),
      makePipeDiagramCanvas(size),
      makeRubberMattingCanvas(size),
      makeWireCageCanvas(size),
    ];
    for (const canvas of canvases) {
      assert.equal(canvas.width, size);
      assert.equal(canvas.height, size);
    }
    assert.equal(canvases.length, 25);
  } finally {
    uninstallDocumentStub();
  }
});

test('builders tolerate non-finite or non-positive size and fall back to the safe canvas size', () => {
  installDocumentStub();
  try {
    // A representative subset; the full degenerate matrix (NaN/0/-20/Infinity/5000/10)
    // against every builder lives in the dedicated safe-band test below.
    const canvases = [
      makeEpoxyCanvas(NaN),
      makeTerrazzoCanvas('grey', 0),
      makeCrtCanvas('corridor', -4),
      makeWoodGrainCanvas('#634b35', '#2a1f15', 7711, NaN),
      makeAntiSlipSteelCanvas(NaN),
      makeWireCageCanvas(0),
    ];
    for (const canvas of canvases) {
      assert.ok(Number.isFinite(canvas.width) && canvas.width >= 64);
      assert.ok(Number.isFinite(canvas.height) && canvas.height >= 64);
    }
    const { albedo, emissive } = makeServerRackCanvases(NaN);
    assert.ok(albedo.width >= 64 && emissive.width >= 64);
  } finally {
    uninstallDocumentStub();
  }
});

test('unknown terrazzo tint and CRT mode fall back to their default branches without throwing', () => {
  installDocumentStub();
  try {
    const terrazzo = makeTerrazzoCanvas('bronze' as 'grey', 128);
    assert.equal(terrazzo.width, 128);
    const crt = makeCrtCanvas('debug' as 'static', 128);
    assert.equal(crt.width, 128);
  } finally {
    uninstallDocumentStub();
  }
});

test('server rack builder returns paired albedo and emissive canvases', () => {
  installDocumentStub();
  try {
    const size = 128;
    const { albedo, emissive } = makeServerRackCanvases(size);
    assert.equal(albedo.width, size);
    assert.equal(albedo.height, size);
    assert.equal(emissive.width, size);
    assert.equal(emissive.height, size);
    assert.notEqual(albedo, emissive);
  } finally {
    uninstallDocumentStub();
  }
});

test('every builder tolerates the full degenerate size matrix without throwing or hanging, and stays in the 64..1024 band', () => {
  installDocumentStub();
  try {
    for (const size of DEGENERATE_SIZES) {
      const canvases = invokeSingleCanvasBuilders(size);
      assert.equal(canvases.length, 25);
      for (const canvas of canvases) {
        assert.ok(Number.isFinite(canvas.width) && canvas.width >= 64 && canvas.width <= 1024,
          `degenerate size ${size} width ${canvas.width}`);
        assert.ok(Number.isFinite(canvas.height) && canvas.height >= 64 && canvas.height <= 1024,
          `degenerate size ${size} height ${canvas.height}`);
      }
      const { albedo, emissive } = makeServerRackCanvases(size);
      for (const canvas of [albedo, emissive]) {
        assert.ok(canvas.width >= 64 && canvas.width <= 1024);
        assert.ok(canvas.height >= 64 && canvas.height <= 1024);
      }
    }
  } finally {
    uninstallDocumentStub();
  }
});

test('builders keep exact dimensions at valid sizes 160 and 384', () => {
  installDocumentStub();
  try {
    for (const size of [160, 384]) {
      const canvases = invokeSingleCanvasBuilders(size);
      assert.equal(canvases.length, 25);
      for (const canvas of canvases) {
        assert.equal(canvas.width, size);
        assert.equal(canvas.height, size);
      }
      const { albedo, emissive } = makeServerRackCanvases(size);
      assert.equal(albedo.width, size);
      assert.equal(albedo.height, size);
      assert.equal(emissive.width, size);
      assert.equal(emissive.height, size);
    }
  } finally {
    uninstallDocumentStub();
  }
});
