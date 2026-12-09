import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SCALE_PRESETS,
  ZONE_MAP,
  computeScaledCameras,
  computeSubAreaCamera,
  getLoopDefaultScale,
  getZoneScaledMetrics,
  type CameraPresetSpec,
  type ScalePreset,
  type SubAreaSpec,
  type ZoneId,
} from './data/laboratoryData';
import { PUZZLE_ORDER, type PuzzleId } from './data/puzzleData';
import { findMonologue, shouldPlayMonologue, type MonologueLine, type MonologueTrigger } from './data/monologue';
import { APP_VERSION } from './data/version';
import { loadSettings, normalizeSettings, persistSettings, type GameSettings } from './data/settings';
import {
  loadSaveSlots,
  persistSaveSlot,
  deleteSaveSlot,
  createSaveSlot,
  migrateLegacySave,
  type SaveSlotEntry,
} from './data/saveSlots';
import {
  collectClueDocument,
  createInitialSaveState,
  interactWithPuzzleNode,
  loadSaveStateFromStorage,
  persistSaveState,
  type GameLang,
  type LabSaveState,
} from './data/puzzleEngine';
import { getPropInspection, INSPECTION_PROP_TOTAL, type PropInspectionSpec } from './data/propInspections';
import {
  getCreatureInspection,
  INSPECTION_CREATURE_TOTAL,
  type CreatureInspectionSpec,
} from './data/creatureInspections';
import type { SceneEngine, CrosshairTargetInfo, SceneEngineCallbacks } from './three/SceneEngine';
import type { PuzzleNode, InspectablePropTarget } from './three/builders/types';
import {
  setZoneBgm,
  setStateBgm,
  playSting,
  stopAllBgm,
  preloadAllAudio,
  setBgmVolume,
} from './three/bgmManager';
import {
  isTestMinimapEnabled,
  type MinimapPlayerPose,
  type ZoneMinimapSnapshot,
} from './three/minimapModel';
import {
  playArchiveCabinetCue,
  playDoorTransitionCue,
  playFlashlightClick,
  playPuzzleSoundCue,
} from './three/soundEffects';
import { deriveBgmState, isErrorOutcome } from './three/audioCueRegistry';
import {
  detectRecommendedQuality,
  getQualityProfile,
  type QualityPreset,
} from './three/qualityConfig';
import { ControlDock } from './components/ControlDock';
import { FirstPersonHud } from './components/FirstPersonHud';
import { MainMenu } from './components/MainMenu';
import { LoadingScreen } from './components/LoadingScreen';
import { MaterialDrawer } from './components/MaterialDrawer';
import { PromptAuditModal } from './components/PromptAuditModal';
import { PuzzleHudDrawer } from './components/PuzzleHudDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SaveProgressDrawer } from './components/SaveProgressDrawer';
import { InspectCard } from './components/InspectCard';
import { resolveSavedZoneId } from './components/saveZone';
import { resolveRouteNeighbors } from './components/dockNavigation';
import { openPanelState, type PanelOpenStates } from './components/menuPanels';
import { canTransition, INITIAL_PHASE, type BootPhase } from './components/phaseFlow';

interface PuzzleToast {
  message: string;
  tone: 'info' | 'success' | 'error';
}

/**
 * Menu backdrop lifecycle hooks exposed by the 3D engine. The methods are
 * declared optional so this UI slice compiles independently of the engine
 * implementation; calls are gated with optional chaining.
 */
type MenuBackdropEngine = SceneEngine & {
  enterMenuBackdrop?: () => void;
  exitMenuBackdrop?: () => void;
};

