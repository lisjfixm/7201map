import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createAmberReagentRow,
  createBoiler,
  createCableBundle,
  createCableTray,
  createConsoleDesk,
  createCrateStack,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createFloorMouth,
  createGlasswareRack,
  createInsulatedPipe,
  createJunctionBox,
  createOilDrum,
  createPressureGauge,
  createReagentShelf,
  createSensorySculpture,
  createSpecimenJar,
  createStainlessBench,
  createT8Fixture,
  createValveHandwheel,
  createWallShelf,
  createWasteBin,
} from '../props';
import type { BuiltZoneResult } from './types';
import { createCreature } from '../creatures';
import {
  createDripStreak,
  createDustCloth,
  createGlasswareCluster,
  createPaperStack,
  createReflectivePuddle,
  createWallCrack,
} from '../detailDressing';
import { getQualityProfile, scaleInstancedClutterCount, type QualityPreset } from '../qualityConfig';

/** Z14: B3→B4 Double Airlock Transition Chamber (2.7 x 3.3 x 2.8m) */
export function buildZ14(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 2.7;
  const d = 3.3;
  const h = 2.8;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.steelBlast,
      southMat: mats.steelBlast,
      eastMat: mats.steelBlast,
      westMat: mats.steelBlast,
      floorMat: mats.steelGrating,
      ceilingMat: mats.darkMetal,
    }),
  );

  // Inner & outer twin heavy airlock doors with circular portholes
  const innerDoor = createDoorAssembly(mats, { style: 'airlock', width: 1.35, height: 2.2 });
  innerDoor.position.set(0, 0, -d / 2 + 0.06);
  const outerDoor = createDoorAssembly(mats, { style: 'airlock', width: 1.35, height: 2.2 });
  outerDoor.rotation.y = Math.PI;
  outerDoor.position.set(0, 0, d / 2 - 0.06);
  group.add(innerDoor, outerDoor);

  // Yellow-black hazard frame on floor
  const frameStrip = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.96, 4), mats.hazardYellow);
  frameStrip.rotation.x = -Math.PI / 2;
  frameStrip.rotation.z = Math.PI / 4;
  frameStrip.position.y = 0.015;
  group.add(frameStrip);

  // 6 mist ring nozzles on side walls + eyewash station + drooping protective suit
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const nozzle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), mats.oldMirror);
      nozzle.rotation.y = Math.PI / 2;
      nozzle.position.set(side * (w / 2 - 0.06), 0.7 + i * 0.65, -0.55 + i * 0.45);
      group.add(nozzle);
    }
  }
  const suit = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 8), mats.hazardYellow);
  suit.position.set(w / 2 - 0.18, 1.25, 0.45);
  const ext = createFireExtinguisher(mats);
  ext.position.set(-w / 2 + 0.22, 0, 0.65);
  group.add(suit, ext);

  // R12 wall-mounted pressure gauge (west) and valve handwheel (east) seated on
  // the airlock shell, clear of the ring nozzles, protective suit and extinguisher.
  const airlockGauge = createPressureGauge(mats);
  airlockGauge.position.set(-w / 2 + 0.07, 1.55, -0.25);
  airlockGauge.rotation.y = Math.PI / 2;
  group.add(airlockGauge);

  const airlockWheel = createValveHandwheel(mats);
  airlockWheel.position.set(w / 2 - 0.09, 1.35, 0.85);
  airlockWheel.rotation.y = -Math.PI / 2;
  group.add(airlockWheel);

  // R15 fixed-scale fill: one junction box on each side wall beside the twin
  // doors, plus a short overhead cable run. The two airlock door leaves, ring
  // nozzles, protective suit, extinguisher and ground-hugging mist keep their
  // existing paths untouched.
  const z14JunctionWest = createJunctionBox(mats, 1411);
  z14JunctionWest.name = 'z14_junction_box_01';
  z14JunctionWest.rotation.y = Math.PI / 2;
  z14JunctionWest.position.set(-w / 2 + 0.07, 1.15, 1.15);
  group.add(z14JunctionWest);

  const z14JunctionEast = createJunctionBox(mats, 1412);
  z14JunctionEast.name = 'z14_junction_box_02';
  z14JunctionEast.rotation.y = -Math.PI / 2;
  z14JunctionEast.position.set(w / 2 - 0.07, 1.7, -0.9);
  group.add(z14JunctionEast);

  const z14Bundle = createCableBundle(mats, 1.6);
  z14Bundle.name = 'z14_cable_bundle_01';
  z14Bundle.position.set(0, h - 0.2, 0);
  group.add(z14Bundle);

  // Overhead cool explosion-proof lamp
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 0.16, 10),
    new THREE.MeshBasicMaterial({ color: 0xe3f2f0 }),
  );
  lamp.position.set(0, h - 0.12, 0);
  group.add(lamp);

  // Rolling ground-hugging white sterilization mist
  const mist = createFloatingDust(mats, { minX: -1.0, maxX: 1.0, minY: 0.08, maxY: 0.85, minZ: -1.3, maxZ: 1.3 }, 95, 1414, {
    isMist: true,
    size: 1.45,
    opacity: 0.44,
    color: 0xdbe6e3,
  });
  group.add(mist);

  const key = new THREE.PointLight(0xd9efec, 6.2, 7.5, 1.4);
  key.position.set(0, h - 0.25, 0);
  key.castShadow = true;
  const hemi = new THREE.HemisphereLight(0x4a615d, 0x141a19, 0.42);
  group.add(key, hemi);

  return {
    group,
    backgroundColor: 0x0c1110,
    fogColor: 0x161f1e,
    baseFogDensity: 0.062,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.36,
    pickables: [],
    animate: (elapsed) => {
      mist.position.x = Math.sin(elapsed * 0.7) * 0.12;
      mist.position.y = Math.cos(elapsed * 0.9) * 0.04;
    },
  };
}

