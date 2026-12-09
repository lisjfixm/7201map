import React, { useEffect, useRef, useState } from 'react';
import { MATERIAL_CARDS, MATERIAL_PROMPTS_EN, type MaterialId } from '../data/laboratoryData';
import { IconCheck, IconClose, IconCopy } from './Icons';
import { useDialogFocus } from './useDialogFocus';
import { pickMaterialPrompt } from './localizedText';
import { formatMaterialStat, materialStatPercent } from './materialStats';

interface MaterialDrawerProps {
  open: boolean;
  activeZoneMaterials: MaterialId[];
  onClose: () => void;
}

export const MaterialDrawer: React.FC<MaterialDrawerProps> = ({
  open,
  activeZoneMaterials,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<MaterialId>('M01');
  const [promptLang, setPromptLang] = useState<'en' | 'cn'>('en');
  const [copiedId, setCopiedId] = useState<MaterialId | null>(null);
  const [copyFailId, setCopyFailId] = useState<MaterialId | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const { rootRef } = useDialogFocus<HTMLDivElement>({ open, onClose });

  // Clear the copy-feedback timer on unmount and reset state whenever the drawer closes.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Load the canvas preview helper on demand: the preview card renderer lives
  // in a DOM-only module split from the three material library, so keeping it
  // out of the eager bundle lets the first paint skip the three vendor chunk.
  const [previews, setPreviews] = useState<Record<MaterialId, string>>({} as Record<MaterialId, string>);

  useEffect(() => {
    if (!open) {
      setPreviews({} as Record<MaterialId, string>);
      return;
    }
    let cancelled = false;
    void import('../three/materialCardCanvas')
      .then((m) => {
        if (cancelled) return;
        const map = {} as Record<MaterialId, string>;
        MATERIAL_CARDS.forEach((card) => {
          map[card.id] = m.getMaterialCardPreviewUrl(card.id);
        });
        setPreviews(map);
      })
      .catch(() => {
        // Previews are decorative; failure leaves the swatch tile empty.
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
      setCopiedId(null);
      setCopyFailId(null);
      setSelectedId('M01');
      setPromptLang('en');
    }
  }, [open]);

  if (!open) return null;

  const selected = MATERIAL_CARDS.find((m) => m.id === selectedId) ?? MATERIAL_CARDS[0];
  const promptText = pickMaterialPrompt(
    selected.promptCn,
    selected.promptEn,
    MATERIAL_PROMPTS_EN[selected.id],
    promptLang,
  );

  const handleCopy = async (id: MaterialId, text: string) => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setCopyFailId(null);
    } catch {
      setCopiedId(null);
      setCopyFailId(id);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyFailId(null);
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
      aria-label="程序化材質標本圖集"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90dvh] sm:max-h-[85vh] studio-panel border border-white/[0.11] rounded-lg flex flex-col overflow-hidden animate-panel-reveal"
      >
        {/* Editorial Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6]">
                材質標本圖集
              </h2>
              <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                M01–M12 · PBR 程序化紋理
              </span>
            </div>
            <p className="text-xs text-[#9aa1aa] mt-1 leading-relaxed">
              說明與磨損規範以繁體中文標註；可出圖之材質提示詞預設輸出英文並支援跨分區複用。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉材質卡庫"
            className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Specimen Grid + Material Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden thin-scroll">
          {/* Left: 12 Material Swatch Tiles */}
          <div className="lg:col-span-7 p-4 sm:p-5 lg:overflow-y-auto thin-scroll border-b lg:border-b-0 lg:border-r border-white/[0.08]">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {MATERIAL_CARDS.map((card) => {
                const isSelected = card.id === selected.id;
                const usedInZone = activeZoneMaterials.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedId(card.id)}
                    className={`group text-left rounded-md border p-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#6cb49c]/75 bg-[#162621]'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.18] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="aspect-square w-full rounded-sm overflow-hidden bg-[#080a0c] mb-2.5 border border-white/[0.05]">
                      {previews[card.id] && (
                        <img
                          src={previews[card.id]}
                          alt={`${card.id} ${card.name}`}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-mono-tabular text-[#8bc9b5]">{card.id}</span>
                      {usedInZone && (
                        <span className="text-[10px] text-[#c8a56a]">本區引用</span>
                      )}
                    </div>
                    <div className="text-xs font-medium text-[#eceef0] truncate mt-0.5">
                      {card.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Specimen Detail & PBR Gauges */}
          <div className="lg:col-span-5 p-5 lg:overflow-y-auto thin-scroll flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="w-28 h-28 rounded-md border border-white/[0.1] overflow-hidden shrink-0 bg-[#080a0c]">
                {previews[selected.id] && (
                  <img
                    src={previews[selected.id]}
                    alt={selected.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-mono-tabular text-[#8bc9b5]">
                  {selected.id}
                </div>
                <h3 className="font-editorial text-base font-semibold text-[#f4f5f6] mt-0.5">
                  {selected.name}
                </h3>
                <p className="text-xs text-[#a4aab2] mt-1.5 leading-relaxed">{selected.overall}</p>
              </div>
            </div>

            {/* Clean Hairline PBR Parameter Meters */}
            <div className="grid grid-cols-2 gap-4 py-3.5 border-y border-white/[0.08]">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="text-[#8a939e]">粗糙度</span>
                  <span className="font-mono-tabular text-[#e4e7ea]">
                    {formatMaterialStat(selected.roughness)}
                  </span>
                </div>
                <div className="h-1 w-full bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#7cc4ab]"
                    style={{ width: `${materialStatPercent(selected.roughness)}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="text-[#8a939e]">金屬度</span>
                  <span className="font-mono-tabular text-[#e4e7ea]">
                    {formatMaterialStat(selected.metalness)}
                  </span>
                </div>
                <div className="h-1 w-full bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#c8a56a]"
                    style={{ width: `${materialStatPercent(selected.metalness)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <div className="text-[11px] text-[#8a939e] mb-1">磨損規律</div>
                <p className="text-[#d5dae0] leading-relaxed">{selected.wearRule}</p>
              </div>
              <div>
                <div className="text-[11px] text-[#8a939e] mb-1">近看特寫</div>
                <p className="text-[#d5dae0] leading-relaxed">{selected.closeUp}</p>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-4 mt-auto space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 bg-black/35 p-0.5 rounded-md border border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => setPromptLang('en')}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      promptLang === 'en'
                        ? 'bg-white/[0.12] text-white font-medium'
                        : 'text-[#8a939e] hover:text-white'
                    }`}
                  >
                    英文提示詞
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptLang('cn')}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      promptLang === 'cn'
                        ? 'bg-white/[0.12] text-white font-medium'
                        : 'text-[#8a939e] hover:text-white'
                    }`}
                  >
                    中文參考
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(selected.id, promptText)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                    copyFailId === selected.id
                      ? 'bg-[#3a1d1b] hover:bg-[#4a2522] text-[#f5c2be]'
                      : 'bg-[#1e352e] hover:bg-[#28473e] text-[#e7f7f1]'
                  }`}
                >
                  {copiedId === selected.id ? (
                    <>
                      <IconCheck className="w-3.5 h-3.5 text-[#8bc9b5]" />
                      <span>已複製</span>
                    </>
                  ) : copyFailId === selected.id ? (
                    <>
                      <IconClose className="w-3.5 h-3.5 text-[#e07a74]" />
                      <span>複製失敗</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="w-3.5 h-3.5" />
                      <span>複製</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs text-[#cbd2da] bg-black/40 border border-white/[0.07] rounded-md p-3.5 whitespace-pre-wrap leading-relaxed font-sans select-text">
                {promptText}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
