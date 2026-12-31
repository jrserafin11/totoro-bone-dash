import {
  ACCESSORIES,
  CONSUMABLE_IDS,
  DOG_BREEDS,
  DOG_SKINS,
  getAccessoryDef,
  getConsumablePackCost,
  getDogBreedDef,
  getDogSkinDef,
  getPowerUpDef,
  getPowerUpgradeCost,
  isDogBreedId,
  isDogSkinId,
  PLAYABLE_BIOMES,
  POWER_MAX_LEVEL,
  POWER_UPS,
  SLOT_2_UNLOCK_COST,
  STARTER_CONSUMABLES,
  STORAGE_KEYS,
} from './config';
import type {
  AccessoryId,
  ActiveMission,
  BiomeId,
  ConsumableId,
  ConsumableInventory,
  ConsumablePackQty,
  DogBreedId,
  DogRosterProfile,
  DogSkinId,
  MissionKind,
  MissionProgressState,
  PowerLoadoutProfile,
  PowerUpId,
  StageId,
  StageProfile,
  StampProfile,
  TreatBank,
} from './types';

interface MissionTemplate {
  kind: MissionKind;
  icon: string;
  title: string;
  target: number;
  rewardBones: number;
  rewardSalmon: number;
  stageOnly?: StageId;
}

export const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    kind: 'jump_hydrants',
    icon: '🚒',
    title: 'Jump 5 hydrants',
    target: 5,
    rewardBones: 15,
    rewardSalmon: 0,
  },
  {
    kind: 'grab_chickens',
    icon: '🍗',
    title: 'Grab 2 chickens',
    target: 2,
    rewardBones: 0,
    rewardSalmon: 1,
  },
  {
    kind: 'reach_milestone',
    icon: '🏁',
    title: 'Pass a 200m stage gate',
    target: 1,
    rewardBones: 20,
    rewardSalmon: 0,
  },
  {
    kind: 'grab_bones',
    icon: '🦴',
    title: 'Collect 25 bones',
    target: 25,
    rewardBones: 15,
    rewardSalmon: 0,
  },
  {
    kind: 'slide_obstacles',
    icon: '💨',
    title: 'Slide under 4 barriers',
    target: 4,
    rewardBones: 15,
    rewardSalmon: 0,
  },
  {
    kind: 'make_turns',
    icon: '↪️',
    title: 'Nail 4 corner turns',
    target: 4,
    rewardBones: 15,
    rewardSalmon: 0,
  },
  {
    kind: 'grab_salmon',
    icon: '🐟',
    title: 'Grab 2 salmon',
    target: 2,
    rewardBones: 25,
    rewardSalmon: 0,
  },
  {
    kind: 'run_distance',
    icon: '🐾',
    title: 'Dash 300m total',
    target: 300,
    rewardBones: 20,
    rewardSalmon: 0,
  },
  {
    kind: 'dodge_anvils',
    icon: '⚓',
    title: 'Dodge 3 ACME anvils',
    target: 3,
    rewardBones: 20,
    rewardSalmon: 1,
    stageOnly: 'canyon',
  },
  {
    kind: 'canyon_distance',
    icon: '🏜️',
    title: 'Dash 200m in Canyon',
    target: 200,
    rewardBones: 25,
    rewardSalmon: 1,
    stageOnly: 'canyon',
  },
  {
    kind: 'jump_rccars',
    icon: '🏎️',
    title: 'Jump 3 RC cars',
    target: 3,
    rewardBones: 18,
    rewardSalmon: 1,
    stageOnly: 'park',
  },
  {
    kind: 'dodge_pianos',
    icon: '🎹',
    title: 'Dodge 3 grand pianos',
    target: 3,
    rewardBones: 22,
    rewardSalmon: 1,
    stageOnly: 'alley',
  },
  {
    kind: 'jump_trashcans',
    icon: '🗑️',
    title: 'Jump 3 rolling cans',
    target: 3,
    rewardBones: 20,
    rewardSalmon: 1,
    stageOnly: 'alley',
  },
  {
    kind: 'alley_distance',
    icon: '🌙',
    title: 'Dash 200m in Alley',
    target: 200,
    rewardBones: 25,
    rewardSalmon: 1,
    stageOnly: 'alley',
  },
  {
    kind: 'jump_penguins',
    icon: '🐧',
    title: 'Hop 3 sliding penguins',
    target: 3,
    rewardBones: 22,
    rewardSalmon: 1,
    stageOnly: 'alps',
  },
  {
    kind: 'dodge_icicles',
    icon: '🧊',
    title: 'Dodge 3 giant icicles',
    target: 3,
    rewardBones: 24,
    rewardSalmon: 1,
    stageOnly: 'alps',
  },
  {
    kind: 'alps_distance',
    icon: '🏔️',
    title: 'Dash 200m in Alps',
    target: 200,
    rewardBones: 28,
    rewardSalmon: 1,
    stageOnly: 'alps',
  },
];

