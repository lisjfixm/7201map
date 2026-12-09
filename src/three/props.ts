import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import { attachPropHitProxy } from './inspectProps';
import { makeRng } from './seedRng';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export { makeRng } from './seedRng';

/** Places a grounded soft radial contact shadow directly at y = 0.008 to prevent floating */
export function addContactShadow(
  parent: THREE.Object3D,
  mats: LabMaterialLibrary,
  w: number,
  d: number,
  opacity = 0.48,
) {
  const mat = mats.getContactShadowMat(opacity);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  parent.add(mesh);
  return mesh;
}

/**
 * Perimeter stile / rail border layer on a door leaf. Slim strips sit proud of
 * the slab face but stay inside the leaf's own X/Y envelope; used by the hinged,
 * double-leaf and sliding leaves so the slab reads as a framed panel rather than
 * a plain box.
 */
function addLeafBorder(
  parent: THREE.Object3D,
  w: number,
  centerX: number,
  leafH: number,
  leafThick: number,
  frameMat: THREE.Material,
): void {
  const stileW = Math.min(0.03, w * 0.05);
  const railH = Math.min(0.03, leafH * 0.05);
  const depth = leafThick + 0.014;
  for (const sx of [centerX - w / 2 + stileW / 2, centerX + w / 2 - stileW / 2]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(stileW, leafH - railH * 2, depth), frameMat);
    stile.position.set(sx, leafH / 2, 0);
    stile.userData.isLeafBorder = true;
    parent.add(stile);
  }
  for (const sy of [railH / 2, leafH - railH / 2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w - stileW * 2, railH, depth), frameMat);
    rail.position.set(centerX, sy, 0);
    rail.userData.isLeafBorder = true;
    parent.add(rail);
  }
}

/**
 * Upper / lower recessed inset panels on a door leaf. Shared by the single
 * hinged leaf and the double-leaf halves so the panel proportions do not drift
 * between code paths; `centerX` is the leaf slab centre in the parent frame.
 */
function addLeafInsetPanels(
  parent: THREE.Object3D,
  w: number,
  centerX: number,
  leafH: number,
  leafThick: number,
  frameMat: THREE.Material,
  upperFrac: number,
): void {
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, leafH * 0.34, leafThick + 0.012), frameMat);
  upper.position.set(centerX, leafH * upperFrac, 0);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, leafH * 0.24, leafThick + 0.012), frameMat);
  lower.position.set(centerX, leafH * 0.24, 0);
  parent.add(upper, lower);
}

/** Standard door assembly with unified frame, hinge knuckles, double-sided anchored hardware, and true sliding/double-leaf mechanics */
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
  // Door leaf / frame geometry guards (metres). Minimums keep narrow corridor
  // doors usable; defaults match the locked 0.95 × 2.1 m doorway spec.
  const MIN_DOOR_WIDTH = 0.72;
  const MIN_DOOR_HEIGHT = 1.75;
  const DEFAULT_DOOR_WIDTH = 0.95;
  const DEFAULT_DOOR_HEIGHT = 2.1;
  const FRAME_THICKNESS = 0.075;
  const FRAME_DEPTH = 0.16;
  const LEAF_BOTTOM_GAP = 0.02;
  const LEAF_THICKNESS = 0.056;
  /** Sliding leaf rail offset on Z (m) so the leaf tracks the overhead rail face. */
  const SLIDE_PIVOT_Z_OFFSET = 0.032;

  const w = Math.max(MIN_DOOR_WIDTH, options.width ?? DEFAULT_DOOR_WIDTH);
  const h = Math.max(MIN_DOOR_HEIGHT, options.height ?? DEFAULT_DOOR_HEIGHT);
  const frameThick = FRAME_THICKNESS;
  const frameDepth = FRAME_DEPTH;
  const leafGapBottom = LEAF_BOTTOM_GAP;
  const leafH = h - leafGapBottom;
  const leafThick = LEAF_THICKNESS;
  const motion: 'hinge' | 'slide' | 'doubleHinge' =
    options.style === 'sliding'
      ? 'slide'
      : options.style === 'doubleChoice'
        ? 'doubleHinge'
        : 'hinge';

  group.userData.isDoorAssembly = true;
  group.userData.doorStyle = options.style;
  group.userData.doorWidth = w;
  group.userData.doorHeight = h;
  group.userData.doorMotion = motion;

  // Unified mitered frame posts, header & grounded floor threshold bar (zero corner gaps!)
  const frameMat = options.style === 'olive' || options.style === 'wooden' ? mats.woodWorn : mats.darkMetal;
  const postH = h + frameThick;
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(frameThick, postH, frameDepth), frameMat);
  leftPost.position.set(-w / 2 - frameThick / 2, postH / 2, 0);
  leftPost.castShadow = true;
  leftPost.receiveShadow = true;

  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(frameThick, postH, frameDepth), frameMat);
  rightPost.position.set(w / 2 + frameThick / 2, postH / 2, 0);
  rightPost.castShadow = true;
  rightPost.receiveShadow = true;

  const header = new THREE.Mesh(new THREE.BoxGeometry(w + frameThick * 2, frameThick, frameDepth + 0.02), frameMat);
  header.position.set(0, h + frameThick / 2, 0);
  header.castShadow = true;
  header.receiveShadow = true;

  const thresholdBar = new THREE.Mesh(
    new THREE.BoxGeometry(w + frameThick * 2, 0.016, frameDepth),
    mats.darkMetal,
  );
  thresholdBar.position.set(0, 0.008, 0);
  thresholdBar.receiveShadow = true;

  group.add(leftPost, rightPost, header, thresholdBar);

  // Compression seal gaskets lining the frame's inner jamb edges and header
  // underside; stay inside the frame posts, outside the moving leaf envelope.
  const sealT = 0.016;
  const sealMat = mats.darkMetal;
  const sealLeft = new THREE.Mesh(new THREE.BoxGeometry(sealT, h, Math.max(0.04, frameDepth - 0.03)), sealMat);
  sealLeft.position.set(-w / 2 + sealT / 2, h / 2, 0);
  sealLeft.userData.isDoorSeal = true;
  const sealRight = sealLeft.clone();
  sealRight.position.x = w / 2 - sealT / 2;
  const sealTop = new THREE.Mesh(new THREE.BoxGeometry(w, sealT, Math.max(0.04, frameDepth - 0.03)), sealMat);
  sealTop.position.set(0, h - sealT / 2, 0);
  sealTop.userData.isDoorSeal = true;
  group.add(sealLeft, sealRight, sealTop);

  // Physical hinge barrels anchoring hinged leaves directly to the door jambs
  const addHingeBarrels = (xPos: number) => {
    for (const frac of [0.16, 0.5, 0.84]) {
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.085, 8), mats.rustedMetal);
      knuckle.position.set(xPos, leafGapBottom + leafH * frac, leafThick * 0.5 + 0.008);
      group.add(knuckle);
      // Anchor leaf plate bolted to the jamb back face behind each barrel.
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.088, 0.012), mats.rustedMetal);
      anchor.position.set(xPos, leafGapBottom + leafH * frac, -frameDepth * 0.5 + 0.012);
      anchor.userData.isHingeAnchor = true;
      group.add(anchor);
    }
  };
  if (motion === 'hinge') {
    addHingeBarrels(-w / 2 + 0.004);
  } else if (motion === 'doubleHinge') {
    addHingeBarrels(-w / 2 + 0.004);
    addHingeBarrels(w / 2 - 0.004);
  }

  // Helper: anchored double-sided lever handle (escutcheon plate + through-spindle + front & back levers, zero floating parts!)
  const addLeverHandle = (parent: THREE.Object3D, hx: number, hy: number, handleMat: THREE.Material) => {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.17, leafThick + 0.016), handleMat);
    plate.position.set(hx, hy, 0);
    // Solid spindle connecting front and back levers cleanly through the plate
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, leafThick + 0.095, 8), handleMat);
    spindle.rotation.x = Math.PI / 2;
    spindle.position.set(hx, hy, 0);
    // Front & back horizontal lever grips anchored directly onto spindle ends
    const leverDir = hx > w * 0.5 ? -1 : 1;
    const leverLen = 0.115;
    for (const sz of [-1, 1]) {
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, leverLen, 8), handleMat);
      lever.rotation.z = Math.PI / 2;
      lever.position.set(hx + leverDir * (leverLen * 0.5 - 0.008), hy, sz * (leafThick * 0.5 + 0.044));
      parent.add(lever);
    }
    parent.add(plate, spindle);
  };

  // Helper: anchored double-sided vertical pull bar (used on sliding & doubleChoice doors)
  const addVerticalPull = (parent: THREE.Object3D, px: number, py: number, pullMat: THREE.Material) => {
    const barH = 0.34;
    for (const sz of [-1, 1]) {
      const zFace = sz * (leafThick * 0.5 + 0.028);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, barH, 8), pullMat);
      grip.position.set(px, py, zFace);
      // Top & bottom standoffs bolted directly into the leaf
      for (const dy of [-barH * 0.42, barH * 0.42]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.036, 6), pullMat);
        post.rotation.x = Math.PI / 2;
        post.position.set(px, py + dy, sz * (leafThick * 0.5 + 0.014));
        parent.add(post);
      }
      parent.add(grip);
    }
  };

  const leafMat =
    options.style === 'olive'
      ? mats.oliveDoor
      : options.style === 'wooden'
        ? mats.woodWorn
        : options.style === 'blast' || options.style === 'airlock' || options.style === 'welded'
          ? mats.steelBlast
          : options.style === 'sliding'
            ? mats.steelBlast
            : mats.darkMetal;

  // --- MODE A: Dual-leaf counter-swinging doubleChoice door ---
  if (motion === 'doubleHinge') {
    const halfLeafW = Math.max(0.32, w * 0.5 - 0.006);
    const leftPivot = new THREE.Group();
    leftPivot.userData.isDoorPivot = true;
    leftPivot.userData.baseAjarAngle = 0;
    leftPivot.position.set(-w / 2, leafGapBottom, 0);

    const rightPivot = new THREE.Group();
    rightPivot.userData.isSecondaryDoorPivot = true;
    rightPivot.userData.baseAjarAngle = 0;
    rightPivot.position.set(w / 2, leafGapBottom, 0);

    const buildHalfLeaf = (pivotObj: THREE.Group, dir: 1 | -1, isLeft: boolean) => {
      const cx = dir * (halfLeafW * 0.5);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(halfLeafW, leafH, leafThick), leafMat);
      slab.position.set(cx, leafH / 2, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      pivotObj.add(slab);

      addLeafInsetPanels(pivotObj, halfLeafW, cx, leafH, leafThick, frameMat, 0.66);

      // Perimeter stile/rail border layer around the half-leaf slab.
      addLeafBorder(pivotObj, halfLeafW, cx, leafH, leafThick, frameMat);

      // Brass vertical pull bars on inner meeting edge (both faces)
      addVerticalPull(pivotObj, dir * (halfLeafW - 0.09), Math.min(1.06, leafH * 0.5), mats.brassMetal);

      // Carved upward arrow (left leaf) / horizontal stop bar (right leaf) on BOTH faces (zero text)
      const symY = Math.min(1.38, leafH * 0.62);
      for (const sz of [-1, 1]) {
        const zSym = sz * (leafThick * 0.5 + 0.014);
        if (isLeft) {
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.02), mats.brassMetal);
          stem.position.set(cx, symY - 0.04, zSym);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.17, 4), mats.brassMetal);
          tip.scale.z = 0.22;
          tip.position.set(cx, symY + 0.18, zSym);
          pivotObj.add(stem, tip);
        } else {
          const stopBar = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.32, halfLeafW * 0.52), 0.05, 0.02), mats.brassMetal);
          stopBar.position.set(cx, symY + 0.04, zSym);
          pivotObj.add(stopBar);
        }
      }
    };

    buildHalfLeaf(leftPivot, 1, true);
    buildHalfLeaf(rightPivot, -1, false);
    group.add(leftPivot, rightPivot);

    if (options.slitColor !== undefined) {
      const slit = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.94, 0.022),
        new THREE.MeshBasicMaterial({ color: options.slitColor }),
      );
      slit.userData.isDoorSlit = true;
      slit.position.set(0, 0.016, frameDepth * 0.5 + 0.004);
      group.add(slit);
    }
    return group;
  }

  // --- MODE B & C: Sliding door OR Single-leaf hinged door ---
  // Ensure any initial ajar angle swings INWARD (negative Y rotation) so leaves never clip through walls!
  const safeAjar = motion === 'hinge' && options.ajarAngle ? -Math.abs(options.ajarAngle) : 0;

  const pivot = new THREE.Group();
  pivot.userData.isDoorPivot = true;
  pivot.userData.baseAjarAngle = safeAjar;
  pivot.position.set(-w / 2, leafGapBottom, motion === 'slide' ? SLIDE_PIVOT_Z_OFFSET : 0);
  if (safeAjar !== 0) pivot.rotation.y = safeAjar;
  group.add(pivot);

  if (motion === 'slide') {
    // Overhead steel sliding rail mounted flush on header front face + roller carriage hangers
    const railLen = w + frameThick * 2 + 0.24;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.055, 0.045), mats.darkMetal);
    rail.position.set(0, h + frameThick * 0.5, frameDepth * 0.5 + 0.022);
    group.add(rail);

    // Framed stainless/frosted sliding leaf
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, leafH, leafThick), mats.steelBlast);
    leaf.position.set(w / 2, leafH / 2, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    // Frosted stainless vision window inset cleanly framed on both sides
    const winW = w * 0.58;
    const winH = leafH * 0.42;
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.05, winH + 0.05, leafThick + 0.012), mats.darkMetal);
    winFrame.position.set(w / 2, leafH * 0.64, 0);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, leafThick + 0.018), mats.oldMirror);
    winGlass.position.set(w / 2, leafH * 0.64, 0);
    pivot.add(winFrame, winGlass);

    // Perimeter border layer around the sliding leaf slab.
    addLeafBorder(pivot, w, w / 2, leafH, leafThick, mats.darkMetal);

    // Two top hanger brackets + rollers visibly connecting sliding leaf to overhead track
    for (const rx of [w * 0.22, w * 0.78]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.024), mats.darkMetal);
      strap.position.set(rx, leafH - 0.01, leafThick * 0.5 + 0.012);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 10), mats.brassMetal);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(rx, leafH + 0.048, leafThick * 0.5 + 0.014);
      pivot.add(strap, roller);
    }

    // Anchored double-sided vertical stainless grab handles on both edges
    addVerticalPull(pivot, 0.12, Math.min(1.06, leafH * 0.52), mats.oldMirror);
    addVerticalPull(pivot, w - 0.12, Math.min(1.06, leafH * 0.52), mats.oldMirror);
  } else {
    // Standard single-leaf hinged slab
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, leafH, leafThick), leafMat);
    leaf.position.set(w / 2, leafH / 2, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    addLeafInsetPanels(pivot, w, w / 2, leafH, leafThick, frameMat, 0.68);

    // Perimeter stile/rail border layer around the hinged leaf slab.
    addLeafBorder(pivot, w, w / 2, leafH, leafThick, frameMat);

    // Anchored double-sided lever handle (omitted on welded doors & airlocks which use hand wheels)
    if (options.style !== 'welded' && options.style !== 'airlock') {
      const handleMat = options.style === 'olive' ? mats.brassMetal : mats.rustedMetal;
      addLeverHandle(pivot, Math.max(w * 0.62, w - 0.11), Math.min(1.02, leafH * 0.49), handleMat);
    }

    if (options.style === 'airlock') {
      // Double-sided circular porthole + solidly anchored spoked hand wheels on BOTH faces
      const portR = Math.min(0.21, w * 0.22);
      const portY = Math.min(1.48, leafH * 0.72);
      for (const sz of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(portR, 0.028, 8, 18), mats.darkMetal);
        ring.position.set(w / 2, portY, sz * (leafThick * 0.5 + 0.012));
        pivot.add(ring);
      }
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(portR - 0.015, portR - 0.015, leafThick + 0.022, 16),
        mats.glassBlock,
      );
      glass.rotation.x = Math.PI / 2;
      glass.position.set(w / 2, portY, 0);
      pivot.add(glass);

      // Spoked red valve hand wheel with center hub & shaft anchored right into the door leaf
      const wheelR = Math.min(0.145, w * 0.16);
      const wheelX = Math.min(w - wheelR - 0.08, w * 0.72);
      const wheelY = Math.min(1.02, leafH * 0.49);
      const wheelShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, leafThick + 0.11, 10),
        mats.darkMetal,
      );
      wheelShaft.rotation.x = Math.PI / 2;
      wheelShaft.position.set(wheelX, wheelY, 0);
      pivot.add(wheelShaft);

      for (const sz of [-1, 1]) {
        const wz = sz * (leafThick * 0.5 + 0.048);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.018, 8, 16), mats.redValve);
        rim.position.set(wheelX, wheelY, wz);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 10), mats.darkMetal);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wheelX, wheelY, wz);
        pivot.add(rim, hub);
        for (let s = 0; s < 4; s++) {
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, wheelR * 1.9, 6), mats.redValve);
          spoke.rotation.z = (s * Math.PI) / 4;
          spoke.position.set(wheelX, wheelY, wz);
          pivot.add(spoke);
        }
      }
    }

    if (options.style === 'blast') {
      // Vault dial anchored on leaf + 6 indicator LEDs proportionally fitted inside leaf bounds
      const dialR = Math.min(0.14, w * 0.15);
      const dialX = Math.min(w - dialR - 0.08, w * 0.68);
      const dialY = Math.min(1.22, leafH * 0.58);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(dialR, dialR * 1.1, leafThick + 0.04, 14),
        mats.darkMetal,
      );
      dial.rotation.x = Math.PI / 2;
      dial.position.set(dialX, dialY, 0);
      pivot.add(dial);

      const ledSpan = Math.min(0.45, w * 0.64);
      const ledStart = (w - ledSpan) * 0.5;
      const ledY = Math.min(1.58, leafH * 0.76);
      const ledBack = new THREE.Mesh(
        new THREE.BoxGeometry(ledSpan + 0.09, 0.08, leafThick + 0.018),
        mats.darkMetal,
      );
      ledBack.position.set(w / 2, ledY, 0);
      pivot.add(ledBack);

      for (let i = 0; i < 6; i++) {
        const lit = i < 3;
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.036, leafThick + 0.026),
          new THREE.MeshStandardMaterial({
            color: lit ? 0x3a6b5f : 0x1a1c1e,
            emissive: lit ? 0x4ca88c : 0x000000,
            emissiveIntensity: lit ? 1.5 : 0,
          }),
        );
        led.position.set(ledStart + (i / 5) * ledSpan, ledY, 0);
        pivot.add(led);
      }
    }

    if (options.style === 'welded') {
      // Flush-bolted steel reinforcement cross-bars tightly bounded inside leaf width + corner weld brackets
      const barLen = Math.min(w * 0.94, Math.hypot(w * 0.84, leafH * 0.34));
      for (const rot of [0.36, -0.36]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(barLen, 0.055, 0.024), mats.rustedMetal);
        bar.position.set(w / 2, leafH * 0.5, leafThick * 0.5 + 0.012);
        bar.rotation.z = rot;
        pivot.add(bar);
      }
      // Corner gusset plates welding the cross-bars solidly to the leaf
      for (const gx of [w * 0.14, w * 0.86]) {
        for (const gy of [leafH * 0.36, leafH * 0.64]) {
          const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.028), mats.darkMetal);
          gusset.position.set(gx, gy, leafThick * 0.5 + 0.012);
          pivot.add(gusset);
        }
      }
      const tape = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.065, 0.012), mats.hazardYellow);
      tape.position.set(w / 2, leafH * 0.62, leafThick * 0.5 + 0.026);
      tape.rotation.z = -0.04;
      pivot.add(tape);
    }

    if (options.hasBlankPlaque) {
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.16, w * 0.24), 0.07, 0.014),
        mats.fabricPale,
      );
      plaque.position.set(w / 2, Math.min(1.66, leafH * 0.8), leafThick * 0.5 + 0.008);
      pivot.add(plaque);
    }
  }

  if (options.slitColor !== undefined) {
    const slit = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.94, 0.022),
      new THREE.MeshBasicMaterial({ color: options.slitColor }),
    );
    slit.userData.isDoorSlit = true;
    slit.position.set(0, 0.016, frameDepth * 0.5 + 0.004);
    group.add(slit);
  }

  return group;
}

