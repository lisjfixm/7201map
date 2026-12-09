import * as THREE from 'three';
import {
  ZONE_MAP,
  computeScaledCameras,
  getZoneScaledMetrics,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  createFireExtinguisher,
  createFloatingDust,
  createReagentShelf,
  makeRng,
} from './props';
import {
  getQualityProfile,
  getZoneDetailBudget,
  resolveBulkheadTone,
  resolveParticleCount,
  resolveParticlesEnabled,
  selectDetailTierCount,
  BUILDER_DEFAULT_SOFTWARE_GL,
  type QualityPreset,
} from './qualityConfig';
import { resolveBulkheadPalette } from './zoneLighting';

export interface DetailDressingHandle {
  group: THREE.Group;
  animate: (elapsed: number, delta: number, loopLevel: number) => void;
}

/** 1A. Narrative clutter: toppled archive box + spilled folders + loose curled sheets */
export function createScatteredFileCluster(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  // Open tipped cardboard archive box
  const boxGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.34), mats.cardboardMat);
  body.position.y = 0.14;
  body.castShadow = true;
  body.receiveShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.36), mats.cardboardMat);
  lid.position.set(0.28, 0.04, 0.16);
  lid.rotation.set(0.08, 0.42, 0.22);
  lid.castShadow = true;
  const innerStack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.26), mats.paper);
  innerStack.position.set(0.04, 0.12, 0.08);
  innerStack.rotation.y = 0.12;
  boxGroup.add(body, lid, innerStack);
  boxGroup.rotation.z = rng() > 0.5 ? 0.16 : -0.14;
  boxGroup.position.set(-0.14, 0, -0.08);
  g.add(boxGroup);

  // Stacked manila binders & spilled documents
  const folderColors = [0x9e8c66, 0x6f7f73, 0x8a6d5c, 0xb8ab88];
  for (let i = 0; i < 4; i++) {
    const fMat = new THREE.MeshStandardMaterial({
      color: folderColors[i % folderColors.length],
      roughness: 0.88,
      metalness: 0.02,
    });
    const folder = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.33), fMat);
    folder.position.set(
      0.16 + (rng() - 0.5) * 0.46,
      0.015 + i * 0.012,
      0.12 + (rng() - 0.5) * 0.44,
    );
    folder.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
    folder.castShadow = true;
    folder.receiveShadow = true;
    g.add(folder);
  }

  // Loose pages fanning out
  for (let i = 0; i < 6; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.29), mats.paper);
    const angle = (i / 6) * Math.PI * 2 + rng() * 0.4;
    const dist = 0.22 + rng() * 0.34;
    sheet.position.set(Math.cos(angle) * dist, 0.01 + (i % 3) * 0.003, Math.sin(angle) * dist);
    sheet.rotation.y = rng() * Math.PI;
    g.add(sheet);
  }

  addContactShadow(g, mats, 0.95, 0.85, 0.42);
  return g;
}

/** 1B. Narrative clutter: overturned/tilted industrial desk & toppled chair (compact resting pose on y = 0) */
export function createOverturnedDeskAndChair(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  // Compact tilted metal-and-wood desk resting naturally on its edge
  const desk = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.54), mats.woodWorn);
  top.position.y = 0.68;
  top.castShadow = true;
  top.receiveShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.46), mats.darkMetal);
  apron.position.y = 0.6;
  desk.add(top, apron);

  const legGeo = new THREE.BoxGeometry(0.04, 0.68, 0.04);
  for (const lx of [-0.41, 0.41]) {
    for (const lz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(legGeo, mats.darkMetal);
      leg.position.set(lx, 0.34, lz);
      leg.castShadow = true;
      desk.add(leg);
    }
  }
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.38), mats.rustedMetal);
  drawer.position.set(0.22, 0.56, 0.18);
  drawer.rotation.y = 0.16;
  desk.add(drawer);

  // Resting neatly sideways onto its front edge flush with floor
  desk.position.set(0, 0.24, 0);
  desk.rotation.set(1.12, (rng() - 0.5) * 0.45, rng() > 0.5 ? 0.12 : -0.12);
  g.add(desk);

  // Overturned tubular lab/folding chair nearby
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.036, 0.38), mats.leatherOld);
  seat.position.y = 0.42;
  seat.castShadow = true;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.036), mats.leatherOld);
  backrest.position.set(0, 0.62, -0.18);
  backrest.castShadow = true;
  chair.add(seat, backrest);
  const cLegGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6);
  for (const cx of [-0.16, 0.16]) {
    for (const cz of [-0.16, 0.16]) {
      const cl = new THREE.Mesh(cLegGeo, mats.darkMetal);
      cl.position.set(cx, 0.21, cz);
      chair.add(cl);
    }
  }
  chair.position.set(0.58, 0.19, 0.28);
  chair.rotation.set(1.38, 0.8 + rng() * 0.6, 0.3);
  g.add(chair);

  addContactShadow(g, mats, 1.55, 1.15, 0.48);
  return g;
}

/** 1C. Narrative clutter: 2-tier brushed stainless laboratory utility push-cart */
export function createUtilityPushCart(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  // Two-tier trolley: shelf body blocks the walk path; casters are just geometry.
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.4, 0.24];
  const rng = makeRng(seed);

  // 4 caster wheels + corner tubular uprights
  const wheelGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.028, 10);
  const postGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.84, 8);
  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.24, 0.24]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.cableRubberMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.045, z);
      const post = new THREE.Mesh(postGeo, mats.stainlessCartMat);
      post.position.set(x, 0.48, z);
      post.castShadow = true;
      g.add(wheel, post);
    }
  }

  // Two recessed stainless shelves with perimeter lips
  for (const ty of [0.24, 0.78]) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.032, 0.52), mats.stainlessCartMat);
    tray.position.y = ty;
    tray.castShadow = true;
    tray.receiveShadow = true;
    const lipF = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.045, 0.015), mats.stainlessCartMat);
    lipF.position.set(0, ty + 0.025, 0.255);
    const lipB = lipF.clone();
    lipB.position.z = -0.255;
    g.add(tray, lipF, lipB);
  }

  // Curved push handle on +X end
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), mats.stainlessCartMat);
  handleBar.rotation.x = Math.PI / 2;
  handleBar.position.set(0.44, 0.92, 0);
  g.add(handleBar);

  // Narrative load on trays: specimen tray, amber bottle, archive folder stack
  const metalTray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.22), mats.oldMirror);
  metalTray.position.set(-0.16, 0.815, 0.04);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.19, 10), mats.amberPlastic);
  bottle.position.set(0.18, 0.895, -0.06);
  const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.058, 0.16, 10), mats.glassJar);
  flask.position.set(0.24, 0.88, 0.1);
  const files = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.26), mats.paper);
  files.position.set(-0.08, 0.315, 0.02);
  files.rotation.y = (rng() - 0.5) * 0.3;
  g.add(metalTray, bottle, flask, files);

  addContactShadow(g, mats, 1.05, 0.72, 0.52);
  return g;
}

/**
 * Wall plaster crack: a low-poly irregular dark strip cluster mounted on a wall.
 * Density is gated by detailTier in the composer; no interaction wiring.
 */
export function createWallCrack(_mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x141410,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  let x = 0;
  let y = 0.72 + rng() * 0.28;
  const strips = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < strips; i++) {
    const len = 0.12 + rng() * 0.22;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.006, len, 0.002), mat);
    x += (rng() - 0.5) * 0.08;
    y -= len * 0.55;
    strip.position.set(x, y, 0);
    strip.rotation.z = (rng() - 0.5) * 0.5;
    g.add(strip);
  }
  return g;
}

