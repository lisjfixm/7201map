import type { SoundCueType } from '../data/puzzleData';
import {
  synthesizeFootstepParams,
  type FootstepSynthParams,
} from './footstepSystem';

let sharedAudioCtx: AudioContext | null = null;

/** Master SFX volume multiplier (0..1); cassette tape playback is handled separately. */
let sfxVolume = 1;

/** Current SFX master volume (0..1), exposed for tests / settings sync. */
export function getSfxVolume(): number {
  return sfxVolume;
}

export function setSfxVolume(v: number): void {
  const next = typeof v === 'number' && Number.isFinite(v) ? v : 1;
  sfxVolume = Math.max(0, Math.min(1, next));
}

// Shared white-noise buffers reused across footstep cues to avoid allocating a fresh
// AudioBuffer on every step. Regenerated only when the sampleRate changes.
let cachedNoise: { sampleRate: number; normal: AudioBuffer; water: AudioBuffer } | null = null;

function getNoiseBuffers(ctx: AudioContext): { normal: AudioBuffer; water: AudioBuffer } {
  if (cachedNoise && cachedNoise.sampleRate === ctx.sampleRate) return cachedNoise;
  const len = Math.max(512, Math.floor(ctx.sampleRate * 0.25));
  const normal = ctx.createBuffer(1, len, ctx.sampleRate);
  const water = ctx.createBuffer(1, len, ctx.sampleRate);
  const n = normal.getChannelData(0);
  const w = water.getChannelData(0);
  for (let i = 0; i < len; i++) {
    n[i] = Math.random() * 2 - 1;
    // Water bursts carry a subtle rippled amplitude signature baked once
    w[i] = (Math.random() * 2 - 1) * (0.65 + 0.35 * Math.sin(i * 0.045));
  }
  cachedNoise = { sampleRate: ctx.sampleRate, normal, water };
  return cachedNoise;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Procedural Web Audio synthesizer for mechanical puzzle cues (valve water-hammer, brass latch,
 * steam hiss, heavy iron gear clunk, electrical fuse snap, subtle stone chime). Zero external files.
 */
export function playPuzzleSoundCue(cue: SoundCueType, isError = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.14 * sfxVolume, now);
  master.connect(ctx.destination);

  if (cue === 'steam') {
    const bufferSize = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isError ? 1850 : 1200, now);
    filter.Q.setValueAtTime(1.4, now);
    noise.connect(filter);
    filter.connect(master);
    noise.start(now);
    return;
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(master);

  if (cue === 'valve') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isError ? 130 : 195, now);
    osc.frequency.exponentialRampToValueAtTime(isError ? 72 : 115, now + 0.24);
    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (cue === 'latch') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(isError ? 160 : 520, now);
    osc.frequency.setValueAtTime(isError ? 110 : 780, now + 0.055);
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.18);
  } else if (cue === 'gear') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isError ? 95 : 145, now);
    osc.frequency.linearRampToValueAtTime(isError ? 62 : 185, now + 0.22);
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);
    osc.start(now);
    osc.stop(now + 0.28);
  } else if (cue === 'fuse') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isError ? 240 : 640, now);
    osc.frequency.exponentialRampToValueAtTime(isError ? 85 : 320, now + 0.12);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.16);
  } else {
    // 'chime' — resonant stone/glass harmonic
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isError ? 220 : 587.33, now);
    osc.frequency.exponentialRampToValueAtTime(isError ? 165 : 880, now + 0.32);
    gain.gain.setValueAtTime(0.75, now);
    gain.gain.exponentialRampToValueAtTime(0.008, now + 0.42);
    osc.start(now);
    osc.stop(now + 0.45);
  }
}

/**
 * Multi-layer procedural Web Audio synthesizer for randomized footsteps calibrated to
 * surface acoustics (concrete, tile, metal grating, water puddle, hollow wood, rubber)
 * and player movement velocity.
 */
