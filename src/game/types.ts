import type { SaveData, SkillKey, HeroKey, MutatorKey, MutatorDef, FinalBossType } from './stages';
import type { CardKey, TacticalCardDef, SynergyKey, SynergyDef } from './cards';
export type { CardKey, TacticalCardDef, SynergyKey, SynergyDef, HeroKey, MutatorKey, MutatorDef, FinalBossType };

export type Lane = 'LEFT' | 'CENTER' | 'RIGHT' | 'A' | 'B' | 'C' | 'D' | 'E';
export type BossType = 'siege' | 'overlord' | 'behemoth' | 'summoner' | 'colossus' | 'golem';

export interface BlueUnit {
  x: number;
  y: number;
  prevY: number;
  originLane: Lane;
  tier1Used: boolean;
  neckUsed: boolean;
  st: number;
  spread: number;
  animPhase: number;
  power: number;
  variant?: 'normal' | 'frost' | 'siege';
  bannerUsed?: boolean;
  bannerBuffed?: boolean;
  windImprint?: 'blue' | 'red';
  cavalryReady?: boolean;
  chargeCritReady?: boolean;
  eliteGuard?: boolean;
  prevX?: number;
  dead: boolean;
}

export interface RedUnit {
  x: number;
  y: number;
  prevY: number;
  prevX?: number;
  slot: number;
  flank: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  isBoss?: boolean;
  bossType?: BossType;
  bossPhase?:
    | 'idle'
    | 'walk'
    | 'windup1'
    | 'windup2'
    | 'slam'
    | 'recover'
    | 'cast'
    | 'throw'
    | 'stomp_warn'
    | 'stomp'
    | 'crack';
  bossPhaseT?: number;
  bossSkillCD?: number;
  bossCastCount?: number;
  bossTargetX?: number;
  bossTargetY?: number;
  summonedByBoss?: boolean;
  isTwinBoss?: boolean;
  splitChild?: boolean;
  isElite?: boolean;
  isWerewolf?: boolean;
  isBomber?: boolean;
  bomberFuse?: number;
  isMiniGolem?: boolean;
  golemThrowCd?: number;
  golemStompCd?: number;
  golemSummonCd?: number;
  isRaidGuard?: boolean;
  cleaveCd?: number;
  cleaveSw?: number;
  slowTimer?: number;
  slowStrength?: number;
  poisonVulnTimer?: number;
  animPhase: number;
  dead: boolean;
}

export interface BoulderPile {
  laneIdx: 0 | 1 | 2 | 3 | 4;
  wx: number;
  wy: number;
  hp: number;
  maxHp: number;
}

export interface GolemBoulderFx {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  laneIdx: 0 | 1 | 2 | 3 | 4;
  t: number;
  dur: number;
}

export interface VoidOrbFx {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
  isSecondary?: boolean;
}

export interface ThunderStrikeFx {
  x: number;
  y: number;
  t: number;
  warnDur: number;
  struck: boolean;
  fadeT: number;
}

export interface LightningArcFx {
  pts: Array<{ x: number; y: number }>;
  t: number;
  maxT: number;
  awk: boolean;
}

export type UnitHeroType = HeroKey;

export interface HeroUnit {
  x: number;
  y: number;
  hp: number;
  max: number;
  awk: boolean;
  heroType?: UnitHeroType;
  auraT?: number;
  cloneCd?: number;
  furyTimer?: number;
  lancerState?: 'charge' | 'fight';
  lancerChargeCd?: number;
  lancerTx?: number;
  lancerTy?: number;
  lancerHitIds?: Set<number>;
  cd: number;
  sw: number;
  dead: boolean;
}

export interface RamUnit {
  x: number;
  y: number;
  hp: number;
  max: number;
  cd: number;
  dead: boolean;
}

export interface CastleVolley {
  tx: number;
  ty: number;
  t: number;
  dur: number;
  radius: number;
}

export interface RingFx {
  x: number;
  y: number;
  r: number;
  max: number;
  col: string;
}

export interface PopFx {
  x: number;
  y: number;
  txt: string;
  col: string;
  t: number;
}

export interface TracerFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  t: number;
  maxT: number;
}

export interface BombDropFx {
  tx: number;
  ty: number;
  t: number;
  dur: number;
  dmg: number;
  radius: number;
  triple: boolean;
  meteor?: boolean;
  poisonDur?: number;
  poisonTickDmg?: number;
  siegeCastleDmg?: number;
  evolved?: boolean;
  spawnFireZone?: boolean;
}

export interface PoisonCloud {
  x: number;
  y: number;
  radius: number;
  rem: number;
  maxDur: number;
  tickCd: number;
  ticksLeft?: number;
  dmg: number;
  evolved?: boolean;
}

export interface FireZone {
  x: number;
  y: number;
  radius: number;
  rem: number;
  maxDur: number;
  tickCd: number;
  dmg: number;
}

export interface PendingBomb {
  delay: number;
  dmg: number;
  radius: number;
  triple: boolean;
  seq: number;
  meteor?: boolean;
  evolved?: boolean;
  spawnFireZone?: boolean;
}

