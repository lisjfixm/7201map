import type { ChecklistItemSpec, ConnectionSpec, FloorId, ScalePresetId, StyleCandidate } from '../types';
import z00BlueprintImg from '../assets/images/z00_level_blueprint_1795798491690.jpg';
import styleCandZ01Img from '../assets/images/style_candidate_z01_1795798494610.jpg';
import styleCandZ02Img from '../assets/images/style_candidate_z02_1795798496825.jpg';
import styleCandZ07Img from '../assets/images/style_candidate_z07_1795798500451.jpg';
import styleCandZ11Img from '../assets/images/style_candidate_z11_1795798500620.jpg';

export const STYLE_LOCK_EN = `Style lock: refined low-poly survival-horror environment, PS2/GameCube-era fidelity but with fuller geometry, not photoreal, not AAA, not toon; built from Box/Capsule/Cylinder primitives, each with bevels, panel seams, joints and mounting detail; 100-160 readable props per zone, furniture and objects overlapping, stacked, leaning and scattered rather than lined up; walls in at least four layers - structure, coating, wear decals, signage stickers; mostly matte materials, only small hard highlights on metal, glass and wet surfaces; globally desaturated, base grey-brown and concrete grey, accent light dim red and murky green, one permitted exception light per zone (desk lamp, CRT, cold blue LED, single cone); film grain, vignette, faint colour cast and slight fringing; first-person eye height 1.7 m, 16:9, 66-76 degree lens; consistent shadow direction, clear contact shadows; no photoreal PBR, no smooth skin, no toon shading, no voxel look, no legible text, no character close-ups, no gore splatter or organ detail.`;

export const STYLE_LOCK_ZH = `風格鎖：精緻手工低模恐怖場景（refined low-poly survival horror，PS2／GameCube 世代質感但幾何完整度更高），非寫實、非 3A、非卡通；建模以 Box／Capsule／Cylinder 基元組裝，每個基元皆有倒角、板縫、接縫與安裝細節；每區 100–160 件可辨識小物，家具與道具之間有遮蔽、疊放、倚靠與散落關係；牆面至少四層：結構體、塗層、磨損貼花、標識貼紙；材質以啞光為主，金屬、玻璃、濕潤表面僅給小面積硬高光；全局低飽和，基底灰褐與水泥灰，點光暗紅與墨綠，每區允許一個例外光源（檯燈、CRT、冷藍 LED、單束頂光）；底片顆粒、暗角、極淡色偏與輕微色邊；第一人稱眼高 1.7 公尺，16:9 橫幅，鏡頭 66–76 度；陰影方向一致、接觸陰影明確；禁止寫實 PBR、平滑皮膚、卡通渲染、體素方塊、可讀文字、人物特寫、血腥噴濺與器官細節。`;

export const NEGATIVE_PROMPT_EN = `No legible text, sign lettering, poster text, face close-up, full figure, realistic skin, photoreal PBR reflection, cartoon rendering, voxel blocks, oversaturated colours, neon colour light pollution, lens flare, depth-of-field blur, hand-drawn illustration feel, flat 2D composition, gore splatter, organ detail, clutter hiding the structure.`;

export const NEGATIVE_PROMPT_ZH = `禁止：可讀文字、招牌字、海報文字、人臉特寫、人物全身、寫實皮膚、寫實 PBR 反射、卡通渲染、體素方塊、過度鮮豔、霓虹彩色光污染、鏡頭光暈、景深虛化、手繪插畫感、平面 2D 構圖、血腥噴濺、器官細節、擁擠到看不清結構。`;

export const DIMENSION_STANDARDS = [
  { item: '房門', spec: '0.95 寬 × 2.1 高 m', note: '門框木襯或金屬包邊，門底縫 1.5–2 cm' },
  { item: '走廊寬', spec: '2.2–3.0 m', note: '宿舍 2.2 m、工業 2.6–3.0 m' },
  { item: '層高', spec: '2.7–6.0 m', note: '宿舍 2.7／辦公 2.9／工業 3.0–3.6／大廳 4.0–6.0' },
  { item: '單人床', spec: '1.9 × 0.9 m', note: '鐵架或木架單人床' },
  { item: '桌／椅', spec: '桌高 0.75／椅座 0.45 m', note: '辦公椅輪或椅腳' },
  { item: '檔案櫃', spec: '0.6 × 1.2 × 2.0 m', note: '十五層抽屜標準鋼櫃' },
  { item: '藥劑貨架', spec: '2.0 寬 × 0.6 深 × 2.0 高 m', note: '四層金屬貨架' },
  { item: '人物參考', spec: '高 1.8 m', note: '門框高過人頭，櫃頂高過手伸' },
];

