import type { ScalePreset, ZoneId } from '../data/laboratoryData';

export type QualityPreset = 'standard' | 'high' | 'ultra';

export const QUALITY_ORDER: QualityPreset[] = ['standard', 'high', 'ultra'];

export type ZoneNarrativeProfile =
  | 'blueprint'
  | 'dorm'
  | 'corridor'
  | 'stair_shaft'
  | 'lobby'
  | 'archive'
  | 'surveillance'
  | 'lab'
  | 'cold'
  | 'core'
  | 'mirror'
  | 'model_pack';

export interface QualityProfile {
  id: QualityPreset;
  label: string;
  shortLabel: string;
  description: string;
  detailTier: 1 | 2 | 3;
  pixelRatioCap: number;
  shadowMapSize: 512 | 1024 | 2048;
  enableShadows: boolean;
  normalScaleMultiplier: number;
  envMapIntensityMultiplier: number;
  clearcoatMultiplier: number;
  clutterMultiplier: number;
  puddleMultiplier: number;
  enablePostProcessing: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  enableVolumetricShafts: boolean;
  maxExtraLights: number;
  exposure: number;
  /** Hemisphere sky/ground fill multiplier layered on top of the authored zone ambient. */
  hemiFillMultiplier: number;
  /** Exponential fog density multiplier applied to the authored zone fog density. */
  fogDensityMultiplier: number;
  /** Shadow casters budget (point/spot/directional lights that may cast real-time shadows). */
  maxShadowLights: number;
  /** Pure-parse shadow type identifier wired to the renderer's shadow map type. */
  shadowType: ShadowMapKind;
  /** PCF shadow radius; higher values soften the shadow edge (PCFSoft only). */
  shadowRadius: number;
  /** Shadow normal-bias along the surface normal (metres) to reduce acne. */
  shadowNormalBias: number;
  /** Shadow depth bias along the light ray (metres) to reduce acne. */
  shadowBias: number;
  /** Whether floating dust / mist / steam particles are constructed at all. */
  enableParticles: boolean;
  /** Particle count multiplier layered on the authored base mote / mist count. */
  particleDensityMultiplier: number;
}

/**
 * Renderer shadow-map kind kept plain so the engine can map it onto the
 * corresponding three.js `shadowMap.type` without leaking a GL dependency into
 * the pure resolver. `basic` = no filtering, `pcf` = PCF, `pcfSoft` = PCFSoft.
 */
export type ShadowMapKind = 'basic' | 'pcf' | 'pcfSoft';

