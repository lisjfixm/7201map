import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STORAGE_KEY,
  chainPrerequisitesMet,
  collectClueDocument,
  createInitialSaveState,
  getMainlineEnhancementState,
  interactWithPuzzleNode,
  loadSaveStateFromStorage,
  normalizeSaveState,
  persistSaveState,
  type LabSaveState,
} from './puzzleEngine.ts';
import {
  CLUE_DOCUMENTS,
  CLUE_MAP,
  PUZZLE_DEFINITIONS,
  PUZZLE_ORDER,
  type PuzzleId,
} from './puzzleData.ts';

function collectMany(state: LabSaveState, clueIds: string[]): LabSaveState {
  return clueIds.reduce<LabSaveState>(
    (acc, clueId) => collectClueDocument(acc, clueId).nextState,
    state,
  );
}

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
  const init = collectMany(createInitialSaveState(), [
    'DOC-08-NOTE',
    'DOC-09-TAPE',
    'DOC-23-DOSSIER',
  ]);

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
  let state = collectMany(createInitialSaveState(), [
    'DOC-28-MANUSCRIPT',
    'DOC-20-LASTWORDS',
  ]);
  const docRes = collectClueDocument(state, 'DOC-08-NOTE');
  assert.equal(docRes.outcome, 'clue_collected');
  const dupRes = collectClueDocument(docRes.nextState, 'DOC-08-NOTE');
  assert.equal(dupRes.nextState.filesCollected.length, 3);

  state = dupRes.nextState;
  for (const nodeId of ['Z29-statue-ear', 'Z29-statue-eye', 'Z29-statue-nose', 'Z29-statue-mouth']) {
    state = interactWithPuzzleNode(state, 'Z29', nodeId, 5).nextState;
  }
  assert.equal(getMainlineEnhancementState(state, 5).z29TrueDoorUnlocked, true);
  assert.equal(PUZZLE_ORDER.length, 9);
});

test('Z23 dossier drawers follow red -> blue -> yellow and auto-grant the E1 dossier', () => {
  let state = createInitialSaveState();

  // Wrong order vents and resets the drawer progress.
  const bad = interactWithPuzzleNode(state, 'Z23', 'Z23-drawer-yellow', 1);
  assert.equal(bad.outcome, 'error');
  assert.equal(bad.nextState.puzzleStepProgress.Z23?.length, 0);

  for (const nodeId of ['Z23-drawer-red', 'Z23-drawer-blue', 'Z23-drawer-yellow']) {
    const res = interactWithPuzzleNode(state, 'Z23', nodeId, 1);
    assert.notEqual(res.outcome, 'error');
    state = res.nextState;
  }
  assert.ok(state.puzzlesSolved.includes('Z23'));
  assert.ok(state.filesCollected.includes('DOC-23-DOSSIER'));
  const enh = getMainlineEnhancementState(state, 1);
  assert.equal(enh.e1CluesCollected, 1);
});

test('Z25 cage ventilation follows censer -> fogger -> rack latch', () => {
  let state = createInitialSaveState();

  // Wrong order thickens the fog and resets.
  const bad = interactWithPuzzleNode(state, 'Z25', 'Z25-fogger-right', 1);
  assert.equal(bad.outcome, 'error');

  for (const nodeId of ['Z25-censer-left', 'Z25-fogger-right', 'Z25-rack-latch']) {
    const res = interactWithPuzzleNode(state, 'Z25', nodeId, 1);
    assert.notEqual(res.outcome, 'error');
    state = res.nextState;
  }
  assert.ok(state.puzzlesSolved.includes('Z25'));
});

test('Z28 badge panel follows left -> mid -> right and auto-grants the manuscript', () => {
  let state = collectMany(createInitialSaveState(), ['DOC-04-PASS']);
  let solved: ReturnType<typeof interactWithPuzzleNode> | undefined;

  for (const nodeId of ['Z28-badge-left', 'Z28-badge-mid', 'Z28-badge-right']) {
    solved = interactWithPuzzleNode(state, 'Z28', nodeId, 1);
    state = solved.nextState;
  }
  assert.equal(solved?.outcome, 'solved');
  assert.equal(solved?.unlockedClueId, 'DOC-28-MANUSCRIPT');
  assert.ok(state.filesCollected.includes('DOC-28-MANUSCRIPT'));
});

test('every prerequisite and listed clue references an existing document', () => {
  const known = new Set(CLUE_DOCUMENTS.map((d) => d.id));
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    for (const ref of [...(def.requiresClueIds ?? []), ...def.clueIds]) {
      assert.ok(known.has(ref), `${puzzleId} references missing clue ${ref}`);
      assert.ok(CLUE_MAP[ref], `${puzzleId} clue ${ref} missing from CLUE_MAP`);
    }
  }
});

