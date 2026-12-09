import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { LabMaterialLibrary } from './materials';
import {
  addCornerPosts,
  addPanelBox,
  addPlinthRails,
  addShelfLip,
  addSquareLeg,
  buildRoomShell,
  createAmberReagentRow,
  createBoiler,
  createCableBundle,
  createCableSpool,
  createCableTray,
  createCentrifuge,
  createConsoleDesk,
  createCrateStack,
  createFloorDrainGrille,
  createFumeHood,
  createGlassBeaker,
  createGlasswareRack,
  createGraduatedCylinder,
  createHookRail,
  createHidingLocker,
  createIcicleCluster,
  createJunctionBox,
  createNightstandWithLamp,
  createOilDrum,
  createPressureGauge,
  createReagentShelf,
  createRoundFlask,
  createSingleBed,
  createSpecimenJar,
  createStainlessBench,
  createAnalyticalBalance,
  createSupplyCart,
  createT8Fixture,
  createTitrationStand,
  createToolWorkbench,
  createValveHandwheel,
  createVentGrille,
  createWallPlacard,
  createWallShelf,
  createWasteBin,
} from './props.ts';
import { createCreature, type CreatureKind } from './creatures.ts';
import { CREATURE_KINDS, CREATURE_SHAPE_BOUNDS, isWithinShapeBounds } from './creatureShape.ts';

/** Headless mock library: every key resolves to one shared standard material. */
function mockMaterials(): LabMaterialLibrary {
  const mat = new THREE.MeshStandardMaterial({ color: 0x777777 });
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'contactShadowTex' || prop === 'mistPuffTex' || prop === 'dustMoteTex') return tex;
        if (prop === 'dispose' || prop === 'applyQualityProfile') return () => {};
        if (prop === 'getContactShadowMat') return () => mat;
        if (prop === 'materials') return [mat];
        return mat;
      },
    },
  ) as unknown as LabMaterialLibrary;
}

/** Collect every mesh and verify the whole hierarchy has finite transforms. */
function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    assert.ok(Number.isFinite(obj.position.x) && Number.isFinite(obj.position.y) && Number.isFinite(obj.position.z));
    assert.ok(Number.isFinite(obj.scale.x) && Number.isFinite(obj.scale.y) && Number.isFinite(obj.scale.z));
    assert.ok(Number.isFinite(obj.rotation.x) && Number.isFinite(obj.rotation.y) && Number.isFinite(obj.rotation.z));
    if (obj instanceof THREE.Mesh) meshes.push(obj);
  });
  return meshes;
}

/** Bounding box sanity: finite, no axis beyond the 3 m lab envelope. */
function assertReasonableBox(group: THREE.Group, grounded: boolean): THREE.Box3 {
  const box = new THREE.Box3().setFromObject(group);
  assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.min.y) && Number.isFinite(box.min.z));
  assert.ok(Number.isFinite(box.max.x) && Number.isFinite(box.max.y) && Number.isFinite(box.max.z));
  const size = box.getSize(new THREE.Vector3());
  for (const axis of ['x', 'y', 'z'] as const) {
    assert.ok(size[axis] <= 3.0, `primitive ${group.name} ${axis} extent ${size[axis]} exceeds 3 m`);
  }
  if (grounded) {
    assert.ok(box.min.y >= -0.02, `grounded primitive ${group.name} sinks below the floor: ${box.min.y}`);
  }
  return box;
}

interface PrimitiveCase {
  name: string;
  build: (mats: LabMaterialLibrary) => THREE.Group;
  grounded: boolean;
}