/**
 * Eye-zone cool-white screen spill: a faint cold radial glow decal mounted on a wall.
 * Decorative only; does not add a shadow-casting light.
 */
export function createCoolScreenSpill(mats: LabMaterialLibrary): THREE.Group {  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    map: mats.puddleSheenTex,
    color: 0xbfe0f5,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), mat);
  g.add(glow);
  return g;
}

/**
 * Mouth-zone dampness: fine condensation droplets clinging to the lower wall band.
 * Droplets are flattened low-poly spheres; no interaction wiring.
 */
export function createCondensationDroplets(mats: LabMaterialLibrary, seed: number, count: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const r = 0.006 + rng() * 0.008;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mats.glassJar);
    drop.scale.z = 0.5;
    drop.position.set((rng() - 0.5) * 1.2, 0.12 + rng() * 0.55, 0);
    g.add(drop);
  }
  return g;
}

/**
 * Corridor wear: irregular peeled-plaster flakes mounted on a wall, exposing a
 * darker underlayer. Cheap thin boxes; no interaction wiring.
 */
export function createPlasterPeel(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const underMat = new THREE.MeshBasicMaterial({
    color: 0x2a2620,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.36), underMat);
  under.position.z = 0.001;
  g.add(under);
  const flakes = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < flakes; i++) {
    const w = 0.12 + rng() * 0.22;
    const h = 0.1 + rng() * 0.2;
    const flake = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.004), mats.concrete);
    flake.position.set((rng() - 0.5) * 0.3, (rng() - 0.5) * 0.28, 0.004 + i * 0.001);
    flake.rotation.z = (rng() - 0.5) * 0.5;
    g.add(flake);
  }
  return g;
}

/**
 * Floor clutter: a dusty folded rag/cloth with two soft ridges, dull grey-beige.
 */
export function createDustCloth(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x8a8272,
    roughness: 0.95,
    metalness: 0.0,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.22), clothMat);
  base.position.y = 0.01;
  base.castShadow = true;
  const ridge1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.06), clothMat);
  ridge1.position.set(0.02, 0.026, -0.05);
  ridge1.rotation.y = 0.18;
  const ridge2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.016, 0.05), clothMat);
  ridge2.position.set(-0.04, 0.024, 0.06);
  ridge2.rotation.y = -0.22;
  g.add(base, ridge1, ridge2);
  g.rotation.y = rng() * Math.PI * 2;
  addContactShadow(g, mats, 0.32, 0.24, 0.3);
  return g;
}

/**
 * Wall-mounted pinned notice board: worn wood frame, pale cork backing and three
 * loose paper slips held by red push pins. Decorative only; non-blocking.
 */
export function createWallNoticeBoard(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.024), mats.woodWorn);
  const cork = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.012), mats.fabricPale);
  cork.position.z = 0.014;
  g.add(frame, cork);

  for (let i = 0; i < 3; i++) {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.006), mats.paper);
    slip.position.set((rng() - 0.5) * 0.26, (rng() - 0.5) * 0.16, 0.022);
    slip.rotation.z = (rng() - 0.5) * 0.25;
    g.add(slip);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mats.redValve);
    pin.position.set(slip.position.x, slip.position.y + 0.05, 0.027);
    g.add(pin);
  }

  return g;
}

/**
 * Eye-zone fixture: a thin cool-white wall light strip with end brackets.
 * Emissive only; does not add a shadow-casting point light.
 */
export function createColdLightStrip(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xdfeef7,
    emissive: 0x9ccae8,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.02), stripMat);
  const bracketL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.03), mats.darkMetal);
  bracketL.position.x = -0.47;
  const bracketR = bracketL.clone();
  bracketR.position.x = 0.47;
  g.add(strip, bracketL, bracketR);
  return g;
}

/**
 * Mouth/nose-zone dampness: a faint vertical wall streak ending in a small drop.
 * Transparent decal strip; no interaction wiring.
 */
export function createDripStreak(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0x241d18,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const len = 0.35 + rng() * 0.3;
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), streakMat);
  streak.position.y = -len / 2;
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mats.glassJar);
  drop.position.y = -len - 0.01;
  g.add(streak, drop);
  return g;
}

/**
 * Ear-zone clutter: a small offset stack of loose documents resting on the floor.
 */
export function createPaperStack(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.32), mats.paper);
    sheet.position.set((rng() - 0.5) * 0.05, 0.005 + i * 0.008, (rng() - 0.5) * 0.05);
    sheet.rotation.y = (rng() - 0.5) * 0.3;
    sheet.castShadow = true;
    g.add(sheet);
  }
  addContactShadow(g, mats, 0.28, 0.36, 0.3);
  return g;
}

/** 2A. Architectural MEP: continuous perimeter baseboards/kickplates along wall bases */
export function createPerimeterBaseboards(
  mats: LabMaterialLibrary,
  w: number,
  d: number,
  doorCutouts?: { wall: 'N' | 'S' | 'E' | 'W'; center: number; width: number }[],
): THREE.Group {
  const g = new THREE.Group();
  const h = 0.11;
  const thick = 0.028;

  const addWallStrip = (
    wall: 'N' | 'S' | 'E' | 'W',
    totalLen: number,
    place: (segCenter: number, segLen: number) => THREE.Mesh,
  ) => {
    const cuts = (doorCutouts ?? [])
      .filter((c) => c.wall === wall)
      .map((c) => [c.center - c.width / 2, c.center + c.width / 2] as [number, number])
      .sort((a, b) => a[0] - b[0]);

    let cursor = -totalLen / 2 + 0.04;
    const end = totalLen / 2 - 0.04;
    for (const [cStart, cEnd] of cuts) {
      if (cStart > cursor + 0.12) {
        const len = Math.min(cStart, end) - cursor;
        g.add(place(cursor + len / 2, len));
      }
      cursor = Math.max(cursor, cEnd);
    }
    if (end > cursor + 0.12) {
      const len = end - cursor;
      g.add(place(cursor + len / 2, len));
    }
  };

  addWallStrip('N', w, (cx, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, thick), mats.baseboardMat);
    m.position.set(cx, h / 2, -d / 2 + thick / 2 + 0.004);
    m.receiveShadow = true;
    return m;
  });
  addWallStrip('S', w, (cx, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, thick), mats.baseboardMat);
    m.position.set(cx, h / 2, d / 2 - thick / 2 - 0.004);
    m.receiveShadow = true;
    return m;
  });
  addWallStrip('W', d, (cz, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(thick, h, len), mats.baseboardMat);
    m.position.set(-w / 2 + thick / 2 + 0.004, h / 2, cz);
    m.receiveShadow = true;
    return m;
  });
  addWallStrip('E', d, (cz, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(thick, h, len), mats.baseboardMat);
    m.position.set(w / 2 - thick / 2 - 0.004, h / 2, cz);
    m.receiveShadow = true;
    return m;
  });

  return g;
}

