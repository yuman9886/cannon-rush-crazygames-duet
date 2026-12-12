// Persistent key/value storage for player progress.
// On CrazyGames (SDK Data module active) progress is saved to the player's CrazyGames account
// (guests are kept locally by the SDK and synced when they log in). Everywhere else it falls back to
// localStorage, then to memory. Writes are always mirrored to localStorage as a backup.
// If the Data module turns out to be disabled (a call throws), isCgDataActive() turns false and the
// localStorage path below takes over for the rest of the session.
import { isCgDataActive, cgDataGet, cgDataSet, cgDataRemove } from './crazySdk';

/** Keys that hold player progress and are moved into the CrazyGames Data module. */
export const SYNCED_KEYS = [
  'cannon_rush_cg_v1',
  'cannon_rush_player_profile_v1',
  'cannon_rush_local_lb_score_v1',
  'cannon_rush_hidden_gimmicks_v1',
] as const;

const MIGRATED_FLAG_KEY = 'cannon_rush_cg_data_migrated_v1';

const memStore: Record<string, string> = {};

function localGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function localSet(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

function localRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function storeGet(key: string): string | null {
  if (isCgDataActive()) {
    const v = cgDataGet(key);
    if (v !== null) return v;
    return memStore[key] ?? null;
  }
  const v = localGet(key);
  if (v !== null) return v;
  return memStore[key] ?? null;
}

export function storeSet(key: string, val: string): void {
  memStore[key] = val;
  if (isCgDataActive()) cgDataSet(key, val);
  // Always mirror locally too, so progress survives a session where the SDK script is blocked.
  localSet(key, val);
}

export function storeRemove(key: string): void {
  delete memStore[key];
  if (isCgDataActive()) cgDataRemove(key);
  localRemove(key);
}

/**
 * One-time copy of progress saved by older builds (plain localStorage) into the Data module.
 * Runs once per browser after the SDK is ready. A key already present in the Data module (for
 * example progress from the player's CrazyGames account) is never overwritten.
 * Returns true when anything was copied.
 */
export function migrateLocalProgressToCg(): boolean {
  if (!isCgDataActive()) return false;
  if (localGet(MIGRATED_FLAG_KEY) === '1') return false;
  let copied = false;
  for (const key of SYNCED_KEYS) {
    const local = localGet(key);
    if (local === null) continue;
    if (cgDataGet(key) === null && cgDataSet(key, local)) copied = true;
  }
  localSet(MIGRATED_FLAG_KEY, '1');
  return copied;
}
