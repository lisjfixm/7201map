import test from 'node:test';
import assert from 'node:assert/strict';
import type { ZoneId } from '../data/laboratoryData';
import {
  QUALITY_ORDER,
  QUALITY_PROFILES,
  detectRecommendedQuality,
  getQualityProfile,
  getZoneDetailBudget,
  getZoneNarrativeProfile,
  isSoftwareGlRendererName,
  resolveRendererDegradation,
} from './qualityConfig.ts';

test('QUALITY_ORDER defines standard, high, and ultra in monotonically increasing fidelity', () => {
  assert.deepEqual(QUALITY_ORDER, ['standard', 'high', 'ultra']);
  const std = getQualityProfile('standard');
  const high = getQualityProfile('high');
  const ultra = getQualityProfile('ultra');

  assert.equal(std.label, '標準');
  assert.equal(high.label, '高密');
  assert.equal(ultra.label, '極限');

  assert.ok(std.pixelRatioCap < high.pixelRatioCap && high.pixelRatioCap < ultra.pixelRatioCap);
  assert.ok(std.shadowMapSize < high.shadowMapSize && high.shadowMapSize < ultra.shadowMapSize);
  assert.ok(std.clutterMultiplier < high.clutterMultiplier && high.clutterMultiplier < ultra.clutterMultiplier);
  assert.ok(std.puddleMultiplier < high.puddleMultiplier && high.puddleMultiplier < ultra.puddleMultiplier);
  assert.ok(std.normalScaleMultiplier < high.normalScaleMultiplier && high.normalScaleMultiplier < ultra.normalScaleMultiplier);
  assert.equal(std.enablePostProcessing, false);
  assert.equal(high.enablePostProcessing, true);
  assert.equal(ultra.enablePostProcessing, true);
});

test('detectRecommendedQuality selects standard on mobile/small viewports and high on desktop', () => {
  assert.equal(
    detectRecommendedQuality({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
      viewportWidth: 390,
      hardwareConcurrency: 6,
    }),
    'standard',
  );
  assert.equal(
    detectRecommendedQuality({
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0',
      viewportWidth: 640,
      hardwareConcurrency: 8,
    }),
    'standard',
  );
  assert.equal(
    detectRecommendedQuality({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0',
      viewportWidth: 1440,
      hardwareConcurrency: 8,
    }),
    'high',
  );
});

test('standard tier gates off volumetric light shafts across regular rooms while high/ultra enable them', () => {
  for (const zoneId of ['Z01', 'Z02', 'Z07', 'Z16', 'Z23'] as ZoneId[]) {
    assert.equal(getZoneDetailBudget(zoneId, 'F0', 'standard').volumetricShafts, 0);
    assert.ok(getZoneDetailBudget(zoneId, 'F0', 'high').volumetricShafts >= 1, `${zoneId} high`);
    assert.ok(getZoneDetailBudget(zoneId, 'F0', 'ultra').volumetricShafts >= 1, `${zoneId} ultra`);
  }
});

test('detail budgets stay within sane caps for the largest model preset and quality tier', () => {
  for (const quality of ['standard', 'high', 'ultra'] as const) {
    const budget = getZoneDetailBudget('Z16', 'C', quality);
    assert.ok(budget.extraPapers <= 160, 'paper prop cap');
    assert.ok(budget.puddles <= 8, 'puddle cap');
    assert.ok(budget.danglingCableBundles <= 8, 'cable bundle cap');
  }
});

test('getZoneNarrativeProfile maps representative zones to their expected room archetypes', () => {
  assert.equal(getZoneNarrativeProfile('Z01'), 'dorm');
  assert.equal(getZoneNarrativeProfile('Z02'), 'corridor');
  assert.equal(getZoneNarrativeProfile('Z03'), 'stair_shaft');
  assert.equal(getZoneNarrativeProfile('Z07'), 'archive');
  assert.equal(getZoneNarrativeProfile('Z16'), 'lab');
  assert.equal(getZoneNarrativeProfile('Z30'), 'model_pack');
});

test('stairwell and model-pack zones keep zero clutter at every quality tier', () => {
  for (const zoneId of ['Z03', 'Z30', 'Z35'] as ZoneId[]) {
    for (const quality of ['standard', 'high', 'ultra'] as const) {
      const budget = getZoneDetailBudget(zoneId, 'F0', quality);
      assert.equal(budget.includeBaseboards, false);
      assert.equal(budget.fileClusters, 0);
      assert.equal(budget.workstations, 0);
      assert.equal(budget.fireStations, 0);
    }
  }
});

