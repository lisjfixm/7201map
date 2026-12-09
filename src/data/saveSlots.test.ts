import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SLOTS_KEY,
  createSaveSlot,
  deleteSaveSlot,
  loadSaveSlots,
  migrateLegacySave,
  persistSaveSlot,
} from './saveSlots.ts';
import {
  STORAGE_KEY,
  createInitialSaveState,
  type LabSaveState,
} from './puzzleEngine.ts';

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

function legacyState(): LabSaveState {
  return {
    filesCollected: ['DOC-01-DIARY'],
    puzzlesSolved: ['Z22'],
    puzzleStepProgress: { Z22: ['Z22-valve-red'] },
    e5BackupCable: false,
    gameLang: 'cn',
    heardMonologues: ['mono_01'],
  };
}

test('migrates an existing legacy v3 save into slot 0', () => {
  stubStorage({ [STORAGE_KEY]: JSON.stringify(legacyState()) });
  const migrated = migrateLegacySave();
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].slotId, 0);
  assert.equal(migrated[0].label, '舊存檔');
  assert.deepEqual(migrated[0].state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(migrated[0].state.puzzlesSolved, ['Z22']);

  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  restoreWindow();
});

test('migration is idempotent and does not re-import the legacy save', () => {
  stubStorage({ [STORAGE_KEY]: JSON.stringify(legacyState()) });
  migrateLegacySave();
  const second = migrateLegacySave();
  assert.equal(second.length, 1);
  assert.equal(loadSaveSlots().length, 1);
  restoreWindow();
});

test('multiple created slots round-trip with their states preserved', () => {
  stubStorage({});
  const a = createSaveSlot(legacyState(), '進度 A');
  const b = createSaveSlot(createInitialSaveState(), '進度 B');
  assert.equal(a.slotId, 0);
  assert.equal(b.slotId, 1);

  const slots = loadSaveSlots();
  assert.equal(slots.length, 2);
  assert.equal(slots[0].label, '進度 A');
  assert.deepEqual(slots[0].state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(slots[1].state.puzzlesSolved, []);
  restoreWindow();
});

test('mixed-version slots normalize independently: a legacy slot leaks no ids into a fresh slot', () => {
  stubStorage({});
  const legacy = legacyState();
  const modern: LabSaveState = {
    ...createInitialSaveState(),
    inspectedCreatureIds: ['creature-muwen', 'creature-luoyu'],
    inspectedPropIds: ['prop-watch-z01'],
  };
  const slotA = createSaveSlot(legacy, '舊檔');
  const slotB = createSaveSlot(modern, '新檔');
  assert.equal(slotA.slotId, 0);
  assert.equal(slotB.slotId, 1);

  const slots = loadSaveSlots();
  assert.equal(slots.length, 2);
  const [a, b] = slots;
  assert.equal('inspectedCreatureIds' in a.state, false);
  assert.equal('inspectedPropIds' in a.state, false);
  assert.deepEqual(b.state.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);
  assert.deepEqual(b.state.inspectedPropIds, ['prop-watch-z01']);

  // Neither slot carries the other's inspection ids.
  assert.ok(!(a.state.inspectedCreatureIds ?? []).includes('creature-muwen'));
  assert.ok(!(b.state.inspectedPropIds ?? []).includes('creature-muwen'));
  restoreWindow();
});

test('a persisted store with mixed raw legacy and modern slots validates each entry on its own', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        {
          slotId: 0,
          label: '舊檔原始資料',
          updatedAt: 1,
          state: {
            filesCollected: ['DOC-01-DIARY'],
            puzzlesSolved: ['Z22'],
            puzzleStepProgress: { Z22: ['Z22-valve-red'] },
            e5BackupCable: false,
            gameLang: 'cn',
            heardMonologues: ['mono_01'],
          },
        },
        {
          slotId: 1,
          label: '新檔原始資料',
          updatedAt: 2,
          state: {
            ...createInitialSaveState(),
            inspectedCreatureIds: ['creature-gongzhan'],
            inspectedPropIds: ['prop-keys-z30', 42, true],
          },
        },
      ],
    }),
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 2);
  const [a, b] = slots;
  assert.equal('inspectedCreatureIds' in a.state, false);
  assert.equal('inspectedPropIds' in a.state, false);
  assert.deepEqual(b.state.inspectedCreatureIds, ['creature-gongzhan']);
  assert.deepEqual(b.state.inspectedPropIds, ['prop-keys-z30']);
  restoreWindow();
});

