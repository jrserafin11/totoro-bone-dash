import {
  getDogBreedDef,
  SNAKE_DURATION_SEC,
  SNAKE_GRID_SIZE,
  SNAKE_JACKPOT_BONUS_BONES,
  SNAKE_JACKPOT_BONUS_SCORE,
  SNAKE_LEAD_IN_SEC,
  SNAKE_PER_BONE_BONUS,
  SNAKE_PER_BONE_SCORE,
  SNAKE_RESULT_BANNER_SEC,
  SNAKE_STEP_INTERVAL_MIN,
  SNAKE_STEP_INTERVAL_START,
  SNAKE_SWIPE_THRESHOLD_PX,
  SNAKE_TARGET_BONES,
} from '../game/config';
import type { DogBreedId, DogSkinId } from '../game/types';
import type { MinigameHandle, MinigameModule, MinigameResult } from './MinigameHost';

export interface MinigameBreedVisualStyle {
  id: DogBreedId;
  primary: string;
  secondary: string;
  accent: string;
  innerEar: string;
  muzzle: string;
  paw: string;
  earStyle: 'floppy' | 'upright' | 'bat';
  tailStyle: 'rat' | 'nub' | 'donut' | 'stub' | 'plume';
  eyeIrisColor?: string;
  shortSnout: boolean;
}

export function getSnakeBreedStyle(breedId: DogBreedId = 'dachshund'): MinigameBreedVisualStyle {
  const def = getDogBreedDef(breedId);
  const innerEar =
    breedId === 'corgi'
      ? '#f6b2a6'
      : breedId === 'shiba'
        ? '#f4c49c'
        : breedId === 'frenchie'
          ? '#f2a7b0'
          : breedId === 'husky'
            ? '#e6bcc4'
            : '#c57d47';
  return {
    id: def.id,
    primary: def.coatPrimary,
    secondary: def.coatSecondary,
    accent: def.coatAccent,
    innerEar,
    muzzle: breedId === 'frenchie' ? '#25232b' : def.coatSecondary,
    paw: breedId === 'frenchie' ? def.coatPrimary : def.coatSecondary,
    earStyle: def.earStyle,
    tailStyle: def.tailStyle,
    eyeIrisColor: def.eyeIrisColor,
    shortSnout: breedId === 'frenchie',
  };
}

export type SnakeDir = 'up' | 'down' | 'left' | 'right';

export interface SnakeCell {
  x: number;
  y: number;
}

export type SnakeEndReason = 'none' | 'jackpot' | 'timeout' | 'wall_bonk' | 'self_bonk';
export type SnakePhase = 'lead_in' | 'playing' | 'ended';

export interface LongDogSnakeState {
  breedId: DogBreedId;
  skinId: DogSkinId;
  gridSize: number;
  segments: SnakeCell[];
  prevSegments: SnakeCell[];
  direction: SnakeDir;
  directionQueue: SnakeDir[];
  bone: SnakeCell | null;
  bonesEaten: number;
  targetBones: number;
  timeRemaining: number;
  leadInRemaining: number;
  stepAccum: number;
  phase: SnakePhase;
  endReason: SnakeEndReason;
  lastAtePos: SnakeCell | null;
}

const DIR_DELTAS: Record<SnakeDir, SnakeCell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const DIR_ANGLES: Record<SnakeDir, number> = {
  right: 0,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
};

export function isOppositeSnakeDir(a: SnakeDir, b: SnakeDir): boolean {
  return (
    (a === 'up' && b === 'down') ||
    (a === 'down' && b === 'up') ||
    (a === 'left' && b === 'right') ||
    (a === 'right' && b === 'left')
  );
}

export function getSnakeStepInterval(bonesEaten: number): number {
  const denom = Math.max(1, SNAKE_TARGET_BONES - 1);
  const t = Math.max(0, Math.min(1, bonesEaten / denom));
  return SNAKE_STEP_INTERVAL_START + (SNAKE_STEP_INTERVAL_MIN - SNAKE_STEP_INTERVAL_START) * t;
}

export interface TotoroPawAnchor {
  pair: 'front' | 'back';
  side: -1 | 1;
  x: number;
  y: number;
  angle: number;
}

export function computeTotoroPawAnchors(
  points: ReadonlyArray<{ x: number; y: number }>,
  bodyW: number,
  tile: number,
  animTime: number
): TotoroPawAnchor[] {
  if (points.length < 2) return [];

  const head = points[0];
  const shoulder = points[1];
  const fdx = head.x - shoulder.x;
  const fdy = head.y - shoulder.y;
  const frontAngle = Math.hypot(fdx, fdy) > 1e-4 ? Math.atan2(fdy, fdx) : 0;

  const frontBase =
    points.length === 2
      ? {
          x: shoulder.x + fdx * 0.38,
          y: shoulder.y + fdy * 0.38,
        }
      : {
          x: shoulder.x + Math.cos(frontAngle) * tile * 0.08,
          y: shoulder.y + Math.sin(frontAngle) * tile * 0.08,
        };

  const rump = points[points.length - 1];
  const preRump = points[points.length - 2];
  const bdx = preRump.x - rump.x;
  const bdy = preRump.y - rump.y;
  const backAngle = Math.hypot(bdx, bdy) > 1e-4 ? Math.atan2(bdy, bdx) : frontAngle;

  const anchors: TotoroPawAnchor[] = [];
  const specs: Array<{
    pair: 'front' | 'back';
    base: { x: number; y: number };
    angle: number;
    phaseOffset: number;
  }> = [
    { pair: 'front', base: frontBase, angle: frontAngle, phaseOffset: 0 },
    { pair: 'back', base: rump, angle: backAngle, phaseOffset: Math.PI },
  ];

  for (const spec of specs) {
    const nx = -Math.sin(spec.angle);
    const ny = Math.cos(spec.angle);
    const stride = Math.sin(animTime * 14 + spec.phaseOffset) * tile * 0.06;
    for (const side of [-1, 1] as const) {
      anchors.push({
        pair: spec.pair,
        side,
        x: spec.base.x + nx * side * bodyW * 0.56 + Math.cos(spec.angle) * stride * side,
        y: spec.base.y + ny * side * bodyW * 0.56 + Math.sin(spec.angle) * stride * side,
        angle: spec.angle,
      });
    }
  }

  return anchors;
}

export function spawnSnakeBone(
  segments: readonly SnakeCell[],
  gridSize: number,
  rng: () => number = Math.random
): SnakeCell | null {
  const occupied = new Set<number>();
  for (const seg of segments) {
    occupied.add(seg.y * gridSize + seg.x);
  }
  const free: SnakeCell[] = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!occupied.has(y * gridSize + x)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return null;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * free.length);
  return free[idx];
}

export function createLongDogSnakeState(
  rng: () => number = Math.random,
  breedId: DogBreedId = 'dachshund',
  skinId: DogSkinId = 'classic'
): LongDogSnakeState {
  const midY = Math.floor(SNAKE_GRID_SIZE / 2);
  const startSegments: SnakeCell[] = [
    { x: 4, y: midY },
    { x: 3, y: midY },
    { x: 2, y: midY },
  ];
  const preferredBone: SnakeCell = { x: 8, y: midY };
  const preferredOccupied = startSegments.some(
    (s) => s.x === preferredBone.x && s.y === preferredBone.y
  );
  const bone = preferredOccupied
    ? spawnSnakeBone(startSegments, SNAKE_GRID_SIZE, rng)
    : preferredBone;

  return {
    breedId,
    skinId,
    gridSize: SNAKE_GRID_SIZE,
    segments: startSegments.map((s) => ({ ...s })),
    prevSegments: startSegments.map((s) => ({ ...s })),
    direction: 'right',
    directionQueue: [],
    bone,
    bonesEaten: 0,
    targetBones: SNAKE_TARGET_BONES,
    timeRemaining: SNAKE_DURATION_SEC,
    leadInRemaining: SNAKE_LEAD_IN_SEC,
    stepAccum: 0,
    phase: 'lead_in',
    endReason: 'none',
    lastAtePos: null,
  };
}

