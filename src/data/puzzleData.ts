import type { ZoneId } from './laboratoryData';

export type InteractableType =
  | 'valve'
  | 'drawer'
  | 'fuse'
  | 'switch'
  | 'lever'
  | 'badge'
  | 'statue'
  | 'terminal'
  | 'document';

export type SoundCueType = 'valve' | 'latch' | 'steam' | 'gear' | 'fuse' | 'chime';

export type PuzzleAnimType = 'spin' | 'slide' | 'press' | 'spring-back';

export type PuzzleId =
  | 'Z22'
  | 'Z23'
  | 'Z24'
  | 'Z25'
  | 'Z26'
  | 'Z27'
  | 'Z28'
  | 'Z29'
  | 'Z07_E1';

export interface ClueDocumentSpec {
  id: string;
  zoneId: ZoneId;
  category: 'diary' | 'note' | 'tape' | 'dossier' | 'last_words' | 'hardware';
  title: string;
  locationHint: string;
  excerpt: string;
  /** Optional English excerpt for the EN language build */
  excerptEn?: string;
  linksToPuzzle?: PuzzleId;
}

export interface PuzzleStepMeta {
  nodeId: string;
  label: string;
  type: InteractableType;
  soundCue: SoundCueType;
  anim: PuzzleAnimType;
}

export interface PuzzleDefinition {
  id: PuzzleId;
  zoneId: ZoneId;
  title: string;
  subtitle: string;
  clueSource: string;
  mechanismNote: string;
  rewardLabel: string;
  linkedEnhancement?: 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
  linkedTargetZone?: ZoneId;
  /** Ordered sequence of nodeIds required to solve (entries may repeat for dosing puzzles like Z26) */
  expectedSequence: string[];
  /** Distinct interactive nodes belonging to this puzzle */
  nodes: PuzzleStepMeta[];
  /** Optional prerequisite clues (cross-room chain) that must be collected before this puzzle unlocks. */
  requiresClueIds?: string[];
  /** Optional prerequisite clues for full lore/order validation */
  clueIds: string[];
}

