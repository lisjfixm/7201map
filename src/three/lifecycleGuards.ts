/**
 * Pure lifecycle decision guards for the engine / audio lifecycle.
 *
 * No `window`, `document`, audio element or renderer access lives here: every
 * helper takes plain (possibly degenerate) inputs and returns a boolean
 * decision, so the suspend / resume policy can be unit-tested headless and
 * shared between the engine loop and the BGM manager wiring.
 *
 * Degenerate / unknown inputs degrade to the safe neutral default without
 * throwing; a malformed signal must never leave audio stuck paused or skip an
 * input clear-out that the browser relied on.
 */

/**
 * True when the page tab is hidden and active playback (BGM bed, stings) and
 * held input should be suspended. Only an explicit `true` suspends; `false`,
 * `undefined`, `null`, strings and other non-boolean values read as
 * "still visible / keep playing" so a bad signal cannot strand playback in a
 * paused state.
 */
export function shouldSuspendPlaybackOnHidden(documentHidden: unknown): boolean {
  return documentHidden === true;
}

/**
 * True when the window has lost focus and held keys / virtual-move state must
 * be cleared so an alt-tab or focus loss cannot leave stuck input. Only an
 * explicit `true` clears; degenerate inputs fall back to `false`.
 */
export function shouldClearInputOnBlur(windowBlurred: unknown): boolean {
  return windowBlurred === true;
}

/**
 * Autoplay gesture gate: playback may start without a user gesture only when
 * the caller supplies an explicit, already-observed user-interaction flag.
 * Anything else (`undefined`, `null`, `false`, `0`, `''`, object …) returns
 * `false`, so the caller falls back to the silent `play()` rejection / retry
 * path instead of assuming a gesture exists.
 */
export function autoplayGestureGate(hasGesture: unknown): boolean {
  return hasGesture === true;
}

/**
 * Whether playback may be resumed immediately on becoming visible. The visible
 * path must NOT call `play()` by itself when no prior gesture exists, to avoid
 * tripping the browser autoplay block; in that case the next zone/state
 * refresh or interaction retries through the existing catch-and-retry path.
 */
export function shouldResumePlaybackOnVisible(visible: unknown, hasGesture: unknown): boolean {
  return visible === true && autoplayGestureGate(hasGesture);
}

/**
 * True while animation ticks (menu backdrop, camera drift) should advance.
 * Mirrors the hidden gate in the rAF loop: the backdrop tick is skipped while
 * the tab is hidden. Pure inverse of `shouldSuspendPlaybackOnHidden`.
 */
export function shouldAdvanceAnimation(documentHidden: unknown): boolean {
  return !shouldSuspendPlaybackOnHidden(documentHidden);
}
