import type { ZoneId } from '../data/laboratoryData';

export type FootstepSurface =
  | 'concrete'
  | 'tile'
  | 'metal'
  | 'water'
  | 'wood'
  | 'rubber';

export interface FootstepCadence {
  strideMeters: number;
  minIntervalSec: number;
  normalizedIntensity: number;
}

export interface FootstepSynthInput {
  speed: number;
  surface: FootstepSurface;
  crouching: boolean;
  sprinting: boolean;
  stepIndex: number;
  lastVariantIndex?: number;
}

export interface FootstepSynthParams {
  surface: FootstepSurface;
  footSide: 'left' | 'right';
  variantIndex: number;
  velocityRatio: number;
  gain: number;
  thumpFreqStart: number;
  thumpFreqEnd: number;
  thumpDuration: number;
  scuffDuration: number;
  filterFreq: number;
  filterQ: number;
  accentFreq: number;
  accentGain: number;
  accentDecay: number;
}

export interface FootstepTrackerState {
  distanceAccum: number;
  cooldownSec: number;
  stepIndex: number;
  lastVariantIndex: number;
}

export interface FootstepTrackerStepInput {
  speed: number;
  distanceMoved: number;
  dt: number;
  crouching: boolean;
  sprinting: boolean;
  surface: FootstepSurface;
}

export interface FootstepTrackerStepResult {
  nextState: FootstepTrackerState;
  triggered: FootstepSynthParams | null;
}

export const MIN_FOOTSTEP_VELOCITY = 0.18;

const ZONE_DEFAULT_SURFACE: Record<ZoneId, FootstepSurface> = {
  Z00: 'concrete',
  Z01: 'tile',
  Z02: 'tile',
  Z03: 'tile',
  Z04: 'tile',
  Z05: 'tile',
  Z06: 'tile',
  Z07: 'metal',
  Z08: 'tile',
  Z09: 'tile',
  Z10: 'concrete',
  Z11: 'tile',
  Z12: 'concrete',
  Z13: 'concrete',
  Z14: 'metal',
  Z15: 'concrete',
  Z16: 'concrete',
  Z17: 'metal',
  Z18: 'concrete',
  Z19: 'concrete',
  Z20: 'concrete',
  Z21: 'tile',
  Z22: 'metal',
  Z23: 'wood',
  Z24: 'rubber',
  Z25: 'concrete',
  Z26: 'concrete',
  Z27: 'metal',
  Z28: 'wood',
  Z29: 'concrete',
  Z30: 'tile',
  Z31: 'tile',
  Z32: 'tile',
  Z35: 'rubber',
  Z38: 'concrete',
  Z40: 'concrete',
  Z43: 'tile',
};

interface SurfaceAcousticProfile {
  gainMul: number;
  thumpStart: [number, number];
  thumpEndRatio: number;
  thumpDur: number;
  scuffDur: number;
  filterFreq: [number, number];
  filterQ: number;
  accentFreq: [number, number];
  accentGain: number;
  accentDecay: number;
}

const SURFACE_PROFILES: Record<FootstepSurface, SurfaceAcousticProfile> = {
  concrete: {
    gainMul: 1.0,
    thumpStart: [66, 86],
    thumpEndRatio: 0.46,
    thumpDur: 0.095,
    scuffDur: 0.068,
    filterFreq: [760, 1180],
    filterQ: 1.15,
    accentFreq: [210, 320],
    accentGain: 0.22,
    accentDecay: 0.055,
  },
  tile: {
    gainMul: 1.04,
    thumpStart: [88, 114],
    thumpEndRatio: 0.48,
    thumpDur: 0.075,
    scuffDur: 0.05,
    filterFreq: [1350, 2150],
    filterQ: 1.7,
    accentFreq: [1850, 2700],
    accentGain: 0.42,
    accentDecay: 0.042,
  },
  metal: {
    gainMul: 1.12,
    thumpStart: [108, 146],
    thumpEndRatio: 0.56,
    thumpDur: 0.105,
    scuffDur: 0.075,
    filterFreq: [1700, 2850],
    filterQ: 3.1,
    accentFreq: [410, 690],
    accentGain: 0.58,
    accentDecay: 0.16,
  },
  water: {
    gainMul: 1.16,
    thumpStart: [58, 78],
    thumpEndRatio: 0.42,
    thumpDur: 0.09,
    scuffDur: 0.145,
    filterFreq: [980, 1920],
    filterQ: 2.1,
    accentFreq: [1250, 2400],
    accentGain: 0.65,
    accentDecay: 0.15,
  },
  wood: {
    gainMul: 1.05,
    thumpStart: [92, 122],
    thumpEndRatio: 0.52,
    thumpDur: 0.115,
    scuffDur: 0.058,
    filterFreq: [460, 740],
    filterQ: 1.85,
    accentFreq: [155, 235],
    accentGain: 0.52,
    accentDecay: 0.11,
  },
  rubber: {
    gainMul: 0.82,
    thumpStart: [50, 68],
    thumpEndRatio: 0.45,
    thumpDur: 0.088,
    scuffDur: 0.052,
    filterFreq: [320, 560],
    filterQ: 0.9,
    accentFreq: [110, 165],
    accentGain: 0.18,
    accentDecay: 0.06,
  },
};