test('persisting a slot with an existing slotId overwrites it', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: '舊標籤', updatedAt: 1, state: createInitialSaveState() });
  persistSaveSlot({ slotId: 0, label: '新標籤', updatedAt: 2, state: createInitialSaveState() });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].label, '新標籤');
  assert.equal(slots[0].updatedAt, 2);
  restoreWindow();
});

test('deleteSaveSlot removes only the targeted slot', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: 'A', updatedAt: 1, state: createInitialSaveState() });
  persistSaveSlot({ slotId: 1, label: 'B', updatedAt: 1, state: createInitialSaveState() });
  deleteSaveSlot(1);
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 0);
  restoreWindow();
});

test('malformed JSON returns an empty slot list', () => {
  stubStorage({ [SLOTS_KEY]: '{ broken' });
  assert.deepEqual(loadSaveSlots(), []);
  restoreWindow();
});

test('a malformed entry (non-numeric slotId) is not persisted as a slot', () => {
  stubStorage({});
  persistSaveSlot({
    slotId: 'not-a-number' as unknown as number,
    label: 'bad',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  assert.deepEqual(loadSaveSlots(), []);
});

test('a fractional / negative / non-integer slotId is dropped rather than persisted', () => {
  stubStorage({});
  persistSaveSlot({
    slotId: 1.5,
    label: 'fractional',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  persistSaveSlot({
    slotId: -3,
    label: 'negative',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  persistSaveSlot({
    slotId: Infinity,
    label: 'infinite',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  assert.deepEqual(loadSaveSlots(), []);
  restoreWindow();
});

test('whitespace-only label falls back to the default name and illegal updatedAt is replaced', () => {
  stubStorage({});
  persistSaveSlot({
    slotId: 0,
    label: '   ',
    updatedAt: NaN,
    state: createInitialSaveState(),
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].label, '存檔 1');
  assert.ok(Number.isFinite(slots[0].updatedAt) && slots[0].updatedAt > 0);
  restoreWindow();
});

test('legacy migration filters partially corrupted entries when importing', () => {
  stubStorage({
    [STORAGE_KEY]: JSON.stringify({
      puzzlesSolved: ['Z22', 'BOGUS', 9],
      filesCollected: ['DOC-01-DIARY', false],
      puzzleStepProgress: { Z22: ['Z22-valve-red'], Z25: 'not-an-array' },
      e5BackupCable: 'yes',
      gameLang: 'fr',
      heardMonologues: ['m1', 4],
    }),
  });
  const migrated = migrateLegacySave();
  assert.equal(migrated.length, 1);
  assert.deepEqual(migrated[0].state.puzzlesSolved, ['Z22']);
  assert.deepEqual(migrated[0].state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(migrated[0].state.puzzleStepProgress.Z22, ['Z22-valve-red']);
  assert.equal(migrated[0].state.gameLang, 'cn');
  restoreWindow();
});

test('store roots that are null, arrays, scalars or non-array slots degrade to an empty slot list', () => {
  for (const raw of [null, [1, 2, 3], 'store-string', 42, { slots: {} }, { slots: 'not-an-array' }]) {
    stubStorage({ [SLOTS_KEY]: JSON.stringify(raw) });
    assert.deepEqual(loadSaveSlots(), [], `root ${JSON.stringify(raw)}`);
  }
  restoreWindow();
});

test('a legacy empty-object / null / array save migrates into slot 0 as a fresh, optional-field-free state', () => {
  stubStorage({ [STORAGE_KEY]: JSON.stringify({}) });
  const migrated = migrateLegacySave();
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].slotId, 0);
  const state = migrated[0].state;
  assert.deepEqual(state.filesCollected, []);
  assert.deepEqual(state.puzzlesSolved, []);
  assert.deepEqual(state.puzzleStepProgress, {});
  assert.deepEqual(state.heardMonologues, []);
  assert.equal('loopLevel' in state, false);
  assert.equal('zoneId' in state, false);
  assert.equal('inspectedPropIds' in state, false);
  assert.equal('inspectedCreatureIds' in state, false);
  restoreWindow();

  // A null legacy body parses to null; normalization still yields a fresh state.
  stubStorage({ [STORAGE_KEY]: JSON.stringify(null) });
  const nullMigrated = migrateLegacySave();
  assert.equal(nullMigrated.length, 1);
  assert.deepEqual(nullMigrated[0].state.filesCollected, []);
  restoreWindow();

  // An array-root legacy save does not crash the importer.
  stubStorage({ [STORAGE_KEY]: JSON.stringify(['Z22', 'DOC-01-DIARY']) });
  const arrMigrated = migrateLegacySave();
  assert.equal(arrMigrated.length, 1);
  assert.deepEqual(arrMigrated[0].state.puzzlesSolved, []);
  restoreWindow();
});

test('malformed entries are dropped and invalid puzzle ids are filtered', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        { slotId: 'not-a-number', label: 'bad', updatedAt: 1, state: createInitialSaveState() },
        {
          slotId: 2,
          label: 'valid',
          updatedAt: 1,
          state: {
            filesCollected: ['DOC-01-DIARY'],
            puzzlesSolved: ['Z22', 'BOGUS-PUZZLE'],
            puzzleStepProgress: { Z22: ['Z22-valve-red'], BOGUS: ['x'] },
            e5BackupCable: true,
            gameLang: 'en',
            heardMonologues: ['m1'],
          },
        },
      ],
    }),
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 2);
  assert.deepEqual(slots[0].state.puzzlesSolved, ['Z22']);
  assert.deepEqual(Object.keys(slots[0].state.puzzleStepProgress), ['Z22']);
  restoreWindow();
});

test('a raw store that repeats a slotId keeps the last occurrence and collapses to one entry', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        { slotId: 0, label: 'first-write', updatedAt: 1, state: createInitialSaveState() },
        { slotId: 0, label: 'second-write', updatedAt: 2, state: createInitialSaveState() },
      ],
    }),
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 0);
  assert.equal(slots[0].label, 'second-write');
  assert.equal(slots[0].updatedAt, 2);
  restoreWindow();
});

