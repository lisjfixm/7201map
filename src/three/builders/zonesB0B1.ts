import * as THREE from 'three';
import type { ScalePreset } from '../../data/laboratoryData';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createCableBundle,
  createCableTray,
  createCrateStack,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createIcicleCluster,
  createInsulatedPipe,
  createJunctionBox,
  createNightstandWithLamp,
  createNotebook,
  createPocketWatch,
  createSingleBed,
  createSpecimenJar,
  createSupplyCart,
  createT8Fixture,
  createValveHandwheel,
  createWallPlacard,
} from '../props';
import type { BuiltZoneResult, InspectablePropTarget } from './types';
import { scaleInstancedClutterCount, type QualityPreset } from '../qualityConfig';

/** Z01: B1 107 Starting Room (3.8 x 4.5 x 2.7m) */
export function buildZ01(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 3.8;
  const d = 4.5;
  const h = 2.7;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.tileHalfWall,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.tileHalfWall,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // North wall east section: Olive-green steel door with 2cm cold 4000K light slit & blank white plaque
  const door = createDoorAssembly(mats, {
    style: 'olive',
    slitColor: 0xd9edf7,
    hasBlankPlaque: true,
  });
  door.position.set(0.95, 0, -d / 2 + 0.05);
  group.add(door);

  // Cold corridor light floor strip spilling from 2cm gap
  const lightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.35),
    new THREE.MeshBasicMaterial({
      color: 0xcfe7f5,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  lightStrip.rotation.x = -Math.PI / 2;
  lightStrip.position.set(0.95, 0.012, -d / 2 + 0.72);
  group.add(lightStrip);

  // West wall: Steel single bed + nightstand with 2700K yellowed tungsten lamp
  const bed = createSingleBed(mats);
  bed.position.set(-w / 2 + 0.52, 0, -0.35);
  group.add(bed);

  const stand = createNightstandWithLamp(mats);
  stand.position.set(-w / 2 + 0.34, 0, -1.65);
  stand.rotation.y = Math.PI / 2;

  // Static pocket-prop display on the nightstand top (inspectable: hover label + short pulse)
  const standWatch = createPocketWatch(mats);
  standWatch.position.set(0.11, 0.54, 0.08);
  standWatch.rotation.y = 0.3;
  const standNotebook = createNotebook(mats);
  standNotebook.position.set(-0.1, 0.54, 0.09);
  standNotebook.rotation.y = -0.2;
  stand.add(standWatch, standNotebook);

  const inspectableProps: InspectablePropTarget[] = [
    { id: 'prop-watch-z01', zoneId: 'Z01', label: '舊懷錶', group: standWatch },
    { id: 'prop-notebook-z01', zoneId: 'Z01', label: '皮面筆記本', group: standNotebook },
  ];

  group.add(stand);

  // West wall bedhead: 3 pencil height marks + blank white acrylic plaque
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.2), mats.fabricPale);
  plaque.position.set(-w / 2 + 0.02, 1.55, -0.4);
  group.add(plaque);
  for (let i = 0; i < 3; i++) {
    const mark = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.014, 0.18),
      new THREE.MeshBasicMaterial({ color: i === 2 ? 0x525252 : 0x262626 }),
    );
    mark.position.set(-w / 2 + 0.015, 1.08 + i * 0.18, -1.15);
    group.add(mark);
  }

  // South wall: Sealed aluminum window with half-lowered blinds & pure black outside
  const winGroup = new THREE.Group();
  winGroup.position.set(0, 1.5, d / 2 - 0.04);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.08), mats.darkMetal);
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.22, metalness: 0.3 }),
  );
  pane.rotation.y = Math.PI;
  pane.position.z = -0.045;
  winGroup.add(frame, pane);
  for (let i = 0; i < 7; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.035, 0.04), mats.fabricPale);
    slat.position.set(0, 0.44 - i * 0.075, -0.06);
    slat.rotation.x = 0.25;
    winGroup.add(slat);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.22), mats.concrete);
  sill.position.set(0, -0.58, -0.08);
  winGroup.add(sill);
  group.add(winGroup);

  // East wall: Coat hook with old coat + faded badge + torn blank note
  const hookBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.45), mats.woodWorn);
  hookBar.position.set(w / 2 - 0.03, 1.62, -0.2);
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.88, 8), mats.leatherOld);
  coat.position.set(w / 2 - 0.12, 1.15, -0.15);
  const note = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.22, 0.16), mats.paper);
  note.position.set(w / 2 - 0.015, 1.38, -0.95);
  note.rotation.x = 0.08;
  group.add(hookBar, coat, note);

  // Overturned folding chair & slippers + water glass
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), mats.darkMetal);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.04), mats.darkMetal);
  back.position.set(0, 0.24, -0.2);
  chair.add(seat, back);
  chair.position.set(0.65, 0.2, 0.95);
  chair.rotation.set(1.28, 0.6, 0.4);
  group.add(chair);

  // Glass of water on floor east side
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.11, 10), mats.glassJar);
  cup.position.set(1.25, 0.055, 0.45);
  group.add(cup);

  // Slippers by bed
  for (const dz of [-0.08, 0.09]) {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.09), mats.darkMetal);
    slip.position.set(-0.68, 0.02, 0.35 + dz);
    slip.rotation.y = dz > 0 ? 0.24 : -0.12;
    group.add(slip);
  }

  // Ceiling: North-south insulation pipe + empty T8 socket with dangling wire
  const pipe = createInsulatedPipe(mats, d - 0.2, false);
  pipe.rotation.y = Math.PI / 2;
  pipe.position.set(0.55, h - 0.16, 0);
  const emptyT8 = createT8Fixture(mats, false);
  emptyT8.group.position.set(-0.2, h - 0.06, 0.1);
  group.add(pipe, emptyT8.group);

  addInstancedZoneClutter(group, mats, { minX: -1.4, maxX: 1.5, minZ: -1.9, maxZ: 1.9 }, 107, {
    papers: scaleInstancedClutterCount(32, quality),
    rubble: scaleInstancedClutterCount(28, quality),
    scuffs: scaleInstancedClutterCount(24, quality),
  });

  const dust = createFloatingDust(mats, { minX: -1.7, maxX: 1.7, minY: 0.3, maxY: 2.3, minZ: -2.0, maxZ: 2.0 }, 90, 1071);
  group.add(dust);

  // Lighting: Warm 2700K desk lamp key + 4000K door slit fill + cool dark ambient
  const lampLight = new THREE.PointLight(0xffb454, 4.2, 6.8, 1.7);
  lampLight.position.set(-1.32, 0.92, -1.62);
  lampLight.castShadow = true;
  lampLight.shadow.bias = -0.002;
  const slitLight = new THREE.PointLight(0xcbe4f5, 1.35, 3.6, 1.8);
  slitLight.position.set(0.95, 0.18, -d / 2 + 0.28);
  const hemi = new THREE.HemisphereLight(0x3a4354, 0x1b1814, 0.38);
  group.add(lampLight, slitLight, hemi);

  return {
    group,
    backgroundColor: 0x0b0c0e,
    fogColor: 0x0d0e11,
    baseFogDensity: 0.045,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    inspectableProps,
    animate: (elapsed, _delta, loopLevel) => {
      const t = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
      const lv = Number.isFinite(loopLevel) ? Math.max(1, loopLevel) : 1;
      lampLight.intensity = (2.25 + Math.sin(t * 2.8) * 0.06) * Math.max(0.6, 1 - (lv - 1) * 0.08);
      dust.position.y = Math.sin(t * 0.4) * 0.04;
    },
  };
}

