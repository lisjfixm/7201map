import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveCreatureMotion,
  computeBreath,
  computeSway,
  resolveReducedMotionFlag,
  MAX_BREATH,
  MAX_SWAY,
  type CreatureMotionParams,
} from './creatureParams.ts';
import type { QualityPreset } from './qualityConfig';
import type { CreatureKind } from './creatureShape';

const QUALITIES: QualityPreset[] = ['standard', 'high', 'ultra'];

test('reduced motion collapses every motion channel to a near-rest state', () => {
  for (const quality of QUALITIES) {
    const p = resolveCreatureMotion({ reducedMotion: true, quality });
    assert.equal(p.reducedMotion, true);
    assert.equal(p.breathAmplitude, 0);
    assert.equal(p.swayAmplitude, 0);
    assert.equal(p.mistOpacity, 0);
    assert.ok(p.limbSegments >= 1 && p.limbSegments <= 3);

    for (const elapsed of [0, 1.2, 30.5, 120]) {
      assert.equal(computeBreath(elapsed, p), 0);
      assert.equal(computeSway(elapsed, p, 0.7), 0);
    }
  }
});

test('non-reduced motion keeps positive amplitudes under the hard ceiling', () => {
  for (const quality of QUALITIES) {
    const p = resolveCreatureMotion({ reducedMotion: false, quality });
    assert.ok(p.breathAmplitude > 0 && p.breathAmplitude <= MAX_BREATH);
    assert.ok(p.swayAmplitude > 0 && p.swayAmplitude <= MAX_SWAY);
    assert.ok(p.mistOpacity > 0 && p.mistOpacity <= 1);
  }
});

test('limb segment count follows the quality detail tier', () => {
  const standard = resolveCreatureMotion({ reducedMotion: false, quality: 'standard' });
  const high = resolveCreatureMotion({ reducedMotion: false, quality: 'high' });
  const ultra = resolveCreatureMotion({ reducedMotion: false, quality: 'ultra' });
  assert.equal(standard.limbSegments, 1);
  assert.equal(high.limbSegments, 2);
  assert.equal(ultra.limbSegments, 3);
});

test('breath and sway outputs are strictly clamped to their amplitude bounds', () => {
  const p = resolveCreatureMotion({ reducedMotion: false, quality: 'ultra' });
  for (let i = 0; i < 200; i++) {
    const elapsed = i * 0.37;
    const breath = computeBreath(elapsed, p);
    const sway = computeSway(elapsed, p, i * 0.9);
    assert.ok(Math.abs(breath) <= p.breathAmplitude + 1e-9);
    assert.ok(Math.abs(sway) <= p.swayAmplitude + 1e-9);
    assert.ok(Number.isFinite(breath) && Number.isFinite(sway));
  }
});

test('non-finite or negative elapsed yields a zero safe frame', () => {
  const p = resolveCreatureMotion({ reducedMotion: false, quality: 'high' });
  for (const bad of [NaN, Infinity, -Infinity, -1, -12.4]) {
    assert.equal(computeBreath(bad, p), 0);
    assert.equal(computeSway(bad, p, 1.1), 0);
  }
});

test('non-finite sway phase keeps the angle finite and bounded', () => {
  const p = resolveCreatureMotion({ reducedMotion: false, quality: 'high' });
  for (const phase of [NaN, Infinity, -Infinity]) {
    const sway = computeSway(2.4, p, phase);
    assert.ok(Number.isFinite(sway));
    assert.ok(Math.abs(sway) <= p.swayAmplitude + 1e-9);
  }
});

test('per-kind motion tempo resolves to authored positive breath/sway frequencies', () => {
  const kinds: CreatureKind[] = ['muwen', 'gongzhan', 'qixun', 'luoyu'];
  for (const kind of kinds) {
    const p = resolveCreatureMotion({ reducedMotion: false, quality: 'high', kind });
    assert.ok(p.breathFreq > 0 && p.swayFreq > 0, `${kind} positive frequencies`);
  }
  // The eye-creature twitches faster than the sluggish nose-creature on both channels.
  const eye = resolveCreatureMotion({ reducedMotion: false, quality: 'high', kind: 'gongzhan' });
  const nose = resolveCreatureMotion({ reducedMotion: false, quality: 'high', kind: 'qixun' });
  assert.ok(eye.breathFreq > nose.breathFreq && eye.swayFreq > nose.swayFreq);
});

test('resolveReducedMotionFlag degrades non-boolean flags to the injected media result, then false', () => {
  // Non-boolean first arg is treated as missing: media result decides.
  assert.equal(resolveReducedMotionFlag(1 as unknown as boolean, { matches: true }), true);
  assert.equal(resolveReducedMotionFlag('yes' as unknown as boolean, { matches: false }), false);
  assert.equal(resolveReducedMotionFlag(null as unknown as boolean, { matches: true }), true);
  // No media source and no boolean -> false.
  assert.equal(resolveReducedMotionFlag(1 as unknown as boolean, null), false);
  assert.equal(resolveReducedMotionFlag({} as unknown as boolean, undefined), false);
});

test('non-finite amplitude or frequency degrades to a zero safe frame without NaN', () => {
  const base = resolveCreatureMotion({ reducedMotion: false, quality: 'high' });
  const corrupt: CreatureMotionParams = {
    ...base,
    breathAmplitude: NaN,
    swayAmplitude: Infinity,
    breathFreq: NaN,
    swayFreq: -Infinity,
  };
  for (const elapsed of [0, 1.2, 40.7]) {
    assert.equal(computeBreath(elapsed, corrupt), 0);
    assert.equal(computeSway(elapsed, corrupt, 0.4), 0);
  }
  // A non-finite frequency on an otherwise valid amplitude still yields a bounded frame.
  const badFreq: CreatureMotionParams = { ...base, breathFreq: NaN, swayFreq: NaN };
  for (const elapsed of [0.5, 3.3, 21.9]) {
    const breath = computeBreath(elapsed, badFreq);
    const sway = computeSway(elapsed, badFreq, 0.2);
    assert.ok(Number.isFinite(breath) && Number.isFinite(sway));
    assert.ok(Math.abs(breath) <= badFreq.breathAmplitude + 1e-9);
    assert.ok(Math.abs(sway) <= badFreq.swayAmplitude + 1e-9);
  }
});

test('resolveReducedMotionFlag honors explicit flag then injected media, then false', () => {
  assert.equal(resolveReducedMotionFlag(true), true);
  assert.equal(resolveReducedMotionFlag(false), false);
  assert.equal(resolveReducedMotionFlag(undefined, { matches: true }), true);
  assert.equal(resolveReducedMotionFlag(undefined, { matches: false }), false);
  assert.equal(resolveReducedMotionFlag(undefined, null), false);
  assert.equal(resolveReducedMotionFlag(undefined, undefined), false);
  // Explicit boolean wins over injected media.
  assert.equal(resolveReducedMotionFlag(false, { matches: true }), false);
  assert.equal(resolveReducedMotionFlag(true, { matches: false }), true);
});
