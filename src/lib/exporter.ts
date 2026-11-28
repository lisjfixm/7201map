import { CHECKLIST_BASE, SCALE_PRESETS, STYLE_CANDIDATES } from '../data/globals';
import { ZONES } from '../data/zones';
import type { WorkbenchState, ZoneStatus } from '../types';
import { computeScaledDimensions } from './promptBuilder';

const STATUS_LABELS: Record<ZoneStatus, string> = {
  pending: '待生成',
  in_progress: '製作中',
  passed: '已通過檢核',
  needs_fix: '待重出修正',
};

export function generateDeliveryMarkdown(state: WorkbenchState): string {
  const mother = STYLE_CANDIDATES.find((c) => c.id === state.lockedMotherId);
  const scaleInfo = SCALE_PRESETS[state.activeScale];

  const lines: string[] = [
    '# 《第7201面》場景製圖交付與總複核清單',
    '',
    `- 鎖定風格母圖：${mother ? mother.label : state.lockedMotherId}`,
    `- 當前擴版規模：${scaleInfo.name}（${scaleInfo.areaMultiplier}／${scaleInfo.loopRange}）`,
    `- 跨區三錨點複核：接口[${state.anchorChecks.interfaceAligned ? '已對齊' : '未確認'}] · 光色[${state.anchorChecks.lightingAligned ? '已對齊' : '未確認'}] · 痕跡[${state.anchorChecks.wearAligned ? '已對齊' : '未確認'}]`,
    '',
    '## 區域進度總表（Z00–Z21）',
    '',
    '| 編號 | 名稱 | 樓層 | 當前尺寸（m） | 狀態 | C清單通過 | 鏡頭數 | 參考圖／Seed | 重出次數 | 補充細節 | 待修項目 |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];

  for (const zone of ZONES) {
    const rec = state.zones[zone.id];
    const dims = computeScaledDimensions(zone, state.activeScale);
    const passedCount = CHECKLIST_BASE.filter((c) => rec?.checklist?.[c.id]).length;
    const shotCount = Object.values(rec?.shotImages ?? {}).filter(Boolean).length;
    const dimText =
      zone.id === 'Z00' ? '16:9 藍圖' : `${dims.width}×${dims.depth}×${dims.height}`;

    lines.push(
      `| ${zone.code} | ${zone.name} | ${zone.floor} | ${dimText} | ${STATUS_LABELS[rec?.status ?? 'pending']} | ${passedCount}/8 | ${shotCount}/3 | ${rec?.referenceSeed || '—'} | ${rec?.regenCount ?? 0} | ${(rec?.addedDetails || '—').replace(/\|/g, '／')} | ${(rec?.pendingFixes || '—').replace(/\|/g, '／')} |`
    );
  }

  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
