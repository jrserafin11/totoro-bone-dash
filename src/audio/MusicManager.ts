import { STORAGE_KEYS } from '../game/config';
import type { GameState, StageId } from '../game/types';
import type { SoundManager } from './SoundManager';

export type MusicTheme = 'park' | 'canyon' | 'minigame';

export interface MusicStateInput {
  state: GameState;
  stage: StageId;
  dangerLevel: 0 | 1 | 2;
  zoomiesActive: boolean;
  slowmoActive: boolean;
  minigamePaused?: boolean;
  contextLost?: boolean;
  documentHidden?: boolean;
}

export interface MusicParams {
  shouldPlay: boolean;
  theme: MusicTheme;
  bpm: number;
  tempoMult: number;
  gain: number;
  filterHz: number;
  melodySemitoneShift: number;
  percBoost: number;
  bassBoost: number;
}

export const MUSIC_BASE_GAIN = 0.24;
export const MUSIC_READY_GAIN = 0.085;
export const MUSIC_COUNTDOWN_GAIN = 0.055;

export const MUSIC_PARK_BPM = 136;
export const MUSIC_CANYON_BPM = 142;
export const MUSIC_MINIGAME_BPM = 132;

export const MUSIC_DANGER_TEMPO_MULT = 1.06;
export const MUSIC_ZOOMIES_TEMPO_MULT = 1.22;
export const MUSIC_SLOWMO_TEMPO_MULT = 0.68;

export const MUSIC_FULL_FILTER_HZ = 14000;
export const MUSIC_READY_FILTER_HZ = 2600;
export const MUSIC_COUNTDOWN_FILTER_HZ = 2200;
export const MUSIC_SLOWMO_FILTER_HZ = 1100;

const SCHEDULER_INTERVAL_MS = 40;
const SCHEDULE_AHEAD_SEC = 0.12;
const STEPS_PER_LOOP = 64; // 8 bars * 8 eighth-notes per bar

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function baseBpmForTheme(theme: MusicTheme): number {
  switch (theme) {
    case 'canyon':
      return MUSIC_CANYON_BPM;
    case 'minigame':
      return MUSIC_MINIGAME_BPM;
    case 'park':
    default:
      return MUSIC_PARK_BPM;
  }
}

export function resolveMusicParams(input: MusicStateInput): MusicParams {
  const theme: MusicTheme =
    input.state === 'MINIGAME' ? 'minigame' : input.stage === 'canyon' ? 'canyon' : 'park';
  const baseBpm = baseBpmForTheme(theme);

  const silenced =
    Boolean(input.contextLost) ||
    Boolean(input.documentHidden) ||
    input.state === 'PAUSED' ||
    input.state === 'CAPTURED' ||
    input.state === 'CONTINUE_PROMPT' ||
    input.state === 'AD_MOCK' ||
    input.state === 'GAMEOVER' ||
    (input.state === 'MINIGAME' && Boolean(input.minigamePaused));

  if (silenced) {
    return {
      shouldPlay: false,
      theme,
      bpm: baseBpm,
      tempoMult: 1,
      gain: 0,
      filterHz: MUSIC_FULL_FILTER_HZ,
      melodySemitoneShift: 0,
      percBoost: 0,
      bassBoost: 0,
    };
  }

  if (input.state === 'READY') {
    const tempoMult = 0.92;
    return {
      shouldPlay: true,
      theme,
      bpm: baseBpm * tempoMult,
      tempoMult,
      gain: MUSIC_READY_GAIN,
      filterHz: MUSIC_READY_FILTER_HZ,
      melodySemitoneShift: 0,
      percBoost: 0.55,
      bassBoost: 0.78,
    };
  }

  let tempoMult = 1.0;
  let gain = MUSIC_BASE_GAIN;
  let filterHz = MUSIC_FULL_FILTER_HZ;
  let melodySemitoneShift = 0;
  let percBoost = 1.0;
  let bassBoost = 1.0;

  if (input.dangerLevel >= 1 && input.state === 'PLAYING') {
    tempoMult *= MUSIC_DANGER_TEMPO_MULT;
    percBoost *= 1.3;
    bassBoost *= 1.12;
  }

  if (input.zoomiesActive && input.state !== 'MINIGAME') {
    tempoMult *= MUSIC_ZOOMIES_TEMPO_MULT;
    melodySemitoneShift = 12;
    percBoost *= 1.2;
    gain = Math.min(0.29, gain * 1.12);
  }

  if (input.slowmoActive && input.state !== 'MINIGAME') {
    tempoMult *= MUSIC_SLOWMO_TEMPO_MULT;
    filterHz = MUSIC_SLOWMO_FILTER_HZ;
    percBoost *= 0.6;
  }

  if (input.state === 'RESUME_COUNTDOWN') {
    gain = MUSIC_COUNTDOWN_GAIN;
    filterHz = Math.min(filterHz, MUSIC_COUNTDOWN_FILTER_HZ);
    percBoost *= 0.35;
    bassBoost *= 0.65;
  }

  return {
    shouldPlay: true,
    theme,
    bpm: baseBpm * tempoMult,
    tempoMult,
    gain,
    filterHz,
    melodySemitoneShift,
    percBoost,
    bassBoost,
  };
}

