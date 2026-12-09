import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP, getZoneScaledMetrics } from '../data/laboratoryData';
import {
  BASE_LOOK_SENSITIVITY,
  CROUCH_EYE_HEIGHT,
  CROUCH_SPEED,
  MAX_PITCH,
  OBSTACLE_PLAYER_RADIUS,
  SPRINT_SPEED,
  STANDING_EYE_HEIGHT,
  WALK_SPEED,
  applyLookDelta,
  computeDoorPortalSpecs,
  computeRoomWalkBounds,
  computeYawPitchFromLook,
  clampToWalkBounds,
  findNearestPortalInReach,
  resolveHeadBobEnabled,
  resolveMoveSpeed,
  resolveObstacleCollisions,
  sampleFloorElevation,
  stepFirstPersonMotion,
  type FirstPersonState,
  type ObstacleBox2D,
  type RoomWalkBounds,
} from './firstPersonController';

function makeInitialState(overrides: Partial<FirstPersonState> = {}): FirstPersonState {
  return {
    x: 0,
    y: STANDING_EYE_HEIGHT,
    z: 0,
    yaw: 0,
    pitch: 0,
    crouching: false,
    bobPhase: 0,
    bobOffsetY: 0,
    bobOffsetX: 0,
    stepAccumulator: 0,
    ...overrides,
  };
}

test('computeRoomWalkBounds clamps player inside Z01 walls and prevents clipping', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  assert.ok(bounds.maxX > 1.2 && bounds.maxX < 1.9);
  assert.ok(bounds.maxZ > 1.5 && bounds.maxZ < 2.25);

  // Walk far forward (-Z) for many steps
  let state = makeInitialState({ x: 0, z: 0, yaw: 0 });
  for (let i = 0; i < 60; i++) {
    const res = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: true, crouch: false },
      bounds,
      0.05,
    );
    state = res.nextState;
  }
  assert.equal(state.z, bounds.minZ);
  assert.ok(Math.abs(state.z) < 2.25, 'Player must stay strictly inside room shell');
});

test('crouch lowers eye height and triggers footsteps at slower cadence than sprint', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');

  let crouchState = makeInitialState({ x: 0, z: 0, yaw: -Math.PI / 2 }); // facing +X
  let crouchSteps = 0;
  for (let i = 0; i < 40; i++) {
    const res = stepFirstPersonMotion(
      crouchState,
      { forward: 1, right: 0, sprint: false, crouch: true },
      bounds,
      0.05,
    );
    crouchState = res.nextState;
    if (res.didFootstep) crouchSteps++;
  }
  assert.ok(
    Math.abs(crouchState.y - CROUCH_EYE_HEIGHT) < 0.05,
    `Expected crouch eye height near ${CROUCH_EYE_HEIGHT}, got ${crouchState.y}`,
  );
  assert.ok(crouchSteps >= 2, 'Crouch walking should still trigger soft footsteps');

  let sprintState = makeInitialState({ x: 0, z: 0, yaw: -Math.PI / 2 });
  let sprintSteps = 0;
  for (let i = 0; i < 40; i++) {
    const res = stepFirstPersonMotion(
      sprintState,
      { forward: 1, right: 0, sprint: true, crouch: false },
      bounds,
      0.05,
    );
    sprintState = res.nextState;
    if (res.didFootstep) sprintSteps++;
  }
  assert.ok(sprintState.x > crouchState.x * 2, 'Sprint should cover significantly more ground than crouch');
  assert.ok(sprintSteps > crouchSteps, 'Sprint should generate more footsteps over same duration');
});

test('computeDoorPortalSpecs places grounded portals and findNearestPortalInReach detects facing door', () => {
  const z01Portals = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0');
  assert.equal(z01Portals.length, 1);
  assert.equal(z01Portals[0].targetZone, 'Z02');

  // Standing in front of Z01 north door facing north (-Z)
  const hit = findNearestPortalInReach([0.8, 1.7, -0.8], [0, 0, -1], z01Portals);
  assert.ok(hit !== null);
  assert.equal(hit.targetZone, 'Z02');

  // Standing far away facing opposite direction (+Z) should not trigger
  const miss = findNearestPortalInReach([0.8, 1.7, 1.8], [0, 0, 1], z01Portals);
  assert.equal(miss, null);

  // Blueprint Z00 has no first-person door portals
  assert.equal(computeDoorPortalSpecs(ZONE_MAP.Z00, 'F0').length, 0);
});

