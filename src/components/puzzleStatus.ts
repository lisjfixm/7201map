/**
 * Pure status-sentence formatting for the puzzle / E1–E5 enhancement drawer.
 * The DOM-bound interaction state stays in the component; these helpers only
 * turn plain numbers and flags into the existing localized captions.
 */

import type { GameLang } from '../data/puzzleEngine';

/** Two-decimal-safe one-decimal seconds caption; non-finite degrades to 0.0. */
function formatSeconds(value: number): string {
  const v = Number.isFinite(value) ? value : 0;
  return v.toFixed(1);
}

/**
 * E4 hydraulic gate status: charge-read seconds and stagger tolerance.
 * `enhanced` mirrors the Z27 charged state; the wording differs per state but
 * the numbers stay one-place captions. Default language is Chinese, matching
 * the pre-localized call sites.
 */
export function formatE4ChargeStatus(
  chargeSec: number,
  staggerSec: number,
  enhanced: boolean,
  lang: GameLang = 'cn',
): string {
  const charge = formatSeconds(chargeSec);
  const stagger = formatSeconds(staggerSec);
  if (lang === 'en') {
    return enhanced
      ? `Pressurized: readout ${charge}s, stagger tolerance ${stagger}s; the pipes glow dark green.`
      : `Standard: readout ${charge}s, stagger tolerance ${stagger}s (charge at Z27).`;
  }
  return enhanced
    ? `已蓄壓：讀條 ${charge} 秒、僵直容許 ${stagger} 秒，管路泛墨綠。`
    : `標準狀態：讀條 ${charge} 秒、僵直容許 ${stagger} 秒（須於 Z27 蓄壓）。`;
}

/** E1 four-loop countdown banner caption; null countdown has no message. */
export function formatE1CountdownMessage(
  countdownSec: number | null,
  lang: GameLang = 'cn',
): string | null {
  if (countdownSec === null || !Number.isFinite(countdownSec) || countdownSec < 0) {
    return null;
  }
  const seconds = Math.trunc(countdownSec);
  return lang === 'en'
    ? `Fourth-loop limit: enter the six-digit code within ${seconds}s.`
    : `四週目限時倒數：${seconds} 秒內須完成六位密碼輸入`;
}

/**
 * Per-node status caption in the current-zone puzzle list.
 * - solved whole puzzle: `完成` / `Done`
 * - triggered before completion: `已觸發 ×n` / `Triggered ×n`
 * - untouched: `操作` / `Act`
 */
export function puzzleNodeStatus(
  solved: boolean,
  hitCount: number,
  lang: GameLang = 'cn',
): string {
  if (solved) return lang === 'en' ? 'Done' : '完成';
  const hits = Number.isFinite(hitCount) && hitCount > 0 ? Math.floor(hitCount) : 0;
  if (hits > 0) return lang === 'en' ? `Triggered ×${hits}` : `已觸發 ×${hits}`;
  return lang === 'en' ? 'Act' : '操作';
}
