import * as THREE from 'three';
import {
  ACCESSORIES,
  canUseInstantBattery,
  CONSUMABLE_DEFS,
  DOG_BREEDS,
  DOG_SKINS,
  GAMEOVER_SCORE_ROLL_SEC,
  getAccessoryDef,
  getDogSkinDef,
  HEADSTART_DISTANCE_M,
  isHeadstartOfferAvailable,
  PACE_PRESETS,
  PLAYABLE_BIOMES,
  POWER_MAX_LEVEL,
  POWER_UPS,
  SLOT_2_UNLOCK_COST,
  STAGES,
  STAMP_CARD_SLOTS,
  STORE_BONE_PACKS,
  clamp,
  clampPopupTopY,
  computeBundlePayout,
  computeGameOverRollScore,
  getActiveStoreBundles,
  getDogBreedDef,
  getDogStoreProduct,
  getPowerChargeDisplay,
  getPowerStatsForLevel,
  getPowerUpDef,
  getPowerUpgradeCost,
  getSkinStoreProduct,
  stepRollingScore,
} from '../game/config';
import { createDevTapTracker } from '../game/DevMode';
import { canAffordAnyPowerAction, formatMissionReward } from '../game/Progression';
import { formatStorePurchaseToast, formatStoreRestoreToast } from '../game/StoreService';
import type {
  AccessoryDef,
  AccessoryId,
  ActiveMission,
  BiomeId,
  CaptureReason,
  ConsumableId,
  ConsumablePackQty,
  DogBreedId,
  DogSkinId,
  HudSnapshot,
  PaceMode,
  PowerLevelStats,
  PowerUpDef,
  PowerUpId,
  StageDef,
  StageId,
  StoreBundleDef,
  StorePurchaseOutcome,
  StoreRestoreOutcome,
} from '../game/types';
import { renderDogIcon } from './DogIcons';
import { renderPowerIcon } from './PowerIcons';
import { renderWardrobeIcon, renderWardrobeSkinIcon } from './WardrobeIcons';

export interface HudCallbacks {
  onSelectPace: (pace: PaceMode) => void;
  onEquipPowerSlot: (slotIndex: 0 | 1, power: PowerUpId) => void;
  onUnlockSlot2: (instantTest: boolean) => void;
  onUnlockPower: (power: PowerUpId, instantTest: boolean) => void;
  onUpgradePower: (power: PowerUpId) => void;
  onBuyConsumable: (id: ConsumableId, qty: ConsumablePackQty) => void;
  onGrantTestConsumable: (id: ConsumableId) => void;
  onSwapPowerSlot: () => void;
  onActivatePower: () => void;
  onUseBattery: () => void;
  onUseHeadstart: () => void;
  onSelectStage: (stage: StageId) => void;
  onUnlockStage: (stage: StageId, instantTest: boolean) => void;
  onOpenWardrobe: () => void;
  onCloseWardrobe: () => void;
  onPreviewAccessory: (id: AccessoryId) => void;
  onUnlockOrEquipAccessory: (id: AccessoryId, instantTest?: boolean) => void;
  onPreviewDogSkin: (id: DogSkinId) => void;
  onUnlockOrEquipDogSkin: (id: DogSkinId, instantTest?: boolean) => void;
  onToggleWardrobeRunPreview: () => void;
  onToggleWardrobeCameraView: () => void;
  onWardrobeSpinDrag: (deltaRad: number, velRadPerSec: number) => void;
  onEquipDogBreed: (id: DogBreedId) => void;
  onUnlockDogBreed: (id: DogBreedId, instantTest: boolean) => void;
  onOpenDogsSelect: () => void;
  onPreviewDogBreed: (id: DogBreedId) => void;
  onReplayDogEmote: () => void;
  onCloseDogsSelect: () => void;
  onRollMissions: () => void;
  onBoneTap: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onSetMusicVolume: (volume: number) => void;
  onSetSfxVolume: (volume: number) => void;
  onPreviewSfxVolume: () => void;
  onSetDevTestMode: (enabled: boolean) => void;
  onPurchaseStoreSku: (sku: string) => Promise<StorePurchaseOutcome>;
  onRestoreStorePurchases: () => Promise<StoreRestoreOutcome>;
  onTogglePause: () => void;
  onTurnLeft: () => void;
  onTurnRight: () => void;
  onQuickRestart: () => void;
  onBackToTitle: () => void;
  onContinueWatchAd: () => void;
  onContinueWithBiscuit: () => void;
  onContinueWithBones: () => void;
  onContinueDecline: () => void;
}

interface PopupSlot {
  el: HTMLDivElement;
  active: boolean;
  age: number;
  life: number;
  worldPos: THREE.Vector3;
}

type ReadyModalId = 'dogs' | 'goals' | 'closet' | 'stamps' | 'stages' | 'power' | 'pace' | 'store';

export class HUD {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private readonly readyLayer: HTMLDivElement;
  private readonly titleKicker: HTMLDivElement;
  private readonly readyBonesPill: HTMLButtonElement;
  private readonly readyBonesVal: HTMLElement;
  private readonly boneCalloutBtn: HTMLButtonElement;
  private readonly dogsRailIcon: HTMLSpanElement;
  private readonly dogsNewBadge: HTMLSpanElement;
  private renderedRailDogId: DogBreedId | null = null;
  private lastReadyBonesVal = -1;
  private readonly goalsRailBadge: HTMLSpanElement;
  private readonly closetNewBadge: HTMLSpanElement;
  private readonly stampsCountBadge: HTMLSpanElement;
  private readonly stagesRailIcon: HTMLSpanElement;
  private readonly stagesRailBadge: HTMLSpanElement;
  private readonly powerRailBtn: HTMLButtonElement;
  private readonly powerRailIcon: HTMLSpanElement;
  private readonly powerRailDot: HTMLSpanElement;
  private readonly paceRailBadge: HTMLSpanElement;

  private activeReadyModal: ReadyModalId | null = null;

  private readonly goalsModal: HTMLDivElement;
  private readonly readyMissionsList: HTMLDivElement;

  private readonly wardrobeOverlay: HTMLDivElement;
  private readonly wardrobeWallet: HTMLDivElement;
  private readonly wardrobeStageDrag: HTMLDivElement;
  private readonly wardrobeRunPreviewBtn: HTMLButtonElement;
  private readonly wardrobeCamViewBtn: HTMLButtonElement;
  private readonly wardrobeTabSkinsBtn: HTMLButtonElement;
  private readonly wardrobeTabHatsBtn: HTMLButtonElement;
  private readonly wardrobeHatStrip: HTMLDivElement;
  private readonly wardrobeItemName: HTMLDivElement;
  private readonly wardrobeItemDesc: HTMLDivElement;
  private readonly wardrobeItemCost: HTMLDivElement;
  private readonly wardrobeActionRow: HTMLDivElement;
  private activeWardrobeTab: 'skins' | 'hats' = 'skins';
  private wardrobeDragPointerId: number | null = null;
  private wardrobeDragLastX = 0;
  private wardrobeDragLastTime = 0;
  private lastWardrobeKey = '';

  private readonly dogsSelectOverlay: HTMLDivElement;
  private readonly dogsWalletBones: HTMLElement;
  private readonly dogsStageSwipe: HTMLDivElement;
  private readonly dogsCarouselDots: HTMLDivElement;
  private readonly dogsCounterEl: HTMLSpanElement;
  private readonly dogsNameEl: HTMLDivElement;
  private readonly dogsBreedSubEl: HTMLDivElement;
  private readonly dogsEmoteBtn: HTMLButtonElement;
  private readonly dogsFlavorEl: HTMLDivElement;
  private readonly dogsActionsRow: HTMLDivElement;
  private dogsTouchStartX: number | null = null;
  private dogsTouchStartY: number | null = null;
  private dogsTouchSwiped = false;
  private lastDogsSelectKey = '';

  private readonly stampsModal: HTMLDivElement;
  private readonly stampsWallet: HTMLDivElement;
  private readonly stampsGrid: HTMLDivElement;
  private readonly stampsSweepBox: HTMLDivElement;
  private lastStampsKey = '';

  private readonly stagesModal: HTMLDivElement;
  private readonly stagesWallet: HTMLDivElement;
  private readonly stagesGrid: HTMLDivElement;
  private lastStagesKey = '';

  private readonly powerModal: HTMLDivElement;
  private readonly powerWalletBones: HTMLDivElement;
  private readonly powerTabPowersBtn: HTMLButtonElement;
  private readonly powerTabPacksBtn: HTMLButtonElement;
  private readonly powerLoadoutSection: HTMLDivElement;
  private readonly powerLoadoutSlots: HTMLDivElement;
  private readonly powerList: HTMLDivElement;
  private readonly powerTierNote: HTMLDivElement;
  private readonly boostPacksList: HTMLDivElement;
  private activePowerModalTab: 'powers' | 'packs' = 'powers';
  private editingPowerSlot: 0 | 1 = 0;
  private lastPowerModalKey = '';
  private lastHudSnapshot: HudSnapshot | null = null;

  private readonly paceModal: HTMLDivElement;
  private readonly paceModalButtons = new Map<PaceMode, HTMLButtonElement>();

  private readonly storeModal: HTMLDivElement;
  private readonly storeDevBadge: HTMLSpanElement;
  private readonly storeWalletBones: HTMLDivElement;
  private readonly storeTabBundlesBtn: HTMLButtonElement;
  private readonly storeTabBonesBtn: HTMLButtonElement;
  private readonly storeScrollBody: HTMLDivElement;
  private readonly storeBundlesList: HTMLDivElement;
  private readonly storeBonesList: HTMLDivElement;
  private readonly storeRestoreBtn: HTMLButtonElement;
  private activeStoreTab: 'bundles' | 'bones' = 'bundles';
  private lastStoreModalKey = '';
  private storeBusy = false;

  private readonly storePreviewDialog: HTMLDivElement;
  private readonly storePreviewItemEl: HTMLDivElement;
  private storePreviewOpen = false;

  private readonly storeToast: HTMLDivElement;
  private storeToastTimer = 0;

  private lastReadyMissionsKey = '';
  private lastPauseMissionsKey = '';
  private lastSweepKey = '';

  private readonly playingLayer: HTMLDivElement;
  private readonly hudScoreVal: HTMLDivElement;
  private readonly hudDistVal: HTMLSpanElement;
  private readonly hudBonesPill: HTMLSpanElement;
  private readonly hudBonesVal: HTMLElement;
  private displayHudScore = 0;
  private lastHudBonesVal = -1;
  private goScoreRollActive = false;
  private goScoreRollElapsed = 0;
  private goScoreRollTarget = 0;

  private readonly zoneBanner: HTMLDivElement;
  private readonly zoneBannerTitle: HTMLDivElement;
  private readonly zoneBannerSub: HTMLDivElement;

  private readonly missionToast: HTMLDivElement;
  private readonly missionToastTitle: HTMLElement;
  private readonly missionToastReward: HTMLElement;

  private readonly zoomiesPill: HTMLDivElement;
  private readonly zoomiesBar: HTMLDivElement;
  private readonly zoomiesText: HTMLSpanElement;
  private readonly barkPill: HTMLDivElement;
  private readonly barkBar: HTMLDivElement;
  private readonly barkText: HTMLSpanElement;
  private readonly bubblePill: HTMLDivElement;
  private readonly bubbleBar: HTMLDivElement;
  private readonly bubbleText: HTMLSpanElement;
  private readonly slowmoPill: HTMLDivElement;
  private readonly slowmoBar: HTMLDivElement;
  private readonly slowmoText: HTMLSpanElement;
  private readonly glidePill: HTMLDivElement;
  private readonly glideBar: HTMLDivElement;
  private readonly glideText: HTMLSpanElement;
  private readonly burrowPill: HTMLDivElement;
  private readonly burrowBar: HTMLDivElement;
  private readonly burrowText: HTMLSpanElement;
  private readonly headstartPill: HTMLDivElement;
  private readonly headstartBar: HTMLDivElement;
  private readonly headstartText: HTMLSpanElement;
  private readonly headstartOfferBtn: HTMLButtonElement;
  private readonly headstartOfferFill: HTMLDivElement;
  private readonly headstartOfferCount: HTMLSpanElement;
  private readonly magnetPill: HTMLDivElement;
  private readonly magnetLabelPrefix: HTMLSpanElement;
  private readonly magnetBar: HTMLDivElement;
  private readonly magnetText: HTMLSpanElement;
  private readonly salmonPill: HTMLDivElement;
  private readonly salmonLabelPrefix: HTMLSpanElement;
  private readonly salmonBar: HTMLDivElement;
  private readonly salmonText: HTMLSpanElement;
  private readonly dangerBanner: HTMLDivElement;

  private readonly powerDock: HTMLDivElement;
  private readonly powerSwapBtn: HTMLButtonElement;
  private readonly powerSwapIcon: HTMLSpanElement;
  private readonly powerActivateBtn: HTMLButtonElement;
  private readonly powerActivateFill: HTMLDivElement;
  private readonly powerActivateIcon: HTMLSpanElement;
  private readonly powerActivateLabel: HTMLSpanElement;
  private readonly powerActivateText: HTMLSpanElement;
  private readonly powerKeyHint: HTMLSpanElement;
  private readonly useBatteryBtn: HTMLButtonElement;
  private readonly batteryCountBadge: HTMLSpanElement;
  private renderedRailPowerId: PowerUpId = 'magnet';
  private renderedDockPowerId: PowerUpId = 'magnet';
  private renderedSwapPowerId: PowerUpId | null = null;
  private renderedMagnetPillMode: 'super' | 'mini' | null = null;

  private readonly turnLeftBtn: HTMLButtonElement;
  private readonly turnRightBtn: HTMLButtonElement;

  private readonly musicBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly pauseBtn: HTMLButtonElement;

  private readonly pauseModal: HTMLDivElement;
  private readonly pauseScoreVal: HTMLSpanElement;
  private readonly pauseBestVal: HTMLElement;
  private readonly pauseDistVal: HTMLElement;
  private readonly pauseBonesVal: HTMLElement;
  private readonly pauseChickenVal: HTMLElement;
  private readonly pauseSalmonVal: HTMLElement;
  private readonly pauseZoneLabel: HTMLSpanElement;
  private readonly pauseZoneDist: HTMLElement;
  private readonly pauseZoneFill: HTMLDivElement;
  private readonly pauseSweepRow: HTMLDivElement;
  private readonly pauseMissionsList: HTMLDivElement;
  private readonly pauseMusicRow: HTMLDivElement;
  private readonly pauseSfxRow: HTMLDivElement;
  private readonly pauseMusicBtn: HTMLButtonElement;
  private readonly pauseSfxBtn: HTMLButtonElement;
  private readonly pauseMusicSlider: HTMLInputElement;
  private readonly pauseSfxSlider: HTMLInputElement;
  private readonly pauseMusicPct: HTMLSpanElement;
  private readonly pauseSfxPct: HTMLSpanElement;
  private readonly pauseBuildStampBtn: HTMLButtonElement;
  private readonly pauseDevChip: HTMLDivElement;
  private readonly pauseDevDisableBtn: HTMLButtonElement;
  private readonly devTapTracker = createDevTapTracker(5, 3000);
  private lastDevTestMode = false;

  private readonly resumeCountdownOverlay: HTMLDivElement;
  private readonly resumeCountdownKicker: HTMLDivElement;
  private readonly resumeCountdownNumEl: HTMLDivElement;
  private lastResumeCountdownText = '';

  private readonly continueModal: HTMLDivElement;
  private readonly continueCountdownRing: HTMLDivElement;
  private readonly continueCountdownNum: HTMLSpanElement;
  private readonly continueAdBtn: HTMLButtonElement;
  private readonly continueBiscuitBtn: HTMLButtonElement;
  private readonly continueBonesBtn: HTMLButtonElement;
  private readonly continueBankNote: HTMLDivElement;

  private readonly adMockModal: HTMLDivElement;
  private readonly adMockTaglineEl: HTMLDivElement;
  private readonly adMockBarFill: HTMLDivElement;
  private readonly adMockStatusEl: HTMLDivElement;

  private readonly gameOverModal: HTMLDivElement;
  private readonly goHeadline: HTMLHeadingElement;
  private readonly goScore: HTMLDivElement;
  private readonly goBestBadge: HTMLDivElement;
  private readonly goBest: HTMLSpanElement;
  private readonly goDistance: HTMLSpanElement;
  private readonly goBones: HTMLSpanElement;
  private readonly goChickens: HTMLSpanElement;
  private readonly goSalmon: HTMLSpanElement;
  private readonly goMilestones: HTMLDivElement;
  private readonly goStageUnlock: HTMLDivElement;
  private readonly goNextUnlock: HTMLDivElement;

  private readonly popupSlots: PopupSlot[] = [];

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.root.innerHTML = '';

    // Top-right persistent Mute & Pause controls
    const topRightBar = document.createElement('div');
    topRightBar.className = 'hud-top-right';
    topRightBar.setAttribute('data-ui-control', 'true');

    this.musicBtn = document.createElement('button');
    this.musicBtn.id = 'btn-music-toggle';
    this.musicBtn.className = 'comic-icon-btn ready-music-btn';
    this.musicBtn.type = 'button';
    this.musicBtn.textContent = '🎵';
    this.musicBtn.setAttribute('aria-label', 'Toggle Music');
    this.musicBtn.title = 'Toggle Music';
    this.musicBtn.addEventListener('click', () => this.callbacks.onToggleMusic());

    this.muteBtn = document.createElement('button');
    this.muteBtn.className = 'comic-icon-btn';
    this.muteBtn.type = 'button';
    this.muteBtn.setAttribute('aria-label', 'Toggle Sound');
    this.muteBtn.title = 'Toggle Sound (M)';
    this.muteBtn.addEventListener('click', () => this.callbacks.onToggleMute());

