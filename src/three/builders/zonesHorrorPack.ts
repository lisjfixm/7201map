import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  buildRoomShell,
  createCableBundle,
  createCableTray,
  createCrateStack,
  createFloatingDust,
  createGlassBeaker,
  createGlasswareRack,
  createJunctionBox,
  createRoundFlask,
  createSpecimenJar,
  createT8Fixture,
  createVentGrille,
  createWallPlacard,
  createWallShelf,
  createWasteBin,
  makeRng,
} from '../props';
import type { BuiltZoneResult } from './types';

/**
 * vdb 0.3: four compact horror-facility rooms adapted from the imported
 * reference WIP (`reference/horror-wip/`). Built in the standard five-layer
 * hierarchy (RoomShell / Furniture / Props / Fixtures / Lights), reusing the
 * v5 material library and shared prop helpers. The interactive doorway
 * meshes are attached by the portal connector from the data connection list.
 */

interface HorrorHierarchy {
  group: THREE.Group;
  roomShell: THREE.Group;
  furniture: THREE.Group;
  props: THREE.Group;
  fixtures: THREE.Group;
  lights: THREE.Group;
}

function createHorrorHierarchy(rootName: string): HorrorHierarchy {
  const group = new THREE.Group();
  group.name = rootName;
  const roomShell = new THREE.Group();
  roomShell.name = 'RoomShell';
  const furniture = new THREE.Group();
  furniture.name = 'Furniture';
  const props = new THREE.Group();
  props.name = 'Props';
  const fixtures = new THREE.Group();
  fixtures.name = 'Fixtures';
  const lights = new THREE.Group();
  lights.name = 'Lights';
  group.add(roomShell, furniture, props, fixtures, lights);
  return { group, roomShell, furniture, props, fixtures, lights };
}

/** Low-lying floor mist patches for the subdued horror atmosphere. */
function addHorrorFog(
  parent: THREE.Group,
  mats: LabMaterialLibrary,
  w: number,
  d: number,
  count: number,
  seed: number,
  opacity = 0.1,
): THREE.Group {
  const mistGroup = new THREE.Group();
  mistGroup.name = 'floor_fog_layer';
  const rng = makeRng(seed);
  const mat = new THREE.MeshBasicMaterial({
    map: mats.mistPuffTex,
    color: 0xaab4ae,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  for (let i = 0; i < count; i++) {
    const rw = 1.0 + rng() * 1.2;
    const rd = 0.9 + rng() * 1.1;
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), mat);
    puff.name = `floor_fog_${String(i + 1).padStart(2, '0')}`;
    puff.rotation.x = -Math.PI / 2;
    puff.rotation.z = rng() * Math.PI * 2;
    puff.position.set(
      (rng() - 0.5) * Math.max(0.6, w - 1.0),
      0.035 + (i % 3) * 0.015,
      (rng() - 0.5) * Math.max(0.6, d - 0.9),
    );
    mistGroup.add(puff);
  }
  parent.add(mistGroup);
  return mistGroup;
}

