import type * as THREE from 'three';

export type GameState =
  | 'READY'
  | 'INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'RESUME_COUNTDOWN'
  | 'MINIGAME'
  | 'CAPTURED'
  | 'CONTINUE_PROMPT'
  | 'AD_MOCK'
  | 'GAMEOVER';

export type ResumeCountdownMode = 'pause' | 'continue' | 'minigame';

export type PaceMode = 'classic' | 'turbo';
export type PacePresetId = PaceMode;

export type BiomeId = 'park' | 'canyon' | 'alley' | 'alps';

export type StageId = BiomeId;

export type StageCatalogId = StageId;

export interface StageDef {
  id: StageCatalogId;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  available: boolean;
  desc: string;
  costBones: number;
  costChickens: number;
  costSalmon: number;
}

export interface StageProfile {
  unlocked: StageId[];
  selected: StageId;
}

export type AccessoryId =
  | 'none'
  | 'bandana'
  | 'goggles'
  | 'bowtie'
  | 'propeller'
  | 'crown'
  | 'cowboy'
  | 'fedora'
  | 'beanie'
  | 'shades'
  | 'chef';

export type AccessoryEarMode = 'normal' | 'tucked' | 'cutout';

export type WardrobeFidgetKind = 'none' | 'sit_wag' | 'tail_chase' | 'paw_tap' | 'ear_shake';

export type WardrobeCameraView = 'front' | 'back';

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  icon: string;
  desc: string;
  costBones: number;
  costChickens: number;
  costSalmon: number;
  allowTestUnlock?: boolean;
}

export type DogBreedId = 'dachshund' | 'corgi' | 'shiba' | 'frenchie' | 'husky';

export interface DogBreedDef {
  id: DogBreedId;
  name: string;
  breedLabel: string;
  flavor: string;
  emoteLabel: string;
  emotePopup: string;
  costBones: number;
  coatPrimary: string;
  coatSecondary: string;
  coatAccent: string;
  earStyle: 'floppy' | 'upright' | 'bat';
  tailStyle: 'rat' | 'nub' | 'donut' | 'stub' | 'plume';
  eyeIrisColor?: string;
}

export type DogSkinId =
  | 'classic'
  | 'dappled'
  | 'sweater'
  | 'tuxedo'
  | 'hotdog'
  | 'nightswatch'
  | 'superhero'
  | 'golden';

export type SkinId = DogSkinId;

export interface DogSkinDef {
  id: DogSkinId;
  name: string;
  icon: string;
  desc: string;
  costBones: number;
  allowTestUnlock?: boolean;
}

export interface DogRosterProfile {
  unlocked: DogBreedId[];
  equipped: DogBreedId;
  unlockedSkins: DogSkinId[];
  equippedSkin: DogSkinId;
}

export interface TreatBank {
  bones: number;
  chickens: number;
  salmon: number;
  unlocked: AccessoryId[];
  equipped: AccessoryId;
}

export type DirIndex = 0 | 1 | 2 | 3;

export type JunctionKind = 'left' | 'right' | 'tee' | 'straight';

export type ParkZoneId = 'sidewalk' | 'meadow' | 'fitness';

export type PowerUpId = 'magnet' | 'zoomies' | 'bark' | 'bubble' | 'slowmo' | 'glide' | 'burrow';

export interface PowerUpDef {
  id: PowerUpId;
  name: string;
  shortName: string;
  icon: string;
  desc: string;
  chargeBones: number;
  duration: number;
  unlockCost?: number;
  accentColor: string;
}

export interface PowerLevelStats {
  level: number;
  duration: number;
  pullDistSq: number;
  maxHits: number;
  treasureBones: number;
}

export interface PowerLoadoutProfile {
  slot2Unlocked: boolean;
  equippedLoadout: [PowerUpId, PowerUpId];
  unlockedPowers: PowerUpId[];
  powerLevels: Record<PowerUpId, number>;
}

export type ConsumableId = 'battery' | 'headstart' | 'biscuit';

export type ConsumablePackQty = 1 | 5 | 10;

export type ConsumableInventory = Record<ConsumableId, number>;

export interface ConsumablePackOption {
  qty: ConsumablePackQty;
  costBones: number;
  badge?: 'SAVE' | 'BEST';
}

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  shortName: string;
  icon: string;
  desc: string;
  accentColor: string;
  packs: readonly ConsumablePackOption[];
}

