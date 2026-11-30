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
  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#060709]">
      {/* Atmospheric backdrop layers */}
      <div
        className="menu-haze pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 18% 12%, rgba(58, 107, 95, 0.16) 0%, transparent 60%),' +
            'radial-gradient(ellipse 55% 45% at 85% 88%, rgba(255, 59, 48, 0.1) 0%, transparent 60%),' +
            'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(10, 12, 15, 0) 40%, rgba(4, 5, 7, 0.9) 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 horror-vignette" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 horror-grain opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 horror-scanlines opacity-25" aria-hidden="true" />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-10">
        <span className="font-mono-tabular text-[11px] tracking-[0.2em] text-white/35">
          {APP_VERSION}
        </span>
        <span className="font-mono-tabular text-[11px] tracking-[0.2em] text-white/35">
          Z01 · 107 號房
        </span>
      </div>

      {/* Center composition */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p
          className="menu-enter font-mono-tabular text-[11px] tracking-[0.42em] text-[#8bc9b5]/80 uppercase"
          style={{ animationDelay: '0ms' }}
        >
          迴廊實驗室 · Corridor Lab
        </p>

        <h1
          className="menu-enter menu-title mt-5 font-editorial text-5xl sm:text-7xl font-semibold tracking-[0.14em] text-[#f2f3f4] drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]"
          style={{ animationDelay: '90ms' }}
        >
          第 <span className="text-[#c8a56a]">7201</span> 面
        </h1>

        <div
          className="menu-enter mt-6 flex items-center gap-3"
          style={{ animationDelay: '170ms' }}
          aria-hidden="true"
        >
          <span className="h-px w-14 sm:w-20 bg-gradient-to-r from-transparent to-white/30" />
          <span className="block h-1.5 w-1.5 rotate-45 bg-[#8bc9b5]/70" />
          <span className="h-px w-14 sm:w-20 bg-gradient-to-l from-transparent to-white/30" />
        </div>

        <p
          className="menu-enter mt-6 max-w-md text-xs sm:text-sm leading-relaxed text-[#a4aab2]"
          style={{ animationDelay: '230ms' }}
        >
          在一間封閉的住宿房醒來，穿過五感失真的房間，找出這面迴廊循環的盡頭。
        </p>

        <button
          type="button"
          autoFocus
          onClick={onStart}
          className="menu-enter menu-cta studio-cta-primary mt-10 rounded-md px-10 py-3.5 text-sm font-medium tracking-[0.18em] text-[#f2f3f4] cursor-pointer transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.99]"
          style={{ animationDelay: '310ms' }}
        >
          第一人稱遊玩
          <span className="ml-2 inline-block text-[#8bc9b5]" aria-hidden="true">→</span>
        </button>

        <div
          className="menu-enter mt-9 flex flex-wrap items-center justify-center gap-2"
          style={{ animationDelay: '390ms' }}
        >
          <span className="menu-chip">
            <span className="menu-kbd">拖曳</span>環視
          </span>
          <span className="menu-chip">
            <span className="menu-kbd">WASD</span>移動
          </span>
          <span className="menu-chip">
            <span className="menu-kbd">E</span>互動
          </span>
          <span className="menu-chip">
            <span className="menu-kbd">Shift</span>疾跑
          </span>
        </div>
      </div>

      {/* Bottom note */}
      <div className="relative z-10 px-6 pb-6 text-center">
        <p className="text-[11px] tracking-wide text-white/25">
          建議配戴耳機 · 第一人稱恐怖體驗
        </p>
      </div>
    </div>
  );
}
