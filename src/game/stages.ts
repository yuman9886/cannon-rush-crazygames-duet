import type { CannonSkinId, SoldierThemeId, ProfileFrameId } from './shop';
import { CANNON_SKIN_IDS, SOLDIER_THEME_IDS, PROFILE_FRAME_IDS } from './shop';
import { storeGet, storeSet } from './storage';
export const W = 420;
export const H = 760;
export const MAP_TOP = 118;
export const NECK_Y = 452;
export const SEAL_TOP = 472;
export const SEAL_BOT = 492;
export const DIV_TOP = 490;
export const GATE_MID_Y = 506;
export const PROP_Y = 518;
export const GATE_SIDE_Y = 526;
export const STAIR_Y: readonly [number, number, number] = [564, 530, 496];
export const ROPE_Y = 570;
export const DIV_BOT = 586;
export const DIV_L = 152;
export const DIV_R = 268;
export const DIV4_1 = 133;
export const DIV4_2 = 210;
export const DIV4_3 = 287;
export const BREACH_Y = 628;
export const CAN_Y = 668;
export const FONT = "'Lilita One', 'Nunito', sans-serif";

export const BASE_FIRE_RATE = 3.0;
export const SKILL_MAX_LV = 10;

export type UpgradeKey = 'march' | 'multi' | 'rope' | 'gold';
export type PlayMode = 'std' | 'hard';
export type SkillKey = 'poison' | 'freeze' | 'snipe' | 'meteor';

export interface SkillDef {
  id: SkillKey;
  icon: string;
  name: string;
  short: string;
  cost: number;
  cd: number;
  dur: number;
  theme: 'ice' | 'toxic' | 'fire' | 'snipe';
  desc: string;
}

export const SKILLS: readonly SkillDef[] = [
  {
    id: 'poison',
    icon: '☠️',
    name: 'Venom Cloud',
    short: 'Venom',
    cost: 500,
    cd: 16,
    dur: 4.0,
    theme: 'toxic',
    desc: 'Drops a venom bomb · 4s area damage over time · 16s CD',
  },
  {
    id: 'freeze',
    icon: '❄️',
    name: 'Frost Nova',
    short: 'Freeze',
    cost: 3000,
    cd: 14,
    dur: 3.5,
    theme: 'ice',
    desc: 'Freezes all enemies 3.5s (-80% speed) + 1 dmg · 14s CD after it ends',
  },
  {
    id: 'snipe',
    icon: '🎯',
    name: 'Precision Snipe',
    short: 'Snipe',
    cost: 4500,
    cd: 11,
    dur: 0,
    theme: 'snipe',
    desc: 'Drag to aim · bonus dmg vs elite/boss max HP · defuses Bomber Raiders',
  },
  {
    id: 'meteor',
    icon: '☄️',
    name: 'Meteor Storm',
    short: 'Meteor',
    cost: 5000,
    cd: 20,
    dur: 0,
    theme: 'fire',
    desc: '4 giant meteors on the densest crowd (2× vs bosses) · 20s CD',
  },
];

export const SKILL_MAP: Record<SkillKey, SkillDef> = {
  poison: SKILLS[0],
  freeze: SKILLS[1],
  snipe: SKILLS[2],
  meteor: SKILLS[3],
};

export const SKILL_EVO_COST: Record<SkillKey, number> = {
  poison: 25000,
  freeze: 55000,
  snipe: 75000,
  meteor: 95000,
};

export interface SkillEvoMeta {
  icon: string;
  name: string;
  short: string;
  desc: string;
}

export const SKILL_EVO_META: Record<SkillKey, SkillEvoMeta> = {
  poison: {
    icon: '☣️',
    name: 'Plague Acid Mist',
    short: 'Acid',
    desc: '5s (10 ticks) · 86px radius · enemies in mist take +20% dmg · kills burst (2 dmg)',
  },
  freeze: {
    icon: '🧊',
    name: 'Absolute Zero',
    short: 'Glacier',
    desc: '+0.65s duration · 2× burst · halts bomber fuses · shatters on end',
  },
  snipe: {
    icon: '⚡',
    name: 'Judgment Railgun',
    short: 'Railgun',
    desc: 'Follow-up 60% shot after 0.25s · bomber kill refunds 35% CD · +50% vs rubble/Summoner',
  },
  meteor: {
    icon: '🌋',
    name: 'Cataclysm Shower',
    short: 'Cataclysm',
    desc: '+1 meteor (7) · +10 radius · last 2 hits leave 3s fire · +25% vs boss/castle',
  },
};

function normalizeSkillKey(v: unknown): SkillKey | null {
  if (v === 'freeze' || v === 'poison' || v === 'snipe' || v === 'meteor') return v;
  if (v === 'overdrive') return 'poison';
  return null;
}

export type CannonKey = 'royal' | 'frost' | 'siege';

export const CANNON_MAX_LV = 10;
export const SOLDIER_HP_MAX_LV = 10;

export interface CannonDef {
  id: CannonKey;
  icon: string;
  name: string;
  cost: number;
  rateMult: number;
  propMult: number;
  castleMult: number;
  desc: string;
}

export const CANNONS: CannonDef[] = [
  {
    id: 'royal',
    icon: '🛡️',
    name: 'Royal Cannon',
    cost: 0,
    rateMult: 1.0,
    propMult: 1.0,
    castleMult: 1.0,
    desc: 'Balanced standard triple-barrel cannon',
  },
  {
    id: 'frost',
    icon: '❄️',
    name: 'Frost Cannon',
    cost: 1800,
    rateMult: 0.96,
    propMult: 0.88,
    castleMult: 0.92,
    desc: 'Bonus scatter troops · instant AoE slow · shatter bonus dmg · frost burst on death',
  },
  {
    id: 'siege',
    icon: '🔥',
    name: 'Siege Cannon',
    cost: 6500,
    rateMult: 0.65,
    propMult: 1.66,
    castleMult: 1.71,
    desc: '2× HP heavy troops · props +66% / castle +71% · fiery blast on kill',
  },
];

export const CANNON_MAP: Record<CannonKey, CannonDef> = {
  royal: CANNONS[0],
  frost: CANNONS[1],
  siege: CANNONS[2],
};

export interface CannonStats {
  rateMult: number;
  propMult: number;
  castleMult: number;
  bonusMulti: number;
  hpMult: number;
  royalCritChance: number;
  frostHitRadius: number;
  frostShatterBonus: number;
  frostRadius: number;
  frostDur: number;
  frostSlow: number;
  frostDmgChance: number;
  frostDmg: number;
  siegeExplodeChance: number;
  siegeExplodeRadius: number;
  siegeExplodeDmg: number;
}

export function getCannonStats(id: CannonKey, rawLv: number): CannonStats {
  const lv = Math.max(1, Math.min(CANNON_MAX_LV, Math.floor(rawLv || 1)));
  const b = lv - 1;
  if (id === 'frost') {
    return {
      rateMult: 0.96 + b * 0.06,
      propMult: 0.88 + b * 0.05,
      castleMult: 0.92 + b * 0.05,
      bonusMulti: 0.1 + b * 0.03,
      hpMult: 1,
      royalCritChance: 0,
      frostHitRadius: 22 + b * 1.5,
      frostShatterBonus: 0.12 + b * 0.02,
      frostRadius: 28 + b * 1.6,
      frostDur: 1.3 + b * 0.1,
      frostSlow: Math.min(0.5, 0.32 + b * 0.02),
      frostDmgChance: 0.2 + b * 0.03,
      frostDmg: 1,
      siegeExplodeChance: 0,
      siegeExplodeRadius: 0,
      siegeExplodeDmg: 0,
    };
  }
  if (id === 'siege') {
    return {
      rateMult: 0.65 + b * 0.06,
      propMult: 1.66 + b * 0.04,
      castleMult: 1.71 + b * 0.05,
      bonusMulti: 0,
      hpMult: 2,
      royalCritChance: 0,
      frostHitRadius: 0,
      frostShatterBonus: 0,
      frostRadius: 0,
      frostDur: 0,
      frostSlow: 0,
      frostDmgChance: 0,
      frostDmg: 0,
      siegeExplodeChance: Math.min(0.55, 0.15 + b * 0.045),
      siegeExplodeRadius: 22 + b * 1.6,
      siegeExplodeDmg: lv >= 5 ? 2 : 1,
    };
  }
  return {
    rateMult: 1.0 + b * 0.12,
    propMult: 1.0 + b * 0.08,
    castleMult: 1.0 + b * 0.08,
    bonusMulti: b * 0.05,
    hpMult: 1,
    royalCritChance: lv >= 3 ? Math.min(0.2, 0.05 + (lv - 3) * 0.022) : 0,
    frostHitRadius: 0,
    frostShatterBonus: 0,
    frostRadius: 0,
    frostDur: 0,
    frostSlow: 0,
    frostDmgChance: 0,
    frostDmg: 0,
    siegeExplodeChance: 0,
    siegeExplodeRadius: 0,
    siegeExplodeDmg: 0,
  };
}

export function getSoldierHp(lv: number): number {
  return Math.max(1, Math.min(SOLDIER_HP_MAX_LV, Math.floor(lv || 1)));
}

function normalizeCannonKey(v: unknown): CannonKey | null {
  if (v === 'royal' || v === 'frost' || v === 'siege') return v;
  return null;
}

export type HeroKey = 'paladin' | 'archmage' | 'bannerman' | 'lancer';
export const HERO_MAX_LV = 10;

export interface HeroDef {
  id: HeroKey;
  icon: string;
  name: string;
  cost: number;
  rubyCost?: number;
  desc: string;
}

export const HEROES: HeroDef[] = [
  {
    id: 'paladin',
    icon: '🛡️',
    name: 'Royal Paladin',
    cost: 0,
    desc: 'Frontline melee tank · 180° greatsword sweep',
  },
  {
    id: 'archmage',
    icon: '⚡',
    name: 'Storm Archmage',
    cost: 22000,
    desc: 'Mid-range chain-lightning nuker · bonus dmg vs boss/elite',
  },
  {
    id: 'bannerman',
    icon: '🚩',
    name: 'Royal Bannerman',
    cost: 0,
    rubyCost: 650,
    desc: 'Lasts 8.0s (drains) · x2 clone aura · war-cry knockback · props/castle boost',
  },
  {
    id: 'lancer',
    icon: '🔱',
    name: 'Gale Lancer',
    cost: 0,
    rubyCost: 500,
    desc: 'Fast piercing charge (boss/elite ×1.75) · %HP elite shockwave · ranged spear',
  },
];

export const HERO_MAP: Record<HeroKey, HeroDef> = {
  paladin: HEROES[0],
  archmage: HEROES[1],
  bannerman: HEROES[2],
  lancer: HEROES[3],
};

export interface HeroStats {
  hpMult: number;
  bannerLifeSec: number;
  dmgAdd: number;
  radius: number;
  cd: number;
  awkCd: number;
  chainCount: number;
  bossDmgMult: number;
  auraPulseCd: number;
  cloneInterval: number;
  cloneCount: number;
  auraRadius: number;
  propAuraBonus: number;
}

export function getHeroStats(id: HeroKey, rawLv: number): HeroStats {
  const lv = Math.max(1, Math.min(HERO_MAX_LV, Math.floor(rawLv || 1)));
  const b = lv - 1;
  if (id === 'archmage') {
    return {
      hpMult: 0.78 + b * 0.06,
      bannerLifeSec: 0,
      dmgAdd: 1.2 + b * 0.5,
      radius: 145,
      cd: Math.max(0.82, 1.1 - b * 0.031),
      awkCd: Math.max(0.72, 0.96 - b * 0.026),
      chainCount: 5 + Math.floor(b / 3),
      bossDmgMult: 1.7,
      auraPulseCd: 0,
      cloneInterval: 0,
      cloneCount: 0,
      auraRadius: 0,
      propAuraBonus: 0,
    };
  }
  if (id === 'bannerman') {
    return {
      hpMult: 1.12 + b * 0.063,
      bannerLifeSec: 8.0 + b * 0.45,
      dmgAdd: 1.5 + b * 0.55,
      radius: 0,
      cd: 0,
      awkCd: 0,
      chainCount: 0,
      bossDmgMult: 1,
      auraPulseCd: Math.max(1.25, 1.85 - b * 0.067),
      cloneInterval: Math.max(2.0, 2.8 - b * 0.089),
      cloneCount: 7 + Math.floor(b / 2),
      auraRadius: 84 + b * 2.2,
      propAuraBonus: 0.35 + b * 0.03,
    };
  }
  return {
    hpMult: 1 + b * 0.08,
    bannerLifeSec: 0,
    dmgAdd: b * 0.4,
    radius: 50 + b * 2,
    cd: 0.65,
    awkCd: 0.56,
    chainCount: 0,
    bossDmgMult: 1,
    auraPulseCd: 0,
    cloneInterval: 0,
    cloneCount: 0,
    auraRadius: 0,
    propAuraBonus: 0,
  };
}

