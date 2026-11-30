import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCassetteVolume,
  playCassetteUrl,
  releaseAllCassettes,
  setCassetteVolume,
  stopAllCassettes,
} from './cassettePlayers.ts';

test('cassette master volume defaults to 1, is persisted via getter, and clamps to 0..1', () => {
  assert.equal(getCassetteVolume(), 1);

  setCassetteVolume(0.7);
  assert.equal(getCassetteVolume(), 0.7);

  setCassetteVolume(5);
  assert.equal(getCassetteVolume(), 1);

  setCassetteVolume(-1);
  assert.equal(getCassetteVolume(), 0);

  setCassetteVolume(NaN);
  assert.equal(getCassetteVolume(), 1, 'non-finite volume falls back to 1');

  setCassetteVolume(0);
  assert.equal(getCassetteVolume(), 0, 'volume 0 represents a muted master');
});

type EndedListener = () => void;

/** Minimal HTMLAudioElement double; tracks listener registration for assertions. */
class FakeAudio {
  src: string;
  loop = false;
  preload = '';
  volume = 1;
  paused = true;
  ended = false;
  currentTime = 0;
  private listeners = new Map<string, Set<EndedListener>>();

  constructor(src: string) {
    this.src = src;
    fakeInstances.push(this);
  }

  addEventListener(type: string, fn: EndedListener): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  removeEventListener(type: string, fn: EndedListener): void {
    this.listeners.get(type)?.delete(fn);
  }

  hasListener(type: string): boolean {
    return (this.listeners.get(type)?.size ?? 0) > 0;
  }

  simulateEnded(): void {
    this.listeners.get('ended')?.forEach((fn) => fn());
  }

  pause(): void {
    this.paused = true;
  }

  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
}

const fakeInstances: FakeAudio[] = [];

function stubAudioHost(): void {
  fakeInstances.length = 0;
  (globalThis as unknown as Record<string, unknown>).window = {};
  (globalThis as unknown as Record<string, unknown>).Audio = FakeAudio;
}

function restoreAudioHost(): void {
  releaseAllCassettes();
  delete (globalThis as unknown as Record<string, unknown>).window;
  delete (globalThis as unknown as Record<string, unknown>).Audio;
  fakeInstances.length = 0;
}

test('stopAllCassettes pauses tapes but keeps the warm singleton elements', () => {
  stubAudioHost();

  playCassetteUrl('tape-a.m4a', () => undefined);
  playCassetteUrl('tape-b.m4a');
  assert.equal(fakeInstances.length, 2);

  stopAllCassettes();
  assert.equal(fakeInstances.length, 2, 'cached elements survive the pause-only stop');
  for (const el of fakeInstances) assert.equal(el.paused, true);

  // Replaying a cached URL must not allocate a new element.
  playCassetteUrl('tape-a.m4a');
  assert.equal(fakeInstances.length, 2);

  restoreAudioHost();
});

test('releaseAllCassettes detaches ended listeners, clears maps, and lets a fresh singleton rebuild', () => {
  stubAudioHost();

  let endedCalls = 0;
  playCassetteUrl('tape-a.m4a', () => {
    endedCalls += 1;
  });
  const first = fakeInstances[0];
  assert.ok(first.hasListener('ended'));

  // The handler fires while the element is still held in the singleton map.
  first.simulateEnded();
  assert.equal(endedCalls, 1);

  releaseAllCassettes();
  assert.equal(first.hasListener('ended'), false, 'ended listener is detached on release');
  assert.equal(first.paused, true);
  assert.equal(first.currentTime, 0);

  // The old map was cleared: replaying allocates a brand-new element.
  playCassetteUrl('tape-a.m4a');
  assert.equal(fakeInstances.length, 2);
  assert.notEqual(fakeInstances[1], first);

  // The released element's removed listener must no longer invoke the handler.
  first.simulateEnded();
  assert.equal(endedCalls, 1, 'released element cannot reach its old handler');

  restoreAudioHost();
});
