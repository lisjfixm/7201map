import React from 'react';
import { QUALITY_PROFILES, QUALITY_ORDER } from '../three/qualityConfig';
import type { GameSettings, TouchHandedness } from '../data/settings';
import { IconClose } from './Icons';
import { useDialogFocus } from './useDialogFocus';
import { formatSensitivity, formatVolumePercent, resetToDefaults } from './settingsFormat';

interface SettingsDrawerProps {
  open: boolean;
  settings: GameSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<GameSettings>) => void;
}

const SENSITIVITY_STEP = 0.05;

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  settings,
  onClose,
  onUpdate,
}) => {
  const { rootRef } = useDialogFocus<HTMLDivElement>({ open, onClose });

  if (!open) return null;

  const handOptions: { value: TouchHandedness; label: string }[] = [
    { value: 'left', label: '左手操作' },
    { value: 'right', label: '右手操作' },
  ];

  return (
    <div
      ref={rootRef}
      onClick={onClose}
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="遊戲設定"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] sm:max-h-[85vh] studio-panel border border-white/[0.11] rounded-lg flex flex-col overflow-hidden animate-panel-reveal"
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6]">
                遊戲設定
              </h2>
              <span className="text-[11px] font-mono-tabular text-[#8a939e]">
                畫質 · 音訊 · 操作偏好
              </span>
            </div>
            <p className="text-xs text-[#9aa1aa] mt-1 leading-relaxed">
              變更會即時套用並自動儲存；下次進入時還原目前偏好。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定"
            className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-5 py-4 space-y-5">
          {/* Quality tier */}
          <section className="space-y-2">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-[#c5cbd3] font-medium">渲染與細節畫質</span>
              <span className="text-[11px] text-[#c8a56a]">
                {QUALITY_PROFILES[settings.quality].label}
              </span>
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-md bg-black/35 border border-white/[0.07]"
              role="group"
              aria-label="細節與物理渲染畫質切換"
            >
              {QUALITY_ORDER.map((qId) => {
                const prof = QUALITY_PROFILES[qId];
                const active = settings.quality === qId;
                return (
                  <button
                    key={qId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdate({ quality: qId })}
                    title={`${prof.label}：${prof.description}`}
                    className={`py-1.5 rounded text-xs transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#6b532b] text-[#fcf4e6] font-medium'
                        : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {prof.shortLabel}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Toggles */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="settings-row">
              <span className="text-xs text-[#c5cbd3]">內白字幕</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.subtitles}
                onClick={() => onUpdate({ subtitles: !settings.subtitles })}
                className={`setting-toggle ${settings.subtitles ? 'setting-toggle-on' : ''}`}
              >
                <span className="setting-toggle-dot" />
                <span className="font-mono-tabular text-[11px]">
                  {settings.subtitles ? 'ON' : 'OFF'}
                </span>
              </button>
            </label>

            <label className="settings-row">
              <span className="text-xs text-[#c5cbd3]">頭部晃動</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.headBob}
                onClick={() => onUpdate({ headBob: !settings.headBob })}
                className={`setting-toggle ${settings.headBob ? 'setting-toggle-on' : ''}`}
              >
                <span className="setting-toggle-dot" />
                <span className="font-mono-tabular text-[11px]">
                  {settings.headBob ? 'ON' : 'OFF'}
                </span>
              </button>
            </label>

            <label className="settings-row">
              <span className="text-xs text-[#c5cbd3]">底片顆粒與暗角</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.filmFilter}
                onClick={() => onUpdate({ filmFilter: !settings.filmFilter })}
                className={`setting-toggle ${settings.filmFilter ? 'setting-toggle-on' : ''}`}
              >
                <span className="setting-toggle-dot" />
                <span className="font-mono-tabular text-[11px]">
                  {settings.filmFilter ? 'ON' : 'OFF'}
                </span>
              </button>
            </label>

            <div className="settings-row">
              <span className="text-xs text-[#c5cbd3]">觸控手持慣用手</span>
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-md bg-black/35 border border-white/[0.07]"
                role="group"
                aria-label="觸控按鈕左右手配置"
              >
                {handOptions.map((opt) => {
                  const active = settings.touchHandedness === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdate({ touchHandedness: opt.value })}
                      className={`py-1.5 rounded text-xs transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#2a5448] text-white font-medium'
                          : 'text-[#9aa1aa] hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Volume sliders */}
          <section className="space-y-3">
            <div className="setting-slider">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#c5cbd3] font-medium">背景音樂音量</span>
                <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                  {formatVolumePercent(settings.bgmVolume)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.bgmVolume}
                aria-label="背景音樂音量"
                onChange={(e) => onUpdate({ bgmVolume: Number(e.target.value) })}
              />
            </div>

            <div className="setting-slider">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#c5cbd3] font-medium">音效音量</span>
                <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                  {formatVolumePercent(settings.sfxVolume)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                aria-label="音效音量"
                onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
              />
            </div>
          </section>

          {/* Sensitivity sliders */}
          <section className="space-y-3">
            <div className="setting-slider">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#c5cbd3] font-medium">滑鼠視角靈敏度</span>
                <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                  {formatSensitivity(settings.mouseSensitivity)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2}
                step={SENSITIVITY_STEP}
                value={settings.mouseSensitivity}
                aria-label="滑鼠視角靈敏度"
                onChange={(e) => onUpdate({ mouseSensitivity: Number(e.target.value) })}
              />
            </div>

            <div className="setting-slider">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#c5cbd3] font-medium">觸控視角靈敏度</span>
                <span className="font-mono-tabular text-[11px] text-[#8bc9b5]">
                  {formatSensitivity(settings.touchSensitivity)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2}
                step={SENSITIVITY_STEP}
                value={settings.touchSensitivity}
                aria-label="觸控視角靈敏度"
                onChange={(e) => onUpdate({ touchSensitivity: Number(e.target.value) })}
              />
            </div>
          </section>
        </div>

        <div className="px-5 py-3 border-t border-white/[0.08] bg-black/25 flex items-center justify-between gap-3 text-[11px] text-[#8a939e]">
          <span>變更即時套用並自動儲存</span>
          <button
            type="button"
            onClick={() => onUpdate(resetToDefaults())}
            className="px-2.5 py-1 rounded-md border border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.07] text-[#d5dae0] transition-colors cursor-pointer whitespace-nowrap"
          >
            恢復預設
          </button>
        </div>
      </div>
    </div>
  );
};
