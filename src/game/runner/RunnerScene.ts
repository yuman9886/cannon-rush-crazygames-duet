// Bonus Run: one cannon shot, one soldier, a straight road of 3-way gates and enemy squads, a boss at the end.
// The army stays at a fixed world row and the road scrolls under it (no Phaser camera movement).
// Design: docs/runner-event-stage.md
import * as Phaser from 'phaser';
import { projectPoint, unitPerspScale, MAP_TOP, W, H, FONT, PROJ_TOP_Y, PROJ_BOT_Y, PROJ_Z_NEAR, PROJ_Z_FAR } from '../stages';
import type { SaveData } from '../stages';
import { hasCustomAsset, getAssetBaseScale, getCustomImage } from '../assets';
import { sfx } from '../audio';
import {
  GIMMICKS,
  RUN_SPEED,
  applyOp,
  buildRunnerPlan,
  enemyLoss,
  finaleGuards,
  giantLoss,
  GIANT_LOSS_SHARE,
  GIANT_HALF_W,
  RUNNER_BOSS,
  gimmickMods,
  isGoodOp,
  modOps,
  opLabel,
  runnerReward,
  type Giant,
} from './runnerData';
import type { EnemyGroup, GateRow, GimmickMods, RunnerGimmick, RunnerPlan } from './runnerData';

export interface RunnerResult {
  stage: number;
  win: boolean;
  quit: boolean;
  rubies: number;
  gold: number;
  mult: number;
  /** Army size when it reached the boss. */
  army: number;
  /** Soldiers left after the boss fight. */
  survivors: number;
  guards: number;
  peak: number;
  gimmick: RunnerGimmick | null;
  roadName: string;
  timeSec: number;
}

export interface RunnerHud {
  count: number;
  progress: number;
}

export interface RunnerCallbacks {
  getSave: () => SaveData;
  onFinish: (res: RunnerResult) => void;
  onReviveOffer?: () => void;
  onBanner?: (text: string) => void;
}

type Phase = 'preview' | 'aim' | 'flight' | 'run' | 'finale' | 'revive' | 'done';

const ARMY_WY = 600;
/** World-y units per distance unit. */
const K = 0.55;
const ROAD_L = 58;
const ROAD_R = 362;
const LANE_W = (ROAD_R - ROAD_L) / 3;
const DIV1 = ROAD_L + LANE_W;
const DIV2 = ROAD_L + LANE_W * 2;
const LANE_CX = [ROAD_L + LANE_W * 0.5, ROAD_L + LANE_W * 1.5, ROAD_L + LANE_W * 2.5];
const X_MIN = ROAD_L + 20;
const X_MAX = ROAD_R - 20;
const AIM_DIST = 430;
const PREVIEW_SEC = 1.6;
const AIM_AUTO_FIRE_SEC = 6;
const FLIGHT_SEC = 1.0;
const MAX_CROWD_SPR = 120;
const KEY_SPEED = 300;
const DRAG_SPEED = 380;
const WALL_BEFORE = 70;
const WALL_AFTER = 6;
const SWAY_AMP = 26;
const FINALE_STOP = 150;

interface EnemyUnitView {
  x: number;
  dd: number;
  share: number;
  spr: Phaser.GameObjects.Image;
  tag: Phaser.GameObjects.Text | null;
  done: boolean;
  fadeT: number;
}

/** One wave: single enemies spread down the road, each costing its own share of the wave's loss. */
interface EnemyView {
  ev: EnemyGroup;
  loss: number;
  units: EnemyUnitView[];
}

/** A Siege Giant standing in one lane before a gate row. */
interface GiantView {
  g: Giant;
  spr: Phaser.GameObjects.Image;
  tag: Phaser.GameObjects.Text;
  /** Seconds since it stomped the army (0 = hasn't). */
  stompT: number;
  /** Where it stands now (screen x at the army line); it steps toward its lane. */
  x: number;
}

interface GateView {
  row: GateRow;
  imgs: Phaser.GameObjects.Image[];
}

interface Pop {
  t: Phaser.GameObjects.Text;
  life: number;
  vy: number;
}

interface Burst {
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
  color: number;
}

const THEMES = {
  standard: { sky: 0x8fd3ff, grass: 0x6fbf4b, grass2: 0x5fae3e, road: 0xd8b47a, road2: 0xcaa56a, curb: 0x8a6a3e, wall: 0x9b8f7f, deco: 0x3f8f2f },
  ambush: { sky: 0x3b4a5e, grass: 0x335c2c, grass2: 0x2a4f24, road: 0x8f7a5a, road2: 0x84704f, curb: 0x4d3b26, wall: 0x6b6156, deco: 0x1f3d1a },
  fortress: { sky: 0xa9b7c9, grass: 0x8d9a7a, grass2: 0x7f8c6d, road: 0xb8b2a6, road2: 0xaaa497, curb: 0x5f5a52, wall: 0x7d776d, deco: 0x6b6f5e },
} as const;

/** Roadside props per road type (keys 'deco-<road>-<name>'); a few repeat more often. */
const DECO_SETS: Record<keyof typeof THEMES, string[]> = {
  standard: ['wall', 'tree', 'post', 'bush', 'tower', 'wall', 'banner', 'rocks', 'tree', 'crates', 'brazier', 'bush'],
  ambush: ['pine', 'barricade', 'deadtree', 'fern', 'pine', 'fence', 'warbanner', 'boulder', 'pine', 'campfire', 'wheel', 'fern'],
  fortress: ['wall', 'pillar', 'tower', 'banner', 'wall', 'brazier', 'sandbags', 'cannonballs', 'pillar', 'statue', 'spears', 'wall'],
};
const DECO_GAP = 120;
/** A Siege Giant stops re-picking its lane this far before it (world units), and how fast it steps across (px/s). */
const GIANT_LOCK = 200;
const GIANT_STEP_SPEED = 320;
/** Closest a prop's inner edge gets to the road (world units outside the curb). */
const DECO_EDGE = 12;

export class RunnerScene extends Phaser.Scene {
  private cb: RunnerCallbacks;
  private stage = 1;
  private plan!: RunnerPlan;
  private mods: GimmickMods = gimmickMods(null);
  private gimmick: RunnerGimmick | null = null;
  private phase: Phase = 'preview';
  private paused = false;
  private phaseT = 0;
  private elapsed = 0;
  private dist = -AIM_DIST;
  private count = 1;
  private peak = 1;
  private armyX = W * 0.5;
  private dragTarget: number | null = null;
  private canX = W * 0.5;
  private reviveUsed = false;
  private resumePhase: Phase = 'run';
  private finaleGuards = 0;
  private guardsLeft = 0;
  private guardsStart = 0;
  private armyAtCastle = 0;
  private finaleWon = false;
  private doneT = 0;
  private finished = false;
  private quitRequested = false;
  private result: RunnerResult | null = null;

  private keys: Record<string, boolean> = {};
  private pointerDown = false;
  private dragStartClientX = 0;
  private dragStartX = 0;

