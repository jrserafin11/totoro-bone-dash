import * as THREE from 'three';
import {
  BONE_POP_DURATION_SEC,
  BONE_POP_PEAK_SCALE,
  BONE_POP_RISE_Y,
  claimScheduledSpecialTreat,
  cloneTreatSchedule,
  computeEndgameIntensity,
  computeObstacleRowSpacing,
  computePostTurnSafeRunway,
  computeRowPatternWeights,
  ENDGAME_THREE_LANE_MIN_INTENSITY,
  isObstacleRowSolvable,
  type PrevRowSolvabilityContext,
  type RowLaneSlot,
  createInitialTreatSchedule,
  DETOUR_EXIT_SAFE_RUNWAY_M,
  DETOUR_FIRST_MAX_M,
  DETOUR_FIRST_MIN_M,
  DETOUR_GULLY_END_PAD,
  DETOUR_GULLY_OUTER_X,
  DETOUR_GULLY_START_PAD,
  DETOUR_MIN_SEG_LEN,
  DETOUR_PLAYED_COOLDOWN_MAX_M,
  DETOUR_PLAYED_COOLDOWN_MIN_M,
  DETOUR_SKIP_RETRY_MAX_M,
  DETOUR_SKIP_RETRY_MIN_M,
  DETOUR_TRAIL_LENGTH,
  DETOUR_TURN_END_CLEARANCE,
  dirForward,
  dirRight,
  dirYaw,
  getOncomingHazardSpeed,
  getSegmentSurfacePitch,
  getSegmentSurfaceY,
  INCOMING_HAZARD_MIN_SEG_LEN,
  isOncomingObstacleKind,
  isSkyDropObstacleKind,
  LANE_OFFSETS,
  LANE_WIDTH,
  LAYER2_BONE_OFFSET_Y,
  LAYER2_PLATFORM_Y,
  LAYER2_RAMP_LENGTH,
  LAYER2_TURN_END_CLEARANCE,
  LAYER3_BONE_OFFSET_Y,
  LAYER3_CADENCE_MAX_M,
  LAYER3_CADENCE_MIN_M,
  LAYER3_FIRST_MAX_M,
  LAYER3_FIRST_MIN_M,
  LAYER3_MAX_SPAN_M,
  LAYER3_MIN_SPAN_M,
  LAYER3_SKYWAY_Y,
  LAYER3_TRAMPOLINE_LEAD,
  LAYER3_TRAMPOLINE_SPAWN_CHANCE,
  LAYER3_TURN_END_CLEARANCE,
  ONCOMING_CLEARANCE_PAD,
  ONCOMING_ENGAGE_DIST,
  ONCOMING_LOOKAHEAD_MIN_MEET_S,
  ONCOMING_WARN_DIST,
  OPENING_SAFE_RUNWAY_JITTER_M,
  OPENING_SAFE_RUNWAY_MIN_M,
  OPENING_SAFE_RUNWAY_TURBO_MIN_M,
  PACE_PRESETS,
  PARK_SETPIECE_CHUNK_MAX,
  PARK_SETPIECE_CHUNK_MIN,
  QUICK_TURN_COMBO_PATTERNS,
  QUICK_TURN_COMBO_UNLOCK_DIST_2,
  QUICK_TURN_COMBO_UNLOCK_DIST_3,
  QUICK_TURN_COMBO_UNLOCK_DIST_4,
  QUICK_TURN_MAX_LEN,
  QUICK_TURN_MIN_ALT_LEN,
  QUICK_TURN_MIN_UTURN_LEN,
  QUICK_TURN_REACTION_SEC,
  QUICK_TURN_SINGLE_OBSTACLE_MIN_LEN,
  READY_BONE_S,
  STRAIGHT_CHUNK_MAX,
  STRAIGHT_CHUNK_MIN,
  STRAIGHT_LOOKAHEAD_DEPTH,
  STRAIGHT_SINGLE_MAX,
  STRAIGHT_STRETCH_BANDS,
  TRACK_WIDTH,
  type TreatScheduleState,
  turnLeft,
  turnRight,
} from '../game/config';
import type {
  AnimatedSceneryProp,
  BiomeId,
  CollectibleInstance,
  CollectibleKind,
  DirIndex,
  IceDriftStripInstance,
  JunctionKind,
  LanePlatformInstance,
  Layer2PlatformTheme,
  Layer3SkywayInstance,
  ObstacleInstance,
  OncomingObstacleKind,
  PaceMode,
  ParkZoneId,
  SlopeProfile,
  TrackHazardEvent,
  TrackSegment,
  TumbleweedProp,
} from '../game/types';
import {
  addCartoonOutline,
  createAlleyBrickTexture,
  createAlleyCobbleTexture,
  createAlpsSkiRoadTexture,
  createCrosswalkTexture,
  createDesertRoadTexture,
  createDesertSandTexture,
  createFitnessTrackTexture,
  createGrassLawnDeckTexture,
  createGrassTexture,
  createMesaRockTexture,
  createPaintedTunnelWallTexture,
  createSidewalkTexture,
  createSignArrowTexture,
  disposeObject3DResources,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';
import {
  createBoneMesh,
  createChickenMesh,
  createSalmonMesh,
} from '../entities/Collectibles';
import {
  createAcmeCratesObstacle,
  createAlleyPipeObstacle,
  createCactusObstacle,
  createCanyonBoulderObstacle,
  createCardboardStackObstacle,
  createClotheslineObstacle,
  createCocoaBarrelsObstacle,
  createDesertRockObstacle,
  createDoghouseObstacle,
  createDumpsterObstacle,
  createFallingAnvilObstacle,
  createFallingIcicleObstacle,
  createFallingPianoObstacle,
  createGateObstacle,
  createHurdleObstacle,
  createHydrantObstacle,
  createIceBlockObstacle,
  createIceCreamRushObstacle,
  createIglooObstacle,
  createLogPileObstacle,
  createMilkCratesObstacle,
  createMineBeamObstacle,
  createMineCartObstacle,
  createNewsstandObstacle,
  createParkBenchObstacle,
  createParkBranchObstacle,
  createParkCartObstacle,
  createParkConesObstacle,
  createPenguinObstacle,
  createRanchBarObstacle,
  createRcCarObstacle,
  createRcKidControllerProp,
  createRollingBoulderObstacle,
  createSawhorseObstacle,
  createSkiLiftArchObstacle,
  createSkiRackObstacle,
  createSlalomBannerObstacle,
  createSnowballObstacle,
  createSnowmanObstacle,
  createSprinklerObstacle,
  createStagecoachObstacle,
  createSteamVentObstacle,
  createTennisBallObstacle,
  createTntBarrelsObstacle,
  createTrashbagsObstacle,
  createTrashcanObstacle,
  createWagonWheelObstacle,
} from '../entities/Obstacles';
import {
  createAcmeTrampoline,
  createLanePlatform,
  createLayer3SkywayChunk,
} from './SkyPlatforms';
import { createSecretDetourEntrance } from './SecretDetours';

interface DetourSceneryCutout {
  side: -1 | 1;
  forkS: number;
  gullyStartS: number;
  gullyEndS: number;
}

interface Layer3Carryover {
  nextEligibleDist: number;
  remainingSkywayMeters: number;
  skywayGroupId: number;
  ribbonLane: number;
  ribbonDir: -1 | 1;
  dropOffClearUntilS: number;
  isGlideSecret: boolean;
  placedSpanMeters: number;
  targetSpanMeters: number;
  formationIndex: number;
  skySalmonOffsets: number[];
  skyChickenOffset: number | null;
  skySalmonSpawnedCount: number;
  skyChickenSpawned: boolean;
}

function createInitialLayer3Carryover(rng: () => number = Math.random): Layer3Carryover {
  const firstDist =
    LAYER3_FIRST_MIN_M + Math.floor(rng() * (LAYER3_FIRST_MAX_M - LAYER3_FIRST_MIN_M + 1));
  return {
    nextEligibleDist: firstDist,
    remainingSkywayMeters: 0,
    skywayGroupId: 0,
    ribbonLane: 0,
    ribbonDir: rng() < 0.5 ? -1 : 1,
    dropOffClearUntilS: 0,
    isGlideSecret: false,
    placedSpanMeters: 0,
    targetSpanMeters: 0,
    formationIndex: 0,
    skySalmonOffsets: [],
    skyChickenOffset: null,
    skySalmonSpawnedCount: 0,
    skyChickenSpawned: false,
  };
}

function cloneLayer3Carryover(src: Layer3Carryover): Layer3Carryover {
  return {
    ...src,
    skySalmonOffsets: [...src.skySalmonOffsets],
  };
}

export interface SegmentPlan {
  remainingStraightMeters: number;
  comboQueue: ('left' | 'right')[];
  incomingTurnDir: -1 | 1 | null;
  sectionsCompleted: number;
}

export interface PlannedChildSpec {
  length: number;
  junctionKind: JunctionKind;
  isQuickTurn: boolean;
  nextPlan: SegmentPlan;
}

function rollStraightTargetDist(pathDist: number, rng: () => number): number {
  const eligible = STRAIGHT_STRETCH_BANDS.filter((b) => pathDist >= b.minPathDist);
  const pool = eligible.length > 0 ? eligible : [STRAIGHT_STRETCH_BANDS[0]];
  const totalWeight = pool.reduce((sum, b) => sum + b.weight, 0);
  let roll = rng() * totalWeight;
  let picked = pool[pool.length - 1];
  for (const band of pool) {
    roll -= band.weight;
    if (roll <= 0) {
      picked = band;
      break;
    }
  }
  return picked.minDist + Math.floor(rng() * (picked.maxDist - picked.minDist + 1));
}

function rollStraightEnding(
  endDist: number,
  currentSpeed: number,
  pace: PaceMode,
  rng: () => number
): { junctionKind: 'left' | 'right' | 'tee'; comboQueue: ('left' | 'right')[] } {
  const r = rng();
  let tier: 'single' | 'easy' | 'medium' | 'hard';
  if (endDist < QUICK_TURN_COMBO_UNLOCK_DIST_2) {
    tier = 'single';
  } else if (endDist < QUICK_TURN_COMBO_UNLOCK_DIST_3) {
    const easyChance = currentSpeed >= 24 || pace === 'turbo' ? 0.58 : 0.48;
    tier = r < 1 - easyChance ? 'single' : 'easy';
  } else if (endDist < QUICK_TURN_COMBO_UNLOCK_DIST_4) {
    tier = r < 0.30 ? 'single' : r < 0.65 ? 'easy' : 'medium';
  } else {
    tier = r < 0.22 ? 'single' : r < 0.44 ? 'easy' : r < 0.72 ? 'medium' : 'hard';
  }

  if (tier === 'single') {
    const sRoll = rng();
    const junctionKind: 'left' | 'right' | 'tee' =
      sRoll < 0.36 ? 'left' : sRoll < 0.72 ? 'right' : 'tee';
    return { junctionKind, comboQueue: [] };
  }

  const patterns = QUICK_TURN_COMBO_PATTERNS[tier];
  const pattern = patterns[Math.floor(rng() * patterns.length)];
  return {
    junctionKind: pattern[0],
    comboQueue: pattern.slice(1),
  };
}

function splitStraightChunk(
  targetMeters: number,
  childDist: number,
  currentSpeed: number,
  pace: PaceMode,
  stage: BiomeId,
  sectionsCompleted: number,
  incomingTurnDir: -1 | 1 | null,
  rng: () => number
): PlannedChildSpec {
  if (targetMeters <= STRAIGHT_SINGLE_MAX) {
    const length = Math.max(50, Math.round(targetMeters));
    const ending = rollStraightEnding(childDist + length, currentSpeed, pace, rng);
    return {
      length,
      junctionKind: ending.junctionKind,
      isQuickTurn: false,
      nextPlan: {
        remainingStraightMeters: 0,
        comboQueue: ending.comboQueue,
        incomingTurnDir,
        sectionsCompleted: sectionsCompleted + 1,
      },
    };
  }

  const chunkMin = stage === 'park' && childDist >= 385 ? PARK_SETPIECE_CHUNK_MIN : STRAIGHT_CHUNK_MIN;
  const chunkMax = stage === 'park' && childDist >= 385 ? PARK_SETPIECE_CHUNK_MAX : STRAIGHT_CHUNK_MAX;
  const maxChunk = Math.min(chunkMax, Math.floor(targetMeters - INCOMING_HAZARD_MIN_SEG_LEN));
  const minChunk = Math.min(chunkMin, maxChunk);
  const length = minChunk + Math.floor(rng() * Math.max(1, maxChunk - minChunk + 1));

  return {
    length,
    junctionKind: 'straight',
    isQuickTurn: false,
    nextPlan: {
      remainingStraightMeters: targetMeters - length,
      comboQueue: [],
      incomingTurnDir,
      sectionsCompleted,
    },
  };
}

function computeQuickTurnLength(
  currentSpeed: number,
  pace: PaceMode,
  isUTurn: boolean,
  pathDist: number,
  rng: () => number
): number {
  const minGeom = isUTurn ? QUICK_TURN_MIN_UTURN_LEN : QUICK_TURN_MIN_ALT_LEN;
  const tighten = Math.min(0.14, Math.max(0, (pathDist - 250) / 2500));
  const reactionSec = Math.max(1.20, QUICK_TURN_REACTION_SEC[pace] - tighten);
  const speedLen = Math.round(currentSpeed * reactionSec);
  const baseLen = Math.max(minGeom, Math.min(QUICK_TURN_MAX_LEN - 4, speedLen));
  return Math.min(QUICK_TURN_MAX_LEN, baseLen + Math.floor(rng() * 5));
}

export function planChildSegment(
  parentPlan: SegmentPlan,
  parentJunctionKind: JunctionKind,
  turnDirTaken: -1 | 0 | 1,
  childDist: number,
  currentSpeed: number,
  pace: PaceMode,
  stage: BiomeId,
  rng: () => number = Math.random
): PlannedChildSpec {
  if (parentJunctionKind === 'straight' && parentPlan.remainingStraightMeters > 0) {
    return splitStraightChunk(
      parentPlan.remainingStraightMeters,
      childDist,
      currentSpeed,
      pace,
      stage,
      parentPlan.sectionsCompleted,
      parentPlan.incomingTurnDir,
      rng
    );
  }

  if (parentPlan.comboQueue.length > 0) {
    const nextDir = parentPlan.comboQueue[0];
    const restQueue = parentPlan.comboQueue.slice(1);
    const isUTurn =
      (turnDirTaken === -1 && nextDir === 'left') ||
      (turnDirTaken === 1 && nextDir === 'right');
    const length = computeQuickTurnLength(currentSpeed, pace, isUTurn, childDist, rng);
    return {
      length,
      junctionKind: nextDir,
      isQuickTurn: true,
      nextPlan: {
        remainingStraightMeters: 0,
        comboQueue: restQueue,
        incomingTurnDir: turnDirTaken === 0 ? null : turnDirTaken,
        sectionsCompleted: parentPlan.sectionsCompleted,
      },
    };
  }

  const targetDist = rollStraightTargetDist(childDist, rng);
  return splitStraightChunk(
    targetDist,
    childDist,
    currentSpeed,
    pace,
    stage,
    parentPlan.sectionsCompleted,
    turnDirTaken === 0 ? null : turnDirTaken,
    rng
  );
}

export class TrackManager {
  private readonly scene: THREE.Scene;
  private nextSegmentId = 1;
  private nextCollectibleId = 1;
  private nextLanePlatformId = 1;
  private nextLayer3Id = 1;
  private nextLayer3GroupId = 1;
  private nextDetourId = 1;
  private layer2ConvoyCountThisRun = 0;
  private simTime = 0;
  private segments: TrackSegment[] = [];
  private retiredSegments: TrackSegment[] = [];
  private pace: PaceMode = 'classic';
  private stage: BiomeId = 'park';
  private currentSpeed = 12;
  private stubGroups: THREE.Group[] = [];
  private stubbedSegIds = new Set<number>();
  private segmentPathDist = new Map<number, number>();
  private segmentOrder = new Map<number, number>();
  private segmentPlans = new Map<number, SegmentPlan>();
  private segmentTreatSchedules = new Map<number, TreatScheduleState>();
  private segmentLayer3State = new Map<number, Layer3Carryover>();
  private segmentDetourState = new Map<number, number>();
  private minNextDetourDist = 0;
  private nextMineCartRushDist = 385;
  private nextSteamVentGauntletDist = 385;
  private nextPenguinRushDist = 385;
  private alpsSlopeCountThisRun = 0;

  public static isGrassLawnSegment(segment: TrackSegment): boolean {
    return segment.biome === 'park' && segment.parkZone === 'meadow';
  }

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public getSegmentPathDist(segment: TrackSegment): number {
    return this.segmentPathDist.get(segment.id) ?? 0;
  }

  /**
   * Pushes the next Secret Detour candidate forward by the longer played breather
   * (DETOUR_PLAYED_COOLDOWN_MIN_M..MAX_M) across both future and already pre-created
   * lookahead segments when the player actually enters a detour.
   */
  public notifyDetourEntered(currentAbsDist: number): number {
    const cooldown =
      DETOUR_PLAYED_COOLDOWN_MIN_M +
      Math.floor(Math.random() * (DETOUR_PLAYED_COOLDOWN_MAX_M - DETOUR_PLAYED_COOLDOWN_MIN_M + 1));
    const pushedTarget = currentAbsDist + cooldown;
    this.minNextDetourDist = Math.max(this.minNextDetourDist, pushedTarget);
    for (const [segId, existing] of this.segmentDetourState.entries()) {
      if (existing < this.minNextDetourDist) {
        this.segmentDetourState.set(segId, this.minNextDetourDist);
      }
    }
    return this.minNextDetourDist;
  }

  public getActiveSegmentStats(): {
    activeSegments: number;
    retiredSegments: number;
    stubs: number;
  } {
    return {
      activeSegments: this.segments.length,
      retiredSegments: this.retiredSegments.length,
      stubs: this.stubGroups.length,
    };
  }

  public reset(
    pace: PaceMode,
    stage: BiomeId = 'park',
    devForceDetour?: { side: -1 | 1; forkS: number }
  ): TrackSegment {
    this.clearAll();
    this.simTime = 0;
    this.minNextDetourDist = 0;
    this.nextMineCartRushDist = 385;
    this.nextSteamVentGauntletDist = 385;
    this.nextPenguinRushDist = 385;
    this.alpsSlopeCountThisRun = 0;
    this.layer2ConvoyCountThisRun = 0;
    this.pace = pace;
    this.stage = stage;
    this.currentSpeed = PACE_PRESETS[pace].startSpeed;

    const preset = PACE_PRESETS[pace];
    const firstLength = devForceDetour
      ? Math.max(
          preset.firstTurnDist,
          devForceDetour.forkS + DETOUR_TRAIL_LENGTH + DETOUR_GULLY_END_PAD + 12
        )
      : preset.firstTurnDist;
    const firstJunction: JunctionKind = Math.random() < 0.5 ? 'left' : 'right';
    const initialSchedule = createInitialTreatSchedule();
    const initialLayer3 = createInitialLayer3Carryover();
    const initialDetourDist =
      DETOUR_FIRST_MIN_M +
      Math.floor(Math.random() * (DETOUR_FIRST_MAX_M - DETOUR_FIRST_MIN_M + 1));

    const root = this.createSegment(
      new THREE.Vector3(0, 0, 0),
      0,
      firstLength,
      firstJunction,
      true,
      0,
      0,
      false,
      false,
      initialSchedule,
      0,
      initialLayer3,
      initialDetourDist,
      devForceDetour
    );

    this.segmentPlans.set(root.id, {
      remainingStraightMeters: 0,
      comboQueue: [],
      incomingTurnDir: null,
      sectionsCompleted: 0,
    });

    this.ensureOutgoingBranches(root, STRAIGHT_LOOKAHEAD_DEPTH);
    return root;
  }

  public setPace(pace: PaceMode): void {
    this.pace = pace;
  }

  private retireIncomingHazards(segment: TrackSegment): void {
    for (const obs of segment.obstacles) {
      if (isOncomingObstacleKind(obs.kind)) {
        obs.hit = true;
        obs.activated = false;
        obs.mesh.visible = false;
      }
    }
  }

  private retireBranchChain(branch: TrackSegment, visited = new Set<number>()): void {
    if (visited.has(branch.id)) return;
    visited.add(branch.id);

    this.retireIncomingHazards(branch);
    if (branch.passedAt === undefined) {
      branch.passedAt = this.simTime - 1.2;
    }
    if (!this.retiredSegments.includes(branch)) {
      this.retiredSegments.push(branch);
    }

    const children = [branch.straightBranch, branch.leftBranch, branch.rightBranch];
    branch.straightBranch = null;
    branch.leftBranch = null;
    branch.rightBranch = null;
    for (const child of children) {
      if (child) {
        this.retireBranchChain(child, visited);
      }
    }
  }

  public commitTurn(segment: TrackSegment, turnDir: -1 | 1, currentSpeed?: number): TrackSegment {
    if (currentSpeed !== undefined) {
      this.currentSpeed = currentSpeed;
    }
    const chosen = turnDir === -1 ? segment.leftBranch : segment.rightBranch;
    const unchosen = turnDir === -1 ? segment.rightBranch : segment.leftBranch;

    if (!chosen) {
      throw new Error(`Invalid turn direction ${turnDir} for junction ${segment.junctionKind}`);
    }

    this.retireIncomingHazards(segment);
    if (segment.passedAt === undefined) {
      segment.passedAt = this.simTime;
    }
    if (!this.retiredSegments.includes(segment)) {
      this.retiredSegments.push(segment);
    }

    const straight = segment.straightBranch;
    segment.leftBranch = null;
    segment.rightBranch = null;
    segment.straightBranch = null;

    if (straight) {
      this.retireBranchChain(straight);
    }
    if (unchosen) {
      this.retireBranchChain(unchosen);
    }

    this.ensureOutgoingBranches(chosen, STRAIGHT_LOOKAHEAD_DEPTH);
    this.cleanupStaleStubs(chosen);
    return chosen;
  }

  public commitStraight(segment: TrackSegment, currentSpeed?: number): TrackSegment {
    if (currentSpeed !== undefined) {
      this.currentSpeed = currentSpeed;
    }
    const next = segment.straightBranch;
    if (!next) {
      throw new Error(`Missing straightBranch on segment ${segment.id}`);
    }

    this.retireIncomingHazards(segment);
    if (segment.passedAt === undefined) {
      segment.passedAt = this.simTime;
    }
    if (!this.retiredSegments.includes(segment)) {
      this.retiredSegments.push(segment);
    }

    const left = segment.leftBranch;
    const right = segment.rightBranch;
    segment.straightBranch = null;
    segment.leftBranch = null;
    segment.rightBranch = null;

    if (left) {
      this.retireBranchChain(left);
    }
    if (right) {
      this.retireBranchChain(right);
    }

    this.ensureOutgoingBranches(next, STRAIGHT_LOOKAHEAD_DEPTH);
    this.cleanupStaleStubs(next);
    return next;
  }

  public updateReadyScenery(dt: number, time: number, activeSegment: TrackSegment): void {
    for (const tw of activeSegment.tumbleweeds) {
      const travel = Math.sin(time * tw.speed + tw.phase) * tw.range * tw.dir;
      tw.mesh.position.x = tw.baseX + travel;
      tw.mesh.position.y = 0.54 + Math.abs(Math.sin(time * 4.4 + tw.phase)) * 0.24;
      tw.mesh.rotation.z -= dt * tw.speed * tw.dir * 5.2;
      tw.mesh.rotation.x += dt * 1.4;
    }
    for (const prop of activeSegment.animatedProps) {
      prop.update(time, dt);
    }
  }

  public update(
    dt: number,
    time: number,
    activeSegment: TrackSegment,
    totoroS: number,
    currentSpeed = 14,
    baseRunnerSpeed = currentSpeed,
    isPlaying = true
  ): TrackHazardEvent[] {
    this.simTime += dt;
    this.currentSpeed = currentSpeed;
    const events: TrackHazardEvent[] = [];

    const straightOffsetMap = new Map<number, number>();
    const liveSegments: TrackSegment[] = [];
    {
      let cur: TrackSegment | null = activeSegment;
      let offset = 0;
      let depth = 0;
      while (cur && depth <= STRAIGHT_LOOKAHEAD_DEPTH) {
        straightOffsetMap.set(cur.id, offset);
        liveSegments.push(cur);
        offset += cur.length;
        cur = cur.junctionKind === 'straight' ? cur.straightBranch : null;
        depth++;
      }
    }
    if (activeSegment.leftBranch) liveSegments.push(activeSegment.leftBranch);
    if (activeSegment.rightBranch) liveSegments.push(activeSegment.rightBranch);

    const immediateLocalIds = new Set<number>([activeSegment.id]);
    if (activeSegment.leftBranch) immediateLocalIds.add(activeSegment.leftBranch.id);
    if (activeSegment.rightBranch) immediateLocalIds.add(activeSegment.rightBranch.id);
    if (activeSegment.straightBranch) immediateLocalIds.add(activeSegment.straightBranch.id);

    for (const seg of liveSegments) {
      if (seg.signMesh) {
        seg.signMesh.position.y = 3.65 + Math.sin(time * 4.5 + seg.id) * 0.10;
      }

      for (const col of seg.collectibles) {
        if (col.collected) {
          if (col.collectAnim !== undefined && col.collectAnim >= 0) {
            col.collectAnim = this.stepBonePop(
              col.mesh,
              col.collectAnim,
              col.collectStartY ?? col.baseY,
              dt
            );
          }
          continue;
        }
        col.mesh.rotation.y += dt * (col.kind === 'bone' ? 2.6 : 3.2);
        if (!col.magnetized) {
          col.y = col.baseY + Math.sin(time * 4.2 + col.phase) * 0.14;
          col.mesh.position.y = col.y;
        }
      }

      for (const tw of seg.tumbleweeds) {
        const travel = Math.sin(time * tw.speed + tw.phase) * tw.range * tw.dir;
        tw.mesh.position.x = tw.baseX + travel;
        tw.mesh.position.y = 0.54 + Math.abs(Math.sin(time * 4.4 + tw.phase)) * 0.24;
        tw.mesh.rotation.z -= dt * tw.speed * tw.dir * 5.2;
        tw.mesh.rotation.x += dt * 1.4;
      }

      for (const prop of seg.animatedProps) {
        prop.update(time, dt);
      }

      for (const detour of seg.secretDetours) {
        for (const tb of detour.trailBones) {
          if (tb.collected) {
            if (tb.collectAnim !== undefined && tb.collectAnim >= 0) {
              tb.collectAnim = this.stepBonePop(
                tb.mesh,
                tb.collectAnim,
                tb.collectStartY ?? tb.baseY,
                dt
              );
            }
            continue;
          }
          tb.mesh.rotation.y += dt * 2.6;
          tb.mesh.position.y = tb.baseY + Math.sin(time * 4.2 + tb.phase) * 0.12;
        }
        if (detour.signpostMesh) {
          const baseY = detour.signpostBaseY ?? 0;
          detour.signpostMesh.position.y = baseY + Math.sin(time * 3.4 + detour.id) * 0.06;
          detour.signpostMesh.rotation.z = Math.sin(time * 2.3 + detour.id) * 0.055;
        }
      }

      for (const tramp of seg.trampolines) {
        const pulse = 0.94 + Math.sin(time * 6.5 + tramp.id) * 0.09;
        tramp.ringMesh.scale.setScalar(tramp.triggered ? 1.15 : pulse);
        tramp.ringMesh.position.y = 0.72 + Math.sin(time * 5.0 + tramp.id) * 0.09;
        tramp.ringMesh.rotation.z += dt * 1.8;
        if (tramp.bounceAnim > 0) {
          tramp.bounceAnim = Math.max(0, tramp.bounceAnim - dt * 3.8);
          const springOffset = Math.sin(tramp.bounceAnim * Math.PI * 3) * 0.16 * tramp.bounceAnim;
          tramp.padMesh.position.y = 0.44 + springOffset;
          tramp.padMesh.scale.set(
            1 + Math.abs(springOffset) * 0.65,
            1 - springOffset * 0.85,
            1 + Math.abs(springOffset) * 0.65
          );
        } else {
          tramp.padMesh.position.y = 0.44;
          tramp.padMesh.scale.set(1, 1, 1);
        }
      }

      const straightOffset = straightOffsetMap.get(seg.id);
      const isOnStraightChain = straightOffset !== undefined;
      const isImmediateSeg = immediateLocalIds.has(seg.id);

      for (const obs of seg.obstacles) {
        if (obs.laundryItems) {
          for (let i = 0; i < obs.laundryItems.length; i++) {
            obs.laundryItems[i].rotation.x = Math.sin(time * 5.2 + i * 1.4 + obs.id) * 0.22;
          }
        }

        if (isOncomingObstacleKind(obs.kind) && !obs.hit) {
          obs.prevS = obs.s;
          obs.mesh.visible = true;

          if (!isOnStraightChain) {
            // Staged visibly down unentered 90-degree branches without advancing into junction
            obs.activated = false;
            if (obs.kind === 'tennisball' && obs.ballVisual) {
              obs.ballVisual.position.y = 0.86 + Math.abs(Math.sin(time * 5.0 + obs.id)) * 0.14;
            } else if (obs.kind === 'rccar' && obs.rcHeadlightGlow) {
              const pulse = 0.94 + Math.sin(time * 10 + obs.id) * 0.08;
              obs.rcHeadlightGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'icecream_rush') {
              if (obs.iceCreamCone) {
                obs.iceCreamCone.rotation.y += dt * 1.8;
                obs.iceCreamCone.position.y = 1.36 + Math.sin(time * 6 + obs.id) * 0.04;
              }
              if (obs.iceCreamGlow) {
                const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
                obs.iceCreamGlow.scale.set(pulse, 1, pulse);
              }
            } else if (obs.kind === 'trashcan' && obs.trashcanGlow) {
              const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
              obs.trashcanGlow.scale.set(pulse, 1, pulse);
              if (obs.trashcanLid) {
                obs.trashcanLid.rotation.z = Math.sin(time * 8 + obs.id) * 0.08;
              }
            } else if (obs.kind === 'rollingboulder') {
              if (obs.boulderVisual) {
                obs.boulderVisual.position.y = 0.86 + Math.abs(Math.sin(time * 4.5 + obs.id)) * 0.08;
              }
              if (obs.boulderGlow) {
                const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
                obs.boulderGlow.scale.set(pulse, 1, pulse);
              }
            } else if (obs.kind === 'minecart' && obs.mineCartGlow) {
              const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
              obs.mineCartGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'penguin') {
              if (obs.penguinGlow) {
                const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
                obs.penguinGlow.scale.set(pulse, 1, pulse);
              }
              const flap = Math.sin(time * 10 + obs.id) * 0.25;
              if (obs.penguinLeftFlipper) obs.penguinLeftFlipper.rotation.z = flap;
              if (obs.penguinRightFlipper) obs.penguinRightFlipper.rotation.z = -flap;
            } else if (obs.kind === 'snowball' && obs.snowballGlow) {
              const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
              obs.snowballGlow.scale.set(pulse, 1, pulse);
            }
            continue;
          }

          const distAhead = straightOffset + obs.s - totoroS;

          if (isPlaying && !obs.activated && distAhead > 0 && distAhead <= ONCOMING_ENGAGE_DIST) {
            const conservativeHazardSpeed = obs.speed * 1.06;
            const minRunnerSpeed = Math.max(6, baseRunnerSpeed);
            const predictedMeetS =
              obs.s -
              (conservativeHazardSpeed / (minRunnerSpeed + conservativeHazardSpeed)) * distAhead;
            const minMeetS =
              obs.oncomingMinMeetS ??
              (seg === activeSegment ? 4.0 : ONCOMING_LOOKAHEAD_MIN_MEET_S);
            if (predictedMeetS >= minMeetS || (seg === activeSegment && distAhead <= 48)) {
              obs.activated = true;
            }
          }

          if (obs.activated && !obs.warned && distAhead <= ONCOMING_WARN_DIST && distAhead > 4) {
            obs.warned = true;
            if (obs.kind === 'rccar') {
              events.push({
                type: 'rc_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.35),
                playAudio: true,
              });
            } else if (obs.kind === 'icecream_rush') {
              events.push({
                type: 'icecream_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.8),
                playAudio: true,
              });
            } else if (obs.kind === 'trashcan') {
              events.push({
                type: 'trashcan_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.55),
                playAudio: true,
              });
            } else if (obs.kind === 'rollingboulder') {
              events.push({
                type: 'rollingboulder_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.9),
                playAudio: true,
              });
            } else if (obs.kind === 'minecart') {
              events.push({
                type: 'minecart_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.9),
                playAudio: true,
              });
            } else if (obs.kind === 'penguin') {
              events.push({
                type: 'penguin_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.5),
                playAudio: true,
              });
            } else if (obs.kind === 'snowball') {
              events.push({
                type: 'snowball_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.9),
                playAudio: true,
              });
            }
          }

          if (obs.activated) {
            obs.s -= obs.speed * dt;
            if (seg !== activeSegment && obs.s < 2.5) {
              obs.s = 2.5;
            }
            obs.mesh.position.y = getSegmentSurfaceY(seg.slopeProfile, obs.s);
            obs.mesh.position.z = -obs.s;

            if (obs.kind === 'tennisball') {
              if (obs.ballVisual) {
                obs.ballVisual.rotation.x -= (obs.speed * dt) / 0.86;
                const bounce = Math.abs(Math.sin(time * 7.5 + obs.id)) * 0.26;
                obs.ballVisual.position.y = 0.86 + bounce;
              }
            } else if (obs.kind === 'rollingboulder') {
              if (obs.boulderVisual) {
                obs.boulderVisual.rotation.x += (obs.speed * dt) / 0.86;
                obs.boulderVisual.rotation.z = Math.sin(time * 10 + obs.id) * 0.08;
                obs.boulderVisual.position.y = 0.86 + Math.abs(Math.sin(time * 9 + obs.id)) * 0.20;
              }
              if (obs.boulderGlow) {
                const pulse = 0.94 + Math.sin(time * 16 + obs.id) * 0.12;
                obs.boulderGlow.scale.set(pulse, 1, pulse);
              }
              obs.boulderDustTimer = (obs.boulderDustTimer ?? 0) + dt;
              if (obs.boulderDustTimer >= 0.11 && distAhead > -2 && distAhead < 85) {
                obs.boulderDustTimer = 0;
                events.push({
                  type: 'rollingboulder_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.85, obs.centerX, 0.22),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'minecart') {
              if (obs.mineCartWheels) {
                const spin = (obs.speed * dt) / 0.24;
                for (const wheel of obs.mineCartWheels) {
                  wheel.rotation.x += spin;
                }
              }
              if (obs.mineCartVisual) {
                obs.mineCartVisual.position.y = Math.abs(Math.sin(time * 18 + obs.id)) * 0.04;
                obs.mineCartVisual.rotation.z = Math.sin(time * 13 + obs.id) * 0.036;
              }
              if (obs.mineCartGlow) {
                const pulse = 0.92 + Math.sin(time * 18 + obs.id) * 0.14;
                obs.mineCartGlow.scale.set(pulse, 1, pulse);
              }
              obs.mineCartDustTimer = (obs.mineCartDustTimer ?? 0) + dt;
              if (obs.mineCartDustTimer >= 0.09 && distAhead > -2 && distAhead < 85) {
                obs.mineCartDustTimer = 0;
                events.push({
                  type: 'minecart_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.95, obs.centerX, 0.24),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'trashcan') {
              if (obs.trashcanVisual) {
                obs.trashcanVisual.rotation.x += (obs.speed * dt) / 0.48;
                obs.trashcanVisual.rotation.z = Math.sin(time * 14 + obs.id) * 0.08;
                obs.trashcanVisual.position.y = 0.56 + Math.abs(Math.sin(time * 16 + obs.id)) * 0.04;
              }
              if (obs.trashcanLid) {
                obs.trashcanLid.rotation.y = Math.sin(time * 24 + obs.id) * 0.28;
                obs.trashcanLid.rotation.z = Math.cos(time * 20 + obs.id) * 0.16;
              }
              if (obs.trashcanGlow) {
                const pulse = 0.94 + Math.sin(time * 18 + obs.id) * 0.12;
                obs.trashcanGlow.scale.set(pulse, 1, pulse);
              }
              obs.trashcanDustTimer = (obs.trashcanDustTimer ?? 0) + dt;
              if (obs.trashcanDustTimer >= 0.12 && distAhead > -2 && distAhead < 85) {
                obs.trashcanDustTimer = 0;
                events.push({
                  type: 'trashcan_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.65, obs.centerX, 0.18),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'rccar') {
              if (obs.rcWheels) {
                const spin = (obs.speed * dt) / 0.20;
                for (const wheel of obs.rcWheels) {
                  wheel.rotation.x += spin;
                }
              }
              if (obs.rcCarVisual) {
                obs.rcCarVisual.position.y = Math.abs(Math.sin(time * 24 + obs.id)) * 0.032;
                obs.rcCarVisual.rotation.z = Math.sin(time * 16 + obs.id) * 0.035;
              }
              if (obs.rcHeadlightGlow) {
                const pulse = 0.94 + Math.sin(time * 20 + obs.id) * 0.10;
                obs.rcHeadlightGlow.scale.set(pulse, 1, pulse);
              }
              obs.rcDustTimer = (obs.rcDustTimer ?? 0) + dt;
              if (obs.rcDustTimer >= 0.10 && distAhead > -2 && distAhead < 85) {
                obs.rcDustTimer = 0;
                events.push({
                  type: 'rc_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.72, obs.centerX, 0.12),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'icecream_rush') {
              if (obs.iceCreamWheels) {
                const spin = (obs.speed * dt) / 0.22;
                for (const wheel of obs.iceCreamWheels) {
                  wheel.rotation.x += spin;
                }
              }
              if (obs.iceCreamCone) {
                obs.iceCreamCone.rotation.y += dt * 3.4;
                obs.iceCreamCone.position.y = 1.36 + Math.sin(time * 10 + obs.id) * 0.05;
              }
              if (obs.iceCreamVisual) {
                obs.iceCreamVisual.position.y = Math.abs(Math.sin(time * 18 + obs.id)) * 0.04;
                obs.iceCreamVisual.rotation.z = Math.sin(time * 12 + obs.id) * 0.036;
              }
              if (obs.iceCreamGlow) {
                const pulse = 0.92 + Math.sin(time * 18 + obs.id) * 0.14;
                obs.iceCreamGlow.scale.set(pulse, 1, pulse);
              }
              obs.iceCreamDustTimer = (obs.iceCreamDustTimer ?? 0) + dt;
              if (obs.iceCreamDustTimer >= 0.09 && distAhead > -2 && distAhead < 85) {
                obs.iceCreamDustTimer = 0;
                events.push({
                  type: 'icecream_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.95, obs.centerX, 0.24),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'penguin') {
              const pitch = getSegmentSurfacePitch(seg.slopeProfile, obs.s);
              if (obs.penguinVisual) {
                obs.penguinVisual.rotation.x = -pitch;
                obs.penguinVisual.rotation.z = Math.sin(time * 16 + obs.id) * 0.10;
                obs.penguinVisual.position.y = Math.abs(Math.sin(time * 14 + obs.id)) * 0.05;
              }
              const flap = Math.sin(time * 22 + obs.id) * 0.42;
              if (obs.penguinLeftFlipper) obs.penguinLeftFlipper.rotation.z = flap;
              if (obs.penguinRightFlipper) obs.penguinRightFlipper.rotation.z = -flap;
              if (obs.penguinGlow) {
                const pulse = 0.94 + Math.sin(time * 18 + obs.id) * 0.12;
                obs.penguinGlow.scale.set(pulse, 1, pulse);
              }
              obs.penguinDustTimer = (obs.penguinDustTimer ?? 0) + dt;
              if (obs.penguinDustTimer >= 0.12 && distAhead > -2 && distAhead < 85) {
                obs.penguinDustTimer = 0;
                events.push({
                  type: 'penguin_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.65, obs.centerX, 0.18),
                  playAudio: false,
                });
              }
            } else if (obs.kind === 'snowball') {
              if (obs.snowballVisual) {
                obs.snowballVisual.rotation.x += (obs.speed * dt) / 0.90;
                obs.snowballVisual.rotation.z = Math.sin(time * 8 + obs.id) * 0.08;
                obs.snowballVisual.position.y = 0.92 + Math.abs(Math.sin(time * 9 + obs.id)) * 0.14;
              }
              if (obs.snowballGlow) {
                const pulse = 0.94 + Math.sin(time * 16 + obs.id) * 0.12;
                obs.snowballGlow.scale.set(pulse, 1, pulse);
              }
              obs.snowballDustTimer = (obs.snowballDustTimer ?? 0) + dt;
              if (obs.snowballDustTimer >= 0.11 && distAhead > -2 && distAhead < 85) {
                obs.snowballDustTimer = 0;
                events.push({
                  type: 'snowball_dust',
                  worldPos: this.segmentWorldPos(seg, obs.s + 0.85, obs.centerX, 0.22),
                  playAudio: false,
                });
              }
            }

            if (seg === activeSegment && obs.s < totoroS - 4.0) {
              obs.hit = true;
              obs.activated = false;
              obs.mesh.visible = false;
            }
          } else {
            // Far down straightaway waiting for engage window: lively idle animation
            if (obs.kind === 'tennisball' && obs.ballVisual) {
              obs.ballVisual.position.y = 0.86 + Math.abs(Math.sin(time * 5.0 + obs.id)) * 0.14;
            } else if (obs.kind === 'rccar' && obs.rcHeadlightGlow) {
              const pulse = 0.94 + Math.sin(time * 10 + obs.id) * 0.08;
              obs.rcHeadlightGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'trashcan' && obs.trashcanGlow) {
              const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
              obs.trashcanGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'rollingboulder') {
              if (obs.boulderVisual) {
                obs.boulderVisual.position.y = 0.86 + Math.abs(Math.sin(time * 4.5 + obs.id)) * 0.08;
              }
              if (obs.boulderGlow) {
                const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
                obs.boulderGlow.scale.set(pulse, 1, pulse);
              }
            } else if (obs.kind === 'minecart' && obs.mineCartGlow) {
              const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
              obs.mineCartGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'penguin') {
              const flap = Math.sin(time * 10 + obs.id) * 0.25;
              if (obs.penguinLeftFlipper) obs.penguinLeftFlipper.rotation.z = flap;
              if (obs.penguinRightFlipper) obs.penguinRightFlipper.rotation.z = -flap;
              if (obs.penguinGlow) {
                const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
                obs.penguinGlow.scale.set(pulse, 1, pulse);
              }
            } else if (obs.kind === 'snowball' && obs.snowballGlow) {
              const pulse = 0.92 + Math.sin(time * 9 + obs.id) * 0.10;
              obs.snowballGlow.scale.set(pulse, 1, pulse);
            } else if (obs.kind === 'icecream_rush') {
              if (obs.iceCreamCone) {
                obs.iceCreamCone.rotation.y += dt * 2.0;
                obs.iceCreamCone.position.y = 1.36 + Math.sin(time * 6 + obs.id) * 0.04;
              }
              if (obs.iceCreamGlow) {
                const pulse = 0.92 + Math.sin(time * 10 + obs.id) * 0.10;
                obs.iceCreamGlow.scale.set(pulse, 1, pulse);
              }
            }
          }
          continue;
        }

        if (!isImmediateSeg) continue;

        if ((obs.kind === 'sprinkler' || obs.kind === 'steamvent') && !obs.hit) {
          const isSteamVent = obs.kind === 'steamvent';
          const distAhead =
            seg === activeSegment ? obs.s - totoroS : obs.s + (activeSegment.length - totoroS);
          const triggerDist = Math.max(26, currentSpeed * 2.25);

          if (obs.sprinklerState === 'idle') {
            if (!isSteamVent && obs.sprinklerHead) {
              obs.sprinklerHead.rotation.y += dt * 1.4;
            }
            if (obs.sprinklerWarningRing) {
              const p = 0.88 + Math.sin(time * 6 + obs.id) * 0.08;
              for (const child of obs.sprinklerWarningRing.children) {
                child.scale.setScalar(p);
                child.rotation.z += dt * 1.4;
              }
            }
            if (
              (seg === activeSegment || seg === activeSegment.straightBranch) &&
              distAhead <= triggerDist &&
              distAhead > 0
            ) {
              obs.sprinklerState = 'warning';
              obs.sprinklerTimer = 0;
              obs.activated = true;
              events.push({
                type: isSteamVent ? 'steamvent_warn' : 'sprinkler_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.25),
                playAudio: true,
              });
            }
          } else if (obs.sprinklerState === 'warning') {
            obs.sprinklerTimer = (obs.sprinklerTimer ?? 0) + dt;
            if (!isSteamVent && obs.sprinklerHead) {
              obs.sprinklerHead.rotation.y += dt * 6.5;
            }
            if (obs.sprinklerWarningRing) {
              const p = 1.0 + Math.sin(obs.sprinklerTimer * 26) * 0.12;
              for (const child of obs.sprinklerWarningRing.children) {
                child.scale.setScalar(p);
                child.rotation.z += dt * 3.2;
              }
            }
            if (obs.sprinklerTimer >= 0.48 || distAhead <= Math.max(11, currentSpeed * 0.85)) {
              obs.sprinklerState = 'spraying';
              obs.sprinklerTimer = 0;
              obs.halfWidth = obs.sprinklerMaxHalfWidth ?? 0.92;
              obs.halfDepth = 0.72;
              obs.maxY = 0.82;
              obs.sprinklerSprayAccum = 0;
              if (obs.sprinklerJets) {
                for (const jet of obs.sprinklerJets) {
                  jet.visible = true;
                }
              }
              events.push({
                type: isSteamVent ? 'steamvent_spray' : 'sprinkler_spray',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.45),
                playAudio: true,
              });
            }
          } else if (obs.sprinklerState === 'spraying') {
            obs.sprinklerTimer = (obs.sprinklerTimer ?? 0) + dt;
            if (!isSteamVent && obs.sprinklerHead) {
              obs.sprinklerHead.rotation.y += dt * 13.5;
            }
            if (obs.sprinklerJets) {
              for (let j = 0; j < obs.sprinklerJets.length; j++) {
                obs.sprinklerJets[j].scale.y = 0.94 + Math.sin(time * 24 + obs.id + j * Math.PI) * 0.08;
              }
            }
            if (obs.sprinklerWarningRing) {
              const p = 0.98 + Math.sin(time * 16) * 0.06;
              for (const child of obs.sprinklerWarningRing.children) {
                child.scale.setScalar(p);
                child.rotation.z += dt * 4.2;
              }
            }
            if (obs.sprinklerRings) {
              const maxR = obs.sprinklerMaxHalfWidth ?? 0.92;
              for (let i = 0; i < obs.sprinklerRings.length; i++) {
                const ring = obs.sprinklerRings[i];
                const phase = (obs.sprinklerTimer / 0.65 + i * 0.5) % 1;
                ring.visible = true;
                const scaleX = 0.26 + phase * (maxR / 0.95);
                const scaleZ = 0.26 + phase * (Math.min(0.80, maxR) / 0.95);
                ring.scale.set(scaleX, scaleZ, 0.95 + Math.sin(phase * Math.PI) * 0.4);
                ring.position.y = 0.24 + Math.sin(phase * Math.PI) * 0.40;
                const mat = ring.material as THREE.MeshBasicMaterial;
                mat.opacity = Math.max(0.18, (1 - phase) * 0.92);
              }
            }
            obs.sprinklerSprayAccum = (obs.sprinklerSprayAccum ?? 0) + dt;
            if (obs.sprinklerSprayAccum >= 0.26) {
              obs.sprinklerSprayAccum = 0;
              if (distAhead > -2 && distAhead < 38) {
                events.push({
                  type: isSteamVent ? 'steamvent_spray' : 'sprinkler_spray',
                  worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.48),
                  playAudio: false,
                });
              }
            }
          }
        }

        if (isSkyDropObstacleKind(obs.kind) && !obs.hit) {
          const isPiano = obs.kind === 'piano';
          const isIcicle = obs.kind === 'icicle';
          const landedHeight = isPiano ? 1.55 : isIcicle ? 1.56 : 1.48;
          const distAhead =
            seg === activeSegment ? obs.s - totoroS : obs.s + (activeSegment.length - totoroS);
          const triggerDist = Math.max(24, currentSpeed * 2.15);

          if (obs.anvilState === 'idle') {
            if (obs.anvilWarningRing) {
              const p = 0.82 + Math.sin(time * 5 + obs.id) * 0.06;
              obs.anvilWarningRing.scale.setScalar(p);
            }
            if (distAhead <= triggerDist && distAhead > -1) {
              obs.anvilState = 'warning';
              obs.anvilTimer = 0;
              obs.activated = true;
              events.push({
                type: isPiano ? 'piano_warn' : isIcicle ? 'icicle_warn' : 'anvil_warn',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.2),
                playAudio: Boolean(obs.anvilPlayAudio),
              });
            }
          } else if (obs.anvilState === 'warning') {
            obs.anvilTimer = (obs.anvilTimer ?? 0) + dt;
            if (obs.anvilWarningRing) {
              const pulse = 1.0 + Math.sin(obs.anvilTimer * 28) * 0.14;
              obs.anvilWarningRing.scale.setScalar(pulse);
              obs.anvilWarningRing.rotation.z += dt * 3.2;
            }
            if (obs.anvilShadow) {
              const sp = 0.25 + Math.min(1, obs.anvilTimer / 0.62) * 0.43;
              obs.anvilShadow.scale.setScalar(sp);
            }
            if (obs.anvilTimer >= 0.62 || distAhead < Math.max(9, currentSpeed * 0.72)) {
              obs.anvilState = 'falling';
              obs.anvilTimer = 0;
              if (obs.anvilVisual) obs.anvilVisual.visible = true;
            }
          } else if (obs.anvilState === 'falling') {
            obs.anvilTimer = (obs.anvilTimer ?? 0) + dt;
            const p = Math.min(1, obs.anvilTimer / 0.40);
            const y = 22 * (1 - p * p);
            obs.anvilY = y;
            if (obs.anvilVisual) obs.anvilVisual.position.y = y;
            if (obs.anvilShadow) obs.anvilShadow.scale.setScalar(0.68 + p * 0.44);
            if (obs.anvilWarningRing) {
              const pulse = 1.05 + Math.sin(obs.anvilTimer * 36) * 0.16;
              obs.anvilWarningRing.scale.setScalar(pulse);
            }

            if (y <= 2.3) {
              obs.minY = Math.max(0, y);
              obs.maxY = y + landedHeight;
            } else {
              obs.minY = 10;
              obs.maxY = 12;
            }

            if (p >= 1) {
              obs.anvilState = 'landed';
              obs.anvilY = 0;
              obs.minY = 0;
              obs.maxY = landedHeight;
              obs.anvilBounce = 0.24;
              if (obs.anvilVisual) obs.anvilVisual.position.y = 0;
              if (obs.anvilWarningRing) obs.anvilWarningRing.visible = false;
              if (obs.anvilShadow) obs.anvilShadow.scale.setScalar(1.12);
              events.push({
                type: isPiano ? 'piano_slam' : isIcicle ? 'icicle_slam' : 'anvil_slam',
                worldPos: this.segmentWorldPos(seg, obs.s, obs.centerX, 0.1),
                playAudio: Boolean(obs.anvilPlayAudio),
              });
            }
          } else if (obs.anvilState === 'landed' && (obs.anvilBounce ?? 0) > 0 && obs.anvilVisual) {
            obs.anvilBounce = Math.max(0, (obs.anvilBounce ?? 0) - dt);
            const b = obs.anvilBounce / 0.24;
            obs.anvilVisual.scale.set(1 + b * 0.22, 1 - b * 0.28, 1 + b * 0.22);
          }
        }
      }
    }

    for (let i = this.retiredSegments.length - 1; i >= 0; i--) {
      const seg = this.retiredSegments[i];
      for (const col of seg.collectibles) {
        if (col.collected && col.collectAnim !== undefined && col.collectAnim >= 0) {
          col.collectAnim = this.stepBonePop(
            col.mesh,
            col.collectAnim,
            col.collectStartY ?? col.baseY,
            dt
          );
        }
      }
      for (const detour of seg.secretDetours) {
        for (const tb of detour.trailBones) {
          if (tb.collected && tb.collectAnim !== undefined && tb.collectAnim >= 0) {
            tb.collectAnim = this.stepBonePop(
              tb.mesh,
              tb.collectAnim,
              tb.collectStartY ?? tb.baseY,
              dt
            );
          }
        }
      }
      if (this.simTime - (seg.passedAt ?? this.simTime) > 1.9) {
        this.disposeSegment(seg);
        this.retiredSegments.splice(i, 1);
      }
    }

    return events;
  }

  private stepBonePop(
    mesh: THREE.Group,
    anim: number,
    startY: number,
    dt: number
  ): number {
    const next = anim + dt;
    if (next >= BONE_POP_DURATION_SEC) {
      mesh.visible = false;
      mesh.scale.setScalar(1);
      return -1;
    }
    const t = next / BONE_POP_DURATION_SEC;
    const easeOut = 1 - (1 - t) * (1 - t);
    mesh.position.y = startY + BONE_POP_RISE_Y * easeOut;
    mesh.rotation.y += dt * 16.5;
    const scale =
      t < 0.35
        ? 1 + (BONE_POP_PEAK_SCALE - 1) * (t / 0.35)
        : BONE_POP_PEAK_SCALE * Math.max(0.001, 1 - (t - 0.35) / 0.65);
    mesh.scale.setScalar(Math.max(0.001, scale));
    return next;
  }

  private clearSegmentBonePops(seg: TrackSegment): void {
    for (const col of seg.collectibles) {
      if (col.collected && col.collectAnim !== undefined && col.collectAnim >= 0) {
        col.collectAnim = -1;
        col.mesh.visible = false;
        col.mesh.scale.setScalar(1);
      }
    }
    for (const detour of seg.secretDetours) {
      for (const tb of detour.trailBones) {
        if (tb.collected && tb.collectAnim !== undefined && tb.collectAnim >= 0) {
          tb.collectAnim = -1;
          tb.mesh.visible = false;
          tb.mesh.scale.setScalar(1);
        }
      }
    }
  }

  private segmentWorldPos(
    seg: TrackSegment,
    s: number,
    lateralX: number,
    y: number
  ): THREE.Vector3 {
    const fwd = dirForward(seg.dirIndex);
    const right = dirRight(seg.dirIndex);
    const surfaceY = getSegmentSurfaceY(seg.slopeProfile, s);
    return seg.origin
      .clone()
      .addScaledVector(fwd, s)
      .addScaledVector(right, lateralX)
      .add(new THREE.Vector3(0, y + surfaceY, 0));
  }

  public clearAll(): void {
    const seenGroups = new Set<THREE.Group>();
    for (const seg of this.segments) {
      this.clearSegmentBonePops(seg);
      if (seenGroups.has(seg.group)) continue;
      seenGroups.add(seg.group);
      this.scene.remove(seg.group);
      disposeObject3DResources(seg.group);
    }
    for (const seg of this.retiredSegments) {
      this.clearSegmentBonePops(seg);
      if (seenGroups.has(seg.group)) continue;
      seenGroups.add(seg.group);
      this.scene.remove(seg.group);
      disposeObject3DResources(seg.group);
    }
    for (const stub of this.stubGroups) {
      this.scene.remove(stub);
      disposeObject3DResources(stub);
    }
    this.segments = [];
    this.retiredSegments = [];
    this.stubGroups = [];
    this.stubbedSegIds.clear();
    this.segmentPathDist.clear();
    this.segmentOrder.clear();
    this.segmentPlans.clear();
    this.segmentTreatSchedules.clear();
    this.segmentLayer3State.clear();
    this.segmentDetourState.clear();
    this.minNextDetourDist = 0;
    this.nextMineCartRushDist = 385;
    this.nextSteamVentGauntletDist = 385;
    this.nextLayer3Id = 1;
    this.nextLayer3GroupId = 1;
    this.nextDetourId = 1;
    this.simTime = 0;
    this.layer2ConvoyCountThisRun = 0;
  }

  /**
   * Clears ground obstacles and oncoming hazards for runwayMeters ahead of startS
   * (across activeSegment and consecutive chained straight segments) after exiting
   * a Secret Detour. Preserves Layer 2/3 platforms, track structure, and collectibles.
   */
  public clearSafeExitRunway(
    activeSegment: TrackSegment,
    startS: number,
    runwayMeters = DETOUR_EXIT_SAFE_RUNWAY_M
  ): number {
    let clearedCount = 0;
    let cur: TrackSegment | null = activeSegment;
    let offset = 0;
    const minAbs = startS - 2;
    const maxAbs = startS + runwayMeters;
    let depth = 0;

    while (cur && depth <= STRAIGHT_LOOKAHEAD_DEPTH) {
      const segMax = offset + cur.length;

      for (const obs of cur.obstacles) {
        if (obs.hit) continue;
        const absS = offset + obs.s;
        const inWindow = absS >= minAbs && absS <= maxAbs;
        const oncomingThreatAhead =
          isOncomingObstacleKind(obs.kind) && absS >= minAbs && obs.s >= startS - offset - 2;
        if (inWindow || oncomingThreatAhead) {
          obs.hit = true;
          obs.cleared = true;
          obs.activated = false;
          obs.mesh.visible = false;
          if (isSkyDropObstacleKind(obs.kind)) {
            obs.anvilState = 'landed';
          }
          clearedCount++;
        }
      }

      offset = segMax;
      cur = cur.junctionKind === 'straight' ? cur.straightBranch : null;
      depth++;
    }

    return clearedCount;
  }

  private computeBiomeAt(): BiomeId {
    return this.stage;
  }

  private parkZoneForOrder(order: number): ParkZoneId {
    const idx = ((order % 3) + 3) % 3;
    return idx === 0 ? 'sidewalk' : idx === 1 ? 'meadow' : 'fitness';
  }

  private getDeckTexture(biome: BiomeId, parkZone?: ParkZoneId): THREE.CanvasTexture {
    if (biome === 'alley') return createAlleyCobbleTexture();
    if (biome === 'alps') return createAlpsSkiRoadTexture();
    if (biome !== 'park') return createDesertRoadTexture();
    switch (parkZone) {
      case 'meadow':
        return createGrassLawnDeckTexture();
      case 'fitness':
        return createFitnessTrackTexture();
      case 'sidewalk':
      default:
        return createSidewalkTexture();
    }
  }

  private createTiledBoxGeometry(
    width: number,
    height: number,
    depth: number,
    repeatX: number,
    repeatY: number
  ): THREE.BoxGeometry {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const uv = geo.attributes.uv;
    if (uv && (repeatX !== 1 || repeatY !== 1)) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * repeatX, uv.getY(i) * repeatY);
      }
      uv.needsUpdate = true;
    }
    return geo;
  }

  /**
   * Builds an unshared sloped top road surface mesh following a C1 SlopeProfile
   * along local -Z (s = 0..length), with UV tiling matching flat ski road segments.
   * Disposed automatically with its parent segment via disposeObject3DResources().
   */
  private createSlopedDeckGeometry(
    width: number,
    length: number,
    slope: SlopeProfile,
    segments: number
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const hw = width * 0.5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const vRepeat = Math.max(1, Math.round(length / 7.5));

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const s = t * length;
      const y = getSegmentSurfaceY(slope, s);
      const z = -s;
      const v = (1 - t) * vRepeat;
      // left, right
      positions.push(-hw, y, z, hw, y, z);
      uvs.push(0, v, 1, v);
      if (i < segments) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        // upward-facing (+Y) CCW winding in right-handed coords (-Z forward)
        indices.push(a, b, c, b, d, c);
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds solid snowy embankment side skirts & end caps under a sloped road deck
   * down to y = bottomY so hills never expose hollow undersides.
   */
  private createSlopedSkirtGeometry(
    width: number,
    length: number,
    slope: SlopeProfile,
    segments: number,
    bottomY = -0.24
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const hw = width * 0.5;
    const positions: number[] = [];
    const indices: number[] = [];

    for (const side of [-1, 1] as const) {
      const x = side * hw;
      const base = positions.length / 3;
      for (let i = 0; i <= segments; i++) {
        const s = (i / segments) * length;
        const y = getSegmentSurfaceY(slope, s);
        const z = -s;
        positions.push(x, y, z, x, bottomY, z);
        if (i < segments) {
          const a = base + i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          if (side > 0) {
            indices.push(a, b, c, b, d, c);
          } else {
            indices.push(a, c, b, b, c, d);
          }
        }
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a solid sloped side snowbank curb following a C1 SlopeProfile.
   */
  private createSlopedCurbGeometry(
    width: number,
    heightAboveRoad: number,
    length: number,
    slope: SlopeProfile,
    segments: number
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const hw = width * 0.5;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const s = (i / segments) * length;
      const yTop = getSegmentSurfaceY(slope, s) + heightAboveRoad;
      const yBot = getSegmentSurfaceY(slope, s) - 0.16;
      const z = -s;
      // 4 verts per cross section: 0=topL, 1=topR, 2=botL, 3=botR
      positions.push(
        -hw, yTop, z,
        hw, yTop, z,
        -hw, yBot, z,
        hw, yBot, z
      );
      if (i < segments) {
        const a = i * 4;
        const n = a + 4;
        // top
        indices.push(a, a + 1, n, a + 1, n + 1, n);
        // left face
        indices.push(a, n, a + 2, a + 2, n, n + 2);
        // right face
        indices.push(a + 1, a + 3, n + 1, a + 3, n + 3, n + 1);
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private ensureOutgoingBranches(
    segment: TrackSegment,
    straightLookaheadDepth = STRAIGHT_LOOKAHEAD_DEPTH
  ): void {
    const fwd = dirForward(segment.dirIndex);
    const right = dirRight(segment.dirIndex);
    const parentDist = this.segmentPathDist.get(segment.id) ?? 0;
    const parentOrder = this.segmentOrder.get(segment.id) ?? 0;
    const childOrder = parentOrder + 1;
    const parentPlan =
      this.segmentPlans.get(segment.id) ?? {
        remainingStraightMeters: 0,
        comboQueue: [],
        incomingTurnDir: null,
        sectionsCompleted: 0,
      };
    const parentSchedule =
      this.segmentTreatSchedules.get(segment.id) ?? createInitialTreatSchedule();
    const parentLayer3 =
      this.segmentLayer3State.get(segment.id) ?? createInitialLayer3Carryover();
    const parentDetourDist = Math.max(
      this.segmentDetourState.get(segment.id) ?? DETOUR_FIRST_MIN_M,
      this.minNextDetourDist
    );

    if (segment.junctionKind === 'straight') {
      if (!segment.straightBranch) {
        const straightOrigin = segment.origin.clone().addScaledVector(fwd, segment.length);
        const childDist = parentDist + segment.length;
        const spec = planChildSegment(
          parentPlan,
          'straight',
          0,
          childDist,
          this.currentSpeed,
          this.pace,
          this.stage
        );
        segment.straightBranch = this.createSegment(
          straightOrigin,
          segment.dirIndex,
          spec.length,
          spec.junctionKind,
          false,
          childDist,
          childOrder,
          spec.isQuickTurn,
          true,
          cloneTreatSchedule(parentSchedule),
          spec.nextPlan.remainingStraightMeters,
          cloneLayer3Carryover(parentLayer3),
          parentDetourDist
        );
        this.segmentPlans.set(segment.straightBranch.id, spec.nextPlan);
      }

      if (segment.straightBranch.junctionKind === 'straight') {
        if (straightLookaheadDepth > 1) {
          this.ensureOutgoingBranches(segment.straightBranch, straightLookaheadDepth - 1);
        }
      } else {
        this.addPreviewStubs(segment.straightBranch);
      }
      return;
    }

    const jCenter = segment.origin
      .clone()
      .addScaledVector(fwd, segment.length + TRACK_WIDTH / 2);
    const childDist = parentDist + segment.length + TRACK_WIDTH;
    const freshTurnLayer3 = (): Layer3Carryover => ({
      ...cloneLayer3Carryover(parentLayer3),
      remainingSkywayMeters: 0,
      dropOffClearUntilS: 0,
      isGlideSecret: false,
      placedSpanMeters: 0,
      targetSpanMeters: 0,
      skySalmonOffsets: [],
      skyChickenOffset: null,
      skySalmonSpawnedCount: 0,
      skyChickenSpawned: false,
    });

    if (segment.junctionKind === 'left' || segment.junctionKind === 'tee') {
      if (!segment.leftBranch) {
        const leftOrigin = jCenter.clone().addScaledVector(right, -TRACK_WIDTH / 2);
        const leftDir = turnLeft(segment.dirIndex);
        const spec = planChildSegment(
          parentPlan,
          segment.junctionKind,
          -1,
          childDist,
          this.currentSpeed,
          this.pace,
          this.stage
        );
        segment.leftBranch = this.createSegment(
          leftOrigin,
          leftDir,
          spec.length,
          spec.junctionKind,
          false,
          childDist,
          childOrder,
          spec.isQuickTurn,
          false,
          cloneTreatSchedule(parentSchedule),
          spec.nextPlan.remainingStraightMeters,
          freshTurnLayer3(),
          parentDetourDist
        );
        this.segmentPlans.set(segment.leftBranch.id, spec.nextPlan);
        if (segment.leftBranch.junctionKind === 'straight') {
          this.ensureOutgoingBranches(segment.leftBranch, 2);
        } else {
          this.addPreviewStubs(segment.leftBranch);
        }
      }
    }

    if (segment.junctionKind === 'right' || segment.junctionKind === 'tee') {
      if (!segment.rightBranch) {
        const rightOrigin = jCenter.clone().addScaledVector(right, TRACK_WIDTH / 2);
        const rightDir = turnRight(segment.dirIndex);
        const spec = planChildSegment(
          parentPlan,
          segment.junctionKind,
          1,
          childDist,
          this.currentSpeed,
          this.pace,
          this.stage
        );
        segment.rightBranch = this.createSegment(
          rightOrigin,
          rightDir,
          spec.length,
          spec.junctionKind,
          false,
          childDist,
          childOrder,
          spec.isQuickTurn,
          false,
          cloneTreatSchedule(parentSchedule),
          spec.nextPlan.remainingStraightMeters,
          freshTurnLayer3(),
          parentDetourDist
        );
        this.segmentPlans.set(segment.rightBranch.id, spec.nextPlan);
        if (segment.rightBranch.junctionKind === 'straight') {
          this.ensureOutgoingBranches(segment.rightBranch, 2);
        } else {
          this.addPreviewStubs(segment.rightBranch);
        }
      }
    }
  }

  private addPreviewStubs(branch: TrackSegment): void {
    if (branch.junctionKind === 'straight' || this.stubbedSegIds.has(branch.id)) {
      return;
    }
    this.stubbedSegIds.add(branch.id);

    const fwd = dirForward(branch.dirIndex);
    const right = dirRight(branch.dirIndex);
    const jCenter = branch.origin
      .clone()
      .addScaledVector(fwd, branch.length + TRACK_WIDTH / 2);

    const branchOrder = this.segmentOrder.get(branch.id) ?? 0;
    const nextParkZone =
      branch.biome === 'park' ? this.parkZoneForOrder(branchOrder + 1) : undefined;
    const baseDeckTex = this.getDeckTexture(branch.biome, nextParkZone);

    const addStub = (origin: THREE.Vector3, dir: DirIndex) => {
      const stub = new THREE.Group();
      stub.position.copy(origin);
      stub.rotation.y = dirYaw(dir);
      stub.userData.ownerSegId = branch.id;

      const deckMat = getToonMaterial(0xffffff, { map: baseDeckTex });
      const deck = new THREE.Mesh(
        getSharedGeometry('trk:stub_deck', () => new THREE.BoxGeometry(TRACK_WIDTH, 0.22, 16)),
        deckMat
      );
      deck.position.set(0, -0.11, -8);
      deck.receiveShadow = true;
      stub.add(deck);

      this.scene.add(stub);
      this.stubGroups.push(stub);
    };

    if (branch.junctionKind === 'left' || branch.junctionKind === 'tee') {
      addStub(jCenter.clone().addScaledVector(right, -TRACK_WIDTH / 2), turnLeft(branch.dirIndex));
    }
    if (branch.junctionKind === 'right' || branch.junctionKind === 'tee') {
      addStub(jCenter.clone().addScaledVector(right, TRACK_WIDTH / 2), turnRight(branch.dirIndex));
    }
  }

  private cleanupStaleStubs(active: TrackSegment): void {
    const keepIds = new Set<number>();
    const collect = (seg: TrackSegment | null): void => {
      if (!seg) return;
      const isLeaf = !seg.leftBranch && !seg.rightBranch && !seg.straightBranch;
      if (seg !== active && isLeaf && seg.junctionKind !== 'straight') {
        keepIds.add(seg.id);
      }
      collect(seg.leftBranch);
      collect(seg.rightBranch);
      collect(seg.straightBranch);
    };
    collect(active);

    const kept: THREE.Group[] = [];
    for (const stub of this.stubGroups) {
      const ownerId = Number(stub.userData.ownerSegId ?? -1);
      if (keepIds.has(ownerId)) {
        kept.push(stub);
      } else {
        this.scene.remove(stub);
        this.stubbedSegIds.delete(ownerId);
        disposeObject3DResources(stub);
      }
    }
    this.stubGroups = kept;
  }

  private disposeSegment(seg: TrackSegment): void {
    this.clearSegmentBonePops(seg);
    this.scene.remove(seg.group);
    disposeObject3DResources(seg.group);
    this.segmentPathDist.delete(seg.id);
    this.segmentOrder.delete(seg.id);
    this.segmentPlans.delete(seg.id);
    this.segmentTreatSchedules.delete(seg.id);
    this.segmentLayer3State.delete(seg.id);
    this.segmentDetourState.delete(seg.id);
    this.stubbedSegIds.delete(seg.id);
    const idx = this.segments.indexOf(seg);
    if (idx !== -1) {
      this.segments.splice(idx, 1);
    }
  }

  private createSegment(
    origin: THREE.Vector3,
    dirIndex: DirIndex,
    length: number,
    junctionKind: JunctionKind,
    isFirst: boolean,
    pathDist: number,
    segOrder = 0,
    isQuickTurn = false,
    isStraightContinuation = false,
    treatSchedule: TreatScheduleState = createInitialTreatSchedule(),
    remainingStraightAfterSeg = 0,
    layer3Carryover: Layer3Carryover = createInitialLayer3Carryover(),
    nextDetourEligibleDist = DETOUR_FIRST_MIN_M,
    devForceDetour?: { side: -1 | 1; forkS: number }
  ): TrackSegment {
    const biome = this.computeBiomeAt();
    const parkZone: ParkZoneId | undefined =
      biome === 'park' ? this.parkZoneForOrder(segOrder) : undefined;
    const isStraight = junctionKind === 'straight';
    const group = new THREE.Group();
    group.position.copy(origin);
    group.rotation.y = dirYaw(dirIndex);

    const hasIncomingLayer3ForSlope =
      layer3Carryover.remainingSkywayMeters > 0 || layer3Carryover.dropOffClearUntilS > 0;
    let slopeProfile: SlopeProfile | null = null;
    if (
      biome === 'alps' &&
      !isFirst &&
      !isQuickTurn &&
      length >= 60 &&
      !hasIncomingLayer3ForSlope &&
      pathDist < layer3Carryover.nextEligibleDist &&
      (this.alpsSlopeCountThisRun === 0 || Math.random() < 0.45)
    ) {
      const startS = 7;
      const endS = isStraight ? length - 8 : length - 18;
      if (endS - startS >= 30) {
        slopeProfile = {
          startS,
          endS,
          peakHeight: 3.0 + Math.random() * 0.4,
          ridgeFrac: 0.16,
        };
        this.alpsSlopeCountThisRun++;
      }
    }

    // 1. Road / Park Section deck
    const baseDeckTex = this.getDeckTexture(biome, parkZone);
    const deckMat = getToonMaterial(0xffffff, { map: baseDeckTex });

    if (slopeProfile) {
      const steps = Math.max(20, Math.round(length / 2.2));
      const slopedDeck = new THREE.Mesh(
        this.createSlopedDeckGeometry(TRACK_WIDTH, length, slopeProfile, steps),
        deckMat
      );
      slopedDeck.receiveShadow = true;
      group.add(slopedDeck);

      const skirtMat = getToonMaterial(0xe0f2fe);
      const skirt = new THREE.Mesh(
        this.createSlopedSkirtGeometry(TRACK_WIDTH, length, slopeProfile, steps, -0.24),
        skirtMat
      );
      skirt.receiveShadow = true;
      group.add(skirt);

      // Solid thin base slab under the sloped hill to seal bottom seams cleanly
      const baseSlab = new THREE.Mesh(
        this.createTiledBoxGeometry(TRACK_WIDTH, 0.24, length, 1, 1),
        skirtMat
      );
      baseSlab.position.set(0, -0.14, -length / 2);
      group.add(baseSlab);
    } else {
      const boardwalk = new THREE.Mesh(
        this.createTiledBoxGeometry(
          TRACK_WIDTH,
          0.24,
          length,
          1,
          Math.max(1, Math.round(length / 7.5))
        ),
        deckMat
      );
      boardwalk.position.set(0, -0.12, -length / 2);
      boardwalk.receiveShadow = true;
      group.add(boardwalk);
    }

    let signMesh: THREE.Object3D | null = null;
    if (!isStraight) {
      // 2. Junction square at the end
      const jMat = getToonMaterial(0xffffff, { map: baseDeckTex });
      const junctionDeck = new THREE.Mesh(
        getSharedGeometry(
          'trk:junction_deck',
          () => new THREE.BoxGeometry(TRACK_WIDTH, 0.24, TRACK_WIDTH)
        ),
        jMat
      );
      junctionDeck.position.set(0, -0.12, -(length + TRACK_WIDTH / 2));
      junctionDeck.receiveShadow = true;
      group.add(junctionDeck);

      // 3. Yellow/black striped Turn Approach Crosswalk mat
      const crosswalkMat = getToonMaterial(0xffffff, { map: createCrosswalkTexture() });
      const crosswalk = new THREE.Mesh(
        getSharedGeometry('trk:crosswalk', () => new THREE.PlaneGeometry(TRACK_WIDTH - 0.55, 8.2)),
        crosswalkMat
      );
      crosswalk.rotation.x = -Math.PI / 2;
      crosswalk.position.set(0, 0.022, -(length - 4.3));
      crosswalk.receiveShadow = true;
      group.add(crosswalk);

      // 4. Looney Tunes Painted Tunnel Wall (stage-matched across all 4 biomes!)
      const wallMat = getToonMaterial(0xffffff, {
        map: createPaintedTunnelWallTexture(biome),
      });
      const wallBackingColor =
        biome === 'park'
          ? 0x6b7f58
          : biome === 'canyon'
            ? 0xb6341a
            : biome === 'alley'
              ? 0x3b354d
              : 0x64748b;
      const wallBackingMat = getToonMaterial(wallBackingColor);
      const brickWall = new THREE.Mesh(
        getSharedGeometry('trk:brick_wall', () => new THREE.BoxGeometry(TRACK_WIDTH + 0.6, 4.3, 0.75)),
        [wallBackingMat, wallBackingMat, wallBackingMat, wallBackingMat, wallMat, wallBackingMat]
      );
      brickWall.position.set(0, 2.15, -(length + TRACK_WIDTH + 0.36));
      brickWall.castShadow = true;
      brickWall.receiveShadow = true;
      addCartoonOutline(brickWall, 1.02);
      group.add(brickWall);

      if (biome === 'canyon') {
        const rockMat = getToonMaterial(0xffffff, {
          map: createMesaRockTexture(),
        });
        const cliffGeo = getSharedGeometry(
          'trk:junction_cliff',
          () => new THREE.BoxGeometry(4.4, 8.2, 3.6)
        );
        for (const side of [-1, 1]) {
          const cliff = new THREE.Mesh(cliffGeo, rockMat);
          cliff.position.set(side * (TRACK_WIDTH / 2 + 2.2), 4.1, -(length + TRACK_WIDTH + 1.6));
          cliff.castShadow = true;
          addCartoonOutline(cliff, 1.03);
          group.add(cliff);
        }
        const capCliff = new THREE.Mesh(
          getSharedGeometry(
            'trk:junction_cap_cliff',
            () => new THREE.BoxGeometry(TRACK_WIDTH + 6.4, 2.8, 3.2)
          ),
          rockMat
        );
        capCliff.position.set(0, 5.7, -(length + TRACK_WIDTH + 1.4));
        addCartoonOutline(capCliff, 1.02);
        group.add(capCliff);
      } else if (biome === 'alley') {
        const brickMat = getToonMaterial(0xffffff, { map: createAlleyBrickTexture() });
        const stoneCapMat = getToonMaterial(0xb4bccf);
        const ironMat = getToonMaterial(0x283044);
        const lampGlowMat = getSharedBasicMaterial({ color: 0xfff3b0 });
        const wingBaseGeo = getSharedGeometry(
          'trk:alley_junction_parapet',
          () => new THREE.BoxGeometry(5.6, 1.35, 0.9)
        );
        const wingCapGeo = getSharedGeometry(
          'trk:alley_junction_cap',
          () => new THREE.BoxGeometry(5.8, 0.18, 1.05)
        );
        const wingRailGeo = getSharedGeometry(
          'trk:alley_junction_rail',
          () => new THREE.BoxGeometry(5.4, 0.12, 0.14)
        );
        const wingPicketGeo = getSharedGeometry(
          'trk:alley_junction_picket',
          () => new THREE.BoxGeometry(0.10, 0.72, 0.10)
        );
        const cornerPoleGeo = getSharedGeometry(
          'trk:alley_corner_pole',
          () => new THREE.CylinderGeometry(0.08, 0.11, 3.3, 8)
        );
        const cornerGlobeGeo = getSharedGeometry(
          'trk:alley_corner_globe',
          () => new THREE.SphereGeometry(0.22, 10, 8)
        );
        const backZ = -(length + TRACK_WIDTH + 1.45);
        for (const side of [-1, 1] as const) {
          const cx = side * (TRACK_WIDTH / 2 + 2.8);
          const base = new THREE.Mesh(wingBaseGeo, brickMat);
          base.position.set(cx, 0.675, backZ);
          base.castShadow = true;
          base.receiveShadow = true;
          addCartoonOutline(base, 1.03);
          group.add(base);

          const cap = new THREE.Mesh(wingCapGeo, stoneCapMat);
          cap.position.set(cx, 1.42, backZ);
          addCartoonOutline(cap, 1.03);
          group.add(cap);

          const rail = new THREE.Mesh(wingRailGeo, ironMat);
          rail.position.set(cx, 2.08, backZ);
          group.add(rail);
          for (let pk = -2; pk <= 2; pk++) {
            const picket = new THREE.Mesh(wingPicketGeo, ironMat);
            picket.position.set(cx + pk * 1.1, 1.74, backZ);
            group.add(picket);
          }

          // Warm corner streetlamp framing the moonlit perpendicular alley entrance
          const lx = side * (TRACK_WIDTH / 2 + 0.65);
          const pole = new THREE.Mesh(cornerPoleGeo, ironMat);
          pole.position.set(lx, 1.65, backZ);
          group.add(pole);
          const globe = new THREE.Mesh(cornerGlobeGeo, lampGlowMat);
          globe.position.set(lx, 3.42, backZ);
          group.add(globe);
        }
      } else if (biome === 'alps') {
        const stoneBaseMat = getToonMaterial(0x64748b);
        const timberMat = getToonMaterial(0x8d5524);
        const snowCapMat = getToonMaterial(0xf0f9ff);
        const lampGlowMat = getSharedBasicMaterial({ color: 0xfff3b0 });
        const wingBaseGeo = getSharedGeometry(
          'trk:alps_junction_parapet',
          () => new THREE.BoxGeometry(5.6, 1.32, 0.9)
        );
        const wingCapGeo = getSharedGeometry(
          'trk:alps_junction_cap',
          () => new THREE.BoxGeometry(5.8, 0.22, 1.08)
        );
        const wingRailGeo = getSharedGeometry(
          'trk:alps_junction_rail',
          () => new THREE.BoxGeometry(5.4, 0.14, 0.16)
        );
        const cornerPoleGeo = getSharedGeometry(
          'trk:alps_corner_pole',
          () => new THREE.CylinderGeometry(0.10, 0.13, 3.2, 8)
        );
        const cornerGlobeGeo = getSharedGeometry(
          'trk:alps_corner_globe',
          () => new THREE.SphereGeometry(0.24, 10, 8)
        );
        const backZ = -(length + TRACK_WIDTH + 1.45);
        for (const side of [-1, 1] as const) {
          const cx = side * (TRACK_WIDTH / 2 + 2.8);
          const base = new THREE.Mesh(wingBaseGeo, stoneBaseMat);
          base.position.set(cx, 0.66, backZ);
          base.receiveShadow = true;
          addCartoonOutline(base, 1.03);
          group.add(base);

          const cap = new THREE.Mesh(wingCapGeo, snowCapMat);
          cap.position.set(cx, 1.42, backZ);
          addCartoonOutline(cap, 1.03);
          group.add(cap);

          const rail = new THREE.Mesh(wingRailGeo, timberMat);
          rail.position.set(cx, 1.98, backZ);
          group.add(rail);

          // Warm alpine chalet lantern framing the perpendicular ski road
          const lx = side * (TRACK_WIDTH / 2 + 0.65);
          const pole = new THREE.Mesh(cornerPoleGeo, timberMat);
          pole.position.set(lx, 1.6, backZ);
          group.add(pole);
          const globe = new THREE.Mesh(cornerGlobeGeo, lampGlowMat);
          globe.position.set(lx, 3.32, backZ);
          group.add(globe);
        }
      }

      // 5. Tall Cartoon Arrow Signpost mounted prominently above the tunnel wall
      signMesh = this.buildArrowSignpost(junctionKind);
      signMesh.position.set(0, 3.65, -(length + TRACK_WIDTH - 0.25));
      group.add(signMesh);
    }

    const tumbleweeds: TumbleweedProp[] = [];
    const animatedProps: AnimatedSceneryProp[] = [];

    // Decide off-road Secret Detour placement BEFORE scenery generation so ground/curbs/props carve cleanly
    let detourCutout: DetourSceneryCutout | null = null;
    const effectiveEligibleDist = Math.max(nextDetourEligibleDist, this.minNextDetourDist);
    let updatedNextDetourDist = effectiveEligibleDist;
    const isPossibleIceCreamSeg =
      biome === 'park' && (parkZone ?? 'sidewalk') === 'sidewalk' && pathDist >= 385;
    const hasIncomingLayer3ForDetour =
      layer3Carryover.remainingSkywayMeters > 0 || layer3Carryover.dropOffClearUntilS > 0;
    if (devForceDetour) {
      detourCutout = {
        side: devForceDetour.side,
        forkS: devForceDetour.forkS,
        gullyStartS: devForceDetour.forkS - DETOUR_GULLY_START_PAD,
        gullyEndS: devForceDetour.forkS + DETOUR_TRAIL_LENGTH + DETOUR_GULLY_END_PAD,
      };
    } else if (
      !slopeProfile &&
      !isFirst &&
      !isQuickTurn &&
      length >= DETOUR_MIN_SEG_LEN &&
      !hasIncomingLayer3ForDetour &&
      !isPossibleIceCreamSeg
    ) {
      const minForkS = isStraight ? 9 : 10;
      const maxForkS = isStraight
        ? length - DETOUR_TRAIL_LENGTH - DETOUR_GULLY_END_PAD - 0.5
        : length - DETOUR_TRAIL_LENGTH - DETOUR_TURN_END_CLEARANCE;
      if (maxForkS >= minForkS && pathDist + maxForkS >= effectiveEligibleDist) {
        const forkS = Math.max(minForkS, Math.min(maxForkS, effectiveEligibleDist - pathDist));
        const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
        detourCutout = {
          side,
          forkS,
          gullyStartS: forkS - DETOUR_GULLY_START_PAD,
          gullyEndS: forkS + DETOUR_TRAIL_LENGTH + DETOUR_GULLY_END_PAD,
        };
        const skipRetryGap =
          DETOUR_SKIP_RETRY_MIN_M +
          Math.floor(Math.random() * (DETOUR_SKIP_RETRY_MAX_M - DETOUR_SKIP_RETRY_MIN_M + 1));
        updatedNextDetourDist = pathDist + forkS + skipRetryGap;
      }
    }

    // 6. Biome-specific verges, fences/rails & landmark scenery
    if (biome === 'park') {
      this.buildParkScenery(
        group,
        length,
        junctionKind,
        isFirst,
        isQuickTurn,
        parkZone ?? 'sidewalk',
        animatedProps,
        detourCutout
      );
    } else if (biome === 'alley') {
      this.buildAlleyScenery(
        group,
        length,
        junctionKind,
        isFirst,
        isQuickTurn,
        detourCutout,
        isStraightContinuation
      );
    } else if (biome === 'alps') {
      this.buildAlpsScenery(
        group,
        length,
        junctionKind,
        isFirst,
        isQuickTurn,
        slopeProfile,
        isStraightContinuation,
        detourCutout
      );
    } else {
      this.buildCanyonScenery(
        group,
        length,
        junctionKind,
        isFirst,
        isQuickTurn,
        tumbleweeds,
        detourCutout
      );
    }

    const segment: TrackSegment = {
      id: this.nextSegmentId++,
      origin: origin.clone(),
      dirIndex,
      length,
      junctionKind,
      biome,
      parkZone,
      slopeProfile,
      group,
      obstacles: [],
      collectibles: [],
      lanePlatforms: [],
      skyPlatforms: [],
      layer3Skyways: [],
      trampolines: [],
      secretDetours: [],
      iceDriftStrips: [],
      tumbleweeds,
      animatedProps,
      leftBranch: null,
      rightBranch: null,
      straightBranch: null,
      isQuickTurn,
      signMesh,
    };

    if (detourCutout) {
      const detour = createSecretDetourEntrance(
        this.nextDetourId++,
        biome,
        detourCutout.side,
        detourCutout.forkS
      );
      group.add(detour.mesh);
      segment.secretDetours.push(detour);
    }

    this.segmentPathDist.set(segment.id, pathDist);
    this.segmentOrder.set(segment.id, segOrder);
    const out = this.populateGameplayItems(
      segment,
      isFirst,
      pathDist,
      isStraightContinuation,
      cloneTreatSchedule(treatSchedule),
      remainingStraightAfterSeg,
      cloneLayer3Carryover(layer3Carryover),
      updatedNextDetourDist
    );
    if (devForceDetour) {
      const clearMin = devForceDetour.forkS - 18;
      const clearMax = devForceDetour.forkS + 20;
      segment.obstacles = segment.obstacles.filter((obs) => {
        if (obs.s >= clearMin && obs.s <= clearMax) {
          segment.group.remove(obs.mesh);
          return false;
        }
        return true;
      });
    }
    this.segmentTreatSchedules.set(segment.id, out.treatSchedule);
    this.segmentLayer3State.set(segment.id, out.layer3Carryover);
    this.segmentDetourState.set(segment.id, updatedNextDetourDist);

    this.scene.add(group);
    this.segments.push(segment);
    return segment;
  }

  private buildArrowSignpost(kind: 'left' | 'right' | 'tee'): THREE.Group {
    const g = new THREE.Group();
    const poleMat = getToonMaterial(0x7c4a1d);
    const boardMat = getToonMaterial(0xffffff, { map: createSignArrowTexture(kind) });
    const frameMat = getToonMaterial(0xffd43b);

    const post = new THREE.Mesh(
      getSharedGeometry('trk:sign_post', () => new THREE.CylinderGeometry(0.11, 0.13, 1.5, 8)),
      poleMat
    );
    post.position.y = 0.2;
    addCartoonOutline(post, 1.08);
    g.add(post);

    const signBox = new THREE.Mesh(
      getSharedGeometry('trk:sign_box', () => new THREE.BoxGeometry(3.2, 1.55, 0.24)),
      [frameMat, frameMat, frameMat, frameMat, boardMat, frameMat]
    );
    signBox.position.y = 1.05;
    signBox.castShadow = true;
    addCartoonOutline(signBox, 1.04);
    g.add(signBox);

    return g;
  }

  private buildParkScenery(
    group: THREE.Group,
    length: number,
    junctionKind: JunctionKind,
    isFirst: boolean,
    isQuickTurn: boolean,
    parkZone: ParkZoneId,
    animatedProps: AnimatedSceneryProp[],
    detourCutout: DetourSceneryCutout | null = null
  ): void {
    const isStraight = junctionKind === 'straight';
    const grassWidth = isQuickTurn ? 16 : 24;
    const grassMat = getToonMaterial(0xffffff, { map: createGrassTexture() });
    const makeGrassPatch = (w: number, d: number, x: number, z: number) => {
      if (w <= 0.2 || d <= 0.2) return;
      const geo = this.createTiledBoxGeometry(
        w,
        0.24,
        d,
        Math.max(1, Math.round(w / 6)),
        Math.max(1, Math.round(d / 6))
      );
      const mesh = new THREE.Mesh(geo, grassMat);
      mesh.position.set(x, -0.22, z);
      mesh.receiveShadow = true;
      group.add(mesh);
    };

    for (const side of [-1, 1] as const) {
      if (detourCutout && detourCutout.side === side) {
        const gStart = Math.max(0, detourCutout.gullyStartS);
        const gEnd = Math.min(length, detourCutout.gullyEndS);
        // 1. Before gully (full width)
        if (gStart > 0.2) {
          makeGrassPatch(grassWidth, gStart, side * (TRACK_WIDTH / 2 + grassWidth / 2), -gStart / 2);
        }
        // 2. After gully (full width)
        const afterLen = length - gEnd;
        if (afterLen > 0.2) {
          makeGrassPatch(
            grassWidth,
            afterLen,
            side * (TRACK_WIDTH / 2 + grassWidth / 2),
            -(gEnd + afterLen / 2)
          );
        }
        // 3. Outer strip beyond DETOUR_GULLY_OUTER_X alongside the gully
        const outerStripW = TRACK_WIDTH / 2 + grassWidth - DETOUR_GULLY_OUTER_X;
        const gullyLen = gEnd - gStart;
        if (outerStripW > 0.2 && gullyLen > 0.2) {
          makeGrassPatch(
            outerStripW,
            gullyLen,
            side * (DETOUR_GULLY_OUTER_X + outerStripW / 2),
            -(gStart + gullyLen / 2)
          );
        }
      } else {
        makeGrassPatch(grassWidth, length, side * (TRACK_WIDTH / 2 + grassWidth / 2), -length / 2);
      }
    }

    if (isFirst) {
      makeGrassPatch(TRACK_WIDTH + grassWidth * 2, 18, 0, 9);
      const startDeck = new THREE.Mesh(
        getSharedGeometry('trk:park_start_deck', () => new THREE.BoxGeometry(TRACK_WIDTH, 0.24, 14)),
        getToonMaterial(0xffffff, { map: this.getDeckTexture('park', parkZone) })
      );
      startDeck.position.set(0, -0.12, 7);
      startDeck.receiveShadow = true;
      group.add(startDeck);
    }

    if (!isStraight) {
      makeGrassPatch(TRACK_WIDTH + grassWidth * 2, 18, 0, -(length + TRACK_WIDTH + 9));
    }

    const addZoneEdge = (x: number, centerZ: number, runLen: number) => {
      if (runLen < 1.2) return;
      if (parkZone === 'sidewalk') {
        this.addSidewalkCurbRun(group, x, centerZ, runLen);
      } else if (parkZone === 'fitness') {
        this.addFitnessCurbRun(group, x, centerZ, runLen);
      } else {
        this.addGrassBorderRun(group, x, centerZ, runLen);
      }
    };

    if (junctionKind === 'left') {
      makeGrassPatch(
        grassWidth,
        TRACK_WIDTH,
        TRACK_WIDTH / 2 + grassWidth / 2,
        -(length + TRACK_WIDTH / 2)
      );
      addZoneEdge(TRACK_WIDTH / 2 + 0.16, -(length + TRACK_WIDTH / 2), TRACK_WIDTH - 0.6);
    } else if (junctionKind === 'right') {
      makeGrassPatch(
        grassWidth,
        TRACK_WIDTH,
        -(TRACK_WIDTH / 2 + grassWidth / 2),
        -(length + TRACK_WIDTH / 2)
      );
      addZoneEdge(-(TRACK_WIDTH / 2 + 0.16), -(length + TRACK_WIDTH / 2), TRACK_WIDTH - 0.6);
    }

    const edgeRunLen = isFirst
      ? isStraight
        ? length + 14
        : length + 13.2
      : isStraight
        ? length
        : length - 0.8;
    const edgeCenterZ = isFirst ? -(length - 14) / 2 : -length / 2;
    for (const side of [-1, 1] as const) {
      const edgeX = side * (TRACK_WIDTH / 2 + 0.16);
      if (detourCutout && detourCutout.side === side) {
        const gapStart = Math.max(0, detourCutout.forkS - 3.6);
        const gapEnd = Math.min(edgeRunLen, detourCutout.forkS + 5.2);
        if (gapStart >= 1.2) {
          addZoneEdge(edgeX, -gapStart / 2, gapStart);
        }
        const remLen = edgeRunLen - gapEnd;
        if (remLen >= 1.2) {
          addZoneEdge(edgeX, -(gapEnd + remLen / 2), remLen);
        }
      } else {
        addZoneEdge(edgeX, edgeCenterZ, edgeRunLen);
      }
    }

    if (isFirst) {
      const peekBush = this.buildBush(1.38);
      peekBush.position.set(3.85, 0, 1.35);
      group.add(peekBush);

      const startHouseL = this.buildHouse(0xffd6a5, 0xe63946);
      startHouseL.position.set(-9.4, 0, 8.8);
      startHouseL.rotation.y = Math.PI * 0.65;
      group.add(startHouseL);

      const startHouseR = this.buildHouse(0xa0c4ff, 0xfb8500);
      startHouseR.position.set(9.8, 0, 9.6);
      startHouseR.rotation.y = -Math.PI * 0.65;
      group.add(startHouseR);

      const startTreeL = this.buildTree(1.1);
      startTreeL.position.set(-6.0, 0, 5.2);
      group.add(startTreeL);

      const startTreeR = this.buildTree(1.05);
      startTreeR.position.set(6.4, 0, 5.8);
      group.add(startTreeR);

      if (parkZone === 'sidewalk') {
        const lampL = this.buildLamppost();
        lampL.position.set(-4.35, 0, 2.5);
        group.add(lampL);
        const lampR = this.buildLamppost();
        lampR.position.set(4.35, 0, -2.5);
        group.add(lampR);
      }
    }

    const houseColors = [0xffadad, 0xffd6a5, 0xfdffb6, 0xa0c4ff, 0xcaffbf];
    const roofColors = [0xe63946, 0x3a86ff, 0xfb8500, 0x8338ec];

    let cursor = isFirst ? 11 : 9;
    let idx = 0;
    while (cursor < length - 8) {
      for (const side of [-1, 1]) {
        const z = -cursor - (side === 1 ? 3 : 0);
        if (z < -(length - 5)) continue;
        if (
          detourCutout &&
          detourCutout.side === side &&
          -z >= detourCutout.gullyStartS - 8 &&
          -z <= detourCutout.gullyEndS + 8
        ) {
          continue;
        }

        if (parkZone === 'sidewalk') {
          if ((idx + (side > 0 ? 1 : 0)) % 2 === 0) {
            const lamp = this.buildLamppost();
            lamp.position.set(side * 4.35, 0, z + 2.2);
            group.add(lamp);

            const house = this.buildHouse(
              houseColors[(this.nextSegmentId + idx + (side > 0 ? 2 : 0)) % houseColors.length],
              roofColors[(this.nextSegmentId + idx) % roofColors.length]
            );
            house.position.set(side * 10.4, 0, z);
            house.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
            group.add(house);
          } else {
            const bench = this.buildSidewalkBench(side);
            bench.position.set(side * 5.25, 0, z + 1.5);
            group.add(bench);

            const planter = this.buildFlowerPlanter(idx + (side > 0 ? 1 : 0));
            planter.position.set(side * 4.55, 0, z - 2.4);
            group.add(planter);

            const tree = this.buildTree(0.95 + ((idx * 17) % 4) * 0.1);
            tree.position.set(side * 7.6, 0, z);
            group.add(tree);
          }
        } else if (parkZone === 'meadow') {
          if ((idx + (side > 0 ? 1 : 0)) % 2 === 0) {
            const tree = this.buildTree(1.08 + ((idx * 13) % 4) * 0.12);
            tree.position.set(side * 6.4, 0, z);
            group.add(tree);

            const pine = this.buildPineTree(1.0 + (idx % 3) * 0.14);
            pine.position.set(side * 10.4, 0, z - 2.5);
            group.add(pine);
          } else {
            const picnic = this.buildPicnicSpot(idx);
            picnic.position.set(side * 8.1, 0, z);
            group.add(picnic);

            const pine = this.buildPineTree(0.92 + (idx % 2) * 0.15);
            pine.position.set(side * 6.2, 0, z + 3.2);
            group.add(pine);
          }

          const bush = this.buildBush(0.95);
          bush.position.set(side * 4.95, 0, z + 2.8);
          group.add(bush);
        } else {
          // Fitness / gym zone: outdoor gym pads + background kids safely at |x| >= 6.4
          const pad = this.buildFitnessPad();
          pad.position.set(side * 8.0, -0.09, z);
          group.add(pad);

          const equipType = (idx + (side > 0 ? 1 : 0)) % 3;
          if (equipType === 0) {
            const rig = this.buildPullUpRig();
            rig.position.set(side * 6.85, 0, z);
            group.add(rig);

            const kidProp = this.buildJumpingJacksKidProp(side, idx);
            kidProp.group.position.set(side * 8.85, 0, z + 0.6);
            group.add(kidProp.group);
            animatedProps.push({ update: (t) => kidProp.update(t) });
          } else if (equipType === 1) {
            const bench = this.buildWeightBench();
            bench.position.set(side * 6.95, 0, z);
            bench.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
            group.add(bench);

            const ropeKid = this.buildJumpRopeKidProp(side, idx);
            ropeKid.group.position.set(side * 8.8, 0, z - 0.5);
            group.add(ropeKid.group);
            animatedProps.push({ update: (t) => ropeKid.update(t) });
          } else {
            const dips = this.buildDipBarsStation();
            dips.position.set(side * 6.8, 0, z);
            group.add(dips);

            const soccerKids = this.buildSoccerPassKidsProp(side, idx);
            soccerKids.group.position.set(side * 9.0, 0, z);
            group.add(soccerKids.group);
            animatedProps.push({ update: (t) => soccerKids.update(t) });
          }

          const bgTree = this.buildTree(1.05 + (idx % 3) * 0.1);
          bgTree.position.set(side * 12.2, 0, z + 1.8);
          group.add(bgTree);
        }
      }

      if (idx % 2 === 0) {
        const cloud = this.buildCloud();
        cloud.position.set(
          (idx % 4 === 0 ? -1 : 1) * (10 + (idx % 3) * 4),
          13.5 + (idx % 3) * 1.5,
          -cursor
        );
        group.add(cloud);
      }

      cursor += 15;
      idx++;
    }

    if (!isStraight) {
      if (parkZone === 'meadow') {
        const backTreeL = this.buildTree(1.3);
        backTreeL.position.set(-6.2, 0, -(length + TRACK_WIDTH + 5.8));
        group.add(backTreeL);
        const backPineR = this.buildPineTree(1.25);
        backPineR.position.set(6.5, 0, -(length + TRACK_WIDTH + 6.4));
        group.add(backPineR);
      } else if (parkZone === 'fitness') {
        const backRig = this.buildPullUpRig();
        backRig.position.set(6.8, 0, -(length + TRACK_WIDTH + 6.5));
        group.add(backRig);
        const backTree = this.buildTree(1.25);
        backTree.position.set(-6.2, 0, -(length + TRACK_WIDTH + 5.5));
        group.add(backTree);
      } else {
        const backHouse = this.buildHouse(0xffd6a5, 0x3a86ff);
        backHouse.position.set(6.5, 0, -(length + TRACK_WIDTH + 6.5));
        group.add(backHouse);
        const backTree = this.buildTree(1.2);
        backTree.position.set(-5.8, 0, -(length + TRACK_WIDTH + 5.2));
        group.add(backTree);
      }
    }
  }

  private addSidewalkCurbRun(
    group: THREE.Group,
    x: number,
    centerZ: number,
    runLen: number
  ): void {
    const stoneMat = getToonMaterial(0xdad2c3);
    const topMat = getToonMaterial(0xeae3d5);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, runLen), stoneMat);
    curb.position.set(x, 0.09, centerZ);
    curb.receiveShadow = true;
    addCartoonOutline(curb, 1.03);
    group.add(curb);

    const jointCount = Math.max(4, Math.floor(runLen / 3.5));
    const capGeo = getSharedGeometry('trk:curb_cap', () => new THREE.BoxGeometry(0.30, 0.05, 0.14));
    for (let i = 0; i < jointCount; i++) {
      const offset = -runLen / 2 + 0.5 + (i * (runLen - 1)) / Math.max(1, jointCount - 1);
      const cap = new THREE.Mesh(capGeo, topMat);
      cap.position.set(x, 0.19, centerZ + offset);
      group.add(cap);
    }
  }

  private addGrassBorderRun(
    group: THREE.Group,
    x: number,
    centerZ: number,
    runLen: number
  ): void {
    const stoneEdgingMat = getToonMaterial(0xd8c29d);
    const edging = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, runLen), stoneEdgingMat);
    edging.position.set(x, 0.065, centerZ);
    edging.receiveShadow = true;
    addCartoonOutline(edging, 1.03);
    group.add(edging);

    const sideSign = Math.sign(x) || 1;
    const turfX = x + sideSign * 0.28;
    const turfMat = getToonMaterial(0x47b438);
    const flowerColors = [0xffd43b, 0xff85a1, 0xfff9db, 0xa5f3fc];
    const tuftCount = Math.max(5, Math.floor(runLen / 2.6));
    const flowerGeo = getSharedGeometry('trk:grass_flower', () => new THREE.SphereGeometry(0.11, 6, 5));
    for (let i = 0; i < tuftCount; i++) {
      const offset = -runLen / 2 + 0.8 + (i * (runLen - 1.6)) / Math.max(1, tuftCount - 1);
      const variant = i % 3;
      const tuftGeo = getSharedGeometry(
        `trk:grass_tuft_${variant}`,
        () => new THREE.SphereGeometry(0.42 + variant * 0.08, 8, 6)
      );
      const tuft = new THREE.Mesh(tuftGeo, turfMat);
      tuft.scale.set(1.1, 0.55, 1.25);
      tuft.position.set(turfX + (i % 2 === 0 ? 0.10 : -0.04) * sideSign, 0.12, centerZ + offset);
      addCartoonOutline(tuft, 1.07);
      group.add(tuft);

      if (i % 2 === 0) {
        const fl = new THREE.Mesh(
          flowerGeo,
          getToonMaterial(flowerColors[i % flowerColors.length])
        );
        fl.position.set(turfX + 0.06 * sideSign, 0.34, centerZ + offset + 0.3);
        group.add(fl);
      }
    }
  }

  private addFitnessCurbRun(
    group: THREE.Group,
    x: number,
    centerZ: number,
    runLen: number
  ): void {
    const cyanMat = getToonMaterial(0x38b6ff);
    const whiteMat = getToonMaterial(0xf8f9fa);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, runLen), cyanMat);
    curb.position.set(x, 0.11, centerZ);
    addCartoonOutline(curb, 1.03);
    group.add(curb);

    const postCount = Math.max(4, Math.floor(runLen / 4.2));
    const bollardGeo = getSharedGeometry(
      'trk:fitness_bollard',
      () => new THREE.CylinderGeometry(0.09, 0.11, 0.44, 8)
    );
    for (let i = 0; i < postCount; i++) {
      const offset = -runLen / 2 + 0.8 + (i * (runLen - 1.6)) / Math.max(1, postCount - 1);
      const bollard = new THREE.Mesh(bollardGeo, whiteMat);
      bollard.position.set(x, 0.22, centerZ + offset);
      bollard.castShadow = true;
      addCartoonOutline(bollard, 1.08);
      group.add(bollard);
    }
  }

  private buildLamppost(): THREE.Group {
    const g = new THREE.Group();
    const poleMat = getToonMaterial(0x252734);
    const glowMat = getSharedBasicMaterial({ color: 0xfff3a0 });
    const capMat = getToonMaterial(0xffd43b);

    const base = new THREE.Mesh(
      getSharedGeometry('trk:lamp_base', () => new THREE.CylinderGeometry(0.20, 0.26, 0.48, 8)),
      poleMat
    );
    base.position.y = 0.24;
    addCartoonOutline(base, 1.08);

    const pole = new THREE.Mesh(
      getSharedGeometry('trk:lamp_pole', () => new THREE.CylinderGeometry(0.08, 0.11, 3.4, 8)),
      poleMat
    );
    pole.position.y = 2.0;
    pole.castShadow = true;
    addCartoonOutline(pole, 1.08);

    const globe = new THREE.Mesh(
      getSharedGeometry('trk:lamp_globe', () => new THREE.SphereGeometry(0.30, 10, 8)),
      glowMat
    );
    globe.position.y = 3.85;
    addCartoonOutline(globe, 1.08);

    const cap = new THREE.Mesh(
      getSharedGeometry('trk:lamp_cap', () => new THREE.ConeGeometry(0.32, 0.24, 8)),
      capMat
    );
    cap.position.y = 4.18;
    addCartoonOutline(cap, 1.08);

    g.add(base, pole, globe, cap);
    return g;
  }

  private buildSidewalkBench(side: number): THREE.Group {
    const g = new THREE.Group();
    g.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const woodMat = getToonMaterial(0xe5a451);
    const ironMat = getToonMaterial(0x252734);

    const legGeo = getSharedGeometry('trk:bench_leg', () => new THREE.BoxGeometry(0.10, 0.65, 0.45));
    for (const sx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(legGeo, ironMat);
      leg.position.set(sx, 0.32, 0);
      addCartoonOutline(leg, 1.08);
      g.add(leg);
    }
    const seat = new THREE.Mesh(
      getSharedGeometry('trk:bench_seat', () => new THREE.BoxGeometry(1.72, 0.10, 0.46)),
      woodMat
    );
    seat.position.set(0, 0.46, 0.05);
    seat.castShadow = true;
    addCartoonOutline(seat, 1.05);
    const back = new THREE.Mesh(
      getSharedGeometry('trk:bench_back', () => new THREE.BoxGeometry(1.72, 0.42, 0.10)),
      woodMat
    );
    back.position.set(0, 0.76, -0.18);
    back.castShadow = true;
    addCartoonOutline(back, 1.05);
    g.add(seat, back);
    return g;
  }

  private buildFlowerPlanter(seed: number): THREE.Group {
    const g = new THREE.Group();
    const brickMat = getToonMaterial(0xd96a41);
    const leafMat = getToonMaterial(0x38b000);
    const flMat = getToonMaterial(seed % 2 === 0 ? 0xff85a1 : 0xffd43b);

    const box = new THREE.Mesh(
      getSharedGeometry('trk:planter_box', () => new THREE.BoxGeometry(0.92, 0.42, 1.25)),
      brickMat
    );
    box.position.y = 0.21;
    box.castShadow = true;
    addCartoonOutline(box, 1.06);
    g.add(box);

    const bushGeo = getSharedGeometry('trk:planter_bush', () => new THREE.SphereGeometry(0.28, 8, 6));
    const flGeo = getSharedGeometry('trk:planter_fl', () => new THREE.SphereGeometry(0.12, 6, 5));
    for (const fz of [-0.3, 0, 0.3]) {
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.set(0, 0.52, fz);
      addCartoonOutline(bush, 1.07);
      const fl = new THREE.Mesh(flGeo, flMat);
      fl.position.set(0.08, 0.75, fz);
      g.add(bush, fl);
    }
    return g;
  }

  private buildPineTree(scale: number): THREE.Group {
    const g = new THREE.Group();
    const trunkMat = getToonMaterial(0x8d5524);
    const pineMat = getToonMaterial(0x2b8a3e);
    const pineHiMat = getToonMaterial(0x40c057);

    const trunk = new THREE.Mesh(
      getSharedGeometry('trk:pine_trunk', () => new THREE.CylinderGeometry(0.24, 0.34, 1.8, 8)),
      trunkMat
    );
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    addCartoonOutline(trunk, 1.07);
    g.add(trunk);

    const tiers: [number, number, number, THREE.Material][] = [
      [1.45, 2.0, 2.1, pineMat],
      [1.15, 1.8, 3.15, pineHiMat],
      [0.82, 1.5, 4.1, pineMat],
    ];
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const [r, h, y, mat] = tiers[tIdx];
      const cone = new THREE.Mesh(
        getSharedGeometry(`trk:pine_tier_${tIdx}`, () => new THREE.ConeGeometry(r, h, 8)),
        mat
      );
      cone.position.y = y;
      cone.castShadow = true;
      addCartoonOutline(cone, 1.05);
      g.add(cone);
    }
    g.scale.setScalar(scale);
    return g;
  }

  private buildPicnicSpot(seed: number): THREE.Group {
    const g = new THREE.Group();
    const clothMat = getToonMaterial(seed % 2 === 0 ? 0xff595e : 0x38b6ff);
    const creamMat = getToonMaterial(0xfff8e7);
    const basketMat = getToonMaterial(0xd99342);

    const blanket = new THREE.Mesh(
      getSharedGeometry('trk:picnic_blanket', () => new THREE.BoxGeometry(2.4, 0.04, 2.4)),
      clothMat
    );
    blanket.position.y = 0.02;
    addCartoonOutline(blanket, 1.03);
    const inner = new THREE.Mesh(
      getSharedGeometry('trk:picnic_inner', () => new THREE.BoxGeometry(1.5, 0.05, 1.5)),
      creamMat
    );
    inner.position.y = 0.025;
    const basket = new THREE.Mesh(
      getSharedGeometry('trk:picnic_basket', () => new THREE.BoxGeometry(0.68, 0.42, 0.52)),
      basketMat
    );
    basket.position.set(0.2, 0.25, -0.1);
    basket.castShadow = true;
    addCartoonOutline(basket, 1.06);
    g.add(blanket, inner, basket);
    return g;
  }

  private buildFitnessPad(): THREE.Mesh {
    const padMat = getToonMaterial(0x4a6fa5);
    const pad = new THREE.Mesh(
      getSharedGeometry('trk:fitness_pad', () => new THREE.BoxGeometry(6.4, 0.14, 7.8)),
      padMat
    );
    pad.receiveShadow = true;
    addCartoonOutline(pad, 1.02);
    return pad;
  }

  private buildPullUpRig(): THREE.Group {
    const g = new THREE.Group();
    const tealMat = getToonMaterial(0x00b4d8);
    const barMat = getToonMaterial(0xffd43b);

    const postGeo = getSharedGeometry(
      'trk:pullup_post',
      () => new THREE.CylinderGeometry(0.08, 0.09, 2.7, 8)
    );
    for (const [px, pz] of [
      [-1.0, -1.0],
      [1.0, -1.0],
      [-1.0, 1.0],
      [1.0, 1.0],
    ]) {
      const post = new THREE.Mesh(postGeo, tealMat);
      post.position.set(px, 1.35, pz);
      post.castShadow = true;
      addCartoonOutline(post, 1.08);
      g.add(post);
    }

    const sideBarGeo = getSharedGeometry(
      'trk:pullup_side',
      () => new THREE.CylinderGeometry(0.06, 0.06, 2.08, 8)
    );
    for (const sx of [-1.0, 1.0]) {
      const sideBar = new THREE.Mesh(sideBarGeo, tealMat);
      sideBar.rotation.x = Math.PI / 2;
      sideBar.position.set(sx, 2.65, 0);
      addCartoonOutline(sideBar, 1.08);
      g.add(sideBar);
    }

    const rungGeo = getSharedGeometry(
      'trk:pullup_rung',
      () => new THREE.CylinderGeometry(0.055, 0.055, 2.06, 8)
    );
    for (const bz of [-0.9, -0.3, 0.3, 0.9]) {
      const rung = new THREE.Mesh(rungGeo, barMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 2.65, bz);
      addCartoonOutline(rung, 1.08);
      g.add(rung);
    }
    return g;
  }

  private buildWeightBench(): THREE.Group {
    const g = new THREE.Group();
    const frameMat = getToonMaterial(0x252734);
    const padMat = getToonMaterial(0xe63946);
    const chromeMat = getToonMaterial(0xdbe4ee);

    const seat = new THREE.Mesh(
      getSharedGeometry('trk:wbench_seat', () => new THREE.BoxGeometry(0.55, 0.16, 1.5)),
      padMat
    );
    seat.position.set(0, 0.48, 0);
    seat.castShadow = true;
    addCartoonOutline(seat, 1.06);
    g.add(seat);

    const uprightGeo = getSharedGeometry(
      'trk:wbench_upright',
      () => new THREE.BoxGeometry(0.10, 1.15, 0.12)
    );
    for (const sx of [-0.45, 0.45]) {
      const upright = new THREE.Mesh(uprightGeo, frameMat);
      upright.position.set(sx, 0.58, -0.52);
      upright.castShadow = true;
      addCartoonOutline(upright, 1.08);
      g.add(upright);
    }

    const bar = new THREE.Mesh(
      getSharedGeometry('trk:wbench_bar', () => new THREE.CylinderGeometry(0.04, 0.04, 1.75, 8)),
      chromeMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.12, -0.52);
    g.add(bar);

    const plateGeo = getSharedGeometry(
      'trk:wbench_plate',
      () => new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12)
    );
    for (const px of [-0.78, 0.78]) {
      const plate = new THREE.Mesh(plateGeo, padMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(px, 1.12, -0.52);
      addCartoonOutline(plate, 1.08);
      g.add(plate);
    }
    return g;
  }

  private buildDipBarsStation(): THREE.Group {
    const g = new THREE.Group();
    const frameMat = getToonMaterial(0x00b4d8);
    const barMat = getToonMaterial(0xffd43b);

    const postGeo = getSharedGeometry(
      'trk:dip_post',
      () => new THREE.CylinderGeometry(0.07, 0.08, 1.25, 8)
    );
    const railGeo = getSharedGeometry(
      'trk:dip_rail',
      () => new THREE.CylinderGeometry(0.07, 0.07, 1.82, 8)
    );
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.85, 0.85]) {
        const post = new THREE.Mesh(postGeo, frameMat);
        post.position.set(sx, 0.625, sz);
        post.castShadow = true;
        addCartoonOutline(post, 1.08);
        g.add(post);
      }
      const rail = new THREE.Mesh(railGeo, barMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 1.26, 0);
      addCartoonOutline(rail, 1.08);
      g.add(rail);
    }
    return g;
  }

  private buildCartoonKidMesh(shirtHex: number, capHex: number): {
    root: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
  } {
    const root = new THREE.Group();
    const skinMat = getToonMaterial(0xffcca3);
    const shirtMat = getToonMaterial(shirtHex);
    const shortMat = getToonMaterial(0x3a4776);
    const capMat = getToonMaterial(capHex);

    const torso = new THREE.Mesh(
      getSharedGeometry('trk:kid_torso', () => new THREE.BoxGeometry(0.42, 0.48, 0.26)),
      shirtMat
    );
    torso.position.y = 0.88;
    torso.castShadow = true;
    addCartoonOutline(torso, 1.06);

    const shorts = new THREE.Mesh(
      getSharedGeometry('trk:kid_shorts', () => new THREE.BoxGeometry(0.40, 0.24, 0.26)),
      shortMat
    );
    shorts.position.y = 0.54;
    addCartoonOutline(shorts, 1.06);

    const head = new THREE.Mesh(
      getSharedGeometry('trk:kid_head', () => new THREE.SphereGeometry(0.22, 10, 8)),
      skinMat
    );
    head.position.y = 1.32;
    head.castShadow = true;
    addCartoonOutline(head, 1.07);

    const cap = new THREE.Mesh(
      getSharedGeometry(
        'trk:kid_cap',
        () => new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)
      ),
      capMat
    );
    cap.position.y = 1.37;
    addCartoonOutline(cap, 1.07);

    const makeLimb = (x: number, y: number, w: number, h: number, mat: THREE.Material) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, 0);
      const limb = new THREE.Mesh(
        getSharedGeometry(`trk:kid_limb_${w}_${h}`, () => new THREE.BoxGeometry(w, h, w)),
        mat
      );
      limb.position.y = -h / 2;
      limb.castShadow = true;
      addCartoonOutline(limb, 1.09);
      pivot.add(limb);
      return pivot;
    };

    const leftArm = makeLimb(-0.28, 1.06, 0.12, 0.42, skinMat);
    const rightArm = makeLimb(0.28, 1.06, 0.12, 0.42, skinMat);
    const leftLeg = makeLimb(-0.13, 0.46, 0.14, 0.44, skinMat);
    const rightLeg = makeLimb(0.13, 0.46, 0.14, 0.44, skinMat);

    root.add(torso, shorts, head, cap, leftArm, rightArm, leftLeg, rightLeg);
    return { root, leftArm, rightArm, leftLeg, rightLeg };
  }

  private buildJumpingJacksKidProp(side: number, seed: number): {
    group: THREE.Group;
    update: (time: number) => void;
  } {
    const g = new THREE.Group();
    g.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const kid = this.buildCartoonKidMesh(0xff922b, 0x38b6ff);
    g.add(kid.root);
    const phase = seed * 1.1 + side;

    return {
      group: g,
      update: (time: number) => {
        const s = Math.abs(Math.sin(time * 4.5 + phase));
        kid.root.position.y = s * 0.24;
        kid.leftArm.rotation.z = -0.25 - s * 2.1;
        kid.rightArm.rotation.z = 0.25 + s * 2.1;
        kid.leftLeg.rotation.z = -s * 0.35;
        kid.rightLeg.rotation.z = s * 0.35;
      },
    };
  }

  private buildJumpRopeKidProp(side: number, seed: number): {
    group: THREE.Group;
    update: (time: number) => void;
  } {
    const g = new THREE.Group();
    g.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const kid = this.buildCartoonKidMesh(0x70e000, 0xe63946);
    g.add(kid.root);

    const ropePivot = new THREE.Group();
    ropePivot.position.y = 0.88;
    const ropeMat = getToonMaterial(0xffd43b);
    const rope = new THREE.Mesh(
      getSharedGeometry('trk:kid_rope', () => new THREE.TorusGeometry(0.84, 0.032, 6, 16, Math.PI * 1.3)),
      ropeMat
    );
    rope.rotation.z = -Math.PI * 0.15;
    rope.rotation.y = Math.PI / 2;
    ropePivot.add(rope);
    g.add(ropePivot);

    const phase = seed * 1.4;
    return {
      group: g,
      update: (time: number) => {
        const angle = time * 5.8 + phase;
        ropePivot.rotation.x = angle;
        kid.root.position.y = Math.max(0, Math.sin(angle)) * 0.28;
        kid.leftArm.rotation.z = -0.55;
        kid.rightArm.rotation.z = 0.55;
      },
    };
  }

  private buildSoccerPassKidsProp(_side: number, seed: number): {
    group: THREE.Group;
    update: (time: number) => void;
  } {
    const g = new THREE.Group();
    const kidA = this.buildCartoonKidMesh(0x38b6ff, 0xffd43b);
    kidA.root.position.set(0, 0, -1.65);
    const kidB = this.buildCartoonKidMesh(0xff595e, 0x70e000);
    kidB.root.position.set(0, 0, 1.65);
    kidB.root.rotation.y = Math.PI;
    g.add(kidA.root, kidB.root);

    const ballMat = getToonMaterial(0xffffff);
    const stripeMat = getToonMaterial(0x161221);
    const ball = new THREE.Mesh(
      getSharedGeometry('trk:soccer_ball', () => new THREE.SphereGeometry(0.24, 10, 8)),
      ballMat
    );
    ball.castShadow = true;
    addCartoonOutline(ball, 1.08);
    const band = new THREE.Mesh(
      getSharedGeometry('trk:soccer_band', () => new THREE.TorusGeometry(0.22, 0.045, 5, 10)),
      stripeMat
    );
    ball.add(band);
    g.add(ball);

    const phase = seed * 0.9;
    return {
      group: g,
      update: (time: number) => {
        const p = (Math.sin(time * 2.4 + phase) + 1) * 0.5;
        ball.position.z = -1.2 + p * 2.4;
        ball.position.y = 0.24 + Math.sin(p * Math.PI) * 0.72;
        ball.rotation.x += 0.08;
        kidA.rightLeg.rotation.x = Math.max(0, -Math.sin(time * 2.4 + phase)) * 0.65;
        kidB.rightLeg.rotation.x = Math.max(0, Math.sin(time * 2.4 + phase)) * 0.65;
      },
    };
  }

  private buildCanyonScenery(
    group: THREE.Group,
    length: number,
    junctionKind: JunctionKind,
    isFirst: boolean,
    isQuickTurn: boolean,
    tumbleweeds: TumbleweedProp[],
    detourCutout: DetourSceneryCutout | null = null
  ): void {
    const isStraight = junctionKind === 'straight';
    const desertWidth = isQuickTurn ? 18 : 34;
    const sandMat = getToonMaterial(0xffffff, { map: createDesertSandTexture() });

    const makeSandPatch = (w: number, d: number, x: number, z: number) => {
      if (w <= 0.2 || d <= 0.2) return;
      const geo = this.createTiledBoxGeometry(
        w,
        0.24,
        d,
        Math.max(1, Math.round(w / 8)),
        Math.max(1, Math.round(d / 8))
      );
      const mesh = new THREE.Mesh(geo, sandMat);
      mesh.position.set(x, -0.22, z);
      mesh.receiveShadow = true;
      group.add(mesh);
    };

    for (const side of [-1, 1] as const) {
      if (detourCutout && detourCutout.side === side) {
        const gStart = Math.max(0, detourCutout.gullyStartS);
        const gEnd = Math.min(length, detourCutout.gullyEndS);
        if (gStart > 0.2) {
          makeSandPatch(desertWidth, gStart, side * (TRACK_WIDTH / 2 + desertWidth / 2), -gStart / 2);
        }
        const afterLen = length - gEnd;
        if (afterLen > 0.2) {
          makeSandPatch(
            desertWidth,
            afterLen,
            side * (TRACK_WIDTH / 2 + desertWidth / 2),
            -(gEnd + afterLen / 2)
          );
        }
        const outerStripW = TRACK_WIDTH / 2 + desertWidth - DETOUR_GULLY_OUTER_X;
        const gullyLen = gEnd - gStart;
        if (outerStripW > 0.2 && gullyLen > 0.2) {
          makeSandPatch(
            outerStripW,
            gullyLen,
            side * (DETOUR_GULLY_OUTER_X + outerStripW / 2),
            -(gStart + gullyLen / 2)
          );
        }
      } else {
        makeSandPatch(desertWidth, length, side * (TRACK_WIDTH / 2 + desertWidth / 2), -length / 2);
      }
    }

    if (isFirst) {
      makeSandPatch(TRACK_WIDTH + desertWidth * 2, 18, 0, 9);
      const startRoad = new THREE.Mesh(
        getSharedGeometry('trk:canyon_start_road', () => new THREE.BoxGeometry(TRACK_WIDTH, 0.24, 14)),
        getToonMaterial(0xffffff, { map: createDesertRoadTexture() })
      );
      startRoad.position.set(0, -0.12, 7);
      startRoad.receiveShadow = true;
      group.add(startRoad);
    }

    if (!isStraight) {
      makeSandPatch(TRACK_WIDTH + desertWidth * 2, 18, 0, -(length + TRACK_WIDTH + 9));
    }

    if (junctionKind === 'left') {
      makeSandPatch(
        desertWidth,
        TRACK_WIDTH,
        TRACK_WIDTH / 2 + desertWidth / 2,
        -(length + TRACK_WIDTH / 2)
      );
      this.addCanyonGuardrailRun(
        group,
        TRACK_WIDTH / 2 + 0.15,
        -(length + TRACK_WIDTH / 2),
        TRACK_WIDTH - 0.6
      );
    } else if (junctionKind === 'right') {
      makeSandPatch(
        desertWidth,
        TRACK_WIDTH,
        -(TRACK_WIDTH / 2 + desertWidth / 2),
        -(length + TRACK_WIDTH / 2)
      );
      this.addCanyonGuardrailRun(
        group,
        -(TRACK_WIDTH / 2 + 0.15),
        -(length + TRACK_WIDTH / 2),
        TRACK_WIDTH - 0.6
      );
    }

    // Low rustic desert highway timber guardrails (with open gap for Secret Detour fork)
    const railRunLen = isFirst
      ? isStraight
        ? length + 14
        : length + 13.2
      : isStraight
        ? length
        : length - 0.8;
    const railCenterZ = isFirst ? -(length - 14) / 2 : -length / 2;
    for (const side of [-1, 1] as const) {
      const railX = side * (TRACK_WIDTH / 2 + 0.15);
      if (detourCutout && detourCutout.side === side) {
        const gapStart = Math.max(0, detourCutout.forkS - 3.6);
        const gapEnd = Math.min(railRunLen, detourCutout.forkS + 5.2);
        if (gapStart >= 1.2) {
          this.addCanyonGuardrailRun(group, railX, -gapStart / 2, gapStart);
        }
        const remLen = railRunLen - gapEnd;
        if (remLen >= 1.2) {
          this.addCanyonGuardrailRun(group, railX, -(gapEnd + remLen / 2), remLen);
        }
      } else {
        this.addCanyonGuardrailRun(group, railX, railCenterZ, railRunLen);
      }
    }

    // Dogcatcher peek boulder & desert scrub + dramatic canyon framing on segment 0
    if (isFirst) {
      const peekScrub = this.buildDesertScrub(1.45);
      peekScrub.position.set(3.85, 0, 1.35);
      group.add(peekScrub);

      const startMesaL = this.buildMesaPillar(13.5, 5.2, true);
      startMesaL.position.set(-10.5, 0, 6.2);
      group.add(startMesaL);

      const startMesaR = this.buildMesaPillar(11.5, 4.6, false);
      startMesaR.position.set(11.2, 0, 7.6);
      group.add(startMesaR);

      const startCactus = this.buildSaguaroCactus(1.15);
      startCactus.position.set(-5.6, 0, 4.5);
      group.add(startCactus);
    }

    // Rolling visual tumbleweeds drifting across sandy desert plains
    const twCount = isFirst ? 4 : isQuickTurn ? 1 : 3;
    for (let i = 0; i < twCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX =
        isFirst && i === 0 ? -7.2 : side * (7.2 + (i % 3) * 2.4);
      const baseZ =
        isFirst && i === 0
          ? -11
          : -(14 + ((i + 0.5) / twCount) * Math.max(20, length - 24));
      if (
        detourCutout &&
        detourCutout.side === side &&
        -baseZ >= detourCutout.gullyStartS - 8 &&
        -baseZ <= detourCutout.gullyEndS + 8
      ) {
        continue;
      }
      const twMesh = this.buildTumbleweed();
      twMesh.scale.setScalar(1.15);
      twMesh.position.set(baseX, 0.54, baseZ);
      group.add(twMesh);
      tumbleweeds.push({
        mesh: twMesh,
        baseX,
        baseZ,
        dir: side === -1 ? 1 : -1,
        speed: 1.05 + (i % 3) * 0.28,
        range: 2.1 + (i % 2) * 0.85,
        phase: i * 1.7 + length * 0.1,
      });
    }

    // Road Runner inspired towering red-rock mesas, balanced capstones, overhang anvil cliffs & saguaro cacti!
    let cursor = isFirst ? 14 : 10;
    let idx = 0;
    const endMargin = isQuickTurn ? 9 : 8;
    while (cursor < length - endMargin) {
      for (const side of [-1, 1]) {
        const z = -cursor - (side === 1 ? 4 : 0);
        if (z < -(length - 5)) continue;
        if (
          detourCutout &&
          detourCutout.side === side &&
          -z >= detourCutout.gullyStartS - 8 &&
          -z <= detourCutout.gullyEndS + 8
        ) {
          continue;
        }

        if ((idx + (side > 0 ? 1 : 0)) % 3 === 0) {
          // Overhanging red cliff with ACME anvil perched on top (image_3.png!)
          const cliff = this.buildOverhangCliffWithAnvil(side);
          cliff.position.set(side * (isQuickTurn ? 11.4 : 12.2), 0, z);
          group.add(cliff);
        } else {
          // Towering red-rock sandstone mesa / balanced spire (image_2.png!)
          const balanced = idx % 2 === 1;
          const height = 10 + ((idx * 3 + (side > 0 ? 2 : 0)) % 8);
          const mesa = this.buildMesaPillar(height, 4.4 + (idx % 2) * 1.4, balanced);
          const mesaX = isQuickTurn ? 10.5 + (idx % 2) * 2.0 : 10.5 + (idx % 3) * 3.2;
          mesa.position.set(side * mesaX, 0, z);
          group.add(mesa);
        }

        // Foreground saguaro cactus & desert scrub along road edge
        if ((idx + (side > 0 ? 1 : 0)) % 2 === 0) {
          const cactus = this.buildSaguaroCactus(0.95 + (idx % 3) * 0.14);
          cactus.position.set(side * 5.8, 0, z + 2.5);
          cactus.rotation.y = side * 0.4;
          group.add(cactus);
        } else {
          const boulder = this.buildDesertBoulder(0.85 + (idx % 3) * 0.25);
          boulder.position.set(side * 5.4, 0, z + 2.2);
          group.add(boulder);
        }

        const scrub = this.buildDesertScrub(0.9);
        scrub.position.set(side * 4.8, 0, z - 2.4);
        group.add(scrub);
      }

      cursor += 19;
      idx++;
    }

    // Towering distant mesas behind the painted canyon tunnel wall
    if (!isStraight) {
      const backMesaL = this.buildMesaPillar(16, 6.2, true);
      backMesaL.position.set(-9.5, 0, -(length + TRACK_WIDTH + 9));
      group.add(backMesaL);

      const backMesaR = this.buildMesaPillar(13, 5.4, false);
      backMesaR.position.set(9.8, 0, -(length + TRACK_WIDTH + 8.2));
      group.add(backMesaR);
    }
  }

  private buildAlleyScenery(
    group: THREE.Group,
    length: number,
    junctionKind: JunctionKind,
    isFirst: boolean,
    isQuickTurn: boolean,
    detourCutout: DetourSceneryCutout | null = null,
    isStraightContinuation = false
  ): void {
    const isStraight = junctionKind === 'straight';
    const unitBoxGeo = getSharedGeometry('alley:unit_box', () => new THREE.BoxGeometry(1, 1, 1));
    const sidewalkMat = getToonMaterial(0x64748b);
    const curbMat = getToonMaterial(0xdbe4ee);
    const brickMat = getToonMaterial(0xffffff, { map: createAlleyBrickTexture() });
    const stoneTrimMat = getToonMaterial(0xb4bccf);
    const apronMat = getToonMaterial(0x3a4268);
    const altWallMats = [
      getToonMaterial(0x6c5b7b),
      getToonMaterial(0x526384),
      getToonMaterial(0x7c5454),
      brickMat,
    ];
    const windowGlowMat = getSharedBasicMaterial({ color: 0xffd166 });
    const windowDimMat = getSharedBasicMaterial({ color: 0x3b486b });
    const ironMat = getToonMaterial(0x283044);
    const lampGlowMat = getSharedBasicMaterial({ color: 0xfff3b0 });
    const lampPoolMat = getSharedBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const crateMat = getToonMaterial(0xb47840);
    const binMat = getToonMaterial(0x94a3b8);

    const lampPoleGeo = getSharedGeometry(
      'alley:lamp_pole',
      () => new THREE.CylinderGeometry(0.085, 0.12, 4.4, 8)
    );
    const lampArmGeo = getSharedGeometry('alley:lamp_arm', () => new THREE.BoxGeometry(1.1, 0.10, 0.10));
    const lampGlobeGeo = getSharedGeometry('alley:lamp_globe', () => new THREE.SphereGeometry(0.24, 10, 8));
    const lampPoolGeo = getSharedGeometry('alley:lamp_pool', () => new THREE.CircleGeometry(2.1, 16));
    const winGeo = getSharedGeometry('alley:window', () => new THREE.BoxGeometry(0.10, 1.35, 1.05));
    const railGeo = getSharedGeometry('alley:escape_rail', () => new THREE.BoxGeometry(0.55, 0.12, 2.2));
    const stoopBinGeo = getSharedGeometry(
      'alley:stoop_bin',
      () => new THREE.CylinderGeometry(0.32, 0.34, 0.78, 10)
    );

    const walkW = 3.2;
    const totalLen = isFirst ? length + 14 : length;
    const centerZ = isFirst ? -(length - 14) / 2 : -length / 2;

    const addWalkRun = (side: -1 | 1, runCenterZ: number, runLen: number) => {
      if (runLen < 0.2) return;
      const walk = new THREE.Mesh(unitBoxGeo, sidewalkMat);
      walk.position.set(side * (TRACK_WIDTH / 2 + walkW / 2), -0.02, runCenterZ);
      walk.scale.set(walkW, 0.28, runLen);
      walk.receiveShadow = true;
      group.add(walk);

      const curb = new THREE.Mesh(unitBoxGeo, curbMat);
      curb.position.set(side * (TRACK_WIDTH / 2 + 0.14), 0.10, runCenterZ);
      curb.scale.set(0.28, 0.20, runLen);
      group.add(curb);
    };

    // Raised slate sidewalks + bright pale curbs framing the 3 cobblestone lanes
    for (const side of [-1, 1] as const) {
      if (detourCutout && detourCutout.side === side) {
        const gStart = Math.max(0, detourCutout.gullyStartS);
        const gEnd = Math.min(length, detourCutout.gullyEndS);
        const walkStart = isFirst ? -14 : 0;
        const beforeLen = gStart - walkStart;
        if (beforeLen > 0.2) {
          addWalkRun(side, -(walkStart + beforeLen / 2), beforeLen);
        }
        const afterLen = length - gEnd;
        if (afterLen > 0.2) {
          addWalkRun(side, -(gEnd + afterLen / 2), afterLen);
        }
      } else {
        addWalkRun(side, centerZ, totalLen);
      }
    }

    if (isFirst) {
      const startCobble = new THREE.Mesh(
        getSharedGeometry('trk:alley_start_road', () => new THREE.BoxGeometry(TRACK_WIDTH, 0.24, 14)),
        getToonMaterial(0xffffff, { map: createAlleyCobbleTexture() })
      );
      startCobble.position.set(0, -0.12, 7);
      startCobble.receiveShadow = true;
      group.add(startCobble);
    }

    // Outer twilight apron ground so turning views never expose void
    const apronW = isQuickTurn ? 16 : 26;
    const apronInnerX = TRACK_WIDTH / 2 + walkW;
    const apronOuterX = apronInnerX + apronW;
    const apronLen = totalLen + (isStraight ? 0 : 14);
    const apronCenterZ = isStraight ? centerZ : centerZ - 7;
    const makeApronPatch = (w: number, l: number, x: number, z: number) => {
      if (w < 0.2 || l < 0.2) return;
      const apron = new THREE.Mesh(unitBoxGeo, apronMat);
      apron.position.set(x, -0.16, z);
      apron.scale.set(w, 0.22, l);
      group.add(apron);
    };

    for (const side of [-1, 1] as const) {
      if (detourCutout && detourCutout.side === side) {
        const gStart = Math.max(0, detourCutout.gullyStartS);
        const gEnd = Math.min(length, detourCutout.gullyEndS);
        const startS = isFirst ? -14 : 0;
        const endS = isStraight ? length : length + 14;
        const beforeLen = gStart - startS;
        if (beforeLen > 0.2) {
          makeApronPatch(
            apronW,
            beforeLen,
            side * (apronInnerX + apronW / 2),
            -(startS + beforeLen / 2)
          );
        }
        const afterLen = endS - gEnd;
        if (afterLen > 0.2) {
          makeApronPatch(
            apronW,
            afterLen,
            side * (apronInnerX + apronW / 2),
            -(gEnd + afterLen / 2)
          );
        }
        const outerStripW = apronOuterX - DETOUR_GULLY_OUTER_X;
        const gullyLen = gEnd - gStart;
        if (outerStripW > 0.2 && gullyLen > 0.2) {
          makeApronPatch(
            outerStripW,
            gullyLen,
            side * (DETOUR_GULLY_OUTER_X + outerStripW / 2),
            -(gStart + gullyLen / 2)
          );
        }
      } else {
        makeApronPatch(apronW, apronLen, side * (apronInnerX + apronW / 2), apronCenterZ);
      }
    }

    // Helper: low wrought-iron courtyard railing along corner setback zones (never blocks camera!)
    const addCornerSetbackRail = (side: -1 | 1, startS: number, endS: number) => {
      const span = endS - startS;
      if (span < 1.5) return;
      const midZ = -(startS + endS) * 0.5;
      const rx = side * (TRACK_WIDTH / 2 + walkW - 0.15);
      const lowBase = new THREE.Mesh(unitBoxGeo, brickMat);
      lowBase.position.set(rx, 0.34, midZ);
      lowBase.scale.set(0.32, 0.68, span);
      group.add(lowBase);
      const lowCap = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
      lowCap.position.set(rx, 0.72, midZ);
      lowCap.scale.set(0.42, 0.12, span + 0.1);
      group.add(lowCap);
      const topRail = new THREE.Mesh(unitBoxGeo, ironMat);
      topRail.position.set(rx, 1.18, midZ);
      topRail.scale.set(0.10, 0.08, span);
      group.add(topRail);
      const postCount = Math.max(2, Math.floor(span / 2.2));
      for (let p = 0; p <= postCount; p++) {
        const pz = -(startS + (p * span) / postCount);
        const post = new THREE.Mesh(unitBoxGeo, ironMat);
        post.position.set(rx, 0.96, pz);
        post.scale.set(0.10, 0.48, 0.10);
        group.add(post);
      }
    };

    // Determine turning vs dead sides so buildings pull >=11.5m back from corners
    const turnLeftOpen = junctionKind === 'left' || junctionKind === 'tee';
    const turnRightOpen = junctionKind === 'right' || junctionKind === 'tee';
    const startSetback = !isFirst && !isStraightContinuation ? 11.5 : 5;
    if (startSetback > 5 && length > startSetback) {
      addCornerSetbackRail(-1, 0, Math.min(length, startSetback - 0.5));
      addCornerSetbackRail(1, 0, Math.min(length, startSetback - 0.5));
    }

    // Side brownstone apartment buildings with glowing golden windows, cornices & fire escapes
    const step = 12;
    let bIdx = 0;
    for (let cursor = startSetback; cursor < length - 4; cursor += step) {
      const segZ = -cursor - step * 0.5;
      const bLen = Math.min(step - 1.2, Math.max(4, length - cursor - 1.0));
      if (bLen < 4) break;
      const bEndS = cursor + bLen;

      for (const side of [-1, 1] as const) {
        const isTurningSide = side < 0 ? turnLeftOpen : turnRightOpen;
        const endSetbackLimit = isTurningSide ? length - 11.5 : length - 4.0;
        if (bEndS > endSetbackLimit) {
          continue;
        }
        if (
          detourCutout &&
          detourCutout.side === side &&
          cursor + step >= detourCutout.gullyStartS - 8 &&
          cursor <= detourCutout.gullyEndS + 8
        ) {
          continue;
        }
        const bHeight = 8.4 + ((bIdx * 3 + (side > 0 ? 2 : 0)) % 5) * 1.4;
        const bWidth = 4.6;
        const bX = side * (TRACK_WIDTH / 2 + walkW + 1.65 + (bIdx % 2) * 0.45);
        const wallMat = altWallMats[(bIdx + (side > 0 ? 1 : 0)) % altWallMats.length];

        const building = new THREE.Mesh(unitBoxGeo, wallMat);
        building.name = 'alley_brownstone';
        building.position.set(bX, bHeight / 2 - 0.1, segZ);
        building.scale.set(bWidth, bHeight, bLen);
        building.castShadow = false;
        building.receiveShadow = true;
        addCartoonOutline(building, 1.02);
        group.add(building);

        // Pale stone cornice trim along rooftop edge
        const cornice = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
        cornice.position.set(bX, bHeight + 0.12, segZ);
        cornice.scale.set(bWidth + 0.35, 0.42, bLen + 0.30);
        group.add(cornice);

        // Glowing golden apartment windows facing the alley
        const faceX = bX - side * (bWidth / 2 + 0.04);
        const cols = bLen >= 8 ? 3 : 2;
        const rows = bHeight >= 11 ? 3 : 2;
        for (let r = 0; r < rows; r++) {
          const wy = 2.6 + r * 2.85;
          for (let c = 0; c < cols; c++) {
            const wz = segZ + (c - (cols - 1) / 2) * 2.75;
            const lit = (bIdx + r + c + (side > 0 ? 1 : 0)) % 3 !== 0;
            const win = new THREE.Mesh(winGeo, lit ? windowGlowMat : windowDimMat);
            win.position.set(faceX, wy, wz);
            group.add(win);
          }
        }

        // Occasional wrought-iron fire escape balcony ledge
        if ((bIdx + (side > 0 ? 1 : 0)) % 2 === 0 && !isQuickTurn) {
          const esc = new THREE.Mesh(railGeo, ironMat);
          esc.position.set(faceX - side * 0.28, 3.85, segZ);
          group.add(esc);
          const esc2 = new THREE.Mesh(railGeo, ironMat);
          esc2.position.set(faceX - side * 0.28, 6.70, segZ);
          group.add(esc2);
        }

        // Wrought-iron streetlamp alternating along curb with soft golden pool on cobblestones
        if (bIdx % 2 === (side > 0 ? 0 : 1)) {
          const lx = side * (TRACK_WIDTH / 2 + 0.78);
          const lz = -cursor - 2.0;

          const pole = new THREE.Mesh(lampPoleGeo, ironMat);
          pole.position.set(lx, 2.2, lz);
          group.add(pole);

          const arm = new THREE.Mesh(lampArmGeo, ironMat);
          arm.position.set(lx - side * 0.48, 4.32, lz);
          group.add(arm);

          const globe = new THREE.Mesh(lampGlobeGeo, lampGlowMat);
          globe.position.set(lx - side * 0.94, 4.18, lz);
          group.add(globe);

          const pool = new THREE.Mesh(lampPoolGeo, lampPoolMat);
          pool.rotation.x = -Math.PI / 2;
          pool.position.set(lx - side * 1.15, 0.032, lz);
          group.add(pool);
        } else if (!isQuickTurn) {
          // Sidewalk stoop crates & metal bins safely off the road lanes
          const sx = side * (TRACK_WIDTH / 2 + 1.95);
          const sz = segZ + 1.2;
          const prop =
            bIdx % 3 === 0
              ? new THREE.Mesh(stoopBinGeo, binMat)
              : new THREE.Mesh(unitBoxGeo, crateMat);
          if (bIdx % 3 === 0) {
            prop.position.set(sx, 0.48, sz);
          } else {
            prop.position.set(sx, 0.46, sz);
            prop.scale.set(0.75, 0.72, 0.75);
          }
          addCartoonOutline(prop, 1.07);
          group.add(prop);
        }
      }

      bIdx++;
    }

    // Low wrought-iron courtyard rails along turning-side end setbacks (clear sightlines!)
    if (!isStraight) {
      if (turnLeftOpen) {
        addCornerSetbackRail(-1, Math.max(startSetback, length - 11.5), length);
      }
      if (turnRightOpen) {
        addCornerSetbackRail(1, Math.max(startSetback, length - 11.5), length);
      }
    }

    // Close off the NON-turning dead side of single-direction Alley intersections (ZERO hollow void!)
    // Placed at |x|=9.2 (strictly outside chase camera pullback even at 360x740 + Layer 3/Glide!)
    if (junctionKind === 'left' || junctionKind === 'right') {
      const deadSide: -1 | 1 = junctionKind === 'left' ? 1 : -1;
      const plazaInnerX = TRACK_WIDTH / 2;
      const plazaOuterX = 9.4;
      const plazaW = plazaOuterX - plazaInnerX;
      const plazaStartZ = -(length - 0.5);
      const plazaEndZ = -(length + TRACK_WIDTH + 1.8);
      const plazaLen = Math.abs(plazaEndZ - plazaStartZ);
      const plazaMidZ = (plazaStartZ + plazaEndZ) * 0.5;

      // Flush slate courtyard floor sealing the entire dead side beside the crosswalk
      const plaza = new THREE.Mesh(unitBoxGeo, sidewalkMat);
      plaza.name = 'alley_dead_side_plaza';
      plaza.position.set(deadSide * (plazaInnerX + plazaW / 2), -0.02, plazaMidZ);
      plaza.scale.set(plazaW, 0.28, plazaLen);
      plaza.receiveShadow = true;
      group.add(plaza);

      // Low curb line along the edge of the intersection square
      const deadCurb = new THREE.Mesh(unitBoxGeo, curbMat);
      deadCurb.position.set(deadSide * (TRACK_WIDTH / 2 + 0.14), 0.10, plazaMidZ);
      deadCurb.scale.set(0.28, 0.20, plazaLen);
      group.add(deadCurb);

      // Brick courtyard wall + pale stone coping + recessed iron gate + pilasters + warm sconce
      const wallX = deadSide * 9.2;
      const deadWall = new THREE.Mesh(unitBoxGeo, brickMat);
      deadWall.name = 'alley_dead_side_wall';
      deadWall.position.set(wallX, 2.15, plazaMidZ);
      deadWall.scale.set(0.65, 4.3, plazaLen + 0.5);
      deadWall.receiveShadow = true;
      addCartoonOutline(deadWall, 1.02);
      group.add(deadWall);

      const wallCap = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
      wallCap.position.set(wallX, 4.38, plazaMidZ);
      wallCap.scale.set(0.92, 0.26, plazaLen + 0.7);
      group.add(wallCap);

      // Dark wrought-iron arched gate centerpiece facing the intersection
      const gateFrame = new THREE.Mesh(unitBoxGeo, ironMat);
      gateFrame.position.set(wallX - deadSide * 0.34, 1.9, plazaMidZ);
      gateFrame.scale.set(0.16, 3.3, 3.1);
      group.add(gateFrame);
      const gateGlow = new THREE.Mesh(unitBoxGeo, windowDimMat);
      gateGlow.position.set(wallX - deadSide * 0.36, 1.85, plazaMidZ);
      gateGlow.scale.set(0.10, 2.8, 2.5);
      group.add(gateGlow);
      for (const barOff of [-0.9, -0.45, 0, 0.45, 0.9]) {
        const bar = new THREE.Mesh(unitBoxGeo, ironMat);
        bar.position.set(wallX - deadSide * 0.42, 1.85, plazaMidZ + barOff);
        bar.scale.set(0.08, 2.9, 0.08);
        group.add(bar);
      }

      // Warm amber wall sconce beside the iron gate
      const sconce = new THREE.Mesh(lampGlobeGeo, lampGlowMat);
      sconce.position.set(wallX - deadSide * 0.46, 3.15, plazaMidZ + 2.0);
      sconce.scale.setScalar(0.85);
      group.add(sconce);

      // Corner return wall wrapping back behind the painted tunnel parapet to seal the corner seam
      const returnWall = new THREE.Mesh(unitBoxGeo, brickMat);
      returnWall.name = 'alley_dead_side_return';
      returnWall.position.set(deadSide * 7.8, 1.8, plazaEndZ + 0.35);
      returnWall.scale.set(3.2, 3.6, 0.7);
      group.add(returnWall);
    }

    // Distant twilight skyline silhouettes pulled far behind the turn wall so alleys never look blocked
    if (!isStraight) {
      for (const side of [-1, 1] as const) {
        const backB = new THREE.Mesh(unitBoxGeo, altWallMats[side > 0 ? 1 : 2]);
        backB.position.set(side * 12.6, 7.6, -(length + TRACK_WIDTH + 11.5));
        backB.scale.set(8.4, 15.2, 5.2);
        addCartoonOutline(backB, 1.02);
        group.add(backB);
      }
    }
  }

  private buildAlpsScenery(
    group: THREE.Group,
    length: number,
    junctionKind: JunctionKind,
    isFirst: boolean,
    isQuickTurn: boolean,
    slopeProfile: SlopeProfile | null,
    isStraightContinuation = false,
    detourCutout: DetourSceneryCutout | null = null
  ): void {
    const isStraight = junctionKind === 'straight';
    const unitBoxGeo = getSharedGeometry('alps:unit_box', () => new THREE.BoxGeometry(1, 1, 1));
    const snowMat = getToonMaterial(0xf0f9ff);
    const bankMat = getToonMaterial(0xdbeafe);
    const curbMat = getToonMaterial(0xe0f2fe);
    const pineMat = getToonMaterial(0x1f6e52);
    const pineFrostMat = getToonMaterial(0xe0f2fe);
    const trunkMat = getToonMaterial(0x6b3f1d);
    const chaletWoodMat = getToonMaterial(0x9a5c2c);
    const chaletStoneMat = getToonMaterial(0x64748b);
    const chaletRoofMat = getToonMaterial(0x475569);
    const windowGlowMat = getSharedBasicMaterial({ color: 0xffd166 });
    const flagRedMat = getToonMaterial(0xe63946);
    const flagBlueMat = getToonMaterial(0x2563eb);
    const peakRockMat = getToonMaterial(0x64748b);
    const timberFenceMat = getToonMaterial(0x8d5524);

    const trunkGeo = getSharedGeometry('alps:pine_trunk', () => new THREE.CylinderGeometry(0.18, 0.24, 1.4, 7));
    const coneBotGeo = getSharedGeometry('alps:pine_c1', () => new THREE.ConeGeometry(1.45, 2.5, 7));
    const coneMidGeo = getSharedGeometry('alps:pine_c2', () => new THREE.ConeGeometry(1.12, 2.1, 7));
    const coneTopGeo = getSharedGeometry('alps:pine_c3', () => new THREE.ConeGeometry(0.76, 1.7, 7));
    const capGeo = getSharedGeometry('alps:pine_cap', () => new THREE.ConeGeometry(0.56, 0.72, 7));
    const flagPoleGeo = getSharedGeometry('alps:flag_pole', () => new THREE.CylinderGeometry(0.045, 0.055, 2.15, 6));
    const flagBannerGeo = getSharedGeometry('alps:flag_banner', () => new THREE.BoxGeometry(0.58, 0.42, 0.06));
    const peakGeo = getSharedGeometry('alps:dist_peak', () => new THREE.ConeGeometry(6.8, 16.5, 5));
    const peakSnowGeo = getSharedGeometry('alps:dist_peak_snow', () => new THREE.ConeGeometry(2.9, 7.0, 5));
    const winGeo = getSharedGeometry('alps:chalet_win', () => new THREE.BoxGeometry(0.12, 0.95, 0.95));

    const totalLen = isFirst ? length + 14 : length;
    const centerZ = isFirst ? -(length - 14) / 2 : -length / 2;

    if (isFirst) {
      const startRoad = new THREE.Mesh(
        getSharedGeometry('trk:alps_start_road', () => new THREE.BoxGeometry(TRACK_WIDTH, 0.24, 14)),
        getToonMaterial(0xffffff, { map: createAlpsSkiRoadTexture() })
      );
      startRoad.position.set(0, -0.12, 7);
      startRoad.receiveShadow = true;
      group.add(startRoad);
    }

    // Bright snowy ground aprons flanking the ski road (carved around Secret Glacier Ice Cave gully!)
    const apronW = isQuickTurn ? 16 : 28;
    const apronInnerX = TRACK_WIDTH / 2 + 0.1;
    const apronOuterX = apronInnerX + apronW;
    const apronLen = totalLen + (isStraight ? 0 : 14);
    const apronCenterZ = isStraight ? centerZ : centerZ - 7;
    const makeSnowApronPatch = (w: number, l: number, x: number, z: number) => {
      if (w < 0.2 || l < 0.2) return;
      const apron = new THREE.Mesh(unitBoxGeo, snowMat);
      apron.position.set(x, -0.16, z);
      apron.scale.set(w, 0.22, l);
      apron.receiveShadow = true;
      group.add(apron);
    };
    for (const side of [-1, 1] as const) {
      if (detourCutout && detourCutout.side === side && !slopeProfile) {
        const gStart = Math.max(0, detourCutout.gullyStartS);
        const gEnd = Math.min(length, detourCutout.gullyEndS);
        const startS = isFirst ? -14 : 0;
        const endS = isStraight ? length : length + 14;
        const beforeLen = gStart - startS;
        if (beforeLen > 0.2) {
          makeSnowApronPatch(
            apronW,
            beforeLen,
            side * (apronInnerX + apronW / 2),
            -(startS + beforeLen / 2)
          );
        }
        const afterLen = endS - gEnd;
        if (afterLen > 0.2) {
          makeSnowApronPatch(
            apronW,
            afterLen,
            side * (apronInnerX + apronW / 2),
            -(gEnd + afterLen / 2)
          );
        }
        const outerStripW = apronOuterX - DETOUR_GULLY_OUTER_X;
        const gullyLen = gEnd - gStart;
        if (outerStripW > 0.2 && gullyLen > 0.2) {
          makeSnowApronPatch(
            outerStripW,
            gullyLen,
            side * (DETOUR_GULLY_OUTER_X + outerStripW / 2),
            -(gStart + gullyLen / 2)
          );
        }
      } else {
        makeSnowApronPatch(apronW, apronLen, side * (apronInnerX + apronW / 2), apronCenterZ);
      }
    }

    // Snowbank side curbs — sloped seamlessly when segment has a C1 SlopeProfile, split cleanly for detour gap when flat
    if (slopeProfile) {
      const steps = Math.max(20, Math.round(length / 2.2));
      const curbGeoL = this.createSlopedCurbGeometry(0.56, 0.22, length, slopeProfile, steps);
      const curbGeoR = this.createSlopedCurbGeometry(0.56, 0.22, length, slopeProfile, steps);
      const curbL = new THREE.Mesh(curbGeoL, curbMat);
      curbL.position.x = -(TRACK_WIDTH / 2 + 0.28);
      curbL.receiveShadow = true;
      group.add(curbL);
      const curbR = new THREE.Mesh(curbGeoR, curbMat);
      curbR.position.x = TRACK_WIDTH / 2 + 0.28;
      curbR.receiveShadow = true;
      group.add(curbR);

      // Sloped outer snow shoulder drift matching the hill crest
      const driftL = new THREE.Mesh(
        this.createSlopedCurbGeometry(2.6, 0.08, length, slopeProfile, steps),
        bankMat
      );
      driftL.position.x = -(TRACK_WIDTH / 2 + 1.85);
      driftL.receiveShadow = true;
      group.add(driftL);
      const driftR = new THREE.Mesh(
        this.createSlopedCurbGeometry(2.6, 0.08, length, slopeProfile, steps),
        bankMat
      );
      driftR.position.x = TRACK_WIDTH / 2 + 1.85;
      driftR.receiveShadow = true;
      group.add(driftR);
    } else {
      const addSnowCurbRun = (side: -1 | 1, runCenterZ: number, runLen: number) => {
        if (runLen < 0.2) return;
        const curb = new THREE.Mesh(unitBoxGeo, curbMat);
        curb.position.set(side * (TRACK_WIDTH / 2 + 0.28), 0.11, runCenterZ);
        curb.scale.set(0.56, 0.24, runLen);
        curb.receiveShadow = true;
        group.add(curb);
      };
      for (const side of [-1, 1] as const) {
        if (detourCutout && detourCutout.side === side) {
          const gStart = Math.max(0, detourCutout.gullyStartS);
          const gEnd = Math.min(length, detourCutout.gullyEndS);
          const walkStart = isFirst ? -14 : 0;
          const beforeLen = gStart - walkStart;
          if (beforeLen > 0.2) {
            addSnowCurbRun(side, -(walkStart + beforeLen / 2), beforeLen);
          }
          const afterLen = length - gEnd;
          if (afterLen > 0.2) {
            addSnowCurbRun(side, -(gEnd + afterLen / 2), afterLen);
          }
        } else {
          addSnowCurbRun(side, centerZ, totalLen);
        }
      }
    }

    // Low wooden snow-fence rail along corner setback zones (zero camera blocking!)
    const addCornerSetbackFence = (side: -1 | 1, startS: number, endS: number) => {
      if (
        detourCutout &&
        detourCutout.side === side &&
        endS >= detourCutout.gullyStartS - 2 &&
        startS <= detourCutout.gullyEndS + 2
      ) {
        return;
      }
      const span = endS - startS;
      if (span < 1.5) return;
      const midS = (startS + endS) * 0.5;
      const midZ = -midS;
      const fx = side * (TRACK_WIDTH / 2 + 2.25);
      const baseY = getSegmentSurfaceY(slopeProfile, midS);
      const rail = new THREE.Mesh(unitBoxGeo, timberFenceMat);
      rail.position.set(fx, baseY + 0.72, midZ);
      rail.scale.set(0.12, 0.14, span);
      group.add(rail);
      const lowerRail = new THREE.Mesh(unitBoxGeo, timberFenceMat);
      lowerRail.position.set(fx, baseY + 0.36, midZ);
      lowerRail.scale.set(0.10, 0.12, span);
      group.add(lowerRail);
      const postCount = Math.max(2, Math.floor(span / 2.6));
      for (let p = 0; p <= postCount; p++) {
        const ps = startS + (p * span) / postCount;
        const py = getSegmentSurfaceY(slopeProfile, ps);
        const post = new THREE.Mesh(unitBoxGeo, timberFenceMat);
        post.position.set(fx, py + 0.45, -ps);
        post.scale.set(0.16, 0.90, 0.16);
        group.add(post);
      }
    };

    // Open 90-degree corners from Day 1 (identical >=11.5m setback rule as Moonlit Alley)
    const turnLeftOpen = junctionKind === 'left' || junctionKind === 'tee';
    const turnRightOpen = junctionKind === 'right' || junctionKind === 'tee';
    const startSetback = !isFirst && !isStraightContinuation ? 11.5 : 5;
    if (startSetback > 5 && length > startSetback) {
      addCornerSetbackFence(-1, 0, Math.min(length, startSetback - 0.5));
      addCornerSetbackFence(1, 0, Math.min(length, startSetback - 0.5));
    }

    // Frosted alpine pines, cozy Swiss chalets, and bright slalom flags along roadsides
    const step = 12;
    let idx = 0;
    for (let cursor = startSetback; cursor < length - 4; cursor += step) {
      const sCenter = Math.min(length - 4, cursor + step * 0.5);
      const segZ = -sCenter;
      const surfY = getSegmentSurfaceY(slopeProfile, sCenter);
      const propEndS = cursor + step * 0.75;

      for (const side of [-1, 1] as const) {
        const isTurningSide = side < 0 ? turnLeftOpen : turnRightOpen;
        const endSetbackLimit = isTurningSide ? length - 11.5 : length - 4.0;
        if (propEndS > endSetbackLimit) {
          continue;
        }
        if (
          detourCutout &&
          detourCutout.side === side &&
          cursor + step >= detourCutout.gullyStartS - 8 &&
          cursor <= detourCutout.gullyEndS + 8
        ) {
          continue;
        }

        const isChalet = !isQuickTurn && (idx + (side > 0 ? 1 : 0)) % 3 === 0;
        if (isChalet) {
          const chGroup = new THREE.Group();
          chGroup.name = 'alps_chalet';
          const cx = side * (TRACK_WIDTH / 2 + 5.9 + (idx % 2) * 0.55);
          chGroup.position.set(cx, surfY, segZ);

          const base = new THREE.Mesh(unitBoxGeo, chaletStoneMat);
          base.position.set(0, 0.9, 0);
          base.scale.set(4.8, 1.8, 6.2);
          base.receiveShadow = true;
          addCartoonOutline(base, 1.025);
          chGroup.add(base);

          const body = new THREE.Mesh(unitBoxGeo, chaletWoodMat);
          body.position.set(0, 3.0, 0);
          body.scale.set(4.5, 2.5, 5.9);
          body.receiveShadow = true;
          addCartoonOutline(body, 1.025);
          chGroup.add(body);

          // Snow-covered pitched A-frame roof slabs
          for (const rs of [-1, 1] as const) {
            const roof = new THREE.Mesh(unitBoxGeo, chaletRoofMat);
            roof.position.set(rs * 1.45, 4.95, 0);
            roof.scale.set(3.4, 0.34, 6.6);
            roof.rotation.z = rs * -0.54;
            addCartoonOutline(roof, 1.03);
            chGroup.add(roof);

            const snowRoof = new THREE.Mesh(unitBoxGeo, snowMat);
            snowRoof.position.set(rs * 1.45, 5.20, 0);
            snowRoof.scale.set(3.45, 0.22, 6.7);
            snowRoof.rotation.z = rs * -0.54;
            chGroup.add(snowRoof);
          }

          // Warm golden glowing chalet windows facing the ski road
          const faceX = -side * 2.28;
          for (const wz of [-1.45, 1.45]) {
            const win = new THREE.Mesh(winGeo, windowGlowMat);
            win.position.set(faceX, 3.05, wz);
            chGroup.add(win);
          }
          group.add(chGroup);
        } else {
          // Frosted cartoon Alpine Pine
          const pGroup = new THREE.Group();
          pGroup.name = 'alps_pine';
          const px = side * (TRACK_WIDTH / 2 + 3.8 + (idx % 3) * 0.85);
          const scale = 0.88 + ((idx * 7 + (side > 0 ? 3 : 1)) % 4) * 0.14;
          pGroup.position.set(px, surfY, segZ);
          pGroup.scale.setScalar(scale);

          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 0.7;
          pGroup.add(trunk);

          const c1 = new THREE.Mesh(coneBotGeo, pineMat);
          c1.position.y = 2.0;
          addCartoonOutline(c1, 1.05);
          pGroup.add(c1);

          const c2 = new THREE.Mesh(coneMidGeo, pineMat);
          c2.position.y = 3.2;
          addCartoonOutline(c2, 1.05);
          pGroup.add(c2);

          const c3 = new THREE.Mesh(coneTopGeo, pineMat);
          c3.position.y = 4.3;
          addCartoonOutline(c3, 1.06);
          pGroup.add(c3);

          const snowCap = new THREE.Mesh(capGeo, pineFrostMat);
          snowCap.position.y = 4.92;
          pGroup.add(snowCap);

          group.add(pGroup);
        }

        // Crisp alternating red/blue roadside slalom flags
        const flagX = side * (TRACK_WIDTH / 2 + 1.05);
        const flagPole = new THREE.Mesh(flagPoleGeo, side < 0 ? flagRedMat : flagBlueMat);
        flagPole.position.set(flagX, surfY + 1.07, segZ);
        group.add(flagPole);
        const flag = new THREE.Mesh(flagBannerGeo, side < 0 ? flagRedMat : flagBlueMat);
        flag.position.set(flagX + side * 0.28, surfY + 1.88, segZ);
        addCartoonOutline(flag, 1.08);
        group.add(flag);
      }
      idx++;
    }

    // Low wooden snow fences along turning-side end setbacks (clear sightlines!)
    if (!isStraight) {
      if (turnLeftOpen) {
        addCornerSetbackFence(-1, Math.max(startSetback, length - 11.5), length);
      }
      if (turnRightOpen) {
        addCornerSetbackFence(1, Math.max(startSetback, length - 11.5), length);
      }
    }

    // Close off the NON-turning dead side of single-direction Alps intersections (ZERO hollow void!)
    if (junctionKind === 'left' || junctionKind === 'right') {
      const deadSide: -1 | 1 = junctionKind === 'left' ? 1 : -1;
      const plazaInnerX = TRACK_WIDTH / 2;
      const plazaOuterX = 9.4;
      const plazaW = plazaOuterX - plazaInnerX;
      const plazaStartZ = -(length - 0.5);
      const plazaEndZ = -(length + TRACK_WIDTH + 1.8);
      const plazaLen = Math.abs(plazaEndZ - plazaStartZ);
      const plazaMidZ = (plazaStartZ + plazaEndZ) * 0.5;

      const plaza = new THREE.Mesh(unitBoxGeo, snowMat);
      plaza.name = 'alps_dead_side_plaza';
      plaza.position.set(deadSide * (plazaInnerX + plazaW / 2), -0.02, plazaMidZ);
      plaza.scale.set(plazaW, 0.28, plazaLen);
      plaza.receiveShadow = true;
      group.add(plaza);

      const wallX = deadSide * 9.2;
      const deadWall = new THREE.Mesh(unitBoxGeo, chaletWoodMat);
      deadWall.name = 'alps_dead_side_wall';
      deadWall.position.set(wallX, 1.85, plazaMidZ);
      deadWall.scale.set(0.65, 3.7, plazaLen + 0.5);
      deadWall.receiveShadow = true;
      addCartoonOutline(deadWall, 1.02);
      group.add(deadWall);

      const snowCap = new THREE.Mesh(unitBoxGeo, snowMat);
      snowCap.position.set(wallX, 3.82, plazaMidZ);
      snowCap.scale.set(0.95, 0.34, plazaLen + 0.7);
      group.add(snowCap);

      const returnWall = new THREE.Mesh(unitBoxGeo, chaletWoodMat);
      returnWall.name = 'alps_dead_side_return';
      returnWall.position.set(deadSide * 7.8, 1.7, plazaEndZ + 0.35);
      returnWall.scale.set(3.2, 3.4, 0.7);
      group.add(returnWall);
    }

    // Distant snow-capped alpine mountain silhouettes strictly behind length + TRACK_WIDTH + 11.5
    if (!isStraight) {
      for (const side of [-1, 1] as const) {
        const peak = new THREE.Mesh(peakGeo, peakRockMat);
        peak.position.set(side * 12.8, 7.6, -(length + TRACK_WIDTH + 14.5));
        addCartoonOutline(peak, 1.02);
        group.add(peak);

        const cap = new THREE.Mesh(peakSnowGeo, snowMat);
        cap.position.set(side * 12.8, 12.4, -(length + TRACK_WIDTH + 14.5));
        group.add(cap);
      }
    }
  }

  private addCanyonGuardrailRun(
    group: THREE.Group,
    x: number,
    centerZ: number,
    runLen: number
  ): void {
    const woodMat = getToonMaterial(0x7c4a1d);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, runLen), woodMat);
    rail.position.set(x, 0.44, centerZ);
    addCartoonOutline(rail, 1.04);
    group.add(rail);

    const postCount = Math.max(3, Math.floor(runLen / 2.8));
    const postGeo = getSharedGeometry('trk:canyon_rail_post', () => new THREE.BoxGeometry(0.18, 0.62, 0.22));
    for (let i = 0; i < postCount; i++) {
      const offset = -runLen / 2 + 0.5 + (i * (runLen - 1.0)) / Math.max(1, postCount - 1);
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(x, 0.31, centerZ + offset);
      post.castShadow = true;
      addCartoonOutline(post, 1.06);
      group.add(post);
    }
  }

  private buildMesaPillar(
    height: number,
    baseWidth: number,
    balancedTop: boolean
  ): THREE.Group {
    const g = new THREE.Group();
    const rockMat = getToonMaterial(0xffffff, {
      map: createMesaRockTexture(),
    });

    // Main faceted crimson sandstone spire (chunky Chuck Jones silhouette)
    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(baseWidth * 0.56, baseWidth * 0.78, height * 0.62, 6),
      rockMat
    );
    lower.position.y = height * 0.31;
    lower.castShadow = true;
    lower.receiveShadow = true;
    addCartoonOutline(lower, 1.03);
    g.add(lower);

    if (balancedTop) {
      // Precarious pinched waist + top balanced sandstone block (image_2.png!)
      const waist = new THREE.Mesh(
        new THREE.CylinderGeometry(baseWidth * 0.18, baseWidth * 0.38, height * 0.14, 6),
        rockMat
      );
      waist.position.y = height * 0.68;
      addCartoonOutline(waist, 1.05);
      g.add(waist);

      const upperBlock = new THREE.Mesh(
        new THREE.CylinderGeometry(baseWidth * 0.34, baseWidth * 0.26, height * 0.28, 6),
        rockMat
      );
      upperBlock.position.y = height * 0.88;
      upperBlock.castShadow = true;
      addCartoonOutline(upperBlock, 1.04);
      g.add(upperBlock);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(baseWidth * 0.82, 0.75, baseWidth * 0.72),
        rockMat
      );
      cap.position.y = height * 1.03;
      addCartoonOutline(cap, 1.05);
      g.add(cap);
    } else {
      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(baseWidth * 0.36, baseWidth * 0.54, height * 0.40, 6),
        rockMat
      );
      upper.position.y = height * 0.80;
      upper.castShadow = true;
      addCartoonOutline(upper, 1.04);
      g.add(upper);
    }

    return g;
  }

  private buildOverhangCliffWithAnvil(side: number): THREE.Group {
    const g = new THREE.Group();
    const rockMat = getToonMaterial(0xffffff, {
      map: createMesaRockTexture(),
    });
    const anvilMat = getToonMaterial(0x161221);

    // Tall cliff base
    const base = new THREE.Mesh(
      getSharedGeometry('trk:cliff_base', () => new THREE.BoxGeometry(5.6, 8.8, 4.8)),
      rockMat
    );
    base.position.set(side * 1.4, 4.4, 0);
    base.castShadow = true;
    addCartoonOutline(base, 1.03);
    g.add(base);

    // Dramatic cantilevered overhang shelf extending toward highway (image_3.png!)
    const shelf = new THREE.Mesh(
      getSharedGeometry('trk:cliff_shelf', () => new THREE.BoxGeometry(5.4, 1.6, 4.2)),
      rockMat
    );
    shelf.position.set(-side * 1.8, 8.3, 0);
    shelf.rotation.z = side * 0.08;
    shelf.castShadow = true;
    addCartoonOutline(shelf, 1.04);
    g.add(shelf);

    // Classic Looney Tunes black ACME ANVIL silhouette perched right on the tip!
    const anvil = new THREE.Group();
    anvil.position.set(-side * 3.8, 9.25, 0);
    anvil.rotation.y = side > 0 ? Math.PI : 0;

    const aBase = new THREE.Mesh(
      getSharedGeometry('trk:cliff_anvil_base', () => new THREE.BoxGeometry(1.15, 0.28, 0.72)),
      anvilMat
    );
    aBase.position.y = 0.14;
    const aWaist = new THREE.Mesh(
      getSharedGeometry('trk:cliff_anvil_waist', () => new THREE.BoxGeometry(0.62, 0.48, 0.48)),
      anvilMat
    );
    aWaist.position.y = 0.50;
    const aTop = new THREE.Mesh(
      getSharedGeometry('trk:cliff_anvil_top', () => new THREE.BoxGeometry(1.22, 0.36, 0.68)),
      anvilMat
    );
    aTop.position.set(0.12, 0.90, 0);
    const aHorn = new THREE.Mesh(
      getSharedGeometry('trk:cliff_anvil_horn', () => new THREE.ConeGeometry(0.24, 0.72, 6)),
      anvilMat
    );
    aHorn.rotation.z = -Math.PI / 2;
    aHorn.position.set(0.92, 0.92, 0);
    anvil.add(aBase, aWaist, aTop, aHorn);
    g.add(anvil);

    return g;
  }

  private buildSaguaroCactus(scale: number): THREE.Group {
    const g = new THREE.Group();
    const cactusMat = getToonMaterial(0x41a636);

    const trunk = new THREE.Mesh(
      getSharedGeometry('trk:cactus_trunk', () => new THREE.CapsuleGeometry(0.24, 1.9, 6, 10)),
      cactusMat
    );
    trunk.position.y = 1.15;
    trunk.castShadow = true;
    addCartoonOutline(trunk, 1.07);
    g.add(trunk);

    const horizGeo = getSharedGeometry(
      'trk:cactus_horiz',
      () => new THREE.CapsuleGeometry(0.15, 0.42, 5, 8)
    );
    for (const [side, h, len] of [
      [-1, 1.25, 0.75],
      [1, 1.55, 0.65],
    ] as [number, number, number][]) {
      const horiz = new THREE.Mesh(horizGeo, cactusMat);
      horiz.rotation.z = Math.PI / 2;
      horiz.position.set(side * 0.38, h, 0);
      addCartoonOutline(horiz, 1.08);
      g.add(horiz);

      const vert = new THREE.Mesh(
        getSharedGeometry(
          `trk:cactus_vert_${side}`,
          () => new THREE.CapsuleGeometry(0.15, len, 5, 8)
        ),
        cactusMat
      );
      vert.position.set(side * 0.60, h + len * 0.52, 0);
      vert.castShadow = true;
      addCartoonOutline(vert, 1.08);
      g.add(vert);
    }

    g.scale.setScalar(scale);
    return g;
  }

  private buildDesertBoulder(scale: number): THREE.Group {
    const g = new THREE.Group();
    const rockMat = getToonMaterial(0xffffff, {
      map: createMesaRockTexture(),
    });
    const b1 = new THREE.Mesh(
      getSharedGeometry('trk:desert_boulder', () => new THREE.DodecahedronGeometry(0.85, 0)),
      rockMat
    );
    b1.scale.set(1.2, 0.75, 1.0);
    b1.position.y = 0.45;
    b1.castShadow = true;
    addCartoonOutline(b1, 1.07);
    g.add(b1);
    g.scale.setScalar(scale);
    return g;
  }

  private buildDesertScrub(scale: number): THREE.Group {
    const g = new THREE.Group();
    const scrubMat = getToonMaterial(0x7ca644);
    const p1 = new THREE.Mesh(
      getSharedGeometry('trk:scrub_p1', () => new THREE.DodecahedronGeometry(0.65, 0)),
      scrubMat
    );
    p1.position.set(0, 0.42, 0);
    addCartoonOutline(p1, 1.06);
    const p2 = new THREE.Mesh(
      getSharedGeometry('trk:scrub_p2', () => new THREE.DodecahedronGeometry(0.48, 0)),
      scrubMat
    );
    p2.position.set(0.48, 0.32, 0.2);
    addCartoonOutline(p2, 1.06);
    g.add(p1, p2);
    g.scale.setScalar(scale);
    return g;
  }

  private buildHouse(wallColor: number, roofColor: number): THREE.Group {
    const g = new THREE.Group();
    const wallMat = getToonMaterial(wallColor);
    const roofMat = getToonMaterial(roofColor);
    const winMat = getToonMaterial(0x9bf6ff);
    const doorMat = getToonMaterial(0x8d5524);

    const body = new THREE.Mesh(
      getSharedGeometry('trk:house_body', () => new THREE.BoxGeometry(5.2, 3.8, 4.6)),
      wallMat
    );
    body.position.y = 1.9;
    body.castShadow = true;
    body.receiveShadow = true;
    addCartoonOutline(body, 1.03);
    g.add(body);

    const roof = new THREE.Mesh(
      getSharedGeometry('trk:house_roof', () => new THREE.ConeGeometry(4.3, 2.5, 4)),
      roofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.0;
    roof.castShadow = true;
    addCartoonOutline(roof, 1.03);
    g.add(roof);

    const door = new THREE.Mesh(
      getSharedGeometry('trk:house_door', () => new THREE.BoxGeometry(1.05, 1.8, 0.18)),
      doorMat
    );
    door.position.set(0, 0.9, 2.32);
    addCartoonOutline(door, 1.05);
    g.add(door);

    const winGeo = getSharedGeometry('trk:house_win', () => new THREE.BoxGeometry(0.92, 0.92, 0.18));
    for (const wx of [-1.5, 1.5]) {
      const win = new THREE.Mesh(winGeo, winMat);
      win.position.set(wx, 2.3, 2.32);
      addCartoonOutline(win, 1.06);
      g.add(win);
    }

    return g;
  }

  private buildTree(scale: number): THREE.Group {
    const g = new THREE.Group();
    const trunkMat = getToonMaterial(0x9c5a24);
    const leafMat = getToonMaterial(0x38b000);
    const leafHighlight = getToonMaterial(0x70e000);

    const trunk = new THREE.Mesh(
      getSharedGeometry('trk:tree_trunk', () => new THREE.CylinderGeometry(0.28, 0.38, 2.2, 8)),
      trunkMat
    );
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    addCartoonOutline(trunk, 1.06);
    g.add(trunk);

    const canopy1 = new THREE.Mesh(
      getSharedGeometry('trk:tree_canopy1', () => new THREE.SphereGeometry(1.45, 12, 10)),
      leafMat
    );
    canopy1.position.y = 3.1;
    canopy1.castShadow = true;
    addCartoonOutline(canopy1, 1.05);
    g.add(canopy1);

    const canopy2 = new THREE.Mesh(
      getSharedGeometry('trk:tree_canopy2', () => new THREE.SphereGeometry(1.05, 10, 8)),
      leafHighlight
    );
    canopy2.position.set(0.5, 3.85, 0.3);
    addCartoonOutline(canopy2, 1.05);
    g.add(canopy2);

    g.scale.setScalar(scale);
    return g;
  }

  private buildBush(scale: number): THREE.Group {
    const g = new THREE.Group();
    const bushMat = getToonMaterial(0x40b833);
    const puff1 = new THREE.Mesh(
      getSharedGeometry('trk:bush_p1', () => new THREE.SphereGeometry(0.85, 10, 8)),
      bushMat
    );
    puff1.position.set(0, 0.6, 0);
    addCartoonOutline(puff1, 1.06);
    const puff2 = new THREE.Mesh(
      getSharedGeometry('trk:bush_p2', () => new THREE.SphereGeometry(0.65, 10, 8)),
      bushMat
    );
    puff2.position.set(0.6, 0.45, 0.25);
    addCartoonOutline(puff2, 1.06);
    const puff3 = new THREE.Mesh(
      getSharedGeometry('trk:bush_p3', () => new THREE.SphereGeometry(0.6, 10, 8)),
      bushMat
    );
    puff3.position.set(-0.55, 0.42, -0.2);
    addCartoonOutline(puff3, 1.06);
    g.add(puff1, puff2, puff3);
    g.scale.setScalar(scale);
    return g;
  }

  private buildCloud(): THREE.Group {
    const g = new THREE.Group();
    const cloudMat = getToonMaterial(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 });
    const c1 = new THREE.Mesh(
      getSharedGeometry('trk:cloud_c1', () => new THREE.SphereGeometry(1.4, 10, 8)),
      cloudMat
    );
    const c2 = new THREE.Mesh(
      getSharedGeometry('trk:cloud_c2', () => new THREE.SphereGeometry(1.1, 10, 8)),
      cloudMat
    );
    c2.position.set(1.3, -0.2, 0.2);
    const c3 = new THREE.Mesh(
      getSharedGeometry('trk:cloud_c3', () => new THREE.SphereGeometry(1.05, 10, 8)),
      cloudMat
    );
    c3.position.set(-1.25, -0.25, -0.1);
    g.add(c1, c2, c3);
    return g;
  }

  private buildTumbleweed(): THREE.Group {
    const g = new THREE.Group();
    const strawMat = getToonMaterial(0xb68d40);
    const twigMat = getToonMaterial(0x8c6239);

    const core = new THREE.Mesh(
      getSharedGeometry('trk:tumbleweed_core', () => new THREE.DodecahedronGeometry(0.28, 0)),
      twigMat
    );
    core.castShadow = true;
    addCartoonOutline(core, 1.08);
    g.add(core);

    const ringGeo = getSharedGeometry(
      'trk:tumbleweed_ring',
      () => new THREE.TorusGeometry(0.48, 0.052, 5, 10)
    );
    const angles: [number, number, number][] = [
      [0, 0, 0],
      [Math.PI / 2, 0.5, 0.2],
      [0.45, Math.PI / 2, -0.4],
      [-0.6, 0.3, Math.PI / 3],
    ];
    for (let i = 0; i < angles.length; i++) {
      const [rx, ry, rz] = angles[i];
      const hoop = new THREE.Mesh(ringGeo, i % 2 === 0 ? strawMat : twigMat);
      hoop.rotation.set(rx, ry, rz);
      hoop.castShadow = true;
      addCartoonOutline(hoop, 1.07);
      g.add(hoop);
    }

    return g;
  }

  private spawnRcCarWithKid(
    segment: TrackSegment,
    s: number,
    lane: number,
    speed: number,
    minMeetS?: number
  ): ObstacleInstance {
    const centerX = LANE_OFFSETS[lane + 1];
    const rcObs = createRcCarObstacle(s, lane, centerX, speed);
    if (minMeetS !== undefined) {
      rcObs.oncomingMinMeetS = minMeetS;
    }
    this.addObstacle(segment, rcObs);
    const kidSide: -1 | 1 = lane <= 0 ? -1 : 1;
    const kid = createRcKidControllerProp(kidSide);
    const kidZ = -Math.min(segment.length - 8, Math.max(12, s - 5));
    kid.group.position.set(kidSide * (TRACK_WIDTH / 2 + 1.35), 0, kidZ);
    segment.group.add(kid.group);
    segment.animatedProps.push({ update: (time) => kid.update(time) });
    return rcObs;
  }

  private shuffledLanes(): number[] {
    const arr = [-1, 0, 1];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  private spawnScheduledOrBones(
    segment: TrackSegment,
    treatSchedule: TreatScheduleState,
    pathDist: number,
    treatS: number,
    treatLane: number,
    treatY: number,
    boneLane: number,
    boneStartS: number,
    boneCount: number,
    boneStepS: number,
    boneY: number,
    useBoneArcPeakS?: number
  ): CollectibleKind | null {
    const absDist = pathDist + treatS;
    const scheduled = claimScheduledSpecialTreat(treatSchedule, absDist);
    if (scheduled) {
      this.addCollectible(
        segment,
        scheduled,
        treatLane,
        LANE_OFFSETS[treatLane + 1],
        treatS,
        treatY
      );
      return scheduled;
    }
    if (useBoneArcPeakS !== undefined) {
      this.spawnBoneArc(segment, boneLane, useBoneArcPeakS);
    } else if (boneCount > 0) {
      this.spawnBoneLine(segment, boneLane, boneStartS, boneCount, boneStepS, boneY);
    }
    return null;
  }

  private spawnRandomizedOpeningBones(
    segment: TrackSegment,
    firstObstacleStartS: number
  ): void {
    const startS = READY_BONE_S + 5.5;
    const maxBoneS = Math.max(startS + 3.0, firstObstacleStartS - 3.5);
    const span = Math.max(3.0, maxBoneS - startS);
    const [laneA, laneB, laneC] = this.shuffledLanes();
    const pattern = Math.floor(Math.random() * 4);

    if (pattern === 0) {
      const count = span >= 10 ? 4 : 3;
      const step = Math.min(2.9, span / Math.max(1, count));
      const lead = Math.min(span - step * (count - 1), Math.random() * 2.2);
      this.spawnBoneLine(segment, laneA, startS + lead, count, step, 0.55);
    } else if (pattern === 1) {
      const midS = startS + span * 0.52;
      const step1 = Math.min(2.6, Math.max(1.8, (midS - startS) * 0.45));
      const step2 = Math.min(2.6, Math.max(1.8, (maxBoneS - midS) * 0.45));
      this.spawnBoneLine(segment, laneA, startS, 2, step1, 0.55);
      this.spawnBoneLine(segment, laneB, midS, 2, step2, 0.55);
    } else if (pattern === 2) {
      const seq = [laneA, laneB, laneC, laneB];
      const step = Math.min(3.0, span / seq.length);
      for (let i = 0; i < seq.length; i++) {
        const l = seq[i];
        this.addCollectible(segment, 'bone', l, LANE_OFFSETS[l + 1], startS + i * step, 0.55);
      }
    } else {
      const hopPeakS = Math.min(maxBoneS - 2.3, Math.max(startS + 3.0, startS + span * 0.55));
      this.addCollectible(segment, 'bone', laneA, LANE_OFFSETS[laneA + 1], startS, 0.55);
      const points: [number, number][] = [
        [hopPeakS - 2.2, 0.95],
        [hopPeakS, 1.85],
        [hopPeakS + 2.2, 0.95],
      ];
      for (const [s, y] of points) {
        if (s >= startS && s <= maxBoneS + 0.1) {
          this.addCollectible(segment, 'bone', laneB, LANE_OFFSETS[laneB + 1], s, y);
        }
      }
    }
  }

  private isLaneBlockedByLayer2(
    platforms: readonly LanePlatformInstance[],
    lane: number,
    s: number,
    padBefore = 4.5,
    padAfter = 4.5
  ): boolean {
    for (const p of platforms) {
      if (Math.abs(lane - p.lane) > 0.6) continue;
      const effStart = p.startS - (p.hasRamp ? p.rampLength : 0) - padBefore;
      const effEnd = p.endS + padAfter;
      if (s >= effStart && s <= effEnd) return true;
    }
    return false;
  }

  private canPlaceLayer2Platform(
    existing: readonly LanePlatformInstance[],
    lane: -1 | 0 | 1,
    startS: number,
    endS: number,
    hasRamp: boolean,
    maxEndS: number
  ): boolean {
    const rampLen = hasRamp ? LAYER2_RAMP_LENGTH : 0;
    const effStart = startS - rampLen;
    if (effStart < 2.5 || endS > maxEndS || endS - startS < 10) return false;

    for (const p of existing) {
      const pEffStart = p.startS - (p.hasRamp ? p.rampLength : 0);
      if (p.lane === lane && effStart <= p.endS + 1.5 && endS >= pEffStart - 1.5) {
        return false;
      }
    }

    // Strict visibility invariant: at ANY S coordinate, at most 2 lanes may be occupied
    for (let s = effStart; s <= endS; s += 1.0) {
      let occupied = 0;
      for (const p of existing) {
        const pEffStart = p.startS - (p.hasRamp ? p.rampLength : 0);
        if (s >= pEffStart - 0.5 && s <= p.endS + 0.5) occupied++;
      }
      if (occupied >= 2) return false;
    }
    let endOccupied = 0;
    for (const p of existing) {
      const pEffStart = p.startS - (p.hasRamp ? p.rampLength : 0);
      if (endS >= pEffStart - 0.5 && endS <= p.endS + 0.5) endOccupied++;
    }
    return endOccupied < 2;
  }

  private pickLayer2Theme(biome: BiomeId, parkZone?: ParkZoneId): Layer2PlatformTheme {
    if (biome === 'park') {
      if (parkZone === 'meadow') {
        const r = Math.random();
        return r < 0.45 ? 'park_deck' : r < 0.78 ? 'park_camper' : 'park_trailer';
      }
      const r = Math.random();
      return r < 0.42 ? 'park_camper' : r < 0.78 ? 'park_trailer' : 'park_deck';
    }
    if (biome === 'alley') {
      return Math.random() < 0.55 ? 'alley_van' : 'alley_dumpster';
    }
    if (biome === 'alps') {
      return Math.random() < 0.55 ? 'alps_snowcat' : 'alps_lodge';
    }
    return Math.random() < 0.65 ? 'canyon_boxcar' : 'canyon_shelf';
  }

  /**
   * Spawns 1–2 playful translucent frosty-cyan Ice-Drift bonus strips on Snowy Alps
   * segments (strictly shared geometries & materials -> 0 GPU leaks).
   */
  private spawnIceDriftStrips(segment: TrackSegment, minStartS = 12): void {
    if (segment.biome !== 'alps' || segment.isQuickTurn || segment.length < 50) return;

    const iceGeo = getSharedGeometry('alps:drift_strip', () => new THREE.PlaneGeometry(1.78, 1));
    const railGeo = getSharedGeometry('alps:drift_edge', () => new THREE.BoxGeometry(0.10, 0.04, 1));
    const iceMat = getSharedBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const edgeMat = getSharedBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });

    const maxEndS = segment.junctionKind === 'straight' ? segment.length - 8 : segment.length - 18;
    const usable = maxEndS - minStartS;
    if (usable < 12) return;

    const count = segment.length >= 82 && usable >= 28 && Math.random() < 0.65 ? 2 : 1;
    let nextId = 1;
    for (let i = 0; i < count; i++) {
      const stripLen = 9 + Math.random() * 4;
      const slotStart = minStartS + (i * usable) / count;
      const slotEnd = Math.min(maxEndS, slotStart + usable / count - stripLen - 2);
      const startS =
        slotEnd > slotStart
          ? slotStart + Math.random() * (slotEnd - slotStart)
          : slotStart;
      const endS = startS + stripLen;
      if (endS > maxEndS) continue;

      const lane = (Math.floor(Math.random() * 3) - 1) as -1 | 0 | 1;
      const centerX = LANE_OFFSETS[lane + 1];
      const midS = (startS + endS) * 0.5;
      const midY = getSegmentSurfaceY(segment.slopeProfile, midS);
      const pitch = getSegmentSurfacePitch(segment.slopeProfile, midS);

      const g = new THREE.Group();
      g.name = 'alps_ice_drift_strip';
      g.position.set(centerX, midY + 0.038, -midS);
      g.rotation.x = pitch;

      const sheet = new THREE.Mesh(iceGeo, iceMat);
      sheet.rotation.x = -Math.PI / 2;
      sheet.scale.set(1, stripLen, 1);
      sheet.renderOrder = 2;
      g.add(sheet);

      for (const side of [-1, 1] as const) {
        const edge = new THREE.Mesh(railGeo, edgeMat);
        edge.position.set(side * 0.89, 0.015, 0);
        edge.scale.set(1, 1, stripLen);
        g.add(edge);
      }

      segment.group.add(g);
      const inst: IceDriftStripInstance = {
        id: nextId++,
        s: midS,
        lane,
        centerX,
        halfWidth: 0.89,
        halfDepth: stripLen * 0.5,
        triggered: false,
        mesh: g,
      };
      segment.iceDriftStrips.push(inst);
    }
  }

  private addLayer2PlatformWithBones(
    segment: TrackSegment,
    lane: -1 | 0 | 1,
    startS: number,
    endS: number,
    hasRamp: boolean,
    maxEndS: number,
    theme?: Layer2PlatformTheme
  ): boolean {
    if (!this.canPlaceLayer2Platform(segment.lanePlatforms, lane, startS, endS, hasRamp, maxEndS)) {
      return false;
    }
    const chosenTheme = theme ?? this.pickLayer2Theme(segment.biome, segment.parkZone);
    const plat = createLanePlatform(
      this.nextLanePlatformId++,
      segment.biome,
      lane,
      LANE_OFFSETS[lane + 1],
      startS,
      endS,
      hasRamp,
      chosenTheme
    );
    segment.lanePlatforms.push(plat);
    segment.group.add(plat.mesh);

    // Ascending ramp guide bones (never modifies TreatScheduleState)
    if (hasRamp) {
      const x = LANE_OFFSETS[lane + 1];
      this.addCollectible(segment, 'bone', lane, x, startS - 3.6, 1.25);
      this.addCollectible(segment, 'bone', lane, x, startS - 1.6, 2.15);
    }

    // Juicy Rooftop Bone Ribbon along the top deck at y = 2.85 (never modifies TreatScheduleState)
    const roofBoneY = LAYER2_PLATFORM_Y + LAYER2_BONE_OFFSET_Y;
    for (let bs = startS + 2.0; bs <= endS - 1.5; bs += 2.4) {
      this.addCollectible(segment, 'bone', lane, LANE_OFFSETS[lane + 1], bs, roofBoneY);
    }
    return true;
  }

  private spawnLayer2Convoy(
    segment: TrackSegment,
    isStraightContinuation: boolean,
    reservedClearZones: Array<[number, number]> = [],
    postTurnSafeS = 0
  ): boolean {
    const rampFloorS = isStraightContinuation ? 2.5 : Math.max(2.5, postTurnSafeS);
    let maxEndS =
      segment.junctionKind === 'straight'
        ? segment.length - 4
        : segment.length - LAYER2_TURN_END_CLEARANCE;
    let minStartS = isStraightContinuation ? 9 : Math.max(11, postTurnSafeS);
    if (!isStraightContinuation && postTurnSafeS > 0 && maxEndS - (postTurnSafeS + LAYER2_RAMP_LENGTH) >= 16) {
      minStartS = postTurnSafeS + LAYER2_RAMP_LENGTH;
    }
    for (const [z0, z1] of reservedClearZones) {
      if (z0 <= 22) {
        minStartS = Math.max(minStartS, z1 + LAYER2_RAMP_LENGTH + 2);
      } else if (z1 >= segment.length - 26) {
        maxEndS = Math.min(maxEndS, z0 - 2);
      } else if (z0 - minStartS >= maxEndS - z1) {
        maxEndS = Math.min(maxEndS, z0 - 2);
      } else {
        minStartS = Math.max(minStartS, z1 + 2);
      }
    }
    if (maxEndS - minStartS < 16) return false;

    const availSpan = maxEndS - minStartS;
    const roll = Math.random();
    let placedAny = false;

    if (roll < 0.45) {
      // Staggered Weaving Chain (2-4 consecutive platforms alternating adjacent lanes)
      const desiredCount = availSpan >= 48 ? 3 + (Math.random() < 0.4 ? 1 : 0) : availSpan >= 34 ? 3 : 2;
      let lane = (Math.floor(Math.random() * 3) - 1) as -1 | 0 | 1;
      let curS = minStartS;
      for (let i = 0; i < desiredCount; i++) {
        const len = 15 + Math.floor(Math.random() * 8); // 15-22m
        const hasRamp = i === 0 && Math.random() < 0.48 && curS - LAYER2_RAMP_LENGTH >= rampFloorS;
        const endS = Math.min(maxEndS, curS + len);
        if (endS - curS < 11) break;
        if (this.addLayer2PlatformWithBones(segment, lane, curS, endS, hasRamp, maxEndS)) {
          placedAny = true;
        }
        // Step to an adjacent lane (|next - prev| === 1)
        const adjChoices: (-1 | 0 | 1)[] = lane === -1 ? [0] : lane === 1 ? [0] : [-1, 1];
        lane = adjChoices[Math.floor(Math.random() * adjChoices.length)];
        const overlapOrGap = Math.random() < 0.55 ? -(3 + Math.random() * 2) : 3.5 + Math.random() * 2;
        curS = endS + overlapOrGap;
        if (curS + 11 > maxEndS) break;
      }
    } else if (roll < 0.70) {
      // Parallel 2-Lane Convoy leaving 1 lane 100% open ground sky (+ optional weaving exit car)
      const shuffled = this.shuffledLanes();
      const laneA = shuffled[0] as -1 | 0 | 1;
      const laneB = shuffled[1] as -1 | 0 | 1;
      const lenA = Math.min(availSpan, 16 + Math.floor(Math.random() * 7));
      const lenB = Math.min(availSpan, 15 + Math.floor(Math.random() * 7));
      const hasRampA = Math.random() < 0.48 && minStartS - LAYER2_RAMP_LENGTH >= rampFloorS;
      const hasRampB = !hasRampA && Math.random() < 0.35 && minStartS - LAYER2_RAMP_LENGTH >= rampFloorS;

      const endA = Math.min(maxEndS, minStartS + lenA);
      const endB = Math.min(maxEndS, minStartS + lenB);
      if (this.addLayer2PlatformWithBones(segment, laneA, minStartS, endA, hasRampA, maxEndS)) {
        placedAny = true;
      }
      if (this.addLayer2PlatformWithBones(segment, laneB, minStartS, endB, hasRampB, maxEndS)) {
        placedAny = true;
      }

      const nextStart = Math.max(endA, endB) + 4 + Math.random() * 2.5;
      if (nextStart + 14 <= maxEndS) {
        const exitLane = (Math.random() < 0.5 ? laneA : laneB) as -1 | 0 | 1;
        const exitEnd = Math.min(maxEndS, nextStart + 14 + Math.floor(Math.random() * 5));
        this.addLayer2PlatformWithBones(segment, exitLane, nextStart, exitEnd, false, maxEndS);
      }
    } else if (roll < 0.90) {
      // Long Single-Lane Car (18-28m) leaving 2 open ground lanes (+ optional follow-up)
      const shuffled = this.shuffledLanes();
      const laneA = shuffled[0] as -1 | 0 | 1;
      const lenA = Math.min(availSpan, 18 + Math.floor(Math.random() * 11));
      const hasRampA = Math.random() < 0.42 && minStartS - LAYER2_RAMP_LENGTH >= rampFloorS;
      const endA = Math.min(maxEndS, minStartS + lenA);
      if (this.addLayer2PlatformWithBones(segment, laneA, minStartS, endA, hasRampA, maxEndS)) {
        placedAny = true;
      }

      const nextStart = endA + 6 + Math.random() * 3;
      if (nextStart + 13 <= maxEndS) {
        const laneB = shuffled[1] as -1 | 0 | 1;
        const endB = Math.min(maxEndS, nextStart + 14 + Math.floor(Math.random() * 8));
        this.addLayer2PlatformWithBones(
          segment,
          laneB,
          nextStart,
          endB,
          Math.random() < 0.35 && nextStart - LAYER2_RAMP_LENGTH >= rampFloorS,
          maxEndS
        );
      }
    } else {
      // Clean Rooftop Gap Hop (2 platforms separated by 5.5-6.5m jumpable gap)
      const laneA = (Math.floor(Math.random() * 3) - 1) as -1 | 0 | 1;
      const lenA = Math.min(availSpan, 14 + Math.floor(Math.random() * 5));
      const hasRampA = Math.random() < 0.5 && minStartS - LAYER2_RAMP_LENGTH >= rampFloorS;
      const endA = Math.min(maxEndS, minStartS + lenA);
      if (this.addLayer2PlatformWithBones(segment, laneA, minStartS, endA, hasRampA, maxEndS)) {
        placedAny = true;
      }

      const gapStart = endA + 5.5 + Math.random();
      if (gapStart + 12 <= maxEndS) {
        const endB = Math.min(maxEndS, gapStart + 14 + Math.floor(Math.random() * 5));
        this.addLayer2PlatformWithBones(segment, laneA, gapStart, endB, false, maxEndS);
      }
    }

    if (placedAny) {
      this.layer2ConvoyCountThisRun += 1;
    }
    return placedAny;
  }

  private spawnLayer3Rewards(
    segment: TrackSegment,
    startS: number,
    endS: number,
    chunkOffsetStart: number,
    isEndChunk: boolean,
    carryover: Layer3Carryover,
    totalPlacedSpan: number
  ): void {
    const itemY = LAYER3_SKYWAY_Y + LAYER3_BONE_OFFSET_Y;
    const chunkLen = endS - startS;
    if (chunkLen <= 0.5) return;
    const chunkOffsetEnd = chunkOffsetStart + chunkLen;
    const placedTreats: Array<{ s: number; lane: number }> = [];

    const addSkyTreat = (kind: 'salmon' | 'chicken', localS: number, lane: number): void => {
      const clampedS = Math.max(startS + 1.5, Math.min(endS - 1.5, localS));
      this.addCollectible(segment, kind, lane, LANE_OFFSETS[lane + 1], clampedS, itemY);
      placedTreats.push({ s: clampedS, lane });
    };

    // Place dedicated Sky Salmon scheduled inside this chunk (independent of TreatScheduleState!)
    while (carryover.skySalmonSpawnedCount < carryover.skySalmonOffsets.length) {
      const off = carryover.skySalmonOffsets[carryover.skySalmonSpawnedCount];
      if (off > chunkOffsetEnd && !isEndChunk) {
        break;
      }
      const lane =
        carryover.skySalmonSpawnedCount % 2 === 0
          ? 0
          : Math.random() < 0.5
            ? -1
            : 1;
      const localS =
        off < chunkOffsetStart
          ? startS + 2.0
          : off <= chunkOffsetEnd
            ? startS + (off - chunkOffsetStart)
            : endS - 7;
      addSkyTreat('salmon', localS, lane);
      carryover.skySalmonSpawnedCount++;
    }

    // Guarantee >=1 Sky Salmon per Skyway (>=2 on >=200m Skyways) on the end chunk
    const requiredSalmons =
      Math.max(carryover.targetSpanMeters, totalPlacedSpan) >= 200 ? 2 : 1;
    while (isEndChunk && carryover.skySalmonSpawnedCount < requiredSalmons) {
      const fallbackS =
        carryover.skySalmonSpawnedCount === 0
          ? Math.max(startS + 3, endS - 7)
          : Math.max(startS + 3, endS - 15);
      const lane = carryover.skySalmonSpawnedCount === 0 ? 0 : -1;
      addSkyTreat('salmon', fallbackS, lane);
      carryover.skySalmonSpawnedCount++;
    }

    // Place occasional dedicated Sky Chicken if scheduled inside this chunk
    if (
      !carryover.skyChickenSpawned &&
      carryover.skyChickenOffset !== null &&
      (carryover.skyChickenOffset <= chunkOffsetEnd || isEndChunk)
    ) {
      const rawLocalS =
        carryover.skyChickenOffset <= chunkOffsetEnd
          ? startS + (carryover.skyChickenOffset - chunkOffsetStart)
          : Math.max(startS + 4, endS - 11);
      const lane = placedTreats.some((t) => Math.abs(t.s - rawLocalS) < 12 && t.lane === 1)
        ? -1
        : 1;
      addSkyTreat('chicken', rawLocalS, lane);
      carryover.skyChickenSpawned = true;
    }

    const canPlaceBone = (s: number, lane: number): boolean =>
      s >= startS &&
      s <= endS &&
      !placedTreats.some((t) => t.lane === lane && Math.abs(t.s - s) <= 2.0);

    const addSkyBone = (s: number, lane: number): void => {
      if (canPlaceBone(s, lane)) {
        this.addCollectible(segment, 'bone', lane, LANE_OFFSETS[lane + 1], s, itemY);
      }
    };

    // ~2x denser rotating high-reward Sky Bone formations switching every ~26m
    let cursor = startS;
    let bandCount = 0;
    while (cursor <= endS) {
      const bandEnd = Math.min(endS, cursor + 26);
      const formation = (carryover.formationIndex + bandCount) % 3;

      if (formation === 0) {
        // Dense 3-lane weave (step 1.65m + paired side bone every 3rd step)
        let stepIdx = 0;
        for (let bs = cursor; bs <= bandEnd; bs += 1.65) {
          const lane = carryover.ribbonLane;
          addSkyBone(bs, lane);
          if (stepIdx % 3 === 1) {
            const pairLane = lane === 0 ? (stepIdx % 2 === 0 ? -1 : 1) : 0;
            addSkyBone(bs, pairLane);
          }
          stepIdx++;
          if (stepIdx % 3 === 0) {
            let nextLane = lane + carryover.ribbonDir;
            if (nextLane > 1) {
              carryover.ribbonDir = -1;
              nextLane = 0;
            } else if (nextLane < -1) {
              carryover.ribbonDir = 1;
              nextLane = 0;
            }
            carryover.ribbonLane = nextLane;
          }
        }
        cursor = bandEnd + 1.65;
      } else if (formation === 1) {
        // Parallel double-lane bone stream (step 2.05m)
        const pairIdx = (carryover.formationIndex + bandCount + Math.floor(chunkOffsetStart / 30)) % 3;
        const laneA = pairIdx === 0 ? -1 : pairIdx === 1 ? 0 : -1;
        const laneB = pairIdx === 0 ? 0 : pairIdx === 1 ? 1 : 1;
        for (let bs = cursor; bs <= bandEnd; bs += 2.05) {
          addSkyBone(bs, laneA);
          addSkyBone(bs, laneB);
        }
        cursor = bandEnd + 2.05;
      } else {
        // Repeating 3-lane diamond clusters (8 bones per 9.4m cycle)
        for (let ds = cursor; ds <= bandEnd; ds += 9.4) {
          addSkyBone(ds, 0);
          addSkyBone(ds + 1.8, -1);
          addSkyBone(ds + 1.8, 1);
          addSkyBone(ds + 3.6, -1);
          addSkyBone(ds + 3.6, 0);
          addSkyBone(ds + 3.6, 1);
          addSkyBone(ds + 5.4, -1);
          addSkyBone(ds + 5.4, 1);
          addSkyBone(ds + 7.2, 0);
        }
        cursor = bandEnd + 2.2;
      }
      bandCount++;
    }
    carryover.formationIndex = (carryover.formationIndex + bandCount) % 3;
  }

  private populateGameplayItems(
    segment: TrackSegment,
    isFirst: boolean,
    pathDist: number,
    isStraightContinuation: boolean,
    treatSchedule: TreatScheduleState,
    remainingStraightAfterSeg = 0,
    layer3Carryover: Layer3Carryover = createInitialLayer3Carryover(),
    nextDetourEligibleDist = DETOUR_FIRST_MIN_M
  ): {
    treatSchedule: TreatScheduleState;
    layer3Carryover: Layer3Carryover;
    nextDetourEligibleDist: number;
  } {
    const startSafeS = isFirst ? 22 : 11;
    const endSafeS = segment.length - 12.5;
    const isPark = segment.biome === 'park';
    const isGrassLawn = TrackManager.isGrassLawnSegment(segment);
    const isSidewalk = isPark && (segment.parkZone ?? 'sidewalk') === 'sidewalk';
    const sprinklerEndLimit =
      segment.junctionKind === 'straight' ? segment.length - 10 : segment.length - 20;
    const isPostTurnBranch = !isFirst && !isStraightContinuation;
    const postTurnSafeS = isPostTurnBranch ? computePostTurnSafeRunway(this.currentSpeed) : 0;

    // Helper: guarantees an oncoming hazard spawned at spawnS won't reach Totoro before floorS
    const oncomingMeetsAfter = (spawnS: number, hazardSpeed: number, floorS: number): boolean => {
      if (floorS <= 0) return true;
      if (spawnS < floorS + 10) return false;
      const conservativeH = hazardSpeed * 1.06;
      const minR = Math.max(6, this.currentSpeed);
      const distFromTurn = Math.max(0, spawnS - 2.4);
      const predictedMeetS = spawnS - (conservativeH / (minR + conservativeH)) * distFromTurn;
      return predictedMeetS >= floorS;
    };

    // Quick-Turn Combo segments: 0 obstacles under 42m, at most 1 gentle single-lane jumpable obstacle at >= 42m
    if (segment.isQuickTurn) {
      const openBoneLane = Math.floor(Math.random() * 3) - 1;
      const safeBoneEnd = Math.max(8, postTurnSafeS - 5.0);
      const safeBoneCount = safeBoneEnd >= 13.4 ? 4 : safeBoneEnd >= 10.6 ? 3 : 2;
      this.spawnBoneLine(segment, openBoneLane, 5.0, safeBoneCount, 2.8, 0.55);

      const minObsS = Math.max(postTurnSafeS, 22);
      const maxObsS = segment.length - 14;
      if (segment.length >= QUICK_TURN_SINGLE_OBSTACLE_MIN_LEN && minObsS <= maxObsS) {
        const obsS = (minObsS + maxObsS) * 0.5;
        const lane = Math.floor(Math.random() * 3) - 1;
        const centerX = LANE_OFFSETS[lane + 1];
        const r = Math.random();
        let obs: ObstacleInstance;
        if (segment.biome === 'canyon') {
          obs =
            r < 0.38
              ? createCactusObstacle(obsS, lane, centerX, 1)
              : r < 0.70
                ? createWagonWheelObstacle(obsS, lane, centerX)
                : createDesertRockObstacle(obsS, lane, centerX, 1);
        } else if (segment.biome === 'alley') {
          obs =
            r < 0.36
              ? createTrashbagsObstacle(obsS, lane, centerX)
              : r < 0.70
                ? createMilkCratesObstacle(obsS, lane, centerX, 1)
                : createSawhorseObstacle(obsS, lane, centerX, 1);
        } else if (segment.biome === 'alps') {
          obs =
            r < 0.36
              ? createSnowmanObstacle(obsS, lane, centerX)
              : r < 0.70
                ? createSkiRackObstacle(obsS, lane, centerX, 1)
                : createIceBlockObstacle(obsS, lane, centerX);
        } else {
          obs =
            r < 0.28
              ? createHydrantObstacle(obsS, lane, centerX)
              : r < 0.56
                ? createParkBenchObstacle(obsS, lane, centerX)
                : r < 0.80
                  ? createParkConesObstacle(obsS, lane, centerX, 1)
                  : createHurdleObstacle(obsS, lane, centerX, 1);
        }
        this.addObstacle(segment, obs);
        const altLane = this.shuffledLanes().find((l) => l !== lane) ?? 0;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          obsS,
          altLane,
          0.72,
          lane,
          0,
          0,
          0,
          0,
          obsS
        );
      } else if (segment.length - 18 >= safeBoneEnd + 5.5) {
        const midLane = this.shuffledLanes().find((l) => l !== openBoneLane) ?? openBoneLane;
        this.spawnBoneLine(segment, midLane, safeBoneEnd + 4.5, 3, 2.8, 0.55);
      }

      if (segment.junctionKind !== 'straight') {
        const turnHintLane =
          segment.junctionKind === 'left' ? -1 : segment.junctionKind === 'right' ? 1 : 0;
        this.spawnBoneLine(segment, turnHintLane, segment.length - 8.5, 3, 2.6, 0.55);
      }
      return { treatSchedule, layer3Carryover, nextDetourEligibleDist };
    }

    let cursor: number;
    let openingAnvilRowIdx = 0;

    if (isFirst) {
      const baseOpeningMin =
        this.pace === 'turbo' ? OPENING_SAFE_RUNWAY_TURBO_MIN_M : OPENING_SAFE_RUNWAY_MIN_M;
      const firstObstacleStartS = baseOpeningMin + Math.random() * OPENING_SAFE_RUNWAY_JITTER_M;
      this.spawnRandomizedOpeningBones(segment, firstObstacleStartS);
      cursor = firstObstacleStartS;
      openingAnvilRowIdx = Math.random() < 0.5 ? 1 : 2;
    } else if (isPostTurnBranch) {
      cursor = postTurnSafeS;
    } else {
      cursor = startSafeS + 2;
    }

    let rowIdx = 0;
    const baseAllowIncoming = !segment.isQuickTurn && segment.length >= INCOMING_HAZARD_MIN_SEG_LEN;
    const eventStart = Math.max(24, postTurnSafeS);

    // 400m+ surface-matched Park set-piece events: Sprinklers on grass lawn, Ice Cream Rush on sidewalk
    const hasIncomingLayer3 =
      layer3Carryover.remainingSkywayMeters > 0 || layer3Carryover.dropOffClearUntilS > 0;
    const hasSprinklerGauntlet =
      !isFirst &&
      !hasIncomingLayer3 &&
      isGrassLawn &&
      !segment.isQuickTurn &&
      pathDist >= 385 &&
      baseAllowIncoming &&
      sprinklerEndLimit >= eventStart + 4;
    const isStraightSegForRush = segment.junctionKind === 'straight';
    const rushS2Candidate = segment.length - (isStraightSegForRush ? 4 : 8);
    const rushS1Candidate = rushS2Candidate - 12;
    const hasIceCreamRush =
      !isFirst &&
      !hasIncomingLayer3 &&
      isSidewalk &&
      !segment.isQuickTurn &&
      pathDist >= 385 &&
      segment.length >= 60 &&
      (!isPostTurnBranch ||
        (rushS1Candidate >= 34 &&
          oncomingMeetsAfter(
            rushS1Candidate,
            getOncomingHazardSpeed('icecream_rush', pathDist + rushS1Candidate, this.pace),
            postTurnSafeS
          )));
    const isCanyonBiome = segment.biome === 'canyon';
    const isAlleyBiome = segment.biome === 'alley';
    const isAlpsBiome = segment.biome === 'alps';
    const hasSlope = Boolean(segment.slopeProfile);
    const hasMineCartRush =
      !isFirst &&
      !hasIncomingLayer3 &&
      isCanyonBiome &&
      !segment.isQuickTurn &&
      pathDist >= Math.max(385, this.nextMineCartRushDist) &&
      segment.length >= 60 &&
      (!isPostTurnBranch ||
        (rushS1Candidate >= 34 &&
          oncomingMeetsAfter(
            rushS1Candidate,
            getOncomingHazardSpeed('minecart', pathDist + rushS1Candidate, this.pace),
            postTurnSafeS
          )));
    if (hasMineCartRush) {
      this.nextMineCartRushDist = pathDist + 165;
    }
    const hasPenguinRush =
      !isFirst &&
      !hasIncomingLayer3 &&
      isAlpsBiome &&
      !segment.isQuickTurn &&
      pathDist >= Math.max(385, this.nextPenguinRushDist) &&
      segment.length >= INCOMING_HAZARD_MIN_SEG_LEN &&
      (!isPostTurnBranch ||
        (rushS1Candidate >= 34 &&
          oncomingMeetsAfter(
            rushS1Candidate,
            getOncomingHazardSpeed('penguin', pathDist + rushS1Candidate, this.pace),
            postTurnSafeS
          )));
    if (hasPenguinRush) {
      this.nextPenguinRushDist = pathDist + 165;
    }
    const hasSteamVentGauntlet =
      !isFirst &&
      !hasIncomingLayer3 &&
      isAlleyBiome &&
      !segment.isQuickTurn &&
      pathDist >= Math.max(385, this.nextSteamVentGauntletDist) &&
      baseAllowIncoming &&
      sprinklerEndLimit >= eventStart + 4;
    if (hasSteamVentGauntlet) {
      this.nextSteamVentGauntletDist = pathDist + 165;
    }
    const hasParkSetPiece =
      hasSprinklerGauntlet ||
      hasSteamVentGauntlet ||
      hasIceCreamRush ||
      hasMineCartRush ||
      hasPenguinRush;

    if (isAlpsBiome && !isFirst && !segment.isQuickTurn) {
      this.spawnIceDriftStrips(segment, Math.max(12, postTurnSafeS));
    }

    // Layer 3: Rare Long Elevated High Skyway Deck (y = 5.6, 140-260m across chained straights)
    const reservedClearZones: Array<[number, number]> = [];
    let trampLaneExcluded: number | null = null;
    if (layer3Carryover.dropOffClearUntilS > 0) {
      reservedClearZones.push([0, Math.min(segment.length, layer3Carryover.dropOffClearUntilS)]);
      layer3Carryover.dropOffClearUntilS = 0;
    }
    const isInReservedZone = (s: number, padBefore = 0, padAfter = 0): boolean =>
      reservedClearZones.some(([z0, z1]) => s >= z0 - padBefore && s <= z1 + padAfter);

    if (layer3Carryover.remainingSkywayMeters > 0) {
      const maxEndS =
        segment.junctionKind === 'straight'
          ? segment.length
          : segment.length - LAYER3_TURN_END_CLEARANCE;
      if (maxEndS >= 10) {
        const canContinueToNext =
          segment.junctionKind === 'straight' &&
          (layer3Carryover.remainingSkywayMeters >= segment.length + 12 ||
            (layer3Carryover.remainingSkywayMeters > segment.length &&
              layer3Carryover.placedSpanMeters + segment.length < LAYER3_MIN_SPAN_M));
        const chunkEndS = canContinueToNext
          ? segment.length
          : Math.min(maxEndS, Math.max(12, layer3Carryover.remainingSkywayMeters));
        const isEndChunk = !canContinueToNext;
        const skyway: Layer3SkywayInstance = createLayer3SkywayChunk(
          this.nextLayer3Id++,
          layer3Carryover.skywayGroupId,
          segment.biome,
          0,
          chunkEndS,
          false,
          isEndChunk,
          null,
          layer3Carryover.isGlideSecret
        );
        segment.group.add(skyway.mesh);
        segment.layer3Skyways.push(skyway);

        const chunkOffsetStart = layer3Carryover.placedSpanMeters;
        layer3Carryover.placedSpanMeters += chunkEndS;

        this.spawnLayer3Rewards(
          segment,
          2.0,
          chunkEndS - (isEndChunk ? 2.8 : 1.0),
          chunkOffsetStart,
          isEndChunk,
          layer3Carryover,
          layer3Carryover.placedSpanMeters
        );

        if (canContinueToNext) {
          layer3Carryover.remainingSkywayMeters -= chunkEndS;
        } else {
          const dropEnd = chunkEndS + 16;
          reservedClearZones.push([Math.max(0, chunkEndS - 2), Math.min(segment.length, dropEnd)]);
          if (dropEnd > segment.length && segment.junctionKind === 'straight') {
            layer3Carryover.dropOffClearUntilS = dropEnd - segment.length;
          }
          layer3Carryover.remainingSkywayMeters = 0;
          layer3Carryover.isGlideSecret = false;
          layer3Carryover.placedSpanMeters = 0;
          layer3Carryover.targetSpanMeters = 0;
          layer3Carryover.skySalmonOffsets = [];
          layer3Carryover.skyChickenOffset = null;
          layer3Carryover.skySalmonSpawnedCount = 0;
          layer3Carryover.skyChickenSpawned = false;
          const cadence =
            LAYER3_CADENCE_MIN_M +
            Math.floor(Math.random() * (LAYER3_CADENCE_MAX_M - LAYER3_CADENCE_MIN_M + 1));
          layer3Carryover.nextEligibleDist = pathDist + chunkEndS + cadence;
        }
      } else {
        layer3Carryover.remainingSkywayMeters = 0;
        layer3Carryover.isGlideSecret = false;
        layer3Carryover.placedSpanMeters = 0;
        layer3Carryover.targetSpanMeters = 0;
        layer3Carryover.skySalmonOffsets = [];
        layer3Carryover.skyChickenOffset = null;
        layer3Carryover.skySalmonSpawnedCount = 0;
        layer3Carryover.skyChickenSpawned = false;
      }
    } else if (
      !isFirst &&
      !hasSlope &&
      !segment.isQuickTurn &&
      !hasParkSetPiece &&
      segment.secretDetours.length === 0 &&
      pathDist >= layer3Carryover.nextEligibleDist &&
      segment.junctionKind === 'straight'
    ) {
      const trampS = isPostTurnBranch ? Math.max(12, Math.round(postTurnSafeS)) : 12;
      const startS = trampS + LAYER3_TRAMPOLINE_LEAD;
      const maxUsableSpan =
        segment.length + remainingStraightAfterSeg - startS - LAYER3_TURN_END_CLEARANCE;
      if (maxUsableSpan >= LAYER3_MIN_SPAN_M) {
        const isGlideSecret = Math.random() >= LAYER3_TRAMPOLINE_SPAWN_CHANCE;
        const rolledSpan =
          LAYER3_MIN_SPAN_M +
          Math.floor(Math.random() * (LAYER3_MAX_SPAN_M - LAYER3_MIN_SPAN_M + 1));
        const targetSpan = Math.min(LAYER3_MAX_SPAN_M, maxUsableSpan, rolledSpan);
        const chunkLen = segment.length - startS;
        const finishesHere = targetSpan <= chunkLen;
        const endS = finishesHere ? startS + targetSpan : segment.length;

        const trampLane = Math.floor(Math.random() * 3) - 1;
        let tramp = null;
        if (!isGlideSecret) {
          trampLaneExcluded = trampLane;
          tramp = createAcmeTrampoline(
            this.nextLayer3Id,
            trampS,
            trampLane,
            LANE_OFFSETS[trampLane + 1]
          );
          segment.group.add(tramp.mesh);
          segment.trampolines.push(tramp);

          // 3 bright lead-in guide bones straight into the ACME Super Trampoline
          this.spawnBoneLine(segment, trampLane, trampS - 6.0, 3, 2.0, 0.55);
          reservedClearZones.push([trampS - 6, trampS + 8]);
        }

        const groupId = this.nextLayer3GroupId++;
        const skyway: Layer3SkywayInstance = createLayer3SkywayChunk(
          this.nextLayer3Id++,
          groupId,
          segment.biome,
          startS,
          endS,
          true,
          finishesHere,
          tramp,
          isGlideSecret
        );
        segment.group.add(skyway.mesh);
        segment.layer3Skyways.push(skyway);

        // Plan dedicated Sky Bonus Treats along [0, targetSpan] (100% independent of TreatScheduleState)
        const skySalmonOffsets =
          targetSpan >= 200
            ? [Math.round(targetSpan * 0.30), Math.round(targetSpan * 0.74)]
            : [Math.round(targetSpan * 0.48)];
        let skyChickenOffset: number | null = null;
        if (targetSpan >= 210 || (targetSpan >= 175 && Math.random() < 0.65)) {
          const candidate = Math.round(targetSpan * 0.54);
          const safeOffset = skySalmonOffsets.every((o) => Math.abs(o - candidate) >= 18)
            ? candidate
            : Math.round(targetSpan * 0.52);
          skyChickenOffset = safeOffset;
        }

        layer3Carryover.skywayGroupId = groupId;
        layer3Carryover.isGlideSecret = isGlideSecret;
        layer3Carryover.targetSpanMeters = targetSpan;
        layer3Carryover.placedSpanMeters = endS - startS;
        layer3Carryover.formationIndex = Math.floor(Math.random() * 3);
        layer3Carryover.skySalmonOffsets = skySalmonOffsets;
        layer3Carryover.skyChickenOffset = skyChickenOffset;
        layer3Carryover.skySalmonSpawnedCount = 0;
        layer3Carryover.skyChickenSpawned = false;
        layer3Carryover.ribbonLane = trampLane;
        layer3Carryover.ribbonDir = Math.random() < 0.5 ? -1 : 1;

        this.spawnLayer3Rewards(
          segment,
          startS + 2.0,
          endS - (finishesHere ? 2.8 : 1.0),
          0,
          finishesHere,
          layer3Carryover,
          layer3Carryover.placedSpanMeters
        );

        if (finishesHere) {
          const dropEnd = endS + 16;
          reservedClearZones.push([Math.max(0, endS - 2), Math.min(segment.length, dropEnd)]);
          if (dropEnd > segment.length && segment.junctionKind === 'straight') {
            layer3Carryover.dropOffClearUntilS = dropEnd - segment.length;
          }
          layer3Carryover.remainingSkywayMeters = 0;
          layer3Carryover.isGlideSecret = false;
          layer3Carryover.placedSpanMeters = 0;
          layer3Carryover.targetSpanMeters = 0;
          layer3Carryover.skySalmonOffsets = [];
          layer3Carryover.skyChickenOffset = null;
          layer3Carryover.skySalmonSpawnedCount = 0;
          layer3Carryover.skyChickenSpawned = false;
          const cadence =
            LAYER3_CADENCE_MIN_M +
            Math.floor(Math.random() * (LAYER3_CADENCE_MAX_M - LAYER3_CADENCE_MIN_M + 1));
          layer3Carryover.nextEligibleDist = pathDist + endS + cadence;
        } else {
          layer3Carryover.remainingSkywayMeters = targetSpan - chunkLen;
        }
      }
    }

    // Layer 2: Frequent 1- and 2-lane jumpable Rooftop Platform convoys (y = 2.0)
    // Strictly leaves >= 1 ground lane open sky at EVERY S coordinate
    let spawnedLayer2 = false;
    const canHostLayer2 =
      !isFirst &&
      !hasSlope &&
      !segment.isQuickTurn &&
      segment.length >= 50 &&
      !hasParkSetPiece;
    if (
      canHostLayer2 &&
      (this.layer2ConvoyCountThisRun === 0 || Math.random() < 0.75)
    ) {
      spawnedLayer2 = this.spawnLayer2Convoy(
        segment,
        isStraightContinuation,
        reservedClearZones,
        postTurnSafeS
      );
    }

    if (!isFirst && !spawnedLayer2) {
      const enterLane = Math.floor(Math.random() * 3) - 1;
      if (isPostTurnBranch) {
        if (!isInReservedZone(5.5, 1, 10)) {
          this.spawnBoneLine(segment, enterLane, 5.5, 4, 3.0, 0.55);
        }
      } else {
        const startBoneS = segment.isQuickTurn ? 5.0 : 4.5;
        if (!isInReservedZone(startBoneS, 1, 4)) {
          this.spawnBoneLine(segment, enterLane, startBoneS, 2, 2.8, 0.55);
        }
      }
    }

    // Keep Layer 2 platforms clear of the off-road Secret Detour fork approach on detour.side
    if (segment.secretDetours.length > 0 && segment.lanePlatforms.length > 0) {
      const keptPlatforms: LanePlatformInstance[] = [];
      for (const plat of segment.lanePlatforms) {
        const blocksFork = segment.secretDetours.some(
          (d) =>
            plat.lane === d.side &&
            plat.endS >= d.forkS - 8 &&
            plat.startS <= d.forkS + 10
        );
        if (blocksFork) {
          segment.group.remove(plat.mesh);
          disposeObject3DResources(plat.mesh);
        } else {
          keptPlatforms.push(plat);
        }
      }
      segment.lanePlatforms = keptPlatforms;
    }

    // Lanes completely free of Layer 2 platforms & trampolines (off-road Secret Detours leave all 3 main lanes clear)
    const unoccupiedLanes = [-1, 0, 1].filter(
      (l) => l !== trampLaneExcluded && !segment.lanePlatforms.some((p) => p.lane === l)
    );
    const allowIncoming = baseAllowIncoming && unoccupiedLanes.length > 0;

    if (hasSprinklerGauntlet || hasSteamVentGauntlet) {
      const makeGauntletHazard = (
        gS: number,
        gLane: number,
        gX: number,
        span: 1 | 2
      ): ObstacleInstance =>
        hasSteamVentGauntlet
          ? createSteamVentObstacle(gS, gLane, gX, span)
          : createSprinklerObstacle(gS, gLane, gX, span);
      let gauntletPrevRow: { lanes: [RowLaneSlot, RowLaneSlot, RowLaneSlot]; s: number } | null = null;
      while (cursor < eventStart - 12) {
        const rowS = cursor;
        const res = this.spawnObstaclePatternRow(
          segment,
          cursor,
          pathDist,
          treatSchedule,
          false,
          false,
          false,
          gauntletPrevRow
        );
        cursor = res.nextS;
        gauntletPrevRow = { lanes: res.rowLanes, s: rowS };
        rowIdx++;
      }

      const safeEventS = Math.min(sprinklerEndLimit, Math.max(eventStart, cursor));
      const pair = Math.random() < 0.5 ? -0.5 : 0.5;
      const openLane = pair < 0 ? 1 : -1;
      this.addObstacle(
        segment,
        makeGauntletHazard(safeEventS, pair, pair * LANE_WIDTH, 2)
      );
      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        safeEventS,
        openLane,
        0.72,
        openLane,
        safeEventS - 2.4,
        3,
        2.4,
        0.55
      );

      const s2 = Math.min(sprinklerEndLimit, safeEventS + 15);
      if (s2 > safeEventS + 10) {
        this.addObstacle(
          segment,
          makeGauntletHazard(s2, openLane, LANE_OFFSETS[openLane + 1], 1)
        );
        const altLane = this.shuffledLanes().find((l) => l !== openLane) ?? 0;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s2,
          altLane,
          0.72,
          openLane,
          0,
          0,
          0,
          0,
          s2
        );
        cursor = s2 + 13;
      } else {
        cursor = safeEventS + 13;
      }
    } else if (hasIceCreamRush || hasMineCartRush || hasPenguinRush) {
      const isRushMineCart = hasMineCartRush;
      const isRushPenguin = hasPenguinRush;
      const rushKind: OncomingObstacleKind = isRushMineCart
        ? 'minecart'
        : isRushPenguin
          ? 'penguin'
          : 'icecream_rush';
      const isStraightSeg = segment.junctionKind === 'straight';
      const rushS2 = segment.length - (isStraightSeg ? 4 : 8);
      const rushS1 = rushS2 - 12;
      const lanes1 = this.shuffledLanes();
      const lane1 = lanes1[0];
      const otherLanes1 = lanes1.slice(1);
      const lane2 = otherLanes1[Math.floor(Math.random() * otherLanes1.length)];

      if (rushS1 >= 34) {
        const speed1 = getOncomingHazardSpeed(rushKind, pathDist + rushS1, this.pace);
        const rush1 = isRushMineCart
          ? createMineCartObstacle(rushS1, lane1, LANE_OFFSETS[lane1 + 1], speed1)
          : isRushPenguin
            ? createPenguinObstacle(rushS1, lane1, LANE_OFFSETS[lane1 + 1], speed1)
            : createIceCreamRushObstacle(rushS1, lane1, LANE_OFFSETS[lane1 + 1], speed1);
        rush1.oncomingMinMeetS = isStraightContinuation
          ? ONCOMING_LOOKAHEAD_MIN_MEET_S
          : Math.max(6, postTurnSafeS);
        this.addObstacle(segment, rush1);
        const expectedMeet1 = isStraightContinuation
          ? ONCOMING_LOOKAHEAD_MIN_MEET_S + 2
          : Math.max(16, postTurnSafeS + 2);
        const safeLane1 = otherLanes1[Math.floor(Math.random() * otherLanes1.length)];
        const slot1S = Math.max(12, expectedMeet1 - 2);
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          slot1S,
          safeLane1,
          0.72,
          safeLane1,
          Math.max(10, expectedMeet1 - 4),
          3,
          2.6,
          0.55
        );
      }

      if (rushS2 > rushS1 + 6 && rushS2 <= segment.length - 4) {
        const speed2 = getOncomingHazardSpeed(rushKind, pathDist + rushS2, this.pace);
        const rush2 = isRushMineCart
          ? createMineCartObstacle(rushS2, lane2, LANE_OFFSETS[lane2 + 1], speed2)
          : isRushPenguin
            ? createPenguinObstacle(rushS2, lane2, LANE_OFFSETS[lane2 + 1], speed2)
            : createIceCreamRushObstacle(rushS2, lane2, LANE_OFFSETS[lane2 + 1], speed2);
        rush2.oncomingMinMeetS = isStraightContinuation
          ? ONCOMING_LOOKAHEAD_MIN_MEET_S + 12
          : Math.max(14, postTurnSafeS + 8);
        this.addObstacle(segment, rush2);
        const safeFinal = this.shuffledLanes().find((l) => l !== lane2) ?? 0;
        const expectedMeet2 = isStraightContinuation ? ONCOMING_LOOKAHEAD_MIN_MEET_S + 14 : 26;
        const slot2S = Math.max(18, expectedMeet2 - 2);
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          slot2S,
          safeFinal,
          0.72,
          safeFinal,
          Math.max(14, expectedMeet2 - 4),
          3,
          2.6,
          0.55
        );
      }
      cursor = endSafeS;
    }

    // Far-end oncoming hazard placement + static-obstacle clearance corridor
    let clearMinS = -1;
    let clearMaxS = -1;
    let pendingOncomingReward: {
      treatS: number;
      treatLane: number;
      treatY: number;
      boneLane: number;
      boneStartS: number;
      boneCount: number;
      boneStepS: number;
      boneY: number;
    } | null = null;

    const preset = PACE_PRESETS[this.pace];
    if (reservedClearZones.length === 0 && !hasParkSetPiece && allowIncoming && !segment.isQuickTurn) {
      const farS = segment.junctionKind === 'straight' ? segment.length - 6 : segment.length - 10;
      const absDist = pathDist + farS;
      const segIntensity = computeEndgameIntensity(absDist, this.pace);
      const allowBallHere = !isFirst && absDist >= preset.ballStartDist;

      const isAlley = segment.biome === 'alley';
      const isAlps = segment.biome === 'alps';
      let chosenKind: OncomingObstacleKind | null = null;
      if (isFirst) {
        if (isPark && !isStraightContinuation && farS >= 52 && Math.random() < 0.6) {
          const previewSpeed = getOncomingHazardSpeed('rccar', absDist, this.pace);
          const previewMeetS =
            farS * (this.currentSpeed / Math.max(1, this.currentSpeed + previewSpeed));
          if (previewMeetS - ONCOMING_CLEARANCE_PAD > cursor + 4) {
            chosenKind = 'rccar';
          }
        }
      } else if (isPark) {
        if (isGrassLawn) {
          if (!isStraightContinuation && farS >= 50) {
            const previewSpeed = getOncomingHazardSpeed('rccar', absDist, this.pace);
            const previewMeetS =
              farS * (this.currentSpeed / Math.max(1, this.currentSpeed + previewSpeed));
            if (previewMeetS - ONCOMING_CLEARANCE_PAD > 22 && Math.random() < 0.34 + 0.16 * segIntensity) {
              chosenKind = allowBallHere && Math.random() < 0.38 ? 'tennisball' : 'rccar';
            }
          }
        } else if (Math.random() < 0.54 + 0.16 * segIntensity) {
          chosenKind = allowBallHere && Math.random() < 0.42 ? 'tennisball' : 'rccar';
        }
      } else if (isAlley) {
        if (Math.random() < 0.56 + 0.16 * segIntensity) {
          chosenKind = 'trashcan';
        }
      } else if (isAlps) {
        if (Math.random() < 0.56 + 0.16 * segIntensity) {
          chosenKind = Math.random() < 0.60 ? 'penguin' : 'snowball';
        }
      } else if (allowBallHere && Math.random() < 0.46 + 0.18 * segIntensity) {
        // Pure Wild West Canyon oncoming hazards (zero suburban tennis balls!)
        chosenKind = Math.random() < 0.60 ? 'rollingboulder' : 'minecart';
      }

      if (chosenKind) {
        const hazardSpeed = getOncomingHazardSpeed(chosenKind, absDist, this.pace);
        if (isPostTurnBranch && !oncomingMeetsAfter(farS, hazardSpeed, postTurnSafeS)) {
          chosenKind = null;
        }
      }

      if (chosenKind) {
        const hazardSpeed = getOncomingHazardSpeed(chosenKind, absDist, this.pace);
        const expectedMeetS = isStraightContinuation
          ? ONCOMING_LOOKAHEAD_MIN_MEET_S + 4
          : farS * (this.currentSpeed / Math.max(1, this.currentSpeed + hazardSpeed));
        const minMeetS = isStraightContinuation
          ? ONCOMING_LOOKAHEAD_MIN_MEET_S
          : isFirst
            ? Math.max(cursor + 4, expectedMeetS * 0.55)
            : Math.max(6, postTurnSafeS);

        clearMinS = isStraightContinuation
          ? 0
          : Math.max(0, expectedMeetS - ONCOMING_CLEARANCE_PAD);
        clearMaxS = Math.min(segment.length - 8, expectedMeetS + ONCOMING_CLEARANCE_PAD);

        // Strictly pick oncoming hazard lane from lanes unoccupied by Layer 2 platforms
        const lane = unoccupiedLanes[Math.floor(Math.random() * unoccupiedLanes.length)];
        const centerX = LANE_OFFSETS[lane + 1];
        const safePool = unoccupiedLanes.filter((l) => l !== lane);
        const safeLane =
          safePool.length > 0
            ? safePool[Math.floor(Math.random() * safePool.length)]
            : lane;

        if (chosenKind === 'rccar') {
          this.spawnRcCarWithKid(segment, farS, lane, hazardSpeed, minMeetS);
          const minTreatS = isFirst ? cursor : 11;
          const treatS = Math.max(minTreatS, Math.min(farS - 6, expectedMeetS - 3));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: lane,
            boneStartS: Math.max(8, treatS - 3),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else if (chosenKind === 'trashcan') {
          const canObs = createTrashcanObstacle(farS, lane, centerX, hazardSpeed);
          canObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, canObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 2.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: lane,
            boneStartS: Math.max(8, treatS - 3),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else if (chosenKind === 'penguin') {
          const pengObs = createPenguinObstacle(farS, lane, centerX, hazardSpeed);
          pengObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, pengObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 2.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: lane,
            boneStartS: Math.max(8, treatS - 3),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else if (chosenKind === 'snowball') {
          const ballObs = createSnowballObstacle(farS, lane, centerX, hazardSpeed);
          ballObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, ballObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 1.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: safeLane,
            boneStartS: Math.max(8, treatS - 2.6),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else if (chosenKind === 'rollingboulder') {
          const boulderObs = createRollingBoulderObstacle(farS, lane, centerX, hazardSpeed);
          boulderObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, boulderObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 1.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: safeLane,
            boneStartS: Math.max(8, treatS - 2.6),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else if (chosenKind === 'minecart') {
          const cartObs = createMineCartObstacle(farS, lane, centerX, hazardSpeed);
          cartObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, cartObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 1.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: safeLane,
            boneStartS: Math.max(8, treatS - 2.6),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        } else {
          const ballObs = createTennisBallObstacle(farS, lane, centerX, hazardSpeed);
          ballObs.oncomingMinMeetS = minMeetS;
          this.addObstacle(segment, ballObs);
          const treatS = Math.max(11, Math.min(farS - 6, expectedMeetS - 1.5));
          pendingOncomingReward = {
            treatS,
            treatLane: safeLane,
            treatY: 0.72,
            boneLane: safeLane,
            boneStartS: Math.max(8, treatS - 2.6),
            boneCount: 3,
            boneStepS: 2.5,
            boneY: 0.55,
          };
        }
      }
    }

    const hasSkyDrops =
      segment.biome === 'canyon' || segment.biome === 'alley' || segment.biome === 'alps';
    let deferredAnvil = false;
    let prevRowState: { lanes: [RowLaneSlot, RowLaneSlot, RowLaneSlot]; s: number } | null = null;
    while (cursor < endSafeS - 4) {
      if (pendingOncomingReward && cursor >= pendingOncomingReward.treatS) {
        const rewardLaneFree = !this.isLaneBlockedByLayer2(
          segment.lanePlatforms,
          pendingOncomingReward.treatLane,
          pendingOncomingReward.treatS,
          2,
          2
        );
        const boneLaneFree = !this.isLaneBlockedByLayer2(
          segment.lanePlatforms,
          pendingOncomingReward.boneLane,
          pendingOncomingReward.boneStartS,
          2,
          2
        );
        if (rewardLaneFree) {
          this.spawnScheduledOrBones(
            segment,
            treatSchedule,
            pathDist,
            pendingOncomingReward.treatS,
            pendingOncomingReward.treatLane,
            pendingOncomingReward.treatY,
            boneLaneFree ? pendingOncomingReward.boneLane : pendingOncomingReward.treatLane,
            pendingOncomingReward.boneStartS,
            pendingOncomingReward.boneCount,
            pendingOncomingReward.boneStepS,
            pendingOncomingReward.boneY
          );
        }
        pendingOncomingReward = null;
      }

      if (isInReservedZone(cursor, 2.5, 2.5)) {
        const hitZone = reservedClearZones.find(
          ([z0, z1]) => cursor >= z0 - 2.5 && cursor <= z1 + 2.5
        );
        cursor = hitZone ? hitZone[1] + 4.5 : cursor + 6;
        prevRowState = null;
        continue;
      }

      if (clearMaxS >= 0 && cursor >= clearMinS - 6 && cursor <= clearMaxS + 4) {
        if (hasSkyDrops && !segment.isQuickTurn && rowIdx === openingAnvilRowIdx) {
          deferredAnvil = true;
        }
        cursor = Math.max(cursor + 8, clearMaxS + 6);
        prevRowState = null;
        rowIdx++;
        continue;
      }

      const underLayer3 = segment.layer3Skyways.some(
        (p) => cursor >= p.startS - 4 && cursor <= p.endS + 4
      );
      const isGentleOpeningRow = isFirst && rowIdx === 0;
      const forceAnvil =
        !isGentleOpeningRow &&
        hasSkyDrops &&
        !segment.isQuickTurn &&
        !underLayer3 &&
        (rowIdx === openingAnvilRowIdx || deferredAnvil);
      deferredAnvil = false;
      const forceSprinkler =
        !isGentleOpeningRow &&
        isGrassLawn &&
        !segment.isQuickTurn &&
        !hasParkSetPiece &&
        rowIdx === 0 &&
        cursor <= sprinklerEndLimit;
      const rowS = cursor;
      const rowRes = this.spawnObstaclePatternRow(
        segment,
        cursor,
        pathDist,
        treatSchedule,
        forceAnvil,
        forceSprinkler,
        isGentleOpeningRow,
        prevRowState
      );
      cursor = rowRes.nextS;
      prevRowState = { lanes: rowRes.rowLanes, s: rowS };
      rowIdx++;
    }

    if (pendingOncomingReward) {
      const rewardLaneFree = !this.isLaneBlockedByLayer2(
        segment.lanePlatforms,
        pendingOncomingReward.treatLane,
        pendingOncomingReward.treatS,
        2,
        2
      );
      const boneLaneFree = !this.isLaneBlockedByLayer2(
        segment.lanePlatforms,
        pendingOncomingReward.boneLane,
        pendingOncomingReward.boneStartS,
        2,
        2
      );
      if (rewardLaneFree) {
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          pendingOncomingReward.treatS,
          pendingOncomingReward.treatLane,
          pendingOncomingReward.treatY,
          boneLaneFree ? pendingOncomingReward.boneLane : pendingOncomingReward.treatLane,
          pendingOncomingReward.boneStartS,
          pendingOncomingReward.boneCount,
          pendingOncomingReward.boneStepS,
          pendingOncomingReward.boneY
        );
      }
      pendingOncomingReward = null;
    }

    if (segment.junctionKind !== 'straight') {
      const turnHintLane =
        segment.junctionKind === 'left' ? -1 : segment.junctionKind === 'right' ? 1 : 0;
      this.spawnBoneLine(segment, turnHintLane, segment.length - 8.5, 3, 2.6, 0.55);
    }

    return { treatSchedule, layer3Carryover, nextDetourEligibleDist };
  }

  private spawnObstaclePatternRow(
    segment: TrackSegment,
    s: number,
    pathDist: number,
    treatSchedule: TreatScheduleState,
    forceAnvil = false,
    forceSprinkler = false,
    isGentleOpeningRow = false,
    prevRow: { lanes: [RowLaneSlot, RowLaneSlot, RowLaneSlot]; s: number } | null = null
  ): { nextS: number; rowLanes: [RowLaneSlot, RowLaneSlot, RowLaneSlot] } {
    const absDist = pathDist + s;
    const isCanyon = segment.biome === 'canyon';
    const isAlley = segment.biome === 'alley';
    const isAlps = segment.biome === 'alps';
    const hasSkyDrops = isCanyon || isAlley || isAlps;
    const createSkyDrop = (dropS: number, dropLane: number, dropX: number, audio: boolean) =>
      isAlley
        ? createFallingPianoObstacle(dropS, dropLane, dropX, audio)
        : isAlps
          ? createFallingIcicleObstacle(dropS, dropLane, dropX, audio)
          : createFallingAnvilObstacle(dropS, dropLane, dropX, audio);
    const createBlocker = (bS: number, bLane: number, bX: number): ObstacleInstance => {
      if (isAlps) {
        const r = Math.random();
        return r < 0.36
          ? createIglooObstacle(bS, bLane, bX)
          : r < 0.70
            ? createLogPileObstacle(bS, bLane, bX)
            : createCocoaBarrelsObstacle(bS, bLane, bX);
      }
      if (isAlley) {
        const r = Math.random();
        return r < 0.36
          ? createDumpsterObstacle(bS, bLane, bX)
          : r < 0.70
            ? createCardboardStackObstacle(bS, bLane, bX)
            : createNewsstandObstacle(bS, bLane, bX);
      }
      if (isCanyon) {
        const r = Math.random();
        return r < 0.36
          ? createCanyonBoulderObstacle(bS, bLane, bX)
          : r < 0.72
            ? createTntBarrelsObstacle(bS, bLane, bX)
            : createStagecoachObstacle(bS, bLane, bX);
      }
      const r = Math.random();
      return r < 0.45
        ? createParkCartObstacle(bS, bLane, bX)
        : r < 0.78
          ? createDoghouseObstacle(bS, bLane, bX)
          : createAcmeCratesObstacle(bS, bLane, bX);
    };
    const createAlpsJump = (
      jS: number,
      jLane: number,
      jX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance => {
      if (spanLanes === 2) {
        return createSkiRackObstacle(jS, jLane, jX, 2);
      }
      const r = Math.random();
      return r < 0.36
        ? createSnowmanObstacle(jS, jLane, jX)
        : r < 0.70
          ? createSkiRackObstacle(jS, jLane, jX, 1)
          : createIceBlockObstacle(jS, jLane, jX);
    };
    const createAlpsSlide = (
      oS: number,
      oLane: number,
      oX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance =>
      Math.random() < 0.52
        ? createSkiLiftArchObstacle(oS, oLane, oX, spanLanes)
        : createSlalomBannerObstacle(oS, oLane, oX, spanLanes);
    const createCanyonJump = (
      jS: number,
      jLane: number,
      jX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance => {
      if (spanLanes === 2) {
        return Math.random() < 0.52
          ? createCactusObstacle(jS, jLane, jX, 2)
          : createDesertRockObstacle(jS, jLane, jX, 2);
      }
      const r = Math.random();
      return r < 0.38
        ? createCactusObstacle(jS, jLane, jX, 1)
        : r < 0.70
          ? createWagonWheelObstacle(jS, jLane, jX)
          : createDesertRockObstacle(jS, jLane, jX, 1);
    };
    const createCanyonSlide = (
      oS: number,
      oLane: number,
      oX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance =>
      Math.random() < 0.52
        ? createMineBeamObstacle(oS, oLane, oX, spanLanes)
        : createRanchBarObstacle(oS, oLane, oX, spanLanes);
    const createAlleyJump = (
      jS: number,
      jLane: number,
      jX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance => {
      if (spanLanes === 2) {
        return Math.random() < 0.52
          ? createMilkCratesObstacle(jS, jLane, jX, 2)
          : createSawhorseObstacle(jS, jLane, jX, 2);
      }
      const r = Math.random();
      return r < 0.36
        ? createTrashbagsObstacle(jS, jLane, jX)
        : r < 0.70
          ? createMilkCratesObstacle(jS, jLane, jX, 1)
          : createSawhorseObstacle(jS, jLane, jX, 1);
    };
    const createAlleySlide = (
      oS: number,
      oLane: number,
      oX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance =>
      Math.random() < 0.54
        ? createAlleyPipeObstacle(oS, oLane, oX, spanLanes)
        : createClotheslineObstacle(oS, oLane, oX, spanLanes);
    const parkZone = segment.parkZone ?? 'sidewalk';
    const createParkSlide = (
      oS: number,
      oLane: number,
      oX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance =>
      parkZone === 'meadow' || Math.random() < 0.52
        ? createParkBranchObstacle(oS, oLane, oX, spanLanes)
        : createGateObstacle(oS, oLane, oX, spanLanes);
    const isGrassLawn = TrackManager.isGrassLawnSegment(segment);
    const underLayer3Skyway = segment.layer3Skyways.some(
      (p) => s >= p.startS - 4 && s <= p.endS + 4
    );
    const sprinklerEndLimit =
      segment.junctionKind === 'straight' ? segment.length - 10 : segment.length - 20;
    const safeSprinkler =
      !isGentleOpeningRow && isGrassLawn && !segment.isQuickTurn && s <= sprinklerEndLimit;
    const safeSteamVent =
      !isGentleOpeningRow && isAlley && !segment.isQuickTurn && s <= sprinklerEndLimit;
    const makeSurfaceVent = (vS: number, vLane: number, vX: number, span: 1 | 2) =>
      isAlley
        ? createSteamVentObstacle(vS, vLane, vX, span)
        : createSprinklerObstacle(vS, vLane, vX, span);
    const rowSpacing = computeObstacleRowSpacing(this.pace, absDist);
    const spacing =
      rowSpacing.min + Math.random() * (rowSpacing.max - rowSpacing.min);
    const intensity = isGentleOpeningRow ? 0 : computeEndgameIntensity(absDist, this.pace);
    const weights = computeRowPatternWeights(intensity);
    const prevCtx: PrevRowSolvabilityContext | undefined = prevRow
      ? {
          lanes: prevRow.lanes,
          gapMeters: s - prevRow.s,
          runnerSpeed: this.currentSpeed,
        }
      : undefined;

    const createStageJump = (
      jS: number,
      jLane: number,
      jX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance => {
      if (isCanyon) return createCanyonJump(jS, jLane, jX, spanLanes);
      if (isAlley) return createAlleyJump(jS, jLane, jX, spanLanes);
      if (isAlps) return createAlpsJump(jS, jLane, jX, spanLanes);
      if (spanLanes === 2) {
        return Math.random() < 0.55
          ? createParkConesObstacle(jS, jLane, jX, 2)
          : createHurdleObstacle(jS, jLane, jX, 2);
      }
      const r = Math.random();
      if (parkZone === 'meadow') {
        return r < 0.45
          ? createParkBenchObstacle(jS, jLane, jX)
          : r < 0.75
            ? createHydrantObstacle(jS, jLane, jX)
            : createParkConesObstacle(jS, jLane, jX, 1);
      }
      if (parkZone === 'fitness') {
        return r < 0.4
          ? createHurdleObstacle(jS, jLane, jX, 1)
          : r < 0.72
            ? createParkConesObstacle(jS, jLane, jX, 1)
            : createParkBenchObstacle(jS, jLane, jX);
      }
      return r < 0.35
        ? createHydrantObstacle(jS, jLane, jX)
        : r < 0.68
          ? createParkBenchObstacle(jS, jLane, jX)
          : createParkConesObstacle(jS, jLane, jX, 1);
    };

    const createStageSlide = (
      oS: number,
      oLane: number,
      oX: number,
      spanLanes: 1 | 2
    ): ObstacleInstance => {
      if (isCanyon) return createCanyonSlide(oS, oLane, oX, spanLanes);
      if (isAlley) return createAlleySlide(oS, oLane, oX, spanLanes);
      if (isAlps) return createAlpsSlide(oS, oLane, oX, spanLanes);
      return createParkSlide(oS, oLane, oX, spanLanes);
    };

    const enforceSolvableSlots = (
      slots: [RowLaneSlot, RowLaneSlot, RowLaneSlot]
    ): [RowLaneSlot, RowLaneSlot, RowLaneSlot] => {
      if (isObstacleRowSolvable(slots, prevCtx)) return slots;
      const fixed: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = [slots[0], slots[1], slots[2]];
      for (let i = 0; i < 3; i++) {
        if (fixed[i] === 'slide') {
          fixed[i] = 'jump';
        }
      }
      if (isObstacleRowSolvable(fixed, prevCtx)) return fixed;
      for (let i = 0; i < 3; i++) {
        if (fixed[i] !== 'layer2') {
          fixed[i] = 'open';
          break;
        }
      }
      return fixed;
    };

    const rowSlots: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = ['open', 'open', 'open'];

    // Strictly keep all ground obstacles, sprinklers/steamvents, and sky-drop anvils/pianos outside Layer 2 footprints
    if (segment.lanePlatforms.length > 0) {
      const freeLanes = [-1, 0, 1].filter(
        (l) => !this.isLaneBlockedByLayer2(segment.lanePlatforms, l, s, 4.5, 4.5)
      );
      for (const l of [-1, 0, 1]) {
        if (!freeLanes.includes(l)) {
          rowSlots[l + 1] = 'layer2';
        }
      }
      if (freeLanes.length === 0) {
        return { nextS: s + Math.min(spacing, 12), rowLanes: rowSlots };
      }
      if (freeLanes.length < 3) {
        if (freeLanes.length === 1) {
          const openLane = freeLanes[0];
          const centerX = LANE_OFFSETS[openLane + 1];
          const r = Math.random();
          const boneSkipChance = Math.max(0.16, 0.35 - 0.18 * intensity);
          if (r < boneSkipChance) {
            // Pure ground bone / scheduled treat trail in the sole open ground lane
            this.spawnScheduledOrBones(
              segment,
              treatSchedule,
              pathDist,
              s,
              openLane,
              0.72,
              openLane,
              s - 2.4,
              3,
              2.4,
              0.55
            );
          } else if ((safeSprinkler || safeSteamVent) && r < boneSkipChance + 0.23) {
            const obs = makeSurfaceVent(s, openLane, centerX, 1);
            rowSlots[openLane + 1] = 'jump';
            this.addObstacle(segment, obs);
            this.spawnScheduledOrBones(
              segment,
              treatSchedule,
              pathDist,
              s,
              openLane,
              Math.max(1.85, obs.maxY + 0.45),
              openLane,
              0,
              0,
              0,
              0,
              s
            );
          } else if (r < 0.72) {
            rowSlots[openLane + 1] = 'jump';
            const obs = createStageJump(s, openLane, centerX, 1);
            this.addObstacle(segment, obs);
            this.spawnScheduledOrBones(
              segment,
              treatSchedule,
              pathDist,
              s,
              openLane,
              Math.max(1.85, obs.maxY + 0.45),
              openLane,
              0,
              0,
              0,
              0,
              s
            );
          } else {
            const candidate: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = [
              rowSlots[0],
              rowSlots[1],
              rowSlots[2],
            ];
            candidate[openLane + 1] = 'slide';
            const resolved = enforceSolvableSlots(candidate);
            rowSlots[openLane + 1] = resolved[openLane + 1];
            if (rowSlots[openLane + 1] === 'slide') {
              const obs = createStageSlide(s, openLane, centerX, 1);
              this.addObstacle(segment, obs);
              this.spawnScheduledOrBones(
                segment,
                treatSchedule,
                pathDist,
                s,
                openLane,
                0.42,
                openLane,
                s - 2.4,
                3,
                2.4,
                0.42
              );
            } else {
              const obs = createStageJump(s, openLane, centerX, 1);
              this.addObstacle(segment, obs);
              this.spawnScheduledOrBones(
                segment,
                treatSchedule,
                pathDist,
                s,
                openLane,
                Math.max(1.85, obs.maxY + 0.45),
                openLane,
                0,
                0,
                0,
                0,
                s
              );
            }
          }
          return { nextS: s + spacing, rowLanes: rowSlots };
        }

        const shuffled =
          Math.random() < 0.5 ? [freeLanes[0], freeLanes[1]] : [freeLanes[1], freeLanes[0]];
        const obsLane = shuffled[0];
        const safeLane = shuffled[1];
        const obsX = LANE_OFFSETS[obsLane + 1];
        const safeX = LANE_OFFSETS[safeLane + 1];
        const r = Math.random();
        const skyDropChance = 0.3 + 0.12 * intensity;
        const ventChance = (absDist >= 400 ? 0.44 : 0.34) + 0.12 * intensity;

        // Endgame 2-obstacle solvable ground puzzle across both open lanes alongside Layer 2
        if (
          !forceAnvil &&
          !forceSprinkler &&
          intensity >= ENDGAME_THREE_LANE_MIN_INTENSITY &&
          Math.random() < weights.threeLane * 0.95 + weights.twoLane * 0.32
        ) {
          const candidate: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = [
            rowSlots[0],
            rowSlots[1],
            rowSlots[2],
          ];
          const pRoll = Math.random();
          if (pRoll < 0.38) {
            candidate[obsLane + 1] = 'hard';
            candidate[safeLane + 1] = 'jump';
          } else if (pRoll < 0.72) {
            candidate[obsLane + 1] = 'hard';
            candidate[safeLane + 1] = 'slide';
          } else {
            candidate[obsLane + 1] = 'jump';
            candidate[safeLane + 1] = 'slide';
          }
          const resolved = enforceSolvableSlots(candidate);
          rowSlots[obsLane + 1] = resolved[obsLane + 1];
          rowSlots[safeLane + 1] = resolved[safeLane + 1];
          let treatLane = safeLane;
          let treatY = 0.72;
          for (const lane of [obsLane, safeLane]) {
            const slot = rowSlots[lane + 1];
            const lx = LANE_OFFSETS[lane + 1];
            if (slot === 'hard') {
              this.addObstacle(segment, createBlocker(s, lane, lx));
            } else if (slot === 'jump') {
              const jo = createStageJump(s, lane, lx, 1);
              this.addObstacle(segment, jo);
              treatLane = lane;
              treatY = Math.max(1.85, jo.maxY + 0.45);
            } else if (slot === 'slide') {
              this.addObstacle(segment, createStageSlide(s, lane, lx, 1));
              treatLane = lane;
              treatY = 0.42;
            }
          }
          this.spawnScheduledOrBones(
            segment,
            treatSchedule,
            pathDist,
            s,
            treatLane,
            treatY,
            treatLane,
            treatY < 1 ? s - 2.4 : 0,
            treatY < 1 ? 3 : 0,
            treatY < 1 ? 2.4 : 0,
            treatY < 1 ? 0.42 : 0,
            treatY >= 1 ? s : undefined
          );
          return { nextS: s + spacing, rowLanes: rowSlots };
        }

        if (
          !underLayer3Skyway &&
          !segment.isQuickTurn &&
          (forceAnvil || (hasSkyDrops && r < skyDropChance))
        ) {
          rowSlots[obsLane + 1] = 'hard';
          this.addObstacle(segment, createSkyDrop(s, obsLane, obsX, true));
          this.spawnScheduledOrBones(
            segment,
            treatSchedule,
            pathDist,
            s,
            safeLane,
            0.72,
            safeLane,
            s - 2.4,
            3,
            2.4,
            0.55
          );
          return { nextS: s + spacing, rowLanes: rowSlots };
        }
        if ((safeSprinkler || safeSteamVent) && (forceSprinkler || r < ventChance)) {
          rowSlots[obsLane + 1] = 'jump';
          this.addObstacle(segment, makeSurfaceVent(s, obsLane, obsX, 1));
          this.spawnScheduledOrBones(
            segment,
            treatSchedule,
            pathDist,
            s,
            safeLane,
            0.72,
            safeLane,
            s - 2.4,
            3,
            2.4,
            0.55
          );
          return { nextS: s + spacing, rowLanes: rowSlots };
        }

        if (r < 0.62) {
          rowSlots[obsLane + 1] = 'jump';
          this.addObstacle(segment, createStageJump(s, obsLane, obsX, 1));
        } else if (r < 0.8) {
          const candidate: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = [
            rowSlots[0],
            rowSlots[1],
            rowSlots[2],
          ];
          candidate[obsLane + 1] = 'slide';
          const resolved = enforceSolvableSlots(candidate);
          rowSlots[obsLane + 1] = resolved[obsLane + 1];
          if (rowSlots[obsLane + 1] === 'slide') {
            this.addObstacle(segment, createStageSlide(s, obsLane, obsX, 1));
          } else {
            this.addObstacle(segment, createStageJump(s, obsLane, obsX, 1));
          }
        } else {
          rowSlots[obsLane + 1] = 'hard';
          this.addObstacle(segment, createBlocker(s, obsLane, obsX));
        }
        // Extra safety check against unused vars
        void safeX;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          safeLane,
          0.72,
          safeLane,
          s - 2.4,
          3,
          2.4,
          0.55
        );
        return { nextS: s + spacing, rowLanes: rowSlots };
      }
    }

    const roll = Math.random();
    const skyDropProb = 0.28 + 0.14 * intensity;
    const ventProb = (absDist >= 400 ? 0.44 : 0.34) + 0.12 * intensity;

    if (
      !isGentleOpeningRow &&
      !forceAnvil &&
      !forceSprinkler &&
      weights.threeLane > 0 &&
      Math.random() < weights.threeLane
    ) {
      // 3-lane Action-Required Solvable Puzzle Row (never 3 hard blockers!)
      const templateRoll = Math.random();
      const candidate: [RowLaneSlot, RowLaneSlot, RowLaneSlot] = ['open', 'open', 'open'];
      let widePair: { pair: -0.5 | 0.5; kind: 'jump' | 'slide' } | null = null;

      if (templateRoll < 0.22) {
        // Thread the Needle: Hard | Slide | Hard
        const [a, b, c] = this.shuffledLanes();
        candidate[a + 1] = 'hard';
        candidate[b + 1] = 'slide';
        candidate[c + 1] = 'hard';
      } else if (templateRoll < 0.44) {
        // Leap the Gap: Hard | Jump | Hard
        const [a, b, c] = this.shuffledLanes();
        candidate[a + 1] = 'hard';
        candidate[b + 1] = 'jump';
        candidate[c + 1] = 'hard';
      } else if (templateRoll < 0.66) {
        // Split Choice: Jump | Hard | Slide
        const [a, b, c] = this.shuffledLanes();
        candidate[a + 1] = 'jump';
        candidate[b + 1] = 'hard';
        candidate[c + 1] = 'slide';
      } else if (templateRoll < 0.84) {
        // Acrobat Row: Jump | Slide | Jump
        const [a, b, c] = this.shuffledLanes();
        candidate[a + 1] = 'jump';
        candidate[b + 1] = 'slide';
        candidate[c + 1] = 'jump';
      } else {
        // Wide 2-Lane Jump/Slide + Outer Hard Blocker
        const pair: -0.5 | 0.5 = Math.random() < 0.5 ? -0.5 : 0.5;
        const kind: 'jump' | 'slide' = Math.random() < 0.55 ? 'jump' : 'slide';
        const leftIdx = pair < 0 ? 0 : 1;
        const hardIdx = pair < 0 ? 2 : 0;
        candidate[leftIdx] = kind;
        candidate[leftIdx + 1] = kind;
        candidate[hardIdx] = 'hard';
        widePair = { pair, kind };
      }

      const resolved = enforceSolvableSlots(candidate);
      rowSlots[0] = resolved[0];
      rowSlots[1] = resolved[1];
      rowSlots[2] = resolved[2];

      let actionLane = 0;
      let actionY = 2.25;
      const canKeepWide =
        widePair !== null &&
        rowSlots[widePair.pair < 0 ? 0 : 1] === widePair.kind &&
        rowSlots[widePair.pair < 0 ? 1 : 2] === widePair.kind;

      if (canKeepWide && widePair) {
        const pairX = widePair.pair * LANE_WIDTH;
        const hardLane = widePair.pair < 0 ? 1 : -1;
        const wideLane = widePair.pair < 0 ? -1 : 1;
        this.addObstacle(segment, createBlocker(s, hardLane, LANE_OFFSETS[hardLane + 1]));
        if (widePair.kind === 'jump') {
          const jo = createStageJump(s, widePair.pair, pairX, 2);
          this.addObstacle(segment, jo);
          actionLane = wideLane;
          actionY = Math.max(1.85, jo.maxY + 0.45);
        } else {
          this.addObstacle(segment, createStageSlide(s, widePair.pair, pairX, 2));
          actionLane = wideLane;
          actionY = 0.42;
        }
      } else {
        for (const lane of [-1, 0, 1]) {
          const slot = rowSlots[lane + 1];
          const lx = LANE_OFFSETS[lane + 1];
          if (slot === 'hard') {
            this.addObstacle(segment, createBlocker(s, lane, lx));
          } else if (slot === 'jump') {
            const jo = createStageJump(s, lane, lx, 1);
            this.addObstacle(segment, jo);
            actionLane = lane;
            actionY = Math.max(1.85, jo.maxY + 0.45);
          } else if (slot === 'slide') {
            this.addObstacle(segment, createStageSlide(s, lane, lx, 1));
            actionLane = lane;
            actionY = 0.42;
          } else {
            actionLane = lane;
            actionY = 0.72;
          }
        }
      }

      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        s,
        actionLane,
        actionY,
        actionLane,
        actionY < 1 ? s - 2.4 : 0,
        actionY < 1 ? 3 : 0,
        actionY < 1 ? 2.4 : 0,
        actionY < 1 ? 0.42 : 0,
        actionY >= 1 ? s : undefined
      );
      return { nextS: s + spacing, rowLanes: rowSlots };
    }

    if (
      !underLayer3Skyway &&
      !segment.isQuickTurn &&
      (forceAnvil || (hasSkyDrops && !isGentleOpeningRow && roll < skyDropProb))
    ) {
      const shuffled = this.shuffledLanes();
      const openLane = shuffled[0];
      const dropCount = Math.random() < Math.min(0.72, 0.45 + 0.25 * intensity) ? 2 : 1;
      const targetLanes = shuffled.slice(1, 1 + dropCount);

      for (let i = 0; i < targetLanes.length; i++) {
        const lane = targetLanes[i];
        rowSlots[lane + 1] = 'hard';
        const obs = createSkyDrop(s, lane, LANE_OFFSETS[lane + 1], i === 0);
        this.addObstacle(segment, obs);
      }

      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        s,
        openLane,
        0.72,
        openLane,
        s - 2.6,
        3,
        2.6,
        0.55
      );
      return { nextS: s + spacing + 2, rowLanes: rowSlots };
    }

    if (
      (safeSprinkler || safeSteamVent) &&
      (forceSprinkler || roll < ventProb)
    ) {
      const twoLane =
        !(forceSprinkler && absDist < 385) &&
        Math.random() < Math.min(0.68, (absDist >= 400 ? 0.42 : 0.24) + 0.2 * intensity);
      if (twoLane) {
        const pair = Math.random() < 0.5 ? -0.5 : 0.5;
        const centerX = pair * LANE_WIDTH;
        const leftIdx = pair < 0 ? 0 : 1;
        rowSlots[leftIdx] = 'jump';
        rowSlots[leftIdx + 1] = 'jump';
        this.addObstacle(segment, makeSurfaceVent(s, pair, centerX, 2));
        const safeLane = pair < 0 ? 1 : -1;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          safeLane,
          0.72,
          safeLane,
          s - 2.2,
          3,
          2.4,
          0.55
        );
      } else {
        const lane = Math.floor(Math.random() * 3) - 1;
        const centerX = LANE_OFFSETS[lane + 1];
        rowSlots[lane + 1] = 'jump';
        this.addObstacle(segment, makeSurfaceVent(s, lane, centerX, 1));
        const altLane = this.shuffledLanes().find((l) => l !== lane) ?? 0;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          altLane,
          0.72,
          lane,
          0,
          0,
          0,
          0,
          s
        );
      }
      return { nextS: s + spacing + 2.5, rowLanes: rowSlots };
    }

    const tierRoll = isGentleOpeningRow ? 1.0 : Math.random();
    const twoLaneShare = weights.twoLane / Math.max(0.01, weights.twoLane + weights.singleLane);

    if (!isGentleOpeningRow && tierRoll < twoLaneShare) {
      // 2-lane Combo Row (always keeps 1 lane open and passes solvability validation)
      const comboRoll = Math.random();
      if (comboRoll < 0.24) {
        const pair: -0.5 | 0.5 = Math.random() < 0.5 ? -0.5 : 0.5;
        const centerX = pair * LANE_WIDTH;
        const leftIdx = pair < 0 ? 0 : 1;
        rowSlots[leftIdx] = 'jump';
        rowSlots[leftIdx + 1] = 'jump';
        this.addObstacle(segment, createStageJump(s, pair, centerX, 2));
        const jumpLane = pair < 0 ? -1 : 1;
        const openLane = pair < 0 ? 1 : -1;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          openLane,
          0.72,
          jumpLane,
          0,
          0,
          0,
          0,
          s
        );
      } else if (comboRoll < 0.42) {
        const pair: -0.5 | 0.5 = Math.random() < 0.5 ? -0.5 : 0.5;
        const centerX = pair * LANE_WIDTH;
        const leftIdx = pair < 0 ? 0 : 1;
        rowSlots[leftIdx] = 'slide';
        rowSlots[leftIdx + 1] = 'slide';
        this.addObstacle(segment, createStageSlide(s, pair, centerX, 2));
        const slideLane = pair < 0 ? 0 : 1;
        const openLane = pair < 0 ? 1 : -1;
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          openLane,
          0.72,
          slideLane,
          s - 2.4,
          3,
          2.4,
          0.42
        );
      } else if (comboRoll < 0.62) {
        const [b1, b2, openLane] = this.shuffledLanes();
        rowSlots[b1 + 1] = 'hard';
        rowSlots[b2 + 1] = 'hard';
        this.addObstacle(segment, createBlocker(s, b1, LANE_OFFSETS[b1 + 1]));
        this.addObstacle(segment, createBlocker(s, b2, LANE_OFFSETS[b2 + 1]));
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          openLane,
          0.72,
          openLane,
          s - 2.6,
          3,
          2.6,
          0.55
        );
      } else if (comboRoll < 0.84) {
        const [blockLane, actionLane, freeLane] = this.shuffledLanes();
        rowSlots[blockLane + 1] = 'hard';
        this.addObstacle(segment, createBlocker(s, blockLane, LANE_OFFSETS[blockLane + 1]));
        if (Math.random() < 0.5) {
          rowSlots[actionLane + 1] = 'jump';
          this.addObstacle(
            segment,
            createStageJump(s, actionLane, LANE_OFFSETS[actionLane + 1], 1)
          );
          this.addCollectible(segment, 'bone', actionLane, LANE_OFFSETS[actionLane + 1], s, 2.25);
        } else {
          rowSlots[actionLane + 1] = 'slide';
          this.addObstacle(
            segment,
            createStageSlide(s, actionLane, LANE_OFFSETS[actionLane + 1], 1)
          );
          this.addCollectible(segment, 'bone', actionLane, LANE_OFFSETS[actionLane + 1], s, 0.42);
        }
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          freeLane,
          0.72,
          freeLane,
          s - 2.5,
          3,
          2.5,
          0.55
        );
      } else {
        // Jump + Slide + Open lane
        const [jumpLane, slideLane, freeLane] = this.shuffledLanes();
        rowSlots[jumpLane + 1] = 'jump';
        rowSlots[slideLane + 1] = 'slide';
        this.addObstacle(segment, createStageJump(s, jumpLane, LANE_OFFSETS[jumpLane + 1], 1));
        this.addObstacle(segment, createStageSlide(s, slideLane, LANE_OFFSETS[slideLane + 1], 1));
        this.spawnScheduledOrBones(
          segment,
          treatSchedule,
          pathDist,
          s,
          freeLane,
          0.72,
          freeLane,
          s - 2.5,
          3,
          2.5,
          0.55
        );
      }
      return { nextS: s + spacing, rowLanes: enforceSolvableSlots(rowSlots) };
    }

    // 1-lane row (dominant early and always used for isGentleOpeningRow)
    const singleRoll = Math.random();
    const lane = Math.floor(Math.random() * 3) - 1;
    const centerX = LANE_OFFSETS[lane + 1];
    const altLane = this.shuffledLanes().find((l) => l !== lane) ?? 0;

    if (singleRoll < 0.5) {
      rowSlots[lane + 1] = 'jump';
      this.addObstacle(segment, createStageJump(s, lane, centerX, 1));
      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        s,
        altLane,
        0.72,
        lane,
        0,
        0,
        0,
        0,
        s
      );
    } else if (singleRoll < 0.8) {
      rowSlots[lane + 1] = 'slide';
      this.addObstacle(segment, createStageSlide(s, lane, centerX, 1));
      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        s,
        altLane,
        0.72,
        lane,
        s - 2.4,
        3,
        2.4,
        0.42
      );
    } else {
      rowSlots[lane + 1] = 'hard';
      this.addObstacle(segment, createBlocker(s, lane, centerX));
      this.spawnScheduledOrBones(
        segment,
        treatSchedule,
        pathDist,
        s,
        altLane,
        0.72,
        altLane,
        s - 2.6,
        3,
        2.6,
        0.55
      );
    }

    return { nextS: s + spacing, rowLanes: enforceSolvableSlots(rowSlots) };
  }

  private addObstacle(segment: TrackSegment, obs: ObstacleInstance): void {
    const surfaceY = getSegmentSurfaceY(segment.slopeProfile, obs.s);
    obs.mesh.position.set(obs.centerX, surfaceY, -obs.s);
    segment.group.add(obs.mesh);
    segment.obstacles.push(obs);
  }

  private addCollectible(
    segment: TrackSegment,
    kind: CollectibleKind,
    lane: number,
    x: number,
    s: number,
    y: number
  ): void {
    const mesh =
      kind === 'bone'
        ? createBoneMesh()
        : kind === 'chicken'
          ? createChickenMesh()
          : createSalmonMesh();
    const surfaceY = getSegmentSurfaceY(segment.slopeProfile, s);
    const worldY = y + surfaceY;
    mesh.position.set(x, worldY, -s);
    segment.group.add(mesh);

    let shadowMesh: THREE.Mesh | undefined;
    if (kind === 'bone' && segment.biome === 'alps' && y <= 1.2) {
      const shadowGeo = getSharedGeometry('col:bone_snow_shadow', () => {
        const g = new THREE.CircleGeometry(0.42, 14);
        g.rotateX(-Math.PI / 2);
        return g;
      });
      const shadowMat = getSharedBasicMaterial({
        color: 0x1e293b,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(x, surfaceY + 0.035, -s);
      shadowMesh.rotation.x = getSegmentSurfacePitch(segment.slopeProfile, s);
      segment.group.add(shadowMesh);
    }

    const item: CollectibleInstance = {
      id: this.nextCollectibleId++,
      kind,
      mesh,
      shadowMesh,
      s,
      lane,
      x,
      y: worldY,
      baseY: worldY,
      collected: false,
      magnetized: false,
      phase: this.nextCollectibleId * 0.7,
    };
    segment.collectibles.push(item);
  }

  private spawnBoneLine(
    segment: TrackSegment,
    lane: number,
    startS: number,
    count: number,
    stepS: number,
    y: number
  ): void {
    const x = LANE_OFFSETS[lane + 1];
    for (let i = 0; i < count; i++) {
      this.addCollectible(segment, 'bone', lane, x, startS + i * stepS, y);
    }
  }

  private spawnBoneArc(segment: TrackSegment, lane: number, peakS: number): void {
    const x = LANE_OFFSETS[lane + 1];
    const points: [number, number][] = [
      [peakS - 3.2, 0.95],
      [peakS - 1.5, 1.95],
      [peakS, 2.45],
      [peakS + 1.5, 1.95],
      [peakS + 3.2, 0.95],
    ];
    for (const [s, y] of points) {
      this.addCollectible(segment, 'bone', lane, x, s, y);
    }
  }
}
