import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONE_MAP, type ZoneId } from '../data/laboratoryData';
import type { ScalePreset } from '../data/scaleExpansionData';
import type { QualityPreset, ZoneNarrativeProfile } from './qualityConfig';
import {
  DEFAULT_ZONE_NARRATIVE_PROFILE,
  QUALITY_ORDER,
  QUALITY_PROFILES,
  detectRecommendedQuality,
  getQualityProfile,
  getZoneDetailBudget,
  getZoneNarrativeProfile,
  isSoftwareGlRendererName,
  planContextRestore,
  resolveBulkheadTone,
  resolveComposerFailureFallback,
  resolveFogDensity,
  resolveHemiFill,
  resolveParticleCount,
  resolveParticlesEnabled,
  resolveRenderPath,
  resolveRestoreExposure,
  resolveRendererDegradation,
  resolveRestoreDimensions,
  resolveShadowSettings,
  SAFE_FALLBACK_EXPOSURE,
  scaleInstancedClutterCount,
  selectDetailTierCount,
  shouldAttemptComposer,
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

test('isSoftwareGlRendererName covers softpipe and case-insensitive matches, rejects mobile / discrete GPUs', () => {
  for (const name of ['softpipe', 'SwiftShader', 'swiftshader', 'LLVMPIPE', 'Basic Render', 'Software Renderer']) {
    assert.equal(isSoftwareGlRendererName(name), true, `software: ${name}`);
  }
  for (const name of [
    'AMD Radeon RX 7900 XT',
    'Intel Iris Xe Graphics',
    'Mali-G710 MC10',
    'Adreno 740',
    'Apple A17 Pro GPU',
    'NVIDIA GeForce GTX 1660',
  ]) {
    assert.equal(isSoftwareGlRendererName(name), false, `gpu: ${name}`);
  }
});

test('resolveRendererDegradation software branch ignores requested DPR/cap and cuts all GPU-side switches', () => {
  const p = resolveRendererDegradation({
    isSoftwareGl: true,
    devicePixelRatio: 5,
    pixelRatioCap: 3,
    enableShadows: true,
    enablePostProcessing: true,
  });
  assert.equal(p.pixelRatio, 1);
  assert.equal(p.shadowsEnabled, false);
  assert.equal(p.postProcessingEnabled, false);
  assert.equal(p.dampingEnabled, false);
});

test('resolveRendererDegradation clamps negative / non-finite DPR and cap to safe defaults on the GPU path', () => {
  const p = resolveRendererDegradation({
    isSoftwareGl: false,
    devicePixelRatio: -2,
    pixelRatioCap: -1,
    enableShadows: true,
    enablePostProcessing: true,
  });
  assert.equal(p.pixelRatio, 1);
  assert.equal(p.shadowsEnabled, true);
  assert.equal(p.postProcessingEnabled, true);
  assert.equal(p.dampingEnabled, true);
});

test('every quality profile exposes a complete, well-typed field set', () => {
  const expectedKeys = new Set<keyof ReturnType<typeof getQualityProfile>>([
    'id', 'label', 'shortLabel', 'description', 'detailTier', 'pixelRatioCap',
    'shadowMapSize', 'enableShadows', 'normalScaleMultiplier', 'envMapIntensityMultiplier',
    'clearcoatMultiplier', 'clutterMultiplier', 'puddleMultiplier', 'enablePostProcessing',
    'bloomStrength', 'bloomRadius', 'bloomThreshold', 'enableVolumetricShafts',
    'maxExtraLights', 'exposure',
    'hemiFillMultiplier', 'fogDensityMultiplier', 'maxShadowLights',
    'shadowType', 'shadowRadius', 'shadowNormalBias', 'shadowBias',
    'enableParticles', 'particleDensityMultiplier',
  ]);
  const tiers = { standard: 1, high: 2, ultra: 3 } as const;
  for (const preset of QUALITY_ORDER) {
    const qp = getQualityProfile(preset);
    assert.deepEqual(new Set(Object.keys(qp) as Array<keyof typeof qp>), expectedKeys);
    assert.equal(qp.detailTier, tiers[preset]);
    assert.ok(qp.pixelRatioCap > 0);
    assert.ok([512, 1024, 2048].includes(qp.shadowMapSize));
    for (const key of ['normalScaleMultiplier', 'envMapIntensityMultiplier', 'clearcoatMultiplier',
      'clutterMultiplier', 'puddleMultiplier', 'bloomStrength', 'bloomRadius',
      'bloomThreshold', 'exposure'] as const) {
      assert.ok(Number.isFinite(qp[key]), `${preset} ${key} finite`);
    }
    assert.equal(typeof qp.enableShadows, 'boolean');
    assert.equal(typeof qp.enablePostProcessing, 'boolean');
    assert.equal(typeof qp.enableVolumetricShafts, 'boolean');
    assert.ok(qp.maxExtraLights >= 0);
  }
});

test('getQualityProfile degrades an unrecognized or nullish preset to the standard profile', () => {
  const standard = QUALITY_PROFILES.standard;
  assert.equal(getQualityProfile('nope' as QualityPreset), standard);
  assert.equal(getQualityProfile(undefined as unknown as QualityPreset), standard);
  assert.equal(getQualityProfile(null as unknown as QualityPreset), standard);
});

test('detectRecommendedQuality treats non-finite viewport / core counts as neutral desktop defaults', () => {
  assert.equal(
    detectRecommendedQuality({
      userAgent: 'desktop',
      viewportWidth: Number.NaN,
      hardwareConcurrency: Number.NaN,
    }),
    'high',
  );
});

test('detectRecommendedQuality draws the 768px viewport and 2-core boundaries and defaults to high', () => {
  // Missing params resolve to a desktop-class high recommendation.
  assert.equal(detectRecommendedQuality({}), 'high');
  // Width boundary: below 768 stays standard; 768 and above can reach high.
  assert.equal(detectRecommendedQuality({ userAgent: 'desktop', viewportWidth: 767, hardwareConcurrency: 8 }), 'standard');
  assert.equal(detectRecommendedQuality({ userAgent: 'desktop', viewportWidth: 768, hardwareConcurrency: 8 }), 'high');
  // Core boundary: 2 or fewer stays standard; 3+ can reach high.
  assert.equal(detectRecommendedQuality({ userAgent: 'desktop', viewportWidth: 1440, hardwareConcurrency: 2 }), 'standard');
  assert.equal(detectRecommendedQuality({ userAgent: 'desktop', viewportWidth: 1440, hardwareConcurrency: 3 }), 'high');
  // Mobile UA stays standard even on a wide desktop-class viewport.
  assert.equal(
    detectRecommendedQuality({ userAgent: 'Mozilla/5.0 (Android 14; Pixel 8) Mobile', viewportWidth: 1440, hardwareConcurrency: 8 }),
    'standard',
  );
});

test('resolveRestoreDimensions falls back through viewport and 1280x720 defaults and stays finite', () => {
  // Container size wins when present.
  assert.deepEqual(
    resolveRestoreDimensions({ containerWidth: 900, containerHeight: 600, viewportWidth: 1280, viewportHeight: 720 }),
    { width: 900, height: 600, aspect: 1.5 },
  );
  // Missing container falls back to viewport size.
  assert.deepEqual(
    resolveRestoreDimensions({ viewportWidth: 1024, viewportHeight: 768 }),
    { width: 1024, height: 768, aspect: 1024 / 768 },
  );
  // Nothing available falls back to 1280x720.
  assert.deepEqual(
    resolveRestoreDimensions({}),
    { width: 1280, height: 720, aspect: 1280 / 720 },
  );
  // Zero / non-positive values are treated as absent; both sides clamp to at least 1.
  const dims = resolveRestoreDimensions({ containerWidth: 0, containerHeight: -5, viewportWidth: 0, viewportHeight: 0 });
  assert.equal(dims.width, 1280);
  assert.equal(dims.height, 720);
  assert.ok(dims.aspect > 0 && Number.isFinite(dims.aspect));
  const minimal = resolveRestoreDimensions({ containerWidth: 0, containerHeight: 0, viewportWidth: 0, viewportHeight: 0 });
  assert.ok(minimal.width >= 1 && minimal.height >= 1);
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

// Authored profile for every registered zone; the resolver must keep these
// mappings byte-for-byte unchanged.
const EXPECTED_ZONE_PROFILES: Record<ZoneId, ZoneNarrativeProfile> = {
  Z00: 'blueprint',
  Z01: 'dorm',
  Z06: 'dorm',
  Z28: 'dorm',
  Z02: 'corridor',
  Z11: 'corridor',
  Z14: 'corridor',
  Z20: 'corridor',
  Z03: 'stair_shaft',
  Z04: 'stair_shaft',
  Z05: 'lobby',
  Z07: 'archive',
  Z08: 'archive',
  Z09: 'archive',
  Z23: 'archive',
  Z10: 'surveillance',
  Z12: 'surveillance',
  Z13: 'surveillance',
  Z24: 'surveillance',
  Z15: 'lab',
  Z16: 'lab',
  Z22: 'lab',
  Z25: 'lab',
  Z26: 'lab',
  Z17: 'cold',
  Z18: 'core',
  Z19: 'core',
  Z27: 'core',
  Z21: 'mirror',
  Z29: 'mirror',
  Z30: 'model_pack',
  Z31: 'model_pack',
  Z32: 'model_pack',
  Z35: 'model_pack',
  Z38: 'model_pack',
  Z40: 'model_pack',
  Z43: 'model_pack',
};

test('getZoneNarrativeProfile keeps the authored profile of every registered zone unchanged', () => {
  const registered = Object.keys(ZONE_MAP) as ZoneId[];
  assert.deepEqual([...registered].sort(), Object.keys(EXPECTED_ZONE_PROFILES).sort());
  for (const zoneId of registered) {
    assert.equal(
      getZoneNarrativeProfile(zoneId),
      EXPECTED_ZONE_PROFILES[zoneId],
      `${zoneId} profile must stay authored`,
    );
  }
});

test('getZoneNarrativeProfile degrades unknown, empty and non-string ids to the neutral fallback without throwing', () => {
  for (const bad of [
    'Z99',
    '',
    'z01',
    0,
    42,
    null,
    undefined,
    true,
    {},
    [],
  ] as unknown[]) {
    assert.equal(
      getZoneNarrativeProfile(bad as ZoneId),
      DEFAULT_ZONE_NARRATIVE_PROFILE,
      `input ${JSON.stringify(bad)}`,
    );
  }
  // The fallback is itself a valid union member and keeps the generic warm tone.
  assert.equal(DEFAULT_ZONE_NARRATIVE_PROFILE, 'dorm');
  assert.equal(resolveBulkheadTone(DEFAULT_ZONE_NARRATIVE_PROFILE), 'warm');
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

test('getZoneDetailBudget scales monotonically across quality tiers and respects room profiles', () => {  const z01Std = getZoneDetailBudget('Z01', 'F0', 'standard');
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

test('scaleInstancedClutterCount stays monotonic across tiers and restores base at tier 3', () => {
  for (const base of [1, 6, 10, 24, 32, 48, 75, 100, 160]) {
    const tier1 = scaleInstancedClutterCount(base, 1);
    const tier2 = scaleInstancedClutterCount(base, 2);
    const tier3 = scaleInstancedClutterCount(base, 3);
    assert.ok(tier1 <= tier2, `tier1 <= tier2 for base ${base}: ${tier1} > ${tier2}`);
    assert.ok(tier2 <= tier3, `tier2 <= tier3 for base ${base}: ${tier2} > ${tier3}`);
    assert.equal(tier3, base, `tier3 restores base for base ${base}`);
    assert.ok(tier1 >= 0 && tier2 >= 0 && tier3 >= 0, `no negative counts for base ${base}`);
  }
});

test('scaleInstancedClutterCount maps presets to their detail tiers with the documented multipliers', () => {
  assert.equal(scaleInstancedClutterCount(100, 'standard'), 55);
  assert.equal(scaleInstancedClutterCount(100, 'high'), 80);
  assert.equal(scaleInstancedClutterCount(100, 'ultra'), 100);
  for (const base of [12, 36, 64]) {
    const std = scaleInstancedClutterCount(base, 'standard');
    const high = scaleInstancedClutterCount(base, 'high');
    const ultra = scaleInstancedClutterCount(base, 'ultra');
    assert.ok(std <= high && high <= ultra);
    assert.equal(ultra, base);
  }
});

test('scaleInstancedClutterCount returns 0 for zero, negative, or non-finite base counts', () => {
  assert.equal(scaleInstancedClutterCount(0, 'high'), 0);
  assert.equal(scaleInstancedClutterCount(-10, 'high'), 0);
  assert.equal(scaleInstancedClutterCount(-0.5, 1), 0);
  assert.equal(scaleInstancedClutterCount(NaN, 'high'), 0);
  assert.equal(scaleInstancedClutterCount(Infinity, 'ultra'), 0);
  assert.equal(scaleInstancedClutterCount(-Infinity, 'standard'), 0);
  assert.equal(scaleInstancedClutterCount(0.2, 3), 0);
});

test('B4B5 and puzzle room detail budgets stay monotonic across quality tiers and keep puzzle slots empty', () => {
  const b4b5Zones = ['Z14', 'Z15', 'Z16', 'Z17', 'Z18', 'Z19', 'Z20', 'Z21'] as const;
  const puzzleZones = ['Z22', 'Z23', 'Z24', 'Z25', 'Z26', 'Z27', 'Z28', 'Z29'] as const;
  const puzzleRoomSet = new Set<ZoneId>(puzzleZones);

  for (const zoneId of [...b4b5Zones, ...puzzleZones]) {
    const std = getZoneDetailBudget(zoneId, 'F0', 'standard');
    const high = getZoneDetailBudget(zoneId, 'F0', 'high');
    const ultra = getZoneDetailBudget(zoneId, 'F0', 'ultra');

    for (const field of ['extraPapers', 'extraRubble', 'extraScuffs', 'puddles'] as const) {
      assert.ok(std[field] <= high[field], `${zoneId} ${field} standard <= high`);
      assert.ok(high[field] <= ultra[field], `${zoneId} ${field} high <= ultra`);
      assert.ok(std[field] >= 0 && high[field] >= 0 && ultra[field] >= 0, `${zoneId} ${field} non-negative`);
    }

    // Puzzle rooms keep lab workstations, reagent racks and server cabinets out of the navigable loop.
    if (puzzleRoomSet.has(zoneId)) {
      assert.equal(std.workstations, 0, `${zoneId} workstation guard`);
      assert.equal(std.reagentRacks, 0, `${zoneId} reagent rack guard`);
      assert.equal(std.serverCabinets, 0, `${zoneId} server cabinet guard`);
      assert.equal(high.workstations, 0);
      assert.equal(high.reagentRacks, 0);
      assert.equal(high.serverCabinets, 0);
    }
  }
});

test('ceremonial mirror rooms keep walkway-clearing fixture budgets at zero across every tier', () => {
  const ceremonial = ['Z20', 'Z21', 'Z29'] as const;
  const walkwayFields = [
    'overturnedFurniture',
    'pushCarts',
    'valveManifolds',
    'breakerBoxes',
    'ventGrilles',
    'fireStations',
    'danglingCableBundles',
    'volumetricShafts',
  ] as const;
  for (const zoneId of ceremonial) {
    for (const quality of ['standard', 'high', 'ultra'] as const) {
      const budget = getZoneDetailBudget(zoneId, 'F0', quality);
      for (const field of walkwayFields) {
        assert.equal(budget[field], 0, `${zoneId} ${quality} ${field} must stay clear`);
      }
    }
  }
});

test('B4B5 / puzzle authored clutter bases scale monotonically, never go negative, and never exceed authored density', () => {
  // [zoneId, papers, rubble, scuffs] authored bases consumed via scaleInstancedClutterCount.
  const authored: Array<[ZoneId, number, number, number]> = [
    ['Z15', 32, 64, 42],
    ['Z16', 36, 40, 26],
    ['Z18', 24, 82, 44],
    ['Z19', 32, 96, 44],
    ['Z20', 26, 22, 18],
    ['Z22', 6, 28, 18],
    ['Z23', 26, 10, 14],
    ['Z24', 10, 20, 14],
    ['Z28', 16, 8, 10],
  ];
  for (const [zoneId, papers, rubble, scuffs] of authored) {
    for (const base of [papers, rubble, scuffs]) {
      const tier1 = scaleInstancedClutterCount(base, 1);
      const tier2 = scaleInstancedClutterCount(base, 2);
      const tier3 = scaleInstancedClutterCount(base, 3);
      assert.ok(tier1 >= 0 && tier2 >= 0 && tier3 >= 0, `${zoneId} base ${base} non-negative`);
      assert.ok(tier1 <= tier2 && tier2 <= tier3, `${zoneId} base ${base} monotonic`);
      assert.ok(tier1 <= base, `${zoneId} base ${base} low tier never exceeds authored density`);
      assert.equal(tier3, base, `${zoneId} base ${base} tier 3 restores base`);
    }
  }
});

test('scaleInstancedClutterCount degrades illegal or non-finite tiers to the default tier 2 without going negative', () => {
  const defaults = [
    0,
    4,
    -1,
    NaN,
    Infinity,
    undefined,
    'foo',
  ] as unknown as Array<QualityPreset | 1 | 2 | 3>;
  for (const bad of defaults) {
    const count = scaleInstancedClutterCount(100, bad);
    assert.equal(count, 80, `illegal tier ${String(bad)} degrades to tier 2`);
    assert.ok(count >= 0);
  }
  // Garbage base still guards to zero even with a bad tier.
  assert.equal(scaleInstancedClutterCount(NaN, 'nope' as QualityPreset), 0);
});

// ---- Slice B: WebGL degradation gating and composer/restore path headless coverage ----

test('isSoftwareGlRendererName rejects nullish, whitespace and numeric garbage and keeps real GPUs out', () => {
  assert.equal(isSoftwareGlRendererName(null as unknown as string), false);
  assert.equal(isSoftwareGlRendererName(undefined as unknown as string), false);
  assert.equal(isSoftwareGlRendererName('   '), false);
  assert.equal(isSoftwareGlRendererName(42 as unknown as string), false);
  // A real GPU must not match the software pattern even when its name contains ordinary words.
  for (const name of ['NVIDIA GeForce RTX 3060 Laptop GPU', 'Intel UHD Graphics 770', 'PowerVR Rogue G6100']) {
    assert.equal(isSoftwareGlRendererName(name), false, name);
  }
});

test('resolveRendererDegradation software branch always cuts shadows, post and damping regardless of requested switches', () => {
  for (const enableShadows of [true, false]) {
    for (const enablePostProcessing of [true, false]) {
      const p = resolveRendererDegradation({
        isSoftwareGl: true,
        devicePixelRatio: 4,
        pixelRatioCap: 2,
        enableShadows,
        enablePostProcessing,
      });
      assert.equal(p.pixelRatio, 1);
      assert.equal(p.shadowsEnabled, false);
      assert.equal(p.postProcessingEnabled, false);
      assert.equal(p.dampingEnabled, false);
    }
  }
});

test('resolveRendererDegradation clamps pixel ratio to the cap, preserves below-cap DPR, and guards non-finite DPR/cap', () => {
  // DPR above the cap is clamped down to the cap.
  const above = resolveRendererDegradation({
    isSoftwareGl: false, devicePixelRatio: 4, pixelRatioCap: 1.25, enableShadows: true, enablePostProcessing: true,
  });
  assert.equal(above.pixelRatio, 1.25);
  // DPR below the cap is kept as-is.
  const below = resolveRendererDegradation({
    isSoftwareGl: false, devicePixelRatio: 0.6, pixelRatioCap: 1.25, enableShadows: true, enablePostProcessing: false,
  });
  assert.equal(below.pixelRatio, 0.6);
  // Infinite / negative DPR and cap both fall back to a safe 1:1 ratio.
  for (const badDpr of [NaN, Infinity, -Infinity, -3, 0]) {
    for (const badCap of [NaN, Infinity, -1, 0]) {
      const guarded = resolveRendererDegradation({
        isSoftwareGl: false, devicePixelRatio: badDpr, pixelRatioCap: badCap, enableShadows: false, enablePostProcessing: true,
      });
      assert.equal(guarded.pixelRatio, 1, `dpr ${badDpr} cap ${badCap}`);
      assert.equal(guarded.shadowsEnabled, false);
      assert.equal(guarded.postProcessingEnabled, true);
      assert.equal(guarded.dampingEnabled, true);
    }
  }
});

test('resolveRendererDegradation exposes only the four renderer switches and never carries light color, eye height or door width', () => {
  const p = resolveRendererDegradation({
    isSoftwareGl: false, devicePixelRatio: 2, pixelRatioCap: 2, enableShadows: true, enablePostProcessing: true,
  });
  assert.deepEqual(
    new Set(Object.keys(p)),
    new Set(['pixelRatio', 'shadowsEnabled', 'postProcessingEnabled', 'dampingEnabled']),
  );
  // Design-locked authored values are not routed through the degradation path.
  assert.ok(!('exposure' in p));
  assert.ok(!('lightColor' in p));
  assert.ok(!('eyeHeight' in p));
  assert.ok(!('doorWidth' in p));
});

test('resolveRestoreDimensions degrades non-finite / negative container and viewport sizes to 1280x720 and keeps aspect finite', () => {
  const garbage = resolveRestoreDimensions({
    containerWidth: NaN,
    containerHeight: Infinity,
    viewportWidth: -10,
    viewportHeight: -0.2,
  });
  assert.equal(garbage.width, 1280);
  assert.equal(garbage.height, 720);
  assert.ok(Number.isFinite(garbage.aspect) && garbage.aspect > 0);

  // Container garbage falls back to a valid viewport on the corresponding side.
  const mixed = resolveRestoreDimensions({
    containerWidth: NaN,
    containerHeight: 300,
    viewportWidth: 800,
    viewportHeight: NaN,
  });
  assert.equal(mixed.width, 800);
  assert.equal(mixed.height, 300);
  assert.ok(Number.isFinite(mixed.aspect));

  // One-sided viewport availability still lands on the 1280x720 default for the missing side.
  const oneSided = resolveRestoreDimensions({ viewportWidth: 1000 });
  assert.equal(oneSided.width, 1000);
  assert.equal(oneSided.height, 720);

  // Both sides clamp to at least 1 even when every input is zero or negative.
  const minimal = resolveRestoreDimensions({
    containerWidth: 0, containerHeight: -1, viewportWidth: -0.1, viewportHeight: 0,
  });
  assert.ok(minimal.width >= 1 && minimal.height >= 1);
  assert.ok(Number.isFinite(minimal.aspect));
});

test('shouldAttemptComposer returns true only for a real GPU context whose profile wants post-processing', () => {
  assert.equal(shouldAttemptComposer({ isSoftwareGl: true, enablePostProcessing: true }), false);
  assert.equal(shouldAttemptComposer({ isSoftwareGl: true, enablePostProcessing: false }), false);
  assert.equal(shouldAttemptComposer({ isSoftwareGl: false, enablePostProcessing: false }), false);
  assert.equal(shouldAttemptComposer({ isSoftwareGl: false, enablePostProcessing: true }), true);
});

test('resolveRenderPath selects composer only when GPU context, composer instance and post-processing all align', () => {
  assert.equal(
    resolveRenderPath({ isSoftwareGl: false, hasComposer: true, enablePostProcessing: true }),
    'composer',
  );
  // Software GL never renders through the composer, even if a composer object somehow exists.
  assert.equal(
    resolveRenderPath({ isSoftwareGl: true, hasComposer: true, enablePostProcessing: true }),
    'direct',
  );
  // Missing composer instance falls back to direct rendering.
  assert.equal(
    resolveRenderPath({ isSoftwareGl: false, hasComposer: false, enablePostProcessing: true }),
    'direct',
  );
  // Post-processing disabled by the active profile falls back to direct rendering.
  assert.equal(
    resolveRenderPath({ isSoftwareGl: false, hasComposer: true, enablePostProcessing: false }),
    'direct',
  );
});

test('planContextRestore software-GL plan drops composer, direct renders, and closes all GPU-side switches', () => {
  const plan = planContextRestore({
    isSoftwareGl: true,
    enableShadows: true,
    enablePostProcessing: true,
    devicePixelRatio: 3,
    pixelRatioCap: 1.75,
    containerWidth: 1000,
    containerHeight: 600,
    viewportWidth: 1280,
    viewportHeight: 720,
  });
  assert.equal(plan.attemptComposer, false);
  assert.equal(plan.renderPath, 'direct');
  assert.equal(plan.degradation.pixelRatio, 1);
  assert.equal(plan.degradation.shadowsEnabled, false);
  assert.equal(plan.degradation.postProcessingEnabled, false);
  assert.equal(plan.degradation.dampingEnabled, false);
  assert.deepEqual(plan.dimensions, { width: 1000, height: 600, aspect: 1000 / 600 });
});

test('planContextRestore GPU plan keeps composer eligibility, preserves requested switches and clamps pixel ratio', () => {
  const plan = planContextRestore({
    isSoftwareGl: false,
    enableShadows: true,
    enablePostProcessing: true,
    devicePixelRatio: 3,
    pixelRatioCap: 1.75,
    containerWidth: 900,
    containerHeight: 600,
    viewportWidth: 1280,
    viewportHeight: 720,
  });
  assert.equal(plan.attemptComposer, true);
  assert.equal(plan.renderPath, 'composer');
  assert.equal(plan.degradation.pixelRatio, 1.75);
  assert.equal(plan.degradation.shadowsEnabled, true);
  assert.equal(plan.degradation.postProcessingEnabled, true);
  assert.equal(plan.degradation.dampingEnabled, true);
  assert.deepEqual(plan.dimensions, { width: 900, height: 600, aspect: 1.5 });
});

test('planContextRestore guards non-finite restore dimensions and DPR/cap without throwing', () => {
  assert.doesNotThrow(() => {
    const plan = planContextRestore({
      isSoftwareGl: false,
      enableShadows: true,
      enablePostProcessing: false,
      devicePixelRatio: NaN,
      pixelRatioCap: -2,
      containerWidth: Infinity,
      containerHeight: NaN,
      viewportWidth: -8,
      viewportHeight: 0,
    });
    assert.equal(plan.dimensions.width, 1280);
    assert.equal(plan.dimensions.height, 720);
    assert.ok(Number.isFinite(plan.dimensions.aspect) && plan.dimensions.aspect > 0);
    assert.equal(plan.degradation.pixelRatio, 1);
    // Post disabled: no composer on restore even on a real GPU.
    assert.equal(plan.attemptComposer, false);
    assert.equal(plan.renderPath, 'direct');
  });
});

test('planContextRestore never throws across a sweep of nullish, NaN, Infinity and negative restore inputs', () => {
  const numericGarbage = [NaN, Infinity, -Infinity, -3, 0, 0.25];
  const dimGarbage: Array<number | undefined | null> = [undefined, null, NaN, Infinity, -Infinity, -3, 0];
  for (const isSoftwareGl of [true, false]) {
    for (const enableShadows of [true, false]) {
      for (const enablePostProcessing of [true, false]) {
        for (const bad of numericGarbage) {
          for (const dim of dimGarbage) {
            const dimValue = (dim === null ? undefined : dim) as number | undefined;
            assert.doesNotThrow(() => {
              const plan = planContextRestore({
                isSoftwareGl,
                enableShadows,
                enablePostProcessing,
                devicePixelRatio: bad,
                pixelRatioCap: bad,
                containerWidth: dimValue,
                containerHeight: dimValue,
                viewportWidth: dimValue,
                viewportHeight: dimValue,
              });
              assert.ok(plan.dimensions.width >= 1);
              assert.ok(plan.dimensions.height >= 1);
              assert.ok(Number.isFinite(plan.dimensions.aspect));
              assert.ok(Number.isFinite(plan.degradation.pixelRatio) && plan.degradation.pixelRatio > 0);
              assert.ok(typeof plan.attemptComposer === 'boolean');
              assert.ok(plan.renderPath === 'composer' || plan.renderPath === 'direct');
            });
          }
        }
      }
    }
  }
});

test('resolveRestoreExposure preserves authored finite positive exposure and falls back to the safe value otherwise', () => {
  assert.equal(resolveRestoreExposure(0.78), 0.78);
  assert.equal(resolveRestoreExposure(0.82), 0.82);
  assert.equal(resolveRestoreExposure(0.86), 0.86);
  for (const bad of [NaN, Infinity, -Infinity, 0, -0.5, -10]) {
    assert.equal(resolveRestoreExposure(bad), SAFE_FALLBACK_EXPOSURE, `exposure ${bad}`);
  }
});

test('resolveComposerFailureFallback drops composer and bloom pass and lands on direct rendering without throwing', () => {
  assert.doesNotThrow(() => {
    const fallback = resolveComposerFailureFallback();
    assert.equal(fallback.composer, null);
    assert.equal(fallback.bloomPass, null);
    assert.equal(fallback.renderPath, 'direct');
  });
  // Repeated fallback calls stay stable and never carry a composer reference.
  const first = resolveComposerFailureFallback();
  const second = resolveComposerFailureFallback();
  assert.deepEqual(first, second);
});

test('every quality profile keeps a finite authored exposure and gates post-processing exactly as documented', () => {
  for (const preset of QUALITY_ORDER) {
    const qp = getQualityProfile(preset);
    assert.ok(Number.isFinite(qp.exposure) && qp.exposure > 0);
    assert.equal(resolveRestoreExposure(qp.exposure), qp.exposure);
  }
  assert.equal(QUALITY_PROFILES.standard.enablePostProcessing, false);
  assert.equal(QUALITY_PROFILES.high.enablePostProcessing, true);
  assert.equal(QUALITY_PROFILES.ultra.enablePostProcessing, true);
  // Standard tier keeps shadows on at the profile level; the software-GL degrade path is what switches them off.
  for (const preset of QUALITY_ORDER) {
    assert.equal(getQualityProfile(preset).enableShadows, true);
  }
});

// ---- Slice C (vdb 0.23): clutter-tier multiplier boundaries & budget layering validation ----

const ALL_ZONE_IDS: ZoneId[] = [
  'Z00','Z01','Z02','Z03','Z04','Z05','Z06','Z07','Z08','Z09','Z10',
  'Z11','Z12','Z13','Z14','Z15','Z16','Z17','Z18','Z19','Z20','Z21',
  'Z22','Z23','Z24','Z25','Z26','Z27','Z28','Z29','Z30','Z31','Z32',
  'Z35','Z38','Z40','Z43',
];
const ALL_SCALES: ScalePreset[] = ['F0', 'A', 'B', 'C'];
const BUDGET_NUMERIC_FIELDS = [
  'fileClusters','overturnedFurniture','pushCarts','extraPapers','extraRubble','extraScuffs',
  'valveManifolds','breakerBoxes','ventGrilles','workstations','reagentRacks',
  'glasswareSets','serverCabinets','fireStations','danglingCableBundles',
  'puddles','practicalBulkheads','volumetricShafts',
] as const;

test('scaleInstancedClutterCount applies the documented 0.55 / 0.8 / 1.0 tier multipliers exactly', () => {
  // Exact multiplier boundaries on a base that rounds cleanly at every tier.
  assert.equal(scaleInstancedClutterCount(100, 1), 55);
  assert.equal(scaleInstancedClutterCount(100, 2), 80);
  assert.equal(scaleInstancedClutterCount(100, 3), 100);
  // Preset names map onto their detail tier through the same multipliers.
  assert.equal(scaleInstancedClutterCount(100, 'standard'), 55);
  assert.equal(scaleInstancedClutterCount(100, 'high'), 80);
  assert.equal(scaleInstancedClutterCount(100, 'ultra'), 100);
  // Every result is a non-negative integer for a spread of authored bases.
  for (const base of [1, 3, 7, 12, 24, 36, 48, 64, 75, 96, 120, 160]) {
    for (const tier of [1, 2, 3] as const) {
      const count = scaleInstancedClutterCount(base, tier);
      assert.ok(Number.isInteger(count), `base ${base} tier ${tier} integer`);
      assert.ok(count >= 0, `base ${base} tier ${tier} non-negative`);
    }
  }
});

test('scaleInstancedClutterCount returns 0 for zero, negative, and non-finite bases without an illegal tier leaking through', () => {
  for (const bad of [0, -1, -0.25, -100, NaN, Infinity, -Infinity, 0.4]) {
    for (const tier of [1, 2, 3, 'standard', 'high', 'ultra'] as const) {
      assert.equal(scaleInstancedClutterCount(bad, tier), 0, `base ${bad} tier ${String(tier)}`);
    }
  }
});

test('getZoneDetailBudget stays monotonic per field across standard/high/ultra for every zone and scale', () => {
  // A higher tier must never return a strictly smaller authored count. Fields that are
  // flattened against an upper bound legitimately stay equal across tiers; only a strict
  // decrease (high < standard or ultra < high) is a regression.
  for (const zoneId of ALL_ZONE_IDS) {
    for (const scale of ALL_SCALES) {
      const std = getZoneDetailBudget(zoneId, scale, 'standard');
      const high = getZoneDetailBudget(zoneId, scale, 'high');
      const ultra = getZoneDetailBudget(zoneId, scale, 'ultra');
      for (const field of BUDGET_NUMERIC_FIELDS) {
        assert.ok(
          std[field] <= high[field],
          `${zoneId} ${scale} ${field}: standard ${std[field]} > high ${high[field]}`,
        );
        assert.ok(
          high[field] <= ultra[field],
          `${zoneId} ${scale} ${field}: high ${high[field]} > ultra ${ultra[field]}`,
        );
        assert.ok(std[field] >= 0 && high[field] >= 0 && ultra[field] >= 0,
          `${zoneId} ${scale} ${field} non-negative`);
      }
    }
  }
});

test('compact and puzzle rooms cap overturned furniture and push carts at one, ceremonial halls keep both clear', () => {
  const compactF0: ZoneId[] = ['Z01','Z06','Z08','Z10','Z12','Z14','Z16','Z23','Z24','Z26','Z28'];
  const puzzleRooms: ZoneId[] = ['Z22','Z23','Z24','Z25','Z26','Z27','Z28','Z29'];
  const ceremonial: ZoneId[] = ['Z20','Z21','Z29'];

  for (const zoneId of compactF0) {
    const budget = getZoneDetailBudget(zoneId, 'F0', 'ultra');
    assert.ok(budget.overturnedFurniture <= 1, `${zoneId} F0 overturned cap`);
    assert.ok(budget.pushCarts <= 1, `${zoneId} F0 push-cart cap`);
  }
  for (const zoneId of puzzleRooms) {
    const budget = getZoneDetailBudget(zoneId, 'F0', 'ultra');
    assert.ok(budget.overturnedFurniture <= 1, `${zoneId} F0 puzzle overturned cap`);
    assert.ok(budget.pushCarts <= 1, `${zoneId} F0 puzzle push-cart cap`);
  }
  for (const zoneId of ceremonial) {
    for (const quality of ['standard', 'high', 'ultra'] as const) {
      const budget = getZoneDetailBudget(zoneId, 'F0', quality);
      assert.equal(budget.overturnedFurniture, 0, `${zoneId} ${quality} overturned clear`);
      assert.equal(budget.pushCarts, 0, `${zoneId} ${quality} cart clear`);
    }
  }
});

test('monster landing zones and corridor doorways do not get topped to a stance-blocking overturned/cart budget on the F0 footprint', () => {
  // Locked monster landings: muwen Z07, gongzhan Z11, qixun Z15, luoyu Z18.
  const monsterZones: ZoneId[] = ['Z07', 'Z11', 'Z15', 'Z18'];
  const doorwayCorridors: ZoneId[] = ['Z02', 'Z11', 'Z14'];
  const guarded = [...new Set([...monsterZones, ...doorwayCorridors])];

  for (const zoneId of guarded) {
    const std = getZoneDetailBudget(zoneId, 'F0', 'standard');
    const high = getZoneDetailBudget(zoneId, 'F0', 'high');
    const ultra = getZoneDetailBudget(zoneId, 'F0', 'ultra');
    // Standard tier clears the walkway; high/ultra stay within a non-blocking floor count.
    assert.equal(std.overturnedFurniture, 0, `${zoneId} standard overturned clear`);
    assert.equal(std.pushCarts, 0, `${zoneId} standard cart clear`);
    for (const budget of [high, ultra]) {
      assert.ok(budget.overturnedFurniture <= 3, `${zoneId} overturned stance guard`);
      assert.ok(budget.pushCarts <= 1, `${zoneId} cart stance guard`);
    }
  }
});

test('resolveBulkheadTone maps core to red, lab/cold/surveillance to cold, and every other profile to warm', () => {
  assert.equal(resolveBulkheadTone('core'), 'red');
  for (const profile of ['lab', 'cold', 'surveillance'] as const) {
    assert.equal(resolveBulkheadTone(profile), 'cold', profile);
  }
  for (const profile of ['blueprint', 'dorm', 'corridor', 'stair_shaft', 'lobby', 'archive', 'mirror', 'model_pack'] as const) {
    assert.equal(resolveBulkheadTone(profile), 'warm', profile);
  }
});

test('selectDetailTierCount resolves presets to tiers, falls back to tier 2 on illegal input, and preserves generic values', () => {
  assert.equal(selectDetailTierCount(1, 1, 1, 2), 1);
  assert.equal(selectDetailTierCount(2, 1, 1, 2), 1);
  assert.equal(selectDetailTierCount(3, 1, 1, 2), 2);
  assert.equal(selectDetailTierCount('standard', 'a', 'b', 'c'), 'a');
  assert.equal(selectDetailTierCount('high', 'a', 'b', 'c'), 'b');
  assert.equal(selectDetailTierCount('ultra', 'a', 'b', 'c'), 'c');
  // Illegal / non-finite tier falls back to the default tier 2 branch.
  const badTiers = [0, 4, -1, NaN, undefined, 'foo'] as unknown as Array<QualityPreset | 1 | 2 | 3>;
  for (const bad of badTiers) {
    assert.equal(selectDetailTierCount(bad, 10, 20, 30), 20, `bad tier ${String(bad)}`);
  }
  // Generic (non-numeric) authored values are carried through unchanged.
  assert.deepEqual(selectDetailTierCount(3, ['x'], ['y'], ['z']), ['z']);
});

// ---- R16 render-pipeline guards: particles, shadows, fog and hemi fill ----

test('profile shadow budgets grow standard → high → ultra and stay within caster caps', () => {
  const std = getQualityProfile('standard');
  const high = getQualityProfile('high');
  const ultra = getQualityProfile('ultra');
  assert.ok(std.maxShadowLights <= high.maxShadowLights);
  assert.ok(high.maxShadowLights <= ultra.maxShadowLights);
  for (const preset of QUALITY_ORDER) {
    const qp = getQualityProfile(preset);
    assert.ok(qp.maxShadowLights >= 1);
    assert.ok(qp.shadowRadius >= 0);
    assert.ok(qp.shadowNormalBias >= 0);
    assert.ok(Number.isFinite(qp.shadowBias));
    assert.ok(['basic', 'pcf', 'pcfSoft'].includes(qp.shadowType));
    assert.ok(qp.fogDensityMultiplier > 0 && Number.isFinite(qp.fogDensityMultiplier));
    assert.ok(qp.hemiFillMultiplier > 0 && Number.isFinite(qp.hemiFillMultiplier));
    assert.ok(qp.particleDensityMultiplier >= 0);
    assert.equal(typeof qp.enableParticles, 'boolean');
  }
});

test('resolveParticlesEnabled drops Points on software GL or a disabled profile', () => {
  assert.equal(resolveParticlesEnabled({ isSoftwareGl: false, enableParticles: true }), true);
  assert.equal(resolveParticlesEnabled({ isSoftwareGl: true, enableParticles: true }), false);
  assert.equal(resolveParticlesEnabled({ isSoftwareGl: false, enableParticles: false }), false);
  assert.equal(resolveParticlesEnabled({ isSoftwareGl: true, enableParticles: false }), false);
});

test('resolveParticleCount scales the authored base, floors software GL to zero, and guards garbage', () => {
  assert.equal(resolveParticleCount(100, { isSoftwareGl: false, particleDensityMultiplier: 0.55 }), 55);
  assert.equal(resolveParticleCount(100, { isSoftwareGl: false, particleDensityMultiplier: 0.8 }), 80);
  assert.equal(resolveParticleCount(100, { isSoftwareGl: false, particleDensityMultiplier: 1.0 }), 100);
  // Software GL always returns zero regardless of multiplier.
  assert.equal(resolveParticleCount(100, { isSoftwareGl: true, particleDensityMultiplier: 1.0 }), 0);
  // Non-finite / negative base and multiplier degrade to safe zero or identity.
  assert.equal(resolveParticleCount(0, { isSoftwareGl: false, particleDensityMultiplier: 1 }), 0);
  assert.equal(resolveParticleCount(-12, { isSoftwareGl: false, particleDensityMultiplier: 0.8 }), 0);
  assert.equal(resolveParticleCount(NaN, { isSoftwareGl: false, particleDensityMultiplier: 0.8 }), 0);
  assert.equal(resolveParticleCount(60, { isSoftwareGl: false, particleDensityMultiplier: NaN }), 60);
  assert.equal(resolveParticleCount(60, { isSoftwareGl: false, particleDensityMultiplier: -0.5 }), 60);
  for (const bad of [NaN, Infinity, -Infinity, 0, -3]) {
    assert.equal(resolveParticleCount(bad, { isSoftwareGl: false, particleDensityMultiplier: 1 }), 0);
  }
});

test('resolveShadowSettings gates casters off on software GL, disabled profiles and over-budget lights', () => {
  const base = {
    isSoftwareGl: false,
    enableShadows: true,
    maxShadowLights: 2,
    shadowCasters: 0,
    shadowMapSize: 1024 as const,
    shadowRadius: 2.5,
    shadowNormalBias: 0.022,
    shadowBias: -0.0006,
  };
  const first = resolveShadowSettings(base);
  assert.equal(first.castShadow, true);
  assert.equal(first.shadowMapSize, 1024);
  assert.equal(first.radius, 2.5);
  assert.equal(first.normalBias, 0.022);
  assert.equal(first.bias, -0.0006);

  // Over budget: third light on a two-caster profile falls back to no shadow.
  const over = resolveShadowSettings({ ...base, shadowCasters: 2 });
  assert.equal(over.castShadow, false);
  assert.equal(over.radius, 0);
  assert.equal(over.normalBias, 0);
  assert.equal(over.bias, 0);

  // Software GL never casts a shadow even when the profile asks for one.
  const soft = resolveShadowSettings({ ...base, isSoftwareGl: true });
  assert.equal(soft.castShadow, false);

  // Profile disabled shadows.
  const off = resolveShadowSettings({ ...base, enableShadows: false });
  assert.equal(off.castShadow, false);

  // Garbage radius / normal bias / bias degrade to safe defaults without NaN.
  const garbage = resolveShadowSettings({
    ...base,
    shadowRadius: NaN,
    shadowNormalBias: NaN,
    shadowBias: NaN,
  });
  assert.equal(garbage.castShadow, true);
  assert.ok(garbage.radius === 2.0);
  assert.ok(garbage.normalBias === 0.022);
  assert.ok(garbage.bias === -0.0006);
});

test('resolveFogDensity scales authored fog, guards non-finite inputs, and never goes negative', () => {
  const approx = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} !≈ ${b}`);
  approx(resolveFogDensity(0.05, { fogDensityMultiplier: 0.82 }), 0.041);
  approx(resolveFogDensity(0.05, { fogDensityMultiplier: 1.0 }), 0.05);
  approx(resolveFogDensity(0.05, { fogDensityMultiplier: 1.08 }), 0.054);
  assert.equal(resolveFogDensity(0, { fogDensityMultiplier: 1.0 }), 0);
  assert.equal(resolveFogDensity(NaN, { fogDensityMultiplier: 1.0 }), 0);
  assert.equal(resolveFogDensity(-0.02, { fogDensityMultiplier: 1.0 }), 0);
  approx(resolveFogDensity(0.05, { fogDensityMultiplier: NaN }), 0.05);
  approx(resolveFogDensity(0.05, { fogDensityMultiplier: -0.3 }), 0.05);
});

test('resolveHemiFill multiplies authored hemisphere intensity and guards garbage', () => {
  const approx = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} !≈ ${b}`);
  approx(resolveHemiFill(0.08, { hemiFillMultiplier: 0.78 }), 0.0624);
  approx(resolveHemiFill(0.08, { hemiFillMultiplier: 1.0 }), 0.08);
  approx(resolveHemiFill(0.08, { hemiFillMultiplier: 1.12 }), 0.0896);
  assert.equal(resolveHemiFill(0, { hemiFillMultiplier: 1.0 }), 0);
  assert.equal(resolveHemiFill(NaN, { hemiFillMultiplier: 1.0 }), 0);
  approx(resolveHemiFill(0.08, { hemiFillMultiplier: NaN }), 0.08);
  assert.equal(resolveHemiFill(-0.08, { hemiFillMultiplier: 1.0 }), 0);
});
