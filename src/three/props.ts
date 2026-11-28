import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Places a grounded soft radial contact shadow directly at y = 0.008 to prevent floating */
export function addContactShadow(
  parent: THREE.Object3D,
  mats: LabMaterialLibrary,
  w: number,
  d: number,
  opacity = 0.48,
) {
  const mat = new THREE.MeshBasicMaterial({
    map: mats.contactShadowTex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  parent.add(mesh);
  return mesh;
}

/** Standard 0.95 x 2.1m door assembly with wood/metal trim, handle, bottom 2cm light slit, blank plaque */
export function createDoorAssembly(
  mats: LabMaterialLibrary,
  options: {
    style: 'olive' | 'steel' | 'blast' | 'airlock' | 'sliding' | 'wooden' | 'welded' | 'doubleChoice';
    ajarAngle?: number;
    slitColor?: number;
    hasBlankPlaque?: boolean;
    width?: number;
    height?: number;
  },
): THREE.Group {
  const group = new THREE.Group();
  const w = options.width ?? 0.95;
  const h = options.height ?? 2.1;
  const frameThick = 0.07;

  // Frame posts & header
  const frameMat = options.style === 'olive' || options.style === 'wooden' ? mats.woodWorn : mats.darkMetal;
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(frameThick, h, 0.14), frameMat);
  leftPost.position.set(-w / 2 - frameThick / 2, h / 2, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = w / 2 + frameThick / 2;
  const header = new THREE.Mesh(new THREE.BoxGeometry(w + frameThick * 2, frameThick, 0.16), frameMat);
  header.position.set(0, h + frameThick / 2, 0);
  group.add(leftPost, rightPost, header);

  // Leaf pivot at hinge
  const pivot = new THREE.Group();
  pivot.position.set(-w / 2, 0.02, 0); // 2cm bottom light gap!
  if (options.ajarAngle) pivot.rotation.y = options.ajarAngle;
  group.add(pivot);

  const leafMat =
    options.style === 'olive'
      ? mats.oliveDoor
      : options.style === 'wooden'
        ? mats.woodWorn
        : options.style === 'blast' || options.style === 'airlock' || options.style === 'welded'
          ? mats.steelBlast
          : options.style === 'sliding'
            ? mats.oldMirror
            : options.style === 'doubleChoice'
              ? mats.darkMetal
              : mats.darkMetal;

  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.02, 0.055), leafMat);
  leaf.position.set(w / 2, (h - 0.02) / 2, 0);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  pivot.add(leaf);

  // Bevel inset panels for refined low-poly silhouette
  const inset = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, h * 0.34, 0.07), frameMat);
  inset.position.set(w / 2, h * 0.68, 0);
  pivot.add(inset);

  // Brass or steel lever handle (removed if welded)
  if (options.style !== 'welded') {
    const handleMat = options.style === 'olive' ? mats.brassMetal : mats.rustedMetal;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), handleMat);
    plate.position.set(w - 0.11, 1.0, 0);
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), handleMat);
    lever.rotation.z = Math.PI / 2;
    lever.position.set(w - 0.16, 1.0, 0.06);
    pivot.add(plate, lever);
  }

  if (options.style === 'airlock') {
    // Circular porthole & hand wheel
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 18), mats.darkMetal);
    ring.position.set(w / 2, 1.48, 0.04);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), mats.glassBlock);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(w / 2, 1.48, 0.035);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 14), mats.redValve);
    wheel.position.set(w * 0.72, 1.02, 0.08);
    pivot.add(ring, glass, wheel);
  }

  if (options.style === 'blast') {
    // Circular dial + 6 indicator LEDs (3 lit green, 3 dark)
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 14), mats.darkMetal);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(w * 0.7, 1.22, 0.05);
    pivot.add(dial);
    for (let i = 0; i < 6; i++) {
      const lit = i < 3;
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.04, 0.03),
        new THREE.MeshStandardMaterial({
          color: lit ? 0x3a6b5f : 0x1a1c1e,
          emissive: lit ? 0x4ca88c : 0x000000,
          emissiveIntensity: lit ? 1.8 : 0,
        }),
      );
      led.position.set(w * 0.24 + i * 0.09, 1.56, 0.045);
      pivot.add(led);
    }
  }

  if (options.style === 'welded') {
    // Cross steel bars + weld beads + warning tape
    for (const rot of [0.42, -0.42]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 1.15, 0.06, 0.04), mats.rustedMetal);
      bar.position.set(w / 2, 1.05, 0.06);
      bar.rotation.z = rot;
      pivot.add(bar);
    }
    const tape = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.07, 0.02), mats.hazardYellow);
    tape.position.set(w / 2, 1.28, 0.075);
    tape.rotation.z = -0.06;
    pivot.add(tape);
  }

  if (options.style === 'doubleChoice') {
    // Left arrow symbol, right stop horizontal bar (zero text)
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.03), mats.brassMetal);
    stem.position.set(w * 0.28, 1.25, 0.04);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 4), mats.brassMetal);
    tip.position.set(w * 0.28, 1.48, 0.04);
    const stopBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.03), mats.brassMetal);
    stopBar.position.set(w * 0.72, 1.35, 0.04);
    pivot.add(stem, tip, stopBar);
  }

  if (options.hasBlankPlaque) {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.015), mats.fabricPale);
    plaque.position.set(w / 2, 1.65, 0.04);
    pivot.add(plaque);
  }

  if (options.slitColor !== undefined) {
    const slit = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.94, 0.024),
      new THREE.MeshBasicMaterial({ color: options.slitColor }),
    );
    slit.position.set(0, 0.012, 0.04);
    group.add(slit);
  }

  return group;
}

