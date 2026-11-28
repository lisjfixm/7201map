import React, { useMemo, useState } from 'react';
import {
  FLOOR_META,
  MAIN_ROUTE_ORDER,
  ZONES,
  type CameraPresetSpec,
  type FloorKey,
  type ZoneId,
  type ZoneSpec,
} from '../data/laboratoryData';
import {
  IconChecklist,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconDoor,
  IconDownload,
  IconFilm,
  IconLayers,
  IconSwatch,
  IconWalk,
} from './Icons';

interface ControlDockProps {
  zone: ZoneSpec;
  cameraMode: CameraPresetSpec['id'] | 'walk';
  loopLevel: number;
  filmFilter: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectZone: (id: ZoneId) => void;
  onSelectCamera: (mode: CameraPresetSpec['id'] | 'walk') => void;
  onSelectLoop: (loop: number) => void;
  onToggleFilmFilter: () => void;
  onOpenMaterials: () => void;
  onOpenAudit: () => void;
  onCaptureSnapshot: () => void;
}

const FLOOR_ORDER: FloorKey[] = ['PLAN', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'LOOP5'];

export const ControlDock: React.FC<ControlDockProps> = ({
  zone,
  cameraMode,
  loopLevel,
  filmFilter,
  collapsed,
  onToggleCollapsed,
  onSelectZone,
  onSelectCamera,
  onSelectLoop,
  onToggleFilmFilter,
  onOpenMaterials,
  onOpenAudit,
  onCaptureSnapshot,
}) => {
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [doorsMenuOpen, setDoorsMenuOpen] = useState(false);

  const groupedZones = useMemo(() => {
    return FLOOR_ORDER.map((fk) => ({
      floor: fk,
      meta: FLOOR_META[fk],
      items: ZONES.filter((z) => z.floor === fk),
    }));
  }, []);

  const routeIdx = MAIN_ROUTE_ORDER.indexOf(zone.id);
  const prevId = MAIN_ROUTE_ORDER[(routeIdx - 1 + MAIN_ROUTE_ORDER.length) % MAIN_ROUTE_ORDER.length];
  const nextId = MAIN_ROUTE_ORDER[(routeIdx + 1) % MAIN_ROUTE_ORDER.length];

  const handleStep = (id: ZoneId) => {
    setZoneMenuOpen(false);
    setDoorsMenuOpen(false);
    onSelectZone(id);
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] pointer-events-none select-none"
      style={{
        transform: collapsed ? 'translate(-50%, calc(100% - 22px))' : 'translate(-50%, 0)',
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Popover: Full Z00–Z21 Zone Selector */}
      {!collapsed && zoneMenuOpen && (
        <div className="pointer-events-auto mb-2 bg-[#111318] border border-[#2a2f39] rounded-md shadow-2xl p-3 max-h-[58vh] overflow-y-auto thin-scroll">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#232730]">
            <span className="text-xs font-medium text-[#d4d4d8]">
              迴廊實驗室區域目錄（Z00 平面圖與 Z01–Z21）
            </span>
            <button
              type="button"
              onClick={() => setZoneMenuOpen(false)}
              className="text-xs text-[#9ca3af] hover:text-white px-2 py-0.5 cursor-pointer"
            >
              關閉
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {groupedZones.map((group) => (
              <div key={group.floor} className="space-y-1">
                <div className="text-[11px] font-medium text-[#8b929e] px-1.5 py-0.5 border-b border-[#1f232b]">
                  {group.meta.label}
                </div>
                {group.items.map((item) => {
                  const active = item.id === zone.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleStep(item.id)}
                      className={`w-full text-left px-2 py-1.5 rounded text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#263a35] text-[#f4f4f5]'
                          : 'text-[#b4b9c2] hover:bg-[#1a1d24] hover:text-white'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono-tabular text-[#8fa69d] mr-1.5">{item.id}</span>
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popover: Table 2.2 Connected Doorways */}
      {!collapsed && doorsMenuOpen && (
        <div className="pointer-events-auto mb-2 bg-[#111318] border border-[#2a2f39] rounded-md shadow-2xl p-3 max-w-xl mx-auto">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#232730]">
            <span className="text-xs font-medium text-[#d4d4d8]">
              {zone.id} 連接接口（第 2.2 節拓撲總表）
            </span>
            <button
              type="button"
              onClick={() => setDoorsMenuOpen(false)}
              className="text-xs text-[#9ca3af] hover:text-white px-2 py-0.5 cursor-pointer"
            >
              關閉
            </button>
          </div>
          <div className="space-y-1.5">
            {zone.connections.map((conn, idx) => (
              <button
                key={idx}
                type="button"
                disabled={!conn.targetId}
                onClick={() => conn.targetId && handleStep(conn.targetId)}
                className={`w-full text-left px-3 py-2 rounded border text-xs transition-colors ${
                  conn.targetId
                    ? 'border-[#252a33] bg-[#161920] hover:bg-[#1e2926] hover:border-[#3a6b5f] text-[#e4e4e7] cursor-pointer'
                    : 'border-[#22242a] bg-[#13151a] text-[#71717a] cursor-not-allowed'
                }`}
              >
                <div className="font-medium">{conn.label}</div>
                <div className="text-[11px] text-[#9ca3af] mt-0.5">
                  {conn.doorType} · 門後可見：{conn.behindSight}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapse / Expand Handle */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="切換控制列（快捷鍵 H）"
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 bg-[#111318] border border-b-0 border-[#2a2f39] rounded-t text-[11px] text-[#a1a1aa] hover:text-white transition-colors cursor-pointer"
        >
          {collapsed ? <IconChevronUp className="w-3.5 h-3.5" /> : <IconChevronDown className="w-3.5 h-3.5" />}
          <span className="whitespace-nowrap">{collapsed ? '展開控制列' : '收合控制列'}</span>
        </button>
      </div>

      {/* Main Compact Horizontal Dock (no backdrop-filter over WebGL) */}
      <div className="pointer-events-auto bg-[#111318]/95 border border-[#2a2f39] rounded-md px-2.5 py-2 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Zone Stepper & Picker */}
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => handleStep(prevId)}
              title={`上一區 (${prevId})`}
              className="p-1.5 rounded bg-[#181b22] hover:bg-[#232732] text-[#cbd5e1] transition-colors cursor-pointer shrink-0"
            >
              <IconChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setZoneMenuOpen((v) => !v);
                setDoorsMenuOpen(false);
              }}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#181b22] hover:bg-[#232732] border border-[#2a2f39] text-xs text-[#f4f4f5] transition-colors cursor-pointer max-w-[230px]"
            >
              <IconLayers className="w-3.5 h-3.5 text-[#5fa38d] shrink-0" />
              <span className="font-mono-tabular text-[#8fa69d] shrink-0">{zone.id}</span>
              <span className="truncate">{zone.name}</span>
            </button>

            <button
              type="button"
              onClick={() => handleStep(nextId)}
              title={`下一區 (${nextId})`}
              className="p-1.5 rounded bg-[#181b22] hover:bg-[#232732] text-[#cbd5e1] transition-colors cursor-pointer shrink-0"
            >
              <IconChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setDoorsMenuOpen((v) => !v);
                setZoneMenuOpen(false);
              }}
              title="查看本區連接門與跳轉"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                doorsMenuOpen
                  ? 'bg-[#263a35] text-white'
                  : 'bg-[#181b22] hover:bg-[#232732] text-[#cbd5e1]'
              }`}
            >
              <IconDoor className="w-3.5 h-3.5" />
              <span>接口 ({zone.connections.length})</span>
            </button>
          </div>

          {/* Center: 3 Extended Camera Presets + Free Walk */}
          <div className="flex items-center gap-1 bg-[#161920] p-0.5 rounded border border-[#232730]">
            {(['main', 'connection', 'wall'] as const).map((cid, idx) => {
              const active = cameraMode === cid;
              const shortLabel = idx === 0 ? '主景' : idx === 1 ? '連接點' : '特寫';
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onSelectCamera(cid)}
                  title={zone.cameras[idx]?.description}
                  className={`px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-[#3a6b5f] text-white font-medium' : 'text-[#a1a1aa] hover:text-white'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSelectCamera('walk')}
              title="1.7m 第一人稱漫遊（WASD 移動、滑鼠拖曳視角）"
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cameraMode === 'walk' ? 'bg-[#3a6b5f] text-white font-medium' : 'text-[#a1a1aa] hover:text-white'
              }`}
            >
              <IconWalk className="w-3.5 h-3.5" />
              <span>漫遊</span>
            </button>
          </div>

          {/* Right: Loop Selector + Drawers + Filter + Snapshot */}
          <div className="flex items-center gap-1.5">
            {/* Loop 1-5 selector */}
            <div className="flex items-center gap-0.5 bg-[#161920] px-1.5 py-0.5 rounded border border-[#232730]" title="切換週目（二週目起霧氣增濃、觸發異象）">
              <span className="text-[11px] text-[#8b929e] pr-1 whitespace-nowrap">週目</span>
              {[1, 2, 3, 4, 5].map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => onSelectLoop(lv)}
                  className={`w-5 h-5 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                    loopLevel === lv
                      ? 'bg-[#7d2c27] text-white font-medium'
                      : 'text-[#8b929e] hover:text-white'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenMaterials}
              title="材質與牆面圖案卡 M01–M12"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#181b22] hover:bg-[#232732] text-xs text-[#d4d4d8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <IconSwatch className="w-3.5 h-3.5 text-[#9ca3af]" />
              <span>材質卡</span>
            </button>

            <button
              type="button"
              onClick={onOpenAudit}
              title="C 清單自檢紀錄、完整提示詞與總交付表"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#181b22] hover:bg-[#232732] text-xs text-[#d4d4d8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <IconChecklist className="w-3.5 h-3.5 text-[#9ca3af]" />
              <span>檢核表</span>
            </button>

            <button
              type="button"
              onClick={onToggleFilmFilter}
              title="切換底片顆粒與暗角濾鏡"
              className={`p-1.5 rounded transition-colors cursor-pointer shrink-0 ${
                filmFilter ? 'bg-[#2a3330] text-[#8fd4bc]' : 'bg-[#181b22] text-[#8b929e] hover:text-white'
              }`}
            >
              <IconFilm className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCaptureSnapshot}
              title="下載目前視角 PNG 截圖"
              className="p-1.5 rounded bg-[#181b22] hover:bg-[#232732] text-[#cbd5e1] transition-colors cursor-pointer shrink-0"
            >
              <IconDownload className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
