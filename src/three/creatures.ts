import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import type { QualityPreset } from './qualityConfig';
import { addContactShadow } from './props';
import {
  computeBreath,
  computeSway,
  resolveCreatureMotion,
  resolveReducedMotionFlag,
  type CreatureMotionParams,
} from './creatureParams';
import {
  CREATURE_MATERIAL_KEYS,
  clampHeadRadius,
  type CreatureKind,
} from './creatureShape';

/**
 * The four procedural low-poly zone aberrations. All bodies are assembled from
 * plain Three.js primitives (boxes / cylinders / spheres / cones / planes);
 * no GLB or external model is loaded, and no GLTFLoader is introduced here.
 * Idle animation only: breathing, slow head / appendage sway, weight drift.
 * No chase / attack / hurt / pickup behaviour in this round.
 */
export type { CreatureKind } from './creatureShape';

export interface CreatureOptions {
  /** Reduced-motion flag; when omitted the module reads matchMedia. */
  reducedMotion?: boolean;
  quality?: QualityPreset;
  /** Injectable matchMedia result for headless tests. */
  matchMedia?: { matches: boolean } | null;
}

export interface CreatureHandle {
  group: THREE.Group;
  tick(elapsedSec: number, deltaSec: number): void;
  dispose(): void;
}

const DEFAULT_QUALITY: QualityPreset = 'high';