function box(
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  name: string,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Z35 · Tape Archive Room (B2) — 5.2 x 4.2 x 2.9 m, 2700K amber work lamp
// ---------------------------------------------------------------------------
export function buildZ35(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createHorrorHierarchy('Z35_TapeArchive');
  const w = 5.2;
  const d = 4.2;
  const h = 2.9;

  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.concrete,
    southMat: mats.concrete,
    eastMat: mats.concrete,
    westMat: mats.oliveKickWall,
    floorMat: mats.rubberMatting,
    ceilingMat: mats.concrete,
  });
  roomShell.add(shell);

  // North & south steel shelving rows with muted tape-box stacks
  const shelfMat = mats.darkMetal;
  for (const side of [-1, 1]) {
    const shelfGroup = new THREE.Group();
    shelfGroup.name = side < 0 ? 'shelf_row_north' : 'shelf_row_south';
    shelfGroup.userData.isSolidObstacle = true;
    shelfGroup.userData.colliderHalfSize = [1.9, 0.2];
    const shelfBody = box(shelfMat, w - 0.6, 2.1, 0.34, 0, 1.05, side * (d / 2 - 0.28), 'shelf_body');
    shelfGroup.add(shelfBody);
    const rng = makeRng(side < 0 ? 3501 : 3502);
    const boxMats = [mats.woodWorn, mats.rustedMetal, mats.oliveKickWall];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        if (rng() < 0.18) continue;
        const tapeBox = box(
          boxMats[(row + col) % boxMats.length],
          0.34,
          0.2,
          0.26,
          -1.8 + col * 0.9,
          0.35 + row * 0.62,
          side * (d / 2 - 0.3),
          `tape_box_${row}_${col}`,
        );
        shelfGroup.add(tapeBox);
      }
    }
    furniture.add(shelfGroup);
  }

  // Central repair bench between the rows
  const bench = new THREE.Group();
  bench.name = 'repair_bench_01';
  bench.userData.isSolidObstacle = true;
  bench.userData.colliderHalfSize = [0.86, 0.32];
  const benchTop = box(mats.worktopEpoxyMat, 1.7, 0.05, 0.62, 0, 0.76, 0, 'bench_top');
  const benchPedL = box(shelfMat, 0.42, 0.72, 0.56, -0.58, 0.36, 0, 'bench_ped_l');
  const benchPedR = box(shelfMat, 0.42, 0.72, 0.56, 0.58, 0.36, 0, 'bench_ped_r');
  bench.add(benchTop, benchPedL, benchPedR);

  // Repair tape deck, loose reels, headphones and note pad on the bench
  const deck = box(mats.steelBlast, 0.5, 0.18, 0.32, -0.3, 0.88, 0, 'tape_deck_01');
  const reelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14);
  const reelL = new THREE.Mesh(reelGeo, mats.brassMetal);
  reelL.name = 'tape_reel_left';
  reelL.position.set(-0.4, 0.99, 0);
  reelL.rotation.x = Math.PI / 2;
  const reelR = new THREE.Mesh(reelGeo, mats.brassMetal);
  reelR.name = 'tape_reel_right';
  reelR.position.set(-0.18, 0.99, 0);
  reelR.rotation.x = Math.PI / 2;
  const headphones = new THREE.Group();
  headphones.name = 'headphones_01';
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 8, 16, Math.PI), mats.cableRubberMat);
  band.position.set(0.32, 0.92, 0);
  const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), mats.darkMetal);
  cupL.position.set(0.25, 0.86, 0);
  const cupR = cupL.clone();
  cupR.position.x = 0.39;
  headphones.add(band, cupL, cupR);
  const notePad = box(mats.paper, 0.28, 0.015, 0.2, 0.55, 0.79, 0.05, 'note_pad_01');
  bench.add(deck, reelL, reelR, headphones, notePad);
  furniture.add(bench);

  // East embedded narrow hiding cabinet
  const hideCab = box(shelfMat, 0.3, 1.9, 0.8, w / 2 - 0.16, 0.95, -0.6, 'hiding_cabinet_01');
  fixtures.add(hideCab);

  // R13 single wall shelf on the blank east-wall segment beside the hiding cabinet;
  // no floor-standing pieces are added to the archive.
  const z35Shelf = createWallShelf(mats, 3541, 1.1);
  z35Shelf.name = 'z35_wall_shelf_01';
  z35Shelf.position.set(w / 2 - 0.03, 1.75, 1.15);
  z35Shelf.rotation.y = -Math.PI / 2;
  fixtures.add(z35Shelf);

  // R15 fixed-scale fill: a low case stack in the free west-central floor gap,
  // a west-wall junction box and an overhead bundle over the repair bench.
  // Shelving rows, bench deck, hiding cabinet and amber work lamp are kept.
  const z35CaseStack = createCrateStack(mats, 3542, 2);
  z35CaseStack.name = 'z35_crate_stack_01';
  z35CaseStack.position.set(-1.9, 0, -0.7);
  furniture.add(z35CaseStack);

  const z35Junction = createJunctionBox(mats, 3543);
  z35Junction.name = 'z35_junction_box_01';
  z35Junction.rotation.y = Math.PI / 2;
  z35Junction.position.set(-w / 2 + 0.07, 1.7, 0.6);
  fixtures.add(z35Junction);

  const z35Bundle = createCableBundle(mats, 2.2);
  z35Bundle.name = 'z35_cable_bundle_01';
  z35Bundle.position.set(0, h - 0.2, 0);
  fixtures.add(z35Bundle);

  // Ceiling lagged pipe + amber work lamp
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, w - 0.6, 10), mats.insulationPipe);
  pipe.name = 'ceiling_pipe_01';
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, h - 0.18, -0.8);
  fixtures.add(pipe);
  const lamp = createT8Fixture(mats, true, 0xe5ae6c);
  lamp.group.name = 'amber_work_lamp_01';
  lamp.group.position.set(0, h - 0.08, 0);
  fixtures.add(lamp.group);

  addHorrorFog(roomShell, mats, w, d, 6, 3535, 0.09);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.2, maxX: w / 2 - 0.2, minY: 0.3, maxY: 2.5, minZ: -d / 2 + 0.2, maxZ: d / 2 - 0.2 },
    48,
    35351,
  );
  props.add(dust);

  const amberLight = new THREE.PointLight(0xe5ae6c, 3.2, 5.2, 1.7);
  amberLight.name = 'amber_bench_light_01';
  amberLight.position.set(0, 2.35, 0);
  amberLight.castShadow = true;
  const greenFill = new THREE.PointLight(0x3a6b5f, 0.9, 4.5, 1.9);
  greenFill.name = 'murky_green_fill_01';
  greenFill.position.set(0, 1.6, -1.4);
  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131514, 0.32);
  hemi.name = 'ambient_hemi_01';
  lights.add(amberLight, greenFill, hemi);

  return {
    group,
    backgroundColor: 0x0a0908,
    fogColor: 0x100e0a,
    baseFogDensity: 0.05,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    animate: (elapsed) => {
      amberLight.intensity = 2.6 + Math.sin(elapsed * 2.2) * 0.12;
      dust.position.y = Math.sin(elapsed * 0.32) * 0.03;
    },
  };
}

