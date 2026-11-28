import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createInsulatedPipe,
  createNightstandWithLamp,
  createSingleBed,
  createT8Fixture,
} from '../props';
import type { BuiltZoneResult } from './types';

/** Z01: B1 107 Starting Room (3.8 x 4.5 x 2.7m) */
export function buildZ01(mats: LabMaterialLibrary): BuiltZoneResult {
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
    papers: 32,
    rubble: 28,
    scuffs: 24,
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
    animate: (elapsed, _delta, loopLevel) => {
      lampLight.intensity = (4.1 + Math.sin(elapsed * 2.8) * 0.08) * (1 - (loopLevel - 1) * 0.08);
      dust.position.y = Math.sin(elapsed * 0.4) * 0.04;
    },
  };
}

/** Z02: B1 Dormitory Corridor (18 x 2.3 x 2.7m) with 12 doors, 0.7m breach gap & flickering T8 */
export function buildZ02(mats: LabMaterialLibrary): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 18.0;
  const w = 2.3;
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
      breach.position.set(x + 1.1, 0, -w / 2 + 0.02);
      const voidBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.95, 0.14),
        new THREE.MeshBasicMaterial({ color: 0x050506 }),
      );
      voidBox.position.y = 0.98;
      breach.add(voidBox);
      for (let r = 0; r < 5; r++) {
        const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.82, 6), mats.rustedMetal);
        rebar.rotation.z = Math.PI / 2 + (r % 2 === 0 ? 0.18 : -0.14);
        rebar.position.set(0, 0.35 + r * 0.36, 0.06);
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
  const tub = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), mats.hazardYellow);
  tub.position.y = 0.3;
  const mopStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.38, 6), mats.woodWorn);
  mopStick.position.set(0.1, 0.72, 0);
  mopStick.rotation.z = -0.25;
  cart.add(tub, mopStick);
  cart.position.set(-2.5, 0, 0.72);
  addContactShadow(cart, mats, 0.75, 0.65, 0.48);
  group.add(cart);

  const ext = createFireExtinguisher(mats);
  ext.position.set(-5.2, 0, -0.92);
  group.add(ext);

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

  addInstancedZoneClutter(group, mats, { minX: -8.2, maxX: 8.2, minZ: -0.95, maxZ: 0.95 }, 202, {
    papers: 48,
    rubble: 42,
    scuffs: 36,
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

/** Z03: B1→B0 Switchback Stairwell */
export function buildZ03(mats: LabMaterialLibrary): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 3.6;
  const d = 6.2;
  const h = 6.4;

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

  // Flight 1 (west side, 12 steps ascending north)
  for (let i = 0; i < 12; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.32), mats.concrete);
    step.position.set(-0.9, 0.09 + i * 0.18, 2.2 - i * 0.29);
    step.castShadow = true;
    step.receiveShadow = true;
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.018, 0.045), mats.hazardYellow);
    nosing.position.set(-0.9, 0.185 + i * 0.18, 2.34 - i * 0.29);
    group.add(step, nosing);
  }

  // Mid landing (north end, 2.4m deep)
  const landing = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.22, 2.1), mats.terrazzoFloor);
  landing.position.set(0, 2.16, -2.05);
  landing.receiveShadow = true;
  group.add(landing);

  // Flight 2 (east side, 12 steps ascending south to B0 landing)
  for (let i = 0; i < 12; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.32), mats.concrete);
    step.position.set(0.9, 2.34 + i * 0.18, -1.0 + i * 0.29);
    step.castShadow = true;
    step.receiveShadow = true;
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.018, 0.045), mats.hazardYellow);
    nosing.position.set(0.9, 2.435 + i * 0.18, -1.14 + i * 0.29);
    group.add(step, nosing);
  }

  // Upper landing & B0 door leaking cold white light
  const topLanding = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.4), mats.terrazzoFloor);
  topLanding.position.set(0.9, 4.42, 2.4);
  group.add(topLanding);

  const topDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0xdff0ff });
  topDoor.rotation.y = Math.PI;
  topDoor.position.set(0.9, 4.53, d / 2 - 0.06);
  group.add(topDoor);

  // Center rusted stainless handrail + central shaft wall
  const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 4.2, 8), mats.rustedMetal);
  rail1.position.set(-0.08, 1.85, 0.45);
  rail1.rotation.x = 0.56;
  const rail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 4.2, 8), mats.rustedMetal);
  rail2.position.set(0.08, 3.95, 0.45);
  rail2.rotation.x = -0.56;
  group.add(rail1, rail2);

  // Landing wall: half-open distribution box + red emergency lamp + stencilled up-arrow
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.16), mats.darkMetal);
  box.position.set(-0.85, 3.35, -d / 2 + 0.1);
  const redLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.12, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 2.2 }),
  );
  redLamp.position.set(0.6, 3.7, -d / 2 + 0.08);
  // Stencilled up-arrow (pure geometry)
  const arrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.015), mats.darkMetal);
  arrowStem.position.set(0.0, 3.15, -d / 2 + 0.02);
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 3), mats.darkMetal);
  arrowHead.position.set(0.0, 3.55, -d / 2 + 0.02);
  group.add(box, redLamp, arrowStem, arrowHead);

  // Abandoned cardboard box on landing
  const carton = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.42), mats.woodWorn);
  carton.position.set(-1.35, 2.46, -2.55);
  carton.rotation.y = 0.25;
  group.add(carton);

  addInstancedZoneClutter(group, mats, { minX: -1.5, maxX: 1.5, minZ: -2.8, maxZ: 2.8 }, 303, {
    papers: 26,
    rubble: 36,
    scuffs: 24,
  });

  // Lighting
  const redLight = new THREE.PointLight(0xff3b30, 3.8, 7.5, 1.7);
  redLight.position.set(0.5, 3.5, -2.6);
  const topCold = new THREE.SpotLight(0xd9eeff, 7.5, 11, Math.PI / 3.4, 0.55, 1.4);
  topCold.position.set(0.9, 5.4, 2.6);
  topCold.target.position.set(-0.2, 2.2, -1.6);
  const hemi = new THREE.HemisphereLight(0x3a4859, 0x1c1414, 0.38);
  group.add(redLight, topCold, topCold.target, hemi);

  return {
    group,
    backgroundColor: 0x0a0b0d,
    fogColor: 0x0d0e11,
    baseFogDensity: 0.05,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed) => {
      redLight.intensity = 3.5 + Math.sin(elapsed * 2.2) * 0.35;
    },
  };
}

