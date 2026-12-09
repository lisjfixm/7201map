/**
 * Pure audit-prompt assembly for the specification / self-check modal.
 *
 * DOM-free and headless-testable: given a zone, its scale preset, the active
 * language and the user's inclusion flags, this module composes the English
 * generation prompt or the Chinese reference sheet. No renderer, storage or
 * global window access lives here.
 */

import type { GameLang } from './puzzleEngine';
import type { ZoneSpec } from './laboratoryData';
import type { ScalePresetSpec } from './scaleExpansionData';
import {
  MATERIAL_CARDS,
  MATERIAL_PROMPTS_EN,
  NEGATIVE_PROMPT_CN,
  NEGATIVE_PROMPT_EN,
  STYLE_LOCK_CN,
  STYLE_LOCK_EN,
  SUB_AREA_CONNECTION_PROMPT_EN,
} from './laboratoryData';

export interface AuditPromptOptions {
  zone: ZoneSpec;
  scaleSpec: ScalePresetSpec;
  lang: GameLang;
  /** Include the scale-preset expansion block (skipped for F0). */
  includeScale: boolean;
  /** User ticked the sub-area connection sentence. */
  includeSubConn: boolean;
  /** Connection camera forces the sub-area sentence on regardless of the tick. */
  autoSubConn: boolean;
  /** Include the zone's referenced material-card prompts. */
  includeMaterials: boolean;
}

function assembleEnglishPrompt(options: AuditPromptOptions): string {
  const { zone, scaleSpec, includeScale, includeSubConn, autoSubConn, includeMaterials } = options;
  const blocks: string[] = [STYLE_LOCK_EN, zone.promptEn];

  if (includeScale && scaleSpec.id !== 'F0' && scaleSpec.promptEn) {
    blocks.push(scaleSpec.promptEn);
  }
  if ((includeSubConn || autoSubConn) && (scaleSpec.id === 'B' || scaleSpec.id === 'C')) {
    blocks.push(SUB_AREA_CONNECTION_PROMPT_EN);
  }
  const materials = Array.isArray(zone.materials) ? zone.materials : [];
  if (includeMaterials && materials.length > 0) {
    const matPrompts = materials
      .map((mid) => MATERIAL_PROMPTS_EN[mid])
      .filter(Boolean)
      .join('\n\n');
    if (matPrompts) blocks.push(matPrompts);
  }
  blocks.push(`Negative prompt: ${NEGATIVE_PROMPT_EN}`);
  return blocks.join('\n\n');
}

function assembleChinesePrompt(options: AuditPromptOptions): string {
  const { zone, scaleSpec } = options;
  const matMaterials = Array.isArray(zone.materials) ? zone.materials : [];
  const matPromptsCn = matMaterials
    .map((mid) => MATERIAL_CARDS.find((m) => m.id === mid)?.promptCn)
    .filter(Boolean)
    .join('\n');

  const scaleHeaderCn =
    scaleSpec.id === 'F0'
      ? '規模設定：原版基準 F0（1× 面積）'
      : `規模設定：${scaleSpec.name}（${scaleSpec.areaLabel}、層高 +${scaleSpec.ceilingDelta.toFixed(1)} m、${scaleSpec.partitionLabel}、道具量 ${scaleSpec.propRangeLabel}）`;

  return [
    STYLE_LOCK_CN,
    scaleHeaderCn,
    zone.promptCn,
    matPromptsCn,
    NEGATIVE_PROMPT_CN,
  ].join('\n\n');
}

/** Compose the audit prompt for the active language and inclusion flags. */
export function assembleAuditPrompt(options: AuditPromptOptions): string {
  return options.lang === 'en'
    ? assembleEnglishPrompt(options)
    : assembleChinesePrompt(options);
}
