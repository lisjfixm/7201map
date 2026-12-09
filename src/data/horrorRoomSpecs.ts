/**
 * Horror-facility room specs extracted from the imported WIP (`3d-neon-street`
 * archive). Only the institutional horror subsystem belongs to this project;
 * the neon street / convenience store / courtyard material in that archive is
 * a separate scheme and was deliberately left out.
 *
 * All six rooms are now built into the v5 engine (Z30 / Z32 from the model
 * pack, Z35 / Z38 / Z40 / Z43 from the horror pack). This file keeps the
 * source dimensions, bilingual prompts and layout notes for reference.
 *
 * Dimensions / eye height / primary Kelvin / FOV mirror the source
 * `horrorSpecs.ts` exactly.
 */

export type HorrorRoomCode = 'Z30' | 'Z32' | 'Z35' | 'Z38' | 'Z40' | 'Z43';

export type HorrorRoomSourceId =
  | 'z30'
  | 'z32'
  | 'z35'
  | 'z38'
  | 'z40'
  | 'z43';

export interface HorrorRoomSpec {
  code: HorrorRoomCode;
  sourceId: HorrorRoomSourceId;
  /** `existing`: built in v5; `pending`: spec staged, builder not yet written. */
  status: 'existing' | 'pending';
  titleCn: string;
  titleEn: string;
  /** X span in meters. */
  width: number;
  /** Z span in meters. */
  depth: number;
  /** Ceiling height in meters. */
  height: number;
  /** Standard eye height (m). */
  eyeHeight: number;
  /** Primary light colour temperature in Kelvin. */
  primaryKelvin: number;
  /** Vertical FOV (deg), calibrated for a 68–72 deg horizontal lens on 16:9. */
  heroVerticalFov: number;
  /** Connectivity / layout hints carried over from the source prose. */
  notes: string[];
  promptCn: string;
  promptEn: string;
}