/** Composite steel-frame single bed (1.9 x 0.9m) + mattress + hanging sheet + pillow + strapped leather suitcase */
export function createSingleBed(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // 4 steel posts
  const postGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.92, 8);
  const positions: [number, number][] = [
    [-0.44, -0.94],
    [0.44, -0.94],
    [-0.44, 0.94],
    [0.44, 0.94],
  ];
  positions.forEach(([x, z], idx) => {
    const post = new THREE.Mesh(postGeo, mats.darkMetal);
    post.scale.y = idx < 2 ? 1.0 : 0.76;
    post.position.set(x, (0.92 * post.scale.y) / 2, z);
    post.castShadow = true;
    g.add(post);
  });
  // Headboard & footboard bars
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.04), mats.darkMetal);
  rail.position.set(0, 0.85, -0.94);
  const rail2 = rail.clone();
  rail2.position.y = 0.62;
  const footRail = rail.clone();
  footRail.position.set(0, 0.64, 0.94);
  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 1.9), mats.darkMetal);
  frameBase.position.set(0, 0.36, 0);
  frameBase.castShadow = true;
  g.add(rail, rail2, footRail, frameBase);

  // Mattress
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 1.84), mats.fabricPale);
  mattress.position.set(0, 0.47, 0);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  g.add(mattress);

  // Draped sheet corner hanging off east side
  const drape = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.68), mats.fabricPale);
  drape.position.set(0.44, 0.34, 0.22);
  drape.rotation.z = -0.14;
  g.add(drape);

  // Flattened pillow
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.32), mats.fabricPale);
  pillow.position.set(-0.04, 0.58, -0.68);
  pillow.rotation.y = 0.12;
  g.add(pillow);

  // Strapped old leather suitcase peeking from under bed
  const suitcase = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.19, 0.38), mats.leatherOld);
  body.position.y = 0.095;
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.205, 0.39), mats.brassMetal);
  strap1.position.set(-0.14, 0.095, 0);
  const strap2 = strap1.clone();
  strap2.position.x = 0.14;
  suitcase.add(body, strap1, strap2);
  suitcase.position.set(0.24, 0, 0.15);
  suitcase.rotation.y = 0.28;
  g.add(suitcase);

  addContactShadow(g, mats, 1.15, 2.15, 0.55);
  return g;
}