interface ThemeScore {
  bass: ReadonlyArray<number>; // 0 = rest, else MIDI note
  lead: ReadonlyArray<number>; // 0 = rest, else MIDI note
  leadDurSteps: ReadonlyArray<number>;
  wood: ReadonlyArray<number>; // 0 = none, 1 = low block, 2 = high block
  snare: ReadonlyArray<number>; // 0 = none, 0..1 velocity
  leadStyle: 'park' | 'canyon' | 'minigame';
}

// 8 bars (64 eighth-note steps) per loop — catchy, upbeat, non-fatiguing cartoon themes
const PARK_THEME: ThemeScore = {
  leadStyle: 'park',
  // Jaunty C major oom-pah tuba bass
  bass: [
    // Bar 1 (C)
    48, 0, 43, 0, 48, 0, 43, 0,
    // Bar 2 (C -> Am)
    48, 0, 43, 0, 45, 0, 40, 0,
    // Bar 3 (Dm)
    50, 0, 45, 0, 50, 0, 45, 0,
    // Bar 4 (G7)
    43, 0, 47, 0, 50, 0, 43, 0,
    // Bar 5 (C)
    48, 0, 43, 0, 48, 0, 43, 0,
    // Bar 6 (F)
    41, 0, 48, 0, 41, 0, 48, 0,
    // Bar 7 (C / G7 turnaround)
    48, 0, 45, 0, 50, 0, 43, 0,
    // Bar 8 (C bounce)
    48, 0, 43, 0, 48, 0, 47, 0,
  ],
  // Bright Saturday-morning clarinet/xylophone melody
  lead: [
    // Bar 1
    72, 0, 76, 79, 76, 0, 74, 72,
    // Bar 2
    76, 0, 72, 0, 69, 0, 72, 74,
    // Bar 3
    77, 0, 74, 72, 69, 0, 74, 77,
    // Bar 4
    79, 0, 74, 0, 71, 74, 79, 0,
    // Bar 5
    72, 74, 76, 79, 84, 0, 79, 76,
    // Bar 6
    81, 0, 77, 72, 77, 0, 81, 79,
    // Bar 7
    76, 0, 72, 74, 77, 76, 74, 71,
    // Bar 8
    72, 0, 79, 0, 72, 0, 0, 0,
  ],
  leadDurSteps: [
    1.1, 0, 0.8, 0.8, 1.0, 0, 0.8, 0.8,
    1.1, 0, 1.0, 0, 1.2, 0, 0.8, 0.8,
    1.1, 0, 0.8, 0.8, 1.0, 0, 0.8, 0.8,
    1.2, 0, 1.1, 0, 0.8, 0.8, 1.3, 0,
    0.8, 0.8, 0.8, 0.8, 1.3, 0, 0.8, 0.8,
    1.2, 0, 0.8, 0.8, 1.0, 0, 0.8, 0.8,
    1.0, 0, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9,
    1.4, 0, 0.9, 0, 1.4, 0, 0, 0,
  ],
  wood: [
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 0, 1, 2, 1, 0,
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 1, 2, 0, 2, 0,
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 0, 1, 0, 2, 2,
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 0, 2, 1, 0, 0,
  ],
  snare: [
    0, 0, 0.55, 0, 0, 0, 0.65, 0,
    0, 0, 0.55, 0, 0, 0, 0.7, 0.35,
    0, 0, 0.55, 0, 0, 0, 0.65, 0,
    0, 0, 0.6, 0, 0.45, 0, 0.75, 0.35,
    0, 0, 0.55, 0, 0, 0, 0.65, 0,
    0, 0, 0.6, 0, 0, 0, 0.7, 0,
    0, 0, 0.55, 0, 0, 0, 0.75, 0.4,
    0, 0, 0.65, 0, 0.8, 0, 0.4, 0,
  ],
};

