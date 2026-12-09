import * as THREE from 'three';
import type { LabMaterialLibrary } from '../materials';
import {
  addContactShadow,
  buildRoomShell,
  createDoorAssembly,
  createFlashlightProp,
  createFloatingDust,
  createFloorDrainGrille,
  createHookRail,
  createJunctionBox,
  createKeyRing,
  createT8Fixture,
  createToolWorkbench,
  createWallPlacard,
  createWallShelf,
  createWasteBin,
  makeRng,
} from '../props';
import type { BuiltZoneResult, InspectablePropTarget } from './types';

function createStandardHierarchy(rootName: string): {
  group: THREE.Group;
  roomShell: THREE.Group;
  furniture: THREE.Group;
  props: THREE.Group;
  fixtures: THREE.Group;
  lights: THREE.Group;
} {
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

function tagSelectable(obj: THREE.Object3D, name: string, solidHalfSize?: [number, number]): THREE.Object3D {
  obj.name = name;
  obj.userData.selectableProp = true;
  if (solidHalfSize) {
    obj.userData.isSolidObstacle = true;
    obj.userData.colliderHalfSize = solidHalfSize;
  }
  return obj;
}

/** Adds thin, grounded floor mist patches for subtle low-lying horror atmosphere */
function addLowFloorFogLayer(
  parent: THREE.Group,
  mats: LabMaterialLibrary,
  w: number,
  d: number,
  count: number,
  seed: number,
  opacity = 0.11,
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
    const rw = 1.1 + rng() * 1.3;
    const rd = 1.0 + rng() * 1.2;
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

/** Cassette tape asset wired to the Z30 recorder (Lin Qiao's seventh calibration record) */
const APP_BASE = import.meta.env?.BASE_URL || '/';
const TAPE_01_AUDIO_URL_CN = `${APP_BASE}assets/audio/tape_01_copy.m4a`;
const TAPE_01_AUDIO_URL_EN = `${APP_BASE}assets/audio/tape_01_en_project_mirror.m4a`;

/**
 * Low-poly portable cassette recorder: olive steel body, front cassette window
 * with two spinning reels, speaker grille, play/stop keys and a status lamp.
 * Tagged for the cassette interaction system; reel/lamp refs hang on userData.
 */
function createCassetteRecorder(mats: LabMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cassette_recorder_01';
  group.userData.isCassettePlayer = true;
  group.userData.cassetteLabel = '第七次校準記錄';
  group.userData.cassetteAudioUrl = TAPE_01_AUDIO_URL_CN;
  group.userData.cassetteAudioUrlEn = TAPE_01_AUDIO_URL_EN;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x41483f,
    roughness: 0.72,
    metalness: 0.28,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.10, 0.15), bodyMat);
  body.position.y = 0.05;
  body.castShadow = true;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.082, 0.012), mats.oliveDoor);
  panel.position.set(0, 0.05, 0.076);

  // Cassette window with two visible reels
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.06, 0.008), mats.glassJar);
  win.position.set(-0.045, 0.052, 0.084);

  const reelGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.006, 12);
  const reelL = new THREE.Group();
  reelL.position.set(-0.078, 0.052, 0.088);
  const reelR = new THREE.Group();
  reelR.position.set(-0.012, 0.052, 0.088);
  for (const reel of [reelL, reelR]) {
    const disc = new THREE.Mesh(reelGeo, mats.brassMetal);
    disc.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 8), mats.darkMetal);
    hub.rotation.x = Math.PI / 2;
    reel.add(disc, hub);
  }

  // Tape band bridging the two reels
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.004), mats.cableRubberMat);
  band.position.set(-0.045, 0.052, 0.087);

  // Yellowed tape label strip with illegible grooves (no readable text)
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.016, 0.006), mats.paper);
  strip.position.set(-0.045, 0.018, 0.085);
  group.add(win, reelL, reelR, band, strip);
  for (const gx of [-0.08, -0.045, -0.01]) {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.003, 0.004), mats.darkMetal);
    groove.position.set(gx, 0.018, 0.089);
    group.add(groove);
  }

  // Speaker grille on the right
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.06, 0.01), mats.ventGrilleMat);
  grille.position.set(0.085, 0.052, 0.084);

  // Play / stop keys
  const playBtn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.014), mats.brassMetal);
  playBtn.position.set(0.055, 0.016, 0.088);
  const stopBtn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.014), mats.darkMetal);
  stopBtn.position.set(0.082, 0.016, 0.088);

  // Status lamp (off by default; engine syncs emissive on play/stop)
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0x162019,
    emissive: 0x162019,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.006), lampMaterial);
  lamp.position.set(0.108, 0.082, 0.086);

  group.add(body, panel, grille, playBtn, stopBtn, lamp);
  group.userData.reelLeft = reelL;
  group.userData.reelRight = reelR;
  group.userData.lampMaterial = lampMaterial;
  return group;
}

/**
 * Z30 - SECURITY GUARD POST (B0)
 * 7201map vdb 0.1: 3.6 m x 3.2 m x 2.7 m, 0.1 m wall thickness, south steel door,
 * upper rough concrete + lower 1.1 m desaturated olive-grey kick-paint band.
 * Named hierarchy: RoomShell / Furniture / Props / Fixtures / Lights.
 */
