// Bonus Run (runner event) data: road layout, first-shot gimmicks, stage-tied enemy numbers and rewards.
// Design: docs/runner-event-stage.md. Pure functions only (no Phaser), so the numbers can be simulated.
import {
  getSpec,
  getEnemyHpForTime,
  getSoldierHp,
  getMasteryMult,
  estimateStageRunGold,
  getCannonStats,
} from '../stages';
import type { SaveData, StageSpec } from '../stages';

/** A Bonus Run ticket is earned on the first clear of every multiple of this stage number. */
export const RUNNER_EVERY = 9;

export type GateOpKind = '+' | 'x' | '-' | '/';
export interface GateOp {
  k: GateOpKind;
  v: number;
}

export type RunnerGimmick = 'banner' | 'iron' | 'lancer' | 'greed';
export type RoadType = 'standard' | 'ambush' | 'fortress';

export interface GimmickDef {
  id: RunnerGimmick;
  icon: string;
  name: string;
  short: string;
  /** Texture key of the art shown on the opening gate (may be missing; a fallback is drawn). */
  art: string;
  color: [string, string];
}

export const GIMMICKS: Record<RunnerGimmick, GimmickDef> = {
  banner: {
    id: 'banner',
    icon: '🚩',
    name: 'Bannerman',
    short: '1st gates + ×1.5',
    art: 'actor-bannerman',
    color: ['#f59e0b', '#b45309'],
  },
  iron: {
    id: 'iron',
    icon: '🛡️',
    name: 'Iron Vanguard',
    short: 'Losses -40%',
    art: 'unit-blue-siege',
    color: ['#64748b', '#334155'],
  },
  lancer: {
    id: 'lancer',
    icon: '🔱',
    name: 'Lancer Charge',
    short: 'Boss HP -20%',
    art: 'actor-lancer',
    color: ['#38bdf8', '#0369a1'],
  },
  greed: {
    id: 'greed',
    icon: '💰',
    name: 'Gold Goblin',
    short: 'Reward ×1.6 · risky',
    art: 'actor-goblin',
    color: ['#facc15', '#a16207'],
  },
};

export interface RoadTypeDef {
  id: RoadType;
  icon: string;
  name: string;
  enemyMult: number;
  plusMult: number;
  finaleMult: number;
  /** Gimmick that is always offered on this road (it counters the road). */
  counter: RunnerGimmick;
}

export const ROAD_TYPES: Record<RoadType, RoadTypeDef> = {
  standard: { id: 'standard', icon: '🛤️', name: 'Standard Road', enemyMult: 1, plusMult: 1, finaleMult: 1, counter: 'banner' },
  ambush: { id: 'ambush', icon: '⚔️', name: 'Ambush Road', enemyMult: 1.5, plusMult: 1.3, finaleMult: 1, counter: 'iron' },
  fortress: { id: 'fortress', icon: '🏰', name: 'Fortress Road', enemyMult: 0.7, plusMult: 1, finaleMult: 1.12, counter: 'lancer' },
};

/** Gimmick modifiers applied to the run once the cannon shot lands. */
export interface GimmickMods {
  /** + gate value multiplier on every row. */
  plusMult: number;
  /** + gate value multiplier on the first row only (stacks with plusMult). */
  firstRowPlusMult: number;
  /** Soldiers lost to road enemies and the boss. */
  lossMult: number;
  /** Boss HP multiplier. */
  finaleMult: number;
  /** Final ruby reward multiplier. */
  rewardMult: number;
}

export function gimmickMods(g: RunnerGimmick | null): GimmickMods {
  const m: GimmickMods = { plusMult: 1, firstRowPlusMult: 1, lossMult: 1, finaleMult: 1, rewardMult: 1 };
  if (g === 'banner') m.firstRowPlusMult = 1.5;
  else if (g === 'iron') {
    m.plusMult = 0.9;
    m.lossMult = 0.6;
  } else if (g === 'lancer') m.finaleMult = 0.8;
  else if (g === 'greed') {
    m.lossMult = 1.25;
    m.rewardMult = 1.6;
  }
  return m;
}