/** Save-state shape widened with the optional persisted zone id (data layer validates it). */
type SaveStateWithZone = LabSaveState & { zoneId?: string };

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const initialQuality = useMemo<QualityPreset>(
    () =>
      detectRecommendedQuality({
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1280,
        hardwareConcurrency: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 4,
      }),
    [],
  );

  const [zoneId, setZoneId] = useState<ZoneId>('Z01');
  const [scalePreset, setScalePreset] = useState<ScalePreset>('F0');
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>(initialQuality);
  const [activeSubArea, setActiveSubArea] = useState<SubAreaSpec | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraPresetSpec['id'] | 'walk'>('main');
  const [loopLevel, setLoopLevel] = useState<number>(1);
  const [filmFilter, setFilmFilter] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [materialsOpen, setMaterialsOpen] = useState<boolean>(false);
  const [auditOpen, setAuditOpen] = useState<boolean>(false);
  const [puzzlesOpen, setPuzzlesOpen] = useState<boolean>(false);
  const [blueprintHoverLabel, setBlueprintHoverLabel] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<LabSaveState>(() => loadSaveStateFromStorage());
  const [puzzleToast, setPuzzleToast] = useState<PuzzleToast | null>(null);
  const [e1CountdownSec, setE1CountdownSec] = useState<number | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [saveOpen, setSaveOpen] = useState<boolean>(false);
  const [slots, setSlots] = useState<SaveSlotEntry[]>([]);

  // First-Person Play Mode states
  const viewportRootRef = useRef<HTMLDivElement | null>(null);
  const footstepCountRef = useRef<number>(0);
  const showTestMinimap = useMemo(
    () =>
      isTestMinimapEnabled(
        Boolean(import.meta.env.DEV),
        typeof window !== 'undefined' ? window.location.search : '',
      ),
    [],
  );
  const [playMode, setPlayMode] = useState<boolean>(false);

  // Opening flow: title menu → preload gate → wake cutscene → first-person play
  type BootScreen = BootPhase;
  const [screen, setScreen] = useState<BootScreen>(INITIAL_PHASE);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  // Guarded transition: illegal jumps are ignored and the current phase is kept.
  const transitionScreen = useCallback((next: BootScreen) => {
    setScreen((prev) => (canTransition(prev, next) ? next : prev));
  }, []);
  const [preloadProgress, setPreloadProgress] = useState<{ loaded: number; total: number }>({ loaded: 0, total: 0 });
  const [preloadFailed, setPreloadFailed] = useState<boolean>(false);
  const preloadPromiseRef = useRef<Promise<void> | null>(null);
  const [flashlightOn, setFlashlightOn] = useState<boolean>(true);
  const [crouching, setCrouching] = useState<boolean>(false);
  const [sprintLocked, setSprintLocked] = useState<boolean>(false);
  const [pointerLocked, setPointerLocked] = useState<boolean>(false);
  const [crosshairTarget, setCrosshairTarget] = useState<CrosshairTargetInfo | null>(null);
  const [minimapOpen, setMinimapOpen] = useState<boolean>(false);
  const [minimapSnapshot, setMinimapSnapshot] = useState<ZoneMinimapSnapshot | null>(null);
  const [doorTransitionFade, setDoorTransitionFade] = useState<boolean>(false);
  const [monoCaption, setMonoCaption] = useState<MonologueLine | null>(null);
  const [inspectSpec, setInspectSpec] = useState<PropInspectionSpec | null>(null);
  const [creatureSpec, setCreatureSpec] = useState<CreatureInspectionSpec | null>(null);
  /** Inspected creature (aberration) ids, mirrored in memory and persisted to the save state. */
  const inspectedCreatureIdsRef = useRef<Set<string>>(new Set(saveState.inspectedCreatureIds ?? []));
  const monoTimerRef = useRef<number | null>(null);
  const prevCrouchRef = useRef<boolean>(false);
  const prevChaseRef = useRef<boolean>(false);
  const doorFadeTimerRef = useRef<number | null>(null);
  const doorLoadTimerRef = useRef<number | null>(null);
  const sprintLockedRef = useRef<boolean>(false);
  sprintLockedRef.current = sprintLocked;

  // Refs for fresh state inside SceneEngine callbacks
  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;
  const loopLevelRef = useRef(loopLevel);
  loopLevelRef.current = loopLevel;
  const zoneIdRef = useRef(zoneId);
  zoneIdRef.current = zoneId;
  const playModeRef = useRef(playMode);
  playModeRef.current = playMode;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const inspectSpecRef = useRef(inspectSpec);
  inspectSpecRef.current = inspectSpec;
  const creatureSpecRef = useRef(creatureSpec);
  creatureSpecRef.current = creatureSpec;

  const zone = ZONE_MAP[zoneId];
  const metrics = useMemo(() => getZoneScaledMetrics(zone, scalePreset), [zone, scalePreset]);
  const scaledCameras = useMemo(() => computeScaledCameras(zone, scalePreset), [zone, scalePreset]);
  const qualityProfile = useMemo(() => getQualityProfile(qualityPreset), [qualityPreset]);

  const showToast = useCallback((message: string, tone: PuzzleToast['tone']) => {
    setPuzzleToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setPuzzleToast(null);
    }, 4200);
  }, []);

  const commitSaveState = useCallback((next: LabSaveState) => {
    setSaveState(next);
    persistSaveState(next);
    engineRef.current?.syncSaveState(next);
  }, []);

  // Push persisted preferences into the engine and audio managers.
  const applySettingsToEngine = useCallback((s: GameSettings) => {
    const engine = engineRef.current;
    engine?.setHeadBob(s.headBob);
    engine?.setLookSensitivity(s.mouseSensitivity, 'mouse');
    engine?.setLookSensitivity(s.touchSensitivity, 'touch');
    engine?.setSfxVolume(s.sfxVolume);
    setBgmVolume(s.bgmVolume);
    // Keep the cassette volume setter out of the eager three.js graph: the
    // module lands in the deferred engine chunk and applies on first load.
    void import('./three/cassettePlayers').then((m) => m.setCassetteVolume(s.sfxVolume));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      // Normalize the merged result before persisting or pushing to the engine,
      // so the stored value, the applied value and the UI state stay aligned
      // even when a patch carries an out-of-range / coerced field.
      const next = normalizeSettings({ ...settingsRef.current, ...patch });
      setSettings(next);
      persistSettings(next);
      applySettingsToEngine(next);
      setQualityPreset(next.quality);
      engineRef.current?.setQualityPreset(next.quality);
      setFilmFilter(next.filmFilter);
    },
    [applySettingsToEngine],
  );

  const refreshSlots = useCallback(() => setSlots(loadSaveSlots()), []);

  const handleLoadSlot = useCallback(
    (entry: SaveSlotEntry) => {
      // Restore the persisted zone id into the saved state only; do not force
      // a `loadZone` switch here, so play/studio view state is not displaced.
      const savedZone = resolveSavedZoneId((entry.state as SaveStateWithZone).zoneId);
      const restored: LabSaveState = savedZone
        ? ({ ...entry.state, zoneId: savedZone } as LabSaveState)
        : entry.state;
      commitSaveState(restored);
      // Clear transient run-time residue that does not belong to the saved state.
      setE1CountdownSec(null);
      if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
      monoTimerRef.current = null;
      setMonoCaption(null);
      setInspectSpec(null);
      setCreatureSpec(null);
      inspectedCreatureIdsRef.current = new Set(entry.state.inspectedCreatureIds ?? []);
      // Restore the saved loop level (週目) when present; otherwise keep the current one.
      const savedLoop = entry.state.loopLevel;
      if (typeof savedLoop === 'number' && savedLoop >= 1 && savedLoop <= 5) {
        setLoopLevel(savedLoop);
        engineRef.current?.setLoopLevel(savedLoop);
      }
      // Align the engine's active language with the loaded save (syncSaveState
      // refreshes puzzle state; this also resets any playing cassette).
      engineRef.current?.setGameLang(entry.state.gameLang);
      refreshSlots();
      showToast(`已載入存檔「${entry.label}」`, 'success');
    },
    [commitSaveState, refreshSlots, showToast],
  );

  const handleOverwriteSlot = useCallback(
    (slotId: number) => {
      const existing = slots.find((s) => s.slotId === slotId);
      if (!existing) return;
      const stamped = {
        ...saveStateRef.current,
        loopLevel: loopLevelRef.current,
        zoneId: zoneIdRef.current,
      } as LabSaveState;
      persistSaveSlot({ ...existing, updatedAt: Date.now(), state: stamped });
      refreshSlots();
      showToast(`已覆蓋存檔「${existing.label}」`, 'info');
    },
    [slots, refreshSlots, showToast],
  );

  const handleSaveNewSlot = useCallback(() => {
    const label = `存檔 ${slots.length + 1}（第 ${loopLevelRef.current} 週目）`;
    const stamped = {
      ...saveStateRef.current,
      loopLevel: loopLevelRef.current,
      zoneId: zoneIdRef.current,
    } as LabSaveState;
    createSaveSlot(stamped, label);
    refreshSlots();
    showToast('已寫入新存檔槽', 'success');
  }, [slots.length, refreshSlots, showToast]);

  const handleDeleteSlot = useCallback(
    (slotId: number) => {
      deleteSaveSlot(slotId);
      refreshSlots();
      showToast('已刪除存檔槽', 'info');
    },
    [refreshSlots, showToast],
  );

  const triggerMonologue = useCallback(
    (trigger: MonologueTrigger, zone: ZoneId | 'any') => {
      const line = findMonologue(trigger, zone);
      if (!line) return;
      const heard = saveStateRef.current.heardMonologues;
      if (!shouldPlayMonologue(line, heard)) return;

      if (line.once) {
        commitSaveState({ ...saveStateRef.current, heardMonologues: [...heard, line.id] });
      }

      if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
      setMonoCaption(line);
      const safeDuration = Number.isFinite(line.durationSec) && line.durationSec > 0 ? line.durationSec : 4;
      monoTimerRef.current = window.setTimeout(() => setMonoCaption(null), safeDuration * 1000);
    },
    [commitSaveState],
  );

  const handleCollectClue = useCallback(
    (clueId: string) => {
      const res = collectClueDocument(saveStateRef.current, clueId);
      commitSaveState(res.nextState);
      playPuzzleSoundCue(res.soundCue);
      triggerMonologue('pickup_clue', 'any');
      showToast(res.message, 'info');
    },
    [commitSaveState, showToast, triggerMonologue],
  );

  const handleTriggerPuzzleNode = useCallback(
    (puzzleId: PuzzleId, nodeId: string) => {
      const currentLoop = loopLevelRef.current;
      const res = interactWithPuzzleNode(saveStateRef.current, puzzleId, nodeId, currentLoop);
      commitSaveState(res.nextState);
      engineRef.current?.triggerPuzzleNodeFeedback(nodeId, res.outcome);
      playPuzzleSoundCue(res.soundCue, isErrorOutcome(res.outcome));

      if (puzzleId === 'Z07_E1') {
        if (res.outcome === 'solved' || res.outcome === 'error') {
          setE1CountdownSec(null);
        } else if (res.outcome === 'step' && currentLoop >= 4) {
          setE1CountdownSec((prev) => (prev === null ? 20 : prev));
        }
      }

      if (puzzleId === 'Z29' && res.outcome === 'solved') {
        playSting('trueEnding');
      }

      if (res.outcome === 'solved') {
        triggerMonologue('puzzle_solved', 'any');
      } else if (res.outcome === 'error') {
        triggerMonologue('puzzle_fail', 'any');
      }

      const tone: PuzzleToast['tone'] =
        res.outcome === 'error'
          ? 'error'
          : res.outcome === 'solved'
            ? 'success'
            : 'info';
      showToast(res.message, tone);
    },
    [commitSaveState, showToast, triggerMonologue],
  );

  const handleInteractCanvasNode = useCallback(
    (node: PuzzleNode) => {
      if (node.type === 'document' && node.clueRef) {
        handleCollectClue(node.clueRef);
        return;
      }
      if (node.puzzleId) {
        handleTriggerPuzzleNode(node.puzzleId, node.id);
      }
    },
    [handleCollectClue, handleTriggerPuzzleNode],
  );

  const handleInteractCanvasNodeRef = useRef(handleInteractCanvasNode);
  handleInteractCanvasNodeRef.current = handleInteractCanvasNode;

  // Z07 E1 Loop 4+ 20-second countdown timer
  useEffect(() => {
    if (e1CountdownSec === null) return;
    if (e1CountdownSec <= 0) {
      setE1CountdownSec(null);
      const next: LabSaveState = {
        ...saveStateRef.current,
        puzzleStepProgress: {
          ...saveStateRef.current.puzzleStepProgress,
          Z07_E1: [],
        },
      };
      commitSaveState(next);
      playPuzzleSoundCue('steam');
      playSting('death');
      showToast('四週目密碼輸入逾時（20 秒）：轉盤已歸零重置。', 'error');
      return;
    }
    const tid = window.setTimeout(() => {
      setE1CountdownSec((v) => (v === null ? null : Number.isFinite(v) ? v - 1 : null));
    }, 1000);
    return () => window.clearTimeout(tid);
  }, [e1CountdownSec, commitSaveState, showToast]);

  // Migrate the legacy single-save into numbered slots once on boot.
  useEffect(() => {
    migrateLegacySave();
    setSlots(loadSaveSlots());
  }, []);

  // Restore persisted quality and film filter on boot; engine-side preferences
  // are pushed again once the engine finishes mounting.
  useEffect(() => {
    setQualityPreset(settings.quality);
    setFilmFilter(settings.filmFilter);
    engineRef.current?.setQualityPreset(settings.quality);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // BGM: follow the active zone theme.
  useEffect(() => {
    setZoneBgm(zoneId);
  }, [zoneId]);

  // Monologue: wake / loop-wake on Z01, otherwise zone entry line.
  useEffect(() => {
    if (!playModeRef.current) return;
    if (zoneId === 'Z01') {
      if (loopLevelRef.current >= 2) triggerMonologue('loop_wake', 'Z01');
      else triggerMonologue('wake', 'Z01');
    } else {
      triggerMonologue('enter_zone', zoneId);
    }
  }, [zoneId, triggerMonologue]);

  // BGM: state override (chase > stealth > suspicion) over the zone bed.
  useEffect(() => {
    const state = deriveBgmState({
      sprintLocked,
      zoneIsChase: zoneId === 'Z19',
      crouching,
      countdownActive: e1CountdownSec !== null,
    });
    setStateBgm(state);

    const chaseActive = state === 'chase';
    if (chaseActive && !prevChaseRef.current) triggerMonologue('chase', 'any');
    if (crouching && !prevCrouchRef.current) triggerMonologue('hide', 'any');
    prevChaseRef.current = chaseActive;
    prevCrouchRef.current = crouching;
  }, [crouching, sprintLocked, e1CountdownSec, zoneId, triggerMonologue]);

  const handleResetSave = useCallback(() => {
    if (doorLoadTimerRef.current) window.clearTimeout(doorLoadTimerRef.current);
    if (doorFadeTimerRef.current) window.clearTimeout(doorFadeTimerRef.current);
    doorLoadTimerRef.current = null;
    doorFadeTimerRef.current = null;
    setDoorTransitionFade(false);
    const fresh = createInitialSaveState();
    setE1CountdownSec(null);
    if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
    setMonoCaption(null);
    setInspectSpec(null);
    setCreatureSpec(null);
    inspectedCreatureIdsRef.current.clear();
    commitSaveState(fresh);
    showToast('已重置所有解謎進度與線索卷宗存檔。', 'info');
  }, [commitSaveState, showToast]);

  const handleSelectZone = useCallback((nextId: ZoneId) => {
    setZoneId(nextId);
    setActiveSubArea(null);
    setCameraMode('main');
    if (nextId !== 'Z07') setE1CountdownSec(null);
    engineRef.current?.loadZone(nextId, 'main', false);
  }, []);

  const handleSelectScale = useCallback((nextScale: ScalePreset) => {
    setScalePreset(nextScale);
    setActiveSubArea(null);
    setCameraMode('main');
    engineRef.current?.setScalePreset(nextScale, 'main');
  }, []);

  const handleSelectQuality = useCallback(
    (nextQuality: QualityPreset) => {
      updateSettings({ quality: nextQuality });
    },
    [updateSettings],
  );

  const handleToggleFilmFilter = useCallback(() => {
    updateSettings({ filmFilter: !settingsRef.current.filmFilter });
  }, [updateSettings]);

  const handleSelectSubArea = useCallback(
    (sub: SubAreaSpec | null) => {
      setActiveSubArea(sub);
      if (!sub) return;
      setCameraMode('main');
      const cam = computeSubAreaCamera(ZONE_MAP[zoneId], scalePreset, sub);
      engineRef.current?.setCameraPreset(cam, false);
    },
    [zoneId, scalePreset],
  );

  const handleSelectCamera = useCallback(
    (mode: CameraPresetSpec['id'] | 'walk') => {
      setCameraMode(mode);
      setActiveSubArea(null);
      if (mode === 'walk') {
        engineRef.current?.setFreeWalk(true);
      } else {
        const cams = computeScaledCameras(ZONE_MAP[zoneId], scalePreset);
        const preset = cams.find((c) => c.id === mode) ?? cams[0];
        engineRef.current?.setCameraPreset(preset, false);
      }
    },
    [zoneId, scalePreset],
  );

  const handleSelectLoop = useCallback((lv: number) => {
    setLoopLevel(lv);
    engineRef.current?.setLoopLevel(lv);
    const coupledScale = getLoopDefaultScale(lv);
    setScalePreset(coupledScale);
    setActiveSubArea(null);
    setCameraMode('main');
    engineRef.current?.setScalePreset(coupledScale, 'main');
  }, []);

  const handleCaptureSnapshot = useCallback(() => {
    if (!engineRef.current) return;
    const dataUrl = engineRef.current.captureSnapshot();
    const a = document.createElement('a');
    a.href = dataUrl;
    const subTag = activeSubArea ? `_${activeSubArea.shortCode}` : '';
    a.download = `第7201面_${zoneId}_${scalePreset}_${qualityPreset}${subTag}_${cameraMode}_L${loopLevel}.png`;
    a.click();
  }, [zoneId, scalePreset, qualityPreset, activeSubArea, cameraMode, loopLevel]);

  const handleExportGlb = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    void engine
      .exportCurrentZoneGlb()
      .then((filename) => {
        showToast(`已匯出 3D 場景模型：${filename}（保留分層獨立網格結構）`, 'success');
      })
      .catch(() => {
        showToast('匯出 GLB 模型失敗，請稍後重試。', 'error');
      });
  }, [showToast]);

  const handleEnterPlayMode = useCallback(() => {
    setMaterialsOpen(false);
    setAuditOpen(false);
    setPuzzlesOpen(false);
    setSettingsOpen(false);
    setSaveOpen(false);
    setInspectSpec(null);
    setCreatureSpec(null);
    setActiveSubArea(null);
    setCrouching(false);
    setSprintLocked(false);

    if (zoneId === 'Z00') {
      setZoneId('Z01');
      engineRef.current?.loadZone('Z01', 'main', true);
    }

    setPlayMode(true);
    transitionScreen('play');
    setCameraMode('walk');
    engineRef.current?.setCrouching(false);
    engineRef.current?.setVirtualSprint(false);
    engineRef.current?.setVirtualMove(0, 0);
    engineRef.current?.setFlashlight(flashlightOn);
    engineRef.current?.setPlayMode(true);

    const openingZone: ZoneId = zoneId === 'Z00' ? 'Z01' : zoneId;
    if (openingZone === 'Z01') {
      if (loopLevelRef.current >= 2) triggerMonologue('loop_wake', 'Z01');
      else triggerMonologue('wake', 'Z01');
    } else {
      triggerMonologue('enter_zone', openingZone);
    }
    showToast('已進入第一人稱模式：滑動或拖曳環視，靠近門與機關點擊互動。', 'info');
  }, [zoneId, flashlightOn, showToast, triggerMonologue]);

  const handleExitPlayMode = useCallback(() => {
    setPlayMode(false);
    transitionScreen('studio');
    setCrouching(false);
    setSprintLocked(false);
    setMinimapOpen(false);
    setCrosshairTarget(null);
    setInspectSpec(null);
    setCreatureSpec(null);
    setCameraMode('main');
    engineRef.current?.setCrouching(false);
    engineRef.current?.setVirtualSprint(false);
    engineRef.current?.setVirtualMove(0, 0);
    engineRef.current?.setPlayMode(false);
    stopAllBgm();
    if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
    setMonoCaption(null);
    if (doorLoadTimerRef.current) window.clearTimeout(doorLoadTimerRef.current);
    if (doorFadeTimerRef.current) window.clearTimeout(doorFadeTimerRef.current);
    doorLoadTimerRef.current = null;
    doorFadeTimerRef.current = null;
    setDoorTransitionFade(false);
    setE1CountdownSec(null);
  }, []);

  const enterWakeSequence = useCallback(() => {
    if (zoneId === 'Z00') setZoneId('Z01');
    transitionScreen('wake');
    engineRef.current?.beginWakeCutscene();
  }, [zoneId]);

  // Apply a drawer/modal mutex state computed by the pure panel helper.
  const applyPanelMutex = useCallback((state: PanelOpenStates) => {
    setMaterialsOpen(state.materialsOpen);
    setAuditOpen(state.auditOpen);
    setPuzzlesOpen(state.puzzlesOpen);
    setSettingsOpen(state.settingsOpen);
    setSaveOpen(state.saveOpen);
  }, []);

  const handleOpenSettings = useCallback(() => {
    applyPanelMutex(openPanelState('settings'));
  }, [applyPanelMutex]);

  const handleOpenSave = useCallback(() => {
    applyPanelMutex(openPanelState('save'));
  }, [applyPanelMutex]);

  const beginLoading = useCallback(() => {
    // Drop the fixed menu backdrop before the preload / wake flow takes over.
    (engineRef.current as MenuBackdropEngine | null)?.exitMenuBackdrop?.();
    transitionScreen('loading');
    setPreloadProgress({ loaded: 0, total: 0 });
    setPreloadFailed(false);
    preloadPromiseRef.current = preloadAllAudio((progress) => setPreloadProgress(progress));
    void preloadPromiseRef.current
      .then(() => {
        // Only hand off to the wake cutscene if the player has not skipped ahead.
        if (screenRef.current === 'loading') enterWakeSequence();
      })
      .catch(() => {
        // Audio preload failure is non-fatal; proceed if still on the gate.
        setPreloadFailed(true);
        if (screenRef.current === 'loading') enterWakeSequence();
      })
      .finally(() => {
        preloadPromiseRef.current = null;
      });
  }, [enterWakeSequence]);

  const skipLoading = useCallback(() => {
    enterWakeSequence();
  }, [enterWakeSequence]);

  const handleWakeSeenWall = useCallback(() => {
    if (loopLevelRef.current >= 2) triggerMonologue('loop_wake', 'Z01');
    else triggerMonologue('wake', 'Z01');
  }, [triggerMonologue]);
  const handleWakeSeenWallRef = useRef(handleWakeSeenWall);
  handleWakeSeenWallRef.current = handleWakeSeenWall;

  const handleWakeComplete = useCallback(() => {
    setMaterialsOpen(false);
    setAuditOpen(false);
    setPuzzlesOpen(false);
    setSettingsOpen(false);
    setSaveOpen(false);
    setInspectSpec(null);
    setCreatureSpec(null);
    setActiveSubArea(null);
    setCrouching(false);
    setSprintLocked(false);
    setPlayMode(true);
    setCameraMode('walk');
    const engine = engineRef.current;
    engine?.setCrouching(false);
    engine?.setVirtualSprint(false);
    engine?.setVirtualMove(0, 0);
    engine?.setFlashlight(flashlightOn);
    engine?.setPlayMode(true);
    transitionScreen('play');
  }, [flashlightOn]);
  const handleWakeCompleteRef = useRef(handleWakeComplete);
  handleWakeCompleteRef.current = handleWakeComplete;

  const handleToggleMinimap = useCallback(() => {
    if (!showTestMinimap) return;
    setMinimapOpen((prev) => !prev);
  }, [showTestMinimap]);

  const getInitialMinimapPose = useCallback((): MinimapPlayerPose => {
    return (
      engineRef.current?.getMinimapPlayerPose() ?? {
        x: 0,
        z: 0,
        yaw: 0,
        speed: 0,
        surface: 'tile',
      }
    );
  }, []);

  const subscribeMinimapPose = useCallback(
    (listener: (pose: MinimapPlayerPose) => void) => {
      if (!engineRef.current) return () => {};
      return engineRef.current.subscribeMinimapPose(listener);
    },
    [],
  );

  const handleToggleFlashlight = useCallback(() => {
    setFlashlightOn((prev) => {
      const next = !prev;
      engineRef.current?.setFlashlight(next);
      playFlashlightClick(next);
      return next;
    });
  }, []);

  const handleToggleCrouch = useCallback(() => {
    setCrouching((prev) => {
      const next = !prev;
      engineRef.current?.setCrouching(next);
      if (next) {
        setSprintLocked(false);
        engineRef.current?.setVirtualSprint(false);
      }
      return next;
    });
  }, []);

  const handleToggleSprint = useCallback(() => {
    setSprintLocked((prev) => {
      const next = !prev;
      engineRef.current?.setVirtualSprint(next);
      if (next) {
        setCrouching(false);
        engineRef.current?.setCrouching(false);
      }
      return next;
    });
  }, []);

  const handleVirtualMove = useCallback((forward: number, right: number, autoSprint: boolean) => {
    engineRef.current?.setVirtualMove(forward, right);
    engineRef.current?.setVirtualSprint(autoSprint || sprintLockedRef.current);
  }, []);

  const handleCrosshairInteract = useCallback(() => {
    engineRef.current?.triggerCrosshairInteract();
  }, []);

  const handleEnterDoorPortal = useCallback(
    (targetZone: ZoneId, label: string) => {
      if (doorLoadTimerRef.current) window.clearTimeout(doorLoadTimerRef.current);
      if (doorFadeTimerRef.current) window.clearTimeout(doorFadeTimerRef.current);

      playDoorTransitionCue();
      setDoorTransitionFade(true);
      setCrosshairTarget(null);

      doorLoadTimerRef.current = window.setTimeout(() => {
        setZoneId(targetZone);
        setActiveSubArea(null);
        if (targetZone !== 'Z07') setE1CountdownSec(null);
        engineRef.current?.loadZone(targetZone, 'main', true);
        showToast(`已穿過「${label}」進入 ${targetZone} ${ZONE_MAP[targetZone].name}`, 'info');

        doorFadeTimerRef.current = window.setTimeout(() => {
          setDoorTransitionFade(false);
        }, 180);
      }, 150);
    },
    [showToast],
  );

  const handleEnterDoorPortalRef = useRef(handleEnterDoorPortal);
  handleEnterDoorPortalRef.current = handleEnterDoorPortal;

  const handleDoorToggled = useCallback(
    (targetZone: ZoneId, _label: string, isOpen: boolean) => {
      playDoorTransitionCue();
      if (isOpen) {
        showToast(`已開啟通往 ${targetZone} ${ZONE_MAP[targetZone].name} 的門，可直接步入。`, 'info');
      } else {
        showToast(`已關閉通往 ${targetZone} 的連接門。`, 'info');
      }
    },
    [showToast],
  );
  const handleDoorToggledRef = useRef(handleDoorToggled);
  handleDoorToggledRef.current = handleDoorToggled;

  const handleCabinetToggled = useCallback(
    (label: string, isOpen: boolean) => {
      playArchiveCabinetCue(isOpen);
      if (isOpen) {
        showToast(`已開啟 ${label}（所有抽屜、卷宗與檔案盒皆已展開）`, 'info');
      } else {
        showToast(`已關閉 ${label}。`, 'info');
      }
    },
    [showToast],
  );
  const handleCabinetToggledRef = useRef(handleCabinetToggled);
  handleCabinetToggledRef.current = handleCabinetToggled;

  const handleCassetteToggled = useCallback(
    (_label: string, isPlaying: boolean) => {
      playFlashlightClick(isPlaying);
      const lang = saveStateRef.current.gameLang;
      if (isPlaying && !saveStateRef.current.filesCollected.includes('DOC-30-TAPE')) {
        const res = collectClueDocument(saveStateRef.current, 'DOC-30-TAPE');
        commitSaveState(res.nextState);
        playPuzzleSoundCue(res.soundCue);
      }
      if (isPlaying) {
        showToast(
          lang === 'en'
            ? 'Cassette playing: Calibration Record — Seventh'
            : '卡帶錄音機開始播放：第七次校準記錄',
          'info',
        );
      } else {
        showToast(lang === 'en' ? 'Cassette stopped.' : '已停止卡帶錄音機。', 'info');
      }
    },
    [commitSaveState, showToast],
  );
  const handleCassetteToggledRef = useRef(handleCassetteToggled);
  handleCassetteToggledRef.current = handleCassetteToggled;

  const handleCassetteEnded = useCallback(() => {
    triggerMonologue('cassette_ended', 'Z30');
  }, [triggerMonologue]);
  const handleCassetteEndedRef = useRef(handleCassetteEnded);
  handleCassetteEndedRef.current = handleCassetteEnded;

  const handleSelectLang = useCallback(
    (lang: GameLang) => {
      const next: LabSaveState = { ...saveStateRef.current, gameLang: lang };
      commitSaveState(next);
      engineRef.current?.setGameLang(lang);
    },
    [commitSaveState],
  );

  // Inspectable prop: resolve copy from the data layer; unknown ids simply do
  // not open a card. The first examination records the id (deduplicated) —
  // count only, no puzzle / clue / achievement linkage.
  const handleInspectProp = useCallback(
    (target: InspectablePropTarget) => {
      const spec = getPropInspection(target.id);
      if (!spec) return;
      setInspectSpec(spec);
      const current = saveStateRef.current.inspectedPropIds ?? [];
      if (!current.includes(target.id)) {
        commitSaveState({
          ...saveStateRef.current,
          inspectedPropIds: [...current, target.id],
        });
      }
    },
    [commitSaveState],
  );
  const handleInspectPropRef = useRef(handleInspectProp);
  handleInspectPropRef.current = handleInspectProp;

  // Inspectable creature: resolve copy from the creature data layer; unknown ids
  // simply do not open a card. The first examination records the id (deduplicated)
  // and persists to the save state — count only, no puzzle / clue / achievement
  // linkage. Kept separate from inspectedPropIds, never mixed into one set.
  const handleInspectCreature = useCallback((target: InspectablePropTarget) => {
    const spec = getCreatureInspection(target.id);
    if (!spec) return;
    setCreatureSpec(spec);
    const current = saveStateRef.current.inspectedCreatureIds ?? [];
    if (!current.includes(target.id)) {
      inspectedCreatureIdsRef.current.add(target.id);
      commitSaveState({
        ...saveStateRef.current,
        inspectedCreatureIds: [...current, target.id],
      });
    }
  }, [commitSaveState]);
  const handleInspectCreatureRef = useRef(handleInspectCreature);
  handleInspectCreatureRef.current = handleInspectCreature;

  // Fires right before the old zone is swapped out: raise the black curtain.
  const handleZonePromoting = useCallback((_targetZone: ZoneId, _label: string) => {
    if (doorLoadTimerRef.current) window.clearTimeout(doorLoadTimerRef.current);
    if (doorFadeTimerRef.current) window.clearTimeout(doorFadeTimerRef.current);
    setDoorTransitionFade(true);
    setCrosshairTarget(null);
    setInspectSpec(null);
    setCreatureSpec(null);
  }, []);
  const handleZonePromotingRef = useRef(handleZonePromoting);
  handleZonePromotingRef.current = handleZonePromoting;

  // Fires after the new zone is built: sync state, then fade the curtain out.
  const handleZonePromoted = useCallback(
    (newZoneId: ZoneId, zoneName: string) => {
      setZoneId(newZoneId);
      setActiveSubArea(null);
      if (newZoneId !== 'Z07') setE1CountdownSec(null);

      doorFadeTimerRef.current = window.setTimeout(() => {
        setDoorTransitionFade(false);
        doorFadeTimerRef.current = null;
      }, 180);
      showToast(`已步入 ${newZoneId} ${zoneName}`, 'info');
    },
    [showToast],
  );
  const handleZonePromotedRef = useRef(handleZonePromoted);
  handleZonePromotedRef.current = handleZonePromoted;

  // Mount isolated Three.js engine once (guarded against WebGL unavailability).
  // SceneEngine is pulled in by dynamic import so the three.js vendor bundle
  // stays out of the initial chunk on mobile.
  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;
    let disposed = false;
    let engine: SceneEngine | null = null;

    void import('./three/SceneEngine')
      .then(({ SceneEngine: Engine }) => {
        if (disposed) return;
        try {
          setWebglError(null);
          const callbacks: SceneEngineCallbacks = {
            onSelectZoneFromCanvas: (pickedId) => {
              setZoneId(pickedId);
              setActiveSubArea(null);
              setCameraMode('main');
              engine?.loadZone(pickedId, 'main', false);
            },
            onHoverBlueprintLabel: (label) => {
              setBlueprintHoverLabel(label);
            },
            onInteractPuzzleNode: (node) => {
              handleInteractCanvasNodeRef.current(node);
            },
            onCrosshairTargetChange: (target) => {
              setCrosshairTarget(target);
            },
            onPointerLockChange: (locked) => {
              setPointerLocked(locked);
            },
            onEnterDoorPortal: (targetZone, label) => {
              handleEnterDoorPortalRef.current(targetZone, label);
            },
            onDoorToggled: (targetZone, label, isOpen) => {
              handleDoorToggledRef.current(targetZone, label, isOpen);
            },
            onCabinetToggled: (label, isOpen) => {
              handleCabinetToggledRef.current(label, isOpen);
            },
            onCassetteToggled: (label, isPlaying) => {
              handleCassetteToggledRef.current(label, isPlaying);
            },
            onCassetteEnded: () => {
              handleCassetteEndedRef.current();
            },
            onZonePromoting: (targetZone, label) => {
              handleZonePromotingRef.current(targetZone, label);
            },
            onZonePromoted: (newZoneId, zoneName) => {
              handleZonePromotedRef.current(newZoneId, zoneName);
            },
            onMinimapDataChange: (snapshot) => {
              setMinimapSnapshot(snapshot);
            },
            onFootstep: (params) => {
              footstepCountRef.current += 1;
              const rootEl = viewportRootRef.current;
              if (rootEl) {
                rootEl.dataset.footstepCount = String(footstepCountRef.current);
                rootEl.dataset.footstepSurface = params.surface;
              }
            },
            onWakeCutsceneComplete: () => {
              handleWakeCompleteRef.current();
            },
            onWakeSeenWall: () => {
              handleWakeSeenWallRef.current();
            },
            onInspectProp: (target) => {
              handleInspectPropRef.current(target);
            },
            onInspectCreature: (target) => {
              handleInspectCreatureRef.current(target);
            },
          };

          engine = new Engine(el, callbacks, initialQuality);
          engine.syncSaveState(saveStateRef.current);
          engineRef.current = engine;
          applySettingsToEngine(settingsRef.current);
          engine.setQualityPreset(settingsRef.current.quality);
          // Raise the fixed, non-interactive menu backdrop once the engine is up.
          (engineRef.current as MenuBackdropEngine | null)?.enterMenuBackdrop?.();
        } catch (err) {
          const detail = err instanceof Error ? err.message : '無法建立 WebGL2 繪圖環境';
          setWebglError(detail);
        }
      })
      .catch(() => {
        if (!disposed) setWebglError('無法載入 3D 繪圖模組');
      });

    return () => {
      disposed = true;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (doorLoadTimerRef.current) window.clearTimeout(doorLoadTimerRef.current);
      if (doorFadeTimerRef.current) window.clearTimeout(doorFadeTimerRef.current);
      engine?.dispose();
      engineRef.current = null;
      stopAllBgm();
      if (monoTimerRef.current) window.clearTimeout(monoTimerRef.current);
      setMonoCaption(null);
    };
  }, [initialQuality, applySettingsToEngine]);

  // Keyboard shortcuts for both First-Person Play Mode and Studio Inspector Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Inspection card owns Esc first; it does not trigger the drawer mutex.
      if (inspectSpecRef.current || creatureSpecRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setInspectSpec(null);
          setCreatureSpec(null);
        }
        return;
      }

      if (!playModeRef.current && screenRef.current !== 'studio') return;

      if (playModeRef.current) {
        if (e.code === 'KeyF') {
          e.preventDefault();
          handleToggleFlashlight();
        } else if (e.code === 'KeyC') {
          e.preventDefault();
          handleToggleCrouch();
        } else if (e.code === 'KeyE') {
          e.preventDefault();
          handleCrosshairInteract();
        } else if (e.code === 'KeyM' && showTestMinimap) {
          e.preventDefault();
          handleToggleMinimap();
        } else if (e.code === 'KeyP') {
          e.preventDefault();
          engineRef.current?.releasePointerLock();
          setMaterialsOpen(false);
          setAuditOpen(false);
          setSettingsOpen(false);
          setSaveOpen(false);
          setPuzzlesOpen((v) => !v);
        } else if (e.key === 'Escape') {
          setMaterialsOpen(false);
          setAuditOpen(false);
          setSettingsOpen(false);
          setSaveOpen(false);
          setPuzzlesOpen(false);
        }
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'p' || e.key === 'P') {
        setMaterialsOpen(false);
        setAuditOpen(false);
        setSettingsOpen(false);
        setSaveOpen(false);
        setPuzzlesOpen((v) => !v);
      } else if (e.key === '1') {
        handleSelectCamera('main');
      } else if (e.key === '2') {
        handleSelectCamera('connection');
      } else if (e.key === '3') {
        handleSelectCamera('wall');
      } else if (e.key === '0') {
        handleSelectZone('Z00');
      } else if (e.key === '[') {
        const { prevId } = resolveRouteNeighbors(zoneId);
        handleSelectZone(prevId);
      } else if (e.key === ']') {
        const { nextId } = resolveRouteNeighbors(zoneId);
        handleSelectZone(nextId);
      } else if (e.key === 'Escape') {
        setMaterialsOpen(false);
        setAuditOpen(false);
        setSettingsOpen(false);
        setSaveOpen(false);
        setPuzzlesOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    zoneId,
    handleSelectCamera,
    handleSelectZone,
    handleToggleFlashlight,
    handleToggleCrouch,
    handleCrosshairInteract,
    handleToggleMinimap,
    showTestMinimap,
  ]);

  const activeCameraSpec =
    cameraMode === 'walk'
      ? null
      : scaledCameras.find((c) => c.id === cameraMode) ?? scaledCameras[0];

  const scaleSpec = SCALE_PRESETS[scalePreset];

  return (
    <div
      ref={viewportRootRef}
      data-testid="viewport-root"
      data-zone={zoneId}
      data-scale={scalePreset}
      data-quality={qualityPreset}
      data-play-mode={playMode ? 'true' : 'false'}
      data-footstep-count="0"
      data-footstep-surface="tile"
      className="relative w-full h-[100dvh] overflow-hidden bg-[#0b0c0e]"
    >
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful WebGL Fallback Notice */}
      {webglError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-[#090b0d]/96">
          <div className="max-w-md studio-panel rounded-lg border border-white/[0.1] p-6 text-center space-y-4">
            <h2 className="font-editorial text-base font-semibold tracking-wide text-[#f2f3f4]">
              無法初始化 3D 繪圖視窗
            </h2>
            <p className="text-xs text-[#a4aab2] leading-relaxed">
              目前瀏覽器環境尚未啟用 WebGL 加速或發生繪圖異常（{webglError}）。請確認瀏覽器已開啟硬體加速後重新整理頁面。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="studio-cta-primary px-4 py-2 rounded-md text-xs font-medium text-[#f2f3f4] cursor-pointer transition-all"
            >
              重新載入預覽
            </button>
          </div>
        </div>
      )}

      {/* Lightweight Film Grain & Vignette Overlay (compositor-only, no backdrop-filter) */}
      {filmFilter && (
        <div className="pointer-events-none fixed inset-0 z-10">
          <div className="absolute inset-0 horror-vignette" />
          <div className="absolute inset-0 horror-grain opacity-65" />
          <div className="absolute inset-0 horror-scanlines opacity-30" />
        </div>
      )}

      {/* Subtle Architectural Optical Frame Corners (Studio desktop only, framing the viewport without overlapping HUD) */}
      {!playMode && screen === 'studio' && (
        <div className="pointer-events-none fixed inset-3.5 z-10 hidden sm:block" aria-hidden="true">
          <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l border-white/[0.15]" />
          <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-white/[0.15]" />
          <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-white/[0.15]" />
          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-white/[0.15]" />
        </div>
      )}

      {/* Measured Top-Left Scrim so unboxed editorial type stays WCAG AA legible over bright tiles */}
      <div
        className="pointer-events-none fixed top-0 left-0 w-[min(640px,88vw)] h-32 sm:h-36 z-10 header-scrim"
        aria-hidden="true"
      />

      {/* Smooth Doorway Transition Fade Curtain */}
      <div
        className={`pointer-events-none fixed inset-0 z-30 bg-[#050607] door-fade-curtain ${
          doorTransitionFade ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Top-Left Unboxed Editorial Specimen Plate (Zero pills, zero pulsing dots, clean typographic hierarchy) */}
      {(playMode || screen === 'studio') && (
      <header
        style={{
          top: 'max(1.15rem, env(safe-area-inset-top))',
          left: 'max(1.25rem, env(safe-area-inset-left))',
        }}
        className={`pointer-events-none fixed z-20 ${
          playMode
            ? 'max-w-[min(520px,52vw)]'
            : 'right-4 sm:right-auto sm:max-w-[min(780px,82vw)]'
        }`}
      >
        <div className="flex flex-nowrap sm:flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1
            className={`font-editorial text-[15px] sm:text-[17px] font-semibold tracking-[0.14em] text-[#f5f6f7] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${
              playMode ? 'hidden sm:inline' : ''
            }`}
          >
            第 7201 面
          </h1>
          <span
            className={`text-xs text-white/35 font-light ${playMode ? 'hidden sm:inline' : ''}`}
            aria-hidden="true"
          >
            /
          </span>
          <span className="text-xs font-mono-tabular font-medium tracking-wider text-[#8bc9b5] whitespace-nowrap shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {activeSubArea ? activeSubArea.id : zone.id}
          </span>
          <span className="text-[13px] font-medium text-[#e4e7ea] truncate min-w-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {activeSubArea ? `${zone.name}（${activeSubArea.label}）` : zone.name}
          </span>
        </div>

        {!playMode && (
          <div className="mt-1.5 space-y-1">
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono-tabular text-[#a7b0ba] tracking-wide">
              <span className="text-[#8bc9b5]">{APP_VERSION}</span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span className="text-[#c8a56a]">{scaleSpec.shortLabel} · {scaleSpec.areaLabel}</span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span>{qualityProfile.label} PBR</span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span>第 {loopLevel} 週目</span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span>{metrics.displayDims}</span>
            </div>
            <p className="text-[11px] text-[#aeb4bc] leading-relaxed max-w-xl line-clamp-1 sm:line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {activeSubArea
                ? `${activeSubArea.id} ${activeSubArea.label} — ${activeSubArea.note}`
                : `${activeCameraSpec?.label}（FOV ${activeCameraSpec?.fov}°）— ${activeCameraSpec?.description}`}
            </p>
          </div>
        )}
      </header>
      )}

      {/* Interactive 3D Hover Prompt (Studio mode only) */}
      {!playMode && screen === 'studio' && blueprintHoverLabel && (
        <div className="pointer-events-none fixed top-18 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] truncate studio-panel border border-[#5fa38d]/45 px-3.5 py-1.5 rounded-md text-xs text-[#edf1f3] animate-toast-in">
          <span className="text-[#8bc9b5] mr-1.5">
            {zoneId === 'Z00' ? '進入區域' : '場景互動'}
          </span>
          <span>
            {blueprintHoverLabel}
            {zoneId === 'Z00' ? `（${scaleSpec.name}）` : ''}
          </span>
        </div>
      )}

      {/* Puzzle & Clue Interaction Feedback Banner */}
      {puzzleToast && (
        <div
          role="status"
          className={`pointer-events-none fixed top-20 left-1/2 z-30 max-w-[92vw] sm:max-w-xl px-4 py-2.5 rounded-md border text-xs leading-relaxed shadow-2xl animate-toast-in flex items-center gap-2.5 ${
            puzzleToast.tone === 'error'
              ? 'bg-[#211112]/96 border-[#a3423c]/70 text-[#f5c2be]'
              : puzzleToast.tone === 'success'
                ? 'bg-[#10211c]/96 border-[#4c967e]/70 text-[#c9f2e4]'
                : 'studio-panel border-white/[0.14] text-[#eceef0]'
          }`}
        >
          <span
            className={`text-[10px] font-mono-tabular tracking-wider shrink-0 ${
              puzzleToast.tone === 'error'
                ? 'text-[#e07a74]'
                : puzzleToast.tone === 'success'
                  ? 'text-[#7cc4ab]'
                  : 'text-[#c8a56a]'
            }`}
          >
            {puzzleToast.tone === 'error'
              ? '警示'
              : puzzleToast.tone === 'success'
                ? '完成'
                : '紀錄'}
          </span>
          <span className="text-white/15" aria-hidden="true">|</span>
          <span>{puzzleToast.message}</span>
        </div>
      )}

      {/* Inner-monologue subtitle caption (bottom lower-third, bilingual) */}
      {settings.subtitles && monoCaption && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[26%] left-1/2 -translate-x-1/2 z-30 max-w-[92vw] sm:max-w-2xl px-5 py-3 rounded-md studio-panel border border-white/[0.12] bg-[#0c0d10]/88 shadow-2xl"
        >
          <p className="font-editorial italic text-[15px] sm:text-base leading-relaxed text-[#e6e9ec] text-center">
            {saveState.gameLang === 'en' ? monoCaption.en : monoCaption.cn}
          </p>
        </div>
      )}

      {/* Opening flow: title menu → skip-able preload gate */}
      {screen === 'menu' && (
        <MainMenu
          onStart={beginLoading}
          onOpenSettings={handleOpenSettings}
          onOpenSave={handleOpenSave}
        />
      )}
      {screen === 'loading' && (
        <LoadingScreen
          loaded={preloadProgress.loaded}
          total={preloadProgress.total}
          failed={preloadFailed}
          onSkip={skipLoading}
        />
      )}

      {/* First-Person Survival-Horror HUD OR Studio Bottom Control Dock */}
      {playMode ? (
        <FirstPersonHud
          flashlightOn={flashlightOn}
          crouching={crouching}
          sprintLocked={sprintLocked}
          pointerLocked={pointerLocked}
          crosshairTarget={crosshairTarget}
          puzzlesSolvedCount={saveState.puzzlesSolved.length}
          puzzlesTotalCount={PUZZLE_ORDER.length}
          showTestMinimap={showTestMinimap}
          minimapOpen={minimapOpen}
          minimapSnapshot={minimapSnapshot}
          getInitialMinimapPose={getInitialMinimapPose}
          subscribeMinimapPose={subscribeMinimapPose}
          onToggleMinimap={handleToggleMinimap}
          onToggleFlashlight={handleToggleFlashlight}
          onToggleCrouch={handleToggleCrouch}
          onToggleSprint={handleToggleSprint}
          onOpenPuzzles={() => {
            engineRef.current?.releasePointerLock();
            setMaterialsOpen(false);
            setAuditOpen(false);
            setSettingsOpen(false);
            setSaveOpen(false);
            setPuzzlesOpen((v) => !v);
          }}
          onInteract={handleCrosshairInteract}
          onVirtualMove={handleVirtualMove}
          onExitPlayMode={handleExitPlayMode}
          touchHandedness={settings.touchHandedness}
          onOpenSave={() => {
            engineRef.current?.releasePointerLock();
            setMaterialsOpen(false);
            setAuditOpen(false);
            setPuzzlesOpen(false);
            setSaveOpen(true);
          }}
        />
      ) : screen === 'studio' ? (
        <ControlDock
          zone={zone}
          scalePreset={scalePreset}
          qualityPreset={qualityPreset}
          activeSubArea={activeSubArea}
          cameraMode={cameraMode}
          loopLevel={loopLevel}
          filmFilter={filmFilter}
          collapsed={dockCollapsed}
          gameLang={saveState.gameLang}
          puzzlesSolvedCount={saveState.puzzlesSolved.length}
          puzzlesTotalCount={PUZZLE_ORDER.length}
          onToggleCollapsed={() => setDockCollapsed((v) => !v)}
          onSelectZone={handleSelectZone}
          onSelectScale={handleSelectScale}
          onSelectQuality={handleSelectQuality}
          onSelectSubArea={handleSelectSubArea}
          onSelectCamera={handleSelectCamera}
          onSelectLoop={handleSelectLoop}
          onToggleFilmFilter={handleToggleFilmFilter}
          onSelectLang={handleSelectLang}
          onOpenPuzzles={() => {
            setMaterialsOpen(false);
            setAuditOpen(false);
            setSettingsOpen(false);
            setSaveOpen(false);
            setPuzzlesOpen((v) => !v);
          }}
          onOpenMaterials={() => {
            setAuditOpen(false);
            setPuzzlesOpen(false);
            setSaveOpen(false);
            setSettingsOpen(false);
            setMaterialsOpen(true);
          }}
          onOpenAudit={() => {
            setMaterialsOpen(false);
            setPuzzlesOpen(false);
            setSaveOpen(false);
            setSettingsOpen(false);
            setAuditOpen(true);
          }}
          onOpenSettings={() => {
            setMaterialsOpen(false);
            setAuditOpen(false);
            setPuzzlesOpen(false);
            setSaveOpen(false);
            setSettingsOpen(true);
          }}
          onOpenSave={() => {
            setMaterialsOpen(false);
            setAuditOpen(false);
            setPuzzlesOpen(false);
            setSettingsOpen(false);
            setSaveOpen(true);
          }}
          onCaptureSnapshot={handleCaptureSnapshot}
          onExportGlb={handleExportGlb}
          onEnterPlayMode={handleEnterPlayMode}
        />
      ) : null}

      {/* Interactive Puzzle Progress, E1–E5 Linkage & GDD Ch.8 Clue Archive Drawer */}
      <PuzzleHudDrawer
        open={puzzlesOpen}
        currentZoneId={zoneId}
        loopLevel={loopLevel}
        saveState={saveState}
        e1CountdownSec={e1CountdownSec}
        onClose={() => setPuzzlesOpen(false)}
        onJumpZone={(id) => {
          handleSelectZone(id);
        }}
        onTriggerPuzzleNode={handleTriggerPuzzleNode}
        onCollectClue={handleCollectClue}
        onResetSave={handleResetSave}
      />

      {/* On-Demand Procedural Material Cards Drawer (M01–M12) */}
      <MaterialDrawer
        open={materialsOpen}
        activeZoneMaterials={zone.materials}
        onClose={() => setMaterialsOpen(false)}
      />

      {/* On-Demand C-Checklist Audit, Full EN Prompt Bundle Composer & F-Ledger Modal */}
      <PromptAuditModal
        open={auditOpen}
        zone={zone}
        scalePreset={scalePreset}
        activeSubArea={activeSubArea}
        cameraMode={cameraMode}
        loopLevel={loopLevel}
        onClose={() => setAuditOpen(false)}
        onJumpZone={handleSelectZone}
        onSelectScale={handleSelectScale}
        onSelectSubArea={handleSelectSubArea}
      />

      {/* Settings panel: graphics, audio, control preferences (persisted) */}
      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updateSettings}
      />

      {/* Multi-slot save / progress panel */}
      <SaveProgressDrawer
        open={saveOpen}
        saveState={saveState}
        loopLevel={loopLevel}
        slots={slots}
        onClose={() => setSaveOpen(false)}
        onLoadSlot={handleLoadSlot}
        onOverwriteSlot={handleOverwriteSlot}
        onSaveNewSlot={handleSaveNewSlot}
        onDeleteSlot={handleDeleteSlot}
      />

      {/* Inspection card shared by pocket props (n/6) and zone aberrations (n/4) */}
      <InspectCard
        open={inspectSpec !== null || creatureSpec !== null}
        spec={inspectSpec ?? creatureSpec}
        inspectedCount={
          creatureSpec
            ? inspectedCreatureIdsRef.current.size
            : (saveState.inspectedPropIds ?? []).length
        }
        total={creatureSpec ? INSPECTION_CREATURE_TOTAL : INSPECTION_PROP_TOTAL}
        subtitle={
          creatureSpec
            ? saveState.gameLang === 'en'
              ? 'A zone aberration observed up close.'
              : '畸變體現場觀察。'
            : undefined
        }
        lang={saveState.gameLang}
        onClose={() => {
          setInspectSpec(null);
          setCreatureSpec(null);
        }}
      />
    </div>
  );
}
