import * as THREE from 'three';
import type {
  AccessoryDef,
  AccessoryId,
  BiomeId,
  CaptureReason,
  CollectibleKind,
  WardrobeFidgetKind,
  ConsumableDef,
  ConsumableId,
  ConsumableInventory,
  ConsumablePackQty,
  DirIndex,
  DogBreedDef,
  DogBreedId,
  DogSkinDef,
  DogSkinId,
  GameState,
  JunctionKind,
  LanePlatformInstance,
  Layer3SkywayInstance,
  ObstacleKind,
  OncomingObstacleKind,
  PaceMode,
  PacePresetId,
  PowerLevelStats,
  PowerUpDef,
  PowerUpId,
  BundlePayoutPreview,
  SkinId,
  SkyPlatformInstance,
  SlopeProfile,
  StageDef,
  StampSlotDef,
  StoreBonePackDef,
  StoreBundleDef,
  StoreDogUnlockDef,
  StoreProductDef,
  StoreSkinUnlockDef,
} from './types';

export const TRACK_WIDTH = 7.2;
export const LANE_WIDTH = 2.1;
export const LANE_OFFSETS = [-2.1, 0, 2.1] as const;

export const GRAVITY = -46;
export const JUMP_VELOCITY = 16.2;
export const FAST_DROP_VELOCITY = -34;
export const SLIDE_DURATION = 0.68;

export const STUMBLE_DANGER_DURATION = 6.5;
export const DANGER_DECAY_DURATION = 8.0;

// Floor Chicken & Salmon anti-clump / anti-drought spawn spacing
export const CHICKEN_MAGNET_DURATION = 3.5;
export const CHICKEN_MAGNET_PULL_DIST_SQ = 85;
export const CHICKEN_FIRST_MIN_M = 140;
export const CHICKEN_FIRST_MAX_M = 360;
export const CHICKEN_MIN_SPACING_M = 320;
export const CHICKEN_MAX_SPACING_M = 520;

export const SALMON_FIRST_MIN_M = 120;
export const SALMON_FIRST_MAX_M = 320;
export const SALMON_MIN_SPACING_M = 280;
export const SALMON_MAX_SPACING_M = 440;

export const OPENING_SAFE_RUNWAY_MIN_M = 28;
export const OPENING_SAFE_RUNWAY_TURBO_MIN_M = 33;
export const OPENING_SAFE_RUNWAY_JITTER_M = 6;

export interface TreatScheduleState {
  nextChickenDist: number;
  nextSalmonDist: number;
  lastChickenDist: number;
  lastSalmonDist: number;
}

function rollRange(min: number, max: number, rng: () => number): number {
  return min + rng() * Math.max(0, max - min);
}

export function createInitialTreatSchedule(
  rng: () => number = Math.random
): TreatScheduleState {
  let nextChickenDist = rollRange(CHICKEN_FIRST_MIN_M, CHICKEN_FIRST_MAX_M, rng);
  let nextSalmonDist = rollRange(SALMON_FIRST_MIN_M, SALMON_FIRST_MAX_M, rng);
  if (Math.abs(nextChickenDist - nextSalmonDist) < 28) {
    if (nextChickenDist >= nextSalmonDist) {
      nextChickenDist = Math.min(CHICKEN_FIRST_MAX_M, nextSalmonDist + 28 + rng() * 24);
    } else {
      nextSalmonDist = Math.min(SALMON_FIRST_MAX_M, nextChickenDist + 28 + rng() * 24);
    }
  }
  return {
    nextChickenDist,
    nextSalmonDist,
    lastChickenDist: -CHICKEN_MIN_SPACING_M,
    lastSalmonDist: -SALMON_MIN_SPACING_M,
  };
}

export function cloneTreatSchedule(state: TreatScheduleState): TreatScheduleState {
  return {
    nextChickenDist: state.nextChickenDist,
    nextSalmonDist: state.nextSalmonDist,
    lastChickenDist: state.lastChickenDist,
    lastSalmonDist: state.lastSalmonDist,
  };
}

export function claimScheduledSpecialTreat(
  schedule: TreatScheduleState,
  absDist: number,
  rng: () => number = Math.random
): 'chicken' | 'salmon' | null {
  const chickenDue =
    absDist >= schedule.nextChickenDist &&
    absDist - schedule.lastChickenDist >= CHICKEN_MIN_SPACING_M;
  const salmonDue =
    absDist >= schedule.nextSalmonDist &&
    absDist - schedule.lastSalmonDist >= SALMON_MIN_SPACING_M;

  if (!chickenDue && !salmonDue) {
    return null;
  }

  let pick: 'chicken' | 'salmon';
  if (chickenDue && salmonDue) {
    const chickenOverdue = absDist - schedule.nextChickenDist;
    const salmonOverdue = absDist - schedule.nextSalmonDist;
    pick = chickenOverdue >= salmonOverdue ? 'chicken' : 'salmon';
  } else {
    pick = chickenDue ? 'chicken' : 'salmon';
  }

  if (pick === 'chicken') {
    schedule.lastChickenDist = absDist;
    schedule.nextChickenDist = absDist + rollRange(CHICKEN_MIN_SPACING_M, CHICKEN_MAX_SPACING_M, rng);
    schedule.nextSalmonDist = Math.max(schedule.nextSalmonDist, absDist + 14);
  } else {
    schedule.lastSalmonDist = absDist;
    schedule.nextSalmonDist = absDist + rollRange(SALMON_MIN_SPACING_M, SALMON_MAX_SPACING_M, rng);
    schedule.nextChickenDist = Math.max(schedule.nextChickenDist, absDist + 14);
  }

  return pick;
}

// Bone-Charged Superpowers tuning
export const DEFAULT_POWER_CHARGE_BONES = 35;

export interface PowerChargeTier {
  minDistM: number;
  bones: number;
}

export const POWER_CHARGE_TIERS: readonly PowerChargeTier[] = [
  { minDistM: 0, bones: 35 },
  { minDistM: 2500, bones: 40 },
  { minDistM: 5000, bones: 45 },
  { minDistM: 7500, bones: 50 },
];
export const POWER_MAX_LEVEL = 5;
export const POWER_UPGRADE_COSTS: readonly [number, number, number, number] = [75, 150, 300, 500];
export const SLOT_2_UNLOCK_COST = 60;
export const SUPER_MAGNET_DURATION = 9.0;
export const SUPER_MAGNET_PULL_DIST_SQ = 180;
export const ZOOMIES_DURATION = 6.0;
export const ZOOMIES_SPEED_MULT = 1.32;
export const ZOOMIES_MAX_EFFECTIVE_SPEED = 56.0;
export const ZOOMIES_SMASH_SCORE_BONUS = 15;
export const BARK_UNLOCK_COST = 40;
export const BARK_DURATION = 6.5;
export const BARK_VISUAL_RING_INTERVAL = 0.25;
export const BARK_BLAST_SFX_COOLDOWN = 0.16;
export const BARK_BLAST_RANGE = 54;
export const BARK_BLAST_SCORE_BONUS = 80;
export const BARK_BLAST_COMBO_STEP = 20;
export const BARK_BLAST_SCORE_CAP = 180;
export const BARK_BLAST_BONUS_BONES = 1;
export const BUBBLE_UNLOCK_COST = 60;
export const BUBBLE_DURATION = 14.0;
export const BUBBLE_MAX_HITS = 2;
export const BUBBLE_HIT_IFRAMES = 0.65;
export const BUBBLE_BOUNCE_SCORE_BONUS = 40;
export const BUBBLE_SCORE_MULT_BONUS = 1;
export const SLOWMO_UNLOCK_COST = 80;
export const SLOWMO_DURATION = 7.5;
export const SLOWMO_TIME_SCALE = 0.52;
export const SLOWMO_RAMP_IN_SEC = 0.18;
export const SLOWMO_RAMP_OUT_SEC = 0.25;
export const SLOWMO_SCORE_MULT_BONUS = 2;
export const GLIDE_UNLOCK_COST = 150;
export const GLIDE_DURATION = 9.0;
export const GLIDE_HOVER_Y = 3.65;
export const GLIDE_HOVER_BOB_AMP = 0.08;
export const GLIDE_HOVER_BOB_SPEED = 6.5;
export const GLIDE_ASCEND_SPEED = 22.0;
export const GLIDE_DESCEND_SPEED = 32.0;
export const GLIDE_EXPIRY_GRACE_SEC = 0.85;
export const GLIDE_SKY_HOP_SCORE_BONUS = 60;
export const BURROW_UNLOCK_COST = 100;
export const BURROW_DURATION = 8.5;
export const BURROW_TUNNEL_SCORE_BONUS = 45;
export const BURROW_TUNNEL_BONUS_BONES = 1;
export const BURROW_POPUP_GRACE_SEC = 0.85;
export const BURROW_TREASURE_INTERVAL_SEC = 1.15;
export const BURROW_TREASURE_BONES = 3;
export const BURROW_BURIED_SALMON_CHANCE = 0.25;
export const BURROW_BURIED_SALMON_SCORE_BONUS = 100;
export const BURROW_POPUP_BLAST_RANGE = 20;
export const BURROW_POPUP_BONUS_BONES = 5;
export const SALMON_MULT_DURATION = 7.0;

// Layer 2: Jumpable 1- and 2-Lane Rooftop Platforms (Subway Surfers-style)
export const LAYER2_PLATFORM_Y = 2.0;
export const LAYER2_PLATFORM_WIDTH = 1.95;
export const LAYER2_PLATFORM_HALF_WIDTH = 0.975;
export const LAYER2_RAMP_LENGTH = 5.5;
export const LAYER2_LANDING_TOLERANCE = 0.42;
export const LAYER2_BONE_OFFSET_Y = 0.85;
export const LAYER2_TURN_END_CLEARANCE = 16;
export const LAYER2_DROPOFF_GRACE_SEC = 0.35;

// Elevated 3-Lane Sky Bridges & ACME Springboard Trampolines (Layer 3 ready)
export const SKY_PLATFORM_Y = 3.0;
export const SKY_PLATFORM_DECK_THICKNESS = 0.24;
export const SKY_PLATFORM_TRAMPOLINE_LAUNCH_VEL = 19.5;
export const SKY_PLATFORM_DROPOFF_GRACE_SEC = 0.65;
export const SKY_PLATFORM_BOUNCE_SCORE_BONUS = 35;
export const SKY_PLATFORM_BONE_OFFSET_Y = 0.85;
export const SKY_PLATFORM_MIN_SEG_LEN = 64;
export const SKY_PLATFORM_END_CLEARANCE = 20;
export const SKY_PLATFORM_TRAMPOLINE_LEAD = 8.0;

// Layer 3: Rare Long Elevated High Skyway Deck (unreachable by normal jumps)
export const LAYER3_SKYWAY_Y = 5.6;
export const LAYER3_DECK_THICKNESS = 0.26;
export const LAYER3_TRAMPOLINE_LAUNCH_VEL = 26.2;
export const LAYER3_TRAMPOLINE_LEAD = 10.0;
export const LAYER3_TRAMPOLINE_SPAWN_CHANCE = 0.55;
export const LAYER3_LANDING_TOLERANCE = 0.45;
export const LAYER3_MIN_SPAN_M = 140;
export const LAYER3_MAX_SPAN_M = 260;
export const LAYER3_TURN_END_CLEARANCE = 22;
export const LAYER3_DROPOFF_GRACE_SEC = 0.90;
export const LAYER3_TRAMPOLINE_BONUS = 50;
export const LAYER3_FINISH_JACKPOT_SCORE = 250;
export const LAYER3_FINISH_JACKPOT_BONES = 10;
export const LAYER3_BONE_OFFSET_Y = 0.85;
export const LAYER3_GLIDE_UPDRAFT_Y = LAYER3_SKYWAY_Y + 0.65;
export const LAYER3_GHOST_OPACITY = 0.12;
export const LAYER3_CADENCE_MIN_M = 450;
export const LAYER3_CADENCE_MAX_M = 650;
export const LAYER3_FIRST_MIN_M = 240;
export const LAYER3_FIRST_MAX_M = 360;

export const POWER_UPS: PowerUpDef[] = [
  {
    id: 'magnet',
    name: 'Super Magnet',
    shortName: 'Magnet',
    icon: '🧲',
    desc: 'Wide vacuum pulls nearby bones, chickens & salmon!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: SUPER_MAGNET_DURATION,
    unlockCost: 0,
    accentColor: '#ff8a3d',
  },
  {
    id: 'zoomies',
    name: 'Invincible Zoomies',
    shortName: 'Zoomies',
    icon: '⚡',
    desc: '6.0s invincible turbo sprint + auto-turns tricky corners!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: ZOOMIES_DURATION,
    unlockCost: 0,
    accentColor: '#38bdf8',
  },
  {
    id: 'bark',
    name: 'Sonic WOOF!',
    shortName: 'WOOF!',
    icon: '🔊',
    desc: '6.5s continuous 54u sonic wave blasts hazards into +80→+180× combo score & +1 🦴 each!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: BARK_DURATION,
    unlockCost: BARK_UNLOCK_COST,
    accentColor: '#a855f7',
  },
  {
    id: 'bubble',
    name: 'Bubble Guard',
    shortName: 'Bubble',
    icon: '🫧',
    desc: '14.0s 2-hit crash shield + +1× score multiplier while intact!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: BUBBLE_DURATION,
    unlockCost: BUBBLE_UNLOCK_COST,
    accentColor: '#22d3ee',
  },
  {
    id: 'slowmo',
    name: 'Slow-Mo Sniff',
    shortName: 'Slow-Mo',
    icon: '⏱️',
    desc: '7.5s slow-motion reflexes + +2× score multiplier for fast corners & hazards!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: SLOWMO_DURATION,
    unlockCost: SLOWMO_UNLOCK_COST,
    accentColor: '#6366f1',
  },
  {
    id: 'burrow',
    name: 'Dachshund Burrow',
    shortName: 'Burrow',
    icon: '🐾',
    desc: '8.5s underground Buried Treasure hunt — immune to ALL hazards, digs up golden 🦴, surprise buried 🐟 & 20u Pop-Up Blast!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: BURROW_DURATION,
    unlockCost: BURROW_UNLOCK_COST,
    accentColor: '#d97706',
  },
  {
    id: 'glide',
    name: 'Floppy-Ear Glide',
    shortName: 'Glide',
    icon: '🪽',
    desc: '9.0s Sky Cruise — soar over ALL road hazards, land on Sky Bridges, dive for treats & +60× Sky Hops!',
    chargeBones: DEFAULT_POWER_CHARGE_BONES,
    duration: GLIDE_DURATION,
    unlockCost: GLIDE_UNLOCK_COST,
    accentColor: '#38bdf8',
  },
];

