import type { ScalePreset, ZoneId } from '../data/laboratoryData';
import { isFixedScaleZone } from '../data/scaleExpansionData';
import type { LabMaterialLibrary } from './materials';
import { buildBlueprintZ00 } from './builders/blueprintBuilder';
import { buildZ01, buildZ02, buildZ03, buildZ04, buildZ05, buildZ06 } from './builders/zonesB0B1';
import { buildZ07, buildZ08, buildZ09, buildZ10, buildZ11, buildZ12, buildZ13 } from './builders/zonesB2B3';
import { buildZ14, buildZ15, buildZ16, buildZ17, buildZ18, buildZ19, buildZ20, buildZ21 } from './builders/zonesB4B5';
import { buildZ22, buildZ23, buildZ24, buildZ25, buildZ26, buildZ27, buildZ28, buildZ29 } from './builders/zonesPuzzle';
import { buildZ30, buildZ31, buildZ32 } from './builders/zonesModelPack';
import { buildZ35, buildZ38, buildZ40, buildZ43 } from './builders/zonesHorrorPack';
import type { BuiltZoneResult } from './builders/types';
import { buildExpandedZoneScene } from './scaleExpander';
import { applyZoneDetailDressing } from './detailDressing';
import { applyZoneEnhancements } from './enhancements';
import { registerArchiveCabinets } from './archiveCabinets';
import { registerCassettePlayers } from './cassettePlayers';
import type { QualityPreset } from './qualityConfig';

/**
 * Registry slot for zone builders. The slot signature lists the two optional
 * parameters explicitly: `quality` (QualityPreset) for the fixed-scale and
 * model / horror builders, and `reducedMotion` only for Z07/Z11/Z15/Z18.
 * Z03/Z04 and the blueprint Z00 builder take a scale preset instead and are
 * called by name directly, so they do not go through this record slot.
 */
type ZoneBuilder = (mats: LabMaterialLibrary, quality?: QualityPreset, reducedMotion?: boolean) => BuiltZoneResult;

/** Zone ids routed through the BUILDERS slot; the direct-call scale-preset
 * builders (Z00 blueprint, Z03, Z04) are excluded from this record. */
type SlotZoneId = Exclude<ZoneId, 'Z00' | 'Z03' | 'Z04'>;

const BUILDERS: Record<SlotZoneId, ZoneBuilder> = {
  Z01: buildZ01,
  Z02: buildZ02,
  Z05: buildZ05,
  Z06: buildZ06,
  Z07: buildZ07,
  Z08: buildZ08,
  Z09: buildZ09,
  Z10: buildZ10,
  Z11: buildZ11,
  Z12: buildZ12,
  Z13: buildZ13,
  Z14: buildZ14,
  Z15: buildZ15,
  Z16: buildZ16,
  Z17: buildZ17,
  Z18: buildZ18,
  Z19: buildZ19,
  Z20: buildZ20,
  Z21: buildZ21,
  Z22: buildZ22,
  Z23: buildZ23,
  Z24: buildZ24,
  Z25: buildZ25,
  Z26: buildZ26,
  Z27: buildZ27,
  Z28: buildZ28,
  Z29: buildZ29,
  Z30: buildZ30,
  Z31: buildZ31,
  Z32: buildZ32,
  Z35: buildZ35,
  Z38: buildZ38,
  Z40: buildZ40,
  Z43: buildZ43,
};

/**
 * Zone ids routed through the BUILDERS slot, exposed read-only so registry
 * coverage can be asserted without constructing any zone mesh.
 */
export const SLOT_ZONE_IDS: readonly SlotZoneId[] = Object.keys(BUILDERS) as SlotZoneId[];

export function buildZoneScene(
  zoneId: ZoneId,
  mats: LabMaterialLibrary,
  scalePreset: ScalePreset = 'F0',
  qualityPreset: QualityPreset = 'high',
  reducedMotion?: boolean,
): BuiltZoneResult {
  let result: BuiltZoneResult;
  if (zoneId === 'Z00') {
    return buildBlueprintZ00(mats, scalePreset);
  }
  if (zoneId === 'Z03') {
    result = buildZ03(mats, scalePreset, qualityPreset);
  } else if (zoneId === 'Z04') {
    result = buildZ04(mats, scalePreset, qualityPreset);
  } else if (scalePreset === 'F0' || isFixedScaleZone(zoneId)) {
    if (zoneId === 'Z07') {
      result = buildZ07(mats, qualityPreset, reducedMotion);
    } else if (zoneId === 'Z11') {
      result = buildZ11(mats, qualityPreset, reducedMotion);
    } else if (zoneId === 'Z15') {
      result = buildZ15(mats, qualityPreset, reducedMotion);
    } else if (zoneId === 'Z18') {
      result = buildZ18(mats, qualityPreset, reducedMotion);
    } else {
      result = BUILDERS[zoneId](mats, qualityPreset);
    }
  } else {
    result = buildExpandedZoneScene(zoneId, mats, scalePreset);
  }

  // Creature targets share the interactive layer 1 with props so the engine raycaster can pick them.
  for (const creature of result.creatureTargets ?? []) {
    creature.group.layers.enable(1);
    creature.group.traverse((obj) => obj.layers.enable(1));
  }

  // Attach E1–E5 mainline enhancement hooks & physical GDD Ch.8 collectible clue nodes
  applyZoneEnhancements(zoneId, result, mats, scalePreset);

  // Attach 4-category environmental storytelling & physical detail layer (aware of all real doorways)
  const dressing = applyZoneDetailDressing(
    zoneId,
    scalePreset,
    qualityPreset,
    mats,
    result.doorPortals,
    result.group,
  );
  if (dressing.group.children.length > 0) {
    result.group.add(dressing.group);
    const baseAnimate = result.animate;
    result.animate = (elapsed, delta, loopLevel) => {
      baseAnimate?.(elapsed, delta, loopLevel);
      dressing.animate(elapsed, delta, loopLevel);
    };
  }

  // Register interactive dual-model archive cabinets & solid furniture collision boxes
  const { interactiveCabinets, solidColliders } = registerArchiveCabinets(result.group, zoneId);
  if (interactiveCabinets.length > 0) {
    result.interactiveCabinets = interactiveCabinets;
  }
  if (solidColliders.length > 0) {
    result.solidColliders = solidColliders;
  }

  // Register interactive cassette recorders (environmental tape players)
  const { cassettePlayers } = registerCassettePlayers(result.group, zoneId);
  if (cassettePlayers.length > 0) {
    result.cassettePlayers = cassettePlayers;
  }

  return result;
}