test('out-of-order stored slots are returned sorted by ascending slotId', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        { slotId: 3, label: 'C', updatedAt: 3, state: createInitialSaveState() },
        { slotId: 0, label: 'A', updatedAt: 1, state: createInitialSaveState() },
        { slotId: 2, label: 'B', updatedAt: 2, state: createInitialSaveState() },
      ],
    }),
  });
  const slots = loadSaveSlots();
  assert.deepEqual(slots.map((s) => s.slotId), [0, 2, 3]);
  restoreWindow();
});

test('a slot with a missing, null or non-object state normalizes to a fresh state instead of crashing', () => {
  for (const badState of [undefined, null, 'not-an-object', 42, ['x']]) {
    stubStorage({
      [SLOTS_KEY]: JSON.stringify({
        schemaVersion: 1,
        slots: [{ slotId: 0, label: '壞狀態', updatedAt: 1, state: badState }],
      }),
    });
    const slots = loadSaveSlots();
    assert.equal(slots.length, 1, `state ${JSON.stringify(badState)}`);
    assert.deepEqual(slots[0].state.filesCollected, []);
    assert.deepEqual(slots[0].state.puzzlesSolved, []);
    assert.deepEqual(slots[0].state.heardMonologues, []);
    assert.equal('loopLevel' in slots[0].state, false);
    assert.equal('zoneId' in slots[0].state, false);
    restoreWindow();
  }
});

test('an invalid entry beside a valid one is dropped without poisoning the valid slot', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        { label: 'no-id', updatedAt: 1, state: createInitialSaveState() },
        {
          slotId: 1,
          label: 'valid',
          updatedAt: 2,
          state: {
            filesCollected: ['DOC-01-DIARY'],
            puzzlesSolved: ['Z22'],
            puzzleStepProgress: {},
            e5BackupCable: false,
            gameLang: 'cn',
            heardMonologues: ['mono_01'],
            inspectedPropIds: ['prop-watch-z01', 42, true],
            inspectedCreatureIds: ['creature-muwen', null],
          },
        },
      ],
    }),
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 1);
  assert.deepEqual(slots[0].state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(slots[0].state.inspectedPropIds, ['prop-watch-z01']);
  assert.deepEqual(slots[0].state.inspectedCreatureIds, ['creature-muwen']);
  restoreWindow();
});

