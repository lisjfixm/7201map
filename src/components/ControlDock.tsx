import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FLOOR_META,
  MAIN_ROUTE_ORDER,
  SCALE_ORDER,
  SCALE_PRESETS,
  ZONES,
  computeScaledCameras,
  getZoneScaledMetrics,
  type CameraPresetSpec,
  type FloorKey,
  type ScalePreset,
  type SubAreaSpec,
  type ZoneId,
  type ZoneSpec,
} from '../data/laboratoryData';
import type { GameLang } from '../data/puzzleEngine';
import {
  QUALITY_ORDER,
  QUALITY_PROFILES,
  type QualityPreset,
} from '../three/qualityConfig';
import {
  IconChecklist,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconClose,
  IconCubeExport,
  IconDoor,
  IconDocument,
  IconDownload,
  IconFilm,
  IconGrid,
  IconKey,
  IconLayers,
  IconSliders,
  IconSwatch,
  IconWalk,
} from './Icons';

interface ControlDockProps {
  zone: ZoneSpec;
  scalePreset: ScalePreset;
  qualityPreset: QualityPreset;
  activeSubArea: SubAreaSpec | null;
  cameraMode: CameraPresetSpec['id'] | 'walk';
  loopLevel: number;
  filmFilter: boolean;
  collapsed: boolean;
  gameLang: GameLang;
  puzzlesSolvedCount: number;
  puzzlesTotalCount: number;
  onToggleCollapsed: () => void;
  onSelectZone: (id: ZoneId) => void;
  onSelectScale: (scale: ScalePreset) => void;
  onSelectQuality: (quality: QualityPreset) => void;
  onSelectSubArea: (sub: SubAreaSpec | null) => void;
  onSelectCamera: (mode: CameraPresetSpec['id'] | 'walk') => void;
  onSelectLoop: (loop: number) => void;
  onToggleFilmFilter: () => void;
  onSelectLang: (lang: GameLang) => void;
  onOpenPuzzles: () => void;
  onOpenMaterials: () => void;
  onOpenAudit: () => void;
  onOpenSettings: () => void;
  onOpenSave: () => void;
  onCaptureSnapshot: () => void;
  onExportGlb: () => void;
  onEnterPlayMode: () => void;
}

type PopoverKind = 'zones' | 'doors' | 'subareas' | 'params' | null;

const FLOOR_ORDER: FloorKey[] = ['PLAN', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'LOOP5'];

