import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SceneEngine } from './SceneEngine.ts';
import {
  REDUCED_MOTION_QUERY,
  resolveReducedMotionMatches,
  resolveReducedMotionMediaQuery,
} from './reducedMotion.ts';

/* ------------------------------------------------------------------------- */
/* Pure helper: matches flag                                                  */
/* ------------------------------------------------------------------------- */

test('resolveReducedMotionMatches reads only a strict boolean matches flag', () => {
  assert.equal(resolveReducedMotionMatches({ matches: true }), true);
  assert.equal(resolveReducedMotionMatches({ matches: false }), false);
  for (const bad of [null, undefined, true, false, 42, 'yes', { matches: 'yes' }, { matches: 1 }, {}]) {
    assert.equal(resolveReducedMotionMatches(bad), false, `expected false for ${String(bad)}`);
  }
});

/* ------------------------------------------------------------------------- */
/* Pure helper: MediaQueryList resolution                                    */
/* ------------------------------------------------------------------------- */

test('resolveReducedMotionMediaQuery returns the object matchMedia produces', () => {
  const mql = { matches: false };
  let capturedQuery = '';
  const host = {
    matchMedia: (query: string) => {
      capturedQuery = query;
      return mql;
    },
  };
  assert.equal(resolveReducedMotionMediaQuery(host), mql);
  assert.equal(capturedQuery, REDUCED_MOTION_QUERY);
});

test('resolveReducedMotionMediaQuery degrades to null without matchMedia', () => {
  for (const bad of [null, undefined, {}, { matchMedia: 'not-a-function' }, { matchMedia: 42 }]) {
    assert.equal(resolveReducedMotionMediaQuery(bad), null, `expected null for ${String(bad)}`);
  }
});

test('resolveReducedMotionMediaQuery returns null when matchMedia throws', () => {
  const host = {
    matchMedia: () => {
      throw new Error('boom');
    },
  };
  assert.equal(resolveReducedMotionMediaQuery(host), null);
});

test('resolveReducedMotionMediaQuery returns null for a non-object result', () => {
  const host = { matchMedia: () => 'not-an-mql' };
  assert.equal(resolveReducedMotionMediaQuery(host), null);
});

/* ------------------------------------------------------------------------- */
/* SceneEngine listener: register / detach pairing with a stub MQL            */
/* ------------------------------------------------------------------------- */

type StubMql = {
  matches: boolean;
  listeners: Set<() => void>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  addListener?: (listener: () => void) => void;
  removeListener?: (listener: () => void) => void;
};

function makeStubMql(matches: boolean): StubMql {
  const listeners = new Set<() => void>();
  return {
    matches,
    listeners,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  };
}

function makeEngineStub() {
  const engine = Object.create(SceneEngine.prototype) as unknown as {
    disposed: boolean;
    reducedMotionMediaQuery: StubMql | null;
    attachReducedMotionListener: () => void;
    detachReducedMotionListener: () => void;
  };
  engine.disposed = false;
  engine.reducedMotionMediaQuery = null;
  return engine;
}

function installWindowStub(host: unknown): void {
  (globalThis as unknown as Record<string, unknown>).window = host;
}

function uninstallWindowStub(): void {
  delete (globalThis as unknown as Record<string, unknown>).window;
}

test('attach registers one change listener and detach removes it on the modern path', () => {
  const mql = makeStubMql(false);
  installWindowStub({ matchMedia: () => mql });
  try {
    const engine = makeEngineStub();
    engine.attachReducedMotionListener();
    assert.equal(engine.reducedMotionMediaQuery, mql);
    assert.equal(mql.listeners.size, 1);
    engine.detachReducedMotionListener();
    assert.equal(mql.listeners.size, 0);
    assert.equal(engine.reducedMotionMediaQuery, null);
  } finally {
    uninstallWindowStub();
  }
});

test('attach/detach fall back to legacy addListener/removeListener when addEventListener is absent', () => {
  const legacyListeners = new Set<() => void>();
  const mql = {
    matches: false,
    addListener: (listener: () => void) => legacyListeners.add(listener),
    removeListener: (listener: () => void) => legacyListeners.delete(listener),
  };
  installWindowStub({ matchMedia: () => mql });
  try {
    const engine = makeEngineStub();
    engine.attachReducedMotionListener();
    assert.equal(legacyListeners.size, 1);
    engine.detachReducedMotionListener();
    assert.equal(legacyListeners.size, 0);
  } finally {
    uninstallWindowStub();
  }
});

test('attach is a safe no-op when the host has no matchMedia', () => {
  installWindowStub({});
  try {
    const engine = makeEngineStub();
    engine.attachReducedMotionListener();
    assert.equal(engine.reducedMotionMediaQuery, null);
    // Detaching must not throw on a null MQL.
    engine.detachReducedMotionListener();
  } finally {
    uninstallWindowStub();
  }
});

/* ------------------------------------------------------------------------- */
/* Source-level wiring: handler body, constructor attach, dispose detach       */
/* ------------------------------------------------------------------------- */

const SCENE_ENGINE = fileURLToPath(new URL('./SceneEngine.ts', import.meta.url));
const SOURCE = readFileSync(SCENE_ENGINE, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/[^\n]*/g, '');

/** Brace-matched body of the handler field declared by the given signature. */
function methodBody(source: string, signature: string): string {
  const start = source.indexOf(signature);
  assert.ok(start >= 0, `${signature} exists`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open, i + 1);
    }
  }
  throw new Error(`unbalanced braces in ${signature}`);
}

test('handler re-reads matches, refreshes reducedMotion and recomputes menuMotion', () => {
  const body = methodBody(SOURCE, 'private handleReducedMotionChange = () => {');
  assert.ok(body.includes('if (this.disposed) return;'));
  assert.ok(body.includes('this.reducedMotion = resolveReducedMotionMatches(this.reducedMotionMediaQuery)'));
  assert.ok(body.includes('this.menuMotion = resolveMenuMotionParams({'));
  assert.ok(body.includes('reducedMotion: this.reducedMotion'));
  assert.ok(body.includes('quality: this.currentQuality'));
});

test('constructor attaches the reduced-motion listener and dispose detaches it', () => {
  const constructorIdx = SOURCE.indexOf('constructor(');
  const disposeIdx = SOURCE.indexOf('public dispose() {');
  assert.ok(constructorIdx >= 0, 'constructor exists');
  assert.ok(disposeIdx >= 0, 'dispose exists');
  const constructorBody = SOURCE.slice(constructorIdx, disposeIdx);
  const disposeBody = SOURCE.slice(disposeIdx, SOURCE.length);
  assert.ok(constructorBody.includes('this.attachReducedMotionListener()'));
  assert.ok(disposeBody.includes('this.detachReducedMotionListener()'));
});