let nextMissionInstanceId = 1;

function createMissionFromTemplate(tpl: MissionTemplate): ActiveMission {
  return {
    id: `${tpl.kind}_${Date.now()}_${nextMissionInstanceId++}`,
    kind: tpl.kind,
    icon: tpl.icon,
    title: tpl.title,
    target: tpl.target,
    progress: 0,
    rewardBones: tpl.rewardBones,
    rewardSalmon: tpl.rewardSalmon,
    completed: false,
    completedThisRun: false,
  };
}

function defaultStarterMissions(): ActiveMission[] {
  return [
    createMissionFromTemplate(MISSION_TEMPLATES[0]),
    createMissionFromTemplate(MISSION_TEMPLATES[1]),
    createMissionFromTemplate(MISSION_TEMPLATES[2]),
  ];
}

function hasLocalStorage(): boolean {
  return typeof localStorage !== 'undefined';
}

export function getEligibleTemplates(activeStage: StageId): MissionTemplate[] {
  return MISSION_TEMPLATES.filter((t) => !t.stageOnly || t.stageOnly === activeStage);
}

export function loadMissionState(activeStage: StageId = 'park'): MissionProgressState {
  const fallback: MissionProgressState = {
    missions: defaultStarterMissions(),
    completedTotal: 0,
  };
  if (!hasLocalStorage()) {
    ensureStageMissions(fallback, activeStage);
    return fallback;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.missions);
    if (!raw) {
      ensureStageMissions(fallback, activeStage);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<MissionProgressState>;
    const eligibleByKind = new Map<MissionKind, MissionTemplate>(
      getEligibleTemplates(activeStage).map((t) => [t.kind, t])
    );

    const loaded: ActiveMission[] = [];
    const seen = new Set<MissionKind>();
    if (Array.isArray(parsed.missions)) {
      for (const m of parsed.missions) {
        if (!m) continue;
        const tpl = eligibleByKind.get(m.kind as MissionKind);
        if (!tpl || seen.has(tpl.kind)) continue;
        seen.add(tpl.kind);
        const target = Math.max(1, Number(m.target) || tpl.target);
        const progress = Math.min(target, Math.max(0, Number(m.progress) || 0));
        const completed = Boolean(m.completed) || progress >= target;
        loaded.push({
          id: typeof m.id === 'string' && m.id ? m.id : `${tpl.kind}_${nextMissionInstanceId++}`,
          kind: tpl.kind,
          icon: tpl.icon,
          title: tpl.title,
          target,
          progress,
          rewardBones: tpl.rewardBones,
          rewardSalmon: tpl.rewardSalmon,
          completed,
          completedThisRun: false,
        });
        if (loaded.length >= 3) break;
      }
    }

    const state: MissionProgressState = {
      missions: loaded,
      completedTotal: Math.max(0, Number(parsed.completedTotal) || 0),
    };
    ensureStageMissions(state, activeStage);
    return state;
  } catch {
    ensureStageMissions(fallback, activeStage);
    return fallback;
  }
}

export function saveMissionState(state: MissionProgressState): void {
  if (!hasLocalStorage()) return;
  localStorage.setItem(STORAGE_KEYS.missions, JSON.stringify(state));
}

function pickDistinctTemplates(
  excludeKinds: Set<MissionKind>,
  count: number,
  activeStage: StageId
): MissionTemplate[] {
  const eligible = getEligibleTemplates(activeStage);
  const fresh = eligible.filter((t) => !excludeKinds.has(t.kind));
  const pool = [...fresh].sort(() => Math.random() - 0.5);
  if (pool.length < count) {
    const rest = eligible.filter((t) => excludeKinds.has(t.kind)).sort(() => Math.random() - 0.5);
    pool.push(...rest);
  }
  return pool.slice(0, count);
}

