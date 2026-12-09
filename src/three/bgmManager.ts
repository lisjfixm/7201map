import type { ZoneId } from '../data/laboratoryData';

/**
 * Ambient background-music manager (BGM 氛圍音層).
 *
 * Two-layer design:
 * - A looping **bed** track chosen from the current zone theme and the player's
 *   active state (exploration / stealth / suspicion / chase). Zone themes map
 *   to the four distortion clusters, the security post and the title/exploration
 *   ambience; state tracks override the bed while a stealth or chase moment holds.
 * - One-shot **stings** (death, true ending) layer on top of the bed without
 *   stopping it.
 *
 * Audio elements are lazy singletons per URL, mirroring the cassette system. All
 * playback is guarded for SSR / WebGL-less hosts and fails silently when the
 * browser blocks autoplay before a user gesture.
 */

export type BgmState = 'exploration' | 'stealth' | 'suspicion' | 'chase';

type ThemeKey =
  | 'title'
  | 'exploration'
  | 'stealth'
  | 'suspicion'
  | 'chase'
  | 'ear'
  | 'eye'
  | 'nose'
  | 'mouth'
  | 'security';

const BED_VOLUME = 0.5;
const STING_VOLUME = 0.8;
const FADE_SECONDS = 0.8;

/**
 * Soft-loop seam window (seconds): the bed fades out over the last chunk of the
 * track and fades back in over the first chunk after the loop point resets, so
 * the raw `loop=true` seam click is masked without re-authoring the asset.
 */
const LOOP_FADE_WINDOW = 1.5;
/** Poll cadence for applying the soft-loop fade to the active bed. */
const LOOP_FADE_POLL_MS = 100;

/** Zone theme → bed asset under `public/assets/audio/bgm/`. Exported for pure-function tests. */
export const THEME_FILE: Record<ThemeKey, string> = {
  title: '01_title.m4a',
  exploration: '02_exploration.m4a',
  stealth: '03_stealth.m4a',
  suspicion: '04_suspicion.m4a',
  chase: '05_chase.m4a',
  ear: '06_ear_zone.m4a',
  eye: '07_eye_zone.m4a',
  nose: '08_nose_zone_A.m4a',
  mouth: '09_mouth_zone.m4a',
  security: '11_Z30_security_post.m4a',
};

export const STING_FILE = {
  death: '14_death_sting.m4a',
  trueEnding: '19_true_ending.m4a',
} as const;

const BGM_BASE = `${import.meta.env?.BASE_URL || '/'}assets/audio/bgm/`;
const TAPE_BASE = `${import.meta.env?.BASE_URL || '/'}assets/audio/`;

/** One-shot cassette recordings played from the Z30 recorder. Exported for tests. */
export const TAPE_FILES: readonly string[] = ['tape_01_copy.m4a', 'tape_01_en_project_mirror.m4a'];

/** Every downloadable audio asset, used by the boot preloader. */
export function allAudioUrls(): string[] {
  const themes = Object.values(THEME_FILE).map((f) => BGM_BASE + f);
  const stings = Object.values(STING_FILE).map((f) => BGM_BASE + f);
  const tapes = TAPE_FILES.map((f) => TAPE_BASE + f);
  return [...themes, ...stings, ...tapes];
}

export interface PreloadProgress {
  loaded: number;
  total: number;
}

/** Count of audio assets the boot preloader knows about (for tests / UI). */
export function getAudioAssetCount(): number {
  return allAudioUrls().length;
}

/**
 * Warm every audio element through the network cache. Missing / blocked files
 * still count as settled so the loader can never hang; the caller may skip
 * early and let the remainder finish in the background.
 */
export function preloadAllAudio(onProgress?: (p: PreloadProgress) => void): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const urls = allAudioUrls();
  const total = urls.length;
  const done = new Set<number>();
  let loaded = 0;
  const report = () => onProgress?.({ loaded, total });

  return new Promise((resolve) => {
    if (total === 0) {
      resolve();
      return;
    }
    let finished = 0;
    /** Per-element named handlers, kept so the settle path can detach them by reference. */
    const preloadListeners: Array<{
      el: HTMLAudioElement;
      onReady: () => void;
      onError: () => void;
    }> = [];
    /** Symmetrically remove all three preload listeners from one element. */
    const detachPreloadListeners = (entry: (typeof preloadListeners)[number]): void => {
      entry.el.removeEventListener('canplaythrough', entry.onReady);
      entry.el.removeEventListener('loadeddata', entry.onReady);
      entry.el.removeEventListener('error', entry.onError);
    };
    const settle = (index: number) => {
      if (done.has(index)) return;
      done.add(index);
      detachPreloadListeners(preloadListeners[index]);
      loaded += 1;
      report();
      finished += 1;
      if (finished === total) resolve();
    };
    urls.forEach((url, index) => {
      const el = new Audio();
      el.preload = 'auto';
      const onReady = () => settle(index);
      const onError = () => settle(index);
      preloadListeners[index] = { el, onReady, onError };
      el.addEventListener('canplaythrough', onReady, { once: true });
      el.addEventListener('loadeddata', onReady, { once: true });
      el.addEventListener('error', onError, { once: true });
      el.src = url;
    });
  });
}

