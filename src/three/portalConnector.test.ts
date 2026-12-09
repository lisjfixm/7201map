import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveHingeAngles, resolveSlideTravel } from './portalConnector.ts';

/** Open-angle guard: a leaf must never rotate through its own frame or the opposite wall. */
const RAD_GUARD = Math.PI - 1e-3;

test('resolveHingeAngles keeps leaves inward and open angles within ±(π − ε)', () => {
  const hinge = resolveHingeAngles('hinge', -0.2);
  assert.ok(hinge.closedAngle <= 0, 'hinge rests inward');
  assert.ok(Math.abs(hinge.openAngle) < RAD_GUARD, 'hinge open angle stays inside ±π');
  assert.equal(hinge.openAngle, -1.92);
  assert.equal(hinge.secondaryOpenAngle, 0);

  const doubleLeaf = resolveHingeAngles('doubleHinge', 0);
  assert.ok(doubleLeaf.closedAngle <= 0, 'double leaf rests inward');
  assert.ok(Math.abs(doubleLeaf.openAngle) < RAD_GUARD);
  assert.ok(Math.abs(doubleLeaf.secondaryOpenAngle) < RAD_GUARD);
  assert.equal(doubleLeaf.openAngle, -1.84);
  assert.equal(doubleLeaf.secondaryOpenAngle, 1.84);

  const slide = resolveHingeAngles('slide', 0.5);
  assert.deepEqual(slide, {
    closedAngle: 0,
    openAngle: 0,
    secondaryClosedAngle: 0,
    secondaryOpenAngle: 0,
  });
});

test('resolveHingeAngles clamps non-finite / outward ajar angles inward', () => {
  const nonFinite = resolveHingeAngles('hinge', NaN);
  assert.equal(nonFinite.closedAngle, 0);

  const outward = resolveHingeAngles('hinge', 0.4);
  assert.ok(outward.closedAngle <= 0, 'positive ajar must be mirrored inward');
});

test('resolveSlideTravel picks the roomier side and keeps travel within the width ratio bounds', () => {
  const doorW = 0.95;
  const minTravel = 0.72 * doorW;
  const maxTravel = 0.92 * doorW;

  const right = resolveSlideTravel({ doorWidth: doorW, roomRight: 2.0, roomLeft: 1.0 });
  assert.equal(right.dir, 1);
  assert.ok(right.travel >= minTravel - 1e-6 && right.travel <= maxTravel + 1e-6);

  const left = resolveSlideTravel({ doorWidth: doorW, roomRight: 1.0, roomLeft: 2.0 });
  assert.equal(left.dir, -1);
  assert.ok(left.travel >= minTravel - 1e-6 && left.travel <= maxTravel + 1e-6);
});

test('resolveSlideTravel never parks the leaf past the corner in tight rooms', () => {
  const doorW = 0.95;
  const tight = resolveSlideTravel({ doorWidth: doorW, roomRight: 0.59, roomLeft: 0.59 });
  const available = Math.max(0, 0.59 - doorW * 0.5 - 0.08);
  assert.ok(tight.travel <= available + 1e-9, 'travel does not exceed corner clearance');
  assert.ok(tight.travel >= 0, 'travel never goes negative');

  // No clearance at all → travel floored at zero instead of sliding into the wall
  const none = resolveSlideTravel({ doorWidth: doorW, roomRight: 0.3, roomLeft: 0.3 });
  assert.equal(none.travel, 0);
});

test('resolveSlideTravel rejects non-finite width and clearance without producing NaN travel', () => {
  const bad = resolveSlideTravel({ doorWidth: NaN, roomRight: Infinity, roomLeft: -Infinity });
  assert.ok(Number.isFinite(bad.travel) && bad.travel >= 0);
  const zero = resolveSlideTravel({ doorWidth: -4, roomRight: NaN, roomLeft: NaN });
  assert.ok(Number.isFinite(zero.travel) && zero.travel === 0);
});