/** Composite steel-frame single bed (1.9 x 0.9m) + mattress + hanging sheet + pillow + strapped leather suitcase */
export function createSingleBed(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.45, 0.95];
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

  // Longitudinal side rails tying the posts together, plus support slats under
  // the mattress (kept inside the original ±0.44 / ±0.94 m footprint).
  for (const sx of [-0.43, 0.43]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 1.86), mats.darkMetal);
    sideRail.position.set(sx, 0.36, 0);
    sideRail.castShadow = true;
    g.add(sideRail);
  }
  for (const sz of [-0.72, -0.36, 0, 0.36, 0.72]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.025, 0.12), mats.woodWorn);
    slat.position.set(0, 0.405, sz);
    g.add(slat);
  }
  // Headboard middle rail + two vertical slats; footboard lower rail.
  const headMid = rail.clone();
  headMid.position.y = 0.40;
  const footLow = footRail.clone();
  footLow.position.y = 0.36;
  g.add(headMid, footLow);
  for (const sx of [-0.22, 0.22]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.45, 0.035), mats.darkMetal);
    slat.position.set(sx, 0.625, -0.94);
    g.add(slat);
  }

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
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.26, 0.24];
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.44), mats.woodWorn);
  cabinet.position.y = 0.27;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  g.add(cabinet);

  // Inset plinth frame, overhanging top slab and front stiles break up the
  // plain box; footprint stays within the original 0.48 × 0.44 m bounds.
  addPlinthRails(g, mats.woodWorn, 0.48, 0.44, 0.08, 0.05);
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.46), mats.woodWorn);
  topSlab.position.y = 0.555;
  topSlab.castShadow = true;
  g.add(topSlab);
  for (const sx of [-0.21, 0.21]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.02), mats.woodWorn);
    stile.position.set(sx, 0.29, 0.225);
    g.add(stile);
  }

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

/**
 * 1) Old brass pocket watch: Ø0.05m, 0.018m thick, flat on a tabletop.
 * Static display only — no raycast/backpack wiring, no readable text.
 */
export function createPocketWatch(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 16), mats.brassMetal);
  caseBody.position.y = 0.009;
  caseBody.castShadow = true;
  const faceMat = mats.fabricPale.clone();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.002, 16), faceMat);
  face.position.y = 0.019;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.007, 8), mats.brassMetal);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.027, 0.011, 0);
  // Coiled chain resting beside the case
  const chainLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0018, 8, 18), mats.brassMetal);
  chainLoop.rotation.x = -Math.PI / 2;
  chainLoop.position.set(0.046, 0.003, 0.012);
  const chainLoopB = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0016, 8, 16), mats.brassMetal);
  chainLoopB.rotation.x = -Math.PI / 2;
  chainLoopB.position.set(0.03, 0.003, 0.026);
  g.add(caseBody, face, crown, chainLoop, chainLoopB);
  g.userData.inspectProp = { kind: 'watch', face };
  attachPropHitProxy(g, 'watch');
  addContactShadow(g, mats, 0.1, 0.1, 0.42);
  return g;
}

/**
 * 2) Rusted key ring: 3 brass keys 0.06–0.09m long fanned on a rusted ring.
 * Static display only.
 */
export function createKeyRing(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.003, 8, 20), mats.rustedMetal);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.006;
  g.add(ring);

  const lengths = [0.06, 0.075, 0.09];
  const angles = [-0.5, 0.12, 0.62];
  lengths.forEach((len, i) => {
    const key = new THREE.Group();
    // Ring head hangs like a loop: center sits one major+tube radius above the floor.
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.002, 8, 12), mats.brassMetal);
    head.position.y = 0.009;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.003, len), mats.brassMetal);
    shaft.position.set(0, 0.0025, 0.007 + len / 2);
    const toothA = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.003, 0.008), mats.brassMetal);
    toothA.position.set(0.006, 0.0025, 0.007 + len - 0.01);
    const toothB = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.003, 0.006), mats.brassMetal);
    toothB.position.set(0.006, 0.0025, 0.007 + len - 0.001);
    key.add(head, shaft, toothA, toothB);
    key.rotation.y = angles[i];
    key.position.set(0.012, 0, -0.006);
    g.add(key);
  });

  g.userData.inspectProp = { kind: 'keys' };
  attachPropHitProxy(g, 'keys');
  addContactShadow(g, mats, 0.13, 0.13, 0.42);
  return g;
}

/**
 * 3) Leather-bound notebook: 0.14 × 0.10 × 0.03m, closed flat on a surface.
 * Static display only.
 */
export function createNotebook(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.092), mats.paper);
  pages.position.set(0.003, 0.014, 0);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.1), mats.leatherOld);
  spine.position.set(-0.064, 0.015, 0);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.1), mats.leatherOld);
  strap.position.set(0.03, 0.016, 0);
  // Cover hinged at the spine so the inspect pulse can lift it open slightly.
  const coverPivot = new THREE.Group();
  coverPivot.position.set(-0.064, 0.014, 0);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.1), mats.leatherOld);
  cover.position.set(0.07, 0, 0);
  cover.castShadow = true;
  coverPivot.add(cover);
  g.add(pages, spine, strap, coverPivot);
  g.userData.inspectProp = { kind: 'notebook', coverPivot };
  attachPropHitProxy(g, 'notebook');
  addContactShadow(g, mats, 0.17, 0.13, 0.44);
  return g;
}