// ── Road layout ────────────────────────────────────────────────────────────────────────────────
// Distances are world units travelled by the army (130 units/s). Opening gates sit at d = 0.

export const RUN_SPEED = 130;
export const FIRST_EVENT_D = 300;
export const EVENT_GAP = 380;
/** Most enemies in one wave, and how far apart they walk (world units). */
export const ENEMY_UNITS_MAX = 12;
export const ENEMY_UNIT_GAP = 40;
export const ENEMY_WAVE_SPAN = 270;
/**
 * Boss HP as a share of the reference army (best gate in every row, half of enemy losses,
 * no gimmick, the worst single Siege Giant hit). 0.85 since 2026-12-12, so one giant hit still wins even on Fortress Road (boss ×1.12) [tuning knob].
 */
export const BOSS_SHARE = 0.85;
/**
 * The boss is measured against a run that takes the best gate every row and half of each
 * enemy wave's losses. Early hits compound through later ×2 gates, so dodging matters too.
 */
export const BOSS_REF_HITS = 0.5;
/** Siege Giant hits the boss reference allows for (0 or 1). */
export const BOSS_REF_GIANT_HITS = 1;
/**
 * Siege Giants: a few runs' worth of gate rows have a giant standing in the lane of the best gate,
 * GIANT_LEAD units before the row. Walking into one costs GIANT_LOSS_SHARE of the army (Iron
 * Vanguard softens it). The boss reference assumes every giant was avoided [tuning knobs].
 */
export const GIANTS_PER_RUN = 2;
export const GIANT_LEAD = 150;
export const GIANT_LOSS_SHARE = 0.35;
/** Half-width of the giant's body on the road (screen px at the army line). */
export const GIANT_HALF_W = 34;

interface BaseRow {
  kind: 'gates' | 'enemy' | 'finale';
  ops?: string[];
  loss?: number;
  /** Lanes covered by an enemy group (0 left, 1 center, 2 right). Undefined = full width wall. */
  lanes?: number[];
}

const BASE_ROAD: BaseRow[] = [
  { kind: 'gates', ops: ['+2', '+3', 'x2'] },
  { kind: 'gates', ops: ['+5', 'x2', '-3'] },
  { kind: 'enemy', loss: 2, lanes: [1] },
  { kind: 'gates', ops: ['x2', '+8', '/2'] },
  { kind: 'gates', ops: ['+12', 'x2', '-8'] },
  { kind: 'enemy', loss: 6 },
  { kind: 'gates', ops: ['x2', '+25', '-12'] },
  { kind: 'gates', ops: ['+30', 'x2', '/2'] },
  { kind: 'enemy', loss: 12, lanes: [0, 1] },
  { kind: 'gates', ops: ['x2', '+50', '-25'] },
  { kind: 'enemy', loss: 20 },
  { kind: 'finale', loss: 35 },
];

export interface GateRow {
  kind: 'gates';
  d: number;
  /** Ops before gimmick modifiers (lane order already shuffled). */
  baseOps: GateOp[];
  /** Ops after gimmick and road modifiers (what the gate labels show). */
  ops: GateOp[];
  rowIdx: number;
  done: boolean;
  /** Lane the army took (-1 until passed). */
  picked: number;
}

export interface EnemyGroup {
  kind: 'enemy';
  d: number;
  /** Design loss at reference power, after road modifier. */
  designLoss: number;
  lanes: number[] | null;
  /** HP of one enemy (stage-tied). */
  hp: number;
  /** Enemy bodies drawn and fought. */
  bodies: number;
  /**
   * The enemies that walk at the army one by one: u is the position across the road (0 left edge,
   * 1 right edge) and dd how far after d each one stands.
   */
  units: { u: number; dd: number }[];
  done: boolean;
}