export const JUMP_BUFFER_WINDOW = 0.14;
export const LANE_SWITCH_SPEED = 14.5;
export const LANE_SPRING_RATE = 18.5;
export const LANE_VEL_MAX = 24.0;

export const CAM_LATERAL_LAG_RATE = 10.5;
export const CAM_LATERAL_FOLLOW_RATIO = 0.62;
export const CAM_SWIPE_ROLL_MAX = 0.032;
export const CAM_FOV_BASE = 58;
export const CAM_FOV_SPEED_BOOST_MAX = 4.5;
export const CAM_FOV_ZOOMIES_BOOST = 5.5;
export const CAM_FOV_HEADSTART_BOOST = 7.0;
export const CAM_FOV_SLOWMO_OFFSET = -3.5;
export const CAM_FOV_LERP_RATE = 7.5;
export const CAM_FOV_UPDATE_EPS = 0.015;
export const CAM_SHAKE_MAX = 0.24;
export const CAM_SHAKE_DECAY = 9.5;

export function smoothBlend(curr: number, target: number, rate: number, dt: number): number {
  if (dt <= 0) return curr;
  return curr + (target - curr) * (1 - Math.exp(-rate * dt));
}

export function stepLaneSpring(
  lateralX: number,
  targetLane: number,
  dt: number
): { lateralX: number; laneVelX: number } {
  const desiredX = targetLane * LANE_WIDTH;
  if (dt <= 0) return { lateralX, laneVelX: 0 };
  const nextX =
    Math.abs(desiredX - lateralX) < 0.002
      ? desiredX
      : smoothBlend(lateralX, desiredX, LANE_SPRING_RATE, dt);
  const laneVelX = clamp((nextX - lateralX) / dt, -LANE_VEL_MAX, LANE_VEL_MAX);
  return { lateralX: nextX, laneVelX };
}

export function computeDynamicChaseFov(params: {
  aspect: number;
  speed: number;
  baseStartSpeed: number;
  endgameMaxSpeed: number;
  zoomiesActive: boolean;
  headstartActive: boolean;
  slowmoActive: boolean;
  playing: boolean;
}): number {
  const portraitBoost = params.aspect < 1 ? clamp((1 - params.aspect) * 20, 0, 14) : 0;
  const baseFov = CAM_FOV_BASE + portraitBoost;
  if (!params.playing) return baseFov;
  const speedT = clamp(
    (params.speed - params.baseStartSpeed) /
      Math.max(1, params.endgameMaxSpeed - params.baseStartSpeed),
    0,
    1
  );
  let offset = speedT * CAM_FOV_SPEED_BOOST_MAX;
  if (params.headstartActive) {
    offset = Math.max(offset, CAM_FOV_HEADSTART_BOOST);
  } else if (params.zoomiesActive) {
    offset = Math.max(offset, CAM_FOV_ZOOMIES_BOOST);
  }
  if (params.slowmoActive) {
    offset += CAM_FOV_SLOWMO_OFFSET;
  }
  return baseFov + offset;
}

export function stepCameraShake(currentShake: number, dt: number): number {
  if (currentShake <= 0 || dt <= 0) return 0;
  const next = currentShake * Math.exp(-CAM_SHAKE_DECAY * dt);
  return next < 0.002 ? 0 : next;
}

export const READY_BONE_S = 5.8;
export const ZONE_LENGTH = 200;
export const PLAYABLE_BIOMES: BiomeId[] = ['park', 'canyon', 'alley', 'alps'];

export const INCOMING_HAZARD_MIN_SEG_LEN = 54;
export const STRAIGHT_LOOKAHEAD_DEPTH = 3; // Keeps ~170-210m straight road ahead into horizon fog
export const SCENE_FOG_NEAR = 82;
export const SCENE_FOG_FAR = 172;
export const CAMERA_FAR = 250;
export const SKYDOME_RADIUS = 205;

export const ONCOMING_ENGAGE_DIST = 115; // Start charging from far down the straightaway
export const ONCOMING_WARN_DIST = 66; // Play audio telegraph & popup at readable range
export const ONCOMING_LOOKAHEAD_MIN_MEET_S = 16; // Safe local-s meeting margin inside straight lookahead chunk
export const ONCOMING_CLEARANCE_PAD = 14; // Static-obstacle-free half-corridor around expected meeting zone

export const ONCOMING_BASE_SPEEDS: Record<OncomingObstacleKind, number> = {
  rccar: 8.4,
  tennisball: 9.2,
  icecream_rush: 7.6,
  trashcan: 8.8,
  rollingboulder: 8.6,
  minecart: 7.8,
  penguin: 8.6,
  snowball: 8.4,
};

export const ONCOMING_SPEED_CURVE = {
  rampStartDist: 140,
  rampEndDist: 4000,
  maxMultiplier: 2.1,
  paceScale: {
    classic: 1.0,
    turbo: 1.12,
  } as Record<PaceMode, number>,
};

export const TURBO_SCORE_MULT = 1.15;
export const OBSTACLE_SPACING_TIGHTEN_START_M = 1500;
export const OBSTACLE_SPACING_MID_M = 4000;
export const OBSTACLE_SPACING_TIGHTEN_END_M = 5000;
export const OBSTACLE_SPACING_FINAL_END_M = 8000;

export const ENDGAME_ESCALATION_START_M = 1500;
export const ENDGAME_MID_DIST_CLASSIC_M = 4000;
export const ENDGAME_MID_DIST_TURBO_M = 3500;
export const ENDGAME_FINAL_DIST_CLASSIC_M = 7500;
export const ENDGAME_FINAL_DIST_TURBO_M = 6800;
export const ENDGAME_MID_INTENSITY = 0.65;
export const ENDGAME_THREE_LANE_MIN_INTENSITY = 0.2;

export const STRAIGHT_CHUNK_MIN = 58;
export const STRAIGHT_CHUNK_MAX = 72;
export const PARK_SETPIECE_CHUNK_MIN = 64;
export const PARK_SETPIECE_CHUNK_MAX = 74;
export const STRAIGHT_SINGLE_MAX = 108; // Rem <= 108 stays 1 chunk; > 108 splits so every chunk >= 54

export const QUICK_TURN_MIN_ALT_LEN = 30;
export const QUICK_TURN_MIN_UTURN_LEN = 36; // 36 + 7.2 = 43.2m centerline clearance prevents U-turn prop/cliff overlap
export const QUICK_TURN_MAX_LEN = 64; // Scaled for 46-52+ u/s endgame fairness; isQuickTurn explicitly skips incoming moving hazards

export const QUICK_TURN_REACTION_SEC: Record<PaceMode, number> = {
  classic: 1.5,
  turbo: 1.34,
};

export const POST_TURN_SAFE_RUNWAY_MIN_M = 22;
export const POST_TURN_SAFE_RUNWAY_MAX_M = 36;
export const POST_TURN_REACTION_SEC = 0.95;

export const QUICK_TURN_COMBO_UNLOCK_DIST_2 = 450;
export const QUICK_TURN_COMBO_UNLOCK_DIST_3 = 1050;
export const QUICK_TURN_COMBO_UNLOCK_DIST_4 = 1800;
export const QUICK_TURN_SINGLE_OBSTACLE_MIN_LEN = 42;

export const TURN_APPROACH_BONUS_M = 3.0;
export const TURN_EARLY_BUFFER_BONUS_M = 3.0;

export interface StraightStretchBand {
  label: 'short' | 'medium' | 'long' | 'marathon' | 'mega';
  minDist: number;
  maxDist: number;
  minPathDist: number;
  weight: number;
}

export const STRAIGHT_STRETCH_BANDS: StraightStretchBand[] = [
  { label: 'short', minDist: 50, maxDist: 105, minPathDist: 0, weight: 25 },
  { label: 'medium', minDist: 106, maxDist: 260, minPathDist: 0, weight: 32 },
  { label: 'long', minDist: 261, maxDist: 450, minPathDist: 140, weight: 22 },
  { label: 'marathon', minDist: 451, maxDist: 600, minPathDist: 260, weight: 11 },
  { label: 'mega', minDist: 601, maxDist: 750, minPathDist: 420, weight: 10 },
];

export const QUICK_TURN_COMBO_PATTERNS: Record<'easy' | 'medium' | 'hard', ('left' | 'right')[][]> = {
  easy: [
    ['left', 'right'],
    ['right', 'left'],
  ],
  medium: [
    ['left', 'right', 'left'],
    ['right', 'left', 'right'],
    ['left', 'left', 'right'],
    ['right', 'right', 'left'],
  ],
  hard: [
    ['left', 'right', 'left', 'right'],
    ['right', 'left', 'right', 'left'],
    ['left', 'left', 'right', 'right'],
    ['right', 'right', 'left', 'left'],
    ['right', 'right', 'left', 'right'],
    ['left', 'left', 'right', 'left'],
  ],
};

export interface PacePreset {
  label: string;
  tagline: string;
  startSpeed: number;
  midSpeed: number;
  lateSpeed: number;
  endgameMaxSpeed: number;
  maxSpeed: number;
  phase1Dist: number;
  phase1TimeSec: number;
  phase2Dist: number;
  phase3ScaleDist: number;
  firstTurnDist: number;
  ballStartDist: number;
  turnZoneApproach: number;
  earlyBufferDist: number;
  obstacleSpacingMin: number;
  obstacleSpacingMax: number;
  endgameSpacingMin: number;
  endgameSpacingMax: number;
  finalSpacingMin: number;
  finalSpacingMax: number;
}

export const PACE_PRESETS: Record<PaceMode, PacePreset> = {
  classic: {
    label: 'Classic',
    tagline: 'Approachable start that ramps relentlessly into marathon endgame speed',
    startSpeed: 14.5,
    midSpeed: 26.5,
    lateSpeed: 38.0,
    endgameMaxSpeed: 46.0,
    maxSpeed: 46.0,
    phase1Dist: 1200,
    phase1TimeSec: 55,
    phase2Dist: 4000,
    phase3ScaleDist: 4200,
    firstTurnDist: 155,
    ballStartDist: 340,
    turnZoneApproach: 9.5,
    earlyBufferDist: 17.0,
    obstacleSpacingMin: 18.0,
    obstacleSpacingMax: 24.0,
    endgameSpacingMin: 14.0,
    endgameSpacingMax: 18.5,
    finalSpacingMin: 12.5,
    finalSpacingMax: 16.5,
  },
  turbo: {
    label: 'Turbo',
    tagline: 'Fierce high-speed chase from step one with +15% score bonus!',
    startSpeed: 18.5,
    midSpeed: 33.0,
    lateSpeed: 44.0,
    endgameMaxSpeed: 52.0,
    maxSpeed: 52.0,
    phase1Dist: 1200,
    phase1TimeSec: 46,
    phase2Dist: 4000,
    phase3ScaleDist: 4200,
    firstTurnDist: 125,
    ballStartDist: 165,
    turnZoneApproach: 9.5,
    earlyBufferDist: 18.0,
    obstacleSpacingMin: 15.0,
    obstacleSpacingMax: 20.0,
    endgameSpacingMin: 12.0,
    endgameSpacingMax: 15.5,
    finalSpacingMin: 11.0,
    finalSpacingMax: 14.2,
  },
};

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'none',
    name: 'Classic Totoro',
    icon: '🐾',
    desc: 'Pure vintage pup look',
    costBones: 0,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'bandana',
    name: 'Red Bandana',
    icon: '🧣',
    desc: 'Polka-dot canyon neckerchief',
    costBones: 400,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'goggles',
    name: 'Aviator Goggles',
    icon: '🕶️',
    desc: 'Vintage pilot shades for high-speed dashes',
    costBones: 1200,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'bowtie',
    name: 'Dapper Bowtie',
    icon: '🎀',
    desc: 'Snazzy red cartoon bowtie',
    costBones: 750,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'propeller',
    name: 'Propeller Cap',
    icon: '🧢',
    desc: 'Spins faster as Totoro speeds up!',
    costBones: 2000,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'crown',
    name: 'Golden Crown',
    icon: '👑',
    desc: 'Royalty of the Looney Park',
    costBones: 3500,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'cowboy',
    name: 'Canyon Stetson',
    icon: '🤠',
    desc: 'Classic tan Wild West cowboy hat w/ red hatband',
    costBones: 2500,
    costChickens: 0,
    costSalmon: 0,
    allowTestUnlock: true,
  },
  {
    id: 'fedora',
    name: 'Noir Fedora',
    icon: '🕵️',
    desc: 'Sleek dark-indigo detective fedora w/ gold ribbon',
    costBones: 4500,
    costChickens: 0,
    costSalmon: 0,
    allowTestUnlock: true,
  },
  {
    id: 'beanie',
    name: 'Alpine Beanie',
    icon: '🧶',
    desc: 'Cozy red-and-white striped knit cap w/ fluffy pom-pom',
    costBones: 6500,
    costChickens: 0,
    costSalmon: 0,
    allowTestUnlock: true,
  },
  {
    id: 'shades',
    name: 'Cool Shades',
    icon: '😎',
    desc: 'Chunky glossy black-and-gold cartoon sunglasses',
    costBones: 9000,
    costChickens: 0,
    costSalmon: 0,
    allowTestUnlock: true,
  },
  {
    id: 'chef',
    name: 'Chef Toque',
    icon: '👨‍🍳',
    desc: 'Tall puffy white cartoon chef hat',
    costBones: 12000,
    costChickens: 0,
    costSalmon: 0,
    allowTestUnlock: true,
  },
];

export const WARDROBE_FIDGET_KINDS: readonly Exclude<WardrobeFidgetKind, 'none'>[] = [
  'sit_wag',
  'tail_chase',
  'paw_tap',
  'ear_shake',
];

export const WARDROBE_FIDGET_INTERVAL_MIN = 4.0;
export const WARDROBE_FIDGET_INTERVAL_MAX = 5.2;

export const WARDROBE_FIDGET_DURATIONS: Record<Exclude<WardrobeFidgetKind, 'none'>, number> = {
  sit_wag: 2.8,
  tail_chase: 1.9,
  paw_tap: 2.1,
  ear_shake: 1.15,
};

export const WARDROBE_TRYON_SPIN_DUR = 0.65;

export function getAccessoryDef(id: AccessoryId): AccessoryDef {
  return ACCESSORIES.find((a) => a.id === id) ?? ACCESSORIES[0];
}

