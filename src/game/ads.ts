// Shared ad bridge.
// AD_MODE 'crazygames' routes rewarded and midgame ads through the CrazyGames SDK v3 when it is
// available ('crazygames' or 'local' environment). With no SDK, rewarded ads fall back to the 3s
// simulated modal (#adSimModal) only in dev builds or the dev sandbox; in a production build they are
// reported as unavailable so the UI can hide them. Only ads requested through the SDK are ever shown.
//
// Availability: during CrazyGames Basic Launch (ads disabled), with an ad blocker or with no fill the
// SDK answers adError. After an error, rewarded offers are hidden for REWARDED_RETRY_MS so that no
// rewarded button stays clickable while it can do nothing.
import { cgRequestAd, isCgSdkActive } from './crazySdk';

export type AdPlacement = 'gem_refill' | 'battle_revive' | 'double_gold' | 'shop_ruby' | 'daily_checkin_2x';

// Ads are OFF by default: CrazyGames Basic Launch runs with ads disabled, and a rewarded button that
// cannot serve an ad is not allowed there. Build with `npm run build:ads` (VITE_AD_MODE=crazygames,
// see .env.ads) once the game reaches Full Launch.
type AdMode = 'crazygames' | 'simulated' | 'disabled';
const ENV_AD_MODE = String(import.meta.env.VITE_AD_MODE ?? '');
export const AD_MODE: AdMode =
  ENV_AD_MODE === 'crazygames' || ENV_AD_MODE === 'simulated' ? ENV_AD_MODE : 'disabled';
export const AD_SIM_DURATION_SEC = 3;
export const AD_REWARD_ENABLED = AD_MODE !== 'disabled';

const REWARDED_RETRY_MS = 5 * 60_000;
/** Midgame ads are skipped this long after a rewarded ad, so ads are never chained. */
const MIDGAME_AFTER_REWARDED_GAP_MS = 90_000;

let rewardedOffUntil = 0;
/** Set when the SDK says ads are disabled for this game (e.g. Basic Launch): no rewarded offers for the rest of the session. */
let rewardedOffForSession = false;
let lastRewardedAt = 0;
const availabilityListeners = new Set<() => void>();

/** Subscribe to rewarded-ad availability changes (e.g. to re-render ad buttons). */
export function onRewardedAvailabilityChange(fn: () => void): void {
  availabilityListeners.add(fn);
}