export function ensureStageMissions(
  state: MissionProgressState,
  activeStage: StageId
): boolean {
  let changed = false;
  const eligibleByKind = new Map<MissionKind, MissionTemplate>(
    getEligibleTemplates(activeStage).map((t) => [t.kind, t])
  );
  const usedKinds = new Set<MissionKind>();

  for (let i = 0; i < state.missions.length; i++) {
    const m = state.missions[i];
    if (eligibleByKind.has(m.kind) && !usedKinds.has(m.kind)) {
      usedKinds.add(m.kind);
    } else {
      const [replacement] = pickDistinctTemplates(usedKinds, 1, activeStage);
      if (replacement) {
        state.missions[i] = createMissionFromTemplate(replacement);
        usedKinds.add(replacement.kind);
        changed = true;
      }
    }
  }

  while (state.missions.length < 3) {
    const [extra] = pickDistinctTemplates(usedKinds, 1, activeStage);
    if (!extra) break;
    state.missions.push(createMissionFromTemplate(extra));
    usedKinds.add(extra.kind);
    changed = true;
  }

  if (state.missions.length > 3) {
    state.missions.length = 3;
    changed = true;
  }

  return changed;
}

export function rollFreshMissionSet(
  state: MissionProgressState,
  activeStage: StageId = 'park'
): MissionProgressState {
  const prevKinds = new Set(state.missions.map((m) => m.kind));
  const picks = pickDistinctTemplates(prevKinds, 3, activeStage);
  return {
    missions: picks.map((tpl) => createMissionFromTemplate(tpl)),
    completedTotal: state.completedTotal,
  };
}

export function replaceCompletedMissions(
  state: MissionProgressState,
  activeStage: StageId = 'park'
): boolean {
  let changed = false;
  const activeIncompleteKinds = new Set<MissionKind>(
    state.missions.filter((m) => !m.completed).map((m) => m.kind)
  );
  const prevCompletedKinds = new Set<MissionKind>(
    state.missions.filter((m) => m.completed).map((m) => m.kind)
  );
  const eligible = getEligibleTemplates(activeStage);

  for (let i = 0; i < state.missions.length; i++) {
    const m = state.missions[i];
    if (m.completedThisRun) {
      m.completedThisRun = false;
      changed = true;
    }
    if (m.completed) {
      const exclude = new Set<MissionKind>([...activeIncompleteKinds, ...prevCompletedKinds]);
      const [replacement] = pickDistinctTemplates(exclude, 1, activeStage);
      const next = createMissionFromTemplate(replacement ?? eligible[i % eligible.length]);
      state.missions[i] = next;
      activeIncompleteKinds.add(next.kind);
      changed = true;
    }
  }

  if (ensureStageMissions(state, activeStage)) {
    changed = true;
  }
  return changed;
}

export function advanceMissions(
  state: MissionProgressState,
  kind: MissionKind,
  amount: number
): { newlyCompleted: ActiveMission[]; changed: boolean } {
  if (amount <= 0) return { newlyCompleted: [], changed: false };
  const newlyCompleted: ActiveMission[] = [];
  let changed = false;

  for (const m of state.missions) {
    if (m.kind !== kind || m.completed) continue;
    const prev = m.progress;
    m.progress = Math.min(m.target, m.progress + amount);
    if (m.progress !== prev) {
      changed = true;
    }
    if (m.progress >= m.target) {
      m.completed = true;
      m.completedThisRun = true;
      state.completedTotal += 1;
      newlyCompleted.push(m);
      changed = true;
    }
  }

  return { newlyCompleted, changed };
}

export function formatMissionReward(m: ActiveMission): string {
  const parts: string[] = [];
  if (m.rewardBones > 0) parts.push(`+${m.rewardBones} 🦴`);
  if (m.rewardSalmon > 0) parts.push(`+${m.rewardSalmon} 🐟`);
  return parts.join(' ');
}