test('findNearestPortalInReach degrades non-finite pose or direction to null without NaN scoring', () => {
  const z01Portals = computeDoorPortalSpecs(ZONE_MAP.Z01, 'F0');

  assert.equal(findNearestPortalInReach([NaN, 1.7, -0.8], [0, 0, -1], z01Portals), null);
  assert.equal(findNearestPortalInReach([0.8, 1.7, -0.8], [NaN, 0, -1], z01Portals), null);
  assert.equal(findNearestPortalInReach([0.8, Infinity, -0.8], [0, 0, -1], z01Portals), null);

  // A portal whose anchor is corrupt is skipped rather than scored with NaN.
  const corrupt = z01Portals.map((p) => ({ ...p, position: [NaN, NaN, NaN] as [number, number, number] }));
  assert.equal(findNearestPortalInReach([0.8, 1.7, -0.8], [0, 0, -1], corrupt), null);
});

test('computeYawPitchFromLook aligns camera forward vector and clamps extreme pitch', () => {
  const north = computeYawPitchFromLook([0, 1.7, 2], [0, 1.7, -2]);
  assert.ok(Math.abs(north.yaw) < 0.001);
  assert.ok(Math.abs(north.pitch) < 0.001);

  const extremeUp = computeYawPitchFromLook([0, 0, 0], [0, 100, -0.01]);
  assert.ok(extremeUp.pitch <= MAX_PITCH + 0.0001);
});

test('computeYawPitchFromLook degrades to a neutral heading on non-finite endpoints', () => {
  const badPos: [number, number, number] = [NaN, 1.7, 0];
  const badTarget: [number, number, number] = [0, Infinity, -2];
  assert.deepEqual(computeYawPitchFromLook(badPos, [0, 1.7, -2]), { yaw: 0, pitch: 0 });
  assert.deepEqual(computeYawPitchFromLook([0, 1.7, 0], badTarget), { yaw: 0, pitch: 0 });
});

test('zero input applies friction so residual velocity decays to a stop and velocity is carried in state', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState({ x: 0, z: 0, yaw: 0, velX: 2.0, velZ: 0 });

  let prevSpeed = Math.hypot(state.velX ?? 0, state.velZ ?? 0);
  for (let i = 0; i < 30; i++) {
    const res = stepFirstPersonMotion(
      state,
      { forward: 0, right: 0, sprint: false, crouch: false },
      bounds,
      0.05,
    );
    state = res.nextState;
    assert.notEqual(state.velX, undefined, 'nextState should retain planar velX');
    assert.notEqual(state.velZ, undefined, 'nextState should retain planar velZ');
    const speed = Math.hypot(state.velX ?? 0, state.velZ ?? 0);
    assert.ok(speed <= prevSpeed + 1e-6, `friction should not accelerate (${speed} > ${prevSpeed})`);
    prevSpeed = speed;
  }

  assert.ok(prevSpeed < 0.05, `residual drift should settle near zero, got ${prevSpeed}`);
  assert.ok(Math.abs(state.x) < 0.3 && Math.abs(state.z) < 0.3, 'coasting without input barely moves');
});

test('partial input scales target speed and over-diagonal input is normalized to unit magnitude', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');

  // Full forward input
  let full = makeInitialState({ x: 0, z: 0, yaw: 0 });
  for (let i = 0; i < 24; i++) {
    full = stepFirstPersonMotion(
      full,
      { forward: 1, right: 0, sprint: false, crouch: false },
      bounds,
      0.05,
    ).nextState;
  }

  // Half forward input: target velocity scaled by inputScale = 0.5
  let half = makeInitialState({ x: 0, z: 0, yaw: 0 });
  for (let i = 0; i < 24; i++) {
    half = stepFirstPersonMotion(
      half,
      { forward: 0.5, right: 0, sprint: false, crouch: false },
      bounds,
      0.05,
    ).nextState;
  }

  const fullDist = Math.hypot(full.x, full.z);
  const halfDist = Math.hypot(half.x, half.z);
  assert.ok(halfDist < fullDist, 'half input should cover less ground than full input');
  assert.ok(halfDist > fullDist * 0.35, 'half input still produces meaningful motion');

  // Over-diagonal input (1, 1) has magnitude √2 > 1; it must normalize, not exceed walk speed
  const diag = stepFirstPersonMotion(
    makeInitialState({ x: 0, z: 0, yaw: 0 }),
    { forward: 1, right: 1, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.ok(diag.speed <= 2.45 + 0.25, 'diagonal input must not exceed walk speed materially');
});

test('sprint walks faster than normal walk, which walks faster than crouch, for identical input', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');

  const runStance = (crouch: boolean, sprint: boolean) => {
    let state = makeInitialState({ x: 0, z: 0, yaw: -Math.PI / 2 });
    for (let i = 0; i < 30; i++) {
      state = stepFirstPersonMotion(
        state,
        { forward: 1, right: 0, sprint, crouch },
        bounds,
        0.05,
      ).nextState;
    }
    return Math.hypot(state.x, state.z);
  };

  const crouchDist = runStance(true, false);
  const walkDist = runStance(false, false);
  const sprintDist = runStance(false, true);

  assert.ok(crouchDist < walkDist, 'crouch slower than walk');
  assert.ok(walkDist < sprintDist, 'walk slower than sprint');
});

