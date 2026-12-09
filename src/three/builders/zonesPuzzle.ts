import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createAnalyticalBalance,
  createBoiler,
  createCableSpool,
  createCableTray,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createFountainPen,
  createFumeHood,
  createGlassBeaker,
  createGlasswareRack,
  createInsulatedPipe,
  createLighter,
  createPressureGauge,
  createRoundFlask,
  createSensorySculpture,
  createSpecimenJar,
  createT8Fixture,
  createTitrationStand,
  createValveHandwheel,
  createVentGrille,
} from '../props';
import type { BuiltZoneResult, InspectablePropTarget, PuzzleNode } from './types';
import { scaleInstancedClutterCount, type QualityPreset } from '../qualityConfig';

function enableInteractiveLayer(obj: THREE.Object3D) {
  obj.layers.enable(1);
  obj.traverse((child) => {
    child.layers.enable(1);
  });
}

function createGaugeUnit(mats: LabMaterialLibrary): {
  group: THREE.Group;
  needle: THREE.Group;
  lampMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.06, 16), mats.darkMetal);
  casing.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 16),
    new THREE.MeshStandardMaterial({ color: 0xd6d1c4, roughness: 0.72, metalness: 0.05 }),
  );
  face.position.z = 0.032;

  // Green arc & red arc indicators (pure abstract color sectors)
  const greenArc = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.108, 12, 1, 0.2, 1.3),
    new THREE.MeshBasicMaterial({ color: 0x3b8f6b }),
  );
  greenArc.position.z = 0.034;
  const redArc = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.108, 10, 1, -1.2, 1.0),
    new THREE.MeshBasicMaterial({ color: 0xa6312a }),
  );
  redArc.position.z = 0.034;

  const needle = new THREE.Group();
  needle.position.z = 0.038;
  const pointer = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.09, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x1a1c1e }),
  );
  pointer.position.y = 0.035;
  needle.add(pointer);
  needle.rotation.z = 1.1; // resting low

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x262b29,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), lampMat);
  lamp.position.set(0, -0.2, 0.02);

  group.add(casing, face, greenArc, redArc, needle, lamp);
  return { group, needle, lampMat };
}

function createSpurGear(
  mats: LabMaterialLibrary,
  radius: number,
  teeth: number,
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.065, 8, 22), mats.rustedMetal);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.14, 12), mats.darkMetal);
  hub.rotation.x = Math.PI / 2;
  g.add(rim, hub);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.85, 0.055, 0.06), mats.darkMetal);
    spoke.rotation.z = (i * Math.PI) / 4;
    g.add(spoke);
  }

  const toothGeo = new THREE.BoxGeometry(0.065, 0.11, 0.09);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mats.rustedMetal);
    t.position.set(Math.cos(a) * (radius + 0.06), Math.sin(a) * (radius + 0.06), 0);
    t.rotation.z = a - Math.PI / 2;
    g.add(t);
  }
  return g;
}

/** Z22: B1 Boiler & Piping Room (7 x 5 x 3.0m) — Red -> Yellow -> Green valves */
export function buildZ22(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 7.4;
  const d = 5.4;
  const h = 3.0;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.rustedMetal,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.antiSlipSteel,
      ceilingMat: mats.concrete,
    }),
  );

  // Overhead insulated steam pipes
  for (const pz of [-1.4, 0.1, 1.4]) {
    const pipe = createInsulatedPipe(mats, w - 0.6, false);
    pipe.position.set(0, h - 0.34, pz);
    group.add(pipe);
  }

  // 3 heavy vertical boilers along north wall + interactive handwheel valves + gauges
  const valveConfigs: {
    id: string;
    label: string;
    x: number;
    wheelMat: THREE.Material;
  }[] = [
    { id: 'Z22-valve-red', label: '紅色手輪閥門（一號鍋爐）', x: -2.0, wheelMat: mats.redValve },
    { id: 'Z22-valve-yellow', label: '黃色手輪閥門（二號鍋爐）', x: 0.0, wheelMat: mats.yellowValve },
    { id: 'Z22-valve-green', label: '綠色手輪閥門（三號鍋爐）', x: 2.0, wheelMat: mats.greenValve },
  ];

  const gauges: ReturnType<typeof createGaugeUnit>[] = [];
  const wheelRotTargets = [0, 0, 0];
  const wheels: THREE.Object3D[] = [];
  let errorFlashTimer = 0;

  valveConfigs.forEach((cfg, idx) => {
    const boiler = new THREE.Group();
    boiler.userData.isSolidObstacle = true;
    boiler.userData.colliderHalfSize = [0.56, 0.56];
    boiler.position.set(cfg.x, 0, -d / 2 + 0.82);

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 2.05, 16), mats.rustedMetal);
    tank.position.y = 1.18;
    tank.castShadow = true;
    tank.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.darkMetal);
    cap.position.y = 2.2;
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.24, 12), mats.darkMetal);
    legs.position.y = 0.12;
    boiler.add(tank, cap, legs);

    // Feed riser pipe to ceiling
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10), mats.insulationPipe);
    riser.position.set(0, 2.65, 0);
    boiler.add(riser);

    // Front valve manifold housing
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 10), mats.darkMetal);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(0, 1.12, 0.62);
    boiler.add(stem);

    // Interactive wheel assembly
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 1.12, 0.77);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 18), cfg.wheelMat);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.035), cfg.wheelMat);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.035), cfg.wheelMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), mats.darkMetal);
    hub.rotation.x = Math.PI / 2;
    // Invisible larger click sphere for effortless desktop & touch picking
    const hitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitProxy.rotation.x = Math.PI / 2;
    wheelGroup.add(rim, spoke1, spoke2, hub, hitProxy);
    enableInteractiveLayer(wheelGroup);
    boiler.add(wheelGroup);
    wheels.push(wheelGroup);

    // Gauge above wheel
    const gauge = createGaugeUnit(mats);
    gauge.group.position.set(0, 1.72, 0.56);
    boiler.add(gauge.group);
    gauges.push(gauge);

    addContactShadow(boiler, mats, 1.45, 1.45, 0.55);
    group.add(boiler);

    puzzleNodes.push({
      id: cfg.id,
      zoneId: 'Z22',
      puzzleId: 'Z22',
      type: 'valve',
      label: cfg.label,
      mesh: wheelGroup,
      animTarget: wheelGroup,
      lampMaterial: gauge.lampMat,
      state: 'idle',
      feedback: {
        soundCue: 'valve',
        anim: 'spin',
        lampColor: 0x4cc496,
      },
      onVisualTrigger: (outcome) => {
        if (outcome === 'error') {
          errorFlashTimer = 1.6;
        } else if (outcome === 'step' || outcome === 'solved') {
          wheelRotTargets[idx] += Math.PI * 1.25;
        }
      },
    });
  });

  // West wall: faded color-band piping diagram (pure abstract visual clue: red -> yellow -> green)
  const diagBoard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1.95), mats.darkMetal);
  diagBoard.position.set(-w / 2 + 0.04, 1.52, -0.35);
  const diagFace = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 1.12), mats.pipeDiagramMat);
  diagFace.rotation.y = Math.PI / 2;
  diagFace.position.set(-w / 2 + 0.08, 1.52, -0.35);
  group.add(diagBoard, diagFace);

  // South wall: insulated heavy door to Z06 with reactive warm unlock slit
  const southDoor = createDoorAssembly(mats, { style: 'airlock', slitColor: 0x3b3026 });
  southDoor.position.set(0, 0, d / 2 - 0.05);
  southDoor.rotation.y = Math.PI;
  group.add(southDoor);

  const unlockGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffb85c,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
  });
  const unlockSlit = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.9), unlockGlowMat);
  unlockSlit.rotation.x = -Math.PI / 2;
  unlockSlit.position.set(0, 0.015, d / 2 - 0.52);
  group.add(unlockSlit);

  const unlockLight = new THREE.PointLight(0xffb45c, 0.2, 5.5, 2);
  unlockLight.position.set(0, 1.4, d / 2 - 0.45);
  group.add(unlockLight);

  // Fire extinguisher near east corner
  const ext = createFireExtinguisher(mats);
  ext.position.set(w / 2 - 0.35, 0, 1.6);
  group.add(ext);

  // R13 spare cable spool in the free SW corner, clear of the three puzzle boilers,
  // the south door and the extinguisher; no new puzzle-interactive equipment.
  const z22Spool = createCableSpool(mats, 2231);
  z22Spool.name = 'z22_cable_spool_01';
  z22Spool.position.set(-3.0, 0, 1.95);
  group.add(z22Spool);

  // Steam vent puff particles (activated brightly on wrong sequence)
  const steamPoints = createFloatingDust(
    mats,
    { minX: -2.4, maxX: 2.4, minY: 0.85, maxY: 2.1, minZ: -1.8, maxZ: -0.6 },
    44,
    2202,
    { color: 0xe6ecea, size: 0.65, opacity: 0.14, isMist: true },
  );
  group.add(steamPoints);

  // Warm industrial orange cage work lamps
  const keyLight = new THREE.PointLight(0xe69850, 4.6, 11.5, 1.7);
  keyLight.position.set(0, h - 0.55, -0.1);
  keyLight.castShadow = true;
  const fillLight = new THREE.PointLight(0x88b0c4, 1.5, 9, 2);
  fillLight.position.set(-2.2, 1.9, 1.2);
  group.add(keyLight, fillLight);

  // Subtle floor rubble
  addInstancedZoneClutter(
    group,
    mats,
    { minX: -3.3, maxX: 3.3, minZ: -0.4, maxZ: 2.3 },
    2222,
    { papers: scaleInstancedClutterCount(6, quality), rubble: scaleInstancedClutterCount(28, quality), scuffs: scaleInstancedClutterCount(18, quality) },
  );

  let solvedFlag = false;
  let stepCount = 0;

  return {
    group,
    backgroundColor: 0x0e0a07,
    fogColor: 0x1a130d,
    baseFogDensity: 0.048,
    ambientColor: 0x261d15,
    ambientIntensity: 0.36,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      solvedFlag = saveState.puzzlesSolved.includes('Z22');
      const steps = saveState.puzzleStepProgress.Z22 ?? [];
      stepCount = solvedFlag ? 3 : steps.length;
      gauges.forEach((g, idx) => {
        const active = solvedFlag || idx < stepCount;
        g.lampMat.color.setHex(active ? 0x4cc496 : 0x262b29);
        g.lampMat.emissive.setHex(active ? 0x4cc496 : 0x000000);
        g.lampMat.emissiveIntensity = active ? 1.9 : 0;
        puzzleNodes[idx].state = solvedFlag ? 'solved' : active ? 'active' : 'idle';
      });
      unlockGlowMat.opacity = solvedFlag ? 0.36 : 0.04;
      unlockLight.intensity = solvedFlag ? 3.2 : 0.2;
    },
    animate: (elapsed, delta, loopLevel) => {
      if (errorFlashTimer > 0) {
        errorFlashTimer = Math.max(0, errorFlashTimer - delta);
      }
      const steamMat = steamPoints.material as THREE.PointsMaterial;
      steamMat.opacity = errorFlashTimer > 0 ? 0.62 : 0.14 + Math.sin(elapsed * 0.9) * 0.04;
      steamPoints.position.y = Math.sin(elapsed * 1.1) * 0.08;

      gauges.forEach((g, idx) => {
        const active = solvedFlag || idx < stepCount;
        let targetRot = active ? -0.78 : 1.05;
        if (errorFlashTimer > 0) {
          targetRot = 1.15 + Math.sin(elapsed * 38 + idx) * 0.38;
          g.lampMat.emissive.setHex(0xe6352b);
          g.lampMat.emissiveIntensity = 2.4;
        } else if (!active) {
          g.lampMat.emissive.setHex(0x000000);
          g.lampMat.emissiveIntensity = 0;
        }
        g.needle.rotation.z = THREE.MathUtils.damp(g.needle.rotation.z, targetRot, 7, delta);
        wheels[idx].rotation.z = THREE.MathUtils.damp(wheels[idx].rotation.z, wheelRotTargets[idx], 6, delta);
      });

      keyLight.intensity = 4.5 + Math.sin(elapsed * (2.6 + loopLevel * 0.8)) * 0.28;
    },
  };
}