/** Z15: B4 Reagent Store Main Hall (18 x 12 x 5.0m) — Nose Level: 6 shelf rows & 3 odour-masking mist zones */
export function buildZ15(
  mats: LabMaterialLibrary,
  quality: QualityPreset = 'high',
  reducedMotion?: boolean,
): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 18.0;
  const d = 12.0;
  const h = 5.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.whiteLabTile,
      southMat: mats.whiteLabTile,
      eastMat: mats.whiteLabTile,
      westMat: mats.whiteLabTile,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // 6 rows of 4-tier reagent shelves (2 units deep per row)
  for (let row = 0; row < 6; row++) {
    const sx = -6.2 + row * 2.2;
    for (const sz of [-3.2, 2.2]) {
      const shelf = createReagentShelf(mats, 1500 + row * 17 + (sz > 0 ? 5 : 0));
      shelf.rotation.y = Math.PI / 2;
      shelf.position.set(sx, 0, sz);
      group.add(shelf);
    }
  }

  // 3 Floor odour-masking mist machines + graphic boundary plaques + tipped amber drum
  const mistClusters: THREE.Points[] = [];
  const mistCoords: [number, number][] = [
    [-4.2, -0.4],
    [0.2, 0.2],
    [4.4, -0.3],
  ];
  mistCoords.forEach(([mx, mz], idx) => {
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.42), mats.darkMetal);
    machine.position.set(mx, 0.18, mz);
    const plaqueStand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, 0.04), mats.hazardYellow);
    plaqueStand.position.set(mx + 0.65, 0.375, mz + 0.45);
    group.add(machine, plaqueStand);

    const cloud = createFloatingDust(
      mats,
      { minX: mx - 1.6, maxX: mx + 1.6, minY: 0.05, maxY: 0.48, minZ: mz - 1.5, maxZ: mz + 1.5 },
      55,
      1520 + idx,
      { isMist: true, size: 1.75, opacity: 0.42, color: 0xdae8e3 },
    );
    group.add(cloud);
    mistClusters.push(cloud);
  });

  // Tipped amber reagent drum near middle mist zone
  const tipped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.56, 12), mats.amberPlastic);
  tipped.rotation.z = Math.PI / 2;
  tipped.rotation.y = 0.52;
  tipped.position.set(-0.9, 0.18, 0.65);
  group.add(tipped);

  // R12 shared lab furniture: two-tier glassware rack against the west side and
  // an amber reagent row along the south wall, clear of shelves, mist machines,
  // the two sliding doors and the qixun standing position.
  const z15Rack = createGlasswareRack(mats, 21);
  z15Rack.position.set(-3.8, 0, d / 2 - 0.35);
  group.add(z15Rack);

  const z15Row = createAmberReagentRow(mats, 23);
  z15Row.position.set(1.7, 0, d / 2 - 0.32);
  group.add(z15Row);

  // East wall: 2 stainless sliding doors (to Z16 prep room & Z17 cold store)
  const slidePrep = createDoorAssembly(mats, { style: 'sliding', width: 1.4, height: 2.2, slitColor: 0x8ce0c4 });
  slidePrep.rotation.y = -Math.PI / 2;
  slidePrep.position.set(w / 2 - 0.06, 0, -2.6);
  const slideCold = createDoorAssembly(mats, { style: 'sliding', width: 1.4, height: 2.2, slitColor: 0x62b4eb });
  slideCold.rotation.y = -Math.PI / 2;
  slideCold.position.set(w / 2 - 0.06, 0, 2.6);
  group.add(slidePrep, slideCold);

  // Overhead 2 rows of explosion-proof lamps (one flickering) + ventilation ducts
  const duct = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 0.65), mats.darkMetal);
  duct.position.set(0, h - 0.3, 0);
  group.add(duct);

  let flickMat: THREE.MeshStandardMaterial | null = null;
  for (let i = 0; i < 4; i++) {
    const t = createT8Fixture(mats, true, 0xd8f0ea);
    t.group.position.set(-6.0 + i * 4.0, h - 0.12, -2.5);
    const t2 = createT8Fixture(mats, i !== 2, 0xd8f0ea);
    t2.group.position.set(-6.0 + i * 4.0, h - 0.12, 2.5);
    group.add(t.group, t2.group);
    if (i === 1) flickMat = t.tubeMat;
  }

  addInstancedZoneClutter(group, mats, { minX: -8.0, maxX: 8.0, minZ: -5.2, maxZ: 5.2 }, 1515, {
    papers: scaleInstancedClutterCount(32, quality),
    rubble: scaleInstancedClutterCount(64, quality),
    scuffs: scaleInstancedClutterCount(42, quality),
    tint: 0x7b948b,
  });

  // Z15 aberrant: Qixun (nose) huddles in the west rear shelf gap, clear of both sliding doors.
  const qixun = createCreature('qixun', mats, { quality, reducedMotion });
  qixun.group.position.set(-7.4, 0, -4.7);
  qixun.group.rotation.y = Math.PI / 2 - 0.25;
  group.add(qixun.group);

  // Sparse cheap dressing, tier-gated by quality: kept to the west wall / SE
  // corner, clear of the shelf rows, mist machines, sliding doors and qixun.
  const z15Tier = getQualityProfile(quality).detailTier;
  const z15Glass = createGlasswareCluster(mats, 1531);
  z15Glass.position.set(-7.6, 0, -1.6);
  group.add(z15Glass);
  if (z15Tier >= 2) {
    const z15Papers = createPaperStack(mats, 1532);
    z15Papers.position.set(6.8, 0, 4.2);
    group.add(z15Papers);
  }
  if (z15Tier >= 3) {
    const z15Streak = createDripStreak(mats, 1533);
    z15Streak.position.set(6.5, 1.5, -d / 2 + 0.012);
    group.add(z15Streak);
  }

  const l1 = new THREE.PointLight(0xd4ede8, 6.8, 16, 1.45);
  l1.position.set(-3.0, 4.4, 0);
  l1.castShadow = true;
  const l2 = new THREE.PointLight(0xd4ede8, 5.4, 15, 1.5);
  l2.position.set(3.8, 4.4, -1.5);
  const coldGreen = new THREE.PointLight(0x4cb894, 4.2, 9.5, 1.5);
  coldGreen.position.set(8.0, 2.0, 2.4);
  const hemi = new THREE.HemisphereLight(0x4f635d, 0x161e1c, 0.44);
  group.add(l1, l2, coldGreen, hemi);

  return {
    group,
    backgroundColor: 0x0b100f,
    fogColor: 0x121a18,
    baseFogDensity: 0.050,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.36,
    pickables: [],
    creatureTargets: [
      { id: 'creature-qixun', zoneId: 'Z15', label: '鼻祁薰', group: qixun.group },
    ],
    animate: (elapsed, delta) => {
      mistClusters.forEach((c, i) => {
        c.position.x = Math.sin(elapsed * 0.55 + i * 2) * 0.18;
      });
      const on = Math.sin(elapsed * 17) * Math.sin(elapsed * 5.2) > -0.45;
      l2.intensity = on ? 5.4 : 1.1;
      if (flickMat) flickMat.emissiveIntensity = on ? 2.1 : 0.25;
      qixun.tick(elapsed, delta);
    },
  };
}