export function loadStageProfile(): StageProfile {
  const fallback: StageProfile = {
    unlocked: ['park'],
    selected: 'park',
  };
  if (!hasLocalStorage()) return fallback;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.stages);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StageProfile>;
    const valid = new Set<StageId>(PLAYABLE_BIOMES);
    const unlocked: StageId[] = Array.isArray(parsed.unlocked)
      ? Array.from(new Set(parsed.unlocked.filter((id): id is StageId => valid.has(id as StageId))))
      : ['park'];
    if (!unlocked.includes('park')) unlocked.unshift('park');
    const selected: StageId =
      parsed.selected && unlocked.includes(parsed.selected) ? parsed.selected : 'park';
    return { unlocked, selected };
  } catch {
    return fallback;
  }
}

export function saveStageProfile(profile: StageProfile): void {
  if (!hasLocalStorage()) return;
  localStorage.setItem(STORAGE_KEYS.stages, JSON.stringify(profile));
}

export function loadStampProfile(): StampProfile {
  const fallback: StampProfile = {
    collected: [],
    grandSweepUnlocked: false,
    bestZonesInOneRun: 0,
  };
  if (!hasLocalStorage()) return fallback;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.stamps);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StampProfile>;
    const valid = new Set<BiomeId>(PLAYABLE_BIOMES);
    const collected = Array.isArray(parsed.collected)
      ? Array.from(
          new Set(parsed.collected.filter((id): id is BiomeId => valid.has(id as BiomeId)))
        )
      : [];
    return {
      collected,
      grandSweepUnlocked: Boolean(parsed.grandSweepUnlocked),
      bestZonesInOneRun: Math.max(0, Number(parsed.bestZonesInOneRun) || 0),
    };
  } catch {
    return fallback;
  }
}

export function saveStampProfile(profile: StampProfile): void {
  if (!hasLocalStorage()) return;
  localStorage.setItem(STORAGE_KEYS.stamps, JSON.stringify(profile));
}

export function recordStageMilestone(
  profile: StampProfile,
  stage: StageId,
  milestonesClearedThisRun: number
): { newlyStamped: boolean; masteryJustUnlocked: boolean } {
  let newlyStamped = false;
  if (!profile.collected.includes(stage)) {
    profile.collected.push(stage);
    newlyStamped = true;
  }

  profile.bestZonesInOneRun = Math.max(profile.bestZonesInOneRun, milestonesClearedThisRun);

  let masteryJustUnlocked = false;
  const allStagesStamped = PLAYABLE_BIOMES.every((b) => profile.collected.includes(b));
  if (!profile.grandSweepUnlocked && (allStagesStamped || milestonesClearedThisRun >= 3)) {
    profile.grandSweepUnlocked = true;
    masteryJustUnlocked = true;
  }

  return { newlyStamped, masteryJustUnlocked };
}

export function getDefaultUnlockedPowers(): PowerUpId[] {
  return POWER_UPS.filter((p) => (p.unlockCost ?? 0) <= 0).map((p) => p.id);
}

function normalizeDistinctLoadout(
  first: PowerUpId | undefined,
  second: PowerUpId | undefined,
  unlockedSet: Set<PowerUpId>
): [PowerUpId, PowerUpId] {
  const firstFallback = POWER_UPS.find((p) => unlockedSet.has(p.id))?.id ?? POWER_UPS[0].id;
  const s1: PowerUpId = first && unlockedSet.has(first) ? first : firstFallback;
  const secondFallback =
    POWER_UPS.find((p) => p.id !== s1 && unlockedSet.has(p.id))?.id ??
    POWER_UPS.find((p) => p.id !== s1)?.id ??
    s1;
  const s2: PowerUpId = second && second !== s1 && unlockedSet.has(second) ? second : secondFallback;
  return [s1, s2];
}

export function createDefaultPowerLevels(): Record<PowerUpId, number> {
  const levels = {} as Record<PowerUpId, number>;
  for (const def of POWER_UPS) {
    levels[def.id] = 1;
  }
  return levels;
}

function normalizePowerLevels(raw?: Partial<Record<PowerUpId, unknown>>): Record<PowerUpId, number> {
  const levels = createDefaultPowerLevels();
  if (!raw || typeof raw !== 'object') return levels;
  for (const def of POWER_UPS) {
    const value = Number(raw[def.id]);
    if (Number.isFinite(value)) {
      levels[def.id] = Math.max(1, Math.min(POWER_MAX_LEVEL, Math.floor(value)));
    }
  }
  return levels;
}