export const ControlDock: React.FC<ControlDockProps> = ({
  zone,
  scalePreset,
  qualityPreset,
  activeSubArea,
  cameraMode,
  loopLevel,
  filmFilter,
  collapsed,
  gameLang,
  puzzlesSolvedCount,
  puzzlesTotalCount,
  onToggleCollapsed,
  onSelectZone,
  onSelectScale,
  onSelectQuality,
  onSelectSubArea,
  onSelectCamera,
  onSelectLoop,
  onToggleFilmFilter,
  onSelectLang,
  onOpenPuzzles,
  onOpenMaterials,
  onOpenAudit,
  onOpenSettings,
  onOpenSave,
  onCaptureSnapshot,
  onExportGlb,
  onEnterPlayMode,
}) => {
  const [activePopover, setActivePopover] = useState<PopoverKind>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  // Close the popover on outside pointer-down or Escape.
  useEffect(() => {
    if (!activePopover) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setActivePopover(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePopover(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activePopover]);

  const groupedZones = useMemo(() => {
    return FLOOR_ORDER.map((fk) => ({
      floor: fk,
      meta: FLOOR_META[fk],
      items: ZONES.filter((z) => z.floor === fk),
    }));
  }, []);

  const metrics = useMemo(() => getZoneScaledMetrics(zone, scalePreset), [zone, scalePreset]);
  const scaledCameras = useMemo(() => computeScaledCameras(zone, scalePreset), [zone, scalePreset]);
  const qualityProfile = QUALITY_PROFILES[qualityPreset];

  const routeIdx = MAIN_ROUTE_ORDER.indexOf(zone.id);
  const prevId = MAIN_ROUTE_ORDER[(routeIdx - 1 + MAIN_ROUTE_ORDER.length) % MAIN_ROUTE_ORDER.length];
  const nextId = MAIN_ROUTE_ORDER[(routeIdx + 1) % MAIN_ROUTE_ORDER.length];

  const togglePopover = (kind: Exclude<PopoverKind, null>) => {
    setActivePopover((prev) => (prev === kind ? null : kind));
  };

  const handleStep = (id: ZoneId) => {
    setActivePopover(null);
    onSelectZone(id);
  };

  return (
    <div
      ref={dockRef}
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      className="fixed bottom-0 sm:bottom-4 left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(1180px,95vw)] z-20 pointer-events-none select-none"
    >
      <div
        style={{
          transform: collapsed ? 'translateY(calc(100% - 26px))' : 'translateY(0)',
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Popover 1: Full architectural zone directory */}
        {!collapsed && activePopover === 'zones' && (
          <div className="pointer-events-auto mb-2.5 studio-panel border border-white/[0.1] rounded-lg p-4 sm:p-5 max-h-[50dvh] sm:max-h-[58vh] overflow-y-auto overscroll-contain thin-scroll animate-panel-reveal">
            <div className="flex items-baseline justify-between gap-3 pb-3 mb-4 border-b border-white/[0.08]">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-editorial text-sm font-semibold tracking-wider text-[#f2f3f4]">
                  設施空間目錄
                </h2>
                <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                  Z00 總圖 · 其餘 {ZONES.filter((z) => z.id !== 'Z00').length} 區
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="關閉空間目錄"
                className="p-1 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4">
              {groupedZones.map((group) => (
                <div key={group.floor} className="space-y-1">
                  <div className="text-[11px] font-medium tracking-wider text-[#9ba3ad] pb-1.5 mb-1 border-b border-white/[0.07]">
                    {group.meta.label}
                  </div>
                  {group.items.map((item) => {
                    const active = item.id === zone.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleStep(item.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center gap-2 cursor-pointer ${
                          active
                            ? 'bg-[#213a32] text-[#f4f6f5] font-medium'
                            : 'text-[#aeb4bc] hover:bg-white/[0.05] hover:text-[#f2f3f4]'
                        }`}
                      >
                        <span
                          className={`font-mono-tabular text-[11px] shrink-0 ${
                            active ? 'text-[#8bc9b5]' : 'text-[#7b8f88]'
                          }`}
                        >
                          {item.id}
                        </span>
                        <span className="truncate">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Popover 2: Connected Doorways Topology */}
        {!collapsed && activePopover === 'doors' && (
          <div className="pointer-events-auto mb-2.5 studio-panel border border-white/[0.1] rounded-lg p-4 max-w-xl mx-auto max-h-[46dvh] sm:max-h-[54vh] overflow-y-auto overscroll-contain thin-scroll animate-panel-reveal">
            <div className="flex items-baseline justify-between gap-3 pb-3 mb-3 border-b border-white/[0.08]">
              <div className="flex items-baseline gap-2">
                <h2 className="font-editorial text-sm font-semibold tracking-wider text-[#f2f3f4]">
                  {zone.id} 連通門洞
                </h2>
                <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                  {zone.connections.length} 處接口
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="關閉連通門洞列表"
                className="p-1 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {zone.connections.map((conn) => (
                <button
                  key={conn.targetId ?? conn.label}
                  type="button"
                  disabled={!conn.targetId}
                  onClick={() => conn.targetId && handleStep(conn.targetId)}
                  className={`w-full text-left px-3 py-2.5 rounded-md text-xs transition-colors flex items-center justify-between gap-3 ${
                    conn.targetId
                      ? 'hover:bg-white/[0.05] text-[#eceef0] cursor-pointer'
                      : 'text-[#8a939e] cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{conn.label}</div>
                    <div className="text-[11px] text-[#8a939e] mt-0.5 leading-relaxed">
                      {conn.doorType} · 門後視野：{conn.behindSight}
                    </div>
                  </div>
                  {conn.targetId && (
                    <span className="font-mono-tabular text-[11px] text-[#8bc9b5] shrink-0">
                      前往 {conn.targetId}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Popover 3: Scale B/C Sub-Area Grid */}
        {!collapsed && activePopover === 'subareas' && metrics.subAreas.length > 0 && (
          <div className="pointer-events-auto mb-2.5 studio-panel border border-white/[0.1] rounded-lg p-4 max-w-2xl mx-auto max-h-[48dvh] sm:max-h-[56vh] overflow-y-auto overscroll-contain thin-scroll animate-panel-reveal">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.08]">
              <div className="flex items-baseline gap-2">
                <h2 className="font-editorial text-sm font-semibold tracking-wider text-[#f2f3f4]">
                  {zone.id} 擴版分區
                </h2>
                <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                  {SCALE_PRESETS[scalePreset].name} · {metrics.subAreas.length} 子區 · {metrics.displayDims}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSubArea(null);
                    onSelectCamera('connection');
                    setActivePopover(null);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-[#1e342d] hover:bg-[#27443b] text-[#d9f2e8] transition-colors cursor-pointer"
                >
                  跳至連接開口
                </button>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  aria-label="關閉分區目錄"
                  className="p-1 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <IconClose className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`grid gap-2 ${
                scalePreset === 'C' && metrics.gridCols === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-2'
              }`}
            >
              {metrics.subAreas.map((sub) => {
                const isSelected = activeSubArea?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      onSelectSubArea(sub);
                      setActivePopover(null);
                    }}
                    className={`text-left px-3 py-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#5fa38d]/70 bg-[#1a2e28] text-white'
                        : sub.isSpine
                          ? 'border-white/[0.1] bg-white/[0.03] hover:border-[#5fa38d]/45 text-[#e4e7ea]'
                          : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16] text-[#cbd0d6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-tabular text-[11px] text-[#8bc9b5] font-medium">
                        {sub.id}
                      </span>
                      {sub.isSpine && (
                        <span className="text-[10px] text-[#c8a56a]">主脊</span>
                      )}
                    </div>
                    <div className="font-medium mt-1 truncate">{sub.label}</div>
                    <div className="text-[11px] text-[#8a939e] mt-0.5 line-clamp-2 leading-snug">
                      {sub.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Popover 4: Curated Environment & Rendering Parameters (Quality / Scale / Loop / Film) */}
        {!collapsed && activePopover === 'params' && (
          <div className="pointer-events-auto mb-2.5 studio-panel border border-white/[0.1] rounded-lg p-4 sm:p-5 max-w-2xl ml-auto animate-panel-reveal">
            <div className="flex items-baseline justify-between gap-3 pb-3 mb-4 border-b border-white/[0.08]">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-editorial text-sm font-semibold tracking-wider text-[#f2f3f4]">
                  環境與渲染參數
                </h2>
                <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                  PBR 光影 · 擴版尺度 · 週目霧氣
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="關閉參數設定"
                className="p-1 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Quality Tier */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[#c5cbd3] font-medium">渲染與細節畫質</span>
                  <span className="text-[11px] text-[#c8a56a]">{qualityProfile.label}</span>
                </div>
                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-md bg-black/35 border border-white/[0.07]"
                  role="group"
                  aria-label="細節與物理渲染畫質切換"
                >
                  {QUALITY_ORDER.map((qId) => {
                    const prof = QUALITY_PROFILES[qId];
                    const active = qualityPreset === qId;
                    return (
                      <button
                        key={qId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectQuality(qId)}
                        title={`${prof.label}：${prof.description}`}
                        className={`py-1.5 rounded text-xs transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#6b532b] text-[#fcf4e6] font-medium'
                            : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        {prof.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale Tier */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[#c5cbd3] font-medium">場地擴版規模</span>
                  <span className="text-[11px] font-mono-tabular text-[#8bc9b5]">
                    {SCALE_PRESETS[scalePreset].areaLabel}
                  </span>
                </div>
                <div
                  className="grid grid-cols-4 gap-1 p-1 rounded-md bg-black/35 border border-white/[0.07]"
                  role="group"
                  aria-label="三級場地擴版切換"
                >
                  {SCALE_ORDER.map((sc) => {
                    const active = scalePreset === sc;
                    return (
                      <button
                        key={sc}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectScale(sc)}
                        title={`${SCALE_PRESETS[sc].name}（${SCALE_PRESETS[sc].areaLabel} · ${SCALE_PRESETS[sc].partitionLabel}）`}
                        className={`py-1.5 rounded text-xs font-mono-tabular transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2a5448] text-white font-medium'
                            : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        {sc}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Loop Level */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[#c5cbd3] font-medium">週目與霧氣濃度</span>
                  <span className="text-[11px] font-mono-tabular text-[#d98c86]">
                    第 {loopLevel} 週目
                  </span>
                </div>
                <div
                  className="grid grid-cols-5 gap-1 p-1 rounded-md bg-black/35 border border-white/[0.07]"
                  role="group"
                  aria-label="週目切換"
                >
                  {[1, 2, 3, 4, 5].map((lv) => {
                    const active = loopLevel === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectLoop(lv)}
                        className={`py-1.5 rounded text-xs font-mono-tabular transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#732e29] text-[#fceaea] font-medium'
                            : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        {lv}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Film Grain & Optical Vignette Filter */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[#c5cbd3] font-medium">底片顆粒與暗角濾鏡</span>
                  <span className="text-[11px] text-[#8a939e]">{filmFilter ? '已開啟' : '已關閉'}</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleFilmFilter}
                  aria-pressed={filmFilter}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                    filmFilter
                      ? 'bg-[#1a2e28] border-[#5fa38d]/50 text-[#e1f5ee]'
                      : 'bg-black/35 border-white/[0.08] text-[#9aa1aa] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <IconFilm className="w-3.5 h-3.5" />
                    <span>類比膠片質感疊加</span>
                  </span>
                  <span className="font-mono-tabular text-[11px]">
                    {filmFilter ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Minimal Centered Collapse Handle (seamlessly joined into top edge) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="切換控制列（快捷鍵 H）"
            className="pointer-events-auto relative z-10 -mb-px flex items-center gap-1.5 px-3.5 py-1 bg-[#121519] border border-b-0 border-white/[0.1] rounded-t-md text-[11px] text-[#9aa1aa] hover:text-[#f2f3f4] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <IconChevronUp className="w-3.5 h-3.5" />
            ) : (
              <IconChevronDown className="w-3.5 h-3.5" />
            )}
            <span className="whitespace-nowrap">{collapsed ? '展開控制台' : '收合控制台'}</span>
          </button>
        </div>

        {/* Main Uncluttered 3-Zone Architectural Console Bar */}
        <div className="pointer-events-auto studio-dock-surface border border-white/[0.1] rounded-lg px-2.5 sm:px-3.5 py-2 max-h-[36dvh] overflow-y-auto sm:max-h-none sm:overflow-visible thin-scroll">
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            {/* Zone 1 (Left): Architectural Location & Doorways */}
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => handleStep(prevId)}
                title={`上一區 (${prevId})`}
                aria-label={`上一區 (${prevId})`}
                className="w-8 h-8 flex items-center justify-center rounded-md text-[#a4aab2] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <IconChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => togglePopover('zones')}
                aria-expanded={activePopover === 'zones'}
                className={`flex items-center gap-2 h-8 px-2.5 rounded-md border text-xs transition-colors cursor-pointer min-w-0 max-w-[168px] sm:max-w-[210px] ${
                  activePopover === 'zones'
                    ? 'bg-[#1c312b] border-[#5fa38d]/55 text-white'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/[0.08] text-[#eef0f2]'
                }`}
              >
                <IconLayers className="w-3.5 h-3.5 text-[#7cc4ab] shrink-0" />
                <span className="font-mono-tabular text-[#8bc9b5] font-medium shrink-0">
                  {zone.id}
                </span>
                <span className="truncate">{zone.name}</span>
              </button>

              <button
                type="button"
                onClick={() => handleStep(nextId)}
                title={`下一區 (${nextId})`}
                aria-label={`下一區 (${nextId})`}
                className="w-8 h-8 flex items-center justify-center rounded-md text-[#a4aab2] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <IconChevronRight className="w-4 h-4" />
              </button>

              <div className="hidden sm:block w-px h-4 bg-white/[0.09] mx-1" aria-hidden="true" />

              <button
                type="button"
                onClick={() => togglePopover('doors')}
                aria-expanded={activePopover === 'doors'}
                title="查看本區連通門洞與跳轉"
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  activePopover === 'doors'
                    ? 'bg-[#1c312b] text-[#eef5f2]'
                    : 'text-[#aeb4bc] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <IconDoor className="w-3.5 h-3.5 text-[#9ca4ae]" />
                <span>接口</span>
                <span className="font-mono-tabular text-[11px] text-[#8a939e]">
                  {zone.connections.length}
                </span>
              </button>

              {metrics.subAreas.length > 0 && (
                <button
                  type="button"
                  onClick={() => togglePopover('subareas')}
                  aria-expanded={activePopover === 'subareas'}
                  title="切換擴版分區鏡頭"
                  className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    activePopover === 'subareas' || activeSubArea
                      ? 'bg-[#1c312b] text-[#eef5f2]'
                      : 'text-[#aeb4bc] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <IconGrid className="w-3.5 h-3.5 text-[#7cc4ab]" />
                  <span>{activeSubArea ? activeSubArea.shortCode : `分區 ${metrics.subAreas.length}`}</span>
                </button>
              )}
            </div>

            {/* Zone 2 (Center): Camera Segmented Control + Single Dominant Primary CTA */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-black/40 border border-white/[0.07]">
                {(['main', 'connection', 'wall'] as const).map((cid, idx) => {
                  const active = !activeSubArea && cameraMode === cid;
                  const shortLabel =
                    idx === 0
                      ? '主景'
                      : idx === 1
                        ? scalePreset === 'B' || scalePreset === 'C'
                          ? '子區開口'
                          : '連接點'
                        : '特寫';
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        onSelectSubArea(null);
                        onSelectCamera(cid);
                      }}
                      title={scaledCameras[idx]?.description}
                      className={`h-7 px-2.5 rounded text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white/[0.12] text-[#f5f6f7] font-medium'
                          : 'text-[#939aa3] hover:text-[#e4e7ea]'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="enter-first-person-btn"
                onClick={() => {
                  setActivePopover(null);
                  onSelectSubArea(null);
                  onEnterPlayMode();
                }}
                title="進入第一人稱沉浸遊玩模式（WASD 移動、滑鼠/觸控環視、F 手電筒、C 蹲伏、E 互動與開門）"
                className="studio-cta-primary flex items-center gap-1.5 h-8 px-3.5 rounded-md text-xs font-medium tracking-wide text-[#f4faf7] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconWalk className="w-3.5 h-3.5 text-[#a9e4d0]" />
                <span>第一人稱遊玩</span>
              </button>
            </div>

            {/* Zone 3 (Right): Progressive Parameters, Drawers & Export */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="params-popover-btn"
                onClick={() => togglePopover('params')}
                aria-expanded={activePopover === 'params'}
                title="調整渲染畫質、擴版規模、週目霧氣與底片濾鏡"
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePopover === 'params'
                    ? 'bg-[#262118] border-[#c8a56a]/55 text-[#f6e8cf]'
                    : 'bg-white/[0.02] hover:bg-white/[0.06] border-white/[0.08] text-[#c5cbd3]'
                }`}
              >
                <IconSliders className="w-3.5 h-3.5 text-[#c8a56a] shrink-0" />
                <span className="hidden sm:inline">參數</span>
                <span className="font-mono-tabular text-[11px] text-[#98a1ac]">
                  {scalePreset}·L{loopLevel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onOpenPuzzles();
                }}
                title="檢視解謎進度與線索卷宗（快捷鍵 P）"
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs text-[#cfd5dc] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconKey className="w-3.5 h-3.5 text-[#c8a56a]" />
                <span>卷宗</span>
                <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                  {puzzlesSolvedCount}/{puzzlesTotalCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onOpenSave();
                }}
                title="存檔槽與解謎進度"
                className="flex items-center gap-1.5 h-8 px-2 rounded-md text-xs text-[#aeb4bc] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconDocument className="w-3.5 h-3.5 text-[#7cc4ab]" />
                <span className="hidden xl:inline">存檔</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onOpenSettings();
                }}
                title="遊戲設定：畫質、音訊、靈敏度與左右手配置"
                className="flex items-center gap-1.5 h-8 px-2 rounded-md text-xs text-[#aeb4bc] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconSliders className="w-3.5 h-3.5 text-[#c8a56a]" />
                <span className="hidden xl:inline">設定</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onOpenMaterials();
                }}
                title="檢視 M01–M12 程序化材質圖集"
                className="flex items-center gap-1.5 h-8 px-2 rounded-md text-xs text-[#aeb4bc] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconSwatch className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">材質</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onOpenAudit();
                }}
                title="檢視規格總表、自檢清單與提示詞"
                className="flex items-center gap-1.5 h-8 px-2 rounded-md text-xs text-[#aeb4bc] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconChecklist className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">檢核</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectLang(gameLang === 'en' ? 'cn' : 'en')}
                title="切換遊戲語言（卡帶錄音隨語言切換）"
                aria-label="切換遊戲語言"
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gameLang === 'en'
                    ? 'bg-[#1a2e28] border border-[#5fa38d]/50 text-[#e1f5ee]'
                    : 'text-[#aeb4bc] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span className="font-mono-tabular text-[11px]">{gameLang === 'en' ? 'EN' : '中文'}</span>
              </button>

              <div className="w-px h-4 bg-white/[0.09] mx-0.5" aria-hidden="true" />

              <button
                type="button"
                onClick={onExportGlb}
                data-testid="export-glb-btn"
                title="匯出本區 3D 場景模型（.glb，保留五層獨立網格結構）"
                aria-label="匯出本區 3D 場景 GLB 模型"
                className="flex items-center gap-1.5 h-8 px-2 rounded-md text-xs text-[#c5cbd3] hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <IconCubeExport className="w-3.5 h-3.5 text-[#7cc4ab]" />
                <span className="font-mono-tabular text-[11px]">GLB</span>
              </button>

              <button
                type="button"
                onClick={onCaptureSnapshot}
                title="下載目前視角 PNG 截圖"
                aria-label="下載目前視角 PNG 截圖"
                className="w-8 h-8 flex items-center justify-center rounded-md text-[#a4aab2] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <IconDownload className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
