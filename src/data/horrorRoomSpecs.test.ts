import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HORROR_ROOM_SPECS,
  HORROR_ROOM_CODES,
  PENDING_HORROR_ROOM_CODES,
} from './horrorRoomSpecs.ts';

test('six horror rooms keep source order and exact dimensions / light / FOV', () => {
  assert.deepEqual([...HORROR_ROOM_CODES], ['Z30', 'Z32', 'Z35', 'Z38', 'Z40', 'Z43']);

  const expected = {
    Z30: { width: 3.5, depth: 3.0, height: 2.7, primaryKelvin: 4200, heroVerticalFov: 44 },
    Z32: { width: 6.0, depth: 3.5, height: 2.7, primaryKelvin: 4000, heroVerticalFov: 44 },
    Z35: { width: 5.0, depth: 4.0, height: 2.9, primaryKelvin: 2700, heroVerticalFov: 44 },
    Z38: { width: 5.0, depth: 4.5, height: 2.9, primaryKelvin: 4000, heroVerticalFov: 44 },
    Z40: { width: 4.5, depth: 4.0, height: 2.9, primaryKelvin: 4500, heroVerticalFov: 44 },
    Z43: { width: 3.0, depth: 8.0, height: 3.4, primaryKelvin: 4100, heroVerticalFov: 44 },
  } as const;

  for (const code of HORROR_ROOM_CODES) {
    const spec = HORROR_ROOM_SPECS[code];
    assert.equal(spec.eyeHeight, 1.7, `${code} eye height`);
    for (const [key, value] of Object.entries(expected[code])) {
      assert.equal(spec[key as keyof typeof spec], value, `${code} ${key}`);
    }
  }
});

test('all six horror rooms are built into the v5 engine', () => {
  assert.deepEqual([...PENDING_HORROR_ROOM_CODES], []);
  for (const code of HORROR_ROOM_CODES) {
    assert.equal(HORROR_ROOM_SPECS[code].status, 'existing', `${code} should be built`);
  }
});

test('every room carries bilingual prompts and the horror negative lock', () => {
  for (const code of HORROR_ROOM_CODES) {
    const spec = HORROR_ROOM_SPECS[code];
    assert.ok(spec.promptCn.trim().length > 0, `${code} missing Chinese prompt`);
    assert.ok(spec.promptEn.trim().length > 0, `${code} missing English prompt`);
    assert.match(spec.promptEn, /no people/i, `${code} missing no-people lock`);
    assert.match(spec.promptEn, /no legible text|no words/i, `${code} missing no-text lock`);
    assert.ok(spec.notes.length > 0, `${code} missing layout notes`);
  }
});
