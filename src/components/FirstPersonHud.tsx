import React, { useEffect, useRef, useState } from 'react';
import type { CrosshairTargetInfo } from '../three/SceneEngine';
import type { TouchHandedness } from '../data/settings';
import type {
  MinimapPlayerPose,
  ZoneMinimapSnapshot,
} from '../three/minimapModel';
import {
  IconCrouch,
  IconDocument,
  IconExit,
  IconFlashlight,
  IconKey,
  IconMinimap,
  IconSprint,
} from './Icons';
import { ZoneMinimapOverlay } from './ZoneMinimapOverlay';

interface FirstPersonHudProps {
  flashlightOn: boolean;
  crouching: boolean;
  sprintLocked: boolean;
  pointerLocked: boolean;
  crosshairTarget: CrosshairTargetInfo | null;
  puzzlesSolvedCount: number;
  puzzlesTotalCount: number;
  showTestMinimap: boolean;
  minimapOpen: boolean;
  minimapSnapshot: ZoneMinimapSnapshot | null;
  getInitialMinimapPose: () => MinimapPlayerPose;
  subscribeMinimapPose: (listener: (pose: MinimapPlayerPose) => void) => () => void;
  onToggleMinimap: () => void;
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
  onToggleSprint: () => void;
  onOpenPuzzles: () => void;
  onOpenSave: () => void;
  onInteract: () => void;
  onVirtualMove: (forward: number, right: number, autoSprint: boolean) => void;
  onExitPlayMode: () => void;
  touchHandedness: TouchHandedness;
}

const JOYSTICK_MAX_RADIUS = 38;
const SPRINT_THRESHOLD = 0.82;