/**
 * 4) Old fountain pen: 0.13m long, laid diagonally on a tabletop.
 * Static display only.
 */
export function createFountainPen(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const REST_RADIUS = 0.0075;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.1, 10), mats.darkMetal);
  body.rotation.z = Math.PI / 2;
  body.position.set(0.005, REST_RADIUS, 0);
  body.castShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10), mats.darkMetal);
  cap.rotation.z = Math.PI / 2;
  cap.position.set(-0.045, REST_RADIUS, 0);
  const nib = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 8), mats.brassMetal);
  nib.rotation.z = -Math.PI / 2;
  nib.position.set(0.06, REST_RADIUS, 0);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 10), mats.brassMetal);
  ring.rotation.z = Math.PI / 2;
  ring.position.set(-0.028, 0.0085, 0);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.002, 0.004), mats.brassMetal);
  clip.position.set(-0.045, REST_RADIUS + 0.009, 0.006);
  g.add(body, cap, nib, ring, clip);
  g.userData.inspectProp = { kind: 'pen' };
  attachPropHitProxy(g, 'pen');
  addContactShadow(g, mats, 0.16, 0.05, 0.4);
  return g;
}

/**
 * 5) Vintage brass lighter: 0.03 × 0.015 × 0.055m, flat on a surface.
 * Static display only.
 */
export function createLighter(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.038, 0.015), mats.brassMetal);
  body.position.y = 0.019;
  body.castShadow = true;
  // Lid hinged at the side rivet so the inspect pulse can flip it open.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0.015, 0.038, 0);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.017, 0.015), mats.brassMetal);
  lid.position.set(-0.015, 0.0085, 0);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 10), mats.rustedMetal);
  roller.rotation.z = Math.PI / 2;
  roller.position.set(-0.015, 0.018, 0);
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 8), mats.rustedMetal);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.set(0.011, 0.028, 0.009);
  lidPivot.add(lid, roller);
  g.add(body, lidPivot, rivet);
  g.userData.inspectProp = { kind: 'lighter', lidPivot };
  attachPropHitProxy(g, 'lighter');
  addContactShadow(g, mats, 0.06, 0.045, 0.42);
  return g;
}

/**
 * 6) Old metal flashlight: 0.16m long, barrel Ø0.032m, laid diagonally on a surface.
 * Static display only.
 */
export function createFlashlightProp(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const REST_RADIUS = 0.016;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12), mats.frostStainless);
  body.rotation.z = Math.PI / 2;
  body.position.set(-0.01, REST_RADIUS, 0);
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.03, 12), mats.darkMetal);
  head.rotation.z = Math.PI / 2;
  head.position.set(0.06, 0.018, 0);
  const tailCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.015, 12), mats.darkMetal);
  tailCap.rotation.z = Math.PI / 2;
  tailCap.position.set(-0.075, REST_RADIUS, 0);
  const lensMat = mats.glassJar.clone();
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.017, 12), lensMat);
  lens.rotation.y = Math.PI / 2;
  lens.position.set(0.076, REST_RADIUS, 0);
  for (const rx of [-0.035, 0.015]) {
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0016, 8, 14), mats.frostStainless);
    grip.rotation.y = Math.PI / 2;
    grip.position.set(rx, 0.0181, 0);
    g.add(grip);
  }
  g.add(body, head, tailCap, lens);
  g.userData.inspectProp = { kind: 'flashlight', lens };
  attachPropHitProxy(g, 'flashlight');
  addContactShadow(g, mats, 0.18, 0.06, 0.42);
  return g;
}

/** Switches an archive cabinet between its closed model and fully-opened model */
export function setArchiveCabinetOpen(cabinetGroup: THREE.Group, isOpen: boolean): void {
  const closedModel = cabinetGroup.userData.cabinetClosedModel as THREE.Group | undefined;
  const openModel = cabinetGroup.userData.cabinetOpenModel as THREE.Group | undefined;
  if (closedModel) closedModel.visible = !isOpen;
  if (openModel) openModel.visible = isOpen;
  cabinetGroup.userData.cabinetIsOpen = isOpen;
}

/**
 * Dual-model 15-drawer steel archive cabinet (1.18 x 2.0 x 0.58m):
 *  - `closedModel` (ArchiveCabinetClosedModel): all 15 drawers flush shut, sealed top carton.
 *  - `openModel`   (ArchiveCabinetOpenModel): hollow multi-cubby steel carcass with ALL 15 drawers
 *    pulled out on steel glide rails and EVERY interior folder, ring binder, archive box, and top
 *    storage carton flipped wide open exposing documents.
 */