/** Z16: B4 Compounding Room (7 x 5 x 2.9m) — Fume hood, stainless bench, wiped whiteboard, 4500K greenish light */
export function buildZ16(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 7.0;
  const d = 5.0;
  const h = 2.9;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.whiteLabTile,
      southMat: mats.whiteLabTile,
      eastMat: mats.whiteLabTile,
      westMat: mats.whiteLabTile,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // North wall: Fume hood with half-open glass sash & distillation glassware inside
  const hood = new THREE.Group();
  hood.userData.isSolidObstacle = true;
  hood.userData.colliderHalfSize = [1.1, 0.46];
  hood.position.set(0.2, 0, -d / 2 + 0.48);
  const baseCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.88, 0.88), mats.darkMetal);
  baseCab.position.y = 0.44;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 0.88), mats.steelBlast);
  sideL.position.set(-1.05, 1.7, 0);
  const sideR = sideL.clone();
  sideR.position.x = 1.05;
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.88), mats.steelBlast);
  hoodTop.position.set(0, 2.38, 0);
  const sash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 0.03), mats.glassJar);
  sash.position.set(0, 1.85, 0.42);
  // Distillation flask + condenser tube inside
  const flask = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.glassJar);
  flask.position.set(-0.35, 1.08, 0);
  const condenser = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), mats.glassJar);
  condenser.rotation.z = -0.95;
  condenser.position.set(0.05, 1.32, 0);
  const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10), mats.amberPlastic);
  receiver.position.set(0.45, 1.02, 0);
  hood.add(baseCab, sideL, sideR, hoodTop, sash, flask, condenser, receiver);
  addContactShadow(hood, mats, 2.5, 1.15, 0.5);
  group.add(hood);

  // East wall: Stainless bench with centrifuge, balance, burette stand & reagent row
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.84, 3.8), mats.oldMirror);
  bench.userData.isSolidObstacle = true;
  bench.userData.colliderHalfSize = [0.44, 1.95];
  bench.position.set(w / 2 - 0.45, 0.42, 0.1);
  bench.castShadow = true;
  const centrifuge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.26, 12), mats.fabricPale);
  centrifuge.position.set(w / 2 - 0.45, 0.97, -0.95);
  const balance = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), mats.darkMetal);
  balance.position.set(w / 2 - 0.45, 0.97, 0.1);
  group.add(bench, centrifuge, balance);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.045, 0.18 + (i % 3) * 0.05, 8),
      i % 2 === 0 ? mats.amberPlastic : mats.glassJar,
    );
    b.position.set(w / 2 - 0.32, 0.94, 0.75 + i * 0.18);
    group.add(b);
  }

  // R12 shared pieces: glassware rack in the free NW corner (clear of the west
  // sliding door) and an amber reagent row rested on the existing stainless bench.
  const z16Rack = createGlasswareRack(mats, 27);
  z16Rack.position.set(-2.7, 0, -1.4);
  z16Rack.rotation.y = Math.PI / 2;
  group.add(z16Rack);

  const z16Row = createAmberReagentRow(mats, 29);
  z16Row.position.set(w / 2 - 0.45, 0.84, 0.1);
  z16Row.rotation.y = Math.PI / 2;
  group.add(z16Row);

  // R15 fixed-scale fill: a west-wall shelf between the apron and the sliding
  // door, a scrap bin in the free SW corner and an overhead cable run over the
  // east bench. The fume hood, bench instruments, glassware rack, whiteboard and
  // sink keep their existing positions.
  const z16Shelf = createWallShelf(mats, 1621, 1.0);
  z16Shelf.name = 'z16_wall_shelf_01';
  z16Shelf.rotation.y = Math.PI / 2;
  z16Shelf.position.set(-w / 2 + 0.03, 1.85, -0.9);
  group.add(z16Shelf);

  const z16Bin = createWasteBin(mats, 1622);
  z16Bin.name = 'z16_waste_bin_01';
  z16Bin.position.set(-3.0, 0, 1.9);
  group.add(z16Bin);

  const z16Bundle = createCableBundle(mats, 2.6);
  z16Bundle.name = 'z16_cable_bundle_01';
  z16Bundle.rotation.y = Math.PI / 2;
  z16Bundle.position.set(w / 2 - 0.2, h - 0.22, 0.1);
  group.add(z16Bundle);

  // South wall: Half-wiped whiteboard with faint illegible marks + SW sink
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.05), mats.darkMetal);
  boardFrame.position.set(0.6, 1.55, d / 2 - 0.04);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.98), mats.paper);
  boardFace.rotation.y = Math.PI;
  boardFace.position.set(0.6, 1.55, d / 2 - 0.07);
  const sink = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.82, 0.6), mats.oldMirror);
  sink.position.set(-2.2, 0.41, d / 2 - 0.35);
  group.add(boardFrame, boardFace, sink);

  // West wall: Sliding door + yellow apron on hook
  const slide = createDoorAssembly(mats, { style: 'sliding', width: 1.35, height: 2.15 });
  slide.rotation.y = Math.PI / 2;
  slide.position.set(-w / 2 + 0.06, 0, 0.4);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.48), mats.hazardYellow);
  apron.position.set(-w / 2 + 0.05, 1.25, -1.4);
  group.add(slide, apron);

  // Yellow hazard spill outline on floor
  const spillRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.82, 4), mats.hazardYellow);
  spillRing.rotation.x = -Math.PI / 2;
  spillRing.position.set(0.6, 0.012, 0.4);
  group.add(spillRing);

  addInstancedZoneClutter(group, mats, { minX: -2.8, maxX: 2.4, minZ: -1.8, maxZ: 1.8 }, 1616, {
    papers: scaleInstancedClutterCount(36, quality),
    rubble: scaleInstancedClutterCount(40, quality),
    scuffs: scaleInstancedClutterCount(26, quality),
  });

  // Cool greenish 4500K fume hood light + bench lamp
  const hoodLight = new THREE.PointLight(0xb8f0dd, 6.2, 9.5, 1.5);
  hoodLight.position.set(0.2, 2.05, -1.7);
  hoodLight.castShadow = true;
  const benchLight = new THREE.PointLight(0xc2ebd9, 3.6, 7.2, 1.6);
  benchLight.position.set(2.5, 1.65, 0.2);
  const hemi = new THREE.HemisphereLight(0x3a544b, 0x131a18, 0.36);
  group.add(hoodLight, benchLight, hemi);

  return {
    group,
    backgroundColor: 0x0a100e,
    fogColor: 0x0e1614,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.34,
    pickables: [],
    animate: () => {},
  };
}

