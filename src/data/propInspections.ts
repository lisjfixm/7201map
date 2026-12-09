import type { ZoneId } from './laboratoryData';

/**
 * Inspectable small props scattered across the facility (six low-mesh items
 * already built in the 3D layer). This data layer owns the bilingual
 * observation copy and the resolver; hit detection / hover visuals live in
 * the three.js slice.
 *
 * Copy is atmosphere-only: it may echo existing dossier entries and inner
 * monologues, but must not assert character relationships or restate locked
 * dialogue. Inspection records are a pure count and do not feed any puzzle,
 * clue or achievement chain.
 */

export interface PropInspectionSpec {
  id: string;
  zoneId: ZoneId;
  title: string;
  /** 繁中觀察摘要（氛圍向，2–4 句） */
  excerpt: string;
  /** English excerpt, semantically aligned with the Chinese */
  excerptEn: string;
}

export const PROP_INSPECTIONS: PropInspectionSpec[] = [
  {
    id: 'prop-watch-z01',
    zoneId: 'Z01',
    title: '舊懷錶',
    excerpt:
      '銅殼懷錶停在一個看不清的時刻，表蓋內側留著被指腹磨亮的弧痕。秒針卡死在兩道刻度之間，上鏈的紋路早已磨平，彷彿主人曾反覆撥弄它，等到最後也沒有等到那個時間。',
    excerptEn:
      'A brass pocket watch stopped at an hour you cannot make out; the inner cover bears a crescent worn smooth by a thumb. The second hand jams between two marks, the winding ridge worn flat — as if its owner kept turning it, waiting for a time that never came.',
  },
  {
    id: 'prop-notebook-z01',
    zoneId: 'Z01',
    title: '皮面筆記本',
    excerpt:
      '深棕皮面被床沿磨出一層薄光，紙頁邊緣捲起，大半字跡被水汽洇開。僅存的幾行斷句提到走廊的冷光與西側鍋爐間的閥門，語氣像是值班者留下的備忘；翻到最後一頁，署名的位置只剩一條刮痕。',
    excerptEn:
      'The dark-brown leather has rubbed thin where it rests against the bed; page edges curl, most of the ink blurred by damp. A few surviving lines mention the cold light in the corridor and the valves in the west boiler room, like a duty officer’s memo; on the last page, where a name should be, there is only a scratch.',
  },
  {
    id: 'prop-keys-z30',
    zoneId: 'Z30',
    title: '鏽鑰匙串',
    excerpt:
      '一串生鏽的鑰匙掛在值班枱邊，匙圈纏著一截褪色繩頭，齒痕深深淺淺對應著不同房門。多數鑰匙已經對不上眼前的鎖，串上其中一隻小銅牌刻著編號，字邊被摸得發亮，像是有人經常把它拿起來確認。',
    excerptEn:
      'A rusted key ring hangs off the duty counter, tied with a frayed length of faded cord; the uneven teeth once matched different doors. Most no longer fit any lock here; a small brass tag on the ring carries a number, its edge worn bright, as if someone kept picking the ring up to check it.',
  },
  {
    id: 'prop-flashlight-z30',
    zoneId: 'Z30',
    title: '舊手電筒',
    excerpt:
      '塑殼手電筒壓在值班記錄旁，開關鬆動，玻璃燈頭罩著一層薄灰。按亮時燈芯只浮起一團暗黃，電池大概早就洩了鹽；筒身纏過膠帶的位置留有一圈舊黏痕，看得出曾被反覆拆修。',
    excerptEn:
      'A plastic flashlight lies beside the duty log, its switch loose, the glass head filmed with dust. When it clicks on, the bulb only raises a dim amber — the batteries have long leaked. Where tape once wrapped the barrel, an old sticky ring remains, a sign it was taken apart and repaired again and again.',
  },
  {
    id: 'prop-pen-z23',
    zoneId: 'Z23',
    title: '鋼筆',
    excerpt:
      '鋼筆橫在卷宗工作台邊，筆尖磨得偏斜，墨囊早已乾涸。筆桿沒有刻名，僅在尾端留著一圈細環裝飾；沾過墨的指紋落在旁邊的檔案盒上，洇開的墨點像一串沒有寫完的數字。',
    excerptEn:
      'A fountain pen lies across the archive workbench, its nib worn at an angle, the ink cartridge long dry. The barrel bears no name, only a thin ring near the tail; ink-stained fingerprints rest on a nearby file box, smudged dots like a string of unfinished digits.',
  },
  {
    id: 'prop-lighter-z23',
    zoneId: 'Z23',
    title: '黃銅打火機',
    excerpt:
      '黃銅打火機蹲在工作台角落，蓋子彈簧半鬆，輪齒磨鈍。搓動時只迸出一點星火，沒有燃油的味道；機身被指紋與汗漬包出一層暗色包漿，表面幾道淺刮痕，像是在漫長等待中被人握了又握。',
    excerptEn:
      'A brass lighter sits in the workbench corner, its lid spring half slack, the flint wheel dulled. Flicking it only sends up a spark, with no smell of fuel; fingerprints and sweat have left a dark patina on the body, a few light scratches where it was gripped again and again during a long wait.',
  },
];

/** Fixed inspection total shown on the card header (n / 6). */
export const INSPECTION_PROP_TOTAL = PROP_INSPECTIONS.length;

/** Resolve an inspection spec by prop id; returns null for unknown ids. */
export function getPropInspection(id: string): PropInspectionSpec | null {
  if (typeof id !== 'string' || !id) return null;
  return PROP_INSPECTIONS.find((spec) => spec.id === id) ?? null;
}