export type ObstacleKind =
  | 'hydrant'
  | 'hurdle'
  | 'clothesline'
  | 'gate'
  | 'doghouse'
  | 'crates'
  | 'tennisball'
  | 'anvil'
  | 'rccar'
  | 'bench'
  | 'cones'
  | 'branch'
  | 'cart'
  | 'sprinkler'
  | 'icecream_rush'
  | 'trashcan'
  | 'piano'
  | 'cactus'
  | 'wagonwheel'
  | 'desertrock'
  | 'minebeam'
  | 'ranchbar'
  | 'canyonboulder'
  | 'tntbarrels'
  | 'stagecoach'
  | 'rollingboulder'
  | 'minecart'
  | 'trashbags'
  | 'milkcrates'
  | 'sawhorse'
  | 'alley_pipe'
  | 'dumpster'
  | 'cardboard_stack'
  | 'newsstand'
  | 'steamvent'
  | 'snowman'
  | 'skirack'
  | 'iceblock'
  | 'skilift_arch'
  | 'slalom_banner'
  | 'igloo'
  | 'logpile'
  | 'cocoabarrels'
  | 'penguin'
  | 'snowball'
  | 'icicle';

export type OncomingObstacleKind =
  | 'rccar'
  | 'tennisball'
  | 'icecream_rush'
  | 'trashcan'
  | 'rollingboulder'
  | 'minecart'
  | 'penguin'
  | 'snowball';

export type CollectibleKind = 'bone' | 'chicken' | 'salmon';

export type CaptureReason = 'net' | 'crash' | 'wall' | 'missed-turn' | 'anvil' | 'piano' | 'icicle';

export type MissionKind =
  | 'jump_hydrants'
  | 'jump_rccars'
  | 'slide_obstacles'
  | 'grab_bones'
  | 'grab_chickens'
  | 'grab_salmon'
  | 'make_turns'
  | 'dodge_anvils'
  | 'dodge_pianos'
  | 'jump_trashcans'
  | 'jump_penguins'
  | 'dodge_icicles'
  | 'reach_milestone'
  | 'canyon_distance'
  | 'alley_distance'
  | 'alps_distance'
  | 'run_distance';

export interface ActiveMission {
  id: string;
  kind: MissionKind;
  icon: string;
  title: string;
  target: number;
  progress: number;
  rewardBones: number;
  rewardSalmon: number;
  completed: boolean;
  completedThisRun: boolean;
}

export interface MissionProgressState {
  missions: ActiveMission[];
  completedTotal: number;
}

export type StampZoneId = StageCatalogId;

export interface StampSlotDef {
  id: StampZoneId;
  name: string;
  icon: string;
  color: string;
  available: boolean;
  subtitle: string;
}

export interface StampProfile {
  collected: BiomeId[];
  grandSweepUnlocked: boolean;
  bestZonesInOneRun: number;
}

export interface TumbleweedProp {
  mesh: THREE.Group;
  baseX: number;
  baseZ: number;
  dir: number;
  speed: number;
  range: number;
  phase: number;
}

export interface AnimatedSceneryProp {
  update: (time: number, dt: number) => void;
}

export interface TrackHazardEvent {
  type:
    | 'anvil_warn'
    | 'anvil_slam'
    | 'piano_warn'
    | 'piano_slam'
    | 'icicle_warn'
    | 'icicle_slam'
    | 'rc_warn'
    | 'rc_dust'
    | 'trashcan_warn'
    | 'trashcan_dust'
    | 'sprinkler_warn'
    | 'sprinkler_spray'
    | 'icecream_warn'
    | 'icecream_dust'
    | 'rollingboulder_warn'
    | 'rollingboulder_dust'
    | 'minecart_warn'
    | 'minecart_dust'
    | 'steamvent_warn'
    | 'steamvent_spray'
    | 'penguin_warn'
    | 'penguin_dust'
    | 'snowball_warn'
    | 'snowball_dust';
  worldPos: THREE.Vector3;
  playAudio: boolean;
}

