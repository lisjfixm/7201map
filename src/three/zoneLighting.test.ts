import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOOP_AMBIENT_FLOOR,
  LOOP_AMBIENT_PER_LEVEL,
  LOOP_FOG_PER_LEVEL,
  resolveBaseEnvironmentIntensity,
  resolveBulkheadPalette,
  resolveLoopAtmosphereScalars,
  resolveLoopFogTintDrift,
  resolveRakeSpotColor,
} from './zoneLighting.ts';

test('chase core zones get the red raking cast', () => {
  for (const zoneId of ['Z18', 'Z19', 'Z27'] as const) {
    assert.equal(resolveRakeSpotColor(zoneId), 0xc26e60);
  }
});

test('inhabited and archival zones get the warm tungsten raking cast', () => {
  for (const zoneId of ['Z01', 'Z05', 'Z06', 'Z10', 'Z22', 'Z23', 'Z28', 'Z29'] as const) {
    assert.equal(resolveRakeSpotColor(zoneId), 0xd9b382);
  }
});

test('other interior zones keep the cool concrete bounce', () => {
  assert.equal(resolveRakeSpotColor('Z02'), 0xa9c0d1);
  assert.equal(resolveRakeSpotColor('Z15'), 0xa9c0d1);
});

test('blueprint overview has the strongest base environment reflection', () => {
  assert.equal(resolveBaseEnvironmentIntensity('Z00'), 0.34);
});

test('mirror and true-door rooms keep a restrained 0.20 environment', () => {
  assert.equal(resolveBaseEnvironmentIntensity('Z21'), 0.2);
  assert.equal(resolveBaseEnvironmentIntensity('Z29'), 0.2);
});

test('standard interior rooms sit at the 0.13 environment baseline', () => {
  assert.equal(resolveBaseEnvironmentIntensity('Z01'), 0.13);
  assert.equal(resolveBaseEnvironmentIntensity('Z12'), 0.13);
});

test('loop scalars keep base values at loop 1 and climb fog / ease ambient per level', () => {
  const baseFog = 0.05;
  const baseAmbient = 0.4;

  const loop1 = resolveLoopAtmosphereScalars(baseFog, baseAmbient, 1);
  assert.equal(loop1.fogDensity, baseFog);
  assert.equal(loop1.ambientIntensity, baseAmbient * 0.42);

  const loop3 = resolveLoopAtmosphereScalars(baseFog, baseAmbient, 3);
  assert.equal(loop3.fogDensity, baseFog + 2 * LOOP_FOG_PER_LEVEL);
  assert.equal(
    loop3.ambientIntensity,
    Math.max(LOOP_AMBIENT_FLOOR, baseAmbient * 0.42 - 2 * LOOP_AMBIENT_PER_LEVEL),
  );

  const loop5 = resolveLoopAtmosphereScalars(baseFog, baseAmbient, 5);
  assert.equal(loop5.fogDensity, baseFog + 4 * LOOP_FOG_PER_LEVEL);
});

test('ambient intensity cannot drop below the loop floor', () => {
  const scalars = resolveLoopAtmosphereScalars(0.05, 0.05, 5);
  assert.equal(scalars.ambientIntensity, LOOP_AMBIENT_FLOOR);
});

test('non-finite base fog / ambient degrade to safe defaults instead of NaN', () => {
  const scalars = resolveLoopAtmosphereScalars(Number.NaN, Number.NaN, 3);
  assert.ok(Number.isFinite(scalars.fogDensity));
  assert.ok(Number.isFinite(scalars.ambientIntensity));
  assert.ok(scalars.fogDensity > 0);
  assert.ok(scalars.ambientIntensity >= LOOP_AMBIENT_FLOOR);
});

test('loop level is clamped into the 1..5 chase range', () => {
  const below = resolveLoopAtmosphereScalars(0.05, 0.4, 0);
  const above = resolveLoopAtmosphereScalars(0.05, 0.4, 9);
  assert.equal(below.fogDensity, 0.05);
  assert.equal(above.fogDensity, 0.05 + 4 * LOOP_FOG_PER_LEVEL);
});