function resolveReducedMotion(opts: CreatureOptions): boolean {
  const flag = resolveReducedMotionFlag(opts.reducedMotion, opts.matchMedia);
  if (flag) return true;
  if (typeof opts.reducedMotion === 'boolean' || opts.matchMedia) return false;
  if (typeof matchMedia === 'function') {
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

interface MistEntry {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseOpacity: number;
  baseY: number;
  phase: number;
}

interface CreatureRig {
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  headMat: THREE.Material;
  appendages: THREE.Group[];
  mists: MistEntry[];
}

interface KindMats {
  torso: THREE.Material;
  limb: THREE.Material;
  head: THREE.Material;
}

/** Reuse shared library material keys; only bespoke glow / recess / sac materials are built below. */
function kindMats(kind: CreatureKind, mats: LabMaterialLibrary): KindMats {
  const keys = CREATURE_MATERIAL_KEYS[kind];
  return {
    torso: mats[keys.torso],
    limb: mats[keys.limb],
    head: mats[keys.head],
  };
}

function mesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  name?: string,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  if (name) m.name = name;
  parent.add(m);
  return m;
}

interface ArmOptions {
  shoulderY: number;
  shoulderX: number;
  length: number;
  segmentCount: number;
  clawCount: number;
  armName: string;
  tiltZ?: number;
}

/** Segmented low-poly arm hanging from a shoulder pivot, with joint nodes and small cone claws. */
function buildArm(
  parent: THREE.Group,
  side: -1 | 1,
  mats: KindMats,
  opts: ArmOptions,
): THREE.Group {
  const arm = new THREE.Group();
  arm.name = opts.armName;
  arm.position.set(opts.shoulderX, opts.shoulderY, 0);
  parent.add(arm);

  const segLen = opts.length / opts.segmentCount;
  for (let i = 0; i < opts.segmentCount; i++) {
    const seg = mesh(arm, new THREE.CylinderGeometry(0.045, 0.038, segLen, 6), mats.limb);
    seg.position.y = -segLen / 2 - i * segLen;
    seg.rotation.z = side * (opts.tiltZ ?? 0.16);
  }

  // Layered joint nodes: shoulder socket, elbow knuckle and wrist pad.
  mesh(arm, new THREE.SphereGeometry(0.05, 6, 5), mats.limb);
  const elbow = mesh(arm, new THREE.SphereGeometry(0.038, 6, 5), mats.limb);
  elbow.position.y = -segLen * Math.max(1, opts.segmentCount - 1);
  const wrist = mesh(arm, new THREE.SphereGeometry(0.03, 6, 5), mats.limb);
  wrist.position.y = -opts.length;

  const handY = -opts.length;
  for (let c = 0; c < opts.clawCount; c++) {
    const claw = mesh(arm, new THREE.ConeGeometry(0.018, 0.12, 4), mats.limb);
    const spread = (c - (opts.clawCount - 1) / 2) * 0.035;
    claw.position.set(side * 0.02 + spread, handY - 0.05, 0.02);
    claw.rotation.x = Math.PI;
  }
  return arm;
}

/** Muwen (ear): emaciated, hunched forward, overlong arms, thin bent legs, jagged ears. */
function buildMuwen(parent: THREE.Group, mats: KindMats, params: CreatureMotionParams): CreatureRig {
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CreatureBody';
  parent.add(bodyPivot);

  // Thin legs with knees bent back (reverse-jointed silhouette).
  for (const side of [-1, 1] as const) {
    const upper = mesh(bodyPivot, new THREE.CylinderGeometry(0.05, 0.045, 0.38, 6), mats.limb);
    upper.position.set(side * 0.13, 0.53, 0);
    upper.rotation.z = side * 0.12;
    const lower = mesh(bodyPivot, new THREE.CylinderGeometry(0.04, 0.032, 0.36, 6), mats.limb);
    lower.position.set(side * 0.15, 0.19, 0.02);
    lower.rotation.z = -side * 0.18;
    const foot = mesh(bodyPivot, new THREE.ConeGeometry(0.05, 0.16, 4), mats.limb);
    foot.position.set(side * 0.15, 0.045, 0.05);
    foot.rotation.x = Math.PI / 2;
  }

  // Narrow pelvis and hunched, forward-leaning ribcage.
  const pelvis = mesh(bodyPivot, new THREE.CylinderGeometry(0.13, 0.15, 0.16, 6), mats.torso);
  pelvis.position.y = 0.72;
  const torso = mesh(bodyPivot, new THREE.CylinderGeometry(0.14, 0.18, 0.56, 6), mats.torso);
  torso.position.y = 1.02;
  torso.rotation.x = 0.24;

  // Exposed rib ridges across the chest.
  for (let i = 0; i < 4; i++) {
    const rib = mesh(bodyPivot, new THREE.BoxGeometry(0.3, 0.035, 0.06), mats.limb, 'CreatureRib');
    rib.position.set(0, 1.1 - i * 0.085, 0.12);
    rib.rotation.x = 0.24;
  }

  // Slim back ridge along the hunched spine, kept inside the rest silhouette.
  for (let i = 0; i < 3; i++) {
    const t = i / 2;
    const spine = mesh(bodyPivot, new THREE.ConeGeometry(0.03, 0.12, 4), mats.limb, 'CreatureSpine');
    spine.position.set(0, 1.16 - t * 0.1, -0.16 - t * 0.02);
    spine.rotation.x = -0.3 + t * 0.25;
  }

  // Thin crooked neck.
  const neck = mesh(bodyPivot, new THREE.CylinderGeometry(0.04, 0.05, 0.18, 6), mats.limb);
  neck.position.y = 1.36;
  neck.rotation.z = 0.12;
  neck.rotation.x = 0.1;

  const headPivot = new THREE.Group();
  headPivot.name = 'CreatureHead';
  headPivot.position.y = 1.5;
  bodyPivot.add(headPivot);
  const head = mesh(headPivot, new THREE.SphereGeometry(clampHeadRadius('muwen', 0.16), 8, 6), mats.head);
  head.scale.set(0.85, 1.15, 0.92);

  // Layered brow ridge and recessed jaw nested inside the head silhouette.
  const brow = mesh(headPivot, new THREE.BoxGeometry(0.16, 0.035, 0.05), mats.limb, 'CreatureBrow');
  brow.position.set(0, 0.04, 0.1);
  const jaw = mesh(headPivot, new THREE.SphereGeometry(0.07, 6, 5), mats.head, 'CreatureLowerJaw');
  jaw.scale.set(1.0, 0.7, 0.9);
  jaw.position.set(0, -0.09, 0.04);

  // Jagged multi-pointed ear shells: a fan of three angular cones per side.
  const appendages: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'CreatureEarL' : 'CreatureEarR';
    ear.position.set(side * 0.12, 0.06, 0);
    ear.rotation.z = -side * 0.5;
    headPivot.add(ear);
    const tips: Array<[number, number, number, number]> = [
      [0.3, 0.045, 0.16, 0],
      [0.2, 0.032, 0.1, -0.25],
      [0.16, 0.028, 0.08, 0.28],
    ];
    tips.forEach(([len, r, y, zr], idx) => {
      const cone = mesh(ear, new THREE.ConeGeometry(r, len, 4), mats.head);
      cone.position.set(0, y, idx * 0.02);
      cone.rotation.z = zr;
    });
    ear.userData.phase = side < 0 ? 0.6 : 2.2;
    appendages.push(ear);
  }

  // Overlong arms hanging past the knees, thin clawed fingers.
  buildArm(bodyPivot, -1, mats, {
    shoulderY: 1.18,
    shoulderX: -0.19,
    length: 0.78,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmL',
    tiltZ: 0.14,
  });
  buildArm(bodyPivot, 1, mats, {
    shoulderY: 1.18,
    shoulderX: 0.19,
    length: 0.78,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmR',
    tiltZ: 0.14,
  });

  return { bodyPivot, headPivot, headMat: mats.head, appendages, mists: [] };
}

