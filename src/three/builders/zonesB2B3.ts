import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createArchiveCabinet,
  createCableBundle,
  createCableSpool,
  createCableTray,
  createConsoleDesk,
  createCrateStack,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createHookRail,
  createHidingLocker,
  createJunctionBox,
  createReelToReel,
  createSupplyCart,
  createT8Fixture,
  createVentGrille,
  createWallEyeball,
  createWallShelf,
} from '../props';
import type { BuiltZoneResult } from './types';
import { createCreature } from '../creatures';
import {
  createDripStreak,
  createDustCloth,
  createGlasswareCluster,
  createPaperStack,
  createWallCrack,
} from '../detailDressing';
import { getQualityProfile, scaleInstancedClutterCount, type QualityPreset } from '../qualityConfig';

/** Z07: B2 Archive Main Hall (16 x 14 x 4.0m) — Ear Level */
export function buildZ07(
  mats: LabMaterialLibrary,
  quality: QualityPreset = 'high',
  reducedMotion?: boolean,
): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 16.0;
  const d = 14.0;
  const h = 4.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // 12 steel 15-drawer archive cabinets in 4x3 array (both closed & open dual-model variants)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const cab = createArchiveCabinet(mats, {
        initialOpen: (row === 2 && col === 1) || (row === 1 && col === 2),
        seed: 700 + idx * 13,
      });
      cab.position.set(-5.2 + col * 2.55, 0, -4.2 + row * 3.1);
      group.add(cab);
    }
  }

  // East wall: Heavy 6-digit alloy blast door with 3 lit / 3 dark LEDs + murky green seam fill
  const blastDoor = createDoorAssembly(mats, {
    style: 'blast',
    width: 1.55,
    height: 2.35,
    slitColor: 0x3a6b5f,
  });
  blastDoor.rotation.y = -Math.PI / 2;
  blastDoor.position.set(w / 2 - 0.08, 0, 0.2);
  group.add(blastDoor);

  // South aisle keypad console
  const keypad = createConsoleDesk(mats, 'keypad');
  keypad.position.set(5.4, 0, 1.8);
  keypad.rotation.y = -Math.PI / 2;
  group.add(keypad);

  // North wall: Half-open acoustic-foam wooden door leaking green light from Z09 listening room
  const northDoor = createDoorAssembly(mats, {
    style: 'wooden',
    ajarAngle: -0.55,
    slitColor: 0x45b887,
  });
  northDoor.position.set(-1.5, 0, -d / 2 + 0.06);
  group.add(northDoor);

  // West wall: Red/Blue/Yellow horizontal zone tapes + round clock stopped at 11:47
  const tapeColors = [0x8b3e38, 0x3d5a73, 0x9c843c];
  tapeColors.forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.14, d - 1.2),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }),
    );
    band.position.set(-w / 2 + 0.02, 1.45 + i * 0.22, 0);
    group.add(band);
  });

  // Stopped 11:47 wall clock
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-w / 2 + 0.06, 2.55, -0.5);
  clockGroup.rotation.y = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 16), mats.darkMetal);
  rim.rotation.x = Math.PI / 2;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.23, 16), mats.fabricPale);
  dial.position.z = 0.035;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.01), mats.darkMetal);
  hourHand.position.set(-0.02, 0.05, 0.045);
  hourHand.rotation.z = 0.24;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.19, 0.01), mats.darkMetal);
  minHand.position.set(-0.07, 0.03, 0.05);
  minHand.rotation.z = 1.28;
  clockGroup.add(rim, dial, hourHand, minHand);
  group.add(clockGroup);

  // Extinguisher + step stool + overhead T8 tubes (one flickering)
  const ext = createFireExtinguisher(mats);
  ext.position.set(7.4, 0, -1.6);
  group.add(ext);

  // R13-C: one supply cart tucked at the south-east edge, clear of the cabinet
  // aisles, the keypad console and the muwen standing position.
  const z07Cart = createSupplyCart(mats);
  z07Cart.name = 'z07_supply_cart_01';
  z07Cart.position.set(6.6, 0, 5.4);
  z07Cart.rotation.y = Math.PI / 2;
  group.add(z07Cart);

  let flickerMat: THREE.MeshStandardMaterial | null = null;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const lit = !(row === 0 && i >= 2);
      const isFlick = row === 1 && i === 2;
      const t8 = createT8Fixture(mats, lit, 0xd4e6ee);
      t8.group.position.set(-5.0 + i * 3.4, h - 0.1, row === 0 ? -2.6 : 2.6);
      group.add(t8.group);
      if (isFlick) flickerMat = t8.tubeMat;
    }
  }

  addInstancedZoneClutter(group, mats, { minX: -7.0, maxX: 6.8, minZ: -6.0, maxZ: 6.0 }, 707, {
    papers: scaleInstancedClutterCount(75, quality),
    rubble: scaleInstancedClutterCount(36, quality),
    scuffs: scaleInstancedClutterCount(32, quality),
  });

  const dust = createFloatingDust(mats, { minX: -7, maxX: 7, minY: 0.4, maxY: 3.4, minZ: -6, maxZ: 6 }, 120, 7071);
  group.add(dust);

  // Z07 aberrant: Muwen (ear) looms in the west rear shadow corner, clear of the central aisle and keypad.
  const muwen = createCreature('muwen', mats, { quality, reducedMotion });
  muwen.group.position.set(-6.9, 0, -5.5);
  muwen.group.rotation.y = Math.PI / 2 - 0.35;
  group.add(muwen.group);

  // Sparse cheap dressing, tier-gated by quality: kept along walls / rear corners,
  // off the central aisle, doorways and the muwen standing position.
  const z07Tier = getQualityProfile(quality).detailTier;
  const z07Crack = createWallCrack(mats, 7081);
  z07Crack.position.set(-3.6, 0.42, -d / 2 + 0.012);
  group.add(z07Crack);
  if (z07Tier >= 2) {
    const z07Papers = createPaperStack(mats, 7082);
    z07Papers.position.set(-7.3, 0, -2.6);
    group.add(z07Papers);
  }
  if (z07Tier >= 3) {
    const z07Cloth = createDustCloth(mats, 7083);
    z07Cloth.position.set(6.0, 0, 5.4);
    group.add(z07Cloth);
  }

  // Lighting
  const mainTubeL = new THREE.PointLight(0xcbe2ed, 6.4, 14, 1.45);
  mainTubeL.position.set(-1.5, 3.6, 2.2);
  mainTubeL.castShadow = true;
  const flickL = new THREE.PointLight(0xcbe2ed, 4.0, 12, 1.5);
  flickL.position.set(2.4, 3.6, 2.2);
  const greenDoorL = new THREE.PointLight(0x3a6b5f, 4.2, 8, 1.6);
  greenDoorL.position.set(7.1, 1.5, 0.2);
  const listenGreen = new THREE.PointLight(0x45b887, 3.4, 7.5, 1.6);
  listenGreen.position.set(-1.5, 1.4, -6.4);
  const hemi = new THREE.HemisphereLight(0x4b473a, 0x16181a, 0.4);
  group.add(mainTubeL, flickL, greenDoorL, listenGreen, hemi);

  return {
    group,
    backgroundColor: 0x0b0c0d,
    fogColor: 0x0f1112,
    baseFogDensity: 0.050,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    creatureTargets: [
      { id: 'creature-muwen', zoneId: 'Z07', label: '耳穆聞', group: muwen.group },
    ],
    animate: (elapsed, delta) => {
      const f = Math.sin(elapsed * 22) * Math.cos(elapsed * 6.5) > -0.4;
      flickL.intensity = f ? 4.2 : 0.4;
      if (flickerMat) flickerMat.emissiveIntensity = f ? 2.1 : 0.1;
      muwen.tick(elapsed, delta);
    },
  };
}