export function getHeroDesc(id: HeroKey, rawLv: number): string {
  if (id === 'lancer') {
    const ls = getLancerStats(rawLv);
    return `HP ${Math.round(ls.hpMult * 100)}% · Charge width ${ls.chargeHalfW * 2}px (awakened ${ls.awkChargeHalfW * 2}px) · Boss/elite ×${ls.bossDmgMult.toFixed(2)} · Shockwave ${(ls.eliteImpactPct * 100).toFixed(1)}% elite HP · Re-charge ${ls.reChargeCd.toFixed(1)}s · Dmg +${ls.dmgAdd.toFixed(1)}`;
  }
  const st = getHeroStats(id, rawLv);
  const hpPct = Math.round(st.hpMult * 100);
  if (id === 'archmage') {
    return `HP ${hpPct}% · Chain ${st.chainCount} (awakened +3) · Dmg +${st.dmgAdd.toFixed(1)} · Boss/elite ×${st.bossDmgMult.toFixed(1)}`;
  }
  if (id === 'bannerman') {
    return `Lasts ${st.bannerLifeSec.toFixed(1)}s (drains) · Equipped props/castle +15% (deployed +${Math.round(st.propAuraBonus * 100)}%) · Clones ${st.cloneCount} every ${st.auraPulseCd.toFixed(2)}s · War Cry`;
  }
  return `HP ${hpPct}% · Sweep radius ${Math.round(st.radius)}px · Bonus dmg +${st.dmgAdd.toFixed(1)}`;
}

export function getAvgHeroLv(s: SaveData): number {
  const owned = s.heroes && s.heroes.length > 0 ? s.heroes : (['paladin'] as HeroKey[]);
  let sum = 0;
  for (let i = 0; i < owned.length; i++) {
    sum += Math.max(1, Math.min(HERO_MAX_LV, Math.floor(s.heroLv?.[owned[i]] ?? 1)));
  }
  return Math.max(1, Math.min(HERO_MAX_LV, Math.round(sum / owned.length)));
}

export interface LancerStats {
  hpMult: number;
  dmgAdd: number;
  chargeSpd: number;
  chargeHalfW: number;
  awkChargeHalfW: number;
  impactRadius: number;
  bossDmgMult: number;
  thrustRange: number;
  thrustCd: number;
  reChargeCd: number;
  awkReChargeCd: number;
  eliteImpactPct: number; // Impact-shockwave damage as % of elite max HP (bosses excluded)
}

export function getLancerStats(rawLv: number): LancerStats {
  const b = Math.max(1, Math.min(HERO_MAX_LV, Math.floor(rawLv || 1))) - 1;
  return {
    hpMult: 1.0 + b * 0.09,
    dmgAdd: 1.8 + b * 0.65,
    chargeSpd: 155,
    chargeHalfW: 17,
    awkChargeHalfW: 22,
    impactRadius: 54,
    bossDmgMult: 1.75,
    thrustRange: 66,
    thrustCd: 0.62,
    reChargeCd: 3.2,
    awkReChargeCd: 2.3,
    eliteImpactPct: 0.03 + b * 0.0033,
  };
}

function normalizeHeroKey(v: unknown): HeroKey | null {
  if (v === 'paladin' || v === 'archmage' || v === 'bannerman' || v === 'lancer') return v;
  return null;
}

export type AchieveTrackId = 'stage' | 'star' | 'kills' | 'boss' | 'siege' | 'raid' | 'hero';

export interface SaveStats {
  totalKills: number;
  bossKills: number;
  siegeClears: number;
  raidClears: number;
  heroClears: number;
}

export interface SaveData {
  gold: number;
  unlocked: number;
  stage: number;
  hard: boolean;
  mode: PlayMode;
  muted: boolean;
  tutDone: boolean;
  forgeTutDone: boolean; // first-clear Forge tutorial shown (or skipped)
  pieceTutSeen: number[]; // map themes whose new-piece spotlight was shown (or skipped)
  stars: Record<string, number>;
  upg: Record<UpgradeKey, number>;
  skills: SkillKey[];
  equippedSkills: SkillKey[];
  skillLv: Record<SkillKey, number>;
  mastery: Record<MasteryKey, number>;
  skillEvo: Record<SkillKey, boolean>;
  cannons: CannonKey[];
  equippedCannon: CannonKey;
  cannonLv: Record<CannonKey, number>;
  heroes: HeroKey[];
  equippedHero: HeroKey;
  heroLv: Record<HeroKey, number>;
  soldierHpLv: number;
  chargeCritLv: number;
  eliteGuardLv: number;
  achieveTiers: Record<AchieveTrackId, number>;
  stats: SaveStats;
  powerGems: number;
  gemUpdatedAt: number;
  gemPending: boolean;
  gemPendingAt: number;
  dailyDate: string; // 'YYYY-MM-DD' (local date)
  dailyDoubleGoldCnt: number; // 2× Gold ads used today (max 5)
  dailyRubyAdCnt: number; // Free ruby ads used today (max 3)
  rubies: number;
  rubyRetroGranted: boolean;
  runnerTickets: number[]; // Bonus Run tickets: stage numbers (multiples of 9) cleared for the first time
  runnerRetroDone: boolean; // one-time ticket for players who passed a 9k stage before Bonus Run existed
  checkinDay: number; // 0-7 check-ins claimed (wraps to 0 the day after reaching 7)
  lastCheckinDate: string; // 'YYYY-MM-DD'
  dailyQuests: DailyQuestProgress;
  ownedCannonSkins: CannonSkinId[];
  equippedCannonSkin: CannonSkinId;
  ownedSoldierThemes: SoldierThemeId[];
  equippedSoldierTheme: SoldierThemeId;
  ownedFrames: ProfileFrameId[];
  equippedFrame: ProfileFrameId;
}

export interface DailyQuestProgress {
  wins: number;
  kills: number;
  bosses: number;
  claimed: [boolean, boolean, boolean];
  bonusClaimed: boolean;
}

export function emptyDailyQuests(): DailyQuestProgress {
  return { wins: 0, kills: 0, bosses: 0, claimed: [false, false, false], bonusClaimed: false };
}

export interface ThemeInfo {
  name: string;
  badge: string;
  tip: string;
}

export const PROJ_TOP_Y = 160;
export const PROJ_BOT_Y = 835;
export const PROJ_Z_NEAR = 1.0;
export const PROJ_Z_FAR = 1.92;
export const PROJ_SCALE_BOT = 1.15;

export interface ProjectedPoint {
  x: number;
  y: number;
  s: number;
}

export function projectPoint(wx: number, wy: number): ProjectedPoint {
  const v = (wy - MAP_TOP) / (H - MAP_TOP);
  const z = Math.max(0.4, PROJ_Z_FAR - (PROJ_Z_FAR - PROJ_Z_NEAR) * v);
  const u = (PROJ_Z_NEAR * v) / z;
  const s = PROJ_SCALE_BOT * (PROJ_Z_NEAR / z);
  return {
    x: W * 0.5 + (wx - W * 0.5) * s,
    y: PROJ_TOP_Y + u * (PROJ_BOT_Y - PROJ_TOP_Y),
    s,
  };
}

export const UNIT_PERSP_STRENGTH = 0.65;
const NECK_PROJ_S = projectPoint(W * 0.5, NECK_Y).s;

export function unitPerspScale(s: number): number {
  const rel = s / NECK_PROJ_S;
  const boost = Math.max(0.76, Math.min(1.24, 1 + (rel - 1) * UNIT_PERSP_STRENGTH));
  return s * boost;
}

export interface StageGimmicks {
  movingBanner: boolean;
  cursedBanner: boolean;
  goldGoblin: boolean;
  windZone: boolean;
}

export function isGolemStage(st: number): boolean {
  const safeSt = Math.max(1, Math.floor(st));
  return safeSt >= 25 && safeSt % 25 === 0;
}

export function isRaidStage(st: number): boolean {
  const safeSt = Math.max(1, Math.floor(st));
  if (isGolemStage(safeSt)) return false;
  if (safeSt < 7) return false;
  if (safeSt % 35 === 0) return false;
  if (safeSt % 35 === 1) return true;
  return safeSt % 7 === 0;
}

export function isHeroStage(st: number): boolean {
  const safeSt = Math.max(1, Math.floor(st));
  if (isGolemStage(safeSt)) return false;
  if (safeSt < 8 || safeSt % 5 === 0 || isRaidStage(safeSt)) return false;
  const base = Math.floor(safeSt / 8) * 8;
  if (base < 8) return false;
  let target = base;
  while (target % 5 === 0 || isRaidStage(target) || isGolemStage(target)) target++;
  return safeSt === target;
}

export function getStageGimmicks(st: number): StageGimmicks {
  const safeSt = Math.max(1, Math.floor(st));
  const none: StageGimmicks = { movingBanner: false, cursedBanner: false, goldGoblin: false, windZone: false };
  if (isGolemStage(safeSt)) return none;
  if (isRaidStage(safeSt)) return none;
  if (isHeroStage(safeSt)) {
    if (safeSt >= 16 && getStageMutators(safeSt)[0] !== 'gold_frenzy') {
      return { movingBanner: false, cursedBanner: false, goldGoblin: true, windZone: false };
    }
    return none;
  }
  if (safeSt <= 5) return none;
  if (safeSt <= 10) return { movingBanner: true, cursedBanner: false, goldGoblin: false, windZone: false };
  if (safeSt <= 15) return { movingBanner: true, cursedBanner: true, goldGoblin: false, windZone: false };
  if (safeSt <= 20) return { movingBanner: false, cursedBanner: false, goldGoblin: true, windZone: false };
  if (safeSt <= 25) return { movingBanner: false, cursedBanner: false, goldGoblin: false, windZone: true };
  if (safeSt <= 30) {
    const rot = (safeSt - 26) % 3;
    if (rot === 0) return { movingBanner: true, cursedBanner: true, goldGoblin: true, windZone: false };
    if (rot === 1) return { movingBanner: false, cursedBanner: false, goldGoblin: true, windZone: true };
    return { movingBanner: true, cursedBanner: true, goldGoblin: false, windZone: true };
  }
  // ST 35+ 5-multiple Twin Boss: clean battlefield (0 base gimmicks + 1 mutator)
  if (safeSt >= 35 && safeSt % 5 === 0) return none;
  const mut = getStageMutators(safeSt)[0];
  if (mut === 'twin_wind') return none;
  let pool: Array<'moving' | 'cursed' | 'goblin' | 'wind'> = ['moving', 'cursed', 'goblin', 'wind'];
  if (mut === 'gate_swap') pool = ['moving', 'cursed', 'goblin'];
  else if (mut === 'gold_frenzy') pool = ['moving', 'cursed', 'wind'];
  const pick = pool[(safeSt - 31 + Math.floor((safeSt - 31) / 6)) % pool.length];
  if (pick === 'moving') return { movingBanner: true, cursedBanner: false, goldGoblin: false, windZone: false };
  if (pick === 'cursed') return { movingBanner: true, cursedBanner: true, goldGoblin: false, windZone: false };
  if (pick === 'goblin') return { movingBanner: false, cursedBanner: false, goldGoblin: true, windZone: false };
  return { movingBanner: false, cursedBanner: false, goldGoblin: false, windZone: true };
}

export const UPG_STEP = {
  march: 0.03,
  multi: 0.08,
  rope: 0.25,
  gold: 0.13,
} as const;

export const UPG_MAX_LV: Record<UpgradeKey, number> = {
  march: 15,
  multi: 20,
  rope: 20,
  gold: 20,
};

const UPG_DECAY: Record<UpgradeKey, number> = {
  march: 0.93,
  multi: 1.0,
  rope: 0.94,
  gold: 0.94,
};

export function getUpgStepAt(k: UpgradeKey, currentLv: number): number {
  const stepIdx = Math.max(0, Math.floor(currentLv || 1) - 1);
  return UPG_STEP[k] * Math.pow(UPG_DECAY[k], stepIdx);
}

export function getUpgBonus(k: UpgradeKey, lv: number): number {
  const clamped = Math.max(1, Math.min(UPG_MAX_LV[k], Math.floor(lv || 1)));
  let sum = 0;
  for (let i = 1; i < clamped; i++) {
    sum += getUpgStepAt(k, i);
  }
  return sum;
}

export function getMarchMult(lv: number): number {
  return 1 + getUpgBonus('march', lv);
}

export function getMultiChance(lv: number): number {
  const c = Math.max(1, Math.min(UPG_MAX_LV.multi, Math.floor(lv || 1)));
  if (c <= 1) return 0;
  if (c >= 20) return 1.5;
  return Math.round((c - 1) * 8) / 100;
}