/** Z17: B4 Cold Store & Fog Room (6 x 6 x 3.0m) — Frosted stainless, icicles, cold blue LED, rear hydraulic lift */
export function buildZ17(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 6.0;
  const d = 6.0;
  const h = 3.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.frostStainless,
      southMat: mats.frostStainless,
      eastMat: mats.frostStainless,
      westMat: mats.frostStainless,
      floorMat: mats.frostStainless,
      ceilingMat: mats.frostStainless,
    }),
  );

  // Rear hydraulic lift platform (steel deck, 4 chains, red hazard frame) descending to B5
  const lift = new THREE.Group();
  lift.position.set(0, 0, -1.65);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 2.0), mats.steelBlast);
  deck.position.y = 0.07;
  const redFrame = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.56, 4),
    new THREE.MeshBasicMaterial({ color: 0xc2342d, side: THREE.DoubleSide }),
  );
  redFrame.rotation.x = -Math.PI / 2;
  redFrame.rotation.z = Math.PI / 4;
  redFrame.position.y = 0.015;
  lift.add(deck, redFrame);

  for (const cx of [-1.02, 1.02]) {
    for (const cz of [-0.92, 0.92]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h - 0.1, 6), mats.rustedMetal);
      chain.position.set(cx, h / 2, cz);
      lift.add(chain);
    }
  }
  group.add(lift);

  // Reagent drums along the west wall (R13 shared oil-drum primitive: shell, lids,
  // hoop bands, bung and faded label; original west-wall spacing kept).
  for (let i = 0; i < 4; i++) {
    const drum = createOilDrum(mats, 1710 + i);
    drum.name = `z17_oil_drum_${i + 1}`;
    drum.position.set(-2.35, 0, -1.8 + i * 1.15);
    group.add(drum);
  }
  // Sample crates along the east wall (R13 shared crate stack: seam strips, corner
  // bolts and tape strip; one crate per original crate position).
  for (let i = 0; i < 3; i++) {
    const crate = createCrateStack(mats, 1720 + i, 1);
    crate.name = `z17_crate_stack_${i + 1}`;
    crate.position.set(2.3, 0, -1.2 + i * 1.15);
    group.add(crate);
  }

  // R13 cold-store bench on the blank SE wall segment, clear of the rear lift
  // chain envelope and the south grille door; two frozen-specimen jars on top.
  const coldBench = createStainlessBench(mats);
  coldBench.name = 'z17_cold_bench_01';
  coldBench.position.set(1.9, 0, d / 2 - 0.38);
  coldBench.rotation.y = Math.PI;
  group.add(coldBench);
  const z17JarA = createSpecimenJar(mats, 1731);
  z17JarA.name = 'z17_specimen_jar_1';
  z17JarA.position.set(1.55, 0.88, d / 2 - 0.38);
  group.add(z17JarA);
  const z17JarB = createSpecimenJar(mats, 1732);
  z17JarB.name = 'z17_specimen_jar_2';
  z17JarB.position.set(2.3, 0.88, d / 2 - 0.38);
  group.add(z17JarB);

  // R15 fixed-scale fill: one extra case stack in the free NE corner, a rear
  // overhead cable run, a west-wall junction box and an east-wall lagged
  // condensing pipe. The lift deck and chains, drums, crates, cold bench,
  // hanging icicles, cold mist and blue LED strip are kept clear.
  const z17CaseStack = createCrateStack(mats, 1741, 2);
  z17CaseStack.name = 'z17_crate_stack_01';
  z17CaseStack.position.set(2.3, 0, -2.3);
  group.add(z17CaseStack);

  const z17Bundle = createCableBundle(mats, 2.4);
  z17Bundle.name = 'z17_cable_bundle_01';
  z17Bundle.position.set(0, h - 0.18, -2.3);
  group.add(z17Bundle);

  const z17Junction = createJunctionBox(mats, 1742);
  z17Junction.name = 'z17_junction_box_01';
  z17Junction.rotation.y = Math.PI / 2;
  z17Junction.position.set(-w / 2 + 0.07, 1.6, 2.4);
  group.add(z17Junction);

  const z17Pipe = createInsulatedPipe(mats, 3.0, false);
  z17Pipe.name = 'z17_insulated_pipe_01';
  z17Pipe.userData.mountOrigin = 'wall-run';
  z17Pipe.rotation.y = Math.PI / 2;
  z17Pipe.position.set(w / 2 - 0.12, 2.35, 0);
  group.add(z17Pipe);

  // Hanging icicles along ceiling edge
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xbce6ff,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.72,
  });
  for (let i = 0; i < 14; i++) {
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.28 + (i % 4) * 0.08, 6), iceMat);
    icicle.rotation.x = Math.PI;
    icicle.position.set(-2.5 + i * 0.38, h - 0.18, -2.85);
    group.add(icicle);
  }

  // Ceiling cold blue LED strip
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.05, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x73c9ff }),
  );
  ledStrip.position.set(0, h - 0.06, -0.3);
  group.add(ledStrip);

  // Pouring floor cold mist
  const coldMist = createFloatingDust(mats, { minX: -2.6, maxX: 2.6, minY: 0.08, maxY: 0.68, minZ: -2.6, maxZ: 2.8 }, 115, 1717, {
    isMist: true,
    size: 1.65,
    opacity: 0.42,
    color: 0xbce3ff,
  });
  group.add(coldMist);

  const blueKey = new THREE.PointLight(0x5eb8f7, 7.2, 11, 1.45);
  blueKey.position.set(0, h - 0.25, -0.3);
  blueKey.castShadow = true;
  const shaftRed = new THREE.PointLight(0xff3b30, 1.6, 5.5, 1.7);
  shaftRed.position.set(0, 0.4, -1.7);
  const hemi = new THREE.HemisphereLight(0x3a6482, 0x0e1822, 0.42);
  group.add(blueKey, shaftRed, hemi);

  return {
    group,
    backgroundColor: 0x070d14,
    fogColor: 0x0d1924,
    baseFogDensity: 0.064,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.34,
    pickables: [],
    animate: (elapsed) => {
      coldMist.position.z = Math.sin(elapsed * 0.5) * 0.22;
    },
  };
}