test('isSoftwareGlRendererName detects software rasterizer names and ignores real GPUs', () => {
  assert.equal(isSoftwareGlRendererName('Google SwiftShader'), true);
  assert.equal(isSoftwareGlRendererName('llvmpipe (LLVM 15.0, 256 pixels)'), true);
  assert.equal(isSoftwareGlRendererName('Software Renderer'), true);
  assert.equal(isSoftwareGlRendererName('Basic Render'), true);
  assert.equal(isSoftwareGlRendererName('NVIDIA GeForce RTX 4090'), false);
  assert.equal(isSoftwareGlRendererName('Apple M3 Pro'), false);
  assert.equal(isSoftwareGlRendererName(''), false);
});

test('resolveRendererDegradation falls back to a conservative profile on software GL', () => {
  const p = resolveRendererDegradation({
    isSoftwareGl: true,
    devicePixelRatio: 3,
    pixelRatioCap: 2,
    enableShadows: true,
    enablePostProcessing: true,
  });
  assert.equal(p.pixelRatio, 1);
  assert.equal(p.shadowsEnabled, false);
  assert.equal(p.postProcessingEnabled, false);
  assert.equal(p.dampingEnabled, false);
});

test('resolveRendererDegradation preserves quality switches on real GPUs and clamps pixel ratio', () => {
  const p = resolveRendererDegradation({
    isSoftwareGl: false,
    devicePixelRatio: 3,
    pixelRatioCap: 1.75,
    enableShadows: true,
    enablePostProcessing: false,
  });
  assert.equal(p.pixelRatio, 1.75);
  assert.equal(p.shadowsEnabled, true);
  assert.equal(p.postProcessingEnabled, false);
  assert.equal(p.dampingEnabled, true);

  // Non-finite DPR / cap fall back to a safe 1:1 ratio
  const q = resolveRendererDegradation({
    isSoftwareGl: false,
    devicePixelRatio: NaN,
    pixelRatioCap: NaN,
    enableShadows: false,
    enablePostProcessing: true,
  });
  assert.equal(q.pixelRatio, 1);
  assert.equal(q.shadowsEnabled, false);
  assert.equal(q.postProcessingEnabled, true);
});

test('detectRecommendedQuality falls back to standard on weak cores and small screens', () => {
  assert.equal(
    detectRecommendedQuality({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', viewportWidth: 1440, hardwareConcurrency: 2 }),
    'standard',
  );
  assert.equal(
    detectRecommendedQuality({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', viewportWidth: 600, hardwareConcurrency: 8 }),
    'standard',
  );
});

test('getZoneDetailBudget scales monotonically across quality tiers and respects room profiles', () => {
  const z01Std = getZoneDetailBudget('Z01', 'F0', 'standard');
  const z01High = getZoneDetailBudget('Z01', 'F0', 'high');
  const z01Ultra = getZoneDetailBudget('Z01', 'F0', 'ultra');

  assert.equal(z01Std.profile, 'dorm');
  assert.equal(z01Std.includeBaseboards, true);
  assert.ok(z01Std.puddles >= 1);
  assert.ok(z01Std.breakerBoxes >= 1);
  assert.ok(z01Std.fireStations >= 1);
  assert.ok(z01Std.danglingCableBundles >= 1);
  assert.ok(z01Ultra.extraPapers > z01High.extraPapers && z01High.extraPapers > z01Std.extraPapers);
  assert.ok(z01Ultra.puddles >= z01High.puddles);
  assert.equal(z01Std.volumetricShafts, 0);
  assert.ok(z01High.volumetricShafts >= 1);

  // Lab zones always receive reagent racks, workstations, and glassware
  const z16High = getZoneDetailBudget('Z16', 'F0', 'high');
  assert.equal(getZoneNarrativeProfile('Z16'), 'lab');
  assert.ok(z16High.workstations >= 1);
  assert.ok(z16High.reagentRacks >= 1);
  assert.ok(z16High.glasswareSets >= 2);
  assert.ok(z16High.valveManifolds >= 1);

  // Blueprint Z00 stays clean without room clutter
  const z00Ultra = getZoneDetailBudget('Z00', 'F0', 'ultra');
  assert.equal(z00Ultra.puddles, 0);
  assert.equal(z00Ultra.fireStations, 0);
  assert.equal(z00Ultra.includeBaseboards, false);

  // Larger scale presets expand budgets without exceeding sane caps
  const z02C = getZoneDetailBudget('Z02', 'C', 'ultra');
  assert.ok(z02C.puddles <= 8);
  assert.ok(z02C.extraPapers <= 160);
  assert.ok(z02C.danglingCableBundles <= 8);
  assert.ok(Object.keys(QUALITY_PROFILES).length === 3);
});