/** Z08: B2 Narrow Aisle Between Cabinets & Hiding Locker (2.6 x 8.4 x 2.7m) */
export function buildZ08(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 2.6;
  const len = 8.4;
  const h = 2.7;

  group.add(
    buildRoomShell({
      width: w,
      depth: len,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // Left row of archive cabinets (dual closed/open models with collision boxes)
  for (let i = 0; i < 6; i++) {
    const cab = createArchiveCabinet(mats, {
      initialOpen: i === 2,
      seed: 800 + i * 17,
    });
    cab.rotation.y = Math.PI / 2;
    cab.position.set(-0.92, 0, -3.2 + i * 1.28);
    group.add(cab);
  }

  // Right row: archive cabinets flanking the 2.2m steel grille hiding locker
  for (let i = 0; i < 6; i++) {
    if (i === 2) {
      const locker = createHidingLocker(mats);
      locker.rotation.y = -Math.PI / 2;
      locker.position.set(0.88, 0, -3.2 + i * 1.28);
      group.add(locker);
    } else {
      const cab = createArchiveCabinet(mats, {
        initialOpen: false,
        seed: 850 + i * 19,
      });
      cab.rotation.y = -Math.PI / 2;
      cab.position.set(0.92, 0, -3.2 + i * 1.28);
      group.add(cab);
    }
  }

  // Far north wall: faint faded chalk outline (pure geometry lines)
  const chalkMat = new THREE.LineBasicMaterial({ color: 0xb5b4ac, transparent: true, opacity: 0.45 });
  const chalkPts = [
    new THREE.Vector3(0, 1.55, -len / 2 + 0.03),
    new THREE.Vector3(-0.22, 1.28, -len / 2 + 0.03),
    new THREE.Vector3(-0.28, 0.42, -len / 2 + 0.03),
    new THREE.Vector3(0.28, 0.42, -len / 2 + 0.03),
    new THREE.Vector3(0.22, 1.28, -len / 2 + 0.03),
    new THREE.Vector3(0, 1.55, -len / 2 + 0.03),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(chalkPts), chalkMat));

  // Dropped unlit torch on floor
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.24, 8), mats.darkMetal);
  torch.rotation.z = Math.PI / 2;
  torch.rotation.y = 0.65;
  torch.position.set(-0.18, 0.03, 0.85);
  group.add(torch);

  // Overhead dead T8 & cable bundle
  const deadT8 = createT8Fixture(mats, false);
  deadT8.group.rotation.y = Math.PI / 2;
  deadT8.group.position.set(0, h - 0.06, -0.5);
  group.add(deadT8.group);

  // R12 overhead cable tray running the aisle length; kept high so it never
  // blocks the cabinet-to-cabinet walkway (archive cabinets stay the hero set).
  const aisleTray = createCableTray(mats, 5.0);
  aisleTray.rotation.y = Math.PI / 2;
  aisleTray.position.set(0, h - 0.16, 0.4);
  group.add(aisleTray);

  addInstancedZoneClutter(group, mats, { minX: -0.52, maxX: 0.52, minZ: -3.8, maxZ: 3.6 }, 808, {
    papers: scaleInstancedClutterCount(68, quality),
    rubble: scaleInstancedClutterCount(28, quality),
    scuffs: scaleInstancedClutterCount(22, quality),
  });

  // Only a sliver of cool white from far end + subtle ambient
  const farSlit = new THREE.SpotLight(0xd4e8f5, 7.2, 10.5, Math.PI / 4.2, 0.5, 1.4);
  farSlit.position.set(0.3, 2.2, -3.9);
  farSlit.target.position.set(0, 0.3, 1.2);
  farSlit.castShadow = true;
  const nearDim = new THREE.PointLight(0x3a6b5f, 0.9, 5, 1.8);
  nearDim.position.set(0, 1.6, 3.2);
  const hemi = new THREE.HemisphereLight(0x283238, 0x0e0f10, 0.34);
  group.add(farSlit, farSlit.target, nearDim, hemi);

  return {
    group,
    backgroundColor: 0x070809,
    fogColor: 0x0a0b0c,
    baseFogDensity: 0.055,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.3,
    pickables: [],
    animate: () => {},
  };
}

