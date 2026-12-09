import type { ZoneId } from './laboratoryData';

/**
 * Inspection cards for the four procedural zone aberrations (muwen /
 * gongzhan / qixun / luoyu). This data layer owns the bilingual atmosphere
 * copy and the resolver; hit detection, hover labels and click-to-open live
 * in the three.js slice, fully separated from the pocket-prop inspection chain.
 *
 * Copy describes appearance and ambience only: it must not assert any
 * relationship to the protagonist, mirror self, or any named character, and
 * must not restate locked dialogue or dossier conclusions. Inspection records
 * are a pure session count and feed no puzzle, clue or achievement chain.
 */

export type CreatureKind = 'muwen' | 'gongzhan' | 'qixun' | 'luoyu';

export interface CreatureInspectionSpec {
  id: string;
  zoneId: ZoneId;
  title: string;
  /** 繁中觀察摘要（氛圍向，2–3 句） */
  excerpt: string;
  /** English excerpt, semantically aligned with the Chinese */
  excerptEn: string;
  kind: CreatureKind;
}

export const CREATURE_INSPECTIONS: CreatureInspectionSpec[] = [
  {
    id: 'creature-muwen',
    zoneId: 'Z07',
    title: '耳穆聞',
    kind: 'muwen',
    excerpt:
      '軀幹偏向檔案室西角的濃影，一對長而薄的耳殼貼著肩線垂落，邊緣被冷白燈光削出近乎透明的輪廓。牠幾乎不移動，只隨呼吸輕微起伏；殘響在滿室卷宗之間晃動，像有什麼正在細聽四周的靜寂。',
    excerptEn:
      'Its body leans into the deep shadow of the archive hall’s west corner, a pair of long thin ear shells hanging along the shoulder line, their edges cut nearly translucent by the cold white light. It barely moves, rising and falling only with its breath; faint echoes drift between the file cabinets, as if something were listening closely to the silence around it.',
  },
  {
    id: 'creature-gongzhan',
    zoneId: 'Z11',
    title: '眼龔瞻',
    kind: 'gongzhan',
    excerpt:
      '單一顆渾圓眼球嵌在長廊南側的暗龕裡，白鞏膜沾著一層薄灰，瞳孔隨掃掠的藍白光錐緩慢游移。眼週圍的皮膚縮成乾繃的褶紋，沒有可辨的肢體動作；燈影掠過時，表面會浮起一層濕亮的反光，彷彿正盯著長廊盡頭。',
    excerptEn:
      'A single round eye sits in the dark alcove on the corridor’s south side, its sclera filmed with a thin layer of dust, the pupil drifting slowly under the sweeping blue-white light cone. The skin around it contracts into tight dry folds, with no discernible limb movement; when light crosses the surface, a damp sheen rises there, as if it were staring toward the far end of the corridor.',
  },
  {
    id: 'creature-qixun',
    zoneId: 'Z15',
    title: '鼻祁薰',
    kind: 'qixun',
    excerpt:
      '身形縮在試劑倉西後角的貨架縫隙間，一個隆起的鼻狀結構朝前探出，翼片在冷凝霧氣裡微微翕動。霧層沿腳邊緩緩流動，把低矮的輪廓磨得發軟；牠時而停住，像在分辨空氣中某種沉悶而潮濕的氣味。',
    excerptEn:
      'The figure huddles in a shelf gap at the west rear corner of the reagent store, a raised nose-like structure jutting forward, its nostrils flaring faintly in the cold condensation mist. The vapour drifts slowly along the floor, softening the low outline; it pauses now and then, as if sorting some dull, damp scent in the air.',
  },
  {
    id: 'creature-luoyu',
    zoneId: 'Z18',
    title: '口駱飫',
    kind: 'luoyu',
    excerpt:
      '牠貼著核心艙西南側的牆影站立，一道裂開的口狀縫隙沿胸腹拉長，邊緣皮膜在暗紅光下泛著暗啞的光。周圍散著舊推床與碎裂儀表的輪廓，地面薄霧從腳邊漫過；縫隙隨呼吸輕輕張合，始終沒有發出聲音。',
    excerptEn:
      'It stands against the southwest wall shadow of the core chamber, a split mouth-like slit stretched along the chest and belly, its membrane edges carrying a dull sheen in the dim red light. Scattered outlines of an old stretcher and shattered instruments rest nearby, a thin floor fog drifting past its feet; the slit opens and closes softly with each breath, never making a sound.',
  },
];

/** Fixed inspection total shown on the creature card header (n / 4). */
export const INSPECTION_CREATURE_TOTAL = CREATURE_INSPECTIONS.length;

/** Resolve an inspection spec by creature id; returns null for unknown / empty ids. */
export function getCreatureInspection(id: string): CreatureInspectionSpec | null {
  if (typeof id !== 'string' || !id) return null;
  return CREATURE_INSPECTIONS.find((spec) => spec.id === id) ?? null;
}
