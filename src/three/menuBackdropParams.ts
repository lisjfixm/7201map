import { getQualityProfile, type QualityPreset } from './qualityConfig';

/**
 * Pure motion parameters for the fixed-camera main-menu 3D backdrop.
 * All amplitudes carry hard bounds so the camera can never drift far from the
 * locked viewpoint, and reduced-motion collapses every animated channel to a
 * stable near-rest state.
 */
export interface MenuMotionParams {
  /** True when the caller / OS requested reduced motion. */
  reducedMotion: boolean;
  /** Max camera positional offset in meters (0..MAX_DRIFT). */
  driftAmplitude: number;
  /** Max look-at micro-sway angle in radians (0..MAX_SWAY). */
  swayAmplitude: number;
  /** Camera positional drift period in seconds. */
  driftPeriod: number;
  /** Hanging-object / look-at sway period in seconds. */
  swayPeriod: number;
  /** Dust mote count allocated to the backdrop Points cloud. */
  dustCount: number;
  /** Flickering tube brightness swing amplitude (0..1). */
  flickerAmplitude: number;
  /** Flickering tube resting brightness when steady (0..1). */
  flickerBase: number;
  /** Stable tube resting brightness (0..1). */
  stableBase: number;
  /** Mist plane opacity breathing amplitude (0..1). */
  mistBreathAmplitude: number;
}

/** Hard ceiling on camera positional drift (meters). */
export const MAX_DRIFT = 0.06;
/** Hard ceiling on look-at micro-sway (radians). */
export const MAX_SWAY = 0.028;

const DUST_BY_TIER: Record<number, number> = { 1: 64, 2: 112, 3: 168 };

function resolveDustCount(quality: QualityPreset, reducedMotion: boolean): number {
  const tier = getQualityProfile(quality).detailTier;
  const base = DUST_BY_TIER[tier] ?? DUST_BY_TIER[1];
  if (reducedMotion) return Math.max(12, Math.round(base * 0.3));
  return base;
}

/**
 * Resolve backdrop motion switches from quality tier and reduced-motion flag.
 * Pure: no DOM, no GL state, safe to unit-test headless.
 */
export function resolveMenuMotionParams(input: {
  reducedMotion: boolean;
  quality: QualityPreset;
}): MenuMotionParams {
  const reducedMotion = Boolean(input.reducedMotion);
  if (reducedMotion) {
    return {
      reducedMotion,
      driftAmplitude: 0,
      swayAmplitude: 0,
      driftPeriod: 11,
      swayPeriod: 7,
      dustCount: resolveDustCount(input.quality, true),
      flickerAmplitude: 0,
      flickerBase: 0.3,
      stableBase: 0.3,
      mistBreathAmplitude: 0,
    };
  }
  return {
    reducedMotion,
    driftAmplitude: MAX_DRIFT,
    swayAmplitude: MAX_SWAY,
    driftPeriod: 11,
    swayPeriod: 7,
    dustCount: resolveDustCount(input.quality, false),
    flickerAmplitude: 0.35,
    flickerBase: 0.55,
    stableBase: 0.32,
    mistBreathAmplitude: 0.25,
  };
}

function hasSafeElapsed(elapsedSec: number): boolean {
  return Number.isFinite(elapsedSec) && elapsedSec >= 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function safePeriod(period: number, fallback: number): number {
  return Number.isFinite(period) && period > 0 ? period : fallback;
}

function safePhase(phase: number): number {
  return Number.isFinite(phase) ? phase : 0;
}

/**
 * Compute the tiny periodic camera positional drift for one frame.
 * Returns offsets in meters, each bounded to [-driftAmplitude, driftAmplitude];
 * reduced-motion returns a zero vector.
 */
export function computeCameraDrift(
  elapsedSec: number,
  p: MenuMotionParams,
): { x: number; y: number; z: number } {
  if (!hasSafeElapsed(elapsedSec)) return { x: 0, y: 0, z: 0 };
  const t = elapsedSec;
  if (!Number.isFinite(p.driftAmplitude) || p.driftAmplitude <= 0) return { x: 0, y: 0, z: 0 };
  const a = Math.min(MAX_DRIFT, p.driftAmplitude);
  const period = safePeriod(p.driftPeriod, 11);
  const wx = (Math.PI * 2) / period;
  const wy = Math.PI / period;
  const x = a * Math.sin(t * wx);
  const y = a * 0.5 * Math.sin(t * wy + 1.3);
  const z = a * 0.7 * Math.cos(t * wx * 0.7);
  return {
    x: clamp(x, -a, a),
    y: clamp(y, -a, a),
    z: clamp(z, -a, a),
  };
}

/**
 * Compute one sway angle (radians) for a hanging pivot or the locked camera
 * look-at. Bounded to [-swayAmplitude, swayAmplitude]; reduced-motion returns 0.
 */
export function computeSwayAngle(elapsedSec: number, p: MenuMotionParams, phase: number): number {
  if (!hasSafeElapsed(elapsedSec)) return 0;
  const t = elapsedSec;
  if (!Number.isFinite(p.swayAmplitude) || p.swayAmplitude <= 0) return 0;
  const a = Math.min(MAX_SWAY, p.swayAmplitude);
  const period = safePeriod(p.swayPeriod, 7);
  const angle = a * Math.sin((t * Math.PI * 2) / period + safePhase(phase));
  return clamp(angle, -a, a);
}

/**
 * Compute a ceiling tube brightness for one frame, clamped to [0, 1].
 * `steady` tubes hold a low constant level; the flickering tube breathes and
 * jitters. Under reduced motion every tube converges to the same stable low
 * brightness.
 */
export function computeTubeIntensity(
  elapsedSec: number,
  p: MenuMotionParams,
  phase: number,
  steady: boolean,
): number {
  const safeBase = Number.isFinite(p.stableBase) ? clamp(p.stableBase, 0, 1) : 0.32;
  if (!hasSafeElapsed(elapsedSec)) return safeBase;
  const t = elapsedSec;
  if (p.reducedMotion) return safeBase;
  if (steady) return safeBase;

  const base = Number.isFinite(p.flickerBase) ? clamp(p.flickerBase, 0, 1) : 0;
  const amp = Number.isFinite(p.flickerAmplitude) ? clamp(p.flickerAmplitude, 0, 1) : 0;
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.7 + safePhase(phase));
  const jitter = Math.pow(0.5 + 0.5 * Math.sin(t * 11.3 + safePhase(phase) * 2), 2);
  const intensity = base + amp * (0.65 * breathe + 0.35 * jitter);
  return clamp(intensity, 0, 1);
}
