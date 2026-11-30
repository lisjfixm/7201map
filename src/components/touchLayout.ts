/**
 * Pure layout detection for the first-person touch HUD.
 *
 * Kept separate from the React hook so the coarse-pointer / viewport-height
 * rules can be unit-tested without a DOM. The hook only wraps this function
 * with a resize/matchMedia listener.
 */

export interface TouchLayoutInput {
  /** Whether the primary pointer is coarse (touch / stylus). */
  coarse: boolean;
  /** Current viewport width in CSS pixels. */
  width: number;
  /** Current viewport height in CSS pixels. */
  height: number;
}

export interface TouchLayoutFlags {
  /** Show the touch-first control cluster instead of the desktop legend. */
  isTouchHud: boolean;
  /** Short landscape viewport (side-by-side thumbs get a compact gimbal). */
  isCompactLandscape: boolean;
  /** Portrait orientation (show the rotate-to-landscape hint). */
  isPortrait: boolean;
}

const SHORT_VIEWPORT_HEIGHT = 540;

/**
 * Derive the HUD layout flags from pointer type and viewport dimensions.
 *
 * A coarse pointer is the primary signal; a very short viewport is only a
 * fallback so a narrow desktop window does not flip into the touch HUD.
 */
export function detectTouchLayout({ coarse, width, height }: TouchLayoutInput): TouchLayoutFlags {
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    // Missing dimensions must not trip the short-viewport fallback; only a
    // coarse pointer counts as touch in this degenerate case.
    return { isTouchHud: Boolean(coarse), isCompactLandscape: false, isPortrait: false };
  }
  const isTouch = coarse || height <= SHORT_VIEWPORT_HEIGHT;
  const isCompactLandscape = width > height && height <= SHORT_VIEWPORT_HEIGHT;
  const isPortrait = width < height;
  return {
    isTouchHud: isTouch,
    isCompactLandscape,
    isPortrait,
  };
}
