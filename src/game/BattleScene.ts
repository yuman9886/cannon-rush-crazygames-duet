import * as Phaser from 'phaser';
import {
  W,
  H,
  MAP_TOP,
  NECK_Y,
  SEAL_TOP,
  DIV_TOP,
  GATE_MID_Y,
  PROP_Y,
  GATE_SIDE_Y,
  STAIR_Y,
  ROPE_Y,
  DIV_BOT,
  DIV_L,
  DIV_R,
  DIV4_1,
  DIV4_2,
  DIV4_3,
  BREACH_Y,
  CAN_Y,
  SKILL_MAP,
  CANNON_MAP,
  HERO_MAP,
  FINAL_BOSS_NAME,
  BASE_FIRE_RATE,
  getCannonStats,
  getHeroStats,
  getAvgHeroLv,
  getLancerStats,
  getSoldierHp,
  getMarchMult,
  getMultiChance,
  getChargeCritChance,
  getHeroAwakenBoost,
  getEliteGuardChance,
  getRopeDmg,
  getSkillStats,
  projectPoint,
  unitPerspScale,
  getSpec,
  getStageGimmicks,
  getStageMutators,
  getEnemySpawnRate,
  getEnemyHpForTime,
  wallBounds,
} from './stages';
import type { StageSpec, StageGimmicks, SkillKey, FinalBossType, HeroKey, MutatorKey, CannonStats } from './stages';
import { getMasteryMult, formatGold, FONT } from './stages';
import { sfx } from './audio';
import { SpatialGrid } from './SpatialGrid';
import { pickTacticalCards, findNewSynergies, getSynergyMatchFor } from './cards';
import { preloadGameAssets, hasCustomAsset, getAssetBaseScale, getCustomImage } from './assets';
import { getCannonSkin, getSoldierTheme } from './shop';
import {
  CELL,
  GW,
  GH,
  AI_CELL,
  AI_GW,
  AI_GH,
  INIT_SPR_POOL,
  MAX_BLUE_UNITS,
  MAX_RED_UNITS,
  BLUE_SEP_DIST,
  RED_SEP_DIST,
  COMBAT_HIT_DIST,
  RED_WALL_PAD,
  HERO_BODY_RAD,
  HERO_COLLIDE_DIST,
  HERO_MIN_Y,
  HERO_WALL_Y,
  HERO_SHRINE_Y,
  MAX_ARENA_HEROES,
  SIEGE_GATE_Y,
  MOVING_BANNER_Y,
  GOBLIN_Y,
  DIV5_1,
  DIV5_2,
  DIV5_3,
  DIV5_4,
  LANE5_CX,
  swapPop,
} from './types';

const GLOBAL_SIM_SPEED = 0.9;
import type {
  Lane,
  UnitHeroType,
  BlueUnit,
  RedUnit,
  HeroUnit,
  RamUnit,
  CastleVolley,
  RingFx,
  PopFx,
  TracerFx,
  BombDropFx,
  PoisonCloud,
  FireZone,
  PendingBomb,
  HudSkillState,
  HudSnapshot,
  BattleResult,
  BattleCallbacks,
  CardKey,
  TacticalCardDef,
  SynergyKey,
  SynergyDef,
  BriefingInfo,
  GoldGoblinState,
  WindZoneState,
  VoidOrbFx,
  ThunderStrikeFx,
  LightningArcFx,
  BoulderPile,
  GolemBoulderFx,
  SnipeBeamFx,
  PendingSnipeFx,
} from './types';
import {
  drawBlueSoldier,
  drawRedSoldier,
  drawBgMap,
  drawStageGates,
  drawUnderlayProps,
  drawTopFogVeil,
} from './renderMap';
import type { PropImageMap } from './renderMap';
import {
  drawSiegeCastle,
  drawCannonBody,
  drawDynamicOverlay,
} from './renderActors';
import type { OverlayActor } from './renderActors';

export type {
  HudSkillState,
  HudSnapshot,
  BattleResult,
  BattleCallbacks,
  CardKey,
  TacticalCardDef,
  SynergyKey,
  SynergyDef,
  MutatorKey,
  FinalBossType,
  BriefingInfo,
};

export class BattleScene extends Phaser.Scene {
  private cb: BattleCallbacks;
  private ready = false;
  private mode: 'DEMO' | 'PLAYING' | 'RESULT' = 'DEMO';
  private activeStage = 1;
  private paused = false;
  private speedMult = 1;
  private shakeAmt = 0;
  private bossCount = 0;
  private bossKills = 0;
  private heroBossStage = 0;
  private nextBossSec = 99999;
  private overlordSec = 99999;
  private overlordSpawned = false;
  private twinBossPendingType: FinalBossType | null = null;
  private twinBoss2Sec = 999999;
  private twinBossKills = 0;
  private nextEliteSec = 99999;
  private nextBomberSec = 999999;
  private waveEliteCd = 0;
  private gemPendingFired = false;
  private deepestRedY = 122;

  private spec: StageSpec;
  private timeSec = 0;
  private curSpawnRate = 0;
  private redSpawnSeq = 0;
  private canX = 210;
  private wheelRot = 0;
  private fireCD = 0;
  private barrels: [number, number, number] = [0, 0, 0];
  private cannonCritFlash = 0;

  private blue: BlueUnit[] = [];
  private red: RedUnit[] = [];
  private heroes: HeroUnit[] = [];
  private rams: RamUnit[] = [];
  private castleVolleys: CastleVolley[] = [];
  private voidOrbs: VoidOrbFx[] = [];
  private thunderStrikes: ThunderStrikeFx[] = [];
  private nextThunderSec = 4.5;
  private thunderFlashAlpha = 0;
  private hailTickAcc = 0;
  private boulders: BoulderPile[] = [];
  private golemBoulders: GolemBoulderFx[] = [];
  private boulderImgs: Phaser.GameObjects.Image[] = [];
  private lightningArcs: LightningArcFx[] = [];
  private rings: RingFx[] = [];
  private pops: PopFx[] = [];
  private tracers: TracerFx[] = [];
  private bombs: BombDropFx[] = [];
  private pendingBombs: PendingBomb[] = [];
  private poisonClouds: PoisonCloud[] = [];
  private fireZones: FireZone[] = [];
  private skillCDs: Record<SkillKey, number> = { freeze: 0, poison: 0, snipe: 0, meteor: 0 };
  private snipeAimActive = false;
  private snipeHold = false;
  private snipeAimSlot = -1;
  private snipeAimX = W * 0.5;
  private snipeAimY = 300;
  private snipeAimValid = false;
  private snipeLockedBomber = false;
  private snipeSlowElapsed = 0;
  private snipeBeams: SnipeBeamFx[] = [];
  private pendingSnipes: PendingSnipeFx[] = [];
  private snipeLockText!: Phaser.GameObjects.Text;
  private freezeTimer = 0;
  private freezeEvolved = false;
  private inAcidRupture = false;

  private draftPaused = false;
  private briefingPaused = false;
  private draftsOffered = 0;
  private draftTimes: number[] = [];
  private offeredCards: TacticalCardDef[] = [];
  private activeCards: CardKey[] = [];
  private synergyUnlocked = false;
  private activeSynergies: SynergyKey[] = [];
  private activeMutators: MutatorKey[] = [];
  private gateSwapShift = 0;
  private gateSwapTimer = 7.5;
  private synFreezeTimer = 5.0;
  private synOrbitalTimer = 6.5;
  private synHeroTimer = 16.0;
  private cardRateMult = 1;
  private cardExtraMulti = 0;
  private cardPropMult = 1;
  private cardCastleMult = 1;
  private cardCdMult = 1;
  private cardExplodeChance = 0;
  private cardEnemySlow = 0;
  private cardGoldMult = 1;
  private cardSpeedMult = 1;
  private cardHeroHpMult = 1;
  private shotSeq = 0;
  private bannerX = W * 0.5;
  private bannerHalfW = 38;
  private cursedSlotIdx = 0;
  private cursedBannerSpawned = false;
  private cursedSpawnDelay = 2.5;
  private cursedIdleTimer = 0;
  private cursedStayTimer = 0;
  private movingBannerActive = false;
  private gimmicks: StageGimmicks = { movingBanner: false, cursedBanner: false, goldGoblin: false, windZone: false };
  private bannerPurifiedTimer = 0;
  private bannerPurifyMax = 34;
  private bannerPurifyHp = 34;
  private goblin: GoldGoblinState = { active: false, x: 210, y: GOBLIN_Y, dir: 1, hp: 20, maxHp: 20, anim: 0, flash: 0 };
  private nextGoblinSec = 11;
  private goblinSide: -1 | 1 = -1;
  private goblinFeverTimer = 0;
  private wind: WindZoneState = {
    active: false,
    slotIdx: 0,
    x1: DIV_L + 2,
    x2: DIV_R - 2,
    kind: 'tailwind',
    y1: NECK_Y + 6,
    y2: DIV_BOT,
    rem: 0,
    maxDur: 6.5,
  };
  private nextWindSec = 5;
  private lastWindKind: 'tailwind' | 'headwind' | null = null;
  private windSameStreak = 0;
  private propImgs: PropImageMap = {};
  private boostTimer = 7;
  private boostLaneIdx = 0;

  private spAcc = 0;

  private lRope = 14;
  private cRope = 30;
  private turHP = 24;
  private turMax = 24;
  private turCD = 0;
  private turShellCD = 0;
  private shrine = 14;
  private bombAHP = 10;
  private bombAMax = 10;
  private bombDHP = 22;
  private bombDMax = 22;
  private castleHP = 0;
  private castleMaxHP = 0;
  private castleFlash = 0;
  private castleBossStage = 0;
  private castleVolleyCD = 6.5;
  private turOverchargeBudget = 1.2;
  private castleBossGuarded = false;
  private catapultHP = 13;
  private catapultMax = 13;
  private ramCharge = 16;
  private ramChargeMax = 16;
  private readonly MAX_ACTIVE_RAMS = 2;
  private ramSpawnCD = 0;
  private lastUnderlayRamCnt = 0;
  private ramFullWarnAt = -99;
  private golemEnraged = false;
  private revivePaused = false;
  private reviveUsed = false;
  private reviveReason: 'breach' | 'timeout' = 'breach';

  private kills = 0;
  private goldAcc = 0;
  private goldPaid = 0;
  private hudAcc = 0;

  private keys: Record<string, boolean> = {};
  private dragging = false;

  private grid = new SpatialGrid();

  private bgImg!: Phaser.GameObjects.Image;
  /** Foreground obstacle sprites above the baked battlefield (theme 0: snow dividers & neck rocks). */
  private fgProps: Phaser.GameObjects.Image[] = [];
  private fogVeil1!: Phaser.GameObjects.Image;
  private fogVeil2!: Phaser.GameObjects.Image;
  private windGfx!: Phaser.GameObjects.Graphics;
  private bossFxFloorGfx!: Phaser.GameObjects.Graphics;
  private bossFxAirGfx!: Phaser.GameObjects.Graphics;
  private windSpr!: Phaser.GameObjects.Image;
  private windLabel!: Phaser.GameObjects.Text;
  private wind2: WindZoneState = {
    active: false,
    slotIdx: 1,
    x1: DIV_L + 2,
    x2: DIV_R - 2,
    kind: 'headwind',
    y1: NECK_Y + 6,
    y2: DIV_BOT,
    rem: 0,
    maxDur: 5.5,
  };
  private windSpr2!: Phaser.GameObjects.Image;
  private windLabel2!: Phaser.GameObjects.Text;
  private gateSwapChips: Phaser.GameObjects.Text[] = [];
  private underlayTex!: Phaser.Textures.CanvasTexture;
  private propLeftImg!: Phaser.GameObjects.Image;
  private propCenterImg!: Phaser.GameObjects.Image;
  private propRightImg!: Phaser.GameObjects.Image;
  private goblinSpr!: Phaser.GameObjects.Image;
  private movingBannerGfx!: Phaser.GameObjects.Graphics;
  private movingBannerSpr!: Phaser.GameObjects.Image;
  private movingBannerTxt!: Phaser.GameObjects.Text;
  private overlayTex!: Phaser.Textures.CanvasTexture;
  private overlayImg!: Phaser.GameObjects.Image;
  private raidTimeoutLoss = false;
  private raidGuardSide: -1 | 1 = -1;
  private heroShrines: [number, number, number] = [14, 16, 12];
  private heroShrineMax: [number, number, number] = [14, 16, 12];
  private castleTex!: Phaser.Textures.CanvasTexture;
  private castleImg!: Phaser.GameObjects.Image;
  private throneImg!: Phaser.GameObjects.Image;
  private gatesImg!: Phaser.GameObjects.Image;
  private cannonTex!: Phaser.Textures.CanvasTexture;
  private cannonImg!: Phaser.GameObjects.Image;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private underlayDirty = true;
  private castleDirty = true;
  private overlayHasContent = false;
  private overlayFrame = 0;

  private bluePool: Phaser.GameObjects.Image[] = [];
  private redPool: Phaser.GameObjects.Image[] = [];
  private actorPool: Phaser.GameObjects.Image[] = [];

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.draftPaused || this.briefingPaused || this.revivePaused) return;
    this.keys[e.code] = true;
    sfx.unlock();
    if (this.mode === 'PLAYING' && !this.paused) {
      if (e.code === 'Digit1') this.castSkill(0);
      else if (e.code === 'Digit2') this.castSkill(1);
    }
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };
  private onPointerDown = (e: PointerEvent) => {
    if (this.snipeAimActive || this.snipeHold) return;
    if (this.mode !== 'PLAYING' || this.paused || this.draftPaused || this.briefingPaused || this.revivePaused) return;
    sfx.unlock();
    this.dragging = true;
    this.moveCannonClient(e.clientX);
  };
  private onPointerMove = (e: PointerEvent) => {
    if (this.snipeAimActive || this.snipeHold) return;
    if (this.dragging && this.mode === 'PLAYING' && !this.paused && !this.draftPaused && !this.briefingPaused && !this.revivePaused) {
      this.moveCannonClient(e.clientX);
    }
  };
  private onPointerUp = () => {
    this.dragging = false;
  };
  private onBlur = () => {
    this.keys = {};
    this.dragging = false;
  };

  constructor(cb: BattleCallbacks) {
    super('BattleScene');
    this.cb = cb;
    const s = cb.getSave();
    this.activeStage = s.stage;
    this.spec = getSpec(s.stage, s.hard, s.upg.gold);
  }

  public preload(): void {
    preloadGameAssets(this);
  }

  create(): void {
    if (!hasCustomAsset('unit-blue')) this.createBlueSoldierTexture('unit-blue', 'normal');
    if (!hasCustomAsset('unit-blue-frost')) this.createBlueSoldierTexture('unit-blue-frost', 'frost');
    if (!hasCustomAsset('unit-blue-siege')) this.createBlueSoldierTexture('unit-blue-siege', 'siege');
    if (!hasCustomAsset('unit-red')) this.createRedSoldierTexture('unit-red', 1);
    if (!hasCustomAsset('unit-red-2')) this.createRedSoldierTexture('unit-red-2', 2);
    if (!hasCustomAsset('unit-red-3')) this.createRedSoldierTexture('unit-red-3', 3);
    if (!hasCustomAsset('unit-red-4')) this.createRedSoldierTexture('unit-red-4', 4);
    this.propImgs = {
      turret: getCustomImage(this, 'prop-turret'),
      shrine: getCustomImage(this, 'prop-shrine'),
      bombSingle: getCustomImage(this, 'prop-bomb-single'),
      bombTriple: getCustomImage(this, 'prop-bomb-triple'),
      catapult: getCustomImage(this, 'prop-catapult'),
      ramWorkshop: getCustomImage(this, 'prop-ram-workshop'),
      rope: getCustomImage(this, 'prop-rope'),
      castle: getCustomImage(this, 'prop-castle'),
      gateArch: getCustomImage(this, 'gate-arch'),
      bannerMoving: getCustomImage(this, 'banner-moving'),
      bannerLane: getCustomImage(this, 'banner-lane'),
      bannerBoost: getCustomImage(this, 'banner-boost'),
    };
    this.bakeBgTexture(0);
    this.bakeBgTexture(1);
    this.bakeBgTexture(2);
    this.bakeBgTexture(3);
    this.bakeBgTexture(4);
    this.bakeBgTexture(5);
    this.bakeBgTexture(6);
    this.bakeBgTexture(7);
    for (let fti = 0; fti < 4; fti++) {
      const fTex = this.textures.createCanvas(`fog-veil-${fti}`, W + 60, 236);
      if (fTex) {
        drawTopFogVeil(fTex.getContext(), fti, W + 60, 236);
        fTex.refresh();
      }
    }

    this.bgImg = this.add.image(W * 0.5, H * 0.5, `bg-baked-${this.spec.ti}`).setDepth(0);
    this.rebuildFgProps(this.spec.ti);
    const initFogKey = `fog-veil-${this.spec.ti === 6 ? 1 : this.spec.ti >= 4 ? 0 : this.spec.ti}`;
    this.fogVeil1 = this.add
      .image(W * 0.5, 0, initFogKey)
      .setOrigin(0.5, 0)
      .setDepth(14.4)
      .setAlpha(0.88)
      .setVisible(this.spec.ti !== 4 && this.spec.ti !== 5 && this.spec.ti !== 6 && this.spec.ti !== 7);
    this.fogVeil2 = this.add
      .image(W * 0.5, -6, initFogKey)
      .setOrigin(0.5, 0)
      .setDepth(14.5)
      .setAlpha(0.58)
      .setFlipX(true)
      .setVisible(this.spec.ti !== 4 && this.spec.ti !== 5 && this.spec.ti !== 6 && this.spec.ti !== 7);
    this.windGfx = this.add.graphics().setDepth(2);
    this.bossFxFloorGfx = this.add.graphics().setDepth(8.5);
    this.bossFxAirGfx = this.add.graphics().setDepth(19.5);
    this.snipeLockText = this.add
      .text(0, 0, '💣 LOCK ON!', { fontSize: '13px', color: '#fbbf24', fontStyle: 'bold', stroke: '#450a0a', strokeThickness: 3 })
      .setOrigin(0.5, 1)
      .setDepth(19.8)
      .setVisible(false);
    const wKey = hasCustomAsset('vfx-wind-tail') ? 'vfx-wind-tail' : 'unit-blue';
    this.windSpr = this.add
      .image(-100, -100, wKey)
      .setOrigin(0.5, 0.5)
      .setDepth(2.6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.windLabel = this.add
      .text(-100, -100, '', {
        fontFamily: FONT,
        fontSize: '9.5px',
        fontStyle: 'bold',
        align: 'center',
        color: '#e0f2fe',
        stroke: '#090d16',
        strokeThickness: 3,
        backgroundColor: 'rgba(9,13,22,0.84)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(19.2)
      .setVisible(false);
    this.windSpr2 = this.add
      .image(-100, -100, wKey)
      .setOrigin(0.5, 0.5)
      .setDepth(2.6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.windLabel2 = this.add
      .text(-100, -100, '', {
        fontFamily: FONT,
        fontSize: '9.5px',
        fontStyle: 'bold',
        align: 'center',
        color: '#fecdd3',
        stroke: '#090d16',
        strokeThickness: 3,
        backgroundColor: 'rgba(9,13,22,0.84)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(19.2)
      .setVisible(false);
    this.gateSwapChips = [];
    for (let gi = 0; gi < 3; gi++) {
      this.gateSwapChips.push(
        this.add
          .text(-100, -100, '', {
            fontFamily: FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            align: 'center',
            color: '#fdf4ff',
            stroke: '#090d16',
            strokeThickness: 3.5,
            backgroundColor: 'rgba(88,28,135,0.9)',
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(18.6)
          .setVisible(false),
      );
    }

    const uTex = this.textures.createCanvas('underlay', W, H);
    const oTex = this.textures.createCanvas('overlay', W, H);
    const cTex = this.textures.createCanvas('castle-layer', W, 240);
    const canTex = this.textures.createCanvas('cannon-spr', 96, 112);
    if (!uTex || !oTex || !cTex || !canTex) return;
    this.underlayTex = uTex;
    this.overlayTex = oTex;
    this.castleTex = cTex;
    this.cannonTex = canTex;

    this.add.image(W * 0.5, H * 0.5, 'underlay').setDepth(5);
    this.propLeftImg = this.add.image(-100, -100, 'unit-blue').setOrigin(0.5, 0.5).setDepth(4.5).setVisible(false);
    this.propCenterImg = this.add.image(-100, -100, 'unit-blue').setOrigin(0.5, 0.5).setDepth(4.5).setVisible(false);
    this.propRightImg = this.add.image(-100, -100, 'unit-blue').setOrigin(0.5, 0.5).setDepth(4.5).setVisible(false);
    this.boulderImgs = [
      this.add.image(-100, -100, 'unit-blue').setOrigin(0.5, 0.5).setDepth(4.8).setVisible(false),
      this.add.image(-100, -100, 'unit-blue').setOrigin(0.5, 0.5).setDepth(4.8).setVisible(false),
    ];
    this.castleImg = this.add.image(W * 0.5, 120, 'castle-layer').setDepth(3).setVisible(this.spec.ti === 4);
    const thronePt = projectPoint(210, 148);
    const hasThrone = hasCustomAsset('prop-throne');
    this.throneImg = this.add
      .image(thronePt.x, thronePt.y, hasThrone ? 'prop-throne' : 'unit-blue')
      .setOrigin(0.5, 0.74)
      .setDepth(3.5)
      .setScale(hasThrone ? getAssetBaseScale(this, 'prop-throne') * thronePt.s : 1)
      .setVisible(this.spec.ti === 5 && hasThrone);
    const gbKey = hasCustomAsset('actor-goblin') ? 'actor-goblin' : 'unit-blue';
    this.goblinSpr = this.add.image(-100, -100, gbKey).setOrigin(0.5, 0.78).setDepth(12.2).setVisible(false);
    this.movingBannerGfx = this.add.graphics().setDepth(18.2);
    const mbKey = hasCustomAsset('banner-moving') ? 'banner-moving' : 'unit-blue';
    this.movingBannerSpr = this.add.image(-100, -100, mbKey).setOrigin(0.5, 0.5).setDepth(18.3).setVisible(false);
    this.movingBannerTxt = this.add
      .text(-100, -100, '✨ x2', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(18.4)
      .setVisible(false);
    this.gatesImg = this.add.image(W * 0.5, H * 0.5, this.ensureGatesTexture(this.spec.ti, this.spec.neck)).setDepth(18);
    this.aimGfx = this.add.graphics().setDepth(19);
    this.overlayImg = this.add.image(W * 0.5, H * 0.5, 'overlay').setDepth(20).setVisible(false);
    this.cannonImg = this.add.image(W * 0.5, CAN_Y, 'cannon-spr').setOrigin(0.5, 66 / 112).setDepth(22);

    for (let i = 0; i < INIT_SPR_POOL; i++) {
      this.redPool.push(this.add.image(-50, -50, 'unit-red').setOrigin(0.5, 0.82).setDepth(10).setVisible(false));
      this.bluePool.push(this.add.image(-50, -50, 'unit-blue').setOrigin(0.5, 0.82).setDepth(10).setVisible(false));
    }
    for (let i = 0; i < 24; i++) {
      this.actorPool.push(this.add.image(-50, -50, 'unit-red').setOrigin(0.5, 0.78).setVisible(false));
    }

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

    this.ready = true;
    if (this.mode === 'PLAYING') {
      this.setupBattle(this.activeStage, false);
    } else {
      this.startDemo(this.activeStage);
    }
  }

  public startDemo(stage: number): void {
    this.activeStage = stage;
    this.mode = 'DEMO';
    this.paused = false;
    this.dragging = false;
    this.keys = {};
    this.setupBattle(stage, true);
  }

  public startBattle(stage: number): void {
    this.activeStage = stage;
    this.mode = 'PLAYING';
    this.paused = false;
    this.dragging = false;
    this.keys = {};
    this.setupBattle(stage, false);
    sfx.setBgmDucked(false);
    sfx.setBgmTrack(
      this.spec.isSiege || this.spec.isRaid || this.spec.isHeroStage || this.spec.isGolemStage ? 'boss' : 'battle',
    );
  }

  public setPaused(p: boolean): void {
    if (this.mode !== 'PLAYING') {
      this.paused = false;
      sfx.setBgmDucked(false);
      return;
    }
    if (this.draftPaused || this.briefingPaused || this.revivePaused) return;
    this.paused = p;
    sfx.setBgmDucked(this.paused);
    if (p) {
      this.cancelSnipeAim();
      this.snipeHold = false;
      this.dragging = false;
      this.keys = {};
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public confirmBriefing(): void {
    this.briefingPaused = false;
    if (this.mode === 'PLAYING' && this.draftTimes.length > 0 && this.draftsOffered === 0) {
      this.triggerCardDraft(this.spec);
    }
  }

  private devGodMode = false;

  public setSpeed(mult: number): void {
    this.speedMult = mult > 1.2 ? 1.5 : 1;
  }

  public getSpeed(): number {
    return this.speedMult;
  }

  public setDevGodMode(on: boolean): void {
    this.devGodMode = on;
  }

  public getDevGodMode(): boolean {
    return this.devGodMode;
  }

  public devForceWin(): void {
    if (this.mode === 'PLAYING') {
      this.finishBattle(true);
    }
  }

  public devTriggerCardDraft(): void {
    if (this.mode === 'PLAYING' && !this.draftPaused) {
      this.triggerCardDraft(this.spec);
    }
  }

  public devSpawnWaveBoss(): void {
    if (this.mode === 'PLAYING') {
      this.spawnOverlordBoss(this.spec);
    }
  }

  private hasSyn(k: SynergyKey): boolean {
    return this.activeSynergies.includes(k);
  }

  private hasMut(k: MutatorKey): boolean {
    return this.activeMutators.includes(k);
  }

  private effCdMult(): number {
    return this.cardCdMult * (this.hasMut('overdrive') ? 0.6 : 1);
  }

  private effGoldMult(): number {
    return this.cardGoldMult * (this.hasMut('gold_frenzy') ? 1.45 : 1) * this.mGold();
  }

  private skillStageMult(): number {
    return 1 + Math.max(0, this.spec.enemyHpMult - 1) * 0.45;
  }
  private mAtk(): number {
    return getMasteryMult(this.cb.getSave(), 'atk');
  }
  private mHp(): number {
    return getMasteryMult(this.cb.getSave(), 'hp');
  }
  private mGold(): number {
    return getMasteryMult(this.cb.getSave(), 'gold');
  }

  private triggerCardDraft(_sp: StageSpec): void {
    const cards = pickTacticalCards(this.activeCards, 3, this.synergyUnlocked, this.activeSynergies);
    if (cards.length === 0) return;
    this.draftsOffered++;
    this.offeredCards = cards;
    this.draftPaused = true;
    this.dragging = false;
    this.keys = {};
    let synergyHints: Partial<Record<CardKey, SynergyDef>> | undefined;
    if (this.synergyUnlocked) {
      for (let i = 0; i < cards.length; i++) {
        const match = getSynergyMatchFor(cards[i].id, this.activeCards, this.activeSynergies);
        if (match) {
          if (!synergyHints) synergyHints = {};
          synergyHints[cards[i].id] = match;
        }
      }
    }
    sfx.cardOffer();
    this.cb.onCardOffer?.(cards, synergyHints);
  }

  private spawnEquippedHero(sp: StageSpec, x: number, y: number, awk = false, popPrefix = ''): void {
    const s = this.cb.getSave();
    const hType: HeroKey = s.equippedHero ?? 'paladin';
    if (hType === 'lancer') {
      const lSt = getLancerStats(s.heroLv?.lancer ?? 1);
      const hHp = Math.round((awk ? sp.heroAwkHp : sp.heroHp) * lSt.hpMult * this.cardHeroHpMult * this.mHp());
      this.heroes.push({
        x,
        y,
        hp: hHp,
        max: hHp,
        awk,
        heroType: 'lancer',
        furyTimer: 0,
        lancerState: 'fight',
        lancerChargeCd: 0.35,
        lancerHitIds: new Set<number>(),
        cd: 0.35,
        sw: 0,
        auraT: 0,
        dead: false,
      });
      const lDef = HERO_MAP.lancer;
      this.addPop(x, y - 20, `${lDef.icon} ${popPrefix}${lDef.name} · HP ${hHp}!`, '#6ee7b7');
      return;
    }
    const hSt = getHeroStats(hType, s.heroLv?.[hType] ?? 1);
    const hHp =
      awk && hType === 'bannerman'
        ? Math.round(sp.heroHp * (hSt.hpMult + 0.21) * this.cardHeroHpMult * this.mHp())
        : Math.round((awk ? sp.heroAwkHp : sp.heroHp) * hSt.hpMult * this.cardHeroHpMult * this.mHp());
    this.heroes.push({
      x,
      y,
      hp: hHp,
      max: hHp,
      awk,
      heroType: hType,
      cloneCd: hType === 'bannerman' ? 0.4 : 0,
      cd: 0.35,
      sw: 0,
      auraT: 0,
      dead: false,
    });
    const def = HERO_MAP[hType] ?? HERO_MAP.paladin;
    this.addPop(x, y - 20, `${def.icon} ${popPrefix}${def.name} · HP ${hHp}!`, '#fde047');
  }

  private getLancerLv(sp: StageSpec): number {
    const s = this.cb.getSave();
    if (!sp.isHeroStage) return s.heroLv?.lancer ?? 1;
    return (s.heroes ?? []).includes('lancer') ? Math.max(s.heroLv?.lancer ?? 1, getAvgHeroLv(s)) : getAvgHeroLv(s);
  }

  // 🔱 Frontline lower area (divider/rope zone): Lancer moves safely along the same open lane as the Paladin, clamped to rope/dividers
  private moveLancerTransit(hr: HeroUnit, ti: number, dt: number, spdMult: number, holdFront: boolean): void {
    const oldX = hr.x;
    const isFourH = ti === 3 || ti === 4 || ti === 5;
    const laneX = this.getOpenHeroLaneX(ti);
    const hitC =
      this.cRope > 0 &&
      (isFourH ? hr.x >= DIV4_2 - 8 && hr.x <= DIV4_3 + 8 : hr.x >= DIV_L - 8 && hr.x <= DIV_R + 8) &&
      hr.y <= ROPE_Y + 16 &&
      hr.y >= ROPE_Y - 18;
    const hitL = !isFourH && this.lRope > 0 && hr.x < DIV_L + 8 && hr.y <= ROPE_Y + 16 && hr.y >= ROPE_Y - 18;
    const targetX =
      hr.y > DIV_BOT || hitC || hitL
        ? laneX
        : isFourH
          ? hr.x < DIV4_2
            ? 171.5
            : 248.5
          : hr.x < DIV_L
            ? 104
            : hr.x > DIV_R
              ? 316
              : 210;
    const maxDx = 52 * spdMult * dt;
    const rawDx = (targetX - hr.x) * dt * (hr.y > DIV_BOT ? 5.2 : 3.2);
    hr.x += Math.max(-maxDx, Math.min(maxDx, rawDx));
    if (hitC || hitL) {
      hr.y = Math.min(CAN_Y - 16, hr.y + 42 * dt);
    } else if (!holdFront) {
      const needsAlign = hr.y > DIV_BOT && hr.y < DIV_BOT + 18 && Math.abs(hr.x - laneX) > 22;
      if (!needsAlign) hr.y -= 46.2 * spdMult * dt;
    }
    if (
      this.cRope > 0 &&
      (isFourH ? hr.x >= DIV4_2 - 6 && hr.x <= DIV4_3 + 6 : hr.x >= DIV_L - 6 && hr.x <= DIV_R + 6) &&
      hr.y < ROPE_Y + 12 &&
      hr.y >= ROPE_Y - 26
    ) {
      hr.y = ROPE_Y + 12;
    }
    if (!isFourH && this.lRope > 0 && hr.x < DIV_L + 6 && hr.y < ROPE_Y + 12 && hr.y >= ROPE_Y - 26) {
      hr.y = ROPE_Y + 12;
    }
    this.clampLancerNormal(hr, oldX, ti, CAN_Y - 16);
  }

  private clampLancerNormal(hr: HeroUnit, oldX: number, ti: number, maxY: number): void {
    const isFourH = ti === 3 || ti === 4 || ti === 5;
    const wbH = wallBounds(ti, hr.y);
    let minHX = wbH[0] + HERO_BODY_RAD + 1;
    let maxHX = ti === 2 && hr.y >= SEAL_TOP + 4 ? DIV_R - HERO_BODY_RAD + 2 : wbH[1] - HERO_BODY_RAD - 1;
    if (hr.y >= DIV_TOP && hr.y <= DIV_BOT) {
      if (isFourH) {
        if (hr.x < DIV4_2) {
          minHX = DIV4_1 + 10;
          maxHX = DIV4_2 - 10;
        } else {
          minHX = DIV4_2 + 10;
          maxHX = DIV4_3 - 10;
        }
      } else if (hr.x < DIV_L) {
        minHX = Math.max(minHX, 58 + HERO_BODY_RAD * 0.7);
        maxHX = DIV_L - 12;
      } else if (hr.x <= DIV_R) {
        minHX = DIV_L + 12;
        maxHX = DIV_R - 12;
      }
    }
    hr.x = Math.max(minHX, Math.min(Math.max(minHX, maxHX), hr.x));
    this.enforceDividerWalls(oldX, hr, ti, 14);
    const minY = Math.max(HERO_MIN_Y, ti === 4 ? SIEGE_GATE_Y + 10 : 146);
    hr.y = Math.max(minY, Math.min(maxY, hr.y));
  }

  private pickLancerChargeTarget(x: number, y: number): { x: number; y: number } {
    let bestX = x;
    let bestY = 185;
    let bestScore = -1e9;
    for (let i = 0; i < this.red.length; i++) {
      const r = this.red[i];
      if (r.dead) continue;
      const dist = Math.hypot(r.x - x, r.y - y);
      const pri = (r.isBoss ? 140 : r.isElite ? 85 : 25) + r.y * 0.45 - dist * 0.25;
      if (pri > bestScore) {
        bestScore = pri;
        bestX = r.x;
        bestY = Math.max(150, Math.min(HERO_WALL_Y - 22, r.y));
      }
    }
    if (!this.spec.isHeroStage) {
      const minY = Math.max(HERO_MIN_Y, this.spec.ti === 4 ? SIEGE_GATE_Y + 10 : 146);
      bestY = Math.max(minY, Math.min(DIV_TOP - 8, bestY));
    }
    return { x: bestX, y: bestY };
  }

  private triggerHeroExplode(ex: number, ey: number, demo: boolean): void {
    if (!this.spec.isHeroStage || demo || this.cardExplodeChance <= 0 || Math.random() >= this.cardExplodeChance) {
      return;
    }
    const sp = this.spec;
    const sv = this.cb.getSave();
    const heCanSt = getCannonStats(sv.equippedCannon, sv.cannonLv?.[sv.equippedCannon] ?? 1);
    const baseUnitPower = getSoldierHp(sv.soldierHpLv) * heCanSt.hpMult;
    const isFirestorm = this.hasSyn('firestorm');
    const rad = isFirestorm ? 38 : 26;
    const exDmg = isFirestorm
      ? Math.max(2, Math.round(baseUnitPower * 0.7)) * this.mAtk()
      : Math.max(1, Math.round(baseUnitPower * 0.4)) * this.mAtk();
    const rad2 = rad * rad;
    let kills = 0;
    for (let i = 0; i < this.red.length; i++) {
      const er = this.red[i];
      if (er.dead) continue;
      const dx = er.x - ex;
      const dy = er.y - ey;
      if (dx * dx + dy * dy <= rad2) {
        er.hp -= exDmg;
        if (er.hp <= 0) {
          er.dead = true;
          kills++;
          if (er.isBoss || er.isElite) this.awardSpecialKill(er, demo, 'Blast ');
        }
      }
    }
    if (kills > 0) {
      this.kills += kills;
      this.goldAcc += kills * sp.goldPerKill * this.effGoldMult();
    }
    if (this.rings.length < 36) {
      this.rings.push({ x: ex, y: ey, r: 5, max: rad + 2, col: '#f97316' });
    }
  }

  private spawnArenaHero(sp: StageSpec, hType: UnitHeroType, x: number, y: number, awk = false, popPrefix = ''): void {
    const s = this.cb.getSave();
    const demo = this.mode !== 'PLAYING';
    let livingCnt = 0;
    for (let i = 0; i < this.heroes.length; i++) {
      if (!this.heroes[i].dead) livingCnt++;
    }
    const classLabel =
      hType === 'lancer'
        ? '🔱 Gale Lancer'
        : hType === 'archmage'
          ? '⚡ Storm Archmage'
          : hType === 'bannerman'
            ? '🚩 Royal Bannerman'
            : '🛡️ Royal Paladin';

    if (sp.isHeroStage && livingCnt >= MAX_ARENA_HEROES) {
      let targets = this.heroes.filter((h) => !h.dead && (h.heroType ?? 'paladin') === hType);
      if (targets.length === 0) targets = this.heroes.filter((h) => !h.dead);
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        t.hp = Math.min(t.max, t.hp + Math.round(t.max * 0.22));
        t.furyTimer = Math.max(t.furyTimer ?? 0, 3.2);
      }
      if (this.rings.length < 36) {
        this.rings.push({ x, y, r: 10, max: 62, col: '#fde047' });
        this.rings.push({ x, y, r: 6, max: 44, col: '#34d399' });
      }
      this.addPop(x, y - 22, `🔥 ${classLabel}: FULL HEAL + 3.2s FRENZY!`, '#fde047');
      if (!demo) sfx.bannerRally();
      return;
    }

    const baseHp = awk ? sp.heroAwkHp : sp.heroHp;
    let hHp: number;
    if (hType === 'lancer') {
      const lSt = getLancerStats(this.getLancerLv(sp));
      hHp = Math.round(baseHp * lSt.hpMult * this.cardHeroHpMult * this.mHp());
      const tgt = this.pickLancerChargeTarget(x, y);
      this.heroes.push({
        x,
        y,
        hp: hHp,
        max: hHp,
        awk,
        heroType: 'lancer',
        furyTimer: 0,
        lancerState: 'charge',
        lancerChargeCd: 0,
        lancerTx: tgt.x,
        lancerTy: tgt.y,
        lancerHitIds: new Set<number>(),
        cd: 0.35,
        sw: 0,
        auraT: 0,
        dead: false,
      });
    } else {
      const owned = (s.heroes ?? ['paladin']).includes(hType);
      const lv = owned ? (s.heroLv?.[hType] ?? 1) : 1;
      const hSt = getHeroStats(hType, lv);
      hHp =
        awk && hType === 'bannerman'
          ? Math.round(sp.heroHp * (hSt.hpMult + 0.21) * this.cardHeroHpMult * this.mHp())
          : Math.round(baseHp * hSt.hpMult * this.cardHeroHpMult * this.mHp());
      this.heroes.push({
        x,
        y,
        hp: hHp,
        max: hHp,
        awk,
        heroType: hType,
        furyTimer: 0,
        cloneCd: hType === 'bannerman' ? 0.4 : 0,
        cd: 0.35,
        sw: 0,
        auraT: 0,
        dead: false,
      });
    }
    if (this.rings.length < 36) {
      this.rings.push({
        x,
        y,
        r: 8,
        max: 42,
        col: hType === 'lancer' ? '#34d399' : hType === 'archmage' ? '#38bdf8' : '#fde047',
      });
    }
    this.addPop(x, y - 20, `${popPrefix}${classLabel} · HP ${hHp}!`, hType === 'lancer' ? '#6ee7b7' : '#fde047');
    if (!demo) sfx.heroSpawn();
  }

  public applyCard(slotIdx: number): TacticalCardDef | null {
    const card = this.offeredCards[slotIdx];
    this.offeredCards = [];
    this.draftPaused = false;
    if (!card) return null;
    this.activeCards.push(card.id);
    const sp = this.spec;
    switch (card.id) {
      case 'explosive':
        this.cardExplodeChance = Math.min(0.6, this.cardExplodeChance + 0.18);
        break;
      case 'rapid_fire':
        this.cardRateMult *= 1.15;
        break;
      case 'extra_volley':
        this.cardExtraMulti += 0.35;
        break;
      case 'prop_breaker':
        this.cardPropMult *= 1.3;
        this.cardCastleMult *= 1.15;
        break;
      case 'skill_haste':
        this.cardCdMult *= 0.8;
        this.skillCDs.freeze *= 0.65;
        this.skillCDs.poison *= 0.65;
        this.skillCDs.meteor *= 0.65;
        this.skillCDs.snipe *= 0.65;
        this.hudAcc = 1;
        break;
      case 'instant_hero': {
        if (sp.isHeroStage) {
          const s = this.cb.getSave();
          this.spawnArenaHero(sp, s.equippedHero ?? 'paladin', 210, HERO_WALL_Y - 14, false, 'Backup: ');
          this.addShake(3.8);
          break;
        }
        const hx = this.getOpenHeroLaneX(sp.ti);
        this.spawnEquippedHero(sp, hx, CAN_Y - 16, false, 'Backup: ');
        sfx.heroSpawn();
        this.addShake(3.8);
        break;
      }
      case 'instant_barrage':
        this.launchBomb(sp.bombDmg, sp.bombRadius, true);
        this.pendingBombs.push({ delay: 0.35, dmg: sp.bombDmg, radius: sp.bombRadius, triple: true, seq: 1 });
        this.pendingBombs.push({ delay: 0.7, dmg: sp.bombDmg, radius: sp.bombRadius, triple: true, seq: 2 });
        break;
      case 'chill_aura':
        this.cardEnemySlow = Math.min(0.45, this.cardEnemySlow + 0.12);
        break;
      case 'gold_rush':
        this.cardGoldMult *= 1.25;
        break;
      case 'swift_march':
        this.cardSpeedMult *= 1.15;
        this.cardHeroHpMult *= 1.2;
        for (let i = 0; i < this.heroes.length; i++) {
          const hr = this.heroes[i];
          if (!hr.dead) {
            hr.hp = Math.round(hr.hp * 1.2);
            hr.max = Math.round(hr.max * 1.2);
          }
        }
        for (let i = 0; i < this.rams.length; i++) {
          const rm = this.rams[i];
          if (!rm.dead) {
            rm.hp = Math.round(rm.hp * 1.2);
            rm.max = Math.round(rm.max * 1.2);
          }
        }
        break;
    }

    let evolved = false;
    if (this.synergyUnlocked) {
      const newSyns = findNewSynergies(this.activeCards, this.activeSynergies);
      for (let i = 0; i < newSyns.length; i++) {
        const syn = newSyns[i];
        this.activeSynergies.push(syn.id);
        evolved = true;
        switch (syn.id) {
          case 'firestorm':
            this.cardExplodeChance = Math.max(this.cardExplodeChance, 0.35);
            break;
          case 'absolute_zero':
            this.cardEnemySlow = Math.max(this.cardEnemySlow, 0.3);
            this.synFreezeTimer = 2.0;
            break;
          case 'orbital_strike':
            this.cardPropMult *= 1.2;
            this.cardCastleMult *= 1.2;
            this.synOrbitalTimer = 2.5;
            break;
          case 'golden_crusade': {
            if (sp.isHeroStage) {
              const s = this.cb.getSave();
              this.spawnArenaHero(sp, s.equippedHero ?? 'paladin', 210, HERO_WALL_Y - 14, true, 'Crusade: ');
            } else {
              const hx = this.getOpenHeroLaneX(sp.ti);
              this.spawnEquippedHero(sp, hx, CAN_Y - 16, true, 'Crusade: ');
              sfx.heroSpawn();
            }
            this.synHeroTimer = 20.0;
            break;
          }
          case 'cavalry':
            break;
        }
        sfx.synergyEvolve();
        this.cb.onBanner?.(`SYNERGY! ${syn.name}!`, syn.art);
        this.cb.onSynergy?.(syn);
      }
    }

    if (!evolved) {
      sfx.cardPick();
      this.cb.onBanner?.(`${card.name}!`, card.art);
    }
    return card;
  }

  public castSkill(slotIdx: number): boolean {
    if (this.mode !== 'PLAYING' || this.paused || this.draftPaused || this.briefingPaused || this.revivePaused) return false;
    const s = this.cb.getSave();
    const id = s.equippedSkills[slotIdx];
    if (!id || this.skillCDs[id] > 0 || (id === 'freeze' && this.freezeTimer > 0)) return false;
    if (id === 'snipe') {
      const tg = this.pickSmartSnipeTarget(false);
      return this.fireSnipeAt(slotIdx, tg.x, tg.y, false);
    }
    const def = SKILL_MAP[id];
    const sk = getSkillStats(id, s.skillLv[id] ?? 1);
    const sp = this.spec;
    if (id !== 'freeze') {
      this.skillCDs[id] = def.cd * this.effCdMult();
    }
    this.hudAcc = 1;

    if (id === 'freeze') {
      const evo = this.isSkillEvo('freeze');
      const fDur = sk.dur + (evo ? 0.65 : 0);
      const fDmg = sk.freezeDmg * (evo ? 2 : 1) * this.skillStageMult() * this.mAtk();
      this.freezeEvolved = evo;
      this.freezeTimer = fDur;
      let fKills = 0;
      for (let i = 0; i < this.red.length; i++) {
        const rr = this.red[i];
        if (rr.dead) continue;
        if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
          if (this.damageColossus(rr, fDmg, false)) return true;
        } else if (!rr.isBoss || rr.hp <= fDmg * this.vulnMult(rr)) {
          rr.hp -= fDmg * this.vulnMult(rr);
          if (rr.hp <= 0) {
            rr.dead = true;
            fKills++;
            this.awardSpecialKill(rr, false, 'Freeze ');
            this.triggerAcidRupture(rr, false);
          }
        }
      }
      if (fKills > 0) {
        this.kills += fKills;
        this.goldAcc += fKills * sp.goldPerKill * this.effGoldMult();
      }
      this.rings.push({ x: W * 0.5, y: NECK_Y - 60, r: 12, max: 170, col: '#38bdf8' });
      this.addPop(
        W * 0.5,
        NECK_Y - 70,
        fKills > 0 ? `${evo ? '🧊 ABSOLUTE ZERO!' : '❄️ FREEZE!'} ${fKills} KO` : evo ? '🧊 ABSOLUTE ZERO!' : '❄️ FREEZE!',
        '#7dd3fc',
      );
      sfx.skillFreeze();
      this.addShake(3.2);
      const durTxt = fDur.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
      this.cb.onBanner?.(
        evo
          ? `🧊 Absolute Zero! ${durTxt}s freeze · bomber fuses halted!`
          : `❄️ Frost Nova! Enemies frozen ${durTxt}s!`,
      );
      return true;
    }

    if (id === 'poison') {
      const evo = this.isSkillEvo('poison');
      const pRad = evo ? 86 : sk.poisonRadius;
      const pDur = evo ? 5.0 : sk.dur;
      const target = this.pickBombTarget(pRad);
      this.bombs.push({
        tx: target.x,
        ty: target.y,
        t: 0,
        dur: 0.4,
        dmg: sk.poisonTickDmg * this.skillStageMult(),
        radius: pRad,
        triple: false,
        poisonDur: pDur,
        poisonTickDmg: sk.poisonTickDmg * this.skillStageMult(),
        evolved: evo,
      });
      this.rings.push({ x: this.canX, y: CAN_Y - 12, r: 8, max: 54, col: evo ? '#a3e635' : '#4ade80' });
      this.addPop(this.canX, CAN_Y - 40, evo ? '☣️ ACID MIST!' : '☠️ VENOM!', '#bef264');
      sfx.skillPoison();
      this.addShake(2.4);
      const durTxt = pDur.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
      this.cb.onBanner?.(
        evo
          ? `☣️ Plague Acid Mist! ${durTxt}s · +20% dmg taken · toxic bursts!`
          : `☠️ Venom Cloud! ${durTxt}s of area poison!`,
      );
      return true;
    }

    const evo = this.isSkillEvo('meteor');
    const totalCount = sk.meteorCount + (evo ? 1 : 0);
    const cycle = Math.floor((s.stage - 1) / 5);
    const mDmg = Math.round((5 + cycle + sk.meteorBonusDmg) * this.skillStageMult());
    const mRad = sk.meteorRadius + (evo ? 10 : 0);
    this.launchBomb(mDmg, mRad, true, true, evo, evo && 0 >= totalCount - 2);
    for (let mi = 1; mi < totalCount; mi++) {
      this.pendingBombs.push({
        delay: 0.26 * mi,
        dmg: mDmg,
        radius: mRad,
        triple: true,
        seq: mi + 1,
        meteor: true,
        evolved: evo,
        spawnFireZone: evo && mi >= totalCount - 2,
      });
    }
    sfx.skillMeteor();
    this.addShake(5.0);
    this.cb.onBanner?.(
      evo ? `🌋 Cataclysm Shower ×${totalCount} · fire zones!` : `☄️ Meteor Storm ×${totalCount}!`,
    );
    return true;
  }

  public canStartSnipeDrag(slotIdx: number): boolean {
    if (this.mode !== 'PLAYING' || this.paused || this.draftPaused || this.briefingPaused || this.revivePaused) return false;
    return this.cb.getSave().equippedSkills[slotIdx] === 'snipe' && this.skillCDs.snipe <= 0;
  }

  public setSnipeHold(on: boolean): void {
    this.snipeHold = on;
    if (on) this.dragging = false;
  }

  public updateSnipeAim(clientX: number, clientY: number, isTouch: boolean): void {
    const canvas = this.game?.canvas;
    if (!canvas || this.mode !== 'PLAYING') return;
    const s = this.cb.getSave();
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    let sy = ((clientY - rect.top) / Math.max(1, rect.height)) * H;
    if (isTouch) sy -= 44;
    // invert perspective projection (screen -> world)
    let lo = 0;
    let hi = H;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      if (projectPoint(W * 0.5, mid).y < sy) lo = mid;
      else hi = mid;
    }
    const wy = (lo + hi) * 0.5;
    const wx = W * 0.5 + (sx - W * 0.5) / Math.max(0.3, projectPoint(W * 0.5, wy).s);
    this.snipeAimValid = wy < CAN_Y - 12;
    const sk = getSkillStats('snipe', s.skillLv.snipe ?? 1);
    let lock: RedUnit | null = null;
    if (this.snipeAimValid) {
      const lr = sk.snipeRadius + 18;
      let best = lr * lr;
      for (let i = 0; i < this.red.length; i++) {
        const rr = this.red[i];
        if (rr.dead || !rr.isBomber) continue;
        const d2 = (rr.x - wx) * (rr.x - wx) + (rr.y - wy) * (rr.y - wy);
        if (d2 <= best) {
          best = d2;
          lock = rr;
        }
      }
    }
    if (lock) {
      this.snipeAimX = lock.x;
      this.snipeAimY = lock.y;
      this.snipeLockedBomber = true;
    } else {
      this.snipeAimX = Math.max(24, Math.min(W - 24, wx));
      this.snipeAimY = this.snipeAimValid ? Math.max(96, Math.min(CAN_Y - 12, wy)) : Math.max(CAN_Y - 12, Math.min(H - 24, wy));
      this.snipeLockedBomber = false;
    }
    if (!this.snipeAimActive) {
      this.snipeAimActive = true;
      this.snipeSlowElapsed = 0;
      this.dragging = false;
    }
  }

  public isSnipeAimValid(): boolean {
    return this.snipeAimActive && this.snipeAimValid;
  }

  public getSnipeAimCoords(): { x: number; y: number } {
    return { x: this.snipeAimX, y: this.snipeAimY };
  }

  public cancelSnipeAim(): void {
    this.snipeAimActive = false;
    this.snipeAimSlot = -1;
    this.snipeAimValid = false;
    this.snipeLockedBomber = false;
    this.snipeSlowElapsed = 0;
    this.snipeLockText?.setVisible(false);
  }

  private pickSmartSnipeTarget(remainOnly: boolean): { x: number; y: number } {
    const hero = this.heroes[0];
    const hx = hero ? hero.x : this.canX;
    const hy = hero ? hero.y : CAN_Y;
    let best: RedUnit | null = null;
    let bd = Infinity;
    for (const rr of this.red) {
      if (rr.dead || !rr.isBomber) continue;
      const d = (rr.x - hx) ** 2 + (rr.y - hy) ** 2;
      if (d < bd) {
        bd = d;
        best = rr;
      }
    }
    if (best) return { x: best.x, y: best.y };
    if (!remainOnly) {
      for (const rr of this.red) {
        if (!rr.dead && rr.bossType === 'summoner') return { x: rr.x, y: rr.y };
      }
      let bb: BoulderPile | null = null;
      for (const bp of this.boulders) {
        if (bp.hp > 0 && (!bb || bp.wy > bb.wy)) bb = bp;
      }
      if (bb) return { x: bb.wx, y: bb.wy };
    }
    let hp = 0;
    for (const rr of this.red) {
      if (!rr.dead && (rr.isElite || rr.isBoss || rr.isMiniGolem) && rr.hp > hp) {
        hp = rr.hp;
        best = rr;
      }
    }
    if (best) return { x: best.x, y: best.y };
    let bestN = -1;
    let bx = W * 0.5;
    let by = 300;
    for (const a of this.red) {
      if (a.dead) continue;
      let n = 0;
      for (const o of this.red) {
        if (!o.dead && (o.x - a.x) ** 2 + (o.y - a.y) ** 2 < 3600) n++;
      }
      if (n > bestN) {
        bestN = n;
        bx = a.x;
        by = a.y;
      }
    }
    return { x: bx, y: Math.min(by, CAN_Y - 30) };
  }

  public fireSnipeAt(slotIdx: number, wx: number, wy: number, preciseDrag: boolean): boolean {
    if (!this.canStartSnipeDrag(slotIdx)) return false;
    const s = this.cb.getSave();
    const sk = getSkillStats('snipe', s.skillLv.snipe ?? 1);
    const evo = this.isSkillEvo('snipe');
    void this.snipeAimSlot;
    this.cancelSnipeAim();
    this.skillCDs.snipe = sk.snipeCd * this.effCdMult();
    this.hudAcc = 1;
    const stageScale = 1 + Math.max(0, this.activeStage - 10) * 0.05;
    const baseDmg = sk.snipeDmg * stageScale * (preciseDrag ? 1.15 : 1.0) * this.mAtk();
    const pctScale = preciseDrag ? 1.15 : 1.0;
    this.executeSnipeStrike(wx, wy, baseDmg, sk.snipeRadius, evo, pctScale);
    if (evo) this.pendingSnipes.push({ delay: 0.25, baseDmg: baseDmg * 0.6, radius: sk.snipeRadius, evolved: true, pctScale: pctScale * 0.6 });
    return true;
  }

  private executeSnipeStrike(wx: number, wy: number, baseDmg: number, radius: number, evo: boolean, pctScale = 1): void {
    const sp = this.spec;
    const sk = getSkillStats('snipe', this.cb.getSave().skillLv.snipe ?? 1);
    const r2 = radius * radius;
    let kills = 0;
    let bomberKills = 0;
    const killOne = (rr: RedUnit): void => {
      rr.dead = true;
      kills++;
      this.awardSpecialKill(rr, false, 'Snipe ');
      this.triggerAcidRupture(rr, false, false);
    };
    for (let i = 0; i < this.red.length; i++) {
      const rr = this.red[i];
      if (rr.dead) continue;
      const dx = rr.x - wx;
      const dy = rr.y - wy;
      if (dx * dx + dy * dy > r2) continue;
      const vm = this.vulnMult(rr);
      if (rr.isBomber) {
        rr.bomberFuse = 0;
        rr.slowTimer = Math.max(rr.slowTimer ?? 0, 1.5);
        rr.slowStrength = Math.max(rr.slowStrength ?? 0, 0.9);
        rr.hp -= (baseDmg * 4.5 + rr.maxHp * sk.snipeBomberPct * pctScale) * vm;
        if (rr.hp <= 0) {
          killOne(rr);
          bomberKills++;
          this.goldAcc += this.bomberBonusGold();
          this.addPop(rr.x, rr.y - 20, '🎯 BOMBER DEFUSED!', '#fde047');
        }
      } else if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
        this.damageColossus(rr, baseDmg * 1.2 + rr.maxHp * sk.snipeRaidPct * pctScale, false);
        if (this.mode === 'RESULT') return;
      } else if (rr.isBoss) {
        rr.hp -= (baseDmg * 1.2 + rr.maxHp * sk.snipeBossPct * pctScale) * (evo && rr.bossType === 'summoner' ? 1.5 : 1.0) * vm;
        if (rr.hp <= 0) killOne(rr);
      } else if (rr.isElite || rr.isMiniGolem) {
        rr.hp -= (baseDmg * 1.8 + rr.maxHp * sk.snipeElitePct * pctScale) * vm;
        rr.slowTimer = Math.max(rr.slowTimer ?? 0, 1.0);
        rr.slowStrength = Math.max(rr.slowStrength ?? 0, 0.75);
        if (rr.hp <= 0) killOne(rr);
      } else if (rr.isWerewolf) {
        rr.hp -= (baseDmg + rr.maxHp * sk.snipeWolfPct * pctScale) * vm;
        rr.slowTimer = Math.max(rr.slowTimer ?? 0, 0.8);
        rr.slowStrength = Math.max(rr.slowStrength ?? 0, 0.6);
        if (rr.hp <= 0) killOne(rr);
      } else {
        rr.hp -= baseDmg * vm;
        rr.slowTimer = Math.max(rr.slowTimer ?? 0, 0.8);
        rr.slowStrength = Math.max(rr.slowStrength ?? 0, 0.6);
        if (rr.hp <= 0) killOne(rr);
      }
    }
    if (kills > 0) {
      this.kills += kills;
      this.goldAcc += (kills + bomberKills) * sp.goldPerKill * this.effGoldMult();
    }
    for (let bi = this.boulders.length - 1; bi >= 0; bi--) {
      const bp = this.boulders[bi];
      if (bp.hp <= 0) continue;
      const dx = bp.wx - wx;
      const dy = bp.wy - wy;
      if (dx * dx + dy * dy > (radius + 16) * (radius + 16)) continue;
      bp.hp -= baseDmg * 1.8 * (evo ? 1.5 : 1) + bp.maxHp * sk.snipeBoulderPct * pctScale * (evo ? 1.5 : 1);
      this.underlayDirty = true;
      if (bp.hp <= 0) {
        this.addPop(bp.wx, bp.wy - 22, '🪨 RUBBLE SHATTERED!', '#fde047');
        swapPop(this.boulders, bi);
      }
    }
    if (bomberKills > 0 && evo) {
      this.skillCDs.snipe *= 0.65;
      this.hudAcc = 1;
      this.addPop(wx, wy - 36, '⚡ CD -35%!', '#67e8f9');
    }
    this.snipeBeams.push({ x: wx, y: wy, radius, t: 0, maxT: 0.22, evolved: evo });
    if (this.rings.length < 34) {
      this.rings.push({ x: wx, y: wy, r: 6, max: radius, col: evo ? '#a78bfa' : '#f43f5e' });
      this.rings.push({ x: wx, y: wy, r: 3, max: radius * 0.6, col: '#fde047' });
    }
    this.addShake(4.0);
    sfx.skillSnipe(evo);
  }

  private addShake(amount: number): void {
    if (this.mode !== 'PLAYING') return;
    this.shakeAmt = Math.min(8, Math.max(this.shakeAmt, amount));
  }

  private moveCannonClient(clientX: number): void {
    const canvas = this.game?.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    const canScale = projectPoint(W * 0.5, CAN_Y).s;
    const wx = W * 0.5 + (sx - W * 0.5) / Math.max(0.5, canScale);
    const prev = this.canX;
    this.canX = Math.max(66, Math.min(354, wx));
    this.wheelRot += (this.canX - prev) * 0.12;
    if (Math.abs(this.canX - prev) > 2) {
      this.cb.onPlayerMove?.();
    }
  }

  private createBlueSoldierTexture(key: string, variant: 'normal' | 'frost' | 'siege' = 'normal'): void {
    const tex = this.textures.createCanvas(key, 32, 42);
    if (!tex) return;
    drawBlueSoldier(tex.getContext(), variant);
    tex.refresh();
  }

  private createRedSoldierTexture(key: string, tier: 1 | 2 | 3 | 4): void {
    const tex = this.textures.createCanvas(key, 32, 42);
    if (!tex) return;
    drawRedSoldier(tex.getContext(), tier);
    tex.refresh();
  }

  private bakeBgTexture(ti: number): void {
    const tex = this.textures.createCanvas(`bg-baked-${ti}`, W, H);
    if (!tex) return;
    const srcTi = ti === 7 ? 3 : ti === 5 ? 2 : ti === 6 ? 1 : ti;
    const tileImg = getCustomImage(this, `tile-${srcTi}`);
    const backdropImg = getCustomImage(this, `bg-${srcTi}`);
    const envProps =
      ti === 0
        ? {
            wallSnow: getCustomImage(this, 'wall-snow'),
            decoSnowPine: getCustomImage(this, 'deco-snow-pine'),
            decoSnowRock: getCustomImage(this, 'deco-snow-rock'),
          }
        : undefined;
    const fullMapImg = ti >= 0 && ti <= 4 ? getCustomImage(this, `map-${ti}`) : null;
    const splitMap = ti >= 0 && ti <= 4;
    const fieldMapImg = splitMap ? getCustomImage(this, `field-${ti}`) : null;
    const outerMapImg = splitMap ? getCustomImage(this, `outer-${ti}`) : null;
    drawBgMap(
      tex.getContext(),
      ti,
      tileImg,
      backdropImg,
      hasCustomAsset('prop-throne'),
      envProps,
      fullMapImg,
      fieldMapImg,
      outerMapImg,
      this.collectFieldDecos(ti),
    );
    tex.refresh();
  }

  /** Theme outer-field decoration images for the split battlefield (keys match FIELD_DECO_LAYOUTS kinds). */
  private collectFieldDecos(ti: number): Record<string, HTMLImageElement | null> | undefined {
    if (ti === 0) {
      return {
        pineCluster: getCustomImage(this, 'deco-snow-pine-cluster'),
        pine: getCustomImage(this, 'deco-snow-pine'),
        pineSingle: getCustomImage(this, 'deco-snow-pine-single'),
        rock: getCustomImage(this, 'deco-snow-rock'),
      };
    }
    if (ti === 1) {
      return {
        tall: getCustomImage(this, 'deco-citadel-tall'),
        cluster: getCustomImage(this, 'deco-citadel-cluster'),
        low: getCustomImage(this, 'deco-citadel-low'),
        brazier: getCustomImage(this, 'deco-citadel-brazier'),
      };
    }
    return undefined;
  }

  private rebuildFgProps(ti: number): void {
    for (const img of this.fgProps) img.destroy();
    this.fgProps = [];
    // Lane dividers per theme: bottom-anchored along the projected collision line, Y-sorted with soldiers
    const two = (key: string, width: number) => ({
      key,
      width,
      walls: [
        { x: DIV_L, topY: DIV_TOP, botY: DIV_BOT },
        { x: DIV_R, topY: SEAL_TOP, botY: DIV_BOT },
      ],
    });
    const four = (key: string, width: number) => ({
      key,
      width,
      walls: [
        { x: DIV4_1, topY: SEAL_TOP, botY: DIV_BOT },
        { x: DIV4_2, topY: DIV_TOP, botY: DIV_BOT },
        { x: DIV4_3, topY: SEAL_TOP, botY: DIV_BOT },
      ],
    });
    const FG_WALLS: Record<number, { key: string; width: number; walls: Array<{ x: number; topY: number; botY: number }> }> = {
      0: {
        key: 'wall-snow',
        width: 16,
        walls: [
          { x: DIV_L, topY: DIV_TOP, botY: DIV_BOT },
          { x: DIV_R, topY: DIV_TOP, botY: DIV_BOT },
        ],
      },
      1: two('wall-citadel', 16),
      2: two('wall-abyss', 16),
      3: four('wall-volcano', 14),
      4: four('wall-castle', 14),
    };
    const cfg = FG_WALLS[ti];
    if (!cfg || !hasCustomAsset(cfg.key) || !this.textures.exists(cfg.key)) return;
    for (const wl of cfg.walls) {
      const pTop = projectPoint(wl.x, wl.topY);
      const pBot = projectPoint(wl.x, wl.botY);
      const len = Math.hypot(pBot.x - pTop.x, pBot.y - pTop.y) + 12;
      this.fgProps.push(
        this.add
          .image(pBot.x, pBot.y + 4, cfg.key)
          .setOrigin(0.5, 1)
          .setDisplaySize(cfg.width, len)
          .setRotation(Math.atan2(pBot.x - pTop.x, pBot.y - pTop.y) * -1)
          .setDepth(10 + ((wl.botY * 0.2) | 0) * 0.01 + 0.008),
      );
    }
  }

  private setupBattle(st: number, demo: boolean): void {
    const s = this.cb.getSave();
    this.snipeHold = false;
    const sp = getSpec(st, s.hard, s.upg.gold);
    this.spec = sp;
    if (this.ready) {
      this.bgImg.setTexture(`bg-baked-${sp.ti}`);
      this.rebuildFgProps(sp.ti);
      if (sp.ti === 4 || sp.ti === 5 || sp.ti === 6 || sp.ti === 7) {
        this.fogVeil1.setVisible(false);
        this.fogVeil2.setVisible(false);
      } else {
        const fKey = `fog-veil-${sp.ti === 6 ? 1 : sp.ti}`;
        this.fogVeil1.setTexture(fKey).setX(W * 0.5).setVisible(true);
        this.fogVeil2.setTexture(fKey).setX(W * 0.5).setVisible(true);
      }
      if (this.throneImg) {
        this.throneImg.setVisible(sp.ti === 5 && hasCustomAsset('prop-throne'));
      }
    }
    this.timeSec = 0;
    this.raidTimeoutLoss = false;
    this.raidGuardSide = -1;
    this.heroShrines = [sp.heroShrineLeft, sp.heroShrineMid, sp.heroShrineRight];
    this.heroShrineMax = [sp.heroShrineLeft, sp.heroShrineMid, sp.heroShrineRight];
    this.curSpawnRate = sp.baseRate;
    this.redSpawnSeq = 0;
    this.shotSeq = 0;
    this.bossCount = 0;
    this.bossKills = 0;
    this.heroBossStage = 0;
    this.nextBossSec =
      sp.isSiege || sp.isRaid || sp.isHeroStage || sp.isGolemStage
        ? 999999
        : Math.round(sp.duration * (sp.hasOverlord ? 0.64 : 0.7));
    this.overlordSec =
      !sp.isSiege && !sp.isRaid && !sp.isHeroStage && !sp.isGolemStage && sp.hasOverlord
        ? Math.max(sp.duration - 2.5, sp.duration * 0.9)
        : 999999;
    this.overlordSpawned = false;
    this.twinBossPendingType = null;
    this.twinBoss2Sec = 999999;
    this.twinBossKills = 0;
    this.activeMutators = demo ? [] : getStageMutators(st);
    this.gateSwapShift = 0;
    this.gateSwapTimer = 7.5;
    this.nextEliteSec =
      !sp.isRaid && !sp.isGolemStage && sp.eliteInterval > 0
        ? Math.max(4.5, sp.eliteInterval * 0.9 * (this.hasMut('overdrive') ? 0.8 : 1))
        : 999999;
    this.nextBomberSec = sp.bomberInterval > 0 ? Math.max(4.5, sp.bomberInterval * 0.7) : 999999;
    this.deepestRedY = 122;
    this.shakeAmt = 0;
    this.canX = demo ? 295 : 210;
    this.fireCD = 0;
    this.barrels = [0, 0, 0];
    this.cannonCritFlash = 0;
    this.blue = [];
    this.red = [];
    this.heroes = [];
    this.rams = [];
    this.boulders = [];
    this.golemBoulders = [];
    this.golemEnraged = false;
    this.revivePaused = false;
    this.reviveUsed = false;
    this.reviveReason = 'breach';
    this.castleVolleys = [];
    this.turOverchargeBudget = 1.2;
    this.voidOrbs = [];
    this.thunderStrikes = [];
    this.nextThunderSec = 4.5;
    this.thunderFlashAlpha = 0;
    this.hailTickAcc = 0;
    this.lightningArcs = [];
    if (this.bossFxFloorGfx) this.bossFxFloorGfx.clear();
    if (this.bossFxAirGfx) this.bossFxAirGfx.clear();
    this.rings = [];
    this.pops = [];
    this.tracers = [];
    this.bombs = [];
    this.pendingBombs = [];
    this.poisonClouds = [];
    this.fireZones = [];
    this.skillCDs = { freeze: 0, poison: 0, snipe: 0, meteor: 0 };
    this.cancelSnipeAim();
    this.snipeBeams = [];
    this.pendingSnipes = [];
    this.freezeTimer = 0;
    this.freezeEvolved = false;
    this.inAcidRupture = false;
    this.waveEliteCd = 0;
    this.gemPendingFired = false;
    this.draftPaused = false;
    this.briefingPaused = !demo;
    this.draftsOffered = 0;
    this.offeredCards = [];
    this.activeCards = [];
    this.synergyUnlocked = !demo && st >= 30;
    this.activeSynergies = [];
    this.synFreezeTimer = 5.0;
    this.synOrbitalTimer = 6.5;
    this.synHeroTimer = 16.0;
    this.cardRateMult = 1;
    this.cardExtraMulti = 0;
    this.cardPropMult = 1;
    this.cardCastleMult = 1;
    this.cardCdMult = 1;
    this.cardExplodeChance = 0;
    this.cardEnemySlow = 0;
    this.cardGoldMult = 1;
    this.cardSpeedMult = 1;
    this.cardHeroHpMult = 1;
    this.gimmicks = getStageGimmicks(st);
    this.movingBannerActive = this.gimmicks.movingBanner;
    this.cursedSlotIdx = 0;
    this.bannerPurifyMax = sp.cursedBannerHp;
    this.bannerPurifyHp = this.bannerPurifyMax;
    this.bannerPurifiedTimer = 0;
    this.cursedIdleTimer = 0;
    this.cursedStayTimer = 0;
    if (this.gimmicks.cursedBanner) {
      this.cursedBannerSpawned = false;
      this.cursedSpawnDelay = 2.5;
      this.bannerX = W * 0.5;
      this.bannerHalfW = 38;
    } else {
      this.cursedBannerSpawned = true;
      this.cursedSpawnDelay = 0;
      this.bannerX = W * 0.5;
      this.bannerHalfW = 38;
    }
    this.goblin = { active: false, x: 210, y: GOBLIN_Y, dir: 1, hp: 20, maxHp: 20, anim: 0, flash: 0 };
    this.nextGoblinSec = this.hasMut('gold_frenzy') ? 8 : 11;
    this.goblinSide = -1;
    this.goblinFeverTimer = 0;
    if (this.goblinSpr) this.goblinSpr.setVisible(false);
    this.wind = {
      active: false,
      slotIdx: 0,
      x1: DIV_L + 2,
      x2: DIV_R - 2,
      kind: 'tailwind',
      y1: NECK_Y + 6,
      y2: DIV_BOT,
      rem: 0,
      maxDur: 6.5,
    };
    this.wind2 = {
      active: false,
      slotIdx: 1,
      x1: DIV_L + 2,
      x2: DIV_R - 2,
      kind: 'headwind',
      y1: NECK_Y + 6,
      y2: DIV_BOT,
      rem: 0,
      maxDur: 5.5,
    };
    this.nextWindSec = 5.0;
    this.lastWindKind = null;
    this.windSameStreak = 0;
    if (this.windSpr) this.windSpr.setVisible(false);
    if (this.windLabel) this.windLabel.setVisible(false);
    if (this.windSpr2) this.windSpr2.setVisible(false);
    if (this.windLabel2) this.windLabel2.setVisible(false);
    for (let gi = 0; gi < this.gateSwapChips.length; gi++) {
      this.gateSwapChips[gi].setVisible(false);
    }
    this.boostTimer = 7;
    this.boostLaneIdx = 0;
    if (!demo && s.stage >= 10) {
      if (sp.isGolemStage) {
        this.draftTimes = this.synergyUnlocked ? [0, 13, 26, 38] : [0, 16, 32];
      } else if (sp.isRaid) {
        this.draftTimes = this.synergyUnlocked ? [0, 14, 27, 36] : [0, 14, 27];
      } else if (this.synergyUnlocked) {
        this.draftTimes = sp.isSiege
          ? [0, 13, 25, 36]
          : [0, sp.duration * 0.3, sp.duration * 0.56, sp.duration * 0.78];
      } else {
        this.draftTimes = sp.isSiege ? [0, 18, 34] : [0, sp.duration * 0.42, sp.duration * 0.72];
      }
    } else {
      this.draftTimes = [];
    }
    if (!demo) {
      this.cb.onMutatorsChange?.(this.activeMutators);
      this.cb.onBriefing?.({
        stage: st,
        hard: sp.hard,
        isSiege: sp.isSiege,
        isRaid: sp.isRaid,
        isHeroStage: sp.isHeroStage,
        isGolemStage: sp.isGolemStage,
        raidBossHp: sp.raidBossHp,
        golemBossHp: sp.golemBossHp,
        duration: sp.duration,
        castleMaxHp: sp.castleMaxHp,
        hasCards: this.draftTimes.length > 0,
        hasSynergy: this.synergyUnlocked,
        mutators: this.activeMutators,
        twinBossPair: sp.twinBossPair,
      });
    }
    this.spAcc = 0;
    this.lRope = sp.lHP;
    this.cRope = sp.cHP;
    this.turHP = sp.turHP;
    this.turMax = sp.turHP;
    this.turCD = 0.5;
    this.turShellCD = 0.8;
    this.shrine = sp.shrineMax;
    this.bombAHP = sp.bombAHp;
    this.bombAMax = sp.bombAHp;
    this.bombDHP = sp.bombDHp;
    this.bombDMax = sp.bombDHp;
    this.castleHP = sp.isSiege ? sp.castleMaxHp : 0;
    this.castleMaxHP = sp.isSiege ? sp.castleMaxHp : 0;
    this.castleFlash = 0;
    this.castleBossStage = 0;
    this.castleVolleyCD = 6.5;
    this.castleBossGuarded = false;
    this.catapultHP = sp.catapultHp;
    this.catapultMax = sp.catapultHp;
    this.ramCharge = sp.ramChargeMax;
    this.ramChargeMax = sp.ramChargeMax;
    this.ramSpawnCD = 0;
    this.lastUnderlayRamCnt = 0;
    this.ramFullWarnAt = -99;
    this.kills = 0;
    this.goldAcc = 0;
    this.goldPaid = 0;
    this.hudAcc = 1;
    this.underlayDirty = true;
    this.castleDirty = true;
    this.overlayFrame = 0;
    if (this.gatesImg) {
      this.gatesImg.setTexture(this.ensureGatesTexture(sp.ti, sp.neck));
    }
    if (this.castleImg) {
      this.castleImg.setVisible(sp.ti === 4);
    }

    if (sp.isRaid) {
      const colHp = sp.raidBossHp;
      this.red.push({
        x: 210,
        y: 205,
        prevY: 205,
        slot: 0,
        flank: 0,
        vx: 0,
        vy: 0,
        hp: colHp,
        maxHp: colHp,
        isBoss: true,
        bossType: 'colossus',
        bossPhase: 'idle',
        bossPhaseT: 4.5,
        animPhase: 0,
        dead: false,
      });
      this.rings.push({ x: 210, y: 205, r: 14, max: 82, col: '#a855f7' });
    } else if (sp.isGolemStage) {
      const golHp = sp.golemBossHp;
      this.red.push({
        x: 210,
        y: 198,
        prevY: 198,
        slot: 0,
        flank: 0,
        vx: 0,
        vy: 0,
        hp: golHp,
        maxHp: golHp,
        isBoss: true,
        bossType: 'golem',
        bossPhase: 'idle',
        bossPhaseT: 0,
        golemThrowCd: 7.0,
        golemStompCd: 5.5,
        golemSummonCd: 4.5,
        animPhase: 0,
        dead: false,
      });
      this.rings.push({ x: 210, y: 198, r: 16, max: 88, col: '#f97316' });
    }

    const vanDepth = sp.ti === 0 ? 150 : 125;
    for (let i = 0; i < sp.van; i++) {
      const ry =
        sp.isRaid || sp.isGolemStage
          ? 215 + Math.random() * 80
          : sp.ti === 4
            ? SIEGE_GATE_Y + 6 + Math.random() * 64
            : 146 + Math.random() * vanDepth;
      const wb = wallBounds(sp.ti, ry);
      const pad = RED_WALL_PAD + 4;
      const span = Math.max(8, wb[1] - wb[0] - pad * 2);
      this.red.push(this.createRedUnit(wb[0] + pad + Math.random() * span, ry, 1));
    }
  }

  private createRedUnit(x: number, y: number, hp: number): RedUnit {
    const seq = this.redSpawnSeq++ % 10;
    const flank = seq < 7 ? (seq % 2 === 0 ? -1 : 1) : 0;
    const scaledHp = this.hasMut('iron_front') ? hp * 1.25 : hp;
    const clampedHp = Math.max(1, Math.min(9999, Math.round(scaledHp)));
    return {
      x,
      y,
      prevY: y,
      slot: Math.random() * 1.4 - 0.7,
      flank,
      vx: 0,
      vy: 25.5,
      hp: clampedHp,
      maxHp: clampedHp,
      isWerewolf: clampedHp >= 100,
      animPhase: Math.random() * Math.PI * 2,
      dead: false,
    };
  }

  private redKillGold(rr: RedUnit): number {
    return this.spec.goldPerKill * this.effGoldMult() * (rr.isWerewolf ? 1.5 : 1);
  }

  private tryPlagueSplit(rr: RedUnit, suppressedByAoe: boolean): void {
    if (
      suppressedByAoe ||
      !this.hasMut('plague_split') ||
      rr.isBoss ||
      rr.splitChild ||
      rr.maxHp < 2 ||
      this.red.length >= MAX_RED_UNITS - 2 ||
      Math.random() >= 0.22
    ) {
      return;
    }
    const wb = wallBounds(this.spec.ti, rr.y);
    for (const dx of [-9, 9]) {
      const sx = Math.max(wb[0] + RED_WALL_PAD, Math.min(wb[1] - RED_WALL_PAD, rr.x + dx));
      this.red.push({
        x: sx,
        y: rr.y,
        prevY: rr.y,
        slot: Math.random() * 1.4 - 0.7,
        flank: dx < 0 ? -1 : 1,
        vx: 0,
        vy: 25.5,
        hp: 1,
        maxHp: 1,
        splitChild: true,
        animPhase: Math.random() * Math.PI * 2,
        dead: false,
      });
    }
    if (this.rings.length < 36) {
      this.rings.push({ x: rr.x, y: rr.y, r: 4, max: 18, col: '#f43f5e' });
    }
  }

  private addPop(x: number, y: number, txt: string, col: string): void {
    if (this.pops.length < 28) {
      this.pops.push({ x, y: Math.max(126, y), txt, col, t: 0.65 });
    }
  }

  private spawnBlue(
    x: number,
    y: number,
    lane: Lane,
    t1: boolean,
    nk: boolean,
    power = 1,
    variant: 'normal' | 'frost' | 'siege' = 'normal',
    bannerBuffed = false,
    eliteGuard = false,
    chargeCritReady = false,
  ): void {
    if (this.blue.length >= MAX_BLUE_UNITS) {
      for (let i = this.blue.length - 1; i >= 0 && i >= this.blue.length - 48; i--) {
        const u = this.blue[i];
        if (
          !u.dead &&
          u.originLane === lane &&
          (u.variant ?? 'normal') === variant &&
          u.power < 64 &&
          Math.abs(u.y - y) < 36
        ) {
          u.power = Math.min(64, u.power + power);
          if (bannerBuffed) u.bannerBuffed = true;
          if (eliteGuard) u.eliteGuard = true;
          if (chargeCritReady) u.chargeCritReady = true;
          return;
        }
      }
    }
    this.blue.push({
      x,
      y,
      prevY: y,
      originLane: lane,
      tier1Used: t1,
      neckUsed: nk,
      st: 0,
      spread: Math.random() * 2 - 1,
      animPhase: Math.random() * Math.PI * 2,
      power: Math.min(64, power),
      variant,
      bannerBuffed,
      eliteGuard,
      chargeCritReady,
      dead: false,
    });
  }

  private applyFrostHitChill(target: RedUnit, frostSt: CannonStats, aoeBudget: { left: number }): void {
    target.slowTimer = Math.max(target.slowTimer ?? 0, frostSt.frostDur);
    target.slowStrength = Math.max(target.slowStrength ?? 0, frostSt.frostSlow);
    if (aoeBudget.left > 0 && frostSt.frostHitRadius > 0) {
      aoeBudget.left--;
      const rad2 = frostSt.frostHitRadius * frostSt.frostHitRadius;
      const fcx = (target.x / CELL) | 0;
      const fcy = (target.y / CELL) | 0;
      for (let fdy = -3; fdy <= 3; fdy++) {
        const fny = fcy + fdy;
        if (fny < 0 || fny >= GH) continue;
        for (let fdx = -3; fdx <= 3; fdx++) {
          const fnx = fcx + fdx;
          if (fnx < 0 || fnx >= GW) continue;
          for (let fj = this.grid.hA[fny * GW + fnx]; fj !== -1; fj = this.grid.nA[fj]) {
            const fr = this.red[fj];
            if (!fr || fr.dead) continue;
            const sdx = fr.x - target.x;
            const sdy = fr.y - target.y;
            if (sdx * sdx + sdy * sdy <= rad2) {
              fr.slowTimer = Math.max(fr.slowTimer ?? 0, frostSt.frostDur);
              fr.slowStrength = Math.max(fr.slowStrength ?? 0, frostSt.frostSlow);
            }
          }
        }
      }
    }
  }

  private triggerFrostDeath(x: number, y: number, demo: boolean): void {
    const s = this.cb.getSave();
    const canSt = getCannonStats('frost', s.cannonLv?.frost ?? 1);
    const rad = canSt.frostRadius;
    const rad2 = rad * rad;
    const frostEx = Math.max(canSt.frostDmg, Math.round(getSoldierHp(s.soldierHpLv) * 0.35)) * this.mAtk();
    const fcx = (x / CELL) | 0;
    const fcy = (y / CELL) | 0;
    const sp = this.spec;
    for (let fdy = -4; fdy <= 4; fdy++) {
      const fny = fcy + fdy;
      if (fny < 0 || fny >= GH) continue;
      for (let fdx = -4; fdx <= 4; fdx++) {
        const fnx = fcx + fdx;
        if (fnx < 0 || fnx >= GW) continue;
        for (let fj = this.grid.hA[fny * GW + fnx]; fj !== -1; fj = this.grid.nA[fj]) {
          const fr = this.red[fj];
          if (!fr || fr.dead) continue;
          const sdx = fr.x - x;
          const sdy = fr.y - y;
          if (sdx * sdx + sdy * sdy <= rad2) {
            fr.slowTimer = Math.max(fr.slowTimer ?? 0, canSt.frostDur);
            fr.slowStrength = Math.max(fr.slowStrength ?? 0, canSt.frostSlow);
            if (canSt.frostDmgChance >= 1 || (canSt.frostDmgChance > 0 && Math.random() < canSt.frostDmgChance)) {
              if (fr.bossType === 'colossus' || fr.bossType === 'golem') {
                this.damageColossus(fr, frostEx, demo);
                if (this.mode === 'RESULT') return;
              } else {
                fr.hp -= frostEx;
                if (fr.hp <= 0) {
                  fr.dead = true;
                  this.kills++;
                  this.goldAcc += sp.goldPerKill * this.effGoldMult();
                  if (fr.isBoss || fr.isElite) {
                    this.awardSpecialKill(fr, demo, 'Frost ');
                  }
                }
              }
            }
          }
        }
      }
    }
    if (this.rings.length < 36 && Math.random() < 0.55) {
      this.rings.push({ x, y, r: 4, max: rad, col: '#38bdf8' });
    }
  }

  private spawnElite(sp: StageSpec): void {
    const hp = Math.max(1, Math.round(sp.eliteHp * (this.hasMut('iron_front') ? 1.25 : 1)));
    const isSiegeMap = sp.ti === 4;
    const ey = isSiegeMap ? SIEGE_GATE_Y + 6 : 134;
    const wb = wallBounds(sp.ti, ey);
    const pad = RED_WALL_PAD + 10;
    const span = Math.max(16, wb[1] - wb[0] - pad * 2);
    const ex = isSiegeMap ? W * 0.5 + (Math.random() - 0.5) * 44 : wb[0] + pad + Math.random() * span;
    this.red.push({
      x: ex,
      y: ey,
      prevY: ey,
      slot: 0,
      flank: 0,
      vx: 0,
      vy: 22.5,
      hp,
      maxHp: hp,
      isElite: true,
      cleaveCd: 0.9,
      cleaveSw: 0,
      animPhase: Math.random() * Math.PI * 2,
      dead: false,
    });
    if (this.rings.length < 36) {
      this.rings.push({ x: ex, y: ey, r: 8, max: 32, col: '#f43f5e' });
    }
    this.addPop(ex, ey + 16, `⚔️ ELITE! HP ${hp}`, '#fda4af');
  }

  private checkTwinBossClearBonus(rr: RedUnit, demo: boolean): void {
    if (demo || !rr.isTwinBoss) return;
    this.twinBossKills++;
    if (this.twinBossKills === 2) {
      const hMult = this.spec.hard ? 1.5 : 1;
      const twinBonus = Math.max(Math.round(60 * hMult), Math.round(this.spec.goldPerKill * this.effGoldMult() * 95));
      this.goldAcc += twinBonus;
      this.addPop(rr.x, rr.y - 36, `🏆 TWIN BOSS BONUS +${formatGold(twinBonus)} Gold!`, '#fde047');
      this.cb.onBanner?.(`🏆 Twin bosses slain! +${formatGold(twinBonus)} Gold bonus!`);
    }
  }

  private bomberBonusGold(): number {
    return Math.max(6, Math.round(this.spec.goldPerKill * this.effGoldMult() * 10));
  }

  private awardSpecialKill(rr: RedUnit, demo: boolean, prefix: string): void {
    const hMult = this.spec.hard ? 1.5 : 1;
    const unitGold = this.spec.goldPerKill * this.effGoldMult();
    if (rr.isBoss) {
      if (!demo) this.bossKills++;
      const heroBossMult = this.spec.isHeroStage ? 0.65 : 1.0;
      if (rr.bossType === 'behemoth') {
        const reward = Math.max(Math.round(36 * hMult * heroBossMult), Math.round(unitGold * 68));
        this.goldAcc += reward;
        this.addPop(rr.x, rr.y - 18, `🌋 ${prefix}Behemoth down! +${formatGold(reward)} Gold`, '#fdba74');
        if (!demo) {
          sfx.bossKill();
          this.addShake(6.8);
        }
        this.checkTwinBossClearBonus(rr, demo);
        return;
      }
      if (rr.bossType === 'summoner') {
        const reward = Math.max(Math.round(30 * hMult * heroBossMult), Math.round(unitGold * 55));
        this.goldAcc += reward;
        this.addPop(rr.x, rr.y - 18, `🔮 ${prefix}Summoner down! +${formatGold(reward)} Gold`, '#e9d5ff');
        let weakened = 0;
        for (let i = 0; i < this.red.length; i++) {
          const e = this.red[i];
          if (!e.dead && e.summonedByBoss) {
            e.hp = Math.max(1, Math.floor(e.hp * 0.7));
            e.slowTimer = Math.max(e.slowTimer ?? 0, 1.2);
            e.slowStrength = 0.85;
            weakened++;
          }
        }
        if (weakened > 0) {
          this.addPop(rr.x, rr.y + 8, '💥 SUMMON LINK BROKEN!', '#e9d5ff');
        }
        if (!demo) {
          sfx.bossKill();
          this.addShake(6.2);
        }
        this.checkTwinBossClearBonus(rr, demo);
        return;
      }
      const isOverlord = rr.bossType === 'overlord';
      const reward = Math.max(
        Math.round((isOverlord ? 30 : 15) * hMult * heroBossMult),
        Math.round(unitGold * (isOverlord ? 55 : 32)),
      );
      this.goldAcc += reward;
      this.addPop(
        rr.x,
        rr.y - 16,
        isOverlord ? `👑 ${prefix}Overlord down +${formatGold(reward)} Gold!` : `👑 ${prefix}Giant down +${formatGold(reward)} Gold!`,
        isOverlord ? '#e9d5ff' : '#fde047',
      );
      if (!demo) {
        sfx.bossKill();
        this.addShake(isOverlord ? 6.5 : 5.0);
      }
      this.checkTwinBossClearBonus(rr, demo);
      return;
    }
    if (rr.isElite) {
      const reward = Math.max(Math.round(8 * hMult), Math.round(unitGold * 14));
      this.goldAcc += reward;
      this.addPop(rr.x, rr.y - 14, `⚔️ ${prefix}Elite KO +${formatGold(reward)} Gold!`, '#fda4af');
      if (!demo) sfx.hit();
    }
  }

  private isSkillEvo(id: SkillKey): boolean {
    return Boolean(this.cb.getSave().skillEvo?.[id]);
  }

  private vulnMult(rr: RedUnit): number {
    return (rr.poisonVulnTimer ?? 0) > 0 ? 1.2 : 1.0;
  }

  private triggerAcidRupture(deadUnit: RedUnit, demo: boolean, inEvolvedCloud = false): void {
    if (this.inAcidRupture) return;
    if (!inEvolvedCloud && !((deadUnit.poisonVulnTimer ?? 0) > 0)) return;
    this.inAcidRupture = true;
    try {
      const r2 = 26 * 26;
      const aDmg = Math.max(2, Math.round(this.spec.enemyHpMult * 1.4));
      let aKills = 0;
      for (let i = 0; i < this.red.length; i++) {
        const nr = this.red[i];
        if (nr.dead) continue;
        const dx = nr.x - deadUnit.x;
        const dy = nr.y - deadUnit.y;
        if (dx * dx + dy * dy <= r2) {
          if (nr.bossType === 'colossus' || nr.bossType === 'golem') {
            this.damageColossus(nr, aDmg, demo);
            if (this.mode === 'RESULT') return;
          } else {
            nr.hp -= aDmg * this.vulnMult(nr) * this.mAtk();
            if (nr.hp <= 0) {
              nr.dead = true;
              aKills++;
              this.awardSpecialKill(nr, demo, 'Burst ');
            }
          }
        }
      }
      if (aKills > 0) {
        this.kills += aKills;
        this.goldAcc += aKills * this.spec.goldPerKill * this.effGoldMult();
      }
      if (this.rings.length < 36) {
        this.rings.push({ x: deadUnit.x, y: deadUnit.y, r: 4, max: 26, col: '#a3e635' });
      }
    } finally {
      this.inAcidRupture = false;
    }
  }

  private damageColossus(col: RedUnit, rawDmg: number, demo: boolean): boolean {
    if (col.bossType === 'golem') return this.damageGolem(col, rawDmg, demo);
    if (col.dead || rawDmg <= 0) return false;
    const weakMult = (col.bossPhase === 'recover' ? 1.5 : 1.0) * this.vulnMult(col);
    const effDmg = Math.min(col.hp, rawDmg * weakMult);
    col.hp = Math.max(0, col.hp - effDmg);
    if (!demo) {
      this.goldAcc += effDmg * this.spec.raidGoldRate * this.effGoldMult();
    }
    if (col.hp <= 0) {
      if (demo) {
        col.hp = col.maxHp;
        return false;
      }
      col.dead = true;
      this.kills++;
      this.bossKills++;
      for (let i = 0; i < this.red.length; i++) {
        this.red[i].dead = true;
      }
      const bonus = Math.max(
        Math.round(80 * (this.spec.hard ? 1.5 : 1)),
        Math.round(this.spec.goldPerKill * this.effGoldMult() * 140),
      );
      this.goldAcc += bonus;
      this.rings.push({ x: col.x, y: col.y, r: 14, max: 110, col: '#c084fc' });
      this.rings.push({ x: col.x, y: col.y, r: 8, max: 82, col: '#fde047' });
      this.rings.push({ x: col.x, y: col.y, r: 4, max: 56, col: '#f43f5e' });
      sfx.bossKill();
      this.addShake(8.5);
      this.addPop(col.x, col.y - 24, `👁️ COLOSSUS SLAIN! +${formatGold(bonus)} Gold`, '#fde047');
      this.finishBattle(true);
      return true;
    }
    return false;
  }

  private damageGolem(gol: RedUnit, rawDmg: number, demo: boolean): boolean {
    if (gol.dead || rawDmg <= 0) return false;
    const crackMult = (gol.bossPhase === 'crack' ? 1.35 : 1.0) * this.vulnMult(gol);
    const effDmg = Math.min(gol.hp, rawDmg * crackMult);
    gol.hp = Math.max(0, gol.hp - effDmg);
    if (!demo) {
      this.goldAcc += effDmg * this.spec.golemGoldRate * this.effGoldMult();
    }
    if (gol.hp <= 0) {
      if (demo) {
        gol.hp = gol.maxHp;
        return false;
      }
      gol.dead = true;
      this.kills++;
      this.bossKills++;
      for (let i = 0; i < this.red.length; i++) {
        this.red[i].dead = true;
      }
      const bonus = Math.max(
        Math.round(500 * (this.spec.hard ? 1.5 : 1)),
        Math.round(this.spec.goldPerKill * this.effGoldMult() * 260),
      );
      this.goldAcc += bonus;
      this.rings.push({ x: gol.x, y: gol.y, r: 16, max: 120, col: '#f97316' });
      this.rings.push({ x: gol.x, y: gol.y, r: 10, max: 90, col: '#fde047' });
      this.rings.push({ x: gol.x, y: gol.y, r: 5, max: 60, col: '#ef4444' });
      sfx.bossKill();
      this.addShake(9.5);
      this.addPop(gol.x, gol.y - 24, `🗿 GOLEM DOWN! +${formatGold(bonus)} Gold`, '#fde047');
      this.finishBattle(true);
      return true;
    }
    return false;
  }

  private propPowerScale(power: number): number {
    return 1 + Math.max(0, power - 1) * 0.45;
  }

  private hasLivingBoss(): boolean {
    for (let i = 0; i < this.red.length; i++) {
      const ru = this.red[i];
      if (!ru.dead && ru.isBoss) return true;
    }
    return false;
  }

  private damageCastle(dmg: number, hx: number, hy: number, demo: boolean, isSiegeEngine = false): number {
    if (!this.spec.isSiege || this.castleHP <= 0) return 0;
    const sv = this.cb.getSave();
    const canSt = getCannonStats(sv.equippedCannon, sv.cannonLv?.[sv.equippedCannon] ?? 1);
    let bannerCastleBonus = sv.equippedHero === 'bannerman' ? 0.15 : 0;
    for (let hi = 0; hi < this.heroes.length; hi++) {
      const hr = this.heroes[hi];
      if (!hr.dead && hr.heroType === 'bannerman') {
        bannerCastleBonus = Math.max(
          bannerCastleBonus,
          getHeroStats('bannerman', sv.heroLv?.bannerman ?? 1).propAuraBonus,
        );
        break;
      }
    }
    const rawMult =
      this.cardCastleMult *
      canSt.castleMult *
      (1 + bannerCastleBonus) *
      (this.hasMut('iron_front') ? 1.35 : 1);
    const effMult = isSiegeEngine ? Math.min(1.55, 1 + Math.max(0, rawMult - 1) * 0.3) : rawMult;
    const bossGuarded = this.hasLivingBoss();
    const guardMult = bossGuarded ? 0.75 : 1.0;
    const siegeAtkMult = isSiegeEngine ? Math.min(1.25, 1 + (this.mAtk() - 1) * 0.15) : this.mAtk();
    const effDmg = dmg * effMult * guardMult * siegeAtkMult;
    this.castleHP = Math.max(0, this.castleHP - effDmg);
    this.castleFlash = Math.min(1, this.castleFlash + 0.45);
    this.castleDirty = true;
    if (!demo) this.goldAcc += effDmg * this.spec.castleGoldRate * (this.spec.hard ? 1.5 : 1) * this.effGoldMult();
    if (this.rings.length < 36) {
      this.rings.push({ x: hx, y: hy, r: 4, max: 18, col: '#fde047' });
    }
    if (!demo) {
      const ratio = this.castleHP / Math.max(1, this.castleMaxHP);
      const twinPair = this.spec.twinBossPair;
      if (twinPair) {
        if (this.castleBossStage < 1 && ratio <= 0.65) {
          this.castleBossStage = 1;
          this.spawnBoss(this.spec);
        }
        if (this.castleBossStage < 2 && ratio <= 0.36) {
          this.castleBossStage = 2;
          this.spawnOverlordBoss(this.spec, twinPair[0], 0.72, true, false);
          this.twinBossPendingType = twinPair[1];
          this.twinBoss2Sec = this.timeSec + 4.5;
          sfx.twinBossWarn();
          this.addShake(6.5);
          this.cb.onBanner?.(`🔥 Twin bosses! [${FINAL_BOSS_NAME[twinPair[0]]} & ${FINAL_BOSS_NAME[twinPair[1]]}]`);
        }
        if (this.castleBossStage === 2 && ratio <= 0.22 && this.twinBossPendingType) {
          const t2 = this.twinBossPendingType;
          this.twinBossPendingType = null;
          this.twinBoss2Sec = 999999;
          this.castleBossStage = 3;
          this.spawnOverlordBoss(this.spec, t2, 0.72, true, true);
        }
      } else if (this.spec.hasOverlord) {
        if (this.castleBossStage < 1 && ratio <= 0.65) {
          this.castleBossStage = 1;
          this.spawnBoss(this.spec);
        }
        if (this.castleBossStage < 2 && ratio <= 0.3) {
          this.castleBossStage = 2;
          this.spawnOverlordBoss(this.spec);
        }
      } else if (this.castleBossStage < 1 && ratio <= 0.5) {
        this.castleBossStage = 1;
        this.spawnBoss(this.spec);
      }
    }
    if (this.castleHP <= 0) {
      if (demo) {
        this.castleHP = this.castleMaxHP;
        return Math.round(effDmg);
      }
      this.rings.push({ x: 210, y: SIEGE_GATE_Y + 4, r: 12, max: 96, col: '#fde047' });
      this.rings.push({ x: 170, y: SIEGE_GATE_Y + 8, r: 8, max: 72, col: '#f97316' });
      this.rings.push({ x: 250, y: SIEGE_GATE_Y + 8, r: 8, max: 72, col: '#ef4444' });
      this.addPop(210, SIEGE_GATE_Y + 4, '🏰 CASTLE DESTROYED!', '#fde047');
      this.addShake(8.0);
      sfx.artillery();
      this.finishBattle(true);
    }
    return Math.round(effDmg);
  }

  private spawnBoss(sp: StageSpec, forcedX?: number, forcedHp?: number): void {
    this.bossCount++;
    const hp = forcedHp ?? sp.bossHp;
    const isSiegeMap = sp.ti === 4;
    const by = isSiegeMap ? SIEGE_GATE_Y + 6 : 136;
    const wb = wallBounds(sp.ti, by);
    const bx = forcedX ?? (isSiegeMap ? W * 0.5 + (Math.random() - 0.5) * 44 : (wb[0] + wb[1]) * 0.5);
    this.red.push({
      x: bx,
      y: by,
      prevY: by,
      slot: 0,
      flank: 0,
      vx: 0,
      vy: 19,
      hp,
      maxHp: hp,
      isBoss: true,
      bossType: 'siege',
      animPhase: 0,
      dead: false,
    });
    this.rings.push({ x: bx, y: by, r: 10, max: 52, col: '#ef4444' });
    this.addPop(bx, by + 16, `👹 SIEGE GIANT HP ${hp}`, '#fca5a5');
    if (this.mode === 'PLAYING') {
      sfx.bossWarn();
      this.addShake(5.5);
      if (forcedX === undefined) {
        this.cb.onBanner?.('⚠️ WARNING! Siege Giant incoming!');
      }
    }
  }

  private spawnOverlordBoss(
    sp: StageSpec,
    forcedType?: FinalBossType,
    hpScale = 1,
    isTwin = false,
    isSecondTwin = false,
    forcedX?: number,
    forcedHp?: number,
  ): void {
    this.bossCount++;
    if (this.mode === 'PLAYING') sfx.setBgmTrack('boss');
    const bossType: FinalBossType = forcedType ?? sp.finalBossType;
    const isSiegeMap = sp.ti === 4;
    const by = isSiegeMap ? SIEGE_GATE_Y + 6 : 136;
    const wb = wallBounds(sp.ti, by);
    const bx = forcedX ?? (isSiegeMap ? W * 0.5 + (Math.random() - 0.5) * 44 : (wb[0] + wb[1]) * 0.5);

    if (bossType === 'behemoth') {
      const hp = forcedHp !== undefined ? forcedHp : Math.round(sp.overlordHp * 1.65 * hpScale);
      this.red.push({
        x: bx,
        y: by,
        prevY: by,
        slot: 0,
        flank: 0,
        vx: 0,
        vy: 12,
        hp,
        maxHp: hp,
        isBoss: true,
        isTwinBoss: isTwin,
        bossType: 'behemoth',
        bossPhase: 'walk',
        bossPhaseT: 0,
        bossSkillCD: 2.8,
        animPhase: 0,
        dead: false,
      });
      this.rings.push({ x: bx, y: by, r: 12, max: 72, col: '#f97316' });
      this.rings.push({ x: bx, y: by, r: 6, max: 48, col: '#fde047' });
      this.addPop(bx, by + 18, `🌋 BEHEMOTH HP ${hp}`, '#fdba74');
      if (this.mode === 'PLAYING') {
        if (!isTwin) {
          sfx.overlordWarn();
          this.addShake(5.5);
          if (forcedHp === undefined) {
            this.cb.onBanner?.('🌋 Lava Behemoth has arrived! Watch out for ground slams!');
          }
        } else if (isSecondTwin) {
          sfx.overlordWarn();
          this.addShake(5.5);
          this.cb.onBanner?.(`🔥 Second boss joins! ${FINAL_BOSS_NAME[bossType]}`);
        }
      }
      return;
    }

    if (bossType === 'summoner') {
      const hp = forcedHp !== undefined ? forcedHp : Math.round(sp.overlordHp * 1.4 * hpScale);
      this.red.push({
        x: bx,
        y: by,
        prevY: by,
        slot: 0,
        flank: 0,
        vx: 0,
        vy: 14.5,
        hp,
        maxHp: hp,
        isBoss: true,
        isTwinBoss: isTwin,
        bossType: 'summoner',
        bossPhase: 'walk',
        bossPhaseT: 0,
        bossSkillCD: sp.isHeroStage ? 2.4 : 1.6,
        bossCastCount: 0,
        animPhase: 0,
        dead: false,
      });
      this.rings.push({ x: bx, y: by, r: 12, max: 66, col: '#a855f7' });
      this.rings.push({ x: bx, y: by, r: 6, max: 44, col: '#f0abfc' });
      this.addPop(bx, by + 18, `🔮 SUMMONER HP ${hp}`, '#e9d5ff');
      if (this.mode === 'PLAYING') {
        if (!isTwin) {
          sfx.overlordWarn();
          this.addShake(4.2);
          if (forcedHp === undefined) {
            this.cb.onBanner?.('🔮 Void Summoner has arrived! Beware of elites hurled at the choke!');
          }
        } else if (isSecondTwin) {
          sfx.overlordWarn();
          this.addShake(4.2);
          this.cb.onBanner?.(`🔥 Second boss joins! ${FINAL_BOSS_NAME[bossType]}`);
        }
      }
      return;
    }

    const hp = forcedHp !== undefined ? forcedHp : Math.round(sp.overlordHp * hpScale);
    this.red.push({
      x: bx,
      y: by,
      prevY: by,
      slot: 0,
      flank: 0,
      vx: 0,
      vy: 16.5,
      hp,
      maxHp: hp,
      isBoss: true,
      isTwinBoss: isTwin,
      bossType: 'overlord',
      animPhase: 0,
      dead: false,
    });
    this.rings.push({ x: bx, y: by, r: 12, max: 66, col: '#c084fc' });
    this.rings.push({ x: bx, y: by, r: 6, max: 46, col: '#f43f5e' });
    this.addPop(bx, by + 18, `👑 OVERLORD HP ${hp}`, '#e9d5ff');
    if (this.mode === 'PLAYING') {
      if (!isTwin) {
        sfx.overlordWarn();
        this.addShake(7.0);
        if (forcedHp === undefined) {
          this.cb.onBanner?.('🔥 Final boss! The Abyss Overlord descends!');
        }
      } else if (isSecondTwin) {
        sfx.overlordWarn();
        this.addShake(6.0);
        this.cb.onBanner?.(`🔥 Second boss joins! ${FINAL_BOSS_NAME[bossType]}`);
      }
    }
  }

  private consumeShrineSoldier(b: BlueUnit, rDmg: number, sp: StageSpec): void {
    b.dead = true;
    this.underlayDirty = true;
    this.rings.push({ x: 316, y: PROP_Y - 8, r: 4, max: 18, col: '#93c5fd' });
    this.shrine = Math.max(0, this.shrine - rDmg);
    if (this.shrine <= 0) {
      this.shrine = sp.shrineMax;
      // Spawn aligned toward the open soldier route (LEFT if center rope is still up, else CENTER)
      const hx = this.cRope > 0 ? 116 : 210;
      this.spawnEquippedHero(sp, hx, CAN_Y - 16, false, '');
      if (this.mode === 'PLAYING') {
        sfx.heroSpawn();
        this.addShake(3.8);
      }
    }
  }

  private pickBombTarget(radius: number): { x: number; y: number } {
    if (this.red.length === 0) return { x: 210, y: Math.min(NECK_Y - 40, 260) };
    const r2 = radius * radius;
    const step = Math.max(1, Math.floor(this.red.length / 42));
    let bestX = 210;
    let bestY = 260;
    let bestScore = -1e9;
    for (let i = 0; i < this.red.length; i += step) {
      const cand = this.red[i];
      if (cand.dead) continue;
      let clusterVal = 0;
      for (let j = 0; j < this.red.length; j++) {
        const o = this.red[j];
        if (o.dead) continue;
        const dx = o.x - cand.x;
        const dy = o.y - cand.y;
        if (dx * dx + dy * dy <= r2) {
          clusterVal += o.bossType === 'colossus' || o.bossType === 'golem' ? 28 : o.isBoss ? 12 : o.isElite ? 7 : o.hp;
        }
      }
      // Slightly avoid stacking directly onto another in-flight bomb target
      let overlapPenalty = 0;
      for (let k = 0; k < this.bombs.length; k++) {
        const ob = this.bombs[k];
        const dx = ob.tx - cand.x;
        const dy = ob.ty - cand.y;
        if (dx * dx + dy * dy < radius * radius * 0.65) overlapPenalty += 10;
      }
      const urgency = Math.max(0, (cand.y - MAP_TOP) * 0.06);
      const score = clusterVal * 3 + urgency - overlapPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestX = cand.x;
        bestY = cand.y;
      }
    }
    return { x: bestX, y: Math.min(BREACH_Y - 12, bestY + 12) };
  }

  private launchBomb(
    dmg: number,
    radius: number,
    triple: boolean,
    meteor = false,
    evolved = false,
    spawnFireZone = false,
  ): void {
    const target = this.pickBombTarget(radius);
    this.bombs.push({
      tx: target.x,
      ty: target.y,
      t: 0,
      dur: meteor ? 0.38 : 0.44,
      dmg,
      radius,
      triple,
      meteor,
      evolved,
      spawnFireZone,
    });
    if (!meteor) {
      const srcX = this.spec.ti === 7 ? 274 : triple && this.spec.ti !== 5 ? 325.5 : 94.5;
      if (this.tracers.length < 18) {
        this.tracers.push({ x1: srcX, y1: PROP_Y - 16, x2: target.x, y2: target.y, t: 0.24, maxT: 0.24 });
      }
    }
  }

  private hitBombPropA(b: BlueUnit, rDmg: number, sp: StageSpec): void {
    b.dead = true;
    this.underlayDirty = true;
    this.rings.push({ x: 94.5, y: PROP_Y, r: 4, max: 16, col: '#fb923c' });
    this.bombAHP = Math.max(0, this.bombAHP - rDmg * this.propPowerScale(b.power));
    if (this.bombAHP <= 0) {
      // Infinite refill!
      this.bombAHP = sp.bombAHp;
      this.bombAMax = sp.bombAHp;
      const bombRad = Math.round(sp.bombRadius * 1.35);
      this.launchBomb(sp.bombDmg, bombRad, false);
      this.addPop(94.5, PROP_Y - 28, '💣 FIRE BOMB!', '#fb923c');
      if (this.mode === 'PLAYING') {
        sfx.ropeBreak();
        this.addShake(2.8);
      }
    }
  }

  private hitBombPropD(b: BlueUnit, rDmg: number, sp: StageSpec): void {
    b.dead = true;
    this.underlayDirty = true;
    this.rings.push({ x: 325.5, y: PROP_Y, r: 4, max: 16, col: '#f43f5e' });
    this.bombDHP = Math.max(0, this.bombDHP - rDmg * this.propPowerScale(b.power));
    if (this.bombDHP <= 0) {
      // Infinite refill + 3 staggered bombs (0s, 0.38s, 0.76s)
      this.bombDHP = sp.bombDHp;
      this.bombDMax = sp.bombDHp;
      const bombRad = Math.round(sp.bombRadius * 1.35);
      this.launchBomb(sp.bombDmg, bombRad, true);
      this.pendingBombs.push(
        { delay: 0.38, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 2 },
        { delay: 0.76, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 3 },
      );
      this.addPop(325.5, PROP_Y - 28, '🔥 TRIPLE BOMB!', '#fda4af');
      if (this.mode === 'PLAYING') {
        sfx.ropeBreak();
        this.addShake(3.6);
      }
    }
  }

  private hitCatapultProp(b: BlueUnit, rDmg: number, sp: StageSpec): void {
    b.dead = true;
    this.underlayDirty = true;
    this.rings.push({ x: 94.5, y: PROP_Y, r: 4, max: 16, col: '#f59e0b' });
    this.catapultHP = Math.max(0, this.catapultHP - rDmg * this.propPowerScale(b.power));
    if (this.catapultHP <= 0) {
      this.catapultHP = sp.catapultHp;
      this.catapultMax = sp.catapultHp;
      const fallback = !sp.isSiege ? this.pickBombTarget(56) : null;
      const tx = fallback ? fallback.x : 210 + (Math.random() - 0.5) * 90;
      const ty = fallback ? fallback.y : SIEGE_GATE_Y + 4;
      this.bombs.push({
        tx,
        ty,
        t: 0,
        dur: 0.48,
        dmg: Math.max(2, Math.round(sp.bombDmg * 0.85)),
        radius: 56,
        triple: false,
        siegeCastleDmg: sp.isSiege ? sp.catapultCastleDmg : 0,
      });
      if (this.tracers.length < 18) {
        this.tracers.push({ x1: 94.5, y1: PROP_Y - 16, x2: tx, y2: ty, t: 0.28, maxT: 0.28 });
      }
      this.addPop(94.5, PROP_Y - 28, '🪨 CATAPULT FIRE!', '#fde047');
      if (this.mode === 'PLAYING') {
        sfx.ropeBreak();
        this.addShake(3.2);
      }
    }
  }

  private hitRamProp(b: BlueUnit, rDmg: number, sp: StageSpec): void {
    b.dead = true;
    this.underlayDirty = true;
    if (this.rings.length < 36) {
      this.rings.push({ x: 325.5, y: PROP_Y, r: 4, max: 16, col: '#60a5fa' });
    }
    let livingRams = 0;
    for (let i = 0; i < this.rams.length; i++) {
      if (!this.rams[i].dead) livingRams++;
    }
    const blocked = livingRams >= this.MAX_ACTIVE_RAMS || this.ramSpawnCD > 0;
    const dmg = rDmg * this.propPowerScale(b.power);
    if (blocked) {
      // Hold at 99% pre-charge (1 left) and delay deployment
      this.ramCharge = Math.max(1, this.ramCharge - dmg);
      if (livingRams >= this.MAX_ACTIVE_RAMS && this.mode === 'PLAYING' && this.timeSec - this.ramFullWarnAt >= 3.0) {
        this.ramFullWarnAt = this.timeSec;
        this.addPop(325.5, PROP_Y - 30, '🐏 MAX 2 RAMS OUT!', '#f87171');
      }
      return;
    }
    this.ramCharge = Math.max(0, this.ramCharge - dmg);
    if (this.ramCharge <= 0) {
      this.ramCharge = sp.ramChargeMax;
      this.ramChargeMax = sp.ramChargeMax;
      this.ramSpawnCD = 2.2;
      const ramHp = Math.round(sp.ramHp * this.cardHeroHpMult * this.mHp());
      this.rams.push({
        x: this.cRope <= 0 ? 248.5 : 171.5,
        y: CAN_Y - 34,
        hp: ramHp,
        max: ramHp,
        cd: 0,
        dead: false,
      });
      this.addPop(325.5, PROP_Y - 28, '🐏 RAM DEPLOYED!', '#93c5fd');
      if (this.mode === 'PLAYING') {
        sfx.heroSpawn();
        this.addShake(3.5);
      }
    }
  }

  private isLaneBlockedByBoulder(laneIdx: number): boolean {
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      if (b.laneIdx === laneIdx && b.hp > 0) return true;
    }
    return false;
  }

  private isLaneBlockedForRed(ti: number, x: number): boolean {
    if (ti === 7) {
      if (x < DIV5_1 + 3 || x > DIV5_3 - 4) return true;
      if (this.cRope > 0 && x >= DIV5_2 - 3 && x <= DIV5_3 + 3) return true;
      return false;
    }
    if (ti === 3 || ti === 4 || ti === 5) {
      if (x < DIV4_1 + 3 || x > DIV4_3 - 4) return true;
      if (this.cRope > 0 && x >= DIV4_2 - 3 && x <= DIV4_3 + 3) return true;
      return false;
    }
    if (this.lRope > 0 && x < DIV_L + 3) return true;
    if (this.cRope > 0 && x >= DIV_L - 3 && x <= DIV_R + 3) return true;
    if ((ti === 1 || ti === 2) && x > DIV_R - 4) return true;
    return false;
  }

  private enforceRedRopeBlock(ti: number, r: RedUnit): void {
    if (ti === 7) {
      if (r.y >= SEAL_TOP + 2) {
        if (r.x < DIV5_1 + RED_WALL_PAD) r.x = DIV5_1 + RED_WALL_PAD;
        if (r.x > DIV5_3 - RED_WALL_PAD) r.x = DIV5_3 - RED_WALL_PAD;
      }
      if (r.y > ROPE_Y - 12 && this.isLaneBlockedForRed(ti, r.x)) {
        r.y = ROPE_Y - 12;
      }
      return;
    }
    if (ti === 3 || ti === 4 || ti === 5) {
      if (r.y >= SEAL_TOP + 2) {
        if (r.x < DIV4_1 + RED_WALL_PAD) r.x = DIV4_1 + RED_WALL_PAD;
        if (r.x > DIV4_3 - RED_WALL_PAD) r.x = DIV4_3 - RED_WALL_PAD;
      }
      if (r.y > ROPE_Y - 12 && this.isLaneBlockedForRed(ti, r.x)) {
        r.y = ROPE_Y - 12;
      }
      return;
    }
    if ((ti === 1 || ti === 2) && r.y >= SEAL_TOP + 2 && r.x > DIV_R - RED_WALL_PAD) {
      r.x = DIV_R - RED_WALL_PAD;
    }
    if (r.y > ROPE_Y - 12 && this.isLaneBlockedForRed(ti, r.x)) {
      r.y = ROPE_Y - 12;
    }
  }

  private getLaneSlot(ti: number, x: number): number {
    if (ti === 7) {
      return x < DIV5_1 ? 0 : x < DIV5_2 ? 1 : x < DIV5_3 ? 2 : x < DIV5_4 ? 3 : 4;
    }
    if (ti === 3 || ti === 4 || ti === 5) {
      return x < DIV4_1 ? 0 : x < DIV4_2 ? 1 : x < DIV4_3 ? 2 : 3;
    }
    return x < DIV_L ? 0 : x < DIV_R ? 1 : 2;
  }

  private enforceDividerWalls(oldX: number, u: { x: number; y: number }, ti: number, pad: number): void {
    if (u.y < DIV_TOP - 4 || u.y > DIV_BOT + 4) return;
    if (ti === 7) {
      for (const divX of [DIV5_1, DIV5_2, DIV5_3, DIV5_4]) {
        if (oldX < divX) {
          if (u.x > divX - pad) u.x = divX - pad;
        } else {
          if (u.x < divX + pad) u.x = divX + pad;
        }
      }
    } else if (ti === 3 || ti === 4 || ti === 5) {
      if (oldX < DIV4_1) {
        if (u.x > DIV4_1 - pad) u.x = DIV4_1 - pad;
      } else {
        if (u.x < DIV4_1 + pad) u.x = DIV4_1 + pad;
      }
      if (oldX < DIV4_2) {
        if (u.x > DIV4_2 - pad) u.x = DIV4_2 - pad;
      } else {
        if (u.x < DIV4_2 + pad) u.x = DIV4_2 + pad;
      }
      if (oldX < DIV4_3) {
        if (u.x > DIV4_3 - pad) u.x = DIV4_3 - pad;
      } else {
        if (u.x < DIV4_3 + pad) u.x = DIV4_3 + pad;
      }
    } else {
      if (oldX < DIV_L) {
        if (u.x > DIV_L - pad) u.x = DIV_L - pad;
      } else {
        if (u.x < DIV_L + pad) u.x = DIV_L + pad;
      }
      if (oldX < DIV_R) {
        if (u.x > DIV_R - pad) u.x = DIV_R - pad;
      } else {
        if (u.x < DIV_R + pad) u.x = DIV_R + pad;
      }
    }
  }

  private getBoostedLane(ti: number): Lane | null {
    if (ti === 6 || this.hasMut('gate_swap')) return null;
    if (ti === 3 || ti === 4 || ti === 5 || ti === 7) {
      return this.boostLaneIdx % 2 === 0 ? 'B' : 'C';
    }
    if (ti === 0) {
      const idx = this.boostLaneIdx % 3;
      return idx === 0 ? 'LEFT' : idx === 1 ? 'CENTER' : 'RIGHT';
    }
    return this.boostLaneIdx % 2 === 0 ? 'LEFT' : 'CENTER';
  }

  private getBoostedGateInfo(ti: number): { x1: number; x2: number; y: number; lbl: string } | null {
    if (ti === 6 || this.hasMut('gate_swap')) return null;
    const lane = this.getBoostedLane(ti);
    if (!lane) return null;
    if (ti === 7) {
      if (lane === 'B') return { x1: DIV5_1 + 3, x2: DIV5_2 - 3, y: GATE_SIDE_Y, lbl: '⚡x4' };
      return { x1: DIV5_2 + 3, x2: DIV5_3 - 3, y: GATE_MID_Y, lbl: '⚡x6' };
    }
    if (ti === 3 || ti === 4 || ti === 5) {
      if (lane === 'B') return { x1: DIV4_1 + 4, x2: DIV4_2 - 4, y: GATE_SIDE_Y, lbl: '⚡x5' };
      return { x1: DIV4_2 + 4, x2: DIV4_3 - 4, y: GATE_MID_Y, lbl: '⚡x8' };
    }
    if (ti === 2) {
      if (lane === 'LEFT') return { x1: 58, x2: DIV_L - 4, y: STAIR_Y[1], lbl: '⚡+2' };
      return { x1: DIV_L + 4, x2: DIV_R - 4, y: GATE_MID_Y, lbl: '⚡x8' };
    }
    if (ti === 1) {
      if (lane === 'LEFT') return { x1: 58, x2: DIV_L - 4, y: GATE_SIDE_Y, lbl: '⚡x4' };
      return { x1: DIV_L + 4, x2: DIV_R - 4, y: GATE_MID_Y, lbl: '⚡x8' };
    }
    if (lane === 'LEFT') return { x1: 58, x2: DIV_L - 4, y: GATE_SIDE_Y, lbl: '⚡x6' };
    if (lane === 'CENTER') return { x1: DIV_L + 4, x2: DIV_R - 4, y: GATE_MID_Y, lbl: '⚡x8' };
    return { x1: DIV_R + 4, x2: 366, y: GATE_SIDE_Y, lbl: '⚡x4' };
  }

  private getRouteBannerSlots(ti: number): [number, number][] {
    if (ti === 3 || ti === 4 || ti === 5) {
      return [
        [58, DIV4_1 - 2],
        [DIV4_1 + 2, DIV4_2 - 2],
        [DIV4_2 + 2, DIV4_3 - 2],
        [DIV4_3 + 2, 362],
      ];
    }
    return [
      [58, DIV_L - 2],
      [DIV_L + 2, DIV_R - 2],
      [DIV_R + 2, 362],
    ];
  }

  private pickRelocateSlot(ti: number, preferCannon: boolean): number {
    const slots = this.getRouteBannerSlots(ti);
    const candidates = slots.map((_, idx) => idx).filter((idx) => idx !== this.cursedSlotIdx);
    if (candidates.length === 0) return 0;
    if (preferCannon && Math.random() < 0.7) {
      const canSlot = slots.findIndex(([x1, x2]) => x1 - 4 <= this.canX && this.canX <= x2 + 4);
      if (canSlot !== -1 && candidates.includes(canSlot)) return canSlot;
    }
    return candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
  }

  private getWindRouteSlots(ti: number): [number, number][] {
    if (ti === 0) {
      return [
        [58, DIV_L - 2],
        [DIV_L + 2, DIV_R - 2],
        [DIV_R + 2, 362],
      ];
    }
    if (ti === 1 || ti === 2) {
      return [
        [58, DIV_L - 2],
        [DIV_L + 2, DIV_R - 2],
      ];
    }
    return [
      [DIV4_1 + 2, DIV4_2 - 2],
      [DIV4_2 + 2, DIV4_3 - 2],
    ];
  }

  private getOpenHeroLaneX(ti: number): number {
    if (ti === 7) {
      return this.cRope <= 0 && !this.isLaneBlockedByBoulder(2) ? 210 : 146;
    }
    if (ti === 3 || ti === 4 || ti === 5) {
      return this.cRope <= 0 ? 248.5 : 171.5;
    }
    if (ti === 1 || ti === 2) {
      return this.cRope <= 0 ? 210 : 104;
    }
    return this.cRope <= 0 ? 210 : this.lRope <= 0 ? 104 : 316;
  }

  private multBlue(b: BlueUnit, m: number, lbl: string, col: string, cloneSt?: number, allowPropLane = false): void {
    if (b.dead) return;
    if (!allowPropLane && this.spec.ti === 2 && b.originLane === 'RIGHT') return;
    if (!allowPropLane && (this.spec.ti === 3 || this.spec.ti === 4) && (b.originLane === 'A' || b.originLane === 'D')) return;
    if (!allowPropLane && this.spec.ti === 7 && (b.originLane === 'A' || b.originLane === 'D' || b.originLane === 'E')) return;
    const add = m - 1;
    this.addPop(b.x, b.y - 8, lbl, col);
    if (this.mode === 'PLAYING') sfx.gate();
    const room = Math.max(0, MAX_BLUE_UNITS - this.blue.length);
    const actualAdd = Math.min(add, room);
    let clonePower = b.power;
    const critReady = this.cb.getSave().chargeCritLv > 0;
    if (actualAdd < add) {
      const totalPower = b.power * m;
      const totalCount = 1 + actualAdd;
      const perUnit = Math.floor(totalPower / totalCount);
      const rem = totalPower % totalCount;
      b.power = Math.min(64, perUnit + (rem > 0 ? 1 : 0));
      clonePower = perUnit;
      for (let i = 0; i < actualAdd; i++) {
        const ox = ((i % 5) - 2) * 5.4 + (Math.random() - 0.5) * 2;
        const oy = Math.floor(i / 5) * 4.5;
        const sp = (i % 9) / 4 - 1 + (Math.random() - 0.5) * 0.2;
        let cx = b.x + ox;
        if (this.spec.ti === 2 && b.originLane === 'CENTER' && b.y >= SEAL_TOP + 4) {
          cx = Math.max(DIV_L + 5, Math.min(DIV_R - 5, cx));
        } else if ((this.spec.ti === 1 || this.spec.ti === 2) && b.originLane === 'RIGHT') {
          cx = Math.max(DIV_R + 5, Math.min(362, cx));
        } else if (this.spec.ti === 3 || this.spec.ti === 4) {
          if (b.originLane === 'A') cx = Math.max(58, Math.min(DIV4_1 - 5, cx));
          else if (b.originLane === 'D') cx = Math.max(DIV4_3 + 5, Math.min(362, cx));
          else if (b.y >= SEAL_TOP + 4) {
            if (b.originLane === 'B') cx = Math.max(DIV4_1 + 5, Math.min(DIV4_2 - 5, cx));
            else if (b.originLane === 'C') cx = Math.max(DIV4_2 + 5, Math.min(DIV4_3 - 5, cx));
          }
        }
        this.blue.push({
          x: cx,
          y: b.y + oy,
          prevY: b.y + oy,
          originLane: b.originLane,
          tier1Used: b.tier1Used,
          neckUsed: b.neckUsed,
          bannerUsed: b.bannerUsed,
          bannerBuffed: b.bannerBuffed,
          windImprint: b.windImprint,
          eliteGuard: b.eliteGuard,
          chargeCritReady: critReady,
          st: cloneSt ?? b.st,
          spread: Math.max(-0.92, Math.min(0.92, sp)),
          animPhase: Math.random() * Math.PI * 2,
          power: Math.min(64, clonePower + (i + 1 < rem ? 1 : 0)),
          variant: b.variant,
          dead: false,
        });
      }
      return;
    }
    for (let i = 0; i < add; i++) {
      const ox = ((i % 5) - 2) * 5.4 + (Math.random() - 0.5) * 2;
      const oy = Math.floor(i / 5) * 4.5;
      const sp = (i % 9) / 4 - 1 + (Math.random() - 0.5) * 0.2;
      let cx = b.x + ox;
      if (this.spec.ti === 2 && b.originLane === 'CENTER' && b.y >= SEAL_TOP + 4) {
        cx = Math.max(DIV_L + 5, Math.min(DIV_R - 5, cx));
      } else if ((this.spec.ti === 1 || this.spec.ti === 2) && b.originLane === 'RIGHT') {
        cx = Math.max(DIV_R + 5, Math.min(362, cx));
      } else if (this.spec.ti === 3 || this.spec.ti === 4) {
        if (b.originLane === 'A') cx = Math.max(58, Math.min(DIV4_1 - 5, cx));
        else if (b.originLane === 'D') cx = Math.max(DIV4_3 + 5, Math.min(362, cx));
        else if (b.y >= SEAL_TOP + 4) {
          if (b.originLane === 'B') cx = Math.max(DIV4_1 + 5, Math.min(DIV4_2 - 5, cx));
          else if (b.originLane === 'C') cx = Math.max(DIV4_2 + 5, Math.min(DIV4_3 - 5, cx));
        }
      }
      this.blue.push({
        x: cx,
        y: b.y + oy,
        prevY: b.y + oy,
        originLane: b.originLane,
        tier1Used: b.tier1Used,
        neckUsed: b.neckUsed,
        bannerUsed: b.bannerUsed,
        bannerBuffed: b.bannerBuffed,
        windImprint: b.windImprint,
        eliteGuard: b.eliteGuard,
        chargeCritReady: critReady,
        st: cloneSt ?? b.st,
        spread: Math.max(-0.92, Math.min(0.92, sp)),
        animPhase: Math.random() * Math.PI * 2,
        power: clonePower,
        variant: b.variant,
        dead: false,
      });
    }
  }

  private finishBattle(win: boolean): void {
    if (this.mode !== 'PLAYING') return;
    this.mode = 'RESULT';
    this.paused = false;
    this.draftPaused = false;
    this.briefingPaused = false;
    this.dragging = false;
    this.snipeHold = false;
    this.cancelSnipeAim();
    this.snipeBeams = [];
    this.pendingSnipes = [];
    const killGold = Math.ceil(this.goldAcc);
    const unpaidGold = Math.max(0, killGold - this.goldPaid);
    const stars = !win
      ? 0
      : !this.spec.hard
        ? 1
        : this.spec.isGolemStage
          ? this.spec.duration - this.timeSec >= 8 || this.deepestRedY <= NECK_Y
            ? 3
            : 2
          : this.spec.isRaid
            ? this.spec.duration - this.timeSec >= 8 || this.deepestRedY <= NECK_Y
              ? 3
              : 2
            : this.spec.isHeroStage
              ? this.deepestRedY <= 350
                ? 3
                : 2
              : this.deepestRedY <= NECK_Y
                ? 3
                : 2;
    const finalStars = win && this.spec.hard && this.reviveUsed ? Math.min(2, stars) : stars;
    this.revivePaused = false;
    if (win) {
      sfx.win();
    } else {
      sfx.lose();
      this.shakeAmt = 6;
    }
    this.cb.onFinish({
      win,
      isSiege: this.spec.isSiege,
      isRaid: this.spec.isRaid,
      isHeroStage: this.spec.isHeroStage,
      isGolemStage: this.spec.isGolemStage,
      raidTimeout: this.raidTimeoutLoss,
      timeSec: this.timeSec,
      stars: finalStars,
      kills: this.kills,
      bossKills: this.bossKills,
      killGold,
      unpaidGold,
      revived: this.reviveUsed,
    });
  }

  private tryOfferRevive(reason: 'breach' | 'timeout'): void {
    if (this.mode === 'PLAYING' && !this.reviveUsed) {
      this.reviveReason = reason;
      this.revivePaused = true;
      this.dragging = false;
      this.snipeHold = false;
      this.cancelSnipeAim();
      this.cb.onReviveOffer?.({
        stage: this.activeStage,
        reason,
        isTimedBoss: this.spec.isRaid || this.spec.isGolemStage,
      });
      return;
    }
    this.finishBattle(false);
  }

  public applyRevive(): void {
    if (!this.revivePaused || this.mode !== 'PLAYING') return;
    this.reviveUsed = true;
    this.revivePaused = false;
    const sp = this.spec;
    if (this.reviveReason === 'timeout') {
      this.raidTimeoutLoss = false;
      this.spec = { ...sp, duration: sp.duration + 15 };
    } else {
      const safeCutY = (sp.isHeroStage ? HERO_WALL_Y : BREACH_Y) - 170;
      for (let i = 0; i < this.red.length; i++) {
        const r = this.red[i];
        if (r.dead) continue;
        if (!r.isBoss) {
          if (r.y >= safeCutY) r.dead = true;
        } else if (r.bossType !== 'colossus' && r.bossType !== 'golem') {
          r.y = Math.min(r.y, sp.isHeroStage ? 190 : 220);
          r.prevY = r.y;
        }
      }
      this.freezeTimer = Math.max(this.freezeTimer, 3.5);
    }
    if (this.spec.isHeroStage) {
      this.spawnArenaHero(this.spec, 'paladin', 190, HERO_WALL_Y - 14, false, 'Revived ');
      this.spawnArenaHero(this.spec, 'lancer', 230, HERO_WALL_Y - 14, false, 'Revived ');
    } else {
      this.spawnEquippedHero(this.spec, this.getOpenHeroLaneX(this.spec.ti), CAN_Y - 16, false, 'Revived ');
    }
    (Object.keys(this.skillCDs) as SkillKey[]).forEach((k) => {
      this.skillCDs[k] = 0;
    });
    this.hudAcc = 1;
    if (this.rings.length < 36) {
      this.rings.push({ x: W * 0.5, y: NECK_Y, r: 16, max: 180, col: '#fde047' });
      this.rings.push({ x: W * 0.5, y: NECK_Y, r: 8, max: 120, col: '#fef08a' });
    }
    sfx.goblinKill();
    this.addShake(5.5);
    this.cb.onBanner?.('✨ Royal Revive! The front is restored!');
  }

  public declineRevive(): void {
    if (!this.revivePaused) return;
    this.revivePaused = false;
    this.finishBattle(false);
  }

  update(_time: number, delta: number): void {
    if (!this.ready) return;
    const rawDt = Math.min(0.05, Math.max(0.001, delta / 1000));
    if (this.mode === 'RESULT' || this.paused || this.draftPaused || this.briefingPaused || this.revivePaused) {
      this.shakeAmt = Math.max(0, this.shakeAmt - rawDt * 24);
      this.applyCameraShake();
      this.renderFrame();
      return;
    }
    let simDt = rawDt * GLOBAL_SIM_SPEED;
    if (this.snipeAimActive && this.mode === 'PLAYING' && !this.paused && !this.draftPaused && !this.briefingPaused && !this.revivePaused) {
      this.snipeSlowElapsed += rawDt;
      if (this.snipeSlowElapsed <= 3.5) simDt *= 0.25;
    }
    const mult = this.mode === 'PLAYING' ? this.speedMult : 1;
    if (mult > 1.05) {
      const subDt = (simDt * mult) * 0.5;
      this.stepSim(subDt, false);
      if (this.mode === 'PLAYING' && !this.paused && !this.draftPaused && !this.briefingPaused && !this.revivePaused) {
        this.stepSim(subDt, true);
      }
    } else {
      this.stepSim(simDt, true);
    }
    this.shakeAmt = Math.max(0, this.shakeAmt - rawDt * 22);
    this.applyCameraShake();
    this.renderFrame();
  }

  private applyCameraShake(): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    if (this.shakeAmt > 0.15) {
      cam.setScroll((Math.random() - 0.5) * this.shakeAmt * 2, (Math.random() - 0.5) * this.shakeAmt * 2);
    } else {
      cam.setScroll(0, 0);
    }
  }

  public getBattleTimeSec(): number {
    return this.mode === 'PLAYING' ? this.timeSec : 0;
  }

  private stepSim(dt: number, runSeparate = true): void {
    const s = this.cb.getSave();
    const sp = this.spec;
    const ti = sp.ti;
    const demo = this.mode !== 'PLAYING';
    this.timeSec += dt;
    this.castleFlash = Math.max(0, this.castleFlash - dt * 3.5);
    this.turOverchargeBudget = Math.min(1.2, this.turOverchargeBudget + 1.2 * dt);
    if (this.ramSpawnCD > 0) {
      const prevTenth = Math.ceil(this.ramSpawnCD * 10);
      this.ramSpawnCD = Math.max(0, this.ramSpawnCD - dt);
      if (Math.ceil(this.ramSpawnCD * 10) !== prevTenth || this.ramSpawnCD === 0) {
        this.underlayDirty = true;
      }
    }
    if (this.waveEliteCd > 0) this.waveEliteCd = Math.max(0, this.waveEliteCd - dt);
    if (!demo && !this.gemPendingFired && this.timeSec >= 3.0) {
      this.gemPendingFired = true;
      this.cb.onGemPendingArm?.();
    }

    if (demo) {
      const tx =
        ti === 7
          ? Math.sin(this.timeSec * 1.1) > 0.5
            ? 338
            : Math.sin(this.timeSec * 1.1) < -0.5
              ? 82
              : this.cRope > 0
                ? 210
                : 146
          : ti === 3 || ti === 4 || ti === 5
          ? Math.sin(this.timeSec * 1.2) > 0.45
            ? 325
            : Math.sin(this.timeSec * 1.2) < -0.45
              ? 95
              : this.cRope > 0
                ? 248
                : 171
          : ti === 2
            ? Math.sin(this.timeSec * 1.3) > 0.25
              ? 314
              : this.cRope > 0
                ? 210
                : 104
            : ti === 1
              ? this.turHP > 0
                ? Math.sin(this.timeSec * 1.5) > 0
                  ? 316
                  : 104
                : 210
              : this.cRope > 0
                ? Math.sin(this.timeSec * 1.6) > 0.1
                  ? 210
                  : 312
                : 210;
      const pc = this.canX;
      this.canX += (tx - this.canX) * dt * 3.5;
      this.wheelRot += (this.canX - pc) * 0.08;
      if (this.timeSec > Math.min(26, sp.duration + 2)) this.setupBattle(s.stage, true);
    } else {
      const mv =
        (this.keys.ArrowRight || this.keys.KeyD ? 1 : 0) -
        (this.keys.ArrowLeft || this.keys.KeyA ? 1 : 0);
      if (mv) {
        this.canX = Math.max(66, Math.min(354, this.canX + mv * 230 * dt));
        this.wheelRot += mv * 18 * dt;
        this.cb.onPlayerMove?.();
      }
    }

    // Hero Arena dedicated 5-boss rush timeline (5s / 11s / 17s / 23s / 29s)
    if (!demo && sp.isHeroStage) {
      const heroArenaBossScale = 1 / (1 + Math.max(0, this.activeStage - 16) * 0.018);
      if (this.heroBossStage === 0 && this.timeSec >= 5) {
        this.heroBossStage = 1;
        this.spawnBoss(sp, 140, Math.round(sp.bossHp * 0.72 * heroArenaBossScale));
        this.cb.onBanner?.('👹 [1/5] Siege Giant on the left!');
      } else if (this.heroBossStage === 1 && this.timeSec >= 11) {
        this.heroBossStage = 2;
        this.spawnBoss(sp, 280, Math.round(sp.bossHp * 0.8 * heroArenaBossScale));
        this.cb.onBanner?.('👹 [2/5] Siege Giant flanks right!');
      } else if (this.heroBossStage === 2 && this.timeSec >= 17) {
        this.heroBossStage = 3;
        this.spawnOverlordBoss(sp, 'overlord', 1, false, false, 210, Math.round(sp.overlordHp * 0.7 * heroArenaBossScale));
        this.cb.onBanner?.('👑 [3/5] The Abyss Overlord descends!');
      } else if (this.heroBossStage === 3 && this.timeSec >= 23) {
        this.heroBossStage = 4;
        this.spawnOverlordBoss(sp, 'summoner', 1, false, false, 210, Math.round(sp.overlordHp * 0.72 * heroArenaBossScale));
        this.cb.onBanner?.('🔮 [4/5] The Void Summoner appears!');
      } else if (this.heroBossStage === 4 && this.timeSec >= 29) {
        this.heroBossStage = 5;
        this.spawnOverlordBoss(sp, 'behemoth', 1, false, false, 210, Math.round(sp.overlordHp * 1.15 * heroArenaBossScale));
        this.cb.onBanner?.('🌋 [5/5] Final boss: Lava Behemoth!');
      }
    }

    // Mini-boss wave trigger (64-70% of stage duration)
    if (!demo && this.timeSec >= this.nextBossSec) {
      this.spawnBoss(sp);
      this.nextBossSec = 999999;
    }

    // Hardcore / Stage 10+ extra final boss near the end of the stage
    if (!demo && !this.overlordSpawned && this.timeSec >= this.overlordSec) {
      this.overlordSpawned = true;
      if (!sp.isSiege && sp.twinBossPair) {
        const [t1, t2] = sp.twinBossPair;
        this.twinBossKills = 0;
        this.spawnOverlordBoss(sp, t1, 0.72, true, false);
        this.twinBossPendingType = t2;
        this.twinBoss2Sec = this.timeSec + 4.5;
        sfx.twinBossWarn();
        this.addShake(6.5);
        this.cb.onBanner?.(`⚔️ Twin bosses! ${FINAL_BOSS_NAME[t1]} & ${FINAL_BOSS_NAME[t2]}!`);
      } else {
        this.spawnOverlordBoss(sp);
      }
    }

    // Pending 2nd twin boss staggered arrival (4.5s after 1st twin boss)
    if (!demo && this.twinBossPendingType && this.timeSec >= this.twinBoss2Sec) {
      const t2 = this.twinBossPendingType;
      this.twinBossPendingType = null;
      this.spawnOverlordBoss(sp, t2, 0.72, true, true);
      if (sp.isSiege && this.castleBossStage < 3) this.castleBossStage = 3;
    }

    // Periodic cleave-wielding elite soldiers (non-boss)
    if (
      !demo &&
      sp.eliteInterval > 0 &&
      this.timeSec >= this.nextEliteSec &&
      (sp.isSiege || this.timeSec < sp.duration - 2)
    ) {
      this.spawnElite(sp);
      this.nextEliteSec += sp.eliteInterval * (this.hasMut('overdrive') ? 0.8 : 1);
    }

    // Periodic Hero-Sniper Bomber (ST 18+, non-raid, max 2 active)
    if (
      !demo &&
      sp.bomberInterval > 0 &&
      this.timeSec >= this.nextBomberSec &&
      (sp.isSiege || this.timeSec < sp.duration - 3)
    ) {
      let activeBombers = 0;
      for (let bi = 0; bi < this.red.length; bi++) {
        if (!this.red[bi].dead && this.red[bi].isBomber) activeBombers++;
      }
      if (activeBombers < 2) {
        const bY = ti === 4 ? SIEGE_GATE_Y + 4 : 118;
        const wbB = wallBounds(ti, bY);
        const bX = wbB[0] + 24 + Math.random() * Math.max(20, wbB[1] - wbB[0] - 48);
        const bHp = Math.max(5, Math.round(sp.bomberHp * (this.hasMut('iron_front') ? 1.25 : 1)));
        this.red.push({
          x: bX,
          y: bY,
          prevY: bY,
          slot: 0,
          flank: 0,
          vx: 0,
          vy: 26,
          hp: bHp,
          maxHp: bHp,
          isBomber: true,
          bomberFuse: 0,
          animPhase: Math.random() * Math.PI * 2,
          dead: false,
        });
        if (this.rings.length < 36) {
          this.rings.push({ x: bX, y: bY, r: 6, max: 26, col: '#f97316' });
        }
        this.addPop(bX, bY + 14, '💣 BOMBER RUSH!', '#fb923c');
      }
      this.nextBomberSec += sp.bomberInterval * (this.hasMut('overdrive') ? 0.85 : 1);
    }

    const rate = getEnemySpawnRate(sp, this.timeSec) * (this.hasMut('gold_frenzy') ? 1.18 : 1);
    this.curSpawnRate = rate;

    const topMinY = ti === 4 ? SIEGE_GATE_Y : 114;
    this.spAcc += rate * dt;
    const nAdd = this.spAcc | 0;
    if (nAdd > 0) {
      this.spAcc -= nAdd;
      if (sp.isRaid) {
        let livingGuards = 0;
        for (let gi = 0; gi < this.red.length; gi++) {
          const gr = this.red[gi];
          if (!gr.dead && gr.isElite && gr.isRaidGuard) livingGuards++;
        }
        const maxGuards = this.activeStage >= 42 ? 4 : this.activeStage >= 28 ? 3 : 2;
        const guardChance = Math.min(0.42, 0.3 + Math.max(0, this.activeStage - 7) * 0.0035);
        for (let rs = 0; rs < nAdd; rs++) {
          this.raidGuardSide = this.raidGuardSide < 0 ? 1 : -1;
          const sx = (this.raidGuardSide < 0 ? 120 : 300) + (Math.random() - 0.5) * 18;
          const gy = 195 + Math.random() * 8;
          if (Math.random() < guardChance && livingGuards < maxGuards) {
            const gHp = Math.max(6, Math.round(sp.eliteHp * 0.45 * (this.hasMut('iron_front') ? 1.25 : 1)));
            this.red.push({
              x: sx,
              y: gy,
              prevY: gy,
              slot: 0,
              flank: this.raidGuardSide,
              vx: 0,
              vy: 22.5,
              hp: gHp,
              maxHp: gHp,
              isElite: true,
              isRaidGuard: true,
              cleaveCd: 0.9,
              cleaveSw: 0,
              animPhase: Math.random() * Math.PI * 2,
              dead: false,
            });
            livingGuards++;
          } else {
            const eHp = getEnemyHpForTime(sp, this.timeSec);
            if (this.red.length >= MAX_RED_UNITS) {
              const mergeCap = Math.max(30, Math.round(sp.enemyHpMult * 6));
              let merged = false;
              for (let tries = 0; tries < 6; tries++) {
                const idx = (Math.random() * this.red.length) | 0;
                const ru = this.red[idx];
                if (ru && !ru.dead && !ru.isBoss && !ru.isElite && ru.hp < mergeCap) {
                  ru.hp += eHp;
                  ru.maxHp = Math.max(ru.maxHp, ru.hp);
                  if (!ru.isWerewolf && ru.hp >= 100) {
                    ru.isWerewolf = true;
                    if (this.rings.length < 36) {
                      this.rings.push({ x: ru.x, y: ru.y, r: 5, max: 24, col: '#e11d48' });
                    }
                  }
                  merged = true;
                  break;
                }
              }
              if (!merged) this.red.push(this.createRedUnit(sx, gy, eHp));
            } else {
              this.red.push(this.createRedUnit(sx, gy, eHp));
            }
          }
        }
      } else {
        for (let rs = 0; rs < nAdd; rs++) {
          const sy = ti === 4 ? SIEGE_GATE_Y + 2 + Math.random() * 10 : MAP_TOP - 2 + Math.random() * 14;
          const wb0 = wallBounds(ti, sy);
          const pad = RED_WALL_PAD + 3;
          const span = Math.max(8, wb0[1] - wb0[0] - pad * 2);
          const sx = ti === 4 ? W * 0.5 + (Math.random() - 0.5) * 64 : wb0[0] + pad + Math.random() * span;
          if (
            !demo &&
            sp.eliteWaveChance > 0 &&
            this.timeSec >= 5.0 &&
            this.waveEliteCd <= 0 &&
            Math.random() < sp.eliteWaveChance
          ) {
            let livingElites = 0;
            for (let ei = 0; ei < this.red.length; ei++) {
              const er = this.red[ei];
              if (!er.dead && er.isElite && !er.summonedByBoss) livingElites++;
            }
            if (livingElites < sp.eliteMaxActive) {
              const wHp = Math.max(6, Math.round(sp.eliteHp * 0.75 * (this.hasMut('iron_front') ? 1.25 : 1)));
              this.red.push({
                x: sx,
                y: sy,
                prevY: sy,
                slot: 0,
                flank: 0,
                vx: 0,
                vy: 22.5,
                hp: wHp,
                maxHp: wHp,
                isElite: true,
                cleaveCd: 0.9,
                cleaveSw: 0,
                animPhase: Math.random() * Math.PI * 2,
                dead: false,
              });
              if (this.rings.length < 36) {
                this.rings.push({ x: sx, y: sy, r: 5, max: 24, col: '#f43f5e' });
              }
              this.waveEliteCd = Math.max(0.9, 1.8 - Math.max(0, this.activeStage - 15) * 0.025);
              continue;
            }
          }
          const eHp = getEnemyHpForTime(sp, this.timeSec);
          if (this.red.length >= MAX_RED_UNITS) {
            const mergeCap = Math.max(30, Math.round(sp.enemyHpMult * 6));
            let merged = false;
            for (let tries = 0; tries < 6; tries++) {
              const idx = (Math.random() * this.red.length) | 0;
              const ru = this.red[idx];
              if (ru && !ru.dead && !ru.isBoss && !ru.isElite && ru.hp < mergeCap) {
                ru.hp += eHp;
                ru.maxHp = Math.max(ru.maxHp, ru.hp);
                if (!ru.isWerewolf && ru.hp >= 100) {
                  ru.isWerewolf = true;
                  if (this.rings.length < 36) {
                    this.rings.push({ x: ru.x, y: ru.y, r: 5, max: 24, col: '#e11d48' });
                  }
                }
                merged = true;
                break;
              }
            }
            if (!merged) {
              this.red.push(this.createRedUnit(sx, sy, eHp));
            }
          } else {
            this.red.push(this.createRedUnit(sx, sy, eHp));
          }
        }
      }
    }

    if (!demo && !this.draftPaused && this.draftsOffered < this.draftTimes.length) {
      const timeTrigger = this.timeSec >= this.draftTimes[this.draftsOffered];
      const hpRatio = this.castleMaxHP > 0 ? this.castleHP / this.castleMaxHP : 1;
      const siegeTrigger =
        sp.isSiege &&
        this.castleMaxHP > 0 &&
        (this.draftTimes.length >= 4
          ? (this.draftsOffered === 1 && hpRatio <= 0.75) ||
            (this.draftsOffered === 2 && hpRatio <= 0.5) ||
            (this.draftsOffered === 3 && hpRatio <= 0.25)
          : (this.draftsOffered === 1 && hpRatio <= 0.7) ||
            (this.draftsOffered === 2 && hpRatio <= 0.35));
      let raidTrigger = false;
      if (sp.isRaid) {
        let colRatio = 1;
        for (let ci = 0; ci < this.red.length; ci++) {
          const cr = this.red[ci];
          if (!cr.dead && (cr.bossType === 'colossus' || cr.bossType === 'golem')) {
            colRatio = cr.hp / Math.max(1, cr.maxHp);
            break;
          }
        }
        raidTrigger =
          this.draftTimes.length >= 4
            ? (this.draftsOffered === 1 && colRatio <= 0.7) ||
              (this.draftsOffered === 2 && colRatio <= 0.38) ||
              (this.draftsOffered === 3 && colRatio <= 0.2)
            : (this.draftsOffered === 1 && colRatio <= 0.7) ||
              (this.draftsOffered === 2 && colRatio <= 0.38);
      }
      if (timeTrigger || siegeTrigger || raidTrigger) {
        this.triggerCardDraft(sp);
        return;
      }
    }

    if (!demo) {
      if (this.freezeTimer > 0) {
        this.freezeTimer = Math.max(0, this.freezeTimer - dt);
        if (this.freezeTimer <= 0) {
          this.skillCDs.freeze = SKILL_MAP.freeze.cd * this.effCdMult();
          this.hudAcc = 1;
          if (this.freezeEvolved) {
            this.freezeEvolved = false;
            let sKills = 0;
            const sm = this.skillStageMult();
            for (let i = 0; i < this.red.length; i++) {
              const rr = this.red[i];
              if (rr.dead) continue;
              const isBig = Boolean(rr.isBoss || rr.bossType === 'colossus' || rr.bossType === 'golem');
              const sDmg = isBig
                ? Math.min(Math.round(180 * sm), Math.max(2, Math.round(rr.hp * 0.035)))
                : Math.min(Math.round(35 * sm), Math.max(2, Math.round(rr.hp * 0.1 + 2)));
              if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
                if (this.damageColossus(rr, sDmg, false)) return;
              } else {
                rr.hp -= sDmg * this.vulnMult(rr);
                if (rr.hp <= 0) {
                  rr.dead = true;
                  sKills++;
                  this.awardSpecialKill(rr, false, 'Shatter ');
                  this.triggerAcidRupture(rr, false);
                }
              }
            }
            if (sKills > 0) {
              this.kills += sKills;
              this.goldAcc += sKills * sp.goldPerKill * this.effGoldMult();
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: W * 0.5, y: NECK_Y - 50, r: 12, max: 160, col: '#7dd3fc' });
            }
            this.addPop(
              W * 0.5,
              NECK_Y - 62,
              sKills > 0 ? `🧊 SHATTER! ${sKills} KO` : '🧊 SHATTER!',
              '#7dd3fc',
            );
            sfx.skillFreeze();
            this.addShake(4.0);
          }
        }
      } else {
        this.skillCDs.freeze = Math.max(0, this.skillCDs.freeze - dt);
      }
      this.skillCDs.poison = Math.max(0, this.skillCDs.poison - dt);
      this.skillCDs.meteor = Math.max(0, this.skillCDs.meteor - dt);
      this.skillCDs.snipe = Math.max(0, this.skillCDs.snipe - dt);

      // Synergy passives: absolute_zero (6s frost wave), orbital_strike (8.5s bomb), golden_crusade (20s hero)
      if (this.hasSyn('absolute_zero')) {
        this.synFreezeTimer -= dt;
        if (this.synFreezeTimer <= 0) {
          this.synFreezeTimer = 6.0;
          let azKills = 0;
          const azDmg = Math.max(2, Math.round(sp.enemyHpMult * 1.8)) * this.mAtk();
          for (let i = 0; i < this.red.length; i++) {
            const rr = this.red[i];
            if (rr.dead || rr.y < 130 || rr.y > NECK_Y + 40) continue;
            rr.slowTimer = Math.max(rr.slowTimer ?? 0, 2.5);
            rr.slowStrength = Math.max(rr.slowStrength ?? 0, 0.55);
            if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
              this.damageColossus(rr, azDmg, false);
              if (this.mode === 'RESULT') return;
            } else {
              rr.hp -= azDmg;
              if (rr.hp <= 0) {
                rr.dead = true;
                azKills++;
                if (rr.isBoss || rr.isElite) this.awardSpecialKill(rr, false, 'Zero ');
              }
            }
          }
          if (azKills > 0) {
            this.kills += azKills;
            this.goldAcc += azKills * sp.goldPerKill * this.effGoldMult();
          }
          if (this.rings.length < 36) {
            this.rings.push({ x: W * 0.5, y: NECK_Y - 50, r: 12, max: 145, col: '#38bdf8' });
          }
          this.addPop(W * 0.5, NECK_Y - 60, '🧊 FROST WAVE!', '#7dd3fc');
        }
      }

      if (this.hasSyn('orbital_strike')) {
        this.synOrbitalTimer -= dt;
        if (this.synOrbitalTimer <= 0) {
          this.synOrbitalTimer = 8.5;
          this.launchBomb(sp.bombDmg + 2, sp.bombRadius + 8, false);
          if (sp.isSiege) {
            this.damageCastle(Math.round(sp.catapultCastleDmg * 0.6), W * 0.5, 154, false);
          }
          this.addPop(W * 0.5, NECK_Y - 40, '💣 ORBITAL STRIKE!', '#fb923c');
          if (this.mode === 'RESULT') return;
        }
      }

      if (this.hasSyn('golden_crusade')) {
        this.synHeroTimer -= dt;
        if (this.synHeroTimer <= 0) {
          this.synHeroTimer = 20.0;
          if (sp.isHeroStage) {
            this.spawnArenaHero(sp, s.equippedHero ?? 'paladin', 210, HERO_WALL_Y - 14, false, 'Crusade: ');
          } else if (this.heroes.length < 4) {
            const hx = this.getOpenHeroLaneX(ti);
            this.spawnEquippedHero(sp, hx, CAN_Y - 16, false, 'Crusade: ');
            sfx.heroSpawn();
          }
        }
      }
    }

    this.goblinFeverTimer = Math.max(0, this.goblinFeverTimer - dt);
    this.cannonCritFlash = Math.max(0, this.cannonCritFlash - dt * 7);
    const canFire = CANNON_MAP[s.equippedCannon] ?? CANNON_MAP.royal;
    const canSt = getCannonStats(canFire.id, s.cannonLv?.[canFire.id] ?? 1);
    const fRate =
      BASE_FIRE_RATE *
      this.cardRateMult *
      canSt.rateMult *
      (this.goblinFeverTimer > 0 ? 1.3 : 1.0) *
      (this.hasMut('overdrive') ? 1.15 : 1.0);
    this.fireCD -= dt;
    for (let bi = 0; bi < 3; bi++) {
      this.barrels[bi] = Math.max(0, this.barrels[bi] - dt * 5);
    }
    if (this.fireCD <= 0) {
      this.fireCD = 1 / fRate;
      const totalShotVal =
        1.0 +
        getMultiChance(s.upg.multi) +
        canSt.bonusMulti +
        this.cardExtraMulti +
        (this.goblinFeverTimer > 0 ? 1.0 : 0);
      const baseCnt = Math.floor(totalShotVal);
      const critProb = totalShotVal - baseCnt;
      const isCritShot = critProb > 0 && Math.random() < critProb;
      const cnt = baseCnt + (isCritShot ? 1 : 0);
      if (isCritShot) {
        this.cannonCritFlash = 1;
        if (this.rings.length < 36) {
          this.rings.push({ x: this.canX, y: CAN_Y - 26, r: 5, max: 22, col: '#fde047' });
        }
      }
      const spreadStep = canFire.id === 'frost' ? 14 : 9;
      const baseSoldierHp = getSoldierHp(s.soldierHpLv);
      const unitPower = baseSoldierHp * canSt.hpMult;
      const variant: 'normal' | 'frost' | 'siege' =
        canFire.id === 'siege' ? 'siege' : canFire.id === 'frost' ? 'frost' : 'normal';
      for (let c = 0; c < cnt; c++) {
        this.shotSeq++;
        const sx = Math.max(ti === 7 ? 54 : 58, Math.min(ti === 7 ? 366 : 362, this.canX + (c - (cnt - 1) * 0.5) * spreadStep));
        let ln: Lane;
        if (ti === 7) {
          ln = sx < DIV5_1 ? 'A' : sx < DIV5_2 ? 'B' : sx < DIV5_3 ? 'C' : sx < DIV5_4 ? 'D' : 'E';
        } else if (ti === 3 || ti === 4 || ti === 5) {
          ln = sx < DIV4_1 ? 'A' : sx < DIV4_2 ? 'B' : sx < DIV4_3 ? 'C' : 'D';
        } else {
          ln = sx < DIV_L ? 'LEFT' : sx > DIV_R ? 'RIGHT' : 'CENTER';
        }
        const isRoyalGuard = canSt.royalCritChance > 0 && Math.random() < canSt.royalCritChance;
        const egChance = getEliteGuardChance(s.eliteGuardLv);
        const isEliteGuard = egChance > 0 && Math.random() < egChance;
        const powerMult = isEliteGuard && isRoyalGuard ? 3 : isEliteGuard || isRoyalGuard ? 2 : 1;
        const shotPower = Math.min(64, unitPower * powerMult);
        this.spawnBlue(sx, CAN_Y - 24, ln, false, false, shotPower, variant, false, isEliteGuard, s.chargeCritLv > 0);
      }
      this.barrels[(Math.random() * 3) | 0] = 1;
      const muzzleSkin = getCannonSkin(s.equippedCannonSkin);
      if (muzzleSkin && !isCritShot && this.rings.length < 30) {
        this.rings.push({ x: this.canX, y: CAN_Y - 26, r: 5, max: 20, col: muzzleSkin.ring });
      }
      if (!demo) {
        if (this.goblinFeverTimer > 0) sfx.fireFever();
        else sfx.fire();
      }
    }

    // Dynamic multiplier gimmicks: route-entrance banner (MOVING_BANNER_Y)
    if (this.movingBannerActive) {
      if (this.gimmicks.cursedBanner) {
        const slots = this.getRouteBannerSlots(ti);
        if (!this.cursedBannerSpawned) {
          if (!demo) {
            this.cursedSpawnDelay -= dt;
            if (this.cursedSpawnDelay <= 0) {
              this.cursedBannerSpawned = true;
              this.cursedSlotIdx = Math.floor(Math.random() * slots.length);
              const [sMin, sMax] = slots[this.cursedSlotIdx] ?? slots[0];
              this.bannerX = (sMin + sMax) * 0.5;
              this.bannerHalfW = (sMax - sMin) * 0.5;
              this.bannerPurifyHp = this.bannerPurifyMax;
              this.cursedIdleTimer = 0;
              this.cursedStayTimer = 0;
              this.rings.push({ x: this.bannerX, y: MOVING_BANNER_Y, r: 8, max: 44, col: '#f43f5e' });
              this.addPop(this.bannerX, MOVING_BANNER_Y - 18, '💀 CURSED BANNER!', '#fda4af');
            }
          }
        } else {
          if (this.bannerPurifiedTimer > 0) {
            this.bannerPurifiedTimer = Math.max(0, this.bannerPurifiedTimer - dt);
            if (this.bannerPurifiedTimer <= 0) {
              this.bannerPurifyHp = this.bannerPurifyMax;
              this.cursedIdleTimer = 0;
              this.cursedStayTimer = 0;
              this.cursedSlotIdx = this.pickRelocateSlot(ti, false);
              const [sMin, sMax] = slots[this.cursedSlotIdx] ?? slots[0];
              this.bannerX = (sMin + sMax) * 0.5;
              this.bannerHalfW = (sMax - sMin) * 0.5;
              this.rings.push({ x: this.bannerX, y: MOVING_BANNER_Y, r: 8, max: 44, col: '#f43f5e' });
              this.addPop(this.bannerX, MOVING_BANNER_Y - 18, '💀 BANNER MOVED!', '#fda4af');
            }
          } else if (!demo) {
            this.cursedIdleTimer += dt;
            this.cursedStayTimer += dt;
            if (
              this.cursedIdleTimer >= 6.5 ||
              (this.cursedStayTimer >= 14.0 && this.bannerPurifyHp > this.bannerPurifyMax * 0.5)
            ) {
              this.cursedSlotIdx = this.pickRelocateSlot(ti, true);
              this.bannerPurifyHp = this.bannerPurifyMax;
              this.cursedIdleTimer = 0;
              this.cursedStayTimer = 0;
              const [sMin, sMax] = slots[this.cursedSlotIdx] ?? slots[0];
              this.bannerX = (sMin + sMax) * 0.5;
              this.bannerHalfW = (sMax - sMin) * 0.5;
              this.rings.push({ x: this.bannerX, y: MOVING_BANNER_Y, r: 8, max: 44, col: '#f43f5e' });
              this.addPop(this.bannerX, MOVING_BANNER_Y - 18, '💀 IGNORED! BANNER MOVED!', '#fda4af');
            }
          }
          const [sMin, sMax] = slots[this.cursedSlotIdx] ?? slots[0];
          this.bannerX = (sMin + sMax) * 0.5;
          this.bannerHalfW = (sMax - sMin) * 0.5;
        }
      } else {
        this.bannerHalfW = 38;
        const wbB = wallBounds(ti, MOVING_BANNER_Y);
        const bMin = wbB[0] + this.bannerHalfW + 6;
        const bMax = wbB[1] - this.bannerHalfW - 6;
        this.bannerX = (bMin + bMax) * 0.5 + Math.sin(this.timeSec * 0.58) * Math.max(0, (bMax - bMin) * 0.5);
      }
    }
    if (!demo && this.hasMut('gate_swap')) {
      this.gateSwapTimer -= dt;
      if (this.gateSwapTimer <= 0) {
        this.gateSwapTimer = 7.5;
        this.gateSwapShift++;
        sfx.gateSwap();
        this.addPop(W * 0.5, GATE_MID_Y - 22, '🔀 GATE SWAP!', '#e879f9');
      }
    }
    const goblinEnabled = this.gimmicks.goldGoblin || this.hasMut('gold_frenzy');
    if (!demo && goblinEnabled) {
      if (!this.goblin.active && this.timeSec >= this.nextGoblinSec) {
        const wbG = wallBounds(ti, GOBLIN_Y);
        const dir = this.goblinSide;
        this.goblinSide = this.goblinSide < 0 ? 1 : -1;
        const gx = dir > 0 ? wbG[0] + 6 : wbG[1] - 6;
        const maxHp = sp.goblinHp;
        this.goblin = { active: true, x: gx, y: GOBLIN_Y, dir, hp: maxHp, maxHp, anim: 0, flash: 0 };
        this.rings.push({ x: gx, y: GOBLIN_Y, r: 8, max: 38, col: '#facc15' });
        this.addPop(gx, GOBLIN_Y - 24, '💰 GOLD GOBLIN!', '#fef08a');
        sfx.goblinLaugh();
      } else if (this.goblin.active) {
        this.goblin.x += this.goblin.dir * 48 * dt;
        this.goblin.anim += dt * 12;
        this.goblin.flash = Math.max(0, this.goblin.flash - dt * 5);
        const wbG = wallBounds(ti, GOBLIN_Y);
        if ((this.goblin.dir > 0 && this.goblin.x > wbG[1] + 8) || (this.goblin.dir < 0 && this.goblin.x < wbG[0] - 8)) {
          this.goblin.active = false;
          this.nextGoblinSec = this.timeSec + (this.hasMut('gold_frenzy') ? 11 : 19);
          const popX = Math.max(wbG[0] + 24, Math.min(wbG[1] - 24, this.goblin.x));
          this.addPop(popX, GOBLIN_Y - 20, '💨 GOBLIN ESCAPED!', '#cbd5e1');
        }
      }
    }
    const windEnabled = !this.hasMut('gate_swap') && (this.gimmicks.windZone || this.hasMut('twin_wind'));
    if (!demo && windEnabled) {
      if (this.hasMut('twin_wind')) {
        if (this.wind.active || this.wind2.active) {
          if (this.wind.active) {
            this.wind.rem -= dt;
            if (this.wind.rem <= 0) {
              this.wind.active = false;
              this.wind.rem = 0;
            }
          }
          if (this.wind2.active) {
            this.wind2.rem -= dt;
            if (this.wind2.rem <= 0) {
              this.wind2.active = false;
              this.wind2.rem = 0;
            }
          }
          if (!this.wind.active && !this.wind2.active) {
            this.nextWindSec = this.timeSec + 3.0;
          }
        } else if (this.timeSec >= this.nextWindSec) {
          const slots = this.getWindRouteSlots(ti);
          const s1 = Math.floor(Math.random() * slots.length);
          let s2 = slots.length > 1 ? Math.floor(Math.random() * (slots.length - 1)) : 0;
          if (slots.length > 1 && s2 >= s1) s2++;
          const [ax1, ax2] = slots[s1] ?? slots[0];
          const [bx1, bx2] = slots[s2] ?? slots[0];
          const y1 = NECK_Y + 6;
          const y2 = DIV_BOT;
          this.wind = { active: true, slotIdx: s1, x1: ax1, x2: ax2, kind: 'tailwind', y1, y2, rem: 5.5, maxDur: 5.5 };
          this.wind2 = { active: true, slotIdx: s2, x1: bx1, x2: bx2, kind: 'headwind', y1, y2, rem: 5.5, maxDur: 5.5 };
          const wyMid = (y1 + y2) * 0.5;
          this.addPop((ax1 + ax2) * 0.5, wyMid, '💨 TAILWIND!', '#7dd3fc');
          this.addPop((bx1 + bx2) * 0.5, wyMid, '🔥 HEADWIND!', '#fda4af');
        }
      } else {
        if (this.wind2.active) {
          this.wind2.active = false;
          this.wind2.rem = 0;
        }
        if (this.wind.active) {
          this.wind.rem -= dt;
          if (this.wind.rem <= 0) {
            this.wind.active = false;
            this.wind.rem = 0;
            this.nextWindSec = this.timeSec + 5.5;
          }
        } else if (this.timeSec >= this.nextWindSec) {
          const slots = this.getWindRouteSlots(ti);
          const slotIdx = Math.floor(Math.random() * slots.length);
          const [x1, x2] = slots[slotIdx] ?? slots[0];
          let kind: 'tailwind' | 'headwind' = Math.random() < 0.5 ? 'tailwind' : 'headwind';
          if (this.lastWindKind && this.windSameStreak >= 2 && kind === this.lastWindKind) {
            kind = this.lastWindKind === 'tailwind' ? 'headwind' : 'tailwind';
          }
          if (kind === this.lastWindKind) this.windSameStreak++;
          else {
            this.lastWindKind = kind;
            this.windSameStreak = 1;
          }
          const y1 = NECK_Y + 6;
          const y2 = DIV_BOT;
          this.wind = {
            active: true,
            slotIdx,
            x1,
            x2,
            kind,
            y1,
            y2,
            rem: 6.5,
            maxDur: 6.5,
          };
          const wxPop = (x1 + x2) * 0.5;
          const wyMid = (y1 + y2) * 0.5;
          this.addPop(
            wxPop,
            wyMid,
            kind === 'tailwind' ? '💨 TAILWIND! Gate +2 · HP +35%' : '🔥 HEADWIND! Gate ÷2 · weakened',
            kind === 'tailwind' ? '#7dd3fc' : '#fda4af',
          );
        }
      }
    }
    this.boostTimer -= dt;
    if (this.boostTimer <= 0) {
      this.boostTimer = 7;
      const gateCnt = ti === 0 ? 3 : 2;
      this.boostLaneIdx = (this.boostLaneIdx + 1) % gateCnt;
    }

    for (let i = this.pendingSnipes.length - 1; i >= 0; i--) {
      const ps = this.pendingSnipes[i];
      ps.delay -= dt;
      if (ps.delay <= 0) {
        swapPop(this.pendingSnipes, i);
        const tg = this.pickSmartSnipeTarget(true);
        if (tg) this.executeSnipeStrike(tg.x, tg.y, ps.baseDmg, ps.radius, true, ps.pctScale);
      }
    }
    for (let i = this.snipeBeams.length - 1; i >= 0; i--) {
      const sb = this.snipeBeams[i];
      sb.t += dt;
      if (sb.t >= sb.maxT) swapPop(this.snipeBeams, i);
    }

    // Staggered bomb drop queue (Lane D triple bomber / meteor)
    for (let i = this.pendingBombs.length - 1; i >= 0; i--) {
      const pb = this.pendingBombs[i];
      pb.delay -= dt;
      if (pb.delay <= 0) {
        this.launchBomb(pb.dmg, pb.radius, pb.triple, !!pb.meteor, !!pb.evolved, !!pb.spawnFireZone);
        swapPop(this.pendingBombs, i);
      }
    }

    // Falling bombs & AoE detonation
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bm = this.bombs[i];
      bm.t += dt;
      if (bm.t >= bm.dur) {
        const isPoison = !!(bm.poisonDur && bm.poisonDur > 0);
        const br2 = bm.radius * bm.radius;
        let bKills = 0;
        for (let j = 0; j < this.red.length; j++) {
          const rr = this.red[j];
          if (rr.dead) continue;
          const dx = rr.x - bm.tx;
          const dy = rr.y - bm.ty;
          if (dx * dx + dy * dy <= br2) {
            if (isPoison && bm.evolved) {
              rr.poisonVulnTimer = Math.max(rr.poisonVulnTimer ?? 0, 0.7);
            }
            let hitDmg = isPoison
              ? rr.isBoss
                ? bm.dmg * 1.5
                : bm.dmg
              : rr.isBoss
                ? Math.max(bm.dmg * 2, 5)
                : bm.dmg;
            hitDmg *= this.mAtk();
            if (!isPoison && bm.meteor && bm.evolved && (rr.isBoss || rr.bossType === 'colossus' || rr.bossType === 'golem')) {
              hitDmg *= 1.25;
            }
            // % Max HP bonus (no mAtk): poison / meteor skills only
            const isGiant = rr.bossType === 'colossus' || rr.bossType === 'golem';
            let pctDmg = 0;
            if (isPoison) {
              if (rr.isBoss || isGiant) pctDmg = rr.maxHp * (bm.evolved ? 0.0045 : 0.0035);
              else if (rr.isElite || rr.isMiniGolem) pctDmg = rr.maxHp * (bm.evolved ? 0.015 : 0.012);
            } else if (bm.meteor) {
              const mb = Math.max(0, (s.skillLv.meteor ?? 1) - 1);
              const evoMul = bm.evolved ? 1.25 : 1;
              if (isGiant) pctDmg = rr.maxHp * (0.009 + mb * 0.0008) * evoMul;
              else if (rr.isBoss) pctDmg = rr.maxHp * (0.014 + mb * 0.0012) * evoMul;
              else if (rr.isElite || rr.isMiniGolem) pctDmg = rr.maxHp * (0.055 + mb * 0.004);
            }
            hitDmg += pctDmg;
            if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
              this.damageColossus(rr, hitDmg, demo);
              if (this.mode === 'RESULT') return;
            } else {
              rr.hp -= hitDmg * this.vulnMult(rr);
              if (rr.hp <= 0) {
                rr.dead = true;
                bKills++;
                this.awardSpecialKill(rr, demo, 'Strike ');
                this.triggerAcidRupture(rr, demo, isPoison && Boolean(bm.evolved));
              }
            }
          }
        }
        if (isPoison) {
          const evoP = Boolean(bm.evolved);
          this.poisonClouds.push({
            x: bm.tx,
            y: bm.ty,
            radius: bm.radius,
            rem: evoP ? 5.0 : 4.0,
            maxDur: evoP ? 5.0 : 4.0,
            tickCd: 0.5,
            ticksLeft: evoP ? 9 : 7,
            dmg: bm.poisonTickDmg ?? 1,
            evolved: evoP,
          });
          if (this.rings.length < 36) {
            this.rings.push({ x: bm.tx, y: bm.ty, r: 8, max: bm.radius, col: evoP ? '#a3e635' : '#4ade80' });
            this.rings.push({ x: bm.tx, y: bm.ty, r: 4, max: bm.radius * 0.65, col: '#bef264' });
          }
          if (bKills > 0) {
            this.kills += bKills;
            this.goldAcc += bKills * sp.goldPerKill * this.effGoldMult();
            this.addPop(bm.tx, bm.ty - 14, `${evoP ? '☣️ ACID' : '☠️ VENOM'} ${bKills} KO!`, '#bef264');
          } else {
            this.addPop(bm.tx, bm.ty - 12, evoP ? '☣️ ACID MIST!' : '☠️ VENOM CLOUD!', '#86efac');
          }
          if (!demo) {
            sfx.skillPoison();
            this.addShake(2.6);
          }
        } else {
          if (bm.spawnFireZone) {
            this.fireZones.push({
              x: bm.tx,
              y: bm.ty,
              radius: 60,
              rem: 3.0,
              maxDur: 3.0,
              tickCd: 0.5,
              dmg: Math.max(3, Math.round(sp.enemyHpMult * 2.2)),
            });
          }
          if (this.rings.length < 36) {
            this.rings.push({ x: bm.tx, y: bm.ty, r: 8, max: bm.radius, col: bm.triple ? '#f43f5e' : '#fb923c' });
            this.rings.push({ x: bm.tx, y: bm.ty, r: 4, max: bm.radius * 0.62, col: '#fde047' });
          }
          if (bm.siegeCastleDmg && bm.siegeCastleDmg > 0 && sp.isSiege) {
            if (bKills > 0) {
              this.kills += bKills;
              this.goldAcc += bKills * sp.goldPerKill * this.effGoldMult();
            }
            const guardSuffix = this.hasLivingBoss() ? ' (🛡️-25%)' : '';
            if (!demo) {
              sfx.artillery();
              this.addShake(4.8);
            }
            swapPop(this.bombs, i);
            const catDmg = this.damageCastle(bm.siegeCastleDmg, bm.tx, SIEGE_GATE_Y + 4, demo, true);
            this.addPop(bm.tx, SIEGE_GATE_Y + 8, `🪨 WALL HIT -${formatGold(catDmg)}!${guardSuffix}`, '#fde047');
            if (this.mode === 'RESULT') return;
            continue;
          }
          if (bKills > 0) {
            this.kills += bKills;
            this.goldAcc += bKills * sp.goldPerKill * this.effGoldMult();
            this.addPop(bm.tx, bm.ty - 14, `💥 ${bKills} KO!`, '#fde047');
          } else {
            this.addPop(bm.tx, bm.ty - 12, bm.spawnFireZone ? '🌋 FIRE ZONE!' : '💥 BOOM!', '#fb923c');
          }
          if (!demo) {
            sfx.artillery();
            this.addShake(bm.triple ? 3.8 : 4.4);
          }
          if (bm.meteor && sp.isSiege && bm.ty <= SIEGE_GATE_Y + 52) {
            const cDmg = Math.round(bm.dmg * 3 * (bm.evolved ? 1.25 : 1) + this.castleMaxHP * (bm.evolved ? 0.022 : 0.018));
            swapPop(this.bombs, i);
            const metDmg = this.damageCastle(cDmg, bm.tx, SIEGE_GATE_Y + 4, demo, true);
            this.addPop(bm.tx, SIEGE_GATE_Y + 8, `${bm.evolved ? '🌋' : '☄️'} CASTLE HIT -${formatGold(metDmg)}!`, '#fde047');
            if (this.mode === 'RESULT') return;
            continue;
          }
        }
        swapPop(this.bombs, i);
      }
    }

    // Active poison gas clouds (periodic fixed-area DoT: normal 8 hits, evolved 10 hits + vuln + acid rupture)
    for (let i = this.poisonClouds.length - 1; i >= 0; i--) {
      const pc = this.poisonClouds[i];
      pc.rem -= dt;
      pc.tickCd -= dt;
      const remTicks = pc.ticksLeft ?? 0;
      if (pc.tickCd <= 0 && remTicks > 0) {
        pc.tickCd += 0.5;
        pc.ticksLeft = remTicks - 1;
        const pr2 = pc.radius * pc.radius;
        let pKills = 0;
        for (let j = 0; j < this.red.length; j++) {
          const rr = this.red[j];
          if (rr.dead) continue;
          const dx = rr.x - pc.x;
          const dy = rr.y - pc.y;
          if (dx * dx + dy * dy <= pr2) {
            if (pc.evolved) {
              rr.poisonVulnTimer = Math.max(rr.poisonVulnTimer ?? 0, 0.7);
            }
            const pcPct =
              rr.isBoss || rr.bossType === 'colossus' || rr.bossType === 'golem'
                ? rr.maxHp * (pc.evolved ? 0.0045 : 0.0035)
                : rr.isElite || rr.isMiniGolem
                  ? rr.maxHp * (pc.evolved ? 0.015 : 0.012)
                  : 0;
            if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
              this.damageColossus(rr, pc.dmg * 1.5 * this.mAtk() + pcPct, demo);
              if (this.mode === 'RESULT') return;
            } else {
              rr.hp -= ((rr.isBoss ? pc.dmg * 1.5 : pc.dmg) * this.mAtk() + pcPct) * this.vulnMult(rr);
              if (rr.hp <= 0) {
                rr.dead = true;
                pKills++;
                this.awardSpecialKill(rr, demo, 'Venom ');
                this.triggerAcidRupture(rr, demo, Boolean(pc.evolved));
              }
            }
          }
        }
        if (pKills > 0) {
          this.kills += pKills;
          this.goldAcc += pKills * sp.goldPerKill * this.effGoldMult();
        }
        if (this.rings.length < 36) {
          this.rings.push({ x: pc.x, y: pc.y, r: 10, max: pc.radius, col: pc.evolved ? '#a3e635' : '#84cc16' });
        }
      }
      if (pc.rem <= 0 && (pc.ticksLeft ?? 0) <= 0) {
        swapPop(this.poisonClouds, i);
      }
    }

    // Active evolved meteor fire zones (3s burning lava pools, 0.5s tick, 3 dmg / 4.5 boss)
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      fz.rem -= dt;
      fz.tickCd -= dt;
      if (fz.tickCd <= 0 && fz.rem > 0) {
        fz.tickCd += 0.5;
        const fr2 = fz.radius * fz.radius;
        let fzKills = 0;
        for (let j = 0; j < this.red.length; j++) {
          const rr = this.red[j];
          if (rr.dead) continue;
          const dx = rr.x - fz.x;
          const dy = rr.y - fz.y;
          if (dx * dx + dy * dy <= fr2) {
            const tickDmg = (rr.isBoss || rr.bossType === 'colossus' || rr.bossType === 'golem' ? fz.dmg * 1.5 : fz.dmg) * this.mAtk();
            if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
              this.damageColossus(rr, tickDmg, demo);
              if (this.mode === 'RESULT') return;
            } else {
              rr.hp -= tickDmg * this.vulnMult(rr);
              if (rr.hp <= 0) {
                rr.dead = true;
                fzKills++;
                this.awardSpecialKill(rr, demo, 'Fire ');
                this.triggerAcidRupture(rr, demo);
              }
            }
          }
        }
        if (fzKills > 0) {
          this.kills += fzKills;
          this.goldAcc += fzKills * sp.goldPerKill * this.effGoldMult();
        }
        if (this.rings.length < 36) {
          this.rings.push({ x: fz.x, y: fz.y, r: 8, max: fz.radius * 0.85, col: '#f97316' });
        }
      }
      if (fz.rem <= 0) {
        swapPop(this.fireZones, i);
      }
    }

    // Castle Rampart Defense Volleys (Siege theme 4)
    if (sp.isSiege && !demo) {
      if ((this.castleVolleyCD -= dt) <= 0) {
        this.castleVolleyCD = this.castleHP < this.castleMaxHP * 0.5 ? 5.5 : 7.5;
        let upperPower = 0;
        for (let bi = 0; bi < this.blue.length; bi++) {
          const bu = this.blue[bi];
          if (!bu.dead && bu.y < NECK_Y - 10) upperPower += bu.power;
        }
        if (upperPower >= 6) {
          const targets: Array<{ x: number; y: number }> = [];
          const volleyCount = this.activeStage >= 35 ? 3 : 2;
          for (let pick = 0; pick < volleyCount; pick++) {
            let bestScore = 0;
            let bx = 210;
            let by = 260;
            const stepB = Math.max(1, Math.floor(this.blue.length / 26));
            for (let i = 0; i < this.blue.length; i += stepB) {
              const cand = this.blue[i];
              if (cand.dead || cand.y >= NECK_Y - 12) continue;
              let tooClose = false;
              for (const t0 of targets) {
                if ((cand.x - t0.x) * (cand.x - t0.x) + (cand.y - t0.y) * (cand.y - t0.y) < 55 * 55) {
                  tooClose = true;
                  break;
                }
              }
              if (tooClose) continue;
              let cluster = 0;
              for (let j = 0; j < this.blue.length; j += stepB) {
                const o = this.blue[j];
                if (o.dead || o.y >= NECK_Y) continue;
                const d2 = (o.x - cand.x) * (o.x - cand.x) + (o.y - cand.y) * (o.y - cand.y);
                if (d2 <= 34 * 34) cluster += o.power;
              }
              if (cluster > bestScore) {
                bestScore = cluster;
                bx = cand.x;
                by = cand.y;
              }
            }
            if (bestScore >= 3) {
              targets.push({ x: bx, y: by });
              this.castleVolleys.push({ tx: bx, ty: by, t: 0, dur: 0.95, radius: 34 });
            }
          }
        }
      }
    }
    for (let i = this.castleVolleys.length - 1; i >= 0; i--) {
      const cv = this.castleVolleys[i];
      cv.t += dt;
      if (cv.t >= cv.dur) {
        const cr2 = cv.radius * cv.radius;
        let remDmg = Math.round(10 * (1 + Math.max(0, this.activeStage - 5) * 0.09) * (sp.hard ? 1.15 : 1));
        for (let j = 0; j < this.blue.length && remDmg > 0; j++) {
          const bu = this.blue[j];
          if (bu.dead || bu.power <= 0) continue;
          const dx = bu.x - cv.tx;
          const dy = bu.y - cv.ty;
          if (dx * dx + dy * dy <= cr2) {
            const take = Math.min(bu.power, remDmg);
            bu.power = Math.max(0, bu.power - take / this.mHp());
            remDmg -= take;
            if (bu.power <= 0.01) {
              bu.power = 0;
              bu.dead = true;
              if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
            }
          }
        }
        if (this.rings.length < 36) {
          this.rings.push({ x: cv.tx, y: cv.ty, r: 6, max: cv.radius, col: '#ef4444' });
        }
        this.addPop(cv.tx, cv.ty - 12, '🔥 WALL SHOT!', '#fca5a5');
        if (!demo) {
          sfx.artillery();
          this.addShake(3.2);
        }
        swapPop(this.castleVolleys, i);
      }
    }

    // Weather Mutators: Thunderstorm (periodic lightning) & Hailstorm (upper-zone DoT)
    if (this.hasMut('thunderstorm')) {
      this.thunderFlashAlpha = Math.max(0, this.thunderFlashAlpha - dt * 12);
      if (this.timeSec >= this.nextThunderSec) {
        this.nextThunderSec = this.timeSec + 4.5;
        const maxY = sp.isHeroStage ? HERO_WALL_Y - 10 : NECK_Y + 24;
        let bestX = 0;
        let bestY = 0;
        let bestScore = -1;
        const bStep = Math.max(1, Math.floor(this.blue.length / 24));
        for (let i = 0; i < this.blue.length; i += bStep) {
          const cand = this.blue[i];
          if (cand.dead || cand.power <= 0 || cand.y >= maxY) continue;
          let sc = 0;
          for (let j = 0; j < this.blue.length; j += bStep) {
            const o = this.blue[j];
            if (o.dead || o.power <= 0 || o.y >= maxY) continue;
            const dx = o.x - cand.x;
            const dy = o.y - cand.y;
            if (dx * dx + dy * dy <= 34 * 34) sc += bStep;
          }
          if (sc > bestScore) {
            bestScore = sc;
            bestX = cand.x;
            bestY = cand.y;
          }
        }
        for (let hi = 0; hi < this.heroes.length; hi++) {
          const hr = this.heroes[hi];
          if (hr.dead || hr.y >= maxY) continue;
          let sc = 4;
          for (let j = 0; j < this.blue.length; j += bStep) {
            const o = this.blue[j];
            if (o.dead || o.power <= 0 || o.y >= maxY) continue;
            const dx = o.x - hr.x;
            const dy = o.y - hr.y;
            if (dx * dx + dy * dy <= 34 * 34) sc += bStep;
          }
          if (sc > bestScore) {
            bestScore = sc;
            bestX = hr.x;
            bestY = hr.y;
          }
        }
        if (bestScore < 0) {
          const ry = 210 + Math.random() * Math.max(40, maxY - 220);
          const wb = wallBounds(ti, ry);
          bestX = wb[0] + 24 + Math.random() * Math.max(20, wb[1] - wb[0] - 48);
          bestY = ry;
        }
        if (this.thunderStrikes.length < 6) {
          this.thunderStrikes.push({ x: bestX, y: bestY, t: 0, warnDur: 1.0, struck: false, fadeT: 0.25 });
        }
      }
      const tr2 = 34 * 34;
      for (let i = this.thunderStrikes.length - 1; i >= 0; i--) {
        const ts = this.thunderStrikes[i];
        if (!ts.struck) {
          ts.t += dt;
          if (ts.t >= ts.warnDur) {
            ts.struck = true;
            this.thunderFlashAlpha = 0.28;
            if (!demo) {
              sfx.thunderStrike();
              this.addShake(4.2);
            }
            let blueKilled = 0;
            for (let j = 0; j < this.blue.length && blueKilled < 12; j++) {
              const bu = this.blue[j];
              if (bu.dead || bu.power <= 0) continue;
              const dx = bu.x - ts.x;
              const dy = bu.y - ts.y;
              if (dx * dx + dy * dy <= tr2) {
                bu.power = 0;
                bu.dead = true;
                blueKilled++;
              }
            }
            for (let hi = 0; hi < this.heroes.length; hi++) {
              const hr = this.heroes[hi];
              if (hr.dead) continue;
              const dx = hr.x - ts.x;
              const dy = hr.y - ts.y;
              if (dx * dx + dy * dy <= tr2) {
                hr.hp -= Math.round(hr.max * 0.22);
                if (hr.hp <= 0) {
                  hr.dead = true;
                  this.addPop(hr.x, hr.y - 12, '💀 HERO FALLEN!', '#fca5a5');
                }
              }
            }
            for (let ri = 0; ri < this.rams.length; ri++) {
              const ram = this.rams[ri];
              if (ram.dead) continue;
              const dx = ram.x - ts.x;
              const dy = ram.y - ts.y;
              if (dx * dx + dy * dy <= tr2) {
                ram.hp -= Math.round(ram.max * 0.22);
                if (ram.hp <= 0) {
                  ram.dead = true;
                  this.addPop(ram.x, ram.y - 10, '💥 RAM DESTROYED!', '#fca5a5');
                }
              }
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: ts.x, y: ts.y, r: 8, max: 38, col: '#fef08a' });
            }
            this.addPop(ts.x, ts.y - 12, '⛈️ LIGHTNING!', '#fef08a');
          }
        } else {
          ts.fadeT -= dt;
          if (ts.fadeT <= 0) swapPop(this.thunderStrikes, i);
        }
      }
    }

    if (this.hasMut('hailstorm')) {
      const hailMaxY = sp.isHeroStage ? HERO_WALL_Y - 6 : NECK_Y + 20;
      this.hailTickAcc += dt;
      while (this.hailTickAcc >= 1.0) {
        this.hailTickAcc -= 1.0;
        for (let j = 0; j < this.blue.length; j++) {
          const bu = this.blue[j];
          if (bu.dead || bu.power <= 0 || bu.y >= hailMaxY) continue;
          bu.power = Math.max(0, bu.power - 0.35 / this.mHp());
          if (bu.power <= 0.01) {
            bu.power = 0;
            bu.dead = true;
          }
        }
        const heroHailRate = sp.isHeroStage ? 0.012 : 0.022;
        for (let hi = 0; hi < this.heroes.length; hi++) {
          const hr = this.heroes[hi];
          if (hr.dead || hr.y >= hailMaxY) continue;
          hr.hp -= hr.max * heroHailRate;
          if (hr.hp <= 0) {
            hr.dead = true;
            this.addPop(hr.x, hr.y - 12, '🌨️ FELL TO HAIL!', '#bae6fd');
          }
        }
        for (let ri = 0; ri < this.rams.length; ri++) {
          const ram = this.rams[ri];
          if (ram.dead || ram.y >= hailMaxY) continue;
          ram.hp -= ram.max * 0.022;
          if (ram.hp <= 0) {
            ram.dead = true;
            this.addPop(ram.x, ram.y - 10, '💥 RAM DESTROYED!', '#bae6fd');
          }
        }
      }
    }

    // Flying Giant Golem Boulders -> land as destructible BoulderPile obstacles
    for (let i = this.golemBoulders.length - 1; i >= 0; i--) {
      const gb = this.golemBoulders[i];
      gb.t += dt;
      if (gb.t >= gb.dur) {
        if (!this.isLaneBlockedByBoulder(gb.laneIdx)) {
          const bHp = Math.max(14, Math.round(sp.cHP * 0.5));
          this.boulders.push({ laneIdx: gb.laneIdx, wx: gb.tx, wy: gb.ty, hp: bHp, maxHp: bHp });
          this.underlayDirty = true;
        }
        const bSplashFlat = 6 + Math.max(0, this.activeStage - 25) * 0.3;
        for (let bi = 0; bi < this.blue.length; bi++) {
          const bu = this.blue[bi];
          if (bu.dead || bu.power <= 0) continue;
          const dx = bu.x - gb.tx;
          const dy = bu.y - gb.ty;
          if (dx * dx + dy * dy <= 36 * 36) {
            const splashDmg = bSplashFlat / this.mHp() + bu.power * 0.25;
            bu.power = Math.max(0, bu.power - splashDmg);
            if (bu.power <= 0.01) {
              bu.power = 0;
              bu.dead = true;
              if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
            }
          }
        }
        if (this.rings.length < 36) {
          this.rings.push({ x: gb.tx, y: gb.ty, r: 8, max: 42, col: '#f97316' });
        }
        this.addPop(gb.tx, gb.ty - 16, '🪨 LANE BLOCKED!', '#fed7aa');
        if (!demo) {
          sfx.artillery();
          this.addShake(4.0);
        }
        swapPop(this.golemBoulders, i);
      }
    }

    if ((ti === 1 || (ti === 7 && !this.isLaneBlockedByBoulder(0))) && this.turHP <= 0) {
      const turSrcX = ti === 7 ? 82 : 318;
      if ((this.turCD -= dt) <= 0) {
        this.turCD = sp.turInterval;
        // Spawn turret reinforcements right before the bottleneck
        const nbT = wallBounds(ti, NECK_Y + 12);
        const spanT = Math.max(40, nbT[1] - nbT[0] - 28);
        this.addPop((nbT[0] + nbT[1]) * 0.5, NECK_Y + 8, `🔥 TURRET SUPPORT +${sp.turReinforce}`, '#fde047');
        if (this.tracers.length < 18) {
          this.tracers.push({
            x1: turSrcX,
            y1: PROP_Y - 18,
            x2: (nbT[0] + nbT[1]) * 0.5,
            y2: NECK_Y + 12,
            t: 0.2,
            maxT: 0.2,
          });
        }
        const cols = 3;
        for (let m = 0; m < sp.turReinforce; m++) {
          const tx = nbT[0] + 14 + ((m % cols) / (cols - 1)) * spanT + (Math.random() - 0.5) * 6;
          const ty = NECK_Y + 8 + Math.floor(m / cols) * 7;
          this.spawnBlue(tx, ty, ti === 7 ? 'C' : 'CENTER', true, false);
        }
      }
      if ((this.turShellCD -= dt) <= 0 && this.red.length > 0) {
        this.turShellCD = Math.max(2.0, 2.7 - Math.floor((s.stage - 1) / 5) * 0.15);
        // Fire strategic anti-armor AoE shells at highest-priority threats (lowest Y / high HP)
        const picks: RedUnit[] = [];
        for (let sIdx = 0; sIdx < sp.turShells; sIdx++) {
          let best: RedUnit | null = null;
          let bestScore = -1e9;
          for (let j = 0; j < this.red.length; j++) {
            const cand = this.red[j];
            if (cand.dead || cand.y > NECK_Y + 62) continue;
            let tooClose = false;
            for (let p = 0; p < picks.length; p++) {
              const dxp = cand.x - picks[p].x;
              const dyp = cand.y - picks[p].y;
              if (dxp * dxp + dyp * dyp < 46 * 46) {
                tooClose = true;
                break;
              }
            }
            if (tooClose) continue;
            const score = cand.y + cand.hp * 26;
            if (score > bestScore) {
              bestScore = score;
              best = cand;
            }
          }
          if (best) picks.push(best);
        }
        let blastKills = 0;
        const blastR2 = 30 * 30;
        for (let p = 0; p < picks.length; p++) {
          const tx = picks[p].x;
          const ty = picks[p].y;
          if (this.tracers.length < 18) {
            this.tracers.push({ x1: turSrcX, y1: PROP_Y - 16, x2: tx, y2: ty, t: 0.24, maxT: 0.24 });
          }
          if (this.rings.length < 36) {
            this.rings.push({ x: tx, y: ty, r: 6, max: 30, col: '#fbbf24' });
          }
          for (let j = 0; j < this.red.length; j++) {
            const rr = this.red[j];
            if (rr.dead) continue;
            const dxb = rr.x - tx;
            const dyb = rr.y - ty;
            if (dxb * dxb + dyb * dyb <= blastR2) {
              if (rr.bossType === 'colossus' || rr.bossType === 'golem') {
                this.damageColossus(rr, sp.turShellDmg * this.mAtk(), demo);
                if (this.mode === 'RESULT') return;
              } else {
                rr.hp -= sp.turShellDmg * this.mAtk();
                if (rr.hp <= 0) {
                  rr.dead = true;
                  blastKills++;
                  this.awardSpecialKill(rr, demo, 'Turret ');
                }
              }
            }
          }
        }
        if (picks.length > 0 && !demo) {
          sfx.artillery();
          this.addShake(2.6);
        }
        if (blastKills > 0) {
          this.kills += blastKills;
          this.goldAcc += blastKills * sp.goldPerKill * this.effGoldMult();
          this.addPop(turSrcX, NECK_Y - 2, `💥 TURRET ${blastKills} KO`, '#fde047');
        }
      }
    }

    this.grid.ensureCap(Math.max(this.red.length, this.blue.length));
    this.grid.indexAiRed(this.red);

    let maxRY = -1;
    let lkCnt = 0;
    let lkX = 0;
    let lkY = 0;
    let hasBluePast = false;
    for (let i = 0; i < this.blue.length; i++) {
      if (!this.blue[i].dead && this.blue[i].y < NECK_Y) {
        hasBluePast = true;
        break;
      }
    }
    for (let h0 = 0; h0 < this.heroes.length; h0++) {
      if (!this.heroes[h0].dead && this.heroes[h0].y < NECK_Y) hasBluePast = true;
    }
    for (let rm0 = 0; rm0 < this.rams.length; rm0++) {
      if (!this.rams[rm0].dead && this.rams[rm0].y < NECK_Y) hasBluePast = true;
    }
    for (let i = 0; i < this.red.length; i++) {
      const r0 = this.red[i];
      if (r0.dead) continue;
      if (r0.y > maxRY) maxRY = r0.y;
      if (r0.y > NECK_Y - 12) {
        lkCnt++;
        lkX += r0.x;
        lkY += r0.y;
      }
    }
    let vanX = 210;
    let vanY = 220;
    if (this.red.length) {
      let vxS = 0;
      let vyS = 0;
      let vC = 0;
      for (let i = 0; i < this.red.length; i++) {
        const r1 = this.red[i];
        if (!r1.dead && r1.y >= maxRY - 34) {
          vxS += r1.x;
          vyS += r1.y;
          vC++;
        }
      }
      if (vC) {
        vanX = vxS / vC;
        vanY = vyS / vC;
      }
    }
    if (lkCnt) {
      lkX /= lkCnt;
      lkY /= lkCnt;
    } else {
      lkX = vanX;
      lkY = vanY;
    }

    let bannerPropBonus = s.equippedHero === 'bannerman' ? 0.15 : 0;
    for (let hi = 0; hi < this.heroes.length; hi++) {
      const hr = this.heroes[hi];
      if (!hr.dead && hr.heroType === 'bannerman') {
        bannerPropBonus = Math.max(
          bannerPropBonus,
          getHeroStats('bannerman', s.heroLv?.bannerman ?? 1).propAuraBonus,
        );
        break;
      }
    }
    const rDmg =
      getRopeDmg(s.upg.rope) *
      this.cardPropMult *
      canSt.propMult *
      (1 + bannerPropBonus) *
      (this.hasMut('iron_front') ? 1.35 : 1) *
      (1 + (this.mAtk() - 1) * 0.35);
    const marchMult = getMarchMult(s.upg.march);
    const nbP = wallBounds(ti, NECK_Y);
    const pMid = (nbP[0] + nbP[1]) * 0.5;
    const pHalf = (nbP[1] - nbP[0] - 16) * 0.5;
    const isFourLane = ti === 3 || ti === 4 || ti === 5;
    const isFiveLane = ti === 7;

    const blueCount = this.blue.length;
    for (let i = 0; i < blueCount; i++) {
      const b = this.blue[i];
      if (b.dead) continue;
      b.prevY = b.y;

      // ti === 7 Boulder Pile top-priority collision (blocks lane entry & prop charging)
      if (isFiveLane && this.boulders.length > 0 && b.y >= SEAL_TOP + 2) {
        const bLane =
          b.originLane === 'A'
            ? 0
            : b.originLane === 'B'
              ? 1
              : b.originLane === 'C'
                ? 2
                : b.originLane === 'D'
                  ? 3
                  : 4;
        let hitBoulder = false;
        for (let bi = this.boulders.length - 1; bi >= 0; bi--) {
          const bp = this.boulders[bi];
          if (bp.laneIdx === bLane && bp.hp > 0 && b.y <= bp.wy + 20) {
            hitBoulder = true;
            b.dead = true;
            bp.hp = Math.max(0, bp.hp - rDmg * this.propPowerScale(b.power));
            this.underlayDirty = true;
            if (this.rings.length < 36) {
              this.rings.push({ x: bp.wx, y: bp.wy, r: 4, max: 16, col: '#f97316' });
            }
            if (bp.hp <= 0) {
              if (this.rings.length < 36) {
                this.rings.push({ x: bp.wx, y: bp.wy, r: 8, max: 38, col: '#fde047' });
              }
              this.addPop(bp.wx, bp.wy - 22, '🪨 RUBBLE CLEARED!', '#fde047');
              if (!demo) {
                sfx.ropeBreak();
                this.addShake(3.8);
              }
              swapPop(this.boulders, bi);
            }
            break;
          }
        }
        if (hitBoulder) continue;
      }

      if (b.originLane === 'LEFT' && this.lRope > 0 && b.y <= ROPE_Y + 6 && b.prevY >= ROPE_Y - 6) {
        this.lRope = Math.max(0, this.lRope - rDmg * this.propPowerScale(b.power));
        this.underlayDirty = true;
        b.dead = true;
        this.rings.push({ x: b.x, y: ROPE_Y, r: 3, max: 14, col: '#fde047' });
        if (this.lRope <= 0) {
          this.addPop(104, ROPE_Y - 18, 'LEFT OPEN!', '#60a5fa');
          if (!demo) {
            sfx.ropeBreak();
            this.addShake(3.5);
          }
        }
        continue;
      }
      if (
        (b.originLane === 'CENTER' || b.originLane === 'C') &&
        this.cRope > 0 &&
        b.y <= ROPE_Y + 6 &&
        b.prevY >= ROPE_Y - 6
      ) {
        this.cRope = Math.max(0, this.cRope - rDmg * this.propPowerScale(b.power));
        this.underlayDirty = true;
        b.dead = true;
        this.rings.push({ x: b.x, y: ROPE_Y, r: 3, max: 15, col: '#fde047' });
        if (this.cRope <= 0) {
          this.addPop(
            isFiveLane ? 210 : isFourLane ? 248.5 : 210,
            ROPE_Y - 18,
            isFourLane || isFiveLane ? '⚡ LANE C OPEN!' : '⚡ CENTER OPEN!',
            '#c084fc',
          );
          if (!demo) {
            sfx.ropeBreak();
            this.addShake(4.2);
          }
        }
        continue;
      }
      if (
        ti === 1 &&
        ((b.originLane === 'RIGHT' && b.y <= PROP_Y + 22) ||
          (b.y <= PROP_Y + 22 && b.y >= SEAL_TOP + 2 && b.x >= DIV_R))
      ) {
        b.dead = true;
        this.rings.push({ x: 318, y: PROP_Y, r: 4, max: 16, col: '#fde047' });
        if (this.turHP > 0) {
          this.turHP = Math.max(0, this.turHP - rDmg * this.propPowerScale(b.power));
          this.underlayDirty = true;
          if (this.turHP <= 0) {
            this.addPop(318, PROP_Y - 30, '⚡ TURRET CAPTURED!', '#fde047');
            if (!demo) {
              sfx.ropeBreak();
              this.addShake(4.8);
            }
          }
        } else {
          // Overcharge captured turret slightly when shooting the sealed turret bay
          const rawGain = 0.06 * this.propPowerScale(b.power);
          const gain = Math.min(rawGain, this.turOverchargeBudget);
          if (gain > 0) {
            this.turOverchargeBudget -= gain;
            this.turCD = Math.max(0, this.turCD - gain);
            this.turShellCD = Math.max(0, this.turShellCD - gain * 1.3);
          }
        }
        continue;
      }
      if (
        ti === 2 &&
        ((b.originLane === 'RIGHT' && b.y <= PROP_Y + 18) ||
          (b.y <= PROP_Y + 18 && b.y >= SEAL_TOP + 2 && b.x >= DIV_R))
      ) {
        this.consumeShrineSoldier(b, rDmg * this.propPowerScale(b.power), sp);
        continue;
      }
      if (
        ti === 3 &&
        ((b.originLane === 'A' && b.y <= PROP_Y + 20) ||
          (b.y <= PROP_Y + 20 && b.y >= SEAL_TOP + 2 && b.x <= DIV4_1))
      ) {
        this.hitBombPropA(b, rDmg, sp);
        continue;
      }
      if (
        ti === 3 &&
        ((b.originLane === 'D' && b.y <= PROP_Y + 20) ||
          (b.y <= PROP_Y + 20 && b.y >= SEAL_TOP + 2 && b.x >= DIV4_3))
      ) {
        this.hitBombPropD(b, rDmg, sp);
        continue;
      }
      if (
        ti === 4 &&
        ((b.originLane === 'A' && b.y <= PROP_Y + 20) ||
          (b.y <= PROP_Y + 20 && b.y >= SEAL_TOP + 2 && b.x <= DIV4_1))
      ) {
        this.hitCatapultProp(b, rDmg, sp);
        continue;
      }
      if (
        ti === 4 &&
        ((b.originLane === 'D' && b.y <= PROP_Y + 20) ||
          (b.y <= PROP_Y + 20 && b.y >= SEAL_TOP + 2 && b.x >= DIV4_3))
      ) {
        this.hitRamProp(b, rDmg, sp);
        continue;
      }
      if (
        ti === 5 &&
        ((b.originLane === 'A' && b.y <= PROP_Y + 24) ||
          (b.y <= PROP_Y + 24 && b.y >= SEAL_TOP + 2 && b.x <= DIV4_1))
      ) {
        b.dead = true;
        this.underlayDirty = true;
        if (this.rings.length < 36) this.rings.push({ x: 94.5, y: PROP_Y, r: 4, max: 16, col: '#f43f5e' });
        this.bombDHP = Math.max(0, this.bombDHP - rDmg * this.propPowerScale(b.power));
        if (this.bombDHP <= 0) {
          this.bombDHP = sp.bombDHp;
          this.bombDMax = sp.bombDHp;
          const bombRad = Math.round(sp.bombRadius * 1.35);
          this.launchBomb(sp.bombDmg, bombRad, true);
          this.pendingBombs.push(
            { delay: 0.38, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 2 },
            { delay: 0.76, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 3 },
          );
          this.addPop(94.5, PROP_Y - 28, '💥 TRIPLE BOMB ONLINE!', '#fda4af');
          if (!demo) {
            sfx.ropeBreak();
            this.addShake(3.6);
          }
        }
        continue;
      }
      if (
        ti === 5 &&
        ((b.originLane === 'D' && b.y <= PROP_Y + 24) ||
          (b.y <= PROP_Y + 24 && b.y >= SEAL_TOP + 2 && b.x >= DIV4_3))
      ) {
        b.dead = true;
        this.underlayDirty = true;
        if (this.rings.length < 36) this.rings.push({ x: 325.5, y: PROP_Y - 8, r: 4, max: 18, col: '#93c5fd' });
        this.shrine = Math.max(0, this.shrine - rDmg * this.propPowerScale(b.power));
        if (this.shrine <= 0) {
          this.shrine = sp.shrineMax;
          const hx = this.getOpenHeroLaneX(5);
          this.spawnEquippedHero(sp, hx, CAN_Y - 16, false, '');
          if (!demo) {
            sfx.heroSpawn();
            this.addShake(3.8);
          }
        }
        continue;
      }
      if (ti === 5 && (b.originLane === 'A' || b.originLane === 'D') && b.y < SEAL_TOP + 4) {
        b.dead = true;
        continue;
      }
      // ti === 7 (5-lane Ancient Stone Fortress): Bay A Turret (@82), Bay D Triple Bomb (@274), Bay E Hero Shrine (@338)
      if (
        ti === 7 &&
        ((b.originLane === 'A' && b.y <= PROP_Y + 24) ||
          (b.y <= PROP_Y + 24 && b.y >= SEAL_TOP + 2 && b.x <= DIV5_1))
      ) {
        b.dead = true;
        if (this.rings.length < 36) this.rings.push({ x: 82, y: PROP_Y, r: 4, max: 16, col: '#fde047' });
        if (this.turHP > 0) {
          this.turHP = Math.max(0, this.turHP - rDmg * this.propPowerScale(b.power));
          this.underlayDirty = true;
          if (this.turHP <= 0) {
            this.addPop(82, PROP_Y - 30, '⚡ TURRET CAPTURED!', '#fde047');
            if (!demo) {
              sfx.ropeBreak();
              this.addShake(4.8);
            }
          }
        } else {
          const rawGain = 0.06 * this.propPowerScale(b.power);
          const gain = Math.min(rawGain, this.turOverchargeBudget);
          if (gain > 0) {
            this.turOverchargeBudget -= gain;
            this.turCD = Math.max(0, this.turCD - gain);
            this.turShellCD = Math.max(0, this.turShellCD - gain * 1.3);
          }
        }
        continue;
      }
      if (
        ti === 7 &&
        ((b.originLane === 'D' && b.y <= PROP_Y + 24) ||
          (b.y <= PROP_Y + 24 && b.y >= SEAL_TOP + 2 && b.x >= DIV5_3 && b.x <= DIV5_4))
      ) {
        b.dead = true;
        this.underlayDirty = true;
        if (this.rings.length < 36) this.rings.push({ x: 274, y: PROP_Y, r: 4, max: 16, col: '#f43f5e' });
        this.bombDHP = Math.max(0, this.bombDHP - rDmg * this.propPowerScale(b.power));
        if (this.bombDHP <= 0) {
          this.bombDHP = sp.bombDHp;
          this.bombDMax = sp.bombDHp;
          const bombRad = Math.round(sp.bombRadius * 1.35);
          this.launchBomb(sp.bombDmg, bombRad, true);
          this.pendingBombs.push(
            { delay: 0.38, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 2 },
            { delay: 0.76, dmg: sp.bombDmg, radius: bombRad, triple: true, seq: 3 },
          );
          this.addPop(274, PROP_Y - 28, '💥 TRIPLE BOMB ONLINE!', '#fda4af');
          if (!demo) {
            sfx.ropeBreak();
            this.addShake(3.6);
          }
        }
        continue;
      }
      if (
        ti === 7 &&
        ((b.originLane === 'E' && b.y <= PROP_Y + 24) ||
          (b.y <= PROP_Y + 24 && b.y >= SEAL_TOP + 2 && b.x >= DIV5_4))
      ) {
        b.dead = true;
        this.underlayDirty = true;
        if (this.rings.length < 36) this.rings.push({ x: 338, y: PROP_Y - 8, r: 4, max: 18, col: '#93c5fd' });
        this.shrine = Math.max(0, this.shrine - rDmg * this.propPowerScale(b.power));
        if (this.shrine <= 0) {
          this.shrine = sp.shrineMax;
          const hx = this.getOpenHeroLaneX(7);
          this.spawnEquippedHero(sp, hx, CAN_Y - 16, false, '');
          if (!demo) {
            sfx.heroSpawn();
            this.addShake(3.8);
          }
        }
        continue;
      }
      if (
        ti === 7 &&
        (b.originLane === 'A' || b.originLane === 'D' || b.originLane === 'E') &&
        b.y < SEAL_TOP + 4
      ) {
        b.dead = true;
        continue;
      }

      const bSpd = (b.y > DIV_BOT + 10 ? 162.8 : 58.0) * marchMult * this.cardSpeedMult;
      let vx = 0;
      let vy = -bSpd;
      if (b.y > DIV_TOP) {
        if (isFiveLane) {
          if (b.originLane === 'A') b.x = Math.max(54, Math.min(DIV5_1 - 5, b.x));
          else if (b.originLane === 'B') b.x = Math.max(DIV5_1 + 5, Math.min(DIV5_2 - 5, b.x));
          else if (b.originLane === 'C') b.x = Math.max(DIV5_2 + 5, Math.min(DIV5_3 - 5, b.x));
          else if (b.originLane === 'D') b.x = Math.max(DIV5_3 + 5, Math.min(DIV5_4 - 5, b.x));
          else b.x = Math.max(DIV5_4 + 5, Math.min(366, b.x));
        } else if (isFourLane) {
          if (b.originLane === 'A') b.x = Math.max(58, Math.min(DIV4_1 - 5, b.x));
          else if (b.originLane === 'B') b.x = Math.max(DIV4_1 + 5, Math.min(DIV4_2 - 5, b.x));
          else if (b.originLane === 'C') b.x = Math.max(DIV4_2 + 5, Math.min(DIV4_3 - 5, b.x));
          else b.x = Math.max(DIV4_3 + 5, Math.min(362, b.x));
        } else {
          if (b.originLane === 'LEFT') b.x = Math.max(58, Math.min(DIV_L - 5, b.x));
          else if (b.originLane === 'CENTER') b.x = Math.max(DIV_L + 5, Math.min(DIV_R - 5, b.x));
          else b.x = Math.max(DIV_R + 5, Math.min(362, b.x));
        }
      } else if (b.y > NECK_Y) {
        vx = (pMid + b.spread * pHalf - b.x) * 4.2;
        if (lkCnt > 0 && Math.abs(lkY - b.y) < 48) {
          const pd = Math.hypot(lkX - b.x, lkY - b.y) || 1;
          vx = ((lkX - b.x) / pd) * bSpd * 0.85;
        }
      } else if (this.red.length || sp.isSiege) {
        const bcx = (b.x / AI_CELL) | 0;
        const bcy = (b.y / AI_CELL) | 0;
        let vIdx = -1;
        let bestY = -1e9;
        let chk = 0;
        for (let dy = -2; dy <= 2 && chk < 18; dy++) {
          const ny = bcy + dy;
          if (ny < 0 || ny >= AI_GH) continue;
          for (let dx = -2; dx <= 2 && chk < 18; dx++) {
            const nx = bcx + dx;
            if (nx < 0 || nx >= AI_GW) continue;
            for (let rj = this.grid.aiRH[ny * AI_GW + nx]; rj !== -1 && chk < 18; rj = this.grid.aiRN[rj]) {
              const cr = this.red[rj];
              if (cr.dead) continue;
              chk++;
              const d2 = (cr.x - b.x) * (cr.x - b.x) + (cr.y - b.y) * (cr.y - b.y);
              if (d2 <= 115 * 115) {
                const pri = cr.y - Math.sqrt(d2) * 0.18;
                if (pri > bestY) {
                  bestY = pri;
                  vIdx = rj;
                }
              }
            }
          }
        }
        if (vIdx !== -1) {
          const tr = this.red[vIdx];
          const td = Math.hypot(tr.x - b.x, tr.y - b.y) || 1;
          vx = ((tr.x - b.x) / td) * 58.0;
          vy = ((tr.y - b.y) / td) * 58.0;
        } else if (sp.isSiege && b.y < SIEGE_GATE_Y + 56) {
          const gateAimX = Math.max(115, Math.min(305, b.x));
          const gateAimY = SIEGE_GATE_Y + 2;
          const gd = Math.hypot(gateAimX - b.x, gateAimY - b.y) || 1;
          vx = ((gateAimX - b.x) / gd) * 58.0;
          vy = Math.min(-32, ((gateAimY - b.y) / gd) * 58.0);
        } else if (lkCnt > 0 && b.y > 235) {
          const ld = Math.hypot(lkX - b.x, lkY - b.y) || 1;
          vx = ((lkX - b.x) / ld) * 58.0;
          vy = ((lkY - b.y) / ld) * 58.0;
        } else if (sp.isSiege && !this.red.length) {
          const gateAimX = Math.max(115, Math.min(305, b.x));
          const gateAimY = SIEGE_GATE_Y + 2;
          const gd = Math.hypot(gateAimX - b.x, gateAimY - b.y) || 1;
          vx = ((gateAimX - b.x) / gd) * 58.0;
          vy = Math.min(-32, ((gateAimY - b.y) / gd) * 58.0);
        } else {
          const wf = wallBounds(ti, Math.max(140, vanY));
          const aimX = Math.max(wf[0] + 10, Math.min(wf[1] - 10, vanX + b.spread * (wf[1] - wf[0] - 22) * 0.38));
          const ad = Math.hypot(aimX - b.x, vanY - b.y) || 1;
          vx = ((aimX - b.x) / ad) * 50;
          vy = Math.min(-24, ((vanY - b.y) / ad) * 58.0);
        }
      }
      b.prevX = b.x;
      const imprintSpd = b.windImprint === 'blue' ? 1.25 : b.windImprint === 'red' ? 0.75 : 1.0;
      const bannerSpd = b.bannerBuffed ? 1.2 : 1.0;
      const egSpd = b.eliteGuard ? 1.15 : 1.0;
      b.x += vx * imprintSpd * bannerSpd * egSpd * dt;
      b.y += vy * imprintSpd * bannerSpd * egSpd * dt;

      const wzImp = !b.dead && !b.windImprint ? this.getWindZoneAt(b.x, b.y) : null;
      if (wzImp) {
        if (wzImp.kind === 'tailwind') {
          b.windImprint = 'blue';
          const windHpAdd = Math.max(2, Math.round(b.power * 0.35));
          b.power = Math.min(64, b.power + windHpAdd);
          if (this.rings.length < 36 && Math.random() < 0.25) {
            this.rings.push({ x: b.x, y: b.y, r: 3, max: 14, col: '#38bdf8' });
          }
        } else {
          b.windImprint = 'red';
          if (b.power <= 1) {
            if (Math.random() < 0.4) {
              b.dead = true;
              if (this.rings.length < 36) {
                this.rings.push({ x: b.x, y: b.y, r: 3, max: 14, col: '#f43f5e' });
              }
            }
          } else {
            b.power = Math.max(1, Math.floor(b.power * 0.5));
          }
          if (b.dead) continue;
        }
      }

      if (
        !b.dead &&
        this.goblin.active &&
        Math.abs(b.y - GOBLIN_Y) <= 18 &&
        Math.abs(b.x - this.goblin.x) <= 24
      ) {
        b.dead = true;
        this.goblin.hp -= rDmg * this.propPowerScale(b.power);
        this.goblin.flash = 1;
        if (this.rings.length < 36 && Math.random() < 0.35) {
          this.rings.push({ x: this.goblin.x, y: GOBLIN_Y, r: 4, max: 18, col: '#facc15' });
        }
        if (this.goblin.hp <= 0) {
          this.goblin.active = false;
          this.nextGoblinSec = this.timeSec + (this.hasMut('gold_frenzy') ? 11 : 19);
          this.goblinFeverTimer = 7.0;
          this.rings.push({ x: this.goblin.x, y: GOBLIN_Y, r: 12, max: 72, col: '#facc15' });
          this.rings.push({ x: this.goblin.x, y: GOBLIN_Y, r: 6, max: 46, col: '#fef08a' });
          if (sp.isHeroStage) {
            const clsPool: UnitHeroType[] = ['paladin', 'archmage', 'lancer'];
            const pickCls = clsPool[Math.floor(Math.random() * clsPool.length)] ?? 'paladin';
            this.spawnArenaHero(sp, pickCls, 210, HERO_WALL_Y - 14, false, '💰 Goblin: ');
            this.addPop(this.goblin.x, GOBLIN_Y - 22, '💰 HERO + 7s GOLD FEVER!', '#fef08a');
            if (!demo) {
              this.cb.onBanner?.('💰 Gold Goblin slain! Hero summoned & 7s Gold Fever!');
              sfx.goblinKill();
              this.addShake(4.2);
            }
          } else {
            const hx = this.getOpenHeroLaneX(ti);
            this.spawnEquippedHero(sp, hx, CAN_Y - 18, false, '');
            const hDef = HERO_MAP[s.equippedHero ?? 'paladin'] ?? HERO_MAP.paladin;
            this.addPop(this.goblin.x, GOBLIN_Y - 22, `${hDef.icon} ${hDef.name} + 7s GOLD FEVER!`, '#fef08a');
            if (!demo) {
              this.cb.onBanner?.(`💰 Gold Goblin slain! ${hDef.name} summoned & 7s Gold Fever!`);
              sfx.goblinKill();
              this.addShake(4.2);
            }
          }
        }
      }
      if (sp.isHeroStage && !b.dead) {
        if (b.originLane === 'LEFT') b.x = Math.max(60, Math.min(DIV_L - 6, b.x));
        else if (b.originLane === 'RIGHT') b.x = Math.max(DIV_R + 6, Math.min(360, b.x));
        else b.x = Math.max(DIV_L + 6, Math.min(DIV_R - 6, b.x));
        if (b.y <= HERO_SHRINE_Y + 18) {
          b.dead = true;
          const si = b.originLane === 'LEFT' ? 0 : b.originLane === 'CENTER' ? 1 : 2;
          this.heroShrines[si] = Math.max(0, this.heroShrines[si] - Math.max(0.5, rDmg * this.propPowerScale(b.power)));
          this.underlayDirty = true;
          const sx = si === 0 ? 104 : si === 1 ? 210 : 316;
          if (this.rings.length < 36 && Math.random() < 0.35) {
            this.rings.push({
              x: sx,
              y: HERO_SHRINE_Y,
              r: 4,
              max: 16,
              col: si === 0 ? '#60a5fa' : si === 1 ? '#c084fc' : '#34d399',
            });
          }
          if (this.heroShrines[si] <= 0) {
            this.heroShrines[si] = this.heroShrineMax[si];
            const hType: UnitHeroType = si === 0 ? 'paladin' : si === 1 ? 'archmage' : 'lancer';
            this.spawnArenaHero(sp, hType, sx, HERO_WALL_Y - 14, false, '');
          }
          continue;
        }
        if (b.y < HERO_WALL_Y) {
          b.y = HERO_WALL_Y;
          b.dead = true;
          continue;
        }
      }
      const bannerReady = this.movingBannerActive && (!this.gimmicks.cursedBanner || this.cursedBannerSpawned);
      const isCursedNow = bannerReady && this.gimmicks.cursedBanner && this.bannerPurifiedTimer <= 0;
      if (isCursedNow) {
        if (
          !b.dead &&
          b.y <= MOVING_BANNER_Y + 6 &&
          b.prevY >= MOVING_BANNER_Y - 6 &&
          Math.abs(b.x - this.bannerX) <= this.bannerHalfW + 4
        ) {
          b.dead = true;
          this.cursedIdleTimer = 0;
          this.bannerPurifyHp = Math.max(0, this.bannerPurifyHp - rDmg * this.propPowerScale(b.power));
          if (this.rings.length < 36) {
            this.rings.push({ x: b.x, y: MOVING_BANNER_Y, r: 4, max: 16, col: '#f43f5e' });
          }
          if (this.bannerPurifyHp <= 0) {
            this.bannerPurifiedTimer = 4.5;
            this.rings.push({ x: this.bannerX, y: MOVING_BANNER_Y, r: 10, max: 52, col: '#fde047' });
            this.addPop(this.bannerX, MOVING_BANNER_Y - 18, '✨ PURIFIED! x2 FOR 4.5s!', '#fde047');
            if (!demo) {
              sfx.ropeBreak();
              this.addShake(3.2);
            }
          }
        }
      } else if (
        !b.dead &&
        bannerReady &&
        !b.bannerUsed &&
        b.prevY >= MOVING_BANNER_Y &&
        b.y < MOVING_BANNER_Y &&
        Math.abs(b.x - this.bannerX) <= this.bannerHalfW
      ) {
        if (!this.gimmicks.cursedBanner) {
          const minusDmg = sp.minusBannerDmg;
          b.bannerUsed = true;
          b.power -= minusDmg;
          if (b.power <= 0.01) {
            b.power = 0;
            b.dead = true;
          }
          if (this.rings.length < 36 && Math.random() < 0.35) {
            this.rings.push({ x: b.x, y: MOVING_BANNER_Y, r: 4, max: 14, col: '#f43f5e' });
          }
          if (Math.random() < 0.22) this.addPop(b.x, MOVING_BANNER_Y - 10, `-${minusDmg}`, '#fda4af');
        } else if (this.bannerPurifiedTimer > 0) {
          b.bannerUsed = true;
          this.multBlue(b, 2, '✨x2', '#fde047', undefined, true);
        }
      }
      if (b.dead) continue;

      if (sp.isSiege && b.y <= SIEGE_GATE_Y + 8) {
        b.dead = true;
        this.damageCastle(b.power, b.x, SIEGE_GATE_Y + 4, demo);
        if (this.mode === 'RESULT') return;
        continue;
      }

      if (ti === 1 && b.originLane === 'RIGHT') {
        b.x = Math.max(DIV_R + 5, Math.min(362, b.x));
        if (b.y <= PROP_Y + 22) {
          b.dead = true;
          this.rings.push({ x: 318, y: PROP_Y, r: 4, max: 16, col: '#fde047' });
          if (this.turHP > 0) {
            this.turHP = Math.max(0, this.turHP - rDmg * this.propPowerScale(b.power));
            this.underlayDirty = true;
            if (this.turHP <= 0) {
              this.addPop(318, PROP_Y - 30, '⚡ TURRET CAPTURED!', '#fde047');
              if (!demo) {
                sfx.ropeBreak();
                this.addShake(4.8);
              }
            }
          } else {
            const rawGain = 0.06 * this.propPowerScale(b.power);
            const gain = Math.min(rawGain, this.turOverchargeBudget);
            if (gain > 0) {
              this.turOverchargeBudget -= gain;
              this.turCD = Math.max(0, this.turCD - gain);
              this.turShellCD = Math.max(0, this.turShellCD - gain * 1.3);
            }
          }
        }
        continue;
      }
      if (ti === 2 && b.originLane === 'RIGHT') {
        b.x = Math.max(DIV_R + 5, Math.min(362, b.x));
        if (b.y <= PROP_Y + 18) {
          this.consumeShrineSoldier(b, rDmg * this.propPowerScale(b.power), sp);
        }
        continue;
      }
      if (ti === 3 && b.originLane === 'A') {
        b.x = Math.max(58, Math.min(DIV4_1 - 5, b.x));
        if (b.y <= PROP_Y + 20) this.hitBombPropA(b, rDmg, sp);
        continue;
      }
      if (ti === 3 && b.originLane === 'D') {
        b.x = Math.max(DIV4_3 + 5, Math.min(362, b.x));
        if (b.y <= PROP_Y + 20) this.hitBombPropD(b, rDmg, sp);
        continue;
      }
      if (ti === 4 && b.originLane === 'A') {
        b.x = Math.max(58, Math.min(DIV4_1 - 5, b.x));
        if (b.y <= PROP_Y + 20) this.hitCatapultProp(b, rDmg, sp);
        continue;
      }
      if (ti === 4 && b.originLane === 'D') {
        b.x = Math.max(DIV4_3 + 5, Math.min(362, b.x));
        if (b.y <= PROP_Y + 20) this.hitRamProp(b, rDmg, sp);
        continue;
      }

      const boostLane = this.getBoostedLane(ti);
      const swapActive = this.hasMut('gate_swap');
      if (ti === 2 && b.originLane === 'LEFT') {
        const swapStair = swapActive && this.gateSwapShift % 2 === 1;
        for (let si = 0; si < 3; si++) {
          if (!(b.st & (1 << si)) && b.prevY >= STAIR_Y[si] && b.y < STAIR_Y[si]) {
            b.st |= 1 << si;
            const wzSt = this.getWindZoneAt(b.x, b.y);
            if (wzSt) {
              if (wzSt.kind === 'tailwind') {
                const m = swapStair ? 4 : 3;
                this.multBlue(b, m, `💨+${m - 1}`, '#7dd3fc', 7);
              } else if (Math.random() < 0.5) {
                this.multBlue(b, 2, '+1', '#60a5fa', 7);
              } else if (Math.random() < 0.25) {
                this.addPop(b.x, b.y - 8, '🔥 NO BOOST', '#fda4af');
              }
            } else if (boostLane === 'LEFT') {
              const m = swapStair ? 4 : 3;
              this.multBlue(b, m, `⚡+${m - 1}!`, '#fde047', 7);
            } else if (swapStair) {
              this.multBlue(b, 3, '🔀+2', '#e879f9', 7);
            } else {
              this.multBlue(b, 2, '+1', '#60a5fa', 7);
            }
          }
        }
      } else if (!b.tier1Used) {
        let baseM = 0;
        let baseLbl = '';
        let baseCol = '#38bdf8';
        if (isFiveLane) {
          if (b.originLane === 'B' && b.prevY >= GATE_SIDE_Y && b.y < GATE_SIDE_Y) {
            b.tier1Used = true;
            baseM = boostLane === 'B' ? 4 : 2;
            baseLbl = boostLane === 'B' ? '⚡x4!' : 'x2';
            baseCol = boostLane === 'B' ? '#fde047' : '#38bdf8';
          } else if (b.originLane === 'C' && this.cRope <= 0 && b.prevY >= GATE_MID_Y && b.y < GATE_MID_Y) {
            b.tier1Used = true;
            baseM = boostLane === 'C' ? 6 : 4;
            baseLbl = boostLane === 'C' ? '⚡x6!' : 'x4';
            baseCol = boostLane === 'C' ? '#fde047' : '#c084fc';
          }
        } else if (isFourLane) {
          if (b.originLane === 'B' && b.prevY >= GATE_SIDE_Y && b.y < GATE_SIDE_Y) {
            b.tier1Used = true;
            const rawM = swapActive ? this.getSwappedLaneMult(ti, 'B') : 3;
            baseM = boostLane === 'B' ? rawM + 2 : rawM;
            baseLbl = boostLane === 'B' ? `⚡x${baseM}!` : 'x' + baseM;
            baseCol = boostLane === 'B' ? '#fde047' : rawM >= 6 ? '#c084fc' : '#38bdf8';
          } else if (b.originLane === 'C' && this.cRope <= 0 && b.prevY >= GATE_MID_Y && b.y < GATE_MID_Y) {
            b.tier1Used = true;
            const rawM = swapActive ? this.getSwappedLaneMult(ti, 'C') : 6;
            baseM = boostLane === 'C' ? rawM + 2 : rawM;
            baseLbl = boostLane === 'C' ? `⚡x${baseM}!` : 'x' + baseM;
            baseCol = boostLane === 'C' ? '#fde047' : rawM >= 6 ? '#c084fc' : '#38bdf8';
          }
        } else if (b.originLane === 'LEFT' && this.lRope <= 0 && b.prevY >= GATE_SIDE_Y && b.y < GATE_SIDE_Y) {
          b.tier1Used = true;
          const baseLm = swapActive ? this.getSwappedLaneMult(ti, 'LEFT') : ti === 1 ? 2 : 4;
          baseM = boostLane === 'LEFT' ? baseLm + 2 : baseLm;
          baseLbl = boostLane === 'LEFT' ? `⚡x${baseM}!` : 'x' + baseM;
          baseCol = boostLane === 'LEFT' ? '#fde047' : baseLm >= 6 ? '#c084fc' : ti === 1 ? '#38bdf8' : '#60a5fa';
        } else if (b.originLane === 'CENTER' && this.cRope <= 0 && b.prevY >= GATE_MID_Y && b.y < GATE_MID_Y) {
          b.tier1Used = true;
          const rawM = swapActive ? this.getSwappedLaneMult(ti, 'CENTER') : 6;
          baseM = boostLane === 'CENTER' ? rawM + 2 : rawM;
          baseLbl = boostLane === 'CENTER' ? `⚡x${baseM}!` : 'x' + baseM;
          baseCol = boostLane === 'CENTER' ? '#fde047' : rawM >= 6 ? '#c084fc' : '#38bdf8';
        } else if (b.originLane === 'RIGHT' && (ti === 0) && b.prevY >= GATE_SIDE_Y && b.y < GATE_SIDE_Y) {
          b.tier1Used = true;
          const rawM = swapActive ? this.getSwappedLaneMult(ti, 'RIGHT') : 2;
          baseM = boostLane === 'RIGHT' ? rawM + 2 : rawM;
          baseLbl = boostLane === 'RIGHT' ? `⚡x${baseM}!` : 'x' + baseM;
          baseCol = boostLane === 'RIGHT' ? '#fde047' : rawM >= 6 ? '#c084fc' : '#38bdf8';
        }
        if (baseM > 0) {
          const wzG = this.getWindZoneAt(b.x, b.y);
          const finalM = this.applyWindGateMod(b, baseM);
          if (finalM <= 1) {
            if (Math.random() < 0.2) this.addPop(b.x, b.y - 8, '🔥 NO BOOST', '#fda4af');
          } else if (finalM !== baseM && wzG) {
            const isTail = wzG.kind === 'tailwind';
            this.multBlue(b, finalM, (isTail ? '💨x' : '🔥x') + finalM, isTail ? '#7dd3fc' : '#fda4af');
          } else {
            this.multBlue(b, finalM, baseLbl, baseCol);
          }
        }
      }
      if (!b.neckUsed && b.prevY >= NECK_Y && b.y < NECK_Y) {
        b.neckUsed = true;
        b.x = Math.max(nbP[0] + 7, Math.min(nbP[1] - 7, pMid + b.spread * pHalf * 0.85));
        this.multBlue(b, sp.neck, 'x' + sp.neck, '#c084fc');
        if (!demo && this.hasSyn('cavalry')) {
          b.cavalryReady = true;
          if (Math.random() < 0.2) {
            this.spawnBlue(
              b.x + (Math.random() - 0.5) * 10,
              b.y + 4,
              b.originLane,
              true,
              true,
              Math.max(1, Math.min(b.power, 4)),
              b.variant,
            );
          }
        }
      }
      const wbb = wallBounds(ti, b.y);
      b.x = Math.max(wbb[0] + 5, Math.min(wbb[1] - 5, b.x));
      if ((ti === 1 || ti === 2) && b.originLane === 'CENTER' && b.y >= SEAL_TOP + 4) {
        b.x = Math.max(DIV_L + 5, Math.min(DIV_R - 5, b.x));
      } else if (isFourLane && b.y >= SEAL_TOP + 4) {
        if (b.originLane === 'B') b.x = Math.max(DIV4_1 + 5, Math.min(DIV4_2 - 5, b.x));
        else if (b.originLane === 'C') b.x = Math.max(DIV4_2 + 5, Math.min(DIV4_3 - 5, b.x));
      } else if (isFiveLane && b.y >= SEAL_TOP + 4) {
        if (b.originLane === 'B') b.x = Math.max(DIV5_1 + 5, Math.min(DIV5_2 - 5, b.x));
        else if (b.originLane === 'C') b.x = Math.max(DIV5_2 + 5, Math.min(DIV5_3 - 5, b.x));
      }
      this.enforceDividerWalls(b.prevX, b, ti, 8);
      b.y = Math.max(topMinY, b.y);
    }

    const slow = !demo && this.timeSec < 3.0 ? 0.8 : 1.0;
    const hidLane = isFiveLane
      ? this.canX < DIV5_2
        ? 0
        : 1
      : isFourLane
        ? this.canX < DIV4_2
          ? 0
          : 1
        : this.canX < DIV_L
          ? 0
          : this.canX > DIV_R
            ? ti === 0
              ? 2
              : 1
            : 1;

    let blueUpperCnt = 0;
    let blueUpperX = 0;
    let blueUpperY = 0;
    let blueUpperMinX = W;
    let blueUpperMaxX = 0;
    const blueLaneCnt: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < this.blue.length; i++) {
      const bu = this.blue[i];
      if (bu.dead) continue;
      if (bu.y < NECK_Y + 24) {
        blueUpperCnt++;
        blueUpperX += bu.x;
        blueUpperY += bu.y;
        if (bu.x < blueUpperMinX) blueUpperMinX = bu.x;
        if (bu.x > blueUpperMaxX) blueUpperMaxX = bu.x;
      } else if (isFiveLane) {
        if (bu.x >= DIV5_1 && bu.x < DIV5_2) blueLaneCnt[0] += bu.power;
        else if (bu.x >= DIV5_2 && bu.x <= DIV5_3) blueLaneCnt[1] += bu.power;
      } else if (isFourLane) {
        if (bu.x >= DIV4_1 && bu.x < DIV4_2) blueLaneCnt[0] += bu.power;
        else if (bu.x >= DIV4_2 && bu.x <= DIV4_3) blueLaneCnt[1] += bu.power;
      } else {
        const li = bu.x < DIV_L ? 0 : bu.x > DIV_R ? 2 : 1;
        blueLaneCnt[li] += bu.power;
      }
    }
    if (blueUpperCnt > 0) {
      blueUpperX /= blueUpperCnt;
      blueUpperY /= blueUpperCnt;
    }

    const cs = isFiveLane
      ? [146, 210, 210]
      : isFourLane
        ? [171.5, 248.5, 248.5]
        : ti === 0
          ? [104, 210, 316]
          : [104, 210, 210];
    const sps = isFiveLane ? [20, 20, 20] : isFourLane ? [26, 26, 26] : [34, 44, 36];
    const openLanes: number[] = [];
    if (isFiveLane) {
      if (!this.isLaneBlockedByBoulder(1)) openLanes.push(0); // Route B (x2)
      if (this.cRope <= 0 && !this.isLaneBlockedByBoulder(2)) openLanes.push(1); // Route C (x4 behind rope)
      if (openLanes.length === 0) openLanes.push(0);
    } else if (isFourLane) {
      openLanes.push(0); // Route B (open x3)
      if (this.cRope <= 0) openLanes.push(1); // Route C (x6 behind rope)
    } else {
      if (this.lRope <= 0) openLanes.push(0);
      if (this.cRope <= 0) openLanes.push(1);
      if (ti === 0) openLanes.push(2);
      if (openLanes.length === 0) openLanes.push(ti === 0 ? 2 : 0);
    }

    let weakLane = openLanes[0];
    let bestLaneScore = 1e9;
    for (let oi = 0; oi < openLanes.length; oi++) {
      const li = openLanes[oi];
      const score = blueLaneCnt[li] + (li === hidLane ? 12 : 0);
      if (score < bestLaneScore) {
        bestLaneScore = score;
        weakLane = li;
      }
    }

    const steerRate = Math.min(1, 8.5 * dt);
    const wbUpper = blueUpperCnt > 0 ? wallBounds(ti, Math.min(NECK_Y, blueUpperY + 20)) : null;

    this.grid.ensureCap(this.blue.length);
    this.grid.indexBlue(this.blue);
    this.grid.indexAiBlue(this.blue);

    for (let i = 0; i < this.red.length; i++) {
      const r = this.red[i];
      if (r.dead) continue;
      if ((r.poisonVulnTimer ?? 0) > 0) r.poisonVulnTimer = Math.max(0, (r.poisonVulnTimer ?? 0) - dt);
      if (r.bossType === 'colossus') {
        r.x = 210;
        r.y = 205;
        r.prevY = 205;
        r.vx = 0;
        r.vy = 0;
        const enraged = r.hp <= r.maxHp * 0.5;
        const phaseDt = !demo && this.freezeTimer > 0 ? dt * 0.35 : dt;
        const ph = r.bossPhase ?? 'idle';
        // Close crush aura against heroes within 62px (disabled during recover)
        if (ph !== 'recover') {
          for (let hi = 0; hi < this.heroes.length; hi++) {
            const hr = this.heroes[hi];
            if (hr.dead) continue;
            const dxH = hr.x - r.x;
            const dyH = hr.y - r.y;
            if (dxH * dxH + dyH * dyH <= 62 * 62) {
              hr.hp -= Math.max(2.5, hr.max * 0.04) * dt;
              if (hr.hp <= 0) {
                hr.hp = 0;
                hr.dead = true;
                const hLabel =
                  hr.heroType === 'lancer'
                    ? '🔱 Gale Lancer'
                    : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
              }
            }
          }
          const auraBlueDmg = ((1.2 + Math.max(0, this.activeStage - 7) * 0.06) / this.mHp()) * dt;
          for (let bi = 0; bi < this.blue.length; bi++) {
            const bu = this.blue[bi];
            if (bu.dead || bu.power <= 0) continue;
            const dxB = bu.x - r.x;
            const dyB = bu.y - r.y;
            if (dxB * dxB + dyB * dyB <= 62 * 62) {
              bu.power = Math.max(0, bu.power - auraBlueDmg);
              if (bu.power <= 0.01) {
                bu.power = 0;
                bu.dead = true;
                if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
              }
            }
          }
        }
        if (ph === 'idle') {
          r.bossPhaseT = (r.bossPhaseT ?? 4.5) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'windup1';
            r.bossPhaseT = 0.7;
          }
        } else if (ph === 'windup1') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - phaseDt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'windup2';
            r.bossPhaseT = 0.8;
            if (!demo) sfx.bossWarn();
          }
        } else if (ph === 'windup2') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - phaseDt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'slam';
            r.bossPhaseT = 0.5;
            const slamX = 210;
            const slamY = 268;
            const slamR2 = 135 * 135;
            const colFlat = (8 + Math.max(0, this.activeStage - 7) * 0.45) * (enraged ? 1.25 : 1.0) * (sp.hard ? 1.15 : 1.0);
            const colPct = enraged ? 0.45 : 0.35;
            for (let bi = 0; bi < this.blue.length; bi++) {
              const bu = this.blue[bi];
              if (bu.dead || bu.power <= 0) continue;
              const dxb = bu.x - slamX;
              const dyb = bu.y - slamY;
              if (dxb * dxb + dyb * dyb <= slamR2) {
                const colDmg = colFlat / this.mHp() + bu.power * colPct;
                bu.power = Math.max(0, bu.power - colDmg);
                if (bu.power <= 0.01) {
                  bu.power = 0;
                  bu.dead = true;
                  if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
                } else {
                  const dist = Math.hypot(dxb, dyb) || 1;
                  bu.x += (dxb / dist) * 20;
                  bu.y = Math.min(CAN_Y - 30, bu.y + 40);
                  const wbB = wallBounds(ti, bu.y);
                  bu.x = Math.max(wbB[0] + 10, Math.min(wbB[1] - 10, bu.x));
                }
              }
            }
            for (let hi = 0; hi < this.heroes.length; hi++) {
              const hr = this.heroes[hi];
              if (hr.dead) continue;
              const dxH = hr.x - slamX;
              const dyH = hr.y - slamY;
              if (dxH * dxH + dyH * dyH <= slamR2) {
                const hDmg = Math.max(enraged ? 24 : 18, Math.round(hr.max * (enraged ? 0.62 : 0.48)));
                hr.hp -= hDmg;
                hr.y = Math.min(CAN_Y - 36, hr.y + 44);
                if (hr.hp <= 0) {
                  hr.hp = 0;
                  hr.dead = true;
                  const hLabel =
                    hr.heroType === 'lancer'
                      ? '🔱 Gale Lancer'
                      : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                  this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
                }
              }
            }
            if (!demo) {
              sfx.behemothSlam();
              this.addShake(8.0);
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: slamX, y: slamY, r: 14, max: 135, col: '#a855f7' });
              this.rings.push({ x: slamX, y: slamY, r: 8, max: 92, col: '#fde047' });
            }
            this.addPop(slamX, slamY - 14, '💥 ABYSS SLAM!', '#e9d5ff');
          }
        } else if (ph === 'slam') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'recover';
            r.bossPhaseT = 5.0;
            this.addPop(210, 195, '⚡ WEAK! ×1.5 FOR 5s', '#fef08a');
          }
        } else if (ph === 'recover') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'idle';
            r.bossPhaseT = enraged ? 1.1 : 2.1;
          }
        }
        continue;
      }
      if (r.bossType === 'golem') {
        r.x = 210;
        r.y = 198;
        r.vx = 0;
        r.vy = 0;
        r.slowTimer = Math.max(0, (r.slowTimer ?? 0) - dt);
        if (r.slowTimer <= 0) r.slowStrength = 0;
        const ph = r.bossPhase ?? 'idle';
        r.golemThrowCd = Math.max(0, (r.golemThrowCd ?? 7.0) - dt);
        r.golemStompCd = Math.max(0, (r.golemStompCd ?? 5.5) - dt);
        r.golemSummonCd = Math.max(0, (r.golemSummonCd ?? 4.5) - dt);
        const enraged = r.hp <= r.maxHp * 0.5;
        if (enraged && !this.golemEnraged && !demo) {
          this.golemEnraged = true;
          this.addPop(210, 174, '🔥 GOLEM ENRAGED!', '#fca5a5');
          this.cb.onBanner?.('🔥 The Ancient Golem is enraged! Faster attacks, more pressure!');
          sfx.overlordWarn();
          this.addShake(6.5);
          if (this.rings.length < 36) {
            this.rings.push({ x: 210, y: 198, r: 16, max: 110, col: '#ef4444' });
          }
        }
        // Close crush aura (64px) against heroes & infantry (disabled during crack)
        if (ph !== 'crack') {
          for (let hi = 0; hi < this.heroes.length; hi++) {
            const hr = this.heroes[hi];
            if (hr.dead) continue;
            const dxH = hr.x - r.x;
            const dyH = hr.y - r.y;
            if (dxH * dxH + dyH * dyH <= 64 * 64) {
              hr.hp -= Math.max(2.8, hr.max * (enraged ? 0.055 : 0.042)) * dt;
              if (hr.hp <= 0) {
                hr.hp = 0;
                hr.dead = true;
                const hLabel =
                  hr.heroType === 'lancer'
                    ? '🔱 Gale Lancer'
                    : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
              }
            }
          }
          const auraDmg = (((1.4 + Math.max(0, this.activeStage - 25) * 0.07) * (enraged ? 1.25 : 1)) / this.mHp()) * dt;
          for (let bi = 0; bi < this.blue.length; bi++) {
            const bu = this.blue[bi];
            if (bu.dead || bu.power <= 0) continue;
            const dxB = bu.x - r.x;
            const dyB = bu.y - r.y;
            if (dxB * dxB + dyB * dyB <= 64 * 64) {
              bu.power = Math.max(0, bu.power - auraDmg);
              if (bu.power <= 0.01) {
                bu.power = 0;
                bu.dead = true;
                if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
              }
            }
          }
        }

        // ③ Mini Golem Summon (10s CD, max 4 living)
        if (!demo && r.golemSummonCd <= 0) {
          let miniCnt = 0;
          for (let mi = 0; mi < this.red.length; mi++) {
            if (!this.red[mi].dead && this.red[mi].isMiniGolem) miniCnt++;
          }
          const maxMinis = enraged ? 5 : 4;
          if (miniCnt < maxMinis) {
            const toSpawn = Math.min(2, maxMinis - miniCnt);
            const xs = [135, 285];
            const mHp = Math.max(14, Math.round(sp.eliteHp * 1.05));
            for (let si = 0; si < toSpawn; si++) {
              const mx = xs[si % 2] + (Math.random() - 0.5) * 14;
              const my = 215 + Math.random() * 10;
              this.red.push({
                x: mx,
                y: my,
                prevY: my,
                slot: si === 0 ? -0.4 : 0.4,
                flank: si === 0 ? -1 : 1,
                vx: 0,
                vy: 20,
                hp: mHp,
                maxHp: mHp,
                isElite: false,
                isMiniGolem: true,
                animPhase: Math.random() * Math.PI * 2,
                dead: false,
              });
              if (this.rings.length < 36) {
                this.rings.push({ x: mx, y: my, r: 6, max: 30, col: '#f59e0b' });
              }
            }
            this.addPop(210, 224, `🗿 MINI GOLEMS +${toSpawn}`, '#fdba74');
          }
          r.golemSummonCd = enraged ? 7.0 : 9.0;
        }

        if (ph === 'idle') {
          // ② Earth Stomp (8.5s CD, 1.4s warn -> 0.45s stomp -> 3.0s crack x1.35)
          if (!demo && r.golemStompCd <= 0) {
            r.bossPhase = 'stomp_warn';
            r.bossPhaseT = 1.4;
            this.addPop(210, 236, '⚠️ ROLL INCOMING!', '#fde047');
            sfx.overlordWarn();
          } else if (!demo && r.golemThrowCd <= 0 && this.boulders.length + this.golemBoulders.length < 2) {
            // ① Boulder Throw (11s CD, max 2 active, deadlock-free: always keep B(1) or C(2) open!)
            const blocked = new Set<number>();
            for (let bi = 0; bi < this.boulders.length; bi++) blocked.add(this.boulders[bi].laneIdx);
            for (let bi = 0; bi < this.golemBoulders.length; bi++) blocked.add(this.golemBoulders[bi].laneIdx);
            const bOpen = !blocked.has(1);
            const cOpen = this.cRope <= 0 && !blocked.has(2);
            const cands: Array<0 | 1 | 2 | 3 | 4> = [];
            for (const lane of [0, 1, 2, 3, 4] as const) {
              if (blocked.has(lane)) continue;
              if (lane === 1 && !cOpen) continue; // Keep B open if C is closed/blocked
              if (lane === 2 && !bOpen) continue; // Keep C open if B is blocked
              if (lane === 2 && this.cRope > 0) continue; // Don't waste boulder on roped C
              cands.push(lane);
            }
            if (cands.length > 0) {
              const pickLane = cands[Math.floor(Math.random() * cands.length)];
              r.bossPhase = 'throw';
              r.bossPhaseT = 0.75;
              r.bossTargetX = pickLane;
              this.addPop(210, 176, '🪨 BOULDER INCOMING!', '#fed7aa');
            } else {
              r.golemThrowCd = 3.0;
            }
          }
        } else if (ph === 'throw') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            const laneIdx = Math.max(0, Math.min(4, Math.round(r.bossTargetX ?? 0))) as 0 | 1 | 2 | 3 | 4;
            const tx = LANE5_CX[laneIdx];
            // Lands at every lane entrance (below the dividers) so prop sprites never hide it
            const ty = ROPE_Y + 26;
            this.golemBoulders.push({ sx: 210, sy: 178, tx, ty, laneIdx, t: 0, dur: 0.65 });
            if (!demo) sfx.artillery();
            r.bossPhase = 'idle';
            r.golemThrowCd = enraged ? 7.5 : 10.0;
          }
        } else if (ph === 'stomp_warn') {
          const warnDt = !demo && this.freezeTimer > 0 ? dt * 0.35 : dt;
          r.bossPhaseT = (r.bossPhaseT ?? 0) - warnDt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'stomp';
            r.bossPhaseT = 0.45;
            const slamX = 210;
            const slamY = 265;
            const slamR2 = 140 * 140;
            const golFlat =
              (12 + Math.max(0, this.activeStage - 25) * 0.65) * (enraged ? 1.2 : 1.0) * (sp.hard ? 1.2 : 1.0);
            for (let bi = 0; bi < this.blue.length; bi++) {
              const bu = this.blue[bi];
              if (bu.dead || bu.power <= 0) continue;
              const dx = bu.x - slamX;
              const dy = bu.y - slamY;
              if (dx * dx + dy * dy <= slamR2) {
                const golDmg = golFlat / this.mHp() + bu.power * (enraged ? 0.52 : 0.45);
                bu.power = Math.max(0, bu.power - golDmg);
                if (bu.power <= 0.01) {
                  bu.power = 0;
                  bu.dead = true;
                  if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
                } else {
                  bu.y = Math.min(BREACH_Y - 12, bu.y + 42);
                }
              }
            }
            for (let hi = 0; hi < this.heroes.length; hi++) {
              const hr = this.heroes[hi];
              if (hr.dead) continue;
              const dx = hr.x - slamX;
              const dy = hr.y - slamY;
              if (dx * dx + dy * dy <= slamR2) {
                const hDmg = Math.max(enraged ? 28 : 22, Math.round(hr.max * (enraged ? 0.48 : 0.4)));
                hr.hp -= hDmg;
                if (hr.hp <= 0) {
                  hr.dead = true;
                  const hLabel =
                    hr.heroType === 'lancer'
                      ? '🔱 Gale Lancer'
                      : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                  this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
                } else {
                  hr.y = Math.min(BREACH_Y - 18, hr.y + 42);
                }
              }
            }
            if (!demo) {
              sfx.behemothSlam();
              this.addShake(8.5);
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: slamX, y: slamY, r: 16, max: 140, col: '#f97316' });
              this.rings.push({ x: slamX, y: slamY, r: 8, max: 96, col: '#fde047' });
            }
            this.addPop(slamX, slamY - 14, '💥 GROUND ROLL!', '#fde047');
          }
        } else if (ph === 'stomp') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'crack';
            r.bossPhaseT = 3.0;
            this.addPop(210, 190, '💥 CRACK! ×1.35 FOR 3s', '#fef08a');
          }
        } else if (ph === 'crack') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'idle';
            r.golemStompCd = enraged ? 6.5 : 8.5;
          }
        }
        continue;
      }
      r.prevY = r.y;

      if (r.isBomber) {
        if ((r.bomberFuse ?? 0) > 0) {
          r.vx = 0;
          r.vy = 0;
          if (!(this.freezeTimer > 0 && this.freezeEvolved)) {
            r.bomberFuse = (r.bomberFuse ?? 0) - dt;
          }
          if ((r.bomberFuse ?? 0) <= 0) {
            r.dead = true;
            const rExp2 = 52 * 52;
            const heroDmg = Math.round(sp.heroHp * 0.5);
            for (let hi = 0; hi < this.heroes.length; hi++) {
              const hr = this.heroes[hi];
              if (hr.dead) continue;
              const dx = hr.x - r.x;
              const dy = hr.y - r.y;
              if (dx * dx + dy * dy <= rExp2) {
                hr.hp -= heroDmg;
                if (hr.hp <= 0) {
                  hr.dead = true;
                  const hLabel =
                    hr.heroType === 'lancer'
                      ? '🔱 Gale Lancer'
                      : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                  this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
                }
              }
            }
            const perUnitCap = Math.round(3 + Math.max(0, this.activeStage - 18) * 0.25);
            let crowdBudget = Math.round(
              (10 + this.activeStage * 0.5) *
                (1 + Math.max(0, this.activeStage - 18) * 0.08) *
                (sp.hard ? 1.2 : 1),
            );
            for (let bi = 0; bi < this.blue.length && crowdBudget > 0; bi++) {
              const bu = this.blue[bi];
              if (bu.dead || bu.power <= 0) continue;
              const dx = bu.x - r.x;
              const dy = bu.y - r.y;
              if (dx * dx + dy * dy <= rExp2) {
                const take = Math.min(perUnitCap, bu.power, crowdBudget);
                bu.power = Math.max(0, bu.power - take / this.mHp());
                crowdBudget -= take;
                if (bu.power <= 0.01) {
                  bu.power = 0;
                  bu.dead = true;
                  if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
                }
              }
            }
            for (let ri = 0; ri < this.rams.length; ri++) {
              const ram = this.rams[ri];
              if (ram.dead) continue;
              const dx = ram.x - r.x;
              const dy = ram.y - r.y;
              if (dx * dx + dy * dy <= rExp2) {
                ram.hp -= heroDmg;
                if (ram.hp <= 0) {
                  ram.dead = true;
                  this.addPop(ram.x, ram.y - 10, '💥 RAM DESTROYED!', '#fca5a5');
                }
              }
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: r.x, y: r.y, r: 8, max: 52, col: '#ef4444' });
              this.rings.push({ x: r.x, y: r.y, r: 6, max: 34, col: '#fde047' });
            }
            if (!demo) {
              sfx.artillery();
              this.addShake(5.0);
            }
            this.addPop(r.x, r.y - 14, '💥 KABOOM!', '#fca5a5');
          }
          continue;
        }

        // Priority 1: nearest living hero; Priority 2: upper-zone ally crowd center; fallback: straight down
        let tx = r.x;
        let ty = BREACH_Y;
        let hasTarget = false;
        let bestHeroD2 = 1e12;
        for (let hi = 0; hi < this.heroes.length; hi++) {
          const hr = this.heroes[hi];
          if (hr.dead) continue;
          const dx = hr.x - r.x;
          const dy = hr.y - r.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestHeroD2) {
            bestHeroD2 = d2;
            tx = hr.x;
            ty = hr.y;
            hasTarget = true;
          }
        }
        if (!hasTarget && blueUpperCnt > 0) {
          tx = blueUpperX;
          ty = blueUpperY;
          hasTarget = true;
        }

        const dx = tx - r.x;
        const dy = ty - r.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (hasTarget && dist <= 28) {
          r.bomberFuse = 0.35;
          r.vx = 0;
          r.vy = 0;
          if (!demo) sfx.bomberFuseWarn();
          continue;
        }

        const bSpd = 28.5 * 1.55 * slow;
        r.vx = (dx / dist) * bSpd;
        r.vy = (dy / dist) * bSpd;
        const freezeSlow = !demo && this.freezeTimer > 0 ? 1 - getSkillStats('freeze', s.skillLv.freeze).freezeSlow : 1.0;
        const cardSlow = !demo ? 1 - this.cardEnemySlow : 1.0;
        r.slowTimer = Math.max(0, (r.slowTimer ?? 0) - dt);
        if (r.slowTimer <= 0) r.slowStrength = 0;
        const unitSlow = r.slowTimer > 0 ? 1 - (r.slowStrength ?? 0.4) : 1.0;
        const mutRedSpd = (this.hasMut('overdrive') ? 1.22 : 1.0) * (this.hasMut('iron_front') ? 0.88 : 1.0);
        r.prevX = r.x;
        r.x += r.vx * freezeSlow * cardSlow * unitSlow * mutRedSpd * dt;
        r.y += r.vy * freezeSlow * cardSlow * unitSlow * mutRedSpd * dt;
        const wbB = wallBounds(ti, r.y);
        r.x = Math.max(wbB[0] + RED_WALL_PAD, Math.min(wbB[1] - RED_WALL_PAD, r.x));
        if (!sp.isHeroStage) this.enforceDividerWalls(r.prevX, r, ti, 9);
        r.y = Math.max(topMinY, r.y);
        if (!sp.isHeroStage) this.enforceRedRopeBlock(ti, r);
        const breachY = sp.isHeroStage ? HERO_WALL_Y : BREACH_Y;
        if (!demo && r.y > this.deepestRedY) this.deepestRedY = r.y;
        if (!demo && r.y >= breachY) {
          if (this.devGodMode) {
            r.dead = true;
            continue;
          }
          this.tryOfferRevive('breach');
          return;
        }
        if (demo && r.y >= breachY) r.dead = true;
        continue;
      }

      const rcx = (r.x / AI_CELL) | 0;
      const rcy = (r.y / AI_CELL) | 0;
      let nB = -1;
      let nBD2 = 138 * 138;
      let chk = 0;
      for (let dy = -2; dy <= 3 && chk < 18 && nBD2 > 24 * 24; dy++) {
        const ny = rcy + dy;
        if (ny < 0 || ny >= AI_GH) continue;
        for (let dx = -3; dx <= 3 && chk < 18 && nBD2 > 24 * 24; dx++) {
          const nx = rcx + dx;
          if (nx < 0 || nx >= AI_GW) continue;
          for (let bj = this.grid.aiBH[ny * AI_GW + nx]; bj !== -1 && chk < 18; bj = this.grid.aiBN[bj]) {
            const cb = this.blue[bj];
            if (cb.dead) continue;
            chk++;
            // Don't chase blue units across an intact blocking rope or divider wall
            if (r.y < ROPE_Y - 6 && cb.y > ROPE_Y - 6 && this.isLaneBlockedForRed(ti, cb.x)) continue;
            if (
              r.y >= DIV_TOP - 4 &&
              r.y <= DIV_BOT + 4 &&
              cb.y >= DIV_TOP - 4 &&
              cb.y <= DIV_BOT + 4 &&
              this.getLaneSlot(ti, r.x) !== this.getLaneSlot(ti, cb.x)
            ) {
              continue;
            }
            const qx = cb.x - r.x;
            const qy = cb.y - r.y;
            const qd2 = qx * qx + qy * qy;
            if (qy >= -72 && qy <= 116 && qd2 < nBD2) {
              nBD2 = qd2;
              nB = bj;
              if (nBD2 <= 24 * 24) break;
            }
          }
        }
      }

      let nH = -1;
      let nHD2 = 128 * 128;
      for (let h0 = 0; h0 < this.heroes.length; h0++) {
        const ch = this.heroes[h0];
        if (ch.dead) continue;
        const hdx = ch.x - r.x;
        const hdy = ch.y - r.y;
        const hd2 = hdx * hdx + hdy * hdy;
        if (hdy >= -70 && hdy <= 110 && hd2 < nHD2) {
          nHD2 = hd2;
          nH = h0;
        }
      }

      const upperRush = hasBluePast && r.y < NECK_Y ? 1.24 : 1.0;
      let wantVx = 0;
      let wantVy = 25.5 * slow;
      let spd = 25.5 * upperRush * slow;

      const inBlockedPocket = r.y > DIV_TOP - 6 && r.y <= ROPE_Y - 8 && this.isLaneBlockedForRed(ti, r.x);

      if (inBlockedPocket) {
        // Blocked by an intact rope/turret: back out above DIV_TOP and detour to an open lane
        spd = 29.0 * slow;
        const aimX = cs[weakLane];
        const aimY = DIV_TOP - 16;
        const ad = Math.hypot(aimX - r.x, aimY - r.y) || 1;
        wantVx = ((aimX - r.x) / ad) * spd;
        wantVy = ((aimY - r.y) / ad) * spd;
      } else if (nH !== -1 && (nB === -1 || nHD2 < nBD2) && (r.y < BREACH_Y - 52 || nHD2 < 48 * 48)) {
        const th = this.heroes[nH];
        const dx = th.x - r.x;
        const dy = th.y - r.y;
        const dist = Math.sqrt(nHD2) || 1;
        spd = (dist < 42 ? 33.5 : 31.0) * upperRush * slow;
        wantVx = (dx / dist) * spd;
        wantVy = (dy / dist) * spd;
      } else if (nB !== -1 && (r.y < BREACH_Y - 52 || nBD2 < 44 * 44)) {
        const tb = this.blue[nB];
        const dx = tb.x - r.x;
        const dy = tb.y - r.y;
        const dist = Math.sqrt(nBD2) || 1;
        if (dist < 34) {
          // Close-range melee pounce from any angle (including side/rear wrap)
          spd = 34.0 * upperRush * slow;
          wantVx = (dx / dist) * spd;
          wantVy = (dy / dist) * spd;
        } else if (r.flank === 0) {
          // Direct frontline charger pins blue units in place
          spd = 30.5 * upperRush * slow;
          wantVx = (dx / dist) * spd;
          wantVy = (dy / dist) * spd;
        } else if (r.y > tb.y + 42) {
          // Already slipped past blue — surge to breach line instead of stalling back
          spd = 30.0 * slow;
          wantVx = (dx / dist) * spd * 0.25;
          wantVy = spd * 0.96;
        } else {
          // Flanker: arc wide around the outside of the blue group, then snap inward ("pincer")
          const wbT = wallBounds(ti, tb.y);
          let side = r.flank;
          if (side < 0 && tb.x - wbT[0] < 24) side = 1;
          else if (side > 0 && wbT[1] - tb.x < 24) side = -1;

          let aimX: number;
          let aimY: number;
          if (r.y < tb.y - 10) {
            const anchorX =
              side < 0
                ? Math.min(tb.x, blueUpperCnt > 0 && r.y < NECK_Y ? blueUpperMinX : tb.x)
                : Math.max(tb.x, blueUpperCnt > 0 && r.y < NECK_Y ? blueUpperMaxX : tb.x);
            const offset = Math.max(24, Math.min(54, dist * 0.55));
            aimX = Math.max(wbT[0] + RED_WALL_PAD + 2, Math.min(wbT[1] - RED_WALL_PAD - 2, anchorX + side * offset));
            aimY = Math.min(BREACH_Y, tb.y + 18);
            spd = 32.0 * upperRush * slow;
          } else {
            // Alongside or slightly behind target -> collapse sharply inward to surround
            aimX = tb.x;
            aimY = tb.y - 3;
            spd = 33.0 * upperRush * slow;
          }
          const ad = Math.hypot(aimX - r.x, aimY - r.y) || 1;
          wantVx = ((aimX - r.x) / ad) * spd;
          wantVy = ((aimY - r.y) / ad) * spd;
        }
      } else if (r.y < NECK_Y + 24 && blueUpperCnt > 0 && wbUpper) {
        // Swarm rally: trailing/flank enemies rush in immediately instead of waiting their turn
        spd = 31.5 * slow;
        let aimX = blueUpperX;
        let aimY = Math.min(NECK_Y + 12, blueUpperY + 22);
        if (r.flank < 0) {
          aimX = Math.max(wbUpper[0] + RED_WALL_PAD + 2, blueUpperMinX - 28);
        } else if (r.flank > 0) {
          aimX = Math.min(wbUpper[1] - RED_WALL_PAD - 2, blueUpperMaxX + 28);
        }
        const ad = Math.hypot(aimX - r.x, aimY - r.y) || 1;
        wantVx = ((aimX - r.x) / ad) * spd;
        wantVy = ((aimY - r.y) / ad) * spd;
      } else {
        // Open advance: catch-up pack above neck, multi-lane split below neck
        let desX: number;
        if (r.y < NECK_Y - 28) {
          const wbr = wallBounds(ti, Math.min(NECK_Y, r.y + 22));
          desX = (wbr[0] + wbr[1]) * 0.5 + r.slot * (wbr[1] - wbr[0]) * 0.44;
          const catchUp = maxRY > 0 && r.y < maxRY - 30 ? 1.2 : 1.0;
          spd = 25.5 * upperRush * catchUp * slow;
        } else {
          let targetLane: number;
          if (openLanes.length === 1) {
            targetLane = openLanes[0];
          } else if (r.flank < 0) {
            const leftOpen = openLanes[0];
            targetLane = leftOpen === hidLane ? weakLane : leftOpen;
          } else if (r.flank > 0) {
            const rightOpen = openLanes[openLanes.length - 1];
            targetLane = rightOpen === hidLane ? weakLane : rightOpen;
          } else {
            targetLane = weakLane;
          }
          desX = cs[targetLane] + r.slot * sps[targetLane];
          spd = 27.5 * slow;
        }
        const steerX = Math.max(-0.78, Math.min(0.78, (desX - r.x) / 24));
        wantVx = steerX * spd;
        wantVy = Math.sqrt(Math.max(0, 1 - steerX * steerX)) * spd;
      }

      r.vx += (wantVx - r.vx) * steerRate;
      r.vy += (wantVy - r.vy) * steerRate;
      const bossSpdScale = r.isBoss
        ? r.bossType === 'behemoth'
          ? r.bossPhase !== 'walk'
            ? 0
            : 0.28
          : r.bossType === 'summoner'
            ? r.bossPhase === 'cast'
              ? 0
              : 0.45
            : r.bossType === 'overlord'
              ? 0.6
              : 0.68
        : r.isElite
          ? 0.85
          : r.isMiniGolem
            ? 0.78
            : r.isWerewolf
              ? 1.12
              : 1.0;
      const freezeSlow =
        !demo && this.freezeTimer > 0
          ? 1 - getSkillStats('freeze', s.skillLv.freeze).freezeSlow * (r.isMiniGolem ? 0.5 : 1.0)
          : 1.0;
      const cardSlow = !demo ? 1 - this.cardEnemySlow * (r.isMiniGolem ? 0.5 : 1.0) : 1.0;
      r.slowTimer = Math.max(0, (r.slowTimer ?? 0) - dt);
      if (r.slowTimer <= 0) r.slowStrength = 0;
      const unitSlow = r.slowTimer > 0 ? 1 - (r.slowStrength ?? 0.4) * (r.isMiniGolem ? 0.5 : 1.0) : 1.0;
      const mutRedSpd = (this.hasMut('overdrive') ? 1.22 : 1.0) * (this.hasMut('iron_front') ? 0.88 : 1.0);
      r.prevX = r.x;
      r.x += r.vx * bossSpdScale * freezeSlow * cardSlow * unitSlow * mutRedSpd * dt;
      r.y += r.vy * bossSpdScale * freezeSlow * cardSlow * unitSlow * mutRedSpd * dt;
      const wb4 = wallBounds(ti, r.y);
      r.x = Math.max(wb4[0] + RED_WALL_PAD, Math.min(wb4[1] - RED_WALL_PAD, r.x));
      if (!sp.isHeroStage) this.enforceDividerWalls(r.prevX, r, ti, 9);
      r.y = Math.max(topMinY, r.y);
      if (!sp.isHeroStage) this.enforceRedRopeBlock(ti, r);
      const breachY = sp.isHeroStage ? HERO_WALL_Y : BREACH_Y;
      if (!demo && r.y > this.deepestRedY) this.deepestRedY = r.y;
      if (!demo && r.y >= breachY) {
        if (this.devGodMode) {
          r.dead = true;
          continue;
        }
        this.tryOfferRevive('breach');
        return;
      }
      if (demo && r.y >= breachY) r.dead = true;

      // Lava Behemoth 4-frame attack cycle (walk -> windup1 -> windup2 -> slam -> recover)
      if (r.isBoss && r.bossType === 'behemoth' && !r.dead) {
        const phaseDt = !demo && this.freezeTimer > 0 ? dt * 0.35 : dt;
        const ph = r.bossPhase ?? 'walk';
        if (ph === 'walk') {
          r.bossSkillCD = (r.bossSkillCD ?? 2.8) - dt;
          if (r.bossSkillCD <= 0) {
            let hasTarget = false;
            for (let bi = 0; bi < this.blue.length; bi++) {
              const bu = this.blue[bi];
              if (bu.dead || bu.power <= 0) continue;
              const dyB = bu.y - r.y;
              if (dyB >= -30 && dyB <= 142 && Math.abs(bu.x - r.x) <= 114) {
                hasTarget = true;
                break;
              }
            }
            if (!hasTarget) {
              for (let hi = 0; hi < this.heroes.length; hi++) {
                const hr = this.heroes[hi];
                if (hr.dead) continue;
                const dyH = hr.y - r.y;
                if (dyH >= -30 && dyH <= 142 && Math.abs(hr.x - r.x) <= 114) {
                  hasTarget = true;
                  break;
                }
              }
            }
            if (hasTarget) {
              r.bossPhase = 'windup1';
              r.bossPhaseT = 0.65;
            }
          }
        } else if (ph === 'windup1') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - phaseDt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'windup2';
            r.bossPhaseT = 0.75;
            if (!demo) sfx.bossWarn();
          }
        } else if (ph === 'windup2') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - phaseDt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'slam';
            r.bossPhaseT = 0.45;
            const slamX = r.x;
            const slamY = r.y + 30;
            const slamR2 = 126 * 126;
            const behFlat = (6 + Math.max(0, this.activeStage - 10) * 0.28) * (sp.hard ? 1.15 : 1);
            for (let bi = 0; bi < this.blue.length; bi++) {
              const bu = this.blue[bi];
              if (bu.dead || bu.power <= 0) continue;
              const dxb = bu.x - slamX;
              const dyb = bu.y - slamY;
              if (dxb * dxb + dyb * dyb <= slamR2) {
                bu.power = Math.max(0, bu.power - (behFlat / this.mHp() + bu.power * 0.22));
                if (bu.power <= 0.01) {
                  bu.power = 0;
                  bu.dead = true;
                  if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
                } else {
                  const dist = Math.hypot(dxb, dyb) || 1;
                  bu.x += (dxb / dist) * 20;
                  bu.y = Math.min(CAN_Y - 30, bu.y + 36);
                  const wbB = wallBounds(ti, bu.y);
                  bu.x = Math.max(wbB[0] + 10, Math.min(wbB[1] - 10, bu.x));
                }
              }
            }
            for (let hi = 0; hi < this.heroes.length; hi++) {
              const hr = this.heroes[hi];
              if (hr.dead) continue;
              const dxH = hr.x - slamX;
              const dyH = hr.y - slamY;
              if (dxH * dxH + dyH * dyH <= slamR2) {
                const hDmg = sp.isHeroStage ? Math.max(18, Math.round(hr.max * 0.45)) : Math.max(8, Math.round(hr.max * 0.35));
                hr.hp -= hDmg;
                hr.y = Math.min(sp.isHeroStage ? HERO_WALL_Y - 14 : CAN_Y - 36, hr.y + 34);
                if (hr.hp <= 0) {
                  hr.hp = 0;
                  hr.dead = true;
                  const hLabel =
                    hr.heroType === 'lancer'
                      ? '🔱 Gale Lancer'
                      : `${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).icon} ${(HERO_MAP[hr.heroType ?? 'paladin'] ?? HERO_MAP.paladin).name}`;
                  this.addPop(hr.x, hr.y - 20, `${hLabel} FELL!`, '#fda4af');
                }
              }
            }
            if (!demo) {
              sfx.behemothSlam();
              this.addShake(7.5);
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: slamX, y: slamY, r: 12, max: 126, col: '#f97316' });
              this.rings.push({ x: slamX, y: slamY, r: 6, max: 86, col: '#fde047' });
            }
            this.addPop(slamX, slamY - 12, '🌋 EARTH SMASH!', '#fdba74');
          }
        } else if (ph === 'slam') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'recover';
            r.bossPhaseT = 1.1;
          }
        } else if (ph === 'recover') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - dt;
          if (r.bossPhaseT <= 0) {
            r.bossPhase = 'walk';
            r.bossSkillCD = 5.2;
          }
        }
      }

      // Void Summoner 2-frame cast cycle (walk -> cast -> launch voidOrb to bottleneck)
      if (r.isBoss && r.bossType === 'summoner' && !r.dead) {
        const phaseDt = !demo && this.freezeTimer > 0 ? dt * 0.35 : dt;
        const ph = r.bossPhase ?? 'walk';
        const maxSummoned = sp.isHeroStage ? 4 : 6;
        const castYLimit = sp.isHeroStage ? HERO_WALL_Y - 70 : NECK_Y - 12;
        if (ph === 'walk') {
          r.bossSkillCD = (r.bossSkillCD ?? (sp.isHeroStage ? 2.4 : 1.6)) - dt;
          if (r.bossSkillCD <= 0 && r.y < castYLimit) {
            let livingSummonedElites = 0;
            for (let si = 0; si < this.red.length; si++) {
              const sr = this.red[si];
              if (!sr.dead && sr.summonedByBoss && sr.isElite) livingSummonedElites++;
            }
            if (livingSummonedElites < maxSummoned) {
              const ty = sp.isHeroStage
                ? Math.min(HERO_WALL_Y - 40, 240 + Math.random() * 90)
                : NECK_Y - 30 + Math.random() * 34;
              const wbT = wallBounds(ti, ty);
              const tx = wbT[0] + 22 + Math.random() * Math.max(10, wbT[1] - wbT[0] - 44);
              r.bossPhase = 'cast';
              r.bossPhaseT = sp.isHeroStage ? 0.95 : 0.75;
              r.bossTargetX = tx;
              r.bossTargetY = ty;
              if (!demo) sfx.summonerCast();
              this.addPop(r.x, r.y - 22, '🔮 SUMMONING!', '#d8b4fe');
            }
          }
        } else if (ph === 'cast') {
          r.bossPhaseT = (r.bossPhaseT ?? 0) - phaseDt;
          if (r.bossPhaseT <= 0) {
            r.bossCastCount = (r.bossCastCount ?? 0) + 1;
            let livingNow = 0;
            for (let si = 0; si < this.red.length; si++) {
              const sr = this.red[si];
              if (!sr.dead && sr.summonedByBoss && sr.isElite) livingNow++;
            }
            const baseTx = r.bossTargetX ?? W * 0.5;
            const baseTy = r.bossTargetY ?? NECK_Y - 12;
            const dualCast = !sp.isHeroStage && r.bossCastCount % 2 === 0 && livingNow <= 4;
            if (dualCast) {
              const wbD = wallBounds(ti, baseTy);
              this.voidOrbs.push(
                {
                  x: r.x,
                  y: r.y - 16,
                  sx: r.x,
                  sy: r.y - 16,
                  tx: Math.max(wbD[0] + 18, Math.min(wbD[1] - 18, baseTx - 24)),
                  ty: baseTy,
                  t: 0,
                  dur: 0.65,
                  isSecondary: false,
                },
                {
                  x: r.x,
                  y: r.y - 16,
                  sx: r.x,
                  sy: r.y - 16,
                  tx: Math.max(wbD[0] + 18, Math.min(wbD[1] - 18, baseTx + 24)),
                  ty: baseTy,
                  t: 0,
                  dur: 0.68,
                  isSecondary: true,
                },
              );
            } else {
              this.voidOrbs.push({
                x: r.x,
                y: r.y - 16,
                sx: r.x,
                sy: r.y - 16,
                tx: baseTx,
                ty: baseTy,
                t: 0,
                dur: 0.65,
                isSecondary: false,
              });
            }
            r.bossPhase = 'walk';
            r.bossSkillCD = sp.isHeroStage ? 6.2 : 4.1;
          }
        }
      }

      // Elite enemy sweeping cleave attack (non-boss elite mob)
      if (r.isElite && !r.dead) {
        r.cleaveSw = Math.max(0, (r.cleaveSw ?? 0) - dt * 3.6);
        const cdRate = !demo && this.freezeTimer > 0 ? 0.25 : 1.0;
        r.cleaveCd = (r.cleaveCd ?? 0.8) - dt * cdRate;
        if (r.cleaveCd <= 0) {
          let cleavedPower = 0;
          const cleaveMax = r.isRaidGuard ? Math.min(5, Math.ceil(sp.eliteCleaveMax * 0.6)) : sp.eliteCleaveMax;
          const crx = (r.x / CELL) | 0;
          const cry = (r.y / CELL) | 0;
          const clD2 = 34 * 34;
          for (let dy = -3; dy <= 3 && cleavedPower < cleaveMax; dy++) {
            const ny = cry + dy;
            if (ny < 0 || ny >= GH) continue;
            for (let dx = -3; dx <= 3 && cleavedPower < cleaveMax; dx++) {
              const nx = crx + dx;
              if (nx < 0 || nx >= GW) continue;
              for (let bj = this.grid.bH[ny * GW + nx]; bj !== -1 && cleavedPower < cleaveMax; bj = this.grid.bN[bj]) {
                const cb = this.blue[bj];
                if (cb.dead || cb.power <= 0) continue;
                const dxb = cb.x - r.x;
                const dyb = cb.y - r.y;
                if (dyb >= -16 && dyb <= 34 && dxb * dxb + dyb * dyb <= clD2) {
                  const take = Math.min(cb.power, cleaveMax - cleavedPower);
                  cb.power = Math.max(0, cb.power - take / this.mHp());
                  cleavedPower += take;
                  if (cb.power <= 0.01) {
                    cb.power = 0;
                    cb.dead = true;
                    if (cb.variant === 'frost') this.triggerFrostDeath(cb.x, cb.y, demo);
                  }
                }
              }
            }
          }
          let hitSpecial = false;
          for (let h0 = 0; h0 < this.heroes.length; h0++) {
            const hr0 = this.heroes[h0];
            if (hr0.dead) continue;
            const dxH = hr0.x - r.x;
            const dyH = hr0.y - r.y;
            if (dxH * dxH + dyH * dyH <= 38 * 38) {
              hr0.hp -= 4;
              hitSpecial = true;
              if (hr0.hp <= 0) {
                hr0.hp = 0;
                hr0.dead = true;
                this.addPop(hr0.x, hr0.y - 20, '🛡️ PALADIN FELL!', '#fda4af');
              }
            }
          }
          for (let rm0 = 0; rm0 < this.rams.length; rm0++) {
            const rmU = this.rams[rm0];
            if (rmU.dead) continue;
            const dxR = rmU.x - r.x;
            const dyR = rmU.y - r.y;
            if (dxR * dxR + dyR * dyR <= 38 * 38) {
              rmU.hp -= Math.max(4, Math.round(sp.ramHp * 0.09));
              hitSpecial = true;
              if (rmU.hp <= 0) {
                rmU.hp = 0;
                rmU.dead = true;
                this.underlayDirty = true;
                this.addPop(rmU.x, rmU.y - 20, '🐏 RAM DESTROYED!', '#fda4af');
              }
            }
          }
          if (cleavedPower > 0 || hitSpecial) {
            r.cleaveCd = 1.55;
            r.cleaveSw = 1.0;
            if (this.rings.length < 36) {
              this.rings.push({ x: r.x, y: r.y + 8, r: 8, max: 34, col: '#fb7185' });
            }
            this.addPop(r.x, r.y - 22, `⚔️ SWEEP!`, '#fda4af');
          } else {
            r.cleaveCd = 0.25;
          }
        }
      }
    }

    // Void Summoner parabolic summoning orbs update & landing
    for (let oi = this.voidOrbs.length - 1; oi >= 0; oi--) {
      const orb = this.voidOrbs[oi];
      orb.t += dt;
      const u = Math.min(1, orb.t / orb.dur);
      orb.x = orb.sx + (orb.tx - orb.sx) * u;
      orb.y = orb.sy + (orb.ty - orb.sy) * u;
      if (u >= 1) {
        if (this.rings.length < 36) {
          this.rings.push({ x: orb.tx, y: orb.ty, r: 8, max: 50, col: '#c084fc' });
          this.rings.push({ x: orb.tx, y: orb.ty, r: 4, max: 30, col: '#f0abfc' });
        }
        if (!demo) {
          sfx.voidLand();
          this.addShake(4.0);
        }
        this.addPop(orb.tx, orb.ty - 12, '🔮 ELITE DROP!', '#e9d5ff');
        const kbR2 = 36 * 36;
        for (let bi = 0; bi < this.blue.length; bi++) {
          const bu = this.blue[bi];
          if (bu.dead || bu.power <= 0) continue;
          const dxb = bu.x - orb.tx;
          const dyb = bu.y - orb.ty;
          const d2 = dxb * dxb + dyb * dyb;
          if (d2 <= kbR2) {
            const dist = Math.sqrt(d2) || 1;
            bu.x += (dxb / dist) * 14;
            bu.y = Math.min(CAN_Y - 30, bu.y + (dyb / dist) * 14 + 6);
            const wbB = wallBounds(ti, bu.y);
            bu.x = Math.max(wbB[0] + 10, Math.min(wbB[1] - 10, bu.x));
          }
        }
        const sumEliteHp = Math.max(5, Math.round(sp.eliteHp * 0.85));
        this.red.push({
          x: orb.tx,
          y: orb.ty,
          prevY: orb.ty,
          slot: 0,
          flank: 0,
          vx: 0,
          vy: 22,
          hp: sumEliteHp,
          maxHp: sumEliteHp,
          isElite: true,
          summonedByBoss: true,
          cleaveCd: 0.9,
          cleaveSw: 0,
          animPhase: Math.random() * Math.PI * 2,
          dead: false,
        });
        if (this.activeStage >= 10) {
          const escHp = Math.max(1, Math.round(sp.enemyHpMult));
          const offsets = [
            [-16, 6],
            [16, 6],
            [0, -10],
            [-12, -8],
            [12, -8],
          ];
          const escCnt = sp.isHeroStage ? 3 : orb.isSecondary ? 2 : this.activeStage >= 20 ? 5 : 4;
          for (let ei = 0; ei < escCnt; ei++) {
            if (this.red.length >= MAX_RED_UNITS) break;
            const ey = orb.ty + offsets[ei][1];
            const wbE = wallBounds(ti, ey);
            const ex = Math.max(wbE[0] + RED_WALL_PAD, Math.min(wbE[1] - RED_WALL_PAD, orb.tx + offsets[ei][0]));
            this.red.push({
              x: ex,
              y: ey,
              prevY: ey,
              slot: (Math.random() - 0.5) * 1.4,
              flank: ei % 2 === 0 ? -1 : 1,
              vx: 0,
              vy: 24,
              hp: escHp,
              maxHp: escHp,
              summonedByBoss: true,
              animPhase: Math.random() * Math.PI * 2,
              dead: false,
            });
          }
        }
        swapPop(this.voidOrbs, oi);
      }
    }

    for (let h = 0; h < this.heroes.length; h++) {
      const hr = this.heroes[h];
      if (hr.dead) continue;
      const hType: UnitHeroType = hr.heroType ?? 'paladin';
      hr.auraT = (hr.auraT ?? 0) + dt;
      hr.furyTimer = Math.max(0, (hr.furyTimer ?? 0) - dt);
      const heroBoost = 1 + getHeroAwakenBoost(s.chargeCritLv);
      const furyMult = ((hr.furyTimer ?? 0) > 0 ? 1.35 : 1.0) * heroBoost;
      const heroMarchMult = sp.isHeroStage ? 1 + (getMarchMult(s.upg.march) - 1) * 0.5 : 1.0;
      const heroSpdMult = heroMarchMult * heroBoost;
      const awkLineY = sp.isHeroStage ? 280 : NECK_Y;

      // 🔱 Gale Lancer dedicated AI (charge -> impact -> fight -> re-charge)
      if (hType === 'lancer') {
        const lSt = getLancerStats(this.getLancerLv(sp));
        // Frontline: no charging inside the divider/rope zone (below DIV_TOP) → take the safe path to the upper field
        const lTransit = !sp.isHeroStage && hr.y > DIV_TOP;
        const lOldX = hr.x;
        if (lTransit) {
          if (hr.lancerState === 'charge') hr.lancerState = 'fight';
          let holdFront = false;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            if (r2.dead) continue;
            const ddx = r2.x - hr.x;
            const ddy = r2.y - hr.y;
            if (ddy <= 14 && ddx * ddx + ddy * ddy < (HERO_COLLIDE_DIST + 7) * (HERO_COLLIDE_DIST + 7)) {
              holdFront = true;
              break;
            }
          }
          this.moveLancerTransit(hr, ti, dt, heroSpdMult, holdFront);
        }
        const baseDmg = Math.max(1, Math.round((sp.heroDmg + lSt.dmgAdd) * this.mAtk()));
        if (!hr.awk && hr.y <= awkLineY) {
          const awkHp = Math.round(sp.heroAwkHp * lSt.hpMult * this.cardHeroHpMult * this.mHp());
          hr.awk = true;
          hr.hp = awkHp;
          hr.max = awkHp;
          this.addPop(hr.x, hr.y - 18, '🔱 LANCER AWAKENED! Charge +50%', '#6ee7b7');
        }
        hr.sw = Math.max(0, hr.sw - dt * 3.6);
        const lState = hr.lancerState ?? 'fight';
        const lMinY = sp.isHeroStage ? 136 : Math.max(HERO_MIN_Y, ti === 4 ? SIEGE_GATE_Y + 10 : 146);
        const lMaxY = sp.isHeroStage ? HERO_WALL_Y - 14 : lTransit ? CAN_Y - 16 : DIV_TOP;

        if (lState === 'charge') {
          const tx = hr.lancerTx ?? hr.x;
          const ty = hr.lancerTy ?? 185;
          const dx = tx - hr.x;
          const dy = ty - hr.y;
          const dist = Math.hypot(dx, dy);
          const step = lSt.chargeSpd * furyMult * heroMarchMult * dt;
          if (dist > 1) {
            hr.x += (dx / dist) * Math.min(step, dist);
            hr.y += (dy / dist) * Math.min(step, dist);
          }
          const wbL = wallBounds(ti, hr.y);
          hr.x = Math.max(wbL[0] + HERO_BODY_RAD, Math.min(wbL[1] - HERO_BODY_RAD, hr.x));
          hr.y = Math.max(lMinY, Math.min(lMaxY, hr.y));
          if (!sp.isHeroStage) this.clampLancerNormal(hr, lOldX, ti, lMaxY);

          const hitSet = hr.lancerHitIds ?? (hr.lancerHitIds = new Set<number>());
          const halfW = hr.awk ? lSt.awkChargeHalfW : lSt.chargeHalfW;
          const halfW2 = halfW * halfW;
          const cDmg = Math.max(1, Math.round(baseDmg * (hr.awk ? 1.5 : 1.0)));
          let hitBossOrElite = false;
          let cKills = 0;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            if (r2.dead) continue;
            const rdx = r2.x - hr.x;
            const rdy = r2.y - hr.y;
            const rd2 = rdx * rdx + rdy * rdy;
            if ((r2.isBoss || r2.isElite) && rd2 <= 24 * 24) {
              hitBossOrElite = true;
            }
            if (rd2 <= halfW2 && !hitSet.has(j)) {
              hitSet.add(j);
              const hitCDmg = Math.max(1, Math.round(cDmg * (r2.isBoss || r2.isElite ? lSt.bossDmgMult : 1.0)));
              if (r2.bossType === 'colossus' || r2.bossType === 'golem') {
                this.damageColossus(r2, hitCDmg, demo);
                if (this.mode === 'RESULT') return;
              } else {
                r2.hp -= hitCDmg * this.vulnMult(r2);
                if (r2.hp <= 0) {
                  r2.dead = true;
                  cKills++;
                  this.awardSpecialKill(r2, demo, 'Charge ');
                  this.tryPlagueSplit(r2, false);
                  this.triggerHeroExplode(r2.x, r2.y, demo);
                  this.triggerAcidRupture(r2, demo);
                } else if (!r2.isBoss) {
                  r2.x += (rdx >= 0 ? 1 : -1) * 14;
                  const wbR = wallBounds(ti, r2.y);
                  r2.x = Math.max(wbR[0] + RED_WALL_PAD, Math.min(wbR[1] - RED_WALL_PAD, r2.x));
                }
              }
            }
          }
          if (cKills > 0) {
            this.kills += cKills;
            this.goldAcc += cKills * sp.goldPerKill * this.effGoldMult();
            if (!demo && this.hasSyn('golden_crusade')) {
              this.goldAcc += cKills * sp.goldPerKill * this.effGoldMult();
              hr.hp = Math.min(hr.max, hr.hp + cKills);
            }
          }

          if (hitBossOrElite || dist <= 16 || hr.y <= 150 || (!sp.isHeroStage && hr.y <= lMinY + 1)) {
            // Impact shockwave (r=44)
            const impR2 = lSt.impactRadius * lSt.impactRadius;
            let impKills = 0;
            for (let j = 0; j < this.red.length; j++) {
              const r2 = this.red[j];
              if (r2.dead) continue;
              const rdx = r2.x - hr.x;
              const rdy = r2.y - hr.y;
              if (rdx * rdx + rdy * rdy <= impR2) {
                // Elite-only %HP shockwave (excludes bosses/colossus/golems/mini golems; half in Hero Arena)
                const elitePctDmg =
                  r2.isElite && !r2.isBoss && !r2.isMiniGolem && !r2.bossType
                    ? r2.maxHp * lSt.eliteImpactPct * (sp.isHeroStage ? 0.5 : 1.0)
                    : 0;
                const iDmg = Math.max(
                  1,
                  Math.round(baseDmg * (r2.isBoss || r2.isElite ? lSt.bossDmgMult : 1.0) + elitePctDmg),
                );
                r2.slowTimer = Math.max(r2.slowTimer ?? 0, 1.0);
                r2.slowStrength = Math.max(r2.slowStrength ?? 0, 0.4);
                if (r2.bossType === 'colossus' || r2.bossType === 'golem') {
                  this.damageColossus(r2, iDmg, demo);
                  if (this.mode === 'RESULT') return;
                } else {
                  r2.hp -= iDmg * this.vulnMult(r2);
                  if (r2.hp <= 0) {
                    r2.dead = true;
                    impKills++;
                    this.awardSpecialKill(r2, demo, 'Spear ');
                    this.triggerHeroExplode(r2.x, r2.y, demo);
                    this.triggerAcidRupture(r2, demo);
                  }
                }
              }
            }
            if (impKills > 0) {
              this.kills += impKills;
              this.goldAcc += impKills * sp.goldPerKill * this.effGoldMult();
              if (!demo && this.hasSyn('golden_crusade')) {
                this.goldAcc += impKills * sp.goldPerKill * this.effGoldMult();
                hr.hp = Math.min(hr.max, hr.hp + impKills);
              }
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: hr.x, y: hr.y, r: 8, max: lSt.impactRadius, col: '#34d399' });
            }
            if (!demo) sfx.heroSwipe();
            hr.lancerState = 'fight';
            hr.lancerChargeCd = hr.awk ? lSt.awkReChargeCd : lSt.reChargeCd;
            hr.cd = 0.45;
            hr.sw = 1;
          }
        } else {
          // Fight state: approach to 48px spear range, line thrust 62x24, periodic re-charge
          let contactCnt = 0;
          let contactWeight = 0;
          let nearIdx = -1;
          let nearD2 = Number.POSITIVE_INFINITY;
          const colD2 = HERO_COLLIDE_DIST * HERO_COLLIDE_DIST;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            if (r2.dead) continue;
            const rdx = r2.x - hr.x;
            const rdy = r2.y - hr.y;
            const d2 = rdx * rdx + rdy * rdy;
            if (d2 < colD2) {
              contactCnt++;
              contactWeight += sp.isHeroStage ? (r2.isBoss ? 4.5 : r2.isElite ? 2.2 : 1.0) : 1.0;
            }
            if (d2 < nearD2) {
              nearD2 = d2;
              nearIdx = j;
            }
          }
          if (contactCnt > 0) {
            const contactCap = Math.max(sp.isHeroStage ? 28 : 13, sp.heroHp * 0.14);
            const contactPerEnemy = Math.max(1.6, sp.heroHp * 0.018);
            hr.hp -= Math.min(contactCap, contactWeight * contactPerEnemy) * dt;
            if (hr.hp <= 0) {
              hr.hp = 0;
              hr.dead = true;
              this.addPop(hr.x, hr.y - 20, '🔱 LANCER FELL!', '#fda4af');
              continue;
            }
          }

          hr.lancerChargeCd = (hr.lancerChargeCd ?? lSt.reChargeCd) - dt * furyMult;
          if (!lTransit && hr.lancerChargeCd <= 0 && nearIdx !== -1) {
            const tgt = this.pickLancerChargeTarget(hr.x, hr.y);
            hr.lancerState = 'charge';
            hr.lancerTx = tgt.x;
            hr.lancerTy = tgt.y;
            hr.lancerHitIds = new Set<number>();
            continue;
          }

          if (nearIdx !== -1) {
            const nr = this.red[nearIdx];
            const dist = Math.sqrt(nearD2) || 1;
            if (dist > 48 && !lTransit) {
              const spd = 44 * furyMult * heroMarchMult * dt;
              hr.x += ((nr.x - hr.x) / dist) * spd;
              hr.y += ((nr.y - hr.y) / dist) * spd;
            }
            const wbL = wallBounds(ti, hr.y);
            hr.x = Math.max(wbL[0] + HERO_BODY_RAD, Math.min(wbL[1] - HERO_BODY_RAD, hr.x));
            hr.y = Math.max(lMinY, Math.min(lMaxY, hr.y));
            if (!sp.isHeroStage) this.clampLancerNormal(hr, lOldX, ti, lMaxY);

            if ((hr.cd -= dt * furyMult) <= 0 && dist <= lSt.thrustRange + 8) {
              const ux = (nr.x - hr.x) / dist;
              const uy = (nr.y - hr.y) / dist;
              hr.lancerTx = hr.x + ux * lSt.thrustRange;
              hr.lancerTy = hr.y + uy * lSt.thrustRange;
              let tKills = 0;
              let tHits = 0;
              for (let j = 0; j < this.red.length; j++) {
                const r2 = this.red[j];
                if (r2.dead) continue;
                const vx = r2.x - hr.x;
                const vy = r2.y - hr.y;
                const proj = vx * ux + vy * uy;
                if (proj >= -6 && proj <= lSt.thrustRange) {
                  const perp = Math.abs(vx * -uy + vy * ux);
                  if (perp <= 12) {
                    tHits++;
                    const hitTDmg = Math.max(1, Math.round(baseDmg * (r2.isBoss || r2.isElite ? lSt.bossDmgMult : 1.0)));
                    if (r2.bossType === 'colossus' || r2.bossType === 'golem') {
                      this.damageColossus(r2, hitTDmg, demo);
                      if (this.mode === 'RESULT') return;
                    } else {
                      r2.hp -= hitTDmg * this.vulnMult(r2);
                      if (r2.hp <= 0) {
                        r2.dead = true;
                        tKills++;
                        this.awardSpecialKill(r2, demo, 'Spear ');
                        this.tryPlagueSplit(r2, false);
                        this.triggerHeroExplode(r2.x, r2.y, demo);
                        this.triggerAcidRupture(r2, demo);
                      } else if (!r2.isBoss && !r2.isMiniGolem) {
                        r2.y = Math.max(topMinY, r2.y - 8);
                      }
                    }
                  }
                }
              }
              if (tHits > 0) {
                hr.cd = lSt.thrustCd;
                hr.sw = 1;
                hr.hp -= 1.2;
                if (!demo) sfx.heroSwipe();
                if (tKills > 0) {
                  this.kills += tKills;
                  this.goldAcc += tKills * sp.goldPerKill * this.effGoldMult();
                  if (!demo && this.hasSyn('golden_crusade')) {
                    this.goldAcc += tKills * sp.goldPerKill * this.effGoldMult();
                    hr.hp = Math.min(hr.max, hr.hp + tKills);
                  }
                }
                if (hr.hp <= 0) {
                  hr.hp = 0;
                  hr.dead = true;
                  this.addPop(hr.x, hr.y - 20, '🔱 LANCER FELL!', '#fda4af');
                }
              } else {
                hr.cd = 0.2;
              }
            }
          } else if (!lTransit) {
            hr.y = Math.max(lMinY, hr.y - 38 * heroSpdMult * dt);
          }
        }
        continue;
      }

      const hSt = getHeroStats(hType, (s.heroes ?? ['paladin']).includes(hType) ? (s.heroLv?.[hType] ?? 1) : 1);

      if (!hr.awk && hr.y <= awkLineY) {
        if (hType === 'bannerman') {
          const bonusHp = Math.round(sp.heroHp * 0.21 * this.cardHeroHpMult * this.mHp());
          hr.awk = true;
          hr.max += bonusHp;
          hr.hp = Math.min(hr.max, hr.hp + bonusHp);
          this.addPop(hr.x, hr.y - 18, '🚩 BANNERMAN AWAKENED! +1.5s', '#fde047');
        } else {
          const awkHp = Math.round(sp.heroAwkHp * hSt.hpMult * this.cardHeroHpMult * this.mHp());
          hr.awk = true;
          hr.hp = awkHp;
          hr.max = awkHp;
          const awkMsg =
            hType === 'archmage' ? '⚡ ARCHMAGE AWAKENED! Chain +3' : `⚡ PALADIN AWAKENED! HP ${awkHp}`;
          this.addPop(hr.x, hr.y - 18, awkMsg, '#fde047');
        }
      }

      // Physical collision detection + nearest forward enemy for archmage range-keeping
      let frontBlocked = 0;
      let contactCnt = 0;
      let contactWeight = 0;
      let nearestFwdD2 = Number.POSITIVE_INFINITY;
      let arenaNearestX = 210;
      let arenaNearestD2 = Number.POSITIVE_INFINITY;
      const colD2 = HERO_COLLIDE_DIST * HERO_COLLIDE_DIST;
      const blkD2 = (HERO_COLLIDE_DIST + 7) * (HERO_COLLIDE_DIST + 7);
      for (let j = 0; j < this.red.length; j++) {
        const r2 = this.red[j];
        if (r2.dead) continue;
        const dxH = r2.x - hr.x;
        const dyH = r2.y - hr.y;
        const d2H = dxH * dxH + dyH * dyH;
        if (d2H < blkD2 && dyH <= 14) {
          frontBlocked++;
        }
        if (d2H < colD2) {
          contactCnt++;
          contactWeight += sp.isHeroStage ? (r2.isBoss ? 4.5 : r2.isElite ? 2.2 : 1.0) : 1.0;
        }
        if ((hType === 'archmage' || hType === 'bannerman') && r2.y <= hr.y + 18 && d2H < nearestFwdD2) {
          nearestFwdD2 = d2H;
        }
        if (sp.isHeroStage && d2H < arenaNearestD2) {
          arenaNearestD2 = d2H;
          arenaNearestX = r2.x;
        }
      }

      // Follow regular soldiers' open route; hero cannot bypass intact ropes (skip ropes/dividers in Hero Arena)
      const isFourH = ti === 3 || ti === 4 || ti === 5;
      const openHeroLaneX = this.getOpenHeroLaneX(ti);
      const hitCenterRope =
        !sp.isHeroStage &&
        this.cRope > 0 &&
        (isFourH ? hr.x >= DIV4_2 - 8 && hr.x <= DIV4_3 + 8 : hr.x >= DIV_L - 8 && hr.x <= DIV_R + 8) &&
        hr.y <= ROPE_Y + 16 &&
        hr.y >= ROPE_Y - 18;
      const hitLeftRope =
        !sp.isHeroStage && !isFourH && this.lRope > 0 && hr.x < DIV_L + 8 && hr.y <= ROPE_Y + 16 && hr.y >= ROPE_Y - 18;

      let targetX: number;
      if (sp.isHeroStage) {
        targetX = arenaNearestD2 < Number.POSITIVE_INFINITY ? arenaNearestX : 210;
      } else if (hr.y > DIV_BOT) {
        targetX = openHeroLaneX;
      } else if (hr.y > DIV_TOP) {
        if (hitCenterRope || hitLeftRope) {
          targetX = openHeroLaneX;
        } else {
          targetX = isFourH ? (hr.x < DIV4_2 ? 171.5 : 248.5) : hr.x < DIV_L ? 104 : hr.x > DIV_R ? 316 : 210;
        }
      } else if (hr.y > NECK_Y) {
        targetX = ti === 2 ? 185 : 210;
      } else {
        targetX = lkCnt ? lkX : vanX;
      }

      const oldHeroX = hr.x;
      const xMoveScale = frontBlocked > 0 ? 1.5 : hr.y > DIV_BOT ? 5.2 : 3.2;
      const maxDx = (frontBlocked > 0 ? 22 : 52) * heroSpdMult * dt;
      const rawDx = (targetX - hr.x) * dt * xMoveScale;
      hr.x += Math.max(-maxDx, Math.min(maxDx, rawDx));

      const heroMinY = sp.isHeroStage ? 136 : Math.max(HERO_MIN_Y, ti === 4 ? SIEGE_GATE_Y + 10 : 146);
      const heroMaxY = sp.isHeroStage ? HERO_WALL_Y - 14 : CAN_Y - 16;
      if (hitCenterRope || hitLeftRope) {
        // Blocked by intact rope: step down below divider to route through the open lane
        hr.y = Math.min(heroMaxY, hr.y + 42 * dt);
      } else if (hType === 'archmage') {
        if (nearestFwdD2 < 68 * 68) {
          hr.y = Math.min(heroMaxY, hr.y + 22 * heroSpdMult * dt);
        } else if (nearestFwdD2 <= 122 * 122) {
          // Hold casting stance at mid-range
        } else if (frontBlocked === 0) {
          const needsAlign = !sp.isHeroStage && hr.y > DIV_BOT && hr.y < DIV_BOT + 18 && Math.abs(hr.x - openHeroLaneX) > 22;
          if (!needsAlign) {
            hr.y = Math.max(heroMinY, hr.y - 42 * heroSpdMult * dt);
          }
        }
      } else if (hType === 'bannerman') {
        if (nearestFwdD2 < 34 * 34) {
          hr.y = Math.min(heroMaxY, hr.y + 18 * heroSpdMult * dt);
        } else if (nearestFwdD2 <= 58 * 58) {
          // Hold banner aura stance just behind the frontline
        } else if (frontBlocked === 0) {
          const needsAlign = !sp.isHeroStage && hr.y > DIV_BOT && hr.y < DIV_BOT + 18 && Math.abs(hr.x - openHeroLaneX) > 22;
          if (!needsAlign) {
            hr.y = Math.max(heroMinY, hr.y - 32 * heroSpdMult * dt);
          }
        }
      } else if (frontBlocked === 0) {
        // Wait at divider entrance briefly if still aligning horizontally to open lane
        const needsAlign = !sp.isHeroStage && hr.y > DIV_BOT && hr.y < DIV_BOT + 18 && Math.abs(hr.x - openHeroLaneX) > 22;
        if (!needsAlign) {
          hr.y = Math.max(heroMinY, hr.y - 46.2 * heroSpdMult * dt);
        }
      } else {
        // Blocked by enemy collision: hold frontline or yield slightly if heavily swarmed
        const swarmPush = frontBlocked >= 6 ? Math.min(12, (frontBlocked - 5) * 1.8) * dt : 0;
        hr.y = Math.min(heroMaxY, Math.max(heroMinY, hr.y + swarmPush));
      }

      // Hard clamp against intact ropes and lane dividers
      if (!sp.isHeroStage) {
        if (
          this.cRope > 0 &&
          (isFourH ? hr.x >= DIV4_2 - 6 && hr.x <= DIV4_3 + 6 : hr.x >= DIV_L - 6 && hr.x <= DIV_R + 6) &&
          hr.y < ROPE_Y + 12 &&
          hr.y >= ROPE_Y - 26
        ) {
          hr.y = ROPE_Y + 12;
        }
        if (!isFourH && this.lRope > 0 && hr.x < DIV_L + 6 && hr.y < ROPE_Y + 12 && hr.y >= ROPE_Y - 26) {
          hr.y = ROPE_Y + 12;
        }
      }

      const wbH = wallBounds(ti, hr.y);
      let minHX = wbH[0] + HERO_BODY_RAD + 1;
      let maxHX = ti === 2 && hr.y >= SEAL_TOP + 4 ? DIV_R - HERO_BODY_RAD + 2 : wbH[1] - HERO_BODY_RAD - 1;
      if (!sp.isHeroStage && hr.y >= DIV_TOP && hr.y <= DIV_BOT) {
        if (isFourH) {
          if (hr.x < DIV4_2) {
            minHX = DIV4_1 + 10;
            maxHX = DIV4_2 - 10;
          } else {
            minHX = DIV4_2 + 10;
            maxHX = DIV4_3 - 10;
          }
        } else if (hr.x < DIV_L) {
          minHX = Math.max(minHX, 58 + HERO_BODY_RAD * 0.7);
          maxHX = DIV_L - 12;
        } else if (hr.x <= DIV_R) {
          minHX = DIV_L + 12;
          maxHX = DIV_R - 12;
        }
      }
      hr.x = Math.max(minHX, Math.min(Math.max(minHX, maxHX), hr.x));
      if (!sp.isHeroStage) this.enforceDividerWalls(oldHeroX, hr, ti, 14);
      hr.y = Math.max(heroMinY, Math.min(heroMaxY, hr.y));

      if (contactCnt > 0) {
        const contactCap = Math.max(sp.isHeroStage ? 28 : 13, sp.heroHp * 0.14);
        const contactPerEnemy = Math.max(1.6, sp.heroHp * 0.018);
        hr.hp -= Math.min(contactCap, contactWeight * contactPerEnemy) * dt;
        if (hr.hp <= 0) {
          hr.hp = 0;
          hr.dead = true;
          const hDef = HERO_MAP[hType] ?? HERO_MAP.paladin;
          this.addPop(hr.x, hr.y - 20, `${hDef.icon} ${hDef.name} FELL!`, '#fda4af');
          continue;
        }
      }

      hr.sw = Math.max(0, hr.sw - dt * 3.2);
      if (hType === 'bannerman') {
        const bannerDrainPerSec = sp.heroHp * 0.14 * this.mHp();
        hr.hp -= bannerDrainPerSec * dt;
        if (hr.hp <= 0) {
          hr.hp = 0;
          hr.dead = true;
          if (this.rings.length < 36) {
            this.rings.push({ x: hr.x, y: hr.y, r: 8, max: 26, col: '#fde047' });
          }
          this.addPop(hr.x, hr.y - 20, '🚩 BANNERMAN RETIRES!', '#fde68a');
          continue;
        }
        hr.cloneCd = (hr.cloneCd ?? 0.4) - dt * heroBoost;
        if (hr.cloneCd <= 0) {
          const auraRad = hSt.auraRadius + (hr.awk ? 24 : 0);
          const auraR2 = auraRad * auraRad;
          let cloned = 0;
          const bSnapLen = this.blue.length;
          for (let bi = 0; bi < bSnapLen && cloned < hSt.cloneCount; bi++) {
            const bu = this.blue[bi];
            if (bu.dead || bu.bannerBuffed || bu.power <= 0) continue;
            const dxb = bu.x - hr.x;
            const dyb = bu.y - hr.y;
            if (dxb * dxb + dyb * dyb <= auraR2) {
              bu.bannerBuffed = true;
              bu.power = Math.min(64, bu.power + (hr.awk ? 2 : 1));
              this.spawnBlue(
                bu.x + (Math.random() - 0.5) * 12,
                bu.y + 4,
                bu.originLane,
                bu.tier1Used,
                bu.neckUsed,
                bu.power,
                bu.variant,
                true,
                !!bu.eliteGuard,
                s.chargeCritLv > 0,
              );
              cloned++;
            }
          }
          if (cloned > 0) {
            hr.cloneCd = hSt.auraPulseCd;
            hr.sw = Math.max(hr.sw, 0.7);
            if (this.rings.length < 36) {
              this.rings.push({ x: hr.x, y: hr.y, r: 8, max: auraRad, col: '#fde047' });
            }
            this.addPop(hr.x, hr.y - 22, `🚩 x2 BOOST +${cloned}!`, '#fde047');
          } else {
            hr.cloneCd = 0.25;
          }
        }
      }
      if ((hr.cd -= dt * furyMult) <= 0) {
        if (hType === 'archmage') {
          // Storm Archmage: mid-range chain lightning
          const castR2 = hSt.radius * hSt.radius;
          let firstIdx = -1;
          let bestScore = -1e9;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            if (r2.dead) continue;
            const d2 = (r2.x - hr.x) * (r2.x - hr.x) + (r2.y - hr.y) * (r2.y - hr.y);
            if (d2 <= castR2) {
              // Prioritize lowest/closest threat
              const score = r2.y * 2 - Math.sqrt(d2);
              if (score > bestScore) {
                bestScore = score;
                firstIdx = j;
              }
            }
          }
          if (firstIdx >= 0) {
            const maxChain = hSt.chainCount + (hr.awk ? 3 : 0);
            const hitSet = new Set<number>([firstIdx]);
            const pts: Array<{ x: number; y: number }> = [{ x: hr.x, y: hr.y - 22 }];
            let curIdx = firstIdx;
            let kl = 0;
            const jumpR2 = 82 * 82;
            for (let step = 0; step < maxChain && curIdx >= 0; step++) {
              const target = this.red[curIdx];
              pts.push({ x: target.x, y: target.y - 8 });
              const dmg = Math.max(
                1,
                Math.round((sp.heroDmg + hSt.dmgAdd) * (target.isBoss || target.isElite ? hSt.bossDmgMult : 1) * this.mAtk()),
              );
              if (target.bossType === 'colossus' || target.bossType === 'golem') {
                this.damageColossus(target, dmg, demo);
                if (this.mode === 'RESULT') return;
              } else {
                target.hp -= dmg * this.vulnMult(target);
                if (hr.awk) {
                  target.slowTimer = Math.max(target.slowTimer ?? 0, 0.85);
                  target.slowStrength = Math.max(target.slowStrength ?? 0, 0.45);
                }
                if (target.hp <= 0) {
                  target.dead = true;
                  kl++;
                  this.awardSpecialKill(target, demo, 'Bolt ');
                  this.triggerHeroExplode(target.x, target.y, demo);
                  this.triggerAcidRupture(target, demo);
                }
              }
              let nextIdx = -1;
              let nextD2 = jumpR2;
              for (let j = 0; j < this.red.length; j++) {
                if (hitSet.has(j)) continue;
                const cand = this.red[j];
                if (cand.dead) continue;
                const d2 = (cand.x - target.x) * (cand.x - target.x) + (cand.y - target.y) * (cand.y - target.y);
                if (d2 <= nextD2) {
                  nextD2 = d2;
                  nextIdx = j;
                }
              }
              if (nextIdx >= 0) hitSet.add(nextIdx);
              curIdx = nextIdx;
            }
            if (kl > 0) {
              this.kills += kl;
              this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
              if (!demo && this.hasSyn('golden_crusade')) {
                this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
                hr.hp = Math.min(hr.max, hr.hp + kl);
              }
            }
            this.lightningArcs.push({ pts, t: 0, maxT: 0.24, awk: hr.awk });
            hr.cd = hr.awk ? hSt.awkCd : hSt.cd;
            hr.sw = 1;
            hr.hp -= 1.6;
            if (!demo) sfx.chainLightning();
            if (hr.hp <= 0) {
              hr.hp = 0;
              hr.dead = true;
              this.addPop(hr.x, hr.y - 20, '⚡ ARCHMAGE FELL!', '#fda4af');
            }
          } else {
            hr.cd = 0.22;
          }
        } else if (hType === 'bannerman') {
          // Royal Bannerman: Golden Warcry wave (AoE dmg + slow + knockback + ally power buff)
          const auraRad = hSt.auraRadius + (hr.awk ? 24 : 0);
          const auraR2 = auraRad * auraRad;
          const warcryDmg = Math.max(1, Math.round((sp.heroDmg + hSt.dmgAdd) * this.mAtk()));
          let hits = 0;
          let kl = 0;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            if (r2.dead) continue;
            const dxR = r2.x - hr.x;
            const dyR = r2.y - hr.y;
            if (dxR * dxR + dyR * dyR <= auraR2) {
              hits++;
              r2.slowTimer = Math.max(r2.slowTimer ?? 0, 1.5);
              r2.slowStrength = Math.max(r2.slowStrength ?? 0, 0.4);
              const hitDmg = Math.max(1, Math.round(warcryDmg * (r2.isBoss || r2.isElite ? 1.6 : 1.0)));
              if (r2.bossType === 'colossus' || r2.bossType === 'golem') {
                this.damageColossus(r2, hitDmg, demo);
                if (this.mode === 'RESULT') return;
              } else {
                r2.hp -= hitDmg * this.vulnMult(r2);
                if (r2.hp <= 0) {
                  r2.dead = true;
                  kl++;
                  this.awardSpecialKill(r2, demo, 'Cry ');
                  this.triggerHeroExplode(r2.x, r2.y, demo);
                  this.triggerAcidRupture(r2, demo);
                } else if (!r2.isBoss && !r2.isMiniGolem) {
                  r2.y = Math.max(topMinY, r2.y - 28);
                  const wbR = wallBounds(ti, r2.y);
                  r2.x = Math.max(wbR[0] + RED_WALL_PAD, Math.min(wbR[1] - RED_WALL_PAD, r2.x));
                }
              }
            }
          }
          let buffed = 0;
          for (let bi = 0; bi < this.blue.length && buffed < hSt.cloneCount; bi++) {
            const bu = this.blue[bi];
            if (bu.dead || bu.power <= 0) continue;
            const dxb = bu.x - hr.x;
            const dyb = bu.y - hr.y;
            if (dxb * dxb + dyb * dyb <= auraR2) {
              bu.power = Math.min(64, bu.power + 1);
              buffed++;
            }
          }
          if (hits > 0 || buffed > 0) {
            if (kl > 0) {
              this.kills += kl;
              this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
              if (!demo && this.hasSyn('golden_crusade')) {
                this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
                const drainCap = Math.max(1, Math.round(sp.heroHp * 0.042 * this.mHp()));
                hr.hp = Math.min(hr.max, hr.hp + Math.min(drainCap, kl));
              }
            }
            hr.cd = hSt.cloneInterval;
            hr.sw = 1;
            if (this.rings.length < 36) {
              this.rings.push({ x: hr.x, y: hr.y, r: 10, max: auraRad, col: '#fde047' });
            }
            if (this.rings.length < 36) {
              this.rings.push({ x: hr.x, y: hr.y, r: 6, max: auraRad * 0.65, col: '#fef08a' });
            }
            this.addPop(hr.x, hr.y - 26, '🚩 WAR CRY!', '#fde047');
            if (!demo) sfx.bannerRally();
          } else {
            hr.cd = 0.45;
          }
        } else {
          // Royal Paladin: frontline melee cleave (no screen shake)
          let hits = 0;
          let kl = 0;
          const palDmg = Math.max(1, Math.round((sp.heroDmg + hSt.dmgAdd) * this.mAtk()));
          const palR2 = hSt.radius * hSt.radius;
          for (let j = 0; j < this.red.length; j++) {
            const r2 = this.red[j];
            const dxH = r2.x - hr.x;
            const dyH = r2.y - hr.y;
            const d2H = dxH * dxH + dyH * dyH;
            if (!r2.dead && dyH < 20 && d2H < palR2) {
              hits++;
              if (r2.bossType === 'colossus' || r2.bossType === 'golem') {
                this.damageColossus(r2, palDmg, demo);
                if (this.mode === 'RESULT') return;
              } else {
                r2.hp -= palDmg * this.vulnMult(r2);
                if (r2.hp <= 0) {
                  r2.dead = true;
                  kl++;
                  this.awardSpecialKill(r2, demo, '');
                  this.tryPlagueSplit(r2, false);
                  this.triggerHeroExplode(r2.x, r2.y, demo);
                  this.triggerAcidRupture(r2, demo);
                } else if (!r2.isBoss && !r2.isMiniGolem) {
                  // Slight knockback exclusively from the swiping attack
                  r2.y = Math.max(topMinY, r2.y - 7);
                  r2.x += (dxH >= 0 ? 1 : -1) * 3.5;
                  const wbR = wallBounds(ti, r2.y);
                  r2.x = Math.max(wbR[0] + RED_WALL_PAD, Math.min(wbR[1] - RED_WALL_PAD, r2.x));
                }
              }
            }
          }
          if (hits > 0) {
            hr.cd = hr.awk ? hSt.awkCd : hSt.cd;
            hr.sw = 1;
            if (!demo) {
              sfx.heroSwipe();
            }
            if (kl > 0) {
              this.kills += kl;
              this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
              if (!demo && this.hasSyn('golden_crusade')) {
                this.goldAcc += kl * sp.goldPerKill * this.effGoldMult();
                hr.hp = Math.min(hr.max, hr.hp + kl);
              }
            }
            hr.hp -= Math.min(6, Math.max(2, Math.ceil(hits * 0.14)));
            this.rings.push({ x: hr.x, y: hr.y - 10, r: 10, max: hSt.radius, col: '#fde047' });
            this.addPop(hr.x, hr.y - 24, kl > 0 ? '⚔️ SWEEP ×' + kl + '!' : '⚔️ HIT ×' + hits + '!', '#fef08a');
            if (hr.hp <= 0) {
              hr.hp = 0;
              hr.dead = true;
            }
          }
        }
      }
    }

    for (let li = this.lightningArcs.length - 1; li >= 0; li--) {
      this.lightningArcs[li].t += dt;
      if (this.lightningArcs[li].t >= this.lightningArcs[li].maxT) {
        swapPop(this.lightningArcs, li);
      }
    }

    // Battering Rams (Siege theme 4) marching up open lane toward Enemy Castle gate
    for (let rm = 0; rm < this.rams.length; rm++) {
      const ram = this.rams[rm];
      if (ram.dead) continue;
      const oldRamX = ram.x;
      const openRamX = this.cRope <= 0 ? 248.5 : 171.5;
      const targetX = ram.y > DIV_BOT ? openRamX : ram.y > DIV_TOP ? (ram.x >= DIV4_2 && this.cRope <= 0 ? 248.5 : 171.5) : 210;
      ram.x += (targetX - ram.x) * Math.min(1, dt * 4.5);
      ram.y -= 52 * dt;

      const wbRm = wallBounds(ti, ram.y);
      ram.x = Math.max(wbRm[0] + 16, Math.min(wbRm[1] - 16, ram.x));
      this.enforceDividerWalls(oldRamX, ram, ti, 14);
      if (ram.y >= SEAL_TOP + 4 && ram.y <= DIV_BOT) {
        if (this.cRope > 0) {
          ram.x = Math.max(DIV4_1 + 14, Math.min(DIV4_2 - 14, ram.x));
        } else {
          ram.x = Math.max(DIV4_1 + 14, Math.min(DIV4_3 - 14, ram.x));
        }
      }

      let ramContacts = 0;
      let ramKills = 0;
      const ramAttack = (ram.cd -= dt) <= 0;
      let ramHits = 0;
      for (let j = 0; j < this.red.length; j++) {
        const rr = this.red[j];
        if (rr.dead) continue;
        const dxR = rr.x - ram.x;
        const dyR = rr.y - ram.y;
        const d2R = dxR * dxR + dyR * dyR;
        if (d2R <= 26 * 26) ramContacts++;
        if (ramAttack && ramHits < 6 && d2R <= 34 * 34 && dyR <= 22) {
          rr.hp -= sp.heroDmg * this.mAtk();
          ramHits++;
          if (rr.hp <= 0) {
            rr.dead = true;
            ramKills++;
            this.awardSpecialKill(rr, demo, 'Ram ');
          } else if (!rr.isBoss) {
            rr.x += (dxR >= 0 ? 1 : -1) * 7;
            const wbR = wallBounds(ti, rr.y);
            rr.x = Math.max(wbR[0] + RED_WALL_PAD, Math.min(wbR[1] - RED_WALL_PAD, rr.x));
          }
        }
      }
      if (ramHits > 0) {
        ram.cd = 0.35;
        if (ramKills > 0) {
          this.kills += ramKills;
          this.goldAcc += ramKills * sp.goldPerKill * this.effGoldMult();
        }
      }
      if (ramContacts > 0) {
        const ramContactCap = Math.max(11, sp.ramHp * 0.14);
        const ramContactPerEnemy = Math.max(1.4, sp.ramHp * 0.018);
        ram.hp -= Math.min(ramContactCap, ramContacts * ramContactPerEnemy) * dt;
        if (ram.hp <= 0) {
          ram.hp = 0;
          ram.dead = true;
          this.underlayDirty = true;
          this.addPop(ram.x, ram.y - 20, '🐏 RAM DESTROYED!', '#fda4af');
          continue;
        }
      }
      if (ram.y <= SIEGE_GATE_Y + 14) {
        ram.dead = true;
        this.underlayDirty = true;
        const gBr2 = 65 * 65;
        let gKills = 0;
        for (let j = 0; j < this.red.length; j++) {
          const rr = this.red[j];
          if (rr.dead) continue;
          const dxG = rr.x - ram.x;
          const dyG = rr.y - ram.y;
          if (dxG * dxG + dyG * dyG <= gBr2) {
            rr.hp -= sp.bombDmg * this.mAtk();
            if (rr.hp <= 0) {
              rr.dead = true;
              gKills++;
              this.awardSpecialKill(rr, demo, 'Gate ');
            }
          }
        }
        if (gKills > 0) {
          this.kills += gKills;
          this.goldAcc += gKills * sp.goldPerKill * this.effGoldMult();
        }
        const ramGuardSuffix = this.hasLivingBoss() ? ' (🛡️-25%)' : '';
        if (!demo) {
          sfx.artillery();
          this.addShake(6.2);
        }
        const ramDmg = this.damageCastle(sp.ramCastleDmg, ram.x, SIEGE_GATE_Y + 6, demo, true);
        this.addPop(ram.x, SIEGE_GATE_Y + 6, `🐏 GATE HIT -${formatGold(ramDmg)}!${ramGuardSuffix}`, '#fde047');
        if (this.mode === 'RESULT') return;
      }
    }

    this.grid.ensureCap(this.red.length);
    this.grid.indexMain(this.red);
    const livingBehemoths: RedUnit[] = [];
    const livingColossus: RedUnit[] = [];
    for (let rbi = 0; rbi < this.red.length; rbi++) {
      const rb = this.red[rbi];
      if (!rb.dead) {
        if (rb.bossType === 'behemoth') livingBehemoths.push(rb);
        else if (rb.bossType === 'colossus' || rb.bossType === 'golem') livingColossus.push(rb);
      }
    }
    const frostSt = getCannonStats('frost', s.cannonLv?.frost ?? 1);
    const frostHitBudget = { left: 10 };
    for (let i = 0; i < this.blue.length; i++) {
      const bu = this.blue[i];
      if (bu.dead || bu.power <= 0) continue;

      // Colossus / Giant Golem hitbox (r=46 / r=48)
      if (livingColossus.length > 0) {
        let hitColossus = false;
        for (let sc = 0; sc < livingColossus.length && !bu.dead; sc++) {
          const col = livingColossus[sc];
          if (col.dead) continue;
          const hitR = col.bossType === 'golem' ? 48 : 46;
          const colD2 = (bu.x - col.x) * (bu.x - col.x) + (bu.y - col.y) * (bu.y - col.y);
          if (colD2 <= hitR * hitR) {
            hitColossus = true;
            const isChilled = (col.slowTimer ?? 0) > 0 || (!demo && this.freezeTimer > 0);
            const shatterMult = bu.variant === 'frost' && isChilled ? 1 + frostSt.frostShatterBonus : 1;
            let critMult = 1;
            if (bu.chargeCritReady) {
              bu.chargeCritReady = false;
              const cc = getChargeCritChance(s.chargeCritLv);
              if (cc > 0 && Math.random() < cc) {
                critMult = 1.8;
                if (this.rings.length < 36) {
                  this.rings.push({ x: (bu.x + col.x) * 0.5, y: (bu.y + col.y) * 0.5, r: 3, max: 14, col: '#fde047' });
                }
              }
            }
            const cavBonus = bu.cavalryReady ? Math.max(1, Math.round(bu.power * 0.35)) : 0;
            if (bu.cavalryReady) bu.cavalryReady = false;
            const mA = this.mAtk();
            const rawDeal = (bu.power + cavBonus) * shatterMult * critMult * mA;
            const weakMult =
              (col.bossType === 'golem'
                ? col.bossPhase === 'crack'
                  ? 1.35
                  : 1.0
                : col.bossPhase === 'recover'
                  ? 1.5
                  : 1.0) * this.vulnMult(col);
            const effNeed = Math.min(col.hp, rawDeal * weakMult);
            const powerUsed =
              Math.max(0, effNeed - cavBonus * shatterMult * critMult * weakMult * mA) /
              (weakMult * shatterMult * critMult * mA);
            bu.power = Math.max(0, bu.power - Math.min(bu.power, powerUsed));
            if (bu.power < 0.01) bu.power = 0;
            const killed = this.damageColossus(col, rawDeal, demo);
            if (bu.variant === 'frost') this.applyFrostHitChill(col, frostSt, frostHitBudget);
            if (bu.power <= 0) {
              bu.dead = true;
              if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
            }
            if (this.rings.length < 36) {
              this.rings.push({
                x: (bu.x + col.x) * 0.5,
                y: (bu.y + col.y) * 0.5,
                r: 3,
                max: killed ? 56 : col.bossPhase === 'recover' || col.bossPhase === 'crack' ? 14 : 10,
                col: col.bossPhase === 'recover' || col.bossPhase === 'crack' ? '#fde047' : '#c084fc',
              });
            }
            if (this.mode === 'RESULT') return;
            break;
          }
        }
        if (hitColossus || bu.dead || bu.power <= 0) continue;
      }

      // Body-only hitbox (r=30) for Lava Behemoth across all phases (excludes axe/shockwave visuals)
      if (livingBehemoths.length > 0) {
        let hitBehemoth = false;
        for (let sb = 0; sb < livingBehemoths.length && !bu.dead; sb++) {
          const beh = livingBehemoths[sb];
          if (beh.dead) continue;
          const bodyD2 = (bu.x - beh.x) * (bu.x - beh.x) + (bu.y - beh.y) * (bu.y - beh.y);
          if (bodyD2 <= 30 * 30) {
            hitBehemoth = true;
            const isChilled = (beh.slowTimer ?? 0) > 0 || (!demo && this.freezeTimer > 0);
            const shatterMult = bu.variant === 'frost' && isChilled ? 1 + frostSt.frostShatterBonus : 1;
            let critMult = 1;
            if (bu.chargeCritReady) {
              bu.chargeCritReady = false;
              const cc = getChargeCritChance(s.chargeCritLv);
              if (cc > 0 && Math.random() < cc) {
                critMult = 1.8;
                if (this.rings.length < 36) {
                  this.rings.push({ x: (bu.x + beh.x) * 0.5, y: (bu.y + beh.y) * 0.5, r: 3, max: 14, col: '#fde047' });
                }
              }
            }
            const dmgMult = (beh.bossPhase === 'recover' ? 1.25 : 1) * shatterMult * critMult * this.vulnMult(beh) * this.mAtk();
            const effDeal = beh.hp > 0 ? Math.min(beh.hp, bu.power * dmgMult) : 0;
            beh.hp -= effDeal;
            bu.power = Math.max(0, bu.power - effDeal / dmgMult);
            if (bu.power < 0.01) bu.power = 0;
            if (bu.variant === 'frost') this.applyFrostHitChill(beh, frostSt, frostHitBudget);
            let killed = false;
            if (beh.hp <= 0) {
              beh.dead = true;
              killed = true;
              this.kills++;
              this.goldAcc += sp.goldPerKill * this.effGoldMult();
              this.awardSpecialKill(beh, demo, '');
              this.triggerAcidRupture(beh, demo);
            }
            if (bu.power <= 0) {
              bu.dead = true;
              if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
            }
            if (this.rings.length < 36) {
              this.rings.push({
                x: (bu.x + beh.x) * 0.5,
                y: (bu.y + beh.y) * 0.5,
                r: 3,
                max: killed ? 52 : 11,
                col: killed ? '#f97316' : '#fde047',
              });
            }
            break;
          }
        }
        if (hitBehemoth || bu.dead || bu.power <= 0) continue;
      }

      const cx = (bu.x / CELL) | 0;
      const cy = (bu.y / CELL) | 0;
      const bD2 = COMBAT_HIT_DIST * COMBAT_HIT_DIST;
      for (let dy = -2; dy <= 2 && !bu.dead; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= GH) continue;
        for (let dx = -2; dx <= 2 && !bu.dead; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= GW) continue;
          for (let j = this.grid.hA[ny * GW + nx]; j !== -1 && !bu.dead; j = this.grid.nA[j]) {
            const rr = this.red[j];
            if (rr.dead || rr.bossType === 'behemoth' || rr.bossType === 'colossus' || rr.bossType === 'golem') continue;
            const d2 = (bu.x - rr.x) * (bu.x - rr.x) + (bu.y - rr.y) * (bu.y - rr.y);
            const unitPad = rr.isBoss
              ? rr.bossType === 'overlord' || rr.bossType === 'summoner'
                ? 10
                : 7
              : rr.isElite || rr.isMiniGolem
                ? 4
                : 0;
            const hitSq = unitPad > 0 ? (COMBAT_HIT_DIST + unitPad) * (COMBAT_HIT_DIST + unitPad) : bD2;
            if (d2 <= hitSq) {
              if (bu.cavalryReady) {
                bu.cavalryReady = false;
                rr.hp -= Math.max(1, Math.round(bu.power * 0.35));
                if (!rr.isBoss && !rr.isMiniGolem && rr.hp > 0) {
                  rr.y = Math.max(122, rr.y - 14);
                }
              }
              const isChilled = (rr.slowTimer ?? 0) > 0 || (!demo && this.freezeTimer > 0);
              const shatterMult = bu.variant === 'frost' && isChilled ? 1 + frostSt.frostShatterBonus : 1;
              let critMult = 1;
              if (bu.chargeCritReady) {
                bu.chargeCritReady = false;
                const cc = getChargeCritChance(s.chargeCritLv);
                if (cc > 0 && Math.random() < cc) {
                  critMult = 1.8;
                  if (this.rings.length < 36) {
                    this.rings.push({ x: (bu.x + rr.x) * 0.5, y: (bu.y + rr.y) * 0.5, r: 3, max: 14, col: '#fde047' });
                  }
                }
              }
              const totalMult = shatterMult * critMult * this.vulnMult(rr) * this.mAtk();
              const dmgToRed = rr.hp > 0 ? Math.min(bu.power * totalMult, rr.hp) : 0;
              rr.hp -= dmgToRed;
              bu.power = Math.max(0, bu.power - dmgToRed / totalMult);
              if (bu.power < 0.01) bu.power = 0;
              if (bu.variant === 'frost') this.applyFrostHitChill(rr, frostSt, frostHitBudget);
              let killed = false;
              if (rr.hp <= 0) {
                rr.dead = true;
                killed = true;
                this.kills++;
                this.goldAcc += sp.goldPerKill * this.effGoldMult();
                if (rr.isBoss || rr.isElite) {
                  this.awardSpecialKill(rr, demo, '');
                } else {
                  if (!demo) sfx.hit();
                  this.tryPlagueSplit(rr, false);
                }
                this.triggerAcidRupture(rr, demo);
                const siegeProc = bu.variant === 'siege' && Math.random() < canSt.siegeExplodeChance;
                const cardProc = !demo && this.cardExplodeChance > 0 && Math.random() < this.cardExplodeChance;
                if (siegeProc || cardProc) {
                  const ex = rr.x;
                  const ey = rr.y;
                  const isFirestorm = !demo && cardProc && this.hasSyn('firestorm');
                  let rad = cardProc
                    ? Math.max(26, canSt.siegeExplodeRadius)
                    : canSt.siegeExplodeRadius;
                  const baseUnitPower = getSoldierHp(s.soldierHpLv) * canSt.hpMult;
                  const siegeEx = siegeProc
                    ? Math.max(
                        canSt.siegeExplodeDmg,
                        Math.round(baseUnitPower * (canSt.siegeExplodeDmg >= 2 ? 0.55 : 0.35)),
                      ) * this.mAtk()
                    : 0;
                  const cardEx = cardProc ? Math.max(1, Math.round(baseUnitPower * 0.4)) * this.mAtk() : 0;
                  let exDmg = Math.max(siegeEx, cardEx);
                  const chainDmg = Math.max(1, Math.round(baseUnitPower * 0.35)) * this.mAtk();
                  if (isFirestorm) {
                    rad = Math.max(rad, 38);
                    exDmg = Math.max(exDmg, Math.max(2, Math.round(baseUnitPower * 0.7)) * this.mAtk());
                  }
                  const rad2 = rad * rad;
                  const ecx = (ex / CELL) | 0;
                  const ecy = (ey / CELL) | 0;
                  const chainTargets: Array<[number, number]> = [];
                  for (let edy = -4; edy <= 4; edy++) {
                    const eny = ecy + edy;
                    if (eny < 0 || eny >= GH) continue;
                    for (let edx = -4; edx <= 4; edx++) {
                      const enx = ecx + edx;
                      if (enx < 0 || enx >= GW) continue;
                      for (let ej = this.grid.hA[eny * GW + enx]; ej !== -1; ej = this.grid.nA[ej]) {
                        const er = this.red[ej];
                        if (er.dead) continue;
                        const ddx = er.x - ex;
                        const ddy = er.y - ey;
                        if (ddx * ddx + ddy * ddy <= rad2) {
                          if (er.bossType === 'colossus' || er.bossType === 'golem') {
                            this.damageColossus(er, exDmg, demo);
                            if (this.mode === 'RESULT') return;
                          } else {
                            er.hp -= exDmg;
                            if (er.hp <= 0) {
                              er.dead = true;
                              this.kills++;
                              this.goldAcc += sp.goldPerKill * this.effGoldMult();
                              if (er.isBoss || er.isElite) this.awardSpecialKill(er, demo, 'Blast ');
                              if (isFirestorm && chainTargets.length < 2) {
                                chainTargets.push([er.x, er.y]);
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                  if (this.rings.length < 36) {
                    this.rings.push({
                      x: ex,
                      y: ey,
                      r: 5,
                      max: rad + 2,
                      col: '#f97316',
                    });
                  }
                  // Firestorm 1-time secondary chain explosion (no recursion, max 2 kills)
                  if (chainTargets.length > 0) {
                    const cRad2 = 28 * 28;
                    for (let ct = 0; ct < chainTargets.length; ct++) {
                      const [cx2, cy2] = chainTargets[ct];
                      const gcx = (cx2 / CELL) | 0;
                      const gcy = (cy2 / CELL) | 0;
                      for (let cdy = -3; cdy <= 3; cdy++) {
                        const cny = gcy + cdy;
                        if (cny < 0 || cny >= GH) continue;
                        for (let cdx = -3; cdx <= 3; cdx++) {
                          const cnx = gcx + cdx;
                          if (cnx < 0 || cnx >= GW) continue;
                          for (let cj = this.grid.hA[cny * GW + cnx]; cj !== -1; cj = this.grid.nA[cj]) {
                            const cr = this.red[cj];
                            if (cr.dead) continue;
                            const ddx = cr.x - cx2;
                            const ddy = cr.y - cy2;
                            if (ddx * ddx + ddy * ddy <= cRad2) {
                              if (cr.bossType === 'colossus' || cr.bossType === 'golem') {
                                this.damageColossus(cr, chainDmg, demo);
                                if (this.mode === 'RESULT') return;
                              } else {
                                cr.hp -= chainDmg;
                                if (cr.hp <= 0) {
                                  cr.dead = true;
                                  this.kills++;
                                  this.goldAcc += sp.goldPerKill * this.effGoldMult();
                                  if (cr.isBoss || cr.isElite) this.awardSpecialKill(cr, demo, 'Chain ');
                                }
                              }
                            }
                          }
                        }
                      }
                      if (this.rings.length < 36) {
                        this.rings.push({ x: cx2, y: cy2, r: 4, max: 30, col: '#fde047' });
                      }
                    }
                  }
                }
              }
              if (bu.power <= 0) {
                bu.dead = true;
                if (bu.variant === 'frost') this.triggerFrostDeath(bu.x, bu.y, demo);
              }
              if (this.rings.length < 36) {
                const isFinalBoss = rr.bossType === 'overlord' || rr.bossType === 'summoner';
                this.rings.push({
                  x: (bu.x + rr.x) * 0.5,
                  y: (bu.y + rr.y) * 0.5,
                  r: 3,
                  max: rr.isBoss && killed ? (isFinalBoss ? 48 : 36) : rr.isElite && killed ? 22 : killed ? 13 : 9,
                  col: isFinalBoss
                    ? '#c084fc'
                    : rr.isBoss
                      ? '#fbbf24'
                      : rr.isElite
                        ? '#fb7185'
                        : killed
                          ? '#fff'
                          : '#fde047',
                });
              }
            }
          }
        }
      }
    }

    for (let i = this.blue.length - 1; i >= 0; i--) if (this.blue[i].dead) swapPop(this.blue, i);
    for (let i = this.red.length - 1; i >= 0; i--) {
      const deadRed = this.red[i];
      if (deadRed.dead) {
        if (!demo && deadRed.isWerewolf && deadRed.hp <= 0) {
          this.goldAcc += this.redKillGold(deadRed) - sp.goldPerKill * this.effGoldMult();
        } else if (!demo && deadRed.isBomber && deadRed.hp <= 0) {
          const bomberBonus = this.bomberBonusGold();
          this.goldAcc += bomberBonus;
          this.addPop(deadRed.x, deadRed.y - 12, `💣 BOMBER STOPPED! +${formatGold(bomberBonus)} Gold`, '#fde047');
        }
        swapPop(this.red, i);
      }
    }
    for (let i = this.heroes.length - 1; i >= 0; i--) if (this.heroes[i].dead) swapPop(this.heroes, i);
    for (let i = this.rams.length - 1; i >= 0; i--) if (this.rams[i].dead) swapPop(this.rams, i);

    if (runSeparate) {
      for (let i = 0; i < this.blue.length; i++) this.blue[i].prevX = this.blue[i].x;
      for (let i = 0; i < this.red.length; i++) this.red[i].prevX = this.red[i].x;
      this.grid.separate(this.blue, BLUE_SEP_DIST, false, 1.4);
      this.grid.separate(this.red, RED_SEP_DIST, false, 1.15);
    }
    for (let i = 0; i < this.blue.length; i++) {
      const u = this.blue[i];
      const w1 = wallBounds(ti, u.y);
      u.x = Math.max(w1[0] + 5, Math.min(w1[1] - 5, u.x));
      if ((ti === 1 || ti === 2) && u.y >= SEAL_TOP + 4) {
        if (u.originLane === 'CENTER') u.x = Math.max(DIV_L + 5, Math.min(DIV_R - 5, u.x));
        else if (u.originLane === 'RIGHT') u.x = Math.max(DIV_R + 5, Math.min(362, u.x));
      } else if ((ti === 3 || ti === 4 || ti === 5) && u.y >= SEAL_TOP + 4) {
        if (u.originLane === 'A') u.x = Math.max(58, Math.min(DIV4_1 - 5, u.x));
        else if (u.originLane === 'B') u.x = Math.max(DIV4_1 + 5, Math.min(DIV4_2 - 5, u.x));
        else if (u.originLane === 'C') u.x = Math.max(DIV4_2 + 5, Math.min(DIV4_3 - 5, u.x));
        else if (u.originLane === 'D') u.x = Math.max(DIV4_3 + 5, Math.min(362, u.x));
      } else if (ti === 7 && u.y >= SEAL_TOP + 4) {
        if (u.originLane === 'A') u.x = Math.max(54, Math.min(DIV5_1 - 5, u.x));
        else if (u.originLane === 'B') u.x = Math.max(DIV5_1 + 5, Math.min(DIV5_2 - 5, u.x));
        else if (u.originLane === 'C') u.x = Math.max(DIV5_2 + 5, Math.min(DIV5_3 - 5, u.x));
        else if (u.originLane === 'D') u.x = Math.max(DIV5_3 + 5, Math.min(DIV5_4 - 5, u.x));
        else if (u.originLane === 'E') u.x = Math.max(DIV5_4 + 5, Math.min(366, u.x));
      }
      this.enforceDividerWalls(u.prevX ?? u.x, u, ti, 8);
      u.y = Math.max(topMinY, u.y);
    }
    for (let i = 0; i < this.red.length; i++) {
      const u2 = this.red[i];
      if (u2.bossType === 'colossus') {
        u2.x = 210;
        u2.y = 205;
        continue;
      }
      if (u2.bossType === 'golem') {
        u2.x = 210;
        u2.y = 198;
        continue;
      }
      const w2 = wallBounds(ti, u2.y);
      u2.x = Math.max(w2[0] + RED_WALL_PAD, Math.min(w2[1] - RED_WALL_PAD, u2.x));
      if (!sp.isHeroStage) this.enforceDividerWalls(u2.prevX ?? u2.x, u2, ti, 9);
      u2.y = Math.max(topMinY, u2.y);
      if (!sp.isHeroStage) this.enforceRedRopeBlock(ti, u2);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].r += 68 * dt;
      if (this.rings[i].r >= this.rings[i].max) swapPop(this.rings, i);
    }
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      if ((this.tracers[i].t -= dt) <= 0) swapPop(this.tracers, i);
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      this.pops[i].y = Math.max(124, this.pops[i].y - 26 * dt);
      if ((this.pops[i].t -= dt) <= 0) swapPop(this.pops, i);
    }

    if (!demo) {
      const earned = Math.floor(this.goldAcc);
      if (earned > this.goldPaid) {
        const diff = earned - this.goldPaid;
        this.goldPaid = earned;
        this.cb.onGoldEarned(diff);
      }
      let totB = 0;
      for (let i = 0; i < this.blue.length; i++) totB += this.blue[i].power;
      const totR = this.red.length;
      this.hudAcc += dt;
      // finishBattle() may run earlier in this frame; never re-show battle HUD after the result screen opened
      if (this.hudAcc >= 0.08 && this.mode === 'PLAYING') {
        this.hudAcc = 0;
        this.cb.onHud({
          stage: s.stage,
          isTimedBoss: sp.isRaid || sp.isGolemStage,
          timeSec: this.timeSec,
          duration: sp.duration,
          spawnRate: this.curSpawnRate,
          blue: totB,
          red: totR,
          castleHp: sp.isSiege ? this.castleHP : undefined,
          castleMaxHp: sp.isSiege ? this.castleMaxHP : undefined,
          skills: s.equippedSkills.map((id) => ({
            id,
            cd: this.skillCDs[id],
            maxCd:
              id === 'snipe'
                ? getSkillStats('snipe', s.skillLv.snipe ?? 1).snipeCd * this.effCdMult()
                : SKILL_MAP[id].cd * this.effCdMult(),
            active:
              id === 'freeze'
                ? this.freezeTimer
                : id === 'poison'
                  ? this.poisonClouds.reduce((m, c) => Math.max(m, c.rem), 0)
                  : 0,
            evolved: this.isSkillEvo(id),
          })),
        });
      }
      if (sp.isRaid && this.timeSec >= sp.duration) {
        if (!this.devGodMode) {
          this.raidTimeoutLoss = true;
          this.addPop(210, 220, '⏰ TIME UP! COLOSSUS RAGES!', '#fda4af');
          sfx.overlordWarn();
          this.addShake(7.5);
          this.tryOfferRevive('timeout');
          return;
        }
      }
      if (sp.isGolemStage && this.timeSec >= sp.duration) {
        if (!this.devGodMode) {
          this.raidTimeoutLoss = true;
          this.addPop(210, 220, '⏰ TIME UP! THE GATE FALLS!', '#fda4af');
          sfx.overlordWarn();
          this.addShake(7.5);
          this.tryOfferRevive('timeout');
          return;
        }
      }
      if (!sp.isSiege && !sp.isRaid && !sp.isGolemStage && this.timeSec >= sp.duration && totR === 0) {
        this.finishBattle(true);
      }
    }
  }

  private ensureGatesTexture(ti: number, neck: number): string {
    const key = `gates-${ti}-${neck}`;
    if (this.textures.exists(key)) return key;
    const gTex = this.textures.createCanvas(key, W, H);
    if (!gTex) return key;
    const ctx = gTex.getContext();
    ctx.clearRect(0, 0, W, H);
    drawStageGates(ctx, ti, neck, this.propImgs);
    gTex.refresh();
    return key;
  }

  private updateCannonAndAim(): void {
    const pCan = projectPoint(this.canX, CAN_Y);
    const pAim = projectPoint(this.canX, CAN_Y - 175);
    const s = pCan.s;

    // WebGL dashed perspective aim line (always 60fps)
    const g = this.aimGfx;
    g.clear();
    g.lineStyle(2, 0x93c5fd, 0.34);
    const x0 = pCan.x;
    const y0 = pCan.y - 26 * s;
    const dx = pAim.x - x0;
    const dy = pAim.y - y0;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      const dash = 5;
      const gap = 6;
      const step = dash + gap;
      const ux = dx / dist;
      const uy = dy / dist;
      for (let d = 0; d < dist; d += step) {
        const dEnd = Math.min(dist, d + dash);
        g.beginPath();
        g.moveTo(x0 + ux * d, y0 + uy * d);
        g.lineTo(x0 + ux * dEnd, y0 + uy * dEnd);
        g.strokePath();
      }
    }

    // Small 96x112 cannon sprite texture or custom WebGL PNG sprite (always 60fps)
    const eqCannon = this.cb.getSave().equippedCannon;
    const ck = `cannon-${eqCannon}`;
    if (hasCustomAsset(ck)) {
      const recoil = Math.max(this.barrels[0], this.barrels[1], this.barrels[2]);
      const baseSc = getAssetBaseScale(this, ck) * s;
      if (this.cannonImg.texture?.key !== ck) {
        this.cannonImg.setTexture(ck).setOrigin(0.5, 0.72);
      }
      this.cannonImg
        .setPosition(pCan.x, pCan.y + recoil * 3.5 * s)
        .setScale(baseSc * (1 + recoil * 0.05), baseSc * (1 - recoil * 0.08));
      const skinDef = getCannonSkin(this.cb.getSave().equippedCannonSkin);
      if (this.cannonCritFlash > 0.1) this.cannonImg.setTint(0xfef08a);
      else if (skinDef) this.cannonImg.setTint(skinDef.tint);
      else this.cannonImg.clearTint();
    } else {
      if (this.cannonImg.texture?.key !== 'cannon-spr') {
        this.cannonImg.setTexture('cannon-spr').setOrigin(0.5, 66 / 112);
      }
      const cCtx = this.cannonTex.getContext();
      cCtx.clearRect(0, 0, 96, 112);
      drawCannonBody(cCtx, this.wheelRot, this.barrels, eqCannon);
      this.cannonTex.refresh();
      this.cannonImg.setPosition(pCan.x, pCan.y).setScale(s);
      const skinDefF = getCannonSkin(this.cb.getSave().equippedCannonSkin);
      if (this.cannonCritFlash > 0.1) this.cannonImg.setTint(0xfef08a);
      else if (skinDefF) this.cannonImg.setTint(skinDefF.tint);
      else this.cannonImg.clearTint();
    }
  }

  private syncPropSprite(
    spr: Phaser.GameObjects.Image,
    key: string | null,
    wx: number,
    cy: number,
    targetH: number,
    maxW: number,
    wy = PROP_Y,
  ): void {
    if (!key || !hasCustomAsset(key) || !this.textures.exists(key)) {
      if (spr.visible) spr.setVisible(false);
      return;
    }
    const frame = this.textures.getFrame(key);
    const iw = frame?.width ?? 0;
    const ih = frame?.height ?? 0;
    if (iw <= 0 || ih <= 0) {
      if (spr.visible) spr.setVisible(false);
      return;
    }
    const pt = projectPoint(wx, wy);
    const s = pt.s;
    const aspect = iw / ih;
    let dh = targetH;
    let dw = dh * aspect;
    if (dw > maxW) {
      dw = maxW;
      dh = dw / Math.max(0.1, aspect);
    }
    if (spr.texture?.key !== key) spr.setTexture(key);
    spr.texture?.setFilter?.(Phaser.Textures.FilterMode.LINEAR);
    spr.setPosition(Math.round(pt.x), Math.round(pt.y + cy * s)).setDisplaySize(dw * s, dh * s);
    if (!spr.visible) spr.setVisible(true);
  }

  private syncUnderlayPropSprites(ti: number): void {
    if (ti === 1) {
      this.syncPropSprite(this.propLeftImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propRightImg, 'prop-turret', 318, -19, 72, 74);
    } else if (ti === 2) {
      this.syncPropSprite(this.propLeftImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      const eqHero = this.cb.getSave().equippedHero;
      const shrineKey =
        eqHero === 'bannerman' && hasCustomAsset('prop-shrine-bannerman')
          ? 'prop-shrine-bannerman'
          : eqHero === 'lancer' && hasCustomAsset('prop-shrine-lancer')
            ? 'prop-shrine-lancer'
            : eqHero === 'archmage' && hasCustomAsset('prop-shrine-archmage')
              ? 'prop-shrine-archmage'
              : 'prop-shrine';
      this.syncPropSprite(this.propRightImg, shrineKey, 316, -25, 88, 82);
    } else if (ti === 3) {
      this.syncPropSprite(this.propLeftImg, 'prop-bomb-single', 94.5, -18, 66, 68);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propRightImg, 'prop-bomb-triple', 325.5, -18, 66, 72);
    } else if (ti === 4) {
      this.syncPropSprite(this.propLeftImg, 'prop-catapult', 94.5, -18, 66, 74);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propRightImg, 'prop-ram-workshop', 325.5, -18, 68, 72);
    } else if (ti === 5) {
      this.syncPropSprite(this.propLeftImg, 'prop-bomb-triple', 94.5, -18, 66, 72);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      const eqHero = this.cb.getSave().equippedHero;
      const shrineKey =
        eqHero === 'bannerman' && hasCustomAsset('prop-shrine-bannerman')
          ? 'prop-shrine-bannerman'
          : eqHero === 'lancer' && hasCustomAsset('prop-shrine-lancer')
            ? 'prop-shrine-lancer'
            : eqHero === 'archmage' && hasCustomAsset('prop-shrine-archmage')
              ? 'prop-shrine-archmage'
              : 'prop-shrine';
      this.syncPropSprite(this.propRightImg, shrineKey, 325.5, -24, 80, 74);
    } else if (ti === 6) {
      this.syncPropSprite(this.propLeftImg, 'prop-shrine', 104, -22, 74, 72, HERO_SHRINE_Y);
      this.syncPropSprite(this.propCenterImg, 'prop-shrine-archmage', 210, -22, 74, 72, HERO_SHRINE_Y);
      this.syncPropSprite(this.propRightImg, 'prop-shrine-lancer', 316, -22, 74, 72, HERO_SHRINE_Y);
    } else if (ti === 7) {
      this.syncPropSprite(this.propLeftImg, 'prop-turret', 82, -21, 64, 60);
      this.syncPropSprite(this.propCenterImg, 'prop-bomb-triple', 274, -21, 62, 60);
      const eqHero = this.cb.getSave().equippedHero;
      const shrineKey =
        eqHero === 'bannerman' && hasCustomAsset('prop-shrine-bannerman')
          ? 'prop-shrine-bannerman'
          : eqHero === 'lancer' && hasCustomAsset('prop-shrine-lancer')
            ? 'prop-shrine-lancer'
            : eqHero === 'archmage' && hasCustomAsset('prop-shrine-archmage')
              ? 'prop-shrine-archmage'
              : 'prop-shrine';
      this.syncPropSprite(this.propRightImg, shrineKey, 338, -24, 68, 60);
    } else {
      this.syncPropSprite(this.propLeftImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propCenterImg, null, 0, 0, 0, 0);
      this.syncPropSprite(this.propRightImg, null, 0, 0, 0, 0);
    }
    for (let bi = 0; bi < this.boulderImgs.length; bi++) {
      const bImg = this.boulderImgs[bi];
      const bp = ti === 7 ? this.boulders[bi] : undefined;
      if (bp && bp.hp > 0 && hasCustomAsset('prop-boulder-pile')) {
        this.syncPropSprite(bImg, 'prop-boulder-pile', bp.wx, -12, 58, 58, bp.wy);
      } else {
        this.syncPropSprite(bImg, null, 0, 0, 0, 0);
      }
    }
  }

  private getWindZoneAt(x: number, y: number): WindZoneState | null {
    if (
      this.wind.active &&
      y >= this.wind.y1 &&
      y <= this.wind.y2 &&
      x >= this.wind.x1 &&
      x <= this.wind.x2
    ) {
      return this.wind;
    }
    if (
      this.wind2.active &&
      y >= this.wind2.y1 &&
      y <= this.wind2.y2 &&
      x >= this.wind2.x1 &&
      x <= this.wind2.x2
    ) {
      return this.wind2;
    }
    return null;
  }

  private applyWindGateMod(b: BlueUnit, baseMult: number): number {
    const wz = this.getWindZoneAt(b.x, b.y);
    if (!wz) return baseMult;
    if (wz.kind === 'tailwind') return baseMult + 2;
    return Math.max(1, Math.floor(baseMult * 0.5));
  }

  private getSwappedLaneMult(ti: number, lane: Lane): number {
    if (ti === 0) {
      const vals = [4, 6, 2];
      const idx = lane === 'LEFT' ? 0 : lane === 'CENTER' ? 1 : 2;
      return vals[(idx + this.gateSwapShift) % 3];
    }
    if (ti === 1) {
      const vals = [2, 6];
      const idx = lane === 'LEFT' ? 0 : 1;
      return vals[(idx + this.gateSwapShift) % 2];
    }
    if (ti === 2) {
      return this.gateSwapShift % 2 === 1 ? 3 : 6;
    }
    // ti === 3 || ti === 4 || ti === 5 (4-lane: B=3, C=6)
    const vals = [3, 6];
    const idx = lane === 'B' ? 0 : 1;
    return vals[(idx + this.gateSwapShift) % 2];
  }

  private drawSingleWindZone(
    g: Phaser.GameObjects.Graphics,
    wz: WindZoneState,
    spr: Phaser.GameObjects.Image,
    lblObj: Phaser.GameObjects.Text,
  ): void {
    if (!wz.active) {
      if (spr.visible) spr.setVisible(false);
      if (lblObj.visible) lblObj.setVisible(false);
      return;
    }
    const { x1, x2, kind, y1, y2 } = wz;
    const isTail = kind === 'tailwind';
    const baseFill = isTail ? 0x041e38 : 0x2b080c;
    const lineCol = isTail ? 0x7dd3fc : 0xfda4af;
    const tl = projectPoint(x1, y1);
    const tr = projectPoint(x2, y1);
    const bl = projectPoint(x1, y2);
    const br = projectPoint(x2, y2);

    // High-contrast dark translucent floor shade + glowing border
    g.fillStyle(baseFill, 0.34);
    g.beginPath();
    g.moveTo(tl.x, tl.y);
    g.lineTo(tr.x, tr.y);
    g.lineTo(br.x, br.y);
    g.lineTo(bl.x, bl.y);
    g.closePath();
    g.fillPath();

    g.lineStyle(1.6, lineCol, 0.55);
    g.strokePath();

    const topMidX = (tl.x + tr.x) * 0.5;
    const botMidX = (bl.x + br.x) * 0.5;
    const topMidY = (tl.y + tr.y) * 0.5;
    const botMidY = (bl.y + br.y) * 0.5;
    const cx = (topMidX + botMidX) * 0.5;
    const cy = (topMidY + botMidY) * 0.5;
    const zoneW = Math.max(28, ((tr.x - tl.x) + (br.x - bl.x)) * 0.5);
    const zoneH = Math.max(36, botMidY - topMidY);
    const dxMid = botMidX - topMidX;
    const tilt = -Math.atan2(dxMid, zoneH);

    const texKey = isTail ? 'vfx-wind-tail' : 'vfx-wind-head';
    if (hasCustomAsset(texKey) && this.textures.exists(texKey)) {
      const pulse = 0.8 + Math.sin(this.timeSec * 6.5) * 0.16;
      if (spr.texture?.key !== texKey) spr.setTexture(texKey);
      spr
        .setPosition(cx, cy)
        .setDisplaySize(zoneW * 1.06, zoneH * 1.04)
        .setRotation(tilt)
        .setAlpha(pulse);
      if (!spr.visible) spr.setVisible(true);
    } else {
      if (spr.visible) spr.setVisible(false);
      // Crisp fallback flowing chevron streams when VFX PNG is absent
      const phase = (this.timeSec * 0.95) % 1;
      g.lineStyle(2.0, lineCol, 0.65);
      const midWorldX = (x1 + x2) * 0.5;
      const halfSpan = Math.min(18, (x2 - x1) * 0.28);
      for (let k = 0; k < 4; k++) {
        const tRaw = (phase + k * 0.25) % 1;
        const t = isTail ? 1 - tRaw : tRaw;
        const wy = y1 + (y2 - y1) * t;
        const pL = projectPoint(midWorldX - halfSpan, wy + (isTail ? 7 : -7));
        const pC = projectPoint(midWorldX, wy);
        const pR = projectPoint(midWorldX + halfSpan, wy + (isTail ? 7 : -7));
        g.beginPath();
        g.moveTo(pL.x, pL.y);
        g.lineTo(pC.x, pC.y);
        g.lineTo(pR.x, pR.y);
        g.strokePath();
      }
    }

    const lbl = isTail ? '💨 TAILWIND (speed +25%)\nGate +2 · HP +35%' : '🔥 HEADWIND (speed -25%)\nGate ÷2 · HP ÷2';
    const lblCol = isTail ? '#bae6fd' : '#fecdd3';
    const pLbl = projectPoint((x1 + x2) * 0.5, 540);
    const lblAlpha = wz.rem < 1.2 ? Math.max(0, wz.rem / 1.2) : 1;
    lblObj.setPosition(pLbl.x, pLbl.y).setColor(lblCol).setAlpha(lblAlpha);
    if (lblObj.text !== lbl) lblObj.setText(lbl);
    if (!lblObj.visible) lblObj.setVisible(true);
  }

  private updateWindVisual(_ti: number): void {
    const g = this.windGfx;
    g.clear();
    this.drawSingleWindZone(g, this.wind, this.windSpr, this.windLabel);
    this.drawSingleWindZone(g, this.wind2, this.windSpr2, this.windLabel2);
  }

  private updateGateSwapVisual(ti: number): void {
    const show = this.hasMut('gate_swap');
    if (!show) {
      for (let i = 0; i < this.gateSwapChips.length; i++) {
        if (this.gateSwapChips[i].visible) this.gateSwapChips[i].setVisible(false);
      }
      return;
    }
    const entries: Array<{ wx: number; wy: number; lbl: string }> = [];
    if (ti === 0) {
      entries.push(
        { wx: 104, wy: GATE_SIDE_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(ti, 'LEFT')}` },
        { wx: 210, wy: GATE_MID_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(ti, 'CENTER')}` },
        { wx: 316, wy: GATE_SIDE_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(ti, 'RIGHT')}` },
      );
    } else if (ti === 1) {
      entries.push(
        { wx: 104, wy: GATE_SIDE_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(1, 'LEFT')}` },
        { wx: 210, wy: GATE_MID_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(1, 'CENTER')}` },
      );
    } else if (ti === 2) {
      const sw = this.gateSwapShift % 2 === 1;
      entries.push(
        { wx: 104, wy: STAIR_Y[1] - 12, lbl: sw ? '🔀 +2' : '🔀 +1' },
        { wx: 210, wy: GATE_MID_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(2, 'CENTER')}` },
      );
    } else {
      entries.push(
        { wx: 171.5, wy: GATE_SIDE_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(ti, 'B')}` },
        { wx: 248.5, wy: GATE_MID_Y - 12, lbl: `🔀 x${this.getSwappedLaneMult(ti, 'C')}` },
      );
    }
    const warnBlink = this.gateSwapTimer <= 1.5;
    const blinkAlpha = warnBlink ? 0.55 + 0.45 * Math.abs(Math.sin(this.timeSec * 16)) : 1;
    const bgCol = warnBlink ? 'rgba(234,88,12,0.88)' : 'rgba(88,28,135,0.86)';
    for (let i = 0; i < this.gateSwapChips.length; i++) {
      const chip = this.gateSwapChips[i];
      if (i < entries.length) {
        const e = entries[i];
        const pt = projectPoint(e.wx, e.wy);
        chip.setPosition(pt.x, pt.y).setAlpha(blinkAlpha).setBackgroundColor(bgCol);
        if (chip.text !== e.lbl) chip.setText(e.lbl);
        if (!chip.visible) chip.setVisible(true);
      } else if (chip.visible) {
        chip.setVisible(false);
      }
    }
  }

  private updateMovingBannerVisual(): void {
    const g = this.movingBannerGfx;
    g.clear();
    if (!this.movingBannerActive || (this.gimmicks.cursedBanner && !this.cursedBannerSpawned)) {
      if (this.movingBannerSpr.visible) this.movingBannerSpr.setVisible(false);
      if (this.movingBannerTxt.visible) this.movingBannerTxt.setVisible(false);
      return;
    }
    const p1 = projectPoint(this.bannerX - this.bannerHalfW, MOVING_BANNER_Y);
    const p2 = projectPoint(this.bannerX + this.bannerHalfW, MOVING_BANNER_Y);
    const s = p1.s;
    const gx1 = p1.x;
    const gx2 = p2.x;
    const gy = p1.y;
    const pillarH = 24 * s;
    const pillarW = Math.max(2.2, 3.2 * s);
    const signH = 18 * s;
    const signY = gy - pillarH - signH * 0.4;
    const bw = Math.max(20, gx2 - gx1 - 2);
    const midX = (gx1 + gx2) * 0.5;
    const midY = signY + signH * 0.5;

    const isCursed = this.gimmicks.cursedBanner && this.bannerPurifiedTimer <= 0;
    const isMinus = !this.gimmicks.cursedBanner;
    const curtainCol = isCursed || isMinus ? 0xf43f5e : 0xf59e0b;

    // Ground threshold shadow + translucent energy curtain
    g.fillStyle(0x000000, 0.25);
    g.fillRect(gx1 + 1, gy - 2 * s, gx2 - gx1 - 2, 4 * s);
    g.fillStyle(curtainCol, 0.22);
    g.fillRect(gx1 + pillarW * 0.4, signY + signH * 0.85, gx2 - gx1 - pillarW * 0.8, gy - (signY + signH * 0.85));

    // Slim 2.5D dark-steel & bronze posts
    for (const px of [gx1, gx2]) {
      g.fillStyle(0x1e293b, 1);
      g.fillRect(px - pillarW * 0.5, gy - pillarH, pillarW, pillarH + 2 * s);
      g.lineStyle(1, 0x0f172a, 1);
      g.strokeRect(px - pillarW * 0.5, gy - pillarH, pillarW, pillarH + 2 * s);
      g.fillStyle(0xcfa56a, 1);
      g.fillRect(px - pillarW * 0.72, gy - pillarH - 2.2 * s, pillarW * 1.44, 2.6 * s);
    }

    const isRelocatingSoon =
      isCursed &&
      (this.cursedIdleTimer >= 4.5 ||
        (this.cursedStayTimer >= 12.0 && this.bannerPurifyHp > this.bannerPurifyMax * 0.5));
    const blinkAlpha = isRelocatingSoon ? 0.55 + 0.45 * Math.abs(Math.sin(this.timeSec * 14)) : 1;

    const hasSpr = hasCustomAsset('banner-moving') && this.textures.exists('banner-moving');
    if (hasSpr) {
      const frame = this.textures.getFrame('banner-moving');
      const iw = frame?.width ?? 1;
      const ih = frame?.height ?? 1;
      const imgW = bw + 4 * s;
      const imgH = Math.min(signH * 1.18, Math.max(signH, imgW * (ih / Math.max(1, iw))));
      if (this.movingBannerSpr.texture?.key !== 'banner-moving') {
        this.movingBannerSpr.setTexture('banner-moving');
      }
      this.movingBannerSpr.setPosition(midX, midY).setDisplaySize(imgW, imgH).setAlpha(blinkAlpha);
      if (isCursed || isMinus) this.movingBannerSpr.setTint(0xf43f5e);
      else this.movingBannerSpr.clearTint();
      if (!this.movingBannerSpr.visible) this.movingBannerSpr.setVisible(true);
    } else {
      if (this.movingBannerSpr.visible) this.movingBannerSpr.setVisible(false);
      g.fillStyle(0x0f172a, blinkAlpha);
      g.fillRoundedRect(gx1 + 1, signY + 2.5 * s, bw, signH, 4 * s);
      g.fillStyle(isCursed || isMinus ? 0xe11d48 : 0xf59e0b, blinkAlpha);
      g.fillRoundedRect(gx1 + 1, signY, bw, signH, 4 * s);
      g.lineStyle(1.4, 0xe2e8f0, blinkAlpha);
      g.strokeRoundedRect(gx1 + 1, signY, bw, signH, 4 * s);
    }

    const lbl = isCursed
      ? `💀 ${formatGold(Math.ceil(this.bannerPurifyHp))}`
      : this.gimmicks.cursedBanner
        ? `✨x2 ${Math.ceil(this.bannerPurifiedTimer)}s`
        : `⚠️ -${this.spec.minusBannerDmg}`;
    const fontPx = Math.max(10, Math.round(12.5 * s));
    this.movingBannerTxt.setPosition(midX, midY).setFontSize(fontPx).setAlpha(blinkAlpha);
    if (this.movingBannerTxt.text !== lbl) this.movingBannerTxt.setText(lbl);
    if (!this.movingBannerTxt.visible) this.movingBannerTxt.setVisible(true);
  }

  private drawVoidTargetCircle(g: Phaser.GameObjects.Graphics, wx: number, wy: number, pulse: number): void {
    const pt = projectPoint(wx, wy);
    const rx = 26 * pt.s;
    const ry = 14.5 * pt.s;
    g.fillStyle(0x9333ea, 0.2 + 0.14 * pulse);
    g.fillEllipse(pt.x, pt.y, rx * 2, ry * 2);
    g.lineStyle(2, 0xc084fc, 0.88);
    g.strokeEllipse(pt.x, pt.y, rx * 2, ry * 2);
    g.lineStyle(1.4, 0xf0abfc, 0.8);
    g.strokeEllipse(pt.x, pt.y, rx * 1.24, ry * 1.24);
    const ang = this.timeSec * 3.4;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    g.lineStyle(1.6, 0xe879f9, 0.85);
    g.beginPath();
    g.moveTo(pt.x - c * rx * 0.72, pt.y - s * ry * 0.72);
    g.lineTo(pt.x + c * rx * 0.72, pt.y + s * ry * 0.72);
    g.moveTo(pt.x + s * rx * 0.72, pt.y - c * ry * 0.72);
    g.lineTo(pt.x - s * rx * 0.72, pt.y + c * ry * 0.72);
    g.strokePath();
  }

  private updateBossFxVisual(): void {
    const fg = this.bossFxFloorGfx;
    const ag = this.bossFxAirGfx;
    fg.clear();
    ag.clear();

    if (this.snipeAimActive) {
      const pa = projectPoint(this.snipeAimX, this.snipeAimY);
      const sk = getSkillStats('snipe', this.cb.getSave().skillLv.snipe ?? 1);
      const pr = sk.snipeRadius * pa.s;
      const spin = this.timeSec * 2.4 + this.snipeSlowElapsed * 2.4;
      ag.lineStyle(1.6, this.snipeAimValid ? (this.snipeLockedBomber ? 0xfbbf24 : 0xf43f5e) : 0x9ca3af, 0.35);
      ag.lineBetween(W - 42, H - 56, pa.x, pa.y);
      const lockMsg = !this.snipeAimValid
        ? '✖️ RELEASE HERE TO CANCEL'
        : this.snipeLockedBomber
          ? '💣 LOCKED! RELEASE TO FIRE'
          : '🎯 RELEASE TO FIRE';
      const lockCol = !this.snipeAimValid ? '#cbd5e1' : this.snipeLockedBomber ? '#fde047' : '#fca5a5';
      if (this.snipeLockText.text !== lockMsg) this.snipeLockText.setText(lockMsg).setColor(lockCol);
      this.snipeLockText.setPosition(pa.x, pa.y - pr - 10).setVisible(true);
      if (!this.snipeAimValid) {
        ag.lineStyle(2.5, 0x9ca3af, 0.85);
        ag.strokeCircle(pa.x, pa.y, pr);
        ag.lineBetween(pa.x - pr * 0.6, pa.y - pr * 0.6, pa.x + pr * 0.6, pa.y + pr * 0.6);
        ag.lineBetween(pa.x - pr * 0.6, pa.y + pr * 0.6, pa.x + pr * 0.6, pa.y - pr * 0.6);
      } else {
        const col = this.snipeLockedBomber ? 0xfbbf24 : 0xf43f5e;
        ag.fillStyle(col, 0.14);
        ag.fillCircle(pa.x, pa.y, pr);
        ag.lineStyle(2.5, col, 0.95);
        ag.strokeCircle(pa.x, pa.y, pr);
        if (this.snipeLockedBomber) {
          ag.lineStyle(2, 0xfde047, 0.9);
          ag.strokeCircle(pa.x, pa.y, pr * 0.72);
        }
        for (let k = 0; k < 4; k++) {
          const a = spin + (k * Math.PI) / 2;
          const c = Math.cos(a);
          const sn = Math.sin(a);
          ag.lineStyle(2.2, 0xfef08a, 0.95);
          ag.lineBetween(pa.x + c * pr * 0.7, pa.y + sn * pr * 0.7, pa.x + c * pr * 1.25, pa.y + sn * pr * 1.25);
        }
        ag.fillStyle(0xfef08a, 0.95);
        ag.fillCircle(pa.x, pa.y, 2.5);
      }
    } else if (this.snipeLockText?.visible) {
      this.snipeLockText.setVisible(false);
    }
    for (let bi = 0; bi < this.snipeBeams.length; bi++) {
      const sb = this.snipeBeams[bi];
      const f = 1 - sb.t / sb.maxT;
      const p = projectPoint(sb.x, sb.y);
      const w = (6 + sb.radius * 0.18) * p.s;
      if (sb.evolved) {
        ag.fillStyle(0xa78bfa, 0.55 * f);
        ag.fillRect(p.x - w, 0, w * 2, p.y);
        ag.fillStyle(0x22d3ee, 0.75 * f);
        ag.fillRect(p.x - w * 0.55, 0, w * 1.1, p.y);
        ag.fillStyle(0xffffff, 0.95 * f);
        ag.fillRect(p.x - w * 0.2, 0, w * 0.4, p.y);
      } else {
        ag.fillStyle(0xdc2626, 0.55 * f);
        ag.fillRect(p.x - w, 0, w * 2, p.y);
        ag.fillStyle(0xfde047, 0.9 * f);
        ag.fillRect(p.x - w * 0.4, 0, w * 0.8, p.y);
      }
      ag.fillStyle(sb.evolved ? 0xe0f2fe : 0xfef08a, 0.7 * f);
      ag.fillCircle(p.x, p.y, sb.radius * p.s * (0.5 + 0.5 * (1 - f)));
    }

    for (let fi = 0; fi < this.fireZones.length; fi++) {
      const fz = this.fireZones[fi];
      const pf = projectPoint(fz.x, fz.y);
      const rx = Math.max(20, Math.abs(projectPoint(fz.x + fz.radius, fz.y).x - pf.x));
      const ry = Math.max(
        12,
        (Math.abs(projectPoint(fz.x, fz.y + fz.radius).y - pf.y) +
          Math.abs(pf.y - projectPoint(fz.x, fz.y - fz.radius).y)) *
          0.5,
      );
      const fade = Math.min(1, Math.max(0.18, fz.rem / 0.6));
      const pulse = 0.88 + 0.12 * Math.sin(this.timeSec * 11 + fi * 1.7);
      fg.fillStyle(0xef4444, 0.22 * fade);
      fg.fillEllipse(pf.x, pf.y, rx * 2 * pulse, ry * 2 * pulse);
      fg.fillStyle(0xf97316, 0.28 * fade);
      fg.fillEllipse(pf.x, pf.y, rx * 1.35 * pulse, ry * 1.35 * pulse);
      fg.lineStyle(2.2, 0xfde047, 0.85 * fade);
      fg.strokeEllipse(pf.x, pf.y, rx * 2, ry * 2);
    }

    for (let i = 0; i < this.red.length; i++) {
      const r = this.red[i];
      if (r.dead || !r.isBoss) continue;
      if (r.bossType === 'colossus') {
        if (r.bossPhase === 'windup1' || r.bossPhase === 'windup2') {
          const prog =
            r.bossPhase === 'windup1'
              ? Math.max(0, Math.min(1, (0.7 - (r.bossPhaseT ?? 0)) / 1.5))
              : Math.max(0, Math.min(1, (0.7 + (0.8 - (r.bossPhaseT ?? 0))) / 1.5));
          const slamY = 268;
          const pc = projectPoint(210, slamY);
          const rx = Math.max(28, Math.abs(projectPoint(210 + 135, slamY).x - pc.x));
          const ry = Math.max(
            18,
            (Math.abs(projectPoint(210, slamY + 135).y - pc.y) + Math.abs(pc.y - projectPoint(210, slamY - 135).y)) *
              0.5,
          );
          fg.fillStyle(0xa855f7, 0.16);
          fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
          fg.fillStyle(r.bossPhase === 'windup2' ? 0xf43f5e : 0xa855f7, 0.22 + 0.28 * prog);
          fg.fillEllipse(pc.x, pc.y, rx * 2 * prog, ry * 2 * prog);
          fg.lineStyle(2.4, r.bossPhase === 'windup2' ? 0xfde047 : 0xc084fc, 0.92);
          fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
        } else if (r.bossPhase === 'recover') {
          const pc = projectPoint(210, 205);
          const pulse = 0.85 + 0.15 * Math.sin(this.timeSec * 12);
          const rx = 50 * pc.s * pulse;
          const ry = 26 * pc.s * pulse;
          fg.fillStyle(0xfde047, 0.16);
          fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
          fg.lineStyle(2.6, 0xfde047, 0.92);
          fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
        }
      } else if (r.bossType === 'behemoth' && (r.bossPhase === 'windup1' || r.bossPhase === 'windup2')) {
        const prog =
          r.bossPhase === 'windup1'
            ? Math.max(0, Math.min(1, (0.65 - (r.bossPhaseT ?? 0)) / 1.4))
            : Math.max(0, Math.min(1, (0.65 + (0.75 - (r.bossPhaseT ?? 0))) / 1.4));
        const slamY = r.y + 30;
        const pc = projectPoint(r.x, slamY);
        const rx = Math.max(24, Math.abs(projectPoint(r.x + 126, slamY).x - pc.x));
        const ry = Math.max(
          16,
          (Math.abs(projectPoint(r.x, slamY + 126).y - pc.y) + Math.abs(pc.y - projectPoint(r.x, slamY - 126).y)) * 0.5,
        );
        fg.fillStyle(0xef4444, 0.16);
        fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
        fg.fillStyle(r.bossPhase === 'windup2' ? 0xf97316 : 0xef4444, 0.24 + 0.24 * prog);
        fg.fillEllipse(pc.x, pc.y, rx * 2 * prog, ry * 2 * prog);
        fg.lineStyle(2.2, r.bossPhase === 'windup2' ? 0xfde047 : 0xef4444, 0.9);
        fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
      } else if (
        r.bossType === 'summoner' &&
        r.bossPhase === 'cast' &&
        r.bossTargetX !== undefined &&
        r.bossTargetY !== undefined
      ) {
        const pulse = 0.5 + 0.5 * Math.sin(this.timeSec * 10);
        this.drawVoidTargetCircle(fg, r.bossTargetX, r.bossTargetY, pulse);
      }
    }

    for (let i = 0; i < this.voidOrbs.length; i++) {
      const orb = this.voidOrbs[i];
      const u = Math.max(0, Math.min(1, orb.t / orb.dur));
      this.drawVoidTargetCircle(fg, orb.tx, orb.ty, u);

      // 3-point trailing dots along parabolic arc
      for (let k = 3; k >= 1; k--) {
        const tu = Math.max(0, u - k * 0.065);
        const tx = orb.sx + (orb.tx - orb.sx) * tu;
        const ty = orb.sy + (orb.ty - orb.sy) * tu;
        const tp = projectPoint(tx, ty);
        const tArc = Math.sin(tu * Math.PI) * 78 * tp.s;
        ag.fillStyle(k === 1 ? 0xe879f9 : 0xa855f7, 0.55 - k * 0.13);
        ag.fillCircle(tp.x, tp.y - tArc, Math.max(2.2, (7.5 - k * 1.4) * tp.s));
      }

      const p = projectPoint(orb.x, orb.y);
      const arc = Math.sin(u * Math.PI) * 78 * p.s;
      const ox = p.x;
      const oy = p.y - arc;
      ag.fillStyle(0xe879f9, 0.38);
      ag.fillCircle(ox, oy, 12 * p.s);
      ag.fillStyle(0x9333ea, 0.92);
      ag.fillCircle(ox, oy, 7.2 * p.s);
      ag.fillStyle(0xfdf4ff, 1);
      ag.fillCircle(ox, oy, 3.4 * p.s);
    }

    // Royal Bannerman mobile golden rally aura + Hero Fury rings + Lancer trails
    const sv = this.cb.getSave();
    const bmSt = getHeroStats('bannerman', sv.heroLv?.bannerman ?? 1);
    for (let hi = 0; hi < this.heroes.length; hi++) {
      const hr = this.heroes[hi];
      if (hr.dead) continue;
      if ((hr.furyTimer ?? 0) > 0) {
        const pc = projectPoint(hr.x, hr.y);
        const pulse = 0.88 + 0.14 * Math.sin(this.timeSec * 14);
        const rx = 24 * pc.s * pulse;
        const ry = 13 * pc.s * pulse;
        fg.fillStyle(0xf59e0b, 0.2);
        fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
        fg.lineStyle(2.2, 0xfde047, 0.92);
        fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
      }
      if (hr.heroType === 'lancer') {
        if (hr.lancerState === 'charge' && hr.lancerTx !== undefined && hr.lancerTy !== undefined) {
          const dx = hr.lancerTx - hr.x;
          const dy = hr.lancerTy - hr.y;
          const len = Math.hypot(dx, dy) || 1;
          const backX = hr.x - (dx / len) * 42;
          const backY = hr.y - (dy / len) * 42;
          const p0 = projectPoint(backX, backY - 12);
          const p1 = projectPoint(hr.x, hr.y - 12);
          ag.lineStyle(6.0, 0x34d399, 0.55);
          ag.beginPath();
          ag.moveTo(p0.x, p0.y);
          ag.lineTo(p1.x, p1.y);
          ag.strokePath();
          ag.lineStyle(2.2, 0xffffff, 0.92);
          ag.beginPath();
          ag.moveTo(p0.x, p0.y);
          ag.lineTo(p1.x, p1.y);
          ag.strokePath();
        } else if (hr.sw > 0.05 && hr.lancerTx !== undefined && hr.lancerTy !== undefined) {
          const p0 = projectPoint(hr.x, hr.y - 14);
          const p1 = projectPoint(hr.lancerTx, hr.lancerTy - 10);
          ag.lineStyle(4.8, 0x34d399, 0.65 * hr.sw);
          ag.beginPath();
          ag.moveTo(p0.x, p0.y);
          ag.lineTo(p1.x, p1.y);
          ag.strokePath();
          ag.lineStyle(1.8, 0xffffff, 0.95 * hr.sw);
          ag.beginPath();
          ag.moveTo(p0.x, p0.y);
          ag.lineTo(p1.x, p1.y);
          ag.strokePath();
        }
        continue;
      }
      if (hr.heroType !== 'bannerman') continue;
      const auraRad = bmSt.auraRadius + (hr.awk ? 20 : 0);
      const pc = projectPoint(hr.x, hr.y);
      const rx = Math.max(18, Math.abs(projectPoint(hr.x + auraRad, hr.y).x - pc.x));
      const ry = Math.max(10, rx * 0.54);
      const pulse = hr.sw > 0 ? 0.14 + hr.sw * 0.24 : 0.12 + 0.04 * Math.sin(this.timeSec * 5);
      fg.fillStyle(0xfde047, pulse);
      fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
      fg.lineStyle(2.0, hr.sw > 0 ? 0xfef08a : 0xf59e0b, hr.sw > 0 ? 0.95 : 0.72);
      const segs = 12;
      const baseAng = (hr.auraT ?? this.timeSec) * 1.4;
      for (let sg = 0; sg < segs; sg++) {
        const a0 = baseAng + (sg * Math.PI * 2) / segs;
        const a1 = a0 + (Math.PI * 2) / (segs * 2.1);
        fg.beginPath();
        fg.moveTo(pc.x + Math.cos(a0) * rx, pc.y + Math.sin(a0) * ry);
        fg.lineTo(pc.x + Math.cos(a1) * rx, pc.y + Math.sin(a1) * ry);
        fg.strokePath();
      }
    }

    // Storm Archmage zigzag chain lightning arcs on air layer (depth 19.5)
    for (let li = 0; li < this.lightningArcs.length; li++) {
      const arc = this.lightningArcs[li];
      if (arc.pts.length < 2) continue;
      const fade = Math.max(0, 1 - arc.t / Math.max(0.01, arc.maxT));
      const outerCol = arc.awk ? 0xc084fc : 0x38bdf8;
      for (let pass = 0; pass < 2; pass++) {
        ag.lineStyle(pass === 0 ? 4.2 : 1.8, pass === 0 ? outerCol : 0xffffff, pass === 0 ? 0.5 * fade : 0.95 * fade);
        ag.beginPath();
        for (let pi = 0; pi < arc.pts.length - 1; pi++) {
          const p0 = projectPoint(arc.pts[pi].x, arc.pts[pi].y);
          const p1 = projectPoint(arc.pts[pi + 1].x, arc.pts[pi + 1].y);
          if (pi === 0) ag.moveTo(p0.x, p0.y);
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const jitter = Math.min(11, len * 0.16);
          const sgn = ((pi + li) & 1) === 0 ? 1 : -1;
          ag.lineTo(p0.x + dx * 0.34 + nx * jitter * sgn, p0.y + dy * 0.34 + ny * jitter * sgn);
          ag.lineTo(p0.x + dx * 0.68 - nx * jitter * sgn * 0.85, p0.y + dy * 0.68 - ny * jitter * sgn * 0.85);
          ag.lineTo(p1.x, p1.y);
        }
        ag.strokePath();
      }
    }

    // Weather Mutator Procedural Visuals (60 FPS, zero external assets)
    if (this.hasMut('thunderstorm')) {
      // Dark storm sky vignette over upper combat zone
      ag.fillStyle(0x0f172a, 0.22);
      ag.fillRect(0, 0, W, 195);
      ag.fillStyle(0x1e293b, 0.12);
      ag.fillRect(0, 195, W, 145);

      for (let ti2 = 0; ti2 < this.thunderStrikes.length; ti2++) {
        const ts = this.thunderStrikes[ti2];
        const pt = projectPoint(ts.x, ts.y);
        if (!ts.struck) {
          const prog = Math.max(0, Math.min(1, ts.t / Math.max(0.01, ts.warnDur)));
          const rx = Math.max(14, Math.abs(projectPoint(ts.x + 34, ts.y).x - pt.x));
          const ry = rx * 0.56;
          fg.fillStyle(0xfde047, 0.12 + 0.16 * prog);
          fg.fillEllipse(pt.x, pt.y, rx * 2 * (0.28 + 0.72 * prog), ry * 2 * (0.28 + 0.72 * prog));
          fg.lineStyle(2.0, 0xfef08a, 0.55 + 0.4 * prog);
          fg.strokeEllipse(pt.x, pt.y, rx * 2, ry * 2);
          fg.lineStyle(1.2, 0xffffff, 0.5 + 0.45 * Math.sin(this.timeSec * 22 + ti2));
          fg.strokeEllipse(pt.x, pt.y, rx * 1.15, ry * 1.15);
        } else {
          const fade = Math.max(0, Math.min(1, ts.fadeT / 0.25));
          const topX = pt.x + ((ti2 & 1) === 0 ? -18 : 18);
          const topY = 0;
          for (let pass = 0; pass < 2; pass++) {
            ag.lineStyle(
              pass === 0 ? 5.2 : 2.1,
              pass === 0 ? 0xfde047 : 0xffffff,
              pass === 0 ? 0.58 * fade : 0.96 * fade,
            );
            ag.beginPath();
            ag.moveTo(topX, topY);
            const segs = 6;
            for (let si = 1; si < segs; si++) {
              const frac = si / segs;
              const jx = ((si & 1) === 0 ? 1 : -1) * (10 + (si % 3) * 4);
              ag.lineTo(topX + (pt.x - topX) * frac + jx, topY + (pt.y - topY) * frac);
            }
            ag.lineTo(pt.x, pt.y);
            ag.strokePath();
          }
          ag.fillStyle(0xfef08a, 0.35 * fade);
          ag.fillCircle(pt.x, pt.y, 18 * pt.s * (1.2 - 0.3 * fade));
        }
      }

      if (this.thunderFlashAlpha > 0.005) {
        ag.fillStyle(0xfef9c3, this.thunderFlashAlpha);
        ag.fillRect(0, 0, W, H);
      }
    }

    if (this.hasMut('hailstorm')) {
      const hailCutY = this.spec.isHeroStage ? HERO_WALL_Y - 6 : NECK_Y + 20;
      const hailBottom = projectPoint(W * 0.5, hailCutY).y;
      ag.fillStyle(0x334155, 0.16);
      ag.fillRect(0, 0, W, Math.max(220, hailBottom));
      const spanY = Math.max(240, hailBottom + 16);
      for (let hi = 0; hi < 28; hi++) {
        const seed = hi * 73.13;
        const speed = 260 + (hi % 5) * 42;
        const py = ((this.timeSec * speed + seed * 11) % spanY) - 10;
        const px = ((seed * 19.7 + this.timeSec * 85) % (W + 40)) - 20;
        const len = 7 + (hi % 4) * 2.5;
        ag.lineStyle(hi % 3 === 0 ? 1.8 : 1.2, hi % 2 === 0 ? 0xbae6fd : 0xffffff, 0.72);
        ag.beginPath();
        ag.moveTo(px, py);
        ag.lineTo(px + len * 0.42, py + len);
        ag.strokePath();
      }
    }

    // Fusing bomber explosion warning ring (r = 52px)
    for (let bi = 0; bi < this.red.length; bi++) {
      const bm = this.red[bi];
      if (bm.dead || !bm.isBomber || (bm.bomberFuse ?? 0) <= 0) continue;
      const prog = Math.max(0, Math.min(1, 1 - (bm.bomberFuse ?? 0) / 0.35));
      const pt = projectPoint(bm.x, bm.y);
      const rx = Math.max(18, Math.abs(projectPoint(bm.x + 52, bm.y).x - pt.x));
      const ry = rx * 0.54;
      fg.fillStyle(0xef4444, 0.16 + 0.24 * prog);
      fg.fillEllipse(pt.x, pt.y, rx * 2 * (0.35 + 0.65 * prog), ry * 2 * (0.35 + 0.65 * prog));
      fg.lineStyle(2.2, 0xf43f5e, 0.72 + 0.25 * prog);
      fg.strokeEllipse(pt.x, pt.y, rx * 2, ry * 2);
      fg.lineStyle(1.4, 0xfef08a, 0.85);
      fg.strokeEllipse(pt.x, pt.y, rx * 1.15, ry * 1.15);
    }

    // Giant Golem stomp warning (r=140 at 210,265) & crack aura
    for (let gi = 0; gi < this.red.length; gi++) {
      const r = this.red[gi];
      if (r.dead || r.bossType !== 'golem') continue;
      if (r.bossPhase === 'stomp_warn') {
        const prog = Math.max(0, Math.min(1, 1 - (r.bossPhaseT ?? 0) / 1.4));
        const pc = projectPoint(210, 265);
        const rx = Math.max(30, Math.abs(projectPoint(210 + 140, 265).x - pc.x));
        const ry = Math.max(
          18,
          (Math.abs(projectPoint(210, 265 + 140).y - pc.y) + Math.abs(pc.y - projectPoint(210, 265 - 140).y)) * 0.5,
        );
        fg.fillStyle(0xef4444, 0.14);
        fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
        fg.fillStyle(0xf97316, 0.2 + 0.3 * prog);
        fg.fillEllipse(pc.x, pc.y, rx * 2 * prog, ry * 2 * prog);
        fg.lineStyle(2.5, 0xfde047, 0.92);
        fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
      } else if (r.bossPhase === 'crack') {
        const pc = projectPoint(210, 198);
        const pulse = 0.88 + 0.14 * Math.sin(this.timeSec * 12);
        const rx = 54 * pc.s * pulse;
        const ry = 28 * pc.s * pulse;
        fg.fillStyle(0xfde047, 0.18);
        fg.fillEllipse(pc.x, pc.y, rx * 2, ry * 2);
        fg.lineStyle(2.2, 0xfef08a, 0.92);
        fg.strokeEllipse(pc.x, pc.y, rx * 2, ry * 2);
      }
    }

    // Flying Golem Boulders (parabolic throw arc + landing target ring)
    for (let bi = 0; bi < this.golemBoulders.length; bi++) {
      const gb = this.golemBoulders[bi];
      const u = Math.max(0, Math.min(1, gb.t / Math.max(0.01, gb.dur)));
      const tp = projectPoint(gb.tx, gb.ty);
      fg.fillStyle(0xf97316, 0.16 + 0.18 * u);
      fg.fillEllipse(tp.x, tp.y, 44 * tp.s, 22 * tp.s);
      fg.lineStyle(2.0, 0xfde047, 0.85);
      fg.strokeEllipse(tp.x, tp.y, 44 * tp.s, 22 * tp.s);
      const wx = gb.sx + (gb.tx - gb.sx) * u;
      const wy = gb.sy + (gb.ty - gb.sy) * u;
      const pp = projectPoint(wx, wy);
      const arc = Math.sin(u * Math.PI) * 115 * pp.s;
      const rad = (13 + 3 * Math.sin(u * Math.PI)) * pp.s;
      ag.fillStyle(0x78716c, 0.96);
      ag.fillCircle(pp.x, pp.y - arc, rad);
      ag.lineStyle(2.0, 0xf97316, 0.9);
      ag.strokeCircle(pp.x, pp.y - arc, rad);
    }
  }

  private renderFrame(): void {
    const sp = this.spec;
    const ti = sp.ti;

    this.updateWindVisual(ti);
    this.updateGateSwapVisual(ti);
    this.updateMovingBannerVisual();
    this.updateBossFxVisual();
    if (ti !== 4 && ti !== 5 && ti !== 6 && ti !== 7) {
      this.fogVeil1.x = W * 0.5 + Math.sin(this.timeSec * 0.42) * 14;
      this.fogVeil2.x = W * 0.5 - Math.cos(this.timeSec * 0.34) * 18;
    }

    // 1. Props & rope layer (GPU upload only on change, 3D projected coords)
    let livingRams = 0;
    if (ti === 4) {
      for (let i = 0; i < this.rams.length; i++) {
        if (!this.rams[i].dead) livingRams++;
      }
      if (livingRams !== this.lastUnderlayRamCnt) {
        this.lastUnderlayRamCnt = livingRams;
        this.underlayDirty = true;
      }
    }
    if (this.underlayDirty) {
      this.underlayDirty = false;
      this.syncUnderlayPropSprites(ti);
      drawUnderlayProps(this.underlayTex.getContext(), {
        ti,
        turHP: this.turHP,
        turMax: this.turMax,
        shrine: this.shrine,
        shrineMax: this.spec.shrineMax,
        bombAHP: this.bombAHP,
        bombAMax: this.bombAMax,
        bombDHP: this.bombDHP,
        bombDMax: this.bombDMax,
        catapultHP: this.catapultHP,
        catapultMax: this.catapultMax,
        ramCharge: this.ramCharge,
        ramChargeMax: this.ramChargeMax,
        ramActiveCnt: livingRams,
        ramSpawnCD: this.ramSpawnCD,
        lRope: this.lRope,
        cRope: this.cRope,
        heroShrines: this.heroShrines,
        heroShrineMax: this.heroShrineMax,
        boulders: this.boulders,
      }, this.propImgs, true);
      this.underlayTex.refresh();
    }

    // 2. Phaser 4 WebGL 2.5D soldier sprite pool (3D perspective + 5px quantized depth sort + march bounce)
    const rLen = this.red.length;
    while (this.redPool.length < rLen) {
      this.redPool.push(this.add.image(-50, -50, 'unit-red').setOrigin(0.5, 0.82).setDepth(10).setVisible(false));
    }
    const strideT = this.timeSec * 11;
    for (let i = 0; i < this.redPool.length; i++) {
      const spr = this.redPool[i];
      if (i < rLen) {
        const ru = this.red[i];
        if (ru.isBoss || ru.isElite || ru.isBomber || ru.isMiniGolem) {
          if (spr.visible) spr.setVisible(false);
        } else {
          const hasWerewolfTex = ru.isWerewolf && hasCustomAsset('unit-werewolf');
          const texKey = ru.isWerewolf
            ? hasWerewolfTex
              ? 'unit-werewolf'
              : 'unit-red-4'
            : ru.hp >= 4
              ? 'unit-red-4'
              : ru.hp >= 3
                ? 'unit-red-3'
                : ru.hp === 2
                  ? 'unit-red-2'
                  : 'unit-red';
          const isCustomRed = hasCustomAsset(texKey);
          const tierScale = ru.isWerewolf
            ? hasWerewolfTex
              ? 1.0
              : 1.15
            : isCustomRed
              ? ru.hp >= 4
                ? 1.04
                : ru.hp >= 3
                  ? 0.98
                  : ru.hp === 2
                    ? 0.92
                    : 0.86
              : ru.hp >= 4
                ? 0.96
                : ru.hp >= 3
                  ? 0.9
                  : ru.hp === 2
                    ? 0.82
                    : 0.74;
          const texScale = isCustomRed ? getAssetBaseScale(this, texKey) : 1;
          const p = projectPoint(ru.x, ru.y);
          const us = unitPerspScale(p.s);
          const bob = Math.abs(Math.sin(strideT + ru.animPhase)) * 1.9 * us;
          const depth = 10 + ((ru.y * 0.2) | 0) * 0.01;
          const fade = ti !== 4 && ti !== 5 && ti !== 7 && ru.y < 172 ? Math.max(0.06, Math.min(1, (ru.y - 116) / 54)) : 1;
          if (spr.texture?.key !== texKey) spr.setTexture(texKey);
          spr.setScale(tierScale * texScale * us).setPosition(p.x, p.y - bob);
          if ((ru.slowTimer ?? 0) > 0 || (this.mode === 'PLAYING' && this.freezeTimer > 0)) {
            spr.setTint(0x7dd3fc);
          } else {
            spr.clearTint();
          }
          if (spr.alpha !== fade) spr.setAlpha(fade);
          if (spr.depth !== depth) spr.setDepth(depth);
          if (!spr.visible) spr.setVisible(true);
        }
      } else if (spr.visible) {
        spr.setVisible(false);
      }
    }
    const bLen = this.blue.length;
    const baseSoldierHp = getSoldierHp(this.cb.getSave().soldierHpLv);
    const soldierTheme = getSoldierTheme(this.cb.getSave().equippedSoldierTheme);
    while (this.bluePool.length < bLen) {
      this.bluePool.push(this.add.image(-50, -50, 'unit-blue').setOrigin(0.5, 0.82).setDepth(10).setVisible(false));
    }
    for (let i = 0; i < this.bluePool.length; i++) {
      const spr = this.bluePool[i];
      if (i < bLen) {
        const bu = this.blue[i];
        const bKey =
          bu.variant === 'frost' ? 'unit-blue-frost' : bu.variant === 'siege' ? 'unit-blue-siege' : 'unit-blue';
        const isCustomBlue = hasCustomAsset(bKey);
        const texScale = isCustomBlue ? getAssetBaseScale(this, bKey) : 1;
        if (spr.texture?.key !== bKey) spr.setTexture(bKey);
        const p = projectPoint(bu.x, bu.y);
        const us = unitPerspScale(p.s);
        const bob = Math.abs(Math.sin(strideT * 1.2 + bu.animPhase)) * 2.1 * us;
        const unitBasePwr = baseSoldierHp * (bu.variant === 'siege' ? 2 : 1);
        const extraPwr = Math.max(0, bu.power - unitBasePwr);
        const pwrScale = isCustomBlue
          ? extraPwr > 0
            ? 0.86 + Math.min(0.18, extraPwr * 0.035)
            : 0.86
          : extraPwr > 0
            ? 0.76 + Math.min(0.16, extraPwr * 0.035)
            : 0.76;
        const imprintScale = bu.windImprint === 'blue' ? 1.08 : bu.windImprint === 'red' ? 0.92 : 1.0;
        const bannerScale = bu.bannerBuffed ? 1.07 : 1.0;
        const egScale = bu.eliteGuard ? 1.08 : 1.0;
        const depth = 10 + ((bu.y * 0.2) | 0) * 0.01 + 0.002;
        spr.setScale(pwrScale * imprintScale * bannerScale * egScale * texScale * us).setPosition(p.x, p.y - bob);
        if (bu.windImprint === 'red') spr.setTint(0xfca5a5);
        else if (bu.eliteGuard) spr.setTint(0xfde047);
        else if (soldierTheme) spr.setTint(soldierTheme.tint);
        else if (bu.bannerBuffed) spr.setTint(0xfef08a);
        else if (bu.windImprint === 'blue') spr.setTint(0xbae6fd);
        else spr.clearTint();
        if (spr.depth !== depth) spr.setDepth(depth);
        if (!spr.visible) spr.setVisible(true);
      } else if (spr.visible) {
        spr.setVisible(false);
      }
    }

    // 3. Siege castle top layer (420x210, depth 3 — redrawn only on change/hit flash)
    if (ti === 4) {
      if (!this.castleImg.visible) this.castleImg.setVisible(true);
      const guardedNow = this.spec.isSiege && this.hasLivingBoss();
      if (guardedNow !== this.castleBossGuarded) {
        this.castleBossGuarded = guardedNow;
        this.castleDirty = true;
      }
      if (this.castleDirty || this.castleFlash > 0.02) {
        this.castleDirty = false;
        const cCtx = this.castleTex.getContext();
        cCtx.clearRect(0, 0, W, 240);
        drawSiegeCastle(cCtx, {
          spec: this.spec,
          castleHP: this.castleHP,
          castleMaxHP: this.castleMaxHP,
          castleFlash: this.castleFlash,
          timeSec: this.timeSec,
          castleImg: this.propImgs.castle,
          bossGuarded: this.castleBossGuarded,
        });
        this.castleTex.refresh();
      }
    } else if (this.castleImg.visible) {
      this.castleImg.setVisible(false);
    }

    // 4. 2.5D cannon body (96x112, depth 22) + WebGL aim line (depth 19) — always 60fps while dragging
    this.updateCannonAndAim();

    // 5. Collect large actors; ones with a loaded custom sprite render via the 60fps WebGL actorPool
    const actors: OverlayActor[] = [];
    for (let i = 0; i < this.red.length; i++) {
      const ru = this.red[i];
      if (ru.dead) continue;
      if (ru.isBoss) actors.push({ y: ru.y, kind: 'boss', boss: ru });
      else if (ru.isElite) actors.push({ y: ru.y, kind: 'elite', boss: ru });
      else if (ru.isBomber) actors.push({ y: ru.y, kind: 'bomber', boss: ru });
      else if (ru.isMiniGolem) actors.push({ y: ru.y, kind: 'miniGolem', boss: ru });
    }
    for (let h = 0; h < this.heroes.length; h++) {
      const hr = this.heroes[h];
      if (!hr.dead) actors.push({ y: hr.y, kind: 'hero', hero: hr });
    }
    for (let rm = 0; rm < this.rams.length; rm++) {
      const ram = this.rams[rm];
      if (!ram.dead) actors.push({ y: ram.y, kind: 'ram', ram });
    }

    const skipActorBody = {
      giant: hasCustomAsset('actor-giant'),
      overlord: hasCustomAsset('actor-overlord'),
      behemoth: hasCustomAsset('actor-behemoth-walk'),
      summoner: hasCustomAsset('actor-summoner-walk'),
      colossus: hasCustomAsset('actor-behemoth-walk'),
      golem: hasCustomAsset('actor-golem-walk'),
      miniGolem: hasCustomAsset('actor-golem-mini'),
      elite: hasCustomAsset('actor-elite'),
      bomber: hasCustomAsset('actor-bomber'),
      paladin: hasCustomAsset('actor-paladin'),
      archmage: hasCustomAsset('actor-archmage'),
      bannerman: hasCustomAsset('actor-bannerman'),
      lancer: hasCustomAsset('actor-lancer'),
      ram: hasCustomAsset('actor-ram'),
    };
    let actorSprIdx = 0;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      let aKey: string | null = null;
      let ax = 0;
      let ay = 0;
      let bobFreq = 6.5;
      let bobAmp = 2.0;
      let originY = 0.78;
      let scaleMult = 1.0;
      let tintColor: number | null = null;
      if (a.kind === 'boss' && a.boss) {
        if (a.boss.bossType === 'golem' && skipActorBody.golem) {
          const ph = a.boss.bossPhase ?? 'idle';
          ax = a.boss.x;
          ay = a.boss.y;
          scaleMult = ph === 'stomp' ? 1.15 : 1.08;
          if (ph === 'throw') {
            aKey = hasCustomAsset('actor-golem-throw') ? 'actor-golem-throw' : 'actor-golem-walk';
            originY = 0.8;
            bobFreq = 6.0;
            bobAmp = 1.2;
          } else if (ph === 'stomp_warn' || ph === 'stomp') {
            aKey = hasCustomAsset('actor-golem-stomp') ? 'actor-golem-stomp' : 'actor-golem-walk';
            originY = ph === 'stomp' ? 0.62 : 0.8;
            bobFreq = ph === 'stomp_warn' ? 12.0 : 0;
            bobAmp = ph === 'stomp_warn' ? 0.8 : 0;
            if (ph === 'stomp_warn') tintColor = 0xf97316;
          } else {
            aKey = 'actor-golem-walk';
            originY = 0.8;
            bobFreq = 2.6;
            bobAmp = 2.0;
            if (ph === 'crack') tintColor = 0xfde047;
          }
        } else if (a.boss.bossType === 'colossus' && skipActorBody.colossus) {
          const ph = a.boss.bossPhase ?? 'idle';
          ax = a.boss.x;
          ay = a.boss.y;
          scaleMult = ph === 'windup2' ? 1.32 : 1.25;
          tintColor = ph === 'recover' ? 0xfde047 : ph === 'windup2' ? 0xf43f5e : 0xc084fc;
          if (ph === 'windup1') {
            aKey = hasCustomAsset('actor-behemoth-windup-1') ? 'actor-behemoth-windup-1' : 'actor-behemoth-walk';
            originY = 0.8;
            bobFreq = 4.0;
            bobAmp = 0.6;
          } else if (ph === 'windup2') {
            aKey = hasCustomAsset('actor-behemoth-windup-2') ? 'actor-behemoth-windup-2' : 'actor-behemoth-walk';
            originY = 0.8;
            bobFreq = 12.0;
            bobAmp = 0.6;
          } else if (ph === 'slam' || ph === 'recover') {
            aKey = hasCustomAsset('actor-behemoth-slam') ? 'actor-behemoth-slam' : 'actor-behemoth-walk';
            originY = 0.56;
            bobFreq = 0;
            bobAmp = 0;
          } else {
            aKey = 'actor-behemoth-walk';
            originY = 0.8;
            bobFreq = 2.6;
            bobAmp = 2.2;
          }
        } else if (a.boss.bossType === 'behemoth' && skipActorBody.behemoth) {
          const ph = a.boss.bossPhase ?? 'walk';
          ax = a.boss.x;
          ay = a.boss.y;
          if (ph === 'windup1') {
            aKey = hasCustomAsset('actor-behemoth-windup-1') ? 'actor-behemoth-windup-1' : 'actor-behemoth-walk';
            originY = 0.8;
            bobFreq = 4.0;
            bobAmp = 0.6;
          } else if (ph === 'windup2') {
            aKey = hasCustomAsset('actor-behemoth-windup-2') ? 'actor-behemoth-windup-2' : 'actor-behemoth-walk';
            originY = 0.8;
            scaleMult = 1.07;
            bobFreq = 12.0;
            bobAmp = 0.5;
          } else if (ph === 'slam' || ph === 'recover') {
            aKey = hasCustomAsset('actor-behemoth-slam') ? 'actor-behemoth-slam' : 'actor-behemoth-walk';
            originY = 0.56;
            bobFreq = 0;
            bobAmp = 0;
            if (ph === 'recover') tintColor = 0xfde68a;
          } else {
            aKey = 'actor-behemoth-walk';
            originY = 0.8;
            bobFreq = 4.2;
            bobAmp = 1.8;
          }
        } else if (a.boss.bossType === 'summoner' && skipActorBody.summoner) {
          const ph = a.boss.bossPhase ?? 'walk';
          ax = a.boss.x;
          ay = a.boss.y;
          if (ph === 'cast') {
            aKey = hasCustomAsset('actor-summoner-cast') ? 'actor-summoner-cast' : 'actor-summoner-walk';
            bobFreq = 8.0;
            bobAmp = 2.6;
          } else {
            aKey = 'actor-summoner-walk';
            bobFreq = 4.8;
            bobAmp = 2.4;
          }
        } else if (a.boss.bossType === 'overlord' && skipActorBody.overlord) {
          aKey = 'actor-overlord';
          ax = a.boss.x;
          ay = a.boss.y;
          bobFreq = 5.2;
          bobAmp = 2.4;
        } else if (
          a.boss.bossType !== 'overlord' &&
          a.boss.bossType !== 'behemoth' &&
          a.boss.bossType !== 'summoner' &&
          a.boss.bossType !== 'colossus' &&
          a.boss.bossType !== 'golem' &&
          skipActorBody.giant
        ) {
          aKey = 'actor-giant';
          ax = a.boss.x;
          ay = a.boss.y;
          bobFreq = 6.5;
          bobAmp = 2.2;
        }
      } else if (a.kind === 'elite' && a.boss && skipActorBody.elite) {
        aKey = 'actor-elite';
        ax = a.boss.x;
        ay = a.boss.y;
        bobFreq = 8.5;
        bobAmp = 1.8;
        if (a.boss.summonedByBoss) tintColor = 0xd8b4fe;
      } else if (a.kind === 'bomber' && a.boss && skipActorBody.bomber) {
        aKey = 'actor-bomber';
        ax = a.boss.x;
        ay = a.boss.y;
        const fusing = (a.boss.bomberFuse ?? 0) > 0;
        bobFreq = fusing ? 0 : 14.0;
        bobAmp = fusing ? 0 : 2.2;
        scaleMult = 1.15;
        if (fusing) {
          tintColor = Math.floor(this.timeSec * 24) % 2 === 0 ? 0xfef08a : 0xf43f5e;
        }
      } else if (a.kind === 'miniGolem' && a.boss && skipActorBody.miniGolem) {
        aKey = 'actor-golem-mini';
        ax = a.boss.x;
        ay = a.boss.y;
        bobFreq = 6.5;
        bobAmp = 1.6;
      } else if (a.kind === 'hero' && a.hero) {
        const ht = a.hero.heroType ?? 'paladin';
        if (ht === 'archmage' && skipActorBody.archmage) {
          aKey = 'actor-archmage';
          ax = a.hero.x;
          ay = a.hero.y;
          bobFreq = 7.2;
          bobAmp = 2.2;
        } else if (ht === 'bannerman' && skipActorBody.bannerman) {
          aKey = 'actor-bannerman';
          ax = a.hero.x;
          ay = a.hero.y;
          bobFreq = 6.2;
          bobAmp = 1.6;
        } else if (ht === 'lancer' && skipActorBody.lancer) {
          aKey = 'actor-lancer';
          ax = a.hero.x;
          ay = a.hero.y;
          if (a.hero.lancerState === 'charge') {
            scaleMult = 1.12;
            tintColor = 0xa7f3d0;
            bobFreq = 16.0;
            bobAmp = 1.4;
          } else {
            bobFreq = 8.5;
            bobAmp = 1.8;
          }
        } else if (ht === 'paladin' && skipActorBody.paladin) {
          aKey = 'actor-paladin';
          ax = a.hero.x;
          ay = a.hero.y;
          bobFreq = 9.0;
          bobAmp = 2.0;
        }
        if ((a.hero.furyTimer ?? 0) > 0) {
          tintColor = 0xfef08a;
        }
      } else if (a.kind === 'ram' && a.ram && skipActorBody.ram) {
        aKey = 'actor-ram';
        ax = a.ram.x;
        ay = a.ram.y;
        bobFreq = 12.0;
        bobAmp = 1.4;
      }
      if (!aKey) continue;
      if (actorSprIdx >= this.actorPool.length) {
        this.actorPool.push(this.add.image(-50, -50, aKey).setOrigin(0.5, 0.78).setVisible(false));
      }
      const spr = this.actorPool[actorSprIdx++];
      const p = projectPoint(ax, ay);
      const us = unitPerspScale(p.s);
      const bob = bobAmp > 0 ? Math.abs(Math.sin(this.timeSec * bobFreq)) * bobAmp * us : 0;
      const depth = 10 + ((ay * 0.2) | 0) * 0.01 + 0.005;
      const isEnemyActor = a.kind === 'boss' || a.kind === 'elite' || a.kind === 'bomber' || a.kind === 'miniGolem';
      const fade =
        isEnemyActor && ti !== 4 && ti !== 5 && ti !== 7 && ay < 172 ? Math.max(0.06, Math.min(1, (ay - 116) / 54)) : 1;
      if (
        tintColor === null &&
        isEnemyActor &&
        a.boss &&
        ((a.boss.slowTimer ?? 0) > 0 || (this.mode === 'PLAYING' && this.freezeTimer > 0))
      ) {
        tintColor = 0x7dd3fc;
      }
      if (spr.texture?.key !== aKey) spr.setTexture(aKey);
      if (spr.originY !== originY) spr.setOrigin(0.5, originY);
      spr.setScale(getAssetBaseScale(this, aKey) * scaleMult * us).setPosition(p.x, p.y - bob);
      if (tintColor !== null) spr.setTint(tintColor);
      else spr.clearTint();
      if (spr.alpha !== fade) spr.setAlpha(fade);
      if (spr.depth !== depth) spr.setDepth(depth);
      if (!spr.visible) spr.setVisible(true);
    }
    for (let i = actorSprIdx; i < this.actorPool.length; i++) {
      if (this.actorPool[i].visible) this.actorPool[i].setVisible(false);
    }

    const hasGoblinAsset = hasCustomAsset('actor-goblin') && this.textures.exists('actor-goblin');
    if (this.goblin.active && hasGoblinAsset) {
      const p = projectPoint(this.goblin.x, this.goblin.y);
      const us = unitPerspScale(p.s);
      const bounce = Math.abs(Math.sin(this.goblin.anim)) * 3.5 * us;
      if (this.goblinSpr.texture?.key !== 'actor-goblin') {
        this.goblinSpr.setTexture('actor-goblin');
      }
      this.goblinSpr
        .setPosition(p.x, p.y - bounce)
        .setScale(getAssetBaseScale(this, 'actor-goblin') * us)
        .setFlipX(this.goblin.dir < 0);
      if (this.goblin.flash > 0.15) this.goblinSpr.setTint(0xfef08a);
      else this.goblinSpr.clearTint();
      if (!this.goblinSpr.visible) this.goblinSpr.setVisible(true);
    } else if (this.goblinSpr.visible) {
      this.goblinSpr.setVisible(false);
    }

    const boostedGate = this.getBoostedGateInfo(ti);
    const activeGoblin = this.goblin.active ? this.goblin : null;

    const hasDynamic =
      Boolean(boostedGate) ||
      Boolean(activeGoblin) ||
      actors.length > 0 ||
      this.poisonClouds.length > 0 ||
      this.castleVolleys.length > 0 ||
      this.bombs.length > 0 ||
      this.tracers.length > 0 ||
      this.rings.length > 0 ||
      this.pops.length > 0 ||
      this.freezeTimer > 0;

    if (!hasDynamic) {
      if (this.overlayHasContent) {
        const ctx = this.overlayTex.getContext();
        ctx.clearRect(0, 0, W, H);
        this.overlayTex.refresh();
        this.overlayHasContent = false;
      }
      if (this.overlayImg.visible) this.overlayImg.setVisible(false);
      return;
    }

    if (!this.overlayImg.visible) this.overlayImg.setVisible(true);
    this.overlayFrame++;
    if (this.overlayHasContent && (this.overlayFrame & 1) === 0) {
      return;
    }
    this.overlayHasContent = true;

    const ctx = this.overlayTex.getContext();
    ctx.clearRect(0, 0, W, H);

    drawDynamicOverlay(ctx, {
      actors,
      poisonClouds: this.poisonClouds,
      castleVolleys: this.castleVolleys,
      bombs: this.bombs,
      tracers: this.tracers,
      rings: this.rings,
      pops: this.pops,
      freezeTimer: this.freezeTimer,
      timeSec: this.timeSec,
      movingBanner: null,
      boostedGate,
      goblin: activeGoblin,
      skipGoblinBody: hasGoblinAsset,
      skipActorBody,
      bannerMovingImg: this.propImgs.bannerMoving,
      bannerBoostImg: this.propImgs.bannerBoost,
      gateArchImg: this.propImgs.gateArch,
    });

    this.overlayTex.refresh();
  }
}