/** Z18: B5 Core Chamber (20 x 18 x 6.0m) — Mouth Level: 6m central mouth, 3 wrecked consoles, bio-walls, east hydraulic gate */
export function buildZ18(
  mats: LabMaterialLibrary,
  quality: QualityPreset = 'high',
  reducedMotion?: boolean,
): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 20.0;
  const d = 18.0;
  const h = 6.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.bioMembrane,
      southMat: mats.bioMembrane,
      eastMat: mats.concrete,
      westMat: mats.bioMembrane,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.bioMembrane,
    }),
  );

  // Central 6m floor-flush mouth inside 10m shallow depression
  const { group: mouthGroup, jawRing } = createFloorMouth(mats);
  group.add(mouthGroup);

  // 3 wrecked consoles arranged in triangle around central mouth
  const consoleSpots: [number, number, number][] = [
    [-5.2, -4.6, 0.72],
    [4.6, -5.2, -0.68],
    [-1.4, 6.2, Math.PI + 0.15],
  ];
  consoleSpots.forEach(([cx, cz, ry]) => {
    const c = createConsoleDesk(mats, 'wrecked');
    c.position.set(cx, 0, cz);
    c.rotation.y = ry;
    group.add(c);
  });

  // R12 core-chamber equipment: riveted boiler and stainless bench in the free
  // NE quadrant, outside the 4.8 m mouth rim and clear of the wrecked consoles.
  const coreBoiler = createBoiler(mats);
  coreBoiler.position.set(6.4, 0, -5.6);
  group.add(coreBoiler);

  const coreBench = createStainlessBench(mats);
  coreBench.position.set(3.4, 0, -6.7);
  group.add(coreBench);

  // East wall: Heavy hydraulic gate with glowing green progress strip & yellow-black hazard frame
  const gateGroup = new THREE.Group();
  gateGroup.userData.isSolidObstacle = true;
  gateGroup.userData.colliderHalfSize = [1.6, 0.16];
  gateGroup.position.set(w / 2 - 0.14, 0, 0);
  gateGroup.rotation.y = -Math.PI / 2;
  const gateLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.24), mats.steelBlast);
  gateLeaf.position.y = 1.8;
  const frameStrip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.32), mats.hazardYellow);
  frameStrip.position.y = 3.72;
  const progressStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.12, 0.28),
    new THREE.MeshBasicMaterial({ color: 0x4bc79a }),
  );
  progressStrip.position.y = 3.35;
  for (const px of [-1.85, 1.85]) {
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 10), mats.darkMetal);
    piston.position.set(px, 1.9, 0.18);
    gateGroup.add(piston);
  }
  gateGroup.add(gateLeaf, frameStrip, progressStrip);
  group.add(gateGroup);

  // Overhead broken surgical lamp & hanging pipes
  const surgArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), mats.rustedMetal);
  surgArm.position.set(0.4, h - 1.1, -0.6);
  surgArm.rotation.z = 0.22;
  const surgHead = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 12), mats.darkMetal);
  surgHead.position.set(0.65, h - 2.1, -0.6);
  surgHead.rotation.z = 0.35;
  group.add(surgArm, surgHead);

  // Dropped stretcher near south-west wall
  const stretcher = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.68), mats.fabricPale);
  stretcher.position.set(-6.4, 0.14, 4.8);
  stretcher.rotation.set(0.18, 0.55, 0.12);
  group.add(stretcher);

  addInstancedZoneClutter(group, mats, { minX: -9.0, maxX: 8.8, minZ: -8.0, maxZ: 8.0 }, 1818, {
    papers: scaleInstancedClutterCount(24, quality),
    rubble: scaleInstancedClutterCount(82, quality),
    scuffs: scaleInstancedClutterCount(44, quality),
    tint: 0x999288,
  });

  // Z18 aberrant: Luoyu (mouth) holds the southwest wall shadow, clear of the central floor mouth and stretcher.
  const luoyu = createCreature('luoyu', mats, { quality, reducedMotion });
  luoyu.group.position.set(-8.4, 0, -6.6);
  luoyu.group.rotation.y = Math.PI / 2 + 0.3;
  group.add(luoyu.group);

  // Sparse cheap dressing, tier-gated by quality: kept along the west wall /
  // south & east corners, off the central mouth, consoles, stretcher and luoyu.
  const z18Tier = getQualityProfile(quality).detailTier;
  const z18Crack = createWallCrack(mats, 1831);
  z18Crack.position.set(-w / 2 + 0.012, 0.42, -3.2);
  z18Crack.rotation.y = Math.PI / 2;
  group.add(z18Crack);
  if (z18Tier >= 2) {
    const z18Cloth = createDustCloth(mats, 1832);
    z18Cloth.position.set(-4.5, 0, 7.2);
    group.add(z18Cloth);
  }
  if (z18Tier >= 3) {
    const z18Puddle = createReflectivePuddle(mats, 0.42, 0.34, 1833);
    z18Puddle.position.set(7.0, 0, 6.5);
    group.add(z18Puddle);
  }

  // Dim red uplight from floor center (#ff3b30) + murky green fill (#3a6b5f) at east gate
  const redUp = new THREE.PointLight(0xff3b30, 8.2, 22, 1.35);
  redUp.position.set(0, 1.1, 0);
  redUp.castShadow = true;
  const gateGreen = new THREE.PointLight(0x3a6b5f, 6.2, 13, 1.45);
  gateGreen.position.set(8.2, 2.4, 0);
  const hemi = new THREE.HemisphereLight(0x3a1c1a, 0x1a0b0b, 0.38);
  group.add(redUp, gateGreen, hemi);

  return {
    group,
    backgroundColor: 0x0c0607,
    fogColor: 0x160a0b,
    baseFogDensity: 0.050,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    creatureTargets: [
      { id: 'creature-luoyu', zoneId: 'Z18', label: '口駱飫', group: luoyu.group },
    ],
    animate: (elapsed, delta) => {
      // Subtle breathing heave on the 6m floor mouth
      const breath = 1 + Math.sin(elapsed * 1.4) * 0.035;
      jawRing.scale.set(breath, 1 + Math.sin(elapsed * 1.4) * 0.12, breath);
      redUp.intensity = 7.8 + Math.sin(elapsed * 1.4) * 1.1;
      luoyu.tick(elapsed, delta);
    },
  };
}