export function getMultiStepAt(lv: number): number {
  return lv >= 19 ? 0.06 : 0.08;
}

export function getMultiCount(lv: number): number {
  return 1 + getMultiChance(lv);
}

export function getRopeDmg(lv: number): number {
  return 1 + getUpgBonus('rope', lv);
}

export function getGoldMult(lv: number): number {
  return 1 + getUpgBonus('gold', lv);
}

export type FinalBossType = 'overlord' | 'behemoth' | 'summoner';

export const FINAL_BOSS_NAME: Record<FinalBossType, string> = {
  overlord: '👑 Abyss Overlord',
  behemoth: '🌋 Lava Behemoth',
  summoner: '🔮 Void Summoner',
};

export type MutatorKey =
  | 'overdrive'
  | 'gate_swap'
  | 'plague_split'
  | 'iron_front'
  | 'twin_wind'
  | 'gold_frenzy'
  | 'thunderstorm'
  | 'hailstorm';

export interface MutatorDef {
  id: MutatorKey;
  icon: string;
  name: string;
  short: string;
  desc: string;
}

export const MUTATORS: MutatorDef[] = [
  {
    id: 'overdrive',
    icon: '⚡',
    name: 'Overdrive',
    short: '⚡ Overdrive',
    desc: 'Enemy speed +22% · elites -20% / Skill CD -40% · fire rate +15%',
  },
  {
    id: 'gate_swap',
    icon: '🔀',
    name: 'Gate Swap',
    short: '🔀 Gate Swap',
    desc: 'Gate multipliers swap sides every 7.5s (1.5s warning)',
  },
  {
    id: 'plague_split',
    icon: '🩸',
    name: 'Plague Split',
    short: '🩸 Plague Split',
    desc: 'Kills on 2+ HP foes: 22% split (1HP ×2) · suppressed by AoE kills',
  },
  {
    id: 'iron_front',
    icon: '🛡️',
    name: 'Iron Front',
    short: '🛡️ Iron Front',
    desc: 'Enemy HP +25% · speed -12% / Prop & castle dmg +35%',
  },
  {
    id: 'twin_wind',
    icon: '🌪️',
    name: 'Twin Winds',
    short: '🌪️ Twin Winds',
    desc: 'Blue & red Wind Zones appear together (swap every 5.5s)',
  },
  {
    id: 'gold_frenzy',
    icon: '💰',
    name: 'Gold Frenzy',
    short: '💰 Gold Frenzy',
    desc: 'Enemy spawns +18% / Gold +45% · Goblin every 11s',
  },
  {
    id: 'thunderstorm',
    icon: '⛈️',
    name: 'Thunderstorm',
    short: '⛈️ Thunderstorm',
    desc: 'Lightning every 4.5s (1s warning) · kills regular troops (max 12) · hero/ram HP -22%',
  },
  {
    id: 'hailstorm',
    icon: '🌨️',
    name: 'Hailstorm',
    short: '🌨️ Hailstorm',
    desc: 'Hail on the upper field · troops -0.35 HP/s · hero/ram -2.2% (Hero Arena -1.2%)',
  },
];

export const MUTATOR_MAP: Record<MutatorKey, MutatorDef> = {
  overdrive: MUTATORS[0],
  gate_swap: MUTATORS[1],
  plague_split: MUTATORS[2],
  iron_front: MUTATORS[3],
  twin_wind: MUTATORS[4],
  gold_frenzy: MUTATORS[5],
  thunderstorm: MUTATORS[6],
  hailstorm: MUTATORS[7],
};

export function getStageMutators(st: number): MutatorKey[] {
  const order: MutatorKey[] = [
    'overdrive',
    'gate_swap',
    'plague_split',
    'iron_front',
    'twin_wind',
    'gold_frenzy',
    'thunderstorm',
    'hailstorm',
  ];
  const safeSt = Math.max(1, Math.floor(st));
  if (isGolemStage(safeSt)) return [];
  if (safeSt < 31) return [];
  if (isRaidStage(safeSt)) {
    const raidOrder: MutatorKey[] = ['overdrive', 'iron_front', 'gold_frenzy', 'thunderstorm', 'hailstorm'];
    return [raidOrder[Math.floor((safeSt - 31) / 7) % raidOrder.length]];
  }
  if (isHeroStage(safeSt)) {
    const heroOrder: MutatorKey[] = ['overdrive', 'plague_split', 'iron_front', 'gold_frenzy', 'thunderstorm', 'hailstorm'];
    return [heroOrder[Math.floor((safeSt - 31) / 8) % heroOrder.length]];
  }
  return [order[(safeSt - 31) % order.length]];
}

export function getTwinBossPair(st: number): [FinalBossType, FinalBossType] | null {
  const safeSt = Math.max(1, Math.floor(st));
  if (isGolemStage(safeSt) || isRaidStage(safeSt) || isHeroStage(safeSt) || safeSt < 35 || safeSt % 5 !== 0) return null;
  const rot = Math.floor((safeSt - 35) / 5) % 3;
  if (rot === 0) return ['behemoth', 'summoner'];
  if (rot === 1) return ['overlord', 'behemoth'];
  return ['overlord', 'summoner'];
}

export interface StageSpec {
  ti: number;
  neck: number;
  van: number;
  baseRate: number;
  peakRate: number;
  duration: number;
  hard: boolean;
  hasOverlord: boolean;
  hasTier4: boolean;
  hasTier5: boolean;
  mutators: MutatorKey[];
  twinBossPair: [FinalBossType, FinalBossType] | null;
  isSiege: boolean;
  isRaid: boolean;
  isHeroStage: boolean;
  isGolemStage: boolean;
  golemBossHp: number;
  golemGoldRate: number;
  heroShrineLeft: number;
  heroShrineMid: number;
  heroShrineRight: number;
  raidBossHp: number;
  raidGoldRate: number;
  goblinHp: number;
  castleMaxHp: number;
  castleGoldRate: number;
  cursedBannerHp: number; // 💀 HP needed to purify the Cursed Banner
  minusBannerDmg: number; // ⚠️ Troops lost when passing the Hazard Banner
  catapultHp: number;
  catapultCastleDmg: number;
  ramChargeMax: number;
  ramHp: number;
  ramCastleDmg: number;
  eliteInterval: number;
  eliteWaveChance: number;
  eliteMaxActive: number;
  eliteHp: number;
  eliteCleaveMax: number;
  bomberInterval: number;
  bomberHp: number;
  enemyHpMult: number;
  rampShift: number;
  bossHp: number;
  overlordHp: number;
  finalBossType: FinalBossType;
  cHP: number;
  lHP: number;
  turHP: number;
  turReinforce: number;
  turInterval: number;
  turShells: number;
  turShellDmg: number;
  shrineMax: number;
  heroHp: number;
  heroAwkHp: number;
  heroCleave: number;
  heroDmg: number;
  bombAHp: number;
  bombDHp: number;
  bombDmg: number;
  bombRadius: number;
  goldPerKill: number;
}

export const THEMES: ThemeInfo[] = [
  {
    name: 'Frostbite Canyon',
    badge: 'Choke x3 · Left x4 · Center x6 · Right x2',
    tip: 'Break <b>Center x6</b> · <b>Left x4</b> → into <b>Choke x3</b>',
  },
  {
    name: 'Golden Battery',
    badge: 'Choke x3 · Left x2 · Center x6 · Right Gold Turret (HP 28)',
    tip: 'Capture the <b>right turret</b> for auto support · break <b>Center x6</b>',
  },
  {
    name: 'Abyssal Bridge',
    badge: 'Bridge x3 · 3-step +1 stairs · Center x6 · Paladin Shrine ⚡14',
    tip: 'Charge the <b>right shrine</b> to deploy a hero · <b>Left +1×3</b> / <b>Center x6</b>',
  },
  {
    name: 'Volcanic Barrage',
    badge: '4 lanes · A Bomb · B x3 · C x6 (rope) · D Triple Bomb',
    tip: '<b>A Bomb · D Triple</b> endless barrage · <b>B x3 / C x6</b>',
  },
  {
    name: 'Imperial Siege',
    badge: '4-lane siege · A Catapult · B x3 · C x6 (rope) · D Ram',
    tip: 'Destroy the <b>enemy castle</b> to win · <b>A Catapult · D Ram</b>',
  },
  {
    name: 'Abyssal Throne',
    badge: 'Colossus Raid · A Triple Bomb · B x3 · C x6 · D Hero Shrine',
    tip: 'Slay the <b>Abyss Colossus</b> · burst its <b>weak point ×1.5</b> with <b>A Triple Bomb · D Hero Shrine</b>',
  },
  {
    name: 'Royal Hero Arena',
    badge: 'Hero Arena · L 🛡️Paladin · M ⚡Archmage · R 🔱Lancer',
    tip: 'Command heroes from 3 shrines (max 8) · beat the <b>5-boss rush</b> · at cap: heal 22% HP + 3.2s frenzy',
  },
  {
    name: 'Ancient Stone Fortress',
    badge: 'Gate 25 · A Turret · B x2 · C x4 (rope) · D Triple Bomb · E Hero Shrine',
    tip: 'Defeat the <b>Ancient Golem</b> within 50s · clear rubble · burst its cracks (×1.35)',
  },
];

export const SAVE_KEY = 'cannon_rush_cg_v1';
const mem: Record<string, string> = {};
const UPG_BASE: Record<UpgradeKey, number> = { march: 90, multi: 95, rope: 95, gold: 90 };

export function defaultSave(): SaveData {
  return {
    gold: 0,
    unlocked: 1,
    stage: 1,
    hard: false,
    mode: 'std',
    muted: false,
    tutDone: false,
    forgeTutDone: false,
    pieceTutSeen: [],
    stars: {},
    upg: { march: 1, multi: 1, rope: 1, gold: 1 },
    skills: [],
    equippedSkills: [],
    skillLv: { freeze: 1, poison: 1, snipe: 1, meteor: 1 },
    mastery: { atk: 0, hp: 0, gold: 0 },
    skillEvo: { poison: false, freeze: false, snipe: false, meteor: false },
    cannons: ['royal'],
    equippedCannon: 'royal',
    cannonLv: { royal: 1, frost: 1, siege: 1 },
    heroes: ['paladin'],
    equippedHero: 'paladin',
    heroLv: { paladin: 1, archmage: 1, bannerman: 1, lancer: 1 },
    soldierHpLv: 1,
    chargeCritLv: 0,
    eliteGuardLv: 0,
    achieveTiers: { stage: 0, star: 0, kills: 0, boss: 0, siege: 0, raid: 0, hero: 0 },
    stats: { totalKills: 0, bossKills: 0, siegeClears: 0, raidClears: 0, heroClears: 0 },
    powerGems: 3,
    gemUpdatedAt: 0,
    gemPending: false,
    gemPendingAt: 0,
    dailyDate: '',
    dailyDoubleGoldCnt: 0,
    dailyRubyAdCnt: 0,
    rubies: 0,
    rubyRetroGranted: false,
    runnerTickets: [],
    runnerRetroDone: false,
    checkinDay: 0,
    lastCheckinDate: '',
    dailyQuests: emptyDailyQuests(),
    ownedCannonSkins: ['default'],
    equippedCannonSkin: 'default',
    ownedSoldierThemes: ['default'],
    equippedSoldierTheme: 'default',
    ownedFrames: ['default'],
    equippedFrame: 'default',
  };
}

export function getLocalDateKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function syncDailyReset(s: SaveData, now = Date.now()): boolean {
  if (!s.dailyQuests || !Array.isArray(s.dailyQuests.claimed)) s.dailyQuests = emptyDailyQuests();
  if (!Number.isFinite(s.rubies)) s.rubies = 0;
  const today = getLocalDateKey(now);
  if (!s.dailyDate || today > s.dailyDate) {
    s.dailyDate = today;
    s.dailyDoubleGoldCnt = 0;
    s.dailyRubyAdCnt = 0;
    s.dailyQuests = emptyDailyQuests();
    return true;
  }
  return false;
}

export function estimateStageRunGold(unlockedStage: number): number {
  const st = Math.max(1, Math.floor(unlockedStage || 1));
  const raw =
    100 +
    (st - 1) * 95 +
    Math.pow(Math.max(0, st - 5), 2) * 18 +
    Math.pow(Math.max(0, st - 12), 2.5) * 26;
  return Math.max(100, Math.round(raw / 50) * 50);
}

export function starKey(stage: number, _hard?: boolean): string {
  return String(stage);
}

export function totalStars(s: SaveData): number {
  let sum = 0;
  for (const v of Object.values(s.stars)) {
    if (Number.isFinite(v) && v > 0) sum += Math.min(3, Math.floor(v));
  }
  return sum;
}