test('a loaded slot restores zoneId, loopLevel and both inspection arrays with no cross-field leakage', () => {
  stubStorage({});
  const state: LabSaveState = {
    ...createInitialSaveState(),
    loopLevel: 3,
    zoneId: 'Z22',
    inspectedPropIds: ['prop-watch-z01', 'prop-lighter-z23'],
    inspectedCreatureIds: ['creature-muwen', 'creature-luoyu'],
  };
  const entry = createSaveSlot(state, '還原驗證');
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  const restored = slots[0].state;
  assert.equal(restored.loopLevel, 3);
  assert.equal(restored.zoneId, 'Z22');
  assert.deepEqual(restored.inspectedPropIds, ['prop-watch-z01', 'prop-lighter-z23']);
  assert.deepEqual(restored.inspectedCreatureIds, ['creature-muwen', 'creature-luoyu']);
  // The two inspection lists stay isolated: no prop id lands in the creature
  // list and vice versa, even when raw data mixes them.
  assert.ok(!(restored.inspectedPropIds ?? []).some((id) => id.startsWith('creature-')));
  assert.ok(!(restored.inspectedCreatureIds ?? []).some((id) => id.startsWith('prop-')));
  assert.equal(entry.slotId, 0);
  restoreWindow();
});

test('deleteSaveSlot on an unknown id is a harmless no-op and leaves other slots intact', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: 'A', updatedAt: 1, state: createInitialSaveState() });
  persistSaveSlot({ slotId: 1, label: 'B', updatedAt: 1, state: createInitialSaveState() });
  deleteSaveSlot(999);
  const slots = loadSaveSlots();
  assert.equal(slots.length, 2);
  deleteSaveSlot(0);
  const remaining = loadSaveSlots();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].slotId, 1);
  restoreWindow();
});

test('migrateLegacySave returns an empty list when the legacy save key is absent', () => {
  stubStorage({});
  assert.deepEqual(migrateLegacySave(), []);
  assert.deepEqual(loadSaveSlots(), []);
  restoreWindow();
});

test('createSaveSlot assigns the next id above the current maximum after deletions', () => {
  stubStorage({});
  const a = createSaveSlot(legacyState(), 'A');
  const b = createSaveSlot(createInitialSaveState(), 'B');
  assert.equal(a.slotId, 0);
  assert.equal(b.slotId, 1);
  deleteSaveSlot(0);
  const c = createSaveSlot(createInitialSaveState(), 'C');
  assert.equal(c.slotId, 2);
  const slots = loadSaveSlots();
  assert.deepEqual(slots.map((s) => s.slotId), [1, 2]);
  restoreWindow();
});

test('persisting a slot strips unknown state keys and keeps only validated entries', () => {
  stubStorage({});
  persistSaveSlot({
    slotId: 0,
    label: '乾淨寫入',
    updatedAt: 1,
    state: {
      filesCollected: ['DOC-01-DIARY', false],
      puzzlesSolved: ['Z22', 'NOT-A-PUZZLE'],
      puzzleStepProgress: { Z22: ['Z22-valve-red'], XYZ: 7 },
      e5BackupCable: false,
      gameLang: 'fr',
      heardMonologues: ['m1', 9],
      futureFlag: true,
      inspectedPropIds: ['prop-keys-z30'],
      inspectedCreatureIds: ['creature-gongzhan'],
    } as unknown as LabSaveState,
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  const state = slots[0].state;
  assert.deepEqual(state.filesCollected, ['DOC-01-DIARY']);
  assert.deepEqual(state.puzzlesSolved, ['Z22']);
  assert.deepEqual(Object.keys(state.puzzleStepProgress), ['Z22']);
  assert.equal(state.gameLang, 'cn');
  assert.equal('futureFlag' in state, false);
  assert.deepEqual(state.inspectedPropIds, ['prop-keys-z30']);
  assert.deepEqual(state.inspectedCreatureIds, ['creature-gongzhan']);
  restoreWindow();
});

test('an unknown / future schemaVersion degrades to an empty store without throwing', () => {
  for (const version of [2, 999, '1', null, 0]) {
    stubStorage({
      [SLOTS_KEY]: JSON.stringify({ schemaVersion: version, slots: [
        { slotId: 0, label: '看似完好', updatedAt: 1, state: createInitialSaveState() },
      ] }),
    });
    assert.deepEqual(loadSaveSlots(), [], `schemaVersion ${JSON.stringify(version)}`);
  }
  restoreWindow();

  // A v1 store with the same shape still loads normally.
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [{ slotId: 0, label: 'v1 完好', updatedAt: 1, state: createInitialSaveState() }],
    }),
  });
  assert.equal(loadSaveSlots().length, 1);
  restoreWindow();
});

