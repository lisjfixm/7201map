import * as THREE from 'three';
import type { QualityProfile } from './qualityConfig';
import { drawMaterialCardCanvas, createCanvas } from './materialCardCanvas';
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
} from './materialCanvasBuilders';
export { getMaterialCardPreviewUrl } from './materialCardCanvas';

export interface LabMaterialLibrary {
  concrete: THREE.MeshPhysicalMaterial;
  concreteBlue: THREE.MeshPhysicalMaterial;
  tileOffWhite: THREE.MeshPhysicalMaterial;
  tileHalfWall: THREE.MeshPhysicalMaterial;
  dormWainscot: THREE.MeshPhysicalMaterial;
  oliveKickWall: THREE.MeshPhysicalMaterial;
  bathroomTileWall: THREE.MeshPhysicalMaterial;
  whiteLabTile: THREE.MeshPhysicalMaterial;
  steelBlast: THREE.MeshPhysicalMaterial;
  oliveDoor: THREE.MeshPhysicalMaterial;
  glassBlock: THREE.MeshPhysicalMaterial;
  paper: THREE.MeshStandardMaterial;
  oldMirror: THREE.MeshPhysicalMaterial;
  frostStainless: THREE.MeshPhysicalMaterial;
  bioMembrane: THREE.MeshPhysicalMaterial;
  acousticFoam: THREE.MeshStandardMaterial;
  carvedPlaster: THREE.MeshStandardMaterial;
  stickyWall: THREE.MeshStandardMaterial;
  terrazzoFloor: THREE.MeshPhysicalMaterial;
  terrazzoGreenFloor: THREE.MeshPhysicalMaterial;
  epoxyFloor: THREE.MeshPhysicalMaterial;
  steelGrating: THREE.MeshPhysicalMaterial;
  blackMarble: THREE.MeshPhysicalMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  brassMetal: THREE.MeshPhysicalMaterial;
  woodWorn: THREE.MeshStandardMaterial;
  insulationPipe: THREE.MeshStandardMaterial;
  redValve: THREE.MeshPhysicalMaterial;
  hazardYellow: THREE.MeshStandardMaterial;
  fabricPale: THREE.MeshPhysicalMaterial;
  leatherOld: THREE.MeshPhysicalMaterial;
  amberPlastic: THREE.MeshPhysicalMaterial;
  glassJar: THREE.MeshPhysicalMaterial;
  crtStatic: THREE.MeshStandardMaterial;
  crtCorridor: THREE.MeshStandardMaterial;
  // Enhanced PBR detail & narrative dressing materials
  puddleWater: THREE.MeshPhysicalMaterial;
  puddleWetRim: THREE.MeshStandardMaterial;
  puddleRippleNormal: THREE.DataTexture;
  firePlacardMat: THREE.MeshStandardMaterial;
  electricalBoxMat: THREE.MeshStandardMaterial;
  serverRackMat: THREE.MeshStandardMaterial;
  ventGrilleMat: THREE.MeshStandardMaterial;
  baseboardMat: THREE.MeshStandardMaterial;
  cableRubberMat: THREE.MeshStandardMaterial;
  copperWireMat: THREE.MeshStandardMaterial;
  cardboardMat: THREE.MeshStandardMaterial;
  worktopEpoxyMat: THREE.MeshPhysicalMaterial;
  stainlessCartMat: THREE.MeshPhysicalMaterial;
  reagentLiquidCyan: THREE.MeshPhysicalMaterial;
  reagentLiquidAmber: THREE.MeshPhysicalMaterial;
  reagentLiquidCrimson: THREE.MeshPhysicalMaterial;
  bulkheadGlowWarm: THREE.MeshStandardMaterial;
  bulkheadGlowRed: THREE.MeshStandardMaterial;
  bulkheadGlowCold: THREE.MeshStandardMaterial;
  // Z22–Z29 puzzle room specialized PBR materials
  yellowValve: THREE.MeshPhysicalMaterial;
  greenValve: THREE.MeshPhysicalMaterial;
  antiSlipSteel: THREE.MeshPhysicalMaterial;
  rubberMatting: THREE.MeshStandardMaterial;
  corkBoardMat: THREE.MeshStandardMaterial;
  pipeDiagramMat: THREE.MeshStandardMaterial;
  woodFloorOld: THREE.MeshStandardMaterial;
  stoneWeathered: THREE.MeshPhysicalMaterial;
  wireCageMat: THREE.MeshStandardMaterial;
  // R12 shared lab metal / glass / wet / frost layered keys (plain PBR, no new canvas card).
  brushedSteel: THREE.MeshPhysicalMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  wetMetal: THREE.MeshPhysicalMaterial;
  iceFrost: THREE.MeshPhysicalMaterial;
  puddleSheenTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  mistPuffTex: THREE.CanvasTexture;
  dustMoteTex: THREE.CanvasTexture;
  /** Shared fixed-opacity floor scuff/stain decal material (F-18). */
  scuffDecalMat: THREE.MeshBasicMaterial;
  /** Bucketed shared soft contact-shadow material for the given opacity. */
  getContactShadowMat: (opacity: number) => THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  applyQualityProfile: (profile: QualityProfile) => void;
  dispose: () => void;
}