export const QUALITY_PROFILES: Record<QualityPreset, QualityProfile> = {
  standard: {
    id: 'standard',
    label: '標準',
    shortLabel: '標準',
    description: '兼顧手機與筆電流暢度：基礎物理材質、核心機電與消防細節、輕量積水與陰影。',
    detailTier: 1,
    pixelRatioCap: 1.25,
    shadowMapSize: 512,
    enableShadows: true,
    normalScaleMultiplier: 0.72,
    envMapIntensityMultiplier: 0.9,
    clearcoatMultiplier: 0.78,
    clutterMultiplier: 1.0,
    puddleMultiplier: 0.65,
    enablePostProcessing: false,
    bloomStrength: 0,
    bloomRadius: 0.3,
    bloomThreshold: 0.95,
    enableVolumetricShafts: false,
    maxExtraLights: 1,
    exposure: 0.78,
    hemiFillMultiplier: 0.78,
    fogDensityMultiplier: 0.82,
    maxShadowLights: 1,
    shadowType: 'pcf',
    shadowRadius: 1.6,
    shadowNormalBias: 0.028,
    shadowBias: -0.0004,
    enableParticles: true,
    particleDensityMultiplier: 0.55,
  },
  high: {
    id: 'high',
    label: '高密',
    shortLabel: '高密',
    description: '桌面推薦：完整法線／粗糙度物理材質、翻倒桌椅與推車、機電機櫃、積水反光與柔和泛光。',
    detailTier: 2,
    pixelRatioCap: 1.75,
    shadowMapSize: 1024,
    enableShadows: true,
    normalScaleMultiplier: 1.05,
    envMapIntensityMultiplier: 1.0,
    clearcoatMultiplier: 1.0,
    clutterMultiplier: 1.75,
    puddleMultiplier: 1.0,
    enablePostProcessing: true,
    bloomStrength: 0.14,
    bloomRadius: 0.42,
    bloomThreshold: 0.94,
    enableVolumetricShafts: true,
    maxExtraLights: 2,
    exposure: 0.82,
    hemiFillMultiplier: 1.0,
    fogDensityMultiplier: 1.0,
    maxShadowLights: 2,
    shadowType: 'pcf',
    shadowRadius: 2.5,
    shadowNormalBias: 0.022,
    shadowBias: -0.0006,
    enableParticles: true,
    particleDensityMultiplier: 0.8,
  },
  ultra: {
    id: 'ultra',
    label: '極限',
    shortLabel: '極限',
    description: '最高寫實質感與敘事密度：2K 即時陰影、強化凹凸與清漆反光、高密散落檔案碎屑與體積光束。',
    detailTier: 3,
    pixelRatioCap: 2.0,
    shadowMapSize: 2048,
    enableShadows: true,
    normalScaleMultiplier: 1.38,
    envMapIntensityMultiplier: 1.15,
    clearcoatMultiplier: 1.18,
    clutterMultiplier: 2.55,
    puddleMultiplier: 1.5,
    enablePostProcessing: true,
    bloomStrength: 0.22,
    bloomRadius: 0.5,
    bloomThreshold: 0.9,
    enableVolumetricShafts: true,
    maxExtraLights: 3,
    exposure: 0.86,
    hemiFillMultiplier: 1.12,
    fogDensityMultiplier: 1.08,
    maxShadowLights: 3,
    shadowType: 'pcfSoft',
    shadowRadius: 3.2,
    shadowNormalBias: 0.02,
    shadowBias: -0.0007,
    enableParticles: true,
    particleDensityMultiplier: 1.0,
  },
};

export function getQualityProfile(preset: QualityPreset): QualityProfile {
  return QUALITY_PROFILES[preset] ?? QUALITY_PROFILES.standard;
}

export interface RestoreDimensions {
  width: number;
  height: number;
  aspect: number;
}

/**
 * Pure dimension resolution for the WebGL context-restore recovery path.
 * Container size falls back to viewport size, then to conservative 1280×720
 * defaults; both sides are clamped to at least 1 so the camera aspect stays
 * finite. Kept free of any GL context so it can be unit-tested headless.
 */
export function resolveRestoreDimensions(params: {
  containerWidth?: number;
  containerHeight?: number;
  viewportWidth?: number;
  viewportHeight?: number;
}): RestoreDimensions {
  const positive = (value: number | undefined): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
  const width = Math.max(1, positive(params.containerWidth) ?? positive(params.viewportWidth) ?? 1280);
  const height = Math.max(1, positive(params.containerHeight) ?? positive(params.viewportHeight) ?? 720);
  return { width, height, aspect: width / height };
}

/**
 * Renderer names reported by WebGL debug info that describe a software
 * rasterizer (SwiftShader / llvmpipe / Basic Render …). Matched case-insensitively.
 */
const SOFTWARE_GL_RENDERER_PATTERN = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

/**
 * Pure check: does the reported GL renderer name describe a software rasterizer?
 * Kept free of any GL context so it can be unit-tested headless.
 */
export function isSoftwareGlRendererName(gpuName: string): boolean {
  if (!gpuName) return false;
  return SOFTWARE_GL_RENDERER_PATTERN.test(gpuName);
}

/**
 * Resolved renderer switches after capability degradation.
 */
export interface RendererDegradationProfile {
  /** Clamped pixel ratio actually applied to the renderer. */
  pixelRatio: number;
  /** Real-time shadow maps enabled after degradation. */
  shadowsEnabled: boolean;
  /** Post-processing composer (bloom + output pass) enabled after degradation. */
  postProcessingEnabled: boolean;
  /** OrbitControls damping enabled after degradation. */
  dampingEnabled: boolean;
}

/**
 * Pure capability→profile resolver. A software GL context falls back to a
 * conservative fixed-ratio, shadow-free, post-free, non-damped profile so old
 * devices stay fluid; real GPU contexts keep the requested quality switches.
 * Non-finite / non-positive inputs are clamped to safe defaults.
 */
