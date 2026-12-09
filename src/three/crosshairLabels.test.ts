import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameLang } from '../data/puzzleEngine';
import {
  cabinetLabel,
  cassetteLabel,
  doorLabel,
  inspectLabel,
} from './crosshairLabels.ts';

test('door label offers the close action when open and the open action when closed', () => {
  assert.equal(doorLabel(true, '側門 A'), '關閉門：側門 A');
  assert.equal(doorLabel(false, '側門 A'), '開啟門：側門 A');
});

test('cabinet label offers collapse when open and expand when closed', () => {
  assert.equal(cabinetLabel(true, '檔案櫃 3'), '關閉檔案櫃（收合抽屜）：檔案櫃 3');
  assert.equal(cabinetLabel(false, '檔案櫃 3'), '開啟檔案櫃（展開全部抽屜與卷宗）：檔案櫃 3');
});

test('cassette label offers stop when playing and play when stopped', () => {
  assert.equal(cassetteLabel(true, '卡帶 07'), '停止卡帶：卡帶 07');
  assert.equal(cassetteLabel(false, '卡帶 07'), '播放卡帶：卡帶 07');
});

test('inspect label wraps the pocket prop / aberration name', () => {
  assert.equal(inspectLabel('舊日記'), '檢視：舊日記');
  assert.equal(inspectLabel(''), '檢視：');
});

test('English labels route through the localized verb selection', () => {
  const en: GameLang = 'en';
  assert.equal(doorLabel(true, '側門 A', en), 'Close door：側門 A');
  assert.equal(doorLabel(false, '側門 A', en), 'Open door：側門 A');
  assert.equal(cabinetLabel(true, '檔案櫃 3', en), 'Close cabinet：檔案櫃 3');
  assert.equal(cabinetLabel(false, '檔案櫃 3', en), 'Open cabinet：檔案櫃 3');
  assert.equal(cassetteLabel(true, '卡帶 07', en), 'Stop tape：卡帶 07');
  assert.equal(cassetteLabel(false, '卡帶 07', en), 'Play tape：卡帶 07');
  assert.equal(inspectLabel('舊日記', en), 'Inspect：舊日記');
});

test('Chinese mode always renders the original Chinese wording', () => {
  const cn: GameLang = 'cn';
  assert.equal(doorLabel(true, '側門 A', cn), '關閉門：側門 A');
  assert.equal(doorLabel(false, '側門 A', cn), '開啟門：側門 A');
  assert.equal(cabinetLabel(true, '檔案櫃 3', cn), '關閉檔案櫃（收合抽屜）：檔案櫃 3');
  assert.equal(cassetteLabel(false, '卡帶 07', cn), '播放卡帶：卡帶 07');
  assert.equal(inspectLabel('舊日記', cn), '檢視：舊日記');
});

test('label verbs describe the next action and match the open/playing state', () => {
  // Open door -> close; closed door -> open; open cabinet -> collapse; closed -> expand.
  assert.equal(doorLabel(true, 'X').startsWith('關閉門'), true);
  assert.equal(doorLabel(false, 'X').startsWith('開啟門'), true);
  assert.equal(cabinetLabel(true, 'X').startsWith('關閉檔案櫃'), true);
  assert.equal(cabinetLabel(false, 'X').startsWith('開啟檔案櫃'), true);
  // Playing tape -> stop; stopped tape -> play.
  assert.equal(cassetteLabel(true, 'X').startsWith('停止卡帶'), true);
  assert.equal(cassetteLabel(false, 'X').startsWith('播放卡帶'), true);
});
