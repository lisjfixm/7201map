import { APP_VERSION } from '../data/version';
import { MENU_ENTRIES, type MenuEntry } from './menuPanels';

interface MainMenuProps {
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenSave: () => void;
}

/**
 * Boot title screen shown before the loading / wake sequence. Sits over the
 * already-initialised WebGL canvas; the start button is the first user gesture
 * that unlocks audio playback and triggers the preload.
 */
export function MainMenu({ onStart, onOpenSettings, onOpenSave }: MainMenuProps) {
  const entryHandlers: Record<MenuEntry['id'], () => void> = {
    settings: onOpenSettings,
    save: onOpenSave,
  };

  return (
    <div
      role="region"
      aria-label="主選單"
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#060709]"
    >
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
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7">
        <span className="font-mono-tabular text-[11px] tracking-[0.2em] text-white/55">
          {APP_VERSION}
        </span>
        <span className="font-mono-tabular text-[11px] tracking-[0.2em] text-white/55">
          Z01 · 107 號房
        </span>
      </div>

      {/* Center composition */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
        {/* Eyebrow subtitle */}
        <p
          className="menu-enter font-mono-tabular text-[11px] tracking-[0.42em] text-[#8bc9b5]/90 uppercase"
          style={{ animationDelay: '0ms' }}
        >
          迴廊實驗室 · Corridor Lab
        </p>

        {/* Main title */}
        <h1
          className="menu-enter menu-title mt-5 font-editorial text-5xl sm:text-7xl font-semibold tracking-[0.14em] text-[#f2f3f4] drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]"
          style={{ animationDelay: '90ms' }}
        >
          第 <span className="text-[#c8a56a]">7201</span> 面
        </h1>

        {/* Divider ornament */}
        <div
          className="menu-enter mt-6 flex items-center gap-3"
          style={{ animationDelay: '170ms' }}
          aria-hidden="true"
        >
          <span className="h-px w-14 sm:w-20 bg-gradient-to-r from-transparent to-white/30" />
          <span className="block h-1.5 w-1.5 rotate-45 bg-[#8bc9b5]/70" />
          <span className="h-px w-14 sm:w-20 bg-gradient-to-l from-transparent to-white/30" />
        </div>

        {/* Description */}
        <p
          className="menu-enter mt-6 max-w-md text-xs sm:text-sm leading-relaxed text-[#b4bac2]"
          style={{ animationDelay: '230ms' }}
        >
          在一間封閉的住宿房醒來，穿過五感失真的房間，找出這面迴廊循環的盡頭。
        </p>

        {/* Primary CTA */}
        <button
          type="button"
          autoFocus
          onClick={onStart}
          className="menu-enter menu-cta studio-cta-primary mt-9 inline-flex items-center justify-center gap-2 rounded-md px-10 py-3.5 text-sm font-medium tracking-[0.18em] text-[#f2f3f4] cursor-pointer transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.99]"
          style={{ animationDelay: '310ms' }}
        >
          第一人稱遊玩
          <span className="inline-block text-[#8bc9b5]" aria-hidden="true">→</span>
        </button>

        {/* Secondary entries: settings / save & progress */}
        <nav
          aria-label="主選單次要入口"
          className="menu-enter mt-6 flex flex-wrap items-stretch justify-center gap-2.5"
          style={{ animationDelay: '390ms' }}
        >
          {MENU_ENTRIES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={entryHandlers[entry.id]}
              aria-label={entry.ariaLabel}
              className="menu-secondary-btn"
            >
              <span className="menu-secondary-label">{entry.label}</span>
              <span className="menu-secondary-hint">{entry.hint}</span>
            </button>
          ))}
        </nav>

        {/* Control hint chips */}
        <div
          className="menu-enter mt-8 flex flex-wrap items-center justify-center gap-2"
          style={{ animationDelay: '470ms' }}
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
      </main>

      {/* Bottom note */}
      <footer className="relative z-10 px-6 pb-6 text-center">
        <p className="text-[11px] tracking-wide text-white/45">
          建議配戴耳機 · 第一人稱恐怖體驗
        </p>
      </footer>
    </div>
  );
}