export function loadPowerLoadoutProfile(): PowerLoadoutProfile {
  const defaultUnlocked = getDefaultUnlockedPowers();
  const fallback: PowerLoadoutProfile = {
    slot2Unlocked: false,
    equippedLoadout: ['magnet', 'zoomies'],
    unlockedPowers: [...defaultUnlocked],
    powerLevels: createDefaultPowerLevels(),
  };

  if (!hasLocalStorage()) return fallback;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.powerLoadout);
    if (!raw) {
      const legacy = localStorage.getItem(STORAGE_KEYS.powerUp);
      if (legacy === 'zoomies') {
        fallback.equippedLoadout = ['zoomies', 'magnet'];
      }
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<PowerLoadoutProfile>;
    const validIds = new Set<PowerUpId>(POWER_UPS.map((p) => p.id));
    const unlockedSet = new Set<PowerUpId>(defaultUnlocked);
    if (Array.isArray(parsed.unlockedPowers)) {
      for (const id of parsed.unlockedPowers) {
        if (validIds.has(id)) {
          unlockedSet.add(id);
        }
      }
    }
    const unlockedPowers = Array.from(unlockedSet);
    const equippedLoadout = normalizeDistinctLoadout(
      Array.isArray(parsed.equippedLoadout) ? parsed.equippedLoadout[0] : undefined,
      Array.isArray(parsed.equippedLoadout) ? parsed.equippedLoadout[1] : undefined,
      unlockedSet
    );
    return {
      slot2Unlocked: Boolean(parsed.slot2Unlocked),
      equippedLoadout,
      unlockedPowers,
      powerLevels: normalizePowerLevels(parsed.powerLevels),
    };
  } catch {
    return fallback;
  }
}

export function savePowerLoadoutProfile(profile: PowerLoadoutProfile): void {
  if (!hasLocalStorage()) return;
  localStorage.setItem(STORAGE_KEYS.powerLoadout, JSON.stringify(profile));
  localStorage.setItem(STORAGE_KEYS.powerUp, profile.equippedLoadout[0]);
}

export function assignPowerToSlot(
  profile: PowerLoadoutProfile,
  slotIndex: 0 | 1,
  powerId: PowerUpId
): boolean {
  if (slotIndex === 1 && !profile.slot2Unlocked) return false;
  if (!profile.unlockedPowers.includes(powerId)) return false;

  const current = profile.equippedLoadout[slotIndex];
  if (current === powerId) return false;

  const otherIndex: 0 | 1 = slotIndex === 0 ? 1 : 0;
  if (profile.equippedLoadout[otherIndex] === powerId) {
    profile.equippedLoadout[otherIndex] = current;
    profile.equippedLoadout[slotIndex] = powerId;
  } else {
    profile.equippedLoadout[slotIndex] = powerId;
  }
  return true;
}

export function unlockSlot2InProfile(
  profile: PowerLoadoutProfile,
  bank: TreatBank,
  instantTest: boolean
): boolean {
  if (profile.slot2Unlocked) return false;
  if (!instantTest) {
    if (bank.bones < SLOT_2_UNLOCK_COST) return false;
    bank.bones -= SLOT_2_UNLOCK_COST;
  }
  profile.slot2Unlocked = true;
  profile.equippedLoadout = normalizeDistinctLoadout(
    profile.equippedLoadout[0],
    profile.equippedLoadout[1],
    new Set(profile.unlockedPowers)
  );
  return true;
}

export function unlockPowerInProfile(
  profile: PowerLoadoutProfile,
  bank: TreatBank,
  powerId: PowerUpId,
  instantTest: boolean
): boolean {
  const def = getPowerUpDef(powerId);
  if (def.id !== powerId || profile.unlockedPowers.includes(powerId)) return false;
  const cost = Math.max(0, def.unlockCost ?? 0);
  if (!instantTest) {
    if (bank.bones < cost) return false;
    bank.bones -= cost;
  }
  profile.unlockedPowers.push(powerId);
  profile.powerLevels = normalizePowerLevels(profile.powerLevels);
  return true;
}

export interface PowerUpgradeResult {
  upgraded: boolean;
  profile: PowerLoadoutProfile;
  remainingBones: number;
  newLevel: number;
  costPaid: number;
}

