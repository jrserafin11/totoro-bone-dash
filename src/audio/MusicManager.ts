import { clampAudioVolume, DEFAULT_MUSIC_VOLUME, STORAGE_KEYS } from '../game/config';
import type { GameState, StageId } from '../game/types';
import type { SoundManager } from './SoundManager';

export type MusicTheme =
  | 'menu'
  | 'park'
  | 'canyon'
  | 'alley'
  | 'alps'
  | 'minigame'
  | 'caught'
  | 'ad_mock';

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
  dangerUrgent: boolean;
}

export const MUSIC_BASE_GAIN = 0.24;
export const MUSIC_MENU_GAIN = 0.17;
export const MUSIC_READY_GAIN = MUSIC_MENU_GAIN;
export const MUSIC_CAUGHT_GAIN = 0.21;
export const MUSIC_AD_MOCK_GAIN = 0.22;
export const MUSIC_COUNTDOWN_GAIN = 0.055;

export const MUSIC_MENU_BPM = 114;
export const MUSIC_PARK_BPM = 158;
export const MUSIC_CANYON_BPM = 164;
export const MUSIC_ALLEY_BPM = 160;
export const MUSIC_ALPS_BPM = 162;
export const MUSIC_MINIGAME_BPM = 132;
export const MUSIC_CAUGHT_BPM = 122;
export const MUSIC_AD_MOCK_BPM = 144;

export const MUSIC_DANGER_TEMPO_MULT = 1.08;
export const MUSIC_ZOOMIES_TEMPO_MULT = 1.20;
export const MUSIC_SLOWMO_TEMPO_MULT = 0.66;

// Warmer, phone-speaker-friendly low-pass ceilings (softened from shrill high treble)
export const MUSIC_FULL_FILTER_HZ = 6800;
export const MUSIC_MENU_FILTER_HZ = 4200;
export const MUSIC_READY_FILTER_HZ = MUSIC_MENU_FILTER_HZ;
export const MUSIC_CAUGHT_FILTER_HZ = 5200;
export const MUSIC_COUNTDOWN_FILTER_HZ = 2000;
export const MUSIC_SLOWMO_FILTER_HZ = 950;

// Warm mid-register lead transposition (-12 semitones across all themes, capped comfortably)
export const THEME_LEAD_TRANSPOSE: Record<MusicTheme, number> = {
  menu: -12,
  park: -12,
  canyon: -12,
  alley: -12,
  alps: -12,
  minigame: -12,
  caught: -12,
  ad_mock: -12,
};
export const MAX_LEAD_MIDI = 80; // G#5 ceiling keeps Zoomies lift exciting without piercing

// Classic 4-note muted-trombone "wah-wah-wah-waaaaah" gag (Bb3 -> A3 -> Ab3 -> G3)
export const CAUGHT_STING_DELAY_SEC = 0.35;
export const CAUGHT_STING_GAIN_MULT = 1.6;
export const CAUGHT_STING_NOTES_MIDI = [58, 57, 56, 55] as const;
export const CAUGHT_STING_HANDOFF_SEC = 2.05;

export function getEffectiveLeadMidi(
  baseMidi: number,
  theme: MusicTheme,
  melodySemitoneShift = 0
): number {
  return Math.min(MAX_LEAD_MIDI, Math.max(48, baseMidi + THEME_LEAD_TRANSPOSE[theme] + melodySemitoneShift));
}

const SCHEDULER_INTERVAL_MS = 40;
const SCHEDULE_AHEAD_SEC = 0.13;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function baseBpmForTheme(theme: MusicTheme): number {
  switch (theme) {
    case 'menu':
      return MUSIC_MENU_BPM;
    case 'canyon':
      return MUSIC_CANYON_BPM;
    case 'alley':
      return MUSIC_ALLEY_BPM;
    case 'alps':
      return MUSIC_ALPS_BPM;
    case 'minigame':
      return MUSIC_MINIGAME_BPM;
    case 'caught':
      return MUSIC_CAUGHT_BPM;
    case 'ad_mock':
      return MUSIC_AD_MOCK_BPM;
    case 'park':
    default:
      return MUSIC_PARK_BPM;
  }
}

export function resolveMusicParams(input: MusicStateInput): MusicParams {
  let theme: MusicTheme;
  if (input.state === 'READY') {
    theme = 'menu';
  } else if (input.state === 'MINIGAME') {
    theme = 'minigame';
  } else if (input.state === 'CAPTURED' || input.state === 'CONTINUE_PROMPT') {
    theme = 'caught';
  } else if (input.state === 'AD_MOCK') {
    theme = 'ad_mock';
  } else {
    theme =
      input.stage === 'canyon'
        ? 'canyon'
        : input.stage === 'alley'
          ? 'alley'
          : input.stage === 'alps'
            ? 'alps'
            : 'park';
  }

  const baseBpm = baseBpmForTheme(theme);

  const silenced =
    Boolean(input.contextLost) ||
    Boolean(input.documentHidden) ||
    input.state === 'PAUSED' ||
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
      dangerUrgent: false,
    };
  }

  if (theme === 'menu') {
    return {
      shouldPlay: true,
      theme,
      bpm: baseBpm,
      tempoMult: 1,
      gain: MUSIC_MENU_GAIN,
      filterHz: MUSIC_MENU_FILTER_HZ,
      melodySemitoneShift: 0,
      percBoost: 0.65,
      bassBoost: 0.85,
      dangerUrgent: false,
    };
  }

  if (theme === 'caught') {
    return {
      shouldPlay: true,
      theme,
      bpm: baseBpm,
      tempoMult: 1,
      gain: MUSIC_CAUGHT_GAIN,
      filterHz: MUSIC_CAUGHT_FILTER_HZ,
      melodySemitoneShift: 0,
      percBoost: 0.72,
      bassBoost: 1.05,
      dangerUrgent: false,
    };
  }

  if (theme === 'ad_mock') {
    return {
      shouldPlay: true,
      theme,
      bpm: baseBpm,
      tempoMult: 1,
      gain: MUSIC_AD_MOCK_GAIN,
      filterHz: MUSIC_FULL_FILTER_HZ,
      melodySemitoneShift: 0,
      percBoost: 0.85,
      bassBoost: 0.95,
      dangerUrgent: false,
    };
  }

  let tempoMult = 1.0;
  let gain = MUSIC_BASE_GAIN;
  let filterHz = MUSIC_FULL_FILTER_HZ;
  let melodySemitoneShift = 0;
  let percBoost = 1.0;
  let bassBoost = 1.0;
  let dangerUrgent = false;

  if (input.dangerLevel >= 1 && input.state === 'PLAYING') {
    tempoMult *= MUSIC_DANGER_TEMPO_MULT;
    percBoost *= 1.32;
    bassBoost *= 1.15;
    dangerUrgent = true;
  }

  if (input.zoomiesActive && input.state !== 'MINIGAME') {
    tempoMult *= MUSIC_ZOOMIES_TEMPO_MULT;
    melodySemitoneShift = 12;
    percBoost *= 1.22;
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
    dangerUrgent,
  };
}

interface ThemeScore {
  steps: number;
  bass: ReadonlyArray<number>; // 0 = rest, else MIDI note
  bassStyle: 'pizz' | 'tuba' | 'slap' | 'gallop' | 'bassoon' | 'upright';
  lead: ReadonlyArray<number>; // 0 = rest, else MIDI note
  leadDurSteps: ReadonlyArray<number>;
  brass: ReadonlyArray<ReadonlyArray<number> | null>; // chord stab MIDI notes
  kick: ReadonlyArray<number>; // 0..1 velocity
  snare: ReadonlyArray<number>; // 0..1 velocity
  hat: ReadonlyArray<number>; // 0 = off, 1 = 8th tick, 2 = 16th double-time momentum
  wood: ReadonlyArray<number>; // 0 = none, 1 = low, 2 = high
  sleigh?: ReadonlyArray<number>; // 0..1 rhythmic sleigh-bell shimmer (Alpine Polka!)
  leadStyle: 'menu' | 'park' | 'canyon' | 'alley' | 'alps' | 'minigame' | 'caught' | 'ad_mock';
  swingOffset?: number; // fraction of eighthDur delayed on odd off-beat steps
}

