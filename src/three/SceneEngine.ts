import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  ZONE_MAP,
  computeScaledCameras,
  getZoneScaledMetrics,
  type CameraPresetSpec,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData';
import { createLabMaterialLibrary, type LabMaterialLibrary } from './materials';
import {
  collectDisposableTextures,
  isSharedMaterial,
  MATERIAL_MAP_FIELDS,
} from './resourceOwnership';
import { releaseInstancedMeshBuffers } from './instanceDisposal';
import { createMenuBackdrop, type MenuBackdropHandle } from './menuBackdrop';
import {
  resolveReducedMotionMatches,
  resolveReducedMotionMediaQuery,
} from './reducedMotion';
import {
  computeCameraDrift,
  computeSwayAngle,
  resolveMenuMotionParams,
  type MenuMotionParams,
} from './menuBackdropParams';
import { lerpWakePose, smoothstep01, type WakeCutscenePose } from './wakePose';
import { buildZoneScene } from './zoneRegistry';
import type {
  ArchiveCabinetTarget,
  BuiltZoneResult,
  CassetteTapeTarget,
  DoorPortalTarget,
  InspectablePropTarget,
  PickableZoneTarget,
  PuzzleNode,
} from './builders/types';
import { getActiveZoneColliders, toggleArchiveCabinetTarget } from './archiveCabinets';
import {
  releaseAllCassettes,
  spinCassetteReels,
  stopAllCassettes,
  syncCassetteLamp,
  toggleCassettePlayer,
} from './cassettePlayers';
import { pauseAllBgm } from './bgmManager';
import { shouldAdvanceAnimation, shouldSuspendPlaybackOnHidden } from './lifecycleGuards';
import {
  getQualityProfile,
  isSoftwareGlRendererName,
  planContextRestore,
  resolveComposerFailureFallback,
  resolveFogDensity,
  resolveHemiFill,
  resolveParticlesEnabled,
  resolveRenderPath,
  resolveRestoreExposure,
  resolveRendererDegradation,
  resolveShadowSettings,
  shouldAttemptComposer,
  type QualityPreset,
  type QualityProfile,
} from './qualityConfig';
import { tickInspectProp } from './inspectProps';
import type { GameLang, LabSaveState } from '../data/puzzleEngine';
import {
  DOOR_WALL_THICKNESS,
  BASE_LOOK_SENSITIVITY,
  CROUCH_EYE_HEIGHT,
  STANDING_EYE_HEIGHT,
  applyLookDelta,
  clampToWalkBounds,
  computeRoomWalkBounds,
  computeYawPitchFromLook,
  findNearestPortalInReach,
  sampleFloorElevation,
  stepFirstPersonMotion,
  type FirstPersonState,
  type OpenDoorAperture,
  type ObstacleBox2D,
  type RoomWalkBounds,
} from './firstPersonController';
import {
  computeAdjacentRoomTransform,
  detectPortalThresholdCrossing,
  findMatchingReturnPortal,
  transformPlayerAcrossPortal,
} from './portalAlignment';
import {
  classifySurfaceType,
  createFootstepTracker,
  getDefaultSurfaceForZone,
  stepFootstepTracker,
  type FootstepSurface,
  type FootstepSynthParams,
  type FootstepTrackerState,
} from './footstepSystem';
import { collectOpenApertures } from './portalApertures';
import {
  DOOR_PROXIMITY_REACH,
  INTERACTION_REACH,
  isWithinReach,
} from './interactionTargets';
import { findTargetOwner, resolveRayHitTarget } from './rayHitTarget';
import {
  dampProgress,
  needsDamp,
  occluderVisible,
  portalTarget,
  shouldReleaseMounted,
  slitVisible,
  snapToTarget,
  PORTAL_DAMPING,
} from './portalAnimation';
import { cabinetLabel, cassetteLabel, doorLabel, inspectLabel } from './crosshairLabels';
import {
  resolveBaseEnvironmentIntensity,
  resolveLoopAtmosphereScalars,
  resolveLoopFogTintDrift,
  resolveRakeSpotColor,
} from './zoneLighting';
import type {
  MinimapObstacleRect,
  MinimapPlayerPose,
  ZoneMinimapSnapshot,
} from './minimapModel';
import { playSurfaceFootstep, setSfxVolume } from './soundEffects';

// Pre-allocated scratch objects (zero GC in render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _centerNdc = new THREE.Vector2(0, 0);
const _flashPos = new THREE.Vector3();
const _flashTarget = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _footOrigin = new THREE.Vector3();
const _downDir = new THREE.Vector3(0, -1, 0);
const _obsBox = new THREE.Box3();
const _obsCenter = new THREE.Vector3();
const _obsSize = new THREE.Vector3();

/**
 * Free-fly camera speeds (m/s) for the studio / freeWalk rig. This branch moves
 * the camera directly rather than the first-person player controller, so its
 * speeds are independent of WALK_SPEED / SPRINT_SPEED in firstPersonController.
 */
const FREE_CAMERA_WALK_SPEED = 2.8;
const FREE_CAMERA_SPRINT_SPEED = 5.2;

function isSoftwareGlContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return isSoftwareGlRendererName(gpu);
  } catch {
    return false;
  }
}

/**
 * Generates an atmospheric underground-laboratory PMREM environment texture based on RoomEnvironment,
 * augmented with overhead cool T8 light strips and warm tungsten/emergency bounce accents so wet puddles,
 * stainless steel, glass flasks, and damp tiles catch realistic physical reflections.
 */
function createLabEnvironmentTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();

  // Subtle cool overhead fluorescent strip panels
  const coolStripMat = new THREE.MeshBasicMaterial({ color: 0xbfe3f7 });
  for (const x of [-4, 0, 4]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 10), coolStripMat);
    strip.position.set(x, 12.2, 0);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  }

  // Warm tungsten side reflection card for metallic & puddle contrast
  const warmCard = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 3.5),
    new THREE.MeshBasicMaterial({ color: 0xffb964 }),
  );
  warmCard.position.set(-11, 3.2, -3);
  warmCard.rotation.y = Math.PI / 2;
  envScene.add(warmCard);

  // Dim red emergency accent card on opposite wall
  const redCard = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 2.5),
    new THREE.MeshBasicMaterial({ color: 0x992a24 }),
  );
  redCard.position.set(11, 4.0, 4);
  redCard.rotation.y = -Math.PI / 2;
  envScene.add(redCard);

  const envTex = pmrem.fromScene(envScene, 0.045).texture;
  // Scene.dispose() only dispatches an event; inline geometries and materials
  // are not freed, so traverse and release them after the PMREM bake.
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) m?.dispose();
    }
  });
  envScene.dispose();
  pmrem.dispose();
  return envTex;
}

export interface CrosshairTargetInfo {
  kind: 'puzzle' | 'document' | 'door' | 'cabinet' | 'cassette' | 'prop' | 'creature';
  id: string;
  label: string;
  targetZone?: ZoneId;
  doorOpen?: boolean;
  cabinetOpen?: boolean;
  cassettePlaying?: boolean;
}

export interface SceneEngineCallbacks {
  onSelectZoneFromCanvas: (zoneId: ZoneId) => void;
  onHoverBlueprintLabel: (label: string | null) => void;
  onInteractPuzzleNode?: (node: PuzzleNode) => void;
  onCrosshairTargetChange?: (target: CrosshairTargetInfo | null) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onEnterDoorPortal?: (targetZone: ZoneId, label: string) => void;
  onDoorToggled?: (targetZone: ZoneId, label: string, isOpen: boolean) => void;
  onCabinetToggled?: (label: string, isOpen: boolean) => void;
  onCassetteToggled?: (label: string, isPlaying: boolean) => void;
  onCassetteEnded?: (label: string) => void;
  /** Fires when the player inspects a pocket prop (watch / notebook / keys / flashlight / pen / lighter). */
  onInspectProp?: (target: InspectablePropTarget) => void;
  /** Fires when the player inspects a zone aberration (muwen / gongzhan / qixun / luoyu). Separate chain from props. */
  onInspectCreature?: (target: InspectablePropTarget) => void;
  onZonePromoted?: (newZoneId: ZoneId, zoneName: string) => void;
  /** Fires once right before the old zone scene is swapped out (App raises the black curtain here). */
  onZonePromoting?: (targetZone: ZoneId, label: string) => void;
  onMinimapDataChange?: (snapshot: ZoneMinimapSnapshot | null) => void;
  onFootstep?: (params: FootstepSynthParams) => void;
  onWakeCutsceneComplete?: () => void;
  onWakeSeenWall?: () => void;
}

interface MountedAdjacentRoom {
  portalId: string;
  targetZone: ZoneId;
  built: BuiltZoneResult;
  wrapper: THREE.Group;
  offset: [number, number, number];
  rotationY: number;
  returnPortalId: string | null;
}