/** Gongzhan (eye): asymmetric shoulders, twisted neck, side stalk with swollen glowing eye, hollow cheek. */
function buildGongzhan(parent: THREE.Group, mats: KindMats, params: CreatureMotionParams): CreatureRig {
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CreatureBody';
  parent.add(bodyPivot);

  // Slightly uneven long legs, odd joint angles.
  for (const side of [-1, 1] as const) {
    const leg = mesh(bodyPivot, new THREE.CylinderGeometry(0.05, 0.045, 0.74, 6), mats.limb);
    leg.position.set(side * 0.13, 0.37, side * 0.02);
    leg.rotation.z = side * 0.08;
    const foot = mesh(bodyPivot, new THREE.ConeGeometry(0.05, 0.16, 4), mats.limb);
    foot.position.set(side * 0.13, 0.045, 0.04);
    foot.rotation.x = Math.PI / 2;
  }

  // Slender trunk; shoulder line sits one high one low.
  const torso = mesh(bodyPivot, new THREE.CylinderGeometry(0.15, 0.17, 0.62, 6), mats.torso);
  torso.position.y = 1.0;
  torso.rotation.x = 0.05;

  // Twisted, tilted neck.
  const neck = mesh(bodyPivot, new THREE.CylinderGeometry(0.05, 0.055, 0.15, 6), mats.limb);
  neck.position.y = 1.36;
  neck.rotation.z = 0.18;

  const headPivot = new THREE.Group();
  headPivot.name = 'CreatureHead';
  headPivot.position.y = 1.5;
  bodyPivot.add(headPivot);
  const head = mesh(headPivot, new THREE.SphereGeometry(clampHeadRadius('gongzhan', 0.16), 8, 6), mats.head);
  head.scale.set(0.95, 1.1, 0.9);

  // Asymmetric cheek volume and brow ledge layered under the stalk.
  const cheek = mesh(headPivot, new THREE.SphereGeometry(0.07, 6, 5), mats.head, 'CreatureCheek');
  cheek.scale.set(0.9, 0.8, 1.0);
  cheek.position.set(-0.05, -0.04, -0.04);
  const brow = mesh(headPivot, new THREE.BoxGeometry(0.14, 0.03, 0.05), mats.limb, 'CreatureBrow');
  brow.position.set(0.03, 0.06, 0.08);

  // Thin neck collar ring nested under the head silhouette.
  const collar = mesh(headPivot, new THREE.CylinderGeometry(0.055, 0.06, 0.05, 8), mats.limb, 'CreatureCollar');
  collar.position.y = -0.08;

  // Eye stalk grows from the crown side and angles up toward the swollen cold-glowing eye.
  const STALK_ELEVATION = 0.5;
  const stalk = new THREE.Group();
  stalk.name = 'CreatureEyeStalk';
  stalk.position.set(0.06, 0.08, 0.03);
  headPivot.add(stalk);
  const stalkLen = 0.26;
  const stalkMesh = mesh(stalk, new THREE.CylinderGeometry(0.02, 0.024, stalkLen, 6), mats.head);
  stalkMesh.rotation.z = Math.PI / 2 - STALK_ELEVATION;
  stalkMesh.position.set(
    0.13 * Math.cos(STALK_ELEVATION),
    0.13 * Math.sin(STALK_ELEVATION),
    0,
  );

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1c2a33,
    emissive: 0x9fd8ff,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    metalness: 0.1,
  });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), eyeMat);
  eye.name = 'CreatureEye';
  eye.position.set(
    stalkLen * Math.cos(STALK_ELEVATION),
    stalkLen * Math.sin(STALK_ELEVATION),
    0,
  );
  stalk.add(eye);

  // Opposite cheek: a deep recessed hollow socket.
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x050607 });
  const socket = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), socketMat);
  socket.name = 'CreatureSocket';
  socket.position.set(-0.09, 0, 0.09);
  headPivot.add(socket);

  // Arms of unequal length, clawed fingertips, crooked elbows.
  buildArm(bodyPivot, -1, mats, {
    shoulderY: 1.16,
    shoulderX: -0.19,
    length: 0.66,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmL',
    tiltZ: 0.2,
  });
  buildArm(bodyPivot, 1, mats, {
    shoulderY: 1.06,
    shoulderX: 0.19,
    length: 0.5,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmR',
    tiltZ: 0.12,
  });

  return { bodyPivot, headPivot, headMat: mats.head, appendages: [stalk], mists: [] };
}

