import { LOOP_FOG_PER_LEVEL } from '../three/zoneLighting';

/**
 * Pure formatting helpers for the audit modal: chase-loop fog density, ceiling
 * delta and related metadata captions. The fog increment reuses the shared
 * atmosphere constant from the three lighting layer instead of a duplicated
 * hard-coded drift value.
 */

/** Resolve the loop-scaled fog density for a base zone fog and loop level. */
export function computeLoopFogDensity(baseFog: number, loopLevel: number): number {
  const base = Number.isFinite(baseFog) ? baseFog : 0;
  const level =
    typeof loopLevel === 'number' && Number.isFinite(loopLevel)
      ? Math.max(1, Math.min(5, Math.trunc(loopLevel)))
      : 1;
  return base + (level - 1) * LOOP_FOG_PER_LEVEL;
}

/**
 * Format the loop fog density caption. A non-positive base fog renders as the
 * blueprint / hollow-layout marker instead of a numeric density.
 */
export function formatLoopFogDensity(baseFog: number, loopLevel: number): string {
  if (!(Number.isFinite(baseFog) && baseFog > 0)) return '0.000（藍圖模式）';
  return computeLoopFogDensity(baseFog, loopLevel).toFixed(3);
}

/** Format the ceiling-height delta, e.g. 1.4 -> "+1.4 m". */
export function formatCeilingDelta(delta: number): string {
  const value = Number.isFinite(delta) ? delta : 0;
  return `+${value.toFixed(1)} m`;
}
