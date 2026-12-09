import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_FOOTSTEP_VELOCITY,
  classifySurfaceType,
  computeFootstepCadence,
  createFootstepTracker,
  getDefaultSurfaceForZone,
  stepFootstepTracker,
  synthesizeFootstepParams,
  type FootstepSurface,
  type FootstepTrackerState,
} from './footstepSystem';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('surface classification maps material tags and falls back to authentic zone defaults', () => {
  assert.equal(classifySurfaceType('water', 'Z01'), 'water');
  assert.equal(classifySurfaceType('puddleWater', 'Z01'), 'water');
  assert.equal(classifySurfaceType('steelGrating', 'Z01'), 'metal');
  assert.equal(classifySurfaceType('woodFloorOld', 'Z01'), 'wood');
  assert.equal(classifySurfaceType('rubberMatting', 'Z01'), 'rubber');
  assert.equal(classifySurfaceType('terrazzoFloor', 'Z01'), 'tile');
  assert.equal(classifySurfaceType('epoxyFloor', 'Z01'), 'concrete');

  // Zone defaults
  assert.equal(getDefaultSurfaceForZone('Z01'), 'tile');
  assert.equal(getDefaultSurfaceForZone('Z07'), 'metal');
  assert.equal(getDefaultSurfaceForZone('Z23'), 'wood');
  assert.equal(getDefaultSurfaceForZone('Z24'), 'rubber');
  assert.equal(getDefaultSurfaceForZone('Z10'), 'concrete');
});

test('footstep cadence scales intensity and stride smoothly with velocity and stance', () => {
  const crouch = computeFootstepCadence(1.45, true, false);
  const walk = computeFootstepCadence(2.45, false, false);
  const sprint = computeFootstepCadence(3.9, false, true);

  assert.ok(crouch.normalizedIntensity < walk.normalizedIntensity, 'crouch is quieter than walk');
  assert.ok(walk.normalizedIntensity < sprint.normalizedIntensity, 'sprint is louder than walk');
  assert.ok(sprint.minIntervalSec < walk.minIntervalSec, 'sprint allows faster step cadence');
});

test('non-finite speed falls back to a stationary, finite cadence', () => {
  for (const bad of [NaN, Infinity, -Infinity, -5]) {
    const cadence = computeFootstepCadence(bad, false, false);
    assert.ok(Number.isFinite(cadence.normalizedIntensity), `${bad} intensity must be finite`);
    assert.ok(cadence.normalizedIntensity >= 0.16, `${bad} intensity floors at 0.16`);
    assert.ok(Number.isFinite(cadence.strideMeters) && cadence.strideMeters > 0);
    assert.ok(Number.isFinite(cadence.minIntervalSec) && cadence.minIntervalSec > 0);
  }
});

test('footstep synthesis produces distinct randomized parameters across surfaces and avoids immediate repeats', () => {
  const rng = makeSeededRng(7201);
  const surfaces: FootstepSurface[] = ['concrete', 'tile', 'metal', 'water', 'wood', 'rubber'];
  const bySurface = Object.fromEntries(
    surfaces.map((surface) => [
      surface,
      synthesizeFootstepParams(
        { speed: 2.5, surface, crouching: false, sprinting: false, stepIndex: 0 },
        rng,
      ),
    ]),
  ) as Record<FootstepSurface, ReturnType<typeof synthesizeFootstepParams>>;

  assert.ok(bySurface.metal.filterQ > bySurface.rubber.filterQ, 'metal has sharper resonance than rubber');
  assert.ok(bySurface.water.scuffDuration > bySurface.tile.scuffDuration, 'water splash lasts longer than tile tap');
  assert.ok(bySurface.tile.filterFreq > bySurface.wood.filterFreq, 'tile is brighter than hollow wood');

  // Consecutive steps alternate left/right and never repeat variant index consecutively
  let lastVariant = -1;
  const freqs = new Set<number>();
  for (let i = 0; i < 8; i++) {
    const p = synthesizeFootstepParams(
      {
        speed: 2.6,
        surface: 'concrete',
        crouching: false,
        sprinting: false,
        stepIndex: i,
        lastVariantIndex: lastVariant,
      },
      rng,
    );
    assert.equal(p.footSide, i % 2 === 0 ? 'left' : 'right');
    assert.notEqual(p.variantIndex, lastVariant, 'variant avoids consecutive repetition');
    lastVariant = p.variantIndex;
    freqs.add(Math.round(p.thumpFreqStart * 10));
  }
  assert.ok(freqs.size >= 5, 'randomized pitch varies across steps');
});