test('reward grant clues are real documents and no prerequisite is a reward-only dead end', () => {
  const reward: Partial<Record<PuzzleId, string>> = {
    Z23: 'DOC-23-DOSSIER',
    Z24: 'DOC-24-CABLE',
    Z28: 'DOC-28-MANUSCRIPT',
  };
  for (const clueId of Object.values(reward)) {
    assert.ok(CLUE_MAP[clueId], `reward ${clueId} exists`);
  }
  // Z29 prerequisites resolve without a self-referential deadlock.
  assert.deepEqual(PUZZLE_DEFINITIONS.Z29.requiresClueIds, ['DOC-28-MANUSCRIPT', 'DOC-20-LASTWORDS']);
});

test('rewardGrantMap covers the three room-specific reward documents', () => {
  const expected: Partial<Record<PuzzleId, string>> = {
    Z23: 'DOC-23-DOSSIER',
    Z24: 'DOC-24-CABLE',
    Z28: 'DOC-28-MANUSCRIPT',
  };
  const prerequisites: Partial<Record<PuzzleId, string[]>> = {
    Z28: ['DOC-04-PASS'],
  };
  for (const [puzzleId, clueId] of Object.entries(expected) as Array<[PuzzleId, string]>) {
    let state = collectMany(createInitialSaveState(), prerequisites[puzzleId] ?? []);
    const def = PUZZLE_DEFINITIONS[puzzleId];
    let last: ReturnType<typeof interactWithPuzzleNode> | undefined;
    for (const nodeId of def.expectedSequence) {
      last = interactWithPuzzleNode(state, puzzleId, nodeId, 1);
      state = last.nextState;
    }
    assert.equal(last?.outcome, 'solved', puzzleId);
    assert.ok(state.filesCollected.includes(clueId), `${puzzleId} grants ${clueId}`);
    assert.equal(last?.unlockedClueId, clueId);
  }
});

test('an already-solved puzzle returns already_solved without changing state', () => {
  let state = createInitialSaveState();
  for (const nodeId of ['Z27-lever-1', 'Z27-lever-2', 'Z27-lever-3']) {
    state = interactWithPuzzleNode(state, 'Z27', nodeId, 1).nextState;
  }
  assert.ok(state.puzzlesSolved.includes('Z27'));

  const before = JSON.stringify(state);
  const again = interactWithPuzzleNode(state, 'Z27', 'Z27-lever-1', 1);
  assert.equal(again.outcome, 'already_solved');
  assert.equal(JSON.stringify(again.nextState), before);
});

test('collecting an unknown clue returns error and leaves state unchanged; repeats are idempotent', () => {
  const state = createInitialSaveState();
  const missing = collectClueDocument(state, 'DOC-DOES-NOT-EXIST');
  assert.equal(missing.outcome, 'error');
  assert.deepEqual(missing.nextState.filesCollected, []);

  const first = collectClueDocument(state, 'DOC-09-TAPE');
  assert.equal(first.outcome, 'clue_collected');
  const second = collectClueDocument(first.nextState, 'DOC-09-TAPE');
  assert.equal(second.outcome, 'clue_collected');
  assert.equal(second.nextState.filesCollected.length, 1);
});

test('interacting with an unknown puzzle node returns error', () => {
  const state = createInitialSaveState();
  const res = interactWithPuzzleNode(state, 'Z22', 'Z22-valve-does-not-exist', 1);
  assert.equal(res.outcome, 'error');
  assert.equal(res.nextState, state);
});

function stubStorage(store: Record<string, string>): void {
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => (key in store ? store[key] : null),
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
    },
  };
}

function restoreWindow(): void {
  delete (globalThis as unknown as Record<string, unknown>).window;
}

test('loadSaveStateFromStorage tolerates corrupted / malformed saves', () => {
  // Malformed JSON falls back to a fresh initial state.
  stubStorage({ [STORAGE_KEY]: '{ this is not valid json' });
  let state = loadSaveStateFromStorage();
  assert.deepEqual(state.filesCollected, []);
  assert.deepEqual(state.puzzlesSolved, []);
  assert.deepEqual(state.puzzleStepProgress, {});
  assert.deepEqual(state.heardMonologues, []);

  // Missing key also yields the initial state.
  stubStorage({});
  state = loadSaveStateFromStorage();
  assert.deepEqual(state.puzzlesSolved, []);
  restoreWindow();
});

test('loadSaveStateFromStorage validates progress arrays, puzzle ids and string entries', () => {
  stubStorage({
    [STORAGE_KEY]: JSON.stringify({
      puzzlesSolved: ['Z23', 'NOT_A_PUZZLE', 42],
      puzzleStepProgress: { Z23: ['Z23-drawer-red'], Z25: 'not-an-array', Z07_E1: ['seg'] },
      filesCollected: ['DOC-08-NOTE', 42, null],
      heardMonologues: ['mono_01', 7],
      e5BackupCable: true,
      gameLang: 'en',
    }),
  });
  const state = loadSaveStateFromStorage();

  assert.deepEqual(state.puzzlesSolved, ['Z23']);
  assert.deepEqual(state.puzzleStepProgress.Z23, ['Z23-drawer-red']);
  assert.equal(state.puzzleStepProgress.Z25, undefined);
  assert.deepEqual(state.puzzleStepProgress.Z07_E1, ['seg']);
  assert.deepEqual(state.filesCollected, ['DOC-08-NOTE']);
  assert.deepEqual(state.heardMonologues, ['mono_01']);
  assert.equal(state.e5BackupCable, true);
  assert.equal(state.gameLang, 'en');
  restoreWindow();
});

