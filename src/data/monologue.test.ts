import assert from 'node:assert/strict';
import test from 'node:test';
import { MONOLOGUES, findMonologue } from './monologue.ts';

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