const GROUNDED_PRIMITIVES: PrimitiveCase[] = [
  { name: 'createFumeHood', build: (m) => createFumeHood(m), grounded: true },
  { name: 'createSingleBed', build: (m) => createSingleBed(m), grounded: true },
  { name: 'createNightstandWithLamp', build: (m) => createNightstandWithLamp(m), grounded: true },
  { name: 'createHidingLocker', build: (m) => createHidingLocker(m), grounded: true },
  { name: 'createStainlessBench', build: (m) => createStainlessBench(m), grounded: true },
  { name: 'createCentrifuge', build: (m) => createCentrifuge(m), grounded: true },
  { name: 'createAnalyticalBalance', build: (m) => createAnalyticalBalance(m), grounded: true },
  { name: 'createTitrationStand', build: (m) => createTitrationStand(m, 4), grounded: true },
  { name: 'createGlasswareRack', build: (m) => createGlasswareRack(m, 8), grounded: true },
  { name: 'createSpecimenJar', build: (m) => createSpecimenJar(m, 6), grounded: true },
  { name: 'createBoiler', build: (m) => createBoiler(m), grounded: true },
  { name: 'createAmberReagentRow', build: (m) => createAmberReagentRow(m, 9), grounded: true },
  { name: 'createToolWorkbench', build: (m) => createToolWorkbench(m, 12), grounded: true },
  { name: 'createOilDrum', build: (m) => createOilDrum(m, 1), grounded: true },
  { name: 'createCableSpool', build: (m) => createCableSpool(m, 2), grounded: true },
  { name: 'createCrateStack', build: (m) => createCrateStack(m, 4, 3), grounded: true },
  { name: 'createSupplyCart', build: (m) => createSupplyCart(m), grounded: true },
];

const MOUNT_PRIMITIVES: PrimitiveCase[] = [
  { name: 'createValveHandwheel', build: (m) => createValveHandwheel(m), grounded: false },
  { name: 'createPressureGauge', build: (m) => createPressureGauge(m), grounded: false },
  { name: 'createIcicleCluster', build: (m) => createIcicleCluster(m, 3, 0.9), grounded: false },
  { name: 'createCableTray', build: (m) => createCableTray(m, 2.0), grounded: false },
  { name: 'createWallShelf', build: (m) => createWallShelf(m, 3, 1.2), grounded: false },
  { name: 'createVentGrille', build: (m) => createVentGrille(m, 0.8, 0.4), grounded: false },
];

test('grounded R12 lab primitives build a finite, non-empty, floor-resting hierarchy', () => {
  for (const spec of GROUNDED_PRIMITIVES) {
    const mats = mockMaterials();
    const group = spec.build(mats);
    group.name = spec.name;
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${spec.name} should produce at least one mesh`);
    for (const mesh of meshes) {
      assert.ok(mesh.geometry, `${spec.name} mesh must carry geometry`);
      assert.ok(mesh.material, `${spec.name} mesh must carry a material`);
    }
    assertReasonableBox(group, true);
  }
});

test('mounted R12 fixtures build a finite, non-empty hierarchy inside the 3 m envelope', () => {
  for (const spec of MOUNT_PRIMITIVES) {
    const mats = mockMaterials();
    const group = spec.build(mats);
    group.name = spec.name;
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${spec.name} should produce at least one mesh`);
    assertReasonableBox(group, false);
  }
});

test('glassware sub-helpers sit on their base and stay small and finite', () => {
  const mats = mockMaterials();
  const pieces: Array<[string, THREE.Group, number]> = [
    ['beaker', createGlassBeaker(mats, 0.05, 0.12), 0.3],
    ['flask', createRoundFlask(mats, 0.07, 0.09), 0.35],
    ['cylinder', createGraduatedCylinder(mats, 0.035, 0.22), 0.4],
  ];
  for (const [name, group, maxH] of pieces) {
    group.name = name;
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0);
    const box = assertReasonableBox(group, true);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(size.y <= maxH, `${name} height ${size.y} exceeds ${maxH} m`);
  }
});

test('addPanelBox places the panel, optional seam strips and corner bolts', () => {
  const mats = mockMaterials();
  const parent = new THREE.Group();
  const panel = addPanelBox(parent, mats, mats.darkMetal, { w: 0.6, h: 0.8, d: 0.1 }, { x: 0, y: 0.4, z: 0 }, { seam: true, bolts: true });
  assert.ok(panel instanceof THREE.Mesh);
  assert.equal(parent.children.length, 1 + 2 + 4, 'panel + 2 seam strips + 4 bolt heads');
  const meshes = collectMeshes(parent);
  assert.ok(meshes.length === 7);
});

test('addSquareLeg grounds a post with a foot plate', () => {
  const mats = mockMaterials();
  const parent = new THREE.Group();
  addSquareLeg(parent, mats.darkMetal, 0.1, 0.1, 0.8, 0.05);
  assert.equal(parent.children.length, 2, 'leg post + foot plate');
  const box = new THREE.Box3().setFromObject(parent);
  assert.ok(box.min.y >= -1e-6);
  assert.ok(Math.abs(box.max.y - 0.8) < 1e-6);
});

