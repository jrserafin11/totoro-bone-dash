import * as THREE from 'three';
import {
  ACCESSORIES,
  PACE_PRESETS,
  PLAYABLE_BIOMES,
  POWER_UPS,
  STAGES,
  STAMP_CARD_SLOTS,
  clamp,
} from '../game/config';
import { formatMissionReward } from '../game/Progression';
import type {
  AccessoryDef,
  AccessoryId,
  ActiveMission,
  BiomeId,
  CaptureReason,
  HudSnapshot,
  PaceMode,
  PowerUpId,
  StageDef,
  StageId,
} from '../game/types';

export interface HudCallbacks {
  onSelectPace: (pace: PaceMode) => void;
  onSelectPower: (power: PowerUpId) => void;
  onActivatePower: () => void;
  onSelectStage: (stage: StageId) => void;
  onUnlockStage: (stage: StageId, instantTest: boolean) => void;
  onSelectAccessory: (id: AccessoryId) => void;
  onRollMissions: () => void;
  onBoneTap: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onTurnLeft: () => void;
  onTurnRight: () => void;
  onQuickRestart: () => void;
  onBackToTitle: () => void;
}

interface PopupSlot {
  el: HTMLDivElement;
  active: boolean;
  age: number;
  life: number;
  worldPos: THREE.Vector3;
}

export class HUD {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private readonly readyLayer: HTMLDivElement;
  private readonly titleKicker: HTMLDivElement;
  private readonly boneCalloutBtn: HTMLButtonElement;
  private readonly closetBtn: HTMLButtonElement;
  private readonly closetNewBadge: HTMLSpanElement;
  private readonly stampsBtn: HTMLButtonElement;
  private readonly stampsCountBadge: HTMLSpanElement;
  private readonly readyMissionsList: HTMLDivElement;
  private readonly paceButtons = new Map<PaceMode, HTMLButtonElement>();
  private readonly powerButtons = new Map<PowerUpId, HTMLButtonElement>();
  private readonly stageButtons = new Map<StageId, HTMLButtonElement>();
  private latestStageUnlocked = new Set<StageId>(['park']);
  private readonly paceTagline: HTMLDivElement;

  private readonly closetModal: HTMLDivElement;
  private readonly closetWallet: HTMLDivElement;
  private readonly closetGrid: HTMLDivElement;
  private closetOpen = false;
  private lastClosetKey = '';

  private readonly stampsModal: HTMLDivElement;
  private readonly stampsWallet: HTMLDivElement;
  private readonly stampsGrid: HTMLDivElement;
  private readonly stampsSweepBox: HTMLDivElement;
  private stampsOpen = false;
  private lastStampsKey = '';

  private readonly stagesModal: HTMLDivElement;
  private readonly stagesWallet: HTMLDivElement;
  private readonly stagesGrid: HTMLDivElement;
  private stagesOpen = false;
  private lastStagesKey = '';

  private lastReadyMissionsKey = '';
  private lastPauseMissionsKey = '';
  private lastSweepKey = '';

  private readonly playingLayer: HTMLDivElement;
  private readonly scoreVal: HTMLSpanElement;
  private readonly bestVal: HTMLSpanElement;
  private readonly bonesVal: HTMLSpanElement;
  private readonly chickenVal: HTMLSpanElement;
  private readonly salmonVal: HTMLSpanElement;
  private readonly zoneLabel: HTMLSpanElement;
  private readonly zoneDist: HTMLSpanElement;
  private readonly zoneFill: HTMLDivElement;
  private readonly runSweepRow: HTMLDivElement;

  private readonly zoneBanner: HTMLDivElement;
  private readonly zoneBannerTitle: HTMLDivElement;
  private readonly zoneBannerSub: HTMLDivElement;

  private readonly missionToast: HTMLDivElement;
  private readonly missionToastTitle: HTMLDivElement;
  private readonly missionToastReward: HTMLDivElement;

  private readonly zoomiesPill: HTMLDivElement;
  private readonly zoomiesBar: HTMLDivElement;
  private readonly zoomiesText: HTMLSpanElement;
  private readonly magnetPill: HTMLDivElement;
  private readonly magnetBar: HTMLDivElement;
  private readonly magnetText: HTMLSpanElement;
  private readonly salmonPill: HTMLDivElement;
  private readonly salmonLabelPrefix: HTMLSpanElement;
  private readonly salmonBar: HTMLDivElement;
  private readonly salmonText: HTMLSpanElement;
  private readonly dangerBanner: HTMLDivElement;

