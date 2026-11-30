import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP } from '../data/laboratoryData';
import {
  BASE_LOOK_SENSITIVITY,
  CROUCH_EYE_HEIGHT,
  MAX_PITCH,
  STANDING_EYE_HEIGHT,
  applyLookDelta,
  computeDoorPortalSpecs,
  computeRoomWalkBounds,
  computeYawPitchFromLook,
  findNearestPortalInReach,
  stepFirstPersonMotion,
  type FirstPersonState,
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

test('computeYawPitchFromLook aligns camera forward vector and clamps extreme pitch', () => {
  const north = computeYawPitchFromLook([0, 1.7, 2], [0, 1.7, -2]);
  assert.ok(Math.abs(north.yaw) < 0.001);
  assert.ok(Math.abs(north.pitch) < 0.001);

  const extremeUp = computeYawPitchFromLook([0, 0, 0], [0, 100, -0.01]);
  assert.ok(extremeUp.pitch <= MAX_PITCH + 0.0001);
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