export const CLUE_DOCUMENTS: ClueDocumentSpec[] = [
  {
    id: 'DOC-01-DIARY',
    zoneId: 'Z01',
    category: 'diary',
    title: '107 室值班手記殘頁',
    locationHint: '床頭櫃半開抽屜與東側散落紙頁',
    excerpt: '門縫外的走廊光每隔數小時會偏冷一次；西側鍋爐間的蒸氣閥若按「紅→黃→綠」順序開啟，才能替檢修井降溫洩壓。',
    excerptEn:
      "The corridor light outside the door slips cold every few hours; the steam valves in the west-side boiler room must be opened in the order red → yellow → green to release pressure and vent the maintenance shaft.",
    linksToPuzzle: 'Z22',
  },
  {
    id: 'DOC-04-PASS',
    zoneId: 'Z04',
    category: 'note',
    title: '門廳櫃台封鎖通報',
    locationHint: '接待櫃台壓克力隔板下緣',
    excerpt: '地面出口皆已焊死；櫃台後方活動木板暗層留有早期本體計畫通行證，須依留言牆三張剪影由左至右放入徽章。',
    excerptEn:
      "Every ground-level exit has been welded shut; behind the reception counter a hidden wooden panel holds an early-body-program pass. The three badges must be placed into the slots left to right, matching the three silhouettes on the message wall.",
    linksToPuzzle: 'Z28',
  },
  {
    id: 'DOC-08-NOTE',
    zoneId: 'Z08',
    category: 'note',
    title: '抽屜便箋（密碼前段＋色序）',
    locationHint: 'B2 櫃間狹道半開檔案抽屜內',
    excerpt: '密碼前兩位刻於便箋折痕：「4-7」；封存卷宗庫年份色條依序為「紅→藍→黃」，不可倒置。',
    excerptEn:
      "The first two digits are carved into the folded crease: '4-7'; the year colour strips in the sealed archive vault follow red → blue → yellow, and must not be reversed.",
    linksToPuzzle: 'Z07_E1',
  },
  {
    id: 'DOC-09-TAPE',
    zoneId: 'Z09',
    category: 'tape',
    title: '盤式磁帶盒標籤（密碼中段）',
    locationHint: 'B2 監聽室控制台左側磁帶盒堆',
    excerpt: '第 11 號錄音帶盒背面殘留壓印：「2-0」；背景雜訊中反覆出現聽診器滴答聲。',
    excerptEn:
      "On the back of tape box number 11 a residual stamp reads '2-0'; through the background noise a stethoscope tick repeats over and over.",
    linksToPuzzle: 'Z07_E1',
  },
  {
    id: 'DOC-30-TAPE',
    zoneId: 'Z30',
    category: 'tape',
    title: '第七次校準記錄（林嶠卡帶）',
    locationHint: 'B0 保安值班崗枱上的錄音機（Z30）',
    excerpt: '林嶠留下的口述錄音：你是他最後一刻切下的一片意識，即「副本」；林雙十九歲、怕黑、左眉斷一截；並留下三條警告——別信走廊盡頭的光、祁薰藥霧蓋不住心跳所以別跑、若見到林雙還活著，不要說出自己是副本。錄音末尾察覺有人在場，隨即切斷。',
    excerptEn:
      "A voice memo left by Lin Qiao: you are a slice of consciousness he cut off at the last moment — his copy. Lin Shuang is nineteen, afraid of the dark, with a nick in her left eyebrow. Three warnings: do not trust the light at the corridor's end; Qi Xun's mist cannot cover your heartbeat, so never run; if you find Lin Shuang alive, do not tell her you are the copy. The tape cuts off when he notices someone nearby.",
  },
  {
    id: 'DOC-23-DOSSIER',
    zoneId: 'Z23',
    category: 'dossier',
    title: '第六感封存卷宗（密碼末段）',
    locationHint: 'Z23 封存卷宗庫東牆暗格解鎖後取得',
    excerpt: '末兩位校驗碼為「1-9」；完整六位序列 4-7-2-0-1-9 須按卷宗年份順序逐位輸入，切忌打亂。',
    excerptEn:
      "The final two check digits are '1-9'; the complete six-digit sequence 4-7-2-0-1-9 must be entered digit by digit in the dossier year order — do not scramble it.",
    linksToPuzzle: 'Z07_E1',
  },
  {
    id: 'DOC-13-SCHEMATIC',
    zoneId: 'Z13',
    category: 'note',
    title: '監控迴路配電備忘',
    locationHint: 'B3 監控中心東牆便條色塊下方',
    excerpt: '後側配電室控管長廊近、中、遠三段眼球供電；依序插入高額定與低額定玻璃保險絲、接回跳線並扳下斷路器，即可切斷掃掠光錐。',
    excerptEn:
      "The rear electrical room controls the near, middle and far eyeball supply segments of the corridor; insert the high-rated and low-rated glass fuses in order, reconnect the jumper, then trip the breaker to cut the sweeping light cones.",
    linksToPuzzle: 'Z24',
  },
  {
    id: 'DOC-24-CABLE',
    zoneId: 'Z24',
    category: 'hardware',
    title: 'E5 備份終端電纜',
    locationHint: 'Z24 配電保險絲室西牆操作台旁取得',
    excerpt: '耐高溫屏蔽跳線電纜；攜帶至 B5 終局追逐長廊末端終端機時，讀條中斷可保留一半進度，不必歸零。',
    excerptEn:
      "Heat-resistant shielded jumper cable; when carried to the terminal at the end of the B5 chase corridor, an interrupted progress bar keeps half its progress instead of resetting to zero.",
    linksToPuzzle: 'Z24',
  },
  {
    id: 'DOC-16-RECIPE',
    zoneId: 'Z16',
    category: 'diary',
    title: '祁薰配藥手記（遮味劑配方）',
    locationHint: 'B4 配藥間不鏽鋼操作台攤開筆記本',
    excerpt: '遮味劑穩定配比：A 液三匙、B 液兩匙、C 液一滴，依序滴入攪拌錐；液色轉淡綠即可送回霧機，霧區續航由 8 秒增至 12 秒。',
    excerptEn:
      "Stable maskant ratio: three spoonfuls of liquid A, two spoonfuls of liquid B, one drop of C, added into the mixing cone in order; once the liquid turns pale green it can be returned to the fog machine, extending the fog zone from 8 to 12 seconds.",
    linksToPuzzle: 'Z26',
  },
  {
    id: 'DOC-25-SCENTMAP',
    zoneId: 'Z25',
    category: 'note',
    title: '籠區通風分佈草圖',
    locationHint: 'Z25 動物實驗籠區西牆除臭架上方',
    excerpt: '中央籠道已封死；先於左側支路點燃除臭香爐壓制氣味，再啟動右側通風霧機，方可開啟東牆原料架鎖扣。',
    excerptEn:
      "The middle cage passage is walled off; first light the deodorizing censer on the left branch to suppress the scent, then start the right-branch ventilation fogger, and only then can the raw-material rack latch on the east wall be opened.",
    linksToPuzzle: 'Z25',
  },
  {
    id: 'DOC-27-MANUAL',
    zoneId: 'Z27',
    category: 'note',
    title: '液壓蓄壓齒輪操作圖',
    locationHint: 'Z27 閘門備用機械室工具箱上蓋',
    excerpt: '依序拉下「下位→中位→上位」三根蓄壓拉桿對齊白刻線，齒輪咬合蓄壓後可縮短核心艙閘門讀條並放寬僵直容錯。',
    excerptEn:
      "Pull the three accumulator levers — lower → middle → upper — in order to align with the white index marks; once the gears mesh and charge up, the core chamber gate progress bar shortens and the stagger tolerance widens.",
    linksToPuzzle: 'Z27',
  },
  {
    id: 'DOC-28-MANUSCRIPT',
    zoneId: 'Z28',
    category: 'last_words',
    title: '早期本體計畫手稿與舊通行證',
    locationHint: 'Z28 櫃台後夾層銅鎖暗格解鎖後取得',
    excerpt: '實驗室共分六層、對應四種感官剝離測試；唯有五週目進入鏡之迴廊盡頭，依序喚醒「聽→看→聞→觸」，方能開啟真結局通道。',
    excerptEn:
      "The laboratory is split into six levels, matching four sensory deprivation tests; only in the fifth loop, at the end of the mirror corridor, can the hear → see → smell → touch sequence be awakened in order to open the true-ending passage.",
    linksToPuzzle: 'Z29',
  },
  {
    id: 'DOC-20-LASTWORDS',
    zoneId: 'Z20',
    category: 'last_words',
    title: '八角終室石台殘箋',
    locationHint: 'Z20 終局房中央石台旁小几',
    excerpt: '每一輪重置都會拉長走廊並倍增空間；若你聽見鏡中腳步不再同步，請回頭尋找四座感官石雕的基座按壓盤。',
    excerptEn:
      "Every reset lengthens the corridor and multiplies the space; if you hear the footsteps in the mirror fall out of sync, turn back and find the base press pads of the four sensory stone statues.",
    linksToPuzzle: 'Z29',
  },
];

