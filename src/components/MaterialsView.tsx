import React, { useMemo, useRef, useState } from 'react';
import { Copy, Expand, Search, Upload } from 'lucide-react';
import { STYLE_LOCK_EN } from '../data/globals';
import { MATERIAL_CARDS } from '../data/materials';
import { readFileAsCompressedDataUrl } from '../lib/storage';
import type { WorkbenchState } from '../types';

interface MaterialsViewProps {
  state: WorkbenchState;
  onUpdateMaterialImage: (materialId: string, dataUrl: string) => void;
  onJumpToZone: (zoneId: string) => void;
  onOpenLightbox: (url: string, caption: string) => void;
  onNotify: (msg: string) => void;
}

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  state,
  onUpdateMaterialImage,
  onJumpToZone,
  onOpenLightbox,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [withStyleLock, setWithStyleLock] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    if (!query.trim()) return MATERIAL_CARDS;
    const q = query.trim().toLowerCase();
    return MATERIAL_CARDS.filter(
      (m) =>
        m.code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.overall.toLowerCase().includes(q) ||
        m.wear.toLowerCase().includes(q) ||
        m.usedInZones.some((z) => z.toLowerCase().includes(q))
    );
  }, [query]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`已複製 ${label}`);
    } catch {
      onNotify('剪貼簿寫入失敗，請手動選取複製');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingId) return;
    try {
      const dataUrl = await readFileAsCompressedDataUrl(file, 1024);
      onUpdateMaterialImage(uploadingId, dataUrl);
      onNotify(`已匯入 ${uploadingId} 材質參考圖`);
    } catch {
      onNotify('讀取材質圖檔失敗');
    } finally {
      setUploadingId(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 space-y-6">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5">
          <p className="text-xs text-[#9aa3b2]">跨區視覺黏著劑 · 1:1 無縫參考圖卡</p>
          <h1 className="text-2xl font-semibold text-[#e8ecf2]">
            材質與牆面圖案卡庫（M01–M12）
          </h1>
          <p className="text-sm text-[#9aa3b2]">
            出圖時將對應卡片英文提示詞接於區域提示詞之後，維持同一棟建築的混凝土、磁磚、鋼板、污漬與管線口徑一致。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#c5cdd9] cursor-pointer">
            <input
              type="checkbox"
              checked={withStyleLock}
              onChange={(e) => setWithStyleLock(e.target.checked)}
              className="accent-[#3a6b5f]"
            />
            <span>複製時附帶全局風格鎖</span>
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7f8999] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋材質名或適用區域..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#171a20] border border-white/10 rounded-md text-[#e8ecf2] placeholder:text-[#667082] focus:outline-none focus:border-[#4d9482] w-56"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((mat) => {
          const uploadedImg = state.materialImages[mat.id];
          return (
            <article
              key={mat.id}
              className="bg-[#171a20] border border-white/10 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-[#66b59f]">{mat.code} · 1:1 無縫參考</div>
                    <h2 className="text-lg font-semibold text-[#e8ecf2] mt-0.5">{mat.name}</h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadingId(mat.id);
                        fileRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadedImg ? '替換貼圖' : '匯入樣圖'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          withStyleLock ? `${STYLE_LOCK_EN}\n\n${mat.promptEn}` : mat.promptEn,
                          `${mat.code} ${mat.name} 英文提示詞`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>複製 EN</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  <div className="sm:col-span-4">
                    {uploadedImg ? (
                      <div className="relative aspect-square rounded overflow-hidden border border-white/10 bg-[#111317] group">
                        <img
                          src={uploadedImg}
                          alt={`${mat.code} ${mat.name}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(uploadedImg, `${mat.code} ${mat.name}`)}
                          className="absolute right-1.5 top-1.5 p-1.5 bg-black/75 text-white rounded border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          aria-label="放大檢視材質圖"
                        >
                          <Expand className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => {
                          setUploadingId(mat.id);
                          fileRef.current?.click();
                        }}
                        className="aspect-square rounded border border-dashed border-white/15 bg-[#121419] hover:border-[#4d9482] transition-colors flex flex-col items-center justify-center p-3 text-center cursor-pointer"
                      >
                        <svg viewBox="0 0 48 48" className="w-9 h-9 text-[#525c6e] mb-2" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <rect x="6" y="6" width="36" height="36" rx="2" />
                          <line x1="6" y1="24" x2="42" y2="24" strokeDasharray="3 3" />
                          <line x1="24" y1="6" x2="24" y2="42" strokeDasharray="3 3" />
                        </svg>
                        <span className="text-[11px] font-mono text-[#7f8999]">{mat.code} 1:1 樣圖位</span>
                      </div>
                    )}
                  </div>

                  <dl className="sm:col-span-8 space-y-2 text-xs">
                    <div>
                      <dt className="text-[#8d96a6]">整體結構</dt>
                      <dd className="text-[#d7dde8] mt-0.5 leading-relaxed">{mat.overall}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8d96a6]">磨損規律</dt>
                      <dd className="text-[#c5cdd9] mt-0.5 leading-relaxed">{mat.wear}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8d96a6]">近看特寫</dt>
                      <dd className="text-[#9aa3b2] mt-0.5 leading-relaxed">{mat.closeup}</dd>
                    </div>
                  </dl>
                </div>

                <pre className="p-3 rounded bg-[#111317] border border-white/10 text-[11px] font-mono text-[#c5cdd9] whitespace-pre-wrap leading-relaxed">
                  {mat.promptEn}
                </pre>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[#8d96a6] mr-1">引用區域：</span>
                {mat.usedInZones.map((zid) => (
                  <button
                    key={zid}
                    type="button"
                    onClick={() => onJumpToZone(zid)}
                    className="font-mono text-[#66b59f] hover:underline px-1 cursor-pointer"
                  >
                    {zid}
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
