/**
 * Pure loading-gate status formatting for the preload screen.
 *
 * DOM-free and headless-testable: the loader only renders the prepared /
 * progress / failure captions derived from the loaded/total counters and the
 * optional failure flag. A missing or corrupt counter degrades to 0% instead
 * of NaN; the failure copy stays non-fatal (the boot flow still proceeds).
 */

import { computeProgressPercent } from './progress';

export interface LoadingStatus {
  /** No asset count reported yet: show the indeterminate bar instead of a ratio. */
  preparing: boolean;
  /** 0–100 integer progress caption. */
  percent: number;
  /** Primary status line under the heading. */
  statusLine: string;
  /** Secondary hint line; carries the non-fatal failure copy when flagged. */
  hintLine: string;
  /** True when the preload reported a partial / total failure. */
  failed: boolean;
}

/**
 * Describe the loading gate from raw counters. `failed` marks a preload that
 * settled with errors; the flow still continues, so the copy frames the missing
 * assets as background-cacheable rather than a hard stop.
 */
export function describeLoadingStatus(
  loaded: number,
  total: number,
  failed = false,
): LoadingStatus {
  const preparing = !Number.isFinite(total) || total <= 0;
  const percent = computeProgressPercent(loaded, total);

  const statusLine = failed
    ? '部分音訊資產載入失敗，仍可進入迴廊'
    : preparing
      ? '準備載入資產…'
      : `${loaded} / ${total}`;

  const hintLine = failed
    ? '缺漏的音訊會於背景繼續快取；若回放異常，請重新整理頁面。'
    : '正在載入音訊與場景資產…';

  return { preparing, percent, statusLine, hintLine, failed };
}
