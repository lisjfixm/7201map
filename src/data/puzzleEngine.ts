import {
  CLUE_MAP,
  PUZZLE_DEFINITIONS,
  type PuzzleAnimType,
  type PuzzleId,
  type SoundCueType,
} from './puzzleData';
import { ZONE_MAP } from './laboratoryData';

export type GameLang = 'cn' | 'en';

export interface LabSaveState {
  filesCollected: string[];
  puzzlesSolved: PuzzleId[];
  puzzleStepProgress: Partial<Record<PuzzleId, string[]>>;
  e5BackupCable: boolean;
  /** Player interface / audio language preference */
  gameLang: GameLang;
  /** One-shot inner-monologue subtitles already shown this save */
  heardMonologues: string[];
  /** Optional saved loop (週目) level, 1..5; absent on legacy / fresh saves. */
  loopLevel?: number;
  /** Optional saved zone (room) id the player occupied; absent on legacy / fresh saves. */
  zoneId?: string;
  /** Optional list of inspectable prop ids already examined this save (count only). */
  inspectedPropIds?: string[];
  /** Optional list of inspected creature (aberration) ids this save (count only). */
  inspectedCreatureIds?: string[];
}

export interface PuzzleInteractionResult {
  nextState: LabSaveState;
  outcome: 'step' | 'solved' | 'error' | 'already_solved' | 'clue_collected' | 'locked';
  message: string;
  soundCue: SoundCueType;
  anim: PuzzleAnimType;
  lampColor: number;
  unlockedClueId?: string;
}

export interface MainlineEnhancementState {
  /** E1: Z07 keypad clues & multi-loop rules */
  e1CluesCollected: number;
  e1CluesTotal: number;
  e1Solved: boolean;
  e1OrderLocked: boolean;
  e1TimeLimitSec: number | null;
  /** E2: Z11 eyeball corridor power cut via Z24 */
  e2CorridorBypassed: boolean;
  /** E3: Z15 odor-masking fog boosted via Z26 */
  e3FogDurationSec: 8 | 12;
  e3FogColorHex: number;
  e3Enhanced: boolean;
  /** E4: Z18 hydraulic gate boosted via Z27 */
  e4GateChargeSec: 3.0 | 2.0;
  e4StaggerToleranceSec: 3.5 | 4.0;
  e4Enhanced: boolean;
  /** E5: Z19 chase terminal backup cable from Z24 */
  e5BackupCableReady: boolean;
  /** Z22 boiler outlet to Z06 unlocked */
  z22DoorUnlocked: boolean;
  /** Z29 true ending double door unlocked */
  z29TrueDoorUnlocked: boolean;
}

export const STORAGE_KEY = 'lab7201_save_v3';

export const LOOP_LEVEL_MIN = 1;
export const LOOP_LEVEL_MAX = 5;

/**
 * Coerce a raw loop (週目) level to the valid 1..5 integer range. Non-numbers,
 * non-integers and NaN fall back to the first loop; out-of-range values clamp
 * to the nearest bound. Keeps the persisted-save normalizer and the raw engine
 * entrypoints on the same gate.
 */
export function normalizeLoopLevel(level: unknown): number {
  if (typeof level !== 'number' || !Number.isInteger(level) || Number.isNaN(level)) {
    return LOOP_LEVEL_MIN;
  }
  return Math.min(LOOP_LEVEL_MAX, Math.max(LOOP_LEVEL_MIN, level));
}

function detectDefaultLang(): GameLang {
  if (typeof navigator === 'undefined' || !navigator.language) return 'cn';
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'cn';
}

export function createInitialSaveState(): LabSaveState {
  return {
    filesCollected: [],
    puzzlesSolved: [],
    puzzleStepProgress: {},
    e5BackupCable: false,
    gameLang: detectDefaultLang(),
    heardMonologues: [],
  };
}

/**
 * Validate a parsed save-state object and normalize it to a well-formed
 * `LabSaveState`. Unknown keys are dropped; malformed entries are filtered.
 * Used both by the legacy single-slot loader and the multi-slot store.
 */