/** Z04: B0 Ground Lobby (12 x 9 x 4.2m) — sealed exits */
export function buildZ04(mats: LabMaterialLibrary): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 12.0;
  const d = 9.0;
  const h = 4.2;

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
  const counter = new THREE.Group();
  counter.position.set(-0.8, 0, 1.6);
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.85), mats.concrete);
  deskBody.position.y = 0.525;
  deskBody.castShadow = true;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.08, 0.96), mats.fabricPale);
  deskTop.position.y = 1.09;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.04), mats.glassJar);
  screen.position.set(0, 1.48, -0.25);
  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), mats.paper);
  ledger.position.set(0.65, 1.14, 0.14);
  ledger.rotation.y = 0.18;
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.18), mats.darkMetal);
  phone.position.set(-0.75, 1.16, 0.12);
  counter.add(deskBody, deskTop, screen, ledger, phone);
  addContactShadow(counter, mats, 3.8, 1.35, 0.55);
  group.add(counter);

  // North wall: Black granite stele + dead flower bouquet
  const stele = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 2.35, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.28, metalness: 0.22 }),
  );
  stele.position.set(0.2, 1.18, -d / 2 + 0.35);
  stele.castShadow = true;
  const bouquet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), mats.leatherOld);
  bouquet.position.set(0.2, 0.14, -d / 2 + 0.72);
  bouquet.rotation.x = 1.35;
  group.add(stele, bouquet);

  // East side: Rusted 3-arm turnstile + welded-shut gate with chains & padlock
  const turnstile = new THREE.Group();
  turnstile.position.set(3.2, 0, -0.4);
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

  const weldedGate = createDoorAssembly(mats, { style: 'welded', width: 2.2, height: 2.6 });
  weldedGate.rotation.y = -Math.PI / 2;
  weldedGate.position.set(w / 2 - 0.08, 0, -1.6);
  group.add(weldedGate);

  // Southwest jammed half-open stainless elevator doors onto pitch black
  const elev = new THREE.Group();
  elev.position.set(-w / 2 + 0.08, 0, 2.6);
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

  // Yellow tactile line + dark drag mark toward welded gate
  const tactile = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.24), mats.hazardYellow);
  tactile.rotation.x = -Math.PI / 2;
  tactile.position.set(0.6, 0.012, -1.6);
  const drag = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.45),
    new THREE.MeshBasicMaterial({ map: mats.contactShadowTex, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  drag.rotation.x = -Math.PI / 2;
  drag.position.set(2.4, 0.016, -1.4);
  group.add(tactile, drag);

  // Ceiling 4 emergency lamps (2 lit, 2 dead) + duct
  const duct = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.36, 0.55), mats.darkMetal);
  duct.position.set(0, h - 0.26, -1.8);
  group.add(duct);

  for (let i = 0; i < 4; i++) {
    const lit = i === 1 || i === 2;
    const t8 = createT8Fixture(mats, lit, 0xd4e6e2);
    t8.group.position.set(-3.6 + i * 2.4, h - 0.08, 0.2);
    group.add(t8.group);
  }

  addInstancedZoneClutter(group, mats, { minX: -5.2, maxX: 5.2, minZ: -3.8, maxZ: 3.8 }, 404, {
    papers: 38,
    rubble: 34,
    scuffs: 32,
  });

  const dust = createFloatingDust(mats, { minX: -5.5, maxX: 5.5, minY: 0.4, maxY: 3.6, minZ: -4.0, maxZ: 4.0 }, 110, 4041);
  group.add(dust);

  const l1 = new THREE.PointLight(0xd2e6e4, 5.8, 12, 1.5);
  l1.position.set(-1.2, 3.7, 0.2);
  l1.castShadow = true;
  const l2 = new THREE.PointLight(0xcbe0de, 4.6, 11, 1.5);
  l2.position.set(2.2, 3.7, -0.4);
  const hemi = new THREE.HemisphereLight(0x526160, 0x161a19, 0.42);
  group.add(l1, l2, hemi);

  return {
    group,
    backgroundColor: 0x0c0f0e,
    fogColor: 0x0e1211,
    baseFogDensity: 0.048,
    ambientColor: 0x1a1a22,
    ambientIntensity: 0.35,
    pickables: [],
    animate: (elapsed) => {
      dust.position.x = Math.sin(elapsed * 0.25) * 0.08;
    },
  };
}

