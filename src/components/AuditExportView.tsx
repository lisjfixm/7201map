import React, { useMemo, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import {
  CHECKLIST_BASE,
  FLOOR_PALETTES,
  FUTURE_ZONES,
  SCALE_PRESETS,
  STYLE_CANDIDATES,
  THREE_ANCHORS,
} from '../data/globals';
import { ZONES } from '../data/zones';
import { generateDeliveryMarkdown, triggerFileDownload } from '../lib/exporter';
import { computeScaledDimensions } from '../lib/promptBuilder';
import type { WorkbenchState, ZoneStatus } from '../types';

interface AuditExportViewProps {
  state: WorkbenchState;
  onToggleAnchor: (key: 'interfaceAligned' | 'lightingAligned' | 'wearAligned') => void;
  onJumpToZone: (zoneId: string) => void;
  onResetWorkspace: () => void;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<ZoneStatus, string> = {
  pending: '待生成',
  in_progress: '製作中',
  passed: '已通過',
  needs_fix: '待修正',
};

export const AuditExportView: React.FC<AuditExportViewProps> = ({
  state,
  onToggleAnchor,
  onJumpToZone,
  onResetWorkspace,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ZoneStatus>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);

  const mother = STYLE_CANDIDATES.find((c) => c.id === state.lockedMotherId);

  const metrics = useMemo(() => {
    const passed = ZONES.filter((z) => state.zones[z.id]?.status === 'passed').length;
    const inProgress = ZONES.filter((z) => state.zones[z.id]?.status === 'in_progress').length;
    const needsFix = ZONES.filter((z) => state.zones[z.id]?.status === 'needs_fix').length;
    const totalRegens = ZONES.reduce((sum, z) => sum + (state.zones[z.id]?.regenCount ?? 0), 0);
    const totalShots = ZONES.reduce(
      (sum, z) => sum + Object.values(state.zones[z.id]?.shotImages ?? {}).filter(Boolean).length,
      0
    );
    const matCount = Object.values(state.materialImages).filter(Boolean).length;
    return { passed, inProgress, needsFix, totalRegens, totalShots, matCount };
  }, [state]);

  const rows = useMemo(() => {
    return ZONES.filter((z) => {
      if (statusFilter === 'ALL') return true;
      return (state.zones[z.id]?.status ?? 'pending') === statusFilter;
    });
  }, [state.zones, statusFilter]);

  const handleExportMd = () => {
    const md = generateDeliveryMarkdown(state);
    triggerFileDownload('第7201面_場景製圖交付清單.md', md, 'text/markdown;charset=utf-8');
    onNotify('已匯出 Markdown 交付總複核報告');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(state, null, 2);
    triggerFileDownload('第7201面_工作台紀錄備份.json', json, 'application/json;charset=utf-8');
    onNotify('已匯出 JSON 專案進度備份');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5">
          <p className="text-xs text-[#9aa3b2]">F 節交付與總複核 · 跨區一致性三錨點審查</p>
          <h1 className="text-2xl font-semibold text-[#e8ecf2]">
            全區交付總表與跨區總複核
          </h1>
          <p className="text-sm text-[#9aa3b2]">
            目前鎖定母圖：{mother?.label ?? state.lockedMotherId} · 擴版倍率：{SCALE_PRESETS[state.activeScale].name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>匯出 Markdown 交付表</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>匯出 JSON 備份</span>
          </button>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-white/10 text-[#9aa3b2] hover:text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置進度</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace();
                  setConfirmReset(false);
                }}
                className="px-3 py-2 text-xs bg-[#c94c42] text-white rounded-md cursor-pointer whitespace-nowrap"
              >
                確認重置
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-2 text-xs text-[#9aa3b2] hover:text-white cursor-pointer whitespace-nowrap"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: '已通過檢核區', value: `${metrics.passed} / ${ZONES.length}` },
          { label: '製作中區域', value: `${metrics.inProgress}` },
          { label: '待修正區域', value: `${metrics.needsFix}` },
          { label: '已納管鏡頭數', value: `${metrics.totalShots} / ${ZONES.length * 3}` },
          { label: '累計重出次數', value: `${metrics.totalRegens}` },
          { label: '材質卡樣圖', value: `${metrics.matCount} / 12` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#171a20] border border-white/10 rounded-lg p-4">
            <div className="text-xs text-[#8d96a6]">{kpi.label}</div>
            <div className="font-mono text-xl font-semibold text-[#e8ecf2] tabular-nums mt-1">
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Three Consistency Anchors */}
      <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#e8ecf2]">跨區一致性三個總複核錨點</h2>
          <p className="text-xs text-[#9aa3b2] mt-0.5">
            全部區域定稿後，請逐項核對接口、光色與痕跡三大一致性基準。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {THREE_ANCHORS.map((anchor) => {
            const checked = state.anchorChecks[anchor.id];
            return (
              <label
                key={anchor.id}
                className={`p-4 rounded border cursor-pointer transition-colors space-y-2 ${
                  checked
                    ? 'bg-[#3a6b5f]/15 border-[#4d9482]'
                    : 'bg-[#111317] border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#e8ecf2]">{anchor.title}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleAnchor(anchor.id)}
                    className="accent-[#3a6b5f]"
                  />
                </div>
                <p className="text-xs text-[#9aa3b2] leading-relaxed">{anchor.detail}</p>
              </label>
            );
          })}
        </div>
      </section>

      {/* Full 22-Zone Delivery Manifest Table */}
      <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <h2 className="text-base font-semibold text-[#e8ecf2]">區域交付清單（Z00–Z21）</h2>
          <div className="inline-flex items-center gap-1 p-0.5 bg-[#111317] border border-white/10 rounded-md">
            {(['ALL', 'passed', 'in_progress', 'needs_fix', 'pending'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === st ? 'bg-[#3a6b5f] text-white' : 'text-[#8d96a6] hover:text-white'
                }`}
              >
                {st === 'ALL' ? '全部' : STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[#8d96a6]">
                <th className="py-2.5 pr-3 font-medium">編號</th>
                <th className="py-2.5 pr-3 font-medium">區域名稱</th>
                <th className="py-2.5 pr-3 font-medium">樓層</th>
                <th className="py-2.5 pr-3 font-medium">尺寸（{state.activeScale}）</th>
                <th className="py-2.5 pr-3 font-medium">狀態</th>
                <th className="py-2.5 pr-3 font-medium text-right">C 清單</th>
                <th className="py-2.5 pr-3 font-medium text-right">鏡頭</th>
                <th className="py-2.5 pr-3 font-medium text-right">重出</th>
                <th className="py-2.5 pr-3 font-medium">參考圖／Seed</th>
                <th className="py-2.5 pr-3 font-medium">補充細節</th>
                <th className="py-2.5 font-medium">待修項目</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((z) => {
                const rec = state.zones[z.id];
                const dims = computeScaledDimensions(z, state.activeScale);
                const passCount = CHECKLIST_BASE.filter((c) => rec?.checklist?.[c.id]).length;
                const shotCount = Object.values(rec?.shotImages ?? {}).filter(Boolean).length;

                return (
                  <tr key={z.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onJumpToZone(z.id)}
                        className="font-semibold hover:underline cursor-pointer"
                        style={{ color: FLOOR_PALETTES[z.floor].hex }}
                      >
                        {z.code}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 text-[#e8ecf2] font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onJumpToZone(z.id)}
                        className="hover:text-[#66b59f] cursor-pointer text-left"
                      >
                        {z.name}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[#9aa3b2]">{z.floor}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#9aa3b2] whitespace-nowrap">
                      {z.id === 'Z00' ? '16:9 藍圖' : `${dims.width}×${dims.depth}×${dims.height}`}
                    </td>
                    <td
                      className={`py-2.5 pr-3 whitespace-nowrap ${
                        rec?.status === 'passed'
                          ? 'text-[#66b59f]'
                          : rec?.status === 'needs_fix'
                            ? 'text-[#e06458]'
                            : 'text-[#9aa3b2]'
                      }`}
                    >
                      {STATUS_LABELS[rec?.status ?? 'pending']}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-[#d7dde8]">
                      {passCount}/8
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-[#d7dde8]">
                      {shotCount}/3
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-[#9aa3b2]">
                      {rec?.regenCount ?? 0}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[#9aa3b2] max-w-[140px] truncate">
                      {rec?.referenceSeed || '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-[#b3bccb] max-w-[190px] truncate" title={rec?.addedDetails}>
                      {rec?.addedDetails || '—'}
                    </td>
                    <td
                      className={`py-2.5 max-w-[190px] truncate ${
                        rec?.pendingFixes ? 'text-[#e8958c]' : 'text-[#667082]'
                      }`}
                      title={rec?.pendingFixes}
                    >
                      {rec?.pendingFixes || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Optional Future Zones */}
      <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#e8ecf2]">下一輪可擴充區域清單</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-[#9aa3b2]">
          {FUTURE_ZONES.map((item) => (
            <li key={item} className="p-3 rounded bg-[#111317] border border-white/10 leading-relaxed">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
