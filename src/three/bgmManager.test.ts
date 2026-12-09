import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZONE_MAP, type ZoneId } from '../data/laboratoryData';
import {
  allAudioUrls,
  getAudioAssetCount,
  getBgmVolume,
  loopFadeState,
  pauseAllBgm,
  preloadAllAudio,
  resolveBedKey,
  setBgmVolume,
  setZoneBgm,
  setStateBgm,
  playSting,
  stopAllBgm,
  themeForZone,
  THEME_FILE,
  STING_FILE,
  TAPE_FILES,
} from './bgmManager.ts';

const BGM_DIR = fileURLToPath(new URL('../../public/assets/audio/bgm/', import.meta.url));
const AUDIO_DIR = fileURLToPath(new URL('../../public/assets/audio/', import.meta.url));
const REGISTERED_ZONES = Object.keys(ZONE_MAP) as ZoneId[];

/** Cluster membership locked by design (ear / eye / nose / mouth / security / stealth). */
const EXPECTED_THEME_BY_ZONE: Array<[ZoneId, keyof typeof THEME_FILE]> = [
  ['Z00', 'title'],
  ['Z07', 'ear'], ['Z08', 'ear'], ['Z09', 'ear'], ['Z10', 'ear'],
  ['Z11', 'eye'], ['Z12', 'eye'], ['Z13', 'eye'], ['Z14', 'eye'],
  ['Z15', 'nose'], ['Z16', 'nose'], ['Z17', 'nose'],
  ['Z18', 'mouth'], ['Z19', 'mouth'], ['Z20', 'mouth'],
  ['Z30', 'security'], ['Z38', 'security'],
  ['Z23', 'stealth'], ['Z24', 'stealth'], ['Z35', 'stealth'], ['Z43', 'stealth'],
];