// 1) MAIN MENU / READY LOBBY ('menu', 114 BPM, warm cheerful C/F/G major groove)
const MENU_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'menu',
  bassStyle: 'pizz',
  bass: [
    // Bar 1 (Cmaj7)
    48, 0, 0, 55, 48, 0, 52, 0,
    // Bar 2 (Am7)
    45, 0, 0, 52, 45, 0, 48, 0,
    // Bar 3 (Fmaj7)
    41, 0, 0, 48, 41, 0, 45, 0,
    // Bar 4 (G7 bounce)
    43, 0, 50, 0, 47, 0, 43, 0,
    // Bar 5 (C)
    48, 0, 0, 55, 48, 0, 52, 0,
    // Bar 6 (Dm7 -> G7)
    50, 0, 45, 0, 43, 0, 50, 0,
    // Bar 7 (Em7 -> Am)
    40, 0, 47, 0, 45, 0, 52, 0,
    // Bar 8 (Dm7 -> G7 turnaround)
    50, 0, 43, 0, 48, 0, 47, 0,
  ],
  lead: [
    // Breezy playful marimba/clarinet melody with breathing room
    72, 0, 76, 0, 79, 0, 74, 0,
    72, 0, 0, 69, 72, 0, 76, 0,
    77, 0, 74, 0, 72, 0, 69, 0,
    71, 0, 74, 0, 79, 0, 0, 0,
    76, 0, 79, 84, 0, 79, 76, 0,
    77, 0, 74, 0, 71, 0, 74, 77,
    76, 0, 72, 0, 69, 0, 72, 0,
    74, 0, 71, 0, 72, 0, 0, 0,
  ],
  leadDurSteps: [
    1.1, 0, 1.0, 0, 1.3, 0, 1.0, 0,
    1.2, 0, 0, 0.9, 1.0, 0, 1.2, 0,
    1.1, 0, 1.0, 0, 1.1, 0, 1.1, 0,
    1.0, 0, 1.0, 0, 1.6, 0, 0, 0,
    1.0, 0, 0.9, 1.3, 0, 0.9, 1.2, 0,
    1.1, 0, 1.0, 0, 1.0, 0, 0.85, 0.9,
    1.1, 0, 1.0, 0, 1.2, 0, 1.0, 0,
    1.1, 0, 1.1, 0, 1.7, 0, 0, 0,
  ],
  brass: Array.from({ length: 64 }, () => null),
  kick: Array.from({ length: 64 }, () => 0),
  snare: [
    0, 0, 0.28, 0, 0, 0, 0.32, 0,
    0, 0, 0.28, 0, 0, 0, 0.35, 0,
    0, 0, 0.28, 0, 0, 0, 0.32, 0,
    0, 0, 0.30, 0, 0, 0, 0.38, 0.22,
    0, 0, 0.28, 0, 0, 0, 0.32, 0,
    0, 0, 0.30, 0, 0, 0, 0.35, 0,
    0, 0, 0.28, 0, 0, 0, 0.32, 0,
    0, 0, 0.30, 0, 0.36, 0, 0, 0,
  ],
  hat: [
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 0, 0,
  ],
  wood: [
    0, 0, 0, 1, 0, 0, 2, 0,
    0, 0, 0, 1, 0, 0, 0, 0,
    0, 0, 0, 1, 0, 0, 2, 0,
    0, 0, 2, 0, 0, 1, 0, 0,
    0, 0, 0, 1, 0, 0, 2, 0,
    0, 0, 0, 1, 0, 0, 2, 0,
    0, 0, 0, 1, 0, 0, 2, 0,
    0, 0, 1, 0, 2, 0, 0, 0,
  ],
};

// 2) SUNNY PARK HIGH-ENERGY CHASE ('park', 158 BPM, frantic Crash/Looney Tunes brass + xylophone!)
const PARK_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'park',
  bassStyle: 'slap',
  // Driving walking/octave tuba-slap bassline
  bass: [
    // Bar 1 (C frantic bounce)
    48, 60, 43, 55, 48, 52, 55, 58,
    // Bar 2 (C -> A7)
    48, 60, 45, 57, 45, 49, 52, 55,
    // Bar 3 (Dm drive)
    50, 62, 45, 57, 50, 53, 57, 60,
    // Bar 4 (G7 punch)
    43, 55, 47, 59, 50, 53, 55, 47,
    // Bar 5 (C octave jump)
    48, 60, 43, 55, 48, 50, 52, 55,
    // Bar 6 (F drive)
    41, 53, 45, 57, 48, 60, 47, 59,
    // Bar 7 (Am -> Dm -> G7 chromatic sprint)
    45, 57, 44, 56, 43, 55, 50, 47,
    // Bar 8 (C turnaround riff!)
    48, 60, 43, 55, 48, 55, 50, 47,
  ],
  // Catchy staccato cartoon brass/clarinet + xylophone lead riffs & dramatic runs
  lead: [
    // Bar 1
    72, 76, 79, 84, 79, 0, 76, 79,
    // Bar 2
    76, 72, 74, 76, 81, 0, 76, 73,
    // Bar 3
    77, 74, 72, 69, 74, 77, 81, 0,
    // Bar 4
    79, 76, 74, 71, 74, 79, 83, 86,
    // Bar 5 (Exuberant ascending sprint!)
    84, 0, 79, 76, 72, 74, 76, 79,
    // Bar 6
    81, 77, 72, 77, 81, 84, 83, 81,
    // Bar 7
    79, 76, 72, 76, 79, 83, 81, 79,
    // Bar 8 (Punchy tag!)
    72, 0, 79, 0, 84, 79, 76, 74,
  ],
  leadDurSteps: [
    0.75, 0.75, 0.75, 1.0, 0.85, 0, 0.7, 0.75,
    0.75, 0.7, 0.7, 0.75, 1.1, 0, 0.7, 0.75,
    0.75, 0.7, 0.7, 0.75, 0.75, 0.75, 1.0, 0,
    0.75, 0.7, 0.7, 0.7, 0.75, 0.75, 0.75, 0.9,
    1.1, 0, 0.75, 0.75, 0.65, 0.65, 0.65, 0.75,
    0.75, 0.75, 0.75, 0.75, 0.85, 0.75, 0.75, 0.75,
    0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75,
    0.95, 0, 0.8, 0, 0.85, 0.7, 0.7, 0.7,
  ],
  // Punchy Looney Tunes brass chord stabs
  brass: [
    [60, 64, 67], null, null, null, [60, 64, 67], null, null, null,
    null, null, null, null, [57, 61, 64], null, null, null,
    [62, 65, 69], null, null, null, null, null, [62, 65, 69], null,
    [59, 62, 67], null, null, null, null, null, [59, 62, 65, 67], null,
    [60, 64, 67, 72], null, null, null, null, null, [60, 64, 67], null,
    [57, 60, 65], null, null, null, [57, 60, 65], null, [59, 62, 67], null,
    [60, 64, 69], null, [59, 63, 68], null, [59, 62, 67], null, [59, 62, 65], null,
    [60, 64, 67], null, [60, 64, 67], null, [60, 64, 67, 72], null, null, null,
  ],
  // Punchy cartoon kick thump on 1 & 3 + energetic pickups
  kick: [
    1.0, 0, 0, 0.45, 0.95, 0, 0, 0,
    1.0, 0, 0, 0.45, 0.95, 0, 0, 0.55,
    1.0, 0, 0, 0.45, 0.95, 0, 0, 0,
    1.0, 0, 0, 0.45, 0.95, 0, 0.65, 0,
    1.0, 0, 0, 0.45, 0.95, 0, 0, 0,
    1.0, 0, 0, 0.45, 0.95, 0, 0.55, 0,
    1.0, 0, 0, 0.45, 0.95, 0, 0, 0.55,
    1.0, 0, 0.6, 0, 1.0, 0, 0.7, 0,
  ],
  // Snappy off-beat snare slaps
  snare: [
    0, 0, 0.85, 0, 0, 0, 0.9, 0.35,
    0, 0, 0.85, 0, 0, 0, 0.95, 0.45,
    0, 0, 0.85, 0, 0, 0, 0.9, 0.35,
    0, 0, 0.9, 0.35, 0, 0, 0.95, 0.55,
    0, 0, 0.85, 0, 0, 0, 0.9, 0.35,
    0, 0, 0.9, 0, 0, 0, 0.95, 0.45,
    0, 0, 0.85, 0, 0.5, 0, 0.95, 0.55,
    0, 0, 0.9, 0.4, 0.95, 0.45, 0.8, 0.4,
  ],
  // Driving 8th + 16th-note hi-hat momentum bursts (2 = double-time 16th!)
  hat: [
    1, 1, 2, 1, 1, 1, 2, 1,
    1, 1, 2, 1, 1, 1, 2, 2,
    1, 1, 2, 1, 1, 1, 2, 1,
    1, 1, 2, 1, 1, 1, 2, 2,
    1, 1, 2, 1, 1, 1, 2, 1,
    1, 1, 2, 1, 1, 1, 2, 2,
    1, 1, 2, 1, 1, 1, 2, 2,
    1, 2, 1, 2, 1, 2, 1, 2,
  ],
  wood: [
    0, 2, 0, 1, 0, 2, 0, 1,
    0, 2, 0, 1, 2, 0, 1, 0,
    0, 2, 0, 1, 0, 2, 0, 1,
    0, 2, 1, 0, 2, 0, 2, 1,
    0, 2, 0, 1, 0, 2, 0, 1,
    0, 2, 0, 1, 0, 2, 2, 1,
    0, 2, 0, 1, 2, 0, 1, 0,
    2, 0, 1, 0, 2, 1, 2, 0,
  ],
};