export interface ObstacleInstance {
  id: number;
  kind: ObstacleKind;
  mesh: THREE.Group;
  s: number;
  lane: number;
  centerX: number;
  halfWidth: number;
  halfDepth: number;
  minY: number;
  maxY: number;
  severity: 'stumble' | 'hard';
  action: 'jump' | 'slide' | 'dodge';
  speed: number;
  activated: boolean;
  hit: boolean;
  cleared?: boolean;
  prevS?: number;
  warned?: boolean;
  oncomingMinMeetS?: number;
  laundryItems?: THREE.Object3D[];
  ballVisual?: THREE.Object3D;
  anvilState?: 'idle' | 'warning' | 'falling' | 'landed';
  anvilTimer?: number;
  anvilY?: number;
  anvilBounce?: number;
  anvilVisual?: THREE.Object3D;
  anvilWarningRing?: THREE.Object3D;
  anvilShadow?: THREE.Object3D;
  anvilPlayAudio?: boolean;
  rcCarVisual?: THREE.Group;
  rcWheels?: THREE.Object3D[];
  rcHeadlightGlow?: THREE.Object3D;
  rcDustTimer?: number;
  trashcanVisual?: THREE.Group;
  trashcanLid?: THREE.Object3D;
  trashcanGlow?: THREE.Object3D;
  trashcanDustTimer?: number;
  sprinklerState?: 'idle' | 'warning' | 'spraying';
  sprinklerTimer?: number;
  sprinklerHead?: THREE.Object3D;
  sprinklerWarningRing?: THREE.Object3D;
  sprinklerRings?: THREE.Mesh[];
  sprinklerMaxHalfWidth?: number;
  sprinklerJets?: THREE.Object3D[];
  sprinklerSprayAccum?: number;
  iceCreamVisual?: THREE.Group;
  iceCreamCone?: THREE.Object3D;
  iceCreamWheels?: THREE.Object3D[];
  iceCreamGlow?: THREE.Object3D;
  iceCreamDustTimer?: number;
  boulderVisual?: THREE.Object3D;
  boulderGlow?: THREE.Object3D;
  boulderDustTimer?: number;
  mineCartVisual?: THREE.Group;
  mineCartWheels?: THREE.Object3D[];
  mineCartGlow?: THREE.Object3D;
  mineCartDustTimer?: number;
  penguinVisual?: THREE.Group;
  penguinLeftFlipper?: THREE.Object3D;
  penguinRightFlipper?: THREE.Object3D;
  penguinGlow?: THREE.Object3D;
  penguinDustTimer?: number;
  snowballVisual?: THREE.Object3D;
  snowballGlow?: THREE.Object3D;
  snowballDustTimer?: number;
}

export interface CollectibleInstance {
  id: number;
  kind: CollectibleKind;
  mesh: THREE.Group;
  shadowMesh?: THREE.Mesh;
  s: number;
  lane: number;
  x: number;
  y: number;
  baseY: number;
  collected: boolean;
  magnetized: boolean;
  phase: number;
}

export type Layer2PlatformTheme =
  | 'park_camper'
  | 'park_trailer'
  | 'park_deck'
  | 'canyon_boxcar'
  | 'canyon_shelf'
  | 'alley_van'
  | 'alley_dumpster'
  | 'alps_snowcat'
  | 'alps_lodge';

export interface LanePlatformInstance {
  id: number;
  lane: -1 | 0 | 1;
  centerX: number;
  halfWidth: number;
  startS: number;
  endS: number;
  topY: number;
  hasRamp: boolean;
  rampLength: number;
  theme: Layer2PlatformTheme;
  biome: BiomeId;
  mesh: THREE.Group;
}

export interface SkyPlatformInstance {
  id: number;
  startS: number;
  endS: number;
  topY: number;
  deckThickness: number;
  biome: BiomeId;
  mesh: THREE.Group;
}

export interface TrampolineInstance {
  id: number;
  s: number;
  lane: number;
  centerX: number;
  halfWidth: number;
  halfDepth: number;
  triggered: boolean;
  mesh: THREE.Group;
  padMesh: THREE.Object3D;
  ringMesh: THREE.Object3D;
  bounceAnim: number;
}

export interface Layer3SkywayInstance {
  id: number;
  skywayGroupId: number;
  startS: number;
  endS: number;
  topY: number;
  biome: BiomeId;
  isStartChunk: boolean;
  isEndChunk: boolean;
  hasFinishArch: boolean;
  finishArchS: number;
  finishArchClaimed: boolean;
  isGlideSecret: boolean;
  trampoline: TrampolineInstance | null;
  mesh: THREE.Group;
}

export interface DetourTrailBone {
  t: number;
  mesh: THREE.Group;
  baseY: number;
  phase: number;
  collected: boolean;
}