// ---------------------------------------------------------------------------
// Z38 · Video Surveillance Machine Room (B3) — 5.2 x 4.7 x 2.9 m, 4000K
// ---------------------------------------------------------------------------
export function buildZ38(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createHorrorHierarchy('Z38_SurveillanceMachineRoom');
  const w = 5.2;
  const d = 4.7;
  const h = 2.9;

  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.concrete,
    southMat: mats.concrete,
    eastMat: mats.concrete,
    westMat: mats.concrete,
    floorMat: mats.epoxyFloor,
    ceilingMat: mats.concrete,
  });
  roomShell.add(shell);

  // North monitor wall: twelve small screens in a dark steel frame
  const rackFrame = box(mats.darkMetal, 3.4, 1.5, 0.34, 0, 1.65, -d / 2 + 0.2, 'monitor_rack_frame');
  fixtures.add(rackFrame);
  const screenMats = [mats.crtStatic, mats.crtCorridor, mats.crtStatic, mats.crtCorridor, mats.crtStatic, mats.crtStatic];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const screen = box(
        screenMats[(row * 6 + col) % screenMats.length],
        0.46,
        0.34,
        0.06,
        -1.42 + col * 0.57,
        1.32 + row * 0.5,
        -d / 2 + 0.4,
        `monitor_screen_${row}_${col}`,
      );
      fixtures.add(screen);
    }
  }

  // South VTR racks with red/green signal columns
  const rackGroup = new THREE.Group();
  rackGroup.name = 'vtr_rack_row';
  rackGroup.userData.isSolidObstacle = true;
  rackGroup.userData.colliderHalfSize = [1.3, 0.28];
  for (let col = 0; col < 3; col++) {
    const rack = box(mats.steelBlast, 1.2, 1.9, 0.5, -1.3 + col * 1.3, 0.95, d / 2 - 0.35, `vtr_rack_${col}`);
    rackGroup.add(rack);
    for (let lamp = 0; lamp < 3; lamp++) {
      const signal = box(
        lamp % 2 === 0 ? mats.bulkheadGlowRed : mats.bulkheadGlowCold,
        0.06,
        0.06,
        0.03,
        -1.3 + col * 1.3 + (lamp - 1) * 0.12,
        1.55,
        d / 2 - 0.08,
        `signal_lamp_${col}_${lamp}`,
      );
      rackGroup.add(signal);
    }
  }
  furniture.add(rackGroup);

  // East duty bed with folded blanket and pillow
  const bed = new THREE.Group();
  bed.name = 'duty_bed_01';
  bed.userData.isSolidObstacle = true;
  bed.userData.colliderHalfSize = [0.96, 0.44];
  const bedFrame = box(mats.darkMetal, 1.9, 0.28, 0.86, 0, 0.28, 0, 'bed_frame');
  const mattress = box(mats.fabricPale, 1.86, 0.16, 0.82, 0, 0.48, 0, 'bed_mattress');
  const blanket = box(mats.oliveKickWall, 1.2, 0.08, 0.78, -0.2, 0.58, 0, 'folded_blanket');
  const pillow = box(mats.fabricPale, 0.42, 0.12, 0.6, 0.72, 0.6, 0, 'bed_pillow');
  bed.add(bedFrame, mattress, blanket, pillow);
  bed.position.set(w / 2 - 0.65, 0, -0.6);
  bed.rotation.y = -Math.PI / 2;
  furniture.add(bed);

  // Hazard frame around the bench on the floor
  const hazard = box(mats.hazardYellow, 2.6, 0.012, 1.2, 0, 0.01, 0.2, 'hazard_frame_floor');
  roomShell.add(hazard);

  // Cable conduit along west wall
  const conduit = box(mats.darkMetal, 0.05, 0.06, d - 0.3, -w / 2 + 0.04, 0.16, 0, 'cable_conduit_01');
  fixtures.add(conduit);

  // Overhead cable trays: one over the north monitor wall, one over the south VTR row.
  const trayNorth = createCableTray(mats, 2.8);
  trayNorth.name = 'cable_tray_north_01';
  trayNorth.position.set(0, h - 0.22, -d / 2 + 0.62);
  fixtures.add(trayNorth);
  const traySouth = createCableTray(mats, 3.2);
  traySouth.name = 'cable_tray_south_01';
  traySouth.position.set(0, h - 0.22, d / 2 - 0.62);
  fixtures.add(traySouth);

  // R15 fixed-scale fill: west-wall overhead bundle, west-wall junction box and
  // a scrap bin in the free NW corner. Monitor wall, VTR racks, duty bed and the
  // two existing trays are kept clear.
  const z38Bundle = createCableBundle(mats, 2.6);
  z38Bundle.name = 'z38_cable_bundle_01';
  z38Bundle.rotation.y = Math.PI / 2;
  z38Bundle.position.set(-w / 2 + 0.1, h - 0.25, 0);
  fixtures.add(z38Bundle);

  const z38Junction = createJunctionBox(mats, 3841);
  z38Junction.name = 'z38_junction_box_01';
  z38Junction.rotation.y = Math.PI / 2;
  z38Junction.position.set(-w / 2 + 0.07, 1.5, 1.6);
  fixtures.add(z38Junction);

  const z38Bin = createWasteBin(mats, 3842);
  z38Bin.name = 'z38_waste_bin_01';
  z38Bin.position.set(-2.0, 0, -1.65);
  furniture.add(z38Bin);

  const benchLamp = createT8Fixture(mats, true, 0xd6dfd8);
  benchLamp.group.name = 'bench_lamp_01';
  benchLamp.group.position.set(0, h - 0.08, 0.2);
  fixtures.add(benchLamp.group);

  addHorrorFog(roomShell, mats, w, d, 6, 3835, 0.1);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.2, maxX: w / 2 - 0.2, minY: 0.3, maxY: 2.5, minZ: -d / 2 + 0.2, maxZ: d / 2 - 0.2 },
    44,
    38351,
  );
  props.add(dust);

  const screenSpill = new THREE.PointLight(0x88b4cc, 1.6, 4.2, 1.8);
  screenSpill.name = 'screen_spill_01';
  screenSpill.position.set(0, 1.6, -1.3);
  const benchLight = new THREE.PointLight(0xd6dfd8, 2.6, 5.0, 1.7);
  benchLight.name = 'bench_light_01';
  benchLight.position.set(0, 2.3, 0.2);
  benchLight.castShadow = true;
  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131514, 0.32);
  hemi.name = 'ambient_hemi_01';
  lights.add(screenSpill, benchLight, hemi);

  return {
    group,
    backgroundColor: 0x090b0b,
    fogColor: 0x0d1010,
    baseFogDensity: 0.05,
    ambientColor: 0x16191a,
    ambientIntensity: 0.28,
    pickables: [],
    animate: (elapsed) => {
      screenSpill.intensity = 1.15 + Math.sin(elapsed * 3.7) * 0.12;
      dust.position.y = Math.sin(elapsed * 0.3) * 0.03;
    },
  };
}

