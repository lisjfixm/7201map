import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ZONE_MAP,
  ZONES,
  getZoneScaledMetrics,
  type ScalePreset,
  type ZoneId,
} from '../data/laboratoryData.ts';
import { computeDoorPortalSpecs } from './firstPersonController.ts';
import {
  collectNavigableEdges,
  findDanglingTargets,
  findOverlappingPortals,
  findUnpairedEdges,
  validatePortalGeometry,
  type PortalGeometrySpec,
  type ZoneEdge,
} from './portalConsistency.ts';

const PRESETS: readonly ScalePreset[] = ['F0', 'A', 'B', 'C'];
const REGISTERED = new Set<ZoneId>(Object.keys(ZONE_MAP) as ZoneId[]);

/**
 * One-way transitions that are intentional: blueprint overview entries, the
 * cycle reset, and branch / return routes whose flush return doorway is
 * synthesized at runtime by `findMatchingReturnPortal`. Any new one-way edge
 * must be reviewed and added here deliberately.
 */
const DOCUMENTED_UNPAIRED = new Set([
  'Z00->Z01',
  'Z00->Z07',
  'Z00->Z11',
  'Z00->Z15',
  'Z00->Z18',
  'Z00->Z21',
  'Z20->Z01', // 輪迴重置：終局房黑幕返回起始房
  'Z23->Z07', // 封存卷宗庫經 E1 密碼門返回檔案室
  'Z24->Z11', // 配電室分支返回監控長廊
  'Z25->Z26', // 動物籠區分支通往秤量調劑室
  'Z26->Z15', // 調劑室返回試劑主倉
  'Z29->Z20', // 雕像室通往終局房
]);

function validPortal(overrides: Partial<PortalGeometrySpec> = {}): PortalGeometrySpec {
  return {
    id: 'portal-test',
    targetZone: 'Z02',
    side: 'north',
    position: [0.95, 1.15, -2.25],
    wallPosition: [0.95, 0, -2.5],
    normal: [0, 0, 1],
    width: 0.95,
    height: 2.05,
    floorY: 0,
    ...overrides,
  };
}

describe('portal consistency edge audit', () => {
  it('collects navigable edges and drops sealed null targets plus the Z00 blueprint view', () => {
    const edges = collectNavigableEdges(ZONES);
    assert.ok(edges.length > 0);
    for (const edge of edges) {
      assert.notEqual(edge.target, null);
      assert.notEqual(edge.target, 'Z00');
    }
  });

  it('finds no dangling target zone in the shipped data', () => {
    const edges = collectNavigableEdges(ZONES);
    assert.deepEqual(findDanglingTargets(edges, REGISTERED), []);
  });

  it('flags synthetic dangling targets and detects one-way edges', () => {
    const synthetic: ZoneEdge[] = [
      { source: 'Z01', target: 'Z99' as ZoneId, label: '離譜門' },
      { source: 'Z99' as ZoneId, target: 'Z01', label: '偽返回（成對）' },
      { source: 'Z01', target: 'Z02', label: '成對' },
      { source: 'Z02', target: 'Z01', label: '成對返回' },
      { source: 'Z03', target: 'Z04', label: '單向' },
    ];
    const dangling = findDanglingTargets(synthetic, REGISTERED);
    assert.equal(dangling.length, 1);
    assert.equal(dangling[0].target, 'Z99');

    const unpaired = findUnpairedEdges(synthetic);
    assert.equal(unpaired.length, 1);
    assert.equal(unpaired[0].source, 'Z03');
    assert.equal(unpaired[0].target, 'Z04');
  });

  it('shipped one-way edges match the documented intentional set exactly', () => {
    const edges = collectNavigableEdges(ZONES);
    const unpaired = findUnpairedEdges(edges).map((e) => `${e.source}->${e.target}`);
    const actual = new Set(unpaired);
    assert.deepEqual([...actual].sort(), [...DOCUMENTED_UNPAIRED].sort());
  });
});

