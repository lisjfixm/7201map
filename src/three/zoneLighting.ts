/**
 * Pure zone → lighting lookup tables for the engine's practical fill lights.
 *
 * These mappings return plain hex numbers / multipliers with no renderer,
 * material or DOM dependency, so they can be unit-tested headless and shared
 * between the zone-build path and the adjacent-room promotion path.
 */

import type { ZoneId } from '../data/laboratoryData';

/** Core-chase zones: the raking fill leans a bruised brick red. */
const RAKE_RED_ZONES: ReadonlySet<ZoneId> = new Set(['Z18', 'Z19', 'Z27']);

/** Dorm / archive / ceremonial zones: the raking fill keeps a warm tungsten bounce. */
const RAKE_WARM_ZONES: ReadonlySet<ZoneId> = new Set([
  'Z01',
  'Z05',
  'Z06',
  'Z10',
  'Z22',
  'Z23',
  'Z28',
  'Z29',
]);

const RAKE_RED = 0xc26e60;
const RAKE_WARM = 0xd9b382;
const RAKE_COOL = 0xa9c0d1;

/**
 * Resolve the oblique raking spot color for a zone. Red chase zones take the
 * red cast, inhabited / archival zones take warm tungsten, everything else
 * keeps a cool concrete bounce.
 */
export function resolveRakeSpotColor(zoneId: ZoneId): number {
  if (RAKE_RED_ZONES.has(zoneId)) return RAKE_RED;
  if (RAKE_WARM_ZONES.has(zoneId)) return RAKE_WARM;
  return RAKE_COOL;
}

/**
 * Resolve the base IBL environment intensity before the quality multiplier is
 * applied. The blueprint overview carries the strongest ambient reflection;
 * the mirror / true-door ceremonial rooms keep a restrained 0.20; other
 * interior rooms sit at 0.13.
 */
export function resolveBaseEnvironmentIntensity(zoneId: ZoneId): number {
  if (zoneId === 'Z00') return 0.34;
  if (zoneId === 'Z21' || zoneId === 'Z29') return 0.2;
  return 0.13;
}

/** Practical bulkhead fixture atmosphere tone (mirrors the qualityConfig tone union). */
export type BulkheadPaletteTone = 'warm' | 'red' | 'cold';

/**
 * Per-tone practical bulkhead palette: volumetric cone hex, fill light hex,
 * floor-specular glint hex and fill light intensity. Plain numbers only.
 */
export interface BulkheadPalette {
  coneHex: number;
  lightHex: number;
  glintHex: number;
  lightIntensity: number;
}

const BULKHEAD_PALETTES: Record<BulkheadPaletteTone, BulkheadPalette> = {
  red: { coneHex: 0xd94436, lightHex: 0xd94436, glintHex: 0xff988c, lightIntensity: 1.45 },
  cold: { coneHex: 0x9ccae8, lightHex: 0x9cd0f2, glintHex: 0xbde4ff, lightIntensity: 1.75 },
  warm: { coneHex: 0xf5c87a, lightHex: 0xffbe66, glintHex: 0xf5d7a4, lightIntensity: 1.75 },
};

/**
 * Pure tone → practical bulkhead palette resolver. Unknown / nullish / non-string
 * tones degrade to the warm tungsten baseline; no renderer, material or DOM
 * dependency, so the palette can be exercised headless.
 */
export function resolveBulkheadPalette(
  tone: string | undefined | null,
): BulkheadPalette {
  const key: BulkheadPaletteTone = tone === 'red' || tone === 'cold' ? tone : 'warm';
  return BULKHEAD_PALETTES[key];
}

/** Per-loop fog density increment per extra chase loop. */
export const LOOP_FOG_PER_LEVEL = 0.0085;
/** Per-loop ambient intensity decrement per extra chase loop. */
export const LOOP_AMBIENT_PER_LEVEL = 0.018;
/** Ambient intensity floor so a looped room never drops to total darkness. */
export const LOOP_AMBIENT_FLOOR = 0.06;

/**
 * Pure scalar resolution for the chase-loop atmosphere: fog density climbs
 * with each extra loop while the ambient light eases down to a floor. The
 * engine owns the tint/colour lerp and fog object construction; this helper
 * only returns the plain numbers so the decision can be exercised headless.
 */
export function resolveLoopAtmosphereScalars(
  baseFogDensity: number,
  ambientIntensity: number,
  loopLevel: number,
): { fogDensity: number; ambientIntensity: number } {
  const baseFog = Number.isFinite(baseFogDensity) ? baseFogDensity : 0.05;
  const baseAmbient = Number.isFinite(ambientIntensity) ? ambientIntensity : 0.35;
  // Non-finite / non-integer loop levels degrade to loop 1; the value is
  // truncated to an integer before clamping, mirroring resolveLoopFogTintDrift.
  const level =
    typeof loopLevel === 'number' && Number.isFinite(loopLevel)
      ? Math.max(1, Math.min(5, Math.trunc(loopLevel)))
      : 1;
  const fogDensity = baseFog + (level - 1) * LOOP_FOG_PER_LEVEL;
  const ambientIntensityOut = Math.max(
    LOOP_AMBIENT_FLOOR,
    baseAmbient * 0.42 - (level - 1) * LOOP_AMBIENT_PER_LEVEL,
  );
  return { fogDensity, ambientIntensity: ambientIntensityOut };
}

/** Loop 3/4 drift target: a colder, desaturated blue-black haze. */
const LOOP_TINT_COLD = 0x0b121c;
/** Loop 5 drift target: a faintly warmer dusk-gold haze. */
const LOOP_TINT_DUSK = 0x1c1710;
/** Loop 3/4 lerp coefficient per extra chase loop above 2. */
const LOOP_TINT_COLD_PER_LEVEL = 0.16;
/** Loop 5 fixed lerp coefficient. */
const LOOP_TINT_DUSK_LERP = 0.24;

/**
 * Pure decision for the multi-loop fog tint drift. Returns the target hex and
 * lerp coefficient for the engine to apply against the zone's base fog color;
 * `null` target means no drift (loop 1/2). Non-finite, non-integer or
 * out-of-range inputs fall back to the no-drift baseline and never throw.
 */
export function resolveLoopFogTintDrift(
  loopLevel: number,
): { tintHex: number | null; tintLerp: number } {
  if (typeof loopLevel !== 'number' || !Number.isFinite(loopLevel)) {
    return { tintHex: null, tintLerp: 0 };
  }
  const level = Math.max(1, Math.min(5, Math.trunc(loopLevel)));
  if (level === 3 || level === 4) {
    return {
      tintHex: LOOP_TINT_COLD,
      tintLerp: LOOP_TINT_COLD_PER_LEVEL * (level - 2),
    };
  }
  if (level === 5) {
    return { tintHex: LOOP_TINT_DUSK, tintLerp: LOOP_TINT_DUSK_LERP };
  }
  return { tintHex: null, tintLerp: 0 };
}