export function pickNextWardrobeFidget(
  prev: WardrobeFidgetKind,
  rng: () => number = Math.random
): Exclude<WardrobeFidgetKind, 'none'> {
  const pool = WARDROBE_FIDGET_KINDS.filter((k) => k !== prev);
  const idx = Math.floor(clamp(rng(), 0, 0.999999) * pool.length);
  return pool[idx] ?? 'sit_wag';
}

export const BIOME_LABELS: Record<BiomeId, { title: string; shortLabel: string; fogHex: number }> = {
  park: {
    title: '🏡 SUNNY PARK!',
    shortLabel: '🏡 Sunny Park',
    fogHex: 0x9ee2ff,
  },
  canyon: {
    title: '🏜️ RED ROCK CANYON!',
    shortLabel: '🏜️ Red Rock Canyon',
    fogHex: 0xf0d8a8,
  },
  alley: {
    title: '🌙 MOONLIT ALLEY!',
    shortLabel: '🌙 Moonlit Alley',
    fogHex: 0x3b4172,
  },
  alps: {
    title: '🏔️ SNOWY ALPS!',
    shortLabel: '🏔️ Snowy Alps',
    fogHex: 0xcceeff,
  },
};

export const STAGES: StageDef[] = [
  {
    id: 'park',
    name: 'Sunny Park',
    shortName: 'Park',
    icon: '🏡',
    color: '#40c057',
    available: true,
    desc: 'Sunlit boardwalk, picket fences & classic park chase.',
    costBones: 0,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'canyon',
    name: 'Red Rock Canyon',
    shortName: 'Canyon',
    icon: '🏜️',
    color: '#e8590c',
    available: true,
    desc: 'Cacti, runaway mine carts, rolling boulders & Falling ACME Anvils!',
    costBones: 250,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'alley',
    name: 'Moonlit Alley',
    shortName: 'Alley',
    icon: '🌙',
    color: '#5c7cfa',
    available: true,
    desc: 'Steam vents, rolling trash cans, falling pianos & city rooftop chase!',
    costBones: 600,
    costChickens: 0,
    costSalmon: 0,
  },
  {
    id: 'alps',
    name: 'Snowy Alps',
    shortName: 'Alps',
    icon: '🏔️',
    color: '#3bc9db',
    available: true,
    desc: 'Icy ski slopes, sliding penguins, falling icicles & ski-lift skyways!',
    costBones: 1200,
    costChickens: 0,
    costSalmon: 0,
  },
];

export const STAMP_CARD_SLOTS: StampSlotDef[] = [
  {
    id: 'park',
    name: 'Sunny Park',
    icon: '🏡',
    color: '#40c057',
    available: true,
    subtitle: 'Reach 200m in Park',
  },
  {
    id: 'canyon',
    name: 'Red Rock Canyon',
    icon: '🏜️',
    color: '#e8590c',
    available: true,
    subtitle: 'Reach 200m in Canyon',
  },
  {
    id: 'alley',
    name: 'Moonlit Alley',
    icon: '🌙',
    color: '#5c7cfa',
    available: true,
    subtitle: 'Reach 200m in Alley',
  },
  {
    id: 'alps',
    name: 'Snowy Alps',
    icon: '🏔️',
    color: '#3bc9db',
    available: true,
    subtitle: 'Reach 200m in Alps',
  },
];

export const DEFAULT_MUSIC_VOLUME = 0.75;
export const DEFAULT_SFX_VOLUME = 0.85;

