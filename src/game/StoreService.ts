import {
  CONSUMABLE_IDS,
  DOG_BREEDS,
  DOG_SKINS,
  STORAGE_KEYS,
  computeBundlePayout,
  getStoreProductBySku,
} from './config';
import type {
  AccessoryId,
  BillingMode,
  BillingProvider,
  BillingPurchaseResult,
  BillingRestoreResult,
  BundlePayoutPreview,
  ConsumableId,
  ConsumableInventory,
  DogBreedId,
  DogRosterProfile,
  SkinId,
  StoreEntitlementsProfile,
  StorePurchaseOutcome,
  StoreRestoreOutcome,
  TreatBank,
} from './types';

type MinimalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getDefaultStorage(): MinimalStorage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createDefaultStoreEntitlements(): StoreEntitlementsProfile {
  return {
    purchasedSkus: [],
  };
}

export function normalizeStoreEntitlements(raw: unknown): StoreEntitlementsProfile {
  if (!raw || typeof raw !== 'object') {
    return createDefaultStoreEntitlements();
  }
  const obj = raw as Record<string, unknown>;
  const seen = new Set<string>();
  const purchasedSkus: string[] = [];
  if (Array.isArray(obj.purchasedSkus)) {
    for (const entry of obj.purchasedSkus) {
      if (typeof entry === 'string' && entry.trim().length > 0 && !seen.has(entry)) {
        seen.add(entry);
        purchasedSkus.push(entry);
      }
    }
  }
  const lastRestoredAt =
    typeof obj.lastRestoredAt === 'number' && Number.isFinite(obj.lastRestoredAt) && obj.lastRestoredAt > 0
      ? Math.floor(obj.lastRestoredAt)
      : undefined;
  return lastRestoredAt !== undefined ? { purchasedSkus, lastRestoredAt } : { purchasedSkus };
}

export function loadStoreEntitlements(
  storage: MinimalStorage | null = getDefaultStorage()
): StoreEntitlementsProfile {
  if (!storage) return createDefaultStoreEntitlements();
  try {
    const raw = storage.getItem(STORAGE_KEYS.storeEntitlements);
    if (!raw) return createDefaultStoreEntitlements();
    return normalizeStoreEntitlements(JSON.parse(raw));
  } catch {
    return createDefaultStoreEntitlements();
  }
}