  private readonly powerDock: HTMLDivElement;
  private readonly powerMiniButtons = new Map<PowerUpId, HTMLButtonElement>();
  private readonly powerActivateBtn: HTMLButtonElement;
  private readonly powerActivateFill: HTMLDivElement;
  private readonly powerActivateIcon: HTMLSpanElement;
  private readonly powerActivateLabel: HTMLSpanElement;
  private readonly powerActivateState: HTMLSpanElement;

  private readonly turnLeftBtn: HTMLButtonElement;
  private readonly turnRightBtn: HTMLButtonElement;

  private readonly muteBtn: HTMLButtonElement;
  private readonly pauseBtn: HTMLButtonElement;

  private readonly pauseModal: HTMLDivElement;
  private readonly pauseMissionsList: HTMLDivElement;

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

    topRightBar.append(this.muteBtn, this.pauseBtn);
    this.root.appendChild(topRightBar);

    // READY LAYER
    this.readyLayer = document.createElement('div');
    this.readyLayer.className = 'hud-layer ready-layer';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'ready-title-wrap';
    titleWrap.innerHTML = `
      <div class="title-kicker">🏡 SUNNY PARK STAGE</div>
      <div class="game-title">TOTORO'S<br/><span>BONE DASH!</span></div>
    `;
    this.titleKicker = titleWrap.querySelector('.title-kicker')!;

    // Ready Active Missions Card (Top-Right on desktop, compact strip below title on mobile)
    const missionsCard = document.createElement('div');
    missionsCard.id = 'ready-missions-card';
    missionsCard.className = 'ready-missions-card';
    missionsCard.setAttribute('data-ui-control', 'true');
    missionsCard.innerHTML = `
      <div class="missions-head">
        <span>🎯 ACTIVE GOALS</span>
        <button type="button" class="roll-missions-btn" id="btn-roll-missions" title="Roll 3 new goals">↻ NEW</button>
      </div>
      <div class="missions-list" id="ready-missions-list"></div>
    `;
    this.readyMissionsList = missionsCard.querySelector('#ready-missions-list')!;
    missionsCard.querySelector('#btn-roll-missions')!.addEventListener('click', () => {
      this.callbacks.onRollMissions();
    });

    this.boneCalloutBtn = document.createElement('button');
    this.boneCalloutBtn.type = 'button';
    this.boneCalloutBtn.className = 'bone-callout-btn';
    this.boneCalloutBtn.setAttribute('data-ui-control', 'true');
    this.boneCalloutBtn.innerHTML = `
      <span class="callout-badge">TAP THE BONE!</span>
      <span class="callout-arrow">▼</span>
    `;
    this.boneCalloutBtn.addEventListener('click', () => this.callbacks.onBoneTap());

    // Ready Bottom-Left Options Dock (Closet + Stamps + Stage Select + Run Pace)
    const optionsDock = document.createElement('div');
    optionsDock.className = 'ready-options-dock';
    optionsDock.setAttribute('data-ui-control', 'true');

    const topToolsRow = document.createElement('div');
    topToolsRow.className = 'ready-tools-row';

    this.closetBtn = document.createElement('button');
    this.closetBtn.type = 'button';
    this.closetBtn.id = 'btn-closet';
    this.closetBtn.className = 'closet-btn';
    this.closetBtn.innerHTML = `👕 CLOSET <span class="closet-new-badge hidden">NEW!</span>`;
    this.closetNewBadge = this.closetBtn.querySelector('.closet-new-badge')!;
    this.closetBtn.addEventListener('click', () => {
      this.stampsOpen = false;
      this.stagesOpen = false;
      this.closetOpen = true;
    });

    this.stampsBtn = document.createElement('button');
    this.stampsBtn.type = 'button';
    this.stampsBtn.id = 'btn-stamps';
    this.stampsBtn.className = 'stamps-btn';
    this.stampsBtn.innerHTML = `🏅 STAMPS <span class="stamps-count-badge" id="stamps-btn-badge">0/2</span>`;
    this.stampsCountBadge = this.stampsBtn.querySelector('#stamps-btn-badge')!;
    this.stampsBtn.addEventListener('click', () => {
      this.closetOpen = false;
      this.stagesOpen = false;
      this.stampsOpen = true;
    });

