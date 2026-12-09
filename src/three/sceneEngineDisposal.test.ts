import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SCENE_ENGINE = fileURLToPath(new URL('./SceneEngine.ts', import.meta.url));
const RAW_SOURCE = readFileSync(SCENE_ENGINE, 'utf8');

/** Strip block and line comments so prose mentions do not count as dispose calls. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
}

const SOURCE = stripComments(RAW_SOURCE);

/** Brace-matched body of a method declared by the given signature snippet. */
function methodBody(source: string, signature: string): string {
  const start = source.indexOf(signature);
  assert.ok(start >= 0, `${signature} method exists in SceneEngine`);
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

test('every composer teardown pairs with an explicit bloomPass disposal', () => {
  const composerDisposes = SOURCE.match(/composer\??\.dispose\(\)/g) ?? [];
  const bloomDisposes = SOURCE.match(/bloomPass[^\n]*?\.dispose\(\)/g) ?? [];
  // composer.dispose() does not own pass GPU resources, so each composer
  // teardown must release the bloom pass's internal render targets itself.
  assert.equal(
    composerDisposes.length,
    bloomDisposes.length,
    `composer dispose sites (${composerDisposes.length}) must pair 1:1 with bloomPass dispose sites (${bloomDisposes.length})`,
  );
  assert.ok(composerDisposes.length >= 6, 'expected the full composer teardown sites to be covered');
});

test('the public dispose() releases the bloom pass before dropping the composer', () => {
  const disposeBody = methodBody(SOURCE, 'public dispose() {');
  const bloomIdx = disposeBody.search(/bloomPass[^\n]*?\.dispose\(\)/);
  const composerIdx = disposeBody.search(/composer\??\.dispose\(\)/);
  assert.ok(bloomIdx >= 0, 'dispose() must dispose the bloom pass');
  assert.ok(composerIdx >= 0, 'dispose() must dispose the composer');
  assert.ok(bloomIdx < composerIdx, 'bloom pass must be released before the composer is dropped');
});

test('the GLB export strip path reuses the shared material map-field list', () => {
  // The nine GPU texture slots are owned by resourceOwnership.MATERIAL_MAP_FIELDS;
  // the export strip path must not keep a second hard-coded copy that can drift.
  assert.ok(
    /import\s*{[^}]*MATERIAL_MAP_FIELDS[^}]*}\s*from\s*'\.\/resourceOwnership'/.test(SOURCE),
    'SceneEngine imports MATERIAL_MAP_FIELDS from resourceOwnership',
  );
  const stripStart = SOURCE.indexOf('private static stripDataTextureMaps(');
  assert.ok(stripStart >= 0, 'stripDataTextureMaps method exists in SceneEngine');
  const stripWindow = SOURCE.slice(stripStart, stripStart + 1400);
  assert.ok(stripWindow.includes('MATERIAL_MAP_FIELDS'), 'stripDataTextureMaps iterates the shared field list');
  assert.ok(
    !/normalMap',\s*'roughnessMap',\s*'metalnessMap',\s*'aoMap',\s*'emissiveMap',\s*'alphaMap',\s*'bumpMap',\s*'displacementMap'/.test(SOURCE),
    'SceneEngine no longer duplicates the nine texture slots inline',
  );
});
