export type ZoneId =
  | 'Z00'
  | 'Z01'
  | 'Z02'
  | 'Z03'
  | 'Z04'
  | 'Z05'
  | 'Z06'
  | 'Z07'
  | 'Z08'
  | 'Z09'
  | 'Z10'
  | 'Z11'
  | 'Z12'
  | 'Z13'
  | 'Z14'
  | 'Z15'
  | 'Z16'
  | 'Z17'
  | 'Z18'
  | 'Z19'
  | 'Z20'
  | 'Z21';

export type FloorKey = 'PLAN' | 'B0' | 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'LOOP5';

export type MaterialId =
  | 'M01'
  | 'M02'
  | 'M03'
  | 'M04'
  | 'M05'
  | 'M06'
  | 'M07'
  | 'M08'
  | 'M09'
  | 'M10'
  | 'M11'
  | 'M12';

export interface CameraPresetSpec {
  id: 'main' | 'connection' | 'wall';
  label: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface ZoneConnection {
  targetId: ZoneId | null;
  label: string;
  doorType: string;
  behindSight: string;
}

export interface ZoneSpec {
  id: ZoneId;
  floor: FloorKey;
  floorLabel: string;
  name: string;
  role: string;
  dimensions: string;
  fogDensity: number;
  accentColor: string;
  exceptionLight: string;
  atmosphere: string;
  propCount: number;
  materials: MaterialId[];
  connections: ZoneConnection[];
  cameras: [CameraPresetSpec, CameraPresetSpec, CameraPresetSpec];
  wallsSummary: string[];
  addedDetails: string[];
  promptCn: string;
  promptEn: string;
}

export interface MaterialCardSpec {
  id: MaterialId;
  name: string;
  overall: string;
  wearRule: string;
  closeUp: string;
  promptCn: string;
  roughness: number;
  metalness: number;
  swatchColor: string;
}

export const STYLE_LOCK_CN =
  '風格鎖：精緻手工低模恐怖場景（refined low-poly survival horror，PS2／GameCube 世代質感但幾何完整度更高），非寫實、非 3A、非卡通；建模以 Box／Capsule／Cylinder 基元組裝，但每個基元都有倒角、板縫、接縫與安裝細節；每區 100–160 件可辨識小物，家具與道具之間有遮蔽、疊放、倚靠與散落關係，不是整齊排開；牆面至少四層：結構體、塗層、磨損貼花、標識貼紙；材質以啞光為主，金屬、玻璃、濕潤表面只給小面積硬高光；全局低飽和，基底灰褐與水泥灰，點光暗紅與墨綠，每區允許一個例外光源（檯燈、CRT、冷藍 LED、單束頂光）；畫面帶底片顆粒、暗角、極淡色偏與輕微色邊；第一人稱眼高 1.7 公尺，16:9 橫幅，鏡頭 66–76 度；陰影方向一致、接觸陰影明確；禁止寫實 PBR、禁止平滑皮膚、禁止 toon 渲染、禁止純體素方塊、禁止可讀文字、禁止人物特寫、禁止血腥噴濺與器官細節。';

export const STYLE_LOCK_EN =
  'Style lock: refined low-poly survival-horror environment, PS2/GameCube-era fidelity but with fuller geometry, not photoreal, not AAA, not toon; built from Box/Capsule/Cylinder primitives, each with bevels, panel seams, joints and mounting detail; 100-160 readable props per zone, furniture and objects overlapping, stacked, leaning and scattered rather than lined up; walls in at least four layers - structure, coating, wear decals, signage stickers; mostly matte materials, only small hard highlights on metal, glass and wet surfaces; globally desaturated, base grey-brown and concrete grey, accent light dim red and murky green, one permitted exception light per zone (desk lamp, CRT, cold blue LED, single cone); film grain, vignette, faint colour cast and slight fringing; first-person eye height 1.7 m, 16:9, 66-76 degree lens; consistent shadow direction, clear contact shadows; no photoreal PBR, no smooth skin, no toon shading, no voxel look, no legible text, no character close-ups, no gore splatter or organ detail.';

export const NEGATIVE_PROMPT_CN =
  '不要：可讀文字、招牌字、海報文字、人臉特寫、人物全身、寫實皮膚、寫實 PBR 反射、卡通渲染、體素方塊、過度鮮豔、霓虹彩色光污染、鏡頭光暈、景深虛化、手繪插畫感、平面 2D 構圖、血腥噴濺、器官細節、擁擠到看不清結構。';

export const CHECKLIST_C_ITEMS = [
  '接口對得上：門型、門寬 0.95×2.1 m、門後可見物與連接表一致；光向與下一區輪廓吻合。',
  '四面牆都有明確材質與圖案，沒有以一句「混凝土牆」帶過。',
  '道具分類齊全、位置前後不矛盾；可辨識小物落在 100–160 件範圍。',
  '燈光來源位置、色溫、補光方向寫明；霧濃度 0.045–0.065。',
  '無可讀文字、無人物、無血腥噴濺與器官細節。',
  '配色符合第 1.3 節該層配色表；風格鎖未被破壞。',
  '透視一致：第一人稱眼高 1.7 m、16:9、鏡頭 66–76 度；陰影方向與接觸陰影合理。',
  '本區與前一區的痕跡、色調、材質口徑一致。',
] as const;

export const FLOOR_META: Record<
  FloorKey,
  { label: string; mainColor: string; accent: string; mood: string }
> = {
  PLAN: { label: '全層藍圖', mainColor: '#9ca3af', accent: '#ff3b30', mood: '結構拓撲、六層剖面' },
  B0: { label: 'B0 門廳走廊', mainColor: '#9ea6a1', accent: '#d8cfc0', mood: '封閉、此路不通' },
  B1: { label: 'B1 住宿區', mainColor: '#4c6658', accent: '#f2b866', mood: '日常崩解、安靜' },
  B2: { label: 'B2 檔案室（耳）', mainColor: '#a68553', accent: '#3a6b5f', mood: '監聽、壓抑、紙張味' },
  B3: { label: 'B3 監控長廊（眼）', mainColor: '#6f879e', accent: '#9cc4e4', mood: '被凝視、警惕' },
  B4: { label: 'B4 試劑倉（鼻）', mainColor: '#7e9188', accent: '#62b89a', mood: '化學氣味、霧' },
  B5: { label: 'B5 核心艙（口）', mainColor: '#7d3a35', accent: '#ff3b30', mood: '吞噬、終局' },
  LOOP5: { label: '五週目・鏡廊', mainColor: '#8d836f', accent: '#c9b48a', mood: '無限、自省' },
};

export const MATERIAL_CARDS: MaterialCardSpec[] = [
  {
    id: 'M01',
    name: '粗糙混凝土牆',
    overall: '60×120 cm 模板接縫呈淺凹線，板面散佈拉桿孔圓疤，啞光灰水泥。',
    wearRule: '下緣滲水鏽黃豎痕與白色鈣華；中段鞋印與擦痕；上角一小片水漬暈開；局部牆皮起殼露粗骨材。',
    closeUp: '砂粒粗粝、接縫內積塵、孔疤邊緣泛白；側光斜打時凹凸明顯。',
    promptCn: '材質卡「粗糙混凝土牆」：1:1 無縫平鋪參考，啞光灰水泥面，60×120 公分模板接縫淺凹，板面拉桿孔圓疤；下緣滲水鏽黃豎痕與白色鈣華，局部牆皮起殼露粗骨材；一角褪色黑色模板編號（模糊不可讀）；砂粒粗粝、接縫積塵；側光斜打呈現凹凸；低飽和、無高光、無可讀文字。',
    roughness: 0.92,
    metalness: 0.04,
    swatchColor: '#6e7173',
  },
  {
    id: 'M02',
    name: '米白舊磁磚牆',
    overall: '15 cm 方磚整齊排布，勾縫灰黑粗細不均，啞光面。',
    wearRule: '局部空鼓崩角、泛黃水垢；腰線一道墨綠漆帶（漆面龜裂、邊緣起翹）；磚面舊抹布擦痕與鞋尖污印。',
    closeUp: '磚面細小磕碰、勾縫內霉點、磚邊磨圓。',
    promptCn: '材質卡「米白舊磁磚」：1:1 無縫平鋪參考，15 公分方磚，勾縫灰黑粗細不均，局部空鼓崩角、泛黃水垢；腰線墨綠漆帶龜裂、邊緣起翹；磚面擦痕與鞋尖污印；磚面細小磕碰、勾縫霉點、磚邊磨圓；啞光，掠射角呈現勾縫陰影；不可讀文字。',
    roughness: 0.72,
    metalness: 0.05,
    swatchColor: '#b9b4a4',
  },
  {
    id: 'M03',
    name: '鋼板與防爆門',
    overall: '厚鋼板、鉚釘行列、加大螺栓邊框，金屬暗啞。',
    wearRule: '漆面剝落露灰底，鏽斑成片；中段黃黑斜紋警示條磨穿、邊緣殘膠；門面模板編號模糊；把手與鉸鏈磨亮。',
    closeUp: '刮痕方向隨使用方向，凹處積塵，門縫內黑。',
    promptCn: '材質卡「鋼板防爆門」：正視 1:1 參考，厚鋼板、鉚釘行列、螺栓邊框；漆面剝落露灰底、鏽斑成片；中段黃黑斜紋警示條磨穿、邊緣殘膠；門面模板編號模糊；把手鉸鏈磨亮；刮痕隨使用方向、凹處積塵、門縫內黑；高光窄而硬；不可讀文字。',
    roughness: 0.54,
    metalness: 0.68,
    swatchColor: '#4c5257',
  },
  {
    id: 'M04',
    name: '濁白玻璃磚與觀察窗',
    overall: '方形玻璃磚陣列，磚內乳白混濁，磚縫灰漿。',
    wearRule: '表面蒸氣水膜、掌印、擦拭弧痕；背光極暗，磚心透一點冷灰光。',
    closeUp: '磚內氣泡與雜質、邊角崩裂細紋。',
    promptCn: '材質卡「濁白玻璃磚牆」：1:1 參考，方形玻璃磚陣列、磚內乳白混濁、磚縫灰漿；表面蒸氣水膜、掌印與擦拭弧痕；背光極暗，磚心一點冷灰光；磚內氣泡雜質、邊角細裂；整體啞亮、低對比；不可讀文字。',
    roughness: 0.32,
    metalness: 0.12,
    swatchColor: '#8d9699',
  },
  {
    id: 'M05',
    name: '泛黃檔案紙',
    overall: '打字機排版紙張，頁角捲曲，啞光微黃。',
    wearRule: '釘孔、膠帶殘膠、紅色圓章（字不可辨）；指印、咖啡環；堆疊時邊緣厚度可見。',
    closeUp: '紙纖維起毛、折痕發白、墨跡暈開。',
    promptCn: '材質卡「泛黃檔案紙」：俯視 1:1 參考，打字機排版、字跡模糊不可讀、頁角捲曲、釘孔與膠帶殘膠、紅色圓章字不可辨；指印與咖啡環；堆疊邊緣厚度可見；紙纖維起毛、折痕發白、墨跡暈開；啞光微黃。',
    roughness: 0.94,
    metalness: 0.0,
    swatchColor: '#c7bc9e',
  },
  {
    id: 'M06',
    name: '舊鏡面與拉絲不鏽鋼',
    overall: '鏡面水銀層沿邊老化發黑，不鏽鋼拉絲紋帶鏽點。',
    wearRule: '細刮痕、指紋霧斑、油痕；反射扭曲不明亮；高光窄而硬。',
    closeUp: '鏡面局部銀粉脫落成斑，鋼面磨痕同向。',
    promptCn: '材質卡「舊鏡面與拉絲不鏽鋼」：1:1 參考，鏡面水銀層沿邊老化發黑、細刮痕與指紋霧斑、反射扭曲；不鏽鋼拉絲紋帶鏽點與油痕；鏡面銀粉脫落成斑、鋼面磨痕同向；高光窄而硬、大面積偏暗；不可讀文字。',
    roughness: 0.22,
    metalness: 0.88,
    swatchColor: '#767d82',
  },
  {
    id: 'M07',
    name: '生物質塗層',
    overall: '肉色膜狀物覆蓋混凝土，表面血管狀細紋，局部隆起如脈動。',
    wearRule: '膜緣與牆面接縫撕裂狀；色偏暗紅褐，非鮮血；濕潤高光只在隆起處。',
    closeUp: '細紋分叉如根，膜下可見混凝土暗色。',
    promptCn: '材質卡「生物質牆面塗層」：1:1 參考，肉色膜狀物覆蓋混凝土，血管狀細紋分叉如根、局部隆起、濕潤高光只在隆起處；膜緣撕裂狀、膜下可見混凝土暗色；色偏暗紅褐，非鮮血；克制呈現、不做器官細節；不可讀文字。',
    roughness: 0.48,
    metalness: 0.08,
    swatchColor: '#693430',
  },
  {
    id: 'M08',
    name: '裸露燈具與電纜',
    overall: 'T8 燈管支架、鎮流器鐵盒、電纜束、膠布接頭、金屬軟管。',
    wearRule: '燈罩積灰、燈管一端發黑；輕微鏽蝕與油污；線纜垂墜弧線自然。',
    closeUp: '接頭膠布起皺、鐵盒刮漆、線皮細裂。',
    promptCn: '材質卡「裸露燈具與電纜」：1:1 參考，T8 燈管支架、鎮流器鐵盒、纏繞電纜束、膠布接頭、垂吊金屬軟管；燈罩積灰、燈管一端發黑；輕微鏽蝕油污、線纜垂弧自然；膠布起皺、鐵盒刮漆、線皮細裂；金屬暗啞、無可讀標籤。',
    roughness: 0.62,
    metalness: 0.45,
    swatchColor: '#484a4d',
  },
  {
    id: 'M09',
    name: '標識系統',
    overall: '樓層字母與向上箭頭（模板噴漆）、水平色帶、圖形禁止符號、留白小方牌。',
    wearRule: '噴漆漏漆邊緣模糊；色帶起翹；局部被牆皮剝落切斷。',
    closeUp: '噴霧顆粒邊緣、膠帶下舊漆色差。',
    promptCn: '材質卡「樓層與警示標識」：1:1 參考，模板噴塗樓層字母與向上箭頭、漏漆邊緣模糊、字不可讀；紅藍黃水平色帶；圖形化禁止符號（圓框斜線無文字）；留白小方牌；噴漆顆粒邊緣、膠帶下舊漆色差；漆面磨損、局部被牆皮切斷。',
    roughness: 0.84,
    metalness: 0.05,
    swatchColor: '#8d7a47',
  },
  {
    id: 'M10',
    name: '污漬貼花組',
    overall: '拖行暗色痕、鞋底印、膠帶殘膠、褪色粉筆人形、掌印與擦拭弧線。',
    wearRule: '全部低對比、偏褐灰；邊緣自然羽化，不做鮮血噴濺。',
    closeUp: '痕跡內有灰塵與磨損疊層。',
    promptCn: '材質卡「污漬貼花」：透明底貼花參考，拖行暗色痕、鞋底印、膠帶殘膠、褪色粉筆人形輪廓、掌印與擦拭弧線；全部低對比偏褐灰、邊緣羽化；痕內灰塵與磨損疊層；不做鮮血噴濺。',
    roughness: 0.9,
    metalness: 0.02,
    swatchColor: '#3f3b38',
  },
  {
    id: 'M11',
    name: '天花與管線',
    overall: '保溫棉包覆管、紅色閥門、吊架、格柵燈盤、電纜沿管纏繞。',
    wearRule: '棉布發黃、鐵絲網外露、管壁結露滴水；整體暗、單側光讓管線成剪影。',
    closeUp: '保溫棉纖維起團、閥門手輪磨亮、吊架螺栓生鏽。',
    promptCn: '材質卡「天花管線」：仰視 1:1 參考，保溫棉包覆管（棉布發黃、鐵絲網外露）、紅色閥門、吊架與格柵燈盤、管壁結露滴水；電纜沿管纏繞；保溫棉纖維起團、閥門手輪磨亮、吊架螺栓生鏽；整體暗、單側光成剪影。',
    roughness: 0.78,
    metalness: 0.35,
    swatchColor: '#5c584d',
  },
  {
    id: 'M12',
    name: '地面三式',
    overall: '水磨石（灰底骨材斑點、黃導盲線）、環氧地坪（薄反光、黃叉線）、鋼格柵（下黑、邊鏽）。',
    wearRule: '拖痕、鞋印磨亮區、積水淺窪、牆腳一圈擦黑。',
    closeUp: '水磨石骨材脫落小孔、環氧表面細龜裂、格柵焊點粗糙。',
    promptCn: '材質卡「地面三式」：1:1 參考三格並排——磨損水磨石（灰底骨材斑點、黃導盲線、拖痕）、深灰環氧地坪（薄反光、黃叉線、細龜裂）、鋼格柵（格柵下全黑、邊緣鏽、焊點粗糙）；皆啞光偏暗、有使用痕；牆腳一圈擦黑、局部淺水窪。',
    roughness: 0.65,
    metalness: 0.25,
    swatchColor: '#505559',
  },
];

export const ZONES: ZoneSpec[] = [
  {
    id: 'Z00',
    floor: 'PLAN',
    floorLabel: '全層藍圖',
    name: '建圖平面圖（六層垂直剖面）',
    role: '全棟六層拓撲總覽與接口方向基準圖，點擊各區色塊可直接進入 3D 場景。',
    dimensions: 'B0–B5 + 五週目鏡廊（共 21 區）',
    fogDensity: 0.0,
    accentColor: '#ff3b30',
    exceptionLight: '藍圖明度分級（B5 與 Z21 最深）',
    atmosphere: '正交俯視與 45° 等角剖面，紅色虛線標示三條垂直接口。',
    propCount: 112,
    materials: ['M09'],
    connections: [
      { targetId: 'Z01', label: '前往 Z01 起始房', doorType: '開場生成點', behindSight: 'B1 東翼 107 號房' },
      { targetId: 'Z07', label: '前往 Z07 檔案室', doorType: '耳關卡核心', behindSight: 'B2 檔案櫃陣' },
      { targetId: 'Z11', label: '前往 Z11 監控長廊', doorType: '眼關卡核心', behindSight: 'B3 眼球光錐長廊' },
      { targetId: 'Z15', label: '前往 Z15 試劑倉', doorType: '鼻關卡核心', behindSight: 'B4 遮味霧主倉' },
      { targetId: 'Z18', label: '前往 Z18 核心艙', doorType: '口關卡核心', behindSight: 'B5 巨口實驗艙' },
      { targetId: 'Z21', label: '前往 Z21 鏡之迴廊', doorType: '五週目入口', behindSight: '無限鏡面抉擇廊' },
    ],
    cameras: [
      { id: 'main', label: '主景・45° 等角全棟', description: '45 度等角俯視六層垂直剖面與三條紅色虛線井道', position: [19, 17, 21], target: [0, 0.5, 0], fov: 46 },
      { id: 'connection', label: '連接點・正交俯視藍圖', description: '正上方俯視六層拓撲佈局與門洞缺口', position: [0.01, 31, 0.01], target: [0, 0, 0], fov: 48 },
      { id: 'wall', label: '特寫・垂直接口剖面', description: '近距檢視維修井、貨梯與液壓升降台連線', position: [12, 3, 13], target: [1, -1.5, 0], fov: 50 },
    ],
    wallsSummary: [
      '深灰製圖底板與白色細線牆體輪廓',
      '耳＝琥珀、眼＝藍白、鼻＝灰綠、口＝暗紅、其餘＝石灰低飽和色塊',
      '以極簡幾何符號代替文字（床、櫃、眼、霧、口、鏡）',
      '三條紅色虛線貫通維修井、貨梯與液壓升降台',
    ],
    addedDetails: ['樓層標尺刻度線', '主動線方向箭頭', '可點擊 3D 房間跳轉熱區'],
    promptCn: '場景「迴廊實驗室垂直剖面示意圖」：精緻低模遊戲的關卡藍圖，非建築施工圖；正交俯視，六層由上往下堆疊——B0 門廳與迎賓走廊、B1 起始房與宿舍走廊及缺口維修井、B2 檔案室與監聽室及貨梯、B3 監控長廊與監控中心及氣密艙、B4 試劑倉與配藥間冷藏庫及升降台、B5 核心艙與追逐長廊及終局房；深灰底、白色細線畫牆體輪廓與走廊中線，房間填充低飽和色塊（耳關卡琥珀、眼關卡藍白、鼻關卡灰綠、口關卡暗紅、其餘石灰），以極簡圖形符號表示，不出現任何文字；門以牆線短缺口、樓梯以斜線階梯符號、維修井與貨梯升降台以紅色虛線連通上下層；線條乾淨、留白充足、16:9 橫幅、正上方無透視；不可讀文字、無人物。',
    promptEn: 'Level blueprint: orthographic top-down plan of a six-level underground laboratory stacked top to bottom - B0 lobby and welcome corridor, B1 starting room and dorm corridor with maintenance gap, B2 archive and listening room with freight lift, B3 surveillance corridor and monitor centre with airlock, B4 reagent store, prep room, cold store and lift platform, B5 core chamber, chase corridor and final room; dark grey background, thin white wall outlines and corridor centrelines, rooms filled with desaturated colour blocks; no legible text, no characters.',
  },
  {
    id: 'Z01',
    floor: 'B1',
    floorLabel: 'B1 住宿區',
    name: '起始房（107 號住宿房）',
    role: 'B1 東翼住宿區最末一間；玩家開場生成點與互動教學房。',
    dimensions: '3.8 × 4.5 × 2.7 m',
    fogDensity: 0.045,
    accentColor: '#f2b866',
    exceptionLight: '床頭鎢絲檯燈 2700K 暖黃 + 門縫 4000K 冷白一線光',
    atmosphere: '日常崩解、安靜；塵粒在檯燈光中浮動，水管聲來自走廊。',
    propCount: 118,
    materials: ['M01', 'M02', 'M08', 'M10', 'M11', 'M12'],
    connections: [
      { targetId: 'Z02', label: '北牆橄欖綠鋼門 → Z02 宿舍走廊', doorType: '橄欖綠漆鋼門（木襯框、黃銅把手、門底縫 2cm）', behindSight: '走廊水磨石、黃引導線與盡頭冷白燈' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景', description: '站南牆窗下向北看，床與刻線佔左三分之二、綠門佔右三分之一', position: [0.35, 1.7, 1.85], target: [-0.25, 1.25, -2.0], fov: 68 },
      { id: 'connection', label: '鏡頭 2・連接點', description: '貼東牆看向橄欖綠鋼門與 2 cm 門底縫冷白滲光', position: [1.35, 1.35, -0.35], target: [0.85, 0.9, -2.25], fov: 68 },
      { id: 'wall', label: '鏡頭 3・牆面特寫', description: '床頭三道鉛筆身高刻線、泛黃檯燈與半拉壞矮櫃', position: [-0.2, 1.45, 0.15], target: [-1.85, 1.15, -0.55], fov: 66 },
    ],
    wallsSummary: [
      '北牆：下 1.1m 米白 15cm 方磚（勾縫發黑＋水垢）、上混凝土、東段橄欖綠鋼門、留白方牌與剝落牆皮',
      '南牆：封死鋁框窗、半垂百葉、內層霧氣窗外純黑、窗下潮痕與乾涸水杯圈',
      '東牆：混凝土、掛鉤掛舊外套與褪色識別證、指甲刮痕、床頭側撕角便箋',
      '西牆：下磁磚上混凝土、床頭三道鉛筆身高刻線（最上道發糊）、窗角至門邊細裂痕',
    ],
    addedDetails: ['床下皮帶綁緊的舊皮革行李箱', '翻倒摺疊椅與散落便箋', '半杯白水痕玻璃杯與門邊灰團', '天花空 T8 燈座垂落線頭'],
    promptCn: '場景「B1・107 號住宿房（起始房）」：精緻手工低模恐怖場景，塊面明確、轉角倒角、污漬以貼花表現；狹小宿舍房東西 3.8、南北 4.5、層高 2.7 公尺，第一人稱站在窗下偏門一側、眼高 1.7 公尺；西牆貼一張鐵架單人床，灰白床墊、床單一角垂落、枕頭扁、床下露出舊皮革行李箱以皮帶綁著，床頭矮櫃抽屜拉壞一半，櫃上一盞鎢絲小檯燈黃罩泛黃、開關線垂著，床上方牆面一枚留白白色小方牌；北牆下半米白 15 公分方磁磚、勾縫發黑、左下角水垢，上半粗糙混凝土，牆東段一扇橄欖綠漆鋼門，木襯框磨損、黃銅把手偏舊、門底縫 2 公分滲冷白走廊光，門西側牆皮一小片剝落；南牆鋁框窗封死、百葉半垂、玻璃霧氣、窗外純黑，窗下牆面潮痕向上暈；東牆混凝土，掛鉤掛舊外套與褪色識別證，牆面幾道指甲刮痕，近床頭貼一張撕角留白紙；西牆床頭上方三道鉛筆身高刻線由矮到高、最上一道發糊，牆頂一條細裂痕由窗角斜至門邊；天花混凝土板，一根保溫棉管南北走向，一只空 T8 燈座線頭垂落，天花一小片水漬；地面磨損水磨石灰底骨材斑點，床邊一雙拖鞋、床腳磨亮，門口一小團灰，東側散落兩頁紙與玻璃水杯；光只有檯燈暖黃 2700K 鋪開床面與西牆、門縫冷白 4000K 一線在地面拉長條，角落壓暗、塵粒浮動；鏡頭平視略偏左、16:9、68 度，綠門佔右三分之一、床與刻線佔左三分之二；不可讀文字、無人物、無多餘雜物。',
    promptEn: 'B1 dorm room 107, the starting room: refined low-poly horror, 3.8 x 4.5 m, 2.7 m ceiling, first-person eye height 1.7 m; steel single bed with leather suitcase strapped underneath, yellowed tungsten desk lamp 2700K, olive-green painted steel door with 2 cm cold 4000K light slit, sealed window with blinds, pencil height marks; no legible text, no characters.',
  },
  {
    id: 'Z02',
    floor: 'B1',
    floorLabel: 'B1 住宿區',
    name: 'B1 住宿區走廊',
    role: 'B1 唯一橫向走廊，連接起始房、上行樓梯井與中段維修井缺口。',
    dimensions: '18.0 × 2.3 × 2.7 m',
    fogDensity: 0.052,
    accentColor: '#3a6b5f',
    exceptionLight: '盡頭冷白 4000K 主燈 + 第三盞間歇閃爍 T8 燈管',
    atmosphere: '一點透視門框成排，二週目起閃爍瞬間隱約出現白色少女剪影。',
    propCount: 136,
    materials: ['M01', 'M08', 'M09', 'M10', 'M11', 'M12'],
    connections: [
      { targetId: 'Z01', label: '西端綠門 → Z01 起始房', doorType: '橄欖綠漆鋼門', behindSight: '107 號房檯燈暖光' },
      { targetId: 'Z03', label: '東端梯口 → Z03 上行樓梯井', doorType: '敞開梯口（黃色防滑條起點）', behindSight: '混凝土梯級向上、應急燈微紅' },
      { targetId: 'Z06', label: '中段左牆缺口 → Z06 維修井', doorType: '0.7 m 破牆缺口（鋼筋外露）', behindSight: '維修井黃色工作燈與爬梯' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景', description: '西端眼高 1.7m 正對軸線向東看，12 扇門框節奏收束', position: [-8.2, 1.7, 0.0], target: [8.5, 1.55, 0.0], fov: 68 },
      { id: 'connection', label: '鏡頭 2・缺口連接點', description: '正視中段左牆 0.7 m 破口、外露鋼筋與地面抹灰碎屑', position: [0.2, 1.55, 0.75], target: [0.2, 1.2, -1.35], fov: 72 },
      { id: 'wall', label: '鏡頭 3・牆面特寫', description: '墨綠牆裙、磨損黃安全條與剝落牆皮交接層', position: [-3.2, 1.35, 0.3], target: [-4.5, 1.15, -1.15], fov: 66 },
    ],
    wallsSummary: [
      '北牆：下 1.1m 墨綠牆裙、黃安全條、上混凝土；六扇鋼門＋留白牌，第三扇半開內黑；中段 0.7m 破牆缺口露鋼筋',
      '南牆：同款三段牆面與六扇鋼門；牆皮剝落露底層、對應缺口處模糊粉筆記號',
      '東端牆：敞開梯口、黃色防滑條起點、噴漆大號向上箭頭',
      '西端牆：接 Z01 橄欖綠鋼門與牆角軟木佈告板',
    ],
    addedDetails: ['翻倒水桶與拖把車', '洗衣推車與摺疊椅', '軟木佈告板圖釘紙片與牆掛滅火器', '積灰吊扇與半開門前暗色擦痕'],
    promptCn: '場景「B1 住宿區走廊」：精緻手工低模恐怖場景，一點透視直視走廊深處；走廊長 18 公尺、寬 2.3 公尺、層高 2.7 公尺；兩側各六扇同款鋼門，門上留白白色壓克力小方牌，第三扇半開、門內全黑；牆面三段——離地 1.1 公尺以下墨綠漆牆裙、腰線一道磨損黃色安全條、其上粗糙混凝土；牆裙有鞋印擦痕、拖把水痕，門邊牆皮剝落露灰白底層；走廊中段左側牆一道 0.7 公尺寬缺口，牆皮整片剝落、鋼筋外露、內部漆黑，缺口邊緣噴模糊黑色模板字、地面堆抹灰碎屑；天花裸露管線與六盞 T8 燈管，只有第三盞在閃爍、其餘熄滅，一隻積灰吊扇、電纜沿管纏繞；地面磨損水磨石帶黃色引導線、牆腳擦黑，散落翻倒水桶、拖把與水桶車、摺疊椅、洗衣推車、軟木佈告板、牆掛滅火器、垃圾桶、舊拖鞋；光為盡頭唯一亮燈冷白 4000K 主光與閃爍燈管間歇閃光，兩側硬陰影，遠處沒入黑霧，地面薄長反光；鏡頭 1.7 公尺高正對走廊軸線、16:9、68 度；不可讀文字、無人物。',
    promptEn: 'B1 dormitory corridor: refined low-poly horror, 18 m long, 2.3 m wide, 2.7 m ceiling; six steel doors per side, third ajar onto darkness; dark green wainscot, yellow stripe, rough concrete; 0.7 m wall breach with rebar and rubble; flickering T8 tube and far cool 4000K light; no legible text, no characters.',
  },
  {
    id: 'Z03',
    floor: 'B1',
    floorLabel: 'B1 ↔ B0',
    name: '折返樓梯井',
    role: 'B1 東端通往 B0 地面門廳的混凝土現澆折返樓梯。',
    dimensions: '梯寬 1.6 m × 兩段 12 級 × 平台 2.4 m',
    fogDensity: 0.05,
    accentColor: '#ff3b30',
    exceptionLight: '頂端平台門縫冷白漏光 + 下半段紅色應急燈',
    atmosphere: '梯井向下沒入黑霧，腳步與牆腳鞋底擦痕暗示反覆上下。',
    propCount: 108,
    materials: ['M01', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z02', label: '下端梯口 → Z02 宿舍走廊', doorType: '敞開梯口（黃色防滑條）', behindSight: 'B1 宿舍走廊冷白燈光' },
      { targetId: 'Z04', label: '上端平台門 → Z04 B0 門廳', doorType: '平台防火門（門縫漏冷光）', behindSight: '門廳冷白應急燈與玻璃磚灰光' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景仰視', description: '站下端梯口仰視 15 度，兩段梯級節奏向上收束', position: [-0.9, 1.7, 3.3], target: [0.2, 3.1, -1.6], fov: 72 },
      { id: 'connection', label: '鏡頭 2・平台門連接點', description: '頂端平台門縫冷白光切入梯井塵埃', position: [-0.8, 4.1, -0.4], target: [0.95, 4.3, 2.1], fov: 70 },
      { id: 'wall', label: '鏡頭 3・牆面特寫', description: '踏步磨穿防滑條、鞋底擦痕與模板噴漆向上箭頭', position: [0.1, 2.75, 0.2], target: [0.0, 2.6, -2.1], fov: 68 },
    ],
    wallsSummary: [
      '梯段牆：粗糙混凝土模板縫、每級黃防滑條部分磨穿、牆腳黑色鞋擦痕向上漸淡',
      '平台牆：模板噴塗大號樓層記號與向上箭頭、半開配電箱斷路器、牆嵌紅色應急燈',
      '扶手側：生鏽不鏽鋼扶手、鬆脫接頭與下方牆上排水槽',
      '井道內壁：吊架螺栓、貫通導管與向下沒入黑霧的井底',
    ],
    addedDetails: ['平台角落遺棄紙箱與舊拖把', '平台水磨石油跡', '滅火器與空吊燈座', '扶手掛鉤與鬆脫螺栓'],
    promptCn: '場景「B1 通往 B0 的折返樓梯井」：精緻手工低模恐怖場景；混凝土折返樓梯，梯寬 1.6 公尺，兩段各 12 級，中間平台 2.4 公尺見方，淨高 3 公尺；牆面粗糙混凝土、模板接縫可見，每級踏步邊緣黃色防滑條、部分磨穿露黑，牆腳黑色鞋底擦痕由下往上漸淡；平台牆噴大號樓層字母與向上箭頭、模板噴漆漏漆邊緣模糊，牆嵌一只配電箱門半開、內部斷路器，紅色應急燈；一側不鏽鋼扶手鏽斑、接頭鬆脫，扶手下方牆上排水槽；井道內壁可見吊架螺栓與一根貫通導管，梯井向下沒入黑霧；頂端平台門縫漏下冷白光，下半段只有應急燈微紅；鏡頭站在下端梯口、仰視 15 度、16:9、廣角 72 度；不可讀文字、無人物。',
    promptEn: 'Stairwell B1 to B0: cast-concrete switchback, 1.6 m wide, two flights of 12 steps, 2.4 m landing; rough concrete, worn yellow nosings, stencilled up-arrow, open breaker box, red emergency light, cold light slit from top door; no legible text, no characters.',
  },
  {
    id: 'Z04',
    floor: 'B0',
    floorLabel: 'B0 門廳走廊',
    name: 'B0 地面門廳（出口已封）',
    role: '地面層入口大廳；敘事核心——第一次確認外部出口完全封死。',
    dimensions: '12.0 × 9.0 × 4.2 m',
    fogDensity: 0.048,
    accentColor: '#9ea6a1',
    exceptionLight: '兩盞防塵罩冷白應急頂燈（其餘兩盞熄滅）',
    atmosphere: '封閉、此路不通；濁白玻璃磚外純黑，一道暗色拖痕通向焊死鐵閘。',
    propCount: 132,
    materials: ['M01', 'M03', 'M04', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z03', label: '西側平台門 → Z03 折返樓梯井', doorType: '平台門', behindSight: '樓梯井應急紅光' },
      { targetId: 'Z05', label: '東側廊口 → Z05 迎賓走廊（燈廊）', doorType: '敞開廊口（燈箱排隊起點）', behindSight: '22m 燈廊盡頭唯一暖白吊燈' },
      { targetId: null, label: '北／東側焊死鐵閘（不可通）', doorType: '鐵鍊纏繞、掛鎖與焊疤', behindSight: '閘後漆黑，完全封死' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景', description: '站閘機前 4 m 平視偏右，鐵閘、櫃台與卡死電梯構成封閉構圖', position: [-2.4, 1.7, 2.2], target: [4.2, 1.4, -0.6], fov: 70 },
      { id: 'connection', label: '鏡頭 2・廊口連接點', description: '東側廊口穿過鏽蝕旋轉閘機望向 Z05 燈廊方向', position: [1.5, 1.7, 0.2], target: [6.0, 1.5, 0.2], fov: 68 },
      { id: 'wall', label: '鏡頭 3・鐵閘與石碑特寫', description: '焊死鐵閘的鐵鍊掛鎖、焊疤與北牆花崗岩碑枯花', position: [2.2, 1.5, -1.2], target: [4.8, 1.35, -3.5], fov: 68 },
    ],
    wallsSummary: [
      '北牆：混凝土、黑色花崗岩碑（淺凹刻痕、碑前枯花與落葉）、褪色公告欄',
      '西牆：整面濁白玻璃磚牆（磚內混濁、窗外純黑）＋西南卡死半開不鏽鋼電梯',
      '東牆：鏽蝕三桿旋轉閘機（卡舊證件）、焊死鐵閘（鐵鍊掛鎖焊疤）與通往 Z05 廊口',
      '南牆：人造石接待櫃台（霧白隔板、電話、空白登記簿、日曆）背牆褪色須知',
    ],
    addedDetails: ['地面通向鐵閘的長條暗色拖痕', '櫃台前油污與玻璃磚前潮濕反光', '吊裝風管、吊扇與缺片格柵天花', '遺落手套、垃圾桶與滅火器'],
    promptCn: '場景「B0 地面門廳（出口已封）」：精緻手工低模恐怖場景；大廳 12×9 公尺、層高 4.2 公尺；中央偏南接待櫃台，人造石台面、霧白壓克力隔板，台上電話、空白訪客登記簿、翻頁日曆與原子筆；西側整面濁白玻璃磚牆、外部純黑；東側三桿旋轉閘機鏽蝕、卡舊證件，閘機後封死鐵閘，鐵鍊纏繞、掛鎖、焊疤、殘留警示膠帶；北牆黑色花崗岩碑與碑前枯花落葉；西南不鏽鋼電梯門卡住半開、轎廂內黑；天花四盞防塵罩冷白應急燈兩盞熄滅；地面灰色水磨石黃色導盲線與拖行暗痕；鏡頭站閘機前 4 公尺、平視偏右、16:9、70 度；不可讀文字、無人物。',
    promptEn: 'B0 ground lobby, exits sealed: 12 x 9 m hall, 4.2 m ceiling; reception counter with frosted acrylic screen, full west milky glass-block wall, rusted turnstile and welded chain-locked gate, black granite stele with dead bouquet, jammed half-open elevator; two lit cool emergency lamps; no legible text, no characters.',
  },
  {
    id: 'Z05',
    floor: 'B0',
    floorLabel: 'B0 門廳走廊',
    name: 'B0 迎賓走廊（燈廊）',
    role: '門廳通往外部焊死門的 22 公尺窄長展示燈廊，二次確認無路可逃。',
    dimensions: '22.0 × 2.0 × 3.0 m',
    fogDensity: 0.06,
    accentColor: '#d8cfc0',
    exceptionLight: '六盞吊燈僅最末一盞暖白微亮（前五盞熄滅）',
    atmosphere: '打蠟深綠水磨石拉出長條暖光反射，六座燈箱內僅餘失焦剪影。',
    propCount: 124,
    materials: ['M02', 'M03', 'M04', 'M08', 'M10', 'M12'],
    connections: [
      { targetId: 'Z04', label: '西側廊口 → Z04 B0 地面門廳', doorType: '敞開廊口', behindSight: '門廳冷白應急燈與旋轉閘機' },
      { targetId: null, label: '東端焊死門（外部封死）', doorType: '門把已拆、焊疤與殘留警示膠帶', behindSight: '完全封閉，不可通行' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景一點透視', description: '西端眼高 1.7m 正對 22m 軸線，唯一暖白燈泡收束於焊死門', position: [-9.8, 1.7, 0.0], target: [10.2, 1.65, 0.0], fov: 66 },
      { id: 'connection', label: '鏡頭 2・焊死門連接點', description: '近看東端焊死門焊疤、拆除門把缺口與門前兩只空紙箱', position: [7.4, 1.55, 0.2], target: [11.0, 1.35, 0.0], fov: 68 },
      { id: 'wall', label: '鏡頭 3・展示櫃特寫', description: '凸出玻璃展示櫃內泛黃標本罐、磁磚空鼓邊與腰線電線槽', position: [-1.5, 1.45, 0.45], target: [-1.0, 1.35, -1.0], fov: 66 },
    ],
    wallsSummary: [
      '北牆：15cm 米白舊磁磚空鼓脫落＋混凝土段；三座熄滅展示燈箱（內藏失焦老照片剪影）',
      '南牆：同款磁磚＋兩座凸出玻璃展示櫃（內排泛黃液體標本罐）、褪色色帶與三座燈箱',
      '東端牆：焊死鐵門、粗獷焊疤、拆除門把孔洞、警示膠帶與門前兩只空紙箱',
      '腰線：水平電線槽貫穿全廊，接頭膠布纏繞',
    ],
    addedDetails: ['打蠟深綠水磨石長條燈光反射', '輪椅／推車弧形壓痕與牆腳潮痕', '長短不一吊燈線與結露水管', '圖形箭頭牌與遺落拖把'],
    promptCn: '場景「B0 迎賓走廊（燈廊）」：精緻手工低模恐怖場景；窄長走廊 22 公尺、寬 2.0 公尺、層高 3.0 公尺，一點透視；兩側間隔排布六座展示燈箱，前五座燈熄、箱內失焦老照片與人形剪影，兩座玻璃展示櫃凸出牆面、櫃內標本罐液體泛黃；牆面米白舊磁磚局部空鼓脫落夾混凝土段與水平線槽；天花六盞吊燈前五盞熄滅、只有最末一盞暖白亮；地面打蠟深綠水磨石反射長條光斑；東端焊死門門把拆除、門前兩只空紙箱；鏡頭 1.7 公尺正對軸線、16:9、66 度；不可讀文字、無人物。',
    promptEn: 'B0 welcome corridor, the lamp gallery: narrow 22 m hall, 2.0 m wide, 3.0 m ceiling; six dead display lightboxes alternating with two specimen vitrines; five dead pendant lamps and only the last warm bulb burning over dark green terrazzo toward a welded-shut door; no legible text, no characters.',
  },
  {
    id: 'Z06',
    floor: 'B1',
    floorLabel: 'B1 → B2',
    name: '維修井（牆中缺口後方）',
    role: 'B1 走廊缺口通往 B2 檔案室的狹窄秘密垂直通道與潛行教學段。',
    dimensions: '寬 1.1 × 長 6.0 × 高 2.4 m（爬梯井深 4.0 m）',
    fogDensity: 0.056,
    accentColor: '#e0a94c',
    exceptionLight: '頭頂掛鉤黃色工作燈 3000K（僅照亮 2m）+ 井下 B2 微暖光',
    atmosphere: '濕滑鋼格柵下全黑可見管線，身後缺口漸暗，水氣貼地。',
    propCount: 114,
    materials: ['M01', 'M08', 'M10', 'M11', 'M12'],
    connections: [
      { targetId: 'Z02', label: '缺口回望 → Z02 B1 宿舍走廊', doorType: '0.7 m 破牆缺口（外露鋼筋）', behindSight: '逐漸變暗的宿舍走廊' },
      { targetId: 'Z07', label: '爬梯下井 → Z07 B2 檔案室主廳', doorType: '4 m 垂直鏽爬梯＋窄維修門', behindSight: 'B2 檔案室冷白燈管與墨綠門縫' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景俯視爬梯', description: '站通道入口內側略低頭看向鏽蝕垂直爬梯與工作燈', position: [-2.4, 1.65, 0.0], target: [2.5, 0.9, 0.0], fov: 76 },
      { id: 'connection', label: '鏡頭 2・井道連接點', description: '從爬梯井口向下俯看 4 m 黑井與下方微弱暖光', position: [1.7, 1.5, 0.05], target: [2.6, -2.5, 0.0], fov: 74 },
      { id: 'wall', label: '鏡頭 3・管線閥門特寫', description: '發黃保溫棉外露鐵絲網、結露蒸氣管與紅色手輪閥門', position: [-0.2, 1.35, 0.25], target: [-0.3, 1.25, -0.55], fov: 68 },
    ],
    wallsSummary: [
      '左牆：混凝土交錯保溫棉蒸氣管（棉布發黃、外露鐵絲網、結露滴水）與紅色閥門',
      '右牆：混凝土纏繞電纜、膠布接頭、不可讀配管圖貼紙與電纜盤掛鉤',
      '端牆：嵌入式垂直鏽爬梯與向下延伸 4m 的混凝土井道導軌',
      '入口端：外露鋼筋、抹灰碎屑與逐漸沒入黑暗的缺口',
    ],
    addedDetails: ['鋼格柵下深黑管線層與淺積水', '散落螺栓、閥門扳手與遺棄工作手套', '蜘蛛網工作燈罩', '通道地面通向爬梯的舊拖痕'],
    promptCn: '場景「B1 走廊牆中缺口通往的維修井」：精緻手工低模恐怖場景；寬 1.1、長 6、淨高 2.4 公尺的狹窄維修通道；地面鋼格柵下全黑可見管線、積水淺窪；左牆混凝土與發黃保溫棉蒸氣管、鐵絲網外露、紅色閥門；右牆纏繞電纜與褪色配管圖貼紙；通道端牆垂直鏽爬梯直下 4 公尺井道；頭頂黃色工作燈 3000K 僅照亮方圓 2 公尺，井下透一點 B2 微光；地面散落螺栓與遺棄手套；鏡頭略低頭看向爬梯、16:9、78 度；不可讀文字、無人物。',
    promptEn: 'Maintenance shaft behind the wall gap: tight passage 1.1 m wide, 6 m long, 2.4 m high; steel grating floor over black pipes, lagged steam pipe with exposed mesh and red valve, coiled cables, embedded vertical ladder descending 4 m; single 3000K amber work lamp; no legible text, no characters.',
  },
  {
    id: 'Z07',
    floor: 'B2',
    floorLabel: 'B2 檔案室（耳）',
    name: 'B2 地下檔案室主廳',
    role: '耳關卡核心探索與解謎主場；4×3 檔案櫃縱陣與六位密碼合金門。',
    dimensions: '16.0 × 14.0 × 4.0 m',
    fogDensity: 0.055,
    accentColor: '#a68553',
    exceptionLight: '兩排冷白 4200K T8 燈管（局部熄滅閃爍）+ 合金門縫墨綠輔光',
    atmosphere: '濃霧讓深處櫃陣沒入黑暗，11:47 停擺掛鐘與翻紙壓抑感。',
    propCount: 152,
    materials: ['M01', 'M03', 'M05', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z06', label: '南牆窄維修門 → Z06 維修井', doorType: '窄鋼製維修門', behindSight: '爬梯井與保溫管線' },
      { targetId: 'Z08', label: '西半櫃間狹道 → Z08 躲藏櫃區', doorType: '1.2 m 檔案櫃陣走道', behindSight: '拉出抽屜與鋼製躲藏櫃' },
      { targetId: 'Z09', label: '北側半開木門 → Z09 監聽室', doorType: '貼吸音棉半開木門（鏽把手）', behindSight: '磁帶機盤面與儀表綠光' },
      { targetId: 'Z10', label: '東側六位密碼合金門 → Z10 貨梯', doorType: '厚重合金門（轉盤＋六燈三亮三暗）', behindSight: '鐵籠貨梯與暖黃防爆燈泡' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景櫃陣', description: '站南端走道口平視略仰，12 座 2m 高檔案櫃與東牆合金門構成縱深', position: [-0.8, 1.7, 5.8], target: [0.5, 1.6, -3.0], fov: 70 },
      { id: 'connection', label: '鏡頭 2・密碼機與合金門', description: '斜面密碼輸入機與東牆六位密碼合金門（三亮三暗指示燈）同框', position: [3.0, 1.55, 2.2], target: [7.8, 1.4, 0.2], fov: 68 },
      { id: 'wall', label: '鏡頭 3・三色膠帶與掛鐘', description: '西牆紅藍黃寬膠帶分區、停在 11:47 的老式圓掛鐘與櫃背鏽斑', position: [-3.5, 1.75, 1.5], target: [-7.9, 1.9, -0.5], fov: 68 },
    ],
    wallsSummary: [
      '北牆：混凝土、半開吸音棉木門透出監聽室儀表綠光、兩側耳機掛架',
      '東牆：厚重六位密碼合金門（圓轉盤、三亮三暗指示燈、黃黑警示條）、配電箱與滅火器',
      '西牆：紅藍黃三道起翹寬膠帶劃分檔案區、停在 11:47 的老式圓形掛鐘',
      '南牆：接 Z06 窄維修門、圖形化「保持安靜」掛牌與牆腳鏽水痕',
    ],
    addedDetails: ['十二座十五層抽屜檔案櫃（把手磨亮、櫃頂積灰）', '南側走道口斜面密碼輸入機與撕角紙條', '獨輪推車、階梯凳、落地扇與打卡鐘', '水磨石地面磨損白色導引箭頭與散落紙箱'],
    promptCn: '場景「B2 地下檔案室主廳」：精緻手工低模恐怖場景；大空間 16×14 公尺、層高 4.0 公尺；十二座金屬檔案櫃排成 4×3 三列縱陣，每櫃 2.0 公尺高、十五層抽屜、把手磨亮；東牆六位密碼合金門，圓轉盤與六個指示燈三亮三暗、黃黑警示條；南側走道口密碼輸入機；北側半開木門透儀表綠光；西牆紅藍黃寬膠帶與停在 11:47 圓掛鐘；天花兩排冷白 4200K T8 燈管局部熄滅閃爍；合金門縫墨綠輔光、濃霧吞沒深處櫃陣；鏡頭站南端走道口、16:9、70 度；不可讀文字、無人物。',
    promptEn: 'B2 archive hall, the ear level: 16 x 14 m, 4.0 m ceiling; twelve 2.0 m steel cabinets in a 4 x 3 array; heavy six-digit alloy door on east wall with three lit and three dark indicators; keypad console; north half-open door leaking green light; red/blue/yellow wall tapes and clock stopped at 11:47; cool 4200K tubes and fog; no legible text, no characters.',
  },
  {
    id: 'Z08',
    floor: 'B2',
    floorLabel: 'B2 檔案室（耳）',
    name: 'B2 檔案櫃陣狹道與躲藏櫃',
    role: 'Z07 西半部 1.2m 窄道迷宮，耳關卡核心躲藏與密碼紙拾取區。',
    dimensions: '寬 1.2 × 長 8.0 × 高 2.5 m',
    fogDensity: 0.055,
    accentColor: '#3a6b5f',
    exceptionLight: '僅走道盡頭溢出一線冷白光與地面反光（主體壓暗）',
    atmosphere: '低矮壓迫、拉出抽屜灑落檔案紙，盡頭牆隱約見褪色粉筆人形輪廓。',
    propCount: 126,
    materials: ['M01', 'M03', 'M05', 'M08', 'M10', 'M12'],
    connections: [
      { targetId: 'Z07', label: '繞出狹道 → Z07 檔案室主廳', doorType: '櫃間開放走道', behindSight: '主廳冷白燈管與東側合金門方向' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・蹲低主景', description: '蹲低 1.1 m 沿 1.2 m 狹道看向盡頭溢光與滾落手電筒', position: [0.0, 1.1, 3.4], target: [0.0, 1.0, -4.0], fov: 74 },
      { id: 'connection', label: '鏡頭 2・躲藏櫃內視角', description: '從右側 2.2 m 鋼製躲藏櫃格柵向外窺視狹道微光與掛衣剪影', position: [0.75, 1.35, -0.4], target: [-0.9, 1.15, -0.8], fov: 72 },
      { id: 'wall', label: '鏡頭 3・抽屜與粉筆痕特寫', description: '拉出抽屜鏽背板、點檢表與盡頭牆褪色粉筆輪廓', position: [0.25, 1.25, -1.6], target: [-0.55, 1.1, -3.7], fov: 68 },
    ],
    wallsSummary: [
      '左側櫃陣：半開櫃門與拉出抽屜、背板鏽斑與殘膠、不可讀點檢表',
      '右側櫃陣：嵌入 2.2 m 鋼製躲藏櫃（格柵門、內掛舊外套與掛鉤、櫃內漆黑）',
      '盡頭牆：混凝土與一小片褪色粉筆人形輪廓、牆腳潮痕',
      '天花：低壓裸露電纜束與櫃間熄滅燈管',
    ],
    addedDetails: ['地面散落泛黃檔案紙與文件夾', '滾落未開手電筒', '拖把與水桶、腳印磨亮區', '櫃頂積灰紙盒'],
    promptCn: '場景「B2 檔案櫃陣狹道與躲藏櫃」：精緻手工低模恐怖場景；兩排金屬檔案櫃之間 1.2 公尺寬、長 8 公尺走道；左側抽屜拉出紙張散落；右側嵌 2.2 公尺鋼製躲藏櫃、格柵門內掛舊外套；盡頭牆褪色粉筆人形輪廓；地面水磨石散落檔案紙、滾落手電筒、拖把與水桶；光只有走道盡頭一線冷白，主體壓暗、霧貼地；鏡頭蹲低 1.1 公尺、16:9、74 度；不可讀文字、無人物。',
    promptEn: 'B2 aisle between cabinets and hiding locker: 1.2 m wide, 8 m long; pulled drawers spilling papers on left, 2.2 m steel grille hiding locker with coat inside on right, faded chalk outline at far wall, dropped torch; lit only by far sliver of cool light; camera crouched at 1.1 m; no legible text, no characters.',
  },
  {
    id: 'Z09',
    floor: 'B2',
    floorLabel: 'B2 檔案室（耳）',
    name: 'B2 監聽室',
    role: '穆聞的聽覺監控室，耳關卡文件補給點與氛圍核心。',
    dimensions: '6.0 × 5.0 × 2.8 m',
    fogDensity: 0.045,
    accentColor: '#3a6b5f',
    exceptionLight: '示波器與磁帶機儀表綠光為主 + 檯燈暖黃補光（將房間切成兩半）',
    atmosphere: '八台 reel-to-reel 磁帶機盤面緩慢空轉，蛋格吸音棉消弭回音。',
    propCount: 138,
    materials: ['M01', 'M04', 'M05', 'M08', 'M10', 'M12'],
    connections: [
      { targetId: 'Z07', label: '南／西側半開木門 → Z07 檔案室主廳', doorType: '貼吸音棉半開木門', behindSight: '檔案室主廳冷白燈與櫃陣' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景磁帶機牆', description: '站門內 2 m 平視略俯 8 度，正面觀看八台旋轉磁帶機與雙色光分割', position: [0.2, 1.7, 1.9], target: [0.0, 1.3, -2.3], fov: 68 },
      { id: 'connection', label: '鏡頭 2・觀察窗反拍', description: '從操作台透過霧氣與手印的大玻璃窗俯瞰檔案室方向', position: [0.3, 1.6, -0.5], target: [0.0, 1.3, 2.5], fov: 70 },
      { id: 'wall', label: '鏡頭 3・吸音棉與盤面特寫', description: '深灰蛋格吸音棉凹陷、耳蝸解剖線稿與 25cm 磁帶盤綠光', position: [0.8, 1.5, -0.8], target: [2.9, 1.45, -1.3], fov: 66 },
    ],
    wallsSummary: [
      '北牆：整排八台 reel-to-reel 磁帶機（25cm 旋轉盤面、綠色指示燈）、金屬操作台與六副纏繞耳機',
      '東牆：深灰蛋格吸音棉（局部凹陷翹起）與無文字耳蝸解剖線稿圖',
      '南牆：朝向檔案室的大觀察玻璃窗（霧氣與手印）、窗台舊耳機',
      '西牆：三支指向性麥克風陣列、綠波示波器、頻譜儀與佈滿跳線的接線盤',
    ],
    addedDetails: ['冷茶馬克杯與攤開不可讀筆記本', '堆疊磁帶盒與舊耳溫儀器', '邊緣磨捲深色橡膠地墊與散落線纜', '吊扇與局部貼頂吸音棉'],
    promptCn: '場景「B2 監聽室」：精緻手工低模恐怖場景；小房 6×5 公尺、層高 2.8 公尺；北牆八台 reel-to-reel 磁帶機盤面 25 公分、指示燈綠、六副纏繞耳機；東牆深灰蛋格吸音棉與耳蝸解剖線稿圖；南牆朝檔案室霧氣手印大窗；西側三支指向性麥克風、綠線示波器與跳線盤；地面橡膠墊散落線纜；光以螢幕綠光為主、檯燈暖黃補光切成兩半；鏡頭 16:9、68 度；不可讀文字、無人物。',
    promptEn: 'B2 listening room: 6 x 5 m, 2.8 m ceiling; bank of eight reel-to-reel tape machines with green indicators, egg-crate foam and cochlea drawing on east wall, fogged archive window south, oscilloscope and patch bay west; split green monitor glow and warm lamp fill; no legible text, no characters.',
  },
  {
    id: 'Z10',
    floor: 'B2',
    floorLabel: 'B2 → B3',
    name: '貨梯與井道',
    role: 'B2 密碼門後通往 B3 監控長廊的工業鐵籠貨梯與深黑井道。',
    dimensions: '轎廂 2.4 × 2.0 × 2.6 m（井道上下貫通）',
    fogDensity: 0.058,
    accentColor: '#e0a94c',
    exceptionLight: '轎廂內黃色防爆燈泡暖黃主光 + 井道深處一點暗紅光',
    atmosphere: '鐵籠拉閘門半開成框景，B2 按鈕亮紅其餘全滅，霧沿井道上升。',
    propCount: 112,
    materials: ['M01', 'M03', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z07', label: '返回西側合金門 → Z07 檔案室主廳', doorType: '六位密碼合金門', behindSight: 'B2 檔案室冷白燈管' },
      { targetId: 'Z11', label: '乘貨梯下降 → Z11 B3 監控長廊', doorType: '鐵籠鋼絲網拉閘門（B2 亮紅）', behindSight: 'B3 長廊藍白掃掠光錐' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景閘門框景', description: '站電梯口外 3 m 平視，半開鏽蝕鐵籠拉閘門框住暖黃轎廂', position: [0.0, 1.7, 3.6], target: [0.0, 1.35, -1.2], fov: 72 },
      { id: 'connection', label: '鏡頭 2・井道俯視', description: '探視貨梯井道，導軌、配重鋼索與油管沒入深紅霧底', position: [0.4, 2.1, 0.5], target: [0.2, -3.5, -1.6], fov: 74 },
      { id: 'wall', label: '鏡頭 3・按鈕與鉚釘特寫', description: '轎廂鋼板鉚釘油痕、圖形載重牌與 B2 亮紅樓層面板', position: [-0.3, 1.35, 0.7], target: [1.15, 1.35, -0.2], fov: 66 },
    ],
    wallsSummary: [
      '電梯口前牆：粗糙混凝土、模板噴塗模糊樓層字與黑箭頭、配電箱與滅火器',
      '轎廂壁：鉚釘拼接鋼板、油痕鏽斑、圖形化載重牌與四層按鈕面板（僅 B2 亮紅）',
      '井道壁：深黑混凝土、垂直導軌、配重鋼索與液壓油管',
      '拉閘門：鏽蝕鋼框鋼絲網折疊門，半開卡頓',
    ],
    addedDetails: ['轎廂油漬鋼板地板與井口液壓油窪', '遺棄工具箱與吊裝鋼梁鏈條', '深井紅光與上升霧層', '滅火器與配電箱'],
    promptCn: '場景「B2 通往 B3 的貨梯與井道」：精緻手工低模恐怖場景；鐵籠式貨梯，鋼絲網鏽蝕拉閘門半開，轎廂 2.4×2.0 公尺鉚釘鋼板油痕，黃色防爆燈泡，按鈕面板僅 B2 亮紅；井道導軌配重鋼索與油管，深處一點紅光、霧沿井道上升；鏡頭站電梯口外 3 公尺、16:9、72 度；不可讀文字、無人物。',
    promptEn: 'Freight lift B2 to B3: cage goods lift with rusted wire-mesh gate half open, riveted 2.4 x 2.0 m steel car, yellow explosion-proof bulb, B2 lit red; concrete shaft with guide rails, counterweight ropes and deep red glow; no legible text, no characters.',
  },
  {
    id: 'Z11',
    floor: 'B3',
    floorLabel: 'B3 監控長廊（眼）',
    name: 'B3 視覺監控長廊',
    role: '眼關卡核心潛行長廊；兩側八顆嵌牆巨眼週期性掃掠藍白光錐。',
    dimensions: '30.0 × 3.0 × 3.4 m',
    fogDensity: 0.06,
    accentColor: '#9cc4e4',
    exceptionLight: '八顆嵌牆眼球投射 45° 淡藍白光錐（週期掃掠 ±20°）',
    atmosphere: '明暗硬切塊構圖，塵埃在光束中浮動，隨時被凝視的警惕壓迫。',
    propCount: 148,
    materials: ['M01', 'M03', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z10', label: '起點貨梯 → Z10 B2 貨梯與井道', doorType: '鐵籠貨梯閘門', behindSight: '貨梯暖黃燈泡' },
      { targetId: 'Z12', label: '側牆暗凹室 → Z12 暗區躲避點', doorType: '2×2 m 無門敞開凹室', behindSight: '幾乎全黑、30cm 硬邊光帶' },
      { targetId: 'Z13', label: '中段側門 → Z13 監控中心', doorType: '隔音吸音棉門（鏽把手）', behindSight: '12 台 CRT 藍白雪花冷光' },
      { targetId: 'Z14', label: '長廊末端 → Z14 氣密過渡艙', doorType: '雙層圓舷窗氣密門', behindSight: '艙內白霧與冷白防爆燈' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景光錐陣列', description: '站長廊起點平視 30m 軸線，八道藍白光錐層層疊入深處', position: [-13.5, 1.7, 0.0], target: [12.0, 1.55, 0.0], fov: 66 },
      { id: 'connection', label: '鏡頭 2・側門與凹室連接點', description: '中段側門看向監控中心 CRT 冷光與對側暗凹室入口', position: [-2.5, 1.7, 0.5], target: [0.2, 1.4, -1.8], fov: 70 },
      { id: 'wall', label: '鏡頭 3・嵌牆巨眼特寫', description: '近看 0.5m 充血藍灰虹膜巨眼、金屬環眼瞼支架與濕潤高光', position: [-5.4, 1.85, 0.25], target: [-6.0, 2.05, -1.45], fov: 66 },
    ],
    wallsSummary: [
      '北牆：冷灰藍混凝土、水平線槽貫穿、模糊小白編號貼紙、四顆等距 0.5m 嵌牆巨眼與監控中心側門',
      '南牆：同款混凝土與四顆嵌牆巨眼，每 6m 內凹一處 2×2m 暗區凹室',
      '天花：吊掛滑軌、纏繞電纜、四盞防爆燈兩亮兩滅與缺片格柵',
      '地面：深灰環氧薄反光、一道紅色警戒線與凹室口外磨亮腳印',
    ],
    addedDetails: ['八道即時掃掠的體積感藍白錐光', '眼瞼金屬環與充血紋理', '散落螺絲、碎玻璃片與牆掛滅火器', '凹室口工具箱與警示條'],
    promptCn: '場景「B3 視覺監控長廊」：精緻手工低模恐怖場景；走廊長 30 公尺、寬 3.0 公尺、層高 3.4 公尺；兩側牆每隔 4 公尺嵌一顆直徑 0.5 公尺充血眼球、藍灰虹膜、金屬環形眼瞼與支架、濕潤高光，共八顆；每顆投射 45 度淡藍白錐形光束掃掠走廊；牆面冷灰藍混凝土與水平線槽；深灰環氧地坪帶紅色警戒線；每 6 公尺一處 2×2 公尺全黑暗凹室；鏡頭站起點平視軸線、16:9、66 度；不可讀文字、無人物。',
    promptEn: 'B3 surveillance corridor, the eye level: 30 m hall, 3.0 m wide, 3.4 m ceiling; eight 0.5 m bloodshot eyeballs with metal ring eyelids embedded in walls, each casting a sweeping 45-degree blue-white light cone; cold grey-blue concrete, dark epoxy floor with red warning line, dark 2 x 2 m alcoves; no legible text, no characters.',
  },
  {
    id: 'Z12',
    floor: 'B3',
    floorLabel: 'B3 監控長廊（眼）',
    name: 'B3 暗區凹室',
    role: '嵌在監控長廊側牆的 2×2m 躲避暗區，靜止消退警惕值。',
    dimensions: '2.0 × 2.0 × 2.6 m',
    fogDensity: 0.05,
    accentColor: '#9cc4e4',
    exceptionLight: '敞口外長廊藍白光錐切入 30 cm 形成硬邊亮帶',
    atmosphere: '三面全黑混凝土壓迫包圍，敞口外巨眼光錐掠過。',
    propCount: 104,
    materials: ['M01', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z11', label: '步出敞口 → Z11 監控長廊', doorType: '無門框 2m 敞口', behindSight: '長廊藍白掃掠光錐與紅色警戒線' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景向外窺視', description: '站全黑凹室內向門外拍，30 cm 藍白硬邊亮帶切割黑暗', position: [0.0, 1.55, 0.72], target: [0.0, 1.35, -2.5], fov: 76 },
      { id: 'connection', label: '鏡頭 2・長廊側看凹口', description: '從長廊邊緣斜看凹室敞口與內部掀開斷路器箱', position: [-1.4, 1.65, -1.9], target: [0.2, 1.25, 0.6], fov: 72 },
      { id: 'wall', label: '鏡頭 3・斷路器箱特寫', description: '掀開金屬蓋的斷路器排、膠布接頭與模糊配電迴路圖', position: [-0.35, 1.35, -0.3], target: [0.95, 1.3, 0.4], fov: 68 },
    ],
    wallsSummary: [
      '內側牆：粗糙混凝土、金屬蓋掀開的斷路器箱、電纜盤掛鉤與膠布接頭',
      '側牆：模糊不可讀配電迴路圖與牆腳一圈擦黑',
      '敞口面：與長廊同質混凝土，無門框，地面切入 30 cm 硬邊藍白光帶',
      '天花與地：2.6m 低壓混凝土頂帶電纜引入孔、環氧地坪積塵腳印',
    ],
    addedDetails: ['鐵工具箱與牆角滅火器', '地面散落螺絲與保險絲', '舊手電筒與垂落線束', '門外掃掠光錐實時晃動'],
    promptCn: '場景「B3 監控長廊的暗區凹室」：精緻手工低模恐怖場景；2×2 公尺凹室、層高 2.6 公尺，三面牆一面敞口、幾乎全黑；內壁掀開的斷路器箱與電纜盤掛鉤、側牆模糊配電圖；地面環氧積塵腳印、滅火器、鐵工具箱、散落螺絲與保險絲；敞口外藍白光錐切進 30 公分形成硬邊亮帶；鏡頭站凹室內向門外拍、16:9、76 度；不可讀文字、無人物。',
    promptEn: 'B3 dark alcove off the corridor: 2 x 2 m recess, 2.6 m high, pitch black inside; opened breaker box, blurred wiring diagram, steel tool case, extinguisher; edge of corridor blue-white cone slicing 30 cm inside; camera looking out; no legible text, no characters.',
  },
  {
    id: 'Z13',
    floor: 'B3',
    floorLabel: 'B3 監控長廊（眼）',
    name: 'B3 監控中心',
    role: '長廊中段隔音門後的監控控制室，龔瞻文件與沈青鏡頭彩蛋所在。',
    dimensions: '8.0 × 6.0 × 3.0 m',
    fogDensity: 0.045,
    accentColor: '#9cc4e4',
    exceptionLight: '西牆 4×3 共十二台 CRT 監視器藍白冷光掃過操作台',
    atmosphere: '雪花雜訊與兩台同步走廊畫面在暗室中發散冷白螢光。',
    propCount: 156,
    materials: ['M01', 'M05', 'M06', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z11', label: '北牆隔音門 → Z11 監控長廊', doorType: '吸音棉隔音門（鏽把手）', behindSight: '長廊藍白掃掠光錐' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景 CRT 電視牆', description: '站電視牆前 3.5 m 平視，12 台米黃外殼 CRT 雪花矩陣為主體', position: [1.4, 1.7, 0.2], target: [-3.8, 1.45, 0.0], fov: 70 },
      { id: 'connection', label: '鏡頭 2・隔音門與空鏡頭', description: '北牆吸音棉隔音門、鏽把手與門旁掛著的被挖空鏡頭彩蛋', position: [0.4, 1.6, 0.2], target: [0.8, 1.5, -2.9], fov: 68 },
      { id: 'wall', label: '鏡頭 3・便利貼色塊牆特寫', description: '東牆貼滿無字色塊便利貼、排班表與三把破裂人造皮辦公椅', position: [0.8, 1.55, 0.6], target: [3.9, 1.5, -0.3], fov: 68 },
    ],
    wallsSummary: [
      '西牆：深灰隔音板、4×3 陣列十二台米黃外殼 CRT 監視器（多數雪花或黑，兩台播走廊畫面）',
      '東牆：隔音板貼滿無字色塊便利貼、無字格線排班表、牆腳引出電纜',
      '北牆：貼吸音棉隔音門與門旁監視器掛著一顆被挖空的鏡頭（彩蛋）',
      '南牆：操作台背牆掛手繪不可讀監控平面圖',
    ],
    addedDetails: ['長操作台（鍵盤、磁帶錄影機、標籤機、對講機）', '三把破裂人造皮辦公椅與滾輪壓痕', '咖啡杯、菸灰缸、一疊錄影帶與散落紙張', '下陷吊頂格柵與半亮吊燈'],
    promptCn: '場景「B3 監控中心」：精緻手工低模恐怖場景；房間 8×6 公尺、層高 3.0 公尺；西牆 4×3 共十二台米黃外殼 CRT 監視器，多數雪花或黑、兩台顯示走廊畫面；下方長操作台擺鍵盤、錄影機、標籤機、對講機與三把破裂辦公椅；東牆貼滿無字色塊便利貼與排班表；北牆吸音棉隔音門旁掛一顆被挖空鏡頭；地面深色地磚散落錄影帶；光以 CRT 藍白冷光為主；鏡頭站電視牆前 3.5 公尺、16:9、70 度；不可讀文字、無人物。',
    promptEn: 'B3 monitoring centre: 8 x 6 m, 3.0 m ceiling; 4 x 3 grid of twelve beige CRT monitors mostly static or dark with two corridor feeds, long console, three split-vinyl chairs, east wall of blank coloured sticky notes, north acoustic door with hollowed lens; lit by blue-white CRT glow; no legible text, no characters.',
  },
  {
    id: 'Z14',
    floor: 'B3',
    floorLabel: 'B3 → B4',
    name: '氣密過渡艙',
    role: 'B3 通往 B4 試劑倉的雙重氣密消毒艙，白霧前導視覺提示。',
    dimensions: '3.0 × 2.4 × 2.8 m',
    fogDensity: 0.062,
    accentColor: '#7e9188',
    exceptionLight: '艙頂冷白防爆燈光束在六組噴嘴湧出的白霧中折散',
    atmosphere: '白霧貼地翻滾，低壓壓力表與圓形舷窗透出 B4 貨架剪影。',
    propCount: 110,
    materials: ['M03', 'M04', 'M06', 'M08', 'M09', 'M12'],
    connections: [
      { targetId: 'Z11', label: '外氣密門 → Z11 B3 監控長廊', doorType: '圓舷窗重型氣密門（手輪＋壓力表）', behindSight: '長廊藍白光錐虛焦' },
      { targetId: 'Z15', label: '內氣密門 → Z15 B4 試劑倉主倉', doorType: '同款氣密門＋內側六組噴嘴環', behindSight: '試劑倉貨架與貼地白霧' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景正對內舷窗', description: '站外門內側正對內門圓舷窗，白霧自兩側噴嘴翻入', position: [0.0, 1.65, 1.18], target: [0.0, 1.45, -1.5], fov: 74 },
      { id: 'connection', label: '鏡頭 2・外門回望長廊', description: '透過外門圓舷窗回望 B3 監控長廊與壓力表手輪', position: [0.1, 1.55, -0.7], target: [0.0, 1.45, 1.55], fov: 72 },
      { id: 'wall', label: '鏡頭 3・噴嘴與洗眼站特寫', description: '側牆六組噴嘴環、防護衣垂袖與洗眼站管路', position: [-0.45, 1.45, 0.3], target: [1.18, 1.35, -0.35], fov: 68 },
    ],
    wallsSummary: [
      '外門牆：厚鋼氣密門、圓形舷窗、橡膠密封圈、偏低壓力表與轉輪把手',
      '內門牆：同款圓舷窗氣密門與六組噴嘴環管線',
      '側牆：洗眼站、防護衣掛架（袖口垂落）與圖形化清潔區標牌',
      '地面：防滑鋼板嵌中央排水格柵、磨穿黃黑警示框、淺水窪與遺落橡膠手套',
    ],
    addedDetails: ['動態翻滾的低空消毒白霧粒子', '頂部通風管與冷白防爆籠燈', '牆角滅火器與玻璃罩污痕壓力表', '門封壓痕舊化細節'],
    promptCn: '場景「B3 通往 B4 的氣密過渡艙」：精緻手工低模恐怖場景；雙層氣密門，厚重鋼製門面、圓形舷窗、密封圈、壓力表與把手輪，兩門之間 3 公尺小艙；地面黃黑警示框嵌排水格柵、淺水窪與橡膠手套；側牆洗眼站、防護衣與六組噴嘴環湧出白霧貼地翻滾；艙頂冷白防爆燈在霧中折散；鏡頭站外門內側正對內門舷窗、16:9、74 度；不可讀文字、無人物。',
    promptEn: 'Airlock B3 to B4: twin heavy steel airlock doors with circular portholes, hand wheels and pressure gauges, 3 x 2.4 m chamber; yellow-black floor frame, drainage grate, eyewash station, hanging suit, six mist nozzles pouring low white fog under one cool explosion-proof lamp; no legible text, no characters.',
  },
  {
    id: 'Z15',
    floor: 'B4',
    floorLabel: 'B4 試劑倉（鼻）',
    name: 'B4 試劑儲存倉主倉',
    role: '鼻關卡主倉；六排四層藥劑貨架與三處貼地 30cm 遮味霧區。',
    dimensions: '18.0 × 12.0 × 5.0 m',
    fogDensity: 0.058,
    accentColor: '#62b89a',
    exceptionLight: '兩排冷白防爆燈（一盞閃爍）+ 東側冷藏庫透出冷綠輔光',
    atmosphere: '白霧自地面霧機湧出貼膝翻滾，琥珀試劑桶與玻璃瓶矩陣林立。',
    propCount: 160,
    materials: ['M02', 'M03', 'M06', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z14', label: '西側氣密門 → Z14 氣密過渡艙', doorType: '圓舷窗氣密門', behindSight: '消毒噴嘴與白霧小艙' },
      { targetId: 'Z16', label: '東牆推拉門（北）→ Z16 配藥間', doorType: '不鏽鋼框推拉門（磨亮軌道）', behindSight: '配藥間 4500K 綠白通風櫃光' },
      { targetId: 'Z17', label: '東牆推拉門（南）→ Z17 冷藏庫', doorType: '結霜不鏽鋼推拉門', behindSight: '冷藏庫冷藍 LED 與霜霧' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景貨架與霧層', description: '站貨架端頭平視略俯 5 度，六排瓶桶矩陣與三處貼地白霧層次', position: [-7.5, 1.85, 3.6], target: [4.5, 1.25, -1.8], fov: 72 },
      { id: 'connection', label: '鏡頭 2・推拉門連接點', description: '東牆不鏽鋼框推拉門軌道與門後配藥間綠白溢光', position: [3.6, 1.7, -1.8], target: [8.9, 1.45, -2.5], fov: 70 },
      { id: 'wall', label: '鏡頭 3・霧區與立牌特寫', description: '地面霧機湧出 30 cm 翻滾白霧、圖形色條立牌與翻倒琥珀試劑桶', position: [-1.5, 1.15, 2.2], target: [-0.8, 0.55, 0.0], fov: 68 },
    ],
    wallsSummary: [
      '北牆：30cm 白色潔淨磁磚（灰縫局部泛黃）、腰線綠色化學品儲存色帶、排風管與洗眼站',
      '南牆：同款白磁磚、滅火器、防護衣掛架與牆腳擦黑',
      '東牆：兩道磨亮軌道不鏽鋼推拉門（通往配藥間與冷藏庫）',
      '西牆：靠牆貨架、閥門管路與黃色叉線標記',
    ],
    addedDetails: ['六排四層貨架（逾百只實例化玻璃瓶與琥珀塑膠桶）', '三台地面霧機與圖形色條邊界立牌', '翻倒試劑桶、液體反光窪、散落玻璃碎片與瓶蓋', '黃色圍裙、推車與拖把'],
    promptCn: '場景「B4 試劑儲存倉主倉」：精緻手工低模恐怖場景；大倉 18×12 公尺、層高 5.0 公尺；六排四層金屬貨架滿載玻璃瓶與琥珀色塑膠桶；三處地面霧機湧出白霧貼地 30 公分翻滾，旁立圖形色條小標牌；牆面 30 公分白色磁磚與綠色腰帶；東牆兩道不鏽鋼推拉門；地面淺灰環氧黃色叉線與液體窪；兩排冷白防爆燈一盞閃爍、冷藏庫方向透綠光；鏡頭 16:9、72 度；不可讀文字、無人物。',
    promptEn: 'B4 reagent store, the nose level: 18 x 12 m, 5.0 m ceiling; six rows of four-tier shelves with glass bottles and amber drums, three knee-high white fog zones with floor mist machines and graphic plaques; white tiled walls with green stripe, stainless sliding doors, cool lamps and green cold-store glow; no legible text, no characters.',
  },
  {
    id: 'Z16',
    floor: 'B4',
    floorLabel: 'B4 試劑倉（鼻）',
    name: 'B4 配藥間（祁薰實驗室）',
    role: '試劑倉側門內的小型化學配藥間，配方手記與沈青彩蛋所在。',
    dimensions: '7.0 × 5.0 × 2.9 m',
    fogDensity: 0.045,
    accentColor: '#62b89a',
    exceptionLight: '通風櫃內燈與操作台檯燈冷白偏綠 4500K（其餘壓暗）',
    atmosphere: '蒸餾冷凝管靜置於半開通風櫃內，白板殘留反覆擦改的痕跡。',
    propCount: 134,
    materials: ['M02', 'M04', 'M05', 'M06', 'M08', 'M10', 'M12'],
    connections: [
      { targetId: 'Z15', label: '西牆推拉門 → Z15 B4 試劑倉主倉', doorType: '不鏽鋼框推拉門', behindSight: '試劑倉貨架與低空遮味霧' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景實驗室', description: '站門口內側平視略俯，北側通風櫃與東側不鏽鋼操作台同框', position: [-2.6, 1.7, 1.3], target: [1.5, 1.25, -1.2], fov: 70 },
      { id: 'connection', label: '鏡頭 2・推拉門縫回望', description: '由實驗室內透過半開不鏽鋼推拉門望向主倉霧區', position: [0.5, 1.6, 0.2], target: [-3.4, 1.4, 0.4], fov: 68 },
      { id: 'wall', label: '鏡頭 3・白板與通風櫃特寫', description: '南牆被反覆擦拭的白板粉筆箭頭殘痕與通風櫃玻璃反光', position: [-0.2, 1.5, -0.3], target: [0.5, 1.45, 2.45], fov: 66 },
    ],
    wallsSummary: [
      '北牆：白磁磚、半開玻璃門通風櫃（內部蒸餾燒瓶與冷凝管、4500K 綠白燈）',
      '東牆：不鏽鋼操作台（離心機、精密天平、滴定管架、瀝水架與一列試劑瓶）',
      '西牆：推拉門與置物架（樣本瓶、試劑盒、掛鉤黃色圍裙）',
      '南牆：西南滴水洗手槽與一塊寫滿又擦拭過的殘痕白板',
    ],
    addedDetails: ['黃色警示膠帶圈出的地面溢出區', '倒放量筒、拖把與玻璃碎片', '攤開不可讀筆記本、鉛筆與杯墊', '通風櫃排風管與排氣扇'],
    promptCn: '場景「B4 配藥間」：精緻手工低模恐怖場景；小間 7×5 公尺、層高 2.9 公尺；北側半開玻璃通風櫃內蒸餾裝置與冷凝管；東側不鏽鋼操作台排離心機、天平、滴定管架與試劑瓶；西牆置物架與黃色圍裙；西南洗手槽與南牆半擦白板殘留不可讀箭頭痕；白磁磚牆、淺灰環氧地坪黃膠帶圈出溢出區；光為冷白偏綠 4500K；鏡頭 16:9、70 度；不可讀文字、無人物。',
    promptEn: 'B4 compounding room: 7 x 5 m, 2.9 m ceiling; north fume hood with distillation glassware, east stainless bench with centrifuge, balance, burette stand and reagent row, west shelf with yellow apron, south sink and half-wiped whiteboard; cool greenish 4500K light; no legible text, no characters.',
  },
  {
    id: 'Z17',
    floor: 'B4',
    floorLabel: 'B4 → B5',
    name: 'B4 冷藏庫與霧室',
    role: '結霜不鏽鋼冷庫與通往 B5 核心實驗艙的液壓升降台接口。',
    dimensions: '6.0 × 6.0 × 3.0 m',
    fogDensity: 0.064,
    accentColor: '#5cb3e8',
    exceptionLight: '天花冷藍 LED 燈條為唯一主光，霜面反射青藍硬高光',
    atmosphere: '冰柱結霜、薄冰反光、白霧沿門檻流瀉，後方升降台直降 B5。',
    propCount: 118,
    materials: ['M03', 'M06', 'M08', 'M09', 'M12'],
    connections: [
      { targetId: 'Z15', label: '金屬格柵門 → Z15 B4 試劑倉主倉', doorType: '結霜半開金屬格柵門', behindSight: '試劑倉冷白防爆燈與貨架' },
      { targetId: 'Z18', label: '液壓升降台下降 → Z18 B5 核心實驗艙', doorType: '鋼板升降台（吊鏈＋紅警戒框）', behindSight: 'B5 核心艙暗紅地光' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景冷藍霜庫', description: '站格柵門外向內看，冷藍 LED 照亮霜花不鏽鋼牆與霧層', position: [0.0, 1.7, 3.6], target: [0.0, 1.3, -1.8], fov: 72 },
      { id: 'connection', label: '鏡頭 2・升降台俯視', description: '俯看庫內後方鋼板液壓升降台、吊掛鏈條與深黑井緣', position: [0.0, 2.15, 0.3], target: [0.0, 0.3, -1.8], fov: 72 },
      { id: 'wall', label: '鏡頭 3・霜花冰柱特寫', description: '結霜不鏽鋼板、小冰柱、溫度計與青藍反射高光', position: [-0.9, 1.55, 0.4], target: [-2.95, 1.5, -0.6], fov: 68 },
    ],
    wallsSummary: [
      '內壁三面：拉絲不鏽鋼板覆滿成片霜花紋、局部垂懸小冰柱',
      '前門面：半開結霜金屬格柵門與結凍門把，冷霧沿門檻流出',
      '後側與兩側：試劑桶堆疊架、樣本箱、溫度計與不可讀記錄夾',
      '天花與地面：冷藍 LED 燈條、結霜風管、吊鏈與薄冰積水反光地面',
    ],
    addedDetails: ['鋼板液壓升降台與四角紅警戒框', '凍住抹布與散落霜屑', '滾出門檻的貼地冷氣白霧', '結霜門框與門把'],
    promptCn: '場景「B4 冷藏庫與霧室」：精緻手工低模恐怖場景；冷庫 6×6 公尺、層高 3.0 公尺；金屬格柵門半開結霜；不鏽鋼內壁成片霜花與小冰柱；地面薄冰積水、冷霧沿門檻流瀉；架上試劑桶與樣本箱；庫內後方液壓升降台帶鏈條與紅警戒框；天花唯一冷藍 LED 燈條；鏡頭站門外向內、16:9、72 度；不可讀文字、無人物。',
    promptEn: 'B4 cold store and fog room: 6 x 6 m, 3.0 m ceiling; half-open frosted grille door, stainless walls with frost and icicles, thin ice and pouring fog, rear hydraulic lift platform with chains and red frame; single cold blue LED strip; no legible text, no characters.',
  },
  {
    id: 'Z18',
    floor: 'B5',
    floorLabel: 'B5 核心艙（口）',
    name: 'B5 核心實驗艙',
    role: '口關卡開放戰鬥主場；中央 6m 貼地巨口、三座殘損操作台與液壓閘門。',
    dimensions: '20.0 × 18.0 × 6.0 m',
    fogDensity: 0.056,
    accentColor: '#ff3b30',
    exceptionLight: '暗紅主光 0xff3b30 自地面向上打 + 東側閘門墨綠輔光 0x3a6b5f',
    atmosphere: '生物質膜狀塗層沿混凝土爬升，中央巨口呼吸式緩慢張合。',
    propCount: 154,
    materials: ['M01', 'M03', 'M07', 'M08', 'M10', 'M11', 'M12'],
    connections: [
      { targetId: 'Z17', label: '西側升降台 → Z17 B4 冷藏庫', doorType: '液壓升降台', behindSight: '上方冷藍 LED 微光' },
      { targetId: 'Z19', label: '東側液壓閘門 → Z19 終局追逐長廊', doorType: '重型液壓閘門（讀條燈帶＋黃黑框）', behindSight: '60m 追逐長廊紅光應急燈序列' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景對角構圖', description: '站西側入口平視略俯 10 度，中央 6m 巨口、三座操作台與東側閘門對角呼應', position: [-8.2, 2.2, 5.2], target: [2.2, 0.9, -1.2], fov: 68 },
      { id: 'connection', label: '鏡頭 2・液壓閘門連接點', description: '東牆重型液壓閘門、發光讀條燈帶、液壓缸與黃黑警示框', position: [3.8, 1.7, 0.8], target: [9.8, 1.9, 0.0], fov: 68 },
      { id: 'wall', label: '鏡頭 3・生物質牆面特寫', description: '肉色膜狀生物質塗層、分叉血管狀管線與濕潤隆起高光', position: [-2.5, 2.0, -4.6], target: [-2.5, 2.4, -8.9], fov: 68 },
    ],
    wallsSummary: [
      '三面主牆：混凝土覆蓋暗紅褐生物質塗層，血管狀管線延伸至天花，膜緣撕裂、牆腳鈣白碎塊',
      '東牆：厚重液壓閘門、墨綠讀條燈帶、門前黃黑警示框與粗大液壓缸',
      '中央凹地：直徑 10m 淺水泥環台，貼地 6m 灰白唇緣與內圈牙列巨口（無血腥噴濺）',
      '天花：6m 高空間垂吊斷裂手術燈、斷裂吊架、電纜與生物質包覆管線',
    ],
    addedDetails: ['三角佈局的三座殘損斜面操作台（碎裂螢幕、垂落線纜）', '掉落擔架與破碎培養艙玻璃', '自巨口輻射散開的暗色拖痕與濕潤反光', '暗紅與墨綠交錯的雙色污染光影'],
    promptCn: '場景「B5 核心實驗艙」：精緻手工低模恐怖場景，血腥以暗色污痕表現、不做血肉細節；開放艙室 20×18 公尺、層高 6.0 公尺；中央淺凹地貼地 6 公尺巨口、灰白唇緣與內圈牙列微微張合；三座殘損操作台分三角位置；東側液壓閘門與讀條燈帶、墨綠輔光；牆面覆蓋暗紅褐生物質塗層與血管狀管線；天花垂吊斷裂手術燈；暗紅主光自地面向上打；鏡頭 16:9、68 度；不可讀文字、無人物。',
    promptEn: 'B5 core chamber, the mouth level: open 20 x 18 m bay, 6.0 m ceiling; central shallow pit holding a 6 m floor-flush mouth with pale lip rim and inner teeth ring, three wrecked consoles in a triangle, east hydraulic gate with green progress strip, walls overgrown with dark red-brown veined biological membrane, dim red uplight; no gore splatter, no legible text, no characters.',
  },
  {
    id: 'Z19',
    floor: 'B5',
    floorLabel: 'B5 終局追逐',
    name: '終局追逐長廊（CHASE）',
    role: 'B5 核心艙直通終局房的 60 公尺直線衝刺長廊與末端讀條終端機。',
    dimensions: '60.0 × 3.2 × 3.6 m',
    fogDensity: 0.055,
    accentColor: '#ff3b30',
    exceptionLight: '天花應急燈序列紅光主調（前亮、中半滅、遠全黑）+ 牆面紅色跑馬燈帶',
    atmosphere: '低機位 1.2m 廣角衝刺速度感，鏡面不鏽鋼板把紅光拉成長條扭曲倒影。',
    propCount: 158,
    materials: ['M01', 'M03', 'M06', 'M08', 'M09', 'M10', 'M12'],
    connections: [
      { targetId: 'Z18', label: '起點液壓閘門 → Z18 B5 核心實驗艙', doorType: '重型液壓閘門', behindSight: '核心艙暗紅地光' },
      { targetId: 'Z20', label: '末端終端機與石拱門 → Z20 終局房', doorType: '石拱門洞（無門）', behindSight: '八角終局房單束 2m 白色頂光' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景低機位衝刺', description: '貼地低機位 1.2 m 正對 60 m 軸線，76 度廣角強化高速追逐感', position: [-26.5, 1.2, 0.0], target: [26.0, 1.2, 0.0], fov: 76 },
      { id: 'connection', label: '鏡頭 2・末端終端機', description: '長廊盡頭斜面終端機、亮起讀條燈環與後方石拱門洞白光', position: [22.8, 1.55, 0.3], target: [29.5, 1.35, 0.0], fov: 70 },
      { id: 'wall', label: '鏡頭 3・裂痕鏡板特寫', description: '每 8 m 交替出現的污漬裂痕不鏽鋼鏡板與紅光扭曲長條反射', position: [-6.0, 1.55, 0.6], target: [-4.0, 1.5, -1.58], fov: 68 },
    ],
    wallsSummary: [
      '混凝土段：每隔 8m 交替，噴巨大模糊箭頭與距離記號、牆皮剝落露管線',
      '鏡板段：鏡面不鏽鋼板帶污漬裂痕與刮痕，將紅光拉成長條',
      '沿牆系統：貫穿全長的紅色跑馬燈帶、滅火器與廢棄控制箱',
      '地面障礙：翻倒推車、墜落管線、碎片堆、爆裂蒸氣管噴白霧、傾倒金屬櫃',
    ],
    addedDetails: ['動態序列閃爍的紅色應急燈帶', '多處爆裂蒸氣管噴出白霧', '末端終端機發光讀條燈環與拖地線纜', '遠段漸入剪影黑霧'],
    promptCn: '場景「終局追逐長廊」：精緻手工低模恐怖場景；直線長廊 60 公尺、寬 3.2 公尺、層高 3.6 公尺；牆面混凝土與每 8 公尺一片污漬裂痕鏡面不鏽鋼板交替，沿路紅色跑馬燈帶；天花應急燈序列前亮中半滅遠全黑；地面翻倒推車、墜落管線、碎片堆、爆裂蒸氣管噴白霧與傾倒金屬櫃；末端終端機讀條燈環；低機位 1.2 公尺、16:9、76 度廣角；不可讀文字、無人物。',
    promptEn: 'Final chase corridor: straight 60 m hall, 3.2 m wide, 3.6 m ceiling; concrete alternating with cracked mirrored stainless panels every 8 m, red chase strips, emergency lamp sequence fading to black, toppled trolleys, fallen conduit, burst steam pipes venting white mist, terminal with progress ring at far end; low 1.2 m camera, 76 degree lens; no legible text, no characters.',
  },
  {
    id: 'Z20',
    floor: 'B5',
    floorLabel: 'B5 輪迴終點',
    name: '終局房（八角房）',
    role: '輪迴終點與重置起點；中央白色石台與密佈不可讀刻痕的八角密室。',
    dimensions: '八角形 10.0 × 10.0 × 4.5 m',
    fogDensity: 0.045,
    accentColor: '#e4e4e7',
    exceptionLight: '天花中央單點白頂光（直徑 2m 圓錐只照亮石台，四周全黑）',
    atmosphere: '極度靜謐；不露人臉、不做血腥細節，僅以折疊白裙與殘燭敘事。',
    propCount: 108,
    materials: ['M01', 'M05', 'M08', 'M10', 'M12'],
    connections: [
      { targetId: 'Z19', label: '北側拱形門洞 → Z19 追逐長廊', doorType: '石拱門洞（無門）', behindSight: '長廊終端機與暗紅殘光' },
      { targetId: 'Z01', label: '輪迴重置 → Z01 起始房（黑幕切換）', doorType: '無物理接口（輪迴重置）', behindSight: '回到 107 號住宿房甦醒' },
      { targetId: 'Z21', label: '五週目入口 → Z21 鏡之迴廊', doorType: '五週目分支', behindSight: '雙側全身鏡無限迴廊' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景偏窄構圖', description: '站北側石拱門洞平視、62 度偏窄鏡頭，2m 白光錐與中央石台居中', position: [0.0, 1.7, 4.35], target: [0.0, 1.05, 0.0], fov: 62 },
      { id: 'connection', label: '鏡頭 2・門洞回望長廊', description: '從八角房石台旁回望石拱門洞、地面磨損跪痕與外頭微紅殘光', position: [0.2, 1.6, -1.2], target: [0.0, 1.4, 4.9], fov: 66 },
      { id: 'wall', label: '鏡頭 3・刻痕牆面特寫', description: '大面積剝落白漆、密佈深淺刻字凹槽與末端微滲暗紅痕', position: [-1.4, 1.65, -0.5], target: [-4.4, 1.6, -1.8], fov: 64 },
    ],
    wallsSummary: [
      '八面牆體：白漆大面積剝落露灰底，密佈不可讀深淺刻痕凹槽，一小段刻痕末端滲暗紅',
      '北側入口：無門石拱門洞，門前地面一圈磨損跪痕',
      '牆腳與暗角：幾件舊衣物、玻璃罐、散落紙頁與暗角最後紀錄紙',
      '天花與地面：中央吊環垂吊單點燈座、淺灰水磨石石台周圍磨亮區',
    ],
    addedDetails: ['中央白色石台（薄墊與折疊整齊白裙暗示交疊雙手）', '石台旁小几（攤開便箋、搖曳將熄殘燭與玻璃水杯）', '2m 圓錐體積頂光束與慢浮微塵', '極淡霧層令八角邊緣沒入純黑'],
    promptCn: '場景「終局房（八角形）」：精緻手工低模恐怖場景，不露人臉、不做血腥細節；八角形房間 10×10 公尺、層高 4.5 公尺；中央白色石台薄墊與折疊整齊白裙，旁立小几擺便箋、將熄殘燭與水杯；八面牆白漆剝落密佈不可讀刻痕凹槽、一段末端滲暗紅；天花單點白頂光直徑 2 公尺只照亮石台、四周全黑；鏡頭站門洞平視、16:9、62 度偏窄；不可讀文字、不露人臉。',
    promptEn: 'Final room, octagonal: 10 x 10 m, 4.5 m ceiling; central white stone slab with thin mat and neatly folded white dress, small side table with note, dying candle and water glass; peeling white paint dense with illegible carved grooves; single 2 m overhead white light cone lighting only the slab; camera in doorway, 62 degree lens; no legible text, no face.',
  },
  {
    id: 'Z21',
    floor: 'LOOP5',
    floorLabel: '五週目・鏡廊',
    name: '鏡之迴廊（五週目）',
    role: '五週目獨立抉擇空間；雙側全身鏡無限延伸、四座感官石雕與雙開抉擇門。',
    dimensions: '寬 3.0 × 長 28.0 × 高 3.2 m（鏡面無限延伸）',
    fogDensity: 0.045,
    accentColor: '#c9b48a',
    exceptionLight: '天花單排頂燈由近而遠逐盞遞減熄滅，黑大理石如水面反射',
    atmosphere: '無怪物、無即死；鏡中多重無五官灰白剪影在對稱反射中延展。',
    propCount: 128,
    materials: ['M01', 'M06', 'M08', 'M09', 'M12'],
    connections: [
      { targetId: 'Z20', label: '雙開門「捨棄」→ Z20 終局房・改', doorType: '雙開門（刻向上箭頭／停止橫線）', behindSight: '終局房白裙與單束頂光' },
      { targetId: 'Z00', label: '返回全層總覽 → Z00 建圖平面圖', doorType: '拓撲視圖切換', behindSight: '六層垂直剖面藍圖' },
    ],
    cameras: [
      { id: 'main', label: '鏡頭 1・主景對稱無限', description: '站走廊中央平視軸線、64 度，雙側全身鏡與遞減頂燈無限重複', position: [0.0, 1.7, 11.5], target: [0.0, 1.55, -13.0], fov: 64 },
      { id: 'connection', label: '鏡頭 2・四雕像與雙開門', description: '仰視並立的耳／眼／鼻／口四座 2.5m 抽象石雕與雙開抉擇門', position: [0.0, 1.45, -7.2], target: [0.0, 1.75, -13.8], fov: 66 },
      { id: 'wall', label: '鏡頭 3・鏡面老化與剪影特寫', description: '黑金屬鏡框、水銀老化發黑邊緣與層層無五官灰白剪影', position: [0.45, 1.65, 2.5], target: [-1.48, 1.55, -0.5], fov: 64 },
    ],
    wallsSummary: [
      '兩側長牆：整面黑金屬框全身鏡，水銀沿邊老化發黑與污斑，鏡內映出多重無五官灰白剪影',
      '盡頭牆：並立四座 2.5m 風化抽象石雕（耳形、眼形、鼻形、口形幾何體）與雙開門',
      '雙開門面：左扇刻向上箭頭、右扇刻停止橫線，皆純幾何圖形無文字',
      '地面與天花：黑大理石白紋水面反光、單排遞減熄滅頂燈、牆腳遺落一枚耳塞',
    ],
    addedDetails: ['具 0.3 秒延遲微擺的鏡內多重剪影', '由近而遠明暗漸退的頂燈序列', '暗金鑲邊與黑大理石對稱倒影', '牆腳彩蛋耳塞與地面細刮痕'],
    promptCn: '場景「鏡之迴廊（五週目）」：精緻手工低模恐怖場景；寬 3.0 公尺、層高 3.2 公尺走廊，靠鏡面反射無限延伸；兩側黑金屬框全身鏡帶水銀老化邊，鏡中映出多重無五官灰白人影剪影；地板黑大理石帶白紋反光如水面；盡頭並立四座 2.5 公尺風化抽象石雕（耳、眼、鼻、口幾何體）與雙開門（一扇向上箭頭、一扇停止橫線）；天花單排頂燈由近而遠逐盞熄滅；鏡頭 16:9、64 度；不露五官、不可讀文字。',
    promptEn: 'Corridor of mirrors, fifth loop: 3.0 m wide, 3.2 m high, visually infinite; full-height black-framed mirrors with silver-edge decay reflecting multiple faceless pale grey silhouettes, black veined marble reflecting like water; four 2.5 m abstract weathered stone carvings (ear, eye, nose, mouth) beside a double door carved with an up-arrow and a stop bar; ceiling lamps dying into depth; no facial features, no legible text.',
  },
];

export const ZONE_MAP: Record<ZoneId, ZoneSpec> = Object.fromEntries(
  ZONES.map((z) => [z.id, z]),
) as Record<ZoneId, ZoneSpec>;

export const MAIN_ROUTE_ORDER: ZoneId[] = [
  'Z00',
  'Z01',
  'Z02',
  'Z03',
  'Z04',
  'Z05',
  'Z06',
  'Z07',
  'Z08',
  'Z09',
  'Z10',
  'Z11',
  'Z12',
  'Z13',
  'Z14',
  'Z15',
  'Z16',
  'Z17',
  'Z18',
  'Z19',
  'Z20',
  'Z21',
];