export const FLOOR_PALETTES: Record<
  FloorId,
  {
    id: FloorId;
    name: string;
    primaryColors: string;
    pointLights: string;
    mood: string;
    hex: string;
    accentHex: string;
  }
> = {
  B0: {
    id: 'B0',
    name: 'B0 地面門廳與迎賓走廊',
    primaryColors: '石灰、玻璃濁白、深綠水磨石',
    pointLights: '冷白應急燈、唯一吊燈暖白',
    mood: '封閉、此路不通',
    hex: '#a8b0b8',
    accentHex: '#7d8894',
  },
  B1: {
    id: 'B1',
    name: 'B1 住宿層',
    primaryColors: '墨綠牆裙、米白磁磚、木黃',
    pointLights: '檯燈暖黃、門縫冷白',
    mood: '日常崩解、安靜',
    hex: '#5d8a74',
    accentHex: '#3a6b5f',
  },
  B2: {
    id: 'B2',
    name: 'B2 檔案室（耳關卡）',
    primaryColors: '琥珀、橄欖綠、水泥灰',
    pointLights: '冷白燈管、墨綠門縫光',
    mood: '監聽、壓抑、紙張味',
    hex: '#c49a52',
    accentHex: '#947338',
  },
  B3: {
    id: 'B3',
    name: 'B3 監控長廊（眼關卡）',
    primaryColors: '冷灰藍、深灰環氧',
    pointLights: '藍白光錐、CRT 藍白',
    mood: '被凝視、警惕',
    hex: '#6d9bc3',
    accentHex: '#4b7396',
  },
  B4: {
    id: 'B4',
    name: 'B4 試劑倉（鼻關卡）',
    primaryColors: '白磁磚、灰綠、琥珀瓶',
    pointLights: '冷白防爆燈、冷藏櫃綠光',
    mood: '化學氣味、霧',
    hex: '#7fa390',
    accentHex: '#527864',
  },
  B5: {
    id: 'B5',
    name: 'B5 核心艙（口關卡）',
    primaryColors: '暗紅褐、骨白、黑',
    pointLights: '暗紅地光、墨綠閘門光',
    mood: '吞噬、終局',
    hex: '#c94c42',
    accentHex: '#99322a',
  },
  Z21: {
    id: 'Z21',
    name: '五週目 鏡之迴廊',
    primaryColors: '黑大理石、暗金、灰白剪影',
    pointLights: '逐盞熄滅的頂燈',
    mood: '無限、自省',
    hex: '#b5a06b',
    accentHex: '#877549',
  },
};

export const LIGHTING_FOG_PARAMS = [
  { key: '環境光', value: '0x1a1a22（強度 0.35，偏冷黑）' },
  { key: '主光點光源', value: '0xff3b30（暗紅，強度 0.9，距離 18，跟隨玩家）' },
  { key: '輔光點光源', value: '0x3a6b5f（墨綠，強度 0.5，距離 12，固定出口或謎題區）' },
  { key: '霧濃度', value: '0.045–0.065（近 3 遠 26；二週目起增濃）' },
  { key: '陰影規範', value: '僅關鍵道具投射（256px），怪物不投影' },
];

