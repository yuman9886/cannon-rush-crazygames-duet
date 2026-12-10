import type { SaveData } from './stages';
import { storeRemove } from './storage';

const DEV_SANDBOX_KEY = 'cannon_rush_dev_sandbox_v1';
const DEV_BACKUP_KEY = 'cannon_rush_dev_backup_v1';
const RESET_EPOCH_KEY = 'cannon_rush_reset_epoch_v1';
export const DEFAULT_RESET_EPOCH = 1;

const memStore: Record<string, string> = {};

function readKey(key: string): string | null {
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return v;
  } catch {
    // ignore storage errors
  }
  return memStore[key] ?? null;
}

function writeKey(key: string, val: string): void {
  memStore[key] = val;
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

function removeKey(key: string): void {
  delete memStore[key];
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function isDevUrlFlag(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('dev') === '1';
  } catch {
    return false;
  }
}

export function isDevSandbox(): boolean {
  return readKey(DEV_SANDBOX_KEY) === '1';
}

export function hasDevBackup(): boolean {
  return readKey(DEV_BACKUP_KEY) !== null;
}

export function enterDevSandbox(currentSave: SaveData): void {
  if (!isDevSandbox() && !hasDevBackup()) {
    try {
      writeKey(DEV_BACKUP_KEY, JSON.stringify(currentSave));
    } catch {
      // ignore serialization errors
    }
  }
  writeKey(DEV_SANDBOX_KEY, '1');
}

export function restoreDevBackup(): SaveData | null {
  const raw = readKey(DEV_BACKUP_KEY);
  removeKey(DEV_SANDBOX_KEY);
  removeKey(DEV_BACKUP_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SaveData;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // ignore parse errors
  }
  return null;
}

export function getLocalResetEpoch(): number {
  const raw = readKey(RESET_EPOCH_KEY);
  if (raw !== null) {
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return Math.floor(n);
  }
  return DEFAULT_RESET_EPOCH;
}

export function setLocalResetEpoch(epoch: number): void {
  if (!Number.isFinite(epoch) || epoch <= 0) return;
  writeKey(RESET_EPOCH_KEY, String(Math.floor(epoch)));
}

export function clearAllLocalData(saveKey: string): void {
  const keys = [
    saveKey,
    'cannon_rush_player_profile_v1',
    'cannon_rush_local_lb_score_v1',
    'cannon_rush_hidden_gimmicks_v1',
    DEV_SANDBOX_KEY,
    DEV_BACKUP_KEY,
  ];
  for (const k of keys) {
    removeKey(k);
    storeRemove(k);
  }
}
