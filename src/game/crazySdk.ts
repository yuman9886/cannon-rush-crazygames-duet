// CrazyGames HTML5 SDK v3 safe wrapper.
// Every call is guarded: SDK missing (local dev, AdBlock, Basic Launch) must never crash the game.

export type CgEnvironment = 'crazygames' | 'local' | 'disabled';
export type CgAdType = 'rewarded' | 'midgame';

interface CgAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (err: unknown) => void;
}

interface CgSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

interface CgSdk {
  init?: () => Promise<void>;
  environment?: CgEnvironment;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    settings?: CgSettings;
    addSettingsChangeListener?: (fn: (s: CgSettings) => void) => void;
  };
  ad?: {
    requestAd?: (type: CgAdType, cb: CgAdCallbacks) => void;
  };
  data?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
  };
  banner?: {
    requestBanner?: (opts: { id: string; width: number; height: number }) => Promise<void> | void;
    clearBanner?: (id: string) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CgSdk };
  }
}

const INIT_TIMEOUT_MS = 2500;

let sdk: CgSdk | null = null;
let env: CgEnvironment = 'disabled';
let initPromise: Promise<CgEnvironment> | null = null;
let gameplayActive = false;
let loadingActive = false;
let adActive = false;

function rawSdk(): CgSdk | null {
  try {
    return window.CrazyGames?.SDK ?? null;
  } catch {
    return null;
  }
}

export function getCgEnvironment(): CgEnvironment {
  return env;
}

/** True when ads/banners/events can actually be routed through the SDK ('crazygames' or 'local' QA tool). */
export function isCgSdkActive(): boolean {
  return sdk !== null && (env === 'crazygames' || env === 'local');
}

export function isCgAdActive(): boolean {
  return adActive;
}

export function initCrazySdk(onMuteChange?: (muted: boolean) => void): Promise<CgEnvironment> {
  if (initPromise) return initPromise;
  initPromise = (async (): Promise<CgEnvironment> => {
    const cand = rawSdk();
    if (!cand || typeof cand.init !== 'function') return 'disabled';
    try {
      const ok = await Promise.race<boolean>([
        cand
          .init()
          .then(() => true)
          .catch(() => false),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), INIT_TIMEOUT_MS)),
      ]);
      if (!ok) return 'disabled';
      const e = cand.environment;
      env = e === 'crazygames' || e === 'local' ? e : 'disabled';
      if (env === 'disabled') return env;
      sdk = cand;
      // Probe the Data module once, so a disabled module is detected before progress is loaded.
      try {
        cand.data?.getItem?.('cannon_rush_cg_v1');
      } catch {
        markDataBroken();
      }
      if (onMuteChange) {
        try {
          const muted = cand.game?.settings?.muteAudio;
          if (typeof muted === 'boolean') onMuteChange(muted);
          cand.game?.addSettingsChangeListener?.((st) => {
            if (typeof st?.muteAudio === 'boolean') onMuteChange(st.muteAudio);
          });
        } catch {
          // ignore settings errors
        }
      }
      return env;
    } catch {
      sdk = null;
      env = 'disabled';
      return env;
    }
  })();
  return initPromise;
}

function safe(fn: (s: CgSdk) => void): void {
  if (!sdk || env === 'disabled') return;
  try {
    fn(sdk);
  } catch {
    // never let SDK errors bubble into gameplay
  }
}

export function cgLoadingStart(): void {
  // Only latch the flag once the SDK is live, so a call made before init finishes is retried later.
  if (!isCgSdkActive()) return;
  if (loadingActive) return;
  loadingActive = true;
  safe((s) => s.game?.loadingStart?.());
}

export function cgLoadingStop(): void {
  if (!loadingActive) return;
  loadingActive = false;
  safe((s) => s.game?.loadingStop?.());
}

export function cgGameplayStart(): void {
  // Only latch the flag once the SDK is live, so a call made before init finishes is retried later.
  if (!isCgSdkActive()) return;
  if (gameplayActive || adActive) return;
  gameplayActive = true;
  safe((s) => s.game?.gameplayStart?.());
}

export function cgGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  safe((s) => s.game?.gameplayStop?.());
}