export const ACHIEVE_MAX_TIER = 999;

export function isSiegeStage(st: number): boolean {
  const safeSt = Math.max(1, Math.floor(st));
  if (isGolemStage(safeSt) || isRaidStage(safeSt) || isHeroStage(safeSt)) return false;
  return (safeSt - 1) % 5 === 4;
}

function countUniqueModeClears(s: SaveData, pred: (st: number) => boolean): number {
  let sum = 0;
  for (const [k, v] of Object.entries(s.stars ?? {})) {
    const st = Number(k);
    const stars = Math.floor(Number(v) || 0);
    if (!Number.isFinite(st) || st < 1 || stars < 1 || !pred(st)) continue;
    sum += stars >= 2 ? 2 : 1; // ★ (normal) = 1 pt, ★★~★★★ (hardcore) = 2 pts
  }
  return sum;
}

function roundAchieveGold(v: number): number {
  if (Number.isNaN(v) || v <= 0) return 0;
  const capped = !Number.isFinite(v) ? 1e15 : Math.min(1e15, v);
  const step = capped < 1_000 ? 50 : capped < 100_000 ? 100 : capped < 10_000_000 ? 1_000 : 10_000;
  return Math.round(capped / step) * step;
}

// Ramps a reward multiplier from 1 (tier <= fromTier) to maxMult (tier >= toTier).
// Used to lift tracks that pay too little once players pass ~ST 50 (see docs/achievement-balance.md).
function achieveLateBoost(tier: number, fromTier: number, toTier: number, maxMult: number): number {
  const k = Math.max(0, Math.min(1, (tier - fromTier) / Math.max(1, toTier - fromTier)));
  return 1 + (maxMult - 1) * k;
}

export interface AchieveTrackDef {
  id: AchieveTrackId;
  icon: string;
  name: string;
  getCur: (s: SaveData) => number;
  getTarget: (tier: number) => number;
  getReward: (tier: number) => number;
  formatDesc: (target: number) => string;
}

export const ACHIEVE_TRACKS: AchieveTrackDef[] = [
  {
    id: 'stage',
    icon: '🏁',
    name: 'Stage Conqueror',
    getCur: (s) => Math.max(0, s.unlocked - 1),
    getTarget: (t) => (t + 1) * 5,
    getReward: (t) => roundAchieveGold(500 * Math.pow(t + 1, 2) * Math.pow(1.32, t)),
    formatDesc: (target) => `Clear STAGE ${target}`,
  },
  {
    id: 'star',
    icon: '⭐',
    name: 'Star Harvester',
    getCur: (s) => totalStars(s),
    getTarget: (t) => (t + 1) * 10,
    getReward: (t) => roundAchieveGold(600 * Math.pow(t + 1, 1.85) * Math.pow(1.24, t)),
    formatDesc: (target) => `Earn ${target.toLocaleString()} total stars`,
  },
  {
    id: 'kills',
    icon: '💀',
    name: 'Annihilator',
    getCur: (s) => s.stats?.totalKills ?? 0,
    getTarget: (t) => 1000 + 1250 * t + 250 * t * t,
    // Kill tiers come fast early (Lv.6 by ~ST 10), so early tiers are capped by 250·1.55^t;
    // the cap stops binding at Lv.15 (~ST 40), leaving ST 50+ rewards unchanged.
    getReward: (t) =>
      roundAchieveGold(Math.min((200 + 350 * t + 220 * t * t) * Math.pow(1.06, t), 250 * Math.pow(1.55, t))),
    formatDesc: (target) => `Defeat ${target.toLocaleString()} enemies`,
  },
  {
    id: 'boss',
    icon: '👹',
    name: 'Boss Slayer',
    getCur: (s) => s.stats?.bossKills ?? 0,
    getTarget: (t) => (5 * (t + 1) * (t + 2)) / 2,
    getReward: (t) => roundAchieveGold(350 * Math.pow(t + 1, 1.7) * Math.pow(1.48, t) * achieveLateBoost(t, 4, 8, 8)),
    formatDesc: (target) => `Slay ${target.toLocaleString()} bosses`,
  },
  {
    id: 'siege',
    icon: '🏰',
    name: 'Siege Breaker',
    getCur: (s) => countUniqueModeClears(s, isSiegeStage),
    getTarget: (t) => (t === 0 ? 1 : t * 2),
    getReward: (t) => roundAchieveGold(450 * Math.pow(t + 1, 1.7) * Math.pow(1.48, t) * achieveLateBoost(t, 5, 9, 2)),
    formatDesc: (target) => `Win ${target.toLocaleString()} unique Castle Sieges (Hard ×2)`,
  },
  {
    id: 'raid',
    icon: '👑',
    name: 'Titan Hunter',
    getCur: (s) => countUniqueModeClears(s, (st) => isRaidStage(st) || isGolemStage(st)),
    getTarget: (t) => (t === 0 ? 1 : t * 2),
    getReward: (t) => roundAchieveGold(600 * Math.pow(t + 1, 1.7) * Math.pow(1.40, t) * achieveLateBoost(t, 5, 9, 2.2)),
    formatDesc: (target) => `Slay ${target.toLocaleString()} unique Colossi/Golems (Hard ×2)`,
  },
  {
    id: 'hero',
    icon: '🔱',
    name: 'Hero Commander',
    getCur: (s) => countUniqueModeClears(s, isHeroStage),
    getTarget: (t) => (t === 0 ? 1 : t * 2),
    getReward: (t) => roundAchieveGold(750 * Math.pow(t + 1, 1.7) * Math.pow(1.68, t) * achieveLateBoost(t, 3, 6, 3)),
    formatDesc: (target) => `Win ${target.toLocaleString()} unique Hero Arenas (Hard ×2)`,
  },
];

export const ACHIEVE_TRACK_KEYS: AchieveTrackId[] = ACHIEVE_TRACKS.map((t) => t.id);

export interface AchieveTrackState {
  tier: number;
  lv: number;
  cur: number;
  target: number;
  reward: number;
  desc: string;
  claimable: boolean;
  pendingSteps: number;
  maxed: boolean;
}

export function getAchieveTrackState(s: SaveData, def: AchieveTrackDef): AchieveTrackState {
  const rawTier = Number(s.achieveTiers?.[def.id] ?? 0);
  const tier = Number.isFinite(rawTier) ? Math.max(0, Math.min(ACHIEVE_MAX_TIER, Math.floor(rawTier))) : 0;
  const cur = Math.max(0, Math.floor(def.getCur(s) || 0));
  const maxed = tier >= ACHIEVE_MAX_TIER;
  const target = def.getTarget(maxed ? ACHIEVE_MAX_TIER - 1 : tier);
  const reward = def.getReward(maxed ? ACHIEVE_MAX_TIER - 1 : tier);
  let pendingSteps = 0;
  let probe = tier;
  while (probe < ACHIEVE_MAX_TIER && cur >= def.getTarget(probe)) {
    pendingSteps++;
    probe++;
  }
  return {
    tier,
    lv: maxed ? ACHIEVE_MAX_TIER : tier + 1,
    cur,
    target,
    reward,
    desc: def.formatDesc(target),
    claimable: pendingSteps > 0,
    pendingSteps,
    maxed,
  };
}

export function countClaimableAchieves(s: SaveData): number {
  let cnt = 0;
  for (let i = 0; i < ACHIEVE_TRACKS.length; i++) {
    cnt += getAchieveTrackState(s, ACHIEVE_TRACKS[i]).pendingSteps;
  }
  return cnt;
}

export function totalClaimedAchieves(s: SaveData): number {
  let sum = 0;
  for (let i = 0; i < ACHIEVE_TRACK_KEYS.length; i++) {
    const rawTier = Number(s.achieveTiers?.[ACHIEVE_TRACK_KEYS[i]] ?? 0);
    if (Number.isFinite(rawTier) && rawTier > 0) {
      sum += Math.min(ACHIEVE_MAX_TIER, Math.floor(rawTier));
    }
  }
  return sum;
}

