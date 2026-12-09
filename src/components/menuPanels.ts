/**
 * Pure UI state helpers for the boot main menu and its drawer/modal entries.
 * No DOM or React dependencies here so the rules can be exercised headless.
 */

/** Dock-side drawers / modals that enforce an open-at-a-time mutex. */
export type MenuPanelId = 'settings' | 'save' | 'puzzles' | 'materials' | 'audit';

/** Snapshot of the open flags owned by App.tsx. */
export interface PanelOpenStates {
  materialsOpen: boolean;
  auditOpen: boolean;
  puzzlesOpen: boolean;
  settingsOpen: boolean;
  saveOpen: boolean;
}

/** Every panel flag as a closed state. */
export function closedPanelState(): PanelOpenStates {
  return {
    materialsOpen: false,
    auditOpen: false,
    puzzlesOpen: false,
    settingsOpen: false,
    saveOpen: false,
  };
}

/**
 * Mutex state for opening a single drawer/modal: the target panel is open and
 * every other panel is closed. The puzzles/materials/audit toggles keep their
 * own toggle semantics at the call site; this helper only describes the
 * "open this panel" branch.
 */
export function openPanelState(target: MenuPanelId): PanelOpenStates {
  const next = closedPanelState();
  switch (target) {
    case 'settings':
      next.settingsOpen = true;
      break;
    case 'save':
      next.saveOpen = true;
      break;
    case 'puzzles':
      next.puzzlesOpen = true;
      break;
    case 'materials':
      next.materialsOpen = true;
      break;
    case 'audit':
      next.auditOpen = true;
      break;
  }
  return next;
}

/** True when any drawer/modal is currently open. */
export function isAnyPanelOpen(state: PanelOpenStates): boolean {
  return typeof state === 'object' && state !== null && Object.values(state).some(Boolean);
}

/** Secondary entry rendered in the main menu under the primary CTA. */
export interface MenuEntry {
  id: Extract<MenuPanelId, 'settings' | 'save'>;
  /** Visible button label. */
  label: string;
  /** Short supporting hint shown under the label. */
  hint: string;
  /** Accessible name for the button. */
  ariaLabel: string;
}

/** Main menu secondary entries, in display order. */
export const MENU_ENTRIES: MenuEntry[] = [
  {
    id: 'settings',
    label: '設定',
    hint: '畫質 · 音訊 · 操作',
    ariaLabel: '開啟遊戲設定',
  },
  {
    id: 'save',
    label: '存檔與進度',
    hint: '解謎 · 線索 · 存槽',
    ariaLabel: '開啟存檔與進度',
  },
];
