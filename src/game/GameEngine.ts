import * as THREE from 'three';
import { MusicManager } from '../audio/MusicManager';
import { SoundManager } from '../audio/SoundManager';
import { createReadyBone } from '../entities/Collectibles';
import { Dogcatcher } from '../entities/Dogcatcher';
import { Totoro, type TotoroMood } from '../entities/Totoro';
import { InputManager } from '../input/InputManager';
import {
  addCartoonOutline,
  createBiomeMoteTexture,
  createShowcasePedestalTexture,
  createSkyDomeTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
  refreshManagedTextures,
  setTextureMaxAnisotropy,
} from '../rendering/ToonMaterials';
import { HUD } from '../ui/HUD';
import { MinigameHost, type MinigameResult } from '../minigames/MinigameHost';
import { ParticleSystem } from '../vfx/ParticleSystem';
import { TrackManager } from '../world/TrackManager';
import { setLayer3OverheadOpacity } from '../world/SkyPlatforms';
import { createSecretDetourExitArch } from '../world/SecretDetours';
import {
  ACCESSORIES,
  accumulatePowerCharge,
  ACME_MOCK_AD_TAGLINES,
  applyBoneContinueCost,
  applyInstantBatteryCharge,
  applyMinigameRewards,
  BARK_BLAST_RANGE,
  BARK_BLAST_SFX_COOLDOWN,
  BARK_VISUAL_RING_INTERVAL,
  bindWebGLLifecycle,
  BIOME_LABELS,
  BURROW_POPUP_BLAST_RANGE,
  BURROW_POPUP_BONUS_BONES,
  BURROW_POPUP_GRACE_SEC,
  BURROW_TREASURE_INTERVAL_SEC,
  BURROW_TUNNEL_BONUS_BONES,
  BURROW_TUNNEL_SCORE_BONUS,
  CAMERA_FAR,
  canUseAdContinue,
  CHICKEN_MAGNET_DURATION,
  CHICKEN_MAGNET_PULL_DIST_SQ,
  clamp,
  collectForwardBlastTargets,
  computeBarkBlastReward,
  computeContinueSpeedScale,
  computeDetourExitSpeedScale,
  computeEffectiveRunSpeed,
  computeGlideHoverTargetY,
  computeLayer3FinishJackpot,
  computeMinigameFadeFromBlackAlpha,
  computeRunSpeed,
  computeScoreMultiplier,
  computeSlowmoTimeScale,
  computeTargetLayer3Opacity,
  computeTreatRewards,
  CAM_FOV_BASE,
  CAM_FOV_LERP_RATE,
  CAM_FOV_UPDATE_EPS,
  CAM_LATERAL_FOLLOW_RATIO,
  CAM_LATERAL_LAG_RATE,
  CAM_SHAKE_MAX,
  CAM_SWIPE_ROLL_MAX,
  computeDynamicChaseFov,
  computeTurnWindows,
  CONTINUE_AD_MOCK_SEC,
  CONTINUE_COUNTDOWN_SEC,
  CONTINUE_GRACE_SEC,
  CONTINUE_RAMP_SEC,
  CONTINUE_SAFE_RUNWAY_M,
  DANGER_DECAY_DURATION,
  DEFAULT_POWER_CHARGE_BONES,
  DETOUR_EARLY_SWIPE_BUFFER_SEC,
  DETOUR_EXIT_GRACE_SEC,
  DETOUR_EXIT_RAMP_SEC,
  DETOUR_EXIT_SAFE_RUNWAY_M,
  DETOUR_FADE_SEC,
  DETOUR_VEER_DURATION_SEC,
  dirForward,
  dirRight,
  dirYaw,
  evaluateDetourSpline,
  FAST_DROP_VELOCITY,
  getContinueBoneCost,
  getDogBreedDef,
  getPowerChargeTargetForDistance,
  getPowerStatsForLevel,
  getPowerUpDef,
  getResumeCountdownBeat,
  getSegmentSurfacePitch,
  getSegmentSurfaceY,
  GLIDE_ASCEND_SPEED,
  GLIDE_DESCEND_SPEED,
  GLIDE_EXPIRY_GRACE_SEC,
  GLIDE_SKY_HOP_SCORE_BONUS,
  HEADSTART_DISTANCE_M,
  HEADSTART_FLY_HEIGHT,
  HEADSTART_LANDING_CLEAR_M,
  HEADSTART_LANDING_GRACE_SEC,
  HEADSTART_OFFER_WINDOW_SEC,
  HEADSTART_SPEED,
  isCollectibleVerticallyReachable,
  isHeadstartOfferAvailable,
  isSkyDropObstacleKind,
  JUMP_BUFFER_WINDOW,
  JUMP_VELOCITY,
  LANE_WIDTH,
  smoothBlend,
  stepCameraShake,
  stepLaneSpring,
  LAYER2_DROPOFF_GRACE_SEC,
  LAYER3_DROPOFF_GRACE_SEC,
  LAYER3_GHOST_OPACITY,
  LAYER3_SKYWAY_Y,
  LAYER3_TRAMPOLINE_BONUS,
  LAYER3_TRAMPOLINE_LAUNCH_VEL,
  lerp,
  normalizePaceMode,
  PACE_PRESETS,
  pickAcmeMockAdTagline,
  pickNextWardrobeFidget,
  pickSafeReviveLane,
  PLAYABLE_BIOMES,
  READY_BONE_S,
  resolveBubbleGuardHit,
  resolveContinueReviveBranch,
  resolveLayer2SideOrFrontHit,
  resolveLayer2SupportY,
  resolveLayer3SupportY,
  resolveSupportGroundY,
  resolveWebGLQualityBudget,
  RESUME_COUNTDOWN_GO_FLASH_SEC,
  rollBurrowTreasureDig,
  SALMON_MULT_DURATION,
  SCENE_FOG_FAR,
  SCENE_FOG_NEAR,
  shouldAwardBurrowTunnelBonus,
  shouldAwardGlideSkyHop,
  shouldTriggerDetourOutwardSwipe,
  SKY_PLATFORM_DROPOFF_GRACE_SEC,
  SKYDOME_RADIUS,
  SLIDE_DURATION,
  STAGES,
  stepContinueCountdown,
  stepHeadstartDash,
  stepHeadstartOffer,
  syncPowerChargeGoalForDistance,
  stepGlideVerticalPhysics,
  getStoreProductBySku,
  STORAGE_KEYS,
  testSweptRelativeS,
  TRACK_WIDTH,
  WARDROBE_FIDGET_DURATIONS,
  WARDROBE_FIDGET_INTERVAL_MAX,
  WARDROBE_FIDGET_INTERVAL_MIN,
  WARDROBE_TRYON_SPIN_DUR,
  type WebGLQualityBudget,
  ZONE_LENGTH,
  ZOOMIES_SMASH_SCORE_BONUS,
} from './config';
import {
  advanceMissions,
  assignPowerToSlot,
  buyConsumablePack,
  canAffordAnyAccessory,
  canAffordAnyDogBreed,
  consumeItem,
  ensureStageMissions,
  equipDogBreedInProfile,
  equipDogSkinInProfile,
  formatMissionReward,
  grantTestConsumablePack,
  loadConsumableInventory,
  loadDogRosterProfile,
  loadMissionState,
  loadPowerLoadoutProfile,
  loadStageProfile,
  loadStampProfile,
  recordStageMilestone,
  replaceCompletedMissions,
  rollFreshMissionSet,
  saveConsumableInventory,
  saveDogRosterProfile,
  saveMissionState,
  savePowerLoadoutProfile,
  saveStageProfile,
  saveStampProfile,
  unlockDogBreedInProfile,
  unlockDogSkinInProfile,
  unlockOrEquipAccessoryInBank,
  unlockPowerInProfile,
  unlockSlot2InProfile,
  upgradePowerInProfile,
} from './Progression';
import { resolveInitialDevTestMode, setDevTestMode } from './DevMode';
import {
  StoreService,
  applyStoreProductPurchase,
  applyStoreRestore,
  isStoreSkuAlreadyOwned,
  loadStoreEntitlements,
  saveStoreEntitlements,
} from './StoreService';
import type {
  AccessoryDef,
  AccessoryId,
  BiomeId,
  CaptureReason,
  ConsumableId,
  ConsumableInventory,
  ConsumablePackQty,
  DogBreedId,
  DogRosterProfile,
  DogSkinId,
  GameState,
  HudSnapshot,
  JunctionKind,
  MissionKind,
  MissionProgressState,
  PaceMode,
  PowerLevelStats,
  PowerLoadoutProfile,
  PowerUpId,
  ResumeCountdownMode,
  SecretDetourInstance,
  StageId,
  StageProfile,
  StampProfile,
  StoreEntitlementsProfile,
  StorePurchaseOutcome,
  StoreRestoreOutcome,
  TrackSegment,
  TreatBank,
  WardrobeCameraView,
  WardrobeFidgetKind,
} from './types';

export interface ZoomiesTurnDecisionInput {
  totoroS: number;
  segmentLength: number;
  junctionKind: JunctionKind;
  hasLeftBranch: boolean;
  hasRightBranch: boolean;
  segmentId: number;
  targetLane: number;
  bufferedTurn: -1 | 0 | 1;
  wasZoomiesActive: boolean;
  isZoomiesActive: boolean;
  zoomiesTurnGrace: boolean;
}

export interface ZoomiesTurnDecision {
  nextBufferedTurn: -1 | 0 | 1;
  autoBuffered: boolean;
  nextZoomiesTurnGrace: boolean;
  shouldCommit: boolean;
  missedTurn: boolean;
}