test('applyLookDelta scales yaw/pitch linearly with sensitivity and clamps pitch to MAX_PITCH', () => {
  const r05 = applyLookDelta(0, 0, 100, -100, BASE_LOOK_SENSITIVITY * 0.5);
  const r10 = applyLookDelta(0, 0, 100, -100, BASE_LOOK_SENSITIVITY * 1);
  const r20 = applyLookDelta(0, 0, 100, -100, BASE_LOOK_SENSITIVITY * 2);

  assert.ok(Math.abs(r10.yaw - 2 * r05.yaw) < 1e-9);
  assert.ok(Math.abs(r20.yaw - 2 * r10.yaw) < 1e-9);
  assert.ok(Math.abs(r10.pitch - 2 * r05.pitch) < 1e-9);

  const up = applyLookDelta(0, 0, 0, -100, BASE_LOOK_SENSITIVITY);
  assert.ok(up.pitch <= MAX_PITCH + 1e-9);
  const down = applyLookDelta(0, 0, 0, 100, BASE_LOOK_SENSITIVITY);
  assert.ok(down.pitch >= -MAX_PITCH - 1e-9);
});

test('headBob disabled holds bob offsets at zero while walking and preserves phase', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState({ bobPhase: 1.2 });
  for (let i = 0; i < 20; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false, headBob: false },
      bounds,
      0.05,
    ).nextState;
  }
  assert.equal(state.bobOffsetY, 0);
  assert.equal(state.bobOffsetX, 0);
  assert.equal(state.bobPhase, 1.2, 'phase retained when head-bob is off');
});

test('resolveHeadBobEnabled gates reduced motion over the player switch and degrades non-booleans', () => {
  // OS reduced motion forces bob off even when the player switch is on / unset.
  assert.equal(resolveHeadBobEnabled(true, true), false);
  assert.equal(resolveHeadBobEnabled(undefined, true), false);
  // The player's own switch still governs motion otherwise.
  assert.equal(resolveHeadBobEnabled(true, false), true);
  assert.equal(resolveHeadBobEnabled(undefined, false), true);
  assert.equal(resolveHeadBobEnabled(false, false), false);
  assert.equal(resolveHeadBobEnabled(false, undefined), false);
  // Non-boolean / missing reduced-motion values degrade to "no OS override".
  for (const bad of [undefined, null, 0, 1, 'yes', NaN, {}]) {
    assert.equal(resolveHeadBobEnabled(true, bad as boolean), true);
    assert.equal(resolveHeadBobEnabled(false, bad as boolean), false);
  }
});

test('reduced motion forces walking bob offsets to zero and keeps the phase and eye height', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState({ bobPhase: 1.2 });
  for (let i = 0; i < 20; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false, headBob: true, reducedMotion: true },
      bounds,
      0.05,
    ).nextState;
  }
  assert.equal(state.bobOffsetY, 0);
  assert.equal(state.bobOffsetX, 0);
  assert.equal(state.bobPhase, 1.2, 'phase retained when reduced motion suppresses bob');
  assert.ok(Math.abs(state.y - STANDING_EYE_HEIGHT) < 0.05, `standing eye height stays ${STANDING_EYE_HEIGHT} m`);
});

test('reduced motion combined with the headBob-off switch still holds bob at zero', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState({ bobPhase: 0.6 });
  for (let i = 0; i < 16; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false, headBob: false, reducedMotion: true },
      bounds,
      0.05,
    ).nextState;
  }
  assert.equal(state.bobOffsetY, 0);
  assert.equal(state.bobOffsetX, 0);
  assert.equal(state.bobPhase, 0.6);
});

