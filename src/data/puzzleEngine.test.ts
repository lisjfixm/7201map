import assert from 'node:assert/strict';
import test from 'node:test';
import {
  collectClueDocument,
  createInitialSaveState,
  getMainlineEnhancementState,
  interactWithPuzzleNode,
} from './puzzleEngine.ts';
import { PUZZLE_ORDER } from './puzzleData.ts';

test('Z22 boiler valve puzzle enforces red -> yellow -> green order and resets on wrong order', () => {
  let state = createInitialSaveState();

  // Wrong first valve vents steam and resets
  const bad = interactWithPuzzleNode(state, 'Z22', 'Z22-valve-green', 1);
  assert.equal(bad.outcome, 'error');
  assert.equal(bad.soundCue, 'steam');
  assert.equal(bad.nextState.puzzleStepProgress.Z22?.length, 0);

  // Correct sequence
  const s1 = interactWithPuzzleNode(bad.nextState, 'Z22', 'Z22-valve-red', 1);
  assert.equal(s1.outcome, 'step');
  const s2 = interactWithPuzzleNode(s1.nextState, 'Z22', 'Z22-valve-yellow', 1);
  assert.equal(s2.outcome, 'step');
  const s3 = interactWithPuzzleNode(s2.nextState, 'Z22', 'Z22-valve-green', 1);
  assert.equal(s3.outcome, 'solved');
  assert.ok(s3.nextState.puzzlesSolved.includes('Z22'));
  assert.equal(getMainlineEnhancementState(s3.nextState, 1).z22DoorUnlocked, true);
});

test('Z24 fuse bypass unlocks E2 corridor bypass and E5 backup terminal cable', () => {
  let state = createInitialSaveState();
  for (const nodeId of ['Z24-fuse-alpha', 'Z24-fuse-beta', 'Z24-jumper', 'Z24-breaker-main']) {
    const res = interactWithPuzzleNode(state, 'Z24', nodeId, 2);
    state = res.nextState;
  }
  const enh = getMainlineEnhancementState(state, 2);
  assert.equal(enh.e2CorridorBypassed, true);
  assert.equal(enh.e5BackupCableReady, true);
  assert.ok(state.filesCollected.includes('DOC-24-CABLE'));
});

test('Z26 compounding recipe requires A x3, B x2, C x1 and boosts E3 fog from 8s to 12s', () => {
  let state = createInitialSaveState();
  assert.equal(getMainlineEnhancementState(state, 1).e3FogDurationSec, 8);

  const steps = [
    'Z26-reagent-a',
    'Z26-reagent-a',
    'Z26-reagent-a',
    'Z26-reagent-b',
    'Z26-reagent-b',
    'Z26-reagent-c',
  ];
  for (const nodeId of steps) {
    state = interactWithPuzzleNode(state, 'Z26', nodeId, 1).nextState;
  }
  const enh = getMainlineEnhancementState(state, 1);
  assert.equal(enh.e3Enhanced, true);
  assert.equal(enh.e3FogDurationSec, 12);
});

test('Z27 lever gear puzzle boosts E4 hydraulic gate charge (3s -> 2s) and stagger tolerance (3.5s -> 4.0s)', () => {
  let state = createInitialSaveState();
  assert.equal(getMainlineEnhancementState(state, 1).e4GateChargeSec, 3.0);
  for (const nodeId of ['Z27-lever-1', 'Z27-lever-2', 'Z27-lever-3']) {
    state = interactWithPuzzleNode(state, 'Z27', nodeId, 1).nextState;
  }
  const enh = getMainlineEnhancementState(state, 1);
  assert.equal(enh.e4Enhanced, true);
  assert.equal(enh.e4GateChargeSec, 2.0);
  assert.equal(enh.e4StaggerToleranceSec, 4.0);
});

test('Z07 E1 keypad respects loop-level order lock (Loop 3+) and 20s timer (Loop 4+)', () => {
  const init = createInitialSaveState();

  // Loop 1 permits entering seg2 before seg1
  const l1 = interactWithPuzzleNode(init, 'Z07_E1', 'Z07-keypad-seg2', 1);
  assert.equal(l1.outcome, 'step');

  // Loop 3 strictly locks order (seg2 first errors)
  const l3 = interactWithPuzzleNode(init, 'Z07_E1', 'Z07-keypad-seg2', 3);
  assert.equal(l3.outcome, 'error');

  // Loop 4 sets 20s time limit
  assert.equal(getMainlineEnhancementState(init, 3).e1TimeLimitSec, null);
  assert.equal(getMainlineEnhancementState(init, 4).e1TimeLimitSec, 20);
});

test('Z29 four-sense statues unlock true ending door and clue collection is idempotent', () => {
  let state = createInitialSaveState();
  const docRes = collectClueDocument(state, 'DOC-08-NOTE');
  assert.equal(docRes.outcome, 'clue_collected');
  const dupRes = collectClueDocument(docRes.nextState, 'DOC-08-NOTE');
  assert.equal(dupRes.nextState.filesCollected.length, 1);

  state = dupRes.nextState;
  for (const nodeId of ['Z29-statue-ear', 'Z29-statue-eye', 'Z29-statue-nose', 'Z29-statue-mouth']) {
    state = interactWithPuzzleNode(state, 'Z29', nodeId, 5).nextState;
  }
  assert.equal(getMainlineEnhancementState(state, 5).z29TrueDoorUnlocked, true);
  assert.equal(PUZZLE_ORDER.length, 9);
});