export function playSurfaceFootstep(params: FootstepSynthParams): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(params.gain * sfxVolume, now);
  master.connect(ctx.destination);

  // Layer 1: Low-end heel impact thump
  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = params.surface === 'wood' ? 'sine' : 'triangle';
  thump.frequency.setValueAtTime(params.thumpFreqStart, now);
  thump.frequency.exponentialRampToValueAtTime(params.thumpFreqEnd, now + params.thumpDuration);
  thumpGain.gain.setValueAtTime(params.surface === 'water' ? 0.55 : 0.85, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.004, now + params.thumpDuration + 0.015);
  thump.connect(thumpGain);
  thumpGain.connect(master);
  thump.start(now);
  thump.stop(now + params.thumpDuration + 0.025);

  // Layer 2: Surface-shaped filtered noise burst (grit scuff / tile click / water splash)
  // Shared cached noise buffer; amplitude decay is carried by the gain envelope below.
  const noiseBuffers = getNoiseBuffers(ctx);
  const noiseBuf = params.surface === 'water' ? noiseBuffers.water : noiseBuffers.normal;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;

  const filter = ctx.createBiquadFilter();
  filter.type = params.surface === 'rubber' ? 'lowpass' : 'bandpass';
  filter.frequency.setValueAtTime(params.filterFreq, now);
  if (params.surface === 'water') {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(420, params.filterFreq * 0.45),
      now + params.scuffDuration,
    );
  }
  filter.Q.setValueAtTime(params.filterQ, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(params.surface === 'water' ? 0.95 : 0.72, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.005, now + params.scuffDuration);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(now);

  // Layer 3: Surface signature accent (metallic ring, hollow wood body, crisp tile click, wet droplet)
  if (params.accentGain > 0.05) {
    const accent = ctx.createOscillator();
    const accentGain = ctx.createGain();
    if (params.surface === 'metal') {
      accent.type = 'sawtooth';
      accent.frequency.setValueAtTime(params.accentFreq, now);
      accent.frequency.exponentialRampToValueAtTime(params.accentFreq * 0.84, now + params.accentDecay);
      const metalFilter = ctx.createBiquadFilter();
      metalFilter.type = 'bandpass';
      metalFilter.frequency.setValueAtTime(params.accentFreq * 1.8, now);
      metalFilter.Q.setValueAtTime(5.2, now);
      accentGain.gain.setValueAtTime(params.accentGain * 0.55, now);
      accentGain.gain.exponentialRampToValueAtTime(0.004, now + params.accentDecay);
      accent.connect(metalFilter);
      metalFilter.connect(accentGain);
      accentGain.connect(master);
    } else if (params.surface === 'water') {
      accent.type = 'sine';
      accent.frequency.setValueAtTime(params.accentFreq * 0.65, now + 0.015);
      accent.frequency.exponentialRampToValueAtTime(params.accentFreq * 1.35, now + params.accentDecay);
      accentGain.gain.setValueAtTime(0.001, now);
      accentGain.gain.linearRampToValueAtTime(params.accentGain * 0.35, now + 0.025);
      accentGain.gain.exponentialRampToValueAtTime(0.004, now + params.accentDecay);
      accent.connect(accentGain);
      accentGain.connect(master);
    } else {
      accent.type = params.surface === 'tile' ? 'triangle' : 'sine';
      accent.frequency.setValueAtTime(params.accentFreq, now);
      accent.frequency.exponentialRampToValueAtTime(
        Math.max(60, params.accentFreq * 0.62),
        now + params.accentDecay,
      );
      accentGain.gain.setValueAtTime(params.accentGain * 0.45, now);
      accentGain.gain.exponentialRampToValueAtTime(0.004, now + params.accentDecay);
      accent.connect(accentGain);
      accentGain.connect(master);
    }
    accent.start(now);
    accent.stop(now + params.accentDecay + 0.02);
  }
}

/** Backward-compatible footstep cue wrapper */
export function playFootstepCue(crouching: boolean, sprinting: boolean): void {
  const params = synthesizeFootstepParams({
    speed: crouching ? 1.45 : sprinting ? 3.8 : 2.45,
    surface: 'concrete',
    crouching,
    sprinting,
    stepIndex: Math.floor(Math.random() * 2),
  });
  playSurfaceFootstep(params);
}

/** Tactile mechanical flashlight toggle switch click */
export function playFlashlightClick(turningOn: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(turningOn ? 1150 : 820, now);
  osc.frequency.exponentialRampToValueAtTime(turningOn ? 1680 : 480, now + 0.028);
  gain.gain.setValueAtTime(0.08 * sfxVolume, now);
  gain.gain.exponentialRampToValueAtTime(0.002, now + 0.036);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

/** Heavy steel/wooden door latch & swing cue when entering a connected zone */
export function playDoorTransitionCue(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.13 * sfxVolume, now);
  master.connect(ctx.destination);

  // Metallic handle latch
  const latch = ctx.createOscillator();
  const latchGain = ctx.createGain();
  latch.type = 'square';
  latch.frequency.setValueAtTime(340, now);
  latch.frequency.setValueAtTime(210, now + 0.045);
  latchGain.gain.setValueAtTime(0.45, now);
  latchGain.gain.exponentialRampToValueAtTime(0.008, now + 0.11);
  latch.connect(latchGain);
  latchGain.connect(master);
  latch.start(now);
  latch.stop(now + 0.12);

  // Low heavy door swing thud
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(118, now + 0.09);
  thud.frequency.exponentialRampToValueAtTime(48, now + 0.34);
  thudGain.gain.setValueAtTime(0.001, now);
  thudGain.gain.linearRampToValueAtTime(0.7, now + 0.11);
  thudGain.gain.exponentialRampToValueAtTime(0.008, now + 0.36);
  thud.connect(thudGain);
  thudGain.connect(master);
  thud.start(now + 0.08);
  thud.stop(now + 0.38);
}

/** Metallic filing-cabinet drawer slide & rattle cue when toggling closed/open models */
export function playArchiveCabinetCue(isOpen: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.14 * sfxVolume, now);
  master.connect(ctx.destination);

  // Filtered noise burst for steel drawer rail glide + paper rustle
  const dur = isOpen ? 0.32 : 0.24;
  const bufLen = Math.max(256, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    const t = i / bufLen;
    const env = isOpen ? Math.sin(t * Math.PI) * (1 - t * 0.35) : (1 - t) * (1 - t);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(isOpen ? 1650 : 980, now);
  filter.frequency.exponentialRampToValueAtTime(isOpen ? 2350 : 520, now + dur);
  filter.Q.setValueAtTime(2.2, now);
  src.connect(filter);
  filter.connect(master);
  src.start(now);

  // Steel stop-latch clunk
  const clunk = ctx.createOscillator();
  const clunkGain = ctx.createGain();
  clunk.type = 'triangle';
  const clunkAt = now + (isOpen ? 0.22 : 0.12);
  clunk.frequency.setValueAtTime(isOpen ? 240 : 165, clunkAt);
  clunk.frequency.exponentialRampToValueAtTime(isOpen ? 110 : 62, clunkAt + 0.11);
  clunkGain.gain.setValueAtTime(0.001, now);
  clunkGain.gain.setValueAtTime(isOpen ? 0.55 : 0.85, clunkAt);
  clunkGain.gain.exponentialRampToValueAtTime(0.006, clunkAt + 0.13);
  clunk.connect(clunkGain);
  clunkGain.connect(master);
  clunk.start(clunkAt);
  clunk.stop(clunkAt + 0.14);
}