/** Z09: B2 Listening Room (6 x 5 x 2.8m) — 8 spinning reel-to-reel machines, split green/warm light */
export function buildZ09(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 6.0;
  const d = 5.0;
  const h = 2.8;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.acousticFoam,
      westMat: mats.concrete,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.acousticFoam,
    }),
  );

  // North wall console + 8 reel-to-reel tape machines (2 rows x 4 columns)
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.78, 0.75), mats.darkMetal);
  consoleBase.userData.isSolidObstacle = true;
  consoleBase.userData.colliderHalfSize = [2.6, 0.4];
  consoleBase.position.set(0, 0.39, -d / 2 + 0.45);
  consoleBase.castShadow = true;
  group.add(consoleBase);

  const allReels: THREE.Mesh[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const { group: rGroup, reels } = createReelToReel(mats);
      rGroup.position.set(-1.95 + col * 1.3, 0.78 + row * 0.82, -d / 2 + 0.36);
      group.add(rGroup);
      allReels.push(...reels);
    }
  }

  // East wall: Anatomical cochlea spiral line drawing (pure geometry torus spiral, zero text)
  const cochlea = new THREE.Group();
  cochlea.position.set(w / 2 - 0.04, 1.55, -0.3);
  cochlea.rotation.y = -Math.PI / 2;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.03), mats.paper);
  const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 18, Math.PI * 1.65), mats.darkMetal);
  spiral.position.z = 0.02;
  const innerSpiral = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 14, Math.PI * 1.5), mats.darkMetal);
  innerSpiral.position.set(0.03, 0, 0.02);
  cochlea.add(frame, spiral, innerSpiral);
  group.add(cochlea);

  // South wall: Large fogged observation window onto archive + half-open door
  const obsWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.09), mats.glassBlock);
  obsWin.position.set(0.7, 1.55, d / 2 - 0.05);
  const door = createDoorAssembly(mats, { style: 'wooden', ajarAngle: 0.35 });
  door.rotation.y = Math.PI;
  door.position.set(-1.9, 0, d / 2 - 0.05);
  group.add(obsWin, door);

  // West wall: Oscilloscope with green wave + 3 directional mic stands + desk lamp warm fill
  const osc = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), mats.darkMetal);
  osc.position.set(-w / 2 + 0.42, 1.0, 0.1);
  const oscScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.24),
    new THREE.MeshBasicMaterial({ color: 0x45d18c }),
  );
  oscScreen.rotation.y = Math.PI / 2;
  oscScreen.position.set(-w / 2 + 0.7, 1.04, 0.1);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 2.8), mats.darkMetal);
  desk.position.set(-w / 2 + 0.45, 0.39, 0.1);
  group.add(desk, osc, oscScreen);

  for (let m = 0; m < 3; m++) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.45, 6), mats.darkMetal);
    stand.position.set(-1.7, 0.725, -0.9 + m * 0.75);
    const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.11, 4, 8), mats.rustedMetal);
    mic.rotation.z = Math.PI / 2;
    mic.position.set(-1.62, 1.45, -0.9 + m * 0.75);
    group.add(stand, mic);
  }

  // R14: headphone-rack silhouette hook rail on the east wall beside the console,
  // and a short cable bundle along the console rear raceway. No headphone models
  // are added; reels, oscilloscope, mic stands, window and the reel spin loop keep
  // their existing setup untouched.
  const z09Rail = createHookRail(mats, 1.0);
  z09Rail.name = 'z09_hook_rail_01';
  z09Rail.rotation.y = -Math.PI / 2;
  z09Rail.position.set(w / 2 - 0.02, 1.6, -1.4);
  group.add(z09Rail);

  const z09Bundle = createCableBundle(mats, 1.6);
  z09Bundle.name = 'z09_cable_bundle_01';
  z09Bundle.position.set(0, h - 0.22, -d / 2 + 0.12);
  group.add(z09Bundle);

  // R15 fixed-scale fill: west-wall junction box, a second console-side cable
  // run along the west desk, a two-case equipment stack in the free SE corner
  // and a narrow east-wall shelf. Reels, oscilloscope, mic stands, observation
  // window and the reel spin animation keep their existing setup.
  const z09Junction = createJunctionBox(mats, 911);
  z09Junction.name = 'z09_junction_box_01';
  z09Junction.rotation.y = Math.PI / 2;
  z09Junction.position.set(-w / 2 + 0.07, 1.55, 1.45);
  group.add(z09Junction);

  const z09Bundle2 = createCableBundle(mats, 1.6);
  z09Bundle2.name = 'z09_cable_bundle_02';
  z09Bundle2.rotation.y = Math.PI / 2;
  z09Bundle2.position.set(-w / 2 + 0.1, 1.18, 0.1);
  group.add(z09Bundle2);

  const z09CaseStack = createCrateStack(mats, 912, 2);
  z09CaseStack.name = 'z09_crate_stack_01';
  z09CaseStack.position.set(2.35, 0, 1.75);
  group.add(z09CaseStack);

  const z09Shelf = createWallShelf(mats, 913, 1.0);
  z09Shelf.name = 'z09_wall_shelf_01';
  z09Shelf.rotation.y = -Math.PI / 2;
  z09Shelf.position.set(w / 2 - 0.03, 1.72, 1.55);
  group.add(z09Shelf);

  addInstancedZoneClutter(group, mats, { minX: -2.2, maxX: 2.4, minZ: -1.6, maxZ: 1.8 }, 909, {
    papers: scaleInstancedClutterCount(42, quality),
    rubble: scaleInstancedClutterCount(24, quality),
    scuffs: scaleInstancedClutterCount(24, quality),
  });

  // Split lighting: Green instrument monitor glow + warm desk lamp cutting room in half
  const greenKey = new THREE.PointLight(0x42c985, 5.2, 8.5, 1.6);
  greenKey.position.set(0.4, 1.85, -1.5);
  greenKey.castShadow = true;
  const warmFill = new THREE.PointLight(0xffb85c, 3.8, 7.2, 1.65);
  warmFill.position.set(-2.1, 1.35, 0.8);
  const hemi = new THREE.HemisphereLight(0x284038, 0x161412, 0.35);
  group.add(greenKey, warmFill, hemi);

  return {
    group,
    backgroundColor: 0x090c0b,
    fogColor: 0x0b100e,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed, delta) => {
      allReels.forEach((r, idx) => {
        r.rotation.y += delta * (idx % 2 === 0 ? 0.85 : 0.62);
      });
      greenKey.intensity = 5.0 + Math.sin(elapsed * 4.0) * 0.2;
    },
  };
}