export function queueSnakeDirection(state: LongDogSnakeState, dir: SnakeDir): boolean {
  if (state.phase === 'ended') return false;
  if (state.directionQueue.length >= 2) return false;
  const lastDir =
    state.directionQueue.length > 0
      ? state.directionQueue[state.directionQueue.length - 1]
      : state.direction;
  if (dir === lastDir || isOppositeSnakeDir(lastDir, dir)) return false;
  state.directionQueue.push(dir);
  return true;
}

export function stepSnakeGrid(
  state: LongDogSnakeState,
  rng: () => number = Math.random
): { ateBone: boolean; ended: boolean } {
  state.lastAtePos = null;
  if (state.phase === 'ended') {
    return { ateBone: false, ended: true };
  }

  if (state.directionQueue.length > 0) {
    const nextDir = state.directionQueue.shift()!;
    if (!isOppositeSnakeDir(state.direction, nextDir)) {
      state.direction = nextDir;
    }
  }

  const head = state.segments[0];
  const delta = DIR_DELTAS[state.direction];
  const nextHead: SnakeCell = { x: head.x + delta.x, y: head.y + delta.y };

  if (
    nextHead.x < 0 ||
    nextHead.x >= state.gridSize ||
    nextHead.y < 0 ||
    nextHead.y >= state.gridSize
  ) {
    state.phase = 'ended';
    state.endReason = 'wall_bonk';
    state.prevSegments = state.segments.map((s) => ({ ...s }));
    return { ateBone: false, ended: true };
  }

  const willEat =
    state.bone !== null && nextHead.x === state.bone.x && nextHead.y === state.bone.y;

  // Exclude the vacating tail tip when not growing so chasing your own tail feels fair
  const checkLength = willEat ? state.segments.length : state.segments.length - 1;
  for (let i = 0; i < checkLength; i++) {
    if (state.segments[i].x === nextHead.x && state.segments[i].y === nextHead.y) {
      state.phase = 'ended';
      state.endReason = 'self_bonk';
      state.prevSegments = state.segments.map((s) => ({ ...s }));
      return { ateBone: false, ended: true };
    }
  }

  const prev = state.segments.map((s) => ({ ...s }));
  if (willEat) {
    const tail = prev[prev.length - 1];
    prev.push({ ...tail });
  }
  state.prevSegments = prev;

  state.segments.unshift(nextHead);
  if (!willEat) {
    state.segments.pop();
    return { ateBone: false, ended: false };
  }

  state.bonesEaten += 1;
  state.lastAtePos = { ...nextHead };

  if (state.bonesEaten >= state.targetBones) {
    state.bone = null;
    state.phase = 'ended';
    state.endReason = 'jackpot';
    return { ateBone: true, ended: true };
  }

  state.bone = spawnSnakeBone(state.segments, state.gridSize, rng);
  return { ateBone: true, ended: false };
}

export function advanceSnakeSimulation(
  state: LongDogSnakeState,
  dt: number,
  rng: () => number = Math.random
): { stepsTaken: number; ateBones: number; ended: boolean; startedPlaying: boolean } {
  let stepsTaken = 0;
  let ateBones = 0;
  let startedPlaying = false;

  if (state.phase === 'ended' || dt <= 0) {
    return { stepsTaken, ateBones, ended: state.phase === 'ended', startedPlaying };
  }

  let remDt = dt;
  if (state.phase === 'lead_in') {
    if (remDt < state.leadInRemaining) {
      state.leadInRemaining -= remDt;
      return { stepsTaken, ateBones, ended: false, startedPlaying };
    }
    remDt -= state.leadInRemaining;
    state.leadInRemaining = 0;
    state.phase = 'playing';
    startedPlaying = true;
  }

  state.timeRemaining = Math.max(0, state.timeRemaining - remDt);
  state.stepAccum += remDt;

  while (state.phase === 'playing') {
    const interval = getSnakeStepInterval(state.bonesEaten);
    if (state.stepAccum < interval) break;
    state.stepAccum -= interval;
    const stepRes = stepSnakeGrid(state, rng);
    stepsTaken += 1;
    if (stepRes.ateBone) ateBones += 1;
    if (stepRes.ended) {
      return { stepsTaken, ateBones, ended: true, startedPlaying };
    }
  }

  if (state.phase === 'playing' && state.timeRemaining <= 0) {
    state.phase = 'ended';
    state.endReason = 'timeout';
    state.prevSegments = state.segments.map((s) => ({ ...s }));
    return { stepsTaken, ateBones, ended: true, startedPlaying };
  }

  return { stepsTaken, ateBones, ended: false, startedPlaying };
}

