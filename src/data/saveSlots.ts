/**
 * Multi-slot save store. The legacy single-slot loader (`puzzleEngine`) and
 * its `lab7201_save_v3` key keep working unchanged; this layer adds numbered
 * slots plus a one-way migration from the legacy save into slot 0.
 *
 * Persisted shape: `{ schemaVersion: 1, slots: SaveSlotEntry[] }`. Every entry
 * is validated on read; malformed slots are dropped rather than crashing.
 */

import {
  STORAGE_KEY,
  normalizeSaveState,
  type LabSaveState,
} from './puzzleEngine';

export const SLOTS_KEY = 'lab7201_slots_v1';

const SLOT_SCHEMA_VERSION = 1;

export interface SaveSlotEntry {
  slotId: number;
  label: string;
  updatedAt: number;
  state: LabSaveState;
}

interface SlotStore {
  schemaVersion: number;
  slots: SaveSlotEntry[];
}

function normalizeEntry(entry: unknown): SaveSlotEntry | null {
  if (!entry || typeof entry !== 'object') return null;
  const e = entry as Record<string, unknown>;
  if (
    typeof e.slotId !== 'number' ||
    !Number.isFinite(e.slotId) ||
    !Number.isInteger(e.slotId) ||
    e.slotId < 0
  )
    return null;
  const rawLabel = typeof e.label === 'string' ? e.label.trim() : '';
  const label = rawLabel || `存檔 ${e.slotId + 1}`;
  const updatedAt =
    typeof e.updatedAt === 'number' && Number.isFinite(e.updatedAt) ? e.updatedAt : Date.now();
  const state = normalizeSaveState(e.state);
  return { slotId: e.slotId, label, updatedAt, state };
}

function readStore(): SlotStore {
  const empty: SlotStore = { schemaVersion: SLOT_SCHEMA_VERSION, slots: [] };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(SLOTS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SlotStore>;
    if (!parsed || !Array.isArray(parsed.slots)) return empty;
    // A store from a newer / unknown schema version is rejected rather than
    // half-parsed: its entries may use a shape this build cannot validate.
    if (parsed.schemaVersion !== undefined && parsed.schemaVersion !== SLOT_SCHEMA_VERSION) {
      return empty;
    }
    // Deduplicate by slotId (last occurrence wins), then order the entries by
    // ascending id so the UI list is deterministic even when a hand-written or
    // legacy store repeats an id or stores them out of order.
    const byId = new Map<number, SaveSlotEntry>();
    for (const entry of parsed.slots) {
      const normalized = normalizeEntry(entry);
      if (normalized) byId.set(normalized.slotId, normalized);
    }
    const slots = [...byId.values()].sort((a, b) => a.slotId - b.slotId);
    return { schemaVersion: SLOT_SCHEMA_VERSION, slots };
  } catch {
    return empty;
  }
}

function writeStore(slots: SaveSlotEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SLOTS_KEY, JSON.stringify({ schemaVersion: SLOT_SCHEMA_VERSION, slots }));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

/** All persisted slots, validated in stored order. */
export function loadSaveSlots(): SaveSlotEntry[] {
  return readStore().slots;
}

/** Upsert a slot by `slotId`; duplicate ids overwrite the existing entry. Malformed entries are dropped rather than persisted. */
export function persistSaveSlot(entry: SaveSlotEntry): void {
  const normalized = normalizeEntry(entry);
  if (!normalized) return;
  const store = readStore();
  const idx = store.slots.findIndex((s) => s.slotId === normalized.slotId);
  if (idx >= 0) store.slots[idx] = normalized;
  else store.slots.push(normalized);
  writeStore(store.slots);
}

export function deleteSaveSlot(slotId: number): void {
  const store = readStore();
  writeStore(store.slots.filter((s) => s.slotId !== slotId));
}

/** Create the next numbered slot and persist it immediately. */
export function createSaveSlot(state: LabSaveState, label?: string): SaveSlotEntry {
  const slots = loadSaveSlots();
  const slotId = slots.reduce((max, s) => Math.max(max, s.slotId), -1) + 1;
  const entry: SaveSlotEntry = {
    slotId,
    label: typeof label === 'string' && label.trim() ? label.trim() : `存檔 ${slotId + 1}`,
    updatedAt: Date.now(),
    state: normalizeSaveState(state),
  };
  persistSaveSlot(entry);
  return entry;
}

/**
 * Import the legacy `lab7201_save_v3` save into slot 0. Only runs when the
 * slots store is empty; repeated calls return the existing store without
 * importing the legacy save a second time.
 */
export function migrateLegacySave(): SaveSlotEntry[] {
  const existing = loadSaveSlots();
  if (existing.length > 0) return existing;
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = normalizeSaveState(JSON.parse(raw));
    const entry: SaveSlotEntry = { slotId: 0, label: '舊存檔', updatedAt: Date.now(), state };
    persistSaveSlot(entry);
    return [entry];
  } catch {
    return [];
  }
}
