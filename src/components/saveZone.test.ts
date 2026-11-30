import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSavedZoneId } from './saveZone.ts';

test('a registered zone id resolves to itself', () => {
  assert.equal(resolveSavedZoneId('Z01'), 'Z01');
  assert.equal(resolveSavedZoneId('Z00'), 'Z00');
  assert.equal(resolveSavedZoneId('Z43'), 'Z43');
});

test('non-string values resolve to undefined', () => {
  assert.equal(resolveSavedZoneId(undefined), undefined);
  assert.equal(resolveSavedZoneId(null), undefined);
  assert.equal(resolveSavedZoneId(7), undefined);
  assert.equal(resolveSavedZoneId({ id: 'Z01' }), undefined);
  assert.equal(resolveSavedZoneId(['Z01']), undefined);
});

test('unregistered or malformed zone strings are dropped', () => {
  assert.equal(resolveSavedZoneId('Z99'), undefined);
  assert.equal(resolveSavedZoneId('z01'), undefined);
  assert.equal(resolveSavedZoneId(''), undefined);
  assert.equal(resolveSavedZoneId(' Z01 '), undefined);
});

test('prototype-owned keys are not accepted as zone ids', () => {
  assert.equal(resolveSavedZoneId('toString'), undefined);
  assert.equal(resolveSavedZoneId('constructor'), undefined);
  assert.equal(resolveSavedZoneId('hasOwnProperty'), undefined);
});
