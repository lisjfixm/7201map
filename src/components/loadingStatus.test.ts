import assert from 'node:assert/strict';
import test from 'node:test';
import { describeLoadingStatus } from './loadingStatus.ts';

test('preparing state shows indeterminate copy before the asset count arrives', () => {
  const status = describeLoadingStatus(0, 0);
  assert.equal(status.preparing, true);
  assert.equal(status.percent, 0);
  assert.equal(status.statusLine, '準備載入資產…');
  assert.equal(status.failed, false);
});

test('progress state renders loaded/total and the computed percent', () => {
  const status = describeLoadingStatus(3, 10);
  assert.equal(status.preparing, false);
  assert.equal(status.percent, 30);
  assert.equal(status.statusLine, '3 / 10');
});

test('failed flag keeps the flow non-fatal and shows the fallback copy', () => {
  const status = describeLoadingStatus(2, 10, true);
  assert.equal(status.failed, true);
  assert.equal(status.statusLine, '部分音訊資產載入失敗，仍可進入迴廊');
  assert.ok(status.hintLine.includes('重新整理'));
});

test('corrupt counters degrade to an indeterminate zero-percent state', () => {
  const status = describeLoadingStatus(NaN, Infinity);
  assert.equal(status.preparing, true);
  assert.equal(status.percent, 0);
  assert.equal(status.failed, false);
});

test('over-counted loaded value never reports above 100 percent', () => {
  const status = describeLoadingStatus(12, 10);
  assert.equal(status.percent, 100);
});