/** Z02: B1 Dormitory Corridor (18 x 2.5 x 2.7m) with 12 doors, 0.7m breach gap & flickering T8 */
export function buildZ02(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 18.0;
  const w = 2.5;
  const h = 2.7;

  group.add(
    buildRoomShell({
      width: len,
      depth: w,
      height: h,
      northMat: mats.dormWainscot,
      southMat: mats.dormWainscot,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // Yellow floor guide line along axis
  const guide = new THREE.Mesh(
    new THREE.PlaneGeometry(len - 0.6, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xa38b3a, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  guide.rotation.x = -Math.PI / 2;
  guide.position.y = 0.01;
  group.add(guide);

  // 6 doors per side; 3rd north door ajar onto darkness; middle breach gap on north wall
  for (let i = 0; i < 6; i++) {
    const x = -6.8 + i * 2.7;
    if (i !== 2) {
      const northDoor = createDoorAssembly(mats, {
        style: i === 0 ? 'olive' : 'steel',
        hasBlankPlaque: true,
        ajarAngle: i === 1 ? -0.42 : 0,
      });
      northDoor.position.set(x, 0, -w / 2 + 0.04);
      group.add(northDoor);
    } else {
      // 0.7m wide wall breach gap with exposed rebar & plaster rubble leading to Z06
      const breach = new THREE.Group();
      breach.position.set(x + 1.1, 0, -w / 2 + 0.05);
      const voidBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.95, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x050506 }),
      );
      voidBox.position.y = 0.98;
      breach.add(voidBox);
      for (let r = 0; r < 5; r++) {
        // Short jagged rebar stubs protruding from the left/right masonry edges without blocking the doorway center
        const edgeSign = r % 2 === 0 ? -1 : 1;
        const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), mats.rustedMetal);
        rebar.rotation.z = Math.PI / 2 + edgeSign * 0.22;
        rebar.position.set(edgeSign * 0.43, 0.36 + r * 0.36, 0.04);
        breach.add(rebar);
      }
      group.add(breach);
    }

    const southDoor = createDoorAssembly(mats, {
      style: 'steel',
      hasBlankPlaque: true,
    });
    southDoor.rotation.y = Math.PI;
    southDoor.position.set(x, 0, w / 2 - 0.04);
    group.add(southDoor);
  }

  // East wall: Open stairwell threshold + yellow anti-slip start + red emergency glow
  const stairMouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.25, 1.65),
    new THREE.MeshBasicMaterial({ color: 0x0c0a0b }),
  );
  stairMouth.position.set(len / 2 - 0.05, 1.12, 0);
  group.add(stairMouth);

  // Corridor props: mop cart, toppled bucket, laundry trolley, noticeboard, fire extinguisher
  const cart = new THREE.Group();
  cart.userData.isSolidObstacle = true;
  cart.userData.colliderHalfSize = [0.3, 0.24];
  const tub = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), mats.hazardYellow);
  tub.position.y = 0.3;
  const mopStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.38, 6), mats.woodWorn);
  mopStick.position.set(0.1, 0.72, 0);
  mopStick.rotation.z = -0.25;
  cart.add(tub, mopStick);
  cart.position.set(-2.5, 0, 0.78);
  addContactShadow(cart, mats, 0.75, 0.65, 0.48);
  group.add(cart);

  const ext = createFireExtinguisher(mats);
  ext.position.set(-5.2, 0, -0.96);
  group.add(ext);

  // R14: wall-top cable bundle, two junction boxes and one blank door plate,
  // kept between door openings and clear of the extinguisher / mop cart route.
  const z02Bundle = createCableBundle(mats, 1.6);
  z02Bundle.name = 'z02_cable_bundle_01';
  z02Bundle.position.set(2.6, h - 0.24, w / 2 - 0.10);
  group.add(z02Bundle);

  const z02BoxA = createJunctionBox(mats, 21);
  z02BoxA.name = 'z02_junction_box_01';
  z02BoxA.position.set(-8.05, 1.5, -w / 2 + 0.02);
  group.add(z02BoxA);

  const z02BoxB = createJunctionBox(mats, 22);
  z02BoxB.name = 'z02_junction_box_02';
  z02BoxB.rotation.y = Math.PI;
  z02BoxB.position.set(2.65, 1.5, w / 2 - 0.02);
  group.add(z02BoxB);

  const z02Placard = createWallPlacard(mats, 23, 0.4, 0.28);
  z02Placard.name = 'z02_wall_placard_01';
  z02Placard.position.set(2.1, 1.52, -w / 2 + 0.02);
  group.add(z02Placard);

  // Overhead pipes & 6 T8 fixtures (3rd flickering, 6th steady far cool white)
  const mainPipe = createInsulatedPipe(mats, len - 0.4, true);
  mainPipe.position.set(0, h - 0.18, -0.68);
  group.add(mainPipe);

  let flickerMat: THREE.MeshStandardMaterial | null = null;
  for (let i = 0; i < 6; i++) {
    const fx = -7.0 + i * 2.8;
    const isFar = i === 5;
    const isFlicker = i === 2;
    const t8 = createT8Fixture(mats, isFar || isFlicker, 0xd8eaf5);
    t8.group.position.set(fx, h - 0.06, 0);
    group.add(t8.group);
    if (isFlicker) flickerMat = t8.tubeMat;
  }

  // Optional Loop 2+ pale distant silhouette flash at far end (faceless, abstract)
  const silhouette = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.62, 8),
    new THREE.MeshBasicMaterial({ color: 0xd8dce0, transparent: true, opacity: 0.0 }),
  );
  silhouette.position.set(6.4, 0.82, 0.05);
  group.add(silhouette);

  addInstancedZoneClutter(group, mats, { minX: -8.2, maxX: 8.2, minZ: -1.05, maxZ: 1.05 }, 202, {
    papers: scaleInstancedClutterCount(48, quality),
    rubble: scaleInstancedClutterCount(42, quality),
    scuffs: scaleInstancedClutterCount(36, quality),
  });

  // Lights
  const farLight = new THREE.PointLight(0xd2e7f5, 5.2, 13, 1.5);
  farLight.position.set(7.2, 2.35, 0);
  const flickerLight = new THREE.PointLight(0xcbe2f0, 3.2, 9.5, 1.7);
  flickerLight.position.set(-1.4, 2.35, 0);
  const breachGlow = new THREE.PointLight(0xd99b38, 1.4, 4.5, 1.8);
  breachGlow.position.set(0.2, 1.2, -1.25);
  const stairRed = new THREE.PointLight(0xff3b30, 1.3, 5.0, 1.8);
  stairRed.position.set(8.4, 2.0, 0);
  const hemi = new THREE.HemisphereLight(0x3a4854, 0x161816, 0.42);
  group.add(farLight, flickerLight, breachGlow, stairRed, hemi);

  return {
    group,
    backgroundColor: 0x0a0c0d,
    fogColor: 0x0d1012,
    baseFogDensity: 0.052,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed, _delta, loopLevel) => {
      const wave = Math.sin(elapsed * 19.0) * Math.sin(elapsed * 7.3);
      const on = wave > -0.35;
      flickerLight.intensity = on ? 3.1 : 0.25;
      if (flickerMat) flickerMat.emissiveIntensity = on ? 2.1 : 0.08;
      // Loop 2+ subtle anomaly flash when lamp dips
      const sMat = silhouette.material as THREE.MeshBasicMaterial;
      sMat.opacity = loopLevel >= 2 && !on && Math.sin(elapsed * 1.9) > 0.72 ? 0.32 : 0.0;
    },
  };
}

