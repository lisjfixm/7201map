import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP } from '../data/laboratoryData';
import {
  CROUCH_EYE_HEIGHT,
  MAX_PITCH,
  STANDING_EYE_HEIGHT,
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
