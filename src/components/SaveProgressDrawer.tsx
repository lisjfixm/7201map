import React, { useEffect, useRef, useState } from 'react';
import { CLUE_DOCUMENTS, PUZZLE_ORDER } from '../data/puzzleData';
import { MONOLOGUES } from '../data/monologue';
import { INSPECTION_PROP_TOTAL } from '../data/propInspections';
import { INSPECTION_CREATURE_TOTAL } from '../data/creatureInspections';
import {
  getMainlineEnhancementState,
  type LabSaveState,
} from '../data/puzzleEngine';
import type { SaveSlotEntry } from '../data/saveSlots';
import { IconCheck, IconClose, IconDocument, IconKey } from './Icons';
import { useDialogFocus } from './useDialogFocus';
import { buildProgressRow } from './progress';
import { describeSlotEntry, slotSummaryCaption } from './slotSummary';

interface SaveProgressDrawerProps {
  open: boolean;
  saveState: LabSaveState;
  loopLevel: number;
  slots: SaveSlotEntry[];
  onClose: () => void;
  onLoadSlot: (entry: SaveSlotEntry) => void;
  onOverwriteSlot: (slotId: number) => void;
  onSaveNewSlot: () => void;
  onDeleteSlot: (slotId: number) => void;
}

export const SaveProgressDrawer: React.FC<SaveProgressDrawerProps> = ({
  open,
  saveState,
  loopLevel,
  slots,
  onClose,
  onLoadSlot,
  onOverwriteSlot,
  onSaveNewSlot,
  onDeleteSlot,
}) => {
  const { rootRef } = useDialogFocus<HTMLDivElement>({ open, onClose });

  // Two-stage inline confirm: first click arms the destructive/overwrite action,
  // second click within the armed window commits it; auto-disarms after 3s.
  const [confirm, setConfirm] = useState<{ kind: 'overwrite' | 'delete'; slotId: number } | null>(null);
  const confirmTimer = useRef<number | null>(null);

  const clearConfirm = () => {
    if (confirmTimer.current !== null) {
      window.clearTimeout(confirmTimer.current);
      confirmTimer.current = null;
    }
    setConfirm(null);
  };

  useEffect(() => {
    if (!open) clearConfirm();
    return () => clearConfirm();
  }, [open]);

  const armOrCommit = (kind: 'overwrite' | 'delete', slotId: number) => {
    if (confirm && confirm.kind === kind && confirm.slotId === slotId) {
      clearConfirm();
      if (kind === 'overwrite') onOverwriteSlot(slotId);
      else onDeleteSlot(slotId);
      return;
    }
    clearConfirm();
    setConfirm({ kind, slotId });
    confirmTimer.current = window.setTimeout(() => setConfirm(null), 3000);
  };

  if (!open) return null;

  const puzzleTotal = PUZZLE_ORDER.length;
  const clueTotal = CLUE_DOCUMENTS.length;
  const monologueTotal = MONOLOGUES.length;
  const enh = getMainlineEnhancementState(saveState, loopLevel);

  const progressRows = [
    buildProgressRow('主線謎題', saveState.puzzlesSolved.length, puzzleTotal),
    buildProgressRow('線索卷宗', saveState.filesCollected.length, clueTotal),
    buildProgressRow('內白獨白', saveState.heardMonologues.length, monologueTotal),
    buildProgressRow('陳設檢視', saveState.inspectedPropIds?.length ?? 0, INSPECTION_PROP_TOTAL),
    buildProgressRow('怪物觀察', saveState.inspectedCreatureIds?.length ?? 0, INSPECTION_CREATURE_TOTAL),
  ];

  const endingFlags = [
    { label: 'E1 密碼鎖已解', active: enh.e1Solved },
    { label: 'E2 眼廊繞行', active: enh.e2CorridorBypassed },
    { label: 'E3 霧氣強化', active: enh.e3Enhanced },
    { label: 'E4 閘門增壓', active: enh.e4Enhanced },
    { label: 'E5 後備電纜', active: enh.e5BackupCableReady },
    { label: '真結局 · Z29 雙門', active: enh.z29TrueDoorUnlocked },
  ];

  return (
    <div
      ref={rootRef}
      onClick={onClose}
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="存檔與進度"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] sm:max-h-[85vh] studio-panel border border-white/[0.11] rounded-lg flex flex-col overflow-hidden animate-panel-reveal"
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6]">
                存檔與進度
              </h2>
              <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                多存檔槽 · 主線強化狀態
              </span>
            </div>
            <p className="text-xs text-[#9aa1aa] mt-1 leading-relaxed">
              載入存檔會覆蓋目前解謎、線索與週目進度；覆蓋與新增寫入獨立槽位。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉存檔與進度"
            className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-5 py-4 space-y-5">
          {/* Progress summary */}
          <section className="space-y-2.5">
            {progressRows.map((row) => {
              const pct = row.percent;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[#c5cbd3]">{row.label}</span>
                    <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                      {row.done}/{row.total}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/40 border border-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#316254] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </section>

          {/* Ending / enhancement flags */}
          <section>
            <div className="text-[11px] font-medium tracking-wider text-[#9ba3ad] pb-1.5 mb-2 border-b border-white/[0.07]">
              主線強化與結局旗標
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {endingFlags.map((flag) => (
                <div
                  key={flag.label}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs transition-colors ${
                    flag.active
                      ? 'border-[#5fa38d]/55 bg-[#162621] text-[#e1f5ee]'
                      : 'border-white/[0.07] bg-white/[0.02] text-[#8a939e]'
                  }`}
                >
                  <IconCheck
                    className={`w-3.5 h-3.5 shrink-0 ${flag.active ? 'text-[#7cc4ab]' : 'text-[#5c646d]'}`}
                  />
                  <span className="truncate">{flag.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Save slots */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-medium tracking-wider text-[#9ba3ad]">
                存檔槽（{slots.length}）
              </div>
              <button
                type="button"
                onClick={() => {
                  clearConfirm();
                  onSaveNewSlot();
                }}
                className="flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#1e342d] hover:bg-[#27443b] text-[11px] text-[#d9f2e8] transition-colors cursor-pointer whitespace-nowrap"
              >
                <IconDocument className="w-3.5 h-3.5" />
                <span>存到新槽</span>
              </button>
            </div>

            {slots.length === 0 ? (
              <div className="rounded-md border border-dashed border-white/[0.12] px-4 py-5 text-center text-[11px] text-[#8a939e]">
                尚無存檔槽；舊版單一存檔已於進入時自動遷入。
              </div>
            ) : (
              <ul className="space-y-2">
                {slots.map((slot) => {
                  const summary = describeSlotEntry(slot, {
                    puzzlesTotal: puzzleTotal,
                    cluesTotal: clueTotal,
                  });
                  const caption = slotSummaryCaption(summary, saveState.gameLang);
                  return (
                  <li
                    key={slot.slotId}
                    className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <IconKey className="w-3.5 h-3.5 text-[#c8a56a] shrink-0" />
                          <span className="text-xs text-[#eceef0] truncate">{slot.label}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-mono-tabular text-[#8a939e]">
                          {caption}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            clearConfirm();
                            onLoadSlot(slot);
                          }}
                          className="h-7 px-2.5 rounded-md bg-[#1e342d] hover:bg-[#27443b] text-[11px] text-[#d9f2e8] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          載入
                        </button>
                        {(() => {
                          const armed = confirm?.kind === 'overwrite' && confirm.slotId === slot.slotId;
                          return (
                            <button
                              type="button"
                              onClick={() => armOrCommit('overwrite', slot.slotId)}
                              className={`h-7 px-2.5 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                                armed
                                  ? 'bg-[#6e3633] text-[#ffe7e5] hover:bg-[#854541]'
                                  : 'border border-white/[0.09] text-[#aeb4bc] hover:text-white hover:bg-white/[0.06]'
                              }`}
                            >
                              {armed ? '確認覆蓋？' : '覆蓋'}
                            </button>
                          );
                        })()}
                        {(() => {
                          const armed = confirm?.kind === 'delete' && confirm.slotId === slot.slotId;
                          return (
                            <button
                              type="button"
                              onClick={() => armOrCommit('delete', slot.slotId)}
                              aria-label={armed ? `確認刪除存檔槽 ${slot.label}` : `刪除存檔槽 ${slot.label}`}
                              className={`h-7 px-2 rounded-md border text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                                armed
                                  ? 'border-[#a8453f] bg-[#3a1c1d] text-[#ffd9d6] hover:bg-[#4a2324]'
                                  : 'border-[#6e3633]/50 text-[#f0cecc] hover:bg-[#2a1719]'
                              }`}
                            >
                              {armed ? '確認刪除？' : '刪除'}
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
