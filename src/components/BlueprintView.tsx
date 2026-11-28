import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Expand,
  Lock,
  Search,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  CONNECTIONS,
  DIMENSION_STANDARDS,
  FLOOR_PALETTES,
  LIGHTING_FOG_PARAMS,
  MAIN_ROUTE,
  SCALE_PRESETS,
  STYLE_CANDIDATES,
  STYLE_LOCK_EN,
} from '../data/globals';
import { ZONES, ZONE_MAP } from '../data/zones';
import { computeScaledDimensions } from '../lib/promptBuilder';
import type { FloorId, ScalePresetId, WorkbenchState, ZoneStatus } from '../types';

interface BlueprintViewProps {
  state: WorkbenchState;
  onSelectZone: (zoneId: string) => void;
  onLockMother: (candidateId: string) => void;
  onChangeScale: (scale: ScalePresetId) => void;
  onOpenLightbox: (url: string, caption: string) => void;
  onNotify: (msg: string) => void;
}

const FLOOR_BANDS: { id: FloorId; label: string; y: number; h: number }[] = [
  { id: 'B0', label: 'B0 門廳走廊', y: 24, h: 86 },
  { id: 'B1', label: 'B1 住宿層', y: 116, h: 86 },
  { id: 'B2', label: 'B2 檔案室（耳）', y: 212, h: 86 },
  { id: 'B3', label: 'B3 監控長廊（眼）', y: 308, h: 86 },
  { id: 'B4', label: 'B4 試劑倉（鼻）', y: 404, h: 86 },
  { id: 'B5', label: 'B5 核心艙（口）', y: 500, h: 86 },
  { id: 'Z21', label: '五週目 鏡廊', y: 596, h: 82 },
];

const STATUS_TEXT: Record<ZoneStatus, string> = {
  pending: '待生成',
  in_progress: '製作中',
  passed: '已通過',
  needs_fix: '待修正',
};