export function getDefaultSurfaceForZone(zoneId: ZoneId): FootstepSurface {
  return ZONE_DEFAULT_SURFACE[zoneId] ?? 'concrete';
}

export function classifySurfaceType(
  rawTag: string | null | undefined,
  fallbackZoneId: ZoneId = 'Z01',
): FootstepSurface {
  if (!rawTag) return getDefaultSurfaceForZone(fallbackZoneId);
  const key = rawTag.toLowerCase();
  if (key.includes('water') || key.includes('puddle') || key.includes('wet')) return 'water';
  if (
    key.includes('metal') ||
    key.includes('steel') ||
    key.includes('grating') ||
    key.includes('stainless') ||
    key.includes('iron')
  ) {
    return 'metal';
  }
  if (key.includes('wood') || key.includes('timber') || key.includes('plank')) return 'wood';
  if (key.includes('rubber') || key.includes('foam') || key.includes('bio') || key.includes('matting')) {
    return 'rubber';
  }
  if (key.includes('tile') || key.includes('terrazzo') || key.includes('marble')) return 'tile';
  if (key.includes('concrete') || key.includes('epoxy') || key.includes('stone')) return 'concrete';
  return getDefaultSurfaceForZone(fallbackZoneId);
}

/**
 * Computes stride interval and normalized footstep intensity directly from actual movement velocity.
 */
export function computeFootstepCadence(
  speed: number,
  crouching: boolean,
  sprinting: boolean,
): FootstepCadence {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? Math.max(0, speed) : 0;
  // Velocity ratio mapped across crouch (~1.45), walk (~2.45), sprint (~3.9)
  const velocityRatio = Math.max(0, Math.min(1, safeSpeed / 3.9));

  const strideMeters = crouching
    ? 0.92
    : sprinting || safeSpeed >= 3.05
      ? 1.42
      : 1.14;

  // Prevent double-trigger bursts during sudden acceleration spikes
  const minIntervalSec = crouching
    ? 0.42
    : sprinting || safeSpeed >= 3.05
      ? 0.25
      : 0.33;

  const baseIntensity = 0.24 + velocityRatio * 0.72;
  const stanceMul = crouching ? 0.58 : sprinting ? 1.08 : 0.92;
  const normalizedIntensity = Math.max(0.16, Math.min(1.0, baseIntensity * stanceMul));

  return {
    strideMeters,
    minIntervalSec,
    normalizedIntensity,
  };
}

