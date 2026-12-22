import {
  BAZOOKA_BOMB_PENALTY_POINTS,
  BAZOOKA_CATCHER_BONES,
  BAZOOKA_CATCHER_POINTS,
  BAZOOKA_DURATION_SEC,
  BAZOOKA_FIRE_COOLDOWN_SEC,
  BAZOOKA_GOLDEN_BONES,
  BAZOOKA_GOLDEN_POINTS,
  BAZOOKA_JACKPOT_BONUS_BONES,
  BAZOOKA_JACKPOT_BONUS_SCORE,
  BAZOOKA_LEAD_IN_SEC,
  BAZOOKA_PROJECTILE_FLIGHT_SEC,
  BAZOOKA_RESULT_BANNER_SEC,
  BAZOOKA_STREAK_BONUS,
  BAZOOKA_STREAK_MIN,
  BAZOOKA_TARGET_SCORE,
} from '../game/config';
import type { BiomeId } from '../game/types';
import type { MinigameHandle, MinigameModule, MinigameResult } from './MinigameHost';

export type BazookaTargetKind = 'catcher' | 'golden' | 'bomb';
export type BazookaPhase = 'lead_in' | 'playing' | 'ended';
export type BazookaEndReason = 'none' | 'jackpot' | 'timeout';

export interface BazookaTarget {
  id: number;
  kind: BazookaTargetKind;
  row: 0 | 1 | 2;
  x: number;
  y: number;
  vx: number;
  radius: number;
  age: number;
  maxLife: number;
  popProgress: number;
  hit: boolean;
  hitTimer: number;
  spinDir: -1 | 1;
  wobbleSeed: number;
}

export interface BazookaProjectile {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  resolved: boolean;
}

export interface BazookaPopup {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface BazookaCrosshairFlash {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  hitKind: BazookaTargetKind | 'miss';
}

export interface BazookaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  maxAge: number;
  shape: 'circle' | 'star' | 'smoke';
}

export interface BoneBazookaState {
  score: number;
  targetScore: number;
  bonusBonesEarned: number;
  hitsCatcher: number;
  hitsGolden: number;
  hitsBomb: number;
  streak: number;
  bestStreak: number;
  timeRemaining: number;
  leadInRemaining: number;
  fireCooldown: number;
  spawnTimer: number;
  phase: BazookaPhase;
  endReason: BazookaEndReason;
  aimX: number;
  aimY: number;
  recoil: number;
  shakeTimer: number;
  lastHitKind: BazookaTargetKind | null;
  sootTimer: number;
  targets: BazookaTarget[];
  projectiles: BazookaProjectile[];
  popups: BazookaPopup[];
  particles: BazookaParticle[];
  flashes: BazookaCrosshairFlash[];
  nextId: number;
  animTime: number;
}

export interface BazookaStepEvents {
  hits: Array<{ kind: BazookaTargetKind; streak: number }>;
  jackpotJustHit: boolean;
  timedOutJustHit: boolean;
}

const ROW_CONFIG: ReadonlyArray<{ y: number; radius: number; speedRange: [number, number] }> = [
  { y: 0.25, radius: 0.068, speedRange: [0.10, 0.19] },
  { y: 0.44, radius: 0.078, speedRange: [0.13, 0.24] },
  { y: 0.625, radius: 0.090, speedRange: [0.11, 0.21] },
];

const MUZZLE_ORIGIN_X = 0.5;
const MUZZLE_ORIGIN_Y = 0.805;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function clampRange(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function createBazookaState(): BoneBazookaState {
  return {
    score: 0,
    targetScore: BAZOOKA_TARGET_SCORE,
    bonusBonesEarned: 0,
    hitsCatcher: 0,
    hitsGolden: 0,
    hitsBomb: 0,
    streak: 0,
    bestStreak: 0,
    timeRemaining: BAZOOKA_DURATION_SEC,
    leadInRemaining: BAZOOKA_LEAD_IN_SEC,
    fireCooldown: 0,
    spawnTimer: 0.06,
    phase: 'lead_in',
    endReason: 'none',
    aimX: 0.5,
    aimY: 0.42,
    recoil: 0,
    shakeTimer: 0,
    lastHitKind: null,
    sootTimer: 0,
    targets: [],
    projectiles: [],
    popups: [],
    particles: [],
    flashes: [],
    nextId: 1,
    animTime: 0,
  };
}

function rollTargetKind(rng: () => number): BazookaTargetKind {
  const r = rng();
  if (r < 0.62) return 'catcher';
  if (r < 0.80) return 'golden';
  return 'bomb';
}

function overlapsIncompatibleTarget(
  targets: ReadonlyArray<BazookaTarget>,
  row: 0 | 1 | 2,
  x: number,
  radius: number,
  kind: BazookaTargetKind
): boolean {
  for (const t of targets) {
    if (t.hit || t.row !== row) continue;
    const minGap =
      kind === 'bomb' || t.kind === 'bomb'
        ? t.radius + radius + 0.065
        : t.radius + radius + 0.025;
    if (Math.abs(t.x - x) < minGap) {
      return true;
    }
  }
  return false;
}

export interface SpawnTargetOptions {
  kind?: BazookaTargetKind;
  row?: 0 | 1 | 2;
  x?: number;
  vx?: number;
  maxLife?: number;
  rng?: () => number;
}

export function spawnBazookaTarget(
  state: BoneBazookaState,
  opts: SpawnTargetOptions = {}
): BazookaTarget | null {
  const rng = opts.rng ?? Math.random;
  const kind = opts.kind ?? rollTargetKind(rng);

  // Golden cutouts favor back & mid rails for crisp visual hierarchy
  let chosenRow: 0 | 1 | 2;
  if (opts.row !== undefined) {
    chosenRow = opts.row;
  } else if (kind === 'golden') {
    chosenRow = rng() < 0.58 ? 0 : 1;
  } else {
    chosenRow = Math.floor(rng() * 3) as 0 | 1 | 2;
  }

  let chosenX = opts.x ?? 0.5;
  let placed = opts.x !== undefined;
  if (!placed) {
    const pad = ROW_CONFIG[chosenRow].radius + 0.05;
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidateRow =
        attempt < 5 ? chosenRow : (Math.floor(rng() * 3) as 0 | 1 | 2);
      const rPad = ROW_CONFIG[candidateRow].radius + 0.05;
      const cx = rPad + rng() * (1 - rPad * 2);
      if (
        !overlapsIncompatibleTarget(
          state.targets,
          candidateRow,
          cx,
          ROW_CONFIG[candidateRow].radius,
          kind
        )
      ) {
        chosenRow = candidateRow;
        chosenX = cx;
        placed = true;
        break;
      }
      chosenX = clampRange(cx, pad, 1 - pad);
    }
    if (!placed) {
      // Skip spawn rather than risk overlapping a bomb directly over a valid cutout
      return null;
    }
  } else {
    const r = ROW_CONFIG[chosenRow].radius;
    if (overlapsIncompatibleTarget(state.targets, chosenRow, chosenX, r, kind)) {
      // Respect explicit placement only if safe; bomb overlap is strictly prevented
      if (
        kind === 'bomb' ||
        state.targets.some(
          (t) =>
            !t.hit &&
            t.kind === 'bomb' &&
            t.row === chosenRow &&
            Math.abs(t.x - chosenX) < t.radius + r + 0.06
        )
      ) {
        return null;
      }
    }
  }

  const rowCfg = ROW_CONFIG[chosenRow];
  const speedMult = kind === 'golden' ? 1.48 : kind === 'bomb' ? 0.72 : 1.0;
  const dir: -1 | 1 = rng() < 0.5 ? -1 : 1;
  const baseSpeed =
    rowCfg.speedRange[0] + rng() * (rowCfg.speedRange[1] - rowCfg.speedRange[0]);
  const vx = opts.vx !== undefined ? opts.vx : dir * baseSpeed * speedMult;
  const defaultLife =
    kind === 'golden' ? 2.4 + rng() * 0.9 : kind === 'bomb' ? 3.2 + rng() * 1.1 : 3.0 + rng() * 1.2;

  const target: BazookaTarget = {
    id: state.nextId++,
    kind,
    row: chosenRow,
    x: chosenX,
    y: rowCfg.y,
    vx,
    radius: kind === 'golden' ? rowCfg.radius * 0.94 : rowCfg.radius,
    age: 0,
    maxLife: opts.maxLife ?? defaultLife,
    popProgress: opts.x !== undefined ? 1 : 0,
    hit: false,
    hitTimer: 0,
    spinDir: rng() < 0.5 ? -1 : 1,
    wobbleSeed: rng() * Math.PI * 2,
  };
  state.targets.push(target);
  return target;
}