// Playful Road Runner / Wild West desert gallop chase (D minor / A7)
const CANYON_THEME: ThemeScore = {
  leadStyle: 'canyon',
  bass: [
    // Galloping Western bass (root-fifth drive)
    38, 0, 45, 38, 38, 0, 45, 38,
    38, 0, 45, 41, 43, 0, 45, 0,
    41, 0, 48, 41, 41, 0, 48, 41,
    45, 0, 40, 45, 45, 0, 44, 0,
    38, 0, 45, 38, 43, 0, 50, 43,
    41, 0, 48, 41, 45, 0, 40, 45,
    46, 0, 41, 46, 45, 0, 49, 45,
    38, 0, 45, 0, 38, 0, 0, 0,
  ],
  lead: [
    74, 0, 77, 74, 72, 74, 69, 0,
    74, 77, 81, 0, 79, 77, 76, 0,
    77, 0, 81, 77, 76, 74, 72, 0,
    69, 73, 76, 81, 79, 0, 76, 0,
    74, 0, 77, 81, 82, 0, 79, 77,
    81, 77, 74, 0, 76, 73, 69, 0,
    70, 0, 74, 79, 81, 79, 76, 73,
    74, 0, 69, 73, 74, 0, 0, 0,
  ],
  leadDurSteps: [
    1.0, 0, 0.75, 0.75, 0.75, 0.75, 1.2, 0,
    0.75, 0.75, 1.2, 0, 0.75, 0.75, 1.2, 0,
    1.0, 0, 0.75, 0.75, 0.75, 0.75, 1.2, 0,
    0.75, 0.75, 0.75, 0.9, 1.1, 0, 1.1, 0,
    1.0, 0, 0.75, 0.75, 1.2, 0, 0.75, 0.75,
    0.75, 0.75, 1.2, 0, 0.75, 0.75, 1.2, 0,
    1.0, 0, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75,
    1.3, 0, 0.75, 0.75, 1.4, 0, 0, 0,
  ],
  // Horse-hoof clip-clop woodblock rhythm
  wood: [
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 1, 2, 0, 2, 0,
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 2, 1, 0, 2, 0,
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 1, 2, 0, 2, 1,
    1, 0, 2, 1, 1, 0, 2, 1,
    2, 0, 1, 2, 2, 0, 0, 0,
  ],
  snare: [
    0, 0, 0.65, 0, 0, 0.35, 0.65, 0,
    0, 0, 0.65, 0, 0, 0, 0.75, 0.4,
    0, 0, 0.65, 0, 0, 0.35, 0.65, 0,
    0, 0, 0.7, 0.4, 0, 0, 0.75, 0.4,
    0, 0, 0.65, 0, 0, 0.35, 0.65, 0,
    0, 0, 0.65, 0, 0, 0.35, 0.75, 0,
    0, 0, 0.7, 0, 0.45, 0, 0.8, 0.45,
    0, 0, 0.7, 0, 0.85, 0, 0, 0,
  ],
};