/**
 * Z03: B1→B0 Stairwell (constant 3.6 × 6.2 m shaft footprint across all loops; height & storeys scale per loop)
 * - F0 (Loop 1): Straight single-flight staircase (no turn, 12 steps, 4.8 m height)
 * - A  (Loop 2): 1-storey switchback (2 flights = 24 steps, 7.0 m height)
 * - B  (Loop 3): 2-storey switchback (4 flights = 48 steps, 11.3 m height)
 * - C  (Loop 4-5): 4-storey switchback (8 flights = 96 steps, 20.0 m height)
 */
export function buildZ03(mats: LabMaterialLibrary, scalePreset: ScalePreset = 'F0', quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 3.6;
  const d = 6.2;

  const stepsPerFlight = 12;
  const stepRise = 0.18;
  const stepRun = 0.26;
  const flightRise = stepsPerFlight * stepRise; // 2.16 m
  const flightRun = stepsPerFlight * stepRun; // 3.12 m (z: +1.56 to -1.56)
  const storeyRise = flightRise * 2; // 4.32 m
  const landingDepth = (d - flightRun) / 2; // 1.54 m
  const slabThick = 0.22;
  const headroom = 2.68;

  const slopeLen = Math.hypot(flightRun, flightRise);
  const slopeAngle = Math.atan2(flightRise, flightRun);
  const railGeo = new THREE.CylinderGeometry(0.026, 0.026, slopeLen + 0.12, 8);
  railGeo.rotateX(Math.PI / 2); // Align cylinder along local Z so rotation.x = ±slopeAngle matches flights

  const addStencilledUpArrow = (x: number, y: number, z: number, rotY = 0, bars = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.016), mats.darkMetal);
    stem.position.set(0, -0.04, 0);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 3), mats.darkMetal);
    head.position.set(0, 0.34, 0);
    g.add(stem, head);
    // Pure geometric floor-level bar indicators (zero text)
    for (let b = 0; b < bars; b++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.016), mats.hazardYellow);
      bar.position.set(0, -0.4 - b * 0.09, 0);
      g.add(bar);
    }
    group.add(g);
  };

  const redLights: THREE.PointLight[] = [];

  // =========================================================================
  // LOOP 1 (F0): Straight single-flight concrete staircase (zero turn!)
  // =========================================================================
  if (scalePreset === 'F0') {
    const h = 4.8; // topY 2.16 + headroom 2.64
    const flightW = 1.96;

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

    // Straight single flight ascending north (centered at x = 0, z: +1.56 → -1.56, y: 0 → 2.16)
    const stepGeo = new THREE.BoxGeometry(flightW, stepRise, stepRun + 0.03);
    const nosingGeo = new THREE.BoxGeometry(flightW - 0.04, 0.018, 0.045);
    const stepInst = new THREE.InstancedMesh(stepGeo, mats.concrete, stepsPerFlight);
    const nosingInst = new THREE.InstancedMesh(nosingGeo, mats.hazardYellow, stepsPerFlight);
    stepInst.castShadow = true;
    stepInst.receiveShadow = true;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < stepsPerFlight; i++) {
      const sy = (i + 0.5) * stepRise;
      const sz = flightRun / 2 - (i + 0.5) * stepRun;
      dummy.position.set(0, sy, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      stepInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, (i + 1) * stepRise + 0.008, flightRun / 2 - i * stepRun - 0.025);
      dummy.updateMatrix();
      nosingInst.setMatrixAt(i, dummy.matrix);
    }
    stepInst.instanceMatrix.needsUpdate = true;
    nosingInst.instanceMatrix.needsUpdate = true;
    stepInst.computeBoundingSphere();
    nosingInst.computeBoundingSphere();
    group.add(stepInst, nosingInst);

    // Solid inclined concrete soffit slab beneath straight flight
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(flightW, 0.18, slopeLen), mats.concrete);
    soffit.position.set(0, flightRise / 2 - 0.12, 0);
    soffit.rotation.x = slopeAngle;
    soffit.receiveShadow = true;
    group.add(soffit);

    // Solid cast-concrete side cheek ledges flanking the straight flight flush to east/west walls
    const cheekW = (w - flightW) / 2; // 0.82 m each side
    for (const side of [-1, 1]) {
      const cx = side * (flightW / 2 + cheekW / 2);
      // Solid concrete step cheek plinth rising to landing level along the side
      const sideBase = new THREE.Mesh(new THREE.BoxGeometry(cheekW - 0.02, 0.42, flightRun + 0.1), mats.concrete);
      sideBase.position.set(cx, 0.21, 0);
      sideBase.receiveShadow = true;
      group.add(sideBase);

      // Sloped concrete stringer curb bordering the steps
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, slopeLen + 0.1), mats.concrete);
      curb.position.set(side * (flightW / 2 + 0.07), flightRise / 2 + 0.12, 0);
      curb.rotation.x = slopeAngle;
      group.add(curb);

      // Rusted stainless handrail + balusters along both sides of the straight flight
      const rail = new THREE.Mesh(railGeo, mats.rustedMetal);
      rail.position.set(side * (flightW / 2 + 0.07), flightRise / 2 + 0.96, 0);
      rail.rotation.x = slopeAngle;
      group.add(rail);

      for (let p = 0; p < 5; p++) {
        const t = p / 4;
        const pz = flightRun / 2 - t * flightRun;
        const py = t * flightRise;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6), mats.rustedMetal);
        post.position.set(side * (flightW / 2 + 0.07), py + 0.5, pz);
        group.add(post);
      }

      // Vertical utility conduit along outer side walls
      const vPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h - 0.2, 8), mats.rustedMetal);
      vPipe.position.set(side * (w / 2 - 0.12), h / 2, -0.4);
      group.add(vPipe);
    }

    // North top landing flush against north, east, and west walls (yTop = 2.16)
    const topLanding = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, slabThick, landingDepth), mats.terrazzoFloor);
    topLanding.position.set(0, flightRise - slabThick / 2, -d / 2 + landingDepth / 2);
    topLanding.receiveShadow = true;
    group.add(topLanding);

    // Side guardrails along the left/right edges of the top landing flanking the straight flight
    for (const side of [-1, 1]) {
      const guardSpan = cheekW - 0.06;
      const gx = side * (w / 2 - guardSpan / 2 - 0.02);
      const guardBar = new THREE.Mesh(new THREE.BoxGeometry(guardSpan, 0.045, 0.045), mats.rustedMetal);
      guardBar.position.set(gx, flightRise + 0.94, -flightRun / 2 - 0.03);
      const midPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.94, 6), mats.rustedMetal);
      midPost.position.set(gx, flightRise + 0.47, -flightRun / 2 - 0.03);
      group.add(guardBar, midPost);
    }

    // Concrete support wall under the north landing front face
    const landingUnder = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, flightRise - slabThick, 0.18), mats.concrete);
    landingUnder.position.set(0, (flightRise - slabThick) / 2, -flightRun / 2 - 0.09);
    group.add(landingUnder);

    // B0 Steel Door flush on north wall directly ahead at top of straight flight
    const topDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0xdff0ff });
    topDoor.position.set(0, flightRise, -d / 2 + 0.06);
    group.add(topDoor);

    // North wall fixtures flanking B0 door
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.16), mats.darkMetal);
    box.position.set(-1.18, flightRise + 1.15, -d / 2 + 0.09);
    const redLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.12, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 2.2 }),
    );
    redLamp.position.set(1.16, flightRise + 1.72, -d / 2 + 0.08);
    group.add(box, redLamp);
    addStencilledUpArrow(-1.18, flightRise + 1.92, -d / 2 + 0.02, 0, 1);

    // Abandoned cardboard box & fire extinguisher on north landing
    const carton = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.4), mats.woodWorn);
    carton.position.set(-1.32, flightRise + 0.18, -2.52);
    carton.rotation.y = 0.24;
    const ext = createFireExtinguisher(mats);
    ext.position.set(1.36, flightRise, -2.62);
    group.add(carton, ext);

    // Overhead conduit pipe running along ceiling
    const ceilPipe = createInsulatedPipe(mats, d - 0.4, false);
    ceilPipe.rotation.y = Math.PI / 2;
    ceilPipe.position.set(-1.25, h - 0.22, 0);
    group.add(ceilPipe);

    // R14: one wall junction box + a short wall-top cable bundle on the east
    // entry wall, above the side plinth and clear of the stair flight / handrail.
    const z03Box = createJunctionBox(mats, 31);
    z03Box.name = 'z03_junction_box_01';
    z03Box.rotation.y = -Math.PI / 2;
    z03Box.position.set(w / 2 - 0.02, 1.5, 2.35);
    group.add(z03Box);

    const z03Bundle = createCableBundle(mats, 1.0);
    z03Bundle.name = 'z03_cable_bundle_01';
    z03Bundle.rotation.y = Math.PI / 2;
    z03Bundle.position.set(w / 2 - 0.08, h - 0.30, 1.9);
    group.add(z03Bundle);

    addInstancedZoneClutter(group, mats, { minX: -1.5, maxX: 1.5, minZ: 1.7, maxZ: 2.95 }, 303, {
      papers: scaleInstancedClutterCount(18, quality),
      rubble: scaleInstancedClutterCount(24, quality),
      scuffs: scaleInstancedClutterCount(18, quality),
    });

    const redLight = new THREE.PointLight(0xff3b30, 3.6, 8.0, 1.6);
    redLight.position.set(1.05, flightRise + 1.55, -2.45);
    redLights.push(redLight);

    const topCold = new THREE.SpotLight(0xd9eeff, 8.5, 11.5, Math.PI / 3.1, 0.5, 1.35);
    topCold.position.set(0, flightRise + 1.85, -2.65);
    topCold.target.position.set(0, 0.35, 1.8);
    const hemi = new THREE.HemisphereLight(0x3a4859, 0x1c1414, 0.42);
    group.add(redLight, topCold, topCold.target, hemi);

    return {
      group,
      backgroundColor: 0x0a0b0d,
      fogColor: 0x0d0e11,
      baseFogDensity: 0.044,
      ambientColor: 0x1a1a22,
      ambientIntensity: 0.35,
      pickables: [],
      animate: (elapsed) => {
        redLight.intensity = 3.4 + Math.sin(elapsed * 2.2) * 0.35;
      },
    };
  }

  // =========================================================================
  // LOOP 2 (A = 1 storey), LOOP 3 (B = 2 storeys), LOOP 4-5 (C = 4 storeys)
  // Exact same 3.6 × 6.2 m shaft footprint; only vertical storeys increase!
  // =========================================================================
  const storeys = scalePreset === 'A' ? 1 : scalePreset === 'B' ? 2 : 4;
  const topY = storeys * storeyRise; // 4.32, 8.64, or 17.28 m
  const h = Math.round((topY + headroom) * 10) / 10; // 7.0, 11.3, or 20.0 m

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

  // Horizontal X layout inside 3.6m shaft:
  // West flight: [-1.80, -0.18] (width 1.62, center -0.99)
  // Central stairwell eye: [-0.18, +0.18] (width 0.36)
  // East flight: [+0.18, +1.80] (width 1.62, center +0.99)
  const flightW = 1.62;
  const westX = -0.99;
  const eastX = 0.99;
  const totalSteps = storeys * 2 * stepsPerFlight;
  const totalBalusters = storeys * 2 * 5;

  const stepGeo = new THREE.BoxGeometry(flightW, stepRise, stepRun + 0.03);
  const nosingGeo = new THREE.BoxGeometry(flightW - 0.04, 0.018, 0.045);
  const balusterGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.92, 6);

  const stepInst = new THREE.InstancedMesh(stepGeo, mats.concrete, totalSteps);
  const nosingInst = new THREE.InstancedMesh(nosingGeo, mats.hazardYellow, totalSteps);
  const balusterInst = new THREE.InstancedMesh(balusterGeo, mats.rustedMetal, totalBalusters);
  stepInst.castShadow = true;
  stepInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let stepIdx = 0;
  let balIdx = 0;

  const redLampMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff3b30,
    emissiveIntensity: 2.2,
  });

  for (let s = 0; s < storeys; s++) {
    const baseY = s * storeyRise;
    const midY = baseY + flightRise;
    const nextY = baseY + storeyRise;

    // --- Flight A: West side ascending north (z: +1.56 → -1.56, y: baseY → midY) ---
    for (let i = 0; i < stepsPerFlight; i++) {
      const sy = baseY + (i + 0.5) * stepRise;
      const sz = flightRun / 2 - (i + 0.5) * stepRun;
      dummy.position.set(westX, sy, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      stepInst.setMatrixAt(stepIdx, dummy.matrix);

      dummy.position.set(westX, baseY + (i + 1) * stepRise + 0.008, flightRun / 2 - i * stepRun - 0.025);
      dummy.updateMatrix();
      nosingInst.setMatrixAt(stepIdx, dummy.matrix);
      stepIdx++;
    }

    const soffitA = new THREE.Mesh(new THREE.BoxGeometry(flightW, 0.18, slopeLen), mats.concrete);
    soffitA.position.set(westX, baseY + flightRise / 2 - 0.12, 0);
    soffitA.rotation.x = slopeAngle;
    soffitA.receiveShadow = true;
    group.add(soffitA);

    const railA = new THREE.Mesh(railGeo, mats.rustedMetal);
    railA.position.set(-0.22, baseY + flightRise / 2 + 0.94, 0);
    railA.rotation.x = slopeAngle;
    group.add(railA);

    for (let p = 0; p < 5; p++) {
      const t = p / 4;
      dummy.position.set(-0.22, baseY + t * flightRise + 0.48, flightRun / 2 - t * flightRun);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      balusterInst.setMatrixAt(balIdx++, dummy.matrix);
    }

    // --- North Mid-Landing (full width 3.58 m at yTop = midY) ---
    const midLanding = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, slabThick, landingDepth), mats.terrazzoFloor);
    midLanding.position.set(0, midY - slabThick / 2, -d / 2 + landingDepth / 2);
    midLanding.receiveShadow = true;
    group.add(midLanding);

    // Guardrail across central eye at north mid-landing
    const northEyeRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.045), mats.rustedMetal);
    northEyeRail.position.set(0, midY + 0.92, -flightRun / 2 - 0.03);
    group.add(northEyeRail);

    // North mid-landing wall fixtures: up-arrow with storey bars + red emergency lamp + breaker box / props
    addStencilledUpArrow(0, midY + 1.15, -d / 2 + 0.02, 0, s + 1);

    const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.09), redLampMat);
    redLamp.position.set(0.72, midY + 1.62, -d / 2 + 0.08);
    group.add(redLamp);

    if (s === 0 || s === storeys - 1) {
      const breaker = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.16), mats.darkMetal);
      breaker.position.set(-0.92, midY + 1.25, -d / 2 + 0.09);
      group.add(breaker);
    }

    if (s % 2 === 0) {
      const carton = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.4), mats.woodWorn);
      carton.position.set(-1.35, midY + 0.18, -2.55);
      carton.rotation.y = 0.25 + s * 0.15;
      group.add(carton);
    } else {
      const ext = createFireExtinguisher(mats);
      ext.position.set(1.38, midY, -2.62);
      group.add(ext);
    }

    // Red emergency light per storey (keeps tall 2- and 4-storey shafts readable and moody)
    const rLight = new THREE.PointLight(0xff3b30, storeys >= 4 ? 3.5 : 3.8, storeys >= 4 ? 7.6 : 8.0, 1.6);
    rLight.position.set(0.6, midY + 1.4, -2.45);
    group.add(rLight);
    redLights.push(rLight);

    // --- Flight B: East side ascending south (z: -1.56 → +1.56, y: midY → nextY) ---
    for (let i = 0; i < stepsPerFlight; i++) {
      const sy = midY + (i + 0.5) * stepRise;
      const sz = -flightRun / 2 + (i + 0.5) * stepRun;
      dummy.position.set(eastX, sy, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      stepInst.setMatrixAt(stepIdx, dummy.matrix);

      dummy.position.set(eastX, midY + (i + 1) * stepRise + 0.008, -flightRun / 2 + i * stepRun + 0.025);
      dummy.updateMatrix();
      nosingInst.setMatrixAt(stepIdx, dummy.matrix);
      stepIdx++;
    }

    const soffitB = new THREE.Mesh(new THREE.BoxGeometry(flightW, 0.18, slopeLen), mats.concrete);
    soffitB.position.set(eastX, midY + flightRise / 2 - 0.12, 0);
    soffitB.rotation.x = -slopeAngle;
    soffitB.receiveShadow = true;
    group.add(soffitB);

    const railB = new THREE.Mesh(railGeo, mats.rustedMetal);
    railB.position.set(0.22, midY + flightRise / 2 + 0.94, 0);
    railB.rotation.x = -slopeAngle;
    group.add(railB);

    for (let p = 0; p < 5; p++) {
      const t = p / 4;
      dummy.position.set(0.22, midY + t * flightRise + 0.48, -flightRun / 2 + t * flightRun);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      balusterInst.setMatrixAt(balIdx++, dummy.matrix);
    }

    // --- South Landing at yTop = nextY ---
    if (s < storeys - 1) {
      // Full-width inter-floor turnaround landing joining Flight sB (east) → Flight (s+1)A (west)
      const turnLanding = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, slabThick, landingDepth), mats.terrazzoFloor);
      turnLanding.position.set(0, nextY - slabThick / 2, d / 2 - landingDepth / 2);
      turnLanding.receiveShadow = true;
      group.add(turnLanding);

      const southEyeRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.045), mats.rustedMetal);
      southEyeRail.position.set(0, nextY + 0.92, flightRun / 2 + 0.03);
      group.add(southEyeRail);

      // Subtle architectural concrete floor-band trim + stencilled up-arrow on south turnaround wall
      addStencilledUpArrow(0, nextY + 1.2, d / 2 - 0.02, Math.PI, s + 1);
      const extTurn = createFireExtinguisher(mats);
      extTurn.position.set(-1.42, nextY, 2.72);
      group.add(extTurn);
    } else {
      // Top storey east-half landing + B0 Steel Door flush on south outer wall
      const topLandingW = 1.82;
      const topLanding = new THREE.Mesh(new THREE.BoxGeometry(topLandingW, slabThick, landingDepth), mats.terrazzoFloor);
      topLanding.position.set(w / 2 - topLandingW / 2 - 0.01, nextY - slabThick / 2, d / 2 - landingDepth / 2);
      topLanding.receiveShadow = true;
      group.add(topLanding);

      // Guardrail along open west edge of top landing
      const topGuard = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, landingDepth), mats.rustedMetal);
      topGuard.position.set(0.04, nextY + 0.92, d / 2 - landingDepth / 2);
      const topPost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6), mats.rustedMetal);
      topPost1.position.set(0.04, nextY + 0.46, flightRun / 2 + 0.08);
      const topPost2 = topPost1.clone();
      topPost2.position.z = d / 2 - 0.14;
      group.add(topGuard, topPost1, topPost2);

      // B0 Steel Door leaking cold white light flush on south wall (zero ceiling clipping: headroom 2.68m > 2.15m)
      const topDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0xdff0ff });
      topDoor.rotation.y = Math.PI;
      topDoor.position.set(eastX, nextY, d / 2 - 0.06);
      group.add(topDoor);
    }

    // Wall-mounted horizontal concrete slab band markers on east/west outer walls per storey
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, d - 0.1), mats.darkMetal);
      band.position.set(side * (w / 2 - 0.03), nextY - 0.07, 0);
      group.add(band);
    }
  }

  stepInst.instanceMatrix.needsUpdate = true;
  nosingInst.instanceMatrix.needsUpdate = true;
  balusterInst.instanceMatrix.needsUpdate = true;
  stepInst.computeBoundingSphere();
  nosingInst.computeBoundingSphere();
  balusterInst.computeBoundingSphere();
  group.add(stepInst, nosingInst, balusterInst);

  // Full-height vertical through-conduits running floor-to-ceiling in shaft corners
  for (const [px, pz] of [
    [-w / 2 + 0.12, -d / 2 + 0.12],
    [w / 2 - 0.12, d / 2 - 0.12],
  ]) {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h - 0.1, 8), mats.rustedMetal);
    riser.position.set(px, h / 2, pz);
    group.add(riser);
  }

  // Ground entry floor clutter (y = 0)
  addInstancedZoneClutter(group, mats, { minX: -1.5, maxX: 1.5, minZ: 1.65, maxZ: 2.9 }, 303, {
    papers: scaleInstancedClutterCount(24, quality),
    rubble: scaleInstancedClutterCount(32, quality),
    scuffs: scaleInstancedClutterCount(22, quality),
  });

  // Top cold white spotlight spilling down from the B0 top landing door
  const topCold = new THREE.SpotLight(0xd9eeff, storeys >= 4 ? 11.0 : 9.0, Math.max(12, h * 0.95), Math.PI / 3.0, 0.52, 1.25);
  topCold.position.set(eastX, topY + 1.85, d / 2 - 0.45);
  topCold.target.position.set(0, Math.max(1.8, topY - 4.2), -1.6);
  const hemi = new THREE.HemisphereLight(0x3a4859, 0x1c1414, 0.42);
  group.add(topCold, topCold.target, hemi);

  return {
    group,
    backgroundColor: 0x0a0b0d,
    fogColor: 0x0d0e11,
    baseFogDensity: storeys === 1 ? 0.044 : storeys === 2 ? 0.030 : 0.018,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed) => {
      redLights.forEach((light, idx) => {
        const base = storeys >= 4 ? 3.3 : 3.6;
        light.intensity = base + Math.sin(elapsed * 2.2 + idx * 1.4) * 0.35;
      });
    },
  };
}