/** Nightstand with half-pulled damaged drawer + yellowed 2700K tungsten desk lamp */
export function createNightstandWithLamp(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.44), mats.woodWorn);
  cabinet.position.y = 0.27;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  g.add(cabinet);

  // Half-open crooked drawer
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.36), mats.woodWorn);
  drawer.position.set(0.03, 0.36, 0.16);
  drawer.rotation.y = 0.09;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.brassMetal);
  knob.position.set(0.04, 0.36, 0.36);
  g.add(drawer, knob);

  // Desk lamp (base, stem, cone shade, warm emissive bulb)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.025, 12), mats.brassMetal);
  base.position.set(-0.04, 0.555, -0.02);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 8), mats.brassMetal);
  stem.position.set(-0.04, 0.68, -0.02);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.145, 0.16, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xd9be7a,
      emissive: 0xffb84d,
      emissiveIntensity: 0.72,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  shade.position.set(-0.04, 0.82, -0.02);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe2a8 }),
  );
  bulb.position.set(-0.04, 0.79, -0.02);
  g.add(base, stem, shade, bulb);

  addContactShadow(g, mats, 0.65, 0.65, 0.5);
  return g;
}

/** 15-drawer steel archive cabinet (0.6 x 1.2 x 2.0m) with optional pulled drawer */
export function createArchiveCabinet(
  mats: LabMaterialLibrary,
  options?: { pulledDrawer?: number; tilted?: boolean },
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.0, 0.58), mats.darkMetal);
  body.position.y = 1.0;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Top bevel cap & blank plate
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 0.62), mats.rustedMetal);
  cap.position.y = 2.02;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.02), mats.fabricPale);
  plate.position.set(0, 1.88, 0.3);
  g.add(cap, plate);

  // 5 rows x 3 columns = 15 drawers
  const dw = 0.34;
  const dh = 0.31;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const pulled = options?.pulledDrawer === idx;
      const zOff = pulled ? 0.26 : 0.02;
      const face = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, pulled ? 0.52 : 0.03), mats.steelBlast);
      face.position.set((c - 1) * 0.37, 0.24 + r * 0.35, 0.29 + (pulled ? 0.02 : 0) + (pulled ? 0.12 : 0));
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), mats.brassMetal);
      handle.position.set(face.position.x, face.position.y, 0.31 + zOff);
      g.add(face, handle);
      if (pulled) {
        const paperStack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.36), mats.paper);
        paperStack.position.set(face.position.x, face.position.y + 0.03, face.position.z);
        g.add(paperStack);
      }
    }
  }
  if (options?.tilted) g.rotation.z = 0.04;
  addContactShadow(g, mats, 1.4, 0.85, 0.52);
  return g;
}

/** 2.2m steel grille hiding locker with interior hook & hanging coat */
export function createHidingLocker(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.2, 0.06), mats.darkMetal);
  back.position.set(0, 1.1, -0.35);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.72), mats.darkMetal);
  left.position.set(-0.4, 1.1, 0);
  const right = left.clone();
  right.position.x = 0.4;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.74), mats.rustedMetal);
  top.position.set(0, 2.2, 0);
  g.add(back, left, right, top);

  // Grille door slightly ajar
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.38, 0, 0.35);
  doorPivot.rotation.y = -0.38;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.16, 0.05), mats.steelBlast);
  frameL.position.set(0.025, 1.08, 0);
  const frameR = frameL.clone();
  frameR.position.x = 0.74;
  const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.05), mats.steelBlast);
  frameT.position.set(0.38, 2.08, 0);
  const frameB = frameT.clone();
  frameB.position.y = 0.1;
  doorPivot.add(frameL, frameR, frameT, frameB);
  for (let y = 0.28; y < 1.92; y += 0.14) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.03), mats.darkMetal);
    slat.position.set(0.38, y, 0);
    slat.rotation.x = 0.35;
    doorPivot.add(slat);
  }
  g.add(doorPivot);

  // Interior hanging coat silhouette
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 8), mats.leatherOld);
  coat.position.set(-0.14, 1.32, -0.14);
  g.add(coat);

  addContactShadow(g, mats, 1.0, 0.95, 0.55);
  return g;
}

