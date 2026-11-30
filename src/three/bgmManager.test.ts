import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allAudioUrls,
  getAudioAssetCount,
  resolveBedKey,
  themeForZone,
} from './bgmManager.ts';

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