/** Z23: B2 Sealed Archive Vault (5 x 4 x 2.9m) — 24 wooden drawers + Red/Blue/Yellow order */
export function buildZ23(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 5.8;
  const d = 4.6;
  const h = 2.9;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.concrete,
      westMat: mats.concrete,
      floorMat: mats.woodFloorOld,
      ceilingMat: mats.concrete,
    }),
  );

  // Wooden drawer cabinet bank along north wall (6 cols x 4 rows = 24 drawers)
  const bank = new THREE.Group();
  bank.userData.isSolidObstacle = true;
  bank.userData.colliderHalfSize = [1.9, 0.34];
  bank.position.set(-0.2, 0, -d / 2 + 0.33);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.75, 2.05, 0.62), mats.woodWorn);
  frame.position.y = 1.025;
  frame.castShadow = true;
  frame.receiveShadow = true;
  bank.add(frame);

  const interactiveDrawers: Record<string, {
    nodeId: string;
    label: string;
    stripeColor: number;
    col: number;
    row: number;
  }> = {
    '1-2': { nodeId: 'Z23-drawer-red', label: '紅色色條抽屜（早期卷宗）', stripeColor: 0xb83a32, col: 1, row: 2 },
    '3-1': { nodeId: 'Z23-drawer-blue', label: '藍色色條抽屜（中期卷宗）', stripeColor: 0x3b6ca8, col: 3, row: 1 },
    '4-2': { nodeId: 'Z23-drawer-yellow', label: '黃色色條抽屜（晚期卷宗）', stripeColor: 0xc9a038, col: 4, row: 2 },
  };

  const drawerSlideGroups: { id: string; group: THREE.Group; targetZ: number }[] = [];

  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 4; row++) {
      const dx = -1.5 + col * 0.6;
      const dy = 0.28 + row * 0.46;
      const key = `${col}-${row}`;
      const special = interactiveDrawers[key];

      const dGroup = new THREE.Group();
      dGroup.position.set(dx, dy, 0.31);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.06), mats.woodWorn);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), mats.brassMetal);
      pull.position.set(0, -0.02, 0.05);
      dGroup.add(face, pull);

      if (special) {
        // Color-coded spine strip & dossier peeking out
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.055, 0.02),
          new THREE.MeshStandardMaterial({
            color: special.stripeColor,
            emissive: special.stripeColor,
            emissiveIntensity: 0.35,
            roughness: 0.5,
          }),
        );
        strip.position.set(0, 0.11, 0.036);
        const dossierBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.32), mats.paper);
        dossierBox.position.set(0, 0.02, -0.15);
        dGroup.add(strip, dossierBox);
        enableInteractiveLayer(dGroup);

        const rec = { id: special.nodeId, group: dGroup, targetZ: 0.34 };
        drawerSlideGroups.push(rec);

        puzzleNodes.push({
          id: special.nodeId,
          zoneId: 'Z23',
          puzzleId: 'Z23',
          type: 'drawer',
          label: special.label,
          mesh: dGroup,
          animTarget: dGroup,
          state: 'idle',
          feedback: { soundCue: 'latch', anim: 'slide', lampColor: 0xf5c87a },
        });
      }
      bank.add(dGroup);
    }
  }
  addContactShadow(bank, mats, 3.9, 0.85, 0.5);
  group.add(bank);

  // East wall: riveted iron hidden compartment with 3 round slots + warm brass lock
  const vault = new THREE.Group();
  vault.position.set(w / 2 - 0.12, 1.28, 0.15);
  const vaultBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 1.35), mats.steelBlast);
  vault.add(vaultBody);

  const slotMatList: THREE.MeshStandardMaterial[] = [];
  const slotColors = [0xb83a32, 0x3b6ca8, 0xc9a038];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16), mats.brassMetal);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-0.1, 0.18, -0.36 + i * 0.36);
    const fillMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c1e,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14), fillMat);
    puck.rotation.z = Math.PI / 2;
    puck.position.set(-0.095, 0.18, -0.36 + i * 0.36);
    vault.add(ring, puck);
    slotMatList.push(fillMat);
  }

  const vaultDoor = new THREE.Group();
  vaultDoor.position.set(-0.1, -0.22, -0.45);
  const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.9), mats.darkMetal);
  doorPlate.position.z = 0.45;
  const lockDial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), mats.brassMetal);
  lockDial.rotation.z = Math.PI / 2;
  lockDial.position.set(-0.03, 0, 0.72);
  vaultDoor.add(doorPlate, lockDial);
  vault.add(vaultDoor);

  const vaultLampMat = new THREE.MeshStandardMaterial({
    color: 0x2c2820,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const vaultLamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), vaultLampMat);
  vaultLamp.position.set(-0.11, 0.42, 0);
  vault.add(vaultLamp);
  group.add(vault);

  // Center sorting desk with yellowed stacks
  const desk = new THREE.Group();
  desk.userData.isSolidObstacle = true;
  desk.userData.colliderHalfSize = [0.72, 0.4];
  desk.position.set(-0.35, 0, 0.72);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.78), mats.woodWorn);
  top.position.y = 0.76;
  top.castShadow = true;
  desk.add(top);
  for (const [lx, lz] of [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), mats.woodWorn);
    leg.position.set(lx, 0.38, lz);
    desk.add(leg);
  }
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), mats.paper);
  stack.position.set(-0.28, 0.86, 0.04);
  stack.rotation.y = 0.15;
  desk.add(stack);

  // Pocket-prop display on the desk surface (inspectable: hover label + short pulse)
  const deskPen = createFountainPen(mats);
  deskPen.position.set(0.32, 0.79, -0.14);
  deskPen.rotation.y = 0.5;
  const deskLighter = createLighter(mats);
  deskLighter.position.set(0.4, 0.79, 0.12);
  deskLighter.rotation.y = -0.3;
  desk.add(deskPen, deskLighter);

  const inspectableProps: InspectablePropTarget[] = [
    { id: 'prop-pen-z23', zoneId: 'Z23', label: '鋼筆', group: deskPen },
    { id: 'prop-lighter-z23', zoneId: 'Z23', label: '黃銅打火機', group: deskLighter },
  ];

  addContactShadow(desk, mats, 1.55, 0.92, 0.45);
  group.add(desk);

  // Warm tungsten hanging work lamp
  const warmLight = new THREE.PointLight(0xe3b170, 4.4, 10, 1.7);
  warmLight.position.set(-0.15, h - 0.52, 0.25);
  warmLight.castShadow = true;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.52, 6), mats.darkMetal);
  cord.position.set(-0.15, h - 0.26, 0.25);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 12, 1, true), mats.darkMetal);
  shade.position.set(-0.15, h - 0.5, 0.25);
  group.add(warmLight, cord, shade);

  const dust = createFloatingDust(
    mats,
    { minX: -2.4, maxX: 2.4, minY: 0.4, maxY: 2.5, minZ: -1.9, maxZ: 1.9 },
    36,
    2303,
    { color: 0xe6d4b2, size: 0.06, opacity: 0.42 },
  );
  group.add(dust);

  addInstancedZoneClutter(
    group,
    mats,
    { minX: -2.4, maxX: 2.4, minZ: -1.4, maxZ: 1.9 },
    2323,
    { papers: scaleInstancedClutterCount(26, quality), rubble: scaleInstancedClutterCount(10, quality), scuffs: scaleInstancedClutterCount(14, quality) },
  );

  let vaultOpenTarget = 0;

  return {
    group,
    backgroundColor: 0x100c08,
    fogColor: 0x18130d,
    baseFogDensity: 0.045,
    ambientColor: 0x261f16,
    ambientIntensity: 0.36,
    pickables: [],
    inspectableProps,
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      const solved = saveState.puzzlesSolved.includes('Z23');
      const steps = saveState.puzzleStepProgress.Z23 ?? [];
      drawerSlideGroups.forEach((rec) => {
        const pulled = solved || steps.includes(rec.id);
        rec.targetZ = pulled ? 0.56 : 0.31;
      });
      slotMatList.forEach((mat, idx) => {
        const filled = solved || idx < steps.length;
        mat.color.setHex(filled ? slotColors[idx] : 0x1a1c1e);
        mat.emissive.setHex(filled ? slotColors[idx] : 0x000000);
        mat.emissiveIntensity = filled ? 0.95 : 0;
      });
      vaultLampMat.color.setHex(solved ? 0xf5c87a : 0x2c2820);
      vaultLampMat.emissive.setHex(solved ? 0xf5c87a : 0x000000);
      vaultLampMat.emissiveIntensity = solved ? 2.2 : 0;
      vaultOpenTarget = solved ? -0.92 : 0;
    },
    animate: (elapsed, delta) => {
      for (const rec of drawerSlideGroups) {
        rec.group.position.z = THREE.MathUtils.damp(rec.group.position.z, rec.targetZ, 7, delta);
      }
      vaultDoor.rotation.y = THREE.MathUtils.damp(vaultDoor.rotation.y, vaultOpenTarget, 5, delta);
      dust.position.y = Math.sin(elapsed * 0.45) * 0.04;
    },
  };
}