export function resolveRendererDegradation(params: {
  isSoftwareGl: boolean;
  devicePixelRatio: number;
  pixelRatioCap: number;
  enableShadows: boolean;
  enablePostProcessing: boolean;
}): RendererDegradationProfile {
  const dpr =
    Number.isFinite(params.devicePixelRatio) && params.devicePixelRatio > 0 ? params.devicePixelRatio : 1;
  const cap =
    Number.isFinite(params.pixelRatioCap) && params.pixelRatioCap > 0 ? params.pixelRatioCap : 1;
  if (params.isSoftwareGl) {
    return {
      pixelRatio: 1,
      shadowsEnabled: false,
      postProcessingEnabled: false,
      dampingEnabled: false,
    };
  }
  return {
    pixelRatio: Math.min(dpr, cap),
    shadowsEnabled: params.enableShadows,
    postProcessingEnabled: params.enablePostProcessing,
    dampingEnabled: true,
  };
}

/**
 * Pure eligibility check: should the engine attempt to construct the
 * post-processing composer for this context?
 *
 * Software GL contexts never build a composer (they render direct to the
 * framebuffer), and a quality profile that gates post-processing off does not
 * need one either. Kept free of any GL context so it can be unit-tested headless.
 */
export function shouldAttemptComposer(params: {
  isSoftwareGl: boolean;
  enablePostProcessing: boolean;
}): boolean {
  return !params.isSoftwareGl && params.enablePostProcessing;
}

/**
 * Which rendering path a frame (or a recovery step) should take:
 * - `composer`: GPU context, a composer instance exists, and the active profile
 *   still wants post-processing; bloom + output pass run through the composer.
 * - `direct`: any other state — software GL, no composer instance, or post
 *   disabled — the renderer draws the scene directly.
 *
 * Pure decision; no GL context or composer object is touched, so it can be
 * asserted headless.
 */
export type RenderPath = 'composer' | 'direct';

export function resolveRenderPath(params: {
  isSoftwareGl: boolean;
  hasComposer: boolean;
  enablePostProcessing: boolean;
}): RenderPath {
  return !params.isSoftwareGl && params.hasComposer && params.enablePostProcessing
    ? 'composer'
    : 'direct';
}

/**
 * Conservative exposure value used when the authored profile exposure is missing,
 * non-finite, or non-positive. Chosen to sit between the standard and ultra
 * authored values so a degraded path never blows out or blacks out the scene.
 */
export const SAFE_FALLBACK_EXPOSURE = 0.8;

/**
 * Pure exposure guard for the restore / degrade path. An authored finite
 * positive exposure is preserved untouched; anything else falls back to the
 * conservative safe value. The guard never alters a valid authored brightness.
 */
export function resolveRestoreExposure(exposure: number): number {
  return Number.isFinite(exposure) && exposure > 0 ? exposure : SAFE_FALLBACK_EXPOSURE;
}

/**
 * Full three-free decision snapshot for a `webglcontextrestored` recovery:
 * dimension guard, degradation switches, composer eligibility and the intended
 * post-restore render path. The engine wiring applies the plan to its renderer
 * and composer; headless tests assert the plan without touching any GL object.
 */
export interface RestoreRenderingPlan {
  dimensions: RestoreDimensions;
  degradation: RendererDegradationProfile;
  /** Whether a composer chain should be attempted after the context restore. */
  attemptComposer: boolean;
  /**
   * Intended render path after the restore. A composer build failure still
   * drops back to `direct` via `resolveComposerFailureFallback`.
   */
  renderPath: RenderPath;
}

/**
 * Bundles the dimension resolver, degradation resolver and composer eligibility
 * into one restore plan. Pure: no GL context, no composer, no DOM access.
 */
