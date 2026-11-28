import React, { useState } from 'react';
import { ArrowRight, Copy } from 'lucide-react';
import {
  CHECKLIST_SCALE,
  FLOOR_PALETTES,
  SCALE_PRESETS,
  SUB_AREA_CONNECTION_PROMPT_EN,
} from '../data/globals';
import { ZONES, ZONE_MAP } from '../data/zones';
import { computeScaledDimensions } from '../lib/promptBuilder';
import type { ScalePresetId, WorkbenchState } from '../types';

interface ScaleViewProps {
  state: WorkbenchState;
  onChangeScale: (scale: ScalePresetId) => void;
  onJumpToZone: (zoneId: string) => void;
  onNotify: (msg: string) => void;
}

const REPRESENTATIVE_IDS = ['Z01', 'Z02', 'Z07', 'Z11', 'Z15', 'Z18', 'Z19', 'Z20'];

export const ScaleView: React.FC<ScaleViewProps> = ({
  state,
  onChangeScale,
  onJumpToZone,
  onNotify,
}) => {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('Z07');
  const zone = ZONE_MAP[selectedZoneId] ?? ZONE_MAP.Z07;
  const dimsF0 = computeScaledDimensions(zone, 'F0');
  const dimsA = computeScaledDimensions(zone, 'A');
  const dimsB = computeScaledDimensions(zone, 'B');
  const dimsC = computeScaledDimensions(zone, 'C');
  const pal = FLOOR_PALETTES[zone.floor];

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`已複製 ${label}`);
    } catch {
      onNotify('剪貼簿寫入失敗，請手動複製');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 space-y-8">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-[#9aa3b2]">週目場地規模三級擴版方案 · A ×2 · B ×4 · C ×16</p>
          <h1 className="text-2xl font-semibold text-[#e8ecf2]">
            三級規模擴版與子區切分規劃（A / B / C）
          </h1>
          <p className="text-sm text-[#9aa3b2] leading-relaxed">
            以原 v2 面積為 F0，放大只變動面積、子區數量與道具總量，層高僅微增（+0.3／+0.6／+1.0 m），嚴格保留原樓層配色、材質卡、燈色與拓撲接口。
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#171a20] border border-white/10 rounded-md self-start md:self-auto">
          {(['F0', 'A', 'B', 'C'] as ScalePresetId[]).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => onChangeScale(sc)}
              className={`px-3 py-1.5 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                state.activeScale === sc
                  ? 'bg-[#3a6b5f] text-white font-semibold'
                  : 'text-[#9aa3b2] hover:text-white'
              }`}
            >
              套用 {SCALE_PRESETS[sc].shortLabel}
            </button>
          ))}
        </div>
      </section>

      {/* Scale Preset Cards (A / B / C) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(['A', 'B', 'C'] as ScalePresetId[]).map((scaleId) => {
          const preset = SCALE_PRESETS[scaleId];
          const isCurrent = state.activeScale === scaleId;
          return (
            <article
              key={scaleId}
              className={`bg-[#171a20] rounded-lg border p-5 flex flex-col justify-between gap-4 ${
                isCurrent ? 'border-[#4d9482]' : 'border-white/10'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#e8ecf2]">{preset.name}</h2>
                  <span className="font-mono text-xs text-[#66b59f]">{preset.loopRange}</span>
                </div>

                <dl className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-white/10">
                  <div>
                    <dt className="text-[#8d96a6]">面積倍率</dt>
                    <dd className="font-mono text-[#e8ecf2] mt-0.5 tabular-nums">{preset.areaMultiplier}</dd>
                  </div>
                  <div>
                    <dt className="text-[#8d96a6]">層高增量</dt>
                    <dd className="font-mono text-[#e8ecf2] mt-0.5 tabular-nums">+{preset.heightAdd.toFixed(1)} m</dd>
                  </div>
                  <div>
                    <dt className="text-[#8d96a6]">道具密度目標</dt>
                    <dd className="font-mono text-[#e8ecf2] mt-0.5 tabular-nums">{preset.propTarget}</dd>
                  </div>
                  <div>
                    <dt className="text-[#8d96a6]">分區方式</dt>
                    <dd className="text-[#c5cdd9] mt-0.5">{preset.splitRule}</dd>
                  </div>
                </dl>

                <pre className="p-3 rounded bg-[#111317] border border-white/10 text-[11px] font-mono text-[#c5cdd9] whitespace-pre-wrap leading-relaxed max-h-44 overflow-y-auto">
                  {preset.promptEn}
                </pre>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeScale(scaleId)}
                  className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#2c584d] text-white'
                      : 'border border-white/15 text-[#d7dde8] hover:bg-white/5'
                  }`}
                >
                  {isCurrent ? '目前工作台作用中' : `切換工作台至 ${scaleId} 版`}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(preset.promptEn, `${preset.name} 英文提示詞`)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-white/15 text-[#d7dde8] hover:bg-white/5 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>複製 EN</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Interactive Subdivision Visualizer (B1/B2 & C-Grid) */}
      <section className="bg-[#171a20] border border-white/10 rounded-lg p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#e8ecf2]">
              單區子區切分與網格預覽（B 版雙子區 ／ C 版網格細分）
            </h2>
            <p className="text-xs text-[#9aa3b2] mt-0.5">
              選擇任一區域檢視各倍率尺寸、B1/B2 切分軸線與 C 版網格編號（直欄 A–D × 橫列 1–3）。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedZoneId}
              onChange={(e) => setSelectedZoneId(e.target.value)}
              aria-label="選擇要檢視切分的區域"
              className="px-3 py-2 text-xs font-mono bg-[#111317] border border-white/15 rounded-md text-[#e8ecf2] focus:outline-none focus:border-[#4d9482]"
            >
              {ZONES.filter((z) => z.id !== 'Z00').map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} {z.name}（{z.floor}）
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onJumpToZone(zone.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#3a6b5f] hover:bg-[#447d6f] text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              <span>開啟 {zone.code} 製圖</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-tier Dimension Strip for Selected Zone */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '原 F0 基準', dims: dimsF0 },
            { label: 'A 版（×2 面積）', dims: dimsA },
            { label: 'B 版（×4 · 2 子區）', dims: dimsB },
            { label: 'C 版（×16 · 網格）', dims: dimsC },
          ].map((item) => (
            <div key={item.label} className="p-4 rounded bg-[#111317] border border-white/10">
              <div className="text-xs text-[#8d96a6]">{item.label}</div>
              <div className="font-mono text-base font-semibold text-[#e8ecf2] tabular-nums mt-1">
                {item.dims.width} × {item.dims.depth} × {item.dims.height} m
              </div>
              <div className="text-[11px] text-[#9aa3b2] mt-1">{item.dims.subAreaSummary}</div>
            </div>
          ))}
        </div>

        {/* Side-by-side B Split & C Grid SVG Diagrams */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* B版 Split */}
          <div className="lg:col-span-5 bg-[#111317] border border-white/10 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#e8ecf2]">B 版雙子區切分（3 週目）</span>
              <span className="font-mono text-[#66b59f]">
                {dimsB.width} × {dimsB.depth} m
              </span>
            </div>
            <svg viewBox="0 0 420 220" className="w-full h-auto" role="img" aria-label="B版雙子區切分示意">
              <rect x="10" y="10" width="400" height="200" fill="#151820" stroke={pal.hex} strokeOpacity="0.6" strokeWidth="1.5" rx="4" />
              {/* Divider wall with 1.8m opening */}
              <line x1="210" y1="10" x2="210" y2="82" stroke="#e8ecf2" strokeWidth="2" />
              <line x1="210" y1="138" x2="210" y2="210" stroke="#e8ecf2" strokeWidth="2" />
              {/* Spine guide line */}
              <line x1="34" y1="110" x2="386" y2="110" stroke="#c49a52" strokeWidth="1.5" strokeDasharray="5 4" />
              <text x="210" y="102" textAnchor="middle" fill="#c49a52" fontSize="10" fontFamily="JetBrains Mono, monospace">
                1.8m 原型開口
              </text>
              {/* B1 */}
              <text x="28" y="38" fill={pal.hex} fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {zone.subAreasB[0].code}
              </text>
              <text x="28" y="60" fill="#e8ecf2" fontSize="12" fontWeight="600" fontFamily="Noto Sans TC, sans-serif">
                {zone.subAreasB[0].label}
              </text>
              <text x="28" y="185" fill="#8d96a6" fontSize="10" fontFamily="Noto Sans TC, sans-serif">
                近端入口半區 · 100–140 件道具
              </text>
              {/* B2 */}
              <text x="228" y="38" fill={pal.hex} fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {zone.subAreasB[1].code}
              </text>
              <text x="228" y="60" fill="#e8ecf2" fontSize="12" fontWeight="600" fontFamily="Noto Sans TC, sans-serif">
                {zone.subAreasB[1].label}
              </text>
              <text x="228" y="185" fill="#8d96a6" fontSize="10" fontFamily="Noto Sans TC, sans-serif">
                遠端深處半區 · 100–140 件道具
              </text>
            </svg>
            <ul className="space-y-1.5 text-xs text-[#9aa3b2]">
              {zone.subAreasB.map((sb) => (
                <li key={sb.code}>
                  <span className="font-mono text-[#e8ecf2] mr-1.5">{sb.code}</span>
                  {sb.desc}
                </li>
              ))}
            </ul>
          </div>

          {/* C版 Grid */}
          <div className="lg:col-span-7 bg-[#111317] border border-white/10 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#e8ecf2]">
                C 版網格超細分（4–5 週目 · {zone.subAreasC.cols}×{zone.subAreasC.rows}）
              </span>
              <span className="font-mono text-[#66b59f]">
                {dimsC.width} × {dimsC.depth} m
              </span>
            </div>
            <div
              className="grid gap-2.5"
              style={{ gridTemplateColumns: `repeat(${zone.subAreasC.cols}, minmax(0, 1fr))` }}
            >
              {zone.subAreasC.cells.map((cell) => (
                <div
                  key={cell.code}
                  className="p-3 rounded bg-[#171a20] border border-white/10 space-y-1 min-h-[82px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-semibold" style={{ color: pal.hex }}>
                      {zone.code}/C-{cell.code}
                    </span>
                    {cell.anchor && (
                      <span className="font-mono text-[10px] text-[#c49a52]">{cell.anchor}</span>
                    )}
                  </div>
                  <div className="text-xs text-[#e8ecf2] font-medium">{cell.label}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#9aa3b2]">主脊與動線規則：{zone.subAreasC.spineDesc}</p>
          </div>
        </div>
      </section>

      {/* Representative Dimensions Table & Sub-area Connection Prompt */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#e8ecf2]">代表區域三級尺寸對照表（公尺）</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[#8d96a6]">
                  <th className="py-2 pr-3 font-medium">區域</th>
                  <th className="py-2 pr-3 font-medium">原 F0</th>
                  <th className="py-2 pr-3 font-medium">A 版（×2）</th>
                  <th className="py-2 pr-3 font-medium">B 版（×4 · 2 子區）</th>
                  <th className="py-2 font-medium">C 版（×16 · 4–8 子區）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                {REPRESENTATIVE_IDS.map((id) => {
                  const z = ZONE_MAP[id];
                  const f0 = computeScaledDimensions(z, 'F0');
                  const a = computeScaledDimensions(z, 'A');
                  const b = computeScaledDimensions(z, 'B');
                  const c = computeScaledDimensions(z, 'C');
                  return (
                    <tr
                      key={id}
                      onClick={() => setSelectedZoneId(id)}
                      className={`cursor-pointer hover:bg-white/[0.03] ${
                        selectedZoneId === id ? 'bg-[#3a6b5f]/15' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-sans text-[#e8ecf2] font-medium whitespace-nowrap">
                        <span className="font-mono text-[#66b59f] mr-1.5">{z.code}</span>
                        {z.name}
                      </td>
                      <td className="py-2.5 pr-3 text-[#9aa3b2]">
                        {f0.width}×{f0.depth}×{f0.height}
                      </td>
                      <td className="py-2.5 pr-3 text-[#c5cdd9]">
                        {a.width}×{a.depth}×{a.height}
                      </td>
                      <td className="py-2.5 pr-3 text-[#d7dde8]">
                        {b.width}×{b.depth}×{b.height}
                      </td>
                      <td className="py-2.5 text-[#e8ecf2]">
                        {c.width}×{c.depth}×{c.height}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#171a20] border border-white/10 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#e8ecf2]">B／C 子區連接點補充句（EN）</h2>
            <button
              type="button"
              onClick={() => handleCopy(SUB_AREA_CONNECTION_PROMPT_EN, '子區連接補充句')}
              className="inline-flex items-center gap-1 text-xs text-[#66b59f] hover:underline cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>複製</span>
            </button>
          </div>
          <pre className="p-3 rounded bg-[#111317] border border-white/10 text-[11px] font-mono text-[#c5cdd9] whitespace-pre-wrap leading-relaxed">
            {SUB_AREA_CONNECTION_PROMPT_EN}
          </pre>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <h3 className="text-xs font-semibold text-[#e8ecf2]">放大擴版自我檢查（併入 C 清單）</h3>
            <ul className="space-y-1.5 text-xs text-[#9aa3b2] list-disc pl-4">
              {CHECKLIST_SCALE.map((c) => (
                <li key={c.id} className="leading-relaxed">
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