export function upgradePowerInProfile(
  profile: PowerLoadoutProfile,
  id: PowerUpId,
  bankedBones: number
): PowerUpgradeResult {
  const levels = normalizePowerLevels(profile.powerLevels);
  const currentLevel = levels[id] ?? 1;
  const cost = getPowerUpgradeCost(currentLevel);

  if (!profile.unlockedPowers.includes(id) || currentLevel >= POWER_MAX_LEVEL || cost === null || bankedBones < cost) {
    return {
      upgraded: false,
      profile,
      remainingBones: bankedBones,
      newLevel: currentLevel,
      costPaid: 0,
    };
  }

  const nextLevel = currentLevel + 1;
  const nextProfile: PowerLoadoutProfile = {
    slot2Unlocked: profile.slot2Unlocked,
    equippedLoadout: [profile.equippedLoadout[0], profile.equippedLoadout[1]],
    unlockedPowers: [...profile.unlockedPowers],
    powerLevels: {
      ...levels,
      [id]: nextLevel,
    },
  };

  return {
    upgraded: true,
    profile: nextProfile,
    remainingBones: bankedBones - cost,
    newLevel: nextLevel,
    costPaid: cost,
  };
}

export function canAffordAnyPowerAction(profile: PowerLoadoutProfile, bankedBones: number): boolean {
  if (!profile.slot2Unlocked && bankedBones >= SLOT_2_UNLOCK_COST) {
    return true;
  }
  const levels = normalizePowerLevels(profile.powerLevels);
  for (const def of POWER_UPS) {
    if (!profile.unlockedPowers.includes(def.id)) {
      const unlockCost = Math.max(0, def.unlockCost ?? 0);
      if (unlockCost > 0 && bankedBones >= unlockCost) {
        return true;
      }
      continue;
    }
    const upgradeCost = getPowerUpgradeCost(levels[def.id] ?? 1);
    if (upgradeCost !== null && bankedBones >= upgradeCost) {
      return true;
    }
  }
  return false;
}

export function loadConsumableInventory(): ConsumableInventory {
  const starter: ConsumableInventory = { ...STARTER_CONSUMABLES };
  if (!hasLocalStorage()) return starter;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.consumables);
    if (raw === null) {
      saveConsumableInventory(starter);
      return starter;
    }
    const parsed = JSON.parse(raw) as Partial<Record<ConsumableId, unknown>>;
    const normalized: ConsumableInventory = { ...STARTER_CONSUMABLES };
    for (const id of CONSUMABLE_IDS) {
      const val = parsed?.[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        normalized[id] = Math.max(0, Math.floor(val));
      }
    }
    return normalized;
  } catch {
    return starter;
  }
}

export function saveConsumableInventory(inventory: ConsumableInventory): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEYS.consumables, JSON.stringify(inventory));
  } catch {
    // Ignore storage quota or access errors
  }
}

export interface ConsumablePurchaseResult {
  purchased: boolean;
  inventory: ConsumableInventory;
  remainingBones: number;
  costPaid: number;
  addedQty: number;
}

export function buyConsumablePack(
  inventory: ConsumableInventory,
  id: ConsumableId,
  qty: ConsumablePackQty,
  bankedBones: number
): ConsumablePurchaseResult {
  const cost = getConsumablePackCost(id, qty);
  if (cost === null || bankedBones < cost) {
    return {
      purchased: false,
      inventory,
      remainingBones: bankedBones,
      costPaid: 0,
      addedQty: 0,
    };
  }
  const nextCount = Math.max(0, Math.floor(inventory[id] ?? 0)) + qty;
  return {
    purchased: true,
    inventory: {
      ...inventory,
      [id]: nextCount,
    },
    remainingBones: bankedBones - cost,
    costPaid: cost,
    addedQty: qty,
  };
}

export interface ConsumeItemResult {
  consumed: boolean;
  inventory: ConsumableInventory;
  remainingCount: number;
}

export function consumeItem(
  inventory: ConsumableInventory,
  id: ConsumableId
): ConsumeItemResult {
  const cur = Math.max(0, Math.floor(inventory[id] ?? 0));
  if (cur <= 0) {
    return {
      consumed: false,
      inventory,
      remainingCount: 0,
    };
  }
  const remainingCount = cur - 1;
  return {
    consumed: true,
    inventory: {
      ...inventory,
      [id]: remainingCount,
    },
    remainingCount,
  };
}

