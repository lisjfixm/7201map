import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_VERSION, APP_VERSION_SEMVER } from './version';

const root = process.cwd();

test('version: label and semver are well-formed and agree', () => {
  const labelMatch = /^vdb (\d+\.\d+)$/.exec(APP_VERSION);
  assert.ok(labelMatch, `APP_VERSION malformed: ${APP_VERSION}`);
  assert.match(APP_VERSION_SEMVER, /^\d+\.\d+\.\d+$/);

  const [, labelMinor] = labelMatch;
  const semverParts = APP_VERSION_SEMVER.split('.');
  assert.equal(`${semverParts[0]}.${semverParts[1]}`, labelMinor);
});

test('version: package.json and metadata.json mirror the source version', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string };
  const meta = JSON.parse(readFileSync(join(root, 'metadata.json'), 'utf8')) as { version: string };

  assert.equal(pkg.version, APP_VERSION_SEMVER);
  assert.equal(meta.version, APP_VERSION);
});
