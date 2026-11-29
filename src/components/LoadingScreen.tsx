interface LoadingScreenProps {
  loaded: number;
  total: number;
  onSkip: () => void;
}

/**
 * Preload gate between the title menu and the wake cutscene. The progress bar
 * tracks downloaded audio assets; skipping does not cancel the background
 * fetch — the remaining assets finish warming up in the cache.
 */
export function LoadingScreen({ loaded, total, onSkip }: LoadingScreenProps) {
  const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
  const percent = Math.round(ratio * 100);
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 bg-[#07080a]/92">
      <div className="pointer-events-none absolute inset-0 horror-vignette" aria-hidden="true" />

      <div className="relative w-full max-w-md space-y-5">
        <div className="text-center space-y-1.5">
          <h2 className="font-editorial text-lg font-semibold tracking-[0.14em] text-[#f2f3f4]">
            準備進入迴廊
          </h2>
          <p className="text-[11px] text-[#a4aab2] tracking-wide">
            正在載入音訊與場景資產…
          </p>
        </div>

        <div className="space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#325e51] to-[#8bc9b5] transition-[width] duration-200 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono-tabular text-[11px] text-white/40">
            <span>
              {loaded} / {total}
            </span>
            <span>{percent}%</span>
          </div>
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onSkip}
            className="px-5 py-2 rounded-md text-xs font-medium tracking-[0.1em] text-[#c8ccd1] border border-white/[0.14] bg-white/[0.04] cursor-pointer transition-all hover:bg-white/[0.08] active:scale-[0.99]"
          >
            跳過載入
          </button>
        </div>
      </div>
    </div>
  );
}
