import React, { useMemo, useState } from 'react';
import { MATERIAL_CARDS, type MaterialId } from '../data/laboratoryData';
import { getMaterialCardPreviewUrl } from '../three/materials';
import { IconCheck, IconClose, IconCopy } from './Icons';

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
  const [copiedId, setCopiedId] = useState<MaterialId | null>(null);

  const previews = useMemo(() => {
    if (!open) return {} as Record<MaterialId, string>;
    const map = {} as Record<MaterialId, string>;
    MATERIAL_CARDS.forEach((m) => {
      map[m.id] = getMaterialCardPreviewUrl(m.id);
    });
    return map;
  }, [open]);

  if (!open) return null;

  const selected = MATERIAL_CARDS.find((m) => m.id === selectedId) ?? MATERIAL_CARDS[0];

  const handleCopy = async (id: MaterialId, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-5xl max-h-[86vh] bg-[#111318] border border-[#2a2f39] rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#232730]">
          <div>
            <h2 className="text-sm font-semibold text-[#f4f4f5]">
              材質與牆面圖案卡庫（M01–M12）
            </h2>
            <p className="text-xs text-[#8b929e] mt-0.5">
              全數採程序化 1:1 無縫紋理即時生成並直接套用於 3D 場景，無任何外部圖檔依賴。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉材質卡庫"
            className="p-1.5 rounded hover:bg-[#1e222b] text-[#9ca3af] hover:text-white cursor-pointer"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Grid + Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Left: 12 Material Tiles */}
          <div className="lg:col-span-7 p-4 overflow-y-auto thin-scroll border-b lg:border-b-0 lg:border-r border-[#232730]">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {MATERIAL_CARDS.map((card) => {
                const isSelected = card.id === selected.id;
                const usedInZone = activeZoneMaterials.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedId(card.id)}
                    className={`text-left rounded border p-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#3a6b5f] bg-[#17211f]'
                        : 'border-[#232730] bg-[#15181f] hover:border-[#373d4a]'
                    }`}
                  >
                    <div className="aspect-square w-full rounded overflow-hidden bg-[#0c0e12] mb-2">
                      {previews[card.id] && (
                        <img
                          src={previews[card.id]}
                          alt={`${card.id} ${card.name}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="font-mono-tabular text-[#8fa69d]">{card.id}</span>
                      {usedInZone && <span className="text-[10px] text-[#7cc4ab]">本區引用</span>}
                    </div>
                    <div className="text-xs font-medium text-[#e4e4e7] truncate mt-0.5">
                      {card.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Material Spec & Copyable Prompt */}
          <div className="lg:col-span-5 p-5 overflow-y-auto thin-scroll flex flex-col gap-4">
            <div className="flex items-start gap-4">
              <div className="w-28 h-28 rounded border border-[#2a2f39] overflow-hidden shrink-0 bg-[#0b0c0e]">
                {previews[selected.id] && (
                  <img
                    src={previews[selected.id]}
                    alt={selected.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-mono-tabular text-[#8fa69d]">
                  {selected.id} · 粗糙度 {selected.roughness.toFixed(2)} · 金屬度 {selected.metalness.toFixed(2)}
                </div>
                <h3 className="text-base font-semibold text-white mt-1">{selected.name}</h3>
                <p className="text-xs text-[#a1a1aa] mt-1.5 leading-relaxed">{selected.overall}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs border-t border-[#232730] pt-3">
              <div>
                <div className="text-[#8b929e] mb-1">磨損規律</div>
                <p className="text-[#d4d4d8] leading-relaxed">{selected.wearRule}</p>
              </div>
              <div>
                <div className="text-[#8b929e] mb-1">近看特寫</div>
                <p className="text-[#d4d4d8] leading-relaxed">{selected.closeUp}</p>
              </div>
            </div>

            <div className="border-t border-[#232730] pt-3 mt-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[#8b929e]">材質卡提示詞（中文）</span>
                <button
                  type="button"
                  onClick={() => handleCopy(selected.id, selected.promptCn)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1d222c] hover:bg-[#272e3b] text-xs text-[#e4e4e7] cursor-pointer"
                >
                  {copiedId === selected.id ? (
                    <>
                      <IconCheck className="w-3.5 h-3.5 text-[#5fa38d]" />
                      <span>已複製</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="w-3.5 h-3.5" />
                      <span>複製提示詞</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs text-[#cbd5e1] bg-[#0c0e12] border border-[#232730] rounded p-3 whitespace-pre-wrap leading-relaxed font-sans">
                {selected.promptCn}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
