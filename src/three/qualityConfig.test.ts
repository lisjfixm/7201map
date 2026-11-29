import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUALITY_ORDER,
  QUALITY_PROFILES,
  detectRecommendedQuality,
  getQualityProfile,
  getZoneDetailBudget,
  getZoneNarrativeProfile,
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