export function fireBazookaAt(
  state: BoneBazookaState,
  normX: number,
  normY: number
): { fired: boolean; projectile: BazookaProjectile | null } {
  if (state.phase !== 'playing' || state.fireCooldown > 0) {
    return { fired: false, projectile: null };
  }

  const tx = clampRange(normX, 0.04, 0.96);
  const ty = clampRange(normY, 0.06, 0.78);
  state.aimX = tx;
  state.aimY = ty;
  state.fireCooldown = BAZOOKA_FIRE_COOLDOWN_SEC;
  state.recoil = 1.0;

  const proj: BazookaProjectile = {
    id: state.nextId++,
    startX: MUZZLE_ORIGIN_X,
    startY: MUZZLE_ORIGIN_Y,
    targetX: tx,
    targetY: ty,
    elapsed: 0,
    duration: BAZOOKA_PROJECTILE_FLIGHT_SEC,
    resolved: false,
  };
  state.projectiles.push(proj);

  // Subtle muzzle smoke puffs
  for (let i = 0; i < 4; i++) {
    const spread = (Math.random() - 0.5) * 0.16;
    const angle = Math.atan2(ty - MUZZLE_ORIGIN_Y, tx - MUZZLE_ORIGIN_X) + spread;
    const spd = 0.08 + Math.random() * 0.12;
    state.particles.push({
      x: MUZZLE_ORIGIN_X + Math.cos(angle) * 0.05,
      y: MUZZLE_ORIGIN_Y + Math.sin(angle) * 0.05,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 0.04,
      size: 0.022 + Math.random() * 0.015,
      color: i % 2 === 0 ? '#fff9db' : '#dee2e6',
      age: 0,
      maxAge: 0.28 + Math.random() * 0.12,
      shape: 'smoke',
    });
  }

  return { fired: true, projectile: proj };
}

function spawnHitParticles(
  state: BoneBazookaState,
  x: number,
  y: number,
  kind: BazookaTargetKind | 'miss'
): void {
  const count = kind === 'golden' ? 14 : kind === 'bomb' ? 14 : kind === 'catcher' ? 9 : 4;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const spd =
      kind === 'golden'
        ? 0.22 + Math.random() * 0.28
        : kind === 'bomb'
          ? 0.14 + Math.random() * 0.24
          : 0.14 + Math.random() * 0.18;
    const color =
      kind === 'golden'
        ? i % 2 === 0
          ? '#ffd43b'
          : '#fff3bf'
        : kind === 'bomb'
          ? i % 3 === 0
            ? '#343a40'
            : i % 3 === 1
              ? '#495057'
              : '#ff8787'
          : kind === 'catcher'
            ? i % 2 === 0
              ? '#74c0fc'
              : '#ffd43b'
            : '#f8f9fa';
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - (kind === 'bomb' ? 0.08 : 0.12),
      size:
        kind === 'bomb'
          ? 0.032 + Math.random() * 0.025
          : kind === 'golden'
            ? 0.020 + Math.random() * 0.014
            : 0.016 + Math.random() * 0.012,
      color,
      age: 0,
      maxAge: kind === 'bomb' ? 0.55 + Math.random() * 0.25 : 0.36 + Math.random() * 0.18,
      shape:
        kind === 'bomb'
          ? 'smoke'
          : kind === 'golden' || (kind === 'catcher' && i % 2 === 1)
            ? 'star'
            : 'circle',
    });
  }
}

