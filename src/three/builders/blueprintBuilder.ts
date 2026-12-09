import * as THREE from 'three';
import type { ZoneId } from '../../data/laboratoryData';
import { isFixedScaleZone } from '../../data/scaleExpansionData';
import type { LabMaterialLibrary } from '../materials';
import type { BuiltZoneResult, PickableZoneTarget } from './types';

interface BlueprintRoomDef {
  id: ZoneId;
  label: string;
  floorIndex: number; // 0 = B0 top ... 5 = B5 bottom, 6 = Z21 side wing
  x: number;
  z: number;
  w: number;
  d: number;
  color: number;
  glyph: 'door' | 'bed' | 'stair' | 'shaft' | 'cabinet' | 'eye' | 'flask' | 'mouth' | 'mirror';
}

const ROOMS: BlueprintRoomDef[] = [
  // B0 (y = +8)
  { id: 'Z04', label: 'Z04 B0 地面門廳', floorIndex: 0, x: -3.8, z: 0, w: 4.4, d: 3.4, color: 0x8e9691, glyph: 'door' },
  { id: 'Z05', label: 'Z05 B0 迎賓走廊', floorIndex: 0, x: 2.6, z: 0, w: 6.8, d: 1.5, color: 0x828b86, glyph: 'door' },
  { id: 'Z28', label: 'Z28 B0 櫃台後夾層', floorIndex: 0, x: -3.8, z: -3.0, w: 2.2, d: 1.7, color: 0x9e845c, glyph: 'door' },
  { id: 'Z30', label: 'Z30 B0 保安值班室', floorIndex: 0, x: -0.9, z: -3.1, w: 2.1, d: 1.8, color: 0x768582, glyph: 'eye' },
  { id: 'Z31', label: 'Z31 B0 信箱與公告走廊', floorIndex: 0, x: 4.2, z: -2.4, w: 5.2, d: 1.3, color: 0x7b857e, glyph: 'door' },
  // B1 (y = +5)
  { id: 'Z01', label: 'Z01 起始房 107', floorIndex: 1, x: -6.2, z: 0, w: 2.4, d: 2.6, color: 0x6f7a73, glyph: 'bed' },
  { id: 'Z02', label: 'Z02 B1 宿舍走廊', floorIndex: 1, x: -0.4, z: 0, w: 7.4, d: 1.6, color: 0x5d7065, glyph: 'door' },
  { id: 'Z03', label: 'Z03 樓梯井', floorIndex: 1, x: 5.2, z: -1.4, w: 2.4, d: 2.4, color: 0x7a7f7c, glyph: 'stair' },
  { id: 'Z06', label: 'Z06 維修井', floorIndex: 1, x: -0.4, z: 2.4, w: 1.8, d: 2.2, color: 0x997942, glyph: 'shaft' },
  { id: 'Z22', label: 'Z22 B1 鍋爐配管室', floorIndex: 1, x: -3.6, z: 2.6, w: 2.8, d: 2.1, color: 0xa86b3a, glyph: 'shaft' },
  { id: 'Z32', label: 'Z32 B1 共用淋浴與盥洗室', floorIndex: 1, x: 2.6, z: 2.4, w: 2.8, d: 1.9, color: 0x768d91, glyph: 'door' },
  // B2 Ear (y = +2)
  { id: 'Z07', label: 'Z07 B2 檔案室主廳', floorIndex: 2, x: -2.0, z: 0.4, w: 5.8, d: 4.4, color: 0xa68553, glyph: 'cabinet' },
  { id: 'Z08', label: 'Z08 B2 櫃間狹道', floorIndex: 2, x: -6.2, z: 0.8, w: 2.0, d: 3.2, color: 0x8f7145, glyph: 'cabinet' },
  { id: 'Z09', label: 'Z09 B2 監聽室', floorIndex: 2, x: -2.0, z: -3.2, w: 3.2, d: 2.2, color: 0xb08f5a, glyph: 'cabinet' },
  { id: 'Z10', label: 'Z10 貨梯與井道', floorIndex: 2, x: 3.0, z: 0.4, w: 2.2, d: 2.2, color: 0x91784d, glyph: 'shaft' },
  { id: 'Z23', label: 'Z23 B2 封存卷宗庫', floorIndex: 2, x: -6.2, z: -2.8, w: 2.4, d: 2.0, color: 0xb58648, glyph: 'cabinet' },
  // B3 Eye (y = -1)
  { id: 'Z11', label: 'Z11 B3 監控長廊', floorIndex: 3, x: -1.0, z: 0, w: 9.0, d: 1.9, color: 0x6f879e, glyph: 'eye' },
  { id: 'Z12', label: 'Z12 B3 暗區凹室', floorIndex: 3, x: -2.4, z: 2.1, w: 2.0, d: 1.6, color: 0x4b5f73, glyph: 'eye' },
  { id: 'Z13', label: 'Z13 B3 監控中心', floorIndex: 3, x: -0.6, z: -2.6, w: 3.6, d: 2.4, color: 0x7b98b2, glyph: 'eye' },
  { id: 'Z14', label: 'Z14 氣密過渡艙', floorIndex: 3, x: 5.2, z: 0, w: 2.2, d: 1.8, color: 0x6b8288, glyph: 'shaft' },
  { id: 'Z24', label: 'Z24 B3 配電保險絲室', floorIndex: 3, x: 3.2, z: -2.8, w: 2.4, d: 1.8, color: 0x5c8ab5, glyph: 'eye' },
  // B4 Nose (y = -4)
  { id: 'Z15', label: 'Z15 B4 試劑倉主倉', floorIndex: 4, x: -1.6, z: 0, w: 6.4, d: 4.2, color: 0x718a7e, glyph: 'flask' },
  { id: 'Z16', label: 'Z16 B4 配藥間', floorIndex: 4, x: 3.6, z: -1.8, w: 2.8, d: 2.2, color: 0x7f9c8e, glyph: 'flask' },
  { id: 'Z17', label: 'Z17 B4 冷藏庫與霧室', floorIndex: 4, x: 3.6, z: 1.6, w: 2.8, d: 2.6, color: 0x5c8496, glyph: 'shaft' },
  { id: 'Z25', label: 'Z25 B4 動物實驗籠區', floorIndex: 4, x: -6.8, z: 0, w: 3.2, d: 2.4, color: 0x5f7d6e, glyph: 'flask' },
  { id: 'Z26', label: 'Z26 B4 秤量調劑室', floorIndex: 4, x: 6.8, z: -1.8, w: 2.2, d: 1.9, color: 0x66b097, glyph: 'flask' },
  // B5 Mouth (y = -7)
  { id: 'Z18', label: 'Z18 B5 核心實驗艙', floorIndex: 5, x: -4.2, z: 0, w: 5.4, d: 4.6, color: 0x7d3a35, glyph: 'mouth' },
  { id: 'Z19', label: 'Z19 終局追逐長廊', floorIndex: 5, x: 1.8, z: 0, w: 5.4, d: 1.6, color: 0x6b2f2b, glyph: 'mouth' },
  { id: 'Z20', label: 'Z20 終局房（八角）', floorIndex: 5, x: 6.4, z: 0, w: 2.8, d: 2.8, color: 0x592624, glyph: 'mouth' },
  { id: 'Z27', label: 'Z27 B5 閘門備用機械室', floorIndex: 5, x: -4.2, z: -3.4, w: 2.8, d: 1.9, color: 0x8f4338, glyph: 'mouth' },
  // Loop 5 Mirror Corridor (y = -10)
  { id: 'Z21', label: 'Z21 鏡之迴廊（五週目）', floorIndex: 6, x: -1.8, z: 0, w: 8.6, d: 2.0, color: 0x544d40, glyph: 'mirror' },
  { id: 'Z29', label: 'Z29 五週目・記憶雕像室', floorIndex: 6, x: 5.2, z: 0, w: 3.4, d: 2.6, color: 0x8c7b58, glyph: 'mirror' },
];

