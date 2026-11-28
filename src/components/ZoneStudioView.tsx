import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import {
  CHECKLIST_BASE,
  CHECKLIST_SCALE,
  CONNECTIONS,
  FLOOR_PALETTES,
  SCALE_PRESETS,
  STYLE_CANDIDATES,
} from '../data/globals';
import { MATERIAL_CARDS } from '../data/materials';
import { ZONES, ZONE_MAP } from '../data/zones';
import { composeEnglishPrompt, computeScaledDimensions } from '../lib/promptBuilder';
import { readFileAsCompressedDataUrl } from '../lib/storage';
import type {
  AuditResult,
  FloorId,
  ScalePresetId,
  ShotTypeId,
  WorkbenchState,
  ZoneProgressRecord,
  ZoneStatus,
} from '../types';

interface ZoneStudioViewProps {
  state: WorkbenchState;
  activeZoneId: string;
  onSelectZone: (zoneId: string) => void;
  onUpdateZone: (zoneId: string, updater: (prev: ZoneProgressRecord) => ZoneProgressRecord) => void;
  onChangeScale: (scale: ScalePresetId) => void;
  onOpenLightbox: (url: string, caption: string) => void;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<ZoneStatus, string> = {
  pending: '待生成',
  in_progress: '製作中',
  passed: '已通過',
  needs_fix: '待修正',
};

export const ZoneStudioView: React.FC<ZoneStudioViewProps> = ({
  state,
  activeZoneId,
  onSelectZone,
  onUpdateZone,
  onChangeScale,
  onOpenLightbox,
  onNotify,
}) => {
  const [floorFilter, setFloorFilter] = useState<'ALL' | FloorId>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeShot, setActiveShot] = useState<ShotTypeId>('establishing');
  const [promptLang, setPromptLang] = useState<'EN' | 'ZH'>('EN');
  const [includeStyleLock, setIncludeStyleLock] = useState(true);
  const [includeNegative, setIncludeNegative] = useState(true);
  const [includeSubAreaClause, setIncludeSubAreaClause] = useState(true);
  const [selectedSubArea, setSelectedSubArea] = useState('');
  const [customAtmosphereEn, setCustomAtmosphereEn] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const zone = ZONE_MAP[activeZoneId] ?? ZONES[1];
  const record = state.zones[zone.id];
  const floorPalette = FLOOR_PALETTES[zone.floor];
  const scaledDims = computeScaledDimensions(zone, state.activeScale);
  const motherCandidate = STYLE_CANDIDATES.find((c) => c.id === state.lockedMotherId);

  const filteredZones = useMemo(() => {
    return ZONES.filter((z) => {
      if (floorFilter !== 'ALL' && z.floor !== floorFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        z.code.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.subtitle.toLowerCase().includes(q)
      );
    });
  }, [floorFilter, searchQuery]);

  const relatedConnections = useMemo(() => {
    return CONNECTIONS.filter((c) => c.fromZoneId === zone.id || c.toZoneId === zone.id);
  }, [zone.id]);

  const composedEn = useMemo(() => {
    return composeEnglishPrompt({
      zone,
      shotId: activeShot,
      scale: state.activeScale,
      selectedMaterialIds: record.selectedMaterials,
      includeStyleLock,
      includeNegative,
      includeSubAreaClause,
      customAtmosphereEn,
      subAreaCode: selectedSubArea || undefined,
    });
  }, [
    zone,
    activeShot,
    state.activeScale,
    record.selectedMaterials,
    includeStyleLock,
    includeNegative,
    includeSubAreaClause,
    customAtmosphereEn,
    selectedSubArea,
  ]);

  const currentShotSpec = zone.shots.find((s) => s.id === activeShot) ?? zone.shots[0];
  const currentShotImage = record.shotImages[activeShot];

  const basePassedCount = CHECKLIST_BASE.filter((c) => record.checklist[c.id]).length;
  const scalePassedCount = CHECKLIST_SCALE.filter((c) => record.scaleChecklist[c.id]).length;
  const allBasePassed = basePassedCount === CHECKLIST_BASE.length;
  const allScalePassed = state.activeScale === 'F0' || scalePassedCount === CHECKLIST_SCALE.length;

  const zoneIndex = ZONES.findIndex((z) => z.id === zone.id);
  const prevZone = zoneIndex > 0 ? ZONES[zoneIndex - 1] : null;
  const nextZone = zoneIndex < ZONES.length - 1 ? ZONES[zoneIndex + 1] : null;

