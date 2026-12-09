import assert from 'node:assert/strict';
import test from 'node:test';
import { getInspectCardLabels } from './inspectLabels.ts';

test('English labels use the inspection caption and English close action', () => {
  const labels = getInspectCardLabels('en', 3, 6);
  assert.equal(labels.countCaption, 'Inspected 3/6');
  assert.equal(labels.subtitleFallback, 'An object left behind in the facility.');
  assert.equal(labels.closeAria, 'Close inspection');
});

test('Chinese labels use the traditional caption and Chinese close action', () => {
  const labels = getInspectCardLabels('cn', 1, 4);
  assert.equal(labels.countCaption, '已檢視 1/4');
  assert.equal(labels.subtitleFallback, '設施內現場陳設檢視。');
  assert.equal(labels.closeAria, '關閉檢視');
});

test('count and total are interpolated verbatim in either language', () => {
  const en = getInspectCardLabels('en', 0, 12);
  assert.equal(en.countCaption, 'Inspected 0/12');
  const cn = getInspectCardLabels('cn', 12, 12);
  assert.equal(cn.countCaption, '已檢視 12/12');
});

test('non-finite or over-counted inspection numbers degrade to a safe caption', () => {
  const bad = getInspectCardLabels('cn', NaN, Infinity);
  assert.equal(bad.countCaption, '已檢視 0/0');

  const over = getInspectCardLabels('en', 99, 6);
  assert.equal(over.countCaption, 'Inspected 6/6');

  const zero = getInspectCardLabels('cn', 3, 0);
  assert.equal(zero.countCaption, '已檢視 0/0');
});

test('a negative count clamps to zero and a fractional count floors before display', () => {
  assert.equal(getInspectCardLabels('en', -3, 6).countCaption, 'Inspected 0/6');
  assert.equal(getInspectCardLabels('cn', 3.7, 6).countCaption, '已檢視 3/6');
  assert.equal(getInspectCardLabels('en', 0.4, 6).countCaption, 'Inspected 0/6');
});