export function grantTestConsumablePack(
  inventory: ConsumableInventory,
  id: ConsumableId,
  amount = 3
): ConsumableInventory {
  const safeAmount = Math.max(1, Math.floor(amount));
  return {
    ...inventory,
    [id]: Math.max(0, Math.floor(inventory[id] ?? 0)) + safeAmount,
  };
}

export function createDefaultDogRosterProfile(): DogRosterProfile {
  return {
    unlocked: ['dachshund'],
    equipped: 'dachshund',
    unlockedSkins: ['classic'],
    equippedSkin: 'classic',
  };
}

export function normalizeDogRosterProfile(raw: unknown): DogRosterProfile {
  const fallback = createDefaultDogRosterProfile();
  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as {
    unlocked?: unknown;
    equipped?: unknown;
    unlockedSkins?: unknown;
    equippedSkin?: unknown;
  };
  const unlockedSet = new Set<DogBreedId>(['dachshund']);
  if (Array.isArray(candidate.unlocked)) {
    for (const item of candidate.unlocked) {
      if (isDogBreedId(item)) {
        unlockedSet.add(item);
      }
    }
  }
  const unlocked = DOG_BREEDS.map((d) => d.id).filter((id) => unlockedSet.has(id));
  const equipped =
    isDogBreedId(candidate.equipped) && unlockedSet.has(candidate.equipped)
      ? candidate.equipped
      : 'dachshund';

  const unlockedSkinsSet = new Set<DogSkinId>(['classic']);
  if (Array.isArray(candidate.unlockedSkins)) {
    for (const item of candidate.unlockedSkins) {
      if (isDogSkinId(item)) {
        unlockedSkinsSet.add(item);
      }
    }
  }
  const unlockedSkins = DOG_SKINS.map((s) => s.id).filter((id) => unlockedSkinsSet.has(id));
  const equippedSkin =
    isDogSkinId(candidate.equippedSkin) && unlockedSkinsSet.has(candidate.equippedSkin)
      ? candidate.equippedSkin
      : 'classic';

  return { unlocked, equipped, unlockedSkins, equippedSkin };
}

export function loadDogRosterProfile(): DogRosterProfile {
  const fallback = createDefaultDogRosterProfile();
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.dogRoster);
    if (raw === null) return fallback;
    return normalizeDogRosterProfile(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function saveDogRosterProfile(profile: DogRosterProfile): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEYS.dogRoster, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or access errors
  }
}

export interface DogUnlockResult {
  ok: boolean;
  profile: DogRosterProfile;
  bonesSpent: number;
  reason?: 'already_unlocked' | 'insufficient_bones';
}

export function unlockDogBreedInProfile(
  profile: DogRosterProfile,
  breedId: DogBreedId,
  bankedBones: number,
  instantTest = false
): DogUnlockResult {
  if (profile.unlocked.includes(breedId)) {
    return { ok: false, profile, bonesSpent: 0, reason: 'already_unlocked' };
  }
  const def = getDogBreedDef(breedId);
  if (!instantTest && bankedBones < def.costBones) {
    return { ok: false, profile, bonesSpent: 0, reason: 'insufficient_bones' };
  }
  const unlockedSet = new Set<DogBreedId>(profile.unlocked);
  unlockedSet.add('dachshund');
  unlockedSet.add(breedId);
  const unlocked = DOG_BREEDS.map((d) => d.id).filter((id) => unlockedSet.has(id));
  return {
    ok: true,
    profile: {
      unlocked,
      equipped: breedId,
      unlockedSkins: [...profile.unlockedSkins],
      equippedSkin: profile.equippedSkin,
    },
    bonesSpent: instantTest ? 0 : def.costBones,
  };
}

export function equipDogBreedInProfile(
  profile: DogRosterProfile,
  breedId: DogBreedId
): { ok: boolean; profile: DogRosterProfile } {
  if (!profile.unlocked.includes(breedId)) {
    return { ok: false, profile };
  }
  return {
    ok: true,
    profile: {
      unlocked: [...profile.unlocked],
      equipped: breedId,
      unlockedSkins: [...profile.unlockedSkins],
      equippedSkin: profile.equippedSkin,
    },
  };
}