/** Distortion cluster zone IDs (B2 ear / B3 eye / B4 nose / B5 mouth). */
const EAR_ZONES = new Set<ZoneId>(['Z07', 'Z08', 'Z09', 'Z10']);
const EYE_ZONES = new Set<ZoneId>(['Z11', 'Z12', 'Z13', 'Z14']);
const NOSE_ZONES = new Set<ZoneId>(['Z15', 'Z16', 'Z17']);
const MOUTH_ZONES = new Set<ZoneId>(['Z18', 'Z19', 'Z20']);
const SECURITY_ZONES = new Set<ZoneId>(['Z30', 'Z38']);
const STEALTH_ZONES = new Set<ZoneId>(['Z23', 'Z24', 'Z35', 'Z43']);

export function themeForZone(zoneId: ZoneId): ThemeKey {
  if (zoneId === 'Z00') return 'title';
  if (EAR_ZONES.has(zoneId)) return 'ear';
  if (EYE_ZONES.has(zoneId)) return 'eye';
  if (NOSE_ZONES.has(zoneId)) return 'nose';
  if (MOUTH_ZONES.has(zoneId)) return 'mouth';
  if (SECURITY_ZONES.has(zoneId)) return 'security';
  if (STEALTH_ZONES.has(zoneId)) return 'stealth';
  return 'exploration';
}

/**
 * Resolve the active bed key from zone + state. State tracks override the zone
 * theme while a stealth / suspicion / chase moment holds; exploration falls
 * back to the zone theme. Pure helper (no module state) for tests.
 */
export function resolveBedKey(zoneId: ZoneId, state: BgmState): ThemeKey {
  if (state !== 'exploration') return state;
  return themeForZone(zoneId);
}

/** Snapshot describing how the soft-loop fade should apply to the bed right now. */
export interface LoopFadeState {
  /** Bed volume ratio in 0..1 after the soft-loop fade; multiply by the base bed volume. */
  ratio: number;
  /** True while the playhead is inside the tail fade-out window before the loop point. */
  inTailWindow: boolean;
  /** Seconds remaining until the loop point; 0 when the position is unknown / neutral. */
  secondsToLoop: number;
}

/** Inputs for the pure soft-loop scheduler. */
export interface LoopFadeInput {
  /** Track duration in seconds. */
  duration: number;
  /** Current playhead position in seconds. */
  currentTime: number;
  /** Tail (and matching head) fade window in seconds. */
  tailWindow: number;
  /** Neutral bed volume ratio in 0..1 when no fade is applied. */
  baseRatio: number;
}

/**
 * Pure scheduler for the soft-loop seam fade.
 *
 * Given a track duration, the current playhead position and a tail fade window,
 * returns the bed volume ratio to apply now: a linear fade-out over the last
 * `tailWindow` seconds, and a linear fade-in over the same head window after
 * the loop point resets the playhead. Degenerate metadata (NaN / Infinity /
 * non-positive duration, non-finite or negative position) returns the neutral
 * base ratio without any fade, matching the plain `loop=true` fallback behaviour.
 */
export function loopFadeState(input: LoopFadeInput): LoopFadeState {
  const { duration, currentTime, tailWindow, baseRatio } = input;
  const neutral = (ratio: number): LoopFadeState => ({
    ratio: clamp01(ratio),
    inTailWindow: false,
    secondsToLoop: 0,
  });
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
    return neutral(baseRatio);
  }
  if (typeof currentTime !== 'number' || !Number.isFinite(currentTime) || currentTime < 0) {
    return neutral(baseRatio);
  }
  const base = typeof baseRatio === 'number' && Number.isFinite(baseRatio) ? baseRatio : 1;
  const windowSec =
    typeof tailWindow === 'number' && Number.isFinite(tailWindow) && tailWindow > 0
      ? Math.min(tailWindow, duration)
      : 0;
  if (windowSec === 0) return neutral(base);

  const t = Math.min(currentTime, duration);
  const secondsToLoop = Math.max(0, duration - t);

  // Tail fade-out wins if the playhead overlaps both ends on a very short track.
  if (secondsToLoop <= windowSec) {
    const p = clamp01(1 - secondsToLoop / windowSec);
    return { ratio: base * (1 - p), inTailWindow: true, secondsToLoop };
  }
  // Head fade-in right after the loop point resets the playhead.
  if (t <= windowSec) {
    const p = clamp01(t / windowSec);
    return { ratio: base * p, inTailWindow: false, secondsToLoop };
  }
  return { ratio: base, inTailWindow: false, secondsToLoop };
}