export function planContextRestore(params: {
  isSoftwareGl: boolean;
  enableShadows: boolean;
  enablePostProcessing: boolean;
  devicePixelRatio: number;
  pixelRatioCap: number;
  containerWidth?: number;
  containerHeight?: number;
  viewportWidth?: number;
  viewportHeight?: number;
}): RestoreRenderingPlan {
  const dimensions = resolveRestoreDimensions({
    containerWidth: params.containerWidth,
    containerHeight: params.containerHeight,
    viewportWidth: params.viewportWidth,
    viewportHeight: params.viewportHeight,
  });
  const degradation = resolveRendererDegradation({
    isSoftwareGl: params.isSoftwareGl,
    devicePixelRatio: params.devicePixelRatio,
    pixelRatioCap: params.pixelRatioCap,
    enableShadows: params.enableShadows,
    enablePostProcessing: params.enablePostProcessing,
  });
  const attemptComposer = shouldAttemptComposer({
    isSoftwareGl: params.isSoftwareGl,
    enablePostProcessing: params.enablePostProcessing,
  });
  return {
    dimensions,
    degradation,
    attemptComposer,
    renderPath: attemptComposer ? 'composer' : 'direct',
  };
}

/**
 * Fallback descriptor after a composer / bloom / environment rebuild throws:
 * the stale composer and bloom pass are dropped and the engine keeps rendering
 * direct so the animation loop never crashes. Pure helper so the recovery
 * contract (never escape the catch block, always land on direct rendering) can
 * be asserted headless.
 */
export interface ComposerFailureFallback {
  composer: null;
  bloomPass: null;
  renderPath: 'direct';
}

export function resolveComposerFailureFallback(): ComposerFailureFallback {
  return { composer: null, bloomPass: null, renderPath: 'direct' };
}

/**
 * Recommends an initial quality tier based on viewport and device traits so mobile stays fluid
 * while desktop immediately showcases high-density PBR realism.
 */
export function detectRecommendedQuality(params: {
  userAgent?: string;
  viewportWidth?: number;
  hardwareConcurrency?: number;
}): QualityPreset {
  const ua = params.userAgent ?? '';
  const width = Number.isFinite(params.viewportWidth) ? params.viewportWidth! : 1280;
  const cores = Number.isFinite(params.hardwareConcurrency) ? params.hardwareConcurrency! : 4;
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

  if (isMobileUa || width < 768 || cores <= 2) {
    return 'standard';
  }
  return 'high';
}

/** Practical bulkhead practical-fixture atmosphere tone. */
export type BulkheadTone = 'warm' | 'red' | 'cold';

/**
 * Pure profile → practical bulkhead tone resolver. Core chase zones lean a
 * bruised brick red; lab / cold-storage / surveillance rooms keep a cold
 * concrete bounce; every other inhabited or archival zone keeps a warm
 * tungsten cast. No renderer, material or DOM dependency, so it resolves
 * headless alongside the other quality decisions.
 */
export function resolveBulkheadTone(profile: ZoneNarrativeProfile): BulkheadTone {
  if (profile === 'core') return 'red';
  if (profile === 'lab' || profile === 'cold' || profile === 'surveillance') return 'cold';
  return 'warm';
}

/**
 * Narrative profile assumed when the zone id is unknown, non-string or out of
 * range. The plain inhabited-room archetype keeps the generic warm tungsten
 * cast and base clutter multipliers, so a guardrail input degrades to a safe
 * neutral room instead of a zero-clutter special space.
 */
export const DEFAULT_ZONE_NARRATIVE_PROFILE: ZoneNarrativeProfile = 'dorm';

export function getZoneNarrativeProfile(zoneId: ZoneId): ZoneNarrativeProfile {
  if (typeof zoneId !== 'string') return DEFAULT_ZONE_NARRATIVE_PROFILE;
  switch (zoneId) {
    case 'Z00':
      return 'blueprint';
    case 'Z01':
    case 'Z06':
    case 'Z28':
      return 'dorm';
    case 'Z02':
    case 'Z11':
    case 'Z14':
    case 'Z20':
      return 'corridor';
    case 'Z03':
    case 'Z04':
      return 'stair_shaft';
    case 'Z05':
      return 'lobby';
    case 'Z07':
    case 'Z08':
    case 'Z09':
    case 'Z23':
      return 'archive';
    case 'Z10':
    case 'Z12':
    case 'Z13':
    case 'Z24':
      return 'surveillance';
    case 'Z15':
    case 'Z16':
    case 'Z22':
    case 'Z25':
    case 'Z26':
      return 'lab';
    case 'Z17':
      return 'cold';
    case 'Z18':
    case 'Z19':
    case 'Z27':
      return 'core';
    case 'Z21':
    case 'Z29':
      return 'mirror';
    case 'Z30':
    case 'Z31':
    case 'Z32':
    case 'Z35':
    case 'Z38':
    case 'Z40':
    case 'Z43':
      return 'model_pack';
    default:
      return DEFAULT_ZONE_NARRATIVE_PROFILE;
  }
}