/** Z10: B2→B3 Cage Freight Lift & Shaft (2.4 x 2.0m car + deep shaft) */
export function buildZ10(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 4.6;
  const d = 8.4;
  const h = 4.2;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // Lift cage car centered at z = -1.6
  const car = new THREE.Group();
  car.position.set(0, 0, -1.6);
  const carFloor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 2.0), mats.steelBlast);
  carFloor.position.y = 0.04;
  const carBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.55, 0.08), mats.steelBlast);
  carBack.position.set(0, 1.3, -1.0);
  const carLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 2.0), mats.steelBlast);
  carLeft.position.set(-1.2, 1.3, 0);
  const carRight = carLeft.clone();
  carRight.position.x = 1.2;
  const carRoof = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.1, 2.04), mats.darkMetal);
  carRoof.position.set(0, 2.6, 0);
  car.add(carFloor, carBack, carLeft, carRight, carRoof);

  // Half-open wire-mesh rusted collapsible grille gate at front of car (z = +1.0)
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.45, 0.035), mats.rustedMetal);
    bar.position.set(-1.05 + i * 0.19, 1.28, 1.0);
    car.add(bar);
  }

  // Yellow explosion-proof ceiling bulb inside car
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  );
  bulb.position.set(0, 2.42, 0);
  car.add(bulb);

  // 4-floor button panel (B2 lit red, rest dead)
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.2), mats.darkMetal);
  panel.position.set(1.13, 1.32, 0.4);
  car.add(panel);
  for (let i = 0; i < 4; i++) {
    const isB2 = i === 1;
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10),
      new THREE.MeshStandardMaterial({
        color: isB2 ? 0xff3b30 : 0x3b3e42,
        emissive: isB2 ? 0xff3b30 : 0x000000,
        emissiveIntensity: isB2 ? 2.4 : 0,
      }),
    );
    btn.rotation.z = Math.PI / 2;
    btn.position.set(1.1, 1.44 - i * 0.08, 0.4);
    car.add(btn);
  }
  group.add(car);

  // Shaft guide rails & counterweight ropes behind car
  for (const gx of [-1.45, 1.45]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 7.5, 0.1), mats.rustedMetal);
    rail.position.set(gx, 1.2, -2.85);
    group.add(rail);
  }
  for (const rx of [-0.25, 0.25]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 7.5, 6), mats.darkMetal);
    rope.position.set(rx, 1.5, -1.6);
    group.add(rope);
  }

  // Extinguisher + toolbox on landing apron
  const ext = createFireExtinguisher(mats);
  ext.position.set(-1.85, 0, 1.5);
  const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), mats.redValve);
  toolbox.position.set(1.45, 0.11, 1.8);
  toolbox.rotation.y = -0.35;
  group.add(ext, toolbox);

  // R13-C: overhead cable tray along the shaft depth, kept high off the car
  // travel envelope; one cable spool in an apron corner, clear of the car gate.
  const z10Tray = createCableTray(mats, 6.4);
  z10Tray.name = 'z10_cable_tray_01';
  z10Tray.rotation.y = Math.PI / 2;
  z10Tray.position.set(-1.55, h - 0.18, -0.4);
  group.add(z10Tray);

  const z10Spool = createCableSpool(mats, 31);
  z10Spool.name = 'z10_cable_spool_01';
  z10Spool.position.set(1.5, 0, 2.9);
  z10Spool.rotation.y = 0.35;
  group.add(z10Spool);

  // R15 fixed-scale fill: west-wall shaft cable run, east-wall landing junction
  // box and a low case stack in the free SW landing corner. The car envelope,
  // guide rails, ropes, grille gate and landing extinguisher stay clear.
  const z10Bundle = createCableBundle(mats, 3.0);
  z10Bundle.name = 'z10_cable_bundle_01';
  z10Bundle.rotation.y = Math.PI / 2;
  z10Bundle.position.set(-w / 2 + 0.08, 2.5, 0.4);
  group.add(z10Bundle);

  const z10Junction = createJunctionBox(mats, 1011);
  z10Junction.name = 'z10_junction_box_01';
  z10Junction.rotation.y = -Math.PI / 2;
  z10Junction.position.set(w / 2 - 0.07, 1.5, 2.2);
  group.add(z10Junction);

  const z10CaseStack = createCrateStack(mats, 1012, 2);
  z10CaseStack.name = 'z10_crate_stack_01';
  z10CaseStack.position.set(-1.72, 0, 3.1);
  group.add(z10CaseStack);

  addInstancedZoneClutter(group, mats, { minX: -2.0, maxX: 2.0, minZ: 0.4, maxZ: 3.6 }, 1010, {
    papers: scaleInstancedClutterCount(24, quality),
    rubble: scaleInstancedClutterCount(48, quality),
    scuffs: scaleInstancedClutterCount(28, quality),
  });

  const carWarm = new THREE.PointLight(0xffb84d, 6.2, 9.5, 1.5);
  carWarm.position.set(0, 2.25, -1.6);
  carWarm.castShadow = true;
  const deepRed = new THREE.PointLight(0xff3b30, 3.6, 8.0, 1.6);
  deepRed.position.set(0, -1.8, -2.2);
  const hemi = new THREE.HemisphereLight(0x3a362e, 0x161212, 0.36);
  group.add(carWarm, deepRed, hemi);

  return {
    group,
    backgroundColor: 0x0a0a0c,
    fogColor: 0x0d0c0d,
    baseFogDensity: 0.058,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.34,
    pickables: [],
    animate: (elapsed) => {
      carWarm.intensity = 6.0 + Math.sin(elapsed * 5.2) * 0.18;
    },
  };
}