export const HORROR_ROOM_SPECS: Record<HorrorRoomCode, HorrorRoomSpec> = {
  Z30: {
    code: 'Z30',
    sourceId: 'z30',
    status: 'existing',
    titleCn: '警衛值班崗',
    titleEn: 'Security Guard Booth',
    width: 3.5,
    depth: 3.0,
    height: 2.7,
    eyeHeight: 1.55,
    primaryKelvin: 4200,
    heroVerticalFov: 44,
    notes: [
      'North wall: monitor frames, static snow, blue-white reflection; steel duty bench with register book, desk radio, tin mug, wall clock.',
      'East wall: key cabinet with brass hooks and baton rack with one wooden baton.',
      'South wall: half-open steel door toward the lobby; folding metal chair beside the bench.',
      'West wall: concrete with lower kick-paint band; blurred illegible rota chart in a dark frame.',
      'Floor: worn grey linoleum scuffed at the chair; a dropped flashlight by the cabinet.',
      'Ceiling: enclosed T8 fixture, wall cable conduit, dusty small fan.',
    ],
    promptCn:
      '場景「Z30・警衛值班崗」：低模生存恐怖設施 3.5×3.0×2.7 公尺小型保安值班亭，位於廢棄門廳旁；北牆一排監控螢幕框，畫面為雪花雜訊與昏暗藍白反光，下方鋼製值班桌擺合起登記簿、桌機無線電、錫杯與掛鐘；東牆鑰匙櫃配黃銅小掛鉤與警棍架（一支木警棍）；南牆半開鋼門通往門廳，桌旁摺疊金屬椅；西牆混凝土下段防踢漆帶，暗框釘一幅模糊不可讀值日表；磨舊灰色塑膠地板在椅下磨損，櫃旁掉落手電筒；天花混凝土，一支封閉 T8 燈管、牆面電纜導管與落塵小風扇；單支 4200K 冷白燈管為主光、螢幕微弱藍白溢光，四角壓暗、貼地薄霧、燈束飄塵；無可讀文字、無人物、無血腥、無霓虹。',
    promptEn:
      'A small security guard booth off an abandoned lobby. Interior 3.5 x 3.0 m, 2.7 m ceiling. North wall a bank of surveillance monitor frames, screens showing static snow and a dim blue-white reflection; below them a steel duty bench with an open register book, a desk radio, a tin mug and a wall clock. East wall a key cabinet with small brass hooks and a baton rack with one wooden baton. South wall a half-open steel door toward the lobby, a folding metal chair beside the bench. West wall concrete with a lower kick-paint band, a blurred illegible rota chart pinned in a dark frame. Floor worn grey linoleum scuffed at the chair, a dropped flashlight by the cabinet. Concrete ceiling with one enclosed T8 fixture, a wall cable conduit and a dusty small fan. Lighting: single cold 4200K fluorescent tube over the bench, weak blue-white spill from the monitors, corners crushed dark, thin fog near the floor, dust in the tube beam. No legible text, no people, no gore, no neon.',
  },
  Z32: {
    code: 'Z32',
    sourceId: 'z32',
    status: 'existing',
    titleCn: '公用盥洗浴室',
    titleEn: 'Shared Bathroom',
    width: 6.0,
    depth: 3.5,
    height: 2.7,
    eyeHeight: 1.55,
    primaryKelvin: 4000,
    heroVerticalFov: 44,
    notes: [
      'East wall: three shower stalls separated by half-height tiled partitions, floor-length cloth curtains, one drawn aside.',
      'West wall: row of washbasins with chipped ceramic bowls and dripping taps; long foggy mirror; water marks down the tile.',
      'North wall: drain channel along the base; mop and bucket in the corner; one dropped towel on the floor.',
      'South wall: heavy steel entry door with frosted glass upper panel.',
      'Walls: white tiles yellowed at the edges, mould in grout, rust streaks running down from fixtures; pale grey tile floor damp with standing water; towel and toothbrush near the basins.',
      'Ceiling: two enclosed tubes, one flickering; ventilation grille above the showers.',
    ],
    promptCn:
      '場景「Z32・公用盥洗浴室」：低模生存恐怖設施 6.0×3.5×2.7 公尺宿舍共用浴室；東牆三間淋浴隔間以半高磁磚隔牆分開，布浴簾垂地、其中一幅拉開；西牆一排陶瓷洗手台（瓷盆崩缺、水龍頭滴水），上方長霧面鏡，磁磚留水痕；北牆腳排水溝，角落拖把水桶，地上掉落一條毛巾；南牆厚重鋼製入口門、上部霧面玻璃；白磁磚邊緣泛黃、勾縫長霉斑、器具向下鏽痕流掃；淺灰磁磚地帶積水反光，洗手台旁散落毛巾與牙刷；天花兩支封閉燈管（一支閃爍），淋浴區上方通風柵；單支 4000K 冷光、鏡面暗沉潮濕，低矮水霧、淋浴角落深影；無可讀文字、無人物、無血腥、無霓虹。',
    promptEn:
      'A shared abandoned bathroom in an institutional dormitory. Interior 6.0 x 3.5 m, 2.7 m ceiling. East wall three shower stalls separated by half-height tiled partitions, cloth shower curtains hanging to the floor, one curtain drawn aside. West wall a row of washbasins with chipped ceramic bowls and dripping taps, a long foggy mirror above them, water marks down the tile. North wall a drain channel running along the base, a mop and bucket in the corner, one dropped towel on the floor. South wall a heavy steel entry door with frosted glass upper panel. Walls white tiles yellowed at the edges, mold patches in the grout, rust streaks running downward from fixtures. Floor pale grey tile damp with standing water reflecting the lights, a towel and a toothbrush scattered near the basins. Concrete ceiling with two enclosed tubes, one flickering, a ventilation grille above the showers. Lighting: single cool 4000K tube, mirror surface dull and damp, moisture haze hanging low, shower corners in deep shadow. No legible text, no people, no gore, no neon.',
  },
  Z35: {
    code: 'Z35',
    sourceId: 'z35',
    status: 'existing',
    titleCn: '磁帶存放庫',
    titleEn: 'Tape Archive Room',
    width: 5.0,
    depth: 4.0,
    height: 2.9,
    eyeHeight: 1.55,
    primaryKelvin: 2700,
    heroVerticalFov: 44,
    notes: [
      'Off a monitoring suite. Two rows of dark steel shelving along north and south walls; reel-to-reel tape boxes in muted brown, grey and olive stripes, no writing on the boxes.',
      'Central bench between the rows: repair tape deck, a spool of tape, headphones hanging on the bench edge, dust cloth, label box; loose tape reels and a handwritten note pad on the bench.',
      'West wall: concrete door with a small viewing slot; east wall: embedded narrow hiding cabinet between shelves.',
      'Floor: dark rubber matting curled at edges; ceiling one lagged pipe and a single 2700K amber work lamp over the deck.',
    ],
    promptCn:
      '場景「Z35・磁帶存放庫」：低模生存恐怖設施 5.0×4.0×2.9 公尺窄長檔案室，位於監視套房旁；南北牆兩排深色鋼製書架，架上滿放褐、灰、橄欖色條紋盤式磁帶盒，盒面無字；兩排之間中央工作台上有修復用磁帶機、一卷磁帶、掛在桌沿的耳機、抹布與標籤盒；西牆混凝土門附小觀察槽；東牆書架間嵌入窄身暗櫃；深色橡膠地墊邊緣捲翹，工作台上散落鬆脫磁帶盤與記事本；天花設保溫管路與一支懸掛 2700K 琥珀色工作燈；琥珀桌燈為主光、書架方向一片暗沉墨綠弱補光，走道之間薄霧、燈束裡飄塵；無可讀文字、無人物、無血腥、無霓虹。',
    promptEn:
      'A narrow tape archive room off a monitoring suite. Interior 5.0 x 4.0 m, 2.9 m ceiling. Two rows of dark steel shelving along the north and south walls, shelves filled with reel-to-reel tape boxes in muted brown, grey and olive colour stripes, no writing on the boxes. A repair tape deck on a central bench between the rows, a spool of tape, headphones hanging on the bench edge, a dust cloth and a label box. West wall a concrete door with a small viewing slot; east wall an embedded narrow hiding cabinet between shelves. Floor dark rubber matting curled at edges, loose tape reels and a handwritten note pad on the bench. Concrete ceiling with one lagged pipe and a single 2700K amber work lamp hanging over the deck. Lighting: warm amber bench lamp as the primary source, a weak murky green fill from the shelves, thin fog between the aisle rows, dust in the lamp beam. No legible text, no people, no gore, no neon.',
  },
  Z38: {
    code: 'Z38',
    sourceId: 'z38',
    status: 'existing',
    titleCn: '監視器機房',
    titleEn: 'Video Surveillance Machine Room',
    width: 5.0,
    depth: 4.5,
    height: 2.9,
    eyeHeight: 1.55,
    primaryKelvin: 4000,
    heroVerticalFov: 44,
    notes: [
      'Behind the monitoring centre. North wall: display wall of twelve small monitor screens in dark steel frames; several static snow, a few dim corridor stills; blue-white light spilling onto the bench below.',
      'South wall: row of VTR racks with tape decks, red and green signal lamp columns, overhead cable bundles in a tray.',
      'East wall: duty bed with folded grey blanket, pillow, record board, headphones on a side table; west wall half-open steel door to the monitoring centre, cable raceway, wall extinguisher.',
      'Floor: dark epoxy with yellow-black hazard frame around the bench; loose tape reels and screws scattered; ceiling cable conduits, dim cool ceiling lamp, AC vent.',
    ],
    promptCn:
      '場景「Z38・監視器機房」：低模生存恐怖設施 5.0×4.5×2.9 公尺機房，位於監視中心後方；北牆十二台小螢幕組成顯示牆（黑鋼框），部分雪花雜訊、少數保留昏暗走廊靜態畫面，藍白光灑向下方工作台；南牆一排 VTR 機櫃與磁帶機，紅綠訊號燈柱閃爍，電纜束沿上方線槽鋪設；東牆值班床（灰色摺疊毛毯、枕頭）、記錄板與床邊桌耳機；西牆半開鋼門通往監視中心，設電纜線槽與牆上滅火器；深色環氧地坪，工作台周圍劃黑黃警示框，散落磁帶盤與螺絲；天花電纜導管、一支昏暗冷色頂燈與空調出風口；螢幕藍白為弱補光、桌上 4000K 燈、機櫃訊號燈為小點綴，地面中層薄霧、機櫃間深影；無可讀文字、無人物、無血腥、無霓虹。',
    promptEn:
      'A video surveillance machine room behind the monitoring centre. Interior 5.0 x 4.5 m, 2.9 m ceiling. North wall a display wall of twelve small monitor screens in dark steel frames, several showing static snow, a few holding dim corridor stills, blue-white light spilling onto the bench below. South wall a row of VTR racks with tape decks, signal lamp columns blinking red and green, cable bundles running overhead in a tray. East wall a duty bed with a grey blanket folded, a pillow, a record board and a headphone set on a side table. West wall a half-open steel door toward the monitoring centre, a cable raceway and a wall extinguisher. Floor dark epoxy with a yellow-black hazard frame around the bench, loose tape reels and screws scattered. Concrete ceiling with cable conduits, one dim cool ceiling lamp and an AC vent. Lighting: blue-white ambient from the screens as the weak fill, one 4000K lamp on the bench, rack signal lamps as small accents, medium fog near the floor, deep shadows between racks. No legible text, no people, no gore, no neon.',
  },
  Z40: {
    code: 'Z40',
    sourceId: 'z40',
    status: 'existing',
    titleCn: '標本處理室',
    titleEn: 'Specimen Processing Room',
    width: 4.5,
    depth: 4.0,
    height: 2.9,
    eyeHeight: 1.55,
    primaryKelvin: 4500,
    heroVerticalFov: 44,
    notes: [
      'In the abandoned reagent wing. East wall: row of specimen cabinets with glass doors holding sealed jars of muted silhouettes, no detailed shapes inside.',
      'Central stainless processing bench: analytical tray, brush, latex gloves on a hook, record board, stirring container; west wall trolley with sealed jars and a labelled tool rack, labels blurred and unreadable.',
      'South wall: steel entry door; tiled skirt band with yellowed chemical stains; north wall sink with dripping tap and glassware drying rack.',
      'Floor: pale grey epoxy with darkened chemical spills at the bench; tipped jar beside the cabinet; worn apron on the door; ceiling exhaust hood duct, greenish 4500K hood lamp, extraction fan.',
    ],
    promptCn:
      '場景「Z40・標本處理室」：低模生存恐怖設施 4.5×4.0×2.9 公尺，位於廢棄試劑區翼樓；東牆一排玻璃門標本櫃，內放密封罐、罐中僅見低飽和輪廓、無細節；中央不鏽鋼處理台置分析盤、刷子、鉤上掛乳膠手套、記錄板與攪拌容器；西牆推車載密封罐與標註工具架（標籤模糊不可讀）；南牆鋼製入口門，磁磚裙帶泛黃化學漬；北牆水槽滴水龍頭與玻璃器皿晾架；淺灰環氧地坪，台面周圍化學潑漬變深，櫃旁翻倒一罐，門上掛磨舊圍裙；天花設排煙罩管路、一支 4500K 偏綠排罩燈與抽風機；偏綠排罩燈為主光、液體表面側弱反射，極薄霧、潮濕磁磚牆沒入陰影；無可讀文字、無人物、無血腥、無內臟、無霓虹。',
    promptEn:
      'A specimen processing room in an abandoned reagent wing. Interior 4.5 x 4.0 m, 2.9 m ceiling. East wall a row of specimen cabinets with glass doors holding sealed jars of muted silhouettes, no detailed shapes inside. Central stainless processing bench with an analytical tray, a brush, latex gloves hanging on a hook, a record board and a stirring container. West wall a trolley with sealed jars and a labelled tool rack, the labels blurred and unreadable. South wall a steel entry door, a tiled skirt band with yellowed chemical stains. North wall a sink with a dripping tap and a drying rack for glassware. Floor pale grey epoxy with chemical spills darkened at the bench, a tipped jar beside the cabinet, a worn apron hanging on the door. Concrete ceiling with an exhaust hood duct, one greenish 4500K hood lamp and an extraction fan. Lighting: cool greenish hood lamp as primary, weak side reflection on liquid surfaces, very thin fog, damp tile walls in shadow. No legible text, no people, no gore, no organs, no neon.',
  },
  Z43: {
    code: 'Z43',
    sourceId: 'z43',
    status: 'existing',
    titleCn: '單向玻璃觀察廊',
    titleEn: 'One-Way Glass Observation Corridor',
    width: 3.0,
    depth: 8.0,
    height: 3.4,
    eyeHeight: 1.55,
    primaryKelvin: 4100,
    heroVerticalFov: 44,
    notes: [
      'Curved observation corridor around the core chamber. West wall: continuous dark tinted one-way glass; behind it only a dim undistinguishable dark space; the glass reflects the corridor interior back at the viewer: observation chair, record board on a rail, heavy cloth curtain drawn at one end.',
      'East wall: dark concrete with recessed wall lamp slots, steel handrail following the curve, small record board with graphic marks only, no words.',
      'North end: half-open steel door leading back to the core chamber antechamber; south end: curtained alcove.',
      'Floor: dark polished stone with faint reflections of the wall lamps, scuff marks along the rail; ceiling ring of recessed dim lamps and a cable conduit.',
    ],
    promptCn:
      '場景「Z43・單向玻璃觀察廊」：低模生存恐怖設施 8.0×3.0×3.4 公尺弧形觀察走廊，環繞核心室；西牆連續深色霧面單向玻璃，玻璃後方僅有不可辨暗色空間，玻璃將走廊室內倒影回映給觀看者：觀察椅、扶手欄杆上的記錄板、一端拉攏的厚布簾；東牆深色混凝土內凹壁燈槽，鋼製扶手沿弧延伸，牆上小記錄板僅有圖形記號、無文字；北端半開鋼門通往核心室前廳，南端布簾凹室；深色拋光石材地面隱約反射壁燈，扶手沿線有磨痕；天花一圈內凹昏暗燈與電纜導管；沿廊壁槽燈昏暗，玻璃倒影為房間灰白複本，玻璃後幾乎全黑，薄霧貼地飄動，扶手下方長影；無可讀文字、無人物、無血腥、無霓虹。',
    promptEn:
      'A curved one-way glass observation corridor around the core chamber. Interior 8.0 x 3.0 m, 3.4 m ceiling. West wall a continuous run of dark tinted one-way glass; behind it only a dim undistinguishable dark space, the glass reflecting the corridor interior back at the viewer: an observation chair, a record board on a rail, a heavy cloth curtain drawn at one end. East wall dark concrete with recessed wall lamp slots, a steel handrail following the curve, a small record board mounted on the wall with graphic marks only, no words. North end a half-open steel door leading back to the core chamber antechamber. South end the curtained alcove. Floor dark polished stone with faint reflections of the wall lamps, scuff marks along the rail. Concrete ceiling with a ring of recessed dim lamps and a cable conduit. Lighting: dim wall-slot lamps along the corridor, glass reflection a pale grey duplicate of the room, the space behind glass almost black, medium fog drifting low, long shadows under the rail. No legible text, no people, no gore.',
  },
};

export const HORROR_ROOM_CODES: HorrorRoomCode[] = [
  'Z30',
  'Z32',
  'Z35',
  'Z38',
  'Z40',
  'Z43',
];

/** Rooms staged here but not yet built into the v5 engine. */
export const PENDING_HORROR_ROOM_CODES: HorrorRoomCode[] = HORROR_ROOM_CODES.filter(
  (code) => HORROR_ROOM_SPECS[code].status === 'pending',
);