/** Slanted metal console (used for Z07 keypad machine, Z18 wrecked consoles, Z19 terminal) */
export function createConsoleDesk(
  mats: LabMaterialLibrary,
  mode: 'keypad' | 'wrecked' | 'terminal',
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.68), mats.darkMetal);
  base.position.y = 0.425;
  base.castShadow = true;
  base.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.72), mats.steelBlast);
  top.position.set(0, 0.96, -0.04);
  top.rotation.x = 0.32;
  g.add(base, top);

  if (mode === 'keypad') {
    for (let i = 0; i < 6; i++) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), mats.brassMetal);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(-0.35 + i * 0.14, 1.11, 0.02);
      g.add(wheel);
    }
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.16), mats.paper);
    note.position.set(0.42, 1.08, 0.12);
    note.rotation.y = -0.35;
    g.add(note);
  } else if (mode === 'wrecked') {
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.38, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x181a1c, roughness: 0.25, metalness: 0.5 }),
    );
    screen.position.set(-0.08, 1.18, -0.14);
    screen.rotation.set(-0.24, 0.08, 0.14);
    g.add(screen);
    // Dangling broken cables
    for (let i = 0; i < 4; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.4 + i * 0.26, 0.86, 0.32),
        new THREE.Vector3(-0.42 + i * 0.27, 0.48, 0.48),
        new THREE.Vector3(-0.35 + i * 0.24, 0.02, 0.52),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.014, 6, false), mats.darkMetal);
      g.add(cable);
    }
  } else if (mode === 'terminal') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.028, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x52c4a0 }),
    );
    ring.position.set(0, 1.24, -0.08);
    ring.rotation.x = -0.3;
    g.add(ring);
  }

  addContactShadow(g, mats, 1.45, 0.95, 0.55);
  return g;
}

/** Reel-to-reel tape machine with two animated 25cm reels & green indicator lamp */
export function createReelToReel(mats: LabMaterialLibrary): { group: THREE.Group; reels: THREE.Mesh[] } {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.32), mats.darkMetal);
  chassis.position.y = 0.36;
  chassis.castShadow = true;
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.03), mats.steelBlast);
  face.position.set(0, 0.36, 0.16);
  g.add(chassis, face);

  const reels: THREE.Mesh[] = [];
  for (const x of [-0.145, 0.145]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.025, 14), mats.oldMirror);
    reel.rotation.x = Math.PI / 2;
    reel.position.set(x, 0.5, 0.19);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), mats.darkMetal);
    reel.add(hub);
    g.add(reel);
    reels.push(reel);
  }
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x4fd19b }),
  );
  led.position.set(0.2, 0.18, 0.185);
  g.add(led);
  return { group: g, reels };
}

/** B3 Giant wall eyeball (0.5m) with metal ring eyelids, bracket & 45° volumetric blue-white light cone */
export function createWallEyeball(
  mats: LabMaterialLibrary,
  directionSign: 1 | -1,
): { group: THREE.Group; eyeBall: THREE.Group; cone: THREE.Mesh } {
  const g = new THREE.Group();
  // Mounting plate & heavy bracket
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.08, 12), mats.darkMetal);
  plate.rotation.x = Math.PI / 2;
  g.add(plate);

  // Metal ring eyelid
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 8, 18), mats.rustedMetal);
  ring.position.z = 0.1 * directionSign;
  g.add(ring);

  // Rotating eyeball assembly
  const eyeBall = new THREE.Group();
  eyeBall.position.z = 0.06 * directionSign;
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xd1c5c0, roughness: 0.22, metalness: 0.05 }),
  );
  const iris = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.04, 14),
    new THREE.MeshStandardMaterial({
      color: 0x67859e,
      emissive: 0x3b5f7a,
      emissiveIntensity: 0.6,
      roughness: 0.16,
    }),
  );
  iris.rotation.x = Math.PI / 2;
  iris.position.z = 0.23 * directionSign;
  const pupil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.05, 12),
    new THREE.MeshBasicMaterial({ color: 0x06080b }),
  );
  pupil.rotation.x = Math.PI / 2;
  pupil.position.z = 0.238 * directionSign;
  eyeBall.add(sclera, iris, pupil);

  // Translucent 45-degree blue-white volumetric cone
  const coneGeo = new THREE.ConeGeometry(1.55, 3.8, 18, 1, true);
  coneGeo.translate(0, -1.9, 0);
  coneGeo.rotateX(directionSign > 0 ? -Math.PI / 2 : Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xaad4f5,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.z = 0.24 * directionSign;
  eyeBall.add(cone);

  g.add(eyeBall);
  return { group: g, eyeBall, cone };
}