// Cheeky circus-ragtime secret minigame loop (F major / C7 / D7 / G7)
const MINIGAME_THEME: ThemeScore = {
  leadStyle: 'minigame',
  bass: [
    // Ragtime stride bounce
    41, 0, 53, 0, 48, 0, 53, 0,
    41, 0, 53, 0, 42, 0, 43, 0,
    43, 0, 55, 0, 50, 0, 55, 0,
    48, 0, 52, 0, 43, 0, 48, 0,
    41, 0, 53, 0, 48, 0, 53, 0,
    46, 0, 50, 0, 47, 0, 50, 0,
    48, 0, 41, 0, 43, 0, 48, 0,
    41, 0, 48, 0, 41, 0, 0, 0,
  ],
  lead: [
    77, 78, 79, 81, 77, 0, 72, 74,
    77, 0, 79, 78, 77, 0, 72, 0,
    79, 0, 81, 82, 81, 79, 77, 76,
    74, 0, 72, 76, 79, 0, 76, 0,
    77, 81, 84, 81, 79, 77, 74, 72,
    70, 74, 77, 0, 78, 77, 74, 0,
    72, 77, 81, 79, 77, 76, 74, 76,
    77, 0, 84, 0, 77, 0, 0, 0,
  ],
  leadDurSteps: [
    0.75, 0.75, 0.75, 0.85, 1.0, 0, 0.75, 0.75,
    1.0, 0, 0.75, 0.75, 1.1, 0, 1.0, 0,
    1.0, 0, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75,
    1.0, 0, 0.75, 0.75, 1.2, 0, 1.0, 0,
    0.75, 0.75, 0.9, 0.75, 0.75, 0.75, 0.75, 0.75,
    0.75, 0.75, 1.1, 0, 0.75, 0.75, 1.1, 0,
    0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75,
    1.2, 0, 0.85, 0, 1.3, 0, 0, 0,
  ],
  wood: [
    2, 0, 1, 0, 2, 0, 1, 2,
    2, 0, 1, 0, 2, 1, 2, 0,
    2, 0, 1, 0, 2, 0, 1, 2,
    1, 0, 2, 0, 2, 2, 1, 0,
    2, 0, 1, 0, 2, 0, 1, 2,
    2, 0, 1, 0, 2, 1, 2, 0,
    1, 0, 2, 0, 1, 0, 2, 2,
    2, 0, 1, 0, 2, 0, 0, 0,
  ],
  snare: [
    0, 0, 0.5, 0, 0, 0, 0.6, 0.3,
    0, 0, 0.5, 0, 0, 0, 0.65, 0,
    0, 0, 0.55, 0, 0, 0, 0.65, 0.35,
    0, 0, 0.55, 0, 0.45, 0, 0.7, 0,
    0, 0, 0.5, 0, 0, 0, 0.6, 0.3,
    0, 0, 0.55, 0, 0, 0, 0.65, 0,
    0, 0, 0.55, 0, 0, 0, 0.7, 0.4,
    0, 0, 0.65, 0, 0.75, 0, 0, 0,
  ],
};

function getThemeScore(theme: MusicTheme): ThemeScore {
  switch (theme) {
    case 'canyon':
      return CANYON_THEME;
    case 'minigame':
      return MINIGAME_THEME;
    case 'park':
    default:
      return PARK_THEME;
  }
}

export class MusicManager {
  private readonly sound: SoundManager;
  private musicMuted: boolean;

  private masterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private wiredCtx: AudioContext | null = null;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private activeTheme: MusicTheme = 'park';
  private activeParams: MusicParams;
  private contextLost = false;
  private documentHidden = false;
  private disposed = false;

  constructor(sound: SoundManager) {
    this.sound = sound;
    this.musicMuted = this.readFlag(STORAGE_KEYS.musicMuted);
    this.activeParams = resolveMusicParams({
      state: 'READY',
      stage: 'park',
      dangerLevel: 0,
      zoomiesActive: false,
      slowmoActive: false,
    });
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.writeFlag(STORAGE_KEYS.musicMuted, muted);
    if (this.musicMuted || this.sound.isMuted()) {
      this.stopScheduler();
    } else if (this.activeParams.shouldPlay && !this.disposed) {
      this.ensureBusAndStart();
    }
  }

  public toggleMusicMuted(): boolean {
    this.setMusicMuted(!this.musicMuted);
    return this.musicMuted;
  }

  public isSchedulerRunning(): boolean {
    return this.schedulerTimer !== null;
  }

  public setContextLost(lost: boolean): void {
    this.contextLost = lost;
    if (lost) {
      this.stopScheduler();
    }
  }

  public setDocumentHidden(hidden: boolean): void {
    this.documentHidden = hidden;
    if (hidden) {
      this.stopScheduler();
    }
  }

  public unlock(): void {
    if (this.disposed) return;
    const ctx = this.sound.getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.ensureBus(ctx);
  }

