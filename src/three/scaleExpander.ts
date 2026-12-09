import * as THREE from 'three';
import {
  ZONE_BASE_GEOMETRY,
  ZONE_MAP,
  getZoneScaledMetrics,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import {
  addContactShadow,
  addInstancedZoneClutter,
  buildRoomShell,
  createArchiveCabinet,
  createConsoleDesk,
  createDoorAssembly,
  createFireExtinguisher,
  createFloatingDust,
  createFloorMouth,
  createHidingLocker,
  createInsulatedPipe,
  createNightstandWithLamp,
  createReagentShelf,
  createReelToReel,
  createSensorySculpture,
  createSingleBed,
  createT8Fixture,
  createWallEyeball,
  makeRng,
} from './props';
import type { BuiltZoneResult } from './builders/types';

// ---------------------------------------------------------------------------
// 1. Spatial Placement Tracker (mathematically prevents overlaps & blocked doors)
// ---------------------------------------------------------------------------
interface Rect2D {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

/** Pure finite / non-negative half-size guard; NaN, ±Infinity or inverted AABB must never pass. */
function isValidPlacementRect(cx: number, cz: number, hw: number, hd: number): boolean {
  return (
    Number.isFinite(cx) &&
    Number.isFinite(cz) &&
    Number.isFinite(hw) &&
    Number.isFinite(hd) &&
    hw >= 0 &&
    hd >= 0
  );
}

function isValidBoundsRect(bounds: Rect2D | undefined): boolean {
  if (!bounds) return true;
  return (
    Number.isFinite(bounds.xMin) &&
    Number.isFinite(bounds.xMax) &&
    Number.isFinite(bounds.zMin) &&
    Number.isFinite(bounds.zMax) &&
    bounds.xMax >= bounds.xMin &&
    bounds.zMax >= bounds.zMin
  );
}

export class PlacementTracker {
  private boxes: Rect2D[] = [];

  public reserve(cx: number, cz: number, hw: number, hd: number) {
    // Keep the public mutator on the same guard as `canPlace`: a non-finite or
    // inverted half-size must never push a corrupt AABB into the overlap list.
    if (!isValidPlacementRect(cx, cz, hw, hd)) return;
    this.boxes.push({
      xMin: cx - hw,
      xMax: cx + hw,
      zMin: cz - hd,
      zMax: cz + hd,
    });
  }

  public canPlace(cx: number, cz: number, hw: number, hd: number, bounds?: Rect2D): boolean {
    if (!isValidPlacementRect(cx, cz, hw, hd)) return false;
    if (!isValidBoundsRect(bounds)) return false;
    const xMin = cx - hw;
    const xMax = cx + hw;
    const zMin = cz - hd;
    const zMax = cz + hd;
    if (bounds) {
      if (xMin < bounds.xMin || xMax > bounds.xMax || zMin < bounds.zMin || zMax > bounds.zMax) {
        return false;
      }
    }
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (xMin < b.xMax && xMax > b.xMin && zMin < b.zMax && zMax > b.zMin) {
        return false;
      }
    }
    return true;
  }

  public tryPlace(cx: number, cz: number, hw: number, hd: number, bounds?: Rect2D): boolean {
    if (!this.canPlace(cx, cz, hw, hd, bounds)) return false;
    this.reserve(cx, cz, hw, hd);
    return true;
  }
}

interface CellBox {
  code: string;
  col: number;
  row: number;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  cx: number;
  cz: number;
  cw: number;
  cd: number;
  isNorthOuter: boolean;
  isSouthOuter: boolean;
  isEastOuter: boolean;
  isWestOuter: boolean;
  isSpine: boolean;
}

interface ZoneVisualProfile {
  north: THREE.Material;
  south: THREE.Material;
  east: THREE.Material;
  west: THREE.Material;
  partition: THREE.Material;
  floor: THREE.Material;
  ceiling: THREE.Material;
  doorStyle: 'olive' | 'steel' | 'blast' | 'airlock' | 'sliding' | 'wooden' | 'welded' | 'doubleChoice';
  guideColor: number | null;
  lightColor: number;
  accentLightColor: number;
  backgroundColor: number;
  fogColor: number;
  baseFogDensity: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
}

function getZoneProfile(zoneId: ZoneId, mats: LabMaterialLibrary): ZoneVisualProfile {
  switch (zoneId) {
    case 'Z01':
      return {
        north: mats.tileHalfWall,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.tileHalfWall,
        partition: mats.tileHalfWall,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'olive',
        guideColor: null,
        lightColor: 0xffb454,
        accentLightColor: 0xcbe4f5,
        backgroundColor: 0x0b0c0e,
        fogColor: 0x0d0e11,
        baseFogDensity: 0.04,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x3a4354,
        hemiGround: 0x1b1814,
        hemiIntensity: 0.38,
      };
    case 'Z02':
      return {
        north: mats.dormWainscot,
        south: mats.dormWainscot,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.dormWainscot,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: 0xa38b3a,
        lightColor: 0xd2e7f5,
        accentLightColor: 0xd99b38,
        backgroundColor: 0x0a0c0d,
        fogColor: 0x0d1012,
        baseFogDensity: 0.042,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x3a4854,
        hemiGround: 0x161816,
        hemiIntensity: 0.42,
      };
    case 'Z03':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.concrete,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: null,
        lightColor: 0xd9eeff,
        accentLightColor: 0xff3b30,
        backgroundColor: 0x0a0b0d,
        fogColor: 0x0d0e11,
        baseFogDensity: 0.042,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x3a4859,
        hemiGround: 0x1c1414,
        hemiIntensity: 0.38,
      };
    case 'Z04':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.glassBlock,
        partition: mats.concrete,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: 0xa38b3a,
        lightColor: 0xd2e6e4,
        accentLightColor: 0x3a6b5f,
        backgroundColor: 0x0c0f0e,
        fogColor: 0x0e1211,
        baseFogDensity: 0.038,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x526160,
        hemiGround: 0x161a19,
        hemiIntensity: 0.42,
      };
    case 'Z05':
      return {
        north: mats.tileOffWhite,
        south: mats.tileOffWhite,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.tileOffWhite,
        floor: mats.terrazzoGreenFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: null,
        lightColor: 0xffddb0,
        accentLightColor: 0x8aa199,
        backgroundColor: 0x070908,
        fogColor: 0x090c0b,
        baseFogDensity: 0.044,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.34,
        hemiSky: 0x2a3330,
        hemiGround: 0x101412,
        hemiIntensity: 0.36,
      };
    case 'Z06':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.concrete,
        floor: mats.steelGrating,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: null,
        lightColor: 0xffb547,
        accentLightColor: 0x88b59f,
        backgroundColor: 0x09090a,
        fogColor: 0x0c0b0a,
        baseFogDensity: 0.046,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.32,
        hemiSky: 0x3a3228,
        hemiGround: 0x101112,
        hemiIntensity: 0.34,
      };
    case 'Z07':
    case 'Z08':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.concrete,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'wooden',
        guideColor: zoneId === 'Z07' ? 0xd1cec2 : null,
        lightColor: 0xcbe2ed,
        accentLightColor: 0x3a6b5f,
        backgroundColor: zoneId === 'Z07' ? 0x0b0c0d : 0x070809,
        fogColor: zoneId === 'Z07' ? 0x0f1112 : 0x0a0b0c,
        baseFogDensity: 0.042,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.34,
        hemiSky: 0x4b473a,
        hemiGround: 0x16181a,
        hemiIntensity: 0.4,
      };
    case 'Z09':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.acousticFoam,
        west: mats.concrete,
        partition: mats.acousticFoam,
        floor: mats.epoxyFloor,
        ceiling: mats.acousticFoam,
        doorStyle: 'wooden',
        guideColor: null,
        lightColor: 0x42c985,
        accentLightColor: 0xffb85c,
        backgroundColor: 0x090c0b,
        fogColor: 0x0b100e,
        baseFogDensity: 0.038,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x284038,
        hemiGround: 0x161412,
        hemiIntensity: 0.36,
      };
    case 'Z10':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.concrete,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: null,
        lightColor: 0xffb84d,
        accentLightColor: 0xff3b30,
        backgroundColor: 0x0a0a0c,
        fogColor: 0x0d0c0d,
        baseFogDensity: 0.044,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.34,
        hemiSky: 0x3a362e,
        hemiGround: 0x161212,
        hemiIntensity: 0.38,
      };
    case 'Z11':
    case 'Z12':
      return {
        north: mats.concreteBlue,
        south: mats.concreteBlue,
        east: zoneId === 'Z11' ? mats.steelBlast : mats.concreteBlue,
        west: mats.concreteBlue,
        partition: mats.concreteBlue,
        floor: mats.epoxyFloor,
        ceiling: mats.concreteBlue,
        doorStyle: 'steel',
        guideColor: zoneId === 'Z11' ? 0xa82f28 : null,
        lightColor: 0x9bc8eb,
        accentLightColor: 0x3a6b5f,
        backgroundColor: zoneId === 'Z11' ? 0x080c10 : 0x05070a,
        fogColor: zoneId === 'Z11' ? 0x0b1117 : 0x070a0e,
        baseFogDensity: 0.044,
        ambientColor: 0x1a1a22,
        ambientIntensity: zoneId === 'Z11' ? 0.34 : 0.28,
        hemiSky: 0x3c5269,
        hemiGround: 0x10141a,
        hemiIntensity: 0.36,
      };
    case 'Z13':
      return {
        north: mats.acousticFoam,
        south: mats.acousticFoam,
        east: mats.stickyWall,
        west: mats.acousticFoam,
        partition: mats.acousticFoam,
        floor: mats.epoxyFloor,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: null,
        lightColor: 0x8bc2eb,
        accentLightColor: 0x9ab3c7,
        backgroundColor: 0x070a0e,
        fogColor: 0x0a0e14,
        baseFogDensity: 0.038,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.33,
        hemiSky: 0x364a5e,
        hemiGround: 0x11151a,
        hemiIntensity: 0.36,
      };
    case 'Z14':
      return {
        north: mats.steelBlast,
        south: mats.steelBlast,
        east: mats.steelBlast,
        west: mats.steelBlast,
        partition: mats.steelBlast,
        floor: mats.steelGrating,
        ceiling: mats.darkMetal,
        doorStyle: 'airlock',
        guideColor: 0xa38b3a,
        lightColor: 0xd9efec,
        accentLightColor: 0x3a6b5f,
        backgroundColor: 0x0c1110,
        fogColor: 0x161f1e,
        baseFogDensity: 0.048,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.36,
        hemiSky: 0x4a615d,
        hemiGround: 0x141a19,
        hemiIntensity: 0.42,
      };
    case 'Z15':
    case 'Z16':
      return {
        north: mats.whiteLabTile,
        south: mats.whiteLabTile,
        east: mats.whiteLabTile,
        west: mats.whiteLabTile,
        partition: mats.whiteLabTile,
        floor: mats.epoxyFloor,
        ceiling: mats.concrete,
        doorStyle: 'sliding',
        guideColor: zoneId === 'Z15' ? 0xa38b3a : null,
        lightColor: zoneId === 'Z15' ? 0xd4ede8 : 0xb8f0dd,
        accentLightColor: 0x4cb894,
        backgroundColor: 0x0b100f,
        fogColor: 0x121a18,
        baseFogDensity: 0.042,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.35,
        hemiSky: 0x4f635d,
        hemiGround: 0x161e1c,
        hemiIntensity: 0.42,
      };
    case 'Z17':
      return {
        north: mats.frostStainless,
        south: mats.frostStainless,
        east: mats.frostStainless,
        west: mats.frostStainless,
        partition: mats.frostStainless,
        floor: mats.frostStainless,
        ceiling: mats.frostStainless,
        doorStyle: 'sliding',
        guideColor: null,
        lightColor: 0x5eb8f7,
        accentLightColor: 0xff3b30,
        backgroundColor: 0x070d14,
        fogColor: 0x0d1924,
        baseFogDensity: 0.048,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.34,
        hemiSky: 0x3a6482,
        hemiGround: 0x0e1822,
        hemiIntensity: 0.42,
      };
    case 'Z18':
      return {
        north: mats.bioMembrane,
        south: mats.bioMembrane,
        east: mats.concrete,
        west: mats.bioMembrane,
        partition: mats.bioMembrane,
        floor: mats.epoxyFloor,
        ceiling: mats.bioMembrane,
        doorStyle: 'blast',
        guideColor: null,
        lightColor: 0xff3b30,
        accentLightColor: 0x3a6b5f,
        backgroundColor: 0x0c0607,
        fogColor: 0x160a0b,
        baseFogDensity: 0.036,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.32,
        hemiSky: 0x3a1c1a,
        hemiGround: 0x1a0b0b,
        hemiIntensity: 0.38,
      };
    case 'Z19':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.steelBlast,
        partition: mats.concrete,
        floor: mats.epoxyFloor,
        ceiling: mats.concrete,
        doorStyle: 'blast',
        guideColor: 0xa82f28,
        lightColor: 0xff3b30,
        accentLightColor: 0xedf2ee,
        backgroundColor: 0x0a0506,
        fogColor: 0x140809,
        baseFogDensity: 0.036,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.32,
        hemiSky: 0x3a1818,
        hemiGround: 0x120a0a,
        hemiIntensity: 0.36,
      };
    case 'Z20':
      return {
        north: mats.carvedPlaster,
        south: mats.carvedPlaster,
        east: mats.carvedPlaster,
        west: mats.carvedPlaster,
        partition: mats.carvedPlaster,
        floor: mats.terrazzoFloor,
        ceiling: mats.concrete,
        doorStyle: 'wooden',
        guideColor: null,
        lightColor: 0xf4f4f0,
        accentLightColor: 0xffb85c,
        backgroundColor: 0x050506,
        fogColor: 0x060607,
        baseFogDensity: 0.034,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.24,
        hemiSky: 0x28282c,
        hemiGround: 0x09090b,
        hemiIntensity: 0.28,
      };
    case 'Z22':
      return {
        north: mats.concrete,
        south: mats.rustedMetal,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.rustedMetal,
        floor: mats.antiSlipSteel,
        ceiling: mats.concrete,
        doorStyle: 'airlock',
        guideColor: 0xa86b3a,
        lightColor: 0xe69850,
        accentLightColor: 0x4cc496,
        backgroundColor: 0x0e0a07,
        fogColor: 0x1a130d,
        baseFogDensity: 0.044,
        ambientColor: 0x261d15,
        ambientIntensity: 0.36,
        hemiSky: 0x4a3828,
        hemiGround: 0x16110c,
        hemiIntensity: 0.4,
      };
    case 'Z23':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.concrete,
        west: mats.concrete,
        partition: mats.woodWorn,
        floor: mats.woodFloorOld,
        ceiling: mats.concrete,
        doorStyle: 'wooden',
        guideColor: 0xb58648,
        lightColor: 0xe3b170,
        accentLightColor: 0xd4b072,
        backgroundColor: 0x100c08,
        fogColor: 0x18130d,
        baseFogDensity: 0.042,
        ambientColor: 0x261f16,
        ambientIntensity: 0.36,
        hemiSky: 0x4f4232,
        hemiGround: 0x16120c,
        hemiIntensity: 0.4,
      };
    case 'Z24':
      return {
        north: mats.concreteBlue,
        south: mats.concreteBlue,
        east: mats.concreteBlue,
        west: mats.concreteBlue,
        partition: mats.darkMetal,
        floor: mats.rubberMatting,
        ceiling: mats.concrete,
        doorStyle: 'steel',
        guideColor: 0x3b86d1,
        lightColor: 0x95cef5,
        accentLightColor: 0x4cc496,
        backgroundColor: 0x070b10,
        fogColor: 0x0c131c,
        baseFogDensity: 0.042,
        ambientColor: 0x182230,
        ambientIntensity: 0.34,
        hemiSky: 0x344a62,
        hemiGround: 0x0e141c,
        hemiIntensity: 0.38,
      };
    case 'Z25':
    case 'Z26':
      return {
        north: mats.whiteLabTile,
        south: mats.whiteLabTile,
        east: mats.concrete,
        west: mats.whiteLabTile,
        partition: mats.whiteLabTile,
        floor: mats.epoxyFloor,
        ceiling: mats.concrete,
        doorStyle: 'sliding',
        guideColor: 0x4cc496,
        lightColor: zoneId === 'Z25' ? 0xbfe3d8 : 0xc2f2e4,
        accentLightColor: 0x4cc496,
        backgroundColor: 0x0a100e,
        fogColor: 0x121c19,
        baseFogDensity: 0.045,
        ambientColor: 0x1a2824,
        ambientIntensity: 0.36,
        hemiSky: 0x486058,
        hemiGround: 0x121c19,
        hemiIntensity: 0.42,
      };
    case 'Z27':
      return {
        north: mats.concrete,
        south: mats.concrete,
        east: mats.rustedMetal,
        west: mats.concrete,
        partition: mats.rustedMetal,
        floor: mats.antiSlipSteel,
        ceiling: mats.darkMetal,
        doorStyle: 'blast',
        guideColor: 0xd94436,
        lightColor: 0xd94436,
        accentLightColor: 0x42c79a,
        backgroundColor: 0x0b0707,
        fogColor: 0x160c0c,
        baseFogDensity: 0.045,
        ambientColor: 0x241616,
        ambientIntensity: 0.34,
        hemiSky: 0x442422,
        hemiGround: 0x160c0c,
        hemiIntensity: 0.38,
      };
    case 'Z28':
      return {
        north: mats.concrete,
        south: mats.woodWorn,
        east: mats.woodWorn,
        west: mats.concrete,
        partition: mats.woodWorn,
        floor: mats.woodFloorOld,
        ceiling: mats.concrete,
        doorStyle: 'wooden',
        guideColor: null,
        lightColor: 0xd9ad73,
        accentLightColor: 0xf5c87a,
        backgroundColor: 0x0f0c09,
        fogColor: 0x17120e,
        baseFogDensity: 0.04,
        ambientColor: 0x261f18,
        ambientIntensity: 0.36,
        hemiSky: 0x4c4032,
        hemiGround: 0x16120e,
        hemiIntensity: 0.38,
      };
    case 'Z29':
    case 'Z21':
    default:
      return {
        north: mats.darkMetal,
        south: mats.darkMetal,
        east: zoneId === 'Z29' ? mats.darkMetal : mats.oldMirror,
        west: zoneId === 'Z29' ? mats.darkMetal : mats.oldMirror,
        partition: mats.darkMetal,
        floor: mats.blackMarble,
        ceiling: mats.darkMetal,
        doorStyle: 'doubleChoice',
        guideColor: null,
        lightColor: 0xe6d6b0,
        accentLightColor: 0xf7ecd2,
        backgroundColor: 0x070709,
        fogColor: 0x09090b,
        baseFogDensity: 0.034,
        ambientColor: 0x1a1a22,
        ambientIntensity: 0.32,
        hemiSky: 0x3a372f,
        hemiGround: 0x0b0b0d,
        hemiIntensity: 0.38,
      };
  }
}