export const CONNECTIONS: ConnectionSpec[] = [
  { id: 'c01', from: 'Z01 起始房', fromZoneId: 'Z01', to: 'Z02 宿舍走廊', toZoneId: 'Z02', interfaceName: '北牆橄欖綠鋼門', doorDetails: '木襯框磨損、黃銅把手、門底縫 2 cm', visibleBeyondLight: '走廊水磨石、黃引導線、盡頭冷白燈' },
  { id: 'c02', from: 'Z02 東端', fromZoneId: 'Z02', to: 'Z03 樓梯井', toZoneId: 'Z03', interfaceName: '敞開梯口', doorDetails: '無門、黃防滑條起點', visibleBeyondLight: '梯級向上、應急燈微紅' },
  { id: 'c03', from: 'Z03 上端', fromZoneId: 'Z03', to: 'Z04 門廳', toZoneId: 'Z04', interfaceName: '平台門', doorDetails: '門縫漏光', visibleBeyondLight: '門廳冷白應急燈、玻璃磚灰光' },
  { id: 'c04', from: 'Z04 門廳', fromZoneId: 'Z04', to: 'Z05 迎賓走廊', toZoneId: 'Z05', interfaceName: '東側廊口', doorDetails: '無門、燈箱排隊起點', visibleBeyondLight: '長廊深處唯一暖白吊燈' },
  { id: 'c05', from: 'Z05 盡頭', fromZoneId: 'Z05', to: '外部（不可通）', toZoneId: 'EXT', interfaceName: '焊死門', doorDetails: '焊疤、警示膠帶、門把拆除', visibleBeyondLight: '門後漆黑，不可通' },
  { id: 'c06', from: 'Z02 中段左牆', fromZoneId: 'Z02', to: 'Z06 維修井', toZoneId: 'Z06', interfaceName: '牆中缺口 0.7 m', doorDetails: '牆皮剝落、鋼筋外露、噴黑模板字', visibleBeyondLight: '維修井工作燈黃光、爬梯' },
  { id: 'c07', from: 'Z06 下端', fromZoneId: 'Z06', to: 'Z07 檔案室', toZoneId: 'Z07', interfaceName: '垂直爬梯＋窄維修門', doorDetails: '鋼格柵地、閥門、保溫管', visibleBeyondLight: '檔案室冷白燈管、墨綠門縫' },
  { id: 'c08', from: 'Z07 北側', fromZoneId: 'Z07', to: 'Z09 監聽室', toZoneId: 'Z09', interfaceName: '半開木門', doorDetails: '門面吸音棉、把手鏽', visibleBeyondLight: '儀表綠光、磁帶盤面' },
  { id: 'c09', from: 'Z07 東側', fromZoneId: 'Z07', to: 'Z10 貨梯', toZoneId: 'Z10', interfaceName: '六位密碼合金門', doorDetails: '轉盤＋鍵盤、燈三亮三暗、黃黑警示條', visibleBeyondLight: '貨梯籠、暖黃燈泡' },
  { id: 'c10', from: 'Z10 貨梯', fromZoneId: 'Z10', to: 'Z11 監控長廊', toZoneId: 'Z11', interfaceName: '鐵籠貨梯', doorDetails: '拉閘門、鋼絲網、面板 B2 亮紅', visibleBeyondLight: '長廊藍白光錐' },
  { id: 'c11', from: 'Z11 中段側門', fromZoneId: 'Z11', to: 'Z13 監控中心', toZoneId: 'Z13', interfaceName: '隔音門', doorDetails: '門面吸音棉、把手鏽', visibleBeyondLight: 'CRT 藍白冷光' },
  { id: 'c12', from: 'Z11 末端', fromZoneId: 'Z11', to: 'Z14 氣密艙', toZoneId: 'Z14', interfaceName: '雙層氣密門', doorDetails: '圓舷窗、壓力表、密封圈', visibleBeyondLight: '艙內白霧、冷白防爆燈' },
  { id: 'c13', from: 'Z14 內門', fromZoneId: 'Z14', to: 'Z15 試劑倉', toZoneId: 'Z15', interfaceName: '氣密門同款', doorDetails: '內側噴嘴環', visibleBeyondLight: '貨架、白霧貼地' },
  { id: 'c14', from: 'Z15 側門', fromZoneId: 'Z15', to: 'Z16／Z17', toZoneId: 'Z16', interfaceName: '不鏽鋼框推拉門', doorDetails: '磁磚牆嵌入、軌道磨亮', visibleBeyondLight: '配藥間綠白光／冷藏庫冷藍' },
  { id: 'c15', from: 'Z17 冷藏庫', fromZoneId: 'Z17', to: 'Z18 核心艙', toZoneId: 'Z18', interfaceName: '液壓升降台', doorDetails: '鋼板平台、鏈條、紅警戒框', visibleBeyondLight: '核心艙暗紅地光' },
  { id: 'c16', from: 'Z18 東側', fromZoneId: 'Z18', to: 'Z19 追逐長廊', toZoneId: 'Z19', interfaceName: '液壓閘門', doorDetails: '讀條燈帶、黃黑警示框', visibleBeyondLight: '長廊紅光、應急燈序列' },
  { id: 'c17', from: 'Z19 末端', fromZoneId: 'Z19', to: 'Z20 終局房', toZoneId: 'Z20', interfaceName: '拱形門洞', doorDetails: '無門、石拱邊', visibleBeyondLight: '房內單束白頂光' },
  { id: 'c18', from: 'Z20 終局房', fromZoneId: 'Z20', to: 'Z01 起始房', toZoneId: 'Z01', interfaceName: '無物理接口', doorDetails: '輪迴重置，黑幕切換', visibleBeyondLight: '—' },
  { id: 'c19', from: 'Z21 鏡之迴廊', fromZoneId: 'Z21', to: 'Z20 終局房·改', toZoneId: 'Z20', interfaceName: '雙開門', doorDetails: '一扇向上箭頭、一扇停止橫線', visibleBeyondLight: '終局房白裙與頂光' },
];