export function createArchiveCabinet(
  mats: LabMaterialLibrary,
  options?: {
    pulledDrawer?: number;
    tilted?: boolean;
    initialOpen?: boolean;
    seed?: number;
    hasTopBox?: boolean;
    label?: string;
  },
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ArchiveCabinet';
  const seed = options?.seed ?? 17;
  const hasTopBox = options?.hasTopBox !== false;
  const initialOpen = Boolean(options?.initialOpen);

  // Deterministic pseudo-random helper for organic staggered pull depths & document angles
  const det = (idx: number, salt: number) => {
    const raw = Math.sin((seed * 73.1 + idx * 19.7 + salt * 31.3) * 12.9898) * 43758.5453;
    return raw - Math.floor(raw);
  };

  const tabMats = [mats.redValve, mats.concreteBlue, mats.hazardYellow];
  const dw = 0.345;
  const dh = 0.31;

  // Helper to attach anchored brass card-frame + U-shaped pull handle on a drawer faceplate
  const addDrawerHardware = (parent: THREE.Group, x: number, y: number, faceFrontZ: number) => {
    const cardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.044, 0.014), mats.brassMetal);
    cardFrame.position.set(x, y + 0.055, faceFrontZ + 0.007);
    const cardInsert = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.028, 0.016), mats.fabricPale);
    cardInsert.position.set(x, y + 0.055, faceFrontZ + 0.008);

    // Anchored U-pull handle: two side posts bolted flush to faceplate + cross bar
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.018, 0.016), mats.brassMetal);
    handleBar.position.set(x, y - 0.032, faceFrontZ + 0.028);
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.024), mats.brassMetal);
    postL.position.set(x - 0.05, y - 0.032, faceFrontZ + 0.012);
    const postR = postL.clone();
    postR.position.x = x + 0.05;
    parent.add(cardFrame, cardInsert, handleBar, postL, postR);
  };

  // ============================================================================
  // MODEL 1: CLOSED MODEL (未打開 — 所有抽屜與頂部檔案箱皆完全關閉)
  // ============================================================================
  const closedModel = new THREE.Group();
  closedModel.name = 'ArchiveCabinetClosedModel';
  closedModel.userData.cabinetModelVariant = 'closed';

  const closedPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 0.54), mats.rustedMetal);
  closedPlinth.position.y = 0.04;
  closedPlinth.receiveShadow = true;

  const closedBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.92, 0.58), mats.darkMetal);
  closedBody.position.y = 1.04;
  closedBody.castShadow = true;
  closedBody.receiveShadow = true;

  const closedCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 0.62), mats.rustedMetal);
  closedCap.position.y = 2.02;
  closedCap.castShadow = true;
  closedCap.receiveShadow = true;

  const closedPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.018), mats.fabricPale);
  closedPlate.position.set(0, 1.9, 0.296);
  closedModel.add(closedPlinth, closedBody, closedCap, closedPlate);

  // 15 flush-shut drawers (5 rows x 3 columns)
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      const cx = (c - 1) * 0.37;
      const cy = 0.27 + r * 0.345;
      const face = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.026), mats.oliveDoor);
      face.name = 'DrawerFaceplate';
      face.position.set(cx, cy, 0.298);
      // Flush drawer panels do not cast their own shadow; the steel carcass above
      // carries the cabinet's silhouette shadow, so repeated panels stay out of
      // the shadow pass in dense archive rooms. They still receive contact light.
      face.userData.noShadowCast = true;
      face.castShadow = false;
      face.receiveShadow = true;
      closedModel.add(face);
      addDrawerHardware(closedModel, cx, cy, 0.311);
    }
  }

  // Optional sealed cardboard archive carton on top cap
  if (hasTopBox) {
    const topX = det(seed, 1) > 0.5 ? -0.24 : 0.22;
    const closedBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), mats.cardboardMat);
    closedBox.position.set(topX, 2.16, -0.02);
    closedBox.rotation.y = (det(seed, 2) - 0.5) * 0.16;
    closedBox.castShadow = true;
    closedBox.receiveShadow = true;
    const lidSeam = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.012, 0.045), mats.brassMetal);
    lidSeam.position.set(0, 0.122, 0);
    closedBox.add(lidSeam);
    closedModel.add(closedBox);
  }

  // ============================================================================
  // MODEL 2: OPEN MODEL (打開 — 鏤空櫃體、全部 15 個抽屜拉開且內部所有卷宗/夾/盒全數開啟)
  // ============================================================================
  const openModel = new THREE.Group();
  openModel.name = 'ArchiveCabinetOpenModel';
  openModel.userData.cabinetModelVariant = 'open';

  const openPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 0.54), mats.rustedMetal);
  openPlinth.position.y = 0.04;
  openPlinth.receiveShadow = true;

  // Hollow steel carcass (back + left + right + top cap + internal shelves & mullions)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.92, 0.04), mats.darkMetal);
  backWall.position.set(0, 1.04, -0.27);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.92, 0.58), mats.darkMetal);
  leftWall.position.set(-0.57, 1.04, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = leftWall.clone();
  rightWall.position.x = 0.57;

  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.15, 0.54), mats.darkMetal);
  headerBar.position.set(0, 1.925, 0);

  const openCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 0.62), mats.rustedMetal);
  openCap.position.y = 2.02;
  openCap.castShadow = true;
  openCap.receiveShadow = true;

  const openPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.018), mats.fabricPale);
  openPlate.position.set(0, 1.9, 0.278);

  openModel.add(openPlinth, backWall, leftWall, rightWall, headerBar, openCap, openPlate);

  // Internal horizontal shelves (4 dividers separating 5 rows) & vertical mullions (2 separating 3 cols)
  for (let r = 0; r < 4; r++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.022, 0.52), mats.darkMetal);
    shelf.position.set(0, 0.44 + r * 0.345, -0.01);
    openModel.add(shelf);
  }
  for (const mx of [-0.185, 0.185]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.84, 0.52), mats.darkMetal);
    mullion.position.set(mx, 1.0, -0.01);
    openModel.add(mullion);
  }

  // ALL 15 drawers pulled wide open with hollow trays, glide rails & opened contents inside EVERY drawer
  const trayDepth = 0.44;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cx = (c - 1) * 0.37;
      const cy = 0.27 + r * 0.345;
      // Eye-level rows pull slightly further; all 15 drawers clearly extended (0.22m..0.35m)
      const rowBonus = r === 2 || r === 3 ? 0.055 : r === 1 ? 0.03 : 0;
      const pullDist = 0.22 + rowBonus + det(idx, 3) * 0.075;

      const drawerGroup = new THREE.Group();
      drawerGroup.name = `OpenDrawer_${r}_${c}`;
      drawerGroup.userData.isOpenDrawer = true;
      drawerGroup.userData.hasOpenedContents = true;
      drawerGroup.userData.pullDistance = pullDist;
      drawerGroup.position.set(cx, cy, 0.29 + pullDist);

      // Front drawer faceplate + anchored brass label & handle
      const face = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.024), mats.oliveDoor);
      face.name = 'DrawerFaceplate';
      face.position.set(0, 0, 0);
      // Open drawer faceplate shares the carcass shadow; skip its own shadow pass.
      face.userData.noShadowCast = true;
      face.castShadow = false;
      face.receiveShadow = true;
      drawerGroup.add(face);
      addDrawerHardware(drawerGroup, 0, 0, 0.012);

      // Hollow open-top steel drawer tray extending back into cabinet carcass
      const trayBottom = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.018, trayDepth), mats.darkMetal);
      trayBottom.position.set(0, -0.132, -trayDepth * 0.5 - 0.01);
      const trayLeft = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.2, trayDepth), mats.oliveDoor);
      trayLeft.position.set(-0.15, -0.035, -trayDepth * 0.5 - 0.01);
      const trayRight = trayLeft.clone();
      trayRight.position.x = 0.15;
      const trayBack = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.2, 0.018), mats.darkMetal);
      trayBack.position.set(0, -0.035, -trayDepth - 0.01);

      // Steel telescopic slide rails anchored back into carcass
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, trayDepth + 0.12), mats.rustedMetal);
      railL.position.set(-0.162, -0.06, -trayDepth * 0.5 - 0.06);
      const railR = railL.clone();
      railR.position.x = 0.162;

      drawerGroup.add(trayBottom, trayLeft, trayRight, trayBack, railL, railR);

      // Interior opened archive items (every single drawer has all interior objects in OPEN state!)
      const contentVariant = (idx + seed) % 3;
      const tabMat = tabMats[(idx + seed) % tabMats.length];

      if (contentVariant === 0) {
        // Variant 0: Fanned-open manila hanging file folders with protruding loose sheets
        for (let f = 0; f < 4; f++) {
          const zPos = -0.08 - f * 0.082;
          const openAngle = -0.28 + f * 0.19;
          const folderLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.23, 0.012), mats.cardboardMat);
          folderLeaf.position.set((det(idx, 10 + f) - 0.5) * 0.018, 0.022, zPos);
          folderLeaf.rotation.x = openAngle;
          // Interior fanned leaves are thin clutter behind the pulled drawer; the
          // carcass carries the silhouette shadow, so keep them out of the pass.
          folderLeaf.userData.noShadowCast = true;
          drawerGroup.add(folderLeaf);

          const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.245, 0.006), mats.paper);
          sheet.position.set((det(idx, 20 + f) - 0.5) * 0.024, 0.044, zPos + 0.012);
          sheet.rotation.x = openAngle + 0.08;
          sheet.rotation.z = (det(idx, 30 + f) - 0.5) * 0.14;
          sheet.userData.noShadowCast = true;
          drawerGroup.add(sheet);
        }
        // Colored classification tab marker poking above the open folders
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.04, 0.008), tabMat);
        tab.position.set(-0.07 + (c - 1) * 0.03, 0.15, -0.14);
        drawerGroup.add(tab);
      } else if (contentVariant === 1) {
        // Variant 1: Hardcover archival binder/dossier split wide open with fanned cream pages
        const coverBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.23, 0.014), mats.leatherOld);
        coverBack.position.set(0, 0.012, -0.25);
        coverBack.rotation.x = -0.38;
        coverBack.userData.noShadowCast = true;
        const coverFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.23, 0.014), mats.leatherOld);
        coverFront.position.set(0, 0.012, -0.12);
        coverFront.rotation.x = 0.36;
        coverFront.userData.noShadowCast = true;

        const fannedPagesA = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.235, 0.02), mats.paper);
        fannedPagesA.position.set(0, 0.036, -0.21);
        fannedPagesA.rotation.x = -0.2;
        fannedPagesA.userData.noShadowCast = true;
        const fannedPagesB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.235, 0.02), mats.paper);
        fannedPagesB.position.set(0.01, 0.04, -0.155);
        fannedPagesB.rotation.x = 0.18;
        fannedPagesB.userData.noShadowCast = true;

        // Curled page draping over front rim of the open drawer
        const spilledSheet = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.008, 0.14), mats.paper);
        spilledSheet.position.set((det(idx, 40) - 0.5) * 0.04, 0.156, -0.02);
        spilledSheet.rotation.x = 0.34;
        spilledSheet.rotation.y = (det(idx, 41) - 0.5) * 0.32;
        spilledSheet.userData.noShadowCast = true;

        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.008), tabMat);
        ribbon.position.set(0.08, 0.15, -0.19);

        drawerGroup.add(coverBack, coverFront, fannedPagesA, fannedPagesB, spilledSheet, ribbon);
      } else {
        // Variant 2: Inner archive card box with hinged lid flipped wide open exposing index cards & envelopes
        const innerBoxBody = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.14, 0.26), mats.cardboardMat);
        innerBoxBody.position.set(0, -0.048, -0.18);

        // Hinged box lid flipped wide open backward
        const openLid = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.014, 0.24), mats.cardboardMat);
        openLid.position.set(0, 0.11, -0.32);
        openLid.rotation.x = -1.18;

        // Standing index cards & opened envelopes protruding out of the open box
        for (let k = 0; k < 3; k++) {
          const card = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.185, 0.014), mats.paper);
          card.position.set((k - 1) * 0.012, 0.048 + k * 0.008, -0.11 - k * 0.068);
          card.rotation.x = -0.14 + k * 0.16;
          card.rotation.z = (det(idx, 50 + k) - 0.5) * 0.12;
          card.userData.noShadowCast = true;
          drawerGroup.add(card);
        }
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.04, 0.008), tabMat);
        tab.position.set(0.05, 0.15, -0.15);

        drawerGroup.add(innerBoxBody, openLid, tab);
      }

      openModel.add(drawerGroup);
    }
  }

  // Optional top archive box in OPEN state: hollow walls, 4 flaps folded wide open, folders poking out!
  if (hasTopBox) {
    const topX = det(seed, 1) > 0.5 ? -0.24 : 0.22;
    const openTopBox = new THREE.Group();
    openTopBox.name = 'OpenTopArchiveBox';
    openTopBox.position.set(topX, 2.04, -0.02);
    openTopBox.rotation.y = (det(seed, 2) - 0.5) * 0.16;

    const bw = 0.46;
    const bh = 0.23;
    const bd = 0.34;
    const t = 0.016;
    const bBottom = new THREE.Mesh(new THREE.BoxGeometry(bw, t, bd), mats.cardboardMat);
    bBottom.position.y = t * 0.5;
    const bFront = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, t), mats.cardboardMat);
    bFront.position.set(0, bh * 0.5, bd * 0.5 - t * 0.5);
    const bBack = bFront.clone();
    bBack.position.z = -bd * 0.5 + t * 0.5;
    const bLeft = new THREE.Mesh(new THREE.BoxGeometry(t, bh, bd), mats.cardboardMat);
    bLeft.position.set(-bw * 0.5 + t * 0.5, bh * 0.5, 0);
    const bRight = bLeft.clone();
    bRight.position.x = bw * 0.5 - t * 0.5;

    // 4 cardboard flaps folded wide open outward
    const flapF = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.012, bd * 0.45), mats.cardboardMat);
    flapF.position.set(0, bh + 0.025, bd * 0.5 + 0.06);
    flapF.rotation.x = 0.92;
    const flapB = flapF.clone();
    flapB.position.set(0, bh + 0.025, -bd * 0.5 - 0.06);
    flapB.rotation.x = -0.92;
    const flapL = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.36, 0.012, bd * 0.92), mats.cardboardMat);
    flapL.position.set(-bw * 0.5 - 0.055, bh + 0.02, 0);
    flapL.rotation.z = -0.88;
    const flapR = flapL.clone();
    flapR.position.set(bw * 0.5 + 0.055, bh + 0.02, 0);
    flapR.rotation.z = 0.88;

    // Fanned-open folders & loose files sticking out of the open top box
    const topFolder1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.02), mats.leatherOld);
    topFolder1.position.set(-0.04, 0.16, -0.04);
    topFolder1.rotation.x = -0.22;
    topFolder1.rotation.z = 0.12;
    const topPapers = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.03), mats.paper);
    topPapers.position.set(0.03, 0.18, 0.02);
    topPapers.rotation.x = 0.18;
    topPapers.rotation.z = -0.09;

    openTopBox.add(
      bBottom,
      bFront,
      bBack,
      bLeft,
      bRight,
      flapF,
      flapB,
      flapL,
      flapR,
      topFolder1,
      topPapers,
    );
    openModel.add(openTopBox);
  }

  g.add(closedModel, openModel);

  // Store dual-model metadata & exact local collider dimensions
  g.userData.isArchiveCabinet = true;
  g.userData.cabinetClosedModel = closedModel;
  g.userData.cabinetOpenModel = openModel;
  g.userData.cabinetLabel = options?.label ?? '鋼製十五屜檔案櫃';
  g.userData.closedHalfSize = [0.60, 0.30];
  g.userData.openExtraFrontZ = 0.36;

  setArchiveCabinetOpen(g, initialOpen);

  if (options?.tilted) g.rotation.z = 0.04;
  addContactShadow(g, mats, 1.4, 0.92, 0.52);
  return g;
}