export interface SecretDetourInstance {
  id: number;
  biome: BiomeId;
  side: -1 | 1;
  forkS: number;
  mouthS: number;
  trailLength: number;
  gullyStartS: number;
  gullyEndS: number;
  entered: boolean;
  mesh: THREE.Group;
  trailBones: DetourTrailBone[];
  signpostMesh?: THREE.Object3D;
  signpostBaseY?: number;
}

export interface SlopeProfile {
  startS: number;
  endS: number;
  peakHeight: number;
  ridgeFrac: number;
}

export interface IceDriftStripInstance {
  id: number;
  s: number;
  lane: number;
  centerX: number;
  halfWidth: number;
  halfDepth: number;
  triggered: boolean;
  mesh: THREE.Group;
}

export interface TrackSegment {
  id: number;
  origin: THREE.Vector3;
  dirIndex: DirIndex;
  length: number;
  junctionKind: JunctionKind;
  biome: BiomeId;
  parkZone?: ParkZoneId;
  slopeProfile?: SlopeProfile | null;
  group: THREE.Group;
  obstacles: ObstacleInstance[];
  collectibles: CollectibleInstance[];
  lanePlatforms: LanePlatformInstance[];
  skyPlatforms: SkyPlatformInstance[];
  layer3Skyways: Layer3SkywayInstance[];
  trampolines: TrampolineInstance[];
  secretDetours: SecretDetourInstance[];
  iceDriftStrips: IceDriftStripInstance[];
  tumbleweeds: TumbleweedProp[];
  animatedProps: AnimatedSceneryProp[];
  leftBranch: TrackSegment | null;
  rightBranch: TrackSegment | null;
  straightBranch: TrackSegment | null;
  isQuickTurn?: boolean;
  signMesh: THREE.Object3D | null;
  passedAt?: number;
}

export interface RunStats {
  score: number;
  bestScore: number;
  distance: number;
  bones: number;
  chickens: number;
  salmon: number;
  turns: number;
  isNewBest: boolean;
  captureReason: CaptureReason;
}

export interface HudSnapshot {
  state: GameState;
  pace: PaceMode;
  biome: BiomeId;
  stageProfile: StageProfile;
  canAffordCanyonUnlock: boolean;
  nextLockedStage: {
    id: StageId;
    name: string;
    shortName: string;
    icon: string;
    costBones: number;
    canAfford: boolean;
  } | null;
  stageMilestoneLabel: string;
  stageProgress: number;
  nextMilestoneDist: number;
  zoneBanner: { visible: boolean; title: string; subtitle: string };
  bank: TreatBank;
  dogRoster: DogRosterProfile;
  previewBreedId: DogBreedId;
  previewAccessoryId: AccessoryId;
  previewSkinId: DogSkinId;
  wardrobeRunPreview: boolean;
  wardrobeCameraView: WardrobeCameraView;
  canAffordAnyDog: boolean;
  canAffordAnyAccessory: boolean;
  canAffordAnyUnlock: boolean;
  nextUnlock: { name: string; icon: string; summary: string; pct: number; ready: boolean } | null;
  missions: ActiveMission[];
  missionsCompletedTotal: number;
  missionToast: { visible: boolean; title: string; reward: string };
  stamps: StampProfile;
  milestonesClearedThisRun: number;
  newStampsThisRun: BiomeId[];
  unlockedGrandSweepThisRun: boolean;
  activeMultiplier: number;
  muted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  score: number;
  bestScore: number;
  distance: number;
  bones: number;
  chickens: number;
  salmon: number;
  dangerLevel: 0 | 1 | 2;
  dangerTimer: number;
  dangerMax: number;
  magnetTimer: number;
  magnetMax: number;
  superMagnetTimer: number;
  superMagnetMax: number;
  multiplierTimer: number;
  multiplierMax: number;
  powerProfile: PowerLoadoutProfile;
  consumables: ConsumableInventory;
  headstartOfferRemaining: number;
  headstartOfferMax: number;
  headstartRemainingM: number;
  headstartActive: boolean;
  activePowerIndex: 0 | 1;
  selectedPower: PowerUpId;
  powerCharge: number;
  powerChargeMax: number;
  currentPowerChargeMax: number;
  zoomiesTimer: number;
  zoomiesMax: number;
  barkTimer: number;
  barkMax: number;
  bubbleTimer: number;
  bubbleMax: number;
  bubbleHitsLeft: number;
  slowmoTimer: number;
  slowmoMax: number;
  glideTimer: number;
  glideMax: number;
  glideHovering: boolean;
  burrowTimer: number;
  burrowMax: number;
  junctionPrompt: {
    active: boolean;
    canLeft: boolean;
    canRight: boolean;
    bufferedTurn: -1 | 0 | 1;
  };
  boneScreenPos: { x: number; y: number; visible: boolean };
  continueCountdown: number;
  continueCountdownMax: number;
  continueBoneCost: number;
  canWatchAdContinue: boolean;
  adMockTimer: number;
  adMockDuration: number;
  adMockTagline: string;
  continuesUsedThisRun: number;
  resumeCountdownNum: 3 | 2 | 1 | 0;
  resumeCountdownGoFlash: boolean;
  resumeCountdownMode: ResumeCountdownMode | null;
  resumeFadeFromBlackAlpha: number;
  devTestMode: boolean;
  purchasedStoreSkus: string[];
  stats: RunStats;
}