function lerpRange(range: [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/**
 * Generates randomized multi-layer procedural acoustic parameters for a single footstep.
 * Avoids repeating the same micro-variant back-to-back and applies subtle left/right foot offset.
 */
export function synthesizeFootstepParams(
  input: FootstepSynthInput,
  rng: () => number = Math.random,
): FootstepSynthParams {
  const profile = SURFACE_PROFILES[input.surface] ?? SURFACE_PROFILES.concrete;
  const cadence = computeFootstepCadence(input.speed, input.crouching, input.sprinting);
  const safeStepIndex =
    Number.isFinite(input.stepIndex) && Number.isInteger(input.stepIndex) && input.stepIndex >= 0
      ? input.stepIndex
      : 0;
  const footSide: 'left' | 'right' = safeStepIndex % 2 === 0 ? 'left' : 'right';

  // A corrupt injected rng must not leak NaN / Infinity or an out-of-range
  // sample into the pitch, gain, duration or variant choice. Non-finite samples
  // fall back to the neutral 0.5 draw; finite samples are clamped to [0, 1).
  const sample = (): number => {
    const raw = rng();
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0.5;
    return Math.min(1, Math.max(0, raw));
  };

  // Pick a randomized variant index (0..3) that avoids immediate repetition
  let variantIndex = Math.floor(sample() * 4) % 4;
  if (input.lastVariantIndex !== undefined && variantIndex === input.lastVariantIndex) {
    variantIndex = (variantIndex + 1 + Math.floor(sample() * 2)) % 4;
  }
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 3) {
    variantIndex = 0;
  }

  // Subtle left/right foot pitch asymmetry (~3%) plus per-step jitter
  const footPitchBias = footSide === 'left' ? 0.985 : 1.018;
  const variantPitchOffset = (variantIndex - 1.5) * 0.032;
  const velocityPitchBoost = 0.92 + cadence.normalizedIntensity * 0.16;
  const pitchMul = footPitchBias * (1 + variantPitchOffset) * velocityPitchBoost;

  const gainJitter = 0.9 + sample() * 0.2;
  const gain = Math.max(
    0.028,
    Math.min(0.18, (0.042 + cadence.normalizedIntensity * 0.095) * profile.gainMul * gainJitter),
  );

  const thumpFreqStart = lerpRange(profile.thumpStart, sample()) * pitchMul;
  const thumpFreqEnd = Math.max(24, thumpFreqStart * profile.thumpEndRatio);
  const filterFreq =
    lerpRange(profile.filterFreq, sample()) *
    (input.crouching ? 0.78 : 0.92 + cadence.normalizedIntensity * 0.24);
  const accentFreq = lerpRange(profile.accentFreq, sample()) * pitchMul;

  return {
    surface: input.surface,
    footSide,
    variantIndex,
    velocityRatio: Math.max(0, Math.min(1, (Number.isFinite(input.speed) && input.speed > 0 ? input.speed : 0) / 3.9)),
    gain,
    thumpFreqStart,
    thumpFreqEnd,
    thumpDuration: profile.thumpDur * (0.9 + sample() * 0.2),
    scuffDuration: profile.scuffDur * (0.88 + sample() * 0.24),
    filterFreq,
    filterQ: profile.filterQ * (0.9 + sample() * 0.2),
    accentFreq,
    accentGain: profile.accentGain * (0.75 + cadence.normalizedIntensity * 0.45),
    accentDecay: profile.accentDecay * (0.9 + sample() * 0.2),
  };
}

export function createFootstepTracker(): FootstepTrackerState {
  return {
    distanceAccum: 0,
    cooldownSec: 0,
    stepIndex: 0,
    lastVariantIndex: -1,
  };
}

/**
 * Pure velocity-driven footstep scheduler. Triggers only when real movement speed exceeds
 * `MIN_FOOTSTEP_VELOCITY` and distance/cooldown thresholds are reached.
 */
export function stepFootstepTracker(
  state: FootstepTrackerState,
  input: FootstepTrackerStepInput,
  rng: () => number = Math.random,
): FootstepTrackerStepResult {
  const safeDt = Number.isFinite(input.dt) && input.dt > 0 ? Math.max(0, Math.min(0.15, input.dt)) : 0;
  // Defensive state normalization: a corrupt accumulator / cooldown must not
  // leak NaN into the next stride, so treat non-finite carry-over as zero.
  const safeAccum = Number.isFinite(state.distanceAccum) && state.distanceAccum > 0 ? state.distanceAccum : 0;
  const safeCooldown = Number.isFinite(state.cooldownSec) && state.cooldownSec > 0 ? state.cooldownSec : 0;
  const nextCooldown = Math.max(0, safeCooldown - safeDt);
  const safeDistance = Number.isFinite(input.distanceMoved) && input.distanceMoved > 0 ? input.distanceMoved : 0;

  const safeSpeed = Number.isFinite(input.speed) && input.speed > 0 ? input.speed : 0;
  const safeStepIndex =
    Number.isFinite(state.stepIndex) && Number.isInteger(state.stepIndex) && state.stepIndex >= 0
      ? state.stepIndex
      : 0;
  // Variant index lives in [-1 (no previous), 0..3]; a corrupt carry-over
  // resets to the no-previous sentinel instead of persisting through strides.
  const safeLastVariant =
    Number.isInteger(state.lastVariantIndex) &&
    state.lastVariantIndex >= -1 &&
    state.lastVariantIndex <= 3
      ? state.lastVariantIndex
      : -1;

  if (safeSpeed < MIN_FOOTSTEP_VELOCITY || safeDistance <= 0.001) {
    // Gently decay partial stride when stopped so next movement starts crisp without stalling
    return {
      nextState: {
        ...state,
        distanceAccum: Math.max(0, safeAccum - safeDt * 0.8),
        cooldownSec: nextCooldown,
        lastVariantIndex: safeLastVariant,
      },
      triggered: null,
    };
  }

  const cadence = computeFootstepCadence(input.speed, input.crouching, input.sprinting);
  const nextDist = safeAccum + safeDistance;

  if (nextDist >= cadence.strideMeters && nextCooldown <= 0) {
    const params = synthesizeFootstepParams(
      {
        speed: input.speed,
        surface: input.surface,
        crouching: input.crouching,
        sprinting: input.sprinting,
        stepIndex: safeStepIndex,
        lastVariantIndex: safeLastVariant,
      },
      rng,
    );

    return {
      nextState: {
        distanceAccum: Math.max(0, nextDist - cadence.strideMeters),
        cooldownSec: cadence.minIntervalSec,
        stepIndex: safeStepIndex + 1,
        lastVariantIndex: params.variantIndex,
      },
      triggered: params,
    };
  }

  return {
    nextState: {
      ...state,
      distanceAccum: nextDist,
      cooldownSec: nextCooldown,
      lastVariantIndex: safeLastVariant,
    },
    triggered: null,
  };
}