test('non-boolean reduced motion does not suppress the player head-bob switch', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState();
  for (let i = 0; i < 12; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false, headBob: true, reducedMotion: 1 as unknown as boolean },
      bounds,
      0.05,
    ).nextState;
  }
  assert.ok(state.bobOffsetY !== 0 || state.bobOffsetX !== 0, 'degenerate flag keeps player bob');
});

test('headBob enabled produces non-zero bob offsets during walking', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  let state = makeInitialState();
  for (let i = 0; i < 12; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false, headBob: true },
      bounds,
      0.05,
    ).nextState;
  }
  assert.ok(state.bobOffsetY !== 0 || state.bobOffsetX !== 0, 'walking head-bob should apply offset');
});

test('applyLookDelta treats non-finite and negative sensitivity as a zero scale', () => {
  const nan = applyLookDelta(0, 0, 100, -100, NaN);
  assert.equal(nan.yaw, 0);
  assert.equal(nan.pitch, 0);

  const inf = applyLookDelta(0, 0, 100, -100, Infinity);
  assert.equal(inf.yaw, 0);
  assert.equal(inf.pitch, 0);

  const neg = applyLookDelta(0, 0, 100, -100, -0.5);
  assert.equal(neg.yaw, 0);
  assert.equal(neg.pitch, 0);
});

test('applyLookDelta rejects non-finite look deltas and heading without leaking NaN', () => {
  const badDx = applyLookDelta(0, 0, NaN, 0, 0.0024);
  assert.ok(Number.isFinite(badDx.yaw) && Number.isFinite(badDx.pitch));
  assert.equal(badDx.yaw, 0);

  const badDy = applyLookDelta(0, 0, 0, Infinity, 0.0024);
  assert.ok(Number.isFinite(badDy.pitch));

  const badHeading = applyLookDelta(NaN, -Infinity, 50, -50, 0.0024);
  assert.ok(Number.isFinite(badHeading.yaw) && Number.isFinite(badHeading.pitch));
  assert.ok(Math.abs(badHeading.pitch) <= MAX_PITCH);
});

test('resolveObstacleCollisions keeps the circle outside solid boxes and ejects interior spawns to the nearest face', () => {
  const box: ObstacleBox2D = { id: 'cab', minX: -0.5, maxX: 0.5, minZ: -0.4, maxZ: 0.4 };

  // Approaching from the south (+Z) gets pushed back to box.maxZ + radius.
  const pushed = resolveObstacleCollisions(0, 0.6, [box]);
  assert.ok(pushed.z >= box.maxZ + OBSTACLE_PLAYER_RADIUS - 1e-6, 'south approach must slide outside the box');

  // A spawn with the center inside the box is ejected to an exterior face.
  const ejected = resolveObstacleCollisions(0.4, 0.3, [box]);
  const stillInside =
    ejected.x > box.minX && ejected.x < box.maxX && ejected.z > box.minZ && ejected.z < box.maxZ;
  assert.equal(stillInside, false, 'interior spawn must be pushed out of the box');

  // No obstacles returns the input coordinates unchanged.
  const free = resolveObstacleCollisions(1, 2, []);
  assert.equal(free.x, 1);
  assert.equal(free.z, 2);
});

test('sampleFloorElevation stays flat in ordinary rooms and climbs linearly along the stairwell', () => {
  const flat = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  assert.equal(sampleFloorElevation(0.3, 1.1, flat), 0);

  const stair = computeRoomWalkBounds(ZONE_MAP.Z03, 'F0');
  assert.equal(stair.isStairwell, true);
  assert.equal(stair.stairTotalRise, 2.2);
  assert.ok(Math.abs(sampleFloorElevation(0, stair.maxZ, stair)) < 1e-6, 'south end is base floor');
  assert.ok(
    Math.abs(sampleFloorElevation(0, stair.minZ, stair) - stair.stairTotalRise) < 1e-6,
    'north end is full rise',
  );
  const mid = sampleFloorElevation(0, (stair.maxZ + stair.minZ) / 2, stair);
  assert.ok(Math.abs(mid - stair.stairTotalRise / 2) < 1e-6, 'middle is half rise');
});