test('addCornerPosts places four finite posts inside the shelf footprint', () => {
  const mats = mockMaterials();
  const parent = new THREE.Group();
  const posts = addCornerPosts(parent, mats.darkMetal, 1.4, 0.45, 1.5, 0.04, 0.04);
  assert.equal(posts.length, 4, 'four corner posts');
  for (const post of posts) {
    assert.ok(post instanceof THREE.Mesh);
    assert.ok(Number.isFinite(post.position.x) && Number.isFinite(post.position.z));
    assert.ok(Math.abs(post.position.x) < 0.7 && Math.abs(post.position.z) < 0.23);
    assert.ok(Math.abs(post.position.y - 0.75) < 1e-6);
  }
});

test('addShelfLip places four edge lips or a single front lip inside the shelf footprint', () => {
  const mats = mockMaterials();
  const parent = new THREE.Group();
  const all = addShelfLip(parent, mats.darkMetal, 1.0, 0.5, 0.26, 0.05);
  assert.equal(all.length, 4, 'four edge lips by default');
  for (const lip of all) {
    const b = new THREE.Box3().setFromObject(lip);
    assert.ok(Number.isFinite(b.min.x) && Number.isFinite(b.max.x));
    assert.ok(Number.isFinite(b.min.z) && Number.isFinite(b.max.z));
    assert.ok(Math.abs(b.min.x) >= -0.5 - 1e-6 && Math.abs(b.max.x) <= 0.5 + 1e-6);
    assert.ok(Math.abs(b.min.z) >= -0.25 - 1e-6 && Math.abs(b.max.z) <= 0.25 + 1e-6);
  }

  const parent2 = new THREE.Group();
  const frontOnly = addShelfLip(parent2, mats.darkMetal, 1.0, 0.5, 0.26, 0.05, {
    sides: { front: true, back: false, left: false, right: false },
  });
  assert.equal(frontOnly.length, 1, 'explicit single front lip');
  const frontBox = new THREE.Box3().setFromObject(frontOnly[0]);
  assert.ok(frontBox.min.z > 0.2, 'front lip projects toward +z');
});

test('addPlinthRails lays four floor rails inside the cabinet footprint', () => {
  const mats = mockMaterials();
  const parent = new THREE.Group();
  const rails = addPlinthRails(parent, mats.woodWorn, 0.48, 0.44, 0.08, 0.05);
  assert.equal(rails.length, 4, 'four plinth rails');
  for (const rail of rails) {
    const b = new THREE.Box3().setFromObject(rail);
    assert.ok(b.min.y >= -1e-6, 'plinth rails rest on the floor');
    assert.ok(Number.isFinite(b.min.x) && Number.isFinite(b.min.z));
    assert.ok(Math.abs(b.min.x) >= -0.24 - 1e-6 && Math.abs(b.max.x) <= 0.24 + 1e-6);
    assert.ok(Math.abs(b.min.z) >= -0.22 - 1e-6 && Math.abs(b.max.z) <= 0.22 + 1e-6);
  }
});

test('R13 grounded clutter rests on the floor within the -0.02..0.04 m band', () => {
  const grounded: Array<[string, THREE.Group]> = [
    ['oil-drum', createOilDrum(mockMaterials(), 5)],
    ['cable-spool', createCableSpool(mockMaterials(), 6)],
    ['crate-stack-1', createCrateStack(mockMaterials(), 7, 1)],
    ['crate-stack-3', createCrateStack(mockMaterials(), 8, 3)],
    ['crate-stack-4', createCrateStack(mockMaterials(), 9, 4)],
    ['supply-cart', createSupplyCart(mockMaterials())],
  ];
  for (const [name, group] of grounded) {
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${name} must produce at least one mesh`);
    const box = new THREE.Box3().setFromObject(group);
    assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y));
    assert.ok(box.min.y >= -0.02 && box.min.y <= 0.04, `${name} min.y ${box.min.y} outside floor band`);
    const size = box.getSize(new THREE.Vector3());
    for (const axis of ['x', 'y', 'z'] as const) {
      assert.ok(size[axis] <= 3.0, `${name} ${axis} extent ${size[axis]} exceeds 3 m`);
    }
  }
});

test('R13 wall fixtures record their mount origin and stay inside the 3 m envelope', () => {
  const fixtures: Array<[string, THREE.Group]> = [
    ['wall-shelf', createWallShelf(mockMaterials(), 3, 1.2)],
    ['vent-grille', createVentGrille(mockMaterials(), 0.8, 0.4)],
  ];
  for (const [name, group] of fixtures) {
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${name} must produce at least one mesh`);
    assert.equal(group.userData.mountOrigin, 'wall-face', `${name} must mark the wall mounting plane`);
    assertReasonableBox(group, false);
  }
});