export function clampAudioVolume(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export const STORAGE_KEYS = {
  bestScore: 'totoro_bone_dash_best_v1',
  muted: 'totoro_bone_dash_muted_v1',
  musicMuted: 'totoro_bone_dash_music_muted_v1',
  sfxMuted: 'totoro_bone_dash_sfx_muted_v1',
  musicVolume: 'totoro_bone_dash_music_vol_v1',
  sfxVolume: 'totoro_bone_dash_sfx_vol_v1',
  pace: 'totoro_bone_dash_pace_v3',
  bank: 'totoro_bone_dash_bank_v1',
  stages: 'totoro_bone_dash_stages_v1',
  missions: 'totoro_bone_dash_missions_v1',
  stamps: 'totoro_bone_dash_stamps_v1',
  powerUp: 'totoro_bone_dash_powerup_v1',
  powerLoadout: 'totoro_bone_dash_power_loadout_v1',
  consumables: 'totoro_bone_dash_consumables_v1',
  dogRoster: 'totoro_bone_dash_dogs_v1',
  storeEntitlements: 'totoro_bone_dash_store_v1',
  devTestMode: 'totoro_bone_dash_dev_test_v1',
} as const;

export const SHOWCASE_EMOTE_DURATION_SEC = 1.65;

export const DOG_BREEDS: readonly DogBreedDef[] = [
  {
    id: 'dachshund',
    name: 'Totoro',
    breedLabel: 'Black-and-Tan Dachshund',
    flavor: 'The original sleek sausage speedster with floppy ears & rat tail.',
    emoteLabel: '🦴 SAUSAGE SPIN',
    emotePopup: 'ARF! ARF! 🦴',
    costBones: 0,
    coatPrimary: '#222228',
    coatSecondary: '#d98236',
    coatAccent: '#f2aa63',
    earStyle: 'floppy',
    tailStyle: 'rat',
  },
  {
    id: 'corgi',
    name: 'Biscuit',
    breedLabel: 'Pembroke Corgi',
    flavor: 'Fluffy ginger-and-white loaf with perky fox ears & peach-butt wiggle.',
    emoteLabel: '🍑 CORGI WIGGLE',
    emotePopup: 'YIP! YIP! 🍑',
    costBones: 25000,
    coatPrimary: '#e0812c',
    coatSecondary: '#fffaf0',
    coatAccent: '#f4b266',
    earStyle: 'upright',
    tailStyle: 'nub',
  },
  {
    id: 'shiba',
    name: 'Mochi',
    breedLabel: 'Shiba Inu',
    flavor: 'Crisp fox-red & cream sprinter with chubby cheeks & curled donut tail.',
    emoteLabel: '🌀 DONUT SPIN',
    emotePopup: 'MUCH SPEED! ✨',
    costBones: 45000,
    coatPrimary: '#dc6b20',
    coatSecondary: '#fff5e0',
    coatAccent: '#f39c55',
    earStyle: 'upright',
    tailStyle: 'donut',
  },
  {
    id: 'frenchie',
    name: 'Puddles',
    breedLabel: 'French Bulldog',
    flavor: 'Stocky fawn tuxedo tank with huge bat ears, wrinkles & grumpy snout.',
    emoteLabel: '😤 BAT-EAR BOUNCE',
    emotePopup: 'SNORT! 😤',
    costBones: 75000,
    coatPrimary: '#dcc098',
    coatSecondary: '#faf4e8',
    coatAccent: '#23202a',
    earStyle: 'bat',
    tailStyle: 'stub',
  },
  {
    id: 'husky',
    name: 'Luna',
    breedLabel: 'Siberian Husky',
    flavor: 'Slate-and-snow wolf-dog with ice-blue eyes & dramatic plume tail.',
    emoteLabel: '🐺 MOON HOWL',
    emotePopup: 'AWOOOOO! 🎵',
    costBones: 120000,
    coatPrimary: '#5a6878',
    coatSecondary: '#f8fafc',
    coatAccent: '#38bdf8',
    earStyle: 'upright',
    tailStyle: 'plume',
    eyeIrisColor: '#38bdf8',
  },
];

export function isDogBreedId(value: unknown): value is DogBreedId {
  return (
    value === 'dachshund' ||
    value === 'corgi' ||
    value === 'shiba' ||
    value === 'frenchie' ||
    value === 'husky'
  );
}

export function getDogBreedDef(id: DogBreedId): DogBreedDef {
  return DOG_BREEDS.find((d) => d.id === id) ?? DOG_BREEDS[0];
}

export const DOG_SKINS: readonly DogSkinDef[] = [
  {
    id: 'classic',
    name: 'Natural Coat',
    icon: '🐾',
    desc: "Each breed's iconic natural cartoon coat!",
    costBones: 0,
  },
  {
    id: 'dappled',
    name: 'Dappled Spots',
    icon: '🎨',
    desc: 'Playful cream, chocolate & tan cartoon spots!',
    costBones: 4000,
    allowTestUnlock: true,
  },
  {
    id: 'sweater',
    name: 'Alpine Sweater',
    icon: '🧶',
    desc: 'Cozy red-and-cream striped knit winter sweater!',
    costBones: 8000,
    allowTestUnlock: true,
  },
  {
    id: 'tuxedo',
    name: 'Midnight Tux',
    icon: '🤵',
    desc: 'Sleek black tuxedo jacket & crisp white shirt front!',
    costBones: 15000,
    allowTestUnlock: true,
  },
  {
    id: 'hotdog',
    name: 'Hot Dog Bun',
    icon: '🌭',
    desc: 'Toasted cartoon bun with a bright wavy mustard squiggle!',
    costBones: 22000,
    allowTestUnlock: true,
  },
  {
    id: 'superhero',
    name: 'Super-Pup Cape',
    icon: '🦸',
    desc: 'Royal-blue hero suit & fluttering red cartoon cape!',
    costBones: 32000,
    allowTestUnlock: true,
  },
  {
    id: 'nightswatch',
    name: "Night's Watch Cloak",
    icon: '🐺',
    desc: 'Shaggy black wolf-fur cloak & dead-serious brooding face!',
    costBones: 45000,
    allowTestUnlock: true,
  },
  {
    id: 'golden',
    name: 'Solid Gold Legend',
    icon: '🏆',
    desc: 'Gleaming solid cartoon gold coat, ears & trophy tail!',
    costBones: 75000,
    allowTestUnlock: true,
  },
];

export function isDogSkinId(value: unknown): value is DogSkinId {
  return (
    value === 'classic' ||
    value === 'dappled' ||
    value === 'sweater' ||
    value === 'tuxedo' ||
    value === 'hotdog' ||
    value === 'nightswatch' ||
    value === 'superhero' ||
    value === 'golden'
  );
}

export function getDogSkinDef(id: DogSkinId): DogSkinDef {
  return DOG_SKINS.find((s) => s.id === id) ?? DOG_SKINS[0];
}

export const CONSUMABLE_IDS: readonly ConsumableId[] = ['battery', 'headstart', 'biscuit'];

export const STARTER_CONSUMABLES: Readonly<ConsumableInventory> = {
  battery: 1,
  headstart: 1,
  biscuit: 1,
};

export const CONSUMABLE_DEFS: readonly ConsumableDef[] = [
  {
    id: 'battery',
    name: 'Instant Battery',
    shortName: 'Battery',
    icon: '⚡',
    desc: 'Instantly fills your superpower bar to FULL mid-run!',
    accentColor: '#fbbf24',
    packs: [
      { qty: 1, costBones: 60 },
      { qty: 5, costBones: 250, badge: 'SAVE' },
      { qty: 10, costBones: 450, badge: 'BEST' },
    ],
  },
  {
    id: 'headstart',
    name: 'Rocket Headstart',
    shortName: 'Headstart',
    icon: '🚀',
    desc: 'Blast 500m ahead invincible at the start of a run!',
    accentColor: '#fb7185',
    packs: [
      { qty: 1, costBones: 120 },
      { qty: 5, costBones: 500, badge: 'SAVE' },
      { qty: 10, costBones: 900, badge: 'BEST' },
    ],
  },
  {
    id: 'biscuit',
    name: 'Golden Biscuit',
    shortName: 'Biscuit',
    icon: '🍪',
    desc: 'Spend 1 biscuit on Save Totoro to revive cleanly!',
    accentColor: '#f59e0b',
    packs: [
      { qty: 1, costBones: 150 },
      { qty: 5, costBones: 650, badge: 'SAVE' },
      { qty: 10, costBones: 1150, badge: 'BEST' },
    ],
  },
];

export function getConsumableDef(id: ConsumableId): ConsumableDef {
  return CONSUMABLE_DEFS.find((d) => d.id === id) ?? CONSUMABLE_DEFS[0];
}

export function getConsumablePackCost(id: ConsumableId, qty: ConsumablePackQty): number | null {
  const def = CONSUMABLE_DEFS.find((d) => d.id === id);
  if (!def) return null;
  const pack = def.packs.find((p) => p.qty === qty);
  return pack ? pack.costBones : null;
}

export function canUseInstantBattery(input: {
  state: GameState;
  batteryCount: number;
  powerCharge: number;
  activePowerChargeGoal: number;
  isAnySuperpowerActive: boolean;
}): boolean {
  return (
    input.state === 'PLAYING' &&
    input.batteryCount > 0 &&
    input.powerCharge < input.activePowerChargeGoal &&
    !input.isAnySuperpowerActive
  );
}

export function applyInstantBatteryCharge(input: {
  inventory: ConsumableInventory;
  state: GameState;
  powerCharge: number;
  activePowerChargeGoal: number;
  isAnySuperpowerActive: boolean;
}): {
  used: boolean;
  inventory: ConsumableInventory;
  nextPowerCharge: number;
} {
  if (
    !canUseInstantBattery({
      state: input.state,
      batteryCount: Math.max(0, Math.floor(input.inventory.battery ?? 0)),
      powerCharge: input.powerCharge,
      activePowerChargeGoal: input.activePowerChargeGoal,
      isAnySuperpowerActive: input.isAnySuperpowerActive,
    })
  ) {
    return {
      used: false,
      inventory: input.inventory,
      nextPowerCharge: input.powerCharge,
    };
  }
  return {
    used: true,
    inventory: {
      ...input.inventory,
      battery: Math.max(0, Math.floor(input.inventory.battery ?? 0)) - 1,
    },
    nextPowerCharge: input.activePowerChargeGoal,
  };
}

export const HEADSTART_OFFER_WINDOW_SEC = 4.5;
export const HEADSTART_OFFER_MAX_DIST_M = 140;
export const HEADSTART_DISTANCE_M = 500;
export const HEADSTART_SPEED = 54.0;
export const HEADSTART_FLY_HEIGHT = 1.45;
export const HEADSTART_LANDING_CLEAR_M = 42;
export const HEADSTART_LANDING_GRACE_SEC = 1.2;

export function isHeadstartOfferAvailable(input: {
  state: GameState;
  headstartCount: number;
  distanceM: number;
  offerRemainingSec: number;
  headstartActive: boolean;
}): boolean {
  return (
    input.state === 'PLAYING' &&
    input.headstartCount > 0 &&
    input.distanceM < HEADSTART_OFFER_MAX_DIST_M &&
    input.offerRemainingSec > 0 &&
    !input.headstartActive
  );
}

export function stepHeadstartOffer(input: {
  offerRemainingSec: number;
  dt: number;
  headstartCount: number;
  distanceM: number;
  headstartActive: boolean;
}): number {
  if (
    input.headstartActive ||
    input.headstartCount <= 0 ||
    input.distanceM >= HEADSTART_OFFER_MAX_DIST_M
  ) {
    return 0;
  }
  return Math.max(0, input.offerRemainingSec - Math.max(0, input.dt));
}

export function stepHeadstartDash(
  remainingM: number,
  ds: number
): { nextRemainingM: number; completed: boolean } {
  if (remainingM <= 0) {
    return { nextRemainingM: 0, completed: false };
  }
  const nextRemainingM = Math.max(0, remainingM - Math.max(0, ds));
  return {
    nextRemainingM,
    completed: nextRemainingM <= 0,
  };
}

export function dirForward(d: DirIndex, out = new THREE.Vector3()): THREE.Vector3 {
  switch (d) {
    case 0:
      return out.set(0, 0, -1);
    case 1:
      return out.set(1, 0, 0);
    case 2:
      return out.set(0, 0, 1);
    case 3:
      return out.set(-1, 0, 0);
  }
}

export function dirRight(d: DirIndex, out = new THREE.Vector3()): THREE.Vector3 {
  switch (d) {
    case 0:
      return out.set(1, 0, 0);
    case 1:
      return out.set(0, 0, 1);
    case 2:
      return out.set(-1, 0, 0);
    case 3:
      return out.set(0, 0, -1);
  }
}

export function turnRight(d: DirIndex): DirIndex {
  return ((d + 1) % 4) as DirIndex;
}

export function turnLeft(d: DirIndex): DirIndex {
  return ((d + 3) % 4) as DirIndex;
}

export function dirYaw(d: DirIndex): number {
  return -d * (Math.PI / 2);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function normalizePaceMode(saved: string | null | undefined): PaceMode {
  if (saved === 'turbo') return 'turbo';
  return 'classic';
}

export function computeRunSpeed(
  paceId: PacePresetId,
  runTimeSec: number,
  distanceM: number
): number {
  const preset = PACE_PRESETS[paceId];
  const t = Math.max(0, Number.isFinite(runTimeSec) ? runTimeSec : 0);
  const d = Math.max(0, Number.isFinite(distanceM) ? distanceM : 0);

  // Phase 1 (0 -> 1,200m): approachable hybrid time+distance ramp from startSpeed to midSpeed
  const p1 = clamp(0.6 * (d / preset.phase1Dist) + 0.4 * (t / preset.phase1TimeSec), 0, 1);
  const phase1Gain = (preset.midSpeed - preset.startSpeed) * (p1 * (1.35 - 0.35 * p1));

  // Phase 2 (1,200m -> 4,000m): brisk distance climb from midSpeed to lateSpeed
  const phase2Span = Math.max(1, preset.phase2Dist - preset.phase1Dist);
  const p2 = clamp((d - preset.phase1Dist) / phase2Span, 0, 1);
  const phase2Gain = (preset.lateSpeed - preset.midSpeed) * (p2 * (1.2 - 0.2 * p2));

  // Phase 3 (4,000m -> 10,000m+): relentless asymptotic climb toward endgameMaxSpeed
  const excess3 = Math.max(0, d - preset.phase2Dist);
  const phase3Gain =
    (preset.endgameMaxSpeed - preset.lateSpeed) * (1 - Math.exp(-excess3 / preset.phase3ScaleDist));

  return clamp(
    preset.startSpeed + phase1Gain + phase2Gain + phase3Gain,
    preset.startSpeed,
    preset.endgameMaxSpeed
  );
}

export function computeEndgameIntensity(distanceM: number, paceId: PaceMode): number {
  if (!Number.isFinite(distanceM) || distanceM <= ENDGAME_ESCALATION_START_M) return 0;
  const d = Math.max(0, distanceM);
  const midDist = paceId === 'turbo' ? ENDGAME_MID_DIST_TURBO_M : ENDGAME_MID_DIST_CLASSIC_M;
  const finalDist = paceId === 'turbo' ? ENDGAME_FINAL_DIST_TURBO_M : ENDGAME_FINAL_DIST_CLASSIC_M;

  if (d <= midDist) {
    const t1 = clamp(
      (d - ENDGAME_ESCALATION_START_M) / Math.max(1, midDist - ENDGAME_ESCALATION_START_M),
      0,
      1
    );
    const e1 = t1 * (1.25 - 0.25 * t1);
    return clamp(ENDGAME_MID_INTENSITY * e1, 0, ENDGAME_MID_INTENSITY);
  }

  const t2 = clamp((d - midDist) / Math.max(1, finalDist - midDist), 0, 1);
  const e2 = t2 * (1.25 - 0.25 * t2);
  return clamp(ENDGAME_MID_INTENSITY + (1 - ENDGAME_MID_INTENSITY) * e2, ENDGAME_MID_INTENSITY, 1);
}

export function computeObstacleRowSpacing(
  paceId: PacePresetId,
  distanceM: number
): { min: number; max: number } {
  const preset = PACE_PRESETS[paceId];
  const d = Math.max(0, Number.isFinite(distanceM) ? distanceM : 0);
  if (d <= OBSTACLE_SPACING_TIGHTEN_START_M) {
    return { min: preset.obstacleSpacingMin, max: preset.obstacleSpacingMax };
  }
  if (d <= OBSTACLE_SPACING_MID_M) {
    const span = Math.max(1, OBSTACLE_SPACING_MID_M - OBSTACLE_SPACING_TIGHTEN_START_M);
    const t = clamp((d - OBSTACLE_SPACING_TIGHTEN_START_M) / span, 0, 1);
    const eased = t * (2 - t);
    return {
      min: lerp(preset.obstacleSpacingMin, preset.endgameSpacingMin, eased),
      max: lerp(preset.obstacleSpacingMax, preset.endgameSpacingMax, eased),
    };
  }
  const span = Math.max(1, OBSTACLE_SPACING_FINAL_END_M - OBSTACLE_SPACING_MID_M);
  const t = clamp((d - OBSTACLE_SPACING_MID_M) / span, 0, 1);
  const eased = t * (2 - t);
  return {
    min: lerp(preset.endgameSpacingMin, preset.finalSpacingMin, eased),
    max: lerp(preset.endgameSpacingMax, preset.finalSpacingMax, eased),
  };
}

export interface RowPatternWeights {
  singleLane: number;
  twoLane: number;
  threeLane: number;
}

export function computeRowPatternWeights(intensity: number): RowPatternWeights {
  const i = clamp(Number.isFinite(intensity) ? intensity : 0, 0, 1);
  const threeLaneRaw =
    i <= ENDGAME_THREE_LANE_MIN_INTENSITY
      ? 0
      : 0.32 * ((i - ENDGAME_THREE_LANE_MIN_INTENSITY) / (1 - ENDGAME_THREE_LANE_MIN_INTENSITY));
  const twoLaneRaw = 0.26 + 0.24 * (i * (1.3 - 0.3 * i));
  const singleLaneRaw = Math.max(0.15, 1 - twoLaneRaw - threeLaneRaw);
  const sum = singleLaneRaw + twoLaneRaw + threeLaneRaw;
  return {
    singleLane: singleLaneRaw / sum,
    twoLane: twoLaneRaw / sum,
    threeLane: threeLaneRaw / sum,
  };
}

export type RowLaneSlot = 'open' | 'jump' | 'slide' | 'hard' | 'layer2';

export interface PrevRowSolvabilityContext {
  lanes: readonly [RowLaneSlot, RowLaneSlot, RowLaneSlot];
  gapMeters: number;
  runnerSpeed?: number;
}

export function isObstacleRowSolvable(
  lanes: readonly [RowLaneSlot, RowLaneSlot, RowLaneSlot],
  prevRow?: PrevRowSolvabilityContext
): boolean {
  const hasTraversableGround = lanes.some(
    (slot) => slot === 'open' || slot === 'jump' || slot === 'slide'
  );
  if (!hasTraversableGround) {
    return false;
  }

  if (prevRow) {
    const prevForcedJump =
      prevRow.lanes.includes('jump') &&
      !prevRow.lanes.includes('open') &&
      !prevRow.lanes.includes('slide');
    const currForcedSlide =
      lanes.includes('slide') && !lanes.includes('open') && !lanes.includes('jump');
    if (prevForcedJump && currForcedSlide) {
      const minRecoveryGap = Math.max(14, (prevRow.runnerSpeed ?? 44) * 0.48);
      if (prevRow.gapMeters < minRecoveryGap) {
        return false;
      }
    }
  }

  return true;
}

export function computeEffectiveRunSpeed(baseSpeed: number, isZoomiesActive: boolean): number {
  if (!isZoomiesActive) return baseSpeed;
  const boosted = baseSpeed * ZOOMIES_SPEED_MULT;
  return Math.min(Math.max(ZOOMIES_MAX_EFFECTIVE_SPEED, baseSpeed + 1), boosted);
}

export interface TurnWindowDistances {
  turnZoneApproach: number;
  earlyBufferDist: number;
}

export function computePostTurnSafeRunway(speed: number): number {
  const safeSpeed = Math.max(0, Number.isFinite(speed) ? speed : 0);
  return clamp(
    safeSpeed * POST_TURN_REACTION_SEC,
    POST_TURN_SAFE_RUNWAY_MIN_M,
    POST_TURN_SAFE_RUNWAY_MAX_M
  );
}

export function computeTurnWindows(
  paceId: PacePresetId,
  effectiveSpeed: number,
  segmentLength: number,
  isQuickTurn: boolean
): TurnWindowDistances {
  const preset = PACE_PRESETS[paceId];
  const safeSpeed = Math.max(0, Number.isFinite(effectiveSpeed) ? effectiveSpeed : 0);
  const maxApproach = isQuickTurn
    ? Math.max(4, segmentLength - 8)
    : Math.min(24.0, Math.max(4, segmentLength - 8));
  const approachFactor = isQuickTurn ? 0.52 : 0.48;
  const turnZoneApproach = Math.min(
    Math.max(preset.turnZoneApproach + TURN_APPROACH_BONUS_M, safeSpeed * approachFactor),
    maxApproach
  );
  const earlyBufferDist = Math.min(
    Math.max(
      preset.earlyBufferDist + TURN_EARLY_BUFFER_BONUS_M,
      safeSpeed * 0.95 + TURN_EARLY_BUFFER_BONUS_M
    ),
    Math.max(8, segmentLength - 4)
  );
  return { turnZoneApproach, earlyBufferDist };
}

export function isOncomingObstacleKind(kind: ObstacleKind): kind is OncomingObstacleKind {
  return (
    kind === 'rccar' ||
    kind === 'tennisball' ||
    kind === 'icecream_rush' ||
    kind === 'trashcan' ||
    kind === 'rollingboulder' ||
    kind === 'minecart' ||
    kind === 'penguin' ||
    kind === 'snowball'
  );
}

export function isSkyDropObstacleKind(kind: ObstacleKind): boolean {
  return kind === 'anvil' || kind === 'piano' || kind === 'icicle';
}

function unwrapSlopeProfile(
  segOrProfile: { slopeProfile?: SlopeProfile | null } | SlopeProfile | null | undefined
): SlopeProfile | null {
  if (!segOrProfile) return null;
  if ('startS' in segOrProfile) {
    return segOrProfile;
  }
  return segOrProfile.slopeProfile ?? null;
}

export function getSegmentSurfaceY(
  segOrProfile: { slopeProfile?: SlopeProfile | null } | SlopeProfile | null | undefined,
  s: number
): number {
  const p = unwrapSlopeProfile(segOrProfile);
  if (!p || s <= p.startS || s >= p.endS) return 0;
  const L = p.endS - p.startS;
  if (L <= 0.001) return 0;
  const u = (s - p.startS) / L;
  const a = Math.max(0.1, (1 - p.ridgeFrac) * 0.5);
  if (u < a) {
    const t = u / a;
    return p.peakHeight * (3 * t * t - 2 * t * t * t);
  }
  if (u <= 1 - a) {
    return p.peakHeight;
  }
  const t = (u - (1 - a)) / a;
  return p.peakHeight * (1 - (3 * t * t - 2 * t * t * t));
}

export function getSegmentSurfacePitch(
  segOrProfile: { slopeProfile?: SlopeProfile | null } | SlopeProfile | null | undefined,
  s: number
): number {
  const p = unwrapSlopeProfile(segOrProfile);
  if (!p || s <= p.startS || s >= p.endS) return 0;
  const L = p.endS - p.startS;
  if (L <= 0.001) return 0;
  const u = (s - p.startS) / L;
  const a = Math.max(0.1, (1 - p.ridgeFrac) * 0.5);
  let dyDs = 0;
  if (u < a) {
    const t = u / a;
    dyDs = (p.peakHeight / (a * L)) * 6 * t * (1 - t);
  } else if (u <= 1 - a) {
    dyDs = 0;
  } else {
    const t = (u - (1 - a)) / a;
    dyDs = -(p.peakHeight / (a * L)) * 6 * t * (1 - t);
  }
  return Math.atan(dyDs);
}

export function getOncomingHazardSpeed(
  kind: OncomingObstacleKind,
  runDistance: number,
  pace: PaceMode
): number {
  const { rampStartDist, rampEndDist, maxMultiplier, paceScale } = ONCOMING_SPEED_CURVE;
  const t = clamp((runDistance - rampStartDist) / Math.max(1, rampEndDist - rampStartDist), 0, 1);
  const eased = t * (2 - t);
  const distMult = 1 + (maxMultiplier - 1) * eased;
  return ONCOMING_BASE_SPEEDS[kind] * distMult * paceScale[pace];
}

export interface SweptRelativeHit {
  overlapsS: boolean;
  crossedInterval: boolean;
  tClosest: number;
  minAbsS: number;
}

export function testSweptRelativeS(
  prevTotoroS: number,
  currTotoroS: number,
  prevObsS: number,
  currObsS: number,
  hitRadiusS: number
): SweptRelativeHit {
  const d0 = prevTotoroS - prevObsS;
  const d1 = currTotoroS - currObsS;
  const delta = d1 - d0;
  const tClosest = Math.abs(delta) > 1e-6 ? clamp(-d0 / delta, 0, 1) : 1;
  const closestD = d0 + delta * tClosest;
  const minAbsS = Math.abs(closestD);
  const crossedInterval = d0 * d1 <= 0;
  const overlapsS = crossedInterval || minAbsS <= hitRadiusS;
  return { overlapsS, crossedInterval, tClosest, minAbsS };
}

export function getPowerUpDef(id: PowerUpId): PowerUpDef {
  return POWER_UPS.find((p) => p.id === id) ?? POWER_UPS[0];
}

export function getPowerUpgradeCost(level: number): number | null {
  if (!Number.isFinite(level)) return null;
  const lvl = Math.floor(level);
  if (lvl < 1 || lvl >= POWER_MAX_LEVEL) return null;
  return POWER_UPGRADE_COSTS[lvl - 1] ?? null;
}

function roundPowerStat1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getPowerStatsForLevel(id: PowerUpId, level: number): PowerLevelStats {
  const lvl = clamp(Math.floor(Number.isFinite(level) ? level : 1), 1, POWER_MAX_LEVEL);
  const step = lvl - 1;
  switch (id) {
    case 'magnet':
      return {
        level: lvl,
        duration: roundPowerStat1(SUPER_MAGNET_DURATION + step * 1.5),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ + step * 12.5,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: BURROW_TREASURE_BONES,
      };
    case 'zoomies':
      return {
        level: lvl,
        duration: roundPowerStat1(ZOOMIES_DURATION + step * 0.8),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: BURROW_TREASURE_BONES,
      };
    case 'bark':
      return {
        level: lvl,
        duration: roundPowerStat1(BARK_DURATION + step * 0.8),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: BURROW_TREASURE_BONES,
      };
    case 'bubble':
      return {
        level: lvl,
        duration: roundPowerStat1(BUBBLE_DURATION + step * 2.0),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: lvl >= 5 ? 3 : 2,
        treasureBones: BURROW_TREASURE_BONES,
      };
    case 'slowmo':
      return {
        level: lvl,
        duration: roundPowerStat1(SLOWMO_DURATION + step * 1.0),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: BURROW_TREASURE_BONES,
      };
    case 'burrow':
      return {
        level: lvl,
        duration: roundPowerStat1(BURROW_DURATION + step * 1.0),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: lvl >= 4 ? 4 : 3,
      };
    case 'glide':
      return {
        level: lvl,
        duration: roundPowerStat1(GLIDE_DURATION + step * 1.2),
        pullDistSq: SUPER_MAGNET_PULL_DIST_SQ,
        maxHits: BUBBLE_MAX_HITS,
        treasureBones: BURROW_TREASURE_BONES,
      };
  }
}

export function getPowerChargeTargetForDistance(distanceM: number): number {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  let target = POWER_CHARGE_TIERS[0].bones;
  for (const tier of POWER_CHARGE_TIERS) {
    if (d >= tier.minDistM) {
      target = tier.bones;
    }
  }
  return target;
}

export function syncPowerChargeGoalForDistance(
  currentCharge: number,
  currentGoal: number,
  distanceM: number
): number {
  const safeGoal = Math.max(DEFAULT_POWER_CHARGE_BONES, Math.floor(currentGoal));
  // CRITICAL FAIRNESS RULE: never un-ready an already full power bar when crossing a tier threshold
  if (currentCharge >= safeGoal) {
    return safeGoal;
  }
  return Math.max(safeGoal, getPowerChargeTargetForDistance(distanceM));
}

export interface PowerChargeDisplay {
  current: number;
  max: number;
  ready: boolean;
  pct: number;
}

export function getPowerChargeDisplay(
  charge: number,
  powerId: PowerUpId,
  chargeMaxOverride?: number
): PowerChargeDisplay {
  const max = Math.max(1, chargeMaxOverride ?? getPowerUpDef(powerId).chargeBones);
  const current = Math.max(0, Math.min(max, Math.floor(charge)));
  const ready = charge >= max;
  return {
    current,
    max,
    ready,
    pct: clamp((current / max) * 100, 0, 100),
  };
}

export function accumulatePowerCharge(
  currentCharge: number,
  amount: number,
  powerId: PowerUpId,
  anySuperpowerActive: boolean,
  chargeMaxOverride?: number
): { nextCharge: number; becameReady: boolean; max: number } {
  const max = Math.max(1, chargeMaxOverride ?? getPowerUpDef(powerId).chargeBones);
  if (anySuperpowerActive || amount <= 0 || currentCharge >= max) {
    return { nextCharge: currentCharge, becameReady: false, max };
  }
  const nextCharge = Math.min(max, currentCharge + amount);
  return {
    nextCharge,
    becameReady: currentCharge < max && nextCharge >= max,
    max,
  };
}

export interface TreatRewardResult {
  scoreGain: number;
  bankBoneGain: number;
}

export function computeTreatRewards(
  kind: CollectibleKind,
  scoreMultiplier: number,
  bankMultiplier: number
): TreatRewardResult {
  const baseScore = kind === 'bone' ? 10 : kind === 'chicken' ? 50 : 100;
  return {
    scoreGain: baseScore * scoreMultiplier,
    bankBoneGain: kind === 'bone' ? bankMultiplier : 0,
  };
}

export interface BarkBlastRewardResult {
  baseScoreBonus: number;
  scoreGain: number;
  runBoneGain: number;
  bankBoneGain: number;
}

export function computeBarkBlastReward(
  comboIndex: number,
  scoreMultiplier: number,
  bankMultiplier: number
): BarkBlastRewardResult {
  const step = Math.max(0, Math.floor(comboIndex));
  const baseScoreBonus = Math.min(
    BARK_BLAST_SCORE_CAP,
    BARK_BLAST_SCORE_BONUS + step * BARK_BLAST_COMBO_STEP
  );
  return {
    baseScoreBonus,
    scoreGain: baseScoreBonus * scoreMultiplier,
    runBoneGain: BARK_BLAST_BONUS_BONES,
    bankBoneGain: BARK_BLAST_BONUS_BONES * bankMultiplier,
  };
}

export interface BurrowTreasureDigResult {
  runBoneGain: number;
  bankBoneGain: number;
  salmonFound: boolean;
  salmonScoreGain: number;
}

export function rollBurrowTreasureDig(input: {
  salmonAlreadyFoundThisCast: boolean;
  scoreMultiplier: number;
  bankMultiplier: number;
  treasureBones?: number;
  rng?: () => number;
}): BurrowTreasureDigResult {
  const roll = (input.rng ?? Math.random)();
  const bones =
    input.treasureBones !== undefined && Number.isFinite(input.treasureBones)
      ? Math.max(1, Math.floor(input.treasureBones))
      : BURROW_TREASURE_BONES;
  const salmonFound =
    !input.salmonAlreadyFoundThisCast && roll < BURROW_BURIED_SALMON_CHANCE;
  return {
    runBoneGain: bones,
    bankBoneGain: bones * input.bankMultiplier,
    salmonFound,
    salmonScoreGain: salmonFound
      ? BURROW_BURIED_SALMON_SCORE_BONUS * input.scoreMultiplier
      : 0,
  };
}

export function collectForwardBlastTargets<
  TSeg extends {
    length: number;
    junctionKind: JunctionKind;
    obstacles: Array<{ s: number; hit: boolean }>;
    straightBranch: TSeg | null;
  },
>(
  activeSegment: TSeg,
  totoroS: number,
  range = BARK_BLAST_RANGE
): Array<{ segment: TSeg; obstacle: TSeg['obstacles'][number]; distAhead: number }> {
  const hits: Array<{ segment: TSeg; obstacle: TSeg['obstacles'][number]; distAhead: number }> = [];
  let seg: TSeg | null = activeSegment;
  let baseOffset = 0;

  while (seg !== null && baseOffset - totoroS <= range) {
    for (const obs of seg.obstacles) {
      if (obs.hit) continue;
      const distAhead = baseOffset + obs.s - totoroS;
      if (distAhead >= -1.0 && distAhead <= range) {
        hits.push({ segment: seg, obstacle: obs, distAhead });
      }
    }
    if (seg.junctionKind === 'straight' && seg.straightBranch !== null && seg.length > 0) {
      baseOffset += seg.length;
      seg = seg.straightBranch;
    } else {
      break;
    }
  }

  hits.sort((a, b) => a.distAhead - b.distAhead);
  return hits;
}

export function computeScoreMultiplier(
  grandSweepUnlocked: boolean,
  salmonActive: boolean,
  bubbleActive: boolean,
  slowmoActive = false,
  pace: PaceMode = 'classic'
): number {
  const base =
    (grandSweepUnlocked ? 2 : 1) +
    (salmonActive ? 1 : 0) +
    (bubbleActive ? BUBBLE_SCORE_MULT_BONUS : 0) +
    (slowmoActive ? SLOWMO_SCORE_MULT_BONUS : 0);
  return pace === 'turbo' ? Math.round(base * TURBO_SCORE_MULT * 100) / 100 : base;
}

export function computeSlowmoTimeScale(
  slowmoTimer: number,
  duration = SLOWMO_DURATION
): number {
  if (!Number.isFinite(slowmoTimer) || slowmoTimer <= 0) return 1.0;
  const safeDur = Math.max(0.01, duration);
  const elapsed = clamp(safeDur - slowmoTimer, 0, safeDur);
  const smooth = (x: number): number => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const inFactor = SLOWMO_RAMP_IN_SEC > 0 ? smooth(elapsed / SLOWMO_RAMP_IN_SEC) : 1;
  const outFactor = SLOWMO_RAMP_OUT_SEC > 0 ? smooth(slowmoTimer / SLOWMO_RAMP_OUT_SEC) : 1;
  const blend = Math.min(inFactor, outFactor);
  return lerp(1.0, SLOWMO_TIME_SCALE, blend);
}

export function stepGlideVerticalPhysics(input: {
  posY: number;
  velY: number;
  worldDt: number;
  glideActive: boolean;
  glideHovering: boolean;
  hoverPhase: number;
  groundY?: number;
  hoverTargetY?: number;
}): {
  posY: number;
  velY: number;
  hoverPhase: number;
  landed: boolean;
  isHoverCruise: boolean;
} {
  const groundY = input.groundY ?? 0;
  const baseHoverY = input.hoverTargetY ?? GLIDE_HOVER_Y;

  if (input.glideActive && input.glideHovering) {
    const nextHoverPhase = input.hoverPhase + input.worldDt * GLIDE_HOVER_BOB_SPEED;
    const targetY = baseHoverY + Math.sin(nextHoverPhase) * GLIDE_HOVER_BOB_AMP;
    const diff = targetY - input.posY;
    const rate = diff >= 0 ? GLIDE_ASCEND_SPEED : Math.max(8, GLIDE_ASCEND_SPEED * 0.6);
    const maxStep = rate * input.worldDt;
    const nextPosY = Math.abs(diff) <= maxStep ? targetY : input.posY + Math.sign(diff) * maxStep;
    const nextVelY = input.worldDt > 0 ? (nextPosY - input.posY) / input.worldDt : 0;
    return {
      posY: nextPosY,
      velY: nextVelY,
      hoverPhase: nextHoverPhase,
      landed: false,
      isHoverCruise: nextPosY >= baseHoverY - 0.25,
    };
  }

  if (input.glideActive && !input.glideHovering) {
    if (input.posY <= groundY && input.velY <= 0) {
      return {
        posY: groundY,
        velY: 0,
        hoverPhase: input.hoverPhase,
        landed: false,
        isHoverCruise: false,
      };
    }
    const nextVelY = Math.min(input.velY + GRAVITY * input.worldDt, -GLIDE_DESCEND_SPEED);
    const nextPosY = input.posY + nextVelY * input.worldDt;
    if (nextPosY <= groundY) {
      return {
        posY: groundY,
        velY: 0,
        hoverPhase: input.hoverPhase,
        landed: true,
        isHoverCruise: false,
      };
    }
    return {
      posY: nextPosY,
      velY: nextVelY,
      hoverPhase: input.hoverPhase,
      landed: false,
      isHoverCruise: false,
    };
  }

  const nextVelY = input.velY + GRAVITY * input.worldDt;
  const nextPosY = input.posY + nextVelY * input.worldDt;
  if (nextPosY <= groundY && nextVelY <= 0) {
    return { posY: groundY, velY: 0, hoverPhase: 0, landed: true, isHoverCruise: false };
  }
  return { posY: nextPosY, velY: nextVelY, hoverPhase: 0, landed: false, isHoverCruise: false };
}

/**
 * Resolves the active floor support height (0 or elevated Sky Bridge topY).
 * Normal ground jump apex (~2.852m) stays below topY - 0.05 (2.95m) so jumping
 * underneath a bridge never clips through the deck, while a slow Chill trampoline
 * launch arriving near startS catches cleanly at prevY >= topY - 0.35 (2.65m).
 */
export function resolveSupportGroundY(
  totoroS: number,
  prevY: number,
  platforms: readonly Pick<SkyPlatformInstance, 'startS' | 'endS' | 'topY'>[] | undefined
): number {
  if (!platforms || platforms.length === 0) return 0;
  for (const p of platforms) {
    if (totoroS < p.startS - 0.35 || totoroS > p.endS + 0.35) continue;
    const onOrAboveDeck = prevY >= p.topY - 0.05;
    const catchingFrontEdge = totoroS <= p.startS + 1.2 && prevY >= p.topY - 0.35;
    if (onOrAboveDeck || catchingFrontEdge) {
      return p.topY;
    }
  }
  return 0;
}

/**
 * Resolves the active floor support height from Layer 2 1-lane rooftop platforms
 * (including smooth front ramp slopes 0 -> topY). Uses lateral support half-width
 * 1.08 (LANE_WIDTH * 0.5 + 0.03) so adjacent parallel rooftops transition with zero
 * dip at x = ±1.05 while open adjacent lanes at ±2.1 return 0.
 */
export function resolveLayer2SupportY(
  platforms:
    | readonly Pick<
        LanePlatformInstance,
        'centerX' | 'startS' | 'endS' | 'topY' | 'hasRamp' | 'rampLength'
      >[]
    | undefined,
  s: number,
  laneX: number,
  prevY: number
): number {
  if (!platforms || platforms.length === 0) return 0;
  const supportHalfWidth = LANE_WIDTH * 0.5 + 0.03; // 1.08
  let bestY = 0;

  for (const p of platforms) {
    if (Math.abs(laneX - p.centerX) > supportHalfWidth) continue;

    if (p.hasRamp && p.rampLength > 0) {
      const rampStart = p.startS - p.rampLength;
      if (s >= rampStart - 0.15 && s <= p.startS + 0.15) {
        const rampY = clamp((s - rampStart) / p.rampLength, 0, 1) * p.topY;
        if (prevY >= rampY - 0.85 && rampY > bestY) {
          bestY = rampY;
        }
      }
    }

    if (s >= p.startS - 0.25 && s <= p.endS + 0.25 && prevY >= p.topY - LAYER2_LANDING_TOLERANCE) {
      if (p.topY > bestY) {
        bestY = p.topY;
      }
    }
  }

  return bestY;
}

export type Layer2HitResult<
  TPlat extends Pick<
    LanePlatformInstance,
    'lane' | 'centerX' | 'halfWidth' | 'startS' | 'endS' | 'topY' | 'hasRamp' | 'rampLength'
  >,
> =
  | { kind: 'none' }
  | { kind: 'side_graze' | 'front_slam'; platform: TPlat; pushDir: -1 | 1 };

/**
 * Classifies swept collision against solid Layer 2 rooftop platforms into:
 * - 'none' (safe roof/ramp traversal or clear lane)
 * - 'side_graze' (forgiving side-swipe stumble + push back to previous/open lane)
 * - 'front_slam' (dead-center slam into non-ramp front wall below roof height -> hard crash)
 */
export function resolveLayer2SideOrFrontHit<
  TPlat extends Pick<
    LanePlatformInstance,
    'lane' | 'centerX' | 'halfWidth' | 'startS' | 'endS' | 'topY' | 'hasRamp' | 'rampLength'
  >,
>(
  platforms: readonly TPlat[] | undefined,
  prevS: number,
  currS: number,
  laneX: number,
  targetLaneX: number,
  posY: number,
  prevLaneX?: number
): Layer2HitResult<TPlat> {
  if (!platforms || platforms.length === 0) return { kind: 'none' };

  for (const p of platforms) {
    // Safe roof traversal
    if (posY >= p.topY - LAYER2_LANDING_TOLERANCE) continue;

    // Safe front ramp climb
    if (p.hasRamp && p.rampLength > 0) {
      const rampStart = p.startS - p.rampLength;
      if (currS >= rampStart - 0.2 && currS <= p.startS + 0.5) {
        const rampY = clamp((currS - rampStart) / p.rampLength, 0, 1) * p.topY;
        if (
          prevS <= p.startS + 0.25 &&
          Math.abs(laneX - p.centerX) <= p.halfWidth + 0.22 &&
          posY >= rampY - 0.85
        ) {
          continue;
        }
      }
    }

    // Solid body swept overlap check (never triggers in adjacent open lane at ±2.1)
    if (currS < p.startS - 0.35 || prevS > p.endS + 0.15) continue;
    if (Math.abs(laneX - p.centerX) > p.halfWidth + 0.28) continue;

    const refX = prevLaneX ?? laneX;
    let pushDir: -1 | 1 = refX >= p.centerX ? 1 : -1;
    if (Math.abs(refX - p.centerX) < 0.05) {
      if (p.lane === -1) pushDir = 1;
      else if (p.lane === 1) pushDir = -1;
    }

    const wasAlongside = prevS >= p.startS + 0.35;
    const grazedSide =
      currS >= p.startS + 0.9 &&
      (Math.abs(laneX - targetLaneX) > 0.15 || Math.abs(laneX - p.centerX) > p.halfWidth - 0.25);
    const switchingEdge =
      Math.abs(laneX - targetLaneX) > 0.25 && Math.abs(laneX - p.centerX) > p.halfWidth - 0.22;

    if (wasAlongside || grazedSide || switchingEdge) {
      return { kind: 'side_graze', platform: p, pushDir };
    }

    return { kind: 'front_slam', platform: p, pushDir };
  }

  return { kind: 'none' };
}

/**
 * Resolves Layer 3 High Skyway support height (y = 5.6).
 * Strictly unreachable by normal ground jump (~2.85m) and Layer 2 jump (~4.85m);
 * reached only via ACME Super Trampoline (velY = 26.2) or Prestige Glide updraft.
 */
export function resolveLayer3SupportY(
  skyways:
    | readonly Pick<Layer3SkywayInstance, 'startS' | 'endS' | 'topY'>[]
    | readonly (Pick<Layer3SkywayInstance, 'startS' | 'endS' | 'topY'> & {
        isEndChunk?: boolean;
      })[]
    | undefined,
  s: number,
  prevY: number
): number {
  if (!skyways || skyways.length === 0) return 0;
  for (const p of skyways) {
    const isEndChunk = (p as { isEndChunk?: boolean }).isEndChunk;
    const maxS = isEndChunk === false ? p.endS + 3.0 : p.endS + 0.35;
    if (s < p.startS - 1.2 || s > maxS) continue;
    if (prevY >= p.topY - LAYER3_LANDING_TOLERANCE) {
      return p.topY;
    }
  }
  return 0;
}

/**
 * Pure reward calculator for crossing the Layer 3 Golden Finish Arch.
 */
export function computeLayer3FinishJackpot(
  mult: number,
  bankMult: number
): { scoreGain: number; runBones: number; bankBones: number } {
  return {
    scoreGain: LAYER3_FINISH_JACKPOT_SCORE * mult,
    runBones: LAYER3_FINISH_JACKPOT_BONES,
    bankBones: LAYER3_FINISH_JACKPOT_BONES * bankMult,
  };
}

/**
 * Returns target opacity for shared Layer 3 overhead materials:
 * ghosted translucent (~0.12) while Totoro is below so Layer 1/2 play stays
 * 100% readable, and solid opaque (1.0) once Totoro launches or glides up.
 */
export function computeTargetLayer3Opacity(
  posY: number,
  trampolineLaunchActive: boolean,
  glideUpdraftActive: boolean
): number {
  if (posY >= LAYER3_SKYWAY_Y - 1.4 || trampolineLaunchActive || glideUpdraftActive) {
    return 1.0;
  }
  return LAYER3_GHOST_OPACITY;
}

/**
 * Computes Floppy-Ear Glide hover target altitude, catching an updraft right
 * above Layer 3 (y = 6.25) whenever hovering beneath or within 18m ahead of
 * an active Layer 3 Skyway (on active or next straight segment).
 */
export function computeGlideHoverTargetY(
  activeSkyways: readonly Pick<Layer3SkywayInstance, 'startS' | 'endS'>[] | undefined,
  nextStraightSkyways: readonly Pick<Layer3SkywayInstance, 'startS' | 'endS'>[] | undefined,
  totoroS: number,
  segLength: number,
  glideActive: boolean,
  glideHovering: boolean
): { targetY: number; updraftActive: boolean } {
  if (!glideActive || !glideHovering) {
    return { targetY: GLIDE_HOVER_Y, updraftActive: false };
  }

  if (activeSkyways) {
    for (const p of activeSkyways) {
      if (totoroS >= p.startS - 18 && totoroS <= p.endS + 2) {
        return { targetY: LAYER3_GLIDE_UPDRAFT_Y, updraftActive: true };
      }
    }
  }
  if (nextStraightSkyways) {
    for (const p of nextStraightSkyways) {
      const distToStart = segLength + p.startS - totoroS;
      if (distToStart <= 18 && distToStart >= -2) {
        return { targetY: LAYER3_GLIDE_UPDRAFT_Y, updraftActive: true };
      }
    }
  }

  return { targetY: GLIDE_HOVER_Y, updraftActive: false };
}

/**
 * Enforces vertical floor separation between ground treats (y ~ 0.55),
 * Layer 2 rooftop ribbons (y = 2.85), legacy Sky Bridge ribbons (y >= 3.0),
 * and Layer 3 High Skyway ribbons (y = 6.45).
 */
export function isCollectibleVerticallyReachable(
  totoroY: number,
  colY: number,
  colBaseY: number,
  forMagnetPull: boolean,
  surfaceY = 0
): boolean {
  const localColBaseY = colBaseY - surfaceY;
  const localTotoroY = totoroY - surfaceY;
  if (localColBaseY >= LAYER3_SKYWAY_Y) {
    return localTotoroY >= LAYER3_SKYWAY_Y - 0.5;
  }
  if (localColBaseY >= SKY_PLATFORM_Y) {
    return localTotoroY >= SKY_PLATFORM_Y - 0.1;
  }
  return Math.abs(totoroY + 0.55 - colY) < (forMagnetPull ? 2.4 : 1.25);
}

export function shouldAwardGlideSkyHop(input: {
  glideActive: boolean;
  obsKind: ObstacleKind;
  obsCleared: boolean;
  obsHit: boolean;
  prevTotoroS: number;
  currTotoroS: number;
  prevObsS: number;
  currObsS: number;
  latAtHit: number;
  obsCenterX: number;
  obsHalfWidth: number;
  yAtHit: number;
  currPosY: number;
  obsMaxY: number;
  obsSprinklerState?: 'idle' | 'warning' | 'spraying';
  obsActivated?: boolean;
}): boolean {
  if (!input.glideActive || input.obsCleared || input.obsHit) return false;
  if (
    input.obsKind === 'rccar' ||
    input.obsKind === 'trashcan' ||
    input.obsKind === 'penguin'
  ) {
    return false;
  }
  if (
    (input.obsKind === 'sprinkler' || input.obsKind === 'steamvent') &&
    input.obsSprinklerState === 'spraying'
  ) {
    return false;
  }
  if (isSkyDropObstacleKind(input.obsKind) && (!input.obsActivated || input.obsMaxY > 2.2)) return false;

  const d0 = input.prevTotoroS - input.prevObsS;
  const d1 = input.currTotoroS - input.currObsS;
  if (d1 < -0.35 || d0 > 1.6) return false;
  if (Math.abs(input.latAtHit - input.obsCenterX) > input.obsHalfWidth + 0.65) return false;
  return Math.max(input.yAtHit, input.currPosY) >= input.obsMaxY;
}

export function shouldAwardBurrowTunnelBonus(input: {
  burrowActive: boolean;
  obsCleared: boolean;
  obsHit: boolean;
  overlapsS: boolean;
  latAtHit: number;
  obsCenterX: number;
  obsHalfWidth: number;
}): boolean {
  if (!input.burrowActive || input.obsCleared || input.obsHit) return false;
  if (!input.overlapsS) return false;
  return Math.abs(input.latAtHit - input.obsCenterX) <= input.obsHalfWidth + 0.55;
}

export interface BubbleHitResolution {
  absorbed: boolean;
  ignoredByIFrames: boolean;
  nextHitsLeft: number;
  nextTimer: number;
  nextIFrames: number;
  scoreGain: number;
  popped: boolean;
}

export function resolveBubbleGuardHit(
  hitsLeft: number,
  bubbleTimer: number,
  iFrames: number,
  scoreMultiplier: number
): BubbleHitResolution {
  if (iFrames > 0) {
    return {
      absorbed: true,
      ignoredByIFrames: true,
      nextHitsLeft: hitsLeft,
      nextTimer: bubbleTimer,
      nextIFrames: iFrames,
      scoreGain: 0,
      popped: false,
    };
  }

  if (hitsLeft > 0 && bubbleTimer > 0) {
    const nextHitsLeft = hitsLeft - 1;
    const popped = nextHitsLeft <= 0;
    return {
      absorbed: true,
      ignoredByIFrames: false,
      nextHitsLeft,
      nextTimer: popped ? 0 : bubbleTimer,
      nextIFrames: BUBBLE_HIT_IFRAMES,
      scoreGain: BUBBLE_BOUNCE_SCORE_BONUS * scoreMultiplier,
      popped,
    };
  }

  return {
    absorbed: false,
    ignoredByIFrames: false,
    nextHitsLeft: 0,
    nextTimer: 0,
    nextIFrames: 0,
    scoreGain: 0,
    popped: false,
  };
}

export const MOBILE_MAX_PIXEL_RATIO = 1.75;
export const DESKTOP_MAX_PIXEL_RATIO = 2.0;
export const MOBILE_SHADOW_MAP_SIZE = 1024;
export const DESKTOP_SHADOW_MAP_SIZE = 2048;
export const MOBILE_MAX_ANISOTROPY = 4;
export const DESKTOP_MAX_ANISOTROPY = 8;

export interface WebGLQualityBudget {
  isMobile: boolean;
  maxPixelRatio: number;
  pixelRatio: number;
  shadowMapSize: number;
  maxAnisotropy: number;
}

export function resolveWebGLQualityBudget(input: {
  isCoarsePointer: boolean;
  maxTouchPoints: number;
  viewportWidth: number;
  devicePixelRatio: number;
}): WebGLQualityBudget {
  const isMobile =
    input.isCoarsePointer || (input.maxTouchPoints > 0 && input.viewportWidth <= 900);
  const maxPixelRatio = isMobile ? MOBILE_MAX_PIXEL_RATIO : DESKTOP_MAX_PIXEL_RATIO;
  const rawDpr =
    Number.isFinite(input.devicePixelRatio) && input.devicePixelRatio > 0
      ? input.devicePixelRatio
      : 1;
  return {
    isMobile,
    maxPixelRatio,
    pixelRatio: Math.min(rawDpr, maxPixelRatio),
    shadowMapSize: isMobile ? MOBILE_SHADOW_MAP_SIZE : DESKTOP_SHADOW_MAP_SIZE,
    maxAnisotropy: isMobile ? MOBILE_MAX_ANISOTROPY : DESKTOP_MAX_ANISOTROPY,
  };
}

export interface WebGLLifecycleEvent {
  preventDefault?: () => void;
}

export interface WebGLLifecycleTarget {
  addEventListener: (
    type: string,
    listener: (event: WebGLLifecycleEvent) => void,
    options?: boolean
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: WebGLLifecycleEvent) => void,
    options?: boolean
  ) => void;
}

export interface WebGLLifecycleDoc {
  hidden?: boolean;
  visibilityState?: string;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

export function bindWebGLLifecycle(
  canvas: WebGLLifecycleTarget,
  doc: WebGLLifecycleDoc,
  handlers: {
    onContextLost: () => void;
    onContextRestored: () => void;
    onHidden: () => void;
  }
): () => void {
  const handleLost = (event: WebGLLifecycleEvent): void => {
    event.preventDefault?.();
    handlers.onContextLost();
  };
  const handleRestored = (): void => {
    handlers.onContextRestored();
  };
  const handleVisibilityChange = (): void => {
    if (doc.hidden || doc.visibilityState === 'hidden') {
      handlers.onHidden();
    }
  };

  canvas.addEventListener('webglcontextlost', handleLost, false);
  canvas.addEventListener('webglcontextrestored', handleRestored, false);
  doc.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost, false);
    canvas.removeEventListener('webglcontextrestored', handleRestored, false);
    doc.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}

// Secret Detour (off-road S-curving sunken trails & deliberate outward-swipe entry)
export const DETOUR_FIRST_MIN_M = 450;
export const DETOUR_FIRST_MAX_M = 650;
export const DETOUR_SKIP_RETRY_MIN_M = 450;
export const DETOUR_SKIP_RETRY_MAX_M = 600;
export const DETOUR_PLAYED_COOLDOWN_MIN_M = 850;
export const DETOUR_PLAYED_COOLDOWN_MAX_M = 1050;
export const DETOUR_MIN_SEG_LEN = 64;
export const DETOUR_TURN_END_CLEARANCE = 22;
export const DETOUR_ENTRY_MAX_Y = 2.2;
export const DETOUR_FORK_ENTRY_BEFORE = 8;
export const DETOUR_FORK_ENTRY_AFTER = 10;
export const DETOUR_EARLY_SWIPE_BUFFER_SEC = 0.55;
export const DETOUR_TRAIL_LENGTH = 52;
export const DETOUR_DIP_DEPTH = -2.2;
export const DETOUR_VEER_DURATION_SEC = 3.8;
export const DETOUR_GULLY_START_PAD = 3.6;
export const DETOUR_GULLY_END_PAD = 4.5;
export const DETOUR_GULLY_OUTER_X = 25.0;
export const DETOUR_FADE_SEC = 0.30;
export const DETOUR_EXIT_SAFE_RUNWAY_M = 48;
export const DETOUR_EXIT_GRACE_SEC = 2.2;
export const DETOUR_EXIT_RAMP_SEC = 1.6;
export const DETOUR_EXIT_RAMP_START_SCALE = 0.65;

export interface DetourSplineSample {
  x: number;
  y: number;
  z: number;
  s: number;
  dx: number;
  dy: number;
  dz: number;
  yaw: number;
  pitch: number;
}

/**
 * Evaluates the extended, windier off-road S-curving, steeper-dip (-2.2m) Secret Detour spline.
 * Exits the open road curb at x = side * 3.6, sweeps outward to |x| ~= 19.98, weaves back inward,
 * and enters the sunken tunnel mouth at |x| = 12.2 (~60.6u 3D arc length over trailLength = 52m).
 */
export function evaluateDetourSpline(
  side: -1 | 1,
  forkS: number,
  t: number,
  trailLength = DETOUR_TRAIL_LENGTH,
  dipDepth = DETOUR_DIP_DEPTH
): DetourSplineSample {
  const u = clamp(t, 0, 1);
  const sScale = trailLength / 52;
  const p0x = 3.6;
  const p1x = 26.0;
  const p2x = 18.0;
  const p3x = 12.2;
  const p0s = 0;
  const p1s = 12 * sScale;
  const p2s = 38 * sScale;
  const p3s = trailLength;

  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;

  const xBase = inv3 * p0x + 3 * inv2 * u * p1x + 3 * inv * u2 * p2x + u3 * p3x;
  const ds = inv3 * p0s + 3 * inv2 * u * p1s + 3 * inv * u2 * p2s + u3 * p3s;

  const dxBase =
    3 * inv2 * (p1x - p0x) + 6 * inv * u * (p2x - p1x) + 3 * u2 * (p3x - p2x);
  const dds =
    3 * inv2 * (p1s - p0s) + 6 * inv * u * (p2s - p1s) + 3 * u2 * (p3s - p2s);

  // Smooth vanishing S-sway for an extra winding adventure bend while keeping u=0 and u=1 anchored
  const swayAmp = 3.5;
  const sinPi = Math.sin(Math.PI * u);
  const cosPi = Math.cos(Math.PI * u);
  const sin2Pi = Math.sin(2 * Math.PI * u);
  const cos2Pi = Math.cos(2 * Math.PI * u);
  const sway = swayAmp * sin2Pi * sinPi;
  const dSway =
    swayAmp * (2 * Math.PI * cos2Pi * sinPi + Math.PI * sin2Pi * cosPi);

  const xAbs = xBase + sway;
  const dxAbs = dxBase + dSway;

  // Smooth steeper roller-coaster dip descending to dipDepth (-2.2m) and leveling at mouth
  const dipStart = 0.05;
  const dipSpan = 0.80;
  const dipU = clamp((u - dipStart) / dipSpan, 0, 1);
  const smoothDip = dipU * dipU * (3 - 2 * dipU);
  const y = dipDepth * smoothDip;
  const dy =
    u > dipStart && u < dipStart + dipSpan
      ? dipDepth * (6 * dipU * (1 - dipU)) / dipSpan
      : 0;

  const x = side * xAbs;
  const dx = side * dxAbs;
  const s = forkS + ds;
  const z = -s;
  const dz = -dds;
  const horiz = Math.max(0.001, Math.hypot(dx, dz));

  return {
    x,
    y,
    z,
    s,
    dx,
    dy,
    dz,
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, horiz),
  };
}

