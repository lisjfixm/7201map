import {
  NEGATIVE_PROMPT_EN,
  SCALE_PRESETS,
  STYLE_LOCK_EN,
  SUB_AREA_CONNECTION_PROMPT_EN,
} from '../data/globals';
import { MATERIAL_CARDS } from '../data/materials';
import type { ScalePresetId, ShotTypeId, ZoneSpec } from '../types';

export interface ScaledDimensions {
  width: number;
  depth: number;
  height: number;
  areaRatio: string;
  propTarget: string;
  subAreaSummary: string;
}

export function computeScaledDimensions(
  zone: ZoneSpec,
  scale: ScalePresetId
): ScaledDimensions {
  const preset = SCALE_PRESETS[scale];
  const base = zone.dimensions;

  if (scale === 'F0' || zone.id === 'Z00') {
    return {
      width: base.width,
      depth: base.depth,
      height: base.height,
      areaRatio: '1× F0',
      propTarget: zone.id === 'Z00' ? '無（藍圖線稿）' : '100–160 件',
      subAreaSummary: '單一區域',
    };
  }

  const width = base.isCorridor
    ? Number((base.width * preset.corridorWidthFactor).toFixed(1))
    : Number((base.width * preset.linearFactor).toFixed(1));
  const depth = Number((base.depth * preset.linearFactor).toFixed(1));
  const height = Number((base.height + preset.heightAdd).toFixed(1));

  const subAreaSummary =
    scale === 'A'
      ? '單一擴展區（不分區）'
      : scale === 'B'
        ? `2 子區（${zone.subAreasB[0].code} / ${zone.subAreasB[1].code}）`
        : `${zone.subAreasC.cells.length} 子區（${zone.subAreasC.cols}×${zone.subAreasC.rows} 網格）`;

  return {
    width,
    depth,
    height,
    areaRatio: preset.areaMultiplier,
    propTarget: preset.propTarget,
    subAreaSummary,
  };
}

export interface ComposePromptOptions {
  zone: ZoneSpec;
  shotId: ShotTypeId;
  scale: ScalePresetId;
  selectedMaterialIds: string[];
  includeStyleLock: boolean;
  includeNegative: boolean;
  includeSubAreaClause: boolean;
  customAtmosphereEn?: string;
  subAreaCode?: string;
}

export function composeEnglishPrompt(opts: ComposePromptOptions): string {
  const parts: string[] = [];

  if (opts.includeStyleLock && opts.zone.id !== 'Z00') {
    parts.push(STYLE_LOCK_EN);
  }

  parts.push(opts.zone.promptEn);

  const shot = opts.zone.shots.find((s) => s.id === opts.shotId);
  if (shot) {
    parts.push(`Camera & framing (${shot.id}): ${shot.framingEn}`);
  }

  if (opts.scale !== 'F0' && opts.zone.id !== 'Z00') {
    const preset = SCALE_PRESETS[opts.scale];
    const dims = computeScaledDimensions(opts.zone, opts.scale);
    const subTag = opts.subAreaCode ? ` Focus sub-area: ${opts.subAreaCode}.` : '';
    parts.push(
      `${preset.promptEn} Target scaled footprint: ${dims.width} m × ${dims.depth} m, ceiling ${dims.height} m.${subTag}`
    );
  }

  if (opts.includeSubAreaClause && (opts.scale === 'B' || opts.scale === 'C') && opts.shotId === 'connection') {
    parts.push(SUB_AREA_CONNECTION_PROMPT_EN);
  }

  if (opts.selectedMaterialIds.length > 0) {
    const cards = MATERIAL_CARDS.filter((m) => opts.selectedMaterialIds.includes(m.id));
    for (const card of cards) {
      parts.push(card.promptEn);
    }
  }

  if (opts.customAtmosphereEn && opts.customAtmosphereEn.trim()) {
    parts.push(`Additional lived-in wear & atmosphere: ${opts.customAtmosphereEn.trim()}`);
  }

  if (opts.includeNegative) {
    parts.push(`Negative prompt: ${NEGATIVE_PROMPT_EN}`);
  }

  return parts.join('\n\n');
}
