import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeJoystickInput,
  JOYSTICK_DEAD_ZONE,
  JOYSTICK_MAX_RADIUS,
  JOYSTICK_SPRINT_THRESHOLD,
} from './joystickInput.ts';

test('centered pointer yields a neutral stick', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 100 });
  assert.deepEqual(out, { offsetX: 0, offsetY: 0, forward: 0, right: 0, autoSprint: false });
});

test('upward push gives positive forward, no strafe', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 70 });
  assert.equal(out.forward, 30 / JOYSTICK_MAX_RADIUS);
  assert.equal(out.right, 0);
  assert.equal(out.offsetX, 0);
  assert.equal(out.offsetY, -30);
  assert.equal(out.autoSprint, false);
});

test('rightward push gives positive right', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 138, clientY: 100 });
  assert.equal(out.right, 1);
  assert.equal(out.forward, 0);
  assert.equal(out.offsetX, JOYSTICK_MAX_RADIUS);
});

test('offset beyond the ring is clamped to the max radius', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 200, clientY: 200 });
  assert.ok(Math.hypot(out.offsetX, out.offsetY) <= JOYSTICK_MAX_RADIUS + 1e-9);
  assert.ok(Math.abs(out.forward) <= 1);
  assert.ok(Math.abs(out.right) <= 1);
});

test('deep forward push engages the auto-sprint detent', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 60 });
  // Beyond the ring the offset clamps to the radius, so forward saturates at 1.
  assert.equal(out.forward, 1);
  assert.equal(out.offsetY, -JOYSTICK_MAX_RADIUS);
  assert.equal(out.forward > JOYSTICK_SPRINT_THRESHOLD, true);
  assert.equal(out.autoSprint, true);
});

test('shallow forward push does not sprint', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 90 });
  assert.equal(out.autoSprint, false);
});

test('diagonal push keeps magnitude under the sprint detent when shallow', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 112, clientY: 92 });
  assert.equal(out.autoSprint, false);
});

test('non-finite coordinates degrade to a neutral stick', () => {
  const out = computeJoystickInput({
    centerX: Number.NaN,
    centerY: 100,
    clientX: 100,
    clientY: 100,
  });
  assert.deepEqual(out, { offsetX: 0, offsetY: 0, forward: 0, right: 0, autoSprint: false });
});

test('custom radius scales the axes consistently', () => {
  const out = computeJoystickInput({
    centerX: 0,
    centerY: 0,
    clientX: 0,
    clientY: -30,
    maxRadius: 30,
  });
  assert.equal(out.forward, 1);
  assert.equal(out.offsetY, -30);
});

test('a threshold above 1 clamps to 1 so the detent cannot fire at saturation', () => {
  const out = computeJoystickInput({
    centerX: 100,
    centerY: 100,
    clientX: 100,
    clientY: 60,
    sprintThreshold: 1.5,
  });
  assert.equal(out.forward, 1);
  assert.equal(out.autoSprint, false);
});

test('a threshold below 0 clamps to 0 so a shallow forward push engages the detent', () => {
  const out = computeJoystickInput({
    centerX: 100,
    centerY: 100,
    clientX: 100,
    clientY: 90,
    sprintThreshold: -0.5,
  });
  assert.ok(out.forward > 0);
  assert.equal(out.autoSprint, true);
});

test('a non-positive or non-finite radius falls back to the default ring size', () => {
  for (const badRadius of [0, -10, Number.NaN]) {
    const out = computeJoystickInput({
      centerX: 100,
      centerY: 100,
      clientX: 100,
      clientY: 70,
      maxRadius: badRadius,
    });
    assert.equal(out.forward, 30 / JOYSTICK_MAX_RADIUS, `radius ${String(badRadius)}`);
    assert.equal(out.offsetY, -30);
    assert.ok(Math.abs(out.forward) <= 1);
  }
});

test('a non-finite threshold falls back to the default detent instead of firing at neutral', () => {
  const out = computeJoystickInput({
    centerX: 100,
    centerY: 100,
    clientX: 100,
    clientY: 90,
    sprintThreshold: Number.NaN,
  });
  assert.ok(out.forward > 0);
  assert.equal(out.autoSprint, false);
});

// --- R17 slice A: joystick dead zone and sprint detent conditions -----------

test('dead zone constant stays inside the valid stick range', () => {
  assert.ok(JOYSTICK_DEAD_ZONE >= 0);
  assert.ok(JOYSTICK_DEAD_ZONE < 1);
  assert.ok(JOYSTICK_DEAD_ZONE < JOYSTICK_SPRINT_THRESHOLD);
});

test('a sub-deadzone offset reads as a neutral stick and cannot sprint', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 98 });
  assert.equal(out.forward, 0);
  assert.equal(out.right, 0);
  assert.equal(out.autoSprint, false);
});

test('an offset just above the dead zone keeps the axes and does not sprint', () => {
  const out = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 96 });
  assert.ok(out.forward > JOYSTICK_DEAD_ZONE);
  assert.ok(out.right === 0);
  assert.equal(out.autoSprint, false);
});

test('sprint requires deep forward and magnitude both above the detent threshold', () => {
  // Deep forward: both conditions hold -> sprint.
  const deep = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 60 });
  assert.equal(deep.forward, 1);
  assert.equal(deep.autoSprint, true);

  // Diagonal shallow: magnitude below the detent even with some forward input.
  const shallow = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 112, clientY: 92 });
  assert.equal(shallow.autoSprint, false);

  // Pure sideways push: forward stays zero, no sprint regardless of magnitude.
  const side = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 138, clientY: 100 });
  assert.equal(side.forward, 0);
  assert.equal(side.autoSprint, false);
});

test('the dead zone suppresses micro-touch drift without clamping large pushes', () => {
  const micro = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 101, clientY: 101 });
  assert.equal(micro.forward, 0);
  assert.equal(micro.right, 0);

  const full = computeJoystickInput({ centerX: 100, centerY: 100, clientX: 100, clientY: 60 });
  assert.equal(full.forward, 1);
  assert.ok(Math.hypot(full.offsetX, full.offsetY) <= JOYSTICK_MAX_RADIUS + 1e-9);
});
