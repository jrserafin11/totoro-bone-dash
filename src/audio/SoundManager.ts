import { clampAudioVolume, DEFAULT_SFX_VOLUME, STORAGE_KEYS } from '../game/config';
import type { DogBreedId, PowerUpId } from '../game/types';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private sfxBusCtx: AudioContext | null = null;
  private muted: boolean;
  private sfxMuted: boolean;
  private sfxVolume: number;

  constructor() {
    this.muted = this.readFlag(STORAGE_KEYS.muted);
    this.sfxMuted = this.readFlag(STORAGE_KEYS.sfxMuted);
    this.sfxVolume = this.readVolume(STORAGE_KEYS.sfxVolume, DEFAULT_SFX_VOLUME);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.writeFlag(STORAGE_KEYS.muted, muted);
    this.syncSfxGain();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.writeFlag(STORAGE_KEYS.sfxMuted, muted);
    this.syncSfxGain();
  }

  public toggleSfxMuted(): boolean {
    this.setSfxMuted(!this.sfxMuted);
    return this.sfxMuted;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(volume: number, options?: { autoUnmute?: boolean }): number {
    const next = clampAudioVolume(volume, this.sfxVolume);
    this.sfxVolume = next;
    this.writeNumber(STORAGE_KEYS.sfxVolume, next);
    if (options?.autoUnmute && next > 0 && this.sfxMuted) {
      this.sfxMuted = false;
      this.writeFlag(STORAGE_KEYS.sfxMuted, false);
    }
    this.syncSfxGain();
    return this.sfxVolume;
  }

  public getEffectiveSfxGain(): number {
    if (this.muted || this.sfxMuted) return 0;
    return this.sfxVolume;
  }

  public playVolumePreview(): void {
    // Tiny soft cartoon chime so players feel the updated SFX level immediately
    this.playTone(460, 620, 0.085, 'triangle', 0.14);
  }

  public getContext(): AudioContext | null {
    return this.ensureContext();
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx) {
      this.ensureSfxBus(ctx);
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    }
  }

  private ensureSfxBus(ctx: AudioContext): GainNode {
    if (this.sfxBusCtx === ctx && this.sfxGain) {
      return this.sfxGain;
    }
    this.sfxBusCtx = ctx;
    const gain = ctx.createGain();
    gain.gain.value = this.getEffectiveSfxGain();
    gain.connect(ctx.destination);
    this.sfxGain = gain;
    return gain;
  }

  private getSfxDestination(ctx: AudioContext): AudioNode {
    return this.ensureSfxBus(ctx);
  }

  private syncSfxGain(): void {
    if (!this.sfxGain || !this.sfxBusCtx) return;
    const now = this.sfxBusCtx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, 0.02);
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

  public playBoneStart(): void {
    // Crunchy double snap + ascending cartoon chirp
    this.playTone(320, 620, 0.14, 'triangle', 0.18);
    this.playNoise(0.06, 1200, 0.16);
    setTimeout(() => this.playTone(540, 880, 0.12, 'sine', 0.14), 70);
  }

  public playSpotted(): void {
    // Classic Looney Tunes springy boing!
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.40);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playJump(): void {
    // Slide-whistle up!
    this.playTone(360, 1080, 0.18, 'sine', 0.16);
  }

  public playLand(): void {
    this.playTone(170, 75, 0.08, 'triangle', 0.11);
  }

  public playSlide(): void {
    this.playNoise(0.16, 950, 0.12);
    this.playTone(460, 180, 0.16, 'sine', 0.10);
  }

  public playLaneSwitch(): void {
    this.playTone(320, 460, 0.06, 'sine', 0.08);
  }

  public playTurn(): void {
    this.playTone(380, 740, 0.12, 'triangle', 0.14);
    this.playNoise(0.08, 1600, 0.08);
  }

  public playCollectBone(streak = 0): void {
    const pitch = Math.min(1150, 620 + (streak % 6) * 65);
    this.playTone(pitch, pitch * 1.28, 0.09, 'sine', 0.14);
  }

  public playCollectChicken(): void {
    this.playTone(523, 659, 0.09, 'triangle', 0.16);
    setTimeout(() => this.playTone(659, 880, 0.14, 'triangle', 0.16), 75);
    setTimeout(() => this.playTone(880, 1046, 0.18, 'sine', 0.14), 150);
  }

  public playCollectSalmon(): void {
    const notes = [587, 740, 880, 1175];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.06, 0.13, 'triangle', 0.15), idx * 55);
    });
  }

  public playStumble(): void {
    // Cartoon bonk + dizzy descending warble
    this.playTone(230, 82, 0.18, 'sawtooth', 0.22);
    this.playNoise(0.10, 650, 0.18);
    setTimeout(() => this.playTone(620, 390, 0.22, 'sine', 0.10), 90);
  }

  public playHydrantSplash(): void {
    this.playNoise(0.32, 1800, 0.18);
    this.playTone(280, 120, 0.22, 'triangle', 0.16);
  }

  public playRcCarIncoming(): void {
    // Playful electric toy-motor whirr + double cartoon mini-horn chirp
    this.playTone(260, 540, 0.34, 'triangle', 0.14);
    setTimeout(() => this.playTone(920, 1040, 0.08, 'sine', 0.14), 80);
    setTimeout(() => this.playTone(920, 1040, 0.10, 'sine', 0.15), 200);
  }

  public playRcBump(): void {
    this.playTone(680, 420, 0.14, 'square', 0.14);
    this.playStumble();
  }

  public playCapture(): void {
    // Classic descending cartoon slide whistle + net thump
    this.playTone(980, 190, 0.56, 'sine', 0.18);
    setTimeout(() => {
      this.playTone(160, 62, 0.18, 'square', 0.16);
      this.playNoise(0.14, 700, 0.18);
    }, 340);
  }

  public playFootstep(): void {
    this.playTone(190 + Math.random() * 45, 110, 0.03, 'triangle', 0.045);
  }

  public playAnvilWhistle(): void {
    // Classic Looney Tunes descending falling whistle with light vibrato
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 1.05;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1750, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + dur);

    harm.type = 'triangle';
    harm.frequency.setValueAtTime(875, now);
    harm.frequency.exponentialRampToValueAtTime(130, now + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(14, now);
    lfoGain.gain.setValueAtTime(28, now);
    lfo.connect(lfoGain).connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.002, now + dur);

    harmGain.gain.setValueAtTime(0.04, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain).connect(this.getSfxDestination(ctx));
    harm.connect(harmGain).connect(this.getSfxDestination(ctx));

    lfo.start(now);
    osc.start(now);
    harm.start(now);
    lfo.stop(now + dur + 0.02);
    osc.stop(now + dur + 0.02);
    harm.stop(now + dur + 0.02);
  }

  public playAnvilSlam(): void {
    // Heavy metallic cartoon CLANG + ground thud
    this.playTone(150, 48, 0.22, 'triangle', 0.24);
    this.playNoise(0.16, 650, 0.22);
    this.playTone(880, 860, 0.34, 'sine', 0.11);
    this.playTone(1318, 1290, 0.28, 'triangle', 0.08);
    this.playTone(1975, 1930, 0.22, 'sine', 0.06);
  }

  public playMissionComplete(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.04, 0.14, 'triangle', 0.15), idx * 65);
    });
  }

  public playStampEarned(): void {
    // Crisp rubber-stamp thump + sparkling chime
    this.playTone(170, 65, 0.11, 'square', 0.15);
    this.playNoise(0.07, 500, 0.14);
    setTimeout(() => this.playTone(784, 820, 0.15, 'triangle', 0.14), 90);
    setTimeout(() => this.playTone(1175, 1220, 0.22, 'sine', 0.15), 165);
  }

  public playSprinklerWarn(): void {
    // Crisp high-pressure hiss warning
    this.playNoise(0.18, 2400, 0.11);
    this.playTone(540, 820, 0.14, 'sine', 0.08);
  }

  public playSprinklerSpray(): void {
    // Bubbly cartoon lawn sprinkler splash
    this.playNoise(0.32, 1650, 0.14);
    this.playTone(320, 580, 0.16, 'triangle', 0.09);
  }

  public playIceCreamJingle(): void {
    // Cheerful 5-note cartoon ice cream truck chime: E5-G5-C6-B5-G5
    const notes = [659, 784, 1046, 988, 784];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.01, 0.14, 'triangle', 0.13), idx * 90);
    });
  }

  public playPowerReady(): void {
    const notes = [587, 880, 1175];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 1.03, 0.14, 'sine', 0.14), idx * 55);
    });
  }

  public playPowerActivate(power: PowerUpId): void {
    if (power === 'magnet') {
      this.playTone(220, 660, 0.28, 'triangle', 0.16);
      setTimeout(() => this.playTone(440, 880, 0.22, 'sine', 0.15), 90);
    } else if (power === 'bark') {
      this.playBarkShockwave(true);
    } else if (power === 'bubble') {
      this.playBubbleCast();
    } else if (power === 'slowmo') {
      this.playSlowmoCast();
    } else if (power === 'glide') {
      this.playGlideCast();
    } else if (power === 'burrow') {
      this.playBurrowCast();
    } else {
      // Rising Looney turbo zoomies swoosh + bright power chord
      this.playTone(280, 1480, 0.36, 'sawtooth', 0.12);
      this.playNoise(0.26, 1500, 0.13);
      setTimeout(() => this.playTone(784, 1568, 0.24, 'triangle', 0.15), 120);
    }
  }

  public playBarkShockwave(isInitial = true): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const scale = isInitial ? 1.0 : 0.72;

    // Punchy Looney Tunes cartoon dog bark: formant-filtered sawtooth snap
    const barkOsc = ctx.createOscillator();
    const barkFilter = ctx.createBiquadFilter();
    const barkGain = ctx.createGain();
    barkOsc.type = 'sawtooth';
    barkOsc.frequency.setValueAtTime(290, now);
    barkOsc.frequency.exponentialRampToValueAtTime(460, now + 0.045);
    barkOsc.frequency.exponentialRampToValueAtTime(185, now + 0.17);

    barkFilter.type = 'bandpass';
    barkFilter.frequency.setValueAtTime(720, now);
    barkFilter.frequency.exponentialRampToValueAtTime(360, now + 0.17);
    barkFilter.Q.value = 2.6;

    barkGain.gain.setValueAtTime(0.001, now);
    barkGain.gain.linearRampToValueAtTime(0.24 * scale, now + 0.018);
    barkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    barkOsc.connect(barkFilter).connect(barkGain).connect(this.getSfxDestination(ctx));
    barkOsc.start(now);
    barkOsc.stop(now + 0.21);

    this.playNoise(0.06, 1300, 0.12 * scale);
    this.playTone(160, 52, 0.22, 'triangle', 0.22 * scale);
    this.playTone(680, 1240, 0.24, 'sine', 0.11 * scale);
  }

  public playBarkBlastPop(comboCount = 1): void {
    if (this.muted || !this.getReadyContext()) return;
    const step = Math.min(8, Math.max(0, comboCount - 1));
    const freq = 520 + step * 55;
    this.playTone(freq, freq * 1.38, 0.095, 'triangle', 0.095);
    this.playTone(210, 115, 0.07, 'sine', 0.075);
  }

  public playBubbleCast(): void {
    if (this.muted || !this.getReadyContext()) return;
    this.playTone(280, 740, 0.22, 'sine', 0.16);
    setTimeout(() => this.playTone(540, 1080, 0.14, 'triangle', 0.12), 70);
    setTimeout(() => this.playTone(880, 1320, 0.11, 'sine', 0.09), 130);
  }

  public playBubbleBounce(): void {
    if (this.muted || !this.getReadyContext()) return;
    this.playTone(220, 690, 0.16, 'sine', 0.19);
    setTimeout(() => this.playTone(620, 380, 0.12, 'triangle', 0.13), 55);
    setTimeout(() => this.playTone(760, 1160, 0.11, 'sine', 0.11), 110);
  }

  public playBubblePop(): void {
    if (this.muted || !this.getReadyContext()) return;
    this.playTone(340, 980, 0.085, 'sine', 0.18);
    this.playNoise(0.075, 1950, 0.16);
    setTimeout(() => this.playTone(460, 210, 0.11, 'triangle', 0.11), 35);
  }

  public playSlowmoCast(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Cartoon time-warp downward bend + golden scent shimmer chime
    this.playTone(820, 240, 0.32, 'sine', 0.17);
    this.playNoise(0.08, 2200, 0.09);
    setTimeout(() => this.playTone(523, 784, 0.18, 'triangle', 0.12), 85);
  }

  public playSlowmoEnd(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Crisp time-resume snap-back sweep
    this.playTone(260, 880, 0.18, 'triangle', 0.14);
    setTimeout(() => this.playTone(988, 1318, 0.12, 'sine', 0.11), 65);
  }

  public playGlideCast(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Cartoon airy ear-flap lift swoosh + bright sunny sky chime
    this.playNoise(0.18, 1650, 0.13);
    this.playTone(280, 760, 0.24, 'triangle', 0.15);
    setTimeout(() => this.playTone(659, 1046, 0.16, 'sine', 0.11), 75);
  }

  public playGlideFlap(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Crisp mid-air double-jump ear-flap thump + short rising whoosh
    this.playTone(180, 420, 0.11, 'triangle', 0.16);
    this.playNoise(0.12, 1900, 0.11);
    setTimeout(() => this.playTone(520, 880, 0.09, 'sine', 0.09), 30);
  }

  public playGlideDrop(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Quick cartoon downward dive swoop
    this.playTone(620, 190, 0.13, 'triangle', 0.14);
    this.playNoise(0.10, 1300, 0.10);
  }

  public playBurrowCast(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Cartoon digging dive-in thump + earthy dirt scratch burst
    this.playTone(340, 92, 0.22, 'triangle', 0.18);
    this.playNoise(0.16, 620, 0.17);
    setTimeout(() => this.playNoise(0.11, 880, 0.14), 65);
    setTimeout(() => this.playTone(180, 120, 0.1, 'square', 0.08), 110);
  }

  public playBurrowTreasureDig(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Quick earthy dig scratch + bright golden treasure chime
    this.playNoise(0.06, 820, 0.10);
    this.playTone(660, 990, 0.09, 'triangle', 0.13);
    setTimeout(() => this.playTone(880, 1320, 0.11, 'sine', 0.11), 55);
  }

  public playBurrowPopUp(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Joyful cartoon springy pop-up eruption + soil puff + golden flourish
    this.playNoise(0.14, 760, 0.16);
    this.playTone(170, 740, 0.19, 'triangle', 0.18);
    setTimeout(() => this.playTone(587, 988, 0.14, 'sine', 0.12), 70);
    setTimeout(() => this.playTone(880, 1318, 0.12, 'sine', 0.11), 120);
  }

  public playTrampolineBoing(): void {
    if (this.muted || !this.getReadyContext()) return;
    // Classic Looney Tunes coiled spring boing + bright launch sparkle
    this.playTone(165, 620, 0.14, 'sine', 0.22);
    setTimeout(() => this.playTone(560, 290, 0.11, 'sine', 0.16), 95);
    setTimeout(() => this.playTone(300, 960, 0.16, 'triangle', 0.18), 165);
    setTimeout(() => this.playTone(1046, 1318, 0.12, 'sine', 0.12), 210);
  }

  public playSmashObstacle(): void {
    // Punchy Looney Tunes obstacle bash
    this.playTone(320, 120, 0.14, 'square', 0.16);
    this.playNoise(0.12, 900, 0.16);
    setTimeout(() => this.playTone(620, 960, 0.10, 'triangle', 0.12), 40);
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  public playDetourEnter(): void {
    // Playful cartoon tunnel whoosh
    this.playTone(420, 140, 0.28, 'sine', 0.14);
    this.playTone(620, 210, 0.22, 'triangle', 0.08);
    this.playNoise(0.24, 520, 0.09);
  }

  public playDetourExit(): void {
    // Upbeat pop-out fanfare
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.21);
    }
  }

  public playMinigameStart(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.24);
    }
  }

  public playSnakeChomp(length: number): void {
    this.playNoise(0.045, 1900, 0.08);
    const base = 360 + Math.min(Math.max(0, length), 14) * 34;
    this.playTone(base, base + 180, 0.11, 'triangle', 0.13);
  }

  public playMinigameJackpot(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      const dur = i === notes.length - 1 ? 0.42 : 0.18;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
    // Warm final chord shimmer
    const chord = [783.99, 1046.5];
    const chordStart = now + 0.28;
    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, chordStart);
      gain.gain.setValueAtTime(0.06, chordStart);
      gain.gain.exponentialRampToValueAtTime(0.001, chordStart + 0.48);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(chordStart);
      osc.stop(chordStart + 0.5);
    }
  }

  public playMinigameBonk(): void {
    this.playNoise(0.08, 420, 0.1);
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.34);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playBazookaFire(): void {
    // Punchy cartoon cork-pop + air-whoosh
    this.playNoise(0.075, 1150, 0.09);
    this.playTone(230, 74, 0.12, 'triangle', 0.16);
  }

  public playBazookaTargetHit(isGolden: boolean, streak: number): void {
    if (isGolden) {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const pitchBoost = Math.min(streak, 8) * 28;
      const notes = [659.25 + pitchBoost, 880 + pitchBoost, 1174.66 + pitchBoost];
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.045;
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain).connect(this.getSfxDestination(ctx));
        osc.start(t);
        osc.stop(t + 0.2);
      }
      return;
    }

    // Woody cartoon cutout bonk scaled slightly with streak
    const lift = Math.min(Math.max(0, streak - 1), 6) * 32;
    this.playNoise(0.04, 1500, 0.06);
    this.playTone(390 + lift, 170 + lift * 0.4, 0.09, 'triangle', 0.14);
    this.playTone(280 + lift, 470 + lift, 0.07, 'sine', 0.08);
  }

  public playBazookaBombPuff(): void {
    // Playful cartoon soot-puff + goofy boop (non-punishing decoy)
    this.playNoise(0.16, 320, 0.14);
    this.playTone(195, 62, 0.24, 'sawtooth', 0.10);
    this.playTone(140, 88, 0.18, 'triangle', 0.11);
  }

  public playContinueRevive(): void {
    // Upward cartoon spring-boing
    this.playTone(190, 540, 0.24, 'triangle', 0.16);
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 880.0];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.08 + i * 0.075;
      const dur = i === notes.length - 1 ? 0.36 : 0.16;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  }

  public playAdBreakJingle(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'square';
      const t = now + i * 0.068;
      const dur = i === notes.length - 1 ? 0.28 : 0.11;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(i === notes.length - 1 ? 0.12 : 0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  public playThatsAllFolks(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Playful comical descending-then-resolving slide whistle note
    const slideOsc = ctx.createOscillator();
    const slideGain = ctx.createGain();
    slideOsc.type = 'sine';
    slideOsc.frequency.setValueAtTime(520, now);
    slideOsc.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    slideOsc.frequency.exponentialRampToValueAtTime(392, now + 0.34);
    slideGain.gain.setValueAtTime(0.11, now);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    slideOsc.connect(slideGain).connect(this.getSfxDestination(ctx));
    slideOsc.start(now);
    slideOsc.stop(now + 0.4);

    // Vintage warm closing cartoon cadence (G -> C major chord)
    const melody = [
      { freq: 392.0, t: 0.26, dur: 0.16, vol: 0.11 },
      { freq: 493.88, t: 0.38, dur: 0.16, vol: 0.11 },
      { freq: 523.25, t: 0.5, dur: 0.55, vol: 0.13 },
      { freq: 329.63, t: 0.5, dur: 0.55, vol: 0.09 },
      { freq: 261.63, t: 0.5, dur: 0.55, vol: 0.1 },
    ];
    for (const note of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + note.t;
      osc.frequency.setValueAtTime(note.freq, start);
      gain.gain.setValueAtTime(note.vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    }
  }

  public playCountdownTick(num: 3 | 2 | 1): void {
    const freq = num === 3 ? 440 : num === 2 ? 554.37 : 659.25;
    this.playTone(freq * 0.92, freq * 1.06, 0.13, 'triangle', 0.15);
  }

  public playCountdownGo(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 880.0, 1108.73, 1318.5];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      const t = now + i * 0.025;
      const dur = 0.28;
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(i === 0 ? 0.055 : 0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  public playTrashcanRattle(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [980, 1420, 1180, 1690];
    freqs.forEach((f, i) => {
      const t = now + i * 0.042;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.085);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.11);
    });
    this.playNoise(0.14, 2400, 0.09);
  }

  public playPianoCrash(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic discordant Looney Tunes piano-key slam + resonant string twang
    const chord = [130.8, 155.6, 185.0, 246.9, 311.1, 415.3, 554.4];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * (idx > 3 ? 1.04 : 1.0), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.55);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.55);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(filter).connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.62);
    });
    this.playTone(115, 42, 0.24, 'sine', 0.28);
    this.playNoise(0.22, 1100, 0.18);
  }

  public playBoulderRumble(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Low rolling canyon stone thump + sandy gravel rumble
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + 0.4);
    this.playNoise(0.32, 460, 0.15);
    this.playTone(92, 44, 0.22, 'sine', 0.14);
  }

  public playMineCartRattle(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Brisk Old West rail clack-clack + metallic cart jingle
    const clacks = [540, 720, 560, 810];
    clacks.forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.065);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.085);
    });
    this.playNoise(0.18, 1650, 0.09);
  }

  public playSteamHiss(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // High-contrast pressurized manhole steam hiss (filtered white noise + faint metallic grate ping)
    const duration = 0.42;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = i < sampleCount * 0.12 ? i / (sampleCount * 0.12) : 1 - (i - sampleCount * 0.12) / (sampleCount * 0.88);
      data[i] = (Math.random() * 2 - 1) * Math.max(0, env);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter).connect(gain).connect(this.getSfxDestination(ctx));
    src.start(now);

    // Subtle grate pressure chime
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
    og.gain.setValueAtTime(0.07, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(og).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPenguinSlide(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Playful comic penguin "noot-noot!" chirps + frosty belly-slide whoosh
    const chirps: [number, number, number][] = [
      [0, 520, 790],
      [0.105, 640, 440],
    ];
    for (const [offset, f0, f1] of chirps) {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + 0.085);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.11);
    }
    this.playNoise(0.18, 2600, 0.08);
  }

  public playSnowballRumble(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft muffled tumbling snowball thump + packed-snow whoosh
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(104, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.20, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + 0.40);
    this.playNoise(0.32, 680, 0.14);
  }

  public playIcicleShatter(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp crystalline glacier icicle shatter pings + high-frequency frost burst
    const freqs = [1760, 2349, 3136, 4186];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.022;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.22);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(this.getSfxDestination(ctx));
      osc.start(t);
      osc.stop(t + 0.26);
    });
    this.playNoise(0.22, 4200, 0.14);
  }

  public playIceDrift(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Bright crisp skate-on-ice shing + sparkling reward ping
    const duration = 0.24;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(4800, now + duration);
    filter.Q.value = 2.0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter).connect(gain).connect(this.getSfxDestination(ctx));
    src.start(now);

    this.playTone(1046, 1568, 0.16, 'triangle', 0.10);
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || this.sfxMuted) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return ctx;
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain).connect(this.getSfxDestination(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUpgradeLevelUp(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dest = this.getSfxDestination(ctx);
    // Joyful ascending cartoon arpeggio (C5 -> E5 -> G5 -> C6)
    const notes = [
      { freq: 523.25, offset: 0.0, dur: 0.14, vol: 0.13 },
      { freq: 659.25, offset: 0.065, dur: 0.15, vol: 0.14 },
      { freq: 783.99, offset: 0.13, dur: 0.18, vol: 0.15 },
      { freq: 1046.5, offset: 0.2, dur: 0.34, vol: 0.17 },
    ];
    for (const note of notes) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq * 0.98, start);
      osc.frequency.exponentialRampToValueAtTime(note.freq, start + 0.03);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(note.vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    }

    // Crisp sparkle sine overtone on the top note
    const sparkStart = now + 0.2;
    const sparkOsc = ctx.createOscillator();
    const sparkGain = ctx.createGain();
    sparkOsc.type = 'sine';
    sparkOsc.frequency.setValueAtTime(1567.98, sparkStart);
    sparkOsc.frequency.exponentialRampToValueAtTime(2093.0, sparkStart + 0.28);
    sparkGain.gain.setValueAtTime(0.001, sparkStart);
    sparkGain.gain.linearRampToValueAtTime(0.08, sparkStart + 0.02);
    sparkGain.gain.exponentialRampToValueAtTime(0.001, sparkStart + 0.32);
    sparkOsc.connect(sparkGain).connect(dest);
    sparkOsc.start(sparkStart);
    sparkOsc.stop(sparkStart + 0.35);
  }

  public playBatteryCharge(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dest = this.getSfxDestination(ctx);

    // Crisp electric surge sweep
    const surgeOsc = ctx.createOscillator();
    const surgeGain = ctx.createGain();
    surgeOsc.type = 'sawtooth';
    surgeOsc.frequency.setValueAtTime(320, now);
    surgeOsc.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
    const surgeFilter = ctx.createBiquadFilter();
    surgeFilter.type = 'lowpass';
    surgeFilter.frequency.setValueAtTime(2200, now);
    surgeGain.gain.setValueAtTime(0.001, now);
    surgeGain.gain.linearRampToValueAtTime(0.085, now + 0.03);
    surgeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    surgeOsc.connect(surgeFilter).connect(surgeGain).connect(dest);
    surgeOsc.start(now);
    surgeOsc.stop(now + 0.26);

    const triOsc = ctx.createOscillator();
    const triGain = ctx.createGain();
    triOsc.type = 'triangle';
    triOsc.frequency.setValueAtTime(360, now);
    triOsc.frequency.exponentialRampToValueAtTime(1240, now + 0.2);
    triGain.gain.setValueAtTime(0.11, now);
    triGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    triOsc.connect(triGain).connect(dest);
    triOsc.start(now);
    triOsc.stop(now + 0.24);

    // Bright cartoon power-full chord sparkle
    const chord = [880.0, 1174.66, 1567.98];
    for (let i = 0; i < chord.length; i++) {
      const start = now + 0.12 + i * 0.03;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(chord[i], start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(i === 2 ? 0.095 : 0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.36);
    }
  }

  public playPackPurchase(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dest = this.getSfxDestination(ctx);

    // Cheerful cartoon shop-bag pop
    this.playTone(260, 520, 0.08, 'triangle', 0.12);

    // Two-note cash-register sparkle (G5 -> C6) + bright G6 ding
    const notes = [
      { freq: 783.99, offset: 0.03, dur: 0.14, vol: 0.12, type: 'triangle' as OscillatorType },
      { freq: 1046.5, offset: 0.1, dur: 0.24, vol: 0.14, type: 'triangle' as OscillatorType },
      { freq: 1567.98, offset: 0.12, dur: 0.3, vol: 0.085, type: 'sine' as OscillatorType },
    ];
    for (const note of notes) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(note.vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    }
  }

  public playHeadstartLaunch(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dest = this.getSfxDestination(ctx);

    // Deep cartoon ignition boom
    this.playTone(140, 48, 0.34, 'sawtooth', 0.16);
    this.playTone(110, 42, 0.3, 'sine', 0.22);

    // Rising rocket whoosh / whistle sweep
    const whistle = ctx.createOscillator();
    const whistleGain = ctx.createGain();
    whistle.type = 'triangle';
    whistle.frequency.setValueAtTime(260, now + 0.02);
    whistle.frequency.exponentialRampToValueAtTime(1180, now + 0.42);
    whistleGain.gain.setValueAtTime(0.001, now + 0.02);
    whistleGain.gain.linearRampToValueAtTime(0.14, now + 0.09);
    whistleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    whistle.connect(whistleGain).connect(dest);
    whistle.start(now + 0.02);
    whistle.stop(now + 0.48);

    // Sweeping filtered rocket roar noise
    const duration = 0.56;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const p = i / sampleCount;
      const env = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88;
      data[i] = (Math.random() * 2 - 1) * Math.max(0, env);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + duration);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter).connect(nGain).connect(dest);
    noise.start(now);

    // Bright heroic launch fanfare (C5 -> G5 -> C6)
    const fanfare = [
      { freq: 523.25, offset: 0.08, dur: 0.16, vol: 0.12 },
      { freq: 783.99, offset: 0.17, dur: 0.18, vol: 0.13 },
      { freq: 1046.5, offset: 0.27, dur: 0.36, vol: 0.15 },
    ];
    for (const note of fanfare) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(note.vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    }
  }

  public playBreedEmote(breedId: DogBreedId): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.getSfxDestination(ctx);

    if (breedId === 'husky') {
      // Unmistakable dramatic cartoon wolf howl ("AWOOOOO!") with gentle vibrato
      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscMain.type = 'triangle';
      oscHarm.type = 'sine';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.34);
      filter.frequency.exponentialRampToValueAtTime(840, now + 1.25);
      filter.Q.value = 1.6;

      oscMain.frequency.setValueAtTime(290, now);
      oscMain.frequency.exponentialRampToValueAtTime(640, now + 0.30);
      oscMain.frequency.setValueAtTime(640, now + 0.78);
      oscMain.frequency.exponentialRampToValueAtTime(360, now + 1.26);

      oscHarm.frequency.setValueAtTime(580, now);
      oscHarm.frequency.exponentialRampToValueAtTime(1280, now + 0.30);
      oscHarm.frequency.setValueAtTime(1280, now + 0.78);
      oscHarm.frequency.exponentialRampToValueAtTime(720, now + 1.26);

      lfo.type = 'sine';
      lfo.frequency.value = 6.5;
      lfoGain.gain.setValueAtTime(2, now);
      lfoGain.gain.linearRampToValueAtTime(14, now + 0.35);
      lfoGain.gain.linearRampToValueAtTime(6, now + 1.25);
      lfo.connect(lfoGain);
      lfoGain.connect(oscMain.frequency);

      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.28;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.14);
      gain.gain.setValueAtTime(0.16, now + 0.80);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.32);

      oscMain.connect(filter);
      oscHarm.connect(harmGain).connect(filter);
      filter.connect(gain).connect(dest);

      oscMain.start(now);
      oscHarm.start(now);
      lfo.start(now);
      oscMain.stop(now + 1.36);
      oscHarm.stop(now + 1.36);
      lfo.stop(now + 1.36);
      return;
    }

    if (breedId === 'corgi') {
      // Playful high-pitched Corgi yip-yip + bouncy wiggle trill
      const yips = [
        { t: 0, f0: 660, f1: 980, d: 0.09 },
        { t: 0.14, f0: 720, f1: 1090, d: 0.10 },
        { t: 0.32, f0: 540, f1: 820, d: 0.07 },
        { t: 0.41, f0: 620, f1: 920, d: 0.07 },
        { t: 0.50, f0: 740, f1: 1120, d: 0.11 },
      ];
      for (const y of yips) {
        const s = now + y.t;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(y.f0, s);
        osc.frequency.exponentialRampToValueAtTime(y.f1, s + y.d * 0.45);
        osc.frequency.exponentialRampToValueAtTime(y.f0 * 0.85, s + y.d);
        g.gain.setValueAtTime(0.001, s);
        g.gain.linearRampToValueAtTime(0.14, s + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, s + y.d);
        osc.connect(g).connect(dest);
        osc.start(s);
        osc.stop(s + y.d + 0.02);
      }
      return;
    }

    if (breedId === 'shiba') {
      // Crisp foxy Shiba yip + sparkly 360-spin chime whoosh
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g).connect(dest);
      osc.start(now);
      osc.stop(now + 0.22);

      this.playNoise(0.28, 1650, 0.09);
      const sparkles = [784, 987.77, 1174.66, 1567.98];
      sparkles.forEach((freq, idx) => {
        const s = now + 0.16 + idx * 0.06;
        const sp = ctx.createOscillator();
        const sg = ctx.createGain();
        sp.type = 'sine';
        sp.frequency.setValueAtTime(freq, s);
        sg.gain.setValueAtTime(0.001, s);
        sg.gain.linearRampToValueAtTime(0.11, s + 0.012);
        sg.gain.exponentialRampToValueAtTime(0.001, s + 0.2);
        sp.connect(sg).connect(dest);
        sp.start(s);
        sp.stop(s + 0.22);
      });
      return;
    }

    if (breedId === 'frenchie') {
      // Comical low Frenchie snort-grunt + chunky boing bounce
      const snort = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const sg = ctx.createGain();
      snort.type = 'sawtooth';
      snort.frequency.setValueAtTime(118, now);
      snort.frequency.linearRampToValueAtTime(195, now + 0.09);
      snort.frequency.linearRampToValueAtTime(102, now + 0.22);
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.16, now + 0.025);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      snort.connect(filter).connect(sg).connect(dest);
      snort.start(now);
      snort.stop(now + 0.28);
      this.playNoise(0.18, 460, 0.14);

      const boing = ctx.createOscillator();
      const bg = ctx.createGain();
      boing.type = 'sine';
      boing.frequency.setValueAtTime(210, now + 0.26);
      boing.frequency.exponentialRampToValueAtTime(340, now + 0.36);
      boing.frequency.exponentialRampToValueAtTime(180, now + 0.54);
      bg.gain.setValueAtTime(0.001, now + 0.26);
      bg.gain.linearRampToValueAtTime(0.15, now + 0.28);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      boing.connect(bg).connect(dest);
      boing.start(now + 0.26);
      boing.stop(now + 0.58);
      return;
    }

    // Classic Dachshund (Totoro): cheerful double bark ("Arf! Arf!") + happy hop chime
    for (const offset of [0, 0.19]) {
      const s = now + offset;
      const bark = ctx.createOscillator();
      const bg = ctx.createGain();
      bark.type = 'triangle';
      bark.frequency.setValueAtTime(offset === 0 ? 410 : 460, s);
      bark.frequency.exponentialRampToValueAtTime(offset === 0 ? 640 : 720, s + 0.05);
      bark.frequency.exponentialRampToValueAtTime(250, s + 0.13);
      bg.gain.setValueAtTime(0.001, s);
      bg.gain.linearRampToValueAtTime(0.18, s + 0.015);
      bg.gain.exponentialRampToValueAtTime(0.001, s + 0.14);
      bark.connect(bg).connect(dest);
      bark.start(s);
      bark.stop(s + 0.16);
    }
    this.playNoise(0.11, 1100, 0.09);
  }

  private playNoise(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter).connect(gain).connect(this.getSfxDestination(ctx));
    src.start(now);
  }
}