test('persistSaveState then loadSaveStateFromStorage round-trips a valid save', () => {
  const state = createInitialSaveState();
  state.filesCollected = ['DOC-01-DIARY'];
  state.puzzlesSolved = ['Z22'];
  state.heardMonologues = ['mono_02_corridor_z02'];
  state.gameLang = 'en';

  stubStorage({});
  persistSaveState(state);
  const restored = loadSaveStateFromStorage();
  assert.deepEqual(restored.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(restored.puzzlesSolved, ['Z22']);
  assert.deepEqual(restored.heardMonologues, ['mono_02_corridor_z02']);
  assert.equal(restored.gameLang, 'en');
  restoreWindow();
});

test('normalizeSaveState validates the saved loop level range and drops invalid values', () => {
  const good = normalizeSaveState({ loopLevel: 3 });
  assert.equal(good.loopLevel, 3);

  const tooLow = normalizeSaveState({ loopLevel: 0 });
  assert.equal(tooLow.loopLevel, undefined);

  const tooHigh = normalizeSaveState({ loopLevel: 6 });
  assert.equal(tooHigh.loopLevel, undefined);

  const nonInteger = normalizeSaveState({ loopLevel: 2.5 });
  assert.equal(nonInteger.loopLevel, undefined);

  const nonNumber = normalizeSaveState({ loopLevel: 'four' });
  assert.equal(nonNumber.loopLevel, undefined);

  const fresh = normalizeSaveState({});
  assert.equal(fresh.loopLevel, undefined);
});

test('normalizeSaveState keeps a valid zoneId and drops unknown / non-string / missing ones', () => {
  // A known zone id is preserved on the output state.
  const good = normalizeSaveState({ zoneId: 'Z22' });
  assert.equal(good.zoneId, 'Z22');

  // Unknown zone code is discarded; the output carries no zoneId field.
  const unknown = normalizeSaveState({ zoneId: 'Z99' });
  assert.equal('zoneId' in unknown, false);

  // Non-string values are discarded as well.
  const numeric = normalizeSaveState({ zoneId: 123 });
  assert.equal('zoneId' in numeric, false);
  const nullish = normalizeSaveState({ zoneId: null });
  assert.equal('zoneId' in nullish, false);

  // A legacy / fresh save without the field must not synthesize one.
  const fresh = normalizeSaveState({});
  assert.equal('zoneId' in fresh, false);

  // Unknown keys alongside a valid zoneId are still dropped.
  const mixed = normalizeSaveState({ zoneId: 'Z30', bogusKey: 'x' });
  assert.equal(mixed.zoneId, 'Z30');
  assert.equal('bogusKey' in mixed, false);
});

test('gated puzzle returns locked without prerequisite clues and leaves state unchanged', () => {
  const state = createInitialSaveState();
  assert.equal(chainPrerequisitesMet(state, 'Z28'), false);

  const before = JSON.stringify(state);
  const res = interactWithPuzzleNode(state, 'Z28', 'Z28-badge-left', 1);
  assert.equal(res.outcome, 'locked');
  assert.equal(JSON.stringify(res.nextState), before, 'locked must not mutate state');
  assert.match(res.message, /封鎖通報/);

  // No prerequisite clue means the E1 keypad also stays locked.
  const e1 = interactWithPuzzleNode(state, 'Z07_E1', 'Z07-keypad-seg1', 1);
  assert.equal(e1.outcome, 'locked');
});

test('collecting the prerequisite clue unlocks the gated puzzle', () => {
  let state = createInitialSaveState();
  assert.equal(chainPrerequisitesMet(state, 'Z28'), false);

  state = collectClueDocument(state, 'DOC-04-PASS').nextState;
  assert.equal(chainPrerequisitesMet(state, 'Z28'), true);

  const first = interactWithPuzzleNode(state, 'Z28', 'Z28-badge-left', 1);
  assert.notEqual(first.outcome, 'locked');
  assert.equal(first.outcome, 'step');
});

test('already-solved precedence holds even on a gated puzzle', () => {
  let state = collectMany(createInitialSaveState(), ['DOC-04-PASS']);
  for (const nodeId of ['Z28-badge-left', 'Z28-badge-mid', 'Z28-badge-right']) {
    state = interactWithPuzzleNode(state, 'Z28', nodeId, 1).nextState;
  }
  assert.ok(state.puzzlesSolved.includes('Z28'));

  const before = JSON.stringify(state);
  const again = interactWithPuzzleNode(state, 'Z28', 'Z28-badge-left', 1);
  assert.equal(again.outcome, 'already_solved');
  assert.equal(JSON.stringify(again.nextState), before);
});
