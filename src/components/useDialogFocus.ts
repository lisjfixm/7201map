import { useEffect, useRef } from 'react';

interface DialogFocusOptions {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Lightweight dialog focus management:
 * - moves focus into the dialog on open, restores it to the trigger on close
 * - keeps Tab cycling inside the dialog (no escape to the background control bar)
 * - provides an Esc fallback that calls onClose
 * Full focus trap / aria-roles are intentionally kept minimal per scope.
 */
export function useDialogFocus<T extends HTMLElement = HTMLDivElement>({ open, onClose }: DialogFocusOptions) {
  const rootRef = useRef<T | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  // Keep the latest onClose in a ref so the effect only depends on `open`,
  // avoiding focus theft when the parent passes an inline callback identity.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const root = rootRef.current;

    const getFocusables = () =>
      Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []).filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );

    const focusables = getFocusables();
    (focusables[0] ?? root)?.focus?.();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !root) return;
      const items = getFocusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    root?.addEventListener('keydown', onKeyDown);
    return () => {
      root?.removeEventListener('keydown', onKeyDown);
      restoreFocusRef.current?.focus?.();
    };
  }, [open]);

  return { rootRef };
}