/**
 * Tier multipliers applied to authored instanced micro-clutter counts (papers / rubble / scuffs).
 * Tier 1 keeps a sparse readable scatter, tier 2 trims toward authored density, tier 3 restores the
 * base count. Monotonic by design so lower tiers never receive more clutter than higher tiers.
 */
const CLUTTER_TIER_MULTIPLIER: Record<1 | 2 | 3, number> = { 1: 0.55, 2: 0.8, 3: 1.0 };

/** Detail tier assumed when the requested preset / tier is missing or unrecognizable. */
const DEFAULT_CLUTTER_TIER: 1 | 2 | 3 = 2;

/**
 * Pure budget resolver for instanced micro-clutter counts.
 * Given an authored base count and a quality preset (or a detail tier directly), returns a
 * non-negative integer: tier 1 is the sparsest, tier 3 restores the base count. Non-finite /
 * negative base values and illegal tiers degrade to safe defaults; the result is never negative.
 * Kept free of any GL context so it can be unit-tested headless.
 */
export function scaleInstancedClutterCount(
  base: number,
  qualityOrTier: QualityPreset | 1 | 2 | 3,
): number {
  const safeBase = Number.isFinite(base) && base > 0 ? Math.floor(base) : 0;
  if (safeBase === 0) return 0;

  let tier: 1 | 2 | 3;
  if (typeof qualityOrTier === 'string' && qualityOrTier in QUALITY_PROFILES) {
    tier = QUALITY_PROFILES[qualityOrTier].detailTier;
  } else if (qualityOrTier === 1 || qualityOrTier === 2 || qualityOrTier === 3) {
    tier = qualityOrTier;
  } else {
    tier = DEFAULT_CLUTTER_TIER;
  }

  return Math.max(0, Math.round(safeBase * CLUTTER_TIER_MULTIPLIER[tier]));
}

/**
 * Pure three-way selector for authored per-tier fixture / wear counts. Given a detail tier
 * and the authored counts for tier 1 / 2 / 3, returns the count matching the tier; an
 * unrecognized or non-finite tier falls back to the default tier 2 count. Kept free of any
 * GL context so it can be unit-tested headless.
 */
export function selectDetailTierCount<T>(
  tier: QualityPreset | 1 | 2 | 3,
  t1: T,
  t2: T,
  t3: T,
): T {
  let resolvedTier: 1 | 2 | 3;
  if (typeof tier === 'string' && tier in QUALITY_PROFILES) {
    resolvedTier = QUALITY_PROFILES[tier].detailTier;
  } else if (tier === 1 || tier === 2 || tier === 3) {
    resolvedTier = tier;
  } else {
    resolvedTier = DEFAULT_CLUTTER_TIER;
  }
  return resolvedTier === 1 ? t1 : resolvedTier === 2 ? t2 : t3;
}

export interface ZoneDetailBudget {
  profile: ZoneNarrativeProfile;
  includeBaseboards: boolean;
  /** Narrative clutter */
  fileClusters: number;
  overturnedFurniture: number;
  pushCarts: number;
  extraPapers: number;
  extraRubble: number;
  extraScuffs: number;
  /** Architectural & MEP */
  valveManifolds: number;
  breakerBoxes: number;
  ventGrilles: number;
  /** Lab instruments & equipment */
  workstations: number;
  reagentRacks: number;
  glasswareSets: number;
  serverCabinets: number;
  /** Fire safety & focal lighting */
  fireStations: number;
  danglingCableBundles: number;
  puddles: number;
  practicalBulkheads: number;
  volumetricShafts: number;
}

const SCALE_AREA_FACTOR: Record<ScalePreset, number> = {
  F0: 1.0,
  A: 1.3,
  B: 1.65,
  C: 2.15,
};

const PUZZLE_ROOMS = new Set<ZoneId>(['Z22', 'Z23', 'Z24', 'Z25', 'Z26', 'Z27', 'Z28', 'Z29']);