test('computeRoomWalkBounds insets walls by player radius and tracks stair rise per scale preset', () => {
  const b = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');
  const m = getZoneScaledMetrics(ZONE_MAP.Z02, 'F0');
  assert.ok(b.maxX <= m.width * 0.5, 'east/west inset from room half-width');
  assert.ok(b.maxZ <= m.depth * 0.5, 'north/south inset from room half-depth');

  assert.equal(computeRoomWalkBounds(ZONE_MAP.Z03, 'A').stairTotalRise, 4.2);
  assert.equal(computeRoomWalkBounds(ZONE_MAP.Z03, 'B').stairTotalRise, 8.4);
  assert.equal(computeRoomWalkBounds(ZONE_MAP.Z02, 'C').stairTotalRise, 0);
});

test('clampToWalkBounds keeps the player out of solid obstacle boxes even when pushed toward them', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');
  const obs: ObstacleBox2D = { id: 'desk', minX: -0.6, maxX: 0.6, minZ: 0.2, maxZ: 0.8 };
  let state = makeInitialState({ x: 0, z: bounds.minZ, yaw: 0 });
  for (let i = 0; i < 60; i++) {
    state = stepFirstPersonMotion(
      state,
      { forward: 1, right: 0, sprint: false, crouch: false },
      bounds,
      0.05,
      [],
      [obs],
    ).nextState;
  }
  const inside = state.x > obs.minX && state.x < obs.maxX && state.z > obs.minZ && state.z < obs.maxZ;
  assert.equal(inside, false, 'player must never end up inside the obstacle AABB');
});

