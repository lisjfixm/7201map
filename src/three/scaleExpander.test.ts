import test from 'node:test';
import assert from 'node:assert/strict';
import { PlacementTracker } from './scaleExpander';

const BOUNDS = { xMin: -5, xMax: 5, zMin: -4, zMax: 4 };

test('PlacementTracker rejects non-finite or inverted placement rectangles', () => {
  const tracker = new PlacementTracker();
  const nonFiniteCases: Array<[number, number, number, number]> = [
    [NaN, 0, 1, 1],
    [0, NaN, 1, 1],
    [0, 0, NaN, 1],
    [0, 0, 1, NaN],
    [Infinity, 0, 1, 1],
    [-Infinity, 0, 1, 1],
    [0, 0, Infinity, 1],
    [0, 0, 1, -Infinity],
    [0, 0, -0.5, 1],
    [0, 0, 1, -0.25],
  ];
  for (const [cx, cz, hw, hd] of nonFiniteCases) {
    assert.equal(tracker.canPlace(cx, cz, hw, hd, BOUNDS), false, `canPlace(${cx}, ${cz}, ${hw}, ${hd})`);
    assert.equal(tracker.tryPlace(cx, cz, hw, hd, BOUNDS), false, `tryPlace(${cx}, ${cz}, ${hw}, ${hd})`);
  }
  // A rejected attempt must not reserve anything: a disjoint valid box still fits afterwards.
  assert.equal(tracker.tryPlace(-3, -3, 0.5, 0.5, BOUNDS), true);
});

test('PlacementTracker accepts disjoint AABB and rejects an overlapping one', () => {
  const tracker = new PlacementTracker();
  assert.equal(tracker.tryPlace(0, 0, 1, 1), true);

  // Clear gap on X: disjoint.
  assert.equal(tracker.canPlace(3, 0, 1, 1), true);
  // Overlap on both axes: rejected.
  assert.equal(tracker.canPlace(0.8, 0.2, 1, 1), false);
  // Touching only at an edge is not an overlap under the strict AABB test.
  assert.equal(tracker.canPlace(2, 0, 1, 1), true);
});

test('PlacementTracker enforces bounds: inside fits, each side outside fails', () => {
  const tracker = new PlacementTracker();
  assert.equal(tracker.canPlace(0, 0, 1, 1, BOUNDS), true);

  const outside: Array<[number, number, number, number]> = [
    [-4.6, 0, 0.5, 0.5], // beyond west wall
    [4.6, 0, 0.5, 0.5], // beyond east wall
    [0, -3.6, 0.5, 0.5], // beyond north wall
    [0, 3.6, 0.5, 0.5], // beyond south wall
  ];
  for (const [cx, cz, hw, hd] of outside) {
    assert.equal(tracker.canPlace(cx, cz, hw, hd, BOUNDS), false, `outside (${cx}, ${cz})`);
  }
});

test('tryPlace reserves only on success; a failed attempt leaves the slot free', () => {
  const tracker = new PlacementTracker();
  assert.equal(tracker.tryPlace(1, 1, 1, 1), true);
  // Fails: overlaps the reserved box.
  assert.equal(tracker.tryPlace(1.2, 1.2, 1, 1), false);
  // The rejected box did not reserve, so another disjoint placement in that region is still free.
  assert.equal(tracker.canPlace(3, 1, 1, 1), true);
});

test('PlacementTracker rejects non-finite bounds', () => {
  const tracker = new PlacementTracker();
  const badBounds = { xMin: NaN, xMax: 5, zMin: -4, zMax: 4 };
  assert.equal(tracker.canPlace(0, 0, 1, 1, badBounds), false);
  const invertedBounds = { xMin: 5, xMax: -5, zMin: -4, zMax: 4 };
  assert.equal(tracker.canPlace(0, 0, 1, 1, invertedBounds), false);
});

test('reserve drops non-finite or inverted rectangles instead of corrupting the overlap list', () => {
  const tracker = new PlacementTracker();
  const corrupt: Array<[number, number, number, number]> = [
    [NaN, 0, 1, 1],
    [0, NaN, 1, 1],
    [0, 0, NaN, 1],
    [0, 0, 1, -0.5],
    [Infinity, 0, 1, 1],
  ];
  for (const [cx, cz, hw, hd] of corrupt) tracker.reserve(cx, cz, hw, hd);
  // The corrupt reserves must not block a fresh valid placement anywhere in bounds.
  assert.equal(tracker.canPlace(0, 0, 1, 1, BOUNDS), true);
  tracker.reserve(0, 0, 1, 1);
  // A valid reserved box still overlaps correctly afterwards.
  assert.equal(tracker.canPlace(0.8, 0.2, 1, 1, BOUNDS), false);
});

test('PlacementTracker accepts a zero half-size point box inside bounds', () => {
  const tracker = new PlacementTracker();
  assert.equal(tracker.tryPlace(0, 0, 0, 0, BOUNDS), true);
  assert.equal(tracker.canPlace(3, 3, 0, 0, BOUNDS), true);
});
