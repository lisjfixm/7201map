import { describeLoadingStatus } from './loadingStatus';

interface LoadingScreenProps {
  loaded: number;
  total: number;
  /** Preload settled with errors; the flow still proceeds, copy stays non-fatal. */
  failed?: boolean;
  onSkip: () => void;
}

/**
 * Preload gate between the title menu and the wake cutscene. The progress bar
 * tracks downloaded audio assets; skipping does not cancel the background
 * fetch — the remaining assets finish warming up in the cache.
 */
export function LoadingScreen({ loaded, total, failed = false, onSkip }: LoadingScreenProps) {
  const status = describeLoadingStatus(loaded, total, failed);
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 bg-[#060709]">
      <div
        className="menu-haze pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 20% 15%, rgba(58, 107, 95, 0.14) 0%, transparent 60%),' +
            'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(10, 12, 15, 0) 40%, rgba(4, 5, 7, 0.9) 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 horror-vignette" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 horror-grain opacity-50" aria-hidden="true" />

      <div className="relative w-full max-w-md space-y-6">
        <div className="menu-enter text-center space-y-2" style={{ animationDelay: '60ms' }}>
          <p className="font-mono-tabular text-[11px] tracking-[0.35em] text-[#8bc9b5]/80 uppercase">
            Loading
          </p>
          <h2 className="font-editorial text-xl font-semibold tracking-[0.16em] text-[#f2f3f4]">
            準備進入迴廊
          </h2>
          <p className="text-[11px] text-[#b4bac2] tracking-wide">{status.hintLine}</p>
        </div>

        <div className="menu-enter space-y-2.5" style={{ animationDelay: '150ms' }}>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            {status.preparing ? (
              <div className="loading-indeterminate h-full w-1/3 rounded-full bg-gradient-to-r from-[#325e51] to-[#8bc9b5]" />
            ) : (
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#325e51] to-[#8bc9b5] transition-[width] duration-200 ease-out"
                style={{ width: `${status.percent}%` }}
              />
            )}
          </div>
          <div className="flex items-center justify-between font-mono-tabular text-[11px] text-white/55">
            <span>{status.statusLine}</span>
            <span>{status.preparing ? '…' : `${status.percent}%`}</span>
          </div>
        </div>

        {status.failed && (
          <div
            role="status"
            className="menu-enter rounded-md border border-[#a3423c]/55 bg-[#211112]/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#f5c2be]"
          >
            部分音訊未能載入；你仍可跳過載入進入迴廊，缺漏檔案會於背景繼續快取。
          </div>
        )}

        <div className="menu-enter flex justify-center pt-2" style={{ animationDelay: '240ms' }}>
          <button
            type="button"
            onClick={onSkip}
            className="menu-secondary-btn"
          >
            <span className="menu-secondary-label">跳過載入</span>
          </button>
        </div>
      </div>
    </div>
  );
}
