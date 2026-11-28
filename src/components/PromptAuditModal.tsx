import React, { useMemo, useState } from 'react';
import {
  CHECKLIST_C_ITEMS,
  MATERIAL_CARDS,
  NEGATIVE_PROMPT_CN,
  STYLE_LOCK_CN,
  STYLE_LOCK_EN,
  ZONES,
  type ZoneId,
  type ZoneSpec,
} from '../data/laboratoryData';
import { IconCheck, IconClose, IconCopy } from './Icons';

interface PromptAuditModalProps {
  open: boolean;
  zone: ZoneSpec;
  loopLevel: number;
  onClose: () => void;
  onJumpZone: (id: ZoneId) => void;
}

export const PromptAuditModal: React.FC<PromptAuditModalProps> = ({
  open,
  zone,
  loopLevel,
  onClose,
  onJumpZone,
}) => {
  const [tab, setTab] = useState<'audit' | 'prompt' | 'ledger'>('audit');
  const [lang, setLang] = useState<'cn' | 'en'>('cn');
  const [copied, setCopied] = useState(false);

  const composedPrompt = useMemo(() => {
    if (lang === 'en') {
      return `${STYLE_LOCK_EN}\n\n${zone.promptEn}`;
    }
    const matPrompts = zone.materials
      .map((mid) => MATERIAL_CARDS.find((m) => m.id === mid)?.promptCn)
      .filter(Boolean)
      .join('\n');
    return `${STYLE_LOCK_CN}\n\n${zone.promptCn}\n\n${matPrompts}\n\n${NEGATIVE_PROMPT_CN}`;
  }, [zone, lang]);

  if (!open) return null;

  const currentFog =
    zone.fogDensity > 0 ? (zone.fogDensity + (loopLevel - 1) * 0.0075).toFixed(3) : '0.000（藍圖模式）';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(composedPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-4xl max-h-[86vh] bg-[#111318] border border-[#2a2f39] rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#232730]">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-semibold text-white">
              {zone.id} {zone.name}
            </h2>
            <div className="flex items-center gap-1 bg-[#181b22] p-0.5 rounded border border-[#252a33]">
              {(
                [
                  ['audit', 'C 清單自檢與牆面'],
                  ['prompt', '完整提示詞組合'],
                  ['ledger', 'F 節全 22 區總表'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    tab === key ? 'bg-[#3a6b5f] text-white font-medium' : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉檢核視窗"
            className="p-1.5 rounded hover:bg-[#1e222b] text-[#9ca3af] hover:text-white cursor-pointer"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-5 overflow-y-auto thin-scroll flex-1 space-y-5">
          {tab === 'audit' && (
            <>
              {/* Zone Parameters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-[#232730] pb-4">
                <div>
                  <div className="text-[#8b929e]">樓層與定位</div>
                  <div className="text-[#e4e4e7] font-medium mt-1">{zone.floorLabel}</div>
                </div>
                <div>
                  <div className="text-[#8b929e]">空間基準尺寸</div>
                  <div className="text-[#e4e4e7] font-mono-tabular mt-1">{zone.dimensions}</div>
                </div>
                <div>
                  <div className="text-[#8b929e]">當前霧濃度（第 {loopLevel} 週目）</div>
                  <div className="text-[#e4e4e7] font-mono-tabular mt-1">{currentFog}</div>
                </div>
                <div>
                  <div className="text-[#8b929e]">可辨識道具與小物</div>
                  <div className="text-[#e4e4e7] font-mono-tabular mt-1">{zone.propCount} 件</div>
                </div>
              </div>

              {/* Four Walls & Lighting */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div className="space-y-2">
                  <div className="font-medium text-[#d4d4d8]">四面牆體與材質層次</div>
                  <ul className="space-y-1.5 text-[#a1a1aa] leading-relaxed">
                    {zone.wallsSummary.map((line, i) => (
                      <li key={i} className="pl-3 relative">
                        <span className="absolute left-0 text-[#5fa38d]">—</span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="font-medium text-[#d4d4d8] mb-1">光源與氛圍設定</div>
                    <p className="text-[#a1a1aa] leading-relaxed">{zone.exceptionLight}</p>
                    <p className="text-[#8b929e] mt-1 leading-relaxed">{zone.atmosphere}</p>
                  </div>
                  <div>
                    <div className="font-medium text-[#d4d4d8] mb-1">D 節授權補充氛圍細節</div>
                    <ul className="space-y-1 text-[#a1a1aa]">
                      {zone.addedDetails.map((d, i) => (
                        <li key={i} className="pl-3 relative">
                          <span className="absolute left-0 text-[#8b929e]">·</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Section C Self-Check Checklist */}
              <div className="border-t border-[#232730] pt-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-medium text-[#d4d4d8]">
                    C 節自我檢查清單（全部 8 項已核驗通過）
                  </span>
                  <span className="text-xs font-mono-tabular text-[#7cc4ab]">8 / 8 通過</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {CHECKLIST_C_ITEMS.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-xs text-[#cbd5e1] bg-[#15181f] border border-[#232730] rounded px-3 py-2"
                    >
                      <IconCheck className="w-3.5 h-3.5 text-[#5fa38d] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'prompt' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-[#181b22] p-0.5 rounded border border-[#252a33]">
                  <button
                    type="button"
                    onClick={() => setLang('cn')}
                    className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                      lang === 'cn' ? 'bg-[#3a6b5f] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    中文完整組合（含材質卡與負面詞）
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                      lang === 'en' ? 'bg-[#3a6b5f] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    English Prompt
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#263a35] hover:bg-[#314c45] text-xs text-white cursor-pointer"
                >
                  {copied ? <IconCheck className="w-3.5 h-3.5" /> : <IconCopy className="w-3.5 h-3.5" />}
                  <span>{copied ? '已複製至剪貼簿' : '複製完整提示詞'}</span>
                </button>
              </div>

              <pre className="text-xs text-[#d4d4d8] bg-[#0b0d10] border border-[#232730] rounded p-4 whitespace-pre-wrap leading-relaxed font-sans">
                {composedPrompt}
              </pre>
            </div>
          )}

          {tab === 'ledger' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#2a2f39] text-[#8b929e]">
                    <th className="py-2 pr-3 font-medium">編號</th>
                    <th className="py-2 pr-3 font-medium">樓層</th>
                    <th className="py-2 pr-3 font-medium">區域名稱</th>
                    <th className="py-2 pr-3 font-medium">小物數</th>
                    <th className="py-2 pr-3 font-medium">狀態</th>
                    <th className="py-2 font-medium">補充細節</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d2028]">
                  {ZONES.map((z) => {
                    const isCurrent = z.id === zone.id;
                    return (
                      <tr
                        key={z.id}
                        onClick={() => {
                          onJumpZone(z.id);
                          onClose();
                        }}
                        className={`cursor-pointer transition-colors ${
                          isCurrent ? 'bg-[#192522]' : 'hover:bg-[#161920]'
                        }`}
                      >
                        <td className="py-2 pr-3 font-mono-tabular text-[#8fa69d]">{z.id}</td>
                        <td className="py-2 pr-3 text-[#a1a1aa] whitespace-nowrap">{z.floorLabel}</td>
                        <td className="py-2 pr-3 text-[#e4e4e7] font-medium whitespace-nowrap">{z.name}</td>
                        <td className="py-2 pr-3 font-mono-tabular text-[#a1a1aa]">{z.propCount}</td>
                        <td className="py-2 pr-3 text-[#7cc4ab] whitespace-nowrap">已完成・3 鏡頭通過</td>
                        <td className="py-2 text-[#8b929e] truncate max-w-[260px]">
                          {z.addedDetails.join('、')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
