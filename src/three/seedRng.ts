/**
 * Pure deterministic seeded RNG (three-free, DOM-free, renderer-free).
 *
 * Same 32-bit LCG the procedural props / builders have always used; extracted
 * so the generator can be unit-tested headless without pulling in the Three
 * material library. No Object3D state, no global reads, no mutation of the
 * input seed.
 */

/** Hash any numeric seed into the unsigned 32-bit LCG state. */
function normalizeSeed(seed: number): number {
  return Number.isFinite(seed) ? seed >>> 0 : 0;
}

/**
 * Return a deterministic [0, 1) PRNG closure. Equal seeds produce equal
 * sequences; the closure does not escape its internal state.
 */
export function makeRng(seed: number): () => number {
  let s = normalizeSeed(seed);
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Clamp a finite shape dimension to [min, max]; ±Infinity snap to the rails, NaN falls back to min. */
export function clampDimension(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return value > 0 ? max : min;
  }
  return Math.max(min, Math.min(max, value));
}
