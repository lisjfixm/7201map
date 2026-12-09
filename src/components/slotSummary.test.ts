import assert from 'node:assert/strict';
import test from 'node:test';
import {
  describeEmptySlot,
  describeSlotEntry,
  slotSummaryCaption,
  type SlotSummary,
} from './slotSummary.ts';
import type { LabSaveState } from '../data/puzzleEngine';
import type { SaveSlotEntry } from '../data/saveSlots';

function freshState(): LabSaveState {
  return {
    filesCollected: [],
    puzzlesSolved: [],
    puzzleStepProgress: {},
    e5BackupCable: false,
    gameLang: 'cn',
    heardMonologues: [],
  };
}

function entry(overrides: Partial<SaveSlotEntry> = {}): SaveSlotEntry {
  return {
    slotId: 0,
    label: '進度 A',
    updatedAt: new Date(2026, 11, 1, 13, 5).getTime(),
    state: freshState(),
    ...overrides,
  };
}

const TOTALS = { puzzlesTotal: 9, cluesTotal: 14 };

test('describeSlotEntry marks a persisted slot as filled and reads the timestamp', () => {
  const summary = describeSlotEntry(entry(), TOTALS);
  assert.equal(summary.occupancy, 'filled');
  assert.equal(summary.timestamp, '2026/12/01 13:05');
  assert.equal(summary.puzzleTotal, 9);
  assert.equal(summary.clueTotal, 14);
});

test('describeSlotEntry resolves the saved zone id, registered name and loop level', () => {
  const state: LabSaveState = { ...freshState(), loopLevel: 3, zoneId: 'Z22' };
  const summary = describeSlotEntry(entry({ state }), TOTALS);
  assert.equal(summary.zoneId, 'Z22');
  assert.equal(typeof summary.zoneName, 'string');
  assert.ok(summary.zoneName && summary.zoneName.length > 0);
  assert.equal(summary.loopLevel, 3);
});

test('describeSlotEntry degrades an unknown zone, illegal loop and missing counts to undefined / zero', () => {
  const state: LabSaveState = {
    ...freshState(),
    loopLevel: 9 as LabSaveState['loopLevel'],
    zoneId: 'Z99',
  };
  const summary = describeSlotEntry(entry({ state }), TOTALS);
  assert.equal(summary.zoneId, undefined);
  assert.equal(summary.zoneName, undefined);
  assert.equal(summary.loopLevel, undefined);
  assert.equal(summary.puzzleDone, 0);
  assert.equal(summary.clueDone, 0);
  assert.equal(summary.hasProgress, false);
});

test('describeSlotEntry flags recorded progress across puzzle, clue, monologue and inspection lists', () => {
  const withProgress: LabSaveState = {
    ...freshState(),
    puzzlesSolved: ['Z22'],
    filesCollected: ['DOC-01-DIARY'],
    heardMonologues: ['mono_01'],
    inspectedPropIds: ['prop-watch-z01'],
    inspectedCreatureIds: ['creature-muwen'],
  };
  const summary = describeSlotEntry(entry({ state: withProgress }), TOTALS);
  assert.equal(summary.hasProgress, true);
  assert.equal(summary.puzzleDone, 1);
  assert.equal(summary.clueDone, 1);
});

test('describeEmptySlot returns an empty placeholder with an em-dash timestamp', () => {
  const empty = describeEmptySlot(2);
  assert.equal(empty.occupancy, 'empty');
  assert.equal(empty.label, '存檔 3');
  assert.equal(empty.timestamp, '—');
  assert.equal(empty.hasProgress, false);
});

test('describeEmptySlot guards a non-integer slot id', () => {
  const empty = describeEmptySlot(-4);
  assert.equal(empty.label, '存檔 1');
});

test('slotSummaryCaption renders zone, loop and progress in Chinese', () => {
  const state: LabSaveState = { ...freshState(), loopLevel: 2, zoneId: 'Z22', puzzlesSolved: ['Z22'] };
  const summary = describeSlotEntry(entry({ state }), TOTALS);
  const caption = slotSummaryCaption(summary, 'cn');
  assert.ok(caption.includes('2026/12/01 13:05'));
  assert.ok(caption.includes('第 2 週目'));
  assert.ok(caption.includes('謎題 1/9'));
  assert.ok(caption.includes('卷宗 0/14'));
  assert.ok(caption.includes('Z22'));
});

test('slotSummaryCaption renders the English loop and progress labels', () => {
  const state: LabSaveState = { ...freshState(), loopLevel: 2, zoneId: 'Z22' };
  const summary = describeSlotEntry(entry({ state }), TOTALS);
  const caption = slotSummaryCaption(summary, 'en');
  assert.ok(caption.includes('2026/12/01 13:05'));
  assert.ok(caption.includes('Loop 2'));
  assert.ok(caption.includes('Puzzles 0/9'));
  assert.ok(caption.includes('Clues 0/14'));
});

test('slotSummaryCaption omits the head section when zone and loop are absent', () => {
  const summary = describeSlotEntry(entry(), TOTALS);
  const caption = slotSummaryCaption(summary, 'cn');
  assert.ok(caption.startsWith('2026/12/01 13:05 · 謎題 0/9'));
});

test('slotSummaryCaption for an empty slot returns the placeholder copy', () => {
  const empty: SlotSummary = describeEmptySlot(0);
  assert.equal(slotSummaryCaption(empty, 'cn'), '空槽位：可於此寫入新存檔。');
  assert.equal(slotSummaryCaption(empty, 'en'), 'Empty slot — start a new save here.');
});

test('slotSummaryCaption guards non-finite totals without producing NaN', () => {
  const summary = describeSlotEntry(entry());
  const caption = slotSummaryCaption(summary, 'cn');
  assert.ok(caption.includes('謎題 0/0'));
  assert.ok(!caption.includes('NaN'));
});
