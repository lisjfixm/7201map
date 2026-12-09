/**
 * Pure crosshair / hover label formatters shared by the throttled center-screen
 * scan and the pointer-hover raycast path. No THREE, DOM, or renderer dependency;
 * these only turn an open/playing state and a target label into the localized
 * verb string shown in the HUD, so they can be exercised headless in tests.
 *
 * The verb always describes the *next* action (open door → "close", closed door
 * → "open"); the original engine wording is preserved verbatim. English verbs
 * route through `localizedText.pickLocalized`, so a missing English variant
 * falls back to the Chinese original instead of rendering a blank prompt.
 */

import type { GameLang } from '../data/puzzleEngine';
import { pickLocalized } from '../components/localizedText';

/** Build a localized `verb：label` prompt; English falls back to Chinese copy. */
function composeLabel(verbCn: string, verbEn: string | undefined, label: string, lang: GameLang): string {
  const verb = pickLocalized(verbCn, verbEn, lang);
  return `${verb}：${label}`;
}

/** Doorway label: open doors offer a close action, closed doors offer an open action. */
export function doorLabel(isOpen: boolean, label: string, lang: GameLang = 'cn'): string {
  return isOpen
    ? composeLabel('關閉門', 'Close door', label, lang)
    : composeLabel('開啟門', 'Open door', label, lang);
}

/** Archive cabinet label: open cabinets offer a collapse action, closed cabinets an expand action. */
export function cabinetLabel(isOpen: boolean, label: string, lang: GameLang = 'cn'): string {
  return isOpen
    ? composeLabel('關閉檔案櫃（收合抽屜）', 'Close cabinet', label, lang)
    : composeLabel('開啟檔案櫃（展開全部抽屜與卷宗）', 'Open cabinet', label, lang);
}

/** Cassette recorder label: playing tapes offer a stop action, stopped tapes a play action. */
export function cassetteLabel(isPlaying: boolean, label: string, lang: GameLang = 'cn'): string {
  return isPlaying
    ? composeLabel('停止卡帶', 'Stop tape', label, lang)
    : composeLabel('播放卡帶', 'Play tape', label, lang);
}

/** Pocket prop / zone aberration inspection label. */
export function inspectLabel(label: string, lang: GameLang = 'cn'): string {
  return composeLabel('檢視', 'Inspect', label, lang);
}
