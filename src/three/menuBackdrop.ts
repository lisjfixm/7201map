import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { QualityPreset } from './qualityConfig';
import {
  computeSwayAngle,
  computeTubeIntensity,
  resolveMenuMotionParams,
  type MenuMotionParams,
} from './menuBackdropParams';

export interface MenuBackdropOptions {
  /** Reduced-motion flag; when omitted the module reads matchMedia. */
  reducedMotion?: boolean;
  quality: QualityPreset;
  /** Injectable matchMedia result for headless tests. */
  matchMedia?: { matches: boolean } | null;
}

export interface MenuBackdropHandle {
  group: THREE.Group;
  tick(elapsedSec: number, deltaSec: number): void;
  dispose(): void;
}

// Locked horror palette: ambient 0x1a1a22/0.35 (engine-side), main 0xff3b30, fill 0x3a6b5f.
const MAIN_LIGHT_COLOR = 0xff3b30;
const FILL_LIGHT_COLOR = 0x3a6b5f;

/** Defensive [0,1] opacity clamp; non-finite values collapse to fully transparent. */
function clamp01(value: number): number {
  const v = Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(1, v));
}

const ROOM = {
  width: 4.4,
  height: 3.0,
  depth: 11.0,
  /** Camera stands near the open end; corridor runs toward -Z. */
  floorCenterZ: -5.2,
};