test('zero input yields zero speed and over-diagonal input stays within walk speed', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  const idle = stepFirstPersonMotion(
    makeInitialState(),
    { forward: 0, right: 0, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.ok(idle.speed < 1e-6, 'no input should carry no speed');

  const diag = stepFirstPersonMotion(
    makeInitialState(),
    { forward: 1, right: 1, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.ok(diag.speed <= 2.45 + 0.25, 'diagonal input must not exceed walk speed materially');
});

test('non-finite player state snaps to bounds center without propagating NaN/Infinity', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;
  const state = makeInitialState({
    x: NaN,
    y: Infinity,
    z: NaN,
    yaw: NaN,
    pitch: NaN,
    velX: Infinity,
    velZ: -Infinity,
    bobPhase: NaN,
    bobOffsetY: NaN,
    bobOffsetX: NaN,
    stepAccumulator: NaN,
  });

  const res = stepFirstPersonMotion(
    state,
    { forward: 0, right: 0, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  const s = res.nextState;

  assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z));
  assert.ok(Math.abs(s.x - centerX) < 1e-9, 'non-finite x must reset to bounds center');
  assert.ok(Math.abs(s.z - centerZ) < 1e-9, 'non-finite z must reset to bounds center');
  assert.ok(Number.isFinite(s.velX) && Number.isFinite(s.velZ));
  assert.ok(Number.isFinite(s.yaw) && Number.isFinite(s.pitch));
  assert.ok(Number.isFinite(s.bobPhase) && Number.isFinite(s.stepAccumulator));
});

test('degenerate and non-finite bounds do not crash clamping or motion', () => {
  const inverted: RoomWalkBounds = {
    minX: 5,
    maxX: -5,
    minZ: 2,
    maxZ: -2,
    floorY: 0,
    ceilingY: 3,
    isStairwell: false,
    stairTotalRise: 0,
  };
  const r1 = clampToWalkBounds(1, 1, inverted);
  assert.ok(Number.isFinite(r1.x) && Number.isFinite(r1.z));
  assert.ok(Math.abs(r1.x) <= 5 && Math.abs(r1.z) <= 2, 'inverted pair swaps before clamping');

  const nanBounds: RoomWalkBounds = {
    minX: NaN,
    maxX: NaN,
    minZ: Infinity,
    maxZ: -Infinity,
    floorY: NaN,
    ceilingY: NaN,
    isStairwell: false,
    stairTotalRise: NaN,
  };
  const r2 = clampToWalkBounds(NaN, Infinity, nanBounds);
  assert.ok(Number.isFinite(r2.x) && Number.isFinite(r2.z));

  const step = stepFirstPersonMotion(
    makeInitialState(),
    { forward: 1, right: 0, sprint: false, crouch: false },
    nanBounds,
    0.05,
  );
  assert.ok(Number.isFinite(step.nextState.x));
  assert.ok(Number.isFinite(step.nextState.y));
  assert.ok(Number.isFinite(step.nextState.z));

  const nanDt = stepFirstPersonMotion(
    makeInitialState(),
    { forward: 1, right: 0, sprint: false, crouch: false },
    computeRoomWalkBounds(ZONE_MAP.Z01, 'F0'),
    NaN,
  );
  assert.ok(Number.isFinite(nanDt.nextState.x) && Number.isFinite(nanDt.nextState.z));
});

test('obstacles with non-finite or inverted coordinates are skipped', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');
  const ghost: ObstacleBox2D = { id: 'ghost', minX: NaN, maxX: 0.5, minZ: -0.4, maxZ: 0.4 };
  const inf: ObstacleBox2D = { id: 'inf', minX: -Infinity, maxX: Infinity, minZ: -0.4, maxZ: 0.4 };
  const inverted: ObstacleBox2D = { id: 'inv', minX: 0.5, maxX: -0.5, minZ: -0.4, maxZ: 0.4 };

  const res = clampToWalkBounds(0, 0, bounds, [], [ghost, inf, inverted]);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
  assert.ok(Math.abs(res.x) < 1 && Math.abs(res.z) < 1, 'bad boxes must not eject or trap the player');

  const stepped = stepFirstPersonMotion(
    makeInitialState(),
    { forward: 1, right: 0, sprint: false, crouch: false },
    bounds,
    0.05,
    [],
    [ghost, inf, inverted],
  );
  assert.ok(Number.isFinite(stepped.nextState.x) && Number.isFinite(stepped.nextState.z));
});

test('non-finite movement input components are treated as zero', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  const res = stepFirstPersonMotion(
    makeInitialState({ x: 0, z: 0, yaw: 0, velX: 0, velZ: 0 }),
    { forward: NaN, right: Infinity, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.ok(res.speed < 1e-6, 'NaN/Infinity input must yield zero speed');
  assert.ok(Math.abs(res.nextState.x) < 1e-6 && Math.abs(res.nextState.z) < 1e-6);
  assert.ok(Number.isFinite(res.nextState.velX) && Number.isFinite(res.nextState.velZ));
});

// vdb 0.24 切片 A: 碰撞守門與跨呼叫獨立（scratch 語意）。

test('resolveObstacleCollisions does not retain obstacles from a previous call', () => {
  const boxA: ObstacleBox2D = { id: 'box-a', minX: -0.5, maxX: 0.5, minZ: -0.4, maxZ: 0.4 };

  // First call: box A blocks the south approach.
  const pushed = resolveObstacleCollisions(0, 0.6, [boxA]);
  assert.ok(pushed.z >= boxA.maxZ + OBSTACLE_PLAYER_RADIUS - 1e-6);

  // Second call with an empty list must not keep box A's exclusion: coordinates pass through.
  const free = resolveObstacleCollisions(pushed.x, 0.6, []);
  assert.ok(Math.abs(free.z - 0.6) < 1e-6, 'no obstacles means no push');

  // A third call with a fresh box B only honours the current list.
  const boxB: ObstacleBox2D = { id: 'box-b', minX: -0.5, maxX: 0.5, minZ: 0.8, maxZ: 1.6 };
  const againstB = resolveObstacleCollisions(0, 0.6, [boxB]);
  assert.ok(Number.isFinite(againstB.x) && Number.isFinite(againstB.z));
});

test('duplicate finite obstacles and mixed non-finite entries are gated without trapping the player', () => {
  const finite: ObstacleBox2D = { id: 'desk', minX: -0.6, maxX: 0.6, minZ: 0.2, maxZ: 0.8 };
  const ghost: ObstacleBox2D = { id: 'ghost', minX: NaN, maxX: 0.5, minZ: -0.4, maxZ: 0.4 };
  const duplicated = [finite, finite, ghost];

  const res = resolveObstacleCollisions(0, 0.6, duplicated);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
  const inside = res.x > finite.minX && res.x < finite.maxX && res.z > finite.minZ && res.z < finite.maxZ;
  assert.equal(inside, false, 'finite duplicate still ejects the player');

  // clampToWalkBounds keeps the same gate across repeated calls.
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z02, 'F0');
  const clamped = clampToWalkBounds(0, 0.6, bounds, [], duplicated);
  assert.ok(Number.isFinite(clamped.x) && Number.isFinite(clamped.z));

  const noObstacles = clampToWalkBounds(clamped.x, clamped.z, bounds, [], []);
  assert.ok(Number.isFinite(noObstacles.x) && Number.isFinite(noObstacles.z));
});

test('every doorway portal keeps width and height inside the design envelope', () => {
  const presets = ['F0', 'A', 'B', 'C'] as const;
  for (const zone of Object.values(ZONE_MAP)) {
    for (const preset of presets) {
      for (const portal of computeDoorPortalSpecs(zone, preset)) {
        assert.ok(
          portal.width >= 0.82 && portal.width <= 1.04,
          `doorway width ${portal.width} out of range at ${portal.id}`,
        );
        assert.ok(
          portal.height >= 1.85 && portal.height <= 2.15,
          `doorway height ${portal.height} out of range at ${portal.id}`,
        );
      }
    }
  }
});
// --- R17 slice A: movement / feel constant gates -----------------------------

test('resolveMoveSpeed resolves walk, sprint and crouch limits and crouch wins over sprint', () => {
  assert.equal(resolveMoveSpeed({ forward: 0, right: 0, sprint: false, crouch: false }), WALK_SPEED);
  assert.equal(resolveMoveSpeed({ forward: 0, right: 0, sprint: true, crouch: false }), SPRINT_SPEED);
  assert.equal(resolveMoveSpeed({ forward: 0, right: 0, sprint: false, crouch: true }), CROUCH_SPEED);
  // Crouch takes priority: a crouched player cannot outrun the crouch speed.
  assert.equal(resolveMoveSpeed({ forward: 0, right: 0, sprint: true, crouch: true }), CROUCH_SPEED);
});

test('applyLookDelta treats non-finite and negative sensitivity as zero gain', () => {
  for (const bad of [NaN, Infinity, -Infinity, -1, -0.5]) {
    const r = applyLookDelta(0, 0, 100, -100, bad);
    assert.equal(r.yaw, 0, `yaw unchanged for sensitivity ${bad}`);
    assert.equal(r.pitch, 0, `pitch unchanged for sensitivity ${bad}`);
  }
});

test('applyLookDelta rejects non-finite look deltas without poisoning the heading', () => {
  // Non-finite dx leaves yaw unchanged; finite dy still moves pitch.
  const r1 = applyLookDelta(0.3, -0.2, NaN, 10, BASE_LOOK_SENSITIVITY);
  assert.equal(r1.yaw, 0.3);
  assert.ok(r1.pitch < -0.2);

  // Non-finite dy leaves pitch unchanged; finite dx still moves yaw.
  const r2 = applyLookDelta(0.3, -0.2, 10, Infinity, BASE_LOOK_SENSITIVITY);
  assert.equal(r2.pitch, -0.2);
  assert.ok(r2.yaw < 0.3);
});

test('applyLookDelta clamps pitch at the MAX_PITCH boundary on either side', () => {
  const up = applyLookDelta(0, 0, 0, -1000, BASE_LOOK_SENSITIVITY);
  assert.ok(up.pitch <= MAX_PITCH + 1e-9);
  assert.ok(up.pitch >= MAX_PITCH - 1e-9);
  const down = applyLookDelta(0, 0, 0, 1000, BASE_LOOK_SENSITIVITY);
  assert.ok(down.pitch >= -MAX_PITCH - 1e-9);
  assert.ok(down.pitch <= -MAX_PITCH + 1e-9);
});

test('stepFirstPersonMotion normalizes diagonal input magnitude and drops non-finite input', () => {
  const bounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  const start = makeInitialState({ x: 0, z: 0, yaw: 0 });

  // Diagonal at magnitude > 1 is normalized, so it does not move faster than a pure axis.
  const diag = stepFirstPersonMotion(
    start,
    { forward: 1, right: 1, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  const pure = stepFirstPersonMotion(
    start,
    { forward: 1, right: 0, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.ok(Math.hypot(diag.nextState.x - start.x, diag.nextState.z - start.z) <=
    Math.hypot(pure.nextState.x - start.x, pure.nextState.z - start.z) + 1e-9);

  // Non-finite input degrades to zero motion: the pose stays put.
  const bad = stepFirstPersonMotion(
    start,
    { forward: NaN, right: Infinity, sprint: false, crouch: false },
    bounds,
    0.05,
  );
  assert.equal(bad.nextState.x, 0);
  assert.equal(bad.nextState.z, 0);
  assert.ok(Number.isFinite(bad.nextState.yaw) && Number.isFinite(bad.nextState.pitch));
});
