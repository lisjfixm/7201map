import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOOP_LEVEL_MAX,
  LOOP_LEVEL_MIN,
  STORAGE_KEY,
  chainPrerequisitesMet,
  collectClueDocument,
  createInitialSaveState,
  getMainlineEnhancementState,
  interactWithPuzzleNode,
  loadSaveStateFromStorage,
  normalizeLoopLevel,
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
import { ZONE_MAP } from './laboratoryData.ts';
import { PROP_INSPECTIONS } from './propInspections.ts';
import { CREATURE_INSPECTIONS } from './creatureInspections.ts';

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

test('a non-array saved step progress degrades to an empty list instead of throwing', () => {
  const base = createInitialSaveState();
  const corrupt: LabSaveState = {
    ...base,
    puzzleStepProgress: { Z22: 'not-an-array' as unknown as string[] },
  };
  const res = interactWithPuzzleNode(corrupt, 'Z22', 'Z22-valve-red', 1);
  assert.ok(res.outcome === 'step' || res.outcome === 'error');
  assert.ok(Array.isArray(res.nextState.puzzleStepProgress.Z22));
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

test('normalizeSaveState keeps valid inspected prop ids and filters non-strings', () => {
  const good = normalizeSaveState({
    inspectedPropIds: ['prop-watch-z01', 'prop-pen-z23'],
  });
  assert.deepEqual(good.inspectedPropIds, ['prop-watch-z01', 'prop-pen-z23']);

  // Mixed numbers / objects / booleans are dropped; plain strings survive.
  const mixed = normalizeSaveState({
    inspectedPropIds: ['prop-keys-z30', 42, { id: 'x' }, true, null, 'prop-lighter-z23'],
  });
  assert.deepEqual(mixed.inspectedPropIds, ['prop-keys-z30', 'prop-lighter-z23']);

  // Non-array values fall back to no field at all.
  const nonArray = normalizeSaveState({ inspectedPropIds: 'prop-watch-z01' });
  assert.equal('inspectedPropIds' in nonArray, false);
  const numeric = normalizeSaveState({ inspectedPropIds: 7 });
  assert.equal('inspectedPropIds' in numeric, false);
  const nullish = normalizeSaveState({ inspectedPropIds: null });
  assert.equal('inspectedPropIds' in nullish, false);

  // A legacy save without the field must normalize without error and not synthesize one.
  const legacy = normalizeSaveState({ filesCollected: ['DOC-01-DIARY'], gameLang: 'en' });
  assert.equal('inspectedPropIds' in legacy, false);
  assert.deepEqual(legacy.filesCollected, ['DOC-01-DIARY']);
  assert.equal(legacy.gameLang, 'en');
});

test('normalizeSaveState keeps valid inspected creature ids and filters non-strings', () => {
  const good = normalizeSaveState({
    inspectedCreatureIds: ['creature-muwen', 'creature-luoyu'],
  });
  assert.deepEqual(good.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);

  // Mixed numbers / objects / booleans are dropped; plain strings survive.
  const mixed = normalizeSaveState({
    inspectedCreatureIds: ['creature-gongzhan', 42, { id: 'x' }, true, null, 'creature-qixun'],
  });
  assert.deepEqual(mixed.inspectedCreatureIds, ['creature-gongzhan', 'creature-qixun']);

  // Non-array values fall back to no field at all.
  const nonArray = normalizeSaveState({ inspectedCreatureIds: 'creature-muwen' });
  assert.equal('inspectedCreatureIds' in nonArray, false);
  const numeric = normalizeSaveState({ inspectedCreatureIds: 7 });
  assert.equal('inspectedCreatureIds' in numeric, false);
  const nullish = normalizeSaveState({ inspectedCreatureIds: null });
  assert.equal('inspectedCreatureIds' in nullish, false);

  // Duplicate ids are deduped at normalization (first occurrence wins), so a
  // legacy / hand-edited save cannot inflate the n/4 inspection count.
  const dup = normalizeSaveState({
    inspectedCreatureIds: ['creature-muwen', 'creature-muwen'],
  });
  assert.deepEqual(dup.inspectedCreatureIds, ['creature-muwen']);

  // A legacy save without the field must normalize without error and not synthesize one.
  const legacy = normalizeSaveState({ filesCollected: ['DOC-01-DIARY'], gameLang: 'en' });
  assert.equal('inspectedCreatureIds' in legacy, false);
  assert.deepEqual(legacy.filesCollected, ['DOC-01-DIARY']);
  assert.equal(legacy.gameLang, 'en');
});

test('a legacy save missing both inspection id lists synthesizes neither field', () => {
  const legacy = normalizeSaveState({
    filesCollected: ['DOC-01-DIARY'],
    puzzlesSolved: ['Z22'],
    puzzleStepProgress: { Z22: ['Z22-valve-red'] },
    e5BackupCable: false,
    gameLang: 'cn',
    heardMonologues: ['mono_01'],
  });
  assert.equal('inspectedPropIds' in legacy, false);
  assert.equal('inspectedCreatureIds' in legacy, false);
});

test('inspection id lists drop object / number / boolean / null / string non-array inputs', () => {
  const nonArrayInputs: Array<[string, unknown]> = [
    ['object', { id: 'prop-watch-z01' }],
    ['number', 7],
    ['boolean', true],
    ['null', null],
    ['string', 'prop-watch-z01'],
  ];
  for (const [label, value] of nonArrayInputs) {
    const prop = normalizeSaveState({ inspectedPropIds: value });
    assert.equal('inspectedPropIds' in prop, false, `prop rejects ${label}`);
    const creature = normalizeSaveState({ inspectedCreatureIds: value });
    assert.equal('inspectedCreatureIds' in creature, false, `creature rejects ${label}`);
  }
});

test('inspection id mixed arrays keep plain strings and discard every other entry type', () => {
  const mixed = ['prop-watch-z01', 42, { id: 'x' }, true, null, 'prop-lighter-z23'];
  const prop = normalizeSaveState({ inspectedPropIds: mixed });
  assert.deepEqual(prop.inspectedPropIds, ['prop-watch-z01', 'prop-lighter-z23']);

  const creatureMixed = ['creature-muwen', 42, { id: 'x' }, false, null, 'creature-luoyu'];
  const creature = normalizeSaveState({ inspectedCreatureIds: creatureMixed });
  assert.deepEqual(creature.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);
});

test('normalizeSaveState tolerates empty object, null, undefined and array / scalar roots', () => {
  const fresh = createInitialSaveState();
  for (const root of [{}, null, undefined, [1, 2, 3], 5, 'legacy-string', true]) {
    const state = normalizeSaveState(root);
    assert.deepEqual(state.filesCollected, fresh.filesCollected, `root ${JSON.stringify(root)}`);
    assert.deepEqual(state.puzzlesSolved, fresh.puzzlesSolved);
    assert.deepEqual(state.puzzleStepProgress, fresh.puzzleStepProgress);
    assert.deepEqual(state.heardMonologues, fresh.heardMonologues);
    assert.equal(state.e5BackupCable, false);
    assert.equal('loopLevel' in state, false);
    assert.equal('zoneId' in state, false);
    assert.equal('inspectedPropIds' in state, false);
    assert.equal('inspectedCreatureIds' in state, false);
  }
});

test('mixed-type scalar / object fields degrade to defaults without crashing', () => {
  const state = normalizeSaveState({
    filesCollected: { doc: 'DOC-08-NOTE' },
    puzzlesSolved: 'Z22',
    puzzleStepProgress: ['Z22', 'Z23'],
    heardMonologues: 7,
    e5BackupCable: 'yes',
    gameLang: 123,
    loopLevel: '3',
    zoneId: 5,
    inspectedPropIds: { id: 'prop-watch-z01' },
    inspectedCreatureIds: 'creature-muwen',
  });
  assert.deepEqual(state.filesCollected, []);
  assert.deepEqual(state.puzzlesSolved, []);
  assert.deepEqual(state.puzzleStepProgress, {});
  assert.deepEqual(state.heardMonologues, []);
  assert.equal(state.gameLang, 'cn');
  assert.equal('loopLevel' in state, false);
  assert.equal('zoneId' in state, false);
  assert.equal('inspectedPropIds' in state, false);
  assert.equal('inspectedCreatureIds' in state, false);
});

test('persist then load round-trips a modern save and re-filters malformed entries', () => {
  stubStorage({});
  const state = createInitialSaveState();
  state.filesCollected = ['DOC-01-DIARY', 42 as unknown as string];
  state.puzzlesSolved = ['Z22', 'BOGUS' as unknown as PuzzleId];
  state.heardMonologues = ['mono_02', 9 as unknown as string];
  state.loopLevel = 3;
  state.zoneId = 'Z22';
  state.inspectedPropIds = ['prop-watch-z01', 42 as unknown as string];
  state.inspectedCreatureIds = ['creature-muwen'];
  persistSaveState(state);

  const restored = loadSaveStateFromStorage();
  assert.deepEqual(restored.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(restored.puzzlesSolved, ['Z22']);
  assert.deepEqual(restored.heardMonologues, ['mono_02']);
  assert.equal(restored.loopLevel, 3);
  assert.equal(restored.zoneId, 'Z22');
  assert.deepEqual(restored.inspectedPropIds, ['prop-watch-z01']);
  assert.deepEqual(restored.inspectedCreatureIds, ['creature-muwen']);
  restoreWindow();
});

test('inspection ids cross-wired under the wrong field are not migrated to the other field', () => {
  // A creature id stored under the prop array, and a prop id under the creature
  // array, stay exactly where they were; normalization must not re-home them.
  const cross = normalizeSaveState({
    inspectedPropIds: ['creature-muwen', 'prop-watch-z01'],
    inspectedCreatureIds: ['prop-pen-z23', 'creature-luoyu'],
  });
  assert.deepEqual(cross.inspectedPropIds, ['creature-muwen', 'prop-watch-z01']);
  assert.deepEqual(cross.inspectedCreatureIds, ['prop-pen-z23', 'creature-luoyu']);
  assert.ok(!(cross.inspectedCreatureIds ?? []).includes('prop-watch-z01'));
  assert.ok(!(cross.inspectedPropIds ?? []).includes('creature-luoyu'));
});

test('inspection id lists stay independent: prop ids never cross into the creature field', () => {
  const state = normalizeSaveState({
    inspectedPropIds: ['prop-watch-z01', 'prop-pen-z23'],
    inspectedCreatureIds: ['creature-muwen', 'creature-luoyu'],
  });
  assert.deepEqual(state.inspectedPropIds, ['prop-watch-z01', 'prop-pen-z23']);
  assert.deepEqual(state.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);
  assert.ok(!state.inspectedPropIds!.some((id) => id.startsWith('creature-')));
  assert.ok(!state.inspectedCreatureIds!.some((id) => id.startsWith('prop-')));

  // A creature id listed under the prop field does not migrate to the creature field, and vice versa.
  const cross = normalizeSaveState({
    inspectedPropIds: ['creature-muwen'],
    inspectedCreatureIds: ['prop-watch-z01'],
  });
  assert.deepEqual(cross.inspectedPropIds, ['creature-muwen']);
  assert.deepEqual(cross.inspectedCreatureIds, ['prop-watch-z01']);
});

test('loopLevel keeps the valid 1 and 5 bounds and drops out-of-range / non-integer values', () => {
  assert.equal(normalizeSaveState({ loopLevel: 1 }).loopLevel, 1);
  assert.equal(normalizeSaveState({ loopLevel: 5 }).loopLevel, 5);
  assert.equal(normalizeSaveState({ loopLevel: 0 }).loopLevel, undefined);
  assert.equal(normalizeSaveState({ loopLevel: 6 }).loopLevel, undefined);
  assert.equal(normalizeSaveState({ loopLevel: 3.9 }).loopLevel, undefined);
  assert.equal(normalizeSaveState({ loopLevel: NaN }).loopLevel, undefined);
});

test('progress / monologue / file arrays drop non-string entries and unknown puzzle keys', () => {
  const state = normalizeSaveState({
    puzzlesSolved: ['Z23', 'BOGUS', 9],
    puzzleStepProgress: {
      Z23: ['Z23-drawer-red', 7, null],
      BOGUS: ['x'],
      Z25: 'not-an-array',
    },
    filesCollected: ['DOC-08-NOTE', 42, false],
    heardMonologues: ['mono_01', 3, null],
  });
  assert.deepEqual(state.puzzlesSolved, ['Z23']);
  assert.deepEqual(state.puzzleStepProgress.Z23, ['Z23-drawer-red']);
  assert.equal(state.puzzleStepProgress.Z25, undefined);
  assert.deepEqual(Object.keys(state.puzzleStepProgress), ['Z23']);
  assert.deepEqual(state.filesCollected, ['DOC-08-NOTE']);
  assert.deepEqual(state.heardMonologues, ['mono_01']);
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

// --- vdb 0.17: data-consistency audit regression coverage -----------------

test('puzzle definition keys align with PUZZLE_ORDER: same set, no duplicates, id field matches key', () => {
  const defKeys = Object.keys(PUZZLE_DEFINITIONS) as PuzzleId[];
  assert.deepEqual([...defKeys].sort(), [...PUZZLE_ORDER].sort());
  assert.equal(new Set(PUZZLE_ORDER).size, PUZZLE_ORDER.length, 'PUZZLE_ORDER has no duplicate ids');

  for (const [key, def] of Object.entries(PUZZLE_DEFINITIONS) as Array<[PuzzleId, (typeof PUZZLE_DEFINITIONS)[PuzzleId]]>) {
    assert.equal(def.id, key, `definition id field matches its record key (${key})`);
    assert.ok(PUZZLE_ORDER.includes(key), `${key} appears in PUZZLE_ORDER`);
  }
});

test('every prerequisite / listed clue resolves to CLUE_MAP; no dangling or duplicated clue ids', () => {
  const known = new Set(CLUE_DOCUMENTS.map((d) => d.id));
  assert.equal(known.size, CLUE_DOCUMENTS.length, 'no duplicated clue document id');

  const dangling: string[] = [];
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    for (const ref of [...(def.requiresClueIds ?? []), ...def.clueIds]) {
      if (!known.has(ref) || !CLUE_MAP[ref]) dangling.push(`${puzzleId} -> ${ref}`);
    }
  }
  assert.deepEqual(dangling, [], 'no puzzle references a missing clue document');

  // Every clue document that links to a puzzle links to a real definition.
  for (const doc of CLUE_DOCUMENTS) {
    if (doc.linksToPuzzle) {
      assert.ok(
        doc.linksToPuzzle in PUZZLE_DEFINITIONS,
        `clue ${doc.id} links to a real puzzle (${doc.linksToPuzzle})`,
      );
    }
  }
});

test('puzzle nodes and zones are internally consistent: sequence ⊆ nodes, unique node ids, valid zones', () => {
  const validZones = new Set(Object.keys(ZONE_MAP));
  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS)) {
    const nodeIds = def.nodes.map((n) => n.nodeId);
    assert.equal(new Set(nodeIds).size, nodeIds.length, `${puzzleId} has no duplicate node ids`);

    const nodeSet = new Set(nodeIds);
    for (const step of def.expectedSequence) {
      assert.ok(nodeSet.has(step), `${puzzleId} sequence step ${step} belongs to its nodes`);
    }
    assert.ok(validZones.has(def.zoneId), `${puzzleId} zoneId ${def.zoneId} is a known zone`);
    if (def.linkedTargetZone) {
      assert.ok(validZones.has(def.linkedTargetZone), `${puzzleId} target ${def.linkedTargetZone} is a known zone`);
    }
  }
});

test('reward grant clues exist and no puzzle requires a clue it grants itself (no self-deadlock)', () => {
  const rewardGrantMap: Partial<Record<PuzzleId, string>> = {
    Z23: 'DOC-23-DOSSIER',
    Z24: 'DOC-24-CABLE',
    Z28: 'DOC-28-MANUSCRIPT',
  };
  const grantedBy = new Map<string, PuzzleId>();
  for (const [puzzleId, clueId] of Object.entries(rewardGrantMap) as Array<[PuzzleId, string]>) {
    assert.ok(CLUE_MAP[clueId], `reward ${clueId} exists in CLUE_MAP`);
    grantedBy.set(clueId, puzzleId);
  }

  for (const [puzzleId, def] of Object.entries(PUZZLE_DEFINITIONS) as Array<[PuzzleId, (typeof PUZZLE_DEFINITIONS)[PuzzleId]]>) {
    for (const required of def.requiresClueIds ?? []) {
      const granter = grantedBy.get(required);
      assert.notEqual(granter, puzzleId, `${puzzleId} does not require its own reward ${required}`);
    }
  }
});

test('unknown puzzle definition degrades to an error result instead of throwing', () => {
  const state = createInitialSaveState();
  assert.equal(chainPrerequisitesMet(state, 'NO_SUCH_PUZZLE' as PuzzleId), false);

  const res = interactWithPuzzleNode(state, 'NO_SUCH_PUZZLE' as PuzzleId, 'anything', 1);
  assert.equal(res.outcome, 'error');
  assert.equal(res.nextState, state);
});

test('engine entrypoints tolerate non-array id lists on a malformed in-memory state', () => {
  // Corrupt state that bypassed the save normalizer: list fields hold scalars.
  const corrupt = {
    filesCollected: 'DOC-01-DIARY',
    puzzlesSolved: 'Z22',
    puzzleStepProgress: {},
    e5BackupCable: false,
    gameLang: 'cn' as const,
    heardMonologues: [],
  } as unknown as LabSaveState;

  // Clue collection coerces the corrupt list back to a plain array.
  const collected = collectClueDocument(corrupt, 'DOC-01-DIARY');
  assert.equal(collected.outcome, 'clue_collected');
  assert.deepEqual(collected.nextState.filesCollected, ['DOC-01-DIARY']);

  // Prerequisite gate reads the corrupt list as empty: a required clue is missing.
  assert.equal(chainPrerequisitesMet(corrupt, 'Z28'), false);

  // Puzzle interaction never throws on the corrupt solved / collected lists.
  const stepped = interactWithPuzzleNode(corrupt, 'Z22', 'Z22-valve-red', 1);
  assert.ok(['step', 'error', 'locked'].includes(stepped.outcome));
  assert.ok(Array.isArray(stepped.nextState.puzzlesSolved));
  assert.ok(Array.isArray(stepped.nextState.filesCollected));

  // Enhancement report reads both corrupt lists as empty: every flag stays false.
  const enh = getMainlineEnhancementState(corrupt, 1);
  assert.equal(enh.e1CluesCollected, 0);
  assert.equal(enh.e2CorridorBypassed, false);
  assert.equal(enh.e3Enhanced, false);
  assert.equal(enh.e4Enhanced, false);
  assert.equal(enh.e5BackupCableReady, false);
  assert.equal(enh.z22DoorUnlocked, false);
  assert.equal(enh.z29TrueDoorUnlocked, false);
});

test('a nullish or non-object step-progress record root degrades to an empty record without throwing', () => {
  for (const bad of [null, undefined, ['Z22'], 7, 'progress']) {
    const corrupt = {
      ...createInitialSaveState(),
      puzzleStepProgress: bad,
    } as unknown as LabSaveState;

    let result: ReturnType<typeof interactWithPuzzleNode> | null = null;
    assert.doesNotThrow(() => {
      result = interactWithPuzzleNode(corrupt, 'Z22', 'Z22-valve-red', 1);
    }, `progress root ${JSON.stringify(bad)} must not throw`);

    assert.ok(
      ['step', 'error', 'locked', 'already_solved', 'clue_collected', 'solved'].includes(
        result!.outcome,
      ),
    );
    assert.ok(
      result!.nextState.puzzleStepProgress &&
        typeof result!.nextState.puzzleStepProgress === 'object',
      `progress root ${JSON.stringify(bad)} converges to a plain record`,
    );
    const steps = result!.nextState.puzzleStepProgress.Z22;
    assert.ok(steps === undefined || Array.isArray(steps));
  }
});

test('inspection master tables are disjoint: prop ids never collide with creature ids', () => {
  const propIds = PROP_INSPECTIONS.map((p) => p.id);
  const creatureIds = CREATURE_INSPECTIONS.map((c) => c.id);

  assert.equal(new Set(propIds).size, propIds.length, 'no duplicated prop inspection id');
  assert.equal(new Set(creatureIds).size, creatureIds.length, 'no duplicated creature inspection id');

  const overlap = propIds.filter((id) => creatureIds.includes(id));
  assert.deepEqual(overlap, [], 'prop and creature inspection id pools share no id');

  for (const id of propIds) assert.ok(id.startsWith('prop-'), `${id} uses the prop- prefix`);
  for (const id of creatureIds) assert.ok(id.startsWith('creature-'), `${id} uses the creature- prefix`);
});

test('normalization keeps a cross-wired inspection entry in its own field without migrating pools', () => {
  const cross = normalizeSaveState({
    inspectedPropIds: ['creature-muwen', 'prop-watch-z01'],
    inspectedCreatureIds: ['prop-pen-z23', 'creature-luoyu'],
  });
  assert.deepEqual(cross.inspectedPropIds, ['creature-muwen', 'prop-watch-z01']);
  assert.deepEqual(cross.inspectedCreatureIds, ['prop-pen-z23', 'creature-luoyu']);
  assert.ok(!(cross.inspectedPropIds ?? []).includes('creature-luoyu'));
  assert.ok(!(cross.inspectedCreatureIds ?? []).includes('prop-watch-z01'));
});

// --- Slice B: loop-level gate, clue chain and true-ending traceability --------

test('normalizeLoopLevel clamps to the 1..5 integer range and rejects non-integer / non-number inputs', () => {
  assert.equal(normalizeLoopLevel(LOOP_LEVEL_MIN), 1);
  assert.equal(normalizeLoopLevel(LOOP_LEVEL_MAX), 5);
  assert.equal(normalizeLoopLevel(0), 1);
  assert.equal(normalizeLoopLevel(6), 5);
  assert.equal(normalizeLoopLevel(2.5), 1);
  assert.equal(normalizeLoopLevel(Number.NaN), 1);
  assert.equal(normalizeLoopLevel('3'), 1);
  assert.equal(normalizeLoopLevel(null), 1);
  assert.equal(normalizeLoopLevel(undefined), 1);
  assert.equal(normalizeLoopLevel(-2), 1);
  assert.equal(normalizeLoopLevel(99), 5);
});

test('mainline enhancement state treats invalid loop levels as loop 1, valid bounds stay intact', () => {
  const state = createInitialSaveState();
  const enh1 = getMainlineEnhancementState(state, 1);
  assert.equal(enh1.e1OrderLocked, false);
  assert.equal(enh1.e1TimeLimitSec, null);

  // Non-integer / non-number loop inputs fall back to loop 1 instead of throwing.
  const enhBad = getMainlineEnhancementState(state, 2.5);
  assert.equal(enhBad.e1OrderLocked, false);
  assert.equal(enhBad.e1TimeLimitSec, null);

  // Out-of-range integers clamp to the nearest bound (5 keeps loop-5 rules).
  const enh5 = getMainlineEnhancementState(state, 6);
  assert.equal(enh5.e1OrderLocked, true);
  assert.equal(enh5.e1TimeLimitSec, 20);
});

test('E1 enhancement clue list mirrors the Z07_E1 prerequisite clue list and total matches', () => {
  const e1Def = PUZZLE_DEFINITIONS.Z07_E1;
  const state = collectMany(createInitialSaveState(), [
    'DOC-08-NOTE',
    'DOC-09-TAPE',
  ]);
  const enh = getMainlineEnhancementState(state, 1);
  assert.equal(enh.e1CluesTotal, e1Def.requiresClueIds?.length);
  assert.equal(enh.e1CluesCollected, 2);
  assert.deepEqual(
    e1Def.requiresClueIds,
    ['DOC-08-NOTE', 'DOC-09-TAPE', 'DOC-23-DOSSIER'],
  );
});

test('prerequisite chain is reachable: Z23 dossier unlocks the E1 keypad after the world clues are collected', () => {
  let state = collectMany(createInitialSaveState(), ['DOC-08-NOTE', 'DOC-09-TAPE']);
  assert.equal(chainPrerequisitesMet(state, 'Z07_E1'), false);

  for (const nodeId of ['Z23-drawer-red', 'Z23-drawer-blue', 'Z23-drawer-yellow']) {
    state = interactWithPuzzleNode(state, 'Z23', nodeId, 1).nextState;
  }
  assert.ok(state.filesCollected.includes('DOC-23-DOSSIER'));
  assert.equal(chainPrerequisitesMet(state, 'Z07_E1'), true);
});

test('five-loop true-ending chain: Z28 grants the manuscript, Z29 waits on manuscript + last words, four senses open the true door', () => {
  // Stage 1: the badge panel needs the lobby notice; solving it grants the manuscript.
  let state = collectMany(createInitialSaveState(), ['DOC-04-PASS']);
  for (const nodeId of ['Z28-badge-left', 'Z28-badge-mid', 'Z28-badge-right']) {
    state = interactWithPuzzleNode(state, 'Z28', nodeId, 1).nextState;
  }
  assert.ok(state.filesCollected.includes('DOC-28-MANUSCRIPT'));

  // Stage 2: without the octagon last words, Z29 stays locked.
  assert.equal(chainPrerequisitesMet(state, 'Z29'), false);
  const locked = interactWithPuzzleNode(state, 'Z29', 'Z29-statue-ear', 5);
  assert.equal(locked.outcome, 'locked');

  // Stage 3: collect the last words, then the four-sense sequence (聽→看→聞→觸) resolves.
  state = collectMany(state, ['DOC-20-LASTWORDS']);
  assert.equal(chainPrerequisitesMet(state, 'Z29'), true);

  const senseOrder = [
    'Z29-statue-ear',
    'Z29-statue-eye',
    'Z29-statue-nose',
    'Z29-statue-mouth',
  ];
  assert.deepEqual(PUZZLE_DEFINITIONS.Z29.expectedSequence, senseOrder);

  for (const nodeId of senseOrder) {
    const res = interactWithPuzzleNode(state, 'Z29', nodeId, 5);
    assert.notEqual(res.outcome, 'error');
    assert.notEqual(res.outcome, 'locked');
    state = res.nextState;
  }

  const enh = getMainlineEnhancementState(state, 5);
  assert.equal(enh.z29TrueDoorUnlocked, true);
  assert.ok(state.puzzlesSolved.includes('Z29'));
});

test('reward clues are collectible exactly once: repeated cable collection stays idempotent', () => {
  let state = createInitialSaveState();
  const first = collectClueDocument(state, 'DOC-24-CABLE');
  assert.equal(first.nextState.e5BackupCable, true);
  assert.equal(first.nextState.filesCollected.length, 1);

  const second = collectClueDocument(first.nextState, 'DOC-24-CABLE');
  assert.equal(second.nextState.filesCollected.length, 1);
  assert.equal(second.nextState.e5BackupCable, true);
  assert.deepEqual(second.nextState.filesCollected, first.nextState.filesCollected);
});

test('unknown prerequisite clue keeps a puzzle locked without mutating state', () => {
  const state = createInitialSaveState();
  assert.equal(chainPrerequisitesMet(state, 'Z28'), false);
  const before = JSON.stringify(state);
  const res = interactWithPuzzleNode(state, 'Z28', 'Z28-badge-left', 1);
  assert.equal(res.outcome, 'locked');
  assert.equal(JSON.stringify(res.nextState), before);
});

test('non-finite loop levels and non-object roots are guarded without throwing', () => {
  for (const loopLevel of [NaN, Infinity, -Infinity, -0.5, 3.14]) {
    const state = normalizeSaveState({ loopLevel });
    assert.equal('loopLevel' in state, false, `loopLevel ${String(loopLevel)}`);
  }
  // Primitive / non-plain-object roots still yield a fresh well-formed state.
  for (const root of [NaN, Infinity, -Infinity, function () {}, Symbol('x')]) {
    const state = normalizeSaveState(root);
    assert.deepEqual(state.filesCollected, []);
    assert.deepEqual(state.puzzlesSolved, []);
    assert.deepEqual(state.puzzleStepProgress, {});
    assert.deepEqual(state.heardMonologues, []);
    assert.equal(state.e5BackupCable, false);
    assert.equal('loopLevel' in state, false);
  }
});

test('arrays drop non-finite and object entries, keeping plain strings only', () => {
  const state = normalizeSaveState({
    filesCollected: ['DOC-01-DIARY', NaN, Infinity, -Infinity, { id: 'x' }, true],
    puzzlesSolved: ['Z22', NaN, Infinity, null],
    heardMonologues: ['mono_01', NaN, ['nested']],
  });
  assert.deepEqual(state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(state.puzzlesSolved, ['Z22']);
  assert.deepEqual(state.heardMonologues, ['mono_01']);
});

test('loadSaveStateFromStorage tolerates a null body and an array-root legacy save', () => {
  stubStorage({ [STORAGE_KEY]: JSON.stringify(null) });
  const nullState = loadSaveStateFromStorage();
  assert.deepEqual(nullState.filesCollected, []);
  assert.deepEqual(nullState.puzzlesSolved, []);
  assert.deepEqual(nullState.puzzleStepProgress, {});
  assert.equal('loopLevel' in nullState, false);

  stubStorage({ [STORAGE_KEY]: JSON.stringify(['Z22', 'DOC-01-DIARY', 42]) });
  const arrayState = loadSaveStateFromStorage();
  assert.deepEqual(arrayState.puzzlesSolved, []);
  assert.deepEqual(arrayState.filesCollected, []);

  // A scalar / boolean body also degrades to a fresh state instead of crashing.
  stubStorage({ [STORAGE_KEY]: JSON.stringify(42) });
  const scalarState = loadSaveStateFromStorage();
  assert.deepEqual(scalarState.puzzlesSolved, []);
  restoreWindow();
});

// --- vdb 0.27 slice A: strict boolean gate and stable clue-id dedupe --------

test('e5BackupCable normalizes to strict true; every other type degrades to false', () => {
  assert.equal(normalizeSaveState({ e5BackupCable: true }).e5BackupCable, true);

  for (const bad of ['false', 'true', 1, 0, -1, {}, [], null, undefined, 'yes', NaN]) {
    assert.equal(
      normalizeSaveState({ e5BackupCable: bad }).e5BackupCable,
      false,
      `e5BackupCable ${JSON.stringify(bad)}`,
    );
  }

  // The strict gate does not drop the other persisted fields.
  const mixed = normalizeSaveState({
    e5BackupCable: 'yes',
    filesCollected: ['DOC-01-DIARY'],
    gameLang: 'en',
  });
  assert.equal(mixed.e5BackupCable, false);
  assert.deepEqual(mixed.filesCollected, ['DOC-01-DIARY']);
  assert.equal(mixed.gameLang, 'en');
});

test('filesCollected filters non-strings and deduplicates ids with first occurrence winning', () => {
  const state = normalizeSaveState({
    filesCollected: [
      'DOC-01-DIARY',
      42,
      { id: 'x' },
      true,
      null,
      'DOC-08-NOTE',
      'DOC-01-DIARY',
      'DOC-08-NOTE',
    ],
  });
  assert.deepEqual(state.filesCollected, ['DOC-01-DIARY', 'DOC-08-NOTE']);
});

test('filesCollected keeps unknown / retired ids for forward compatibility without CLUE_MAP validation', () => {
  const state = normalizeSaveState({
    filesCollected: ['DOC-NOT-IN-MAP', 'DOC-NOT-IN-MAP', 'DOC-01-DIARY'],
  });
  assert.deepEqual(state.filesCollected, ['DOC-NOT-IN-MAP', 'DOC-01-DIARY']);
});

test('filesCollected degrades to an empty array for non-array inputs', () => {
  for (const bad of [null, undefined, 42, 'DOC-01-DIARY', {}, true]) {
    assert.deepEqual(
      normalizeSaveState({ filesCollected: bad }).filesCollected,
      [],
      `input ${JSON.stringify(bad)}`,
    );
  }
  assert.deepEqual(normalizeSaveState({}).filesCollected, []);
});

// --- vdb 0.29: stable dedupe across the persisted string id lists ----------

test('heardMonologues and inspected id lists filter non-strings and dedupe first occurrence', () => {
  const state = normalizeSaveState({
    heardMonologues: ['mono_01', 'mono_01', 7, 'mono_02', null],
    inspectedPropIds: ['prop-watch-z01', 'prop-watch-z01', 'prop-pen-z23', 3],
    inspectedCreatureIds: ['creature-muwen', 'creature-muwen', 'creature-luoyu', false],
  });
  assert.deepEqual(state.heardMonologues, ['mono_01', 'mono_02']);
  assert.deepEqual(state.inspectedPropIds, ['prop-watch-z01', 'prop-pen-z23']);
  assert.deepEqual(state.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);
});

test('heardMonologues degrades to an empty array for non-array inputs', () => {
  for (const bad of [null, undefined, 42, 'mono_01', {}, true]) {
    assert.deepEqual(
      normalizeSaveState({ heardMonologues: bad }).heardMonologues,
      [],
      `input ${JSON.stringify(bad)}`,
    );
  }
});

test('puzzlesSolved deduplicates repeated valid ids with first occurrence winning', () => {
  const state = normalizeSaveState({
    puzzlesSolved: ['Z22', 'Z23', 'Z22', 'BOGUS', 42, 'Z23'],
  });
  assert.deepEqual(state.puzzlesSolved, ['Z22', 'Z23']);
});

test('persist then load collapses duplicate solved ids in the restored state', () => {
  stubStorage({});
  const state = createInitialSaveState();
  state.puzzlesSolved = ['Z22', 'Z22', 'Z23'] as unknown as PuzzleId[];
  persistSaveState(state);
  const restored = loadSaveStateFromStorage();
  assert.deepEqual(restored.puzzlesSolved, ['Z22', 'Z23']);
  restoreWindow();
});

test('loadSaveStateFromStorage and persistSaveState degrade to a fresh no-op state without a window global', () => {
  const w = globalThis as unknown as Record<string, unknown>;
  const prev = w.window;
  delete w.window;
  try {
    const fresh = loadSaveStateFromStorage();
    assert.deepEqual(fresh.filesCollected, []);
    assert.deepEqual(fresh.puzzlesSolved, []);
    assert.deepEqual(fresh.puzzleStepProgress, {});
    persistSaveState(fresh); // headless write must not throw
    assert.equal(typeof fresh.gameLang, 'string');
  } finally {
    if (prev === undefined) delete w.window;
    else w.window = prev;
  }
});

test('fresh mainline enhancement state reports zero collected clues and every enhancement / door flag false', () => {
  const enh = getMainlineEnhancementState(createInitialSaveState(), 1);
  assert.equal(enh.e1CluesCollected, 0);
  assert.equal(enh.e1CluesTotal, 3);
  assert.equal(enh.e1Solved, false);
  assert.equal(enh.e1OrderLocked, false);
  assert.equal(enh.e1TimeLimitSec, null);
  assert.equal(enh.e2CorridorBypassed, false);
  assert.equal(enh.e3Enhanced, false);
  assert.equal(enh.e4Enhanced, false);
  assert.equal(enh.e5BackupCableReady, false);
  assert.equal(enh.z22DoorUnlocked, false);
  assert.equal(enh.z29TrueDoorUnlocked, false);
});