test('persisting a malformed entry never wipes an existing good slot', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: '好槽', updatedAt: 1, state: createInitialSaveState() });

  // Rejected writes (bad slotId) must leave the good slot untouched.
  persistSaveSlot({
    slotId: 'not-a-number' as unknown as number,
    label: '壞 id',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  persistSaveSlot({
    slotId: -4,
    label: '負 id',
    updatedAt: 1,
    state: createInitialSaveState(),
  });
  persistSaveSlot({
    slotId: 2.7,
    label: '非整數',
    updatedAt: 1,
    state: createInitialSaveState(),
  });

  // A malformed state normalizes to a fresh state rather than rejecting the slot;
  // the existing good slot 0 must still be intact afterwards.
  persistSaveSlot({
    slotId: 1,
    label: '壞 state',
    updatedAt: 1,
    state: 'not-an-object' as unknown as LabSaveState,
  });

  const slots = loadSaveSlots();
  assert.equal(slots.length, 2);
  const good = slots.find((s) => s.slotId === 0);
  assert.ok(good);
  assert.equal(good.label, '好槽');
  assert.ok(!slots.some((s) => s.slotId === -4 || s.slotId === 2.7));
  const fresh = slots.find((s) => s.slotId === 1);
  assert.ok(fresh);
  assert.deepEqual(fresh.state.filesCollected, []);
  restoreWindow();
});

test('a mixed good/bad store keeps valid-id slots in deterministic ascending order', () => {
  stubStorage({
    [SLOTS_KEY]: JSON.stringify({
      schemaVersion: 1,
      slots: [
        'a plain string entry',
        null,
        { label: 'no-id', updatedAt: 1, state: createInitialSaveState() },
        { slotId: -1, label: '負 id', updatedAt: 1, state: createInitialSaveState() },
        { slotId: 1.5, label: '非整數', updatedAt: 1, state: createInitialSaveState() },
        {
          slotId: 2,
          label: '好槽 B',
          updatedAt: 3,
          state: { ...createInitialSaveState(), filesCollected: ['DOC-01-DIARY'] },
        },
        {
          slotId: 0,
          label: '好槽 A',
          updatedAt: 1,
          state: { ...createInitialSaveState(), puzzlesSolved: ['Z22'] },
        },
        { slotId: 1, label: '壞 state', updatedAt: 2, state: ['array'] },
      ],
    }),
  });
  const slots = loadSaveSlots();
  // Bad slotIds are dropped; the malformed-state entry keeps its valid id and
  // degrades to a fresh state, per the established normalize-on-read contract.
  assert.deepEqual(slots.map((s) => s.slotId), [0, 1, 2]);
  assert.equal(slots[0].label, '好槽 A');
  assert.deepEqual(slots[0].state.puzzlesSolved, ['Z22']);
  assert.deepEqual(slots[1].state.filesCollected, []);
  assert.equal(slots[2].label, '好槽 B');
  assert.deepEqual(slots[2].state.filesCollected, ['DOC-01-DIARY']);
  // Every retained state is a plain well-formed object.
  for (const s of slots) {
    assert.ok(Array.isArray(s.state.filesCollected));
    assert.ok(Array.isArray(s.state.puzzlesSolved));
    assert.ok(s.state.puzzleStepProgress && typeof s.state.puzzleStepProgress === 'object');
  }
  restoreWindow();
});

test('repeated upserts to the same slotId stay idempotent: no slot multiplication, latest wins', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: '第一版', updatedAt: 1, state: createInitialSaveState() });
  persistSaveSlot({ slotId: 0, label: '第二版', updatedAt: 2, state: createInitialSaveState() });
  persistSaveSlot({
    slotId: 0,
    label: '第三版',
    updatedAt: 3,
    state: { ...createInitialSaveState(), filesCollected: ['DOC-08-NOTE'] },
  });
  const slots = loadSaveSlots();
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 0);
  assert.equal(slots[0].label, '第三版');
  assert.equal(slots[0].updatedAt, 3);
  assert.deepEqual(slots[0].state.filesCollected, ['DOC-08-NOTE']);
  restoreWindow();
});

test('a label with surrounding whitespace is trimmed; whitespace-only still falls back to the default', () => {
  stubStorage({});
  persistSaveSlot({ slotId: 0, label: '  進度 A  ', updatedAt: 1, state: createInitialSaveState() });
  const trimmed = loadSaveSlots();
  assert.equal(trimmed.length, 1);
  assert.equal(trimmed[0].label, '進度 A');

  persistSaveSlot({ slotId: 1, label: '\t\n ', updatedAt: 2, state: createInitialSaveState() });
  const fallback = loadSaveSlots();
  assert.equal(fallback.length, 2);
  assert.equal(fallback[1].label, '存檔 2');
  restoreWindow();
});
