/**
 * Pure localized-text selection shared by inspection cards and the puzzle
 * dossier. No DOM or engine dependency; falls back to the Chinese copy when
 * the English variant is missing so an untranslated entry never renders blank.
 */

import type { GameLang } from '../data/puzzleEngine';

/**
 * Pick the variant for the active language. English mode returns the English
 * text when present, otherwise falls back to the Chinese original; Chinese
 * mode always shows the Chinese copy.
 */
export function pickLocalized(textCn: string, textEn: string | undefined, lang: GameLang): string {
  if (lang === 'en') return textEn ?? textCn;
  return textCn;
}

/**
 * Pick a material-card prompt with a two-tier English fallback: the card's own
 * English copy first, then the shared English material prompt table, then the
 * Chinese original. Chinese mode always shows the card's Chinese reference.
 */
export function pickMaterialPrompt(
  promptCn: string,
  promptEn: string | undefined,
  fallbackEn: string | undefined,
  lang: GameLang,
): string {
  if (lang === 'en') return promptEn ?? fallbackEn ?? promptCn;
  return promptCn;
}