/** Z24: B3 Electrical Fuse Room (5 x 3.5 x 2.9m) — 2 glass fuses + jumper + main breaker */
export function buildZ24(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 5.8;
  const d = 4.2;
  const h = 2.9;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concreteBlue,
      southMat: mats.concreteBlue,
      eastMat: mats.concreteBlue,
      westMat: mats.concreteBlue,
      floorMat: mats.rubberMatting,
      ceilingMat: mats.concrete,
    }),
  );

  // 3 steel breaker cabinets along north wall
  const cabXs = [-1.45, 0, 1.45];
  const cabLampMats: THREE.MeshStandardMaterial[] = [];

  cabXs.forEach((cx, i) => {
    const cab = new THREE.Group();
    cab.position.set(cx, 1.38, -d / 2 + 0.14);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.56, 0.28), mats.electricalBoxMat);
    box.castShadow = true;
    cab.add(box);

    // Top conduit bundle
    for (const off of [-0.28, 0.28]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 8), mats.darkMetal);
      pipe.position.set(off, 1.15, 0);
      cab.add(pipe);
    }

    // Status LED on top of each cabinet
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x26323d,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), lampMat);
    led.position.set(0, 0.64, 0.16);
    cab.add(led);
    cabLampMats.push(lampMat);

    group.add(cab);

    // Color-coded busbar trim bar (pure visual order hint)
    const barColor = i === 0 ? 0x3b86d1 : i === 1 ? 0xd9b044 : 0xd64838;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.04, 0.02),
      new THREE.MeshBasicMaterial({ color: barColor }),
    );
    bar.position.set(cx, 1.88, -d / 2 + 0.31);
    group.add(bar);
  });

  // Node 1: Fuse Alpha (left cabinet)
  const fuseAlpha = new THREE.Group();
  fuseAlpha.position.set(-1.45, 1.28, -d / 2 + 0.35);
  const fAlphaGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), mats.glassBlock);
  const fAlphaRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b86d1, emissive: 0x3b86d1, emissiveIntensity: 0.65 }),
  );
  fAlphaRing.rotation.x = Math.PI / 2;
  const fAlphaHit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.18), new THREE.MeshBasicMaterial({ visible: false }));
  fuseAlpha.add(fAlphaGlass, fAlphaRing, fAlphaHit);
  enableInteractiveLayer(fuseAlpha);
  group.add(fuseAlpha);

  // Node 2: Fuse Beta (center cabinet left)
  const fuseBeta = new THREE.Group();
  fuseBeta.position.set(-0.2, 1.28, -d / 2 + 0.35);
  const fBetaGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), mats.glassBlock);
  const fBetaRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xd9b044, emissive: 0xd9b044, emissiveIntensity: 0.65 }),
  );
  fBetaRing.rotation.x = Math.PI / 2;
  const fBetaHit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.18), new THREE.MeshBasicMaterial({ visible: false }));
  fuseBeta.add(fBetaGlass, fBetaRing, fBetaHit);
  enableInteractiveLayer(fuseBeta);
  group.add(fuseBeta);

  // Node 3: Jumper loop (center cabinet right)
  const jumperGroup = new THREE.Group();
  jumperGroup.position.set(0.24, 1.28, -d / 2 + 0.35);
  const jumperArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 8, 14, Math.PI),
    mats.brassMetal,
  );
  jumperArc.rotation.z = -Math.PI / 2;
  const jumperHit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.18), new THREE.MeshBasicMaterial({ visible: false }));
  jumperGroup.add(jumperArc, jumperHit);
  enableInteractiveLayer(jumperGroup);
  group.add(jumperGroup);

  // Node 4: Main Breaker Lever (right cabinet)
  const breakerPivot = new THREE.Group();
  breakerPivot.position.set(1.45, 1.25, -d / 2 + 0.32);
  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), mats.darkMetal);
  leverArm.position.set(0, 0.18, 0.06);
  const leverGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 10), mats.redValve);
  leverGrip.rotation.z = Math.PI / 2;
  leverGrip.position.set(0, 0.38, 0.08);
  const breakerHit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.28), new THREE.MeshBasicMaterial({ visible: false }));
  breakerHit.position.set(0, 0.18, 0.08);
  breakerPivot.add(leverArm, leverGrip, breakerHit);
  enableInteractiveLayer(breakerPivot);
  group.add(breakerPivot);

  let smokeTimer = 0;
  let leverTargetX = -0.35;

  const nodeDefs: { id: string; label: string; type: PuzzleNode['type']; mesh: THREE.Object3D; cue: PuzzleNode['feedback']['soundCue'] }[] = [
    { id: 'Z24-fuse-alpha', label: '一號保險絲座（藍環額定）', type: 'fuse', mesh: fuseAlpha, cue: 'fuse' },
    { id: 'Z24-fuse-beta', label: '二號保險絲座（黃環額定）', type: 'fuse', mesh: fuseBeta, cue: 'fuse' },
    { id: 'Z24-jumper', label: '中段跳線鉤回路', type: 'switch', mesh: jumperGroup, cue: 'fuse' },
    { id: 'Z24-breaker-main', label: '主斷路器紅黑扳柄', type: 'lever', mesh: breakerPivot, cue: 'latch' },
  ];

  nodeDefs.forEach((n) => {
    puzzleNodes.push({
      id: n.id,
      zoneId: 'Z24',
      puzzleId: 'Z24',
      type: n.type,
      label: n.label,
      mesh: n.mesh,
      animTarget: n.mesh,
      state: 'idle',
      feedback: { soundCue: n.cue, anim: n.type === 'lever' ? 'spring-back' : 'press', lampColor: 0x76c5f5 },
      onVisualTrigger: (outcome) => {
        if (outcome === 'error') {
          smokeTimer = 1.5;
        }
      },
    });
  });

  // Smoke particles on wiring error
  const smokePoints = createFloatingDust(
    mats,
    { minX: -1.6, maxX: 1.6, minY: 1.1, maxY: 2.2, minZ: -1.5, maxZ: -1.0 },
    32,
    2404,
    { color: 0x626b73, size: 0.45, opacity: 0.0, isMist: true },
  );
  group.add(smokePoints);

  // West workbench with multimeter & coiled cable holder
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 1.6), mats.darkMetal);
  bench.position.set(-w / 2 + 0.4, 0.42, 0.25);
  bench.castShadow = true;
  addContactShadow(bench, mats, 0.85, 1.75, 0.48);
  group.add(bench);

  // R13 overhead cable tray along the east wall top (prompt: east wall gathers
  // black cable bundles) and a ventilation grille on the blank south wall; the
  // four wiring puzzle nodes and breaker cabinets are untouched.
  const z24Tray = createCableTray(mats, 2.4);
  z24Tray.name = 'z24_cable_tray_01';
  z24Tray.rotation.y = Math.PI / 2;
  z24Tray.position.set(w / 2 - 0.32, h - 0.22, 0);
  group.add(z24Tray);

  const z24Grille = createVentGrille(mats, 0.8, 0.4);
  z24Grille.name = 'z24_vent_grille_01';
  z24Grille.position.set(1.3, 1.7, d / 2 - 0.03);
  z24Grille.rotation.y = Math.PI;
  group.add(z24Grille);

  // Overhead cool blue-white T8 strip
  const t8 = createT8Fixture(mats, true, 0xbfe2f7);
  t8.group.position.set(0, h - 0.08, 0);
  group.add(t8.group);

  const mainLight = new THREE.PointLight(0x95cef5, 4.6, 10.5, 1.7);
  mainLight.position.set(0, h - 0.45, 0.1);
  mainLight.castShadow = true;
  group.add(mainLight);

  addInstancedZoneClutter(
    group,
    mats,
    { minX: -2.4, maxX: 2.4, minZ: -0.9, maxZ: 1.7 },
    2424,
    { papers: scaleInstancedClutterCount(10, quality), rubble: scaleInstancedClutterCount(20, quality), scuffs: scaleInstancedClutterCount(14, quality) },
  );

  return {
    group,
    backgroundColor: 0x070b10,
    fogColor: 0x0c131c,
    baseFogDensity: 0.046,
    ambientColor: 0x182230,
    ambientIntensity: 0.34,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      const solved = saveState.puzzlesSolved.includes('Z24');
      const steps = saveState.puzzleStepProgress.Z24 ?? [];
      fuseAlpha.position.z = (solved || steps.includes('Z24-fuse-alpha')) ? -d / 2 + 0.31 : -d / 2 + 0.39;
      fuseBeta.position.z = (solved || steps.includes('Z24-fuse-beta')) ? -d / 2 + 0.31 : -d / 2 + 0.39;
      jumperGroup.position.z = (solved || steps.includes('Z24-jumper')) ? -d / 2 + 0.31 : -d / 2 + 0.4;
      leverTargetX = solved ? 0.72 : -0.35;

      cabLampMats.forEach((m, idx) => {
        const lit = solved || steps.length > idx;
        m.color.setHex(solved ? 0x4cc496 : lit ? 0x86ccf7 : 0x26323d);
        m.emissive.setHex(solved ? 0x4cc496 : lit ? 0x86ccf7 : 0x000000);
        m.emissiveIntensity = solved ? 2.2 : lit ? 1.7 : 0;
      });
    },
    animate: (elapsed, delta, loopLevel) => {
      if (smokeTimer > 0) smokeTimer = Math.max(0, smokeTimer - delta);
      const sm = smokePoints.material as THREE.PointsMaterial;
      sm.opacity = smokeTimer > 0 ? 0.56 : 0;
      breakerPivot.rotation.x = THREE.MathUtils.damp(
        breakerPivot.rotation.x,
        smokeTimer > 0 ? -0.55 + Math.sin(elapsed * 42) * 0.14 : leverTargetX,
        9,
        delta,
      );
      mainLight.intensity = 4.4 + Math.sin(elapsed * (3.5 + loopLevel)) * 0.22;
    },
  };
}

