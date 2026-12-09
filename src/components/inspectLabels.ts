/**
 * Pure bilingual label set for the shared inspection card.
 *
 * DOM-free and headless-testable: only the active language and the inspected
 * count / total drive the captions, so the card markup never branches on
 * raw strings.
 */

import type { GameLang } from '../data/puzzleEngine';

export interface InspectCardLabels {
  /** `Inspected n/total` caption under the title. */
  countCaption: string;
  /** Subtitle shown when the caller does not pass an explicit subtitle. */
  subtitleFallback: string;
  /** Accessible name for the close button. */
  closeAria: string;
}

/** Resolve the inspection card's static labels for the active language. */
export function getInspectCardLabels(
  lang: GameLang,
  inspectedCount: number,
  total: number,
): InspectCardLabels {
  const isEn = lang === 'en';
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  const safeCount = Number.isFinite(inspectedCount)
    ? Math.max(0, Math.min(Math.floor(inspectedCount), safeTotal))
    : 0;
  return {
    countCaption: isEn
      ? `Inspected ${safeCount}/${safeTotal}`
      : `已檢視 ${safeCount}/${safeTotal}`,
    subtitleFallback: isEn
      ? 'An object left behind in the facility.'
      : '設施內現場陳設檢視。',
    closeAria: isEn ? 'Close inspection' : '關閉檢視',
  };
}