  private roadGfx!: Phaser.GameObjects.Graphics;
  /** Lane dashes and divider walls, drawn over the textured road. */
  private roadTopGfx!: Phaser.GameObjects.Graphics;
  /** Perspective-painted road surface from a seamless top-down tile (null when no tile art). */
  private roadTile: HTMLImageElement | null = null;
  private sideTile: HTMLImageElement | null = null;
  private roadCanvas: Phaser.Textures.CanvasTexture | null = null;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  /** Boss HP under the progress bar while the boss is still beyond the horizon. */
  private bossChip!: Phaser.GameObjects.Text;
  private crowd: Phaser.GameObjects.Image[] = [];
  private spiral: { x: number; y: number }[] = [];
  private countText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private gimmickText!: Phaser.GameObjects.Text;
  private boss!: Phaser.GameObjects.Image;
  private bossLabel!: Phaser.GameObjects.Text;
  private bossGfx!: Phaser.GameObjects.Graphics;
  private bossKeys = { idle: '', windup: '', slam: '' };
  private bossSlamT = 0;
  private redBannerCanvas: HTMLCanvasElement | null = null;
  private bossDownT = 0;
  private cannon!: Phaser.GameObjects.Image;
  private shot!: Phaser.GameObjects.Image;
  private openGates: Phaser.GameObjects.Image[] = [];
  /** Screen-size captions over the opening gates, so the effect reads at phone size. */
  private openGateCaps: Phaser.GameObjects.Text[] = [];
  /** Pooled roadside decoration images (empty when the art isn't loaded). */
  private decoImgs: Phaser.GameObjects.Image[] = [];
  private decoKeys: string[] = [];
  private gateViews: GateView[] = [];
  private enemyViews: EnemyView[] = [];
  private giantViews: GiantView[] = [];
  private pops: Pop[] = [];
  private bursts: Burst[] = [];
  private unitKey = 'unit-blue';

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused || this.phase === 'revive' || this.phase === 'done') return;
    this.keys[e.code] = true;
    if (e.repeat) return;
    if (this.phase === 'preview') {
      this.startAim();
      return;
    }
    if (this.phase === 'aim' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
      this.fire();
    }
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };
  private onPointerDown = (e: PointerEvent) => {
    if (this.paused || this.phase === 'revive' || this.phase === 'done') return;
    sfx.unlock();
    if (this.phase === 'preview') {
      this.startAim();
      return;
    }
    this.pointerDown = true;
    this.dragStartClientX = e.clientX;
    this.dragStartX = this.phase === 'aim' ? this.canX : this.armyX;
    this.dragTarget = this.dragStartX;
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerDown || this.paused) return;
    const canvas = this.game?.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const s = projectPoint(W * 0.5, ARMY_WY).s;
    const worldDx = ((e.clientX - this.dragStartClientX) * (W / Math.max(1, rect.width))) / Math.max(0.5, s);
    const target = Math.max(X_MIN, Math.min(X_MAX, this.dragStartX + worldDx));
    if (this.phase === 'aim') this.canX = target;
    else this.dragTarget = target;
  };
  private onPointerUp = () => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    this.dragTarget = null;
    if (this.phase === 'aim' && !this.paused) this.fire();
  };
  private onBlur = () => {
    this.keys = {};
    this.pointerDown = false;
    this.dragTarget = null;
  };

  constructor(cb: RunnerCallbacks) {
    super('RunnerScene');
    this.cb = cb;
  }

  init(data: { stage?: number }): void {
    this.stage = Math.max(1, Math.floor(data?.stage ?? 9));
  }

  create(): void {
    const s = this.cb.getSave();
    this.plan = buildRunnerPlan(this.stage, s);
    this.mods = gimmickMods(null);
    this.gimmick = null;
    this.phase = 'preview';
    this.paused = false;
    this.phaseT = 0;
    this.elapsed = 0;
    this.dist = this.plan.finale.d - 260;
    this.count = 1;
    this.peak = 1;
    this.armyX = W * 0.5;
    this.canX = W * 0.5;
    this.dragTarget = null;
    this.reviveUsed = false;
    this.finished = false;
    this.quitRequested = false;
    this.result = null;
    this.finaleWon = false;
    this.doneT = 0;
    this.keys = {};
    this.pointerDown = false;
    this.pops = [];
    this.bursts = [];
    this.gateViews = [];
    this.enemyViews = [];
    this.giantViews = [];
    this.openGates = [];
    this.openGateCaps = [];
    this.bossSlamT = 0;
    this.bossDownT = 0;
    this.crowd = [];
    this.finaleGuards = finaleGuards(this.plan, this.mods);
    this.unitKey =
      s.equippedCannon === 'siege' && this.textures.exists('unit-blue-siege')
        ? 'unit-blue-siege'
        : s.equippedCannon === 'frost' && this.textures.exists('unit-blue-frost')
          ? 'unit-blue-frost'
          : 'unit-blue';

    this.roadGfx = this.add.graphics().setDepth(0);
    this.roadTopGfx = this.add.graphics().setDepth(0.6);
    this.drawBackdrop();
    const roadId = this.plan.road.id as keyof typeof THEMES;
    this.roadTile = getCustomImage(this, `runner-road-${roadId}`);
    this.sideTile = getCustomImage(this, `runner-side-${roadId}`);
    this.roadCanvas = null;
    if (this.roadTile || this.sideTile) {
      if (this.textures.exists('rg-road-canvas')) this.textures.remove('rg-road-canvas');
      this.roadCanvas = this.textures.createCanvas('rg-road-canvas', W, H);
      if (this.roadCanvas) this.add.image(0, 0, 'rg-road-canvas').setOrigin(0, 0).setDepth(0.5);
    }
    this.decoKeys = (DECO_SETS[roadId] ?? DECO_SETS.standard).map((n) => `deco-${roadId}-${n}`).filter((k) => hasCustomAsset(k));
    this.decoImgs = [];
    if (this.decoKeys.length) {
      for (let i = 0; i < 44; i++) this.decoImgs.push(this.add.image(-200, -200, this.decoKeys[0]).setVisible(false));
    }
    this.fxGfx = this.add.graphics().setDepth(40);
    this.hudGfx = this.add.graphics().setDepth(60);
    this.bossChip = this.add
      .text(W - 56, 32, '', { fontFamily: FONT, fontSize: '16px', color: '#ffe3e3', stroke: '#5a0f0f', strokeThickness: 5 })
      .setOrigin(1, 0)
      .setDepth(61)
      .setVisible(false);

    // Crowd formation: sunflower spiral, flattened for the 2.5D view.
    this.spiral = [];
    for (let i = 0; i < MAX_CROWD_SPR; i++) {
      const r = 4.6 * Math.sqrt(i);
      const a = i * 2.39996;
      this.spiral.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6 });
      this.crowd.push(this.add.image(-50, -50, this.unitKey).setOrigin(0.5, 0.82).setVisible(false));
    }

    // Opening gimmick gates (row at d = 0).
    this.plan.offered.forEach((g) => {
      this.openGates.push(this.add.image(-200, -200, this.gimmickGateTex(g)).setOrigin(0.5, 1));
      const def = GIMMICKS[g];
      this.openGateCaps.push(
        this.add
          .text(-200, -200, `${def.name}\n${def.short}`, {
            fontFamily: FONT,
            fontSize: '15px',
            color: '#fff6d6',
            align: 'center',
            backgroundColor: 'rgba(15,20,35,0.86)',
            padding: { x: 6, y: 4 },
            lineSpacing: 2,
          })
          .setOrigin(0.5, 1)
          .setDepth(52)
          .setVisible(false),
      );
    });

    for (const ev of this.plan.events) {
      if (ev.kind === 'gates') {
        const imgs = ev.ops.map((op) => this.add.image(-200, -200, this.gateTex(op)).setOrigin(0.5, 1));
        this.gateViews.push({ row: ev, imgs });
      } else {
        this.enemyViews.push(this.makeEnemyView(ev));
      }
    }
    for (const g of this.plan.giants) this.giantViews.push(this.makeGiantView(g));

    // The boss at the end of the road.
    const ok = (k: string) => hasCustomAsset(k) && this.textures.exists(k);
    const set = RUNNER_BOSS.frameSets.find((f) => ok(f.idle) && ok(f.windup) && ok(f.slam));
    if (set) this.bossKeys = { idle: set.idle, windup: set.windup, slam: set.slam };
    else {
      const k = this.fallbackBossTex();
      this.bossKeys = { idle: k, windup: k, slam: k };
    }
    this.boss = this.add.image(-300, -300, this.bossKeys.idle).setOrigin(0.5, 0.92);
    this.bossGfx = this.add.graphics().setDepth(46);
    this.bossLabel = this.add
      .text(-300, -300, '', { fontFamily: FONT, fontSize: '18px', color: '#ffe3e3', stroke: '#5a0f0f', strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setDepth(47);

    const canKey = this.textures.exists(`cannon-${s.equippedCannon}`) && hasCustomAsset(`cannon-${s.equippedCannon}`)
      ? `cannon-${s.equippedCannon}`
      : this.fallbackCannonTex();
    this.cannon = this.add.image(-200, -200, canKey).setOrigin(0.5, 0.85);
    this.shot = this.add.image(-200, -200, this.unitKey).setOrigin(0.5, 0.82).setVisible(false).setDepth(50);

    this.countText = this.add
      .text(-100, -100, '1', { fontFamily: FONT, fontSize: '26px', color: '#ffffff', stroke: '#123a7a', strokeThickness: 6 })
      .setOrigin(0.5, 1)
      .setDepth(55);
    this.hintText = this.add
      .text(W * 0.5, 118, '', { fontFamily: FONT, fontSize: '19px', color: '#ffffff', stroke: '#1b2433', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5, 0.5)
      .setDepth(61);
    this.add
      .text(14, 46, `${this.plan.road.icon} ${this.plan.road.name}`, {
        fontFamily: FONT,
        fontSize: '15px',
        color: '#ffffff',
        stroke: '#1b2433',
        strokeThickness: 4,
      })
      .setOrigin(0, 0.5)
      .setDepth(61);
    this.gimmickText = this.add
      .text(W - 14, 46, '', { fontFamily: FONT, fontSize: '15px', color: '#fff3c4', stroke: '#1b2433', strokeThickness: 4 })
      .setOrigin(1, 0.5)
      .setDepth(61);

    const canvas = this.game?.canvas;
    if (canvas) canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (canvas) canvas.removeEventListener('pointerdown', this.onPointerDown);
      window.removeEventListener('pointermove', this.onPointerMove);
      window.removeEventListener('pointerup', this.onPointerUp);
      window.removeEventListener('pointercancel', this.onPointerUp);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('blur', this.onBlur);
    });

    sfx.setBgmDucked(false);
    sfx.setBgmTrack('battle');
    this.renderAll(0);
  }

  // ── Public API (main.ts) ───────────────────────────────────────────────────────────────────

  public setPaused(p: boolean): void {
    if (this.phase === 'done' || this.phase === 'revive') {
      this.paused = false;
      return;
    }
    this.paused = p;
    sfx.setBgmDucked(p);
    if (p) this.onBlur();
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public isRunning(): boolean {
    return this.sys.isActive() && this.phase !== 'done';
  }

  public getElapsedSec(): number {
    return this.elapsed;
  }

  public applyRevive(): void {
    if (this.phase !== 'revive') return;
    this.reviveUsed = true;
    this.count = Math.max(10, Math.round(this.peak * 0.4));
    // Clear the next enemy squad so the revived army has room to breathe.
    const next = this.enemyViews.find((v) => !v.ev.done && v.ev.d >= this.dist - 20);
    if (next) {
      next.ev.done = true;
      for (const u of next.units) {
        if (u.done) continue;
        u.done = true;
        u.fadeT = 0.01;
      }
    }
    const giant = this.giantViews.find((v) => !v.g.done && v.g.d >= this.dist - 20);
    if (giant && giant.g.d < this.dist + 600) giant.g.done = true;
    this.phase = this.resumePhase;
    this.addPop(`REVIVED +${this.count}`, '#9fe3ff');
    sfx.heroSpawn();
  }

  public declineRevive(): void {
    if (this.phase !== 'revive') return;
    this.phase = this.resumePhase;
    this.finish(false);
  }

  /** Quit from the pause menu: counts as a loss (consolation rubies only). */
  public quitRun(): void {
    if (this.phase === 'done') return;
    this.quitRequested = true;
    this.paused = false;
    this.finish(false);
  }

  // ── Loop ───────────────────────────────────────────────────────────────────────────────────

  update(_time: number, delta: number): void {
    if (!this.plan) return;
    const dt = Math.min(0.05, Math.max(0, delta / 1000));
    if (!this.paused && this.phase !== 'revive') {
      this.phaseT += dt;
      this.step(dt);
    }
    this.renderAll(dt);
  }

  private step(dt: number): void {
    switch (this.phase) {
      case 'preview': {
        const t = Math.min(1, this.phaseT / PREVIEW_SEC);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const from = this.plan.finale.d - 260;
        this.dist = from + (-AIM_DIST - from) * e;
        if (t >= 1) this.startAim();
        break;
      }
      case 'aim': {
        const dir = this.keyDir();
        if (dir !== 0) this.canX = Math.max(X_MIN, Math.min(X_MAX, this.canX + dir * KEY_SPEED * dt));
        if (this.phaseT >= AIM_AUTO_FIRE_SEC) this.fire();
        break;
      }
      case 'flight': {
        this.elapsed += dt;
        const t = Math.min(1, this.phaseT / FLIGHT_SEC);
        const e = 1 - Math.pow(1 - t, 2);
        this.dist = -AIM_DIST + AIM_DIST * e;
        if (t >= 1) this.land();
        break;
      }
      case 'run': {
        this.elapsed += dt;
        this.moveArmy(dt);
        this.trackGiants(dt);
        this.dist += RUN_SPEED * dt;
        this.processEvents();
        if (this.phase === 'run' && this.dist >= this.plan.finale.d - FINALE_STOP) {
          this.dist = this.plan.finale.d - FINALE_STOP;
          this.startFinale();
        }
        break;
      }
      case 'finale': {
        this.elapsed += dt;
        if (this.finaleWon) {
          // March past the fallen boss.
          this.dist = Math.min(this.plan.finale.d - 30, this.dist + RUN_SPEED * 0.8 * dt);
          this.armyX += (210 - this.armyX) * Math.min(1, dt * 3);
          if (this.phaseT > 1.1) this.finish(true);
          break;
        }
        this.armyX += (210 - this.armyX) * Math.min(1, dt * 2);
        const rate = Math.max(6, this.guardsStart / 2.2);
        const stepN = Math.min(this.guardsLeft, rate * dt);
        this.guardsLeft -= stepN;
        this.count = Math.max(0, this.count - stepN);
        if (Math.random() < 0.5) this.addBurst(210 + (Math.random() - 0.5) * 80, ARMY_WY - 40 - Math.random() * 30, 0xffd37a);
        if (Math.random() < 0.08) sfx.hit();
        // Shell slam: a shockwave through the front ranks (visual; the HP race above decides the fight).
        this.bossSlamT += dt;
        if (this.bossSlamT >= RUNNER_BOSS.slamEvery) {
          this.bossSlamT = 0;
          const c = projectPoint(210, ARMY_WY - 20);
          this.addBurst(c.x, c.y, 0xff8a3d, 46);
          this.addBurst(c.x, c.y, 0xffd37a, 30);
          this.cameras.main.shake(140, 0.006);
          sfx.hit();
        }
        if (Math.ceil(this.count) <= 0) {
          this.count = 0;
          this.fail();
        } else if (this.guardsLeft <= 0.001) {
          this.guardsLeft = 0;
          this.count = Math.max(1, Math.round(this.count));
          this.finaleWon = true;
          this.phaseT = 0;
          sfx.bossKill();
          this.addPop('BOSS DOWN!', '#ffe27a');
        }
        break;
      }
      case 'done': {
        this.doneT += dt;
        if (this.doneT > 0.9 && !this.finished) {
          this.finished = true;
          if (this.result) this.cb.onFinish(this.result);
        }
        break;
      }
      default:
        break;
    }
  }

  private keyDir(): number {
    let d = 0;
    if (this.keys.KeyA || this.keys.ArrowLeft) d -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) d += 1;
    return d;
  }

  private moveArmy(dt: number): void {
    const dir = this.keyDir();
    if (dir !== 0) this.armyX += dir * KEY_SPEED * dt;
    else if (this.dragTarget !== null) {
      const diff = this.dragTarget - this.armyX;
      const maxStep = DRAG_SPEED * dt;
      this.armyX += Math.max(-maxStep, Math.min(maxStep, diff));
    }
    this.armyX = Math.max(X_MIN, Math.min(X_MAX, this.armyX));
    // Lane dividers before each gate row: the army can't straddle them.
    for (const gv of this.gateViews) {
      const d = gv.row.d;
      if (this.dist < d - WALL_BEFORE || this.dist > d + WALL_AFTER) continue;
      for (const div of [DIV1, DIV2]) {
        if (Math.abs(this.armyX - div) < 10) this.armyX = this.armyX < div ? div - 10 : div + 10;
      }
    }
  }

  private startAim(): void {
    if (this.phase !== 'preview') return;
    this.phase = 'aim';
    this.phaseT = 0;
    this.dist = -AIM_DIST;
    this.hintText.setText('Drag or A/D to aim · release / Space to fire');
  }

  private fire(): void {
    if (this.phase !== 'aim') return;
    this.phase = 'flight';
    this.phaseT = 0;
    this.pointerDown = false;
    this.hintText.setText('');
    sfx.fire();
  }

  private openGateX(i: number): number {
    return LANE_CX[i] + Math.sin(this.elapsedSway() * 1.7) * SWAY_AMP;
  }

  private elapsedSway(): number {
    return this.time.now / 1000;
  }

  private land(): void {
    // Which opening gate did the shot hit? A divider hit bounces into the nearest gate.
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < 3; i++) {
      const d = Math.abs(this.openGateX(i) - this.canX);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const g = this.plan.offered[best];
    this.gimmick = g;
    this.mods = gimmickMods(g);
    this.finaleGuards = finaleGuards(this.plan, this.mods);
    this.armyX = Math.max(X_MIN, Math.min(X_MAX, this.openGateX(best)));
    this.dist = 0;
    this.count = 1;
    this.peak = 1;
    this.phase = 'run';
    this.phaseT = 0;
    // Relabel gates with the gimmick's numbers.
    for (const gv of this.gateViews) {
      gv.row.ops = modOps(gv.row.baseOps, gv.row.rowIdx, this.plan.road, this.mods);
      gv.row.ops.forEach((op, i) => gv.imgs[i].setTexture(this.gateTex(op)));
    }
    for (const v of this.enemyViews) this.setEnemyShares(v, enemyLoss(v.ev, this.plan.unitPower, this.mods));
    for (const v of this.giantViews) v.tag.setText(this.giantTagText());
    this.openGates.forEach((img, i) => img.setAlpha(i === best ? 1 : 0.35));
    const def = GIMMICKS[g];
    this.gimmickText.setText(`${def.icon} ${def.name}`);
    this.addPop(`${def.icon} ${def.name}!`, '#fff3a0');
    this.cb.onBanner?.(`${def.icon} ${def.name} · ${def.short}`);
    sfx.bannerRally();
    this.addBurst(this.armyX, ARMY_WY - 10, 0xfff3a0, 40);
  }

  /**
   * Each Siege Giant stands in front of the gate that is best for the army as it is right now
   * (the gimmick's numbers included), so a player can take the hit for the better gate. It keeps
   * re-picking until GIANT_LOCK units before it, then holds still; it steps across, never jumps.
   */
  private trackGiants(dt: number): void {
    for (const v of this.giantViews) {
      if (v.g.done) continue;
      if (this.dist < v.g.d - GIANT_LOCK) {
        const row = this.gateViews.find((gv) => gv.row.rowIdx === v.g.rowIdx)?.row;
        if (row) {
          const vals = row.ops.map((op) => applyOp(this.count, op));
          const best = Math.max(...vals);
          // Keep the current lane on a tie, so it doesn't wander.
          if (vals[v.g.lane] < best) v.g.lane = vals.indexOf(best);
        }
      }
      const target = LANE_CX[v.g.lane];
      const step = GIANT_STEP_SPEED * dt;
      v.x += Math.max(-step, Math.min(step, target - v.x));
    }
  }

  private processEvents(): void {
    for (const v of this.giantViews) {
      if (v.g.done || this.dist < v.g.d) continue;
      v.g.done = true;
      if (Math.abs(this.armyX - v.x) > this.crowdRadius() + GIANT_HALF_W) continue; // walked around it
      const loss = giantLoss(this.count, this.mods);
      this.count = Math.max(0, this.count - loss);
      v.stompT = 0.01;
      this.addPop(`👹 −${loss}`, '#ff6b5a');
      sfx.hit();
      this.cameras.main.shake(180, 0.008);
      for (let i = 0; i < 6; i++) this.addBurst(v.x + (Math.random() - 0.5) * 50, ARMY_WY - 20 - Math.random() * 30, 0xff6b5a, 26);
      if (this.count <= 0) {
        this.fail();
        return;
      }
    }
    for (const gv of this.gateViews) {
      const row = gv.row;
      if (row.done || this.dist < row.d) continue;
      row.done = true;
      const lane = this.armyX < DIV1 ? 0 : this.armyX < DIV2 ? 1 : 2;
      row.picked = lane;
      const op = row.ops[lane];
      const before = this.count;
      this.count = applyOp(this.count, op);
      this.peak = Math.max(this.peak, this.count);
      gv.imgs.forEach((img, i) => img.setAlpha(i === lane ? 1 : 0.4));
      const diff = this.count - before;
      this.addPop(diff >= 0 ? `+${diff}` : `${diff}`, isGoodOp(op) ? '#9fffb0' : '#ff9a9a');
      if (isGoodOp(op)) sfx.gate();
      else sfx.hit();
      if (this.count <= 0) {
        this.fail();
        return;
      }
    }
    for (const v of this.enemyViews) {
      if (v.ev.done || this.dist < v.ev.d - 8) continue;
      for (const u of v.units) {
        if (u.done || this.dist < v.ev.d + u.dd - 8) continue;
        u.done = true;
        const r = this.crowdRadius() + 12;
        if (Math.abs(this.armyX - u.x) > r) continue; // slipped past this one
        u.fadeT = 0.01;
        if (u.share <= 0) continue;
        this.count = Math.max(0, this.count - u.share);
        this.addPop(`−${u.share}`, '#ff8a8a');
        sfx.hit();
        for (let i = 0; i < 3; i++) this.addBurst(u.x + (Math.random() - 0.5) * 24, ARMY_WY - 30 - Math.random() * 20, 0xff6b5a);
        if (this.count <= 0) {
          this.fail();
          return;
        }
      }
      if (v.units.every((u) => u.done)) v.ev.done = true;
    }
  }

  private startFinale(): void {
    this.phase = 'finale';
    this.phaseT = 0;
    this.armyAtCastle = this.count;
    this.guardsStart = this.finaleGuards;
    this.guardsLeft = this.finaleGuards;
    this.bossSlamT = RUNNER_BOSS.slamEvery * 0.5;
    sfx.bossWarn();
  }

  private fail(): void {
    if (this.phase === 'done' || this.phase === 'revive') return;
    this.resumePhase = this.phase === 'finale' ? 'finale' : 'run';
    if (!this.reviveUsed && this.cb.onReviveOffer) {
      this.phase = 'revive';
      this.cb.onReviveOffer();
      return;
    }
    this.finish(false);
  }

  private finish(win: boolean): void {
    if (this.phase === 'done') return;
    this.phase = 'done';
    this.doneT = 0;
    const s = this.cb.getSave();
    const rw = runnerReward(win, this.armyAtCastle, this.finaleGuards, this.stage, s, this.mods);
    this.result = {
      stage: this.stage,
      win,
      quit: this.quitRequested,
      rubies: rw.rubies,
      gold: rw.gold,
      mult: rw.mult,
      army: win ? this.armyAtCastle : 0,
      survivors: win ? Math.max(1, Math.round(this.count)) : 0,
      guards: this.finaleGuards,
      peak: this.peak,
      gimmick: this.gimmick,
      roadName: this.plan.road.name,
      timeSec: this.elapsed,
    };
    if (win) sfx.win();
    else sfx.lose();
    if (this.quitRequested) {
      this.finished = true;
      this.cb.onFinish(this.result);
    }
  }

  private crowdRadius(): number {
    return Math.min(4.6 * Math.sqrt(Math.min(this.count, MAX_CROWD_SPR)), 50) + 6;
  }

  // ── Rendering ──────────────────────────────────────────────────────────────────────────────

  private wyFor(d: number): number {
    return ARMY_WY - (d - this.dist) * K;
  }

  private visibleWy(wy: number): boolean {
    return wy >= MAP_TOP + 2 && wy <= H - 40;
  }

  private renderAll(dt: number): void {
    this.drawRoad();
    this.drawOpeningGates();
    this.drawGates();
    this.drawEnemies(dt);
    this.drawGiants(dt);
    this.drawFinale(dt);
    this.drawCannon();
    this.drawCrowd();
    this.drawFx(dt);
    this.drawHud();
  }

  /**
   * Sky above the horizon: a gradient, a far silhouette for the road type (hills, a pine line or
   * castle walls) and a haze strip over the far end of the road, so the top of the screen reads as
   * distance instead of an empty bar. Drawn once; nothing up there scrolls.
   */
  private drawBackdrop(): void {
    const id = this.plan.road.id as keyof typeof THEMES;
    const th = THEMES[id];
    const hz = projectPoint(ROAD_L, MAP_TOP).y;
    const sky = this.add.graphics().setDepth(-1);
    const mix = (a: number, b: number, t: number) => {
      const ch = (sh: number) => {
        const x = (a >> sh) & 255;
        return Math.round(x + (((b >> sh) & 255) - x) * t) << sh;
      };
      return ch(16) | ch(8) | ch(0);
    };
    const skyTop = mix(th.sky, 0x101828, id === 'ambush' ? 0.45 : 0.25);
    const haze = mix(th.sky, 0xffffff, id === 'ambush' ? 0.18 : 0.45);
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const y0 = (hz * i) / steps;
      sky.fillStyle(mix(skyTop, haze, i / (steps - 1)), 1);
      sky.fillRect(0, y0, W, hz / steps + 1);
    }
    // Far silhouette standing on the horizon.
    const far = mix(th.deco, haze, 0.55);
    const near = mix(th.deco, haze, 0.3);
    const rnd = (k: number) => {
      const v = Math.sin(k * 127.1 + this.plan.stage * 3.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const ridge = (color: number, base: number, amp: number, step: number, seed: number, jag: boolean) => {
      const pts: { x: number; y: number }[] = [{ x: -10, y: hz + 2 }];
      for (let x = -10, k = 0; x <= W + step; x += step, k++) {
        const h = base + rnd(seed + k) * amp;
        if (jag) {
          pts.push({ x, y: hz - h * 0.35 });
          pts.push({ x: x + step * 0.5, y: hz - h });
        } else pts.push({ x, y: hz - h });
      }
      pts.push({ x: W + 10, y: hz + 2 });
      sky.fillStyle(color, 1);
      fillPoly(sky, pts);
    };
    if (id === 'standard') {
      ridge(far, 26, 22, 70, 1, false);
      ridge(near, 10, 12, 46, 9, false);
    } else if (id === 'ambush') {
      ridge(far, 20, 18, 60, 3, false);
      ridge(near, 14, 20, 16, 11, true);
    } else {
      ridge(far, 18, 16, 80, 5, false);
      // Castle wall with battlements and two towers.
      const wallH = 22;
      sky.fillStyle(near, 1);
      sky.fillRect(0, hz - wallH, W, wallH + 2);
      for (let x = 0; x < W; x += 16) sky.fillRect(x, hz - wallH - 7, 9, 8);
      for (const tx of [W * 0.18, W * 0.8]) {
        sky.fillRect(tx - 14, hz - wallH - 26, 28, 28);
        for (let x = tx - 14; x < tx + 14; x += 9) sky.fillRect(x, hz - wallH - 32, 6, 7);
      }
    }
    // Haze over the far end of the road and ground, fading out toward the army.
    const fog = this.add.graphics().setDepth(0.7);
    const fogH = 46;
    for (let i = 0; i < 12; i++) {
      fog.fillStyle(haze, 0.75 * (1 - i / 12));
      fog.fillRect(0, hz - 1 + (fogH * i) / 12, W, fogH / 12 + 1);
    }
  }

  private drawRoad(): void {
    const g = this.roadGfx;
    const th = THEMES[this.plan.road.id];
    g.clear();
    const top = projectPoint(ROAD_L, MAP_TOP).y;
    g.fillStyle(th.grass, 1);
    g.fillRect(0, top, W, H - top);
    // Grass bands for a sense of speed.
    const band = 90;
    const startD = Math.floor((this.dist - 300) / band) * band;
    for (let d = startD; d < this.dist + 900; d += band) {
      if (Math.round(d / band) % 2 !== 0) continue;
      const y1 = this.wyFor(d);
      const y2 = this.wyFor(d + band * 0.5);
      if (y1 < MAP_TOP && y2 < MAP_TOP) continue;
      const a = projectPoint(0, Math.max(MAP_TOP, Math.min(H, y2)));
      const b = projectPoint(0, Math.max(MAP_TOP, Math.min(H, y1)));
      g.fillStyle(th.grass2, 1);
      g.fillRect(0, a.y, W, Math.max(0, b.y - a.y));
    }
    // Road surface.
    const p1 = projectPoint(ROAD_L, MAP_TOP);
    const p2 = projectPoint(ROAD_R, MAP_TOP);
    const q3 = projectPoint(ROAD_R, H);
    const q4 = projectPoint(ROAD_L, H);
    g.fillStyle(th.curb, 1);
    fillPoly(g, 
      [
        { x: p1.x - 6, y: p1.y },
        { x: p2.x + 6, y: p2.y },
        { x: q3.x + 12, y: q3.y },
        { x: q4.x - 12, y: q4.y },
      ]);
    g.fillStyle(th.road, 1);
    fillPoly(g, [{ x: p1.x, y: p1.y }, { x: p2.x, y: p2.y }, { x: q3.x, y: q3.y }, { x: q4.x, y: q4.y }]);
    if (this.roadCanvas) this.paintGround(this.roadCanvas, p1.y);
    // Road tiles scrolling.
    const tile = 60;
    if (!this.roadTile) {
      const t0 = Math.floor((this.dist - 300) / tile) * tile;
      for (let d = t0; d < this.dist + 900; d += tile) {
        if (Math.round(d / tile) % 2 !== 0) continue;
        const y1 = this.wyFor(d);
        const y2 = this.wyFor(d + tile * 0.5);
        if (y1 < MAP_TOP || y2 > H) continue;
        const a1 = projectPoint(ROAD_L, Math.max(MAP_TOP, y2));
        const a2 = projectPoint(ROAD_R, Math.max(MAP_TOP, y2));
        const b2 = projectPoint(ROAD_R, Math.min(H, y1));
        const b1 = projectPoint(ROAD_L, Math.min(H, y1));
        g.fillStyle(th.road2, 1);
        fillPoly(g, [{ x: a1.x, y: a1.y }, { x: a2.x, y: a2.y }, { x: b2.x, y: b2.y }, { x: b1.x, y: b1.y }]);
      }
    }
    // Lane guide dashes (over the textured road).
    this.roadTopGfx.clear();
    {
      const g = this.roadTopGfx;
      g.fillStyle(0xffffff, 0.35);
      const dash = 80;
      const d0 = Math.floor((this.dist - 300) / dash) * dash;
      for (let d = d0; d < this.dist + 900; d += dash) {
        const y1 = this.wyFor(d);
        const y2 = this.wyFor(d + dash * 0.45);
        if (y2 < MAP_TOP || y1 > H) continue;
        for (const x of [DIV1, DIV2]) {
          const a = projectPoint(x, Math.max(MAP_TOP, y2));
          const b = projectPoint(x, Math.min(H, y1));
          g.fillRect(a.x - 1.5 * a.s, a.y, 3 * b.s, Math.max(1, b.y - a.y));
        }
      }
    }
    // Roadside props: painted art when loaded, simple tree blobs otherwise.
    if (this.decoImgs.length) {
      this.drawDecoImages();
      this.drawLaneWalls(this.roadTopGfx, th);
      return;
    }
    const deco = 140;
    const e0 = Math.floor((this.dist - 300) / deco) * deco;
    for (let d = e0; d < this.dist + 900; d += deco) {
      const wy = this.wyFor(d);
      if (!this.visibleWy(wy)) continue;
      for (const x of [ROAD_L - 34, ROAD_R + 34]) {
        const p = projectPoint(x, wy);
        g.fillStyle(0x000000, 0.18);
        g.fillEllipse(p.x, p.y, 26 * p.s, 8 * p.s);
        g.fillStyle(th.deco, 1);
        g.fillCircle(p.x, p.y - 22 * p.s, 13 * p.s);
        g.fillCircle(p.x - 7 * p.s, p.y - 14 * p.s, 9 * p.s);
        g.fillCircle(p.x + 7 * p.s, p.y - 14 * p.s, 9 * p.s);
      }
    }
    this.drawLaneWalls(this.roadTopGfx, th);
  }

  /**
   * Paint the ground into a canvas, one thin screen strip at a time: each strip samples the tile
   * row at its world distance, so the paving recedes and scrolls with the army. The road gets one
   * tile across its width; the ground beside it repeats a side tile when there is one.
   */
  private paintGround(tex: Phaser.Textures.CanvasTexture, yTop: number): void {
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    const span = H - MAP_TOP;
    const invWy = (y: number): number => {
      const u = (y - PROJ_TOP_Y) / (PROJ_BOT_Y - PROJ_TOP_Y);
      const v = (u * PROJ_Z_FAR) / (PROJ_Z_NEAR + u * (PROJ_Z_FAR - PROJ_Z_NEAR));
      return MAP_TOP + v * span;
    };
    const roadW = ROAD_R - ROAD_L;
    const layers: { tile: HTMLImageElement; x0: number; x1: number; ww: number; ox: number }[] = [];
    if (this.sideTile) {
      // World width of one side tile; the ground runs past the screen edges at the far end.
      layers.push({ tile: this.sideTile, x0: -220, x1: ROAD_L, ww: 150, ox: ROAD_L });
      layers.push({ tile: this.sideTile, x0: ROAD_R, x1: W + 220, ww: 150, ox: ROAD_R });
    }
    if (this.roadTile) layers.push({ tile: this.roadTile, x0: ROAD_L, x1: ROAD_R, ww: roadW, ox: ROAD_L });
    const step = 3;
    for (const L of layers) {
      const tw = L.tile.width;
      const th = L.tile.height;
      const k = tw / L.ww; // tile pixels per world unit
      // Texture row for a screen y: increases down the screen and with distance run.
      const rowAt = (y: number): number => (invWy(y) - ARMY_WY - this.dist * K) * k;
      for (let y = Math.max(0, Math.floor(yTop)); y < H; y += step) {
        const wyMid = invWy(y + step * 0.5);
        const rTop = rowAt(y);
        const srcH = Math.max(0.5, rowAt(y + step) - rTop);
        const src = ((rTop % th) + th) % th;
        const h1 = Math.min(srcH, th - src);
        const f = h1 / srcH;
        // Walk the strip across in whole-tile columns, starting from the layer's anchor x.
        const c0 = Math.floor((L.x0 - L.ox) / L.ww);
        const c1 = Math.ceil((L.x1 - L.ox) / L.ww);
        for (let c = c0; c < c1; c++) {
          const wa = Math.max(L.x0, L.ox + c * L.ww);
          const wb = Math.min(L.x1, L.ox + (c + 1) * L.ww);
          if (wb <= wa) continue;
          const sx = ((wa - (L.ox + c * L.ww)) / L.ww) * tw;
          const sw = ((wb - wa) / L.ww) * tw;
          const xa = projectPoint(wa, wyMid).x;
          const xb = projectPoint(wb, wyMid).x;
          if (xb < -2 || xa > W + 2) continue;
          ctx.drawImage(L.tile, sx, src, sw, h1, xa, y, xb - xa, step * f);
          if (f < 1) ctx.drawImage(L.tile, sx, 0, sw, Math.max(0.5, srcH - h1), xa, y + step * f, xb - xa, step * (1 - f));
        }
      }
    }
    tex.refresh();
  }

  private drawLaneWalls(g: Phaser.GameObjects.Graphics, th: (typeof THEMES)[keyof typeof THEMES]): void {
    // Lane divider walls before each gate row (and the opening row).
    const rows = [0, ...this.gateViews.map((gv) => gv.row.d)];
    for (const d of rows) {
      const yNear = this.wyFor(d - WALL_BEFORE);
      const yFar = this.wyFor(d + WALL_AFTER);
      if (yNear < MAP_TOP || yFar > H) continue;
      for (const x of [DIV1, DIV2]) {
        const a = projectPoint(x, Math.max(MAP_TOP, yFar));
        const b = projectPoint(x, Math.min(H, yNear));
        const ha = 16 * a.s;
        const hb = 16 * b.s;
        g.fillStyle(th.wall, 1);
        fillPoly(g, 
          [
            { x: a.x - 3 * a.s, y: a.y - ha },
            { x: a.x + 3 * a.s, y: a.y - ha },
            { x: b.x + 4 * b.s, y: b.y },
            { x: b.x - 4 * b.s, y: b.y },
          ]);
        g.fillStyle(0xffffff, 0.25);
        g.fillRect(b.x - 4 * b.s, b.y - hb, 8 * b.s, 3 * b.s);
      }
    }
  }

  /** Place pooled prop images along both road edges, picked by distance so they stay put. */
  /**
   * Roadside props: each 120-unit slot holds 0 to 2 props per side, scattered along the road and
   * out into the grass, with a little size variation. The inner edge always stays outside the
   * road (DECO_EDGE), so nothing overlaps the paving.
   */
  private drawDecoImages(): void {
    let n = 0;
    const hash = (a: number, b: number, c: number) => {
      let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 17, 0x27d4eb2f);
      h ^= h >>> 15;
      h = Math.imul(h, 0x2c1b3c6d);
      h ^= h >>> 12;
      return (h >>> 0) / 4294967296;
    };
    const e0 = Math.floor((this.dist - 300) / DECO_GAP) * DECO_GAP;
    for (let d = e0; d < this.dist + 1000; d += DECO_GAP) {
      const idx = Math.round(d / DECO_GAP);
      for (const side of [0, 1]) {
        // 0, 1 or 2 props in this slot (mostly 1).
        const r0 = hash(idx, side, 0);
        const count = r0 < 0.18 ? 0 : r0 < 0.78 ? 1 : 2;
        for (let k = 0; k < count && n < this.decoImgs.length; k++) {
          const ra = hash(idx, side, 1 + k * 4);
          const rb = hash(idx, side, 2 + k * 4);
          const rc = hash(idx, side, 3 + k * 4);
          const rd = hash(idx, side, 4 + k * 4);
          const dd = d + (count === 2 ? (k === 0 ? -30 : 30) : 0) + (ra - 0.5) * 50;
          const wy = this.wyFor(dd);
          if (!this.visibleWy(wy)) continue;
          const key = this.decoKeys[Math.floor(rb * this.decoKeys.length)];
          // Out into the grass: mostly near the road, sometimes well back.
          const out = DECO_EDGE + rc * rc * 70;
          const x = side === 0 ? ROAD_L - out : ROAD_R + out;
          const p = projectPoint(x, wy);
          const img = this.decoImgs[n++];
          if (img.texture.key !== key) img.setTexture(key);
          img
            .setVisible(true)
            .setOrigin(side === 0 ? 1 : 0, 0.9)
            .setFlipX(side === 1 ? rd < 0.75 : rd < 0.25)
            .setPosition(p.x, p.y)
            .setScale(getAssetBaseScale(this, key) * p.s * (0.85 + rd * 0.3))
            .setDepth(10 + p.y / 100);
        }
      }
    }
    for (let i = n; i < this.decoImgs.length; i++) this.decoImgs[i].setVisible(false);
  }

  private placeGateImg(img: Phaser.GameObjects.Image, x: number, wy: number, widthWorld: number): void {
    if (!this.visibleWy(wy)) {
      img.setVisible(false);
      return;
    }
    const p = projectPoint(x, wy);
    img.setVisible(true);
    img.setPosition(p.x, p.y);
    img.setScale((widthWorld * p.s) / Math.max(1, img.width));
    img.setDepth(10 + p.y / 100);
  }

  private drawOpeningGates(): void {
    const wy = this.wyFor(0);
    this.openGates.forEach((img, i) => {
      const x = this.gimmick ? LANE_CX[i] : this.openGateX(i);
      this.placeGateImg(img, x, wy, LANE_W * 0.94);
      if (this.phase === 'run' && this.dist > 30) img.setVisible(false);
      const cap = this.openGateCaps[i];
      if (!cap) return;
      const show = (this.phase === 'preview' || this.phase === 'aim' || this.phase === 'flight') && img.visible;
      cap.setVisible(show);
      if (!show) return;
      const p = projectPoint(x, wy);
      const maxW = Math.max(90, Math.min(136, LANE_W * p.s - 4));
      cap.setWordWrapWidth(maxW - 12);
      cap.setPosition(p.x, img.y - img.displayHeight * 0.96);
      cap.setScale(Math.min(1, maxW / Math.max(1, cap.width)));
      cap.setAlpha(img.alpha);
    });
  }

  private drawGates(): void {
    for (const gv of this.gateViews) {
      const wy = this.wyFor(gv.row.d);
      gv.imgs.forEach((img, i) => this.placeGateImg(img, LANE_CX[i], wy, LANE_W * 0.94));
    }
  }

  private drawEnemies(dt: number): void {
    for (const v of this.enemyViews) {
      v.units.forEach((u, i) => {
        if (u.fadeT > 0) u.fadeT += dt;
        const alpha = u.fadeT > 0 ? Math.max(0, 1 - u.fadeT / 0.3) : 1;
        const wy = this.wyFor(v.ev.d + u.dd);
        // A unit the army slipped past keeps walking off-screen; a hit one fades.
        if (!this.visibleWy(wy) || alpha <= 0) {
          u.spr.setVisible(false);
          u.tag?.setVisible(false);
          return;
        }
        const p = projectPoint(u.x, wy);
        const bob = Math.sin(this.time.now / 140 + i) * 1.2;
        const sc = getAssetBaseScale(this, u.spr.texture.key) * unitPerspScale(p.s) * 1.05;
        u.spr.setVisible(true).setAlpha(alpha).setPosition(p.x, p.y + bob).setScale(sc).setDepth(10 + p.y / 100);
        if (u.tag) {
          u.tag
            .setVisible(alpha > 0.5 && u.fadeT === 0)
            .setPosition(p.x, p.y + bob - 40 * p.s)
            .setScale(Math.max(0.55, p.s))
            .setDepth(45 + p.y / 1000);
        }
      });
    }
  }

  private drawGiants(dt: number): void {
    for (const v of this.giantViews) {
      const wy = this.wyFor(v.g.d);
      if (!this.visibleWy(wy)) {
        v.spr.setVisible(false);
        v.tag.setVisible(false);
        continue;
      }
      if (v.stompT > 0) v.stompT += dt;
      const p = projectPoint(v.x, wy);
      // Idle: a slow heavy sway. After a stomp: a short squash.
      const sway = Math.sin(this.time.now / 420 + v.g.lane) * 1.5;
      const squash = v.stompT > 0 && v.stompT < 0.35 ? 1 - Math.sin((v.stompT / 0.35) * Math.PI) * 0.12 : 1;
      const sc = getAssetBaseScale(this, v.spr.texture.key) * unitPerspScale(p.s) * (v.spr.texture.key === 'actor-giant' ? 2.1 : 2.6);
      v.spr
        .setVisible(true)
        .setPosition(p.x, p.y)
        .setScale(sc * (2 - squash), sc * squash)
        .setAngle(sway)
        .setDepth(10 + p.y / 100);
      v.tag
        .setVisible(!v.g.done)
        .setPosition(p.x, p.y - v.spr.displayHeight * 0.92)
        .setScale(Math.max(0.6, p.s))
        .setDepth(45 + p.y / 1000);
    }
  }

  private drawFinale(dt: number): void {
    const fd = this.plan.finale.d;
    const wy = this.wyFor(fd);
    const g = this.bossGfx;
    g.clear();
    if (wy > H - 40) {
      this.boss.setVisible(false);
      this.bossLabel.setVisible(false);
      return;
    }
    // Beyond the horizon the boss isn't drawn (the HUD shows its HP); it rises out of the haze
    // small and grows as the army closes in.
    if (wy < MAP_TOP + 1) {
      this.boss.setVisible(false);
      this.bossLabel.setVisible(false);
      return;
    }
    const rise = Math.min(1, (wy - MAP_TOP) / 45);
    const p = projectPoint(210, wy);
    const fighting = this.phase === 'finale' && !this.finaleWon;
    let key = this.bossKeys.idle;
    if (fighting) {
      const t = this.bossSlamT / RUNNER_BOSS.slamEvery;
      key = t > 0.72 ? this.bossKeys.windup : t < 0.18 ? this.bossKeys.slam : this.bossKeys.idle;
    }
    if (this.boss.texture.key !== key) this.boss.setTexture(key);
    const base = hasCustomAsset(key) ? getAssetBaseScale(this, key) : 1;
    // Each frame's displayH in the manifest already keeps the body the same size across poses.
    const idleBase = hasCustomAsset(this.bossKeys.idle) ? getAssetBaseScale(this, this.bossKeys.idle) : 1;
    const breathe = 1 + Math.sin(this.time.now / 420) * 0.02;
    let alpha = rise;
    let tilt = 0;
    if (this.finaleWon || (this.phase === 'done' && this.result?.win)) {
      if (!this.paused) this.bossDownT += dt;
      alpha = Math.max(0, 1 - this.bossDownT / 0.9);
      tilt = Math.min(0.5, this.bossDownT * 0.8);
    }
    const sc = base * 1.25 * p.s * breathe;
    // Landing squash right after the slam, so a walk frame reused as the slam still reads as a hit.
    const land = fighting && this.bossSlamT < 0.16 ? 1 - this.bossSlamT / 0.16 : 0;
    this.boss.setVisible(alpha > 0).setAlpha(alpha).setRotation(tilt);
    this.boss.setPosition(p.x, p.y).setScale(sc * (1 + 0.07 * land), sc * (1 - 0.08 * land)).setDepth(9 + p.y / 100);
    this.boss.setTint(fighting && this.bossSlamT < 0.12 ? 0xffd0a0 : 0xffffff);

    if (!this.gimmick || alpha <= 0 || rise < 1) {
      this.bossLabel.setVisible(false);
      return;
    }
    // Name + HP bar over the boss. HP is the soldiers the army must spend.
    const hp = this.phase === 'finale' ? Math.ceil(this.guardsLeft) : this.finaleGuards;
    const frac = this.phase === 'finale' ? this.guardsLeft / Math.max(1, this.guardsStart) : 1;
    const bodyH = (this.textures.getFrame(this.bossKeys.idle)?.height ?? 120) * idleBase * 1.25 * p.s;
    const topY = Math.max(MAP_TOP + 34, p.y - bodyH * 0.95);
    const bw = Math.max(70, Math.min(170, 170 * Math.max(0.5, p.s)));
    const bx = p.x - bw / 2;
    const by = topY - 10;
    g.fillStyle(0x1a0b0b, 0.85);
    g.fillRoundedRect(bx - 2, by - 2, bw + 4, 12, 5);
    g.fillStyle(0xe2402b, 1);
    g.fillRoundedRect(bx, by, Math.max(0, bw * frac), 8, 4);
    g.fillStyle(0xffffff, 0.25);
    g.fillRect(bx + 2, by + 1, Math.max(0, bw * frac - 4), 2);
    this.bossLabel
      .setVisible(true)
      .setText(`${RUNNER_BOSS.name} · ${hp}`)
      .setPosition(p.x, by - 4)
      .setScale(Math.max(0.75, Math.min(1, p.s)));
  }

  private drawCannon(): void {
    const cwy = this.wyFor(-AIM_DIST);
    if (!this.visibleWy(cwy)) {
      this.cannon.setVisible(false);
    } else {
      const p = projectPoint(this.canX, cwy);
      this.cannon.setVisible(true).setPosition(p.x, p.y);
      const base = hasCustomAsset(this.cannon.texture.key) ? getAssetBaseScale(this, this.cannon.texture.key) : 1;
      this.cannon.setScale(base * p.s * 0.9).setDepth(10 + p.y / 100);
    }
    if (this.phase === 'flight') {
      const t = Math.min(1, this.phaseT / FLIGHT_SEC);
      const p = projectPoint(this.canX, ARMY_WY);
      this.shot.setVisible(true);
      this.shot.setPosition(p.x, p.y - Math.sin(Math.PI * t) * 150 - (1 - t) * 30);
      this.shot.setScale(getAssetBaseScale(this, this.unitKey) * unitPerspScale(p.s) * (1 + Math.sin(Math.PI * t) * 0.4));
      this.shot.setAngle(t * 540);
    } else this.shot.setVisible(false);
  }

  private drawCrowd(): void {
    const active = this.phase === 'run' || this.phase === 'finale' || this.phase === 'revive' || (this.phase === 'done' && this.gimmick !== null);
    const n = active ? Math.min(MAX_CROWD_SPR, Math.max(0, Math.ceil(this.count))) : 0;
    const base = getAssetBaseScale(this, this.unitKey);
    let topY = Infinity;
    const now = this.time.now;
    const moving = this.phase === 'run' && !this.paused;
    for (let i = 0; i < MAX_CROWD_SPR; i++) {
      const spr = this.crowd[i];
      if (i >= n) {
        spr.setVisible(false);
        continue;
      }
      const o = this.spiral[i];
      const wx = Math.max(ROAD_L + 4, Math.min(ROAD_R - 4, this.armyX + o.x));
      const p = projectPoint(wx, ARMY_WY + o.y);
      const bob = moving ? Math.abs(Math.sin(now / 90 + i * 1.7)) * 2.2 : 0;
      spr.setVisible(true);
      spr.setPosition(p.x, p.y - bob);
      spr.setScale(base * unitPerspScale(p.s) * 0.9);
      spr.setDepth(10 + p.y / 100);
      topY = Math.min(topY, p.y - 30 * p.s);
    }
    if (n > 0) {
      const c = projectPoint(this.armyX, ARMY_WY);
      this.countText.setVisible(true).setText(`${Math.max(0, Math.ceil(this.count))}`).setPosition(c.x, topY - 2);
    } else this.countText.setVisible(false);
  }

  private drawFx(dt: number): void {
    const g = this.fxGfx;
    g.clear();
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      if (!this.paused) b.life -= dt;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      const k = 1 - b.life / b.max;
      g.lineStyle(3, b.color, 1 - k);
      g.strokeCircle(b.x, b.y, b.r * (0.3 + k));
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const pp = this.pops[i];
      if (!this.paused) {
        pp.life -= dt;
        pp.t.y += pp.vy * dt;
      }
      pp.t.setAlpha(Math.max(0, Math.min(1, pp.life / 0.4)));
      if (pp.life <= 0) {
        pp.t.destroy();
        this.pops.splice(i, 1);
      }
    }
  }

  private drawHud(): void {
    const g = this.hudGfx;
    g.clear();
    const prog = Math.max(0, Math.min(1, this.dist / Math.max(1, this.plan.finale.d)));
    const x = 60;
    const y = 20;
    const w = W - 120;
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(x - 2, y - 2, w + 4, 12, 6);
    g.fillStyle(0xffd34d, 1);
    if (this.gimmick) g.fillRoundedRect(x, y, Math.max(8, w * prog), 8, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + w, y + 4, 5);
    const bossInView = this.wyFor(this.plan.finale.d) >= MAP_TOP + 1;
    const showChip = !!this.gimmick && !bossInView && this.phase === 'run';
    this.bossChip.setVisible(showChip);
    if (showChip) this.bossChip.setText(`${RUNNER_BOSS.name} · ${this.finaleGuards}`);
    if (this.phase === 'aim') {
      const left = Math.max(0, AIM_AUTO_FIRE_SEC - this.phaseT);
      this.hintText.setText(`Drag or A/D to aim · release / Space to fire (${Math.ceil(left)})`);
    } else if (this.phase === 'preview') this.hintText.setText(`${this.plan.road.icon} ${this.plan.road.name} · tap to skip`);
  }

  private addPop(text: string, color: string): void {
    const c = projectPoint(this.armyX, ARMY_WY);
    const t = this.add
      .text(c.x, c.y - 70, text, { fontFamily: FONT, fontSize: '28px', color, stroke: '#1b2433', strokeThickness: 6 })
      .setOrigin(0.5, 0.5)
      .setDepth(58);
    this.pops.push({ t, life: 1.1, vy: -46 });
  }

  private addBurst(x: number, y: number, color: number, r = 18): void {
    this.bursts.push({ x, y, r, life: 0.45, max: 0.45, color });
  }

  // ── Textures ───────────────────────────────────────────────────────────────────────────────

  private redKeyForHp(hp: number): string {
    if (hp >= 4 && this.textures.exists('unit-red-4')) return 'unit-red-4';
    if (hp >= 3 && this.textures.exists('unit-red-3')) return 'unit-red-3';
    if (hp >= 2 && this.textures.exists('unit-red-2')) return 'unit-red-2';
    return 'unit-red';
  }

  private makeEnemyView(ev: EnemyGroup): EnemyView {
    const key = this.redKeyForHp(Math.round(ev.hp / Math.max(1, this.plan.spec.enemyHpMult)));
    const left = ROAD_L + 18;
    const span = ROAD_R - ROAD_L - 36;
    const units: EnemyUnitView[] = ev.units.map((u) => ({
      x: left + u.u * span,
      dd: u.dd,
      share: 0,
      spr: this.add.image(-50, -50, key).setOrigin(0.5, 0.82).setVisible(false),
      tag: null,
      done: false,
      fadeT: 0,
    }));
    const v: EnemyView = { ev, loss: 0, units };
    this.setEnemyShares(v, enemyLoss(ev, this.plan.unitPower, this.mods));
    return v;
  }

  private giantTagText(): string {
    const pct = Math.round(GIANT_LOSS_SHARE * this.mods.lossMult * 100);
    return `👹 −${pct}%`;
  }

  private makeGiantView(g: Giant): GiantView {
    const key = hasCustomAsset('actor-giant') && this.textures.exists('actor-giant') ? 'actor-giant' : this.redKeyForHp(4);
    const spr = this.add.image(-200, -200, key).setOrigin(0.5, 0.92).setVisible(false);
    if (key !== 'actor-giant') spr.setTint(0xb07050);
    const tag = this.add
      .text(-200, -200, '', { fontFamily: FONT, fontSize: '20px', color: '#ffd0d0', stroke: '#5a0f0f', strokeThickness: 6 })
      .setOrigin(0.5, 1)
      .setVisible(false);
    const v: GiantView = { g, spr, tag, stompT: 0, x: LANE_CX[g.lane] };
    tag.setText(this.giantTagText());
    return v;
  }

  /** Split a wave's loss across its units; each one shows its own cost when it is more than 1. */
  private setEnemyShares(v: EnemyView, loss: number): void {
    v.loss = loss;
    const n = v.units.length;
    v.units.forEach((u, i) => {
      u.share = Math.floor(loss / n) + (i < loss % n ? 1 : 0);
      if (u.share > 1) {
        if (!u.tag) {
          u.tag = this.add
            .text(-100, -100, '', { fontFamily: FONT, fontSize: '18px', color: '#ffd0d0', stroke: '#5a0f0f', strokeThickness: 5 })
            .setOrigin(0.5, 1)
            .setVisible(false);
        }
        u.tag.setText(`−${u.share}`);
      } else if (u.tag) {
        u.tag.destroy();
        u.tag = null;
      }
    });
  }

  /** Gate art from the game's own assets: the stone-and-gold arch with the lane banner on top. */
  private gateTex(op: Parameters<typeof opLabel>[0]): string {
    const label = opLabel(op);
    const good = isGoodOp(op);
    const arch = getCustomImage(this, 'gate-arch');
    const banner = good ? getCustomImage(this, 'banner-lane') : this.redBanner();
    if (!arch || !banner) return this.gateTexPlain(op);
    const key = `rg-agate-${good ? 'g' : 'b'}-${label}`;
    if (this.textures.exists(key)) return key;
    const tw = 200;
    const th = 200;
    const tex = this.textures.createCanvas(key, tw, th);
    if (!tex) return this.gateTexPlain(op);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const archH = Math.round(tw * (arch.height / Math.max(1, arch.width)));
    const archY = th - archH;
    // Glowing curtain inside the arch, so the army visibly passes through.
    const cg = ctx.createLinearGradient(0, archY + archH * 0.25, 0, th);
    cg.addColorStop(0, good ? 'rgba(80,170,255,0.45)' : 'rgba(255,80,70,0.45)');
    cg.addColorStop(1, good ? 'rgba(80,170,255,0.06)' : 'rgba(255,80,70,0.06)');
    ctx.fillStyle = cg;
    ctx.fillRect(tw * 0.2, archY + archH * 0.22, tw * 0.6, archH * 0.76);
    ctx.drawImage(arch, 0, archY, tw, archH);
    const bh = Math.round(tw * (banner.height / Math.max(1, banner.width)));
    const by = archY + archH * 0.2 - bh * 0.5;
    ctx.drawImage(banner, 0, by, tw, bh);
    this.bannerText(ctx, label, tw / 2, by + bh * 0.5, tw * 0.6, 34);
    tex.refresh();
    return key;
  }

  /** The blue lane banner with its glass turned red, for gates that take soldiers away. */
  private redBanner(): HTMLCanvasElement | null {
    const src = getCustomImage(this, 'banner-lane');
    if (!src) return null;
    if (this.redBannerCanvas) return this.redBannerCanvas;
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0);
    try {
      const d = ctx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        // Only the blue glass: the gold frame and stone stay as they are.
        if (b > r + 45 && b > g + 25 && b > 110) {
          px[i] = Math.min(255, b * 1.05);
          px[i + 1] = Math.round(g * 0.45);
          px[i + 2] = Math.round(r * 0.6);
        }
      }
      ctx.putImageData(d, 0, 0);
    } catch {
      return null;
    }
    this.redBannerCanvas = c;
    return c;
  }

  private bannerText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, px: number): void {
    let size = px;
    ctx.font = `${size}px ${FONT}`;
    while (size > 12 && ctx.measureText(text).width > maxW) {
      size -= 2;
      ctx.font = `${size}px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, size * 0.2);
    ctx.strokeStyle = 'rgba(10,20,40,0.9)';
    ctx.strokeText(text, x, y + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y + 1);
  }

  private gateTexPlain(op: Parameters<typeof opLabel>[0]): string {
    const label = opLabel(op);
    const good = isGoodOp(op);
    const key = `rg-gate-${good ? 'g' : 'b'}-${label}`;
    if (this.textures.exists(key)) return key;
    const tw = 120;
    const th = 92;
    const tex = this.textures.createCanvas(key, tw, th);
    if (!tex) return 'unit-blue';
    const ctx = tex.getContext();
    // Posts
    ctx.fillStyle = good ? '#2a4f8f' : '#7a2323';
    ctx.fillRect(4, 10, 10, th - 10);
    ctx.fillRect(tw - 14, 10, 10, th - 10);
    // Panel
    const grad = ctx.createLinearGradient(0, 8, 0, 62);
    grad.addColorStop(0, good ? '#4fb0ff' : '#ff6a6a');
    grad.addColorStop(1, good ? '#1f62d6' : '#b71c1c');
    ctx.fillStyle = grad;
    roundRect(ctx, 8, 6, tw - 16, 58, 12);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
    // Translucent curtain below the panel
    ctx.fillStyle = good ? 'rgba(80,170,255,0.28)' : 'rgba(255,90,90,0.28)';
    ctx.fillRect(14, 64, tw - 28, th - 66);
    ctx.font = `38px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10,20,40,0.85)';
    ctx.strokeText(label, tw / 2, 37);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, tw / 2, 37);
    tex.refresh();
    return key;
  }

  /** Opening gimmick gate: the arch with the gold winged banner and the gimmick's name. */
  private gimmickGateTex(g: RunnerGimmick): string {
    const arch = getCustomImage(this, 'gate-arch');
    const banner = getCustomImage(this, 'banner-moving');
    if (!arch || !banner) return this.gimmickGateTexPlain(g);
    const key = `rg-agim-${g}`;
    if (this.textures.exists(key)) return key;
    const def = GIMMICKS[g];
    const tw = 200;
    const th = 210;
    const tex = this.textures.createCanvas(key, tw, th);
    if (!tex) return this.gimmickGateTexPlain(g);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const archH = Math.round(tw * (arch.height / Math.max(1, arch.width)));
    const archY = th - archH;
    const cg = ctx.createLinearGradient(0, archY + archH * 0.25, 0, th);
    cg.addColorStop(0, def.color[0]);
    cg.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = cg;
    ctx.fillRect(tw * 0.2, archY + archH * 0.22, tw * 0.6, archH * 0.76);
    ctx.restore();
    ctx.drawImage(arch, 0, archY, tw, archH);
    const bh = Math.round(tw * 1.08 * (banner.height / Math.max(1, banner.width)));
    const by = archY + archH * 0.18 - bh * 0.5;
    ctx.drawImage(banner, -tw * 0.04, by, tw * 1.08, bh);
    this.bannerText(ctx, def.name, tw / 2, by + bh * 0.52, tw * 0.56, 24);
    // Icon and the short effect line inside the arch.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `40px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(def.icon, tw / 2, archY + archH * 0.55);
    const ly = archY + archH * 0.8;
    ctx.font = `24px ${FONT}`;
    const lw = Math.min(tw * 0.9, ctx.measureText(def.short).width + 16);
    ctx.fillStyle = 'rgba(15,20,35,0.85)';
    roundRect(ctx, tw / 2 - lw / 2, ly - 17, lw, 34, 10);
    ctx.fill();
    this.bannerText(ctx, def.short, tw / 2, ly, tw * 0.86, 24);
    tex.refresh();
    return key;
  }

  private gimmickGateTexPlain(g: RunnerGimmick): string {
    const key = `rg-gim-${g}`;
    if (this.textures.exists(key)) return key;
    const def = GIMMICKS[g];
    const tw = 120;
    const th = 120;
    const tex = this.textures.createCanvas(key, tw, th);
    if (!tex) return 'unit-blue';
    const ctx = tex.getContext();
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(4, 8, 10, th - 8);
    ctx.fillRect(tw - 14, 8, 10, th - 8);
    const grad = ctx.createLinearGradient(0, 4, 0, 92);
    grad.addColorStop(0, def.color[0]);
    grad.addColorStop(1, def.color[1]);
    ctx.fillStyle = grad;
    roundRect(ctx, 6, 4, tw - 12, 90, 14);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(def.icon, tw / 2, 26);
    ctx.font = `16px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,20,20,0.8)';
    ctx.strokeText(def.name, tw / 2, 56);
    ctx.fillText(def.name, tw / 2, 56);
    ctx.font = `12px ${FONT}`;
    ctx.strokeText(def.short, tw / 2, 76);
    ctx.fillStyle = '#fff6d6';
    ctx.fillText(def.short, tw / 2, 76);
    tex.refresh();
    return key;
  }

  private fallbackBossTex(): string {
    const key = 'rg-boss';
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, 160, 140);
    if (!tex) return 'unit-red';
    const ctx = tex.getContext();
    ctx.fillStyle = '#4a3f45';
    ctx.beginPath();
    ctx.ellipse(80, 80, 70, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2323';
    ctx.fillRect(68, 12, 24, 50);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(64, 14);
    ctx.lineTo(80, 0);
    ctx.lineTo(96, 14);
    ctx.fill();
    ctx.fillStyle = '#5a4a40';
    ctx.beginPath();
    ctx.arc(80, 118, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a3d';
    ctx.fillRect(70, 112, 6, 5);
    ctx.fillRect(84, 112, 6, 5);
    tex.refresh();
    return key;
  }

  private fallbackCannonTex(): string {
    const key = 'rg-cannon';
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, 80, 80);
    if (!tex) return 'unit-blue';
    const ctx = tex.getContext();
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(30, 8, 20, 50);
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.arc(22, 62, 14, 0, Math.PI * 2);
    ctx.arc(58, 62, 14, 0, Math.PI * 2);
    ctx.fill();
    tex.refresh();
    return key;
  }
}

function fillPoly(g: Phaser.GameObjects.Graphics, pts: { x: number; y: number }[]): void {
  if (pts.length < 3) return;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
  g.fillPath();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
