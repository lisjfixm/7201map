import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ZoneId } from '../data/laboratoryData';
import {
  CLUE_DOCUMENTS,
  PUZZLE_DEFINITIONS,
  PUZZLE_ORDER,
  getZonePuzzleId,
  type PuzzleId,
} from '../data/puzzleData';
import {
  getMainlineEnhancementState,
  type LabSaveState,
} from '../data/puzzleEngine';
import { IconCheck, IconClose, IconDocument, IconKey } from './Icons';
import { useDialogFocus } from './useDialogFocus';
import { pickLocalized } from './localizedText';
import { formatE1CountdownMessage, formatE4ChargeStatus, puzzleNodeStatus } from './puzzleStatus';

interface PuzzleHudDrawerProps {
  open: boolean;
  currentZoneId: ZoneId;
  loopLevel: number;
  saveState: LabSaveState;
  e1CountdownSec: number | null;
  onClose: () => void;
  onJumpZone: (id: ZoneId) => void;
  onTriggerPuzzleNode: (puzzleId: PuzzleId, nodeId: string) => void;
  onCollectClue: (clueId: string) => void;
  onResetSave: () => void;
}

export const PuzzleHudDrawer: React.FC<PuzzleHudDrawerProps> = ({
  open,
  currentZoneId,
  loopLevel,
  saveState,
  e1CountdownSec,
  onClose,
  onJumpZone,
  onTriggerPuzzleNode,
  onCollectClue,
  onResetSave,
}) => {
  const [tab, setTab] = useState<'current' | 'enhancements' | 'clues'>('current');
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const { rootRef } = useDialogFocus<HTMLElement>({ open, onClose });

  // Restore the default tab whenever the drawer is reopened.
  useEffect(() => {
    if (open) setTab('current');
  }, [open]);

  // Clear the two-stage reset timer on unmount and when the drawer closes.
  useEffect(() => {
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
      setConfirmReset(false);
    }
  }, [open]);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      resetTimerRef.current = window.setTimeout(() => {
        setConfirmReset(false);
        resetTimerRef.current = null;
      }, 3000);
      return;
    }
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = null;
    setConfirmReset(false);
    onResetSave();
  };

  const excerptFor = (doc: (typeof CLUE_DOCUMENTS)[number]) =>
    pickLocalized(doc.excerpt, doc.excerptEn, saveState.gameLang);

  const currentPuzzleId = useMemo(() => getZonePuzzleId(currentZoneId), [currentZoneId]);
  const enh = useMemo(() => getMainlineEnhancementState(saveState, loopLevel), [saveState, loopLevel]);
  const zoneClues = useMemo(
    () => CLUE_DOCUMENTS.filter((c) => c.zoneId === currentZoneId),
    [currentZoneId],
  );

  if (!open) return null;

  const activeDef = currentPuzzleId ? PUZZLE_DEFINITIONS[currentPuzzleId] : null;
  const activeSolved = currentPuzzleId ? saveState.puzzlesSolved.includes(currentPuzzleId) : false;
  const activeSteps = currentPuzzleId ? saveState.puzzleStepProgress[currentPuzzleId] ?? [] : [];
  const e1CountdownMessage = formatE1CountdownMessage(e1CountdownSec, saveState.gameLang);

  const enhancementCards: {
    code: string;
    title: string;
    active: boolean;
    statusText: string;
    sourceZone: ZoneId;
    targetZone: ZoneId;
  }[] = [
    {
      code: 'E1',
      title: 'Z07 六位合金門密碼鎖（線索分散）',
      active: enh.e1Solved,
      statusText: enh.e1Solved
        ? '已解鎖：六燈全綠，合金門鬆動。'
        : `線索進度 ${enh.e1CluesCollected}/${enh.e1CluesTotal} · ${enh.e1OrderLocked ? '三週目起嚴格鎖序' : '1–2 週目自由順序'}${enh.e1TimeLimitSec ? ` · ${enh.e1TimeLimitSec} 秒限時` : ''}`,
      sourceZone: 'Z23',
      targetZone: 'Z07',
    },
    {
      code: 'E2',
      title: 'Z11 眼球長廊配電旁路',
      active: enh.e2CorridorBypassed,
      statusText: enh.e2CorridorBypassed
        ? '已旁路：長廊掃掠藍白光錐熄滅。'
        : '未旁路：須於 Z24 完成保險絲與跳線。',
      sourceZone: 'Z24',
      targetZone: 'Z11',
    },
    {
      code: 'E3',
      title: 'Z15 遮味劑霧機強化',
      active: enh.e3Enhanced,
      statusText: enh.e3Enhanced
        ? `已強化：霧色轉青白，遮味續航 ${enh.e3FogDurationSec} 秒。`
        : `基礎狀態：灰黃薄霧，續航 ${enh.e3FogDurationSec} 秒（須於 Z26 配比）。`,
      sourceZone: 'Z26',
      targetZone: 'Z15',
    },
    {
      code: 'E4',
      title: 'Z18 核心艙液壓閘門蓄壓',
      active: enh.e4Enhanced,
      statusText: formatE4ChargeStatus(
        enh.e4GateChargeSec,
        enh.e4StaggerToleranceSec,
        enh.e4Enhanced,
        saveState.gameLang,
      ),
      sourceZone: 'Z27',
      targetZone: 'Z18',
    },
    {
      code: 'E5',
      title: 'Z19 追逐終端備份電纜',
      active: enh.e5BackupCableReady,
      statusText: enh.e5BackupCableReady
        ? '已裝備：終端半綠燈常亮，中斷可保留 50% 進度。'
        : '未取得：於 Z24 操作台拾取或解鎖取得備份電纜。',
      sourceZone: 'Z24',
      targetZone: 'Z19',
    },
  ];

  return (
    <aside
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="解謎進度與線索卷宗"
      tabIndex={-1}
      className="fixed top-0 right-0 bottom-0 w-full max-w-[430px] z-30 studio-panel border-l border-white/[0.1] flex flex-col animate-drawer-in"
    >
      {/* Editorial Dossier Header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-white/[0.08]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <IconKey className="w-4 h-4 text-[#c8a56a] shrink-0" />
            <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6] truncate">
              解謎與線索卷宗
            </h2>
          </div>
          <p className="text-[11px] text-[#8a939e] font-mono-tabular mt-1.5">
            已解謎 {saveState.puzzlesSolved.length}/{PUZZLE_ORDER.length}
            <span className="mx-2 text-white/20" aria-hidden="true">·</span>
            已登錄卷宗 {saveState.filesCollected.length}/{CLUE_DOCUMENTS.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉解謎與線索抽屜"
          className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
        >
          <IconClose className="w-4 h-4" />
        </button>
      </div>

      {/* Hairline Underline Tab Navigation (No pill clutter) */}
      <div className="grid grid-cols-3 px-5 border-b border-white/[0.08] bg-black/20">
        {(
          [
            ['current', '本區機關'],
            ['enhancements', 'E1–E5 聯動'],
            ['clues', `卷宗 (${saveState.filesCollected.length})`],
          ] as const
        ).map(([tid, label]) => {
          const isActive = tab === tid;
          return (
            <button
              key={tid}
              type="button"
              onClick={() => setTab(tid)}
              className={`relative py-3 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                isActive ? 'text-[#f2f3f4] font-medium' : 'text-[#8a939e] hover:text-[#d4d8dd]'
              }`}
            >
              {label}
              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-[1.5px] bg-[#7cc4ab]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Generously Spaced Scroll Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-6 thin-scroll">
        {tab === 'current' && (
          <>
            {activeDef ? (
              <section className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-[#c8a56a] tracking-wide">
                      {activeDef.subtitle}
                    </div>
                    <h3 className="font-editorial text-[15px] font-semibold text-[#f4f5f6] mt-1">
                      {activeDef.title}
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-mono-tabular shrink-0 pt-0.5 ${
                      activeSolved ? 'text-[#8bc9b5]' : 'text-[#c8a56a]'
                    }`}
                  >
                    {activeSolved
                      ? '已解鎖'
                      : `步驟 ${activeSteps.length}/${activeDef.expectedSequence.length}`}
                  </span>
                </div>

                {activeDef.id === 'Z07_E1' && !activeSolved && e1CountdownMessage && (
                  <div className="px-3 py-2 rounded-md border border-[#a3423c]/60 bg-[#211112] text-xs text-[#f5c2be] font-mono-tabular">
                    {e1CountdownMessage}
                  </div>
                )}

                <div className="space-y-2 text-xs leading-relaxed text-[#adb3bb]">
                  <p>
                    <span className="text-[#8bc9b5]">線索來源：</span>
                    {activeDef.clueSource}
                  </p>
                  <p>
                    <span className="text-[#8bc9b5]">機關回饋：</span>
                    {activeDef.mechanismNote}
                  </p>
                </div>

                {/* Interactive Nodes */}
                <div className="pt-1 space-y-2">
                  <div className="text-[11px] text-[#8a939e]">
                    可直接點擊 3D 場景內物件，或於此操作互動節點
                  </div>
                  <div className="space-y-1.5">
                    {activeDef.nodes.map((node) => {
                      const hitCount = activeSteps.filter((id) => id === node.nodeId).length;
                      const done = activeSolved || hitCount > 0;
                      return (
                        <button
                          key={node.nodeId}
                          type="button"
                          onClick={() => onTriggerPuzzleNode(activeDef.id, node.nodeId)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-md border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            done
                              ? 'border-[#5fa38d]/45 bg-[#182823] text-[#edf4f1]'
                              : 'border-white/[0.08] bg-white/[0.02] hover:border-[#c8a56a]/55 hover:bg-white/[0.05] text-[#d5dae0]'
                          }`}
                        >
                          <span className="truncate">{node.label}</span>
                          <span
                            className={`text-[11px] font-mono-tabular shrink-0 ${
                              done ? 'text-[#8bc9b5]' : 'text-[#8a939e]'
                            }`}
                          >
                            {puzzleNodeStatus(activeSolved, hitCount, saveState.gameLang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#8bc9b5] leading-snug">{activeDef.rewardLabel}</span>
                  {activeDef.linkedTargetZone && (
                    <button
                      type="button"
                      onClick={() => onJumpZone(activeDef.linkedTargetZone!)}
                      className="px-2.5 py-1 rounded-md bg-[#1e352e] hover:bg-[#28473e] text-[#e7f7f1] text-[11px] shrink-0 transition-colors cursor-pointer"
                    >
                      前往 {activeDef.linkedTargetZone}
                    </button>
                  )}
                </div>
              </section>
            ) : (
              <section className="py-1 space-y-2 text-xs text-[#9aa1aa]">
                <div className="font-editorial text-sm text-[#eceef0]">
                  目前區域（{currentZoneId}）無獨立機關謎題
                </div>
                <p className="leading-relaxed">
                  可切換至下方 Z22–Z29 解謎房或 Z07 體驗 3D 實時機關與密碼聯動。
                </p>
              </section>
            )}

            {/* Collectible documents in current zone */}
            {zoneClues.length > 0 && (
              <section className="pt-5 border-t border-white/[0.08] space-y-3">
                <div className="text-xs font-medium text-[#c8a56a] flex items-center gap-1.5">
                  <IconDocument className="w-3.5 h-3.5" />
                  <span>本區可拾取線索檔案</span>
                </div>
                <div className="space-y-3">
                  {zoneClues.map((doc) => {
                    const owned = saveState.filesCollected.includes(doc.id);
                    return (
                      <div
                        key={doc.id}
                        className="rounded-md bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#f2f3f4]">{doc.title}</span>
                          <button
                            type="button"
                            onClick={() => onCollectClue(doc.id)}
                            className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                              owned
                                ? 'bg-[#1a332b] text-[#8bc9b5]'
                                : 'bg-[#6b532b] hover:bg-[#826636] text-[#fcf4e6]'
                            }`}
                          >
                            {owned ? '已拾取' : '拾取檔案'}
                          </button>
                        </div>
                        <div className="text-[11px] text-[#8a939e]">位置：{doc.locationHint}</div>
                        {owned && (
                          <p className="text-xs text-[#cfd5dc] leading-relaxed border-t border-white/[0.06] pt-2">
                            {excerptFor(doc)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Quick directory of all 9 puzzles */}
            <section className="pt-5 border-t border-white/[0.08] space-y-2.5">
              <h3 className="text-xs font-medium text-[#c5cbd3] tracking-wide">
                全設施解謎房間總覽（Z22–Z29 與 Z07）
              </h3>
              <div className="divide-y divide-white/[0.06]">
                {PUZZLE_ORDER.map((pid) => {
                  const p = PUZZLE_DEFINITIONS[pid];
                  const solved = saveState.puzzlesSolved.includes(pid);
                  const active = p.zoneId === currentZoneId;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onJumpZone(p.zoneId)}
                      className={`w-full text-left px-2.5 py-2.5 rounded-md text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#1c312b] text-white font-medium'
                          : 'text-[#c5cbd3] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono-tabular text-[#8bc9b5] mr-2">{p.zoneId}</span>
                        <span>{p.title}</span>
                      </div>
                      <span
                        className={`text-[11px] shrink-0 flex items-center gap-1 ${
                          solved ? 'text-[#8bc9b5]' : 'text-[#8a939e]'
                        }`}
                      >
                        {solved && <IconCheck className="w-3.5 h-3.5" />}
                        <span>{solved ? '已解' : '前往'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'enhancements' && (
          <div className="space-y-4">
            <p className="text-xs text-[#9aa1aa] leading-relaxed">
              支線解謎房直接聯動主線房間的 3D 光影、霧效與機關狀態（目前為第 {loopLevel} 週目）。
            </p>
            <div className="divide-y divide-white/[0.07]">
              {enhancementCards.map((card) => (
                <div key={card.code} className="py-4 first:pt-1 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-xs font-semibold text-[#f2f3f4]">
                      <span className="font-mono-tabular text-[#c8a56a] mr-2">{card.code}</span>
                      {card.title}
                    </div>
                    <span
                      className={`text-[11px] shrink-0 ${
                        card.active ? 'text-[#8bc9b5]' : 'text-[#8a939e]'
                      }`}
                    >
                      {card.active ? '已生效' : '待強化'}
                    </span>
                  </div>
                  <p className="text-xs text-[#a4aab2] leading-relaxed">{card.statusText}</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onJumpZone(card.sourceZone)}
                      className="px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-[#e2e6ea] transition-colors cursor-pointer"
                    >
                      前往解謎房 {card.sourceZone}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpZone(card.targetZone)}
                      className="px-2.5 py-1 rounded-md bg-[#1e352e] hover:bg-[#28473e] text-[11px] text-[#e7f7f1] transition-colors cursor-pointer"
                    >
                      檢視聯動房 {card.targetZone}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'clues' && (
          <div className="divide-y divide-white/[0.07]">
            {CLUE_DOCUMENTS.map((doc) => {
              const collected = saveState.filesCollected.includes(doc.id);
              return (
                <div key={doc.id} className="py-4 first:pt-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-[#f2f3f4] min-w-0 truncate">
                      <span className="font-mono-tabular text-[#8bc9b5] mr-2">{doc.zoneId}</span>
                      {doc.title}
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpZone(doc.zoneId)}
                      className="px-2.5 py-0.5 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-[#cfd5dc] shrink-0 transition-colors cursor-pointer"
                    >
                      前往
                    </button>
                  </div>
                  <div className="text-[11px] text-[#8a939e]">位置：{doc.locationHint}</div>
                  {collected ? (
                    <p className="text-xs text-[#d5dae0] leading-relaxed pt-1">
                      {excerptFor(doc)}
                    </p>
                  ) : (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#8a939e]">尚未拾取（可於現場點擊 3D 檔案）</span>
                      <button
                        type="button"
                        onClick={() => onCollectClue(doc.id)}
                        className="text-[11px] text-[#c8a56a] hover:text-[#e6c992] transition-colors cursor-pointer"
                      >
                        快速登錄
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Archival Footer */}
      <div className="px-5 py-3 border-t border-white/[0.08] bg-black/25 flex items-center justify-between text-[11px] text-[#8a939e]">
        <span>進度自動儲存在本機</span>
        <button
          type="button"
          onClick={handleResetClick}
          aria-live="polite"
          className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
            confirmReset
              ? 'border-[#a3423c]/80 bg-[#3a1d1b] text-[#f5c2be]'
              : 'border-[#6e3633]/55 bg-[#1b1112] hover:bg-[#2a1719] text-[#eab0ac]'
          }`}
        >
          {confirmReset ? '再按一次確認重置' : '重置解謎存檔'}
        </button>
      </div>
    </aside>
  );
};