export interface Finale {
  kind: 'finale';
  d: number;
}

/** A Siege Giant standing in one lane before a gate row. */
export interface Giant {
  d: number;
  lane: number;
  /** Gate row it guards. */
  rowIdx: number;
  done: boolean;
}

export type RunnerEvent = GateRow | EnemyGroup;

export interface RunnerPlan {
  stage: number;
  hard: boolean;
  road: RoadTypeDef;
  offered: RunnerGimmick[];
  events: RunnerEvent[];
  giants: Giant[];
  finale: Finale;
  unitPower: number;
  refPower: number;
  spec: StageSpec;
}

export function parseOp(s: string): GateOp {
  const k = s[0] as GateOpKind;
  return { k, v: Number(s.slice(1)) };
}

export function opLabel(op: GateOp): string {
  return op.k === 'x' ? `×${op.v}` : op.k === '/' ? `÷${op.v}` : op.k === '-' ? `−${op.v}` : `+${op.v}`;
}

export function isGoodOp(op: GateOp): boolean {
  return op.k === '+' || op.k === 'x';
}

export function applyOp(n: number, op: GateOp): number {
  if (op.k === '+') return n + op.v;
  if (op.k === 'x') return n * op.v;
  if (op.k === '-') return Math.max(0, n - op.v);
  return Math.floor(n / Math.max(1, op.v));
}

/** Small deterministic PRNG so the same ticket always produces the same road. */
export function seededRng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function roadTypeFor(stage: number): RoadTypeDef {
  const idx = Math.max(0, Math.floor(stage / RUNNER_EVERY) - 1) % 3;
  return ROAD_TYPES[(['standard', 'ambush', 'fortress'] as RoadType[])[idx]];
}

/** Typical soldier power for a stage [tuning knob]: enemies are sized against it. */
export function refPowerFor(stage: number): number {
  return Math.max(1, Math.min(10, 1 + stage / 7));
}

export function unitPowerFor(s: SaveData): number {
  const hpMult = getCannonStats(s.equippedCannon, s.cannonLv?.[s.equippedCannon] ?? 1).hpMult;
  return Math.max(1, getSoldierHp(s.soldierHpLv) * hpMult * getMasteryMult(s, 'hp'));
}

/** Apply gimmick + road modifiers to a row's base ops. */
export function modOps(base: GateOp[], rowIdx: number, road: RoadTypeDef, mods: GimmickMods): GateOp[] {
  return base.map((op) => {
    if (op.k !== '+') return { ...op };
    const mult = road.plusMult * mods.plusMult * (rowIdx === 0 ? mods.firstRowPlusMult : 1);
    return { k: '+', v: Math.max(1, Math.round(op.v * mult)) };
  });
}

