import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MATERIAL_CARDS,
  MATERIAL_PROMPTS_EN,
  NEGATIVE_PROMPT_CN,
  SCALE_PRESETS,
  STYLE_LOCK_CN,
  SUB_AREA_CONNECTION_PROMPT_EN,
  ZONES,
  type ZoneSpec,
} from './laboratoryData.ts';
import { assembleAuditPrompt } from './auditPrompt.ts';

const zone = ZONES[0];
const f0 = SCALE_PRESETS.F0;
const scaleA = SCALE_PRESETS.A;
const scaleB = SCALE_PRESETS.B;

test('English F0 prompt keeps style lock, zone prompt, materials and negative tail', () => {
  const prompt = assembleAuditPrompt({
    zone,
    scaleSpec: f0,
    lang: 'en',
    includeScale: true,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: true,
  });
  assert.ok(prompt.includes(zone.promptEn));
  assert.ok(prompt.includes(MATERIAL_PROMPTS_EN[zone.materials[0]]));
  assert.ok(prompt.startsWith('Negative prompt:') === false);
  assert.match(prompt, /Negative prompt:/);
  // F0 never contributes a scale expansion block.
  assert.equal(prompt.includes(scaleA.promptEn), false);
});

test('English scale A appends the expansion prompt when includeScale is on', () => {
  const withScale = assembleAuditPrompt({
    zone,
    scaleSpec: scaleA,
    lang: 'en',
    includeScale: true,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  assert.ok(withScale.includes(scaleA.promptEn));

  const withoutScale = assembleAuditPrompt({
    zone,
    scaleSpec: scaleA,
    lang: 'en',
    includeScale: false,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  assert.equal(withoutScale.includes(scaleA.promptEn), false);
});

test('autoSubConn forces the sub-area sentence on for B/C even without the tick', () => {
  const forced = assembleAuditPrompt({
    zone,
    scaleSpec: scaleB,
    lang: 'en',
    includeScale: false,
    includeSubConn: false,
    autoSubConn: true,
    includeMaterials: false,
  });
  assert.ok(forced.includes(SUB_AREA_CONNECTION_PROMPT_EN));

  const off = assembleAuditPrompt({
    zone,
    scaleSpec: scaleB,
    lang: 'en',
    includeScale: false,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  assert.equal(off.includes(SUB_AREA_CONNECTION_PROMPT_EN), false);
});

test('Chinese reference keeps the style lock, F0 header, zone prompt and negative block', () => {
  const prompt = assembleAuditPrompt({
    zone,
    scaleSpec: f0,
    lang: 'cn',
    includeScale: true,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: true,
  });
  assert.ok(prompt.startsWith(STYLE_LOCK_CN));
  assert.ok(prompt.includes('規模設定：原版基準 F0（1× 面積）'));
  assert.ok(prompt.includes(zone.promptCn));
  assert.ok(prompt.includes(NEGATIVE_PROMPT_CN));
});

test('Chinese scale header interpolates the preset label, area and prop range', () => {
  const prompt = assembleAuditPrompt({
    zone,
    scaleSpec: scaleA,
    lang: 'cn',
    includeScale: true,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  assert.ok(prompt.includes(scaleA.name));
  assert.ok(prompt.includes(scaleA.areaLabel));
  assert.ok(prompt.includes(scaleA.propRangeLabel));
});

test('includeMaterials false omits the English material block; CN keeps cards as in the source UI', () => {
  const en = assembleAuditPrompt({
    zone,
    scaleSpec: f0,
    lang: 'en',
    includeScale: false,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  assert.equal(en.includes(MATERIAL_PROMPTS_EN[zone.materials[0]]), false);

  // The source modal only renders the material toggle in English mode; the CN
  // reference sheet always lists the zone's referenced cards.
  const cn = assembleAuditPrompt({
    zone,
    scaleSpec: f0,
    lang: 'cn',
    includeScale: false,
    includeSubConn: false,
    autoSubConn: false,
    includeMaterials: false,
  });
  const firstCard = MATERIAL_CARDS.find((m) => m.id === zone.materials[0]);
  assert.ok(firstCard);
  assert.ok(cn.includes(firstCard.promptCn));
});

test('every zone material reference resolves to a card and an English bundle prompt end to end', () => {
  for (const target of ZONES) {
    const cnPrompt = assembleAuditPrompt({
      zone: target,
      scaleSpec: f0,
      lang: 'cn',
      includeScale: false,
      includeSubConn: false,
      autoSubConn: false,
      includeMaterials: true,
    });
    const enPrompt = assembleAuditPrompt({
      zone: target,
      scaleSpec: f0,
      lang: 'en',
      includeScale: false,
      includeSubConn: false,
      autoSubConn: false,
      includeMaterials: true,
    });
    for (const materialId of target.materials) {
      const card = MATERIAL_CARDS.find((m) => m.id === materialId);
      assert.ok(card, `${target.id} material ${materialId} has no card`);
      const bundleEn = MATERIAL_PROMPTS_EN[materialId];
      assert.ok(bundleEn && bundleEn.trim().length > 0, `${target.id} material ${materialId} missing EN bundle`);
      if (card) assert.ok(cnPrompt.includes(card.promptCn), `${target.id} CN sheet omits card ${materialId}`);
      if (bundleEn) assert.ok(enPrompt.includes(bundleEn), `${target.id} EN prompt omits bundle ${materialId}`);
    }
  }
});

test('a non-array materials list degrades to an omitted material block without throwing', () => {
  const corrupt = { ...zone, materials: 'M01' } as unknown as ZoneSpec;
  for (const lang of ['cn', 'en'] as const) {
    const prompt = assembleAuditPrompt({
      zone: corrupt,
      scaleSpec: f0,
      lang,
      includeScale: false,
      includeSubConn: false,
      autoSubConn: false,
      includeMaterials: true,
    });
    assert.ok(prompt.includes(zone.promptEn) || prompt.includes(zone.promptCn));
    assert.equal(prompt.includes(MATERIAL_PROMPTS_EN[zone.materials[0]]), false);
  }
});