/** 2.2m steel grille hiding locker with interior hook & hanging coat */
export function createHidingLocker(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HidingLocker';
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.43, 0.37];
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.2, 0.06), mats.darkMetal);
  back.position.set(0, 1.1, -0.35);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.72), mats.darkMetal);
  left.position.set(-0.4, 1.1, 0);
  const right = left.clone();
  right.position.x = 0.4;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.74), mats.rustedMetal);
  top.position.set(0, 2.2, 0);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.74), mats.darkMetal);
  bottom.position.set(0, 0.03, 0);
  g.add(back, left, right, top, bottom);

  // Interior hanging rail with two peg hooks, kept above the coat silhouette.
  const railRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.7, 8), mats.brushedSteel);
  railRod.rotation.z = Math.PI / 2;
  railRod.position.set(0, 1.95, -0.1);
  g.add(railRod);
  for (const hx of [-0.18, 0.18]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), mats.brassMetal);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(hx, 1.9, -0.1);
    g.add(peg);
  }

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
  // Hinge knuckles on the pivot edge and a pull handle on the free edge.
  for (const hy of [0.5, 1.7]) {
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), mats.steelBlast);
    knuckle.position.set(0.025, hy, 0);
    doorPivot.add(knuckle);
  }
  const pull = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), mats.brassMetal);
  pull.position.set(0.7, 1.05, 0.04);
  doorPivot.add(pull);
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
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.6, 0.36];
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.68), mats.darkMetal);
  base.position.y = 0.425;
  base.castShadow = true;
  base.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.72), mats.steelBlast);
  top.position.set(0, 0.96, -0.04);
  top.rotation.x = 0.32;
  g.add(base, top);

  // Side cheek plates under the worktop, inside the existing base footprint.
  for (const sx of [-0.5, 0.5]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.6), mats.darkMetal);
    cheek.position.set(sx, 0.39, 0);
    cheek.castShadow = true;
    g.add(cheek);
  }
  // Rear upstand and lower kick plate close the cabinet silhouette.
  const upstand = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.03), mats.steelBlast);
  upstand.position.set(0, 0.82, -0.3);
  g.add(upstand);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.02), mats.darkMetal);
  kick.position.set(0, 0.06, 0.325);
  g.add(kick);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.02, 0.012), mats.darkMetal);
  seam.position.set(0, 0.78, 0.345);
  g.add(seam);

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
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [1.0, 0.3];
  const rng = makeRng(seed);
  // 4 upright corner posts
  addCornerPosts(g, mats.rustedMetal, 2.0, 0.58, 2.0, 0.045, 0.04, 0.02);
  // 4 shelves + bottles/drums
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.16 + tier * 0.56;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.58), mats.darkMetal);
    deck.position.y = y;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Deck edge lips and a rear guard rail keep bottles from sliding off.
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.018), mats.steelBlast);
    lip.position.set(0, y + 0.03, 0.26);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.018), mats.steelBlast);
    guard.position.set(0, y + 0.04, -0.26);
    g.add(lip, guard);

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
  // Top header beam tying the four corner posts together.
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.045), mats.rustedMetal);
  header.position.y = 1.96;
  g.add(header);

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

  // Ceiling reflector sheet seated on top of the ballast housing (same bounds).
  const reflector = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.012, 0.15), mats.brushedSteel);
  reflector.position.y = 0.034;
  g.add(reflector);

  const tubeMat = new THREE.MeshStandardMaterial({
    color: lit ? color : 0x565a5e,
    emissive: lit ? color : 0x000000,
    emissiveIntensity: lit ? 2.1 : 0.0,
    roughness: 0.4,
  });
  // Dual parallel tubes beneath the housing, one per socket channel.
  for (const tz of [-0.045, 0.045]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 8), tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, -0.05, tz);
    g.add(tube);
  }

  // End sockets at both tube ends; the left socket keeps the blackened burn mark.
  const socketGeo = new THREE.BoxGeometry(0.045, 0.05, 0.12);
  for (const sx of [-0.59, 0.59]) {
    const socket = new THREE.Mesh(socketGeo, mats.darkMetal);
    socket.position.set(sx, -0.05, 0);
    g.add(socket);
  }
  const burnEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.14, 8), mats.darkMetal);
  burnEnd.rotation.z = Math.PI / 2;
  burnEnd.position.set(-0.52, -0.05, 0);
  g.add(burnEnd);

  // Two ceiling mounting clips bridging housing to the soffit.
  for (const sx of [-0.45, 0.45]) {
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.1), mats.darkMetal);
    clip.position.set(sx, 0.045, 0);
    g.add(clip);
  }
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
    const mat = mats.scuffDecalMat;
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
  const points = new THREE.Points(geo, mat);
  points.userData.isAtmosphereParticles = true;
  points.userData.particleKind = options?.isMist ? 'mist' : 'dust';
  return points;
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
  g.userData.isRoomShell = true;
  const { width: w, depth: d, height: h } = options;

  const makePlane = (pw: number, ph: number) => {
    const geo = new THREE.PlaneGeometry(pw, ph);
    geo.setAttribute('uv2', geo.attributes.uv);
    return geo;
  };

  const floor = new THREE.Mesh(makePlane(w, d), options.floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.isRoomShell = true;
  g.add(floor);

  const ceiling = new THREE.Mesh(makePlane(w, d), options.ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = h;
  ceiling.receiveShadow = true;
  ceiling.userData.isRoomShell = true;
  g.add(ceiling);

  const north = new THREE.Mesh(makePlane(w, h), options.northMat);
  north.position.set(0, h / 2, -d / 2);
  north.receiveShadow = true;
  north.userData.isRoomShell = true;
  north.userData.wallSide = 'north';
  north.userData.wallSpan = w;
  north.userData.wallHeight = h;
  north.userData.wallCoord = -d / 2;
  g.add(north);

  const south = new THREE.Mesh(makePlane(w, h), options.southMat);
  south.rotation.y = Math.PI;
  south.position.set(0, h / 2, d / 2);
  south.receiveShadow = true;
  south.userData.isRoomShell = true;
  south.userData.wallSide = 'south';
  south.userData.wallSpan = w;
  south.userData.wallHeight = h;
  south.userData.wallCoord = d / 2;
  g.add(south);

  const east = new THREE.Mesh(makePlane(d, h), options.eastMat);
  east.rotation.y = -Math.PI / 2;
  east.position.set(w / 2, h / 2, 0);
  east.receiveShadow = true;
  east.userData.isRoomShell = true;
  east.userData.wallSide = 'east';
  east.userData.wallSpan = d;
  east.userData.wallHeight = h;
  east.userData.wallCoord = w / 2;
  g.add(east);

  const west = new THREE.Mesh(makePlane(d, h), options.westMat);
  west.rotation.y = Math.PI / 2;
  west.position.set(-w / 2, h / 2, 0);
  west.receiveShadow = true;
  west.userData.isRoomShell = true;
  west.userData.wallSide = 'west';
  west.userData.wallSpan = d;
  west.userData.wallHeight = h;
  west.userData.wallCoord = -w / 2;
  g.add(west);

  // R15 trim: inset skirting boards along the four wall feet and slim 8-segment
  // corner posts. Trim primitives are Box / Cylinder only — never PlaneGeometry —
  // so shell-truth tests and portal seating never misread them as the floor or
  // ceiling plane. Materials reuse the passed wall / floor keys; no new texture.
  const SKIRT_H = 0.12;
  const SKIRT_T = 0.024;
  const SKIRT_GAP = 0.003;
  const addSkirt = (
    geo: THREE.BoxGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const strip = new THREE.Mesh(geo, mat);
    strip.position.set(x, y, z);
    strip.receiveShadow = true;
    strip.userData.isShellTrim = 'skirting';
    g.add(strip);
  };
  addSkirt(new THREE.BoxGeometry(w, SKIRT_H, SKIRT_T), options.northMat, 0, SKIRT_H / 2, -d / 2 + SKIRT_T / 2 + SKIRT_GAP);
  addSkirt(new THREE.BoxGeometry(w, SKIRT_H, SKIRT_T), options.southMat, 0, SKIRT_H / 2, d / 2 - SKIRT_T / 2 - SKIRT_GAP);
  addSkirt(new THREE.BoxGeometry(SKIRT_T, SKIRT_H, Math.max(0.1, d - SKIRT_T * 2)), options.eastMat, w / 2 - SKIRT_T / 2 - SKIRT_GAP, SKIRT_H / 2, 0);
  addSkirt(new THREE.BoxGeometry(SKIRT_T, SKIRT_H, Math.max(0.1, d - SKIRT_T * 2)), options.westMat, -w / 2 + SKIRT_T / 2 + SKIRT_GAP, SKIRT_H / 2, 0);

  const POST_R = 0.026;
  const postInset = POST_R + 0.002;
  for (const px of [-1, 1] as const) {
    for (const pz of [-1, 1] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(POST_R, POST_R, h, 8), options.floorMat);
      post.position.set(px * (w / 2 - postInset), h / 2, pz * (d / 2 - postInset));
      post.castShadow = true;
      post.receiveShadow = true;
      post.userData.isShellTrim = 'cornerPost';
      g.add(post);
    }
  }

  // Subtle architectural crevice ambient occlusion bands along floor-wall & ceiling-wall perimeters
  const aoStripMat = new THREE.MeshBasicMaterial({
    color: 0x050608,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const bandD = Math.min(0.32, Math.min(w, d) * 0.12);
  const addPerimBand = (y: number, rotX: number) => {
    const nb = new THREE.Mesh(new THREE.PlaneGeometry(w, bandD), aoStripMat);
    nb.rotation.x = rotX;
    nb.position.set(0, y, -d / 2 + bandD / 2);
    const sb = nb.clone();
    sb.position.z = d / 2 - bandD / 2;
    const eb = new THREE.Mesh(new THREE.PlaneGeometry(bandD, Math.max(0.1, d - bandD * 2)), aoStripMat);
    eb.rotation.x = rotX;
    eb.position.set(w / 2 - bandD / 2, y, 0);
    const wb = eb.clone();
    wb.position.x = -w / 2 + bandD / 2;
    g.add(nb, sb, eb, wb);
  };
  addPerimBand(0.005, -Math.PI / 2);
  addPerimBand(h - 0.005, Math.PI / 2);

  return g;
}

/* =========================================================================
 * R12 shared low-poly lab primitives and reusable panel/leg helpers.
 *
 * All grounded pieces place their local origin on the finished floor plane
 * (y = 0), measured in metres, scaled for the 1.7 m eye-height lab. Pieces
 * that hang from a ceiling or mount on a pipe keep their origin at the mount
 * face instead; that is flagged in `userData.mountOrigin`. Geometry is plain
 * Box / Cylinder / Sphere / Cone / Torus primitives only — no GLB or texture.
 * ========================================================================= */

export interface PanelBoxOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Raised darker seam strips along the panel's front top/bottom edges. */
  seam?: boolean;
  seamMaterial?: THREE.Material;
  /** Corner mounting bolt heads on the front face. */
  bolts?: boolean;
  boltMaterial?: THREE.Material;
  rotation?: [number, number, number];
}

/**
 * Reusable low-poly panel box with optional edge seam strips and corner
 * mounting fasteners. Balances polygon count against visible layering so
 * builders do not repeat the same stacked-box detail inline.
 */
export function addPanelBox(
  parent: THREE.Object3D,
  mats: LabMaterialLibrary,
  material: THREE.Material,
  size: { w: number; h: number; d: number },
  position: { x: number; y: number; z: number },
  options?: PanelBoxOptions,
): THREE.Mesh {
  const panel = new THREE.Mesh(new THREE.BoxGeometry(size.w, size.h, size.d), material);
  panel.position.set(position.x, position.y, position.z);
  if (options?.rotation) panel.rotation.set(options.rotation[0], options.rotation[1], options.rotation[2]);
  panel.castShadow = options?.castShadow ?? true;
  panel.receiveShadow = options?.receiveShadow ?? true;
  parent.add(panel);

  if (options?.seam) {
    const seamMat = options.seamMaterial ?? mats.darkMetal;
    const stripH = Math.min(0.03, size.h * 0.18);
    for (const sy of [-size.h / 2 + stripH, size.h / 2 - stripH]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(size.w * 0.96, stripH, 0.012), seamMat);
      strip.position.set(position.x, position.y + sy, position.z + size.d / 2 + 0.007);
      parent.add(strip);
    }
  }

  if (options?.bolts) {
    const boltMat = options.boltMaterial ?? mats.rustedMetal;
    const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6);
    const insetX = size.w / 2 - 0.04;
    const insetY = size.h / 2 - 0.04;
    for (const bx of [-insetX, insetX]) {
      for (const by of [-insetY, insetY]) {
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(position.x + bx, position.y + by, position.z + size.d / 2 + 0.008);
        parent.add(bolt);
      }
    }
  }

  return panel;
}

/** Square-section grounded leg with a small foot plate; origin at floor. */
export function addSquareLeg(
  parent: THREE.Object3D,
  material: THREE.Material,
  x: number,
  z: number,
  height: number,
  thickness: number,
): THREE.Mesh {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, thickness), material);
  leg.position.set(x, height / 2, z);
  leg.castShadow = true;
  leg.receiveShadow = true;
  parent.add(leg);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(thickness * 1.6, 0.02, thickness * 1.6), material);
  foot.position.set(x, 0.01, z);
  parent.add(foot);
  return leg;
}

/**
 * Four slim open-shelf corner posts (no foot plate). Extracted from the
 * repeated upright loops in the reagent shelf and glassware rack; origin on
 * the floor, posts rise to `height`.
 */
export function addCornerPosts(
  parent: THREE.Object3D,
  material: THREE.Material,
  w: number,
  d: number,
  height: number,
  thickness: number,
  insetX = thickness + 0.02,
  insetZ = insetX,
): THREE.Mesh[] {
  const posts: THREE.Mesh[] = [];
  for (const x of [-w / 2 + insetX, w / 2 - insetX]) {
    for (const z of [-d / 2 + insetZ, d / 2 - insetZ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, thickness), material);
      post.position.set(x, height / 2, z);
      post.castShadow = true;
      parent.add(post);
      posts.push(post);
    }
  }
  return posts;
}

/**
 * Edge lip(s) around a shelf, tray or cart deck. Extracted from the repeated
 * front/back tray lips on the supply cart, bench lower shelf and wall shelf;
 * `y` is the lip base, `height` the strip rise. Sides default to all four;
 * disable each unwanted edge explicitly in `sides` (an omitted flag stays on).
 * Front faces +z.
 */
export function addShelfLip(
  parent: THREE.Object3D,
  material: THREE.Material,
  w: number,
  d: number,
  y: number,
  height: number,
  options: { sides?: { front?: boolean; back?: boolean; left?: boolean; right?: boolean }; thickness?: number } = {},
): THREE.Mesh[] {
  const sides = { front: true, back: true, left: true, right: true, ...(options.sides ?? {}) };
  const t = options.thickness ?? 0.015;
  const lips: THREE.Mesh[] = [];
  const add = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    parent.add(mesh);
    lips.push(mesh);
  };
  if (sides.front) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w, height, t), material);
    lip.position.set(0, y + height / 2, d / 2 - t / 2);
    add(lip);
  }
  if (sides.back) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w, height, t), material);
    lip.position.set(0, y + height / 2, -d / 2 + t / 2);
    add(lip);
  }
  if (sides.left) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(t, height, d - t * 2), material);
    lip.position.set(-w / 2 + t / 2, y + height / 2, 0);
    add(lip);
  }
  if (sides.right) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(t, height, d - t * 2), material);
    lip.position.set(w / 2 - t / 2, y + height / 2, 0);
    add(lip);
  }
  return lips;
}

/**
 * Inset plinth frame rails under a cabinet, locker or cart. Four slim bottom
 * rails sit on the floor around the footprint; `y`/`height` describe the rail
 * box, `inset` pulls the rails inside the cabinet face. Origin at floor.
 */
export function addPlinthRails(
  parent: THREE.Object3D,
  material: THREE.Material,
  w: number,
  d: number,
  height: number,
  inset: number,
): THREE.Mesh[] {
  const t = Math.min(0.06, height);
  const cw = w - inset * 2;
  const cd = d - inset * 2;
  const rails: THREE.Mesh[] = [];
  const add = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    parent.add(mesh);
    rails.push(mesh);
  };
  for (const z of [-cd / 2, cd / 2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(cw, height, t), material);
    rail.position.set(0, height / 2, z);
    add(rail);
  }
  for (const x of [-cw / 2, cw / 2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(t, height, cd - t * 2), material);
    rail.position.set(x, height / 2, 0);
    add(rail);
  }
  return rails;
}

/* --- Reusable bench-top glassware (origin at the base centre) ------------- */

/** Low beaker: open clear-glass cup with a short liquid fill line. */
export function createGlassBeaker(
  mats: LabMaterialLibrary,
  radius = 0.05,
  height = 0.12,
  liquidMaterial?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, height, 10, 1, true),
    mats.clearGlass,
  );
  wall.position.y = height / 2;
  g.add(wall);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.01, 10), mats.clearGlass);
  bottom.position.y = 0.005;
  g.add(bottom);
  if (liquidMaterial) {
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.86, radius * 0.8, height * 0.45, 10),
      liquidMaterial,
    );
    fill.position.y = height * 0.24;
    g.add(fill);
  }
  return g;
}