/**
 * Pure PBR scalar guard (free of any GL context). Clamps a roughness /
 * metalness / opacity / clearcoat value to the documented [0, 1] range and
 * falls back to `fallback` for non-finite input. Kept plain-number only so it
 * can be asserted headless alongside the material library range sweep.
 */
export function clampPbrScalar(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

/**
 * Pure range check for a roughness / metalness pair. Returns true only when
 * both sides are finite numbers inside [0, 1]; opaque when not, so a malformed
 * material record never leaks a NaN or out-of-range PBR term into the shader.
 */
export function isValidPbrRange(roughness: number, metalness: number): boolean {
  return (
    Number.isFinite(roughness) &&
    Number.isFinite(metalness) &&
    roughness >= 0 &&
    roughness <= 1 &&
    metalness >= 0 &&
    metalness <= 1
  );
}

function makeTiledTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates paired tangent-space NormalMap and calibrated linear RoughnessMap directly
 * from a procedural albedo canvas using Sobel elevation gradients. Runs at 256px for instant startup.
 */
function derivePbrMaps(
  sourceCanvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  options: {
    normalStrength: number;
    roughnessMin: number;
    roughnessMax: number;
    invertRoughness?: boolean;
  },
): { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture; aoMap: THREE.DataTexture } {
  const size = 256;
  const tmp = document.createElement('canvas');
  tmp.width = size;
  tmp.height = size;
  const ctx = tmp.getContext('2d')!;
  ctx.drawImage(sourceCanvas, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = src[i * 4];
    const g = src[i * 4 + 1];
    const b = src[i * 4 + 2];
    height[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const aoData = new Uint8Array(size * size * 4);
  const s = options.normalStrength;
  const rMin = options.roughnessMin;
  const rSpan = options.roughnessMax - options.roughnessMin;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) & (size - 1);
    const yp = (y + 1) & (size - 1);
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) & (size - 1);
      const xp = (x + 1) & (size - 1);

      const tl = height[ym * size + xm];
      const tc = height[ym * size + x];
      const tr = height[ym * size + xp];
      const ml = height[y * size + xm];
      const mc = height[y * size + x];
      const mr = height[y * size + xp];
      const bl = height[yp * size + xm];
      const bc = height[yp * size + x];
      const br = height[yp * size + xp];

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * s;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * s;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;

      // Darker crevices/grout/rust become rougher; brighter glazed faces become smoother
      const t = options.invertRoughness ? mc : 1 - mc;
      const rv = Math.max(0, Math.min(255, Math.round((rMin + t * rSpan) * 255)));
      roughData[idx] = rv;
      roughData[idx + 1] = rv;
      roughData[idx + 2] = rv;
      roughData[idx + 3] = 255;

      // Local crevice ambient occlusion: recessed pores, tile grout, and formwork seams darken gently
      const neighborAvg = (tl + tc + tr + ml + mr + bl + bc + br) * 0.125;
      const cavity = Math.max(0, neighborAvg - mc) * 2.2;
      const aoVal = Math.max(0.36, Math.min(1.0, 0.72 + mc * 0.34 - cavity));
      const av = Math.round(aoVal * 255);
      aoData[idx] = av;
      aoData[idx + 1] = av;
      aoData[idx + 2] = av;
      aoData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.flipY = true;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.flipY = true;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const aoMap = new THREE.DataTexture(aoData, size, size, THREE.RGBAFormat);
  aoMap.flipY = true;
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.RepeatWrapping;
  aoMap.repeat.set(repeatX, repeatY);
  aoMap.anisotropy = maxAnisotropy;
  aoMap.needsUpdate = true;

  return { normalMap, roughnessMap, aoMap };
}

/** Procedural soft water ripple normal map for reflective floor puddles */
function createWaterRippleNormalMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx = (Math.cos(u * 3 + Math.sin(v * 2)) * 0.14 + Math.cos(u * 5 - v * 3) * 0.08);
      const dy = (Math.sin(v * 3 + Math.cos(u * 2)) * 0.14 + Math.sin(v * 5 + u * 2) * 0.08);
      const dz = 1.0;
      const inv = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}


