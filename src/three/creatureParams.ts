import { getQualityProfile, type QualityPreset } from './qualityConfig';
import type { CreatureKind } from './creatureShape';

/**
 * Pure motion parameters for the four procedural low-poly zone creatures.
 * Every amplitude carries a hard bound so idle animation can never swing the
 * silhouette far from its resting pose; reduced-motion collapses every
 * animated channel to a stable near-rest state. No DOM / GL state here so the
 * module stays headless-testable.
 */
export interface CreatureMotionParams {
  /** True when the caller / OS requested reduced motion. */
  reducedMotion: boolean;
  /** Max vertical body heave in meters (0..MAX_BREATH). */
  breathAmplitude: number;
  /** Max head / appendage micro-sway angle in radians (0..MAX_SWAY). */
  swayAmplitude: number;
  /** Detail budget: extra limb segments built per arm (1..3 by tier). */
  limbSegments: number;
  /** Base mist geometry opacity (0..1); 0 under reduced motion. */
  mistOpacity: number;
  /** Breath cycle frequency (Hz), per creature kind. */
  breathFreq: number;
  /** Appendage / head sway cycle frequency (Hz), per creature kind. */
  swayFreq: number;
}

/** Hard ceiling on idle body heave (meters). */
export const MAX_BREATH = 0.035;
/** Hard ceiling on head / appendage sway (radians). */
export const MAX_SWAY = 0.05;

/** Breath cycle frequency (Hz) — neutral fallback shared by every kind. */
export const BREATH_FREQ = 1.15;
/** Appendage sway cycle frequency (Hz) — neutral fallback shared by every kind. */
export const SWAY_FREQ = 0.42;

/**
 * Per-kind idle tempo: gaunt ear-creature breathes heavy and slow, the eye-creature twitches
 * faster, the nose-creature moves damp and sluggish, the mouth-creature stays broad and slow.
 */
const KIND_MOTION_FREQ: Record<CreatureKind, { breath: number; sway: number }> = {
  muwen: { breath: 1.0, sway: 0.36 },
  gongzhan: { breath: 1.38, sway: 0.64 },
  qixun: { breath: 0.9, sway: 0.3 },
  luoyu: { breath: 0.95, sway: 0.4 },
};

/**
 * Pure reduced-motion resolution: explicit flag wins, then the injected
 * matchMedia result, then false. No global `matchMedia` read here so the
 * resolver stays headless-testable; the engine wrapper keeps the global
 * fallback.
 */
export function resolveReducedMotionFlag(
  reducedMotion?: boolean,
  matchMedia?: { matches: boolean } | null,
): boolean {
  if (typeof reducedMotion === 'boolean') return reducedMotion;
  if (matchMedia) return Boolean(matchMedia.matches);
  return false;
}

/** Arm segment count follows the quality detail tier 1/2/3. */
const LIMB_SEGMENTS_BY_TIER: Record<number, number> = { 1: 1, 2: 2, 3: 3 };

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hasSafeElapsed(elapsedSec: number): boolean {
  return Number.isFinite(elapsedSec) && elapsedSec >= 0;
}

/**
 * Resolve creature motion switches from quality tier and reduced-motion flag.
 * Pure: no DOM, no GL state, safe to unit-test headless.
 */
export function resolveCreatureMotion(input: {
  reducedMotion: boolean;
  quality: QualityPreset;
  kind?: CreatureKind;
}): CreatureMotionParams {
  const reducedMotion = Boolean(input.reducedMotion);
  const tier = getQualityProfile(input.quality).detailTier;
  const limbSegments = LIMB_SEGMENTS_BY_TIER[tier] ?? LIMB_SEGMENTS_BY_TIER[1];
  const freq = (input.kind ? KIND_MOTION_FREQ[input.kind] : undefined) ?? KIND_MOTION_FREQ.muwen;

  if (reducedMotion) {
    return {
      reducedMotion,
      breathAmplitude: 0,
      swayAmplitude: 0,
      limbSegments,
      mistOpacity: 0,
      breathFreq: freq.breath,
      swayFreq: freq.sway,
    };
  }

  // High tiers breathe / sway a touch fuller, but never past the hard ceiling.
  const tierScale = tier / 3;
  return {
    reducedMotion,
    breathAmplitude: clamp(MAX_BREATH * tierScale, 0, MAX_BREATH),
    swayAmplitude: clamp(MAX_SWAY * tierScale, 0, MAX_SWAY),
    limbSegments,
    mistOpacity: 0.18,
    breathFreq: freq.breath,
    swayFreq: freq.sway,
  };
}

/**
 * Compute the tiny periodic body heave for one frame, in meters, bounded to
 * [-breathAmplitude, breathAmplitude]. Reduced-motion returns 0; non-finite
 * elapsed yields a zero safe frame.
 */
export function computeBreath(elapsedSec: number, p: CreatureMotionParams): number {
  if (!hasSafeElapsed(elapsedSec)) return 0;
  if (p.reducedMotion || !Number.isFinite(p.breathAmplitude) || p.breathAmplitude <= 0) return 0;
  const freq = Number.isFinite(p.breathFreq) && p.breathFreq > 0 ? p.breathFreq : BREATH_FREQ;
  const v = p.breathAmplitude * Math.sin(elapsedSec * freq);
  return clamp(v, -p.breathAmplitude, p.breathAmplitude);
}

/**
 * Compute one sway angle (radians) for the head or a swaying appendage,
 * bounded to [-swayAmplitude, swayAmplitude]. Reduced-motion returns 0;
 * non-finite elapsed yields a zero safe frame.
 */
export function computeSway(elapsedSec: number, p: CreatureMotionParams, phase: number): number {
  if (!hasSafeElapsed(elapsedSec)) return 0;
  if (p.reducedMotion || !Number.isFinite(p.swayAmplitude) || p.swayAmplitude <= 0) return 0;
  const safePhase = Number.isFinite(phase) ? phase : 0;
  const freq = Number.isFinite(p.swayFreq) && p.swayFreq > 0 ? p.swayFreq : SWAY_FREQ;
  const v = p.swayAmplitude * Math.sin(elapsedSec * freq + safePhase);
  return clamp(v, -p.swayAmplitude, p.swayAmplitude);
}
