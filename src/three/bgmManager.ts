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

/** Zone theme → bed asset under `public/assets/audio/bgm/`. */
const THEME_FILE: Record<ThemeKey, string> = {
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

const STING_FILE = {
  death: '14_death_sting.m4a',
  trueEnding: '19_true_ending.m4a',
} as const;

const BGM_BASE = `${import.meta.env?.BASE_URL || '/'}assets/audio/bgm/`;
const TAPE_BASE = `${import.meta.env?.BASE_URL || '/'}assets/audio/`;

/** One-shot cassette recordings played from the Z30 recorder. */
const TAPE_FILES = ['tape_01_copy.m4a', 'tape_01_en_project_mirror.m4a'];

/** Every downloadable audio asset, used by the boot preloader. */
function allAudioUrls(): string[] {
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
    const settle = (index: number) => {
      if (done.has(index)) return;
      done.add(index);
      loaded += 1;
      report();
      finished += 1;
      if (finished === total) resolve();
    };
    urls.forEach((url, index) => {
      const el = new Audio();
      el.preload = 'auto';
      const onReady = () => settle(index);
      el.addEventListener('canplaythrough', onReady, { once: true });
      el.addEventListener('loadeddata', onReady, { once: true });
      el.addEventListener('error', () => settle(index), { once: true });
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

function themeForZone(zoneId: ZoneId): ThemeKey {
  if (zoneId === 'Z00') return 'title';
  if (EAR_ZONES.has(zoneId)) return 'ear';
  if (EYE_ZONES.has(zoneId)) return 'eye';
  if (NOSE_ZONES.has(zoneId)) return 'nose';
  if (MOUTH_ZONES.has(zoneId)) return 'mouth';
  if (SECURITY_ZONES.has(zoneId)) return 'security';
  if (STEALTH_ZONES.has(zoneId)) return 'stealth';
  return 'exploration';
}

const bedElements = new Map<ThemeKey, HTMLAudioElement>();
const stingElements = new Map<keyof typeof STING_FILE, HTMLAudioElement>();

let currentZone: ZoneId = 'Z00';
let currentState: BgmState = 'exploration';
let currentBedKey: ThemeKey | null = null;
let fadeTimers: ReturnType<typeof setTimeout>[] = [];

function getBedElement(key: ThemeKey): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let el = bedElements.get(key);
  if (!el) {
    el = new Audio(BGM_BASE + THEME_FILE[key]);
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
    el = new Audio(BGM_BASE + STING_FILE[kind]);
    el.loop = false;
    el.preload = 'auto';
    el.volume = 0;
    stingElements.set(kind, el);
  }
  return el;
}

function targetBedKey(): ThemeKey {
  if (currentState !== 'exploration') {
    // State tracks reuse the same key space as themes.
    return currentState;
  }
  return themeForZone(currentZone);
}

function fadeTo(el: HTMLAudioElement, target: number, seconds: number): void {
  const start = el.volume;
  const steps = Math.max(4, Math.ceil(seconds / 0.08));
  const stepVolume = (target - start) / steps;
  for (let i = 1; i <= steps; i += 1) {
    const timer = setTimeout(() => {
      el.volume = Math.max(0, Math.min(1, start + stepVolume * i));
    }, (seconds / steps) * i * 1000);
    fadeTimers.push(timer);
  }
}

function crossfadeToBed(key: ThemeKey): void {
  if (currentBedKey === key) return;

  const oldKey = currentBedKey;
  const oldEl = oldKey ? bedElements.get(oldKey) : null;
  const newEl = getBedElement(key);
  if (!newEl) return;

  currentBedKey = key;

  if (oldEl && oldEl !== newEl) {
    fadeTo(oldEl, 0, FADE_SECONDS);
    setTimeout(() => {
      oldEl.pause();
      oldEl.currentTime = 0;
    }, FADE_SECONDS * 1000);
  }

  if (newEl.paused) {
    if (newEl.ended) newEl.currentTime = 0;
    void newEl.play().catch(() => {
      // Autoplay blocked until a gesture; the next interaction retries.
    });
  }
  fadeTo(newEl, BED_VOLUME, FADE_SECONDS);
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
    .then(() => fadeTo(el, STING_VOLUME, 0.25))
    .catch(() => {
      // Autoplay blocked; non-fatal.
    });
}

/** Pause every bed and sting and reset to the title/exploration baseline. */
export function stopAllBgm(): void {
  for (const timer of fadeTimers) clearTimeout(timer);
  fadeTimers = [];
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
