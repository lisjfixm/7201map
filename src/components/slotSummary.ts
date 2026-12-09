/**
 * Pure display helpers for the multi-slot save drawer.
 *
 * DOM-free and headless-testable: these helpers turn a persisted
 * {@link SaveSlotEntry} (or a not-yet-occupied slot number) into the captions
 * shown beside it — occupancy state, saved zone, loop (週目) level and the
 * puzzle / clue progress counts. Persistence, read-time normalization and the
 * CLUE_MAP filtering live in the data layer and are intentionally untouched
 * here.
 */

import { ZONE_MAP, type ZoneId } from '../data/laboratoryData';
import type { LabSaveState } from '../data/puzzleEngine';
import type { SaveSlotEntry } from '../data/saveSlots';
import { resolveSavedZoneId } from './saveZone';
import { formatSaveTimestamp } from './saveFormat';
import { buildProgressRow } from './progress';

/** Occupancy of a displayed slot row. Persisted entries are `filled`; not-yet-used ids are `empty`. */
export type SlotOccupancy = 'empty' | 'filled';

/** Progress totals a row caption can render against. */
export interface SlotProgressTotals {
  puzzlesTotal: number;
  cluesTotal: number;
}

/** Normalized, display-ready snapshot of one save-slot row. */
export interface SlotSummary {
  occupancy: SlotOccupancy;
  /** Persisted slot label (empty slots fall back to the numbered default). */
  label: string;
  /** Formatted `YYYY/MM/DD HH:mm` caption; non-finite degrades to an em dash. */
  timestamp: string;
  /** Resolved saved zone id, or `undefined` when absent / illegal / unknown. */
  zoneId: ZoneId | undefined;
  /** Registered zone display name, or `undefined` when the zone cannot resolve. */
  zoneName: string | undefined;
  /** Saved loop level (1..5), or `undefined` when absent / out of range. */
  loopLevel: number | undefined;
  /** True when the persisted state carries any recorded progress at all. */
  hasProgress: boolean;
  puzzleDone: number;
  puzzleTotal: number;
  clueDone: number;
  clueTotal: number;
}

const LOOP_MIN = 1;
const LOOP_MAX = 5;

function safeCount(list: readonly string[] | undefined): number {
  return Array.isArray(list) ? list.length : 0;
}

function resolveLoopLevel(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || Number.isNaN(raw)) return undefined;
  if (raw < LOOP_MIN || raw > LOOP_MAX) return undefined;
  return raw;
}

function stateHasProgress(state: LabSaveState): boolean {
  return (
    safeCount(state.puzzlesSolved) > 0 ||
    safeCount(state.filesCollected) > 0 ||
    safeCount(state.heardMonologues) > 0 ||
    safeCount(state.inspectedPropIds) > 0 ||
    safeCount(state.inspectedCreatureIds) > 0
  );
}

/**
 * Describe a persisted slot entry. The totals default to 0 so a row without a
 * parent context still renders `0/0` instead of NaN; the progress row helper
 * clamps both sides.
 */
export function describeSlotEntry(
  entry: SaveSlotEntry,
  totals: SlotProgressTotals = { puzzlesTotal: 0, cluesTotal: 0 },
): SlotSummary {
  const zoneId = resolveSavedZoneId(entry.state.zoneId);
  const zoneName = zoneId ? ZONE_MAP[zoneId]?.name : undefined;
  const loopLevel = resolveLoopLevel(entry.state.loopLevel);
  const puzzleDone = safeCount(entry.state.puzzlesSolved);
  const clueDone = safeCount(entry.state.filesCollected);

  return {
    occupancy: 'filled',
    label: entry.label,
    timestamp: formatSaveTimestamp(entry.updatedAt),
    zoneId,
    zoneName,
    loopLevel,
    hasProgress: stateHasProgress(entry.state),
    puzzleDone,
    puzzleTotal: Math.max(0, Math.floor(totals.puzzlesTotal)),
    clueDone,
    clueTotal: Math.max(0, Math.floor(totals.cluesTotal)),
  };
}

/** Describe a not-yet-occupied slot row (no persisted entry behind it). */
export function describeEmptySlot(slotId: number): SlotSummary {
  const safeId = Number.isInteger(slotId) && slotId >= 0 ? slotId : 0;
  return {
    occupancy: 'empty',
    label: `存檔 ${safeId + 1}`,
    timestamp: '—',
    zoneId: undefined,
    zoneName: undefined,
    loopLevel: undefined,
    hasProgress: false,
    puzzleDone: 0,
    puzzleTotal: 0,
    clueDone: 0,
    clueTotal: 0,
  };
}

/**
 * Two-line summary caption for a filled slot: timestamp, zone, loop level,
 * then the puzzle / clue progress. Unknown zone and absent loop are omitted
 * rather than rendered as blank separators. Empty slots return the placeholder copy.
 */
export function slotSummaryCaption(summary: SlotSummary, lang: 'cn' | 'en' = 'cn'): string {
  if (summary.occupancy === 'empty') {
    return lang === 'en' ? 'Empty slot — start a new save here.' : '空槽位：可於此寫入新存檔。';
  }

  const headParts: string[] = [];
  if (summary.zoneName) headParts.push(summary.zoneName);
  if (summary.zoneId) headParts.push(summary.zoneId);
  if (summary.loopLevel !== undefined) {
    headParts.push(lang === 'en' ? `Loop ${summary.loopLevel}` : `第 ${summary.loopLevel} 週目`);
  }

  const puzzleRow = buildProgressRow(
    lang === 'en' ? 'Puzzles' : '謎題',
    summary.puzzleDone,
    summary.puzzleTotal,
  );
  const clueRow = buildProgressRow(
    lang === 'en' ? 'Clues' : '卷宗',
    summary.clueDone,
    summary.clueTotal,
  );
  const progressPart =
    lang === 'en'
      ? `${puzzleRow.label} ${puzzleRow.done}/${puzzleRow.total} · ${clueRow.label} ${clueRow.done}/${clueRow.total}`
      : `${puzzleRow.label} ${puzzleRow.done}/${puzzleRow.total} · ${clueRow.label} ${clueRow.done}/${clueRow.total}`;

  const head = headParts.join(' · ');
  const detail = head ? `${head} · ${progressPart}` : progressPart;
  return `${summary.timestamp} · ${detail}`;
}
