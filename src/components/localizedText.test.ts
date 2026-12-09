import assert from 'node:assert/strict';
import test from 'node:test';
import { pickLocalized, pickMaterialPrompt } from './localizedText.ts';

test('English mode returns the English variant', () => {
  assert.equal(pickLocalized('中文', 'English', 'en'), 'English');
});

test('Chinese mode always returns the Chinese copy', () => {
  assert.equal(pickLocalized('中文', 'English', 'cn'), '中文');
});

test('English mode falls back to Chinese when English is nullish', () => {
  assert.equal(pickLocalized('中文', undefined, 'en'), '中文');
  assert.equal(pickLocalized('中文', null as unknown as string, 'en'), '中文');
});

test('missing Chinese copy degrades to the English fallback', () => {
  assert.equal(pickLocalized('', 'English', 'cn'), '');
  assert.equal(pickLocalized('', 'English', 'en'), 'English');
});

test('pickMaterialPrompt prefers card English, then shared fallback, then Chinese', () => {
  assert.equal(
    pickMaterialPrompt('中文卡', 'Card EN', 'Shared EN', 'en'),
    'Card EN',
  );
  assert.equal(
    pickMaterialPrompt('中文卡', undefined, 'Shared EN', 'en'),
    'Shared EN',
  );
  assert.equal(
    pickMaterialPrompt('中文卡', undefined, undefined, 'en'),
    '中文卡',
  );
  assert.equal(
    pickMaterialPrompt('中文卡', 'Card EN', 'Shared EN', 'cn'),
    '中文卡',
  );
});
