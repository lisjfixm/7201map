import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP } from './laboratoryData.ts';
import { MONOLOGUES, findMonologue, shouldPlayMonologue, recordedMonologueIds, type MonologueTrigger } from './monologue.ts';

const CJK = /[一-鿿]/;
const LATIN = /[A-Za-z]/;
const KNOWN_TRIGGERS: readonly MonologueTrigger[] = [
  'wake',
  'enter_zone',
  'pickup_clue',
  'cassette_ended',
  'chase',
  'hide',
  'loop_wake',
  'puzzle_fail',
  'puzzle_solved',
];

test('monologue pack keeps all 20 bilingual lines with no duplicate trigger+zone', () => {
  assert.equal(MONOLOGUES.length, 20);
  const keys = new Set<string>();
  for (const line of MONOLOGUES) {
    assert.ok(line.cn.trim().length > 0, `${line.id} missing Chinese text`);
    assert.ok(line.en.trim().length > 0, `${line.id} missing English text`);
    const key = `${line.trigger}|${line.zone}`;
    assert.equal(keys.has(key), false, `duplicate monologue slot ${key}`);
    keys.add(key);
  }
});

test('findMonologue resolves by trigger and zone, including any-zone reactions', () => {
  const wake = findMonologue('wake', 'Z01');
  assert.equal(wake?.id, 'mono_01_wake_z01');

  const clue = findMonologue('pickup_clue', 'Z30');
  assert.equal(clue?.id, 'mono_07_clue');

  const missing = findMonologue('enter_zone', 'Z07');
  assert.equal(missing, null);
});

test('one-shot lines are a subset of the pack and repeatable reactions stay repeatable', () => {
  const repeatable = MONOLOGUES.filter((l) => !l.once).map((l) => l.trigger);
  assert.deepEqual(repeatable.sort(), ['chase', 'hide', 'pickup_clue', 'puzzle_fail', 'puzzle_solved'].sort());
  assert.ok(MONOLOGUES.every((l) => l.durationSec > 0));
});

test('each line carries CJK copy and a Latin English variant with no script cross-over', () => {
  for (const line of MONOLOGUES) {
    assert.ok(CJK.test(line.cn), `${line.id} Chinese copy lacks CJK glyphs`);
    assert.ok(LATIN.test(line.en), `${line.id} English copy lacks Latin letters`);
    assert.equal(CJK.test(line.en), false, `${line.id} English variant contains CJK`);
  }
});

test('every zone-bound line resolves to a registered zone and triggers belong to the union', () => {
  for (const line of MONOLOGUES) {
    assert.ok(KNOWN_TRIGGERS.includes(line.trigger), `${line.id} unknown trigger ${line.trigger}`);
    if (line.zone !== 'any') {
      assert.ok(ZONE_MAP[line.zone], `${line.id} dangling zone ${line.zone}`);
    }
    assert.ok(Number.isFinite(line.durationSec) && line.durationSec > 0, `${line.id} bad duration`);
  }
});

test('line ids are unique', () => {
  const ids = MONOLOGUES.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
});

// vdb 0.23 切片 B: 內白/台詞派發審查補強斷言。

const PLACEHOLDER =
  /TODO|TBD|xxx|XXX|？？？|\?\?\?|待補|待补|N\/A|（\s*）|\(\s*\)|「\s*」|【\s*】/;

test('no bilingual line carries placeholder copy or empty brackets', () => {
  for (const line of MONOLOGUES) {
    assert.equal(PLACEHOLDER.test(line.cn), false, `${line.id} cn has placeholder`);
    assert.equal(PLACEHOLDER.test(line.en), false, `${line.id} en has placeholder`);
    assert.notEqual(line.cn.trim(), '');
    assert.notEqual(line.en.trim(), '');
  }
});

test('once flag is a real boolean and durationSec is a finite positive number', () => {
  for (const line of MONOLOGUES) {
    assert.equal(typeof line.once, 'boolean', `${line.id} once must be boolean`);
    assert.ok(Number.isFinite(line.durationSec) && line.durationSec > 0, `${line.id} bad duration`);
  }
});

test('all nine dispatch triggers are covered by at least one data line', () => {
  for (const trigger of KNOWN_TRIGGERS) {
    const covered = MONOLOGUES.some((line) => line.trigger === trigger);
    assert.ok(covered, `trigger ${trigger} has no monologue line`);
  }
});

test('findMonologue returns null for unknown trigger and unknown zone', () => {
  // Unknown trigger: cast to satisfy the type guard; resolver must reject it.
  assert.equal(findMonologue('not_a_trigger' as MonologueTrigger, 'Z01'), null);
  assert.equal(findMonologue('wake', 'Z99' as Parameters<typeof findMonologue>[1]), null);
  // A zone-specific-only trigger must not fall back to an any-zone line.
  assert.equal(findMonologue('enter_zone', 'Z03'), null);
});

test('same-zone line resolves ahead of any-zone fallback, and any-zone lines fall back across zones', () => {
  // Specific-zone line for wake.
  assert.equal(findMonologue('wake', 'Z01')?.id, 'mono_01_wake_z01');
  // Any-zone reaction line answers an unrelated zone.
  assert.equal(findMonologue('pickup_clue', 'Z30')?.id, 'mono_07_clue');
  assert.equal(findMonologue('puzzle_solved', 'Z07')?.id, 'mono_15_puzzle_solved');
  assert.equal(findMonologue('puzzle_fail', 'Z07')?.id, 'mono_14_puzzle_fail');
  assert.equal(findMonologue('chase', 'Z19')?.id, 'mono_09_chase');
  assert.equal(findMonologue('hide', 'Z19')?.id, 'mono_10_hide');
});