test('a non-finite, non-integer or negative step index degrades to the left-foot safe frame', () => {
  const rng = makeSeededRng(11);
  for (const badStep of [NaN, Infinity, -Infinity, 1.7, -3]) {
    const p = synthesizeFootstepParams(
      { speed: 2.5, surface: 'tile', crouching: false, sprinting: false, stepIndex: badStep },
      rng,
    );
    assert.equal(p.footSide, 'left');
    assert.ok(Number.isFinite(p.gain) && Number.isFinite(p.thumpFreqStart));
  }
});

test('a corrupt tracker step index resets to a finite sequence on the next trigger', () => {
  const rng = makeSeededRng(29);
  const corrupt: FootstepTrackerState = {
    distanceAccum: 0,
    cooldownSec: 0,
    stepIndex: NaN,
    lastVariantIndex: -1,
  };
  const res = stepFootstepTracker(
    corrupt,
    { speed: 3.0, distanceMoved: 1.2, dt: 0.05, crouching: false, sprinting: false, surface: 'tile' },
    rng,
  );
  if (res.triggered) {
    assert.equal(res.nextState.stepIndex, 1);
  } else {
    // Still safe: no NaN carried into the next stride.
    assert.ok(Number.isInteger(res.nextState.stepIndex) && res.nextState.stepIndex >= 0);
  }
});

test('velocity tracker suppresses footsteps when idle and triggers proportionally when moving', () => {  const rng = makeSeededRng(42);
  let state = createFootstepTracker();

  // Idle / pushing into wall (speed below threshold) never fires footsteps
  for (let i = 0; i < 20; i++) {
    const res = stepFootstepTracker(
      state,
      {
        speed: MIN_FOOTSTEP_VELOCITY * 0.5,
        distanceMoved: 0.002,
        dt: 0.05,
        crouching: false,
        sprinting: false,
        surface: 'tile',
      },
      rng,
    );
    state = res.nextState;
    assert.equal(res.triggered, null);
  }

  // Walking at 2.45 m/s over ~2 seconds triggers multiple randomized footsteps
  let count = 0;
  for (let i = 0; i < 40; i++) {
    const res = stepFootstepTracker(
      state,
      {
        speed: 2.45,
        distanceMoved: 2.45 * 0.05,
        dt: 0.05,
        crouching: false,
        sprinting: false,
        surface: 'water',
      },
      rng,
    );
    state = res.nextState;
    if (res.triggered) {
      count += 1;
      assert.equal(res.triggered.surface, 'water');
      assert.ok(res.triggered.gain > 0.03);
    }
  }
  assert.ok(count >= 3 && count <= 6, `expected 3–6 footsteps over 2s walk, got ${count}`);
});

test('surface classification falls back to the zone default for null, unknown and empty tags, and is case-insensitive', () => {
  assert.equal(classifySurfaceType(null, 'Z07'), 'metal');
  assert.equal(classifySurfaceType(undefined, 'Z23'), 'wood');
  assert.equal(classifySurfaceType('', 'Z10'), 'concrete');
  assert.equal(classifySurfaceType('plasmaRelay', 'Z24'), 'rubber');

  // Case-insensitive keyword matches
  assert.equal(classifySurfaceType('STEELGrating', 'Z01'), 'metal');
  assert.equal(classifySurfaceType('WoodPlank', 'Z01'), 'wood');
  assert.equal(classifySurfaceType('WetPuddle', 'Z01'), 'water');
  assert.equal(classifySurfaceType('RubberMatting', 'Z01'), 'rubber');
});