/** Round-bottom flask: spherical body, narrow neck, optional liquid. */
export function createRoundFlask(
  mats: LabMaterialLibrary,
  radius = 0.07,
  neckHeight = 0.1,
  liquidMaterial?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), mats.clearGlass);
  body.position.y = radius;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, neckHeight, 8, 1, true), mats.clearGlass);
  neck.position.y = radius * 2 + neckHeight / 2 - 0.01;
  g.add(neck);
  if (liquidMaterial) {
    const fill = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.82, 10, 6), liquidMaterial);
    fill.scale.y = 0.7;
    fill.position.y = radius * 0.72;
    g.add(fill);
  }
  return g;
}

/** Tall graduated cylinder: straight clear tube with heavy base. */
export function createGraduatedCylinder(
  mats: LabMaterialLibrary,
  radius = 0.035,
  height = 0.22,
  liquidMaterial?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.5, radius * 1.5, 0.025, 10), mats.clearGlass);
  base.position.y = 0.0125;
  g.add(base);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10, 1, true), mats.clearGlass);
  tube.position.y = 0.025 + height / 2;
  g.add(tube);
  if (liquidMaterial) {
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, height * 0.5, 10),
      liquidMaterial,
    );
    fill.position.y = 0.025 + height * 0.25;
    g.add(fill);
  }
  return g;
}

/** Pick a restrained reagent liquid by index for seeded glassware variation. */
function reagentLiquid(mats: LabMaterialLibrary, index: number): THREE.Material {
  const cycle = [mats.reagentLiquidCyan, mats.reagentLiquidAmber, mats.reagentLiquidCrimson];
  return cycle[((index % cycle.length) + cycle.length) % cycle.length];
}

/* --- Shared lab furniture and equipment (origin on the floor) ------------- */

/**
 * Fume hood: base cabinet, epoxy worktop, tiled splash panel, side cheeks,
 * lowered glass sash, dark interior cavity and top exhaust duct. ~1.2 × 0.75
 * × 2.1 m.
 */
export function createFumeHood(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.62, 0.4];

  const W = 1.2;
  const D = 0.75;

  addPanelBox(g, mats, mats.darkMetal, { w: W, h: 0.85, d: D }, { x: 0, y: 0.425, z: 0 }, { seam: true, bolts: true });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.05, D), mats.worktopEpoxyMat);
  top.position.y = 0.875;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const splash = new THREE.Mesh(new THREE.BoxGeometry(W, 1.1, 0.05), mats.whiteLabTile);
  splash.position.set(0, 1.45, -D / 2 + 0.025);
  g.add(splash);

  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, D), mats.steelBlast);
    cheek.position.set(side * (W / 2 - 0.025), 1.45, 0);
    cheek.castShadow = true;
    g.add(cheek);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(W, 0.34, D), mats.darkMetal);
  canopy.position.set(0, 1.92, 0);
  g.add(canopy);

  // Dark interior cavity recessed behind the lowered sash.
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.1, 0.7, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x07080a }),
  );
  cavity.position.set(0, 1.35, -D / 2 + 0.06);
  g.add(cavity);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.5, 0.015), mats.clearGlass);
  sash.position.set(0, 1.42, D / 2 - 0.08);
  g.add(sash);

  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 10), mats.rustedMetal);
  duct.position.set(0, 2.28, -0.1);
  g.add(duct);

  // Control strip with a red stop and green run button.
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.03), mats.steelBlast);
  strip.position.set(0.32, 0.92, D / 2 + 0.01);
  g.add(strip);
  const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), mats.redValve);
  stop.rotation.x = Math.PI / 2;
  stop.position.set(0.24, 0.92, D / 2 + 0.035);
  const run = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), mats.greenValve);
  run.rotation.x = Math.PI / 2;
  run.position.set(0.4, 0.92, D / 2 + 0.035);
  g.add(stop, run);

  addContactShadow(g, mats, W + 0.2, D + 0.2, 0.5);
  return g;
}

/**
 * Stainless laboratory bench: four square legs, lower shelf, steel top and a
 * rear upstand. ~1.8 × 0.7 × 0.9 m.
 */
export function createStainlessBench(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.9, 0.34];

  const W = 1.8;
  const D = 0.7;
  const topH = 0.88;

  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) {
    for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) {
      addSquareLeg(g, mats.darkMetal, x, z, topH - 0.06, 0.05);
    }
  }

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.03, D - 0.1), mats.steelBlast);
  shelf.position.y = 0.26;
  g.add(shelf);
  // Shelf edge lips + two longitudinal side stretchers tying the legs.
  addShelfLip(g, mats.steelBlast, W - 0.1, D - 0.1, 0.275, 0.05);
  for (const sz of [-D / 2 + 0.1, D / 2 - 0.1]) {
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.04, 0.04), mats.steelBlast);
    stretcher.position.set(0, 0.3, sz);
    g.add(stretcher);
  }

  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), mats.stainlessCartMat);
  top.position.y = topH;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const upstand = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, 0.03), mats.stainlessCartMat);
  upstand.position.set(0, topH + 0.07, -D / 2 + 0.015);
  g.add(upstand);

  // Under-top drawer fascia with two pull handles.
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.14, 0.04), mats.steelBlast);
  fascia.position.set(0, topH - 0.1, D / 2 - 0.02);
  g.add(fascia);
  for (const x of [-0.42, 0.42]) {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), mats.brassMetal);
    pull.position.set(x, topH - 0.1, D / 2 + 0.015);
    g.add(pull);
  }

  addContactShadow(g, mats, W + 0.15, D + 0.15, 0.48);
  return g;
}

/**
 * Floor-standing centrifuge: cabinet pedestal, cylindrical swing-head, hinged
 * round lid, control knobs and a small status lamp. ~0.6 × 0.6 × 1.45 m.
 */
export function createCentrifuge(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.32, 0.32];

  addPanelBox(g, mats, mats.steelBlast, { w: 0.55, h: 0.95, d: 0.55 }, { x: 0, y: 0.475, z: 0 }, { seam: true });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), mats.darkMetal);
  plinth.position.y = 0.03;
  g.add(plinth);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.34, 12), mats.stainlessCartMat);
  head.position.y = 1.12;
  head.castShadow = true;
  g.add(head);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 12), mats.darkMetal);
  lid.position.set(0, 1.32, -0.05);
  lid.rotation.x = -0.35;
  g.add(lid);

  for (const x of [-0.1, 0.0, 0.1]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), mats.brassMetal);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.7, 0.285);
    g.add(knob);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mats.bulkheadGlowCold);
  lamp.position.set(0.2, 0.82, 0.285);
  g.add(lamp);

  addContactShadow(g, mats, 0.7, 0.7, 0.5);
  return g;
}

/**
 * Analytical balance on a slim pedestal: glass draft shield, twin weighing
 * pans, base plinth. ~0.5 × 0.45 × 1.1 m.
 */
export function createAnalyticalBalance(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.28, 0.25];

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.38), mats.darkMetal);
  pedestal.position.y = 0.39;
  g.add(pedestal);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.44), mats.stainlessCartMat);
  base.position.y = 0.82;
  g.add(base);

  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.36), mats.clearGlass);
  shield.position.y = 1.01;
  g.add(shield);

  for (const x of [-0.11, 0.11]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.03, 10), mats.brassMetal);
    pan.position.set(x, 0.9, 0);
    g.add(pan);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.03), mats.brassMetal);
  beam.position.y = 0.95;
  g.add(beam);

  addContactShadow(g, mats, 0.6, 0.55, 0.48);
  return g;
}

/**
 * Titration stand: weighted base, vertical rod, clamp arm, burette with
 * reagent fill and a receiving flask. Origin on the floor, ~0.4 × 0.35 × 1.6 m.
 */
export function createTitrationStand(mats: LabMaterialLibrary, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.3), mats.darkMetal);
  base.position.y = 0.02;
  g.add(base);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 8), mats.brushedSteel);
  rod.position.set(-0.14, 0.79, 0);
  g.add(rod);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.025), mats.brushedSteel);
  arm.position.set(0.0, 1.25, 0);
  g.add(arm);
  const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), mats.rustedMetal);
  clamp.position.set(0.12, 1.25, 0);
  g.add(clamp);

  const burette = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 8, 1, true), mats.clearGlass);
  burette.position.set(0.12, 1.0, 0);
  g.add(burette);
  const buretteFill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.3, 8),
    reagentLiquid(mats, Math.floor(rng() * 3)),
  );
  buretteFill.position.set(0.12, 1.02, 0);
  g.add(buretteFill);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.07, 6), mats.clearGlass);
  tip.position.set(0.12, 0.71, 0);
  tip.rotation.x = Math.PI;
  g.add(tip);

  const flask = createRoundFlask(mats, 0.07, 0.06, reagentLiquid(mats, 1));
  flask.position.set(0.12, 0.04, 0);
  g.add(flask);

  addContactShadow(g, mats, 0.5, 0.4, 0.4);
  return g;
}

/**
 * Two-tier glassware rack populated with seeded beakers, flasks and graduated
 * cylinders. ~1.4 × 0.45 × 1.5 m, origin on the floor.
 */
export function createGlasswareRack(mats: LabMaterialLibrary, seed = 7): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.72, 0.26];
  const rng = makeRng(seed);
  const W = 1.4;
  const D = 0.45;

  addCornerPosts(g, mats.rustedMetal, W, D, 1.5, 0.04, 0.04);

  for (const tier of [0.18, 0.82]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.035, D), mats.steelBlast);
    deck.position.y = tier;
    g.add(deck);
    const count = 5;
    for (let i = 0; i < count; i++) {
      const bx = -W / 2 + 0.18 + (i / (count - 1)) * (W - 0.36) + (rng() - 0.5) * 0.06;
      const bz = (rng() - 0.5) * (D - 0.16);
      const kind = Math.floor(rng() * 3);
      const liquid = rng() < 0.6 ? reagentLiquid(mats, i) : undefined;
      let piece: THREE.Group;
      if (kind === 0) piece = createGlassBeaker(mats, 0.05, 0.12, liquid);
      else if (kind === 1) piece = createRoundFlask(mats, 0.065, 0.09, liquid);
      else piece = createGraduatedCylinder(mats, 0.032, 0.2, liquid);
      piece.position.set(bx, tier + 0.02, bz);
      g.add(piece);
    }
  }

  addContactShadow(g, mats, W + 0.15, D + 0.15, 0.46);
  return g;
}

/**
 * Sealed specimen jar: clear glass cylinder, metal lid, preserved liquid and a
 * low-poly suspended specimen blob. Origin at the base, ~0.34 m tall.
 */
export function createSpecimenJar(mats: LabMaterialLibrary, seed = 3): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);
  const R = 0.14;
  const H = 0.34;

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.95, H, 12, 1, true), mats.clearGlass);
  wall.position.y = H / 2;
  g.add(wall);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.015, 12), mats.clearGlass);
  bottom.position.y = 0.0075;
  g.add(bottom);

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.88, R * 0.84, H * 0.72, 12),
    reagentLiquid(mats, Math.floor(rng() * 3)),
  );
  liquid.position.y = H * 0.38;
  g.add(liquid);

  const specimen = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.07 + rng() * 0.03, 0),
    mats.bioMembrane,
  );
  specimen.position.set((rng() - 0.5) * 0.08, H * 0.45, (rng() - 0.5) * 0.08);
  specimen.rotation.set(rng() * 3, rng() * 3, 0);
  g.add(specimen);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.04, 12), mats.brassMetal);
  lid.position.y = H + 0.02;
  g.add(lid);

  return g;
}

/**
 * Pipe valve handwheel: valve body, stem and spoked wheel. Origin at the wheel
 * centre; builders mount it on a pipe run. ~0.3 m across.
 */
export function createValveHandwheel(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wheel-center';

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), mats.rustedMetal);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), mats.darkMetal);
  stem.position.z = 0.1;
  g.add(stem);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16), mats.redValve);
  wheel.position.z = 0.18;
  g.add(wheel);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), mats.redValve);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.18;
  g.add(hub);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.018), mats.redValve);
    spoke.position.z = 0.18;
    spoke.rotation.z = (i * Math.PI) / 4;
    g.add(spoke);
  }
  return g;
}

/**
 * Round pressure gauge: casing ring, pale dial face, needle and bottom stem.
 * Origin at the dial centre; ~0.24 m across.
 */
export function createPressureGauge(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'dial-center';

  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14), mats.darkMetal);
  casing.rotation.x = Math.PI / 2;
  g.add(casing);

  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.012, 14),
    new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.6 }),
  );
  face.rotation.x = Math.PI / 2;
  face.position.z = 0.026;
  g.add(face);

  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.006), mats.redValve);
  needle.position.set(0.02, 0.01, 0.034);
  needle.rotation.z = -0.6;
  g.add(needle);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), mats.brassMetal);
  stem.position.y = -0.16;
  g.add(stem);

  return g;
}

