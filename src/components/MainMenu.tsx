import { APP_VERSION } from '../data/version';

interface MainMenuProps {
  onStart: () => void;
}

/**
 * Boot title screen shown before the loading / wake sequence. Sits over the
 * already-initialised WebGL canvas; the start button is the first user gesture
 * that unlocks audio playback and triggers the preload.
 */
export function MainMenu({ onStart }: MainMenuProps) {
  const percent = APP_VERSION;
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 bg-[#07080a]/92">
      <div className="pointer-events-none absolute inset-0 horror-vignette" aria-hidden="true" />

      <div className="relative flex flex-col items-center text-center space-y-6 max-w-xl">
        <p className="font-mono-tabular text-[11px] tracking-[0.35em] text-[#8bc9b5]/80 uppercase">
          迴廊實驗室
        </p>

        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-[0.18em] text-[#f2f3f4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          第 7201 面
        </h1>

        <p className="text-xs sm:text-sm text-[#a4aab2] leading-relaxed max-w-md">
          在一間封閉的住宿房醒來，穿過五感失真的房間，找出這面迴廊循環的盡頭。
        </p>

        <button
          type="button"
          onClick={onStart}
          className="studio-cta-primary px-8 py-3 rounded-md text-sm font-medium tracking-[0.12em] text-[#f2f3f4] cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.99]"
        >
          第一人稱遊玩
        </button>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-white/30">
          <span className="font-mono-tabular">{percent}</span>
          <span aria-hidden="true">·</span>
          <span>拖曳環視</span>
          <span aria-hidden="true">·</span>
          <span>WASD 移動</span>
          <span aria-hidden="true">·</span>
          <span>E 互動</span>
        </div>
      </div>
    </div>
  );
}