/** Z11: B3 Surveillance Corridor (30 x 3.0 x 3.4m) — 8 Giant Wall Eyeballs sweeping 45° blue-white cones */
export function buildZ11(
  mats: LabMaterialLibrary,
  quality: QualityPreset = 'high',
  reducedMotion?: boolean,
): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 30.0;
  const w = 3.0;
  const h = 3.4;

  group.add(
    buildRoomShell({
      width: len,
      depth: w,
      height: h,
      northMat: mats.concreteBlue,
      southMat: mats.concreteBlue,
      eastMat: mats.steelBlast,
      westMat: mats.concreteBlue,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concreteBlue,
    }),
  );

  // Red floor warning line down the center
  const redLine = new THREE.Mesh(
    new THREE.PlaneGeometry(len - 0.8, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xa82f28, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  redLine.rotation.x = -Math.PI / 2;
  redLine.position.y = 0.012;
  group.add(redLine);

  // Continuous horizontal wall conduit routed cleanly above door lintels
  for (const zs of [-1, 1]) {
    const conduit = new THREE.Mesh(new THREE.BoxGeometry(len - 0.4, 0.08, 0.08), mats.darkMetal);
    conduit.position.set(0, 2.48, (zs * w) / 2 - zs * 0.05);
    group.add(conduit);
  }

  // 8 Giant 0.5m eyeballs embedded every 4m (4 north, 4 south) with sweeping cones
  const eyeballs: { eyeBall: THREE.Group; phase: number; baseY: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const x = -10.0 + i * 6.5;
    const northEye = createWallEyeball(mats, 1);
    northEye.group.position.set(x, 2.15, -w / 2 + 0.04);
    group.add(northEye.group);
    eyeballs.push({ eyeBall: northEye.eyeBall, phase: i * 1.1, baseY: 0 });

    const southEye = createWallEyeball(mats, -1);
    southEye.group.position.set(x + 3.0, 2.15, w / 2 - 0.04);
    group.add(southEye.group);
    eyeballs.push({ eyeBall: southEye.eyeBall, phase: i * 1.1 + 1.7, baseY: 0 });
  }

  // Mid-corridor acoustic side door to Z13 monitoring centre (north wall)
  const sideDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0x8cc0e8 });
  sideDoor.position.set(0.2, 0, -w / 2 + 0.05);
  group.add(sideDoor);

  // Far east twin airlock door to Z14
  const endAirlock = createDoorAssembly(mats, { style: 'airlock', width: 1.4, height: 2.25 });
  endAirlock.rotation.y = -Math.PI / 2;
  endAirlock.position.set(len / 2 - 0.06, 0, 0);
  group.add(endAirlock);

  // Dark alcove recesses on south wall
  for (const ax of [-8.0, 4.0]) {
    const alcove = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.45, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x050608 }),
    );
    alcove.position.set(ax, 1.22, w / 2 - 0.04);
    group.add(alcove);
  }

  // Ceiling cable trays & 4 explosion-proof lamps (2 lit)
  const tray = new THREE.Mesh(new THREE.BoxGeometry(len - 0.6, 0.08, 0.52), mats.darkMetal);
  tray.position.set(0, h - 0.24, 0);
  group.add(tray);

  // R13-C: routed overhead cable tray along the corridor axis; eyeballs, cones
  // and the existing glassware cluster are untouched.
  const z11Tray = createCableTray(mats, len - 1.0);
  z11Tray.name = 'z11_cable_tray_01';
  z11Tray.position.set(0, h - 0.18, 0.55);
  group.add(z11Tray);

  for (let i = 0; i < 4; i++) {
    const lit = i === 0 || i === 2;
    const t8 = createT8Fixture(mats, lit, 0xaad4f5);
    t8.group.position.set(-10.5 + i * 7.0, h - 0.1, 0);
    group.add(t8.group);
  }

  addInstancedZoneClutter(group, mats, { minX: -14.0, maxX: 14.0, minZ: -1.25, maxZ: 1.25 }, 1111, {
    papers: scaleInstancedClutterCount(26, quality),
    rubble: scaleInstancedClutterCount(64, quality),
    scuffs: scaleInstancedClutterCount(38, quality),
    tint: 0x52616e,
  });

  const dust = createFloatingDust(mats, { minX: -14, maxX: 14, minY: 0.3, maxY: 3.1, minZ: -1.3, maxZ: 1.3 }, 150, 1112, {
    color: 0xc9e4fa,
  });
  group.add(dust);

  // Z11 aberrant: Gongzhan (eye) stands in the south-wall dark alcove, off the red center line.
  const gongzhan = createCreature('gongzhan', mats, { quality, reducedMotion });
  gongzhan.group.position.set(-8.0, 0, 1.12);
  gongzhan.group.rotation.y = Math.PI + 0.18;
  group.add(gongzhan.group);

  // Sparse cheap dressing, tier-gated by quality: kept to the north wall / west
  // end, off the red center line, the side door, eyeballs and the gongzhan alcove.
  const z11Tier = getQualityProfile(quality).detailTier;
  const z11Streak = createDripStreak(mats, 1131);
  z11Streak.position.set(-6.5, 1.5, -w / 2 + 0.012);
  group.add(z11Streak);
  if (z11Tier >= 2) {
    const z11Cloth = createDustCloth(mats, 1132);
    z11Cloth.position.set(-12.5, 0, -0.6);
    group.add(z11Cloth);
  }
  if (z11Tier >= 3) {
    const z11Glass = createGlasswareCluster(mats, 1133);
    z11Glass.position.set(-13.6, 0, 0.7);
    group.add(z11Glass);
  }

  // Cool sweeping point lights along corridor
  const blueLights: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i++) {
    const pl = new THREE.PointLight(0x9bc8eb, 5.4, 13, 1.5);
    pl.position.set(-9.5 + i * 9.5, 2.2, 0);
    group.add(pl);
    blueLights.push(pl);
  }
  const hemi = new THREE.HemisphereLight(0x3c5269, 0x10141a, 0.38);
  group.add(hemi);

  return {
    group,
    backgroundColor: 0x080c10,
    fogColor: 0x0b1117,
    baseFogDensity: 0.06,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.34,
    pickables: [],
    creatureTargets: [
      { id: 'creature-gongzhan', zoneId: 'Z11', label: '眼龔瞻', group: gongzhan.group },
    ],
    animate: (elapsed, delta) => {
      // ±20 degree periodic eye sweep (~0.35 rad)
      eyeballs.forEach(({ eyeBall, phase }) => {
        eyeBall.rotation.y = Math.sin(elapsed * 1.45 + phase) * 0.35;
        eyeBall.rotation.x = Math.cos(elapsed * 0.9 + phase) * 0.12;
      });
      blueLights.forEach((pl, i) => {
        pl.position.z = Math.sin(elapsed * 1.45 + i * 1.2) * 0.85;
      });
      gongzhan.tick(elapsed, delta);
    },
  };
}