export function loadSave(): SaveData {
  const s = defaultSave();
  try {
    let rawStr: string | null = null;
    try {
      rawStr = storeGet(SAVE_KEY);
    } catch {
      rawStr = mem[SAVE_KEY] ?? null;
    }
    if (!rawStr) return s;
    const raw = JSON.parse(rawStr);
    if (raw && typeof raw === 'object') {
      const goldNum = Number(raw.gold);
      s.gold = Number.isFinite(goldNum) && goldNum >= 0 ? Math.floor(goldNum) : 0;
      if (raw.stars && typeof raw.stars === 'object') {
        for (const [k, v] of Object.entries(raw.stars)) {
          const n = Number(v);
          if (Number.isFinite(n) && n >= 1) {
            const unified = k.endsWith('_h') ? k.slice(0, -2) : k;
            s.stars[unified] = Math.max(s.stars[unified] ?? 0, Math.min(3, Math.floor(n)));
          }
        }
      }
      const unlNum = Number(raw.unlocked);
      s.unlocked = Number.isFinite(unlNum) ? Math.max(1, Math.floor(unlNum)) : 1;
      if (totalStars(s) === 0 && s.unlocked <= 3) {
        s.unlocked = 1;
      }
      const stNum = Number(raw.stage);
      s.stage = Number.isFinite(stNum) ? Math.max(1, Math.min(s.unlocked, Math.floor(stNum))) : 1;
      s.mode = raw.mode === 'hard' || (!raw.mode && raw.hard) ? 'hard' : 'std';
      s.hard = s.mode === 'hard';
      s.muted = !!raw.muted;
      s.tutDone = !!raw.tutDone;
      s.forgeTutDone = !!raw.forgeTutDone;
      s.pieceTutSeen = Array.isArray(raw.pieceTutSeen)
        ? raw.pieceTutSeen.filter((v: unknown): v is number => typeof v === 'number')
        : [];
      if (raw.upg && typeof raw.upg === 'object') {
        (['march', 'multi', 'rope', 'gold'] as UpgradeKey[]).forEach((k) => {
          const lv = Number(raw.upg[k]);
          s.upg[k] = Number.isFinite(lv) ? Math.max(1, Math.min(UPG_MAX_LV[k], Math.floor(lv))) : 1;
        });
      }
      if (Array.isArray(raw.skills)) {
        const owned: SkillKey[] = [];
        for (const item of raw.skills) {
          const nk = normalizeSkillKey(item);
          if (nk && !owned.includes(nk)) owned.push(nk);
        }
        s.skills = owned;
      }
      if (Array.isArray(raw.equippedSkills)) {
        const eq: SkillKey[] = [];
        for (const item of raw.equippedSkills) {
          const nk = normalizeSkillKey(item);
          if (nk && s.skills.includes(nk) && !eq.includes(nk) && eq.length < 2) {
            eq.push(nk);
          }
        }
        s.equippedSkills = eq;
      }
      if (raw.skillLv && typeof raw.skillLv === 'object') {
        (['freeze', 'poison', 'snipe', 'meteor'] as SkillKey[]).forEach((k) => {
          const rawVal = k === 'poison' ? (raw.skillLv.poison ?? raw.skillLv.overdrive) : raw.skillLv[k];
          const lv = Number(rawVal);
          s.skillLv[k] = Number.isFinite(lv) ? Math.max(1, Math.min(SKILL_MAX_LV, Math.floor(lv))) : 1;
        });
      }
      if (raw.mastery && typeof raw.mastery === 'object') {
        MASTERY_KEYS.forEach((k) => {
          const mv = Number(raw.mastery[k]);
          s.mastery[k] = Number.isFinite(mv) ? Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(mv))) : 0;
        });
      }
      if (raw.skillEvo && typeof raw.skillEvo === 'object') {
        (['freeze', 'poison', 'snipe', 'meteor'] as SkillKey[]).forEach((k) => {
          s.skillEvo[k] = Boolean(raw.skillEvo[k]);
        });
      }
      if (Array.isArray(raw.cannons)) {
        const ownedC: CannonKey[] = ['royal'];
        for (const item of raw.cannons) {
          const ck = normalizeCannonKey(item);
          if (ck && !ownedC.includes(ck)) ownedC.push(ck);
        }
        s.cannons = ownedC;
      }
      const eqCan = normalizeCannonKey(raw.equippedCannon);
      s.equippedCannon = eqCan && s.cannons.includes(eqCan) ? eqCan : 'royal';
      if (raw.cannonLv && typeof raw.cannonLv === 'object') {
        (['royal', 'frost', 'siege'] as CannonKey[]).forEach((k) => {
          const lv = Number(raw.cannonLv[k]);
          s.cannonLv[k] = Number.isFinite(lv) ? Math.max(1, Math.min(CANNON_MAX_LV, Math.floor(lv))) : 1;
        });
      }
      if (Array.isArray(raw.heroes)) {
        const ownedH: HeroKey[] = ['paladin'];
        for (const item of raw.heroes) {
          const hk = normalizeHeroKey(item);
          if (hk && !ownedH.includes(hk)) ownedH.push(hk);
        }
        s.heroes = ownedH;
      }
      const eqHero = normalizeHeroKey(raw.equippedHero);
      s.equippedHero = eqHero && s.heroes.includes(eqHero) ? eqHero : 'paladin';
      if (raw.heroLv && typeof raw.heroLv === 'object') {
        (['paladin', 'archmage', 'bannerman', 'lancer'] as HeroKey[]).forEach((k) => {
          const lv = Number(raw.heroLv[k]);
          s.heroLv[k] = Number.isFinite(lv) ? Math.max(1, Math.min(HERO_MAX_LV, Math.floor(lv))) : 1;
        });
      }
      const shpLv = Number(raw.soldierHpLv);
      s.soldierHpLv = Number.isFinite(shpLv) ? getSoldierHp(shpLv) : 1;
      const ccLv = Number(raw.chargeCritLv);
      s.chargeCritLv = Number.isFinite(ccLv) ? Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(ccLv))) : 0;
      const egLv = Number(raw.eliteGuardLv);
      s.eliteGuardLv = Number.isFinite(egLv) ? Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(egLv))) : 0;
      if (raw.achieveTiers && typeof raw.achieveTiers === 'object') {
        for (const k of ACHIEVE_TRACK_KEYS) {
          const n = Number(raw.achieveTiers[k]);
          s.achieveTiers[k] = Number.isFinite(n) && n >= 0 ? Math.min(ACHIEVE_MAX_TIER, Math.floor(n)) : 0;
        }
      } else if (Array.isArray(raw.claimedAchieves)) {
        const old = new Set<string>(raw.claimedAchieves.filter((x: unknown): x is string => typeof x === 'string'));
        s.achieveTiers.stage = old.has('st_30') ? 6 : old.has('st_15') ? 3 : old.has('st_5') ? 1 : 0;
        s.achieveTiers.star = old.has('star_60') ? 6 : old.has('star_30') ? 3 : old.has('star_10') ? 1 : 0;
        s.achieveTiers.kills = old.has('kill_10k') ? 5 : old.has('kill_1k') ? 1 : 0;
        s.achieveTiers.boss = old.has('boss_20') ? 2 : 0;
        s.achieveTiers.siege = old.has('mode_siege') ? 1 : 0;
        s.achieveTiers.raid = old.has('mode_raid') ? 1 : 0;
        s.achieveTiers.hero = old.has('mode_hero') ? 1 : 0;
      }
      if (raw.stats && typeof raw.stats === 'object') {
        const cleanInt = (v: unknown): number => {
          const n = Number(v);
          return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
        };
        s.stats = {
          totalKills: cleanInt(raw.stats.totalKills),
          bossKills: cleanInt(raw.stats.bossKills),
          siegeClears: cleanInt(raw.stats.siegeClears),
          raidClears: cleanInt(raw.stats.raidClears),
          heroClears: cleanInt(raw.stats.heroClears),
        };
      }
      const rawGems = Number(raw.powerGems);
      s.powerGems = Number.isFinite(rawGems) ? Math.max(0, Math.min(3, Math.floor(rawGems))) : 3;
      const rawGemTs = Number(raw.gemUpdatedAt);
      s.gemUpdatedAt = Number.isFinite(rawGemTs) && rawGemTs >= 0 ? Math.floor(rawGemTs) : 0;
      s.gemPending = Boolean(raw.gemPending);
      const rawPendingAt = Number(raw.gemPendingAt);
      s.gemPendingAt = Number.isFinite(rawPendingAt) && rawPendingAt > 0 ? Math.floor(rawPendingAt) : 0;
      s.dailyDate = typeof raw.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dailyDate) ? raw.dailyDate : '';
      const rawDg = Number(raw.dailyDoubleGoldCnt);
      s.dailyDoubleGoldCnt = Number.isFinite(rawDg) ? Math.max(0, Math.min(5, Math.floor(rawDg))) : 0;
      const rawRa = Number(raw.dailyRubyAdCnt);
      s.dailyRubyAdCnt = Number.isFinite(rawRa) ? Math.max(0, Math.min(3, Math.floor(rawRa))) : 0;
      const rawRuby = Number(raw.rubies);
      s.rubies = Number.isFinite(rawRuby) && rawRuby > 0 ? Math.floor(rawRuby) : 0;
      s.rubyRetroGranted = Boolean(raw.rubyRetroGranted);
      s.runnerTickets = Array.isArray(raw.runnerTickets)
        ? Array.from(
            new Set<number>(
              (raw.runnerTickets as unknown[])
                .map((v) => Math.floor(Number(v)))
                .filter((v) => Number.isFinite(v) && v >= 9 && v % 9 === 0),
            ),
          )
            .sort((a, b) => a - b)
            .slice(-20)
        : [];
      s.runnerRetroDone = Boolean(raw.runnerRetroDone);
      const rawCk = Number(raw.checkinDay);
      s.checkinDay = Number.isFinite(rawCk) ? Math.max(0, Math.min(7, Math.floor(rawCk))) : 0;
      s.lastCheckinDate =
        typeof raw.lastCheckinDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastCheckinDate) ? raw.lastCheckinDate : '';
      const dq = raw.dailyQuests;
      if (dq && typeof dq === 'object') {
        const ci = (v: unknown): number => {
          const n = Number(v);
          return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
        };
        const cl = Array.isArray(dq.claimed) ? dq.claimed : [];
        s.dailyQuests = {
          wins: ci(dq.wins),
          kills: ci(dq.kills),
          bosses: ci(dq.bosses),
          claimed: [Boolean(cl[0]), Boolean(cl[1]), Boolean(cl[2])],
          bonusClaimed: Boolean(dq.bonusClaimed),
        };
      }
      const normOwned = <T extends string>(v: unknown, allowed: readonly T[]): T[] => {
        const out: T[] = ['default' as T];
        if (Array.isArray(v)) {
          for (const it of v) {
            if (allowed.includes(it as T) && !out.includes(it as T)) out.push(it as T);
          }
        }
        return out;
      };
      const normEq = <T extends string>(v: unknown, owned: readonly T[]): T =>
        owned.includes(v as T) ? (v as T) : ('default' as T);
      s.ownedCannonSkins = normOwned(raw.ownedCannonSkins, CANNON_SKIN_IDS);
      s.equippedCannonSkin = normEq(raw.equippedCannonSkin, s.ownedCannonSkins);
      s.ownedSoldierThemes = normOwned(raw.ownedSoldierThemes, SOLDIER_THEME_IDS);
      s.equippedSoldierTheme = normEq(raw.equippedSoldierTheme, s.ownedSoldierThemes);
      s.ownedFrames = normOwned(raw.ownedFrames, PROFILE_FRAME_IDS);
      s.equippedFrame = normEq(raw.equippedFrame, s.ownedFrames);
    }
  } catch {
    // ignore corrupted save
  }
  return s;
}

export function writeSave(s: SaveData): void {
  const str = JSON.stringify(s);
  mem[SAVE_KEY] = str;
  try {
    storeSet(SAVE_KEY, str);
  } catch {
    // memory fallback already updated
  }
}

export function upgCost(s: SaveData, k: UpgradeKey): number {
  const lv = Math.max(1, Math.min(UPG_MAX_LV[k], Math.floor(s.upg[k] || 1)));
  if (k === 'march') {
    const rounded = Math.round(90 * Math.pow(1.38, lv - 1));
    return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
  }
  if (k === 'multi') {
    const rounded = Math.round(95 * Math.pow(1.33, lv - 1));
    return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
  }
  if (k === 'rope') {
    const rounded = Math.round(UPG_BASE.rope * Math.pow(1.48, lv - 1));
    return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
  }
  const rounded = Math.round(UPG_BASE.gold * Math.pow(1.5, lv - 1));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export type MasteryKey = 'atk' | 'hp' | 'gold';
export const MASTERY_KEYS: readonly MasteryKey[] = ['atk', 'hp', 'gold'];
export const MASTERY_MAX_LV = 999;
export const MASTERY_UNLOCK_STAGE = 26;

export function masterySingleCost(lv: number): number {
  const safeLv = Math.max(0, Math.min(MASTERY_MAX_LV - 1, Math.floor(lv || 0)));
  const rounded = Math.round(30_000 * Math.pow(1.18, safeLv));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export function masteryBulkCost(curLv: number, count: number): { steps: number; cost: number } {
  const start = Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(curLv || 0)));
  const steps = Math.min(Math.max(1, Math.floor(count)), MASTERY_MAX_LV - start);
  let cost = 0;
  for (let i = start; i < start + steps; i++) {
    cost += masterySingleCost(i);
    if (!Number.isFinite(cost) || cost >= Number.MAX_SAFE_INTEGER) {
      cost = Number.MAX_SAFE_INTEGER;
      break;
    }
  }
  return { steps, cost };
}

export function getMasteryBonus(key: MasteryKey, rawLv: number): number {
  const lv = Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(rawLv || 0)));
  const t1 = Math.min(lv, 20);
  const t2 = Math.min(Math.max(0, lv - 20), 30);
  const t3 = Math.max(0, lv - 50);
  if (key === 'atk') return t1 * 0.02 + t2 * 0.012 + t3 * 0.008;
  if (key === 'hp') return t1 * 0.022 + t2 * 0.015 + t3 * 0.008;
  return t1 * 0.025 + t2 * 0.015 + t3 * 0.01;
}

export function getMasteryNextStep(key: MasteryKey, rawLv: number): number {
  const lv = Math.max(0, Math.floor(rawLv || 0));
  if (lv < 20) return key === 'atk' ? 0.02 : key === 'hp' ? 0.022 : 0.025;
  if (lv < 50) return key === 'atk' ? 0.012 : key === 'hp' ? 0.015 : 0.015;
  return key === 'atk' ? 0.008 : key === 'hp' ? 0.008 : 0.01;
}

export function getMasteryMult(s: SaveData, key: MasteryKey): number {
  return 1 + getMasteryBonus(key, s.mastery?.[key] ?? 0);
}

export function isMasteryUnlocked(s: SaveData): boolean {
  return (s.unlocked ?? 1) >= MASTERY_UNLOCK_STAGE;
}

export function isAllBasicStatsMaxed(s: SaveData): boolean {
  return (
    s.upg.march >= UPG_MAX_LV.march &&
    s.upg.multi >= UPG_MAX_LV.multi &&
    s.upg.rope >= UPG_MAX_LV.rope &&
    s.upg.gold >= UPG_MAX_LV.gold &&
    getSoldierHp(s.soldierHpLv) >= SOLDIER_HP_MAX_LV &&
    (s.chargeCritLv ?? 0) >= MAX_AWAKEN_UPG_LV &&
    (s.eliteGuardLv ?? 0) >= MAX_AWAKEN_UPG_LV
  );
}

const SKILL_UPG_BASE: Record<SkillKey, number> = { poison: 350, freeze: 750, snipe: 1000, meteor: 1200 };
const SKILL_UPG_MULT: Record<SkillKey, number> = { poison: 1.48, freeze: 1.52, snipe: 1.53, meteor: 1.56 };

export function skillUpgCost(s: SaveData, k: SkillKey): number {
  const lv = Math.max(1, Math.min(SKILL_MAX_LV, Math.floor(s.skillLv[k] || 1)));
  const rounded = Math.round(SKILL_UPG_BASE[k] * Math.pow(SKILL_UPG_MULT[k], lv - 1));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

const CANNON_UPG_BASE: Record<CannonKey, number> = { royal: 220, frost: 480, siege: 1400 };
const CANNON_UPG_MULT: Record<CannonKey, number> = { royal: 1.4, frost: 1.48, siege: 1.62 };

export function cannonUpgCost(s: SaveData, id: CannonKey): number {
  const lv = Math.max(1, Math.min(CANNON_MAX_LV, Math.floor(s.cannonLv?.[id] || 1)));
  const rounded = Math.round(CANNON_UPG_BASE[id] * Math.pow(CANNON_UPG_MULT[id], lv - 1));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

const HERO_UPG_BASE: Record<HeroKey, number> = { paladin: 900, archmage: 1600, bannerman: 1900, lancer: 1750 };
const HERO_UPG_MULT: Record<HeroKey, number> = { paladin: 1.48, archmage: 1.52, bannerman: 1.53, lancer: 1.52 };

export function heroUpgCost(s: SaveData, id: HeroKey): number {
  const lv = Math.max(1, Math.min(HERO_MAX_LV, Math.floor(s.heroLv?.[id] || 1)));
  const rounded = Math.round(HERO_UPG_BASE[id] * Math.pow(HERO_UPG_MULT[id], lv - 1));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export function soldierHpUpgCost(s: SaveData): number {
  const lv = getSoldierHp(s.soldierHpLv);
  const rounded = Math.round(22000 * Math.pow(2.15, Math.max(0, lv - 1)));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export const MAX_AWAKEN_UPG_LV = 10;

export function chargeCritCost(s: SaveData): number {
  const lv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV - 1, Math.floor(s.chargeCritLv || 0)));
  const rounded = Math.round(4500 * Math.pow(1.48, lv));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export function eliteGuardCost(s: SaveData): number {
  const lv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV - 1, Math.floor(s.eliteGuardLv || 0)));
  const rounded = Math.round(8500 * Math.pow(1.5, lv));
  return Number.isFinite(rounded) ? rounded : Number.MAX_SAFE_INTEGER;
}

export function getChargeCritChance(lv: number): number {
  const clamped = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(lv || 0)));
  return clamped * 0.035;
}