export interface ComicPopupEvent {
  text: string;
  color: string;
  worldPos: THREE.Vector3;
  scale?: number;
}

export type StoreProductKind = 'bone_pack' | 'bundle' | 'dog_unlock' | 'skin_unlock';

export type StoreBundleCategory = 'starter' | 'bundle' | 'seasonal';

export interface StoreBundleItems {
  bones?: number;
  dogBreeds?: DogBreedId[];
  skins?: SkinId[];
  accessories?: AccessoryId[];
  consumables?: Partial<Record<ConsumableId, number>>;
}

export interface StoreBonePackDef {
  kind: 'bone_pack';
  sku: string;
  id: string;
  name: string;
  bones: number;
  priceUsd: number;
  priceLabel: string;
  badge?: string;
}

export interface StoreBundleDef {
  kind: 'bundle';
  sku: string;
  id: string;
  name: string;
  subtitle: string;
  category: StoreBundleCategory;
  priceUsd: number;
  priceLabel: string;
  badge?: string;
  oneTime: boolean;
  enabled?: boolean;
  activeWindow?: {
    startIso: string;
    endIso: string;
  };
  items: StoreBundleItems;
}

export interface StoreDogUnlockDef {
  kind: 'dog_unlock';
  sku: string;
  breedId: DogBreedId;
  name: string;
  priceUsd: number;
  priceLabel: string;
}

export interface StoreSkinUnlockDef {
  kind: 'skin_unlock';
  sku: string;
  skinId: SkinId;
  name: string;
  priceUsd: number;
  priceLabel: string;
}

export type StoreProductDef =
  | StoreBonePackDef
  | StoreBundleDef
  | StoreDogUnlockDef
  | StoreSkinUnlockDef;

export interface BundlePayoutPreview {
  baseBones: number;
  duplicateBonusBones: number;
  totalBones: number;
  newDogBreeds: DogBreedId[];
  newSkins: SkinId[];
  newAccessories: AccessoryId[];
  consumables: Partial<Record<ConsumableId, number>>;
  duplicateNotes: string[];
}

export interface StoreEntitlementsProfile {
  purchasedSkus: string[];
  lastRestoredAt?: number;
}

export type BillingMode = 'web_preview' | 'dev_simulated' | 'native';

export interface BillingPurchaseResult {
  status: 'purchased' | 'cancelled' | 'preview_unavailable' | 'already_owned' | 'error';
  sku: string;
  transactionId?: string;
  message?: string;
}

export interface BillingRestoreResult {
  status: 'restored' | 'preview_unavailable' | 'error';
  restoredSkus: string[];
  message?: string;
}

export interface BillingProvider {
  readonly mode: BillingMode;
  purchase(sku: string): Promise<BillingPurchaseResult>;
  restorePurchases(): Promise<BillingRestoreResult>;
}

export interface StorePurchaseOutcome {
  billing: BillingPurchaseResult;
  payout?: BundlePayoutPreview;
  grantedBones: number;
  grantedDogBreeds: DogBreedId[];
  grantedSkins: SkinId[];
  grantedAccessories: AccessoryId[];
  grantedConsumables: Partial<Record<ConsumableId, number>>;
}

export interface StoreRestoreOutcome {
  billing: BillingRestoreResult;
  newlyRestoredDogs: DogBreedId[];
  newlyRestoredSkins: SkinId[];
  newlyRestoredAccessories: AccessoryId[];
}