// ---------------------------------------------------------------------------
// Z40 · Specimen Processing Room (B4) — 4.8 x 4.3 x 2.9 m, 4500K greenish
// ---------------------------------------------------------------------------
export function buildZ40(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createHorrorHierarchy('Z40_SpecimenProcessing');
  const w = 4.8;
  const d = 4.3;
  const h = 2.9;

  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.tileOffWhite,
    southMat: mats.tileOffWhite,
    eastMat: mats.tileOffWhite,
    westMat: mats.tileOffWhite,
    floorMat: mats.epoxyFloor,
    ceilingMat: mats.concrete,
  });
  roomShell.add(shell);

  // East specimen cabinets with sealed jars (muted silhouettes only)
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'specimen_cabinet_row';
  cabinetGroup.userData.isSolidObstacle = true;
  cabinetGroup.userData.colliderHalfSize = [0.26, 0.7];
  const jarGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12);
  for (let col = 0; col < 2; col++) {
    const cabinet = box(mats.steelBlast, 0.4, 1.9, 1.1, w / 2 - 0.22, 0.95, -0.6 + col * 1.3, `specimen_cabinet_${col}`);
    cabinetGroup.add(cabinet);
    for (let row = 0; row < 3; row++) {
      const jar = new THREE.Mesh(jarGeo, mats.glassJar);
      jar.name = `specimen_jar_${col}_${row}`;
      jar.position.set(w / 2 - 0.22, 0.45 + row * 0.55, -0.6 + col * 1.3);
      cabinetGroup.add(jar);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), mats.reagentLiquidAmber);
      liquid.position.set(jar.position.x, jar.position.y - 0.04, jar.position.z);
      cabinetGroup.add(liquid);
    }
  }
  fixtures.add(cabinetGroup);

  // Central stainless processing bench
  const bench = new THREE.Group();
  bench.name = 'processing_bench_01';
  bench.userData.isSolidObstacle = true;
  bench.userData.colliderHalfSize = [0.92, 0.36];
  const benchTop = box(mats.frostStainless, 1.8, 0.05, 0.7, 0, 0.78, 0, 'bench_top');
  const benchLegL = box(mats.darkMetal, 0.1, 0.74, 0.6, -0.8, 0.37, 0, 'bench_leg_l');
  const benchLegR = box(mats.darkMetal, 0.1, 0.74, 0.6, 0.8, 0.37, 0, 'bench_leg_r');
  const tray = box(mats.frostStainless, 0.5, 0.04, 0.34, -0.4, 0.83, 0, 'analytical_tray');
  const gloves = box(mats.fabricPale, 0.2, 0.02, 0.14, 0.35, 0.82, 0.1, 'latex_gloves');
  const stir = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12), mats.glassJar);
  stir.name = 'stirring_container';
  stir.position.set(0.6, 0.9, 0);
  bench.add(benchTop, benchLegL, benchLegR, tray, gloves, stir);

  // Sealed specimen jars and bench glassware resting on the 0.805 m stainless top.
  const specimenSeeds = [3, 8, 13];
  const specimenSpots: [number, number, number][] = [
    [-0.55, 0.80, -0.12],
    [-0.1, 0.80, 0.14],
    [0.4, 0.80, -0.1],
  ];
  specimenSpots.forEach((spot, idx) => {
    const jar = createSpecimenJar(mats, specimenSeeds[idx]);
    jar.name = `specimen_jar_rack_${idx + 1}`;
    jar.position.set(spot[0], spot[1], spot[2]);
    bench.add(jar);
  });
  const benchBeaker = createGlassBeaker(mats, 0.05, 0.12, mats.reagentLiquidCrimson);
  benchBeaker.name = 'processing_bench_beaker_01';
  benchBeaker.position.set(0.15, 0.80, 0.16);
  bench.add(benchBeaker);
  const benchFlask = createRoundFlask(mats, 0.065, 0.09, mats.reagentLiquidAmber);
  benchFlask.name = 'processing_bench_flask_01';
  benchFlask.position.set(-0.35, 0.80, 0.15);
  bench.add(benchFlask);

  furniture.add(bench);

  // West trolley with sealed jars
  const trolley = new THREE.Group();
  trolley.name = 'specimen_trolley_01';
  trolley.userData.isSolidObstacle = true;
  trolley.userData.colliderHalfSize = [0.38, 0.28];
  const trolleyTop = box(mats.frostStainless, 0.7, 0.05, 0.5, 0, 0.82, 0, 'trolley_top');
  const trolleyLeg1 = box(mats.darkMetal, 0.06, 0.8, 0.06, -0.3, 0.4, -0.2, 'trolley_leg_1');
  const trolleyLeg2 = box(mats.darkMetal, 0.06, 0.8, 0.06, 0.3, 0.4, -0.2, 'trolley_leg_2');
  const trolleyLeg3 = box(mats.darkMetal, 0.06, 0.8, 0.06, -0.3, 0.4, 0.2, 'trolley_leg_3');
  const trolleyLeg4 = box(mats.darkMetal, 0.06, 0.8, 0.06, 0.3, 0.4, 0.2, 'trolley_leg_4');
  trolley.add(trolleyTop, trolleyLeg1, trolleyLeg2, trolleyLeg3, trolleyLeg4);
  trolley.position.set(-w / 2 + 0.6, 0, 0.4);
  furniture.add(trolley);

  // Floor-standing glassware rack in the north-west corner, clear of the trolley and sink.
  const glasswareRack = createGlasswareRack(mats, 4);
  glasswareRack.name = 'z40_glassware_rack_01';
  glasswareRack.position.set(-1.62, 0, -1.3);
  furniture.add(glasswareRack);

  // R15 fixed-scale fill: one sealed specimen jar on the trolley deck, a
  // south-wall shelf beside the worn apron and an east-wall junction box above
  // the specimen cabinets. Cabinet jars, processing bench, trolley frame, sink
  // and apron keep their existing positions.
  const z40TrolleyJar = createSpecimenJar(mats, 4041);
  z40TrolleyJar.name = 'z40_specimen_jar_trolley_01';
  z40TrolleyJar.position.set(-1.8, 0.845, 0.4);
  furniture.add(z40TrolleyJar);

  const z40Shelf = createWallShelf(mats, 4042, 1.0);
  z40Shelf.name = 'z40_wall_shelf_01';
  z40Shelf.rotation.y = Math.PI;
  z40Shelf.position.set(0.8, 1.8, d / 2 - 0.03);
  fixtures.add(z40Shelf);

  const z40Junction = createJunctionBox(mats, 4043);
  z40Junction.name = 'z40_junction_box_01';
  z40Junction.rotation.y = -Math.PI / 2;
  z40Junction.position.set(w / 2 - 0.07, 1.8, 1.6);
  fixtures.add(z40Junction);

  // North sink with dripping tap
  const sink = box(mats.frostStainless, 0.8, 0.18, 0.5, 0, 0.85, -d / 2 + 0.25, 'sink_01');
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), mats.brassMetal);
  tap.name = 'tap_01';
  tap.position.set(0, 1.0, -d / 2 + 0.25);
  fixtures.add(sink, tap);

  // Worn apron hanging on the south door side
  const apron = box(mats.oliveKickWall, 0.34, 0.6, 0.03, -1.4, 1.1, d / 2 - 0.04, 'worn_apron_01');
  fixtures.add(apron);

  const hoodLamp = createT8Fixture(mats, true, 0xc6dec4);
  hoodLamp.group.name = 'hood_lamp_01';
  hoodLamp.group.position.set(0, h - 0.08, 0);
  fixtures.add(hoodLamp.group);

  addHorrorFog(roomShell, mats, w, d, 4, 4035, 0.07);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.2, maxX: w / 2 - 0.2, minY: 0.3, maxY: 2.5, minZ: -d / 2 + 0.2, maxZ: d / 2 - 0.2 },
    36,
    40351,
  );
  props.add(dust);

  const hoodLight = new THREE.PointLight(0xc6dec4, 2.8, 4.6, 1.7);
  hoodLight.name = 'greenish_hood_light_01';
  hoodLight.position.set(0, 2.3, 0);
  hoodLight.castShadow = true;
  const sideReflect = new THREE.PointLight(0x8ba18f, 0.8, 3.8, 1.9);
  sideReflect.name = 'side_reflect_01';
  sideReflect.position.set(-1.6, 1.4, 0.8);
  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131514, 0.3);
  hemi.name = 'ambient_hemi_01';
  lights.add(hoodLight, sideReflect, hemi);

  return {
    group,
    backgroundColor: 0x090b09,
    fogColor: 0x0e110d,
    baseFogDensity: 0.045,
    ambientColor: 0x16191a,
    ambientIntensity: 0.28,
    pickables: [],
    animate: (elapsed) => {
      hoodLight.intensity = 2.3 + Math.sin(elapsed * 1.8) * 0.1;
      dust.position.y = Math.sin(elapsed * 0.28) * 0.03;
    },
  };
}