export function buildRunnerPlan(stage: number, s: SaveData): RunnerPlan {
  const st = Math.max(1, Math.floor(stage));
  const hard = s.hard;
  const spec = getSpec(st, hard, s.upg.gold);
  const road = roadTypeFor(st);
  const rnd = seededRng(st * 31 + (hard ? 7 : 0));
  const refPower = refPowerFor(st);
  const unitPower = unitPowerFor(s);
  // Runner never uses tier-5 enemies (100+ HP elites wipe an army in one hit).
  const hpSpec: StageSpec = { ...spec, hasTier5: false };

  const others = (['banner', 'iron', 'lancer', 'greed'] as RunnerGimmick[]).filter((g) => g !== road.counter);
  const offered = shuffle([road.counter, ...shuffle(others, rnd).slice(0, 2)], rnd);

  const events: RunnerEvent[] = [];
  let finale: Finale = { kind: 'finale', d: 0 };
  let rowIdx = 0;
  const enemyRows = BASE_ROAD.filter((r) => r.kind === 'enemy').length;
  let enemyIdx = 0;
  BASE_ROAD.forEach((row, i) => {
    const d = FIRST_EVENT_D + i * EVENT_GAP;
    if (row.kind === 'gates') {
      const baseOps = shuffle((row.ops ?? []).map(parseOp), rnd);
      events.push({ kind: 'gates', d, baseOps, ops: modOps(baseOps, rowIdx, road, gimmickMods(null)), rowIdx, done: false, picked: -1 });
      rowIdx++;
    } else if (row.kind === 'enemy') {
      const p = (enemyIdx + 1) / (enemyRows + 1);
      enemyIdx++;
      const hp = Math.max(1, getEnemyHpForTime(hpSpec, p * hpSpec.duration, 0.5));
      const designLoss = (row.loss ?? 1) * road.enemyMult;
      let lanes = row.lanes ? row.lanes.slice() : null;
      if (lanes && rnd() < 0.5) lanes = lanes.map((l) => 2 - l);
      const bodies = Math.max(1, Math.min(40, Math.round((designLoss * refPower) / hp)));
      // Each wave sends its enemies one at a time, spread across the whole road.
      const n = Math.max(1, Math.min(ENEMY_UNITS_MAX, 3 + 3 * (enemyIdx - 1)));
      const gap = Math.min(ENEMY_UNIT_GAP, ENEMY_WAVE_SPAN / Math.max(1, n - 1));
      const units: { u: number; dd: number }[] = [];
      let prev = rnd();
      for (let k = 0; k < n; k++) {
        // Step at least a third of the road from the last one, so a wave can't be dodged by standing still.
        let u = rnd();
        for (let tries = 0; tries < 4 && Math.abs(u - prev) < 0.33; tries++) u = rnd();
        prev = u;
        units.push({ u, dd: k * gap });
      }
      events.push({ kind: 'enemy', d, designLoss, lanes, hp, bodies, units, done: false });
    } else {
      finale = { kind: 'finale', d: d + 120 };
    }
  });

  // Siege Giants guard the best gate of a few later rows (rows 3 to 7, never the first two).
  const giants: Giant[] = [];
  const gateRows = events.filter((e): e is GateRow => e.kind === 'gates' && e.rowIdx >= 2);
  const picks = shuffle(gateRows, rnd).slice(0, GIANTS_PER_RUN).map((r) => r.rowIdx);
  const none = gimmickMods(null);
  let n = 1;
  for (const e of events) {
    if (e.kind !== 'gates') {
      n = Math.max(0, n - Math.round(enemyLoss(e, unitPower, none) * BOSS_REF_HITS));
      continue;
    }
    const vals = e.ops.map((op) => applyOp(n, op));
    const lane = vals.indexOf(Math.max(...vals));
    if (picks.includes(e.rowIdx)) giants.push({ d: e.d - GIANT_LEAD, lane, rowIdx: e.rowIdx, done: false });
    n = vals[lane];
  }

  return { stage: st, hard, road, offered, events, giants, finale, unitPower, refPower, spec };
}

/** Soldiers a Siege Giant takes from an army of n. */
export function giantLoss(n: number, mods: GimmickMods): number {
  return n <= 0 ? 0 : Math.max(1, Math.ceil(n * GIANT_LOSS_SHARE * mods.lossMult));
}

/** Soldiers lost when the army hits an enemy group. */
export function enemyLoss(g: EnemyGroup, unitPower: number, mods: GimmickMods): number {
  return Math.max(1, Math.ceil(((g.bodies * g.hp) / Math.max(1, unitPower)) * mods.lossMult));
}

/**
 * The boss that waits at the end of the Bonus Run road. Its HP is finaleGuards().
 * Frames: idle walk, a rearing windup, and the slam (feet back down). The first set whose
 * frames are all loaded is used; the lava behemoth is the stand-in.
 */
