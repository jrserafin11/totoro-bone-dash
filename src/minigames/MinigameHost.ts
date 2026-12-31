import type { SoundManager } from '../audio/SoundManager';
import type { MinigameRewardResult } from '../game/config';
import type { BiomeId, DogBreedId, DogSkinId } from '../game/types';
import { createBoneBazookaBlastMinigame } from './BoneBazookaBlast';
import { createLongDogSnakeMinigame } from './LongDogSnake';

export type MinigameResult = MinigameRewardResult;

export interface MinigameContext {
  stageId: BiomeId;
  scoreMultiplier: number;
  bankMult: number;
  soundManager: SoundManager;
  container: HTMLElement;
  breedId?: DogBreedId;
  skinId?: DogSkinId;
}

export interface MinigameHandle {
  setPaused?: (paused: boolean) => void;
  dispose: () => void;
}

export interface MinigameModule {
  id: string;
  label: string;
  supportedStages?: BiomeId[];
  mount: (ctx: MinigameContext, complete: (result: MinigameResult) => void) => MinigameHandle;
}

/**
 * Pluggable host for Secret Detour bonus minigames (alternating Long-Dog Snake & Bone Bazooka Blast).
 * Manages the full-screen fade curtain (#minigame-fade-overlay) and isolated DOM mount
 * (#minigame-host-root) inside #hud-root without modifying locked Ready/Playing/Pause UI.
 */
export class MinigameHost {
  private readonly hostRoot: HTMLElement;
  private readonly fadeOverlay: HTMLElement;
  private readonly modules: MinigameModule[] = [];
  private readonly defaultModules: MinigameModule[] = [
    createLongDogSnakeMinigame(),
    createBoneBazookaBlastMinigame(),
  ];
  private activeHandle: MinigameHandle | null = null;
  private activeComplete: ((result: MinigameResult) => void) | null = null;
  private activeFinished = false;
  private paused = false;
  private lastPlayedId: string | null = null;

  constructor(hudRoot: HTMLElement) {
    this.hostRoot = document.createElement('div');
    this.hostRoot.id = 'minigame-host-root';
    this.hostRoot.className = 'minigame-host-root hidden';
    hudRoot.appendChild(this.hostRoot);

    this.fadeOverlay = document.createElement('div');
    this.fadeOverlay.id = 'minigame-fade-overlay';
    this.fadeOverlay.className = 'minigame-fade-overlay';
    this.fadeOverlay.style.opacity = '0';
    this.fadeOverlay.style.pointerEvents = 'none';
    hudRoot.appendChild(this.fadeOverlay);
  }

  public register(module: MinigameModule): void {
    const existingIdx = this.modules.findIndex((m) => m.id === module.id);
    if (existingIdx >= 0) {
      this.modules[existingIdx] = module;
    } else {
      this.modules.push(module);
    }
  }

  public unregister(id: string): void {
    const idx = this.modules.findIndex((m) => m.id === id);
    if (idx >= 0) {
      this.modules.splice(idx, 1);
    }
  }

  public getRegisteredModules(): readonly MinigameModule[] {
    return this.modules;
  }

  public getDefaultModules(): readonly MinigameModule[] {
    return this.defaultModules;
  }

  public getLastPlayedId(): string | null {
    return this.lastPlayedId;
  }

  public setFadeOpacity(alpha: number): void {
    const clamped = Math.max(0, Math.min(1, alpha));
    this.fadeOverlay.style.transition = '';
    this.fadeOverlay.style.opacity = clamped.toFixed(3);
    this.fadeOverlay.style.pointerEvents = clamped > 0.02 ? 'auto' : 'none';
  }

  public isActive(): boolean {
    return this.activeHandle !== null;
  }

