import { isDevSandbox } from './devMode';
import { storeGet, storeSet } from './storage';

// CrazyGames build: no third-party backend. Remote leaderboard / config requests are fully disabled
// and only the local personal-best cache is used.
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';

const PROFILE_KEY = 'cannon_rush_player_profile_v1';
const LOCAL_SCORE_KEY = 'cannon_rush_local_lb_score_v1';

const NAME_PREFIXES = [
  'Gunner',
  'Knight',
  'Captain',
  'Breaker',
  'Archer',
  'Bomber',
  'Hunter',
  'Legend',
];

export interface PlayerProfile {
  id: string;
  name: string;
}

/** Profile format version. v2 drops Korean names carried over from older Korean builds once. */
const PROFILE_VERSION = 2;
const HANGUL_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;

function saveProfile(prof: PlayerProfile): void {
  writeStorage(PROFILE_KEY, JSON.stringify({ id: prof.id, name: prof.name, v: PROFILE_VERSION }));
}

export interface LeaderboardEntry {
  player_id: string;
  nickname: string;
  max_stage: number;
  stars: number;
  best_endless: number;
  updated_at?: string;
}

interface LocalScoreCache {
  max_stage: number;
  stars: number;
  best_endless: number;
  updated_at: string;
}

const memStore: Record<string, string> = {};

function readStorage(key: string): string | null {
  try {
    const v = storeGet(key);
    if (v !== null) return v;
  } catch {
    // ignore storage access errors
  }
  return memStore[key] ?? null;
}

function writeStorage(key: string, val: string): void {
  memStore[key] = val;
  try {
    storeSet(key, val);
  } catch {
    // ignore storage access errors
  }
}

function genPlayerId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fallback below
  }
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += Math.floor(Math.random() * 16).toString(16);
  }
  return hex;
}

function genDefaultName(): string {
  const prefix = NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
  const num = 1000 + Math.floor(Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function getPlayerProfile(): PlayerProfile {
  const raw = readStorage(PROFILE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile> & { v?: number };
      if (typeof parsed.id === 'string' && parsed.id.trim().length > 0) {
        let name =
          typeof parsed.name === 'string' && parsed.name.trim().length > 0
            ? parsed.name.trim().slice(0, 12)
            : genDefaultName();
        if ((parsed.v ?? 1) < PROFILE_VERSION) {
          // One-time cleanup: a name saved by an older Korean build becomes an English default.
          // Names typed after this (any language) are kept.
          if (HANGUL_RE.test(name)) name = genDefaultName();
          saveProfile({ id: parsed.id, name });
        }
        return { id: parsed.id, name };
      }
    } catch {
      // recreate below
    }
  }
  const created: PlayerProfile = { id: genPlayerId(), name: genDefaultName() };
  saveProfile(created);
  return created;
}

export function setPlayerNickname(raw: string): PlayerProfile {
  const prof = getPlayerProfile();
  const clean = raw.trim().slice(0, 12);
  if (!clean) return prof;
  const updated: PlayerProfile = { id: prof.id, name: clean };
  saveProfile(updated);
  return updated;
}

function getLocalScore(): LocalScoreCache {
  const raw = readStorage(LOCAL_SCORE_KEY);
  if (raw) {
    try {
      const p = JSON.parse(raw) as Partial<LocalScoreCache>;
      return {
        max_stage: Math.max(1, Math.floor(Number(p.max_stage) || 1)),
        stars: Math.max(0, Math.floor(Number(p.stars) || 0)),
        best_endless: Math.max(0, Math.floor(Number(p.best_endless) || 0)),
        updated_at: typeof p.updated_at === 'string' ? p.updated_at : new Date().toISOString(),
      };
    } catch {
      // fallback below
    }
  }
  return { max_stage: 1, stars: 0, best_endless: 0, updated_at: new Date().toISOString() };
}

function updateLocalScore(maxStage: number, stars: number, bestEndless: number): LocalScoreCache {
  const prev = getLocalScore();
  const next: LocalScoreCache = {
    max_stage: Math.max(prev.max_stage, Math.max(1, Math.floor(maxStage || 1))),
    stars: Math.max(prev.stars, Math.max(0, Math.floor(stars || 0))),
    best_endless: Math.max(prev.best_endless, Math.max(0, Math.floor(bestEndless || 0))),
    updated_at: new Date().toISOString(),
  };
  writeStorage(LOCAL_SCORE_KEY, JSON.stringify(next));
  return next;
}

export function isRemoteLeaderboardEnabled(): boolean {
  return false;
}

function restHeaders(): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  };
}