    const stageRow = document.createElement('div');
    stageRow.className = 'biome-pill-row';
    const stageDefs: [StageId, string][] = [
      ['park', '🏡 Park'],
      ['canyon', '🔒 Canyon'],
    ];
    for (const [sId, label] of stageDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pace-pill-btn biome-pill-btn';
      btn.textContent = label;
      btn.dataset.stage = sId;
      btn.addEventListener('click', () => {
        if (this.latestStageUnlocked.has(sId)) {
          this.callbacks.onSelectStage(sId);
        } else {
          this.closetOpen = false;
          this.stampsOpen = false;
          this.stagesOpen = true;
        }
      });
      this.stageButtons.set(sId, btn);
      stageRow.appendChild(btn);
    }

    const stagesMapBtn = document.createElement('button');
    stagesMapBtn.type = 'button';
    stagesMapBtn.id = 'btn-stages';
    stagesMapBtn.className = 'pace-pill-btn stages-map-btn';
    stagesMapBtn.title = 'Stages & Unlocks';
    stagesMapBtn.textContent = '🗺️';
    stagesMapBtn.addEventListener('click', () => {
      this.closetOpen = false;
      this.stampsOpen = false;
      this.stagesOpen = true;
    });
    stageRow.appendChild(stagesMapBtn);

    topToolsRow.append(this.closetBtn, this.stampsBtn, stageRow);

    const paceBox = document.createElement('div');
    paceBox.className = 'pace-box';

    const paceLabel = document.createElement('div');
    paceLabel.className = 'pace-label';
    paceLabel.textContent = 'RUN PACE';

    const paceRow = document.createElement('div');
    paceRow.className = 'pace-pill-row';

    const modes: PaceMode[] = ['chill', 'classic', 'turbo'];
    for (const mode of modes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pace-pill-btn';
      btn.textContent = PACE_PRESETS[mode].label;
      btn.dataset.pace = mode;
      btn.addEventListener('click', () => this.callbacks.onSelectPace(mode));
      this.paceButtons.set(mode, btn);
      paceRow.appendChild(btn);
    }

    this.paceTagline = document.createElement('div');
    this.paceTagline.className = 'pace-tagline';
    paceBox.append(paceLabel, paceRow, this.paceTagline);

    const powerBox = document.createElement('div');
    powerBox.className = 'pace-box';

    const powerLabel = document.createElement('div');
    powerLabel.className = 'pace-label';
    powerLabel.textContent = 'SUPERPOWER (F / SHIFT)';

    const powerRow = document.createElement('div');
    powerRow.className = 'pace-pill-row';
    for (const def of POWER_UPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pace-pill-btn power-pill-btn';
      btn.dataset.power = def.id;
      btn.title = def.desc;
      btn.textContent = `${def.icon} ${def.name}`;
      btn.addEventListener('click', () => this.callbacks.onSelectPower(def.id));
      this.powerButtons.set(def.id, btn);
      powerRow.appendChild(btn);
    }
    powerBox.append(powerLabel, powerRow);

    optionsDock.append(topToolsRow, powerBox, paceBox);

    const controlsHint = document.createElement('div');
    controlsHint.className = 'ready-controls-hint';
    controlsHint.innerHTML = `
      <span class="hint-desktop"><strong>A/D or ◄►</strong> Lanes &nbsp;•&nbsp; <strong>W/Space</strong> Jump &nbsp;•&nbsp; <strong>S/▼</strong> Slide &nbsp;•&nbsp; <strong>Q/E or ◄►</strong> Turn 90° &nbsp;•&nbsp; <strong>F/Shift</strong> Power</span>
      <span class="hint-mobile"><strong>SWIPE</strong> Move/Jump/Slide &nbsp;•&nbsp; <strong>TAP BAR</strong> Power &nbsp;•&nbsp; <strong>ARROWS</strong> Turn 90°</span>
    `;

    this.readyLayer.append(titleWrap, missionsCard, this.boneCalloutBtn, optionsDock, controlsHint);
    this.root.appendChild(this.readyLayer);