test('tracker cooldown blocks immediate retrigger and partial stride decays when stopped', () => {
  const rng = makeSeededRng(9);
  let state = createFootstepTracker();

  // Walk until the first footstep fires, then the cooldown must suppress an instant repeat
  let first: ReturnType<typeof stepFootstepTracker>['triggered'] = null;
  for (let i = 0; i < 20; i++) {
    const res = stepFootstepTracker(
      state,
      { speed: 2.45, distanceMoved: 2.45 * 0.05, dt: 0.05, crouching: false, sprinting: false, surface: 'tile' },
      rng,
    );
    state = res.nextState;
    if (res.triggered) {
      first = res.triggered;
      break;
    }
  }
  assert.ok(first, 'walking should fire at least one footstep');
  assert.ok(state.cooldownSec > 0, 'cooldown should be armed after a trigger');

  // Same frame-equivalent follow-up inside cooldown must not trigger again
  const duringCooldown = stepFootstepTracker(
    state,
    { speed: 2.45, distanceMoved: 2.45 * 0.05, dt: 0.01, crouching: false, sprinting: false, surface: 'tile' },
    rng,
  );
  assert.equal(duringCooldown.triggered, null, 'cooldown suppresses the next footstep');

  // Stopped: partial stride accumulator gently decays instead of stalling
  let stopped = { ...state, distanceAccum: 0.6 };
  for (let i = 0; i < 20; i++) {
    const res = stepFootstepTracker(
      stopped,
      { speed: 0, distanceMoved: 0, dt: 0.05, crouching: false, sprinting: false, surface: 'tile' },
      rng,
    );
    stopped = res.nextState;
    assert.equal(res.triggered, null);
  }
  assert.ok(stopped.distanceAccum < 0.6, 'partial stride should decay while stopped');
});

test('tracker rejects non-finite speed, distance and dt without firing or NaN state', () => {
  let state = createFootstepTracker();
  const bad = { speed: NaN, distanceMoved: Infinity, dt: NaN, crouching: false, sprinting: false, surface: 'tile' as FootstepSurface };
  for (let i = 0; i < 10; i++) {
    const res = stepFootstepTracker(state, bad);
    state = res.nextState;
    assert.equal(res.triggered, null);
    assert.ok(Number.isFinite(state.distanceAccum) && state.distanceAccum >= 0);
    assert.ok(Number.isFinite(state.cooldownSec) && state.cooldownSec >= 0);
  }
  const neg = stepFootstepTracker(createFootstepTracker(), {
    speed: -9, distanceMoved: -3, dt: -0.2, crouching: false, sprinting: false, surface: 'tile' as FootstepSurface,
  });
  assert.equal(neg.triggered, null);
});

test('an unrecognized surface tag degrades to the concrete profile with finite parameters', () => {
  const rng = makeSeededRng(11);
  const p = synthesizeFootstepParams(
    { speed: 2.5, surface: 'plasmaRelay' as FootstepSurface, crouching: false, sprinting: false, stepIndex: 0 },
    rng,
  );
  // The raw tag is echoed through as a label, but the acoustic profile resolves
  // to the concrete fallback so no undefined profile / NaN parameter escapes.
  for (const v of [p.gain, p.thumpFreqStart, p.thumpFreqEnd, p.filterFreq, p.accentFreq, p.thumpDuration, p.scuffDuration]) {
    assert.ok(Number.isFinite(v) && v > 0, `surface param must be finite positive: ${v}`);
  }
  // Concrete filterQ is 1.15 (softer resonance) rather than the sharp metal 3.1.
  assert.ok(p.filterQ < 2.0, 'unknown surface must use the soft concrete profile');
});