/** Plain-string list: drop non-strings, stable dedupe (first occurrence wins). */
function normalizeStringList(raw: unknown): string[] {
  const rawEntries = Array.isArray(raw)
    ? raw.filter((id): id is string => typeof id === 'string')
    : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of rawEntries) {
    const id = entry.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Coerce an unknown persisted root to a plain record; arrays / scalars → {}. */
function plainRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function normalizeSaveState(parsed: unknown): LabSaveState {
  const source = plainRecord(parsed);

  // C1: validate each solved puzzle against the definition key set, then dedupe
  // with first occurrence winning (same stable policy as the other persisted
  // id lists) so a corrupt / hand-edited save cannot inflate the solved count.
  const validPuzzleIds = new Set<PuzzleId>(Object.keys(PUZZLE_DEFINITIONS) as PuzzleId[]);
  const solvedSeen = new Set<PuzzleId>();
  const puzzlesSolved = Array.isArray(source.puzzlesSolved)
    ? source.puzzlesSolved.filter((id): id is PuzzleId => {
        if (typeof id !== 'string' || !validPuzzleIds.has(id as PuzzleId) || solvedSeen.has(id as PuzzleId)) return false;
        solvedSeen.add(id as PuzzleId);
        return true;
      })
    : [];

  // C1: keep only array-valued step progress; drop malformed entries.
  const rawProgress = source.puzzleStepProgress;
  const puzzleStepProgress: LabSaveState['puzzleStepProgress'] = {};
  if (rawProgress && typeof rawProgress === 'object') {
    for (const [key, value] of Object.entries(rawProgress)) {
      if (validPuzzleIds.has(key as PuzzleId) && Array.isArray(value)) {
        puzzleStepProgress[key as PuzzleId] = value.filter((entry): entry is string => typeof entry === 'string');
      }
    }
  }

  // Keep only plain strings, then dedupe by id with first occurrence winning.
  // Unknown ids are preserved for forward compatibility: this list is never
  // validated against CLUE_MAP, so legacy saves carrying retired clue codes
  // stay intact.
  const filesCollected = normalizeStringList(source.filesCollected);
  const heardMonologues = normalizeStringList(source.heardMonologues);

  const loopLevel =
    typeof source.loopLevel === 'number' &&
    Number.isInteger(source.loopLevel) &&
    source.loopLevel >= 1 &&
    source.loopLevel <= 5
      ? source.loopLevel
      : undefined;

  // Zone id must resolve to a known zone; anything else (missing, non-string,
  // unknown code) is dropped rather than restored.
  const validZoneIds = new Set<string>(Object.keys(ZONE_MAP));
  const zoneId =
    typeof source.zoneId === 'string' && validZoneIds.has(source.zoneId)
      ? source.zoneId
      : undefined;

  // Inspection ids are a pure count: keep only an array of plain strings,
  // deduped; anything non-array is dropped rather than restored.
  const inspectedPropIds = Array.isArray(source.inspectedPropIds)
    ? normalizeStringList(source.inspectedPropIds)
    : undefined;
  const inspectedCreatureIds = Array.isArray(source.inspectedCreatureIds)
    ? normalizeStringList(source.inspectedCreatureIds)
    : undefined;

  return {
    filesCollected,
    puzzlesSolved,
    puzzleStepProgress,
    e5BackupCable: source.e5BackupCable === true,
    gameLang: source.gameLang === 'en' ? 'en' : 'cn',
    heardMonologues,
    ...(loopLevel !== undefined ? { loopLevel } : {}),
    ...(zoneId !== undefined ? { zoneId } : {}),
    ...(inspectedPropIds !== undefined ? { inspectedPropIds } : {}),
    ...(inspectedCreatureIds !== undefined ? { inspectedCreatureIds } : {}),
  };
}

export function loadSaveStateFromStorage(): LabSaveState {
  if (typeof window === 'undefined') return createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    return normalizeSaveState(JSON.parse(raw));
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: LabSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function collectClueDocument(state: LabSaveState, clueId: string): PuzzleInteractionResult {
  const doc = CLUE_MAP[clueId];
  if (!doc) {
    return {
      nextState: state,
      outcome: 'error',
      message: '找不到對應線索檔案。',
      soundCue: 'latch',
      anim: 'press',
      lampColor: 0x6b7280,
    };
  }

  const collected = Array.isArray(state.filesCollected) ? state.filesCollected : [];
  const already = collected.includes(clueId);
  const nextFiles = already ? collected : [...collected, clueId];
  const nextBackupCable = state.e5BackupCable || clueId === 'DOC-24-CABLE';

  return {
    nextState: {
      ...state,
      filesCollected: nextFiles,
      e5BackupCable: nextBackupCable,
    },
    outcome: 'clue_collected',
    message: already
      ? `已查閱線索：《${doc.title}》`
      : `已拾取線索：《${doc.title}》`,
    soundCue: clueId === 'DOC-24-CABLE' ? 'fuse' : 'chime',
    anim: 'slide',
    lampColor: 0xd4b072,
    unlockedClueId: clueId,
  };
}

/**
 * Whether every cross-room prerequisite clue for a puzzle has been collected.
 * Puzzles without `requiresClueIds` are always met.
 */
export function chainPrerequisitesMet(state: LabSaveState, puzzleId: PuzzleId): boolean {
  const def = PUZZLE_DEFINITIONS[puzzleId];
  if (!def) return false;
  const required = def.requiresClueIds ?? [];
  const collected = Array.isArray(state.filesCollected) ? state.filesCollected : [];
  return required.every((id) => collected.includes(id));
}

/**
 * Deterministic state-machine transition for all puzzle rooms (Z22–Z29 & Z07 E1).
 * Handles ordered validation, error feedback + reset, reward document auto-granting,
 * and mainline enhancement linkage (E1–E5).
 */
export function interactWithPuzzleNode(
  state: LabSaveState,
  puzzleId: PuzzleId,
  nodeId: string,
  loopLevel: number = 1,
): PuzzleInteractionResult {
  const normalizedLoopLevel = normalizeLoopLevel(loopLevel);
  const def = PUZZLE_DEFINITIONS[puzzleId];

  if (!def) {
    return {
      nextState: state,
      outcome: 'error',
      message: '無效的解謎定義。',
      soundCue: 'steam',
      anim: 'spring-back',
      lampColor: 0xe6352b,
    };
  }

  const nodeMeta = def.nodes.find((n) => n.nodeId === nodeId);

  if (!nodeMeta) {
    return {
      nextState: state,
      outcome: 'error',
      message: '無效的互動節點。',
      soundCue: 'steam',
      anim: 'spring-back',
      lampColor: 0xe6352b,
    };
  }

  const collected = Array.isArray(state.filesCollected) ? state.filesCollected : [];
  const solved = Array.isArray(state.puzzlesSolved) ? state.puzzlesSolved : [];
  // A corrupt in-memory state may carry a nullish / non-object progress record;
  // treat it as an empty record instead of dereferencing `state.puzzleStepProgress`.
  const progressRecord =
    state.puzzleStepProgress && typeof state.puzzleStepProgress === 'object'
      ? state.puzzleStepProgress
      : {};

  if (solved.includes(puzzleId)) {
    return {
      nextState: state,
      outcome: 'already_solved',
      message: `${def.title} 已完成解鎖。`,
      soundCue: 'chime',
      anim: nodeMeta.anim,
      lampColor: 0x4cc496,
    };
  }

  // Cross-room clue chain: blocked until prerequisite clues are collected.
  if (!chainPrerequisitesMet(state, puzzleId)) {
    const missing = (def.requiresClueIds ?? []).filter((id) => !collected.includes(id));
    const titles = missing.map((id) => CLUE_MAP[id]?.title ?? id).join('、');
    return {
      nextState: state,
      outcome: 'locked',
      message: `未解鎖：需先取得《${titles}》。`,
      soundCue: 'steam',
      anim: 'spring-back',
      lampColor: 0x6b7280,
    };
  }

  const rawSteps = progressRecord[puzzleId];
  const currentSteps: string[] = Array.isArray(rawSteps) ? rawSteps : [];
  const nextExpected = def.expectedSequence[currentSteps.length];

  // E1 Loop 1–2 allows any unentered segment in any order; Loop 3+ enforces strict dossier order!
  let isMatch = nodeId === nextExpected;
  if (puzzleId === 'Z07_E1' && normalizedLoopLevel < 3) {
    isMatch = def.expectedSequence.includes(nodeId) && !currentSteps.includes(nodeId);
  }

  if (!isMatch) {
    const resetProgress = { ...progressRecord, [puzzleId]: [] };
    const errorMsg = getErrorFeedbackMessage(puzzleId, nodeMeta.label);
    return {
      nextState: {
        ...state,
        puzzleStepProgress: resetProgress,
      },
      outcome: 'error',
      message: errorMsg,
      soundCue: puzzleId === 'Z22' || puzzleId === 'Z25' ? 'steam' : puzzleId === 'Z27' ? 'gear' : 'fuse',
      anim: 'spring-back',
      lampColor: 0xe6352b,
    };
  }

  const updatedSteps = [...currentSteps, nodeId];
  const isSolved = updatedSteps.length >= def.expectedSequence.length;

  const nextFiles = [...collected];
  let unlockedClueId: string | undefined;
  let nextBackupCable = state.e5BackupCable;

  if (isSolved) {
    // Auto-grant key reward documents/items unlocked by solving specific rooms
    const rewardGrantMap: Partial<Record<PuzzleId, string>> = {
      Z23: 'DOC-23-DOSSIER',
      Z24: 'DOC-24-CABLE',
      Z28: 'DOC-28-MANUSCRIPT',
    };
    const granted = rewardGrantMap[puzzleId];
    if (granted && !nextFiles.includes(granted)) {
      nextFiles.push(granted);
      unlockedClueId = granted;
    }
    if (puzzleId === 'Z24') {
      nextBackupCable = true;
    }
  }

  const nextState: LabSaveState = {
    ...state,
    filesCollected: nextFiles,
    puzzlesSolved: isSolved ? [...solved, puzzleId] : solved,
    puzzleStepProgress: {
      ...progressRecord,
      [puzzleId]: updatedSteps,
    },
    e5BackupCable: nextBackupCable,
  };

  if (isSolved) {
    return {
      nextState,
      outcome: 'solved',
      message: `解謎完成：${def.rewardLabel}`,
      soundCue: puzzleId === 'Z29' ? 'chime' : 'latch',
      anim: nodeMeta.anim,
      lampColor: puzzleId === 'Z23' || puzzleId === 'Z28' || puzzleId === 'Z29' ? 0xf5c87a : 0x4cc496,
      unlockedClueId,
    };
  }

  const stepMsg = getStepFeedbackMessage(puzzleId, nodeMeta.label, updatedSteps.length, def.expectedSequence.length);
  return {
    nextState,
    outcome: 'step',
    message: stepMsg,
    soundCue: nodeMeta.soundCue,
    anim: nodeMeta.anim,
    lampColor: puzzleId === 'Z29' ? 0xf2ede0 : 0x4cc496,
  };
}

function getStepFeedbackMessage(
  puzzleId: PuzzleId,
  label: string,
  step: number,
  total: number,
): string {
  switch (puzzleId) {
    case 'Z22':
      return `已開啟 ${label}，對應壓力表指針擺入綠區（${step}/${total}）。`;
    case 'Z23':
      return `已將 ${label} 滑入暗格凹槽，銅鎖輕響（${step}/${total}）。`;
    case 'Z24':
      return `已完成 ${label} 接線，回路指示燈亮起藍白（${step}/${total}）。`;
    case 'Z25':
      return `已操作 ${label}，氣味霧道開始分流（${step}/${total}）。`;
    case 'Z26':
      return `已量取 ${label}，攪拌錐液位穩定上升（${step}/${total}）。`;
    case 'Z27':
      return `已拉定位 ${label}，齒輪組咬合蓄壓中（${step}/${total}）。`;
    case 'Z28':
      return `已嵌入 ${label}，暗格銅鎖轉動一格（${step}/${total}）。`;
    case 'Z29': {
      const mem = ['「聽護」', '「看守」', '「留霧」', '「留縫」'][step - 1] ?? '';
      return `已喚醒 ${label}，浮現記憶片段${mem}（${step}/${total}）。`;
    }
    case 'Z07_E1':
      return `密碼輪盤已點亮第 ${step * 2 - 1}–${step * 2} 位（${step}/${total}）。`;
  }
}

function getErrorFeedbackMessage(puzzleId: PuzzleId, label: string): string {
  switch (puzzleId) {
    case 'Z22':
      return `順序錯誤（${label}）：閥門接口噴出白霧，壓力表指針抖動泛紅，已全滅重置。`;
    case 'Z23':
      return `順序錯誤（${label}）：暗格凹槽卡滯彈回，請依「紅 → 藍 → 黃」年份色條排列。`;
    case 'Z24':
      return `接線錯誤（${label}）：保險絲冒煙、斷路器扳柄彈回原位，請依序插妥保險絲與跳線。`;
    case 'Z25':
      return `支路順序錯誤（${label}）：霧氣驟然變稠轉褐，請先點燃左爐再啟動右霧機。`;
    case 'Z26':
      return `配比失誤（${label}）：液面轉為混濁褐色並已清空重置，請依「A×3 → B×2 → C×1」調配。`;
    case 'Z27':
      return `拉桿順序錯誤（${label}）：齒輪卡死、拉桿彈回原位，請依「下位 → 中位 → 上位」蓄壓。`;
    case 'Z28':
      return `徽章槽位錯誤（${label}）：銅鎖卡滯回彈，請依留言牆左至右剪影順序嵌入。`;
    case 'Z29':
      return `感官順序錯誤（${label}）：四座石雕燈號全數熄滅，請依「耳 → 眼 → 鼻 → 口」喚醒。`;
    case 'Z07_E1':
      return `段序鎖定錯誤（${label}）：密碼輪盤閃紅重置，三週目起須依 Z08 → Z09 → Z23 順序輸入。`;
  }
}

/**
 * Computes live E1–E5 mainline enhancement states & door unlock flags from current save state + loop level.
 */
export function getMainlineEnhancementState(
  state: LabSaveState,
  loopLevel: number,
): MainlineEnhancementState {
  const normalizedLoopLevel = normalizeLoopLevel(loopLevel);
  const e1ClueIds = PUZZLE_DEFINITIONS.Z07_E1.requiresClueIds ?? [];
  const collected = Array.isArray(state.filesCollected) ? state.filesCollected : [];
  const solved = Array.isArray(state.puzzlesSolved) ? state.puzzlesSolved : [];
  const e1CluesCollected = e1ClueIds.filter((id) => collected.includes(id)).length;
  const e2CorridorBypassed = solved.includes('Z24');
  const e3Enhanced = solved.includes('Z26');
  const e4Enhanced = solved.includes('Z27');
  const e5BackupCableReady = state.e5BackupCable || collected.includes('DOC-24-CABLE');

  return {
    e1CluesCollected,
    e1CluesTotal: e1ClueIds.length,
    e1Solved: solved.includes('Z07_E1'),
    e1OrderLocked: normalizedLoopLevel >= 3,
    e1TimeLimitSec: normalizedLoopLevel >= 4 ? 20 : null,
    e2CorridorBypassed,
    e3FogDurationSec: e3Enhanced ? 12 : 8,
    e3FogColorHex: e3Enhanced ? 0xbef2eb : 0xc7c29e,
    e3Enhanced,
    e4GateChargeSec: e4Enhanced ? 2.0 : 3.0,
    e4StaggerToleranceSec: e4Enhanced ? 4.0 : 3.5,
    e4Enhanced,
    e5BackupCableReady,
    z22DoorUnlocked: solved.includes('Z22'),
    z29TrueDoorUnlocked: solved.includes('Z29'),
  };
}
