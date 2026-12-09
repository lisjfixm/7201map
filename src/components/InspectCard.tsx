import React from 'react';
import {
  INSPECTION_PROP_TOTAL,
  type PropInspectionSpec,
} from '../data/propInspections';
import type { GameLang } from '../data/puzzleEngine';
import { IconClose } from './Icons';
import { useDialogFocus } from './useDialogFocus';
import { pickLocalized } from './localizedText';
import { getInspectCardLabels } from './inspectLabels';

/** Shared card shape: both prop and creature specs satisfy this contract. */
export interface InspectCardSpec {
  title: string;
  excerpt: string;
  excerptEn: string;
}

interface InspectCardProps {
  open: boolean;
  spec: InspectCardSpec | PropInspectionSpec | null;
  /** Already-inspected count (n): persisted to the save slot for both props and creatures. */
  inspectedCount: number;
  /** Fixed inspection total (6 for props, 4 for creatures); exposed for the header badge. */
  total?: number;
  lang: GameLang;
  /** Optional short subtitle under the title; falls back to the prop default. */
  subtitle?: string;
  onClose: () => void;
}

/**
 * Modal inspection card shared by the six small props and the four zone
 * aberrations. It mirrors the existing drawer panel pattern (studio-panel
 * ink-green / gold palette, dialog focus management, Esc close) and does not
 * touch the puzzle / clue interaction chain. Closing restores focus to the 3D
 * canvas via the shared focus hook.
 */
export const InspectCard: React.FC<InspectCardProps> = ({
  open,
  spec,
  inspectedCount,
  total = INSPECTION_PROP_TOTAL,
  lang,
  subtitle,
  onClose,
}) => {
  const { rootRef } = useDialogFocus<HTMLDivElement>({ open, onClose });

  if (!open || !spec) return null;

  const labels = getInspectCardLabels(lang, inspectedCount, total);

  return (
    <div
      ref={rootRef}
      onClick={onClose}
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={spec.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg studio-panel border border-white/[0.11] rounded-lg flex flex-col overflow-hidden animate-panel-reveal"
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-editorial text-base font-semibold tracking-wider text-[#f4f5f6]">
                {spec.title}
              </h2>
              <span className="text-[11px] font-mono-tabular text-[#8bc9b5]">
                {labels.countCaption}
              </span>
            </div>
            <p className="text-xs text-[#9aa1aa] mt-1 leading-relaxed">
              {subtitle ?? labels.subtitleFallback}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.closeAria}
            className="p-1.5 rounded-md text-[#8a939e] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll px-5 py-4">
          <p className="text-sm leading-relaxed text-[#e6e9ec]">
            {pickLocalized(spec.excerpt, spec.excerptEn, lang)}
          </p>
        </div>
      </div>
    </div>
  );
};