export async function submitScore(maxStage: number, stars: number, bestEndless: number): Promise<void> {
  if (isDevSandbox()) return;
  const prof = getPlayerProfile();
  const best = updateLocalScore(maxStage, stars, bestEndless);
  if (!isRemoteLeaderboardEnabled()) return;

  const base = SUPABASE_URL.replace(/\/+$/, '');
  try {
    const rpcRes = await fetch(`${base}/rest/v1/rpc/submit_score`, {
      method: 'POST',
      headers: restHeaders(),
      body: JSON.stringify({
        p_player_id: prof.id,
        p_nickname: prof.name,
        p_max_stage: best.max_stage,
        p_stars: best.stars,
        p_best_endless: best.best_endless,
      }),
    });
    if (rpcRes.ok) return;

    // Fallback to direct upsert if RPC is not deployed
    await fetch(`${base}/rest/v1/leaderboard?on_conflict=player_id`, {
      method: 'POST',
      headers: {
        ...restHeaders(),
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        player_id: prof.id,
        nickname: prof.name,
        max_stage: best.max_stage,
        stars: best.stars,
        best_endless: best.best_endless,
        updated_at: best.updated_at,
      }),
    });
  } catch {
    // Offline or network error: ignore silently so gameplay is never affected
  }
}

export async function fetchRemoteResetEpoch(): Promise<number | null> {
  if (!isRemoteLeaderboardEnabled()) return null;
  const base = SUPABASE_URL.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/rest/v1/game_config?select=int_val&key=eq.reset_epoch&limit=1`, {
      method: 'GET',
      headers: restHeaders(),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ int_val?: unknown }>;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const val = Number(rows[0]?.int_val);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : null;
  } catch {
    return null;
  }
}

export async function fetchRemoteInfiniteGems(): Promise<boolean | null> {
  if (!isRemoteLeaderboardEnabled()) return null;
  const base = SUPABASE_URL.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/rest/v1/game_config?select=int_val&key=eq.infinite_gems&limit=1`, {
      method: 'GET',
      headers: restHeaders(),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ int_val?: unknown }>;
    if (!Array.isArray(rows) || rows.length === 0) return false;
    return Number(rows[0]?.int_val) === 1;
  } catch {
    return null;
  }
}

export async function setRemoteInfiniteGems(
  enabled: boolean,
  secret: string,
): Promise<{ ok: boolean; enabled?: boolean; reason?: 'auth' | 'missing_rpc' | 'network' }> {
  if (!isRemoteLeaderboardEnabled()) return { ok: false, reason: 'network' };
  const base = SUPABASE_URL.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/rest/v1/rpc/set_global_infinite_gems`, {
      method: 'POST',
      headers: { ...restHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_secret: secret, p_enabled: enabled }),
    });
    if (res.ok) return { ok: true, enabled };
    if (res.status === 404) return { ok: false, reason: 'missing_rpc' };
    const txt = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403 || txt.includes('INVALID_ADMIN_SECRET')) {
      return { ok: false, reason: 'auth' };
    }
    return { ok: false, reason: 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function fetchLeaderboard(
  mode: 'stage' | 'stars',
  limit = 50,
): Promise<{ entries: LeaderboardEntry[]; myRank: number | null; remote: boolean }> {
  const prof = getPlayerProfile();
  const local = getLocalScore();
  const localSelf: LeaderboardEntry = {
    player_id: prof.id,
    nickname: prof.name,
    max_stage: local.max_stage,
    stars: local.stars,
    best_endless: local.best_endless,
    updated_at: local.updated_at,
  };

  if (!isRemoteLeaderboardEnabled()) {
    return { entries: [localSelf], myRank: 1, remote: false };
  }

  const base = SUPABASE_URL.replace(/\/+$/, '');
  const query =
    mode === 'stage'
      ? `select=player_id,nickname,max_stage,stars,best_endless,updated_at&order=max_stage.desc,stars.desc,updated_at.asc&limit=${limit}`
      : `select=player_id,nickname,max_stage,stars,best_endless,updated_at&order=stars.desc,max_stage.desc,updated_at.asc&limit=${limit}`;

  try {
    const res = await fetch(`${base}/rest/v1/leaderboard?${query}`, {
      method: 'GET',
      headers: restHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LeaderboardEntry[];
    const entries = Array.isArray(data) ? data : [];
    const idx = entries.findIndex((e) => e.player_id === prof.id);
    return { entries, myRank: idx >= 0 ? idx + 1 : null, remote: true };
  } catch {
    return { entries: [localSelf], myRank: 1, remote: false };
  }
}
