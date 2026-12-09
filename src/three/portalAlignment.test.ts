import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ZONE_MAP } from '../data/laboratoryData';
import {
  DOOR_WALL_THICKNESS,
  clampToWalkBounds,
  computeDoorPortalSpecs,
  computeRoomWalkBounds,
  type CardinalSide,
  type DoorPortalSpec,
  type FirstPersonState,
  type OpenDoorAperture,
} from './firstPersonController';
import {
  PORTAL_CROSS_DEPTH,
  computeAdjacentRoomTransform,
  detectPortalThresholdCrossing,
  findMatchingReturnPortal,
  normalizeAngle,
  oppositeCardinalSide,
  rotateVecY,
  transformPointToAdjacentLocal,
  transformPlayerAcrossPortal,
  worldPointToWallLocalU,
} from './portalAlignment';

function assertClose(actual: number, expected: number, eps = 1e-5, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label ? label + ': ' : ''}expected ${expected}, got ${actual}`,
  );
}

describe('portalAlignment rigid room-to-room connectivity', () => {
  it('aligns Z01 north olive door flush back-to-back with Z02 west end door', () => {
    const z01Portals = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0');
    const portalA = z01Portals.find((p) => p.targetZone === 'Z02');
    assert.ok(portalA, 'Z01 should have a portal to Z02');
    assertClose(portalA.wallPosition[0], 0.95, 1e-5, 'Z01 olive door X');
    assert.equal(portalA.side, 'north');

    const portalB = findMatchingReturnPortal('Z01', 'Z02', 'F0', portalA);
    assert.equal(portalB.targetZone, 'Z01');
    assert.equal(portalB.side, 'west');

    const tf = computeAdjacentRoomTransform(portalA, portalB, DOOR_WALL_THICKNESS);
    // Z02 west normal (1,0,0) rotated by +PI/2 becomes (0,0,-1) = -portalA.normal
    const rotNormalB = rotateVecY(portalB.normal, tf.rotationY);
    assertClose(rotNormalB[0], -portalA.normal[0], 1e-5, 'normal X');
    assertClose(rotNormalB[2], -portalA.normal[2], 1e-5, 'normal Z');

    // Z02 wall doorway center in world space sits exactly wallThickness behind Z01 north wall
    const rotWallB = rotateVecY(portalB.wallPosition, tf.rotationY);
    const worldWallB = [
      tf.offset[0] + rotWallB[0],
      tf.offset[1] + rotWallB[1],
      tf.offset[2] + rotWallB[2],
    ];
    assertClose(worldWallB[0], portalA.wallPosition[0], 1e-5, 'door X aligned');
    assertClose(worldWallB[1], portalA.wallPosition[1], 1e-5, 'floor Y aligned');
    assertClose(
      worldWallB[2],
      portalA.wallPosition[2] - DOOR_WALL_THICKNESS,
      1e-5,
      'door Z flush across wall thickness',
    );
  });

  it('aligns every cardinal wall pairing (N/S/E/W x N/S/E/W) back-to-back accurately', () => {
    const samples: Record<CardinalSide, Pick<DoorPortalSpec, 'wallPosition' | 'normal'>> = {
      north: { wallPosition: [0.6, 0, -2.5], normal: [0, 0, 1] },
      south: { wallPosition: [-0.4, 0, 3.0], normal: [0, 0, -1] },
      east: { wallPosition: [4.0, 1.2, 0.7], normal: [-1, 0, 0] },
      west: { wallPosition: [-5.0, 0.3, -0.9], normal: [1, 0, 0] },
    };

    for (const sideA of Object.keys(samples) as CardinalSide[]) {
      for (const sideB of Object.keys(samples) as CardinalSide[]) {
        const pA = samples[sideA];
        const pB = samples[sideB];
        const tf = computeAdjacentRoomTransform(pA, pB, DOOR_WALL_THICKNESS);

        const rotNormalB = rotateVecY(pB.normal, tf.rotationY);
        assertClose(rotNormalB[0], -pA.normal[0], 1e-5, `${sideA}->${sideB} normal X`);
        assertClose(rotNormalB[2], -pA.normal[2], 1e-5, `${sideA}->${sideB} normal Z`);

        const rotWallB = rotateVecY(pB.wallPosition, tf.rotationY);
        assertClose(
          tf.offset[0] + rotWallB[0],
          pA.wallPosition[0] - pA.normal[0] * DOOR_WALL_THICKNESS,
          1e-5,
          `${sideA}->${sideB} wall X`,
        );
        assertClose(
          tf.offset[1] + rotWallB[1],
          pA.wallPosition[1],
          1e-5,
          `${sideA}->${sideB} wall Y`,
        );
        assertClose(
          tf.offset[2] + rotWallB[2],
          pA.wallPosition[2] - pA.normal[2] * DOOR_WALL_THICKNESS,
          1e-5,
          `${sideA}->${sideB} wall Z`,
        );
      }
    }
  });

  it('preserves exact world camera position and forward look vector across room promotion (zero jump)', () => {
    const portalA = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0').find((p) => p.targetZone === 'Z02')!;
    const portalB = findMatchingReturnPortal('Z01', 'Z02', 'F0', portalA);
    const tf = computeAdjacentRoomTransform(portalA, portalB, DOOR_WALL_THICKNESS);

    const fpBefore: FirstPersonState = {
      x: 0.92,
      y: 1.7,
      z: -2.43,
      yaw: 0.14,
      pitch: -0.05,
      crouching: false,
      bobPhase: 1.2,
      bobOffsetY: 0.01,
      bobOffsetX: -0.01,
      stepAccumulator: 0.4,
    };

    const fpAfter = transformPlayerAcrossPortal(fpBefore, tf.offset, tf.rotationY);

    // Map fpAfter back into Room A's world frame via offset + RotY(rotationY) * posB
    const backPos = rotateVecY([fpAfter.x, fpAfter.y, fpAfter.z], tf.rotationY);
    assertClose(tf.offset[0] + backPos[0], fpBefore.x, 1e-5, 'world X invariant');
    assertClose(tf.offset[1] + backPos[1], fpBefore.y, 1e-5, 'world Y invariant');
    assertClose(tf.offset[2] + backPos[2], fpBefore.z, 1e-5, 'world Z invariant');

    // Camera forward vector in Three.js is (-sin(yaw), 0, -cos(yaw))
    const fwdBefore: [number, number, number] = [-Math.sin(fpBefore.yaw), 0, -Math.cos(fpBefore.yaw)];
    const fwdAfterLocal: [number, number, number] = [-Math.sin(fpAfter.yaw), 0, -Math.cos(fpAfter.yaw)];
    const fwdAfterInWorld = rotateVecY(fwdAfterLocal, tf.rotationY);
    assertClose(fwdAfterInWorld[0], fwdBefore[0], 1e-5, 'world look X invariant');
    assertClose(fwdAfterInWorld[2], fwdBefore[2], 1e-5, 'world look Z invariant');
  });

  it('allows walking through open doorway apertures while keeping closed walls solid', () => {
    const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
    const portalA = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0').find((p) => p.targetZone === 'Z02')!;

    // Closed door: blocked at bounds.minZ
    const blocked = clampToWalkBounds(0.95, -2.5, bounds, []);
    assertClose(blocked.z, bounds.minZ, 1e-5, 'closed wall blocks');

    // Open door: walking straight through doorway passes past wall plane
    const openAp: OpenDoorAperture = {
      id: portalA.id,
      side: portalA.side,
      targetZone: portalA.targetZone,
      wallPosition: portalA.wallPosition,
      normal: portalA.normal,
      width: portalA.width,
      floorY: portalA.floorY,
    };
    const pass = clampToWalkBounds(0.95, -2.46, bounds, [openAp]);
    assertClose(pass.z, -2.46, 1e-5, 'open doorway lets player walk through');

    // Threshold crossing triggers past PORTAL_CROSS_DEPTH and does NOT trigger back immediately after promotion
    const crossed = detectPortalThresholdCrossing(pass.x, pass.z, [openAp]);
    assert.ok(crossed, 'should detect threshold crossing past wall plane');
    assert.equal(crossed.targetZone, 'Z02');

    const portalB = findMatchingReturnPortal('Z01', 'Z02', 'F0', portalA);
    const tf = computeAdjacentRoomTransform(portalA, portalB, DOOR_WALL_THICKNESS);
    const afterState = transformPlayerAcrossPortal(
      {
        x: pass.x,
        y: 1.7,
        z: pass.z,
        yaw: 0,
        pitch: 0,
        crouching: false,
        bobPhase: 0,
        bobOffsetY: 0,
        bobOffsetX: 0,
        stepAccumulator: 0,
      },
      tf.offset,
      tf.rotationY,
    );

    const returnAp: OpenDoorAperture = {
      id: portalB.id,
      side: portalB.side,
      targetZone: portalB.targetZone,
      wallPosition: portalB.wallPosition,
      normal: portalB.normal,
      width: portalB.width,
      floorY: portalB.floorY,
    };
    // Built-in hysteresis: immediately after stepping through to Room B, should NOT bounce back to Room A
    const bounceCheck = detectPortalThresholdCrossing(afterState.x, afterState.z, [returnAp], PORTAL_CROSS_DEPTH);
    assert.equal(bounceCheck, null, 'threshold hysteresis prevents instant bounce-back');
  });

  it('oppositeCardinalSide pairs the four cardinal walls correctly', () => {
    assert.equal(oppositeCardinalSide('north'), 'south');
    assert.equal(oppositeCardinalSide('south'), 'north');
    assert.equal(oppositeCardinalSide('east'), 'west');
    assert.equal(oppositeCardinalSide('west'), 'east');
  });

  it('threshold crossing never triggers while the player is still inside the room on the inward side', () => {
    const portalA = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0').find((p) => p.targetZone === 'Z02')!;
    const ap: OpenDoorAperture = {
      id: portalA.id,
      side: portalA.side,
      targetZone: portalA.targetZone,
      wallPosition: portalA.wallPosition,
      normal: portalA.normal,
      width: portalA.width,
      floorY: portalA.floorY,
    };
    // Inward side: outward depth is negative, so no crossing even laterally centered.
    const inward = detectPortalThresholdCrossing(
      ap.wallPosition[0],
      ap.wallPosition[2] + 0.5,
      [ap],
    );
    assert.equal(inward, null);
  });

  it('maps room-local wall positions to PlaneGeometry local horizontal U accurately for all 4 walls', () => {
    assertClose(worldPointToWallLocalU('north', [0.95, 0, -2.25]), 0.95);
    assertClose(worldPointToWallLocalU('south', [0.95, 0, 2.25]), -0.95);
    assertClose(worldPointToWallLocalU('east', [9.0, 0, 0.75]), 0.75);
    assertClose(worldPointToWallLocalU('west', [-9.0, 0, 0.75]), -0.75);
  });

  it('normalizes angles into [-π, π] and preserves zero', () => {
    assertClose(normalizeAngle(0), 0);
    assertClose(normalizeAngle(Math.PI * 3), Math.PI, 1e-9);
    assertClose(normalizeAngle(-Math.PI * 3), -Math.PI, 1e-9);
    assertClose(normalizeAngle(Math.PI + 0.4), -Math.PI + 0.4, 1e-9);
    assertClose(normalizeAngle(-Math.PI - 0.4), Math.PI - 0.4, 1e-9);
  });

  it('degrades non-finite angles to zero without looping or leaking NaN', () => {
    assert.equal(normalizeAngle(NaN), 0);
    assert.equal(normalizeAngle(Infinity), 0);
    assert.equal(normalizeAngle(-Infinity), 0);
  });

  it('rotateVecY keeps the vector unchanged at angle 0 and round-trips arbitrary angles', () => {
    const v: [number, number, number] = [1.2, 0.8, -0.6];
    const identity = rotateVecY(v, 0);
    assertClose(identity[0], v[0], 1e-9);
    assertClose(identity[1], v[1], 1e-9);
    assertClose(identity[2], v[2], 1e-9);

    const theta = 0.73;
    const rotated = rotateVecY(v, theta);
    const back = rotateVecY(rotated, -theta);
    assertClose(back[0], v[0], 1e-9);
    assertClose(back[1], v[1], 1e-9);
    assertClose(back[2], v[2], 1e-9);
  });

  it('rotateVecY leaves the vector untouched for a non-finite angle', () => {
    const v: [number, number, number] = [1.2, 0.8, -0.6];
    for (const badAngle of [NaN, Infinity, -Infinity]) {
      const out = rotateVecY(v, badAngle);
      assert.deepEqual(out, v);
    }
  });

  it('transformPointToAdjacentLocal inverts the world = offset + RotY(θ)·local frame', () => {
    const offset: [number, number, number] = [2.4, 1.7, -1.1];
    const theta = 1.15;
    const local: [number, number, number] = [0.35, 0.1, -0.28];

    // world = offset + RotY(theta)·local
    const rotated = rotateVecY(local, theta);
    const world: [number, number, number] = [
      offset[0] + rotated[0],
      offset[1] + rotated[1],
      offset[2] + rotated[2],
    ];

    const recovered = transformPointToAdjacentLocal(world, offset, theta);
    assertClose(recovered[0], local[0], 1e-9);
    assertClose(recovered[1], local[1], 1e-9);
    assertClose(recovered[2], local[2], 1e-9);
  });

  it('threshold crossing requires both outward depth past the plane and lateral alignment inside the aperture', () => {
    const portalA = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0').find((p) => p.targetZone === 'Z02')!;
    const ap: OpenDoorAperture = {
      id: portalA.id,
      side: portalA.side,
      targetZone: portalA.targetZone,
      wallPosition: portalA.wallPosition,
      normal: portalA.normal,
      width: portalA.width,
      floorY: portalA.floorY,
    };

    // Still inside the room (negative outward depth): no crossing
    const inside = detectPortalThresholdCrossing(ap.wallPosition[0], ap.wallPosition[2] + 0.4, [ap]);
    assert.equal(inside, null);

    // Past the plane but laterally outside the doorway width: no crossing
    const passHalfW = Math.max(0.32, ap.width * 0.5);
    const outsideX = ap.wallPosition[0] + passHalfW + 0.25;
    const beside = detectPortalThresholdCrossing(outsideX, ap.wallPosition[2] - 0.2, [ap]);
    assert.equal(beside, null);

    // Past the plane and inside the aperture: crossing detected
    const crossed = detectPortalThresholdCrossing(
      ap.wallPosition[0],
      ap.wallPosition[2] - PORTAL_CROSS_DEPTH - 0.05,
      [ap],
    );
    assert.ok(crossed);
    assert.equal(crossed.targetZone, 'Z02');
  });

  it('threshold crossing rejects non-finite player coordinates and a corrupt threshold depth', () => {
    const portalA = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0').find((p) => p.targetZone === 'Z02')!;
    const ap: OpenDoorAperture = {
      id: portalA.id,
      side: portalA.side,
      targetZone: portalA.targetZone,
      wallPosition: portalA.wallPosition,
      normal: portalA.normal,
      width: portalA.width,
      floorY: portalA.floorY,
    };

    assert.equal(detectPortalThresholdCrossing(NaN, ap.wallPosition[2], [ap]), null);
    assert.equal(detectPortalThresholdCrossing(ap.wallPosition[0], Infinity, [ap]), null);
    assert.equal(detectPortalThresholdCrossing(-Infinity, ap.wallPosition[2], [ap]), null);

    // A non-finite crossDepth falls back to the default instead of forcing a phantom trigger.
    const fallback = detectPortalThresholdCrossing(
      ap.wallPosition[0],
      ap.wallPosition[2] - PORTAL_CROSS_DEPTH - 0.05,
      [ap],
      NaN,
    );
    assert.ok(fallback);
    assert.equal(fallback.targetZone, 'Z02');

    // A non-positive penetration depth is corrupt: it must fall back to the
    // default throat depth instead of promoting the adjacent room at the plane.
    const nearPlane = detectPortalThresholdCrossing(
      ap.wallPosition[0],
      ap.wallPosition[2] - 0.02,
      [ap],
      -0.3,
    );
    assert.equal(nearPlane, null);

    const zeroDepth = detectPortalThresholdCrossing(
      ap.wallPosition[0],
      ap.wallPosition[2] - 0.02,
      [ap],
      0,
    );
    assert.equal(zeroDepth, null);
  });
});
