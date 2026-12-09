import assert from 'node:assert/strict';
import test from 'node:test';

// Headless stub: the flow helpers touch no browser global, but the stub keeps
// the module environment consistent with the other component tests.
;(globalThis as { window?: unknown }).window = undefined;

import {
  BOOT_PHASES,
  INITIAL_PHASE,
  canTransition,
  isBootPhase,
  nextPhase,
  phaseAcceptsKeyboardInput,
  phaseHoldsPointerLock,
  phaseIsCutsceneOrBoot,
  type BootPhase,
} from './phaseFlow.ts';

/** Explicit legal-edge matrix under test. */
const EXPECTED_MATRIX: Readonly<Record<BootPhase, readonly BootPhase[]>> = {
  menu: ['loading'],
  loading: ['wake'],
  wake: ['play'],
  play: ['studio'],
  studio: ['play'],
};

test('every known phase is listed exactly once in BOOT_PHASES', () => {
  assert.deepEqual([...BOOT_PHASES].sort(), ['loading', 'menu', 'play', 'studio', 'wake']);
  assert.equal(BOOT_PHASES.length, 5);
});

test('the app boots into the menu phase', () => {
  assert.equal(INITIAL_PHASE, 'menu');
});

test('transition matrix: every legal edge is allowed and every other cell is illegal', () => {
  for (const from of BOOT_PHASES) {
    const allowed = new Set(EXPECTED_MATRIX[from]);
    for (const to of BOOT_PHASES) {
      assert.equal(
        canTransition(from, to),
        allowed.has(to),
        `canTransition(${from}, ${to}) should be ${allowed.has(to)}`,
      );
    }
  }
});

test('self-loops are illegal from every phase', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(canTransition(phase, phase), false, `${phase} self-loop must be illegal`);
  }
});

test('full opening flow walks the legal chain menu → loading → wake → play → studio → play', () => {
  let phase: BootPhase = INITIAL_PHASE;
  const chain: BootPhase[] = ['loading', 'wake', 'play', 'studio', 'play'];
  for (const next of chain) {
    phase = nextPhase(phase, next);
    assert.equal(phase, next);
  }
});

test('nextPhase keeps the current phase on an illegal transition', () => {
  assert.equal(nextPhase('menu', 'play'), 'menu');
  assert.equal(nextPhase('loading', 'studio'), 'loading');
  assert.equal(nextPhase('wake', 'menu'), 'wake');
  assert.equal(nextPhase('play', 'menu'), 'play');
  assert.equal(nextPhase('studio', 'wake'), 'studio');
});

test('nextPhase keeps the current phase on a self-loop', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(nextPhase(phase, phase), phase);
  }
});

test('現流程無返回選單邊：play/studio/wake/loading → menu 皆非法且保留當前階段', () => {
  const backToMenuEdges: ReadonlyArray<readonly [BootPhase, BootPhase]> = [
    ['play', 'menu'],
    ['studio', 'menu'],
    ['wake', 'menu'],
    ['loading', 'menu'],
  ];
  for (const [from, to] of backToMenuEdges) {
    assert.equal(canTransition(from, to), false, `${from} → ${to} must be illegal`);
    assert.equal(nextPhase(from, to), from, `nextPhase must keep ${from} on the illegal edge`);
  }
});

test('guard does not crash on nullish, non-string or unknown phase input', () => {
  const weird: unknown[] = [null, undefined, '', 0, 1, true, false, {}, [], 'title', 'PLAY', 42];
  for (const current of weird) {
    for (const candidate of weird) {
      assert.equal(canTransition(current, candidate), false);
      // Unknown current falls back to the initial phase; valid current keeps itself.
      assert.equal(nextPhase(current, candidate), INITIAL_PHASE);
    }
  }
});

test('canTransition accepts a valid phase pair but rejects an unknown candidate', () => {
  assert.equal(canTransition('menu', 'loading'), true);
  assert.equal(canTransition('menu', 'title'), false);
  assert.equal(canTransition('menu', null), false);
  assert.equal(canTransition('nope', 'loading'), false);
});

test('isBootPhase narrows known phases and rejects noise', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(isBootPhase(phase), true);
  }
  for (const noise of [null, undefined, '', 'menuX', 'MENU', 5, true, {}, []]) {
    assert.equal(isBootPhase(noise), false);
  }
});

test('pointer lock is held only in the play phase', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(phaseHoldsPointerLock(phase), phase === 'play');
  }
  assert.equal(phaseHoldsPointerLock(undefined), false);
  assert.equal(phaseHoldsPointerLock('studio'), false);
});

test('global keyboard input is accepted in play and studio only', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(phaseAcceptsKeyboardInput(phase), phase === 'play' || phase === 'studio');
  }
  assert.equal(phaseAcceptsKeyboardInput(undefined), false);
  assert.equal(phaseAcceptsKeyboardInput('menu'), false);
});

test('cutscene / boot phases release first-person control', () => {
  for (const phase of BOOT_PHASES) {
    assert.equal(
      phaseIsCutsceneOrBoot(phase),
      phase === 'menu' || phase === 'loading' || phase === 'wake',
    );
  }
  assert.equal(phaseIsCutsceneOrBoot('play'), false);
  assert.equal(phaseIsCutsceneOrBoot('studio'), false);
  assert.equal(phaseIsCutsceneOrBoot(null), false);
});
