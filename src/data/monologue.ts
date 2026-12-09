import type { ZoneId } from './laboratoryData';

/**
 * Inner-monologue (內白) subtitle lines.
 *
 * This layer is subtitle-only: the cut voice track was dropped, so each line
 * carries just the bilingual text. Caption follows the save's `gameLang`, and
 * one-shot lines are deduped through `heardMonologues` in the save state.
 */

export type MonologueTrigger =
  | 'wake'
  | 'enter_zone'
  | 'pickup_clue'
  | 'cassette_ended'
  | 'chase'
  | 'hide'
  | 'loop_wake'
  | 'puzzle_fail'
  | 'puzzle_solved';

export interface MonologueLine {
  id: string;
  trigger: MonologueTrigger;
  /** Zone this line belongs to, or 'any' for state-triggered reactions. */
  zone: ZoneId | 'any';
  cn: string;
  en: string;
  /** Show only once per save; repeatable reaction lines stay false. */
  once: boolean;
  /** On-screen duration in seconds. */
  durationSec: number;
}

export const MONOLOGUES: MonologueLine[] = [
  {
    id: 'mono_01_wake_z01',
    trigger: 'wake',
    zone: 'Z01',
    cn: '……我在哪？這張床不是我的。至少，我記得不是。',
    en: "...Where am I? This bed isn't mine. At least, I don't remember it being mine.",
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_02_corridor_z02',
    trigger: 'enter_zone',
    zone: 'Z02',
    cn: '門一間排過去，沒有一扇看得見外面。',
    en: 'Door after door. None of them looks out.',
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_03_lobby_z04',
    trigger: 'enter_zone',
    zone: 'Z04',
    cn: '門都焊死了。不是防外面的人，是不讓我們出去。',
    en: "All the doors are welded shut. Not to keep people out — to keep us in.",
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_04_listening_z09',
    trigger: 'enter_zone',
    zone: 'Z09',
    cn: '這些磁帶轉了多少年？錄下它們的人，大概早就不在了。',
    en: 'How long have these reels been turning? The people who recorded them are probably gone already.',
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_05_mail_z31',
    trigger: 'enter_zone',
    zone: 'Z31',
    cn: '信件全都拆過了。收件人名字，一個都認不得。',
    en: "Every letter's been opened. I don't recognize a single name.",
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_06_bath_z32',
    trigger: 'enter_zone',
    zone: 'Z32',
    cn: '鏡子霧成一片。也好，我現在不太想看清自己。',
    en: "The mirror's fogged over. Fine — I don't really want to see myself right now.",
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_07_clue',
    trigger: 'pickup_clue',
    zone: 'any',
    cn: '紙上的字我看得懂，為什麼我不記得自己學過？',
    en: "I can read the words. Why don't I remember learning how?",
    once: false,
    durationSec: 4.0,
  },
  {
    id: 'mono_08_after_tape',
    trigger: 'cassette_ended',
    zone: 'Z30',
    cn: '副本……他說的副本，是我？',
    en: 'Copy... Is that what he calls me?',
    once: true,
    durationSec: 4.0,
  },
  {
    id: 'mono_09_chase',
    trigger: 'chase',
    zone: 'any',
    cn: '別跑——卡帶說過，別跑。可是我的腿停不下來。',
    en: "Don't run — the tape said don't run. But my legs won't stop.",
    once: false,
    durationSec: 3.5,
  },
  {
    id: 'mono_10_hide',
    trigger: 'hide',
    zone: 'any',
    cn: '……別出聲。等它走過去。',
    en: "...Don't make a sound. Let it pass.",
    once: false,
    durationSec: 4.0,
  },
  {
    id: 'mono_11_loop2_wake',
    trigger: 'loop_wake',
    zone: 'Z01',
    cn: '這個房間……我走過。不對，我做過同一個夢。',
    en: "This room... I've walked it before. No — I've had the same dream.",
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_12_octagon_z20',
    trigger: 'enter_zone',
    zone: 'Z20',
    cn: '角落那個人……為什麼我覺得她應該認識我？',
    en: 'The person in the corner... Why do I feel she should know me?',
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_13_mirror_z21',
    trigger: 'enter_zone',
    zone: 'Z21',
    cn: '鏡子裡的人，動得比我慢了半拍。',
    en: 'The person in the mirror moves half a beat behind me.',
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_14_puzzle_fail',
    trigger: 'puzzle_fail',
    zone: 'any',
    cn: '不對，順序錯了。冷靜，再看一次。',
    en: 'Wrong order. Keep calm and look again.',
    once: false,
    durationSec: 4.0,
  },
  {
    id: 'mono_15_puzzle_solved',
    trigger: 'puzzle_solved',
    zone: 'any',
    cn: '……打開了。先別高興，這只是一道門。',
    en: "...It's open. Don't celebrate yet — it's only one door.",
    once: false,
    durationSec: 4.5,
  },
  {
    id: 'mono_16_tape_archive_z35',
    trigger: 'enter_zone',
    zone: 'Z35',
    cn: '滿牆磁帶盒，標籤都被人刮掉了。不想讓我們聽出順序。',
    en: "Tape boxes line the walls; the labels have all been scraped off. They don't want us to tell the order.",
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_17_machine_room_z38',
    trigger: 'enter_zone',
    zone: 'Z38',
    cn: '這些螢幕還在錄。鏡頭後面那間房，有人在看嗎？',
    en: "These screens are still recording. Is anyone watching from the room behind the cameras?",
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_18_specimen_z40',
    trigger: 'enter_zone',
    zone: 'Z40',
    cn: '罐子裡的東西看不清，最好是我看不清楚。',
    en: "Whatever's in the jars won't come into focus. Better that way.",
    once: true,
    durationSec: 4.5,
  },
  {
    id: 'mono_19_observation_z43',
    trigger: 'enter_zone',
    zone: 'Z43',
    cn: '玻璃那邊黑漆漆的。可倒影裡，除了我，好像還站著別人。',
    en: "It's pitch black behind the glass. But in the reflection, someone else seems to stand beside me.",
    once: true,
    durationSec: 5.0,
  },
  {
    id: 'mono_20_vault_z23',
    trigger: 'enter_zone',
    zone: 'Z23',
    cn: '封存的卷宗……連抽屜都編了號，卻沒有一份寫著名字。',
    en: "Sealed dossiers... the drawers are numbered, but none of them carries a name.",
    once: true,
    durationSec: 4.5,
  },
];