/**
 * Z04: B0 Ground Lobby — sealed exits (unified open hall across all loops; zero room partitioning!)
 * - F0 (Loop 1): 12.0 × 9.0 × 4.2 m
 * - A  (Loop 2): 17.0 × 12.7 × 4.5 m
 * - B  (Loop 3): 24.0 × 18.0 × 4.8 m
 * - C  (Loop 4-5): 36.0 × 27.0 × 5.4 m
 */
export function buildZ04(mats: LabMaterialLibrary, scalePreset: ScalePreset = 'F0', quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const dimsByScale: Record<ScalePreset, [number, number, number]> = {
    F0: [12.0, 9.0, 4.2],
    A: [17.0, 12.7, 4.5],
    B: [24.0, 18.0, 4.8],
    C: [36.0, 27.0, 5.4],
  };
  const [w, d, h] = dimsByScale[scalePreset];
  const scaleFactor = w / 12.0;

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.glassBlock,
      floorMat: mats.terrazzoFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // Reception counter south-center (stone top, frosted acrylic screen, phone, blank ledger)
  const deskW = Math.min(6.2, 3.4 + (w - 12.0) * 0.11);
  const counter = new THREE.Group();
  counter.userData.isSolidObstacle = true;
  counter.userData.colliderHalfSize = [deskW / 2, 0.48];
  counter.position.set(-w * 0.067, 0, d * 0.178);
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(deskW, 1.05, 0.85), mats.concrete);
  deskBody.position.y = 0.525;
  deskBody.castShadow = true;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(deskW + 0.12, 0.08, 0.96), mats.fabricPale);
  deskTop.position.y = 1.09;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(deskW - 0.8, 0.72, 0.04), mats.glassJar);
  screen.position.set(0, 1.48, -0.25);
  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), mats.paper);
  ledger.position.set(deskW * 0.19, 1.14, 0.14);
  ledger.rotation.y = 0.18;
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.18), mats.darkMetal);
  phone.position.set(-deskW * 0.22, 1.16, 0.12);
  counter.add(deskBody, deskTop, screen, ledger, phone);
  addContactShadow(counter, mats, deskW + 0.4, 1.35, 0.55);
  group.add(counter);

  // North outer wall: Black granite stele + dead flower bouquet flush to north wall
  const stele = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 2.35, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.28, metalness: 0.22 }),
  );
  stele.userData.isSolidObstacle = true;
  stele.userData.colliderHalfSize = [0.74, 0.16];
  stele.position.set(0.2, 1.18, -d / 2 + 0.35);
  stele.castShadow = true;
  const bouquet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), mats.leatherOld);
  bouquet.position.set(0.2, 0.14, -d / 2 + 0.72);
  bouquet.rotation.x = 1.35;
  group.add(stele, bouquet);

  // Old faded bulletin board flush on north wall to the left of the stele
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.06), mats.woodWorn);
  board.position.set(-w * 0.28, 1.65, -d / 2 + 0.05);
  group.add(board);

  // East outer wall: Welded-shut exit gate with chains & padlock + rusted 3-arm turnstile line in front
  const gateZ = -d * 0.178;
  const weldedGate = createDoorAssembly(mats, { style: 'welded', width: 2.2, height: 2.6 });
  weldedGate.rotation.y = -Math.PI / 2;
  weldedGate.position.set(w / 2 - 0.08, 0, gateZ);
  group.add(weldedGate);

  const turnstileCount = scalePreset === 'F0' ? 1 : scalePreset === 'A' ? 2 : 3;
  for (let t = 0; t < turnstileCount; t++) {
    const turnstile = new THREE.Group();
    turnstile.userData.isSolidObstacle = true;
    turnstile.userData.colliderHalfSize = [0.22, 0.3];
    const tz = gateZ + 1.2 + (t - (turnstileCount - 1) / 2) * 1.35;
    turnstile.position.set(w / 2 - 2.8, 0, tz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.85), mats.rustedMetal);
    post.position.y = 0.475;
    turnstile.add(post);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), mats.oldMirror);
      arm.position.set(0.25, 0.78, 0);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = (i * Math.PI * 2) / 3;
      turnstile.add(arm);
    }
    addContactShadow(turnstile, mats, 0.9, 1.1, 0.5);
    group.add(turnstile);
  }

  // Southwest jammed half-open stainless elevator doors flush on west wall
  const elev = new THREE.Group();
  elev.position.set(-w / 2 + 0.08, 0, d * 0.288);
  elev.rotation.y = Math.PI / 2;
  const elevVoid = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.25, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x040506 }),
  );
  elevVoid.position.y = 1.12;
  const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.2, 0.06), mats.oldMirror);
  leafL.position.set(-0.56, 1.1, 0.08);
  const leafR = leafL.clone();
  leafR.position.x = 0.56;
  elev.add(elevVoid, leafL, leafR);
  group.add(elev);

  // R13-C: one supply cart parked along the south-west blank wall, clear of the
  // entry route, the reception counter and the welded gate.
  const z04Cart = createSupplyCart(mats);
  z04Cart.name = 'z04_supply_cart_01';
  z04Cart.position.set(-w / 2 + 0.75, 0, d * 0.34);
  z04Cart.rotation.y = Math.PI / 2;
  group.add(z04Cart);

  // Open-plan structural concrete columns ONLY in larger B/C halls (never partitioning into rooms!)
  if (scalePreset === 'B' || scalePreset === 'C') {
    const colXs = scalePreset === 'C' ? [-w * 0.3, 0, w * 0.3] : [-w * 0.26, w * 0.26];
    const colZs = [-d * 0.28, d * 0.28];
    for (const cx of colXs) {
      for (const cz of colZs) {
        // Keep central counter & north stele sightlines completely clear
        if (Math.abs(cx) < 1.5 && cz > 0) continue;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.58, h, 0.58), mats.concrete);
        col.userData.isSolidObstacle = true;
        col.userData.colliderHalfSize = [0.3, 0.3];
        col.position.set(cx, h / 2, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
      }
    }
  }

  // Waiting benches neatly flush along south outer wall in expanded A/B/C lobbies
  if (scalePreset !== 'F0') {
    const benchCount = scalePreset === 'A' ? 2 : scalePreset === 'B' ? 3 : 4;
    for (let b = 0; b < benchCount; b++) {
      const bx = -w * 0.32 + (b / Math.max(1, benchCount - 1)) * (w * 0.64);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 0.52), mats.woodWorn);
      bench.userData.isSolidObstacle = true;
      bench.userData.colliderHalfSize = [0.93, 0.26];
      bench.position.set(bx, 0.225, d / 2 - 0.52);
      group.add(bench);
    }
    const ext = createFireExtinguisher(mats);
    ext.position.set(w / 2 - 0.35, 0, d / 2 - 0.35);
    group.add(ext);
  }

  // Yellow tactile line + dark drag mark toward welded gate
  const tactileLen = w - 3.6;
  const tactile = new THREE.Mesh(new THREE.PlaneGeometry(tactileLen, 0.24), mats.hazardYellow);
  tactile.rotation.x = -Math.PI / 2;
  tactile.position.set(0.6, 0.012, gateZ);
  const drag = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(7.5, 4.6 * scaleFactor * 0.7), 0.48),
    new THREE.MeshBasicMaterial({ map: mats.contactShadowTex, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  drag.rotation.x = -Math.PI / 2;
  drag.position.set(w / 2 - 3.6, 0.016, gateZ + 0.2);
  group.add(tactile, drag);

  // Ceiling suspended ventilation duct + emergency T8 array (keeps eerie half-lit / half-dead rhythm)
  const duct = new THREE.Mesh(new THREE.BoxGeometry(w - 1.5, 0.36, 0.55), mats.darkMetal);
  duct.position.set(0, h - 0.26, gateZ - 0.2);
  group.add(duct);

  const lampCols = scalePreset === 'F0' ? 4 : scalePreset === 'A' ? 4 : scalePreset === 'B' ? 5 : 6;
  const lampRows = scalePreset === 'F0' ? 1 : scalePreset === 'A' ? 2 : 3;
  for (let r = 0; r < lampRows; r++) {
    const lz = lampRows === 1 ? 0.2 : -d * 0.3 + (r / (lampRows - 1)) * (d * 0.6);
    for (let i = 0; i < lampCols; i++) {
      const lx = -w * 0.34 + (i / Math.max(1, lampCols - 1)) * (w * 0.68);
      const lit = (i + r) % 2 === 1;
      const t8 = createT8Fixture(mats, lit, 0xd4e6e2);
      t8.group.position.set(lx, h - 0.08, lz);
      group.add(t8.group);
    }
  }

  addInstancedZoneClutter(
    group,
    mats,
    { minX: -w / 2 + 0.8, maxX: w / 2 - 0.8, minZ: -d / 2 + 0.7, maxZ: d / 2 - 0.7 },
    404,
    {
      papers: scaleInstancedClutterCount(Math.round(38 * Math.min(2.6, scaleFactor)), quality),
      rubble: scaleInstancedClutterCount(Math.round(34 * Math.min(2.6, scaleFactor)), quality),
      scuffs: scaleInstancedClutterCount(Math.round(32 * Math.min(2.6, scaleFactor)), quality),
    },
  );

  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.5, maxX: w / 2 - 0.5, minY: 0.4, maxY: h - 0.6, minZ: -d / 2 + 0.5, maxZ: d / 2 - 0.5 },
    Math.min(240, Math.round(110 * scaleFactor)),
    4041,
  );
  group.add(dust);

  // Evenly distributed eerie grey-green lobby lighting scaling cleanly with hall size
  const l1 = new THREE.PointLight(0xd2e6e4, 5.8 + (scaleFactor - 1) * 1.4, Math.max(12, w * 0.75), 1.45);
  l1.position.set(-w * 0.14, h - 0.5, d * 0.06);
  l1.castShadow = true;
  const l2 = new THREE.PointLight(0xcbe0de, 4.8 + (scaleFactor - 1) * 1.2, Math.max(11, w * 0.7), 1.45);
  l2.position.set(w * 0.22, h - 0.5, -d * 0.08);
  group.add(l1, l2);

  if (scalePreset === 'B' || scalePreset === 'C') {
    const l3 = new THREE.PointLight(0x9fb8b6, 4.5, w * 0.65, 1.5);
    l3.position.set(-w * 0.28, h - 0.6, -d * 0.26);
    const l4 = new THREE.PointLight(0x9fb8b6, 4.2, w * 0.65, 1.5);
    l4.position.set(w * 0.26, h - 0.6, d * 0.24);
    group.add(l3, l4);
  }

  const hemi = new THREE.HemisphereLight(0x526160, 0x161a19, 0.44);
  group.add(hemi);

  return {
    group,
    backgroundColor: 0x0c0f0e,
    fogColor: 0x0e1211,
    baseFogDensity: scalePreset === 'F0' ? 0.048 : scalePreset === 'A' ? 0.038 : scalePreset === 'B' ? 0.028 : 0.02,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed) => {
      dust.position.y = Math.sin(elapsed * 0.25) * 0.08;
    },
  };
}