test('repeatable lines resolve idempotently; only once-flagged lines belong to the heard list', () => {
  const repeatable = MONOLOGUES.filter((l) => !l.once);
  for (const line of repeatable) {
    const first = findMonologue(line.trigger, line.zone);
    const second = findMonologue(line.trigger, line.zone);
    assert.equal(first?.id, line.id);
    assert.equal(second?.id, line.id);
  }
  // The heard-list contract (App-side) only ever records once lines; the data
  // layer marks the repeatable reactions explicitly so they stay replayable.
  assert.deepEqual(
    repeatable.map((l) => l.id).sort(),
    ['mono_07_clue', 'mono_09_chase', 'mono_10_hide', 'mono_14_puzzle_fail', 'mono_15_puzzle_solved'].sort(),
  );
});

test('dispatch call-site zone parameters match the data lines (wake/loop_wake Z01, cassette Z30)', () => {
  // Mirrors the App.tsx triggerMonologue call sites; resolver must map each
  // dispatch pair to the expected data line.
  assert.equal(findMonologue('loop_wake', 'Z01')?.id, 'mono_11_loop2_wake');
  assert.equal(findMonologue('cassette_ended', 'Z30')?.id, 'mono_08_after_tape');
  // enter_zone dispatch passes the live zone; registered entry lines must all
  // sit in a known zone.
  for (const line of MONOLOGUES.filter((l) => l.trigger === 'enter_zone')) {
    assert.ok(line.zone !== 'any' && ZONE_MAP[line.zone], `${line.id} dangling entry zone`);
  }
});

test('trigger+zone slot keys are unique with no edge duplicates', () => {
  const keys = MONOLOGUES.map((line) => `${line.trigger}|${line.zone}`);
  assert.equal(new Set(keys).size, keys.length);
});

// vdb 0.24 切片 A: once 守門純函式一致性。

test('shouldPlayMonologue replays once lines only when unheard, repeatable lines always play', () => {
  const onceLine = MONOLOGUES.find((l) => l.once && l.id === 'mono_01_wake_z01')!;
  const repeatableLine = MONOLOGUES.find((l) => !l.once && l.id === 'mono_07_clue')!;

  // Once line: unheard plays, heard suppresses replay.
  assert.equal(shouldPlayMonologue(onceLine, []), true);
  assert.equal(shouldPlayMonologue(onceLine, [onceLine.id]), false);
  assert.equal(shouldPlayMonologue(onceLine, ['other-mono']), true);

  // Repeatable line: always plays, even if its id was somehow carried in the heard list.
  assert.equal(shouldPlayMonologue(repeatableLine, []), true);
  assert.equal(shouldPlayMonologue(repeatableLine, [repeatableLine.id]), true);
  assert.equal(shouldPlayMonologue(repeatableLine, [onceLine.id, repeatableLine.id]), true);
});

test('shouldPlayMonologue is pure: repeated calls with the same heard list give the same verdict', () => {
  const onceLine = MONOLOGUES.find((l) => l.once)!;
  const heard = [onceLine.id];
  for (let i = 0; i < 3; i++) {
    assert.equal(shouldPlayMonologue(onceLine, heard), false);
  }
  assert.deepEqual(heard, [onceLine.id], 'heard list must not be mutated by the gate');
});

test('recordedMonologueIds lists once ids only and never records repeatable reactions', () => {
  const recorded = recordedMonologueIds(MONOLOGUES);
  const repeatableIds = MONOLOGUES.filter((l) => !l.once).map((l) => l.id);
  for (const id of repeatableIds) {
    assert.equal(recorded.includes(id), false, `${id} is repeatable and must not enter the heard list`);
  }
  // No duplicate ids in the recorded set.
  assert.equal(new Set(recorded).size, recorded.length);
  // Every once line appears exactly once.
  for (const line of MONOLOGUES.filter((l) => l.once)) {
    assert.equal(recorded.includes(line.id), true, `${line.id} once line must be recordable`);
  }
});

test('heard-list gates degrade safely on nullish lines or non-array heard sources', () => {
  const onceLine = MONOLOGUES.find((l) => l.once)!;
  for (const bad of [null, undefined, 'line', 42, {}]) {
    assert.equal(shouldPlayMonologue(bad as never, [onceLine.id]), false, `line ${JSON.stringify(bad)}`);
  }
  // A non-array heard list is treated as empty: an unheard once line still plays.
  for (const bad of [null, undefined, 'heard', 42, {}, { id: onceLine.id }]) {
    assert.equal(shouldPlayMonologue(onceLine, bad as never), true, `heard ${JSON.stringify(bad)}`);
  }
  assert.deepEqual(recordedMonologueIds(null as never), []);
  assert.deepEqual(recordedMonologueIds(undefined as never), []);
  assert.deepEqual(recordedMonologueIds('mono' as never), []);
});

test('heard-list contract: repeatable dispatch pairs still resolve after being "heard", once lines do not replay', () => {
  const repeatable = MONOLOGUES.filter((l) => !l.once);
  const heard = recordedMonologueIds(MONOLOGUES);
  for (const line of repeatable) {
    const resolved = findMonologue(line.trigger, line.zone);
    assert.equal(resolved?.id, line.id);
    assert.equal(shouldPlayMonologue(line, heard), true);
  }
  for (const line of MONOLOGUES.filter((l) => l.once)) {
    assert.equal(shouldPlayMonologue(line, [line.id]), false);
  }
});
