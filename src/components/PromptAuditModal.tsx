import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHECKLIST_C_ITEMS,
  CHECKLIST_SCALE_ITEMS,
  MATERIAL_CARDS,
  MATERIAL_PROMPTS_EN,
  NEGATIVE_PROMPT_CN,
  NEGATIVE_PROMPT_EN,
  SCALE_ORDER,
  SCALE_PRESETS,
  STYLE_LOCK_CN,
  STYLE_LOCK_EN,
  SUB_AREA_CONNECTION_PROMPT_EN,
  ZONES,
  getZoneScaledMetrics,
  type CameraPresetSpec,
  type ScalePreset,
  type SubAreaSpec,
  type ZoneId,
  type ZoneSpec,
} from '../data/laboratoryData';
import { IconCheck, IconClose, IconCopy } from './Icons';
import { useDialogFocus } from './useDialogFocus';

interface PromptAuditModalProps {
  open: boolean;
  zone: ZoneSpec;
  scalePreset: ScalePreset;
  activeSubArea: SubAreaSpec | null;
  cameraMode: CameraPresetSpec['id'] | 'walk';
  loopLevel: number;
  onClose: () => void;
  onJumpZone: (id: ZoneId) => void;
  onSelectScale: (scale: ScalePreset) => void;
  onSelectSubArea: (sub: SubAreaSpec | null) => void;
}

