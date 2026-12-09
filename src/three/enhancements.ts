import * as THREE from 'three';
import {
  ZONE_MAP,
  getZoneScaledMetrics,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData';
import {
  CLUE_DOCUMENTS,
  PUZZLE_DEFINITIONS,
  getZonePuzzleId,
  type ClueDocumentSpec,
} from '../data/puzzleData';
import { getMainlineEnhancementState, type LabSaveState } from '../data/puzzleEngine';
import type { LabMaterialLibrary } from './materials';
import type { BuiltZoneResult, PuzzleNode } from './builders/types';
import { computeDoorPortalSpecs } from './firstPersonController';
import { buildConnectedRoomDoorways } from './portalConnector';

function enableInteractiveLayer(obj: THREE.Object3D) {
  obj.layers.enable(1);
  obj.traverse((c) => c.layers.enable(1));
}

function createCollectibleProp(
  doc: ClueDocumentSpec,
  mats: LabMaterialLibrary,
): { group: THREE.Group; glowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const glowMat = new THREE.MeshStandardMaterial({
    color: doc.category === 'hardware' ? 0x4cc496 : 0xe0b467,
    emissive: doc.category === 'hardware' ? 0x389c74 : 0xc99640,
    emissiveIntensity: 0.95,
    roughness: 0.42,
    metalness: 0.25,
  });

  if (doc.category === 'tape') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.18), mats.darkMetal);
    body.position.y = 0.025;
    const reel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), mats.brassMetal);
    reel1.position.set(-0.06, 0.03, 0);
    const reel2 = reel1.clone();
    reel2.position.x = 0.06;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.2), glowMat);
    trim.position.y = 0.008;
    group.add(body, reel1, reel2, trim);
  } else if (doc.category === 'hardware') {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18), mats.darkMetal);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.04;
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), glowMat);
    plug.rotation.z = Math.PI / 2;
    plug.position.set(0.14, 0.045, 0.04);
    group.add(coil, plug);
  } else {
    const folder = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.028, 0.22), mats.paper);
    folder.position.y = 0.015;
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.045), glowMat);
    ribbon.position.y = 0.032;
    group.add(folder, ribbon);
  }

  // Generous invisible click collider for easy picking
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.3, 0.42),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.position.y = 0.14;
  group.add(hit);
  enableInteractiveLayer(group);
  return { group, glowMat };
}

/** Grounded per-zone anchor positions for physical GDD Ch.8 collectible documents (placed on existing furniture/floors) */
const DOC_PLACEMENT: Partial<Record<string, [number, number, number]>> = {
  'DOC-01-DIARY': [-1.42, 0.56, -1.62], // Z01 nightstand top
  'DOC-04-PASS': [0.2, 1.05, -0.45], // Z04 reception counter
  'DOC-08-NOTE': [-0.22, 0.02, -0.35], // Z08 narrow cabinet aisle floor beside open cabinet
  'DOC-09-TAPE': [-0.35, 0.86, -0.62], // Z09 listening console desk
  'DOC-13-SCHEMATIC': [1.25, 0.86, -0.4], // Z13 monitoring desk
  'DOC-24-CABLE': [-2.05, 0.86, 0.35], // Z24 west insulated workbench
  'DOC-16-RECIPE': [2.78, 0.89, -0.35], // Z16 east stainless counter top
  'DOC-25-SCENTMAP': [-3.6, 0.02, -1.9], // Z25 west floor edge near left aisle
  'DOC-27-MANUAL': [-1.95, 0.35, 1.15], // Z27 toolbox top
  'DOC-20-LASTWORDS': [0.85, 0.02, 0.65], // Z20 stone altar side
};

