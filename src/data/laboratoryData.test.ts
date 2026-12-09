import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FLOOR_META,
  MATERIAL_CARDS,
  MATERIAL_PROMPTS_EN,
  MAIN_ROUTE_ORDER,
  ZONES,
  ZONE_MAP,
  ZONE_BASE_GEOMETRY,
  ZONE_PROMPTS_EN,
  type MaterialId,
  type ZoneId,
} from './laboratoryData.ts';

const CJK = /[一-鿿]/;
const LATIN = /[A-Za-z]/;
const materialIds = new Set(MATERIAL_CARDS.map((m) => m.id));

test('zone ids are unique and every zone carries a non-empty bilingual spec', () => {
  const ids = ZONES.map((z) => z.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const zone of ZONES) {
    assert.ok(zone.name.trim().length > 0, `${zone.id} empty name`);
    assert.ok(zone.floorLabel.trim().length > 0, `${zone.id} empty floorLabel`);
    assert.ok(CJK.test(zone.promptCn), `${zone.id} promptCn lacks CJK`);
    assert.ok(LATIN.test(zone.promptEn), `${zone.id} promptEn lacks Latin`);
    assert.equal(CJK.test(zone.promptEn), false, `${zone.id} promptEn contains CJK`);
    assert.ok(ZONE_PROMPTS_EN[zone.id]?.trim().length > 0, `${zone.id} missing EN bundle prompt`);
    assert.ok(zone.wallsSummary.length > 0, `${zone.id} empty wallsSummary`);
    assert.ok(zone.addedDetails.length > 0, `${zone.id} empty addedDetails`);
    assert.ok(Number.isFinite(zone.fogDensity) && zone.fogDensity >= 0, `${zone.id} invalid fogDensity`);
    assert.ok(zone.accentColor.trim().length > 0, `${zone.id} empty accentColor`);
    assert.ok(zone.exceptionLight.trim().length > 0, `${zone.id} empty exceptionLight`);
    assert.ok(Number.isFinite(zone.propCount) && zone.propCount >= 0, `${zone.id} invalid propCount`);
  }
});

test('every zone connection resolves to a registered zone; null targets are sealed dead-ends', () => {
  for (const zone of ZONES) {
    for (const conn of zone.connections) {
      if (conn.targetId === null) continue;
      assert.ok(
        ZONE_MAP[conn.targetId],
        `${zone.id} connection to dangling zone ${conn.targetId}`,
      );
    }
  }
});

test('zone material references resolve to a registered material card', () => {
  for (const zone of ZONES) {
    for (const materialId of zone.materials) {
      assert.ok(materialIds.has(materialId), `${zone.id} references unknown material ${materialId}`);
    }
  }
});

test('English prompt bundles contain no orphan ids outside the registered zones or cards', () => {
  for (const zoneId of Object.keys(ZONE_PROMPTS_EN)) {
    assert.ok(ZONE_MAP[zoneId as keyof typeof ZONE_MAP], `orphan EN zone prompt ${zoneId}`);
  }
  for (const materialId of Object.keys(MATERIAL_PROMPTS_EN)) {
    assert.ok(materialIds.has(materialId as MaterialId), `orphan EN material prompt ${materialId}`);
  }
});

