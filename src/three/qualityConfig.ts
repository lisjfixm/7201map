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
}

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
  },
};

export function getQualityProfile(preset: QualityPreset): QualityProfile {
  return QUALITY_PROFILES[preset];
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
 * Recommends an initial quality tier based on viewport and device traits so mobile stays fluid
 * while desktop immediately showcases high-density PBR realism.
 */
export function detectRecommendedQuality(params: {
  userAgent?: string;
  viewportWidth?: number;
  hardwareConcurrency?: number;
}): QualityPreset {
  const ua = params.userAgent ?? '';
  const width = params.viewportWidth ?? 1280;
  const cores = params.hardwareConcurrency ?? 4;
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

  if (isMobileUa || width < 768 || cores <= 2) {
    return 'standard';
  }
  return 'high';
}

export function getZoneNarrativeProfile(zoneId: ZoneId): ZoneNarrativeProfile {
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
  }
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
  const qp = QUALITY_PROFILES[quality];
  const scaleMul = SCALE_AREA_FACTOR[scalePreset];

  if (narrative === 'blueprint' || narrative === 'stair_shaft' || narrative === 'model_pack') {
    return {
      profile: narrative,
      includeBaseboards: false,
      fileClusters: 0,
      overturnedFurniture: 0,
      pushCarts: 0,
      extraPapers: 0,
      extraRubble: 0,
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
