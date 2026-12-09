import test from 'node:test';
import assert from 'node:assert/strict';
import { findTargetOwner, resolveRayHitTarget, type RayNode, type RayHit } from './rayHitTarget.ts';

interface FakeTarget {
  id: string;
  group: RayNode;
}

function node(parent: RayNode | null): RayNode {
  return { parent };
}

test('findTargetOwner matches the target group directly and walks the parent chain', () => {
  const group = node(null);
  const child = node(group);
  const grandchild = node(child);
  const target: FakeTarget = { id: 'creature-muwen', group };

  assert.equal(findTargetOwner(group, [target], (t) => t.group), target);
  assert.equal(findTargetOwner(child, [target], (t) => t.group), target);
  assert.equal(findTargetOwner(grandchild, [target], (t) => t.group), target);
});

test('findTargetOwner returns null when no registered target owns the object', () => {
  const group = node(null);
  const otherGroup = node(null);
  const target: FakeTarget = { id: 'creature-muwen', group };

  assert.equal(findTargetOwner(otherGroup, [target], (t) => t.group), null);
  assert.equal(findTargetOwner<FakeTarget>(group, [], (t) => t.group), null);
});

test('resolveRayHitTarget accepts a hit exactly at the 2.8 m reach boundary', () => {
  const group = node(null);
  const target: FakeTarget = { id: 'creature-gongzhan', group };
  const hits: RayHit[] = [{ object: group, distance: 2.8 }];

  const resolved = resolveRayHitTarget(hits, [target], (t) => t.group, 2.8);
  assert.equal(resolved, target);
});

test('resolveRayHitTarget rejects hits beyond reach, non-finite distance and empty hit lists', () => {
  const group = node(null);
  const target: FakeTarget = { id: 'creature-qixun', group };
  const groupOf = (t: FakeTarget) => t.group;

  assert.equal(resolveRayHitTarget([{ object: group, distance: 2.8001 }], [target], groupOf, 2.8), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: 3.5 }], [target], groupOf, 2.8), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: NaN }], [target], groupOf, 2.8), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: Infinity }], [target], groupOf, 2.8), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: -0.5 }], [target], groupOf, 2.8), null);
  assert.equal(resolveRayHitTarget([], [target], groupOf, 2.8), null);
});

test('resolveRayHitTarget returns null when the picked object has no registered owner', () => {
  const group = node(null);
  const stray = node(null);
  const target: FakeTarget = { id: 'creature-luoyu', group };
  const hits: RayHit[] = [{ object: stray, distance: 1.2 }];

  assert.equal(resolveRayHitTarget(hits, [target], (t) => t.group, 2.8), null);
});

test('resolveRayHitTarget resolves a deep descendant of the target group', () => {
  const group = node(null);
  const child = node(group);
  const grandchild = node(child);
  const target: FakeTarget = { id: 'creature-muwen', group };
  const hits: RayHit[] = [{ object: grandchild, distance: 2.2 }];

  assert.equal(resolveRayHitTarget(hits, [target], (t) => t.group, 2.8), target);
});

// vdb 0.24 切片 A: resolver 守門與跨呼叫留存語意。

test('resolver does not retain the previous owner across calls with a fresh target list', () => {
  const groupA = node(null);
  const groupB = node(null);
  const targetA: FakeTarget = { id: 'target-a', group: groupA };
  const targetB: FakeTarget = { id: 'target-b', group: groupB };

  const first = resolveRayHitTarget([{ object: groupA, distance: 1.0 }], [targetA], (t) => t.group, 2.8);
  assert.equal(first, targetA);

  // Fresh list: an object owned only by A must not resolve through the earlier call's state.
  const second = resolveRayHitTarget([{ object: groupA, distance: 1.0 }], [targetB], (t) => t.group, 2.8);
  assert.equal(second, null);

  const third = resolveRayHitTarget([{ object: groupB, distance: 1.0 }], [targetB], (t) => t.group, 2.8);
  assert.equal(third, targetB);
});

test('duplicate target entries resolve to the first matching owner without throwing', () => {
  const group = node(null);
  const child = node(group);
  const target: FakeTarget = { id: 'dup-target', group };
  const duplicated = [target, target, target];

  assert.equal(findTargetOwner(child, duplicated, (t) => t.group), target);
  const resolved = resolveRayHitTarget([{ object: child, distance: 1.4 }], duplicated, (t) => t.group, 2.8);
  assert.equal(resolved, target);
});

test('empty and non-finite hit inputs stay null without mutating the target list', () => {
  const group = node(null);
  const target: FakeTarget = { id: 'guard-target', group };
  const targets = [target];

  assert.equal(resolveRayHitTarget([], targets, (t) => t.group), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: NaN }], targets, (t) => t.group), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: Infinity }], targets, (t) => t.group), null);
  assert.equal(resolveRayHitTarget([{ object: group, distance: -1 }], targets, (t) => t.group), null);
  assert.equal(targets.length, 1, 'resolver must not mutate the registered target list');
});

// --- R17 slice A: ray hit reach gate defensive fallbacks ---------------------

test('a non-finite or non-positive maxDistance degrades to the 2.8 m default', () => {
  const group = node(null);
  const target: FakeTarget = { id: 'creature-fallback', group };
  const groupOf = (t: FakeTarget) => t.group;

  // At 2.0 m the hit is inside the 2.8 m default even when the caller passes a corrupt limit.
  for (const badMax of [NaN, Infinity, -Infinity, 0, -1]) {
    assert.equal(
      resolveRayHitTarget([{ object: group, distance: 2.0 }], [target], groupOf, badMax),
      target,
      `maxDistance ${badMax}`,
    );
  }
  // Beyond the default 2.8 m is still rejected with a corrupt limit.
  assert.equal(
    resolveRayHitTarget([{ object: group, distance: 3.5 }], [target], groupOf, NaN),
    null,
  );
});

test('negative and non-finite distances are rejected at the reach gate', () => {
  const group = node(null);
  const target: FakeTarget = { id: 'creature-neg', group };
  const groupOf = (t: FakeTarget) => t.group;
  for (const badDistance of [NaN, Infinity, -Infinity, -0.5]) {
    assert.equal(
      resolveRayHitTarget([{ object: group, distance: badDistance }], [target], groupOf, 2.8),
      null,
      `distance ${badDistance}`,
    );
  }
});
