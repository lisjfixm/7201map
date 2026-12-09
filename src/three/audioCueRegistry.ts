/**
 * Pure audio-cue correspondence registry for interaction feedback.
 *
 * This layer only documents and validates how each gameplay event routes to an
 * audio channel: the procedural puzzle cue, the door / cabinet / flashlight
 * wrappers, the footstep scheduler, the BGM state bed, or a one-shot sting.
 * It holds no Web Audio context, no synth parameter semantics and no audio
 * asset names; the actual synthesis lives in `soundEffects.ts`, `footstepSystem.ts`
 * and `bgmManager.ts`.
 *
 * Every {@link SoundCueType} and every {@link BgmState} must appear in the
 * registry so a new cue or state cannot be added without a documented route.
 */

import type { SoundCueType } from '../data/puzzleData';
import type { BgmState } from './bgmManager';

/** Gameplay events that carry an audible (or intentionally silent) feedback route. */
export type InteractionAudioEvent =
  | 'clue_pickup'
  | 'puzzle_step'
  | 'puzzle_solved'
  | 'puzzle_error'
  | 'puzzle_already_solved'
  | 'puzzle_locked'
  | 'door_toggle'
  | 'door_portal'
  | 'cabinet_open'
  | 'cabinet_close'
  | 'flashlight_on'
  | 'flashlight_off'
  | 'cassette_play'
  | 'cassette_stop'
  | 'footstep'
  | 'bgm_exploration'
  | 'bgm_stealth'
  | 'bgm_suspicion'
  | 'bgm_chase'
  | 'sting_death'
  | 'sting_true_ending';

/** Audio channel an event routes through. `silent` means no SFX/BGM change. */
export type AudioRouteKind =
  | 'puzzle_cue'
  | 'door_cue'
  | 'cabinet_cue'
  | 'flashlight_cue'
  | 'footstep'
  | 'bgm_bed'
  | 'sting'
  | 'silent';

export type StingKind = 'death' | 'trueEnding';

/** Resolved route for one event; optional fields narrow to the concrete channel. */
export interface AudioRoute {
  kind: AudioRouteKind;
  /** Procedural puzzle cue, when the route is a puzzle cue. */
  cue: SoundCueType | null;
  /** BGM bed state, when the route is a state bed override. */
  bgmState: BgmState | null;
  /** One-shot sting kind, when the route is a sting. */
  sting: StingKind | null;
  /** True when the route should render the error / failure cue variant. */
  error: boolean;
}

interface RouteEntry {
  kind: AudioRouteKind;
  bgmState?: BgmState;
  sting?: StingKind;
  error?: boolean;
}

const ROUTES: Readonly<Record<InteractionAudioEvent, RouteEntry>> = {
  clue_pickup: { kind: 'puzzle_cue' },
  puzzle_step: { kind: 'puzzle_cue' },
  puzzle_solved: { kind: 'puzzle_cue' },
  puzzle_error: { kind: 'puzzle_cue', error: true },
  puzzle_already_solved: { kind: 'puzzle_cue' },
  puzzle_locked: { kind: 'puzzle_cue', error: true },
  door_toggle: { kind: 'door_cue' },
  door_portal: { kind: 'door_cue' },
  cabinet_open: { kind: 'cabinet_cue' },
  cabinet_close: { kind: 'cabinet_cue' },
  flashlight_on: { kind: 'flashlight_cue' },
  flashlight_off: { kind: 'flashlight_cue' },
  cassette_play: { kind: 'flashlight_cue' },
  cassette_stop: { kind: 'flashlight_cue' },
  footstep: { kind: 'footstep' },
  bgm_exploration: { kind: 'bgm_bed', bgmState: 'exploration' },
  bgm_stealth: { kind: 'bgm_bed', bgmState: 'stealth' },
  bgm_suspicion: { kind: 'bgm_bed', bgmState: 'suspicion' },
  bgm_chase: { kind: 'bgm_bed', bgmState: 'chase' },
  sting_death: { kind: 'sting', sting: 'death' },
  sting_true_ending: { kind: 'sting', sting: 'trueEnding' },
};

/** Resolve the documented route for an interaction event. Unknown events degrade to `silent`. */
export function routeForEvent(event: unknown): AudioRoute {
  const entry = typeof event === 'string' ? ROUTES[event as InteractionAudioEvent] : undefined;
  if (!entry) return { kind: 'silent', cue: null, bgmState: null, sting: null, error: false };
  return {
    kind: entry.kind,
    cue: null,
    bgmState: entry.bgmState ?? null,
    sting: entry.sting ?? null,
    error: entry.error ?? false,
  };
}

/** Puzzle interaction outcomes produced by `interactWithPuzzleNode`. */
export type PuzzleOutcome =
  | 'step'
  | 'solved'
  | 'error'
  | 'already_solved'
  | 'clue_collected'
  | 'locked';

/** Map an engine outcome onto its interaction event (clue pickup excluded; that route is its own event). */
export function eventForOutcome(outcome: PuzzleOutcome): InteractionAudioEvent {
  switch (outcome) {
    case 'solved':
      return 'puzzle_solved';
    case 'error':
      return 'puzzle_error';
    case 'already_solved':
      return 'puzzle_already_solved';
    case 'locked':
      return 'puzzle_locked';
    case 'clue_collected':
      return 'clue_pickup';
    case 'step':
    default:
      return 'puzzle_step';
  }
}

/** True when the outcome plays the error / failure cue variant. */
export function isErrorOutcome(outcome: unknown): boolean {
  return outcome === 'error' || outcome === 'locked';
}

/**
 * Resolve the puzzle-cue route for an outcome. The concrete procedural cue
 * comes from the puzzle definition; this helper attaches the error flag and
 * channel documented in the registry without changing synth parameters.
 */
export function routeForPuzzleOutcome(outcome: PuzzleOutcome, cue: SoundCueType): AudioRoute {
  const route = routeForEvent(eventForOutcome(outcome));
  return { ...route, cue };
}

/** Inputs that derive the active BGM bed state in the play loop. */
export interface BgmStateInput {
  /** Player is holding the virtual / keyboard sprint. */
  sprintLocked: boolean;
  /** Current zone is a dedicated chase corridor (Z19). */
  zoneIsChase: boolean;
  /** Player is crouching / stealth-walking. */
  crouching: boolean;
  /** E1 four-loop countdown is active. */
  countdownActive: boolean;
}

/**
 * Derive the BGM bed state from real player inputs. Mirrors the App loop
 * override order: chase > stealth > suspicion > exploration. Pure and free of
 * module state, so the precedence can be exercised headless.
 */
export function deriveBgmState(input: BgmStateInput): BgmState {
  if (input.sprintLocked || input.zoneIsChase) return 'chase';
  if (input.crouching) return 'stealth';
  if (input.countdownActive) return 'suspicion';
  return 'exploration';
}

/** Every documented interaction event (registry coverage guard for tests). */
export const ALL_AUDIO_EVENTS: readonly InteractionAudioEvent[] = Object.keys(
  ROUTES,
) as readonly InteractionAudioEvent[];