export const CLUE_MAP: Record<string, ClueDocumentSpec> = Object.fromEntries(
  CLUE_DOCUMENTS.map((d) => [d.id, d]),
);

export const PUZZLE_DEFINITIONS: Record<PuzzleId, PuzzleDefinition> = {
  Z22: {
    id: 'Z22',
    zoneId: 'Z22',
    title: '鍋爐閥門順序與壓力平衡',
    subtitle: 'B1 鍋爐配管室 · 閥門與壓力表',
    clueSource: '西牆褪色配管圖色帶順序（紅 → 黃 → 綠）與 107 室值班手記。',
    mechanismNote: '依序轉動紅、黃、綠三隻手輪閥門，三只壓力表指針擺入綠弧即可解鎖南牆隔熱門；順序錯誤將噴出白霧並全滅重置。',
    rewardLabel: '解鎖南牆隔熱門支管，連通 Z06 維修井並點亮門縫暖光。',
    linkedTargetZone: 'Z06',
    expectedSequence: ['Z22-valve-red', 'Z22-valve-yellow', 'Z22-valve-green'],
    nodes: [
      { nodeId: 'Z22-valve-red', label: '紅色手輪閥門（一號鍋爐）', type: 'valve', soundCue: 'valve', anim: 'spin' },
      { nodeId: 'Z22-valve-yellow', label: '黃色手輪閥門（二號鍋爐）', type: 'valve', soundCue: 'valve', anim: 'spin' },
      { nodeId: 'Z22-valve-green', label: '綠色手輪閥門（三號鍋爐）', type: 'valve', soundCue: 'valve', anim: 'spin' },
    ],
    clueIds: ['DOC-01-DIARY'],
  },
  Z23: {
    id: 'Z23',
    zoneId: 'Z23',
    title: '封存卷宗年份色條排列',
    subtitle: 'B2 封存卷宗庫 · 抽屜與暗格',
    clueSource: 'Z08 抽屜便箋與本房半開抽屜色條順序（紅 → 藍 → 黃）。',
    mechanismNote: '依序抽出紅、藍、黃色條對應卷宗盒歸入東牆鐵皮暗格三枚凹槽；正確滑入時銅鎖輕響轉暖黃，錯誤則鎖舌彈回。',
    rewardLabel: '取得《第六感封存卷宗》與 E1 密碼紙末段，解鎖 Z07 六位密碼完整順序。',
    linkedEnhancement: 'E1',
    linkedTargetZone: 'Z07',
    expectedSequence: ['Z23-drawer-red', 'Z23-drawer-blue', 'Z23-drawer-yellow'],
    nodes: [
      { nodeId: 'Z23-drawer-red', label: '紅色色條抽屜（早期卷宗）', type: 'drawer', soundCue: 'latch', anim: 'slide' },
      { nodeId: 'Z23-drawer-blue', label: '藍色色條抽屜（中期卷宗）', type: 'drawer', soundCue: 'latch', anim: 'slide' },
      { nodeId: 'Z23-drawer-yellow', label: '黃色色條抽屜（晚期卷宗）', type: 'drawer', soundCue: 'latch', anim: 'slide' },
    ],
    clueIds: ['DOC-08-NOTE', 'DOC-23-DOSSIER'],
  },
  Z24: {
    id: 'Z24',
    zoneId: 'Z24',
    title: '眼球長廊旁路保險絲與跳線',
    subtitle: 'B3 配電保險絲室 · 電路旁路',
    clueSource: '東牆配電迴路色帶與 Z13 監控中心備忘。',
    mechanismNote: '依序換入藍環與黃環兩支額定玻璃保險絲、接回跳線回路並扳上主斷路器；接錯順序將冒煙並觸發扳柄回彈。',
    rewardLabel: 'E2 切斷 Z11 長廊眼球供電熄滅光錐，並同步回收 E5 備份終端電纜。',
    linkedEnhancement: 'E2',
    linkedTargetZone: 'Z11',
    expectedSequence: ['Z24-fuse-alpha', 'Z24-fuse-beta', 'Z24-jumper', 'Z24-breaker-main'],
    nodes: [
      { nodeId: 'Z24-fuse-alpha', label: '一號保險絲座（藍環額定）', type: 'fuse', soundCue: 'fuse', anim: 'press' },
      { nodeId: 'Z24-fuse-beta', label: '二號保險絲座（黃環額定）', type: 'fuse', soundCue: 'fuse', anim: 'press' },
      { nodeId: 'Z24-jumper', label: '中段跳線鉤回路', type: 'switch', soundCue: 'fuse', anim: 'press' },
      { nodeId: 'Z24-breaker-main', label: '主斷路器紅黑扳柄', type: 'lever', soundCue: 'latch', anim: 'spring-back' },
    ],
    clueIds: ['DOC-13-SCHEMATIC', 'DOC-24-CABLE'],
  },
  Z25: {
    id: 'Z25',
    zoneId: 'Z25',
    title: '動物籠道氣味通風支路',
    subtitle: 'B4 動物實驗籠區 · 氣味迷宮',
    clueSource: '西牆氣味分佈草圖（中央支路封死；先左爐壓味、再開右霧機、後啟原料架）。',
    mechanismNote: '先點燃左支路除臭香爐壓制殘味，再啟動右支路地面霧機開啟清澈通道，最後開啟東牆原料架鐵網鎖扣。',
    rewardLabel: '取得高純度遮味劑原料，支援 Z26 秤量調劑室配方混合。',
    linkedEnhancement: 'E3',
    linkedTargetZone: 'Z26',
    expectedSequence: ['Z25-censer-left', 'Z25-fogger-right', 'Z25-rack-latch'],
    nodes: [
      { nodeId: 'Z25-censer-left', label: '左支路除臭香爐開關', type: 'switch', soundCue: 'steam', anim: 'press' },
      { nodeId: 'Z25-fogger-right', label: '右支路通風霧機閥門', type: 'valve', soundCue: 'steam', anim: 'spin' },
      { nodeId: 'Z25-rack-latch', label: '東牆原料儲藏架鎖扣', type: 'drawer', soundCue: 'latch', anim: 'slide' },
    ],
    clueIds: ['DOC-25-SCENTMAP'],
  },
  Z26: {
    id: 'Z26',
    zoneId: 'Z26',
    title: '遮味劑精準配方混合',
    subtitle: 'B4 秤量調劑室 · 量筒與滴定',
    clueSource: 'Z16 祁薰配藥手記（A 三匙 → B 兩匙 → C 一滴）。',
    mechanismNote: '依序加入 A 試劑三次、B 試劑兩次、C 試劑一次；液色由灰轉淡綠並經傳遞窗送回主倉，倒錯則轉褐重置。',
    rewardLabel: 'E3 強化 Z15 地面霧機，霧色轉青白且遮味持續時間由 8 秒延長至 12 秒。',
    linkedEnhancement: 'E3',
    linkedTargetZone: 'Z15',
    expectedSequence: [
      'Z26-reagent-a',
      'Z26-reagent-a',
      'Z26-reagent-a',
      'Z26-reagent-b',
      'Z26-reagent-b',
      'Z26-reagent-c',
    ],
    nodes: [
      { nodeId: 'Z26-reagent-a', label: '試劑瓶 A（每次 1 匙，共需 3 匙）', type: 'valve', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z26-reagent-b', label: '試劑瓶 B（每次 1 匙，共需 2 匙）', type: 'valve', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z26-reagent-c', label: '滴定管 C（精準 1 滴收尾）', type: 'switch', soundCue: 'latch', anim: 'press' },
    ],
    clueIds: ['DOC-16-RECIPE'],
  },
  Z27: {
    id: 'Z27',
    zoneId: 'Z27',
    title: '液壓閘門備用齒輪蓄壓',
    subtitle: 'B5 閘門備用機械室 · 拉桿齒輪',
    clueSource: '東牆拉桿槽白色刻線與機械操作圖（下位 → 中位 → 上位）。',
    mechanismNote: '依序拉動一號（下位）、二號（中位）、三號（上位）黑色紅柄拉桿對齊刻線，三組齒輪咬合轉動且壓力表泛墨綠；錯誤則卡死彈回。',
    rewardLabel: 'E4 核心艙液壓閘門讀條縮短（3s → 2s）、口僵直容錯放寬（3.5s → 4.0s）。',
    linkedEnhancement: 'E4',
    linkedTargetZone: 'Z18',
    expectedSequence: ['Z27-lever-1', 'Z27-lever-2', 'Z27-lever-3'],
    nodes: [
      { nodeId: 'Z27-lever-1', label: '一號蓄壓拉桿（下位刻線）', type: 'lever', soundCue: 'gear', anim: 'spring-back' },
      { nodeId: 'Z27-lever-2', label: '二號蓄壓拉桿（中位刻線）', type: 'lever', soundCue: 'gear', anim: 'spring-back' },
      { nodeId: 'Z27-lever-3', label: '三號蓄壓拉桿（上位刻線）', type: 'lever', soundCue: 'gear', anim: 'spring-back' },
    ],
    clueIds: ['DOC-27-MANUAL'],
  },
  Z28: {
    id: 'Z28',
    zoneId: 'Z28',
    title: '接待夾層三徽章暗格',
    subtitle: 'B0 櫃台後夾層 · 徽章與銅鎖',
    clueSource: '軟木留言牆由左至右三張褪色剪影照片對應三枚徽章。',
    mechanismNote: '依序將圓形、菱形、三角三枚銅徽章壓入對應磨亮凹槽，正確時銅鎖旋轉並彈開暗格。',
    rewardLabel: '取得《早期本體計畫手稿與舊通行證》，揭示五週目四感官順序。',
    linkedTargetZone: 'Z04',
    expectedSequence: ['Z28-badge-left', 'Z28-badge-mid', 'Z28-badge-right'],
    nodes: [
      { nodeId: 'Z28-badge-left', label: '左槽銅徽章（第一張剪影）', type: 'badge', soundCue: 'latch', anim: 'press' },
      { nodeId: 'Z28-badge-mid', label: '中槽銅徽章（第二張剪影）', type: 'badge', soundCue: 'latch', anim: 'press' },
      { nodeId: 'Z28-badge-right', label: '右槽銅徽章（第三張剪影）', type: 'badge', soundCue: 'latch', anim: 'press' },
    ],
    requiresClueIds: ['DOC-04-PASS'],
    clueIds: ['DOC-04-PASS', 'DOC-28-MANUSCRIPT'],
  },
  Z29: {
    id: 'Z29',
    zoneId: 'Z29',
    title: '四感官記憶石雕喚醒順序',
    subtitle: '五週目・記憶雕像室 · 真結局前置',
    clueSource: '鏡廊低語與早期計畫手稿：「聽 → 看 → 聞 → 觸」（耳 → 眼 → 鼻 → 口）。',
    mechanismNote: '依序按壓耳、眼、鼻、口四座 2.5 公尺石雕基座按壓盤，四像逐一泛出白暖光並浮現記憶片段；順序錯誤則全滅重置。',
    rewardLabel: '四像全亮，緩緩開啟盡頭雙開門通往 Z20 真結局終局房。',
    linkedTargetZone: 'Z20',
    expectedSequence: ['Z29-statue-ear', 'Z29-statue-eye', 'Z29-statue-nose', 'Z29-statue-mouth'],
    nodes: [
      { nodeId: 'Z29-statue-ear', label: '耳形石雕基座（聽護）', type: 'statue', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z29-statue-eye', label: '眼形石雕基座（看守）', type: 'statue', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z29-statue-nose', label: '鼻形石雕基座（留霧）', type: 'statue', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z29-statue-mouth', label: '口形石雕基座（留縫）', type: 'statue', soundCue: 'chime', anim: 'press' },
    ],
    requiresClueIds: ['DOC-28-MANUSCRIPT', 'DOC-20-LASTWORDS'],
    clueIds: ['DOC-28-MANUSCRIPT', 'DOC-20-LASTWORDS'],
  },
  Z07_E1: {
    id: 'Z07_E1',
    zoneId: 'Z07',
    title: 'E1 六位合金門密碼鎖（線索分散）',
    subtitle: 'B2 檔案室主廳 · 三處線索聯動',
    clueSource: '分別收集 Z08 抽屜便箋（4-7）、Z09 磁帶標籤（2-0）、Z23 封存卷宗（1-9）。',
    mechanismNote: '依三處線索順序逐段輸入六位密碼；三週目起須嚴格按年份段序鎖定，四週目起須於 20 秒內完成輸入。',
    rewardLabel: '六燈全綠，東牆六位密碼合金門轉盤鬆動，門縫墨綠光增強。',
    linkedEnhancement: 'E1',
    linkedTargetZone: 'Z10',
    expectedSequence: ['Z07-keypad-seg1', 'Z07-keypad-seg2', 'Z07-keypad-seg3'],
    nodes: [
      { nodeId: 'Z07-keypad-seg1', label: '密碼輪盤前段（4-7 · Z08 便箋）', type: 'terminal', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z07-keypad-seg2', label: '密碼輪盤中段（2-0 · Z09 磁帶）', type: 'terminal', soundCue: 'chime', anim: 'press' },
      { nodeId: 'Z07-keypad-seg3', label: '密碼輪盤末段（1-9 · Z23 卷宗）', type: 'terminal', soundCue: 'latch', anim: 'press' },
    ],
    requiresClueIds: ['DOC-08-NOTE', 'DOC-09-TAPE', 'DOC-23-DOSSIER'],
    clueIds: ['DOC-08-NOTE', 'DOC-09-TAPE', 'DOC-23-DOSSIER'],
  },
};

export const PUZZLE_ORDER: PuzzleId[] = [
  'Z22',
  'Z23',
  'Z07_E1',
  'Z24',
  'Z25',
  'Z26',
  'Z27',
  'Z28',
  'Z29',
];

export function getZonePuzzleId(zoneId: ZoneId): PuzzleId | null {
  // Non-string raw ids (corrupt persisted zone, number, null) must not reach
  // the `in` operator, which throws on a non-object left operand.
  if (typeof zoneId !== 'string') return null;
  if (zoneId === 'Z07') return 'Z07_E1';
  if (zoneId in PUZZLE_DEFINITIONS) return zoneId as PuzzleId;
  return null;
}