function makeRadialSprite(innerColor: string, outerColor: string, size = 128): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.55, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabMaterialLibrary(
  maxAnisotropy: number,
  _isSoftwareGl = false,
): LabMaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  interface PbrRecord {
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    baseNormal: number;
    baseEnv: number;
    baseClearcoat: number;
  }
  const pbrRecords: PbrRecord[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(
    m: T,
    pbrMeta?: { baseNormal?: number; baseEnv?: number; baseClearcoat?: number },
  ): T => {
    materials.push(m);
    if (m instanceof THREE.MeshStandardMaterial) {
      pbrRecords.push({
        mat: m,
        baseNormal: pbrMeta?.baseNormal ?? (m.normalMap ? m.normalScale.x : 0),
        baseEnv: pbrMeta?.baseEnv ?? m.envMapIntensity,
        baseClearcoat: pbrMeta?.baseClearcoat ?? (m instanceof THREE.MeshPhysicalMaterial ? m.clearcoat : 0),
      });
    }
    return m;
  };

  const makePbrSet = (
    canvas: HTMLCanvasElement,
    rx: number,
    ry: number,
    pbr: { normalStrength: number; roughnessMin: number; roughnessMax: number; invertRoughness?: boolean },
  ) => {
    const map = trackTex(makeTiledTexture(canvas, rx, ry, maxAnisotropy, true));
    const { normalMap, roughnessMap, aoMap } = derivePbrMaps(canvas, rx, ry, maxAnisotropy, pbr);
    trackTex(normalMap);
    trackTex(roughnessMap);
    trackTex(aoMap);
    return { map, normalMap, roughnessMap, aoMap };
  };

  const cM01 = drawMaterialCardCanvas('M01');
  const cM02 = drawMaterialCardCanvas('M02');
  const cM03 = drawMaterialCardCanvas('M03');
  const cM04 = drawMaterialCardCanvas('M04');
  const cM05 = drawMaterialCardCanvas('M05');
  const cM06 = drawMaterialCardCanvas('M06');
  const cM07 = drawMaterialCardCanvas('M07');
  const cDorm = makeDormWainscotCanvas();
  const cOliveKick = makeOliveKickWallCanvas();
  const cBathTile = makeBathroomTileWallCanvas();
  const cHalfTile = makeTileHalfWallCanvas();
  const cWhiteLab = makeWhiteLabTileCanvas();
  const cFoam = makeAcousticFoamCanvas();
  const cCarved = makeCarvedPlasterCanvas();
  const cSticky = makeStickyWallCanvas();
  const cFrost = makeFrostStainlessCanvas();
  const cTerrazzo = makeTerrazzoCanvas('grey');
  const cTerrazzoGreen = makeTerrazzoCanvas('green');
  const cEpoxy = makeEpoxyCanvas();
  const cGrating = makeGratingCanvas();
  const cMarble = makeBlackMarbleCanvas();

  const pM01 = makePbrSet(cM01, 2, 1, { normalStrength: 2.2, roughnessMin: 0.72, roughnessMax: 0.98 });
  const pM02 = makePbrSet(cM02, 2, 1, { normalStrength: 2.4, roughnessMin: 0.34, roughnessMax: 0.88 });
  const pM03 = makePbrSet(cM03, 1, 1, { normalStrength: 2.6, roughnessMin: 0.28, roughnessMax: 0.84 });
  const pM04 = makePbrSet(cM04, 2, 1, { normalStrength: 2.2, roughnessMin: 0.14, roughnessMax: 0.65 });
  const tM05 = trackTex(makeTiledTexture(cM05, 1, 1, maxAnisotropy));
  const pM06 = makePbrSet(cM06, 1, 1, { normalStrength: 1.4, roughnessMin: 0.08, roughnessMax: 0.62 });
  const pM07 = makePbrSet(cM07, 2, 1, { normalStrength: 2.8, roughnessMin: 0.22, roughnessMax: 0.78 });
  const pDorm = makePbrSet(cDorm, 3, 1, { normalStrength: 1.9, roughnessMin: 0.54, roughnessMax: 0.96 });
  const pOliveKick = makePbrSet(cOliveKick, 2, 1, { normalStrength: 1.9, roughnessMin: 0.64, roughnessMax: 0.96 });
  const pBathTile = makePbrSet(cBathTile, 2, 1, { normalStrength: 1.35, roughnessMin: 0.34, roughnessMax: 0.90 });
  const pHalfTile = makePbrSet(cHalfTile, 2, 1, { normalStrength: 2.2, roughnessMin: 0.42, roughnessMax: 0.94 });
  const pWhiteLab = makePbrSet(cWhiteLab, 3, 1, { normalStrength: 2.0, roughnessMin: 0.24, roughnessMax: 0.78 });
  const pFoam = makePbrSet(cFoam, 2, 2, { normalStrength: 2.8, roughnessMin: 0.86, roughnessMax: 1.0 });
  const pCarved = makePbrSet(cCarved, 1, 1, { normalStrength: 2.6, roughnessMin: 0.76, roughnessMax: 0.98 });
  const tSticky = trackTex(makeTiledTexture(cSticky, 1, 1, maxAnisotropy));
  const pFrost = makePbrSet(cFrost, 2, 1, { normalStrength: 1.8, roughnessMin: 0.2, roughnessMax: 0.72 });
  const pTerrazzo = makePbrSet(cTerrazzo, 4, 4, { normalStrength: 1.6, roughnessMin: 0.36, roughnessMax: 0.86 });
  const pTerrazzoGreen = makePbrSet(cTerrazzoGreen, 6, 2, { normalStrength: 1.5, roughnessMin: 0.22, roughnessMax: 0.66 });
  const pEpoxy = makePbrSet(cEpoxy, 4, 4, { normalStrength: 1.5, roughnessMin: 0.24, roughnessMax: 0.72 });
  const pGrating = makePbrSet(cGrating, 3, 6, { normalStrength: 3.0, roughnessMin: 0.36, roughnessMax: 0.88 });
  const pMarble = makePbrSet(cMarble, 2, 6, { normalStrength: 1.2, roughnessMin: 0.08, roughnessMax: 0.38 });

  const tCrtStatic = trackTex(makeTiledTexture(makeCrtCanvas('static'), 1, 1, maxAnisotropy));
  const tCrtCorridor = trackTex(makeTiledTexture(makeCrtCanvas('corridor'), 1, 1, maxAnisotropy));

  // New narrative/MEP/fire & Z22–Z29 textures
  const pFirePlacard = makePbrSet(makeFirePlacardCanvas(), 1, 1, { normalStrength: 1.2, roughnessMin: 0.38, roughnessMax: 0.82 });
  const pElecBox = makePbrSet(makeElectricalBoxCanvas(), 1, 1, { normalStrength: 2.2, roughnessMin: 0.34, roughnessMax: 0.84 });
  const serverCanvases = makeServerRackCanvases();
  const pServer = makePbrSet(serverCanvases.albedo, 1, 1, { normalStrength: 2.4, roughnessMin: 0.32, roughnessMax: 0.78 });
  const tServerEmissive = trackTex(makeTiledTexture(serverCanvases.emissive, 1, 1, maxAnisotropy, true));
  const pVent = makePbrSet(makeVentGrilleCanvas(), 1, 1, { normalStrength: 3.2, roughnessMin: 0.42, roughnessMax: 0.92 });
  const pWood = makePbrSet(makeWoodGrainCanvas('#634b35', '#2a1f15', 7711), 2, 2, { normalStrength: 1.6, roughnessMin: 0.62, roughnessMax: 0.92 });
  const pWoodFloor = makePbrSet(makeWoodGrainCanvas('#4c3928', '#1e1610', 7722), 3, 3, { normalStrength: 1.8, roughnessMin: 0.56, roughnessMax: 0.88 });
  const pAntiSlip = makePbrSet(makeAntiSlipSteelCanvas(), 4, 3, { normalStrength: 2.4, roughnessMin: 0.34, roughnessMax: 0.82 });
  const pRubber = makePbrSet(makeRubberMattingCanvas(), 4, 4, { normalStrength: 1.8, roughnessMin: 0.72, roughnessMax: 0.96 });
  const pCork = makePbrSet(makeCorkBoardCanvas(), 1, 1, { normalStrength: 1.4, roughnessMin: 0.76, roughnessMax: 0.96 });
  const pPipeDiag = makePbrSet(makePipeDiagramCanvas(), 1, 1, { normalStrength: 0.9, roughnessMin: 0.58, roughnessMax: 0.88 });
  const tWireCage = trackTex(makeTiledTexture(makeWireCageCanvas(), 3, 2, maxAnisotropy, true));
  const puddleRippleNormal = trackTex(createWaterRippleNormalMap(128));

  const puddleSheenTex = trackTex(makeRadialSprite('rgba(218,238,248,0.85)', 'rgba(155,195,215,0.22)', 128));
  const contactShadowTex = trackTex(makeRadialSprite('rgba(0,0,0,0.78)', 'rgba(0,0,0,0.24)'));
  const mistPuffTex = trackTex(makeRadialSprite('rgba(218,228,225,0.45)', 'rgba(180,196,192,0.16)'));
  const dustMoteTex = trackTex(makeRadialSprite('rgba(245,238,220,0.85)', 'rgba(210,205,190,0.15)', 64));

  // Contact-shadow materials are bucketed by rounded opacity (0.36–0.6 range) so repeated
  // soft shadows share one tracked MeshBasicMaterial instead of allocating one per prop.
  const shadowMatBucket = new Map<number, THREE.MeshBasicMaterial>();
  const getContactShadowMat = (opacity: number): THREE.MeshBasicMaterial => {
    const clamped = Math.max(0.1, Math.min(0.8, Number.isFinite(opacity) ? opacity : 0.48));
    const key = Math.round(clamped / 0.05);
    let mat = shadowMatBucket.get(key);
    if (!mat) {
      mat = trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: key * 0.05,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      shadowMatBucket.set(key, mat);
    }
    return mat;
  };

  const lib: LabMaterialLibrary = {
    concrete: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM01.map,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM01.roughnessMap,
        aoMap: pM01.aoMap,
        aoMapIntensity: 0.72,
        roughness: 1.0,
        metalness: 0.04,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.95, baseEnv: 0.85 },
    ),
    concreteBlue: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM01.map,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.92, 0.92),
        roughnessMap: pM01.roughnessMap,
        aoMap: pM01.aoMap,
        aoMapIntensity: 0.7,
        color: 0x90a4ba,
        roughness: 0.95,
        metalness: 0.06,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.85, baseEnv: 0.9 },
    ),
    tileOffWhite: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM02.map,
        normalMap: pM02.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM02.roughnessMap,
        roughness: 0.92,
        metalness: 0.05,
        clearcoat: 0.34,
        clearcoatRoughness: 0.34,
        envMapIntensity: 1.05,
      }),
      { baseNormal: 0.95, baseEnv: 1.05, baseClearcoat: 0.34 },
    ),
    tileHalfWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pHalfTile.map,
        normalMap: pHalfTile.normalMap,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: pHalfTile.roughnessMap,
        roughness: 0.96,
        metalness: 0.04,
        clearcoat: 0.22,
        clearcoatRoughness: 0.42,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.9, baseEnv: 0.95, baseClearcoat: 0.22 },
    ),
    dormWainscot: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pDorm.map,
        normalMap: pDorm.normalMap,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughnessMap: pDorm.roughnessMap,
        roughness: 0.94,
        metalness: 0.05,
        clearcoat: 0.16,
        clearcoatRoughness: 0.48,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.82, baseEnv: 0.9, baseClearcoat: 0.16 },
    ),
    oliveKickWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pOliveKick.map,
        normalMap: pOliveKick.normalMap,
        normalScale: new THREE.Vector2(0.88, 0.88),
        roughnessMap: pOliveKick.roughnessMap,
        roughness: 0.94,
        metalness: 0.04,
        clearcoat: 0.1,
        clearcoatRoughness: 0.58,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.88, baseEnv: 0.85, baseClearcoat: 0.1 },
    ),
    bathroomTileWall: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pBathTile.map,
        normalMap: pBathTile.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pBathTile.roughnessMap,
        roughness: 0.82,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 0.95, baseEnv: 1.1, baseClearcoat: 0.42 },
    ),
    whiteLabTile: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pWhiteLab.map,
        normalMap: pWhiteLab.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: pWhiteLab.roughnessMap,
        roughness: 0.84,
        metalness: 0.08,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.15,
      }),
      { baseNormal: 0.85, baseEnv: 1.15, baseClearcoat: 0.52 },
    ),
    steelBlast: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM03.map,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pM03.roughnessMap,
        roughness: 0.82,
        metalness: 0.62,
        clearcoat: 0.14,
        clearcoatRoughness: 0.44,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 1.05, baseEnv: 1.25, baseClearcoat: 0.14 },
    ),
    oliveDoor: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x45523b,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.62,
        metalness: 0.38,
        clearcoat: 0.22,
        clearcoatRoughness: 0.46,
        envMapIntensity: 1.0,
      }),
      { baseNormal: 0.35, baseEnv: 1.0, baseClearcoat: 0.22 },
    ),
    glassBlock: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM04.map,
        normalMap: pM04.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM04.roughnessMap,
        roughness: 0.45,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        ior: 1.5,
        emissive: 0x161d21,
        emissiveIntensity: 0.42,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.95, baseEnv: 1.3, baseClearcoat: 0.85 },
    ),
    paper: trackMat(new THREE.MeshStandardMaterial({ map: tM05, roughness: 0.94, metalness: 0.0 })),
    oldMirror: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM06.map,
        normalMap: pM06.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: pM06.roughnessMap,
        roughness: 0.42,
        metalness: 0.92,
        clearcoat: 0.78,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.45, baseEnv: 1.6, baseClearcoat: 0.78 },
    ),
    frostStainless: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pFrost.map,
        normalMap: pFrost.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: pFrost.roughnessMap,
        roughness: 0.65,
        metalness: 0.74,
        clearcoat: 0.48,
        clearcoatRoughness: 0.24,
        envMapIntensity: 1.35,
      }),
      { baseNormal: 0.7, baseEnv: 1.35, baseClearcoat: 0.48 },
    ),
    bioMembrane: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pM07.map,
        normalMap: pM07.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: pM07.roughnessMap,
        roughness: 0.62,
        metalness: 0.06,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 1.2, baseEnv: 1.25, baseClearcoat: 0.72 },
    ),
    acousticFoam: trackMat(
      new THREE.MeshStandardMaterial({
        map: pFoam.map,
        normalMap: pFoam.normalMap,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: pFoam.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
      { baseNormal: 1.15, baseEnv: 0.4 },
    ),
    carvedPlaster: trackMat(
      new THREE.MeshStandardMaterial({
        map: pCarved.map,
        normalMap: pCarved.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pCarved.roughnessMap,
        roughness: 0.96,
        metalness: 0.02,
      }),
      { baseNormal: 1.05, baseEnv: 0.65 },
    ),
    stickyWall: trackMat(new THREE.MeshStandardMaterial({ map: tSticky, roughness: 0.88, metalness: 0.02 })),
    terrazzoFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pTerrazzo.map,
        normalMap: pTerrazzo.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pTerrazzo.roughnessMap,
        roughness: 0.82,
        metalness: 0.08,
        clearcoat: 0.32,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 0.65, baseEnv: 1.1, baseClearcoat: 0.32 },
    ),
    terrazzoGreenFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pTerrazzoGreen.map,
        normalMap: pTerrazzoGreen.normalMap,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: pTerrazzoGreen.roughnessMap,
        roughness: 0.68,
        metalness: 0.14,
        clearcoat: 0.56,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.6, baseEnv: 1.3, baseClearcoat: 0.56 },
    ),
    epoxyFloor: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pEpoxy.map,
        normalMap: pEpoxy.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pEpoxy.roughnessMap,
        roughness: 0.68,
        metalness: 0.14,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.55, baseEnv: 1.25, baseClearcoat: 0.52 },
    ),
    steelGrating: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pGrating.map,
        normalMap: pGrating.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: pGrating.roughnessMap,
        roughness: 0.78,
        metalness: 0.76,
        envMapIntensity: 1.2,
      }),
      { baseNormal: 1.25, baseEnv: 1.2 },
    ),
    blackMarble: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pMarble.map,
        normalMap: pMarble.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: pMarble.roughnessMap,
        roughness: 0.42,
        metalness: 0.34,
        clearcoat: 0.88,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.45, baseEnv: 1.6, baseClearcoat: 0.88 },
    ),
    darkMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b2f34,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.46,
        metalness: 0.78,
        envMapIntensity: 1.2,
      }),
      { baseNormal: 0.32, baseEnv: 1.2 },
    ),
    rustedMetal: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3f31,
        normalMap: pM03.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: pM03.roughnessMap,
        roughness: 0.92,
        metalness: 0.38,
        envMapIntensity: 0.9,
      }),
      { baseNormal: 0.7, baseEnv: 0.9 },
    ),
    brassMetal: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xa2884b,
        roughness: 0.24,
        metalness: 0.92,
        anisotropy: 0.72,
        anisotropyRotation: 0.35,
        clearcoat: 0.32,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.55,
      }),
      { baseEnv: 1.55, baseClearcoat: 0.32 },
    ),
    woodWorn: trackMat(
      new THREE.MeshStandardMaterial({
        map: pWood.map,
        normalMap: pWood.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: pWood.roughnessMap,
        roughness: 0.84,
        metalness: 0.04,
      }),
      { baseNormal: 0.55, baseEnv: 0.75 },
    ),
    insulationPipe: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x857c66,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.9,
        metalness: 0.06,
      }),
      { baseNormal: 0.55, baseEnv: 0.7 },
    ),
    redValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x992e28,
        roughness: 0.38,
        metalness: 0.45,
        clearcoat: 0.45,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    hazardYellow: trackMat(new THREE.MeshStandardMaterial({ color: 0xa88f38, roughness: 0.72, metalness: 0.08 })),
    fabricPale: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xaba79c,
        roughness: 0.94,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color(0xd5d0c4),
      }),
      { baseEnv: 0.6 },
    ),
    leatherOld: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x473224,
        roughness: 0.7,
        metalness: 0.06,
        sheen: 0.35,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0x6e513e),
      }),
      { baseEnv: 0.8 },
    ),
    amberPlastic: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x965a24,
        roughness: 0.26,
        metalness: 0.06,
        clearcoat: 0.76,
        clearcoatRoughness: 0.14,
        ior: 1.48,
        envMapIntensity: 1.3,
      }),
      { baseEnv: 1.3, baseClearcoat: 0.76 },
    ),
    glassJar: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xb0d1c5,
        roughness: 0.06,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        ior: 1.52,
        reflectivity: 0.98,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        envMapIntensity: 2.05,
      }),
      { baseEnv: 2.05, baseClearcoat: 1.0 },
    ),
    crtStatic: trackMat(
      new THREE.MeshStandardMaterial({
        map: tCrtStatic,
        emissive: 0x7ba4bf,
        emissiveMap: tCrtStatic,
        emissiveIntensity: 1.05,
        roughness: 0.2,
      }),
    ),
    crtCorridor: trackMat(
      new THREE.MeshStandardMaterial({
        map: tCrtCorridor,
        emissive: 0x7eb2d1,
        emissiveMap: tCrtCorridor,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    ),

    // --- Physically Realistic Water Puddles, Cables, & Instrument Materials ---
    puddleWater: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b1318,
        normalMap: puddleRippleNormal,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.035,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 0.96,
        ior: 1.333,
        iridescence: 0.26,
        iridescenceIOR: 1.33,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      }),
      { baseNormal: 0.28, baseEnv: 1.55, baseClearcoat: 1.0 },
    ),
    puddleWetRim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x080b0e,
        roughness: 0.16,
        metalness: 0.08,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
    puddleRippleNormal,
    firePlacardMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pFirePlacard.map,
        normalMap: pFirePlacard.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughnessMap: pFirePlacard.roughnessMap,
        roughness: 0.62,
        metalness: 0.12,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.5, baseEnv: 0.95 },
    ),
    electricalBoxMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pElecBox.map,
        normalMap: pElecBox.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pElecBox.roughnessMap,
        aoMap: pElecBox.aoMap,
        aoMapIntensity: 0.55,
        roughness: 0.6,
        metalness: 0.68,
        clearcoat: 0.24,
        clearcoatRoughness: 0.34,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.95, baseEnv: 1.25, baseClearcoat: 0.24 },
    ),
    serverRackMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pServer.map,
        normalMap: pServer.normalMap,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: pServer.roughnessMap,
        emissive: 0xffffff,
        emissiveMap: tServerEmissive,
        emissiveIntensity: 1.35,
        roughness: 0.52,
        metalness: 0.72,
        anisotropy: 0.45,
        clearcoat: 0.3,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 0.9, baseEnv: 1.3, baseClearcoat: 0.3 },
    ),
    ventGrilleMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pVent.map,
        normalMap: pVent.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: pVent.roughnessMap,
        roughness: 0.68,
        metalness: 0.68,
        envMapIntensity: 1.1,
      }),
      { baseNormal: 1.25, baseEnv: 1.1 },
    ),
    baseboardMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x202327,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.72,
        metalness: 0.24,
        envMapIntensity: 0.85,
      }),
      { baseNormal: 0.35, baseEnv: 0.85 },
    ),
    cableRubberMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x171a1f,
        normalMap: pRubber.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pRubber.roughnessMap,
        roughness: 0.62,
        metalness: 0.02,
        clearcoat: 0.34,
        clearcoatRoughness: 0.36,
        sheen: 0.26,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0x465260),
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.65, baseEnv: 1.25, baseClearcoat: 0.34 },
    ),
    copperWireMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc2763e,
        roughness: 0.22,
        metalness: 0.96,
        anisotropy: 0.72,
        clearcoat: 0.2,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.65,
      }),
      { baseEnv: 1.65, baseClearcoat: 0.2 },
    ),
    cardboardMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c674d,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.95,
        metalness: 0.0,
      }),
      { baseNormal: 0.4, baseEnv: 0.5 },
    ),
    worktopEpoxyMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22272b,
        normalMap: pEpoxy.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughnessMap: pEpoxy.roughnessMap,
        roughness: 0.52,
        metalness: 0.18,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.25,
      }),
      { baseNormal: 0.4, baseEnv: 1.25, baseClearcoat: 0.55 },
    ),
    stainlessCartMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8b949a,
        normalMap: pM06.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.22,
        metalness: 0.92,
        anisotropy: 0.78,
        anisotropyRotation: 0.35,
        clearcoat: 0.38,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.6,
      }),
      { baseNormal: 0.35, baseEnv: 1.6, baseClearcoat: 0.38 },
    ),
    reagentLiquidCyan: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b9c8e,
        emissive: 0x1a4f48,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    ),
    reagentLiquidAmber: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc27b26,
        emissive: 0x52310b,
        emissiveIntensity: 0.38,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      }),
    ),
    reagentLiquidCrimson: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8e2724,
        emissive: 0x3d0d0b,
        emissiveIntensity: 0.36,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      }),
    ),
    bulkheadGlowWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe2b3,
        emissive: 0xffb85c,
        emissiveIntensity: 2.1,
        roughness: 0.25,
      }),
    ),
    bulkheadGlowRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff8a80,
        emissive: 0xe6352b,
        emissiveIntensity: 2.3,
        roughness: 0.25,
      }),
    ),
    bulkheadGlowCold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdff2ff,
        emissive: 0x9fd2f5,
        emissiveIntensity: 2.0,
        roughness: 0.25,
      }),
    ),
    yellowValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xb8932d,
        roughness: 0.36,
        metalness: 0.48,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    greenValve: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2f7d58,
        roughness: 0.36,
        metalness: 0.48,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.2,
      }),
      { baseEnv: 1.2, baseClearcoat: 0.45 },
    ),
    antiSlipSteel: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pAntiSlip.map,
        normalMap: pAntiSlip.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pAntiSlip.roughnessMap,
        roughness: 0.62,
        metalness: 0.74,
        clearcoat: 0.22,
        clearcoatRoughness: 0.32,
        envMapIntensity: 1.3,
      }),
      { baseNormal: 1.05, baseEnv: 1.3, baseClearcoat: 0.22 },
    ),
    rubberMatting: trackMat(
      new THREE.MeshStandardMaterial({
        map: pRubber.map,
        normalMap: pRubber.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: pRubber.roughnessMap,
        roughness: 0.9,
        metalness: 0.05,
      }),
      { baseNormal: 0.85, baseEnv: 0.6 },
    ),
    corkBoardMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pCork.map,
        normalMap: pCork.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: pCork.roughnessMap,
        roughness: 0.92,
        metalness: 0.02,
      }),
      { baseNormal: 0.65, baseEnv: 0.6 },
    ),
    pipeDiagramMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pPipeDiag.map,
        normalMap: pPipeDiag.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.84,
        metalness: 0.02,
      }),
      { baseNormal: 0.4, baseEnv: 0.7 },
    ),
    woodFloorOld: trackMat(
      new THREE.MeshStandardMaterial({
        map: pWoodFloor.map,
        normalMap: pWoodFloor.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: pWoodFloor.roughnessMap,
        roughness: 0.78,
        metalness: 0.04,
      }),
      { baseNormal: 0.75, baseEnv: 0.8 },
    ),
    stoneWeathered: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x5c5e61,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: pM01.roughnessMap,
        roughness: 0.88,
        metalness: 0.08,
        clearcoat: 0.14,
        clearcoatRoughness: 0.52,
        envMapIntensity: 0.95,
      }),
      { baseNormal: 0.95, baseEnv: 0.95, baseClearcoat: 0.14 },
    ),
    wireCageMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: tWireCage,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.65,
      }),
    ),
    // R12 layered lab surfaces: machined steel, neutral clear glass, damp metal, frost/ice.
    brushedSteel: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9aa2a6,
        normalMap: pM06.normalMap,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughness: 0.3,
        metalness: 0.88,
        anisotropy: 0.85,
        anisotropyRotation: 0.2,
        clearcoat: 0.3,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.55,
      }),
      { baseNormal: 0.3, baseEnv: 1.55, baseClearcoat: 0.3 },
    ),
    clearGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xcfe4e6,
        roughness: 0.05,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        ior: 1.5,
        reflectivity: 0.9,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        envMapIntensity: 1.85,
      }),
      { baseEnv: 1.85, baseClearcoat: 1.0 },
    ),
    wetMetal: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x555d61,
        normalMap: pM01.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.18,
        metalness: 0.72,
        clearcoat: 0.72,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.5,
      }),
      { baseNormal: 0.4, baseEnv: 1.5, baseClearcoat: 0.72 },
    ),
    iceFrost: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd7e6ea,
        roughness: 0.55,
        metalness: 0.0,
        clearcoat: 0.34,
        clearcoatRoughness: 0.3,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        envMapIntensity: 0.9,
      }),
      { baseEnv: 0.9, baseClearcoat: 0.34 },
    ),

    puddleSheenTex,
    contactShadowTex,
    mistPuffTex,
    dustMoteTex,
    scuffDecalMat: trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
    getContactShadowMat,
    textures,
    materials,
    applyQualityProfile: (profile: QualityProfile) => {
      for (const rec of pbrRecords) {
        if (rec.baseNormal > 0 && rec.mat.normalMap) {
          const ns = rec.baseNormal * profile.normalScaleMultiplier;
          rec.mat.normalScale.set(ns, ns);
        }
        rec.mat.envMapIntensity = rec.baseEnv * profile.envMapIntensityMultiplier;
        if (rec.mat instanceof THREE.MeshPhysicalMaterial && rec.baseClearcoat > 0) {
          rec.mat.clearcoat = Math.min(1.0, rec.baseClearcoat * profile.clearcoatMultiplier);
        }
      }
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  // Tag surface acoustics directly on shared PBR materials for Play Mode footstep detection
  lib.puddleWater.userData.surfaceType = 'water';
  lib.puddleWetRim.userData.surfaceType = 'water';
  lib.steelGrating.userData.surfaceType = 'metal';
  lib.antiSlipSteel.userData.surfaceType = 'metal';
  lib.frostStainless.userData.surfaceType = 'metal';
  lib.steelBlast.userData.surfaceType = 'metal';
  lib.darkMetal.userData.surfaceType = 'metal';
  lib.rustedMetal.userData.surfaceType = 'metal';
  lib.brushedSteel.userData.surfaceType = 'metal';
  lib.wetMetal.userData.surfaceType = 'metal';
  lib.woodFloorOld.userData.surfaceType = 'wood';
  lib.woodWorn.userData.surfaceType = 'wood';
  lib.rubberMatting.userData.surfaceType = 'rubber';
  lib.bioMembrane.userData.surfaceType = 'rubber';
  lib.terrazzoFloor.userData.surfaceType = 'tile';
  lib.terrazzoGreenFloor.userData.surfaceType = 'tile';
  lib.tileOffWhite.userData.surfaceType = 'tile';
  lib.whiteLabTile.userData.surfaceType = 'tile';
  lib.blackMarble.userData.surfaceType = 'tile';
  lib.epoxyFloor.userData.surfaceType = 'concrete';
  lib.concrete.userData.surfaceType = 'concrete';
  lib.concreteBlue.userData.surfaceType = 'concrete';
  lib.stoneWeathered.userData.surfaceType = 'concrete';

  return lib;
}
