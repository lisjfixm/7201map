import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_AUDIO_EVENTS,
  deriveBgmState,
  eventForOutcome,
  isErrorOutcome,
  routeForEvent,
  routeForPuzzleOutcome,
  type PuzzleOutcome,
} from './audioCueRegistry.ts';
import type { SoundCueType } from '../data/puzzleData';
import type { BgmState } from './bgmManager';

const ALL_CUES: readonly SoundCueType[] = ['valve', 'latch', 'steam', 'gear', 'fuse', 'chime'];
const ALL_STATES: readonly BgmState[] = ['exploration', 'stealth', 'suspicion', 'chase'];

test('every registry event resolves to a non-silent documented route', () => {
  const errorEvents = new Set(['puzzle_error', 'puzzle_locked']);
  for (const event of ALL_AUDIO_EVENTS) {
    const route = routeForEvent(event);
    assert.notEqual(route.kind, 'silent', `${event} should be routed`);
    assert.equal(route.error, errorEvents.has(event), `${event} error flag`);
  }
});

test('every BGM state has a matching bed route', () => {
  for (const state of ALL_STATES) {
    const route = routeForEvent(`bgm_${state}`);
    assert.equal(route.kind, 'bgm_bed');
    assert.equal(route.bgmState, state);
  }
});

test('routeForPuzzleOutcome attaches the concrete cue and flags error outcomes', () => {
  for (const cue of ALL_CUES) {
    const ok = routeForPuzzleOutcome('step', cue);
    assert.equal(ok.kind, 'puzzle_cue');
    assert.equal(ok.cue, cue);
    assert.equal(ok.error, false);

    const err = routeForPuzzleOutcome('error', cue);
    assert.equal(err.cue, cue);
    assert.equal(err.error, true);
  }
});

test('eventForOutcome maps each engine outcome to its documented event', () => {
  const cases: Array<[PuzzleOutcome, string]> = [
    ['step', 'puzzle_step'],
    ['solved', 'puzzle_solved'],
    ['error', 'puzzle_error'],
    ['already_solved', 'puzzle_already_solved'],
    ['locked', 'puzzle_locked'],
    ['clue_collected', 'clue_pickup'],
  ];
  for (const [outcome, expected] of cases) {
    assert.equal(eventForOutcome(outcome), expected);
  }
});

test('isErrorOutcome flags error and locked, not solved / step / clue / already', () => {
  assert.equal(isErrorOutcome('error'), true);
  assert.equal(isErrorOutcome('locked'), true);
  for (const ok of ['step', 'solved', 'already_solved', 'clue_collected']) {
    assert.equal(isErrorOutcome(ok), false);
  }
});

test('unknown or non-string events degrade to a silent route without throwing', () => {
  for (const bad of [undefined, null, 42, 'not-an-event', {}, []]) {
    const route = routeForEvent(bad);
    assert.equal(route.kind, 'silent');
    assert.equal(route.cue, null);
    assert.equal(route.bgmState, null);
    assert.equal(route.sting, null);
    assert.equal(route.error, false);
  }
});

test('sting routes carry their one-shot kind', () => {
  assert.equal(routeForEvent('sting_death').sting, 'death');
  assert.equal(routeForEvent('sting_true_ending').sting, 'trueEnding');
});

test('deriveBgmState applies chase > stealth > suspicion > exploration precedence', () => {
  const base = { sprintLocked: false, zoneIsChase: false, crouching: false, countdownActive: false };
  assert.equal(deriveBgmState(base), 'exploration');
  assert.equal(deriveBgmState({ ...base, crouching: true }), 'stealth');
  assert.equal(deriveBgmState({ ...base, countdownActive: true }), 'suspicion');
  assert.equal(deriveBgmState({ ...base, sprintLocked: true }), 'chase');
  assert.equal(deriveBgmState({ ...base, zoneIsChase: true }), 'chase');
  // Chase wins over stealth and suspicion.
  assert.equal(deriveBgmState({ ...base, sprintLocked: true, crouching: true }), 'chase');
  assert.equal(deriveBgmState({ ...base, crouching: true, countdownActive: true }), 'stealth');
});