export function buildZ30(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createStandardHierarchy('Z30_SecurityGuardPost');
  const w = 3.6;
  const d = 3.2;
  const h = 2.7;
  const wallT = 0.1;

  // --- RoomShell ---
  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.oliveKickWall,
    southMat: mats.oliveKickWall,
    eastMat: mats.oliveKickWall,
    westMat: mats.oliveKickWall,
    floorMat: mats.terrazzoFloor,
    ceilingMat: mats.concrete,
  });
  shell.name = 'interior_shell';
  roomShell.add(shell);

  // Explicit 0.1 m exterior structural concrete wall shell slabs (keeps metric wall thickness on GLB export)
  const outerShellMat = mats.concrete;
  const northSlab = new THREE.Mesh(new THREE.BoxGeometry(w + wallT * 2, h, wallT), outerShellMat);
  northSlab.name = 'wall_outer_north';
  northSlab.position.set(0, h / 2, -d / 2 - wallT / 2 - 0.005);
  const eastSlab = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), outerShellMat);
  eastSlab.name = 'wall_outer_east';
  eastSlab.position.set(w / 2 + wallT / 2 + 0.005, h / 2, 0);
  const westSlab = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), outerShellMat);
  westSlab.name = 'wall_outer_west';
  westSlab.position.set(-w / 2 - wallT / 2 - 0.005, h / 2, 0);
  roomShell.add(northSlab, eastSlab, westSlab);

  // Subtle wall baseboards (left/north/east, leaving south doorway clear)
  const baseN = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.09, 0.02), mats.baseboardMat);
  baseN.name = 'baseboard_north';
  baseN.position.set(0, 0.045, -d / 2 + 0.01);
  const baseE = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, d - 0.02), mats.baseboardMat);
  baseE.name = 'baseboard_east';
  baseE.position.set(w / 2 - 0.01, 0.045, 0);
  const baseW = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, d - 0.02), mats.baseboardMat);
  baseW.name = 'baseboard_west';
  baseW.position.set(-w / 2 + 0.01, 0.045, 0);
  roomShell.add(baseN, baseE, baseW);

  // --- Furniture ---
  // 1) Duty bench: steel box 1.6 m wide x 0.75 deep x 0.75 high, dark grey paint, 4 square legs, top slab 0.04 m
  const dutyBench = new THREE.Group();
  tagSelectable(dutyBench, 'duty_bench_01', [0.80, 0.38]);
  dutyBench.position.set(-0.20, 0, -1.10);

  const darkGreySteel = new THREE.MeshStandardMaterial({
    color: 0x3b4043,
    roughness: 0.68,
    metalness: 0.42,
  });
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.04, 0.75), mats.worktopEpoxyMat);
  benchTop.name = 'duty_bench_top_slab';
  benchTop.position.set(0, 0.73, 0);
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;

  // Under-bench steel apron & recessed storage pedestals
  const benchApron = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.67), darkGreySteel);
  benchApron.position.set(0, 0.65, 0);
  benchApron.castShadow = true;
  const leftPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.64), darkGreySteel);
  leftPedestal.position.set(-0.54, 0.36, -0.01);
  leftPedestal.castShadow = true;
  // Two drawer seams + brass pulls on pedestal front
  for (const dy of [0.22, 0.46]) {
    const dFace = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.016), mats.oliveDoor);
    dFace.position.set(-0.54, dy, 0.315);
    const dPull = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.018, 0.022), mats.brassMetal);
    dPull.position.set(-0.54, dy + 0.01, 0.33);
    dutyBench.add(dFace, dPull);
  }
  const modestyPanel = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.44, 0.025), darkGreySteel);
  modestyPanel.position.set(0, 0.40, -0.32);

  // Four square steel legs (grounded at y = 0..0.71)
  const legGeo = new THREE.BoxGeometry(0.05, 0.71, 0.05);
  for (const lx of [-0.75, 0.75]) {
    for (const lz of [-0.33, 0.33]) {
      const leg = new THREE.Mesh(legGeo, mats.darkMetal);
      leg.position.set(lx, 0.355, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      dutyBench.add(leg);
    }
  }
  dutyBench.add(benchTop, benchApron, leftPedestal, modestyPanel);

  // Pocket-prop display on the bench top (inspectable: hover label + short pulse)
  const benchKeys = createKeyRing(mats);
  benchKeys.position.set(-0.36, 0.75, 0.18);
  benchKeys.rotation.y = 0.4;
  const benchFlashlight = createFlashlightProp(mats);
  benchFlashlight.position.set(0.3, 0.75, -0.16);
  benchFlashlight.rotation.y = -0.5;
  dutyBench.add(benchKeys, benchFlashlight);

  const inspectableProps: InspectablePropTarget[] = [
    { id: 'prop-keys-z30', zoneId: 'Z30', label: '鏽鑰匙串', group: benchKeys },
    { id: 'prop-flashlight-z30', zoneId: 'Z30', label: '舊手電筒', group: benchFlashlight },
  ];

  addContactShadow(dutyBench, mats, 1.85, 0.96, 0.5);
  furniture.add(dutyBench);

  // 2) Monitor wall: black steel frame row on north wall + 12 separate named monitor housings (0.35 x 0.25 x 0.08) at 1.4-1.7 m
  const monitorFrame = new THREE.Group();
  tagSelectable(monitorFrame, 'monitor_wall_frame_01');
  monitorFrame.position.set(-0.20, 0, -d / 2 + 0.035);
  const rackW = 2.46;
  for (const ry of [1.26, 1.56, 1.86]) {
    const hRail = new THREE.Mesh(new THREE.BoxGeometry(rackW, 0.03, 0.04), mats.darkMetal);
    hRail.position.set(0, ry, 0);
    monitorFrame.add(hRail);
  }
  for (const rx of [-1.20, -0.40, 0.40, 1.20]) {
    const vPost = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.68, 0.042), mats.darkMetal);
    vPost.position.set(rx, 1.56, 0);
    monitorFrame.add(vPost);
  }
  furniture.add(monitorFrame);

  const dimScreenOffMat = new THREE.MeshStandardMaterial({
    color: 0x161c20,
    roughness: 0.24,
    metalness: 0.18,
  });
  const dimScreenBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2c3c45,
    emissive: 0x5d7e91,
    emissiveIntensity: 0.52,
    roughness: 0.18,
    metalness: 0.12,
  });
  const ledDimMat = new THREE.MeshStandardMaterial({
    color: 0x4b705b,
    emissive: 0x3b634c,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  const monitorScreens: THREE.MeshStandardMaterial[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const idx = row * 6 + col + 1;
      const mon = new THREE.Group();
      tagSelectable(mon, `monitor_${String(idx).padStart(2, '0')}`);
      const mx = -0.20 + (col - 2.5) * 0.39;
      const my = row === 0 ? 1.41 : 1.70;
      mon.position.set(mx, my, -d / 2 + 0.09);

      // Outer housing 0.35 x 0.25 x 0.08
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.08), mats.darkMetal);
      casing.castShadow = true;
      // Front beveled bezel frame (4 trim strips framing recessed glass)
      const bezelT = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.022, 0.016), darkGreySteel);
      bezelT.position.set(0, 0.114, 0.044);
      const bezelB = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.032, 0.016), darkGreySteel);
      bezelB.position.set(0, -0.109, 0.044);
      const bezelL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.25, 0.016), darkGreySteel);
      bezelL.position.set(-0.164, 0, 0.044);
      const bezelR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.25, 0.016), darkGreySteel);
      bezelR.position.set(0.164, 0, 0.044);

      // Screen face: alternating dim corridor feed, static, weak blue glow, and dead screens
      let sMat: THREE.MeshStandardMaterial;
      if (idx === 3 || idx === 8 || idx === 11) {
        sMat = mats.crtCorridor;
      } else if (idx === 2 || idx === 5 || idx === 9) {
        sMat = mats.crtStatic;
      } else if (idx === 4 || idx === 10) {
        sMat = dimScreenBlueMat.clone();
        monitorScreens.push(sMat);
      } else {
        sMat = dimScreenOffMat;
      }
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.306, 0.194), sMat);
      screen.position.set(0, 0.005, 0.042);

      // Small bottom status dot & rear mounting bracket
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.006), idx % 3 === 0 ? dimScreenOffMat : ledDimMat);
      dot.position.set(0.12, -0.11, 0.053);
      const rearMount = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.03), mats.rustedMetal);
      rearMount.position.set(0, 0, -0.055);

      mon.add(casing, bezelT, bezelB, bezelL, bezelR, screen, dot, rearMount);
      furniture.add(mon);
    }
  }

  // 3) Key cabinet: wall steel box 0.8 x 1.2 x 0.12, small brass hooks inside, east wall
  const keyCab = new THREE.Group();
  tagSelectable(keyCab, 'key_cabinet_01');
  keyCab.position.set(w / 2 - 0.06, 1.50, -0.22);
  keyCab.rotation.y = -Math.PI / 2;

  // Hollow steel box carcass (back + 4 perimeter walls so interior brass hooks are genuinely recessed!)
  const kcBack = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.20, 0.018), mats.oliveDoor);
  kcBack.position.set(0, 0, -0.051);
  const kcTop = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.024, 0.12), mats.oliveDoor);
  kcTop.position.set(0, 0.588, 0);
  const kcBot = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.024, 0.12), mats.oliveDoor);
  kcBot.position.set(0, -0.588, 0);
  const kcLeft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.20, 0.12), mats.oliveDoor);
  kcLeft.position.set(-0.388, 0, 0);
  const kcRight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.20, 0.12), mats.oliveDoor);
  kcRight.position.set(0.388, 0, 0);
  keyCab.add(kcBack, kcTop, kcBot, kcLeft, kcRight);

  // 3 horizontal hook rails with 6 small brass hooks each (+ several hanging keys)
  for (let r = 0; r < 3; r++) {
    const ry = 0.34 - r * 0.34;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.022, 0.014), mats.darkMetal);
    rail.position.set(0, ry, -0.036);
    keyCab.add(rail);
    for (let k = 0; k < 6; k++) {
      const kx = -0.275 + k * 0.11;
      const hookPin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.028, 6), mats.brassMetal);
      hookPin.rotation.x = Math.PI / 2;
      hookPin.position.set(kx, ry, -0.02);
      const hookTip = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.014, 6), mats.brassMetal);
      hookTip.position.set(kx, ry + 0.007, -0.007);
      keyCab.add(hookPin, hookTip);
      // Hang small brass keys on roughly two-thirds of the hooks
      if ((r * 6 + k) % 3 !== 1) {
        const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 5, 8), mats.brassMetal);
        keyBow.position.set(kx, ry - 0.024, -0.014);
        const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.042, 0.003), mats.brassMetal);
        keyBlade.position.set(kx, ry - 0.052, -0.014);
        keyCab.add(keyBow, keyBlade);
      }
    }
  }
  // Slightly ajar steel-framed glass front door so interior brass hooks remain clearly visible
  const kcDoorPivot = new THREE.Group();
  kcDoorPivot.position.set(-0.38, 0, 0.06);
  kcDoorPivot.rotation.y = -0.34;
  const kcFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.018), mats.oliveDoor);
  kcFrameT.position.set(0.38, 0.56, 0);
  const kcFrameB = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.018), mats.oliveDoor);
  kcFrameB.position.set(0.38, -0.56, 0);
  const kcFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.16, 0.018), mats.oliveDoor);
  kcFrameL.position.set(0.022, 0, 0);
  const kcFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.16, 0.018), mats.oliveDoor);
  kcFrameR.position.set(0.738, 0, 0);
  const kcGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.67, 1.07), mats.glassJar);
  kcGlass.position.set(0.38, 0, 0);
  const kcLock = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 8), mats.brassMetal);
  kcLock.rotation.x = Math.PI / 2;
  kcLock.position.set(0.72, 0, 0.008);
  kcDoorPivot.add(kcFrameT, kcFrameB, kcFrameL, kcFrameR, kcGlass, kcLock);
  keyCab.add(kcDoorPivot);
  furniture.add(keyCab);

  // 4) Baton rack: horizontal steel rail 0.6 m on east wall + one wooden baton cylinder 0.5 m hanging
  const batonRack = new THREE.Group();
  tagSelectable(batonRack, 'baton_rack_01');
  batonRack.position.set(w / 2 - 0.03, 1.32, 0.72);
  batonRack.rotation.y = -Math.PI / 2;
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.036, 0.024), mats.darkMetal);
  for (const bx of [-0.25, 0.25]) {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.045), mats.rustedMetal);
    brk.position.set(bx, 0, -0.012);
    batonRack.add(brk);
  }
  const batonLoop = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12), mats.darkMetal);
  batonLoop.rotation.x = Math.PI / 2;
  batonLoop.position.set(-0.08, 0, 0.036);
  batonRack.add(railBar, batonLoop);
  furniture.add(batonRack);

  const woodenBaton = new THREE.Group();
  tagSelectable(woodenBaton, 'wooden_baton_01');
  woodenBaton.position.set(w / 2 - 0.066, 1.07, 0.64);
  const batonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.50, 10), mats.woodWorn);
  batonBody.castShadow = true;
  const batonGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.13, 10), mats.leatherOld);
  batonGrip.position.y = 0.15;
  const batonCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 10), mats.brassMetal);
  batonCollar.position.y = 0.085;
  const batonCap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mats.woodWorn);
  batonCap.position.y = -0.25;
  woodenBaton.add(batonBody, batonGrip, batonCollar, batonCap);
  furniture.add(woodenBaton);

  // 5) Folding chair: steel frame, fabric seat 0.45 x 0.45, seat height 0.45, beside the bench
  const chair = new THREE.Group();
  tagSelectable(chair, 'folding_chair_01', [0.24, 0.24]);
  chair.position.set(0.86, 0, -0.52);
  chair.rotation.y = -0.48;

  const chairFabricMat = new THREE.MeshStandardMaterial({
    color: 0x52574f,
    roughness: 0.92,
    metalness: 0.0,
  });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.038, 0.45), chairFabricMat);
  seat.position.set(0, 0.45, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.24, 0.032), chairFabricMat);
  back.position.set(0, 0.78, -0.21);
  back.rotation.x = -0.1;
  back.castShadow = true;
  // Tubular steel folding legs (front/back cross tubes + vertical backrest uprights)
  for (const sx of [-0.215, 0.215]) {
    const frontLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.92, 8), mats.darkMetal);
    frontLeg.position.set(sx, 0.45, -0.02);
    frontLeg.rotation.x = -0.22;
    const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 8), mats.darkMetal);
    backLeg.position.set(sx, 0.26, -0.04);
    backLeg.rotation.x = 0.48;
    chair.add(frontLeg, backLeg);
  }
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.43, 6), mats.darkMetal);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 0.16, 0.12);
  chair.add(seat, back, crossBar);
  addContactShadow(chair, mats, 0.62, 0.62, 0.44);
  furniture.add(chair);

  // 6) Restrained R12 tool workbench against the south-east wall, facing the aisle;
  // kept clear of the south steel door swing and the east baton rack.
  const toolBench = createToolWorkbench(mats, 13);
  toolBench.name = 'tool_workbench_01';
  toolBench.position.set(0.90, 0, 1.12);
  toolBench.rotation.y = Math.PI;
  furniture.add(toolBench);

  // R15 fixed-scale fill: west-wall duty shelf between the roster board and the
  // bench, plus a small east-wall placard between the key cabinet and baton rack.
  // The duty bench, monitor wall, recorder, flashlight and key ring are kept.
  const z30Shelf = createWallShelf(mats, 7301, 0.8);
  z30Shelf.name = 'z30_wall_shelf_01';
  z30Shelf.rotation.y = Math.PI / 2;
  z30Shelf.position.set(-w / 2 + 0.03, 1.85, -0.6);
  fixtures.add(z30Shelf);

  const z30Placard = createWallPlacard(mats, 7302, 0.36, 0.26);
  z30Placard.name = 'z30_wall_placard_01';
  z30Placard.rotation.y = -Math.PI / 2;
  z30Placard.position.set(w / 2 - 0.03, 1.95, 1.25);
  fixtures.add(z30Placard);

  // --- Props ---
  // 1) Register book: closed book 0.25 x 0.03 x 0.18 on bench
  const regBook = new THREE.Group();
  tagSelectable(regBook, 'register_book_01');
  regBook.position.set(-0.56, 0.75, -0.94);
  regBook.rotation.y = 0.18;
  const bookCoverMat = new THREE.MeshStandardMaterial({ color: 0x3a3f38, roughness: 0.86, metalness: 0.04 });
  const coverTop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.006, 0.18), bookCoverMat);
  coverTop.position.y = 0.027;
  const coverBot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.006, 0.18), bookCoverMat);
  coverBot.position.y = 0.003;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.18), mats.leatherOld);
  spine.position.set(-0.12, 0.015, 0);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.236, 0.02, 0.172), mats.paper);
  pages.position.set(0.004, 0.015, 0);
  regBook.add(coverTop, coverBot, spine, pages);
  props.add(regBook);

  // 2) Desk radio: box 0.22 x 0.12 x 0.16 with two knobs, on bench
  const deskRadio = new THREE.Group();
  tagSelectable(deskRadio, 'desk_radio_01');
  deskRadio.position.set(0.22, 0.75, -1.20);
  deskRadio.rotation.y = -0.24;
  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), mats.darkMetal);
  radioBody.position.y = 0.06;
  radioBody.castShadow = true;
  const radioFace = new THREE.Mesh(new THREE.BoxGeometry(0.204, 0.102, 0.01), mats.oliveDoor);
  radioFace.position.set(0, 0.06, 0.078);
  const radioGrille = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.072, 0.012), mats.ventGrilleMat);
  radioGrille.position.set(-0.036, 0.062, 0.082);
  // Two rotary knobs
  for (const ky of [0.042, 0.082]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.016, 10), mats.brassMetal);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.068, ky, 0.088);
    deskRadio.add(knob);
  }
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.28, 6), mats.stainlessCartMat);
  antenna.position.set(0.08, 0.24, -0.05);
  antenna.rotation.z = -0.14;
  deskRadio.add(radioBody, radioFace, radioGrille, antenna);
  props.add(deskRadio);

  // 2b) Cassette recorder on the duty bench: interact to play/stop the tape
  const cassetteRecorder = createCassetteRecorder(mats);
  cassetteRecorder.position.set(0.44, 0.75, -0.98);
  cassetteRecorder.rotation.y = 0.12;
  props.add(cassetteRecorder);

  // 3) Tin mug: cylinder r=0.04, h=0.10, on bench
  const tinMug = new THREE.Group();
  tagSelectable(tinMug, 'tin_mug_01');
  tinMug.position.set(-0.08, 0.75, -0.92);
  const mugMat = new THREE.MeshStandardMaterial({ color: 0x7b807d, roughness: 0.42, metalness: 0.65 });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.10, 12), mugMat);
  mugBody.position.y = 0.05;
  mugBody.castShadow = true;
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.004, 6, 14), mats.darkMetal);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.098;
  const mugTea = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1812, roughness: 0.18, metalness: 0.08 }),
  );
  mugTea.rotation.x = -Math.PI / 2;
  mugTea.position.y = 0.082;
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 6, 10, Math.PI), mugMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.038, 0.052, 0);
  tinMug.add(mugBody, mugRim, mugTea, mugHandle);
  props.add(tinMug);

  // 4) Wall clock: round disc 0.25 diameter on concrete wall, hands thin boxes (no readable text)
  const wallClock = new THREE.Group();
  tagSelectable(wallClock, 'wall_clock_01');
  wallClock.position.set(1.24, 2.08, -d / 2 + 0.025);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.042, 18), mats.darkMetal);
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.112, 18), mats.paper);
  clockFace.position.z = 0.022;
  // Abstract hour ticks (no digits/text)
  for (let t = 0; t < 12; t++) {
    const ang = (t / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.006, t % 3 === 0 ? 0.018 : 0.01, 0.003), mats.darkMetal);
    tick.position.set(Math.sin(ang) * 0.094, Math.cos(ang) * 0.094, 0.024);
    tick.rotation.z = -ang;
    wallClock.add(tick);
  }
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.058, 0.004), mats.darkMetal);
  hourHand.position.set(-0.012, 0.02, 0.026);
  hourHand.rotation.z = 0.55;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.084, 0.004), mats.darkMetal);
  minHand.position.set(-0.028, 0.012, 0.029);
  minHand.rotation.z = 1.15;
  const clockGlass = new THREE.Mesh(new THREE.CircleGeometry(0.115, 16), mats.glassJar);
  clockGlass.position.z = 0.032;
  wallClock.add(clockRim, clockFace, hourHand, minHand, clockGlass);
  props.add(wallClock);

  // 5) Dropped flashlight: cylinder r=0.03, h=0.20 on floor near cabinet
  const flashlight = new THREE.Group();
  tagSelectable(flashlight, 'dropped_flashlight_01');
  flashlight.position.set(1.22, 0.03, 0.14);
  flashlight.rotation.y = 0.72;
  const flBody = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.15, 10), mats.darkMetal);
  flBody.rotation.z = Math.PI / 2;
  flBody.castShadow = true;
  const flHead = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.027, 0.05, 10), mats.rustedMetal);
  flHead.rotation.z = Math.PI / 2;
  flHead.position.x = 0.095;
  const flLens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 10), mats.glassJar);
  flLens.rotation.y = Math.PI / 2;
  flLens.position.x = 0.121;
  const flSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.012), mats.brassMetal);
  flSwitch.position.set(0.02, 0.026, 0);
  flashlight.add(flBody, flHead, flLens, flSwitch);
  addContactShadow(flashlight, mats, 0.28, 0.12, 0.42);
  props.add(flashlight);

  // --- Fixtures ---
  // 1) Steel door: 0.95 x 2.1 m, steel panel, brass handle, south wall (aligned flush for portalConnector!)
  const southDoor = createDoorAssembly(mats, {
    style: 'steel',
    width: 0.95,
    height: 2.1,
    hasBlankPlaque: false,
  });
  tagSelectable(southDoor, 'steel_door_01');
  southDoor.position.set(-0.35, 0, d / 2 - 0.03);
  southDoor.rotation.y = Math.PI;
  fixtures.add(southDoor);

  // 2) T8 fixture: rectangular ceiling lamp housing 1.2 m, one tube (4200K over bench)
  const t8 = createT8Fixture(mats, true, 0xcfe4ee);
  tagSelectable(t8.group, 't8_fixture_01');
  t8.group.position.set(-0.20, h - 0.06, -0.78);
  fixtures.add(t8.group);

  // 3) Cable conduit: thin box along west wall base
  const conduit = new THREE.Group();
  tagSelectable(conduit, 'cable_conduit_01');
  const conduitRun = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, d - 0.16), mats.darkMetal);
  conduitRun.position.set(-w / 2 + 0.025, 0.14, 0);
  conduit.add(conduitRun);
  for (const cz of [-1.1, -0.3, 0.5, 1.1]) {
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.078, 0.032), mats.rustedMetal);
    saddle.position.set(-w / 2 + 0.028, 0.14, cz);
    conduit.add(saddle);
  }
  const jBox = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.12), mats.darkMetal);
  jBox.position.set(-w / 2 + 0.035, 0.22, -1.15);
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.45, 0.032), mats.darkMetal);
  riser.position.set(-w / 2 + 0.02, 0.92, -1.15);
  conduit.add(jBox, riser);
  fixtures.add(conduit);

  // Low floor fog & subtle floating dust
  addLowFloorFogLayer(roomShell, mats, w, d, 6, 7230, 0.1);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.2, maxX: w / 2 - 0.2, minY: 0.3, maxY: 2.35, minZ: -d / 2 + 0.2, maxZ: d / 2 - 0.2 },
    55,
    72301,
  );
  props.add(dust);

  // 6) West-wall duty roster: framed pale board with faint ruled rows, no legible text
  const roster = new THREE.Group();
  tagSelectable(roster, 'duty_roster_01');
  roster.position.set(-w / 2 + 0.025, 1.46, 0.42);
  roster.rotation.y = Math.PI / 2;
  const rosterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.74, 0.024), mats.darkMetal);
  const rosterPaper = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.012), mats.paper);
  rosterPaper.position.z = 0.014;
  roster.add(rosterFrame, rosterPaper);
  for (let r = 0; r < 5; r++) {
    const rowLine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.006), mats.fabricPale);
    rowLine.position.set(0, 0.22 - r * 0.13, 0.022);
    roster.add(rowLine);
  }
  fixtures.add(roster);

  // 7) Ceiling small fan: hub, down rod, three blades, spins slowly in animate
  const ceilingFan = new THREE.Group();
  ceilingFan.name = 'ceiling_fan_01';
  ceilingFan.position.set(0.0, h - 0.10, -0.20);
  const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), mats.darkMetal);
  fanRod.position.y = 0.06;
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), mats.darkMetal);
  fanHub.position.y = -0.02;
  const fanBlades = new THREE.Group();
  fanBlades.name = 'fan_blades';
  fanBlades.position.y = -0.035;
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.075), mats.woodWorn);
    blade.position.x = 0.18;
    const bladeRoot = new THREE.Group();
    bladeRoot.rotation.y = (b * Math.PI * 2) / 3;
    bladeRoot.add(blade);
    fanBlades.add(bladeRoot);
  }
  ceilingFan.add(fanRod, fanHub, fanBlades);
  fixtures.add(ceilingFan);

  // --- Lights ---
  // Cold 4200K tube over bench; weak blue-white spill from monitor housings; deep corner shadows
  const benchLight = new THREE.PointLight(0xd2e5ee, 3.6, 5.8, 1.75);
  benchLight.name = 'tube_light_01';
  benchLight.position.set(-0.20, 2.38, -0.78);
  benchLight.castShadow = true;
  benchLight.shadow.bias = -0.0015;

  const monitorSpill = new THREE.PointLight(0x88b4cc, 1.25, 3.6, 1.85);
  monitorSpill.name = 'monitor_spill_01';
  monitorSpill.position.set(-0.20, 1.56, -0.95);

  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131514, 0.34);
  hemi.name = 'ambient_hemi_01';
  lights.add(benchLight, monitorSpill, hemi);

  return {
    group,
    backgroundColor: 0x090b0b,
    fogColor: 0x0d1010,
    baseFogDensity: 0.056,
    ambientColor: 0x16191a,
    ambientIntensity: 0.26,
    pickables: [],
    inspectableProps,
    animate: (elapsed, _delta, loopLevel) => {
      const hum = 1 + Math.sin(elapsed * 14.0) * 0.015;
      benchLight.intensity = 2.15 * hum * (1 - (loopLevel - 1) * 0.06);
      monitorSpill.intensity = 0.68 + Math.sin(elapsed * 3.7) * 0.07;
      for (let i = 0; i < monitorScreens.length; i++) {
        monitorScreens[i].emissiveIntensity = 0.45 + Math.sin(elapsed * 5.2 + i * 2.1) * 0.08;
      }
      dust.position.y = Math.sin(elapsed * 0.35) * 0.03;
      fanBlades.rotation.y = elapsed * 1.4;
    },
  };
}