export interface DetourOutwardSwipeInput {
  totoroS: number;
  targetLane: number;
  posY: number;
  outwardSwipeDir: -1 | 0 | 1;
  detour: {
    side: -1 | 1;
    forkS: number;
    entered: boolean;
  };
}

export function shouldTriggerDetourOutwardSwipe(input: DetourOutwardSwipeInput): boolean {
  if (input.detour.entered) return false;
  if (input.outwardSwipeDir !== input.detour.side) return false;
  if (input.targetLane !== input.detour.side) return false;
  if (input.posY >= DETOUR_ENTRY_MAX_Y) return false;
  return (
    input.totoroS >= input.detour.forkS - DETOUR_FORK_ENTRY_BEFORE &&
    input.totoroS <= input.detour.forkS + DETOUR_FORK_ENTRY_AFTER
  );
}

export function computeDetourExitSpeedScale(rampRemainingSec: number): number {
  if (rampRemainingSec <= 0 || DETOUR_EXIT_RAMP_SEC <= 0) return 1.0;
  const progress = clamp(1 - rampRemainingSec / DETOUR_EXIT_RAMP_SEC, 0, 1);
  // Smooth ease-out curve from DETOUR_EXIT_RAMP_START_SCALE (0.65) -> 1.0
  const eased = 1 - Math.pow(1 - progress, 2);
  return DETOUR_EXIT_RAMP_START_SCALE + (1 - DETOUR_EXIT_RAMP_START_SCALE) * eased;
}

