import type { ZoneId } from '../data/laboratoryData';
import type { LabMaterialLibrary } from './materials';
import { buildBlueprintZ00 } from './builders/blueprintBuilder';
import { buildZ01, buildZ02, buildZ03, buildZ04, buildZ05, buildZ06 } from './builders/zonesB0B1';
import { buildZ07, buildZ08, buildZ09, buildZ10, buildZ11, buildZ12, buildZ13 } from './builders/zonesB2B3';
import { buildZ14, buildZ15, buildZ16, buildZ17, buildZ18, buildZ19, buildZ20, buildZ21 } from './builders/zonesB4B5';
import type { BuiltZoneResult } from './builders/types';

const BUILDERS: Record<ZoneId, (mats: LabMaterialLibrary) => BuiltZoneResult> = {
  Z00: buildBlueprintZ00,
  Z01: buildZ01,
  Z02: buildZ02,
  Z03: buildZ03,
  Z04: buildZ04,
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
};

export function buildZoneScene(zoneId: ZoneId, mats: LabMaterialLibrary): BuiltZoneResult {
  return BUILDERS[zoneId](mats);
}