const bedElements = new Map<ThemeKey, HTMLAudioElement>();
const stingElements = new Map<keyof typeof STING_FILE, HTMLAudioElement>();

let currentZone: ZoneId = 'Z00';
let currentState: BgmState = 'exploration';
let currentBedKey: ThemeKey | null = null;

/** Master BGM volume multiplier (0..1) applied over the bed/sting base volumes. */
let bgmMasterVolume = 1;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Current BGM master volume (0..1), exposed for tests / settings sync. */
export function getBgmVolume(): number {
  return bgmMasterVolume;
}

/** Set the BGM master volume (clamped 0..1) and reapply it to loaded beds/stings. */
export function setBgmVolume(value: number): void {
  bgmMasterVolume = clamp01(typeof value === 'number' && Number.isFinite(value) ? value : 1);
  for (const el of bedElements.values()) el.volume = BED_VOLUME * bgmMasterVolume;
  for (const el of stingElements.values()) el.volume = STING_VOLUME * bgmMasterVolume;
}

/** Per-element pending fade ramps, so a newer ramp can cancel stale steps. */
const elementTimers = new Map<HTMLAudioElement, Set<ReturnType<typeof setTimeout>>>();
/** Per-bed deferred pause/reset timer (A1: guarded by current bed key). */
const bedPauseTimers = new Map<HTMLAudioElement, ReturnType<typeof setTimeout>>();
/** Per-bed soft-loop fade poller; cleared the same way as the other bed timers. */
const loopFadeTimers = new Map<HTMLAudioElement, ReturnType<typeof setInterval>>();

function clearElementTimers(el: HTMLAudioElement): void {
  const timers = elementTimers.get(el);
  if (timers) {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
}

function clearBedPauseTimer(el: HTMLAudioElement): void {
  const timer = bedPauseTimers.get(el);
  if (timer) {
    clearTimeout(timer);
    bedPauseTimers.delete(el);
  }
}

function stopLoopFade(el: HTMLAudioElement): void {
  const timer = loopFadeTimers.get(el);
  if (timer) {
    clearInterval(timer);
    loopFadeTimers.delete(el);
  }
}

/**
 * Apply the soft-loop fade to one bed. A pending crossfade ramp owns the
 * element's volume until it settles; missing / degenerate metadata falls back
 * to the plain `loop=true` behaviour (leave the existing volume untouched).
 */
function applyLoopFade(el: HTMLAudioElement): void {
  const pending = elementTimers.get(el);
  if (pending && pending.size > 0) return;
  if (!Number.isFinite(el.duration) || el.duration <= 0) return;
  const base = BED_VOLUME * bgmMasterVolume;
  const state = loopFadeState({
    duration: el.duration,
    currentTime: el.currentTime,
    tailWindow: LOOP_FADE_WINDOW,
    baseRatio: 1,
  });
  el.volume = base * state.ratio;
}

function startLoopFade(el: HTMLAudioElement): void {
  if (loopFadeTimers.has(el)) return;
  const timer = setInterval(() => applyLoopFade(el), LOOP_FADE_POLL_MS);
  loopFadeTimers.set(el, timer);
}

function getBedElement(key: ThemeKey): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let el = bedElements.get(key);
  if (!el) {
    el = new Audio(BGM_BASE + (THEME_FILE[key] ?? THEME_FILE.exploration));
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    bedElements.set(key, el);
  }
  return el;
}

function getStingElement(kind: keyof typeof STING_FILE): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let el = stingElements.get(kind);
  if (!el) {
    el = new Audio(BGM_BASE + (STING_FILE[kind] ?? STING_FILE.death));
    el.loop = false;
    el.preload = 'auto';
    el.volume = 0;
    stingElements.set(kind, el);
  }
  return el;
}

function targetBedKey(): ThemeKey {
  return resolveBedKey(currentZone, currentState);
}