// 3) RED ROCK CANYON HIGH-SPEED DESERT GALLOP ('canyon', 164 BPM, Road Runner Wild West chase!)
const CANYON_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'canyon',
  bassStyle: 'gallop',
  // Relentless galloping Western octave bass (D minor / A7 / F / Gm / Bb)
  bass: [
    // Bar 1 (Dm gallop)
    38, 50, 45, 38, 38, 50, 45, 38,
    // Bar 2 (Dm -> Gm -> A7)
    38, 50, 45, 41, 43, 55, 45, 49,
    // Bar 3 (F gallop)
    41, 53, 48, 41, 41, 53, 48, 41,
    // Bar 4 (A7 frantic turnaround)
    45, 57, 40, 45, 45, 57, 44, 49,
    // Bar 5 (Dm -> Gm)
    38, 50, 45, 38, 43, 55, 50, 43,
    // Bar 6 (F -> A7)
    41, 53, 48, 41, 45, 57, 40, 45,
    // Bar 7 (Bb -> A7 desert sprint!)
    46, 58, 41, 46, 45, 57, 49, 45,
    // Bar 8 (Dm whiplash button!)
    38, 50, 45, 38, 38, 50, 45, 49,
  ],
  // Twangy plucked Road Runner lead with chromatic wild-west riffs
  lead: [
    74, 77, 81, 77, 76, 74, 69, 72,
    74, 77, 81, 86, 82, 81, 79, 76,
    77, 81, 84, 81, 79, 77, 72, 76,
    69, 73, 76, 81, 79, 76, 73, 76,
    74, 77, 81, 82, 86, 0, 82, 79,
    81, 77, 74, 77, 81, 79, 76, 73,
    70, 74, 79, 82, 81, 79, 76, 73,
    74, 0, 69, 73, 74, 81, 79, 76,
  ],
  leadDurSteps: [
    0.75, 0.7, 0.8, 0.7, 0.7, 0.7, 0.9, 0.7,
    0.7, 0.7, 0.8, 0.95, 0.75, 0.7, 0.7, 0.85,
    0.75, 0.7, 0.8, 0.7, 0.7, 0.7, 0.9, 0.7,
    0.7, 0.7, 0.7, 0.85, 0.75, 0.7, 0.7, 0.85,
    0.75, 0.7, 0.7, 0.75, 1.05, 0, 0.75, 0.75,
    0.75, 0.7, 0.75, 0.7, 0.75, 0.7, 0.7, 0.8,
    0.75, 0.7, 0.75, 0.75, 0.75, 0.7, 0.7, 0.7,
    1.0, 0, 0.7, 0.7, 0.8, 0.7, 0.7, 0.7,
  ],
  // Wild West brass stabs
  brass: [
    [62, 65, 69], null, null, null, [62, 65, 69], null, null, null,
    null, null, [62, 65, 69], null, [55, 58, 62], null, [57, 61, 64], null,
    [60, 65, 69], null, null, null, [60, 65, 69], null, null, null,
    [57, 61, 64], null, null, [57, 61, 64], null, null, [57, 61, 64, 67], null,
    [62, 65, 69], null, null, null, [58, 62, 67], null, null, null,
    [60, 65, 69], null, null, null, [57, 61, 64], null, null, null,
    [58, 62, 65], null, [58, 62, 65], null, [57, 61, 64], null, [57, 61, 64, 67], null,
    [62, 65, 69], null, null, null, [62, 65, 69, 74], null, null, null,
  ],
  // Galloping kick pattern
  kick: [
    1.0, 0, 0, 0.65, 0.95, 0, 0, 0.65,
    1.0, 0, 0, 0.65, 0.95, 0, 0.65, 0,
    1.0, 0, 0, 0.65, 0.95, 0, 0, 0.65,
    1.0, 0, 0, 0.65, 0.95, 0, 0.7, 0,
    1.0, 0, 0, 0.65, 0.95, 0, 0, 0.65,
    1.0, 0, 0, 0.65, 0.95, 0, 0, 0.65,
    1.0, 0, 0.55, 0, 0.95, 0, 0.7, 0,
    1.0, 0, 0.65, 0, 1.0, 0, 0.75, 0,
  ],
  snare: [
    0, 0, 0.9, 0, 0, 0.45, 0.9, 0,
    0, 0, 0.9, 0, 0, 0, 0.95, 0.55,
    0, 0, 0.9, 0, 0, 0.45, 0.9, 0,
    0, 0, 0.9, 0.45, 0, 0, 0.95, 0.55,
    0, 0, 0.9, 0, 0, 0.45, 0.9, 0,
    0, 0, 0.9, 0, 0, 0.45, 0.95, 0.4,
    0, 0, 0.9, 0, 0.55, 0, 0.95, 0.6,
    0, 0, 0.9, 0.45, 0.95, 0.5, 0.85, 0.45,
  ],
  hat: [
    2, 1, 2, 1, 2, 1, 2, 1,
    2, 1, 2, 1, 2, 1, 2, 2,
    2, 1, 2, 1, 2, 1, 2, 1,
    2, 1, 2, 2, 2, 1, 2, 2,
    2, 1, 2, 1, 2, 1, 2, 1,
    2, 1, 2, 1, 2, 1, 2, 2,
    2, 1, 2, 1, 2, 2, 2, 2,
    2, 2, 1, 2, 2, 2, 1, 2,
  ],
  // Fast horse-hoof clip-clop woodblocks
  wood: [
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 1, 2, 0, 2, 1,
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 2, 1, 0, 2, 1,
    1, 0, 2, 1, 1, 0, 2, 1,
    1, 0, 2, 1, 2, 0, 2, 1,
    1, 0, 2, 1, 1, 0, 2, 1,
    2, 0, 1, 2, 2, 1, 2, 0,
  ],
};