export const PromptAuditModal: React.FC<PromptAuditModalProps> = ({
  open,
  zone,
  scalePreset,
  activeSubArea,
  cameraMode,
  loopLevel,
  onClose,
  onJumpZone,
  onSelectScale,
  onSelectSubArea,
}) => {
  const [tab, setTab] = useState<'prompt' | 'audit' | 'ledger'>('prompt');
  const [lang, setLang] = useState<'en' | 'cn'>('en');
  const [includeScale, setIncludeScale] = useState(true);
  const [includeSubConn, setIncludeSubConn] = useState(false);
  const [includeMaterials, setIncludeMaterials] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copyFail, setCopyFail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const { rootRef } = useDialogFocus<HTMLDivElement>({ open, onClose });

  // Clear the copy-feedback timer on unmount and reset state when the modal closes.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
      setCopied(false);
      setCopyFail(false);
      setTab('prompt');
      setLang('en');
      setIncludeScale(true);
      setIncludeSubConn(false);
      setIncludeMaterials(true);
    }
  }, [open]);

  const metrics = useMemo(() => getZoneScaledMetrics(zone, scalePreset), [zone, scalePreset]);
  const scaleSpec = SCALE_PRESETS[scalePreset];
  const autoSubConn = (scalePreset === 'B' || scalePreset === 'C') && cameraMode === 'connection';
  const effectiveSubConn = includeSubConn || autoSubConn;

  const composedPrompt = useMemo(() => {
    if (lang === 'en') {
      const blocks: string[] = [STYLE_LOCK_EN, zone.promptEn];

      if (includeScale && scalePreset !== 'F0' && scaleSpec.promptEn) {
        blocks.push(scaleSpec.promptEn);
      }
      if (effectiveSubConn && (scalePreset === 'B' || scalePreset === 'C')) {
        blocks.push(SUB_AREA_CONNECTION_PROMPT_EN);
      }
      if (includeMaterials && zone.materials.length > 0) {
        const matPrompts = zone.materials
          .map((mid) => MATERIAL_PROMPTS_EN[mid])
          .filter(Boolean)
          .join('\n\n');
        if (matPrompts) blocks.push(matPrompts);
      }
      blocks.push(`Negative prompt: ${NEGATIVE_PROMPT_EN}`);
      return blocks.join('\n\n');
    }

    const matPromptsCn = zone.materials
      .map((mid) => MATERIAL_CARDS.find((m) => m.id === mid)?.promptCn)
      .filter(Boolean)
      .join('\n');
    const scaleHeaderCn =
      scalePreset === 'F0'
        ? '規模設定：原版基準 F0（1× 面積）'
        : `規模設定：${scaleSpec.name}（${scaleSpec.areaLabel}、層高 +${scaleSpec.ceilingDelta.toFixed(1)} m、${scaleSpec.partitionLabel}、道具量 ${scaleSpec.propRangeLabel}）`;
    return `${STYLE_LOCK_CN}\n\n${scaleHeaderCn}\n\n${zone.promptCn}\n\n${matPromptsCn}\n\n${NEGATIVE_PROMPT_CN}`;
  }, [zone, lang, includeScale, scalePreset, scaleSpec, effectiveSubConn, includeMaterials]);

  if (!open) return null;

  const currentFog =
    zone.fogDensity > 0 ? (zone.fogDensity + (loopLevel - 1) * 0.0075).toFixed(3) : '0.000（藍圖模式）';

  const checklistTotal =
    scalePreset === 'F0'
      ? CHECKLIST_C_ITEMS.length
      : CHECKLIST_C_ITEMS.length + CHECKLIST_SCALE_ITEMS.length;

  const handleCopy = async () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    try {
      await navigator.clipboard.writeText(composedPrompt);
      setCopied(true);
      setCopyFail(false);
    } catch {
      setCopied(false);
      setCopyFail(true);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      setCopyFail(false);
      copyTimerRef.current = null;
    }, 1600);
  };

  return (
    <div
      ref={rootRef}
      onClick={onClose}
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="建築規格與自檢總表"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90dvh] sm:max-h-[86vh] studio-panel border border-white/[0.11] rounded-lg flex flex-col overflow-hidden animate-panel-reveal"
      >
        {/* Editorial Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-white/[0.08]">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6] truncate">
              {zone.id} {zone.name}
            </h2>
            <span className="text-xs font-mono-tabular text-[#8bc9b5] shrink-0">
              {scaleSpec.shortLabel} · {scaleSpec.areaLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-0.5 bg-black/35 p-0.5 rounded-md border border-white/[0.07]">
              <span className="text-[11px] text-[#8a939e] px-1.5">規模</span>
              {SCALE_ORDER.map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onSelectScale(sc)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                    scalePreset === sc
                      ? 'bg-[#2a5448] text-white font-medium'
                      : 'text-[#8a939e] hover:text-white'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉檢核視窗"
              className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
            >
              <IconClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hairline Underline Navigation */}
        <div className="flex items-center gap-6 px-5 border-b border-white/[0.08] bg-black/20 overflow-x-auto">
          {(
            [
              ['prompt', '英文提示詞組合'],
              ['audit', 'C 清單與擴版自檢'],
              ['ledger', `全設施總表（${ZONES.length} 區）`],
            ] as const
          ).map(([key, label]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`relative py-3 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'text-[#f2f3f4] font-medium' : 'text-[#8a939e] hover:text-[#d5dae0]'
                }`}
              >
                {label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#7cc4ab]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto thin-scroll flex-1 space-y-6">
          {tab === 'prompt' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-0.5 bg-black/35 p-0.5 rounded-md border border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                        lang === 'en'
                          ? 'bg-white/[0.12] text-white font-medium'
                          : 'text-[#8a939e] hover:text-white'
                      }`}
                    >
                      英文出圖組合
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('cn')}
                      className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                        lang === 'cn'
                          ? 'bg-white/[0.12] text-white font-medium'
                          : 'text-[#8a939e] hover:text-white'
                      }`}
                    >
                      中文規格對照
                    </button>
                  </div>

                  {lang === 'en' && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#c5cbd3]">
                      {scalePreset !== 'F0' && (
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={includeScale}
                            onChange={(e) => setIncludeScale(e.target.checked)}
                            className="accent-[#5fa38d]"
                          />
                          <span>附加 {scalePreset} 擴版詞</span>
                        </label>
                      )}
                      {(scalePreset === 'B' || scalePreset === 'C') && (
                        <label className={`flex items-center gap-1.5 select-none ${autoSubConn ? 'opacity-70' : 'cursor-pointer'}`}>
                          <input
                            type="checkbox"
                            checked={effectiveSubConn}
                            disabled={autoSubConn}
                            onChange={(e) => setIncludeSubConn(e.target.checked)}
                            className="accent-[#5fa38d]"
                          />
                          <span>附加子區連接句{autoSubConn && '（連接鏡頭自動附加）'}</span>
                        </label>
                      )}
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeMaterials}
                          onChange={(e) => setIncludeMaterials(e.target.checked)}
                          className="accent-[#5fa38d]"
                        />
                        <span>含引用材質卡（{zone.materials.join(' / ')}）</span>
                      </label>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer shrink-0 ${
                    copyFail
                      ? 'bg-[#3a1d1b] hover:bg-[#4a2522] text-[#f5c2be]'
                      : 'bg-[#1e352e] hover:bg-[#28473e] text-[#e7f7f1]'
                  }`}
                >
                  {copied ? (
                    <IconCheck className="w-3.5 h-3.5 text-[#8bc9b5]" />
                  ) : copyFail ? (
                    <IconClose className="w-3.5 h-3.5 text-[#e07a74]" />
                  ) : (
                    <IconCopy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? '已複製至剪貼簿' : copyFail ? '複製失敗' : '複製整段提示詞'}</span>
                </button>
              </div>

              <div className="text-[11px] text-[#8a939e] pb-2 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                <span>
                  結構：全局風格鎖 ＋ {zone.id} 場景提示詞
                  {scalePreset !== 'F0' && includeScale ? ` ＋ Scale ${scalePreset} 擴版詞` : ''}
                  {effectiveSubConn && (scalePreset === 'B' || scalePreset === 'C') ? ' ＋ 子區連接句' : ''}
                  {includeMaterials ? ` ＋ 材質卡（${zone.materials.join('／')}）` : ''} ＋ 負面提示詞
                </span>
                <span className="font-mono-tabular text-[#8bc9b5]">
                  {metrics.displayDims} · {metrics.propCount} 件
                </span>
              </div>

              <pre className="text-xs text-[#d5dae0] bg-black/40 border border-white/[0.07] rounded-md p-4 whitespace-pre-wrap leading-relaxed font-sans select-text">
                {composedPrompt}
              </pre>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-6">
              {/* Airy Unboxed Metadata Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-white/[0.08] text-xs">
                <div>
                  <div className="text-[11px] text-[#8a939e]">樓層與規模版本</div>
                  <div className="text-[#eceef0] font-medium mt-1.5">
                    {zone.floorLabel} · {scaleSpec.name}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#8a939e]">
                    當前尺寸（層高 +{scaleSpec.ceilingDelta.toFixed(1)} m）
                  </div>
                  <div className="text-[#eceef0] font-mono-tabular mt-1.5">{metrics.displayDims}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#8a939e]">當前霧濃度（第 {loopLevel} 週目）</div>
                  <div className="text-[#eceef0] font-mono-tabular mt-1.5">{currentFog}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#8a939e]">
                    可辨識道具量（標準 {metrics.propRangeLabel}）
                  </div>
                  <div className="text-[#8bc9b5] font-mono-tabular mt-1.5">{metrics.propCount} 件</div>
                </div>
              </div>

              {/* Scale B/C Sub-Area Partition Breakdown */}
              {metrics.subAreas.length > 0 && (
                <div className="pb-5 border-b border-white/[0.08] space-y-3">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-medium text-[#e4e7ea]">
                      {scalePreset === 'B'
                        ? 'B 版二子區切分結構（B1 近端／B2 遠端）'
                        : 'C 版網格超細分區（欄 A–D × 列 1–3）'}
                    </span>
                    <span className="text-[11px] text-[#8a939e]">點擊任一子區可移入 3D 鏡頭</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                    {metrics.subAreas.map((sub) => {
                      const active = activeSubArea?.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            onSelectSubArea(sub);
                            onClose();
                          }}
                          className={`text-left p-3 rounded-md border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-[#6cb49c]/70 bg-[#182924] text-white'
                              : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.2] text-[#d5dae0]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-tabular text-[#8bc9b5]">{sub.id}</span>
                            {sub.isSpine && <span className="text-[10px] text-[#c8a56a]">主脊</span>}
                          </div>
                          <div className="font-medium mt-1">{sub.label}</div>
                          <div className="text-[11px] text-[#8a939e] mt-1 leading-snug">{sub.note}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Four Walls & Lighting */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2.5">
                  <h3 className="font-medium text-[#e4e7ea]">四面牆體與材質層次</h3>
                  <ul className="space-y-2 text-[#adb3bb] leading-relaxed">
                    {zone.wallsSummary.map((line) => (
                      <li key={line} className="pl-3.5 relative">
                        <span className="absolute left-0 text-[#7cc4ab]">—</span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="font-medium text-[#e4e7ea]">光源與氛圍設定</h3>
                    <p className="text-[#adb3bb] leading-relaxed">{zone.exceptionLight}</p>
                    <p className="text-[#8a939e] leading-relaxed">{zone.atmosphere}</p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-medium text-[#e4e7ea]">補充氛圍細節</h3>
                    <ul className="space-y-1.5 text-[#adb3bb]">
                      {zone.addedDetails.map((d) => (
                        <li key={d} className="pl-3.5 relative">
                          <span className="absolute left-0 text-[#8a939e]">·</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Clean Checklist Grid */}
              <div className="border-t border-white/[0.08] pt-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-medium text-[#e4e7ea]">
                    C 節基礎自我檢查清單{scalePreset !== 'F0' ? '（含擴版自檢）' : ''}
                  </h3>
                  <span className="text-xs font-mono-tabular text-[#8bc9b5]">
                    {checklistTotal} / {checklistTotal} 通過
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                  {CHECKLIST_C_ITEMS.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2.5 text-xs text-[#c5cbd3] py-1.5 border-b border-white/[0.05]"
                    >
                      <IconCheck className="w-3.5 h-3.5 text-[#7cc4ab] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                  {scalePreset !== 'F0' &&
                    CHECKLIST_SCALE_ITEMS.map((item) => (
                      <div
                        key={item}
                        className="flex items-start gap-2.5 text-xs text-[#d6ede4] py-1.5 border-b border-[#5fa38d]/20"
                      >
                        <IconCheck className="w-3.5 h-3.5 text-[#8bc9b5] shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{item}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'ledger' && (
            <div className="space-y-4">
              <div className="text-xs text-[#8a939e] flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
                <span>
                  對照版本：<strong className="text-[#eceef0] font-medium">{scaleSpec.name}</strong>（{scaleSpec.areaLabel} · 層高 +{scaleSpec.ceilingDelta.toFixed(1)} m · {scaleSpec.partitionLabel}）
                </span>
                <span>週目對應：{scaleSpec.loopMapping}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.1] text-[#8a939e]">
                      <th className="py-2.5 pr-3 font-medium">編號</th>
                      <th className="py-2.5 pr-3 font-medium">樓層</th>
                      <th className="py-2.5 pr-3 font-medium">區域名稱</th>
                      <th className="py-2.5 pr-3 font-medium">當前規模尺寸</th>
                      <th className="py-2.5 pr-3 font-medium">子區數</th>
                      <th className="py-2.5 pr-3 font-medium text-right">小物數</th>
                      <th className="py-2.5 pl-4 font-medium">檢核狀態</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {ZONES.map((z) => {
                      const isCurrent = z.id === zone.id;
                      const m = getZoneScaledMetrics(z, scalePreset);
                      const subLabel =
                        z.id === 'Z00'
                          ? '全層總覽'
                          : m.subAreas.length > 0
                            ? `${m.subAreas.length} 子區`
                            : '1 單區';
                      return (
                        <tr
                          key={z.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`前往 ${z.id} ${z.name}`}
                          onClick={() => {
                            onJumpZone(z.id);
                            onClose();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onJumpZone(z.id);
                              onClose();
                            }
                          }}
                          className={`cursor-pointer transition-colors ${
                            isCurrent ? 'bg-[#1a2e28]' : 'hover:bg-white/[0.04]'
                          }`}
                        >
                          <td className="py-2.5 pr-3 font-mono-tabular text-[#8bc9b5]">{z.id}</td>
                          <td className="py-2.5 pr-3 text-[#9aa1aa] whitespace-nowrap">{z.floorLabel}</td>
                          <td className="py-2.5 pr-3 text-[#eceef0] font-medium whitespace-nowrap">
                            {z.name}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tabular text-[#cbd2da] whitespace-nowrap">
                            {m.displayDims}
                          </td>
                          <td className="py-2.5 pr-3 text-[#9aa1aa] whitespace-nowrap">{subLabel}</td>
                          <td className="py-2.5 pr-3 font-mono-tabular text-right text-[#adb3bb]">
                            {m.propCount}
                          </td>
                          <td className="py-2.5 pl-4 text-[#8bc9b5] whitespace-nowrap">已通過</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