export function getZoneDetailBudget(
  zoneId: ZoneId,
  scalePreset: ScalePreset,
  quality: QualityPreset,
): ZoneDetailBudget {
  const narrative = getZoneNarrativeProfile(zoneId);
  const qp = QUALITY_PROFILES[quality] ?? QUALITY_PROFILES.standard;
  const scaleMul = SCALE_AREA_FACTOR[scalePreset] ?? SCALE_AREA_FACTOR.F0;

  if (narrative === 'blueprint' || narrative === 'stair_shaft' || narrative === 'model_pack') {
    return {
      profile: narrative,
      includeBaseboards: false,
      fileClusters: 0,
      overturnedFurniture: 0,
      pushCarts: 0,
      extraPapers: 0,
      extraRubble: 0,
      extraScuffs: 0,
      valveManifolds: 0,
      breakerBoxes: 0,
      ventGrilles: 0,
      workstations: 0,
      reagentRacks: 0,
      glasswareSets: 0,
      serverCabinets: 0,
      fireStations: 0,
      danglingCableBundles: 0,
      puddles: 0,
      practicalBulkheads: 0,
      volumetricShafts: 0,
    };
  }

  const tier = qp.detailTier;
  const isCompactRoom =
    zoneId === 'Z01' ||
    zoneId === 'Z06' ||
    zoneId === 'Z08' ||
    zoneId === 'Z10' ||
    zoneId === 'Z12' ||
    zoneId === 'Z14' ||
    zoneId === 'Z16' ||
    zoneId === 'Z23' ||
    zoneId === 'Z24' ||
    zoneId === 'Z26' ||
    zoneId === 'Z28';
  const isPuzzleRoom = PUZZLE_ROOMS.has(zoneId);
  const roomCap = isCompactRoom && scalePreset === 'F0' ? 0.55 : isPuzzleRoom && scalePreset === 'F0' ? 0.65 : 1.0;

  const roundClamp = (val: number, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.round(val)));

  const isLabLike = narrative === 'lab' || narrative === 'cold' || narrative === 'core';
  const isTechLike = narrative === 'surveillance' || narrative === 'archive' || narrative === 'core';
  const isCorridorLike = narrative === 'corridor' || narrative === 'mirror' || narrative === 'lobby';
  const isCeremonial = zoneId === 'Z20' || zoneId === 'Z21' || zoneId === 'Z29';

  // Keep compact & puzzle rooms cleanly navigable without oversized overturned desks blocking core fixtures
  const maxOverturned =
    isCeremonial || zoneId === 'Z01' || zoneId === 'Z28'
      ? 0
      : isCompactRoom && scalePreset === 'F0'
        ? 1
        : isPuzzleRoom && scalePreset === 'F0'
          ? 1
          : 4;

  const maxPushCarts =
    isCeremonial || (zoneId === 'Z01' && scalePreset === 'F0') || zoneId === 'Z28'
      ? 0
      : isCompactRoom && scalePreset === 'F0'
        ? 1
        : 3;

  return {
    profile: narrative,
    includeBaseboards: narrative !== 'mirror',
    fileClusters: isCeremonial
      ? 0
      : roundClamp((narrative === 'archive' ? 2.4 : 1.3) * tier * 0.68 * scaleMul * roomCap, 1, 7),
    overturnedFurniture:
      maxOverturned === 0
        ? 0
        : roundClamp((isCorridorLike ? 1.0 : 1.1) * (tier - 0.55) * scaleMul * roomCap, tier >= 2 && !isCompactRoom ? 1 : 0, maxOverturned),
    pushCarts:
      maxPushCarts === 0
        ? 0
        : roundClamp((isLabLike || isCorridorLike ? 1.0 : 0.7) * (tier >= 2 ? 1 : 0.4) * scaleMul * roomCap, tier >= 2 && !isCompactRoom ? 1 : 0, maxPushCarts),
    extraPapers: isCeremonial
      ? roundClamp(6 * qp.clutterMultiplier, 4, 24)
      : roundClamp(24 * qp.clutterMultiplier * scaleMul * roomCap, 12, 160),
    extraRubble: isCeremonial
      ? roundClamp(4 * qp.clutterMultiplier, 2, 16)
      : roundClamp(22 * qp.clutterMultiplier * scaleMul * roomCap, 10, 140),
    extraScuffs: isCeremonial
      ? roundClamp(8 * qp.clutterMultiplier, 2, 10)
      : roundClamp(14 * qp.clutterMultiplier * scaleMul * roomCap, 8, 40),
    valveManifolds: isCeremonial
      ? 0
      : roundClamp((isLabLike || isCorridorLike ? 1.3 : 0.9) * tier * 0.62 * scaleMul * roomCap, 1, 5),
    breakerBoxes: isCeremonial
      ? 0
      : roundClamp(1.0 * (tier >= 2 ? 1.3 : 1.0) * scaleMul * roomCap, 1, 4),
    ventGrilles: isCeremonial
      ? 0
      : roundClamp(1.8 * (tier * 0.62) * scaleMul, 1, 7),
    workstations:
      isCeremonial || isPuzzleRoom
        ? 0
        : isLabLike
          ? roundClamp(1.0 * (tier >= 2 ? 1.2 : 0.9) * scaleMul * roomCap, zoneId === 'Z16' && scalePreset === 'F0' ? 0 : 1, 3)
          : narrative === 'archive' || narrative === 'surveillance'
            ? roundClamp(0.8 * (tier >= 2 ? 1.1 : 0) * scaleMul * roomCap, 0, 2)
            : 0,
    reagentRacks:
      isCeremonial || isPuzzleRoom
        ? 0
        : isLabLike
          ? roundClamp(1.2 * tier * 0.65 * scaleMul * roomCap, zoneId === 'Z16' && scalePreset === 'F0' ? 0 : 1, 4)
          : narrative === 'dorm' && tier === 3 && scalePreset !== 'F0'
            ? 1
            : 0,
    glasswareSets: isCeremonial
      ? 0
      : isLabLike
        ? roundClamp(2.0 * tier * 0.8 * scaleMul * roomCap, 1, 7)
        : narrative === 'dorm' || narrative === 'archive'
          ? roundClamp(0.8 * (tier >= 2 ? 1 : 0) * scaleMul, tier >= 2 ? 1 : 0, 3)
          : 0,
    serverCabinets:
      isCeremonial || isPuzzleRoom
        ? 0
        : isTechLike || isLabLike
          ? roundClamp(1.0 * (tier >= 2 ? 1.1 : 0.65) * scaleMul * roomCap, isTechLike ? 1 : 0, 4)
          : tier === 3 && !isCompactRoom
            ? 1
            : 0,
    fireStations: isCeremonial
      ? 0
      : roundClamp(1.0 * (tier >= 2 ? 1.2 : 1.0) * scaleMul * roomCap, 1, 4),
    danglingCableBundles: isCeremonial
      ? 0
      : roundClamp(1.4 * tier * 0.72 * scaleMul, 1, 7),
    puddles: isCeremonial
      ? roundClamp(1 * qp.puddleMultiplier, 1, 2)
      : roundClamp(2.0 * qp.puddleMultiplier * scaleMul * (isCompactRoom && scalePreset === 'F0' ? 0.7 : 1.0), 1, 7),
    practicalBulkheads: isCeremonial
      ? 0
      : roundClamp(1.3 * tier * 0.68 * scaleMul, 1, 5),
    volumetricShafts: isCeremonial
      ? 0
      : qp.enableVolumetricShafts
        ? roundClamp(1.2 * (tier - 1) * scaleMul, 1, 4)
        : 0,
  };
}