// 3B) MOONLIT ALLEY MIDNIGHT NOIR JAZZ CHASE ('alley', 160 BPM, D minor swing!)
const ALLEY_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'alley',
  bassStyle: 'upright',
  swingOffset: 0.16,
  // Walking chromatic upright bassline (Dm -> Gm -> E7 -> A7 -> Bb7 -> A7 -> Dm turnaround)
  bass: [
    // Bar 1 (Dm7 walking up)
    38, 0, 41, 0, 43, 0, 44, 0,
    // Bar 2 (Dm7 -> chromatic climb into Gm7)
    45, 0, 43, 0, 41, 0, 42, 0,
    // Bar 3 (Gm7 sneaky walk)
    43, 0, 46, 0, 48, 0, 49, 0,
    // Bar 4 (E7 -> A7 noir tension)
    40, 0, 44, 0, 45, 0, 43, 0,
    // Bar 5 (Dm7 -> C7 chrom descent)
    38, 0, 45, 0, 48, 0, 47, 0,
    // Bar 6 (Bb7 -> E7)
    46, 0, 41, 0, 40, 0, 44, 0,
    // Bar 7 (Gm7 -> A7 dash!)
    43, 0, 46, 0, 45, 0, 49, 0,
    // Bar 8 (Dm7 snappy button turnaround)
    38, 0, 41, 44, 45, 0, 37, 0,
  ],
  // Cheeky syncopated noir clarinet lead riffs (transposed -12 into warm phone register)
  lead: [
    // Bar 1 (Dm sly motif)
    74, 0, 77, 79, 80, 79, 77, 0,
    // Bar 2 (Dm pickup leap)
    74, 0, 69, 72, 74, 0, 77, 79,
    // Bar 3 (Gm noir crawl)
    79, 0, 82, 0, 81, 79, 74, 0,
    // Bar 4 (E7 -> A7 sting)
    76, 79, 80, 79, 76, 0, 73, 0,
    // Bar 5 (Dm -> Bb sneaky slide)
    74, 77, 81, 0, 82, 81, 79, 77,
    // Bar 6 (Bb7 -> E7 twist)
    82, 0, 77, 74, 76, 0, 80, 79,
    // Bar 7 (Gm -> A7 climax!)
    79, 82, 81, 79, 81, 0, 76, 73,
    // Bar 8 (Dm wink button)
    74, 0, 69, 73, 74, 0, 0, 0,
  ],
  leadDurSteps: [
    0.85, 0, 0.65, 0.65, 0.7, 0.65, 0.9, 0,
    0.85, 0, 0.65, 0.65, 0.85, 0, 0.65, 0.7,
    0.85, 0, 0.9, 0, 0.65, 0.65, 0.95, 0,
    0.65, 0.65, 0.75, 0.65, 0.95, 0, 0.95, 0,
    0.65, 0.65, 0.85, 0, 0.65, 0.65, 0.65, 0.65,
    0.9, 0, 0.65, 0.65, 0.85, 0, 0.65, 0.65,
    0.65, 0.65, 0.65, 0.65, 0.85, 0, 0.7, 0.75,
    1.1, 0, 0.65, 0.65, 1.0, 0, 0, 0,
  ],
  // Playful muted-brass big-band stabs on upbeat jazz hits
  brass: [
    [62, 65, 69, 72], null, null, null, null, null, [62, 65, 68], null,
    null, null, [62, 65, 69], null, null, null, [58, 62, 65], null,
    [55, 58, 62, 65], null, null, null, null, null, [55, 58, 62], null,
    [56, 62, 64], null, null, null, [57, 61, 64, 67], null, null, null,
    [62, 65, 69, 72], null, null, null, [60, 64, 67, 70], null, null, null,
    [58, 62, 65, 68], null, null, null, [56, 62, 64], null, [56, 62, 64], null,
    [55, 58, 62, 65], null, null, null, [57, 61, 64, 67], null, [57, 61, 64, 67], null,
    [62, 65, 69], null, null, null, [62, 65, 69, 72], null, null, null,
  ],
  // Light bouncy jazz kick feathering on 1 & 3 with occasional syncopation
  kick: [
    0.85, 0, 0, 0, 0.72, 0, 0, 0.48,
    0.85, 0, 0, 0, 0.72, 0, 0.52, 0,
    0.85, 0, 0, 0, 0.75, 0, 0, 0.48,
    0.85, 0, 0, 0.5, 0.78, 0, 0, 0,
    0.85, 0, 0, 0, 0.75, 0, 0, 0.52,
    0.85, 0, 0, 0, 0.78, 0, 0.5, 0,
    0.88, 0, 0, 0, 0.8, 0, 0.55, 0,
    0.92, 0, 0.55, 0, 0.95, 0, 0, 0,
  ],
  // Crisp brushed jazz snare comping
  snare: [
    0, 0, 0.72, 0, 0, 0.35, 0.78, 0,
    0, 0, 0.72, 0, 0, 0, 0.82, 0.42,
    0, 0, 0.75, 0, 0, 0.38, 0.78, 0,
    0, 0, 0.75, 0.4, 0, 0, 0.85, 0.45,
    0, 0, 0.72, 0, 0, 0.35, 0.8, 0,
    0, 0, 0.75, 0, 0, 0.38, 0.82, 0.4,
    0, 0, 0.78, 0, 0.45, 0, 0.88, 0.48,
    0, 0, 0.75, 0.42, 0.85, 0, 0, 0,
  ],
  // Classic spang-a-lang swing ride/hi-hat pulse
  hat: [
    1, 0, 1, 1, 1, 0, 1, 1,
    1, 0, 1, 1, 1, 0, 1, 0,
    1, 0, 1, 1, 1, 0, 1, 1,
    1, 0, 1, 1, 1, 0, 1, 0,
    1, 0, 1, 1, 1, 0, 1, 1,
    1, 0, 1, 1, 1, 0, 1, 0,
    1, 0, 1, 1, 1, 0, 1, 2,
    1, 0, 1, 0, 2, 0, 0, 0,
  ],
  // Rimshot woodblock accents
  wood: [
    0, 0, 2, 0, 0, 0, 2, 1,
    0, 0, 2, 0, 0, 1, 2, 0,
    0, 0, 2, 0, 0, 0, 2, 1,
    0, 0, 2, 1, 0, 0, 2, 0,
    0, 0, 2, 0, 0, 0, 2, 1,
    0, 0, 2, 0, 0, 1, 2, 0,
    0, 0, 2, 0, 1, 0, 2, 2,
    2, 0, 1, 0, 2, 0, 0, 0,
  ],
};

