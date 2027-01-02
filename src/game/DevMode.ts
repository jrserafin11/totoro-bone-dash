import { STORAGE_KEYS } from './config';

export const DEV_TAP_REQUIRED_COUNT = 5;
export const DEV_TAP_WINDOW_MS = 3000;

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

function getDefaultSearch(): string {
  try {
    if (typeof window !== 'undefined' && window.location) {
      return window.location.search ?? '';
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Resolves whether Dev/Test Mode is active at boot.
 * - Defaults strictly to `false` on fresh/live builds.
 * - `?devStore=1` enables & persists it to `STORAGE_KEYS.devTestMode`.
 * - `?devStore=0` disables & clears `STORAGE_KEYS.devTestMode`.
 * - Otherwise reads the persisted flag from storage.
 */
export function resolveInitialDevTestMode(
  search: string = getDefaultSearch(),
  storage: MinimalStorage | null = getDefaultStorage()
): boolean {
  try {
    const params = new URLSearchParams(search);
    const rawParam = params.get('devStore');
    if (rawParam === '1') {
      setDevTestMode(true, storage);
      return true;
    }
    if (rawParam === '0') {
      setDevTestMode(false, storage);
      return false;
    }
  } catch {
    // Ignore malformed query strings
  }
  if (!storage) return false;
  try {
    return storage.getItem(STORAGE_KEYS.devTestMode) === '1';
  } catch {
    return false;
  }
}

export function setDevTestMode(
  enabled: boolean,
  storage: MinimalStorage | null = getDefaultStorage()
): boolean {
  if (storage) {
    try {
      if (enabled) {
        storage.setItem(STORAGE_KEYS.devTestMode, '1');
      } else {
        storage.removeItem(STORAGE_KEYS.devTestMode);
      }
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
  return enabled;
}

export interface DevTapTracker {
  tap: (nowMs?: number) => { activated: boolean; count: number; remaining: number };
  reset: () => void;
}

/**
 * Sliding-window multi-tap tracker used for the secret 5-tap gesture on
 * `#pause-build-stamp` inside `#pause-modal` (works inside installed PWAs
 * without a URL bar).
 */
export function createDevTapTracker(
  requiredTaps: number = DEV_TAP_REQUIRED_COUNT,
  windowMs: number = DEV_TAP_WINDOW_MS
): DevTapTracker {
  const safeRequired = Math.max(1, Math.floor(requiredTaps));
  const safeWindow = Math.max(250, Math.floor(windowMs));
  let timestamps: number[] = [];

  return {
    tap(nowMs: number = Date.now()) {
      const cutoff = nowMs - safeWindow;
      timestamps = timestamps.filter((ts) => ts >= cutoff && ts <= nowMs + 100);
      timestamps.push(nowMs);
      const count = timestamps.length;
      if (count >= safeRequired) {
        timestamps = [];
        return { activated: true, count: safeRequired, remaining: 0 };
      }
      return {
        activated: false,
        count,
        remaining: safeRequired - count,
      };
    },
    reset() {
      timestamps = [];
    },
  };
}