  public update(input: MusicStateInput): void {
    if (this.disposed) return;
    const merged: MusicStateInput = {
      ...input,
      contextLost: input.contextLost ?? this.contextLost,
      documentHidden: input.documentHidden ?? this.documentHidden,
    };
    const nextParams = resolveMusicParams(merged);
    const themeChanged = nextParams.theme !== this.activeTheme;
    this.activeParams = nextParams;

    if (themeChanged) {
      this.activeTheme = nextParams.theme;
      this.stepIndex = 0;
    }

    const canAudiblyPlay =
      nextParams.shouldPlay &&
      !this.musicMuted &&
      !this.sound.isMuted() &&
      !this.contextLost &&
      !this.documentHidden;

    if (!canAudiblyPlay) {
      this.stopScheduler();
      return;
    }

    const ctx = this.sound.getContext();
    if (!ctx || ctx.state !== 'running') {
      // Wait quietly until user gesture unlocks AudioContext
      if (this.schedulerTimer !== null) {
        this.stopScheduler();
      }
      return;
    }

    this.ensureBus(ctx);
    this.applyBusParameters(ctx, nextParams);

    if (this.schedulerTimer === null) {
      this.nextNoteTime = ctx.currentTime + 0.03;
      this.schedulerTimer = setInterval(() => this.schedulerTick(), SCHEDULER_INTERVAL_MS);
    }
  }

  public playClosingCadence(): void {
    if (this.disposed || this.musicMuted || this.sound.isMuted() || this.contextLost || this.documentHidden) {
      return;
    }
    const ctx = this.sound.getContext();
    if (!ctx || ctx.state !== 'running') return;
    this.ensureBus(ctx);
    if (!this.musicFilter || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(MUSIC_BASE_GAIN * 0.9, now, 0.02);
    this.musicFilter.frequency.setTargetAtTime(MUSIC_FULL_FILTER_HZ, now, 0.03);

    // Classic playful descending cartoon cadence ("womp-womp-da-dunk!")
    const cadence = [
      { midi: 72, delay: 0.0, dur: 0.16, gain: 0.18 },
      { midi: 71, delay: 0.16, dur: 0.16, gain: 0.16 },
      { midi: 70, delay: 0.32, dur: 0.18, gain: 0.16 },
      { midi: 60, delay: 0.54, dur: 0.36, gain: 0.22 },
    ];
    for (const note of cadence) {
      const t = now + note.delay;
      const freq = midiToFreq(note.midi);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      if (note.midi === 60) {
        osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t + note.dur);
      }
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(note.gain, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + note.dur);
      osc.connect(env);
      env.connect(this.musicFilter);
      osc.onended = () => {
        osc.disconnect();
        env.disconnect();
      };
      osc.start(t);
      osc.stop(t + note.dur + 0.02);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.stopScheduler();
    if (this.musicFilter) {
      try {
        this.musicFilter.disconnect();
      } catch {
        // Ignore
      }
      this.musicFilter = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
    this.noiseBuffer = null;
    this.wiredCtx = null;
  }

  private ensureBusAndStart(): void {
    const ctx = this.sound.getContext();
    if (!ctx || ctx.state !== 'running') return;
    this.ensureBus(ctx);
    this.applyBusParameters(ctx, this.activeParams);
    if (this.schedulerTimer === null) {
      this.nextNoteTime = ctx.currentTime + 0.03;
      this.schedulerTimer = setInterval(() => this.schedulerTick(), SCHEDULER_INTERVAL_MS);
    }
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.wiredCtx && this.masterGain) {
      const now = this.wiredCtx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.025);
    }
  }