export const BlueprintView: React.FC<BlueprintViewProps> = ({
  state,
  onSelectZone,
  onLockMother,
  onChangeScale,
  onOpenLightbox,
  onNotify,
}) => {
  const [hoveredZoneId, setHoveredZoneId] = useState<string>('Z01');
  const [connSearch, setConnSearch] = useState('');
  const [connFloorFilter, setConnFloorFilter] = useState<'ALL' | FloorId>('ALL');

  const inspectedZone = ZONE_MAP[hoveredZoneId] ?? ZONE_MAP.Z01;
  const inspectedDims = computeScaledDimensions(inspectedZone, state.activeScale);
  const inspectedRecord = state.zones[inspectedZone.id];

  const stats = useMemo(() => {
    const allZones = ZONES;
    const passed = allZones.filter((z) => state.zones[z.id]?.status === 'passed').length;
    const inProgress = allZones.filter((z) => state.zones[z.id]?.status === 'in_progress').length;
    const totalShots = allZones.reduce(
      (sum, z) => sum + Object.values(state.zones[z.id]?.shotImages ?? {}).filter(Boolean).length,
      0
    );
    return { total: allZones.length, passed, inProgress, totalShots };
  }, [state.zones]);

  const filteredConnections = useMemo(() => {
    return CONNECTIONS.filter((c) => {
      if (connFloorFilter !== 'ALL') {
        const fromZ = ZONE_MAP[c.fromZoneId];
        const toZ = ZONE_MAP[c.toZoneId];
        if (fromZ?.floor !== connFloorFilter && toZ?.floor !== connFloorFilter) return false;
      }
      if (!connSearch.trim()) return true;
      const q = connSearch.trim().toLowerCase();
      return (
        c.from.toLowerCase().includes(q) ||
        c.to.toLowerCase().includes(q) ||
        c.interfaceName.toLowerCase().includes(q) ||
        c.doorDetails.toLowerCase().includes(q) ||
        c.visibleBeyondLight.toLowerCase().includes(q)
      );
    });
  }, [connFloorFilter, connSearch]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`已複製${label}`);
    } catch {
      onNotify('瀏覽器未授權剪貼簿寫入，請手動選取複製');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 space-y-10">
      {/* Header Summary Strip */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-white/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs text-[#9aa3b2] tracking-wide">
            迴廊實驗室分區製圖規範 · 22 區全拓撲 · 12 張材質卡 · 三級規模擴版
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#e8ecf2] tracking-tight">
            六層地下實驗室藍圖與風格母圖鎖定
          </h1>
          <p className="text-sm text-[#9aa3b2] leading-relaxed">
            依序完成 Z00 平面圖確認、於四張候選圖中鎖定唯一風格母圖，再沿主動線 Z01 至 Z21 逐區生成主景、連接點與牆面特寫，每區通過 C 清單後始可推進。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <div className="text-xs text-[#9aa3b2]">已通過區域</div>
            <div className="font-mono text-xl font-semibold text-[#e8ecf2] tabular-nums">
              {stats.passed} / {stats.total}
            </div>
          </div>
          <div className="h-8 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-xs text-[#9aa3b2]">已納管鏡頭</div>
            <div className="font-mono text-xl font-semibold text-[#e8ecf2] tabular-nums">
              {stats.totalShots} / {stats.total * 3}
            </div>
          </div>
          <div className="h-8 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-xs text-[#9aa3b2] mb-1">作用中規模倍率</div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#171a20] border border-white/10 rounded-md">
              {(['F0', 'A', 'B', 'C'] as ScalePresetId[]).map((scaleId) => (
                <button
                  key={scaleId}
                  type="button"
                  onClick={() => onChangeScale(scaleId)}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    state.activeScale === scaleId
                      ? 'bg-[#3a6b5f] text-white font-medium'
                      : 'text-[#9aa3b2] hover:text-white'
                  }`}
                >
                  {scaleId}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Interactive SVG 6-Layer Topology + Zone Inspector */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 bg-[#171a20] border border-white/10 rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="text-base font-semibold text-[#e8ecf2]">
                01. 六層互動拓撲平面圖（Z01–Z21）
              </h2>
              <p className="text-xs text-[#9aa3b2] mt-0.5">
                點選任一區域預覽尺寸與接口，雙擊或點擊右側按鈕直接進入該區製圖工作台。紅色虛線代表垂直接口井道。
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#9aa3b2]">
              <span>目前規模：{SCALE_PRESETS[state.activeScale].name}</span>
              <span aria-hidden="true">·</span>
              <span>道具基準：{SCALE_PRESETS[state.activeScale].propTarget}</span>
            </div>
          </div>

          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox="0 0 880 694"
              className="w-full h-auto min-w-[680px] select-none"
              role="img"
              aria-label="第7201面六層地下實驗室拓撲平面圖"
            >
              <defs>
                <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="880" height="694" fill="#121419" rx="6" />
              <rect x="0" y="0" width="880" height="694" fill="url(#bpGrid)" rx="6" />

              {/* Floor horizontal bands */}
              {FLOOR_BANDS.map((band) => {
                const pal = FLOOR_PALETTES[band.id];
                return (
                  <g key={band.id}>
                    <rect
                      x="14"
                      y={band.y}
                      width="852"
                      height={band.h}
                      fill="rgba(255,255,255,0.015)"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="1"
                      rx="4"
                    />
                    <text
                      x="854"
                      y={band.y + 22}
                      textAnchor="end"
                      fill={pal.hex}
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="Manrope, Noto Sans TC, sans-serif"
                    >
                      {band.label}
                    </text>
                    <text
                      x="854"
                      y={band.y + 40}
                      textAnchor="end"
                      fill="#737d8c"
                      fontSize="10"
                      fontFamily="Public Sans, Noto Sans TC, sans-serif"
                    >
                      {pal.mood}
                    </text>
                  </g>
                );
              })}

              {/* Horizontal & vertical topology connectors */}
              <g stroke="rgba(232,236,242,0.35)" strokeWidth="1.5" fill="none">
                {/* B0: Z04 - Z05 */}
                <line x1="260" y1="67" x2="300" y2="67" />
                {/* B0 weld exit X */}
                <line x1="590" y1="67" x2="626" y2="67" stroke="#c94c42" />
                <path d="M 626 60 L 640 74 M 640 60 L 626 74" stroke="#c94c42" strokeWidth="2" />
                {/* B1: Z01 - Z02 - Z03 */}
                <line x1="164" y1="159" x2="204" y2="159" stroke="#5d8a74" strokeWidth="2" />
                <line x1="424" y1="159" x2="468" y2="159" />
                {/* B1 gap: Z02 -> Z06 */}
                <path d="M 314 192 L 314 202 L 690 202 L 690 192" stroke="#c94c42" strokeDasharray="4 4" />
                {/* B2: Z07 - Z08 - Z09 - Z10 */}
                <line x1="240" y1="255" x2="266" y2="255" />
                <line x1="386" y1="255" x2="412" y2="255" />
                <line x1="560" y1="255" x2="588" y2="255" />
                {/* B3: Z11 - Z12 - Z13 - Z14 */}
                <line x1="260" y1="351" x2="286" y2="351" />
                <line x1="404" y1="351" x2="430" y2="351" />
                <line x1="576" y1="351" x2="602" y2="351" />
                {/* B4: Z15 - Z16 - Z17 */}
                <line x1="296" y1="447" x2="326" y2="447" />
                <line x1="522" y1="447" x2="552" y2="447" />
                {/* B5: Z18 - Z19 - Z20 */}
                <line x1="260" y1="543" x2="294" y2="543" />
                <line x1="518" y1="543" x2="552" y2="543" />
              </g>

              {/* Red dashed vertical inter-floor shafts */}
              <g stroke="#d9483b" strokeWidth="1.8" strokeDasharray="5 4" fill="none">
                {/* Z03 <-> Z04 stairwell */}
                <path d="M 529 126 L 529 112 L 150 112 L 150 100" stroke="#9aa3b2" strokeDasharray="3 3" />
                {/* Z06 -> Z07 vertical ladder */}
                <path d="M 690 192 L 690 207 L 140 207 L 140 222" />
                {/* Z10 -> Z11 freight lift */}
                <path d="M 669 288 L 669 303 L 150 303 L 150 318" />
                {/* Z14 -> Z15 airlock */}
                <path d="M 676 384 L 676 399 L 168 399 L 168 414" />
                {/* Z17 -> Z18 hydraulic lift */}
                <path d="M 651 480 L 651 495 L 150 495 L 150 510" />
                {/* Z21 -> Z20 double door */}
                <path d="M 651 606 L 651 576" stroke="#b5a06b" strokeDasharray="4 3" />
              </g>

              {/* Interactive Zone Rectangles (Z01–Z21) */}
              {ZONES.filter((z) => z.id !== 'Z00').map((zone) => {
                const pal = FLOOR_PALETTES[zone.floor];
                const rec = state.zones[zone.id];
                const isSelected = hoveredZoneId === zone.id;
                const { x, y, w, h } = zone.topologyRect;
                const hasImg = Boolean(rec?.shotImages?.establishing);

                return (
                  <g
                    key={zone.id}
                    onClick={() => setHoveredZoneId(zone.id)}
                    onDoubleClick={() => onSelectZone(zone.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx="4"
                      fill={isSelected ? 'rgba(58,107,95,0.28)' : 'rgba(26,30,38,0.92)'}
                      stroke={isSelected ? '#66b59f' : pal.hex}
                      strokeWidth={isSelected ? '2' : '1'}
                      strokeOpacity={isSelected ? '1' : '0.55'}
                    />
                    <text
                      x={x + 10}
                      y={y + 20}
                      fill={pal.hex}
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {zone.code}
                    </text>
                    <text
                      x={x + w - 10}
                      y={y + 20}
                      textAnchor="end"
                      fill={rec?.status === 'passed' ? '#66b59f' : rec?.status === 'needs_fix' ? '#e06458' : '#7f8999'}
                      fontSize="10"
                      fontFamily="Public Sans, Noto Sans TC, sans-serif"
                    >
                      {STATUS_TEXT[rec?.status ?? 'pending']}
                    </text>
                    <text
                      x={x + 10}
                      y={y + 39}
                      fill="#e8ecf2"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Manrope, Noto Sans TC, sans-serif"
                    >
                      {zone.name}
                    </text>
                    <text
                      x={x + 10}
                      y={y + 55}
                      fill="#8d96a6"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {zone.dimensions.width}×{zone.dimensions.depth}m{hasImg ? ' · 有圖' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Side: Selected Zone Quick Inspector + Z00 Blueprint Image */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* Inspected Zone Panel */}
          <div className="bg-[#171a20] border border-white/10 rounded-lg p-5 flex-1 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="text-xs text-[#9aa3b2] font-mono tabular-nums">
                    {inspectedZone.code} · {FLOOR_PALETTES[inspectedZone.floor].name}
                  </div>
                  <h3 className="text-lg font-semibold text-[#e8ecf2] mt-0.5">
                    {inspectedZone.name}
                  </h3>
                  <p className="text-xs text-[#9aa3b2]">{inspectedZone.subtitle}</p>
                </div>
                <span className="text-xs text-[#9aa3b2] shrink-0">
                  {STATUS_TEXT[inspectedRecord?.status ?? 'pending']}
                </span>
              </div>

              {inspectedRecord?.shotImages?.establishing ? (
                <div className="relative aspect-video w-full overflow-hidden rounded border border-white/10 bg-[#111317] group">
                  <img
                    src={inspectedRecord.shotImages.establishing}
                    alt={`${inspectedZone.code} ${inspectedZone.name} 預覽圖`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLightbox(
                        inspectedRecord.shotImages.establishing!,
                        `${inspectedZone.code} ${inspectedZone.name}`
                      )
                    }
                    className="absolute right-2 top-2 p-1.5 bg-black/75 text-white rounded border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="放大檢視圖片"
                  >
                    <Expand className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="aspect-video w-full rounded border border-dashed border-white/15 bg-[#121419] flex flex-col items-center justify-center px-4 text-center">
                  <Layers className="w-6 h-6 text-[#586273] mb-2" />
                  <p className="text-xs text-[#9aa3b2]">尚未納管此區主景圖</p>
                  <p className="text-[11px] text-[#6d7687] mt-1">進入分區製圖頁組裝提示詞或匯入圖稿</p>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <dt className="text-[#7f8999]">當前尺寸（{state.activeScale}）</dt>
                  <dd className="font-mono text-[#e8ecf2] tabular-nums mt-0.5">
                    {inspectedDims.width} × {inspectedDims.depth} × {inspectedDims.height} m
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7f8999]">分區結構</dt>
                  <dd className="text-[#e8ecf2] mt-0.5">{inspectedDims.subAreaSummary}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#7f8999]">拓撲與接口</dt>
                  <dd className="text-[#c5cdd9] mt-0.5 leading-relaxed">{inspectedZone.connectionsSummary}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#7f8999]">燈光與霧氣</dt>
                  <dd className="text-[#c5cdd9] mt-0.5 leading-relaxed">
                    {inspectedZone.lighting}（霧：{inspectedZone.fogDensity}）
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onSelectZone(inspectedZone.id)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>進入 {inspectedZone.code} 製圖</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(`${STYLE_LOCK_EN}\n\n${inspectedZone.promptEn}`, `${inspectedZone.code} 英文提示詞`)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>複製提示詞</span>
              </button>
            </div>
          </div>

          {/* Z00 Blueprint Reference */}
          <div className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#e8ecf2]">Z00 建圖平面參考圖</h3>
                <p className="text-xs text-[#9aa3b2]">步驟 A.1 已產出 · 跨區拓撲錨點</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLightbox(state.z00ImageUrl, 'Z00 建圖平面圖（六層垂直剖面示意）')}
                className="text-xs text-[#66b59f] hover:underline cursor-pointer whitespace-nowrap"
              >
                放大檢視
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded border border-white/10 bg-[#111317]">
              <img
                src={state.z00ImageUrl}
                alt="Z00 建圖平面圖"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover cursor-pointer"
                onClick={() => onOpenLightbox(state.z00ImageUrl, 'Z00 建圖平面圖')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Step A.2: 4 Style Mother Reference Candidates */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-semibold text-[#e8ecf2]">
              02. 步驟 A.2 風格母圖候選選定（4 選 1）
            </h2>
            <p className="text-xs text-[#9aa3b2] mt-1">
              選定一張母圖作為全局低飽和色調、倒角幾何精度與四層牆面質感的唯一錨點，後續 Z01–Z21 生成時一律以母圖與 Z00 作為參考基準。
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(STYLE_LOCK_EN, '1.1 全局風格鎖（EN）')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>複製全局風格鎖（EN）</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {STYLE_CANDIDATES.map((cand) => {
            const isLocked = state.lockedMotherId === cand.id;
            return (
              <article
                key={cand.id}
                className={`bg-[#171a20] rounded-lg border transition-colors flex flex-col justify-between overflow-hidden ${
                  isLocked ? 'border-[#4d9482]' : 'border-white/10'
                }`}
              >
                <div>
                  <div className="relative aspect-video bg-[#111317] overflow-hidden border-b border-white/10 group">
                    <img
                      src={cand.imageUrl}
                      alt={cand.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenLightbox(cand.imageUrl, cand.label)}
                      className="absolute right-2 top-2 p-1.5 bg-black/75 text-white rounded border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label={`放大檢視 ${cand.label}`}
                    >
                      <Expand className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#e8ecf2]">{cand.label}</h3>
                    </div>
                    <p className="text-xs text-[#9aa3b2] leading-relaxed">{cand.notes}</p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLockMother(cand.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isLocked
                        ? 'bg-[#2c584d] text-white'
                        : 'border border-white/15 text-[#d7dde8] hover:bg-white/5'
                    }`}
                  >
                    {isLocked ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{isLocked ? '已鎖定為母圖' : '設為風格母圖'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectZone(cand.zoneId)}
                    className="px-3 py-2 text-xs text-[#9aa3b2] hover:text-white border border-white/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    前往 {cand.zoneId}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Main Circulation Route + Standards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#e8ecf2]">03. 主動線順序（Z01 → Z20 輪迴）</h2>
          <div className="flex flex-wrap items-center gap-y-2 gap-x-1.5 text-xs">
            {MAIN_ROUTE.map((item, idx) => (
              <React.Fragment key={`${item.zoneId}-${idx}`}>
                <button
                  type="button"
                  onClick={() => onSelectZone(item.zoneId)}
                  className="px-2 py-1 rounded bg-[#111317] border border-white/10 text-[#d7dde8] hover:border-[#4d9482] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {item.step}
                </button>
                {idx < MAIN_ROUTE.length - 1 && (
                  <span className="text-[#5e6778]" aria-hidden="true">
                    →
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs font-semibold text-[#9aa3b2] mb-2">光照與霧基準（1.4）</h3>
              <ul className="space-y-1.5 text-xs text-[#c5cdd9]">
                {LIGHTING_FOG_PARAMS.map((p) => (
                  <li key={p.key} className="flex justify-between gap-2 border-b border-white/5 pb-1">
                    <span className="text-[#8d96a6] shrink-0">{p.key}</span>
                    <span className="font-mono text-right text-[#d7dde8]">{p.value}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#9aa3b2] mb-2">六層配色與氛圍（1.3）</h3>
              <ul className="space-y-1.5 text-xs text-[#c5cdd9]">
                {Object.values(FLOOR_PALETTES).map((fp) => (
                  <li key={fp.id} className="flex items-baseline justify-between gap-2 border-b border-white/5 pb-1">
                    <span style={{ color: fp.hex }} className="font-mono font-semibold shrink-0">
                      {fp.id}
                    </span>
                    <span className="text-right truncate" title={`${fp.primaryColors} · ${fp.pointLights}`}>
                      {fp.primaryColors} · {fp.mood}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#e8ecf2]">04. 全局尺寸與比例基準（1.2）</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[#8d96a6]">
                  <th className="py-2 pr-3 font-medium">項目</th>
                  <th className="py-2 pr-3 font-medium">基準尺寸</th>
                  <th className="py-2 font-medium">細節備註</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {DIMENSION_STANDARDS.map((d) => (
                  <tr key={d.item} className="hover:bg-white/[0.02]">
                    <td className="py-2 pr-3 font-medium text-[#e8ecf2] whitespace-nowrap">{d.item}</td>
                    <td className="py-2 pr-3 font-mono tabular-nums text-[#66b59f] whitespace-nowrap">{d.spec}</td>
                    <td className="py-2 text-[#9aa3b2]">{d.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2.2 Complete Connection Table */}
      <section className="bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#e8ecf2]">
              05. 跨區接口與門後可見光向總表（2.2）
            </h2>
            <p className="text-xs text-[#9aa3b2] mt-0.5">
              生成每區「連接點」鏡頭時必須核對此表，確保門型、門縫光色與下一區輪廓吻合。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7f8999] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={connSearch}
                onChange={(e) => setConnSearch(e.target.value)}
                placeholder="搜尋區域、門型或光向..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#111317] border border-white/10 rounded-md text-[#e8ecf2] placeholder:text-[#667082] focus:outline-none focus:border-[#4d9482] w-52"
              />
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#111317] border border-white/10 rounded-md">
              {(['ALL', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'Z21'] as const).map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => setConnFloorFilter(fl)}
                  className={`px-2 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                    connFloorFilter === fl ? 'bg-[#3a6b5f] text-white' : 'text-[#8d96a6] hover:text-white'
                  }`}
                >
                  {fl === 'ALL' ? '全部' : fl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[#8d96a6]">
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">起點</th>
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">終點</th>
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">接口形式</th>
                <th className="py-2.5 pr-4 font-medium">門型與細節</th>
                <th className="py-2.5 font-medium">門後可見物與光向</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredConnections.map((conn) => (
                <tr key={conn.id} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => ZONE_MAP[conn.fromZoneId] && onSelectZone(conn.fromZoneId)}
                      className="font-mono text-[#66b59f] hover:underline cursor-pointer"
                    >
                      {conn.from}
                    </button>
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-[#e8ecf2]">
                    {ZONE_MAP[conn.toZoneId] ? (
                      <button
                        type="button"
                        onClick={() => onSelectZone(conn.toZoneId)}
                        className="font-mono text-[#d7dde8] hover:text-[#66b59f] hover:underline cursor-pointer"
                      >
                        {conn.to}
                      </button>
                    ) : (
                      <span className="text-[#9aa3b2]">{conn.to}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-[#e8ecf2] whitespace-nowrap">
                    {conn.interfaceName}
                  </td>
                  <td className="py-2.5 pr-4 text-[#b3bccb]">{conn.doorDetails}</td>
                  <td className="py-2.5 text-[#9aa3b2]">{conn.visibleBeyondLight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