export interface MinigameRewardResult {
  cleared: boolean;
  bonusBones: number;
  bonusScore: number;
  refillPower: boolean;
  headline: string;
}

export function applyMinigameRewards(input: {
  score: number;
  bestScore: number;
  bones: number;
  bankBones: number;
  bankMult: number;
  powerCharge: number;
  selectedPowerChargeMax: number;
  result: MinigameRewardResult;
}): {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  bones: number;
  bankBones: number;
  addedRunBones: number;
  addedBankBones: number;
  powerCharge: number;
} {
  const addedRunBones = Math.max(0, Math.floor(input.result.bonusBones));
  const addedBankBones = addedRunBones * Math.max(1, input.bankMult);
  const addedScore = Math.max(0, Math.floor(input.result.bonusScore));
  const score = input.score + addedScore;
  const isNewBest = score > input.bestScore;
  const bestScore = isNewBest ? Math.floor(score) : input.bestScore;
  const powerCharge = input.result.refillPower
    ? Math.max(input.powerCharge, input.selectedPowerChargeMax)
    : input.powerCharge;
  return {
    score,
    bestScore,
    isNewBest,
    bones: input.bones + addedRunBones,
    bankBones: input.bankBones + addedBankBones,
    addedRunBones,
    addedBankBones,
    powerCharge,
  };
}