function floorY(idx: number): number {
  return 8.5 - idx * 3.0;
}

function createAbstractGlyph(glyph: BlueprintRoomDef['glyph']): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xe8eaed });
  if (glyph === 'bed') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.5), mat);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.4), mat);
    p.position.set(-0.28, 0.06, 0);
    g.add(b, p);
  } else if (glyph === 'cabinet') {
    for (let i = -1; i <= 1; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.8), mat);
      c.position.x = i * 0.42;
      g.add(c);
    }
  } else if (glyph === 'eye') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 14), mat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.3, 0.72, 1);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), mat);
    g.add(ring, dot);
  } else if (glyph === 'flask') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 10), mat);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 8), mat);
    neck.position.y = 0.12;
    g.add(base, neck);
  } else if (glyph === 'mouth') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 16), mat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  } else if (glyph === 'mirror') {
    for (const z of [-0.4, 0.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.06), mat);
      bar.position.z = z;
      g.add(bar);
    }
  } else if (glyph === 'stair') {
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.75), mat);
      s.position.set(-0.4 + i * 0.2, 0, 0);
      g.add(s);
    }
  } else {
    const sq = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 4), mat);
    sq.rotation.x = -Math.PI / 2;
    g.add(sq);
  }
  return g;
}

export function buildBlueprintZ00(
  _mats: LabMaterialLibrary,
  scalePreset: 'F0' | 'A' | 'B' | 'C' = 'A',
): BuiltZoneResult {
  const group = new THREE.Group();
  const pickables: PickableZoneTarget[] = [];

  // Subtle architectural drafting grid plates for each of the 7 strata
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
  const subSplitMat = new THREE.LineBasicMaterial({
    color: scalePreset === 'C' ? 0x62b89a : 0xffb84d,
    transparent: true,
    opacity: 0.88,
  });
  const gridMat = new THREE.LineBasicMaterial({ color: 0x4b5563, transparent: true, opacity: 0.22 });

  for (let i = 0; i < 7; i++) {
    const y = floorY(i);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(18.5, 9.6),
      new THREE.MeshBasicMaterial({
        color: 0x16191e,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y - 0.04;
    group.add(plane);

    // Thin drafting border
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(18.5, 0.02, 9.6));
    const border = new THREE.LineSegments(borderGeo, gridMat);
    border.position.y = y - 0.03;
    group.add(border);
  }

  // Room volumes + white blueprint wireframes + scale B/C subdivision overlays + clickable hitboxes
  const pulseMeshes: THREE.Mesh[] = [];
  for (const r of ROOMS) {
    const y = floorY(r.floorIndex);
    const roomGroup = new THREE.Group();
    roomGroup.position.set(r.x, y, r.z);

    const isOct = r.id === 'Z20';
    const geo = isOct
      ? new THREE.CylinderGeometry(r.w * 0.52, r.w * 0.52, 0.52, 8)
      : new THREE.BoxGeometry(r.w, 0.52, r.d);

    const fillMat = new THREE.MeshStandardMaterial({
      color: r.color,
      roughness: 0.75,
      metalness: 0.12,
      transparent: true,
      opacity: 0.82,
      emissive: new THREE.Color(r.color),
      emissiveIntensity: 0.16,
    });
    const block = new THREE.Mesh(geo, fillMat);
    block.position.y = 0.26;
    block.layers.enable(1); // clickable via raycaster layer 1
    roomGroup.add(block);

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat);
    edges.position.y = 0.26;
    roomGroup.add(edges);

    // Visualize B1/B2 split (Scale B) or A1..D3 grid subdivision (Scale C) only on subdivided halls & corridors
    if (!isFixedScaleZone(r.id) && r.id !== 'Z03' && r.id !== 'Z04') {
      if (scalePreset === 'B') {
        const splitAcrossX = r.w >= r.d;
        const pts = splitAcrossX
          ? [new THREE.Vector3(0, 0.54, -r.d / 2), new THREE.Vector3(0, 0.54, r.d / 2)]
          : [new THREE.Vector3(-r.w / 2, 0.54, 0), new THREE.Vector3(r.w / 2, 0.54, 0)];
        roomGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), subSplitMat));
      } else if (scalePreset === 'C') {
        const isLongCorridor = r.w / Math.max(0.5, r.d) > 2.2;
        const cols = isLongCorridor || r.w >= 4.2 ? 4 : 2;
        const rows = isLongCorridor ? 1 : 2;
        for (let c = 1; c < cols; c++) {
          const lx = -r.w / 2 + (c / cols) * r.w;
          const pts = [new THREE.Vector3(lx, 0.54, -r.d / 2), new THREE.Vector3(lx, 0.54, r.d / 2)];
          roomGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), subSplitMat));
        }
        for (let row = 1; row < rows; row++) {
          const lz = -r.d / 2 + (row / rows) * r.d;
          const pts = [new THREE.Vector3(-r.w / 2, 0.54, lz), new THREE.Vector3(r.w / 2, 0.54, lz)];
          roomGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), subSplitMat));
        }
      }
    }

    const glyph = createAbstractGlyph(r.glyph);
    glyph.position.y = 0.56;
    roomGroup.add(glyph);

    group.add(roomGroup);
    pickables.push({ mesh: block, targetZone: r.id, label: r.label });
    pulseMeshes.push(block);
  }

  // Horizontal corridor centerlines (white)
  const horizLinks: [number, [number, number], [number, number]][] = [
    [0, [-1.6, 0], [-0.8, 0]], // Z04-Z05
    [0, [-3.8, -1.7], [-3.8, -2.15]], // Z04-Z28
    [0, [-2.2, -1.7], [-1.4, -2.2]], // Z04-Z30
    [0, [4.2, -0.75], [4.2, -1.75]], // Z05-Z31
    [1, [-5.0, 0], [-4.1, 0]], // Z01-Z02
    [1, [3.3, 0], [4.0, -1.0]], // Z02-Z03
    [1, [-0.4, 0.8], [-0.4, 1.3]], // Z02-Z06
    [1, [-2.2, 0.8], [-2.2, 1.6]], // Z02-Z22
    [1, [2.2, 0.8], [2.2, 1.45]], // Z02-Z32
    [1, [-2.2, 2.5], [-1.3, 2.5]], // Z22-Z06
    [2, [-5.2, 0.8], [-4.9, 0.8]], // Z08-Z07
    [2, [-6.2, -0.8], [-6.2, -1.8]], // Z08-Z23
    [2, [-2.0, -1.8], [-2.0, -2.1]], // Z07-Z09
    [2, [0.9, 0.4], [1.9, 0.4]], // Z07-Z10
    [3, [3.5, 0], [4.1, 0]], // Z11-Z14
    [3, [-0.6, -0.95], [-0.6, -1.4]], // Z11-Z13
    [3, [1.2, -2.7], [2.0, -2.7]], // Z13-Z24
    [4, [1.6, -1.2], [2.2, -1.8]], // Z15-Z16
    [4, [1.6, 1.2], [2.2, 1.6]], // Z15-Z17
    [4, [-4.8, 0], [-5.2, 0]], // Z15-Z25
    [4, [5.0, -1.8], [5.7, -1.8]], // Z16-Z26
    [5, [-1.5, 0], [-0.9, 0]], // Z18-Z19
    [5, [4.5, 0], [5.0, 0]], // Z19-Z20
    [5, [-4.2, -2.3], [-4.2, -2.45]], // Z18-Z27
    [6, [2.5, 0], [3.5, 0]], // Z21-Z29
  ];
  for (const [fi, a, b] of horizLinks) {
    const y = floorY(fi) + 0.25;
    const pts = [new THREE.Vector3(a[0], y, a[1]), new THREE.Vector3(b[0], y, b[1])];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    group.add(line);
  }

  // Red dashed vertical shaft connectors (Stairwell B1↔B0, Maintenance Z06→Z07, Freight Z10→Z11, Airlock Z14→Z15, Hydraulic Z17→Z18, Loop5 Z20→Z21)
  const shafts: [[number, number, number], [number, number, number]][] = [
    [[5.2, floorY(1) + 0.4, -1.4], [-3.8, floorY(0), 0]], // Z03 -> Z04
    [[-0.4, floorY(1), 2.4], [-2.0, floorY(2) + 0.5, 0.4]], // Z06 -> Z07
    [[3.0, floorY(2), 0.4], [3.0, floorY(3) + 0.5, 0]], // Z10 -> Z11
    [[5.2, floorY(3), 0], [-1.6, floorY(4) + 0.5, 0]], // Z14 -> Z15
    [[3.6, floorY(4), 1.6], [-4.2, floorY(5) + 0.5, 0]], // Z17 -> Z18
    [[6.4, floorY(5), 0], [0, floorY(6) + 0.5, 0]], // Z20 -> Z21
  ];
  const dashedMat = new THREE.LineDashedMaterial({
    color: 0xff3b30,
    dashSize: 0.32,
    gapSize: 0.22,
  });
  for (const [p1, p2] of shafts) {
    const pts = [new THREE.Vector3(...p1), new THREE.Vector3(...p2)];
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dashedMat);
    l.computeLineDistances();
    group.add(l);
  }

  // Lighting for clean architectural model readability
  const key = new THREE.DirectionalLight(0xf4f0e8, 1.35);
  key.position.set(14, 24, 16);
  const fill = new THREE.HemisphereLight(0x9bb2c9, 0x20242a, 0.75);
  group.add(key, fill);

  return {
    group,
    backgroundColor: 0x121418,
    fogColor: 0x121418,
    baseFogDensity: 0.0,
    ambientColor: 0x262a33,
    ambientIntensity: 0.5,
    pickables,
    animate: (elapsed) => {
      const t = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
      // Very gentle slow architectural breathing highlight on the vertical axis
      group.position.y = Math.sin(t * 0.6) * 0.06;
      // Subtle emissive breathing pulse on each room volume
      const pulse = 0.16 + Math.sin(t * 1.7) * 0.07;
      for (const mesh of pulseMeshes) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = pulse;
      }
    },
  };
}