/** Z19: Final Chase Corridor (60 x 3.2 x 3.6m) — Alternating concrete & cracked mirrors, red chase lights, burst steam, terminal */
export function buildZ19(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 60.0;
  const w = 3.2;
  const h = 3.6;

  group.add(
    buildRoomShell({
      width: len,
      depth: w,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.steelBlast,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // Every 8m alternating cracked mirrored stainless panel on both walls + red chase light strips
  for (let x = -24; x <= 24; x += 8) {
    for (const side of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.06), mats.oldMirror);
      mirror.position.set(x, 1.5, (side * w) / 2 - side * 0.04);
      group.add(mirror);
    }
  }

  const chaseMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const lx = -26 + i * 3.9;
    const isNear = i < 6;
    const isMid = i >= 6 && i < 10;
    const mat = new THREE.MeshBasicMaterial({
      color: isNear ? 0xff3b30 : isMid ? 0x7d1e19 : 0x1f1414,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.24), mat);
    strip.position.set(lx, h - 0.1, 0);
    group.add(strip);
    chaseMeshes.push(strip);
  }

  // Random obstacles along the 60m chase: toppled trolleys, fallen pipes, tipped metal cabinets
  const obsX = [-18, -10, -2, 6, 14, 20];
  obsX.forEach((ox, idx) => {
    const zPos = idx % 2 === 0 ? -0.78 : 0.78;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.72), idx % 2 === 0 ? mats.darkMetal : mats.rustedMetal);
    cab.position.set(ox, 0.34, zPos);
    cab.rotation.set(0.18, idx * 0.45, idx % 2 === 0 ? 0.35 : -0.25);
    cab.castShadow = true;
    group.add(cab);
  });

  // R13 sparse wall-foot crate stacks, kept off the center chase line; overhead
  // cable trays follow the corridor axis between the red chase strips.
  const chaseCrates: [number, number][] = [
    [-14.0, -1.15],
    [10.0, 1.15],
  ];
  chaseCrates.forEach(([cx, cz], i) => {
    const stack = createCrateStack(mats, 1931 + i, 1);
    stack.name = `z19_crate_stack_${i + 1}`;
    stack.position.set(cx, 0, cz);
    group.add(stack);
  });
  const chaseTrays: [number, number][] = [
    [-10.0, -1.15],
    [8.0, 1.15],
    [20.0, -1.15],
  ];
  chaseTrays.forEach(([tx, tz], i) => {
    const tray = createCableTray(mats, 4.0);
    tray.name = `z19_cable_tray_${i + 1}`;
    tray.position.set(tx, h - 0.25, tz);
    group.add(tray);
  });

  // Burst steam pipe mist bursts
  const steam = createFloatingDust(mats, { minX: -24, maxX: 24, minY: 0.15, maxY: 1.65, minZ: -1.4, maxZ: 1.4 }, 140, 1919, {
    isMist: true,
    size: 1.7,
    opacity: 0.36,
    color: 0xe6d4d2,
  });
  group.add(steam);

  // Far east terminal with glowing green progress ring + stone arch doorway to Z20
  const terminal = createConsoleDesk(mats, 'terminal');
  terminal.rotation.y = -Math.PI / 2;
  terminal.position.set(27.2, 0, -0.35);
  const archGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 2.5),
    new THREE.MeshBasicMaterial({ color: 0xeaece8 }),
  );
  archGlow.rotation.y = -Math.PI / 2;
  archGlow.position.set(len / 2 - 0.04, 1.25, 0);
  archGlow.userData.isPortalOccluder = true;
  group.add(terminal, archGlow);

  addInstancedZoneClutter(group, mats, { minX: -28, maxX: 26, minZ: -1.35, maxZ: 1.35 }, 1920, {
    papers: scaleInstancedClutterCount(32, quality),
    rubble: scaleInstancedClutterCount(96, quality),
    scuffs: scaleInstancedClutterCount(44, quality),
  });

  // Red emergency sequence lights + far white arch light
  const redLights: THREE.PointLight[] = [];
  for (let i = 0; i < 4; i++) {
    const rl = new THREE.PointLight(0xff3b30, 5.6 - i * 0.9, 14, 1.5);
    rl.position.set(-22 + i * 13, 2.9, 0);
    group.add(rl);
    redLights.push(rl);
  }
  const endWhite = new THREE.PointLight(0xedf2ee, 5.5, 11, 1.5);
  endWhite.position.set(28.0, 2.0, 0);
  const hemi = new THREE.HemisphereLight(0x3a1818, 0x120a0a, 0.34);
  group.add(endWhite, hemi);

  return {
    group,
    backgroundColor: 0x0a0506,
    fogColor: 0x140809,
    baseFogDensity: 0.055,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.3,
    pickables: [],
    animate: (elapsed) => {
      const activeIdx = Math.floor(elapsed * 5.0) % chaseMeshes.length;
      chaseMeshes.forEach((m, i) => {
        const mat = m.material as THREE.MeshBasicMaterial;
        const dist = Math.abs(i - activeIdx);
        mat.color.setHex(dist <= 1 ? 0xff4c40 : i < 7 ? 0x8f221d : 0x241212);
      });
      steam.position.y = Math.sin(elapsed * 1.1) * 0.08;
    },
  };
}

