import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP } from './laboratoryData.ts';
import {
  CREATURE_INSPECTIONS,
  getCreatureInspection,
} from './creatureInspections.ts';
import {
  PROP_INSPECTIONS,
  INSPECTION_PROP_TOTAL,
  getPropInspection,
  type PropInspectionSpec,
} from './propInspections.ts';

// The data layer must stay generic about the zone registry: validation here
// mirrors the save-schema rule in puzzleEngine (zoneId resolves to a known
// zone). Creature and prop pools are kept as two separate resolvers.

const PROP_EXPECTED: Array<[string, PropInspectionSpec['zoneId']]> = [
  ['prop-watch-z01', 'Z01'],
  ['prop-notebook-z01', 'Z01'],
  ['prop-keys-z30', 'Z30'],
  ['prop-flashlight-z30', 'Z30'],
  ['prop-pen-z23', 'Z23'],
  ['prop-lighter-z23', 'Z23'],
];

test('six inspection specs are registered with the frozen ids and zones', () => {
  assert.equal(PROP_INSPECTIONS.length, 6);
  assert.equal(INSPECTION_PROP_TOTAL, 6);

  for (const [id, zoneId] of PROP_EXPECTED) {
    const spec = getPropInspection(id);
    assert.ok(spec, `missing spec for ${id}`);
    assert.equal(spec!.zoneId, zoneId);
    assert.ok(spec!.title.trim().length > 0);
    assert.ok(spec!.excerpt.trim().length > 0);
    assert.ok(spec!.excerptEn.trim().length > 0);
  }
});

test('inspection ids are unique', () => {
  const ids = PROP_INSPECTIONS.map((spec) => spec.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('getPropInspection returns null for unknown / empty ids', () => {
  assert.equal(getPropInspection(''), null);
  assert.equal(getPropInspection('prop-does-not-exist'), null);
  assert.equal(getPropInspection('WATCH-Z01'), null);
});

test('getPropInspection rejects non-string raw ids instead of throwing', () => {
  for (const raw of [null, undefined, 42, NaN, {}, ['prop-watch-z01']]) {
    assert.equal(getPropInspection(raw as unknown as string), null, `raw ${JSON.stringify(raw)}`);
  }
});

test('excerpts carry two to four Chinese sentences and an aligned English excerpt', () => {
  for (const spec of PROP_INSPECTIONS) {
    const cnSentences = spec.excerpt.split(/[。！？]/).filter((s) => s.trim().length > 0);
    assert.ok(cnSentences.length >= 2 && cnSentences.length <= 4, `${spec.id} cn sentence count`);
    // English carries roughly the same clause load (split on . ! ?)
    const enSentences = spec.excerptEn.split(/[.!?]/).filter((s) => s.trim().length > 0);
    assert.ok(enSentences.length >= 1, `${spec.id} en excerpt non-empty`);
  }
});

test('every prop zoneId resolves to a zone in the registry', () => {
  for (const spec of PROP_INSPECTIONS) {
    assert.ok(spec.zoneId in ZONE_MAP, `${spec.id} zone ${spec.zoneId} not in registry`);
  }
});

test('prop ids carry the fixed prop- prefix and stay disjoint from the creature pool', () => {
  const creatureIds = new Set(CREATURE_INSPECTIONS.map((spec) => spec.id));
  for (const spec of PROP_INSPECTIONS) {
    assert.ok(spec.id.startsWith('prop-'), `${spec.id} missing prop- prefix`);
    assert.equal(creatureIds.has(spec.id), false, `${spec.id} shared with creature pool`);
  }
});

test('prop resolver never resolves a creature id, and vice versa', () => {
  for (const spec of CREATURE_INSPECTIONS) assert.equal(getPropInspection(spec.id), null);
  for (const spec of PROP_INSPECTIONS) assert.equal(getCreatureInspection(spec.id), null);
});

test('titles and excerpts are non-empty on every prop spec', () => {
  for (const spec of PROP_INSPECTIONS) {
    assert.ok(spec.title.trim().length > 0, `${spec.id} empty title`);
    assert.ok(spec.excerpt.trim().length > 0, `${spec.id} empty excerpt`);
    assert.ok(spec.excerptEn.trim().length > 0, `${spec.id} empty excerptEn`);
    // Chinese excerpt must contain CJK glyphs; English excerpt must use Latin script.
    assert.ok(/[一-鿿]/.test(spec.title), `${spec.id} title lacks CJK`);
    assert.ok(/[一-鿿]/.test(spec.excerpt), `${spec.id} excerpt lacks Chinese`);
    assert.ok(/[A-Za-z]/.test(spec.excerptEn), `${spec.id} excerptEn lacks Latin text`);
    assert.equal(/[一-鿿]/.test(spec.excerptEn), false, `${spec.id} excerptEn contains CJK`);
  }
});

// vdb 0.23 切片 B: 檢視卡文案完整性審查補強斷言。

const PLACEHOLDER =
  /TODO|TBD|xxx|XXX|？？？|\?\?\?|待補|待补|N\/A|（\s*）|\(\s*\)|「\s*」|【\s*】/;

test('prop cards carry no placeholder copy or empty brackets in any bilingual field', () => {
  for (const spec of PROP_INSPECTIONS) {
    for (const field of [spec.title, spec.excerpt, spec.excerptEn]) {
      assert.notEqual(field.trim(), '');
      assert.equal(PLACEHOLDER.test(field), false, `${spec.id} placeholder in copy`);
    }
  }
});

test('prop resolver returns null for empty string and unknown id', () => {
  assert.equal(getPropInspection(''), null);
  assert.notEqual(getPropInspection('prop-watch-z01'), null);
  assert.equal(getPropInspection('prop-nonexistent'), null);
});
