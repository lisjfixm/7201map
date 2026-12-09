/**
 * Three-free pure helpers for dialog focus trapping.
 *
 * No React hooks or browser globals are referenced here; the logic operates on
 * a minimal element-like contract so it can be exercised headless by the
 * component tests. The React hook (`useDialogFocus`) delegates its Tab
 * cycle decisions to these functions.
 */

/**
 * Minimal focusable element contract shared by the hook and the tests. Mirrors
 * the DOM surface the hook reads from the dialog subtree.
 */
export interface FocusableElementLike {
  /** Returns true when the named attribute is present (e.g. `disabled`). */
  hasAttribute(name: 'disabled'): boolean;
  /** Non-null when the element is rendered; null for `display:none` / hidden. */
  offsetParent: unknown;
  /** Programmatic focus entry point supplied by real DOM elements. */
  focus(): void;
}

/**
 * Focusability predicate for dialog focus candidates.
 *
 * An element counts as focusable when it is not disabled and it is rendered:
 * `offsetParent` is null for hidden elements and elements with
 * `display: none`, so those are excluded from the Tab order.
 */
export function isDialogFocusable<T extends FocusableElementLike>(
  el: T | null | undefined,
): boolean {
  // A nullish / non-object candidate (or one missing the attribute contract)
  // degrades to non-focusable instead of throwing on `hasAttribute`.
  if (!el || typeof el !== 'object' || typeof el.hasAttribute !== 'function') return false;
  return !el.hasAttribute('disabled') && el.offsetParent !== null;
}

/**
 * Filter a candidate list down to the elements that are actually focusable,
 * preserving DOM order. Disabled and hidden elements are dropped here.
 */
export function filterDialogFocusables<T extends FocusableElementLike>(
  items: readonly T[] | null | undefined,
): T[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isDialogFocusable);
}

/**
 * Resolve the Tab wrap-around target inside an open dialog.
 *
 * Normal forward / backward Tab movement between candidates is left to the
 * browser; this only returns a target when the focus trap must wrap:
 * - Shift+Tab while the first candidate is focused wraps to the last candidate.
 * - Plain Tab while the last candidate is focused wraps to the first candidate.
 *
 * @returns The element that should receive focus, or `null` when the browser
 *          default movement should proceed (empty list, single candidate, or
 *          focus is not at a boundary).
 */
export function resolveDialogTabTarget<T>(
  items: readonly T[] | null | undefined,
  current: T | null,
  shiftKey: boolean,
): T | null {
  if (!Array.isArray(items) || items.length === 0 || items.length === 1) return null;
  const first = items[0];
  const last = items[items.length - 1];
  if (shiftKey && current === first) return last;
  if (!shiftKey && current === last) return first;
  return null;
}

/**
 * Locate the index of the currently focused candidate, or `-1` when focus is
 * outside the list (including `null`). Exposed for callers that need to decide
 * boundary behavior together with {@link resolveDialogTabTarget}.
 */
export function indexOfFocusable<T>(
  items: readonly T[] | null | undefined,
  current: T | null,
): number {
  if (current === null || !Array.isArray(items)) return -1;
  return items.indexOf(current);
}
