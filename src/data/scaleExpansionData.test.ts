import assert from 'node:assert/strict';
import test from 'node:test';
import { ZONE_MAP, type ZoneId, type ZoneSpec } from './laboratoryData.ts';
import {
  FIXED_SCALE_ZONES,
  SCALE_ORDER,
  SCALE_PRESETS,
  ZONE_BASE_GEOMETRY,
  computeScaledCameras,
  computeSubAreaCamera,
  getLoopDefaultScale,
  getZoneScaledMetrics,
  getZoneSubAreas,
  isFixedScaleZone,
} from './scaleExpansionData.ts';

function assertFiniteVec3(v: readonly number[], label: string): void {
  assert.equal(v.length, 3, `${label} must be a 3-vector`);
  for (const n of v) {
    assert.ok(Number.isFinite(n), `${label} carries a non-finite coordinate ${n}`);
  }
}

test('getLoopDefaultScale maps loop level to the preset ladder', () => {
  assert.equal(getLoopDefaultScale(0), 'F0');
  assert.equal(getLoopDefaultScale(1), 'F0');
  assert.equal(getLoopDefaultScale(2), 'A');
  assert.equal(getLoopDefaultScale(3), 'B');
  assert.equal(getLoopDefaultScale(4), 'C');
  assert.equal(getLoopDefaultScale(99), 'C');
  // Non-finite loop levels fall back to the base F0 preset instead of leaking C.
  for (const bad of [NaN, Infinity, -Infinity]) {
    assert.equal(getLoopDefaultScale(bad), 'F0');
  }
});

test('getLoopDefaultScale rejects non-number loop levels and falls back to F0', () => {
  for (const bad of ['3', '2', true, false, null, undefined, {}, []]) {
    assert.equal(getLoopDefaultScale(bad as unknown as number), 'F0', `input ${JSON.stringify(bad)}`);
  }
});

test('isFixedScaleZone recognises the compact base set and excludes regular puzzles', () => {
  assert.equal(isFixedScaleZone('Z01'), true);
  assert.equal(isFixedScaleZone('Z06'), true);
  assert.equal(isFixedScaleZone('Z20'), true);
  assert.equal(isFixedScaleZone('Z22'), false);
  assert.equal(isFixedScaleZone('Z25'), false);
});

test('SCALE_PRESETS keys match SCALE_ORDER and every preset carries its display labels', () => {
  assert.deepEqual([...Object.keys(SCALE_PRESETS)].sort(), [...SCALE_ORDER].sort());
  for (const preset of Object.values(SCALE_PRESETS)) {
    assert.ok(preset.shortLabel.trim().length > 0, `${preset.id} shortLabel`);
    assert.ok(preset.name.trim().length > 0, `${preset.id} name`);
    assert.ok(preset.areaLabel.trim().length > 0, `${preset.id} areaLabel`);
    assert.ok(preset.propRangeLabel.trim().length > 0, `${preset.id} propRangeLabel`);
    assert.ok(preset.areaMultiplier > 0, `${preset.id} areaMultiplier`);
  }
  // F0 is the unscaled baseline and carries no expansion prompt.
  assert.equal(SCALE_PRESETS.F0.promptEn, '');
});

test('sub-area subdivision stays empty on F0 and A, and for fixed-scale zones', () => {
  const zoneIds: ZoneId[] = ['Z01', 'Z22', 'Z25', 'Z27'];
  for (const zoneId of zoneIds) {
    assert.deepEqual(getZoneSubAreas(zoneId, 'F0'), []);
    assert.deepEqual(getZoneSubAreas(zoneId, 'A'), []);
  }
  // Fixed-scale zones never subdivide even on B/C.
  assert.deepEqual(getZoneSubAreas('Z01', 'B'), []);
  assert.deepEqual(getZoneSubAreas('Z01', 'C'), []);
});

test('an unregistered zone id degrades to an empty sub-area list instead of dereferencing geometry', () => {
  for (const scale of ['F0', 'A', 'B', 'C'] as const) {
    assert.deepEqual(getZoneSubAreas('Z99' as ZoneId, scale), []);
  }
});

test('every zone across every scale preset yields finite positive room metrics', () => {
  for (const zone of Object.values(ZONE_MAP) as ZoneSpec[]) {
    for (const scale of SCALE_ORDER) {
      const m = getZoneScaledMetrics(zone, scale);
      assert.ok(Number.isFinite(m.width) && m.width > 0, `${zone.id} ${scale} width`);
      assert.ok(Number.isFinite(m.depth) && m.depth > 0, `${zone.id} ${scale} depth`);
      assert.ok(Number.isFinite(m.height) && m.height > 0, `${zone.id} ${scale} height`);
      assert.ok(Number.isFinite(m.areaMultiplier) && m.areaMultiplier > 0, `${zone.id} ${scale} areaMultiplier`);
      assert.ok(Number.isFinite(m.propCount) && m.propCount >= 0, `${zone.id} ${scale} propCount`);
    }
  }
});

