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

test('velocity tracker suppresses footsteps when idle and triggers proportionally when moving', () => {
  const rng = makeSeededRng(42);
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