  const handleCopyPrompt = async () => {
    const text = promptLang === 'EN' ? composedEn : zone.promptZh;
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`已複製 ${zone.code}（${currentShotSpec.label}）${promptLang === 'EN' ? '英文' : '中文'}提示詞`);
    } catch {
      onNotify('剪貼簿寫入失敗，請手動選取文字複製');
    }
  };

  const handleUploadShot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file);
      onUpdateZone(zone.id, (prev) => ({
        ...prev,
        status: prev.status === 'pending' ? 'in_progress' : prev.status,
        shotImages: {
          ...prev.shotImages,
          [activeShot]: dataUrl,
        },
      }));
      onNotify(`已匯入 ${zone.code} ${currentShotSpec.label}圖稿`);
    } catch {
      onNotify('讀取圖片檔案失敗，請確認格式為 JPG、PNG 或 WebP');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleMaterial = (matId: string) => {
    onUpdateZone(zone.id, (prev) => {
      const exists = prev.selectedMaterials.includes(matId);
      return {
        ...prev,
        selectedMaterials: exists
          ? prev.selectedMaterials.filter((id) => id !== matId)
          : [...prev.selectedMaterials, matId],
      };
    });
  };

  const handleToggleChecklist = (itemId: string, isScale: boolean) => {
    onUpdateZone(zone.id, (prev) => {
      if (isScale) {
        return {
          ...prev,
          scaleChecklist: { ...prev.scaleChecklist, [itemId]: !prev.scaleChecklist[itemId] },
        };
      }
      const nextChecklist = { ...prev.checklist, [itemId]: !prev.checklist[itemId] };
      const allDone = CHECKLIST_BASE.every((c) => nextChecklist[c.id]);
      return {
        ...prev,
        checklist: nextChecklist,
        status: allDone ? 'passed' : prev.status === 'passed' ? 'in_progress' : prev.status,
      };
    });
  };

  const handleRunAiAudit = async () => {
    if (!currentShotImage) {
      onNotify('請先匯入此鏡頭圖稿後再執行規格檢核');
      return;
    }
    setIsAuditing(true);
    setAuditError(null);
    try {
      const context = [
        `空間尺寸：${scaledDims.width}×${scaledDims.depth}×${scaledDims.height} m`,
        `接口：${zone.connectionsSummary}`,
        `四面牆：${zone.walls.map((w) => `${w.side}：${w.detail}`).join('；')}`,
        `燈光與霧：${zone.lighting}；霧濃度 ${zone.fogDensity}`,
        `該層配色：${floorPalette.primaryColors}／點光：${floorPalette.pointLights}`,
      ].join('\n');

      let imagePayload = currentShotImage;
      if (!imagePayload.startsWith('data:image/')) {
        const imgRes = await fetch(imagePayload);
        if (!imgRes.ok) {
          throw new Error('無法讀取鏡頭圖稿檔案');
        }
        const blob = await imgRes.blob();
        imagePayload = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('圖片編碼失敗'));
          reader.readAsDataURL(blob);
        });
      }

      const res = await fetch('/api/audit-shot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoneCode: zone.code,
          zoneName: zone.name,
          shotLabel: currentShotSpec.label,
          scalePreset: state.activeScale,
          checklistContext: context,
          imageUrl: imagePayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '檢核服務回應失敗');
      }

      const result: AuditResult = {
        overallPass: Boolean(data.overallPass),
        summary: String(data.summary || ''),
        items: Array.isArray(data.items) ? data.items : [],
        checkedAt: new Date().toLocaleTimeString('zh-Hant', { hour12: false }),
      };

      onUpdateZone(zone.id, (prev) => {
        const nextChecklist = { ...prev.checklist };
        for (const item of result.items) {
          if (CHECKLIST_BASE.some((c) => c.id === item.id)) {
            nextChecklist[item.id] = Boolean(item.passed);
          }
        }
        const failedNotes = result.items
          .filter((i) => !i.passed)
          .map((i) => `[${i.id.toUpperCase()}] ${i.note}`)
          .join('；');

        return {
          ...prev,
          checklist: nextChecklist,
          status: result.overallPass ? 'passed' : 'needs_fix',
          pendingFixes: failedNotes || prev.pendingFixes,
          lastAudit: result,
        };
      });

      onNotify(result.overallPass ? `${zone.code} 檢核全數通過` : `${zone.code} 檢出待修正項次`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '執行檢核時發生錯誤';
      setAuditError(msg);
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Sidebar: Sequential Zone List (Z00–Z21) */}
      <aside className="lg:col-span-3 bg-[#171a20] border border-white/10 rounded-lg flex flex-col max-h-[calc(100vh-116px)] lg:sticky lg:top-20">
        <div className="p-4 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#e8ecf2]">逐區佇列（Z00–Z21）</h2>
            <span className="text-xs font-mono text-[#9aa3b2] tabular-nums">
              {ZONES.filter((z) => state.zones[z.id]?.status === 'passed').length}/{ZONES.length} 通過
            </span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7f8999] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋編號或區名..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#111317] border border-white/10 rounded-md text-[#e8ecf2] placeholder:text-[#667082] focus:outline-none focus:border-[#4d9482]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['ALL', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'Z21'] as const).map((fl) => (
              <button
                key={fl}
                type="button"
                onClick={() => setFloorFilter(fl)}
                className={`px-2 py-0.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                  floorFilter === fl
                    ? 'bg-[#3a6b5f] text-white'
                    : 'bg-[#111317] text-[#8d96a6] hover:text-white'
                }`}
              >
                {fl === 'ALL' ? '全層' : fl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-white/5 flex-1">
          {filteredZones.map((z) => {
            const rec = state.zones[z.id];
            const isActive = z.id === zone.id;
            const shotCount = Object.values(rec?.shotImages ?? {}).filter(Boolean).length;
            const passCount = CHECKLIST_BASE.filter((c) => rec?.checklist?.[c.id]).length;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  onSelectZone(z.id);
                  setSelectedSubArea('');
                  setAuditError(null);
                }}
                className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                  isActive ? 'bg-[#222933]' : 'hover:bg-white/[0.025]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold" style={{ color: FLOOR_PALETTES[z.floor].hex }}>
                    {z.code}
                  </span>
                  <span
                    className={`text-[11px] ${
                      rec?.status === 'passed'
                        ? 'text-[#66b59f]'
                        : rec?.status === 'needs_fix'
                          ? 'text-[#e06458]'
                          : 'text-[#8d96a6]'
                    }`}
                  >
                    {STATUS_LABELS[rec?.status ?? 'pending']}
                  </span>
                </div>
                <div className="text-sm font-medium text-[#e8ecf2] truncate mt-0.5">{z.name}</div>
                <div className="text-[11px] text-[#808a9b] font-mono tabular-nums mt-1">
                  {z.floor} · 鏡頭 {shotCount}/3 · C檢 {passCount}/8
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Production Viewport */}
      <div className="lg:col-span-9 space-y-6">
        {/* Zone Header & Sequential Nav */}
        <section className="bg-[#171a20] border border-white/10 rounded-lg p-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9aa3b2]">
                <span className="font-mono font-semibold" style={{ color: floorPalette.hex }}>
                  {zone.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{floorPalette.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {zone.id === 'Z00'
                    ? '正交平面藍圖 16:9'
                    : `${scaledDims.width} × ${scaledDims.depth} × ${scaledDims.height} m（${scaledDims.areaRatio}）`}
                </span>
                <span aria-hidden="true">·</span>
                <span>目標小物 {scaledDims.propTarget}</span>
              </div>
              <h1 className="text-2xl font-semibold text-[#e8ecf2]">
                {zone.name}
                <span className="text-base font-normal text-[#9aa3b2] ml-2">{zone.subtitle}</span>
              </h1>
              <p className="text-sm text-[#b3bccb]">{zone.role}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!prevZone}
                onClick={() => prevZone && onSelectZone(prevZone.id)}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-white/15 rounded-md text-[#d7dde8] hover:bg-white/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{prevZone ? prevZone.code : '首區'}</span>
              </button>
              <button
                type="button"
                disabled={!nextZone}
                onClick={() => {
                  if (!nextZone) return;
                  if (!allBasePassed) {
                    onNotify(`提醒：${zone.code} 尚未通過全部 C 清單（${basePassedCount}/8），依規範應先完成檢核`);
                  }
                  onSelectZone(nextZone.id);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs bg-[#2c584d] hover:bg-[#3a6b5f] text-white rounded-md disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <span>下一區 {nextZone ? nextZone.code : '末區'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Reference Anchors Strip */}
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#9aa3b2]">
            <div className="flex flex-wrap items-center gap-4">
              <span>參考母圖：{motherCandidate?.label ?? state.lockedMotherId}</span>
              <span aria-hidden="true">·</span>
              <span>配色：{floorPalette.primaryColors}</span>
              <span aria-hidden="true">·</span>
              <span>點光：{floorPalette.pointLights}</span>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#111317] border border-white/10 rounded-md">
              {(['F0', 'A', 'B', 'C'] as ScalePresetId[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => {
                    onChangeScale(sc);
                    setSelectedSubArea('');
                  }}
                  className={`px-2 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                    state.activeScale === sc ? 'bg-[#3a6b5f] text-white' : 'text-[#8d96a6] hover:text-white'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3-Shot Media Deck & Vision QA */}
        <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#111317] border border-white/10 rounded-md">
              {zone.shots.map((shot) => {
                const hasImg = Boolean(record.shotImages[shot.id]);
                return (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => {
                      setActiveShot(shot.id);
                      setAuditError(null);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      activeShot === shot.id
                        ? 'bg-[#3a6b5f] text-white'
                        : 'text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    {shot.label}
                    {hasImg ? ' · 已納管' : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadShot}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{currentShotImage ? '替換圖稿' : '匯入此鏡頭圖稿'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateZone(zone.id, (prev) => ({
                    ...prev,
                    regenCount: prev.regenCount + 1,
                    status: 'in_progress',
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>記錄重出（{record.regenCount}）</span>
              </button>
              <button
                type="button"
                disabled={!currentShotImage || isAuditing}
                onClick={handleRunAiAudit}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                {isAuditing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                <span>{isAuditing ? '檢核中...' : '執行 C 清單視覺檢核'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 space-y-2.5">
              {currentShotImage ? (
                <div className="relative aspect-video w-full overflow-hidden rounded border border-white/10 bg-[#111317] group">
                  <img
                    src={currentShotImage}
                    alt={`${zone.code} ${currentShotSpec.label}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLightbox(currentShotImage, `${zone.code} ${zone.name} · ${currentShotSpec.label}`)
                    }
                    className="absolute right-2.5 top-2.5 p-2 bg-black/75 text-white rounded border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="放大檢視"
                  >
                    <Expand className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-video w-full rounded border border-dashed border-white/15 bg-[#121419] hover:border-[#4d9482] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
                >
                  <Upload className="w-6 h-6 text-[#647082] mb-2" />
                  <p className="text-sm font-medium text-[#d7dde8]">
                    尚未納管 {zone.code}「{currentShotSpec.label}」圖稿
                  </p>
                  <p className="text-xs text-[#8d96a6] mt-1 max-w-md">{currentShotSpec.descZh}</p>
                  <p className="text-xs text-[#66b59f] mt-3">
                    可複製下方組合提示詞出圖後，點擊此處匯入審核
                  </p>
                </div>
              )}
              <p className="text-xs text-[#9aa3b2]">
                鏡頭構圖規範：{currentShotSpec.descZh}
              </p>
            </div>

            {/* AI Audit Report or Framing Spec */}
            <div className="xl:col-span-5 space-y-3">
              <div className="text-xs font-semibold text-[#e8ecf2]">鏡頭檢核與結果摘要</div>

              {auditError && (
                <div className="p-3 rounded border border-[#c94c42]/50 bg-[#c94c42]/10 text-xs text-[#f09b93] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{auditError}</span>
                </div>
              )}

              {record.lastAudit ? (
                <div className="p-3.5 rounded bg-[#111317] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={
                        record.lastAudit.overallPass
                          ? 'text-[#66b59f] font-semibold'
                          : 'text-[#e06458] font-semibold'
                      }
                    >
                      {record.lastAudit.overallPass ? '綜合判定：符合規範' : '綜合判定：存在不合格項目'}
                    </span>
                    <span className="font-mono text-[#7f8999] tabular-nums">
                      {record.lastAudit.checkedAt}
                    </span>
                  </div>
                  <p className="text-xs text-[#c5cdd9] leading-relaxed">{record.lastAudit.summary}</p>
                  <ul className="space-y-1.5 pt-2 border-t border-white/10 max-h-48 overflow-y-auto pr-1">
                    {record.lastAudit.items.map((it) => (
                      <li key={it.id} className="text-[11px] flex items-start gap-2">
                        <span
                          className={`font-mono uppercase shrink-0 ${
                            it.passed ? 'text-[#66b59f]' : 'text-[#e06458]'
                          }`}
                        >
                          {it.id} {it.passed ? '通過' : '未過'}
                        </span>
                        <span className="text-[#9aa3b2]">{it.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-4 rounded bg-[#111317] border border-white/10 text-xs text-[#9aa3b2] space-y-2 leading-relaxed">
                  <p>點選「執行 C 清單視覺檢核」，將透過視覺模型自動比對此鏡頭是否出現可讀文字、人物、過度寫實光澤或接口矛盾，並自動標註下方 8 項檢查表。</p>
                  <p className="text-[#7f8999]">
                    相關接口（{relatedConnections.length} 條）：
                  </p>
                  <ul className="space-y-1 text-[#c5cdd9]">
                    {relatedConnections.map((c) => (
                      <li key={c.id}>
                        {c.from} → {c.to}：{c.interfaceName}（{c.visibleBeyondLight}）
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Prompt Assembler (Style Lock + Zone + Materials + Scale + Negative) */}
        <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#e8ecf2]">
                提示詞組裝器（風格鎖＋本區＋材質卡＋擴版倍率）
              </h2>
              <p className="text-xs text-[#9aa3b2] mt-0.5">
                已自動套用 {SCALE_PRESETS[state.activeScale].name} 與「{currentShotSpec.label}」構圖指令，可直接整段複製送出。
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 p-0.5 bg-[#111317] border border-white/10 rounded-md">
                {(['EN', 'ZH'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setPromptLang(lang)}
                    className={`px-2.5 py-1 text-xs font-mono rounded cursor-pointer ${
                      promptLang === lang ? 'bg-[#3a6b5f] text-white' : 'text-[#8d96a6] hover:text-white'
                    }`}
                  >
                    {lang === 'EN' ? '英文出圖版' : '中文對照版'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>複製完整提示詞</span>
              </button>
            </div>
          </div>

          {/* Options Row */}
          {promptLang === 'EN' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#c5cdd9]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeStyleLock}
                    onChange={(e) => setIncludeStyleLock(e.target.checked)}
                    className="accent-[#3a6b5f]"
                  />
                  <span>附加 1.1 全局風格鎖</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeNegative}
                    onChange={(e) => setIncludeNegative(e.target.checked)}
                    className="accent-[#3a6b5f]"
                  />
                  <span>附加 5. 負面提示詞</span>
                </label>
                {(state.activeScale === 'B' || state.activeScale === 'C') && (
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSubAreaClause}
                      onChange={(e) => setIncludeSubAreaClause(e.target.checked)}
                      className="accent-[#3a6b5f]"
                    />
                    <span>連接點鏡頭附加子區銜接句</span>
                  </label>
                )}
              </div>

              {/* Sub-Area selector when Scale B or C */}
              {state.activeScale === 'B' && zone.id !== 'Z00' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#8d96a6]">聚焦子區（B 版）：</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubArea('')}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      !selectedSubArea
                        ? 'border-[#4d9482] bg-[#3a6b5f]/25 text-white'
                        : 'border-white/10 text-[#9aa3b2]'
                    }`}
                  >
                    全區總覽
                  </button>
                  {zone.subAreasB.map((sb) => (
                    <button
                      key={sb.code}
                      type="button"
                      onClick={() => setSelectedSubArea(`${sb.code} (${sb.label})`)}
                      className={`px-2.5 py-1 rounded border cursor-pointer ${
                        selectedSubArea.startsWith(sb.code)
                          ? 'border-[#4d9482] bg-[#3a6b5f]/25 text-white'
                          : 'border-white/10 text-[#9aa3b2]'
                      }`}
                    >
                      {sb.code} · {sb.label}
                    </button>
                  ))}
                </div>
              )}

              {state.activeScale === 'C' && zone.id !== 'Z00' && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#8d96a6] mr-1">聚焦網格子房（C 版）：</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubArea('')}
                    className={`px-2 py-1 rounded border cursor-pointer ${
                      !selectedSubArea
                        ? 'border-[#4d9482] bg-[#3a6b5f]/25 text-white'
                        : 'border-white/10 text-[#9aa3b2]'
                    }`}
                  >
                    全網格
                  </button>
                  {zone.subAreasC.cells.map((cell) => {
                    const code = `${zone.code}/C-${cell.code}`;
                    return (
                      <button
                        key={cell.code}
                        type="button"
                        onClick={() => setSelectedSubArea(`${code} (${cell.label})`)}
                        className={`px-2 py-1 rounded border font-mono cursor-pointer ${
                          selectedSubArea.startsWith(code)
                            ? 'border-[#4d9482] bg-[#3a6b5f]/25 text-white'
                            : 'border-white/10 text-[#9aa3b2]'
                        }`}
                      >
                        {cell.code} {cell.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Material Card toggles */}
              <div className="space-y-1.5">
                <div className="text-xs text-[#8d96a6]">
                  掛載材質卡（已選 {record.selectedMaterials.length} 張，建議：{zone.recommendedMaterials.join('、')}）：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MATERIAL_CARDS.map((m) => {
                    const active = record.selectedMaterials.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleToggleMaterial(m.id)}
                        className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[#4d9482] bg-[#3a6b5f]/25 text-[#e8ecf2]'
                            : 'border-white/10 bg-[#111317] text-[#8d96a6] hover:text-white'
                        }`}
                      >
                        <span className="font-mono">{m.code}</span> {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional D-section atmosphere enhancer */}
              <div>
                <label className="block text-xs text-[#8d96a6] mb-1">
                  D 節授權自訂氛圍補充（英文，選填，例如：extra damp water streaks, cobwebs near ceiling pipes）
                </label>
                <input
                  type="text"
                  value={customAtmosphereEn}
                  onChange={(e) => setCustomAtmosphereEn(e.target.value)}
                  placeholder="輸入不違反 C 清單之細節補充句..."
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#111317] border border-white/10 rounded-md text-[#e8ecf2] placeholder:text-[#5d6678] focus:outline-none focus:border-[#4d9482]"
                />
              </div>
            </div>
          )}

          <pre className="p-4 rounded bg-[#111317] border border-white/10 text-xs font-mono text-[#d7dde8] whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto select-all">
            {promptLang === 'EN' ? composedEn : zone.promptZh}
          </pre>
        </section>

        {/* Four-Wall & Environment Specification Grid */}
        <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#e8ecf2]">四面牆材質層次與空間規格</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {zone.walls.map((w) => (
              <div key={w.side} className="p-3.5 rounded bg-[#111317] border border-white/10 space-y-1">
                <div className="text-xs font-semibold text-[#66b59f]">{w.side}</div>
                <p className="text-xs text-[#c5cdd9] leading-relaxed">{w.detail}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10 text-xs">
            <div>
              <div className="text-[#8d96a6] font-medium mb-1">天花與管線</div>
              <p className="text-[#c5cdd9] leading-relaxed">{zone.ceiling}</p>
            </div>
            <div>
              <div className="text-[#8d96a6] font-medium mb-1">地面與磨損</div>
              <p className="text-[#c5cdd9] leading-relaxed">{zone.floorSurface}</p>
            </div>
            <div>
              <div className="text-[#8d96a6] font-medium mb-1">道具與異象掛點</div>
              <p className="text-[#c5cdd9] leading-relaxed">
                {zone.propsSummary}；異象：{zone.anomalies}
              </p>
            </div>
          </div>
        </section>

        {/* Section C Self-Check Checklist + Production Log */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#e8ecf2]">
                  C 節自我檢查清單（全部通過始進下一區）
                </h2>
                <p className="text-xs text-[#9aa3b2] mt-0.5">
                  基礎檢核 {basePassedCount}/{CHECKLIST_BASE.length}
                  {state.activeScale !== 'F0'
                    ? ` · 擴版檢核 ${scalePassedCount}/${CHECKLIST_SCALE.length}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const targetVal = !allBasePassed;
                  const nextBase: Record<string, boolean> = {};
                  CHECKLIST_BASE.forEach((c) => {
                    nextBase[c.id] = targetVal;
                  });
                  onUpdateZone(zone.id, (prev) => ({
                    ...prev,
                    checklist: nextBase,
                    status: targetVal ? 'passed' : 'in_progress',
                  }));
                }}
                className="text-xs text-[#66b59f] hover:underline cursor-pointer whitespace-nowrap"
              >
                {allBasePassed ? '取消全選' : '標記全數通過'}
              </button>
            </div>

            <div className="space-y-2">
              {CHECKLIST_BASE.map((item) => {
                const checked = Boolean(record.checklist[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#3a6b5f]/15 border-[#3a6b5f]/50 text-[#e8ecf2]'
                        : 'bg-[#111317] border-white/10 text-[#b3bccb] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleChecklist(item.id, false)}
                      className="mt-0.5 accent-[#3a6b5f]"
                    />
                    <span className="leading-relaxed">
                      <span className="font-mono text-[#7f8999] mr-1.5">{item.id.toUpperCase()}</span>
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>

            {state.activeScale !== 'F0' && (
              <div className="pt-4 border-t border-white/10 space-y-2">
                <div className="text-xs font-semibold text-[#e8ecf2]">
                  三級擴版自我檢查（{SCALE_PRESETS[state.activeScale].name}）
                </div>
                {CHECKLIST_SCALE.map((item) => {
                  const checked = Boolean(record.scaleChecklist[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#3a6b5f]/15 border-[#3a6b5f]/50 text-[#e8ecf2]'
                          : 'bg-[#111317] border-white/10 text-[#b3bccb] hover:border-white/20'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleChecklist(item.id, true)}
                        className="mt-0.5 accent-[#3a6b5f]"
                      />
                      <span className="leading-relaxed">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Zone Production Record (B.6 & F) */}
          <div className="xl:col-span-5 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#e8ecf2] border-b border-white/10 pb-3">
              交付紀錄（B.6／F 節）
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#8d96a6] mb-1">區域狀態</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['pending', 'in_progress', 'passed', 'needs_fix'] as ZoneStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateZone(zone.id, (prev) => ({ ...prev, status: st }))}
                      className={`px-2.5 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                        record.status === st
                          ? st === 'passed'
                            ? 'bg-[#2c584d] border-[#4d9482] text-white'
                            : st === 'needs_fix'
                              ? 'bg-[#c94c42]/25 border-[#c94c42] text-[#f5b4ad]'
                              : 'bg-[#2a313d] border-white/30 text-white'
                          : 'bg-[#111317] border-white/10 text-[#9aa3b2] hover:text-white'
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#8d96a6] mb-1">採用參考圖／Seed 紀錄</label>
                <input
                  type="text"
                  value={record.referenceSeed}
                  onChange={(e) =>
                    onUpdateZone(zone.id, (prev) => ({ ...prev, referenceSeed: e.target.value }))
                  }
                  placeholder="例如：mother-z02 + Z00, seed 482910"
                  className="w-full px-3 py-2 bg-[#111317] border border-white/10 rounded-md font-mono text-xs text-[#e8ecf2] placeholder:text-[#5d6678] focus:outline-none focus:border-[#4d9482]"
                />
              </div>

              <div>
                <label className="block text-[#8d96a6] mb-1">D 節自行補充細節</label>
                <textarea
                  rows={3}
                  value={record.addedDetails}
                  onChange={(e) =>
                    onUpdateZone(zone.id, (prev) => ({ ...prev, addedDetails: e.target.value }))
                  }
                  placeholder="記錄補充的散落紙張、鏽斑、水痕、蜘蛛網或環境敘事小物..."
                  className="w-full px-3 py-2 bg-[#111317] border border-white/10 rounded-md text-xs text-[#e8ecf2] placeholder:text-[#5d6678] focus:outline-none focus:border-[#4d9482]"
                />
              </div>

              <div>
                <label className="block text-[#8d96a6] mb-1">待修項目（不合格重出原因）</label>
                <textarea
                  rows={3}
                  value={record.pendingFixes}
                  onChange={(e) =>
                    onUpdateZone(zone.id, (prev) => ({ ...prev, pendingFixes: e.target.value }))
                  }
                  placeholder="記錄門型不符、光向偏移或出現可讀文字等待修項..."
                  className="w-full px-3 py-2 bg-[#111317] border border-white/10 rounded-md text-xs text-[#e8ecf2] placeholder:text-[#5d6678] focus:outline-none focus:border-[#4d9482]"
                />
              </div>

              {allBasePassed && allScalePassed && (
                <div className="p-3 rounded bg-[#2c584d]/25 border border-[#4d9482]/50 text-xs text-[#a5dfd0] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>本區自我檢查已全數通過，可推進至下一區。</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