/** Z20: Octagonal Final Room (10 x 10 x 4.5m) — Carved walls, central white stone slab & folded white dress, 2m white cone */
export function buildZ20(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const radius = 5.1;
  const h = 4.5;

  // Octagonal shell (floor, ceiling, 8 carved peeling plaster walls)
  const shell = new THREE.Group();
  shell.userData.isRoomShell = true;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 8), mats.terrazzoFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.rotation.z = Math.PI / 8;
  floor.receiveShadow = true;
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(radius, 8), mats.concrete);
  ceil.rotation.x = Math.PI / 2;
  ceil.rotation.z = Math.PI / 8;
  ceil.position.y = h;
  shell.add(floor, ceil);

  const sideLen = 2 * radius * Math.sin(Math.PI / 8);
  const cardinalByIndex: Partial<Record<number, 'south' | 'east' | 'north' | 'west'>> = {
    0: 'south',
    2: 'east',
    4: 'north',
    6: 'west',
  };
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = radius * Math.cos(Math.PI / 8);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(sideLen + 0.05, h), mats.carvedPlaster);
    wall.position.set(Math.sin(angle) * dist, h / 2, Math.cos(angle) * dist);
    wall.rotation.y = angle + Math.PI;
    wall.receiveShadow = true;
    wall.userData.isRoomShell = true;
    const cSide = cardinalByIndex[i];
    if (cSide) {
      // Exact canonical orientation matching buildRoomShell so carveRoomWallOpenings carves seamlessly
      wall.rotation.y =
        cSide === 'north' ? 0 : cSide === 'south' ? Math.PI : cSide === 'east' ? -Math.PI / 2 : Math.PI / 2;
      wall.userData.wallSide = cSide;
      wall.userData.wallSpan = sideLen + 0.05;
      wall.userData.wallHeight = h;
      wall.userData.wallCoord = cSide === 'north' || cSide === 'west' ? -dist : dist;
    }
    shell.add(wall);
  }
  group.add(shell);

  // Stone arch doorway frame at +Z (south/entry camera side)
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.35), mats.concrete);
  archLeft.position.set(-0.95, 1.2, radius * Math.cos(Math.PI / 8) - 0.1);
  const archRight = archLeft.clone();
  archRight.position.x = 0.95;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.35, 0.35), mats.concrete);
  archTop.position.set(0, 2.55, radius * Math.cos(Math.PI / 8) - 0.1);
  group.add(archLeft, archRight, archTop);

  // Central white stone slab with thin mat & neatly folded white dress implying crossed hands
  const slab = new THREE.Group();
  slab.userData.isSolidObstacle = true;
  slab.userData.colliderHalfSize = [0.58, 1.1];
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 2.15), mats.fabricPale);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const matPad = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 1.98), mats.paper);
  matPad.position.y = 0.75;
  // Neatly folded white dress folds (no face, no body)
  const dress = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.12, 1.12),
    new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.9 }),
  );
  dress.position.set(0, 0.83, 0.05);
  const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.12), dress.material);
  sleeveL.position.set(-0.08, 0.9, -0.08);
  sleeveL.rotation.y = 0.48;
  const sleeveR = sleeveL.clone();
  sleeveR.position.set(0.08, 0.91, -0.06);
  sleeveR.rotation.y = -0.48;
  slab.add(plinth, matPad, dress, sleeveL, sleeveR);
  addContactShadow(slab, mats, 1.65, 2.55, 0.6);
  group.add(slab);

  // Small side table with open blank note, dying candle & water glass
  const table = new THREE.Group();
  table.userData.isSolidObstacle = true;
  table.userData.colliderHalfSize = [0.3, 0.3];
  table.position.set(1.05, 0, -0.2);
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.55), mats.woodWorn);
  tTop.position.y = 0.64;
  const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.64, 8), mats.woodWorn);
  tLeg.position.y = 0.32;
  const note = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.18), mats.paper);
  note.position.set(-0.08, 0.67, 0.05);
  note.rotation.y = 0.2;
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.09, 8), mats.fabricPale);
  candle.position.set(0.14, 0.71, -0.1);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.05, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  );
  flame.position.set(0.14, 0.78, -0.1);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.1, 10), mats.glassJar);
  glass.position.set(0.1, 0.71, 0.14);
  table.add(tTop, tLeg, note, candle, flame, glass);
  addContactShadow(table, mats, 0.75, 0.75, 0.45);
  group.add(table);

  // Single 2m diameter overhead white volumetric cone picking out ONLY the central slab
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.65, h - 0.1, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf4f4f0,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  cone.position.y = h / 2;
  const lampRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 12), mats.darkMetal);
  lampRing.position.y = h - 0.12;
  group.add(cone, lampRing);

  addInstancedZoneClutter(group, mats, { minX: -3.6, maxX: 3.6, minZ: -3.6, maxZ: 3.6 }, 2020, {
    papers: scaleInstancedClutterCount(26, quality),
    rubble: scaleInstancedClutterCount(22, quality),
    scuffs: scaleInstancedClutterCount(18, quality),
  });

  const dust = createFloatingDust(mats, { minX: -1.4, maxX: 1.4, minY: 0.5, maxY: 4.1, minZ: -1.4, maxZ: 1.4 }, 90, 2021);
  group.add(dust);

  // R15 fixed-scale fill: wall-base atmosphere only — a loose paper stack against
  // the south-west wall foot and a low plaster crack on the south carved wall.
  // The stone slab, thin mat, folded dress, side table, candle and light cone are
  // untouched; no new hero piece is added.
  const z20Papers = createPaperStack(mats, 2041);
  z20Papers.name = 'z20_paper_stack_01';
  z20Papers.position.set(-2.6, 0, 2.2);
  group.add(z20Papers);

  const z20Crack = createWallCrack(mats, 2042);
  z20Crack.name = 'z20_wall_crack_01';
  z20Crack.userData.mountOrigin = 'wall-face';
  z20Crack.rotation.y = Math.PI;
  z20Crack.position.set(-1.6, 0.7, radius * Math.cos(Math.PI / 8) - 0.012);
  group.add(z20Crack);

  // Single overhead white spotlight + faint candle flicker
  const topSpot = new THREE.SpotLight(0xf6f6f0, 15.0, 9.5, Math.PI / 6.2, 0.42, 1.35);
  topSpot.position.set(0, h - 0.15, 0);
  topSpot.target.position.set(0, 0.4, 0);
  topSpot.castShadow = true;
  const candleLight = new THREE.PointLight(0xffb85c, 1.1, 2.8, 1.8);
  candleLight.position.set(1.19, 0.82, -0.3);
  const hemi = new THREE.HemisphereLight(0x28282c, 0x09090b, 0.24);
  group.add(topSpot, topSpot.target, candleLight, hemi);

  return {
    group,
    backgroundColor: 0x050506,
    fogColor: 0x060607,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.22,
    pickables: [],
    animate: (elapsed) => {
      candleLight.intensity = 1.0 + Math.sin(elapsed * 9.5) * 0.18;
      flame.scale.y = 0.9 + Math.sin(elapsed * 11) * 0.15;
      dust.position.y = Math.sin(elapsed * 0.35) * 0.06;
    },
  };
}