    // CLOSET / WARDROBE MODAL
    this.closetModal = document.createElement('div');
    this.closetModal.id = 'closet-modal';
    this.closetModal.className = 'modal-backdrop hidden';
    this.closetModal.setAttribute('data-ui-control', 'true');
    this.closetModal.innerHTML = `
      <div class="comic-modal closet-card">
        <div class="that-all-tag">TOTORO'S WARDROBE</div>
        <h2 class="modal-title">UNLOCK ACCESSORIES</h2>
        <div class="closet-wallet" id="closet-wallet"></div>
        <div class="closet-grid" id="closet-grid"></div>
        <button type="button" class="comic-btn primary" id="btn-closet-done">DONE</button>
      </div>
    `;
    this.closetWallet = this.closetModal.querySelector('#closet-wallet')!;
    this.closetGrid = this.closetModal.querySelector('#closet-grid')!;
    this.closetModal.querySelector('#btn-closet-done')!.addEventListener('click', () => {
      this.closetOpen = false;
    });
    this.root.appendChild(this.closetModal);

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
      this.stampsOpen = false;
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
      this.stagesOpen = false;
    });
    this.root.appendChild(this.stagesModal);

    // PLAYING LAYER
    this.playingLayer = document.createElement('div');
    this.playingLayer.className = 'hud-layer playing-layer hidden';

    const scorePanel = document.createElement('div');
    scorePanel.className = 'score-panel';
    scorePanel.innerHTML = `
      <div class="score-main-row">
        <span class="score-label">SCORE</span>
        <span class="score-value" id="hud-score">0</span>
      </div>
      <div class="score-best-row">
        <span>BEST</span>
        <span class="best-value" id="hud-best">0</span>
      </div>
      <div class="treat-counters">
        <span class="treat-chip bone-chip" title="Bones (+10)">🦴 <b id="hud-bones">0</b></span>
        <span class="treat-chip chicken-chip" title="Chickens (+50 + Magnet)">🍗 <b id="hud-chickens">0</b></span>
        <span class="treat-chip salmon-chip" title="Salmon (+100 + Mult)">🐟 <b id="hud-salmon">0</b></span>
      </div>
      <div class="zone-progress-wrap">
        <div class="zone-progress-meta">
          <span id="hud-zone-label">🏡 Park • 200m</span>
          <b id="hud-zone-dist">200m</b>
        </div>
        <div class="zone-progress-track">
          <div class="zone-progress-fill" id="hud-zone-fill"></div>
        </div>
      </div>
      <div class="run-sweep-row" id="hud-sweep-row"></div>
    `;
    this.playingLayer.appendChild(scorePanel);

    this.scoreVal = scorePanel.querySelector('#hud-score')!;
    this.bestVal = scorePanel.querySelector('#hud-best')!;
    this.bonesVal = scorePanel.querySelector('#hud-bones')!;
    this.chickenVal = scorePanel.querySelector('#hud-chickens')!;
    this.salmonVal = scorePanel.querySelector('#hud-salmon')!;
    this.zoneLabel = scorePanel.querySelector('#hud-zone-label')!;
    this.zoneDist = scorePanel.querySelector('#hud-zone-dist')!;
    this.zoneFill = scorePanel.querySelector('#hud-zone-fill')!;
    this.runSweepRow = scorePanel.querySelector('#hud-sweep-row')!;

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
      <div class="mt-kicker">🎯 GOAL COMPLETE!</div>
      <div class="mt-title"></div>
      <div class="mt-reward"></div>
    `;
    this.missionToastTitle = this.missionToast.querySelector('.mt-title')!;
    this.missionToastReward = this.missionToast.querySelector('.mt-reward')!;

    this.dangerBanner = document.createElement('div');
    this.dangerBanner.className = 'danger-banner hidden';
    this.dangerBanner.textContent = '⚠ NET RIGHT BEHIND YOU!';

    this.magnetPill = document.createElement('div');
    this.magnetPill.className = 'perk-pill magnet-pill hidden';
    this.magnetPill.innerHTML = `
      <span class="perk-label">🧲 MAGNET <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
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
      <span class="perk-label"><span>⚡ ZOOMIES!</span> <b class="perk-sec">0.0s</b></span>
      <div class="perk-track"><div class="perk-fill"></div></div>
    `;
    this.zoomiesBar = this.zoomiesPill.querySelector('.perk-fill')!;
    this.zoomiesText = this.zoomiesPill.querySelector('.perk-sec')!;

    statusStack.append(
      this.zoneBanner,
      this.missionToast,
      this.dangerBanner,
      this.zoomiesPill,
      this.salmonPill,
      this.magnetPill
    );
    this.playingLayer.appendChild(statusStack);

    // Bottom-center Bone-Charged Power-Up Dock
    this.powerDock = document.createElement('div');
    this.powerDock.id = 'power-dock';
    this.powerDock.className = 'power-dock';
    this.powerDock.setAttribute('data-ui-control', 'true');

    const miniRow = document.createElement('div');
    miniRow.className = 'power-mini-row';
    for (const def of POWER_UPS) {
      const mini = document.createElement('button');
      mini.type = 'button';
      mini.className = 'power-mini-btn';
      mini.dataset.power = def.id;
      mini.title = `${def.name}: ${def.desc}`;
      mini.textContent = def.icon;
      mini.addEventListener('click', () => this.callbacks.onSelectPower(def.id));
      this.powerMiniButtons.set(def.id, mini);
      miniRow.appendChild(mini);
    }

    this.powerActivateBtn = document.createElement('button');
    this.powerActivateBtn.type = 'button';
    this.powerActivateBtn.id = 'btn-power-activate';
    this.powerActivateBtn.className = 'power-activate-btn';
    this.powerActivateBtn.innerHTML = `
      <div class="power-activate-fill"></div>
      <div class="power-activate-content">
        <span class="power-act-icon">🧲</span>
        <span class="power-act-label">Magnet</span>
        <span class="power-act-state">🦴 0/12</span>
      </div>
    `;
    this.powerActivateFill = this.powerActivateBtn.querySelector('.power-activate-fill')!;
    this.powerActivateIcon = this.powerActivateBtn.querySelector('.power-act-icon')!;
    this.powerActivateLabel = this.powerActivateBtn.querySelector('.power-act-label')!;
    this.powerActivateState = this.powerActivateBtn.querySelector('.power-act-state')!;
    this.powerActivateBtn.addEventListener('click', () => this.callbacks.onActivatePower());

    this.powerDock.append(miniRow, this.powerActivateBtn);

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

    // PAUSE MODAL
    this.pauseModal = document.createElement('div');
    this.pauseModal.id = 'pause-modal';
    this.pauseModal.className = 'modal-backdrop hidden';
    this.pauseModal.setAttribute('data-ui-control', 'true');
    this.pauseModal.innerHTML = `
      <div class="comic-modal">
        <h2 class="modal-title">PAUSED!</h2>
        <p class="modal-sub">Catch your breath, Totoro!</p>
        <div class="pause-missions-box">
          <div class="missions-head"><span>🎯 ACTIVE GOALS</span></div>
          <div class="missions-list" id="pause-missions-list"></div>
        </div>
        <div class="modal-actions">
          <button type="button" class="comic-btn primary" id="btn-resume">RESUME CHASE</button>
          <button type="button" class="comic-btn secondary" id="btn-pause-restart">RESTART RUN</button>
          <button type="button" class="comic-btn ghost" id="btn-pause-title">BACK TO START</button>
        </div>
      </div>
    `;
    this.pauseMissionsList = this.pauseModal.querySelector('#pause-missions-list')!;
    this.pauseModal.querySelector('#btn-resume')!.addEventListener('click', () => this.callbacks.onTogglePause());
    this.pauseModal.querySelector('#btn-pause-restart')!.addEventListener('click', () => this.callbacks.onQuickRestart());
    this.pauseModal.querySelector('#btn-pause-title')!.addEventListener('click', () => this.callbacks.onBackToTitle());
    this.root.appendChild(this.pauseModal);

    // GAME OVER MODAL
    this.gameOverModal = document.createElement('div');
    this.gameOverModal.className = 'modal-backdrop iris-backdrop hidden';
    this.gameOverModal.setAttribute('data-ui-control', 'true');
    this.gameOverModal.innerHTML = `
      <div class="comic-modal gameover-card">
        <div class="that-all-tag">THAT'S A WRAP!</div>
        <h2 class="modal-title" id="go-headline">NABBED BY THE CATCHER!</h2>
        <div class="go-best-badge hidden" id="go-new-best">★ NEW HIGH SCORE! ★</div>
        <div class="go-score-big" id="go-score">0</div>
        <div class="go-stats-grid">
          <div class="go-stat"><span>BEST</span><b id="go-best">0</b></div>
          <div class="go-stat"><span>DISTANCE</span><b id="go-dist">0m</b></div>
          <div class="go-stat"><span>🦴 BONES</span><b id="go-bones">0</b></div>
          <div class="go-stat"><span>🍗 CHICKENS</span><b id="go-chickens">0</b></div>
          <div class="go-stat"><span>🐟 SALMON</span><b id="go-salmon">0</b></div>
        </div>
        <div class="go-milestones hidden" id="go-milestones"></div>
        <div class="go-stage-unlock hidden" id="go-stage-unlock"></div>
        <div class="go-next-unlock hidden" id="go-next-unlock"></div>
        <div class="modal-actions">
          <button type="button" class="comic-btn primary" id="btn-run-again">RUN AGAIN!</button>
        </div>
        <div class="go-hotkey-hint">Tap Run Again (or Space / R) to replay from the bone</div>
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
    this.root.appendChild(this.gameOverModal);
  }

  public isClosetOpen(): boolean {
    return this.closetOpen;
  }

  public isAnyModalOpen(): boolean {
    return this.closetOpen || this.stampsOpen || this.stagesOpen;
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
    this.muteBtn.textContent = snapshot.muted ? '🔇' : '🔊';
    this.muteBtn.classList.toggle('is-muted', snapshot.muted);
    this.pauseBtn.classList.toggle(
      'hidden',
      snapshot.state !== 'PLAYING' && snapshot.state !== 'PAUSED'
    );

    const isReady = snapshot.state === 'READY';
    if (!isReady) {
      if (this.closetOpen) this.closetOpen = false;
      if (this.stampsOpen) this.stampsOpen = false;
      if (this.stagesOpen) this.stagesOpen = false;
    }

    this.readyLayer.classList.toggle('hidden', !isReady);
    if (isReady) {
      this.latestStageUnlocked = new Set<StageId>(snapshot.stageProfile.unlocked);
      this.titleKicker.textContent =
        snapshot.stageProfile.selected === 'canyon'
          ? '🏜️ RED ROCK CANYON STAGE'
          : '🏡 SUNNY PARK STAGE';

      for (const [mode, btn] of this.paceButtons) {
        btn.classList.toggle('active', mode === snapshot.pace);
      }
      for (const [pId, btn] of this.powerButtons) {
        btn.classList.toggle('active', pId === snapshot.selectedPower);
      }
      for (const [sId, btn] of this.stageButtons) {
        const isUnlocked = this.latestStageUnlocked.has(sId);
        btn.classList.toggle('active', sId === snapshot.stageProfile.selected);
        if (sId === 'canyon') {
          btn.textContent = isUnlocked ? '🏜️ Canyon' : '🔒 Canyon';
          btn.classList.toggle('is-locked', !isUnlocked);
          btn.classList.toggle('can-unlock', !isUnlocked && snapshot.canAffordCanyonUnlock);
        }
      }
      this.paceTagline.textContent = PACE_PRESETS[snapshot.pace].tagline;
      this.closetNewBadge.classList.toggle('hidden', !snapshot.canAffordAnyUnlock);

      this.stampsCountBadge.textContent = snapshot.stamps.grandSweepUnlocked
        ? '👑'
        : `${snapshot.stamps.collected.length}/${PLAYABLE_BIOMES.length}`;

      this.renderMissionsList(this.readyMissionsList, snapshot.missions, 'ready');

      if (snapshot.boneScreenPos.visible && !this.isAnyModalOpen()) {
        const clampedX = clamp(snapshot.boneScreenPos.x, 86, window.innerWidth - 86);
        const clampedY = clamp(snapshot.boneScreenPos.y - 46, 120, window.innerHeight - 175);
        this.boneCalloutBtn.style.left = `${clampedX}px`;
        this.boneCalloutBtn.style.top = `${clampedY}px`;
        this.boneCalloutBtn.classList.remove('hidden');
      } else {
        this.boneCalloutBtn.classList.add('hidden');
      }
    }

    // Closet modal
    const showCloset = isReady && this.closetOpen;
    this.closetModal.classList.toggle('hidden', !showCloset);
    if (showCloset) {
      this.renderCloset(snapshot);
    }

    // Stage Stamp Card modal
    const showStamps = isReady && this.stampsOpen;
    this.stampsModal.classList.toggle('hidden', !showStamps);
    if (showStamps) {
      this.renderStampCard(snapshot);
    }

    // Stage Select & Unlock modal
    const showStages = isReady && this.stagesOpen;
    this.stagesModal.classList.toggle('hidden', !showStages);
    if (showStages) {
      this.renderStagesModal(snapshot);
    }

    // Playing HUD
    const showPlayingHud =
      snapshot.state === 'INTRO' ||
      snapshot.state === 'PLAYING' ||
      snapshot.state === 'PAUSED' ||
      snapshot.state === 'CAPTURED';
    this.playingLayer.classList.toggle('hidden', !showPlayingHud);

    if (showPlayingHud) {
      this.scoreVal.textContent = Math.floor(snapshot.score).toLocaleString();
      this.bestVal.textContent = Math.floor(snapshot.bestScore).toLocaleString();
      this.bonesVal.textContent = String(snapshot.bones);
      this.chickenVal.textContent = String(snapshot.chickens);
      this.salmonVal.textContent = String(snapshot.salmon);

      this.zoneLabel.textContent = snapshot.stageMilestoneLabel;
      this.zoneDist.textContent = `${snapshot.nextMilestoneDist}m`;
      this.zoneFill.style.width = `${Math.round(snapshot.stageProgress * 100)}%`;

      this.renderRunSweepRow(snapshot);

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

      if (snapshot.zoomiesTimer > 0) {
        this.zoomiesPill.classList.remove('hidden');
        this.zoomiesText.textContent = `${snapshot.zoomiesTimer.toFixed(1)}s`;
        this.zoomiesBar.style.width = `${clamp((snapshot.zoomiesTimer / snapshot.zoomiesMax) * 100, 0, 100)}%`;
      } else {
        this.zoomiesPill.classList.add('hidden');
      }

      if (snapshot.magnetTimer > 0) {
        this.magnetPill.classList.remove('hidden');
        this.magnetText.textContent = `${snapshot.magnetTimer.toFixed(1)}s`;
        this.magnetBar.style.width = `${clamp((snapshot.magnetTimer / snapshot.magnetMax) * 100, 0, 100)}%`;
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
      const activeDef = POWER_UPS.find((p) => p.id === snapshot.selectedPower) ?? POWER_UPS[0];
      for (const [pId, btn] of this.powerMiniButtons) {
        btn.classList.toggle('active', pId === snapshot.selectedPower);
      }
      const isZoomActive = snapshot.zoomiesTimer > 0;
      const isPowerReady = !isZoomActive && snapshot.powerCharge >= snapshot.powerChargeMax;
      const powerPct = isZoomActive
        ? clamp((snapshot.zoomiesTimer / Math.max(0.01, snapshot.zoomiesMax)) * 100, 0, 100)
        : clamp((snapshot.powerCharge / Math.max(1, snapshot.powerChargeMax)) * 100, 0, 100);

      this.powerActivateBtn.title = `${activeDef.name} — ${activeDef.desc}`;
      this.powerActivateIcon.textContent = activeDef.icon;
      this.powerActivateLabel.textContent = activeDef.shortName;
      this.powerActivateFill.style.width = `${powerPct}%`;
      this.powerActivateBtn.classList.toggle('is-ready', isPowerReady);
      this.powerActivateBtn.classList.toggle('is-active', isZoomActive);
      this.powerActivateBtn.classList.toggle('is-zoomies', snapshot.selectedPower === 'zoomies');
      this.powerActivateBtn.disabled = !isPowerReady;
      this.powerActivateState.textContent = isZoomActive
        ? `⚡ ${snapshot.zoomiesTimer.toFixed(1)}s`
        : isPowerReady
          ? 'READY! TAP / [F]'
          : `🦴 ${snapshot.powerCharge}/${snapshot.powerChargeMax}`;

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
      this.renderMissionsList(this.pauseMissionsList, snapshot.missions, 'pause');
    }

    // Game Over Modal
    const isGameOver = snapshot.state === 'GAMEOVER';
    const wasHidden = this.gameOverModal.classList.contains('hidden');
    this.gameOverModal.classList.toggle('hidden', !isGameOver);
    if (isGameOver && wasHidden) {
      const s = snapshot.stats;
      this.goHeadline.textContent = this.formatCaptureReason(s.captureReason);
      this.goScore.textContent = Math.floor(s.score).toLocaleString();
      this.goBest.textContent = Math.floor(s.bestScore).toLocaleString();
      this.goDistance.textContent = `${Math.floor(s.distance)}m`;
      this.goBones.textContent = String(s.bones);
      this.goChickens.textContent = String(s.chickens);
      this.goSalmon.textContent = String(s.salmon);
      this.goBestBadge.classList.toggle('hidden', !s.isNewBest);

      this.renderGameOverMilestones(snapshot);

      if (!snapshot.stageProfile.unlocked.includes('canyon')) {
        const canyonDef = STAGES.find((st) => st.id === 'canyon');
        const costBones = canyonDef?.costBones ?? 30;
        const pct = Math.min(100, Math.round((snapshot.bank.bones / Math.max(1, costBones)) * 100));
        this.goStageUnlock.classList.remove('hidden');
        this.goStageUnlock.classList.toggle('is-ready', snapshot.canAffordCanyonUnlock);
        this.goStageUnlock.innerHTML = snapshot.canAffordCanyonUnlock
          ? `<div class="nu-row"><span>✨ 🏜️ <b>Red Rock Canyon</b></span><strong>READY TO UNLOCK!</strong></div>`
          : `<div class="nu-row"><span>🏜️ Unlock Canyon: <b>${snapshot.bank.bones}/${costBones} 🦴</b></span><strong>${pct}%</strong></div>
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
      const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
      slot.el.classList.remove('hidden');
      slot.el.style.left = `${sx}px`;
      slot.el.style.top = `${sy}px`;
      slot.el.style.opacity = String(progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3);
      const pop = progress < 0.18 ? 0.6 + (progress / 0.18) * 0.6 : 1.2 - progress * 0.2;
      slot.el.style.transform = `translate(-50%, -50%) scale(${pop.toFixed(2)}) rotate(-4deg)`;
    }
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

    this.runSweepRow.innerHTML = `<span class="sweep-label">STAGE STREAK</span><div class="sweep-chips">${badges}${multChip}</div>`;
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

  private renderCloset(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const renderKey = `${bank.bones}:${bank.chickens}:${bank.salmon}:${bank.equipped}:${bank.unlocked.join(',')}`;
    if (renderKey === this.lastClosetKey) return;
    this.lastClosetKey = renderKey;

    this.closetWallet.innerHTML = `
      <span class="wallet-chip">🦴 <b>${bank.bones}</b></span>
      <span class="wallet-chip">🍗 <b>${bank.chickens}</b></span>
      <span class="wallet-chip">🐟 <b>${bank.salmon}</b></span>
    `;

    this.closetGrid.innerHTML = '';
    for (const acc of ACCESSORIES) {
      const unlocked = bank.unlocked.includes(acc.id);
      const equipped = bank.equipped === acc.id;
      const affordable =
        bank.bones >= acc.costBones &&
        bank.chickens >= acc.costChickens &&
        bank.salmon >= acc.costSalmon;

      const card = document.createElement('div');
      card.className = `closet-item${equipped ? ' is-equipped' : ''}${!unlocked && !affordable ? ' is-locked' : ''}`;

      const btnLabel = equipped
        ? 'EQUIPPED'
        : unlocked
          ? 'EQUIP'
          : `UNLOCK ${this.formatCost(acc)}`;

      card.innerHTML = `
        <div class="ci-head">
          <span class="ci-icon">${acc.icon}</span>
          <div>
            <div class="ci-name">${acc.name}</div>
            <div class="ci-desc">${acc.desc}</div>
          </div>
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = `ci-btn${equipped ? ' equipped' : unlocked ? ' equip' : affordable ? ' buy' : ' locked'}`;
      actionBtn.textContent = btnLabel;
      actionBtn.disabled = equipped || (!unlocked && !affordable);
      actionBtn.addEventListener('click', () => this.callbacks.onSelectAccessory(acc.id));

      card.appendChild(actionBtn);
      this.closetGrid.appendChild(card);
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
            ? `<div class="stamp-status">🔒 Unlock ${slot.id === 'canyon' ? 'Canyon Stage' : 'Stage'}</div>`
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
        <div class="sweep-box-desc">Stamp both Park &amp; Canyon (or clear 3 milestones in one run) to permanently unlock <b>+1× Treat Multiplier &amp; Golden Trail</b>!</div>
      `;
  }

  private renderStagesModal(snapshot: HudSnapshot): void {
    const bank = snapshot.bank;
    const prof = snapshot.stageProfile;
    const stamps = snapshot.stamps;
    const key = `${prof.unlocked.join(',')}:${prof.selected}:${bank.bones}:${bank.chickens}:${bank.salmon}:${stamps.collected.join(',')}`;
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
        playBtn.className = `ci-btn ${isSelected ? 'equipped' : 'equip'}`;
        playBtn.textContent = isSelected ? '✓ PLAYING' : 'PLAY STAGE';
        playBtn.disabled = isSelected;
        playBtn.addEventListener('click', () => {
          this.callbacks.onSelectStage(stage.id as StageId);
          this.stagesOpen = false;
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
        if (sId === 'canyon') unlockBtn.id = 'btn-unlock-canyon-treats';
        unlockBtn.className = `ci-btn ${canAfford ? 'buy' : 'locked'}`;
        unlockBtn.textContent = `UNLOCK ${stage.costBones} 🦴`;
        unlockBtn.disabled = !canAfford;
        unlockBtn.addEventListener('click', () => {
          this.callbacks.onUnlockStage(sId, false);
          this.stagesOpen = false;
        });

        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        if (sId === 'canyon') testBtn.id = 'btn-unlock-canyon-test';
        testBtn.className = 'stage-test-btn';
        testBtn.textContent = '⚡ UNLOCK NOW (TEST)';
        testBtn.addEventListener('click', () => {
          this.callbacks.onUnlockStage(sId, true);
          this.stagesOpen = false;
        });

        actions.append(unlockBtn, testBtn);
      }

      card.appendChild(actions);
      this.stagesGrid.appendChild(card);
    }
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