/**
 * Vertical lab boiler: riveted cylindrical tank, domed ends, four legs, side
 * pipes, a mounted gauge and restrained rust bands. ~1.0 × 1.0 × 2.1 m.
 */
export function createBoiler(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.5, 0.5];

  const R = 0.42;
  const bodyH = 1.5;

  for (const x of [-R * 0.7, R * 0.7]) {
    for (const z of [-R * 0.7, R * 0.7]) {
      addSquareLeg(g, mats.rustedMetal, x, z, 0.3, 0.06);
    }
  }

  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, bodyH, 14), mats.wetMetal);
  body.position.y = 0.3 + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const topDome = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.wetMetal);
  topDome.position.y = 0.3 + bodyH;
  g.add(topDome);
  const bottomDome = new THREE.Mesh(
    new THREE.SphereGeometry(R, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    mats.rustedMetal,
  );
  bottomDome.position.y = R;
  g.add(bottomDome);

  // Riveted seam bands near the ends.
  for (const y of [0.5, 1.7]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.025, 8, 18), mats.rustedMetal);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), mats.brassMetal);
      rivet.position.set(Math.cos(a) * R, y, Math.sin(a) * R);
      g.add(rivet);
    }
  }

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), mats.insulationPipe);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(R + 0.2, 1.2, 0);
  g.add(pipe);

  const gauge = createPressureGauge(mats);
  gauge.position.set(0.2, 1.55, R + 0.05);
  gauge.rotation.x = 0;
  g.add(gauge);

  addContactShadow(g, mats, 1.1, 1.1, 0.55);
  return g;
}

/**
 * Row of amber reagent bottles on a low tray, with varied heights and pale
 * label blocks. Origin on the tray base; ~1.2 × 0.3 × 0.45 m.
 */
export function createAmberReagentRow(mats: LabMaterialLibrary, seed = 11): THREE.Group {
  const g = new THREE.Group();
  const rng = makeRng(seed);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.3), mats.darkMetal);
  tray.position.y = 0.02;
  g.add(tray);

  const count = 6;
  for (let i = 0; i < count; i++) {
    const h = 0.22 + rng() * 0.18;
    const R = 0.045 + rng() * 0.015;
    const bx = -0.5 + (i / (count - 1)) * 1.0;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.9, h, 8), mats.amberPlastic);
    body.position.set(bx, 0.04 + h / 2, (rng() - 0.5) * 0.12);
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.45, R * 0.5, 0.07, 8), mats.amberPlastic);
    neck.position.set(bx, 0.04 + h + 0.035, body.position.z);
    g.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.5, R * 0.5, 0.03, 8), mats.darkMetal);
    cap.position.set(bx, 0.04 + h + 0.08, body.position.z);
    g.add(cap);
    const label = new THREE.Mesh(new THREE.BoxGeometry(R * 1.4, h * 0.4, 0.006), mats.paper);
    label.position.set(bx, 0.04 + h * 0.55, body.position.z + R * 0.95);
    g.add(label);
  }

  return g;
}

/**
 * Hanging frost / icicle cluster. Origin at the mounting rail (y = 0); icicles
 * hang downward into negative Y. Rail and tapered low-poly cones in iceFrost.
 */
export function createIcicleCluster(mats: LabMaterialLibrary, seed = 5, spread = 0.9): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'ceiling-rail';
  const rng = makeRng(seed);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(spread, 0.04, 0.08), mats.rustedMetal);
  g.add(rail);

  const count = 9;
  for (let i = 0; i < count; i++) {
    const x = -spread / 2 + (i / (count - 1)) * spread;
    const len = 0.12 + rng() * 0.3;
    const r = 0.02 + rng() * 0.025;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(r, len, 5), mats.iceFrost);
    icicle.position.set(x + (rng() - 0.5) * 0.06, -len / 2, (rng() - 0.5) * 0.06);
    icicle.rotation.x = Math.PI;
    g.add(icicle);
  }

  return g;
}

/**
 * Overhead cable tray: two side rails, cross rungs and bundled rubber/copper
 * cables. Origin at the tray centre; `length` in metres.
 */
export function createCableTray(mats: LabMaterialLibrary, length = 2.0): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'tray-centre';

  const D = 0.3;
  for (const z of [-D / 2, D / 2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 0.04), mats.darkMetal);
    rail.position.set(0, 0, z);
    g.add(rail);
  }

  const rungCount = Math.max(2, Math.round(length / 0.25));
  for (let i = 0; i <= rungCount; i++) {
    const x = -length / 2 + (i / rungCount) * length;
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, D), mats.steelBlast);
    rung.position.set(x, -0.02, 0);
    g.add(rung);
  }

  const cableCount = 4;
  for (let c = 0; c < cableCount; c++) {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, length * 0.96, 6),
      c % 2 === 0 ? mats.cableRubberMat : mats.copperWireMat,
    );
    cable.rotation.z = Math.PI / 2;
    cable.position.set(0, -0.035 - c * 0.012, (c - 1.5) * 0.06);
    g.add(cable);
  }

  return g;
}

/**
 * Tool workbench: steel top, legs, lower shelf, rear pegboard with hanging
 * tools, a bench vice and a drawer row. ~1.6 × 0.75 × 1.5 m, origin on floor.
 */
export function createToolWorkbench(mats: LabMaterialLibrary, seed = 13): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.8, 0.38];
  const rng = makeRng(seed);

  const W = 1.6;
  const D = 0.75;
  const topH = 0.86;

  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) {
    for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) {
      addSquareLeg(g, mats.darkMetal, x, z, topH - 0.05, 0.05);
    }
  }

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.03, D - 0.1), mats.steelBlast);
  shelf.position.y = 0.24;
  g.add(shelf);

  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.07, D), mats.worktopEpoxyMat);
  top.position.y = topH;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const pegboard = new THREE.Mesh(new THREE.BoxGeometry(W, 0.6, 0.04), mats.woodWorn);
  pegboard.position.set(0, topH + 0.33, -D / 2 + 0.02);
  g.add(pegboard);

  // Hanging low-poly tools: wrench bars and hammer heads on the pegboard.
  for (let i = 0; i < 5; i++) {
    const x = -0.6 + i * 0.3;
    const tool = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.02), mats.brushedSteel);
    tool.position.set(x, topH + 0.3, -D / 2 + 0.05);
    tool.rotation.z = (rng() - 0.5) * 0.2;
    g.add(tool);
    const headT = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.03), mats.darkMetal);
    headT.position.set(x, topH + 0.43, -D / 2 + 0.05);
    g.add(headT);
  }

  // Bench vice clamped to the front-left corner.
  const viceBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), mats.rustedMetal);
  viceBase.position.set(-0.5, topH + 0.04, 0.2);
  g.add(viceBase);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), mats.brushedSteel);
  jaw.position.set(-0.5, topH + 0.12, 0.2);
  g.add(jaw);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), mats.darkMetal);
  screw.rotation.z = Math.PI / 2;
  screw.position.set(-0.5, topH + 0.08, 0.28);
  g.add(screw);

  // Drawer fascia under the top.
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.16, 0.04), mats.steelBlast);
  fascia.position.set(0, topH - 0.12, D / 2 - 0.02);
  g.add(fascia);

  addContactShadow(g, mats, W + 0.15, D + 0.15, 0.5);
  return g;
}

/* --- R13 shared low-poly clutter primitives (origin conventions per piece) */

/**
 * Upright oil drum: cylindrical body, top/bottom lids, two hoop bands, bung
 * and a faded label. ~0.55 m diameter × 0.9 m tall; origin on the floor.
 */
export function createOilDrum(mats: LabMaterialLibrary, seed = 1): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.3, 0.3];
  const rng = makeRng(seed);

  const R = 0.275;
  const H = 0.9;
  const bodyMat = rng() < 0.5 ? mats.rustedMetal : mats.darkMetal;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H - 0.08, 14), bodyMat);
  body.position.y = 0.04 + (H - 0.08) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (const y of [0.035, H - 0.035]) {
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.01, R * 1.01, 0.035, 14), mats.brushedSteel);
    lid.position.y = y;
    g.add(lid);
  }

  for (const y of [0.26, 0.62]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.016, 8, 18), mats.darkMetal);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }

  const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), mats.brassMetal);
  bung.position.set(0.1, H + 0.005, 0.05);
  g.add(bung);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.006), mats.paper);
  label.position.set(0, 0.48, R + 0.004);
  g.add(label);

  addContactShadow(g, mats, 0.7, 0.7, 0.5);
  return g;
}

/**
 * Floor-standing cable spool: two wooden flange discs, central barrel, wound
 * cable layers and a steel axle. ~0.7 m diameter × 0.56 m tall; origin on the
 * floor.
 */
export function createCableSpool(mats: LabMaterialLibrary, seed = 2): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.37, 0.37];
  const rng = makeRng(seed);

  const R = 0.35;
  const H = 0.56;
  const flangeT = 0.035;
  const barrelR = 0.16;
  const cableMat = rng() < 0.5 ? mats.cableRubberMat : mats.copperWireMat;

  const bottomFlange = new THREE.Mesh(new THREE.CylinderGeometry(R, R, flangeT, 14), mats.woodWorn);
  bottomFlange.position.y = flangeT / 2;
  bottomFlange.castShadow = true;
  g.add(bottomFlange);
  const topFlange = bottomFlange.clone();
  topFlange.position.y = H - flangeT / 2;
  g.add(topFlange);

  // Flange edge rims, three radial spokes per flange and a hub boss break up
  // the plain discs; kept inside the original R = 0.35 m footprint.
  for (const fy of [flangeT / 2, H - flangeT / 2]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.015, 0.014, 6, 14), mats.woodWorn);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = fy;
    g.add(rim);
    for (let k = 0; k < 3; k++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(R * 1.8, 0.02, 0.05), mats.woodWorn);
      spoke.rotation.y = (k * Math.PI) / 3;
      spoke.position.y = fy;
      g.add(spoke);
    }
  }
  const hubBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), mats.brushedSteel);
  hubBoss.position.y = H + 0.015;
  g.add(hubBoss);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR, barrelR, H - flangeT * 2, 12),
    mats.darkMetal,
  );
  barrel.position.y = H / 2;
  g.add(barrel);

  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const layerR = barrelR + 0.035 + i * 0.035;
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(layerR, layerR, (H - flangeT * 2) * 0.86, 14),
      cableMat,
    );
    coil.position.y = H / 2;
    g.add(coil);
  }

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H, 8), mats.brushedSteel);
  axle.position.y = H / 2;
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), mats.brushedSteel);
  stub.position.y = H + 0.025;
  g.add(axle, stub);

  addContactShadow(g, mats, 0.8, 0.8, 0.5);
  return g;
}

/**
 * Wall-mounted shelf: board plus two strap-and-diagonal brackets. Origin at
 * the wall face (z = 0), the board projects toward +z; `userData.mountOrigin`
 * marks the mounting plane.
 */
export function createWallShelf(mats: LabMaterialLibrary, seed = 3, width = 1.2): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wall-face';
  const rng = makeRng(seed);

  const depth = 0.28;
  const boardT = 0.045;
  const boardMat = rng() < 0.5 ? mats.steelBlast : mats.brushedSteel;
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, boardT, depth), boardMat);
  board.position.set(0, 0, depth / 2);
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);

  // Front retaining lip, rear wall cleat and backstop rail keep pieces from
  // sliding off; mounting plane stays z = 0 (wall-face).
  addShelfLip(g, boardMat, width, depth, -boardT / 2, 0.05, {
    sides: { front: true, back: false, left: false, right: false },
  });
  const cleat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.02), mats.darkMetal);
  cleat.position.set(0, 0, 0.015);
  g.add(cleat);
  const backstop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.02), mats.darkMetal);
  backstop.position.set(0, boardT / 2 + 0.02, 0.03);
  g.add(backstop);

  const bracketX = width / 2 - 0.12;
  for (const sx of [-bracketX, bracketX]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), mats.darkMetal);
    strap.position.set(sx, -0.11, 0.015);
    g.add(strap);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, depth * 0.9), mats.darkMetal);
    strut.position.set(sx, -0.1, depth * 0.45);
    strut.rotation.x = 0.5;
    g.add(strut);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6), mats.brassMetal);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(sx, -0.16, 0.035);
    g.add(bolt);
  }

  return g;
}

/**
 * Wall / ceiling ventilation grille: dark outer frame, recessed panel and
 * parallel tilted louvers. Origin at the frame centre on the mounting plane
 * (z = 0); `userData.mountOrigin` marks the mounting face.
 */