/** Resolve the line for a trigger + zone, or null when none matches. */
export function findMonologue(
  trigger: MonologueTrigger,
  zone: ZoneId | 'any',
): MonologueLine | null {
  return (
    MONOLOGUES.find(
      (line) => line.trigger === trigger && (line.zone === 'any' || line.zone === zone),
    ) ?? null
  );
}

/**
 * Pure dispatch gate (mirrors the App-side `triggerMonologue` check): one-shot
 * (`once`) lines play only when they are not already in the heard list;
 * repeatable reactions always play, no matter what the heard list carries.
 */
export function shouldPlayMonologue(
  line: MonologueLine | null | undefined,
  heardIds: readonly string[] | null | undefined,
): boolean {
  if (line === null || typeof line !== 'object' || typeof line.once !== 'boolean') return false;
  if (!line.once) return true;
  const heard = Array.isArray(heardIds) ? heardIds : [];
  return !heard.includes(line.id);
}

/**
 * Ids eligible for the persisted heard list: once-flagged lines only. Repeatable
 * reaction lines must never be recorded, so they stay replayable every trigger.
 * A non-array source degrades to an empty list instead of throwing.
 */
export function recordedMonologueIds(lines: readonly MonologueLine[]): string[] {
  if (!Array.isArray(lines)) return [];
  return lines.filter((line) => line.once).map((line) => line.id);
}
