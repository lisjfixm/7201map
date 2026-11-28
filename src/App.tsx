import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAIN_ROUTE_ORDER,
  ZONE_MAP,
  type CameraPresetSpec,
  type ZoneId,
} from './data/laboratoryData';
import { SceneEngine } from './three/SceneEngine';
import { ControlDock } from './components/ControlDock';
import { MaterialDrawer } from './components/MaterialDrawer';
import { PromptAuditModal } from './components/PromptAuditModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);

  const [zoneId, setZoneId] = useState<ZoneId>('Z01');
  const [cameraMode, setCameraMode] = useState<CameraPresetSpec['id'] | 'walk'>('main');
  const [loopLevel, setLoopLevel] = useState<number>(1);
  const [filmFilter, setFilmFilter] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [materialsOpen, setMaterialsOpen] = useState<boolean>(false);
  const [auditOpen, setAuditOpen] = useState<boolean>(false);
  const [blueprintHoverLabel, setBlueprintHoverLabel] = useState<string | null>(null);

  const zone = ZONE_MAP[zoneId];

  const handleSelectZone = useCallback((nextId: ZoneId) => {
    setZoneId(nextId);
    setCameraMode('main');
    engineRef.current?.loadZone(nextId, 'main', false);
  }, []);

  // Stable WebGL lifecycle mounted once outside re-rendering React overlays
  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;

    const engine = new SceneEngine(el, {
      onSelectZoneFromCanvas: (pickedId) => {
        setZoneId(pickedId);
        setCameraMode('main');
        engine.loadZone(pickedId, 'main', false);
      },
      onHoverBlueprintLabel: (label) => {
        setBlueprintHoverLabel(label);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCamera = useCallback(
    (mode: CameraPresetSpec['id'] | 'walk') => {
      setCameraMode(mode);
      if (mode === 'walk') {
        engineRef.current?.setFreeWalk(true);
        return;
      }
      const preset = zone.cameras.find((c) => c.id === mode) ?? zone.cameras[0];
      engineRef.current?.setCameraPreset(preset, false);
    },
    [zone],
  );

  const handleSelectLoop = useCallback((lv: number) => {
    setLoopLevel(lv);
    engineRef.current?.setLoopLevel(lv);
  }, []);

  const handleCaptureSnapshot = useCallback(() => {
    const dataUrl = engineRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `floor7201_${zoneId}_${cameraMode}_loop${loopLevel}.png`;
    link.href = dataUrl;
    link.click();
  }, [zoneId, cameraMode, loopLevel]);

  // Global keyboard shortcuts (H = toggle HUD, 1/2/3 = camera presets, 0 = Z00 blueprint, [ / ] = step zones)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === '1') {
        handleSelectCamera('main');
      } else if (e.key === '2') {
        handleSelectCamera('connection');
      } else if (e.key === '3') {
        handleSelectCamera('wall');
      } else if (e.key === '0') {
        handleSelectZone('Z00');
      } else if (e.key === '[') {
        const idx = MAIN_ROUTE_ORDER.indexOf(zoneId);
        handleSelectZone(MAIN_ROUTE_ORDER[(idx - 1 + MAIN_ROUTE_ORDER.length) % MAIN_ROUTE_ORDER.length]);
      } else if (e.key === ']') {
        const idx = MAIN_ROUTE_ORDER.indexOf(zoneId);
        handleSelectZone(MAIN_ROUTE_ORDER[(idx + 1) % MAIN_ROUTE_ORDER.length]);
      } else if (e.key === 'Escape') {
        setMaterialsOpen(false);
        setAuditOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoneId, handleSelectCamera, handleSelectZone]);

  const activeCameraSpec =
    cameraMode === 'walk'
      ? null
      : zone.cameras.find((c) => c.id === cameraMode) ?? zone.cameras[0];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0c0e]">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Lightweight PS2/GameCube Survival-Horror Film Grain & Vignette (compositor-only, no backdrop-filter) */}
      {filmFilter && (
        <div className="pointer-events-none fixed inset-0 z-10">
          <div className="absolute inset-0 horror-vignette" />
          <div className="absolute inset-0 horror-grain opacity-70" />
          <div className="absolute inset-0 horror-scanlines opacity-35" />
        </div>
      )}

      {/* Minimal Top-Left Unboxed Editorial Spec Line (Zero pills, zero pulsing dots) */}
      <header className="pointer-events-none fixed top-4 left-5 z-20 max-w-[min(680px,90vw)]">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-shadow-sm">
          <h1 className="text-sm font-semibold tracking-wide text-[#f4f4f5] whitespace-nowrap">
            第7201面
          </h1>
          <span className="text-xs text-[#6b7280]" aria-hidden="true">·</span>
          <span className="text-xs font-mono-tabular text-[#8fa69d] whitespace-nowrap">{zone.id}</span>
          <span className="text-xs font-medium text-[#d4d4d8] whitespace-nowrap">{zone.name}</span>
          <span className="text-xs text-[#6b7280] hidden sm:inline" aria-hidden="true">·</span>
          <span className="text-xs text-[#9ca3af] hidden sm:inline whitespace-nowrap">{zone.floorLabel}</span>
          <span className="text-xs text-[#6b7280] hidden md:inline" aria-hidden="true">·</span>
          <span className="text-xs font-mono-tabular text-[#8b929e] hidden md:inline whitespace-nowrap">
            {zone.dimensions}
          </span>
        </div>
        <p className="text-[11px] text-[#9ca3af] mt-1 leading-snug max-w-xl">
          {cameraMode === 'walk'
            ? '第一人稱 1.7 m 自由漫遊：以 WASD 移動、滑鼠拖曳環視（按 Shift 加速）。'
            : `${activeCameraSpec?.label}（FOV ${activeCameraSpec?.fov}°）— ${activeCameraSpec?.description}`}
        </p>
      </header>

      {/* Blueprint Z00 Clickable Room Hover Prompt */}
      {zoneId === 'Z00' && blueprintHoverLabel && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 bg-[#111318] border border-[#3a6b5f] px-3 py-1 rounded text-xs text-[#e4e4e7]">
          點擊進入：{blueprintHoverLabel}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        zone={zone}
        cameraMode={cameraMode}
        loopLevel={loopLevel}
        filmFilter={filmFilter}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        onSelectZone={handleSelectZone}
        onSelectCamera={handleSelectCamera}
        onSelectLoop={handleSelectLoop}
        onToggleFilmFilter={() => setFilmFilter((v) => !v)}
        onOpenMaterials={() => {
          setAuditOpen(false);
          setMaterialsOpen(true);
        }}
        onOpenAudit={() => {
          setMaterialsOpen(false);
          setAuditOpen(true);
        }}
        onCaptureSnapshot={handleCaptureSnapshot}
      />

      {/* On-Demand Procedural Material Cards Drawer (M01–M12) */}
      <MaterialDrawer
        open={materialsOpen}
        activeZoneMaterials={zone.materials}
        onClose={() => setMaterialsOpen(false)}
      />

      {/* On-Demand C-Checklist Audit, Full Prompt Composer & F-Ledger Modal */}
      <PromptAuditModal
        open={auditOpen}
        zone={zone}
        loopLevel={loopLevel}
        onClose={() => setAuditOpen(false)}
        onJumpZone={handleSelectZone}
      />
    </div>
  );
}