export function applyZoneEnhancements(
  zoneId: ZoneId,
  result: BuiltZoneResult,
  mats: LabMaterialLibrary,
  scalePreset: ScalePreset,
): void {
  const existingNodes = result.puzzleNodes ?? [];
  const addedNodes: PuzzleNode[] = [...existingNodes];
  const syncCallbacks: ((saveState: LabSaveState, loopLevel: number) => void)[] = [];
  const animateCallbacks: ((elapsed: number, delta: number, loopLevel: number) => void)[] = [];

  if (result.onPuzzleStateSync) {
    syncCallbacks.push(result.onPuzzleStateSync);
  }

  const dims = getZoneScaledMetrics(ZONE_MAP[zoneId], scalePreset);

  // 1) Physical Collectible GDD Ch.8 Documents in this zone
  const zoneDocs = CLUE_DOCUMENTS.filter((doc) => doc.zoneId === zoneId && DOC_PLACEMENT[doc.id]);
  for (const doc of zoneDocs) {
    const pos = DOC_PLACEMENT[doc.id]!;
    const prop = createCollectibleProp(doc, mats);
    // Clamp gently inside scaled room bounds
    const px = THREE.MathUtils.clamp(pos[0], -dims.width * 0.42, dims.width * 0.42);
    const pz = THREE.MathUtils.clamp(pos[2], -dims.depth * 0.42, dims.depth * 0.42);
    prop.group.position.set(px, scalePreset === 'F0' ? pos[1] : Math.min(pos[1], 0.04), pz);
    result.group.add(prop.group);

    const docNode: PuzzleNode = {
      id: doc.id,
      zoneId,
      type: 'document',
      label: `拾取線索：${doc.title}`,
      mesh: prop.group,
      lampMaterial: prop.glowMat,
      state: 'idle',
      clueRef: doc.id,
      feedback: {
        soundCue: doc.category === 'hardware' ? 'fuse' : 'chime',
        anim: 'slide',
        lampColor: 0xd4b072,
      },
    };
    addedNodes.push(docNode);

    syncCallbacks.push((saveState) => {
      const collected = saveState.filesCollected.includes(doc.id);
      docNode.state = collected ? 'solved' : 'idle';
      prop.glowMat.emissiveIntensity = collected ? 0.14 : 0.95;
    });
  }

  // 2) E1 (Z07): Interactive 6-digit Alloy Door Keypad Console + 6 Live Indicator Lamps
  if (zoneId === 'Z07') {
    const keypadConsole = new THREE.Group();
    const kx = dims.width / 2 - 0.34;
    const kz = 0.85;
    keypadConsole.position.set(kx, 0, kz);
    keypadConsole.rotation.y = -Math.PI / 2;

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.38, 0.24), mats.darkMetal);
    pedestal.position.y = 0.69;
    keypadConsole.add(pedestal);

    const ledMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 6; i++) {
      const lm = new THREE.MeshStandardMaterial({
        color: 0x1d2624,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), lm);
      bulb.position.set(-0.25 + i * 0.1, 1.24, 0.14);
      keypadConsole.add(bulb);
      ledMats.push(lm);
    }

    const segDefs = [
      { id: 'Z07-keypad-seg1', label: '密碼輪盤前段（4-7 · Z08 便箋）', x: -0.22, color: 0x9e7d47 },
      { id: 'Z07-keypad-seg2', label: '密碼輪盤中段（2-0 · Z09 磁帶）', x: 0.0, color: 0x5c8ab5 },
      { id: 'Z07-keypad-seg3', label: '密碼輪盤末段（1-9 · Z23 卷宗）', x: 0.22, color: 0x4cc496 },
    ];

    segDefs.forEach((sd) => {
      const btn = new THREE.Group();
      btn.position.set(sd.x, 1.0, 0.15);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.22, 0.06),
        new THREE.MeshStandardMaterial({
          color: sd.color,
          emissive: sd.color,
          emissiveIntensity: 0.28,
          roughness: 0.4,
        }),
      );
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.14), new THREE.MeshBasicMaterial({ visible: false }));
      btn.add(pad, hit);
      enableInteractiveLayer(btn);
      keypadConsole.add(btn);

      addedNodes.push({
        id: sd.id,
        zoneId: 'Z07',
        puzzleId: 'Z07_E1',
        type: 'terminal',
        label: sd.label,
        mesh: btn,
        animTarget: pad,
        state: 'idle',
        feedback: { soundCue: 'chime', anim: 'press', lampColor: 0x4cc496 },
      });
    });

    const doorGlow = new THREE.PointLight(0x42c79a, 0.4, 6, 2);
    doorGlow.position.set(0, 1.45, 0.45);
    keypadConsole.add(doorGlow);

    result.group.add(keypadConsole);

    syncCallbacks.push((saveState, loopLevel) => {
      const enh = getMainlineEnhancementState(saveState, loopLevel);
      const steps = saveState.puzzleStepProgress.Z07_E1 ?? [];
      const litCount = enh.e1Solved ? 6 : steps.length * 2;
      ledMats.forEach((m, idx) => {
        const lit = idx < litCount;
        m.color.setHex(lit ? 0x4cc496 : 0x1d2624);
        m.emissive.setHex(lit ? 0x4cc496 : 0x000000);
        m.emissiveIntensity = lit ? 2.2 : 0;
      });
      doorGlow.intensity = enh.e1Solved ? 2.0 : 0.3 + steps.length * 0.3;
    });
  }

  // 3) E2 (Z11): Dim Eyeball Spotlights & Sweeping Light Cones When Z24 Solved
  if (zoneId === 'Z11') {
    const coneMeshes: THREE.Mesh[] = [];
    const spotLights: THREE.SpotLight[] = [];
    result.group.traverse((obj) => {
      if (obj instanceof THREE.SpotLight) {
        spotLights.push(obj);
      } else if (
        obj instanceof THREE.Mesh &&
        obj.geometry instanceof THREE.ConeGeometry &&
        obj.material instanceof THREE.MeshBasicMaterial &&
        obj.material.transparent
      ) {
        coneMeshes.push(obj);
      }
    });

    // Corridor bypass indicator beacon on north wall near entry
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xa6312a,
      emissive: 0xa6312a,
      emissiveIntensity: 1.5,
    });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), beaconMat);
    beacon.position.set(-dims.width * 0.35, 2.25, -dims.depth / 2 + 0.08);
    result.group.add(beacon);

    syncCallbacks.push((saveState, loopLevel) => {
      const enh = getMainlineEnhancementState(saveState, loopLevel);
      coneMeshes.forEach((cone) => {
        cone.visible = !enh.e2CorridorBypassed;
      });
      spotLights.forEach((light) => {
        light.intensity = enh.e2CorridorBypassed ? 0.12 : 2.2;
      });
      beaconMat.color.setHex(enh.e2CorridorBypassed ? 0x4cc496 : 0xd6453a);
      beaconMat.emissive.setHex(enh.e2CorridorBypassed ? 0x4cc496 : 0xd6453a);
    });
  }

  // 4) E3 (Z15): Tint Floor Fog Cyan-White (12s) When Z26 Solved vs Grey-Yellow (8s)
  if (zoneId === 'Z15') {
    const fogPointClouds: THREE.Points[] = [];
    result.group.traverse((obj) => {
      if (obj instanceof THREE.Points) {
        fogPointClouds.push(obj);
      }
    });
    const statusMat = new THREE.MeshStandardMaterial({
      color: 0xc7c29e,
      emissive: 0x8a8458,
      emissiveIntensity: 1.1,
    });
    const statusBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 12), statusMat);
    statusBeacon.position.set(dims.width * 0.34, 0.15, -dims.depth * 0.32);
    result.group.add(statusBeacon);

    syncCallbacks.push((saveState, loopLevel) => {
      const enh = getMainlineEnhancementState(saveState, loopLevel);
      fogPointClouds.forEach((pts) => {
        const pm = pts.material as THREE.PointsMaterial;
        pm.color.setHex(enh.e3FogColorHex);
        pm.opacity = enh.e3Enhanced ? 0.42 : 0.32;
      });
      statusMat.color.setHex(enh.e3Enhanced ? 0x86f0db : 0xc7c29e);
      statusMat.emissive.setHex(enh.e3Enhanced ? 0x4cc496 : 0x8a8458);
    });
  }

  // 5) E4 (Z18): Murky Green Hydraulic Pressure Pipes Along East Gate When Z27 Solved
  if (zoneId === 'Z18') {
    const hydMat = new THREE.MeshStandardMaterial({
      color: 0x384240,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.38,
      metalness: 0.65,
    });
    const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.8, 12), hydMat);
    pipeL.position.set(dims.width / 2 - 0.18, 1.45, -1.05);
    const pipeR = pipeL.clone();
    pipeR.position.z = 1.05;
    const hydLight = new THREE.PointLight(0x42c79a, 0.0, 8.0, 2);
    hydLight.position.set(dims.width / 2 - 0.55, 1.8, 0);
    result.group.add(pipeL, pipeR, hydLight);

    syncCallbacks.push((saveState, loopLevel) => {
      const enh = getMainlineEnhancementState(saveState, loopLevel);
      hydMat.emissive.setHex(enh.e4Enhanced ? 0x35ab82 : 0x000000);
      hydMat.emissiveIntensity = enh.e4Enhanced ? 1.85 : 0;
      hydLight.intensity = enh.e4Enhanced ? 1.8 : 0;
    });
  }

  // 6) E5 (Z19): Far-End Chase Terminal Backup Ring Locks Half-Green When Backup Cable Ready
  if (zoneId === 'Z19') {
    const terminalGroup = new THREE.Group();
    terminalGroup.position.set(dims.width / 2 - 0.55, 0, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.54), mats.darkMetal);
    body.position.y = 0.69;
    const halfRingMat = new THREE.MeshStandardMaterial({
      color: 0x3a2626,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const halfRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16, Math.PI), halfRingMat);
    halfRing.rotation.y = -Math.PI / 2;
    halfRing.position.set(-0.23, 1.12, 0);
    const termLight = new THREE.PointLight(0x4cc496, 0.0, 5.5, 2);
    termLight.position.set(-0.45, 1.2, 0);
    terminalGroup.add(body, halfRing, termLight);
    result.group.add(terminalGroup);

    syncCallbacks.push((saveState, loopLevel) => {
      const enh = getMainlineEnhancementState(saveState, loopLevel);
      halfRingMat.color.setHex(enh.e5BackupCableReady ? 0x4cc496 : 0x4a2424);
      halfRingMat.emissive.setHex(enh.e5BackupCableReady ? 0x4cc496 : 0x8f2424);
      halfRingMat.emissiveIntensity = enh.e5BackupCableReady ? 2.2 : 0.65;
      termLight.intensity = enh.e5BackupCableReady ? 1.5 : 0;
    });
  }

  // 7) Expanded Scale Fallback Puzzle Console for Z22–Z29 when scalePreset !== 'F0'
  const puzzleId = getZonePuzzleId(zoneId);
  if (puzzleId && puzzleId !== 'Z07_E1' && existingNodes.length === 0) {
    const def = PUZZLE_DEFINITIONS[puzzleId];
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(-dims.width * 0.28, 0, -dims.depth * 0.22);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.05, 0.52), mats.darkMetal);
    base.position.y = 0.525;
    consoleGroup.add(base);

    const lampMats: THREE.MeshStandardMaterial[] = [];
    def.nodes.forEach((n, idx) => {
      const nx = -0.64 + (idx / Math.max(1, def.nodes.length - 1)) * 1.28;
      const btn = new THREE.Group();
      btn.position.set(nx, 1.12, 0.06);
      const lm = new THREE.MeshStandardMaterial({
        color: 0x5c6870,
        emissive: 0x263238,
        emissiveIntensity: 0.4,
      });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 14), lm);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12), new THREE.MeshBasicMaterial({ visible: false }));
      btn.add(cap, hit);
      enableInteractiveLayer(btn);
      consoleGroup.add(btn);
      lampMats.push(lm);

      addedNodes.push({
        id: n.nodeId,
        zoneId,
        puzzleId,
        type: n.type,
        label: n.label,
        mesh: btn,
        animTarget: cap,
        lampMaterial: lm,
        state: 'idle',
        feedback: { soundCue: n.soundCue, anim: n.anim, lampColor: 0x4cc496 },
      });
    });

    result.group.add(consoleGroup);
    syncCallbacks.push((saveState) => {
      const solved = saveState.puzzlesSolved.includes(puzzleId);
      const steps = saveState.puzzleStepProgress[puzzleId] ?? [];
      def.nodes.forEach((n, idx) => {
        const active = solved || steps.includes(n.nodeId);
        lampMats[idx].color.setHex(active ? 0x4cc496 : 0x5c6870);
        lampMats[idx].emissive.setHex(active ? 0x4cc496 : 0x263238);
        lampMats[idx].emissiveIntensity = active ? 2.0 : 0.35;
      });
    });
  }

  // Subtle breathing pulse on uncollected documents
  if (zoneDocs.length > 0) {
    animateCallbacks.push((elapsed) => {
      const t = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
      for (const n of addedNodes) {
        if (n.type === 'document' && n.state !== 'solved' && n.lampMaterial) {
          n.lampMaterial.emissiveIntensity = 0.72 + Math.sin(t * 3.2) * 0.35;
        }
      }
    });
  }

  // 8) Real Carved Wall Apertures + Hinged Openable Doors for Every Navigable Room Connection
  const portalSpecs = computeDoorPortalSpecs(ZONE_MAP[zoneId], scalePreset);
  const builtPortals = buildConnectedRoomDoorways(result.group, portalSpecs, mats);

  result.puzzleNodes = addedNodes;
  result.doorPortals = builtPortals;
  result.onPuzzleStateSync = (saveState, loopLevel) => {
    for (const cb of syncCallbacks) {
      cb(saveState, loopLevel);
    }
  };

  if (animateCallbacks.length > 0) {
    const baseAnim = result.animate;
    result.animate = (elapsed, delta, loopLevel) => {
      baseAnim?.(elapsed, delta, loopLevel);
      for (const cb of animateCallbacks) {
        cb(elapsed, delta, loopLevel);
      }
    };
  }
}