/** 2B. Architectural MEP: wall-mounted pipe riser + cast-iron valve switches + brass gauge */
export function createWallValveManifold(mats: LabMaterialLibrary, height: number): THREE.Group {
  const g = new THREE.Group();
  const pipeH = Math.min(height - 0.18, 2.55);

  // Dual vertical riser pipes
  for (const px of [-0.14, 0.14]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, pipeH, 10), mats.rustedMetal);
    pipe.position.set(px, pipeH / 2 + 0.06, 0.06);
    pipe.castShadow = true;
    g.add(pipe);
    // Wall clamp brackets
    for (const by of [0.45, 1.35, 2.15]) {
      if (by > pipeH) continue;
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.09), mats.darkMetal);
      clamp.position.set(px, by, 0.04);
      g.add(clamp);
    }
  }

  // Horizontal cross-manifold bridge
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 10), mats.insulationPipe);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 1.32, 0.09);
  g.add(bridge);

  // Two red gate valve wheels with spokes
  for (const [vx, vy] of [
    [-0.14, 1.18],
    [0.14, 1.46],
  ]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), mats.brassMetal);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(vx, vy, 0.11);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 16), mats.redValve);
    wheel.position.set(vx, vy, 0.16);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.012), mats.redValve);
    spoke1.position.set(vx, vy, 0.16);
    const spoke2 = spoke1.clone();
    spoke2.rotation.z = Math.PI / 2;
    g.add(stem, wheel, spoke1, spoke2);
  }

  // Brass pressure gauge dial
  const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 12), mats.brassMetal);
  gaugeBody.rotation.x = Math.PI / 2;
  gaugeBody.position.set(0, 1.48, 0.11);
  const gaugeFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.044, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6d2c4, roughness: 0.4 }),
  );
  gaugeFace.position.set(0, 1.48, 0.13);
  g.add(gaugeBody, gaugeFace);

  return g;
}

/** 2C. Architectural MEP: wall-mounted steel electrical breaker box with conduits & status LED */
export function createElectricalBreakerBox(mats: LabMaterialLibrary, ceilingHeight: number, openCover = false): THREE.Group {
  const g = new THREE.Group();
  const baseY = 1.46;

  // Main enclosure
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.15), mats.darkMetal);
  body.position.set(0, baseY, 0.075);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Recessed breaker panel face
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.52), mats.electricalBoxMat);
  face.position.set(0, baseY, 0.152);
  g.add(face);

  // Hinged cover door (slightly ajar on high/ultra)
  if (openCover) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.22, baseY, 0.15);
    doorPivot.rotation.y = -0.62;
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.022), mats.steelBlast);
    doorLeaf.position.set(0.22, 0, 0.01);
    doorLeaf.castShadow = true;
    doorPivot.add(doorLeaf);
    g.add(doorPivot);
  }

  // Status indicator LED
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    new THREE.MeshBasicMaterial({ color: openCover ? 0xe8a33a : 0x4cc496 }),
  );
  led.position.set(0.16, baseY + 0.22, 0.16);
  g.add(led);

  // Dual vertical galvanized conduits rising to ceiling
  const conduitLen = Math.max(0.4, ceilingHeight - (baseY + 0.29));
  for (const cx of [-0.11, 0.11]) {
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, conduitLen, 8), mats.rustedMetal);
    conduit.position.set(cx, baseY + 0.29 + conduitLen / 2, 0.055);
    g.add(conduit);
  }

  return g;
}

/** 2D. Architectural MEP: louvered metallic wall ventilation grille */
export function createVentilationGrille(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.045), mats.darkMetal);
  frame.position.z = 0.022;
  const louvers = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.28), mats.ventGrilleMat);
  louvers.position.z = 0.046;
  g.add(frame, louvers);
  return g;
}

/** 3A. Laboratory equipment: composite glassware & reagent bottle cluster (Lathe flasks + test-tube stand) */
export function createGlasswareCluster(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  // Lathe Erlenmeyer conical flask
  const erlenPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.058, 0.012),
    new THREE.Vector2(0.02, 0.115),
    new THREE.Vector2(0.02, 0.165),
    new THREE.Vector2(0.026, 0.172),
  ];
  const flaskGeo = new THREE.LatheGeometry(erlenPts, 14);
  const flask1 = new THREE.Mesh(flaskGeo, mats.glassJar);
  flask1.position.set(-0.14, 0, 0.04);
  const liquid1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.055, 12), mats.reagentLiquidCyan);
  liquid1.position.set(-0.14, 0.03, 0.04);
  g.add(flask1, liquid1);

  // Amber chemical reagent bottle with dark screw cap
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.15, 12), mats.amberPlastic);
  bottle.position.set(0.02, 0.075, -0.05);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.035, 10), mats.amberPlastic);
  neck.position.set(0.02, 0.165, -0.05);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.024, 10), mats.cableRubberMat);
  cap.position.set(0.02, 0.19, -0.05);
  g.add(bottle, neck, cap);

  // Tall graduated cylinder with amber liquid
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 10), mats.glassJar);
  cyl.position.set(0.15, 0.115, 0.03);
  const cylBase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 8), mats.glassJar);
  cylBase.position.set(0.15, 0.005, 0.03);
  const cylLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), mats.reagentLiquidAmber);
  cylLiq.position.set(0.15, 0.065, 0.03);
  g.add(cyl, cylBase, cylLiq);

  // Wooden/metal test tube rack with 5 colored vials
  const rack = new THREE.Group();
  rack.position.set(-0.02, 0, 0.13);
  const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.06), mats.woodWorn);
  rBase.position.y = 0.007;
  const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.06), mats.woodWorn);
  rTop.position.y = 0.088;
  const rSideL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.095, 0.056), mats.woodWorn);
  rSideL.position.set(-0.11, 0.048, 0);
  const rSideR = rSideL.clone();
  rSideR.position.x = 0.11;
  rack.add(rBase, rTop, rSideL, rSideR);

  const liquids = [mats.reagentLiquidCyan, mats.reagentLiquidAmber, mats.reagentLiquidCrimson];
  for (let i = 0; i < 5; i++) {
    const tx = -0.08 + i * 0.04;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), mats.glassJar);
    tube.position.set(tx, 0.082, 0);
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.05 + rng() * 0.04, 8),
      liquids[i % liquids.length],
    );
    liq.position.set(tx, 0.045, 0);
    rack.add(tube, liq);
  }
  g.add(rack);

  return g;
}

/** 3B. Laboratory equipment: chemical workstation bench with epoxy top, riser shelf & glassware */
export function createLabWorkstation(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  // Upright bench tabletop: a solid waist-high surface the player cannot walk through.
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.8, 0.36];

  // Heavy dark epoxy tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.06, 0.78), mats.worktopEpoxyMat);
  top.position.y = 0.86;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Steel H-frame legs & lower shelf
  const legGeo = new THREE.BoxGeometry(0.055, 0.84, 0.055);
  for (const lx of [-0.76, 0.76]) {
    for (const lz of [-0.33, 0.33]) {
      const leg = new THREE.Mesh(legGeo, mats.darkMetal);
      leg.position.set(lx, 0.42, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.032, 0.62), mats.steelBlast);
  lowerShelf.position.y = 0.22;
  lowerShelf.receiveShadow = true;
  g.add(lowerShelf);

  // Upper reagent riser bridge
  for (const rx of [-0.68, 0.68]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.48, 0.036), mats.darkMetal);
    post.position.set(rx, 1.13, -0.26);
    g.add(post);
  }
  const riser = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.03, 0.24), mats.steelBlast);
  riser.position.set(0, 1.36, -0.26);
  riser.castShadow = true;
  g.add(riser);

  // Tabletop glassware & clipboard/papers
  const glass = createGlasswareCluster(mats, seed + 17);
  glass.position.set(-0.36, 0.89, 0.04);
  g.add(glass);

  const notes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.34), mats.paper);
  notes.position.set(0.38, 0.896, 0.12);
  notes.rotation.y = -0.22;
  g.add(notes);

  // Articulated bench microscope / analyzer silhouette
  const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.22), mats.darkMetal);
  scopeBase.position.set(0.18, 0.91, -0.06);
  const scopeArm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.06), mats.stainlessCartMat);
  scopeArm.position.set(0.18, 1.05, -0.12);
  scopeArm.rotation.x = 0.24;
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.18, 10), mats.darkMetal);
  scopeTube.position.set(0.18, 1.16, -0.05);
  scopeTube.rotation.x = -0.35;
  g.add(scopeBase, scopeArm, scopeTube);

  addContactShadow(g, mats, 1.85, 1.0, 0.56);
  return g;
}