export function resolveZoomiesJunctionTurn(
  input: ZoomiesTurnDecisionInput
): ZoomiesTurnDecision {
  if (input.junctionKind === 'straight') {
    return {
      nextBufferedTurn: 0,
      autoBuffered: false,
      nextZoomiesTurnGrace: false,
      shouldCommit: false,
      missedTurn: false,
    };
  }

  const segLen = input.segmentLength;
  const turnCommitS = segLen + 2.4;
  const missedTurnS = segLen + TRACK_WIDTH - 0.85;
  const autoBufferStartS = segLen - 1.2;
  const inJunctionZone = input.totoroS >= segLen && input.totoroS < missedTurnS;

  const isValid = (dir: -1 | 0 | 1): dir is -1 | 1 => {
    if (dir === -1) {
      return (input.junctionKind === 'left' || input.junctionKind === 'tee') && input.hasLeftBranch;
    }
    if (dir === 1) {
      return (input.junctionKind === 'right' || input.junctionKind === 'tee') && input.hasRightBranch;
    }
    return false;
  };

  let nextGrace = input.zoomiesTurnGrace;
  if ((input.isZoomiesActive || input.wasZoomiesActive) && inJunctionZone) {
    nextGrace = true;
  }

  let nextBufferedTurn = input.bufferedTurn;
  let autoBuffered = false;

  if (
    !isValid(nextBufferedTurn) &&
    ((input.isZoomiesActive && input.totoroS >= autoBufferStartS && input.totoroS < missedTurnS) ||
      (nextGrace && inJunctionZone))
  ) {
    let picked: -1 | 1;
    if (input.junctionKind === 'left') {
      picked = -1;
    } else if (input.junctionKind === 'right') {
      picked = 1;
    } else if (input.targetLane < 0 && input.hasLeftBranch) {
      picked = -1;
    } else if (input.targetLane > 0 && input.hasRightBranch) {
      picked = 1;
    } else {
      const preferred: -1 | 1 = input.segmentId % 2 === 0 ? -1 : 1;
      picked =
        preferred === -1 && input.hasLeftBranch
          ? -1
          : preferred === 1 && input.hasRightBranch
            ? 1
            : input.hasLeftBranch
              ? -1
              : 1;
    }
    nextBufferedTurn = picked;
    autoBuffered = true;
  }

  if (input.totoroS >= turnCommitS && isValid(nextBufferedTurn)) {
    return {
      nextBufferedTurn,
      autoBuffered,
      nextZoomiesTurnGrace: nextGrace,
      shouldCommit: true,
      missedTurn: false,
    };
  }

  if (input.totoroS >= missedTurnS) {
    return {
      nextBufferedTurn,
      autoBuffered,
      nextZoomiesTurnGrace: nextGrace,
      shouldCommit: false,
      missedTurn: true,
    };
  }

  return {
    nextBufferedTurn,
    autoBuffered,
    nextZoomiesTurnGrace: nextGrace,
    shouldCommit: false,
    missedTurn: false,
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class GameEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private baseHemiIntensity = 0.68;
  private baseRimIntensity = 0.78;
  private readonly showcasePedestal: THREE.Group;
  private readonly pedestalHalo: THREE.Mesh;
  private readonly skyDome: THREE.Mesh;
  private snowPoints: THREE.Points | null = null;
  private snowPositions: Float32Array | null = null;
  private totoroPitch = 0;
  private iceDriftTimer = 0;
  private iceDriftDir: -1 | 1 = 1;

  private readonly totoro: Totoro;
  private readonly dogcatcher: Dogcatcher;
  private readonly readyBone: { group: THREE.Group; hitSphere: THREE.Mesh; ring: THREE.Mesh };
  private readonly trackManager: TrackManager;
  private readonly particles: ParticleSystem;
  private readonly sound: SoundManager;
  private readonly music: MusicManager;
  private readonly hud: HUD;
  private readonly input: InputManager;
  private readonly minigameHost: MinigameHost;

  private state: GameState = 'READY';
  private pace: PaceMode;
  private stageProfile: StageProfile;
  private currentBiome: BiomeId = 'park';
  private bestScore: number;
  private bank: TreatBank;
  private dogRoster: DogRosterProfile;
  private dogsSelectOpen = false;
  private previewBreedId: DogBreedId = 'dachshund';
  private showcaseEmoteTimer = 0;
  private wardrobeOpen = false;
  private previewAccessoryId: AccessoryId = 'none';
  private previewSkinId: DogSkinId = 'classic';
  private wardrobeRunPreview = false;
  private wardrobeCameraView: WardrobeCameraView = 'front';
  private wardrobeSpinAngle = 0;
  private wardrobeSpinVel = 0;
  private wardrobeTryOnSpinTimer = 99;
  private wardrobeFidgetKind: WardrobeFidgetKind = 'none';
  private wardrobeFidgetTimer = 0;
  private wardrobeFidgetCooldown = WARDROBE_FIDGET_INTERVAL_MIN;
  private wardrobeLastFidget: WardrobeFidgetKind = 'none';
  private missionState: MissionProgressState;
  private stampProfile: StampProfile;

  private activeSegment!: TrackSegment;

  // Runner kinematics along activeSegment
  private totoroS = 0;
  private lateralX = 0;
  private targetLane = 0;
  private lastLaneVelocity = 0;
  private posY = 0;
  private velY = 0;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private bufferedTurn: -1 | 0 | 1 = 0;

  private currentYaw = 0;
  private targetYaw = 0;
  private speed = 15.0;
  private runTime = 0;

  // Escalating danger, expressions, zone progression, missions & perks
  private dangerLevel: 0 | 1 | 2 = 0;
  private dangerTimer = 0;
  private tripShockTimer = 0;
  private excitedTimer = 0;
  private magnetTimer = 0;
  private superMagnetTimer = 0;
  private multiplierTimer = 0;
  private powerProfile: PowerLoadoutProfile;
  private consumables: ConsumableInventory;
  private headstartOfferTimer = 0;
  private headstartRemainingM = 0;
  private headstartLandingGraceTimer = 0;
  private headstartTrailAccum = 0;
  private activePowerIndex: 0 | 1 = 0;
  private powerCharge = 0;
  private activePowerChargeGoal = DEFAULT_POWER_CHARGE_BONES;
  private zoomiesTimer = 0;
  private zoomiesTrailAccum = 0;
  private zoomiesTurnGrace = false;
  private zoomiesAutoBuffered = false;
  private barkTimer = 0;
  private barkRingAccum = 0;
  private barkPoseTimer = 0;
  private barkBlastComboCount = 0;
  private barkBlastSfxCooldown = 0;
  private bubbleTimer = 0;
  private bubbleHitsLeft = 0;
  private bubbleIFrames = 0;
  private slowmoTimer = 0;
  private slowmoTrailAccum = 0;
  private timeScale = 1.0;
  private glideTimer = 0;
  private glideHovering = false;
  private glideDiveSlidePending = false;
  private glideLandingGraceTimer = 0;
  private glideHoverPhase = 0;
  private glideFlapVisualTimer = 0;
  private glideTrailAccum = 0;
  private skyCamElevation = 0;
  private currentSupportY = 0;
  private skyPlatformDropGraceTimer = 0;
  private layer3Opacity = LAYER3_GHOST_OPACITY;
  private trampolineLaunchActive = false;
  private layer3CamBlend = 0;
  private glideUpdraftWasActive = false;
  private burrowTimer = 0;
  private burrowPopupGraceTimer = 0;
  private burrowTrailAccum = 0;
  private burrowTreasureAccum = 0;
  private burrowSalmonFoundThisCast = false;
  // Secret Detour & pluggable MINIGAME transition state
  private detourPhase: 'none' | 'entering' | 'fading_in' | 'active' | 'fading_out' = 'none';
  private detourPhaseTimer = 0;
  private activeDetour: SecretDetourInstance | null = null;
  private detourSwipeDir: -1 | 0 | 1 = 0;
  private detourSwipeBufferTimer = 0;
  private detourEntryLocalX = 0;
  private detourEntryLocalY = 0;
  private detourEntryLocalS = 0;
  private detourDustAccum = 0;
  private detourExitGraceTimer = 0;
  private detourExitRampTimer = 0;
  private pendingExitPopup: { text: string; color: string } | null = null;
  private minigamePaused = false;
  private devPreferredMinigameId: string | undefined = undefined;
  private devPreferredSkinId: DogSkinId | undefined = undefined;
  private devFreezeMotion = false;
  private boneStreak = 0;
  private footstepAccum = 0;
  private zoneBannerTimer = 0;
  private zoneBannerTitle = '';
  private zoneBannerSubtitle = '';

  private milestonesClearedThisRun = 0;
  private newStampsThisRun: BiomeId[] = [];
  private unlockedGrandSweepThisRun = false;
  private lastMilestoneCount = 0;
  private distanceMissionAccum = 0;
  private goldenTrailAccum = 0;
  private missionToastTimer = 0;
  private missionToastTitle = '';
  private missionToastReward = '';

  // Dogcatcher trailing state & capture anchors
  private dogLateralX = 0;
  private dogYaw = 0;
  private dogGap = 14.0;
  private captureAnchorPos = new THREE.Vector3();
  private captureSafeS = 0;
  private captureAnchorLaneX = 0;
  private captureSurfacePitch = 0;
  private pawPrintAccum = 0;
  private pawPrintSide: -1 | 1 = -1;
  private iceSkateSparkleAccum = 0;
  private hiddenCaptureObstacles: THREE.Object3D[] = [];

  // Score & stats
  private score = 0;
  private distance = 0;
  private bones = 0;
  private chickens = 0;
  private salmon = 0;
  private turns = 0;
  private isNewBest = false;
  private captureReason: CaptureReason = 'net';

  // Sequence timers & camera rig
  private elapsed = 0;
  private worldElapsed = 0;
  private introTimer = 0;
  private introChomped = false;
  private introSpotted = false;
  private capturedTimer = 0;
  private continueCountdown = 0;
  private adContinuesUsedThisRun = 0;
  private boneContinuesUsedThisRun = 0;
  private adMockTimer = 0;
  private adMockTagline: string = ACME_MOCK_AD_TAGLINES[0];
  private adMockCycleCount = 0;
  private pendingAdRewardCallback: (() => void) | null = null;
  private continueGraceTimer = 0;
  private continueRampTimer = 0;
  private resumeCountdownMode: ResumeCountdownMode | null = null;
  private resumeCountdownElapsed = 0;
  private resumeCountdownLastBeat: 3 | 2 | 1 | 0 = 0;
  private resumeCountdownGoFlashTimer = 0;
  private resumeFadeFromBlackAlpha = 0;
  private resumeShakeParticleAccum = 0;
  private resumePendingContinueSource: 'ad' | 'bones' | 'biscuit' | null = null;
  private resumePendingMinigamePopup: { text: string; color: string } | null = null;
  private runFinalized = false;
  private cameraShake = 0;
  private smoothedAnimDt = 1 / 60;
  private camLateralX = 0;
  private camRoll = 0;
  private camTurnRollImpulse = 0;
  private currentFov = CAM_FOV_BASE;
  private lastAppliedFov = CAM_FOV_BASE;
  private camYaw = 0;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();

  private totoroWorldPos = new THREE.Vector3();
  private rafId = 0;
  private lastFrameTime = 0;
  private qualityBudget: WebGLQualityBudget;
  private contextLost = false;
  private readonly unbindWebGLLifecycle: () => void;
  private devTestMode = false;
  private storeEntitlements: StoreEntitlementsProfile;
  private readonly storeService: StoreService;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement) {
    this.devTestMode = resolveInitialDevTestMode();
    this.storeEntitlements = loadStoreEntitlements();
    this.storeService = new StoreService(() => this.storeEntitlements.purchasedSkus);
    this.pace = this.loadSavedPace();
    this.powerProfile = loadPowerLoadoutProfile();
    this.consumables = loadConsumableInventory();
    this.stageProfile = loadStageProfile();
    this.bestScore = Number(localStorage.getItem(STORAGE_KEYS.bestScore) ?? '0') || 0;
    this.bank = this.loadSavedBank();
    this.previewAccessoryId = this.bank.equipped;
    this.dogRoster = loadDogRosterProfile();
    this.previewBreedId = this.dogRoster.equipped;
    this.previewSkinId = this.dogRoster.equippedSkin;
    this.missionState = loadMissionState(this.stageProfile.selected);
    this.stampProfile = loadStampProfile();
    this.qualityBudget = this.detectWebGLQualityBudget();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.qualityBudget.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    setTextureMaxAnisotropy(
      Math.min(this.qualityBudget.maxAnisotropy, this.renderer.capabilities.getMaxAnisotropy())
    );

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6ecbff);
    this.scene.fog = new THREE.Fog(0x9ee2ff, SCENE_FOG_NEAR, SCENE_FOG_FAR);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.2,
      CAMERA_FAR
    );

    // Painterly Chuck Jones sky dome surrounding the world
    const skyMat = new THREE.MeshBasicMaterial({
      map: createSkyDomeTexture(this.stageProfile.selected),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKYDOME_RADIUS, 24, 16), skyMat);
    this.scene.add(this.skyDome);

    // Crisp 3-point cartoon daylight lighting
    this.hemiLight = new THREE.HemisphereLight(0xd8f3ff, 0x3da35d, 0.64);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6dc, 1.38);
    this.sunLight.position.set(14, 26, 11);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(
      this.qualityBudget.shadowMapSize,
      this.qualityBudget.shadowMapSize
    );
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 72;
    const d = 17;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.normalBias = 0.04;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9ee8ff, 0.62);
    this.rimLight.position.set(-12, 10, -14);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    this.trackManager = new TrackManager(this.scene);
    this.particles = new ParticleSystem(this.scene);
    this.sound = new SoundManager();
    this.music = new MusicManager(this.sound);

    this.totoro = new Totoro();
    this.totoro.setBreed(this.dogRoster.equipped);
    this.totoro.setAccessory(this.bank.equipped);
    this.totoro.setSkin(this.dogRoster.equippedSkin);
    this.scene.add(this.totoro.root);

    this.dogcatcher = new Dogcatcher();
    this.scene.add(this.dogcatcher.root);
    this.scene.add(this.dogcatcher.floorNetGroup);

    this.readyBone = createReadyBone();
    this.readyBone.group.position.set(0, 0, -READY_BONE_S);
    this.scene.add(this.readyBone.group);

    // Pre-allocated cartoon wooden-and-gold Character Select Showcase Pedestal (0 per-open GPU leaks)
    this.showcasePedestal = new THREE.Group();
    this.showcasePedestal.name = 'showcasePedestal';
    this.showcasePedestal.visible = false;

    const pedPlinth = new THREE.Mesh(
      getSharedGeometry('showcase:ped_plinth', () => new THREE.CylinderGeometry(1.22, 1.32, 0.06, 36)),
      getToonMaterial(0x3a2013)
    );
    pedPlinth.position.y = 0.03;
    pedPlinth.receiveShadow = true;
    addCartoonOutline(pedPlinth, [1.03, 1.18, 1.03]);

    const pedBrass = new THREE.Mesh(
      getSharedGeometry('showcase:ped_brass', () => new THREE.CylinderGeometry(1.14, 1.19, 0.04, 36)),
      getToonMaterial(0xf5b82e, { emissive: 0x6b4700, emissiveIntensity: 0.22 })
    );
    pedBrass.position.y = 0.055;
    pedBrass.receiveShadow = true;
    addCartoonOutline(pedBrass, [1.025, 1.18, 1.025]);

    const pedTop = new THREE.Mesh(
      getSharedGeometry('showcase:ped_top', () => new THREE.CylinderGeometry(1.08, 1.10, 0.03, 36)),
      getToonMaterial(0xffffff, { map: createShowcasePedestalTexture() })
    );
    pedTop.position.y = 0.065;
    pedTop.receiveShadow = true;

    this.pedestalHalo = new THREE.Mesh(
      getSharedGeometry('showcase:ped_halo', () => new THREE.TorusGeometry(1.20, 0.024, 10, 44)),
      getSharedBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.pedestalHalo.rotation.x = Math.PI / 2;
    this.pedestalHalo.position.y = 0.095;

    this.showcasePedestal.add(pedPlinth, pedBrass, pedTop, this.pedestalHalo);
    this.scene.add(this.showcasePedestal);

    // Unified pooled biome atmosphere motes (180 pre-allocated points across all 4 stages, 0 extra draw calls)
    const snowCount = 180;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 44;
      snowPos[i * 3 + 1] = Math.random() * 18;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xfff2a6,
      size: 0.24,
      map: createBiomeMoteTexture(),
      alphaTest: 0.01,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.snowPositions = snowPos;
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = true;
    this.scene.add(this.snowPoints);

    this.hud = new HUD(hudRoot, {
      onSelectPace: (mode) => this.selectPace(mode),
      onEquipPowerSlot: (slotIndex, power) => this.equipPowerToSlot(slotIndex, power),
      onUnlockSlot2: (instantTest) => this.unlockSlot2(instantTest),
      onUnlockPower: (power, instantTest) => this.unlockPower(power, instantTest),
      onUpgradePower: (power) => this.upgradePower(power),
      onBuyConsumable: (id, qty) => this.buyConsumable(id, qty),
      onGrantTestConsumable: (id) => this.grantTestConsumables(id),
      onSwapPowerSlot: () => this.swapActivePowerSlot(),
      onActivatePower: () => this.activatePowerUp(),
      onUseBattery: () => this.useInstantBattery(),
      onUseHeadstart: () => this.activateHeadstart(),
      onSelectStage: (stage) => this.selectStage(stage),
      onUnlockStage: (stage, instantTest) => this.unlockStage(stage, instantTest),
      onOpenWardrobe: () => this.openWardrobe(),
      onCloseWardrobe: () => this.closeWardrobe(),
      onPreviewAccessory: (id) => this.previewAccessory(id),
      onUnlockOrEquipAccessory: (id, instantTest) => this.unlockOrEquipAccessory(id, instantTest),
      onPreviewDogSkin: (id) => this.previewDogSkin(id),
      onUnlockOrEquipDogSkin: (id, instantTest) => this.unlockOrEquipDogSkin(id, instantTest),
      onToggleWardrobeRunPreview: () => this.toggleWardrobeRunPreview(),
      onToggleWardrobeCameraView: () => this.toggleWardrobeCameraView(),
      onWardrobeSpinDrag: (deltaRad, velRadPerSec) => this.nudgeWardrobeSpin(deltaRad, velRadPerSec),
      onEquipDogBreed: (id) => this.equipDogBreed(id),
      onUnlockDogBreed: (id, instantTest) => this.unlockDogBreed(id, instantTest),
      onOpenDogsSelect: () => this.openDogsSelect(),
      onPreviewDogBreed: (id) => this.previewDogBreed(id),
      onReplayDogEmote: () => this.triggerBreedShowcaseEmote(this.previewBreedId),
      onCloseDogsSelect: () => this.closeDogsSelect(),
      onRollMissions: () => this.rollNewMissions(),
      onBoneTap: () => this.startIntroFromReady(),
      onToggleMute: () => {
        this.unlockAudio();
        this.sound.toggleMute();
        this.syncMusic();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onToggleMusic: () => {
        this.unlockAudio();
        this.music.toggleMusicMuted();
        this.syncMusic();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onToggleSfx: () => {
        this.unlockAudio();
        this.sound.toggleSfxMuted();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onSetMusicVolume: (volume) => {
        this.unlockAudio();
        this.music.setMusicVolume(volume, { autoUnmute: true });
        this.syncMusic();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onSetSfxVolume: (volume) => {
        this.unlockAudio();
        this.sound.setSfxVolume(volume, { autoUnmute: true });
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onPreviewSfxVolume: () => {
        this.unlockAudio();
        this.sound.playVolumePreview();
      },
      onTogglePause: () => this.togglePause(),
      onTurnLeft: () => this.requestTurn(-1),
      onTurnRight: () => this.requestTurn(1),
      onQuickRestart: () => this.restartRunWithIntro(),
      onBackToTitle: () => this.resetToReady(),
      onContinueWatchAd: () => this.startAdContinue(),
      onContinueWithBiscuit: () => this.confirmBiscuitContinue(),
      onContinueWithBones: () => this.confirmBoneContinue(),
      onContinueDecline: () => this.declineContinue(),
      onSetDevTestMode: (enabled) => this.setDevTestModeEnabled(enabled),
      onPurchaseStoreSku: (sku) => this.purchaseStoreSku(sku),
      onRestoreStorePurchases: () => this.restoreStorePurchases(),
    });

    this.input = new InputManager(canvas, this.camera, {
      onReadyBoneTap: () => this.startIntroFromReady(),
      onMoveLeft: () => this.handleHorizontalAction(-1),
      onMoveRight: () => this.handleHorizontalAction(1),
      onTurnLeft: () => this.requestTurn(-1),
      onTurnRight: () => this.requestTurn(1),
      onJump: () => this.requestJump(),
      onSlide: () => this.requestSlide(),
      onActivatePower: () => this.activatePowerUp(),
      onUseBattery: () => this.useInstantBattery(),
      onUseHeadstart: () => this.activateHeadstart(),
      onSelectPowerSlot: (slotIndex) => this.selectActivePowerSlot(slotIndex),
      onPauseToggle: () => this.togglePause(),
      onMuteToggle: () => {
        this.unlockAudio();
        this.sound.toggleMute();
        this.syncMusic();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      onQuickRestart: () => this.restartRunWithIntro(),
      isReadyState: () => this.state === 'READY' && !this.hud.isAnyModalOpen(),
      isModalOpen: () => this.hud.isAnyModalOpen(),
      onCloseModal: () => {
        this.hud.closeTopModal();
        this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      },
      isGameOverState: () => this.state === 'GAMEOVER',
      isMinigameState: () => this.state === 'MINIGAME',
      isContinuePromptState: () => this.state === 'CONTINUE_PROMPT',
      isAdMockState: () => this.state === 'AD_MOCK',
      isResumeCountdownState: () => this.state === 'RESUME_COUNTDOWN',
      onDeclineContinue: () => this.declineContinue(),
      getReadyBoneTarget: () => this.readyBone.group,
    });
    this.minigameHost = new MinigameHost(hudRoot);

    this.unbindWebGLLifecycle = bindWebGLLifecycle(canvas, document, {
      onContextLost: this.handleContextLost,
      onContextRestored: this.handleContextRestored,
      onHidden: this.pauseIfPlaying,
    });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pointerdown', this.handleFirstUserGesture, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchstart', this.handleFirstUserGesture, {
      passive: true,
      capture: true,
    });
    window.addEventListener('keydown', this.handleFirstUserGesture, { capture: true });
    window.addEventListener('resize', this.handleResize);
    this.updateCameraProjection();
    this.resetToReady();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  public getMinigameHost(): MinigameHost {
    return this.minigameHost;
  }

  public triggerDevMinigame(stage?: BiomeId, minigameId?: string, devSkin?: DogSkinId): void {
    this.resetRunState();
    this.devPreferredMinigameId = minigameId;
    this.devPreferredSkinId = devSkin;
    const targetStage: BiomeId = stage ?? this.stageProfile.selected;
    this.activeSegment = this.trackManager.reset(this.pace, targetStage);
    this.applyBiomeAtmosphere(targetStage, true);
    this.readyBone.group.visible = false;
    this.totoroS = 14;
    this.lateralX = 0;
    this.targetLane = 0;
    this.totoroWorldPos.copy(this.segmentPointToWorld(this.activeSegment, this.totoroS, 0, 0));
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.applyChaseCamera(0, true);
    this.state = 'MINIGAME';
    this.detourPhase = 'fading_in';
    this.detourPhaseTimer = 0;
    this.minigamePaused = false;
    this.minigameHost.setFadeOpacity(0);
  }

  public triggerDevContinue(reason: CaptureReason = 'net', devBones?: number): void {
    this.resetRunState();
    const targetStage: BiomeId = this.stageProfile.selected;
    this.activeSegment = this.trackManager.reset(this.pace, targetStage);
    this.applyBiomeAtmosphere(targetStage, true);
    this.readyBone.group.visible = false;
    this.distance = 342;
    this.score = 1840;
    this.bones = 28;
    this.chickens = 2;
    this.salmon = 1;
    this.isNewBest = this.score > this.bestScore;
    if (this.isNewBest) {
      this.bestScore = Math.floor(this.score);
    }
    this.powerCharge = 12;
    if (typeof devBones === 'number' && Number.isFinite(devBones)) {
      this.bank.bones = Math.max(0, Math.floor(devBones));
    }
    this.captureReason = reason;
    this.totoroS =
      reason === 'missed-turn' ? Math.max(12, this.activeSegment.length) : 20;
    this.lateralX = 0;
    this.targetLane = 0;
    this.totoroWorldPos.copy(this.segmentPointToWorld(this.activeSegment, this.totoroS, 0, 0));
    this.enterCapturedState();
    this.capturedTimer = 2.35;
    this.dogcatcher.updateFloorSlam(
      this.capturedTimer,
      this.captureAnchorPos,
      this.targetYaw,
      this.captureSurfacePitch
    );
    this.totoro.root.position.copy(this.captureAnchorPos);
    this.totoro.setPosePinnedOnFloor(this.capturedTimer);
    this.updateCaptured(0.016);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  public triggerDevCountdown(mode: 'paused' | ResumeCountdownMode): void {
    this.resetRunState();
    const targetStage: BiomeId = this.stageProfile.selected;
    this.activeSegment = this.trackManager.reset(this.pace, targetStage);
    this.applyBiomeAtmosphere(targetStage, true);
    this.readyBone.group.visible = false;
    this.distance = 248;
    this.score = 1520;
    this.bestScore = Math.max(this.bestScore, 2400);
    this.bones = 19;
    this.chickens = 1;
    this.salmon = 1;
    this.powerCharge = 12;
    this.totoroS = 22;
    this.lateralX = 0;
    this.targetLane = 0;
    this.dangerLevel = 0;
    this.dogGap = this.getChaseDist() + 9.5;
    this.totoroWorldPos.copy(this.segmentPointToWorld(this.activeSegment, this.totoroS, 0, 0));
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.totoro.root.rotation.set(0, this.targetYaw, 0);
    const fwd = dirForward(this.activeSegment.dirIndex);
    this.dogcatcher.root.position.copy(
      this.totoroWorldPos.clone().addScaledVector(fwd, -this.dogGap)
    );
    this.dogcatcher.resetNetMode();
    this.applyChaseCamera(0, true);
    this.updateLightsAround(this.totoroWorldPos);

    if (mode === 'paused') {
      this.state = 'PAUSED';
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      return;
    }
    if (mode === 'continue') {
      this.totoro.setPoseWetDogShake(0, 0.016);
    } else if (mode === 'minigame') {
      this.totoro.setPoseEarScratch(0, 0.016);
    } else {
      this.totoro.setPoseReadyBounce(0, 0.016, false);
    }
    this.startResumeCountdown(mode);
  }

  public triggerDevDetour(stage: BiomeId, side: -1 | 1 = 1, freeze = true): void {
    this.resetRunState();
    this.stageProfile.selected = stage;
    this.activeSegment = this.trackManager.reset(this.pace, stage, { side, forkS: 38 });
    this.applyBiomeAtmosphere(stage, true);
    this.readyBone.group.visible = false;
    this.distance = 460;
    this.score = 1850;
    this.bones = 12;
    this.totoroS = 14;
    this.targetLane = side;
    this.lateralX = side * LANE_WIDTH;
    this.dangerLevel = 0;
    this.dogGap = this.getChaseDist() + 9.5;
    this.totoroWorldPos.copy(
      this.segmentPointToWorld(this.activeSegment, this.totoroS, this.lateralX, 0)
    );
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.totoro.root.rotation.set(0, this.targetYaw, 0);
    const fwd = dirForward(this.activeSegment.dirIndex);
    this.dogcatcher.root.position.copy(
      this.totoroWorldPos.clone().addScaledVector(fwd, -this.dogGap)
    );
    this.dogcatcher.resetNetMode();
    this.state = 'PLAYING';
    this.devFreezeMotion = freeze;
    this.applyChaseCamera(0, true);
    this.updateLightsAround(this.totoroWorldPos);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  public triggerDevSeedBank(bones: number): void {
    this.bank.bones = Math.max(0, Math.floor(bones));
    this.saveBank();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private detectWebGLQualityBudget(): WebGLQualityBudget {
    const isCoarsePointer =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const maxTouchPoints = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0;
    return resolveWebGLQualityBudget({
      isCoarsePointer,
      maxTouchPoints,
      viewportWidth: window.innerWidth,
      devicePixelRatio: window.devicePixelRatio || 1,
    });
  }

  private unlockAudio(): void {
    this.sound.unlock();
    this.music.unlock();
  }

  private handleFirstUserGesture = (): void => {
    this.unlockAudio();
    this.syncMusic();
  };

  private handleVisibilityChange = (): void => {
    this.music.setDocumentHidden(document.hidden);
    if (document.hidden) {
      this.pauseIfPlaying();
    } else {
      this.syncMusic();
    }
  };

  private syncMusic(): void {
    this.music.update({
      state: this.state,
      stage: this.stageProfile.selected,
      dangerLevel: this.dangerLevel,
      zoomiesActive: this.zoomiesTimer > 0 || this.isHeadstartActive(),
      slowmoActive: this.slowmoTimer > 0,
      minigamePaused: this.minigamePaused,
      contextLost: this.contextLost,
      documentHidden: document.hidden,
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerdown', this.handleFirstUserGesture, { capture: true });
    window.removeEventListener('touchstart', this.handleFirstUserGesture, { capture: true });
    window.removeEventListener('keydown', this.handleFirstUserGesture, { capture: true });
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.unbindWebGLLifecycle();
    this.music.dispose();
    this.minigameHost.dispose();
    this.trackManager.clearAll();
    this.particles.dispose();
    if (this.snowPoints) {
      this.scene.remove(this.snowPoints);
      this.snowPoints.geometry.dispose();
      (this.snowPoints.material as THREE.Material).dispose();
      this.snowPoints = null;
      this.snowPositions = null;
    }
    this.input.dispose();
    this.renderer.dispose();
  }

  private loadSavedPace(): PaceMode {
    return normalizePaceMode(localStorage.getItem(STORAGE_KEYS.pace));
  }

  private loadSavedBank(): TreatBank {
    const fallback: TreatBank = {
      bones: 0,
      chickens: 0,
      salmon: 0,
      unlocked: ['none'],
      equipped: 'none',
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.bank);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<TreatBank>;
      const validIds = new Set(ACCESSORIES.map((a) => a.id));
      const unlocked: AccessoryId[] = Array.isArray(parsed.unlocked)
        ? parsed.unlocked.filter((id): id is AccessoryId => validIds.has(id))
        : ['none'];
      if (!unlocked.includes('none')) unlocked.unshift('none');
      const equipped =
        parsed.equipped && unlocked.includes(parsed.equipped) ? parsed.equipped : 'none';
      return {
        bones: Math.max(0, Number(parsed.bones) || 0),
        chickens: Math.max(0, Number(parsed.chickens) || 0),
        salmon: Math.max(0, Number(parsed.salmon) || 0),
        unlocked,
        equipped,
      };
    } catch {
      return fallback;
    }
  }

  private saveBank(): void {
    localStorage.setItem(STORAGE_KEYS.bank, JSON.stringify(this.bank));
  }

  private getScoreMultiplier(): number {
    return computeScoreMultiplier(
      this.stampProfile.grandSweepUnlocked,
      this.multiplierTimer > 0,
      this.isBubbleActive(),
      this.slowmoTimer > 0,
      this.pace
    );
  }

  private getTreatBankMultiplier(): number {
    return this.stampProfile.grandSweepUnlocked ? 2 : 1;
  }

  private recordMissionProgress(kind: MissionKind, amount: number): void {
    const { newlyCompleted, changed } = advanceMissions(this.missionState, kind, amount);
    if (!changed) return;

    saveMissionState(this.missionState);
    if (newlyCompleted.length > 0) {
      let bankChanged = false;
      for (const m of newlyCompleted) {
        if (m.rewardBones > 0) {
          this.bank.bones += m.rewardBones;
          bankChanged = true;
        }
        if (m.rewardSalmon > 0) {
          this.bank.salmon += m.rewardSalmon;
          bankChanged = true;
        }
        this.missionToastTimer = 3.2;
        this.missionToastTitle = m.title;
        this.missionToastReward = formatMissionReward(m);
      }
      if (bankChanged) {
        this.saveBank();
      }
      this.sound.playMissionComplete();
      this.particles.spawnTreatBurst(this.totoroWorldPos, 0xffd43b);
      this.hud.spawnPopup(
        'GOAL DONE!',
        '#70e000',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
        1.15
      );
    }
  }

  private rollNewMissions(): void {
    this.sound.unlock();
    this.sound.playLaneSwitch();
    this.missionState = rollFreshMissionSet(this.missionState, this.stageProfile.selected);
    saveMissionState(this.missionState);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private handleStageMilestone(milestoneNumber: number): void {
    const stage = this.stageProfile.selected;
    this.milestonesClearedThisRun = Math.max(this.milestonesClearedThisRun, milestoneNumber);

    const { newlyStamped, masteryJustUnlocked } = recordStageMilestone(
      this.stampProfile,
      stage,
      this.milestonesClearedThisRun
    );
    saveStampProfile(this.stampProfile);

    if (newlyStamped && !this.newStampsThisRun.includes(stage)) {
      this.newStampsThisRun.push(stage);
    }
    if (masteryJustUnlocked) {
      this.unlockedGrandSweepThisRun = true;
    }

    this.recordMissionProgress('reach_milestone', 1);

    const meta = BIOME_LABELS[stage];
    const mult = this.getScoreMultiplier();
    const milestoneMeters = milestoneNumber * ZONE_LENGTH;

    if (masteryJustUnlocked) {
      this.zoneBannerTitle = '👑 STAGE MASTER!';
      this.zoneBannerSubtitle = `${milestoneMeters}m! +1× MULT & GOLDEN TRAIL!`;
      this.score += 500;
      this.sound.playCollectSalmon();
      this.sound.playStampEarned();
    } else if (newlyStamped) {
      this.zoneBannerTitle = `${meta.title} ${milestoneMeters}m!`;
      this.zoneBannerSubtitle = '🏅 STAGE STAMP EARNED! +150 BONUS!';
      this.score += 150 * mult;
      this.sound.playStampEarned();
    } else {
      this.zoneBannerTitle = `${meta.title} ${milestoneMeters}m!`;
      this.zoneBannerSubtitle = '+150 MILESTONE BONUS!';
      this.score += 150 * mult;
      this.sound.playCollectSalmon();
    }
    this.zoneBannerTimer = 3.2;
  }

  private canAffordAccessory(acc: AccessoryDef): boolean {
    return (
      this.bank.bones >= acc.costBones &&
      this.bank.chickens >= acc.costChickens &&
      this.bank.salmon >= acc.costSalmon
    );
  }

  private unlockOrEquipAccessory(id: AccessoryId, instantTest = false): void {
    if (instantTest && !this.devTestMode) return;
    this.sound.unlock();
    const res = unlockOrEquipAccessoryInBank(this.bank, id, instantTest);
    if (!res.ok) return;

    this.bank = res.bank;
    this.previewAccessoryId = id;
    this.totoro.setAccessory(id);
    this.saveBank();
    if (this.wardrobeOpen) {
      this.wardrobeTryOnSpinTimer = 0;
    }

    if (res.newlyUnlocked) {
      this.sound.playCollectSalmon();
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    } else {
      this.sound.playCollectBone(3);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private openWardrobe(): void {
    if (this.state !== 'READY') return;
    if (this.dogsSelectOpen) {
      this.dogsSelectOpen = false;
      this.previewBreedId = this.dogRoster.equipped;
      this.totoro.setBreed(this.dogRoster.equipped);
    }
    this.wardrobeOpen = true;
    this.previewAccessoryId = this.bank.equipped;
    this.previewSkinId = this.dogRoster.equippedSkin;
    this.wardrobeRunPreview = false;
    this.wardrobeCameraView = 'front';
    this.wardrobeSpinAngle = 0;
    this.wardrobeSpinVel = 0;
    this.wardrobeTryOnSpinTimer = 99;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.wardrobeFidgetCooldown = 2.6;
    this.readyBone.group.visible = false;
    this.dogcatcher.root.visible = false;
    this.totoro.root.position.set(0, 0.08, 0);
    this.totoro.setBreed(this.dogRoster.equipped);
    this.totoro.setAccessory(this.previewAccessoryId);
    this.totoro.setSkin(this.previewSkinId);
    this.totoro.resetPose();
    this.syncShowcasePedestalAndLighting();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private previewAccessory(id: AccessoryId): void {
    this.sound.unlock();
    this.previewAccessoryId = id;
    this.totoro.setAccessory(id);
    this.wardrobeTryOnSpinTimer = 0;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.wardrobeFidgetCooldown =
      WARDROBE_FIDGET_INTERVAL_MIN +
      Math.random() * (WARDROBE_FIDGET_INTERVAL_MAX - WARDROBE_FIDGET_INTERVAL_MIN);
    this.sound.playCollectBone(1);
    this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.02, 0), 0xffe066);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private previewDogSkin(id: DogSkinId): void {
    this.sound.unlock();
    this.previewSkinId = id;
    this.totoro.setSkin(id);
    this.wardrobeTryOnSpinTimer = 0;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.wardrobeFidgetCooldown =
      WARDROBE_FIDGET_INTERVAL_MIN +
      Math.random() * (WARDROBE_FIDGET_INTERVAL_MAX - WARDROBE_FIDGET_INTERVAL_MIN);
    this.sound.playCollectBone(2);
    this.particles.spawnTreatBurst(new THREE.Vector3(0, 0.96, 0), 0xffd43b);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private unlockOrEquipDogSkin(id: DogSkinId, instantTest = false): void {
    if (instantTest && !this.devTestMode) return;
    this.sound.unlock();
    if (this.dogRoster.unlockedSkins.includes(id)) {
      const res = equipDogSkinInProfile(this.dogRoster, id);
      if (!res.ok) return;
      this.dogRoster = res.profile;
      saveDogRosterProfile(this.dogRoster);
      this.previewSkinId = id;
      this.totoro.setSkin(id);
      if (this.wardrobeOpen) this.wardrobeTryOnSpinTimer = 0;
      this.sound.playCollectBone(3);
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      return;
    }

    const res = unlockDogSkinInProfile(this.dogRoster, id, this.bank.bones, instantTest);
    if (!res.ok) return;
    if (res.bonesSpent > 0) {
      this.bank.bones -= res.bonesSpent;
      this.saveBank();
    }
    this.dogRoster = res.profile;
    saveDogRosterProfile(this.dogRoster);
    this.previewSkinId = id;
    this.totoro.setSkin(id);
    if (this.wardrobeOpen) this.wardrobeTryOnSpinTimer = 0;
    this.sound.playCollectSalmon();
    this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private toggleWardrobeRunPreview(): void {
    this.sound.unlock();
    this.wardrobeRunPreview = !this.wardrobeRunPreview;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.wardrobeFidgetCooldown = 3.2;
    this.sound.playCollectBone(this.wardrobeRunPreview ? 3 : 1);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private toggleWardrobeCameraView(): void {
    this.sound.unlock();
    this.wardrobeCameraView = this.wardrobeCameraView === 'front' ? 'back' : 'front';
    this.wardrobeSpinAngle = 0;
    this.wardrobeSpinVel = 0;
    this.sound.playCollectBone(2);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private nudgeWardrobeSpin(deltaRad: number, velRadPerSec: number): void {
    this.wardrobeSpinAngle += deltaRad;
    this.wardrobeSpinVel = clamp(velRadPerSec, -10, 10);
  }

  private closeWardrobe(): void {
    if (!this.wardrobeOpen) return;
    this.wardrobeOpen = false;
    this.wardrobeRunPreview = false;
    this.wardrobeCameraView = 'front';
    this.wardrobeSpinAngle = 0;
    this.wardrobeSpinVel = 0;
    this.wardrobeTryOnSpinTimer = 99;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.previewAccessoryId = this.bank.equipped;
    this.previewSkinId = this.dogRoster.equippedSkin;
    this.totoro.root.position.set(0, 0, 0);
    this.totoro.setAccessory(this.bank.equipped);
    this.totoro.setSkin(this.dogRoster.equippedSkin);
    this.totoro.resetPose();
    this.readyBone.group.visible = true;
    this.dogcatcher.root.visible = true;
    this.syncShowcasePedestalAndLighting();
    this.hud.clearPopups();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private openDogsSelect(): void {
    if (this.state !== 'READY') return;
    if (this.wardrobeOpen) {
      this.wardrobeOpen = false;
      this.previewAccessoryId = this.bank.equipped;
      this.previewSkinId = this.dogRoster.equippedSkin;
      this.totoro.setAccessory(this.bank.equipped);
      this.totoro.setSkin(this.dogRoster.equippedSkin);
      this.wardrobeRunPreview = false;
      this.wardrobeCameraView = 'front';
    }
    this.dogsSelectOpen = true;
    this.previewBreedId = this.dogRoster.equipped;
    this.readyBone.group.visible = false;
    this.dogcatcher.root.visible = false;
    this.totoro.root.position.set(0, 0.08, 0);
    this.totoro.setBreed(this.previewBreedId);
    this.syncShowcasePedestalAndLighting();
    this.triggerBreedShowcaseEmote(this.previewBreedId);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private previewDogBreed(id: DogBreedId): void {
    this.previewBreedId = id;
    this.totoro.setBreed(id);
    this.triggerBreedShowcaseEmote(id);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private closeDogsSelect(): void {
    if (!this.dogsSelectOpen) return;
    this.dogsSelectOpen = false;
    this.previewBreedId = this.dogRoster.equipped;
    this.totoro.root.position.set(0, 0, 0);
    this.totoro.setBreed(this.dogRoster.equipped);
    this.totoro.resetPose();
    this.readyBone.group.visible = true;
    this.dogcatcher.root.visible = true;
    this.syncShowcasePedestalAndLighting();
    this.hud.clearPopups();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private triggerBreedShowcaseEmote(id: DogBreedId): void {
    this.showcaseEmoteTimer = 0;
    this.sound.unlock();
    this.sound.playBreedEmote(id);
    const def = getDogBreedDef(id);
    this.hud.spawnPopup(def.emotePopup, '#ffd43b', new THREE.Vector3(0, 1.48, 0), 1.15);
    this.particles.spawnTreatBurst(new THREE.Vector3(0, 0.95, 0), 0xffd43b);
  }

  private equipDogBreed(id: DogBreedId): void {
    this.sound.unlock();
    const res = equipDogBreedInProfile(this.dogRoster, id);
    if (!res.ok) return;
    this.dogRoster = res.profile;
    saveDogRosterProfile(this.dogRoster);
    this.previewBreedId = id;
    this.totoro.setBreed(id);
    if (this.dogsSelectOpen) {
      this.triggerBreedShowcaseEmote(id);
    } else {
      this.sound.playCollectBone(3);
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 0.95, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private unlockDogBreed(id: DogBreedId, instantTest = false): void {
    if (instantTest && !this.devTestMode) return;
    this.sound.unlock();
    const res = unlockDogBreedInProfile(this.dogRoster, id, this.bank.bones, instantTest);
    if (!res.ok) return;
    if (res.bonesSpent > 0) {
      this.bank.bones = Math.max(0, this.bank.bones - res.bonesSpent);
      this.saveBank();
    }
    this.dogRoster = res.profile;
    saveDogRosterProfile(this.dogRoster);
    this.previewBreedId = id;
    this.totoro.setBreed(id);
    if (this.dogsSelectOpen) {
      this.triggerBreedShowcaseEmote(id);
    } else {
      this.sound.playCollectSalmon();
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 0.95, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private selectPace(mode: PaceMode): void {
    this.pace = mode;
    localStorage.setItem(STORAGE_KEYS.pace, mode);
    this.sound.unlock();
    this.sound.playLaneSwitch();
    if (this.state === 'READY') {
      this.activeSegment = this.trackManager.reset(this.pace, this.stageProfile.selected);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private isBubbleActive(): boolean {
    return this.bubbleTimer > 0 && this.bubbleHitsLeft > 0;
  }

  private isAnySuperpowerActive(): boolean {
    return (
      this.zoomiesTimer > 0 ||
      this.superMagnetTimer > 0 ||
      this.barkTimer > 0 ||
      this.isBubbleActive() ||
      this.slowmoTimer > 0 ||
      this.glideTimer > 0 ||
      this.burrowTimer > 0
    );
  }

  private getSelectedPowerId(): PowerUpId {
    const idx: 0 | 1 = this.powerProfile.slot2Unlocked ? this.activePowerIndex : 0;
    return this.powerProfile.equippedLoadout[idx];
  }

  private selectActivePowerSlot(slotIndex: 0 | 1): void {
    if (slotIndex === 1 && !this.powerProfile.slot2Unlocked) return;
    if (this.activePowerIndex === slotIndex) return;

    const wasReady =
      !this.isAnySuperpowerActive() &&
      this.powerCharge >= this.activePowerChargeGoal;
    this.activePowerIndex = slotIndex;
    this.sound.unlock();
    this.sound.playLaneSwitch();

    const newDef = getPowerUpDef(this.getSelectedPowerId());
    if (
      this.state === 'PLAYING' &&
      !this.isAnySuperpowerActive() &&
      !wasReady &&
      this.powerCharge >= this.activePowerChargeGoal
    ) {
      this.sound.playPowerReady();
      this.hud.spawnPopup(
        `${newDef.icon} ${newDef.shortName.toUpperCase()} READY!`,
        newDef.accentColor,
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.18
      );
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private swapActivePowerSlot(): void {
    if (!this.powerProfile.slot2Unlocked) return;
    this.selectActivePowerSlot(this.activePowerIndex === 0 ? 1 : 0);
  }

  private equipPowerToSlot(slotIndex: 0 | 1, powerId: PowerUpId): void {
    if (!assignPowerToSlot(this.powerProfile, slotIndex, powerId)) return;
    savePowerLoadoutProfile(this.powerProfile);
    this.sound.unlock();
    this.sound.playLaneSwitch();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private unlockSlot2(instantTest: boolean): void {
    if (instantTest && !this.devTestMode) return;
    if (!unlockSlot2InProfile(this.powerProfile, this.bank, instantTest)) return;
    if (!instantTest) {
      this.saveBank();
    }
    savePowerLoadoutProfile(this.powerProfile);
    this.sound.unlock();
    this.sound.playStampEarned();
    if (this.state === 'READY') {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private unlockPower(powerId: PowerUpId, instantTest: boolean): void {
    if (instantTest && !this.devTestMode) return;
    if (!unlockPowerInProfile(this.powerProfile, this.bank, powerId, instantTest)) return;
    if (!instantTest) {
      this.saveBank();
    }
    savePowerLoadoutProfile(this.powerProfile);
    this.sound.unlock();
    this.sound.playStampEarned();
    if (this.state === 'READY') {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private getPowerLevel(id: PowerUpId): number {
    return this.powerProfile.powerLevels[id] ?? 1;
  }

  private getPowerStats(id: PowerUpId): PowerLevelStats {
    return getPowerStatsForLevel(id, this.getPowerLevel(id));
  }

  private upgradePower(powerId: PowerUpId): void {
    const res = upgradePowerInProfile(this.powerProfile, powerId, this.bank.bones);
    if (!res.upgraded) return;
    this.powerProfile = res.profile;
    this.bank.bones = res.remainingBones;
    this.saveBank();
    savePowerLoadoutProfile(this.powerProfile);
    this.sound.unlock();
    this.sound.playUpgradeLevelUp();
    if (this.state === 'READY') {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private buyConsumable(id: ConsumableId, qty: ConsumablePackQty): void {
    const res = buyConsumablePack(this.consumables, id, qty, this.bank.bones);
    if (!res.purchased) return;
    this.consumables = res.inventory;
    this.bank.bones = res.remainingBones;
    this.saveBank();
    saveConsumableInventory(this.consumables);
    this.unlockAudio();
    this.sound.playPackPurchase();
    if (this.state === 'READY') {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private grantTestConsumables(id: ConsumableId): void {
    if (!this.devTestMode) return;
    this.consumables = grantTestConsumablePack(this.consumables, id, 3);
    saveConsumableInventory(this.consumables);
    this.unlockAudio();
    this.sound.playPackPurchase();
    if (this.state === 'READY') {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  public setDevTestModeEnabled(enabled: boolean): void {
    this.devTestMode = setDevTestMode(enabled);
    this.unlockAudio();
    this.sound.playLaneSwitch();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  public async purchaseStoreSku(sku: string): Promise<StorePurchaseOutcome> {
    const currentState = {
      bank: this.bank,
      dogRoster: this.dogRoster,
      consumables: this.consumables,
      entitlements: this.storeEntitlements,
    };
    if (isStoreSkuAlreadyOwned(sku, currentState)) {
      return {
        billing: {
          status: 'already_owned',
          sku,
          message: 'You already own this item.',
        },
        grantedBones: 0,
        grantedDogBreeds: [],
        grantedSkins: [],
        grantedAccessories: [],
        grantedConsumables: {},
      };
    }

    const billing = await this.storeService.purchaseSku(sku, this.devTestMode);
    if (billing.status !== 'purchased') {
      return {
        billing,
        grantedBones: 0,
        grantedDogBreeds: [],
        grantedSkins: [],
        grantedAccessories: [],
        grantedConsumables: {},
      };
    }

    const { state, outcome } = applyStoreProductPurchase(sku, currentState, billing);
    this.bank = state.bank;
    this.dogRoster = state.dogRoster;
    this.consumables = state.consumables;
    this.storeEntitlements = state.entitlements;

    const product = getStoreProductBySku(sku);
    let newlyEquippedDog: DogBreedId | null = null;
    if (product?.kind === 'dog_unlock' && outcome.grantedDogBreeds.length === 1) {
      const breedId = outcome.grantedDogBreeds[0];
      this.dogRoster.equipped = breedId;
      this.previewBreedId = breedId;
      this.totoro.setBreed(breedId);
      newlyEquippedDog = breedId;
    } else if (product?.kind === 'skin_unlock' && outcome.grantedSkins.length === 1) {
      const skinId = outcome.grantedSkins[0];
      this.dogRoster.equippedSkin = skinId;
      this.previewSkinId = skinId;
      this.totoro.setSkin(skinId);
      if (this.wardrobeOpen) {
        this.wardrobeTryOnSpinTimer = 0;
      }
    }

    this.saveBank();
    saveDogRosterProfile(this.dogRoster);
    saveConsumableInventory(this.consumables);
    saveStoreEntitlements(this.storeEntitlements);

    this.unlockAudio();
    if (newlyEquippedDog && this.dogsSelectOpen) {
      this.triggerBreedShowcaseEmote(newlyEquippedDog);
    } else if (outcome.grantedDogBreeds.length > 0 || outcome.grantedSkins.length > 0) {
      this.sound.playUpgradeLevelUp();
    } else {
      this.sound.playPackPurchase();
    }
    if (this.state === 'READY' && !(newlyEquippedDog && this.dogsSelectOpen)) {
      this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
    return outcome;
  }

  public async restoreStorePurchases(): Promise<StoreRestoreOutcome> {
    const currentState = {
      bank: this.bank,
      dogRoster: this.dogRoster,
      consumables: this.consumables,
      entitlements: this.storeEntitlements,
    };
    const billing = await this.storeService.restorePurchases(this.devTestMode);
    const { state, outcome } = applyStoreRestore(billing, currentState);
    if (billing.status === 'restored') {
      this.bank = state.bank;
      this.dogRoster = state.dogRoster;
      this.storeEntitlements = state.entitlements;
      this.saveBank();
      saveDogRosterProfile(this.dogRoster);
      saveStoreEntitlements(this.storeEntitlements);
      const totalRestored =
        outcome.newlyRestoredDogs.length +
        outcome.newlyRestoredSkins.length +
        outcome.newlyRestoredAccessories.length;
      if (totalRestored > 0) {
        this.unlockAudio();
        this.sound.playStampEarned();
      }
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
    }
    return outcome;
  }

  private isHeadstartActive(): boolean {
    return this.headstartRemainingM > 0;
  }

  private activateHeadstart(): void {
    if (
      !isHeadstartOfferAvailable({
        state: this.state,
        headstartCount: this.consumables.headstart,
        distanceM: this.distance,
        offerRemainingSec: this.headstartOfferTimer,
        headstartActive: this.isHeadstartActive(),
      })
    ) {
      return;
    }
    const res = consumeItem(this.consumables, 'headstart');
    if (!res.consumed) return;
    this.consumables = res.inventory;
    saveConsumableInventory(this.consumables);

    this.headstartOfferTimer = 0;
    this.headstartRemainingM = HEADSTART_DISTANCE_M;
    this.headstartLandingGraceTimer = 0;
    this.headstartTrailAccum = 0;

    // Cancel active slide/jump/trampoline/power timers cleanly
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.velY = 0;
    this.trampolineLaunchActive = false;
    this.superMagnetTimer = 0;
    this.magnetTimer = 0;
    this.zoomiesTimer = 0;
    this.zoomiesTrailAccum = 0;
    this.zoomiesTurnGrace = false;
    this.zoomiesAutoBuffered = false;
    this.barkTimer = 0;
    this.barkRingAccum = 0;
    this.barkPoseTimer = 0;
    this.barkBlastComboCount = 0;
    this.bubbleTimer = 0;
    this.bubbleHitsLeft = 0;
    this.bubbleIFrames = 0;
    this.totoro.setBubbleShieldVisual(0, 0, 0);
    this.slowmoTimer = 0;
    this.slowmoTrailAccum = 0;
    this.timeScale = 1.0;
    this.glideTimer = 0;
    this.glideHovering = false;
    this.glideDiveSlidePending = false;
    this.glideLandingGraceTimer = 0;
    this.burrowTimer = 0;
    this.burrowPopupGraceTimer = 0;
    this.burrowTrailAccum = 0;
    this.burrowTreasureAccum = 0;
    this.burrowSalmonFoundThisCast = false;

    this.dangerLevel = 0;
    this.dangerTimer = 0;
    this.tripShockTimer = 0;
    this.dogGap = this.getChaseDist() + 14.0;
    this.excitedTimer = Math.max(this.excitedTimer, 2.5);
    this.addCameraShake(0.22);

    this.unlockAudio();
    this.sound.playHeadstartLaunch();
    this.syncMusic();
    this.particles.spawnTreatBurst(this.totoroWorldPos, 0xff6b00);
    this.hud.spawnPopup(
      `🚀 ACME ROCKET! ${HEADSTART_DISTANCE_M}m!`,
      '#ff6b00',
      this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.15, 0)),
      1.32
    );
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private useInstantBattery(): void {
    const res = applyInstantBatteryCharge({
      inventory: this.consumables,
      state: this.state,
      powerCharge: this.powerCharge,
      activePowerChargeGoal: this.activePowerChargeGoal,
      isAnySuperpowerActive: this.isAnySuperpowerActive() || this.isHeadstartActive(),
    });
    if (!res.used) return;
    this.consumables = res.inventory;
    saveConsumableInventory(this.consumables);
    this.powerCharge = res.nextPowerCharge;
    this.unlockAudio();
    this.sound.playBatteryCharge();
    this.particles.spawnTreatBurst(this.totoroWorldPos, 0xffd43b);
    this.hud.spawnPopup(
      '⚡ FULL CHARGE!',
      '#ffd43b',
      this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.15, 0)),
      1.28
    );
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private chargePower(amount: number): void {
    const selectedId = this.getSelectedPowerId();
    const result = accumulatePowerCharge(
      this.powerCharge,
      amount,
      selectedId,
      this.isAnySuperpowerActive() || this.isHeadstartActive(),
      this.activePowerChargeGoal
    );
    this.powerCharge = result.nextCharge;
    if (result.becameReady) {
      this.sound.playPowerReady();
      const def = getPowerUpDef(selectedId);
      this.hud.spawnPopup(
        `${def.icon} POWER READY!`,
        def.accentColor,
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.18
      );
    }
  }

  private setGlideHover(hover: boolean, autoSlideOnLand: boolean): void {
    if (hover) {
      this.glideHovering = true;
      this.glideDiveSlidePending = false;
      this.glideLandingGraceTimer = 0;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.glideFlapVisualTimer = 0.36;
      this.velY = Math.max(this.velY, GLIDE_ASCEND_SPEED);
      this.posY = Math.max(this.posY, 0.02);
      this.sound.playGlideFlap();
      this.totoro.triggerSquash(0.84, 1.24, 0.94);
      this.particles.spawnWindPuff(this.totoroWorldPos, 9);
    } else {
      this.glideHovering = false;
      this.glideDiveSlidePending = autoSlideOnLand;
      this.velY = Math.min(this.velY, -GLIDE_DESCEND_SPEED);
      this.sound.playGlideDrop();
      this.totoro.triggerSquash(1.16, 0.76, 1.14);
    }
  }

  private activatePowerUp(): void {
    if (this.isHeadstartActive()) return;
    if (this.state === 'PLAYING' && this.glideTimer > 0) {
      this.sound.unlock();
      this.setGlideHover(!this.glideHovering, false);
      return;
    }
    const selectedId = this.getSelectedPowerId();
    const stats = this.getPowerStats(selectedId);
    if (
      this.state !== 'PLAYING' ||
      this.isAnySuperpowerActive() ||
      this.powerCharge < this.activePowerChargeGoal
    ) {
      return;
    }
    this.sound.unlock();
    this.powerCharge = 0;
    this.activePowerChargeGoal = getPowerChargeTargetForDistance(this.distance);
    this.sound.playPowerActivate(selectedId);

    if (selectedId === 'magnet') {
      this.superMagnetTimer = stats.duration;
      this.excitedTimer = Math.max(this.excitedTimer, 2.5);
      this.particles.spawnTreatBurst(this.totoroWorldPos, 0xff8a3d);
      this.hud.spawnPopup(
        '🧲 SUPER MAGNET!',
        '#ff8a3d',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.0, 0)),
        1.22
      );
    } else if (selectedId === 'bark') {
      this.barkTimer = stats.duration;
      this.barkRingAccum = 0;
      this.barkPoseTimer = 0.42;
      this.barkBlastComboCount = 0;
      this.barkBlastSfxCooldown = BARK_BLAST_SFX_COOLDOWN;
      this.excitedTimer = Math.max(this.excitedTimer, stats.duration);
      this.dangerLevel = 0;
      this.dangerTimer = 0;
      this.tripShockTimer = 0;
      this.dogGap = Math.max(this.dogGap, this.getChaseDist() + 8.5);
      this.totoro.triggerSquashImpulse(1.18, 1.16, 0.84);
      this.addCameraShake(0.22);
      this.emitSonicStreamRing(true);
      this.sweepSonicBarkStream();
      this.hud.spawnPopup(
        '🔊 SONIC WOOF!',
        '#a855f7',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.25
      );
    } else if (selectedId === 'bubble') {
      this.bubbleTimer = stats.duration;
      this.bubbleHitsLeft = stats.maxHits;
      this.bubbleIFrames = 0;
      this.excitedTimer = Math.max(this.excitedTimer, 2.5);
      this.dangerLevel = 0;
      this.dangerTimer = 0;
      this.tripShockTimer = 0;
      this.addCameraShake(0.14);
      this.totoro.triggerSquashImpulse(1.12, 1.18, 0.88);
      this.totoro.setBubbleShieldVisual(this.bubbleHitsLeft, this.elapsed, 0);
      this.particles.spawnBubbleBurst(this.totoroWorldPos, false);
      this.hud.spawnPopup(
        stats.maxHits >= 3 ? '🫧 3-HIT BUBBLE! +1×' : '🫧 BUBBLE GUARD! +1×',
        '#22d3ee',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.22
      );
    } else if (selectedId === 'slowmo') {
      this.slowmoTimer = stats.duration;
      this.slowmoTrailAccum = 0;
      this.timeScale = computeSlowmoTimeScale(this.slowmoTimer, stats.duration);
      this.excitedTimer = Math.max(this.excitedTimer, 2.0);
      this.addCameraShake(0.1);
      this.totoro.triggerSquashImpulse(1.12, 0.88, 1.08);
      this.particles.spawnGoldenSparkle(
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 0.55, 0))
      );
      this.hud.spawnPopup(
        '⏱️ SLOW-MO! +2×',
        '#818cf8',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.0, 0)),
        1.22
      );
    } else if (selectedId === 'glide') {
      this.glideTimer = stats.duration;
      this.glideHovering = true;
      this.glideDiveSlidePending = false;
      this.glideLandingGraceTimer = 0;
      this.glideHoverPhase = 0;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.glideFlapVisualTimer = 0.4;
      this.glideTrailAccum = 0;
      this.velY = Math.max(this.velY, GLIDE_ASCEND_SPEED);
      this.posY = Math.max(this.posY, 0.02);
      this.excitedTimer = Math.max(this.excitedTimer, 2.5);
      this.addCameraShake(0.1);
      this.totoro.triggerSquashImpulse(0.88, 1.22, 0.94);
      this.particles.spawnWindPuff(this.totoroWorldPos, 10);
      this.hud.spawnPopup(
        '🪽 HOVER FLIGHT!',
        '#38bdf8',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.22
      );
    } else if (selectedId === 'burrow') {
      this.burrowTimer = stats.duration;
      this.burrowPopupGraceTimer = 0;
      this.burrowTrailAccum = 0;
      this.burrowTreasureAccum = 0;
      this.burrowSalmonFoundThisCast = false;
      this.posY = 0;
      this.velY = 0;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.excitedTimer = Math.max(this.excitedTimer, stats.duration);
      this.dangerLevel = 0;
      this.dangerTimer = 0;
      this.tripShockTimer = 0;
      this.dogGap = Math.max(this.dogGap, this.getChaseDist() + 8.5);
      this.addCameraShake(0.18);
      this.totoro.triggerSquashImpulse(1.24, 0.56, 1.2);
      this.particles.spawnDirtBurst(this.totoroWorldPos, 14, 1.1);
      this.hud.spawnPopup(
        '🐾 BURROW!',
        '#d97706',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.22
      );
    } else {
      this.zoomiesTimer = stats.duration;
      this.excitedTimer = Math.max(this.excitedTimer, stats.duration);
      this.dangerLevel = 0;
      this.dangerTimer = 0;
      this.tripShockTimer = 0;
      this.addCameraShake(0.18);
      this.totoro.triggerSquashImpulse(0.82, 1.24, 1.18);
      this.particles.spawnTreatBurst(this.totoroWorldPos, 0x38bdf8);
      this.hud.spawnPopup(
        '⚡ INVINCIBLE ZOOMIES!',
        '#38bdf8',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.25
      );
    }
  }

  private emitSonicStreamRing(isInitial: boolean): void {
    const forward = dirForward(this.activeSegment.dirIndex);
    const yaw = dirYaw(this.activeSegment.dirIndex);
    const snoutOrigin = this.totoroWorldPos
      .clone()
      .addScaledVector(forward, 0.75)
      .add(new THREE.Vector3(0, 0.88, 0));
    this.particles.spawnSonicWave(snoutOrigin, forward, yaw, this.speed);
    if (isInitial) {
      this.particles.spawnSonicBlastBurst(snoutOrigin);
    }
  }

  private sweepSonicBarkStream(): void {
    const targets = collectForwardBlastTargets(
      this.activeSegment,
      this.totoroS,
      BARK_BLAST_RANGE
    );
    if (targets.length === 0) return;

    const mult = this.getScoreMultiplier();
    const bankMult = this.getTreatBankMultiplier();
    let blastPopups = 0;

    for (const { segment, obstacle } of targets) {
      obstacle.hit = true;
      obstacle.cleared = true;
      obstacle.activated = false;
      obstacle.mesh.visible = false;
      if (isSkyDropObstacleKind(obstacle.kind)) {
        obstacle.anvilState = 'landed';
      }

      const reward = computeBarkBlastReward(this.barkBlastComboCount, mult, bankMult);
      this.barkBlastComboCount += 1;

      this.score += reward.scoreGain;
      if (this.score > this.bestScore) {
        this.bestScore = Math.floor(this.score);
        this.isNewBest = true;
      }

      this.bones += reward.runBoneGain;
      this.bank.bones += reward.bankBoneGain;
      this.recordMissionProgress('grab_bones', reward.runBoneGain);

      const obsWorld = this.segmentPointToWorld(segment, obstacle.s, obstacle.centerX, 0.9);
      this.particles.spawnSonicBlastBurst(obsWorld, true);
      if (blastPopups < 3) {
        blastPopups += 1;
        const label =
          this.barkBlastComboCount === 1
            ? `BARK BLAST! +${reward.runBoneGain} 🦴`
            : `WOOF ×${this.barkBlastComboCount}! +${reward.runBoneGain} 🦴`;
        const popupScale =
          this.barkBlastComboCount === 1
            ? 1.14
            : Math.min(1.34, 1.12 + this.barkBlastComboCount * 0.03);
        this.hud.spawnPopup(
          label,
          '#ffd43b',
          obsWorld.clone().add(new THREE.Vector3(0, 0.95, 0)),
          popupScale
        );
      }
    }

    this.saveBank();
    this.barkPoseTimer = Math.max(this.barkPoseTimer, 0.22);
    this.addCameraShake(0.08);
    if (this.barkBlastSfxCooldown <= 0) {
      this.sound.playBarkBlastPop(this.barkBlastComboCount);
      this.barkBlastSfxCooldown = BARK_BLAST_SFX_COOLDOWN;
    }
  }

  private selectStage(stage: StageId): void {
    if (!this.stageProfile.unlocked.includes(stage)) return;
    this.stageProfile.selected = stage;
    saveStageProfile(this.stageProfile);
    if (ensureStageMissions(this.missionState, stage)) {
      saveMissionState(this.missionState);
    }
    this.sound.unlock();
    this.sound.playLaneSwitch();
    if (this.state === 'READY') {
      this.activeSegment = this.trackManager.reset(this.pace, stage);
      this.applyBiomeAtmosphere(this.activeSegment.biome, true);
      this.particles.clear();
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private unlockStage(stage: StageId, instantTest: boolean): void {
    if (instantTest && !this.devTestMode) return;
    const def = STAGES.find((s) => s.id === stage);
    if (!def || !def.available) return;

    if (this.stageProfile.unlocked.includes(stage)) {
      this.selectStage(stage);
      return;
    }

    if (!instantTest) {
      if (
        this.bank.bones < def.costBones ||
        this.bank.chickens < def.costChickens ||
        this.bank.salmon < def.costSalmon
      ) {
        return;
      }
      this.bank.bones -= def.costBones;
      this.bank.chickens -= def.costChickens;
      this.bank.salmon -= def.costSalmon;
      this.saveBank();
    }

    this.stageProfile.unlocked.push(stage);
    this.stageProfile.selected = stage;
    saveStageProfile(this.stageProfile);

    if (ensureStageMissions(this.missionState, stage)) {
      saveMissionState(this.missionState);
    }

    this.sound.unlock();
    this.sound.playStampEarned();
    this.particles.spawnTreatBurst(new THREE.Vector3(0, 1.0, 0), 0xffd43b);

    if (this.state === 'READY') {
      this.activeSegment = this.trackManager.reset(this.pace, stage);
      this.applyBiomeAtmosphere(this.activeSegment.biome, true);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private syncShowcasePedestalAndLighting(): void {
    const inShowcase = this.dogsSelectOpen || this.wardrobeOpen;
    this.showcasePedestal.visible = inShowcase;
    this.hemiLight.intensity = inShowcase
      ? this.baseHemiIntensity * 1.16
      : this.baseHemiIntensity;
    this.rimLight.intensity = inShowcase
      ? this.baseRimIntensity * 1.32
      : this.baseRimIntensity;
  }

  private applyBiomeAtmosphere(biome: BiomeId, instant: boolean): void {
    this.currentBiome = biome;
    const mat = this.skyDome.material as THREE.MeshBasicMaterial;
    mat.map = createSkyDomeTexture(biome);
    mat.needsUpdate = true;

    const meta = BIOME_LABELS[biome];
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(meta.fogHex);
    }
    this.scene.background = new THREE.Color(meta.fogHex);

    if (biome === 'alley') {
      this.hemiLight.color.setHex(0xb8d4ff);
      this.hemiLight.groundColor.setHex(0x5c6885);
      this.baseHemiIntensity = 0.88;
      this.sunLight.color.setHex(0xdbeafe);
      this.sunLight.intensity = 1.16;
      this.rimLight.color.setHex(0x9ce8ff);
      this.baseRimIntensity = 1.05;
    } else if (biome === 'park') {
      this.hemiLight.color.setHex(0xd8f3ff);
      this.hemiLight.groundColor.setHex(0x3da35d);
      this.baseHemiIntensity = 0.68;
      this.sunLight.color.setHex(0xfff6dc);
      this.sunLight.intensity = 1.38;
      this.rimLight.color.setHex(0xffe599);
      this.baseRimIntensity = 0.78;
    } else if (biome === 'alps') {
      this.hemiLight.color.setHex(0xe6f6ff);
      this.hemiLight.groundColor.setHex(0x93c5fd);
      this.baseHemiIntensity = 0.78;
      this.sunLight.color.setHex(0xf8fbff);
      this.sunLight.intensity = 1.34;
      this.rimLight.color.setHex(0xd8f6ff);
      this.baseRimIntensity = 0.88;
    } else {
      this.hemiLight.color.setHex(0xffe6cc);
      this.hemiLight.groundColor.setHex(0xc27b38);
      this.baseHemiIntensity = 0.66;
      this.sunLight.color.setHex(0xfff0d4);
      this.sunLight.intensity = 1.40;
      this.rimLight.color.setHex(0xffa54f);
      this.baseRimIntensity = 0.85;
    }
    this.syncShowcasePedestalAndLighting();

    if (this.snowPoints) {
      this.snowPoints.visible = true;
      const pMat = this.snowPoints.material as THREE.PointsMaterial;
      if (biome === 'alps') {
        pMat.color.setHex(0xffffff);
        pMat.size = 0.34;
        pMat.opacity = 0.88;
      } else if (biome === 'alley') {
        pMat.color.setHex(0xffe066);
        pMat.size = 0.34;
        pMat.opacity = 0.78;
      } else if (biome === 'canyon') {
        pMat.color.setHex(0xf6c57a);
        pMat.size = 0.26;
        pMat.opacity = 0.48;
      } else {
        pMat.color.setHex(0xfff2a6);
        pMat.size = 0.24;
        pMat.opacity = 0.62;
      }
      pMat.needsUpdate = true;
    }

    if (!instant) {
      this.zoneBannerTimer = 2.8;
      this.zoneBannerTitle = meta.title;
      this.zoneBannerSubtitle = '+150 MILESTONE BONUS!';
      this.score += 150 * this.getScoreMultiplier();
      this.sound.playCollectSalmon();
    }
  }

  private resetToReady(): void {
    this.state = 'READY';
    this.dogsSelectOpen = false;
    this.previewBreedId = this.dogRoster.equipped;
    this.wardrobeOpen = false;
    this.wardrobeRunPreview = false;
    this.wardrobeCameraView = 'front';
    this.wardrobeSpinAngle = 0;
    this.wardrobeSpinVel = 0;
    this.wardrobeTryOnSpinTimer = 99;
    this.wardrobeFidgetKind = 'none';
    this.wardrobeFidgetTimer = 0;
    this.previewAccessoryId = this.bank.equipped;
    this.previewSkinId = this.dogRoster.equippedSkin;
    this.resetRunState();
    if (replaceCompletedMissions(this.missionState, this.stageProfile.selected)) {
      saveMissionState(this.missionState);
    }
    this.activeSegment = this.trackManager.reset(this.pace, this.stageProfile.selected);
    this.applyBiomeAtmosphere(this.activeSegment.biome, true);
    this.dogcatcher.resetNetMode();

    this.readyBone.group.visible = true;
    this.dogcatcher.root.visible = true;
    this.totoroWorldPos.set(0, 0, 0);
    this.totoro.root.position.set(0, 0, 0);
    this.totoro.root.rotation.set(0, 0, 0);
    this.totoro.root.scale.setScalar(1);
    this.totoro.setBreed(this.dogRoster.equipped);
    this.totoro.setAccessory(this.bank.equipped);
    this.totoro.setSkin(this.dogRoster.equippedSkin);
    this.totoro.setPoseReady(0);
    this.syncShowcasePedestalAndLighting();

    this.dogcatcher.root.position.set(3.55, 0, 2.35);
    this.dogcatcher.root.rotation.set(0, 0.25, 0);
    this.dogcatcher.setPosePeek(0);

    this.updateLightsAround(new THREE.Vector3(0, 0, -2));
    this.applyReadyCamera(0, true);
    this.skyDome.position.copy(this.camera.position);
    this.syncMusic();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private resetRunState(): void {
    const preset = PACE_PRESETS[this.pace];
    this.totoroS = 0;
    this.lateralX = 0;
    this.targetLane = 0;
    this.lastLaneVelocity = 0;
    this.posY = 0;
    this.velY = 0;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.bufferedTurn = 0;
    this.currentYaw = 0;
    this.targetYaw = 0;
    this.camYaw = 0;
    this.totoro.squashPivot.rotation.set(0, 0, 0);
    this.speed = preset.startSpeed;
    this.runTime = 0;
    this.devFreezeMotion = false;

    this.dangerLevel = 0;
    this.dangerTimer = 0;
    this.tripShockTimer = 0;
    this.excitedTimer = 0;
    this.magnetTimer = 0;
    this.superMagnetTimer = 0;
    this.multiplierTimer = 0;
    this.activePowerIndex = 0;
    this.powerCharge = 0;
    this.activePowerChargeGoal = getPowerChargeTargetForDistance(0);
    this.headstartOfferTimer = 0;
    this.headstartRemainingM = 0;
    this.headstartLandingGraceTimer = 0;
    this.headstartTrailAccum = 0;
    this.zoomiesTimer = 0;
    this.zoomiesTrailAccum = 0;
    this.zoomiesTurnGrace = false;
    this.zoomiesAutoBuffered = false;
    this.barkTimer = 0;
    this.barkRingAccum = 0;
    this.barkPoseTimer = 0;
    this.barkBlastComboCount = 0;
    this.barkBlastSfxCooldown = 0;
    this.bubbleTimer = 0;
    this.bubbleHitsLeft = 0;
    this.bubbleIFrames = 0;
    this.totoro.setBubbleShieldVisual(0, 0, 0);
    this.slowmoTimer = 0;
    this.slowmoTrailAccum = 0;
    this.timeScale = 1.0;
    this.worldElapsed = 0;
    this.glideTimer = 0;
    this.glideHovering = false;
    this.glideDiveSlidePending = false;
    this.glideLandingGraceTimer = 0;
    this.glideHoverPhase = 0;
    this.glideFlapVisualTimer = 0;
    this.glideTrailAccum = 0;
    this.skyCamElevation = 0;
    this.currentSupportY = 0;
    this.skyPlatformDropGraceTimer = 0;
    this.layer3Opacity = LAYER3_GHOST_OPACITY;
    this.trampolineLaunchActive = false;
    this.layer3CamBlend = 0;
    this.glideUpdraftWasActive = false;
    setLayer3OverheadOpacity(LAYER3_GHOST_OPACITY);
    this.burrowTimer = 0;
    this.burrowPopupGraceTimer = 0;
    this.burrowTrailAccum = 0;
    this.burrowTreasureAccum = 0;
    this.burrowSalmonFoundThisCast = false;
    this.detourPhase = 'none';
    this.detourPhaseTimer = 0;
    this.activeDetour = null;
    this.detourSwipeDir = 0;
    this.detourSwipeBufferTimer = 0;
    this.detourEntryLocalX = 0;
    this.detourEntryLocalY = 0;
    this.detourEntryLocalS = 0;
    this.detourDustAccum = 0;
    this.detourExitGraceTimer = 0;
    this.detourExitRampTimer = 0;
    this.totoroPitch = 0;
    this.iceDriftTimer = 0;
    this.iceDriftDir = 1;
    this.totoro.root.rotation.order = 'YXZ';
    this.totoro.root.rotation.set(0, 0, 0);
    this.pendingExitPopup = null;
    this.minigamePaused = false;
    this.devPreferredMinigameId = undefined;
    this.devPreferredSkinId = undefined;
    this.minigameHost.abort();
    this.minigameHost.setFadeOpacity(0);
    this.boneStreak = 0;
    this.footstepAccum = 0;
    this.zoneBannerTimer = 0;
    this.milestonesClearedThisRun = 0;
    this.newStampsThisRun = [];
    this.unlockedGrandSweepThisRun = false;
    this.lastMilestoneCount = 0;
    this.distanceMissionAccum = 0;
    this.goldenTrailAccum = 0;
    this.missionToastTimer = 0;
    this.dogLateralX = 0;
    this.dogYaw = 0;
    this.dogGap = this.getChaseDist() + 6.5;

    for (const obj of this.hiddenCaptureObstacles) {
      obj.visible = true;
    }
    this.hiddenCaptureObstacles = [];
    this.totoro.root.scale.setScalar(1);

    this.score = 0;
    this.distance = 0;
    this.bones = 0;
    this.chickens = 0;
    this.salmon = 0;
    this.turns = 0;
    this.isNewBest = false;
    this.captureReason = 'net';

    this.introTimer = 0;
    this.introChomped = false;
    this.introSpotted = false;
    this.capturedTimer = 0;
    this.continueCountdown = 0;
    this.adContinuesUsedThisRun = 0;
    this.boneContinuesUsedThisRun = 0;
    this.adMockTimer = 0;
    this.adMockTagline = ACME_MOCK_AD_TAGLINES[0];
    this.pendingAdRewardCallback = null;
    this.continueGraceTimer = 0;
    this.continueRampTimer = 0;
    this.resumeCountdownMode = null;
    this.resumeCountdownElapsed = 0;
    this.resumeCountdownLastBeat = 0;
    this.resumeCountdownGoFlashTimer = 0;
    this.resumeFadeFromBlackAlpha = 0;
    this.resumeShakeParticleAccum = 0;
    this.resumePendingContinueSource = null;
    this.resumePendingMinigamePopup = null;
    this.runFinalized = false;
    this.clearCameraJuice();
    this.camLateralX = 0;
    this.smoothedAnimDt = 1 / 60;
    this.captureSafeS = 0;
    this.captureAnchorLaneX = 0;
    this.captureSurfacePitch = 0;
    this.pawPrintAccum = 0;
    this.pawPrintSide = -1;
    this.iceSkateSparkleAccum = 0;

    this.particles.clear();
    this.hud.clearPopups();
  }

  private restartRunWithIntro(): void {
    this.resetToReady();
    this.startIntroFromReady();
  }

  private startIntroFromReady(): void {
    if (this.state !== 'READY') return;
    if (this.dogsSelectOpen || this.wardrobeOpen) {
      this.dogsSelectOpen = false;
      this.previewBreedId = this.dogRoster.equipped;
      this.wardrobeOpen = false;
      this.wardrobeRunPreview = false;
      this.wardrobeCameraView = 'front';
      this.wardrobeSpinAngle = 0;
      this.wardrobeSpinVel = 0;
      this.wardrobeTryOnSpinTimer = 99;
      this.wardrobeFidgetKind = 'none';
      this.wardrobeFidgetTimer = 0;
      this.previewAccessoryId = this.bank.equipped;
      this.previewSkinId = this.dogRoster.equippedSkin;
      this.totoro.root.position.set(0, 0, 0);
      this.totoro.setBreed(this.dogRoster.equipped);
      this.totoro.setAccessory(this.bank.equipped);
      this.totoro.setSkin(this.dogRoster.equippedSkin);
      this.readyBone.group.visible = true;
      this.dogcatcher.root.visible = true;
      this.syncShowcasePedestalAndLighting();
    }
    this.unlockAudio();
    this.renderer.domElement.focus({ preventScroll: true });
    this.state = 'INTRO';
    this.introTimer = 0;
    this.introChomped = false;
    this.introSpotted = false;
    this.totoro.triggerSquashImpulse(1.22, 0.72, 1.18);
    this.particles.spawnDustPuff(new THREE.Vector3(0, 0, 0), 8);
    this.syncMusic();
  }

  private pauseIfPlaying = (): void => {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.clearCameraJuice();
      this.syncMusic();
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
    } else if (this.state === 'RESUME_COUNTDOWN' && this.resumeCountdownMode === 'pause') {
      this.cancelPauseCountdownToPaused();
    } else if (this.state === 'MINIGAME') {
      this.minigamePaused = true;
      this.minigameHost.setPaused(true);
      this.syncMusic();
    }
  };

  private togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.clearCameraJuice();
      this.syncMusic();
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
    } else if (this.state === 'RESUME_COUNTDOWN' && this.resumeCountdownMode === 'pause') {
      this.cancelPauseCountdownToPaused();
    } else if (this.state === 'PAUSED') {
      if (this.contextLost) return;
      this.unlockAudio();
      this.smoothedAnimDt = 1 / 60;
      this.renderer.domElement.focus({ preventScroll: true });
      this.startResumeCountdown('pause');
      this.syncMusic();
    }
  }

  private getEffectiveSpeed(): number {
    return computeEffectiveRunSpeed(this.speed, this.zoomiesTimer > 0);
  }

  private getTurnZoneApproach(): number {
    return computeTurnWindows(
      this.pace,
      this.getEffectiveSpeed(),
      this.activeSegment?.length ?? 80,
      Boolean(this.activeSegment?.isQuickTurn)
    ).turnZoneApproach;
  }

  private getEarlyBufferDist(): number {
    return computeTurnWindows(
      this.pace,
      this.getEffectiveSpeed(),
      this.activeSegment?.length ?? 80,
      Boolean(this.activeSegment?.isQuickTurn)
    ).earlyBufferDist;
  }

  private handleHorizontalAction(dir: -1 | 1): void {
    if (this.state !== 'PLAYING') return;
    const distToJunction = this.activeSegment.length - this.totoroS;

    if (distToJunction <= this.getTurnZoneApproach()) {
      if (this.isValidTurnForActive(dir)) {
        this.bufferedTurn = dir;
        this.zoomiesAutoBuffered = false;
        return;
      }
    }

    if (this.targetLane === dir) {
      this.detourSwipeDir = dir;
      this.detourSwipeBufferTimer = DETOUR_EARLY_SWIPE_BUFFER_SEC;
      if (this.tryTriggerBufferedDetour()) return;
      if (distToJunction <= this.getEarlyBufferDist() && this.isValidTurnForActive(dir)) {
        this.detourSwipeDir = 0;
        this.detourSwipeBufferTimer = 0;
        this.bufferedTurn = dir;
        this.zoomiesAutoBuffered = false;
        return;
      }
    } else {
      this.detourSwipeDir = 0;
      this.detourSwipeBufferTimer = 0;
    }

    this.switchLane(dir);
  }

  private requestTurn(dir: -1 | 1): void {
    if (this.state !== 'PLAYING') return;
    const distToJunction = this.activeSegment.length - this.totoroS;

    if (distToJunction <= this.getEarlyBufferDist() && this.isValidTurnForActive(dir)) {
      this.bufferedTurn = dir;
      this.zoomiesAutoBuffered = false;
    }
  }

  private isValidTurnForActive(dir: -1 | 1): boolean {
    const kind = this.activeSegment.junctionKind;
    if (kind === 'straight') return false;
    return dir === -1 ? kind === 'left' || kind === 'tee' : kind === 'right' || kind === 'tee';
  }

  private switchLane(delta: -1 | 1): void {
    const next = clamp(this.targetLane + delta, -1, 1);
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.sound.playLaneSwitch();
      this.totoro.triggerSquash(0.92, 1.06, 1.04);
    }
  }

  private requestJump(): void {
    if (this.state !== 'PLAYING') return;
    if (this.isHeadstartActive()) return;
    if (this.burrowTimer > 0) return;
    if (this.glideTimer > 0) {
      if (!this.glideHovering) {
        this.setGlideHover(true, false);
      } else {
        this.glideFlapVisualTimer = Math.max(this.glideFlapVisualTimer, 0.24);
      }
      return;
    }
    this.jumpBufferTimer = JUMP_BUFFER_WINDOW;
  }

  private requestSlide(): void {
    if (this.state !== 'PLAYING') return;
    if (this.isHeadstartActive()) return;
    if (this.burrowTimer > 0) return;
    if (this.glideTimer > 0 && (this.glideHovering || this.posY > this.currentSupportY + 0.08)) {
      this.setGlideHover(false, true);
      return;
    }
    if (this.posY > this.currentSupportY + 0.08) {
      this.velY = Math.min(this.velY, FAST_DROP_VELOCITY);
      this.slideTimer = SLIDE_DURATION;
    } else {
      this.slideTimer = SLIDE_DURATION;
      this.sound.playSlide();
      this.totoro.triggerSquash(1.24, 0.62, 1.18);
      this.particles.spawnDustPuff(this.totoroWorldPos, 5);
    }
  }

  private handleContextLost = (): void => {
    this.contextLost = true;
    this.music.setContextLost(true);
    this.pauseIfPlaying();
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.music.setContextLost(false);
    this.qualityBudget = this.detectWebGLQualityBudget();
    this.renderer.setPixelRatio(this.qualityBudget.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.needsUpdate = true;

    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this.sunLight.shadow.mapSize.set(
      this.qualityBudget.shadowMapSize,
      this.qualityBudget.shadowMapSize
    );

    setTextureMaxAnisotropy(
      Math.min(this.qualityBudget.maxAnisotropy, this.renderer.capabilities.getMaxAnisotropy())
    );
    refreshManagedTextures();

    this.scene.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Line ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.Points
      ) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat instanceof THREE.Material) {
            mat.needsUpdate = true;
            const texMat = mat as THREE.MeshBasicMaterial | THREE.MeshToonMaterial;
            if (texMat.map) texMat.map.needsUpdate = true;
            if (texMat.alphaMap) texMat.alphaMap.needsUpdate = true;
            if ('emissiveMap' in texMat && texMat.emissiveMap) {
              texMat.emissiveMap.needsUpdate = true;
            }
          }
        }
      }
    });

    this.updateCameraProjection();
    this.skyDome.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    if (this.state === 'MINIGAME' && !document.hidden) {
      this.minigamePaused = false;
      this.minigameHost.setPaused(false);
    }
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  };

  private handleResize = (): void => {
    this.qualityBudget = this.detectWebGLQualityBudget();
    this.updateCameraProjection();
    if (this.contextLost) return;
    this.renderer.setPixelRatio(this.qualityBudget.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private addCameraShake(amount: number): void {
    this.cameraShake = Math.min(CAM_SHAKE_MAX, Math.max(this.cameraShake, amount));
  }

  private clearCameraJuice(): void {
    this.cameraShake = 0;
    this.camTurnRollImpulse = 0;
    this.camRoll = 0;
  }

  private updateDynamicCameraFov(dt: number, snap: boolean): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const preset = PACE_PRESETS[this.pace];
    const targetFov = computeDynamicChaseFov({
      aspect,
      speed: this.speed,
      baseStartSpeed: preset.startSpeed,
      endgameMaxSpeed: preset.endgameMaxSpeed,
      zoomiesActive: this.zoomiesTimer > 0,
      headstartActive: this.isHeadstartActive(),
      slowmoActive: this.slowmoTimer > 0,
      playing: this.state === 'PLAYING',
    });
    this.currentFov = snap ? targetFov : smoothBlend(this.currentFov, targetFov, CAM_FOV_LERP_RATE, dt);
    if (snap || Math.abs(this.currentFov - this.lastAppliedFov) > CAM_FOV_UPDATE_EPS) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
      this.lastAppliedFov = this.currentFov;
    }
  }

  private updateCameraProjection(): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera.aspect = aspect;
    this.updateDynamicCameraFov(0, true);
  }

  private getChaseDist(): number {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const portraitPull = aspect < 1 ? 1 + (1 - aspect) * 0.45 : 1;
    return 7.2 * portraitPull;
  }

  private updateLightsAround(target: THREE.Vector3): void {
    this.sunLight.position.set(target.x + 14, 26, target.z + 11);
    this.sunLight.target.position.copy(target);
    this.rimLight.position.set(target.x - 12, 10, target.z - 14);
    this.rimLight.target.position.copy(target);
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;

    if (this.contextLost) {
      this.syncMusic();
      this.hud.update(this.buildHudSnapshot(), 0, this.camera);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.smoothedAnimDt = clamp(lerp(this.smoothedAnimDt, dt, 0.35), 0.004, 0.034);

    if (this.state !== 'PAUSED') {
      this.elapsed += dt;
      this.updateState(dt);
    }

    this.syncMusic();
    this.skyDome.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.hud.update(this.buildHudSnapshot(), this.state === 'PAUSED' ? 0 : dt, this.camera);
  };

  private updateState(dt: number): void {
    switch (this.state) {
      case 'READY':
        this.updateReady(dt);
        break;
      case 'INTRO':
        this.updateIntro(dt);
        break;
      case 'PLAYING':
        this.updatePlaying(dt);
        break;
      case 'MINIGAME':
        this.updateMinigame(dt);
        break;
      case 'CAPTURED':
        this.updateCaptured(dt);
        break;
      case 'CONTINUE_PROMPT':
        this.updateContinuePrompt(dt);
        break;
      case 'AD_MOCK':
        this.updateAdMock(dt);
        break;
      case 'GAMEOVER':
        this.updateCaptureBackdrop(dt);
        break;
      case 'PAUSED':
        break;
      case 'RESUME_COUNTDOWN':
        this.updateResumeCountdown(dt);
        break;
    }
  }

  private startResumeCountdown(mode: ResumeCountdownMode): void {
    this.state = 'RESUME_COUNTDOWN';
    this.resumeCountdownMode = mode;
    this.resumeCountdownElapsed = 0;
    this.resumeCountdownLastBeat = 3;
    this.resumeCountdownGoFlashTimer = 0;
    this.resumeShakeParticleAccum = 0;
    this.resumeFadeFromBlackAlpha = mode === 'minigame' ? 1 : 0;
    if (mode === 'minigame') {
      this.minigameHost.setFadeOpacity(1);
    } else {
      this.minigameHost.setFadeOpacity(0);
    }
    this.sound.playCountdownTick(3);
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private cancelPauseCountdownToPaused(): void {
    this.resumeCountdownMode = null;
    this.resumeCountdownElapsed = 0;
    this.resumeCountdownLastBeat = 0;
    this.resumeFadeFromBlackAlpha = 0;
    this.state = 'PAUSED';
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private updateResumeCountdown(dt: number): void {
    if (this.contextLost || document.hidden) {
      if (this.resumeCountdownMode === 'pause') {
        this.cancelPauseCountdownToPaused();
      }
      return;
    }

    const mode = this.resumeCountdownMode;
    if (!mode) {
      this.state = 'PLAYING';
      return;
    }

    this.resumeCountdownElapsed += dt;
    const beat = getResumeCountdownBeat(this.resumeCountdownElapsed);

    if (mode === 'minigame') {
      this.resumeFadeFromBlackAlpha = computeMinigameFadeFromBlackAlpha(
        this.resumeCountdownElapsed
      );
      this.minigameHost.setFadeOpacity(this.resumeFadeFromBlackAlpha);
    }

    if (!beat.done && beat.num !== this.resumeCountdownLastBeat) {
      this.resumeCountdownLastBeat = beat.num;
      this.sound.playCountdownTick(beat.num);
    }

    // Keep Totoro strictly grounded on Alpine hills during Pause/Continue/Minigame countdowns
    const surfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS);
    if (this.posY < surfY) {
      this.posY = surfY;
    }
    this.currentSupportY = Math.max(this.currentSupportY, surfY);
    this.totoroWorldPos.y = this.posY;
    this.totoro.root.position.y = this.posY;
    if (this.posY <= surfY + 0.14 && this.burrowTimer <= 0) {
      this.totoroPitch = getSegmentSurfacePitch(this.activeSegment.slopeProfile, this.totoroS);
      this.totoro.root.rotation.order = 'YXZ';
      this.totoro.root.rotation.set(this.totoroPitch, this.currentYaw, 0);
    }

    // Animate expressive Totoro countdown pose while keeping world, timers, physics, and powers frozen
    if (mode === 'continue') {
      this.totoro.setPoseWetDogShake(beat.progress01, dt);
      this.resumeShakeParticleAccum += dt;
      if (this.resumeShakeParticleAccum >= 0.18 && beat.progress01 < 0.88) {
        this.resumeShakeParticleAccum = 0;
        this.particles.spawnDustPuff(
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 0.35, 0)),
          2
        );
      }
    } else if (mode === 'minigame') {
      this.totoro.setPoseEarScratch(beat.progress01, dt);
      if (beat.progress01 >= 0.72) {
        this.resumeShakeParticleAccum += dt;
        if (this.resumeShakeParticleAccum >= 0.20) {
          this.resumeShakeParticleAccum = 0;
          this.particles.spawnDustPuff(this.totoroWorldPos, 2);
        }
      }
    } else if (this.burrowTimer <= 0) {
      const isAirborne = this.posY > this.currentSupportY + 0.05;
      this.totoro.setPoseReadyBounce(beat.progress01, dt, isAirborne);
    }

    this.particles.update(dt);
    this.updateLightsAround(this.totoroWorldPos);

    if (beat.done) {
      this.finishResumeCountdown();
    }
  }

  private finishResumeCountdown(): void {
    const mode = this.resumeCountdownMode;
    this.resumeCountdownMode = null;
    this.resumeCountdownElapsed = 0;
    this.resumeCountdownLastBeat = 0;
    this.resumeFadeFromBlackAlpha = 0;
    this.resumeShakeParticleAccum = 0;
    this.minigameHost.setFadeOpacity(0);
    this.resumeCountdownGoFlashTimer = RESUME_COUNTDOWN_GO_FLASH_SEC;
    this.sound.playCountdownGo();

    if (mode === 'continue') {
      const source = this.resumePendingContinueSource ?? 'ad';
      this.resumePendingContinueSource = null;
      this.continueGraceTimer = CONTINUE_GRACE_SEC;
      this.continueRampTimer = CONTINUE_RAMP_SEC;
      this.excitedTimer = Math.max(this.excitedTimer, 2.2);
      this.totoro.resetPose();
      this.totoro.triggerSquash(0.84, 1.24, 0.94);
      this.particles.spawnTreatBurst(this.totoroWorldPos, source === 'ad' ? 0x70e000 : 0xffd43b);
      this.hud.spawnPopup(
        source === 'biscuit' ? '🍪 BISCUIT REVIVE!' : 'BACK IN ACTION!',
        source === 'ad' ? '#70e000' : '#ffd43b',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.26
      );
    } else if (mode === 'minigame') {
      this.detourPhase = 'none';
      this.activeDetour = null;
      this.detourExitGraceTimer = DETOUR_EXIT_GRACE_SEC;
      this.detourExitRampTimer = DETOUR_EXIT_RAMP_SEC;
      this.excitedTimer = Math.max(this.excitedTimer, 1.4);
      this.totoro.resetPose();
      this.totoro.triggerSquash(0.86, 1.2, 0.95);
      const popup = this.resumePendingMinigamePopup ?? {
        text: 'BACK ON TRACK!',
        color: '#ffd43b',
      };
      this.resumePendingMinigamePopup = null;
      this.hud.spawnPopup(
        popup.text,
        popup.color,
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.0, 0)),
        1.22
      );
    }

    this.state = 'PLAYING';
    this.lastFrameTime = performance.now();
    this.renderer.domElement.focus({ preventScroll: true });
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private updateBiomeAtmosphereParticles(dt: number, cx: number, cy: number, cz: number, clockTime: number): void {
    if (!this.snowPoints || !this.snowPoints.visible || !this.snowPositions) return;
    const pos = this.snowPositions;
    const attr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const biome = this.currentBiome;

    for (let i = 0; i < pos.length; i += 3) {
      if (biome === 'alps') {
        pos[i + 1] -= dt * 4.2;
        pos[i] += Math.sin(clockTime * 1.4 + i) * dt * 0.8;
      } else if (biome === 'alley') {
        pos[i + 1] += Math.sin(clockTime * 1.2 + i * 0.7) * dt * 0.45;
        pos[i] += Math.cos(clockTime * 0.9 + i * 0.5) * dt * 0.35;
        pos[i + 2] += Math.sin(clockTime * 0.8 + i * 0.3) * dt * 0.25;
      } else if (biome === 'canyon') {
        pos[i] += dt * 2.2;
        pos[i + 1] += Math.sin(clockTime * 1.1 + i * 0.4) * dt * 0.28;
      } else {
        // Sunny Park warm floating sunlit pollen
        pos[i + 1] += dt * 0.55;
        pos[i] += Math.sin(clockTime * 0.95 + i * 0.6) * dt * 0.42;
        pos[i + 2] += Math.cos(clockTime * 0.75 + i * 0.4) * dt * 0.22;
      }

      if (pos[i] < cx - 22) pos[i] += 44;
      else if (pos[i] > cx + 22) pos[i] -= 44;
      if (pos[i + 1] < cy - 2) pos[i + 1] += 20;
      else if (pos[i + 1] > cy + 18) pos[i + 1] -= 20;
      if (pos[i + 2] < cz - 28) pos[i + 2] += 56;
      else if (pos[i + 2] > cz + 28) pos[i + 2] -= 56;
    }
    attr.needsUpdate = true;
  }

  private updateReady(dt: number): void {
    if (this.wardrobeOpen) {
      this.wardrobeSpinAngle += this.wardrobeSpinVel * dt;
      this.wardrobeSpinVel *= Math.exp(-5.5 * dt);
      if (Math.abs(this.wardrobeSpinVel) < 0.005) {
        this.wardrobeSpinVel = 0;
      }
      this.wardrobeTryOnSpinTimer = Math.min(
        this.wardrobeTryOnSpinTimer + dt,
        WARDROBE_TRYON_SPIN_DUR + 1
      );

      if (!this.wardrobeRunPreview) {
        if (this.wardrobeFidgetKind !== 'none') {
          this.wardrobeFidgetTimer += dt;
          if (this.wardrobeFidgetTimer >= WARDROBE_FIDGET_DURATIONS[this.wardrobeFidgetKind]) {
            this.wardrobeFidgetKind = 'none';
            this.wardrobeFidgetTimer = 0;
            this.wardrobeFidgetCooldown =
              WARDROBE_FIDGET_INTERVAL_MIN +
              Math.random() * (WARDROBE_FIDGET_INTERVAL_MAX - WARDROBE_FIDGET_INTERVAL_MIN);
          }
        } else {
          this.wardrobeFidgetCooldown -= dt;
          if (
            this.wardrobeFidgetCooldown <= 0 &&
            this.wardrobeTryOnSpinTimer >= WARDROBE_TRYON_SPIN_DUR
          ) {
            const next = pickNextWardrobeFidget(this.wardrobeLastFidget);
            this.wardrobeFidgetKind = next;
            this.wardrobeLastFidget = next;
            this.wardrobeFidgetTimer = 0;
          }
        }
      }

      this.totoro.root.position.set(0, 0.08, 0);
      this.totoro.updateWardrobeShowcase(
        dt,
        this.wardrobeRunPreview,
        this.wardrobeFidgetKind,
        this.wardrobeFidgetTimer,
        this.elapsed,
        this.wardrobeSpinAngle,
        this.wardrobeTryOnSpinTimer
      );

      const haloMat = this.pedestalHalo.material as THREE.MeshBasicMaterial;
      haloMat.opacity = 0.56 + Math.sin(this.elapsed * 2.6) * 0.20;
      const haloScale = 1 + Math.sin(this.elapsed * 2.0) * 0.025;
      this.pedestalHalo.scale.set(haloScale, haloScale, 1);

      this.updateBiomeAtmosphereParticles(dt, 0, 0, 0, this.elapsed);
      this.particles.update(dt);
      this.trackManager.updateReadyScenery(dt, this.elapsed, this.activeSegment);
      this.updateLightsAround(new THREE.Vector3(0, 0, 0));
      this.applyWardrobeCamera(dt);
      return;
    }

    if (this.dogsSelectOpen) {
      this.showcaseEmoteTimer += dt;
      this.totoro.root.position.set(0, 0.08, 0);
      this.totoro.setPoseShowcase(this.previewBreedId, this.showcaseEmoteTimer, this.elapsed);
      const haloMat = this.pedestalHalo.material as THREE.MeshBasicMaterial;
      haloMat.opacity = 0.56 + Math.sin(this.elapsed * 2.6) * 0.20;
      const haloScale = 1 + Math.sin(this.elapsed * 2.0) * 0.025;
      this.pedestalHalo.scale.set(haloScale, haloScale, 1);
      this.updateBiomeAtmosphereParticles(dt, 0, 0, 0, this.elapsed);
      this.particles.update(dt);
      this.trackManager.updateReadyScenery(dt, this.elapsed, this.activeSegment);
      this.updateLightsAround(new THREE.Vector3(0, 0, 0));
      this.applyCharacterSelectCamera(dt);
      return;
    }

    this.totoro.setPoseReady(this.elapsed);
    this.dogcatcher.setPosePeek(this.elapsed);

    const boneChild = this.readyBone.group.children[0];
    if (boneChild) {
      boneChild.position.y = 0.95 + Math.sin(this.elapsed * 3.8) * 0.16;
      boneChild.rotation.y += dt * 1.9;
    }
    const ringPulse = 1 + Math.sin(this.elapsed * 4.5) * 0.14;
    this.readyBone.ring.scale.setScalar(ringPulse);

    this.updateBiomeAtmosphereParticles(dt, 0, 0, 0, this.elapsed);
    this.particles.update(dt);
    this.trackManager.updateReadyScenery(dt, this.elapsed, this.activeSegment);
    this.updateLightsAround(new THREE.Vector3(0, 0, -2));
    this.applyReadyCamera(dt, false);
  }

  private updateIntro(dt: number): void {
    this.introTimer += dt;
    const t = this.introTimer;
    const duration = 2.05;
    const offscreenGap = this.getChaseDist() + 6.5;

    if (t < 0.45) {
      const p = easeInOutCubic(t / 0.45);
      this.totoroS = lerp(0, READY_BONE_S, p);
      this.totoro.setPoseIntroDash(t);
      if (Math.random() < 0.45) {
        this.particles.spawnDustPuff(new THREE.Vector3(0, 0, -this.totoroS), 2);
      }
    } else if (t < 1.10) {
      if (!this.introChomped) {
        this.introChomped = true;
        this.readyBone.group.visible = false;
        this.bones += 1;
        this.bank.bones += this.getTreatBankMultiplier();
        this.saveBank();
        this.score += 10 * this.getScoreMultiplier();
        const boneWorld = new THREE.Vector3(0, 0.9, -READY_BONE_S);
        this.sound.playBoneStart();
        this.particles.spawnTreatBurst(boneWorld, 0xffd43b);
        this.hud.spawnPopup(
          'CRUNCH!',
          '#ffd43b',
          boneWorld.clone().add(new THREE.Vector3(0.45, 0.45, 0))
        );
        this.recordMissionProgress('grab_bones', 1);
        this.chargePower(1);
      }

      if (!this.introSpotted && t >= 0.50) {
        this.introSpotted = true;
        this.sound.playSpotted();
        this.hud.spawnPopup('WHOA!!', '#ff4757', new THREE.Vector3(-0.35, 2.35, -this.totoroS));
      }

      const hopP = clamp((t - 0.45) / 0.35, 0, 1);
      const dogX = lerp(3.55, 0, hopP);
      const dogZ = lerp(2.35, -(READY_BONE_S - 5.1), hopP);
      const dogY = Math.sin(hopP * Math.PI) * 1.1;
      this.dogcatcher.root.position.set(dogX, dogY, dogZ);
      this.dogcatcher.root.rotation.set(0, lerp(0.25, 0, hopP), 0);
      this.dogcatcher.updateChaseAnimation(dt, 14, 0.7);

      this.totoroS = READY_BONE_S + (t - 0.45) * 1.4;
      this.totoro.setPoseDoubleTake(t - 0.45);
    } else {
      const p = clamp((t - 1.10) / (duration - 1.10), 0, 1);
      const runSpeed = lerp(6, PACE_PRESETS[this.pace].startSpeed, easeInOutCubic(p));
      this.totoroS += runSpeed * dt;
      this.totoro.updateRunAnimation(
        dt,
        runSpeed,
        false,
        false,
        0,
        'excited',
        false,
        false,
        this.stampProfile.grandSweepUnlocked
      );
      if (Math.random() < 0.55) {
        this.particles.spawnDustPuff(new THREE.Vector3(0, 0, -this.totoroS), 2);
      }
      this.dogGap = lerp(4.8, offscreenGap, easeInOutCubic(p));
      this.dogcatcher.root.position.set(0, 0, -this.totoroS + this.dogGap);
      this.dogcatcher.updateChaseAnimation(dt, runSpeed, 0.25);
    }

    this.totoroWorldPos.set(0, 0, -this.totoroS);
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.particles.update(dt);
    this.worldElapsed += dt;
    this.trackManager.update(
      dt,
      this.worldElapsed,
      this.activeSegment,
      this.totoroS,
      PACE_PRESETS[this.pace].startSpeed,
      PACE_PRESETS[this.pace].startSpeed,
      false
    );
    this.updateLightsAround(this.totoroWorldPos);

    this.applyIntroOrbitCamera(t / duration);

    if (t >= duration) {
      this.state = 'PLAYING';
      this.speed = PACE_PRESETS[this.pace].startSpeed;
      this.runTime = 0;
      this.dogGap = offscreenGap;
      this.excitedTimer = 1.2;
      this.headstartOfferTimer =
        this.consumables.headstart > 0 ? HEADSTART_OFFER_WINDOW_SEC : 0;
    }
  }

  private updatePlaying(dt: number): void {
    const realDt = dt;
    if (this.devFreezeMotion) {
      this.worldElapsed += realDt;
      this.trackManager.update(
        realDt,
        this.worldElapsed,
        this.activeSegment,
        this.totoroS,
        PACE_PRESETS[this.pace].startSpeed,
        PACE_PRESETS[this.pace].startSpeed,
        false
      );
      this.totoro.setPoseReadyBounce(this.worldElapsed, realDt, false);
      this.applyChaseCamera(realDt, false);
      return;
    }
    const wasSlowmoActive = this.slowmoTimer > 0;
    if (this.slowmoTimer > 0) {
      this.slowmoTimer = Math.max(0, this.slowmoTimer - realDt);
      if (wasSlowmoActive && this.slowmoTimer === 0) {
        this.slowmoTrailAccum = 0;
        this.sound.playSlowmoEnd();
      }
    }
    if (this.glideLandingGraceTimer > 0) {
      this.glideLandingGraceTimer = Math.max(0, this.glideLandingGraceTimer - realDt);
    }
    if (this.skyPlatformDropGraceTimer > 0) {
      this.skyPlatformDropGraceTimer = Math.max(0, this.skyPlatformDropGraceTimer - realDt);
    }
    if (this.detourExitGraceTimer > 0) {
      this.detourExitGraceTimer = Math.max(0, this.detourExitGraceTimer - realDt);
    }
    if (this.detourExitRampTimer > 0) {
      this.detourExitRampTimer = Math.max(0, this.detourExitRampTimer - realDt);
    }
    if (this.continueGraceTimer > 0) {
      this.continueGraceTimer = Math.max(0, this.continueGraceTimer - realDt);
    }
    if (this.continueRampTimer > 0) {
      this.continueRampTimer = Math.max(0, this.continueRampTimer - realDt);
    }
    if (this.resumeCountdownGoFlashTimer > 0) {
      this.resumeCountdownGoFlashTimer = Math.max(0, this.resumeCountdownGoFlashTimer - realDt);
    }
    if (this.detourSwipeBufferTimer > 0) {
      this.detourSwipeBufferTimer = Math.max(0, this.detourSwipeBufferTimer - realDt);
      if (this.detourSwipeBufferTimer === 0) {
        this.detourSwipeDir = 0;
      }
    }
    if (this.glideTimer > 0) {
      this.glideTimer = Math.max(0, this.glideTimer - realDt);
      if (this.glideTimer === 0) {
        const wasAirborne = this.posY > 0.15;
        this.glideHovering = false;
        this.glideDiveSlidePending = false;
        this.glideTrailAccum = 0;
        if (wasAirborne) {
          this.glideLandingGraceTimer = GLIDE_EXPIRY_GRACE_SEC;
          this.velY = Math.max(this.velY, -4.5);
        }
      }
    }
    if (this.glideFlapVisualTimer > 0) {
      this.glideFlapVisualTimer = Math.max(0, this.glideFlapVisualTimer - realDt);
    }
    if (this.burrowPopupGraceTimer > 0) {
      this.burrowPopupGraceTimer = Math.max(0, this.burrowPopupGraceTimer - realDt);
    }
    if (this.burrowTimer > 0) {
      this.burrowTimer = Math.max(0, this.burrowTimer - realDt);
      if (this.burrowTimer > 0) {
        this.dangerLevel = 0;
        this.dangerTimer = 0;
        this.posY = 0;
        this.velY = 0;
        this.slideTimer = 0;
        this.jumpBufferTimer = 0;
        this.burrowTreasureAccum += realDt;
        if (this.burrowTreasureAccum >= BURROW_TREASURE_INTERVAL_SEC) {
          let bankDirty = false;
          while (this.burrowTreasureAccum >= BURROW_TREASURE_INTERVAL_SEC) {
            this.burrowTreasureAccum -= BURROW_TREASURE_INTERVAL_SEC;
            const mult = this.getScoreMultiplier();
            const bankMult = this.getTreatBankMultiplier();
            const dig = rollBurrowTreasureDig({
              salmonAlreadyFoundThisCast: this.burrowSalmonFoundThisCast,
              scoreMultiplier: mult,
              bankMultiplier: bankMult,
              treasureBones: this.getPowerStats('burrow').treasureBones,
            });
            // Keep powerCharge strictly paused while Burrow is active (do NOT call chargePower)
            this.bones += dig.runBoneGain;
            this.bank.bones += dig.bankBoneGain;
            this.recordMissionProgress('grab_bones', dig.runBoneGain);
            bankDirty = true;

            if (dig.salmonFound) {
              this.burrowSalmonFoundThisCast = true;
              this.salmon += 1;
              this.bank.salmon += 1;
              this.score += dig.salmonScoreGain;
              if (this.score > this.bestScore) {
                this.bestScore = Math.floor(this.score);
                this.isNewBest = true;
              }
              this.multiplierTimer = SALMON_MULT_DURATION;
              this.recordMissionProgress('grab_salmon', 1);
              this.sound.playCollectSalmon();
              this.particles.spawnBurrowTreasureBurst(this.totoroWorldPos, false);
              this.particles.spawnTreatBurst(this.totoroWorldPos, 0xff6b5b);
              this.hud.spawnPopup(
                'BURIED SALMON! 🐟',
                '#ff6b5b',
                this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
                1.2
              );
            } else {
              this.sound.playBurrowTreasureDig();
              this.particles.spawnBurrowTreasureBurst(this.totoroWorldPos, false);
              this.hud.spawnPopup(
                `+${dig.runBoneGain} GOLDEN 🦴!`,
                '#ffd43b',
                this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
                1.12
              );
            }
          }
          if (bankDirty) {
            this.saveBank();
          }
        }
      } else {
        this.burrowTrailAccum = 0;
        this.burrowTreasureAccum = 0;
        this.burrowSalmonFoundThisCast = false;
        this.burrowPopupGraceTimer = BURROW_POPUP_GRACE_SEC;
        const overheadPlat = this.activeSegment.lanePlatforms.find(
          (p) =>
            Math.abs(this.lateralX - p.centerX) <= p.halfWidth + 0.35 &&
            this.totoroS >= p.startS - 0.5 &&
            this.totoroS <= p.endS + 0.5
        );
        if (overheadPlat) {
          this.posY = overheadPlat.topY + 0.05;
          this.velY = 10.5;
          this.currentSupportY = overheadPlat.topY;
        } else {
          this.velY = 12.0;
          this.posY = 0.05;
        }
        // Pop-Up Eruption 20u forward blast (ignores perpendicular turns, Layer 2, trampolines, Secret Detours)
        const eruptionTargets = collectForwardBlastTargets(
          this.activeSegment,
          this.totoroS,
          BURROW_POPUP_BLAST_RANGE
        );
        for (const { segment, obstacle } of eruptionTargets) {
          obstacle.hit = true;
          obstacle.cleared = true;
          obstacle.activated = false;
          obstacle.mesh.visible = false;
          if (isSkyDropObstacleKind(obstacle.kind)) {
            obstacle.anvilState = 'landed';
          }
          const obsSurfY = getSegmentSurfaceY(segment.slopeProfile, obstacle.s);
          const obsWorld = this.segmentPointToWorld(
            segment,
            obstacle.s,
            obstacle.centerX,
            obsSurfY + 0.65
          );
          this.particles.spawnBurrowTreasureBurst(obsWorld, false);
        }
        const bankMult = this.getTreatBankMultiplier();
        this.bones += BURROW_POPUP_BONUS_BONES;
        this.bank.bones += BURROW_POPUP_BONUS_BONES * bankMult;
        this.recordMissionProgress('grab_bones', BURROW_POPUP_BONUS_BONES);
        this.saveBank();
        this.totoro.triggerSquashImpulse(0.84, 1.32, 0.9);
        this.addCameraShake(0.2);
        this.sound.playBurrowPopUp();
        this.particles.spawnDirtBurst(this.totoroWorldPos, 12, 1.25);
        this.particles.spawnBurrowTreasureBurst(this.totoroWorldPos, true);
        this.hud.spawnPopup(
          `TREASURE ERUPTION! +${BURROW_POPUP_BONUS_BONES} 🦴`,
          '#ffd43b',
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
          1.24
        );
      }
    }
    this.timeScale = computeSlowmoTimeScale(
      this.slowmoTimer,
      this.getPowerStats('slowmo').duration
    );
    const worldDt = realDt * this.timeScale;
    this.worldElapsed += worldDt;
    this.runTime += worldDt;
    this.speed = computeRunSpeed(this.pace, this.runTime, this.distance);
    const wasZoomiesActive = this.zoomiesTimer > 0;
    if (this.zoomiesTimer > 0) {
      this.zoomiesTimer = Math.max(0, this.zoomiesTimer - realDt);
    }
    const isZoomiesActive = this.zoomiesTimer > 0;

    if (this.barkTimer > 0) {
      this.barkTimer = Math.max(0, this.barkTimer - realDt);
      if (this.barkTimer > 0) {
        this.dangerLevel = 0;
        this.dangerTimer = 0;
      }
    }
    if (this.barkPoseTimer > 0) {
      this.barkPoseTimer = Math.max(0, this.barkPoseTimer - realDt);
    }
    if (this.barkBlastSfxCooldown > 0) {
      this.barkBlastSfxCooldown = Math.max(0, this.barkBlastSfxCooldown - realDt);
    }
    if (this.bubbleIFrames > 0) {
      this.bubbleIFrames = Math.max(0, this.bubbleIFrames - realDt);
    }
    if (this.bubbleTimer > 0) {
      this.bubbleTimer = Math.max(0, this.bubbleTimer - realDt);
      if (this.bubbleTimer === 0 && this.bubbleHitsLeft > 0) {
        this.bubbleHitsLeft = 0;
        this.totoro.setBubbleShieldVisual(0, 0, 0);
        this.particles.spawnBubbleBurst(this.totoroWorldPos, true);
        this.sound.playBubblePop();
      }
    }

    if (this.headstartLandingGraceTimer > 0) {
      this.headstartLandingGraceTimer = Math.max(0, this.headstartLandingGraceTimer - realDt);
    }
    const wasHeadstartActive = this.isHeadstartActive();
    this.headstartOfferTimer = stepHeadstartOffer({
      offerRemainingSec: this.headstartOfferTimer,
      dt: realDt,
      headstartCount: this.consumables.headstart,
      distanceM: this.distance,
      headstartActive: wasHeadstartActive,
    });

    const effectiveSpeed = wasHeadstartActive
      ? HEADSTART_SPEED
      : computeEffectiveRunSpeed(this.speed, isZoomiesActive) *
        Math.min(
          computeDetourExitSpeedScale(this.detourExitRampTimer),
          computeContinueSpeedScale(this.continueRampTimer)
        );
    const ds = effectiveSpeed * worldDt;
    const prevLateralX = this.lateralX;
    const prevPosY = this.posY;
    this.totoroS += ds;
    this.distance += ds;
    const headstartStep = stepHeadstartDash(this.headstartRemainingM, ds);
    this.headstartRemainingM = headstartStep.nextRemainingM;
    const isHeadstartStillActive = this.isHeadstartActive();
    if (isHeadstartStillActive) {
      this.dangerLevel = 0;
      this.dangerTimer = 0;
    }
    this.activePowerChargeGoal = syncPowerChargeGoalForDistance(
      this.powerCharge,
      this.activePowerChargeGoal,
      this.distance
    );

    this.distanceMissionAccum += ds;
    if (this.distanceMissionAccum >= 1) {
      const wholeMeters = Math.floor(this.distanceMissionAccum);
      this.distanceMissionAccum -= wholeMeters;
      this.recordMissionProgress('run_distance', wholeMeters);
      if (this.currentBiome === 'canyon') {
        this.recordMissionProgress('canyon_distance', wholeMeters);
      } else if (this.currentBiome === 'alley') {
        this.recordMissionProgress('alley_distance', wholeMeters);
      } else if (this.currentBiome === 'alps') {
        this.recordMissionProgress('alps_distance', wholeMeters);
      }
    }

    const milestone = Math.floor(this.distance / ZONE_LENGTH);
    if (milestone > this.lastMilestoneCount) {
      this.lastMilestoneCount = milestone;
      this.handleStageMilestone(milestone);
    }

    const mult = this.getScoreMultiplier();
    this.score += ds * 1.8 * mult;
    if (this.score > this.bestScore) {
      this.bestScore = Math.floor(this.score);
      this.isNewBest = true;
    }

    if (this.zoneBannerTimer > 0) {
      this.zoneBannerTimer = Math.max(0, this.zoneBannerTimer - realDt);
    }
    if (this.missionToastTimer > 0) {
      this.missionToastTimer = Math.max(0, this.missionToastTimer - realDt);
    }

    if (this.dangerTimer > 0) {
      this.dangerTimer -= realDt;
      if (this.dangerTimer <= 0) {
        if (this.dangerLevel > 0) {
          this.dangerLevel = (this.dangerLevel - 1) as 0 | 1 | 2;
          this.dangerTimer = this.dangerLevel > 0 ? DANGER_DECAY_DURATION : 0;
        } else {
          this.dangerTimer = 0;
        }
      }
    }

    if (this.tripShockTimer > 0) this.tripShockTimer = Math.max(0, this.tripShockTimer - realDt);
    if (this.excitedTimer > 0) this.excitedTimer = Math.max(0, this.excitedTimer - realDt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - realDt);
    if (this.superMagnetTimer > 0) this.superMagnetTimer = Math.max(0, this.superMagnetTimer - realDt);
    if (this.multiplierTimer > 0) this.multiplierTimer = Math.max(0, this.multiplierTimer - realDt);
    this.cameraShake = stepCameraShake(this.cameraShake, realDt);

    // Silky spring-eased lateral lane switching
    const laneStep = stepLaneSpring(this.lateralX, this.targetLane, realDt);
    this.lateralX = laneStep.lateralX;
    this.lastLaneVelocity = laneStep.laneVelX;

    // Jump & slide physics (three-level floor support: Layer 3 High Skyway, Layer 2 rooftops, legacy Sky Bridges)
    const updraft = computeGlideHoverTargetY(
      this.activeSegment.layer3Skyways,
      this.activeSegment.straightBranch?.layer3Skyways,
      this.totoroS,
      this.activeSegment.length,
      this.glideTimer > 0,
      this.glideHovering
    );
    if (updraft.updraftActive && !this.glideUpdraftWasActive) {
      this.sound.playGlideFlap();
      this.particles.spawnWindPuff(this.totoroWorldPos, 8);
      this.hud.spawnPopup(
        '🌬️ SKY UPDRAFT!',
        '#38bdf8',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
        1.15
      );
    }
    this.glideUpdraftWasActive = updraft.updraftActive;

    const prevSupportY = this.currentSupportY;
    const prevSurfaceY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS - ds);
    const surfaceY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS);
    const layer3Y =
      this.burrowTimer > 0
        ? 0
        : resolveLayer3SupportY(
            this.activeSegment.layer3Skyways,
            this.totoroS,
            this.posY
          );
    const layer2Y =
      this.burrowTimer > 0
        ? 0
        : resolveLayer2SupportY(
            this.activeSegment.lanePlatforms,
            this.totoroS,
            this.lateralX,
            this.posY
          );
    const skyY =
      this.burrowTimer > 0
        ? 0
        : resolveSupportGroundY(this.totoroS, this.posY, this.activeSegment.skyPlatforms);
    const layerSupportY = layer3Y > 0 ? layer3Y : Math.max(layer2Y, skyY);
    const supportY = Math.max(surfaceY, layerSupportY);
    if (
      prevSupportY >= 1.5 &&
      layerSupportY < prevSupportY - 0.5 &&
      this.posY >= prevSupportY - 0.15 &&
      this.burrowTimer <= 0
    ) {
      this.skyPlatformDropGraceTimer = Math.max(
        this.skyPlatformDropGraceTimer,
        prevSupportY >= LAYER3_SKYWAY_Y - 0.2
          ? LAYER3_DROPOFF_GRACE_SEC
          : prevSupportY >= 2.9
            ? SKY_PLATFORM_DROPOFF_GRACE_SEC
            : LAYER2_DROPOFF_GRACE_SEC
      );
    }
    this.currentSupportY = supportY;
    if (isHeadstartStillActive) {
      this.trampolineLaunchActive = false;
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.velY = 0;
      const rocketTargetY =
        surfaceY + HEADSTART_FLY_HEIGHT + Math.sin(this.elapsed * 9.5) * 0.08;
      this.posY = lerp(this.posY, rocketTargetY, 1 - Math.exp(-12 * realDt));
      this.dogGap = Math.max(this.dogGap, this.getChaseDist() + 12.0);
    } else if (this.burrowTimer > 0) {
      this.trampolineLaunchActive = false;
      this.posY = surfaceY;
      this.velY = 0;
    }

    // Smoothly hug downhill alpine slopes when grounded on the ski road so Totoro never micro-bounces off crests
    const wasOnRoad = layerSupportY <= 0 && prevPosY <= prevSurfaceY + 0.08 && this.velY <= 0;
    if (
      wasOnRoad &&
      !isHeadstartStillActive &&
      !(this.glideTimer > 0 && this.glideHovering) &&
      this.burrowTimer <= 0
    ) {
      this.posY = surfaceY;
      this.velY = 0;
    }

    if (!isHeadstartStillActive && supportY > 0 && this.posY < supportY && this.velY <= 0) {
      const wasAirborneDrop = prevPosY > supportY + 0.12;
      this.posY = supportY;
      this.velY = 0;
      this.trampolineLaunchActive = false;
      if (this.glideDiveSlidePending) {
        this.glideDiveSlidePending = false;
        this.slideTimer = SLIDE_DURATION;
        this.sound.playSlide();
        this.totoro.triggerSquashImpulse(1.22, 0.62, 1.18);
        this.particles.spawnDustPuff(this.totoroWorldPos, 5);
      } else if (wasAirborneDrop) {
        this.sound.playLand();
        this.totoro.triggerSquashImpulse(1.18, 0.76, 1.18);
        this.particles.spawnDustPuff(this.totoroWorldPos, 5);
      }
    }

    if (!isHeadstartStillActive && this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - realDt);
      if (this.posY <= supportY + 0.02) {
        this.velY = JUMP_VELOCITY;
        this.posY = supportY + 0.01;
        this.slideTimer = 0;
        this.jumpBufferTimer = 0;
        this.sound.playJump();
        this.totoro.triggerSquashImpulse(0.88, 1.22, 0.88);
        this.particles.spawnDustPuff(this.totoroWorldPos, 5);
      }
    }

    if (
      !isHeadstartStillActive &&
      (this.posY > supportY || this.velY > 0 || (this.glideTimer > 0 && this.glideHovering))
    ) {
      const vert = stepGlideVerticalPhysics({
        posY: this.posY,
        velY: this.velY,
        worldDt,
        glideActive: this.glideTimer > 0,
        glideHovering: this.glideHovering,
        hoverPhase: this.glideHoverPhase,
        groundY: supportY,
        hoverTargetY: updraft.targetY + (layerSupportY > 0 ? 0 : surfaceY),
      });
      this.posY = vert.posY;
      this.velY = vert.velY;
      this.glideHoverPhase = vert.hoverPhase;
      if (vert.landed) {
        this.trampolineLaunchActive = false;
        if (this.glideDiveSlidePending) {
          this.glideDiveSlidePending = false;
          this.slideTimer = SLIDE_DURATION;
          this.sound.playSlide();
          this.totoro.triggerSquashImpulse(1.22, 0.62, 1.18);
          this.particles.spawnDustPuff(this.totoroWorldPos, 5);
        } else {
          this.sound.playLand();
          this.totoro.triggerSquashImpulse(1.18, 0.76, 1.18);
          this.particles.spawnDustPuff(this.totoroWorldPos, 5);
        }
      }
    } else if (!isHeadstartStillActive && this.velY <= 0 && this.posY <= supportY + 0.05) {
      this.trampolineLaunchActive = false;
    }

    const targetLayer3Opacity = computeTargetLayer3Opacity(
      this.posY,
      this.trampolineLaunchActive,
      updraft.updraftActive
    );
    this.layer3Opacity = lerp(
      this.layer3Opacity,
      targetLayer3Opacity,
      1 - Math.exp(-10 * realDt)
    );
    setLayer3OverheadOpacity(this.layer3Opacity);

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - worldDt);
    }

    // Seamless straight-segment advance vs junction turn / Zoomies auto-turn / missed-turn check
    let didTurn = false;
    if (this.activeSegment.junctionKind === 'straight') {
      while (
        this.activeSegment.junctionKind === 'straight' &&
        this.totoroS >= this.activeSegment.length
      ) {
        this.executeStraightAdvance();
      }
    } else {
      const turnDecision = resolveZoomiesJunctionTurn({
        totoroS: this.totoroS,
        segmentLength: this.activeSegment.length,
        junctionKind: this.activeSegment.junctionKind,
        hasLeftBranch: this.activeSegment.leftBranch !== null,
        hasRightBranch: this.activeSegment.rightBranch !== null,
        segmentId: this.activeSegment.id,
        targetLane: this.targetLane,
        bufferedTurn: this.bufferedTurn,
        wasZoomiesActive: wasZoomiesActive || wasHeadstartActive,
        isZoomiesActive: isZoomiesActive || isHeadstartStillActive,
        zoomiesTurnGrace: this.zoomiesTurnGrace,
      });

      this.zoomiesTurnGrace = turnDecision.nextZoomiesTurnGrace;
      if (turnDecision.autoBuffered) {
        this.bufferedTurn = turnDecision.nextBufferedTurn;
        this.zoomiesAutoBuffered = true;
      }

      if (turnDecision.shouldCommit && turnDecision.nextBufferedTurn !== 0) {
        didTurn = true;
        this.executeTurn(turnDecision.nextBufferedTurn);
      } else if (turnDecision.missedTurn) {
        this.captureReason = 'missed-turn';
        this.enterCapturedState();
        return;
      }
    }

    // Update Totoro world transform, shadow & mood
    this.totoroWorldPos.copy(
      this.segmentPointToWorld(this.activeSegment, this.totoroS, this.lateralX, this.posY)
    );

    if (headstartStep.completed) {
      const occupiedByLayer2 = this.activeSegment.lanePlatforms.some((p) => {
        if (p.lane !== this.targetLane) return false;
        const start = p.startS - (p.hasRamp ? p.rampLength : 0);
        return this.totoroS >= start - 2.0 && this.totoroS <= p.endS + 2.0;
      });
      if (occupiedByLayer2) {
        const safeLane = pickSafeReviveLane(this.activeSegment.lanePlatforms, this.totoroS);
        this.targetLane = safeLane;
        this.lateralX = safeLane * LANE_WIDTH;
        this.camLateralX = this.lateralX;
        this.lastLaneVelocity = 0;
        this.totoroWorldPos.copy(
          this.segmentPointToWorld(this.activeSegment, this.totoroS, this.lateralX, this.posY)
        );
      }
      this.trackManager.clearSafeExitRunway(
        this.activeSegment,
        this.totoroS,
        HEADSTART_LANDING_CLEAR_M
      );
      this.headstartLandingGraceTimer = HEADSTART_LANDING_GRACE_SEC;
      this.velY = -4.5;
      this.excitedTimer = Math.max(this.excitedTimer, 1.8);
      this.addCameraShake(0.18);
      this.particles.spawnTreatBurst(this.totoroWorldPos, 0xffd43b);
      this.particles.spawnDustPuff(this.totoroWorldPos, 8);
      this.hud.spawnPopup(
        '🚀 HEADSTART COMPLETE!',
        '#ffd43b',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        1.28
      );
      this.syncMusic();
    }
    if (this.barkTimer > 0) {
      if (didTurn) {
        this.barkRingAccum = 0;
        this.emitSonicStreamRing(false);
      } else {
        this.barkRingAccum += realDt;
        if (this.barkRingAccum >= BARK_VISUAL_RING_INTERVAL) {
          this.barkRingAccum %= BARK_VISUAL_RING_INTERVAL;
          this.emitSonicStreamRing(false);
        }
      }
      this.sweepSonicBarkStream();
    }
    this.currentYaw = lerp(this.currentYaw, this.targetYaw, 1 - Math.exp(-16 * realDt));
    const onSlopeRoad = layerSupportY <= 0 && this.posY <= surfaceY + 0.14 && !(this.glideTimer > 0 && this.glideHovering);
    const targetPitch = onSlopeRoad
      ? getSegmentSurfacePitch(this.activeSegment.slopeProfile, this.totoroS)
      : 0;
    this.totoroPitch = lerp(this.totoroPitch, targetPitch, 1 - Math.exp(-14 * realDt));
    if (this.iceDriftTimer > 0) {
      this.iceDriftTimer = Math.max(0, this.iceDriftTimer - realDt);
    }
    const iceDriftLean =
      this.iceDriftTimer > 0
        ? this.iceDriftDir * Math.sin(this.iceDriftTimer * Math.PI * 3.6) * 0.22
        : 0;

    this.totoro.root.position.copy(this.totoroWorldPos);
    this.totoro.root.rotation.order = 'YXZ';
    this.totoro.root.rotation.set(this.totoroPitch, this.currentYaw, iceDriftLean);
    this.totoro.setJumpHeight(Math.max(0, this.posY - supportY), this.burrowTimer > 0);

    // Unified pooled biome atmosphere motes recycled around Totoro (0 extra draw calls)
    this.updateBiomeAtmosphereParticles(
      worldDt,
      this.totoroWorldPos.x,
      this.totoroWorldPos.y,
      this.totoroWorldPos.z,
      this.worldElapsed
    );

    const isJumping = this.posY > supportY + 0.05;
    const isSliding = this.slideTimer > 0 && !isJumping;

    // Pooled alternating dachshund paw prints in fresh Snowy Alps snow
    if (
      this.currentBiome === 'alps' &&
      this.posY <= surfaceY + 0.18 &&
      this.burrowTimer <= 0 &&
      !isSliding &&
      layerSupportY <= 0
    ) {
      this.pawPrintAccum += ds;
      if (this.pawPrintAccum >= 1.35) {
        this.pawPrintAccum %= 1.35;
        const pawS = Math.max(0, this.totoroS - 0.15);
        const pawSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, pawS);
        const pawPitch = getSegmentSurfacePitch(this.activeSegment.slopeProfile, pawS);
        const pawPos = this.segmentPointToWorld(
          this.activeSegment,
          pawS,
          this.lateralX + this.pawPrintSide * 0.24,
          pawSurfY + 0.035
        );
        this.particles.spawnSnowPawPrint(pawPos, this.targetYaw, pawPitch, this.pawPrintSide);
        this.pawPrintSide = this.pawPrintSide === -1 ? 1 : -1;
      }
    }

    const isAlpsIceSkating =
      this.currentBiome === 'alps' &&
      this.currentSupportY >= LAYER3_SKYWAY_Y - 0.1 &&
      this.posY <= LAYER3_SKYWAY_Y + 0.25 &&
      this.burrowTimer <= 0 &&
      !(this.glideTimer > 0 && this.glideHovering) &&
      !isSliding &&
      !isJumping;

    const mood: TotoroMood =
      this.tripShockTimer > 0 || this.dangerLevel === 2
        ? 'panicked'
        : this.dangerLevel === 1
          ? 'nervous'
          : isHeadstartStillActive ||
              this.excitedTimer > 0 ||
              this.multiplierTimer > 0 ||
              this.magnetTimer > 0 ||
              this.superMagnetTimer > 0 ||
              this.zoomiesTimer > 0 ||
              this.barkTimer > 0 ||
              this.isBubbleActive() ||
              this.slowmoTimer > 0 ||
              this.glideTimer > 0 ||
              this.burrowTimer > 0
            ? 'excited'
            : 'happy';

    this.totoro.updateRunAnimation(
      this.smoothedAnimDt * this.timeScale,
      effectiveSpeed,
      isJumping,
      isSliding,
      this.lastLaneVelocity,
      mood,
      this.magnetTimer > 0 || this.superMagnetTimer > 0,
      this.multiplierTimer > 0,
      this.stampProfile.grandSweepUnlocked,
      this.zoomiesTimer > 0,
      this.barkTimer > 0,
      clamp(this.barkPoseTimer / 0.42, 0, 1),
      this.isBubbleActive() ? this.bubbleHitsLeft : 0,
      this.slowmoTimer > 0,
      (this.glideTimer > 0 && this.glideHovering) ||
        (this.glideLandingGraceTimer > 0 && isJumping),
      clamp(this.glideFlapVisualTimer / 0.36, 0, 1),
      this.burrowTimer > 0,
      isAlpsIceSkating,
      isHeadstartStillActive
    );
    this.totoro.setBubbleShieldVisual(
      this.isBubbleActive() ? this.bubbleHitsLeft : 0,
      this.elapsed,
      this.bubbleIFrames
    );

    if (isHeadstartStillActive) {
      this.headstartTrailAccum += realDt;
      if (this.headstartTrailAccum >= 0.035) {
        this.headstartTrailAccum %= 0.035;
        const backwardDir = dirForward(this.activeSegment.dirIndex).negate();
        const exhaustPos = this.totoroWorldPos
          .clone()
          .addScaledVector(backwardDir, 1.05)
          .add(new THREE.Vector3(0, 0.72, 0));
        this.particles.spawnRocketExhaust(exhaustPos, backwardDir);
      }
    } else {
      this.headstartTrailAccum = 0;
    }

    if (isAlpsIceSkating) {
      this.iceSkateSparkleAccum += realDt;
      if (this.iceSkateSparkleAccum >= 0.11) {
        this.iceSkateSparkleAccum %= 0.11;
        this.particles.spawnIceSparkle(this.totoroWorldPos, 3);
      }
    } else {
      this.iceSkateSparkleAccum = 0;
    }

    if (this.zoomiesTimer > 0) {
      this.zoomiesTrailAccum += realDt;
      if (this.zoomiesTrailAccum >= 0.14) {
        this.zoomiesTrailAccum = 0;
        this.particles.spawnTreatBurst(this.totoroWorldPos, 0x38bdf8);
      }
    }

    if (this.slowmoTimer > 0) {
      this.slowmoTrailAccum += realDt;
      if (this.slowmoTrailAccum >= 0.09) {
        this.slowmoTrailAccum = 0;
        this.particles.spawnGoldenSparkle(
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 0.52, 0))
        );
      }
    }

    if (this.glideTimer > 0 && this.glideHovering) {
      this.glideTrailAccum += realDt;
      if (this.glideTrailAccum >= 0.18) {
        this.glideTrailAccum = 0;
        this.particles.spawnWindPuff(this.totoroWorldPos, 2);
      }
    }

    if (this.burrowTimer > 0) {
      this.burrowTrailAccum += realDt;
      if (this.burrowTrailAccum >= 0.085) {
        this.burrowTrailAccum = 0;
        this.particles.spawnDirtBurst(this.totoroWorldPos, 3, 0.65);
      }
    }

    if (this.stampProfile.grandSweepUnlocked) {
      this.goldenTrailAccum += realDt;
      if (this.goldenTrailAccum >= 0.055) {
        this.goldenTrailAccum = 0;
        this.particles.spawnGoldenSparkle(this.totoroWorldPos);
      }
    }

    if (!isJumping && !isSliding && this.burrowTimer <= 0 && !isHeadstartStillActive) {
      this.footstepAccum += ds;
      if (this.footstepAccum >= 3.2) {
        this.footstepAccum = 0;
        this.sound.playFootstep();
      }
    } else if (isSliding && Math.random() < 0.35) {
      this.particles.spawnDustPuff(this.totoroWorldPos, 1);
    }

    // Escalating Dogcatcher distance
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const chaseDist = this.getChaseDist();
    let targetGap = this.barkTimer > 0 ? chaseDist + 8.5 : chaseDist + 6.5;
    let creepRightOffset = 0;

    if (this.dangerLevel === 1) {
      targetGap = chaseDist + 0.0;
      creepRightOffset = aspect < 1 ? 0.24 : 0.70;
    } else if (this.dangerLevel === 2) {
      targetGap = chaseDist - 1.25;
      creepRightOffset = aspect < 1 ? 0.16 : 0.46;
    }

    this.dogGap = lerp(this.dogGap, targetGap, 1 - Math.exp(-6.5 * worldDt));
    this.dogLateralX = lerp(this.dogLateralX, this.lateralX, 1 - Math.exp(-8 * worldDt));
    this.dogYaw = lerp(this.dogYaw, this.targetYaw, 1 - Math.exp(-10 * worldDt));

    const fwd = new THREE.Vector3(-Math.sin(this.dogYaw), 0, -Math.cos(this.dogYaw));
    const right = new THREE.Vector3(Math.cos(this.dogYaw), 0, -Math.sin(this.dogYaw));
    const dogS = Math.max(0, this.totoroS - this.dogGap);
    const dogSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, dogS);
    const dogPos = this.totoroWorldPos
      .clone()
      .setY(dogSurfY)
      .addScaledVector(fwd, -this.dogGap)
      .addScaledVector(right, (this.dogLateralX - this.lateralX) * 0.65 + creepRightOffset);

    this.dogcatcher.root.position.copy(dogPos);
    this.dogcatcher.root.rotation.set(0, this.dogYaw, 0);
    if (this.dangerLevel === 1 || this.dangerLevel === 2) {
      this.dogcatcher.setPoseCreep(worldDt, this.speed, this.dangerLevel);
    } else {
      this.dogcatcher.updateChaseAnimation(worldDt, this.speed, 0.2);
    }

    const hazardEvents = this.trackManager.update(
      worldDt,
      this.worldElapsed,
      this.activeSegment,
      this.totoroS,
      effectiveSpeed,
      this.speed,
      true
    );
    for (const ev of hazardEvents) {
      if (ev.type === 'anvil_warn') {
        if (ev.playAudio) this.sound.playAnvilWhistle();
      } else if (ev.type === 'anvil_slam') {
        if (ev.playAudio) this.sound.playAnvilSlam();
        this.particles.spawnAnvilImpact(ev.worldPos);
        const dist = ev.worldPos.distanceTo(this.totoroWorldPos);
        if (dist < 38) this.addCameraShake(0.18 * (1 - dist / 38));
        this.hud.spawnPopup(
          'CLANG!',
          '#ffd43b',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
          1.05
        );
      } else if (ev.type === 'piano_warn') {
        if (ev.playAudio) this.sound.playAnvilWhistle();
      } else if (ev.type === 'piano_slam') {
        if (ev.playAudio) this.sound.playPianoCrash();
        this.particles.spawnPianoImpact(ev.worldPos);
        const dist = ev.worldPos.distanceTo(this.totoroWorldPos);
        if (dist < 38) this.addCameraShake(0.22 * (1 - dist / 38));
        this.hud.spawnPopup(
          'CRASH! 🎹',
          '#ffd43b',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.65, 0)),
          1.08
        );
      } else if (ev.type === 'icicle_warn') {
        if (ev.playAudio) this.sound.playAnvilWhistle();
      } else if (ev.type === 'icicle_slam') {
        if (ev.playAudio) this.sound.playIcicleShatter();
        this.particles.spawnIceShatter(ev.worldPos);
        const dist = ev.worldPos.distanceTo(this.totoroWorldPos);
        if (dist < 38) this.addCameraShake(0.2 * (1 - dist / 38));
        this.hud.spawnPopup(
          'SHATTER! 🧊',
          '#7dd3fc',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.55, 0)),
          1.06
        );
      } else if (ev.type === 'rc_warn') {
        if (ev.playAudio) this.sound.playRcCarIncoming();
        this.hud.spawnPopup(
          'RC CAR!',
          '#ffd43b',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.4, 0)),
          1.02
        );
      } else if (ev.type === 'rc_dust') {
        this.particles.spawnDustPuff(ev.worldPos, 2);
      } else if (ev.type === 'trashcan_warn') {
        if (ev.playAudio) this.sound.playTrashcanRattle();
        this.hud.spawnPopup(
          'TRASH CAN!',
          '#fde68a',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.45, 0)),
          1.02
        );
      } else if (ev.type === 'trashcan_dust') {
        this.particles.spawnDustPuff(ev.worldPos, 2);
      } else if (ev.type === 'penguin_warn') {
        if (ev.playAudio) this.sound.playPenguinSlide();
        this.hud.spawnPopup(
          'PENGUIN!',
          '#7dd3fc',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.35, 0)),
          1.04
        );
      } else if (ev.type === 'penguin_dust') {
        this.particles.spawnIceSparkle(ev.worldPos, 4);
      } else if (ev.type === 'snowball_warn') {
        if (ev.playAudio) this.sound.playSnowballRumble();
        this.hud.spawnPopup(
          'SNOWBALL!',
          '#e0f2fe',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.7, 0)),
          1.08
        );
      } else if (ev.type === 'snowball_dust') {
        this.particles.spawnIceSparkle(ev.worldPos, 5);
      } else if (ev.type === 'sprinkler_warn') {
        if (ev.playAudio) this.sound.playSprinklerWarn();
        this.hud.spawnPopup(
          'SPRINKLER!',
          '#38bdf8',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.1, 0)),
          1.0
        );
      } else if (ev.type === 'sprinkler_spray') {
        if (ev.playAudio) this.sound.playSprinklerSpray();
        this.particles.spawnWaterSpray(ev.worldPos);
      } else if (ev.type === 'icecream_warn') {
        if (ev.playAudio) this.sound.playIceCreamJingle();
        this.hud.spawnPopup(
          'ICE CREAM RUSH!',
          '#ff85a1',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
          1.12
        );
      } else if (ev.type === 'icecream_dust') {
        this.particles.spawnDustPuff(ev.worldPos, 2);
      } else if (ev.type === 'rollingboulder_warn') {
        if (ev.playAudio) this.sound.playBoulderRumble();
        this.hud.spawnPopup(
          'BOULDER!',
          '#ff922b',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.7, 0)),
          1.08
        );
      } else if (ev.type === 'rollingboulder_dust') {
        this.particles.spawnDustPuff(ev.worldPos, 2);
      } else if (ev.type === 'minecart_warn') {
        if (ev.playAudio) this.sound.playMineCartRattle();
        this.hud.spawnPopup(
          'RUNAWAY CART!',
          '#ffd43b',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
          1.12
        );
      } else if (ev.type === 'minecart_dust') {
        this.particles.spawnDustPuff(ev.worldPos, 2);
      } else if (ev.type === 'steamvent_warn') {
        if (ev.playAudio) this.sound.playSteamHiss();
        this.hud.spawnPopup(
          'STEAM!',
          '#f8fafc',
          ev.worldPos.clone().add(new THREE.Vector3(0, 1.25, 0)),
          1.05
        );
      } else if (ev.type === 'steamvent_spray') {
        if (ev.playAudio) this.sound.playSteamHiss();
        this.particles.spawnWindPuff(ev.worldPos, 6);
      }
    }

    if (this.barkTimer > 0) {
      this.sweepSonicBarkStream();
    }

    this.particles.update(worldDt);

    const prevTotoroSInSeg = didTurn ? Math.max(0, this.totoroS - ds) : this.totoroS - ds;
    if (this.tryTriggerBufferedDetour()) return;
    this.checkTrampolines(prevTotoroSInSeg, prevLateralX, prevPosY);
    this.checkLayer3FinishArch(prevTotoroSInSeg);
    if (this.checkLayer2Collisions(prevTotoroSInSeg, prevLateralX)) return;
    if (this.checkObstacleCollisions(prevTotoroSInSeg, prevLateralX, prevPosY)) return;
    this.checkCollectibles(realDt);
    this.checkIceDriftStrips(surfaceY);

    this.updateLightsAround(this.totoroWorldPos);
    this.applyChaseCamera(this.smoothedAnimDt, false);
  }

  private tryTriggerBufferedDetour(): boolean {
    if (this.isHeadstartActive()) return false;
    if (this.detourPhase !== 'none') return false;
    if (this.detourSwipeDir === 0) return false;
    const detours = this.activeSegment.secretDetours;
    if (!detours || detours.length === 0) return false;

    for (const detour of detours) {
      if (
        !shouldTriggerDetourOutwardSwipe({
          totoroS: this.totoroS,
          targetLane: this.targetLane,
          posY: this.posY,
          outwardSwipeDir: this.detourSwipeDir,
          detour,
        })
      ) {
        continue;
      }

      detour.entered = true;
      const currentTrackDist = Math.max(
        this.distance,
        this.trackManager.getSegmentPathDist(this.activeSegment) + detour.forkS
      );
      this.trackManager.notifyDetourEntered(currentTrackDist);
      this.activeDetour = detour;
      this.state = 'MINIGAME';
      this.detourPhase = 'entering';
      this.detourPhaseTimer = 0;
      this.detourDustAccum = 0;
      this.minigamePaused = false;
      this.detourSwipeDir = 0;
      this.detourSwipeBufferTimer = 0;
      this.bufferedTurn = 0;
      this.zoomiesAutoBuffered = false;
      this.jumpBufferTimer = 0;
      this.slideTimer = 0;
      this.detourEntryLocalX = this.lateralX;
      this.detourEntryLocalY = this.posY;
      this.detourEntryLocalS = this.totoroS;
      this.totoro.root.rotation.order = 'YXZ';
      this.sound.playDetourEnter();
      this.totoro.triggerSquash(0.88, 1.18, 1.12);
      this.particles.spawnDustPuff(this.totoroWorldPos, 8);
      this.minigameHost.setFadeOpacity(0);
      return true;
    }
    return false;
  }

  private updateMinigame(dt: number): void {
    if (this.detourPhase === 'entering') {
      const detour = this.activeDetour;
      if (!detour) {
        this.detourPhase = 'fading_in';
        this.detourPhaseTimer = 0;
        return;
      }

      this.detourPhaseTimer += dt;
      const u = clamp(this.detourPhaseTimer / DETOUR_VEER_DURATION_SEC, 0, 1);
      const sample = evaluateDetourSpline(detour.side, detour.forkS, u, detour.trailLength);
      const blendRaw = clamp(u / 0.12, 0, 1);
      const smoothBlend = blendRaw * blendRaw * (3 - 2 * blendRaw);

      const curX = lerp(this.detourEntryLocalX, sample.x, smoothBlend);
      const curY = lerp(this.detourEntryLocalY, sample.y, smoothBlend);
      const curS = lerp(this.detourEntryLocalS, sample.s, smoothBlend);

      this.totoroWorldPos.copy(this.segmentPointToWorld(this.activeSegment, curS, curX, curY));
      this.totoro.root.position.copy(this.totoroWorldPos);
      this.totoro.root.rotation.order = 'YXZ';
      this.totoro.root.rotation.set(
        sample.pitch * 0.75 * smoothBlend,
        this.targetYaw + sample.yaw * smoothBlend,
        0
      );

      this.totoro.updateRunAnimation(
        dt,
        clamp(Math.max(16.5, this.speed * 1.05), 16.5, 24),
        false,
        false,
        0,
        'excited',
        false,
        false,
        this.stampProfile.grandSweepUnlocked
      );

      // Scoop trail bones sequentially along the S-curving dip
      let bankDirty = false;
      const mult = this.getScoreMultiplier();
      const bankMult = this.getTreatBankMultiplier();
      for (const tb of detour.trailBones) {
        if (!tb.collected && u >= tb.t - 0.025) {
          tb.collected = true;
          tb.mesh.visible = false;
          const rewards = computeTreatRewards('bone', mult, bankMult);
          this.bones += 1;
          this.bank.bones += rewards.bankBoneGain;
          bankDirty = true;
          this.boneStreak += 1;
          this.score += rewards.scoreGain;
          if (this.score > this.bestScore) {
            this.bestScore = Math.floor(this.score);
            this.isNewBest = true;
            try {
              localStorage.setItem(STORAGE_KEYS.bestScore, String(this.bestScore));
            } catch {
              // Ignore storage errors
            }
          }
          this.excitedTimer = Math.max(this.excitedTimer, 1.1);
          this.sound.playCollectBone(this.boneStreak);
          const boneSample = evaluateDetourSpline(
            detour.side,
            detour.forkS,
            tb.t,
            detour.trailLength
          );
          const boneWorld = this.segmentPointToWorld(
            this.activeSegment,
            boneSample.s,
            boneSample.x,
            boneSample.y + 0.55
          );
          this.particles.spawnTreatBurst(boneWorld, 0xffd43b);
          this.recordMissionProgress('grab_bones', 1);
          this.chargePower(1);
        }
      }
      if (bankDirty) {
        this.saveBank();
      }

      this.detourDustAccum += dt;
      if (this.detourDustAccum >= 0.14) {
        this.detourDustAccum = 0;
        this.particles.spawnDustPuff(this.totoroWorldPos, 3);
      }
      this.particles.update(dt);
      this.updateLightsAround(this.totoroWorldPos);

      // Smoothly pan, lower, and orbit the chase camera down into the hollow/ravine
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const chaseDist = this.getChaseDist() * 0.92;
      const desiredCamYaw = this.targetYaw + sample.yaw * 0.88 * smoothBlend;
      const camFollowRate = 1 - Math.exp(-8.5 * dt);
      this.camYaw = lerp(this.camYaw, desiredCamYaw, camFollowRate);

      const curveFwd = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const camHeight = (aspect < 1 ? 3.5 : 3.1) + curY * 0.9;
      const desiredCamPos = this.totoroWorldPos
        .clone()
        .setY(camHeight)
        .addScaledVector(curveFwd, -chaseDist);

      const lookSample = evaluateDetourSpline(
        detour.side,
        detour.forkS,
        Math.min(1, u + 0.14),
        detour.trailLength
      );
      const desiredLook = this.segmentPointToWorld(
        this.activeSegment,
        lookSample.s,
        lookSample.x,
        lookSample.y + 0.85
      );

      const camLerp = 1 - Math.exp(-9.5 * dt);
      this.camPos.lerp(desiredCamPos, camLerp);
      this.camLook.lerp(desiredLook, camLerp);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      if (u >= 1) {
        this.totoro.root.rotation.order = 'XYZ';
        this.totoro.root.rotation.set(0, this.targetYaw, 0);
        this.detourPhase = 'fading_in';
        this.detourPhaseTimer = 0;
      }
      return;
    }

    if (this.detourPhase === 'fading_in') {
      this.detourPhaseTimer += dt;
      const alpha = clamp(this.detourPhaseTimer / DETOUR_FADE_SEC, 0, 1);
      this.minigameHost.setFadeOpacity(alpha);
      this.particles.update(dt);
      if (alpha >= 1) {
        this.detourPhase = 'active';
        this.detourPhaseTimer = 0;
        this.clearCameraJuice();
        const mult = this.getScoreMultiplier();
        const bankMult = this.getTreatBankMultiplier();
        const preferredId = this.devPreferredMinigameId;
        const preferredSkin = this.devPreferredSkinId;
        this.devPreferredMinigameId = undefined;
        this.devPreferredSkinId = undefined;
        this.minigameHost.launch(
          this.currentBiome,
          mult,
          bankMult,
          this.sound,
          (result) => this.handleMinigameComplete(result),
          preferredId,
          this.dogRoster.equipped,
          preferredSkin ?? this.dogRoster.equippedSkin
        );
      }
      return;
    }

    if (this.detourPhase === 'active') {
      if (this.minigamePaused && !this.contextLost && !document.hidden) {
        this.minigamePaused = false;
        this.minigameHost.setPaused(false);
      }
      return;
    }

    if (this.detourPhase === 'fading_out') {
      this.detourPhaseTimer += dt;
      const t = clamp(this.detourPhaseTimer / DETOUR_FADE_SEC, 0, 1);
      this.minigameHost.setFadeOpacity(1 - t);
      this.totoro.updateRunAnimation(
        dt,
        this.speed * 0.72,
        false,
        false,
        0,
        'excited',
        false,
        false,
        this.stampProfile.grandSweepUnlocked
      );
      this.particles.update(dt);
      this.updateLightsAround(this.totoroWorldPos);
      this.applyChaseCamera(dt, false);

      if (t >= 1) {
        this.minigameHost.setFadeOpacity(0);
        this.detourPhase = 'none';
        this.activeDetour = null;
        this.detourExitGraceTimer = DETOUR_EXIT_GRACE_SEC;
        this.detourExitRampTimer = DETOUR_EXIT_RAMP_SEC;
        this.state = 'PLAYING';
        const popup = this.pendingExitPopup ?? { text: 'BACK ON TRACK!', color: '#ffd43b' };
        this.pendingExitPopup = null;
        this.hud.spawnPopup(
          popup.text,
          popup.color,
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 2.0, 0)),
          1.22
        );
      }
    }
  }

  private handleMinigameComplete(result: MinigameResult): void {
    if (this.state !== 'MINIGAME') return;

    const rewarded = applyMinigameRewards({
      score: this.score,
      bestScore: this.bestScore,
      bones: this.bones,
      bankBones: this.bank.bones,
      bankMult: this.getTreatBankMultiplier(),
      powerCharge: this.powerCharge,
      selectedPowerChargeMax: this.activePowerChargeGoal,
      result,
    });

    this.score = rewarded.score;
    if (rewarded.isNewBest) {
      this.bestScore = rewarded.bestScore;
      this.isNewBest = true;
      try {
        localStorage.setItem(STORAGE_KEYS.bestScore, String(this.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
    this.bones = rewarded.bones;
    this.bank.bones = rewarded.bankBones;
    this.powerCharge = rewarded.powerCharge;
    if (rewarded.addedRunBones > 0) {
      this.saveBank();
      this.recordMissionProgress('grab_bones', rewarded.addedRunBones);
    }

    // Never end the run on minigame completion/loss; always exit safely with danger cleared
    this.dangerLevel = 0;
    this.dangerTimer = 0;
    this.tripShockTimer = 0;
    this.dogGap = this.getChaseDist() + 7.5;
    this.excitedTimer = Math.max(this.excitedTimer, 1.4);

    // Position Totoro cleanly on center lane past the fork and clear a 48m safe runway
    const exitBaseS = this.activeDetour
      ? Math.max(this.totoroS + 2, this.activeDetour.forkS + 8)
      : this.totoroS + 2;
    const maxSafeSegS = Math.max(6, this.activeSegment.length - 8);
    const exitS = Math.min(exitBaseS, maxSafeSegS);

    this.trackManager.clearSafeExitRunway(this.activeSegment, exitS, DETOUR_EXIT_SAFE_RUNWAY_M);

    const exitArch = createSecretDetourExitArch(this.currentBiome);
    exitArch.position.set(0, 0, -Math.max(1, exitS - 0.8));
    this.activeSegment.group.add(exitArch);

    this.totoroS = exitS;
    this.lateralX = 0;
    this.targetLane = 0;
    this.lastLaneVelocity = 0;
    this.posY = 0;
    this.velY = 0;
    this.currentSupportY = 0;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.bufferedTurn = 0;
    this.currentYaw = this.targetYaw;
    this.totoroWorldPos.copy(this.segmentPointToWorld(this.activeSegment, exitS, 0, 0));
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.totoro.root.rotation.set(0, this.targetYaw, 0);
    this.totoro.setPoseEarScratch(0, 0.016);
    this.dogLateralX = 0;
    this.dogYaw = this.targetYaw;
    this.applyChaseCamera(0, true);
    this.updateLightsAround(this.totoroWorldPos);
    this.particles.spawnDustPuff(this.totoroWorldPos, 8);
    this.sound.playDetourExit();

    const parts: string[] = ['BACK ON TRACK!'];
    if (rewarded.addedRunBones > 0) parts.push(`+${rewarded.addedRunBones} 🦴`);
    if (result.refillPower) parts.push('POWER FULL!');
    this.resumePendingMinigamePopup = {
      text: parts.join(' '),
      color: result.refillPower ? '#ffd43b' : '#70e000',
    };
    this.pendingExitPopup = null;

    this.detourPhase = 'none';
    this.detourPhaseTimer = 0;
    this.detourExitGraceTimer = 0;
    this.detourExitRampTimer = 0;
    this.minigameHost.setFadeOpacity(1);
    this.startResumeCountdown('minigame');
  }

  private executeStraightAdvance(): void {
    const overshootS = this.totoroS - this.activeSegment.length;
    const prevParkZone = this.activeSegment.parkZone;
    const nextSeg = this.trackManager.commitStraight(this.activeSegment, this.speed);
    this.activeSegment = nextSeg;
    this.totoroS = overshootS;
    this.bufferedTurn = 0;
    this.zoomiesAutoBuffered = false;
    this.zoomiesTurnGrace = false;

    if (this.currentBiome === 'park' && nextSeg.parkZone && nextSeg.parkZone !== prevParkZone) {
      const zoneLabel =
        nextSeg.parkZone === 'meadow'
          ? '🌿 GRASS LAWN!'
          : nextSeg.parkZone === 'fitness'
            ? '🏋️ FITNESS PARK!'
            : '🚶 PARK SIDEWALK!';
      const worldPoint = this.segmentPointToWorld(nextSeg, this.totoroS, this.lateralX, 0);
      this.hud.spawnPopup(
        zoneLabel,
        '#70e000',
        worldPoint.add(new THREE.Vector3(0, 1.5, 0))
      );
    }
  }

  private executeTurn(turnDir: -1 | 1): void {
    const wasAutoTurn = this.zoomiesAutoBuffered;
    const worldPoint = this.segmentPointToWorld(
      this.activeSegment,
      this.totoroS,
      this.lateralX,
      0
    );

    const nextSeg = this.trackManager.commitTurn(this.activeSegment, turnDir, this.speed);
    this.activeSegment = nextSeg;

    const newFwd = dirForward(nextSeg.dirIndex);
    const newRight = dirRight(nextSeg.dirIndex);
    const delta = worldPoint.clone().sub(nextSeg.origin);

    this.totoroS = delta.dot(newFwd);
    this.lateralX = delta.dot(newRight);
    this.camLateralX = this.lateralX;
    this.lastLaneVelocity = 0;
    this.targetLane = clamp(Math.round(this.lateralX / LANE_WIDTH), -1, 1);

    this.targetYaw += turnDir === -1 ? Math.PI / 2 : -Math.PI / 2;
    this.totoro.triggerTurnDrift(turnDir);
    this.totoro.triggerSquashImpulse(0.92, 1.06, 1.06);
    this.camTurnRollImpulse = clamp(
      -turnDir * 0.022,
      -CAM_SWIPE_ROLL_MAX,
      CAM_SWIPE_ROLL_MAX
    );
    this.bufferedTurn = 0;
    this.zoomiesAutoBuffered = false;
    this.zoomiesTurnGrace = false;

    this.turns += 1;
    this.recordMissionProgress('make_turns', 1);
    const mult = this.getScoreMultiplier();
    this.score += 25 * mult;

    this.sound.playTurn();
    if (this.posY > 0.15) {
      this.particles.spawnWindPuff(this.totoroWorldPos, 6);
    } else {
      this.particles.spawnDustPuff(worldPoint, 8);
    }
    if (wasAutoTurn) {
      this.particles.spawnTreatBurst(
        worldPoint,
        this.isHeadstartActive() ? 0xff6b00 : 0x38bdf8
      );
    }
    const turnLabel = wasAutoTurn
      ? this.isHeadstartActive()
        ? '🚀 AUTO-TURN!'
        : '⚡ AUTO-TURN!'
      : this.currentBiome === 'park' && nextSeg.parkZone
        ? nextSeg.parkZone === 'meadow'
          ? '🌿 GRASS LAWN!'
          : nextSeg.parkZone === 'fitness'
            ? '🏋️ FITNESS PARK!'
            : '🚶 PARK SIDEWALK!'
        : 'NICE TURN!';
    this.hud.spawnPopup(
      turnLabel,
      wasAutoTurn ? (this.isHeadstartActive() ? '#ff6b00' : '#38bdf8') : '#70e000',
      worldPoint.clone().add(new THREE.Vector3(0, 1.5, 0))
    );
  }

  private checkTrampolines(
    prevTotoroS: number,
    prevLateralX: number,
    prevPosY: number
  ): void {
    if (this.isHeadstartActive()) return;
    if (this.burrowTimer > 0) return;
    if (this.glideTimer > 0 && this.glideHovering) return;

    const trampolines = this.activeSegment.trampolines;
    if (!trampolines || trampolines.length === 0) return;

    for (const tramp of trampolines) {
      if (tramp.triggered) continue;

      const swept = testSweptRelativeS(
        prevTotoroS,
        this.totoroS,
        tramp.s,
        tramp.s,
        tramp.halfDepth + 0.55
      );
      if (!swept.overlapsS) continue;

      const latAtHit = lerp(prevLateralX, this.lateralX, swept.tClosest);
      const yAtHit = lerp(prevPosY, this.posY, swept.tClosest);
      if (Math.abs(latAtHit - tramp.centerX) > tramp.halfWidth + 0.45) continue;
      if (yAtHit > 1.25) continue;

      tramp.triggered = true;
      tramp.bounceAnim = 1.0;

      this.velY = LAYER3_TRAMPOLINE_LAUNCH_VEL;
      this.trampolineLaunchActive = true;
      this.posY = Math.max(this.posY, 0.15);
      this.slideTimer = 0;
      this.jumpBufferTimer = 0;
      this.glideDiveSlidePending = false;
      this.excitedTimer = Math.max(this.excitedTimer, 1.4);

      this.score += LAYER3_TRAMPOLINE_BONUS * this.getScoreMultiplier();
      if (this.score > this.bestScore) {
        this.bestScore = Math.floor(this.score);
        this.isNewBest = true;
      }

      this.sound.playTrampolineBoing();
      this.totoro.triggerSquashImpulse(0.82, 1.28, 0.86);
      this.addCameraShake(0.18);
      const trampWorld = this.segmentPointToWorld(
        this.activeSegment,
        tramp.s,
        tramp.centerX,
        0.35
      );
      this.particles.spawnTreatBurst(trampWorld, 0xffd43b);
      this.particles.spawnDustPuff(trampWorld, 8);
      this.hud.spawnPopup(
        'SUPER BOING! SKYWAY!',
        '#ffd43b',
        trampWorld.clone().add(new THREE.Vector3(0, 1.9, 0)),
        1.25
      );
      break;
    }
  }

  private checkLayer3FinishArch(prevTotoroS: number): void {
    const skyways = this.activeSegment.layer3Skyways;
    if (!skyways || skyways.length === 0) return;

    for (const p of skyways) {
      if (!p.hasFinishArch || p.finishArchClaimed) continue;
      if (this.posY < p.topY - 0.6) continue;
      if (prevTotoroS <= p.finishArchS + 0.5 && this.totoroS >= p.finishArchS - 0.5) {
        p.finishArchClaimed = true;
        const mult = this.getScoreMultiplier();
        const bankMult = this.getTreatBankMultiplier();
        const reward = computeLayer3FinishJackpot(mult, bankMult);
        this.score += reward.scoreGain;
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
        this.bones += reward.runBones;
        this.bank.bones += reward.bankBones;
        this.saveBank();
        this.recordMissionProgress('grab_bones', reward.runBones);
        this.chargePower(reward.runBones);
        this.excitedTimer = Math.max(this.excitedTimer, 1.6);
        this.sound.playStampEarned();
        const archWorld = this.segmentPointToWorld(
          this.activeSegment,
          p.finishArchS,
          this.lateralX,
          p.topY + 1.2
        );
        this.particles.spawnTreatBurst(archWorld, 0xffd43b);
        for (let i = 0; i < 6; i++) {
          this.particles.spawnGoldenSparkle(
            archWorld.clone().add(
              new THREE.Vector3(
                (Math.random() - 0.5) * 2.4,
                Math.random() * 1.2,
                (Math.random() - 0.5) * 1.0
              )
            )
          );
        }
        this.hud.spawnPopup(
          `🏆 SKYWAY JACKPOT! +${reward.runBones} 🦴`,
          '#ffd43b',
          archWorld.clone().add(new THREE.Vector3(0, 1.6, 0)),
          1.3
        );
      }
    }
  }

  private pickSafeOpenLaneAroundPlatform(
    excludeLane: number,
    pushDir: -1 | 1,
    s: number
  ): -1 | 0 | 1 {
    const isOccupied = (lane: number): boolean =>
      this.activeSegment.lanePlatforms.some(
        (p) => p.lane === lane && s >= p.startS - 0.35 && s <= p.endS + 0.35
      );
    const preferred = clamp(excludeLane + pushDir, -1, 1) as -1 | 0 | 1;
    if (preferred !== excludeLane && !isOccupied(preferred)) {
      return preferred;
    }
    const opposite = clamp(excludeLane - pushDir, -1, 1) as -1 | 0 | 1;
    if (opposite !== excludeLane && !isOccupied(opposite)) {
      return opposite;
    }
    for (const lane of [-1, 0, 1] as const) {
      if (lane !== excludeLane && !isOccupied(lane)) {
        return lane;
      }
    }
    return preferred;
  }

  private checkLayer2Collisions(prevTotoroS: number, prevLateralX: number): boolean {
    if (this.isHeadstartActive() || this.burrowTimer > 0) return false;
    const platforms = this.activeSegment.lanePlatforms;
    if (!platforms || platforms.length === 0) return false;

    const hit = resolveLayer2SideOrFrontHit(
      platforms,
      prevTotoroS,
      this.totoroS,
      this.lateralX,
      this.targetLane * LANE_WIDTH,
      this.posY,
      prevLateralX
    );
    if (hit.kind === 'none') return false;

    const plat = hit.platform;

    if (hit.kind === 'side_graze') {
      const safeLane = this.pickSafeOpenLaneAroundPlatform(plat.lane, hit.pushDir, this.totoroS);
      const bounceSign: -1 | 1 = safeLane >= plat.lane ? 1 : -1;
      const bounceX =
        Math.abs(safeLane - plat.lane) === 1
          ? plat.centerX + bounceSign * (plat.halfWidth + 0.36)
          : safeLane * LANE_WIDTH;

      if (this.zoomiesTimer > 0) {
        this.targetLane = safeLane;
        this.lateralX = bounceX;
        this.particles.spawnCrashStars(this.totoroWorldPos);
        return false;
      }

      if (
        this.detourExitGraceTimer > 0 ||
        this.continueGraceTimer > 0 ||
        this.headstartLandingGraceTimer > 0
      ) {
        this.targetLane = safeLane;
        this.lateralX = bounceX;
        return false;
      }

      if (this.bubbleIFrames > 0 || this.isBubbleActive()) {
        const bubbleHit = resolveBubbleGuardHit(
          this.bubbleHitsLeft,
          this.bubbleTimer,
          this.bubbleIFrames,
          this.getScoreMultiplier()
        );
        this.targetLane = safeLane;
        this.lateralX = bounceX;
        if (bubbleHit.absorbed && !bubbleHit.ignoredByIFrames) {
          this.bubbleHitsLeft = bubbleHit.nextHitsLeft;
          this.bubbleTimer = bubbleHit.nextTimer;
          this.bubbleIFrames = bubbleHit.nextIFrames;
          this.dangerLevel = 0;
          this.dangerTimer = 0;
          this.tripShockTimer = 0;
          this.score += bubbleHit.scoreGain;
          if (this.score > this.bestScore) {
            this.bestScore = Math.floor(this.score);
            this.isNewBest = true;
          }
          this.totoro.setBubbleShieldVisual(
            this.isBubbleActive() ? this.bubbleHitsLeft : 0,
            this.elapsed,
            this.bubbleIFrames
          );
          this.addCameraShake(bubbleHit.popped ? 0.24 : 0.18);
          this.totoro.triggerSquash(1.22, 0.78, 1.18);
          this.particles.spawnBubbleBurst(this.totoroWorldPos, bubbleHit.popped);
          if (bubbleHit.popped) {
            this.sound.playBubblePop();
            this.hud.spawnPopup(
              '🫧 BUBBLE POP!',
              '#fbbf24',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.95, 0)),
              1.18
            );
          } else {
            this.sound.playBubbleBounce();
            this.hud.spawnPopup(
              '🫧 BOING SAVE!',
              '#22d3ee',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
              1.15
            );
          }
        }
        return false;
      }

      if (this.burrowPopupGraceTimer > 0 || this.glideLandingGraceTimer > 0) {
        this.posY = plat.topY;
        this.velY = 0;
        this.currentSupportY = plat.topY;
        return false;
      }

      this.targetLane = safeLane;
      this.lateralX = bounceX;
      this.triggerStumble(this.totoroS, plat.centerX, 'other');
      return this.state === 'CAPTURED';
    }

    // hit.kind === 'front_slam'
    if (this.zoomiesTimer > 0) {
      this.posY = plat.topY;
      this.velY = 0;
      this.currentSupportY = plat.topY;
      this.slideTimer = 0;
      this.totoro.triggerSquash(0.84, 1.28, 0.94);
      this.particles.spawnTreatBurst(this.totoroWorldPos, 0x38bdf8);
      this.hud.spawnPopup(
        '⚡ VAULT!',
        '#38bdf8',
        this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.95, 0)),
        1.14
      );
      return false;
    }

    if (this.bubbleIFrames > 0 || this.isBubbleActive()) {
      const bubbleHit = resolveBubbleGuardHit(
        this.bubbleHitsLeft,
        this.bubbleTimer,
        this.bubbleIFrames,
        this.getScoreMultiplier()
      );
      this.posY = plat.topY;
      this.velY = 0;
      this.currentSupportY = plat.topY;
      this.slideTimer = 0;
      if (bubbleHit.absorbed && !bubbleHit.ignoredByIFrames) {
        this.bubbleHitsLeft = bubbleHit.nextHitsLeft;
        this.bubbleTimer = bubbleHit.nextTimer;
        this.bubbleIFrames = bubbleHit.nextIFrames;
        this.dangerLevel = 0;
        this.dangerTimer = 0;
        this.tripShockTimer = 0;
        this.score += bubbleHit.scoreGain;
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
        this.totoro.setBubbleShieldVisual(
          this.isBubbleActive() ? this.bubbleHitsLeft : 0,
          this.elapsed,
          this.bubbleIFrames
        );
        this.addCameraShake(bubbleHit.popped ? 0.24 : 0.18);
        this.totoro.triggerSquash(1.22, 0.78, 1.18);
        this.particles.spawnBubbleBurst(this.totoroWorldPos, bubbleHit.popped);
        if (bubbleHit.popped) {
          this.sound.playBubblePop();
          this.hud.spawnPopup(
            '🫧 BUBBLE POP!',
            '#fbbf24',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.95, 0)),
            1.18
          );
        } else {
          this.sound.playBubbleBounce();
          this.hud.spawnPopup(
            '🫧 BOING SAVE!',
            '#22d3ee',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
            1.15
          );
        }
      }
      return false;
    }

    if (
      this.burrowPopupGraceTimer > 0 ||
      this.glideLandingGraceTimer > 0 ||
      this.detourExitGraceTimer > 0 ||
      this.continueGraceTimer > 0 ||
      this.headstartLandingGraceTimer > 0
    ) {
      this.posY = plat.topY;
      this.velY = 0;
      this.currentSupportY = plat.topY;
      return false;
    }

    this.captureReason = 'crash';
    this.enterCapturedState();
    return true;
  }

  private checkObstacleCollisions(
    prevTotoroS: number,
    prevLateralX: number,
    prevPosY: number
  ): boolean {
    const mult = this.getScoreMultiplier();
    const bankMult = this.getTreatBankMultiplier();
    let burrowBankDirty = false;

    for (const obs of this.activeSegment.obstacles) {
      if (obs.hit) continue;

      const prevObsS = obs.prevS ?? obs.s;
      const swept = testSweptRelativeS(
        prevTotoroS,
        this.totoroS,
        prevObsS,
        obs.s,
        obs.halfDepth + 0.48
      );
      const latAtHit = lerp(prevLateralX, this.lateralX, swept.tClosest);
      const yAtHit = lerp(prevPosY, this.posY, swept.tClosest);
      const obsSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, obs.s);
      const localYAtHit = yAtHit - obsSurfY;
      const localPosY = this.posY - obsSurfY;
      const localSupportY = Math.max(0, this.currentSupportY - obsSurfY);
      const tMinYAtHit = localYAtHit;
      const tMaxYAtHit =
        localYAtHit + (this.slideTimer > 0 && localYAtHit <= localSupportY + 0.05 ? 0.48 : 1.0);

      if (this.burrowTimer > 0) {
        if (
          shouldAwardBurrowTunnelBonus({
            burrowActive: true,
            obsCleared: Boolean(obs.cleared),
            obsHit: Boolean(obs.hit),
            overlapsS: swept.overlapsS,
            latAtHit,
            obsCenterX: obs.centerX,
            obsHalfWidth: obs.halfWidth,
          })
        ) {
          obs.cleared = true;
          if (obs.kind === 'anvil' && obs.activated) {
            this.recordMissionProgress('dodge_anvils', 1);
          } else if (obs.kind === 'piano' && obs.activated) {
            this.recordMissionProgress('dodge_pianos', 1);
          } else if (obs.kind === 'icicle' && obs.activated) {
            this.recordMissionProgress('dodge_icicles', 1);
          }
          const runBones = BURROW_TUNNEL_BONUS_BONES;
          const bankBones = runBones * bankMult;
          this.bones += runBones;
          this.bank.bones += bankBones;
          burrowBankDirty = true;
          this.recordMissionProgress('grab_bones', runBones);
          this.score += BURROW_TUNNEL_SCORE_BONUS * mult;
          if (this.score > this.bestScore) {
            this.bestScore = Math.floor(this.score);
            this.isNewBest = true;
          }
          const obsWorld = this.segmentPointToWorld(
            this.activeSegment,
            obs.s,
            obs.centerX,
            obsSurfY + 0.25
          );
          this.particles.spawnDirtBurst(obsWorld, 7, 0.85);
          this.hud.spawnPopup(
            `DUG IT! +${runBones} 🦴`,
            '#f59e0b',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
            1.1
          );
        }
        continue;
      }

      if (!obs.cleared) {
        if (
          obs.kind === 'hydrant' &&
          this.totoroS >= obs.s - 0.3 &&
          prevTotoroS <= obs.s + 1.5 &&
          Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.75 &&
          Math.max(localYAtHit, localPosY) > 0.35
        ) {
          obs.cleared = true;
          this.recordMissionProgress('jump_hydrants', 1);
          if (this.glideTimer > 0 && Math.max(localYAtHit, localPosY) >= obs.maxY) {
            this.score += GLIDE_SKY_HOP_SCORE_BONUS * this.getScoreMultiplier();
            if (this.score > this.bestScore) {
              this.bestScore = Math.floor(this.score);
              this.isNewBest = true;
            }
            this.hud.spawnPopup(
              '🪽 SKY HOP!',
              '#38bdf8',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
              1.08
            );
          }
        } else if (obs.kind === 'rccar') {
          const d0 = prevTotoroS - prevObsS;
          const d1 = this.totoroS - obs.s;
          if (
            d1 >= -0.5 &&
            d0 <= 1.8 &&
            Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.85 &&
            Math.max(localYAtHit, localPosY) >= obs.maxY
          ) {
            obs.cleared = true;
            this.recordMissionProgress('jump_rccars', 1);
            this.score += 25 * this.getScoreMultiplier();
            this.hud.spawnPopup(
              'NICE HOP!',
              '#70e000',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
              1.05
            );
          }
        } else if (obs.kind === 'trashcan') {
          const d0 = prevTotoroS - prevObsS;
          const d1 = this.totoroS - obs.s;
          if (
            d1 >= -0.5 &&
            d0 <= 1.8 &&
            Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.85 &&
            Math.max(localYAtHit, localPosY) >= obs.maxY
          ) {
            obs.cleared = true;
            this.recordMissionProgress('jump_trashcans', 1);
            this.score += 25 * this.getScoreMultiplier();
            this.hud.spawnPopup(
              'CAN HOP!',
              '#fde68a',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
              1.05
            );
          }
        } else if (obs.kind === 'penguin') {
          const d0 = prevTotoroS - prevObsS;
          const d1 = this.totoroS - obs.s;
          if (
            d1 >= -0.5 &&
            d0 <= 1.8 &&
            Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.85 &&
            Math.max(localYAtHit, localPosY) >= obs.maxY
          ) {
            obs.cleared = true;
            this.recordMissionProgress('jump_penguins', 1);
            this.score += 25 * this.getScoreMultiplier();
            this.hud.spawnPopup(
              '🐧 PENGUIN HOP!',
              '#7dd3fc',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
              1.05
            );
          }
        } else if (
          obs.kind === 'sprinkler' &&
          obs.sprinklerState === 'spraying' &&
          this.totoroS >= obs.s - 0.5 &&
          prevTotoroS <= obs.s + 1.6 &&
          Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.65 &&
          Math.max(localYAtHit, localPosY) >= obs.maxY
        ) {
          obs.cleared = true;
          this.score += 30 * this.getScoreMultiplier();
          this.hud.spawnPopup(
            'DRY HOP!',
            '#38bdf8',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
            1.08
          );
        } else if (
          obs.kind === 'steamvent' &&
          obs.sprinklerState === 'spraying' &&
          this.totoroS >= obs.s - 0.5 &&
          prevTotoroS <= obs.s + 1.6 &&
          Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.65 &&
          Math.max(localYAtHit, localPosY) >= obs.maxY
        ) {
          obs.cleared = true;
          this.score += 30 * this.getScoreMultiplier();
          this.hud.spawnPopup(
            'STEAM HOP!',
            '#fef08a',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
            1.08
          );
        } else if (
          (obs.kind === 'clothesline' ||
            obs.kind === 'gate' ||
            obs.kind === 'branch' ||
            obs.kind === 'minebeam' ||
            obs.kind === 'ranchbar' ||
            obs.kind === 'alley_pipe' ||
            obs.kind === 'skilift_arch' ||
            obs.kind === 'slalom_banner') &&
          this.totoroS >= obs.s - 0.3 &&
          prevTotoroS <= obs.s + 1.5 &&
          Math.abs(latAtHit - obs.centerX) <= obs.halfWidth + 0.65 &&
          this.slideTimer > 0 &&
          Math.min(localYAtHit, localPosY) <= 0.12
        ) {
          obs.cleared = true;
          this.recordMissionProgress('slide_obstacles', 1);
        } else if (
          shouldAwardGlideSkyHop({
            glideActive: this.glideTimer > 0,
            obsKind: obs.kind,
            obsCleared: Boolean(obs.cleared),
            obsHit: Boolean(obs.hit),
            prevTotoroS,
            currTotoroS: this.totoroS,
            prevObsS,
            currObsS: obs.s,
            latAtHit,
            obsCenterX: obs.centerX,
            obsHalfWidth: obs.halfWidth,
            yAtHit: localYAtHit,
            currPosY: localPosY,
            obsMaxY: obs.maxY,
            obsSprinklerState: obs.sprinklerState,
            obsActivated: obs.activated,
          })
        ) {
          obs.cleared = true;
          if (obs.kind === 'anvil') {
            this.recordMissionProgress('dodge_anvils', 1);
          } else if (obs.kind === 'piano') {
            this.recordMissionProgress('dodge_pianos', 1);
          } else if (obs.kind === 'icicle') {
            this.recordMissionProgress('dodge_icicles', 1);
          }
          this.score += GLIDE_SKY_HOP_SCORE_BONUS * this.getScoreMultiplier();
          if (this.score > this.bestScore) {
            this.bestScore = Math.floor(this.score);
            this.isNewBest = true;
          }
          this.hud.spawnPopup(
            '🪽 SKY HOP!',
            '#38bdf8',
            this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
            1.08
          );
        } else if (
          isSkyDropObstacleKind(obs.kind) &&
          obs.activated &&
          this.totoroS > obs.s + obs.halfDepth + 0.45
        ) {
          obs.cleared = true;
          this.recordMissionProgress(
            obs.kind === 'piano'
              ? 'dodge_pianos'
              : obs.kind === 'icicle'
                ? 'dodge_icicles'
                : 'dodge_anvils',
            1
          );
        }
      }

      if (!swept.overlapsS) continue;
      if (Math.abs(latAtHit - obs.centerX) > obs.halfWidth + 0.36) continue;
      if (tMaxYAtHit <= obs.minY || tMinYAtHit >= obs.maxY) continue;
      if (this.burrowPopupGraceTimer > 0) continue;
      if (this.detourExitGraceTimer > 0) continue;
      if (this.continueGraceTimer > 0) continue;
      if (this.headstartLandingGraceTimer > 0) continue;
      if (
        this.glideLandingGraceTimer > 0 &&
        (!isSkyDropObstacleKind(obs.kind) || obs.minY <= 0.05)
      ) {
        continue;
      }
      if (
        this.skyPlatformDropGraceTimer > 0 &&
        (!isSkyDropObstacleKind(obs.kind) || obs.minY <= 0.05)
      ) {
        continue;
      }

      if (this.isHeadstartActive()) {
        obs.hit = true;
        obs.cleared = true;
        obs.activated = false;
        obs.mesh.visible = false;
        if (isSkyDropObstacleKind(obs.kind)) {
          obs.anvilState = 'landed';
        }
        this.sound.playSmashObstacle();
        this.addCameraShake(0.2);
        this.score += ZOOMIES_SMASH_SCORE_BONUS * this.getScoreMultiplier();
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
        this.particles.spawnCrashStars(
          this.segmentPointToWorld(this.activeSegment, obs.s, obs.centerX, obsSurfY + 0.8)
        );
        this.hud.spawnPopup(
          '🚀 SMASH!',
          '#ff6b00',
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.95, 0)),
          1.16
        );
        continue;
      }

      if (this.zoomiesTimer > 0) {
        obs.hit = true;
        obs.mesh.visible = false;
        this.sound.playSmashObstacle();
        this.addCameraShake(0.2);
        this.score += ZOOMIES_SMASH_SCORE_BONUS * this.getScoreMultiplier();
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
        this.particles.spawnCrashStars(
          this.segmentPointToWorld(this.activeSegment, obs.s, obs.centerX, obsSurfY + 0.8)
        );
        this.hud.spawnPopup(
          'SMASH!',
          '#38bdf8',
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
          1.12
        );
        continue;
      }

      if (this.bubbleIFrames > 0 || this.isBubbleActive()) {
        const bubbleHit = resolveBubbleGuardHit(
          this.bubbleHitsLeft,
          this.bubbleTimer,
          this.bubbleIFrames,
          this.getScoreMultiplier()
        );
        if (bubbleHit.absorbed) {
          if (bubbleHit.ignoredByIFrames) {
            continue;
          }

          obs.hit = true;
          obs.cleared = true;
          obs.activated = false;
          obs.mesh.visible = false;
          if (isSkyDropObstacleKind(obs.kind)) {
            obs.anvilState = 'landed';
          }

          this.bubbleHitsLeft = bubbleHit.nextHitsLeft;
          this.bubbleTimer = bubbleHit.nextTimer;
          this.bubbleIFrames = bubbleHit.nextIFrames;
          this.dangerLevel = 0;
          this.dangerTimer = 0;
          this.tripShockTimer = 0;

          this.score += bubbleHit.scoreGain;
          if (this.score > this.bestScore) {
            this.bestScore = Math.floor(this.score);
            this.isNewBest = true;
          }

          this.totoro.setBubbleShieldVisual(
            this.isBubbleActive() ? this.bubbleHitsLeft : 0,
            this.elapsed,
            this.bubbleIFrames
          );
          this.addCameraShake(bubbleHit.popped ? 0.24 : 0.18);
          this.totoro.triggerSquash(1.22, 0.78, 1.18);
          const hitWorld = this.segmentPointToWorld(
            this.activeSegment,
            obs.s,
            obs.centerX,
            obsSurfY + 0.9
          );
          this.particles.spawnBubbleBurst(hitWorld, bubbleHit.popped);

          if (bubbleHit.popped) {
            this.sound.playBubblePop();
            this.hud.spawnPopup(
              '🫧 BUBBLE POP!',
              '#fbbf24',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.95, 0)),
              1.18
            );
          } else {
            this.sound.playBubbleBounce();
            this.hud.spawnPopup(
              '🫧 BOING SAVE!',
              '#22d3ee',
              this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
              1.15
            );
          }
          continue;
        }
      }

      if (obs.severity === 'hard') {
        const isSwitchingLanes = Math.abs(latAtHit - this.targetLane * LANE_WIDTH) > 0.25;
        const isEdgeGraze = Math.abs(latAtHit - obs.centerX) > obs.halfWidth - 0.14;

        if (
          obs.kind !== 'tennisball' &&
          obs.kind !== 'rollingboulder' &&
          obs.kind !== 'snowball' &&
          !isSkyDropObstacleKind(obs.kind) &&
          (isSwitchingLanes || isEdgeGraze)
        ) {
          obs.hit = true;
          const pushDir = latAtHit >= obs.centerX ? 1 : -1;
          this.targetLane = clamp(
            Math.round((obs.centerX + pushDir * LANE_WIDTH) / LANE_WIDTH),
            -1,
            1
          );
          this.triggerStumble(obs.s, obs.centerX, 'other');
          if (this.state === 'CAPTURED') return true;
        } else {
          this.captureReason =
            obs.kind === 'anvil'
              ? 'anvil'
              : obs.kind === 'piano'
                ? 'piano'
                : obs.kind === 'icicle'
                  ? 'icicle'
                  : 'crash';
          this.enterCapturedState();
          return true;
        }
      } else {
        obs.hit = true;
        const stumbleType =
          obs.kind === 'hydrant' || obs.kind === 'sprinkler'
            ? 'hydrant'
            : obs.kind === 'steamvent'
              ? 'steam'
              : obs.kind === 'rccar'
                ? 'rccar'
                : obs.kind === 'trashcan'
                  ? 'trashcan'
                  : obs.kind === 'penguin'
                    ? 'penguin'
                    : 'other';
        this.triggerStumble(obs.s, obs.centerX, stumbleType);
        if (this.state === 'CAPTURED') return true;
      }
    }
    if (burrowBankDirty) {
      this.saveBank();
    }
    return false;
  }

  private triggerStumble(
    obsS: number,
    obsX: number,
    stumbleType: 'hydrant' | 'steam' | 'rccar' | 'trashcan' | 'penguin' | 'other'
  ): void {
    const obsSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, obsS);
    const obsWorld = this.segmentPointToWorld(this.activeSegment, obsS, obsX, obsSurfY + 0.5);
    const isHydrant = stumbleType === 'hydrant';
    const isSteam = stumbleType === 'steam';
    const isRcCar = stumbleType === 'rccar';
    const isTrashcan = stumbleType === 'trashcan';
    const isPenguin = stumbleType === 'penguin';
    if (isHydrant) {
      this.particles.spawnWaterSpray(obsWorld);
      this.sound.playHydrantSplash();
    } else if (isSteam) {
      this.particles.spawnWindPuff(obsWorld, 10);
      this.sound.playSteamHiss();
    } else if (isRcCar) {
      this.sound.playRcBump();
    } else if (isTrashcan) {
      this.sound.playTrashcanRattle();
    } else if (isPenguin) {
      this.particles.spawnIceSparkle(obsWorld, 10);
      this.sound.playPenguinSlide();
    } else {
      this.sound.playStumble();
    }

    if (this.dangerLevel >= 2) {
      this.captureReason = 'net';
      this.enterCapturedState();
      return;
    }

    this.dangerLevel = (this.dangerLevel + 1) as 1 | 2;
    this.dangerTimer = DANGER_DECAY_DURATION;
    this.tripShockTimer = 1.45;
    this.addCameraShake(0.24);
    this.totoro.triggerSquashImpulse(1.25, 0.72, 1.25);
    this.particles.spawnCrashStars(this.totoroWorldPos);
    this.hud.spawnPopup(
      isHydrant
        ? 'SPLASH!'
        : isRcCar
          ? 'BEEP!'
          : isTrashcan
            ? 'CLANK!'
            : isPenguin
              ? '🐧 NOOT!'
              : 'WHOOPS!',
      isHydrant
        ? '#38bdf8'
        : isRcCar
          ? '#ffd43b'
          : isTrashcan
            ? '#fde68a'
            : isPenguin
              ? '#7dd3fc'
              : '#ff4757',
      this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.65, 0))
    );
  }

  private checkIceDriftStrips(surfaceY: number): void {
    if (this.burrowTimer > 0) return;
    if (this.glideTimer > 0 && this.glideHovering) return;
    if (this.posY > surfaceY + 0.35) return;

    for (const strip of this.activeSegment.iceDriftStrips) {
      if (strip.triggered) continue;
      if (
        Math.abs(this.totoroS - strip.s) <= strip.halfDepth &&
        Math.abs(this.lateralX - strip.centerX) <= strip.halfWidth + 0.25
      ) {
        strip.triggered = true;
        this.iceDriftTimer = 0.55;
        this.iceDriftDir =
          this.lastLaneVelocity < 0
            ? -1
            : this.lastLaneVelocity > 0
              ? 1
              : strip.lane <= 0
                ? 1
                : -1;
        this.score += 25 * this.getScoreMultiplier();
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
        this.sound.playIceDrift();
        this.particles.spawnIceSparkle(
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 0.25, 0)),
          8
        );
        this.hud.spawnPopup(
          '❄️ ICE DRIFT!',
          '#7dd3fc',
          this.totoroWorldPos.clone().add(new THREE.Vector3(0, 1.85, 0)),
          1.08
        );
      }
    }
  }

  private checkCollectibles(dt: number): void {
    const mult = this.getScoreMultiplier();
    const bankMult = this.getTreatBankMultiplier();
    const superMagnetActive = this.superMagnetTimer > 0;
    const pullDistSq = superMagnetActive
      ? this.getPowerStats('magnet').pullDistSq
      : this.magnetTimer > 0
        ? CHICKEN_MAGNET_PULL_DIST_SQ
        : 0;
    let bankDirty = false;
    const surfaceY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS);

    for (const col of this.activeSegment.collectibles) {
      if (col.collected) continue;

      if (
        pullDistSq > 0 &&
        isCollectibleVerticallyReachable(this.posY, col.y, col.baseY, true, surfaceY)
      ) {
        const ds = col.s - this.totoroS;
        const dx = col.x - this.lateralX;
        const distSq = ds * ds + dx * dx;
        if (distSq < pullDistSq) {
          col.magnetized = true;
          if (col.shadowMesh) col.shadowMesh.visible = false;
          const pullRate = Math.min(1, dt * (superMagnetActive ? 16 : 14));
          col.s = lerp(col.s, this.totoroS, pullRate);
          col.x = lerp(col.x, this.lateralX, pullRate);
          col.y = lerp(col.y, this.posY + 0.55, pullRate);
          col.mesh.position.set(col.x, col.y, -col.s);
        }
      }

      if (
        Math.abs(this.totoroS - col.s) < 1.15 &&
        Math.abs(this.lateralX - col.x) < 1.15 &&
        isCollectibleVerticallyReachable(this.posY, col.y, col.baseY, false, surfaceY)
      ) {
        col.collected = true;
        col.mesh.visible = false;
        if (col.shadowMesh) col.shadowMesh.visible = false;
        const worldPos = this.segmentPointToWorld(this.activeSegment, col.s, col.x, col.y);
        const rewards = computeTreatRewards(col.kind, mult, bankMult);

        if (col.kind === 'bone') {
          this.bones += 1;
          this.bank.bones += rewards.bankBoneGain;
          bankDirty = true;
          this.boneStreak += 1;
          this.score += rewards.scoreGain;
          this.excitedTimer = Math.max(this.excitedTimer, 1.1);
          this.sound.playCollectBone(this.boneStreak);
          this.particles.spawnTreatBurst(worldPos, 0xffd43b);
          this.recordMissionProgress('grab_bones', 1);
          this.chargePower(1);
        } else if (col.kind === 'chicken') {
          this.chickens += 1;
          this.bank.chickens += 1;
          bankDirty = true;
          this.score += rewards.scoreGain;
          this.magnetTimer = CHICKEN_MAGNET_DURATION;
          this.excitedTimer = Math.max(this.excitedTimer, 2.5);
          this.sound.playCollectChicken();
          this.particles.spawnTreatBurst(worldPos, 0xff8a3d);
          this.hud.spawnPopup('MINI-MAG!', '#ff8a3d', worldPos, 1.1);
          this.recordMissionProgress('grab_chickens', 1);
        } else {
          this.salmon += 1;
          this.bank.salmon += 1;
          bankDirty = true;
          this.score += rewards.scoreGain;
          this.multiplierTimer = SALMON_MULT_DURATION;
          this.excitedTimer = Math.max(this.excitedTimer, 2.8);
          this.dangerLevel = 0;
          this.dangerTimer = 0;
          this.tripShockTimer = 0;
          this.sound.playCollectSalmon();
          this.particles.spawnTreatBurst(worldPos, 0xff6b5b);
          const activeMult = this.getScoreMultiplier();
          this.hud.spawnPopup(`${activeMult}× SALMON!`, '#ff6b5b', worldPos, 1.18);
          this.recordMissionProgress('grab_salmon', 1);
        }

        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          this.isNewBest = true;
        }
      }
    }

    if (bankDirty) {
      this.saveBank();
    }
  }

  private enterCapturedState(): void {
    this.state = 'CAPTURED';
    this.capturedTimer = 0;
    this.syncMusic();
    this.music.playCaughtSting();
    this.totoro.squashPivot.rotation.set(0, 0, 0);
    this.superMagnetTimer = 0;
    this.zoomiesTimer = 0;
    this.zoomiesTurnGrace = false;
    this.zoomiesAutoBuffered = false;
    this.barkTimer = 0;
    this.barkRingAccum = 0;
    this.barkPoseTimer = 0;
    this.barkBlastComboCount = 0;
    this.barkBlastSfxCooldown = 0;
    this.bubbleTimer = 0;
    this.bubbleHitsLeft = 0;
    this.bubbleIFrames = 0;
    this.totoro.setBubbleShieldVisual(0, 0, 0);
    this.slowmoTimer = 0;
    this.slowmoTrailAccum = 0;
    this.timeScale = 1.0;
    this.glideTimer = 0;
    this.glideHovering = false;
    this.glideDiveSlidePending = false;
    this.glideLandingGraceTimer = 0;
    this.glideHoverPhase = 0;
    this.glideFlapVisualTimer = 0;
    this.glideTrailAccum = 0;
    this.skyCamElevation = 0;
    this.currentSupportY = 0;
    this.skyPlatformDropGraceTimer = 0;
    this.layer3Opacity = LAYER3_GHOST_OPACITY;
    this.trampolineLaunchActive = false;
    this.layer3CamBlend = 0;
    this.glideUpdraftWasActive = false;
    setLayer3OverheadOpacity(LAYER3_GHOST_OPACITY);
    this.burrowTimer = 0;
    this.burrowPopupGraceTimer = 0;
    this.burrowTrailAccum = 0;
    this.burrowTreasureAccum = 0;
    this.burrowSalmonFoundThisCast = false;
    this.headstartOfferTimer = 0;
    this.headstartRemainingM = 0;
    this.headstartLandingGraceTimer = 0;
    this.headstartTrailAccum = 0;
    this.continueGraceTimer = 0;
    this.continueRampTimer = 0;
    this.totoroPitch = 0;
    this.iceDriftTimer = 0;
    this.lastLaneVelocity = 0;
    this.clearCameraJuice();
    this.cameraShake = 0.24;
    this.zoneBannerTimer = 0;
    this.missionToastTimer = 0;

    // Keep capture showcase inside open junction/boardwalk so brick wall never blocks camera
    const safeCaptureS = Math.min(this.totoroS, this.activeSegment.length + 1.0);
    const captureSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, safeCaptureS);
    this.captureSafeS = safeCaptureS;
    this.captureAnchorLaneX = this.lateralX;
    this.captureSurfacePitch = getSegmentSurfacePitch(
      this.activeSegment.slopeProfile,
      safeCaptureS
    );
    this.captureAnchorPos.copy(
      this.segmentPointToWorld(this.activeSegment, safeCaptureS, this.lateralX, captureSurfY)
    );
    this.sound.playCapture();
    this.particles.spawnCrashStars(this.captureAnchorPos);

    for (const obs of this.activeSegment.obstacles) {
      if (!obs.hit && Math.abs(obs.s - safeCaptureS) < 5.2) {
        obs.mesh.visible = false;
        this.hiddenCaptureObstacles.push(obs.mesh);
      }
    }
    for (const plat of this.activeSegment.lanePlatforms) {
      const platStart = plat.startS - (plat.hasRamp ? plat.rampLength : 0);
      if (platStart <= safeCaptureS + 5.5 && plat.endS >= safeCaptureS - 5.5) {
        plat.mesh.visible = false;
        this.hiddenCaptureObstacles.push(plat.mesh);
      }
    }

    this.hud.spawnPopup(
      this.captureReason === 'missed-turn' ? 'SPLAT!' : 'GOTCHA!',
      '#ff4757',
      this.captureAnchorPos.clone().add(new THREE.Vector3(0, 1.9, 0)),
      1.25
    );
  }

  private updateCaptured(dt: number): void {
    this.capturedTimer += dt;
    this.particles.update(dt);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.5);

    const fwd = new THREE.Vector3(-Math.sin(this.targetYaw), 0, -Math.cos(this.targetYaw));
    const right = new THREE.Vector3(Math.cos(this.targetYaw), 0, -Math.sin(this.targetYaw));

    // Totoro stays ON THE FLOOR inside the net dome facing 3/4 toward the showcase camera
    this.totoro.root.position.copy(this.captureAnchorPos);
    this.totoro.root.scale.setScalar(1.0);
    this.totoro.root.rotation.order = 'YXZ';
    this.totoro.root.rotation.set(
      this.captureSurfacePitch,
      this.targetYaw - Math.min(0.28, this.capturedTimer * 0.65),
      0
    );
    this.totoro.setPosePinnedOnFloor(this.capturedTimer);

    // Mean Dogcatcher lunges behind Totoro aligned to the hill slope and slams the net onto the floor!
    const dogS = Math.max(0, this.captureSafeS - 2.15);
    const dogSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, dogS);
    const dogPitch = getSegmentSurfacePitch(this.activeSegment.slopeProfile, dogS);
    const dogCaptureSpot = this.segmentPointToWorld(
      this.activeSegment,
      dogS,
      this.captureAnchorLaneX,
      dogSurfY
    );
    this.dogcatcher.root.position.lerp(dogCaptureSpot, Math.min(1, dt * 14));
    this.dogcatcher.root.rotation.order = 'YXZ';
    this.dogcatcher.root.rotation.set(dogPitch, this.targetYaw, 0);

    const slammed = this.dogcatcher.updateFloorSlam(
      this.capturedTimer,
      this.captureAnchorPos,
      this.targetYaw,
      this.captureSurfacePitch
    );
    if (slammed) {
      this.cameraShake = 0.55;
      this.particles.spawnDustPuff(this.captureAnchorPos, 14);
    }

    // Showcase camera framing Totoro pinned on the floor + mean Dogcatcher towering behind
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 1;
    const up = new THREE.Vector3(0, 1, 0);

    const closeCam = this.captureAnchorPos
      .clone()
      .addScaledVector(fwd, isPortrait ? 4.35 : 3.55)
      .addScaledVector(right, isPortrait ? 1.95 : 2.25)
      .add(new THREE.Vector3(0, isPortrait ? 2.20 : 1.95, 0));

    const viewDir = this.captureAnchorPos.clone().add(new THREE.Vector3(0, 0.95, 0)).sub(closeCam).normalize();
    const camScreenRight = new THREE.Vector3().crossVectors(viewDir, up).normalize();

    const lookTarget = isPortrait
      ? this.captureAnchorPos.clone().add(new THREE.Vector3(0, -0.25, 0))
      : this.captureAnchorPos
          .clone()
          .add(new THREE.Vector3(0, 0.95, 0))
          .addScaledVector(camScreenRight, 1.15);

    this.camera.position.lerp(closeCam, Math.min(1, dt * 5.8));
    this.camera.lookAt(lookTarget);
    this.updateDynamicCameraFov(dt, false);
    this.updateLightsAround(this.captureAnchorPos);

    if (this.capturedTimer >= 2.35) {
      this.enterContinuePrompt();
    }
  }

  private enterContinuePrompt(): void {
    this.state = 'CONTINUE_PROMPT';
    this.continueCountdown = CONTINUE_COUNTDOWN_SEC;
    this.syncMusic();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private updateCaptureBackdrop(dt: number): void {
    this.capturedTimer += dt;
    this.particles.update(dt);
    this.totoro.setPosePinnedOnFloor(this.capturedTimer);
    this.dogcatcher.updateFloorSlam(
      this.capturedTimer,
      this.captureAnchorPos,
      this.targetYaw,
      this.captureSurfacePitch
    );
  }

  private updateContinuePrompt(dt: number): void {
    this.updateCaptureBackdrop(dt);
    const paused = this.contextLost || document.hidden;
    const step = stepContinueCountdown(this.continueCountdown, dt, paused);
    this.continueCountdown = step.remainingSec;
    if (step.expired) {
      this.finalizeGameOver();
    }
  }

  /**
   * Pluggable rewarded-ad hook. Currently runs the 2.5s Looney Tunes ACME commercial mock card;
   * swap this implementation with a real AdMob/rewarded-video SDK callback later.
   */
  private launchRewardedAd(onRewarded: () => void): void {
    this.adMockTagline = pickAcmeMockAdTagline(this.adMockCycleCount++);
    this.adMockTimer = CONTINUE_AD_MOCK_SEC;
    this.pendingAdRewardCallback = onRewarded;
    this.state = 'AD_MOCK';
    this.syncMusic();
    this.sound.playAdBreakJingle();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private startAdContinue(): void {
    if (this.state !== 'CONTINUE_PROMPT') return;
    if (!canUseAdContinue(this.adContinuesUsedThisRun)) return;
    this.unlockAudio();
    this.launchRewardedAd(() => {
      this.adContinuesUsedThisRun += 1;
      this.resumeFromContinue('ad');
    });
  }

  private updateAdMock(dt: number): void {
    this.updateCaptureBackdrop(dt);
    if (this.contextLost || document.hidden) return;
    this.adMockTimer = Math.max(0, this.adMockTimer - dt);
    if (this.adMockTimer <= 0) {
      const cb = this.pendingAdRewardCallback;
      this.pendingAdRewardCallback = null;
      if (cb) {
        cb();
      } else {
        this.enterContinuePrompt();
      }
    }
  }

  private confirmBiscuitContinue(): void {
    if (this.state !== 'CONTINUE_PROMPT') return;
    const res = consumeItem(this.consumables, 'biscuit');
    if (!res.consumed) return;
    this.unlockAudio();
    this.consumables = res.inventory;
    saveConsumableInventory(this.consumables);
    this.resumeFromContinue('biscuit');
  }

  private confirmBoneContinue(): void {
    if (this.state !== 'CONTINUE_PROMPT') return;
    const purchase = applyBoneContinueCost(this.bank.bones, this.boneContinuesUsedThisRun);
    if (!purchase.success) return;
    this.unlockAudio();
    this.bank.bones = purchase.nextBankBones;
    this.saveBank();
    this.boneContinuesUsedThisRun = purchase.nextBoneContinuesUsed;
    this.resumeFromContinue('bones');
  }

  private declineContinue(): void {
    if (this.state !== 'CONTINUE_PROMPT') return;
    this.unlockAudio();
    this.finalizeGameOver();
  }

  private finalizeGameOver(): void {
    if (this.runFinalized) return;
    this.runFinalized = true;
    this.state = 'GAMEOVER';
    this.pendingAdRewardCallback = null;
    this.continueCountdown = 0;
    this.adMockTimer = 0;

    const finalScore = Math.floor(this.score);
    if (finalScore >= this.bestScore) {
      this.bestScore = finalScore;
      try {
        localStorage.setItem(STORAGE_KEYS.bestScore, String(finalScore));
      } catch {
        // Ignore storage errors
      }
    }
    this.saveBank();
    saveMissionState(this.missionState);
    saveStampProfile(this.stampProfile);
    this.syncMusic();
    this.music.playGameOverFinale();
    this.sound.playThatsAllFolks();
    this.hud.update(this.buildHudSnapshot(), 0, this.camera);
  }

  private resumeFromContinue(source: 'ad' | 'bones' | 'biscuit'): void {
    // Restore hidden capture meshes FIRST so Layer 2 platforms never stay invisible
    for (const obj of this.hiddenCaptureObstacles) {
      obj.visible = true;
    }
    this.hiddenCaptureObstacles = [];

    // Handle missed-turn / near-wall captures cleanly onto a valid outgoing branch
    const branchPlan = resolveContinueReviveBranch({
      totoroS: this.totoroS,
      segmentLength: this.activeSegment.length,
      junctionKind: this.activeSegment.junctionKind,
      hasLeftBranch: this.activeSegment.leftBranch !== null,
      hasRightBranch: this.activeSegment.rightBranch !== null,
      segmentId: this.activeSegment.id,
      targetLane: this.targetLane,
      captureReason: this.captureReason,
    });
    if (branchPlan.needsBranchAdvance && branchPlan.turnDir !== 0) {
      const turnDir = branchPlan.turnDir;
      this.activeSegment = this.trackManager.commitTurn(this.activeSegment, turnDir, this.speed);
      this.targetYaw += turnDir === -1 ? Math.PI / 2 : -Math.PI / 2;
      this.totoroS = branchPlan.reviveS;
    } else {
      this.totoroS = branchPlan.reviveS;
    }

    this.currentYaw = this.targetYaw;
    this.camYaw = this.targetYaw;
    this.bufferedTurn = 0;
    this.zoomiesAutoBuffered = false;
    this.zoomiesTurnGrace = false;

    // Pick a guaranteed open ground lane (never spawn inside a Layer 2 platform)
    const safeLane = pickSafeReviveLane(this.activeSegment.lanePlatforms, this.totoroS);
    this.targetLane = safeLane;
    this.lateralX = safeLane * LANE_WIDTH;
    this.lastLaneVelocity = 0;

    // Clear ground obstacles and oncoming hazards for CONTINUE_SAFE_RUNWAY_M (45m) ahead
    this.trackManager.clearSafeExitRunway(
      this.activeSegment,
      this.totoroS,
      CONTINUE_SAFE_RUNWAY_M
    );

    // Clear danger, push Dogcatcher far back, restore Totoro upright running pose
    this.dangerLevel = 0;
    this.dangerTimer = 0;
    this.tripShockTimer = 0;
    this.dogGap = this.getChaseDist() + 9.5;
    this.dogLateralX = this.lateralX;
    this.dogYaw = this.targetYaw;
    this.dogcatcher.resetNetMode();

    const reviveSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS);
    const revivePitch = getSegmentSurfacePitch(this.activeSegment.slopeProfile, this.totoroS);
    this.posY = reviveSurfY;
    this.velY = 0;
    this.currentSupportY = reviveSurfY;
    this.totoroPitch = revivePitch;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.trampolineLaunchActive = false;
    this.skyCamElevation = 0;
    this.layer3CamBlend = 0;
    this.burrowPopupGraceTimer = 0;
    this.glideLandingGraceTimer = 0;
    this.detourExitGraceTimer = 0;
    this.detourExitRampTimer = 0;
    this.capturedTimer = 0;
    this.continueCountdown = 0;
    this.adMockTimer = 0;
    this.pendingAdRewardCallback = null;
    this.continueGraceTimer = 0;
    this.continueRampTimer = 0;
    this.resumePendingContinueSource = source;
    this.excitedTimer = Math.max(this.excitedTimer, 2.2);
    this.cameraShake = 0.22;

    this.totoroWorldPos.copy(
      this.segmentPointToWorld(this.activeSegment, this.totoroS, this.lateralX, reviveSurfY)
    );
    this.totoro.root.rotation.order = 'YXZ';
    this.totoro.root.position.copy(this.totoroWorldPos);
    this.totoro.root.rotation.set(revivePitch, this.targetYaw, 0);
    this.totoro.root.scale.setScalar(1);
    this.totoro.setJumpHeight(0);
    this.totoro.setPoseWetDogShake(0, 0.016);

    const dogS = Math.max(0, this.totoroS - this.dogGap);
    const dogSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, dogS);
    const dogPitch = getSegmentSurfacePitch(this.activeSegment.slopeProfile, dogS);
    const dogPos = this.segmentPointToWorld(
      this.activeSegment,
      dogS,
      this.lateralX,
      dogSurfY
    );
    this.dogcatcher.root.rotation.order = 'YXZ';
    this.dogcatcher.root.position.copy(dogPos);
    this.dogcatcher.root.rotation.set(dogPitch, this.targetYaw, 0);

    this.applyChaseCamera(0, true);
    this.updateLightsAround(this.totoroWorldPos);
    this.particles.spawnTreatBurst(this.totoroWorldPos, source === 'ad' ? 0x70e000 : 0xffd43b);
    this.particles.spawnDustPuff(this.totoroWorldPos, 8);
    this.sound.playContinueRevive();
    this.startResumeCountdown('continue');
  }

  private applyReadyCamera(dt: number, snap: boolean): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 1;
    const portraitPull = isPortrait ? 1 + (1 - aspect) * 0.72 : 1;

    const bobX = Math.sin(this.elapsed * 0.9) * 0.14;
    const bobY = Math.cos(this.elapsed * 1.1) * 0.08;

    const targetPos = new THREE.Vector3(
      3.6 * portraitPull + bobX,
      2.55 * portraitPull + bobY,
      -10.4 * portraitPull
    );
    const targetLook = new THREE.Vector3(isPortrait ? 0.65 : 0.25, 0.85, -2.5);

    if (snap) {
      this.camPos.copy(targetPos);
      this.camLook.copy(targetLook);
    } else {
      const f = 1 - Math.exp(-5 * dt);
      this.camPos.lerp(targetPos, f);
      this.camLook.lerp(targetLook, f);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.updateDynamicCameraFov(dt, snap);
  }

  private applyCharacterSelectCamera(dt: number): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 1;
    const sway = Math.sin(this.elapsed * 0.7) * 0.08;

    const targetPos = isPortrait
      ? new THREE.Vector3(1.65 + sway, 1.54, -3.55)
      : new THREE.Vector3(1.55 + sway, 1.36, -3.0);
    const targetLook = isPortrait
      ? new THREE.Vector3(0, 0.44, 0.05)
      : new THREE.Vector3(0, 0.52, 0.05);

    const f = 1 - Math.exp(-7 * dt);
    this.camPos.lerp(targetPos, f);
    this.camLook.lerp(targetLook, f);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.updateDynamicCameraFov(dt, false);
  }

  private applyWardrobeCamera(dt: number): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 1;
    const sway = Math.sin(this.elapsed * 0.65) * 0.06;

    const isBack = this.wardrobeCameraView === 'back';
    const targetPos = isBack
      ? isPortrait
        ? new THREE.Vector3(0, 2.35, 4.35)
        : new THREE.Vector3(0, 2.05, 3.75)
      : isPortrait
        ? new THREE.Vector3(1.7 + sway, 1.62, -3.7)
        : new THREE.Vector3(1.6 + sway, 1.44, -3.15);
    const targetLook = isBack
      ? isPortrait
        ? new THREE.Vector3(0, 0.72, -1.8)
        : new THREE.Vector3(0, 0.68, -1.8)
      : isPortrait
        ? new THREE.Vector3(0, 0.50, 0.02)
        : new THREE.Vector3(0, 0.54, 0.02);

    const f = 1 - Math.exp(-7.5 * dt);
    this.camPos.lerp(targetPos, f);
    this.camLook.lerp(targetLook, f);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.updateDynamicCameraFov(dt, false);
  }

  private applyIntroOrbitCamera(rawProgress: number): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 1;
    const readyPull = isPortrait ? 1 + (1 - aspect) * 0.72 : 1;
    const chaseDist = this.getChaseDist();
    const chaseHeight = 3.85 * (isPortrait ? 1.12 : 1);

    const orbitP = easeInOutCubic(clamp((rawProgress - 0.15) / 0.85, 0, 1));

    const startAngle = Math.atan2(3.6, -10.4);
    const startRadius = Math.hypot(3.6 * readyPull, -10.4 * readyPull);
    const startHeight = 2.55 * readyPull;

    const angle = lerp(startAngle, 0, orbitP);
    const radius = lerp(startRadius, chaseDist, orbitP);
    const height = lerp(startHeight, chaseHeight, orbitP);

    this.camera.position.set(
      this.totoroWorldPos.x + Math.sin(angle) * radius,
      height,
      this.totoroWorldPos.z + Math.cos(angle) * radius
    );

    const readyLook = new THREE.Vector3(isPortrait ? 0.65 : 0.25, 0.85, -2.5);
    const chaseLook = new THREE.Vector3(
      this.totoroWorldPos.x,
      1.15,
      this.totoroWorldPos.z - 9.5
    );
    this.camera.lookAt(readyLook.lerp(chaseLook, orbitP));
    this.camPos.copy(this.camera.position);
    this.camLook.copy(chaseLook);
  }

  private applyChaseCamera(dt: number, snap: boolean): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const camSurfY = getSegmentSurfaceY(this.activeSegment.slopeProfile, this.totoroS);
    const lookSurfY = getSegmentSurfaceY(
      this.activeSegment.slopeProfile,
      Math.min(this.activeSegment.length, this.totoroS + 10.5)
    );
    const relPosY = Math.max(0, this.posY - camSurfY);
    const relSupportY = Math.max(0, this.currentSupportY - camSurfY);

    const targetSkyElev =
      relSupportY >= 2.9 ||
      relPosY >= 2.9 ||
      (relPosY > 1.8 &&
        (this.glideTimer > 0 ||
          this.glideLandingGraceTimer > 0 ||
          this.skyPlatformDropGraceTimer > 0))
        ? 1
        : relSupportY >= 1.5 || relPosY >= 1.6
          ? 0.55
          : 0;
    if (snap) {
      this.skyCamElevation = targetSkyElev;
    } else {
      this.skyCamElevation = lerp(
        this.skyCamElevation,
        targetSkyElev,
        1 - Math.exp(-6.5 * dt)
      );
    }

    const targetLayer3Blend =
      relSupportY >= 5.3 || relPosY >= 4.5 || this.trampolineLaunchActive ? 1 : 0;
    if (snap) {
      this.layer3CamBlend = targetLayer3Blend;
    } else {
      this.layer3CamBlend = lerp(
        this.layer3CamBlend,
        targetLayer3Blend,
        1 - Math.exp(-6.5 * dt)
      );
    }

    const chaseDist =
      this.getChaseDist() + this.skyCamElevation * 1.4 + this.layer3CamBlend * 2.0;
    const chaseHeight = 3.85 * (aspect < 1 ? 1.12 : 1);

    if (snap) {
      this.camYaw = this.targetYaw;
      this.camLateralX = this.lateralX;
      this.camRoll = 0;
      this.camTurnRollImpulse = 0;
    } else {
      this.camYaw = smoothBlend(this.camYaw, this.targetYaw, 10.5, dt);
      this.camLateralX = smoothBlend(this.camLateralX, this.lateralX, CAM_LATERAL_LAG_RATE, dt);
      this.camTurnRollImpulse = smoothBlend(this.camTurnRollImpulse, 0, 7.5, dt);
      const targetRoll = clamp(
        -this.lastLaneVelocity * 0.0014 + this.camTurnRollImpulse,
        -CAM_SWIPE_ROLL_MAX,
        CAM_SWIPE_ROLL_MAX
      );
      this.camRoll = smoothBlend(this.camRoll, targetRoll, 11.0, dt);
    }

    const fwd = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const segCenter = this.segmentPointToWorld(this.activeSegment, this.totoroS, 0, 0);
    const segRight = dirRight(this.activeSegment.dirIndex);
    const baseCamY =
      camSurfY +
      chaseHeight +
      relPosY * (0.38 + this.skyCamElevation * 0.2) +
      this.skyCamElevation * 0.95;
    const camY = lerp(
      baseCamY,
      camSurfY + chaseHeight + relPosY + 0.45,
      this.layer3CamBlend
    );
    const desiredCamPos = segCenter
      .clone()
      .addScaledVector(fwd, -chaseDist)
      .addScaledVector(segRight, this.camLateralX * CAM_LATERAL_FOLLOW_RATIO)
      .add(new THREE.Vector3(0, camY, 0));

    if (this.cameraShake > 0) {
      const shakeSide = Math.sin(this.elapsed * 62) * this.cameraShake * 0.65;
      const shakeUp = Math.cos(this.elapsed * 73) * this.cameraShake * 0.45;
      desiredCamPos.addScaledVector(segRight, shakeSide);
      desiredCamPos.y += shakeUp;
    }

    const lookBaseY = lerp(camSurfY, lookSurfY, 0.65);
    const baseLookY =
      lookBaseY +
      1.15 +
      relPosY * (0.22 + this.skyCamElevation * 0.1) +
      this.skyCamElevation * 0.25;
    const lookY = lerp(baseLookY, lookBaseY + relPosY + 1.15, this.layer3CamBlend);
    const desiredLook = segCenter
      .clone()
      .addScaledVector(fwd, 10.5)
      .addScaledVector(segRight, this.camLateralX * 0.8)
      .add(new THREE.Vector3(0, lookY, 0));

    if (snap) {
      this.camPos.copy(desiredCamPos);
      this.camLook.copy(desiredLook);
    } else {
      const f = 1 - Math.exp(-13 * dt);
      this.camPos.lerp(desiredCamPos, f);
      this.camLook.lerp(desiredLook, f);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    if (Math.abs(this.camRoll) > 1e-4) {
      this.camera.rotateZ(this.camRoll);
    }
    this.updateDynamicCameraFov(dt, snap);
  }

  private segmentPointToWorld(
    seg: TrackSegment,
    s: number,
    lateralX: number,
    y: number
  ): THREE.Vector3 {
    const fwd = dirForward(seg.dirIndex);
    const right = dirRight(seg.dirIndex);
    return seg.origin
      .clone()
      .addScaledVector(fwd, s)
      .addScaledVector(right, lateralX)
      .add(new THREE.Vector3(0, y, 0));
  }

  private buildNextUnlockSummary(): HudSnapshot['nextUnlock'] {
    const nextLocked = ACCESSORIES.find((a) => !this.bank.unlocked.includes(a.id));
    if (!nextLocked) return null;

    const parts: string[] = [];
    const ratios: number[] = [];
    if (nextLocked.costBones > 0) {
      parts.push(`${Math.min(this.bank.bones, nextLocked.costBones)}/${nextLocked.costBones} 🦴`);
      ratios.push(Math.min(1, this.bank.bones / nextLocked.costBones));
    }
    if (nextLocked.costChickens > 0) {
      parts.push(
        `${Math.min(this.bank.chickens, nextLocked.costChickens)}/${nextLocked.costChickens} 🍗`
      );
      ratios.push(Math.min(1, this.bank.chickens / nextLocked.costChickens));
    }
    if (nextLocked.costSalmon > 0) {
      parts.push(
        `${Math.min(this.bank.salmon, nextLocked.costSalmon)}/${nextLocked.costSalmon} 🐟`
      );
      ratios.push(Math.min(1, this.bank.salmon / nextLocked.costSalmon));
    }

    const avgPct =
      ratios.length > 0 ? ratios.reduce((sum, r) => sum + r, 0) / ratios.length : 1;

    return {
      name: nextLocked.name,
      icon: nextLocked.icon,
      summary: parts.join(' • '),
      pct: Math.round(avgPct * 100),
      ready: this.canAffordAccessory(nextLocked),
    };
  }

  private buildHudSnapshot(): HudSnapshot {
    const distToJunction = this.activeSegment ? this.activeSegment.length - this.totoroS : 999;
    const jKind = this.activeSegment?.junctionKind ?? 'left';

    const showTurnPrompt =
      this.state === 'PLAYING' &&
      jKind !== 'straight' &&
      distToJunction <= this.getEarlyBufferDist() &&
      distToJunction >= -TRACK_WIDTH;

    const boneScreenPos = { x: 0, y: 0, visible: false };
    if (this.state === 'READY') {
      const proj = new THREE.Vector3(0, 1.45, -READY_BONE_S).project(this.camera);
      if (proj.z < 1) {
        boneScreenPos.x = (proj.x * 0.5 + 0.5) * window.innerWidth;
        boneScreenPos.y = (-proj.y * 0.5 + 0.5) * window.innerHeight;
        boneScreenPos.visible = true;
      }
    }

    // Standalone stage milestone calculation
    const distInStage = this.distance % ZONE_LENGTH;
    const stageProgress = clamp(distInStage / ZONE_LENGTH, 0, 1);
    const nextMilestoneDist = Math.max(1, Math.ceil(ZONE_LENGTH - distInStage));
    const nextMilestoneKm = (Math.floor(this.distance / ZONE_LENGTH) + 1) * ZONE_LENGTH;
    const activeStageDef = STAGES.find((s) => s.id === this.stageProfile.selected) ?? STAGES[0];
    const stageMilestoneLabel = `${activeStageDef.icon} ${activeStageDef.shortName} • ${nextMilestoneKm}m`;
    const canyonDef = STAGES.find((s) => s.id === 'canyon');
    const canAffordCanyonUnlock = Boolean(
      canyonDef &&
        !this.stageProfile.unlocked.includes('canyon') &&
        this.bank.bones >= canyonDef.costBones &&
        this.bank.chickens >= canyonDef.costChickens &&
        this.bank.salmon >= canyonDef.costSalmon
    );

    const nextLockedId = PLAYABLE_BIOMES.find(
      (id) => !this.stageProfile.unlocked.includes(id)
    );
    const nextLockedDef = nextLockedId
      ? STAGES.find((s) => s.id === nextLockedId && s.available)
      : undefined;
    const nextLockedStage =
      nextLockedId && nextLockedDef
        ? {
            id: nextLockedId,
            name: nextLockedDef.name,
            shortName: nextLockedDef.shortName,
            icon: nextLockedDef.icon,
            costBones: nextLockedDef.costBones,
            canAfford:
              this.bank.bones >= nextLockedDef.costBones &&
              this.bank.chickens >= nextLockedDef.costChickens &&
              this.bank.salmon >= nextLockedDef.costSalmon,
          }
        : null;

    const canAffordAnyAccessoryFlag = canAffordAnyAccessory(this.bank, this.dogRoster);
    const canAffordAnyDogFlag = canAffordAnyDogBreed(this.bank, this.dogRoster);

    return {
      state: this.state,
      pace: this.pace,
      biome: this.currentBiome,
      devTestMode: this.devTestMode,
      purchasedStoreSkus: [...this.storeEntitlements.purchasedSkus],
      stageProfile: {
        unlocked: [...this.stageProfile.unlocked],
        selected: this.stageProfile.selected,
      },
      canAffordCanyonUnlock,
      nextLockedStage,
      stageMilestoneLabel,
      stageProgress,
      nextMilestoneDist,
      zoneBanner: {
        visible: this.zoneBannerTimer > 0 && this.state === 'PLAYING',
        title: this.zoneBannerTitle,
        subtitle: this.zoneBannerSubtitle,
      },
      bank: { ...this.bank, unlocked: [...this.bank.unlocked] },
      previewAccessoryId: this.previewAccessoryId,
      previewSkinId: this.previewSkinId,
      wardrobeRunPreview: this.wardrobeRunPreview,
      wardrobeCameraView: this.wardrobeCameraView,
      dogRoster: {
        unlocked: [...this.dogRoster.unlocked],
        equipped: this.dogRoster.equipped,
        unlockedSkins: [...this.dogRoster.unlockedSkins],
        equippedSkin: this.dogRoster.equippedSkin,
      },
      previewBreedId: this.previewBreedId,
      canAffordAnyDog: canAffordAnyDogFlag,
      canAffordAnyAccessory: canAffordAnyAccessoryFlag,
      canAffordAnyUnlock: canAffordAnyAccessoryFlag || canAffordAnyDogFlag,
      nextUnlock: this.buildNextUnlockSummary(),
      missions: this.missionState.missions.map((m) => ({ ...m })),
      missionsCompletedTotal: this.missionState.completedTotal,
      missionToast: {
        visible: this.missionToastTimer > 0 && this.state === 'PLAYING',
        title: this.missionToastTitle,
        reward: this.missionToastReward,
      },
      stamps: {
        collected: [...this.stampProfile.collected],
        grandSweepUnlocked: this.stampProfile.grandSweepUnlocked,
        bestZonesInOneRun: this.stampProfile.bestZonesInOneRun,
      },
      milestonesClearedThisRun: this.milestonesClearedThisRun,
      newStampsThisRun: [...this.newStampsThisRun],
      unlockedGrandSweepThisRun: this.unlockedGrandSweepThisRun,
      activeMultiplier: this.getScoreMultiplier(),
      muted: this.sound.isMuted(),
      musicMuted: this.music.isMusicMuted(),
      sfxMuted: this.sound.isSfxMuted(),
      musicVolume: this.music.getMusicVolume(),
      sfxVolume: this.sound.getSfxVolume(),
      powerProfile: {
        slot2Unlocked: this.powerProfile.slot2Unlocked,
        equippedLoadout: [...this.powerProfile.equippedLoadout] as [PowerUpId, PowerUpId],
        unlockedPowers: [...this.powerProfile.unlockedPowers],
        powerLevels: { ...this.powerProfile.powerLevels },
      },
      consumables: { ...this.consumables },
      headstartOfferRemaining: this.headstartOfferTimer,
      headstartOfferMax: HEADSTART_OFFER_WINDOW_SEC,
      headstartRemainingM: this.headstartRemainingM,
      headstartActive: this.isHeadstartActive(),
      activePowerIndex: this.powerProfile.slot2Unlocked ? this.activePowerIndex : 0,
      selectedPower: this.getSelectedPowerId(),
      powerCharge: this.powerCharge,
      powerChargeMax: this.activePowerChargeGoal,
      currentPowerChargeMax: this.activePowerChargeGoal,
      zoomiesTimer: this.zoomiesTimer,
      zoomiesMax: this.getPowerStats('zoomies').duration,
      barkTimer: this.barkTimer,
      barkMax: this.getPowerStats('bark').duration,
      bubbleTimer: this.bubbleTimer,
      bubbleMax: this.getPowerStats('bubble').duration,
      bubbleHitsLeft: this.isBubbleActive() ? this.bubbleHitsLeft : 0,
      slowmoTimer: this.slowmoTimer,
      slowmoMax: this.getPowerStats('slowmo').duration,
      glideTimer: this.glideTimer,
      glideMax: this.getPowerStats('glide').duration,
      glideHovering: this.glideTimer > 0 && this.glideHovering,
      burrowTimer: this.burrowTimer,
      burrowMax: this.getPowerStats('burrow').duration,
      score: this.score,
      bestScore: this.bestScore,
      distance: this.distance,
      bones: this.bones,
      chickens: this.chickens,
      salmon: this.salmon,
      dangerLevel: this.dangerLevel,
      dangerTimer: this.dangerTimer,
      dangerMax: DANGER_DECAY_DURATION,
      magnetTimer: this.magnetTimer,
      magnetMax: CHICKEN_MAGNET_DURATION,
      superMagnetTimer: this.superMagnetTimer,
      superMagnetMax: this.getPowerStats('magnet').duration,
      multiplierTimer: this.multiplierTimer,
      multiplierMax: SALMON_MULT_DURATION,
      junctionPrompt: {
        active: showTurnPrompt,
        canLeft: jKind === 'left' || jKind === 'tee',
        canRight: jKind === 'right' || jKind === 'tee',
        bufferedTurn: this.bufferedTurn,
      },
      boneScreenPos,
      continueCountdown: this.continueCountdown,
      continueCountdownMax: CONTINUE_COUNTDOWN_SEC,
      continueBoneCost: getContinueBoneCost(this.boneContinuesUsedThisRun),
      canWatchAdContinue: canUseAdContinue(this.adContinuesUsedThisRun),
      adMockTimer: this.adMockTimer,
      adMockDuration: CONTINUE_AD_MOCK_SEC,
      adMockTagline: this.adMockTagline,
      continuesUsedThisRun: this.boneContinuesUsedThisRun + this.adContinuesUsedThisRun,
      resumeCountdownNum:
        this.state === 'RESUME_COUNTDOWN'
          ? getResumeCountdownBeat(this.resumeCountdownElapsed).num
          : 0,
      resumeCountdownGoFlash:
        this.state === 'PLAYING' && this.resumeCountdownGoFlashTimer > 0,
      resumeCountdownMode: this.resumeCountdownMode,
      resumeFadeFromBlackAlpha: this.resumeFadeFromBlackAlpha,
      stats: {
        score: this.score,
        bestScore: this.bestScore,
        distance: this.distance,
        bones: this.bones,
        chickens: this.chickens,
        salmon: this.salmon,
        turns: this.turns,
        isNewBest: this.isNewBest,
        captureReason: this.captureReason,
      },
    };
  }
}