export function isCgGameplayActive(): boolean {
  return gameplayActive;
}

export function cgHappytime(): void {
  safe((s) => s.game?.happytime?.());
}

export function cgRequestAd(
  type: CgAdType,
  hooks: { onStart?: () => void; onEnd?: () => void } = {},
): Promise<{ ok: boolean; reason: string }> {
  if (!sdk || !isCgSdkActive() || typeof sdk.ad?.requestAd !== 'function') {
    return Promise.resolve({ ok: false, reason: 'no_sdk' });
  }
  if (adActive) return Promise.resolve({ ok: false, reason: 'busy' });
  const api = sdk;
  return new Promise((resolve) => {
    let started = false;
    let settled = false;
    const finish = (ok: boolean, reason: string): void => {
      if (settled) return;
      settled = true;
      adActive = false;
      if (started) {
        try {
          hooks.onEnd?.();
        } catch {
          // ignore hook errors
        }
      }
      resolve({ ok, reason });
    };
    try {
      adActive = true;
      api.ad!.requestAd!(type, {
        adStarted: () => {
          if (started || settled) return;
          started = true;
          try {
            hooks.onStart?.();
          } catch {
            // ignore hook errors
          }
        },
        adFinished: () => finish(true, 'finished'),
        adError: (err) => {
          let code = 'error';
          try {
            const c = (err as { code?: unknown } | null)?.code;
            if (typeof c === 'string' && c) code = c;
          } catch {
            // ignore
          }
          finish(false, code);
        },
      });
    } catch {
      finish(false, 'exception');
    }
  });
}

const bannerShown = new Set<string>();
const bannerLastReqAt = new Map<string, number>();
// CrazyGames policy: a banner slot must not be refreshed more often than once per 60s.
const BANNER_MIN_REFRESH_MS = 60_000;

export function cgRequestBanner(containerId: string, w: number, h: number): void {
  if (!sdk || !isCgSdkActive()) return;
  if (bannerShown.has(containerId)) return;
  const el = document.getElementById(containerId);
  if (!el || el.offsetParent === null) return;
  const now = Date.now();
  if (now - (bannerLastReqAt.get(containerId) ?? 0) < BANNER_MIN_REFRESH_MS) return;
  bannerLastReqAt.set(containerId, now);
  bannerShown.add(containerId);
  try {
    const r = sdk.banner?.requestBanner?.({ id: containerId, width: w, height: h });
    if (r && typeof (r as Promise<void>).catch === 'function') {
      (r as Promise<void>).catch(() => {
        bannerShown.delete(containerId);
      });
    }
  } catch {
    bannerShown.delete(containerId);
  }
}

export function cgClearBanner(containerId: string): void {
  bannerShown.delete(containerId);
  if (!sdk || !isCgSdkActive()) return;
  try {
    sdk.banner?.clearBanner?.(containerId);
  } catch {
    // ignore
  }
}

/** Data module (cloud save): available after init in 'crazygames' and 'local' (QA tool) environments. */
// Set when a Data module call throws (e.g. dataModuleDisabled when "Data Module" progress save was not
// chosen at submission). Storage then falls back to localStorage so progress is never lost on reload.
let dataBroken = false;

function markDataBroken(): void {
  dataBroken = true;
}

export function isCgDataActive(): boolean {
  return (
    !dataBroken &&
    isCgSdkActive() &&
    typeof sdk?.data?.getItem === 'function' &&
    typeof sdk?.data?.setItem === 'function'
  );
}

export function cgDataGet(key: string): string | null {
  if (!isCgDataActive()) return null;
  try {
    const v = sdk!.data!.getItem!(key);
    return typeof v === 'string' ? v : null;
  } catch {
    markDataBroken();
    return null;
  }
}

export function cgDataSet(key: string, value: string): boolean {
  if (!isCgDataActive()) return false;
  try {
    sdk!.data!.setItem!(key, value);
    return true;
  } catch {
    markDataBroken();
    return false;
  }
}

export function cgDataRemove(key: string): void {
  if (!isCgDataActive()) return;
  try {
    sdk!.data!.removeItem?.(key);
  } catch {
    markDataBroken();
    // ignore
  }
}