export function saveStoreEntitlements(
  profile: StoreEntitlementsProfile,
  storage: MinimalStorage | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    const normalized = normalizeStoreEntitlements(profile);
    storage.setItem(STORAGE_KEYS.storeEntitlements, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function isNonConsumableStoreSku(sku: string): boolean {
  const product = getStoreProductBySku(sku);
  if (!product) return false;
  return product.kind === 'bundle' || product.kind === 'dog_unlock' || product.kind === 'skin_unlock';
}

/**
 * Default web/PWA billing provider.
 * Clearly surfaces that live cash purchases require the native mobile store
 * wrapper (Google Play / Apple App Store) without ever mutating player state.
 */
export class WebPreviewBillingProvider implements BillingProvider {
  public readonly mode: BillingMode = 'web_preview';

  public async purchase(sku: string): Promise<BillingPurchaseResult> {
    return {
      status: 'preview_unavailable',
      sku,
      message: 'In-app purchases open in the native mobile app store.',
    };
  }

  public async restorePurchases(): Promise<BillingRestoreResult> {
    return {
      status: 'preview_unavailable',
      restoredSkus: [],
      message: 'Restore Purchases is available in the native mobile app store.',
    };
  }
}

/**
 * Dev/Test Mode simulated billing provider.
 * Active ONLY when Dev/Test Mode is explicitly enabled (`?devStore=1` or secret
 * 5-tap gesture on `#pause-build-stamp`).
 */
export class SimulatedDevBillingProvider implements BillingProvider {
  public readonly mode: BillingMode = 'dev_simulated';
  private txCounter = 1;
  private readonly getPersistedSkus: () => readonly string[];

  constructor(getPersistedSkus: () => readonly string[]) {
    this.getPersistedSkus = getPersistedSkus;
  }

  public async purchase(sku: string): Promise<BillingPurchaseResult> {
    const product = getStoreProductBySku(sku);
    if (!product) {
      return {
        status: 'error',
        sku,
        message: `Unknown store SKU: ${sku}`,
      };
    }
    const txId = `dev_tx_${Date.now()}_${this.txCounter++}`;
    return {
      status: 'purchased',
      sku,
      transactionId: txId,
      message: 'Simulated Dev/Test purchase succeeded.',
    };
  }

  public async restorePurchases(): Promise<BillingRestoreResult> {
    const restoredSkus = this.getPersistedSkus().filter((sku) => isNonConsumableStoreSku(sku));
    return {
      status: 'restored',
      restoredSkus: [...new Set(restoredSkus)],
      message:
        restoredSkus.length > 0
          ? `Restored ${restoredSkus.length} simulated entitlement(s).`
          : 'No non-consumable purchases found to restore.',
    };
  }
}

/**
 * Pluggable StoreService facade.
 *
 * Swap hook for native mobile launch (Capacitor + RevenueCat / Google Play Billing /
 * Apple StoreKit): call `storeService.setBillingProvider(nativeAdapter)` once at boot
 * and the rest of the catalog, fulfillment, duplicate-item conversion, and restore
 * logic continues working unchanged.
 */
export class StoreService {
  private readonly webPreviewProvider: BillingProvider;
  private readonly simulatedProvider: BillingProvider;
  private customProvider: BillingProvider | null = null;

  constructor(getPersistedSkus: () => readonly string[] = () => loadStoreEntitlements().purchasedSkus) {
    this.webPreviewProvider = new WebPreviewBillingProvider();
    this.simulatedProvider = new SimulatedDevBillingProvider(getPersistedSkus);
  }

  /**
   * Single-file swap hook for RevenueCat / Google Play Billing / Apple StoreKit.
   * Pass `null` to revert to the built-in WebPreview / SimulatedDev fallback.
   */
  public setBillingProvider(provider: BillingProvider | null): void {
    this.customProvider = provider;
  }

  private resolveProvider(devTestMode: boolean): BillingProvider {
    if (this.customProvider) return this.customProvider;
    return devTestMode ? this.simulatedProvider : this.webPreviewProvider;
  }

  public getEffectiveBillingMode(devTestMode: boolean): BillingMode {
    return this.resolveProvider(devTestMode).mode;
  }

  public async purchaseSku(sku: string, devTestMode: boolean): Promise<BillingPurchaseResult> {
    const product = getStoreProductBySku(sku);
    if (!product) {
      return {
        status: 'error',
        sku,
        message: `Unknown store SKU: ${sku}`,
      };
    }
    return this.resolveProvider(devTestMode).purchase(sku);
  }

  public async restorePurchases(devTestMode: boolean): Promise<BillingRestoreResult> {
    return this.resolveProvider(devTestMode).restorePurchases();
  }
}

export interface StoreFulfillmentState {
  bank: TreatBank;
  dogRoster: DogRosterProfile;
  consumables: ConsumableInventory;
  entitlements: StoreEntitlementsProfile;
}

export function isStoreSkuAlreadyOwned(sku: string, state: StoreFulfillmentState): boolean {
  const product = getStoreProductBySku(sku);
  if (!product) return false;
  if (product.kind === 'bundle') {
    return product.oneTime && state.entitlements.purchasedSkus.includes(product.sku);
  }
  if (product.kind === 'dog_unlock') {
    return state.dogRoster.unlocked.includes(product.breedId);
  }
  if (product.kind === 'skin_unlock') {
    return state.dogRoster.unlockedSkins.includes(product.skinId);
  }
  return false;
}

function addOrderedUnique<T extends string>(
  existing: readonly T[],
  toAdd: readonly T[],
  catalogOrder: readonly T[]
): T[] {
  const set = new Set<T>(existing);
  for (const id of toAdd) set.add(id);
  return catalogOrder.filter((id) => set.has(id));
}

export function applyStoreProductPurchase(
  sku: string,
  state: StoreFulfillmentState,
  billing: BillingPurchaseResult
): {
  state: StoreFulfillmentState;
  outcome: StorePurchaseOutcome;
} {
  const emptyOutcome: StorePurchaseOutcome = {
    billing,
    grantedBones: 0,
    grantedDogBreeds: [],
    grantedSkins: [],
    grantedAccessories: [],
    grantedConsumables: {},
  };
  if (billing.status !== 'purchased') {
    return { state, outcome: emptyOutcome };
  }

  const product = getStoreProductBySku(sku);
  if (!product) {
    return {
      state,
      outcome: {
        ...emptyOutcome,
        billing: { status: 'error', sku, message: `Unknown store SKU: ${sku}` },
      },
    };
  }

  const nextBank: TreatBank = {
    ...state.bank,
    unlocked: [...state.bank.unlocked],
  };
  const nextRoster: DogRosterProfile = {
    unlocked: [...state.dogRoster.unlocked],
    equipped: state.dogRoster.equipped,
    unlockedSkins: [...state.dogRoster.unlockedSkins],
    equippedSkin: state.dogRoster.equippedSkin,
  };
  const nextConsumables: ConsumableInventory = { ...state.consumables };
  const nextPurchased = new Set<string>(state.entitlements.purchasedSkus);

  let grantedBones = 0;
  let grantedDogBreeds: DogBreedId[] = [];
  let grantedSkins: SkinId[] = [];
  let grantedAccessories: AccessoryId[] = [];
  const grantedConsumables: Partial<Record<ConsumableId, number>> = {};
  let payout: BundlePayoutPreview | undefined;

  if (product.kind === 'bone_pack') {
    grantedBones = Math.max(0, Math.floor(product.bones));
    nextBank.bones += grantedBones;
  } else if (product.kind === 'dog_unlock') {
    if (!nextRoster.unlocked.includes(product.breedId)) {
      grantedDogBreeds = [product.breedId];
      nextRoster.unlocked = addOrderedUnique(
        nextRoster.unlocked,
        grantedDogBreeds,
        DOG_BREEDS.map((d) => d.id)
      );
    }
    nextPurchased.add(product.sku);
  } else if (product.kind === 'skin_unlock') {
    if (!nextRoster.unlockedSkins.includes(product.skinId)) {
      grantedSkins = [product.skinId];
      nextRoster.unlockedSkins = addOrderedUnique(
        nextRoster.unlockedSkins,
        grantedSkins,
        DOG_SKINS.map((s) => s.id)
      );
    }
    nextPurchased.add(product.sku);
  } else if (product.kind === 'bundle') {
    payout = computeBundlePayout(
      product,
      nextRoster.unlocked,
      nextRoster.unlockedSkins,
      nextBank.unlocked
    );
    grantedBones = payout.totalBones;
    nextBank.bones += grantedBones;

    if (payout.newDogBreeds.length > 0) {
      grantedDogBreeds = [...payout.newDogBreeds];
      nextRoster.unlocked = addOrderedUnique(
        nextRoster.unlocked,
        grantedDogBreeds,
        DOG_BREEDS.map((d) => d.id)
      );
    }
    if (payout.newSkins.length > 0) {
      grantedSkins = [...payout.newSkins];
      nextRoster.unlockedSkins = addOrderedUnique(
        nextRoster.unlockedSkins,
        grantedSkins,
        DOG_SKINS.map((s) => s.id)
      );
    }
    if (payout.newAccessories.length > 0) {
      grantedAccessories = [...payout.newAccessories];
      const accSet = new Set<AccessoryId>(nextBank.unlocked);
      for (const accId of grantedAccessories) accSet.add(accId);
      nextBank.unlocked = [...accSet];
    }
    for (const cId of CONSUMABLE_IDS) {
      const qty = Math.max(0, Math.floor(payout.consumables[cId] ?? 0));
      if (qty > 0) {
        grantedConsumables[cId] = qty;
        nextConsumables[cId] = (nextConsumables[cId] ?? 0) + qty;
      }
    }
    if (product.oneTime) {
      nextPurchased.add(product.sku);
    }
  }

  const nextEntitlements: StoreEntitlementsProfile = {
    ...state.entitlements,
    purchasedSkus: [...nextPurchased],
  };

  return {
    state: {
      bank: nextBank,
      dogRoster: nextRoster,
      consumables: nextConsumables,
      entitlements: nextEntitlements,
    },
    outcome: {
      billing,
      payout,
      grantedBones,
      grantedDogBreeds,
      grantedSkins,
      grantedAccessories,
      grantedConsumables,
    },
  };
}

/**
 * Idempotently restores ONLY missing non-consumable unlocks (dogs, skins, accessories)
 * for restored SKUs. Never double-grants consumable bones or boost packs.
 */
export function applyStoreRestore(
  billing: BillingRestoreResult,
  state: StoreFulfillmentState,
  nowMs: number = Date.now()
): {
  state: StoreFulfillmentState;
  outcome: StoreRestoreOutcome;
} {
  if (billing.status !== 'restored') {
    return {
      state,
      outcome: {
        billing,
        newlyRestoredDogs: [],
        newlyRestoredSkins: [],
        newlyRestoredAccessories: [],
      },
    };
  }

  const nextBank: TreatBank = {
    ...state.bank,
    unlocked: [...state.bank.unlocked],
  };
  const nextRoster: DogRosterProfile = {
    unlocked: [...state.dogRoster.unlocked],
    equipped: state.dogRoster.equipped,
    unlockedSkins: [...state.dogRoster.unlockedSkins],
    equippedSkin: state.dogRoster.equippedSkin,
  };
  const nextPurchased = new Set<string>(state.entitlements.purchasedSkus);
  const accSet = new Set<AccessoryId>(nextBank.unlocked);

  const newlyRestoredDogs: DogBreedId[] = [];
  const newlyRestoredSkins: SkinId[] = [];
  const newlyRestoredAccessories: AccessoryId[] = [];

  for (const sku of billing.restoredSkus) {
    const product = getStoreProductBySku(sku);
    if (!product || !isNonConsumableStoreSku(sku)) continue;
    nextPurchased.add(product.sku);

    if (product.kind === 'dog_unlock') {
      if (!nextRoster.unlocked.includes(product.breedId)) {
        nextRoster.unlocked.push(product.breedId);
        newlyRestoredDogs.push(product.breedId);
      }
    } else if (product.kind === 'skin_unlock') {
      if (!nextRoster.unlockedSkins.includes(product.skinId)) {
        nextRoster.unlockedSkins.push(product.skinId);
        newlyRestoredSkins.push(product.skinId);
      }
    } else if (product.kind === 'bundle') {
      for (const breedId of product.items.dogBreeds ?? []) {
        if (!nextRoster.unlocked.includes(breedId)) {
          nextRoster.unlocked.push(breedId);
          newlyRestoredDogs.push(breedId);
        }
      }
      for (const skinId of product.items.skins ?? []) {
        if (!nextRoster.unlockedSkins.includes(skinId)) {
          nextRoster.unlockedSkins.push(skinId);
          newlyRestoredSkins.push(skinId);
        }
      }
      for (const accId of product.items.accessories ?? []) {
        if (!accSet.has(accId)) {
          accSet.add(accId);
          newlyRestoredAccessories.push(accId);
        }
      }
    }
  }

  nextRoster.unlocked = addOrderedUnique(
    nextRoster.unlocked,
    [],
    DOG_BREEDS.map((d) => d.id)
  );
  nextRoster.unlockedSkins = addOrderedUnique(
    nextRoster.unlockedSkins,
    [],
    DOG_SKINS.map((s) => s.id)
  );
  nextBank.unlocked = [...accSet];

  const nextEntitlements: StoreEntitlementsProfile = {
    purchasedSkus: [...nextPurchased],
    lastRestoredAt: Math.floor(nowMs),
  };

  return {
    state: {
      bank: nextBank,
      dogRoster: nextRoster,
      consumables: { ...state.consumables },
      entitlements: nextEntitlements,
    },
    outcome: {
      billing,
      newlyRestoredDogs,
      newlyRestoredSkins,
      newlyRestoredAccessories,
    },
  };
}

export function formatStorePurchaseToast(
  productName: string,
  outcome: StorePurchaseOutcome
): string {
  if (outcome.billing.status === 'already_owned') {
    return '✓ Already owned!';
  }
  if (outcome.billing.status !== 'purchased') {
    return outcome.billing.message ?? 'Purchase unavailable.';
  }
  if (outcome.payout) {
    const parts: string[] = [`🎉 ${productName} Unlocked!`];
    if (outcome.grantedBones > 0) {
      parts.push(`+${outcome.grantedBones.toLocaleString()} 🦴`);
    }
    if (outcome.payout.duplicateBonusBones > 0) {
      parts.push(
        `(incl. +${outcome.payout.duplicateBonusBones.toLocaleString()} duplicate bonus!)`
      );
    } else {
      const totalBoosts = Object.values(outcome.grantedConsumables).reduce(
        (sum, qty) => sum + (qty ?? 0),
        0
      );
      if (totalBoosts > 0) {
        parts.push(`+${totalBoosts} Boosts`);
      }
    }
    return parts.join(' ');
  }
  if (outcome.grantedDogBreeds.length > 0 || outcome.grantedSkins.length > 0) {
    return `🎉 ${productName} Unlocked & Equipped!`;
  }
  if (outcome.grantedBones > 0) {
    return `🎉 ${productName} Unlocked! +${outcome.grantedBones.toLocaleString()} 🦴`;
  }
  return `🎉 ${productName} Unlocked!`;
}

export function formatStoreRestoreToast(outcome: StoreRestoreOutcome): string {
  const total =
    outcome.newlyRestoredDogs.length +
    outcome.newlyRestoredSkins.length +
    outcome.newlyRestoredAccessories.length;
  return total > 0
    ? `✅ Restored ${total} unlock${total === 1 ? '' : 's'}!`
    : '✅ All purchases are already up to date!';
}