// 3C) SNOWY ALPS POLKA / SLEIGH-BELL SLALOM CHASE ('alps', 162 BPM, cheerful G major / C / D7!)
const ALPS_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'alps',
  bassStyle: 'tuba',
  // Classic bouncy tuba oom-pah bassline (root / fifth leaps: G2/D3, C3/G2, D3/A2)
  bass: [
    // Bar 1 (G major)
    43, 0, 50, 0, 43, 0, 50, 0,
    // Bar 2 (G major -> E7 walk)
    43, 0, 47, 0, 43, 0, 40, 44,
    // Bar 3 (C major)
    48, 0, 43, 0, 48, 0, 43, 0,
    // Bar 4 (D7 polka lift)
    50, 0, 45, 0, 50, 0, 42, 45,
    // Bar 5 (G major)
    43, 0, 50, 0, 43, 0, 50, 0,
    // Bar 6 (C major -> A7)
    48, 0, 43, 0, 45, 0, 49, 0,
    // Bar 7 (D7 -> G bounce)
    50, 0, 45, 0, 43, 0, 47, 0,
    // Bar 8 (D7 -> G turnaround!)
    50, 0, 45, 0, 43, 47, 50, 0,
  ],
  // Playful accordion / brass-reed alpine yodel-bounce lead riffs (transposed -12 warm mid-register)
  lead: [
    // Bar 1 (G polka bounce)
    79, 74, 79, 83, 79, 0, 74, 79,
    // Bar 2 (yodel leap!)
    83, 79, 76, 74, 79, 0, 74, 71,
    // Bar 3 (C cheerful hop)
    72, 76, 79, 84, 79, 0, 76, 72,
    // Bar 4 (D7 slalom zip)
    74, 78, 81, 86, 81, 78, 74, 0,
    // Bar 5 (G joyful cascade)
    79, 83, 86, 83, 79, 0, 74, 79,
    // Bar 6 (C -> A7 ski turn)
    84, 79, 76, 72, 73, 76, 81, 79,
    // Bar 7 (D7 -> G rush!)
    78, 81, 86, 81, 79, 74, 71, 74,
    // Bar 8 (punchy polka button!)
    78, 0, 81, 0, 79, 74, 79, 0,
  ],
  leadDurSteps: [
    0.7, 0.7, 0.7, 0.9, 0.95, 0, 0.7, 0.7,
    0.75, 0.7, 0.7, 0.7, 0.95, 0, 0.7, 0.75,
    0.7, 0.7, 0.7, 0.9, 0.9, 0, 0.7, 0.7,
    0.7, 0.7, 0.75, 0.95, 0.75, 0.7, 0.9, 0,
    0.7, 0.75, 0.9, 0.75, 0.95, 0, 0.7, 0.7,
    0.75, 0.7, 0.7, 0.75, 0.7, 0.7, 0.75, 0.75,
    0.7, 0.75, 0.85, 0.75, 0.75, 0.7, 0.7, 0.75,
    0.9, 0, 0.85, 0, 0.8, 0.7, 1.15, 0,
  ],
  // Off-beat "oom-PAH" accordion/brass polka chords
  brass: [
    null, null, [55, 59, 62], null, null, null, [55, 59, 62], null,
    null, null, [55, 59, 62], null, null, null, [56, 59, 64], null,
    null, null, [55, 60, 64], null, null, null, [55, 60, 64], null,
    null, null, [57, 60, 62, 66], null, null, null, [57, 62, 66], null,
    null, null, [55, 59, 62], null, null, null, [55, 59, 62], null,
    null, null, [55, 60, 64], null, null, null, [57, 61, 64], null,
    null, null, [57, 60, 62, 66], null, null, null, [55, 59, 62], null,
    null, null, [57, 62, 66], null, [55, 59, 62, 67], null, null, null,
  ],
  // Snappy polka kick on 1 & 3
  kick: [
    0.95, 0, 0, 0, 0.90, 0, 0, 0.40,
    0.95, 0, 0, 0, 0.90, 0, 0, 0,
    0.95, 0, 0, 0, 0.90, 0, 0, 0.40,
    0.95, 0, 0, 0, 0.92, 0, 0.55, 0,
    0.95, 0, 0, 0, 0.90, 0, 0, 0.40,
    0.95, 0, 0, 0, 0.92, 0, 0, 0,
    0.95, 0, 0, 0, 0.92, 0, 0.50, 0,
    0.98, 0, 0.55, 0, 1.0, 0, 0.65, 0,
  ],
  // Crisp off-beat polka snare/clap
  snare: [
    0, 0, 0.72, 0, 0, 0, 0.76, 0,
    0, 0, 0.72, 0, 0, 0, 0.80, 0.35,
    0, 0, 0.72, 0, 0, 0, 0.76, 0,
    0, 0, 0.75, 0, 0, 0, 0.82, 0.42,
    0, 0, 0.72, 0, 0, 0, 0.76, 0,
    0, 0, 0.75, 0, 0, 0, 0.80, 0.35,
    0, 0, 0.75, 0, 0.42, 0, 0.85, 0.42,
    0, 0, 0.80, 0, 0.90, 0, 0.70, 0,
  ],
  // Light crisp winter hi-hat pulse beneath sleigh bells
  hat: [
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 2,
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 2,
    1, 0, 1, 0, 2, 0, 0, 0,
  ],
  // Crisp wooden polka-clack accent
  wood: [
    0, 0, 2, 0, 0, 1, 2, 0,
    0, 0, 2, 0, 1, 0, 2, 1,
    0, 0, 2, 0, 0, 1, 2, 0,
    0, 0, 2, 1, 0, 0, 2, 2,
    0, 0, 2, 0, 0, 1, 2, 0,
    0, 0, 2, 0, 1, 0, 2, 0,
    0, 0, 2, 0, 1, 0, 2, 2,
    2, 0, 1, 0, 2, 0, 1, 0,
  ],
  // Cheerful rhythmic sleigh-bell shimmer driving the slalom momentum!
  sleigh: [
    0.85, 0.42, 0.72, 0.42, 0.85, 0.42, 0.72, 0.55,
    0.85, 0.42, 0.72, 0.42, 0.85, 0.42, 0.78, 0.62,
    0.85, 0.42, 0.72, 0.42, 0.85, 0.42, 0.72, 0.55,
    0.85, 0.42, 0.75, 0.48, 0.90, 0.48, 0.82, 0.68,
    0.85, 0.42, 0.72, 0.42, 0.85, 0.42, 0.72, 0.55,
    0.85, 0.42, 0.72, 0.42, 0.88, 0.45, 0.78, 0.55,
    0.85, 0.45, 0.78, 0.48, 0.92, 0.52, 0.85, 0.72,
    0.95, 0.55, 0.90, 0.55, 1.0, 0.45, 0.75, 0,
  ],
};