/**
 * Pure particle visibility decision shared by every dust / mist / steam
 * construction site. A software-GL context never builds Points; a quality
 * profile that gates particles off skips them too; reduced-motion still keeps
 * the static motes but the engine may skip drift animation. Kept free of any
 * GL context so it can be asserted headless.
 */
export function resolveParticlesEnabled(params: {
  isSoftwareGl: boolean;
  enableParticles: boolean;
}): boolean {
  return !params.isSoftwareGl && params.enableParticles === true;
}

/**
 * Pure particle count resolver. Given an authored base count, the quality
 * profile's density multiplier and a software-GL flag, returns a non-negative
 * integer. Software GL always lands on zero; non-finite / negative bases and
 * illegal multipliers degrade to safe defaults without throwing.
 */
export function resolveParticleCount(
  baseCount: number,
  params: {
    isSoftwareGl: boolean;
    particleDensityMultiplier: number;
  },
): number {
  if (params.isSoftwareGl) return 0;
  const base = Number.isFinite(baseCount) && baseCount > 0 ? Math.floor(baseCount) : 0;
  if (base === 0) return 0;
  const mul =
    Number.isFinite(params.particleDensityMultiplier) && params.particleDensityMultiplier > 0
      ? params.particleDensityMultiplier
      : 1;
  return Math.max(0, Math.round(base * mul));
}

