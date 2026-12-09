import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR_META, ZONES, type ZoneId, type ZoneSpec } from '../data/laboratoryData';
import {
  FLOOR_ORDER,
  groupZonesByFloor,
  resolveRouteNeighbors,
} from './dockNavigation.ts';

test('directory keeps the canonical floor order with one group per floor', () => {
  const groups = groupZonesByFloor(ZONES);
  assert.equal(groups.length, FLOOR_ORDER.length);
  assert.deepEqual(groups.map((g) => g.floor), FLOOR_ORDER);
});

test('floor order and the floor metadata registry share the exact same key set', () => {
  assert.deepEqual([...FLOOR_ORDER].sort(), Object.keys(FLOOR_META).sort());
  for (const floor of FLOOR_ORDER) {
    const meta = FLOOR_META[floor];
    assert.ok(meta.label.trim().length > 0, `${floor} empty floor label`);
    assert.ok(meta.mainColor.trim().length > 0, `${floor} empty main color`);
    assert.ok(meta.accent.trim().length > 0, `${floor} empty accent color`);
    assert.ok(meta.mood.trim().length > 0, `${floor} empty mood note`);
  }
});

test('every zone appears exactly once in its matching floor group', () => {
  const groups = groupZonesByFloor(ZONES);
  const seen = new Set<string>();
  for (const group of groups) {
    for (const zone of group.items) {
      assert.equal(zone.floor, group.floor);
      assert.equal(seen.has(zone.id), false);
      seen.add(zone.id);
    }
  }
  assert.equal(seen.size, ZONES.length);
});

test('an empty zone list still yields every floor group, empty', () => {
  const groups = groupZonesByFloor([]);
  assert.equal(groups.length, FLOOR_ORDER.length);
  assert.ok(groups.every((g) => g.items.length === 0));
});

test('nullish or non-array zone inputs degrade to empty floor groups', () => {
  for (const bad of [null, undefined]) {
    const groups = groupZonesByFloor(bad as unknown as ZoneSpec[]);
    assert.equal(groups.length, FLOOR_ORDER.length);
    assert.ok(groups.every((g) => g.items.length === 0));
  }
  const malformed = groupZonesByFloor('not-an-array' as unknown as ZoneSpec[]);
  assert.equal(malformed.length, FLOOR_ORDER.length);
  assert.ok(malformed.every((g) => g.items.length === 0));
});

test('route neighbors wrap around the main route', () => {
  assert.deepEqual(resolveRouteNeighbors('Z00'), { prevId: 'Z29', nextId: 'Z01' });
  assert.deepEqual(resolveRouteNeighbors('Z29'), { prevId: 'Z21', nextId: 'Z00' });
  assert.deepEqual(resolveRouteNeighbors('Z01'), { prevId: 'Z00', nextId: 'Z02' });
});

test('an unknown zone id anchors at the first route entry', () => {
  const neighbors = resolveRouteNeighbors('Z99' as ZoneId);
  assert.equal(neighbors.prevId, 'Z29');
  assert.equal(neighbors.nextId, 'Z01');
});