export function getHeroAwakenBoost(lv: number): number {
  const clamped = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(lv || 0)));
  return clamped * 0.015;
}

export function getEliteGuardChance(lv: number): number {
  const clamped = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(lv || 0)));
  return clamped * 0.02;
}

export function calcUpgradeRefund(s: SaveData): number {
  let total = 0;
  const probe = defaultSave();

  (['march', 'multi', 'rope', 'gold'] as UpgradeKey[]).forEach((k) => {
    const lv = Math.max(1, Math.min(UPG_MAX_LV[k], Math.floor(s.upg?.[k] || 1)));
    for (let i = 1; i < lv; i++) {
      probe.upg[k] = i;
      total += upgCost(probe, k);
    }
  });

  const ccLv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(s.chargeCritLv || 0)));
  for (let i = 0; i < ccLv; i++) {
    probe.chargeCritLv = i;
    total += chargeCritCost(probe);
  }

  const egLv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(s.eliteGuardLv || 0)));
  for (let i = 0; i < egLv; i++) {
    probe.eliteGuardLv = i;
    total += eliteGuardCost(probe);
  }

  const hpLv = getSoldierHp(s.soldierHpLv);
  for (let i = 1; i < hpLv; i++) {
    probe.soldierHpLv = i;
    total += soldierHpUpgCost(probe);
  }

  for (const k of MASTERY_KEYS) {
    const ml = Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(s.mastery?.[k] ?? 0)));
    for (let i = 0; i < ml; i++) total += masterySingleCost(i);
  }

  const ownedCannons = new Set<CannonKey>(s.cannons ?? ['royal']);
  for (const id of ownedCannons) {
    const def = CANNON_MAP[id];
    if (!def) continue;
    if (id !== 'royal') total += def.cost;
    const lv = Math.max(1, Math.min(CANNON_MAX_LV, Math.floor(s.cannonLv?.[id] || 1)));
    for (let i = 1; i < lv; i++) {
      probe.cannonLv[id] = i;
      total += cannonUpgCost(probe, id);
    }
  }

  const ownedHeroes = new Set<HeroKey>(s.heroes ?? ['paladin']);
  for (const id of ownedHeroes) {
    const def = HERO_MAP[id];
    if (!def) continue;
    // 🔱 Lancer unlock is paid in rubies → excluded from Gold refund (only Gold upgrade costs count)
    if (id !== 'paladin' && id !== 'lancer' && id !== 'bannerman') total += def.cost;
    const lv = Math.max(1, Math.min(HERO_MAX_LV, Math.floor(s.heroLv?.[id] || 1)));
    for (let i = 1; i < lv; i++) {
      probe.heroLv[id] = i;
      total += heroUpgCost(probe, id);
    }
  }

  const ownedSkills = new Set<SkillKey>(s.skills ?? []);
  for (const id of ownedSkills) {
    const def = SKILL_MAP[id];
    if (!def) continue;
    total += def.cost;
    const lv = Math.max(1, Math.min(SKILL_MAX_LV, Math.floor(s.skillLv?.[id] || 1)));
    for (let i = 1; i < lv; i++) {
      probe.skillLv[id] = i;
      total += skillUpgCost(probe, id);
    }
    if (s.skillEvo?.[id]) {
      total += SKILL_EVO_COST[id];
    }
  }

  return Number.isFinite(total) ? Math.max(0, Math.round(total)) : Number.MAX_SAFE_INTEGER;
}

export function resetUpgradesWithRefund(s: SaveData): number {
  const refund = calcUpgradeRefund(s);
  s.gold += refund;
  s.upg = { march: 1, multi: 1, rope: 1, gold: 1 };
  s.mastery = { atk: 0, hp: 0, gold: 0 };
  s.chargeCritLv = 0;
  s.eliteGuardLv = 0;
  s.soldierHpLv = 1;
  s.cannons = ['royal'];
  s.equippedCannon = 'royal';
  s.cannonLv = { royal: 1, frost: 1, siege: 1 };
  const hadLancer = (s.heroes ?? []).includes('lancer');
  const hadBannerman = (s.heroes ?? []).includes('bannerman');
  s.heroes = [
    'paladin',
    ...(hadBannerman ? (['bannerman'] as HeroKey[]) : []),
    ...(hadLancer ? (['lancer'] as HeroKey[]) : []),
  ];
  s.equippedHero = 'paladin';
  s.heroLv = { paladin: 1, archmage: 1, bannerman: 1, lancer: 1 };
  s.skills = [];
  s.equippedSkills = [];
  s.skillLv = { freeze: 1, poison: 1, snipe: 1, meteor: 1 };
  s.skillEvo = { poison: false, freeze: false, snipe: false, meteor: false };
  return refund;
}

function fmtUnitFloor(abs: number, divisor: number, maxDec: 1 | 2, suffix: string): string {
  const scale = maxDec === 2 ? 100 : 10;
  const floored = Math.floor((abs * scale) / divisor);
  const whole = Math.floor(floored / scale);
  const dec = floored % scale;
  if (dec === 0) return `${whole.toLocaleString()}${suffix}`;
  const decStr = maxDec === 2 ? String(dec).padStart(2, '0').replace(/0+$/, '') : String(dec);
  return `${whole.toLocaleString()}.${decStr}${suffix}`;
}

export function formatGold(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.floor(Math.abs(amount));
  if (abs < 10_000) return `${sign}${abs.toLocaleString()}`;
  if (abs < 1_000_000) return `${sign}${fmtUnitFloor(abs, 1_000, 1, 'K')}`;
  if (abs < 10_000_000) return `${sign}${fmtUnitFloor(abs, 1_000_000, 2, 'M')}`;
  if (abs < 1_000_000_000) return `${sign}${fmtUnitFloor(abs, 1_000_000, 1, 'M')}`;
  if (abs < 10_000_000_000) return `${sign}${fmtUnitFloor(abs, 1_000_000_000, 2, 'B')}`;
  if (abs < 1_000_000_000_000) return `${sign}${fmtUnitFloor(abs, 1_000_000_000, 1, 'B')}`;
  return `${sign}${fmtUnitFloor(abs, 1_000_000_000_000, 1, 'T')}`;
}

export function formatCompactNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  return Math.abs(v) < 100_000 ? Math.floor(v).toLocaleString() : formatGold(v);
}

export interface SkillStats {
  dur: number;
  freezeDmg: number;
  freezeSlow: number;
  poisonRadius: number;
  poisonTickDmg: number;
  meteorBonusDmg: number;
  meteorRadius: number;
  meteorCount: number;
  snipeDmg: number;
  snipeRadius: number;
  snipeCd: number;
  snipeBomberPct: number;
  snipeElitePct: number;
  snipeWolfPct: number;
  snipeBoulderPct: number;
  snipeBossPct: number;
  snipeRaidPct: number;
}

export function getSkillStats(id: SkillKey, rawLv: number): SkillStats {
  const lv = Math.max(1, Math.min(SKILL_MAX_LV, Math.floor(rawLv || 1)));
  const bonus = lv - 1;
  if (id === 'freeze') {
    return {
      dur: 3.5 + bonus * 0.15,
      freezeDmg: 1 + Math.floor(bonus / 6),
      freezeSlow: Math.min(0.86, 0.8 + bonus * 0.005),
      poisonRadius: 0,
      poisonTickDmg: 0,
      meteorBonusDmg: 0,
      meteorRadius: 0,
      meteorCount: 0,
      snipeDmg: 0,
      snipeRadius: 0,
      snipeCd: 0,
      snipeBomberPct: 0,
      snipeElitePct: 0,
      snipeWolfPct: 0,
      snipeBoulderPct: 0,
      snipeBossPct: 0,
      snipeRaidPct: 0,
    };
  }
  if (id === 'poison') {
    return {
      dur: 4.0,
      freezeDmg: 0,
      freezeSlow: 0,
      poisonRadius: 70,
      poisonTickDmg: 1.0 + bonus * 0.5,
      meteorBonusDmg: 0,
      meteorRadius: 0,
      meteorCount: 0,
      snipeDmg: 0,
      snipeRadius: 0,
      snipeCd: 0,
      snipeBomberPct: 0,
      snipeElitePct: 0,
      snipeWolfPct: 0,
      snipeBoulderPct: 0,
      snipeBossPct: 0,
      snipeRaidPct: 0,
    };
  }
  if (id === 'snipe') {
    return {
      dur: 0,
      freezeDmg: 0,
      freezeSlow: 0,
      poisonRadius: 0,
      poisonTickDmg: 0,
      meteorBonusDmg: 0,
      meteorRadius: 0,
      meteorCount: 0,
      snipeDmg: 12 + bonus * 3,
      snipeRadius: 42 + Math.floor(bonus * 1.5),
      snipeCd: Math.max(8.5, 11.0 - bonus * 0.28),
      snipeBomberPct: 0.30 + bonus * 0.05,
      snipeElitePct: 0.16 + bonus * 0.02,
      snipeWolfPct: 0.25 + bonus * 0.03,
      snipeBoulderPct: 0.22 + bonus * 0.025,
      snipeBossPct: 0.04 + bonus * 0.005,
      snipeRaidPct: 0.025 + bonus * 0.0035,
    };
  }
  return {
    dur: 0,
    freezeDmg: 0,
    freezeSlow: 0,
    poisonRadius: 0,
    poisonTickDmg: 0,
    meteorBonusDmg: Math.floor(bonus / 2),
    meteorRadius: Math.min(86, 72 + bonus * 1.5),
    meteorCount: Math.min(6, 4 + Math.floor(bonus / 6)),
    snipeDmg: 0,
    snipeRadius: 0,
    snipeCd: 0,
    snipeBomberPct: 0,
    snipeElitePct: 0,
    snipeWolfPct: 0,
    snipeBoulderPct: 0,
    snipeBossPct: 0,
    snipeRaidPct: 0,
  };
}