/** Z25: B4 Animal Experiment Cage Wing (9 x 6 x 3.2m) — 3 branches, censer -> fogger -> east rack */
export function buildZ25(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 9.0;
  const d = 6.0;
  const h = 3.2;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.whiteLabTile,
      southMat: mats.whiteLabTile,
      eastMat: mats.concrete,
      westMat: mats.whiteLabTile,
      floorMat: mats.epoxyFloor,
      ceilingMat: mats.concrete,
    }),
  );

  // 2 longitudinal rows of stacked iron wire cages creating 3 aisles (left z=-2.1, center z=0 sealed, right z=+2.1)
  for (const rowZ of [-1.05, 1.05]) {
    for (let i = 0; i < 4; i++) {
      const cx = -2.4 + i * 1.55;
      const cage = new THREE.Group();
      cage.userData.isSolidObstacle = true;
      cage.userData.colliderHalfSize = [0.72, 0.42];
      cage.position.set(cx, 0, rowZ);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.92, 0.78), mats.wireCageMat);
      frame.position.y = 1.06;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.82), mats.darkMetal);
      tray.position.y = 0.12;
      const midTray = tray.clone();
      midTray.position.y = 1.06;
      const topTray = tray.clone();
      topTray.position.y = 2.02;
      cage.add(frame, tray, midTray, topTray);
      addContactShadow(cage, mats, 1.52, 0.92, 0.45);
      group.add(cage);
    }
  }

  // Seal middle branch with rusted metal barricade + hazard yellow stripe
  const barricade = new THREE.Group();
  barricade.userData.isSolidObstacle = true;
  barricade.userData.colliderHalfSize = [0.12, 0.72];
  barricade.position.set(0.5, 0, 0);
  const wallPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 1.32), mats.rustedMetal);
  wallPanel.position.y = 1.125;
  const hazardBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 1.28), mats.hazardYellow);
  hazardBar.position.y = 1.32;
  barricade.add(wallPanel, hazardBar);
  group.add(barricade);

  // Node 1: Left branch (North, z = -2.1) Deodorizing Censer Stand
  const censer = new THREE.Group();
  censer.position.set(-0.4, 0, -2.15);
  const cPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.95, 12), mats.darkMetal);
  cPedestal.position.y = 0.475;
  const cBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.24, 12), mats.brassMetal);
  cBowl.position.y = 1.05;
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c22,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), emberMat);
  ember.scale.y = 0.45;
  ember.position.y = 1.15;
  const cHit = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.35, 10), new THREE.MeshBasicMaterial({ visible: false }));
  cHit.position.y = 0.68;
  censer.add(cPedestal, cBowl, ember, cHit);
  enableInteractiveLayer(censer);
  addContactShadow(censer, mats, 0.72, 0.72, 0.48);
  group.add(censer);

  // Node 2: Right branch (South, z = +2.15) Floor Fogger Unit + Valve
  const fogger = new THREE.Group();
  fogger.userData.isSolidObstacle = true;
  fogger.userData.colliderHalfSize = [0.36, 0.3];
  fogger.position.set(0.4, 0, 2.15);
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.56), mats.steelBlast);
  fBody.position.y = 0.28;
  const fNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.26, 12), mats.darkMetal);
  fNozzle.position.y = 0.68;
  const fWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16), mats.greenValve);
  fWheel.position.set(0, 0.42, -0.34);
  const fLampMat = new THREE.MeshStandardMaterial({ color: 0x26332f, emissive: 0x000000, emissiveIntensity: 0 });
  const fLamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), fLampMat);
  fLamp.position.set(0.24, 0.6, 0);
  const fHit = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.95, 0.88), new THREE.MeshBasicMaterial({ visible: false }));
  fHit.position.y = 0.48;
  fogger.add(fBody, fNozzle, fWheel, fLamp, fHit);
  enableInteractiveLayer(fogger);
  addContactShadow(fogger, mats, 0.92, 0.82, 0.5);
  group.add(fogger);

  // Node 3: East Wall Raw Material Wire Rack Latch
  const rack = new THREE.Group();
  rack.userData.isSolidObstacle = true;
  rack.userData.colliderHalfSize = [0.42, 1.12];
  rack.position.set(w / 2 - 0.48, 0, 0);
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.2, 2.2), mats.wireCageMat);
  rackFrame.position.y = 1.1;
  const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.54, 12), mats.amberPlastic);
  drum1.position.set(0, 0.32, -0.45);
  const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.54, 12), mats.glassJar);
  drum2.position.set(0, 0.32, 0.45);
  const latchGroup = new THREE.Group();
  latchGroup.position.set(-0.4, 1.18, 0);
  const latchBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.56), mats.brassMetal);
  const latchLampMat = new THREE.MeshStandardMaterial({ color: 0x3a2824, emissive: 0x000000, emissiveIntensity: 0 });
  const latchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), latchLampMat);
  latchLamp.position.set(-0.04, 0.18, 0);
  const latchHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.65, 0.85), new THREE.MeshBasicMaterial({ visible: false }));
  latchGroup.add(latchBar, latchLamp, latchHit);
  enableInteractiveLayer(latchGroup);
  // R13 two restrained specimen jars on the raw-material rack shelf (non-gory,
  // low-poly silhouettes); the rack latch puzzle node and cage aisles are untouched.
  const z25JarA = createSpecimenJar(mats, 2531);
  z25JarA.name = 'z25_specimen_jar_1';
  z25JarA.position.set(0.05, 0.32, -0.12);
  const z25JarB = createSpecimenJar(mats, 2532);
  z25JarB.name = 'z25_specimen_jar_2';
  z25JarB.position.set(0.05, 0.32, 0.14);
  rack.add(rackFrame, drum1, drum2, z25JarA, z25JarB, latchGroup);
  group.add(rack);

  let brownFogTimer = 0;
  let latchSlideTarget = 0;

  puzzleNodes.push(
    {
      id: 'Z25-censer-left',
      zoneId: 'Z25',
      puzzleId: 'Z25',
      type: 'switch',
      label: '左支路除臭香爐開關',
      mesh: censer,
      lampMaterial: emberMat,
      state: 'idle',
      feedback: { soundCue: 'steam', anim: 'press', lampColor: 0xf0a04b },
      onVisualTrigger: (o) => { if (o === 'error') brownFogTimer = 1.8; },
    },
    {
      id: 'Z25-fogger-right',
      zoneId: 'Z25',
      puzzleId: 'Z25',
      type: 'valve',
      label: '右支路通風霧機閥門',
      mesh: fogger,
      animTarget: fWheel,
      lampMaterial: fLampMat,
      state: 'idle',
      feedback: { soundCue: 'steam', anim: 'spin', lampColor: 0x8be8d5 },
      onVisualTrigger: (o) => { if (o === 'error') brownFogTimer = 1.8; },
    },
    {
      id: 'Z25-rack-latch',
      zoneId: 'Z25',
      puzzleId: 'Z25',
      type: 'drawer',
      label: '東牆原料儲藏架鎖扣',
      mesh: latchGroup,
      animTarget: latchBar,
      lampMaterial: latchLampMat,
      state: 'idle',
      feedback: { soundCue: 'latch', anim: 'slide', lampColor: 0x4cc496 },
      onVisualTrigger: (o) => { if (o === 'error') brownFogTimer = 1.8; },
    },
  );

  // Room-wide odor mist layer
  const mist = createFloatingDust(
    mats,
    { minX: -4.0, maxX: 4.0, minY: 0.25, maxY: 1.55, minZ: -2.6, maxZ: 2.6 },
    70,
    2505,
    { color: 0x9aa68f, size: 1.55, opacity: 0.28, isMist: true },
  );
  group.add(mist);

  // Overhead cool green-white lab T8 fixtures
  for (const fx of [-2.4, 2.0]) {
    const t8 = createT8Fixture(mats, true, 0xc9e8df);
    t8.group.position.set(fx, h - 0.08, 0);
    group.add(t8.group);
  }
  const keyLight = new THREE.PointLight(0xbfe3d8, 4.4, 13, 1.7);
  keyLight.position.set(-0.6, h - 0.45, 0);
  keyLight.castShadow = true;
  const eastLight = new THREE.PointLight(0x7ac7b0, 2.2, 9, 2);
  eastLight.position.set(3.2, 2.2, 0);
  group.add(keyLight, eastLight);

  let solvedZ25 = false;

  return {
    group,
    backgroundColor: 0x0a0f0d,
    fogColor: 0x131d19,
    baseFogDensity: 0.055,
    ambientColor: 0x1b2621,
    ambientIntensity: 0.36,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      solvedZ25 = saveState.puzzlesSolved.includes('Z25');
      const steps = saveState.puzzleStepProgress.Z25 ?? [];
      const litCenser = solvedZ25 || steps.includes('Z25-censer-left');
      const litFogger = solvedZ25 || steps.includes('Z25-fogger-right');

      emberMat.color.setHex(litCenser ? 0xf59f47 : 0x3b2c22);
      emberMat.emissive.setHex(litCenser ? 0xe07024 : 0x000000);
      emberMat.emissiveIntensity = litCenser ? 1.9 : 0;

      fLampMat.color.setHex(litFogger ? 0x76e0c8 : 0x26332f);
      fLampMat.emissive.setHex(litFogger ? 0x76e0c8 : 0x000000);
      fLampMat.emissiveIntensity = litFogger ? 2.0 : 0;

      latchLampMat.color.setHex(solvedZ25 ? 0x4cc496 : 0x3a2824);
      latchLampMat.emissive.setHex(solvedZ25 ? 0x4cc496 : 0x000000);
      latchLampMat.emissiveIntensity = solvedZ25 ? 2.2 : 0;
      latchSlideTarget = solvedZ25 ? 0.32 : 0;
    },
    animate: (elapsed, delta) => {
      if (brownFogTimer > 0) brownFogTimer = Math.max(0, brownFogTimer - delta);
      const mMat = mist.material as THREE.PointsMaterial;
      if (brownFogTimer > 0) {
        mMat.color.setHex(0x6e5435);
        mMat.opacity = 0.62;
      } else if (solvedZ25) {
        mMat.color.setHex(0xb8eee4);
        mMat.opacity = 0.22;
      } else {
        mMat.color.setHex(0x9aa68f);
        mMat.opacity = 0.3;
      }
      mist.position.x = Math.sin(elapsed * 0.35) * 0.14;
      latchBar.position.z = THREE.MathUtils.damp(latchBar.position.z, latchSlideTarget, 6, delta);
    },
  };
}