/** Z12: B3 Dark Alcove off Corridor (2.0 x 2.0 x 2.6m) with 30cm hard-edge blue-white band */
export function buildZ12(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 2.0;
  const d = 2.0;
  const h = 2.6;

  // 3 closed walls + open north side looking out into a slice of B3 corridor
  const shell = new THREE.Group();
  shell.userData.isRoomShell = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d + 4.0), mats.epoxyFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -1.0;
  floor.receiveShadow = true;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d + 4.0), mats.concreteBlue);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, h, -1.0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.concreteBlue);
  back.rotation.y = Math.PI;
  back.position.set(0, h / 2, d / 2);
  back.userData.isRoomShell = true;
  back.userData.wallSide = 'south';
  back.userData.wallSpan = w;
  back.userData.wallHeight = h;
  back.userData.wallCoord = d / 2;

  const north = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.concreteBlue);
  north.position.set(0, h / 2, -d / 2);
  north.receiveShadow = true;
  north.userData.isRoomShell = true;
  north.userData.wallSide = 'north';
  north.userData.wallSpan = w;
  north.userData.wallHeight = h;
  north.userData.wallCoord = -d / 2;

  const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mats.concreteBlue);
  left.rotation.y = Math.PI / 2;
  left.position.set(-w / 2, h / 2, 0);
  left.userData.isRoomShell = true;
  left.userData.wallSide = 'west';
  left.userData.wallSpan = d;
  left.userData.wallHeight = h;
  left.userData.wallCoord = -w / 2;

  const right = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mats.concreteBlue);
  right.rotation.y = -Math.PI / 2;
  right.position.set(w / 2, h / 2, 0);
  right.userData.isRoomShell = true;
  right.userData.wallSide = 'east';
  right.userData.wallSpan = d;
  right.userData.wallHeight = h;
  right.userData.wallCoord = w / 2;

  // Corridor far wall visible outside the alcove when portal is closed (hides when opening onto real Z11!)
  const farCorridorWall = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 3.4), mats.concreteBlue);
  farCorridorWall.position.set(0, 1.7, -3.5);
  farCorridorWall.userData.isPortalOccluder = true;
  shell.add(floor, ceil, north, back, left, right, farCorridorWall);
  group.add(shell);

  // Opened breaker box with swung-aside metal lid on east wall
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.44), mats.darkMetal);
  box.position.set(w / 2 - 0.08, 1.38, 0.22);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.44), mats.rustedMetal);
  lid.position.set(w / 2 - 0.34, 1.38, 0.56);
  lid.rotation.y = -0.85;
  group.add(box, lid);

  // Extinguisher + steel tool case + old torch
  const ext = createFireExtinguisher(mats);
  ext.position.set(-0.72, 0, 0.68);
  const toolCase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), mats.rustedMetal);
  toolCase.position.set(0.56, 0.11, 0.65);
  toolCase.rotation.y = 0.22;
  group.add(ext, toolCase);

  // 30cm hard-edge blue-white light band slicing into alcove entrance
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(w, 0.45),
    new THREE.MeshBasicMaterial({
      color: 0xaad6f7,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  band.rotation.x = -Math.PI / 2;
  band.position.set(0, 0.015, -0.82);
  group.add(band);

  // R15 fixed-scale fill: atmosphere decals only — a back-wall crack and a low
  // west-wall drip streak. The alcove keeps its blackout; no identifiable
  // furniture or floor-standing piece is added.
  const z12Crack = createWallCrack(mats, 1221);
  z12Crack.name = 'z12_wall_crack_01';
  z12Crack.userData.mountOrigin = 'wall-face';
  z12Crack.position.set(-0.35, 0.62, d / 2 - 0.012);
  group.add(z12Crack);

  const z12Streak = createDripStreak(mats, 1222);
  z12Streak.name = 'z12_drip_streak_01';
  z12Streak.userData.mountOrigin = 'wall-face';
  z12Streak.rotation.y = Math.PI / 2;
  z12Streak.position.set(-w / 2 + 0.012, 1.35, 0.3);
  group.add(z12Streak);

  addInstancedZoneClutter(group, mats, { minX: -0.85, maxX: 0.85, minZ: -0.9, maxZ: 0.85 }, 1212, {
    papers: scaleInstancedClutterCount(14, quality),
    rubble: scaleInstancedClutterCount(52, quality),
    scuffs: scaleInstancedClutterCount(22, quality),
  });

  // Sweeping corridor spotlight outside alcove
  const sweepSpot = new THREE.SpotLight(0xaad4f5, 9.5, 10, Math.PI / 4.5, 0.15, 1.4);
  sweepSpot.position.set(-1.5, 2.5, -2.6);
  sweepSpot.target.position.set(0.0, 0.0, -0.9);
  sweepSpot.castShadow = true;
  const hemi = new THREE.HemisphereLight(0x283847, 0x0a0c0f, 0.24);
  group.add(sweepSpot, sweepSpot.target, hemi);

  return {
    group,
    backgroundColor: 0x05070a,
    fogColor: 0x070a0e,
    baseFogDensity: 0.05,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.25,
    pickables: [],
    animate: (elapsed) => {
      sweepSpot.target.position.x = Math.sin(elapsed * 1.1) * 1.4;
      band.position.z = -0.82 + Math.sin(elapsed * 1.1) * 0.14;
    },
  };
}

/** Z13: B3 Monitoring Centre (8 x 6 x 3.0m) — 4x3 CRT monitor wall, sticky notes wall, hollowed lens easter egg */
export function buildZ13(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 8.0;
  const d = 6.0;
  const h = 3.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.acousticFoam,
      southMat: mats.acousticFoam,
      eastMat: mats.stickyWall,
      westMat: mats.acousticFoam,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // West wall: 4x3 = 12 beige CRT monitors in heavy steel rack
  const beigeMat = new THREE.MeshStandardMaterial({ color: 0xa69d88, roughness: 0.72, metalness: 0.1 });
  const offScreenMat = new THREE.MeshStandardMaterial({ color: 0x12161a, roughness: 0.25, metalness: 0.2 });
  const crtScreens: THREE.Mesh[] = [];

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const crt = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.72), beigeMat);
      const isCorridor = idx === 5 || idx === 6;
      const isStatic = idx === 1 || idx === 4 || idx === 7 || idx === 9 || idx === 10;
      const sMat = isCorridor ? mats.crtCorridor : isStatic ? mats.crtStatic : offScreenMat;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), sMat);
      screen.rotation.y = Math.PI / 2;
      screen.position.x = 0.276;
      crt.add(box, screen);
      crt.position.set(-w / 2 + 0.45, 1.05 + row * 0.64, -1.35 + col * 0.9);
      group.add(crt);
      if (isStatic) crtScreens.push(screen);
    }
  }

  // Long operator console + 3 office chairs + stacked tapes + coffee cups
  const consoleDesk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.76, 4.4), mats.darkMetal);
  consoleDesk.userData.isSolidObstacle = true;
  consoleDesk.userData.colliderHalfSize = [0.48, 2.2];
  consoleDesk.position.set(-2.35, 0.38, 0);
  consoleDesk.castShadow = true;
  group.add(consoleDesk);

  for (let i = 0; i < 3; i++) {
    const chair = new THREE.Group();
    chair.userData.isSolidObstacle = true;
    chair.userData.colliderHalfSize = [0.26, 0.26];
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.26, 0.42, 6), mats.darkMetal);
    base.position.y = 0.21;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), mats.leatherOld);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.44), mats.leatherOld);
    back.position.set(0.22, 0.68, 0);
    chair.add(base, seat, back);
    chair.position.set(-1.35 + (i % 2) * 0.25, 0, -1.25 + i * 1.25);
    chair.rotation.y = (i - 1) * 0.35;
    addContactShadow(chair, mats, 0.65, 0.65, 0.45);
    group.add(chair);
  }

  // North acoustic door + hollowed-out camera lens hanging beside monitor
  const door = createDoorAssembly(mats, { style: 'steel', slitColor: 0x99c6e8 });
  door.position.set(0.8, 0, -d / 2 + 0.05);
  const hollowLens = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 8, 14), mats.darkMetal);
  hollowLens.position.set(1.8, 1.55, -d / 2 + 0.14);
  group.add(door, hollowLens);

  // Overhead fixtures (1 lit, 1 dead)
  const t1 = createT8Fixture(mats, true, 0xbcd8ed);
  t1.group.position.set(1.4, h - 0.08, 0);
  const t2 = createT8Fixture(mats, false);
  t2.group.position.set(-1.6, h - 0.08, 0);
  group.add(t1.group, t2.group);

  // R13-C: overhead cable tray along the console row; a vent grille on the
  // blank south acoustic wall. CRT count and configuration are unchanged.
  const z13Tray = createCableTray(mats, 4.4);
  z13Tray.name = 'z13_cable_tray_01';
  z13Tray.position.set(-1.4, h - 0.18, 0);
  group.add(z13Tray);

  const z13Vent = createVentGrille(mats, 0.9, 0.45);
  z13Vent.name = 'z13_vent_grille_01';
  z13Vent.position.set(2.4, 2.1, d / 2 - 0.03);
  z13Vent.rotation.y = Math.PI;
  group.add(z13Vent);

  // R15 fixed-scale fill: bundle under the north tray, east-wall junction box,
  // a supply cart in the free NE quadrant and a narrow east-wall shelf. The
  // 4x3 CRT wall, operator console, three chairs and static-glow loop are kept.
  const z13Bundle = createCableBundle(mats, 3.6);
  z13Bundle.name = 'z13_cable_bundle_01';
  z13Bundle.position.set(-1.4, h - 0.32, 0);
  group.add(z13Bundle);

  const z13Junction = createJunctionBox(mats, 1311);
  z13Junction.name = 'z13_junction_box_01';
  z13Junction.rotation.y = -Math.PI / 2;
  z13Junction.position.set(w / 2 - 0.07, 1.6, 1.6);
  group.add(z13Junction);

  const z13Cart = createSupplyCart(mats);
  z13Cart.name = 'z13_supply_cart_01';
  z13Cart.position.set(2.9, 0, -1.9);
  z13Cart.rotation.y = Math.PI / 2;
  group.add(z13Cart);

  const z13Shelf = createWallShelf(mats, 1312, 1.0);
  z13Shelf.name = 'z13_wall_shelf_01';
  z13Shelf.rotation.y = -Math.PI / 2;
  z13Shelf.position.set(w / 2 - 0.03, 1.95, -1.5);
  group.add(z13Shelf);

  addInstancedZoneClutter(group, mats, { minX: -1.5, maxX: 3.4, minZ: -2.5, maxZ: 2.5 }, 1313, {
    papers: scaleInstancedClutterCount(55, quality),
    rubble: scaleInstancedClutterCount(34, quality),
    scuffs: scaleInstancedClutterCount(30, quality),
  });

  // CRT blue-white glow sweeping console height
  const crtGlow = new THREE.PointLight(0x8bc2eb, 6.2, 10.5, 1.5);
  crtGlow.position.set(-2.4, 1.6, 0);
  crtGlow.castShadow = true;
  const ceilingDim = new THREE.PointLight(0x9ab3c7, 2.2, 8, 1.7);
  ceilingDim.position.set(1.4, 2.7, 0);
  const hemi = new THREE.HemisphereLight(0x364a5e, 0x11151a, 0.34);
  group.add(crtGlow, ceilingDim, hemi);

  return {
    group,
    backgroundColor: 0x070a0e,
    fogColor: 0x0a0e14,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    animate: (elapsed) => {
      crtGlow.intensity = 5.9 + Math.sin(elapsed * 18) * 0.25 + Math.cos(elapsed * 7) * 0.15;
      crtScreens.forEach((s, i) => {
        const m = s.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 0.85 + Math.sin(elapsed * 24 + i * 2) * 0.22;
      });
    },
  };
}