export function unlockDogSkinInProfile(
  profile: DogRosterProfile,
  skinId: DogSkinId,
  bankedBones: number,
  instantTest = false
): DogUnlockResult {
  if (profile.unlockedSkins.includes(skinId)) {
    return { ok: false, profile, bonesSpent: 0, reason: 'already_unlocked' };
  }
  const def = getDogSkinDef(skinId);
  if (instantTest) {
    if (!def.allowTestUnlock) {
      return { ok: false, profile, bonesSpent: 0, reason: 'insufficient_bones' };
    }
  } else if (bankedBones < def.costBones) {
    return { ok: false, profile, bonesSpent: 0, reason: 'insufficient_bones' };
  }
  const unlockedSkinsSet = new Set<DogSkinId>(profile.unlockedSkins);
  unlockedSkinsSet.add('classic');
  unlockedSkinsSet.add(skinId);
  const unlockedSkins = DOG_SKINS.map((s) => s.id).filter((id) => unlockedSkinsSet.has(id));
  return {
    ok: true,
    profile: {
      unlocked: [...profile.unlocked],
      equipped: profile.equipped,
      unlockedSkins,
      equippedSkin: skinId,
    },
    bonesSpent: instantTest ? 0 : def.costBones,
  };
}

export function equipDogSkinInProfile(
  profile: DogRosterProfile,
  skinId: DogSkinId
): { ok: boolean; profile: DogRosterProfile } {
  if (!profile.unlockedSkins.includes(skinId)) {
    return { ok: false, profile };
  }
  return {
    ok: true,
    profile: {
      unlocked: [...profile.unlocked],
      equipped: profile.equipped,
      unlockedSkins: [...profile.unlockedSkins],
      equippedSkin: skinId,
    },
  };
}

export function unlockOrEquipAccessoryInBank(
  bank: TreatBank,
  id: AccessoryId,
  instantTest = false
): { ok: boolean; newlyUnlocked: boolean; bank: TreatBank } {
  const def = getAccessoryDef(id);
  if (def.id !== id) {
    return { ok: false, newlyUnlocked: false, bank };
  }
  if (bank.unlocked.includes(id)) {
    return {
      ok: true,
      newlyUnlocked: false,
      bank: {
        ...bank,
        unlocked: [...bank.unlocked],
        equipped: id,
      },
    };
  }
  if (instantTest) {
    if (!def.allowTestUnlock) {
      return { ok: false, newlyUnlocked: false, bank };
    }
    return {
      ok: true,
      newlyUnlocked: true,
      bank: {
        ...bank,
        unlocked: [...bank.unlocked, id],
        equipped: id,
      },
    };
  }
  if (
    bank.bones < def.costBones ||
    bank.chickens < def.costChickens ||
    bank.salmon < def.costSalmon
  ) {
    return { ok: false, newlyUnlocked: false, bank };
  }
  return {
    ok: true,
    newlyUnlocked: true,
    bank: {
      ...bank,
      bones: bank.bones - def.costBones,
      chickens: bank.chickens - def.costChickens,
      salmon: bank.salmon - def.costSalmon,
      unlocked: [...bank.unlocked, id],
      equipped: id,
    },
  };
}

export function canAffordAnyDogSkin(
  bank: TreatBank,
  dogRoster: DogRosterProfile
): boolean {
  return DOG_SKINS.some(
    (s) =>
      !dogRoster.unlockedSkins.includes(s.id) &&
      s.costBones > 0 &&
      bank.bones >= s.costBones
  );
}

export function canAffordAnyAccessory(
  bank: TreatBank,
  dogRoster?: DogRosterProfile
): boolean {
  const hasHat = ACCESSORIES.some(
    (a) =>
      !bank.unlocked.includes(a.id) &&
      bank.bones >= a.costBones &&
      bank.chickens >= a.costChickens &&
      bank.salmon >= a.costSalmon
  );
  if (hasHat) return true;
  return dogRoster ? canAffordAnyDogSkin(bank, dogRoster) : false;
}

export function canAffordAnyDogBreed(
  bank: TreatBank,
  dogRoster: DogRosterProfile
): boolean {
  return DOG_BREEDS.some(
    (d) =>
      !dogRoster.unlocked.includes(d.id) &&
      d.costBones > 0 &&
      bank.bones >= d.costBones
  );
}

export function canAffordAnyClosetItem(
  bank: TreatBank,
  dogRoster: DogRosterProfile
): boolean {
  return canAffordAnyAccessory(bank, dogRoster) || canAffordAnyDogBreed(bank, dogRoster);
}


