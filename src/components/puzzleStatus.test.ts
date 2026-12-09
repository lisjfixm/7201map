import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatE1CountdownMessage,
  formatE4ChargeStatus,
  puzzleNodeStatus,
} from './puzzleStatus.ts';

test('formatE4ChargeStatus uses the charged wording when enhanced', () => {
  assert.equal(
    formatE4ChargeStatus(2.4, 1.1, true),
    '已蓄壓：讀條 2.4 秒、僵直容許 1.1 秒，管路泛墨綠。',
  );
});

test('formatE4ChargeStatus uses the standard wording when not enhanced', () => {
  assert.equal(
    formatE4ChargeStatus(2.4, 1.1, false),
    '標準狀態：讀條 2.4 秒、僵直容許 1.1 秒（須於 Z27 蓄壓）。',
  );
});

test('formatE4ChargeStatus degrades non-finite seconds to 0.0', () => {
  assert.equal(
    formatE4ChargeStatus(NaN, Infinity, false),
    '標準狀態：讀條 0.0 秒、僵直容許 0.0 秒（須於 Z27 蓄壓）。',
  );
});

test('formatE1CountdownMessage embeds the truncated remaining seconds', () => {
  assert.equal(
    formatE1CountdownMessage(12),
    '四週目限時倒數：12 秒內須完成六位密碼輸入',
  );
  assert.equal(formatE1CountdownMessage(9.9), '四週目限時倒數：9 秒內須完成六位密碼輸入');
});

test('formatE1CountdownMessage returns null for absent or invalid countdowns', () => {
  assert.equal(formatE1CountdownMessage(null), null);
  assert.equal(formatE1CountdownMessage(-3), null);
  assert.equal(formatE1CountdownMessage(NaN), null);
});

test('formatE4ChargeStatus renders the English variant by language', () => {
  assert.equal(
    formatE4ChargeStatus(2.4, 1.1, true, 'en'),
    'Pressurized: readout 2.4s, stagger tolerance 1.1s; the pipes glow dark green.',
  );
  assert.equal(
    formatE4ChargeStatus(2.4, 1.1, false, 'en'),
    'Standard: readout 2.4s, stagger tolerance 1.1s (charge at Z27).',
  );
});

test('formatE1CountdownMessage renders the English variant by language', () => {
  assert.equal(
    formatE1CountdownMessage(12, 'en'),
    'Fourth-loop limit: enter the six-digit code within 12s.',
  );
  assert.equal(formatE1CountdownMessage(-3, 'en'), null);
});

test('puzzleNodeStatus distinguishes solved, triggered and untouched nodes', () => {
  assert.equal(puzzleNodeStatus(true, 0), '完成');
  assert.equal(puzzleNodeStatus(false, 2), '已觸發 ×2');
  assert.equal(puzzleNodeStatus(false, 0), '操作');
  assert.equal(puzzleNodeStatus(true, 0, 'en'), 'Done');
  assert.equal(puzzleNodeStatus(false, 3, 'en'), 'Triggered ×3');
  assert.equal(puzzleNodeStatus(false, 0, 'en'), 'Act');
});

test('puzzleNodeStatus guards non-finite and negative hit counts', () => {
  assert.equal(puzzleNodeStatus(false, -2), '操作');
  assert.equal(puzzleNodeStatus(false, NaN), '操作');
  assert.equal(puzzleNodeStatus(false, NaN, 'en'), 'Act');
});
