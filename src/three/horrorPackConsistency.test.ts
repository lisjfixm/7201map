import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ZONES,
  MAIN_ROUTE_ORDER,
  type ZoneId,
} from '../data/laboratoryData';
import {
  ZONE_PROMPTS_EN,
  ZONE_BASE_GEOMETRY,
  FIXED_SCALE_ZONES,
} from '../data/scaleExpansionData';
import { getDefaultSurfaceForZone } from '../three/footstepSystem';
import { getZoneNarrativeProfile } from '../three/qualityConfig';
import { findMonologue } from '../data/monologue';

const NEW_ROOMS: ZoneId[] = ['Z35', 'Z38', 'Z40', 'Z43'];

test('new horror pack zones are fully wired across data, audio, footsteps and route', () => {
  for (const zoneId of NEW_ROOMS) {
    const spec = ZONES.find((z) => z.id === zoneId);
    assert.ok(spec, `${zoneId} missing ZoneSpec`);
    assert.ok(spec!.promptCn.trim().length > 0, `${zoneId} missing CN prompt`);
    assert.ok(spec!.promptEn.trim().length > 0, `${zoneId} missing EN prompt`);

    assert.ok(
      ZONE_PROMPTS_EN[zoneId]?.trim().length > 0,
      `${zoneId} missing EN expansion prompt`,
    );
    assert.ok(
      Object.prototype.hasOwnProperty.call(ZONE_BASE_GEOMETRY, zoneId),
      `${zoneId} missing base geometry`,
    );
    assert.ok(
      FIXED_SCALE_ZONES.has(zoneId),
      `${zoneId} not in FIXED_SCALE_ZONES`,
    );

    const surface = getDefaultSurfaceForZone(zoneId);
    assert.ok(surface, `${zoneId} missing footstep surface`);

    const profile = getZoneNarrativeProfile(zoneId);
    assert.ok(profile, `${zoneId} missing narrative profile`);

    assert.ok(
      MAIN_ROUTE_ORDER.includes(zoneId),
      `${zoneId} missing from MAIN_ROUTE_ORDER`,
    );

    const line = findMonologue('enter_zone', zoneId);
    assert.ok(line, `${zoneId} missing enter_zone monologue`);
  }
});

test('new horror pack connections are bidirectional', () => {
  for (const zoneId of NEW_ROOMS) {
    const spec = ZONES.find((z) => z.id === zoneId);
    assert.ok(spec, `${zoneId} missing ZoneSpec`);
    for (const conn of spec!.connections) {
      if (conn.targetId === null) continue;
      const target = ZONES.find((z) => z.id === conn.targetId);
      assert.ok(target, `${zoneId} connects to unknown ${conn.targetId}`);
      const back = target!.connections.some(
        (c) => c.targetId === zoneId,
      );
      assert.ok(
        back,
        `${zoneId} -> ${conn.targetId} lacks reverse connection`,
      );
    }
  }
});
