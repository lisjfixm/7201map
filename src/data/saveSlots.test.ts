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