// 4) SECRET MINIGAME CARNIVAL RAGTIME ('minigame', 132 BPM, Long-Dog Snake & Bone Bazooka Blast!)
const MINIGAME_THEME: ThemeScore = {
  steps: 64,
  leadStyle: 'minigame',
  bassStyle: 'tuba',
  bass: [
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
  brass: [
    [60, 65, 69], null, null, null, null, null, null, null,
    null, null, [60, 65, 69], null, null, null, null, null,
    [59, 62, 67], null, null, null, null, null, null, null,
    [60, 64, 67], null, null, null, null, null, [60, 64, 67], null,
    [60, 65, 69], null, null, null, null, null, null, null,
    [58, 62, 65], null, null, null, [59, 62, 65], null, null, null,
    [60, 65, 69], null, null, null, [60, 64, 67], null, null, null,
    [60, 65, 69], null, null, null, [60, 65, 69, 72], null, null, null,
  ],
  kick: [
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0, 0, 0.85, 0, 0, 0,
  ],
  snare: [
    0, 0, 0.55, 0, 0, 0, 0.65, 0.3,
    0, 0, 0.55, 0, 0, 0, 0.7, 0,
    0, 0, 0.6, 0, 0, 0, 0.7, 0.35,
    0, 0, 0.6, 0, 0.45, 0, 0.75, 0,
    0, 0, 0.55, 0, 0, 0, 0.65, 0.3,
    0, 0, 0.6, 0, 0, 0, 0.7, 0,
    0, 0, 0.6, 0, 0, 0, 0.75, 0.4,
    0, 0, 0.65, 0, 0.8, 0, 0, 0,
  ],
  hat: [
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 1,
    1, 0, 1, 0, 1, 0, 0, 0,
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
};

// 5) "CAUGHT UNDER THE NET!" COMEDIC LOOP ('caught', 122 BPM, C minor / G7 sneaky cartoon!)
const CAUGHT_THEME: ThemeScore = {
  steps: 32, // 4 bouncy comedic bars looping cleanly across CAPTURED + CONTINUE_PROMPT
  leadStyle: 'caught',
  bassStyle: 'bassoon',
  // Cheeky bassoon/trombone "bomp-ba-domp!"
  bass: [
    // Bar 1 (Cm sneaky stomp)
    48, 0, 0, 43, 48, 0, 51, 50,
    // Bar 2 (Cm -> Fm)
    48, 0, 0, 43, 41, 0, 44, 0,
    // Bar 3 (G7 cheeky wobble)
    43, 0, 47, 0, 50, 0, 47, 46,
    // Bar 4 (Cm "oops!")
    48, 0, 43, 42, 43, 0, 47, 0,
  ],
  // Sneaky tip-toe pizzicato plucks
  lead: [
    72, 0, 75, 0, 74, 72, 67, 0,
    72, 0, 75, 0, 77, 0, 75, 74,
    71, 0, 74, 0, 79, 0, 74, 71,
    72, 75, 74, 72, 71, 0, 67, 0,
  ],
  leadDurSteps: [
    0.75, 0, 0.7, 0, 0.7, 0.7, 0.9, 0,
    0.75, 0, 0.7, 0, 0.85, 0, 0.7, 0.7,
    0.75, 0, 0.7, 0, 0.9, 0, 0.7, 0.7,
    0.65, 0.65, 0.65, 0.65, 0.85, 0, 0.8, 0,
  ],
  // Mocking cartoon trombone "womp" chords
  brass: [
    null, null, null, null, [48, 51, 55], null, null, null,
    null, null, null, null, null, null, [53, 56, 60], null,
    null, null, null, null, [55, 59, 62], null, null, null,
    [48, 51, 55], null, null, null, [55, 59, 62], null, null, null,
  ],
  kick: [
    0.55, 0, 0, 0, 0.5, 0, 0, 0,
    0.55, 0, 0, 0, 0.5, 0, 0, 0,
    0.55, 0, 0, 0, 0.5, 0, 0, 0,
    0.6, 0, 0, 0, 0.55, 0, 0, 0,
  ],
  snare: [
    0, 0, 0, 0, 0, 0, 0.35, 0,
    0, 0, 0, 0, 0, 0, 0.38, 0,
    0, 0, 0, 0, 0, 0, 0.4, 0,
    0, 0, 0.32, 0, 0.42, 0, 0.3, 0,
  ],
  hat: Array.from({ length: 32 }, () => 0),
  // Light comedic ticking clock / woodblock
  wood: [
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 0, 1, 0, 2, 1,
    1, 0, 2, 0, 1, 0, 2, 0,
    1, 0, 2, 0, 2, 1, 2, 0,
  ],
};

// 6) CHEEKY 1950s RETRO ACME TV COMMERCIAL JINGLE ('ad_mock', 144 BPM, C major -> 2.5s!)
const AD_MOCK_THEME: ThemeScore = {
  steps: 16,
  leadStyle: 'ad_mock',
  bassStyle: 'tuba',
  bass: [
    // C -> Am -> F -> G7 -> C!
    48, 0, 52, 0, 45, 0, 48, 0,
    41, 0, 43, 0, 48, 0, 48, 0,
  ],
  lead: [
    // "Buy A-C-M-E! It's swell, ding-DING!"
    72, 76, 79, 84, 81, 0, 76, 79,
    77, 74, 79, 83, 84, 0, 88, 0,
  ],
  leadDurSteps: [
    0.75, 0.75, 0.75, 0.9, 0.85, 0, 0.75, 0.75,
    0.75, 0.75, 0.8, 0.85, 1.3, 0, 1.4, 0,
  ],
  brass: [
    [60, 64, 67], null, null, null, [57, 60, 64], null, null, null,
    [57, 60, 65], null, [59, 62, 67], null, [60, 64, 67, 72], null, [60, 64, 67, 72], null,
  ],
  kick: [
    0.75, 0, 0, 0, 0.7, 0, 0, 0,
    0.75, 0, 0.7, 0, 0.85, 0, 0, 0,
  ],
  snare: [
    0, 0, 0.55, 0, 0, 0, 0.55, 0,
    0, 0, 0.65, 0, 0.7, 0, 0.6, 0,
  ],
  hat: [
    1, 0, 1, 0, 1, 0, 1, 0,
    1, 0, 1, 0, 1, 0, 1, 0,
  ],
  wood: [
    0, 0, 2, 0, 0, 0, 2, 0,
    0, 0, 1, 2, 2, 0, 2, 0,
  ],
};

function getThemeScore(theme: MusicTheme): ThemeScore {
  switch (theme) {
    case 'menu':
      return MENU_THEME;
    case 'canyon':
      return CANYON_THEME;
    case 'alley':
      return ALLEY_THEME;
    case 'alps':
      return ALPS_THEME;
    case 'minigame':
      return MINIGAME_THEME;
    case 'caught':
      return CAUGHT_THEME;
    case 'ad_mock':
      return AD_MOCK_THEME;
    case 'park':
    default:
      return PARK_THEME;
  }
}

export class MusicManager {
  private readonly sound: SoundManager;
  private musicMuted: boolean;
  private musicVolume: number;

  private masterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private hatBuffer: AudioBuffer | null = null;
  private wiredCtx: AudioContext | null = null;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private activeTheme: MusicTheme = 'menu';
  private activeParams: MusicParams;
  private caughtStingEndsAt = 0;
  private contextLost = false;
  private documentHidden = false;
  private disposed = false;

  constructor(sound: SoundManager) {
    this.sound = sound;
    this.musicMuted = this.readFlag(STORAGE_KEYS.musicMuted);
    this.musicVolume = this.readVolume(STORAGE_KEYS.musicVolume, DEFAULT_MUSIC_VOLUME);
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

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(volume: number, options?: { autoUnmute?: boolean }): number {
    const next = clampAudioVolume(volume, this.musicVolume);
    this.musicVolume = next;
    this.writeNumber(STORAGE_KEYS.musicVolume, next);
    if (options?.autoUnmute && next > 0 && this.musicMuted) {
      this.musicMuted = false;
      this.writeFlag(STORAGE_KEYS.musicMuted, false);
    }
    if (this.musicMuted || this.sound.isMuted()) {
      this.stopScheduler();
    } else if (this.wiredCtx && this.masterGain && this.musicFilter) {
      this.applyBusParameters(this.wiredCtx, this.activeParams, 0.025);
      if (this.activeParams.shouldPlay && !this.disposed && !this.contextLost && !this.documentHidden) {
        this.ensureBusAndStart();
      }
    }
    return this.musicVolume;
  }

  public getEffectiveMusicGain(baseGain = this.activeParams.gain): number {
    if (this.musicMuted || this.sound.isMuted() || !this.activeParams.shouldPlay) return 0;
    return baseGain * this.musicVolume;
  }

  public isSchedulerRunning(): boolean {
    return this.schedulerTimer !== null;
  }

  public getActiveTheme(): MusicTheme {
    return this.activeTheme;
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
      if (nextParams.theme !== 'caught') {
        this.caughtStingEndsAt = 0;
      }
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
    } else if (themeChanged) {
      // Snap cleanly into the new mood's bar 1 without waiting on an old long note
      this.nextNoteTime = ctx.currentTime + 0.03;
    }
  }

  /**
   * Iconic Looney Tunes 4-note muted-trombone "WAH - WAH - WAH - WAAAAAH" gag
   * (Bb3 -> A3 -> Ab3 -> G3 with wah filter sweep, downward pitch bend & comic vibrato
   * on the long final note), delayed 0.35s past the initial net slam so it rings out
   * unmistakably before handing off cleanly into the sneaky comedic 'caught' Continue loop.
   */
  public playCaughtSting(): void {
    if (this.disposed || this.musicMuted || this.sound.isMuted() || this.contextLost || this.documentHidden) {
      return;
    }
    const ctx = this.sound.getContext();
    if (!ctx || ctx.state !== 'running') return;
    this.ensureBus(ctx);
    if (!this.musicFilter || !this.masterGain) return;

    const now = ctx.currentTime;
    const stingStart = now + CAUGHT_STING_DELAY_SEC;
    const stingGain = Math.min(0.55, MUSIC_CAUGHT_GAIN * CAUGHT_STING_GAIN_MULT * this.musicVolume);

    this.caughtStingEndsAt = now + CAUGHT_STING_HANDOFF_SEC;
    this.masterGain.gain.cancelScheduledValues(now);
    // Keep bus low through the net-slam thud, then swell prominently for the trombone gag
    this.masterGain.gain.setTargetAtTime(0.04 * this.musicVolume, now, 0.025);
    this.masterGain.gain.setTargetAtTime(stingGain, stingStart - 0.04, 0.03);
    this.musicFilter.frequency.setTargetAtTime(MUSIC_CAUGHT_FILTER_HZ, now, 0.03);

    // 4 classic descending chromatic muted-trombone notes: Bb3 -> A3 -> Ab3 -> G3
    const noteSpecs = [
      { midi: CAUGHT_STING_NOTES_MIDI[0], offset: 0.0, dur: 0.28, droop: 0.965, vibrato: false, gain: 0.32 },
      { midi: CAUGHT_STING_NOTES_MIDI[1], offset: 0.31, dur: 0.28, droop: 0.965, vibrato: false, gain: 0.32 },
      { midi: CAUGHT_STING_NOTES_MIDI[2], offset: 0.62, dur: 0.28, droop: 0.960, vibrato: false, gain: 0.33 },
      { midi: CAUGHT_STING_NOTES_MIDI[3], offset: 0.93, dur: 0.72, droop: 0.91, vibrato: true, gain: 0.38 },
    ];

    for (const n of noteSpecs) {
      const t = stingStart + n.offset;
      const startHz = midiToFreq(n.midi);
      const endHz = startHz * n.droop;

      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      const wahFilter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sawtooth';
      sub.type = 'triangle';

      osc.frequency.setValueAtTime(startHz * 1.015, t);
      osc.frequency.exponentialRampToValueAtTime(startHz, t + 0.04);
      osc.frequency.exponentialRampToValueAtTime(endHz, t + n.dur);

      sub.frequency.setValueAtTime((startHz * 1.015) * 0.5, t);
      sub.frequency.exponentialRampToValueAtTime(startHz * 0.5, t + 0.04);
      sub.frequency.exponentialRampToValueAtTime(endHz * 0.5, t + n.dur);
      subGain.gain.value = 0.42;

      // Muted-trombone "WAH" resonant filter opening & closing on each note
      wahFilter.type = 'lowpass';
      wahFilter.Q.value = 3.2;
      wahFilter.frequency.setValueAtTime(520, t);
      wahFilter.frequency.exponentialRampToValueAtTime(n.vibrato ? 1550 : 1380, t + Math.min(0.11, n.dur * 0.38));
      wahFilter.frequency.exponentialRampToValueAtTime(540, t + n.dur);

      let lfo: OscillatorNode | null = null;
      let lfoGain: GainNode | null = null;
      if (n.vibrato) {
        lfo = ctx.createOscillator();
        lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 5.5;
        lfoGain.gain.setValueAtTime(0.0, t);
        lfoGain.gain.linearRampToValueAtTime(5.2, t + 0.16);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + n.dur + 0.03);
      }

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(n.gain, t + 0.032);
      env.gain.exponentialRampToValueAtTime(n.gain * 0.78, t + n.dur * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

      osc.connect(wahFilter);
      sub.connect(subGain);
      subGain.connect(wahFilter);
      wahFilter.connect(env);
      env.connect(this.musicFilter);

      const capturedLfo = lfo;
      const capturedLfoGain = lfoGain;
      osc.onended = () => {
        osc.disconnect();
        sub.disconnect();
        subGain.disconnect();
        wahFilter.disconnect();
        env.disconnect();
        capturedLfo?.disconnect();
        capturedLfoGain?.disconnect();
      };

      osc.start(t);
      sub.start(t);
      const stopAt = t + n.dur + 0.03;
      osc.stop(stopAt);
      sub.stop(stopAt);
    }

    // Hand off seamlessly into the sneaky comedic 'caught' Continue loop after the final "waaaaah"
    this.nextNoteTime = Math.max(this.nextNoteTime, now + CAUGHT_STING_HANDOFF_SEC);
  }

  /**
   * Crisp, joyful classic Looney Tunes banjo-brass closing cadence sting for Game Over.
   * Stops the loop cleanly first and settles quietly afterward.
   */
  public playGameOverFinale(): void {
    this.caughtStingEndsAt = 0;
    this.stopScheduler();
    if (this.disposed || this.musicMuted || this.sound.isMuted() || this.contextLost || this.documentHidden) {
      return;
    }
    const ctx = this.sound.getContext();
    if (!ctx || ctx.state !== 'running') return;
    this.ensureBus(ctx);
    if (!this.musicFilter || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(MUSIC_BASE_GAIN * 0.95 * this.musicVolume, now, 0.02);
    this.musicFilter.frequency.setTargetAtTime(MUSIC_FULL_FILTER_HZ, now, 0.03);

    // Classic G7 -> C major Looney Tunes banjo/xylophone run in warm mid-register
    const run = [
      { midi: 67, delay: 0.0, dur: 0.12, gain: 0.15 }, // G4
      { midi: 64, delay: 0.10, dur: 0.12, gain: 0.14 }, // E4
      { midi: 62, delay: 0.20, dur: 0.12, gain: 0.14 }, // D4
      { midi: 59, delay: 0.30, dur: 0.14, gain: 0.15 }, // B3
    ];
    for (const n of run) {
      this.scheduleLeadNote(ctx, this.musicFilter, n.midi, now + n.delay, n.dur, n.gain, 'park');
    }

    // Final warm C major brass "DA-DUNK!" button harmonized with SoundManager.playThatsAllFolks
    this.scheduleBrassStab(ctx, this.musicFilter, [55, 59, 62, 65], now + 0.44, 0.14, 0.12);
    this.scheduleBrassStab(ctx, this.musicFilter, [48, 55, 60, 64, 67], now + 0.62, 0.48, 0.15);
    this.scheduleLeadNote(ctx, this.musicFilter, 72, now + 0.62, 0.44, 0.16, 'park');
  }

  public dispose(): void {
    this.disposed = true;
    this.caughtStingEndsAt = 0;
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
    this.hatBuffer = null;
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
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    filter.connect(gain);
    gain.connect(ctx.destination);

    this.musicFilter = filter;
    this.masterGain = gain;

    // Pre-allocate short reusable brushed-snare noise buffer once per AudioContext
    const snareSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.095));
    const sBuf = ctx.createBuffer(1, snareSamples, ctx.sampleRate);
    const sData = sBuf.getChannelData(0);
    for (let i = 0; i < snareSamples; i++) {
      sData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snareSamples, 1.7);
    }
    this.noiseBuffer = sBuf;

    // Pre-allocate crisp tiny hi-hat buffer once per AudioContext
    const hatSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.032));
    const hBuf = ctx.createBuffer(1, hatSamples, ctx.sampleRate);
    const hData = hBuf.getChannelData(0);
    for (let i = 0; i < hatSamples; i++) {
      hData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / hatSamples, 2.2);
    }
    this.hatBuffer = hBuf;
  }

  private applyBusParameters(ctx: AudioContext, params: MusicParams, timeConstant = 0.07): void {
    if (!this.masterGain || !this.musicFilter) return;
    const now = ctx.currentTime;
    // Preserve the prominent 1.6x trombone spotlight while the caught sting plays out
    const targetGain =
      params.theme === 'caught' && now < this.caughtStingEndsAt
        ? Math.min(0.55, MUSIC_CAUGHT_GAIN * CAUGHT_STING_GAIN_MULT * this.musicVolume)
        : params.gain * this.musicVolume;
    this.masterGain.gain.setTargetAtTime(targetGain, now, timeConstant);
    this.musicFilter.frequency.setTargetAtTime(params.filterHz, now, 0.08);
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
      this.stepIndex = (this.stepIndex + 1) % score.steps;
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
    const swungT =
      score.swingOffset && step % 2 === 1
        ? t + eighthDur * score.swingOffset
        : t;

    const bassMidi = score.bass[step];
    if (bassMidi > 0) {
      this.scheduleBass(ctx, dest, bassMidi, swungT, eighthDur * 1.12, 0.23 * params.bassBoost, score.bassStyle);
    }

    const leadMidi = score.lead[step];
    if (leadMidi > 0) {
      const durSteps = Math.max(0.55, score.leadDurSteps[step] || 0.85);
      const shifted = getEffectiveLeadMidi(leadMidi, params.theme, params.melodySemitoneShift);
      const vol = params.melodySemitoneShift > 0 ? 0.155 : 0.175;
      this.scheduleLeadNote(ctx, dest, shifted, swungT, eighthDur * durSteps, vol, score.leadStyle);
    }

    const stab = score.brass[step];
    if (stab && stab.length > 0) {
      const boost = params.dangerUrgent ? 1.28 : 1.0;
      const stabDur = Math.max(0.08, eighthDur * (params.theme === 'ad_mock' ? 1.15 : 0.85));
      this.scheduleBrassStab(ctx, dest, stab, swungT, stabDur, 0.095 * boost);
    } else if (params.dangerUrgent && step % 8 === 6) {
      // Extra urgent off-beat brass stab hit when Dogcatcher closes in!
      const urgentChord =
        params.theme === 'canyon'
          ? [57, 61, 64]
          : params.theme === 'alley'
            ? [58, 62, 65, 68]
            : params.theme === 'alps'
              ? [62, 66, 69, 72]
              : [59, 62, 67];
      this.scheduleBrassStab(ctx, dest, urgentChord, swungT, Math.max(0.07, eighthDur * 0.65), 0.085);
    }

    if (params.percBoost > 0.05) {
      const kick = score.kick[step];
      if (kick > 0) {
        this.scheduleKick(ctx, dest, swungT, 0.30 * kick * Math.min(1.25, params.percBoost));
      }

      const snare = score.snare[step];
      if (snare > 0 && this.noiseBuffer) {
        const snareBoost = params.dangerUrgent ? 1.22 : 1.0;
        this.scheduleBrushSnare(ctx, dest, swungT, 0.11 * snare * params.percBoost * snareBoost);
      }

      const hat = score.hat[step];
      if (hat > 0 && this.hatBuffer) {
        this.scheduleHiHat(ctx, dest, swungT, 0.065 * params.percBoost);
        if (hat === 2) {
          this.scheduleHiHat(ctx, dest, swungT + eighthDur * 0.5, 0.048 * params.percBoost);
        }
      }

      const wood = score.wood[step];
      if (wood > 0) {
        this.scheduleWoodblock(ctx, dest, wood === 2, swungT, 0.072 * params.percBoost);
      }

      const sleigh = score.sleigh?.[step] ?? 0;
      if (sleigh > 0 && this.hatBuffer) {
        this.scheduleSleighBell(ctx, dest, swungT, 0.052 * sleigh * Math.min(1.25, params.percBoost));
      }
    }
  }

  private scheduleKick(ctx: AudioContext, dest: AudioNode, t: number, volume: number): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    // Punchy cartoon kick thump
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.09);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

    osc.connect(env);
    env.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + 0.13);
  }

  private scheduleHiHat(ctx: AudioContext, dest: AudioNode, t: number, volume: number): void {
    if (!this.hatBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.hatBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;

    const env = ctx.createGain();
    env.gain.setValueAtTime(volume, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);

    src.connect(hp);
    hp.connect(env);
    env.connect(dest);
    src.onended = () => {
      src.disconnect();
      hp.disconnect();
      env.disconnect();
    };
    src.start(t);
    src.stop(t + 0.035);
  }

  private scheduleBass(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    t: number,
    dur: number,
    volume: number,
    style: ThemeScore['bassStyle']
  ): void {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = style === 'pizz' || style === 'upright' ? 'sine' : 'triangle';

    if (style === 'bassoon') {
      // Comedic trombone/bassoon swoop
      osc.frequency.setValueAtTime(freq * 1.07, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.055);
    } else if (style === 'upright') {
      // Woody plucked double-bass finger attack
      osc.frequency.setValueAtTime(freq * 1.06, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.028);
    } else if (style === 'slap' || style === 'gallop') {
      // Snappy slap-tuba punch
      osc.frequency.setValueAtTime(freq * 1.12, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.035);
    } else {
      osc.frequency.setValueAtTime(freq * 1.045, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.042);
    }

    const safeDur = Math.max(
      0.075,
      style === 'pizz' ? dur * 0.85 : style === 'upright' ? dur * 1.38 : dur
    );
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    osc.connect(env);
    env.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + safeDur + 0.02);
  }

  private scheduleBrassStab(
    ctx: AudioContext,
    dest: AudioNode,
    chordMidi: ReadonlyArray<number>,
    t: number,
    dur: number,
    volume: number
  ): void {
    const perNoteGain = volume / Math.max(1, chordMidi.length);
    const safeDur = Math.max(0.07, dur);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(2200, t);
    lpf.frequency.exponentialRampToValueAtTime(1150, t + safeDur);
    lpf.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(1, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    lpf.connect(env);
    env.connect(dest);

    let lastOsc: OscillatorNode | null = null;
    const oscs: OscillatorNode[] = [];
    for (const midi of chordMidi) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi), t);
      g.gain.value = perNoteGain;
      osc.connect(g);
      g.connect(lpf);
      osc.onended = () => {
        osc.disconnect();
        g.disconnect();
        if (osc === lastOsc) {
          lpf.disconnect();
          env.disconnect();
        }
      };
      oscs.push(osc);
      lastOsc = osc;
    }

    const stopAt = t + safeDur + 0.02;
    for (const osc of oscs) {
      osc.start(t);
      osc.stop(stopAt);
    }
  }

  private scheduleLeadNote(
    ctx: AudioContext,
    dest: AudioNode,
    midi: number,
    t: number,
    dur: number,
    volume: number,
    style: ThemeScore['leadStyle']
  ): void {
    const freq = midiToFreq(midi);
    const safeDur = Math.max(0.07, dur);

    // Warm sine/triangle layered voice (no harsh raw square waves)
    const body = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    const env = ctx.createGain();

    body.type =
      style === 'park' || style === 'alps' || style === 'ad_mock' ? 'triangle' : 'sine';
    shimmer.type = 'triangle';

    if (style === 'canyon') {
      // Twangy desert pluck micro-bend (warmed for phone speakers)
      body.frequency.setValueAtTime(freq * 1.03, t);
      body.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.14;
    } else if (style === 'alley') {
      // Cheeky midnight noir clarinet (hollow warm woodwind via soft 3x odd harmonic)
      body.frequency.setValueAtTime(freq * 0.988, t);
      body.frequency.exponentialRampToValueAtTime(freq, t + 0.026);
      shimmer.frequency.setValueAtTime(freq * 3, t);
      shimmerGain.gain.value = 0.075;
    } else if (style === 'alps') {
      // Playful alpine accordion / brass-reed yodel-bounce!
      body.frequency.setValueAtTime(freq * 0.97, t);
      body.frequency.exponentialRampToValueAtTime(freq, t + 0.022);
      shimmer.frequency.setValueAtTime(freq * 1.5, t);
      shimmerGain.gain.value = 0.11;
    } else if (style === 'caught') {
      // Sneaky tip-toe pizzicato pluck
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.09;
    } else if (style === 'ad_mock') {
      // Warm 1950s TV chime sparkle
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.13;
    } else if (style === 'menu') {
      // Warm soft marimba lobby tone
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.08;
    } else if (style === 'minigame') {
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.13;
    } else {
      // Warm Sunny Park xylophone/clarinet sparkle
      body.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);
      shimmerGain.gain.value = 0.12;
    }

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.008);
    env.gain.exponentialRampToValueAtTime(volume * 0.42, t + Math.min(safeDur * 0.45, 0.07));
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

  private scheduleSleighBell(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    volume: number
  ): void {
    if (!this.hatBuffer) return;

    // Band-passed metallic shake shimmer
    const src = ctx.createBufferSource();
    src.buffer = this.hatBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4800;
    bp.Q.value = 2.8;

    const noiseEnv = ctx.createGain();
    noiseEnv.gain.setValueAtTime(0.0001, t);
    noiseEnv.gain.linearRampToValueAtTime(volume, t + 0.004);
    noiseEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    src.connect(bp);
    bp.connect(noiseEnv);
    noiseEnv.connect(dest);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      noiseEnv.disconnect();
    };
    src.start(t);
    src.stop(t + 0.062);

    // Twin soft high sleigh-bell chime partials (E7 / G7 softened)
    const chimeA = ctx.createOscillator();
    const chimeB = ctx.createOscillator();
    const chimeEnv = ctx.createGain();
    chimeA.type = 'sine';
    chimeB.type = 'sine';
    chimeA.frequency.setValueAtTime(2637, t);
    chimeB.frequency.setValueAtTime(3136, t);

    chimeEnv.gain.setValueAtTime(0.0001, t);
    chimeEnv.gain.linearRampToValueAtTime(volume * 0.28, t + 0.003);
    chimeEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    chimeA.connect(chimeEnv);
    chimeB.connect(chimeEnv);
    chimeEnv.connect(dest);
    chimeA.onended = () => {
      chimeA.disconnect();
      chimeB.disconnect();
      chimeEnv.disconnect();
    };
    chimeA.start(t);
    chimeB.start(t);
    chimeA.stop(t + 0.062);
    chimeB.stop(t + 0.062);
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

  private readVolume(key: string, fallback: number): number {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const raw = localStorage.getItem(key);
      if (raw === null || raw.trim() === '') return fallback;
      return clampAudioVolume(Number(raw), fallback);
    } catch {
      return fallback;
    }
  }

  private writeNumber(key: string, value: number): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, String(Number(value.toFixed(3))));
      }
    } catch {
      // Ignore storage errors
    }
  }
}