/** Z05: B0 Welcome Corridor / Lamp Gallery (22 x 2.0 x 3.0m) */
export function buildZ05(mats: LabMaterialLibrary): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 22.0;
  const w = 2.0;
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
    vit.position.set(vx, 0, w / 2 - 0.26);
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
    group.add(vit);
  }

  // Far east welded-shut door + 2 empty crates
  const welded = createDoorAssembly(mats, { style: 'welded' });
  welded.rotation.y = -Math.PI / 2;
  welded.position.set(len / 2 - 0.05, 0, 0);
  group.add(welded);

  for (const [cx, cz] of [
    [9.8, 0.45],
    [9.4, -0.42],
  ]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.44), mats.woodWorn);
    crate.position.set(cx, 0.19, cz);
    crate.rotation.y = cx * 0.4;
    group.add(crate);
  }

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

  addInstancedZoneClutter(group, mats, { minX: -10.2, maxX: 10.2, minZ: -0.78, maxZ: 0.78 }, 505, {
    papers: 34,
    rubble: 32,
    scuffs: 30,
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

/** Z06: Maintenance Shaft behind B1 wall gap (1.1 x 6.0 x 2.4m + 4m ladder shaft) */
export function buildZ06(mats: LabMaterialLibrary): BuiltZoneResult {
  const group = new THREE.Group();
  const len = 6.0;
  const w = 1.25;
  const h = 2.4;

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

  // Right wall coiled cables + cable hook
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), mats.darkMetal);
    coil.position.set(-1.2 + i * 1.4, 1.32, w / 2 - 0.06);
    group.add(coil);
  }

  // Far east vertical ladder descending into dark 4m shaft
  const shaftWell = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 4.2, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, side: THREE.BackSide }),
  );
  shaftWell.position.set(len / 2 - 0.65, -2.1, 0);
  group.add(shaftWell);

  const ladder = new THREE.Group();
  ladder.position.set(len / 2 - 0.18, 0, 0);
  for (const lz of [-0.22, 0.22]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 6.2, 8), mats.rustedMetal);
    rail.position.set(0, -0.9, lz);
    ladder.add(rail);
  }
  for (let ry = -3.6; ry <= 2.1; ry += 0.32) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 6), mats.rustedMetal);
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
    papers: 10,
    rubble: 65,
    scuffs: 20,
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