function resolveProjectileImpact(
  state: BoneBazookaState,
  proj: BazookaProjectile
): BazookaTargetKind | null {
  proj.resolved = true;

  let bestTarget: BazookaTarget | null = null;
  let bestScore = Infinity;

  for (const t of state.targets) {
    if (t.hit || t.popProgress < 0.2) continue;
    const dx = proj.targetX - t.x;
    const dy = proj.targetY - t.y;
    const dist = Math.hypot(dx, dy);
    const hitRadius = t.radius * 1.24;
    if (dist <= hitRadius) {
      // Slight tie-breaker favoring valid cutouts over bomb if equidistant
      const priorityBias = t.kind === 'bomb' ? 0.012 : 0;
      const metric = dist + priorityBias;
      if (metric < bestScore) {
        bestScore = metric;
        bestTarget = t;
      }
    }
  }

  if (!bestTarget) {
    state.flashes.push({
      x: proj.targetX,
      y: proj.targetY,
      age: 0,
      maxAge: 0.22,
      hitKind: 'miss',
    });
    spawnHitParticles(state, proj.targetX, proj.targetY, 'miss');
    return null;
  }

  bestTarget.hit = true;
  bestTarget.hitTimer = 0;
  state.lastHitKind = bestTarget.kind;

  state.flashes.push({
    x: bestTarget.x,
    y: bestTarget.y,
    age: 0,
    maxAge: 0.28,
    hitKind: bestTarget.kind,
  });
  spawnHitParticles(state, bestTarget.x, bestTarget.y, bestTarget.kind);

  if (bestTarget.kind === 'bomb') {
    state.hitsBomb += 1;
    state.streak = 0;
    state.score = Math.max(0, state.score - BAZOOKA_BOMB_PENALTY_POINTS);
    state.shakeTimer = 0.25;
    state.sootTimer = 0.7;
    state.popups.push({
      id: state.nextId++,
      text: `KABOOM! -${BAZOOKA_BOMB_PENALTY_POINTS}`,
      color: '#ff6b6b',
      x: bestTarget.x,
      y: bestTarget.y - 0.06,
      age: 0,
      maxAge: 0.85,
    });
    return 'bomb';
  }

  state.streak += 1;
  if (state.streak > state.bestStreak) {
    state.bestStreak = state.streak;
  }
  const hasStreak = state.streak >= BAZOOKA_STREAK_MIN;
  const streakBonus = hasStreak ? BAZOOKA_STREAK_BONUS : 0;

  if (bestTarget.kind === 'golden') {
    state.hitsGolden += 1;
    const pts = BAZOOKA_GOLDEN_POINTS + streakBonus;
    state.score += pts;
    state.bonusBonesEarned += BAZOOKA_GOLDEN_BONES;
    state.popups.push({
      id: state.nextId++,
      text: hasStreak
        ? `BULLSEYE x${state.streak}! +${pts}`
        : `BULLSEYE! +${pts}`,
      color: '#ffd43b',
      x: bestTarget.x,
      y: bestTarget.y - 0.07,
      age: 0,
      maxAge: 0.85,
    });
  } else {
    state.hitsCatcher += 1;
    const pts = BAZOOKA_CATCHER_POINTS + streakBonus;
    state.score += pts;
    state.bonusBonesEarned += BAZOOKA_CATCHER_BONES;
    state.popups.push({
      id: state.nextId++,
      text: hasStreak ? `STREAK x${state.streak}! +${pts}` : `BONK! +${pts}`,
      color: '#fff',
      x: bestTarget.x,
      y: bestTarget.y - 0.06,
      age: 0,
      maxAge: 0.72,
    });
  }

  if (state.score >= state.targetScore) {
    state.phase = 'ended';
    state.endReason = 'jackpot';
  }

  return bestTarget.kind;
}

export function advanceBazookaSimulation(
  state: BoneBazookaState,
  dt: number,
  rng: () => number = Math.random
): BazookaStepEvents {
  const events: BazookaStepEvents = {
    hits: [],
    jackpotJustHit: false,
    timedOutJustHit: false,
  };
  const stepDt = Math.max(0, Math.min(0.1, dt));
  state.animTime += stepDt;

  // Decay visual timers across all phases
  state.recoil = Math.max(0, state.recoil - stepDt * 6.5);
  state.shakeTimer = Math.max(0, state.shakeTimer - stepDt);
  state.sootTimer = Math.max(0, state.sootTimer - stepDt);
  state.fireCooldown = Math.max(0, state.fireCooldown - stepDt);

  // Age popups, flashes, and particles
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.age += stepDt;
    p.y -= stepDt * 0.11;
    if (p.age >= p.maxAge) state.popups.splice(i, 1);
  }
  for (let i = state.flashes.length - 1; i >= 0; i--) {
    state.flashes[i].age += stepDt;
    if (state.flashes[i].age >= state.flashes[i].maxAge) state.flashes.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.age += stepDt;
    pt.x += pt.vx * stepDt;
    pt.y += pt.vy * stepDt;
    if (pt.shape === 'smoke') {
      pt.vy -= 0.08 * stepDt;
      pt.size += stepDt * 0.03;
    } else {
      pt.vy += 0.65 * stepDt;
    }
    if (pt.age >= pt.maxAge) state.particles.splice(i, 1);
  }

  if (state.phase === 'ended') {
    for (let i = state.targets.length - 1; i >= 0; i--) {
      const t = state.targets[i];
      if (t.hit) {
        t.hitTimer += stepDt;
        if (t.hitTimer >= 0.45) state.targets.splice(i, 1);
      }
    }
    return events;
  }

  if (state.phase === 'lead_in') {
    state.leadInRemaining -= stepDt;
    if (state.leadInRemaining <= 0) {
      state.leadInRemaining = 0;
      state.phase = 'playing';
      // Pop an inviting initial trio across the 3 rows right as "AIM & TAP!" ends
      spawnBazookaTarget(state, { kind: 'catcher', row: 2, rng });
      spawnBazookaTarget(state, { kind: 'catcher', row: 1, rng });
      spawnBazookaTarget(state, { kind: 'golden', row: 0, rng });
      state.spawnTimer = 0.65;
    }
    return events;
  }

  // Playing phase
  state.timeRemaining = Math.max(0, state.timeRemaining - stepDt);

  // Move & pop targets along rails
  for (let i = state.targets.length - 1; i >= 0; i--) {
    const t = state.targets[i];
    if (t.hit) {
      t.hitTimer += stepDt;
      if (t.hitTimer >= 0.40) {
        state.targets.splice(i, 1);
      }
      continue;
    }

    t.age += stepDt;
    const popIn = Math.min(1, t.age / 0.18);
    const popOut = t.age > t.maxLife - 0.22 ? Math.max(0, (t.maxLife - t.age) / 0.22) : 1;
    t.popProgress = Math.min(popIn, popOut);

    t.x += t.vx * stepDt;
    const wall = t.radius + 0.03;
    if (t.x < wall) {
      t.x = wall;
      t.vx = Math.abs(t.vx);
    } else if (t.x > 1 - wall) {
      t.x = 1 - wall;
      t.vx = -Math.abs(t.vx);
    }

    if (t.age >= t.maxLife) {
      state.targets.splice(i, 1);
    }
  }

  // Advance projectiles & resolve impacts
  const prevReason = state.endReason;
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.elapsed += stepDt;
    if (!pr.resolved && pr.elapsed >= pr.duration) {
      const hitKind = resolveProjectileImpact(state, pr);
      if (hitKind) {
        events.hits.push({ kind: hitKind, streak: state.streak });
      }
      state.projectiles.splice(i, 1);
      if (state.endReason === 'jackpot' && prevReason !== 'jackpot') {
        events.jackpotJustHit = true;
        return events;
      }
    }
  }

  // Dynamic fair target spawner (3-6 targets on rails, never overlapping bombs)
  const activeCount = state.targets.reduce((acc, t) => acc + (t.hit ? 0 : 1), 0);
  state.spawnTimer -= stepDt;
  if (state.spawnTimer <= 0 && activeCount < 6) {
    spawnBazookaTarget(state, { rng });
    const progress = clamp01(1 - state.timeRemaining / BAZOOKA_DURATION_SEC);
    const baseCd = 0.68 - progress * 0.22;
    state.spawnTimer = activeCount < 2 ? 0.22 : baseCd + rng() * 0.16;
  }

  if (state.timeRemaining <= 0 && state.phase === 'playing') {
    state.phase = 'ended';
    state.endReason = state.score >= state.targetScore ? 'jackpot' : 'timeout';
    if (state.endReason === 'jackpot') {
      events.jackpotJustHit = true;
    } else {
      events.timedOutJustHit = true;
    }
  }

  return events;
}

