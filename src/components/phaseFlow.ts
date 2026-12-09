/**
 * Boot phase state machine for the opening flow and the studio / play switch.
 *
 * Pure, three-free and DOM-free: no window, document, engine or React access
 * here, so the transition guard can be exercised headless in unit tests.
 *
 * Observed legal edges (mirror the `setScreen` call sites in App.tsx):
 * - menu    → loading   (beginLoading, MainMenu onStart)
 * - loading → wake      (enterWakeSequence, preload done / catch / skip)
 * - wake    → play      (handleWakeComplete, wake cutscene complete)
 * - play    → studio    (handleExitPlayMode, HUD exit)
 * - studio  → play      (handleEnterPlayMode, ControlDock enter)
 *
 * 現階段 App 不存在返回選單的邊：play／studio／wake／loading→menu 皆屬非法；
 * 死亡 sting（E1 計時逾時）只重置轉盤，真結局 sting（Z29 solved）只播短音，
 * 兩者都留在 play／studio，不觸發選單轉移。離開流程的唯一路徑是 WebGL
 * 初始化失敗時的瀏覽器重載退路，與狀態機無關。未來若加入返回選單流程，
 * 需同步更新此矩陣、對應純函式測試與 App 轉移站。
 *
 * Every other edge is illegal: the guard ignores the jump and keeps the
 * current phase instead of throwing.
 */

/** Boot phases owned by the App screen state. */
export type BootPhase = 'menu' | 'loading' | 'wake' | 'play' | 'studio';

/** All known boot phases, in opening-flow order. */
export const BOOT_PHASES: readonly BootPhase[] = ['menu', 'loading', 'wake', 'play', 'studio'];

/** Phase the app boots into. */
export const INITIAL_PHASE: BootPhase = 'menu';

/** Legal successor sets, indexed by current phase. */
const TRANSITION_MATRIX: Readonly<Record<BootPhase, ReadonlySet<BootPhase>>> = {
  menu: new Set<BootPhase>(['loading']),
  loading: new Set<BootPhase>(['wake']),
  wake: new Set<BootPhase>(['play']),
  play: new Set<BootPhase>(['studio']),
  studio: new Set<BootPhase>(['play']),
};

/** Type guard: true only for a known boot phase. Nullish, non-string and
 * unknown values return false instead of throwing. */
export function isBootPhase(value: unknown): value is BootPhase {
  return typeof value === 'string' && (BOOT_PHASES as readonly string[]).includes(value);
}

/** True when `to` is an allowed successor of `from`. Unknown, nullish or
 * non-string phases return false. */
export function canTransition(from: unknown, to: unknown): to is BootPhase {
  if (!isBootPhase(from) || !isBootPhase(to)) return false;
  return TRANSITION_MATRIX[from].has(to);
}

/**
 * Guarded transition: returns `to` when the edge is legal, otherwise keeps
 * the current phase unchanged. Never throws. An unknown / nullish current
 * phase falls back to {@link INITIAL_PHASE}.
 */
export function nextPhase(current: unknown, candidate: unknown): BootPhase {
  if (!isBootPhase(current)) return INITIAL_PHASE;
  if (canTransition(current, candidate)) return candidate;
  return current;
}

/** Phases that hold the first-person pointer lock (active play control). */
export function phaseHoldsPointerLock(phase: unknown): boolean {
  return phase === 'play';
}

/** Phases that accept the global keyboard shortcut set. Play and studio match
 * the early-return in the App keydown handler; menu / loading / wake do not. */
export function phaseAcceptsKeyboardInput(phase: unknown): boolean {
  return phase === 'play' || phase === 'studio';
}

/** Phases where the player has no direct control: boot menu, preload gate
 * and wake cutscene. First-person input should be released / suppressed. */
export function phaseIsCutsceneOrBoot(phase: unknown): boolean {
  return phase === 'menu' || phase === 'loading' || phase === 'wake';
}