test('every scaled camera triple keeps the locked main/connection/wall slots with finite rigs', () => {
  const expectedIds = ['main', 'connection', 'wall'] as const;
  for (const zone of Object.values(ZONE_MAP) as ZoneSpec[]) {
    for (const scale of SCALE_ORDER) {
      const cameras = computeScaledCameras(zone, scale);
      assert.equal(cameras.length, 3, `${zone.id} ${scale} camera triple`);
      cameras.forEach((cam, i) => {
        assert.equal(cam.id, expectedIds[i], `${zone.id} ${scale} camera slot ${i}`);
        assertFiniteVec3(cam.position, `${zone.id} ${scale} ${cam.id} position`);
        assertFiniteVec3(cam.target, `${zone.id} ${scale} ${cam.id} target`);
        assert.ok(Number.isFinite(cam.fov) && cam.fov > 0 && cam.fov <= 120, `${zone.id} ${scale} ${cam.id} fov`);
        assert.ok(cam.label.trim().length > 0, `${zone.id} ${scale} ${cam.id} label`);
      });
    }
  }
});

test('sub-area specs carry unique ids, non-empty copy, normalized centers and in-grid col/row', () => {
  for (const zone of Object.values(ZONE_MAP) as ZoneSpec[]) {
    for (const scale of SCALE_ORDER) {
      const subs = getZoneSubAreas(zone.id, scale);
      const ids = subs.map((s) => s.id);
      assert.equal(new Set(ids).size, ids.length, `${zone.id} ${scale} duplicate sub-area id`);
      // The Z03 stairwell subdivides vertically into four storeys (row 0..3);
      // ordinary grid rooms keep rows 0..2.
      const maxRow = zone.id === 'Z03' ? 3 : 2;
      for (const sub of subs) {
        assert.ok(sub.id.trim().length > 0, `${zone.id} ${scale} empty sub-area id`);
        assert.ok(sub.label.trim().length > 0, `${sub.id} empty label`);
        assert.ok(sub.note.trim().length > 0, `${sub.id} empty note`);
        assert.ok(Number.isInteger(sub.col) && sub.col >= 0 && sub.col <= 3, `${sub.id} col ${sub.col}`);
        assert.ok(Number.isInteger(sub.row) && sub.row >= 0 && sub.row <= maxRow, `${sub.id} row ${sub.row}`);
        for (const n of sub.centerNorm) {
          assert.ok(Number.isFinite(n), `${sub.id} non-finite center ${n}`);
          assert.ok(n >= -0.5 && n <= 0.5, `${sub.id} center ${n} outside [-0.5, 0.5]`);
        }
      }
    }
  }
});

test('fixed-scale zone members all resolve to registered zones and match the resolver', () => {
  for (const zoneId of FIXED_SCALE_ZONES) {
    assert.ok(ZONE_MAP[zoneId], `fixed-scale zone ${zoneId} is not registered`);
    assert.equal(isFixedScaleZone(zoneId), true, `resolver disagrees for ${zoneId}`);
  }
});

test('computeSubAreaCamera resolves every registered sub-area to a finite main camera rig', () => {
  for (const zone of Object.values(ZONE_MAP) as ZoneSpec[]) {
    for (const scale of SCALE_ORDER) {
      const subs = getZoneSubAreas(zone.id, scale);
      for (const sub of subs) {
        const cam = computeSubAreaCamera(zone, scale, sub);
        assert.equal(cam.id, 'main', `${zone.id} ${scale} ${sub.id} camera slot`);
        assertFiniteVec3(cam.position, `${zone.id} ${scale} ${sub.id} position`);
        assertFiniteVec3(cam.target, `${zone.id} ${scale} ${sub.id} target`);
        assert.ok(
          Number.isFinite(cam.fov) && cam.fov > 0 && cam.fov <= 120,
          `${zone.id} ${scale} ${sub.id} fov ${cam.fov}`,
        );
        assert.ok(cam.label.trim().length > 0, `${sub.id} empty label`);
        assert.ok(cam.description.trim().length > 0, `${sub.id} empty description`);
      }
    }
  }
});