export function buildBazookaResult(
  state: BoneBazookaState,
  scoreMultiplier: number
): MinigameResult {
  const mult = Math.max(1, scoreMultiplier);
  const cleared = state.endReason === 'jackpot' || state.score >= state.targetScore;
  if (cleared) {
    return {
      cleared: true,
      bonusBones: state.bonusBonesEarned + BAZOOKA_JACKPOT_BONUS_BONES,
      bonusScore: BAZOOKA_JACKPOT_BONUS_SCORE * mult,
      refillPower: true,
      headline: 'JACKPOT! SHARPSHOOTER!',
    };
  }

  const ratio = clamp01(state.score / Math.max(1, state.targetScore));
  const baseRunnerScore = Math.round(ratio * 300);
  return {
    cleared: false,
    bonusBones: state.bonusBonesEarned,
    bonusScore: baseRunnerScore * mult,
    refillPower: false,
    headline: "TIME'S UP!",
  };
}

// ---------- CARTOON 2D CANVAS RENDERING ----------

function drawOutlinedCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lineW: number
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();
}

function drawGalleryBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stageId: BiomeId,
  animTime: number
): void {
  if (stageId === 'park') {
    // Bright Sunny Park sky peeking over trimmed carnival hedges
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.34);
    sky.addColorStop(0, '#4dabf7');
    sky.addColorStop(1, '#a5d8ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.38);

    // Puffy cartoon clouds
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const cloudDrift = (animTime * 10) % (w + 120);
    for (let i = 0; i < 3; i++) {
      const cx = ((cloudDrift + i * (w * 0.45)) % (w + 120)) - 60;
      const cy = h * (0.08 + (i % 2) * 0.045);
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.048, 0, Math.PI * 2);
      ctx.arc(cx + w * 0.042, cy - w * 0.015, w * 0.056, 0, Math.PI * 2);
      ctx.arc(cx + w * 0.09, cy, w * 0.044, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush trimmed back hedge wall
    ctx.fillStyle = '#2b8a3e';
    ctx.fillRect(0, h * 0.16, w, h * 0.84);
    ctx.fillStyle = '#37b24d';
    const bumpR = w * 0.09;
    for (let bx = -bumpR * 0.3; bx <= w + bumpR; bx += bumpR * 1.25) {
      ctx.beginPath();
      ctx.arc(bx, h * 0.18, bumpR, Math.PI, 0);
      ctx.fill();
    }
    // Blossom speckles on hedge
    const blossoms = [
      [0.12, 0.22, '#ffd43b'],
      [0.29, 0.20, '#ff8787'],
      [0.64, 0.21, '#ffd43b'],
      [0.86, 0.23, '#ffdeeb'],
      [0.48, 0.19, '#ffa94d'],
    ] as const;
    for (const [fx, fy, col] of blossoms) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(w * fx, h * fy, w * 0.014, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden garden gallery backdrop & white picket slats
    const wallGrad = ctx.createLinearGradient(0, h * 0.28, 0, h);
    wallGrad.addColorStop(0, '#51cf66');
    wallGrad.addColorStop(0.55, '#2f9e44');
    wallGrad.addColorStop(1, '#1e6b2e');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, h * 0.29, w, h * 0.71);

    // Subtle picket slats
    ctx.fillStyle = 'rgba(255, 249, 219, 0.18)';
    for (let sx = w * 0.03; sx < w; sx += w * 0.10) {
      ctx.fillRect(sx, h * 0.26, w * 0.045, h * 0.45);
    }

    // Sunny carnival bunting flags across top edge
    const flagCount = 9;
    const fw = w / flagCount;
    const flagCols = ['#ff6b6b', '#ffd43b', '#ffffff', '#339af0'];
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.04);
    ctx.quadraticCurveTo(w * 0.5, h * 0.09, w, h * 0.04);
    ctx.stroke();
    for (let i = 0; i < flagCount; i++) {
      const fx = i * fw;
      const midT = (i + 0.5) / flagCount;
      const sagY = h * (0.04 + 0.1 * midT * (1 - midT));
      ctx.beginPath();
      ctx.moveTo(fx + 2, sagY - 2);
      ctx.lineTo(fx + fw - 2, sagY - 2);
      ctx.lineTo(fx + fw * 0.5, sagY + h * 0.055);
      ctx.closePath();
      ctx.fillStyle = flagCols[i % flagCols.length];
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Red Rock Canyon ACME Gold Mine Shooting Gallery
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#3b1e12');
    bg.addColorStop(0.42, '#6b3019');
    bg.addColorStop(1, '#2b140b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Rugged red-rock cavern strata stripes
    ctx.fillStyle = 'rgba(217, 114, 54, 0.22)';
    for (let i = 0; i < 6; i++) {
      const ry = h * (0.08 + i * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.quadraticCurveTo(w * 0.35, ry - h * 0.025, w * 0.68, ry + h * 0.015);
      ctx.lineTo(w, ry - h * 0.01);
      ctx.lineTo(w, ry + h * 0.045);
      ctx.lineTo(0, ry + h * 0.055);
      ctx.closePath();
      ctx.fill();
    }

    // Timber mine arch posts framing left & right edges
    ctx.fillStyle = '#5c381f';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.fillRect(0, 0, w * 0.06, h);
    ctx.strokeRect(-2, -2, w * 0.06 + 2, h + 4);
    ctx.fillRect(w * 0.94, 0, w * 0.06, h);
    ctx.strokeRect(w * 0.94, -2, w * 0.06 + 2, h + 4);

    // Crossbeam header
    ctx.fillStyle = '#754624';
    ctx.fillRect(0, 0, w, h * 0.055);
    ctx.strokeRect(-2, -2, w + 4, h * 0.055 + 2);

    // Warm hanging brass lanterns on left & right
    const flicker = 0.88 + Math.sin(animTime * 9.5) * 0.12;
    for (const lx of [w * 0.14, w * 0.86]) {
      const ly = h * 0.12;
      const glow = ctx.createRadialGradient(lx, ly, w * 0.01, lx, ly, w * 0.19 * flicker);
      glow.addColorStop(0, 'rgba(255, 224, 102, 0.55)');
      glow.addColorStop(1, 'rgba(255, 169, 77, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, w * 0.19 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = Math.max(2, w * 0.005);
      ctx.beginPath();
      ctx.moveTo(lx, h * 0.05);
      ctx.lineTo(lx, ly - w * 0.025);
      ctx.stroke();

      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.roundRect(lx - w * 0.024, ly - w * 0.024, w * 0.048, w * 0.056, 6);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawRail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rowIndex: 0 | 1 | 2,
  stageId: BiomeId
): void {
  const railY = h * (ROW_CONFIG[rowIndex].y + ROW_CONFIG[rowIndex].radius * 0.82);
  const railH = h * (0.042 + rowIndex * 0.008);
  const lineW = Math.max(2.2, w * 0.007);

  // Drop shadow beneath rail
  ctx.fillStyle = 'rgba(15, 10, 20, 0.35)';
  ctx.fillRect(0, railY + railH * 0.65, w, railH * 0.65);

  // Rail wooden plank face
  ctx.fillStyle =
    stageId === 'park'
      ? rowIndex === 0
        ? '#b07a45'
        : rowIndex === 1
          ? '#c48a4f'
          : '#d99e5b'
      : rowIndex === 0
        ? '#6c4223'
        : rowIndex === 1
          ? '#82502a'
          : '#995f33';
  ctx.fillRect(-4, railY, w + 8, railH);

  // Top highlight strip
  ctx.fillStyle = 'rgba(255, 244, 210, 0.25)';
  ctx.fillRect(0, railY + 2, w, Math.max(3, railH * 0.22));

  // Track slot groove
  ctx.fillStyle = 'rgba(24, 24, 27, 0.32)';
  ctx.fillRect(0, railY + railH * 0.48, w, Math.max(3, railH * 0.16));

  // Heavy cartoon outline top & bottom
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.moveTo(0, railY);
  ctx.lineTo(w, railY);
  ctx.moveTo(0, railY + railH);
  ctx.lineTo(w, railY + railH);
  ctx.stroke();

  // Canyon mine ore-cart corner barricades along bottom rail
  if (stageId === 'canyon' && rowIndex === 2) {
    for (const bx of [0.06, 0.94]) {
      const cw = w * 0.13;
      const ch = h * 0.065;
      const cx = w * bx - cw * 0.5;
      const cy = railY + railH - ch * 0.5;
      ctx.fillStyle = '#495057';
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(cx + cw * 0.2, cy + ch * 0.28, cw * 0.6, ch * 0.14);
    }
  }
}

function drawCutoutTarget(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: BazookaTarget,
  animTime: number
): void {
  const cx = t.x * w;
  const r = t.radius * Math.min(w, h * 0.92);
  const railAnchorY = h * (ROW_CONFIG[t.row].y + ROW_CONFIG[t.row].radius * 0.85);
  const popOffset = (1 - t.popProgress) * r * 1.45;
  const bob = Math.sin(animTime * 6 + t.wobbleSeed) * r * 0.05;
  const cy = t.y * h + popOffset + bob;
  const lineW = Math.max(2.2, w * 0.0068);

  ctx.save();
  ctx.translate(cx, cy);

  if (t.hit) {
    const hp = clamp01(t.hitTimer / 0.40);
    // Spin/flip wooden cutout flat when bonked
    const flipScale = Math.max(0.14, Math.abs(Math.cos(hp * Math.PI * 2.5)));
    ctx.translate(0, -hp * r * 0.35);
    ctx.rotate(t.spinDir * hp * 0.65);
    ctx.scale(flipScale, 1 - hp * 0.35);
    ctx.globalAlpha = 1 - hp * 0.72;
  }

  // Wooden carnival rail stick connecting downward behind rail
  ctx.fillStyle = '#d8a66c';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = lineW * 0.9;
  const stickW = Math.max(6, r * 0.26);
  const stickH = Math.max(12, railAnchorY - cy + r * 0.25);
  ctx.fillRect(-stickW * 0.5, r * 0.55, stickW, stickH);
  ctx.strokeRect(-stickW * 0.5, r * 0.55, stickW, stickH);

  if (t.kind === 'bomb') {
    // Ticking Red ACME Bomb / TNT Cutout
    drawOutlinedCircle(ctx, 0, r * 0.08, r * 0.82, '#e03131', lineW * 1.05);
    drawOutlinedCircle(ctx, 0, r * 0.08, r * 0.68, '#212529', lineW);

    // Gloss highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.22, r * 0.16, r * 0.25, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Red TNT band across center
    ctx.fillStyle = '#fa5252';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = lineW * 0.85;
    ctx.fillRect(-r * 0.64, -r * 0.14, r * 1.28, r * 0.42);
    ctx.strokeRect(-r * 0.64, -r * 0.14, r * 1.28, r * 0.42);

    ctx.fillStyle = '#fff9db';
    ctx.font = `900 ${Math.max(10, Math.round(r * 0.42))}px "Fredoka", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, r * 0.08);

    // Fuse cap & sparking fuse
    ctx.fillStyle = '#495057';
    ctx.fillRect(-r * 0.2, -r * 0.72, r * 0.4, r * 0.20);
    ctx.strokeRect(-r * 0.2, -r * 0.72, r * 0.4, r * 0.20);

    ctx.strokeStyle = '#f8f0dc';
    ctx.lineWidth = Math.max(2.5, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.quadraticCurveTo(r * 0.25, -r * 1.05, r * 0.42, -r * 0.88);
    ctx.stroke();

    const sparkR = r * (0.20 + Math.sin(animTime * 28 + t.wobbleSeed) * 0.07);
    ctx.fillStyle = Math.floor(animTime * 22) % 2 === 0 ? '#ffd43b' : '#ff922b';
    ctx.beginPath();
    ctx.arc(r * 0.43, -r * 0.89, sparkR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = lineW * 0.65;
    ctx.stroke();
  } else {
    const isGolden = t.kind === 'golden';
    // Cardboard cutout backing disc with thick outline (bright gold rim on Golden Bonus!)
    if (isGolden) {
      const auraR = r * (1.06 + Math.sin(animTime * 12 + t.wobbleSeed) * 0.06);
      ctx.fillStyle = 'rgba(255, 212, 59, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }
    drawOutlinedCircle(
      ctx,
      0,
      0,
      r * 0.86,
      isGolden ? '#ffd43b' : '#f1f3f5',
      lineW * (isGolden ? 1.1 : 1.0)
    );
    drawOutlinedCircle(
      ctx,
      0,
      0,
      r * 0.71,
      isGolden ? '#ffec99' : '#ffc9a6',
      lineW * 0.75
    );

    // Pith / catcher hat (golden crown-band on bonus cutout!)
    ctx.fillStyle = isGolden ? '#f59f00' : '#495057';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = lineW * 0.85;
    ctx.beginPath();
    ctx.arc(0, -r * 0.28, r * 0.50, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-r * 0.66, -r * 0.34, r * 1.32, r * 0.16, 6);
    ctx.fill();
    ctx.stroke();

    // Grumpy squinting eyes
    ctx.fillStyle = '#fff';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * r * 0.22, -r * 0.03, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(side * r * 0.20, -r * 0.01, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
    }
    // Angry slanted brows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = Math.max(2.5, r * 0.10);
    ctx.beginPath();
    ctx.moveTo(-r * 0.40, -r * 0.20);
    ctx.lineTo(-r * 0.08, -r * 0.12);
    ctx.moveTo(r * 0.40, -r * 0.20);
    ctx.lineTo(r * 0.08, -r * 0.12);
    ctx.stroke();

    // Iconic red bulb nose (shiny star glint on golden!)
    drawOutlinedCircle(
      ctx,
      0,
      r * 0.10,
      r * 0.16,
      isGolden ? '#ff922b' : '#fa5252',
      lineW * 0.7
    );

    // Big curling dark mustache
    ctx.fillStyle = isGolden ? '#5c381f' : '#212529';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = lineW * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.22);
    ctx.quadraticCurveTo(-r * 0.28, r * 0.16, -r * 0.44, r * 0.34);
    ctx.quadraticCurveTo(-r * 0.24, r * 0.42, 0, r * 0.30);
    ctx.quadraticCurveTo(r * 0.24, r * 0.42, r * 0.44, r * 0.34);
    ctx.quadraticCurveTo(r * 0.28, r * 0.16, 0, r * 0.22);
    ctx.fill();
    ctx.stroke();

    // Golden star emblem on hat
    if (isGolden) {
      ctx.fillStyle = '#fff9db';
      drawStar(ctx, 0, -r * 0.56, 5, r * 0.18, r * 0.08);
      ctx.fill();
      ctx.lineWidth = lineW * 0.6;
      ctx.stroke();
    } else {
      // Tiny net rim peeking right beside Dogcatcher cutout
      ctx.strokeStyle = '#f8f9fa';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(r * 0.78, -r * 0.08, r * 0.18, r * 0.26, 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = Math.max(1.2, r * 0.03);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSpinningBone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  lineW: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const shaftH = len * 0.34;
  const knobR = len * 0.23;

  ctx.fillStyle = '#fff9eb';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = lineW;

  ctx.beginPath();
  ctx.roundRect(-len * 0.5, -shaftH * 0.5, len, shaftH, shaftH * 0.4);
  ctx.fill();
  ctx.stroke();

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      drawOutlinedCircle(ctx, sx * len * 0.48, sy * shaftH * 0.46, knobR, '#fff9eb', lineW * 0.9);
    }
  }
  // Hide inner stroke seam
  ctx.fillStyle = '#fff9eb';
  ctx.fillRect(-len * 0.45, -shaftH * 0.38, len * 0.9, shaftH * 0.76);
  ctx.restore();
}

function drawTotoroBazooka(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: BoneBazookaState
): void {
  const baseX = w * 0.5;
  const baseY = h * 0.91;
  const scale = Math.min(w, h * 0.85) / 400;
  const lineW = Math.max(2.4, 3.0 * scale);
  const angle = Math.atan2(
    state.aimY * h - (baseY - 40 * scale),
    state.aimX * w - baseX
  );
  const clampedAngle = clampRange(angle, -Math.PI + 0.35, -0.35);
  const recoilPx = state.recoil * 15 * scale;
  const earFlap = state.recoil * 0.28 + Math.sin(state.animTime * 4.5) * 0.04;
  const tailWag = Math.sin(state.animTime * 10) * (state.sootTimer > 0 ? 0.12 : 0.38);

  ctx.save();
  ctx.translate(baseX, baseY);

  // Subtle shadow disc under Totoro
  ctx.fillStyle = 'rgba(15, 10, 20, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 12 * scale, 70 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sleek, pronounced curved tapered black-and-tan dachshund "rat tail" wagging at rear-right!
  ctx.save();
  ctx.translate(22 * scale, -4 * scale);
  ctx.rotate(tailWag + 0.32);
  ctx.beginPath();
  ctx.moveTo(-6 * scale, 0);
  ctx.quadraticCurveTo(22 * scale, -18 * scale, 36 * scale, -56 * scale);
  ctx.quadraticCurveTo(14 * scale, -22 * scale, 7 * scale, 3 * scale);
  ctx.closePath();
  ctx.fillStyle = '#1f1f24';
  ctx.fill();
  ctx.lineWidth = lineW * 0.85;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();
  // Subtle tan underside base accent
  ctx.fillStyle = '#d98236';
  ctx.beginPath();
  ctx.ellipse(5 * scale, -7 * scale, 4 * scale, 10 * scale, 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Totoro's plump black-and-tan dachshund body (viewed from behind / 3/4 back)
  ctx.fillStyle = state.sootTimer > 0 ? '#2b2d34' : '#1f1f24';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.ellipse(0, -10 * scale, 36 * scale, 30 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tan back-leg paw peeks
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#d98236';
    ctx.beginPath();
    ctx.ellipse(sx * 24 * scale, 14 * scale, 12 * scale, 8 * scale, sx * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head & big floppy ears
  const headY = -42 * scale + state.recoil * 5 * scale;
  drawOutlinedCircle(ctx, 0, headY, 27 * scale, '#1f1f24', lineW);

  // Left & Right floppy dachshund ears bouncing with recoil
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 22 * scale, headY - 6 * scale);
    ctx.rotate(side * (0.35 + earFlap));
    ctx.fillStyle = '#18181c';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.ellipse(side * 6 * scale, 22 * scale, 12 * scale, 26 * scale, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Tan cheek/neck rim peeking along sides of head
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#d98236';
    ctx.beginPath();
    ctx.arc(side * 16 * scale, headY + 12 * scale, 7 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute soot cloud tuft if player just puffed a TNT decoy
  if (state.sootTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.sootTimer / 0.35) * 0.65;
    drawOutlinedCircle(ctx, -18 * scale, headY - 26 * scale, 12 * scale, '#495057', lineW * 0.6);
    drawOutlinedCircle(ctx, 16 * scale, headY - 30 * scale, 10 * scale, '#343a40', lineW * 0.6);
    ctx.restore();
  }

  // Chunky Oversized Red-and-Steel ACME Bone Bazooka rotating toward tap
  ctx.save();
  ctx.translate(16 * scale, -40 * scale);
  ctx.rotate(clampedAngle + Math.PI * 0.5);
  ctx.translate(0, recoilPx);

  // Bazooka barrel
  ctx.fillStyle = '#e03131';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.roundRect(-15 * scale, -62 * scale, 30 * scale, 76 * scale, 8 * scale);
  ctx.fill();
  ctx.stroke();

  // Yellow racing stripe + metal muzzle collar
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(-13 * scale, -34 * scale, 26 * scale, 14 * scale);
  ctx.strokeRect(-15 * scale, -34 * scale, 30 * scale, 14 * scale);

  ctx.fillStyle = '#adb5bd';
  ctx.beginPath();
  ctx.roundRect(-19 * scale, -72 * scale, 38 * scale, 16 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Dark muzzle bore
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(0, -71 * scale, 12 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle bone peeking when ready
  if (state.fireCooldown < 0.06 && state.phase === 'playing') {
    drawSpinningBone(ctx, 0, -78 * scale, 22 * scale, 0, lineW * 0.7);
  }

  // Tan front paw gripping bazooka handle
  ctx.fillStyle = '#d98236';
  ctx.beginPath();
  ctx.arc(-14 * scale, -14 * scale, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function renderBazookaCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stageId: BiomeId,
  state: BoneBazookaState
): void {
  ctx.save();

  // Screen shake on TNT soot-puff decoy hit
  if (state.shakeTimer > 0) {
    const amp = (state.shakeTimer / 0.25) * 8;
    ctx.translate(
      (Math.random() - 0.5) * amp * 2,
      (Math.random() - 0.5) * amp * 2
    );
  }

  drawGalleryBackground(ctx, w, h, stageId, state.animTime);

  // Draw the 3 layered shooting gallery rows back-to-front so sticks tuck cleanly behind rails
  for (const rowIndex of [0, 1, 2] as const) {
    for (const t of state.targets) {
      if (t.row === rowIndex) {
        drawCutoutTarget(ctx, w, h, t, state.animTime);
      }
    }
    drawRail(ctx, w, h, rowIndex, stageId);
  }

  // Draw spinning bone projectiles flying toward tapped coordinates
  const boneLen = Math.min(w, h) * 0.085;
  const lineW = Math.max(2.0, w * 0.006);
  for (const pr of state.projectiles) {
    const u = clamp01(pr.elapsed / pr.duration);
    const px = (pr.startX + (pr.targetX - pr.startX) * u) * w;
    const py =
      (pr.startY + (pr.targetY - pr.startY) * u) * h -
      Math.sin(u * Math.PI) * h * 0.06;
    const scale = 1.08 - u * 0.36;
    // Motion streak
    ctx.strokeStyle = 'rgba(255, 249, 219, 0.55)';
    ctx.lineWidth = Math.max(3, boneLen * 0.24 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(
      (pr.startX + (pr.targetX - pr.startX) * Math.max(0, u - 0.22)) * w,
      (pr.startY + (pr.targetY - pr.startY) * Math.max(0, u - 0.22)) * h
    );
    ctx.lineTo(px, py);
    ctx.stroke();

    drawSpinningBone(ctx, px, py, boneLen * scale, u * Math.PI * 5, lineW * 0.85);
  }

  // Draw Crash-style crosshair impact flashes
  for (const fl of state.flashes) {
    const u = clamp01(fl.age / fl.maxAge);
    const fx = fl.x * w;
    const fy = fl.y * h;
    const fr = Math.min(w, h) * (0.045 + u * 0.045);
    ctx.save();
    ctx.globalAlpha = 1 - u;
    ctx.strokeStyle =
      fl.hitKind === 'golden'
        ? '#ffd43b'
        : fl.hitKind === 'bomb'
          ? '#ff6b6b'
          : fl.hitKind === 'catcher'
            ? '#74c0fc'
            : '#fff';
    ctx.lineWidth = Math.max(2.5, w * 0.008);
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.stroke();
    // Crosshair ticks
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(fx + Math.cos(ang) * fr * 0.55, fy + Math.sin(ang) * fr * 0.55);
      ctx.lineTo(fx + Math.cos(ang) * fr * 1.35, fy + Math.sin(ang) * fr * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw particles (stars, circles, cartoon soot/smoke puffs)
  for (const pt of state.particles) {
    const u = clamp01(pt.age / pt.maxAge);
    const px = pt.x * w;
    const py = pt.y * h;
    const pr = pt.size * Math.min(w, h) * (pt.shape === 'smoke' ? 1 : 1 - u * 0.65);
    ctx.save();
    ctx.globalAlpha = 1 - u;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    if (pt.shape === 'star') {
      drawStar(ctx, px, py, 5, pr * 1.3, pr * 0.55);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, pr), 0, Math.PI * 2);
      ctx.fill();
      if (pt.shape === 'smoke') ctx.stroke();
    }
    ctx.restore();
  }

  // Foreground Totoro & ACME Bone Bazooka
  drawTotoroBazooka(ctx, w, h, state);

  // Floating BONK / BULLSEYE / KABOOM popups
  for (const pop of state.popups) {
    const u = clamp01(pop.age / pop.maxAge);
    const px = clampRange(pop.x * w, w * 0.18, w * 0.82);
    const py = Math.max(h * 0.1, pop.y * h);
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, (u - 0.55) / 0.45);
    const fontSize = Math.max(14, Math.round(w * 0.048));
    ctx.font = `900 ${fontSize}px "Fredoka", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, fontSize * 0.28);
    ctx.strokeStyle = '#18181b';
    ctx.lineJoin = 'round';
    ctx.strokeText(pop.text, px, py);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
    ctx.restore();
  }

  ctx.restore();
}

export function createBoneBazookaBlastMinigame(): MinigameModule {
  return {
    id: 'bone_bazooka_blast',
    label: 'Bone Bazooka Blast!',
    mount(ctx, complete): MinigameHandle {
      const state = createBazookaState();
      const isPark = ctx.stageId === 'park';

      const shell = document.createElement('div');
      shell.className = `bazooka-shell ${isPark ? 'is-park' : 'is-canyon'}`;
      shell.innerHTML = `
        <div class="bazooka-hud">
          <div class="bazooka-title-pill">
            ${isPark ? '🎯 PARK GALLERY!' : '🎯 ACME MINE GALLERY!'}
          </div>
          <div class="bazooka-stats-row">
            <div class="bazooka-score-pill" id="bazooka-score-pill">⭐ 0/${BAZOOKA_TARGET_SCORE}</div>
            <div class="bazooka-streak-pill hidden" id="bazooka-streak-pill">🔥 x3</div>
            <div class="bazooka-timer-wrap">
              <div class="bazooka-timer-bar">
                <div class="bazooka-timer-fill" id="bazooka-timer-fill" style="width: 100%"></div>
              </div>
              <div class="bazooka-timer-text" id="bazooka-timer-text">${BAZOOKA_DURATION_SEC.toFixed(1)}s</div>
            </div>
          </div>
        </div>
        <div class="bazooka-board-wrap ${isPark ? 'is-park' : 'is-canyon'}" id="bazooka-board-wrap">
          <canvas class="bazooka-canvas" id="bazooka-canvas"></canvas>
          <div class="bazooka-lead-badge" id="bazooka-lead-badge">AIM &amp; TAP!</div>
          <div class="bazooka-result-banner hidden" id="bazooka-result-banner"></div>
        </div>
        <div class="bazooka-hint">
          <span class="bazooka-hint-desktop">CLICK CUTOUTS · AVOID TNT BOMBS!</span>
          <span class="bazooka-hint-touch">TAP CUTOUTS · AVOID TNT BOMBS!</span>
        </div>
      `;
      ctx.container.appendChild(shell);

      const canvas = shell.querySelector('#bazooka-canvas') as HTMLCanvasElement;
      const boardWrap = shell.querySelector('#bazooka-board-wrap') as HTMLDivElement;
      const scorePill = shell.querySelector('#bazooka-score-pill') as HTMLDivElement;
      const streakPill = shell.querySelector('#bazooka-streak-pill') as HTMLDivElement;
      const timerFill = shell.querySelector('#bazooka-timer-fill') as HTMLDivElement;
      const timerText = shell.querySelector('#bazooka-timer-text') as HTMLDivElement;
      const leadBadge = shell.querySelector('#bazooka-lead-badge') as HTMLDivElement;
      const resultBanner = shell.querySelector('#bazooka-result-banner') as HTMLDivElement;
      const c2d = canvas.getContext('2d');

      let logicalW = 360;
      let logicalH = 468;

      const resizeCanvas = (): void => {
        const vv = window.visualViewport;
        const vw = vv ? vv.width : window.innerWidth;
        const vh = vv ? vv.height : window.innerHeight;
        const maxW = Math.min(440, vw - 24);
        const maxH = Math.min(580, vh - 170);
        // Keep ~3:3.9 portrait-friendly gallery aspect ratio
        let nextW = maxW;
        let nextH = nextW * 1.26;
        if (nextH > maxH) {
          nextH = maxH;
          nextW = nextH / 1.26;
        }
        logicalW = Math.max(260, Math.floor(nextW));
        logicalH = Math.max(320, Math.floor(nextH));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(logicalW * dpr);
        canvas.height = Math.round(logicalH * dpr);
        canvas.style.width = `${logicalW}px`;
        canvas.style.height = `${logicalH}px`;
        boardWrap.style.width = `${logicalW}px`;
        boardWrap.style.height = `${logicalH}px`;
        if (c2d) {
          c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      };

      resizeCanvas();

      let paused = false;
      let finished = false;
      let resultShown = false;
      let resultTimer = 0;
      let lastTick = performance.now();
      let rafId = 0;

      const syncHud = (): void => {
        scorePill.textContent = `⭐ ${state.score}/${state.targetScore}`;
        if (state.streak >= BAZOOKA_STREAK_MIN) {
          streakPill.textContent = `🔥 x${state.streak}`;
          streakPill.classList.remove('hidden');
        } else {
          streakPill.classList.add('hidden');
        }
        const pct = Math.max(0, Math.min(100, (state.timeRemaining / BAZOOKA_DURATION_SEC) * 100));
        timerFill.style.width = `${pct.toFixed(1)}%`;
        timerFill.classList.toggle('is-warn', state.timeRemaining <= 8 && state.timeRemaining > 4);
        timerFill.classList.toggle('is-urgent', state.timeRemaining <= 4);
        timerText.textContent = `${state.timeRemaining.toFixed(1)}s`;
        leadBadge.classList.toggle('hidden', state.phase !== 'lead_in');
      };

      const showResultBanner = (): void => {
        if (resultShown) return;
        resultShown = true;
        const result = buildBazookaResult(state, ctx.scoreMultiplier);
        if (result.cleared) {
          ctx.soundManager.playMinigameJackpot();
          resultBanner.className = 'bazooka-result-banner is-jackpot';
        } else {
          ctx.soundManager.playMinigameBonk();
          resultBanner.className = 'bazooka-result-banner is-timeout';
        }
        resultBanner.innerHTML = `
          <div class="bazooka-res-title">${result.headline}</div>
          <div class="bazooka-res-pills">
            <span>🦴 +${result.bonusBones}</span>
            <span>⭐ +${Math.floor(result.bonusScore)}</span>
            ${result.refillPower ? '<span class="is-power">⚡ POWER FULL!</span>' : ''}
          </div>
        `;
      };

      const fireFromClientPoint = (clientX: number, clientY: number): void => {
        if (paused || finished || state.phase !== 'playing') return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (clientX - rect.left) / rect.width;
        const ny = (clientY - rect.top) / rect.height;
        const res = fireBazookaAt(state, nx, ny);
        if (res.fired) {
          ctx.soundManager.playBazookaFire();
        }
      };

      const onPointerDown = (e: PointerEvent): void => {
        e.preventDefault();
        fireFromClientPoint(e.clientX, e.clientY);
      };

      const onPointerMove = (e: PointerEvent): void => {
        if (paused || finished || state.phase !== 'playing') return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        state.aimX = clampRange((e.clientX - rect.left) / rect.width, 0.04, 0.96);
        state.aimY = clampRange((e.clientY - rect.top) / rect.height, 0.06, 0.78);
      };

      const onVisibilityChange = (): void => {
        if (document.hidden) {
          lastTick = performance.now();
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      window.addEventListener('resize', resizeCanvas);
      document.addEventListener('visibilitychange', onVisibilityChange);

      ctx.soundManager.playMinigameStart();
      syncHud();

      const tick = (now: number): void => {
        if (finished) return;
        const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
        lastTick = now;

        if (!paused && !document.hidden) {
          const ev = advanceBazookaSimulation(state, dt);
          for (const hit of ev.hits) {
            if (hit.kind === 'bomb') {
              ctx.soundManager.playBazookaBombPuff();
            } else {
              ctx.soundManager.playBazookaTargetHit(hit.kind === 'golden', hit.streak);
            }
          }
          if (state.phase === 'ended') {
            showResultBanner();
            resultTimer += dt;
            if (resultTimer >= BAZOOKA_RESULT_BANNER_SEC) {
              finished = true;
              complete(buildBazookaResult(state, ctx.scoreMultiplier));
              return;
            }
          }
          syncHud();
        }

        if (c2d) {
          renderBazookaCanvas(c2d, logicalW, logicalH, ctx.stageId, state);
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
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('resize', resizeCanvas);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          shell.remove();
        },
      };
    },
  };
}