// ---------------------------------------------------------------------------
// 2. Clean Partition Wall With Framed Opening (zero double-stacked frames!)
// ---------------------------------------------------------------------------
function createPartitionWall(options: {
  span: number;
  height: number;
  wallMat: THREE.Material;
  frameMat: THREE.Material;
  openingWidth: number;
  openingHeight: number;
  openingOffset?: number;
  ajarLeafMat?: THREE.Material | null;
}): THREE.Group {
  const g = new THREE.Group();
  const { span, height, wallMat, frameMat, openingWidth, openingHeight, ajarLeafMat } = options;
  const thick = 0.22;
  const openW = Math.min(openingWidth, Math.max(0.95, span - 0.6));
  const openH = Math.min(openingHeight, height - 0.25);
  const maxOff = Math.max(0, span / 2 - openW / 2 - 0.3);
  const offset = THREE.MathUtils.clamp(options.openingOffset ?? 0, -maxOff, maxOff);

  const leftEdge = -span / 2;
  const openLeft = offset - openW / 2;
  const openRight = offset + openW / 2;
  const rightEdge = span / 2;

  const leftSpan = openLeft - leftEdge;
  if (leftSpan > 0.06) {
    const leftMesh = new THREE.Mesh(new THREE.BoxGeometry(leftSpan, height, thick), wallMat);
    leftMesh.position.set(leftEdge + leftSpan / 2, height / 2, 0);
    leftMesh.receiveShadow = true;
    leftMesh.castShadow = true;
    g.add(leftMesh);
  }

  const rightSpan = rightEdge - openRight;
  if (rightSpan > 0.06) {
    const rightMesh = new THREE.Mesh(new THREE.BoxGeometry(rightSpan, height, thick), wallMat);
    rightMesh.position.set(openRight + rightSpan / 2, height / 2, 0);
    rightMesh.receiveShadow = true;
    rightMesh.castShadow = true;
    g.add(rightMesh);
  }

  const headerH = height - openH;
  if (headerH > 0.05) {
    const headerMesh = new THREE.Mesh(new THREE.BoxGeometry(openW + 0.02, headerH, thick), wallMat);
    headerMesh.position.set(offset, openH + headerH / 2, 0);
    headerMesh.receiveShadow = true;
    g.add(headerMesh);
  }

  // Single clean jamb trim + lintel (never double-framed)
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.08, openH, thick + 0.05), frameMat);
  postL.position.set(openLeft + 0.04, openH / 2, 0);
  const postR = postL.clone();
  postR.position.x = openRight - 0.04;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(openW + 0.04, 0.09, thick + 0.06), frameMat);
  lintel.position.set(offset, openH + 0.035, 0);
  g.add(postL, postR, lintel);

  // Optional single hinged door leaf swung cleanly open against the wall
  if (ajarLeafMat && openW <= 1.55) {
    const leafW = openW - 0.16;
    const leafH = openH - 0.04;
    const pivot = new THREE.Group();
    pivot.position.set(openLeft + 0.08, 0.02, thick * 0.45);
    pivot.rotation.y = -1.42; // Swung wide open cleanly
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.05), ajarLeafMat);
    leaf.position.set(leafW / 2, leafH / 2, 0);
    leaf.castShadow = true;
    pivot.add(leaf);
    g.add(pivot);
  }

  return g;
}

/** Exact flat-to-flat octagonal shell for Z20 where faces lie cleanly at x = ±apothem, z = ±apothem */
function buildExactOctagonalShell(apothem: number, height: number, mats: LabMaterialLibrary): THREE.Group {
  const shell = new THREE.Group();
  const radius = apothem / Math.cos(Math.PI / 8);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 8), mats.terrazzoFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.rotation.z = Math.PI / 8;
  floor.receiveShadow = true;

  const ceil = new THREE.Mesh(new THREE.CircleGeometry(radius, 8), mats.concrete);
  ceil.rotation.x = Math.PI / 2;
  ceil.rotation.z = Math.PI / 8;
  ceil.position.y = height;
  shell.add(floor, ceil);

  const sideLen = 2 * apothem * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(sideLen + 0.06, height), mats.carvedPlaster);
    wall.position.set(Math.sin(angle) * apothem, height / 2, Math.cos(angle) * apothem);
    wall.rotation.y = angle + Math.PI;
    wall.receiveShadow = true;
    shell.add(wall);
  }
  return shell;
}

/** Open-north alcove shell for Z12 with external B3 surveillance corridor slice */
function buildOpenAlcoveShell(w: number, d: number, h: number, mats: LabMaterialLibrary): THREE.Group {
  const shell = new THREE.Group();
  const corrW = Math.max(12, w + 8);
  const corrD = 3.4;

  // Alcove floor + corridor slice floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.epoxyFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(corrW, corrD), mats.epoxyFloor);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0, -d / 2 - corrD / 2);
  corrFloor.receiveShadow = true;

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.concreteBlue);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  const corrCeil = new THREE.Mesh(new THREE.PlaneGeometry(corrW, corrD), mats.concreteBlue);
  corrCeil.rotation.x = Math.PI / 2;
  corrCeil.position.set(0, Math.max(h + 0.6, 3.4), -d / 2 - corrD / 2);

  // Three closed alcove walls (South, West, East)
  const south = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.concreteBlue);
  south.rotation.y = Math.PI;
  south.position.set(0, h / 2, d / 2);
  south.receiveShadow = true;
  south.userData.isRoomShell = true;
  south.userData.wallSide = 'south';
  south.userData.wallSpan = w;
  south.userData.wallHeight = h;
  south.userData.wallCoord = d / 2;

  const west = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mats.concreteBlue);
  west.rotation.y = Math.PI / 2;
  west.position.set(-w / 2, h / 2, 0);
  west.receiveShadow = true;
  west.userData.isRoomShell = true;
  west.userData.wallSide = 'west';
  west.userData.wallSpan = d;
  west.userData.wallHeight = h;
  west.userData.wallCoord = -w / 2;

  const east = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mats.concreteBlue);
  east.rotation.y = -Math.PI / 2;
  east.position.set(w / 2, h / 2, 0);
  east.receiveShadow = true;
  east.userData.isRoomShell = true;
  east.userData.wallSide = 'east';
  east.userData.wallSpan = d;
  east.userData.wallHeight = h;
  east.userData.wallCoord = w / 2;

  // Corridor walls visible outside the open north face
  const corrH = Math.max(h + 0.6, 3.4);
  const farCorridorWall = new THREE.Mesh(new THREE.PlaneGeometry(corrW, corrH), mats.concreteBlue);
  farCorridorWall.position.set(0, corrH / 2, -d / 2 - corrD);
  const corrEndL = new THREE.Mesh(new THREE.PlaneGeometry(corrD, corrH), mats.concreteBlue);
  corrEndL.rotation.y = Math.PI / 2;
  corrEndL.position.set(-corrW / 2, corrH / 2, -d / 2 - corrD / 2);
  const corrEndR = new THREE.Mesh(new THREE.PlaneGeometry(corrD, corrH), mats.concreteBlue);
  corrEndR.rotation.y = -Math.PI / 2;
  corrEndR.position.set(corrW / 2, corrH / 2, -d / 2 - corrD / 2);

  // Lintel header above open alcove mouth transitioning to taller corridor ceiling
  const lintelH = corrH - h;
  if (lintelH > 0.05) {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, lintelH, 0.2), mats.concreteBlue);
    lintel.position.set(0, h + lintelH / 2, -d / 2);
    shell.add(lintel);
  }
  // Wing walls flanking the open alcove mouth along the corridor south side
  const wingSpan = (corrW - w) / 2;
  if (wingSpan > 0.1) {
    const wingL = new THREE.Mesh(new THREE.PlaneGeometry(wingSpan, corrH), mats.concreteBlue);
    wingL.rotation.y = Math.PI;
    wingL.position.set(-w / 2 - wingSpan / 2, corrH / 2, -d / 2);
    const wingR = wingL.clone();
    wingR.position.x = w / 2 + wingSpan / 2;
    shell.add(wingL, wingR);
  }

  shell.add(floor, corrFloor, ceil, corrCeil, south, west, east, farCorridorWall, corrEndL, corrEndR);
  return shell;
}

