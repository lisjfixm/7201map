import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONE_MAP, type ZoneId } from '../data/laboratoryData';
import { SLOT_ZONE_IDS } from './zoneRegistry.ts';

/**
 * Registry-coverage consistency check only: no zone mesh is constructed here.
 * The slot record must cover every ZoneId except the three direct-call builders
 * (Z00 blueprint, Z03/Z04 scale-preset), with no duplicate or unknown entries.
 */
const DIRECT_CALL_IDS: ReadonlySet<string> = new Set(['Z00', 'Z03', 'Z04']);

const ALL_ZONE_IDS = Object.keys(ZONE_MAP) as ZoneId[];

test('every registry slot id is a known zone defined in ZONE_MAP', () => {
  const known = new Set(ALL_ZONE_IDS);
  for (const slotId of SLOT_ZONE_IDS) {
    assert.ok(known.has(slotId), `slot id ${slotId} is not a known ZoneId`);
  }
});

test('the slot record covers exactly the non-direct-call zones with no duplicates', () => {
  const expected = ALL_ZONE_IDS.filter((id) => !DIRECT_CALL_IDS.has(id));
  const slotSet = new Set<string>(SLOT_ZONE_IDS);

  assert.equal(SLOT_ZONE_IDS.length, slotSet.size, 'slot record must not contain duplicate ids');
  assert.equal(slotSet.size, expected.length, 'slot record size must match expected coverage');

  for (const id of expected) {
    assert.ok(slotSet.has(id), `missing builder slot for ${id}`);
  }
  for (const slotId of slotSet) {
    assert.ok(!DIRECT_CALL_IDS.has(slotId), `direct-call zone ${slotId} must not be in the slot record`);
  }
});

test('the three direct-call builders are excluded from the generic slot record', () => {
  const slotSet = new Set<string>(SLOT_ZONE_IDS);
  for (const id of DIRECT_CALL_IDS) {
    assert.ok(!slotSet.has(id), `${id} is routed by name and must not appear in BUILDERS`);
  }
});