export function buildSnakeResult(
  state: Pick<LongDogSnakeState, 'bonesEaten' | 'endReason'>,
  scoreMultiplier: number
): MinigameResult {
  const mult = Math.max(1, scoreMultiplier);
  const eatenBones = state.bonesEaten * SNAKE_PER_BONE_BONUS;
  const eatenScore = state.bonesEaten * SNAKE_PER_BONE_SCORE * mult;

  if (state.endReason === 'jackpot') {
    return {
      cleared: true,
      bonusBones: eatenBones + SNAKE_JACKPOT_BONUS_BONES,
      bonusScore: eatenScore + SNAKE_JACKPOT_BONUS_SCORE * mult,
      refillPower: true,
      headline: 'JACKPOT! LONG DOG!',
    };
  }
  if (state.endReason === 'timeout') {
    return {
      cleared: false,
      bonusBones: eatenBones,
      bonusScore: eatenScore,
      refillPower: false,
      headline: "TIME'S UP!",
    };
  }
  return {
    cleared: false,
    bonusBones: eatenBones,
    bonusScore: eatenScore,
    refillPower: false,
    headline: 'TANGLED UP!',
  };
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export function createLongDogSnakeMinigame(): MinigameModule {
  return {
    id: 'long_dog_snake',
    label: 'Long-Dog Snake',
    supportedStages: ['park', 'canyon', 'alley', 'alps'],
    mount(ctx, complete): MinigameHandle {
      const isPark = ctx.stageId === 'park';
      const isAlley = ctx.stageId === 'alley';
      const isAlps = ctx.stageId === 'alps';
      const themeClass = isPark ? 'is-park' : isAlley ? 'is-alley' : isAlps ? 'is-alps' : 'is-canyon';
      const titleLabel = isPark
        ? '🌿 GARDEN HEDGE TUNNEL'
        : isAlley
          ? '🌙 ALLEY CELLAR'
          : isAlps
            ? '❄️ GLACIER ICE CAVE'
            : '⛏️ ACME GOLD MINE';
      const state = createLongDogSnakeState(
        Math.random,
        ctx.breedId ?? 'dachshund',
        ctx.skinId ?? 'classic'
      );
      const mult = Math.max(1, ctx.scoreMultiplier);

      const shell = document.createElement('div');
      shell.className = `snake-shell ${themeClass}`;
      shell.innerHTML = `
        <div class="snake-hud">
          <div class="snake-title-pill">${titleLabel}</div>
          <div class="snake-stats-row">
            <div class="snake-bone-pill" id="snake-bone-pill">🦴 0/${SNAKE_TARGET_BONES}</div>
            <div class="snake-timer-wrap">
              <div class="snake-timer-bar">
                <div class="snake-timer-fill" id="snake-timer-fill" style="width: 100%"></div>
              </div>
              <div class="snake-timer-text" id="snake-timer-text">${SNAKE_DURATION_SEC.toFixed(1)}s</div>
            </div>
          </div>
        </div>
        <div class="snake-board-wrap ${themeClass}" id="snake-board-wrap">
          <canvas class="snake-canvas" id="snake-canvas"></canvas>
          <div class="snake-lead-badge" id="snake-lead-badge">GO!</div>
          <div class="snake-result-banner hidden" id="snake-result-banner"></div>
        </div>
        <div class="snake-hint">
          <span class="snake-hint-touch">SWIPE TO STEER • EAT ${SNAKE_TARGET_BONES} BONES!</span>
          <span class="snake-hint-desktop">SWIPE OR ARROWS / WASD TO STEER</span>
        </div>
      `;
      ctx.container.appendChild(shell);

      const boardWrap = shell.querySelector('#snake-board-wrap') as HTMLElement;
      const canvas = shell.querySelector('#snake-canvas') as HTMLCanvasElement;
      const bonePill = shell.querySelector('#snake-bone-pill') as HTMLElement;
      const timerFill = shell.querySelector('#snake-timer-fill') as HTMLElement;
      const timerText = shell.querySelector('#snake-timer-text') as HTMLElement;
      const leadBadge = shell.querySelector('#snake-lead-badge') as HTMLElement;
      const resultBanner = shell.querySelector('#snake-result-banner') as HTMLElement;
      const c2d = canvas.getContext('2d');

      let boardPx = 320;
      const resizeCanvas = (): void => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isNarrow = vw <= 720;
        const horizPad = isNarrow ? 28 : 48;
        const vertReserve = isNarrow ? 176 : 196;
        const maxBoard = isNarrow ? 390 : 460;
        boardPx = Math.max(220, Math.min(vw - horizPad, vh - vertReserve, maxBoard));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        boardWrap.style.width = `${boardPx}px`;
        boardWrap.style.height = `${boardPx}px`;
        canvas.width = Math.round(boardPx * dpr);
        canvas.height = Math.round(boardPx * dpr);
        canvas.style.width = `${boardPx}px`;
        canvas.style.height = `${boardPx}px`;
        if (c2d) {
          c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      };
      resizeCanvas();

      const baseBreedStyle = getSnakeBreedStyle(ctx.breedId ?? 'dachshund');
      const skinId: DogSkinId = state.skinId;
      const breedStyle: MinigameBreedVisualStyle =
        skinId === 'golden'
          ? {
              ...baseBreedStyle,
              primary: '#ffd43b',
              secondary: '#ffe97d',
              accent: '#f59f00',
              innerEar: '#f59f00',
              muzzle: '#ffe97d',
              paw: '#f59f00',
            }
          : baseBreedStyle;
      const sparkles: SparkleParticle[] = [];
      const popups: FloatingPopup[] = [];
      let paused = false;
      let disposed = false;
      let finished = false;
      let endBannerShown = false;
      let endTimer = 0;
      let animTime = 0;
      let happyTongueTimer = 0;
      let shakeTimer = 0;
      let lastFrameMs = performance.now();
      let rafId = 0;

      ctx.soundManager.playMinigameStart();

      const spawnChompFx = (cell: SnakeCell, isJackpot: boolean): void => {
        const border = Math.round(boardPx * 0.068);
        const tile = (boardPx - border * 2) / state.gridSize;
        const cx = border + (cell.x + 0.5) * tile;
        const cy = border + (cell.y + 0.5) * tile;
        const count = isJackpot ? 24 : 10;
        const palette = isJackpot
          ? ['#ffd43b', '#ff6b9d', '#38bdf8', '#70e000', '#fff7ed']
          : ['#ffd43b', '#fff7ed', '#ff922b'];
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const spd = (isJackpot ? 95 : 55) + Math.random() * 85;
          sparkles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (isJackpot ? 30 : 12),
            life: 0,
            maxLife: 0.42 + Math.random() * 0.28,
            color: palette[i % palette.length],
            size: isJackpot ? 5 + Math.random() * 4 : 3.5 + Math.random() * 2.5,
          });
        }
        popups.push({
          x: cx,
          y: cy - tile * 0.35,
          text: isJackpot ? 'JACKPOT!' : `+${SNAKE_PER_BONE_BONUS} 🦴`,
          life: 0,
          maxLife: isJackpot ? 1.0 : 0.72,
          color: isJackpot ? '#ffd43b' : '#ffffff',
        });
      };

      const updateHud = (): void => {
        bonePill.textContent = `🦴 ${state.bonesEaten}/${state.targetBones}`;
        const pct = Math.max(0, Math.min(100, (state.timeRemaining / SNAKE_DURATION_SEC) * 100));
        timerFill.style.width = `${pct.toFixed(1)}%`;
        timerFill.classList.toggle('is-warn', state.timeRemaining < 6 && state.timeRemaining >= 3);
        timerFill.classList.toggle('is-urgent', state.timeRemaining < 3);
        timerText.textContent = `${state.timeRemaining.toFixed(1)}s`;
        leadBadge.classList.toggle('hidden', state.phase !== 'lead_in');
      };

      const showEndBanner = (): void => {
        if (endBannerShown) return;
        endBannerShown = true;
        const result = buildSnakeResult(state, mult);
        const modClass =
          state.endReason === 'jackpot'
            ? 'is-jackpot'
            : state.endReason === 'timeout'
              ? 'is-timeout'
              : 'is-bonk';
        resultBanner.className = `snake-result-banner ${modClass}`;
        resultBanner.innerHTML = `
          <div class="snake-res-title">${result.headline}</div>
          <div class="snake-res-pills">
            <span>🦴 +${result.bonusBones}</span>
            <span>⭐ +${Math.floor(result.bonusScore)}</span>
            ${result.refillPower ? '<span class="is-power">⚡ POWER FULL!</span>' : ''}
          </div>
        `;
        if (state.endReason === 'jackpot') {
          ctx.soundManager.playMinigameJackpot();
          spawnChompFx(state.segments[0], true);
        } else if (state.endReason === 'wall_bonk' || state.endReason === 'self_bonk') {
          ctx.soundManager.playMinigameBonk();
          shakeTimer = 0.28;
        }
      };

      const drawBoardBackground = (ctx2d: CanvasRenderingContext2D, border: number, inner: number, tile: number): void => {
        // Outer themed border frame
        if (isPark) {
          ctx2d.fillStyle = '#257029';
          ctx2d.fillRect(0, 0, boardPx, boardPx);

          // Leafy hedge bumps along border
          const step = border * 1.15;
          for (let pos = border * 0.5; pos <= boardPx - border * 0.4; pos += step) {
            const drawBump = (bx: number, by: number, shade: string) => {
              ctx2d.fillStyle = shade;
              ctx2d.beginPath();
              ctx2d.arc(bx, by, border * 0.56, 0, Math.PI * 2);
              ctx2d.fill();
            };
            drawBump(pos, border * 0.44, '#3da843');
            drawBump(pos, boardPx - border * 0.44, '#2d8a34');
            drawBump(border * 0.44, pos, '#3da843');
            drawBump(boardPx - border * 0.44, pos, '#2d8a34');
          }

          // Corner blossoms
          const flowerCols = ['#ffd43b', '#ff6b9d', '#fff7ed', '#ffd43b'];
          const corners = [
            [border * 0.52, border * 0.52],
            [boardPx - border * 0.52, border * 0.52],
            [border * 0.52, boardPx - border * 0.52],
            [boardPx - border * 0.52, boardPx - border * 0.52],
          ];
          for (let i = 0; i < corners.length; i++) {
            ctx2d.fillStyle = flowerCols[i];
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();
            ctx2d.arc(corners[i][0], corners[i][1], Math.max(4, border * 0.24), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          }

          // Courtyard grass checkerboard
          for (let y = 0; y < state.gridSize; y++) {
            for (let x = 0; x < state.gridSize; x++) {
              ctx2d.fillStyle = (x + y) % 2 === 0 ? '#6bc445' : '#5bb239';
              ctx2d.fillRect(border + x * tile, border + y * tile, tile + 0.5, tile + 0.5);
              if ((x * 7 + y * 13) % 9 === 0) {
                ctx2d.fillStyle = 'rgba(255,255,255,0.28)';
                ctx2d.beginPath();
                ctx2d.arc(
                  border + (x + 0.28) * tile,
                  border + (y + 0.72) * tile,
                  Math.max(1.5, tile * 0.08),
                  0,
                  Math.PI * 2
                );
                ctx2d.fill();
              }
            }
          }
        } else if (isAlley) {
          // Moonlit Alley Secret Brick Cellar border
          ctx2d.fillStyle = '#33293a';
          ctx2d.fillRect(0, 0, boardPx, boardPx);

          // Dark brick course pattern along border
          ctx2d.strokeStyle = '#1e1826';
          ctx2d.lineWidth = 1.8;
          ctx2d.strokeRect(border * 0.25, border * 0.25, boardPx - border * 0.5, boardPx - border * 0.5);
          const brickStep = Math.max(18, Math.round(border * 1.15));
          ctx2d.fillStyle = 'rgba(138, 92, 108, 0.34)';
          for (let bx = 2; bx < boardPx - 4; bx += brickStep) {
            ctx2d.fillRect(bx, 2, brickStep - 3, border * 0.42);
            ctx2d.fillRect(bx, boardPx - border * 0.42 - 2, brickStep - 3, border * 0.42);
          }
          for (let by = border * 0.5; by < boardPx - border * 0.5; by += brickStep * 0.85) {
            ctx2d.fillRect(2, by, border * 0.42, brickStep * 0.72);
            ctx2d.fillRect(boardPx - border * 0.42 - 2, by, border * 0.42, brickStep * 0.72);
          }

          // Cool moonlit slate/brick checkerboard floor
          for (let y = 0; y < state.gridSize; y++) {
            for (let x = 0; x < state.gridSize; x++) {
              ctx2d.fillStyle = (x + y) % 2 === 0 ? '#667799' : '#556686';
              ctx2d.fillRect(border + x * tile, border + y * tile, tile + 0.5, tile + 0.5);
              ctx2d.strokeStyle = 'rgba(24, 24, 38, 0.28)';
              ctx2d.lineWidth = 1;
              ctx2d.strokeRect(border + x * tile, border + y * tile, tile, tile);
              // Subtle pale moonlight sheen on alternating slabs
              if ((x * 5 + y * 9) % 11 === 0) {
                ctx2d.fillStyle = 'rgba(203, 213, 245, 0.16)';
                ctx2d.fillRect(border + x * tile + 2, border + y * tile + 2, tile - 4, Math.max(2, tile * 0.16));
              }
            }
          }

          // Warm amber alley-lantern glow pools & corner lanterns
          const corners = [
            [border, border],
            [boardPx - border, border],
            [border, boardPx - border],
            [boardPx - border, boardPx - border],
          ];
          for (const [cx, cy] of corners) {
            const grad = ctx2d.createRadialGradient(cx, cy, 2, cx, cy, tile * 2.8);
            grad.addColorStop(0, 'rgba(255, 198, 92, 0.30)');
            grad.addColorStop(0.55, 'rgba(255, 169, 77, 0.10)');
            grad.addColorStop(1, 'rgba(255, 169, 77, 0)');
            ctx2d.fillStyle = grad;
            ctx2d.fillRect(border, border, inner, inner);
          }
          for (const [cx, cy] of [
            [border * 0.52, border * 0.52],
            [boardPx - border * 0.52, border * 0.52],
            [border * 0.52, boardPx - border * 0.52],
            [boardPx - border * 0.52, boardPx - border * 0.52],
          ]) {
            ctx2d.fillStyle = '#ffbe55';
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();
            ctx2d.arc(cx, cy, Math.max(4.5, border * 0.25), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();

            ctx2d.fillStyle = '#fff3b0';
            ctx2d.beginPath();
            ctx2d.arc(cx - 1, cy - 1, Math.max(2, border * 0.11), 0, Math.PI * 2);
            ctx2d.fill();
          }
        } else if (isAlps) {
          // Snowy Alps Cozy Glacier Ice Cavern border
          ctx2d.fillStyle = '#1e3a5f';
          ctx2d.fillRect(0, 0, boardPx, boardPx);

          // Faceted cyan ice-crystal bevel frame
          ctx2d.strokeStyle = '#38bdf8';
          ctx2d.lineWidth = Math.max(2.5, border * 0.28);
          ctx2d.strokeRect(border * 0.34, border * 0.34, boardPx - border * 0.68, boardPx - border * 0.68);
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = 2;
          ctx2d.strokeRect(border * 0.16, border * 0.16, boardPx - border * 0.32, boardPx - border * 0.32);

          // Subtle crystalline triangular facets along border edges
          const facetStep = Math.max(24, Math.round(border * 1.4));
          for (let fx = 8; fx < boardPx - 8; fx += facetStep) {
            ctx2d.fillStyle = fx % (facetStep * 2) === 8 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(224, 242, 254, 0.42)';
            ctx2d.beginPath();
            ctx2d.moveTo(fx, 1);
            ctx2d.lineTo(fx + facetStep * 0.5, border * 0.62);
            ctx2d.lineTo(fx + facetStep, 1);
            ctx2d.closePath();
            ctx2d.fill();

            ctx2d.beginPath();
            ctx2d.moveTo(fx, boardPx - 1);
            ctx2d.lineTo(fx + facetStep * 0.5, boardPx - border * 0.62);
            ctx2d.lineTo(fx + facetStep, boardPx - 1);
            ctx2d.closePath();
            ctx2d.fill();
          }

          // High-contrast icy glacier-blue & deep-frost checkerboard (ivory bones & black/tan Totoro both pop!)
          for (let y = 0; y < state.gridSize; y++) {
            for (let x = 0; x < state.gridSize; x++) {
              ctx2d.fillStyle = (x + y) % 2 === 0 ? '#3b78a8' : '#2c608c';
              ctx2d.fillRect(border + x * tile, border + y * tile, tile + 0.5, tile + 0.5);
              ctx2d.strokeStyle = 'rgba(15, 23, 42, 0.25)';
              ctx2d.lineWidth = 1;
              ctx2d.strokeRect(border + x * tile, border + y * tile, tile, tile);
              // Crisp frosted ice-gleam diagonal highlight on alternating tiles
              if ((x * 5 + y * 11) % 7 === 0) {
                ctx2d.fillStyle = 'rgba(224, 242, 254, 0.16)';
                ctx2d.fillRect(border + x * tile + 2, border + y * tile + 2, tile - 4, Math.max(2, tile * 0.16));
              }
            }
          }

          // Warm chalet-lantern glow pools & corner lanterns
          const glowCorners = [
            [border, border],
            [boardPx - border, border],
            [border, boardPx - border],
            [boardPx - border, boardPx - border],
          ];
          for (const [cx, cy] of glowCorners) {
            const grad = ctx2d.createRadialGradient(cx, cy, 2, cx, cy, tile * 2.6);
            grad.addColorStop(0, 'rgba(255, 209, 102, 0.30)');
            grad.addColorStop(0.55, 'rgba(255, 159, 28, 0.10)');
            grad.addColorStop(1, 'rgba(255, 159, 28, 0)');
            ctx2d.fillStyle = grad;
            ctx2d.fillRect(border, border, inner, inner);
          }
          for (const [cx, cy] of [
            [border * 0.52, border * 0.52],
            [boardPx - border * 0.52, border * 0.52],
            [border * 0.52, boardPx - border * 0.52],
            [boardPx - border * 0.52, boardPx - border * 0.52],
          ]) {
            ctx2d.fillStyle = '#ff9f1c';
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();
            ctx2d.arc(cx, cy, Math.max(4.5, border * 0.25), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();

            ctx2d.fillStyle = '#fff3bf';
            ctx2d.beginPath();
            ctx2d.arc(cx - 1, cy - 1, Math.max(2, border * 0.11), 0, Math.PI * 2);
            ctx2d.fill();
          }
        } else {
          // Red Rock Canyon ACME Gold Mine wood-beam border
          ctx2d.fillStyle = '#4e2c16';
          ctx2d.fillRect(0, 0, boardPx, boardPx);

          // Timber grain & iron corner bolts
          ctx2d.strokeStyle = '#2e180b';
          ctx2d.lineWidth = 2;
          ctx2d.strokeRect(border * 0.3, border * 0.3, boardPx - border * 0.6, boardPx - border * 0.6);

          const corners = [
            [border * 0.5, border * 0.5],
            [boardPx - border * 0.5, border * 0.5],
            [border * 0.5, boardPx - border * 0.5],
            [boardPx - border * 0.5, boardPx - border * 0.5],
          ];
          for (const [cx, cy] of corners) {
            ctx2d.fillStyle = '#737b8c';
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2;
            ctx2d.beginPath();
            ctx2d.arc(cx, cy, Math.max(4, border * 0.24), 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          }

          // Warm wood-plank / sandstone checkerboard
          for (let y = 0; y < state.gridSize; y++) {
            for (let x = 0; x < state.gridSize; x++) {
              ctx2d.fillStyle = (x + y) % 2 === 0 ? '#bd7744' : '#a46132';
              ctx2d.fillRect(border + x * tile, border + y * tile, tile + 0.5, tile + 0.5);
              ctx2d.strokeStyle = 'rgba(46, 24, 11, 0.22)';
              ctx2d.lineWidth = 1;
              ctx2d.strokeRect(border + x * tile, border + y * tile, tile, tile);
            }
          }

          // Warm corner lantern glow pools
          for (const [cx, cy] of [
            [border, border],
            [boardPx - border, border],
            [border, boardPx - border],
            [boardPx - border, boardPx - border],
          ]) {
            const grad = ctx2d.createRadialGradient(cx, cy, 2, cx, cy, tile * 2.5);
            grad.addColorStop(0, 'rgba(255, 212, 59, 0.24)');
            grad.addColorStop(1, 'rgba(255, 169, 43, 0)');
            ctx2d.fillStyle = grad;
            ctx2d.fillRect(border, border, inner, inner);
          }
        }

        // Crisp inner board outline
        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = 3.5;
        ctx2d.strokeRect(border, border, inner, inner);
      };

      const drawBone = (ctx2d: CanvasRenderingContext2D, border: number, tile: number): void => {
        if (!state.bone) return;
        const bob = Math.sin(animTime * 6.5) * tile * 0.08;
        const cx = border + (state.bone.x + 0.5) * tile;
        const cy = border + (state.bone.y + 0.5) * tile + bob;
        const scale = 1 + Math.sin(animTime * 5) * 0.06;

        // Ground shadow
        ctx2d.fillStyle = 'rgba(24, 24, 27, 0.26)';
        ctx2d.beginPath();
        ctx2d.ellipse(cx, border + (state.bone.y + 0.8) * tile, tile * 0.3, tile * 0.12, 0, 0, Math.PI * 2);
        ctx2d.fill();

        ctx2d.save();
        ctx2d.translate(cx, cy);
        ctx2d.rotate(-0.35 + Math.sin(animTime * 3.8) * 0.12);
        ctx2d.scale(scale, scale);

        const shaftW = tile * 0.44;
        const shaftH = tile * 0.18;
        const knobR = tile * 0.135;

        ctx2d.fillStyle = '#fff9eb';
        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = Math.max(2, tile * 0.085);
        ctx2d.lineJoin = 'round';

        // Outer ink pass
        const drawShape = (): void => {
          ctx2d.beginPath();
          ctx2d.roundRect(-shaftW / 2, -shaftH / 2, shaftW, shaftH, 4);
          ctx2d.arc(-shaftW / 2, -shaftH * 0.55, knobR, 0, Math.PI * 2);
          ctx2d.arc(-shaftW / 2, shaftH * 0.55, knobR, 0, Math.PI * 2);
          ctx2d.arc(shaftW / 2, -shaftH * 0.55, knobR, 0, Math.PI * 2);
          ctx2d.arc(shaftW / 2, shaftH * 0.55, knobR, 0, Math.PI * 2);
        };

        // Solid silhouette outline then clean cream fill
        ctx2d.fillStyle = '#18181b';
        ctx2d.beginPath();
        ctx2d.roundRect(-shaftW / 2 - 2, -shaftH / 2 - 2, shaftW + 4, shaftH + 4, 6);
        ctx2d.fill();
        for (const [kx, ky] of [
          [-shaftW / 2, -shaftH * 0.55],
          [-shaftW / 2, shaftH * 0.55],
          [shaftW / 2, -shaftH * 0.55],
          [shaftW / 2, shaftH * 0.55],
        ]) {
          ctx2d.beginPath();
          ctx2d.arc(kx, ky, knobR + 2.2, 0, Math.PI * 2);
          ctx2d.fill();
        }
        ctx2d.fillStyle = '#fff9eb';
        drawShape();
        ctx2d.fill();

        // Sparkle highlight dot
        const sparkA = 0.45 + 0.55 * Math.abs(Math.sin(animTime * 5.2));
        ctx2d.fillStyle = `rgba(255, 212, 59, ${sparkA.toFixed(2)})`;
        const sx = shaftW * 0.42;
        const sy = -shaftH * 1.4;
        const sr = tile * 0.14;
        ctx2d.beginPath();
        ctx2d.moveTo(sx, sy - sr);
        ctx2d.quadraticCurveTo(sx, sy, sx + sr, sy);
        ctx2d.quadraticCurveTo(sx, sy, sx, sy + sr);
        ctx2d.quadraticCurveTo(sx, sy, sx - sr, sy);
        ctx2d.quadraticCurveTo(sx, sy, sx, sy - sr);
        ctx2d.fill();

        ctx2d.restore();
      };

      const drawTotoro = (ctx2d: CanvasRenderingContext2D, border: number, tile: number): void => {
        const interval = getSnakeStepInterval(state.bonesEaten);
        const alpha =
          state.phase === 'playing' ? Math.max(0, Math.min(1, state.stepAccum / interval)) : 1;

        const points: Array<{ x: number; y: number }> = state.segments.map((seg, i) => {
          const prev = state.prevSegments[i] ?? seg;
          const ix = prev.x + (seg.x - prev.x) * alpha;
          const iy = prev.y + (seg.y - prev.y) * alpha;
          return {
            x: border + (ix + 0.5) * tile,
            y: border + (iy + 0.5) * tile,
          };
        });

        const bodyW = tile * 0.68;

        // Soft shadow underneath stretched body
        ctx2d.save();
        ctx2d.lineCap = 'round';
        ctx2d.lineJoin = 'round';
        ctx2d.strokeStyle = 'rgba(24, 24, 27, 0.25)';
        ctx2d.lineWidth = bodyW + 2;
        ctx2d.beginPath();
        for (let i = points.length - 1; i >= 0; i--) {
          const px = points[i].x;
          const py = points[i].y + tile * 0.14;
          if (i === points.length - 1) ctx2d.moveTo(px, py);
          else ctx2d.lineTo(px, py);
        }
        ctx2d.stroke();

        // Wagging breed-matched tail behind final segment
        if (points.length >= 2) {
          const tail = points[points.length - 1];
          const prev = points[points.length - 2];
          const tailAng = Math.atan2(tail.y - prev.y, tail.x - prev.x);
          const wag = Math.sin(animTime * 18) * 0.45;
          ctx2d.save();
          ctx2d.translate(tail.x, tail.y);
          ctx2d.rotate(tailAng + wag);
          if (breedStyle.tailStyle === 'nub') {
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = Math.max(2, tile * 0.08);
            ctx2d.beginPath();
            ctx2d.ellipse(tile * 0.16, 0, tile * 0.19, tile * 0.15, 0, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.fillStyle = breedStyle.secondary;
            ctx2d.beginPath();
            ctx2d.ellipse(tile * 0.25, 0, tile * 0.11, tile * 0.10, 0, 0, Math.PI * 2);
            ctx2d.fill();
          } else if (breedStyle.tailStyle === 'donut') {
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = Math.max(2, tile * 0.085);
            ctx2d.beginPath();
            ctx2d.arc(tile * 0.16, 0, tile * 0.22, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.fillStyle = breedStyle.secondary;
            ctx2d.beginPath();
            ctx2d.arc(tile * 0.18, 0, tile * 0.11, 0, Math.PI * 2);
            ctx2d.fill();
          } else if (breedStyle.tailStyle === 'stub') {
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = Math.max(2, tile * 0.075);
            ctx2d.beginPath();
            ctx2d.ellipse(tile * 0.12, 0, tile * 0.13, tile * 0.10, 0, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          } else if (breedStyle.tailStyle === 'plume') {
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = Math.max(2, tile * 0.08);
            ctx2d.beginPath();
            ctx2d.ellipse(tile * 0.25, 0, tile * 0.29, tile * 0.17, 0.12, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.fillStyle = breedStyle.secondary;
            ctx2d.beginPath();
            ctx2d.ellipse(tile * 0.34, tile * 0.03, tile * 0.20, tile * 0.12, 0.15, 0, Math.PI * 2);
            ctx2d.fill();
          } else {
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = tile * 0.24;
            ctx2d.beginPath();
            ctx2d.moveTo(0, 0);
            ctx2d.lineTo(tile * 0.42, 0);
            ctx2d.stroke();
            ctx2d.strokeStyle = breedStyle.primary;
            ctx2d.lineWidth = tile * 0.14;
            ctx2d.beginPath();
            ctx2d.moveTo(0, 0);
            ctx2d.lineTo(tile * 0.4, 0);
            ctx2d.stroke();
          }
          ctx2d.restore();
        }

        // Strictly two stubby paw pairs: front shoulders (behind head) + back rump (before tail)
        ctx2d.fillStyle = breedStyle.paw;
        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = Math.max(1.5, tile * 0.06);
        const paws = computeTotoroPawAnchors(points, bodyW, tile, animTime);
        for (const paw of paws) {
          ctx2d.beginPath();
          ctx2d.arc(paw.x, paw.y, tile * 0.12, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.stroke();
        }

        // Continuous ink-outlined breed-matched stretched body tube
        const strokeBodyPath = (): void => {
          ctx2d.beginPath();
          for (let i = points.length - 1; i >= 0; i--) {
            if (i === points.length - 1) ctx2d.moveTo(points[i].x, points[i].y);
            else ctx2d.lineTo(points[i].x, points[i].y);
          }
          ctx2d.stroke();
        };

        // Hot Dog Bun toasted flank edges beneath the stretched sausage dog!
        if (skinId === 'hotdog') {
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = bodyW + 14;
          strokeBodyPath();
          ctx2d.strokeStyle = '#e59f4b';
          ctx2d.lineWidth = bodyW + 9;
          strokeBodyPath();
          ctx2d.strokeStyle = '#f8d79b';
          ctx2d.lineWidth = bodyW + 4;
          strokeBodyPath();
        }

        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = bodyW + 6;
        strokeBodyPath();

        if (skinId === 'tuxedo') {
          ctx2d.strokeStyle = '#1b1c22';
          ctx2d.lineWidth = bodyW;
          strokeBodyPath();
          ctx2d.strokeStyle = '#2d303c';
          ctx2d.lineWidth = bodyW * 0.42;
          strokeBodyPath();
        } else if (skinId === 'nightswatch') {
          ctx2d.strokeStyle = '#14161c';
          ctx2d.lineWidth = bodyW + 2;
          strokeBodyPath();
          ctx2d.strokeStyle = '#252a36';
          ctx2d.lineWidth = bodyW * 0.56;
          strokeBodyPath();
        } else if (skinId === 'superhero') {
          ctx2d.strokeStyle = '#1d4ed8';
          ctx2d.lineWidth = bodyW;
          strokeBodyPath();
          ctx2d.strokeStyle = '#e63946';
          ctx2d.lineWidth = bodyW * 0.48;
          strokeBodyPath();
        } else {
          ctx2d.strokeStyle = breedStyle.primary;
          ctx2d.lineWidth = bodyW;
          strokeBodyPath();

          ctx2d.strokeStyle = breedStyle.secondary;
          ctx2d.lineWidth = bodyW * 0.34;
          strokeBodyPath();

          // Subtle accent belly highlight stripe
          ctx2d.strokeStyle = breedStyle.accent;
          ctx2d.lineWidth = bodyW * 0.12;
          strokeBodyPath();
        }

        // Per-segment skin details along the stretched torso (zero extra paws!)
        if (skinId === 'sweater') {
          for (let i = points.length - 1; i >= 1; i--) {
            const p0 = points[i];
            const p1 = points[i - 1];
            const mx = (p0.x + p1.x) * 0.5;
            const my = (p0.y + p1.y) * 0.5;
            const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
            ctx2d.save();
            ctx2d.translate(mx, my);
            ctx2d.rotate(ang);
            ctx2d.fillStyle = i % 2 === 0 ? '#d62828' : '#fff8e7';
            ctx2d.fillRect(-tile * 0.24, -bodyW * 0.48, tile * 0.48, bodyW * 0.96);
            ctx2d.restore();
          }
        } else if (skinId === 'dappled') {
          const spotPalette = ['#fff3d6', '#5c3a21', '#d98236'];
          for (let i = 1; i < points.length; i++) {
            const p = points[i];
            ctx2d.fillStyle = spotPalette[i % spotPalette.length];
            ctx2d.beginPath();
            ctx2d.ellipse(
              p.x + (i % 2 === 0 ? -1 : 1) * tile * 0.08,
              p.y + (i % 3 === 0 ? -1 : 1) * tile * 0.07,
              tile * 0.14,
              tile * 0.1,
              i * 0.7,
              0,
              Math.PI * 2
            );
            ctx2d.fill();
          }
        } else if (skinId === 'hotdog') {
          // Bright wavy yellow cartoon mustard squiggle down the entire stretched back!
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = Math.max(4, bodyW * 0.28);
          ctx2d.beginPath();
          let started = false;
          for (let i = points.length - 1; i >= 1; i--) {
            const p0 = points[i];
            const p1 = points[i - 1];
            const dx = p1.x - p0.x;
            const dy = p1.y - p0.y;
            const len = Math.max(1e-4, Math.hypot(dx, dy));
            const nx = -dy / len;
            const ny = dx / len;
            for (let s = 0; s < 4; s++) {
              const f = s / 4;
              const phase = (i + f) * Math.PI * 2.1;
              const off = Math.sin(phase) * bodyW * 0.22;
              const wx = p0.x + dx * f + nx * off;
              const wy = p0.y + dy * f + ny * off;
              if (!started) {
                ctx2d.moveTo(wx, wy);
                started = true;
              } else {
                ctx2d.lineTo(wx, wy);
              }
            }
          }
          ctx2d.stroke();
          ctx2d.strokeStyle = '#ffd43b';
          ctx2d.lineWidth = Math.max(2.5, bodyW * 0.18);
          ctx2d.stroke();
        } else if (skinId === 'tuxedo' && points.length >= 2) {
          const sh = points[1];
          const ang = Math.atan2(points[0].y - sh.y, points[0].x - sh.x);
          ctx2d.save();
          ctx2d.translate(sh.x, sh.y);
          ctx2d.rotate(ang);
          ctx2d.fillStyle = '#ffffff';
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = 1.8;
          ctx2d.beginPath();
          ctx2d.moveTo(tile * 0.18, -bodyW * 0.26);
          ctx2d.lineTo(-tile * 0.14, 0);
          ctx2d.lineTo(tile * 0.18, bodyW * 0.26);
          ctx2d.closePath();
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.restore();
        } else if (skinId === 'superhero' && points.length >= 2) {
          const sh = points[1];
          const ang = Math.atan2(points[0].y - sh.y, points[0].x - sh.x);
          ctx2d.save();
          ctx2d.translate(sh.x, sh.y);
          ctx2d.rotate(ang);
          ctx2d.fillStyle = '#e63946';
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = 2.0;
          const flutter = Math.sin(animTime * 16) * tile * 0.08;
          ctx2d.beginPath();
          ctx2d.moveTo(tile * 0.12, -bodyW * 0.44);
          ctx2d.lineTo(-tile * 0.56, -bodyW * 0.56 + flutter);
          ctx2d.lineTo(-tile * 0.56, bodyW * 0.56 + flutter);
          ctx2d.lineTo(tile * 0.12, bodyW * 0.44);
          ctx2d.closePath();
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.fillStyle = '#ffd43b';
          for (const sy of [-1, 1]) {
            ctx2d.beginPath();
            ctx2d.arc(tile * 0.12, sy * bodyW * 0.34, tile * 0.07, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          }
          ctx2d.restore();
        } else if (skinId === 'nightswatch' && points.length >= 2) {
          // Shaggy layered black wolf-fur mantle collar behind head!
          const sh = points[1];
          const ang = Math.atan2(points[0].y - sh.y, points[0].x - sh.x);
          ctx2d.save();
          ctx2d.translate(sh.x, sh.y);
          ctx2d.rotate(ang);
          ctx2d.fillStyle = '#1e2430';
          ctx2d.strokeStyle = '#09090b';
          ctx2d.lineWidth = 2.2;
          for (let i = -3; i <= 3; i++) {
            const ry = i * (bodyW * 0.18);
            const r = tile * (i % 2 === 0 ? 0.17 : 0.135);
            ctx2d.beginPath();
            ctx2d.arc(tile * 0.10, ry, r, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          }
          ctx2d.fillStyle = '#94a3b8';
          ctx2d.beginPath();
          ctx2d.arc(tile * 0.14, 0, tile * 0.065, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.stroke();
          ctx2d.restore();
        }
        ctx2d.restore();

        // Expressive breed-matched head
        const head = points[0];
        const nearBone =
          state.bone !== null &&
          Math.abs(state.segments[0].x - state.bone.x) +
            Math.abs(state.segments[0].y - state.bone.y) <=
            3;
        const isBonked = state.endReason === 'wall_bonk' || state.endReason === 'self_bonk';
        const showTongue = (nearBone || happyTongueTimer > 0) && !isBonked && skinId !== 'nightswatch';

        ctx2d.save();
        ctx2d.translate(head.x, head.y);
        ctx2d.rotate(DIR_ANGLES[state.direction]);

        // Breed-matched ears (floppy, upright pointed, or Frenchie bat ears)
        const earFlap = Math.sin(animTime * 16) * (breedStyle.earStyle === 'floppy' ? 0.16 : 0.06);
        for (const side of [-1, 1]) {
          ctx2d.save();
          if (breedStyle.earStyle === 'upright') {
            ctx2d.translate(-tile * 0.04, side * tile * 0.30);
            ctx2d.rotate(side * (0.28 + earFlap));
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2.4;
            ctx2d.beginPath();
            ctx2d.moveTo(-tile * 0.14, 0);
            ctx2d.lineTo(tile * 0.14, 0);
            ctx2d.lineTo(-tile * 0.04, side * tile * 0.38);
            ctx2d.closePath();
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.fillStyle = breedStyle.innerEar;
            ctx2d.beginPath();
            ctx2d.moveTo(-tile * 0.07, side * tile * 0.05);
            ctx2d.lineTo(tile * 0.07, side * tile * 0.05);
            ctx2d.lineTo(-tile * 0.02, side * tile * 0.25);
            ctx2d.closePath();
            ctx2d.fill();
          } else if (breedStyle.earStyle === 'bat') {
            ctx2d.translate(-tile * 0.05, side * tile * 0.36);
            ctx2d.rotate(side * (0.2 + earFlap));
            ctx2d.fillStyle = breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2.5;
            ctx2d.beginPath();
            ctx2d.ellipse(0, side * tile * 0.14, tile * 0.21, tile * 0.19, side * 0.2, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.fillStyle = breedStyle.innerEar;
            ctx2d.beginPath();
            ctx2d.ellipse(0, side * tile * 0.13, tile * 0.12, tile * 0.11, side * 0.2, 0, Math.PI * 2);
            ctx2d.fill();
          } else {
            ctx2d.translate(-tile * 0.06, side * tile * 0.34);
            ctx2d.rotate(side * (0.45 + earFlap));
            ctx2d.fillStyle = breedStyle.primary === '#222228' ? '#1a1a20' : breedStyle.primary;
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 2.5;
            ctx2d.beginPath();
            ctx2d.ellipse(-tile * 0.1, side * tile * 0.12, tile * 0.28, tile * 0.145, 0, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
          }
          ctx2d.restore();
        }

        // Rounded cranium
        ctx2d.fillStyle = breedStyle.primary;
        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = 3;
        ctx2d.beginPath();
        ctx2d.ellipse(0, 0, tile * (breedStyle.shortSnout ? 0.37 : 0.4), tile * 0.36, 0, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.stroke();

        // Husky white face mask blaze
        if (breedStyle.id === 'husky') {
          ctx2d.fillStyle = breedStyle.secondary;
          ctx2d.beginPath();
          ctx2d.ellipse(tile * 0.14, 0, tile * 0.22, tile * 0.24, 0, 0, Math.PI * 2);
          ctx2d.fill();
        }

        // Happy pink tongue peeking past snout when hungry/chomping
        if (showTongue) {
          ctx2d.fillStyle = '#ff6b9d';
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = 2;
          ctx2d.beginPath();
          ctx2d.ellipse(
            tile * (breedStyle.shortSnout ? 0.44 : 0.56),
            Math.sin(animTime * 18) * tile * 0.03,
            tile * 0.14,
            tile * 0.09,
            0,
            0,
            Math.PI * 2
          );
          ctx2d.fill();
          ctx2d.stroke();
        }

        // Breed-matched snout / muzzle
        ctx2d.fillStyle = breedStyle.muzzle;
        ctx2d.strokeStyle = '#18181b';
        ctx2d.lineWidth = 2.6;
        ctx2d.beginPath();
        ctx2d.ellipse(
          tile * (breedStyle.shortSnout ? 0.21 : 0.28),
          0,
          tile * (breedStyle.shortSnout ? 0.18 : 0.26),
          tile * (breedStyle.shortSnout ? 0.21 : 0.2),
          0,
          0,
          Math.PI * 2
        );
        ctx2d.fill();
        ctx2d.stroke();

        // Shiny black button nose
        const noseX = tile * (breedStyle.shortSnout ? 0.35 : 0.49);
        ctx2d.fillStyle = '#18181b';
        ctx2d.beginPath();
        ctx2d.ellipse(noseX, 0, tile * 0.09, tile * 0.08, 0, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.fillStyle = '#ffffff';
        ctx2d.beginPath();
        ctx2d.arc(noseX - tile * 0.02, -tile * 0.028, tile * 0.025, 0, Math.PI * 2);
        ctx2d.fill();

        // Breed eyebrows (overridden into dead-serious brooding V-brows on Night's Watch!)
        if (skinId === 'nightswatch' && !isBonked) {
          ctx2d.strokeStyle = '#18181b';
          ctx2d.lineWidth = Math.max(3.4, tile * 0.11);
          ctx2d.lineCap = 'round';
          for (const side of [-1, 1]) {
            ctx2d.beginPath();
            ctx2d.moveTo(tile * 0.02, side * tile * 0.25);
            ctx2d.lineTo(tile * 0.16, side * tile * 0.07);
            ctx2d.stroke();
          }
          ctx2d.strokeStyle = '#475569';
          ctx2d.lineWidth = Math.max(1.4, tile * 0.045);
          for (const side of [-1, 1]) {
            ctx2d.beginPath();
            ctx2d.moveTo(tile * 0.02, side * tile * 0.25);
            ctx2d.lineTo(tile * 0.16, side * tile * 0.07);
            ctx2d.stroke();
          }
        } else {
          ctx2d.fillStyle = breedStyle.secondary;
          for (const side of [-1, 1]) {
            ctx2d.beginPath();
            ctx2d.ellipse(-tile * 0.04, side * tile * 0.16, tile * 0.075, tile * 0.045, 0, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }

        // Cartoon eyes (spiral X's when bonked, Husky ice-blue iris when equipped)
        for (const side of [-1, 1]) {
          const ex = tile * 0.09;
          const ey = side * tile * 0.16;
          if (isBonked) {
            ctx2d.strokeStyle = '#fff';
            ctx2d.lineWidth = 2.2;
            ctx2d.beginPath();
            ctx2d.moveTo(ex - tile * 0.06, ey - tile * 0.06);
            ctx2d.lineTo(ex + tile * 0.06, ey + tile * 0.06);
            ctx2d.moveTo(ex + tile * 0.06, ey - tile * 0.06);
            ctx2d.lineTo(ex - tile * 0.06, ey + tile * 0.06);
            ctx2d.stroke();
          } else {
            ctx2d.fillStyle = '#ffffff';
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 1.6;
            ctx2d.beginPath();
            ctx2d.arc(ex, ey, tile * 0.085, 0, Math.PI * 2);
            ctx2d.fill();
            ctx2d.stroke();
            if (breedStyle.eyeIrisColor) {
              ctx2d.fillStyle = breedStyle.eyeIrisColor;
              ctx2d.beginPath();
              ctx2d.arc(ex + tile * 0.02, ey, tile * 0.062, 0, Math.PI * 2);
              ctx2d.fill();
            }
            ctx2d.fillStyle = '#18181b';
            ctx2d.beginPath();
            ctx2d.arc(ex + tile * 0.028, ey, tile * 0.042, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
        ctx2d.restore();

        // Orbiting cartoon dizzy stars on wall/self bonk
        if (isBonked) {
          for (let i = 0; i < 3; i++) {
            const a = animTime * 5.5 + (i * Math.PI * 2) / 3;
            const sx = head.x + Math.cos(a) * tile * 0.56;
            const sy = head.y - tile * 0.42 + Math.sin(a) * tile * 0.22;
            ctx2d.save();
            ctx2d.translate(sx, sy);
            ctx2d.rotate(animTime * 4 + i);
            ctx2d.fillStyle = '#ffd43b';
            ctx2d.strokeStyle = '#18181b';
            ctx2d.lineWidth = 1.8;
            ctx2d.beginPath();
            for (let p = 0; p < 5; p++) {
              const pa = (p * Math.PI * 2) / 5 - Math.PI / 2;
              const ia = pa + Math.PI / 5;
              const ro = tile * 0.16;
              const ri = tile * 0.07;
              if (p === 0) ctx2d.moveTo(Math.cos(pa) * ro, Math.sin(pa) * ro);
              else ctx2d.lineTo(Math.cos(pa) * ro, Math.sin(pa) * ro);
              ctx2d.lineTo(Math.cos(ia) * ri, Math.sin(ia) * ri);
            }
            ctx2d.closePath();
            ctx2d.fill();
            ctx2d.stroke();
            ctx2d.restore();
          }
        }
      };

      const render = (dt: number): void => {
        if (!c2d) return;
        const border = Math.round(boardPx * 0.068);
        const inner = boardPx - border * 2;
        const tile = inner / state.gridSize;

        c2d.save();
        if (shakeTimer > 0) {
          const mag = (shakeTimer / 0.28) * 6;
          c2d.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
        }

        drawBoardBackground(c2d, border, inner, tile);
        drawBone(c2d, border, tile);
        drawTotoro(c2d, border, tile);

        // Update & draw sparkle particles
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const p = sparkles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            sparkles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          const a = 1 - p.life / p.maxLife;
          c2d.globalAlpha = a;
          c2d.fillStyle = p.color;
          c2d.strokeStyle = '#18181b';
          c2d.lineWidth = 1.5;
          c2d.beginPath();
          c2d.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
          c2d.fill();
          c2d.stroke();
        }
        c2d.globalAlpha = 1;

        // Floating cartoon chomp popups
        for (let i = popups.length - 1; i >= 0; i--) {
          const pop = popups[i];
          pop.life += dt;
          if (pop.life >= pop.maxLife) {
            popups.splice(i, 1);
            continue;
          }
          pop.y -= 34 * dt;
          const a = 1 - Math.pow(pop.life / pop.maxLife, 2);
          c2d.save();
          c2d.globalAlpha = a;
          c2d.font = `900 ${Math.round(Math.max(13, tile * 0.52))}px "Fredoka", system-ui, sans-serif`;
          c2d.textAlign = 'center';
          c2d.lineWidth = 4;
          c2d.strokeStyle = '#18181b';
          c2d.strokeText(pop.text, pop.x, pop.y);
          c2d.fillStyle = pop.color;
          c2d.fillText(pop.text, pop.x, pop.y);
          c2d.restore();
        }

        c2d.restore();
      };

      const finish = (): void => {
        if (finished || disposed) return;
        finished = true;
        complete(buildSnakeResult(state, mult));
      };

      // Controls: keyboard (capture phase, preserving KeyM mute)
      const onKeyDown = (e: KeyboardEvent): void => {
        if (paused || disposed || finished) return;
        let dir: SnakeDir | null = null;
        switch (e.code) {
          case 'ArrowUp':
          case 'KeyW':
            dir = 'up';
            break;
          case 'ArrowDown':
          case 'KeyS':
            dir = 'down';
            break;
          case 'ArrowLeft':
          case 'KeyA':
            dir = 'left';
            break;
          case 'ArrowRight':
          case 'KeyD':
            dir = 'right';
            break;
          default:
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        queueSnakeDirection(state, dir);
      };

      // Controls: responsive continuous one-thumb touch swipes
      let touchStartX = 0;
      let touchStartY = 0;
      let touchActive = false;

      const handleSwipeDelta = (dx: number, dy: number): boolean => {
        if (Math.hypot(dx, dy) < SNAKE_SWIPE_THRESHOLD_PX) return false;
        const dir: SnakeDir =
          Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        queueSnakeDirection(state, dir);
        return true;
      };

      const onTouchStart = (e: TouchEvent): void => {
        if (paused || e.touches.length === 0) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchActive = true;
      };

      const onTouchMove = (e: TouchEvent): void => {
        if (paused || !touchActive || e.touches.length === 0) return;
        e.preventDefault();
        const tx = e.touches[0].clientX;
        const ty = e.touches[0].clientY;
        if (handleSwipeDelta(tx - touchStartX, ty - touchStartY)) {
          // Reset origin so rapid L-turn swipes register cleanly in one continuous thumb stroke
          touchStartX = tx;
          touchStartY = ty;
        }
      };

      const onTouchEnd = (): void => {
        touchActive = false;
      };

      // Pointer drag fallback for mouse/trackpad testing
      let pointerDown = false;
      let ptrX = 0;
      let ptrY = 0;
      const onPointerDown = (e: PointerEvent): void => {
        if (e.pointerType === 'touch' || paused) return;
        pointerDown = true;
        ptrX = e.clientX;
        ptrY = e.clientY;
      };
      const onPointerMove = (e: PointerEvent): void => {
        if (e.pointerType === 'touch' || !pointerDown || paused) return;
        if (handleSwipeDelta(e.clientX - ptrX, e.clientY - ptrY)) {
          ptrX = e.clientX;
          ptrY = e.clientY;
        }
      };
      const onPointerUp = (): void => {
        pointerDown = false;
      };

      const onVisibilityChange = (): void => {
        if (document.hidden) {
          lastFrameMs = performance.now();
        }
      };

      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('resize', resizeCanvas);
      document.addEventListener('visibilitychange', onVisibilityChange);
      shell.addEventListener('touchstart', onTouchStart, { passive: true });
      shell.addEventListener('touchmove', onTouchMove, { passive: false });
      shell.addEventListener('touchend', onTouchEnd, { passive: true });
      shell.addEventListener('touchcancel', onTouchEnd, { passive: true });
      shell.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => resizeCanvas());
        resizeObserver.observe(ctx.container);
      }

      updateHud();
      render(0);

      const tick = (now: number): void => {
        if (disposed || finished) return;
        const dt = Math.min(0.08, Math.max(0, (now - lastFrameMs) / 1000));
        lastFrameMs = now;

        if (!paused && !document.hidden) {
          animTime += dt;
          if (happyTongueTimer > 0) happyTongueTimer = Math.max(0, happyTongueTimer - dt);
          if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

          if (state.phase !== 'ended') {
            const sim = advanceSnakeSimulation(state, dt);
            if (sim.ateBones > 0) {
              happyTongueTimer = 0.45;
              if (state.endReason !== 'jackpot') {
                ctx.soundManager.playSnakeChomp(state.segments.length);
                if (state.lastAtePos) {
                  spawnChompFx(state.lastAtePos, false);
                }
              }
            }
            if (sim.ended) {
              showEndBanner();
            }
          } else {
            endTimer += dt;
            if (endTimer >= SNAKE_RESULT_BANNER_SEC) {
              finish();
              return;
            }
          }

          updateHud();
          render(dt);
        }

        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      return {
        setPaused(nextPaused: boolean): void {
          paused = nextPaused;
          lastFrameMs = performance.now();
        },
        dispose(): void {
          disposed = true;
          finished = true;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          resizeObserver?.disconnect();
          resizeObserver = null;
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('resize', resizeCanvas);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          shell.removeEventListener('touchstart', onTouchStart);
          shell.removeEventListener('touchmove', onTouchMove);
          shell.removeEventListener('touchend', onTouchEnd);
          shell.removeEventListener('touchcancel', onTouchEnd);
          shell.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          shell.remove();
        },
      };
    },
  };
}