/** Check whether a coordinate along an axis is safely clear of all interior partition planes */
function isClearOfPartitions(val: number, partitions: number[], clearance: number): boolean {
  for (let i = 0; i < partitions.length; i++) {
    if (Math.abs(val - partitions[i]) < clearance) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 3. Build Sub-Area Cell Grid & Interior Partitions (with strict reservation!)
// ---------------------------------------------------------------------------
function buildCellsAndPartitions(options: {
  root: THREE.Group;
  zoneId: ZoneId;
  scale: Exclude<ScalePreset, 'F0'>;
  w: number;
  d: number;
  h: number;
  profile: ZoneVisualProfile;
  mats: LabMaterialLibrary;
  tracker: PlacementTracker;
}): { cells: CellBox[]; xPartitions: number[]; zPartitions: number[]; spineX: number } {
  const { root, zoneId, scale, w, d, h, profile, mats, tracker } = options;
  const geo = ZONE_BASE_GEOMETRY[zoneId];
  const frameMat = profile.doorStyle === 'olive' || profile.doorStyle === 'wooden' ? mats.woodWorn : mats.darkMetal;
  const leafMat =
    profile.doorStyle === 'olive'
      ? mats.oliveDoor
      : profile.doorStyle === 'wooden'
        ? mats.woodWorn
        : profile.doorStyle === 'blast' || profile.doorStyle === 'airlock'
          ? mats.steelBlast
          : mats.darkMetal;

  const xPartitions: number[] = [];
  const zPartitions: number[] = [];
  let spineX = 0;

  // Scale A: single unified room/corridor, zero interior partitions
  if (scale === 'A') {
    const cell: CellBox = {
      code: 'A',
      col: 0,
      row: 0,
      xMin: -w / 2,
      xMax: w / 2,
      zMin: -d / 2,
      zMax: d / 2,
      cx: 0,
      cz: 0,
      cw: w,
      cd: d,
      isNorthOuter: true,
      isSouthOuter: true,
      isEastOuter: true,
      isWestOuter: true,
      isSpine: true,
    };
    return { cells: [cell], xPartitions, zPartitions, spineX };
  }

  // Special structural zones where interior partitions must never cut stairs/shafts/open alcove mouth:
  // Z03 (switchback stairwell) uses open mezzanine column frames instead of cross-walls cutting treads.
  if (zoneId === 'Z03') {
    const cell: CellBox = {
      code: scale === 'B' ? 'B1' : 'A1',
      col: 0,
      row: 0,
      xMin: -w / 2,
      xMax: w / 2,
      zMin: -d / 2,
      zMax: d / 2,
      cx: 0,
      cz: 0,
      cw: w,
      cd: d,
      isNorthOuter: true,
      isSouthOuter: true,
      isEastOuter: true,
      isWestOuter: true,
      isSpine: true,
    };
    return { cells: [cell], xPartitions, zPartitions, spineX };
  }

  const COL_LETTERS = ['A', 'B', 'C', 'D'] as const;

  // Scale B: 2 connected sub-areas (B1 near, B2 far) with 1 partition wall & wide opening
  if (scale === 'B') {
    if (geo.axis === 'x') {
      xPartitions.push(0);
      const openW = Math.min(2.6, Math.max(1.0, d * 0.62));
      const openH = Math.min(2.6, h - 0.35);
      const part = createPartitionWall({
        span: d,
        height: h,
        wallMat: profile.partition,
        frameMat,
        openingWidth: openW,
        openingHeight: openH,
        ajarLeafMat: null,
      });
      part.rotation.y = Math.PI / 2;
      part.position.set(0, 0, 0);
      root.add(part);
      // Reserve partition wall thickness + opening approach corridor
      tracker.reserve(0, 0, 0.3, d / 2);
      tracker.reserve(0, 0, 1.5, openW / 2 + 0.3);

      const cells: CellBox[] = [
        {
          code: 'B1',
          col: 0,
          row: 0,
          xMin: -w / 2,
          xMax: 0,
          zMin: -d / 2,
          zMax: d / 2,
          cx: -w / 4,
          cz: 0,
          cw: w / 2,
          cd: d,
          isNorthOuter: true,
          isSouthOuter: true,
          isEastOuter: false,
          isWestOuter: true,
          isSpine: true,
        },
        {
          code: 'B2',
          col: 1,
          row: 0,
          xMin: 0,
          xMax: w / 2,
          zMin: -d / 2,
          zMax: d / 2,
          cx: w / 4,
          cz: 0,
          cw: w / 2,
          cd: d,
          isNorthOuter: true,
          isSouthOuter: true,
          isEastOuter: true,
          isWestOuter: false,
          isSpine: true,
        },
      ];
      return { cells, xPartitions, zPartitions, spineX };
    }

    // Z-axis corridors & rooms split cleanly along Z = 0 (B1 = +Z near, B2 = -Z far)
    const partZ = zoneId === 'Z10' ? Math.max(0.8, -d / 2 + 4.4) : 0;
    zPartitions.push(partZ);
    const openW =
      zoneId === 'Z18' || zoneId === 'Z20'
        ? Math.min(3.4, w * 0.45)
        : zoneId === 'Z07' || zoneId === 'Z15'
          ? 2.2
          : Math.min(2.0, Math.max(1.1, w * 0.52));
    const openH = Math.min(2.6, h - 0.35);
    const useLeaf = !geo.isCorridor && zoneId !== 'Z07' && zoneId !== 'Z10' && zoneId !== 'Z12' && zoneId !== 'Z14' && zoneId !== 'Z18' && zoneId !== 'Z20';
    const part = createPartitionWall({
      span: w,
      height: h,
      wallMat: profile.partition,
      frameMat,
      openingWidth: openW,
      openingHeight: openH,
      ajarLeafMat: useLeaf ? leafMat : null,
    });
    part.position.set(0, 0, partZ);
    root.add(part);
    tracker.reserve(0, partZ, w / 2, 0.3);
    tracker.reserve(0, partZ, openW / 2 + 0.35, 1.5);

    const cells: CellBox[] = [
      {
        code: 'B1',
        col: 0,
        row: 0,
        xMin: -w / 2,
        xMax: w / 2,
        zMin: partZ,
        zMax: d / 2,
        cx: 0,
        cz: (partZ + d / 2) / 2,
        cw: w,
        cd: d / 2 - partZ,
        isNorthOuter: false,
        isSouthOuter: true,
        isEastOuter: true,
        isWestOuter: true,
        isSpine: true,
      },
      {
        code: 'B2',
        col: 0,
        row: 1,
        xMin: -w / 2,
        xMax: w / 2,
        zMin: -d / 2,
        zMax: partZ,
        cx: 0,
        cz: (-d / 2 + partZ) / 2,
        cw: w,
        cd: partZ + d / 2,
        isNorthOuter: true,
        isSouthOuter: false,
        isEastOuter: true,
        isWestOuter: true,
        isSpine: true,
      },
    ];
    return { cells, xPartitions, zPartitions, spineX };
  }

  // Scale C: 4–8 grid sub-rooms
  if (geo.axis === 'x') {
    const xs = [-w * 0.25, 0, w * 0.25];
    xs.forEach((sx) => {
      xPartitions.push(sx);
      const openW = Math.min(3.6, Math.max(1.0, d * 0.56));
      const openH = Math.min(2.8, h - 0.4);
      const part = createPartitionWall({
        span: d,
        height: h,
        wallMat: profile.partition,
        frameMat,
        openingWidth: openW,
        openingHeight: openH,
        ajarLeafMat: null,
      });
      part.rotation.y = Math.PI / 2;
      part.position.set(sx, 0, 0);
      root.add(part);
      tracker.reserve(sx, 0, 0.3, d / 2);
      tracker.reserve(sx, 0, 1.5, openW / 2 + 0.3);
    });

    const cells: CellBox[] = [0, 1, 2, 3].map((c) => {
      const xMin = -w / 2 + c * (w / 4);
      const xMax = xMin + w / 4;
      return {
        code: `${COL_LETTERS[c]}1`,
        col: c,
        row: 0,
        xMin,
        xMax,
        zMin: -d / 2,
        zMax: d / 2,
        cx: (xMin + xMax) / 2,
        cz: 0,
        cw: w / 4,
        cd: d,
        isNorthOuter: true,
        isSouthOuter: true,
        isEastOuter: c === 3,
        isWestOuter: c === 0,
        isSpine: true,
      };
    });
    return { cells, xPartitions, zPartitions, spineX };
  }

  if (geo.axis === 'z') {
    const zs = [d * 0.25, 0, -d * 0.25];
    zs.forEach((sz) => {
      zPartitions.push(sz);
      const openW = Math.min(2.8, Math.max(1.1, w * 0.6));
      const openH = Math.min(2.7, h - 0.4);
      const part = createPartitionWall({
        span: w,
        height: h,
        wallMat: profile.partition,
        frameMat,
        openingWidth: openW,
        openingHeight: openH,
        ajarLeafMat: null,
      });
      part.position.set(0, 0, sz);
      root.add(part);
      tracker.reserve(0, sz, w / 2, 0.3);
      tracker.reserve(0, sz, openW / 2 + 0.3, 1.5);
    });

    const cells: CellBox[] = [0, 1, 2, 3].map((i) => {
      const zMax = d / 2 - i * (d / 4);
      const zMin = zMax - d / 4;
      return {
        code: `${COL_LETTERS[i]}1`,
        col: i,
        row: 0,
        xMin: -w / 2,
        xMax: w / 2,
        zMin,
        zMax,
        cx: 0,
        cz: (zMin + zMax) / 2,
        cw: w,
        cd: d / 4,
        isNorthOuter: i === 3,
        isSouthOuter: i === 0,
        isEastOuter: true,
        isWestOuter: true,
        isSpine: true,
      };
    });
    return { cells, xPartitions, zPartitions, spineX };
  }

  // Room grid (2x2 or 4x2)
  const cols = geo.gridColsC;
  const rows = 2;
  const cellW = w / cols;
  const cellD = d / rows;
  spineX = cols === 4 ? -w * 0.125 : w * 0.25;

  // Horizontal divider at z = 0 with a framed pass-through opening in EVERY column so all rows connect naturally!
  zPartitions.push(0);
  for (let c = 0; c < cols; c++) {
    const segCx = -w / 2 + (c + 0.5) * cellW;
    const isSpineCol = (cols === 4 && c === 1) || (cols === 2 && c === 1);
    const openW = isSpineCol ? Math.min(2.4, cellW * 0.5) : Math.min(1.4, cellW * 0.45);
    const openH = Math.min(2.55, h - 0.35);
    const part = createPartitionWall({
      span: cellW,
      height: h,
      wallMat: profile.partition,
      frameMat,
      openingWidth: openW,
      openingHeight: openH,
      openingOffset: zoneId === 'Z20' && c === 1 ? -cellW * 0.25 : 0,
      ajarLeafMat: !isSpineCol && zoneId !== 'Z20' && zoneId !== 'Z18' && zoneId !== 'Z12' ? leafMat : null,
    });
    part.position.set(segCx, 0, 0);
    root.add(part);
    tracker.reserve(segCx, 0, cellW / 2, 0.3);
    const openX = segCx + (zoneId === 'Z20' && c === 1 ? -cellW * 0.25 : 0);
    tracker.reserve(openX, 0, openW / 2 + 0.35, 1.45);
  }

  // Vertical dividers separating columns (for Z10 lift car at north wall, keep north divider clear of the 2.4m lift car)
  const dividerXs = cols === 4 ? [-w * 0.25, 0, w * 0.25] : [0];
  for (const dx of dividerXs) {
    xPartitions.push(dx);
    for (const rowSign of [1, -1] as const) {
      // For Z10 in C, don't put a wall right through the centered freight lift shaft at z = -d/2 + 1.35!
      if (zoneId === 'Z10' && rowSign === -1 && Math.abs(dx) < 1.6) {
        continue;
      }
      const openW = Math.min(1.5, cellD * 0.42);
      const openH = Math.min(2.35, h - 0.35);
      const segCz = rowSign * (d * 0.25);
      const div = createPartitionWall({
        span: cellD,
        height: h,
        wallMat: profile.partition,
        frameMat,
        openingWidth: openW,
        openingHeight: openH,
        ajarLeafMat: zoneId !== 'Z20' && zoneId !== 'Z18' && zoneId !== 'Z12' ? leafMat : null,
      });
      div.rotation.y = Math.PI / 2;
      div.position.set(dx, 0, segCz);
      root.add(div);
      tracker.reserve(dx, segCz, 0.3, cellD / 2);
      tracker.reserve(dx, segCz, 1.45, openW / 2 + 0.35);
    }
  }

  const cells: CellBox[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xMin = -w / 2 + c * cellW;
      const xMax = xMin + cellW;
      const zMin = r === 0 ? 0 : -d / 2;
      const zMax = r === 0 ? d / 2 : 0;
      cells.push({
        code: `${COL_LETTERS[c]}${r + 1}`,
        col: c,
        row: r,
        xMin,
        xMax,
        zMin,
        zMax,
        cx: (xMin + xMax) / 2,
        cz: (zMin + zMax) / 2,
        cw: cellW,
        cd: cellD,
        isNorthOuter: r === 1,
        isSouthOuter: r === 0,
        isEastOuter: c === cols - 1,
        isWestOuter: c === 0,
        isSpine: (cols === 4 && c === 1) || (cols === 2 && c === 1),
      });
    }
  }
  return { cells, xPartitions, zPartitions, spineX };
}

// ---------------------------------------------------------------------------
// 4. Parametric Wall-Snapped & Ceiling-Snapped Expanded Zone Builder
// ---------------------------------------------------------------------------
export function buildExpandedZoneScene(
  zoneId: ZoneId,
  mats: LabMaterialLibrary,
  scale: Exclude<ScalePreset, 'F0'>,
): BuiltZoneResult {
  const zoneSpec = ZONE_MAP[zoneId];
  const geo = ZONE_BASE_GEOMETRY[zoneId];
  const metrics = getZoneScaledMetrics(zoneSpec, scale);
  const profile = getZoneProfile(zoneId, mats);

  const w = metrics.width;
  const d = metrics.depth;
  const h = metrics.height;

  const root = new THREE.Group();
  const tracker = new PlacementTracker();
  const rng = makeRng(scale.charCodeAt(0) * 997 + zoneId.charCodeAt(1) * 31 + zoneId.charCodeAt(2) * 13);

  // Animation registries
  const animatedEyeballs: { eyeBall: THREE.Group; phase: number }[] = [];
  const animatedReels: THREE.Mesh[] = [];
  const animatedLights: { light: THREE.PointLight; base: number; freq: number; phase: number }[] = [];
  const flickerTubes: { light: THREE.PointLight; mat: THREE.MeshStandardMaterial }[] = [];
  const mistClouds: THREE.Points[] = [];
  const chaseStrips: THREE.Mesh[] = [];
  const mirrorSilhouettes: THREE.Group[] = [];
  const mirrorLampMats: THREE.MeshBasicMaterial[] = [];
  const crtStaticScreens: THREE.Mesh[] = [];
  let jawRing: THREE.Group | null = null;
  let candleFlame: THREE.Mesh | null = null;
  let candleLight: THREE.PointLight | null = null;
  let corridorSilhouette: THREE.Mesh | null = null;
  let z12SweepSpot: THREE.SpotLight | null = null;
  let z12Band: THREE.Mesh | null = null;

  // 1) Outer architectural shell (exact expanded dimensions)
  if (zoneId === 'Z20') {
    root.add(buildExactOctagonalShell(w / 2, h, mats));
  } else if (zoneId === 'Z12') {
    root.add(buildOpenAlcoveShell(w, d, h, mats));
  } else {
    root.add(
      buildRoomShell({
        width: w,
        depth: d,
        height: h,
        northMat: profile.north,
        southMat: profile.south,
        eastMat: profile.east,
        westMat: profile.west,
        floorMat: profile.floor,
        ceilingMat: profile.ceiling,
      }),
    );
  }

  // 2) Sub-area cells & framed interior partitions (strictly reserved in tracker!)
  const { cells, xPartitions, zPartitions, spineX } = buildCellsAndPartitions({
    root,
    zoneId,
    scale,
    w,
    d,
    h,
    profile,
    mats,
    tracker,
  });

  // 3) Continuous floor guide stripe running uninterrupted through all openings
  if (profile.guideColor !== null) {
    const isX = geo.axis === 'x';
    const guideLen = isX ? w - 0.8 : d - 0.8;
    const guideMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isX ? guideLen : 0.12, isX ? 0.12 : guideLen),
      new THREE.MeshStandardMaterial({
        color: profile.guideColor,
        roughness: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    guideMesh.rotation.x = -Math.PI / 2;
    guideMesh.position.set(isX ? 0 : spineX, 0.012, 0);
    root.add(guideMesh);
  }

  // Global soft hemisphere light
  root.add(new THREE.HemisphereLight(profile.hemiSky, profile.hemiGround, profile.hemiIntensity));

  // Helper: inner bounds of a cell with safe wall margin
  const cellBounds = (c: CellBox, pad = 0.2): Rect2D => ({
    xMin: c.xMin + pad,
    xMax: c.xMax - pad,
    zMin: c.zMin + pad,
    zMax: c.zMax - pad,
  });

  // Helper: place ceiling T8 + pipe per cell at exact ceiling height `h`
  const addCellCeilingFixture = (c: CellBox, lit: boolean, color: number, isFlicker = false, withPipe = true) => {
    const t8 = createT8Fixture(mats, lit, color);
    t8.group.position.set(c.cx, h - 0.08, c.cz);
    if (geo.axis === 'z') t8.group.rotation.y = Math.PI / 2;
    root.add(t8.group);
    if (withPipe && c.cw > 2.0 && c.cd > 2.0) {
      const len = Math.max(1.8, Math.min(c.cw, c.cd) * 0.75);
      const p = createInsulatedPipe(mats, len, rng() > 0.55);
      p.position.set(c.cx, h - 0.22, c.cz - Math.min(1.4, c.cd * 0.28));
      root.add(p);
    }
    if (isFlicker) {
      const pl = new THREE.PointLight(color, 3.8, Math.max(c.cw, c.cd) * 1.2, 1.5);
      pl.position.set(c.cx, h - 0.35, c.cz);
      root.add(pl);
      flickerTubes.push({ light: pl, mat: t8.tubeMat });
    }
    return t8;
  };

  // =========================================================================
  // 4) ZONE-BY-ZONE WALL-SNAPPED & NON-OVERLAPPING ARCHITECTURAL BUILDERS
  // =========================================================================

  if (zoneId === 'Z01') {
    // --- Z01: B1 107 Starting Room ---
    // North outer wall: Olive-green steel door flush on north wall + 2cm cold corridor slit
    const northCell = cells.find((c) => c.isNorthOuter && c.isEastOuter) ?? cells[cells.length - 1];
    const doorX = THREE.MathUtils.clamp(northCell.cx + northCell.cw * 0.16, northCell.xMin + 1.0, northCell.xMax - 1.0);
    const door = createDoorAssembly(mats, { style: 'olive', slitColor: 0xd9edf7, hasBlankPlaque: true });
    door.position.set(doorX, 0, -d / 2 + 0.05);
    root.add(door);
    tracker.reserve(doorX, -d / 2 + 0.75, 0.85, 0.85);

    const lightStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.4),
      new THREE.MeshBasicMaterial({
        color: 0xcfe7f5,
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    lightStrip.rotation.x = -Math.PI / 2;
    lightStrip.position.set(doorX, 0.012, -d / 2 + 0.72);
    root.add(lightStrip);

    const slitLight = new THREE.PointLight(0xcbe4f5, 2.2, 5.5, 1.6);
    slitLight.position.set(doorX, 0.35, -d / 2 + 0.45);
    root.add(slitLight);

    // South outer wall: Sealed aluminum window with blinds flush on south wall
    const southCell = cells.find((c) => c.isSouthOuter && c.isWestOuter) ?? cells[0];
    const winX = southCell.cx;
    const winGroup = new THREE.Group();
    winGroup.position.set(winX, 1.5, d / 2 - 0.04);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.08), mats.darkMetal);
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.22, metalness: 0.3 }),
    );
    pane.rotation.y = Math.PI;
    pane.position.z = -0.045;
    winGroup.add(frame, pane);
    for (let i = 0; i < 7; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.035, 0.04), mats.fabricPale);
      slat.position.set(0, 0.44 - i * 0.075, -0.06);
      slat.rotation.x = 0.25;
      winGroup.add(slat);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.22), mats.concrete);
    sill.position.set(0, -0.58, -0.08);
    winGroup.add(sill);
    root.add(winGroup);

    // West outer wall cells: Bed + nightstand with 2700K warm lamp + height marks flush against west wall
    const westCells = cells.filter((c) => c.isWestOuter);
    westCells.forEach((wc, idx) => {
      const bx = -w / 2 + 0.54;
      const bz = wc.cz + 0.15;
      const bnd = cellBounds(wc, 0.08);
      if (tracker.tryPlace(bx, bz, 0.54, 1.02, bnd)) {
        const bed = createSingleBed(mats);
        bed.position.set(bx, 0, bz);
        root.add(bed);

        // Blank white plaque + 3 pencil height marks flush on west wall above bed
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.2), mats.fabricPale);
        plaque.position.set(-w / 2 + 0.02, 1.55, bz);
        root.add(plaque);
        for (let m = 0; m < 3; m++) {
          const mark = new THREE.Mesh(
            new THREE.BoxGeometry(0.01, 0.014, 0.18),
            new THREE.MeshBasicMaterial({ color: m === 2 ? 0x525252 : 0x262626 }),
          );
          mark.position.set(-w / 2 + 0.015, 1.08 + m * 0.18, bz - 0.75);
          root.add(mark);
        }
      }

      const sx = -w / 2 + 0.34;
      const sz = bz - 1.32;
      if (tracker.tryPlace(sx, sz, 0.34, 0.34, bnd)) {
        const stand = createNightstandWithLamp(mats);
        stand.position.set(sx, 0, sz);
        stand.rotation.y = Math.PI / 2;
        root.add(stand);

        const lampL = new THREE.PointLight(0xffb454, idx === 0 ? 5.2 : 3.6, Math.max(wc.cw, wc.cd) * 1.3, 1.55);
        lampL.position.set(sx + 0.28, 0.96, sz);
        root.add(lampL);
        animatedLights.push({ light: lampL, base: lampL.intensity, freq: 2.8, phase: idx });
      }
    });

    // East outer wall cells: Coat hook, hanging coat, torn note flush against east wall
    cells
      .filter((c) => c.isEastOuter)
      .forEach((ec) => {
        const cz = ec.cz;
        const hookBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.45), mats.woodWorn);
        hookBar.position.set(w / 2 - 0.03, 1.62, cz);
        const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.88, 8), mats.leatherOld);
        coat.position.set(w / 2 - 0.12, 1.15, cz + 0.04);
        const note = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.22, 0.16), mats.paper);
        note.position.set(w / 2 - 0.015, 1.38, cz - 0.65);
        note.rotation.x = 0.08;
        root.add(hookBar, coat, note);
      });

    // Per-cell ceiling fixtures + non-overlapping overturned chairs / cups
    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, false, 0xd8eaf5, false, true);
      const bnd = cellBounds(c, 0.4);
      if (tracker.tryPlace(c.cx + c.cw * 0.18, c.cz + c.cd * 0.2, 0.35, 0.35, bnd)) {
        const chair = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), mats.darkMetal);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.04), mats.darkMetal);
        back.position.set(0, 0.24, -0.2);
        chair.add(seat, back);
        chair.position.set(c.cx + c.cw * 0.18, 0.2, c.cz + c.cd * 0.2);
        chair.rotation.set(1.28, 0.6 + idx * 0.5, 0.4);
        root.add(chair);
      }
      if (!c.isWestOuter && idx < 4) {
        const fill = new THREE.PointLight(0xffc988, 2.4, Math.max(c.cw, c.cd) * 1.25, 1.6);
        fill.position.set(c.cx, h - 0.5, c.cz);
        root.add(fill);
      }
    });
  } else if (zoneId === 'Z02') {
    // --- Z02: B1 Dormitory Corridor (X-axis) ---
    // Doors flush along true north (-d/2+0.04) & south (+d/2-0.04) walls, strictly skipping partitions!
    const doorSpacing = 3.2;
    let doorIdx = 0;
    const breachTargetX = scale === 'C' ? -w * 0.125 : 0.8;
    let breachPlaced = false;

    for (let x = -w / 2 + 2.2; x <= w / 2 - 2.2; x += doorSpacing) {
      if (!isClearOfPartitions(x, xPartitions, 1.35)) continue;

      if (!breachPlaced && Math.abs(x - breachTargetX) < doorSpacing * 0.75) {
        breachPlaced = true;
        // 0.7m wall breach gap flush on north wall with rebar & amber Z06 glow
        const breach = new THREE.Group();
        breach.position.set(x, 0, -d / 2 + 0.04);
        const voidBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 1.95, 0.12),
          new THREE.MeshBasicMaterial({ color: 0x050506 }),
        );
        voidBox.position.y = 0.98;
        breach.add(voidBox);
        for (let r = 0; r < 5; r++) {
          const edgeSign = r % 2 === 0 ? -1 : 1;
          const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), mats.rustedMetal);
          rebar.rotation.z = Math.PI / 2 + edgeSign * 0.22;
          rebar.position.set(edgeSign * 0.43, 0.36 + r * 0.36, 0.05);
          breach.add(rebar);
        }
        root.add(breach);
        const bGlow = new THREE.PointLight(0xd99b38, 2.2, 5.5, 1.7);
        bGlow.position.set(x, 1.2, -d / 2 + 0.45);
        root.add(bGlow);
      } else {
        const northDoor = createDoorAssembly(mats, {
          style: doorIdx === 0 ? 'olive' : 'steel',
          hasBlankPlaque: true,
          ajarAngle: doorIdx === 2 ? -0.42 : 0,
        });
        northDoor.position.set(x, 0, -d / 2 + 0.05);
        root.add(northDoor);
      }

      const southDoor = createDoorAssembly(mats, { style: 'steel', hasBlankPlaque: true });
      southDoor.rotation.y = Math.PI;
      southDoor.position.set(x, 0, d / 2 - 0.05);
      root.add(southDoor);
      doorIdx++;
    }

    // East outer wall: Open stairwell mouth to Z03 + red emergency glow
    const stairMouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.25, Math.min(1.85, d * 0.6)),
      new THREE.MeshBasicMaterial({ color: 0x0c0a0b }),
    );
    stairMouth.position.set(w / 2 - 0.05, 1.12, 0);
    root.add(stairMouth);
    const stairRed = new THREE.PointLight(0xff3b30, 2.2, 7.5, 1.6);
    stairRed.position.set(w / 2 - 0.8, 2.1, 0);
    root.add(stairRed);

    // Full-length ceiling pipe flush to expanded ceiling `h` & north side
    const mainPipe = createInsulatedPipe(mats, w - 0.5, true);
    mainPipe.position.set(0, h - 0.2, -d / 2 + 0.35);
    root.add(mainPipe);

    // Per-segment T8 lights + wall-side mop cart & extinguisher strictly clear of doors/openings
    cells.forEach((c, idx) => {
      const isLast = idx === cells.length - 1;
      const isFlick = idx === Math.floor(cells.length / 2) - (cells.length > 1 ? 1 : 0);
      addCellCeilingFixture(c, isLast || isFlick, 0xd8eaf5, isFlick, false);
      if (isLast || idx === 0) {
        const pl = new THREE.PointLight(0xd2e7f5, isLast ? 6.2 : 3.8, Math.max(c.cw, d) * 1.15, 1.45);
        pl.position.set(c.cx, h - 0.4, 0);
        root.add(pl);
      }
      const bnd = cellBounds(c, 0.25);
      const extZ = -d / 2 + 0.25;
      if (tracker.tryPlace(c.cx - c.cw * 0.25, extZ, 0.25, 0.25, bnd)) {
        const ext = createFireExtinguisher(mats);
        ext.position.set(c.cx - c.cw * 0.25, 0, extZ);
        root.add(ext);
      }
      const cartZ = d / 2 - 0.45;
      if (tracker.tryPlace(c.cx + c.cw * 0.18, cartZ, 0.4, 0.35, bnd)) {
        const cart = new THREE.Group();
        cart.userData.isSolidObstacle = true;
        cart.userData.colliderHalfSize = [0.3, 0.23];
        const tub = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), mats.hazardYellow);
        tub.position.y = 0.24;
        const mopStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 6), mats.woodWorn);
        mopStick.position.set(0.1, 0.72, 0);
        mopStick.rotation.z = -0.22;
        cart.add(tub, mopStick);
        cart.position.set(c.cx + c.cw * 0.18, 0, cartZ);
        addContactShadow(cart, mats, 0.72, 0.6, 0.48);
        root.add(cart);
      }
    });

    // Loop 2+ subtle distant faceless silhouette flash in far end
    corridorSilhouette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 1.62, 8),
      new THREE.MeshBasicMaterial({ color: 0xd8dce0, transparent: true, opacity: 0.0 }),
    );
    corridorSilhouette.position.set(w / 2 - 3.2, 0.82, 0.08);
    root.add(corridorSilhouette);
  } else if (zoneId === 'Z03') {
    // --- Z03: B1→B0 Switchback Stairwell (100% parametric to w, d, h — zero floating stairs/doors!) ---
    const flightW = Math.min(2.2, Math.max(1.5, w * 0.34));
    const landingD = Math.min(2.6, d * 0.26);
    const topLandingD = Math.min(2.2, d * 0.22);
    const stairRun = Math.max(2.6, d - landingD - topLandingD - 0.6);
    const topH = Math.max(3.6, h - 2.25);
    const midH = topH * 0.5;
    const stepCount = 12;
    const stepRise = midH / stepCount;
    const stepDepth = stairRun / stepCount;

    const westX = -flightW * 0.56;
    const eastX = flightW * 0.56;
    const flightStartZ = d / 2 - topLandingD - 0.3;

    // Flight 1 (west, ascending north)
    for (let i = 0; i < stepCount; i++) {
      const sz = flightStartZ - (i + 0.5) * stepDepth;
      const sy = (i + 0.5) * stepRise;
      const step = new THREE.Mesh(new THREE.BoxGeometry(flightW, stepRise, stepDepth + 0.04), mats.concrete);
      step.position.set(westX, sy, sz);
      step.receiveShadow = true;
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(flightW - 0.02, 0.018, 0.045), mats.hazardYellow);
      nosing.position.set(westX, sy + stepRise / 2 + 0.008, sz + stepDepth / 2 - 0.02);
      root.add(step, nosing);
    }

    // Mid landing flush against north outer wall (-d/2)
    const midLanding = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.22, landingD), mats.terrazzoFloor);
    midLanding.position.set(0, midH - 0.11, -d / 2 + landingD / 2);
    midLanding.receiveShadow = true;
    root.add(midLanding);

    // Flight 2 (east, ascending south from mid landing to upper landing)
    for (let i = 0; i < stepCount; i++) {
      const sz = -d / 2 + landingD + (i + 0.5) * stepDepth;
      const sy = midH + (i + 0.5) * stepRise;
      const step = new THREE.Mesh(new THREE.BoxGeometry(flightW, stepRise, stepDepth + 0.04), mats.concrete);
      step.position.set(eastX, sy, sz);
      step.receiveShadow = true;
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(flightW - 0.02, 0.018, 0.045), mats.hazardYellow);
      nosing.position.set(eastX, sy + stepRise / 2 + 0.008, sz - stepDepth / 2 + 0.02);
      root.add(step, nosing);
    }

    // Upper landing flush against south outer wall (+d/2) + B0 Steel Door flush on south wall
    const topLanding = new THREE.Mesh(new THREE.BoxGeometry(flightW + 0.4, 0.22, topLandingD), mats.terrazzoFloor);
    topLanding.position.set(eastX, topH - 0.11, d / 2 - topLandingD / 2);
    root.add(topLanding);

    const topDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0xdff0ff });
    topDoor.rotation.y = Math.PI;
    topDoor.position.set(eastX, topH, d / 2 - 0.06);
    root.add(topDoor);

    // Exact handrails matching flight slope
    const slopeLen = Math.hypot(stairRun, midH);
    const slopeAngle = Math.atan2(midH, stairRun);
    const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, slopeLen, 8), mats.rustedMetal);
    rail1.position.set(-0.08, midH * 0.5 + 0.9, (flightStartZ + (-d / 2 + landingD)) / 2);
    rail1.rotation.x = Math.PI / 2 - slopeAngle;
    const rail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, slopeLen, 8), mats.rustedMetal);
    rail2.position.set(0.08, midH * 1.5 + 0.9, (flightStartZ + (-d / 2 + landingD)) / 2);
    rail2.rotation.x = Math.PI / 2 + slopeAngle;
    root.add(rail1, rail2);

    // North outer wall mid-landing fixtures: distribution box, red emergency lamp, up-arrow
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.16), mats.darkMetal);
    box.position.set(-w * 0.22, midH + 1.2, -d / 2 + 0.09);
    const redLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 2.2 }),
    );
    redLamp.position.set(w * 0.16, midH + 1.55, -d / 2 + 0.08);
    const arrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.015), mats.darkMetal);
    arrowStem.position.set(0, midH + 1.0, -d / 2 + 0.02);
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 3), mats.darkMetal);
    arrowHead.position.set(0, midH + 1.4, -d / 2 + 0.02);
    root.add(box, redLamp, arrowStem, arrowHead);

    // Side structural mezzanine columns in B/C so wider stairwell atrium reads architecturally rich
    if (w > 5.5) {
      for (const sx of [-w / 2 + 0.55, w / 2 - 0.55]) {
        for (const sz of [-d * 0.25, d * 0.25]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.32), mats.concrete);
          col.position.set(sx, h / 2, sz);
          root.add(col);
        }
      }
    }

    const redLight = new THREE.PointLight(0xff3b30, 5.2, Math.max(w, d) * 1.1, 1.5);
    redLight.position.set(w * 0.16, midH + 1.35, -d / 2 + 0.65);
    const topCold = new THREE.SpotLight(0xd9eeff, 9.0, Math.max(w, d) * 1.6, Math.PI / 3.2, 0.5, 1.35);
    topCold.position.set(eastX, topH + 1.4, d / 2 - 0.5);
    topCold.target.position.set(0, midH, -d / 2 + landingD);
    root.add(redLight, topCold, topCold.target);
    animatedLights.push({ light: redLight, base: 5.0, freq: 2.2, phase: 0 });
  } else if (zoneId === 'Z04') {
    // --- Z04: B0 Ground Lobby ---
    // North outer wall: Black granite stele + dead flower bouquet flush to north wall
    const northSpine = cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const stele = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.35, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.28, metalness: 0.22 }),
    );
    stele.position.set(northSpine.cx, 1.18, -d / 2 + 0.24);
    const bouquet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 7), mats.leatherOld);
    bouquet.position.set(northSpine.cx, 0.14, -d / 2 + 0.62);
    bouquet.rotation.x = 1.35;
    root.add(stele, bouquet);
    tracker.reserve(northSpine.cx, -d / 2 + 0.65, 1.0, 0.8);

    // East outer wall: Welded-shut exit gate flush on east wall + rusted 3-arm turnstile in front
    const eastCell = cells.find((c) => c.isEastOuter && c.isSouthOuter) ?? cells[cells.length - 1];
    const gateZ = eastCell.cz;
    const weldedGate = createDoorAssembly(mats, { style: 'welded', width: 2.2, height: 2.6 });
    weldedGate.rotation.y = -Math.PI / 2;
    weldedGate.position.set(w / 2 - 0.08, 0, gateZ);
    root.add(weldedGate);
    tracker.reserve(w / 2 - 0.8, gateZ, 0.9, 1.4);

    const turnstile = new THREE.Group();
    turnstile.userData.isSolidObstacle = true;
    turnstile.userData.colliderHalfSize = [0.22, 0.45];
    turnstile.position.set(w / 2 - 2.6, 0, gateZ);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.85), mats.rustedMetal);
    post.position.y = 0.475;
    turnstile.add(post);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), mats.oldMirror);
      arm.position.set(0.25, 0.78, 0);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = (i * Math.PI * 2) / 3;
      turnstile.add(arm);
    }
    addContactShadow(turnstile, mats, 0.9, 1.1, 0.5);
    root.add(turnstile);
    tracker.reserve(w / 2 - 2.6, gateZ, 0.7, 0.8);

    // West outer wall: Jammed half-open stainless elevator doors flush on west wall
    const westCell = cells.find((c) => c.isWestOuter && c.isSouthOuter) ?? cells[0];
    const elev = new THREE.Group();
    elev.position.set(-w / 2 + 0.08, 0, westCell.cz);
    elev.rotation.y = Math.PI / 2;
    const elevVoid = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.25, 0.16), new THREE.MeshBasicMaterial({ color: 0x040506 }));
    elevVoid.position.y = 1.12;
    const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.2, 0.06), mats.oldMirror);
    leafL.position.set(-0.56, 1.1, 0.08);
    const leafR = leafL.clone();
    leafR.position.x = 0.56;
    elev.add(elevVoid, leafL, leafR);
    root.add(elev);
    tracker.reserve(-w / 2 + 0.7, westCell.cz, 0.8, 1.1);

    // Reception counter in near spine cell (never overlapping partitions!)
    const mainCell = cells.find((c) => c.isSouthOuter && c.isSpine) ?? cells[0];
    const counter = new THREE.Group();
    counter.userData.isSolidObstacle = true;
    counter.userData.colliderHalfSize = [1.6, 0.45];
    counter.position.set(mainCell.cx, 0, mainCell.cz);
    const deskBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.85), mats.concrete);
    deskBody.position.y = 0.525;
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.08, 0.96), mats.fabricPale);
    deskTop.position.y = 1.09;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.04), mats.glassJar);
    screen.position.set(0, 1.48, -0.25);
    const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), mats.paper);
    ledger.position.set(0.65, 1.14, 0.14);
    const phone = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.18), mats.darkMetal);
    phone.position.set(-0.75, 1.16, 0.12);
    counter.add(deskBody, deskTop, screen, ledger, phone);
    addContactShadow(counter, mats, 3.6, 1.3, 0.55);
    if (tracker.tryPlace(mainCell.cx, mainCell.cz, 1.8, 0.7, cellBounds(mainCell, 0.4))) {
      root.add(counter);
    }

    // Ceiling ducts + emergency T8s + clean waiting benches / extinguishers per cell
    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, idx % 2 === 0, 0xd4e6e2, false, false);
      if (idx % 2 === 0 || c.isSpine) {
        const pl = new THREE.PointLight(0xd2e6e4, 5.2, Math.max(c.cw, c.cd) * 1.35, 1.45);
        pl.position.set(c.cx, h - 0.5, c.cz);
        root.add(pl);
      }
      const bnd = cellBounds(c, 0.55);
      if (tracker.tryPlace(c.cx - c.cw * 0.25, c.cz - c.cd * 0.25, 0.9, 0.4, bnd)) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.52), mats.woodWorn);
        bench.userData.isSolidObstacle = true;
        bench.userData.colliderHalfSize = [0.8, 0.28];
        bench.position.set(c.cx - c.cw * 0.25, 0.225, c.cz - c.cd * 0.25);
        root.add(bench);
      }
      if (tracker.tryPlace(c.cx + c.cw * 0.3, c.cz + c.cd * 0.28, 0.3, 0.3, bnd)) {
        const ext = createFireExtinguisher(mats);
        ext.position.set(c.cx + c.cw * 0.3, 0, c.cz + c.cd * 0.28);
        root.add(ext);
      }
    });
  } else if (zoneId === 'Z05') {
    // --- Z05: B0 Welcome Corridor / Lamp Gallery (X-axis) ---
    let idx = 0;
    for (let x = -w / 2 + 2.6; x <= w / 2 - 2.6; x += 3.6) {
      if (!isClearOfPartitions(x, xPartitions, 1.6)) continue;
      const zSide = idx % 2 === 0 ? -d / 2 + 0.08 : d / 2 - 0.08;
      // Display lightbox flush on north/south wall
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.96, 0.14), mats.darkMetal);
      box.position.set(x, 1.6, zSide);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.82), mats.glassBlock);
      face.position.set(x, 1.6, zSide + (zSide < 0 ? 0.08 : -0.08));
      if (zSide > 0) face.rotation.y = Math.PI;
      root.add(box, face);

      // Every 3rd bay: specimen vitrine flush against opposite wall
      if (idx % 3 === 1) {
        const vitZ = zSide < 0 ? d / 2 - 0.24 : -d / 2 + 0.24;
        const vit = new THREE.Group();
        vit.userData.isSolidObstacle = true;
        vit.userData.colliderHalfSize = [0.72, 0.26];
        vit.position.set(x, 0, vitZ);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.44), mats.darkMetal);
        plinth.position.y = 0.45;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.95, 0.4), mats.glassJar);
        glass.position.y = 1.38;
        vit.add(plinth, glass);
        for (let j = -1; j <= 1; j++) {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 10), mats.amberPlastic);
          jar.position.set(j * 0.36, 1.12, 0);
          vit.add(jar);
        }
        root.add(vit);
      }
      idx++;
    }

    // East outer wall: welded-shut door + 2 empty crates
    const welded = createDoorAssembly(mats, { style: 'welded' });
    welded.rotation.y = -Math.PI / 2;
    welded.position.set(w / 2 - 0.05, 0, 0);
    root.add(welded);

    for (const [dx, dz] of [
      [-1.1, d / 2 - 0.42],
      [-1.6, -d / 2 + 0.42],
    ]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.44), mats.woodWorn);
      crate.position.set(w / 2 + dx, 0.19, dz);
      crate.rotation.y = 0.3;
      root.add(crate);
    }

    // Ceiling pendant lamps along centerline anchored to true ceiling `h` — ONLY last lit warm white
    const lampCount = Math.max(6, Math.round(w / 4.2));
    for (let i = 0; i < lampCount; i++) {
      const px = -w / 2 + 2.0 + (i / (lampCount - 1)) * (w - 4.0);
      if (!isClearOfPartitions(px, xPartitions, 0.8)) continue;
      const drop = 0.55 + (i % 3) * 0.12;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, drop, 6), mats.darkMetal);
      cord.position.set(px, h - drop / 2, 0);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 10, 1, true), mats.darkMetal);
      shade.position.set(px, h - drop, 0);
      const lit = i === lampCount - 1;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: lit ? 0xffe8c2 : 0x383a3c }),
      );
      bulb.position.set(px, h - drop - 0.06, 0);
      root.add(cord, shade, bulb);
    }

    const warmEnd = new THREE.PointLight(0xffddb0, 8.2, Math.max(18, w * 0.45), 1.35);
    warmEnd.position.set(w / 2 - 2.4, h - 0.8, 0);
    const nearFill = new THREE.PointLight(0x8aa199, 2.2, Math.max(12, w * 0.35), 1.6);
    nearFill.position.set(-w / 2 + 2.5, h - 0.8, 0);
    root.add(warmEnd, nearFill);
    animatedLights.push({ light: warmEnd, base: 8.0, freq: 3.4, phase: 0 });
  } else if (zoneId === 'Z06') {
    // --- Z06: Maintenance Shaft (X-axis tight corridor) ---
    // North outer wall: 3 full-length lagged steam pipes flush on north wall
    for (const py of [0.85, 1.45, 2.05]) {
      const p = createInsulatedPipe(mats, w - 0.4, py === 1.45);
      p.position.set(0, py, -d / 2 + 0.14);
      root.add(p);
    }
    // South outer wall: coiled cable rings skipping partitions
    for (let x = -w / 2 + 1.5; x <= w / 2 - 1.5; x += 2.2) {
      if (!isClearOfPartitions(x, xPartitions, 0.8)) continue;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), mats.darkMetal);
      coil.position.set(x, 1.32, d / 2 - 0.06);
      root.add(coil);
    }
    // East outer wall: vertical rusted ladder descending into dark shaft well
    const shaftWell = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 4.2, Math.min(1.15, d - 0.1)),
      new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.95, side: THREE.BackSide }),
    );
    shaftWell.position.set(w / 2 - 0.65, -2.1, 0);
    root.add(shaftWell);

    const ladder = new THREE.Group();
    ladder.position.set(w / 2 - 0.62, 0, -0.44);
    for (const lz of [-0.14, 0.14]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, h + 3.8, 8), mats.rustedMetal);
      rail.position.set(0, (h - 3.8) / 2, lz);
      ladder.add(rail);
    }
    for (let ry = -3.6; ry <= h - 0.25; ry += 0.32) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), mats.rustedMetal);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(0, ry, 0);
      ladder.add(rung);
    }
    root.add(ladder);

    // Amber caged work lamps anchored to true ceiling `h` per segment
    cells.forEach((c, idx) => {
      const cage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 0.22, 8),
        new THREE.MeshStandardMaterial({ color: 0xffc663, emissive: 0xffaa33, emissiveIntensity: 2.4 }),
      );
      cage.position.set(c.cx, h - 0.32, 0);
      root.add(cage);
      if (idx % 2 === 0 || cells.length <= 2) {
        const wl = new THREE.PointLight(0xffb547, 4.8, Math.max(c.cw, 5.5) * 1.2, 1.6);
        wl.position.set(c.cx, h - 0.45, 0);
        root.add(wl);
      }
    });
    const b2Glow = new THREE.PointLight(0x88b59f, 2.6, 6.5, 1.5);
    b2Glow.position.set(w / 2 - 0.7, -3.0, 0);
    root.add(b2Glow);

    const mist = createFloatingDust(mats, { minX: -w * 0.46, maxX: w * 0.46, minY: 0.05, maxY: 0.55, minZ: -d * 0.4, maxZ: d * 0.4 }, 65, 6061, {
      isMist: true,
      size: 1.25,
      opacity: 0.22,
    });
    root.add(mist);
    mistClouds.push(mist);
  } else if (zoneId === 'Z07') {
    // --- Z07: B2 Archive Main Hall (2x4 grid A1..D2 in C, B1/B2 in B, unified in A) ---
    // East outer wall: Heavy 6-digit alloy blast door flush on east wall
    const eastDoorCell = cells.find((c) => c.code === 'D1') ?? cells.find((c) => c.isEastOuter && c.isSouthOuter) ?? cells[0];
    const blastDoor = createDoorAssembly(mats, { style: 'blast', width: 1.55, height: 2.35, slitColor: 0x3a6b5f });
    blastDoor.rotation.y = -Math.PI / 2;
    blastDoor.position.set(w / 2 - 0.08, 0, eastDoorCell.cz);
    root.add(blastDoor);
    tracker.reserve(w / 2 - 1.1, eastDoorCell.cz, 1.2, 1.2);

    const greenDoorL = new THREE.PointLight(0x3a6b5f, 4.8, 10, 1.5);
    greenDoorL.position.set(w / 2 - 1.2, 1.6, eastDoorCell.cz);
    root.add(greenDoorL);

    // North outer wall: Half-open acoustic wooden door to Z09 listening room (in C2 for C, B2 for B, center-north for A)
    const listenCell = cells.find((c) => c.code === 'C2') ?? cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const northDoor = createDoorAssembly(mats, { style: 'wooden', ajarAngle: -0.55, slitColor: 0x45b887 });
    northDoor.position.set(listenCell.cx, 0, -d / 2 + 0.06);
    root.add(northDoor);
    tracker.reserve(listenCell.cx, -d / 2 + 1.1, 1.1, 1.2);

    const listenGreen = new THREE.PointLight(0x45b887, 4.2, 9.5, 1.55);
    listenGreen.position.set(listenCell.cx, 1.5, -d / 2 + 1.0);
    root.add(listenGreen);

    // West outer wall: Red/Blue/Yellow horizontal zone tapes + stopped 11:47 clock flush on west wall
    const clockCell = cells.find((c) => c.code === 'A2') ?? cells.find((c) => c.isWestOuter && c.isNorthOuter) ?? cells[0];
    const tapeColors = [0x8b3e38, 0x3d5a73, 0x9c843c];
    tapeColors.forEach((col, i) => {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.14, d - 1.2),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }),
      );
      band.position.set(-w / 2 + 0.02, 1.45 + i * 0.22, 0);
      root.add(band);
    });

    const clockGroup = new THREE.Group();
    clockGroup.position.set(-w / 2 + 0.06, 2.55, clockCell.cz);
    clockGroup.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 16), mats.darkMetal);
    rim.rotation.x = Math.PI / 2;
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.23, 16), mats.fabricPale);
    dial.position.z = 0.035;
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.01), mats.darkMetal);
    hourHand.position.set(-0.02, 0.05, 0.045);
    hourHand.rotation.z = 0.24;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.19, 0.01), mats.darkMetal);
    minHand.position.set(-0.07, 0.03, 0.05);
    minHand.rotation.z = 1.28;
    clockGroup.add(rim, dial, hourHand, minHand);
    root.add(clockGroup);

    // Keypad console (in C1 for C, near east blast door in A/B)
    const keypadCell = cells.find((c) => c.code === 'C1') ?? eastDoorCell;
    const kpX = scale === 'C' ? keypadCell.cx : w / 2 - 2.6;
    const kpZ = scale === 'C' ? keypadCell.cz : eastDoorCell.cz + 1.6;
    if (tracker.tryPlace(kpX, kpZ, 0.85, 0.75, cellBounds(keypadCell, 0.5))) {
      const kp = createConsoleDesk(mats, 'keypad');
      kp.position.set(kpX, 0, kpZ);
      kp.rotation.y = -Math.PI / 2;
      root.add(kp);
    }

    // Reserve clean spine walkway (1.8m wide down spineX) so main corridor stays readable & unobstructed
    tracker.reserve(spineX, 0, 1.15, d / 2 - 0.5);

    // Scale C Z07/C-B2 special landmark: 2.2m steel hiding locker (Z08 relocated inside B2 side!)
    const b2Cell = cells.find((c) => c.code === 'B2');
    if (scale === 'C' && b2Cell) {
      const lx = b2Cell.xMax - 0.52;
      const lz = b2Cell.cz - 2.2;
      if (tracker.tryPlace(lx, lz, 0.5, 0.6, cellBounds(b2Cell, 0.1))) {
        const locker = createHidingLocker(mats);
        locker.position.set(lx, 0, lz);
        locker.rotation.y = -Math.PI / 2;
        root.add(locker);
      }
    }

    // Populate clean non-overlapping archive cabinet rows inside every cell!
    cells.forEach((c, cIdx) => {
      const isFlick = cIdx === 1 || (cells.length === 1 && cIdx === 0);
      addCellCeilingFixture(c, cIdx % 2 === 0 || c.isSpine, 0xd4e6ee, isFlick, true);
      if (c.isSpine || cIdx % 2 === 0) {
        const pl = new THREE.PointLight(0xcbe2ed, c.isSpine ? 6.2 : 4.2, Math.max(c.cw, c.cd) * 1.2, 1.45);
        pl.position.set(c.cx, h - 0.45, c.cz);
        root.add(pl);
      }

      const bnd = cellBounds(c, 0.75);
      const stepX = 3.2;
      const stepZ = 3.6;
      let cabIdx = 0;
      for (let x = c.xMin + 1.8; x <= c.xMax - 1.8; x += stepX) {
        for (let z = c.zMin + 2.0; z <= c.zMax - 2.0; z += stepZ) {
          if (tracker.tryPlace(x, z, 0.85, 0.65, bnd)) {
            const cab = createArchiveCabinet(mats, {
              initialOpen: cabIdx % 5 === 2,
              seed: 1700 + cIdx * 41 + cabIdx * 11,
            });
            cab.position.set(x, 0, z);
            root.add(cab);
            cabIdx++;
          }
        }
      }

      // Extinguisher near outer corner
      if (tracker.tryPlace(c.xMax - 0.65, c.zMin + 0.65, 0.3, 0.3, cellBounds(c, 0.25))) {
        const ext = createFireExtinguisher(mats);
        ext.position.set(c.xMax - 0.65, 0, c.zMin + 0.65);
        root.add(ext);
      }
    });
  } else if (zoneId === 'Z08') {
    // --- Z08: B2 Narrow Aisle Between Cabinets & Hiding Locker (Z-axis) ---
    // Archive cabinets backed flush against West (-w/2 + 0.34) and East (+w/2 - 0.34) outer walls!
    let rowIdx = 0;
    let lockerPlaced = false;
    for (let z = -d / 2 + 1.2; z <= d / 2 - 1.2; z += 1.45) {
      if (!isClearOfPartitions(z, zPartitions, 1.15)) continue;

      const leftCab = createArchiveCabinet(mats, {
        initialOpen: rowIdx % 5 === 2,
        seed: 1800 + rowIdx * 17,
      });
      leftCab.rotation.y = Math.PI / 2;
      leftCab.position.set(-w / 2 + 0.34, 0, z);
      root.add(leftCab);

      if (!lockerPlaced && rowIdx === 2) {
        lockerPlaced = true;
        const locker = createHidingLocker(mats);
        locker.rotation.y = -Math.PI / 2;
        locker.position.set(w / 2 - 0.42, 0, z);
        root.add(locker);
      } else {
        const rightCab = createArchiveCabinet(mats, {
          initialOpen: false,
          seed: 1850 + rowIdx * 23,
        });
        rightCab.rotation.y = -Math.PI / 2;
        rightCab.position.set(w / 2 - 0.34, 0, z);
        root.add(rightCab);
      }
      rowIdx++;
    }

    // North outer wall: faded chalk outline flush on north wall + cool far light sliver
    const chalkMat = new THREE.LineBasicMaterial({ color: 0xb5b4ac, transparent: true, opacity: 0.45 });
    const chalkPts = [
      new THREE.Vector3(0, 1.55, -d / 2 + 0.03),
      new THREE.Vector3(-0.22, 1.28, -d / 2 + 0.03),
      new THREE.Vector3(-0.28, 0.42, -d / 2 + 0.03),
      new THREE.Vector3(0.28, 0.42, -d / 2 + 0.03),
      new THREE.Vector3(0.22, 1.28, -d / 2 + 0.03),
      new THREE.Vector3(0, 1.55, -d / 2 + 0.03),
    ];
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(chalkPts), chalkMat));

    const farSlit = new THREE.SpotLight(0xd4e8f5, 8.0, Math.max(14, d * 0.7), Math.PI / 3.8, 0.5, 1.35);
    farSlit.position.set(0.2, h - 0.3, -d / 2 + 0.6);
    farSlit.target.position.set(0, 0.4, 0);
    root.add(farSlit, farSlit.target);

    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, false, 0xd4e8f5, false, false);
      if (idx % 2 === 0) {
        const dim = new THREE.PointLight(0x3a6b5f, 1.8, Math.max(c.cd, 8), 1.6);
        dim.position.set(0, h - 0.45, c.cz);
        root.add(dim);
      }
    });
  } else if (zoneId === 'Z09') {
    // --- Z09: B2 Listening Room ---
    // North outer wall: Steel console + 8 spinning reel-to-reel tape machines flush against north wall
    const northCell = cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const bankW = Math.min(5.2, northCell.cw - 0.8);
    const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(bankW, 0.78, 0.72), mats.darkMetal);
    consoleBase.position.set(northCell.cx, 0.39, -d / 2 + 0.42);
    root.add(consoleBase);
    tracker.reserve(northCell.cx, -d / 2 + 0.6, bankW / 2 + 0.2, 0.65);

    const colsR = bankW >= 4.8 ? 4 : 3;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < colsR; col++) {
        const { group: rGroup, reels } = createReelToReel(mats);
        const rx = northCell.cx + (col - (colsR - 1) / 2) * 1.25;
        rGroup.position.set(rx, 0.78 + row * 0.82, -d / 2 + 0.36);
        root.add(rGroup);
        animatedReels.push(...reels);
      }
    }

    // East outer wall: Cochlea spiral diagram flush on acoustic foam east wall
    const eastCell = cells.find((c) => c.isEastOuter && c.isNorthOuter) ?? cells[cells.length - 1];
    const cochlea = new THREE.Group();
    cochlea.position.set(w / 2 - 0.04, 1.55, eastCell.cz);
    cochlea.rotation.y = -Math.PI / 2;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.03), mats.paper);
    const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 18, Math.PI * 1.65), mats.darkMetal);
    spiral.position.z = 0.02;
    const innerSpiral = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 14, Math.PI * 1.5), mats.darkMetal);
    innerSpiral.position.set(0.03, 0, 0.02);
    cochlea.add(frame, spiral, innerSpiral);
    root.add(cochlea);

    // South outer wall: Fogged observation window + half-open wooden door flush on south wall
    const southCell = cells.find((c) => c.isSouthOuter && c.isSpine) ?? cells[0];
    const winW = Math.min(3.0, southCell.cw * 0.45);
    const obsWin = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.35, 0.09), mats.glassBlock);
    obsWin.position.set(southCell.cx + southCell.cw * 0.16, 1.55, d / 2 - 0.05);
    const doorX = THREE.MathUtils.clamp(southCell.cx - southCell.cw * 0.25, southCell.xMin + 0.9, southCell.xMax - 0.9);
    const door = createDoorAssembly(mats, { style: 'wooden', ajarAngle: 0.35 });
    door.rotation.y = Math.PI;
    door.position.set(doorX, 0, d / 2 - 0.05);
    root.add(obsWin, door);
    tracker.reserve(doorX, d / 2 - 0.85, 0.85, 0.9);

    // West outer wall: Oscilloscope desk + green screen + 3 directional mic stands flush on west wall
    const westCell = cells.find((c) => c.isWestOuter && c.isSouthOuter) ?? cells[0];
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.78, 2.8), mats.darkMetal);
    desk.position.set(-w / 2 + 0.46, 0.39, westCell.cz);
    const osc = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), mats.darkMetal);
    osc.position.set(-w / 2 + 0.46, 1.0, westCell.cz);
    const oscScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshBasicMaterial({ color: 0x45d18c }));
    oscScreen.rotation.y = Math.PI / 2;
    oscScreen.position.set(-w / 2 + 0.74, 1.04, westCell.cz);
    root.add(desk, osc, oscScreen);
    tracker.reserve(-w / 2 + 0.7, westCell.cz, 0.7, 1.6);

    for (let m = 0; m < 3; m++) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.45, 6), mats.darkMetal);
      stand.position.set(-w / 2 + 1.4, 0.725, westCell.cz - 0.75 + m * 0.75);
      const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.11, 4, 8), mats.rustedMetal);
      mic.rotation.z = Math.PI / 2;
      mic.position.set(-w / 2 + 1.48, 1.45, westCell.cz - 0.75 + m * 0.75);
      root.add(stand, mic);
    }

    // Secondary sub-rooms get clean auxiliary tape desks + split green/warm lighting
    cells.forEach((c, idx) => {
      const isGreen = c.isNorthOuter || idx % 2 === 0;
      const pl = new THREE.PointLight(isGreen ? 0x42c985 : 0xffb85c, isGreen ? 5.2 : 4.0, Math.max(c.cw, c.cd) * 1.4, 1.5);
      pl.position.set(c.cx, h - 0.55, c.cz);
      root.add(pl);
      if (isGreen) animatedLights.push({ light: pl, base: 5.0, freq: 4.0, phase: idx });

      if (c !== northCell && tracker.tryPlace(c.cx, c.zMin + 0.65, 0.9, 0.55, cellBounds(c, 0.25))) {
        const subDesk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 0.72), mats.darkMetal);
        subDesk.position.set(c.cx, 0.39, c.zMin + 0.65);
        const { group: rG, reels } = createReelToReel(mats);
        rG.position.set(c.cx, 0.78, c.zMin + 0.65);
        root.add(subDesk, rG);
        animatedReels.push(...reels);
      }
    });
  } else if (zoneId === 'Z10') {
    // --- Z10: B2→B3 Cage Freight Lift & Shaft ---
    // North shaft head: 2.4 x 2.0m steel cage car + full-height rails & ropes reaching exact `h`
    const carZ = -d / 2 + 1.45;
    const car = new THREE.Group();
    car.position.set(0, 0, carZ);
    const carFloor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 2.0), mats.steelBlast);
    carFloor.position.y = 0.04;
    const carBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.55, 0.08), mats.steelBlast);
    carBack.position.set(0, 1.3, -1.0);
    const carLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 2.0), mats.steelBlast);
    carLeft.position.set(-1.2, 1.3, 0);
    const carRight = carLeft.clone();
    carRight.position.x = 1.2;
    const carRoof = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.1, 2.04), mats.darkMetal);
    carRoof.position.set(0, 2.6, 0);
    car.add(carFloor, carBack, carLeft, carRight, carRoof);
    for (let i = 0; i < 6; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.45, 0.035), mats.rustedMetal);
      bar.position.set(-1.05 + i * 0.19, 1.28, 1.0);
      car.add(bar);
    }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    bulb.position.set(0, 2.42, 0);
    car.add(bulb);
    root.add(car);
    tracker.reserve(0, carZ + 0.8, 1.7, 2.2);

    // Shaft guide rails & cables spanning full height `h`
    for (const gx of [-1.45, 1.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 1.5, 0.1), mats.rustedMetal);
      rail.position.set(gx, (h - 1.5) / 2 + 0.5, -d / 2 + 0.25);
      root.add(rail);
    }
    for (const rx of [-0.25, 0.25]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, h, 6), mats.darkMetal);
      rope.position.set(rx, h / 2, carZ);
      root.add(rope);
    }

    const carWarm = new THREE.PointLight(0xffb84d, 6.8, 12, 1.45);
    carWarm.position.set(0, 2.25, carZ);
    const deepRed = new THREE.PointLight(0xff3b30, 4.2, 10, 1.5);
    deepRed.position.set(0, 0.6, carZ - 0.8);
    root.add(carWarm, deepRed);
    animatedLights.push({ light: carWarm, base: 6.6, freq: 5.2, phase: 0 });

    // Freight apron cells: crates, toolboxes, extinguishers flush along walls
    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, idx === 0, 0xffd27a, false, true);
      const bnd = cellBounds(c, 0.35);
      if (tracker.tryPlace(c.xMin + 0.55, c.cz, 0.35, 0.35, bnd)) {
        const ext = createFireExtinguisher(mats);
        ext.position.set(c.xMin + 0.55, 0, c.cz);
        root.add(ext);
      }
      if (tracker.tryPlace(c.xMax - 0.6, c.cz + 0.6, 0.45, 0.45, bnd)) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.56), mats.woodWorn);
        crate.position.set(c.xMax - 0.6, 0.24, c.cz + 0.6);
        root.add(crate);
      }
    });
  } else if (zoneId === 'Z11') {
    // --- Z11: B3 Surveillance Corridor (X-axis up to 120 x 12 x 4.4m in C) ---
    // Continuous horizontal dark metal conduits flush on true north & south walls (above door lintels)
    for (const zs of [-1, 1]) {
      const conduit = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.08, 0.08), mats.darkMetal);
      conduit.position.set(0, 2.48, zs * (d / 2 - 0.05));
      root.add(conduit);
    }

    // Ceiling cable tray flush to expanded `h`
    const tray = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.08, 0.56), mats.darkMetal);
    tray.position.set(0, h - 0.24, 0);
    root.add(tray);

    // Z13 side acoustic steel door flush on NORTH outer wall (in C1 for Scale C, center for A/B)
    const z13Cell = cells.find((c) => c.code === 'C1') ?? cells[Math.floor(cells.length / 2)];
    const z13DoorX = z13Cell.cx;
    const sideDoor = createDoorAssembly(mats, { style: 'steel', slitColor: 0x8cc0e8 });
    sideDoor.position.set(z13DoorX, 0, -d / 2 + 0.05);
    root.add(sideDoor);

    // Far east twin airlock door to Z14 flush on EAST outer wall
    const endAirlock = createDoorAssembly(mats, { style: 'airlock', width: 1.45, height: 2.25 });
    endAirlock.rotation.y = -Math.PI / 2;
    endAirlock.position.set(w / 2 - 0.06, 0, 0);
    root.add(endAirlock);

    // Per segment: repeating giant 0.5m wall eyeballs flush on true north/south walls + 2 dark alcoves per segment!
    cells.forEach((c, idx) => {
      const eyeOffsets = scale === 'A' ? [-0.36, -0.12, 0.12, 0.36] : [-0.28, 0.28];
      eyeOffsets.forEach((frac, eIdx) => {
        const ex = c.cx + c.cw * frac;
        if (!isClearOfPartitions(ex, xPartitions, 1.5)) return;

        // Avoid overlapping the Z13 side door on north wall
        if (Math.abs(ex - z13DoorX) > 1.8) {
          const nEye = createWallEyeball(mats, 1);
          nEye.group.position.set(ex, 2.2, -d / 2 + 0.05);
          root.add(nEye.group);
          animatedEyeballs.push({ eyeBall: nEye.eyeBall, phase: idx * 1.4 + eIdx * 0.9 });
        }

        const sEye = createWallEyeball(mats, -1);
        sEye.group.position.set(ex, 2.2, d / 2 - 0.05);
        root.add(sEye.group);
        animatedEyeballs.push({ eyeBall: sEye.eyeBall, phase: idx * 1.4 + eIdx * 0.9 + 1.6 });
      });

      // 2 dark alcove recesses per segment flush on south outer wall
      for (const aFrac of [-0.24, 0.24]) {
        const ax = c.cx + c.cw * aFrac;
        if (!isClearOfPartitions(ax, xPartitions, 1.6)) continue;
        const alcove = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 2.45, 0.14),
          new THREE.MeshBasicMaterial({ color: 0x050608 }),
        );
        alcove.position.set(ax, 1.22, d / 2 - 0.05);
        root.add(alcove);
      }

      addCellCeilingFixture(c, idx % 2 === 0, 0xaad4f5, false, false);
      const blueL = new THREE.PointLight(0x9bc8eb, 6.2, Math.max(c.cw, d) * 1.25, 1.4);
      blueL.position.set(c.cx, h - 0.7, 0);
      root.add(blueL);
    });
  } else if (zoneId === 'Z12') {
    // --- Z12: B3 Dark Alcove (Open North Face onto Illuminated B3 Corridor!) ---
    // East outer wall: Opened breaker box + swung metal lid flush on east wall
    const eastCell = cells.find((c) => c.isEastOuter && c.isNorthOuter) ?? cells[0];
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.44), mats.darkMetal);
    box.position.set(w / 2 - 0.08, 1.38, eastCell.cz);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.44), mats.rustedMetal);
    lid.position.set(w / 2 - 0.34, 1.38, eastCell.cz + 0.34);
    lid.rotation.y = -0.85;
    root.add(box, lid);

    // 30cm hard-edge blue-white light band slicing across open north entrance floor
    z12Band = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.1, 0.55),
      new THREE.MeshBasicMaterial({
        color: 0xaad6f7,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    z12Band.rotation.x = -Math.PI / 2;
    z12Band.position.set(0, 0.015, -d / 2 + 0.3);
    root.add(z12Band);

    // Sweeping corridor spotlight outside the open north alcove mouth
    z12SweepSpot = new THREE.SpotLight(0xaad4f5, 11.0, Math.max(12, d * 2.5), Math.PI / 4.2, 0.16, 1.35);
    z12SweepSpot.position.set(-1.5, Math.max(h, 3.0), -d / 2 - 2.2);
    z12SweepSpot.target.position.set(0, 0, -d / 2 + 0.35);
    root.add(z12SweepSpot, z12SweepSpot.target);

    // Extinguishers & rusted steel tool cases neatly in alcove corners
    cells.forEach((c) => {
      const bnd = cellBounds(c, 0.22);
      if (tracker.tryPlace(c.xMin + 0.35, c.zMax - 0.35, 0.25, 0.25, bnd)) {
        const ext = createFireExtinguisher(mats);
        ext.position.set(c.xMin + 0.35, 0, c.zMax - 0.35);
        root.add(ext);
      }
      if (tracker.tryPlace(c.xMax - 0.4, c.zMax - 0.38, 0.32, 0.25, bnd)) {
        const tc = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), mats.rustedMetal);
        tc.position.set(c.xMax - 0.4, 0.11, c.zMax - 0.38);
        tc.rotation.y = 0.22;
        root.add(tc);
      }
    });
  } else if (zoneId === 'Z13') {
    // --- Z13: B3 Monitoring Centre ---
    const beigeMat = new THREE.MeshStandardMaterial({ color: 0xa69d88, roughness: 0.72, metalness: 0.1 });
    const offScreenMat = new THREE.MeshStandardMaterial({ color: 0x12161a, roughness: 0.25, metalness: 0.2 });

    // West outer wall cells: 4x3 CRT monitor rack flush against west wall + operator console & chairs
    const westCells = cells.filter((c) => c.isWestOuter);
    westCells.forEach((wc, wcIdx) => {
      const rackZ = wc.cz;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const idx = row * 4 + col;
          const crt = new THREE.Group();
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.72), beigeMat);
          const isCorridor = idx === 5 || idx === 6;
          const isStatic = idx === 1 || idx === 4 || idx === 7 || idx === 9 || idx === 10;
          const sMat = isCorridor ? mats.crtCorridor : isStatic ? mats.crtStatic : offScreenMat;
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), sMat);
          screen.rotation.y = Math.PI / 2;
          screen.position.x = 0.276;
          crt.add(box, screen);
          crt.position.set(-w / 2 + 0.45, 1.05 + row * 0.64, rackZ - 1.35 + col * 0.9);
          root.add(crt);
          if (isStatic) crtStaticScreens.push(screen);
        }
      }
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.76, 4.2), mats.darkMetal);
      desk.position.set(-w / 2 + 1.6, 0.38, rackZ);
      root.add(desk);
      tracker.reserve(-w / 2 + 1.5, rackZ, 1.4, 2.3);

      for (let ch = 0; ch < 3; ch++) {
        const cx = -w / 2 + 2.65;
        const cz = rackZ - 1.2 + ch * 1.2;
        if (tracker.tryPlace(cx, cz, 0.4, 0.4, cellBounds(wc, 0.2))) {
          const chair = new THREE.Group();
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.26, 0.42, 6), mats.darkMetal);
          base.position.y = 0.21;
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), mats.leatherOld);
          seat.position.y = 0.44;
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.44), mats.leatherOld);
          back.position.set(0.22, 0.68, 0);
          chair.add(base, seat, back);
          chair.position.set(cx, 0, cz);
          chair.rotation.y = (ch - 1) * 0.35;
          root.add(chair);
        }
      }

      const crtGlow = new THREE.PointLight(0x8bc2eb, wcIdx === 0 ? 6.4 : 4.4, Math.max(wc.cw, wc.cd) * 1.4, 1.45);
      crtGlow.position.set(-w / 2 + 1.8, 1.65, rackZ);
      root.add(crtGlow);
      animatedLights.push({ light: crtGlow, base: crtGlow.intensity, freq: 14, phase: wcIdx });
    });

    // North outer wall: Acoustic steel door + hollowed camera lens flush on north wall
    const northCell = cells.find((c) => c.isNorthOuter && c.isEastOuter) ?? cells[cells.length - 1];
    const door = createDoorAssembly(mats, { style: 'steel', slitColor: 0x99c6e8 });
    door.position.set(northCell.cx, 0, -d / 2 + 0.05);
    const hollowLens = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 8, 14), mats.darkMetal);
    hollowLens.position.set(northCell.cx + 1.0, 1.55, -d / 2 + 0.14);
    root.add(door, hollowLens);
    tracker.reserve(northCell.cx, -d / 2 + 0.8, 0.9, 0.9);

    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, idx % 2 === 0, 0xbcd8ed, false, false);
      if (!c.isWestOuter) {
        const dim = new THREE.PointLight(0x9ab3c7, 2.8, Math.max(c.cw, c.cd) * 1.3, 1.6);
        dim.position.set(c.cx, h - 0.4, c.cz);
        root.add(dim);
      }
    });
  } else if (zoneId === 'Z14') {
    // --- Z14: B3→B4 Double Airlock Transition Chamber ---
    // North outer wall: Inner heavy airlock door flush on north wall
    const northCell = cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const innerDoor = createDoorAssembly(mats, { style: 'airlock', width: 1.35, height: 2.2 });
    innerDoor.position.set(northCell.cx, 0, -d / 2 + 0.06);
    root.add(innerDoor);
    tracker.reserve(northCell.cx, -d / 2 + 0.8, 1.0, 0.9);

    // South outer wall: Outer heavy airlock door flush on south wall
    const southCell = cells.find((c) => c.isSouthOuter && c.isSpine) ?? cells[0];
    const outerDoor = createDoorAssembly(mats, { style: 'airlock', width: 1.35, height: 2.2 });
    outerDoor.rotation.y = Math.PI;
    outerDoor.position.set(southCell.cx, 0, d / 2 - 0.06);
    root.add(outerDoor);
    tracker.reserve(southCell.cx, d / 2 - 0.8, 1.0, 0.9);

    // East & West outer walls: 6 mist ring nozzles + drooping protective suit + extinguisher flush on outer walls
    for (const side of [-1, 1]) {
      for (let z = -d / 2 + 1.1; z <= d / 2 - 1.1; z += 1.4) {
        if (!isClearOfPartitions(z, zPartitions, 0.7)) continue;
        const nozzle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), mats.oldMirror);
        nozzle.rotation.y = Math.PI / 2;
        nozzle.position.set(side * (w / 2 - 0.06), 1.35, z);
        root.add(nozzle);
      }
    }
    const suit = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 8), mats.hazardYellow);
    suit.position.set(w / 2 - 0.22, 1.25, southCell.cz);
    const ext = createFireExtinguisher(mats);
    ext.position.set(-w / 2 + 0.26, 0, southCell.cz);
    root.add(suit, ext);

    // Per-cell hazard frame, ceiling lamp & ground-hugging white sterilization mist
    cells.forEach((c) => {
      const frameStrip = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.96, 4), mats.hazardYellow);
      frameStrip.rotation.x = -Math.PI / 2;
      frameStrip.rotation.z = Math.PI / 4;
      frameStrip.position.set(c.cx, 0.015, c.cz);
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.16, 10),
        new THREE.MeshBasicMaterial({ color: 0xe3f2f0 }),
      );
      lamp.position.set(c.cx, h - 0.12, c.cz);
      const key = new THREE.PointLight(0xd9efec, 5.4, Math.max(c.cw, c.cd) * 1.45, 1.4);
      key.position.set(c.cx, h - 0.35, c.cz);
      root.add(frameStrip, lamp, key);
    });

    const mist = createFloatingDust(mats, { minX: -w * 0.42, maxX: w * 0.42, minY: 0.08, maxY: 0.85, minZ: -d * 0.42, maxZ: d * 0.42 }, 120, 1414, {
      isMist: true,
      size: 1.5,
      opacity: 0.4,
      color: 0xdbe6e3,
    });
    root.add(mist);
    mistClouds.push(mist);
  } else if (zoneId === 'Z15') {
    // --- Z15: B4 Reagent Store Main Hall (2x4 grid in C, B1/B2 in B, unified in A) ---
    // East outer wall: 2 stainless sliding doors (to Z16 prep room & Z17 cold store) flush on east outer wall
    const eastNorth = cells.find((c) => c.isEastOuter && c.isNorthOuter) ?? cells[0];
    const eastSouth = cells.find((c) => c.isEastOuter && c.isSouthOuter) ?? cells[0];
    const prepZ = eastNorth === eastSouth ? -2.8 : eastNorth.cz;
    const coldZ = eastNorth === eastSouth ? 2.8 : eastSouth.cz;

    const slidePrep = createDoorAssembly(mats, { style: 'sliding', width: 1.4, height: 2.2, slitColor: 0x8ce0c4 });
    slidePrep.rotation.y = -Math.PI / 2;
    slidePrep.position.set(w / 2 - 0.06, 0, prepZ);
    const slideCold = createDoorAssembly(mats, { style: 'sliding', width: 1.4, height: 2.2, slitColor: 0x62b4eb });
    slideCold.rotation.y = -Math.PI / 2;
    slideCold.position.set(w / 2 - 0.06, 0, coldZ);
    root.add(slidePrep, slideCold);
    tracker.reserve(w / 2 - 1.0, prepZ, 1.1, 1.1);
    tracker.reserve(w / 2 - 1.0, coldZ, 1.1, 1.1);

    // Reserve central spine walkway
    tracker.reserve(spineX, 0, 1.2, d / 2 - 0.5);

    // Per-cell reagent shelving rows, odour-masking mist machines, ducts & T8 lamps
    cells.forEach((c, cIdx) => {
      const isFlick = cIdx === 1 || cells.length === 1;
      addCellCeilingFixture(c, true, 0xd8f0ea, isFlick, false);
      const duct = new THREE.Mesh(new THREE.BoxGeometry(c.cw - 0.8, 0.42, 0.62), mats.darkMetal);
      duct.position.set(c.cx, h - 0.28, c.cz);
      root.add(duct);

      if (c.isSpine || cIdx % 2 === 0) {
        const pl = new THREE.PointLight(0xd4ede8, 6.2, Math.max(c.cw, c.cd) * 1.25, 1.45);
        pl.position.set(c.cx, h - 0.5, c.cz);
        root.add(pl);
      }

      // Odour-masking mist machine + knee-high white mist cloud in open pocket
      const bnd = cellBounds(c, 0.7);
      if (tracker.tryPlace(c.cx, c.cz, 0.65, 0.65, bnd)) {
        const machine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.42), mats.darkMetal);
        machine.position.set(c.cx, 0.18, c.cz);
        const plaqueStand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, 0.04), mats.hazardYellow);
        plaqueStand.position.set(c.cx + 0.52, 0.375, c.cz + 0.32);
        root.add(machine, plaqueStand);
        const cloud = createFloatingDust(
          mats,
          { minX: c.cx - 1.8, maxX: c.cx + 1.8, minY: 0.05, maxY: 0.48, minZ: c.cz - 1.6, maxZ: c.cz + 1.6 },
          45,
          1520 + cIdx,
          { isMist: true, size: 1.75, opacity: 0.38, color: 0xdae8e3 },
        );
        root.add(cloud);
        mistClouds.push(cloud);
      }

      // Cleanly spaced rows of 4-tier steel reagent shelves (2.0m along Z x 0.6m along X)
      let shelfIdx = 0;
      for (let x = c.xMin + 1.8; x <= c.xMax - 1.8; x += 2.8) {
        for (let z = c.zMin + 2.2; z <= c.zMax - 2.2; z += 3.8) {
          if (tracker.tryPlace(x, z, 0.65, 1.2, bnd)) {
            const shelf = createReagentShelf(mats, 1500 + cIdx * 37 + shelfIdx * 13);
            shelf.rotation.y = Math.PI / 2;
            shelf.position.set(x, 0, z);
            root.add(shelf);
            shelfIdx++;
          }
        }
      }
    });

    const coldGreen = new THREE.PointLight(0x4cb894, 4.4, 11, 1.5);
    coldGreen.position.set(w / 2 - 1.2, 2.0, coldZ);
    root.add(coldGreen);
  } else if (zoneId === 'Z16') {
    // --- Z16: B4 Compounding Room ---
    // North outer wall: Fume hood flush on north wall
    const northCell = cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const hood = new THREE.Group();
    hood.userData.isSolidObstacle = true;
    hood.userData.colliderHalfSize = [1.12, 0.48];
    hood.position.set(northCell.cx, 0, -d / 2 + 0.48);
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.88, 0.88), mats.darkMetal);
    baseCab.position.y = 0.44;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 0.88), mats.steelBlast);
    sideL.position.set(-1.05, 1.7, 0);
    const sideR = sideL.clone();
    sideR.position.x = 1.05;
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.88), mats.steelBlast);
    hoodTop.position.set(0, 2.38, 0);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 0.03), mats.glassJar);
    sash.position.set(0, 1.85, 0.42);
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.glassJar);
    flask.position.set(-0.35, 1.08, 0);
    const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10), mats.amberPlastic);
    receiver.position.set(0.45, 1.02, 0);
    hood.add(baseCab, sideL, sideR, hoodTop, sash, flask, receiver);
    addContactShadow(hood, mats, 2.4, 1.1, 0.5);
    root.add(hood);
    tracker.reserve(northCell.cx, -d / 2 + 0.7, 1.35, 0.8);

    // East outer wall: Stainless lab bench flush on east wall
    const eastCell = cells.find((c) => c.isEastOuter && c.isSouthOuter) ?? cells[0];
    const benchLen = Math.min(3.8, eastCell.cd - 1.2);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.84, benchLen), mats.oldMirror);
    bench.position.set(w / 2 - 0.45, 0.42, eastCell.cz);
    const centrifuge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.26, 12), mats.fabricPale);
    centrifuge.position.set(w / 2 - 0.45, 0.97, eastCell.cz - 0.8);
    const balance = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), mats.darkMetal);
    balance.position.set(w / 2 - 0.45, 0.97, eastCell.cz + 0.1);
    root.add(bench, centrifuge, balance);
    tracker.reserve(w / 2 - 0.65, eastCell.cz, 0.75, benchLen / 2 + 0.25);

    // South outer wall: Half-wiped whiteboard + stainless sink flush on south wall
    const southCell = cells.find((c) => c.isSouthOuter && c.isWestOuter) ?? cells[0];
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 0.05), mats.darkMetal);
    boardFrame.position.set(southCell.cx + 0.6, 1.55, d / 2 - 0.04);
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.98), mats.paper);
    boardFace.rotation.y = Math.PI;
    boardFace.position.set(southCell.cx + 0.6, 1.55, d / 2 - 0.07);
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.82, 0.6), mats.oldMirror);
    sink.position.set(southCell.xMin + 1.0, 0.41, d / 2 - 0.34);
    root.add(boardFrame, boardFace, sink);
    tracker.reserve(southCell.xMin + 1.0, d / 2 - 0.45, 0.6, 0.5);

    // West outer wall: Sliding door + yellow apron flush on west wall
    const westCell = cells.find((c) => c.isWestOuter && c.isNorthOuter) ?? cells[0];
    const slide = createDoorAssembly(mats, { style: 'sliding', width: 1.35, height: 2.15 });
    slide.rotation.y = Math.PI / 2;
    slide.position.set(-w / 2 + 0.06, 0, westCell.cz);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.48), mats.hazardYellow);
    apron.position.set(-w / 2 + 0.05, 1.25, westCell.cz - 1.3);
    root.add(slide, apron);
    tracker.reserve(-w / 2 + 0.85, westCell.cz, 0.9, 1.0);

    // Sub-room shelves & greenish 4500K lighting
    cells.forEach((c, idx) => {
      addCellCeilingFixture(c, true, 0xb8f0dd, false, false);
      const pl = new THREE.PointLight(0xb8f0dd, 5.2, Math.max(c.cw, c.cd) * 1.4, 1.45);
      pl.position.set(c.cx, h - 0.45, c.cz);
      root.add(pl);
      const bnd = cellBounds(c, 0.65);
      if (tracker.tryPlace(c.cx - c.cw * 0.2, c.cz, 0.6, 1.15, bnd)) {
        const shelf = createReagentShelf(mats, 1616 + idx * 19);
        shelf.rotation.y = Math.PI / 2;
        shelf.position.set(c.cx - c.cw * 0.2, 0, c.cz);
        root.add(shelf);
      }
    });
  } else if (zoneId === 'Z17') {
    // --- Z17: B4 Cold Store & Fog Room ---
    // Rear hydraulic lift platform in far north bay (with 4 chains reaching exact ceiling `h`!)
    const liftCell = cells.find((c) => c.isNorthOuter && c.isSpine) ?? cells[cells.length - 1];
    const liftZ = -d / 2 + Math.min(2.2, liftCell.cd * 0.38);
    const lift = new THREE.Group();
    lift.position.set(liftCell.cx, 0, liftZ);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 2.0), mats.steelBlast);
    deck.position.y = 0.07;
    const redFrame = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.56, 4),
      new THREE.MeshBasicMaterial({ color: 0xc2342d, side: THREE.DoubleSide }),
    );
    redFrame.rotation.x = -Math.PI / 2;
    redFrame.rotation.z = Math.PI / 4;
    redFrame.position.y = 0.015;
    lift.add(deck, redFrame);
    for (const cx of [-1.02, 1.02]) {
      for (const cz of [-0.92, 0.92]) {
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h - 0.06, 6), mats.rustedMetal);
        chain.position.set(cx, h / 2, cz);
        lift.add(chain);
      }
    }
    root.add(lift);
    tracker.reserve(liftCell.cx, liftZ, 1.45, 1.45);

    // North ceiling edge icicles flush to true ceiling `h` & north wall
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbce6ff,
      roughness: 0.14,
      metalness: 0.15,
      transparent: true,
      opacity: 0.72,
    });
    const iceCount = Math.min(36, Math.floor(w * 2.2));
    for (let i = 0; i < iceCount; i++) {
      const ix = -w / 2 + 0.5 + (i / Math.max(1, iceCount - 1)) * (w - 1.0);
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.28 + (i % 4) * 0.08, 6), iceMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, h - 0.18, -d / 2 + 0.14);
      root.add(icicle);
    }

    // Per-cell cold blue LED strips, wall-aligned amber drums & metal sample crates
    cells.forEach((c) => {
      const stripLen = Math.max(2.0, c.cw * 0.68);
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(stripLen, 0.05, 0.12), new THREE.MeshBasicMaterial({ color: 0x73c9ff }));
      ledStrip.position.set(c.cx, h - 0.06, c.cz);
      const blueKey = new THREE.PointLight(0x5eb8f7, 6.4, Math.max(c.cw, c.cd) * 1.45, 1.4);
      blueKey.position.set(c.cx, h - 0.35, c.cz);
      root.add(ledStrip, blueKey);

      const bnd = cellBounds(c, 0.35);
      for (let z = c.zMin + 1.0; z <= c.zMax - 1.0; z += 1.35) {
        if (c.isWestOuter && tracker.tryPlace(-w / 2 + 0.55, z, 0.34, 0.34, bnd)) {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.65, 10), mats.amberPlastic);
          drum.position.set(-w / 2 + 0.55, 0.325, z);
          root.add(drum);
        }
        if (c.isEastOuter && tracker.tryPlace(w / 2 - 0.6, z, 0.42, 0.4, bnd)) {
          const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.58), mats.darkMetal);
          crate.position.set(w / 2 - 0.6, 0.26, z);
          root.add(crate);
        }
      }
    });

    const shaftRed = new THREE.PointLight(0xff3b30, 2.0, 6.5, 1.6);
    shaftRed.position.set(liftCell.cx, 0.45, liftZ);
    root.add(shaftRed);

    const coldMist = createFloatingDust(mats, { minX: -w * 0.45, maxX: w * 0.45, minY: 0.08, maxY: 0.68, minZ: -d * 0.45, maxZ: d * 0.45 }, 140, 1717, {
      isMist: true,
      size: 1.75,
      opacity: 0.4,
      color: 0xbce3ff,
    });
    root.add(coldMist);
    mistClouds.push(coldMist);
  } else if (zoneId === 'Z18') {
    // --- Z18: B5 Core Chamber (6m Central Floor Mouth safely centered in A or B2 — NEVER sliced by partitions!) ---
    const mouthCell = scale === 'A' ? cells[0] : cells.find((c) => c.code === 'B2') ?? cells[cells.length - 1];
    const mx = mouthCell.cx;
    const mz = mouthCell.cz;

    const { group: mouthGroup, jawRing: jr } = createFloorMouth(mats);
    mouthGroup.position.set(mx, 0, mz);
    root.add(mouthGroup);
    jawRing = jr;
    tracker.reserve(mx, mz, 5.4, 5.4);

    // Overhead broken surgical lamp anchored to exact expanded ceiling `h` directly over mouth
    const surgArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), mats.rustedMetal);
    surgArm.position.set(mx + 0.4, h - 1.1, mz - 0.6);
    surgArm.rotation.z = 0.22;
    const surgHead = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 12), mats.darkMetal);
    surgHead.position.set(mx + 0.65, h - 2.1, mz - 0.6);
    surgHead.rotation.z = 0.35;
    root.add(surgArm, surgHead);

    // 3 wrecked consoles in a clean triangle around the 6m mouth (strictly outside 5.4m ring!)
    const consoleRadius = Math.min(7.2, Math.min(mouthCell.cw, mouthCell.cd) * 0.36);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.4;
      const cx = mx + Math.cos(ang) * consoleRadius;
      const cz = mz + Math.sin(ang) * consoleRadius;
      if (tracker.tryPlace(cx, cz, 0.95, 0.85, cellBounds(mouthCell, 0.6))) {
        const cDesk = createConsoleDesk(mats, 'wrecked');
        cDesk.position.set(cx, 0, cz);
        cDesk.rotation.y = -ang - Math.PI / 2;
        root.add(cDesk);
      }
    }

    // East outer wall: Heavy hydraulic gate with glowing green progress strip flush on east wall
    const gateCell = cells.find((c) => c.code === 'D1') ?? cells.find((c) => c.isEastOuter && c.isNorthOuter) ?? cells[0];
    const gateGroup = new THREE.Group();
    gateGroup.position.set(w / 2 - 0.14, 0, gateCell.cz);
    gateGroup.rotation.y = -Math.PI / 2;
    const gateLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.24), mats.steelBlast);
    gateLeaf.position.y = 1.8;
    const frameStrip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.32), mats.hazardYellow);
    frameStrip.position.y = 3.72;
    const progressStrip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0x4bc79a }));
    progressStrip.position.y = 3.35;
    for (const px of [-1.85, 1.85]) {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 10), mats.darkMetal);
      piston.position.set(px, 1.9, 0.18);
      gateGroup.add(piston);
    }
    gateGroup.add(gateLeaf, frameStrip, progressStrip);
    root.add(gateGroup);
    tracker.reserve(w / 2 - 1.2, gateCell.cz, 1.3, 2.2);

    // Red uplight from floor mouth + murky green fill at east hydraulic gate
    const redUp = new THREE.PointLight(0xff3b30, 10.5, Math.max(mouthCell.cw, mouthCell.cd) * 1.4, 1.3);
    redUp.position.set(mx, 1.4, mz);
    const gateGreen = new THREE.PointLight(0x3a6b5f, 7.2, 18, 1.4);
    gateGreen.position.set(w / 2 - 2.2, 2.6, gateCell.cz);
    root.add(redUp, gateGreen);
    animatedLights.push({ light: redUp, base: 10.0, freq: 1.4, phase: 0 });

    // Peripheral sub-cells get wrecked consoles, dropped stretchers & dim crimson ambient fill
    cells.forEach((c, idx) => {
      if (c === mouthCell) return;
      const bnd = cellBounds(c, 0.8);
      if (tracker.tryPlace(c.cx, c.cz, 0.95, 0.85, bnd)) {
        const wDesk = createConsoleDesk(mats, 'wrecked');
        wDesk.position.set(c.cx, 0, c.cz);
        wDesk.rotation.y = idx * 1.2;
        root.add(wDesk);
      }
      if (tracker.tryPlace(c.cx - 2.2, c.cz + 1.8, 1.1, 0.6, bnd)) {
        const stretcher = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.68), mats.fabricPale);
        stretcher.position.set(c.cx - 2.2, 0.14, c.cz + 1.8);
        stretcher.rotation.set(0.14, 0.45, 0.1);
        root.add(stretcher);
      }
      if (idx % 2 === 0 || c.isSpine) {
        const dimRed = new THREE.PointLight(0xd93a32, 4.8, Math.max(c.cw, c.cd) * 1.35, 1.45);
        dimRed.position.set(c.cx, h - 1.2, c.cz);
        root.add(dimRed);
      }
    });
  } else if (zoneId === 'Z19') {
    // --- Z19: Final Chase Corridor (X-axis up to 240 x 12.8 x 4.6m in C) ---
    // Alternating cracked mirror panels flush on true north & south walls, skipping partitions
    for (let x = -w / 2 + 5; x <= w / 2 - 5; x += 8) {
      if (!isClearOfPartitions(x, xPartitions, 1.9)) continue;
      for (const side of [-1, 1]) {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.06), mats.oldMirror);
        mirror.position.set(x, 1.5, side * (d / 2 - 0.04));
        root.add(mirror);
      }
    }

    // Animated red emergency chase light strips flush to ceiling `h`
    const stripCount = Math.min(32, Math.max(14, Math.floor(w / 5.5)));
    for (let i = 0; i < stripCount; i++) {
      const lx = -w / 2 + 3.0 + (i / (stripCount - 1)) * (w - 6.0);
      if (!isClearOfPartitions(lx, xPartitions, 0.8)) continue;
      const mat = new THREE.MeshBasicMaterial({ color: i < stripCount / 2 ? 0xff3b30 : 0x5c1814 });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.28), mat);
      strip.position.set(lx, h - 0.1, 0);
      root.add(strip);
      chaseStrips.push(strip);
    }

    // Far east terminal + white glowing stone arch doorway to Z20 flush on EAST outer wall
    const terminal = createConsoleDesk(mats, 'terminal');
    terminal.rotation.y = -Math.PI / 2;
    terminal.position.set(w / 2 - 2.6, 0, -0.35);
    const archGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.6), new THREE.MeshBasicMaterial({ color: 0xeaece8 }));
    archGlow.rotation.y = -Math.PI / 2;
    archGlow.position.set(w / 2 - 0.04, 1.3, 0);
    archGlow.userData.isPortalOccluder = true;
    root.add(terminal, archGlow);
    tracker.reserve(w / 2 - 2.2, 0, 2.4, 1.6);

    // Toppled obstacle cabinets strictly placed off-center & clear of openings
    let obsIdx = 0;
    for (let ox = -w / 2 + 8; ox <= w / 2 - 8; ox += 11) {
      const oz = (obsIdx % 2 === 0 ? -1 : 1) * Math.min(d * 0.3, 2.2);
      if (tracker.tryPlace(ox, oz, 0.85, 0.65)) {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.72), obsIdx % 2 === 0 ? mats.darkMetal : mats.rustedMetal);
        cab.position.set(ox, 0.34, oz);
        cab.rotation.set(0.16, obsIdx * 0.45, obsIdx % 2 === 0 ? 0.3 : -0.22);
        root.add(cab);
      }
      obsIdx++;
    }

    // Balanced red sequence lights + far white arch glow
    const redLightCount = 5;
    for (let i = 0; i < redLightCount; i++) {
      const rl = new THREE.PointLight(0xff3b30, 6.2 - i * 0.6, Math.max(24, w * 0.3), 1.45);
      rl.position.set(-w / 2 + (w * (i + 0.5)) / redLightCount, h - 0.6, 0);
      root.add(rl);
    }
    const endWhite = new THREE.PointLight(0xedf2ee, 6.5, 16, 1.45);
    endWhite.position.set(w / 2 - 2.0, 2.2, 0);
    root.add(endWhite);

    const steam = createFloatingDust(mats, { minX: -w * 0.45, maxX: w * 0.45, minY: 0.15, maxY: 1.65, minZ: -d * 0.4, maxZ: d * 0.4 }, 160, 1919, {
      isMist: true,
      size: 1.8,
      opacity: 0.34,
      color: 0xe6d4d2,
    });
    root.add(steam);
    mistClouds.push(steam);
  } else if (zoneId === 'Z20') {
    // --- Z20: Octagonal Final Room (100% bounded inside flat-to-flat octagon!) ---
    const apothem = w / 2;

    // South outer flat wall: Stone arch doorway frame flush on south wall (+apothem), strictly within flat face width
    const archX = scale === 'C' ? apothem * 0.25 : 0;
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.35), mats.concrete);
    archLeft.position.set(archX - 0.95, 1.2, apothem - 0.16);
    const archRight = archLeft.clone();
    archRight.position.x = archX + 0.95;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.35, 0.35), mats.concrete);
    archTop.position.set(archX, 2.55, apothem - 0.16);
    root.add(archLeft, archRight, archTop);

    // Central white stone slab + neatly folded white dress + wooden side table + exact-height white volumetric cone
    const slabX = scale === 'C' ? apothem * 0.25 : 0;
    const slabZ = scale === 'A' ? 0 : -apothem * 0.45;

    const slab = new THREE.Group();
    slab.userData.isSolidObstacle = true;
    slab.userData.colliderHalfSize = [0.6, 1.1];
    slab.position.set(slabX, 0, slabZ);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 2.15), mats.fabricPale);
    plinth.position.y = 0.36;
    const matPad = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 1.98), mats.paper);
    matPad.position.y = 0.75;
    const dressMat = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.9 });
    const dress = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 1.12), dressMat);
    dress.position.set(0, 0.83, 0.05);
    const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.12), dressMat);
    sleeveL.position.set(-0.08, 0.9, -0.08);
    sleeveL.rotation.y = 0.48;
    const sleeveR = sleeveL.clone();
    sleeveR.position.set(0.08, 0.91, -0.06);
    sleeveR.rotation.y = -0.48;
    slab.add(plinth, matPad, dress, sleeveL, sleeveR);
    addContactShadow(slab, mats, 1.65, 2.55, 0.6);
    root.add(slab);

    const table = new THREE.Group();
    table.userData.isSolidObstacle = true;
    table.userData.colliderHalfSize = [0.3, 0.3];
    table.position.set(slabX + 1.08, 0, slabZ - 0.2);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.55), mats.woodWorn);
    tTop.position.y = 0.64;
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.64, 8), mats.woodWorn);
    tLeg.position.y = 0.32;
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.18), mats.paper);
    note.position.set(-0.08, 0.67, 0.05);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.09, 8), mats.fabricPale);
    candle.position.set(0.14, 0.71, -0.1);
    candleFlame = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    candleFlame.position.set(0.14, 0.78, -0.1);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.1, 10), mats.glassJar);
    glass.position.set(0.1, 0.71, 0.14);
    table.add(tTop, tLeg, note, candle, candleFlame, glass);
    addContactShadow(table, mats, 0.75, 0.75, 0.45);
    root.add(table);

    // Overhead volumetric white cone spanning exact ceiling height `h`
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, h - 0.1, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf4f4f0,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    cone.position.set(slabX, h / 2, slabZ);
    const lampRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 12), mats.darkMetal);
    lampRing.position.set(slabX, h - 0.12, slabZ);
    root.add(cone, lampRing);

    const topSpot = new THREE.SpotLight(0xf6f6f0, 17.0, h * 2.4, Math.PI / 5.5, 0.4, 1.3);
    topSpot.position.set(slabX, h - 0.15, slabZ);
    topSpot.target.position.set(slabX, 0.4, slabZ);
    candleLight = new THREE.PointLight(0xffb85c, 1.4, 3.8, 1.7);
    candleLight.position.set(slabX + 1.22, 0.85, slabZ - 0.3);
    root.add(topSpot, topSpot.target, candleLight);

    if (scale !== 'A') {
      const entryFill = new THREE.PointLight(0xd4d4d0, 2.2, apothem * 1.4, 1.6);
      entryFill.position.set(archX, h - 0.8, apothem * 0.45);
      root.add(entryFill);
    }
  } else if (zoneId === 'Z21') {
    // --- Z21: Corridor of Mirrors — Loop 5 (Z-axis corridor) ---
    const silMat = new THREE.MeshStandardMaterial({
      color: 0x9fa3a8,
      roughness: 0.85,
      metalness: 0.1,
      transparent: true,
      opacity: 0.46,
    });

    // Full-height mirror frames + brass inlay + faceless silhouettes flush on true east & west outer walls!
    let mIdx = 0;
    for (let z = -d / 2 + 2.6; z <= d / 2 - 2.0; z += 2.6) {
      if (!isClearOfPartitions(z, zPartitions, 0.9)) continue;
      for (const side of [-1, 1]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.12), mats.darkMetal);
        mullion.position.set(side * (w / 2 - 0.03), h / 2, z);
        const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, h, 0.025), mats.brassMetal);
        goldTrim.position.set(side * (w / 2 - 0.04), h / 2, z);
        root.add(mullion, goldTrim);
      }

      if (mIdx % 2 === 0 && z > -d / 2 + 4.5) {
        const side = mIdx % 4 === 0 ? -1 : 1;
        const sil = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 1.18, 8), silMat);
        torso.position.y = 0.82;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), silMat);
        head.position.y = 1.56;
        sil.add(torso, head);
        sil.position.set(side * (w / 2 - 0.24), 0, z);
        sil.rotation.y = side * 0.35;
        root.add(sil);
        mirrorSilhouettes.push(sil);
      }
      mIdx++;
    }

    // Far north outer wall: Choice Double Door flush on north wall + 4 weathered stone sensory sculptures flanking it!
    const choiceDoor = createDoorAssembly(mats, {
      style: 'doubleChoice',
      width: 1.85,
      height: 2.55,
      slitColor: 0xd9c79c,
    });
    choiceDoor.position.set(0, 0, -d / 2 + 0.08);
    root.add(choiceDoor);

    const kinds: ('ear' | 'eye' | 'nose' | 'mouth')[] = ['ear', 'eye', 'nose', 'mouth'];
    const scX = Math.min(w / 2 - 0.65, 1.8);
    const sculpCoords: [number, number][] = [
      [-scX, -d / 2 + 3.0],
      [-scX, -d / 2 + 1.5],
      [scX, -d / 2 + 3.0],
      [scX, -d / 2 + 1.5],
    ];
    kinds.forEach((k, i) => {
      const sc = createSensorySculpture(mats, k);
      sc.position.set(sculpCoords[i][0], 0, sculpCoords[i][1]);
      sc.scale.setScalar(0.95);
      root.add(sc);
    });

    // Dying row of ceiling lamps flush to exact ceiling `h`
    const lampCount = Math.min(20, Math.max(8, Math.floor(d / 3.8)));
    for (let i = 0; i < lampCount; i++) {
      const z = d / 2 - 2.2 - (i / Math.max(1, lampCount - 1)) * (d - 4.4);
      if (!isClearOfPartitions(z, zPartitions, 0.7)) continue;
      const fade = Math.max(0.1, 1 - (i / lampCount) * 0.85);
      const lMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe6dcc4).multiplyScalar(fade) });
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.22), lMat);
      fixture.position.set(0, h - 0.05, z);
      root.add(fixture);
      mirrorLampMats.push(lMat);

      if (i % Math.max(1, Math.floor(lampCount / 5)) === 0) {
        const pl = new THREE.PointLight(0xe6d6b0, 4.6 * fade, Math.max(12, d * 0.3), 1.45);
        pl.position.set(0, h - 0.3, z);
        root.add(pl);
      }
    }

    const endSpot = new THREE.PointLight(0xd9c28f, 5.2, 12, 1.45);
    endSpot.position.set(0, 2.7, -d / 2 + 2.2);
    root.add(endSpot);

    // Dropped earplug easter egg near west wall base
    const earplug = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.024, 4, 6), mats.hazardYellow);
    earplug.position.set(-w / 2 + 0.45, 0.015, d * 0.16);
    earplug.rotation.z = Math.PI / 2;
    root.add(earplug);
  }

  // 5) Instanced micro-clutter scaled cleanly for A (100-160), B (200-280), C (400-600)
  // Clamped safely inside octagonal bounds for Z20, and inside room bounds for all others!
  const clutterScale = zoneId === 'Z20' ? 0.33 : 0.44;
  const clutterCounts =
    scale === 'A'
      ? { papers: 42, rubble: 38, scuffs: 30 }
      : scale === 'B'
        ? { papers: 84, rubble: 76, scuffs: 56 }
        : { papers: 175, rubble: 165, scuffs: 120 };

  if (zoneId !== 'Z21') {
    addInstancedZoneClutter(
      root,
      mats,
      { minX: -w * clutterScale, maxX: w * clutterScale, minZ: -d * clutterScale, maxZ: d * clutterScale },
      scale.charCodeAt(0) * 1000 + zoneId.charCodeAt(2) * 37,
      clutterCounts,
    );
  }

  // Subtle floating dust across expanded volume
  const dustCount = scale === 'A' ? 95 : scale === 'B' ? 130 : 180;
  const dust = createFloatingDust(
    mats,
    { minX: -w * clutterScale, maxX: w * clutterScale, minY: 0.35, maxY: h - 0.35, minZ: -d * clutterScale, maxZ: d * clutterScale },
    dustCount,
    7000 + zoneId.charCodeAt(2),
  );
  root.add(dust);

  // Calibrated fog density so distant sub-areas remain readable through connecting openings
  const scaledFogDensity =
    scale === 'C'
      ? Math.max(0.018, profile.baseFogDensity * 0.52)
      : scale === 'B'
        ? Math.max(0.026, profile.baseFogDensity * 0.72)
        : profile.baseFogDensity * 0.88;

  return {
    group: root,
    backgroundColor: profile.backgroundColor,
    fogColor: profile.fogColor,
    baseFogDensity: scaledFogDensity,
    ambientColor: profile.ambientColor,
    ambientIntensity: profile.ambientIntensity,
    pickables: [],
    animate: (elapsed, delta, loopLevel) => {
      const t = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0;
      const lv = Number.isFinite(loopLevel) ? Math.max(1, loopLevel) : 1;
      const safeDelta = Number.isFinite(delta) && delta > 0 ? delta : 0;
      dust.position.y = Math.sin(t * 0.38) * 0.04;

      for (let i = 0; i < animatedLights.length; i++) {
        const a = animatedLights[i];
        const aPhase = Number.isFinite(a.phase) ? a.phase : 0;
        a.light.intensity = a.base + Math.sin(t * a.freq + aPhase) * 0.24;
      }

      for (let i = 0; i < flickerTubes.length; i++) {
        const ft = flickerTubes[i];
        const on = Math.sin(t * 19.0 + i * 3.1) * Math.sin(t * 6.8 + i) > -0.38;
        ft.light.intensity = on ? 3.8 : 0.3;
        ft.mat.emissiveIntensity = on ? 2.1 : 0.1;
        if (corridorSilhouette && i === 0) {
          const sMat = corridorSilhouette.material as THREE.MeshBasicMaterial;
          sMat.opacity = lv >= 2 && !on && Math.sin(t * 1.9) > 0.72 ? 0.32 : 0.0;
        }
      }

      for (let i = 0; i < animatedEyeballs.length; i++) {
        const eb = animatedEyeballs[i];
        const ebPhase = Number.isFinite(eb.phase) ? eb.phase : 0;
        eb.eyeBall.rotation.y = Math.sin(t * 1.45 + ebPhase) * 0.35;
        eb.eyeBall.rotation.x = Math.cos(t * 0.9 + ebPhase) * 0.12;
      }

      for (let i = 0; i < animatedReels.length; i++) {
        animatedReels[i].rotation.y += safeDelta * (i % 2 === 0 ? 0.85 : 0.62);
      }

      for (let i = 0; i < mistClouds.length; i++) {
        mistClouds[i].position.x = Math.sin(t * 0.55 + i * 1.9) * 0.15;
      }

      if (jawRing) {
        const breath = 1 + Math.sin(t * 1.4) * 0.035;
        jawRing.scale.set(breath, 1 + Math.sin(t * 1.4) * 0.12, breath);
      }

      if (chaseStrips.length > 0) {
        const activeIdx = Math.floor(t * 5.0) % chaseStrips.length;
        for (let i = 0; i < chaseStrips.length; i++) {
          const mat = chaseStrips[i].material as THREE.MeshBasicMaterial;
          const dist = Math.abs(i - activeIdx);
          mat.color.setHex(dist <= 1 ? 0xff4c40 : i < chaseStrips.length / 2 ? 0x8f221d : 0x241212);
        }
      }

      if (candleFlame && candleLight) {
        candleLight.intensity = 1.35 + Math.sin(t * 9.5) * 0.18;
        candleFlame.scale.y = 0.9 + Math.sin(t * 11) * 0.15;
      }

      for (let i = 0; i < mirrorSilhouettes.length; i++) {
        mirrorSilhouettes[i].rotation.z = Math.sin(t * 0.8 - i * 0.3) * 0.035;
      }

      for (let i = 0; i < mirrorLampMats.length; i++) {
        const base = Math.max(0.08, 1 - (i / Math.max(1, mirrorLampMats.length)) * 0.85);
        const wave = 0.85 + Math.sin(t * 1.1 - i * 0.6) * 0.15;
        mirrorLampMats[i].color.setHex(0xe6dcc4).multiplyScalar(base * wave);
      }

      for (let i = 0; i < crtStaticScreens.length; i++) {
        const m = crtStaticScreens[i].material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 0.85 + Math.sin(t * 24 + i * 2) * 0.22;
      }

      if (z12SweepSpot && z12Band) {
        z12SweepSpot.target.position.x = Math.sin(t * 1.1) * Math.min(2.4, w * 0.42);
        z12Band.position.z = -d / 2 + 0.3 + Math.sin(t * 1.1) * 0.12;
      }
    },
  };
}