/**
 * Z31 - MAILBOX AND BULLETIN CORRIDOR (B0)
 * 7201map vdb 0.1: narrow corridor 12.0 m x 2.0 m x 2.7 m, entry door west from Z05 lamp gallery,
 * closed end wall east. Desaturated olive-grey concrete + kick band, mailbox banks with 12 brass-knob
 * doors each, softwood bulletin boards, wooden bench, umbrella bucket, scattered letters.
 */
export function buildZ31(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createStandardHierarchy('Z31_MailboxCorridor');
  const len = 12.0;
  const w = 2.0;
  const h = 2.7;

  // --- RoomShell ---
  const shell = buildRoomShell({
    width: len,
    depth: w,
    height: h,
    northMat: mats.oliveKickWall,
    southMat: mats.oliveKickWall,
    eastMat: mats.oliveKickWall,
    westMat: mats.oliveKickWall,
    floorMat: mats.terrazzoFloor,
    ceilingMat: mats.concrete,
  });
  shell.name = 'interior_shell';
  roomShell.add(shell);

  // Subtle floor baseboards along north, south, and east closed wall
  for (const [bName, bx, bz, bw, bd] of [
    ['baseboard_north', 0, -w / 2 + 0.01, len - 0.02, 0.02],
    ['baseboard_south', 0, w / 2 - 0.01, len - 0.02, 0.02],
    ['baseboard_east', len / 2 - 0.01, 0, 0.02, w - 0.02],
  ] as const) {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.09, bd), mats.baseboardMat);
    bb.name = bName;
    bb.position.set(bx, 0.045, bz);
    roomShell.add(bb);
  }

  // --- Furniture ---
  // 1) Mailbox banks: two steel banks on north & south walls (2.0 m long x 0.18 deep x 1.6 high, 12 door boxes 0.16 x 0.20 + brass knobs)
  const buildMailboxBank = (bankName: string, startDoorIndex: number): THREE.Group => {
    const bank = new THREE.Group();
    tagSelectable(bank, bankName, [1.0, 0.10]);

    // Main steel enclosure carcass (2.0 W x 1.6 H x 0.18 D)
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.56, 0.17), mats.oliveDoor);
    body.position.set(0, 0.80, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.06, 0.18), mats.darkMetal);
    plinth.position.set(0, 0.03, 0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.04, 0.19), mats.darkMetal);
    topCap.position.set(0, 1.58, 0.004);
    bank.add(body, plinth, topCap);

    // Lower service locker seam below the mail compartments
    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 0.014), mats.darkMetal);
    lowerPanel.position.set(0, 0.39, 0.086);
    bank.add(lowerPanel);

    // 12 individual named small mailbox door boxes (0.16 x 0.20) in 2 rows x 6 columns
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x4d544c,
      roughness: 0.58,
      metalness: 0.44,
    });
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 6; col++) {
        const dIdx = startDoorIndex + r * 6 + col;
        const doorGrp = new THREE.Group();
        tagSelectable(doorGrp, `mailbox_door_${String(dIdx).padStart(2, '0')}`);
        const dx = -0.78 + col * 0.312;
        const dy = 1.32 - r * 0.31;
        doorGrp.position.set(dx, dy, 0.088);

        // Recessed trim surround
        const surround = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.012), mats.darkMetal);
        // 0.16 x 0.20 door box
        const doorBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.018), doorMat);
        doorBox.position.z = 0.008;
        // Mail slot slit
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.012, 0.006), mats.baseboardMat);
        slot.position.set(0, 0.055, 0.018);
        // Tiny brass knob
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mats.brassMetal);
        knob.position.set(0.052, -0.01, 0.024);

        doorGrp.add(surround, doorBox, slot, knob);
        bank.add(doorGrp);
      }
    }
    addContactShadow(bank, mats, 2.15, 0.34, 0.45);
    return bank;
  };

  const mailboxNorth = buildMailboxBank('mailbox_bank_01', 1);
  mailboxNorth.position.set(-2.75, 0, -w / 2 + 0.095);
  furniture.add(mailboxNorth);

  const mailboxSouth = buildMailboxBank('mailbox_bank_02', 13);
  mailboxSouth.position.set(-2.75, 0, w / 2 - 0.095);
  mailboxSouth.rotation.y = Math.PI;
  furniture.add(mailboxSouth);

  // 2) Bulletin boards on both sides: softwood panel 1.8 x 1.2 on wall + pinned blurred notice papers
  const noticeMatPale = new THREE.MeshStandardMaterial({ color: 0xc2b99f, roughness: 0.94, metalness: 0.0 });
  const noticeMatMuted = new THREE.MeshStandardMaterial({ color: 0x9ea398, roughness: 0.94, metalness: 0.0 });
  const noticeInkBarMat = new THREE.MeshStandardMaterial({ color: 0x4b4e4a, roughness: 0.95, metalness: 0.0 });

  let noticeCounter = 0;
  const buildBulletinBoard = (boardName: string, posX: number, posZ: number, rotY: number, seed: number) => {
    const board = new THREE.Group();
    tagSelectable(board, boardName);
    board.position.set(posX, 1.50, posZ);
    board.rotation.y = rotY;

    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.80, 1.20, 0.032), mats.corkBoardMat);
    panel.receiveShadow = true;
    // Softwood perimeter frame
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.045, 0.048), mats.woodWorn);
    fTop.position.y = 0.60;
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.045, 0.048), mats.woodWorn);
    fBot.position.y = -0.60;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.24, 0.048), mats.woodWorn);
    fL.position.x = -0.90;
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.24, 0.048), mats.woodWorn);
    fR.position.x = 0.90;
    board.add(panel, fTop, fBot, fL, fR);
    furniture.add(board);

    // 8 separate named notice_paper_* meshes clipped/pinned on board (world-placed in Props for clean hierarchy)
    const rng = makeRng(seed);
    const dirZ = rotY === 0 ? 1 : -1;
    for (let i = 0; i < 8; i++) {
      noticeCounter += 1;
      const paperGrp = new THREE.Group();
      tagSelectable(paperGrp, `notice_paper_${String(noticeCounter).padStart(2, '0')}`);
      const col = i % 4;
      const row = Math.floor(i / 4);
      const localX = -0.62 + col * 0.41 + (rng() - 0.5) * 0.08;
      const localY = 0.24 - row * 0.44 + (rng() - 0.5) * 0.08;
      const pw = 0.17 + rng() * 0.08;
      const ph = 0.22 + rng() * 0.08;

      paperGrp.position.set(posX + localX * dirZ, 1.50 + localY, posZ + dirZ * 0.022);
      paperGrp.rotation.y = rotY;
      paperGrp.rotation.z = (rng() - 0.5) * 0.14;

      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(pw, ph, 0.005),
        i % 3 === 0 ? noticeMatMuted : noticeMatPale,
      );
      // Faint blurred non-readable ink block bands
      const ink1 = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.68, 0.014, 0.002), noticeInkBarMat);
      ink1.position.set(0, ph * 0.22, 0.003);
      const ink2 = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.52, 0.01, 0.002), noticeInkBarMat);
      ink2.position.set(-pw * 0.06, ph * 0.05, 0.003);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), mats.brassMetal);
      pin.position.set(0, ph * 0.42, 0.008);

      paperGrp.add(sheet, ink1, ink2, pin);
      props.add(paperGrp);
    }
  };

  buildBulletinBoard('bulletin_board_01', 1.55, -w / 2 + 0.028, 0, 72311);
  buildBulletinBoard('bulletin_board_02', 1.55, w / 2 - 0.028, Math.PI, 72312);

  // 3) Long bench: wood 1.6 x 0.35 x 0.45 along south wall
  const longBench = new THREE.Group();
  tagSelectable(longBench, 'long_bench_01', [0.80, 0.18]);
  longBench.position.set(1.55, 0, w / 2 - 0.22);
  // Slatted wooden seat (3 longitudinal planks totaling 1.6 x 0.35)
  for (const sz of [-0.115, 0, 0.115]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.036, 0.105), mats.woodWorn);
    slat.position.set(0, 0.432, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    longBench.add(slat);
  }
  const benchApron = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.07, 0.24), mats.woodWorn);
  benchApron.position.set(0, 0.38, 0);
  const stretcher = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.04), mats.woodWorn);
  stretcher.position.set(0, 0.14, 0);
  for (const lx of [-0.70, 0.70]) {
    for (const lz of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), mats.woodWorn);
      leg.position.set(lx, 0.21, lz);
      leg.castShadow = true;
      longBench.add(leg);
    }
  }
  longBench.add(benchApron, stretcher);
  addContactShadow(longBench, mats, 1.76, 0.48, 0.48);
  furniture.add(longBench);

  // 4) Umbrella bucket: cylinder r=0.18, h=0.45 by entry door
  const umbBucket = new THREE.Group();
  tagSelectable(umbBucket, 'umbrella_bucket_01', [0.18, 0.18]);
  umbBucket.position.set(-len / 2 + 0.56, 0, w / 2 - 0.28);
  const ubWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.155, 0.45, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x4b5152, roughness: 0.56, metalness: 0.62, side: THREE.DoubleSide }),
  );
  ubWall.position.y = 0.225;
  ubWall.castShadow = true;
  const ubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 14), mats.darkMetal);
  ubBase.position.y = 0.01;
  const ubRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.01, 6, 16), mats.rustedMetal);
  ubRim.rotation.x = Math.PI / 2;
  ubRim.position.y = 0.448;
  umbBucket.add(ubWall, ubBase, ubRim);
  addContactShadow(umbBucket, mats, 0.46, 0.46, 0.45);
  furniture.add(umbBucket);

  // --- Props ---
  // 1) Folded umbrella: thin cylinder leaning in bucket
  const umbrella = new THREE.Group();
  tagSelectable(umbrella, 'folded_umbrella_01');
  umbrella.position.set(-len / 2 + 0.54, 0.03, w / 2 - 0.28);
  umbrella.rotation.set(-0.16, 0.4, 0.19);
  const umbClothMat = new THREE.MeshStandardMaterial({ color: 0x2b3230, roughness: 0.88, metalness: 0.02 });
  const umbSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.034, 0.56, 8), umbClothMat);
  umbSleeve.position.y = 0.34;
  const umbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.78, 8), mats.darkMetal);
  umbShaft.position.y = 0.40;
  const umbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 6, 10, Math.PI), mats.woodWorn);
  umbHandle.position.set(0.042, 0.79, 0);
  const umbTip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.06, 6), mats.brassMetal);
  umbTip.rotation.x = Math.PI;
  umbTip.position.y = 0.03;
  umbrella.add(umbSleeve, umbShaft, umbHandle, umbTip);
  props.add(umbrella);

  // 2) Envelope stack: thin box 0.2 x 0.05 x 0.12 on bench
  const envStack = new THREE.Group();
  tagSelectable(envStack, 'envelope_stack_01');
  envStack.position.set(1.94, 0.45, w / 2 - 0.22);
  envStack.rotation.y = -0.18;
  for (let i = 0; i < 4; i++) {
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.011, 0.12), i % 2 === 0 ? mats.paper : noticeMatPale);
    env.position.set((i % 2 === 0 ? 1 : -1) * 0.004, 0.006 + i * 0.012, (i - 1.5) * 0.003);
    env.rotation.y = (i - 1.5) * 0.04;
    envStack.add(env);
  }
  const twine = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.052, 0.124), mats.leatherOld);
  twine.position.y = 0.026;
  envStack.add(twine);
  props.add(envStack);

  // 3) Dropped letters: flat paper planes scattered on floor
  const letterCoords: [number, number, number][] = [
    [-3.65, -0.32, 0.42],
    [-3.18, 0.24, -0.85],
    [-2.55, -0.12, 1.15],
    [-2.05, 0.42, 0.28],
    [-1.42, -0.45, -0.52],
    [-0.45, 0.18, 0.94],
    [0.62, -0.28, -1.2],
    [1.38, -0.42, 0.61],
    [2.45, 0.15, -0.35],
    [3.82, -0.18, 1.38],
  ];
  letterCoords.forEach(([lx, lz, lRot], idx) => {
    const letter = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.004, 0.115),
      idx % 2 === 0 ? mats.paper : noticeMatPale,
    );
    tagSelectable(letter, `dropped_letter_${String(idx + 1).padStart(2, '0')}`);
    letter.position.set(lx, 0.006, lz);
    letter.rotation.y = lRot;
    letter.receiveShadow = true;
    props.add(letter);
  });

  // --- Fixtures ---
  // 1) Entry steel door on west wall from Z05 lamp gallery
  const westDoor = createDoorAssembly(mats, {
    style: 'steel',
    width: 0.95,
    height: 2.1,
    hasBlankPlaque: false,
  });
  tagSelectable(westDoor, 'steel_door_01');
  westDoor.position.set(-len / 2 + 0.03, 0, 0);
  westDoor.rotation.y = Math.PI / 2;
  fixtures.add(westDoor);

  // 2) T8 tube row along ceiling (one cool tube at corridor mid; far east end dim)
  const t8Xs = [-4.2, -1.0, 2.2, 4.8];
  let dimTubeMat: THREE.MeshStandardMaterial | null = null;
  t8Xs.forEach((tx, idx) => {
    const isMidLit = idx === 1;
    const isWeak = idx === 2;
    const t8 = createT8Fixture(mats, isMidLit || isWeak, 0xcde2ec);
    tagSelectable(t8.group, `t8_fixture_${String(idx + 1).padStart(2, '0')}`);
    t8.group.position.set(tx, h - 0.06, 0);
    if (isWeak && t8.tubeMat) {
      t8.tubeMat.emissiveIntensity = 0.25;
      dimTubeMat = t8.tubeMat;
    }
    fixtures.add(t8.group);
  });

  // 3) Wall conduits along north and south upper walls
  for (const [cName, cz] of [
    ['wall_conduit_01', -w / 2 + 0.025],
    ['wall_conduit_02', w / 2 - 0.025],
  ] as const) {
    const cond = new THREE.Group();
    tagSelectable(cond, cName);
    const run = new THREE.Mesh(new THREE.BoxGeometry(len - 0.2, 0.04, 0.035), mats.darkMetal);
    run.position.set(0, 2.38, cz);
    cond.add(run);
    for (const jx of [-4.2, -1.0, 2.2, 4.8]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.055), mats.rustedMetal);
      box.position.set(jx, 2.38, cz);
      cond.add(box);
    }
    fixtures.add(cond);
  }

  // R14 wall details: blank placard on the blank north-east wall stretch and a
  // hook rail on the matching south-east stretch; mailbox banks, bulletin
  // boards, bench and the west entry door are kept clear.
  const z31Placard = createWallPlacard(mats, 7311, 0.4, 0.28);
  z31Placard.name = 'z31_wall_placard_01';
  z31Placard.position.set(4.0, 1.50, -w / 2 + 0.02);
  fixtures.add(z31Placard);

  const z31Rail = createHookRail(mats, 1.0);
  z31Rail.name = 'z31_hook_rail_01';
  z31Rail.position.set(4.2, 1.60, w / 2 - 0.02);
  z31Rail.rotation.y = Math.PI;
  fixtures.add(z31Rail);

  // R15 fixed-scale fill: a north-wall shelf on the blank east stretch and a
  // south-wall junction box beside the hook rail. Mailbox banks, bulletin boards,
  // bench, umbrella bucket and the west entry door are kept clear.
  const z31Shelf = createWallShelf(mats, 7311, 1.0);
  z31Shelf.name = 'z31_wall_shelf_01';
  z31Shelf.position.set(5.0, 1.95, -w / 2 + 0.03);
  fixtures.add(z31Shelf);

  const z31Junction = createJunctionBox(mats, 7312);
  z31Junction.name = 'z31_junction_box_01';
  z31Junction.rotation.y = Math.PI;
  z31Junction.position.set(5.2, 1.7, w / 2 - 0.05);
  fixtures.add(z31Junction);

  // Thin low floor fog & dust
  addLowFloorFogLayer(roomShell, mats, len, w, 10, 7231, 0.09);
  const dust = createFloatingDust(
    mats,
    { minX: -len / 2 + 0.3, maxX: len / 2 - 0.3, minY: 0.25, maxY: 2.3, minZ: -w / 2 + 0.2, maxZ: w / 2 - 0.2 },
    75,
    72313,
  );
  props.add(dust);

  // --- Lights ---
  const midLight = new THREE.PointLight(0xd0e4ee, 4.4, 9.5, 1.55);
  midLight.name = 'mid_tube_light_01';
  midLight.position.set(-1.0, 2.38, 0);
  midLight.castShadow = true;
  midLight.shadow.bias = -0.0015;

  const farDimLight = new THREE.PointLight(0x8fa3ad, 0.95, 5.5, 1.85);
  farDimLight.name = 'far_dim_fill_01';
  farDimLight.position.set(2.4, 2.35, 0);

  const hemi = new THREE.HemisphereLight(0x3a4448, 0x131615, 0.34);
  hemi.name = 'ambient_hemi_01';
  lights.add(midLight, farDimLight, hemi);

  return {
    group,
    backgroundColor: 0x090b0b,
    fogColor: 0x0d1010,
    baseFogDensity: 0.052,
    ambientColor: 0x16191a,
    ambientIntensity: 0.26,
    pickables: [],
    animate: (elapsed, _delta, loopLevel) => {
      midLight.intensity = 2.45 * (1 - (loopLevel - 1) * 0.06);
      const flutter = Math.sin(elapsed * 9.5) * Math.sin(elapsed * 4.1) > 0.65 ? 0.32 : 0.56;
      farDimLight.intensity = flutter;
      if (dimTubeMat) {
        dimTubeMat.emissiveIntensity = flutter * 0.42;
      }
      dust.position.y = Math.sin(elapsed * 0.3) * 0.03;
    },
  };
}

