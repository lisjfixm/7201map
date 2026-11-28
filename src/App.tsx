import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AuditExportView } from './components/AuditExportView';
import { BlueprintView } from './components/BlueprintView';
import { MaterialsView } from './components/MaterialsView';
import { ScaleView } from './components/ScaleView';
import { ZoneStudioView } from './components/ZoneStudioView';
import { generateDeliveryMarkdown, triggerFileDownload } from './lib/exporter';
import { createInitialState, loadWorkbenchState, saveWorkbenchState } from './lib/storage';
import type { ScalePresetId, WorkbenchState, ZoneProgressRecord } from './types';

type TabId = 'blueprint' | 'studio' | 'materials' | 'scale' | 'audit';

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'blueprint', label: '總覽藍圖' },
  { id: 'studio', label: '分區製圖' },
  { id: 'materials', label: '材質圖卡' },
  { id: 'scale', label: '三級擴版' },
  { id: 'audit', label: '總複核交付' },
];

export default function App() {
  const [state, setState] = useState<WorkbenchState>(() => loadWorkbenchState());
  const [activeTab, setActiveTab] = useState<TabId>('blueprint');
  const [activeZoneId, setActiveZoneId] = useState<string>('Z01');
  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveWorkbenchState(state);
  }, [state]);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleSelectZoneAndOpenStudio = (zoneId: string) => {
    setActiveZoneId(zoneId);
    setActiveTab('studio');
  };

  const handleUpdateZone = (
    zoneId: string,
    updater: (prev: ZoneProgressRecord) => ZoneProgressRecord
  ) => {
    setState((prev) => ({
      ...prev,
      zones: {
        ...prev.zones,
        [zoneId]: updater(prev.zones[zoneId]),
      },
    }));
  };

  const handleChangeScale = (scale: ScalePresetId) => {
    setState((prev) => ({ ...prev, activeScale: scale }));
    notify(`已切換場地規模為 ${scale} 版`);
  };

  const handleLockMother = (candidateId: string) => {
    setState((prev) => ({ ...prev, lockedMotherId: candidateId }));
    notify('已更新全局風格母圖鎖定');
  };

  const handleUpdateMaterialImage = (materialId: string, dataUrl: string) => {
    setState((prev) => ({
      ...prev,
      materialImages: { ...prev.materialImages, [materialId]: dataUrl },
    }));
  };

  const handleToggleAnchor = (key: 'interfaceAligned' | 'lightingAligned' | 'wearAligned') => {
    setState((prev) => ({
      ...prev,
      anchorChecks: { ...prev.anchorChecks, [key]: !prev.anchorChecks[key] },
    }));
  };

  const handleQuickExport = () => {
    const md = generateDeliveryMarkdown(state);
    triggerFileDownload('第7201面_場景製圖交付清單.md', md, 'text/markdown;charset=utf-8');
    notify('已匯出 Markdown 交付清單');
  };

  const handleResetWorkspace = () => {
    const fresh = createInitialState();
    setState(fresh);
    notify('已重置為初始基準狀態');
  };

  return (
    <div className="min-h-screen bg-[#111317] text-[#e8ecf2] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#111317]/95 backdrop-blur border-b border-white/10">
        <div className="mx-auto max-w-[1440px] px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('blueprint')}
            className="text-base font-semibold tracking-tight text-[#e8ecf2] whitespace-nowrap shrink-0 cursor-pointer"
          >
            第7201面 場景製圖工作台
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="主要導覽">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-sm py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#4d9482] text-white font-medium'
                      : 'border-transparent text-[#9aa3b2] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleQuickExport}
            className="px-4 py-2 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            匯出交付清單
          </button>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'blueprint' && (
          <BlueprintView
            state={state}
            onSelectZone={handleSelectZoneAndOpenStudio}
            onLockMother={handleLockMother}
            onChangeScale={handleChangeScale}
            onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            onNotify={notify}
          />
        )}

        {activeTab === 'studio' && (
          <ZoneStudioView
            state={state}
            activeZoneId={activeZoneId}
            onSelectZone={(zid) => setActiveZoneId(zid)}
            onUpdateZone={handleUpdateZone}
            onChangeScale={handleChangeScale}
            onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            onNotify={notify}
          />
        )}

        {activeTab === 'materials' && (
          <MaterialsView
            state={state}
            onUpdateMaterialImage={handleUpdateMaterialImage}
            onJumpToZone={handleSelectZoneAndOpenStudio}
            onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            onNotify={notify}
          />
        )}

        {activeTab === 'scale' && (
          <ScaleView
            state={state}
            onChangeScale={handleChangeScale}
            onJumpToZone={handleSelectZoneAndOpenStudio}
            onNotify={notify}
          />
        )}

        {activeTab === 'audit' && (
          <AuditExportView
            state={state}
            onToggleAnchor={handleToggleAnchor}
            onJumpToZone={handleSelectZoneAndOpenStudio}
            onResetWorkspace={handleResetWorkspace}
            onNotify={notify}
          />
        )}
      </main>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.caption}
        >
          <div
            className="max-w-5xl w-full bg-[#171a20] border border-white/15 rounded-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <span className="text-sm font-medium text-[#e8ecf2]">{lightbox.caption}</span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="p-1 text-[#9aa3b2] hover:text-white cursor-pointer"
                aria-label="關閉預覽"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0d0f13] flex items-center justify-center">
              <img
                src={lightbox.url}
                alt={lightbox.caption}
                referrerPolicy="no-referrer"
                className="max-h-[80vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quiet Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-md bg-[#1f252e] border border-[#4d9482]/60 text-xs text-[#e8ecf2] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