test('a corrupt injected rng sample degrades to a finite neutral frame without leaking NaN', () => {
  const badSamples: Array<number | string> = [NaN, Infinity, -Infinity, -1, 2, -0.4, 1.6];
  for (const bad of badSamples) {
    const corruptRng = () => bad as number;
    const p = synthesizeFootstepParams(
      { speed: 2.5, surface: 'tile', crouching: false, sprinting: false, stepIndex: 0 },
      corruptRng,
    );
    assert.equal(p.footSide === 'left' || p.footSide === 'right', true, 'foot side stays valid');
    assert.ok(Number.isInteger(p.variantIndex) && p.variantIndex >= 0 && p.variantIndex <= 3);
    for (const v of [
      p.gain,
      p.thumpFreqStart,
      p.thumpFreqEnd,
      p.thumpDuration,
      p.scuffDuration,
      p.filterFreq,
      p.filterQ,
      p.accentFreq,
      p.accentGain,
      p.accentDecay,
      p.velocityRatio,
    ]) {
      assert.ok(Number.isFinite(v), `sample ${String(bad)} must stay finite: ${String(v)}`);
    }
    assert.ok(p.gain >= 0.028 && p.gain <= 0.18, 'gain keeps the clamped envelope');
    assert.ok(p.velocityRatio >= 0 && p.velocityRatio <= 1);
    for (const v of [p.thumpFreqStart, p.thumpFreqEnd, p.thumpDuration, p.scuffDuration, p.filterFreq, p.filterQ, p.accentFreq, p.accentDecay]) {
      assert.ok(v > 0, `positive acoustic value required: ${String(v)}`);
    }
  }
});

test('tracker normalizes non-finite carried-over accumulator and cooldown without NaN state', () => {
  let corrupt = { distanceAccum: NaN, cooldownSec: Infinity, stepIndex: 3, lastVariantIndex: -1 };
  // Idle input: the corrupt carry-over must decay to a finite non-negative baseline
  // instead of propagating NaN/Infinity into the next stride.
  for (let i = 0; i < 10; i++) {
    const res = stepFootstepTracker(corrupt, {
      speed: 0,
      distanceMoved: 0,
      dt: 0.05,
      crouching: false,
      sprinting: false,
      surface: 'tile' as FootstepSurface,
    });
    corrupt = res.nextState;
    assert.equal(res.triggered, null);
    assert.ok(Number.isFinite(corrupt.distanceAccum) && corrupt.distanceAccum >= 0);
    assert.ok(Number.isFinite(corrupt.cooldownSec) && corrupt.cooldownSec >= 0);
  }

  // Once normalized, a fresh moving frame keeps finite state and does not throw.
  const moved = stepFootstepTracker(corrupt, {
    speed: 2.45,
    distanceMoved: 2.45 * 0.05,
    dt: 0.05,
    crouching: false,
    sprinting: false,
    surface: 'tile' as FootstepSurface,
  });
  assert.ok(Number.isFinite(moved.nextState.distanceAccum));
  assert.ok(Number.isFinite(moved.nextState.cooldownSec));
});

test('a corrupt last variant index resets to the no-previous sentinel instead of persisting', () => {
  const badVariants = [NaN, Infinity, 99, -2, 1.5];
  for (const bad of badVariants) {
    const corrupt = { distanceAccum: 0, cooldownSec: 0, stepIndex: 0, lastVariantIndex: bad };
    const res = stepFootstepTracker(corrupt, {
      speed: 0,
      distanceMoved: 0,
      dt: 0.05,
      crouching: false,
      sprinting: false,
      surface: 'concrete' as FootstepSurface,
    });
    assert.equal(res.nextState.lastVariantIndex, -1, `variant ${String(bad)} must reset to -1`);
  }

  // A valid previous variant (0..3) and the -1 sentinel are preserved.
  for (const keep of [-1, 0, 3]) {
    const state = { distanceAccum: 0, cooldownSec: 0, stepIndex: 0, lastVariantIndex: keep };
    const res = stepFootstepTracker(state, {
      speed: 0,
      distanceMoved: 0,
      dt: 0.05,
      crouching: false,
      sprinting: false,
      surface: 'concrete' as FootstepSurface,
    });
    assert.equal(res.nextState.lastVariantIndex, keep);
  }
});