/** Z05: B0 Welcome Corridor / Lamp Gallery (22 x 2.5 x 3.0m) */
export function buildZ05(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 22.0;
  const w = 2.5;
  const h = 3.0;

  group.add(
    buildRoomShell({
      width: len,
      depth: w,
      height: h,
      northMat: mats.tileOffWhite,
      southMat: mats.tileOffWhite,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.terrazzoGreenFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // 6 dead display lightboxes alternating with 2 projecting specimen vitrines
  for (let i = 0; i < 6; i++) {
    const x = -8.2 + i * 3.1;
    const zSide = i % 2 === 0 ? -w / 2 + 0.08 : w / 2 - 0.08;
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.96, 0.14), mats.darkMetal);
    box.position.set(x, 1.6, zSide);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.82), mats.glassBlock);
    face.position.set(x, 1.6, zSide + (zSide < 0 ? 0.08 : -0.08));
    if (zSide > 0) face.rotation.y = Math.PI;
    group.add(box, face);
  }

  // 2 specimen vitrines with yellowed specimen jars
  for (const vx of [-3.2, 3.2]) {
    const vit = new THREE.Group();
    vit.userData.isSolidObstacle = true;
    vit.userData.colliderHalfSize = [0.72, 0.26];
    vit.position.set(vx, 0, w / 2 - 0.28);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.45), mats.darkMetal);
    plinth.position.y = 0.45;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.95, 0.42), mats.glassJar);
    glass.position.y = 1.38;
    vit.add(plinth, glass);
    for (let j = -1; j <= 1; j++) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 10), mats.amberPlastic);
      jar.position.set(j * 0.36, 1.12, 0);
      vit.add(jar);
    }
    // R13-C: a single shared specimen jar as a horror hint inside the first vitrine.
    if (vx === -3.2) {
      const z05Jar = createSpecimenJar(mats, 51);
      z05Jar.name = 'z05_specimen_jar_01';
      z05Jar.position.set(0.36, 0.9, 0);
      vit.add(z05Jar);
    }
    group.add(vit);
  }

  // Far east welded-shut door + 2 empty crates
  const welded = createDoorAssembly(mats, { style: 'welded' });
  welded.rotation.y = -Math.PI / 2;
  welded.position.set(len / 2 - 0.05, 0, 0);
  group.add(welded);

  // R13-C: shared staggered crate stack replaces the two bare inline crates.
  const z05Crates = createCrateStack(mats, 52, 2);
  z05Crates.name = 'z05_crate_stack_01';
  z05Crates.position.set(9.6, 0, 0.1);
  z05Crates.rotation.y = 0.2;
  group.add(z05Crates);

  // 6 pendant lamps: first 5 dead, ONLY last burning warm white
  for (let i = 0; i < 6; i++) {
    const px = -8.5 + i * 3.5;
    const drop = 0.55 + (i % 3) * 0.12;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, drop, 6), mats.darkMetal);
    cord.position.set(px, h - drop / 2, 0);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 10, 1, true), mats.darkMetal);
    shade.position.set(px, h - drop, 0);
    const lit = i === 5;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: lit ? 0xffe8c2 : 0x383a3c }),
    );
    bulb.position.set(px, h - drop - 0.06, 0);
    group.add(cord, shade, bulb);
  }

  addInstancedZoneClutter(group, mats, { minX: -10.2, maxX: 10.2, minZ: -1.0, maxZ: 1.0 }, 505, {
    papers: scaleInstancedClutterCount(34, quality),
    rubble: scaleInstancedClutterCount(32, quality),
    scuffs: scaleInstancedClutterCount(30, quality),
  });

  // Single warm white pendant light at far end
  const warmEnd = new THREE.PointLight(0xffddb0, 7.5, 16, 1.35);
  warmEnd.position.set(9.0, 2.25, 0);
  warmEnd.castShadow = true;
  const nearFill = new THREE.PointLight(0x8aa199, 1.2, 8, 1.8);
  nearFill.position.set(-9.5, 2.2, 0);
  const hemi = new THREE.HemisphereLight(0x2a3330, 0x101412, 0.35);
  group.add(warmEnd, nearFill, hemi);

  return {
    group,
    backgroundColor: 0x070908,
    fogColor: 0x090c0b,
    baseFogDensity: 0.06,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    animate: (elapsed) => {
      warmEnd.intensity = 7.3 + Math.sin(elapsed * 3.4) * 0.22;
    },
  };
}