// Minigame #1: Long-Dog Snake
export const SNAKE_DURATION_SEC = 30.0;
export const SNAKE_GRID_SIZE = 11;
export const SNAKE_TARGET_BONES = 12;
export const SNAKE_STEP_INTERVAL_START = 0.245;
export const SNAKE_STEP_INTERVAL_MIN = 0.175;
export const SNAKE_LEAD_IN_SEC = 0.5;
export const SNAKE_RESULT_BANNER_SEC = 1.25;
export const SNAKE_SWIPE_THRESHOLD_PX = 20;
export const SNAKE_PER_BONE_BONUS = 2;
export const SNAKE_PER_BONE_SCORE = 50;
export const SNAKE_JACKPOT_BONUS_BONES = 25;
export const SNAKE_JACKPOT_BONUS_SCORE = 500;

// Minigame #2: Bone Bazooka Blast
export const BAZOOKA_DURATION_SEC = 50.0;
export const BAZOOKA_TARGET_SCORE = 4500;
export const BAZOOKA_FIRE_COOLDOWN_SEC = 0.14;
export const BAZOOKA_PROJECTILE_FLIGHT_SEC = 0.14;
export const BAZOOKA_CATCHER_POINTS = 100;
export const BAZOOKA_CATCHER_BONES = 2;
export const BAZOOKA_GOLDEN_POINTS = 250;
export const BAZOOKA_GOLDEN_BONES = 4;
export const BAZOOKA_BOMB_PENALTY_POINTS = 100;
export const BAZOOKA_BOMB_TIME_PENALTY_SEC = 4.0;
export const BAZOOKA_STREAK_MIN = 3;
export const BAZOOKA_STREAK_BONUS = 50;
export const BAZOOKA_JACKPOT_BONUS_BONES = 25;
export const BAZOOKA_JACKPOT_BONUS_SCORE = 500;
export const BAZOOKA_LEAD_IN_SEC = 0.5;
export const BAZOOKA_RESULT_BANNER_SEC = 1.25;

// Post-Capture Looney Tunes Continue & ACME Mock Commercial
export const CONTINUE_COUNTDOWN_SEC = 5.0;
export const CONTINUE_BONE_COSTS = [25, 50, 100, 200] as const;
export const CONTINUE_MAX_AD_PER_RUN = 1;
export const CONTINUE_AD_MOCK_SEC = 2.5;
export const CONTINUE_SAFE_RUNWAY_M = 45;
export const CONTINUE_GRACE_SEC = 2.2;
export const CONTINUE_RAMP_SEC = 1.5;
export const CONTINUE_RAMP_START_SCALE = 0.65;

export const ACME_MOCK_AD_TAGLINES = [
  'ACME RUBBER BONES — 99% SQUEAK!',
  'ACME ROCKET ROLLERSKATES — NOW WITH BRAKES!',
  'ACME PORTABLE HOLES — JUST ADD WALL!',
  'ACME INSTANT TUNNEL PAINT — FOOLS EVERY DOGCATCHER!',
  'ACME GIANT RUBBER BANDS — GUARANTEED BOING!',
] as const;

export function getContinueBoneCost(continuesUsed: number): number {
  const idx = clamp(Math.floor(continuesUsed), 0, CONTINUE_BONE_COSTS.length - 1);
  return CONTINUE_BONE_COSTS[idx];
}

export function canUseAdContinue(adContinuesUsed: number): boolean {
  return adContinuesUsed < CONTINUE_MAX_AD_PER_RUN;
}

export function pickAcmeMockAdTagline(index: number): string {
  const len = ACME_MOCK_AD_TAGLINES.length;
  const wrapped = ((Math.floor(index) % len) + len) % len;
  return ACME_MOCK_AD_TAGLINES[wrapped];
}

export function computeContinueSpeedScale(rampRemainingSec: number): number {
  if (rampRemainingSec <= 0 || CONTINUE_RAMP_SEC <= 0) return 1.0;
  const progress = clamp(1 - rampRemainingSec / CONTINUE_RAMP_SEC, 0, 1);
  const eased = 1 - Math.pow(1 - progress, 2);
  return CONTINUE_RAMP_START_SCALE + (1 - CONTINUE_RAMP_START_SCALE) * eased;
}

export function applyBoneContinueCost(
  bankBones: number,
  boneContinuesUsed: number
): {
  success: boolean;
  cost: number;
  nextBankBones: number;
  nextBoneContinuesUsed: number;
} {
  const cost = getContinueBoneCost(boneContinuesUsed);
  if (bankBones < cost) {
    return {
      success: false,
      cost,
      nextBankBones: bankBones,
      nextBoneContinuesUsed: boneContinuesUsed,
    };
  }
  return {
    success: true,
    cost,
    nextBankBones: bankBones - cost,
    nextBoneContinuesUsed: boneContinuesUsed + 1,
  };
}

export function resolveContinueReviveBranch(input: {
  totoroS: number;
  segmentLength: number;
  junctionKind: JunctionKind;
  hasLeftBranch: boolean;
  hasRightBranch: boolean;
  segmentId: number;
  targetLane: number;
  captureReason: CaptureReason;
}): {
  needsBranchAdvance: boolean;
  turnDir: -1 | 0 | 1;
  reviveS: number;
} {
  const nearOrPastJunction =
    input.junctionKind !== 'straight' &&
    (input.captureReason === 'missed-turn' || input.totoroS >= input.segmentLength - 1.0);

  if (nearOrPastJunction && (input.hasLeftBranch || input.hasRightBranch)) {
    let picked: -1 | 1;
    if (input.junctionKind === 'left' && input.hasLeftBranch) {
      picked = -1;
    } else if (input.junctionKind === 'right' && input.hasRightBranch) {
      picked = 1;
    } else if (input.hasLeftBranch && !input.hasRightBranch) {
      picked = -1;
    } else if (input.hasRightBranch && !input.hasLeftBranch) {
      picked = 1;
    } else if (input.targetLane < 0) {
      picked = -1;
    } else if (input.targetLane > 0) {
      picked = 1;
    } else {
      picked = input.segmentId % 2 === 0 ? -1 : 1;
    }
    return {
      needsBranchAdvance: true,
      turnDir: picked,
      reviveS: 4.0,
    };
  }

  return {
    needsBranchAdvance: false,
    turnDir: 0,
    reviveS: clamp(input.totoroS, 2.0, Math.max(2.0, input.segmentLength - 4.0)),
  };
}

export function pickSafeReviveLane(
  platforms: readonly {
    lane: -1 | 0 | 1;
    startS: number;
    endS: number;
    hasRamp?: boolean;
    rampLength?: number;
  }[],
  reviveS: number
): -1 | 0 | 1 {
  const priority: readonly (-1 | 0 | 1)[] = [0, -1, 1];
  for (const lane of priority) {
    const blocked = platforms.some((p) => {
      if (p.lane !== lane) return false;
      const platStart = p.startS - (p.hasRamp ? (p.rampLength ?? 0) : 0);
      return reviveS >= platStart - 1.5 && reviveS <= p.endS + 1.5;
    });
    if (!blocked) return lane;
  }
  for (const lane of priority) {
    const blockedSolid = platforms.some(
      (p) => p.lane === lane && reviveS >= p.startS - 1.0 && reviveS <= p.endS + 1.0
    );
    if (!blockedSolid) return lane;
  }
  return 0;
}