/** Qixun (nose): low four-limbed crouch, protruding snout with breathing holes, translucent chest sac, back bumps, mist. */
function buildQixun(
  parent: THREE.Group,
  mats: KindMats,
  lib: LabMaterialLibrary,
  params: CreatureMotionParams,
): CreatureRig {
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CreatureBody';
  parent.add(bodyPivot);

  // Crouched rounded trunk, leaning forward.
  const torso = mesh(bodyPivot, new THREE.SphereGeometry(0.3, 8, 6), mats.torso);
  torso.scale.set(0.95, 0.85, 1.2);
  torso.position.y = 1.03;
  torso.rotation.x = 0.18;

  // Translucent chest / throat air sac.
  const sacMat = new THREE.MeshPhysicalMaterial({
    color: 0x86a892,
    transparent: true,
    opacity: 0.34,
    roughness: 0.35,
    metalness: 0.0,
    depthWrite: false,
  });
  const sac = mesh(bodyPivot, new THREE.SphereGeometry(0.22, 8, 6), sacMat, 'CreatureSac');
  sac.scale.set(1.0, 1.2, 0.9);
  sac.position.set(0, 1.12, 0.14);

  // Forelimbs planted forward, claws hooking the ground.
  for (const side of [-1, 1] as const) {
    const fore = mesh(bodyPivot, new THREE.CylinderGeometry(0.06, 0.05, 0.5, 6), mats.limb);
    fore.position.set(side * 0.18, 0.55, 0.2);
    fore.rotation.x = 0.7;
    fore.rotation.z = side * 0.12;
    const elbow = mesh(bodyPivot, new THREE.SphereGeometry(0.05, 6, 5), mats.limb, 'CreatureElbow');
    elbow.position.set(side * 0.18, 0.5, 0.12);
    const palm = mesh(bodyPivot, new THREE.BoxGeometry(0.16, 0.06, 0.18), mats.limb);
    palm.position.set(side * 0.2, 0.06, 0.36);
    for (let c = 0; c < 3; c++) {
      const claw = mesh(bodyPivot, new THREE.ConeGeometry(0.02, 0.12, 4), mats.limb);
      claw.position.set(side * 0.2 + (c - 1) * 0.05, 0.05, 0.46);
      claw.rotation.x = Math.PI / 2;
    }
    // Bent hind leg tucked under the rump.
    const hind = mesh(bodyPivot, new THREE.CylinderGeometry(0.07, 0.055, 0.44, 6), mats.limb);
    hind.position.set(side * 0.2, 0.34, -0.18);
    hind.rotation.x = -0.4;
    const hindFoot = mesh(bodyPivot, new THREE.BoxGeometry(0.16, 0.07, 0.2), mats.limb);
    hindFoot.position.set(side * 0.2, 0.04, -0.26);
  }

  const headPivot = new THREE.Group();
  headPivot.name = 'CreatureHead';
  headPivot.position.y = 1.35;
  bodyPivot.add(headPivot);
  const head = mesh(headPivot, new THREE.SphereGeometry(clampHeadRadius('qixun', 0.18), 8, 6), mats.head);
  head.scale.set(1, 0.95, 1.1);

  // Paired cheek bulges and a brow ridge above the snout.
  for (const side of [-1, 1] as const) {
    const cheek = mesh(headPivot, new THREE.SphereGeometry(0.06, 6, 5), mats.head, 'CreatureCheek');
    cheek.position.set(side * 0.07, -0.03, 0.05);
  }
  const brow = mesh(headPivot, new THREE.BoxGeometry(0.16, 0.03, 0.06), mats.limb, 'CreatureBrow');
  brow.position.set(0, 0.06, 0.08);

  // Protruding nasal snout with two breathing holes.
  const nose = new THREE.Group();
  nose.name = 'CreatureNose';
  nose.position.set(0, -0.02, 0.12);
  headPivot.add(nose);
  const snout = mesh(nose, new THREE.ConeGeometry(0.07, 0.22, 6), mats.head);
  snout.rotation.x = Math.PI / 2;
  snout.position.z = 0.1;
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x06100a });
  for (const side of [-1, 1] as const) {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 5), holeMat);
    hole.position.set(side * 0.035, -0.03, 0.18);
    hole.rotation.x = Math.PI / 2;
    nose.add(hole);
  }

  // Segmented bumps along the spine.
  for (let i = 0; i < 5; i++) {
    const bump = mesh(bodyPivot, new THREE.ConeGeometry(0.05, 0.18, 4), mats.limb, 'CreatureSpine');
    const t = i / 4;
    bump.position.set(0, 1.27 - t * 0.06, -0.28 + t * 0.5);
    bump.rotation.x = -0.15 + t * 0.3;
  }

  // Thin mist planes circling the body; count follows the tier budget.
  const mists: MistEntry[] = [];
  const mistGroup = new THREE.Group();
  mistGroup.name = 'CreatureMist';
  const mistCount = params.limbSegments + 1;
  for (let i = 0; i < mistCount; i++) {
    const angle = (i / mistCount) * Math.PI * 2;
    const mistMat = new THREE.MeshBasicMaterial({
      map: lib.mistPuffTex,
      color: 0x9db8a8,
      transparent: true,
      opacity: params.mistOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), mistMat);
    mist.position.set(Math.cos(angle) * 0.32, 0.7 + (i % 2) * 0.18, Math.sin(angle) * 0.32);
    mist.rotation.y = -angle;
    mistGroup.add(mist);
    mists.push({
      mesh: mist,
      mat: mistMat,
      baseOpacity: params.mistOpacity,
      baseY: mist.position.y,
      phase: i * 1.3,
    });
  }
  bodyPivot.add(mistGroup);

  return { bodyPivot, headPivot, headMat: mats.head, appendages: [nose], mists };
}