/** Z06: Maintenance Shaft behind B1 wall gap (6.0 x 1.45 x 2.7m + 4m ladder shaft) */
export function buildZ06(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 6.0;
  const w = 1.45;
  const h = 2.7;

  group.add(
    buildRoomShell({
      width: len,
      depth: w,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.steelGrating,
      ceilingMat: mats.concrete,
    }),
  );

  // Left wall lagged steam pipes + red valve wheel
  for (const py of [0.85, 1.45, 2.05]) {
    const p = createInsulatedPipe(mats, len - 0.3, py === 1.45);
    p.position.set(0, py, -w / 2 + 0.14);
    group.add(p);
  }

  // Right wall coiled cables + cable hook (spaced cleanly clear of south Z22 doorway at x = +1.45)
  const coilXs = [-1.6, -0.35, 2.35];
  coilXs.forEach((cx) => {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), mats.darkMetal);
    coil.position.set(cx, 1.32, w / 2 - 0.06);
    group.add(coil);
  });

  // R12 shared fixtures: red handwheel on the lagged steam pipe, overhead cable
  // tray, and a frost/icicle cluster beside the insulation run. All are wall or
  // ceiling mounted so the narrow repair passage stays walkable.
  const shaftWheel = createValveHandwheel(mats);
  shaftWheel.position.set(-1.2, 1.45, -w / 2 + 0.22);
  group.add(shaftWheel);

  const shaftTray = createCableTray(mats, 4.4);
  shaftTray.position.set(0.2, h - 0.18, 0.08);
  group.add(shaftTray);

  const shaftFrost = createIcicleCluster(mats, 5, 0.8);
  shaftFrost.position.set(1.5, h - 0.14, -w / 2 + 0.34);
  group.add(shaftFrost);

  // Far east vertical ladder descending into dark 4m shaft (offset cleanly to north side of east doorway)
  const shaftWell = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 4.2, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, side: THREE.BackSide }),
  );
  shaftWell.position.set(len / 2 - 0.65, -2.1, 0);
  group.add(shaftWell);

  const ladder = new THREE.Group();
  ladder.position.set(len / 2 - 0.62, 0, -0.44);
  for (const lz of [-0.14, 0.14]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 6.2, 8), mats.rustedMetal);
    rail.position.set(0, -0.9, lz);
    ladder.add(rail);
  }
  for (let ry = -3.6; ry <= 2.1; ry += 0.32) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), mats.rustedMetal);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(0, ry, 0);
    ladder.add(rung);
  }
  group.add(ladder);

  // Hanging amber 3000K caged work lamp
  const cage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xffc663, emissive: 0xffaa33, emissiveIntensity: 2.4 }),
  );
  cage.position.set(0.35, h - 0.32, 0);
  group.add(cage);

  addInstancedZoneClutter(group, mats, { minX: -2.6, maxX: 1.8, minZ: -0.45, maxZ: 0.45 }, 606, {
    papers: scaleInstancedClutterCount(10, quality),
    rubble: scaleInstancedClutterCount(65, quality),
    scuffs: scaleInstancedClutterCount(20, quality),
    tint: 0x5c4738,
  });

  const mist = createFloatingDust(mats, { minX: -2.5, maxX: 2.5, minY: 0.05, maxY: 0.55, minZ: -0.5, maxZ: 0.5 }, 45, 6061, {
    isMist: true,
    size: 1.2,
    opacity: 0.22,
  });
  group.add(mist);

  const workLight = new THREE.PointLight(0xffb547, 5.2, 6.5, 1.7);
  workLight.position.set(0.35, h - 0.42, 0);
  workLight.castShadow = true;
  const b2Glow = new THREE.PointLight(0x88b59f, 2.2, 6.0, 1.5);
  b2Glow.position.set(2.4, -3.2, 0);
  const hemi = new THREE.HemisphereLight(0x3a3228, 0x101112, 0.32);
  group.add(workLight, b2Glow, hemi);

  return {
    group,
    backgroundColor: 0x09090a,
    fogColor: 0x0c0b0a,
    baseFogDensity: 0.056,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.32,
    pickables: [],
    animate: (elapsed) => {
      cage.rotation.z = Math.sin(elapsed * 1.4) * 0.05;
      workLight.position.x = 0.35 + Math.sin(elapsed * 1.4) * 0.03;
    },
  };
}