/** Z26: B4 Weighing & Compounding Room (5.0 x 4.4 x 2.9m) — A×3 -> B×2 -> C×1 */
export function buildZ26(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 5.8;
  const d = 5.0;
  const h = 2.9;
  const puzzleNodes: PuzzleNode[] = [];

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

  // Center-north stainless steel weighing bench
  const bench = new THREE.Group();
  bench.userData.isSolidObstacle = true;
  bench.userData.colliderHalfSize = [1.25, 0.48];
  bench.position.set(-0.2, 0, -0.55);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.88, 0.92), mats.frostStainless);
  counter.position.y = 0.44;
  counter.castShadow = true;
  counter.receiveShadow = true;
  bench.add(counter);

  // Central glass stirring cone & dynamic liquid column
  const coneGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.44, 14), mats.glassJar);
  coneGlass.position.set(0, 1.1, 0.08);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0x86908c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.86,
  });
  const liquidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 0.34, 14), liquidMat);
  liquidMesh.position.set(0, 0.92, 0.08);
  liquidMesh.scale.y = 0.08;
  bench.add(coneGlass, liquidMesh);

  // 3 interactive reagent dispensers (A cyan, B amber, C pipette)
  const reagentDefs = [
    { id: 'Z26-reagent-a', label: '試劑瓶 A（每次 1 匙，共需 3 匙）', x: -0.82, color: 0x62b8d9, type: 'valve' as const },
    { id: 'Z26-reagent-b', label: '試劑瓶 B（每次 1 匙，共需 2 匙）', x: -0.44, color: 0xd99b44, type: 'valve' as const },
    { id: 'Z26-reagent-c', label: '滴定管 C（精準 1 滴收尾）', x: 0.56, color: 0x76e0b8, type: 'switch' as const },
  ];

  let brownErrorTimer = 0;

  reagentDefs.forEach((rd) => {
    const unit = new THREE.Group();
    unit.position.set(rd.x, 0.88, -0.08);
    const body = new THREE.Mesh(
      rd.id === 'Z26-reagent-c'
        ? new THREE.CylinderGeometry(0.04, 0.055, 0.46, 10)
        : new THREE.CylinderGeometry(0.11, 0.12, 0.34, 12),
      mats.glassJar,
    );
    body.position.y = rd.id === 'Z26-reagent-c' ? 0.25 : 0.17;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.05, 12),
      new THREE.MeshStandardMaterial({ color: rd.color, emissive: rd.color, emissiveIntensity: 0.45 }),
    );
    band.scale.x = rd.id === 'Z26-reagent-c' ? 0.55 : 1;
    band.scale.z = rd.id === 'Z26-reagent-c' ? 0.55 : 1;
    band.position.y = 0.2;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.52, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.26;
    unit.add(body, band, hit);
    enableInteractiveLayer(unit);
    bench.add(unit);

    puzzleNodes.push({
      id: rd.id,
      zoneId: 'Z26',
      puzzleId: 'Z26',
      type: rd.type,
      label: rd.label,
      mesh: unit,
      animTarget: unit,
      state: 'idle',
      feedback: { soundCue: 'chime', anim: 'press', lampColor: 0x76e0b8 },
      onVisualTrigger: (o) => {
        if (o === 'error') brownErrorTimer = 1.6;
      },
    });
  });

  // Electronic balance scale on right side of bench
  const scaleBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.28), mats.darkMetal);
  scaleBase.position.set(0.95, 0.92, 0.06);
  const scalePan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), mats.frostStainless);
  scalePan.position.set(0.95, 0.98, 0.06);
  bench.add(scaleBase, scalePan);

  addContactShadow(bench, mats, 2.6, 1.08, 0.52);
  group.add(bench);

  // Shared R12 lab primitives: fume hood NE, glassware rack SW, titration stand SE,
  // analytical balance W; all grounded at y=0 and kept inside the 5.0 x 4.4 m bounds.
  const fumeHood = createFumeHood(mats);
  fumeHood.name = 'z26_fume_hood_01';
  fumeHood.position.set(1.55, 0, -1.70);
  group.add(fumeHood);

  const glasswareRack = createGlasswareRack(mats, 7);
  glasswareRack.name = 'z26_glassware_rack_01';
  glasswareRack.position.set(-0.95, 0, 2.05);
  group.add(glasswareRack);

  const titrationStand = createTitrationStand(mats, 2);
  titrationStand.name = 'z26_titration_stand_01';
  titrationStand.position.set(1.75, 0, 1.72);
  group.add(titrationStand);

  const balance = createAnalyticalBalance(mats);
  balance.name = 'z26_analytical_balance_01';
  balance.position.set(-1.95, 0, 0.85);
  group.add(balance);

  // Bench-top glassware resting on the 0.88 m stainless counter.
  const benchBeaker = createGlassBeaker(mats, 0.05, 0.12, mats.reagentLiquidCyan);
  benchBeaker.name = 'z26_bench_beaker_01';
  benchBeaker.position.set(-0.7, 0.88, -0.15);
  group.add(benchBeaker);
  const benchFlask = createRoundFlask(mats, 0.065, 0.09, mats.reagentLiquidAmber);
  benchFlask.name = 'z26_bench_flask_01';
  benchFlask.position.set(0.25, 0.88, -0.2);
  group.add(benchFlask);

  // East wall pass-through hatch window feeding Z15 (E3)
  const hatch = new THREE.Group();
  hatch.position.set(w / 2 - 0.08, 1.32, -0.2);
  const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.88), mats.darkMetal);
  const hatchGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.72), mats.glassBlock);
  const hatchFluidMat = new THREE.MeshStandardMaterial({
    color: 0x3b4844,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const hatchCanister = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), hatchFluidMat);
  hatchCanister.position.set(-0.08, -0.08, 0);
  hatch.add(hatchFrame, hatchGlass, hatchCanister);
  group.add(hatch);

  const t8 = createT8Fixture(mats, true, 0xd8f5ec);
  t8.group.position.set(0, h - 0.08, -0.2);
  group.add(t8.group);

  const mainLight = new THREE.PointLight(0xc2f2e4, 4.5, 9.5, 1.7);
  mainLight.position.set(-0.1, h - 0.48, 0.15);
  mainLight.castShadow = true;
  group.add(mainLight);

  let liquidTargetScale = 0.08;
  let solvedZ26 = false;

  return {
    group,
    backgroundColor: 0x0a110f,
    fogColor: 0x111c19,
    baseFogDensity: 0.045,
    ambientColor: 0x1a2824,
    ambientIntensity: 0.36,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      solvedZ26 = saveState.puzzlesSolved.includes('Z26');
      const steps = saveState.puzzleStepProgress.Z26 ?? [];
      const ratio = solvedZ26 ? 1 : steps.length / 6;
      liquidTargetScale = 0.08 + ratio * 0.92;
      hatchFluidMat.color.setHex(solvedZ26 ? 0x76e0b8 : 0x3b4844);
      hatchFluidMat.emissive.setHex(solvedZ26 ? 0x52c79a : 0x000000);
      hatchFluidMat.emissiveIntensity = solvedZ26 ? 1.8 : 0;
    },
    animate: (_elapsed, delta) => {
      if (brownErrorTimer > 0) brownErrorTimer = Math.max(0, brownErrorTimer - delta);
      liquidMesh.scale.y = THREE.MathUtils.damp(liquidMesh.scale.y, liquidTargetScale, 6, delta);
      liquidMesh.position.y = 0.9 + (0.34 * liquidMesh.scale.y) / 2;

      if (brownErrorTimer > 0) {
        liquidMat.color.setHex(0x6e4a2a);
        liquidMat.emissive.setHex(0x4a2a12);
        liquidMat.emissiveIntensity = 0.6;
      } else if (solvedZ26) {
        liquidMat.color.setHex(0x7be8be);
        liquidMat.emissive.setHex(0x4cc496);
        liquidMat.emissiveIntensity = 1.25;
      } else {
        liquidMat.color.setHex(0x8a9591);
        liquidMat.emissive.setHex(0x000000);
        liquidMat.emissiveIntensity = 0;
      }
    },
  };
}

