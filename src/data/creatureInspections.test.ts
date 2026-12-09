import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP } from './laboratoryData.ts';
import {
  CREATURE_INSPECTIONS,
  INSPECTION_CREATURE_TOTAL,
  getCreatureInspection,
  type CreatureInspectionSpec,
} from './creatureInspections.ts';
import { PROP_INSPECTIONS, getPropInspection } from './propInspections.ts';

const EXPECTED: Array<[string, CreatureInspectionSpec['zoneId'], CreatureInspectionSpec['kind']]> = [
  ['creature-muwen', 'Z07', 'muwen'],
  ['creature-gongzhan', 'Z11', 'gongzhan'],
  ['creature-qixun', 'Z15', 'qixun'],
  ['creature-luoyu', 'Z18', 'luoyu'],
];

test('four creature inspection specs are registered with frozen ids, zones and kinds', () => {
  assert.equal(CREATURE_INSPECTIONS.length, 4);
  assert.equal(INSPECTION_CREATURE_TOTAL, 4);

  for (const [id, zoneId, kind] of EXPECTED) {
    const spec = getCreatureInspection(id);
    assert.ok(spec, `missing spec for ${id}`);
    assert.equal(spec!.zoneId, zoneId);
    assert.equal(spec!.kind, kind);
    assert.ok(spec!.title.trim().length > 0);
    assert.ok(spec!.excerpt.trim().length > 0);
    assert.ok(spec!.excerptEn.trim().length > 0);
  }
});

test('creature inspection ids are unique', () => {
  const ids = CREATURE_INSPECTIONS.map((spec) => spec.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('getCreatureInspection returns null for unknown / empty ids', () => {
  assert.equal(getCreatureInspection(''), null);
  assert.equal(getCreatureInspection('creature-does-not-exist'), null);
  assert.equal(getCreatureInspection('CREATURE-MUWEN'), null);
});

test('getCreatureInspection rejects non-string raw ids instead of throwing', () => {
  for (const raw of [null, undefined, 42, NaN, {}, ['creature-muwen']]) {
    assert.equal(getCreatureInspection(raw as unknown as string), null, `raw ${JSON.stringify(raw)}`);
  }
});

test('creature and prop inspection id pools are disjoint and do not cross-resolve', () => {
  const creatureIds = new Set(CREATURE_INSPECTIONS.map((spec) => spec.id));
  const propIds = new Set(PROP_INSPECTIONS.map((spec) => spec.id));
  for (const id of creatureIds) assert.equal(propIds.has(id), false, `${id} shared`);
  for (const id of propIds) assert.equal(creatureIds.has(id), false, `${id} shared`);

  // A creature id does not resolve through the prop resolver, and vice versa.
  for (const spec of CREATURE_INSPECTIONS) assert.equal(getPropInspection(spec.id), null);
  for (const spec of PROP_INSPECTIONS) assert.equal(getCreatureInspection(spec.id), null);
});

test('excerpts carry two to three Chinese sentences and an aligned English excerpt', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    const cnSentences = spec.excerpt.split(/[。！？]/).filter((s) => s.trim().length > 0);
    assert.ok(cnSentences.length >= 2 && cnSentences.length <= 3, `${spec.id} cn sentence count`);
    const enSentences = spec.excerptEn.split(/[.!?]/).filter((s) => s.trim().length > 0);
    assert.ok(enSentences.length >= 1, `${spec.id} en excerpt non-empty`);
  }
});

test('every creature zoneId resolves to a zone in the registry', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    assert.ok(spec.zoneId in ZONE_MAP, `${spec.id} zone ${spec.zoneId} not in registry`);
  }
});

test('creature ids carry the fixed creature- prefix and match their kind', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    assert.ok(spec.id.startsWith('creature-'), `${spec.id} missing creature- prefix`);
    // id suffix after the prefix must equal the kind token.
    assert.equal(spec.id.slice('creature-'.length), spec.kind, `${spec.id} kind mismatch`);
  }
});

test('titles and excerpts are non-empty with CJK and Latin text in the right fields', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    assert.ok(spec.title.trim().length > 0, `${spec.id} empty title`);
    assert.ok(spec.excerpt.trim().length > 0, `${spec.id} empty excerpt`);
    assert.ok(spec.excerptEn.trim().length > 0, `${spec.id} empty excerptEn`);
    assert.ok(/[一-鿿]/.test(spec.title), `${spec.id} title lacks CJK`);
    assert.ok(/[一-鿿]/.test(spec.excerpt), `${spec.id} excerpt lacks Chinese`);
    assert.ok(/[A-Za-z]/.test(spec.excerptEn), `${spec.id} excerptEn lacks Latin text`);
    assert.equal(/[一-鿿]/.test(spec.excerptEn), false, `${spec.id} excerptEn contains CJK`);
  }
});

test('creature resolver rejects prop ids and any id outside the creature pool', () => {
  for (const spec of PROP_INSPECTIONS) assert.equal(getCreatureInspection(spec.id), null);
  assert.equal(getCreatureInspection('creature-muwen\n'), null);
  assert.equal(getCreatureInspection(' CREATURE-MUWEN'), null);
});

// vdb 0.23 切片 B: 檢視卡文案完整性審查補強斷言。

const CREATURE_KINDS: readonly CreatureInspectionSpec['kind'][] = [
  'muwen',
  'gongzhan',
  'qixun',
  'luoyu',
];

const PLACEHOLDER =
  /TODO|TBD|xxx|XXX|？？？|\?\?\?|待補|待补|N\/A|（\s*）|\(\s*\)|「\s*」|【\s*】/;

test('creature cards carry no placeholder copy or empty brackets in any bilingual field', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    for (const field of [spec.title, spec.excerpt, spec.excerptEn]) {
      assert.notEqual(field.trim(), '');
      assert.equal(PLACEHOLDER.test(field), false, `${spec.id} placeholder in copy`);
    }
  }
});

test('creature kind belongs to the four-kind union and matches the id suffix', () => {
  for (const spec of CREATURE_INSPECTIONS) {
    assert.ok(CREATURE_KINDS.includes(spec.kind), `${spec.id} unknown kind ${spec.kind}`);
    assert.equal(spec.id.slice('creature-'.length), spec.kind);
  }
});

test('four creature cards stay on the locked placement zones (muwen Z07, gongzhan Z11, qixun Z15, luoyu Z18)', () => {
  const placements = new Map(CREATURE_INSPECTIONS.map((s) => [s.kind, s.zoneId]));
  assert.equal(placements.get('muwen'), 'Z07');
  assert.equal(placements.get('gongzhan'), 'Z11');
  assert.equal(placements.get('qixun'), 'Z15');
  assert.equal(placements.get('luoyu'), 'Z18');
});

test('getCreatureInspection returns null for empty string and unknown id', () => {
  assert.equal(getCreatureInspection(''), null);
  assert.notEqual(getCreatureInspection('creature-muwen'), null);
  assert.equal(getCreatureInspection('creature-nonexistent'), null);
});