export const MAIN_ROUTE = [
  { zoneId: 'Z01', step: 'Z01 甦醒' },
  { zoneId: 'Z02', step: 'Z02 走廊找出口' },
  { zoneId: 'Z03', step: 'Z03 上行樓梯' },
  { zoneId: 'Z04', step: 'Z04 確認封死' },
  { zoneId: 'Z05', step: 'Z05 燈廊無路' },
  { zoneId: 'Z02', step: '折返 Z02 缺口' },
  { zoneId: 'Z06', step: 'Z06 維修井下降' },
  { zoneId: 'Z07', step: 'Z07 檔案室解謎' },
  { zoneId: 'Z09', step: 'Z09 監聽室取件' },
  { zoneId: 'Z10', step: 'Z10 貨梯下 B3' },
  { zoneId: 'Z11', step: 'Z11 監控長廊潛行' },
  { zoneId: 'Z13', step: 'Z13 監控中心' },
  { zoneId: 'Z14', step: 'Z14 氣密過渡艙' },
  { zoneId: 'Z15', step: 'Z15 試劑倉躲霧' },
  { zoneId: 'Z16', step: 'Z16 配藥間取配方' },
  { zoneId: 'Z17', step: 'Z17 冷藏庫升降台' },
  { zoneId: 'Z18', step: 'Z18 核心艙開閘' },
  { zoneId: 'Z19', step: 'Z19 終局追逐' },
  { zoneId: 'Z20', step: 'Z20 終局房重置' },
];

export const CHECKLIST_BASE: ChecklistItemSpec[] = [
  { id: 'c1', label: '接口對得上：門型、門寬 0.95×2.1 m、門後可見物與連接表一致；光向與下一區輪廓吻合。', category: 'base' },
  { id: 'c2', label: '四面牆都有明確材質與圖案（結構、塗層、磨損、標識四層），未以一句「混凝土牆」帶過。', category: 'base' },
  { id: 'c3', label: '道具分類齊全（家具／容器雜物／電器）、位置不矛盾；可辨識小物 100–160 件。', category: 'base' },
  { id: 'c4', label: '燈光來源位置、色溫、補光方向寫明；霧濃度 0.045–0.065。', category: 'base' },
  { id: 'c5', label: '無可讀文字、無人物、無血腥噴濺與器官細節。', category: 'base' },
  { id: 'c6', label: '配色符合該層配色表；全局風格鎖未被破壞。', category: 'base' },
  { id: 'c7', label: '透視一致：眼高 1.7 m、16:9、鏡頭 66–76 度；陰影方向與接觸陰影合理。', category: 'base' },
  { id: 'c8', label: '與前一區痕跡、色調、材質口徑一致。', category: 'base' },
];