export function stepContinueCountdown(
  remainingSec: number,
  dt: number,
  paused: boolean
): { remainingSec: number; expired: boolean } {
  if (paused) {
    const safe = Math.max(0, remainingSec);
    return { remainingSec: safe, expired: safe <= 0 };
  }
  const next = Math.max(0, remainingSec - Math.max(0, dt));
  return { remainingSec: next, expired: next <= 0 };
}

// Unified 3-2-1 GO! Resume Countdown & Minigame Fade-From-Black
export const RESUME_COUNTDOWN_BEAT_SEC = 0.65;
export const RESUME_COUNTDOWN_TOTAL_SEC = RESUME_COUNTDOWN_BEAT_SEC * 3;
export const RESUME_COUNTDOWN_GO_FLASH_SEC = 0.45;
export const MINIGAME_FADE_FROM_BLACK_SEC = 0.45;

export function getResumeCountdownBeat(elapsedSec: number): {
  num: 3 | 2 | 1;
  beatProgress: number;
  progress01: number;
  done: boolean;
} {
  const safeElapsed = Math.max(0, elapsedSec);
  const done = safeElapsed >= RESUME_COUNTDOWN_TOTAL_SEC;
  const progress01 = clamp(safeElapsed / Math.max(0.001, RESUME_COUNTDOWN_TOTAL_SEC), 0, 1);
  if (done) {
    return { num: 1, beatProgress: 1, progress01: 1, done: true };
  }
  const beatIndex = Math.min(2, Math.floor(safeElapsed / RESUME_COUNTDOWN_BEAT_SEC));
  const num = (3 - beatIndex) as 3 | 2 | 1;
  const beatProgress = clamp(
    (safeElapsed - beatIndex * RESUME_COUNTDOWN_BEAT_SEC) / RESUME_COUNTDOWN_BEAT_SEC,
    0,
    1
  );
  return { num, beatProgress, progress01, done: false };
}

export function computeMinigameFadeFromBlackAlpha(elapsedSec: number): number {
  if (MINIGAME_FADE_FROM_BLACK_SEC <= 0) return 0;
  return clamp(1 - Math.max(0, elapsedSec) / MINIGAME_FADE_FROM_BLACK_SEC, 0, 1);
}

// Polish Pillar 3: Cohesive UI Motion, Rolling Counters & Popup Viewport Clamping
export const POPUP_TOP_SAFE_OFFSET_PX = 34;
export const GAMEOVER_SCORE_ROLL_SEC = 0.6;

export function clampPopupTopY(rawY: number, safeTopPx = 0): number {
  const safeTop = Number.isFinite(safeTopPx) ? Math.max(0, safeTopPx) : 0;
  const minY = safeTop + POPUP_TOP_SAFE_OFFSET_PX;
  if (!Number.isFinite(rawY)) return minY;
  return Math.max(minY, rawY);
}

export function stepRollingScore(displayScore: number, targetScore: number, dt: number): number {
  const safeTarget = Math.max(0, Number.isFinite(targetScore) ? targetScore : 0);
  const safeDisplay = Number.isFinite(displayScore) ? displayScore : safeTarget;
  if (safeTarget <= safeDisplay || dt <= 0) {
    return safeTarget;
  }
  const diff = safeTarget - safeDisplay;
  if (diff < 0.75) {
    return safeTarget;
  }
  const catchup = 1 - Math.exp(-16 * dt);
  const next = safeDisplay + Math.max(diff * catchup, Math.min(diff, 45 * dt));
  return Math.min(safeTarget, next);
}

export function computeGameOverRollScore(
  finalScore: number,
  elapsedSec: number,
  durationSec = GAMEOVER_SCORE_ROLL_SEC
): number {
  const safeFinal = Math.max(0, Math.floor(Number.isFinite(finalScore) ? finalScore : 0));
  if (safeFinal === 0 || durationSec <= 0) return safeFinal;
  const p = clamp(Math.max(0, elapsedSec) / durationSec, 0, 1);
  const eased = 1 - Math.pow(1 - p, 3);
  return Math.floor(safeFinal * eased);
}

// =============================================================================
// Data-Driven Seasonal-Ready Store Catalog & 50% Duplicate Bonus Bones Helpers
// =============================================================================

export const STORE_DUPLICATE_REFUND_RATE = 0.5;

export const STORE_BONE_PACKS: readonly StoreBonePackDef[] = [
  {
    kind: 'bone_pack',
    sku: 'bones_2500',
    id: 'bones_2500',
    name: 'Handful of Bones',
    bones: 2500,
    priceUsd: 0.99,
    priceLabel: '$0.99',
  },
  {
    kind: 'bone_pack',
    sku: 'bones_8000',
    id: 'bones_8000',
    name: 'Bag of Bones',
    bones: 8000,
    priceUsd: 2.99,
    priceLabel: '$2.99',
  },
  {
    kind: 'bone_pack',
    sku: 'bones_18000',
    id: 'bones_18000',
    name: 'Bucket of Bones',
    bones: 18000,
    priceUsd: 4.99,
    priceLabel: '$4.99',
  },
  {
    kind: 'bone_pack',
    sku: 'bones_45000',
    id: 'bones_45000',
    name: 'Crate of Bones',
    bones: 45000,
    priceUsd: 9.99,
    priceLabel: '$9.99',
    badge: 'POPULAR',
  },
  {
    kind: 'bone_pack',
    sku: 'bones_100000',
    id: 'bones_100000',
    name: 'Vault of Bones',
    bones: 100000,
    priceUsd: 19.99,
    priceLabel: '$19.99',
    badge: 'BEST VALUE',
  },
];

export const STORE_BUNDLES: readonly StoreBundleDef[] = [
  {
    kind: 'bundle',
    sku: 'bundle_starter_pup',
    id: 'bundle_starter_pup',
    name: 'Starter Pup Pack',
    subtitle: 'Biscuit the Corgi + 10,000 Bones + 5× each Boost!',
    category: 'starter',
    priceUsd: 3.99,
    priceLabel: '$3.99',
    badge: '3× VALUE · ONE-TIME',
    oneTime: true,
    enabled: true,
    items: {
      dogBreeds: ['corgi'],
      bones: 10000,
      consumables: {
        battery: 5,
        headstart: 5,
        biscuit: 5,
      },
    },
  },
  {
    kind: 'bundle',
    sku: 'bundle_hero_legends',
    id: 'bundle_hero_legends',
    name: 'Hero Legends Pack',
    subtitle: "Night's Watch Cloak + Super-Pup Cape + Golden Crown + 5,000 Bones!",
    category: 'bundle',
    priceUsd: 4.99,
    priceLabel: '$4.99',
    badge: 'FAN FAVORITE',
    oneTime: true,
    enabled: true,
    items: {
      skins: ['nightswatch', 'superhero'],
      accessories: ['crown'],
      bones: 5000,
    },
  },
  {
    kind: 'bundle',
    sku: 'bundle_world_traveler',
    id: 'bundle_world_traveler',
    name: 'World Traveler Wardrobe',
    subtitle: 'Canyon Stetson + Noir Fedora + Alpine Beanie + Sweater + 8,000 Bones!',
    category: 'bundle',
    priceUsd: 4.99,
    priceLabel: '$4.99',
    badge: '4-STAGE SET',
    oneTime: true,
    enabled: true,
    items: {
      accessories: ['cowboy', 'fedora', 'beanie'],
      skins: ['sweater'],
      bones: 8000,
    },
  },
  // Disabled seasonal template — duplicate & set `enabled: true` + `activeWindow` to launch
  // any future holiday or limited-time event bundle with a single config entry!
  {
    kind: 'bundle',
    sku: 'bundle_seasonal_example',
    id: 'bundle_seasonal_example',
    name: 'Spooky Howl Pack',
    subtitle: 'Limited-time seasonal template bundle (disabled by default).',
    category: 'seasonal',
    priceUsd: 3.99,
    priceLabel: '$3.99',
    badge: 'LIMITED TIME',
    oneTime: true,
    enabled: false,
    activeWindow: {
      startIso: '2027-10-15T00:00:00Z',
      endIso: '2027-11-05T23:59:59Z',
    },
    items: {
      bones: 6000,
      consumables: {
        battery: 3,
        headstart: 3,
        biscuit: 3,
      },
    },
  },
];

export const STORE_DOG_UNLOCKS: readonly StoreDogUnlockDef[] = [
  {
    kind: 'dog_unlock',
    sku: 'dog_corgi',
    breedId: 'corgi',
    name: 'Biscuit (Corgi)',
    priceUsd: 2.99,
    priceLabel: '$2.99',
  },
  {
    kind: 'dog_unlock',
    sku: 'dog_shiba',
    breedId: 'shiba',
    name: 'Mochi (Shiba Inu)',
    priceUsd: 3.99,
    priceLabel: '$3.99',
  },
  {
    kind: 'dog_unlock',
    sku: 'dog_frenchie',
    breedId: 'frenchie',
    name: 'Puddles (Frenchie)',
    priceUsd: 4.99,
    priceLabel: '$4.99',
  },
  {
    kind: 'dog_unlock',
    sku: 'dog_husky',
    breedId: 'husky',
    name: 'Luna (Husky)',
    priceUsd: 5.99,
    priceLabel: '$5.99',
  },
];

export const STORE_SKIN_UNLOCKS: readonly StoreSkinUnlockDef[] = [
  {
    kind: 'skin_unlock',
    sku: 'skin_hotdog',
    skinId: 'hotdog',
    name: 'Hot Dog Bun',
    priceUsd: 1.99,
    priceLabel: '$1.99',
  },
  {
    kind: 'skin_unlock',
    sku: 'skin_superhero',
    skinId: 'superhero',
    name: 'Super-Pup Cape',
    priceUsd: 2.49,
    priceLabel: '$2.49',
  },
  {
    kind: 'skin_unlock',
    sku: 'skin_nightswatch',
    skinId: 'nightswatch',
    name: "Night's Watch Cloak",
    priceUsd: 2.99,
    priceLabel: '$2.99',
  },
  {
    kind: 'skin_unlock',
    sku: 'skin_golden',
    skinId: 'golden',
    name: 'Solid Gold Legend',
    priceUsd: 3.99,
    priceLabel: '$3.99',
  },
];

export function getStoreProductBySku(sku: string): StoreProductDef | null {
  return (
    STORE_BONE_PACKS.find((p) => p.sku === sku) ??
    STORE_BUNDLES.find((b) => b.sku === sku) ??
    STORE_DOG_UNLOCKS.find((d) => d.sku === sku) ??
    STORE_SKIN_UNLOCKS.find((s) => s.sku === sku) ??
    null
  );
}

export function getDogStoreProduct(breedId: DogBreedId): StoreDogUnlockDef | null {
  return STORE_DOG_UNLOCKS.find((d) => d.breedId === breedId) ?? null;
}

export function getSkinStoreProduct(skinId: SkinId): StoreSkinUnlockDef | null {
  return STORE_SKIN_UNLOCKS.find((s) => s.skinId === skinId) ?? null;
}

export function isBundleActiveAt(bundle: StoreBundleDef, nowMs: number = Date.now()): boolean {
  if (bundle.enabled === false) return false;
  if (bundle.activeWindow) {
    const startMs = Date.parse(bundle.activeWindow.startIso);
    const endMs = Date.parse(bundle.activeWindow.endIso);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return false;
    if (nowMs < startMs || nowMs > endMs) return false;
  }
  return true;
}

export function getActiveStoreBundles(
  nowMs: number = Date.now(),
  purchasedSkus: readonly string[] = []
): StoreBundleDef[] {
  const purchased = new Set(purchasedSkus);
  return STORE_BUNDLES.filter((bundle) => {
    if (!isBundleActiveAt(bundle, nowMs)) return false;
    if (bundle.oneTime && purchased.has(bundle.sku)) return false;
    return true;
  });
}

export function computeBundlePayout(
  bundle: StoreBundleDef,
  ownedDogs: readonly DogBreedId[],
  ownedSkins: readonly SkinId[],
  ownedAccessories: readonly AccessoryId[]
): BundlePayoutPreview {
  const baseBones = Math.max(0, Math.floor(bundle.items.bones ?? 0));
  const ownedDogSet = new Set<DogBreedId>(ownedDogs);
  const ownedSkinSet = new Set<SkinId>(ownedSkins);
  const ownedAccSet = new Set<AccessoryId>(ownedAccessories);

  const newDogBreeds: DogBreedId[] = [];
  const newSkins: SkinId[] = [];
  const newAccessories: AccessoryId[] = [];
  const duplicateNotes: string[] = [];
  let duplicateBonusBones = 0;

  for (const breedId of bundle.items.dogBreeds ?? []) {
    if (ownedDogSet.has(breedId)) {
      const def = getDogBreedDef(breedId);
      const refund = Math.round(def.costBones * STORE_DUPLICATE_REFUND_RATE);
      duplicateBonusBones += refund;
      duplicateNotes.push(`Already own ${def.name} → +${refund.toLocaleString()} Bonus Bones`);
    } else {
      newDogBreeds.push(breedId);
    }
  }

  for (const skinId of bundle.items.skins ?? []) {
    if (ownedSkinSet.has(skinId)) {
      const def = getDogSkinDef(skinId);
      const refund = Math.round(def.costBones * STORE_DUPLICATE_REFUND_RATE);
      duplicateBonusBones += refund;
      duplicateNotes.push(`Already own ${def.name} → +${refund.toLocaleString()} Bonus Bones`);
    } else {
      newSkins.push(skinId);
    }
  }

  for (const accId of bundle.items.accessories ?? []) {
    if (ownedAccSet.has(accId)) {
      const def = getAccessoryDef(accId);
      const refund = Math.round(def.costBones * STORE_DUPLICATE_REFUND_RATE);
      duplicateBonusBones += refund;
      duplicateNotes.push(`Already own ${def.name} → +${refund.toLocaleString()} Bonus Bones`);
    } else {
      newAccessories.push(accId);
    }
  }

  const consumables: Partial<Record<ConsumableId, number>> = {};
  if (bundle.items.consumables) {
    for (const [key, value] of Object.entries(bundle.items.consumables)) {
      const qty = Math.max(0, Math.floor(value ?? 0));
      if (qty > 0) {
        consumables[key as ConsumableId] = qty;
      }
    }
  }

  return {
    baseBones,
    duplicateBonusBones,
    totalBones: baseBones + duplicateBonusBones,
    newDogBreeds,
    newSkins,
    newAccessories,
    consumables,
    duplicateNotes,
  };
}