export function createVentGrille(mats: LabMaterialLibrary, width = 0.8, height = 0.4): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wall-face';

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.05), mats.darkMetal);
  frame.position.z = 0.025;
  g.add(frame);

  const recess = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.08, height - 0.08, 0.02),
    mats.ventGrilleMat,
  );
  recess.position.z = 0.035;
  g.add(recess);

  const slatCount = Math.max(3, Math.round(height / 0.07));
  for (let i = 0; i < slatCount; i++) {
    const y = -height / 2 + 0.06 + (i / (slatCount - 1)) * (height - 0.12);
    const slat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.025, 0.06), mats.steelBlast);
    slat.position.set(0, y, 0.05);
    slat.rotation.x = -0.45;
    g.add(slat);
  }

  return g;
}

/**
 * Staggered stack of storage crates (cardboard / frost stainless alternated),
 * each with seam strips, corner bolts and a tape strip. Origin on the floor
 * centre; `count` clamps to 1–4.
 */
export function createCrateStack(mats: LabMaterialLibrary, seed = 4, count = 3): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.5, 0.4];
  const rng = makeRng(seed);
  const n = Math.min(4, Math.max(1, Math.round(count)));

  interface CrateSpec {
    x: number;
    y: number;
    z: number;
    rot: number;
    w: number;
    h: number;
    d: number;
  }
  const positions: CrateSpec[] = [];
  const base: Array<[number, number]> = n >= 2 ? [[-0.26, 0], [0.26, 0]] : [[0, 0]];
  for (const [x, z] of base) {
    positions.push({ x, y: 0.21, z, rot: (rng() - 0.5) * 0.14, w: 0.5, h: 0.42, d: 0.44 });
  }
  if (n >= 3) {
    positions.push({
      x: (rng() - 0.5) * 0.14,
      y: 0.42 + 0.19,
      z: (rng() - 0.5) * 0.1,
      rot: (rng() - 0.5) * 0.18,
      w: 0.44,
      h: 0.38,
      d: 0.4,
    });
  }
  if (n >= 4) {
    positions.push({
      x: 0.24,
      y: 0.21 + 0.38,
      z: 0.05,
      rot: (rng() - 0.5) * 0.18,
      w: 0.4,
      h: 0.34,
      d: 0.36,
    });
  }

  positions.forEach((p, i) => {
    const crateMat = i % 2 === 0 ? mats.cardboardMat : mats.frostStainless;
    addPanelBox(
      g,
      mats,
      crateMat,
      { w: p.w, h: p.h, d: p.d },
      { x: p.x, y: p.y, z: p.z },
      { seam: true, bolts: true, rotation: [0, p.rot, 0] },
    );
    const tape = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.18, p.h * 0.9, 0.008), mats.paper);
    tape.position.set(p.x, p.y, p.z + p.d / 2 + 0.006);
    g.add(tape);
  });

  addContactShadow(g, mats, 1.1, 0.9, 0.5);
  return g;
}

/**
 * Mobile supply cart: two stainless trays, four corner uprights, four rubber
 * casters and a push handle on the +X end. ~0.84 × 0.52 × 1.0 m; origin on
 * the floor.
 */
export function createSupplyCart(mats: LabMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.44, 0.28];

  const W = 0.84;
  const D = 0.52;
  const postR = 0.016;

  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) {
    for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, 0.78, 8), mats.darkMetal);
      post.position.set(x, 0.42, z);
      post.castShadow = true;
      g.add(post);

      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.03), mats.darkMetal);
      fork.position.set(x, 0.09, z);
      g.add(fork);

      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), mats.cableRubberMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.05, z);
      g.add(wheel);
    }
  }

  // Low cross brace tying the four posts above the casters.
  for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.03, 0.03), mats.darkMetal);
    brace.position.set(0, 0.12, z);
    g.add(brace);
  }
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, D - 0.1), mats.darkMetal);
    brace.position.set(x, 0.12, 0);
    g.add(brace);
  }

  for (const ty of [0.22, 0.72]) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(W, 0.032, D), mats.stainlessCartMat);
    tray.position.y = ty;
    tray.castShadow = true;
    tray.receiveShadow = true;
    g.add(tray);

    addShelfLip(g, mats.stainlessCartMat, W, D, ty + 0.016, 0.05);
  }

  for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) {
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, 0.26, 8), mats.stainlessCartMat);
    upright.position.set(W / 2 - 0.05, 0.88, z);
    g.add(upright);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, D - 0.1, 8), mats.stainlessCartMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(W / 2 - 0.05, 1.0, 0);
  g.add(bar);

  addContactShadow(g, mats, 1.0, 0.72, 0.5);
  return g;
}

/* --- R14 shared environment detail primitives (origin conventions per piece) */

/**
 * Wall-mounted electrical junction box: housing, screwed cover plate, four
 * corner screw points and side conduit glands. ~0.22 × 0.28 × 0.10 m.
 * Origin at the box centre on the wall face (z = 0); projects toward +z;
 * `userData.mountOrigin` marks the mounting plane.
 */
export function createJunctionBox(mats: LabMaterialLibrary, seed = 1): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wall-face';
  const rng = makeRng(seed);

  const W = 0.22;
  const H = 0.28;
  const D = 0.07;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats.electricalBoxMat);
  body.position.z = D / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const coverMat = rng() < 0.5 ? mats.steelBlast : mats.frostStainless;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, H - 0.02, 0.012), coverMat);
  cover.position.z = D + 0.006;
  g.add(cover);

  const recess = new THREE.Mesh(new THREE.BoxGeometry(W - 0.07, H - 0.08, 0.006), mats.darkMetal);
  recess.position.z = D + 0.013;
  g.add(recess);

  const screwGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6);
  const insetX = W / 2 - 0.035;
  const insetY = H / 2 - 0.035;
  for (const sx of [-insetX, insetX]) {
    for (const sy of [-insetY, insetY]) {
      const screw = new THREE.Mesh(screwGeo, mats.brassMetal);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(sx, sy, D + 0.018);
      g.add(screw);
    }
  }

  const glandGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8);
  for (const sx of [-1, 1]) {
    const gland = new THREE.Mesh(glandGeo, mats.darkMetal);
    gland.rotation.z = Math.PI / 2;
    gland.position.set((sx * W) / 2, 0, D / 2);
    g.add(gland);
  }

  return g;
}

/**
 * Parallel cable bundle: 3–4 side-by-side thin cables with 2–3 tie straps.
 * Runs along the X axis; origin at the bundle centre on the wall-top / hanging
 * mounting plane (`userData.mountOrigin = 'run-centre'`).
 */
export function createCableBundle(mats: LabMaterialLibrary, length = 1.2): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'run-centre';

  const cableCount = 4;
  const cableR = 0.012;
  const span = 0.036;
  for (let i = 0; i < cableCount; i++) {
    const z = (i - (cableCount - 1) / 2) * (span / (cableCount - 1));
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(cableR, cableR, length * 0.98, 6),
      i % 2 === 0 ? mats.cableRubberMat : mats.copperWireMat,
    );
    cable.rotation.z = Math.PI / 2;
    cable.position.set(0, -Math.abs(i - 1.5) * 0.004, z);
    g.add(cable);
  }

  const tieCount = length >= 1.0 ? 3 : 2;
  for (let t = 0; t < tieCount; t++) {
    const x = -length / 3 + (t / (tieCount - 1)) * (length * 2 / 3);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.085), mats.darkMetal);
    strap.position.set(x, 0, 0);
    g.add(strap);
  }

  return g;
}

/**
 * Blank wall placard / door plate: backing panel, framed border and two upper
 * hook points; the face carries no readable text. Defaults 0.40 × 0.28 m.
 * Origin at the plate centre on the wall face (z = 0); projects toward +z.
 */
export function createWallPlacard(
  mats: LabMaterialLibrary,
  seed = 2,
  width = 0.4,
  height = 0.28,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wall-face';
  const rng = makeRng(seed);

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.012), mats.darkMetal);
  back.position.z = 0.006;
  back.castShadow = true;
  g.add(back);

  const faceMat = rng() < 0.5 ? mats.paper : mats.frostStainless;
  const face = new THREE.Mesh(new THREE.BoxGeometry(width - 0.05, height - 0.05, 0.008), faceMat);
  face.position.z = 0.016;
  g.add(face);

  const borderT = 0.025;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, borderT, 0.01), mats.steelBlast);
  top.position.set(0, height / 2 - borderT / 2, 0.02);
  const bottom = top.clone();
  bottom.position.y = -height / 2 + borderT / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(borderT, height, 0.01), mats.steelBlast);
  left.position.set(-width / 2 + borderT / 2, 0, 0.02);
  const right = left.clone();
  right.position.x = width / 2 - borderT / 2;
  g.add(top, bottom, left, right);

  const hookGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6);
  for (const hx of [-width / 2 + 0.07, width / 2 - 0.07]) {
    const hook = new THREE.Mesh(hookGeo, mats.brassMetal);
    hook.rotation.x = Math.PI / 2;
    hook.position.set(hx, height / 2 - 0.03, 0.024);
    g.add(hook);
  }

  return g;
}

/**
 * Floor drain grille: recessed base, four-bar outer frame and parallel slats.
 * Flush-mounted on the floor; origin at the centre, y = 0.
 */
export function createFloorDrainGrille(mats: LabMaterialLibrary, size = 0.3): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [size / 2, size / 2];

  const base = new THREE.Mesh(new THREE.BoxGeometry(size, 0.008, size), mats.darkMetal);
  base.position.y = 0.004;
  g.add(base);

  const frameT = 0.035;
  const frameH = 0.02;
  const frameY = 0.01;
  const frameF = new THREE.Mesh(new THREE.BoxGeometry(size, frameH, frameT), mats.antiSlipSteel);
  frameF.position.set(0, frameY, size / 2 - frameT / 2);
  const frameB = frameF.clone();
  frameB.position.z = -size / 2 + frameT / 2;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameT, frameH, size), mats.antiSlipSteel);
  frameL.position.set(-size / 2 + frameT / 2, frameY, 0);
  const frameR = frameL.clone();
  frameR.position.x = size / 2 - frameT / 2;
  g.add(frameF, frameB, frameL, frameR);

  const slatCount = Math.max(3, Math.round(size / 0.05));
  const inner = size - frameT * 2;
  for (let i = 0; i < slatCount; i++) {
    const z = -inner / 2 + (i / (slatCount - 1)) * inner;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(inner, 0.012, 0.018), mats.steelGrating);
    slat.position.set(0, 0.012, z);
    g.add(slat);
  }

  return g;
}

/**
 * Floor-standing waste / scrap bin: tapered body, foot ring, rolled rim and a
 * folded bag lip over the edge. ~0.30 m diameter × 0.55 m tall; origin on the
 * floor centre.
 */
export function createWasteBin(mats: LabMaterialLibrary, seed = 3): THREE.Group {
  const g = new THREE.Group();
  g.userData.isSolidObstacle = true;
  g.userData.colliderHalfSize = [0.17, 0.17];
  const rng = makeRng(seed);

  const R = 0.15;
  const H = 0.55;

  const bodyMat = rng() < 0.5 ? mats.rustedMetal : mats.darkMetal;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.92, H - 0.05, 12), bodyMat);
  body.position.y = 0.04 + (H - 0.05) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.04, 12), mats.darkMetal);
  foot.position.y = 0.02;
  g.add(foot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.018, 8, 14), mats.brushedSteel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = H - 0.035;
  g.add(rim);

  const bag = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.015, R + 0.02, 0.07, 12, 1, true),
    mats.paper,
  );
  bag.position.y = H - 0.02;
  g.add(bag);

  addContactShadow(g, mats, 0.45, 0.45, 0.45);
  return g;
}

/**
 * Wall-mounted hook rail: long rail with 3–4 small hooks hanging beneath.
 * Default 1.0 m long; origin at the rail centre on the wall face (z = 0);
 * projects toward +z.
 */
export function createHookRail(mats: LabMaterialLibrary, length = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.userData.mountOrigin = 'wall-face';

  const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.03), mats.steelBlast);
  rail.position.z = 0.015;
  rail.castShadow = true;
  g.add(rail);

  const endGeo = new THREE.BoxGeometry(0.02, 0.055, 0.034);
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(endGeo, mats.darkMetal);
    cap.position.set((sx * (length - 0.01)) / 2, 0, 0.015);
    g.add(cap);
  }

  const hookCount = Math.max(3, Math.min(4, Math.round(length / 0.25)));
  for (let i = 0; i < hookCount; i++) {
    const x = -length / 2 + 0.1 + (i / (hookCount - 1)) * (length - 0.2);
    const hookMat = i % 2 === 0 ? mats.darkMetal : mats.brassMetal;

    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, 0.02), hookMat);
    stem.position.set(x, -0.04, 0.02);
    g.add(stem);

    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.06), hookMat);
    prong.position.set(x, -0.06, 0.05);
    g.add(prong);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 0.018), hookMat);
    tip.position.set(x, -0.05, 0.078);
    g.add(tip);
  }

  return g;
}