function fadeTo(el: HTMLAudioElement, target: number, seconds: number): void {
  // B4: cancel any still-pending ramp on this element before starting a new one.
  clearElementTimers(el);
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0;
  const start = Number.isFinite(el.volume) ? el.volume : 0;
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const steps = Math.max(4, Math.ceil(safeSeconds / 0.08));
  const stepVolume = (safeTarget - start) / steps;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  for (let i = 1; i <= steps; i += 1) {
    const timer = setTimeout(() => {
      // B4: drop this step if a newer ramp already replaced the pending set.
      if (!elementTimers.get(el)?.has(timer)) return;
      el.volume = Math.max(0, Math.min(1, start + stepVolume * i));
      timers.delete(timer);
    }, (seconds / steps) * i * 1000);
    timers.add(timer);
  }
  elementTimers.set(el, timers);
}

function crossfadeToBed(key: ThemeKey): void {
  if (currentBedKey === key) return;

  const oldKey = currentBedKey;
  const oldEl = oldKey ? bedElements.get(oldKey) : null;
  const newEl = getBedElement(key);
  if (!newEl) return;

  currentBedKey = key;

  if (oldEl && oldEl !== newEl) {
    // B4: withdraw the old bed's pending ramp before fading it down.
    clearElementTimers(oldEl);
    clearBedPauseTimer(oldEl);
    stopLoopFade(oldEl);
    fadeTo(oldEl, 0, FADE_SECONDS);
    const pauseTimer = setTimeout(() => {
      bedPauseTimers.delete(oldEl);
      // A1: only pause/reset when this element is no longer the active bed.
      if (currentBedKey == null || bedElements.get(currentBedKey) !== oldEl) {
        oldEl.pause();
        oldEl.currentTime = 0;
      }
    }, FADE_SECONDS * 1000);
    bedPauseTimers.set(oldEl, pauseTimer);
  }

  // A1/B4: returning to a bed that faded out earlier — withdraw its stale
  // fade-down ramp and deferred pause before fading it back up.
  clearElementTimers(newEl);
  clearBedPauseTimer(newEl);

  if (newEl.paused) {
    if (newEl.ended) newEl.currentTime = 0;
    void newEl.play().catch(() => {
      // Autoplay blocked until a gesture; the next interaction retries.
    });
  }
  fadeTo(newEl, BED_VOLUME * bgmMasterVolume, FADE_SECONDS);
  startLoopFade(newEl);
}

/** Recompute the bed from the latest zone + state and crossfade if it changed. */
function refreshBed(): void {
  crossfadeToBed(targetBedKey());
}

/** Update the active zone theme (call on every zone change). */
export function setZoneBgm(zoneId: ZoneId): void {
  currentZone = zoneId;
  refreshBed();
}

/** Update the player state override; 'exploration' restores the zone theme. */
export function setStateBgm(state: BgmState): void {
  currentState = state;
  refreshBed();
}

/** Fire a one-shot sting over the current bed. */
export function playSting(kind: keyof typeof STING_FILE): void {
  const el = getStingElement(kind);
  if (!el) return;
  el.currentTime = 0;
  el.volume = 0;
  void el.play()
    .then(() => fadeTo(el, STING_VOLUME * bgmMasterVolume, 0.25))
    .catch(() => {
      // Autoplay blocked; non-fatal.
    });
}

/**
 * Suspend every bed and sting without tearing down the BGM baseline.
 *
 * Unlike `stopAllBgm`, the active bed key, zone and state are retained and
 * each element's playhead is preserved; pending fade ramps and the soft-loop
 * poller are withdrawn so they cannot advance audio while the tab is hidden.
 * The visible path deliberately does NOT call `play()` here: if the browser
 * has throttled playback, the next zone/state refresh or interaction retries
 * through the existing silent-catch `play()` path.
 */
export function pauseAllBgm(): void {
  for (const timers of elementTimers.values()) {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
  elementTimers.clear();
  for (const timer of bedPauseTimers.values()) clearTimeout(timer);
  bedPauseTimers.clear();
  for (const timer of loopFadeTimers.values()) clearInterval(timer);
  loopFadeTimers.clear();
  for (const el of bedElements.values()) el.pause();
  for (const el of stingElements.values()) el.pause();
}

/** Pause every bed and sting and reset to the title/exploration baseline. */
export function stopAllBgm(): void {
  for (const timers of elementTimers.values()) {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
  elementTimers.clear();
  for (const timer of bedPauseTimers.values()) clearTimeout(timer);
  bedPauseTimers.clear();
  for (const timer of loopFadeTimers.values()) clearInterval(timer);
  loopFadeTimers.clear();
  for (const el of bedElements.values()) {
    el.pause();
    el.currentTime = 0;
    el.volume = 0;
  }
  for (const el of stingElements.values()) {
    el.pause();
    el.currentTime = 0;
    el.volume = 0;
  }
  currentBedKey = null;
  currentState = 'exploration';
  currentZone = 'Z00';
}
