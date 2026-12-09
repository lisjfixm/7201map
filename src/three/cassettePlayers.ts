import * as THREE from 'three';
import type { ZoneId } from '../data/laboratoryData';
import type { GameLang } from '../data/puzzleEngine';
import type { CassetteTapeTarget } from './builders/types';

/**
 * Interactive cassette recorder (卡帶錄音機) system.
 *
 * Each recorder is a low-poly prop tagged with `userData.isCassettePlayer`. On
 * interact it toggles an HTMLAudioElement backed by an asset under
 * `public/assets/audio/`. Audio elements are kept in a per-URL lazy singleton
 * map and are stopped globally whenever the player leaves a zone.
 *
 * The tape is a one-shot voice memo: it does not loop. When it reaches the end
 * the target is released back to idle and the lamp/reels settle; the player
 * can press play again to replay it.
 */

const audioElements = new Map<string, HTMLAudioElement>();
const endedHandlers = new Map<string, () => void>();
/** Per-element `ended` listener references, kept so release can detach them. */
const endedListeners = new Map<string, () => void>();

/** Cassette element base volume. */
const CASSETTE_BASE_VOLUME = 0.66;
/** Master cassette volume multiplier (0..1). */
let cassetteMasterVolume = 1;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Current cassette master volume (0..1), exposed for tests / settings sync. */
export function getCassetteVolume(): number {
  return cassetteMasterVolume;
}

/** Set the cassette master volume (clamped 0..1) and reapply it to loaded tapes. */
export function setCassetteVolume(value: number): void {
  cassetteMasterVolume = clamp01(typeof value === 'number' && Number.isFinite(value) ? value : 1);
  for (const el of audioElements.values()) {
    el.volume = CASSETTE_BASE_VOLUME * cassetteMasterVolume;
  }
}

function resolveUrl(target: CassetteTapeTarget, lang: GameLang): string {
  if (lang === 'en' && target.audioUrlEn) return target.audioUrlEn;
  return target.audioUrl;
}

function getAudioElement(url: string): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let el = audioElements.get(url);
  if (!el) {
    el = new Audio(url);
    el.loop = false;
    el.volume = CASSETTE_BASE_VOLUME * cassetteMasterVolume;
    el.preload = 'auto';
    const onEnded = () => {
      endedHandlers.get(url)?.();
    };
    endedListeners.set(url, onEnded);
    el.addEventListener('ended', onEnded);
    audioElements.set(url, el);
  }
  return el;
}

export function playCassetteUrl(url: string, onEnded?: () => void): void {
  const el = getAudioElement(url);
  if (!el) return;
  if (onEnded) endedHandlers.set(url, onEnded);
  if (el.ended) el.currentTime = 0;
  void el.play().catch(() => {
    // Autoplay policies may block playback until a user gesture; the toggle
    // itself originates from a canvas click, so failures are non-fatal.
  });
}

export function stopCassetteUrl(url: string): void {
  const el = audioElements.get(url);
  endedHandlers.delete(url);
  if (!el) return;
  el.pause();
  el.currentTime = 0;
}

/** Stops every loaded cassette; called on zone transition / engine dispose. */
export function stopAllCassettes(): void {
  for (const el of audioElements.values()) {
    el.pause();
    el.currentTime = 0;
  }
  endedHandlers.clear();
}

/**
 * Explicit release of every cassette audio element (engine dispose).
 *
 * Stops playback and resets position, removes the `ended` listeners, and clears
 * both the handler and element maps; the elements themselves are handed to GC.
 * `stopAllCassettes()` keeps its pause-only semantics for zone transitions, so
 * its elements and listeners stay warm for the next replay.
 */
export function releaseAllCassettes(): void {
  for (const [url, el] of audioElements) {
    const listener = endedListeners.get(url);
    if (listener) el.removeEventListener('ended', listener);
    el.pause();
    el.currentTime = 0;
  }
  endedListeners.clear();
  endedHandlers.clear();
  audioElements.clear();
}

function enableInteractiveLayerRecursive(obj: THREE.Object3D): void {
  obj.layers.enable(1);
  obj.traverse((child) => {
    child.layers.enable(1);
  });
}

/**
 * Scans a built zone's scene graph for tagged cassette recorders, enables the
 * raycast interaction layer on their meshes, and resolves reel/lamp refs.
 */
export function registerCassettePlayers(
  zoneGroup: THREE.Group,
  zoneId: ZoneId,
): { cassettePlayers: CassetteTapeTarget[] } {
  zoneGroup.updateMatrixWorld(true);
  const cassettePlayers: CassetteTapeTarget[] = [];
  let index = 0;

  zoneGroup.traverse((obj) => {
    if (!(obj instanceof THREE.Group)) return;
    if (obj.userData.isCassettePlayer !== true) return;

    index += 1;
    const id = `cassette-${zoneId}-${index}`;
    const label =
      typeof obj.userData.cassetteLabel === 'string' ? obj.userData.cassetteLabel : '卡帶錄音機';
    const audioUrl =
      typeof obj.userData.cassetteAudioUrl === 'string' ? obj.userData.cassetteAudioUrl : '';
    const audioUrlEn =
      typeof obj.userData.cassetteAudioUrlEn === 'string'
        ? obj.userData.cassetteAudioUrlEn
        : undefined;

    enableInteractiveLayerRecursive(obj);

    cassettePlayers.push({
      id,
      label,
      group: obj,
      audioUrl,
      audioUrlEn,
      isPlaying: false,
      reelLeft: (obj.userData.reelLeft as THREE.Object3D | undefined) ?? null,
      reelRight: (obj.userData.reelRight as THREE.Object3D | undefined) ?? null,
      lampMaterial:
        (obj.userData.lampMaterial as THREE.MeshStandardMaterial | undefined) ?? undefined,
    });
  });

  return { cassettePlayers };
}

/** Reflects play/stop state on the recorder's status lamp. */
export function syncCassetteLamp(target: CassetteTapeTarget): void {
  if (!target.lampMaterial) return;
  target.lampMaterial.emissive.setHex(target.isPlaying ? 0x3fae62 : 0x162019);
  target.lampMaterial.emissiveIntensity = target.isPlaying ? 1.15 : 0.25;
}

/**
 * Toggles playback. Returns the next playing state. Lamp visuals and audio
 * are kept in sync regardless of which side triggered the toggle.
 */
export function toggleCassettePlayer(
  target: CassetteTapeTarget,
  lang: GameLang,
  onEnded?: () => void,
): boolean {
  target.isPlaying = !target.isPlaying;
  if (target.isPlaying) {
    playCassetteUrl(resolveUrl(target, lang), onEnded);
  } else {
    stopCassetteUrl(target.audioUrl);
    if (target.audioUrlEn) stopCassetteUrl(target.audioUrlEn);
  }
  syncCassetteLamp(target);
  return target.isPlaying;
}

/** Spins the visible tape reels while the recorder is playing. */
export function spinCassetteReels(target: CassetteTapeTarget, delta: number): void {
  if (!target.isPlaying) return;
  const safeDelta = Number.isFinite(delta) && delta > 0 ? delta : 0;
  if (safeDelta === 0) return;
  const speed = 2.6;
  if (target.reelLeft) target.reelLeft.rotation.z -= speed * safeDelta;
  if (target.reelRight) target.reelRight.rotation.z -= speed * safeDelta;
}
