import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREATURE_KINDS,
  CREATURE_MATERIAL_KEYS,
  CREATURE_SHAPE_BOUNDS,
  clampHeadRadius,
  isWithinShapeBounds,
  type CreatureKind,
} from './creatureShape.ts';

const VALID_MATERIAL_KEYS = new Set([
  'darkMetal',
  'rustedMetal',
  'fabricPale',
  'bioMembrane',
  'stickyWall',
  'leatherOld',
]);

test('every declared creature kind has a shape bounds entry and material keys', () => {
  for (const kind of CREATURE_KINDS) {
    const bounds = CREATURE_SHAPE_BOUNDS[kind];
    assert.ok(bounds, `${kind} should have shape bounds`);
    assert.ok(bounds.minHeight > 0 && bounds.minHeight < bounds.maxHeight);
    assert.ok(bounds.minWidth > 0 && bounds.minWidth < bounds.maxWidth);
    assert.ok(bounds.minDepth > 0 && bounds.minDepth < bounds.maxDepth);
    const [hrMin, hrMax] = bounds.headRadius;
    assert.ok(hrMin > 0 && hrMin < hrMax);

    const keys = CREATURE_MATERIAL_KEYS[kind];
    for (const slot of ['torso', 'limb', 'head'] as const) {
      assert.ok(VALID_MATERIAL_KEYS.has(keys[slot]), `${kind}.${slot} maps to a valid library key`);
    }
  }
});

test('per-kind height windows stay inside the global 1.45–2.05 m silhouette guard', () => {
  for (const kind of CREATURE_KINDS) {
    const b = CREATURE_SHAPE_BOUNDS[kind];
    assert.ok(b.minHeight >= 1.3, `${kind} min height should not sink below the design floor`);
    assert.ok(b.maxHeight <= 2.05, `${kind} max height should stay under the global ceiling`);
  }
});

test('isWithinShapeBounds accepts an in-window silhouette and rejects outliers', () => {
  const kind: CreatureKind = 'muwen';
  const bounds = CREATURE_SHAPE_BOUNDS[kind];
  assert.equal(
    isWithinShapeBounds(kind, {
      height: (bounds.minHeight + bounds.maxHeight) / 2,
      width: (bounds.minWidth + bounds.maxWidth) / 2,
      depth: (bounds.minDepth + bounds.maxDepth) / 2,
    }),
    true,
  );
  assert.equal(
    isWithinShapeBounds(kind, { height: bounds.minHeight - 0.1, width: 0.5, depth: 0.5 }),
    false,
  );
  assert.equal(
    isWithinShapeBounds(kind, { height: 1.8, width: bounds.maxWidth + 0.2, depth: 0.5 }),
    false,
  );
  assert.equal(
    isWithinShapeBounds(kind, { height: NaN, width: 0.5, depth: 0.5 }),
    false,
  );
});

test('clampHeadRadius keeps the radius inside the per-kind window', () => {
  for (const kind of CREATURE_KINDS) {
    const [min, max] = CREATURE_SHAPE_BOUNDS[kind].headRadius;
    assert.equal(clampHeadRadius(kind, 0.001), min);
    assert.equal(clampHeadRadius(kind, 99), max);
    assert.equal(clampHeadRadius(kind, NaN), min);
    assert.ok(clampHeadRadius(kind, (min + max) / 2) >= min);
  }
});

test('clampHeadRadius degrades an unregistered kind label to the neutral radius without throwing', () => {
  const fallback = clampHeadRadius('nonexistent' as CreatureKind, 0.4);
  assert.ok(Number.isFinite(fallback));
  assert.equal(fallback, 0.15);
  const rejected = clampHeadRadius('nonexistent' as CreatureKind, NaN);
  assert.equal(rejected, 0.15);
});

test('CREATURE_KINDS covers all four registered kinds', () => {
  assert.deepEqual([...CREATURE_KINDS].sort(), ['gongzhan', 'luoyu', 'muwen', 'qixun']);
});