export class SceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private mats: LabMaterialLibrary;
  private envTexture: THREE.Texture | null = null;
  private ambientLight: THREE.AmbientLight;
  private keyFillHemi: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private isSoftwareGl: boolean;
  private callbacks: SceneEngineCallbacks;

  private currentZoneId: ZoneId = 'Z00';
  private currentScale: ScalePreset = 'F0';
  private currentQuality: QualityPreset = 'high';
  private currentZone: BuiltZoneResult | null = null;
  private mountedAdjacents = new Map<string, MountedAdjacentRoom>();
  /**
   * Warm-built adjacent rooms that have not been attached to the scene yet.
   * Built off the click path (on approach / hover) so opening a door does not
   * block the main thread reconstructing the whole zone.
   */
  private pendingAdjacent = new Map<string, BuiltZoneResult>();
  /** Portal ids whose warm build is currently scheduled in a deferred task. */
  private warmingAdjacent = new Set<string>();
  /** Reused aperture list for the motion / threshold checks; cleared and refilled each frame. */
  private readonly scratchApertures: OpenDoorAperture[] = [];
  /** Reused collision-box list; cleared and refilled each frame alongside the apertures. */
  private readonly scratchObstacles: ObstacleBox2D[] = [];
  /**
   * Reused raycast-target lists for the throttled crosshair / hover scans. Each is
   * cleared and refilled synchronously within a single scan; the Raycaster reads
   * the array inside `intersectObjects` and never retains it, so no per-scan
   * array allocation (`.map` / `.filter` copies) is left for the GC.
   */
  private readonly scratchPickableMeshes: THREE.Object3D[] = [];
  private readonly scratchNodeMeshes: THREE.Object3D[] = [];
  private readonly scratchPortalTargets: THREE.Object3D[] = [];
  private readonly scratchCabinetTargets: THREE.Object3D[] = [];
  private readonly scratchCassetteTargets: THREE.Object3D[] = [];
  private readonly scratchPropTargets: THREE.Object3D[] = [];
  private readonly scratchCreatureTargets: THREE.Object3D[] = [];
  private readonly scratchClosedPortals: DoorPortalTarget[] = [];
  private latestSaveState: LabSaveState | null = null;
  private gameLang: GameLang = 'cn';
  private loopLevel = 1;
  private freeWalk = false;

  // Main-menu fixed-camera 3D backdrop
  private menuMode = false;
  private menuBackdrop: MenuBackdropHandle | null = null;
  private menuMotion: MenuMotionParams = resolveMenuMotionParams({ reducedMotion: false, quality: 'high' });
  private menuCamBase = new THREE.Vector3(0, 1.62, 2.2);
  private menuCamTarget = new THREE.Vector3(0, 1.45, -6.0);
  private menuBaseYaw = 0;

  // First-person play mode state
  private playMode = false;
  private crouching = false;
  private flashlightOn = true;
  private pointerLocked = false;
  private walkBounds: RoomWalkBounds = computeRoomWalkBounds(ZONE_MAP.Z01, 'F0');
  private fpState: FirstPersonState = {
    x: 0,
    y: STANDING_EYE_HEIGHT,
    z: 1.4,
    yaw: 0,
    pitch: 0,
    crouching: false,
    bobPhase: 0,
    bobOffsetY: 0,
    bobOffsetX: 0,
    stepAccumulator: 0,
  };
  private virtualMove = { forward: 0, right: 0 };
  private virtualSprint = false;
  private headBobEnabled = true;
  /** Cached OS `prefers-reduced-motion` result; gates head-bob / idle motion. */
  private reducedMotion = false;
  /** MediaQueryList backing the reduced-motion `change` listener; null when unsupported. */
  private reducedMotionMediaQuery: MediaQueryList | null = null;
  private lookSensitivityMouse = 1;
  private lookSensitivityTouch = 1;
  private activeLookPointerId: number | null = null;
  private fpLastPointer = { x: 0, y: 0 };
  /** When true, the flashlight pose snaps to the camera this frame instead of lerping from a stale position. */
  private flashlightSnap = false;
  private activeCrosshairTarget: CrosshairTargetInfo | null = null;
  private activeCrosshairNode: PuzzleNode | null = null;
  private activeCrosshairPortal: DoorPortalTarget | null = null;
  private activeCrosshairCabinet: ArchiveCabinetTarget | null = null;
  private activeCrosshairCassette: CassetteTapeTarget | null = null;
  private activeCrosshairProp: InspectablePropTarget | null = null;
  private activeCrosshairCreature: InspectablePropTarget | null = null;
  private lastTargetScanMs = 0;

  // Wake cutscene: lying on the Z01 bed → sit up → turn right to the wall →
  // turn left during the opening line → stand, before first-person control
  private wakeActive = false;
  private wakeStartMs = 0;
  private wakePoses: {
    lie: WakeCutscenePose;
    sit: WakeCutscenePose;
    wall: WakeCutscenePose;
    turn: WakeCutscenePose;
    stand: WakeCutscenePose;
  } | null = null;
  private wakeWallFired = false;
  private static readonly WAKE_DURATION = 6.0;
  private static readonly WAKE_SIT_END = 0.3;
  private static readonly WAKE_WALL_END = 0.46;
  private static readonly WAKE_TURN_END = 0.72;

  // Randomized velocity + surface footstep system & test minimap spatial cache
  private footstepRaycaster = new THREE.Raycaster();
  private footstepTracker: FootstepTrackerState = createFootstepTracker();
  private floorSurfaceMeshes: THREE.Object3D[] = [];
  private currentSurface: FootstepSurface = 'tile';
  private currentMoveSpeed = 0;
  private cachedMinimapObstacles: MinimapObstacleRect[] = [];
  private minimapPoseListeners = new Set<(pose: MinimapPlayerPose) => void>();
  private lastMinimapEmitMs = 0;

  // Smooth camera transition state
  private transitionActive = false;
  private targetCamPos = new THREE.Vector3();
  private targetLookAt = new THREE.Vector3();
  private targetFov = 68;

  // Raycasting state
  private raycaster = new THREE.Raycaster();
  private lastRaycastMs = 0;
  private hoveredPick: PickableZoneTarget | null = null;
  private hoveredPuzzleNode: PuzzleNode | null = null;
  private hoveredDoorPortal: DoorPortalTarget | null = null;
  private hoveredCabinet: ArchiveCabinetTarget | null = null;
  private hoveredCassette: CassetteTapeTarget | null = null;
  private hoveredProp: InspectablePropTarget | null = null;
  /** Hovered zone aberration; creatures skip the prop gold highlight clone and pulse. */
  private hoveredCreature: InspectablePropTarget | null = null;
  /** Cloned highlight materials per hovered prop, restored + disposed on leave. */
  private propHighlight = new Map<InspectablePropTarget, { clones: THREE.Material[] }>();
  /** One-shot inspect pulse per prop group, decaying to 0 over ~1.2s. */
  private propPulse = new Map<THREE.Group, number>();
  private pointerDownPos = { x: 0, y: 0 };

  // Keyboard WASD walk state
  private keys = new Set<string>();

  // Loop management (high-precision performance.now() replaces deprecated THREE.Clock)
  private startMs = 0;
  private lastFrameMs = 0;
  private frameId = 0;
  private disposed = false;

  // Lightweight runtime performance governor: steps pixel ratio / bloom down
  // when sustained frame times are high, without rebuilding the current zone.
  private basePixelRatio = 1;
  private perfSampleMs = 0;
  private perfSampleFrames = 0;
  private perfLevel = 0;

  constructor(
    container: HTMLElement,
    callbacks: SceneEngineCallbacks,
    initialQuality: QualityPreset = 'high',
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentQuality = initialQuality;

    const qp = getQualityProfile(initialQuality);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }

    this.isSoftwareGl = isSoftwareGlContext(this.renderer.getContext());
    this.reducedMotion = this.resolvePrefersReducedMotion();
    this.attachReducedMotionListener();

    const degradation = resolveRendererDegradation({
      isSoftwareGl: this.isSoftwareGl,
      devicePixelRatio: window.devicePixelRatio || 1,
      pixelRatioCap: qp.pixelRatioCap,
      enableShadows: qp.enableShadows,
      enablePostProcessing: qp.enablePostProcessing,
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = qp.exposure;
    this.renderer.setPixelRatio(degradation.pixelRatio);
    this.basePixelRatio = degradation.pixelRatio;
    this.renderer.shadowMap.enabled = degradation.shadowsEnabled;
    this.renderer.shadowMap.type =
      qp.shadowType === 'pcfSoft'
        ? THREE.PCFSoftShadowMap
        : qp.shadowType === 'basic'
          ? THREE.BasicShadowMap
          : THREE.PCFShadowMap;

    const initW = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    const initH = Math.max(1, container.clientHeight || window.innerHeight || 720);
    this.renderer.setSize(initW, initH);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0c0e);

    // Physically realistic laboratory IBL reflections via PMREMGenerator (subtle underground luminance)
    this.envTexture = createLabEnvironmentTexture(this.renderer);
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.14;

    this.ambientLight = new THREE.AmbientLight(0x14161c, 0.16);
    this.scene.add(this.ambientLight);

    // Subtle cool-sky / damp-ground hemisphere fill so deep corners retain readable silhouette without washout
    this.keyFillHemi = new THREE.HemisphereLight(0x46576b, 0x161210, 0.08);
    this.scene.add(this.keyFillHemi);

    // Handheld warm-tungsten survival-horror flashlight (focused beam, no whiteout glare)
    this.flashlight = new THREE.SpotLight(0xffe4bd, 2.15, 13.0, Math.PI / 5.6, 0.72, 2.0);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlight.target = this.flashlightTarget;
    this.flashlight.visible = false;
    this.scene.add(this.flashlight, this.flashlightTarget);

    const aspect = initW / initH;
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.08, 360);
    this.camera.position.set(19, 17, 21);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = degradation.dampingEnabled;
    this.controls.dampingFactor = 0.07;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.maxDistance = 150;
    this.controls.minDistance = 0.25;
    this.controls.addEventListener('start', this.handleControlStart);

    this.raycaster.layers.set(1);

    // GPU-only PBR post-processing composer (with automatic safe fallback to direct renderer)
    if (shouldAttemptComposer({ isSoftwareGl: this.isSoftwareGl, enablePostProcessing: qp.enablePostProcessing })) {
      try {
        this.composer = this.buildComposer(initW, initH, qp);
      } catch {
        this.composer?.dispose();
        this.bloomPass?.dispose();
        this.composer = null;
        this.bloomPass = null;
      }
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createLabMaterialLibrary(maxAniso, this.isSoftwareGl);
    this.mats.applyQualityProfile(qp);

    this.bindEvents();
    this.loadZone('Z01', 'main', true, 'F0');
    this.startLoop();
  }

  private handleControlStart = () => {
    this.transitionActive = false;
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private handlePointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (locked !== this.pointerLocked) {
      this.pointerLocked = locked;
      this.activeLookPointerId = null;
      this.callbacks.onPointerLockChange?.(locked);
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth || 1280);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight || 720);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private applyRenderPixelRatio(ratio: number): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth || 1280);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight || 720);
    const safeRatio = Number.isFinite(ratio) && ratio > 0 ? Math.min(ratio, 3) : 1;
    this.renderer.setPixelRatio(safeRatio);
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(safeRatio);
      this.composer.setSize(w, h);
    }
  }

  /**
   * Samples average frame time over a short window and steps rendering cost
   * down in two stages (lower pixel ratio, then bloom off) when the GPU cannot
   * keep up. No zone rebuild or material reload is involved.
   */
  private adaptPerformance(delta: number): void {
    if (this.isSoftwareGl || this.disposed) return;
    if (!Number.isFinite(delta) || delta < 0) return;
    this.perfSampleMs += delta * 1000;
    this.perfSampleFrames += 1;
    if (this.perfSampleMs < 1500) return;
    const avgFps = this.perfSampleFrames / (this.perfSampleMs / 1000);
    this.perfSampleMs = 0;
    this.perfSampleFrames = 0;

    if (this.perfLevel === 0 && avgFps < 45) {
      this.perfLevel = 1;
      this.applyRenderPixelRatio(Math.min(this.basePixelRatio, 1.25));
    } else if (this.perfLevel === 1 && avgFps < 30) {
      this.perfLevel = 2;
      if (this.bloomPass) this.bloomPass.enabled = false;
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.delete(e.code);
  };

  /** Clear held-key / virtual-move state so alt-tab, focus loss or pointer-lock exit cannot leave stuck input. */
  private clearInputState() {
    this.keys.clear();
    this.virtualMove.forward = 0;
    this.virtualMove.right = 0;
    this.virtualSprint = false;
    // Release any held touch/mouse look pointer so an alt-tab or blur cannot
    // leave a stale pointer id that would jump the camera on refocus.
    if (this.activeLookPointerId !== null && this.renderer.domElement.hasPointerCapture(this.activeLookPointerId)) {
      try {
        this.renderer.domElement.releasePointerCapture(this.activeLookPointerId);
      } catch {
        // Capture may already have been released by the browser.
      }
    }
    this.activeLookPointerId = null;
    this.fpLastPointer.x = 0;
    this.fpLastPointer.y = 0;
  }

  private handleWindowBlur = () => {
    // Blur keeps its existing behaviour: release held keys / move state only.
    this.clearInputState();
  };

  private handleVisibilityChange = () => {
    if (!shouldSuspendPlaybackOnHidden(document.hidden)) return;
    // Hidden tab: release held input and suspend the BGM bed / stings. The
    // visible path does not call play() itself; the next zone/state refresh or
    // interaction retries through the existing silent-catch play() path.
    this.clearInputState();
    pauseAllBgm();
  };

  private findPuzzleNodeOwner(obj: THREE.Object3D): PuzzleNode | null {
    const nodes = this.currentZone?.puzzleNodes;
    if (!nodes || nodes.length === 0) return null;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const match = nodes.find((n) => n.mesh === cur);
      if (match) return match;
      cur = cur.parent;
    }
    return null;
  }

  private findDoorPortalOwner(obj: THREE.Object3D): DoorPortalTarget | null {
    const portals = this.currentZone?.doorPortals;
    if (!portals || portals.length === 0) return null;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const match = portals.find(
        (p) =>
          p.mesh === cur ||
          (p.doorPivot !== null && p.doorPivot === cur) ||
          (p.secondaryDoorPivot != null && p.secondaryDoorPivot === cur),
      );
      if (match) return match;
      cur = cur.parent;
    }
    return null;
  }

  private getDoorPortalRaycastTargets(
    portals: readonly DoorPortalTarget[],
    out: THREE.Object3D[],
  ): THREE.Object3D[] {
    out.length = 0;
    for (const p of portals) {
      if (p.isOpen) {
        // When open, only raycast the open door leaf(ves) (keeps open doorway vista 100% unobstructed!)
        if (p.doorPivot && p.doorPivot.visible) {
          out.push(p.doorPivot);
        }
        if (p.secondaryDoorPivot && p.secondaryDoorPivot.visible) {
          out.push(p.secondaryDoorPivot);
        }
      } else {
        out.push(p.mesh);
      }
    }
    return out;
  }

  private findArchiveCabinetOwner(obj: THREE.Object3D): ArchiveCabinetTarget | null {
    const cabinets = this.currentZone?.interactiveCabinets;
    if (!cabinets || cabinets.length === 0) return null;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const match = cabinets.find((c) => c.group === cur || c.closedModel === cur || c.openModel === cur);
      if (match) return match;
      cur = cur.parent;
    }
    return null;
  }

  private findCassetteOwner(obj: THREE.Object3D): CassetteTapeTarget | null {
    const cassettes = this.currentZone?.cassettePlayers;
    if (!cassettes || cassettes.length === 0) return null;
    return findTargetOwner(obj, cassettes, (c) => c.group);
  }

  private findInspectPropOwner(obj: THREE.Object3D): InspectablePropTarget | null {
    const props = this.currentZone?.inspectableProps;
    if (!props || props.length === 0) return null;
    return findTargetOwner(obj, props, (p) => p.group);
  }

  /**
   * Clone a prop's materials on hover (never mutates shared library materials),
   * and soften the emissive toward gold/teal. Restores originals and disposes
   * the clones on leave; clones are also covered by disposeBuiltZone cleanup.
   */
  private applyPropHighlight(prop: InspectablePropTarget, on: boolean): void {
    if (on) {
      if (this.propHighlight.has(prop)) return;
      const clones: THREE.Material[] = [];
      prop.group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const source = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = source.map((m) => {
          const c = m.clone();
          if (c instanceof THREE.MeshStandardMaterial) {
            c.emissive.setHex(0xc8a56a);
            c.emissiveIntensity = 0.32;
          }
          return c;
        });
        obj.userData.origPropMaterial = obj.material;
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
        clones.push(...cloned);
      });
      this.propHighlight.set(prop, { clones });
      return;
    }
    const rec = this.propHighlight.get(prop);
    if (!rec) return;
    prop.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const orig = obj.userData.origPropMaterial;
      if (orig !== undefined) {
        obj.material = orig;
        delete obj.userData.origPropMaterial;
      }
    });
    for (const c of rec.clones) c.dispose();
    this.propHighlight.delete(prop);
  }

  private getArchiveCabinetRaycastTargets(
    cabinets: readonly ArchiveCabinetTarget[],
    out: THREE.Object3D[],
  ): THREE.Object3D[] {
    out.length = 0;
    for (const c of cabinets) {
      const activeModel = c.isOpen ? c.openModel : c.closedModel;
      if (activeModel.visible) {
        out.push(activeModel);
      }
    }
    return out;
  }

  private clearCrosshairTarget() {
    this.activeCrosshairNode = null;
    this.activeCrosshairPortal = null;
    this.activeCrosshairCabinet = null;
    this.activeCrosshairCassette = null;
    this.activeCrosshairProp = null;
    this.activeCrosshairCreature = null;
    if (this.activeCrosshairTarget !== null) {
      this.activeCrosshairTarget = null;
      this.callbacks.onCrosshairTargetChange?.(null);
    }
  }

  private scanCrosshairTarget() {
    if (!this.playMode || !this.currentZone || this.currentZoneId === 'Z00') {
      this.clearCrosshairTarget();
      return;
    }

    this.raycaster.setFromCamera(_centerNdc, this.camera);

    let nextTarget: CrosshairTargetInfo | null = null;
    let nextNode: PuzzleNode | null = null;
    let nextPortal: DoorPortalTarget | null = null;
    let nextCabinet: ArchiveCabinetTarget | null = null;
    let nextCassette: CassetteTapeTarget | null = null;
    let nextProp: InspectablePropTarget | null = null;
    let nextCreature: InspectablePropTarget | null = null;

    // 1) Center-screen raycast against puzzle & collectible nodes (reach <= INTERACTION_REACH.puzzle)
    const nodes = this.currentZone.puzzleNodes;
    if (nodes && nodes.length > 0) {
      this.scratchNodeMeshes.length = 0;
      for (const n of nodes) this.scratchNodeMeshes.push(n.mesh);
      const hits = this.raycaster.intersectObjects(this.scratchNodeMeshes, true);
      if (hits.length > 0 && isWithinReach('puzzle', hits[0].distance)) {
        const node = this.findPuzzleNodeOwner(hits[0].object);
        if (node) {
          nextNode = node;
          nextTarget = {
            kind: node.type === 'document' ? 'document' : 'puzzle',
            id: node.id,
            label: node.label,
          };
        }
      }
    }

    // 2) Doorway portals (center-screen raycast <= INTERACTION_REACH.door OR proximity facing fallback for closed doors <= DOOR_PROXIMITY_REACH)
    if (!nextTarget && this.currentZone.doorPortals && this.currentZone.doorPortals.length > 0) {
      const portals = this.currentZone.doorPortals;
      const rayTargets = this.getDoorPortalRaycastTargets(portals, this.scratchPortalTargets);
      const hits = rayTargets.length > 0 ? this.raycaster.intersectObjects(rayTargets, true) : [];
      if (hits.length > 0 && isWithinReach('door', hits[0].distance)) {
        const portal = this.findDoorPortalOwner(hits[0].object);
        if (portal) {
          nextPortal = portal;
        }
      }
      if (!nextPortal) {
        this.camera.getWorldDirection(_lookDir);
        this.scratchClosedPortals.length = 0;
        for (const p of portals) {
          if (!p.isOpen) this.scratchClosedPortals.push(p);
        }
        const near = findNearestPortalInReach(
          [this.fpState.x, this.fpState.y, this.fpState.z],
          [_lookDir.x, _lookDir.y, _lookDir.z],
          this.scratchClosedPortals,
          DOOR_PROXIMITY_REACH,
        );
        if (near) {
          nextPortal = portals.find((p) => p.id === near.id) ?? null;
        }
      }
      if (nextPortal) {
        this.prewarmPortalAdjacent(nextPortal);
        nextTarget = {
          kind: 'door',
          id: nextPortal.id,
          label: doorLabel(nextPortal.isOpen, nextPortal.label, this.gameLang),
          targetZone: nextPortal.targetZone,
          doorOpen: nextPortal.isOpen,
        };
      }
    }

    // 3) Interactive dual-model archive cabinets (center-screen raycast <= INTERACTION_REACH.cabinet)
    if (!nextTarget && this.currentZone.interactiveCabinets && this.currentZone.interactiveCabinets.length > 0) {
      const cabTargets = this.getArchiveCabinetRaycastTargets(
        this.currentZone.interactiveCabinets,
        this.scratchCabinetTargets,
      );
      const hits = cabTargets.length > 0 ? this.raycaster.intersectObjects(cabTargets, true) : [];
      if (hits.length > 0 && isWithinReach('cabinet', hits[0].distance)) {
        const cab = this.findArchiveCabinetOwner(hits[0].object);
        if (cab) {
          nextCabinet = cab;
          nextTarget = {
            kind: 'cabinet',
            id: cab.id,
            label: cabinetLabel(cab.isOpen, cab.label, this.gameLang),
            cabinetOpen: cab.isOpen,
          };
        }
      }
    }

    // 4) Interactive cassette recorders (center-screen raycast <= INTERACTION_REACH.cassette)
    if (!nextTarget && this.currentZone.cassettePlayers && this.currentZone.cassettePlayers.length > 0) {
      this.scratchCassetteTargets.length = 0;
      for (const c of this.currentZone.cassettePlayers) this.scratchCassetteTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCassetteTargets, true);
      if (hits.length > 0 && isWithinReach('cassette', hits[0].distance)) {
        const cassette = this.findCassetteOwner(hits[0].object);
        if (cassette) {
          nextCassette = cassette;
          nextTarget = {
            kind: 'cassette',
            id: cassette.id,
            label: cassetteLabel(cassette.isPlaying, cassette.label, this.gameLang),
            cassettePlaying: cassette.isPlaying,
          };
        }
      }
    }

    // 5) Inspectable pocket props (center-screen raycast <= INTERACTION_REACH.prop, lowest priority)
    if (!nextTarget && this.currentZone.inspectableProps && this.currentZone.inspectableProps.length > 0) {
      this.scratchPropTargets.length = 0;
      for (const p of this.currentZone.inspectableProps) this.scratchPropTargets.push(p.group);
      const hits = this.raycaster.intersectObjects(this.scratchPropTargets, true);
      if (hits.length > 0 && isWithinReach('prop', hits[0].distance)) {
        const prop = this.findInspectPropOwner(hits[0].object);
        if (prop) {
          nextProp = prop;
          nextTarget = {
            kind: 'prop',
            id: prop.id,
            label: inspectLabel(prop.label, this.gameLang),
          };
        }
      }
    }

    // 6) Zone aberrations (center-screen raycast <= INTERACTION_REACH.creature, below props; no gold highlight / pulse)
    if (!nextTarget && this.currentZone.creatureTargets && this.currentZone.creatureTargets.length > 0) {
      const creatures = this.currentZone.creatureTargets;
      this.scratchCreatureTargets.length = 0;
      for (const c of creatures) this.scratchCreatureTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCreatureTargets, true);
      const creature = resolveRayHitTarget(hits, creatures, (c) => c.group, INTERACTION_REACH.creature);
      if (creature) {
        nextCreature = creature;
        nextTarget = {
          kind: 'creature',
          id: creature.id,
          label: inspectLabel(creature.label, this.gameLang),
        };
      }
    }

    this.activeCrosshairNode = nextNode;
    this.activeCrosshairPortal = nextPortal;
    this.activeCrosshairCabinet = nextCabinet;
    this.activeCrosshairCassette = nextCassette;
    this.activeCrosshairProp = nextProp;
    this.activeCrosshairCreature = nextCreature;

    const prev = this.activeCrosshairTarget;
    const changed =
      (prev === null) !== (nextTarget === null) ||
      (prev !== null &&
        nextTarget !== null &&
        (prev.id !== nextTarget.id ||
          prev.label !== nextTarget.label ||
          prev.doorOpen !== nextTarget.doorOpen ||
          prev.cabinetOpen !== nextTarget.cabinetOpen ||
          prev.cassettePlaying !== nextTarget.cassettePlaying));

    if (changed) {
      this.activeCrosshairTarget = nextTarget;
      this.callbacks.onCrosshairTargetChange?.(nextTarget);
    }
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.playMode) {
      if (this.pointerLocked) {
        this.applyLookDelta(e.movementX, e.movementY, 'mouse');
      } else if (this.activeLookPointerId === e.pointerId) {
        const dx = e.clientX - this.fpLastPointer.x;
        const dy = e.clientY - this.fpLastPointer.y;
        this.fpLastPointer.x = e.clientX;
        this.fpLastPointer.y = e.clientY;
        const scale = e.pointerType === 'touch' ? 2.05 : 1.35;
        this.applyLookDelta(dx * scale, dy * scale, e.pointerType === 'touch' ? 'touch' : 'mouse');
      }
      return;
    }

    if (!this.currentZone) return;
    const hasPickables = this.currentZone.pickables.length > 0;
    const hasPuzzleNodes = (this.currentZone.puzzleNodes?.length ?? 0) > 0;
    const hasDoorPortals = (this.currentZone.doorPortals?.length ?? 0) > 0;
    const hasCabinets = (this.currentZone.interactiveCabinets?.length ?? 0) > 0;
    const hasCassettes = (this.currentZone.cassettePlayers?.length ?? 0) > 0;
    const hasProps = (this.currentZone.inspectableProps?.length ?? 0) > 0;
    const hasCreatures = (this.currentZone.creatureTargets?.length ?? 0) > 0;
    if (!hasPickables && !hasPuzzleNodes && !hasDoorPortals && !hasCabinets && !hasCassettes && !hasProps && !hasCreatures) return;

    const now = performance.now();
    if (now - this.lastRaycastMs < 48) return;
    this.lastRaycastMs = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const safeW = rect.width > 0 ? rect.width : 1;
    const safeH = rect.height > 0 ? rect.height : 1;
    _pointer.x = ((e.clientX - rect.left) / safeW) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / safeH) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);

    // 1) Blueprint zone pickables (Z00)
    if (hasPickables) {
      this.scratchPickableMeshes.length = 0;
      for (const p of this.currentZone.pickables) this.scratchPickableMeshes.push(p.mesh);
      const hits = this.raycaster.intersectObjects(this.scratchPickableMeshes, false);
      const hit = hits.length > 0 ? this.currentZone.pickables.find((p) => p.mesh === hits[0].object) || null : null;

      if (hit !== this.hoveredPick) {
        if (this.hoveredPick && this.hoveredPick.mesh instanceof THREE.Mesh) {
          (this.hoveredPick.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
        }
        this.hoveredPick = hit;
        if (hit && hit.mesh instanceof THREE.Mesh) {
          (hit.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x3a6b5f);
          this.renderer.domElement.style.cursor = 'pointer';
          this.callbacks.onHoverBlueprintLabel(hit.label);
        } else {
          this.renderer.domElement.style.cursor = 'grab';
          this.callbacks.onHoverBlueprintLabel(null);
        }
      }
      return;
    }

    // 2) Interactive puzzle & collectible nodes (Z01–Z29)
    let hitNode: PuzzleNode | null = null;
    if (hasPuzzleNodes && this.currentZone.puzzleNodes) {
      this.scratchNodeMeshes.length = 0;
      for (const n of this.currentZone.puzzleNodes) this.scratchNodeMeshes.push(n.mesh);
      const hits = this.raycaster.intersectObjects(this.scratchNodeMeshes, true);
      hitNode = hits.length > 0 ? this.findPuzzleNodeOwner(hits[0].object) : null;
    }

    // 3) Openable doorway portals in Studio mode
    let hitDoor: DoorPortalTarget | null = null;
    if (!hitNode && hasDoorPortals && this.currentZone.doorPortals) {
      const targets = this.getDoorPortalRaycastTargets(this.currentZone.doorPortals, this.scratchPortalTargets);
      const hits = targets.length > 0 ? this.raycaster.intersectObjects(targets, true) : [];
      hitDoor = hits.length > 0 ? this.findDoorPortalOwner(hits[0].object) : null;
    }

    // 4) Interactive dual-model archive cabinets in Studio mode
    let hitCabinet: ArchiveCabinetTarget | null = null;
    if (!hitNode && !hitDoor && hasCabinets && this.currentZone.interactiveCabinets) {
      const targets = this.getArchiveCabinetRaycastTargets(
        this.currentZone.interactiveCabinets,
        this.scratchCabinetTargets,
      );
      const hits = targets.length > 0 ? this.raycaster.intersectObjects(targets, true) : [];
      hitCabinet = hits.length > 0 ? this.findArchiveCabinetOwner(hits[0].object) : null;
    }

    // 5) Interactive cassette recorders in Studio mode
    let hitCassette: CassetteTapeTarget | null = null;
    if (!hitNode && !hitDoor && !hitCabinet && hasCassettes && this.currentZone.cassettePlayers) {
      this.scratchCassetteTargets.length = 0;
      for (const c of this.currentZone.cassettePlayers) this.scratchCassetteTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCassetteTargets, true);
      hitCassette = hits.length > 0 ? this.findCassetteOwner(hits[0].object) : null;
    }

    // 6) Inspectable pocket props in Studio mode (lowest priority)
    let hitProp: InspectablePropTarget | null = null;
    if (!hitNode && !hitDoor && !hitCabinet && !hitCassette && hasProps && this.currentZone.inspectableProps) {
      this.scratchPropTargets.length = 0;
      for (const p of this.currentZone.inspectableProps) this.scratchPropTargets.push(p.group);
      const hits = this.raycaster.intersectObjects(this.scratchPropTargets, true);
      hitProp = hits.length > 0 ? this.findInspectPropOwner(hits[0].object) : null;
    }

    // 7) Zone aberrations in Studio mode (below props; creatures skip the gold highlight clone)
    let hitCreature: InspectablePropTarget | null = null;
    if (
      !hitNode &&
      !hitDoor &&
      !hitCabinet &&
      !hitCassette &&
      !hitProp &&
      hasCreatures &&
      this.currentZone.creatureTargets
    ) {
      const creatures = this.currentZone.creatureTargets;
      this.scratchCreatureTargets.length = 0;
      for (const c of creatures) this.scratchCreatureTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCreatureTargets, true);
      hitCreature = resolveRayHitTarget(hits, creatures, (c) => c.group, INTERACTION_REACH.creature);
    }

    if (
      hitNode !== this.hoveredPuzzleNode ||
      hitDoor !== this.hoveredDoorPortal ||
      hitCabinet !== this.hoveredCabinet ||
      hitCassette !== this.hoveredCassette ||
      hitProp !== this.hoveredProp ||
      hitCreature !== this.hoveredCreature
    ) {
      // Restore highlight on the previously hovered prop before swapping targets.
      if (this.hoveredProp && this.hoveredProp !== hitProp) {
        this.applyPropHighlight(this.hoveredProp, false);
      }
      this.hoveredPuzzleNode = hitNode;
      this.hoveredDoorPortal = hitDoor;
      this.hoveredCabinet = hitCabinet;
      this.hoveredCassette = hitCassette;
      this.hoveredProp = hitProp;
      this.hoveredCreature = hitCreature;
      if (hitProp) {
        this.applyPropHighlight(hitProp, true);
      }
      if (hitNode) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(hitNode.label);
      } else if (hitDoor) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(doorLabel(hitDoor.isOpen, hitDoor.label, this.gameLang));
      } else if (hitCabinet) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(
          cabinetLabel(hitCabinet.isOpen, hitCabinet.label, this.gameLang),
        );
      } else if (hitCassette) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(cassetteLabel(hitCassette.isPlaying, hitCassette.label, this.gameLang));
      } else if (hitProp) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(inspectLabel(hitProp.label, this.gameLang));
      } else if (hitCreature) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverBlueprintLabel(inspectLabel(hitCreature.label, this.gameLang));
      } else {
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onHoverBlueprintLabel(null);
      }
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    if (this.playMode) {
      if (this.pointerLocked) {
        if (e.button === 0) {
          this.triggerCrosshairInteract();
        }
        return;
      }
      // Track dedicated look pointerId so simultaneous touch joystick + touch look never interfere
      if (this.activeLookPointerId === null) {
        this.activeLookPointerId = e.pointerId;
        this.fpLastPointer.x = e.clientX;
        this.fpLastPointer.y = e.clientY;
        try {
          this.renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      }
    }
  };

  private handlePointerCancel = (e: PointerEvent) => {
    if (this.activeLookPointerId === e.pointerId) {
      this.activeLookPointerId = null;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.playMode) {
      const wasLookPointer = this.activeLookPointerId === e.pointerId;
      if (wasLookPointer) {
        this.activeLookPointerId = null;
      }
      try {
        if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
          this.renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      if (this.pointerLocked || !wasLookPointer) return;

      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 8) {
        // Quick tap/click: interact if aiming at target, otherwise offer mouse lock on desktop
        if (!this.triggerCrosshairInteract() && e.pointerType === 'mouse') {
          this.requestCanvasPointerLock();
        }
      }
      return;
    }

    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist >= 6) return;

    if (this.hoveredPick) {
      const target = this.hoveredPick.targetZone;
      this.callbacks.onSelectZoneFromCanvas(target);
      return;
    }

    // Perform fresh raycast on click so touch taps (without prior hover) also register
    const rect = this.renderer.domElement.getBoundingClientRect();
    const safeW = rect.width > 0 ? rect.width : 1;
    const safeH = rect.height > 0 ? rect.height : 1;
    _pointer.x = ((e.clientX - rect.left) / safeW) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / safeH) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);

    if (this.currentZone?.puzzleNodes && this.currentZone.puzzleNodes.length > 0) {
      this.scratchNodeMeshes.length = 0;
      for (const n of this.currentZone.puzzleNodes) this.scratchNodeMeshes.push(n.mesh);
      const hits = this.raycaster.intersectObjects(this.scratchNodeMeshes, true);
      const clicked = hits.length > 0 ? this.findPuzzleNodeOwner(hits[0].object) : this.hoveredPuzzleNode;
      if (clicked) {
        this.callbacks.onInteractPuzzleNode?.(clicked);
        return;
      }
    }

    // Studio mode: clicking a 3D door swings it open and reveals the real connected adjacent room!
    if (this.currentZone?.doorPortals && this.currentZone.doorPortals.length > 0) {
      const targets = this.getDoorPortalRaycastTargets(this.currentZone.doorPortals, this.scratchPortalTargets);
      const hits = targets.length > 0 ? this.raycaster.intersectObjects(targets, true) : [];
      const clickedDoor = hits.length > 0 ? this.findDoorPortalOwner(hits[0].object) : this.hoveredDoorPortal;
      if (clickedDoor) {
        this.toggleDoorPortal(clickedDoor);
        return;
      }
    }

    // Studio mode: clicking an archive cabinet switches between closed & open dual models
    if (this.currentZone?.interactiveCabinets && this.currentZone.interactiveCabinets.length > 0) {
      const targets = this.getArchiveCabinetRaycastTargets(
        this.currentZone.interactiveCabinets,
        this.scratchCabinetTargets,
      );
      const hits = targets.length > 0 ? this.raycaster.intersectObjects(targets, true) : [];
      const clickedCabinet =
        hits.length > 0 ? this.findArchiveCabinetOwner(hits[0].object) : this.hoveredCabinet;
      if (clickedCabinet) {
        this.toggleArchiveCabinet(clickedCabinet);
        return;
      }
    }

    // Studio mode: clicking a cassette recorder toggles tape playback
    if (this.currentZone?.cassettePlayers && this.currentZone.cassettePlayers.length > 0) {
      this.scratchCassetteTargets.length = 0;
      for (const c of this.currentZone.cassettePlayers) this.scratchCassetteTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCassetteTargets, true);
      const clickedCassette =
        hits.length > 0 ? this.findCassetteOwner(hits[0].object) : this.hoveredCassette;
      if (clickedCassette) {
        this.toggleCassette(clickedCassette);
        return;
      }
    }

    // Studio mode: clicking a pocket prop raises its inspect card and plays the short pulse
    if (this.currentZone?.inspectableProps && this.currentZone.inspectableProps.length > 0) {
      this.scratchPropTargets.length = 0;
      for (const p of this.currentZone.inspectableProps) this.scratchPropTargets.push(p.group);
      const hits = this.raycaster.intersectObjects(this.scratchPropTargets, true);
      const clickedProp =
        hits.length > 0 ? this.findInspectPropOwner(hits[0].object) : this.hoveredProp;
      if (clickedProp) {
        this.inspectProp(clickedProp);
        return;
      }
    }

    // Studio mode: clicking a zone aberration raises its creature card (separate chain, no pulse).
    if (this.currentZone?.creatureTargets && this.currentZone.creatureTargets.length > 0) {
      const creatures = this.currentZone.creatureTargets;
      this.scratchCreatureTargets.length = 0;
      for (const c of creatures) this.scratchCreatureTargets.push(c.group);
      const hits = this.raycaster.intersectObjects(this.scratchCreatureTargets, true);
      const inRange = hits.length > 0 && isWithinReach('creature', hits[0].distance);
      const clickedCreature = inRange
        ? resolveRayHitTarget(hits, creatures, (c) => c.group, INTERACTION_REACH.creature)
        : this.hoveredCreature;
      if (clickedCreature) {
        this.inspectCreature(clickedCreature);
      }
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  /**
   * Builds the GPU post-processing composer chain (RenderPass → bloom → OutputPass)
   * for the given size and quality profile. Kept in one place so the constructor
   * and the context-restore recovery path share the same wiring.
   */
  private buildComposer(w: number, h: number, qp: QualityProfile): EffectComposer | null {
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      qp.bloomStrength,
      qp.bloomRadius,
      qp.bloomThreshold,
    );
    this.bloomPass.enabled = qp.enablePostProcessing;
    composer.addPass(this.bloomPass);
    composer.addPass(new OutputPass());
    return composer;
  }

  /**
   * Drops stale shadow render targets so they are re-created and re-rendered on
   * the next shadow pass after a WebGL context restore.
   */
  private refreshShadowMapsAfterRestore() {
    this.scene.traverse((obj) => {
      if (
        obj instanceof THREE.PointLight ||
        obj instanceof THREE.SpotLight ||
        obj instanceof THREE.DirectionalLight
      ) {
        if (obj.shadow.map) {
          obj.shadow.map.dispose();
          obj.shadow.map = null;
        }
      }
    });
  }

  /**
   * Conservative recovery after a `webglcontextrestored` event. GPU resources
   * held by the old composer, passes and shadow maps are invalid once the
   * context is lost, so we dispose them, rebuild the composer chain from the
   * current size/quality profile, reset renderer/composer sizes and force the
   * shadow maps to refresh. Any failure falls back to plain direct rendering so
   * the animation loop never crashes.
   */
  private recoverFromContextRestored() {
    if (this.disposed) return;
    try {
      // Release stale GPU targets and passes left over from the lost context.
      this.bloomPass?.dispose();
      this.composer?.dispose();
      this.composer = null;
      this.bloomPass = null;

      const qp = getQualityProfile(this.currentQuality);
      const plan = planContextRestore({
        isSoftwareGl: this.isSoftwareGl,
        enableShadows: qp.enableShadows,
        enablePostProcessing: qp.enablePostProcessing,
        devicePixelRatio: window.devicePixelRatio || 1,
        pixelRatioCap: qp.pixelRatioCap,
        containerWidth: this.container.clientWidth,
        containerHeight: this.container.clientHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
      const { dimensions: dims, degradation } = plan;
      const w = dims.width;
      const h = dims.height;

      this.renderer.setPixelRatio(degradation.pixelRatio);
      this.renderer.shadowMap.enabled = degradation.shadowsEnabled;
      this.controls.enableDamping = degradation.dampingEnabled;
      this.renderer.toneMappingExposure = resolveRestoreExposure(qp.exposure);

      this.camera.aspect = dims.aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);

      if (plan.attemptComposer) {
        this.composer = this.buildComposer(w, h, qp);
        if (this.composer) {
          this.composer.setPixelRatio(degradation.pixelRatio);
          this.composer.setSize(w, h);
        }
      }

      // The PMREM environment texture lives on GPU and is invalid once the
      // context is lost, so rebuild it after the composer chain is restored.
      // Keep the existing environmentIntensity setting untouched. Any failure
      // falls back to plain direct rendering; the exception must not escape
      // this recovery path and crash the animation loop.
      try {
        this.envTexture?.dispose();
        this.envTexture = createLabEnvironmentTexture(this.renderer);
        this.scene.environment = this.envTexture;
      } catch {
        // The old PMREM texture is already invalid after the context loss;
        // drop the disposed reference and detach the environment so a stale
        // GPU texture is not retained until the next successful restore.
        this.envTexture = null;
        this.scene.environment = null;
        const fallback = resolveComposerFailureFallback();
        this.composer?.dispose();
        (this.bloomPass as UnrealBloomPass | null)?.dispose();
        this.composer = fallback.composer;
        this.bloomPass = fallback.bloomPass;
      }

      this.refreshShadowMapsAfterRestore();
    } catch {
      // Recovery failed: keep the engine on direct renderer, composer cleared.
      const fallback = resolveComposerFailureFallback();
      this.composer?.dispose();
      (this.bloomPass as UnrealBloomPass | null)?.dispose();
      this.composer = fallback.composer;
      this.bloomPass = fallback.bloomPass;
    }
  }

  private handleContextRestored = () => {
    if (this.disposed) return;
    this.recoverFromContextRestored();
    this.startLoop();
  };

  private disposeBuiltZone(built: BuiltZoneResult) {
    const sharedMats = new Set(this.mats.materials);
    const sharedTextures = new Set(this.mats.textures);
    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        if (obj instanceof THREE.InstancedMesh) {
          // Free instanceMatrix / instanceColor / morphTexture buffers that a
          // plain geometry.dispose() does not release.
          releaseInstancedMeshBuffers(obj);
        }
        obj.geometry.dispose();
        if (obj instanceof THREE.InstancedMesh && obj.instanceColor) {
          // Drop the disposed color attribute reference so it cannot be reused.
          obj.instanceColor = null;
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !isSharedMaterial(m, sharedMats)) {
            const matRecord = m as unknown as Record<string, unknown>;
            for (const tex of collectDisposableTextures(matRecord, sharedTextures)) {
              (tex as unknown as THREE.Texture).dispose();
            }
            m.dispose();
          }
        });
      } else if (
        obj instanceof THREE.PointLight ||
        obj instanceof THREE.SpotLight ||
        obj instanceof THREE.DirectionalLight
      ) {
        // Shadow render targets are GPU-owned per light; release them when the
        // zone is unmounted so stale shadow maps do not linger until renderer.dispose().
        if (obj.shadow.map) {
          obj.shadow.map.dispose();
          obj.shadow.map = null;
        }
      }
    });
  }

  private disposeMountedAdjacent(portalId: string) {
    const adj = this.mountedAdjacents.get(portalId);
    if (adj) {
      this.scene.remove(adj.wrapper);
      this.disposeBuiltZone(adj.built);
      this.mountedAdjacents.delete(portalId);
    }
    const pending = this.pendingAdjacent.get(portalId);
    if (pending) {
      this.disposeBuiltZone(pending);
      this.pendingAdjacent.delete(portalId);
    }
  }

  private disposeAllAdjacents() {
    for (const key of Array.from(this.mountedAdjacents.keys())) {
      this.disposeMountedAdjacent(key);
    }
    for (const key of Array.from(this.pendingAdjacent.keys())) {
      this.disposeBuiltZone(this.pendingAdjacent.get(key)!);
    }
    this.pendingAdjacent.clear();
    this.warmingAdjacent.clear();
  }

  private disposeCurrentZone() {
    this.disposeAllAdjacents();
    stopAllCassettes();
    if (this.currentZone) {
      this.disposeBuiltZone(this.currentZone);
      this.scene.remove(this.currentZone.group);
    }
    this.currentZone = null;
    this.clearCrosshairTarget();
    this.hoveredPick = null;
    this.hoveredPuzzleNode = null;
    this.hoveredDoorPortal = null;
    this.hoveredCabinet = null;
    this.hoveredCassette = null;
    // Restore and dispose any prop highlight clones before the unmounted zone is dropped.
    for (const prop of Array.from(this.propHighlight.keys())) {
      this.applyPropHighlight(prop, false);
    }
    this.hoveredProp = null;
    this.hoveredCreature = null;
    this.propPulse.clear();
    // Drop cached references to the unmounted zone so disposed objects are not retained.
    this.floorSurfaceMeshes = [];
    this.cachedMinimapObstacles = [];
    this.currentSurface = getDefaultSurfaceForZone(this.currentZoneId);
    this.callbacks.onHoverBlueprintLabel(null);
  }

  private applyDoorPortalTransform(portal: DoorPortalTarget, progress: number) {
    if (portal.doorMotion === 'slide') {
      if (portal.doorPivot) {
        const fromX = portal.closedSlideX ?? portal.doorPivot.position.x;
        const toX = portal.openSlideX ?? fromX + portal.width * 0.85;
        portal.doorPivot.position.x = THREE.MathUtils.lerp(fromX, toX, progress);
      }
    } else if (portal.doorMotion === 'doubleHinge') {
      if (portal.doorPivot) {
        portal.doorPivot.userData.portalDriven = true;
        portal.doorPivot.rotation.y = THREE.MathUtils.lerp(portal.closedAngle, portal.openAngle, progress);
      }
      if (portal.secondaryDoorPivot) {
        portal.secondaryDoorPivot.userData.portalDriven = true;
        portal.secondaryDoorPivot.rotation.y = THREE.MathUtils.lerp(
          portal.secondaryClosedAngle ?? 0,
          portal.secondaryOpenAngle ?? 1.84,
          progress,
        );
      }
    } else if (portal.doorPivot) {
      portal.doorPivot.rotation.y = THREE.MathUtils.lerp(portal.closedAngle, portal.openAngle, progress);
    }
  }

  private setPortalVisualOpenImmediate(portal: DoorPortalTarget, open: boolean, hideLeaf = false) {
    portal.isOpen = open;
    portal.openProgress = open ? 1 : 0;
    this.applyDoorPortalTransform(portal, portal.openProgress);
    if (portal.doorPivot) {
      portal.doorPivot.visible = !hideLeaf;
    }
    if (portal.secondaryDoorPivot) {
      portal.secondaryDoorPivot.visible = !hideLeaf;
    }
    if (portal.doorSlitMesh) {
      portal.doorSlitMesh.visible = !open;
    }
    for (const occ of portal.occluderMeshes) {
      occ.visible = !open;
    }
  }

  /**
   * Build (but do not attach) the room behind a doorway ahead of the player
   * opening it. Deferred to a macrotask so the current frame keeps rendering;
   * the finished group is cached and reused by {@link mountAdjacentForPortal}.
   */
  private prewarmPortalAdjacent(portal: DoorPortalTarget): void {
    if (this.disposed) return;
    if (portal.targetZone === 'Z00' || portal.targetZone === this.currentZoneId) return;
    if (
      this.mountedAdjacents.has(portal.id) ||
      this.pendingAdjacent.has(portal.id) ||
      this.warmingAdjacent.has(portal.id)
    ) {
      return;
    }
    this.warmingAdjacent.add(portal.id);
    window.setTimeout(() => {
      this.warmingAdjacent.delete(portal.id);
      if (this.disposed) return;
      if (
        this.mountedAdjacents.has(portal.id) ||
        this.pendingAdjacent.has(portal.id)
      ) {
        return;
      }
      try {
        const adjBuilt = buildZoneScene(
          portal.targetZone,
          this.mats,
          this.currentScale,
          this.currentQuality,
          this.reducedMotion,
        );
        this.configureZoneShadows(adjBuilt.group, portal.targetZone, true);
        this.configureZoneParticles(adjBuilt.group);
        this.pendingAdjacent.set(portal.id, adjBuilt);
      } catch {
        // Leave the fallback synchronous build path intact if warm-up fails.
      }
    }, 0);
  }

  private mountAdjacentForPortal(portal: DoorPortalTarget): MountedAdjacentRoom | null {
    const existing = this.mountedAdjacents.get(portal.id);
    if (existing) return existing;
    if (portal.targetZone === 'Z00' || portal.targetZone === this.currentZoneId) return null;

    // Limit concurrently mounted adjacent rooms to 2 for mobile/SwiftShader memory hygiene
    if (this.mountedAdjacents.size >= 2) {
      const oldestKey = this.mountedAdjacents.keys().next().value;
      if (oldestKey && oldestKey !== portal.id) {
        const oldPortal = this.currentZone?.doorPortals?.find((p) => p.id === oldestKey);
        // Restore the door leaf / occluders / slit visually right away instead of waiting
        // for the openProgress damp to close, so the evicted doorway never shows an empty hole.
        if (oldPortal) this.setPortalVisualOpenImmediate(oldPortal, false, false);
        this.disposeMountedAdjacent(oldestKey);
      }
    }

    const pending = this.pendingAdjacent.get(portal.id);
    const adjBuilt = pending ??
      buildZoneScene(
        portal.targetZone,
        this.mats,
        this.currentScale,
        this.currentQuality,
        this.reducedMotion,
      );
    if (pending) this.pendingAdjacent.delete(portal.id);
    this.configureZoneShadows(adjBuilt.group, portal.targetZone, true);
    this.configureZoneParticles(adjBuilt.group);
    if (this.latestSaveState) {
      adjBuilt.onPuzzleStateSync?.(this.latestSaveState, this.loopLevel);
    }

    const returnPortalSpec = findMatchingReturnPortal(
      this.currentZoneId,
      portal.targetZone,
      this.currentScale,
      portal,
      adjBuilt.doorPortals,
    );
    const liveReturnPortal =
      adjBuilt.doorPortals?.find((p) => p.id === returnPortalSpec.id) ??
      adjBuilt.doorPortals?.find((p) => p.targetZone === this.currentZoneId) ??
      null;

    // Open the matching return doorway inside the adjacent room AND hide its duplicate door leaf
    // so only a single architectural door leaf exists in the shared doorway (zero obstruction!)
    if (liveReturnPortal) {
      this.setPortalVisualOpenImmediate(liveReturnPortal, true, true);
    }

    const tf = computeAdjacentRoomTransform(
      portal,
      liveReturnPortal ?? returnPortalSpec,
      DOOR_WALL_THICKNESS,
    );

    const wrapper = new THREE.Group();
    wrapper.position.set(tf.offset[0], tf.offset[1], tf.offset[2]);
    wrapper.rotation.y = tf.rotationY;
    wrapper.add(adjBuilt.group);
    this.scene.add(wrapper);

    const mounted: MountedAdjacentRoom = {
      portalId: portal.id,
      targetZone: portal.targetZone,
      built: adjBuilt,
      wrapper,
      offset: tf.offset,
      rotationY: tf.rotationY,
      returnPortalId: liveReturnPortal?.id ?? null,
    };
    this.mountedAdjacents.set(portal.id, mounted);
    return mounted;
  }

  public toggleDoorPortal(portal: DoorPortalTarget) {
    const nextOpen = !portal.isOpen;
    portal.isOpen = nextOpen;

    if (portal.doorPivot) {
      portal.doorPivot.visible = true;
    }
    if (portal.secondaryDoorPivot) {
      portal.secondaryDoorPivot.visible = true;
    }
    if (nextOpen) {
      for (const occ of portal.occluderMeshes) {
        occ.visible = false;
      }
      this.mountAdjacentForPortal(portal);
    }

    this.callbacks.onDoorToggled?.(portal.targetZone, portal.label, nextOpen);
    this.emitMinimapSnapshot();
    if (this.playMode) {
      this.scanCrosshairTarget();
    } else if (this.hoveredDoorPortal === portal) {
      this.callbacks.onHoverBlueprintLabel(
        nextOpen ? `關閉門：${portal.label}` : `開啟門：${portal.label}`,
      );
    }
  }

  /**
   * Locally refreshes only the minimap footprint rect for a single archive cabinet after
   * toggling its open/closed model. Floor surface caches are unaffected by drawer state, so
   * they stay intact instead of running a full zone traverse.
   */
  private refreshCabinetMinimapObstacle(cabinet: ArchiveCabinetTarget): void {
    const active = cabinet.isOpen ? cabinet.openCollider : cabinet.closedCollider;
    const rect: MinimapObstacleRect = {
      id: active.id,
      x: (active.minX + active.maxX) * 0.5,
      z: (active.minZ + active.maxZ) * 0.5,
      w: active.maxX - active.minX,
      d: active.maxZ - active.minZ,
    };
    const closedId = cabinet.closedCollider.id;
    const openId = cabinet.openCollider.id;
    const idx = this.cachedMinimapObstacles.findIndex((o) => o.id === closedId || o.id === openId);
    if (idx >= 0) {
      this.cachedMinimapObstacles[idx] = rect;
    } else if (this.cachedMinimapObstacles.length < 40) {
      this.cachedMinimapObstacles.push(rect);
    }
    this.emitMinimapSnapshot();
  }

  public toggleArchiveCabinet(cabinet: ArchiveCabinetTarget) {
    const nextOpen = toggleArchiveCabinetTarget(cabinet);

    // Re-resolve player collision immediately so expanding open drawers never trap or clip the camera
    if (this.playMode && this.currentZone) {
      const obstacles = getActiveZoneColliders(this.currentZone, this.scratchObstacles);
      collectOpenApertures(this.currentZone.doorPortals, this.mountedAdjacents, this.scratchApertures);
      const clamped = clampToWalkBounds(
        this.fpState.x,
        this.fpState.z,
        this.walkBounds,
        this.scratchApertures,
        obstacles,
      );
      this.fpState.x = clamped.x;
      this.fpState.z = clamped.z;
      this.applyFirstPersonCameraTransform();
      this.emitMinimapPose(true);
    }

    this.refreshCabinetMinimapObstacle(cabinet);
    this.callbacks.onCabinetToggled?.(cabinet.label, nextOpen);
    if (this.playMode) {
      this.scanCrosshairTarget();
    } else if (this.hoveredCabinet === cabinet) {
      this.callbacks.onHoverBlueprintLabel(
        nextOpen
          ? `關閉檔案櫃：${cabinet.label}`
          : `開啟檔案櫃（展開全部抽屜）：${cabinet.label}`,
      );
    }
  }

  /** Inspect a pocket prop: start a short visual pulse, keep the highlight, fire the inspect callback. */
  private inspectProp(prop: InspectablePropTarget): void {
    this.propPulse.set(prop.group, 1);
    this.applyPropHighlight(prop, true);
    this.callbacks.onInspectProp?.(prop);
  }

  /** Inspect a zone aberration: fire the creature callback only. No prop gold clone, no pulse. */
  private inspectCreature(creature: InspectablePropTarget): void {
    this.callbacks.onInspectCreature?.(creature);
  }

  public toggleCassette(cassette: CassetteTapeTarget) {
    const releaseOnEnded = () => {
      // Guard against stale closures firing after the owning zone was unmounted:
      // only mutate lamp / crosshair state when the cassette still belongs to the active zone.
      const stillActive = this.currentZone?.cassettePlayers?.includes(cassette) ?? false;
      if (!stillActive) return;
      cassette.isPlaying = false;
      syncCassetteLamp(cassette);
      this.callbacks.onCassetteToggled?.(cassette.label, false);
      this.callbacks.onCassetteEnded?.(cassette.label);
      if (this.playMode) this.scanCrosshairTarget();
    };
    const nextPlaying = toggleCassettePlayer(cassette, this.gameLang, releaseOnEnded);
    this.callbacks.onCassetteToggled?.(cassette.label, nextPlaying);
    if (this.playMode) {
      this.scanCrosshairTarget();
    } else if (this.hoveredCassette === cassette) {
      this.callbacks.onHoverBlueprintLabel(
        nextPlaying ? `停止卡帶：${cassette.label}` : `播放卡帶：${cassette.label}`,
      );
    }
  }

  /** Switches tape language; any playing cassette is stopped to avoid a mid-track swap. */
  public setGameLang(lang: GameLang): void {
    if (this.gameLang === lang) return;
    stopAllCassettes();
    this.gameLang = lang;
    if (this.currentZone?.cassettePlayers) {
      for (const cassette of this.currentZone.cassettePlayers) {
        cassette.isPlaying = false;
        syncCassetteLamp(cassette);
      }
    }
  }

  private promoteAdjacentZone(portalId: string) {
    const adj = this.mountedAdjacents.get(portalId);
    const oldZone = this.currentZone;
    if (!adj || !oldZone) return;

    const oldPortal = oldZone.doorPortals?.find((p) => p.id === portalId) ?? null;
    const oldZoneId = this.currentZoneId;

    // Front-swap hook before the promoted room replaces the current scene.
    this.callbacks.onZonePromoting?.(adj.targetZone, oldPortal?.label ?? ZONE_MAP[adj.targetZone].name);

    // 1) Transform player coordinates & yaw into the adjacent room's local space with zero visual jump
    this.fpState = transformPlayerAcrossPortal(this.fpState, adj.offset, adj.rotationY);

    // 2) Dispose any other adjacent rooms that were open elsewhere in the old room
    this.mountedAdjacents.delete(portalId);
    this.disposeAllAdjacents();

    // 3) Detach promoted room from its wrapper and mount directly at world origin (0, 0, 0)
    adj.wrapper.remove(adj.built.group);
    this.scene.remove(adj.wrapper);
    adj.built.group.position.set(0, 0, 0);
    adj.built.group.rotation.set(0, 0, 0);
    this.scene.add(adj.built.group);

    this.currentZone = adj.built;
    this.currentZoneId = adj.targetZone;
    this.walkBounds = computeRoomWalkBounds(ZONE_MAP[this.currentZoneId], this.currentScale);

    // Re-align eye height to the promoted zone's floor immediately so stair-level
    // crossings don't hang in mid-air or sink through the floor before next-frame easing.
    const promoteFloorY = sampleFloorElevation(this.fpState.x, this.fpState.z, this.walkBounds);
    const promoteEyeH = Math.min(
      this.walkBounds.ceilingY - 0.35,
      this.fpState.crouching ? CROUCH_EYE_HEIGHT : STANDING_EYE_HEIGHT,
    );
    this.fpState.y = promoteFloorY + promoteEyeH;

    // 4) Keep the previous room mounted right behind the open return doorway so looking back reveals it!
    const newReturnPortal =
      (adj.returnPortalId
        ? adj.built.doorPortals?.find((p) => p.id === adj.returnPortalId)
        : null) ??
      adj.built.doorPortals?.find((p) => p.targetZone === oldZoneId) ??
      null;

    if (newReturnPortal && oldPortal) {
      // Keep the single physical door leaf open inside the previous room (hidden on new room's duplicate side)
      this.setPortalVisualOpenImmediate(newReturnPortal, true, true);
      this.setPortalVisualOpenImmediate(oldPortal, true, false);
      const backTf = computeAdjacentRoomTransform(newReturnPortal, oldPortal, DOOR_WALL_THICKNESS);
      this.scene.remove(oldZone.group);
      const backWrapper = new THREE.Group();
      backWrapper.position.set(backTf.offset[0], backTf.offset[1], backTf.offset[2]);
      backWrapper.rotation.y = backTf.rotationY;
      backWrapper.add(oldZone.group);
      this.scene.add(backWrapper);
      this.mountedAdjacents.set(newReturnPortal.id, {
        portalId: newReturnPortal.id,
        targetZone: oldZoneId,
        built: oldZone,
        wrapper: backWrapper,
        offset: backTf.offset,
        rotationY: backTf.rotationY,
        returnPortalId: oldPortal.id,
      });
    } else {
      this.scene.remove(oldZone.group);
      this.disposeBuiltZone(oldZone);
    }

    // 5) Update room atmosphere & shadows for the newly active zone seamlessly in the same frame
    const qp = getQualityProfile(this.currentQuality);
    this.scene.background = new THREE.Color(adj.built.backgroundColor);
    this.ambientLight.color.setHex(adj.built.ambientColor);
    this.ambientLight.intensity = adj.built.ambientIntensity * 0.42;
    this.keyFillHemi.intensity = resolveHemiFill(0.08, qp);
    const baseEnv = resolveBaseEnvironmentIntensity(this.currentZoneId);
    this.scene.environmentIntensity = baseEnv * qp.envMapIntensityMultiplier;
    this.applyLoopAtmosphere();
    this.applyFirstPersonCameraTransform();
    this.clearCrosshairTarget();
    this.rebuildZoneSpatialCaches();
    this.emitMinimapPose(true);

    this.callbacks.onZonePromoted?.(this.currentZoneId, ZONE_MAP[this.currentZoneId].name);
  }

  /**
   * Small floor/wall details (loose pages, folders, flakes, droplets, cloth) are too small to
   * read a real-time shadow; excluding them from shadow-caster rendering trims the shadow-map
   * pass without losing contact shadows on hero furniture and architectural props.
   */
  private isSmallDetailMesh(mesh: THREE.Mesh): boolean {
    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const box = geo.boundingBox;
    if (!box) return false;
    const size = new THREE.Vector3();
    box.getSize(size);
    size.multiply(mesh.scale);
    if (size.y <= 0.06 && Math.max(size.x, size.z) <= 0.45) return true;
    return false;
  }

  /**
   * Engine-level particle visibility guard. Every builder / dressing site tags
   * its `THREE.Points` atmosphere meshes with `userData.isAtmosphereParticles`;
   * this traversal toggles visibility from the pure `resolveParticlesEnabled`
   * decision so a software-GL context or a profile that gates particles off
   * never leaves stray motes rendering. Static particle positions are kept;
   * reduced-motion only suppresses drift animation in the animate loop.
   */
  private configureZoneParticles(group: THREE.Group): void {
    const qp = getQualityProfile(this.currentQuality);
    const enabled = resolveParticlesEnabled({
      isSoftwareGl: this.isSoftwareGl,
      enableParticles: qp.enableParticles,
    });
    group.traverse((obj) => {
      if (obj instanceof THREE.Points && obj.userData.isAtmosphereParticles === true) {
        obj.visible = enabled;
      }
    });
  }

  private configureZoneShadows(group: THREE.Group, zoneId: ZoneId, isAdjacent = false) {
    const qp = getQualityProfile(this.currentQuality);
    const allowShadows = !this.isSoftwareGl && qp.enableShadows && !isAdjacent;
    let shadowCasters = 0;
    const maxShadowLights = qp.maxShadowLights;

    // 1) Enable real-time shadow casting & receiving on solid interior architectural props
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.userData.isRoomShell) {
          obj.castShadow = false;
          obj.receiveShadow = allowShadows;
          return;
        }
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const isInvisibleOrTransparent = !obj.visible || !mat || mat.visible === false || mat.transparent === true;
        const isFlatPlane = obj.geometry instanceof THREE.PlaneGeometry || obj.geometry instanceof THREE.CircleGeometry;
        const noShadowCast = obj.userData.noShadowCast === true;
        const castsShadow = !noShadowCast && !isFlatPlane && !this.isSmallDetailMesh(obj);
        if (!isInvisibleOrTransparent) {
          obj.receiveShadow = allowShadows;
          obj.castShadow = allowShadows && castsShadow;
        }
      }
    });

    // 2) Calibrate interior practical lights for moody survival-horror contrast & configure profile-driven PCF shadows
    group.traverse((obj) => {
      if (obj instanceof THREE.PointLight || obj instanceof THREE.SpotLight || obj instanceof THREE.DirectionalLight) {
        if (zoneId !== 'Z00' && (obj instanceof THREE.PointLight || obj instanceof THREE.SpotLight)) {
          if (!obj.userData.horrorCalibrated) {
            obj.intensity *= 0.54;
            obj.userData.horrorCalibrated = true;
          }
        }
        const shadow = resolveShadowSettings({
          isSoftwareGl: this.isSoftwareGl,
          enableShadows: qp.enableShadows,
          maxShadowLights,
          shadowCasters,
          shadowMapSize: qp.shadowMapSize,
          shadowRadius: qp.shadowRadius,
          shadowNormalBias: qp.shadowNormalBias,
          shadowBias: qp.shadowBias,
        });
        if (allowShadows && obj.castShadow && shadow.castShadow) {
          obj.shadow.mapSize.set(shadow.shadowMapSize, shadow.shadowMapSize);
          obj.shadow.bias = shadow.bias;
          obj.shadow.normalBias = shadow.normalBias;
          obj.shadow.radius = shadow.radius;
          if (obj instanceof THREE.PointLight || obj instanceof THREE.SpotLight) {
            obj.shadow.camera.near = 0.25;
            obj.shadow.camera.far = Math.max(12, Math.min(24, obj.distance || 18));
            obj.shadow.camera.updateProjectionMatrix();
          }
          if (obj.shadow.map) {
            obj.shadow.map.dispose();
            obj.shadow.map = null;
          }
          shadowCasters++;
        } else {
          obj.castShadow = false;
        }
      }
    });

    // 3) Add a restrained oblique architectural raking SpotLight in interior zones    // to carve real-time chiaroscuro contrast across concrete normal relief, cables, and wet puddles
    if (zoneId !== 'Z00' && !isAdjacent) {
      const box = new THREE.Box3().setFromObject(group);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      if (size.x > 0.5 && size.y > 0.5 && size.z > 0.5) {
        const rakeColor = resolveRakeSpotColor(zoneId);
        const diag = Math.hypot(size.x, size.z);
        const rakeIntensity = qp.detailTier === 3 ? 0.92 : qp.detailTier === 2 ? 0.72 : 0.54;

        const rakingSpot = new THREE.SpotLight(
          rakeColor,
          rakeIntensity,
          Math.max(10, Math.min(22, diag * 1.05)),
          Math.PI / 3.3,
          0.78,
          2.0,
        );
        rakingSpot.position.set(
          center.x - Math.min(size.x * 0.36, 4.5),
          box.max.y - Math.min(0.32, size.y * 0.14),
          center.z + Math.min(size.z * 0.34, 4.2),
        );
        rakingSpot.target.position.set(
          center.x + Math.min(size.x * 0.24, 3.2),
          box.min.y + 0.35,
          center.z - Math.min(size.z * 0.22, 2.8),
        );

        const rakeShadow = resolveShadowSettings({
          isSoftwareGl: this.isSoftwareGl,
          enableShadows: qp.enableShadows,
          maxShadowLights,
          shadowCasters,
          shadowMapSize: qp.shadowMapSize,
          shadowRadius: Math.min(qp.shadowRadius + 0.1, 4.0),
          shadowNormalBias: qp.shadowNormalBias,
          shadowBias: qp.shadowBias,
        });
        if (allowShadows && rakeShadow.castShadow) {
          rakingSpot.castShadow = true;
          rakingSpot.shadow.mapSize.set(rakeShadow.shadowMapSize, rakeShadow.shadowMapSize);
          rakingSpot.shadow.bias = rakeShadow.bias;
          rakingSpot.shadow.normalBias = rakeShadow.normalBias;
          rakingSpot.shadow.radius = rakeShadow.radius;
          rakingSpot.shadow.camera.near = 0.35;
          rakingSpot.shadow.camera.far = Math.max(12, Math.min(26, diag * 1.2));
          shadowCasters++;
        }

        rakingSpot.name = 'raking_fill_spot_01';
        rakingSpot.target.name = 'raking_fill_spot_target_01';
        const lightsContainer = group.children.find((c) => c.name === 'Lights');
        (lightsContainer ?? group).add(rakingSpot, rakingSpot.target);
      }
    }
  }

  public loadZone(
    zoneId: ZoneId,
    presetId: CameraPresetSpec['id'] = 'main',
    instant = false,
    scaleOverride?: ScalePreset,
    preserveCamera = false,
  ) {
    const prevZoneId = this.currentZoneId;
    const prevCamPos = preserveCamera ? this.camera.position.clone() : null;
    const prevTarget = preserveCamera ? this.controls.target.clone() : null;
    const prevFov = preserveCamera ? this.camera.fov : null;

    // The black-curtain transition hook is fired only by gameplay door
    // crossings (promoteAdjacentZone) and the App's own door-portal handler.
    // Generic loadZone calls (studio inspector, boot, quality/scale reload)
    // must not raise a curtain that this path would never fade out.

    this.disposeCurrentZone();
    this.currentZoneId = zoneId;
    if (scaleOverride) {
      this.currentScale = scaleOverride;
    }

    const qp = getQualityProfile(this.currentQuality);
    this.mats.applyQualityProfile(qp);

    const built = buildZoneScene(
      zoneId,
      this.mats,
      this.currentScale,
      this.currentQuality,
      this.reducedMotion,
    );
    this.configureZoneShadows(built.group, zoneId);
    this.configureZoneParticles(built.group);
    this.currentZone = built;
    this.scene.add(built.group);

    this.scene.background = new THREE.Color(built.backgroundColor);
    this.ambientLight.color.setHex(built.ambientColor);
    this.ambientLight.intensity = zoneId === 'Z00' ? built.ambientIntensity * 0.65 : built.ambientIntensity * 0.42;
    this.keyFillHemi.intensity = zoneId === 'Z00' ? 0.24 : resolveHemiFill(0.08, qp);
    this.applyLoopAtmosphere();

    if (this.latestSaveState) {
      built.onPuzzleStateSync?.(this.latestSaveState, this.loopLevel);
    }

    const baseEnv = resolveBaseEnvironmentIntensity(zoneId);
    this.scene.environmentIntensity = baseEnv * qp.envMapIntensityMultiplier;
    this.renderer.toneMappingExposure = qp.exposure;
    this.renderer.domElement.style.cursor = this.playMode ? 'crosshair' : 'grab';

    this.walkBounds = computeRoomWalkBounds(ZONE_MAP[zoneId], this.currentScale);
    this.clearCrosshairTarget();
    // Build floor / minimap spatial caches synchronously before the first tick so the
    // first-frame surface raycast doesn't fall back to the default concrete texture.
    this.rebuildZoneSpatialCaches();

    if (this.playMode && zoneId !== 'Z00') {
      const spec = ZONE_MAP[zoneId];
      const scaledCams = computeScaledCameras(spec, this.currentScale);
      const preset = scaledCams.find((c) => c.id === presetId) ?? scaledCams[0];
      const clamped = clampToWalkBounds(
        preset.position[0],
        preset.position[2],
        this.walkBounds,
        [],
        getActiveZoneColliders(this.currentZone),
      );
      const floorY = sampleFloorElevation(clamped.x, clamped.z, this.walkBounds);
      const eyeH = Math.min(this.walkBounds.ceilingY - 0.35, STANDING_EYE_HEIGHT);
      const { yaw, pitch } = computeYawPitchFromLook(
        [clamped.x, floorY + eyeH, clamped.z],
        preset.target,
      );
      this.fpState = {
        x: clamped.x,
        y: floorY + eyeH,
        z: clamped.z,
        yaw,
        pitch,
        crouching: this.crouching,
        bobPhase: 0,
        bobOffsetY: 0,
        bobOffsetX: 0,
        stepAccumulator: 0,
      };
      this.camera.fov = Math.max(66, Math.min(76, preset.fov));
      this.camera.updateProjectionMatrix();
      this.applyFirstPersonCameraTransform();
      this.transitionActive = false;
    } else if (preserveCamera && prevCamPos && prevTarget && prevFov !== null) {
      this.camera.position.copy(prevCamPos);
      this.controls.target.copy(prevTarget);
      this.camera.fov = prevFov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.transitionActive = false;
    } else {
      const spec = ZONE_MAP[zoneId];
      const scaledCams = computeScaledCameras(spec, this.currentScale);
      const preset = scaledCams.find((c) => c.id === presetId) ?? scaledCams[0];
      const snapInstant = instant || prevZoneId !== zoneId;
      this.setCameraPreset(preset, snapInstant);
    }

    this.footstepTracker = createFootstepTracker();
    this.currentSurface = getDefaultSurfaceForZone(zoneId);
    // Re-anchor the flashlight beam to the fresh camera pose instead of easing
    // over from the previous zone's position.
    this.flashlightSnap = true;
    this.emitMinimapPose(true);
  }

  public setQualityPreset(quality: QualityPreset) {
    if (this.currentQuality === quality && this.currentZone) return;
    this.currentQuality = quality;
    const qp = getQualityProfile(quality);

    const degradation = resolveRendererDegradation({
      isSoftwareGl: this.isSoftwareGl,
      devicePixelRatio: window.devicePixelRatio || 1,
      pixelRatioCap: qp.pixelRatioCap,
      enableShadows: qp.enableShadows,
      enablePostProcessing: qp.enablePostProcessing,
    });
    this.renderer.setPixelRatio(degradation.pixelRatio);
    this.renderer.shadowMap.enabled = degradation.shadowsEnabled;
    this.controls.enableDamping = degradation.dampingEnabled;
    this.renderer.toneMappingExposure = qp.exposure;

    if (this.composer && this.bloomPass) {
      this.bloomPass.enabled = qp.enablePostProcessing;
      this.bloomPass.strength = qp.bloomStrength;
      this.bloomPass.radius = qp.bloomRadius;
      this.bloomPass.threshold = qp.bloomThreshold;
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
    }

    this.mats.applyQualityProfile(qp);
    // Rebuild current zone in place while preserving user's exact camera framing
    this.loadZone(this.currentZoneId, 'main', true, this.currentScale, true);
  }

  public setScalePreset(scale: ScalePreset, presetId: CameraPresetSpec['id'] = 'main') {
    if (this.currentScale === scale && this.currentZone) return;
    this.currentScale = scale;
    this.loadZone(this.currentZoneId, presetId, false, scale);
  }

  public setCameraPreset(preset: CameraPresetSpec, instant = false) {
    this.freeWalk = false;
    this.targetCamPos.set(...preset.position);
    this.targetLookAt.set(...preset.target);
    this.targetFov = preset.fov;

    if (instant) {
      this.camera.position.copy(this.targetCamPos);
      this.controls.target.copy(this.targetLookAt);
      this.camera.fov = this.targetFov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.transitionActive = false;
    } else {
      this.transitionActive = true;
    }
  }

  public setFreeWalk(enabled: boolean) {
    this.freeWalk = enabled;
    if (enabled) {
      this.transitionActive = false;
      if (this.currentZoneId !== 'Z00') {
        this.camera.position.y = STANDING_EYE_HEIGHT;
        this.camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() < 0.001) _forward.set(0, 0, -1);
        _forward.normalize();
        this.controls.target.copy(this.camera.position).addScaledVector(_forward, 1.8);
        this.controls.update();
      }
    }
  }

  private applyFirstPersonCameraTransform() {
    this.camera.rotation.order = 'YXZ';
    const sinY = Math.sin(this.fpState.yaw);
    const cosY = Math.cos(this.fpState.yaw);
    this.camera.position.set(
      this.fpState.x + cosY * this.fpState.bobOffsetX,
      this.fpState.y + this.fpState.bobOffsetY,
      this.fpState.z - sinY * this.fpState.bobOffsetX,
    );
    this.camera.rotation.set(this.fpState.pitch, this.fpState.yaw, 0, 'YXZ');
  }

  private updateFlashlightTransform(elapsed: number, delta: number) {
    const visible = this.playMode && this.flashlightOn && this.currentZoneId !== 'Z00';
    this.flashlight.visible = visible;
    if (!visible) return;

    this.camera.getWorldDirection(_lookDir);
    _right.crossVectors(_lookDir, this.camera.up).normalize();

    // Slightly offset to right-hand hip/shoulder with subtle breathing sway
    const safeElapsed = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
    const safeDelta = Number.isFinite(delta) && delta > 0 ? delta : 0.016;
    const swayX = Math.sin(safeElapsed * 1.9) * 0.014;
    const swayY = Math.cos(safeElapsed * 1.3) * 0.01;
    _flashPos
      .copy(this.camera.position)
      .addScaledVector(_right, 0.17 + swayX)
      .addScaledVector(this.camera.up, -0.14 + swayY)
      .addScaledVector(_lookDir, 0.18);

    _flashTarget.copy(this.camera.position).addScaledVector(_lookDir, 7.5);

    if (this.flashlightSnap) {
      // First frame after activation: snap directly to the camera so the beam doesn't swing in from a stale pose.
      this.flashlight.position.copy(_flashPos);
      this.flashlightTarget.position.copy(_flashTarget);
      this.flashlightSnap = false;
    } else {
      const k = 1 - Math.exp(-18 * safeDelta);
      this.flashlight.position.lerp(_flashPos, k);
      this.flashlightTarget.position.lerp(_flashTarget, k);
    }
    this.flashlightTarget.updateMatrixWorld();
  }

  private resolvePrefersReducedMotion(): boolean {
    return resolveReducedMotionMatches(resolveReducedMotionMediaQuery(window));
  }

  /**
   * Reduced-motion `change` callback: re-reads the current `matches` flag and
   * recomputes the menu motion params through the same resolveMenuMotionParams
   * path used when entering the backdrop. No-ops once disposed.
   */
  private handleReducedMotionChange = () => {
    if (this.disposed) return;
    this.reducedMotion = resolveReducedMotionMatches(this.reducedMotionMediaQuery);
    this.menuMotion = resolveMenuMotionParams({
      reducedMotion: this.reducedMotion,
      quality: this.currentQuality,
    });
  };

  /** Register the reduced-motion `change` listener once; safe no-op without matchMedia. */
  private attachReducedMotionListener(): void {
    const mql = resolveReducedMotionMediaQuery(window);
    this.reducedMotionMediaQuery = mql;
    if (!mql) return;
    const onChange = this.handleReducedMotionChange;
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
    } else {
      const legacyAdd = (mql as { addListener?: unknown }).addListener;
      if (typeof legacyAdd === 'function') {
        (legacyAdd as (listener: typeof onChange) => void).call(mql, onChange);
      }
    }
  }

  /** Detach the reduced-motion `change` listener, pairing the constructor attach. */
  private detachReducedMotionListener(): void {
    const mql = this.reducedMotionMediaQuery;
    if (!mql) return;
    const onChange = this.handleReducedMotionChange;
    if (typeof mql.removeEventListener === 'function') {
      mql.removeEventListener('change', onChange);
    } else {
      const legacyRemove = (mql as { removeListener?: unknown }).removeListener;
      if (typeof legacyRemove === 'function') {
        (legacyRemove as (listener: typeof onChange) => void).call(mql, onChange);
      }
    }
    this.reducedMotionMediaQuery = null;
  }

  private applyMenuCamera(elapsed: number): void {
    const drift = computeCameraDrift(elapsed, this.menuMotion);
    this.camera.position.set(
      this.menuCamBase.x + drift.x,
      this.menuCamBase.y + drift.y,
      this.menuCamBase.z + drift.z,
    );
    const yaw = computeSwayAngle(elapsed, this.menuMotion, 0);
    const pitch = computeSwayAngle(elapsed, this.menuMotion, 1.7);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(pitch, this.menuBaseYaw + yaw, 0);
  }

  /**
   * Switch to the fixed-camera main-menu 3D atmosphere: unmounts the current
   * zone through the existing dispose path, assembles the lightweight horror
   * corridor backdrop, locks the camera to one eye-height viewpoint (only the
   * pure-function periodic drift / micro-sway), and disables orbit controls and
   * pointer/WASD input.
   */
  public enterMenuBackdrop(): void {
    if (this.menuMode) return;
    this.disposeCurrentZone();
    this.wakeActive = false;
    this.transitionActive = false;
    this.freeWalk = false;

    this.reducedMotion = this.resolvePrefersReducedMotion();
    const reducedMotion = this.reducedMotion;
    this.menuMotion = resolveMenuMotionParams({ reducedMotion, quality: this.currentQuality });

    this.menuBackdrop = createMenuBackdrop(this.mats, {
      reducedMotion,
      quality: this.currentQuality,
    });
    this.scene.add(this.menuBackdrop.group);

    // Locked backdrop atmosphere: ambient 0x1a1a22/0.35 over the dark baseline.
    this.scene.background = new THREE.Color(0x0b0c0e);
    this.scene.fog = null;
    this.ambientLight.color.setHex(0x1a1a22);
    this.ambientLight.intensity = 0.35;
    this.keyFillHemi.color.setHex(0x46576b);
    this.keyFillHemi.groundColor.setHex(0x161210);
    this.keyFillHemi.intensity = 0.08;
    this.scene.environmentIntensity = 0.14;

    // Fixed viewpoint near eye height, looking down the corridor.
    this.menuCamBase.set(0, 1.62, 2.2);
    this.menuCamTarget.set(0, 1.45, -6.0);
    _forward.subVectors(this.menuCamTarget, this.menuCamBase);
    this.menuBaseYaw = Math.atan2(_forward.x, _forward.z);

    this.camera.position.copy(this.menuCamBase);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(0, this.menuBaseYaw, 0);
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();

    this.controls.enabled = false;
    this.releasePointerLock();
    this.clearInputState();
    this.menuMode = true;
    this.renderer.domElement.style.cursor = 'default';
  }

  /**
   * Tear down the menu backdrop: dispose every backdrop geometry / material /
   * particle, restore the engine baseline ambient and background, then rebuild
   * the baseline Z01 room through the existing loadZone path so the subsequent
   * wake flow always holds a constructed zone (no empty/black frame, no double
   * backdrop). loadZone re-resets walkBounds, spatial caches, crosshair/hover
   * targets and the footstep tracker on this path.
   */
  public exitMenuBackdrop(): void {
    if (!this.menuMode) return;
    this.menuMode = false;

    if (this.menuBackdrop) {
      this.scene.remove(this.menuBackdrop.group);
      this.menuBackdrop.dispose();
      this.menuBackdrop = null;
    }

    // Restore constructor baseline lighting / background before rebuilding room.
    this.scene.background = new THREE.Color(0x0b0c0e);
    this.scene.fog = null;
    this.ambientLight.color.setHex(0x14161c);
    this.ambientLight.intensity = 0.16;
    this.keyFillHemi.color.setHex(0x46576b);
    this.keyFillHemi.groundColor.setHex(0x161210);
    this.keyFillHemi.intensity = 0.08;
    this.scene.environmentIntensity = 0.14;

    // Rebuild baseline Z01: beginWakeCutscene only reloads when currentZoneId
    // differs from 'Z01', so without this the wake pose would mount on an
    // empty scene. This call reuses disposeCurrentZone → buildZoneScene and
    // restores the boot-time room framing.
    this.loadZone('Z01', 'main', true);

    this.controls.enabled = true;
    this.clearInputState();
    this.renderer.domElement.style.cursor = this.playMode ? 'crosshair' : 'grab';
  }

  /**
   * Play the opening wake cutscene in Z01: lie on the bed staring at the
   * ceiling, sit up, turn right to face the side wall (opening line fires
   * there), turn left while the line plays, then stand and restore the normal
   * eye height. Player input stays disabled until completion.
   */
  public beginWakeCutscene(): void {
    if (this.wakeActive) return;
    if (this.currentZoneId !== 'Z01') {
      this.loadZone('Z01', 'main', true);
    }
    this.walkBounds = computeRoomWalkBounds(ZONE_MAP[this.currentZoneId], this.currentScale);

    const lieEye: [number, number, number] = [-1.38, 0.72, -1.03];
    const sitEye: [number, number, number] = [-1.28, 1.05, -0.62];
    const standEye: [number, number, number] = [-0.62, STANDING_EYE_HEIGHT, -0.35];
    const doorTarget: [number, number, number] = [0.85, 1.15, -2.25];

    // Sit facing into the room (east); a right turn brings the south window
    // wall into view; a left turn then sweeps back toward the door.
    const lie = { ...computeYawPitchFromLook(lieEye, [-1.38, 2.7, -1.03]), x: lieEye[0], y: lieEye[1], z: lieEye[2], roll: 0.05 };
    const sit = { ...computeYawPitchFromLook(sitEye, [1.8, 1.05, -0.62]), x: sitEye[0], y: sitEye[1], z: sitEye[2], roll: 0.02 };
    const wall = { ...computeYawPitchFromLook(sitEye, [-1.28, 1.0, 2.0]), x: sitEye[0], y: sitEye[1], z: sitEye[2], roll: -0.02 };
    const turn = { ...computeYawPitchFromLook(sitEye, doorTarget), x: sitEye[0], y: sitEye[1], z: sitEye[2], roll: 0 };
    const stand = { ...computeYawPitchFromLook(standEye, doorTarget), x: standEye[0], y: standEye[1], z: standEye[2], roll: 0 };

    this.wakePoses = { lie, sit, wall, turn, stand };
    this.wakeWallFired = false;

    this.controls.enabled = false;
    this.activeLookPointerId = null;
    this.wakeActive = true;
    this.wakeStartMs = performance.now();
    this.applyWakePose(this.wakePoses.lie);
    this.camera.getWorldDirection(_lookDir);
    this.controls.target.copy(this.camera.position).addScaledVector(_lookDir, 2.5);
    this.controls.update();
  }

  private applyWakePose(pose: WakeCutscenePose): void {
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(pose.x, pose.y, pose.z);
    this.camera.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ');
  }

  private updateWakeCutscene(nowMs: number): void {
    if (!this.wakePoses) return;
    const t = Math.min(1, Math.max(0, (nowMs - this.wakeStartMs) / 1000 / SceneEngine.WAKE_DURATION));
    const { lie, sit, wall, turn, stand } = this.wakePoses;

    let pose: WakeCutscenePose;
    let breathingAmp = 0.006;
    if (t < SceneEngine.WAKE_SIT_END) {
      // Resting on the back, slow breathing.
      pose = lie;
      breathingAmp = 0.008;
    } else if (t < SceneEngine.WAKE_WALL_END) {
      const k = smoothstep01((t - SceneEngine.WAKE_SIT_END) / (SceneEngine.WAKE_WALL_END - SceneEngine.WAKE_SIT_END));
      pose = lerpWakePose(lie, sit, k);
    } else if (t < SceneEngine.WAKE_TURN_END) {
      const k = smoothstep01((t - SceneEngine.WAKE_WALL_END) / (SceneEngine.WAKE_TURN_END - SceneEngine.WAKE_WALL_END));
      pose = lerpWakePose(sit, wall, k);
      if (!this.wakeWallFired) {
        this.wakeWallFired = true;
        this.callbacks.onWakeSeenWall?.();
      }
    } else {
      const k = smoothstep01((t - SceneEngine.WAKE_TURN_END) / (1 - SceneEngine.WAKE_TURN_END));
      // Left turn back toward the door while the line plays, then push off and rise.
      const turned = lerpWakePose(wall, turn, Math.min(1, k * 1.4));
      pose = lerpWakePose(turned, stand, k);
      // Small knee dip before extending to full height.
      pose.y -= Math.sin(Math.PI * k) * 0.05;
      breathingAmp = 0.006;
    }

    // Gentle breathing through every phase, fading as the player settles standing.
    pose.y += Math.sin(nowMs / 620) * breathingAmp;

    this.applyWakePose(pose);

    if (t >= 1) {
      this.wakeActive = false;
      this.controls.enabled = false;
      const floorY = sampleFloorElevation(stand.x, stand.z, this.walkBounds);
      const eyeH = Math.min(this.walkBounds.ceilingY - 0.35, STANDING_EYE_HEIGHT);
      this.fpState = {
        x: stand.x,
        y: floorY + eyeH,
        z: stand.z,
        yaw: stand.yaw,
        pitch: stand.pitch,
        crouching: this.crouching,
        bobPhase: 0,
        bobOffsetY: 0,
        bobOffsetX: 0,
        stepAccumulator: 0,
      };
      this.callbacks.onWakeCutsceneComplete?.();
      // Keep the orbit target aligned with the stand gaze so setPlayMode inherits the same facing.
      this.camera.getWorldDirection(_lookDir);
      this.controls.target.copy(this.camera.position).addScaledVector(_lookDir, 2.5);
      this.controls.update();
    }
  }

  public setPlayMode(enabled: boolean) {
    if (this.playMode === enabled) return;
    this.playMode = enabled;
    this.transitionActive = false;
    this.freeWalk = false;
    this.activeLookPointerId = null;
    this.clearInputState();

    if (enabled) {
      this.controls.enabled = false;
      this.walkBounds = computeRoomWalkBounds(ZONE_MAP[this.currentZoneId], this.currentScale);
      const clamped = clampToWalkBounds(
        this.camera.position.x,
        this.camera.position.z,
        this.walkBounds,
        [],
        getActiveZoneColliders(this.currentZone),
      );
      const floorY = sampleFloorElevation(clamped.x, clamped.z, this.walkBounds);
      const eyeH = Math.min(this.walkBounds.ceilingY - 0.35, STANDING_EYE_HEIGHT);
      const { yaw, pitch } = computeYawPitchFromLook(
        [clamped.x, floorY + eyeH, clamped.z],
        [this.controls.target.x, this.controls.target.y, this.controls.target.z],
      );
      this.fpState = {
        x: clamped.x,
        y: floorY + eyeH,
        z: clamped.z,
        yaw,
        pitch,
        crouching: this.crouching,
        bobPhase: 0,
        bobOffsetY: 0,
        bobOffsetX: 0,
        stepAccumulator: 0,
      };
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
      this.applyFirstPersonCameraTransform();
      this.flashlight.position.copy(this.camera.position);
      this.camera.getWorldDirection(_lookDir);
      this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_lookDir, 6);
      this.flashlightSnap = true;
      this.flashlight.visible = this.flashlightOn && this.currentZoneId !== 'Z00';
      this.renderer.domElement.style.cursor = 'crosshair';
      this.callbacks.onHoverBlueprintLabel(null);
      this.footstepTracker = createFootstepTracker();
      this.currentMoveSpeed = 0;
      this.currentSurface = this.detectSurfaceUnderPlayer(
        this.fpState.x,
        this.fpState.y,
        this.fpState.z,
      );
      this.emitMinimapSnapshot();
      this.emitMinimapPose(true);
      this.scanCrosshairTarget();
    } else {
      this.flashlight.visible = false;
      this.clearCrosshairTarget();
      this.footstepTracker = createFootstepTracker();
      this.currentMoveSpeed = 0;
      if (document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // Ignore exitPointerLock errors
        }
      }
      this.camera.getWorldDirection(_lookDir);
      this.controls.target.copy(this.camera.position).addScaledVector(_lookDir, 2.5);
      this.controls.enabled = true;
      this.controls.update();
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  public setFlashlight(on: boolean) {
    this.flashlightOn = on;
    this.flashlight.visible = this.playMode && on && this.currentZoneId !== 'Z00';
    if (this.flashlight.visible) this.flashlightSnap = true;
  }

  public setCrouching(on: boolean) {
    this.crouching = on;
  }

  public setVirtualMove(forward: number, right: number) {
    this.virtualMove.forward = Math.max(-1, Math.min(1, forward));
    this.virtualMove.right = Math.max(-1, Math.min(1, right));
  }

  public setVirtualSprint(sprinting: boolean) {
    this.virtualSprint = sprinting;
  }

  public applyLookDelta(dx: number, dy: number, kind: 'mouse' | 'touch' = 'mouse') {
    if (!this.playMode) return;
    const scale = kind === 'touch' ? this.lookSensitivityTouch : this.lookSensitivityMouse;
    const next = applyLookDelta(
      this.fpState.yaw,
      this.fpState.pitch,
      dx,
      dy,
      BASE_LOOK_SENSITIVITY * scale,
    );
    this.fpState.yaw = next.yaw;
    this.fpState.pitch = next.pitch;
  }

  /** Toggle head-bob sway; when disabled the camera offsets are held at zero. */
  public setHeadBob(enabled: boolean): void {
    this.headBobEnabled = Boolean(enabled);
    if (!this.headBobEnabled) {
      this.fpState.bobOffsetY = 0;
      this.fpState.bobOffsetX = 0;
    }
  }

  /** Separate mouse / touch look sensitivity, clamped to 0.2..2 (default 1). */
  public setLookSensitivity(scale: number, kind: 'mouse' | 'touch'): void {
    const clamped = Math.max(0.2, Math.min(2, Number.isFinite(scale) ? scale : 1));
    if (kind === 'touch') {
      this.lookSensitivityTouch = clamped;
    } else {
      this.lookSensitivityMouse = clamped;
    }
  }

  /** Master SFX volume multiplier, clamped to 0..1. Cassette playback is handled elsewhere. */
  public setSfxVolume(v: number): void {
    setSfxVolume(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1)));
  }

  public requestCanvasPointerLock() {
    if (!this.playMode) return;
    try {
      const req = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (req && typeof req.catch === 'function') {
        req.catch(() => {
          // Silently fall back to drag-look if iframe denies pointer lock
        });
      }
    } catch {
      // Silently fall back to drag-look
    }
  }

  public releasePointerLock() {
    if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  public triggerCrosshairInteract(): boolean {
    if (!this.playMode) return false;
    this.scanCrosshairTarget();

    if (this.activeCrosshairNode) {
      this.callbacks.onInteractPuzzleNode?.(this.activeCrosshairNode);
      return true;
    }
    if (this.activeCrosshairPortal) {
      const portal = this.activeCrosshairPortal;
      this.toggleDoorPortal(portal);
      return true;
    }
    if (this.activeCrosshairCabinet) {
      this.toggleArchiveCabinet(this.activeCrosshairCabinet);
      return true;
    }
    if (this.activeCrosshairCassette) {
      this.toggleCassette(this.activeCrosshairCassette);
      return true;
    }
    if (this.activeCrosshairProp) {
      this.inspectProp(this.activeCrosshairProp);
      return true;
    }
    if (this.activeCrosshairCreature) {
      this.inspectCreature(this.activeCrosshairCreature);
      return true;
    }
    return false;
  }

  public syncSaveState(saveState: LabSaveState) {
    this.latestSaveState = saveState;
    this.gameLang = saveState.gameLang === 'en' ? 'en' : 'cn';
    if (this.currentZone) {
      this.currentZone.onPuzzleStateSync?.(saveState, this.loopLevel);
      this.emitMinimapSnapshot();
    }
  }

  private getMaterialSurfaceTag(mat: THREE.Material | THREE.Material[]): string | null {
    const m = Array.isArray(mat) ? mat[0] : mat;
    const tag = m?.userData?.surfaceType;
    return typeof tag === 'string' ? tag : null;
  }

  /**
   * Collects floor/puddle meshes for fast downward footstep surface sensing and extracts
   * low-fidelity top-down architectural footprints for the Play Mode test minimap.
   */
  private rebuildZoneSpatialCaches() {
    this.floorSurfaceMeshes = [];
    this.cachedMinimapObstacles = [];

    if (!this.currentZone || this.currentZoneId === 'Z00') {
      this.emitMinimapSnapshot();
      return;
    }

    const group = this.currentZone.group;
    group.updateMatrixWorld(true);
    const metrics = getZoneScaledMetrics(ZONE_MAP[this.currentZoneId], this.currentScale);
    const halfW = metrics.width * 0.5;
    const halfD = metrics.depth * 0.5;

    const obstacles: MinimapObstacleRect[] = [];

    // Seed exact active collider footprints first (archive cabinets + hiding lockers) so minimap reflects open/closed state accurately
    for (const box of getActiveZoneColliders(this.currentZone)) {
      if (obstacles.length >= 40) break;
      obstacles.push({
        id: box.id,
        x: (box.minX + box.maxX) * 0.5,
        z: (box.minZ + box.maxZ) * 0.5,
        w: box.maxX - box.minX,
        d: box.maxZ - box.minZ,
      });
    }

    const isInsideTaggedColliderObj = (o: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = o;
      while (cur) {
        if (cur.userData.isArchiveCabinet === true || cur.userData.isSolidObstacle === true) {
          return true;
        }
        cur = cur.parent;
      }
      return false;
    };

    group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
      if (obj instanceof THREE.InstancedMesh) return;

      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat || mat.visible === false) return;

      const surfaceTag = this.getMaterialSurfaceTag(obj.material);
      const isShell = Boolean(obj.userData.isRoomShell);
      const isWall = typeof obj.userData.wallSide === 'string';

      // Collect walkable floor, stair, grating, and puddle surfaces
      if (surfaceTag && !isWall) {
        _obsBox.setFromObject(obj);
        if (!_obsBox.isEmpty() && _obsBox.min.y <= this.walkBounds.stairTotalRise + 0.65) {
          const heightSpan = _obsBox.max.y - _obsBox.min.y;
          if (heightSpan <= 0.65 || surfaceTag === 'water' || isShell) {
            this.floorSurfaceMeshes.push(obj);
          }
        }
      }

      // Extract low-fidelity top-down footprints of solid room furniture / pillars / equipment
      if (
        !isShell &&
        !isWall &&
        !obj.userData.isDoorAssembly &&
        !obj.userData.isDoorPivot &&
        !isInsideTaggedColliderObj(obj) &&
        surfaceTag !== 'water' &&
        obstacles.length < 40
      ) {
        _obsBox.setFromObject(obj);
        if (_obsBox.isEmpty()) return;
        _obsBox.getSize(_obsSize);
        _obsBox.getCenter(_obsCenter);
        // Keep floor-level solid landmarks (beds, desks, machines, pillars); skip tiny clutter or ceiling fixtures
        if (
          _obsBox.min.y < 1.05 &&
          _obsBox.max.y > 0.28 &&
          _obsSize.x >= 0.36 &&
          _obsSize.z >= 0.36 &&
          _obsSize.x < metrics.width * 0.72 &&
          _obsSize.z < metrics.depth * 0.72 &&
          Math.abs(_obsCenter.x) <= halfW &&
          Math.abs(_obsCenter.z) <= halfD
        ) {
          // Deduplicate overlapping sub-meshes belonging to the same piece of furniture
          const dup = obstacles.some(
            (o) =>
              Math.abs(o.x - _obsCenter.x) < 0.32 &&
              Math.abs(o.z - _obsCenter.z) < 0.32,
          );
          if (!dup) {
            obstacles.push({
              x: _obsCenter.x,
              z: _obsCenter.z,
              w: _obsSize.x,
              d: _obsSize.z,
            });
          }
        }
      }
    });

    this.cachedMinimapObstacles = obstacles;
    this.emitMinimapSnapshot();
  }

  private detectSurfaceUnderPlayer(x: number, y: number, z: number): FootstepSurface {
    const fallback = getDefaultSurfaceForZone(this.currentZoneId);
    if (this.floorSurfaceMeshes.length === 0) return fallback;

    _footOrigin.set(x, Math.max(y, 0.85), z);
    this.footstepRaycaster.set(_footOrigin, _downDir);
    this.footstepRaycaster.near = 0.05;
    this.footstepRaycaster.far = Math.max(2.6, y + 1.2);
    this.footstepRaycaster.layers.set(0);

    const hits = this.footstepRaycaster.intersectObjects(this.floorSurfaceMeshes, false);
    if (hits.length === 0) return fallback;

    // Puddles sit just millimeters above base floors: prioritize water if within 8cm of nearest hit
    const nearestDist = hits[0].distance;
    for (const h of hits) {
      if (h.distance - nearestDist > 0.08) break;
      if (h.object instanceof THREE.Mesh) {
        const tag = this.getMaterialSurfaceTag(h.object.material);
        if (tag === 'water') return 'water';
      }
    }

    for (const h of hits) {
      if (h.object instanceof THREE.Mesh) {
        const tag = this.getMaterialSurfaceTag(h.object.material);
        if (tag) return classifySurfaceType(tag, this.currentZoneId);
      }
    }

    return fallback;
  }

  public getMinimapSnapshot(): ZoneMinimapSnapshot | null {
    if (!this.currentZone || this.currentZoneId === 'Z00') return null;
    const spec = ZONE_MAP[this.currentZoneId];
    const metrics = getZoneScaledMetrics(spec, this.currentScale);
    const solvedSet = new Set(this.latestSaveState?.puzzlesSolved ?? []);
    const clueSet = new Set(this.latestSaveState?.filesCollected ?? []);

    const doors = (this.currentZone.doorPortals ?? []).map((p) => ({
      id: p.id,
      targetZone: p.targetZone,
      side: p.side,
      x: p.wallPosition[0],
      z: p.wallPosition[2],
      width: p.width,
      isOpen: p.isOpen,
    }));

    const puzzles = (this.currentZone.puzzleNodes ?? []).map((n) => {
      const world = new THREE.Vector3();
      n.mesh.getWorldPosition(world);
      const isSolved =
        (n.puzzleId ? solvedSet.has(n.puzzleId) : false) ||
        (n.clueRef ? clueSet.has(n.clueRef) : false);
      return {
        id: n.id,
        x: world.x,
        z: world.z,
        solved: isSolved,
      };
    });

    return {
      zoneId: this.currentZoneId,
      zoneName: spec.name,
      scalePreset: this.currentScale,
      roomWidth: metrics.width,
      roomDepth: metrics.depth,
      doors,
      obstacles: this.cachedMinimapObstacles,
      puzzles,
    };
  }

  public getMinimapPlayerPose(): MinimapPlayerPose {
    return {
      x: this.fpState.x,
      z: this.fpState.z,
      yaw: this.fpState.yaw,
      speed: this.currentMoveSpeed,
      surface: this.currentSurface,
    };
  }

  public subscribeMinimapPose(listener: (pose: MinimapPlayerPose) => void): () => void {
    this.minimapPoseListeners.add(listener);
    listener(this.getMinimapPlayerPose());
    return () => {
      this.minimapPoseListeners.delete(listener);
    };
  }

  private emitMinimapSnapshot() {
    this.callbacks.onMinimapDataChange?.(this.getMinimapSnapshot());
  }

  private emitMinimapPose(force = false) {
    if (this.minimapPoseListeners.size === 0) return;
    const now = performance.now();
    if (!force && now - this.lastMinimapEmitMs < 60) return;
    this.lastMinimapEmitMs = now;
    const pose = this.getMinimapPlayerPose();
    for (const listener of this.minimapPoseListeners) {
      listener(pose);
    }
  }

  public triggerPuzzleNodeFeedback(
    nodeId: string,
    outcome: 'step' | 'solved' | 'error' | 'already_solved' | 'clue_collected' | 'locked',
  ) {
    const node = this.currentZone?.puzzleNodes?.find((n) => n.id === nodeId);
    node?.onVisualTrigger?.(outcome);
  }

  public setLoopLevel(loop: number) {
    this.loopLevel = Math.max(1, Math.min(5, loop));
    this.applyLoopAtmosphere();
    if (this.currentZone && this.latestSaveState) {
      this.currentZone.onPuzzleStateSync?.(this.latestSaveState, this.loopLevel);
    }
  }

  private applyLoopAtmosphere() {
    if (!this.currentZone) return;
    if (this.currentZone.baseFogDensity <= 0) {
      this.scene.fog = null;
      return;
    }
    const qp = getQualityProfile(this.currentQuality);
    const { fogDensity, ambientIntensity: ambient } = resolveLoopAtmosphereScalars(
      this.currentZone.baseFogDensity,
      this.currentZone.ambientIntensity,
      this.loopLevel,
    );
    const scaledFog = resolveFogDensity(fogDensity, qp);
    const fogTint = new THREE.Color(this.currentZone.fogColor);
    const { tintHex, tintLerp } = resolveLoopFogTintDrift(this.loopLevel);
    if (tintHex !== null) {
      fogTint.lerp(new THREE.Color(tintHex), tintLerp);
    }
    this.scene.fog = new THREE.FogExp2(fogTint.getHex(), scaledFog);
    // Keep the background in the same drift family as the fog so the horizon
    // seam stays continuous; the background lerps at half the fog coefficient
    // so authored room darkness is not washed out by the loop tint.
    if (this.currentZone.backgroundColor !== undefined) {
      const bgTint = new THREE.Color(this.currentZone.backgroundColor);
      if (tintHex !== null) {
        bgTint.lerp(new THREE.Color(tintHex), tintLerp * 0.5);
      }
      this.scene.background = bgTint;
    }
    this.ambientLight.intensity = ambient;
  }

  private renderFrame() {
    const qp = getQualityProfile(this.currentQuality);
    const composer = this.composer;
    if (
      composer &&
      resolveRenderPath({
        isSoftwareGl: this.isSoftwareGl,
        hasComposer: true,
        enablePostProcessing: qp.enablePostProcessing,
      }) === 'composer'
    ) {
      try {
        composer.render();
        return;
      } catch {
        const fallback = resolveComposerFailureFallback();
        composer?.dispose();
        // Release the old bloom pass's internal render targets before dropping the
        // reference; composer.dispose() does not own pass GPU resources.
        this.bloomPass?.dispose();
        this.composer = fallback.composer;
        this.bloomPass = fallback.bloomPass;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  public captureSnapshot(): string {
    this.renderFrame();
    return this.renderer.domElement.toDataURL('image/png');
  }

  /**
   * Exports the active 3D room scene as an engine-ready binary GLB model file, preserving
   * separate named meshes and the RoomShell / Furniture / Props / Fixtures / Lights hierarchy.
   */
  /**
   * GLTFExporter cannot serialize raw `DataTexture` images (normal / roughness /
   * AO maps derived from pixel buffers); it treats them as non-drawable images
   * and fails the whole export. Before export we detach every DataTexture map
   * on shared materials and restore them afterwards, keeping the base colour
   * canvas maps intact.
   */
  private static stripDataTextureMaps(
    root: THREE.Object3D,
  ): Array<{ mat: THREE.Material; field: string; tex: THREE.Texture | null }> {
    const backups: Array<{ mat: THREE.Material; field: string; tex: THREE.Texture | null }> = [];
    const mapFields: readonly string[] = MATERIAL_MAP_FIELDS;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (!material) return;
      const mats = Array.isArray(material) ? material : [material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const field of mapFields) {
          const tex = (mat as unknown as Record<string, THREE.Texture | null>)[field];
          const dataTex = tex as THREE.DataTexture | null;
          if (dataTex && dataTex.isDataTexture) {
            backups.push({ mat, field, tex });
            (mat as unknown as Record<string, THREE.Texture | null>)[field] = null;
          }
        }
      }
    });
    return backups;
  }

  public async exportCurrentZoneGlb(): Promise<string> {
    if (!this.currentZone) {
      throw new Error('目前沒有可匯出的 3D 場景');
    }
    const exporter = new GLTFExporter();
    const root = this.currentZone.group;
    root.updateMatrixWorld(true);

    const stripped = SceneEngine.stripDataTextureMaps(root);
    const restoreMaps = () => {
      for (const { mat, field, tex } of stripped) {
        (mat as unknown as Record<string, THREE.Texture | null>)[field] = tex;
      }
    };

    try {
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        exporter.parse(
          root,
          (result) => {
            if (result instanceof ArrayBuffer) {
              resolve(result);
            } else {
              const json = JSON.stringify(result);
              const enc = new TextEncoder().encode(json);
              resolve(enc.buffer);
            }
          },
          (err) => {
            reject(err instanceof Error ? err : new Error(String(err)));
          },
          { binary: true, onlyVisible: true },
        );
      });

      const filename = `7201map_${this.currentZoneId}_${this.currentScale}.glb`;
      const blob = new Blob([buffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      return filename;
    } finally {
      restoreMaps();
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    // WebGL1 exposes no fence sync; fall back to a plain timeout instead of calling an undefined entry point.
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    this.startMs = performance.now();
    this.lastFrameMs = this.startMs;
    const tick = () => {
      if (this.disposed) return;
      const nowMs = performance.now();
      const delta = Math.min(Math.max(0.001, (nowMs - this.lastFrameMs) / 1000), 0.1);
      this.lastFrameMs = nowMs;
      const elapsed = (nowMs - this.startMs) / 1000;
      const safeElapsed = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;

      if (this.menuMode) {
        // Backdrop animation pauses while the tab is hidden; elapsed is not
        // advanced for the backdrop tick in that case.
        if (shouldAdvanceAnimation(document.hidden)) {
          this.menuBackdrop?.tick(elapsed, delta);
          this.applyMenuCamera(elapsed);
        }
        this.renderFrame();
        if (this.isSoftwareGl) {
          this.afterDraw(tick);
        } else {
          this.frameId = requestAnimationFrame(tick);
        }
        return;
      }

      if (this.wakeActive) {
        this.updateWakeCutscene(nowMs);
      } else if (this.playMode) {
        let fwd = this.virtualMove.forward;
        let right = this.virtualMove.right;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

        const sprint = this.virtualSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

        // Build navigable open-doorway apertures so the player can physically walk through open doors.
        // The reused scratch list is cleared and refilled here every frame (no per-frame array alloc).
        collectOpenApertures(this.currentZone?.doorPortals, this.mountedAdjacents, this.scratchApertures);

        const prevX = this.fpState.x;
        const prevZ = this.fpState.z;
        const activeColliders = getActiveZoneColliders(this.currentZone, this.scratchObstacles);
        const step = stepFirstPersonMotion(
          this.fpState,
          {
            forward: fwd,
            right,
            sprint,
            crouch: this.crouching,
            headBob: this.headBobEnabled,
            reducedMotion: this.reducedMotion,
          },
          this.walkBounds,
          delta,
          this.scratchApertures,
          activeColliders,
        );
        this.fpState = step.nextState;
        const distMoved = Math.hypot(this.fpState.x - prevX, this.fpState.z - prevZ);
        this.currentMoveSpeed = step.speed;

        // Check whether the player walked across an open doorway threshold into the connected room
        const crossed = detectPortalThresholdCrossing(
          this.fpState.x,
          this.fpState.z,
          this.scratchApertures,
        );
        if (crossed) {
          this.promoteAdjacentZone(crossed.id);
        } else {
          this.applyFirstPersonCameraTransform();
        }

        this.updateFlashlightTransform(elapsed, delta);

        // Velocity- and surface-driven randomized footstep sound system
        if (distMoved > 0.001 && step.speed >= 0.18) {
          this.currentSurface = this.detectSurfaceUnderPlayer(
            this.fpState.x,
            this.fpState.y,
            this.fpState.z,
          );
        }
        const footStep = stepFootstepTracker(this.footstepTracker, {
          speed: step.speed,
          distanceMoved: distMoved,
          dt: delta,
          crouching: this.crouching,
          sprinting: sprint,
          surface: this.currentSurface,
        });
        this.footstepTracker = footStep.nextState;
        if (footStep.triggered) {
          playSurfaceFootstep(footStep.triggered);
          this.callbacks.onFootstep?.(footStep.triggered);
        }

        this.emitMinimapPose();

        if (nowMs - this.lastTargetScanMs >= 75) {
          this.lastTargetScanMs = nowMs;
          this.scanCrosshairTarget();
        }
      } else {
        if (this.transitionActive) {
          const lambda = 5.5;
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, lambda, delta);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, lambda, delta);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, lambda, delta);

          this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetLookAt.x, lambda, delta);
          this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetLookAt.y, lambda, delta);
          this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetLookAt.z, lambda, delta);

          const nextFov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, lambda, delta);
          if (Math.abs(nextFov - this.camera.fov) > 0.01) {
            this.camera.fov = nextFov;
            this.camera.updateProjectionMatrix();
          }

          if (
            this.camera.position.distanceToSquared(this.targetCamPos) < 0.0004 &&
            this.controls.target.distanceToSquared(this.targetLookAt) < 0.0004
          ) {
            this.transitionActive = false;
          }
        }

        if (this.keys.size > 0) {
          const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? FREE_CAMERA_SPRINT_SPEED : FREE_CAMERA_WALK_SPEED) * delta;
          this.camera.getWorldDirection(_forward);
          if (this.currentZoneId !== 'Z00' && (this.freeWalk || this.currentZoneId !== 'Z03')) {
            _forward.y = 0;
          }
          if (_forward.lengthSq() > 0.0001) _forward.normalize();
          _right.crossVectors(_forward, this.camera.up).normalize();
          _move.set(0, 0, 0);

          if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) _move.add(_forward);
          if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) _move.sub(_forward);
          if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) _move.add(_right);
          if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) _move.sub(_right);

          if (_move.lengthSq() > 0.0001) {
            this.transitionActive = false;
            _move.normalize().multiplyScalar(speed);
            this.camera.position.add(_move);
            this.controls.target.add(_move);
            if (this.freeWalk && this.currentZoneId !== 'Z00') {
              this.camera.position.y = STANDING_EYE_HEIGHT;
            }
          }
        }

        this.controls.update();
      }

      if (this.mats.puddleWater.normalMap) {
        const puddleT = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
        this.mats.puddleWater.normalMap.offset.set(puddleT * 0.015, Math.sin(puddleT * 0.35) * 0.012);
      }

      // Smoothly animate hinged doors and keep mounted adjacent rooms alive in real time
      if (this.currentZone) {
        this.currentZone.animate(safeElapsed, delta, this.loopLevel);
        if (this.currentZone.cassettePlayers) {
          for (const cassette of this.currentZone.cassettePlayers) {
            spinCassetteReels(cassette, delta);
          }
        }
        if (this.currentZone.inspectableProps) {
          for (const prop of this.currentZone.inspectableProps) {
            const rawPulse = this.propPulse.get(prop.group) ?? 0;
            const pulse = Number.isFinite(rawPulse) && rawPulse > 0 ? rawPulse : 0;
            if (pulse <= 0) {
              this.propPulse.delete(prop.group);
              continue;
            }
            const next = pulse - delta / 1.2;
            if (next <= 0) {
              this.propPulse.delete(prop.group);
              tickInspectProp(prop.group, 0);
            } else {
              this.propPulse.set(prop.group, next);
              tickInspectProp(prop.group, next);
            }
          }
        }
        if (this.currentZone.doorPortals) {
          for (const p of this.currentZone.doorPortals) {
            // Warm-build the adjacent room once the player gets close, so the
            // click-to-open path does not block on a full zone reconstruction.
            const [px, , pz] = p.position;
            const dx = px - this.fpState.x;
            const dz = pz - this.fpState.z;
            if (!p.isOpen && dx * dx + dz * dz < 4.5 * 4.5) {
              this.prewarmPortalAdjacent(p);
            }
            const target = portalTarget(p.isOpen);
            if (needsDamp(p.openProgress, target)) {
              p.openProgress = dampProgress(p.openProgress, target, PORTAL_DAMPING, delta);
              if (snapToTarget(p.openProgress, target)) {
                p.openProgress = target;
              }
              this.applyDoorPortalTransform(p, p.openProgress);
              if (p.doorSlitMesh) {
                p.doorSlitMesh.visible = slitVisible(p.openProgress);
              }
              for (const occ of p.occluderMeshes) {
                occ.visible = occluderVisible(p.openProgress);
              }
            }
            if (shouldReleaseMounted(p.isOpen, p.openProgress, this.mountedAdjacents.has(p.id))) {
              this.disposeMountedAdjacent(p.id);
            }
          }
        }
      }

      for (const adj of this.mountedAdjacents.values()) {
        adj.built.animate(safeElapsed, delta, this.loopLevel);
      }

      this.adaptPerformance(delta);
      this.renderFrame();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      tick();
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    // Final teardown: detach cassette ended listeners and release the warm element cache.
    releaseAllCassettes();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.releasePointerLock();
    this.scene.remove(this.flashlight, this.flashlightTarget);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.detachReducedMotionListener();
    this.minimapPoseListeners.clear();
    this.controls.removeEventListener('start', this.handleControlStart);
    this.controls.dispose();
    this.exitMenuBackdrop();
    this.disposeCurrentZone();
    // composer.dispose() does not own pass GPU resources: release the bloom
    // pass's internal render targets explicitly before dropping the composer.
    this.bloomPass?.dispose();
    this.bloomPass = null;
    this.composer?.dispose();
    this.mats.dispose();
    this.envTexture?.dispose();
    this.envTexture = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