/** 3C. Laboratory equipment: 19-inch instrument / server rack cabinet with emissive status faceplate */
export function createEquipmentServerRack(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Floor-standing instrument chassis: full-height solid, blocks the walk path.
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.32, 0.34];

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.92, 0.72), mats.darkMetal);
  chassis.position.y = 0.96;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Beveled front rails
  for (const sx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.9, 0.04), mats.rustedMetal);
    rail.position.set(sx, 0.96, 0.355);
    g.add(rail);
  }

  // Front glowing equipment modules
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.76), mats.serverRackMat);
  frontFace.position.set(0, 0.96, 0.364);
  g.add(frontFace);

  // Top exhaust hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.54), mats.steelBlast);
  hood.position.set(0, 1.97, -0.02);
  g.add(hood);

  // Floor cable bundle snaking out the base
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.04, 0.36),
    new THREE.Vector3(-0.24, 0.02, 0.56),
    new THREE.Vector3(-0.08, 0.018, 0.74),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.016, 6, false), mats.cableRubberMat);
  g.add(cable);

  addContactShadow(g, mats, 0.92, 0.96, 0.56);
  return g;
}

/** 4A. Fire-safety focal detail: inspection signage placard + alarm pull-box + extinguisher */
export function createFireSafetyStation(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Beveled aluminum frame + high-contrast graphic inspection placard (zero text, zero emoji)
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.022), mats.darkMetal);
  signBacking.position.set(0, 1.62, 0.011);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.48), mats.firePlacardMat);
  signFace.position.set(0, 1.62, 0.024);
  g.add(signBacking, signFace);

  // Crimson emergency fire alarm pull-box beside placard
  const alarmBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.065), mats.redValve);
  alarmBox.position.set(0.32, 1.48, 0.032);
  const alarmGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.015), mats.glassJar);
  alarmGlass.position.set(0.32, 1.47, 0.066);
  const alarmLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 8, 8),
    mats.bulkheadGlowRed,
  );
  alarmLed.position.set(0.32, 1.54, 0.066);
  g.add(alarmBox, alarmGlass, alarmLed);

  // Grounded fire extinguisher directly underneath placard
  const ext = createFireExtinguisher(mats);
  ext.position.set(0, 0, 0.15);
  g.add(ext);

  return g;
}

/** 4B. Fire-safety & atmosphere: catenary dangling ceiling wires with exposed copper tips */
export function createDanglingCableBundle(
  mats: LabMaterialLibrary,
  seed: number,
  dropLength = 0.85,
): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  // Ceiling junction box
  const jbox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), mats.darkMetal);
  jbox.position.y = -0.035;
  g.add(jbox);

  const strandCount = 3;
  for (let i = 0; i < strandCount; i++) {
    const len = dropLength * (0.68 + rng() * 0.45);
    const sx = (i - 1) * 0.045;
    const sz = (rng() - 0.5) * 0.06;
    const midX = sx + (rng() - 0.5) * 0.24;
    const midZ = sz + (rng() - 0.5) * 0.22;
    const endX = midX + (rng() - 0.5) * 0.18;
    const endZ = midZ + (rng() - 0.5) * 0.18;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, -0.05, sz),
      new THREE.Vector3(midX * 0.7, -len * 0.45, midZ * 0.7),
      new THREE.Vector3(midX, -len * 0.8, midZ),
      new THREE.Vector3(endX, -len, endZ),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.006 + (i === 0 ? 0.003 : 0), 6, false),
      mats.cableRubberMat,
    );
    g.add(tube);

    // Subtle exposed copper wire tip
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.002, 0.048, 6), mats.copperWireMat);
    tip.position.set(endX, -len - 0.022, endZ);
    tip.rotation.z = (rng() - 0.5) * 0.35;
    g.add(tip);
  }

  return g;
}

/** 4C. Fire-safety & realism: organic reflective floor puddle with wet rim and specular light glint */
export function createReflectivePuddle(
  mats: LabMaterialLibrary,
  radiusX: number,
  radiusZ: number,
  seed: number,
  glintTint = 0xb8d4e6,
): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  const makeBlobShape = (rx: number, rz: number) => {
    const shape = new THREE.Shape();
    const steps = 20;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        0.78 +
        0.16 * Math.sin(a * 2 + seed) +
        0.11 * Math.cos(a * 3 - seed * 1.7) +
        (rng() - 0.5) * 0.08;
      pts.push(new THREE.Vector2(Math.cos(a) * rx * wobble, Math.sin(a) * rz * wobble));
    }
    shape.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < steps; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % steps];
      const midX = (curr.x + next.x) * 0.5;
      const midY = (curr.y + next.y) * 0.5;
      shape.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    shape.closePath();
    return shape;
  };

  // Damp absorption halo underneath puddle
  const rimGeo = new THREE.ShapeGeometry(makeBlobShape(radiusX * 1.18, radiusZ * 1.18), 12);
  const rimMesh = new THREE.Mesh(rimGeo, mats.puddleWetRim);
  rimMesh.rotation.x = -Math.PI / 2;
  rimMesh.position.y = 0.008;
  g.add(rimMesh);

  // Mirror-smooth physical water sheet
  const waterGeo = new THREE.ShapeGeometry(makeBlobShape(radiusX, radiusZ), 12);
  const waterMesh = new THREE.Mesh(waterGeo, mats.puddleWater);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.013;
  waterMesh.receiveShadow = true;
  g.add(waterMesh);

  // Delicate specular glint reflection crescent over dark dielectric water
  const sheenMat = new THREE.MeshBasicMaterial({
    map: mats.puddleSheenTex,
    color: glintTint,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const sheen = new THREE.Mesh(new THREE.CircleGeometry(Math.min(radiusX, radiusZ) * 0.62, 16), sheenMat);
  sheen.scale.set(1.25, 0.65, 1);
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(radiusX * 0.08, 0.017, -radiusZ * 0.06);
  g.add(sheen);

  return g;
}

/** 4D. Lighting focal detail: caged industrial bulkhead sconce + optional volumetric light cone */
export function createPracticalBulkheadLight(
  mats: LabMaterialLibrary,
  tone: 'warm' | 'red' | 'cold',
  withVolumetricCone: boolean,
): { group: THREE.Group; glowMat: THREE.MeshStandardMaterial; cone?: THREE.Mesh } {
  const g = new THREE.Group();
  const palette = resolveBulkheadPalette(tone);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 12), mats.darkMetal);
  housing.rotation.x = Math.PI / 2;
  housing.position.z = 0.035;
  g.add(housing);

  const baseMat =
    tone === 'red' ? mats.bulkheadGlowRed : tone === 'cold' ? mats.bulkheadGlowCold : mats.bulkheadGlowWarm;
  const glowMat = baseMat.clone();
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), glowMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.062;
  g.add(lens);

  // Protective wire cage rings
  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.008, 6, 14), mats.rustedMetal);
  cageRing.position.z = 0.088;
  const barH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.012), mats.rustedMetal);
  barH.position.z = 0.132;
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.2, 0.012), mats.rustedMetal);
  barV.position.z = 0.132;
  g.add(cageRing, barH, barV);

  let cone: THREE.Mesh | undefined;
  if (withVolumetricCone) {
    const coneColor = palette.coneHex;
    const coneGeo = new THREE.ConeGeometry(0.88, 2.2, 14, 1, true);
    coneGeo.translate(0, -1.1, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: coneColor,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, -0.04, 0.12);
    cone.rotation.x = 0.36;
    g.add(cone);
  }

  return { group: g, glowMat, cone };
}