function fmtNum(v: number): string {
  return v.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

export function getCannonDesc(id: CannonKey, rawLv: number): string {
  const st = getCannonStats(id, rawLv);
  const ratePct = Math.round(st.rateMult * 100);
  const realRate = (BASE_FIRE_RATE * st.rateMult).toFixed(2);
  const propPct = Math.round(st.propMult * 100);
  if (id === 'frost') {
    return `Rate ${realRate}/s (${ratePct}%) · Scatter +${Math.round(st.bonusMulti * 100)}% · Slow -${Math.round(st.frostSlow * 100)}% · Shatter +${Math.round(st.frostShatterBonus * 100)}% · ${Math.round(st.frostDmgChance * 100)}% frostbite on death (${st.frostDmg} dmg)`;
  }
  if (id === 'siege') {
    return `Rate ${realRate}/s (${ratePct}%) · 2× HP heavy troops · Props ${propPct}% / Castle ${Math.round(st.castleMult * 100)}% · ${Math.round(st.siegeExplodeChance * 100)}% blast on kill (${st.siegeExplodeDmg} dmg)`;
  }
  const bonusTxt = st.bonusMulti > 0 ? ` · Bonus troops +${Math.round(st.bonusMulti * 100)}%` : '';
  const critTxt = st.royalCritChance > 0 ? ` · ${Math.round(st.royalCritChance * 100)}% 2× guards` : '';
  return `Rate ${realRate}/s (${ratePct}%) · Props/Castle ${propPct}%${bonusTxt}${critTxt}`;
}

export function getSkillDesc(id: SkillKey, lv: number): string {
  const def = SKILL_MAP[id];
  const st = getSkillStats(id, lv);
  if (id === 'freeze') {
    return `Freezes all enemies ${fmtNum(st.dur)}s (speed -${Math.round(st.freezeSlow * 100)}%) · stage-scaled burst · ${def.cd}s CD`;
  }
  if (id === 'poison') {
    return `4s venom cloud · stage-scaled ticks + %HP bonus vs elite/boss · ${def.cd}s CD`;
  }
  if (id === 'snipe') {
    return `Drag-aim snipe (${st.snipeRadius}px radius) · +${Math.round(st.snipeElitePct * 100)}% elite / ${(st.snipeBossPct * 100).toFixed(1)}% boss HP dmg · defuses bombers · ${fmtNum(st.snipeCd)}s CD`;
  }
  return `${st.meteorCount} meteors · stage-scaled + %HP dmg vs elite/boss/castle · ${def.cd}s CD`;
}

export function getThemeCopy(sp: StageSpec): ThemeInfo {
  if (sp.ti === 1) {
    return {
      name: THEMES[1].name,
      badge: `Choke x3 · Left x2 · Center x6 (HP ${sp.cHP}) · Gold Turret (HP ${sp.turHP})`,
      tip: `Capture the <b>right turret (${sp.turHP})</b> for auto support · break <b>Center x6 (${sp.cHP})</b>`,
    };
  }
  if (sp.ti === 2) {
    return {
      name: THEMES[2].name,
      badge: `Bridge x3 · 3-step +1 stairs · Center x6 (HP ${sp.cHP}) · Paladin Shrine ⚡${sp.shrineMax}`,
      tip: `Charge the <b>right shrine (${sp.shrineMax})</b> to deploy a hero · <b>Left +1×3</b> / <b>Center x6 (${sp.cHP})</b>`,
    };
  }
  if (sp.ti === 3) {
    return {
      name: THEMES[3].name,
      badge: `Choke x3 · A Bomb (${sp.bombAHp}) · B x3 · C x6 (${sp.cHP}) · D Triple Bomb (${sp.bombDHp})`,
      tip: `<b>A Bomb (${sp.bombAHp}) · D Triple (${sp.bombDHp})</b> endless barrage (${sp.bombDmg} dmg) · <b>B x3 / C x6 (${sp.cHP})</b>`,
    };
  }
  if (sp.ti === 4) {
    return {
      name: THEMES[4].name,
      badge: `Castle Siege · Castle HP ${sp.castleMaxHp} · A Catapult (${sp.catapultHp}) · B x3 · C x6 (${sp.cHP}) · D Ram (${sp.ramChargeMax})`,
      tip: `Destroy the <b>enemy castle (${sp.castleMaxHp})</b> to win · <b>A Catapult (-${sp.catapultCastleDmg}) · D Ram (-${sp.ramCastleDmg})</b>`,
    };
  }
  if (sp.ti === 5) {
    return {
      name: THEMES[5].name,
      badge: `Colossus Raid · A Triple Bomb (${sp.bombDHp}) · B x3 · C x6 (${sp.cHP}) · D Hero Shrine (${sp.shrineMax})`,
      tip: `Slay the <b>Abyss Colossus (${sp.raidBossHp})</b> · burst its <b>weak point ×1.5</b> with <b>A Triple Bomb · D Hero Shrine</b>`,
    };
  }
  if (sp.ti === 6) {
    return {
      name: THEMES[6].name,
      badge: `Hero Arena · L 🛡️Paladin (${sp.heroShrineLeft}) · M ⚡Archmage (${sp.heroShrineMid}) · R 🔱Lancer (${sp.heroShrineRight})`,
      tip: 'Command heroes from 3 shrines (max 8) · beat the <b>5-boss rush</b> · at cap: heal 22% HP + 3.2s frenzy',
    };
  }
  if (sp.ti === 7) {
    return {
      name: THEMES[7].name,
      badge: `Gate 25 · A Turret (${sp.turHP}) · B x2 · C x4 (${sp.cHP}) · D Triple Bomb (${sp.bombDHp}) · E Hero Shrine (${sp.shrineMax})`,
      tip: `Defeat the <b>Ancient Golem (${formatGold(sp.golemBossHp)})</b> within ${sp.duration}s · clear rubble · burst its cracks (×1.35)`,
    };
  }
  return {
    name: THEMES[0].name,
    badge: `Choke x3 · Left x4 (HP ${sp.lHP}) · Center x6 (HP ${sp.cHP}) · Right x2`,
    tip: `Break <b>Center x6 (${sp.cHP})</b> · <b>Left x4 (${sp.lHP})</b> → into <b>Choke x${sp.neck}</b>`,
  };
}

// Baseline focused prop DPS for a naturally progressing player (incl. feats; Royal Cannon · simulated average)
const PROP_REF_DPS: [number, number][] = [
  [20, 91],
  [25, 113],
  [30, 190],
  [40, 341],
  [50, 507],
  [60, 654],
  [70, 757],
  [80, 870],
  [90, 963],
  [100, 977],
  [125, 1053],
  [150, 1078],
];

function propRefDps(st: number): number {
  const t = PROP_REF_DPS;
  if (st <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (st <= t[i][0]) {
      const [x0, y0] = t[i - 1];
      const [x1, y1] = t[i];
      return y0 + ((y1 - y0) * (st - x0)) / (x1 - x0);
    }
  }
  return t[t.length - 1][1] + (st - t[t.length - 1][0]) * 1.0;
}

export function getSpec(st: number, hard: boolean, goldUpgLv: number): StageSpec {
  const safeSt = Number.isFinite(st) ? Math.max(1, Math.floor(st)) : 1;
  const safeGoldLv = Number.isFinite(goldUpgLv) ? Math.max(1, Math.floor(goldUpgLv)) : 1;
  const isGolem = isGolemStage(safeSt);
  const isRaid = !isGolem && isRaidStage(safeSt);
  const isHero = !isGolem && !isRaid && isHeroStage(safeSt);
  const ti = isGolem ? 7 : isRaid ? 5 : isHero ? 6 : (safeSt - 1) % 5;
  const cycle = Math.floor((safeSt - 1) / 5);
  const post10 = Math.max(0, safeSt - 10);
  // After ST 50, sqrt soft-cap so prop HP keeps pace with Dominion rDmg growth
  const effPropSt = safeSt <= 50 ? safeSt : 50 + Math.sqrt(safeSt - 50) * 2.2;
  // Prop min HP: target break time (s) × baseline DPS (gentle ramp ST 16→46; no change at ST 24 and below where legacy values are larger)
  const propFloorW = Math.max(0, Math.min(1, (safeSt - 16) / 30));
  const propFloor = (sec: number, hardMult: number): number =>
    Math.round(sec * propRefDps(safeSt) * propFloorW * (hard ? hardMult : 1));
  const effVolSt = Math.min(safeSt, 10);
  const cardEra = safeSt >= 10;
  const volScale = (1 + (effVolSt - 1) * 0.14 + post10 * 0.07) * (hard ? 1.12 : 1) * (cardEra ? 1.2 : 1);
  const topRopeScale =
    Math.pow(1.13, Math.min(safeSt - 1, 14)) * (1 + Math.max(0, effPropSt - 15) * 0.14) * (hard ? 1.14 : 1.0);
  const shrineScale =
    Math.pow(1.16, Math.min(safeSt - 1, 14)) * (1 + Math.max(0, effPropSt - 15) * 0.22) * (hard ? 1.18 : 1.0);
  const heroBoostSt = Math.min(safeSt, 48);
  const heroLateBoost =
    1 + Math.max(0, heroBoostSt - 25) * 0.085 + Math.max(0, heroBoostSt - 38) * 0.11;
  const heroShrineScale =
    Math.pow(1.12, Math.min(safeSt - 1, 14)) *
    (1 + Math.max(0, effPropSt - 15) * 0.14) *
    (hard ? 1.15 : 1.0) *
    heroLateBoost;
  const turLateBoost = 1 + Math.max(0, effPropSt - 20) * 0.045;
  const bombScale = (1 + Math.min(safeSt - 1, 9) * 0.18 + post10 * 0.12) * (hard ? 1.12 : 1);
  const ramPowerScale = (1 + Math.min(safeSt - 1, 9) * 0.18 + post10 * 0.28) * (hard ? 1.12 : 1);
  const heroHpScale = (1 + Math.min(safeSt - 1, 9) * 0.08 + post10 * 0.05) * (hard ? 1.05 : 1.0);
  const isStage1Theme = ti === 0;
  const isSiege = !isGolem && !isRaid && !isHero && ti === 4;
  const midRopeBoost = safeSt >= 6 ? 1.1 : 1.0;
  const siegeMidBoost = 1 + Math.min(Math.max(0, effPropSt - 18), 22) * 0.052;
  const siegePropScale =
    Math.pow(1.12, Math.min(safeSt - 1, 14)) *
    (1 + Math.max(0, effPropSt - 15) * 0.13) *
    siegeMidBoost *
    (hard ? 1.12 : 1.0);
  const catapultDmgPct = Math.max(0.043, 0.06 - Math.max(0, safeSt - 5) * 0.00045);
  const ramDmgPct = Math.max(0.125, 0.18 - Math.max(0, safeSt - 5) * 0.0015);
  const bombLateScale =
    safeSt <= 4
      ? 1.0
      : Math.pow(1.045, Math.min(safeSt - 4, 26)) * (1 + Math.max(0, effPropSt - 30) * 0.04);
  const baseCenterHp = ti === 2 ? 26 : ti === 1 ? 36 : ti === 3 || ti === 4 || ti === 5 || ti === 7 ? 30 : 32;
  const heroHp = Math.round(65 * 0.8 * heroHpScale);
  const castleLateBoost =
    safeSt <= 10
      ? 1.0
      : 1 + Math.max(0, safeSt - 10) * 0.03 + Math.max(0, safeSt - 20) * 0.035 + Math.max(0, safeSt - 30) * 0.045;
  const baseCastleHp = (420 + safeSt * 85) * (hard ? 1.3 : 1) * (1 + post10 * 0.12) * (cardEra ? 1.35 : 1);
  const castleMaxHp = Math.round(baseCastleHp * castleLateBoost);
  const castleGoldRate = 0.08 / castleLateBoost;
  const siegeBossRelief = isSiege ? 0.8 : 1.0;
  const cursedLateBoost =
    1 + Math.max(0, effPropSt - 15) * 0.055 + Math.max(0, effPropSt - 28) * 0.065;
  const goblinHp = Math.round(13 * topRopeScale * cursedLateBoost);
  const cursedBannerHp = Math.round(19 * topRopeScale * cursedLateBoost);
  const minusBannerBase = safeSt <= 15 ? 1 : 1 + Math.floor((safeSt - 11) / 8);
  const minusBannerDmg = hard && safeSt >= 31 ? minusBannerBase + 1 : minusBannerBase;
  const raidLateBoost =
    safeSt <= 21
      ? 1.0
      : 1 + Math.max(0, safeSt - 21) * 0.025 + Math.max(0, safeSt - 35) * 0.035;
  const raidStdBase =
    480 + safeSt * 100 + Math.max(0, safeSt - 10) * 115 + Math.max(0, safeSt - 25) * 90;
  const baseRaidHp = raidStdBase * (hard ? 1.25 : 1.0);
  const raidBossHp = Math.round(baseRaidHp * raidLateBoost);
  const raidGoldRate = 0.06 / raidLateBoost;
  const enemyHpMult = (cardEra ? 1.35 + post10 * 0.3 : 1.0) * (hard ? 1.25 : 1.0);
  const bombDmg = Math.max(3 + cycle, Math.round((2.6 + cycle * 0.35) * enemyHpMult));
  const turShellDmg = Math.max(2 + Math.floor(cycle / 2), Math.round((1.7 + cycle * 0.22) * enemyHpMult));
  const golemBossHp = Math.round((raidStdBase * raidLateBoost * 1.45 + 5500) * (hard ? 1.3 : 1.0));
  const golemGoldRate = 0.015 / raidLateBoost;
  const earlyBossBoost = 1 + 1.8 * Math.pow(Math.max(0, 1 - (safeSt - 1) / 29), 1.6);
  const normalBossBoost = !isGolem && !isRaid && !isHero && safeSt >= 10 ? 1 + (safeSt - 9) * 0.2 : 1.0;
  const baseEliteInterval =
    isGolem || safeSt < 4
      ? 0
      : safeSt < 10
        ? Math.max(8.0, 12.5 - (safeSt - 4) * 0.75)
        : safeSt <= 18
          ? Math.max(3.5, 5.6 - post10 * 0.25)
          : Math.max(2.0, 3.5 - (safeSt - 18) * 0.045);
  const eliteHp = Math.round((8 + safeSt * 1.6) * (hard ? 1.25 : 1) * (1 + post10 * 0.22) * (cardEra ? 1.32 : 1));
  const bomberInterval =
    isGolem || isRaid || safeSt < 18
      ? 0
      : isHero
        ? Math.max(5.5, 9.0 - (safeSt - 18) * 0.16)
        : Math.max(6.5, 11.5 - (safeSt - 18) * 0.22);
  const bomberHp = isGolem || isRaid || safeSt < 18 ? 0 : Math.max(5, Math.round(eliteHp * 0.28));
  return {
    ti,
    neck: 3,
    van: Math.round((isGolem ? 8 : isRaid ? 4 : isHero ? 12 : ti === 4 ? 18 : 28) * volScale),
    baseRate: Math.round(
      (isGolem
        ? 2.4
        : isRaid
          ? 2.2
          : isHero
            ? 4.6
            : isStage1Theme
              ? 9
              : ti === 1
                ? 9.5
                : ti === 2
                  ? 11.5
                  : ti === 3
                    ? 11.0
                    : ti === 4
                      ? 8.8
                      : 10.0) * volScale,
    ),
    peakRate: Math.round(
      (isGolem
        ? 5.8
        : isRaid
          ? 5.6
          : isHero
            ? 12.5
            : isStage1Theme
              ? 28
              : ti === 1
                ? 27
                : ti === 2
                  ? 33
                  : ti === 3
                    ? 34
                    : ti === 4
                      ? 25.5
                      : 30) * volScale,
    ),
    duration: isGolem ? 50 : isRaid ? 45 : isHero ? 36 : isStage1Theme ? 24 : ti === 1 ? 32 : ti === 4 ? 42 : 34,
    hard,
    hasOverlord: isGolem || isRaid ? false : hard || safeSt >= 10,
    hasTier4: safeSt >= 10,
    hasTier5: safeSt >= 40,
    mutators: getStageMutators(safeSt),
    twinBossPair: getTwinBossPair(safeSt),
    isSiege,
    isRaid,
    isHeroStage: isHero,
    isGolemStage: isGolem,
    golemBossHp,
    golemGoldRate,
    heroShrineLeft: Math.round(20 * heroShrineScale),
    heroShrineMid: Math.round(23 * heroShrineScale),
    heroShrineRight: Math.round(17 * heroShrineScale),
    raidBossHp,
    raidGoldRate,
    goblinHp,
    castleMaxHp,
    castleGoldRate,
    cursedBannerHp,
    minusBannerDmg,
    catapultHp: Math.max(Math.round(16 * siegePropScale), propFloor(2.0, 1.12)),
    catapultCastleDmg: Math.max(30, Math.round(castleMaxHp * catapultDmgPct)),
    ramChargeMax: Math.max(Math.round(32 * siegePropScale), propFloor(4.0, 1.12)),
    ramHp: Math.round(52 * ramPowerScale),
    ramCastleDmg: Math.max(60, Math.round(castleMaxHp * ramDmgPct)),
    eliteInterval: isHero && baseEliteInterval > 0 ? Math.max(2.2, baseEliteInterval * 0.8) : baseEliteInterval,
    eliteWaveChance: isGolem || isRaid || safeSt < 13 ? 0 : Math.min(0.008, (safeSt - 12) * 0.00018) * (isHero ? 0.5 : 1),
    eliteMaxActive: isHero
      ? Math.min(6, 3 + Math.floor(Math.max(0, safeSt - 8) / 12))
      : Math.min(8, 3 + Math.floor(Math.max(0, safeSt - 5) / 10)),
    eliteHp,
    eliteCleaveMax: Math.min(10, 4 + Math.floor(safeSt / 4)),
    bomberInterval,
    bomberHp,
    enemyHpMult,
    rampShift: Math.min(0.16, (safeSt - 1) * 0.018),
    bossHp: Math.round(
      (14 + safeSt * 4) *
        (hard ? 1.25 : 1) *
        (1 + post10 * 0.18) *
        (cardEra ? 1.32 : 1) *
        earlyBossBoost *
        normalBossBoost *
        siegeBossRelief,
    ),
    overlordHp: Math.round(
      (20 + safeSt * 6) *
        (hard ? 1.35 : 1.05) *
        (1 + post10 * 0.2) *
        (cardEra ? 1.32 : 1) *
        earlyBossBoost *
        normalBossBoost *
        siegeBossRelief,
    ),
    finalBossType: safeSt % 3 === 1 ? 'behemoth' : safeSt % 3 === 2 ? 'summoner' : 'overlord',
    cHP: isHero ? 0 : Math.max(Math.round(baseCenterHp * topRopeScale * midRopeBoost), propFloor(3.5, 1.14)),
    lHP: ti === 0 ? Math.max(Math.round(13 * topRopeScale * midRopeBoost), propFloor(3.5, 1.14)) : 0,
    turHP: Math.round(28 * topRopeScale * turLateBoost),
    turReinforce: 6 + cycle * 2 + (hard ? 1 : 0),
    turInterval: Math.max(1.2, 1.7 - cycle * 0.14),
    turShells: 2 + cycle,
    turShellDmg,
    shrineMax: Math.max(Math.round(18 * shrineScale), propFloor(2.4, 1.18)),
    heroHp,
    heroAwkHp: Math.round(heroHp * 1.45),
    heroCleave: 16 + cycle * 4,
    heroDmg:
      2 +
      Math.floor(safeSt / 5) +
      Math.floor(Math.max(0, safeSt - 10) * 0.35) +
      Math.floor(Math.max(0, safeSt - 25) * 0.45),
    bombAHp: Math.max(Math.round(10 * bombScale * bombLateScale), propFloor(1.8, 1.12)),
    bombDHp: Math.max(Math.round(22 * bombScale * bombLateScale), propFloor(2.8, 1.12)),
    bombDmg,
    bombRadius: Math.min(68, 50 + cycle * 5),
    goldPerKill: 0.25 * (1 + (safeSt - 1) * 0.12) * (1 + post10 * 0.18) * getGoldMult(safeGoldLv) * (hard ? 1.5 : 1),
  };
}

export function getEnemySpawnRate(sp: StageSpec, timeSec: number): number {
  if (!Number.isFinite(timeSec) || timeSec < 0) return 0;
  if (!sp.isSiege && !sp.isRaid && !sp.isGolemStage && timeSec >= sp.duration) return 0;
  const progress = Math.min(1, timeSec / Math.max(1, sp.duration));
  const base = Math.max(1, sp.baseRate);
  const peak = Math.max(base, sp.peakRate);
  return base * Math.pow(peak / base, progress);
}

export function getEnemyHpForTime(sp: StageSpec, timeSec: number, rng = Math.random()): number {
  if (!Number.isFinite(timeSec) || timeSec <= 0) return 1;
  const rampDur = Math.max(1, sp.duration);
  const p = Math.min(1, timeSec / rampDur + sp.rampShift * 0.5 + (sp.isHeroStage ? 0.14 : 0));
  if (sp.hasTier5) {
    let baseHp = 1;
    if (p < 0.2) baseHp = 1;
    else if (p < 0.44) {
      const t = (p - 0.2) / 0.24;
      baseHp = rng < t ? 2 : 1;
    } else if (p < 0.64) {
      const t = (p - 0.44) / 0.2;
      baseHp = rng < t ? 3 : 2;
    } else if (p < 0.78) {
      const t = (p - 0.64) / 0.14;
      baseHp = rng < t ? 4 : 3;
    } else {
      const t = Math.min(1, (p - 0.78) / 0.22);
      if (rng < t * 0.65) return Math.max(100, Math.round(9.75 * sp.enemyHpMult));
      baseHp = 4;
    }
    return Math.max(1, Math.round(baseHp * sp.enemyHpMult));
  }
  if (sp.hasTier4) {
    let baseHp = 1;
    if (p < 0.25) baseHp = 1;
    else if (p < 0.55) {
      const t = (p - 0.25) / 0.3;
      baseHp = rng < t ? 2 : 1;
    } else if (p < 0.72) {
      const t = (p - 0.55) / 0.17;
      baseHp = rng < t ? 3 : 2;
    } else {
      const t = Math.min(1, (p - 0.72) / 0.28);
      baseHp = rng < t * 0.75 ? 4 : 3;
    }
    return Math.max(1, Math.round(baseHp * sp.enemyHpMult));
  }
  let baseHp = 1;
  if (p < 0.3) baseHp = 1;
  else if (p < 0.65) {
    const t = (p - 0.3) / 0.35;
    baseHp = rng < t ? 2 : 1;
  } else {
    const t = (p - 0.65) / 0.35;
    baseHp = rng < t ? 3 : 2;
  }
  return Math.max(1, Math.round(baseHp * (sp.hard ? 1.15 : 1.0)));
}

export function wallBounds(ti: number, y: number): [number, number] {
  if (ti === 6) {
    if (y <= 460) {
      const t = Math.max(0, Math.min(1, (y - 122) / (460 - 122)));
      return [68 - 10 * t, 352 + 10 * t];
    }
    return [58, 362];
  }
  if (ti === 7) {
    const funnelStart = NECK_Y - 94;
    const expandEnd = NECK_Y + 26;
    if (y < funnelStart) return [24, 396];
    if (y < NECK_Y) {
      const k = (y - funnelStart) / (NECK_Y - funnelStart);
      const s = k * k * (3 - 2 * k);
      return [24 + (DIV4_1 - 24) * s, 396 - (396 - DIV4_3) * s];
    }
    if (y < expandEnd) {
      return [DIV4_1, DIV4_3];
    }
    return [50, 370];
  }
  if (ti === 3 || ti === 4 || ti === 5) {
    const funnelStart = NECK_Y - 94;
    const expandEnd = NECK_Y + 26;
    if (y < funnelStart) return [24, 396];
    if (y < NECK_Y) {
      const k = (y - funnelStart) / (NECK_Y - funnelStart);
      const s = k * k * (3 - 2 * k);
      return [24 + (DIV4_1 - 24) * s, 396 - (396 - DIV4_3) * s];
    }
    if (y < expandEnd) {
      return [DIV4_1, DIV4_3];
    }
    return [56, 364];
  }
  if (ti === 2) {
    const funnelStart = NECK_Y - 84;
    const expandEnd = NECK_Y + 28;
    if (y < funnelStart) return [26, 394];
    if (y < NECK_Y) {
      const k = (y - funnelStart) / (NECK_Y - funnelStart);
      const s = k * k * (3 - 2 * k);
      return [26 + 76 * s, 394 - 126 * s];
    }
    if (y < expandEnd) {
      const t = (y - NECK_Y) / (expandEnd - NECK_Y);
      return [102 - 46 * t, DIV_R];
    }
    return [56, 364];
  }
  if (ti === 1) {
    const funnelStart = NECK_Y - 103;
    const expandEnd = NECK_Y + 28;
    const flareStart = NECK_Y + 64;
    if (y < funnelStart) return [46, 374];
    if (y < NECK_Y) {
      const k = (y - funnelStart) / (NECK_Y - funnelStart);
      const s = k * k * (3 - 2 * k);
      return [46 + 86 * s, 374 - (374 - DIV_R) * s];
    }
    if (y < expandEnd) {
      const t = (y - NECK_Y) / (expandEnd - NECK_Y);
      return [132 - 76 * t, DIV_R];
    }
    const k3 = Math.max(0, (y - flareStart) / (H - flareStart));
    return [56 - 14 * k3, 374 + 8 * k3];
  }
  const topL = 18;
  const topR = 402;
  const funnelStart = NECK_Y - 103;
  const flareStart = NECK_Y + 64;
  if (y < funnelStart) return [topL, topR];
  if (y < NECK_Y) {
    const k = (y - funnelStart) / (NECK_Y - funnelStart);
    const s = k * k * (3 - 2 * k);
    return [topL + (142 - topL) * s, topR - (topR - 278) * s];
  }
  if (y < flareStart) {
    const k2 = (y - NECK_Y) / (flareStart - NECK_Y);
    const s2 = k2 * k2 * (3 - 2 * k2);
    return [142 - 86 * s2, 278 + 96 * s2];
  }
  const k3 = (y - flareStart) / (H - flareStart);
  return [56 - 14 * k3, 374 + 8 * k3];
}

// ───────── Canvas text scale: PC shows the 420x760 game scaled down, so battle text is drawn larger there ─────────
let canvasTextScale = 1;
export function setCanvasTextScale(v: number): void {
  canvasTextScale = Math.max(1, Math.min(1.6, v));
}
export function getCanvasTextScale(): number {
  return canvasTextScale;
}
/** Font size in px for battle canvas text, enlarged on PC. */
export function tpx(px: number): number {
  return Math.round(px * canvasTextScale * 10) / 10;
}

export function rRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const sw = Math.max(0, w);
  const sh = Math.max(0, h);
  const rr = Math.max(0, Math.min(r, sw * 0.5, sh * 0.5));
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + sw, y, x + sw, y + sh, rr);
  c.arcTo(x + sw, y + sh, x, y + sh, rr);
  c.arcTo(x, y + sh, x, y, rr);
  c.arcTo(x, y, x + sw, y, rr);
  c.closePath();
}