function notifyAvailability(): void {
  for (const fn of availabilityListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

/**
 * Whether rewarded offers (buttons, revive prompt) should be shown right now.
 * Pass devSim=true in the dev sandbox to always allow the simulated modal.
 */
export function isRewardedAdAvailable(devSim = false): boolean {
  if (devSim) return true;
  if (AD_MODE === 'disabled') return false;
  if (import.meta.env.DEV) return true;
  if (rewardedOffForSession) return false;
  if (AD_MODE === 'simulated') return true;
  return isCgSdkActive() && Date.now() >= rewardedOffUntil;
}

function markRewardedUnavailable(): void {
  rewardedOffUntil = Date.now() + REWARDED_RETRY_MS;
  notifyAvailability();
  window.setTimeout(notifyAvailability, REWARDED_RETRY_MS + 50);
}

export interface AdRewardResult {
  rewarded: boolean;
  reason?: 'completed' | 'dismissed' | 'disabled' | 'busy' | 'unavailable';
}

/** Battle/audio hooks wired by main.ts: pause + mute on ad start, restore on ad end. */
export interface AdLifecycleHooks {
  onAdStart?: () => void;
  onAdEnd?: () => void;
  onAdUnavailable?: () => void;
}

let lifecycle: AdLifecycleHooks = {};

export function setAdLifecycleHooks(h: AdLifecycleHooks): void {
  lifecycle = h;
}

const PLACEMENT_COPY: Record<AdPlacement, { title: string; msg: string }> = {
  gem_refill: { title: '💎 Refill Power Gems', msg: '💎 Preparing a full Power Gem refill…' },
  battle_revive: { title: '🔄 Revive', msg: '🔄 Preparing your revive…' },
  double_gold: { title: '2× Gold', msg: 'Preparing 2× loot…' },
  shop_ruby: { title: 'Free Royal Rubies', msg: 'Preparing your free Royal Rubies…' },
  daily_checkin_2x: { title: '2× Daily Reward', msg: 'Preparing your 2× daily reward…' },
};

let adBusy = false;

function runSimulatedAd(placement: AdPlacement): Promise<AdRewardResult> {
  const modal = document.getElementById('adSimModal');
  const titleEl = document.getElementById('adSimTitle');
  const msgEl = document.getElementById('adSimMsg');
  const countEl = document.getElementById('adSimCount');
  const barEl = document.getElementById('adSimBar');
  const cancelBtn = document.getElementById('btnAdSimCancel');
  if (!modal) return Promise.resolve({ rewarded: true, reason: 'completed' });
  const copy = PLACEMENT_COPY[placement];
  if (titleEl) titleEl.textContent = copy.title;
  if (msgEl) msgEl.textContent = copy.msg;
  if (countEl) countEl.textContent = `${AD_SIM_DURATION_SEC}s`;
  if (barEl) barEl.style.width = '0%';
  modal.classList.remove('hidden');

  return new Promise<AdRewardResult>((resolve) => {
    const startAt = performance.now();
    const totalMs = AD_SIM_DURATION_SEC * 1000;
    let timer = 0;
    let doneTimer = 0;
    const cleanup = (): void => {
      window.clearInterval(timer);
      window.clearTimeout(doneTimer);
      cancelBtn?.removeEventListener('click', onCancel);
      modal.classList.add('hidden');
    };
    const onCancel = (e: Event): void => {
      e.stopPropagation();
      cleanup();
      resolve({ rewarded: false, reason: 'dismissed' });
    };
    cancelBtn?.addEventListener('click', onCancel);
    timer = window.setInterval(() => {
      const elapsed = performance.now() - startAt;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;
      if (elapsed >= totalMs) {
        window.clearInterval(timer);
        if (countEl) countEl.textContent = '✅ Reward granted!';
        doneTimer = window.setTimeout(() => {
          cleanup();
          resolve({ rewarded: true, reason: 'completed' });
        }, 350);
        return;
      }
      if (countEl) countEl.textContent = `${Math.max(1, Math.ceil((totalMs - elapsed) / 1000))}s`;
    }, 100);
  });
}

async function runSdkAd(type: 'rewarded' | 'midgame'): Promise<{ ok: boolean; reason: string }> {
  return cgRequestAd(type, {
    onStart: () => lifecycle.onAdStart?.(),
    onEnd: () => lifecycle.onAdEnd?.(),
  });
}

export async function requestRewardedAd(placement: AdPlacement, _devSim?: boolean): Promise<AdRewardResult> {
  if (adBusy) return { rewarded: false, reason: 'busy' };
  if (AD_MODE === 'disabled' && !_devSim) return { rewarded: false, reason: 'disabled' };
  adBusy = true;
  try {
    if (AD_MODE === 'crazygames' && isCgSdkActive()) {
      const res = await runSdkAd('rewarded');
      // adError (ads disabled in Basic Launch, no fill, AdBlock): never grant the reward, and hide
      // rewarded offers for a while so the buttons don't keep doing nothing.
      if (res.ok) {
        lastRewardedAt = Date.now();
        return { rewarded: true, reason: 'completed' };
      }
      if (res.reason === 'adsDisabled') rewardedOffForSession = true;
      markRewardedUnavailable();
      lifecycle.onAdUnavailable?.();
      return { rewarded: false, reason: 'unavailable' };
    }
    if (!isRewardedAdAvailable(_devSim)) {
      lifecycle.onAdUnavailable?.();
      return { rewarded: false, reason: 'unavailable' };
    }
    // Dev build / dev sandbox without the SDK: simulated placeholder modal.
    const sim = await runSimulatedAd(placement);
    if (sim.rewarded) lastRewardedAt = Date.now();
    return sim;
  } finally {
    adBusy = false;
  }
}

let blockerEl: HTMLDivElement | null = null;

function setUiBlocked(on: boolean): void {
  if (on) {
    if (!blockerEl) {
      blockerEl = document.createElement('div');
      blockerEl.id = 'adUiBlocker';
      blockerEl.style.cssText = 'position:fixed;inset:0;z-index:9999;background:transparent;touch-action:none;';
      blockerEl.addEventListener('pointerdown', (e) => e.preventDefault());
    }
    if (!blockerEl.isConnected) document.body.appendChild(blockerEl);
  } else {
    blockerEl?.remove();
  }
}

/**
 * Midgame (interstitial) ad at a natural break, e.g. between stages. Resolves when the game may go on:
 * after the ad finishes, or right away on adError (including the SDK's 3-minute adCooldown, Basic
 * Launch, no fill or AdBlock). The UI is blocked while the ad is requested and shown.
 * Never shown without the SDK, and skipped shortly after a rewarded ad so ads are not chained.
 */
export async function requestMidgameAd(): Promise<void> {
  if (AD_MODE !== 'crazygames' || !isCgSdkActive() || adBusy) return;
  if (Date.now() - lastRewardedAt < MIDGAME_AFTER_REWARDED_GAP_MS) return;
  adBusy = true;
  setUiBlocked(true);
  try {
    await runSdkAd('midgame');
  } finally {
    setUiBlocked(false);
    adBusy = false;
  }
}