test('non-finite loop levels fall back to the level-1 scalars without producing NaN', () => {
  for (const level of [NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const scalars = resolveLoopAtmosphereScalars(0.05, 0.4, level);
    assert.ok(Number.isFinite(scalars.fogDensity), 'fog density stays finite');
    assert.ok(Number.isFinite(scalars.ambientIntensity), 'ambient intensity stays finite');
    // Level-1 fallback: no per-loop fog climb, ambient keeps its base tier-1 value.
    assert.equal(scalars.fogDensity, 0.05);
    assert.equal(scalars.ambientIntensity, Math.max(LOOP_AMBIENT_FLOOR, 0.4 * 0.42));
  }
});

test('non-integer loop levels are truncated to an integer before climbing the fog curve', () => {
  const truncated = resolveLoopAtmosphereScalars(0.05, 0.4, 3.7);
  assert.equal(truncated.fogDensity, 0.05 + 2 * LOOP_FOG_PER_LEVEL);
  const below = resolveLoopAtmosphereScalars(0.05, 0.4, 0.9);
  assert.equal(below.fogDensity, 0.05);
});

test('loop 1 and 2 keep the zone base fog color with no drift', () => {
  for (const level of [1, 2] as const) {
    const drift = resolveLoopFogTintDrift(level);
    assert.equal(drift.tintHex, null);
    assert.equal(drift.tintLerp, 0);
  }
});

test('loop 3 and 4 drift toward the cold blue-black haze with climbing coefficient', () => {
  const loop3 = resolveLoopFogTintDrift(3);
  assert.equal(loop3.tintHex, 0x0b121c);
  assert.equal(loop3.tintLerp, 0.16);

  const loop4 = resolveLoopFogTintDrift(4);
  assert.equal(loop4.tintHex, 0x0b121c);
  assert.equal(loop4.tintLerp, 0.32);
});

test('loop 5 drifts toward the dusk-gold haze at the fixed 0.24 coefficient', () => {
  const loop5 = resolveLoopFogTintDrift(5);
  assert.equal(loop5.tintHex, 0x1c1710);
  assert.equal(loop5.tintLerp, 0.24);
});

test('red chase bulkhead keeps the bruised-red cone, light, glint and stronger fill', () => {
  const palette = resolveBulkheadPalette('red');
  assert.equal(palette.coneHex, 0xd94436);
  assert.equal(palette.lightHex, 0xd94436);
  assert.equal(palette.glintHex, 0xff988c);
  assert.equal(palette.lightIntensity, 1.45);
});

test('cold storage bulkhead keeps the concrete-blue bounce palette', () => {
  const palette = resolveBulkheadPalette('cold');
  assert.equal(palette.coneHex, 0x9ccae8);
  assert.equal(palette.lightHex, 0x9cd0f2);
  assert.equal(palette.glintHex, 0xbde4ff);
  assert.equal(palette.lightIntensity, 1.75);
});

test('warm inhabited bulkhead keeps the tungsten palette', () => {
  const palette = resolveBulkheadPalette('warm');
  assert.equal(palette.coneHex, 0xf5c87a);
  assert.equal(palette.lightHex, 0xffbe66);
  assert.equal(palette.glintHex, 0xf5d7a4);
  assert.equal(palette.lightIntensity, 1.75);
});

test('unknown, nullish and non-string tones degrade to the warm baseline', () => {
  const warm = resolveBulkheadPalette('warm');
  for (const tone of [undefined, null, '', 'neon', 0, true] as unknown[]) {
    const palette = resolveBulkheadPalette(tone as string);
    assert.deepEqual(palette, warm);
  }
});

test('invalid, out-of-range and non-finite loop levels are guarded without throwing', () => {
  // Below-range finite values clamp to loop 1, so no drift applies.
  for (const level of [0, -1]) {
    const drift = resolveLoopFogTintDrift(level);
    assert.equal(drift.tintHex, null);
    assert.equal(drift.tintLerp, 0);
  }

  // Above-range finite values clamp to loop 5, which keeps its dusk drift.
  for (const level of [6, 9]) {
    const drift = resolveLoopFogTintDrift(level);
    assert.equal(drift.tintHex, 0x1c1710);
    assert.equal(drift.tintLerp, 0.24);
  }

  // Non-finite inputs fall back to the no-drift baseline.
  for (const level of [NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const drift = resolveLoopFogTintDrift(level);
    assert.equal(drift.tintHex, null);
    assert.equal(drift.tintLerp, 0);
  }

  // Non-integer inputs are truncated to an integer loop level before resolving.
  const truncated = resolveLoopFogTintDrift(3.7);
  assert.equal(truncated.tintHex, 0x0b121c);
  assert.equal(truncated.tintLerp, 0.16);
});