/** Luoyu (mouth): barrel-thick trunk, wide low shoulders, wide slit mouth with uneven teeth, loose jaw, back spikes. */
function buildLuoyu(parent: THREE.Group, mats: KindMats, params: CreatureMotionParams): CreatureRig {
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CreatureBody';
  parent.add(bodyPivot);

  // Thick short planted legs.
  for (const side of [-1, 1] as const) {
    const leg = mesh(bodyPivot, new THREE.CylinderGeometry(0.11, 0.1, 0.5, 6), mats.limb);
    leg.position.set(side * 0.18, 0.25, 0);
    const foot = mesh(bodyPivot, new THREE.BoxGeometry(0.18, 0.08, 0.24), mats.limb);
    foot.position.set(side * 0.18, 0.04, 0.04);
  }

  // Barrel torso, wide shoulders, low stance.
  const torso = mesh(bodyPivot, new THREE.CylinderGeometry(0.27, 0.3, 0.62, 6), mats.torso);
  torso.position.y = 0.9;
  torso.rotation.x = 0.04;

  const headPivot = new THREE.Group();
  headPivot.name = 'CreatureHead';
  headPivot.position.y = 1.34;
  bodyPivot.add(headPivot);
  const head = mesh(headPivot, new THREE.SphereGeometry(clampHeadRadius('luoyu', 0.19), 8, 6), mats.head);
  head.scale.set(1.1, 0.95, 1);

  // Wide cheek volumes layered beside the mouth slit.
  for (const side of [-1, 1] as const) {
    const cheek = mesh(headPivot, new THREE.SphereGeometry(0.08, 6, 5), mats.head, 'CreatureCheek');
    cheek.position.set(side * 0.12, -0.02, 0.04);
  }
  const brow = mesh(headPivot, new THREE.BoxGeometry(0.3, 0.04, 0.06), mats.limb, 'CreatureBrow');
  brow.position.set(0, 0.08, 0.08);

  // Thick neck collar ring bridging the barrel torso and the head.
  const collar = mesh(headPivot, new THREE.CylinderGeometry(0.12, 0.13, 0.06, 8), mats.torso, 'CreatureCollar');
  collar.position.y = -0.1;

  // Wide mouth slit reaching both cheekbones.
  const slitMat = new THREE.MeshBasicMaterial({ color: 0x050304 });
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.05), slitMat);
  slit.name = 'CreatureMouth';
  slit.position.set(0, -0.03, 0.15);
  headPivot.add(slit);

  // Dark-red inner lining just behind the slit.
  const innerMat = new THREE.MeshBasicMaterial({ color: 0x5a1410 });
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.02), innerMat);
  inner.name = 'CreatureMouthInner';
  inner.position.set(0, -0.03, 0.13);
  headPivot.add(inner);

  // Uneven triangular teeth along the slit.
  const teethGroup = new THREE.Group();
  teethGroup.name = 'CreatureTeeth';
  headPivot.add(teethGroup);
  const toothCount = 6;
  for (let i = 0; i < toothCount; i++) {
    const x = (i - (toothCount - 1) / 2) * 0.06;
    const upper = mesh(teethGroup, new THREE.ConeGeometry(0.018, 0.07, 4), mats.torso);
    upper.position.set(x, 0.0, 0.16);
    upper.rotation.x = Math.PI;
    const lower = mesh(teethGroup, new THREE.ConeGeometry(0.016, 0.06, 4), mats.torso);
    lower.position.set(x + 0.02, -0.07, 0.16);
  }

  // Loose lower jaw hanging below the slit.
  const jaw = mesh(headPivot, new THREE.BoxGeometry(0.3, 0.09, 0.16), mats.head, 'CreatureJaw');
  jaw.position.set(0, -0.13, 0.1);

  // Thick short arms with bent claws.
  buildArm(bodyPivot, -1, mats, {
    shoulderY: 1.02,
    shoulderX: -0.3,
    length: 0.42,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmL',
    tiltZ: 0.22,
  });
  buildArm(bodyPivot, 1, mats, {
    shoulderY: 1.02,
    shoulderX: 0.3,
    length: 0.42,
    segmentCount: params.limbSegments,
    clawCount: 3,
    armName: 'CreatureArmR',
    tiltZ: -0.22,
  });

  // Spiky ridges across the shoulders and back.
  for (let i = 0; i < 5; i++) {
    const ridge = mesh(bodyPivot, new THREE.ConeGeometry(0.05, 0.2, 4), mats.limb, 'CreatureSpine');
    const t = i / 4;
    ridge.position.set(0, 1.28 - t * 0.08, -0.24 + t * 0.44);
    ridge.rotation.x = -0.1 + t * 0.25;
  }

  return { bodyPivot, headPivot, headMat: mats.head, appendages: [], mists: [] };
}