function approxEqual(actual: number, expected: number, message?: string, epsilon = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${message ? `${message}: ` : ''}expected ${actual} ≈ ${expected}`);
}

test('preload manifest covers every bed theme, sting and cassette tape once', () => {
  // 10 bed themes + 2 stings + 2 cassette recordings.
  assert.equal(getAudioAssetCount(), 14);
});

test('manifest has no duplicate URLs and every entry is an m4a path', () => {
  const urls = allAudioUrls();
  assert.equal(urls.length, 14);
  assert.equal(new Set(urls).size, urls.length, 'duplicate audio URL in manifest');
  for (const url of urls) {
    assert.match(url, /\.m4a$/, `${url} should be an m4a asset`);
    assert.ok(url.includes('assets/audio/'), `${url} should live under assets/audio`);
  }
});

test('themeForZone maps each distortion cluster and special zone to its bed', () => {
  const cases: Array<[Parameters<typeof themeForZone>[0], string]> = [
    ['Z00', 'title'],
    ['Z07', 'ear'],
    ['Z08', 'ear'],
    ['Z09', 'ear'],
    ['Z10', 'ear'],
    ['Z11', 'eye'],
    ['Z12', 'eye'],
    ['Z13', 'eye'],
    ['Z14', 'eye'],
    ['Z15', 'nose'],
    ['Z16', 'nose'],
    ['Z17', 'nose'],
    ['Z18', 'mouth'],
    ['Z19', 'mouth'],
    ['Z20', 'mouth'],
    ['Z30', 'security'],
    ['Z38', 'security'],
    ['Z23', 'stealth'],
    ['Z24', 'stealth'],
    ['Z35', 'stealth'],
    ['Z43', 'stealth'],
  ];
  for (const [zone, expected] of cases) {
    assert.equal(themeForZone(zone), expected, `theme for ${zone}`);
  }
  // Unassigned corridors fall back to the exploration ambience.
  const fallbackZones: Parameters<typeof themeForZone>[0][] = ['Z01', 'Z02', 'Z04', 'Z21', 'Z29'];
  for (const zone of fallbackZones) {
    assert.equal(themeForZone(zone), 'exploration', `exploration fallback for ${zone}`);
  }
});

test('resolveBedKey: state tracks override the zone theme, exploration falls back to it', () => {
  // A chase state wins over an ear zone theme.
  assert.equal(resolveBedKey('Z07', 'chase'), 'chase');
  assert.equal(resolveBedKey('Z15', 'stealth'), 'stealth');
  assert.equal(resolveBedKey('Z18', 'suspicion'), 'suspicion');
  // Exploration restores the zone's own theme.
  assert.equal(resolveBedKey('Z07', 'exploration'), 'ear');
  assert.equal(resolveBedKey('Z30', 'exploration'), 'security');
  assert.equal(resolveBedKey('Z01', 'exploration'), 'exploration');
});

test('resolveBedKey: every non-exploration state overrides the zone theme across all clusters', () => {
  const zoneThemes: Array<[Parameters<typeof themeForZone>[0], string]> = [
    ['Z00', 'title'],
    ['Z07', 'ear'],
    ['Z11', 'eye'],
    ['Z15', 'nose'],
    ['Z18', 'mouth'],
    ['Z30', 'security'],
    ['Z23', 'stealth'],
    ['Z01', 'exploration'],
  ];
  const overrideStates = ['stealth', 'suspicion', 'chase'] as const;
  for (const [zone, theme] of zoneThemes) {
    for (const state of overrideStates) {
      assert.equal(resolveBedKey(zone, state), state, `${zone} ${state}`);
    }
    // Exploration restores the zone's own theme.
    assert.equal(resolveBedKey(zone, 'exploration'), theme, `${zone} exploration`);
  }
});

test('themeForZone classifies every cluster, security post, stealth depot and title / exploration fallback', () => {
  const expected: Array<[Parameters<typeof themeForZone>[0], string]> = [
    ['Z00', 'title'],
    ['Z07', 'ear'], ['Z08', 'ear'], ['Z09', 'ear'], ['Z10', 'ear'],
    ['Z11', 'eye'], ['Z12', 'eye'], ['Z13', 'eye'], ['Z14', 'eye'],
    ['Z15', 'nose'], ['Z16', 'nose'], ['Z17', 'nose'],
    ['Z18', 'mouth'], ['Z19', 'mouth'], ['Z20', 'mouth'],
    ['Z30', 'security'], ['Z38', 'security'],
    ['Z23', 'stealth'], ['Z24', 'stealth'], ['Z35', 'stealth'], ['Z43', 'stealth'],
  ];
  for (const [zone, theme] of expected) assert.equal(themeForZone(zone), theme, `${zone}`);
  const fallbackZones: Parameters<typeof themeForZone>[0][] = ['Z01', 'Z02', 'Z04', 'Z21', 'Z29', 'Z31'];
  for (const zone of fallbackZones) {
    assert.equal(themeForZone(zone), 'exploration', `exploration fallback ${zone}`);
  }
});

test('BGM master volume defaults to 1, is persisted via getter, and clamps to 0..1', () => {
  assert.equal(getBgmVolume(), 1);

  setBgmVolume(0.5);
  assert.equal(getBgmVolume(), 0.5);

  setBgmVolume(2);
  assert.equal(getBgmVolume(), 1);

  setBgmVolume(-0.5);
  assert.equal(getBgmVolume(), 0);

  setBgmVolume(NaN);
  assert.equal(getBgmVolume(), 1, 'non-finite volume falls back to 1');

  setBgmVolume(0);
  assert.equal(getBgmVolume(), 0, 'volume 0 represents a muted master');
});

test('volume changes do not alter the 14-item preload manifest', () => {
  setBgmVolume(0.3);
  assert.equal(getAudioAssetCount(), 14);
  assert.equal(allAudioUrls().length, 14);
  setBgmVolume(1);
});

const EYE_DURATION = 32.56;
const FADE_WINDOW = 1.5;

test('loopFadeState: tail window fades the bed out linearly toward the loop point', () => {
  const duration = 30;
  // Halfway through the tail window: 1.0s to loop, 1.5s window.
  const mid = loopFadeState({
    duration,
    currentTime: 29,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  assert.equal(mid.inTailWindow, true);
  approxEqual(mid.secondsToLoop, 1.0);
  approxEqual(mid.ratio, 2 / 3);

  // Boundary where the tail window begins: still full volume.
  const edge = loopFadeState({
    duration,
    currentTime: duration - FADE_WINDOW,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  assert.equal(edge.inTailWindow, true);
  approxEqual(edge.ratio, 1);

  // At the seam itself: fully faded out.
  const seam = loopFadeState({
    duration,
    currentTime: duration,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  assert.equal(seam.inTailWindow, true);
  approxEqual(seam.ratio, 0);
});

test('loopFadeState: head window fades the bed back in right after the loop reset', () => {
  const start = loopFadeState({
    duration: EYE_DURATION,
    currentTime: 0,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  assert.equal(start.inTailWindow, false);
  approxEqual(start.ratio, 0);

  const half = loopFadeState({
    duration: EYE_DURATION,
    currentTime: FADE_WINDOW / 2,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  approxEqual(half.ratio, 0.5);

  const full = loopFadeState({
    duration: EYE_DURATION,
    currentTime: FADE_WINDOW,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  approxEqual(full.ratio, 1);
});

test('loopFadeState: middle of the track stays at the neutral base ratio', () => {
  const mid = loopFadeState({
    duration: EYE_DURATION,
    currentTime: 10,
    tailWindow: FADE_WINDOW,
    baseRatio: 1,
  });
  assert.equal(mid.inTailWindow, false);
  approxEqual(mid.ratio, 1);
  approxEqual(mid.secondsToLoop, EYE_DURATION - 10);
});

test('loopFadeState: degenerate duration or position returns the neutral base ratio', () => {
  const badDurations = [NaN, Infinity, -Infinity, 0, -5];
  for (const duration of badDurations) {
    const state = loopFadeState({
      duration,
      currentTime: 10,
      tailWindow: FADE_WINDOW,
      baseRatio: 0.5,
    });
    assert.equal(state.inTailWindow, false, `duration ${String(duration)}`);
    assert.equal(state.secondsToLoop, 0, `duration ${String(duration)}`);
    approxEqual(state.ratio, 0.5, `duration ${String(duration)}`);
  }
  const badPositions = [NaN, Infinity, -Infinity, -1];
  for (const currentTime of badPositions) {
    const state = loopFadeState({
      duration: EYE_DURATION,
      currentTime,
      tailWindow: FADE_WINDOW,
      baseRatio: 0.8,
    });
    assert.equal(state.inTailWindow, false, `position ${String(currentTime)}`);
    approxEqual(state.ratio, 0.8, `position ${String(currentTime)}`);
  }
});

test('loopFadeState: base ratio scales the fade and a zero window falls back to neutral', () => {
  const scaled = loopFadeState({
    duration: EYE_DURATION,
    currentTime: 31.56,
    tailWindow: FADE_WINDOW,
    baseRatio: 0.5,
  });
  approxEqual(scaled.ratio, 0.5 * (2 / 3));

  const noWindow = loopFadeState({
    duration: EYE_DURATION,
    currentTime: 0,
    tailWindow: 0,
    baseRatio: 0.7,
  });
  approxEqual(noWindow.ratio, 0.7);
  assert.equal(noWindow.inTailWindow, false);
});

test('every registered zone resolves to a theme key whose bed file exists on disk', () => {
  const mapped = new Set<ZoneId>();
  for (const zone of REGISTERED_ZONES) {
    const key = themeForZone(zone);
    assert.ok(Object.keys(THEME_FILE).includes(key), `${zone} maps to unknown key ${key}`);
    const file = THEME_FILE[key];
    assert.ok(file.length > 0, `${zone} bed filename is empty`);
    assert.ok(existsSync(join(BGM_DIR, file)), `${zone} bed file missing on disk: ${file}`);
    mapped.add(zone);
  }
  // Every explicitly listed cluster member is a registered zone.
  for (const [zone, expected] of EXPECTED_THEME_BY_ZONE) {
    assert.ok(mapped.has(zone), `listed zone ${zone} is not in the registry`);
    assert.equal(themeForZone(zone), expected, `cluster classification for ${zone}`);
  }
});

test('cluster / security / stealth / title membership matches the registered zone table', () => {
  const expectedTheme = new Map(EXPECTED_THEME_BY_ZONE);
  for (const zone of REGISTERED_ZONES) {
    const expected = expectedTheme.get(zone) ?? 'exploration';
    assert.equal(themeForZone(zone), expected, `theme for registered zone ${zone}`);
  }
  // Every non-specialized registered zone falls back to the exploration bed.
  const specialized = new Set(expectedTheme.keys());
  const fallbackZones = REGISTERED_ZONES.filter((z) => !specialized.has(z));
  assert.ok(fallbackZones.length > 0, 'expected some registered zones to fall back');
  for (const zone of fallbackZones) {
    assert.equal(themeForZone(zone), 'exploration', `exploration fallback for ${zone}`);
  }
});

test('resolveBedKey: unknown / boundary zone falls back to exploration in exploration state', () => {
  const unknownZone = 'ZZ9' as ZoneId;
  assert.equal(themeForZone(unknownZone), 'exploration');
  assert.equal(resolveBedKey(unknownZone, 'exploration'), 'exploration');
  // A non-exploration state still overrides even an unrecognized zone.
  assert.equal(resolveBedKey(unknownZone, 'chase'), 'chase');
  assert.equal(resolveBedKey(unknownZone, 'stealth'), 'stealth');
  assert.equal(resolveBedKey(unknownZone, 'suspicion'), 'suspicion');
});

test('resolveBedKey: for every registered zone, non-exploration states override the theme', () => {
  const overrideStates = ['stealth', 'suspicion', 'chase'] as const;
  for (const zone of REGISTERED_ZONES) {
    const zoneTheme = themeForZone(zone);
    for (const state of overrideStates) {
      assert.equal(resolveBedKey(zone, state), state, `${zone} ${state} should win over ${zoneTheme}`);
    }
    assert.equal(resolveBedKey(zone, 'exploration'), zoneTheme, `${zone} exploration restores theme`);
  }
});

test('sting and tape filenames are non-empty, unique, and resolve to existing files', () => {
  const stingFiles = Object.values(STING_FILE);
  assert.equal(stingFiles.length, 2);
  for (const file of stingFiles) {
    assert.ok(file.length > 0, 'sting filename must be non-empty');
    assert.ok(existsSync(join(BGM_DIR, file)), `sting file missing on disk: ${file}`);
  }
  assert.equal(new Set(stingFiles).size, stingFiles.length, 'duplicate sting filename');

  assert.equal(TAPE_FILES.length, 2);
  for (const file of TAPE_FILES) {
    assert.ok(file.length > 0, 'tape filename must be non-empty');
    assert.ok(existsSync(join(AUDIO_DIR, file)), `tape file missing on disk: ${file}`);
  }
  assert.equal(new Set(TAPE_FILES).size, TAPE_FILES.length, 'duplicate tape filename');
});

test('preload manifest keeps 14 assets (10 beds + 2 stings + 2 tapes) and orphans stay unlinked', () => {
  assert.equal(getAudioAssetCount(), 14);
  const urls = allAudioUrls();
  assert.equal(urls.length, 14);
  assert.equal(new Set(urls).size, urls.length, 'duplicate URL in preload manifest');

  const expectedBases = [
    ...Object.values(THEME_FILE).map((f) => join(BGM_DIR, f)),
    ...Object.values(STING_FILE).map((f) => join(BGM_DIR, f)),
    ...TAPE_FILES.map((f) => join(AUDIO_DIR, f)),
  ];
  assert.equal(expectedBases.length, 14);

  for (const url of urls) {
    const base = url.startsWith('/assets/audio/bgm/') ? BGM_DIR : AUDIO_DIR;
    const fileName = url.slice(url.lastIndexOf('/') + 1);
    assert.ok(existsSync(join(base, fileName)), `manifest asset missing on disk: ${fileName}`);
  }

  // Orphan nose B/C recordings remain on disk but are NOT wired into the manifest.
  const orphans = ['08_nose_zone_B.m4a', '08_nose_zone_C.m4a'];
  for (const orphan of orphans) {
    assert.ok(existsSync(join(BGM_DIR, orphan)), `orphan asset should still be present: ${orphan}`);
    assert.ok(!urls.some((u) => u.endsWith(orphan)), `orphan must not be preloaded: ${orphan}`);
  }
});

test('manifest basenames match the bed / sting / tape tables one-to-one', () => {
  const manifestNames = allAudioUrls().map((u) => u.slice(u.lastIndexOf('/') + 1)).sort();
  const expectedNames = [
    ...Object.values(THEME_FILE),
    ...Object.values(STING_FILE),
    ...TAPE_FILES,
  ].sort();
  assert.deepEqual(manifestNames, expectedNames);
  assert.equal(Object.keys(THEME_FILE).length, 10);
});

// ---------------------------------------------------------------------------
// pauseAllBgm: hidden-tab suspension keeps the baseline and playhead, and the
// autoplay-blocked play() path swallows rejection without throwing.
// ---------------------------------------------------------------------------

type AudioListener = () => void;

/** Minimal HTMLAudioElement double; tracks play calls for assertions. */
class FakeAudio {
  src: string;
  loop = false;
  preload = 'auto';
  volume = 0;
  paused = true;
  ended = false;
  currentTime = 0;
  playCalls = 0;
  private listeners = new Map<string, Set<AudioListener>>();

  constructor(src: string) {
    this.src = src;
    fakeInstances.push(this);
  }

  addEventListener(type: string, fn: AudioListener): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  removeEventListener(type: string, fn: AudioListener): void {
    this.listeners.get(type)?.delete(fn);
  }

  /** Fire every listener registered for one event type (copy first so once-style detaches are safe). */
  dispatch(type: string): void {
    const set = this.listeners.get(type);
    if (set) for (const fn of [...set]) fn();
  }

  /** Count of listeners currently attached to one event type (read-only assertion helper). */
  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  pause(): void {
    this.paused = true;
  }

  play(): Promise<void> {
    this.playCalls += 1;
    this.paused = false;
    if (fakeAudioRejectOnPlay) {
      return Promise.reject(new Error('autoplay blocked before gesture'));
    }
    return Promise.resolve();
  }
}

const fakeInstances: FakeAudio[] = [];
let fakeAudioRejectOnPlay = false;

function stubAudioHost(): void {
  fakeInstances.length = 0;
  fakeAudioRejectOnPlay = false;
  (globalThis as unknown as Record<string, unknown>).window = {};
  (globalThis as unknown as Record<string, unknown>).Audio = FakeAudio;
}

function restoreAudioHost(): void {
  stopAllBgm();
  delete (globalThis as unknown as Record<string, unknown>).window;
  delete (globalThis as unknown as Record<string, unknown>).Audio;
  fakeInstances.length = 0;
}

test('pauseAllBgm pauses beds and stings but keeps elements, playheads and volume', () => {
  stubAudioHost();

  setZoneBgm('Z07'); // ear bed
  setStateBgm('chase'); // chase bed on top
  playSting('death');

  assert.equal(fakeInstances.length, 3, 'one cached element per bed / sting');
  const [earBed, chaseBed, sting] = fakeInstances;

  // Simulate a mid-playhead position and a live bed volume before suspension.
  earBed.currentTime = 12.5;
  earBed.volume = 0.5;
  chaseBed.currentTime = 4.25;
  chaseBed.volume = 0.5;
  sting.currentTime = 0.75;
  sting.volume = 0.6;
  const playCallsBeforePause = fakeInstances.map((el) => el.playCalls);

  pauseAllBgm();

  // Every cached element is paused; the singleton cache survives.
  assert.equal(fakeInstances.length, 3);
  for (const el of fakeInstances) assert.equal(el.paused, true, 'cached element paused');

  // Playhead and volume are preserved (stopAllBgm is the one that resets them).
  assert.equal(earBed.currentTime, 12.5);
  assert.equal(chaseBed.currentTime, 4.25);
  assert.equal(sting.currentTime, 0.75);
  assert.equal(earBed.volume, 0.5);
  assert.equal(chaseBed.volume, 0.5);
  assert.equal(sting.volume, 0.6);

  // The suspend path must not itself trigger play() (no autoplay nudge).
  assert.deepEqual(
    fakeInstances.map((el) => el.playCalls),
    playCallsBeforePause,
  );

  restoreAudioHost();
});

test('pauseAllBgm is repeatable on an empty / already-suspended host without throwing', () => {
  stubAudioHost();
  assert.doesNotThrow(() => pauseAllBgm());
  assert.doesNotThrow(() => pauseAllBgm());
  restoreAudioHost();
});

test('autoplay-blocked play() rejection is swallowed: no throw, no unhandled rejection', () => {
  stubAudioHost();
  fakeAudioRejectOnPlay = true;

  assert.doesNotThrow(() => setZoneBgm('Z07'));
  assert.doesNotThrow(() => setStateBgm('stealth'));
  assert.doesNotThrow(() => playSting('trueEnding'));

  // The rejected plays were still attempted; the manager attaches its catch synchronously.
  for (const el of fakeInstances) assert.ok(el.playCalls >= 1, 'blocked play was attempted');

  restoreAudioHost();
});

test('after pauseAllBgm, a later zone/state refresh retries play through the cached element', () => {
  stubAudioHost();

  setZoneBgm('Z11'); // eye bed
  pauseAllBgm();
  const eyeBed = fakeInstances[0];
  const playCallsAfterSuspend = eyeBed.playCalls;

  // Interaction-driven state refresh: a chase override, then returning to
  // exploration crossfades back onto the cached eye bed, which retries play().
  setStateBgm('chase');
  setStateBgm('exploration');
  assert.ok(fakeInstances.includes(eyeBed), 'eye bed cache survives the override');
  assert.ok(eyeBed.playCalls > playCallsAfterSuspend, 'retry invoked play() on the cache');

  restoreAudioHost();
});

// ---------------------------------------------------------------------------
// preloadAllAudio: every preload element attaches three { once: true } listeners,
// and the settle path symmetrically detaches them so no residual listener stays
// attached after the asset is ready, errors out, or is preloaded a second time.
// ---------------------------------------------------------------------------

const PRELOAD_LISTENER_TYPES = ['canplaythrough', 'loadeddata', 'error'] as const;

/** Settle one preload round; `mixed` splits the batch between ready and error paths. */
async function runPreloadRound(settleWith: 'ready' | 'error' | 'mixed'): Promise<FakeAudio[]> {
  const before = fakeInstances.length;
  const promise = preloadAllAudio();
  const round = fakeInstances.slice(before);
  assert.equal(round.length, getAudioAssetCount(), 'one preload element per manifest asset');
  round.forEach((el, index) => {
    const kind =
      settleWith === 'error' || (settleWith === 'mixed' && index % 2 === 1) ? 'error' : 'canplaythrough';
    el.dispatch(kind);
  });
  await promise;
  return round;
}

function assertNoPreloadListeners(el: FakeAudio, label: string): void {
  for (const type of PRELOAD_LISTENER_TYPES) {
    assert.equal(el.listenerCount(type), 0, `${label}: ${type} listener should be detached`);
  }
}

test('preloadAllAudio: settle path symmetrically detaches all three preload listeners', async () => {
  stubAudioHost();
  const round = await runPreloadRound('mixed');
  for (const el of round) assertNoPreloadListeners(el, 'settled element');
  restoreAudioHost();
});

test('preloadAllAudio: repeated calls build fresh elements without stacking or stale listeners', async () => {
  stubAudioHost();
  const first = await runPreloadRound('ready');
  const second = await runPreloadRound('ready');

  assert.equal(first.length, 14, 'first round preloads the full manifest');
  assert.equal(second.length, 14, 'second round preloads a fresh full manifest');
  assert.equal(fakeInstances.length, 28, 'two rounds each build a fresh 14-element batch');

  for (const el of fakeInstances) assertNoPreloadListeners(el, 'round element');
  assert.equal(getAudioAssetCount(), 14, 'manifest count is unchanged by repeat preload');

  restoreAudioHost();
});

test('preloadAllAudio: error events still settle every asset and resolve without hanging', async () => {
  stubAudioHost();
  const round = await runPreloadRound('error');
  assert.equal(round.length, 14);
  for (const el of round) assertNoPreloadListeners(el, 'errored element');
  restoreAudioHost();
});