function resolveReducedMotion(opts: MenuBackdropOptions): boolean {
  if (typeof opts.reducedMotion === 'boolean') return opts.reducedMotion;
  if (opts.matchMedia) return Boolean(opts.matchMedia.matches);
  if (typeof matchMedia === 'function') {
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

interface SwayPivot {
  pivot: THREE.Group;
  phase: number;
}

interface MistPlane {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseOpacity: number;
  baseY: number;
  phase: number;
}

interface FloatingGlow {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseY: number;
  baseOpacity: number;
  phase: number;
}

/**
 * Build the low-poly horror corridor fragment used behind the fixed main-menu
 * camera. Reuses shared library materials wherever possible; any bespoke cheap
 * material created here is disposed by `dispose()`. No characters, neon, or
 * bright architectural props are introduced.
 */
export function createMenuBackdrop(
  mats: LabMaterialLibrary,
  opts: MenuBackdropOptions,
): MenuBackdropHandle {
  const reducedMotion = resolveReducedMotion(opts);
  const params: MenuMotionParams = resolveMenuMotionParams({
    reducedMotion,
    quality: opts.quality,
  });

  const sharedMaterials = new Set(mats.materials);
  const group = new THREE.Group();
  group.name = 'MenuBackdrop';

  const room = new THREE.Group();
  room.name = 'BackdropRoom';
  const fixtures = new THREE.Group();
  fixtures.name = 'BackdropFixtures';
  const lights = new THREE.Group();
  lights.name = 'BackdropLights';
  group.add(room, fixtures, lights);

  const { width: W, height: H, depth: D, floorCenterZ: CZ } = ROOM;

  // --- Shell: floor, side walls, far wall, ceiling -------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mats.epoxyFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, CZ);
  room.add(floor);

  const wallGeoL = new THREE.BoxGeometry(0.15, H, D);
  const wallLeft = new THREE.Mesh(wallGeoL, mats.concreteBlue);
  wallLeft.position.set(-W / 2, H / 2, CZ);
  room.add(wallLeft);
  const wallRight = new THREE.Mesh(wallGeoL, mats.concreteBlue);
  wallRight.position.set(W / 2, H / 2, CZ);
  room.add(wallRight);

  const farWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.15), mats.concreteBlue);
  farWall.position.set(0, H / 2, CZ - D / 2);
  room.add(farWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mats.concreteBlue);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, CZ);
  room.add(ceiling);

  // --- Far-wall dark doorway silhouette (no character shape) ----------------
  const doorVoidMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
  const doorVoid = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.1), doorVoidMat);
  doorVoid.position.set(0.3, 1.05, CZ - D / 2 + 0.09);
  room.add(doorVoid);

  const frameMat = mats.darkMetal;
  const postGeo = new THREE.BoxGeometry(0.12, 2.2, 0.1);
  const postL = new THREE.Mesh(postGeo, frameMat);
  postL.position.set(0.3 - 0.58, 1.1, CZ - D / 2 + 0.1);
  room.add(postL);
  const postR = new THREE.Mesh(postGeo, frameMat);
  postR.position.set(0.3 + 0.58, 1.1, CZ - D / 2 + 0.1);
  room.add(postR);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 0.1), frameMat);
  lintel.position.set(0.3, 2.16, CZ - D / 2 + 0.1);
  room.add(lintel);

  // --- Ceiling tubes: one flickering/breathing, one steady low --------------
  const flickerTubeMat = new THREE.MeshStandardMaterial({
    color: 0x1a0d0d,
    emissive: MAIN_LIGHT_COLOR,
    emissiveIntensity: params.flickerBase,
    roughness: 0.6,
    metalness: 0.2,
  });
  const stableTubeMat = new THREE.MeshStandardMaterial({
    color: 0x0d1412,
    emissive: FILL_LIGHT_COLOR,
    emissiveIntensity: params.stableBase,
    roughness: 0.6,
    metalness: 0.2,
  });

  const flickerTube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.18), flickerTubeMat);
  flickerTube.position.set(-0.6, H - 0.06, -2.5);
  fixtures.add(flickerTube);

  const stableTube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.18), stableTubeMat);
  stableTube.position.set(0.8, H - 0.06, -6.4);
  fixtures.add(stableTube);

  // --- Backdrop practical lights (ambient stays engine-side) ---------------
  const mainLight = new THREE.PointLight(MAIN_LIGHT_COLOR, 6.0, 9.0, 2.0);
  mainLight.position.set(-0.6, 2.55, -2.5);
  lights.add(mainLight);
  const fillLight = new THREE.PointLight(FILL_LIGHT_COLOR, 3.0, 8.0, 2.0);
  fillLight.position.set(1.0, 2.35, -6.0);
  lights.add(fillLight);

  // --- Hanging pivots: bare bulb, cloth strip, loose cable bundle ----------
  const pivots: SwayPivot[] = [];

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0x2a1a10,
    emissive: 0xffb27a,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });

  const pivotBulb = new THREE.Group();
  pivotBulb.name = 'PivotBulb';
  pivotBulb.position.set(-1.2, H - 0.04, -1.6);
  const bulbCable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), frameMat);
  bulbCable.position.y = -0.25;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), bulbMat);
  bulb.position.y = -0.55;
  pivotBulb.add(bulbCable, bulb);
  fixtures.add(pivotBulb);
  pivots.push({ pivot: pivotBulb, phase: 0.4 });

  const pivotCloth = new THREE.Group();
  pivotCloth.name = 'PivotCloth';
  pivotCloth.position.set(1.1, H - 0.04, -4.6);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), frameMat);
  chain.position.y = -0.3;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.75, 0.025), mats.fabricPale);
  strip.position.y = -0.85;
  pivotCloth.add(chain, strip);
  fixtures.add(pivotCloth);
  pivots.push({ pivot: pivotCloth, phase: 2.1 });

  const pivotCable = new THREE.Group();
  pivotCable.name = 'PivotCable';
  pivotCable.position.set(0.2, H - 0.04, -7.4);
  const cableBundle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.016, 0.55, 6),
    frameMat,
  );
  cableBundle.position.y = -0.28;
  pivotCable.add(cableBundle);
  fixtures.add(pivotCable);
  pivots.push({ pivot: pivotCable, phase: 3.4 });

  // --- Dust motes (count follows quality tier) -----------------------------
  const dustCount = params.dustCount;
  const dustPositions = new Float32Array(dustCount * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = -2.0 + rand() * 4.0;
    dustPositions[i * 3 + 1] = 0.25 + rand() * 2.45;
    dustPositions[i * 3 + 2] = CZ - D / 2 + 0.4 + rand() * (D - 0.8);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: mats.dustMoteTex,
    color: 0xe8e2d4,
    size: 0.06,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.name = 'BackdropDust';
  fixtures.add(dust);

  // --- Thin mist planes ----------------------------------------------------
  const mists: MistPlane[] = [];
  const mistDefs: Array<{ w: number; h: number; x: number; y: number; z: number; phase: number }> = [
    { w: 3.4, h: 1.7, x: -0.3, y: 0.95, z: -3.6, phase: 0.0 },
    { w: 3.0, h: 1.5, x: 0.4, y: 0.9, z: -7.2, phase: 1.9 },
  ];
  for (const def of mistDefs) {
    const mistMat = new THREE.MeshBasicMaterial({
      map: mats.mistPuffTex,
      color: 0x9aa8a0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(def.w, def.h), mistMat);
    mist.position.set(def.x, def.y, def.z);
    fixtures.add(mist);
    mists.push({ mesh: mist, mat: mistMat, baseOpacity: 0.16, baseY: def.y, phase: def.phase });
  }

  // --- Distant faint dark-red / dark-green glows ---------------------------
  const glows: FloatingGlow[] = [];
  const glowDefs: Array<{ w: number; h: number; x: number; y: number; z: number; color: number; opacity: number; phase: number }> = [
    { w: 0.5, h: 0.9, x: -1.9, y: 1.4, z: CZ - D / 2 + 0.3, color: 0x5a1410, opacity: 0.55, phase: 0.7 },
    { w: 0.4, h: 0.7, x: 1.9, y: 1.2, z: CZ - D / 2 + 0.3, color: 0x14352a, opacity: 0.5, phase: 2.6 },
  ];
  for (const def of glowDefs) {
    const glowMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: def.opacity,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(def.w, def.h), glowMat);
    glow.position.set(def.x, def.y, def.z);
    fixtures.add(glow);
    glows.push({ mesh: glow, mat: glowMat, baseY: def.y, baseOpacity: def.opacity, phase: def.phase });
  }

  function tick(elapsedSec: number, _deltaSec: number): void {
    const t = Number.isFinite(elapsedSec) && elapsedSec >= 0 ? elapsedSec : 0;
    // Tube brightnesses (flicker breathes/jitters; steady holds low).
    flickerTubeMat.emissiveIntensity = computeTubeIntensity(elapsedSec, params, 0.4, false);
    stableTubeMat.emissiveIntensity = computeTubeIntensity(elapsedSec, params, 1.7, true);

    // Hanging pivots sway around their ceiling anchor.
    for (const entry of pivots) {
      entry.pivot.rotation.z = computeSwayAngle(elapsedSec, params, entry.phase);
      entry.pivot.rotation.x = computeSwayAngle(elapsedSec, params, entry.phase + 1.1);
    }

    // Mist opacity breathing + slow vertical drift.
    for (const mist of mists) {
      const phase = Number.isFinite(mist.phase) ? mist.phase : 0;
      const breath = 1 + params.mistBreathAmplitude * Math.sin(t * 0.5 + phase);
      mist.mat.opacity = clamp01(mist.baseOpacity * breath);
      mist.mesh.position.y = mist.baseY + 0.05 * Math.sin(t * 0.33 + phase);
    }

    // Distant glows float gently with a faint opacity pulse.
    for (const glow of glows) {
      const gPhase = Number.isFinite(glow.phase) ? glow.phase : 0;
      glow.mat.opacity = clamp01(glow.baseOpacity * (1 + 0.18 * Math.sin(t * 0.6 + gPhase)));
      glow.mesh.position.y = glow.baseY + 0.08 * Math.sin(t * 0.4 + gPhase);
    }

    // Dust haze breathes very subtly.
    dustMat.opacity = clamp01(0.42 * (1 + params.mistBreathAmplitude * 0.3 * Math.sin(t * 0.4)));
  }

  function dispose(): void {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        const material = obj.material as THREE.Material | THREE.Material[];
        const list = Array.isArray(material) ? material : [material];
        for (const mat of list) {
          if (mat && !sharedMaterials.has(mat)) mat.dispose();
        }
      }
    });
    // Drop references so disposed GPU objects are not retained.
    group.clear();
  }

  return { group, tick, dispose };
}