// ---------------------------------------------------------------------------
// Z43 · One-Way Glass Observation Corridor (B5) — 3.0 x 8.0 x 3.4 m, 4100K
// ---------------------------------------------------------------------------
export function buildZ43(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createHorrorHierarchy('Z43_ObservationCorridor');
  const w = 3.0;
  const d = 8.0;
  const h = 3.4;

  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.concrete,
    southMat: mats.concrete,
    eastMat: mats.concrete,
    westMat: mats.oldMirror,
    floorMat: mats.blackMarble,
    ceilingMat: mats.concrete,
  });
  roomShell.add(shell);

  // West continuous one-way tinted glass run (pale grey duplicate reflection)
  const glassRun = box(mats.oldMirror, 0.04, 2.6, d - 0.6, -w / 2 + 0.03, 1.7, 0, 'one_way_glass_run');
  fixtures.add(glassRun);

  // East steel handrail following the corridor
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, d - 0.8, 10), mats.steelBlast);
  rail.name = 'handrail_01';
  rail.rotation.x = Math.PI / 2;
  rail.position.set(w / 2 - 0.18, 1.05, 0);
  fixtures.add(rail);
  for (const rz of [-2.6, -1.0, 0.6, 2.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 8), mats.darkMetal);
    post.name = `rail_post_${rz}`;
    post.position.set(w / 2 - 0.18, 0.52, rz);
    fixtures.add(post);
  }

  // Observation chair + record board on the rail
  const chair = new THREE.Group();
  chair.name = 'observation_chair_01';
  const seat = box(mats.darkMetal, 0.46, 0.08, 0.44, 0, 0.46, 0, 'chair_seat');
  const back = box(mats.darkMetal, 0.46, 0.5, 0.06, 0, 0.78, -0.2, 'chair_back');
  chair.add(seat, back);
  chair.position.set(-0.4, 0, -1.4);
  furniture.add(chair);

  const recordBoard = box(mats.paper, 0.24, 0.33, 0.03, w / 2 - 0.2, 1.45, 0.4, 'record_board_01');
  fixtures.add(recordBoard);

  // Heavy cloth curtain drawn at the south end alcove
  const curtain = box(mats.fabricPale, 0.08, 2.4, 0.9, -0.2, 1.2, d / 2 - 0.4, 'curtain_alcove_01');
  fixtures.add(curtain);

  // R13 ventilation grille on the blank north-end wall beside the half-open steel
  // door; the one-way glass run and handrail are untouched.
  const z43Grille = createVentGrille(mats, 0.7, 0.4);
  z43Grille.name = 'z43_vent_grille_01';
  z43Grille.position.set(0.95, 1.8, -d / 2 + 0.03);
  fixtures.add(z43Grille);

  // R15 fixed-scale fill: east-wall junction box, a small east-wall placard and
  // an overhead cable run following the corridor. The one-way glass run,
  // handrail, observation chair, record board and alcove curtain are kept;
  // nothing floor-standing breaks the narrow walkway.
  const z43Junction = createJunctionBox(mats, 4341);
  z43Junction.name = 'z43_junction_box_01';
  z43Junction.rotation.y = -Math.PI / 2;
  z43Junction.position.set(w / 2 - 0.07, 1.7, -2.4);
  fixtures.add(z43Junction);

  const z43Placard = createWallPlacard(mats, 4342, 0.36, 0.26);
  z43Placard.name = 'z43_wall_placard_01';
  z43Placard.rotation.y = -Math.PI / 2;
  z43Placard.position.set(w / 2 - 0.03, 1.5, 2.0);
  fixtures.add(z43Placard);

  const z43Bundle = createCableBundle(mats, 4.0);
  z43Bundle.name = 'z43_cable_bundle_01';
  z43Bundle.rotation.y = Math.PI / 2;
  z43Bundle.position.set(w / 2 - 0.25, h - 0.2, 0);
  fixtures.add(z43Bundle);

  // Ring of recessed dim ceiling lamps
  for (const lz of [-2.4, 0, 2.4]) {
    const slot = box(mats.bulkheadGlowCold, 0.5, 0.04, 0.16, 0, h - 0.05, lz, `ceiling_slot_${lz}`);
    fixtures.add(slot);
  }

  addHorrorFog(roomShell, mats, w, d, 7, 4335, 0.1);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.2, maxX: w / 2 - 0.2, minY: 0.4, maxY: 2.9, minZ: -d / 2 + 0.3, maxZ: d / 2 - 0.3 },
    40,
    43351,
  );
  props.add(dust);

  const wallSlots = new THREE.PointLight(0x9aa3a8, 1.8, 6.0, 1.8);
  wallSlots.name = 'wall_slot_light_01';
  wallSlots.position.set(0, 2.4, 0);
  const glassDim = new THREE.PointLight(0x6b7680, 0.7, 5.0, 1.9);
  glassDim.name = 'glass_dim_fill_01';
  glassDim.position.set(-1.0, 1.6, -1.0);
  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131514, 0.3);
  hemi.name = 'ambient_hemi_01';
  lights.add(wallSlots, glassDim, hemi);

  return {
    group,
    backgroundColor: 0x0a0c0d,
    fogColor: 0x101315,
    baseFogDensity: 0.05,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.3,
    pickables: [],
    animate: (elapsed) => {
      wallSlots.intensity = 1.5 + Math.sin(elapsed * 1.4) * 0.08;
      dust.position.y = Math.sin(elapsed * 0.3) * 0.03;
    },
  };
}