/**
 * Applies rich, non-blocking, context-appropriate 4-category environmental storytelling details
 * to any zone (Z01–Z21) across F0/A/B/C scales and Standard/High/Ultra quality tiers.
 */
export function applyZoneDetailDressing(
  zoneId: ZoneId,
  scalePreset: ScalePreset,
  quality: QualityPreset,
  mats: LabMaterialLibrary,
  doorPortals?: readonly {
    side: 'north' | 'south' | 'east' | 'west';
    wallPosition: readonly [number, number, number];
    normal: readonly [number, number, number];
    width: number;
  }[],
  roomRoot?: THREE.Object3D,
): DetailDressingHandle {
  const group = new THREE.Group();
  group.name = `detailDressing_${zoneId}_${quality}`;

  const budget = getZoneDetailBudget(zoneId, scalePreset, quality);
  const qp = getQualityProfile(quality);
  if (budget.profile === 'blueprint' || budget.profile === 'stair_shaft' || budget.profile === 'model_pack') {
    return { group, animate: () => {} };
  }

  const spec = ZONE_MAP[zoneId];
  const metrics = getZoneScaledMetrics(spec, scalePreset);
  const w = metrics.width;
  const d = metrics.depth;
  const h = metrics.height;
  const rng = makeRng(zoneId.charCodeAt(1) * 919 + zoneId.charCodeAt(2) * 353 + qp.detailTier * 71);

  // Protect main camera eye, sightline corridor, doorways, and hero zone fixtures from clutter overlap
  const mainCam = computeScaledCameras(spec, scalePreset)[0];
  const camX = mainCam.position[0];
  const camZ = mainCam.position[2];
  const tgtX = mainCam.target[0];
  const tgtZ = mainCam.target[2];

  const placedFloorItems: { x: number; z: number; r: number }[] = [
    { x: camX, z: camZ, r: 1.35 },
    // Midpoint sightline protection so no desk/cart spawns right in front of the lens
    { x: camX * 0.65 + tgtX * 0.35, z: camZ * 0.65 + tgtZ * 0.35, r: 0.95 },
  ];

  // Zone-specific hero fixture keep-outs
  if (zoneId === 'Z01' && scalePreset === 'F0') {
    placedFloorItems.push(
      { x: -1.15, z: -0.4, r: 1.15 }, // Single bed & nightstand along west wall
      { x: 0.95, z: -1.65, r: 1.05 }, // Olive steel door clearance on north-east wall
      { x: 0.28, z: -0.78, r: 0.62 }, // Hero foreground puddle stays crisp and uncovered
    );
  } else if (zoneId === 'Z16' && scalePreset === 'F0') {
    placedFloorItems.push(
      { x: 0.0, z: -1.6, r: 1.4 }, // North fume hood & glassware
      { x: 2.3, z: 0.0, r: 1.45 }, // East stainless lab counter
      { x: -2.4, z: 0.6, r: 1.1 }, // West sliding doorway
    );
  } else if (zoneId === 'Z02' || zoneId === 'Z11' || zoneId === 'Z19') {
    // Keep corridor center yellow guide line cleanly unobstructed
    for (let sx = -w / 2 + 1.5; sx <= w / 2 - 1.5; sx += 2.6) {
      placedFloorItems.push({ x: sx, z: 0, r: 0.72 });
    }
  } else if (zoneId === 'Z22' || zoneId === 'Z23' || zoneId === 'Z24' || zoneId === 'Z25' || zoneId === 'Z26' || zoneId === 'Z27' || zoneId === 'Z28' || zoneId === 'Z29') {
    // Keep puzzle apparatus center clear
    placedFloorItems.push({ x: 0, z: 0, r: 1.35 });
  }

  const isFreeSpot = (x: number, z: number, radius: number): boolean => {
    if (Math.abs(x) > w / 2 - radius - 0.18 || Math.abs(z) > d / 2 - radius - 0.18) return false;
    for (const item of placedFloorItems) {
      if (Math.hypot(x - item.x, z - item.z) < radius + item.r) return false;
    }
    return true;
  };

  const reserveSpot = (x: number, z: number, radius: number) => {
    placedFloorItems.push({ x, z, r: radius });
  };

  const pickWallSide = (idx: number): 'N' | 'S' | 'E' | 'W' => {
    const order: ('N' | 'S' | 'E' | 'W')[] = w >= d ? ['N', 'S', 'E', 'W'] : ['W', 'E', 'N', 'S'];
    return order[idx % order.length];
  };

  // Build exact doorway cutouts from actual carved portals + all existing door assemblies in the room
  // so baseboards, breaker boxes, valves, vents, signs, and floor clutter NEVER overlap any doorway!
  const cutouts: { wall: 'N' | 'S' | 'E' | 'W'; center: number; width: number }[] = [];
  const sideToChar = (s: 'north' | 'south' | 'east' | 'west'): 'N' | 'S' | 'E' | 'W' =>
    s === 'north' ? 'N' : s === 'south' ? 'S' : s === 'east' ? 'E' : 'W';

  if (doorPortals && doorPortals.length > 0) {
    for (const p of doorPortals) {
      const wc = sideToChar(p.side);
      const center = p.side === 'north' || p.side === 'south' ? p.wallPosition[0] : p.wallPosition[2];
      cutouts.push({ wall: wc, center, width: Math.max(1.25, p.width + 0.32) });
      // Also reserve clear floor swing zone directly inside each doorway
      placedFloorItems.push({
        x: p.wallPosition[0] + p.normal[0] * 0.85,
        z: p.wallPosition[2] + p.normal[2] * 0.85,
        r: Math.max(0.9, p.width * 0.65),
      });
    }
  }
  if (roomRoot) {
    const tmpPos = new THREE.Vector3();
    roomRoot.traverse((obj) => {
      if (obj instanceof THREE.Group && obj.userData.isDoorAssembly) {
        obj.getWorldPosition(tmpPos);
        const dw = Number(obj.userData.doorWidth) || 0.95;
        if (Math.abs(tmpPos.z + d / 2) < 0.4) {
          cutouts.push({ wall: 'N', center: tmpPos.x, width: dw + 0.34 });
        } else if (Math.abs(tmpPos.z - d / 2) < 0.4) {
          cutouts.push({ wall: 'S', center: tmpPos.x, width: dw + 0.34 });
        } else if (Math.abs(tmpPos.x - w / 2) < 0.4) {
          cutouts.push({ wall: 'E', center: tmpPos.z, width: dw + 0.34 });
        } else if (Math.abs(tmpPos.x + w / 2) < 0.4) {
          cutouts.push({ wall: 'W', center: tmpPos.z, width: dw + 0.34 });
        }
      }
    });
  }
  if (cutouts.length === 0) {
    cutouts.push(
      { wall: 'N', center: zoneId === 'Z01' ? 0.95 : 0, width: 1.35 },
      { wall: 'S', center: 0, width: 1.25 },
      { wall: 'E', center: 0, width: 1.25 },
      { wall: 'W', center: 0, width: 1.25 },
    );
  }

  const isNearDoorway = (wall: 'N' | 'S' | 'E' | 'W', along: number, clearance = 0.85): boolean => {
    return cutouts.some((c) => c.wall === wall && Math.abs(along - c.center) < c.width * 0.5 + clearance * 0.5);
  };

  const mountOnWall = (
    obj: THREE.Object3D,
    wall: 'N' | 'S' | 'E' | 'W',
    along: number,
    y: number,
    inset = 0.015,
  ) => {
    // Measure the creator-native local footprint first, then push the mounted
    // group so its back face sits `inset` off the new wall plane (no center-on-
    // wall placement that lets shallow/depth hardware poke through the shell).
    obj.updateMatrixWorld(true);
    const localBox = new THREE.Box3().setFromObject(obj);
    const backLocalZ = localBox.isEmpty() ? 0 : localBox.min.z;
    if (wall === 'N') {
      obj.rotation.y = 0;
      obj.position.set(along, y, -d / 2 + inset - backLocalZ);
    } else if (wall === 'S') {
      obj.rotation.y = Math.PI;
      obj.position.set(along, y, d / 2 - inset + backLocalZ);
    } else if (wall === 'W') {
      obj.rotation.y = Math.PI / 2;
      obj.position.set(-w / 2 + inset - backLocalZ, y, along);
    } else {
      obj.rotation.y = -Math.PI / 2;
      obj.position.set(w / 2 - inset + backLocalZ, y, along);
    }
    group.add(obj);
  };

  // --- 1. Perimeter Baseboards (踢腳板) ---
  if (budget.includeBaseboards) {
    group.add(createPerimeterBaseboards(mats, w, d, cutouts));
  }

  // --- 2. Architectural MEP: Breaker Boxes, Valve Manifolds, Ventilation Grilles ---
  for (let i = 0; i < budget.breakerBoxes; i++) {
    const wall = zoneId === 'Z01' && i === 0 ? 'E' : pickWallSide(i + 1);
    const span = wall === 'N' || wall === 'S' ? w : d;
    const along = Math.max(-span / 2 + 0.65, Math.min(span / 2 - 0.65, (i === 0 ? 0.32 : -0.34) * span));
    if (isNearDoorway(wall, along, 0.7)) continue;
    const box = createElectricalBreakerBox(mats, h, qp.detailTier >= 2);
    mountOnWall(box, wall, along, 0, 0.01);
  }

  for (let i = 0; i < budget.valveManifolds; i++) {
    const wall = zoneId === 'Z01' && i === 0 ? 'N' : pickWallSide(i + 2);
    const span = wall === 'N' || wall === 'S' ? w : d;
    const along =
      zoneId === 'Z01' && i === 0
        ? -0.78
        : Math.max(-span / 2 + 0.6, Math.min(span / 2 - 0.6, ((i % 2 === 0 ? -0.36 : 0.36) + (rng() - 0.5) * 0.14) * span));
    if (isNearDoorway(wall, along, 0.7)) continue;
    const manifold = createWallValveManifold(mats, h);
    mountOnWall(manifold, wall, along, 0, 0.01);
  }

  for (let i = 0; i < budget.ventGrilles; i++) {
    const wall = pickWallSide(i);
    const span = wall === 'N' || wall === 'S' ? w : d;
    let along = ((i + 0.5) / Math.max(1, budget.ventGrilles) - 0.5) * Math.max(0.8, span - 1.4);
    if (isNearDoorway(wall, along, 0.85)) {
      along = along >= 0 ? -Math.min(span / 2 - 0.65, 1.05) : Math.min(span / 2 - 0.65, 1.05);
      if (isNearDoorway(wall, along, 0.7)) continue;
    }
    const vent = createVentilationGrille(mats);
    mountOnWall(vent, wall, along, h - 0.36, 0.01);
  }

  // --- 3. Fire-Safety Focus: Signage Station, Bulkheads, Dangling Wires, Reflective Puddles ---
  const animatedCables: { group: THREE.Group; phase: number }[] = [];
  const animatedBulkheads: { mat: THREE.MeshStandardMaterial; baseIntensity: number; flicker: boolean; phase: number }[] = [];
  const animatedVolCones: { mesh: THREE.Mesh; phase: number }[] = [];

  for (let i = 0; i < budget.fireStations; i++) {
    const wall = zoneId === 'Z01' && i === 0 ? 'E' : pickWallSide(i);
    const span = wall === 'N' || wall === 'S' ? w : d;
    const along =
      zoneId === 'Z01' && i === 0
        ? -1.45
        : Math.max(-span / 2 + 0.65, Math.min(span / 2 - 0.65, (i % 2 === 0 ? -0.28 : 0.28) * span));
    if (isNearDoorway(wall, along, 0.75)) continue;
    const station = createFireSafetyStation(mats);
    mountOnWall(station, wall, along, 0, 0.01);
  }

  const bulkheadTone = resolveBulkheadTone(budget.profile);

  let extraLightsAdded = 0;
  for (let i = 0; i < budget.practicalBulkheads; i++) {
    const wall = pickWallSide(i + 3);
    const span = wall === 'N' || wall === 'S' ? w : d;
    let along = ((i + 0.5) / Math.max(1, budget.practicalBulkheads) - 0.5) * Math.max(0.6, span - 1.5);
    if (isNearDoorway(wall, along, 0.75)) {
      along = -Math.sign(along || 1) * Math.min(span / 2 - 0.6, 1.15);
      if (isNearDoorway(wall, along, 0.75)) continue;
    }
    const tone = i % 3 === 1 ? 'red' : bulkheadTone;
    // R15: wall-mounted caged bulkheads do not project the wide 2.2 m volumetric
    // shaft; its 0.88 m flare pierces the side shell and pokes above the ceiling.
    // The lens, wire cage and accent PointLight still carry the practical glow.
    const useVol = false;
    const bh = createPracticalBulkheadLight(mats, tone, useVol);
    mountOnWall(bh.group, wall, along, Math.min(h - 0.42, 2.22), 0.01);
    animatedBulkheads.push({
      mat: bh.glowMat,
      baseIntensity: bh.glowMat.emissiveIntensity,
      flicker: i % 2 === 1,
      phase: i * 1.9 + rng() * 3,
    });
    if (bh.cone) animatedVolCones.push({ mesh: bh.cone, phase: rng() * Math.PI * 2 });

    if (extraLightsAdded < qp.maxExtraLights) {
      const accentPalette = resolveBulkheadPalette(tone);
      const pl = new THREE.PointLight(accentPalette.lightHex, accentPalette.lightIntensity, Math.min(9.5, Math.max(w, d) * 0.65), 1.85);
      pl.position.set(0, -0.06, 0.24);
      bh.group.add(pl);
      extraLightsAdded++;
    }
  }

  // Dangling ceiling cables (垂落電線) — generous 1.5m lens clearance so wires never crowd camera
  for (let i = 0; i < budget.danglingCableBundles; i++) {
    const cx = (rng() - 0.5) * Math.max(0.8, w - 1.1);
    const cz = (rng() - 0.5) * Math.max(0.8, d - 1.1);
    if (Math.hypot(cx - camX, cz - camZ) < 1.5) continue;
    const dropLen = Math.min(h * 0.3, 0.48 + rng() * 0.42);
    const bundle = createDanglingCableBundle(mats, 400 + i * 31, dropLen);
    bundle.position.set(cx, h - 0.01, cz);
    group.add(bundle);
    animatedCables.push({ group: bundle, phase: rng() * Math.PI * 2 });
  }

  // Reflective floor puddles (積水反光) — tinted by zone lighting for authentic specular glints
  const puddleGlint = resolveBulkheadPalette(bulkheadTone).glintHex;

  for (let i = 0; i < budget.puddles; i++) {
    let px = 0;
    let pz = 0;
    if (zoneId === 'Z01' && i === 0) {
      px = 0.28;
      pz = -0.78;
    } else if (i === 0) {
      px = (mainCam.position[0] + mainCam.target[0]) * 0.42 + (rng() - 0.5) * 0.35;
      pz = (mainCam.position[2] + mainCam.target[2]) * 0.42 + (rng() - 0.5) * 0.35;
    } else {
      px = (rng() - 0.5) * Math.max(0.8, w - 1.2);
      pz = (rng() - 0.5) * Math.max(0.8, d - 1.2);
    }
    const rx = Math.min(w * 0.2, 0.36 + rng() * 0.38);
    const rz = Math.min(d * 0.2, 0.3 + rng() * 0.34);
    const puddle = createReflectivePuddle(mats, rx, rz, 700 + i * 53 + zoneId.charCodeAt(2), puddleGlint);
    puddle.position.set(px, 0, pz);
    puddle.rotation.y = rng() * Math.PI * 2;
    group.add(puddle);
    // Reserve puddle center against furniture/files so reflection reads crisply
    reserveSpot(px, pz, Math.max(rx, rz) * 0.85);
  }

  // --- 3b. Wall wear, drifting dust & per-zone atmosphere (gated by detailTier) ---
  const zoneSeed = zoneId.charCodeAt(1) * 919 + zoneId.charCodeAt(2) * 353;

  // Plaster cracks: sparse on standard, denser on higher tiers; keep clear of doorways.
  const crackCount = selectDetailTierCount(qp.detailTier, 1, 2, 3);
  for (let i = 0; i < crackCount; i++) {
    const wall = pickWallSide(i + 5);
    const span = wall === 'N' || wall === 'S' ? w : d;
    const along = ((i + 0.5) / crackCount - 0.5) * Math.max(0.6, span - 1.6);
    if (isNearDoorway(wall, along, 0.7)) continue;
    const crack = createWallCrack(mats, 4100 + i * 47 + zoneSeed);
    mountOnWall(crack, wall, along, 0.42, 0.012);
  }

  // Drifting dust motes across the room; standard stays light. Particle
  // visibility and density are resolved through the quality profile guards
  // (see resolveParticlesEnabled / resolveParticleCount); the engine's own
  // software-GL detection overrides the builder default on the GPU path.
  const particlesEnabled = resolveParticlesEnabled({
    isSoftwareGl: BUILDER_DEFAULT_SOFTWARE_GL,
    enableParticles: qp.enableParticles,
  });
  const dustCount = resolveParticleCount(
    selectDetailTierCount(qp.detailTier, 16, 28, 40),
    { isSoftwareGl: BUILDER_DEFAULT_SOFTWARE_GL, particleDensityMultiplier: qp.particleDensityMultiplier },
  );
  if (particlesEnabled && dustCount > 0) {
    group.add(
      createFloatingDust(
        mats,
        {
          minX: -w / 2 + 0.35,
          maxX: w / 2 - 0.35,
          minY: 0.35,
          maxY: Math.max(0.8, h - 0.35),
          minZ: -d / 2 + 0.35,
          maxZ: d / 2 - 0.35,
        },
        dustCount,
        6100 + zoneSeed,
        { color: 0xe6dfcf, size: 0.06, opacity: 0.4 },
      ),
    );
  }

  // Ear (archive) oppressive maze: low-lying thin mist near the floor.
  if (budget.profile === 'archive') {
    const mistCount = resolveParticleCount(
      selectDetailTierCount(qp.detailTier, 8, 14, 14),
      { isSoftwareGl: BUILDER_DEFAULT_SOFTWARE_GL, particleDensityMultiplier: qp.particleDensityMultiplier },
    );
    if (particlesEnabled && mistCount > 0) {
      const mist = createFloatingDust(
        mats,
        {
          minX: -w / 2 + 0.4,
          maxX: w / 2 - 0.4,
          minY: 0.15,
          maxY: 0.7,
          minZ: -d / 2 + 0.4,
          maxZ: d / 2 - 0.4,
        },
        mistCount,
        5200 + zoneSeed,
        { isMist: true, opacity: 0.22, size: 1.5 },
      );
      group.add(mist);
    }
  }

  // Eye (surveillance) cold light: faint cool-white screen spill on a wall.
  if (budget.profile === 'surveillance') {
    const spill = createCoolScreenSpill(mats);
    mountOnWall(spill, 'E', 0, 1.35, 0.015);
  }

  // Mouth (core) dampness: condensation droplets along the lower wall band.
  if (budget.profile === 'core') {
    const dropletCount = selectDetailTierCount(qp.detailTier, 10, 16, 22);
    const droplets = createCondensationDroplets(mats, 5300 + zoneSeed, dropletCount);
    mountOnWall(droplets, 'N', 0, 0, 0.012);
  }

  // --- 3c. Per-zone wall wear & fixtures, gated by detailTier ---
  const tierCount = (t1: number, t2: number, t3: number) =>
    selectDetailTierCount(qp.detailTier, t1, t2, t3);

  // Eye (surveillance) zone: thin cold light strips high on an available wall.
  if (budget.profile === 'surveillance') {
    const stripCount = tierCount(1, 1, 2);
    for (let i = 0; i < stripCount; i++) {
      const wall = pickWallSide(i + 7);
      const span = wall === 'N' || wall === 'S' ? w : d;
      const along = ((i + 0.5) / stripCount - 0.5) * Math.max(0.6, span - 1.6);
      if (isNearDoorway(wall, along, 0.7)) continue;
      const strip = createColdLightStrip(mats);
      mountOnWall(strip, wall, along, Math.min(h - 0.5, 2.15), 0.012);
    }
  }

  // Mouth / nose zone: faint vertical damp streaks on the lower wall band.
  if (budget.profile === 'core' || budget.profile === 'lab' || budget.profile === 'cold') {
    const streakCount = tierCount(2, 3, 4);
    for (let i = 0; i < streakCount; i++) {
      const wall = pickWallSide(i + 9);
      const span = wall === 'N' || wall === 'S' ? w : d;
      const along = ((i + 0.5) / streakCount - 0.5) * Math.max(0.6, span - 1.6);
      if (isNearDoorway(wall, along, 0.7)) continue;
      const streak = createDripStreak(mats, 5400 + i * 41 + zoneSeed);
      mountOnWall(streak, wall, along, 1.5, 0.012);
    }
  }

  // Corridors / lobby / mirror halls: peeled plaster flakes on the walls.
  if (budget.profile === 'corridor' || budget.profile === 'mirror' || budget.profile === 'lobby') {
    const peelCount = tierCount(1, 2, 2);
    for (let i = 0; i < peelCount; i++) {
      const wall = pickWallSide(i + 11);
      const span = wall === 'N' || wall === 'S' ? w : d;
      const along = ((i + 0.5) / peelCount - 0.5) * Math.max(0.6, span - 1.6);
      if (isNearDoorway(wall, along, 0.7)) continue;
      const peel = createPlasterPeel(mats, 5500 + i * 43 + zoneSeed);
      mountOnWall(peel, wall, along, 1.1, 0.012);
    }
  }

  // Archive / dorm / lobby / mirror halls: a pinned wall notice board off the main sightline.
  if (budget.profile === 'archive' || budget.profile === 'dorm' || budget.profile === 'lobby' || budget.profile === 'mirror') {
    const boardWall = pickWallSide(13);
    const boardSpan = boardWall === 'N' || boardWall === 'S' ? w : d;
    const boardAlong = ((rng() - 0.5) * Math.max(0.6, boardSpan - 1.8));
    if (!isNearDoorway(boardWall, boardAlong, 0.8)) {
      const board = createWallNoticeBoard(mats, 5600 + zoneSeed);
      mountOnWall(board, boardWall, boardAlong, 1.45, 0.012);
    }
  }

  // --- 4. Lab Instruments, Equipment Cabinets & Narrative Clutter on Floor ---
  const placeOnFloor = (createFn: () => THREE.Group, radius: number, preferEdge: boolean, count: number) => {
    for (let i = 0; i < count; i++) {
      let placed = false;
      for (let attempt = 0; attempt < 18; attempt++) {
        let fx: number;
        let fz: number;
        if (preferEdge) {
          const side = (i + attempt) % 4;
          if (side === 0) {
            fx = -w / 2 + radius + 0.12;
            fz = (rng() - 0.5) * Math.max(0.4, d - radius * 2 - 0.6);
          } else if (side === 1) {
            fx = w / 2 - radius - 0.12;
            fz = (rng() - 0.5) * Math.max(0.4, d - radius * 2 - 0.6);
          } else if (side === 2) {
            fz = -d / 2 + radius + 0.12;
            fx = (rng() - 0.5) * Math.max(0.4, w - radius * 2 - 0.6);
          } else {
            fz = d / 2 - radius - 0.12;
            fx = (rng() - 0.5) * Math.max(0.4, w - radius * 2 - 0.6);
          }
        } else {
          fx = (rng() - 0.5) * Math.max(0.5, w - radius * 2 - 0.5);
          fz = (rng() - 0.5) * Math.max(0.5, d - radius * 2 - 0.5);
        }

        if (isFreeSpot(fx, fz, radius)) {
          const obj = createFn();
          obj.position.set(fx, 0, fz);
          if (preferEdge) {
            // Orient roughly facing room center
            obj.rotation.y = Math.atan2(-fx, -fz) + (rng() - 0.5) * 0.25;
          } else {
            obj.rotation.y = rng() * Math.PI * 2;
          }
          group.add(obj);
          reserveSpot(fx, fz, radius);
          placed = true;
          break;
        }
      }
      if (!placed) break;
    }
  };

  // Instrument server racks (機櫃)
  placeOnFloor(() => createEquipmentServerRack(mats), 0.52, true, budget.serverCabinets);

  // Laboratory workstations (工作室)
  placeOnFloor(() => createLabWorkstation(mats, 900 + Math.floor(rng() * 500)), 0.88, true, budget.workstations);

  // Reagent shelves (試劑架) — reserve radius matches the 1.0m half-width collider
  placeOnFloor(() => createReagentShelf(mats, 1200 + Math.floor(rng() * 500)), 1.02, true, budget.reagentRacks);

  // Utility push carts (推車)
  placeOnFloor(() => createUtilityPushCart(mats, 1500 + Math.floor(rng() * 500)), 0.62, false, budget.pushCarts);

  // Overturned desks & chairs (翻倒桌椅)
  placeOnFloor(() => createOverturnedDeskAndChair(mats, 1800 + Math.floor(rng() * 500)), 0.82, false, budget.overturnedFurniture);

  // Scattered archive files & boxes (散落檔案)
  placeOnFloor(() => createScatteredFileCluster(mats, 2100 + Math.floor(rng() * 500)), 0.48, false, budget.fileClusters);

  // Standalone glassware clusters on floor / corners (實驗瓶)
  placeOnFloor(() => {
    const c = createGlasswareCluster(mats, 2400 + Math.floor(rng() * 500));
    addContactShadow(c, mats, 0.52, 0.44, 0.36);
    return c;
  }, 0.32, false, budget.glasswareSets);

  // Ear (archive) zone: loose document stacks along the room edges.
  placeOnFloor(
    () => createPaperStack(mats, 2600 + Math.floor(rng() * 500)),
    0.3,
    true,
    budget.profile === 'archive' ? tierCount(1, 1, 2) : 0,
  );

  // Corridors / archive / mirror halls: dusty folded rags on the floor.
  placeOnFloor(
    () => createDustCloth(mats, 2700 + Math.floor(rng() * 500)),
    0.28,
    false,
    budget.profile === 'corridor' || budget.profile === 'mirror' || budget.profile === 'archive'
      ? tierCount(1, 1, 2)
      : 0,
  );

  // Extra instanced papers, debris chunks & scuffs scaling with quality preset (碎屑與痕跡)
  addInstancedZoneClutter(
    group,
    mats,
    {
      minX: -w / 2 + 0.28,
      maxX: w / 2 - 0.28,
      minZ: -d / 2 + 0.28,
      maxZ: d / 2 - 0.28,
    },
    3100 + zoneId.charCodeAt(2) * 19 + qp.detailTier * 97,
    {
      papers: budget.extraPapers,
      rubble: budget.extraRubble,
      scuffs: budget.extraScuffs,
    },
  );

  // --- 5. Subtle Physical Animation Hook ---
  // Note: the shared puddle normal-map offset is driven exclusively by the engine tick
  // (SceneEngine.renderFrame loop); this callback must not write the same texture offset.
  const animate = (elapsed: number, _delta: number, loopLevel: number) => {
    const safeElapsed = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
    const safeLevel = Number.isFinite(loopLevel) ? Math.max(1, loopLevel) : 1;
    // Gentle airflow sway on dangling ceiling cables
    for (let i = 0; i < animatedCables.length; i++) {
      const item = animatedCables[i];
      const phase = Number.isFinite(item.phase) ? item.phase : 0;
      item.group.rotation.z = Math.sin(safeElapsed * 0.9 + phase) * 0.022;
      item.group.rotation.x = Math.cos(safeElapsed * 0.72 + phase) * 0.015;
    }

    // Subtle ballast instability on caged bulkhead sconces
    for (let i = 0; i < animatedBulkheads.length; i++) {
      const b = animatedBulkheads[i];
      if (b.flicker) {
        const bPhase = Number.isFinite(b.phase) ? b.phase : 0;
        const wave = Math.sin(safeElapsed * 11.3 + bPhase) * Math.sin(safeElapsed * 2.9 + bPhase * 0.5);
        const dip = wave > 0.78 ? 0.32 : 1.0;
        b.mat.emissiveIntensity = b.baseIntensity * dip * Math.max(0.6, 1 - (safeLevel - 1) * 0.08);
      }
    }

    for (let i = 0; i < animatedVolCones.length; i++) {
      const cone = animatedVolCones[i];
      const conePhase = Number.isFinite(cone.phase) ? cone.phase : 0;
      const mat = cone.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.048 + Math.sin(safeElapsed * 0.8 + conePhase) * 0.01;
    }
  };

  return { group, animate };
}