/**
 * Z32 - SHARED BATHROOM (B1)
 * 7201map vdb 0.1: 6.0 m x 3.5 m x 2.7 m, south steel door, white ceramic tile lower 1.6 m
 * (dark grout, yellowed edges & mold patches) + concrete upper; 3 east shower stalls (0.9x0.9 m)
 * with chrome shower heads & curtains (one drawn aside); 3 west pedestal washbasins + foggy
 * 1.8 x 0.6 m long mirror; north drain channel; mop & tapered bucket in corner.
 */
export function buildZ32(mats: LabMaterialLibrary): BuiltZoneResult {
  const { group, roomShell, furniture, props, fixtures, lights } = createStandardHierarchy('Z32_SharedBathroom');
  const w = 6.0;
  const d = 3.6;
  const h = 2.7;

  // --- RoomShell ---
  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.bathroomTileWall,
    southMat: mats.bathroomTileWall,
    eastMat: mats.bathroomTileWall,
    westMat: mats.bathroomTileWall,
    floorMat: mats.terrazzoFloor,
    ceilingMat: mats.concrete,
  });
  shell.name = 'interior_shell';
  roomShell.add(shell);

  // Damp mold & water-stain wall decals near shower corners and north drain
  const moldDecalMat = new THREE.MeshStandardMaterial({
    color: 0x353b2e,
    transparent: true,
    opacity: 0.44,
    roughness: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const moldSpecs: [number, number, number, number, number, number][] = [
    [2.98, 0.55, -1.25, -Math.PI / 2, 0.65, 0.85],
    [2.98, 0.42, 0.22, -Math.PI / 2, 0.52, 0.72],
    [1.1, 0.32, -1.73, 0, 0.88, 0.56],
    [-2.98, 0.48, -0.55, Math.PI / 2, 0.58, 0.64],
  ];
  moldSpecs.forEach(([mx, my, mz, ry, mw, mh], idx) => {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), moldDecalMat);
    patch.name = `mold_decal_${String(idx + 1).padStart(2, '0')}`;
    patch.position.set(mx, my, mz);
    patch.rotation.y = ry;
    roomShell.add(patch);
  });

  // --- Fixtures ---
  // 1) South steel door (connects to Z02 B1 Dormitory Corridor)
  const southDoor = createDoorAssembly(mats, {
    style: 'steel',
    width: 0.95,
    height: 2.1,
    hasBlankPlaque: false,
  });
  tagSelectable(southDoor, 'steel_door_01');
  southDoor.position.set(-0.40, 0, d / 2 - 0.03);
  southDoor.rotation.y = Math.PI;
  fixtures.add(southDoor);

  // 2) Three half-height tiled shower partitions on east side (0.9 m each, creating three 0.9 x 0.9 m stalls)
  // Stalls occupy x = [2.10, 3.00], z = [-1.35..-0.45], [-0.45..+0.45], [+0.45..+1.35]
  const partitionZs = [-0.45, 0.45, 1.35];
  const partitionTileMat = mats.bathroomTileWall;
  const remapTileUv = (geom: THREE.BufferGeometry, uScale: number, vScale: number) => {
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    }
    uv.needsUpdate = true;
    return geom;
  };
  partitionZs.forEach((pz, idx) => {
    const part = new THREE.Group();
    tagSelectable(part, `shower_partition_${String(idx + 1).padStart(2, '0')}`, [0.46, 0.06]);
    part.position.set(w / 2 - 0.45, 0, pz);

    const wallPanel = new THREE.Mesh(
      remapTileUv(new THREE.BoxGeometry(0.90, 1.48, 0.075), 0.30, 0.53),
      partitionTileMat,
    );
    wallPanel.position.y = 0.74;
    wallPanel.castShadow = true;
    wallPanel.receiveShadow = true;
    // Chrome top edge cap & front stanchion trim
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.028, 0.088), mats.stainlessCartMat);
    topCap.position.y = 1.49;
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.50, 0.088), mats.stainlessCartMat);
    frontPost.position.set(-0.445, 0.75, 0);
    part.add(wallPanel, topCap, frontPost);
    fixtures.add(part);
  });

  // Low tiled shower curb along stall front edge (x = 2.08, z = -1.35..+1.35)
  const showerCurb = new THREE.Mesh(
    remapTileUv(new THREE.BoxGeometry(0.09, 0.07, 2.74), 0.55, 0.06),
    partitionTileMat,
  );
  showerCurb.name = 'shower_curb_01';
  showerCurb.position.set(w / 2 - 0.92, 0.035, 0);
  showerCurb.receiveShadow = true;
  fixtures.add(showerCurb);

  // Continuous chrome shower curtain rod across the 3 stalls
  const curtainRod = new THREE.Group();
  tagSelectable(curtainRod, 'shower_curtain_rod_01');
  const rodBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.76, 10), mats.stainlessCartMat);
  rodBar.rotation.x = Math.PI / 2;
  rodBar.position.set(w / 2 - 0.88, 2.08, 0);
  for (const rz of [-1.36, 1.36]) {
    const rodSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.90, 8), mats.stainlessCartMat);
    rodSupport.rotation.z = Math.PI / 2;
    rodSupport.position.set(w / 2 - 0.45, 2.08, rz);
    curtainRod.add(rodSupport);
  }
  curtainRod.add(rodBar);
  furniture.add(curtainRod);

  // 3) Shower heads (3) + Shower curtains (3, middle stall #2 drawn aside!)
  const stallCentersZ = [-0.90, 0.0, 0.90];
  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: 0x9fa399,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
    sheen: 0.35,
    sheenRoughness: 0.9,
  });

  stallCentersZ.forEach((sz, idx) => {
    // Shower head assembly on east wall
    const headGrp = new THREE.Group();
    tagSelectable(headGrp, `shower_head_${String(idx + 1).padStart(2, '0')}`);
    headGrp.position.set(w / 2 - 0.02, 2.02, sz);

    const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 10), mats.stainlessCartMat);
    escutcheon.rotation.z = Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), mats.stainlessCartMat);
    arm.rotation.z = Math.PI / 2 + 0.32;
    arm.position.set(-0.10, -0.03, 0);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.044, 0.055, 10), mats.stainlessCartMat);
    nozzle.rotation.z = 0.45;
    nozzle.position.set(-0.20, -0.075, 0);
    // Wall mixing valve + twin knobs below at y = 1.15 (relative -0.87)
    const valveBody = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.16), mats.stainlessCartMat);
    valveBody.position.set(-0.025, -0.87, 0);
    for (const vz of [-0.06, 0.06]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 8), mats.stainlessCartMat);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(-0.055, -0.87, vz);
      headGrp.add(knob);
    }
    headGrp.add(escutcheon, arm, nozzle, valveBody);
    fixtures.add(headGrp);

    // Shower curtain: thin pleated cloth from rod (2.08) to floor (0.08); middle stall (idx===1) drawn aside!
    const curtainGrp = new THREE.Group();
    tagSelectable(curtainGrp, `shower_curtain_${String(idx + 1).padStart(2, '0')}`);
    const isDrawnAside = idx === 1;
    const pleatCount = isDrawnAside ? 4 : 6;
    const spanZ = isDrawnAside ? 0.22 : 0.82;
    const startZ = isDrawnAside ? sz + 0.20 : sz - spanZ / 2;
    const stripW = spanZ / pleatCount;

    for (let p = 0; p < pleatCount; p++) {
      const cz = startZ + (p + 0.5) * stripW;
      const cxOffset = (p % 2 === 0 ? 1 : -1) * (isDrawnAside ? 0.022 : 0.014);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(stripW * 1.18, 1.98), curtainMat);
      strip.rotation.y = Math.PI / 2 + (p % 2 === 0 ? 0.14 : -0.14);
      strip.position.set(w / 2 - 0.88 + cxOffset, 1.07, cz);
      strip.castShadow = true;
      strip.receiveShadow = true;
      // Curtain ring on rod
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 5, 8), mats.stainlessCartMat);
      ring.position.set(w / 2 - 0.88, 2.08, cz);
      curtainGrp.add(strip, ring);
    }
    fixtures.add(curtainGrp);
  });

  // 4) Washbasin row: three ceramic bowls on west wall, each 0.5 x 0.45, pedestal base 0.75 m high, tap cylinder above
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2c3ba,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
  const basinZs = [-0.82, 0.0, 0.82];
  basinZs.forEach((bz, idx) => {
    const basin = new THREE.Group();
    tagSelectable(basin, `washbasin_${String(idx + 1).padStart(2, '0')}`, [0.25, 0.26]);
    basin.position.set(-w / 2 + 0.25, 0, bz);
    basin.rotation.y = Math.PI / 2;

    // Pedestal base 0.75 m high (tapered column + flared foot)
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.06, 12), ceramicMat);
    foot.position.y = 0.03;
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.69, 12), ceramicMat);
    pedestal.position.y = 0.405;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;

    // Sculpted ceramic bowl 0.50 W x 0.45 D (y = 0.75..0.90) with hollow recess + drain plug
    const bowlBottom = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.045, 0.45), ceramicMat);
    bowlBottom.position.set(0, 0.772, 0);
    bowlBottom.castShadow = true;
    const rimFront = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.055), ceramicMat);
    rimFront.position.set(0, 0.845, 0.197);
    const rimBack = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.095), ceramicMat);
    rimBack.position.set(0, 0.85, -0.177);
    const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.36), ceramicMat);
    rimLeft.position.set(-0.222, 0.845, 0);
    const rimRight = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.36), ceramicMat);
    rimRight.position.set(0.222, 0.845, 0);
    const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10), mats.darkMetal);
    drain.position.set(0, 0.798, 0.02);

    // Chrome tap cylinder + spout + twin tap handles above rear rim
    const tapStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.11, 10), mats.stainlessCartMat);
    tapStem.position.set(0, 0.96, -0.17);
    const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.13, 8), mats.stainlessCartMat);
    tapSpout.rotation.x = Math.PI / 2 + 0.18;
    tapSpout.position.set(0, 0.99, -0.11);
    for (const tx of [-0.07, 0.07]) {
      const hKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.036, 8), mats.stainlessCartMat);
      hKnob.position.set(tx, 0.928, -0.17);
      basin.add(hKnob);
    }

    basin.add(foot, pedestal, bowlBottom, rimFront, rimBack, rimLeft, rimRight, drain, tapStem, tapSpout);
    addContactShadow(basin, mats, 0.56, 0.52, 0.46);
    fixtures.add(basin);
  });

  // 5) Long mirror: glass panel 1.8 x 0.6 m above basins on west wall, dull and foggy
  const longMirror = new THREE.Group();
  tagSelectable(longMirror, 'long_mirror_01');
  longMirror.position.set(-w / 2 + 0.03, 1.50, 0);
  longMirror.rotation.y = Math.PI / 2;
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.66, 0.032), mats.darkMetal);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.80, 0.60),
    new THREE.MeshPhysicalMaterial({
      color: 0x7c8687,
      roughness: 0.42,
      metalness: 0.68,
      clearcoat: 0.28,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.85,
    }),
  );
  mirrorGlass.position.z = 0.018;
  // Subtle fogged condensation haze over mirror surface
  const fogOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 0.58),
    new THREE.MeshBasicMaterial({
      map: mats.mistPuffTex,
      color: 0x9aa4a0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  fogOverlay.position.z = 0.022;
  longMirror.add(mirrorFrame, mirrorGlass, fogOverlay);
  fixtures.add(longMirror);

  // 6) Drain channel: recessed narrow box along north wall base
  const drainChannel = new THREE.Group();
  tagSelectable(drainChannel, 'drain_channel_01');
  drainChannel.position.set(0.25, 0.008, -d / 2 + 0.16);
  const troughLen = 4.6;
  const troughVoid = new THREE.Mesh(
    new THREE.BoxGeometry(troughLen, 0.014, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x101314, roughness: 0.9, metalness: 0.2 }),
  );
  const troughRimN = new THREE.Mesh(new THREE.BoxGeometry(troughLen + 0.04, 0.018, 0.018), mats.rustedMetal);
  troughRimN.position.set(0, 0.004, -0.088);
  const troughRimS = new THREE.Mesh(new THREE.BoxGeometry(troughLen + 0.04, 0.018, 0.018), mats.rustedMetal);
  troughRimS.position.set(0, 0.004, 0.088);
  drainChannel.add(troughVoid, troughRimN, troughRimS);
  // Slotted grate bars
  for (let gx = -troughLen / 2 + 0.1; gx < troughLen / 2 - 0.06; gx += 0.12) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.156), mats.darkMetal);
    bar.position.set(gx, 0.005, 0);
    drainChannel.add(bar);
  }
  fixtures.add(drainChannel);

  // 7) Overhead T8 fixtures + exposed galvanized shower water supply pipe
  const t8a = createT8Fixture(mats, true, 0xcce3ea);
  tagSelectable(t8a.group, 't8_fixture_01');
  t8a.group.position.set(-0.45, h - 0.06, -0.15);
  const t8b = createT8Fixture(mats, false, 0xcce3ea);
  tagSelectable(t8b.group, 't8_fixture_02');
  t8b.group.position.set(1.55, h - 0.06, 0.15);
  fixtures.add(t8a.group, t8b.group);

  const waterPipe = new THREE.Group();
  tagSelectable(waterPipe, 'water_pipe_01');
  const mainRun = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 3.1, 8), mats.rustedMetal);
  mainRun.rotation.x = Math.PI / 2;
  mainRun.position.set(w / 2 - 0.07, 2.38, 0);
  waterPipe.add(mainRun);
  for (const sz of stallCentersZ) {
    const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 8), mats.rustedMetal);
    drop.position.set(w / 2 - 0.06, 1.76, sz);
    waterPipe.add(drop);
  }
  fixtures.add(waterPipe);

  // --- Props ---
  // 1) Mop: wooden handle cylinder 1.3 m + cloth head 0.25, leaning in NW corner
  const mop = new THREE.Group();
  tagSelectable(mop, 'mop_01');
  mop.position.set(-w / 2 + 0.42, 0, -d / 2 + 0.34);
  mop.rotation.set(-0.20, 0.35, 0.18);
  const mopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.30, 8), mats.woodWorn);
  mopHandle.position.y = 0.72;
  mopHandle.castShadow = true;
  const mopClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.055, 8), mats.rustedMetal);
  mopClamp.position.y = 0.14;
  const mopHeadMat = new THREE.MeshStandardMaterial({ color: 0x7e7d71, roughness: 0.96, metalness: 0.0 });
  const mopCore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.115, 0.16, 10), mopHeadMat);
  mopCore.position.y = 0.08;
  // Layered mop cloth strands fanning across floor (0.25 m width)
  const mopFan = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.045, 0.17), mopHeadMat);
  mopFan.position.y = 0.024;
  mop.add(mopHandle, mopClamp, mopCore, mopFan);
  props.add(mop);

  // 2) Bucket: tapered cylinder rTop=0.17, rBot=0.13, h=0.30, wire handle & murky water inside
  const bucket = new THREE.Group();
  tagSelectable(bucket, 'bucket_01', [0.18, 0.18]);
  bucket.position.set(-w / 2 + 0.92, 0, -d / 2 + 0.42);
  const bucketMetalMat = new THREE.MeshStandardMaterial({
    color: 0x62696a,
    roughness: 0.52,
    metalness: 0.66,
    side: THREE.DoubleSide,
  });
  const bShell = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.30, 14, 1, true), bucketMetalMat);
  bShell.position.y = 0.15;
  bShell.castShadow = true;
  const bBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.016, 14), mats.darkMetal);
  bBottom.position.y = 0.008;
  const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.009, 6, 16), mats.stainlessCartMat);
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 0.298;
  const bWater = new THREE.Mesh(new THREE.CircleGeometry(0.152, 14), mats.puddleWater);
  bWater.rotation.x = -Math.PI / 2;
  bWater.position.y = 0.18;
  const bWire = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.005, 5, 14, Math.PI), mats.stainlessCartMat);
  bWire.rotation.x = 1.05;
  bWire.position.set(0, 0.285, 0);
  bucket.add(bShell, bBottom, bRim, bWater, bWire);
  addContactShadow(bucket, mats, 0.44, 0.44, 0.48);
  props.add(bucket);

  // R14: grounded waste bin in the free SW corner; the native drain channel,
  // mop, bucket and basins keep their existing positions and fixtures.
  const z32Bin = createWasteBin(mats, 7321);
  z32Bin.name = 'z32_waste_bin_01';
  z32Bin.position.set(-w / 2 + 0.38, 0, d / 2 - 0.38);
  props.add(z32Bin);

  // R15 fixed-scale fill: a floor drain grille off the shower curb and a small
  // north-wall corner shelf. The three partitions, heads, curtains, basins,
  // mirror, drain channel, mop, bucket and the R14 waste bin are preserved;
  // no experimental furniture is added.
  const z32Drain = createFloorDrainGrille(mats, 0.3);
  z32Drain.name = 'z32_floor_drain_grille_01';
  z32Drain.position.set(1.8, 0, -1.3);
  props.add(z32Drain);

  const z32Shelf = createWallShelf(mats, 7322, 0.7);
  z32Shelf.name = 'z32_wall_shelf_01';
  z32Shelf.position.set(-2.0, 1.9, -d / 2 + 0.03);
  fixtures.add(z32Shelf);

  // 3) Subtle fitting props: soap bar on middle basin rim + subtle damp floor puddles near drain & open shower
  const soapBar = new THREE.Group();
  tagSelectable(soapBar, 'soap_bar_01');
  soapBar.position.set(-w / 2 + 0.14, 0.91, 0.14);
  soapBar.rotation.y = 0.32;
  const soapDish = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.08), ceramicMat);
  const soap = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.022, 0.052),
    new THREE.MeshStandardMaterial({ color: 0xafa994, roughness: 0.72, metalness: 0.0 }),
  );
  soap.position.y = 0.016;
  soapBar.add(soapDish, soap);
  props.add(soapBar);

  const wetPoolMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b484c,
    alphaMap: mats.contactShadowTex,
    transparent: true,
    opacity: 0.36,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  wetPoolMat.userData.surfaceType = 'water';

  for (const [pName, px, pz, rx, rz] of [
    ['wet_puddle_01', 1.45, 0.05, 0.72, 0.56],
    ['wet_puddle_02', 0.45, -1.22, 0.62, 0.42],
  ] as const) {
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), wetPoolMat);
    tagSelectable(puddle, pName);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(px, 0.008, pz);
    props.add(puddle);
  }

  // Low damp bathroom mist & dust
  addLowFloorFogLayer(roomShell, mats, w, d, 8, 7232, 0.1);
  const dust = createFloatingDust(
    mats,
    { minX: -w / 2 + 0.3, maxX: w / 2 - 0.3, minY: 0.25, maxY: 2.35, minZ: -d / 2 + 0.3, maxZ: d / 2 - 0.3 },
    60,
    72321,
  );
  props.add(dust);

  // 4) Discarded floor towel + toothbrush near the west basins
  const floorTowel = new THREE.Group();
  tagSelectable(floorTowel, 'floor_towel_01', [0.30, 0.22]);
  floorTowel.position.set(-1.55, 0.02, -0.85);
  floorTowel.rotation.y = 0.38;
  const towelFold = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.028, 0.26), mats.fabricPale);
  const towelFold2 = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.02, 0.20), mats.fabricPale);
  towelFold2.position.set(0.03, 0.022, 0.02);
  const towelEdge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.03), mats.fabricPale);
  towelEdge.position.set(0, 0.02, -0.12);
  floorTowel.add(towelFold, towelFold2, towelEdge);
  props.add(floorTowel);

  const toothbrush = new THREE.Group();
  tagSelectable(toothbrush, 'toothbrush_01');
  toothbrush.position.set(-1.18, 0.014, -0.55);
  toothbrush.rotation.y = -0.6;
  const brushHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.022), mats.amberPlastic);
  const brushHead = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.014, 0.026), mats.fabricPale);
  brushHead.position.set(0.095, 0.002, 0);
  toothbrush.add(brushHandle, brushHead);
  props.add(toothbrush);

  // 5) Rust streaks running down the stall-side and door-side walls
  const rustStreakMat = new THREE.MeshStandardMaterial({
    color: 0x6b4a32,
    transparent: true,
    opacity: 0.5,
    roughness: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const streakSpecs: [number, number, number, number, number, number][] = [
    [w / 2 - 0.012, 1.10, -1.30, -Math.PI / 2, 0.07, 1.5],
    [w / 2 - 0.012, 1.00, 0.85, -Math.PI / 2, 0.05, 1.3],
    [-0.40, 0.95, d / 2 - 0.012, Math.PI, 0.08, 1.2],
  ];
  streakSpecs.forEach(([sx, sy, sz, ry, sw, sh], idx) => {
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), rustStreakMat);
    streak.name = `rust_streak_${String(idx + 1).padStart(2, '0')}`;
    streak.position.set(sx, sy, sz);
    streak.rotation.y = ry;
    roomShell.add(streak);
  });

  // 6) Shower exhaust vent grille on the upper north wall
  const ventGrille = new THREE.Group();
  ventGrille.name = 'shower_vent_grille_01';
  ventGrille.position.set(1.6, 2.28, -d / 2 + 0.025);
  const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.028), mats.darkMetal);
  ventGrille.add(ventFrame);
  for (let s = 0; s < 5; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.018, 0.012), mats.ventGrilleMat);
    slat.position.set(0, 0.08 - s * 0.04, 0.018);
    ventGrille.add(slat);
  }
  fixtures.add(ventGrille);

  // 7) Frosted glass upper panel on the south steel door
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb9c6c4,
    roughness: 0.62,
    metalness: 0.0,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.58, 0.014), doorGlassMat);
  doorGlass.name = 'door_frosted_panel_01';
  doorGlass.position.set(0, 1.45, 0.02);
  southDoor.add(doorGlass);

  // 8) Second dim fluorescent tube over the stalls, flickering in animate
  const stallTubeMat = new THREE.MeshStandardMaterial({
    color: 0x9fb8bd,
    emissive: 0x9fb8bd,
    emissiveIntensity: 0.4,
    roughness: 0.35,
  });
  const stallTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.10, 10), stallTubeMat);
  stallTube.name = 'stall_flicker_tube_01';
  stallTube.rotation.z = Math.PI / 2;
  stallTube.position.set(2.0, 2.52, 0.0);
  fixtures.add(stallTube);

  // --- Lights ---
  const bathLight = new THREE.PointLight(0xd0e4ea, 4.1, 8.2, 1.6);
  bathLight.name = 'bath_tube_light_01';
  bathLight.position.set(-0.45, 2.38, -0.15);
  bathLight.castShadow = true;
  bathLight.shadow.bias = -0.0015;

  const stallFill = new THREE.PointLight(0x889ea6, 1.35, 5.2, 1.8);
  stallFill.name = 'stall_dim_fill_01';
  stallFill.position.set(1.55, 2.28, 0.0);

  const hemi = new THREE.HemisphereLight(0x3b474a, 0x141716, 0.36);
  hemi.name = 'ambient_hemi_01';
  lights.add(bathLight, stallFill, hemi);

  return {
    group,
    backgroundColor: 0x090b0c,
    fogColor: 0x0d1011,
    baseFogDensity: 0.05,
    ambientColor: 0x161a1b,
    ambientIntensity: 0.28,
    pickables: [],
    animate: (elapsed, _delta, loopLevel) => {
      bathLight.intensity = (2.35 + Math.sin(elapsed * 11.0) * 0.04) * (1 - (loopLevel - 1) * 0.06);
      const tubeFlicker = Math.sin(elapsed * 9.5) * Math.sin(elapsed * 4.1) > 0.6 ? 0.12 : 0.42;
      stallTubeMat.emissiveIntensity = tubeFlicker;
      dust.position.y = Math.sin(elapsed * 0.32) * 0.03;
    },
  };
}