test('preset prop ranges are finite ordered positive pairs and exact geometry dims are positive', () => {
  for (const preset of Object.values(SCALE_PRESETS)) {
    const [lo, hi] = preset.propRange;
    assert.ok(Number.isFinite(lo) && Number.isFinite(hi), `${preset.id} non-finite prop range`);
    assert.ok(lo > 0 && hi >= lo, `${preset.id} prop range [${lo}, ${hi}] out of order`);
  }
  for (const [zoneId, geo] of Object.entries(ZONE_BASE_GEOMETRY)) {
    for (const dims of Object.values(geo.exactDims ?? {})) {
      assert.equal(dims.length, 3, `${zoneId} exact dims must be a 3-vector`);
      for (const n of dims) {
        assert.ok(Number.isFinite(n) && n > 0, `${zoneId} exact dim non-positive ${n}`);
      }
    }
  }
});

test('service-room ceilings stay at or above the 2.7 m floor except the deliberate-cramped set', () => {
  const HEIGHT_EXCEPTIONS = new Set<string>(['Z01', 'Z12', 'Z03']);
  for (const [zoneId, geo] of Object.entries(ZONE_BASE_GEOMETRY)) {
    if (HEIGHT_EXCEPTIONS.has(zoneId)) continue;
    assert.ok(
      geo.height >= 2.7 - 1e-9,
      `${zoneId} ceiling ${geo.height} m below the 2.7 m service-room floor`,
    );
  }
});

test('corridors keep a clear cross-width of at least 1.4 m', () => {
  for (const [zoneId, geo] of Object.entries(ZONE_BASE_GEOMETRY)) {
    if (!geo.isCorridor) continue;
    const crossWidth = geo.axis === 'x' ? geo.depth : geo.width;
    assert.ok(
      crossWidth >= 1.4 - 1e-9,
      `${zoneId} corridor cross-width ${crossWidth} m below the 1.4 m floor`,
    );
  }
});

test('deliberate cramped zones keep their locked source footprint and ceiling', () => {
  const CRAMPED_LOCK: Partial<Record<ZoneId, [number, number, number]>> = {
    Z01: [3.8, 4.5, 2.7],
    Z12: [2.0, 2.0, 2.6],
    Z03: [3.6, 6.2, 4.8],
  };
  for (const [zoneId, locked] of Object.entries(CRAMPED_LOCK)) {
    const geo = ZONE_BASE_GEOMETRY[zoneId as ZoneId];
    const [lockedW, lockedD, lockedH] = locked;
    assert.ok(Math.abs(geo.width - lockedW) < 1e-9, `${zoneId} width drifted to ${geo.width}`);
    assert.ok(Math.abs(geo.depth - lockedD) < 1e-9, `${zoneId} depth drifted to ${geo.depth}`);
    assert.ok(Math.abs(geo.height - lockedH) < 1e-9, `${zoneId} height drifted to ${geo.height}`);
  }
});

test('Z21 mirror corridor settles its data-table cross-width to the builder 3.2 m', () => {
  const z21 = ZONE_BASE_GEOMETRY.Z21;
  assert.equal(z21.width, 3.2);
  assert.equal(z21.depth, 28.0);
  assert.equal(z21.height, 3.2);
});

test('R15 seven widened zones settle their F0 base dims and A/B/C exact dims', () => {
  const F0_DIMS: Partial<Record<ZoneId, [number, number, number]>> = {
    Z02: [18.0, 2.5, 2.7],
    Z05: [22.0, 2.5, 3.0],
    Z22: [7.4, 5.4, 3.0],
    Z23: [5.8, 4.6, 2.9],
    Z24: [5.8, 4.2, 2.9],
    Z26: [5.8, 5.0, 2.9],
    Z27: [6.0, 4.6, 3.4],
  };
  for (const [zoneId, [w, d, h]] of Object.entries(F0_DIMS) as [ZoneId, [number, number, number]][]) {
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    assert.ok(Math.abs(geo.width - w) < 1e-9, `${zoneId} width ${geo.width}`);
    assert.ok(Math.abs(geo.depth - d) < 1e-9, `${zoneId} depth ${geo.depth}`);
    assert.ok(Math.abs(geo.height - h) < 1e-9, `${zoneId} height ${geo.height}`);
    const zone = ZONE_MAP[zoneId];
    for (const scale of ['A', 'B', 'C'] as const) {
      const metrics = getZoneScaledMetrics(zone, scale);
      const exact = geo.exactDims?.[scale];
      assert.ok(exact, `${zoneId} ${scale} exact dims locked`);
      assert.ok(Math.abs(metrics.width - exact![0]) < 1e-9, `${zoneId} ${scale} width ${metrics.width}`);
      assert.ok(Math.abs(metrics.depth - exact![1]) < 1e-9, `${zoneId} ${scale} depth ${metrics.depth}`);
      assert.ok(Math.abs(metrics.height - exact![2]) < 1e-9, `${zoneId} ${scale} height ${metrics.height}`);
    }
  }
});