test('R14 grounded detail primitives rest on the floor within the -0.02..0.04 m band', () => {
  const grounded: Array<[string, THREE.Group]> = [
    ['floor-drain-grille', createFloorDrainGrille(mockMaterials(), 0.3)],
    ['waste-bin', createWasteBin(mockMaterials(), 3)],
  ];
  for (const [name, group] of grounded) {
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${name} must produce at least one mesh`);
    assert.equal(group.userData.isSolidObstacle, true, `${name} must register a solid obstacle`);
    assert.ok(
      Array.isArray(group.userData.colliderHalfSize),
      `${name} must carry a collider half size estimate`,
    );
    const box = new THREE.Box3().setFromObject(group);
    assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y));
    assert.ok(box.min.y >= -0.02 && box.min.y <= 0.04, `${name} min.y ${box.min.y} outside floor band`);
    const size = box.getSize(new THREE.Vector3());
    for (const axis of ['x', 'y', 'z'] as const) {
      assert.ok(size[axis] <= 3.0, `${name} ${axis} extent ${size[axis]} exceeds 3 m`);
    }
  }
});

test('R14 wall / run fixtures record their mount origin and stay inside the 3 m envelope', () => {
  const fixtures: Array<[string, THREE.Group, string]> = [
    ['junction-box', createJunctionBox(mockMaterials(), 1), 'wall-face'],
    ['cable-bundle', createCableBundle(mockMaterials(), 1.2), 'run-centre'],
    ['wall-placard', createWallPlacard(mockMaterials(), 2), 'wall-face'],
    ['hook-rail', createHookRail(mockMaterials(), 1.0), 'wall-face'],
  ];
  for (const [name, group, origin] of fixtures) {
    const meshes = collectMeshes(group);
    assert.ok(meshes.length > 0, `${name} must produce at least one mesh`);
    assert.equal(group.userData.mountOrigin, origin, `${name} must mark its mounting plane`);
    assert.notEqual(
      group.userData.isSolidObstacle,
      true,
      `${name} is a wall fixture and must not carry a floor obstacle marker`,
    );
    assertReasonableBox(group, false);
  }
});

test('R14 refined T8 fixture, console desk and reagent shelf stay finite and in envelope', () => {
  const mats = mockMaterials();
  const t8Lit = createT8Fixture(mats, true, 0xdbe8ef);
  const t8Dead = createT8Fixture(mats, false);
  for (const group of [t8Lit.group, t8Dead.group]) {
    collectMeshes(group);
    assertReasonableBox(group, false);
  }

  for (const mode of ['keypad', 'wrecked', 'terminal'] as const) {
    const desk = createConsoleDesk(mats, mode);
    collectMeshes(desk);
    assertReasonableBox(desk, true);
  }

  const shelf = createReagentShelf(mats, 5);
  collectMeshes(shelf);
  const shelfBox = assertReasonableBox(shelf, true);
  const shelfSize = shelfBox.getSize(new THREE.Vector3());
  // The pre-existing contact shadow plane spans 2.2 × 0.85 m; the shelf body
  // itself keeps the original 2.0 × 0.58 m footprint.
  assert.ok(shelfSize.x <= 2.21, `shelf width ${shelfSize.x} kept inside shadow footprint`);
  assert.ok(shelfSize.z <= 0.86, `shelf depth ${shelfSize.z} kept inside shadow footprint`);
});

test('all four creatures stay inside their per-kind bounds and the 1.3–2.05 m guard', () => {
  for (const kind of CREATURE_KINDS) {
    const mats = mockMaterials();
    const creature = createCreature(kind, mats, { quality: 'high' });
    creature.tick(0, 1 / 30);
    const box = new THREE.Box3().setFromObject(creature.group);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(size.y >= 1.3 && size.y <= 2.05, `${kind} height ${size.y} outside 1.3–2.05 m`);
    assert.ok(
      isWithinShapeBounds(kind, { height: size.y, width: size.x, depth: size.z }),
      `${kind} silhouette ${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)} out of bounds`,
    );
    const bounds = CREATURE_SHAPE_BOUNDS[kind as CreatureKind];
    assert.ok(size.y >= bounds.minHeight - 1e-6 && size.y <= bounds.maxHeight + 1e-6);
    creature.dispose();
  }
});

test('R15 room shell keeps floor/ceiling plane truth and adds non-plane trim pieces', () => {
  const mats = mockMaterials();
  const w = 6.0;
  const d = 4.0;
  const h = 2.9;
  const shell = buildRoomShell({
    width: w,
    depth: d,
    height: h,
    northMat: mats.concrete,
    southMat: mats.concrete,
    eastMat: mats.concrete,
    westMat: mats.concrete,
    floorMat: mats.terrazzoFloor,
    ceilingMat: mats.concrete,
  });
  shell.updateMatrixWorld(true);

  let floorWidth = 0;
  let floorDepth = 0;
  let ceilingY = 0;
  const trim: THREE.Mesh[] = [];
  shell.traverse((obj) => {
    assert.ok(Number.isFinite(obj.position.x) && Number.isFinite(obj.position.y) && Number.isFinite(obj.position.z));
    assert.ok(Number.isFinite(obj.scale.x) && Number.isFinite(obj.scale.y) && Number.isFinite(obj.scale.z));
    if (obj instanceof THREE.Mesh && obj.userData.isShellTrim) trim.push(obj);
    if (!(obj instanceof THREE.Mesh) || obj.userData.isRoomShell !== true) return;
    const geo = obj.geometry as THREE.PlaneGeometry;
    if (!(geo instanceof THREE.PlaneGeometry)) return;
    const params = geo.parameters as { width?: number; height?: number };
    if (Math.abs(obj.rotation.x + Math.PI / 2) < 1e-4) {
      floorWidth = params.width ?? 0;
      floorDepth = params.height ?? 0;
    } else if (Math.abs(obj.rotation.x - Math.PI / 2) < 1e-4) {
      ceilingY = obj.position.y;
    }
  });

  // Floor / ceiling plane truth is unchanged by the new trim pieces.
  assert.ok(Math.abs(floorWidth - w) < 1e-6, `floor width ${floorWidth} != ${w}`);
  assert.ok(Math.abs(floorDepth - d) < 1e-6, `floor depth ${floorDepth} != ${d}`);
  assert.ok(Math.abs(ceilingY - h) < 1e-6, `ceiling height ${ceilingY} != ${h}`);

  // Four skirting strips + four corner posts.
  assert.equal(trim.length, 8, 'four skirting strips and four corner posts');
  for (const piece of trim) {
    // Trim must never be misread as the floor / ceiling plane.
    assert.ok(!(piece.geometry instanceof THREE.PlaneGeometry), 'trim is not a plane');
    assert.ok(Math.abs(piece.rotation.x + Math.PI / 2) >= 1e-4, 'trim is not a floor plane');
    assert.ok(Math.abs(piece.rotation.x - Math.PI / 2) >= 1e-4, 'trim is not a ceiling plane');
    const box = new THREE.Box3().setFromObject(piece);
    assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x));
    assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z));
    assert.ok(box.min.y >= -1e-6, 'trim rests at or above the floor');
    assert.ok(box.min.x >= -w / 2 - 1e-6 && box.max.x <= w / 2 + 1e-6, 'trim stays inside west/east bounds');
    assert.ok(box.min.z >= -d / 2 - 1e-6 && box.max.z <= d / 2 + 1e-6, 'trim stays inside north/south bounds');
  }

  const skirts = trim.filter((t) => t.userData.isShellTrim === 'skirting');
  const posts = trim.filter((t) => t.userData.isShellTrim === 'cornerPost');
  assert.equal(skirts.length, 4, 'four skirting strips');
  assert.equal(posts.length, 4, 'four corner posts');
});