describe('portal geometry guards', () => {
  it('accepts a grounded standard doorway', () => {
    assert.deepEqual(validatePortalGeometry(validPortal(), 2.7), []);
  });

  it('reports non-finite coordinates, mismatched normal and off-envelope aperture', () => {
    const nonFinite = validatePortalGeometry(validPortal({ wallPosition: [NaN, 0, -2.5] }));
    assert.ok(nonFinite.some((issue) => issue.includes('non-finite')));

    const badNormal = validatePortalGeometry(
      validPortal({ normal: [1, 0, 0] }),
    );
    assert.ok(badNormal.some((issue) => issue.includes('normal mismatched')));

    const wide = validatePortalGeometry(validPortal({ width: 1.2 }));
    assert.ok(wide.some((issue) => issue.includes('width')));

    const short = validatePortalGeometry(validPortal({ height: 1.7 }));
    assert.ok(short.some((issue) => issue.includes('height')));

    const belowFloor = validatePortalGeometry(
      validPortal({ position: [0.95, -0.2, -2.25] }),
    );
    assert.ok(belowFloor.some((issue) => issue.includes('below floor')));
  });

  it('flags non-finite aperture dimensions instead of letting them slip the envelope check', () => {
    for (const badWidth of [NaN, Infinity, -Infinity]) {
      const issues = validatePortalGeometry(validPortal({ width: badWidth }));
      assert.ok(issues.some((issue) => issue.includes('non-finite aperture')));
    }
    for (const badHeight of [NaN, Infinity, -Infinity]) {
      const issues = validatePortalGeometry(validPortal({ height: badHeight }));
      assert.ok(issues.some((issue) => issue.includes('non-finite aperture')));
    }
  });

  it('drops corrupt apertures from the overlap sweep and tolerates a non-finite margin', () => {
    const goodA = validPortal({ id: 'good-a', wallPosition: [0, 0, -2.5], position: [0, 1.15, -2.25] });
    const goodB = validPortal({ id: 'good-b', wallPosition: [0.8, 0, -2.5], position: [0.8, 1.15, -2.25] });
    const corruptWidth = validPortal({ id: 'bad-width', width: NaN, wallPosition: [0.4, 0, -2.5] });
    const corruptPos = validPortal({ id: 'bad-pos', wallPosition: [NaN, 0, -2.5] });

    const overlaps = findOverlappingPortals([goodA, goodB, corruptWidth, corruptPos], NaN);
    assert.equal(overlaps.length, 1);
    assert.equal(overlaps[0].a.id, 'good-a');
    assert.equal(overlaps[0].b.id, 'good-b');
  });

  it('detects overlapping apertures on the same wall and keeps spaced doors clear', () => {
    const a = validPortal({ id: 'a', wallPosition: [0, 0, -2.5], position: [0, 1.15, -2.25] });
    const b = validPortal({ id: 'b', wallPosition: [0.8, 0, -2.5], position: [0.8, 1.15, -2.25] });
    const c = validPortal({ id: 'c', wallPosition: [3.0, 0, -2.5], position: [3.0, 1.15, -2.25] });

    const overlaps = findOverlappingPortals([a, b, c]);
    assert.equal(overlaps.length, 1);
    assert.equal(overlaps[0].a.id, 'a');
    assert.equal(overlaps[0].b.id, 'b');
  });
});

describe('shipped portal data sweep across every zone and scale preset', () => {
  it('every portal passes geometry, normal and elevation guards', () => {
    for (const zone of ZONES) {
      for (const preset of PRESETS) {
        const metrics = getZoneScaledMetrics(zone, preset);
        for (const portal of computeDoorPortalSpecs(zone, preset)) {
          const issues = validatePortalGeometry(portal, metrics.height);
          assert.deepEqual(
            issues,
            [],
            `${portal.id} (${zone.id}/${preset}) issues: ${issues.join('; ')}`,
          );
        }
      }
    }
  });

  it('every portal target resolves to a declared navigable connection of its zone', () => {
    for (const zone of ZONES) {
      const declared = new Set(
        zone.connections
          .filter((c) => c.targetId !== null && c.targetId !== 'Z00')
          .map((c) => c.targetId as ZoneId),
      );
      for (const preset of PRESETS) {
        for (const portal of computeDoorPortalSpecs(zone, preset)) {
          assert.ok(
            declared.has(portal.targetZone as ZoneId),
            `${zone.id} portal ${portal.id} targets undeclared ${portal.targetZone}`,
          );
        }
      }
    }
  });

  it('no two apertures share an overlapping span on the same wall', () => {
    for (const zone of ZONES) {
      for (const preset of PRESETS) {
        const portals = computeDoorPortalSpecs(zone, preset);
        assert.deepEqual(findOverlappingPortals(portals), []);
      }
    }
  });
});