function useTouchHudLayout(): { isTouchHud: boolean; isCompactLandscape: boolean; isPortrait: boolean } {
  const detect = () => {
    if (typeof window === 'undefined') return { isTouchHud: false, isCompactLandscape: false, isPortrait: false };
    // Coarse pointer is the primary signal; a very short viewport is only a fallback.
    // Narrow width alone must not turn a desktop narrow window into the touch HUD.
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const isTouch = coarse || window.innerHeight <= 540;
    const isLandscape = window.innerWidth > window.innerHeight && window.innerHeight <= 540;
    const isPortrait = window.innerWidth < window.innerHeight;
    return { isTouchHud: isTouch, isCompactLandscape: isLandscape, isPortrait };
  };

  const [layout, setLayout] = useState(detect);

  useEffect(() => {
    const update = () => {
      const next = detect();
      setLayout((prev) =>
        prev.isTouchHud === next.isTouchHud &&
        prev.isCompactLandscape === next.isCompactLandscape &&
        prev.isPortrait === next.isPortrait
          ? prev
          : next,
      );
    };
    window.addEventListener('resize', update);
    const mq = window.matchMedia('(pointer: coarse)');
    mq.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  return layout;
}

export const FirstPersonHud: React.FC<FirstPersonHudProps> = ({
  flashlightOn,
  crouching,
  sprintLocked,
  pointerLocked,
  crosshairTarget,
  puzzlesSolvedCount,
  puzzlesTotalCount,
  showTestMinimap,
  minimapOpen,
  minimapSnapshot,
  getInitialMinimapPose,
  subscribeMinimapPose,
  onToggleMinimap,
  onToggleFlashlight,
  onToggleCrouch,
  onToggleSprint,
  onOpenPuzzles,
  onOpenSave,
  onInteract,
  onVirtualMove,
  onExitPlayMode,
  touchHandedness,
}) => {
  const { isTouchHud, isCompactLandscape, isPortrait } = useTouchHudLayout();
  // Left-handed players get the action cluster on the left and the joystick on the right.
  const flipped = touchHandedness === 'left';
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joySprinting, setJoySprinting] = useState(false);

  const maxRadius = isCompactLandscape ? 30 : JOYSTICK_MAX_RADIUS;

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    const fwd = -dy / maxRadius;
    const right = dx / maxRadius;
    const autoSprint = fwd > SPRINT_THRESHOLD && Math.hypot(fwd, right) > SPRINT_THRESHOLD;
    setKnobOffset({ x: dx, y: dy });
    setJoySprinting(autoSprint);
    onVirtualMove(fwd, right, autoSprint);
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setJoySprinting(false);
    onVirtualMove(0, 0, false);
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    resetJoystick();
  };

  const hasTarget = crosshairTarget !== null;
  const isSprintingActive = sprintLocked || joySprinting;

  return (
    <div
      data-testid="first-person-hud"
      data-touch-hud={isTouchHud ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-20 select-none"
    >
      {/* Top-Right Refined Instrument Strip */}
      <div
        style={{
          top: 'max(1rem, env(safe-area-inset-top))',
          right: 'max(1.15rem, env(safe-area-inset-right))',
        }}
        className="pointer-events-auto fixed flex items-center gap-1.5"
      >
        {!isTouchHud && (
          <div className="studio-dock-surface border border-white/[0.09] rounded-md p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleFlashlight}
              title="手電筒開關（快捷鍵 F）"
              aria-label="手電筒開關"
              aria-pressed={flashlightOn}
              className={`flex items-center gap-1.5 h-7 px-2.5 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
                flashlightOn
                  ? 'bg-[#312819] text-[#f2dba9]'
                  : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <IconFlashlight className="w-3.5 h-3.5" />
              <span>手電筒</span>
              <span className="font-mono-tabular text-[10px] opacity-60">F</span>
            </button>

            <button
              type="button"
              onClick={onToggleCrouch}
              title="蹲伏／站起（快捷鍵 C）"
              aria-label="蹲伏切換"
              aria-pressed={crouching}
              className={`flex items-center gap-1.5 h-7 px-2.5 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
                crouching
                  ? 'bg-[#1c322b] text-[#cceee2]'
                  : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <IconCrouch className="w-3.5 h-3.5" />
              <span>{crouching ? '蹲伏中' : '蹲伏'}</span>
              <span className="font-mono-tabular text-[10px] opacity-60">C</span>
            </button>

            <div className="w-px h-4 bg-white/[0.08] mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={onOpenPuzzles}
              title="解謎與線索卷宗（快捷鍵 P）"
              className="flex items-center gap-1.5 h-7 px-2.5 rounded text-xs text-[#e2e6ea] hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              <IconKey className="w-3.5 h-3.5 text-[#c8a56a] shrink-0" />
              <span>卷宗</span>
              <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                {puzzlesSolvedCount}/{puzzlesTotalCount}
              </span>
            </button>
          </div>
        )}

        {isTouchHud && (
          <button
            type="button"
            onClick={onOpenSave}
            title="存檔槽與解謎進度"
            className="studio-dock-surface flex items-center gap-1.5 min-h-[40px] px-3 rounded-md border border-white/[0.1] text-xs text-[#eef0f2] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
          >
            <IconDocument className="w-3.5 h-3.5 text-[#7cc4ab] shrink-0" />
            <span>存檔</span>
          </button>
        )}

        {isTouchHud && (
          <button
            type="button"
            onClick={onOpenPuzzles}
            title="解謎與線索卷宗"
            className="studio-dock-surface flex items-center gap-1.5 min-h-[40px] px-3 rounded-md border border-white/[0.1] text-xs text-[#eef0f2] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
          >
            <IconKey className="w-3.5 h-3.5 text-[#c8a56a] shrink-0" />
            <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
              {puzzlesSolvedCount}/{puzzlesTotalCount}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onExitPlayMode}
          title="退出第一人稱遊玩模式（返回場景檢視）"
          className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 rounded-md border border-[#6e3633]/65 bg-[#1b1112]/92 hover:bg-[#2a1719] text-xs text-[#f0cecc] transition-colors cursor-pointer whitespace-nowrap shadow-lg"
        >
          <IconExit className="w-3.5 h-3.5 shrink-0" />
          <span>
            退出<span className="hidden sm:inline">探索</span>
          </span>
        </button>
      </div>

      {/* Center Precision Optical Reticle (Inline SVG, zero DOM bloat) */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className={`relative flex items-center justify-center transition-transform duration-150 ${
            hasTarget ? 'scale-100' : 'scale-90'
          }`}
        >
          <svg
            viewBox="0 0 36 36"
            className={`w-9 h-9 transition-opacity duration-150 ${
              hasTarget ? 'opacity-100' : 'opacity-70'
            }`}
            aria-hidden="true"
          >
            {hasTarget ? (
              <>
                <path
                  d="M 11 5 H 5 V 11 M 25 5 H 31 V 11 M 11 31 H 5 V 25 M 25 31 H 31 V 25"
                  fill="none"
                  stroke="#8bc9b5"
                  strokeWidth="1.4"
                  strokeLinecap="square"
                />
                <circle cx="18" cy="18" r="2.2" fill="#d9f7ec" />
              </>
            ) : (
              <>
                <circle
                  cx="18"
                  cy="18"
                  r="2"
                  fill="#eef0f2"
                  fillOpacity="0.82"
                  stroke="#090b0d"
                  strokeOpacity="0.65"
                  strokeWidth="0.9"
                />
              </>
            )}
          </svg>
        </div>

        {/* Contextual [E] / Tap Interaction Plaque */}
        {crosshairTarget && (
          <button
            type="button"
            onClick={onInteract}
            data-testid="crosshair-interact-prompt"
            className="pointer-events-auto mt-2.5 flex items-center gap-2.5 min-h-[40px] px-3.5 py-1.5 rounded-md studio-panel border border-[#5fa38d]/60 hover:border-[#8bc9b5] active:scale-[0.98] text-xs text-[#f0faf6] max-w-[82vw] cursor-pointer transition-all animate-panel-reveal"
          >
            {!isTouchHud && (
              <span className="px-1.5 py-0.5 rounded bg-[#23443a] border border-[#5fa38d]/45 font-mono-tabular text-[11px] font-semibold text-[#a9e4d0] shrink-0">
                E
              </span>
            )}
            <span className="truncate tracking-wide">{crosshairTarget.label}</span>
          </button>
        )}
      </div>

      {/* Portrait orientation hint (coarse touch devices only) */}
      {isTouchHud && isPortrait && (
        <div
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-10 studio-panel border border-white/[0.1] rounded-md px-3 py-1.5 text-[11px] text-[#aeb4bc] whitespace-nowrap animate-panel-reveal"
          role="status"
        >
          建議旋轉為橫向握持，以完整視野探索
        </div>
      )}

      {/* Desktop Bottom-Left Unboxed Whisper-Quiet Control Legend over Subtle Scrim */}
      {!isTouchHud && (
        <>
          <div
            className="pointer-events-none fixed bottom-0 left-0 right-0 h-20 bottom-legend-scrim"
            aria-hidden="true"
          />
          <div className="fixed bottom-4 left-5 flex items-center gap-2.5 text-[11px] text-[#aeb4bc] tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <span className="font-mono-tabular text-[#d5dce3]">WASD</span>
            <span>移動</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d5dce3]">Shift</span>
            <span>奔跑</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d5dce3]">C</span>
            <span>蹲伏</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d5dce3]">F</span>
            <span>手電筒</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d5dce3]">E</span>
            <span>互動與開門</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d5dce3]">P</span>
            <span>卷宗</span>
            {showTestMinimap && (
              <>
                <span className="text-white/20" aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#d5dce3]">M</span>
                <span>小地圖</span>
              </>
            )}
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="text-[#8bc9b5]">
              {pointerLocked ? '滑鼠視角已鎖定（Esc 釋放）' : '點擊畫面鎖定視角，或直接拖曳環視'}
            </span>
          </div>
        </>
      )}

      {/* Desktop Floating Circular Test Minimap Button & Architectural Blueprint Map */}
      {!isTouchHud && showTestMinimap && (
        <div className="fixed bottom-5 right-5 flex flex-col items-end gap-2.5">
          {minimapOpen && minimapSnapshot && (
            <ZoneMinimapOverlay
              snapshot={minimapSnapshot}
              initialPose={getInitialMinimapPose()}
              subscribePose={subscribeMinimapPose}
            />
          )}
          {minimapOpen && !minimapSnapshot && (
            <div className="studio-panel rounded-lg border border-white/[0.11] w-[216px] p-3 text-[11px] text-[#98a1ab] animate-panel-reveal">
              地圖載入中…
            </div>
          )}

          <button
            type="button"
            data-testid="minimap-toggle-btn"
            onClick={onToggleMinimap}
            aria-label={minimapOpen ? '收合區域小地圖' : '開啟區域小地圖'}
            aria-pressed={minimapOpen}
            title="區域小地圖（測試功能，快捷鍵 M）"
            className={`pointer-events-auto w-12 h-12 rounded-full border shadow-2xl flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
              minimapOpen
                ? 'bg-[#1a332b]/96 border-[#7cc4ab]/75 text-[#d7f5eb]'
                : 'studio-dock-surface border-white/[0.14] text-[#c5cbd3] hover:border-[#7cc4ab]/60 hover:text-white'
            }`}
          >
            <IconMinimap className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Mobile & Tablet Dual-Thumb Controls (Concentric Analog Gimbal + Tactile >=44px Keys) */}
      {isTouchHud && (
        <div
          style={{
            bottom: isCompactLandscape
              ? 'max(0.75rem, env(safe-area-inset-bottom))'
              : 'max(1.25rem, env(safe-area-inset-bottom))',
            left: 'max(1rem, env(safe-area-inset-left))',
            right: 'max(1rem, env(safe-area-inset-right))',
          }}
          className="fixed flex flex-row items-end justify-between"
        >
          {/* Virtual Analog Gimbal with Outer-Ring Auto-Sprint Detent (side follows handedness) */}
          <div
            ref={joyBaseRef}
            data-testid="mobile-virtual-joystick"
            onPointerDown={handleJoyPointerDown}
            onPointerMove={handleJoyPointerMove}
            onPointerUp={handleJoyPointerUp}
            onPointerCancel={handleJoyPointerUp}
            className={`pointer-events-auto relative rounded-full border touch-none flex items-center justify-center transition-colors shadow-2xl ${
              flipped ? 'order-2' : 'order-1'
            } ${
              isCompactLandscape ? 'w-24 h-24' : 'w-28 h-28'
            } ${
              joySprinting
                ? 'border-[#c8a56a]/80 bg-[#1a150e]/75'
                : 'border-white/[0.15] bg-[#0b0e12]/72'
            }`}
            aria-label="虛擬移動搖桿"
          >
            <span className="absolute top-1.5 text-[9px] font-mono-tabular tracking-widest text-[#9aa1aa]/80 pointer-events-none">
              {joySprinting ? '奔跑' : '前'}
            </span>
            <div className="w-12 h-12 rounded-full border border-dashed border-white/[0.14] pointer-events-none" />
            <div
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
              className={`absolute rounded-full border shadow-xl pointer-events-none transition-colors ${
                isCompactLandscape ? 'w-9 h-9' : 'w-11 h-11'
              } ${
                joySprinting
                  ? 'bg-[#7d5e2b]/95 border-[#f0d8a8]'
                  : 'bg-[#2a5448]/95 border-[#8bc9b5]'
              }`}
            />
          </div>

          {/* Thumb Ergonomic Action Cluster (All >=44x44px hitboxes) */}
          <div className={`flex flex-col gap-2 ${flipped ? 'order-1 items-start' : 'order-2 items-end'}`}>
            {showTestMinimap && minimapOpen && minimapSnapshot && (
              <ZoneMinimapOverlay
                snapshot={minimapSnapshot}
                initialPose={getInitialMinimapPose()}
                subscribePose={subscribeMinimapPose}
                compact
              />
            )}

            {showTestMinimap && minimapOpen && !minimapSnapshot && (
              <div className="studio-panel rounded-lg border border-white/[0.11] w-[176px] p-2.5 text-[10px] text-[#98a1ab] animate-panel-reveal">
                地圖載入中…
              </div>
            )}

            <div className="flex items-center gap-2">
              {crosshairTarget && (
                <button
                  type="button"
                  data-testid="mobile-interact-btn"
                  onClick={onInteract}
                  className="pointer-events-auto studio-cta-primary min-w-[64px] min-h-[48px] px-4 py-2.5 rounded-lg border border-[#7cc4ab]/65 active:scale-95 text-xs font-semibold tracking-wider text-white cursor-pointer transition-transform"
                >
                  {crosshairTarget.kind === 'door'
                    ? crosshairTarget.doorOpen
                      ? '關門'
                      : '開門'
                    : crosshairTarget.kind === 'cabinet'
                      ? crosshairTarget.cabinetOpen
                        ? '關櫃'
                        : '開櫃'
                      : '互動'}
                </button>
              )}

              {showTestMinimap && (
                <button
                  type="button"
                  data-testid="minimap-toggle-btn"
                  onClick={onToggleMinimap}
                  aria-label={minimapOpen ? '收合區域小地圖' : '開啟區域小地圖'}
                  aria-pressed={minimapOpen}
                  title="區域小地圖（測試功能）"
                  className={`pointer-events-auto w-12 h-12 rounded-full border shadow-2xl flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                    minimapOpen
                      ? 'bg-[#1a332b]/95 border-[#7cc4ab]/75 text-[#d7f5eb]'
                      : 'studio-dock-surface border-white/[0.15] text-[#c5cbd3]'
                  }`}
                >
                  <IconMinimap className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                data-testid="mobile-sprint-btn"
                onClick={onToggleSprint}
                aria-label="奔跑切換"
                aria-pressed={isSprintingActive}
                className={`min-w-[46px] min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-lg border text-[10px] transition-colors active:scale-95 cursor-pointer ${
                  isSprintingActive
                    ? 'bg-[#2f2515]/94 border-[#c8a56a]/80 text-[#f3dca8]'
                    : 'studio-dock-surface border-white/[0.11] text-[#9aa1aa]'
                }`}
              >
                <IconSprint className="w-4 h-4" />
                <span>奔跑</span>
              </button>

              <button
                type="button"
                data-testid="mobile-crouch-btn"
                onClick={onToggleCrouch}
                aria-label="蹲伏切換"
                aria-pressed={crouching}
                className={`min-w-[46px] min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-lg border text-[10px] transition-colors active:scale-95 cursor-pointer ${
                  crouching
                    ? 'bg-[#1a312a]/94 border-[#6cb49c]/80 text-[#d3f5e9]'
                    : 'studio-dock-surface border-white/[0.11] text-[#9aa1aa]'
                }`}
              >
                <IconCrouch className="w-4 h-4" />
                <span>蹲伏</span>
              </button>

              <button
                type="button"
                data-testid="mobile-flashlight-btn"
                onClick={onToggleFlashlight}
                aria-label="手電筒開關"
                aria-pressed={flashlightOn}
                className={`min-w-[46px] min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-lg border text-[10px] transition-colors active:scale-95 cursor-pointer ${
                  flashlightOn
                    ? 'bg-[#2c2416]/94 border-[#c8a56a]/75 text-[#f3dca8]'
                    : 'studio-dock-surface border-white/[0.11] text-[#9aa1aa]'
                }`}
              >
                <IconFlashlight className="w-4 h-4" />
                <span>燈光</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