/**
 * Create one procedural creature. The returned `tick` drives the idle motion
 * every frame; `dispose` releases every self-built geometry and bespoke
 * material, while shared library materials and textures are kept alive.
 */
export function createCreature(
  kind: CreatureKind,
  mats: LabMaterialLibrary,
  opts: CreatureOptions = {},
): CreatureHandle {
  const reducedMotion = resolveReducedMotion(opts);
  const quality = opts.quality ?? DEFAULT_QUALITY;
  const params: CreatureMotionParams = resolveCreatureMotion({ reducedMotion, quality, kind });

  const sharedMaterials = new Set<THREE.Material>(Array.isArray(mats.materials) ? mats.materials : []);
  const group = new THREE.Group();
  group.name = `Creature-${kind}`;

  const materials = kindMats(kind, mats);
  let rig: CreatureRig;
  switch (kind) {
    case 'muwen':
      rig = buildMuwen(group, materials, params);
      break;
    case 'gongzhan':
      rig = buildGongzhan(group, materials, params);
      break;
    case 'qixun':
      rig = buildQixun(group, materials, mats, params);
      break;
    case 'luoyu':
      rig = buildLuoyu(group, materials, params);
      break;
  }

  // Grounded soft contact shadow; does not block the walking path.
  const shadowW = kind === 'qixun' ? 0.8 : kind === 'luoyu' ? 0.75 : 0.55;
  const shadowD = kind === 'qixun' ? 0.7 : kind === 'luoyu' ? 0.6 : 0.5;
  addContactShadow(group, mats, shadowW, shadowD, 0.4);

  function tick(elapsedSec: number, _deltaSec: number): void {
    // Body breathing heave (meters) + a faint torso vertical stretch.
    const breath = computeBreath(elapsedSec, params);
    rig.bodyPivot.position.y = breath;
    rig.bodyPivot.scale.set(1, 1 + breath * 0.6, 1);

    // Head micro-sway; appendages inherit the head pivot and drift a little.
    rig.headPivot.rotation.z = computeSway(elapsedSec, params, 0.3);
    rig.headPivot.rotation.x = computeSway(elapsedSec, params, 1.4);
    for (const appendage of rig.appendages) {
      appendage.rotation.z = computeSway(elapsedSec, params, Number(appendage.userData.phase ?? 0));
    }

    // Mist breathes very subtly; reduced motion leaves it invisible / still.
    const safeElapsed = Number.isFinite(elapsedSec) && elapsedSec >= 0 ? elapsedSec : 0;
    for (const mist of rig.mists) {
      const mistPhase = Number.isFinite(mist.phase) ? mist.phase : 0;
      const pulse = 1 + 0.35 * Math.sin(safeElapsed * 0.5 + mistPhase);
      mist.mat.opacity = mist.baseOpacity * pulse;
      mist.mesh.position.y = mist.baseY + 0.04 * Math.sin(safeElapsed * 0.3 + mistPhase);
    }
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