    this.pauseBtn = document.createElement('button');
    this.pauseBtn.className = 'comic-icon-btn';
    this.pauseBtn.type = 'button';
    this.pauseBtn.setAttribute('aria-label', 'Pause Game');
    this.pauseBtn.title = 'Pause (P)';
    this.pauseBtn.textContent = '⏸';
    this.pauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());

    topRightBar.append(this.musicBtn, this.muteBtn, this.pauseBtn);
    this.root.appendChild(topRightBar);

    // READY LAYER (Clean center stage + compact side icon rails)
    this.readyLayer = document.createElement('div');
    this.readyLayer.className = 'hud-layer ready-layer';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'ready-title-wrap';
    titleWrap.innerHTML = `
      <div class="title-kicker">🏡 SUNNY PARK</div>
      <div class="game-title">TOTORO'S<br/><span>BONE DASH!</span></div>
    `;
    this.titleKicker = titleWrap.querySelector('.title-kicker')!;

    const bonesPill = document.createElement('button');
    bonesPill.type = 'button';
    bonesPill.id = 'ready-bones-pill';
    bonesPill.className = 'ready-bones-pill';
    bonesPill.setAttribute('data-ui-control', 'true');
    bonesPill.setAttribute('aria-label', 'Open Bone Shop');
    bonesPill.innerHTML = `<span aria-hidden="true">🦴</span><b id="ready-bones-val">0</b><span class="wallet-plus-chip" id="btn-wallet-shop" aria-hidden="true">+</span>`;
    bonesPill.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openStoreModal('bones');
    });
    this.readyBonesPill = bonesPill;
    this.readyBonesVal = bonesPill.querySelector('#ready-bones-val')!;

    this.boneCalloutBtn = document.createElement('button');
    this.boneCalloutBtn.type = 'button';
    this.boneCalloutBtn.className = 'bone-callout-btn';
    this.boneCalloutBtn.setAttribute('data-ui-control', 'true');
    this.boneCalloutBtn.innerHTML = `
      <span class="callout-badge">TAP THE BONE!</span>
      <span class="callout-arrow">▼</span>
    `;
    this.boneCalloutBtn.addEventListener('click', () => this.callbacks.onBoneTap());

    // Left Side Rail: Dogs, Goals, Closet, Stamps
    const leftRail = document.createElement('div');
    leftRail.className = 'ready-rail ready-rail-left';

    const dogsBtn = document.createElement('button');
    dogsBtn.type = 'button';
    dogsBtn.id = 'btn-dogs';
    dogsBtn.className = 'rail-btn';
    dogsBtn.setAttribute('data-ui-control', 'true');
    dogsBtn.innerHTML = `
      <div class="rail-tile rail-dogs">
        <span class="rail-icon rail-dog-medallion" id="rail-dogs-icon"></span>
        <span class="rail-badge rail-badge-new dogs-new-badge hidden">NEW!</span>
      </div>
      <span class="rail-label">Dogs</span>
    `;
    this.dogsRailIcon = dogsBtn.querySelector('#rail-dogs-icon')!;
    this.dogsNewBadge = dogsBtn.querySelector('.dogs-new-badge')!;
    dogsBtn.addEventListener('click', () => this.openDogsSelectOverlay());

    const goalsBtn = document.createElement('button');
    goalsBtn.type = 'button';
    goalsBtn.id = 'btn-goals';
    goalsBtn.className = 'rail-btn';
    goalsBtn.setAttribute('data-ui-control', 'true');
    goalsBtn.innerHTML = `
      <div class="rail-tile rail-goals">
        <span class="rail-icon">🎯</span>
        <span class="rail-badge rail-badge-goals" id="rail-goals-badge">3</span>
      </div>
      <span class="rail-label">Goals</span>
    `;
    this.goalsRailBadge = goalsBtn.querySelector('#rail-goals-badge')!;
    goalsBtn.addEventListener('click', () => this.openReadyModal('goals'));

    const closetBtn = document.createElement('button');
    closetBtn.type = 'button';
    closetBtn.id = 'btn-closet';
    closetBtn.className = 'rail-btn';
    closetBtn.setAttribute('data-ui-control', 'true');
    closetBtn.innerHTML = `
      <div class="rail-tile rail-closet">
        <span class="rail-icon">👕</span>
        <span class="rail-badge rail-badge-new closet-new-badge hidden">NEW!</span>
      </div>
      <span class="rail-label">Closet</span>
    `;
    this.closetNewBadge = closetBtn.querySelector('.closet-new-badge')!;
    closetBtn.addEventListener('click', () => this.openReadyModal('closet'));

    const stampsBtn = document.createElement('button');
    stampsBtn.type = 'button';
    stampsBtn.id = 'btn-stamps';
    stampsBtn.className = 'rail-btn';
    stampsBtn.setAttribute('data-ui-control', 'true');
    stampsBtn.innerHTML = `
      <div class="rail-tile rail-stamps">
        <span class="rail-icon">🏅</span>
        <span class="rail-badge rail-badge-stamps" id="stamps-btn-badge">0/2</span>
      </div>
      <span class="rail-label">Stamps</span>
    `;
    this.stampsCountBadge = stampsBtn.querySelector('#stamps-btn-badge')!;
    stampsBtn.addEventListener('click', () => this.openReadyModal('stamps'));

    leftRail.append(dogsBtn, goalsBtn, closetBtn, stampsBtn);

    // Right Side Rail: Shop, Stages, Power, Pace (balanced 4x4 with left rail)
    const rightRail = document.createElement('div');
    rightRail.className = 'ready-rail ready-rail-right';

    const shopBtn = document.createElement('button');
    shopBtn.type = 'button';
    shopBtn.id = 'btn-shop';
    shopBtn.className = 'rail-btn';
    shopBtn.setAttribute('data-ui-control', 'true');
    shopBtn.innerHTML = `
      <div class="rail-tile rail-shop">
        <span class="rail-icon">🛒</span>
      </div>
      <span class="rail-label">Shop</span>
    `;
    shopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openStoreModal('bundles');
    });

    const stagesBtn = document.createElement('button');
    stagesBtn.type = 'button';
    stagesBtn.id = 'btn-stages';
    stagesBtn.className = 'rail-btn';
    stagesBtn.setAttribute('data-ui-control', 'true');
    stagesBtn.innerHTML = `
      <div class="rail-tile rail-stages">
        <span class="rail-icon" id="rail-stages-icon">🏡</span>
        <span class="rail-badge rail-badge-unlock hidden" id="rail-stages-badge">🔓</span>
      </div>
      <span class="rail-label">Stages</span>
    `;
    this.stagesRailIcon = stagesBtn.querySelector('#rail-stages-icon')!;
    this.stagesRailBadge = stagesBtn.querySelector('#rail-stages-badge')!;
    stagesBtn.addEventListener('click', () => this.openReadyModal('stages'));

    this.powerRailBtn = document.createElement('button');
    this.powerRailBtn.type = 'button';
    this.powerRailBtn.id = 'btn-power';
    this.powerRailBtn.className = 'rail-btn';
    this.powerRailBtn.setAttribute('data-ui-control', 'true');
    this.powerRailBtn.innerHTML = `
      <div class="rail-tile rail-power">
        <span class="rail-icon" id="rail-power-icon">${renderPowerIcon('magnet', 'power-badge-rail')}</span>
        <span class="rail-power-dot hidden" id="rail-power-dot" aria-hidden="true"></span>
      </div>
      <span class="rail-label">Power</span>
    `;
    this.powerRailIcon = this.powerRailBtn.querySelector('#rail-power-icon')!;
    this.powerRailDot = this.powerRailBtn.querySelector('#rail-power-dot')!;
    this.powerRailBtn.addEventListener('click', () => this.openReadyModal('power'));

    const paceBtn = document.createElement('button');
    paceBtn.type = 'button';
    paceBtn.id = 'btn-pace';
    paceBtn.className = 'rail-btn';
    paceBtn.setAttribute('data-ui-control', 'true');
    paceBtn.innerHTML = `
      <div class="rail-tile rail-pace">
        <span class="rail-icon">💨</span>
        <span class="rail-badge rail-badge-pace" id="rail-pace-badge">Classic</span>
      </div>
      <span class="rail-label">Pace</span>
    `;
    this.paceRailBadge = paceBtn.querySelector('#rail-pace-badge')!;
    paceBtn.addEventListener('click', () => this.openReadyModal('pace'));

    rightRail.append(shopBtn, stagesBtn, this.powerRailBtn, paceBtn);

    const bottomHint = document.createElement('div');
    bottomHint.className = 'ready-bottom-hint';
    bottomHint.innerHTML = `
      <span class="hint-desktop">Click bone or <strong>Space</strong> to run &nbsp;•&nbsp; <strong>A/D</strong> Move &nbsp;•&nbsp; <strong>W</strong> Jump &nbsp;•&nbsp; <strong>S</strong> Slide &nbsp;•&nbsp; <strong>F</strong> Power</span>
      <span class="hint-mobile">Tap the bone to run &nbsp;•&nbsp; <strong>Swipe</strong> to dodge</span>
    `;

    this.readyLayer.append(
      titleWrap,
      bonesPill,
      this.boneCalloutBtn,
      leftRail,
      rightRail,
      bottomHint
    );
    this.root.appendChild(this.readyLayer);

    // LIVE 3D CHARACTER SELECT OVERLAY
    this.dogsSelectOverlay = document.createElement('div');
    this.dogsSelectOverlay.id = 'dogs-select-overlay';
    this.dogsSelectOverlay.className = 'dogs-select-overlay hidden';
    this.dogsSelectOverlay.setAttribute('data-ui-control', 'true');
    this.dogsSelectOverlay.innerHTML = `
      <div class="dogs-select-topbar">
        <div class="dogs-title-pill">🐾 CHARACTER SELECT</div>
        <div class="dogs-top-right">
          <div class="dogs-wallet-pill">🦴 <b id="dogs-wallet-bones">0</b></div>
          <button type="button" class="dogs-back-btn" id="btn-dogs-back" aria-label="Back to Title">✕ BACK</button>
        </div>
      </div>
      <div class="dogs-stage-swipe" id="dogs-stage-swipe" aria-label="Character preview stage">
        <button type="button" class="dog-nav-btn dog-nav-prev" id="btn-dog-prev" aria-label="Previous dog">◀</button>
        <button type="button" class="dog-nav-btn dog-nav-next" id="btn-dog-next" aria-label="Next dog">▶</button>
      </div>
      <div class="dogs-select-card" id="dogs-select-card">
        <div class="dogs-meta-row">
          <div class="dogs-carousel-dots" id="dogs-carousel-dots" role="tablist" aria-label="Select dog"></div>
          <span class="dogs-counter" id="dogs-counter">1 / ${DOG_BREEDS.length}</span>
        </div>
        <div class="dogs-heading-row">
          <div class="dogs-name-wrap">
            <div class="dogs-select-name" id="dogs-select-name">TOTORO</div>
            <div class="dogs-select-sub" id="dogs-select-sub">Black &amp; Tan Dachshund</div>
          </div>
          <button type="button" class="dog-emote-btn" id="btn-dog-emote">🎬 SAUSAGE SPIN</button>
        </div>
        <div class="dogs-select-flavor" id="dogs-select-flavor"></div>
        <div class="dog-select-actions" id="dog-select-actions"></div>
      </div>
    `;
    this.dogsWalletBones = this.dogsSelectOverlay.querySelector('#dogs-wallet-bones')!;
    this.dogsStageSwipe = this.dogsSelectOverlay.querySelector('#dogs-stage-swipe')!;
    this.dogsCarouselDots = this.dogsSelectOverlay.querySelector('#dogs-carousel-dots')!;
    this.dogsCounterEl = this.dogsSelectOverlay.querySelector('#dogs-counter')!;
    this.dogsNameEl = this.dogsSelectOverlay.querySelector('#dogs-select-name')!;
    this.dogsBreedSubEl = this.dogsSelectOverlay.querySelector('#dogs-select-sub')!;
    this.dogsEmoteBtn = this.dogsSelectOverlay.querySelector('#btn-dog-emote')!;
    this.dogsFlavorEl = this.dogsSelectOverlay.querySelector('#dogs-select-flavor')!;
    this.dogsActionsRow = this.dogsSelectOverlay.querySelector('#dog-select-actions')!;

    this.dogsSelectOverlay.querySelector('#btn-dogs-back')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.dogsSelectOverlay.querySelector('#btn-dog-prev')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cyclePreviewDog(-1);
    });
    this.dogsSelectOverlay.querySelector('#btn-dog-next')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cyclePreviewDog(1);
    });
    this.dogsEmoteBtn.addEventListener('click', () => {
      this.callbacks.onReplayDogEmote();
    });
    this.dogsStageSwipe.addEventListener(
      'touchstart',
      (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const touch = e.touches[0];
        if (!touch) return;
        this.dogsTouchStartX = touch.clientX;
        this.dogsTouchStartY = touch.clientY;
        this.dogsTouchSwiped = false;
      },
      { passive: true }
    );
    this.dogsStageSwipe.addEventListener(
      'touchend',
      (e) => {
        if (this.dogsTouchStartX === null || this.dogsTouchStartY === null) return;
        const touch = e.changedTouches[0];
        if (touch) {
          const dx = touch.clientX - this.dogsTouchStartX;
          const dy = touch.clientY - this.dogsTouchStartY;
          if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            this.dogsTouchSwiped = true;
            this.cyclePreviewDog(dx < 0 ? 1 : -1);
          }
        }
        this.dogsTouchStartX = null;
        this.dogsTouchStartY = null;
      },
      { passive: true }
    );
    this.dogsStageSwipe.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (this.dogsTouchSwiped) {
        this.dogsTouchSwiped = false;
        return;
      }
      this.callbacks.onReplayDogEmote();
    });
    window.addEventListener('keydown', (e) => {
      if (this.activeReadyModal !== 'dogs') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.cyclePreviewDog(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.cyclePreviewDog(1);
      }
    });
    this.root.appendChild(this.dogsSelectOverlay);

    // GOALS MODAL
    this.goalsModal = document.createElement('div');
    this.goalsModal.id = 'goals-modal';
    this.goalsModal.className = 'modal-backdrop hidden';
    this.goalsModal.setAttribute('data-ui-control', 'true');
    this.goalsModal.innerHTML = `
      <div class="comic-modal goals-card">
        <div class="that-all-tag">DAILY &amp; RUN MISSIONS</div>
        <h2 class="modal-title">ACTIVE GOALS</h2>
        <div class="missions-head">
          <span>🎯 COMPLETE FOR BONUS TREATS</span>
          <button type="button" class="roll-missions-btn" id="btn-roll-missions" title="Roll 3 new goals">↻ NEW</button>
        </div>
        <div class="missions-list goals-modal-list" id="ready-missions-list"></div>
        <button type="button" class="comic-btn primary" id="btn-goals-done">DONE</button>
      </div>
    `;
    this.readyMissionsList = this.goalsModal.querySelector('#ready-missions-list')!;
    this.goalsModal.querySelector('#btn-roll-missions')!.addEventListener('click', () => {
      this.callbacks.onRollMissions();
    });
    this.goalsModal.querySelector('#btn-goals-done')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.root.appendChild(this.goalsModal);

    // LIVE 3D PUP WARDROBE STAGE (Accessories / Hats ONLY)
    this.wardrobeOverlay = document.createElement('div');
    this.wardrobeOverlay.id = 'wardrobe-showcase-overlay';
    this.wardrobeOverlay.className = 'wardrobe-showcase-overlay hidden';
    this.wardrobeOverlay.setAttribute('data-ui-control', 'true');
    this.wardrobeOverlay.innerHTML = `
      <div class="wardrobe-topbar">
        <button type="button" class="dogs-back-btn" id="btn-wardrobe-back" aria-label="Back to Ready">◀ BACK</button>
        <div class="that-all-tag wardrobe-title-tag">PUP WARDROBE</div>
        <div class="wardrobe-wallet" id="wardrobe-wallet"></div>
      </div>
      <div class="wardrobe-stage-area" id="wardrobe-stage-drag" aria-label="Drag left or right to spin your pup">
        <div class="wardrobe-drag-hint">↔ DRAG TO SPIN</div>
        <div class="wardrobe-toggles-row">
          <button type="button" class="wardrobe-toggle-pill" id="btn-wardrobe-run-preview">🏃 RUN PREVIEW</button>
          <button type="button" class="wardrobe-toggle-pill" id="btn-wardrobe-cam-view">🔄 BACK VIEW</button>
        </div>
      </div>
      <div class="wardrobe-dock" id="wardrobe-dock">
        <div class="wardrobe-tabs" role="tablist" aria-label="Wardrobe categories">
          <button type="button" class="wardrobe-tab-btn is-active" role="tab" aria-selected="true" id="btn-wardrobe-tab-skins">🎨 SKINS</button>
          <button type="button" class="wardrobe-tab-btn" role="tab" aria-selected="false" id="btn-wardrobe-tab-hats">🎩 HATS</button>
        </div>
        <div class="wardrobe-hat-strip" id="wardrobe-hat-strip" role="tablist" aria-label="Wardrobe items"></div>
        <div class="wardrobe-info-row">
          <div class="wardrobe-item-copy">
            <div class="wardrobe-item-name" id="wardrobe-item-name">Natural Coat</div>
            <div class="wardrobe-item-desc" id="wardrobe-item-desc">Each breed's iconic natural cartoon coat!</div>
          </div>
          <div class="wardrobe-item-cost" id="wardrobe-item-cost"></div>
        </div>
        <div class="wardrobe-action-row" id="wardrobe-action-row"></div>
      </div>
    `;
    this.wardrobeWallet = this.wardrobeOverlay.querySelector('#wardrobe-wallet')!;
    this.wardrobeStageDrag = this.wardrobeOverlay.querySelector('#wardrobe-stage-drag')!;
    this.wardrobeRunPreviewBtn = this.wardrobeOverlay.querySelector('#btn-wardrobe-run-preview')!;
    this.wardrobeCamViewBtn = this.wardrobeOverlay.querySelector('#btn-wardrobe-cam-view')!;
    this.wardrobeTabSkinsBtn = this.wardrobeOverlay.querySelector('#btn-wardrobe-tab-skins')!;
    this.wardrobeTabHatsBtn = this.wardrobeOverlay.querySelector('#btn-wardrobe-tab-hats')!;
    this.wardrobeHatStrip = this.wardrobeOverlay.querySelector('#wardrobe-hat-strip')!;
    this.wardrobeItemName = this.wardrobeOverlay.querySelector('#wardrobe-item-name')!;
    this.wardrobeItemDesc = this.wardrobeOverlay.querySelector('#wardrobe-item-desc')!;
    this.wardrobeItemCost = this.wardrobeOverlay.querySelector('#wardrobe-item-cost')!;
    this.wardrobeActionRow = this.wardrobeOverlay.querySelector('#wardrobe-action-row')!;

    this.wardrobeTabSkinsBtn.addEventListener('click', () => {
      if (this.activeWardrobeTab === 'skins') return;
      this.activeWardrobeTab = 'skins';
      this.lastWardrobeKey = '';
      if (this.lastHudSnapshot) this.renderWardrobeOverlay(this.lastHudSnapshot);
    });
    this.wardrobeTabHatsBtn.addEventListener('click', () => {
      if (this.activeWardrobeTab === 'hats') return;
      this.activeWardrobeTab = 'hats';
      this.lastWardrobeKey = '';
      if (this.lastHudSnapshot) this.renderWardrobeOverlay(this.lastHudSnapshot);
    });

    this.wardrobeOverlay.querySelector('#btn-wardrobe-back')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.wardrobeRunPreviewBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleWardrobeRunPreview();
    });
    this.wardrobeCamViewBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleWardrobeCameraView();
    });

    this.wardrobeStageDrag.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      this.wardrobeDragPointerId = e.pointerId;
      this.wardrobeDragLastX = e.clientX;
      this.wardrobeDragLastTime = performance.now();
      try {
        this.wardrobeStageDrag.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
      this.callbacks.onWardrobeSpinDrag(0, 0);
    });
    this.wardrobeStageDrag.addEventListener('pointermove', (e) => {
      if (this.wardrobeDragPointerId !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - this.wardrobeDragLastX;
      const dtSec = Math.max(0.008, (now - this.wardrobeDragLastTime) / 1000);
      this.wardrobeDragLastX = e.clientX;
      this.wardrobeDragLastTime = now;
      const deltaRad = dx * 0.014;
      const velRadPerSec = clamp(deltaRad / dtSec, -10, 10);
      this.callbacks.onWardrobeSpinDrag(deltaRad, velRadPerSec);
    });
    const endWardrobeDrag = (e: PointerEvent): void => {
      if (this.wardrobeDragPointerId !== e.pointerId) return;
      this.wardrobeDragPointerId = null;
      try {
        this.wardrobeStageDrag.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release failure
      }
    };
    this.wardrobeStageDrag.addEventListener('pointerup', endWardrobeDrag);
    this.wardrobeStageDrag.addEventListener('pointercancel', endWardrobeDrag);

    window.addEventListener('keydown', (e) => {
      if (this.activeReadyModal !== 'closet') return;
      if (e.code === 'Escape') {
        e.preventDefault();
        this.closeAllModals();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        if (this.activeWardrobeTab === 'skins') this.cyclePreviewSkin(-1);
        else this.cyclePreviewAccessory(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        if (this.activeWardrobeTab === 'skins') this.cyclePreviewSkin(1);
        else this.cyclePreviewAccessory(1);
      }
    });
    this.root.appendChild(this.wardrobeOverlay);

    // STAGE STAMP CARD MODAL
    this.stampsModal = document.createElement('div');
    this.stampsModal.id = 'stamps-modal';
    this.stampsModal.className = 'modal-backdrop hidden';
    this.stampsModal.setAttribute('data-ui-control', 'true');
    this.stampsModal.innerHTML = `
      <div class="comic-modal stamps-card">
        <div class="that-all-tag">WORLD PASSPORT</div>
        <h2 class="modal-title">STAGE STAMP CARD</h2>
        <div class="closet-wallet" id="stamps-wallet"></div>
        <div class="stamps-grid" id="stamps-grid"></div>
        <div class="stamps-sweep-box" id="stamps-sweep-box"></div>
        <button type="button" class="comic-btn primary" id="btn-stamps-done">DONE</button>
      </div>
    `;
    this.stampsWallet = this.stampsModal.querySelector('#stamps-wallet')!;
    this.stampsGrid = this.stampsModal.querySelector('#stamps-grid')!;
    this.stampsSweepBox = this.stampsModal.querySelector('#stamps-sweep-box')!;
    this.stampsModal.querySelector('#btn-stamps-done')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.root.appendChild(this.stampsModal);

    // STAGE SELECT & UNLOCK MODAL
    this.stagesModal = document.createElement('div');
    this.stagesModal.id = 'stages-modal';
    this.stagesModal.className = 'modal-backdrop hidden';
    this.stagesModal.setAttribute('data-ui-control', 'true');
    this.stagesModal.innerHTML = `
      <div class="comic-modal stages-card">
        <div class="that-all-tag">WORLD STAGES</div>
        <h2 class="modal-title">SELECT STAGE</h2>
        <div class="closet-wallet" id="stages-wallet"></div>
        <div class="stages-grid" id="stages-grid"></div>
        <button type="button" class="comic-btn primary" id="btn-stages-done">DONE</button>
      </div>
    `;
    this.stagesWallet = this.stagesModal.querySelector('#stages-wallet')!;
    this.stagesGrid = this.stagesModal.querySelector('#stages-grid')!;
    this.stagesModal.querySelector('#btn-stages-done')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.root.appendChild(this.stagesModal);

    // SUPERPOWER LOADOUT MODAL
    this.powerModal = document.createElement('div');
    this.powerModal.id = 'power-modal';
    this.powerModal.className = 'modal-backdrop hidden';
    this.powerModal.setAttribute('data-ui-control', 'true');
    this.powerModal.innerHTML = `
      <div class="comic-modal picker-card power-modal-card">
        <div class="that-all-tag">BONE-CHARGED SUPERPOWERS</div>
        <h2 class="modal-title">SUPERPOWER LOADOUT</h2>
        <div class="power-wallet-row" id="power-wallet-bones"></div>
        <div class="power-modal-tabs" role="tablist" aria-label="Power Shop Tabs">
          <button type="button" role="tab" class="power-tab-btn is-active" id="tab-power-powers" aria-selected="true">⚡ POWERS</button>
          <button type="button" role="tab" class="power-tab-btn" id="tab-power-packs" aria-selected="false">🎒 BOOST PACKS</button>
        </div>
        <div class="loadout-section" id="power-loadout-section">
          <div class="loadout-kicker">EQUIPPED LOADOUT</div>
          <div class="loadout-slots-grid" id="power-loadout-slots"></div>
        </div>
        <div class="picker-list power-picker-list" id="power-picker-list"></div>
        <div class="power-tier-note" id="power-tier-note">Deep runs scale charge: 40 at 2.5km · 45 at 5km · 50 at 7.5km</div>
        <div class="picker-list boost-packs-list hidden" id="boost-packs-list"></div>
        <button type="button" class="comic-btn primary" id="btn-power-done">DONE</button>
      </div>
    `;
    this.powerWalletBones = this.powerModal.querySelector('#power-wallet-bones')!;
    this.powerTabPowersBtn = this.powerModal.querySelector('#tab-power-powers')!;
    this.powerTabPacksBtn = this.powerModal.querySelector('#tab-power-packs')!;
    this.powerLoadoutSection = this.powerModal.querySelector('#power-loadout-section')!;
    this.powerLoadoutSlots = this.powerModal.querySelector('#power-loadout-slots')!;
    this.powerList = this.powerModal.querySelector('#power-picker-list')!;
    this.powerTierNote = this.powerModal.querySelector('#power-tier-note')!;
    this.boostPacksList = this.powerModal.querySelector('#boost-packs-list')!;
    this.powerTabPowersBtn.addEventListener('click', () => {
      if (this.activePowerModalTab === 'powers') return;
      this.activePowerModalTab = 'powers';
      this.lastPowerModalKey = '';
      if (this.lastHudSnapshot) this.renderPowerModal(this.lastHudSnapshot);
    });
    this.powerTabPacksBtn.addEventListener('click', () => {
      if (this.activePowerModalTab === 'packs') return;
      this.activePowerModalTab = 'packs';
      this.lastPowerModalKey = '';
      if (this.lastHudSnapshot) this.renderPowerModal(this.lastHudSnapshot);
    });
    this.powerModal.querySelector('#btn-power-done')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.root.appendChild(this.powerModal);

    // RUN PACE PICKER MODAL
    this.paceModal = document.createElement('div');
    this.paceModal.id = 'pace-modal';
    this.paceModal.className = 'modal-backdrop hidden';
    this.paceModal.setAttribute('data-ui-control', 'true');
    this.paceModal.innerHTML = `
      <div class="comic-modal picker-card">
        <div class="that-all-tag">CHASE SPEED</div>
        <h2 class="modal-title">RUN PACE</h2>
        <div class="picker-list" id="pace-picker-list"></div>
        <button type="button" class="comic-btn primary" id="btn-pace-done">DONE</button>
      </div>
    `;
    const paceList = this.paceModal.querySelector('#pace-picker-list')!;
    const paceDefs: [PaceMode, string][] = [
      ['classic', '🐾'],
      ['turbo', '🚀'],
    ];
    for (const [mode, icon] of paceDefs) {
      const preset = PACE_PRESETS[mode];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'picker-option';
      btn.dataset.pace = mode;
      const bonusPill =
        mode === 'turbo' ? '<span class="pace-bonus-pill">+15% SCORE</span>' : '';
      btn.innerHTML = `
        <span class="po-icon">${icon}</span>
        <div class="po-body">
          <div class="po-head">
            <span class="po-name">${preset.label}</span>
            <span class="pace-pill-group">
              ${bonusPill}
              <span class="po-pill">${preset.startSpeed.toFixed(1)} → ${preset.endgameMaxSpeed.toFixed(0)}</span>
            </span>
          </div>
          <div class="po-desc">${preset.tagline}</div>
        </div>
      `;
      btn.addEventListener('click', () => this.callbacks.onSelectPace(mode));
      this.paceModalButtons.set(mode, btn);
      paceList.appendChild(btn);
    }
    this.paceModal.querySelector('#btn-pace-done')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.root.appendChild(this.paceModal);

    // PRE-LAUNCH STOREFRONT MODAL ("ACME PUP SHOP")
    this.storeModal = document.createElement('div');
    this.storeModal.id = 'store-modal';
    this.storeModal.className = 'modal-backdrop hidden';
    this.storeModal.setAttribute('data-ui-control', 'true');
    this.storeModal.innerHTML = `
      <div class="comic-modal picker-card store-modal-card">
        <div class="store-pinned-head">
          <div class="store-header-top">
            <div class="that-all-tag store-title-tag">ACME PUP SHOP</div>
            <div class="store-header-right">
              <span class="store-dev-badge hidden" id="store-dev-badge">🧪 TEST MODE</span>
              <button type="button" class="store-x-btn" id="btn-store-x" aria-label="Close Shop">✕</button>
            </div>
          </div>
          <div class="power-wallet-row store-wallet-row" id="store-wallet-bones"></div>
          <div class="power-modal-tabs store-modal-tabs" role="tablist" aria-label="Shop Categories">
            <button type="button" role="tab" class="power-tab-btn is-active" id="tab-store-bundles" aria-selected="true">🎁 BUNDLES</button>
            <button type="button" role="tab" class="power-tab-btn" id="tab-store-bones" aria-selected="false">🦴 BONES</button>
          </div>
        </div>
        <div class="store-scroll-body" id="store-scroll-body">
          <div class="store-bundles-list" id="store-bundles-list"></div>
          <div class="store-bones-list hidden" id="store-bones-list"></div>
        </div>
        <div class="store-modal-footer">
          <button type="button" class="comic-btn secondary store-restore-btn" id="btn-store-restore">↻ Restore Purchases</button>
          <button type="button" class="comic-btn primary store-done-btn" id="btn-store-close">DONE</button>
        </div>
      </div>
    `;
    this.storeDevBadge = this.storeModal.querySelector('#store-dev-badge')!;
    this.storeWalletBones = this.storeModal.querySelector('#store-wallet-bones')!;
    this.storeTabBundlesBtn = this.storeModal.querySelector('#tab-store-bundles')!;
    this.storeTabBonesBtn = this.storeModal.querySelector('#tab-store-bones')!;
    this.storeScrollBody = this.storeModal.querySelector('#store-scroll-body')!;
    this.storeBundlesList = this.storeModal.querySelector('#store-bundles-list')!;
    this.storeBonesList = this.storeModal.querySelector('#store-bones-list')!;
    this.storeRestoreBtn = this.storeModal.querySelector('#btn-store-restore')!;

    this.storeTabBundlesBtn.addEventListener('click', () => {
      if (this.activeStoreTab === 'bundles') return;
      this.activeStoreTab = 'bundles';
      this.lastStoreModalKey = '';
      this.storeScrollBody.scrollTop = 0;
      if (this.lastHudSnapshot) this.renderStoreModal(this.lastHudSnapshot);
    });
    this.storeTabBonesBtn.addEventListener('click', () => {
      if (this.activeStoreTab === 'bones') return;
      this.activeStoreTab = 'bones';
      this.lastStoreModalKey = '';
      this.storeScrollBody.scrollTop = 0;
      if (this.lastHudSnapshot) this.renderStoreModal(this.lastHudSnapshot);
    });
    this.storeModal.querySelector('#btn-store-x')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.storeModal.querySelector('#btn-store-close')!.addEventListener('click', () => {
      this.closeAllModals();
    });
    this.storeRestoreBtn.addEventListener('click', () => {
      void this.handleStoreRestoreClick();
    });
    this.root.appendChild(this.storeModal);

    // HONEST PLAY STORE / APP STORE PREVIEW DIALOG
    this.storePreviewDialog = document.createElement('div');
    this.storePreviewDialog.id = 'store-preview-dialog';
    this.storePreviewDialog.className = 'modal-backdrop store-preview-backdrop hidden';
    this.storePreviewDialog.setAttribute('data-ui-control', 'true');
    this.storePreviewDialog.setAttribute('role', 'dialog');
    this.storePreviewDialog.setAttribute('aria-modal', 'true');
    this.storePreviewDialog.setAttribute('aria-labelledby', 'store-preview-heading');
    this.storePreviewDialog.innerHTML = `
      <div class="comic-modal store-preview-card">
        <div class="that-all-tag store-preview-tag">STORE PREVIEW</div>
        <h2 class="store-preview-heading" id="store-preview-heading">COMING TO PLAY STORE &amp; APP STORE!</h2>
        <div class="store-preview-item" id="store-preview-item"></div>
        <p class="store-preview-copy">
          No charge was made! Real in-app purchases will activate when Totoro's Bone Dash launches on Google Play and the Apple App Store. Every dog, skin, and hat can also be earned free by collecting Bones!
        </p>
        <button type="button" class="comic-btn primary store-preview-ok-btn" id="btn-store-preview-close">GOT IT!</button>
      </div>
    `;
    this.storePreviewItemEl = this.storePreviewDialog.querySelector('#store-preview-item')!;
    this.storePreviewDialog.querySelector('#btn-store-preview-close')!.addEventListener('click', () => {
      this.closeStorePreviewDialog();
    });
    this.storePreviewDialog.addEventListener('click', (e) => {
      if (e.target === this.storePreviewDialog) {
        this.closeStorePreviewDialog();
      }
    });
    this.root.appendChild(this.storePreviewDialog);

    // SIMULATED DEV PURCHASE / RESTORE CONFIRMATION TOAST
    this.storeToast = document.createElement('div');
    this.storeToast.id = 'store-toast';
    this.storeToast.className = 'store-toast hidden';
    this.storeToast.setAttribute('aria-live', 'polite');
    this.root.appendChild(this.storeToast);

    for (const modal of [
      this.goalsModal,
      this.stampsModal,
      this.stagesModal,
      this.powerModal,
      this.paceModal,
      this.storeModal,
    ]) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeAllModals();
        }
      });
    }

    // PLAYING LAYER
    this.playingLayer = document.createElement('div');
    this.playingLayer.className = 'hud-layer playing-layer hidden';

    const hudStrip = document.createElement('div');
    hudStrip.id = 'playing-hud-strip';
    hudStrip.className = 'playing-hud-strip';
    hudStrip.innerHTML = `
      <div class="hud-score-num" id="hud-score">0</div>
      <div class="hud-sub-pills">
        <span class="hud-mini-pill hud-dist-pill" id="hud-dist">0m</span>
        <span class="hud-mini-pill hud-bones-pill">🦴 <b id="hud-bones">0</b></span>
      </div>
    `;
    this.playingLayer.appendChild(hudStrip);

    this.hudScoreVal = hudStrip.querySelector('#hud-score')!;
    this.hudDistVal = hudStrip.querySelector('#hud-dist')!;
    this.hudBonesPill = hudStrip.querySelector('.hud-bones-pill')!;
    this.hudBonesVal = hudStrip.querySelector('#hud-bones')!;

    // Status center stack (Zone Banner, Mission Toast, Danger, Power-ups)
    const statusStack = document.createElement('div');
    statusStack.className = 'status-stack';

    this.zoneBanner = document.createElement('div');
    this.zoneBanner.id = 'zone-banner';
    this.zoneBanner.className = 'zone-banner hidden';
    this.zoneBanner.innerHTML = `
      <div class="zone-banner-title"></div>
      <div class="zone-banner-sub"></div>
    `;
    this.zoneBannerTitle = this.zoneBanner.querySelector('.zone-banner-title')!;
    this.zoneBannerSub = this.zoneBanner.querySelector('.zone-banner-sub')!;

    this.missionToast = document.createElement('div');
    this.missionToast.id = 'mission-toast';
    this.missionToast.className = 'mission-toast hidden';
    this.missionToast.innerHTML = `
      <span class="mt-kicker">🎯</span>
      <span class="mt-title"></span>
      <span class="mt-reward"></span>
    `;
    this.missionToastTitle = this.missionToast.querySelector('.mt-title')!;
    this.missionToastReward = this.missionToast.querySelector('.mt-reward')!;

    this.dangerBanner = document.createElement('div');
    this.dangerBanner.className = 'danger-banner hidden';
    this.dangerBanner.textContent = '⚠ NET RIGHT BEHIND YOU!';

    this.magnetPill = document.createElement('div');
    this.magnetPill.className = 'perk-pill magnet-pill hidden';
    this.magnetPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('magnet', 'power-badge-pill')}<span>SUPER MAG</span></span> <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.magnetLabelPrefix = this.magnetPill.querySelector('.perk-title')!;
    this.magnetBar = this.magnetPill.querySelector('.perk-fill')!;
    this.magnetText = this.magnetPill.querySelector('.perk-sec')!;

    this.salmonPill = document.createElement('div');
    this.salmonPill.className = 'perk-pill salmon-pill hidden';
    this.salmonPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">🐟 2× SCORE</span> <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.salmonLabelPrefix = this.salmonPill.querySelector('.perk-title')!;
    this.salmonBar = this.salmonPill.querySelector('.perk-fill')!;
    this.salmonText = this.salmonPill.querySelector('.perk-sec')!;

    this.zoomiesPill = document.createElement('div');
    this.zoomiesPill.className = 'perk-pill zoomies-pill hidden';
    this.zoomiesPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('zoomies', 'power-badge-pill')}<span>ZOOMIES!</span></span> <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.zoomiesBar = this.zoomiesPill.querySelector('.perk-fill')!;
    this.zoomiesText = this.zoomiesPill.querySelector('.perk-sec')!;

    this.barkPill = document.createElement('div');
    this.barkPill.className = 'perk-pill bark-pill hidden';
    this.barkPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('bark', 'power-badge-pill')}<span>WOOF!</span></span> <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.barkBar = this.barkPill.querySelector('.perk-fill')!;
    this.barkText = this.barkPill.querySelector('.perk-sec')!;

    this.bubblePill = document.createElement('div');
    this.bubblePill.className = 'perk-pill bubble-pill hidden';
    this.bubblePill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('bubble', 'power-badge-pill')}<span>BUBBLE</span></span> <b class="perk-sec">2 HITS · +1× · 14.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.bubbleBar = this.bubblePill.querySelector('.perk-fill')!;
    this.bubbleText = this.bubblePill.querySelector('.perk-sec')!;

    this.slowmoPill = document.createElement('div');
    this.slowmoPill.className = 'perk-pill slowmo-pill hidden';
    this.slowmoPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('slowmo', 'power-badge-pill')}<span>SLOW-MO</span></span> <b class="perk-sec">+2× · 7.5s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.slowmoBar = this.slowmoPill.querySelector('.perk-fill')!;
    this.slowmoText = this.slowmoPill.querySelector('.perk-sec')!;

    this.glidePill = document.createElement('div');
    this.glidePill.className = 'perk-pill glide-pill hidden';
    this.glidePill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('glide', 'power-badge-pill')}<span>GLIDE</span></span> <b class="perk-sec">8.5s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.glideBar = this.glidePill.querySelector('.perk-fill')!;
    this.glideText = this.glidePill.querySelector('.perk-sec')!;

    this.burrowPill = document.createElement('div');
    this.burrowPill.className = 'perk-pill burrow-pill hidden';
    this.burrowPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">${renderPowerIcon('burrow', 'power-badge-pill')}<span>BURROW</span></span> <b class="perk-sec">7.5s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.burrowBar = this.burrowPill.querySelector('.perk-fill')!;
    this.burrowText = this.burrowPill.querySelector('.perk-sec')!;

    this.headstartPill = document.createElement('div');
    this.headstartPill.className = 'perk-pill headstart-pill hidden';
    this.headstartPill.innerHTML = `
      <span class="perk-label"><span class="perk-title">🚀 <span>ROCKET</span></span> <b class="perk-sec">${HEADSTART_DISTANCE_M}m</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.headstartBar = this.headstartPill.querySelector('.perk-fill')!;
    this.headstartText = this.headstartPill.querySelector('.perk-sec')!;

    statusStack.append(
      this.zoneBanner,
      this.missionToast,
      this.dangerBanner,
      this.headstartPill,
      this.zoomiesPill,
      this.barkPill,
      this.bubblePill,
      this.slowmoPill,
      this.glidePill,
      this.burrowPill,
      this.salmonPill,
      this.magnetPill
    );
    this.playingLayer.appendChild(statusStack);

    // Subway Surfers-style opening Rocket Headstart launch pill (lower-left)
    this.headstartOfferBtn = document.createElement('button');
    this.headstartOfferBtn.type = 'button';
    this.headstartOfferBtn.id = 'btn-use-headstart';
    this.headstartOfferBtn.className = 'headstart-offer-btn hidden';
    this.headstartOfferBtn.setAttribute('data-ui-control', 'true');
    this.headstartOfferBtn.setAttribute('aria-label', 'Activate Rocket Headstart');
    this.headstartOfferBtn.title = 'Rocket Headstart — blast 500m ahead! [H]';
    this.headstartOfferBtn.innerHTML = `
      <div class="headstart-offer-fill"></div>
      <div class="headstart-offer-content">
        <span class="headstart-offer-icon" aria-hidden="true">🚀</span>
        <span class="headstart-offer-label">HEADSTART <b id="headstart-offer-count">×1</b></span>
        <span class="headstart-key-hint" aria-hidden="true">[H]</span>
      </div>
    `;
    this.headstartOfferFill = this.headstartOfferBtn.querySelector('.headstart-offer-fill')!;
    this.headstartOfferCount = this.headstartOfferBtn.querySelector('#headstart-offer-count')!;
    this.headstartOfferBtn.addEventListener('click', () => this.callbacks.onUseHeadstart());
    this.playingLayer.appendChild(this.headstartOfferBtn);

    // Bottom-center Bone-Charged Power-Up Dock
    this.powerDock = document.createElement('div');
    this.powerDock.id = 'power-dock';
    this.powerDock.className = 'power-dock';
    this.powerDock.setAttribute('data-ui-control', 'true');

    this.powerSwapBtn = document.createElement('button');
    this.powerSwapBtn.type = 'button';
    this.powerSwapBtn.id = 'btn-power-swap';
    this.powerSwapBtn.className = 'power-swap-btn hidden';
    this.powerSwapBtn.setAttribute('aria-label', 'Swap Superpower');
    this.powerSwapBtn.innerHTML = `
      <span class="power-swap-icon">${renderPowerIcon('zoomies', 'power-badge-swap')}</span>
      <span class="power-swap-badge" aria-hidden="true">⇄</span>
    `;
    this.powerSwapIcon = this.powerSwapBtn.querySelector('.power-swap-icon')!;
    this.powerSwapBtn.addEventListener('click', () => this.callbacks.onSwapPowerSlot());

    const defaultPower = getPowerUpDef('magnet');
    this.powerActivateBtn = document.createElement('button');
    this.powerActivateBtn.type = 'button';
    this.powerActivateBtn.id = 'btn-power-activate';
    this.powerActivateBtn.className = 'power-activate-btn';
    this.powerActivateBtn.innerHTML = `
      <div class="power-activate-fill"></div>
      <div class="power-activate-content">
        <span class="power-act-icon">${renderPowerIcon(defaultPower.id, 'power-badge-dock')}</span>
        <span class="power-act-label">${defaultPower.shortName}</span>
        <span class="power-act-state">
          <span class="power-act-text">🦴 0/${defaultPower.chargeBones}</span><span class="power-key-hint hidden"> / [F]</span>
        </span>
      </div>
    `;
    this.powerActivateFill = this.powerActivateBtn.querySelector('.power-activate-fill')!;
    this.powerActivateIcon = this.powerActivateBtn.querySelector('.power-act-icon')!;
    this.powerActivateLabel = this.powerActivateBtn.querySelector('.power-act-label')!;
    this.powerActivateText = this.powerActivateBtn.querySelector('.power-act-text')!;
    this.powerKeyHint = this.powerActivateBtn.querySelector('.power-key-hint')!;
    this.powerActivateBtn.addEventListener('click', () => this.callbacks.onActivatePower());

    this.useBatteryBtn = document.createElement('button');
    this.useBatteryBtn.type = 'button';
    this.useBatteryBtn.id = 'btn-use-battery';
    this.useBatteryBtn.className = 'power-battery-btn hidden';
    this.useBatteryBtn.setAttribute('aria-label', 'Use Instant Power Battery');
    this.useBatteryBtn.title = 'Instant Power Battery — fills superpower bar! [B]';
    this.useBatteryBtn.innerHTML = `
      <span class="battery-btn-icon" aria-hidden="true">⚡</span>
      <span class="battery-btn-badge" id="battery-count-badge">x1</span>
      <span class="battery-key-hint" aria-hidden="true">B</span>
    `;
    this.batteryCountBadge = this.useBatteryBtn.querySelector('#battery-count-badge')!;
    this.useBatteryBtn.addEventListener('click', () => this.callbacks.onUseBattery());

    this.powerDock.append(this.powerSwapBtn, this.powerActivateBtn, this.useBatteryBtn);

    // Junction Corner Turn Trigger Buttons
    this.turnLeftBtn = document.createElement('button');
    this.turnLeftBtn.type = 'button';
    this.turnLeftBtn.className = 'turn-trigger-btn turn-left hidden';
    this.turnLeftBtn.setAttribute('data-ui-control', 'true');
    this.turnLeftBtn.innerHTML = `<span>◄</span><small>TURN LEFT</small>`;
    this.turnLeftBtn.addEventListener('click', () => this.callbacks.onTurnLeft());

    this.turnRightBtn = document.createElement('button');
    this.turnRightBtn.type = 'button';
    this.turnRightBtn.className = 'turn-trigger-btn turn-right hidden';
    this.turnRightBtn.setAttribute('data-ui-control', 'true');
    this.turnRightBtn.innerHTML = `<span>►</span><small>TURN RIGHT</small>`;
    this.turnRightBtn.addEventListener('click', () => this.callbacks.onTurnRight());

    this.playingLayer.append(this.powerDock, this.turnLeftBtn, this.turnRightBtn);
    this.root.appendChild(this.playingLayer);

    // COMIC POPUP POOL
    const popupLayer = document.createElement('div');
    popupLayer.className = 'popup-layer';
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('div');
      el.className = 'comic-popup hidden';
      popupLayer.appendChild(el);
      this.popupSlots.push({
        el,
        active: false,
        age: 0,
        life: 0.85,
        worldPos: new THREE.Vector3(),
      });
    }
    this.root.appendChild(popupLayer);

    // PAUSE MODAL (Looney Tunes "TIME OUT!" / "PAUSED!" card)
    this.pauseModal = document.createElement('div');
    this.pauseModal.id = 'pause-modal';
    this.pauseModal.className = 'modal-backdrop pause-backdrop hidden';
    this.pauseModal.setAttribute('data-ui-control', 'true');
    this.pauseModal.innerHTML = `
      <div class="comic-modal pause-card lt-pause-card">
        <div class="pause-lt-crest">
          <div class="pause-lt-ring pause-lt-ring-outer">
            <div class="pause-lt-ring pause-lt-ring-mid">
              <div class="pause-lt-ring pause-lt-ring-inner">
                <h2 class="pause-lt-title">TIME OUT!</h2>
              </div>
            </div>
          </div>
          <p class="pause-sub-ribbon">PAUSED! • Catch your breath, Totoro!</p>
        </div>
        <div class="pause-stats-card" id="pause-stats-card">
          <div class="score-main-row">
            <span class="score-label">SCORE</span>
            <span class="score-value" id="pause-score">0</span>
          </div>
          <div class="score-best-row">
            <span>BEST <b id="pause-best">0</b></span>
            <span>DIST <b id="pause-dist">0m</b></span>
          </div>
          <div class="treat-counters">
            <span class="treat-chip bone-chip" title="Bones (+10)">🦴 <b id="pause-bones">0</b></span>
            <span class="treat-chip chicken-chip" title="Chickens (+50 + Mini-Magnet)">🍗 <b id="pause-chickens">0</b></span>
            <span class="treat-chip salmon-chip" title="Salmon (+100 + Mult)">🐟 <b id="pause-salmon">0</b></span>
          </div>
          <div class="zone-progress-wrap">
            <div class="zone-progress-meta">
              <span id="pause-zone-label">🏡 Park • 200m</span>
              <b id="pause-zone-dist">200m left</b>
            </div>
            <div class="zone-progress-track">
              <div class="zone-progress-fill" id="pause-zone-fill"></div>
            </div>
          </div>
          <div class="run-sweep-row" id="pause-sweep-row"></div>
        </div>
        <div class="pause-missions-box">
          <div class="missions-head"><span>🎯 ACTIVE GOALS</span></div>
          <div class="missions-list" id="pause-missions-list"></div>
        </div>
        <div class="pause-audio-panel" role="group" aria-label="Audio Settings">
          <div class="pause-vol-row" id="pause-music-row">
            <button type="button" class="pause-vol-icon-btn" id="btn-pause-music" aria-label="Toggle Music">🎵</button>
            <span class="pause-vol-label">MUSIC</span>
            <input type="range" class="pause-vol-slider" id="slider-pause-music" min="0" max="100" step="1" value="75" aria-label="Music Volume" />
            <span class="pause-vol-pct" id="pct-pause-music">75%</span>
          </div>
          <div class="pause-vol-row" id="pause-sfx-row">
            <button type="button" class="pause-vol-icon-btn" id="btn-pause-sfx" aria-label="Toggle SFX">🔊</button>
            <span class="pause-vol-label">SFX</span>
            <input type="range" class="pause-vol-slider" id="slider-pause-sfx" min="0" max="100" step="1" value="85" aria-label="SFX Volume" />
            <span class="pause-vol-pct" id="pct-pause-sfx">85%</span>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="comic-btn primary pause-btn-resume" id="btn-resume">RESUME CHASE</button>
          <button type="button" class="comic-btn secondary pause-btn-restart" id="btn-pause-restart">RESTART RUN</button>
          <button type="button" class="comic-btn ghost pause-btn-title" id="btn-pause-title">BACK TO START</button>
        </div>
        <div class="pause-build-footer">
          <button type="button" class="pause-build-stamp" id="pause-build-stamp">v0.16 · Totoro's Bone Dash</button>
          <div class="pause-dev-chip hidden" id="pause-dev-chip">
            <span>🧪 DEV TEST MODE ON</span>
            <button type="button" class="pause-dev-disable-btn" id="btn-disable-dev-test">TURN OFF</button>
          </div>
        </div>
      </div>
    `;
    this.pauseScoreVal = this.pauseModal.querySelector('#pause-score')!;

    // UNIFIED 3-2-1 GO! RESUME COUNTDOWN OVERLAY
    this.resumeCountdownOverlay = document.createElement('div');
    this.resumeCountdownOverlay.id = 'resume-countdown-overlay';
    this.resumeCountdownOverlay.className = 'resume-countdown-overlay hidden';
    this.resumeCountdownOverlay.setAttribute('aria-live', 'polite');
    this.resumeCountdownOverlay.innerHTML = `
      <div class="rc-stack">
        <div class="rc-kicker" id="rc-kicker">GET READY!</div>
        <div class="rc-num" id="rc-num">3</div>
      </div>
    `;
    this.resumeCountdownKicker = this.resumeCountdownOverlay.querySelector('#rc-kicker')!;
    this.resumeCountdownNumEl = this.resumeCountdownOverlay.querySelector('#rc-num')!;
    this.root.appendChild(this.resumeCountdownOverlay);
    this.pauseBestVal = this.pauseModal.querySelector('#pause-best')!;
    this.pauseDistVal = this.pauseModal.querySelector('#pause-dist')!;
    this.pauseBonesVal = this.pauseModal.querySelector('#pause-bones')!;
    this.pauseChickenVal = this.pauseModal.querySelector('#pause-chickens')!;
    this.pauseSalmonVal = this.pauseModal.querySelector('#pause-salmon')!;
    this.pauseZoneLabel = this.pauseModal.querySelector('#pause-zone-label')!;
    this.pauseZoneDist = this.pauseModal.querySelector('#pause-zone-dist')!;
    this.pauseZoneFill = this.pauseModal.querySelector('#pause-zone-fill')!;
    this.pauseSweepRow = this.pauseModal.querySelector('#pause-sweep-row')!;
    this.pauseMissionsList = this.pauseModal.querySelector('#pause-missions-list')!;
    this.pauseMusicRow = this.pauseModal.querySelector('#pause-music-row')!;
    this.pauseSfxRow = this.pauseModal.querySelector('#pause-sfx-row')!;
    this.pauseMusicBtn = this.pauseModal.querySelector('#btn-pause-music')!;
    this.pauseSfxBtn = this.pauseModal.querySelector('#btn-pause-sfx')!;
    this.pauseMusicSlider = this.pauseModal.querySelector('#slider-pause-music')!;
    this.pauseSfxSlider = this.pauseModal.querySelector('#slider-pause-sfx')!;
    this.pauseMusicPct = this.pauseModal.querySelector('#pct-pause-music')!;
    this.pauseSfxPct = this.pauseModal.querySelector('#pct-pause-sfx')!;
    this.pauseBuildStampBtn = this.pauseModal.querySelector('#pause-build-stamp')!;
    this.pauseDevChip = this.pauseModal.querySelector('#pause-dev-chip')!;
    this.pauseDevDisableBtn = this.pauseModal.querySelector('#btn-disable-dev-test')!;
    this.pauseBuildStampBtn.addEventListener('click', () => {
      const res = this.devTapTracker.tap();
      if (res.activated) {
        this.callbacks.onSetDevTestMode(!this.lastDevTestMode);
      }
    });
    this.pauseDevDisableBtn.addEventListener('click', () => {
      this.devTapTracker.reset();
      this.callbacks.onSetDevTestMode(false);
    });
    this.pauseMusicBtn.addEventListener('click', () => this.callbacks.onToggleMusic());
    this.pauseSfxBtn.addEventListener('click', () => this.callbacks.onToggleSfx());
    this.pauseMusicSlider.addEventListener('input', () => {
      this.callbacks.onSetMusicVolume(Number(this.pauseMusicSlider.value) / 100);
    });
    this.pauseSfxSlider.addEventListener('input', () => {
      this.callbacks.onSetSfxVolume(Number(this.pauseSfxSlider.value) / 100);
    });
    this.pauseSfxSlider.addEventListener('change', () => {
      this.callbacks.onPreviewSfxVolume();
    });
    this.pauseModal.querySelector('#btn-resume')!.addEventListener('click', () => this.callbacks.onTogglePause());
    this.pauseModal.querySelector('#btn-pause-restart')!.addEventListener('click', () => this.callbacks.onQuickRestart());
    this.pauseModal.querySelector('#btn-pause-title')!.addEventListener('click', () => this.callbacks.onBackToTitle());
    this.root.appendChild(this.pauseModal);

    // CONTINUE PROMPT MODAL ("SAVE TOTORO?!")
    this.continueModal = document.createElement('div');
    this.continueModal.id = 'continue-modal';
    this.continueModal.className = 'modal-backdrop continue-backdrop hidden';
    this.continueModal.setAttribute('data-ui-control', 'true');
    this.continueModal.innerHTML = `
      <div class="continue-card">
        <div class="continue-bullseye-head">
          <div class="continue-head-rings">
            <div class="continue-ribbon">SAVE TOTORO?!</div>
          </div>
          <div class="continue-countdown-ring" id="continue-countdown-ring" aria-live="polite">
            <span id="continue-countdown-num">5</span>
          </div>
        </div>
        <div class="continue-actions">
          <button type="button" class="comic-btn continue-btn-ad" id="btn-continue-ad">📺 WATCH AD — FREE!</button>
          <button type="button" class="comic-btn continue-btn-biscuit hidden" id="btn-continue-biscuit">🍪 USE BISCUIT (x1)</button>
          <button type="button" class="comic-btn continue-btn-bones" id="btn-continue-bones">🦴 CONTINUE (25 🦴)</button>
          <div class="continue-bank-note" id="continue-bank-note">Bank: 0 🦴</div>
          <button type="button" class="comic-btn continue-btn-decline" id="btn-continue-decline">NO THANKS</button>
        </div>
      </div>
    `;
    this.continueCountdownRing = this.continueModal.querySelector('#continue-countdown-ring')!;
    this.continueCountdownNum = this.continueModal.querySelector('#continue-countdown-num')!;
    this.continueAdBtn = this.continueModal.querySelector('#btn-continue-ad')!;
    this.continueBiscuitBtn = this.continueModal.querySelector('#btn-continue-biscuit')!;
    this.continueBonesBtn = this.continueModal.querySelector('#btn-continue-bones')!;
    this.continueBankNote = this.continueModal.querySelector('#continue-bank-note')!;
    this.continueAdBtn.addEventListener('click', () => this.callbacks.onContinueWatchAd());
    this.continueBiscuitBtn.addEventListener('click', () => this.callbacks.onContinueWithBiscuit());
    this.continueBonesBtn.addEventListener('click', () => this.callbacks.onContinueWithBones());
    this.continueModal.querySelector('#btn-continue-decline')!.addEventListener('click', () => this.callbacks.onContinueDecline());
    this.root.appendChild(this.continueModal);

    // ACME COMMERCIAL BREAK MOCK AD MODAL
    this.adMockModal = document.createElement('div');
    this.adMockModal.id = 'ad-mock-modal';
    this.adMockModal.className = 'modal-backdrop ad-mock-backdrop hidden';
    this.adMockModal.setAttribute('data-ui-control', 'true');
    this.adMockModal.innerHTML = `
      <div class="ad-mock-card">
        <div class="ad-mock-tv-badge">📺 ACME TV</div>
        <div class="ad-mock-ribbon">ACME COMMERCIAL BREAK!</div>
        <div class="ad-mock-screen">
          <div class="ad-mock-static" aria-hidden="true"></div>
          <div class="ad-mock-tagline" id="ad-mock-tagline">ACME RUBBER BONES — 99% SQUEAK!</div>
        </div>
        <div class="ad-mock-bar" aria-hidden="true">
          <div class="ad-mock-bar-fill" id="ad-mock-bar-fill"></div>
        </div>
        <div class="ad-mock-status" id="ad-mock-status">Resuming run in 3s...</div>
      </div>
    `;
    this.adMockTaglineEl = this.adMockModal.querySelector('#ad-mock-tagline')!;
    this.adMockBarFill = this.adMockModal.querySelector('#ad-mock-bar-fill')!;
    this.adMockStatusEl = this.adMockModal.querySelector('#ad-mock-status')!;
    this.root.appendChild(this.adMockModal);

    // GAME OVER MODAL (Looney Tunes "THAT'S ALL, FOLKS!" closing card)
    this.gameOverModal = document.createElement('div');
    this.gameOverModal.id = 'gameover-modal';
    this.gameOverModal.className = 'modal-backdrop iris-backdrop hidden';
    this.gameOverModal.setAttribute('data-ui-control', 'true');
    this.gameOverModal.innerHTML = `
      <div class="comic-modal gameover-card lt-gameover-card">
        <div class="go-lt-crest">
          <div class="go-lt-ring go-lt-ring-outer">
            <div class="go-lt-ring go-lt-ring-mid">
              <div class="go-lt-ring go-lt-ring-inner">
                <div class="go-lt-folks">THAT'S ALL,<br>FOLKS!</div>
              </div>
            </div>
          </div>
          <h2 class="go-reason-ribbon" id="go-headline">PINNED UNDER THE NET!</h2>
        </div>
        <div class="go-score-banner">
          <div class="go-best-badge hidden" id="go-new-best">★ NEW HIGH SCORE! ★</div>
          <div class="go-score-label">FINAL SCORE</div>
          <div class="go-score-big" id="go-score">0</div>
        </div>
        <div class="go-stats-top">
          <div class="go-stat"><span>BEST</span><b id="go-best">0</b></div>
          <div class="go-stat"><span>DISTANCE</span><b id="go-dist">0m</b></div>
        </div>
        <div class="go-treats-row">
          <div class="go-treat-pill"><span>🦴</span><b id="go-bones">0</b><small>BONES</small></div>
          <div class="go-treat-pill"><span>🍗</span><b id="go-chickens">0</b><small>CHICKENS</small></div>
          <div class="go-treat-pill"><span>🐟</span><b id="go-salmon">0</b><small>SALMON</small></div>
        </div>
        <div class="go-milestones hidden" id="go-milestones"></div>
        <div class="go-stage-unlock hidden" id="go-stage-unlock"></div>
        <div class="go-next-unlock hidden" id="go-next-unlock"></div>
        <div class="go-actions-row">
          <button type="button" class="comic-btn primary go-btn-run" id="btn-run-again">RUN AGAIN!</button>
          <button type="button" class="comic-btn ghost go-btn-title" id="btn-go-title">TITLE</button>
        </div>
        <div class="go-hotkey-hint">Space / Enter / R: Run Again</div>
      </div>
    `;
    this.goHeadline = this.gameOverModal.querySelector('#go-headline')!;
    this.goScore = this.gameOverModal.querySelector('#go-score')!;
    this.goBestBadge = this.gameOverModal.querySelector('#go-new-best')!;
    this.goBest = this.gameOverModal.querySelector('#go-best')!;
    this.goDistance = this.gameOverModal.querySelector('#go-dist')!;
    this.goBones = this.gameOverModal.querySelector('#go-bones')!;
    this.goChickens = this.gameOverModal.querySelector('#go-chickens')!;
    this.goSalmon = this.gameOverModal.querySelector('#go-salmon')!;
    this.goMilestones = this.gameOverModal.querySelector('#go-milestones')!;
    this.goStageUnlock = this.gameOverModal.querySelector('#go-stage-unlock')!;
    this.goNextUnlock = this.gameOverModal.querySelector('#go-next-unlock')!;

    this.gameOverModal.querySelector('#btn-run-again')!.addEventListener('click', () => this.callbacks.onQuickRestart());
    this.gameOverModal.querySelector('#btn-go-title')!.addEventListener('click', () => this.callbacks.onBackToTitle());
    this.root.appendChild(this.gameOverModal);
  }

  public isClosetOpen(): boolean {
    return this.activeReadyModal === 'closet';
  }

  public isAnyModalOpen(): boolean {
    return this.activeReadyModal !== null || this.storePreviewOpen;
  }

  public closeTopModal(): void {
    if (this.storePreviewOpen) {
      this.closeStorePreviewDialog();
      return;
    }
    this.closeAllModals();
  }

  public closeAllModals(): void {
    const wasDogs = this.activeReadyModal === 'dogs';
    const wasCloset = this.activeReadyModal === 'closet';
    this.activeReadyModal = null;
    this.closeStorePreviewDialog();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (wasDogs) {
      this.callbacks.onCloseDogsSelect();
    }
    if (wasCloset) {
      this.callbacks.onCloseWardrobe();
    }
  }

  private openStoreModal(tab: 'bundles' | 'bones'): void {
    this.activeStoreTab = tab;
    this.lastStoreModalKey = '';
    this.storeScrollBody.scrollTop = 0;
    this.activeReadyModal = 'store';
    this.storeModal.classList.remove('hidden');
    if (this.lastHudSnapshot) {
      this.renderStoreModal(this.lastHudSnapshot);
    }
  }

  private openStorePreviewDialog(itemLabel: string): void {
    this.storePreviewItemEl.textContent = itemLabel;
    this.storePreviewOpen = true;
    this.storePreviewDialog.classList.remove('hidden');
  }

  private closeStorePreviewDialog(): void {
    this.storePreviewOpen = false;
    this.storePreviewDialog.classList.add('hidden');
  }

  private showStoreToast(message: string, durationSec = 3.2): void {
    this.storeToast.textContent = message;
    this.storeToast.classList.remove('hidden');
    this.storeToastTimer = durationSec;
  }

  private async handleStorePurchaseClick(
    sku: string,
    label: string,
    priceLabel: string
  ): Promise<void> {
    if (this.storeBusy) return;
    this.storeBusy = true;
    try {
      const outcome = await this.callbacks.onPurchaseStoreSku(sku);
      if (outcome.billing.status === 'preview_unavailable') {
        this.openStorePreviewDialog(`${label} · ${priceLabel}`);
        return;
      }
      this.lastStoreModalKey = '';
      this.lastDogsSelectKey = '';
      this.lastWardrobeKey = '';
      this.lastStagesKey = '';
      this.lastPowerModalKey = '';
      if (this.lastHudSnapshot) {
        if (this.activeReadyModal === 'store') this.renderStoreModal(this.lastHudSnapshot);
        if (this.activeReadyModal === 'dogs') this.renderDogsSelect(this.lastHudSnapshot);
        if (this.activeReadyModal === 'closet') this.renderWardrobeOverlay(this.lastHudSnapshot);
      }
      this.showStoreToast(formatStorePurchaseToast(label, outcome), 3.6);
    } finally {
      this.storeBusy = false;
    }
  }

  private async handleStoreRestoreClick(): Promise<void> {
    if (this.storeBusy) return;
    this.storeBusy = true;
    try {
      const outcome = await this.callbacks.onRestoreStorePurchases();
      if (outcome.billing.status === 'preview_unavailable') {
        this.openStorePreviewDialog('Restore Purchases');
        return;
      }
      this.lastStoreModalKey = '';
      this.lastDogsSelectKey = '';
      this.lastWardrobeKey = '';
      if (this.lastHudSnapshot && this.activeReadyModal === 'store') {
        this.renderStoreModal(this.lastHudSnapshot);
      }
      this.showStoreToast(formatStoreRestoreToast(outcome), 3.2);
    } finally {
      this.storeBusy = false;
    }
  }

  private openDogsSelectOverlay(): void {
    this.activeReadyModal = 'dogs';
    this.lastDogsSelectKey = '';
    this.callbacks.onOpenDogsSelect();
  }

  private cyclePreviewDog(delta: -1 | 1): void {
    const currentId =
      this.lastHudSnapshot?.previewBreedId ??
      this.lastHudSnapshot?.dogRoster.equipped ??
      'dachshund';
    const curIdx = Math.max(
      0,
      DOG_BREEDS.findIndex((d) => d.id === currentId)
    );
    const nextIdx = (curIdx + delta + DOG_BREEDS.length) % DOG_BREEDS.length;
    const next = DOG_BREEDS[nextIdx];
    this.callbacks.onPreviewDogBreed(next.id);
  }

  private cyclePreviewAccessory(delta: -1 | 1): void {
    const currentId =
      this.lastHudSnapshot?.previewAccessoryId ??
      this.lastHudSnapshot?.bank.equipped ??
      'none';
    const curIdx = Math.max(
      0,
      ACCESSORIES.findIndex((a) => a.id === currentId)
    );
    const nextIdx = (curIdx + delta + ACCESSORIES.length) % ACCESSORIES.length;
    const next = ACCESSORIES[nextIdx];
    this.callbacks.onPreviewAccessory(next.id);
  }

  private cyclePreviewSkin(delta: -1 | 1): void {
    const currentId =
      this.lastHudSnapshot?.previewSkinId ??
      this.lastHudSnapshot?.dogRoster.equippedSkin ??
      'classic';
    const curIdx = Math.max(
      0,
      DOG_SKINS.findIndex((s) => s.id === currentId)
    );
    const nextIdx = (curIdx + delta + DOG_SKINS.length) % DOG_SKINS.length;
    const next = DOG_SKINS[nextIdx];
    this.callbacks.onPreviewDogSkin(next.id);
  }

  private openReadyModal(id: ReadyModalId): void {
    if (id === 'store') {
      this.openStoreModal('bundles');
      return;
    }
    this.activeReadyModal = id;
    if (id === 'closet') {
      this.activeWardrobeTab = 'skins';
      this.lastWardrobeKey = '';
      this.callbacks.onOpenWardrobe();
    } else if (id === 'power') {
      this.activePowerModalTab = 'powers';
      this.editingPowerSlot = 0;
      this.lastPowerModalKey = '';
    }
  }

  public spawnPopup(text: string, color: string, worldPos: THREE.Vector3, scale = 1): void {
    const slot = this.popupSlots.find((s) => !s.active) ?? this.popupSlots[0];
    slot.active = true;
    slot.age = 0;
    slot.life = 0.88;
    slot.worldPos.copy(worldPos);

    slot.el.textContent = text;
    slot.el.style.color = color;
    slot.el.style.setProperty('--pop-scale', String(scale));
    slot.el.classList.remove('hidden');
  }

  public clearPopups(): void {
    for (const slot of this.popupSlots) {
      slot.active = false;
      slot.el.classList.add('hidden');
    }
  }

  public update(snapshot: HudSnapshot, dt: number, camera: THREE.Camera): void {
    this.lastHudSnapshot = snapshot;
    this.lastDevTestMode = snapshot.devTestMode;
    if (this.storeToastTimer > 0) {
      this.storeToastTimer = Math.max(0, this.storeToastTimer - Math.max(0, dt));
      if (this.storeToastTimer <= 0) {
        this.storeToast.classList.add('hidden');
      }
    }
    const isReady = snapshot.state === 'READY';
    if (!isReady && this.activeReadyModal !== null) {
      this.closeAllModals();
    }
    const showDogsSelect = isReady && this.activeReadyModal === 'dogs';
    const showWardrobe = isReady && this.activeReadyModal === 'closet';
    const hideReadyChrome = showDogsSelect || showWardrobe;

    this.muteBtn.textContent = snapshot.muted ? '🔇' : '🔊';
    this.muteBtn.classList.toggle('is-muted', snapshot.muted);
    this.muteBtn.classList.toggle('hidden', hideReadyChrome);
    const musicOff = snapshot.muted || snapshot.musicMuted;
    this.musicBtn.classList.toggle('hidden', !isReady || hideReadyChrome);
    this.musicBtn.classList.toggle('is-muted', musicOff);
    this.musicBtn.setAttribute('aria-pressed', String(!musicOff));
    const showPauseBtn =
      snapshot.state === 'PLAYING' ||
      snapshot.state === 'PAUSED' ||
      (snapshot.state === 'RESUME_COUNTDOWN' && snapshot.resumeCountdownMode === 'pause');
    this.pauseBtn.classList.toggle('hidden', !showPauseBtn);

    this.readyLayer.classList.toggle('hidden', !isReady || hideReadyChrome);
    if (isReady && !hideReadyChrome) {
      this.titleKicker.textContent =
        snapshot.stageProfile.selected === 'canyon'
          ? '🏜️ RED ROCK CANYON'
          : snapshot.stageProfile.selected === 'alley'
            ? '🌙 MOONLIT ALLEY'
            : snapshot.stageProfile.selected === 'alps'
              ? '🏔️ SNOWY ALPS'
              : '🏡 SUNNY PARK';
      if (this.lastReadyBonesVal >= 0 && snapshot.bank.bones > this.lastReadyBonesVal) {
        this.triggerBonePopPulse(this.readyBonesPill);
      }
      this.lastReadyBonesVal = snapshot.bank.bones;
      this.readyBonesVal.textContent = snapshot.bank.bones.toLocaleString();

      const equippedDog = snapshot.dogRoster.equipped;
      if (this.renderedRailDogId !== equippedDog) {
        this.renderedRailDogId = equippedDog;
        this.dogsRailIcon.innerHTML = renderDogIcon(equippedDog, 'dog-badge-rail');
      }

      const remainingGoals = snapshot.missions.filter((m) => !m.completed).length;
      this.goalsRailBadge.textContent = remainingGoals > 0 ? String(remainingGoals) : '✓';
      this.goalsRailBadge.classList.toggle('is-done', remainingGoals === 0);

      this.dogsNewBadge.classList.toggle('hidden', !snapshot.canAffordAnyDog);
      this.closetNewBadge.classList.toggle('hidden', !snapshot.canAffordAnyAccessory);

      this.stampsCountBadge.textContent = snapshot.stamps.grandSweepUnlocked
        ? '👑'
        : `${snapshot.stamps.collected.length}/${PLAYABLE_BIOMES.length}`;

      this.stagesRailIcon.textContent =
        snapshot.stageProfile.selected === 'canyon'
          ? '🏜️'
          : snapshot.stageProfile.selected === 'alley'
            ? '🌙'
            : snapshot.stageProfile.selected === 'alps'
              ? '🏔️'
              : '🏡';
      const showNextStageUnlock = Boolean(snapshot.nextLockedStage?.canAfford);
      this.stagesRailBadge.classList.toggle('hidden', !showNextStageUnlock);

      const slot1Power = snapshot.powerProfile.equippedLoadout[0];
      if (this.renderedRailPowerId !== slot1Power) {
        this.renderedRailPowerId = slot1Power;
        this.powerRailIcon.innerHTML = renderPowerIcon(slot1Power, 'power-badge-rail');
      }
      this.powerRailBtn.classList.toggle('is-zoomies', slot1Power === 'zoomies');
      this.powerRailBtn.classList.toggle('is-bark', slot1Power === 'bark');
      this.powerRailBtn.classList.toggle('is-bubble', slot1Power === 'bubble');
      this.powerRailBtn.classList.toggle('is-slowmo', slot1Power === 'slowmo');
      this.powerRailBtn.classList.toggle('is-glide', slot1Power === 'glide');
      this.powerRailBtn.classList.toggle('is-burrow', slot1Power === 'burrow');
      this.powerRailDot.classList.toggle(
        'hidden',
        !canAffordAnyPowerAction(snapshot.powerProfile, snapshot.bank.bones)
      );

      this.paceRailBadge.textContent = snapshot.pace === 'turbo' ? 'Turbo' : 'Classic';

      if (snapshot.boneScreenPos.visible && !this.isAnyModalOpen()) {
        const sidePad = window.innerWidth <= 720 ? 84 : 130;
        const clampedX = clamp(snapshot.boneScreenPos.x, sidePad, window.innerWidth - sidePad);
        const clampedY = clamp(snapshot.boneScreenPos.y - 44, 114, window.innerHeight - 92);
        this.boneCalloutBtn.style.left = `${clampedX}px`;
        this.boneCalloutBtn.style.top = `${clampedY}px`;
        this.boneCalloutBtn.classList.remove('hidden');
      } else {
        this.boneCalloutBtn.classList.add('hidden');
      }
    }

    // Live 3D Character Select overlay
    this.dogsSelectOverlay.classList.toggle('hidden', !showDogsSelect);
    if (showDogsSelect) {
      this.renderDogsSelect(snapshot);
    }

    // Goals modal
    const showGoals = isReady && this.activeReadyModal === 'goals';
    this.goalsModal.classList.toggle('hidden', !showGoals);
    if (showGoals) {
      this.renderMissionsList(this.readyMissionsList, snapshot.missions, 'ready');
    }

    // Live 3D Pup Wardrobe overlay
    this.wardrobeOverlay.classList.toggle('hidden', !showWardrobe);
    if (showWardrobe) {
      this.renderWardrobeOverlay(snapshot);
    }

    // Stage Stamp Card modal
    const showStamps = isReady && this.activeReadyModal === 'stamps';
    this.stampsModal.classList.toggle('hidden', !showStamps);
    if (showStamps) {
      this.renderStampCard(snapshot);
    }

    // Stage Select & Unlock modal
    const showStages = isReady && this.activeReadyModal === 'stages';
    this.stagesModal.classList.toggle('hidden', !showStages);
    if (showStages) {
      this.renderStagesModal(snapshot);
    }

    // Superpower Loadout modal
    const showPower = isReady && this.activeReadyModal === 'power';
    this.powerModal.classList.toggle('hidden', !showPower);
    if (showPower) {
      this.renderPowerModal(snapshot);
    }

    // Run Pace Picker modal
    const showPace = isReady && this.activeReadyModal === 'pace';
    this.paceModal.classList.toggle('hidden', !showPace);
    if (showPace) {
      for (const [mode, btn] of this.paceModalButtons) {
        btn.classList.toggle('is-active', mode === snapshot.pace);
      }
    }

    // Storefront modal ("ACME PUP SHOP")
    const showStore = isReady && this.activeReadyModal === 'store';
    this.storeModal.classList.toggle('hidden', !showStore);
    if (showStore) {
      this.renderStoreModal(snapshot);
    }

    // Playing HUD
    const showPlayingHud =
      snapshot.state === 'INTRO' ||
      snapshot.state === 'PLAYING' ||
      snapshot.state === 'PAUSED' ||
      snapshot.state === 'RESUME_COUNTDOWN' ||
      snapshot.state === 'CAPTURED';
    this.playingLayer.classList.toggle('hidden', !showPlayingHud);
    this.playingLayer.classList.toggle(
      'is-slowmo-active',
      snapshot.state === 'PLAYING' && snapshot.slowmoTimer > 0
    );

    if (showPlayingHud) {
      if (snapshot.state === 'PLAYING') {
        this.displayHudScore = stepRollingScore(this.displayHudScore, snapshot.score, dt);
      } else {
        this.displayHudScore = snapshot.score;
      }
      this.hudScoreVal.textContent = Math.floor(this.displayHudScore).toLocaleString();
      this.hudDistVal.textContent = `${Math.floor(snapshot.distance)}m`;
      if (this.lastHudBonesVal >= 0 && snapshot.bones > this.lastHudBonesVal) {
        this.triggerBonePopPulse(this.hudBonesPill);
      }
      this.lastHudBonesVal = snapshot.bones;
      this.hudBonesVal.textContent = String(snapshot.bones);
    } else {
      this.displayHudScore = 0;
      this.lastHudBonesVal = -1;
    }

    if (showPlayingHud) {

      this.zoneBanner.classList.toggle('hidden', !snapshot.zoneBanner.visible);
      if (snapshot.zoneBanner.visible) {
        this.zoneBannerTitle.textContent = snapshot.zoneBanner.title;
        this.zoneBannerSub.textContent = snapshot.zoneBanner.subtitle;
      }

      this.missionToast.classList.toggle('hidden', !snapshot.missionToast.visible);
      if (snapshot.missionToast.visible) {
        this.missionToastTitle.textContent = snapshot.missionToast.title;
        this.missionToastReward.textContent = snapshot.missionToast.reward;
      }

      const inDanger = snapshot.dangerLevel > 0 && snapshot.state === 'PLAYING';
      this.dangerBanner.classList.toggle('hidden', !inDanger);
      this.dangerBanner.classList.toggle('level-1', snapshot.dangerLevel === 1);
      this.dangerBanner.classList.toggle('level-2', snapshot.dangerLevel >= 2);
      if (snapshot.dangerLevel === 1) {
        this.dangerBanner.textContent = '👀 CATCHER NET CREEPING IN!';
      } else if (snapshot.dangerLevel >= 2) {
        this.dangerBanner.textContent = '⚠ NET RIGHT BEHIND YOU!';
      }

      if (snapshot.headstartActive && snapshot.headstartRemainingM > 0) {
        this.headstartPill.classList.remove('hidden');
        this.headstartText.textContent = `${Math.max(0, Math.ceil(snapshot.headstartRemainingM))}m`;
        this.headstartBar.style.width = `${clamp((snapshot.headstartRemainingM / Math.max(1, HEADSTART_DISTANCE_M)) * 100, 0, 100)}%`;
      } else {
        this.headstartPill.classList.add('hidden');
      }

      const showHeadstartOffer = isHeadstartOfferAvailable({
        state: snapshot.state,
        headstartCount: snapshot.consumables.headstart,
        distanceM: snapshot.distance,
        offerRemainingSec: snapshot.headstartOfferRemaining,
        headstartActive: snapshot.headstartActive,
      });
      this.headstartOfferBtn.classList.toggle('hidden', !showHeadstartOffer);
      if (showHeadstartOffer) {
        this.headstartOfferCount.textContent = `×${snapshot.consumables.headstart}`;
        const offerPct = clamp(
          (snapshot.headstartOfferRemaining / Math.max(0.01, snapshot.headstartOfferMax)) * 100,
          0,
          100
        );
        this.headstartOfferFill.style.width = `${offerPct}%`;
      }

      if (snapshot.zoomiesTimer > 0) {
        this.zoomiesPill.classList.remove('hidden');
        this.zoomiesText.textContent = `${snapshot.zoomiesTimer.toFixed(1)}s`;
        this.zoomiesBar.style.width = `${clamp((snapshot.zoomiesTimer / snapshot.zoomiesMax) * 100, 0, 100)}%`;
      } else {
        this.zoomiesPill.classList.add('hidden');
      }

      if (snapshot.barkTimer > 0) {
        this.barkPill.classList.remove('hidden');
        this.barkText.textContent = `${snapshot.barkTimer.toFixed(1)}s`;
        this.barkBar.style.width = `${clamp((snapshot.barkTimer / Math.max(0.01, snapshot.barkMax)) * 100, 0, 100)}%`;
      } else {
        this.barkPill.classList.add('hidden');
      }

      if (snapshot.bubbleTimer > 0 && snapshot.bubbleHitsLeft > 0) {
        this.bubblePill.classList.remove('hidden');
        this.bubblePill.classList.toggle('is-warn', snapshot.bubbleHitsLeft === 1);
        const hitLabel = snapshot.bubbleHitsLeft === 1 ? '1 HIT' : `${snapshot.bubbleHitsLeft} HITS`;
        this.bubbleText.textContent = `${hitLabel} · +1× · ${snapshot.bubbleTimer.toFixed(1)}s`;
        this.bubbleBar.style.width = `${clamp((snapshot.bubbleTimer / Math.max(0.01, snapshot.bubbleMax)) * 100, 0, 100)}%`;
      } else {
        this.bubblePill.classList.add('hidden');
        this.bubblePill.classList.remove('is-warn');
      }

      if (snapshot.slowmoTimer > 0) {
        this.slowmoPill.classList.remove('hidden');
        this.slowmoText.textContent = `+2× · ${snapshot.slowmoTimer.toFixed(1)}s`;
        this.slowmoBar.style.width = `${clamp((snapshot.slowmoTimer / Math.max(0.01, snapshot.slowmoMax)) * 100, 0, 100)}%`;
      } else {
        this.slowmoPill.classList.add('hidden');
      }

      if (snapshot.glideTimer > 0) {
        this.glidePill.classList.remove('hidden');
        this.glideText.textContent = `${snapshot.glideHovering ? 'HOVER' : 'GROUND'} · ${snapshot.glideTimer.toFixed(1)}s`;
        this.glideBar.style.width = `${clamp((snapshot.glideTimer / Math.max(0.01, snapshot.glideMax)) * 100, 0, 100)}%`;
      } else {
        this.glidePill.classList.add('hidden');
      }

      if (snapshot.burrowTimer > 0) {
        this.burrowPill.classList.remove('hidden');
        this.burrowText.textContent = `TUNNEL · ${snapshot.burrowTimer.toFixed(1)}s`;
        this.burrowBar.style.width = `${clamp((snapshot.burrowTimer / Math.max(0.01, snapshot.burrowMax)) * 100, 0, 100)}%`;
      } else {
        this.burrowPill.classList.add('hidden');
      }

      const isSuperMagnetActive = snapshot.superMagnetTimer > 0;
      if (isSuperMagnetActive || snapshot.magnetTimer > 0) {
        this.magnetPill.classList.remove('hidden');
        const nextMode: 'super' | 'mini' = isSuperMagnetActive ? 'super' : 'mini';
        if (this.renderedMagnetPillMode !== nextMode) {
          this.renderedMagnetPillMode = nextMode;
          this.magnetLabelPrefix.innerHTML = isSuperMagnetActive
            ? `${renderPowerIcon('magnet', 'power-badge-pill')}<span>SUPER MAG</span>`
            : '<span>🍗 MINI-MAG</span>';
        }
        const showTimer = isSuperMagnetActive ? snapshot.superMagnetTimer : snapshot.magnetTimer;
        const showMax = isSuperMagnetActive ? snapshot.superMagnetMax : snapshot.magnetMax;
        this.magnetText.textContent = `${showTimer.toFixed(1)}s`;
        this.magnetBar.style.width = `${clamp((showTimer / Math.max(0.01, showMax)) * 100, 0, 100)}%`;
      } else {
        this.magnetPill.classList.add('hidden');
      }

      if (snapshot.multiplierTimer > 0) {
        this.salmonPill.classList.remove('hidden');
        this.salmonLabelPrefix.textContent = `🐟 ${snapshot.activeMultiplier}× SCORE`;
        this.salmonText.textContent = `${snapshot.multiplierTimer.toFixed(1)}s`;
        this.salmonBar.style.width = `${clamp((snapshot.multiplierTimer / snapshot.multiplierMax) * 100, 0, 100)}%`;
      } else {
        this.salmonPill.classList.add('hidden');
      }

      this.powerDock.classList.toggle('hidden', snapshot.state !== 'PLAYING');
      const slot2Unlocked = snapshot.powerProfile.slot2Unlocked;
      const activeSlotIdx: 0 | 1 = slot2Unlocked ? snapshot.activePowerIndex : 0;
      const activeSlotPower = snapshot.powerProfile.equippedLoadout[activeSlotIdx];
      const standbySlotPower = snapshot.powerProfile.equippedLoadout[activeSlotIdx === 0 ? 1 : 0];

      this.powerSwapBtn.classList.toggle('hidden', !slot2Unlocked);
      if (slot2Unlocked) {
        if (this.renderedSwapPowerId !== standbySlotPower) {
          this.renderedSwapPowerId = standbySlotPower;
          this.powerSwapIcon.innerHTML = renderPowerIcon(standbySlotPower, 'power-badge-swap');
        }
        const standbyDef = getPowerUpDef(standbySlotPower);
        this.powerSwapBtn.classList.toggle('is-zoomies', standbySlotPower === 'zoomies');
        this.powerSwapBtn.classList.toggle('is-bark', standbySlotPower === 'bark');
        this.powerSwapBtn.classList.toggle('is-bubble', standbySlotPower === 'bubble');
        this.powerSwapBtn.classList.toggle('is-slowmo', standbySlotPower === 'slowmo');
        this.powerSwapBtn.classList.toggle('is-glide', standbySlotPower === 'glide');
        this.powerSwapBtn.classList.toggle('is-burrow', standbySlotPower === 'burrow');
        this.powerSwapBtn.title = `Swap to ${standbyDef.name}`;
        this.powerSwapBtn.setAttribute('aria-label', `Swap to ${standbyDef.name}`);
      }

      const isZoomActive = snapshot.zoomiesTimer > 0;
      const isBarkActive = snapshot.barkTimer > 0;
      const isBubbleActive = snapshot.bubbleTimer > 0 && snapshot.bubbleHitsLeft > 0;
      const isSlowmoActive = snapshot.slowmoTimer > 0;
      const isGlideActive = snapshot.glideTimer > 0;
      const isBurrowActive = snapshot.burrowTimer > 0;
      const isAnySuperActive =
        isZoomActive ||
        isSuperMagnetActive ||
        isBarkActive ||
        isBubbleActive ||
        isSlowmoActive ||
        isGlideActive ||
        isBurrowActive;
      const displayDockPower: PowerUpId = isGlideActive ? 'glide' : activeSlotPower;
      const activeDef = getPowerUpDef(displayDockPower);
      const liveChargeMax = Math.max(
        1,
        snapshot.currentPowerChargeMax || snapshot.powerChargeMax || activeDef.chargeBones
      );
      const chargeState = getPowerChargeDisplay(
        snapshot.powerCharge,
        activeSlotPower,
        liveChargeMax
      );
      const isPowerReady = !isAnySuperActive && chargeState.ready;
      const powerPct = isZoomActive
        ? clamp((snapshot.zoomiesTimer / Math.max(0.01, snapshot.zoomiesMax)) * 100, 0, 100)
        : isBarkActive
          ? clamp((snapshot.barkTimer / Math.max(0.01, snapshot.barkMax)) * 100, 0, 100)
          : isBubbleActive
            ? clamp((snapshot.bubbleTimer / Math.max(0.01, snapshot.bubbleMax)) * 100, 0, 100)
            : isSlowmoActive
              ? clamp((snapshot.slowmoTimer / Math.max(0.01, snapshot.slowmoMax)) * 100, 0, 100)
              : isGlideActive
                ? clamp((snapshot.glideTimer / Math.max(0.01, snapshot.glideMax)) * 100, 0, 100)
                : isBurrowActive
                  ? clamp((snapshot.burrowTimer / Math.max(0.01, snapshot.burrowMax)) * 100, 0, 100)
                  : isSuperMagnetActive
                    ? clamp(
                        (snapshot.superMagnetTimer / Math.max(0.01, snapshot.superMagnetMax)) * 100,
                        0,
                        100
                      )
                    : chargeState.pct;

      this.powerActivateBtn.title = isGlideActive
        ? snapshot.glideHovering
          ? 'Tap or press F / Swipe Down to swoop down for treats'
          : 'Tap or press F / Swipe Up to fly back up'
        : `${activeDef.name} (${liveChargeMax} bones) — ${activeDef.desc}`;
      if (this.renderedDockPowerId !== displayDockPower) {
        this.renderedDockPowerId = displayDockPower;
        this.powerActivateIcon.innerHTML = renderPowerIcon(displayDockPower, 'power-badge-dock');
      }
      this.powerActivateLabel.textContent = isGlideActive
        ? snapshot.glideHovering
          ? 'FLYING'
          : 'GROUND'
        : activeDef.shortName;
      this.powerActivateFill.style.width = `${powerPct}%`;
      this.powerActivateBtn.classList.toggle('is-ready', isPowerReady);
      this.powerActivateBtn.classList.toggle('is-active', isAnySuperActive);
      this.powerActivateBtn.classList.toggle('is-glide-toggle', isGlideActive);
      this.powerActivateBtn.classList.toggle('is-zoomies', displayDockPower === 'zoomies');
      this.powerActivateBtn.classList.toggle('is-bark', displayDockPower === 'bark');
      this.powerActivateBtn.classList.toggle('is-bubble', displayDockPower === 'bubble');
      this.powerActivateBtn.classList.toggle('is-slowmo', displayDockPower === 'slowmo');
      this.powerActivateBtn.classList.toggle('is-glide', displayDockPower === 'glide');
      this.powerActivateBtn.classList.toggle('is-burrow', displayDockPower === 'burrow');
      this.powerActivateBtn.disabled =
        snapshot.headstartActive || !(isPowerReady || isGlideActive);
      const activeTimerIcon = isZoomActive
        ? '⚡'
        : isBarkActive
          ? '🔊'
          : isBubbleActive
            ? '🫧'
            : isSlowmoActive
              ? '⏱️'
              : isGlideActive
                ? '🪽'
                : isBurrowActive
                  ? '🐾'
                  : '🧲';
      const activeTimerSec = isZoomActive
        ? snapshot.zoomiesTimer
        : isBarkActive
          ? snapshot.barkTimer
          : isBubbleActive
            ? snapshot.bubbleTimer
            : isSlowmoActive
              ? snapshot.slowmoTimer
              : isGlideActive
                ? snapshot.glideTimer
                : isBurrowActive
                  ? snapshot.burrowTimer
                  : snapshot.superMagnetTimer;
      const sameAsRunning =
        (isZoomActive && activeSlotPower === 'zoomies') ||
        (isBarkActive && activeSlotPower === 'bark') ||
        (isBubbleActive && activeSlotPower === 'bubble') ||
        (isSlowmoActive && activeSlotPower === 'slowmo') ||
        (isGlideActive && activeSlotPower === 'glide') ||
        (isBurrowActive && activeSlotPower === 'burrow') ||
        (isSuperMagnetActive && activeSlotPower === 'magnet');
      this.powerActivateText.textContent = isGlideActive
        ? snapshot.glideHovering
          ? 'TAP DROP'
          : 'TAP FLY'
        : isAnySuperActive
          ? sameAsRunning
            ? `${activeTimerSec.toFixed(1)}s`
            : `${activeTimerIcon} ${activeTimerSec.toFixed(1)}s`
          : isPowerReady
            ? `${chargeState.current}/${chargeState.max} TAP!`
            : `🦴 ${chargeState.current}/${chargeState.max}`;
      this.powerKeyHint.classList.toggle('hidden', !(isPowerReady || isGlideActive));

      const showBattery = canUseInstantBattery({
        state: snapshot.state,
        batteryCount: snapshot.consumables.battery,
        powerCharge: snapshot.powerCharge,
        activePowerChargeGoal: liveChargeMax,
        isAnySuperpowerActive: isAnySuperActive || snapshot.headstartActive,
      });
      this.useBatteryBtn.classList.toggle('hidden', !showBattery);
      if (showBattery) {
        this.batteryCountBadge.textContent = `x${snapshot.consumables.battery}`;
      }

      const jp = snapshot.junctionPrompt;
      this.turnLeftBtn.classList.toggle('hidden', !(jp.active && jp.canLeft));
      this.turnRightBtn.classList.toggle('hidden', !(jp.active && jp.canRight));
      this.turnLeftBtn.classList.toggle('buffered', jp.bufferedTurn === -1);
      this.turnRightBtn.classList.toggle('buffered', jp.bufferedTurn === 1);
    }

    // Pause Modal
    const isPaused = snapshot.state === 'PAUSED';
    this.pauseModal.classList.toggle('hidden', !isPaused);
    if (isPaused) {
      this.pauseScoreVal.textContent = Math.floor(snapshot.score).toLocaleString();
      this.pauseBestVal.textContent = Math.floor(snapshot.bestScore).toLocaleString();
      this.pauseDistVal.textContent = `${Math.floor(snapshot.distance)}m`;
      this.pauseBonesVal.textContent = String(snapshot.bones);
      this.pauseChickenVal.textContent = String(snapshot.chickens);
      this.pauseSalmonVal.textContent = String(snapshot.salmon);
      this.pauseZoneLabel.textContent = snapshot.stageMilestoneLabel;
      this.pauseZoneDist.textContent = `${snapshot.nextMilestoneDist}m left`;
      this.pauseZoneFill.style.width = `${Math.round(snapshot.stageProgress * 100)}%`;
      this.renderRunSweepRow(snapshot);
      this.renderMissionsList(this.pauseMissionsList, snapshot.missions, 'pause');

      const musicPct = Math.round(snapshot.musicVolume * 100);
      const sfxPct = Math.round(snapshot.sfxVolume * 100);
      const musicEffectivelyOff = snapshot.muted || snapshot.musicMuted || musicPct === 0;
      const sfxEffectivelyOff = snapshot.muted || snapshot.sfxMuted || sfxPct === 0;

      this.pauseMusicBtn.textContent = musicEffectivelyOff ? '🔇' : '🎵';
      this.pauseMusicBtn.classList.toggle('is-off', musicEffectivelyOff);
      this.pauseMusicBtn.setAttribute('aria-pressed', String(!musicEffectivelyOff));
      this.pauseMusicRow.classList.toggle('is-muted', musicEffectivelyOff);
      this.pauseMusicRow.classList.toggle('is-master-muted', snapshot.muted);
      if (this.pauseMusicSlider.value !== String(musicPct)) {
        this.pauseMusicSlider.value = String(musicPct);
      }
      this.pauseMusicSlider.style.setProperty('--vol-pct', `${musicPct}%`);
      this.pauseMusicPct.textContent = `${musicPct}%`;

      this.pauseSfxBtn.textContent = sfxEffectivelyOff ? '🔇' : '🔊';
      this.pauseSfxBtn.classList.toggle('is-off', sfxEffectivelyOff);
      this.pauseSfxBtn.setAttribute('aria-pressed', String(!sfxEffectivelyOff));
      this.pauseSfxRow.classList.toggle('is-muted', sfxEffectivelyOff);
      this.pauseSfxRow.classList.toggle('is-master-muted', snapshot.muted);
      if (this.pauseSfxSlider.value !== String(sfxPct)) {
        this.pauseSfxSlider.value = String(sfxPct);
      }
      this.pauseSfxSlider.style.setProperty('--vol-pct', `${sfxPct}%`);
      this.pauseSfxPct.textContent = `${sfxPct}%`;
      this.pauseDevChip.classList.toggle('hidden', !snapshot.devTestMode);
    }

    // Unified 3-2-1 GO! Resume Countdown Overlay
    const showCountdown =
      snapshot.state === 'RESUME_COUNTDOWN' || snapshot.resumeCountdownGoFlash;
    this.resumeCountdownOverlay.classList.toggle('hidden', !showCountdown);
    if (showCountdown) {
      const isGo = snapshot.resumeCountdownGoFlash;
      const text = isGo ? 'GO!' : String(snapshot.resumeCountdownNum);
      const kicker = isGo
        ? ''
        : snapshot.resumeCountdownMode === 'continue'
          ? 'SHAKE IT OFF!'
          : snapshot.resumeCountdownMode === 'minigame'
            ? 'OUT OF THE TUNNEL!'
            : 'GET READY!';
      this.resumeCountdownKicker.textContent = kicker;
      this.resumeCountdownKicker.classList.toggle('hidden', !kicker);
      this.resumeCountdownOverlay.classList.toggle('is-go', isGo);
      this.resumeCountdownOverlay.classList.toggle(
        'is-continue',
        !isGo && snapshot.resumeCountdownMode === 'continue'
      );
      this.resumeCountdownOverlay.classList.toggle(
        'is-minigame',
        !isGo && snapshot.resumeCountdownMode === 'minigame'
      );
      if (this.lastResumeCountdownText !== text) {
        this.lastResumeCountdownText = text;
        this.resumeCountdownNumEl.textContent = text;
        this.resumeCountdownNumEl.classList.remove('pop');
        void this.resumeCountdownNumEl.offsetWidth;
        this.resumeCountdownNumEl.classList.add('pop');
      }
    } else if (this.lastResumeCountdownText !== '') {
      this.lastResumeCountdownText = '';
    }

    // Continue Prompt Modal
    const isContinuePrompt = snapshot.state === 'CONTINUE_PROMPT';
    this.continueModal.classList.toggle('hidden', !isContinuePrompt);
    if (isContinuePrompt) {
      const pct = Math.max(
        0,
        Math.min(100, (snapshot.continueCountdown / Math.max(0.01, snapshot.continueCountdownMax)) * 100)
      );
      this.continueCountdownRing.style.setProperty('--cd-pct', `${pct.toFixed(1)}%`);
      const ceilSec = Math.max(0, Math.ceil(snapshot.continueCountdown));
      this.continueCountdownNum.textContent = String(ceilSec);
      this.continueCountdownRing.classList.toggle('is-urgent', snapshot.continueCountdown <= 2.2);

      this.continueAdBtn.disabled = !snapshot.canWatchAdContinue;
      this.continueAdBtn.textContent = snapshot.canWatchAdContinue
        ? '📺 WATCH AD — FREE!'
        : '📺 AD USED THIS RUN';

      const hasBiscuit = snapshot.consumables.biscuit > 0;
      this.continueBiscuitBtn.classList.toggle('hidden', !hasBiscuit);
      if (hasBiscuit) {
        this.continueBiscuitBtn.textContent = `🍪 USE BISCUIT (x${snapshot.consumables.biscuit})`;
      }

      const canAfford = snapshot.bank.bones >= snapshot.continueBoneCost;
      this.continueBonesBtn.disabled = !canAfford;
      this.continueBonesBtn.textContent = `🦴 CONTINUE (${snapshot.continueBoneCost} 🦴)`;
      this.continueBankNote.textContent = canAfford
        ? `Bank: ${snapshot.bank.bones.toLocaleString()} 🦴`
        : `Need ${snapshot.continueBoneCost - snapshot.bank.bones} more 🦴 (Bank: ${snapshot.bank.bones.toLocaleString()})`;
    }

    // ACME Mock Commercial Break Modal
    const isAdMock = snapshot.state === 'AD_MOCK';
    this.adMockModal.classList.toggle('hidden', !isAdMock);
    if (isAdMock) {
      this.adMockTaglineEl.textContent = snapshot.adMockTagline;
      const elapsedPct = Math.max(
        0,
        Math.min(100, ((snapshot.adMockDuration - snapshot.adMockTimer) / Math.max(0.01, snapshot.adMockDuration)) * 100)
      );
      this.adMockBarFill.style.width = `${elapsedPct.toFixed(1)}%`;
      const secsLeft = Math.max(1, Math.ceil(snapshot.adMockTimer));
      this.adMockStatusEl.textContent = `Resuming run in ${secsLeft}s...`;
    }

    // Game Over Modal
    const isGameOver = snapshot.state === 'GAMEOVER';
    const wasHidden = this.gameOverModal.classList.contains('hidden');
    this.gameOverModal.classList.toggle('hidden', !isGameOver);
    if (isGameOver && wasHidden) {
      const s = snapshot.stats;
      this.goHeadline.textContent = this.formatCaptureReason(s.captureReason);
      this.goScoreRollTarget = Math.max(0, Math.floor(s.score));
      this.goScoreRollElapsed = 0;
      this.goScoreRollActive = this.goScoreRollTarget > 0;
      this.goScore.textContent = this.goScoreRollActive ? '0' : this.goScoreRollTarget.toLocaleString();
      this.goBest.textContent = Math.floor(s.bestScore).toLocaleString();
      this.goDistance.textContent = `${Math.floor(s.distance)}m`;
      this.goBones.textContent = String(s.bones);
      this.goChickens.textContent = String(s.chickens);
      this.goSalmon.textContent = String(s.salmon);
      this.goBestBadge.classList.toggle('hidden', !s.isNewBest);
      if (s.isNewBest) {
        this.goBestBadge.classList.remove('is-bounce');
        void this.goBestBadge.offsetWidth;
        this.goBestBadge.classList.add('is-bounce');
      }

      this.renderGameOverMilestones(snapshot);

      if (snapshot.nextLockedStage) {
        const nextStage = snapshot.nextLockedStage;
        const pct = Math.min(
          100,
          Math.round((snapshot.bank.bones / Math.max(1, nextStage.costBones)) * 100)
        );
        this.goStageUnlock.classList.remove('hidden');
        this.goStageUnlock.classList.toggle('is-ready', nextStage.canAfford);
        this.goStageUnlock.innerHTML = nextStage.canAfford
          ? `<div class="nu-row"><span>✨ ${nextStage.icon} <b>${nextStage.name}</b></span><strong>READY TO UNLOCK!</strong></div>`
          : `<div class="nu-row"><span>${nextStage.icon} Unlock ${nextStage.shortName}: <b>${snapshot.bank.bones}/${nextStage.costBones} 🦴</b></span><strong>${pct}%</strong></div>
             <div class="nu-bar"><div class="nu-fill" style="width:${pct}%"></div></div>`;
      } else {
        this.goStageUnlock.classList.add('hidden');
        this.goStageUnlock.innerHTML = '';
      }

      if (snapshot.nextUnlock) {
        const nu = snapshot.nextUnlock;
        this.goNextUnlock.classList.remove('hidden');
        this.goNextUnlock.classList.toggle('is-ready', nu.ready);
        this.goNextUnlock.innerHTML = nu.ready
          ? `<div class="nu-row"><span>✨ ${nu.icon} <b>${nu.name}</b></span><strong>READY IN CLOSET!</strong></div>`
          : `<div class="nu-row"><span>Next: ${nu.icon} <b>${nu.name}</b></span><strong>${nu.summary}</strong></div>
             <div class="nu-bar"><div class="nu-fill" style="width:${nu.pct}%"></div></div>`;
      } else {
        this.goNextUnlock.classList.remove('hidden');
        this.goNextUnlock.classList.add('is-ready');
        this.goNextUnlock.innerHTML = `<div class="nu-row"><span>👑 <b>ALL ACCESSORIES UNLOCKED!</b></span></div>`;
      }
    } else if (isGameOver && this.goScoreRollActive) {
      this.goScoreRollElapsed += Math.max(0, dt);
      const rolled = computeGameOverRollScore(
        this.goScoreRollTarget,
        this.goScoreRollElapsed,
        GAMEOVER_SCORE_ROLL_SEC
      );
      this.goScore.textContent = rolled.toLocaleString();
      if (this.goScoreRollElapsed >= GAMEOVER_SCORE_ROLL_SEC) {
        this.goScoreRollActive = false;
        this.goScore.textContent = this.goScoreRollTarget.toLocaleString();
      }
    } else if (!isGameOver) {
      this.goScoreRollActive = false;
    }

    // Update projected 3D Comic Popups
    const projected = new THREE.Vector3();
    for (const slot of this.popupSlots) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.life) {
        slot.active = false;
        slot.el.classList.add('hidden');
        continue;
      }

      const progress = slot.age / slot.life;
      projected.copy(slot.worldPos);
      projected.y += progress * 1.45;
      projected.project(camera);

      if (projected.z > 1) {
        slot.el.classList.add('hidden');
        continue;
      }

      const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
      const rawSy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
      const inShowcaseOverlay =
        !this.dogsSelectOverlay.classList.contains('hidden') ||
        !this.wardrobeOverlay.classList.contains('hidden');
      const sy = clampPopupTopY(rawSy, inShowcaseOverlay ? 18 : 0);
      slot.el.classList.remove('hidden');
      slot.el.style.left = `${sx}px`;
      slot.el.style.top = `${sy}px`;
      slot.el.style.opacity = String(progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3);
      const pop = progress < 0.18 ? 0.6 + (progress / 0.18) * 0.6 : 1.2 - progress * 0.2;
      slot.el.style.transform = `translate(-50%, -50%) scale(${pop.toFixed(2)}) rotate(-4deg)`;
    }
  }

  private triggerBonePopPulse(el: HTMLElement): void {
    el.classList.remove('is-bone-pop');
    void el.offsetWidth;
    el.classList.add('is-bone-pop');
  }

  private renderMissionsList(
    container: HTMLDivElement,
    missions: ActiveMission[],
    slot: 'ready' | 'pause'
  ): void {
    const key = missions
      .map((m) => `${m.id}:${m.progress}:${m.completed ? 1 : 0}`)
      .join('|');
    if (slot === 'ready' && key === this.lastReadyMissionsKey) return;
    if (slot === 'pause' && key === this.lastPauseMissionsKey) return;

    if (slot === 'ready') this.lastReadyMissionsKey = key;
    else this.lastPauseMissionsKey = key;

    container.innerHTML = '';
    for (const m of missions) {
      const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
      const row = document.createElement('div');
      row.className = `mission-row${m.completed ? ' is-done' : ''}`;
      row.innerHTML = `
        <div class="mission-top">
          <span class="mission-title">${m.icon} ${m.title}</span>
          <span class="mission-reward${m.completed ? ' done-pill' : ''}">
            ${m.completed ? '✓ DONE' : formatMissionReward(m)}
          </span>
        </div>
        <div class="mission-bar-row">
          <div class="mission-track"><div class="mission-fill" style="width:${pct}%"></div></div>
          <span class="mission-count">${m.progress}/${m.target}</span>
        </div>
      `;
      container.appendChild(row);
    }
  }

  private renderRunSweepRow(snapshot: HudSnapshot): void {
    const key = `${snapshot.milestonesClearedThisRun}:${snapshot.stamps.grandSweepUnlocked ? 1 : 0}:${snapshot.activeMultiplier}`;
    if (key === this.lastSweepKey) return;
    this.lastSweepKey = key;

    const badges = [1, 2, 3]
      .map((idx) => {
        const cleared = snapshot.milestonesClearedThisRun >= idx;
        const meters = idx * 200;
        return `<span class="sweep-chip${cleared ? ' is-cleared' : ''}" title="Reach ${meters}m in stage">${cleared ? '⭐' : ''}${meters}m</span>`;
      })
      .join('');

    const multChip = snapshot.stamps.grandSweepUnlocked
      ? `<span class="sweep-mult-chip" title="Stage Master Perk Active">✨ ${snapshot.activeMultiplier}×</span>`
      : '';

    this.pauseSweepRow.innerHTML = `<span class="sweep-label">STAGE STREAK</span><div class="sweep-chips">${badges}${multChip}</div>`;
  }

  private renderGameOverMilestones(snapshot: HudSnapshot): void {
    const chips: string[] = [];
    const doneGoals = snapshot.missions.filter((m) => m.completedThisRun);
    if (doneGoals.length > 0) {
      chips.push(
        `<span class="go-milestone-pill goals">🎯 ${doneGoals.length} Goal${doneGoals.length > 1 ? 's' : ''} Completed!</span>`
      );
    }
    if (snapshot.newStampsThisRun.length > 0) {
      chips.push(
        `<span class="go-milestone-pill stamps">🏅 ${snapshot.newStampsThisRun.length} New Stage Stamp${snapshot.newStampsThisRun.length > 1 ? 's' : ''}!</span>`
      );
    }
    if (snapshot.unlockedGrandSweepThisRun) {
      chips.push(
        `<span class="go-milestone-pill sweep">👑 STAGE MASTER UNLOCKED! (+1× & Trail)</span>`
      );
    }

    if (chips.length === 0) {
      this.goMilestones.classList.add('hidden');
      this.goMilestones.innerHTML = '';
    } else {
      this.goMilestones.classList.remove('hidden');
      this.goMilestones.innerHTML = chips.join('');
    }
  }

  private renderDogsSelect(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const roster = snapshot.dogRoster;
    const previewId = snapshot.previewBreedId ?? roster.equipped;
    const renderKey = `${previewId}:${bank.bones}:${roster.equipped}:${roster.unlocked.join(',')}:${snapshot.devTestMode ? 1 : 0}:${snapshot.purchasedStoreSkus.join(',')}`;
    if (renderKey === this.lastDogsSelectKey) return;
    this.lastDogsSelectKey = renderKey;

    const idx = Math.max(
      0,
      DOG_BREEDS.findIndex((d) => d.id === previewId)
    );
    const dog = DOG_BREEDS[idx];
    const unlocked = roster.unlocked.includes(dog.id);
    const equipped = roster.equipped === dog.id;
    const affordable = dog.costBones <= 0 || bank.bones >= dog.costBones;

    this.dogsWalletBones.textContent = bank.bones.toLocaleString();
    this.dogsCounterEl.textContent = `${idx + 1} / ${DOG_BREEDS.length}`;
    this.dogsNameEl.textContent = dog.name.toUpperCase();
    this.dogsBreedSubEl.textContent = dog.breedLabel;
    this.dogsEmoteBtn.textContent = `🎬 ${dog.emoteLabel}`;
    this.dogsFlavorEl.textContent = dog.flavor;

    this.dogsCarouselDots.className = 'dogs-portrait-strip';
    this.dogsCarouselDots.innerHTML = '';
    for (const d of DOG_BREEDS) {
      const isCurrent = d.id === dog.id;
      const isOwned = roster.unlocked.includes(d.id);
      const isEquipped = roster.equipped === d.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dog-portrait-btn${isCurrent ? ' is-active' : ''}${isEquipped ? ' is-equipped' : ''}${isOwned ? ' is-owned' : ' is-locked'}`;
      btn.dataset.dogId = d.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isCurrent));
      btn.setAttribute('aria-label', `${d.name} (${d.breedLabel})`);
      const cornerBadge = isEquipped
        ? `<span class="dog-portrait-badge is-check" aria-hidden="true">✓</span>`
        : !isOwned
          ? `<span class="dog-portrait-badge is-lock" aria-hidden="true">🔒</span>`
          : '';
      btn.innerHTML = `${renderDogIcon(d.id, 'dog-badge-strip')}${cornerBadge}`;
      btn.addEventListener('click', () => this.callbacks.onPreviewDogBreed(d.id));
      this.dogsCarouselDots.appendChild(btn);
    }

    this.dogsActionsRow.innerHTML = '';
    if (equipped) {
      const eqBtn = document.createElement('button');
      eqBtn.type = 'button';
      eqBtn.id = 'btn-dog-action';
      eqBtn.className = 'ci-btn equipped dog-select-main-btn';
      eqBtn.textContent = '✓ EQUIPPED';
      eqBtn.disabled = true;

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.id = 'btn-dogs-done';
      doneBtn.className = 'comic-btn primary dog-select-run-btn';
      doneBtn.textContent = "LET'S RUN!";
      doneBtn.addEventListener('click', () => this.closeAllModals());

      this.dogsActionsRow.append(eqBtn, doneBtn);
    } else if (unlocked) {
      const equipBtn = document.createElement('button');
      equipBtn.type = 'button';
      equipBtn.id = 'btn-dog-action';
      equipBtn.dataset.dogId = dog.id;
      equipBtn.className = 'ci-btn equip dog-select-main-btn';
      equipBtn.textContent = `EQUIP ${dog.name.toUpperCase()}`;
      equipBtn.addEventListener('click', () => this.callbacks.onEquipDogBreed(dog.id));
      this.dogsActionsRow.appendChild(equipBtn);
    } else {
      const unlockBtn = document.createElement('button');
      unlockBtn.type = 'button';
      unlockBtn.id = 'btn-dog-action';
      unlockBtn.dataset.dogId = dog.id;
      unlockBtn.className = `ci-btn ${affordable ? 'buy' : 'locked'} dog-select-main-btn`;
      unlockBtn.textContent = `UNLOCK ${dog.costBones.toLocaleString()} 🦴`;
      unlockBtn.disabled = !affordable;
      unlockBtn.addEventListener('click', () => this.callbacks.onUnlockDogBreed(dog.id, false));
      this.dogsActionsRow.appendChild(unlockBtn);

      const storeDog = getDogStoreProduct(dog.id);
      if (storeDog) {
        const usdBtn = document.createElement('button');
        usdBtn.type = 'button';
        usdBtn.id = 'btn-dog-buy-usd';
        usdBtn.dataset.storeSku = storeDog.sku;
        usdBtn.className = 'store-inline-usd-btn dog-select-usd-btn';
        usdBtn.textContent = snapshot.devTestMode
          ? `${storeDog.priceLabel} · TEST`
          : `UNLOCK ${storeDog.priceLabel}`;
        usdBtn.addEventListener('click', () => {
          void this.handleStorePurchaseClick(storeDog.sku, storeDog.name, storeDog.priceLabel);
        });
        this.dogsActionsRow.appendChild(usdBtn);
      }

      if (snapshot.devTestMode) {
        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.id = 'btn-dog-test';
        testBtn.dataset.dogId = dog.id;
        testBtn.className = 'stage-test-btn dog-select-test-btn';
        testBtn.textContent = '⚡ TEST';
        testBtn.addEventListener('click', () => this.callbacks.onUnlockDogBreed(dog.id, true));
        this.dogsActionsRow.appendChild(testBtn);
      }
    }
  }

  private renderWardrobeOverlay(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const roster = snapshot.dogRoster;
    const previewId = snapshot.previewAccessoryId ?? bank.equipped;
    const previewSkinId = snapshot.previewSkinId ?? roster.equippedSkin;
    const runPreview = snapshot.wardrobeRunPreview;
    const camView = snapshot.wardrobeCameraView;
    const tab = this.activeWardrobeTab;
    const renderKey = `${tab}:${previewId}:${previewSkinId}:${runPreview ? 1 : 0}:${camView}:${bank.bones}:${bank.chickens}:${bank.salmon}:${bank.equipped}:${bank.unlocked.join(',')}:${roster.equippedSkin}:${roster.unlockedSkins.join(',')}:${snapshot.devTestMode ? 1 : 0}`;
    if (renderKey === this.lastWardrobeKey) return;
    this.lastWardrobeKey = renderKey;

    this.wardrobeWallet.innerHTML = `
      <span class="wallet-chip">🦴 <b>${bank.bones.toLocaleString()}</b></span>
      <span class="wallet-chip">🍗 <b>${bank.chickens}</b></span>
      <span class="wallet-chip">🐟 <b>${bank.salmon}</b></span>
    `;

    this.wardrobeTabSkinsBtn.classList.toggle('is-active', tab === 'skins');
    this.wardrobeTabSkinsBtn.setAttribute('aria-selected', String(tab === 'skins'));
    this.wardrobeTabHatsBtn.classList.toggle('is-active', tab === 'hats');
    this.wardrobeTabHatsBtn.setAttribute('aria-selected', String(tab === 'hats'));

    this.wardrobeRunPreviewBtn.classList.toggle('is-active', runPreview);
    this.wardrobeRunPreviewBtn.setAttribute('aria-pressed', String(runPreview));
    this.wardrobeRunPreviewBtn.textContent = runPreview ? '⏸ STOP RUN' : '🏃 RUN PREVIEW';

    const isBack = camView === 'back';
    this.wardrobeCamViewBtn.classList.toggle('is-active', isBack);
    this.wardrobeCamViewBtn.setAttribute('aria-pressed', String(isBack));
    this.wardrobeCamViewBtn.textContent = isBack ? '🔄 FRONT VIEW' : '🔄 BACK VIEW';

    this.wardrobeHatStrip.innerHTML = '';
    this.wardrobeActionRow.innerHTML = '';

    if (tab === 'skins') {
      for (const skin of DOG_SKINS) {
        const isSelected = skin.id === previewSkinId;
        const isOwned = roster.unlockedSkins.includes(skin.id);
        const isEquipped = roster.equippedSkin === skin.id;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `wardrobe-hat-btn${isSelected ? ' is-active' : ''}${isEquipped ? ' is-equipped' : ''}${isOwned ? ' is-owned' : ' is-locked'}`;
        btn.dataset.skinId = skin.id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(isSelected));
        btn.setAttribute('aria-label', `${skin.name}${isEquipped ? ' (Equipped)' : isOwned ? '' : ' (Locked)'}`);
        const badge = isEquipped
          ? `<span class="wardrobe-hat-badge is-check" aria-hidden="true">✓</span>`
          : !isOwned
            ? `<span class="wardrobe-hat-badge is-lock" aria-hidden="true">🔒</span>`
            : '';
        btn.innerHTML = `${renderWardrobeSkinIcon(skin.id)}${badge}`;
        btn.addEventListener('click', () => this.callbacks.onPreviewDogSkin(skin.id));
        this.wardrobeHatStrip.appendChild(btn);
      }

      const activeSkin = getDogSkinDef(previewSkinId);
      const unlocked = roster.unlockedSkins.includes(activeSkin.id);
      const equipped = roster.equippedSkin === activeSkin.id;
      const affordable = activeSkin.costBones <= 0 || bank.bones >= activeSkin.costBones;

      this.wardrobeItemName.textContent = activeSkin.name;
      this.wardrobeItemDesc.textContent = activeSkin.desc;
      if (equipped) {
        this.wardrobeItemCost.textContent = '✓ WORN';
        this.wardrobeItemCost.className = 'wardrobe-item-cost is-worn';
      } else if (unlocked) {
        this.wardrobeItemCost.textContent = 'OWNED';
        this.wardrobeItemCost.className = 'wardrobe-item-cost is-owned';
      } else {
        this.wardrobeItemCost.textContent = `${activeSkin.costBones.toLocaleString()} 🦴`;
        this.wardrobeItemCost.className = `wardrobe-item-cost${affordable ? ' is-ready' : ' is-locked'}`;
      }

      if (equipped) {
        const eqBtn = document.createElement('button');
        eqBtn.type = 'button';
        eqBtn.id = 'btn-wardrobe-action';
        eqBtn.className = 'ci-btn equipped wardrobe-main-btn';
        eqBtn.textContent = '✓ EQUIPPED';
        eqBtn.disabled = true;

        const doneBtn = document.createElement('button');
        doneBtn.type = 'button';
        doneBtn.id = 'btn-wardrobe-run';
        doneBtn.className = 'comic-btn primary wardrobe-run-btn';
        doneBtn.textContent = "LET'S RUN!";
        doneBtn.addEventListener('click', () => this.closeAllModals());

        this.wardrobeActionRow.append(eqBtn, doneBtn);
      } else if (unlocked) {
        const equipBtn = document.createElement('button');
        equipBtn.type = 'button';
        equipBtn.id = 'btn-wardrobe-action';
        equipBtn.dataset.skinId = activeSkin.id;
        equipBtn.className = 'ci-btn equip wardrobe-main-btn';
        equipBtn.textContent = 'EQUIP!';
        equipBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipDogSkin(activeSkin.id, false));
        this.wardrobeActionRow.appendChild(equipBtn);
      } else {
        const unlockBtn = document.createElement('button');
        unlockBtn.type = 'button';
        unlockBtn.id = 'btn-wardrobe-action';
        unlockBtn.dataset.skinId = activeSkin.id;
        unlockBtn.className = `ci-btn ${affordable ? 'buy' : 'locked'} wardrobe-main-btn`;
        unlockBtn.textContent = `UNLOCK ${activeSkin.costBones.toLocaleString()} 🦴`;
        unlockBtn.disabled = !affordable;
        unlockBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipDogSkin(activeSkin.id, false));
        this.wardrobeActionRow.appendChild(unlockBtn);

        const storeSkin = getSkinStoreProduct(activeSkin.id);
        if (storeSkin) {
          const usdBtn = document.createElement('button');
          usdBtn.type = 'button';
          usdBtn.id = 'btn-skin-buy-usd';
          usdBtn.dataset.storeSku = storeSkin.sku;
          usdBtn.className = 'store-inline-usd-btn wardrobe-usd-btn';
          usdBtn.textContent = snapshot.devTestMode
            ? `${storeSkin.priceLabel} · TEST`
            : `UNLOCK ${storeSkin.priceLabel}`;
          usdBtn.addEventListener('click', () => {
            void this.handleStorePurchaseClick(storeSkin.sku, storeSkin.name, storeSkin.priceLabel);
          });
          this.wardrobeActionRow.appendChild(usdBtn);
        }

        if (snapshot.devTestMode && activeSkin.allowTestUnlock) {
          const testBtn = document.createElement('button');
          testBtn.type = 'button';
          testBtn.id = 'btn-wardrobe-test';
          testBtn.dataset.skinId = activeSkin.id;
          testBtn.className = 'stage-test-btn wardrobe-test-btn';
          testBtn.textContent = '⚡ TEST';
          testBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipDogSkin(activeSkin.id, true));
          this.wardrobeActionRow.appendChild(testBtn);
        }
      }
      return;
    }

    for (const acc of ACCESSORIES) {
      const isSelected = acc.id === previewId;
      const isOwned = bank.unlocked.includes(acc.id);
      const isEquipped = bank.equipped === acc.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wardrobe-hat-btn${isSelected ? ' is-active' : ''}${isEquipped ? ' is-equipped' : ''}${isOwned ? ' is-owned' : ' is-locked'}`;
      btn.dataset.accId = acc.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.setAttribute('aria-label', `${acc.name}${isEquipped ? ' (Equipped)' : isOwned ? '' : ' (Locked)'}`);
      const badge = isEquipped
        ? `<span class="wardrobe-hat-badge is-check" aria-hidden="true">✓</span>`
        : !isOwned
          ? `<span class="wardrobe-hat-badge is-lock" aria-hidden="true">🔒</span>`
          : '';
      btn.innerHTML = `${renderWardrobeIcon(acc.id)}${badge}`;
      btn.addEventListener('click', () => this.callbacks.onPreviewAccessory(acc.id));
      this.wardrobeHatStrip.appendChild(btn);
    }

    const activeAcc = getAccessoryDef(previewId);
    const unlocked = bank.unlocked.includes(activeAcc.id);
    const equipped = bank.equipped === activeAcc.id;
    const affordable =
      bank.bones >= activeAcc.costBones &&
      bank.chickens >= activeAcc.costChickens &&
      bank.salmon >= activeAcc.costSalmon;

    this.wardrobeItemName.textContent = activeAcc.name;
    this.wardrobeItemDesc.textContent = activeAcc.desc;
    if (equipped) {
      this.wardrobeItemCost.textContent = '✓ WORN';
      this.wardrobeItemCost.className = 'wardrobe-item-cost is-worn';
    } else if (unlocked) {
      this.wardrobeItemCost.textContent = 'OWNED';
      this.wardrobeItemCost.className = 'wardrobe-item-cost is-owned';
    } else {
      this.wardrobeItemCost.textContent = this.formatCost(activeAcc);
      this.wardrobeItemCost.className = `wardrobe-item-cost${affordable ? ' is-ready' : ' is-locked'}`;
    }

    if (equipped) {
      const eqBtn = document.createElement('button');
      eqBtn.type = 'button';
      eqBtn.id = 'btn-wardrobe-action';
      eqBtn.className = 'ci-btn equipped wardrobe-main-btn';
      eqBtn.textContent = '✓ EQUIPPED';
      eqBtn.disabled = true;

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.id = 'btn-wardrobe-run';
      doneBtn.className = 'comic-btn primary wardrobe-run-btn';
      doneBtn.textContent = "LET'S RUN!";
      doneBtn.addEventListener('click', () => this.closeAllModals());

      this.wardrobeActionRow.append(eqBtn, doneBtn);
    } else if (unlocked) {
      const equipBtn = document.createElement('button');
      equipBtn.type = 'button';
      equipBtn.id = 'btn-wardrobe-action';
      equipBtn.dataset.accId = activeAcc.id;
      equipBtn.className = 'ci-btn equip wardrobe-main-btn';
      equipBtn.textContent = 'EQUIP!';
      equipBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipAccessory(activeAcc.id, false));
      this.wardrobeActionRow.appendChild(equipBtn);
    } else {
      const unlockBtn = document.createElement('button');
      unlockBtn.type = 'button';
      unlockBtn.id = 'btn-wardrobe-action';
      unlockBtn.dataset.accId = activeAcc.id;
      unlockBtn.className = `ci-btn ${affordable ? 'buy' : 'locked'} wardrobe-main-btn`;
      unlockBtn.textContent = `UNLOCK ${this.formatCost(activeAcc)}`;
      unlockBtn.disabled = !affordable;
      unlockBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipAccessory(activeAcc.id, false));
      this.wardrobeActionRow.appendChild(unlockBtn);

      if (snapshot.devTestMode && activeAcc.allowTestUnlock) {
        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.id = 'btn-wardrobe-test';
        testBtn.dataset.accId = activeAcc.id;
        testBtn.className = 'stage-test-btn wardrobe-test-btn';
        testBtn.textContent = '⚡ TEST';
        testBtn.addEventListener('click', () => this.callbacks.onUnlockOrEquipAccessory(activeAcc.id, true));
        this.wardrobeActionRow.appendChild(testBtn);
      }
    }
  }

  private renderStampCard(snapshot: HudSnapshot): void {
    const s = snapshot.stamps;
    const bank = snapshot.bank;
    const unlockedKey = snapshot.stageProfile.unlocked.join(',');
    const key = `${s.collected.join(',')}:${s.grandSweepUnlocked ? 1 : 0}:${s.bestZonesInOneRun}:${bank.bones}:${bank.chickens}:${bank.salmon}:${snapshot.missionsCompletedTotal}:${unlockedKey}`;
    if (key === this.lastStampsKey) return;
    this.lastStampsKey = key;

    this.stampsWallet.innerHTML = `
      <span class="wallet-chip">🦴 <b>${bank.bones}</b></span>
      <span class="wallet-chip">🍗 <b>${bank.chickens}</b></span>
      <span class="wallet-chip">🐟 <b>${bank.salmon}</b></span>
      <span class="wallet-chip">🎯 <b>${snapshot.missionsCompletedTotal}</b></span>
    `;

    this.stampsGrid.innerHTML = '';
    for (const slot of STAMP_CARD_SLOTS) {
      const isStamped = slot.available && s.collected.includes(slot.id as BiomeId);
      const isStageUnlocked =
        slot.available && snapshot.stageProfile.unlocked.includes(slot.id as StageId);
      const cell = document.createElement('div');
      cell.className = `stamp-slot${isStamped ? ' is-stamped' : ''}${!slot.available ? ' is-future' : ''}`;
      cell.style.setProperty('--stamp-accent', slot.color);

      const sealHtml = !slot.available
        ? `<div class="stamp-status future">🔒 COMING SOON</div>`
        : isStamped
          ? `<div class="stamp-seal">STAMPED!</div>`
          : !isStageUnlocked
            ? `<div class="stamp-status">🔒 Unlock ${slot.id === 'canyon' ? 'Canyon Stage' : slot.id === 'alley' ? 'Alley Stage' : slot.id === 'alps' ? 'Alps Stage' : 'Stage'}</div>`
            : `<div class="stamp-status">${slot.subtitle}</div>`;

      cell.innerHTML = `
        <div class="stamp-icon">${slot.icon}</div>
        <div class="stamp-name">${slot.name}</div>
        ${sealHtml}
      `;
      this.stampsGrid.appendChild(cell);
    }

    this.stampsSweepBox.className = `stamps-sweep-box${s.grandSweepUnlocked ? ' is-unlocked' : ''}`;
    this.stampsSweepBox.innerHTML = s.grandSweepUnlocked
      ? `
        <div class="sweep-box-head"><span>👑 STAGE MASTER!</span><b>${s.collected.length}/${PLAYABLE_BIOMES.length} STAGES</b></div>
        <div class="sweep-box-desc">Permanent Perks Active: <b>+1× Starting Treat &amp; Score Multiplier + Golden Trail</b>!</div>
      `
      : `
        <div class="sweep-box-head"><span>⚡ STAGE MASTER PERK</span><b>${s.collected.length}/${PLAYABLE_BIOMES.length} Stamps</b></div>
        <div class="sweep-box-desc">Stamp all stages (or clear 3 milestones in one run) to permanently unlock <b>+1× Treat Multiplier &amp; Golden Trail</b>!</div>
      `;
  }

  private renderStagesModal(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const prof = snapshot.stageProfile;
    const stamps = snapshot.stamps;
    const key = `${prof.unlocked.join(',')}:${prof.selected}:${bank.bones}:${bank.chickens}:${bank.salmon}:${stamps.collected.join(',')}:${snapshot.devTestMode ? 1 : 0}`;
    if (key === this.lastStagesKey) return;
    this.lastStagesKey = key;

    this.stagesWallet.innerHTML = `
      <span class="wallet-chip">🦴 <b>${bank.bones}</b></span>
      <span class="wallet-chip">🍗 <b>${bank.chickens}</b></span>
      <span class="wallet-chip">🐟 <b>${bank.salmon}</b></span>
    `;

    this.stagesGrid.innerHTML = '';
    const stages: readonly StageDef[] = STAGES;
    for (const stage of stages) {
      const isUnlocked = stage.available && prof.unlocked.includes(stage.id as StageId);
      const isSelected = isUnlocked && prof.selected === stage.id;
      const isStamped = stage.available && stamps.collected.includes(stage.id as BiomeId);
      const canAfford =
        bank.bones >= stage.costBones &&
        bank.chickens >= stage.costChickens &&
        bank.salmon >= stage.costSalmon;

      const card = document.createElement('div');
      card.className = `stage-card${isSelected ? ' is-selected' : ''}${stage.available && !isUnlocked ? ' is-locked' : ''}${!stage.available ? ' is-future' : ''}`;

      const stampBadge = isStamped ? `<span class="stage-stamp-pill">🏅 STAMPED</span>` : '';
      card.innerHTML = `
        <div class="stage-card-head">
          <span class="stage-icon">${stage.icon}</span>
          <div class="stage-meta">
            <div class="stage-title-row">
              <div class="stage-name">${stage.name}</div>
              ${stampBadge}
            </div>
            <div class="stage-desc">${stage.desc}</div>
          </div>
        </div>
      `;

      const actions = document.createElement('div');
      actions.className = 'stage-actions';

      if (!stage.available) {
        const soonBtn = document.createElement('button');
        soonBtn.type = 'button';
        soonBtn.className = 'ci-btn locked';
        soonBtn.textContent = '🔒 COMING SOON';
        soonBtn.disabled = true;
        actions.appendChild(soonBtn);
      } else if (isUnlocked) {
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.id = `btn-play-stage-${stage.id}`;
        playBtn.className = `ci-btn ${isSelected ? 'equipped' : 'equip'}`;
        playBtn.textContent = isSelected ? '✓ PLAYING' : 'PLAY STAGE';
        playBtn.disabled = isSelected;
        playBtn.addEventListener('click', () => {
          this.callbacks.onSelectStage(stage.id as StageId);
          this.closeAllModals();
        });
        actions.appendChild(playBtn);
      } else {
        const sId = stage.id as StageId;
        const pct = Math.min(100, Math.round((bank.bones / Math.max(1, stage.costBones)) * 100));
        const progress = document.createElement('div');
        progress.className = 'stage-progress-wrap';
        progress.innerHTML = `
          <div class="stage-progress-row">
            <span>Unlock Progress</span>
            <span>${Math.min(bank.bones, stage.costBones)}/${stage.costBones} 🦴</span>
          </div>
          <div class="stage-progress-bar">
            <div class="stage-progress-fill" style="width:${pct}%"></div>
          </div>
        `;
        card.appendChild(progress);

        const unlockBtn = document.createElement('button');
        unlockBtn.type = 'button';
        unlockBtn.id = `btn-unlock-${sId}-treats`;
        unlockBtn.className = `ci-btn ${canAfford ? 'buy' : 'locked'}`;
        unlockBtn.textContent = `UNLOCK ${stage.costBones} 🦴`;
        unlockBtn.disabled = !canAfford;
        unlockBtn.addEventListener('click', () => {
          this.callbacks.onUnlockStage(sId, false);
          this.closeAllModals();
        });
        actions.appendChild(unlockBtn);

        if (snapshot.devTestMode) {
          const testBtn = document.createElement('button');
          testBtn.type = 'button';
          testBtn.id = `btn-unlock-${sId}-test`;
          testBtn.className = 'stage-test-btn';
          testBtn.textContent = '⚡ UNLOCK NOW (TEST)';
          testBtn.addEventListener('click', () => {
            this.callbacks.onUnlockStage(sId, true);
            this.closeAllModals();
          });
          actions.appendChild(testBtn);
        }
      }

      card.appendChild(actions);
      this.stagesGrid.appendChild(card);
    }
  }

  private renderPowerModal(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const prof = snapshot.powerProfile;
    const cons = snapshot.consumables;
    if (!prof.slot2Unlocked && this.editingPowerSlot !== 0) {
      this.editingPowerSlot = 0;
    }

    const levelsKey = POWER_UPS.map((p) => prof.powerLevels[p.id] ?? 1).join(',');
    const consKey = `${cons.battery},${cons.headstart},${cons.biscuit}`;
    const key = `${this.activePowerModalTab}:${bank.bones}:${prof.slot2Unlocked ? 1 : 0}:${prof.equippedLoadout.join(',')}:${prof.unlockedPowers.join(',')}:${levelsKey}:${consKey}:${this.editingPowerSlot}:${snapshot.devTestMode ? 1 : 0}`;
    if (key === this.lastPowerModalKey) return;
    this.lastPowerModalKey = key;

    const isPacksTab = this.activePowerModalTab === 'packs';
    this.powerTabPowersBtn.classList.toggle('is-active', !isPacksTab);
    this.powerTabPowersBtn.setAttribute('aria-selected', String(!isPacksTab));
    this.powerTabPacksBtn.classList.toggle('is-active', isPacksTab);
    this.powerTabPacksBtn.setAttribute('aria-selected', String(isPacksTab));
    this.powerLoadoutSection.classList.toggle('hidden', isPacksTab);
    this.powerList.classList.toggle('hidden', isPacksTab);
    this.powerTierNote.classList.toggle('hidden', isPacksTab);
    this.boostPacksList.classList.toggle('hidden', !isPacksTab);

    this.powerWalletBones.innerHTML = `<span class="wallet-chip">🦴 <b>${bank.bones}</b></span>`;
    if (isPacksTab) {
      this.renderBoostPacksTab(snapshot);
      return;
    }
    this.powerLoadoutSlots.innerHTML = '';

    const slot1Def = getPowerUpDef(prof.equippedLoadout[0]);
    const slot1Btn = document.createElement('button');
    slot1Btn.type = 'button';
    slot1Btn.id = 'btn-loadout-slot-1';
    slot1Btn.className = `loadout-slot-chip${this.editingPowerSlot === 0 ? ' is-editing' : ''}${slot1Def.id === 'zoomies' ? ' is-zoomies' : slot1Def.id === 'bark' ? ' is-bark' : slot1Def.id === 'bubble' ? ' is-bubble' : slot1Def.id === 'slowmo' ? ' is-slowmo' : slot1Def.id === 'glide' ? ' is-glide' : slot1Def.id === 'burrow' ? ' is-burrow' : ''}`;
    slot1Btn.innerHTML = `
      <div class="slot-chip-top">
        <span class="slot-chip-tag">SLOT 1</span>
      </div>
      <div class="slot-chip-main">
        <span class="slot-chip-icon">${renderPowerIcon(slot1Def.id, 'power-badge-slot')}</span>
        <span class="slot-chip-name">${slot1Def.shortName}</span>
      </div>
    `;
    slot1Btn.addEventListener('click', () => {
      this.editingPowerSlot = 0;
      this.renderPowerModal(snapshot);
    });
    this.powerLoadoutSlots.appendChild(slot1Btn);

    if (prof.slot2Unlocked) {
      const slot2Def = getPowerUpDef(prof.equippedLoadout[1]);
      const slot2Btn = document.createElement('button');
      slot2Btn.type = 'button';
      slot2Btn.id = 'btn-loadout-slot-2';
      slot2Btn.className = `loadout-slot-chip${this.editingPowerSlot === 1 ? ' is-editing' : ''}${slot2Def.id === 'zoomies' ? ' is-zoomies' : slot2Def.id === 'bark' ? ' is-bark' : slot2Def.id === 'bubble' ? ' is-bubble' : slot2Def.id === 'slowmo' ? ' is-slowmo' : slot2Def.id === 'glide' ? ' is-glide' : slot2Def.id === 'burrow' ? ' is-burrow' : ''}`;
      slot2Btn.innerHTML = `
        <div class="slot-chip-top">
          <span class="slot-chip-tag">SLOT 2</span>
        </div>
        <div class="slot-chip-main">
          <span class="slot-chip-icon">${renderPowerIcon(slot2Def.id, 'power-badge-slot')}</span>
          <span class="slot-chip-name">${slot2Def.shortName}</span>
        </div>
      `;
      slot2Btn.addEventListener('click', () => {
        this.editingPowerSlot = 1;
        this.renderPowerModal(snapshot);
      });
      this.powerLoadoutSlots.appendChild(slot2Btn);
    } else {
      const canAffordSlot2 = bank.bones >= SLOT_2_UNLOCK_COST;
      const lockedBox = document.createElement('div');
      lockedBox.id = 'loadout-slot-2-locked';
      lockedBox.className = 'loadout-slot-locked';
      lockedBox.innerHTML = `
        <div class="slot-locked-head">🔒 SLOT 2</div>
        <div class="slot-locked-sub">Swap powers mid-run!</div>
      `;

      const unlockBonesBtn = document.createElement('button');
      unlockBonesBtn.type = 'button';
      unlockBonesBtn.id = 'btn-unlock-slot2-bones';
      unlockBonesBtn.className = `ci-btn slot-unlock-btn ${canAffordSlot2 ? 'buy' : 'locked'}`;
      unlockBonesBtn.textContent = `${SLOT_2_UNLOCK_COST} 🦴 UNLOCK`;
      unlockBonesBtn.disabled = !canAffordSlot2;
      unlockBonesBtn.addEventListener('click', () => {
        this.editingPowerSlot = 1;
        this.lastPowerModalKey = '';
        this.callbacks.onUnlockSlot2(false);
      });
      lockedBox.appendChild(unlockBonesBtn);

      if (snapshot.devTestMode) {
        const testUnlockBtn = document.createElement('button');
        testUnlockBtn.type = 'button';
        testUnlockBtn.id = 'btn-unlock-slot2-test';
        testUnlockBtn.className = 'stage-test-btn slot-test-btn';
        testUnlockBtn.textContent = '⚡ UNLOCK NOW (TEST)';
        testUnlockBtn.addEventListener('click', () => {
          this.editingPowerSlot = 1;
          this.lastPowerModalKey = '';
          this.callbacks.onUnlockSlot2(true);
        });
        lockedBox.appendChild(testUnlockBtn);
      }
      this.powerLoadoutSlots.appendChild(lockedBox);
    }

    this.powerList.innerHTML = '';
    for (const def of POWER_UPS) {
      const isPowerUnlocked = prof.unlockedPowers.includes(def.id);
      const inSlot1 = prof.equippedLoadout[0] === def.id;
      const inSlot2 = prof.slot2Unlocked && prof.equippedLoadout[1] === def.id;
      const isEquippedEditingSlot = this.editingPowerSlot === 0 ? inSlot1 : inSlot2;
      const isEquippedOtherSlot =
        (inSlot1 && this.editingPowerSlot !== 0) || (inSlot2 && this.editingPowerSlot !== 1);
      const slotBadge = inSlot1
        ? '<span class="power-slot-badge slot-1">SLOT 1</span>'
        : inSlot2
          ? '<span class="power-slot-badge slot-2">SLOT 2</span>'
          : '';

      if (isPowerUnlocked) {
        const level = Math.max(1, Math.min(POWER_MAX_LEVEL, prof.powerLevels[def.id] ?? 1));
        const isMax = level >= POWER_MAX_LEVEL;
        const stats = getPowerStatsForLevel(def.id, level);
        const upgradeCost = getPowerUpgradeCost(level);
        const canAffordUpgrade = upgradeCost !== null && bank.bones >= upgradeCost;
        const liveDesc = this.formatLivePowerDesc(def, stats, level);
        const pillExtra = def.id === 'bubble' && stats.maxHits >= 3 ? ' • 3 HITS' : '';
        const pipsHtml = Array.from({ length: POWER_MAX_LEVEL }, (_, idx) => {
          const filled = idx < level;
          return `<span class="power-pip${filled ? ' is-filled' : ''}${isMax ? ' is-max' : ''}"></span>`;
        }).join('');

        const card = document.createElement('div');
        card.setAttribute('role', 'button');
        card.tabIndex = 0;
        card.className = `picker-option power-card${isEquippedEditingSlot ? ' is-active' : ''}${isEquippedOtherSlot ? ' is-equipped-other' : ''}${isMax ? ' is-maxed' : ''}`;
        card.dataset.power = def.id;
        card.innerHTML = `
          <span class="po-icon po-icon-badge">${renderPowerIcon(def.id, 'power-badge-modal')}</span>
          <div class="po-body">
            <div class="po-head">
              <div class="power-name-group">
                <span class="po-name">${def.name}</span>
                ${slotBadge}
              </div>
              <span class="po-pill">🦴 ${def.chargeBones} • ${stats.duration.toFixed(1)}s${pillExtra}</span>
            </div>
            <div class="power-level-row">
              <div class="power-pips" aria-label="Level ${level} of ${POWER_MAX_LEVEL}">${pipsHtml}</div>
              <span class="power-level-tag${isMax ? ' is-max' : ''}">${isMax ? '★ MAX' : `LV ${level}/${POWER_MAX_LEVEL}`}</span>
            </div>
            <div class="po-desc">${liveDesc}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          this.callbacks.onEquipPowerSlot(this.editingPowerSlot, def.id);
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.callbacks.onEquipPowerSlot(this.editingPowerSlot, def.id);
          }
        });

        const strip = document.createElement('div');
        strip.className = 'power-upgrade-strip';
        if (isMax || upgradeCost === null) {
          const maxedBadge = document.createElement('span');
          maxedBadge.className = 'power-max-badge';
          maxedBadge.textContent = '★ MAXED OUT!';
          strip.appendChild(maxedBadge);
        } else {
          const preview = document.createElement('span');
          preview.className = 'power-next-preview';
          preview.textContent = this.formatPowerNextPreview(def.id, level + 1);

          const upgBtn = document.createElement('button');
          upgBtn.type = 'button';
          upgBtn.id = `btn-upgrade-power-${def.id}`;
          upgBtn.className = `power-upgrade-btn ${canAffordUpgrade ? 'can-buy' : 'is-disabled'}`;
          upgBtn.disabled = !canAffordUpgrade;
          upgBtn.textContent = `⬆ LV ${level + 1} · ${upgradeCost} 🦴`;
          upgBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.lastPowerModalKey = '';
            this.callbacks.onUpgradePower(def.id);
          });
          upgBtn.addEventListener('keydown', (e) => {
            e.stopPropagation();
          });

          strip.append(preview, upgBtn);
        }
        card.querySelector('.po-body')!.appendChild(strip);
        this.powerList.appendChild(card);
      } else {
        const cost = Math.max(0, def.unlockCost ?? 0);
        const canAffordPower = bank.bones >= cost;
        const card = document.createElement('div');
        card.className = 'picker-option power-card is-locked';
        card.dataset.power = def.id;
        card.innerHTML = `
          <span class="po-icon po-icon-badge">${renderPowerIcon(def.id, 'power-badge-modal')}</span>
          <div class="po-body">
            <div class="po-head">
              <div class="power-name-group">
                <span class="po-name">${def.name}</span>
                <span class="power-slot-badge locked">🔒 LOCKED</span>
              </div>
              <span class="po-pill">🦴 ${def.chargeBones} • ${def.duration.toFixed(1)}s</span>
            </div>
            <div class="po-desc">${def.desc}</div>
          </div>
        `;
        const actions = document.createElement('div');
        actions.className = 'power-unlock-actions';

        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.id = `btn-unlock-power-${def.id}-bones`;
        buyBtn.className = `ci-btn ${canAffordPower ? 'buy' : 'locked'}`;
        buyBtn.textContent = `${cost} 🦴 UNLOCK`;
        buyBtn.disabled = !canAffordPower;
        buyBtn.addEventListener('click', () => {
          this.lastPowerModalKey = '';
          this.callbacks.onUnlockPower(def.id, false);
        });
        actions.appendChild(buyBtn);

        if (snapshot.devTestMode) {
          const testBtn = document.createElement('button');
          testBtn.type = 'button';
          testBtn.id = `btn-unlock-power-${def.id}-test`;
          testBtn.className = 'stage-test-btn slot-test-btn';
          testBtn.textContent = '⚡ UNLOCK NOW (TEST)';
          testBtn.addEventListener('click', () => {
            this.lastPowerModalKey = '';
            this.callbacks.onUnlockPower(def.id, true);
          });
          actions.appendChild(testBtn);
        }
        card.querySelector('.po-body')!.appendChild(actions);
        this.powerList.appendChild(card);
      }
    }
  }

  private renderBoostPacksTab(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const cons = snapshot.consumables;
    this.boostPacksList.innerHTML = '';

    for (const def of CONSUMABLE_DEFS) {
      const owned = Math.max(0, Math.floor(cons[def.id] ?? 0));
      const card = document.createElement('div');
      card.className = 'picker-option boost-pack-card';
      card.dataset.consumable = def.id;
      card.style.setProperty('--pack-accent', def.accentColor);

      const topRow = document.createElement('div');
      topRow.className = 'pack-top-row';
      topRow.innerHTML = `
        <span class="pack-icon-badge" aria-hidden="true">${def.icon}</span>
        <div class="pack-copy">
          <div class="pack-head">
            <span class="po-name">${def.name}</span>
            <span class="pack-owned-pill" id="pack-owned-${def.id}">OWNED: ${owned}</span>
          </div>
          <div class="po-desc">${def.desc}</div>
        </div>
      `;

      const buyRow = document.createElement('div');
      buyRow.className = 'pack-buy-row';

      for (const pack of def.packs) {
        const canAfford = bank.bones >= pack.costBones;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `btn-buy-pack-${def.id}-${pack.qty}`;
        btn.className = `pack-buy-btn${canAfford ? ' can-buy' : ' is-disabled'}`;
        btn.disabled = !canAfford;
        const dealHtml = pack.badge
          ? `<span class="pack-deal-pill is-${pack.badge.toLowerCase()}">${pack.badge}</span>`
          : '';
        btn.innerHTML = `${dealHtml}<span class="pack-qty">${pack.qty}x · ${pack.costBones} 🦴</span>`;
        btn.addEventListener('click', () => {
          this.lastPowerModalKey = '';
          this.callbacks.onBuyConsumable(def.id, pack.qty);
        });
        buyRow.appendChild(btn);
      }

      const footerRow = document.createElement('div');
      footerRow.className = 'pack-footer-row';
      const note = document.createElement('span');
      note.className = 'pack-usage-note';
      note.textContent =
        def.id === 'battery'
          ? 'Tap ⚡ right of bar mid-run (or [B])'
          : def.id === 'biscuit'
            ? 'Usable on Save Totoro Continue'
            : 'Tap 🚀 pill at run start (or [H])';

      footerRow.appendChild(note);
      if (snapshot.devTestMode) {
        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.id = `btn-test-pack-${def.id}`;
        testBtn.className = 'stage-test-btn pack-test-btn';
        testBtn.textContent = '+3 TEST';
        testBtn.addEventListener('click', () => {
          this.lastPowerModalKey = '';
          this.callbacks.onGrantTestConsumable(def.id);
        });
        footerRow.appendChild(testBtn);
      }
      card.append(topRow, buyRow, footerRow);
      this.boostPacksList.appendChild(card);
    }
  }

  private renderStoreModal(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const roster = snapshot.dogRoster;
    const isBonesTab = this.activeStoreTab === 'bones';
    const activeBundles = getActiveStoreBundles(Date.now(), snapshot.purchasedStoreSkus);

    this.storeDevBadge.classList.toggle('hidden', !snapshot.devTestMode);
    this.storeTabBundlesBtn.classList.toggle('is-active', !isBonesTab);
    this.storeTabBundlesBtn.setAttribute('aria-selected', String(!isBonesTab));
    this.storeTabBonesBtn.classList.toggle('is-active', isBonesTab);
    this.storeTabBonesBtn.setAttribute('aria-selected', String(isBonesTab));
    this.storeBundlesList.classList.toggle('hidden', isBonesTab);
    this.storeBonesList.classList.toggle('hidden', !isBonesTab);

    this.storeWalletBones.innerHTML = `<span class="wallet-chip">🦴 <b>${bank.bones.toLocaleString()}</b></span>`;

    const key = [
      this.activeStoreTab,
      bank.bones,
      snapshot.devTestMode ? 1 : 0,
      snapshot.purchasedStoreSkus.join(','),
      roster.unlocked.join(','),
      roster.unlockedSkins.join(','),
      bank.unlocked.join(','),
      activeBundles.map((b) => b.sku).join(','),
    ].join(':');
    if (key === this.lastStoreModalKey) return;
    this.lastStoreModalKey = key;

    if (!isBonesTab) {
      this.storeBundlesList.innerHTML = '';
      if (activeBundles.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'store-empty-bundles';
        empty.innerHTML = `
          <div class="store-empty-icon" aria-hidden="true">🎉</div>
          <div class="store-empty-title">All Featured Bundles Collected!</div>
          <div class="store-empty-sub">Every one-time bundle in the shop is already yours. Stock up on extra bones anytime!</div>
        `;
        const switchBtn = document.createElement('button');
        switchBtn.type = 'button';
        switchBtn.className = 'comic-btn primary store-empty-btn';
        switchBtn.textContent = 'Check Bone Packs →';
        switchBtn.addEventListener('click', () => {
          this.activeStoreTab = 'bones';
          this.lastStoreModalKey = '';
          this.storeScrollBody.scrollTop = 0;
          if (this.lastHudSnapshot) this.renderStoreModal(this.lastHudSnapshot);
        });
        empty.appendChild(switchBtn);
        this.storeBundlesList.appendChild(empty);
        return;
      }

      for (const bundle of activeBundles) {
        const isStarter = bundle.category === 'starter';
        const isSeasonal = bundle.category === 'seasonal';
        const payout = computeBundlePayout(
          bundle,
          roster.unlocked,
          roster.unlockedSkins,
          bank.unlocked
        );

        const card = document.createElement('div');
        card.className = `store-bundle-card${isStarter ? ' is-starter' : ''}${isSeasonal ? ' is-seasonal' : ''}`;
        card.dataset.storeSku = bundle.sku;

        const ribbonText = isSeasonal ? '✨ LIMITED SEASONAL' : bundle.badge;
        const ribbonHtml = ribbonText
          ? `<div class="store-card-ribbon${isSeasonal ? ' is-seasonal' : isStarter ? ' is-starter' : ''}">${ribbonText}</div>`
          : '';

        const header = document.createElement('div');
        header.className = 'store-bundle-head';
        header.innerHTML = `
          ${ribbonHtml}
          <div class="store-bundle-title-row">
            <span class="store-bundle-icon" aria-hidden="true">${isStarter ? '🐾' : isSeasonal ? '✨' : '🎁'}</span>
            <div class="store-bundle-copy">
              <div class="store-bundle-name">${bundle.name}</div>
              <div class="store-bundle-sub">${bundle.subtitle}</div>
            </div>
          </div>
        `;
        card.appendChild(header);

        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'store-item-chips';
        for (const chip of this.buildBundleItemChips(bundle, snapshot)) {
          chipsWrap.appendChild(chip);
        }
        card.appendChild(chipsWrap);

        if (payout.duplicateBonusBones > 0) {
          const dupCallout = document.createElement('div');
          dupCallout.className = 'store-dup-callout';
          const shortNotes = payout.duplicateNotes.map((n) => n.replace(' Bonus Bones', ' Bonus 🦴'));
          dupCallout.textContent = `💰 ${shortNotes.join(' · ')}!`;
          card.appendChild(dupCallout);
        }

        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.id = `btn-store-buy-${bundle.sku}`;
        buyBtn.dataset.storeSku = bundle.sku;
        buyBtn.className = 'store-price-btn store-bundle-buy-btn';
        buyBtn.textContent = snapshot.devTestMode
          ? `${bundle.priceLabel} · TEST`
          : bundle.priceLabel;
        buyBtn.addEventListener('click', () => {
          void this.handleStorePurchaseClick(bundle.sku, bundle.name, bundle.priceLabel);
        });
        card.appendChild(buyBtn);

        this.storeBundlesList.appendChild(card);
      }
      return;
    }

    // 🦴 BONES TAB: 2-column grid + full-width 100,000 BEST VALUE Mega Chest
    this.storeBonesList.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'store-bones-grid';

    for (const pack of STORE_BONE_PACKS) {
      const isMega = pack.sku === 'bones_100000';
      const isPopular = pack.badge === 'POPULAR';
      const boneIcon =
        pack.bones >= 100000
          ? '👑'
          : pack.bones >= 45000
            ? '📦'
            : pack.bones >= 18000
              ? '🪣'
              : pack.bones >= 8000
                ? '🛍️'
                : '🦴';

      const card = document.createElement('div');
      card.className = `store-bone-card${isMega ? ' is-mega-chest' : ''}${isPopular ? ' is-popular' : ''}`;
      card.dataset.storeSku = pack.sku;

      const ribbonHtml = pack.badge
        ? `<div class="store-card-ribbon${isMega ? ' is-best' : ' is-popular'}">${pack.badge}</div>`
        : '';

      card.innerHTML = `
        ${ribbonHtml}
        <div class="store-bone-visual" aria-hidden="true">${boneIcon}</div>
        <div class="store-bone-meta">
          <div class="store-bone-amount">${pack.bones.toLocaleString()} 🦴</div>
          <div class="store-bone-name">${pack.name}</div>
        </div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.id = `btn-store-buy-${pack.sku}`;
      buyBtn.dataset.storeSku = pack.sku;
      buyBtn.className = 'store-price-btn store-bone-buy-btn';
      buyBtn.textContent = snapshot.devTestMode
        ? `${pack.priceLabel} · TEST`
        : pack.priceLabel;
      buyBtn.addEventListener('click', () => {
        void this.handleStorePurchaseClick(pack.sku, pack.name, pack.priceLabel);
      });
      card.appendChild(buyBtn);
      grid.appendChild(card);
    }

    this.storeBonesList.appendChild(grid);
  }

  private buildBundleItemChips(bundle: StoreBundleDef, snapshot: HudSnapshot): HTMLSpanElement[] {
    const chips: HTMLSpanElement[] = [];
    const makeChip = (label: string, owned = false): HTMLSpanElement => {
      const span = document.createElement('span');
      span.className = `store-item-chip${owned ? ' is-owned-chip' : ''}`;
      span.textContent = owned ? `✓ ${label}` : label;
      return span;
    };

    for (const breedId of bundle.items.dogBreeds ?? []) {
      const def = getDogBreedDef(breedId);
      chips.push(makeChip(`🐾 ${def.name}`, snapshot.dogRoster.unlocked.includes(breedId)));
    }
    for (const skinId of bundle.items.skins ?? []) {
      const def = getDogSkinDef(skinId);
      chips.push(makeChip(`🎨 ${def.name}`, snapshot.dogRoster.unlockedSkins.includes(skinId)));
    }
    for (const accId of bundle.items.accessories ?? []) {
      const def = getAccessoryDef(accId);
      chips.push(makeChip(`🎩 ${def.name}`, snapshot.bank.unlocked.includes(accId)));
    }
    if ((bundle.items.bones ?? 0) > 0) {
      chips.push(makeChip(`🦴 ${(bundle.items.bones ?? 0).toLocaleString()}`));
    }
    const cons = bundle.items.consumables;
    if (cons) {
      const b = cons.battery ?? 0;
      const h = cons.headstart ?? 0;
      const k = cons.biscuit ?? 0;
      if (b > 0 && b === h && h === k) {
        chips.push(makeChip(`🎒 ${b}× Each Boost`));
      } else {
        if (b > 0) chips.push(makeChip(`⚡ ${b}× Battery`));
        if (h > 0) chips.push(makeChip(`🚀 ${h}× Rocket`));
        if (k > 0) chips.push(makeChip(`🍪 ${k}× Biscuit`));
      }
    }
    return chips;
  }

  private formatPowerNextPreview(id: PowerUpId, nextLevel: number): string {
    const nextStats = getPowerStatsForLevel(id, nextLevel);
    const curStats = getPowerStatsForLevel(id, nextLevel - 1);
    if (id === 'magnet') {
      return `Next: ${nextStats.duration.toFixed(1)}s · wider pull`;
    }
    if (id === 'bubble' && nextStats.maxHits > curStats.maxHits) {
      return `Next: 3 HITS · ${nextStats.duration.toFixed(1)}s!`;
    }
    if (id === 'burrow' && nextStats.treasureBones > curStats.treasureBones) {
      return `Next: +${nextStats.treasureBones} 🦴/dig · ${nextStats.duration.toFixed(1)}s!`;
    }
    return `Next: ${nextStats.duration.toFixed(1)}s`;
  }

  private formatLivePowerDesc(def: PowerUpDef, stats: PowerLevelStats, level: number): string {
    let text = def.desc.replace(`${def.duration.toFixed(1)}s`, `${stats.duration.toFixed(1)}s`);
    if (def.id === 'bubble' && stats.maxHits >= 3) {
      text = text.replace('2-hit', `${stats.maxHits}-hit`);
    }
    if (def.id === 'burrow' && stats.treasureBones >= 4) {
      text = text.replace('golden 🦴', `+${stats.treasureBones} golden 🦴`);
    }
    if (def.id === 'magnet' && level > 1) {
      text = `${stats.duration.toFixed(1)}s wider vacuum pulls nearby bones, chickens & salmon!`;
    }
    return text;
  }

  private formatCost(acc: AccessoryDef): string {
    const parts: string[] = [];
    if (acc.costBones > 0) parts.push(`${acc.costBones} 🦴`);
    if (acc.costChickens > 0) parts.push(`${acc.costChickens} 🍗`);
    if (acc.costSalmon > 0) parts.push(`${acc.costSalmon} 🐟`);
    return parts.join(' + ');
  }

  private formatCaptureReason(reason: CaptureReason): string {
    switch (reason) {
      case 'anvil':
        return 'SQUASHED BY ACME ANVIL!';
      case 'piano':
        return 'SQUASHED BY GRAND PIANO!';
      case 'icicle':
        return 'FROZEN BY GIANT ICICLE!';
      case 'missed-turn':
        return 'SPLAT! PAINTED TUNNEL WALL!';
      case 'crash':
        return 'PINNED UNDER THE NET!';
      case 'wall':
        return 'BONK! DEAD END!';
      case 'net':
      default:
        return 'CAUGHT ON THE FLOOR!';
    }
  }
}