/** Z21: Corridor of Mirrors — Loop 5 (3.2 x 28 x 3.2m) — Endless mirror frames, faceless silhouettes, 4 sensory sculptures, choice double door */
export function buildZ21(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 3.2;
  const len = 28.0;
  const h = 3.2;

  group.add(
    buildRoomShell({
      width: w,
      depth: len,
      height: h,
      northMat: mats.darkMetal,
      southMat: mats.darkMetal,
      eastMat: mats.oldMirror,
      westMat: mats.oldMirror,
      floorMat: mats.blackMarble,
      ceilingMat: mats.darkMetal,
    }),
  );

  // Full-height black metal mirror frames along both walls + subtle dark-gold inlay trim
  for (let z = -12; z <= 12; z += 2.4) {
    for (const side of [-1, 1]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.12), mats.darkMetal);
      mullion.position.set((side * w) / 2 - side * 0.03, h / 2, z);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, h, 0.025), mats.brassMetal);
      goldTrim.position.set((side * w) / 2 - side * 0.04, h / 2, z);
      group.add(mullion, goldTrim);
    }
  }

  // Multiple faceless pale-grey silhouettes posed behind/along mirror bays (no facial features)
  const silhouettes: THREE.Group[] = [];
  const silMat = new THREE.MeshStandardMaterial({
    color: 0x9fa3a8,
    roughness: 0.85,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
  });
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const sil = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 1.18, 8), silMat);
    torso.position.y = 0.82;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), silMat);
    head.position.y = 1.56;
    sil.add(torso, head);
    sil.position.set(side * (w / 2 - 0.22), 0, 8.5 - i * 2.6);
    sil.rotation.y = side * 0.35 + (i % 3) * 0.18;
    group.add(sil);
    silhouettes.push(sil);
  }

  // Far north end: 4 abstract weathered stone sensory sculptures (2.5m tall) + Choice Double Door
  const kinds: ('ear' | 'eye' | 'nose' | 'mouth')[] = ['ear', 'eye', 'nose', 'mouth'];
  const sculpPos: [number, number][] = [
    [-1.12, -11.4],
    [-1.12, -12.7],
    [1.12, -11.4],
    [1.12, -12.7],
  ];
  kinds.forEach((k, i) => {
    const sc = createSensorySculpture(mats, k);
    sc.position.set(sculpPos[i][0], 0, sculpPos[i][1]);
    sc.scale.setScalar(0.95);
    group.add(sc);
  });

  const choiceDoor = createDoorAssembly(mats, {
    style: 'doubleChoice',
    width: 1.8,
    height: 2.55,
    slitColor: 0xd9c79c,
  });
  choiceDoor.position.set(0, 0, -len / 2 + 0.08);
  group.add(choiceDoor);

  // Single row of ceiling lamps dying out one by one into depth
  const ceilingLights: THREE.PointLight[] = [];
  const lampMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const z = 11.0 - i * 3.1;
    const fade = Math.max(0.08, 1 - i * 0.12);
    const lMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xe6dcc4).multiplyScalar(fade),
    });
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.22), lMat);
    fixture.position.set(0, h - 0.05, z);
    group.add(fixture);
    lampMats.push(lMat);

    if (i < 4) {
      const pl = new THREE.PointLight(0xe6d6b0, 4.4 * fade, 11, 1.5);
      pl.position.set(0, h - 0.25, z);
      group.add(pl);
      ceilingLights.push(pl);
    }
  }

  // Dropped earplug easter egg near wall base
  const earplug = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.024, 4, 6), mats.hazardYellow);
  earplug.position.set(-1.15, 0.015, 4.5);
  earplug.rotation.z = Math.PI / 2;
  group.add(earplug);

  // R15 fixed-scale fill: a single overhead cable run on the corridor axis only.
  // No floor-standing piece is added that would break the endless mirror
  // reflection; mirror frames, silhouettes, sculptures and the choice door keep
  // their existing setup.
  const z21Bundle = createCableBundle(mats, 6.0);
  z21Bundle.name = 'z21_cable_bundle_01';
  z21Bundle.rotation.y = Math.PI / 2;
  z21Bundle.position.set(0, h - 0.18, 0);
  group.add(z21Bundle);

  // Subtle gold spotlight on the 4 sensory sculptures & choice double door
  const endSpot = new THREE.PointLight(0xd9c28f, 4.2, 10, 1.5);
  endSpot.position.set(0, 2.6, -12.4);
  const hemi = new THREE.HemisphereLight(0x3a372f, 0x0b0b0d, 0.36);
  group.add(endSpot, hemi);

  return {
    group,
    backgroundColor: 0x070709,
    fogColor: 0x09090b,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    animate: (elapsed) => {
      // Subtle 0.3s delayed sway on mirror silhouettes
      silhouettes.forEach((s, i) => {
        s.rotation.z = Math.sin(elapsed * 0.8 - i * 0.3) * 0.035;
      });
      // Slow dying wave along ceiling lamps
      lampMats.forEach((m, i) => {
        const base = Math.max(0.06, 1 - i * 0.12);
        const wave = 0.85 + Math.sin(elapsed * 1.1 - i * 0.65) * 0.15;
        m.color.setHex(0xe6dcc4).multiplyScalar(base * wave);
      });
    },
  };
}
