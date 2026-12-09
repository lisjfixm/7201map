import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APERTURE_OPEN_PROGRESS,
  collectOpenApertures,
  type AperturePortalSpec,
} from './portalApertures.ts';

function portal(
  id: string,
  openProgress: number,
  overrides: Partial<AperturePortalSpec> = {},
): AperturePortalSpec {
  return {
    id,
    side: 'north',
    targetZone: 'Z02',
    wallPosition: [1, 0, 2],
    normal: [0, 0, -1],
    width: 1,
    floorY: 0,
    openProgress,
    ...overrides,
  };
}

const MOUNTED = new Set(['p-open', 'p-edge']);

test('open + mounted portals are collected with all aperture fields copied', () => {
  const out = collectOpenApertures(
    [portal('p-open', 1, { side: 'east', targetZone: 'Z05', width: 1.2, floorY: 0.15 })],
    MOUNTED,
    [],
  );
  assert.equal(out.length, 1);
  const ap = out[0];
  assert.equal(ap.id, 'p-open');
  assert.equal(ap.side, 'east');
  assert.equal(ap.targetZone, 'Z05');
  assert.deepEqual(ap.wallPosition, [1, 0, 2]);
  assert.deepEqual(ap.normal, [0, 0, -1]);
  assert.equal(ap.width, 1.2);
  assert.equal(ap.floorY, 0.15);
});

test('open-progress threshold is exclusive: exactly 0.55 stays closed, above it opens', () => {
  const atThreshold = collectOpenApertures([portal('p-edge', APERTURE_OPEN_PROGRESS)], MOUNTED, []);
  assert.equal(atThreshold.length, 0);

  const above = collectOpenApertures([portal('p-edge', APERTURE_OPEN_PROGRESS + 0.01)], MOUNTED, []);
  assert.equal(above.length, 1);
  assert.equal(above[0].id, 'p-edge');
});

test('portals that are not mounted as adjacent rooms are excluded', () => {
  const out = collectOpenApertures([portal('p-unmounted-portal', 1, { side: 'west' })], MOUNTED, []);
  assert.equal(out.length, 0);
});

test('closed portals are excluded even when mounted', () => {
  const out = collectOpenApertures([portal('p-closed', 0.2)], MOUNTED, []);
  assert.equal(out.length, 0);
});

test('undefined portals resolve to an empty aperture list', () => {
  const out = collectOpenApertures(undefined, MOUNTED, []);
  assert.deepEqual(out, []);
});

test('the reused out array is cleared between calls and does not retain stale entries', () => {
  const reused: ReturnType<typeof collectOpenApertures> = [];
  collectOpenApertures([portal('p-first', 1)], new Set(['p-first']), reused);
  assert.equal(reused.length, 1);

  collectOpenApertures([portal('p-second', 1)], new Set(['p-second']), reused);
  assert.equal(reused.length, 1);
  assert.equal(reused[0].id, 'p-second');
});

test('mixed open / closed / mounted / unmounted portals resolve to the correct subset', () => {
  const portals = [
    portal('p-open', 1, { side: 'north' }),
    portal('p-closed', 0.4),
    portal('p-unmounted', 1, { targetZone: 'Z09' }),
    portal('p-half', 0.55),
  ];
  const mounted = new Set(['p-open', 'p-half']);
  const out = collectOpenApertures(portals, mounted, []);
  assert.deepEqual(out.map((ap) => ap.id), ['p-open']);
});

// vdb 0.24 切片 A: out 複用守門與跨呼叫留存語意。

test('pre-filled stale entries are cleared when portals are empty or undefined', () => {
  const reused = collectOpenApertures([portal('p-stale', 1)], new Set(['p-stale']), []);
  assert.equal(reused.length, 1);

  collectOpenApertures(undefined, new Set(), reused);
  assert.deepEqual(reused, []);

  collectOpenApertures([], new Set(), reused);
  assert.deepEqual(reused, []);
});

test('duplicate portal entries in one call do not leak into the next reused list', () => {
  const reused: ReturnType<typeof collectOpenApertures> = [];
  const dup = [portal('p-dup', 1), portal('p-dup', 1)];
  collectOpenApertures(dup, new Set(['p-dup']), reused);
  assert.equal(reused.length, 2, 'duplicates in the current input are collected as-is');

  collectOpenApertures([portal('p-next', 1)], new Set(['p-next']), reused);
  assert.equal(reused.length, 1, 'previous call entries must not be retained');
  assert.equal(reused[0].id, 'p-next');
});