export const CHECKLIST_SCALE: ChecklistItemSpec[] = [
  { id: 's1', label: '面積倍率符合 A×2／B×4／C×16，層高僅按 +0.3／+0.6／+1.0 m 增加。', category: 'scale' },
  { id: 's2', label: 'B 版每區恰為 2 子區（B1/B2）；C 版每區 4–8 子區且編號對得上網格（A1–D3）。', category: 'scale' },
  { id: 's3', label: '子區之間接口沿用原門型或開口，未冒出新出口方向。', category: 'scale' },
  { id: 's4', label: '道具密度未被攤薄：A 100–160、B 200–280、C 400–600 件。', category: 'scale' },
  { id: 's5', label: '配色、光色、霧、痕跡與原區一致；放大未引入新風格物件。', category: 'scale' },
  { id: 's6', label: '連接表中的門後可見物與光向，在放大後仍能對應到正確子區。', category: 'scale' },
];

export const THREE_ANCHORS = [
  {
    id: 'interfaceAligned' as const,
    title: '一、接口對得上',
    detail: '房門 0.95×2.1 m、走廊寬 2.2–3.0 m、層高 2.7–6.0 m，相鄰兩區門型、材質、門後可見物皆符合第 2.2 節連接總表。',
  },
  {
    id: 'lightingAligned' as const,
    title: '二、光色一致',
    detail: '環境冷黑 0x1a1a22、主光暗紅 0xff3b30、輔光墨綠 0x3a6b5f；每區僅允許一個例外光源（檯燈、CRT、冷藍 LED、單束頂光）。',
  },
  {
    id: 'wearAligned' as const,
    title: '三、痕跡一致',
    detail: '牆腳鏽水痕、門邊牆皮剝落、地面拖痕、留白壓克力標牌四項特徵跨區貫穿，維持同一棟廢棄實驗室口徑。',
  },
];

export const SCALE_PRESETS: Record<
  ScalePresetId,
  {
    id: ScalePresetId;
    name: string;
    shortLabel: string;
    areaMultiplier: string;
    linearFactor: number;
    corridorWidthFactor: number;
    heightAdd: number;
    loopRange: string;
    splitRule: string;
    propTarget: string;
    promptEn: string;
  }
> = {
  F0: {
    id: 'F0',
    name: 'F0 原始基準版',
    shortLabel: 'F0 基準（1×）',
    areaMultiplier: '1× F0',
    linearFactor: 1,
    corridorWidthFactor: 1,
    heightAdd: 0,
    loopRange: '原始設計基準',
    splitRule: '單一區域，不分區',
    propTarget: '100–160 件',
    promptEn: '',
  },
  A: {
    id: 'A',
    name: 'A 版 · 標準擴版',
    shortLabel: 'A 版（2× 面積）',
    areaMultiplier: '2× F0',
    linearFactor: Math.SQRT2,
    corridorWidthFactor: 1.2,
    heightAdd: 0.3,
    loopRange: '1–2 週目',
    splitRule: '不分區，單一完整區',
    propTarget: '100–160 件',
    promptEn: `Scale preset A (standard expanded): the room or corridor occupies roughly twice the original footprint, its width and depth multiplied by about 1.41, headroom raised by 0.3 m; the space remains one self-contained zone with the same layout logic, doors and connections as the base scene; all original props, wear traces and lighting sources are kept, with the prop count around 100-160 and the same lived-in density spread over the larger floor; keep the original topology, no new exits, no new props category, no style change; eye height 1.7 m, 16:9, 66-76 degree lens; no legible text, no characters.`,
  },
  B: {
    id: 'B',
    name: 'B 版 · 二倍擴版（雙子區）',
    shortLabel: 'B 版（4× · B1/B2）',
    areaMultiplier: '4× F0（＝2× A）',
    linearFactor: 2,
    corridorWidthFactor: 1.4,
    heightAdd: 0.6,
    loopRange: '3 週目',
    splitRule: '每區拆 2 個子區：B1（近端）／B2（遠端）',
    propTarget: '200–280 件',
    promptEn: `Scale preset B (doubled split): the zone occupies four times the original footprint, width and depth multiplied by 2, headroom raised by 0.6 m; it is divided along the main circulation axis into two connected sub-areas labelled B1 (near half) and B2 (far half), joined by one opening or door of the original type and material; each half carries its own cluster of the base props and its own wear traces, together 200-280 readable objects; the connecting spine keeps the original floor line, guide markings and light direction; walls reuse the same material cards, no new architecture, no new exits, no readable text, no characters; prop density does not thin out across the larger space.`,
  },
  C: {
    id: 'C',
    name: 'C 版 · 超級分區（網格細分）',
    shortLabel: 'C 版（16× · A1–D3）',
    areaMultiplier: '16× F0（＝4× B）',
    linearFactor: 4,
    corridorWidthFactor: 1.8,
    heightAdd: 1.0,
    loopRange: '4–5 週目',
    splitRule: '每區拆 4–8 個子房，網格編號 A1…D3，中央主脊串連',
    propTarget: '400–600 件',
    promptEn: `Scale preset C (super-sized, grid subdivision): the zone occupies sixteen times the original footprint, width and depth multiplied by 4, headroom raised by 1.0 m; it is subdivided into a grid of small rooms, columns A-D left to right, rows 1-3 near to far, e.g. A1, B2, D3, linked by one central spine corridor or ring walkway; each sub-room reuses only the base scene's material cards and prop categories, 400-600 readable objects across the whole zone, every sub-room kept lived-in and detailed; original doors, connections and one-way flow are preserved, each sub-room connects only through the spine or an adjacent original door type; lighting keeps one exception source per original zone, fog and shadow rules unchanged; no new exits, no new style, no legible text, no characters.`,
  },
};