export const RUNNER_BOSS = {
  name: 'Bastion Tortoise',
  frameSets: [
    { idle: 'actor-bastion-walk', windup: 'actor-bastion-rear', slam: 'actor-bastion-walk' },
    { idle: 'actor-behemoth-walk', windup: 'actor-behemoth-windup-2', slam: 'actor-behemoth-slam' },
  ],
  /** Seconds between shell slams during the fight (visual only; the HP race is unchanged). */
  slamEvery: 1.4,
} as const;

/**
 * The army a near-perfect run brings to the boss, with no gimmick: the best gate in every row,
 * and `hitShare` of each enemy wave's loss taken (1 = walked into every enemy, 0 = dodged all).
 * Every gate op is monotonic, so taking the best op each row is optimal.
 */
export function bestArmy(plan: RunnerPlan, hitShare = 1, giantHits: number | number[] = 0): number {
  const none = gimmickMods(null);
  // Which giants (by the gate row they guard) the run walks into: the first N, or listed rows.
  const hitRows = Array.isArray(giantHits) ? giantHits : plan.giants.slice(0, giantHits).map((g) => g.rowIdx);
  let n = 1;
  for (const e of plan.events) {
    if (e.kind === 'gates') {
      if (hitRows.includes(e.rowIdx) && plan.giants.some((g) => g.rowIdx === e.rowIdx)) n -= giantLoss(n, none);
      const ops = modOps(e.baseOps, e.rowIdx, plan.road, none);
      n = Math.max(...ops.map((op) => applyOp(n, op)));
    } else n = Math.max(0, n - Math.round(enemyLoss(e, plan.unitPower, none) * hitShare));
  }
  return n;
}

/**
 * The army the boss is measured against: best gates, half of each wave's losses, and one Siege
 * Giant hit (whichever of the run's giants hurts most), so one giant hit can still win.
 */
export function refArmy(plan: RunnerPlan): number {
  if (BOSS_REF_GIANT_HITS <= 0 || !plan.giants.length) return bestArmy(plan, BOSS_REF_HITS);
  return Math.min(...plan.giants.map((g) => bestArmy(plan, BOSS_REF_HITS, [g.rowIdx])));
}

/** Boss HP at the end of the road, in soldiers the army must spend to beat it. */
export function finaleGuards(plan: RunnerPlan, mods: GimmickMods): number {
  return Math.max(1, Math.ceil(refArmy(plan) * BOSS_SHARE * plan.road.finaleMult * mods.finaleMult));
}

export interface RunnerReward {
  win: boolean;
  mult: number;
  rubies: number;
  gold: number;
}

/** Ruby-first reward (doc 4.5): log curve so a strong army still gains from better play. */
export function runnerReward(win: boolean, armyAtCastle: number, guards: number, stage: number, s: SaveData, mods: GimmickMods): RunnerReward {
  if (!win) return { win: false, mult: 0, rubies: 10, gold: 0 };
  // The boss needs about 85% of the reference army, so a win is worth a lot and surplus adds up to ×2.
  const ratio = Math.max(1, armyAtCastle / Math.max(1, guards));
  const mult = Math.min(2, 1 + 2 * (ratio - 1));
  const rubies = Math.round((20 + 15 * mult) * mods.rewardMult);
  const gold = Math.round(estimateStageRunGold(stage) * 0.25 * mult * (s.hard ? 1.5 : 1) * getMasteryMult(s, 'gold'));
  return { win: true, mult, rubies, gold };
}

// ── Tickets ───────────────────────────────────────────────────────────────────────────────────

export function isRunnerTicketStage(stage: number): boolean {
  return stage >= RUNNER_EVERY && stage % RUNNER_EVERY === 0;
}

/** Latest ticket stage strictly below `unlocked` (used for the one-time grant to existing players). */
export function latestPassedTicketStage(unlocked: number): number {
  const last = Math.floor((Math.max(1, unlocked) - 1) / RUNNER_EVERY) * RUNNER_EVERY;
  return last >= RUNNER_EVERY ? last : 0;
}