  private ensureBus(ctx: AudioContext): void {
    if (this.wiredCtx === ctx && this.masterGain && this.musicFilter) return;

    this.wiredCtx = ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = MUSIC_FULL_FILTER_HZ;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    filter.connect(gain);
    gain.connect(ctx.destination);

    this.musicFilter = filter;
    this.masterGain = gain;

    // Pre-allocate short reusable brushed-snare noise buffer once per AudioContext
    const dur = 0.085;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.8);
    }
    this.noiseBuffer = buf;
  }

  private applyBusParameters(ctx: AudioContext, params: MusicParams): void {
    if (!this.masterGain || !this.musicFilter) return;
    const now = ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(params.gain, now, 0.08);
    this.musicFilter.frequency.setTargetAtTime(params.filterHz, now, 0.09);
  }

  private schedulerTick(): void {
    if (this.disposed || this.musicMuted || this.sound.isMuted() || this.contextLost || this.documentHidden) {
      this.stopScheduler();
      return;
    }
    const ctx = this.wiredCtx;
    if (!ctx || ctx.state !== 'running' || !this.musicFilter) {
      this.stopScheduler();
      return;
    }

    const params = this.activeParams;
    if (!params.shouldPlay) {
      this.stopScheduler();
      return;
    }

    const eighthDur = 60 / Math.max(60, params.bpm) / 2;

    // Prevent backlog note bursts after tab switches or slow mobile frames
    if (this.nextNoteTime < ctx.currentTime - 0.04) {
      this.nextNoteTime = ctx.currentTime + 0.02;
    }

    const score = getThemeScore(params.theme);
    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      this.scheduleStep(ctx, this.musicFilter, score, this.stepIndex, this.nextNoteTime, eighthDur, params);
      this.nextNoteTime += eighthDur;
      this.stepIndex = (this.stepIndex + 1) % STEPS_PER_LOOP;
    }
  }

  private scheduleStep(
    ctx: AudioContext,
    dest: AudioNode,
    score: ThemeScore,
    step: number,
    t: number,
    eighthDur: number,
    params: MusicParams
  ): void {
    const bassMidi = score.bass[step];
    if (bassMidi > 0) {
      this.scheduleTubaBass(ctx, dest, bassMidi, t, eighthDur * 1.15, 0.24 * params.bassBoost);
    }

    const leadMidi = score.lead[step];
    if (leadMidi > 0) {
      const durSteps = Math.max(0.55, score.leadDurSteps[step] || 0.9);
      const shifted = Math.min(96, leadMidi + params.melodySemitoneShift);
      const vol = params.melodySemitoneShift > 0 ? 0.145 : 0.16;
      this.scheduleLeadNote(ctx, dest, shifted, t, eighthDur * durSteps, vol, score.leadStyle);
    }

    const wood = score.wood[step];
    if (wood > 0 && params.percBoost > 0.05) {
      this.scheduleWoodblock(ctx, dest, wood === 2, t, 0.075 * params.percBoost);
    }

    const snare = score.snare[step];
    if (snare > 0 && params.percBoost > 0.05 && this.noiseBuffer) {
      this.scheduleBrushSnare(ctx, dest, t, 0.095 * snare * params.percBoost);
    }
  }

  private scheduleTubaBass(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    t: number,
    dur: number,
    volume: number
  ): void {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    // Warm cartoon tuba pluck drop
    osc.frequency.setValueAtTime(freq * 1.045, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, dur));

    osc.connect(env);
    env.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + Math.max(0.09, dur) + 0.02);
  }

  private scheduleLeadNote(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    t: number,
    dur: number,
    volume: number,
    style: 'park' | 'canyon' | 'minigame'
  ): void {
    const freq = midiToFreq(midi);
    const safeDur = Math.max(0.08, dur);

    // Warm sine body + subtle triangle shimmer (no harsh square waves)
    const body = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    const env = ctx.createGain();

    body.type = style === 'park' ? 'triangle' : 'sine';
    shimmer.type = 'triangle';

    if (style === 'canyon') {
      // Twangy desert pluck micro-bend
      body.frequency.setValueAtTime(freq * 1.03, t);
      body.frequency.exponentialRampToValueAtTime(freq, t + 0.032);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.24;
    } else if (style === 'minigame') {
      // Bubbly carnival marimba feel
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.22;
    } else {
      // Crisp xylophone/clarinet Sunny Park sparkle
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.16;
    }

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.009);
    env.gain.exponentialRampToValueAtTime(volume * 0.42, t + Math.min(safeDur * 0.45, 0.08));
    env.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    body.connect(env);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(env);
    env.connect(dest);

    body.onended = () => {
      body.disconnect();
      shimmer.disconnect();
      shimmerGain.disconnect();
      env.disconnect();
    };

    body.start(t);
    shimmer.start(t);
    const stopAt = t + safeDur + 0.02;
    body.stop(stopAt);
    shimmer.stop(stopAt);
  }

  private scheduleWoodblock(
    ctx: AudioContext,
    dest: AudioNode,
    high: boolean,
    t: number,
    volume: number
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    const startHz = high ? 1280 : 940;
    const endHz = high ? 960 : 690;
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.028);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

    osc.connect(env);
    env.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + 0.045);
  }

  private scheduleBrushSnare(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    volume: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2800;
    bp.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(volume, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

    src.connect(bp);
    bp.connect(env);
    env.connect(dest);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      env.disconnect();
    };
    src.start(t);
    src.stop(t + 0.085);
  }

  private readFlag(key: string): boolean {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  }

  private writeFlag(key: string, value: boolean): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
  }
}