/** 4-tier reagent metal shelf (2.0 x 0.6 x 2.0m) populated with amber drums & glass bottles */
export function createReagentShelf(mats: LabMaterialLibrary, seed: number): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  // 4 upright corner posts
  for (const x of [-0.96, 0.96]) {
    for (const z of [-0.27, 0.27]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.0, 0.045), mats.rustedMetal);
      post.position.set(x, 1.0, z);
      g.add(post);
    }
  }
  // 4 shelves + bottles/drums
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.16 + tier * 0.56;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.58), mats.darkMetal);
    deck.position.y = y;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // 5-7 bottles or amber drums per tier
    const count = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < count; i++) {
      const bx = -0.82 + (i / Math.max(1, count - 1)) * 1.64 + (rng() - 0.5) * 0.1;
      const bz = (rng() - 0.5) * 0.3;
      const isDrum = rng() < 0.35;
      if (isDrum) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 10), mats.amberPlastic);
        drum.position.set(bx, y + 0.18, bz);
        g.add(drum);
      } else {
        const h = 0.18 + rng() * 0.14;
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.048, h, 8),
          rng() < 0.5 ? mats.glassJar : mats.amberPlastic,
        );
        bottle.position.set(bx, y + h / 2 + 0.02, bz);
        g.add(bottle);
      }
    }
  }
  addContactShadow(g, mats, 2.2, 0.85, 0.52);
  return g;
}

/** Overhead T8 fixture with ballast iron box, dual tubes & optional blackened end */
export function createT8Fixture(
  mats: LabMaterialLibrary,
  lit: boolean,
  color = 0xdbe8ef,
): { group: THREE.Group; tubeMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 0.16), mats.darkMetal);
  g.add(ballast);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: lit ? color : 0x565a5e,
    emissive: lit ? color : 0x000000,
    emissiveIntensity: lit ? 2.1 : 0.0,
    roughness: 0.4,
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 8), tubeMat);
  tube.rotation.z = Math.PI / 2;
  tube.position.y = -0.05;
  // Blackened end cap
  const burnEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.14, 8), mats.darkMetal);
  burnEnd.rotation.z = Math.PI / 2;
  burnEnd.position.set(-0.52, -0.05, 0);
  g.add(tube, burnEnd);
  return { group: g, tubeMat };
}

/** Insulated ceiling pipe with red valve wheel */
export function createInsulatedPipe(mats: LabMaterialLibrary, length: number, withValve = true): THREE.Group {
  const g = new THREE.Group();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, length, 10), mats.insulationPipe);
  pipe.rotation.z = Math.PI / 2;
  g.add(pipe);
  // Brackets every 2m
  for (let x = -length / 2 + 0.8; x < length / 2; x += 2.0) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), mats.rustedMetal);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = x;
    g.add(collar);
  }
  if (withValve) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), mats.darkMetal);
    stem.position.set(0, -0.14, 0);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 14), mats.redValve);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0, -0.22, 0);
    g.add(stem, wheel);
  }
  return g;
}

/** Wall fire extinguisher (composite 4-part cylinder + nozzle + gauge + bracket) */
export function createFireExtinguisher(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10), mats.redValve);
  body.position.y = 0.25;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), mats.redValve);
  dome.position.y = 0.48;
  const valve = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), mats.darkMetal);
  valve.position.y = 0.56;
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.26, 6), mats.darkMetal);
  hose.position.set(0.09, 0.42, 0.03);
  hose.rotation.z = -0.25;
  g.add(body, dome, valve, hose);
  addContactShadow(g, mats, 0.3, 0.3, 0.4);
  return g;
}

