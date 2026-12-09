/**
 * Pure helpers for reading the OS / browser `prefers-reduced-motion` state.
 * No three.js, no captured DOM globals, no renderer state; safe to unit-test
 * headless with plain object stubs.
 */

/** Media feature query matched by the SceneEngine for reduced-motion gating. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Read the `matches` flag off an unknown MediaQueryList-like object.
 * Returns false for null/undefined/non-object or a non-boolean flag; never
 * throws on an oddly shaped host object.
 */
export function resolveReducedMotionMatches(mediaQuery: unknown): boolean {
  if (!mediaQuery || typeof mediaQuery !== 'object') return false;
  const matches = (mediaQuery as { matches?: unknown }).matches;
  return matches === true;
}

/**
 * Resolve the reduced-motion MediaQueryList from an unknown window-like host.
 * Returns null when the host has no usable `matchMedia` function or the call
 * throws; callers must treat null as "reduced motion off, no listener attached".
 */
export function resolveReducedMotionMediaQuery(windowLike: unknown): MediaQueryList | null {
  if (!windowLike || typeof windowLike !== 'object') return null;
  const matchMedia = (windowLike as { matchMedia?: unknown }).matchMedia;
  if (typeof matchMedia !== 'function') return null;
  try {
    const mql = (matchMedia as (this: unknown, query: string) => unknown).call(
      windowLike,
      REDUCED_MOTION_QUERY,
    );
    if (!mql || typeof mql !== 'object') return null;
    return mql as MediaQueryList;
  } catch {
    return null;
  }
}