export interface SnipeBeamFx {
  x: number;
  y: number;
  radius: number;
  t: number;
  maxT: number;
  evolved: boolean;
}

export interface PendingSnipeFx {
  delay: number;
  baseDmg: number;
  radius: number;
  evolved: boolean;
  pctScale: number;
}

export interface HudSkillState {
  id: SkillKey;
  cd: number;
  maxCd: number;
  active: number;
  evolved?: boolean;
}

export interface HudSnapshot {
  stage: number;
  isTimedBoss?: boolean;
  timeSec: number;
  duration: number;
  spawnRate: number;
  blue: number;
  red: number;
  castleHp?: number;
  castleMaxHp?: number;
  skills: HudSkillState[];
}

export interface BattleResult {
  win: boolean;
  isSiege?: boolean;
  isRaid?: boolean;
  isHeroStage?: boolean;
  isGolemStage?: boolean;
  raidTimeout?: boolean;
  timeSec: number;
  stars: number;
  kills: number;
  bossKills: number;
  killGold: number;
  unpaidGold: number;
  revived?: boolean;
}

export interface ReviveOfferInfo {
  stage: number;
  reason: 'breach' | 'timeout';
  isTimedBoss: boolean;
}

export interface BriefingInfo {
  stage: number;
  hard: boolean;
  isSiege: boolean;
  isRaid?: boolean;
  isHeroStage?: boolean;
  isGolemStage?: boolean;
  raidBossHp?: number;
  golemBossHp?: number;
  duration: number;
  castleMaxHp: number;
  hasCards: boolean;
  hasSynergy?: boolean;
  mutators?: MutatorKey[];
  twinBossPair?: [FinalBossType, FinalBossType] | null;
}

export interface BattleCallbacks {
  getSave: () => SaveData;
  onGoldEarned: (delta: number) => void;
  onHud: (hud: HudSnapshot) => void;
  onFinish: (result: BattleResult) => void;
  onBanner?: (text: string, art?: string) => void;
  onReviveOffer?: (info: ReviveOfferInfo) => void;
  onPlayerMove?: () => void;
  onCardOffer?: (cards: TacticalCardDef[], synergyHints?: Partial<Record<CardKey, SynergyDef>>) => void;
  onSynergy?: (syn: SynergyDef) => void;
  onMutatorsChange?: (muts: MutatorKey[]) => void;
  onBriefing?: (info: BriefingInfo) => void;
  onGemPendingArm?: () => void;
}

export const DIV5_1 = 114;
export const DIV5_2 = 178;
export const DIV5_3 = 242;
export const DIV5_4 = 306;
export const LANE5_CX = [82, 146, 210, 274, 338] as const;

export const CELL = 12;
export const GW = 36;
export const GH = 65;
export const AI_CELL = 48;
export const AI_GW = 9;
export const AI_GH = 16;
export const INIT_SPR_POOL = 420;
export const MAX_BLUE_UNITS = 540;
export const MAX_RED_UNITS = 480;
export const BLUE_SEP_DIST = 7.8;
export const RED_COLLISION_SCALE = 1.2;
export const RED_SEP_DIST = BLUE_SEP_DIST * RED_COLLISION_SCALE;
export const BLUE_HIT_RAD = 6.75;
export const RED_HIT_RAD = BLUE_HIT_RAD * RED_COLLISION_SCALE;
export const COMBAT_HIT_DIST = BLUE_HIT_RAD + RED_HIT_RAD;
export const RED_WALL_PAD = 5 * RED_COLLISION_SCALE;
export const HERO_CLEAVE_DIST = (48 + (RED_HIT_RAD - BLUE_HIT_RAD)) * 1.3 * 0.8;
export const HERO_BODY_RAD = 17;
export const HERO_COLLIDE_DIST = HERO_BODY_RAD + RED_HIT_RAD;
export const HERO_MIN_Y = 210;
export const HERO_WALL_Y = 460;
export const HERO_SHRINE_Y = 532;
export const MAX_ARENA_HEROES = 8;
export const SIEGE_GATE_Y = 194;
export const MOVING_BANNER_Y = 594;
export const GOBLIN_Y = 626;

export interface GoldGoblinState {
  active: boolean;
  x: number;
  y: number;
  dir: -1 | 1;
  hp: number;
  maxHp: number;
  flash: number;
  anim: number;
}

export interface WindZoneState {
  active: boolean;
  slotIdx: number;
  x1: number;
  x2: number;
  kind: 'tailwind' | 'headwind';
  y1: number;
  y2: number;
  rem: number;
  maxDur: number;
}

export const BARREL_19: Array<[number, number]> = [[0, 0]];
for (let a0 = 0; a0 < 6; a0++) {
  BARREL_19.push([Math.cos(a0 * 1.047) * 8, Math.sin(a0 * 1.047) * 5.2]);
}
for (let a1 = 0; a1 < 12; a1++) {
  BARREL_19.push([Math.cos(a1 * 0.5236) * 15, Math.sin(a1 * 0.5236) * 10.2]);
}

export function swapPop<T>(arr: T[], i: number): void {
  const last = arr.pop();
  if (last !== undefined && i < arr.length) arr[i] = last;
}