/** Grounded 6m central floor mouth for Z18 (restrained pale lip rim + inner tooth ring, zero gore splatter) */
export function createFloorMouth(mats: LabMaterialLibrary): { group: THREE.Group; jawRing: THREE.Group } {
  const g = new THREE.Group();
  // 10m shallow depression concrete ring
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.42, 10, 28), mats.concrete);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.08;
  g.add(outerRim);

  // Dark pit center
  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x050405 }),
  );
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.02;
  g.add(pit);

  // Pale grey-white lip rim (6m diameter -> radius 3m)
  const jawRing = new THREE.Group();
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.46, 12, 26),
    new THREE.MeshStandardMaterial({ color: 0x7e7774, roughness: 0.35, metalness: 0.08 }),
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.26;
  jawRing.add(lip);

  // Inner pale bone-white teeth ring (24 beveled prisms pointing slightly inward)
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.32, metalness: 0.05 });
  const toothGeo = new THREE.ConeGeometry(0.18, 0.62, 5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, toothMat);
    const r = 2.48;
    t.position.set(Math.cos(a) * r, 0.26, Math.sin(a) * r);
    t.lookAt(0, 0.55, 0);
    t.rotateX(Math.PI / 2);
    jawRing.add(t);
  }
  g.add(jawRing);
  return { group: g, jawRing };
}

/** Z21 2.5m weathered abstract stone sensory sculptures (ear / eye / nose / mouth) */
export function createSensorySculpture(
  mats: LabMaterialLibrary,
  kind: 'ear' | 'eye' | 'nose' | 'mouth',
): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    map: mats.concrete.map,
    color: 0x8c877c,
    roughness: 0.88,
    metalness: 0.06,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.76), mats.darkMetal);
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  g.add(plinth);

  const monolith = new THREE.Group();
  monolith.position.y = 0.55;
  if (kind === 'ear') {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 8, 16, Math.PI * 1.45), stone);
    outer.position.y = 1.05;
    outer.rotation.z = -0.35;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 12, Math.PI * 1.3), stone);
    inner.position.set(0.05, 1.0, 0.06);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.65, 8), stone);
    base.position.y = 0.32;
    monolith.add(outer, inner, base);
  } else if (kind === 'eye') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.72, 8), stone);
    stem.position.y = 0.36;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.11, 8, 16), stone);
    frame.scale.set(1.25, 0.68, 1);
    frame.position.y = 1.15;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), stone);
    orb.position.y = 1.15;
    monolith.add(stem, frame, orb);
  } else if (kind === 'nose') {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.44, 1.75, 3), stone);
    prism.position.y = 0.9;
    prism.rotation.y = Math.PI / 6;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.36), stone);
    bridge.position.set(0, 0.95, 0.12);
    monolith.add(prism, bridge);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.68, 8), stone);
    base.position.y = 0.34;
    const upper = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 8, 16, Math.PI), stone);
    upper.position.y = 1.05;
    const lower = upper.clone();
    lower.rotation.z = Math.PI;
    lower.position.y = 1.18;
    monolith.add(base, upper, lower);
  }
  g.add(monolith);
  addContactShadow(g, mats, 1.0, 1.0, 0.52);
  return g;
}