/** Z27: B5 Gate Backup Machinery Room (6 x 4 x 3.4m) — 3 gear sets + 3 levers (1->2->3) */
export function buildZ27(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 6.0;
  const d = 4.6;
  const h = 3.4;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.concrete,
      eastMat: mats.rustedMetal,
      westMat: mats.concrete,
      floorMat: mats.antiSlipSteel,
      ceilingMat: mats.darkMetal,
    }),
  );

  // North wall: 3 meshing iron gear sets + accumulator hydraulic pipes + gauges
  const gears: THREE.Group[] = [];
  const pipeGlowMats: THREE.MeshStandardMaterial[] = [];
  const gauges: ReturnType<typeof createGaugeUnit>[] = [];

  for (let i = 0; i < 3; i++) {
    const gx = -1.65 + i * 1.65;
    const gear = createSpurGear(mats, i === 1 ? 0.62 : 0.48, i === 1 ? 14 : 11);
    gear.position.set(gx, 1.55, -d / 2 + 0.34);
    group.add(gear);
    gears.push(gear);

    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4442,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.42,
      metalness: 0.65,
    });
    const accumPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 12), pipeMat);
    accumPipe.position.set(gx, 1.5, -d / 2 + 0.14);
    group.add(accumPipe);
    pipeGlowMats.push(pipeMat);

    const gauge = createGaugeUnit(mats);
    gauge.group.position.set(gx, 2.52, -d / 2 + 0.24);
    group.add(gauge.group);
    gauges.push(gauge);
  }

  // East wall: 3 mechanical levers with white index grooves (low / mid / high)
  const leverDefs = [
    { id: 'Z27-lever-1', label: '一號蓄壓拉桿（下位刻線）', z: -0.95, markY: 0.85 },
    { id: 'Z27-lever-2', label: '二號蓄壓拉桿（中位刻線）', z: 0.0, markY: 1.12 },
    { id: 'Z27-lever-3', label: '三號蓄壓拉桿（上位刻線）', z: 0.95, markY: 1.38 },
  ];

  const leverPivots: THREE.Group[] = [];
  const leverTargets = [-0.45, -0.45, -0.45];
  let jamTimer = 0;

  leverDefs.forEach((ld) => {
    const housing = new THREE.Group();
    housing.position.set(w / 2 - 0.22, 0, ld.z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.85, 0.42), mats.darkMetal);
    frame.position.y = 0.925;
    // White target index groove mark
    const whiteMark = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.035, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xeef2ee }),
    );
    whiteMark.position.set(-0.04, ld.markY, 0);
    housing.add(frame, whiteMark);

    const pivot = new THREE.Group();
    pivot.position.set(-0.14, 1.05, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), mats.darkMetal);
    arm.position.set(-0.14, 0.22, 0);
    arm.rotation.z = 0.45;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10), mats.redValve);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(-0.28, 0.48, 0);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.92, 0.42), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(-0.2, 0.24, 0);
    pivot.add(arm, handle, hit);
    enableInteractiveLayer(pivot);
    housing.add(pivot);
    leverPivots.push(pivot);

    group.add(housing);

    puzzleNodes.push({
      id: ld.id,
      zoneId: 'Z27',
      puzzleId: 'Z27',
      type: 'lever',
      label: ld.label,
      mesh: pivot,
      animTarget: pivot,
      state: 'idle',
      feedback: { soundCue: 'gear', anim: 'spring-back', lampColor: 0x42c79a },
      onVisualTrigger: (o) => {
        if (o === 'error') jamTimer = 1.4;
      },
    });
  });

  // Heavy toolbox near south-west
  const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.36), mats.redValve);
  toolbox.position.set(-1.95, 0.17, 1.35);
  addContactShadow(toolbox, mats, 0.8, 0.5, 0.5);
  group.add(toolbox);

  // Shared R12 machinery props: one standing boiler SE, a spare handwheel on the
  // centre accumulator riser, and a wall pressure gauge beside the east lever bank.
  const backupBoiler = createBoiler(mats);
  backupBoiler.name = 'z27_backup_boiler_01';
  backupBoiler.position.set(1.95, 0, 1.45);
  group.add(backupBoiler);

  const spareWheel = createValveHandwheel(mats);
  spareWheel.name = 'z27_spare_handwheel_01';
  spareWheel.position.set(0, 1.25, -1.7);
  group.add(spareWheel);

  const spareGauge = createPressureGauge(mats);
  spareGauge.name = 'z27_spare_gauge_01';
  spareGauge.position.set(w / 2 - 0.1, 1.6, 1.35);
  spareGauge.rotation.y = -Math.PI / 2;
  group.add(spareGauge);

  // Dark red emergency glow + murky green hydraulic accent
  const redLight = new THREE.PointLight(0xd94436, 3.8, 10.5, 1.7);
  redLight.position.set(-0.4, h - 0.55, 0.2);
  redLight.castShadow = true;
  const greenLight = new THREE.PointLight(0x42c79a, 1.4, 8.5, 2);
  greenLight.position.set(1.6, 1.8, -0.5);
  group.add(redLight, greenLight);

  let activeSteps = 0;
  let solvedZ27 = false;

  return {
    group,
    backgroundColor: 0x0b0707,
    fogColor: 0x160c0c,
    baseFogDensity: 0.052,
    ambientColor: 0x241616,
    ambientIntensity: 0.32,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      solvedZ27 = saveState.puzzlesSolved.includes('Z27');
      const steps = saveState.puzzleStepProgress.Z27 ?? [];
      activeSteps = solvedZ27 ? 3 : steps.length;
      leverTargets[0] = activeSteps >= 1 ? 0.52 : -0.42;
      leverTargets[1] = activeSteps >= 2 ? 0.52 : -0.42;
      leverTargets[2] = activeSteps >= 3 ? 0.52 : -0.42;

      pipeGlowMats.forEach((m, idx) => {
        const lit = idx < activeSteps;
        m.emissive.setHex(lit ? 0x329c76 : 0x000000);
        m.emissiveIntensity = lit ? 1.45 : 0;
      });
      gauges.forEach((g, idx) => {
        const lit = idx < activeSteps;
        g.lampMat.color.setHex(lit ? 0x42c79a : 0x242626);
        g.lampMat.emissive.setHex(lit ? 0x42c79a : 0x000000);
        g.lampMat.emissiveIntensity = lit ? 1.8 : 0;
      });
      greenLight.intensity = solvedZ27 ? 3.8 : 1.2 + activeSteps * 0.65;
    },
    animate: (elapsed, delta) => {
      if (jamTimer > 0) jamTimer = Math.max(0, jamTimer - delta);
      gears.forEach((gear, idx) => {
        if (idx < activeSteps) {
          const dir = idx % 2 === 0 ? 1 : -1;
          gear.rotation.z += delta * (solvedZ27 ? 1.35 : 0.75) * dir;
        }
      });
      leverPivots.forEach((p, idx) => {
        const target = jamTimer > 0 ? -0.45 + Math.sin(elapsed * 45 + idx) * 0.14 : leverTargets[idx];
        p.rotation.z = THREE.MathUtils.damp(p.rotation.z, target, 8, delta);
      });
      gauges.forEach((g, idx) => {
        const target = idx < activeSteps ? -0.78 : 1.02;
        g.needle.rotation.z = THREE.MathUtils.damp(g.needle.rotation.z, target, 6, delta);
      });
    },
  };
}