/**
 * Shared default software-GL assumption for zone-build paths that do not carry
 * a live renderer context (builders / detail dressing / scale expander). The
 * engine always detects the real context; headless builder guards treat an
 * absent context as a real GPU so authored particles still construct under
 * test, while the engine's own software-GL flag overrides this on the GPU
 * path. Kept as a plain constant so resolvers stay three-free.
 */
export const BUILDER_DEFAULT_SOFTWARE_GL = false;

/**
 * Pure shadow resolution for a light on the active quality profile. Returns
 * the casters budget, shadow map size, radius, normal bias and depth bias to
 * apply; software GL or a disabled profile never casts a shadow. The engine
 * maps `shadowType` onto the renderer's `shadowMap.type`; this resolver only
 * deals in plain identifiers and numbers so it can be exercised headless.
 */
export interface ShadowResolution {
  castShadow: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  radius: number;
  normalBias: number;
  bias: number;
}

export function resolveShadowSettings(params: {
  isSoftwareGl: boolean;
  enableShadows: boolean;
  maxShadowLights: number;
  shadowCasters: number;
  shadowMapSize: 512 | 1024 | 2048;
  shadowRadius: number;
  shadowNormalBias: number;
  shadowBias: number;
}): ShadowResolution {
  const allowed = !params.isSoftwareGl && params.enableShadows;
  const withinBudget = params.shadowCasters < Math.max(0, Math.floor(params.maxShadowLights));
  if (!allowed || !withinBudget) {
    return {
      castShadow: false,
      shadowMapSize: params.shadowMapSize,
      radius: 0,
      normalBias: 0,
      bias: 0,
    };
  }
  const radius = Number.isFinite(params.shadowRadius) && params.shadowRadius >= 0 ? params.shadowRadius : 2.0;
  const normalBias =
    Number.isFinite(params.shadowNormalBias) && params.shadowNormalBias >= 0
      ? params.shadowNormalBias
      : 0.022;
  const bias = Number.isFinite(params.shadowBias) ? params.shadowBias : -0.0006;
  return {
    castShadow: true,
    shadowMapSize: params.shadowMapSize,
    radius,
    normalBias,
    bias,
  };
}

/**
 * Pure fog density resolver: authored zone density scaled by the profile
 * multiplier, clamped to a non-negative finite value. Software GL keeps the
 * fog (it is a plain colour/height calculation) but the multiplier still
 * applies so a weak context is not drowned in mist.
 */
export function resolveFogDensity(
  baseDensity: number,
  params: { fogDensityMultiplier: number },
): number {
  const base = Number.isFinite(baseDensity) && baseDensity > 0 ? baseDensity : 0;
  const mul =
    Number.isFinite(params.fogDensityMultiplier) && params.fogDensityMultiplier > 0
      ? params.fogDensityMultiplier
      : 1;
  const out = base * mul;
  return Number.isFinite(out) && out > 0 ? out : 0;
}

/**
 * Pure hemisphere fill resolver: authored hemisphere intensity multiplied by
 * the profile fill multiplier, clamped to a non-negative finite value.
 */
export function resolveHemiFill(
  authoredIntensity: number,
  params: { hemiFillMultiplier: number },
): number {
  const base = Number.isFinite(authoredIntensity) && authoredIntensity > 0 ? authoredIntensity : 0;
  const mul =
    Number.isFinite(params.hemiFillMultiplier) && params.hemiFillMultiplier > 0
      ? params.hemiFillMultiplier
      : 1;
  const out = base * mul;
  return Number.isFinite(out) && out >= 0 ? out : 0;
}