  public launch(
    stageId: BiomeId,
    scoreMultiplier: number,
    bankMult: number,
    soundManager: SoundManager,
    onComplete: (result: MinigameResult) => void,
    preferredId?: string,
    breedId: DogBreedId = 'dachshund',
    skinId: DogSkinId = 'classic'
  ): string {
    this.abort();

    const customEligible = this.modules.filter(
      (m) => !m.supportedStages || m.supportedStages.includes(stageId)
    );
    const defaultEligible = this.defaultModules.filter(
      (m) => !m.supportedStages || m.supportedStages.includes(stageId)
    );
    const pool = customEligible.length > 0 ? customEligible : defaultEligible;

    let chosen: MinigameModule | undefined;
    if (preferredId) {
      chosen =
        customEligible.find((m) => m.id === preferredId) ??
        defaultEligible.find((m) => m.id === preferredId);
    }
    if (!chosen && pool.length > 0) {
      const candidates =
        pool.length > 1 && this.lastPlayedId
          ? pool.filter((m) => m.id !== this.lastPlayedId)
          : pool;
      const pickFrom = candidates.length > 0 ? candidates : pool;
      chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)];
    }
    if (!chosen) {
      chosen = createFallbackStashMinigame();
    }
    this.lastPlayedId = chosen.id;

    this.hostRoot.innerHTML = '';
    this.hostRoot.classList.remove('hidden');
    this.activeFinished = false;
    this.activeComplete = onComplete;
    this.paused = false;

    const completeOnce = (result: MinigameResult): void => {
      if (this.activeFinished) return;
      this.activeFinished = true;
      const cb = this.activeComplete;
      this.activeComplete = null;
      this.setFadeOpacity(1);
      this.cleanupActiveHandle();
      cb?.(result);
    };

    const ctx: MinigameContext = {
      stageId,
      scoreMultiplier,
      bankMult,
      soundManager,
      container: this.hostRoot,
      breedId,
      skinId,
    };

    this.activeHandle = chosen.mount(ctx, completeOnce);
    if (this.paused) {
      this.activeHandle.setPaused?.(true);
    }

    // Reveal the newly mounted minigame cleanly so the fade curtain never blocks controls
    this.fadeOverlay.style.transition = 'opacity 0.22s ease';
    this.fadeOverlay.style.opacity = '0';
    this.fadeOverlay.style.pointerEvents = 'none';

    return chosen.id;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.activeHandle?.setPaused?.(paused);
  }

  public abort(): void {
    this.activeFinished = true;
    this.activeComplete = null;
    this.cleanupActiveHandle();
  }

  private cleanupActiveHandle(): void {
    const handle = this.activeHandle;
    this.activeHandle = null;
    if (handle) {
      try {
        handle.dispose();
      } catch {
        // Ensure DOM teardown even if a pluggable minigame throws during dispose
      }
    }
    this.hostRoot.innerHTML = '';
    this.hostRoot.classList.add('hidden');
  }

  public dispose(): void {
    this.abort();
    this.setFadeOpacity(0);
    this.hostRoot.remove();
    this.fadeOverlay.remove();
  }
}

/**
 * Clean temporary placeholder minigame used whenever no custom MinigameModule
 * (e.g., Long-Dog Snake) is registered yet. Completes cleanly on tap/Space/Enter
 * or after 1.8s (pause-safe), cleaning up all DOM nodes, listeners, and timers.
 */
function createFallbackStashMinigame(): MinigameModule {
  return {
    id: 'fallback_secret_stash',
    label: 'Secret Stash',
    mount(ctx, complete): MinigameHandle {
      const isPark = ctx.stageId === 'park';
      const isAlley = ctx.stageId === 'alley';
      const isAlps = ctx.stageId === 'alps';
      const badgeLabel = isPark
        ? '🌿 GARDEN TUNNEL'
        : isAlley
          ? '🌙 BRICK CELLAR'
          : isAlps
            ? '❄️ GLACIER ICE CAVE'
            : '⛏️ ACME GOLD MINE';
      const bonusBones = 8;
      const bonusScore = 150 * Math.max(1, ctx.scoreMultiplier);

      const card = document.createElement('div');
      card.className = 'minigame-fallback-card';
      card.innerHTML = `
        <div class="mg-fallback-badge">${badgeLabel}</div>
        <div class="mg-fallback-title">SECRET STASH FOUND!</div>
        <div class="mg-fallback-rewards">
          <span>🦴 +${bonusBones} Bones</span>
          <span>⭐ +${Math.floor(bonusScore)}</span>
          <span>⚡ Power Full!</span>
        </div>
        <button type="button" class="comic-btn primary mg-fallback-btn" id="btn-mg-fallback-go">
          GRAB STASH &amp; DASH!
        </button>
      `;
      ctx.container.appendChild(card);

      let elapsed = 0;
      let paused = false;
      let finished = false;
      let lastTick = performance.now();
      let rafId = 0;

      const finish = (): void => {
        if (finished) return;
        finished = true;
        complete({
          cleared: true,
          bonusBones,
          bonusScore,
          refillPower: true,
          headline: 'SECRET STASH!',
        });
      };

      const btn = card.querySelector('#btn-mg-fallback-go') as HTMLButtonElement | null;
      const onClick = (e: Event): void => {
        e.stopPropagation();
        finish();
      };
      const onKeyDown = (e: KeyboardEvent): void => {
        if (paused) return;
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          finish();
        }
      };

      btn?.addEventListener('click', onClick);
      window.addEventListener('keydown', onKeyDown, true);

      const tick = (now: number): void => {
        if (finished) return;
        const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
        lastTick = now;
        if (!paused) {
          elapsed += dt;
          if (elapsed >= 1.8) {
            finish();
            return;
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      return {
        setPaused(nextPaused: boolean): void {
          paused = nextPaused;
          lastTick = performance.now();
        },
        dispose(): void {
          finished = true;
          cancelAnimationFrame(rafId);
          btn?.removeEventListener('click', onClick);
          window.removeEventListener('keydown', onKeyDown, true);
          card.remove();
        },
      };
    },
  };
}