/** Z28: B0 Back-Counter Alcove (3.5 x 2.5 x 2.7m) — Cork wall silhouettes + 3 brass badges */
export function buildZ28(mats: LabMaterialLibrary, quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 3.5;
  const d = 2.5;
  const h = 2.7;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.concrete,
      southMat: mats.woodWorn,
      eastMat: mats.woodWorn,
      westMat: mats.concrete,
      floorMat: mats.woodFloorOld,
      ceilingMat: mats.concrete,
    }),
  );

  // North wall: cork noticeboard with 3 faded unreadable silhouette photo frames (zero text)
  const board = new THREE.Group();
  board.position.set(-0.15, 1.56, -d / 2 + 0.06);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.02, 0.06), mats.woodWorn);
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 0.88), mats.corkBoardMat);
  cork.position.z = 0.035;
  board.add(frame, cork);

  const badgeDefs = [
    { id: 'Z28-badge-left', label: '左槽銅徽章（第一張剪影）', x: -0.64, shape: 'circle' as const },
    { id: 'Z28-badge-mid', label: '中槽銅徽章（第二張剪影）', x: 0.0, shape: 'diamond' as const },
    { id: 'Z28-badge-right', label: '右槽銅徽章（第三張剪影）', x: 0.64, shape: 'triangle' as const },
  ];

  const badgePucks: THREE.Mesh[] = [];

  badgeDefs.forEach((bd, idx) => {
    // Faded silhouette photo card pinned on cork board
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.015), mats.paper);
    card.position.set(bd.x, 0.14, 0.045);
    card.rotation.z = (idx - 1) * 0.045;
    // Abstract dark head-and-shoulders silhouette (zero face/text)
    const silMat = new THREE.MeshBasicMaterial({ color: 0x3b352c });
    const head = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), silMat);
    head.position.set(bd.x, 0.21, 0.056);
    const shoulders = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12, 0, Math.PI), silMat);
    shoulders.position.set(bd.x, 0.03, 0.056);
    board.add(card, head, shoulders);

    // Polished round badge slot rail underneath cork board
    const slotGroup = new THREE.Group();
    slotGroup.position.set(bd.x - 0.15, 0.92, -d / 2 + 0.11);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 16), mats.brassMetal);
    const recess = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.03, 14),
      mats.darkMetal,
    );
    recess.rotation.x = Math.PI / 2;

    const badgeGeo =
      bd.shape === 'circle'
        ? new THREE.CylinderGeometry(0.088, 0.088, 0.032, 16)
        : bd.shape === 'diamond'
          ? new THREE.CylinderGeometry(0.088, 0.088, 0.032, 4)
          : new THREE.CylinderGeometry(0.092, 0.092, 0.032, 3);
    const badgePuck = new THREE.Mesh(
      badgeGeo,
      new THREE.MeshStandardMaterial({
        color: 0xd4ad62,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );
    badgePuck.rotation.x = Math.PI / 2;
    badgePuck.position.z = 0.03;
    badgePuck.visible = false;
    badgePucks.push(badgePuck);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.rotation.x = Math.PI / 2;
    slotGroup.add(ring, recess, badgePuck, hit);
    enableInteractiveLayer(slotGroup);
    group.add(slotGroup);

    puzzleNodes.push({
      id: bd.id,
      zoneId: 'Z28',
      puzzleId: 'Z28',
      type: 'badge',
      label: bd.label,
      mesh: slotGroup,
      animTarget: badgePuck,
      state: 'idle',
      feedback: { soundCue: 'latch', anim: 'press', lampColor: 0xf5c87a },
    });
  });

  // Wooden rail backing for the 3 slots
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.08), mats.woodWorn);
  rail.position.set(-0.15, 0.92, -d / 2 + 0.05);
  group.add(board, rail);

  // East wall secret timber compartment with rotary brass lock
  const secretPivot = new THREE.Group();
  secretPivot.position.set(w / 2 - 0.08, 1.1, -0.42);
  const secretPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.84), mats.woodWorn);
  secretPanel.position.z = 0.42;
  const brassLock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), mats.brassMetal);
  brassLock.rotation.z = Math.PI / 2;
  brassLock.position.set(-0.04, 0, 0.68);
  secretPivot.add(secretPanel, brassLock);
  group.add(secretPivot);

  const secretLight = new THREE.PointLight(0xf5c87a, 0.0, 4.2, 2);
  secretLight.position.set(w / 2 - 0.25, 1.1, 0);
  group.add(secretLight);

  // Warm dim tungsten bulb
  const bulbLight = new THREE.PointLight(0xd9ad73, 3.6, 7.5, 1.7);
  bulbLight.position.set(-0.1, h - 0.42, 0.15);
  bulbLight.castShadow = true;
  group.add(bulbLight);

  addInstancedZoneClutter(
    group,
    mats,
    { minX: -1.35, maxX: 1.25, minZ: -0.7, maxZ: 0.9 },
    2828,
    { papers: scaleInstancedClutterCount(16, quality), rubble: scaleInstancedClutterCount(8, quality), scuffs: scaleInstancedClutterCount(10, quality) },
  );

  let doorTargetY = 0;
  let lockTargetX = 0;

  return {
    group,
    backgroundColor: 0x0f0c09,
    fogColor: 0x17120e,
    baseFogDensity: 0.042,
    ambientColor: 0x261f18,
    ambientIntensity: 0.36,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      const solved = saveState.puzzlesSolved.includes('Z28');
      const steps = saveState.puzzleStepProgress.Z28 ?? [];
      badgePucks.forEach((puck, idx) => {
        const placed = solved || idx < steps.length;
        puck.visible = placed;
        const m = puck.material as THREE.MeshStandardMaterial;
        m.emissive.setHex(placed ? 0xb58636 : 0x000000);
        m.emissiveIntensity = placed ? 0.85 : 0;
      });
      doorTargetY = solved ? -0.88 : 0;
      lockTargetX = steps.length * 0.9;
      secretLight.intensity = solved ? 2.6 : 0;
    },
    animate: (_elapsed, delta) => {
      secretPivot.rotation.y = THREE.MathUtils.damp(secretPivot.rotation.y, doorTargetY, 5, delta);
      brassLock.rotation.x = THREE.MathUtils.damp(brassLock.rotation.x, lockTargetX, 6, delta);
    },
  };
}