export const SUB_AREA_CONNECTION_PROMPT_EN = `Sub-area connection shot: frame the opening between two sub-areas so the near half and far half are both visible through it; floor material, baseboard line and light direction continue through the opening; the far side shows the next sub-room's depth and dimness matching the connection table; no new door type, no extra signage.`;

export const FUTURE_ZONES = [
  'B0 外部：地面層鐵門外的雜草與水泥台階（結局閃回）',
  'B2 封存卷宗小間：第六感卷宗存放處，Z07 隱藏小間',
  'B4 動物實驗籠區：鼻關卡氣味來源，補強世界觀',
  'B1 淋浴間與鍋爐間：可繞行支線，擴充住宿層結構',
  '五週目四雕像記憶空間：聽護、看守、留霧、留縫各一張',
  '各區二週目＋變體：霧增濃、燈再滅、剪影清晰、怪物恐怖形態',
];

export const INITIAL_Z00_IMAGE = z00BlueprintImg;

export const STYLE_CANDIDATES: StyleCandidate[] = [
  {
    id: 'cand-z02',
    label: '候選 A · Z02 宿舍走廊（推薦母圖）',
    zoneId: 'Z02',
    imageUrl: styleCandZ02Img,
    notes: '低模倒角、三段牆面（墨綠牆裙＋黃安全條＋混凝土）、0.7 m 鋼筋缺口、空白門牌與黑霧縱深表現最穩，完全無可讀文字。',
  },
  {
    id: 'cand-z07',
    label: '候選 B · Z07 檔案室主廳（推薦母圖）',
    zoneId: 'Z07',
    imageUrl: styleCandZ07Img,
    notes: '4×3 檔案櫃陣、六位密碼合金門三亮三暗指示燈、北門墨綠補光與濃霧層次精準，可與候選 A 共同鎖定低飽和調性。',
  },
  {
    id: 'cand-z01',
    label: '候選 C · Z01 起始房 107',
    zoneId: 'Z01',
    imageUrl: styleCandZ01Img,
    notes: '暖黃檯燈與冷白門縫光對比明確，但左牆出現可讀英文警示貼紙，建議修圖或重出後再納為定稿。',
  },
  {
    id: 'cand-z11',
    label: '候選 D · Z11 視覺監控長廊',
    zoneId: 'Z11',
    imageUrl: styleCandZ11Img,
    notes: '眼球支架、45 度藍白光錐與暗區凹室節奏強烈；線條略偏描邊感，作為 B3 光錐構圖參考極佳。',
  },
];