/** Instanced micro-props scatter (papers, debris rubble, bolts, scuff decals) to hit 100-160 readable items at 60fps */
export function addInstancedZoneClutter(
  parent: THREE.Object3D,
  mats: LabMaterialLibrary,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  seed: number,
  options?: { papers?: number; rubble?: number; scuffs?: number; tint?: number },
) {
  const rng = makeRng(seed);
  const paperCount = options?.papers ?? 42;
  const rubbleCount = options?.rubble ?? 38;
  const scuffCount = options?.scuffs ?? 28;

  // 1) Scattered yellowed archive papers
  if (paperCount > 0) {
    const geo = new THREE.BoxGeometry(0.22, 0.004, 0.3);
    const mesh = new THREE.InstancedMesh(geo, mats.paper, paperCount);
    for (let i = 0; i < paperCount; i++) {
      const x = bounds.minX + rng() * (bounds.maxX - bounds.minX);
      const z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
      _dummy.position.set(x, 0.012 + (i % 3) * 0.002, z);
      _dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      const sc = 0.78 + rng() * 0.42;
      _dummy.scale.set(sc, 1, sc);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(0xffffff).offsetHSL(0, 0, (rng() - 0.5) * 0.14);
      mesh.setColorAt(i, _color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  // 2) Plaster rubble / bolts / caps
  if (rubbleCount > 0) {
    const geo = new THREE.DodecahedronGeometry(0.036, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: options?.tint ?? 0x6b6c6a,
      roughness: 0.9,
      metalness: 0.18,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, rubbleCount);
    for (let i = 0; i < rubbleCount; i++) {
      const x = bounds.minX + rng() * (bounds.maxX - bounds.minX);
      const z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
      const s = 0.65 + rng() * 1.1;
      _dummy.position.set(x, 0.022 * s, z);
      _dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      _dummy.scale.set(s * 1.2, s * 0.6, s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  // 3) Low-contrast scuff / stain decals on floor
  if (scuffCount > 0) {
    const geo = new THREE.PlaneGeometry(0.65, 0.32);
    const mat = new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, scuffCount);
    for (let i = 0; i < scuffCount; i++) {
      const x = bounds.minX + rng() * (bounds.maxX - bounds.minX);
      const z = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
      _dummy.position.set(x, 0.015, z);
      _dummy.rotation.set(-Math.PI / 2, 0, rng() * Math.PI * 2);
      const s = 0.6 + rng() * 1.4;
      _dummy.scale.set(s, s * 0.7, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

/** Floating atmospheric dust motes (or ground-hugging mist puffs) */
export function createFloatingDust(
  mats: LabMaterialLibrary,
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
  count: number,
  seed: number,
  options?: { color?: number; size?: number; opacity?: number; isMist?: boolean },
): THREE.Points {
  const rng = makeRng(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = bounds.minX + rng() * (bounds.maxX - bounds.minX);
    positions[i * 3 + 1] = bounds.minY + rng() * (bounds.maxY - bounds.minY);
    positions[i * 3 + 2] = bounds.minZ + rng() * (bounds.maxZ - bounds.minZ);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: options?.isMist ? mats.mistPuffTex : mats.dustMoteTex,
    color: options?.color ?? 0xe8e2d4,
    size: options?.size ?? (options?.isMist ? 1.85 : 0.065),
    transparent: true,
    opacity: options?.opacity ?? (options?.isMist ? 0.34 : 0.45),
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  return new THREE.Points(geo, mat);
}

/** Helper to build an enclosed room box with independent materials for N/S/E/W walls, floor & ceiling */
export function buildRoomShell(options: {
  width: number;
  depth: number;
  height: number;
  northMat: THREE.Material;
  southMat: THREE.Material;
  eastMat: THREE.Material;
  westMat: THREE.Material;
  floorMat: THREE.Material;
  ceilingMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const { width: w, depth: d, height: h } = options;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), options.floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), options.ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = h;
  g.add(ceiling);

  const north = new THREE.Mesh(new THREE.PlaneGeometry(w, h), options.northMat);
  north.position.set(0, h / 2, -d / 2);
  north.receiveShadow = true;
  g.add(north);

  const south = new THREE.Mesh(new THREE.PlaneGeometry(w, h), options.southMat);
  south.rotation.y = Math.PI;
  south.position.set(0, h / 2, d / 2);
  south.receiveShadow = true;
  g.add(south);

  const east = new THREE.Mesh(new THREE.PlaneGeometry(d, h), options.eastMat);
  east.rotation.y = -Math.PI / 2;
  east.position.set(w / 2, h / 2, 0);
  east.receiveShadow = true;
  g.add(east);

  const west = new THREE.Mesh(new THREE.PlaneGeometry(d, h), options.westMat);
  west.rotation.y = Math.PI / 2;
  west.position.set(-w / 2, h / 2, 0);
  west.receiveShadow = true;
  g.add(west);

  return g;
}