test('material cards carry valid PBR values, hex swatches and a complete English bundle entry', () => {
  for (const m of MATERIAL_CARDS) {
    assert.ok(m.id.trim().length > 0, `${m.id} empty material id`);
    assert.ok(m.name.trim().length > 0, `${m.id} empty material name`);
    assert.ok(m.roughness >= 0 && m.roughness <= 1, `${m.id} roughness ${m.roughness} outside [0,1]`);
    assert.ok(m.metalness >= 0 && m.metalness <= 1, `${m.id} metalness ${m.metalness} outside [0,1]`);
    assert.match(m.swatchColor, /^#[0-9a-fA-F]{6}$/, `${m.id} bad swatch ${m.swatchColor}`);
    const bundleEn = MATERIAL_PROMPTS_EN[m.id];
    assert.ok(bundleEn && bundleEn.trim().length > 0, `${m.id} missing English bundle prompt`);
  }
});

test('base zone camera triples keep locked slots with finite rigs and non-empty captions', () => {
  const slots = ['main', 'connection', 'wall'] as const;
  for (const zone of ZONES) {
    assert.equal(zone.cameras.length, 3, `${zone.id} camera triple`);
    zone.cameras.forEach((cam, i) => {
      assert.equal(cam.id, slots[i], `${zone.id} camera slot ${i}`);
      for (const n of [...cam.position, ...cam.target]) {
        assert.ok(Number.isFinite(n), `${zone.id} ${cam.id} non-finite coordinate ${n}`);
      }
      assert.ok(Number.isFinite(cam.fov) && cam.fov > 0 && cam.fov <= 120, `${zone.id} ${cam.id} fov ${cam.fov}`);
      assert.ok(cam.label.trim().length > 0, `${zone.id} ${cam.id} empty label`);
      assert.ok(cam.description.trim().length > 0, `${zone.id} ${cam.id} empty description`);
    });
  }
});

test('every connection carries a non-empty label, door type and behind-sight note', () => {
  for (const zone of ZONES) {
    for (const conn of zone.connections) {
      assert.ok(conn.label.trim().length > 0, `${zone.id} empty connection label`);
      assert.ok(conn.doorType.trim().length > 0, `${zone.id} empty door type`);
      assert.ok(conn.behindSight.trim().length > 0, `${zone.id} empty behind-sight note`);
    }
  }
});

test('zone material lists have no duplicates and the geometry registry matches the zone set', () => {
  for (const zone of ZONES) {
    assert.equal(
      new Set(zone.materials).size,
      zone.materials.length,
      `${zone.id} repeats a material card`,
    );
    assert.ok(ZONE_BASE_GEOMETRY[zone.id], `${zone.id} missing base geometry`);
  }
  for (const key of Object.keys(ZONE_BASE_GEOMETRY)) {
    assert.ok(ZONE_MAP[key as ZoneId], `orphan base geometry for ${key}`);
  }
});

test('every zone floor resolves to a registered FLOOR_META entry', () => {
  const metaKeys = new Set(Object.keys(FLOOR_META));
  for (const zone of ZONES) {
    assert.ok(metaKeys.has(zone.floor), `${zone.id} dangling floor ${zone.floor}`);
  }
});

test('main-route order references only registered zones with no duplicate stop', () => {
  assert.equal(new Set(MAIN_ROUTE_ORDER).size, MAIN_ROUTE_ORDER.length, 'route order repeats a zone');
  for (const zoneId of MAIN_ROUTE_ORDER) {
    assert.ok(ZONE_MAP[zoneId], `route stops at dangling zone ${zoneId}`);
  }
});

test('main-route order is an exact permutation of every registered zone', () => {
  const registered = ZONES.map((z) => z.id);
  assert.deepEqual([...MAIN_ROUTE_ORDER].sort(), [...registered].sort());
});

test('R15 widened zone dimension strings match the F0 base geometry', () => {
  const EXPECTED: Partial<Record<ZoneId, string>> = {
    Z02: '18.0 × 2.5 × 2.7 m',
    Z05: '22.0 × 2.5 × 3.0 m',
    Z22: '7.4 × 5.4 × 3.0 m',
    Z23: '5.8 × 4.6 × 2.9 m',
    Z24: '5.8 × 4.2 × 2.9 m',
    Z26: '5.8 × 5.0 × 2.9 m',
    Z27: '6.0 × 4.6 × 3.4 m',
  };
  for (const [zoneId, dims] of Object.entries(EXPECTED) as [ZoneId, string][]) {
    assert.equal(ZONE_MAP[zoneId].dimensions, dims, `${zoneId} dimension string`);
    const geo = ZONE_BASE_GEOMETRY[zoneId];
    const parsed = dims.match(/([\d.]+) × ([\d.]+) × ([\d.]+) m/);
    assert.ok(parsed, `${zoneId} dims string parseable`);
    const [, w, d, h] = parsed!.map(Number);
    assert.ok(Math.abs(geo.width - w) < 1e-9 && Math.abs(geo.depth - d) < 1e-9 && Math.abs(geo.height - h) < 1e-9);
  }
});