/** Z29: Loop 5 Memory Statue Chamber (8 x 6 x 3.6m) — 4× 2.5m sensory statues + true ending double door */
export function buildZ29(mats: LabMaterialLibrary, _quality: QualityPreset = 'high'): BuiltZoneResult {
  const group = new THREE.Group();
  const w = 8.0;
  const d = 6.0;
  const h = 3.6;
  const puzzleNodes: PuzzleNode[] = [];

  group.add(
    buildRoomShell({
      width: w,
      depth: d,
      height: h,
      northMat: mats.darkMetal,
      southMat: mats.darkMetal,
      eastMat: mats.darkMetal,
      westMat: mats.darkMetal,
      floorMat: mats.blackMarble,
      ceilingMat: mats.darkMetal,
    }),
  );

  // Subtle marble floor axial inlay guiding eye toward East double choice doors
  const inlay = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 1.2, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x474135, roughness: 0.25, metalness: 0.5 }),
  );
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.set(0, 0.008, 0);
  group.add(inlay);

  // 4 weathered stone sensory statues (Ear -> Eye -> Nose -> Mouth)
  const statueConfigs: {
    id: string;
    kind: 'ear' | 'eye' | 'nose' | 'mouth';
    label: string;
    x: number;
    z: number;
    rotY: number;
  }[] = [
    { id: 'Z29-statue-ear', kind: 'ear', label: '耳形石雕基座（聽護）', x: -1.8, z: -1.75, rotY: 0.22 },
    { id: 'Z29-statue-eye', kind: 'eye', label: '眼形石雕基座（看守）', x: -1.8, z: 1.75, rotY: Math.PI - 0.22 },
    { id: 'Z29-statue-nose', kind: 'nose', label: '鼻形石雕基座（留霧）', x: 1.3, z: -1.75, rotY: -0.22 },
    { id: 'Z29-statue-mouth', kind: 'mouth', label: '口形石雕基座（留縫）', x: 1.3, z: 1.75, rotY: Math.PI + 0.22 },
  ];

  const statueHaloMats: THREE.MeshStandardMaterial[] = [];
  const statueLights: THREE.PointLight[] = [];

  statueConfigs.forEach((sc) => {
    const holder = new THREE.Group();
    holder.position.set(sc.x, 0, sc.z);

    const sculpture = createSensorySculpture(mats, sc.kind);
    sculpture.rotation.y = sc.rotY;
    sculpture.scale.setScalar(1.06);
    holder.add(sculpture);

    // Interactive plinth press pad facing the center aisle
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x3b3830,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.42,
      metalness: 0.45,
    });
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 24), padMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.y = 0.04;
    holder.add(padRing);

    const pressButton = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 14), padMat);
    pressButton.position.set(0, 0.56, sc.z < 0 ? 0.48 : -0.48);
    holder.add(pressButton);

    // Ceiling circular ring halo lamp directly overhead
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.018, 8, 24), padMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = h - 0.08;
    holder.add(halo);
    statueHaloMats.push(padMat);

    const sLight = new THREE.PointLight(0xf5ebd2, 0.55, 6.2, 1.8);
    sLight.position.set(0, 2.75, 0);
    holder.add(sLight);
    statueLights.push(sLight);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.3;
    holder.add(hit);
    enableInteractiveLayer(holder);
    group.add(holder);

    puzzleNodes.push({
      id: sc.id,
      zoneId: 'Z29',
      puzzleId: 'Z29',
      type: 'statue',
      label: sc.label,
      mesh: holder,
      animTarget: pressButton,
      lampMaterial: padMat,
      state: 'idle',
      feedback: { soundCue: 'chime', anim: 'press', lampColor: 0xf7ecd2 },
    });
  });

  // East monumental double door (left up-arrow, right stop bar — unified dual-leaf assembly bound to Z20 portal!)
  const doorFrame = createDoorAssembly(mats, {
    style: 'doubleChoice',
    width: 1.92,
    height: 2.55,
    slitColor: 0xf7ecd2,
  });
  doorFrame.position.set(w / 2 - 0.03, 0, 0);
  doorFrame.rotation.y = -Math.PI / 2;
  let leftPivot: THREE.Object3D = new THREE.Group();
  let rightPivot: THREE.Object3D = new THREE.Group();
  doorFrame.traverse((c) => {
    if (c.userData.isDoorPivot) leftPivot = c;
    if (c.userData.isSecondaryDoorPivot) rightPivot = c;
  });
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 0.22), mats.stoneWeathered);
  archHeader.position.set(0, 2.71, 0);
  doorFrame.add(archHeader);
  group.add(doorFrame);

  // Warm sanctuary glow pouring from beyond the double doors when opened
  const sanctuaryGlow = new THREE.PointLight(0xfff1d4, 0.4, 11, 1.6);
  sanctuaryGlow.position.set(w / 2 - 0.2, 1.6, 0);
  group.add(sanctuaryGlow);

  const centerLight = new THREE.PointLight(0xe6d6b0, 3.2, 12, 1.7);
  centerLight.position.set(-0.2, h - 0.45, 0);
  centerLight.castShadow = true;
  group.add(centerLight);

  const motes = createFloatingDust(
    mats,
    { minX: -3.5, maxX: 3.5, minY: 0.3, maxY: 3.2, minZ: -2.5, maxZ: 2.5 },
    55,
    2909,
    { color: 0xf2e6c8, size: 0.075, opacity: 0.48 },
  );
  group.add(motes);

  let doorOpenAngle = 0;

  return {
    group,
    backgroundColor: 0x060608,
    fogColor: 0x0a0a0d,
    baseFogDensity: 0.036,
    ambientColor: 0x201e1b,
    ambientIntensity: 0.34,
    pickables: [],
    puzzleNodes,
    onPuzzleStateSync: (saveState) => {
      const solved = saveState.puzzlesSolved.includes('Z29');
      const steps = saveState.puzzleStepProgress.Z29 ?? [];
      statueConfigs.forEach((sc, idx) => {
        const lit = solved || steps.includes(sc.id);
        const m = statueHaloMats[idx];
        m.color.setHex(lit ? 0xeeddb8 : 0x3b3830);
        m.emissive.setHex(lit ? 0xe6cfa0 : 0x000000);
        m.emissiveIntensity = lit ? 1.45 : 0;
        statueLights[idx].intensity = lit ? 3.2 : 0.55;
      });
      doorOpenAngle = solved ? 1.15 : 0;
      sanctuaryGlow.intensity = solved ? 6.5 : 0.4;
    },
    animate: (elapsed, delta) => {
      if (doorOpenAngle > 0.01 && !leftPivot.userData.portalDriven) {
        leftPivot.rotation.y = THREE.MathUtils.damp(leftPivot.rotation.y, -doorOpenAngle, 3.2, delta);
        rightPivot.rotation.y = THREE.MathUtils.damp(rightPivot.rotation.y, doorOpenAngle, 3.2, delta);
      }
      motes.position.y = Math.sin(elapsed * 0.4) * 0.08;
    },
  };
}
