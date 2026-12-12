declare const __GAME_VERSION__: string;
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './style.css';
import * as Phaser from 'phaser';
import {
  W,
  H,
  UPG_MAX_LV,
  SKILL_MAX_LV,
  MASTERY_KEYS,
  MASTERY_MAX_LV,
  masteryBulkCost,
  getMasteryBonus,
  getMasteryNextStep,
  getMasteryMult,
  isMasteryUnlocked,
  isAllBasicStatsMaxed,
  getUpgStepAt,
  getMarchMult,
  getMultiChance,
  getMultiStepAt,
  getRopeDmg,
  getGoldMult,
  SKILLS,
  SKILL_MAP,
  SKILL_EVO_COST,
  SKILL_EVO_META,
  CANNONS,
  CANNON_MAP,
  CANNON_MAX_LV,
  HEROES,
  HERO_MAP,
  HERO_MAX_LV,
  SOLDIER_HP_MAX_LV,
  getCannonStats,
  cannonUpgCost,
  getCannonDesc,
  heroUpgCost,
  getHeroDesc,
  getSoldierHp,
  soldierHpUpgCost,
  MAX_AWAKEN_UPG_LV,
  chargeCritCost,
  eliteGuardCost,
  getChargeCritChance,
  getHeroAwakenBoost,
  getEliteGuardChance,
  defaultSave,
  loadSave,
  writeSave,
  upgCost,
  skillUpgCost,
  calcUpgradeRefund,
  resetUpgradesWithRefund,
  formatGold,
  formatCompactNum,
  getSkillDesc,
  getSpec,
  isRaidStage,
  isHeroStage,
  isGolemStage,
  getStageGimmicks,
  getStageMutators,
  MUTATORS,
  MUTATOR_MAP,
  FINAL_BOSS_NAME,
  getThemeCopy,
  starKey,
  totalStars,
  ACHIEVE_TRACKS,
  ACHIEVE_MAX_TIER,
  getAchieveTrackState,
  countClaimableAchieves,
  totalClaimedAchieves,
  syncDailyReset,
  SAVE_KEY,
  projectPoint,
  PROP_Y,
  MAP_TOP,
  wallBounds,
  setCanvasTextScale,
} from './game/stages';
import type { SaveData, UpgradeKey, SkillKey, MasteryKey, CannonKey, HeroKey, MutatorKey, AchieveTrackId } from './game/stages';
import { TACTICAL_CARDS, CARD_SYNERGIES, CARD_MAP } from './game/cards';
import { CODEX_BOSSES, CODEX_MODES, CODEX_GIMMICKS } from './game/codex';
import {
  MAX_POWER_GEMS,
  GEM_REFILL_MS,
  GEM_PENDING_SEC,
  AD_REWARD_ENABLED,
  syncPowerGems,
  settlePendingGem,
  consumePowerGem,
  refillPowerGemsFull,
  formatGemTimer,
  requestRewardedAd,
} from './game/powerGem';
import type { PowerGemSyncResult } from './game/powerGem';
import {
  CHECKIN_REWARDS,
  DAILY_QUESTS,
  DAILY_BONUS_BOX,
  getCheckinState,
  getCheckinGold,
  claimCheckin,
  getDailyRewardGold,
  isQuestDone,
  canClaimDailyBonus,
  recordBattleDailyProgress,
  claimDailyQuest,
  claimDailyBonus,
  countDailyUnclaimed,
} from './game/daily';
import {
  CANNON_SKINS,
  SOLDIER_THEMES,
  PROFILE_FRAMES,
  LANCER_RUBY_COST,
  BANNERMAN_RUBY_COST,
  SHOP_FREE_RUBY_AMT,
  SHOP_FREE_RUBY_DAILY_MAX,
  SHOP_GEM_REFILL_RUBY,
  getProfileFrame,
} from './game/shop';
import type { CannonSkinId, SoldierThemeId, ProfileFrameId } from './game/shop';
import { BattleScene } from './game/BattleScene';
import { CoachTour } from './game/coachTour';
import type { CoachStep } from './game/coachTour';
import { RunnerScene } from './game/runner/RunnerScene';
import type { RunnerResult } from './game/runner/RunnerScene';
import { GIMMICKS, isRunnerTicketStage, latestPassedTicketStage } from './game/runner/runnerData';
import type { ReviveOfferInfo } from './game/types';
import { SIEGE_GATE_Y } from './game/types';
import type {
  HudSnapshot,
  HudSkillState,
  BattleResult,
  CardKey,
  TacticalCardDef,
  SynergyDef,
  BriefingInfo,
} from './game/BattleScene';
import { sfx } from './game/audio';
import {
  getPlayerProfile,
  setPlayerNickname,
  submitScore,
  fetchLeaderboard,
  fetchRemoteResetEpoch,
  fetchRemoteInfiniteGems,
  setRemoteInfiniteGems,
} from './game/leaderboard';
import {
  isDevUrlFlag,
  isDevSandbox,
  enterDevSandbox,
  restoreDevBackup,
  hasDevBackup,
  getLocalResetEpoch,
  setLocalResetEpoch,
  clearAllLocalData,
} from './game/devMode';
import { createVersionWatcher, applyAppUpdate, isAutoReloadBlocked } from './game/versionCheck';
import {
  initCrazySdk,
  cgLoadingStart,
  cgLoadingStop,
  cgGameplayStart,
  cgGameplayStop,
  cgHappytime,
  cgRequestBanner,
  cgClearBanner,
  isCgAdActive,
  isCgDataActive,
  getCgEnvironment,
} from './game/crazySdk';
import {
  setAdLifecycleHooks,
  isRewardedAdAvailable,
  onRewardedAvailabilityChange,
  requestMidgameAd,
  AD_MODE,
} from './game/ads';
import { storeGet, storeSet, storeRemove, migrateLocalProgressToCg } from './game/storage';
import {
  renderCard,
  renderChips,
  uiImg,
  basicStatView,
  soldierHpView,
  chargeCritView,
  eliteGuardView,
  masteryView,
  cannonView,
  heroView,
  skillView,
  tacticView,
  synergyView,
} from './game/forgeView';

let pendingUpdateVer: string | null = null;
let updateReloading = false;

// ───────── First-clear Forge tutorial (dim screen, spotlight one button per step, skippable) ─────────
let forgeCoachPending = false;
let forgeCoach: CoachTour | null = null;
function startForgeCoach(): void {
  if (forgeCoach?.isActive() || S.forgeTutDone) return;
  const resModal = $id('resultModal');
  if (!resModal || resModal.classList.contains('hidden')) return;
  // Shown once: mark it now so a reload or a skip never brings it back.
  S.forgeTutDone = true;
  save();
  forgeCoach = new CoachTour({
    onTap: () => sfx.uiClick(),
    onEnd: () => {
      forgeCoach = null;
    },
    steps: [
      {
        target: () => document.querySelector<HTMLElement>('#resultModal button[data-act="modalUpgrade"]'),
        title: 'Victory! Now get stronger',
        text: 'Every battle pays gold. Spend it in the Forge to power up your army. Tap Forge.',
      },
      {
        target: () => {
          if (upgSubTab !== 'stat') actions.upgTabStat();
          return $id('buy_march');
        },
        title: 'Buy an upgrade',
        text: 'Tap the gold button to level up March Speed, so your troops reach the gate faster. The other tabs hold cannons, heroes and skills.',
        nextLabel: 'Next ▶',
      },
      {
        target: () => $id('btnTabPortal'),
        title: 'Back to the castle',
        text: 'Upgrades save automatically. Tap Home to head back.',
      },
      {
        target: () => $id('btnHomePlay'),
        title: 'On to Stage 2!',
        text: 'Tap Play to start the next stage. Good luck, commander!',
      },
    ],
  });
  forgeCoach.start();
}

// ───────── New-piece spotlight (stages 2-5, first visit): battle stays frozen until it ends ─────────
let pieceCoach: CoachTour | null = null;

/** Screen rect of an area given in game-canvas units (W x H), following the canvas's current size. */
function canvasRect(lx: number, ly: number, lw: number, lh: number): DOMRect | null {
  const cv = document.querySelector<HTMLCanvasElement>('#game-root canvas');
  if (!cv) return null;
  const r = cv.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  const sx = r.width / W;
  const sy = r.height / H;
  return new DOMRect(r.left + lx * sx, r.top + ly * sy, lw * sx, lh * sy);
}

/** Bay prop (turret, shrine, bomb, catapult, ram) drawn at world x on the prop row. */
function propScreenRect(wx: number): DOMRect | null {
  const p = projectPoint(wx, PROP_Y);
  const s = p.s;
  return canvasRect(p.x - 46 * s, p.y - 56 * s, 92 * s, 88 * s);
}

/** Enemy castle on the siege map (top of the field). */
function castleScreenRect(): DOMRect | null {
  const nb = wallBounds(4, MAP_TOP);
  const pL = projectPoint(nb[0] - 8, MAP_TOP);
  const pR = projectPoint(nb[1] + 8, MAP_TOP);
  const gateY = projectPoint(W * 0.5, SIEGE_GATE_Y).y;
  const top = Math.max(80, gateY - 126);
  const w = Math.min(W - 4, pR.x - pL.x + 84);
  return canvasRect(W * 0.5 - w * 0.5, top, w, gateY + 10 - top);
}

function pieceCoachSteps(ti: number): CoachStep[] {
  const next = 'Next ▶';
  const done = 'Got it ✔';
  if (ti === 1) {
    return [
      {
        rect: () => propScreenRect(318),
        title: 'New: Gold Turret',
        text: 'Aim soldiers into the right lane to knock its number down. At 0 it is yours and keeps sending free reinforcements.',
        nextLabel: done,
      },
    ];
  }
  if (ti === 2) {
    return [
      {
        rect: () => propScreenRect(316),
        title: 'New: Hero Shrine',
        text: 'Aim soldiers into the right lane to charge it. When the ⚡ number hits 0, a hero joins the fight, then it recharges.',
        nextLabel: done,
      },
    ];
  }
  if (ti === 3) {
    return [
      {
        rect: () => propScreenRect(94.5),
        title: 'New: Bomb',
        text: 'Soldiers in the left lane count it down. At 0 it fires a bomb at the enemy, then refills.',
        nextLabel: next,
      },
      {
        rect: () => propScreenRect(325.5),
        title: 'New: Triple Bomb',
        text: 'Same in the right lane, but it fires 3 bombs in a row.',
        nextLabel: done,
      },
    ];
  }
  if (ti === 4) {
    return [
      {
        rect: castleScreenRect,
        title: 'New: Enemy Castle',
        text: 'Destroy it to win this stage. Watch out, it fires back!',
        nextLabel: next,
      },
      {
        rect: () => propScreenRect(94.5),
        title: 'New: Catapult',
        text: 'Soldiers in the left lane count it down. At 0 it hurls a boulder at the castle.',
        nextLabel: next,
      },
      {
        rect: () => propScreenRect(325.5),
        title: 'New: Battering Ram',
        text: 'Charge it from the right lane to send a ram at the castle gate (up to 2 at once).',
        nextLabel: done,
      },
    ];
  }
  return [];
}

/** Starts the spotlight for this stage's new pieces, if due. Returns false when there is none to show. */
function startPieceCoach(onDone: () => void): boolean {
  if (pieceCoach?.isActive() || S.hard || S.stage < 2 || S.stage > 5) return false;
  const ti = getSpec(S.stage, S.hard, S.upg.gold).ti;
  if (S.pieceTutSeen.includes(ti)) return false;
  const steps = pieceCoachSteps(ti);
  if (steps.length === 0) return false;
  // Shown once per map: mark it now so a reload or a skip never brings it back.
  S.pieceTutSeen = [...S.pieceTutSeen, ti];
  save();
  // The HUD shows through the dim layer; the stage chip only refreshes once the battle ticks.
  const stChip = $id('hudStage');
  if (stChip) stChip.textContent = `ST ${S.stage}`;
  pieceCoach = new CoachTour({
    onTap: () => sfx.uiClick(),
    skipLabel: 'Skip',
    stepLabel: 'New on the field',
    onEnd: () => {
      pieceCoach = null;
      onDone();
    },
    steps,
  });
  pieceCoach.start();
  return true;
}

function canAutoReloadSafely(): boolean {
  const shell = $id('mainShell');
  if (!shell || shell.classList.contains('hidden')) return false;
  if (S.gemPending) return false;
  if (forgeCoach?.isActive() || pieceCoach?.isActive()) return false;
  const blockers = ['resultModal', 'pauseModal', 'draftModal', 'cardModal'];
  for (let i = 0; i < blockers.length; i++) {
    const el = $id(blockers[i]);
    if (el && !el.classList.contains('hidden')) return false;
  }
  return true;
}

function triggerSafeAutoReload(ver: string): boolean {
  if (updateReloading || isAutoReloadBlocked(ver)) return false;
  updateReloading = true;
  save();
  showToast('🔄 Applying the latest update…');
  window.setTimeout(() => applyAppUpdate(ver, false), 350);
  return true;
}

const versionWatcher = createVersionWatcher((ver, source) => {
  pendingUpdateVer = ver;
  $id('updateBanner')?.classList.remove('hidden');
  if (source === 'visible' && canAutoReloadSafely()) {
    triggerSafeAutoReload(ver);
  }
});

window.onerror = (msg, _src, ln) => {
  const el = document.getElementById('errToast');
  if (el) {
    el.style.display = 'block';
    el.textContent = `[Error L${ln ?? 0}] ${String(msg)}`;
  }
};
window.addEventListener('unhandledrejection', (e) => {
  const el = document.getElementById('errToast');
  if (el) {
    el.style.display = 'block';
    el.textContent = `[Async error] ${String(e.reason ?? 'unknown')}`;
  }
});

const $id = (id: string): HTMLElement | null => document.getElementById(id);
const setText = (id: string, text: string): void => {
  const el = $id(id);
  if (el) el.textContent = text;
};
const setHtml = (id: string, html: string): void => {
  const el = $id(id);
  if (el) el.innerHTML = html;
};

// Inline UI icons (WebP) — replaces OS emoji such as 🪙 ♦️ 📅 🏆 so every platform renders the same art.
const UI_ICON_BASE: string = import.meta.env.BASE_URL || './';
function uiIconHtml(file: string, cls = 'ui-ic'): string {
  return `<img class="${cls}" src="${UI_ICON_BASE}assets/ui/${file}" alt="" draggable="false" />`;
}
const COIN_IC = uiIconHtml('icon-coin.webp');
const RUBY_IC = uiIconHtml('icon-ruby.webp');
/** Forge rows whose full description is expanded (tap the stat chips). */
function setCard(id: string, html: string): void {
  const el = $id(id);
  if (el && el.innerHTML !== html) el.innerHTML = html;
}
const CANNON_ART: Record<CannonKey, string> = { royal: 'props/cannon-royal.webp', frost: 'props/cannon-frost.webp', siege: 'props/cannon-siege.webp' };
const HERO_ART: Record<HeroKey, string> = {
  paladin: 'units/paladin.webp',
  archmage: 'units/hero-archmage.webp',
  lancer: 'units/hero-lancer.webp',
  bannerman: 'units/hero-bannerman.webp',
};
/** Tactic card / synergy art; '@hero' is the equipped hero's sprite. */
function cardArtHtml(art: string, cls: string): string {
  const file = art === '@hero' ? (HERO_ART[S.equippedHero ?? 'paladin'] ?? HERO_ART.paladin) : art;
  return uiImg(file, cls);
}
const EVO_ICON_FILE: Record<SkillKey, string> = {
  poison: 'evo-poison.webp',
  freeze: 'evo-freeze.webp',
  snipe: 'evo-snipe.webp',
  meteor: 'evo-meteor.webp',
};
const SKILL_ICON_FILE: Record<SkillKey, string> = {
  poison: 'icon-sk-poison.webp',
  freeze: 'icon-sk-freeze.webp',
  snipe: 'icon-sk-snipe.webp',
  meteor: 'icon-sk-meteor.webp',
};

const isDevAdSim = (): boolean => (isDevUrlFlag() || isDevSandbox()) && getCgEnvironment() !== 'crazygames';
/** Rewarded offers are shown only while an ad can actually be served (never a button that does nothing). */
const canShowRewarded = (): boolean => isRewardedAdAvailable(isDevAdSim());

let S: SaveData = loadSave();
// Battles wait until the CrazyGames SDK init settles (max 2.5s), so cloud progress is loaded first.
let sdkSettled = false;
let startAfterSdk = false;
// Final mute = player toggle OR CrazyGames platform mute OR an ad currently playing.
let cgPlatformMuted = false;
let adAudioMuted = false;
function applyAudioMute(): void {
  sfx.setMuted(S.muted || cgPlatformMuted || adAudioMuted);
}
applyAudioMute();
// Beginner protection: ST 1~3 never cost a power gem on defeat / retreat.
const BEGINNER_PROTECT_MAX_STAGE = 3;
const isBeginnerProtected = (stage: number): boolean => stage <= BEGINNER_PROTECT_MAX_STAGE;
const RESET_BTN_LABEL = '🔄 Reset upgrades';
let resetArm = false;
function disarmUpgradeReset(): void {
  resetArm = false;
  setText('btnReset', RESET_BTN_LABEL);
}
let lastWin = false;
let upgSubTab: 'stat' | 'cannon' | 'hero' | 'skill' = 'stat';
let bannerTimer: number | null = null;
let tutTimer: number | null = null;
let tutActive = false;

function save(): void {
  writeSave(S);
}

let masteryBuyMult: 1 | 5 | 10 = 1;
let globalInfiniteGems = false;
let globalInfGemBusy = false;
let lastGlobalInfGemFetchAt = 0;
const DEV_ADMIN_PIN_KEY = 'cannon_rush_dev_admin_pin_v1';
let f5GemDeducted = false;
let bootOfflineRecovered = 0;
let bootDone = false;
if (S.gemPending) {
  const settled = settlePendingGem(S);
  f5GemDeducted = settled.deducted && settled.recoveredAfter === 0;
  bootOfflineRecovered = settled.recoveredAfter;
  save();
} else {
  const initGemSync = syncPowerGems(S);
  bootOfflineRecovered = initGemSync.gained;
  if (initGemSync.changed) save();
}

function clearTimers(): void {
  if (bannerTimer !== null) {
    window.clearTimeout(bannerTimer);
    bannerTimer = null;
  }
  if (tutTimer !== null) {
    window.clearTimeout(tutTimer);
    tutTimer = null;
  }
}

function showBanner(text: string, art?: string): void {
  const el = $id('warnBanner');
  if (!el) return;
  if (art) el.innerHTML = `${cardArtHtml(art, 'ui-ic banner-art')} ${escapeHtml(text)}`;
  else if (text.includes('🪙')) el.innerHTML = escapeHtml(text).split('🪙').join(COIN_IC);
  else el.textContent = text;
  el.classList.remove('hidden');
  if (bannerTimer !== null) window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    el.classList.add('hidden');
    bannerTimer = null;
  }, 2400);
}

function hideBanner(): void {
  if (bannerTimer !== null) {
    window.clearTimeout(bannerTimer);
    bannerTimer = null;
  }
  $id('warnBanner')?.classList.add('hidden');
}

function dismissTutorial(): void {
  if (!tutActive) return;
  tutActive = false;
  if (tutTimer !== null) {
    window.clearTimeout(tutTimer);
    tutTimer = null;
  }
  $id('tutOverlay')?.classList.add('hidden');
  if (!S.tutDone) {
    S.tutDone = true;
    save();
  }
}

function renderStarsText(n: number): string {
  const c = Math.max(0, Math.min(3, Math.floor(n)));
  return '★'.repeat(c) + '☆'.repeat(3 - c);
}

function copyStr(text: string): void {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).catch(() => {
      copyStrFallback(text);
    });
    return;
  }
  copyStrFallback(text);
}

function copyStrFallback(text: string): void {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  } catch {
    // clipboard unavailable
  }
}

function syncSkillDock(skills: HudSkillState[]): void {
  const dock = $id('skillDock');
  if (!dock) return;
  if (skills.length === 0) {
    dock.classList.add('hidden');
    return;
  }
  dock.classList.remove('hidden');
  for (let i = 0; i < 2; i++) {
    const btn = $id(`skillBtn${i}`);
    const cdEl = $id(`skillCd${i}`);
    if (!btn) continue;
    const st = skills[i];
    if (!st) {
      btn.classList.add('hidden');
      continue;
    }
    const def = SKILL_MAP[st.id];
    const evo = Boolean(st.evolved);
    const evoMeta = SKILL_EVO_META[st.id];
    btn.dataset.skill = st.id;
    btn.classList.remove('hidden', 'sk-ice', 'sk-toxic', 'sk-fire', 'sk-snipe', 'ready', 'active', 'cooling');
    btn.classList.add(`sk-${def.theme}`);
    btn.classList.toggle('is-evo', evo);
    const icoEl = $id(`skillIco${i}`);
    if (icoEl && icoEl.dataset.sk !== st.id) {
      icoEl.dataset.sk = st.id;
      icoEl.innerHTML = uiIconHtml(SKILL_ICON_FILE[st.id], 'sk-ico-img');
    }
    setText(`skillLbl${i}`, evo ? evoMeta.short : def.short);
    const deg = st.active > 0 && st.cd <= 0 ? 0 : st.cd > 0 ? Math.min(360, Math.round((st.cd / Math.max(0.1, st.maxCd)) * 360)) : 0;
    btn.style.setProperty('--cd-deg', `${deg}deg`);
    if (st.active > 0 && st.cd <= 0) {
      btn.classList.add('active');
    } else if (st.active > 0) {
      btn.classList.add('active');
    } else if (st.cd > 0) {
      btn.classList.add('cooling');
    } else {
      btn.classList.add('ready');
    }
    if (cdEl) {
      if (st.active > 0 && st.cd <= 0) {
        cdEl.textContent = `${st.active.toFixed(1)}s`;
        cdEl.classList.remove('hidden');
      } else if (st.cd > 0) {
        cdEl.textContent = `${Math.ceil(st.cd)}`;
        cdEl.classList.remove('hidden');
      } else {
        cdEl.classList.add('hidden');
      }
    }
  }
}

type IconTone = 'gold' | 'danger' | 'blue' | 'purple' | 'emerald';

interface IconBadgeOpts {
  file?: string;
  fallback: string;
  tone: IconTone;
  title: string;
  body: string;
  sub?: string;
}

function uiAssetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/ui/${file}`;
}

function renderIconMedia(file: string | undefined, fallback: string): string {
  if (!file) return `<span class="ic-fallback">${fallback}</span>`;
  return `<img class="ui-ic-img" src="${uiAssetUrl(file)}" alt="" onerror="this.style.display='none';this.nextElementSibling?.classList.remove('hidden')" /><span class="ic-fallback hidden">${fallback}</span>`;
}

function renderIconBadge(opts: IconBadgeOpts): string {
  const subHtml = opts.sub ? `<span class="ic-sub">${escapeHtml(opts.sub)}</span>` : '';
  return `<button type="button" class="ic-badge tone-${opts.tone}" data-tip-title="${escapeHtml(opts.title)}" data-tip-body="${escapeHtml(opts.body)}">${renderIconMedia(opts.file, opts.fallback)}${subHtml}</button>`;
}

function getModeIconOpts(sp: ReturnType<typeof getSpec>): IconBadgeOpts {
  if (sp.isGolemStage) {
    return {
      file: 'icon-mode-golem.webp',
      fallback: '🗿',
      tone: 'gold',
      title: '🗿 Ancient Golem',
      body: '50s, 5-lane all-out war · clear boulders · cracks ×1.35',
    };
  }
  if (sp.isSiege) {
    return {
      file: 'icon-mode-siege.webp',
      fallback: '🏰',
      tone: 'gold',
      title: '🏰 Castle Siege',
      body: 'Destroy the enemy castle to win · use the catapult & ram',
    };
  }
  if (sp.isRaid) {
    return {
      file: 'icon-mode-raid.webp',
      fallback: '👑',
      tone: 'purple',
      title: '👑 Colossus Raid',
      body: 'Slay the Colossus in time · A Triple Bomb · D Hero Shrine · weak ×1.5',
    };
  }
  if (sp.isHeroStage) {
    return {
      file: 'icon-mode-hero.webp',
      fallback: '🔱',
      tone: 'emerald',
      title: '🔱 Hero Arena',
      body: 'Summon heroes from 3 shrines (max 8) · beat the 5-boss rush',
    };
  }
  return {
    file: 'icon-swords.webp',
    fallback: '⚔️',
    tone: 'blue',
    title: '⚔️ Frontline',
    body: 'Hold off enemies and bosses until time runs out, then wipe them out',
  };
}

function buildStageIconBadges(stage: number, sp: ReturnType<typeof getSpec>, includeMode: boolean): string {
  const badges: string[] = [];
  if (includeMode) {
    badges.push(renderIconBadge(getModeIconOpts(sp)));
  }
  const gm = getStageGimmicks(stage);
  if (gm.cursedBanner) {
    badges.push(
      renderIconBadge({
        file: 'icon-gm-cursed.webp',
        fallback: '💀',
        tone: 'danger',
        title: '💀 Cursed Banner',
        body: 'Blocks a lane · purify it for a 4.5s x2 (moves if ignored)',
      }),
    );
  } else if (gm.movingBanner) {
    badges.push(
      renderIconBadge({
        file: 'icon-gm-moving.webp',
        fallback: '⚠️',
        tone: 'danger',
        title: `⚠️ Hazard Banner -${sp.minusBannerDmg}`,
        body: `Patrols the entrance · troops passing lose ${sp.minusBannerDmg} (aim around it)`,
      }),
    );
  }
  if (gm.goldGoblin) {
    badges.push(
      renderIconBadge({
        file: 'icon-gm-goblin.webp',
        fallback: '💰',
        tone: 'gold',
        title: '💰 Gold Goblin',
        body: 'Kill it to deploy a hero + 7s Gold Fever',
      }),
    );
  }
  if (gm.windZone) {
    badges.push(
      renderIconBadge({
        file: 'icon-gm-wind.webp',
        fallback: '🌪️',
        tone: 'blue',
        title: '🌪️ Wind Zone',
        body: 'Blue (+2 · HP +35% (min +2) · haste) / Red (÷2 · HP ÷2 · slow)',
      }),
    );
  }
  const muts = getStageMutators(stage);
  for (const mk of muts) {
    const md = MUTATOR_MAP[mk];
    if (!md) continue;
    badges.push(
      renderIconBadge({
        file: 'icon-gm-mutator.webp',
        fallback: '🌀',
        tone: 'purple',
        title: `🌀 ${md.name}`,
        body: md.desc,
      }),
    );
  }
  if (sp.twinBossPair) {
    const [b1, b2] = sp.twinBossPair;
    badges.push(
      renderIconBadge({
        file: 'icon-mode-raid.webp',
        fallback: '⚔️',
        tone: 'danger',
        sub: 'Twin',
        title: '⚔️ Twin Bosses',
        body: `${FINAL_BOSS_NAME[b1]} + ${FINAL_BOSS_NAME[b2]} attack together`,
      }),
    );
  }
  if (stage >= 30) {
    badges.push(
      renderIconBadge({
        fallback: '✨',
        tone: 'gold',
        sub: '4 cards',
        title: '✨ Card Synergy',
        body: 'Pick 4 tactic cards · match pairs to evolve them',
      }),
    );
  } else if (stage >= 10) {
    badges.push(
      renderIconBadge({
        fallback: '🃏',
        tone: 'gold',
        sub: '3 cards',
        title: '🃏 Tactic Cards',
        body: 'Pick 3 tactic cards during battle',
      }),
    );
  }
  return badges.join('');
}

let popHideTimer: number | null = null;
let popTouchStartMs = 0;
let popActiveTarget: HTMLElement | null = null;

function hideIconPopover(): void {
  if (popHideTimer !== null) {
    window.clearTimeout(popHideTimer);
    popHideTimer = null;
  }
  popActiveTarget = null;
  $id('iconPopover')?.classList.add('hidden');
}

function showIconPopover(el: HTMLElement): void {
  const pop = $id('iconPopover');
  const titleEl = $id('iconPopTitle');
  const bodyEl = $id('iconPopBody');
  const arrowEl = $id('iconPopArrow');
  const appEl = $id('app');
  if (!pop || !titleEl || !bodyEl || !arrowEl || !appEl) return;

  const title = el.dataset.tipTitle;
  const body = el.dataset.tipBody;
  if (!title) return;

  if (popHideTimer !== null) {
    window.clearTimeout(popHideTimer);
    popHideTimer = null;
  }
  popActiveTarget = el;
  titleEl.textContent = title;
  bodyEl.textContent = body ?? '';

  pop.classList.remove('hidden', 'is-below');
  pop.style.left = '0px';
  pop.style.top = '0px';

  const appRect = appEl.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  // #app may be CSS-scaled on desktop (--app-scale): convert screen px back to #app layout px.
  const k = appEl.offsetWidth > 0 ? appRect.width / appEl.offsetWidth : 1;
  const popW = pop.offsetWidth;
  const popH = pop.offsetHeight;
  const targetCx = (elRect.left - appRect.left + elRect.width * 0.5) / k;
  const targetTop = (elRect.top - appRect.top) / k;
  const targetBottom = (elRect.bottom - appRect.top) / k;

  let top = targetTop - popH - 8;
  let isBelow = false;
  if (top < 12) {
    top = targetBottom + 8;
    isBelow = true;
  }
  const minLeft = 10;
  const maxLeft = Math.max(minLeft, appEl.offsetWidth - popW - 10);
  const left = Math.max(minLeft, Math.min(maxLeft, targetCx - popW * 0.5));
  const arrowLeft = Math.max(14, Math.min(popW - 14, targetCx - left));

  pop.classList.toggle('is-below', isBelow);
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
  arrowEl.style.left = `${Math.round(arrowLeft)}px`;
}

function renderGemIcon(full: boolean, cls = 'gem-ic-img'): string {
  const file = full ? 'icon-gem-full.webp' : 'icon-gem-empty.webp';
  const fb = full ? '<span class="gem-fb hidden">💎</span>' : '<span class="gem-fb gem-fb-empty hidden">◇</span>';
  return `<img class="${cls}" src="${uiAssetUrl(file)}" alt="" onerror="this.style.display='none';this.nextElementSibling?.classList.remove('hidden')" />${fb}`;
}

async function refreshGlobalInfiniteGems(force = false, notifyChange = false): Promise<void> {
  if (!force && Date.now() - lastGlobalInfGemFetchAt < 20_000) return;
  lastGlobalInfGemFetchAt = Date.now();
  const remote = await fetchRemoteInfiniteGems();
  if (remote === null) return;
  const changed = remote !== globalInfiniteGems;
  globalInfiniteGems = remote;
  if (changed) {
    syncGemUI();
    syncDevUI();
    if (notifyChange) {
      showToast(remote ? '♾️ Infinite Power Gems event has started!' : '💎 The infinite Power Gems event has ended.');
    }
  } else {
    syncDevUI();
  }
}

/** Spend Royal Rubies for a full Power Gem refill. Returns true when it went through. */
function refillGemsWithRubies(): boolean {
  const st = syncPowerGems(S);
  if (st.changed) save();
  if (S.powerGems >= MAX_POWER_GEMS || S.rubies < SHOP_GEM_REFILL_RUBY) return false;
  S.rubies -= SHOP_GEM_REFILL_RUBY;
  refillPowerGemsFull(S);
  save();
  syncUI();
  sfx.goblinKill();
  showToast(`💎 Power Gems refilled! (${MAX_POWER_GEMS}/${MAX_POWER_GEMS}) · -${SHOP_GEM_REFILL_RUBY} Royal Rubies`);
  return true;
}

function renderGemModal(st: PowerGemSyncResult): void {
  if (globalInfiniteGems) {
    const slotsInf = $id('gemModalSlots');
    if (slotsInf) {
      const h: string[] = [];
      for (let i = 0; i < MAX_POWER_GEMS; i++) {
        h.push(`<div class="gem-slot is-full">${renderGemIcon(true, 'gem-ic-lg')}</div>`);
      }
      slotsInf.innerHTML = h.join('');
    }
    setText('gemModalTimer', '🎉 Event live! Infinite Power Gems for everyone');
    const adInf = $id('btnAdRefillGem') as HTMLButtonElement | null;
    if (adInf) {
      const lbl = adInf.firstElementChild as HTMLElement | null;
      if (lbl) lbl.textContent = '♾️ Infinite Power Gems event active';
      adInf.className = 'b-off gem-ad-btn';
      adInf.disabled = true;
    }
    $id('gemAdSoonTag')?.classList.add('hidden');
    return;
  }
  const slotsEl = $id('gemModalSlots');
  if (slotsEl) {
    const pct =
      st.gems >= MAX_POWER_GEMS
        ? 100
        : Math.max(0, Math.min(100, Math.round(((GEM_REFILL_MS - st.nextMs) / GEM_REFILL_MS) * 100)));
    const html: string[] = [];
    for (let i = 0; i < MAX_POWER_GEMS; i++) {
      const full = i < st.gems;
      const progHtml =
        !full && i === st.gems
          ? `<div class="gem-slot-prog"><div class="gem-slot-prog-fill" style="width:${pct}%"></div></div>`
          : '';
      html.push(
        `<div class="gem-slot ${full ? 'is-full' : 'is-empty'}">${renderGemIcon(full, 'gem-ic-lg')}${progHtml}</div>`,
      );
    }
    slotsEl.innerHTML = html.join('');
  }
  setText(
    'gemModalTimer',
    st.gems >= MAX_POWER_GEMS
      ? `✅ Power Gems full (${MAX_POWER_GEMS}/${MAX_POWER_GEMS})`
      : `⏱️ Next gem ${formatGemTimer(st.nextMs)} · Full ${formatGemTimer(st.fullMs)}`,
  );
  const adBtn = $id('btnAdRefillGem') as HTMLButtonElement | null;
  const soonTag = $id('gemAdSoonTag');
  if (adBtn) {
    const isFull = st.gems >= MAX_POWER_GEMS;
    const adOk = AD_REWARD_ENABLED && canShowRewarded();
    const labelSpan = adBtn.firstElementChild as HTMLElement | null;
    // Ads off (Basic Launch, no fill, AdBlock): the same button refills with Royal Rubies instead.
    const rubyOk = !isFull && !adOk && S.rubies >= SHOP_GEM_REFILL_RUBY;
    if (labelSpan) {
      if (isFull) labelSpan.textContent = '✅ Already full';
      else if (adOk) labelSpan.textContent = `📺 Watch ad to refill (${MAX_POWER_GEMS}/${MAX_POWER_GEMS})`;
      else if (rubyOk)
        labelSpan.innerHTML = `💎 Refill now (${MAX_POWER_GEMS}/${MAX_POWER_GEMS}) · ${RUBY_IC} ${SHOP_GEM_REFILL_RUBY}`;
      else
        labelSpan.innerHTML = `💎 Refill needs ${RUBY_IC} ${SHOP_GEM_REFILL_RUBY} Royal Rubies (you have ${S.rubies})`;
    }
    adBtn.className = adOk && !isFull ? 'b-emerald gem-ad-btn' : rubyOk ? 'b-red gem-ad-btn' : 'b-off gem-ad-btn';
    adBtn.disabled = isFull || (!adOk && !rubyOk);
  }
  if (soonTag) {
    soonTag.classList.add('hidden');
  }
}

function syncGemUI(notifyGain = false): void {
  const st = syncPowerGems(S);
  if (st.changed) save();
  if (notifyGain && st.gained > 0) {
    showToast(`💎 +${st.gained} Power Gem recharged! (${st.gems}/${MAX_POWER_GEMS})`);
  }

  const barEl = $id('gemBar');
  const iconsEl = $id('gemBarIcons');
  if (iconsEl) {
    let html = '';
    for (let i = 0; i < MAX_POWER_GEMS; i++) {
      html += renderGemIcon(globalInfiniteGems || i < st.gems, 'gem-ic-img');
    }
    const gkey = globalInfiniteGems ? 'inf' : String(st.gems);
    if (iconsEl.dataset.gems !== gkey) {
      iconsEl.dataset.gems = gkey;
      iconsEl.innerHTML = html;
    }
  }
  if (globalInfiniteGems) {
    setText('gemBarTimer', '♾️ ∞');
    setText('gemBarPlus', 'EVENT');
    barEl?.classList.remove('is-empty');
    barEl?.classList.add('is-infinite');
  } else {
    barEl?.classList.remove('is-infinite');
    setText('gemBarTimer', st.gems >= MAX_POWER_GEMS ? 'MAX' : formatGemTimer(st.nextMs));
    setText('gemBarPlus', st.gems <= 0 ? 'Refill' : '+');
    barEl?.classList.toggle('is-empty', st.gems <= 0);
  }

  const startBtn = $id('btnStartGame');
  if (startBtn) {
    if (!globalInfiniteGems && st.gems <= 0) {
      startBtn.textContent = `💎 No Power Gems (${formatGemTimer(st.nextMs)}) · Refill`;
      startBtn.className = 'b-red';
    } else {
      startBtn.textContent = '⚔️ BATTLE!';
      startBtn.className = 'b-gold';
    }
  }

  const resModal = $id('resultModal');
  if (resModal && !resModal.classList.contains('hidden') && !lastWin) {
    const resMain = $id('btnResMain');
    if (resMain) {
      if (!globalInfiniteGems && st.gems <= 0) {
        resMain.textContent = `💎 Refill Power Gems (${formatGemTimer(st.nextMs)})`;
        resMain.className = 'b-red';
      } else {
        resMain.textContent = '⚔️ RETRY';
        resMain.className = 'b-gold';
      }
    }
    const badge = $id('resGemBadge');
    if (badge && badge.classList.contains('is-loss') && st.gems >= 1 && (st.gained > 0 || badge.textContent?.includes(' 0/'))) {
      badge.textContent = `💎 Power Gem recovered (${st.gems}/${MAX_POWER_GEMS})`;
      badge.className = 'res-gem-badge is-safe';
    }
  }

  const gemModal = $id('gemModal');
  if (gemModal && !gemModal.classList.contains('hidden')) {
    renderGemModal(st);
  }
}

function syncUI(): void {
  syncGemUI();
  syncDailyUI();
  const sp = getSpec(S.stage, S.hard, S.upg.gold);
  const th = getThemeCopy(sp);
  setText('lobbyGold', formatGold(S.gold));
  setText('hudGold', formatGold(S.gold));
  setText('stStageNum', `STAGE ${S.stage}`);
  const stStarEl = $id('stStars');
  if (stStarEl) {
    const earned = S.stars[starKey(S.stage, S.hard)] ?? 0;
    stStarEl.textContent = renderStarsText(earned);
  }
  setText('stThemeName', th.name);
  const stripEl = $id('stIconStrip');
  if (stripEl) {
    stripEl.innerHTML = buildStageIconBadges(S.stage, sp, true);
  }
  const totalSt = String(totalStars(S));
  setText('statTotalStars', totalSt);
  setText('portalStars', totalSt);
  setText('homeLatestBadge', `STAGE ${S.unlocked}`);
  setText('homePlayLabel', `PLAY STAGE ${S.unlocked}`);
  syncRunnerButtons();
  const achBadgeEl = $id('achieveBadge');
  if (achBadgeEl) {
    const claimableCnt = countClaimableAchieves(S);
    achBadgeEl.textContent = claimableCnt > 99 ? '99+' : String(claimableCnt);
    achBadgeEl.classList.toggle('hidden', claimableCnt <= 0);
  }

  const btnStd = $id('btnDiffStd');
  const btnHard = $id('btnDiffHard');
  if (btnStd) btnStd.className = S.mode === 'std' ? 'b-blue' : 'b-off';
  if (btnHard) btnHard.className = S.mode === 'hard' ? 'b-red' : 'b-off';

  const muteIcon = S.muted ? '🔇' : '🔊';
  setText('btnLobbyMute', muteIcon);
  setText('btnHudMute', muteIcon);
  setText('btnRunnerMute', muteIcon);

  const btnPrev = $id('btnPrevStage');
  const btnNext = $id('btnNextStage');
  if (btnPrev) btnPrev.className = S.stage > 1 ? 'b-wood' : 'b-off';
  if (btnNext) btnNext.className = S.stage < S.unlocked ? 'b-wood' : 'b-off';

  const eqCan = CANNON_MAP[S.equippedCannon] ?? CANNON_MAP.royal;
  const canSt = getCannonStats(eqCan.id, S.cannonLv?.[eqCan.id] ?? 1);
  const marchPct = Math.round((getMarchMult(S.upg.march) - 1) * 100);
  const totalExtraPct = Math.round((getMultiChance(S.upg.multi) + canSt.bonusMulti) * 100);
  setText('statMarch', `+${marchPct}%`);
  const hpLvNow = getSoldierHp(S.soldierHpLv);
  setText(
    'statMulti',
    hpLvNow > 1 ? `+${totalExtraPct}% · HP${hpLvNow}` : `+${totalExtraPct}%`,
  );
  setText('statRope', (getRopeDmg(S.upg.rope) * canSt.propMult).toFixed(2));
  setText('statGold', `${Math.round(getGoldMult(S.upg.gold) * getMasteryMult(S, 'gold') * 100)}%`);

  (['march', 'multi', 'rope', 'gold'] as UpgradeKey[]).forEach((k) => {
    const lv = S.upg[k];
    const maxLv = UPG_MAX_LV[k];
    const isMax = lv >= maxLv;
    const lvEl = $id(`lv_${k}`);
    const btn = $id(`buy_${k}`);
    if (k === 'multi') {
      setText('title_multi', 'Multi-shot');
    }
    const cost = upgCost(S, k);
    if (lvEl) {
      lvEl.textContent = isMax ? `Lv.${lv} MAX` : maxLv < 99 ? `Lv.${lv}/${maxLv}` : `Lv.${lv}`;
      lvEl.style.color = isMax ? '#fde047' : '#93c5fd';
    }
    const step = getUpgStepAt(k, lv);
    let descMsg: string;
    if (isMax) {
      descMsg = 'Max level reached';
    } else if (k === 'march') {
      descMsg = `Troop speed +${(step * 100).toFixed(1)}% (diminishing · max Lv.${maxLv})`;
    } else if (k === 'multi') {
      const curPct = Math.round(getMultiChance(lv) * 100);
      const stepPct = Math.round(getMultiStepAt(lv) * 100);
      descMsg = `Multi-shot chance +${stepPct}% (now ${curPct}% · 100%+ = guaranteed 2 · max Lv.${maxLv})`;
    } else if (k === 'rope') {
      descMsg = `Damage to ropes, turrets, shrines & bombs +${(step * 100).toFixed(1)}%`;
    } else {
      descMsg = `Gold from kills +${(step * 100).toFixed(1)}%`;
    }
    setCard(`desc_${k}`, renderCard(basicStatView(k, lv), descMsg, k));
    if (btn) {
      btn.innerHTML = isMax ? 'MAX' : `${COIN_IC} ${formatGold(cost)}`;
      btn.className = !isMax && S.gold >= cost ? 'b-gold' : 'b-off';
    }
  });

  // Independent always-unlocked Soldier HP upgrade slot
  const hpMax = hpLvNow >= SOLDIER_HP_MAX_LV;
  const hpCost = soldierHpUpgCost(S);
  const hpLvEl = $id('lv_soldierHp');
  if (hpLvEl) {
    hpLvEl.textContent = hpMax ? `Lv.${hpLvNow} MAX` : `Lv.${hpLvNow}/${SOLDIER_HP_MAX_LV}`;
    hpLvEl.style.color = hpMax ? '#fde047' : '#93c5fd';
  }
  setCard(
    'desc_soldierHp',
    renderCard(
      soldierHpView(hpLvNow),
      hpMax
        ? `Base troop HP maxed (HP ${hpLvNow} · heavy troops HP ${hpLvNow * 2})`
        : `Base troop HP +1 (now HP ${hpLvNow} · heavy troops HP ${hpLvNow * 2})`,
      'soldierHp',
    ),
  );
  const hpBtn = $id('buy_soldierHp');
  if (hpBtn) {
    hpBtn.innerHTML = hpMax ? 'MAX' : `${COIN_IC} ${formatGold(hpCost)}`;
    hpBtn.className = !hpMax && S.gold >= hpCost ? 'b-gold' : 'b-off';
  }

  // 2nd Awakened Upgrades (unlocked at march MAX / multi MAX)
  const marchMax = S.upg.march >= UPG_MAX_LV.march;
  $id('row_chargeCrit')?.classList.toggle('hidden', !marchMax);
  if (marchMax) {
    const ccLv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(S.chargeCritLv || 0)));
    const ccMax = ccLv >= MAX_AWAKEN_UPG_LV;
    const ccCost = chargeCritCost(S);
    const ccLvEl = $id('lv_chargeCrit');
    if (ccLvEl) {
      ccLvEl.textContent = ccMax ? `Lv.${ccLv} MAX` : `Lv.${ccLv}/${MAX_AWAKEN_UPG_LV}`;
      ccLvEl.style.color = '#fde047';
    }
    setCard(
      'desc_chargeCrit',
      renderCard(
        chargeCritView(ccLv),
        `First-hit crit ${Math.round(getChargeCritChance(ccLv) * 100)}% (×1.8) · hero move/attack speed +${(getHeroAwakenBoost(ccLv) * 100).toFixed(1)}%`,
        'chargeCrit',
      ),
    );
    const ccBtn = $id('buy_chargeCrit');
    if (ccBtn) {
      ccBtn.innerHTML = ccMax ? 'MAX' : `${COIN_IC} ${formatGold(ccCost)}`;
      ccBtn.className = !ccMax && S.gold >= ccCost ? 'b-gold' : 'b-off';
    }
  }

  const multiMax = S.upg.multi >= UPG_MAX_LV.multi;
  $id('row_eliteGuard')?.classList.toggle('hidden', !multiMax);
  if (multiMax) {
    const egLv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(S.eliteGuardLv || 0)));
    const egMax = egLv >= MAX_AWAKEN_UPG_LV;
    const egCost = eliteGuardCost(S);
    const egLvEl = $id('lv_eliteGuard');
    if (egLvEl) {
      egLvEl.textContent = egMax ? `Lv.${egLv} MAX` : `Lv.${egLv}/${MAX_AWAKEN_UPG_LV}`;
      egLvEl.style.color = '#fde047';
    }
    setCard(
      'desc_eliteGuard',
      renderCard(
        eliteGuardView(egLv),
        `${Math.round(getEliteGuardChance(egLv) * 100)}% chance per shot to deploy a 2× HP, +15% speed elite`,
        'eliteGuard',
      ),
    );
    const egBtn = $id('buy_eliteGuard');
    if (egBtn) {
      egBtn.innerHTML = egMax ? 'MAX' : `${COIN_IC} ${formatGold(egCost)}`;
      egBtn.className = !egMax && S.gold >= egCost ? 'b-gold' : 'b-off';
    }
  }

  // 👑 Royal Mastery
  {
    const mUnlocked = isMasteryUnlocked(S);
    const promoted = mUnlocked && isAllBasicStatsMaxed(S);
    $id('masteryLockedCard')?.classList.toggle('hidden', mUnlocked);
    $id('masteryPanel')?.classList.toggle('hidden', !mUnlocked);
    $id('masterySection')?.classList.toggle('is-promoted-top', promoted);
    $id('masteryPromotedBadge')?.classList.toggle('hidden', !promoted);
    ([1, 5, 10] as const).forEach((m) => {
      const b = $id(`btnMasteryMult${m}`);
      if (b) b.className = masteryBuyMult === m ? 'b-gold mastery-mbtn' : 'b-off mastery-mbtn';
    });
    for (const k of MASTERY_KEYS) {
      const lv = Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(S.mastery?.[k] ?? 0)));
      const isMax = lv >= MASTERY_MAX_LV;
      setText(`lv_m_${k}`, isMax ? 'Lv.999 MAX' : `Lv.${lv}`);
      const bonusPct = (getMasteryBonus(k, lv) * 100).toFixed(1);
      const label = k === 'atk' ? 'All damage' : k === 'hp' ? 'Troop & hero toughness' : 'All Gold earned';
      const bulk = masteryBulkCost(lv, masteryBuyMult);
      const gainPct = ((getMasteryBonus(k, lv + bulk.steps) - getMasteryBonus(k, lv)) * 100).toFixed(1);
      const nextTxt = isMax
        ? ''
        : bulk.steps > 1
          ? ` (next +${bulk.steps} Lv: +${gainPct}%)`
          : ` (next +${(getMasteryNextStep(k, lv) * 100).toFixed(1)}%)`;
      setCard(`desc_m_${k}`, renderCard(masteryView(k, lv, bulk.steps), `${label} +${bonusPct}%${nextTxt}`, `m_${k}`));
      const btn = $id(`buy_m_${k}`);
      if (btn) {
        if (isMax) {
          btn.textContent = 'MAX';
          btn.dataset.html = '';
          btn.className = 'b-off';
        } else {
          const html =
            bulk.steps > 1
              ? `<span class="bulk-n">+${bulk.steps} Lv</span><span class="bulk-cost">${COIN_IC} ${formatGold(bulk.cost)}</span>`
              : `${COIN_IC} ${formatGold(bulk.cost)}`;
          if (btn.dataset.html !== html) {
            btn.dataset.html = html;
            btn.innerHTML = html;
          }
          btn.className = `${S.gold >= bulk.cost ? 'b-gold' : 'b-off'}${bulk.steps > 1 ? ' upg-buy-bulk' : ''}`;
        }
        btn.style.minWidth = '86px';
      }
    }
  }

  // Upgrade sub-tabs (Stat / Cannon / Hero / Skill)
  const bStat = $id('btnUpgTabStat');
  const bCan = $id('btnUpgTabCannon');
  const bHero = $id('btnUpgTabHero');
  const bSkill = $id('btnUpgTabSkill');
  if (bStat) bStat.className = upgSubTab === 'stat' ? 'b-gold' : 'b-off';
  if (bCan) bCan.className = upgSubTab === 'cannon' ? 'b-gold' : 'b-off';
  if (bHero) bHero.className = upgSubTab === 'hero' ? 'b-gold' : 'b-off';
  if (bSkill) bSkill.className = upgSubTab === 'skill' ? 'b-gold' : 'b-off';
  $id('upgPaneStat')?.classList.toggle('hidden', upgSubTab !== 'stat');
  $id('upgPaneCannon')?.classList.toggle('hidden', upgSubTab !== 'cannon');
  $id('upgPaneHero')?.classList.toggle('hidden', upgSubTab !== 'hero');
  $id('upgPaneSkill')?.classList.toggle('hidden', upgSubTab !== 'skill');

  // Cannon class shop, equip & upgrade
  setHtml('equippedCannonLbl', `${uiImg(CANNON_ART[eqCan.id], 'ui-ic')} ${eqCan.name} Lv.${S.cannonLv?.[eqCan.id] ?? 1}`);
  for (const cn of CANNONS) {
    const owned = S.cannons.includes(cn.id);
    const equipped = S.equippedCannon === cn.id;
    const lv = Math.max(1, Math.min(CANNON_MAX_LV, S.cannonLv?.[cn.id] ?? 1));
    const isMax = lv >= CANNON_MAX_LV;
    const lvEl = $id(`lvCannon_${cn.id}`);
    const descEl = $id(`descCannon_${cn.id}`);
    const stEl = $id(`stCannon_${cn.id}`);
    const btn = $id(`btnCannon_${cn.id}`);
    const upgBtn = $id(`upgCannon_${cn.id}`);
    if (lvEl) {
      lvEl.textContent = isMax ? `Lv.${lv} MAX` : `Lv.${lv}/${CANNON_MAX_LV}`;
      lvEl.style.color = isMax ? '#fde047' : '#93c5fd';
      lvEl.classList.toggle('hidden', !owned);
    }
    if (descEl) {
      const key = `cn_${cn.id}`;
      setCard(`descCannon_${cn.id}`, renderCard(cannonView(cn.id, owned ? lv : 1, owned), getCannonDesc(cn.id, owned ? lv : 1), key));
    }
    if (stEl) {
      if (equipped) {
        stEl.textContent = 'Equipped';
        stEl.style.color = '#fde047';
      } else if (owned) {
        stEl.textContent = 'Owned';
        stEl.style.color = '#86efac';
      } else {
        stEl.textContent = 'Locked';
        stEl.style.color = '#93c5fd';
      }
    }
    if (btn) {
      if (!owned) {
        btn.innerHTML = `${COIN_IC} ${formatGold(cn.cost)}`;
        btn.className = S.gold >= cn.cost ? 'b-gold' : 'b-off';
      } else if (equipped) {
        btn.textContent = 'Equipped';
        btn.className = 'b-blue';
      } else {
        btn.textContent = 'Equip';
        btn.className = 'b-wood';
      }
    }
    if (upgBtn) {
      if (owned) {
        const cCost = cannonUpgCost(S, cn.id);
        upgBtn.classList.remove('hidden');
        upgBtn.innerHTML = isMax ? 'MAX' : `Upgrade ${COIN_IC} ${formatGold(cCost)}`;
        upgBtn.className = !isMax && S.gold >= cCost ? 'b-gold' : 'b-off';
      } else {
        upgBtn.classList.add('hidden');
      }
    }
  }

  // Hero class shop, equip & upgrade
  const eqHeroDef = HERO_MAP[S.equippedHero ?? 'paladin'] ?? HERO_MAP.paladin;
  setHtml('equippedHeroLbl', `${uiImg(HERO_ART[eqHeroDef.id], 'ui-ic')} ${eqHeroDef.name} Lv.${S.heroLv?.[eqHeroDef.id] ?? 1}`);
  for (const hr of HEROES) {
    const owned = (S.heroes ?? ['paladin']).includes(hr.id);
    const equipped = (S.equippedHero ?? 'paladin') === hr.id;
    const lv = Math.max(1, Math.min(HERO_MAX_LV, S.heroLv?.[hr.id] ?? 1));
    const isMax = lv >= HERO_MAX_LV;
    const lvEl = $id(`lvHero_${hr.id}`);
    const descEl = $id(`descHero_${hr.id}`);
    const stEl = $id(`stHero_${hr.id}`);
    const btn = $id(`btnHero_${hr.id}`);
    const upgBtn = $id(`upgHero_${hr.id}`);
    if (lvEl) {
      lvEl.textContent = isMax ? `Lv.${lv} MAX` : `Lv.${lv}/${HERO_MAX_LV}`;
      lvEl.style.color = isMax ? '#fde047' : '#93c5fd';
      lvEl.classList.toggle('hidden', !owned);
    }
    if (descEl) {
      const key = `hr_${hr.id}`;
      setCard(`descHero_${hr.id}`, renderCard(heroView(hr.id, owned ? lv : 1, owned), getHeroDesc(hr.id, owned ? lv : 1), key));
    }
    if (stEl) {
      if (equipped) {
        stEl.textContent = 'Equipped';
        stEl.style.color = '#fde047';
      } else if (owned) {
        stEl.textContent = 'Owned';
        stEl.style.color = '#86efac';
      } else {
        stEl.textContent = 'Locked';
        stEl.style.color = '#93c5fd';
      }
    }
    if (btn) {
      if (!owned && hr.rubyCost) {
        btn.innerHTML = `${RUBY_IC} ${formatCompactNum(hr.rubyCost)}`;
        btn.className = S.rubies >= hr.rubyCost ? 'b-red' : 'b-off';
      } else if (!owned) {
        btn.innerHTML = `${COIN_IC} ${formatGold(hr.cost)}`;
        btn.className = S.gold >= hr.cost ? 'b-gold' : 'b-off';
      } else if (equipped) {
        btn.textContent = 'Equipped';
        btn.className = 'b-blue';
      } else {
        btn.textContent = 'Equip';
        btn.className = 'b-wood';
      }
    }
    if (upgBtn) {
      if (owned) {
        const hCost = heroUpgCost(S, hr.id);
        upgBtn.classList.remove('hidden');
        upgBtn.innerHTML = isMax ? 'MAX' : `Upgrade ${COIN_IC} ${formatGold(hCost)}`;
        upgBtn.className = !isMax && S.gold >= hCost ? 'b-gold' : 'b-off';
      } else {
        upgBtn.classList.add('hidden');
      }
    }
  }

  // Equipped skill slots & shop items
  setText('skillSlotCount', String(S.equippedSkills.length));
  for (let i = 0; i < 2; i++) {
    const eqId = S.equippedSkills[i];
    if (eqId) {
      const evo = Boolean(S.skillEvo?.[eqId]);
      const ico = uiIconHtml(evo ? EVO_ICON_FILE[eqId] : SKILL_ICON_FILE[eqId]);
      const sh = evo ? SKILL_EVO_META[eqId].short : SKILL_MAP[eqId].short;
      setHtml(`skillSlot${i}`, `${i + 1}: ${ico} ${sh}`);
    } else {
      setText(`skillSlot${i}`, `${i + 1}: Empty`);
    }
  }
  for (const sk of SKILLS) {
    const owned = S.skills.includes(sk.id);
    const lv = Math.max(1, Math.min(SKILL_MAX_LV, S.skillLv[sk.id] || 1));
    const isMax = lv >= SKILL_MAX_LV;
    const evo = Boolean(S.skillEvo?.[sk.id]);
    const evoMeta = SKILL_EVO_META[sk.id];
    const eqIdx = S.equippedSkills.indexOf(sk.id);
    const lvEl = $id(`lvSkill_${sk.id}`);
    const descEl = $id(`descSkill_${sk.id}`);
    const evoDescEl = $id(`evoDescSkill_${sk.id}`);
    const stEl = $id(`stSkill_${sk.id}`);
    const btn = $id(`btnSkill_${sk.id}`);
    const upgBtn = $id(`upgSkill_${sk.id}`);
    if (lvEl) {
      lvEl.textContent = evo ? '✨ Evolved' : isMax ? `Lv.${lv} MAX` : `Lv.${lv}/${SKILL_MAX_LV}`;
      lvEl.style.color = evo || isMax ? '#fde047' : '#93c5fd';
      lvEl.classList.toggle('hidden', !owned);
    }
    if (descEl) {
      const key = `sk_${sk.id}`;
      setCard(`descSkill_${sk.id}`, renderCard(skillView(sk.id, owned ? lv : 1, owned, evo), `${getSkillDesc(sk.id, owned ? lv : 1)}${owned && (isMax || evo) ? ` · ${evoMeta.name}: ${evoMeta.desc}` : ''}`, key));
      const icEl = $id(`icSkill_${sk.id}`) as HTMLImageElement | null;
      if (icEl) icEl.src = `${UI_ICON_BASE}assets/ui/${evo ? EVO_ICON_FILE[sk.id] : SKILL_ICON_FILE[sk.id]}`;
    }
    if (evoDescEl) {
      if (owned && (isMax || evo)) {
        const evoIc = uiIconHtml(EVO_ICON_FILE[sk.id], 'ui-ic evo-ic');
        evoDescEl.innerHTML = evo
          ? `${evoIc} ${evoMeta.name}`
          : `${evoIc} Lv.10 evolution: ${evoMeta.name}`;
        evoDescEl.title = evoMeta.desc;
        evoDescEl.classList.remove('hidden');
      } else {
        evoDescEl.classList.add('hidden');
      }
    }
    if (stEl) {
      if (eqIdx !== -1) {
        stEl.textContent = `Slot ${eqIdx + 1} equipped`;
        stEl.style.color = '#fde047';
      } else if (owned) {
        stEl.textContent = 'Owned';
        stEl.style.color = '#86efac';
      } else {
        stEl.textContent = 'Locked';
        stEl.style.color = '#93c5fd';
      }
    }
    if (btn) {
      if (!owned) {
        btn.innerHTML = `${COIN_IC} ${formatGold(sk.cost)}`;
        btn.className = S.gold >= sk.cost ? 'b-gold' : 'b-off';
      } else if (eqIdx !== -1) {
        btn.textContent = 'Unequip';
        btn.className = 'b-blue';
      } else {
        btn.textContent = S.equippedSkills.length >= 2 ? 'Swap slot' : 'Equip';
        btn.className = 'b-wood';
      }
    }
    if (upgBtn) {
      if (!owned) {
        upgBtn.className = 'b-off hidden';
      } else if (evo) {
        upgBtn.textContent = 'Evolved';
        upgBtn.className = 'b-off';
      } else if (isMax) {
        const eCost = SKILL_EVO_COST[sk.id];
        upgBtn.innerHTML = `✨ Evolve ${COIN_IC} ${formatGold(eCost)}`;
        upgBtn.className = S.gold >= eCost ? 'b-evo' : 'b-off';
      } else {
        const uCost = skillUpgCost(S, sk.id);
        upgBtn.innerHTML = `Upgrade ${COIN_IC} ${formatGold(uCost)}`;
        upgBtn.className = S.gold >= uCost ? 'b-gold' : 'b-off';
      }
    }
  }
}

function showHud(hud: HudSnapshot): void {
  const stChip = $id('hudStage');
  if (hud.isTimedBoss) {
    const remSec = Math.max(0, Math.ceil(hud.duration - hud.timeSec));
    if (stChip) {
      stChip.textContent = `ST ${hud.stage} · ⏰ ${remSec}s`;
      stChip.className = remSec <= 10 ? 'chip b-red' : 'chip b-gold';
    }
  } else if (stChip) {
    stChip.textContent = `ST ${hud.stage}`;
    stChip.className = 'chip b-gold';
  }
  setText('hudGold', formatGold(S.gold));
  const fuseTrack = $id('fuseTrack');
  const fuseRope = $id('fuseRope');
  if (fuseTrack && fuseRope) {
    let remPct = 100;
    let isUrgent = false;
    if (hud.castleMaxHp && hud.castleMaxHp > 0) {
      remPct = Math.max(0, Math.min(100, ((hud.castleHp ?? 0) / hud.castleMaxHp) * 100));
      isUrgent = remPct <= 20;
    } else {
      const remSec = Math.max(0, hud.duration - hud.timeSec);
      remPct = Math.max(0, Math.min(100, (remSec / Math.max(1, hud.duration)) * 100));
      isUrgent = remSec <= 10;
    }
    fuseTrack.classList.toggle('urgent', isUrgent);
    fuseRope.style.width = `${remPct.toFixed(1)}%`;
  }
  syncSkillDock(hud.skills);
}

function resetHudCards(): void {
  const el = $id('hudCards');
  if (el) {
    el.innerHTML = '';
    el.classList.add('hidden');
  }
}

function renderHudMutatorChips(muts: MutatorKey[]): void {
  const el = $id('hudCards');
  if (!el) return;
  el.querySelectorAll('.hcard-chip.is-mutator').forEach((n) => n.remove());
  for (let i = muts.length - 1; i >= 0; i--) {
    const md = MUTATOR_MAP[muts[i]];
    if (!md) continue;
    const chip = document.createElement('span');
    chip.className = 'hcard-chip is-mutator';
    chip.textContent = md.short;
    el.prepend(chip);
  }
  el.classList.toggle('hidden', el.children.length === 0);
}

let pendingSynergyChips: SynergyDef[] = [];

function appendHudCardChip(card: TacticalCardDef): void {
  const el = $id('hudCards');
  if (!el) return;
  const chip = document.createElement('span');
  chip.className = 'hcard-chip';
  chip.dataset.cardId = card.id;
  chip.innerHTML = `${cardArtHtml(card.art, 'hcard-ic')}<span>${escapeHtml(card.name)}</span>`;
  el.appendChild(chip);
  el.classList.remove('hidden');
}

function promoteHudSynergyChip(syn: SynergyDef): void {
  const el = $id('hudCards');
  if (!el) return;
  for (const cid of syn.pair) {
    const mat = el.querySelector<HTMLElement>(`.hcard-chip[data-card-id="${cid}"]`);
    if (mat) mat.remove();
  }
  const chip = document.createElement('span');
  chip.className = 'hcard-chip is-synergy';
  chip.innerHTML = `${cardArtHtml(syn.art, 'hcard-ic')}<span>${escapeHtml(syn.name)}</span>`;
  el.appendChild(chip);
  el.classList.remove('hidden');
}

function showCardModal(cards: TacticalCardDef[], synergyHints?: Partial<Record<CardKey, SynergyDef>>): void {
  for (let i = 0; i < 3; i++) {
    const btn = $id(`tCard${i}`);
    const c = cards[i];
    if (!btn) continue;
    if (!c) {
      btn.classList.add('hidden');
      continue;
    }
    const syn = synergyHints?.[c.id];
    btn.className = syn ? `tcard tc-${c.tone} tcard-syn` : `tcard tc-${c.tone}`;
    const synBadge = syn
      ? `<div class="tcard-syn-badge">${cardArtHtml(syn.art, 'tcard-syn-ic')}<span>Synergy → ${escapeHtml(syn.name)}</span></div>`
      : '';
    const view = tacticView(c.id);
    const chips = view.chips.length || view.badges.length ? renderChips(view) : '';
    btn.innerHTML = `<span class="tcard-ico">${cardArtHtml(c.art, 'tcard-art')}</span><div class="tcard-body"><div class="tcard-head"><span>${escapeHtml(c.name)}</span><span class="tcard-tag">${c.tag}</span></div>${chips}<div class="tcard-desc">${escapeHtml(view.note)}</div>${synBadge}</div>`;
  }
  $id('game-root')?.classList.add('locked');
  $id('cardModal')?.classList.remove('hidden');
}

function pickCardSlot(slotIdx: number): void {
  pendingSynergyChips = [];
  const picked = battleScene.applyCard(slotIdx);
  $id('cardModal')?.classList.add('hidden');
  $id('game-root')?.classList.remove('locked');
  if (picked) appendHudCardChip(picked);
  for (const syn of pendingSynergyChips) promoteHudSynergyChip(syn);
  pendingSynergyChips = [];
}

function showBriefModal(info: BriefingInfo): void {
  hideIconPopover();
  if (info.stage === 1 && !S.tutDone && !info.hasCards) {
    // First-ever ST 1: drop straight into battle; the non-blocking tutorial overlay explains controls.
    battleScene.confirmBriefing();
    return;
  }
  const sp = getSpec(info.stage, info.hard, S.upg.gold);
  const th = getThemeCopy(sp);
  const modeTag = info.hard ? '🔥 Hardcore' : 'Normal';
  setText('briefTitle', `STAGE ${info.stage} (${modeTag}) · ${th.name}`);
  const modeOpts = getModeIconOpts(sp);
  const modeIcEl = $id('briefModeIcon');
  if (modeIcEl) {
    modeIcEl.innerHTML = renderIconMedia(modeOpts.file, modeOpts.fallback);
  }
  setText(
    'briefGoal',
    info.isGolemStage
      ? `Defeat the Ancient Golem (HP ${formatCompactNum(info.golemBossHp ?? sp.golemBossHp)}) within ${info.duration}s!`
      : info.isHeroStage
        ? `Hold the wall for ${info.duration}s with your 3-shrine heroes · beat 5 bosses!`
        : info.isRaid
          ? `Slay the Abyss Colossus (HP ${formatCompactNum(info.raidBossHp ?? sp.raidBossHp)}) within ${info.duration}s!`
          : info.isSiege
            ? `Destroy the enemy castle (HP ${formatCompactNum(info.castleMaxHp)}) to win!`
            : `Survive ${info.duration}s of waves, then wipe out the rest!`,
  );
  setText(
    'briefStar',
    info.hard
      ? info.isGolemStage
        ? '★★ Clear · ★★★ 8s+ left / no leaks (2× rewards)'
        : info.isHeroStage
          ? '★★ Clear · ★★★ no wall leaks (2× rewards)'
          : info.isRaid
            ? '★★ Clear · ★★★ 8s+ left / no leaks (2× rewards)'
            : '★★ Clear · ★★★ no choke leaks (2× rewards)'
      : '★ Normal clear · Hardcore ★★~★★★',
  );
  const iconHtml = buildStageIconBadges(info.stage, sp, false);
  const iconRowEl = $id('briefIconRow');
  const iconWrapEl = $id('briefIconWrap');
  const cardBadgeEl = $id('briefCardBadge');
  const showSt10 = info.hasCards && info.stage === 10;
  const showSt30 = Boolean(info.hasSynergy) && info.stage === 30;
  if (cardBadgeEl) {
    cardBadgeEl.textContent = showSt30 ? '🔥 NEW! Stage 30 · Synergy evolutions' : '🎉 NEW! Stage 10 unlocked';
    cardBadgeEl.classList.toggle('hidden', !(showSt10 || showSt30));
  }
  if (iconRowEl) {
    iconRowEl.innerHTML = iconHtml || renderIconBadge(modeOpts);
  }
  if (iconWrapEl) {
    iconWrapEl.classList.remove('hidden');
  }
  setText('btnBriefGo', info.hasCards ? '🃏 PICK A CARD & DEPLOY' : '⚔️ DEPLOY!');
  $id('game-root')?.classList.add('locked');
  $id('briefModal')?.classList.remove('hidden');
}

const DAILY_DOUBLE_GOLD_MAX = 5;
let lastWinGoldTotal = 0;
let lastWinDoubled = false;
let adDoubleGoldBusy = false;

function syncDoubleGoldBtn(): void {
  const btn = $id('btnResDoubleGold') as HTMLButtonElement | null;
  if (!btn) return;
  if (lastWinDoubled) {
    btn.classList.remove('hidden');
    btn.className = 'b-off';
    btn.disabled = true;
    btn.textContent = '✅ 2× Gold claimed!';
    return;
  }
  const canShow =
    lastWin && lastWinGoldTotal > 0 && S.dailyDoubleGoldCnt < DAILY_DOUBLE_GOLD_MAX && canShowRewarded();
  btn.className = canShow ? 'b-gold' : 'b-gold hidden';
  btn.disabled = !canShow;
  if (canShow) {
    btn.innerHTML = `📺 Watch ad: +${formatGold(lastWinGoldTotal)} ${COIN_IC} (${DAILY_DOUBLE_GOLD_MAX - S.dailyDoubleGoldCnt}/${DAILY_DOUBLE_GOLD_MAX} today)`;
  }
}

const REVIVE_WINDOW_MS = 5000;
let reviveTimer: number | null = null;
let reviveRemainMs = 0;
let reviveAdBusy = false;

function stopReviveTimer(): void {
  if (reviveTimer !== null) {
    window.clearInterval(reviveTimer);
    reviveTimer = null;
  }
}

function renderReviveCountdown(): void {
  setText('reviveCount', `${Math.max(0, Math.ceil(reviveRemainMs / 1000))}s`);
  const bar = $id('reviveBar');
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, (reviveRemainMs / REVIVE_WINDOW_MS) * 100)).toFixed(1)}%`;
}

function startReviveTimer(): void {
  stopReviveTimer();
  reviveTimer = window.setInterval(() => {
    reviveRemainMs -= 100;
    renderReviveCountdown();
    if (reviveRemainMs <= 0) {
      stopReviveTimer();
      actions.declineRevive();
    }
  }, 100);
}

// CrazyGames ad rules: an out-of-lives ad must not be offered on every death, and between two stages
// either a midgame ad or a rewarded "keep playing" offer may appear, never both.
const REVIVE_OFFER_GAP_MS = 3 * 60_000;
let lastReviveOfferAt = 0;
let reviveOfferedThisBattle = false;

function canOfferRevive(): boolean {
  if (isDevAdSim()) return true;
  if (!canShowRewarded()) return false;
  return Date.now() - lastReviveOfferAt >= REVIVE_OFFER_GAP_MS;
}

// The revive modal serves both the battle and the Bonus Run; this points at whichever asked.
let reviveHost: { apply: () => void; decline: () => void } = {
  apply: () => battleScene.applyRevive(),
  decline: () => battleScene.declineRevive(),
};

function showReviveOffer(info: ReviveOfferInfo): void {
  reviveHost = { apply: () => battleScene.applyRevive(), decline: () => battleScene.declineRevive() };
  if (!canOfferRevive()) {
    // No offer this time: end the battle as a normal defeat (deferred out of the scene callback).
    window.setTimeout(() => battleScene.declineRevive(), 0);
    return;
  }
  lastReviveOfferAt = Date.now();
  reviveOfferedThisBattle = true;
  hideIconPopover();
  $id('pauseModal')?.classList.add('hidden');
  setText(
    'reviveMsg',
    info.reason === 'timeout'
      ? '⏰ Time up! Revive for +15s · hero backup · skill CDs reset'
      : '🏰 The line broke! Revive to clear the front · 3.5s freeze · hero backup · skill CDs reset',
  );
  setText('reviveTitle', info.reason === 'timeout' ? '⏰ Time up — revive?' : '💥 The line has fallen — revive?');
  reviveRemainMs = REVIVE_WINDOW_MS;
  reviveAdBusy = false;
  renderReviveCountdown();
  $id('reviveModal')?.classList.remove('hidden');
  startReviveTimer();
}

function handleFinish(res: BattleResult): void {
  stopReviveTimer();
  $id('reviveModal')?.classList.add('hidden');
  hideBanner();
  dismissTutorial();
  $id('pauseModal')?.classList.add('hidden');
  $id('gimmickModal')?.classList.add('hidden');
  $id('briefModal')?.classList.add('hidden');
  $id('cardModal')?.classList.add('hidden');
  $id('achieveModal')?.classList.add('hidden');
  $id('codexModal')?.classList.add('hidden');
  $id('gemModal')?.classList.add('hidden');
  $id('skillDock')?.classList.add('hidden');
  resetHudCards();
  lastWin = res.win;
  $id('game-root')?.classList.add('locked');
  sfx.setBgmDucked(false);
  sfx.setBgmTrack('lobby');

  S.gemPending = false;
  S.gemPendingAt = 0;
  syncPowerGems(S);
  const beginnerSaved = !res.win && !globalInfiniteGems && isBeginnerProtected(S.stage);
  if (!res.win && !globalInfiniteGems && !beginnerSaved) {
    consumePowerGem(S);
  }
  let cBonus = 0;
  let gainedRuby = 0;
  const prevUnlocked = S.unlocked;
  if (res.win) {
    cBonus = Math.round((45 + S.stage * 25) * (S.hard ? 2.0 : 1) * getMasteryMult(S, 'gold'));
    if (S.stage >= S.unlocked) S.unlocked = S.stage + 1;
    const sk = starKey(S.stage, S.hard);
    const prevStars = Math.min(3, S.stars[sk] ?? 0);
    S.stars[sk] = Math.max(S.stars[sk] ?? 0, res.stars);
    const deltaStars = Math.max(0, Math.min(3, S.stars[sk]) - prevStars);
    gainedRuby = deltaStars * 10;
    S.rubies += gainedRuby;
    // Bonus Run ticket on the first clear of every 9th stage.
    if (isRunnerTicketStage(S.stage) && prevUnlocked <= S.stage && !S.runnerTickets.includes(S.stage)) {
      S.runnerTickets.push(S.stage);
      runnerTicketJustEarned = true;
    }
    // happytime is kept for rare milestones only (CrazyGames: use it sparingly, not on every clear).
    if (!S.hard && S.stage % 10 === 0 && prevUnlocked <= S.stage) cgHappytime();
    // First clear of stage 1: walk the player through the Forge and on to stage 2.
    if (!S.hard && S.stage === 1 && prevUnlocked <= 1 && !S.forgeTutDone) forgeCoachPending = true;
  }
  recordBattleDailyProgress(S, res.win, res.kills, res.bossKills ?? 0);

  if (!isDevSandbox()) {
    if (!S.stats) {
      S.stats = { totalKills: 0, bossKills: 0, siegeClears: 0, raidClears: 0, heroClears: 0 };
    }
    S.stats.totalKills += Math.max(0, Math.floor(res.kills || 0));
    S.stats.bossKills += Math.max(0, Math.floor(res.bossKills || 0));
    if (res.win) {
      if (res.isSiege) S.stats.siegeClears++;
      if (res.isRaid || res.isGolemStage) S.stats.raidClears++;
      if (res.isHeroStage) S.stats.heroClears++;
    }
  }

  S.gold += res.unpaidGold + cBonus;
  save();
  if (res.win && prevUnlocked < 26 && S.unlocked >= 26) {
    showToast('👑 Gate 25 conquered! [👑 Royal Dominion] endless upgrades unlocked in the Forge!');
  }
  void submitScore(S.unlocked, totalStars(S), 0);
  syncUI();

  $id('hudBar')?.classList.add('hidden');
  const resStarsEl = $id('resStars');
  setText(
    'resSign',
    res.win
      ? res.isGolemStage
        ? '🗿 GOLEM DEFEATED!'
        : res.isHeroStage
          ? '🔱 ARENA VICTORY!'
          : res.isRaid
            ? '👁️ COLOSSUS SLAIN!'
            : res.isSiege
              ? '🏰 CASTLE TAKEN!'
              : '🏆 VICTORY!'
      : res.raidTimeout
        ? '⏰ TIME UP!'
        : '💀 DEFEAT',
  );
  if (resStarsEl) {
    resStarsEl.textContent = res.win ? renderStarsText(res.stars) : '☆☆☆';
    resStarsEl.style.fontSize = '24px';
  }
  const starMsg =
    res.stars === 3
      ? res.isGolemStage
        ? 'Hardcore with 8s+ left / no leaks! (★★★)'
        : res.isHeroStage
          ? 'Hardcore with no wall leaks! (★★★)'
          : res.isRaid
            ? 'Hardcore speed kill / no leaks! (★★★)'
            : 'Hardcore flawless choke defense! (★★★)'
      : res.stars === 2
        ? 'Hardcore cleared! (★★☆)'
        : 'Normal clear · try Hardcore for ★★~★★★! (★☆☆)';
  setText(
    'resSub',
    res.win
      ? res.isGolemStage
        ? `The Ancient Golem has fallen! · ${starMsg}`
        : res.isHeroStage
          ? `Your heroes held the wall! · ${starMsg}`
          : res.isRaid
            ? `The Abyss Colossus has been slain! · ${starMsg}`
            : res.isSiege
              ? `The enemy castle has crumbled! · ${starMsg}`
              : `STAGE ${S.stage} cleared · ${starMsg}`
      : res.raidTimeout
        ? res.isGolemStage
          ? 'Clear the rubble fast and focus fire during cracks (×1.35)!'
          : 'Focus fire when the Colossus is weak (×1.5) and try again!'
        : res.isHeroStage
          ? 'Summon heroes from the 3 shrines quickly to hold the wall!'
          : 'Guard the open lanes, use multipliers and props, and try again!',
  );
  const resGemBadge = $id('resGemBadge');
  if (resGemBadge) {
    if (globalInfiniteGems) {
      resGemBadge.textContent = '♾️ Event · Infinite Power Gems';
      resGemBadge.className = 'res-gem-badge is-safe';
    } else if (res.win) {
      resGemBadge.textContent = `💎 Victory · Power Gem kept (${S.powerGems}/${MAX_POWER_GEMS})`;
      resGemBadge.className = 'res-gem-badge is-safe';
    } else if (beginnerSaved) {
      resGemBadge.textContent = `🛡️ Beginner Protection · No gem lost (${S.powerGems}/${MAX_POWER_GEMS})`;
      resGemBadge.className = 'res-gem-badge is-safe is-beginner';
    } else {
      resGemBadge.textContent = `💎 Power Gems -1 · ${S.powerGems}/${MAX_POWER_GEMS} left`;
      resGemBadge.className = 'res-gem-badge is-loss';
    }
  }
  const resMainBtn = $id('btnResMain');
  if (resMainBtn) {
    resMainBtn.className = 'b-gold';
    resMainBtn.textContent = res.win ? 'NEXT STAGE ▶' : '⚔️ RETRY';
  }

  setText('rcTime', `${res.timeSec.toFixed(1)}s`);
  setText('rcKills', `${res.kills.toLocaleString()}`);
  setText('rcKillGold', `+${formatGold(res.killGold)}`);
  setText('rcClearGold', `+${formatGold(cBonus)}`);
  setHtml('rcTotal', `+${formatGold(res.killGold + cBonus)} ${COIN_IC}`);
  setHtml('rcRuby', `+${formatCompactNum(gainedRuby)} ${RUBY_IC}`);
  $id('rcRubyRow')?.classList.toggle('hidden', gainedRuby <= 0);
  if (syncDailyReset(S)) save();
  lastWinGoldTotal = res.win ? Math.max(0, Math.round(res.killGold + cBonus)) : 0;
  lastWinDoubled = false;
  adDoubleGoldBusy = false;
  syncDoubleGoldBtn();
  syncRunnerButtons();
  $id('resultModal')?.classList.remove('hidden');
  syncGemUI();
  if (forgeCoachPending) {
    forgeCoachPending = false;
    window.setTimeout(startForgeCoach, 700);
  }
  if (runnerTicketJustEarned) {
    runnerTicketJustEarned = false;
    showToast('🎯 Bonus Run unlocked! One cannon shot, one soldier, one road.');
  }
}

const battleScene = new BattleScene({
  getSave: () => S,
  onGoldEarned: (delta: number) => {
    S.gold += delta;
  },
  onHud: showHud,
  onFinish: handleFinish,
  onBanner: showBanner,
  onCardOffer: showCardModal,
  onSynergy: (syn: SynergyDef) => {
    pendingSynergyChips.push(syn);
  },
  onMutatorsChange: renderHudMutatorChips,
  onBriefing: showBriefModal,
  onReviveOffer: showReviveOffer,
  onGemPendingArm: () => {
    if (!globalInfiniteGems && !S.gemPending && !isBeginnerProtected(S.stage)) {
      S.gemPending = true;
      S.gemPendingAt = Date.now();
      save();
    }
  },
  onPlayerMove: () => {
    if (tutActive) {
      if (tutTimer !== null) window.clearTimeout(tutTimer);
      tutTimer = window.setTimeout(dismissTutorial, 1200);
    }
  },
});

const runnerScene = new RunnerScene({
  getSave: () => S,
  onFinish: handleRunnerFinish,
  onReviveOffer: showRunnerReviveOffer,
  onBanner: showBanner,
});

const phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  width: W,
  height: H,
  backgroundColor: '#141c2b',
  render: {
    antialias: true,
    roundPixels: true,
    powerPreference: 'high-performance',
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [battleScene, runnerScene],
});

// ───────────────────────── Bonus Run (runner event) ─────────────────────────
let runnerActive = false;
let runnerTicketJustEarned = false;
let runnerAdPaused = false;
/** Where the run was started from: the result modal of a battle (with its win flag) or the lobby. */
let runnerFrom: { kind: 'result'; wasWin: boolean } | { kind: 'home' } = { kind: 'home' };

function syncRunnerButtons(): void {
  const n = S.runnerTickets?.length ?? 0;
  const label = n > 1 ? `🎯 BONUS RUN ▶ (${n})` : '🎯 BONUS RUN ▶';
  const resBtn = $id('btnResRunner');
  if (resBtn) {
    resBtn.classList.toggle('hidden', n <= 0);
    resBtn.textContent = label;
  }
  $id('btnHomeRunner')?.classList.toggle('hidden', n <= 0);
  setText('homeRunnerCnt', String(n));
  const again = $id('btnRunnerAgain');
  if (again) {
    again.classList.toggle('hidden', n <= 0);
    again.textContent = n > 1 ? `🎯 ANOTHER BONUS RUN ▶ (${n})` : '🎯 ANOTHER BONUS RUN ▶';
  }
}

/** One ticket for players who already passed a 9th stage before the Bonus Run existed. */
function grantRunnerRetro(): boolean {
  if (S.runnerRetroDone) return false;
  S.runnerRetroDone = true;
  const st = latestPassedTicketStage(S.unlocked);
  if (st > 0 && S.runnerTickets.length === 0) S.runnerTickets.push(st);
  return true;
}

function startRunner(): void {
  if (runnerActive) return;
  const tickets = S.runnerTickets ?? [];
  if (tickets.length === 0) {
    syncRunnerButtons();
    return;
  }
  if (!sceneReady) return;
  // Highest ticket first: its enemies follow that stage's numbers.
  const stage = Math.max(...tickets);
  S.runnerTickets = tickets.filter((t) => t !== stage);
  save();
  if (isVisible('resultModal')) runnerFrom = { kind: 'result', wasWin: lastWin };
  else if (isVisible('runnerResultModal')) {
    // "Another run" keeps the original origin.
  } else runnerFrom = { kind: 'home' };
  runnerActive = true;
  runnerAdPaused = false;
  clearTimers();
  hideBanner();
  hideIconPopover();
  for (const id of [
    'resultModal',
    'runnerResultModal',
    'runnerPauseModal',
    'mainShell',
    'gimmickModal',
    'leaderboardModal',
    'achieveModal',
    'codexModal',
    'gemModal',
    'pauseModal',
    'briefModal',
    'cardModal',
    'hudBar',
    'skillDock',
    'tutOverlay',
  ]) {
    $id(id)?.classList.add('hidden');
  }
  $id('game-root')?.classList.remove('locked');
  $id('runnerHud')?.classList.remove('hidden');
  setText('btnRunnerPause', '⏸️');
  if (phaserGame.scene.isActive('BattleScene')) phaserGame.scene.sleep('BattleScene');
  // start() also restarts the scene when "Another run" is pressed on its result screen.
  phaserGame.scene.start('RunnerScene', { stage });
  syncUI();
}

/** Stop the runner scene and bring the battle scene back (as the lobby demo). */
function endRunnerScene(): void {
  runnerActive = false;
  runnerAdPaused = false;
  $id('runnerHud')?.classList.add('hidden');
  $id('runnerPauseModal')?.classList.add('hidden');
  $id('runnerResultModal')?.classList.add('hidden');
  if (phaserGame.scene.isActive('RunnerScene') || phaserGame.scene.isSleeping('RunnerScene')) {
    phaserGame.scene.stop('RunnerScene');
  }
  if (phaserGame.scene.isSleeping('BattleScene')) phaserGame.scene.wake('BattleScene');
  battleScene.startDemo(S.stage);
}

function showRunnerReviveOffer(): void {
  reviveHost = { apply: () => runnerScene.applyRevive(), decline: () => runnerScene.declineRevive() };
  if (!canOfferRevive()) {
    window.setTimeout(() => runnerScene.declineRevive(), 0);
    return;
  }
  lastReviveOfferAt = Date.now();
  reviveOfferedThisBattle = true;
  hideIconPopover();
  $id('runnerPauseModal')?.classList.add('hidden');
  setText('reviveTitle', '💥 Your army was wiped out — revive?');
  setText('reviveMsg', '🎯 Revive with 40% of your biggest army (at least 10) · the next enemy squad is cleared');
  reviveRemainMs = REVIVE_WINDOW_MS;
  reviveAdBusy = false;
  renderReviveCountdown();
  $id('reviveModal')?.classList.remove('hidden');
  startReviveTimer();
}

function handleRunnerFinish(res: RunnerResult): void {
  stopReviveTimer();
  $id('reviveModal')?.classList.add('hidden');
  $id('runnerPauseModal')?.classList.add('hidden');
  $id('runnerHud')?.classList.add('hidden');
  $id('game-root')?.classList.add('locked');
  hideBanner();
  sfx.setBgmDucked(false);
  sfx.setBgmTrack('lobby');
  S.rubies += res.rubies;
  S.gold += res.gold;
  save();
  syncUI();
  const gm = res.gimmick ? GIMMICKS[res.gimmick] : null;
  setText('rrSign', res.win ? '🎯 BONUS RUN CLEAR!' : res.quit ? '🏳️ RUN ABANDONED' : '💀 ARMY LOST');
  setText(
    'rrSub',
    `${gm ? `${gm.icon} ${gm.name}` : 'No gimmick'} · ${res.roadName} · Stage ${res.stage} road${res.win ? '' : ' · consolation reward'}`,
  );
  setText('rrArmy', res.win ? `${res.army.toLocaleString()} vs 🏰 ${res.guards}` : `— vs 🏰 ${res.guards}`);
  setText('rrPeak', res.peak.toLocaleString());
  setText('rrMult', res.win ? `×${res.mult.toFixed(2)}` : '—');
  setHtml('rrRuby', `+${formatCompactNum(res.rubies)} ${RUBY_IC}`);
  setHtml('rrGold', `+${formatGold(res.gold)} ${COIN_IC}`);
  const main = $id('btnRunnerMain');
  if (main) {
    main.textContent =
      runnerFrom.kind === 'result' ? (runnerFrom.wasWin ? 'NEXT STAGE ▶' : '⚔️ RETRY') : `PLAY STAGE ${S.unlocked} ▶`;
  }
  syncRunnerButtons();
  $id('runnerResultModal')?.classList.remove('hidden');
}

function runnerSetPaused(p: boolean): void {
  if (!runnerActive) return;
  runnerScene.setPaused(p);
  const paused = runnerScene.isPaused();
  setText('btnRunnerPause', paused ? '▶️' : '⏸️');
  $id('runnerPauseModal')?.classList.toggle('hidden', !paused);
}

function buyKey(k: UpgradeKey): void {
  if (S.upg[k] >= UPG_MAX_LV[k]) return;
  const cost = upgCost(S, k);
  if (S.gold >= cost) {
    S.gold -= cost;
    S.upg[k]++;
    disarmUpgradeReset();
    save();
    syncUI();
    if (k === 'march' && S.upg.march >= UPG_MAX_LV.march) {
      showToast('🔓 New upgrade unlocked: [⚔️ Charge Crit]!');
    } else if (k === 'multi' && S.upg.multi >= UPG_MAX_LV.multi) {
      showToast('🔓 New upgrade unlocked: [👑 Elite Guard Call]!');
    }
  }
}

function buyChargeCrit(): void {
  if (S.upg.march < UPG_MAX_LV.march) return;
  const lv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(S.chargeCritLv || 0)));
  if (lv >= MAX_AWAKEN_UPG_LV) return;
  const cost = chargeCritCost(S);
  if (S.gold >= cost) {
    S.gold -= cost;
    S.chargeCritLv = lv + 1;
    disarmUpgradeReset();
    save();
    syncUI();
  }
}

function buyEliteGuard(): void {
  if (S.upg.multi < UPG_MAX_LV.multi) return;
  const lv = Math.max(0, Math.min(MAX_AWAKEN_UPG_LV, Math.floor(S.eliteGuardLv || 0)));
  if (lv >= MAX_AWAKEN_UPG_LV) return;
  const cost = eliteGuardCost(S);
  if (S.gold >= cost) {
    S.gold -= cost;
    S.eliteGuardLv = lv + 1;
    disarmUpgradeReset();
    save();
    syncUI();
  }
}

function buySoldierHp(): void {
  const hpLv = getSoldierHp(S.soldierHpLv);
  if (hpLv >= SOLDIER_HP_MAX_LV) return;
  const hpCost = soldierHpUpgCost(S);
  if (S.gold >= hpCost) {
    S.gold -= hpCost;
    S.soldierHpLv = hpLv + 1;
    disarmUpgradeReset();
    save();
    syncUI();
  }
}

function handleCannonAction(id: CannonKey): void {
  const def = CANNON_MAP[id];
  if (!S.cannons.includes(id)) {
    if (S.gold < def.cost) return;
    S.gold -= def.cost;
    S.cannons.push(id);
    S.equippedCannon = id;
    disarmUpgradeReset();
  } else {
    S.equippedCannon = id;
  }
  save();
  battleScene.startDemo(S.stage);
  syncUI();
}

function upgradeCannon(id: CannonKey): void {
  if (!S.cannons.includes(id)) return;
  const lv = Math.max(1, Math.min(CANNON_MAX_LV, S.cannonLv?.[id] ?? 1));
  if (lv >= CANNON_MAX_LV) return;
  const cost = cannonUpgCost(S, id);
  if (S.gold < cost) return;
  S.gold -= cost;
  if (!S.cannonLv) S.cannonLv = { royal: 1, frost: 1, siege: 1 };
  S.cannonLv[id] = lv + 1;
  disarmUpgradeReset();
  save();
  syncUI();
}

function handleHeroAction(id: HeroKey): void {
  const def = HERO_MAP[id];
  if (!S.heroes) S.heroes = ['paladin'];
  if (!S.heroes.includes(id) && def.rubyCost) {
    if (!unlockRubyHero(id as 'bannerman' | 'lancer')) {
      showToast(`Not enough Royal Rubies (${formatCompactNum(S.rubies)}/${formatCompactNum(def.rubyCost)}) · opening the Royal Shop`);
      openShopModal('special');
    }
    return;
  }
  if (!S.heroes.includes(id)) {
    if (S.gold < def.cost) return;
    S.gold -= def.cost;
    S.heroes.push(id);
    S.equippedHero = id;
    disarmUpgradeReset();
  } else {
    S.equippedHero = id;
  }
  save();
  syncUI();
}

function unlockRubyHero(id: 'bannerman' | 'lancer'): boolean {
  if (!S.heroes) S.heroes = ['paladin'];
  if (S.heroes.includes(id)) return true;
  const cost = id === 'bannerman' ? BANNERMAN_RUBY_COST : LANCER_RUBY_COST;
  if (S.rubies < cost) return false;
  S.rubies -= cost;
  S.heroes.push(id);
  S.equippedHero = id;
  disarmUpgradeReset();
  save();
  syncUI();
  sfx.goblinKill();
  const def = HERO_MAP[id];
  showToast(`${def.icon} ${def.name} unlocked forever and equipped!`);
  return true;
}

function upgradeHero(id: HeroKey): void {
  if (!S.heroes || !S.heroes.includes(id)) return;
  const lv = Math.max(1, Math.min(HERO_MAX_LV, S.heroLv?.[id] ?? 1));
  if (lv >= HERO_MAX_LV) return;
  const cost = heroUpgCost(S, id);
  if (S.gold < cost) return;
  S.gold -= cost;
  if (!S.heroLv) S.heroLv = { paladin: 1, archmage: 1, bannerman: 1, lancer: 1 };
  S.heroLv[id] = lv + 1;
  disarmUpgradeReset();
  save();
  syncUI();
}

function handleSkillAction(id: SkillKey): void {
  const def = SKILL_MAP[id];
  if (!S.skills.includes(id)) {
    if (S.gold < def.cost) return;
    S.gold -= def.cost;
    S.skills.push(id);
    if (S.equippedSkills.length < 2) {
      S.equippedSkills.push(id);
    }
    disarmUpgradeReset();
    save();
    syncUI();
    return;
  }
  const idx = S.equippedSkills.indexOf(id);
  if (idx !== -1) {
    S.equippedSkills.splice(idx, 1);
  } else {
    if (S.equippedSkills.length >= 2) {
      S.equippedSkills.shift();
    }
    S.equippedSkills.push(id);
  }
  save();
  syncUI();
}

function buyMastery(k: MasteryKey): void {
  if (!isMasteryUnlocked(S)) return;
  const cur = Math.max(0, Math.min(MASTERY_MAX_LV, Math.floor(S.mastery?.[k] ?? 0)));
  const bulk = masteryBulkCost(cur, masteryBuyMult);
  if (bulk.steps <= 0 || S.gold < bulk.cost) return;
  S.gold -= bulk.cost;
  if (!S.mastery) S.mastery = { atk: 0, hp: 0, gold: 0 };
  S.mastery[k] = cur + bulk.steps;
  disarmUpgradeReset();
  save();
  syncUI();
}

function upgradeSkill(id: SkillKey): void {
  if (!S.skills.includes(id)) return;
  const curLv = Math.max(1, Math.floor(S.skillLv[id] || 1));
  if (curLv >= SKILL_MAX_LV) {
    if (!S.skillEvo) S.skillEvo = { poison: false, freeze: false, snipe: false, meteor: false };
    if (S.skillEvo[id]) return;
    const eCost = SKILL_EVO_COST[id];
    if (S.gold < eCost) return;
    S.gold -= eCost;
    S.skillEvo[id] = true;
    disarmUpgradeReset();
    save();
    syncUI();
    sfx.goblinKill();
    showToast(`✨ [${SKILL_EVO_META[id].name}] evolution complete!`);
    return;
  }
  const cost = skillUpgCost(S, id);
  if (S.gold < cost) return;
  S.gold -= cost;
  S.skillLv[id] = Math.min(SKILL_MAX_LV, curLv + 1);
  disarmUpgradeReset();
  save();
  syncUI();
}

const base = import.meta.env.BASE_URL;
const homeAssets: [string, string][] = [
  ['homeBgImg', `${base}assets/maps/home-bg.webp`],
  ['homeLogoImg', `${base}assets/ui/home-logo-en.webp`],
  ['icSwords', `${base}assets/ui/icon-swords.webp`],
  ['icForge', `${base}assets/ui/icon-forge.webp`],
  ['icAchieve', `${base}assets/ui/icon-achieve.webp`],
  ['icCodex', `${base}assets/ui/icon-codex.webp`],
  ['icShop', `${base}assets/ui/icon-shop.webp`],
];
for (const [id, src] of homeAssets) {
  const img = $id(id) as HTMLImageElement | null;
  if (!img) continue;
  img.onerror = () => {
    img.style.display = 'none';
    if (id === 'icCodex') $id('icCodexFallback')?.classList.remove('hidden');
    if (id === 'icShop') $id('icShopFallback')?.classList.remove('hidden');
  };
  img.src = src;
}

let dailyTab: 'checkin' | 'quest' = 'checkin';
let dailyCheckinBusy = false;
let dailyHomeNotified = false;

function syncDailyUI(): void {
  if (syncDailyReset(S)) save();
  setText('lobbyRubies', formatCompactNum(S.rubies));
  const cnt = countDailyUnclaimed(S);
  const badge = $id('dailyBadge');
  if (badge) {
    badge.textContent = String(cnt);
    badge.classList.toggle('hidden', cnt <= 0);
    badge.classList.toggle('is-pulse', cnt > 0);
  }
  if (cnt <= 0) $id('dailyBtn')?.classList.remove('is-pulse');
  if (!$id('dailyModal')?.classList.contains('hidden')) renderDailyModal();
  if (!$id('shopModal')?.classList.contains('hidden')) renderShopModal();
}

function maybeNotifyDailyOnHome(): void {
  if (dailyHomeNotified) return;
  if (syncDailyReset(S)) save();
  if (!getCheckinState(S).canClaim) return;
  dailyHomeNotified = true;
  $id('dailyBtn')?.classList.add('is-pulse');
  showToast('Your daily reward is ready! Tap [Daily] at the top.');
}

function renderDailyModal(): void {
  const isCk = dailyTab === 'checkin';
  const tabCk = $id('btnDailyTabCheckin');
  const tabQ = $id('btnDailyTabQuest');
  if (tabCk) tabCk.className = isCk ? 'b-gold' : 'b-off';
  if (tabQ) tabQ.className = isCk ? 'b-off' : 'b-gold';
  $id('dailyCheckinPane')?.classList.toggle('hidden', !isCk);
  $id('dailyQuestPane')?.classList.toggle('hidden', isCk);

  const st = getCheckinState(S);
  const grid = $id('dailyCheckinGrid');
  if (grid) {
    grid.innerHTML = CHECKIN_REWARDS.map((rw, i) => {
      const claimed = i < st.claimedCount;
      const active = st.canClaim && i === st.activeDayIdx;
      const cls = ['daily-ck-cell', i === 6 ? 'is-day7' : '', claimed ? 'is-claimed' : '', active ? 'is-active' : '']
        .filter(Boolean)
        .join(' ');
      const title = i === 6 ? '👑 DAY 7 · Grand Prize' : `DAY ${i + 1}`;
      return `<div class="${cls}"><div class="daily-ck-day">${title}</div><div class="daily-ck-ruby">${RUBY_IC} ${rw.rubies}</div><div>${COIN_IC} ${formatCompactNum(getCheckinGold(S, i))}</div></div>`;
    }).join('');
  }
  const info = $id('dailyCheckinInfo');
  if (info) {
    if (st.canClaim) {
      const rw = CHECKIN_REWARDS[st.activeDayIdx];
      info.innerHTML = `Today's reward (DAY ${st.activeDayIdx + 1}): ${RUBY_IC} ${rw.rubies} + ${COIN_IC} ${formatCompactNum(getCheckinGold(S, st.activeDayIdx))}`;
    } else {
      info.textContent = `✅ Checked in today (${st.claimedCount}/7) · come back tomorrow!`;
    }
  }
  const b1 = $id('btnCheckin1x') as HTMLButtonElement | null;
  const b2 = $id('btnCheckin2x') as HTMLButtonElement | null;
  const lock = !st.canClaim || dailyCheckinBusy;
  const adOk2x = AD_REWARD_ENABLED && canShowRewarded();
  if (b1) {
    b1.disabled = lock;
    // With no 2x ad button, Claim is the only action: full width and gold.
    b1.className = adOk2x ? 'b-wood' : lock ? 'b-off' : 'b-gold';
  }
  if (b2) {
    b2.disabled = lock || !adOk2x;
    b2.classList.toggle('hidden', !adOk2x);
  }
  $id('btnCheckin1x')?.parentElement?.classList.toggle('is-single', !adOk2x);

  const list = $id('dailyQuestList');
  if (list) {
    const dq = S.dailyQuests;
    list.innerHTML = DAILY_QUESTS.map((q, i) => {
      const cur = Math.min(q.target, dq[q.key]);
      const done = isQuestDone(S, i);
      const claimed = dq.claimed[i];
      const pct = Math.round((cur / q.target) * 100);
      const cls = ['daily-q-row', claimed ? 'is-claimed' : done ? 'is-claimable' : ''].filter(Boolean).join(' ');
      const btn = claimed
        ? '<button type="button" class="b-off" disabled>✔ Done</button>'
        : `<button type="button" class="${done ? 'b-gold' : 'b-off'}" data-daily-quest="${i}"${done ? '' : ' disabled'}>Claim</button>`;
      return `<div class="${cls}"><span style="font-size:18px">${q.icon}</span><div class="daily-q-main"><div>${q.name} · ${cur.toLocaleString()}/${q.target.toLocaleString()}</div><div class="daily-q-track"><div class="daily-q-fill" style="width:${pct}%"></div></div><div class="daily-q-reward">${RUBY_IC} ${q.rubies} + ${COIN_IC} ${formatCompactNum(getDailyRewardGold(S, q.goldMult))}</div></div>${btn}</div>`;
    }).join('');
  }
  const box = $id('dailyBonusCard');
  if (box) {
    const doneCnt = DAILY_QUESTS.filter((_, i) => S.dailyQuests.claimed[i] || isQuestDone(S, i)).length;
    const claimed = S.dailyQuests.bonusClaimed;
    const can = canClaimDailyBonus(S);
    box.className = ['daily-bonus', claimed ? 'is-claimed' : can ? 'is-claimable' : ''].filter(Boolean).join(' ');
    const btn = claimed
      ? '<button type="button" class="b-off" disabled>✔ Done</button>'
      : `<button type="button" class="${can ? 'b-gold' : 'b-off'}" data-daily-bonus="1"${can ? '' : ' disabled'}>Open</button>`;
    box.innerHTML = `<span style="font-size:20px">🎁</span><div class="daily-q-main"><div>Completion chest · ${doneCnt}/3</div><div class="daily-q-reward">${RUBY_IC} ${DAILY_BONUS_BOX.rubies} + ${COIN_IC} ${formatCompactNum(getDailyRewardGold(S, DAILY_BONUS_BOX.goldMult))}</div></div>${btn}`;
  }
}

function openDailyModal(): void {
  if (syncDailyReset(S)) save();
  dailyTab = getCheckinState(S).canClaim || countDailyUnclaimed(S) <= 0 ? 'checkin' : 'quest';
  $id('dailyBtn')?.classList.remove('is-pulse');
  renderDailyModal();
  $id('dailyModal')?.classList.remove('hidden');
}

function doClaimCheckin(mult: 1 | 2): void {
  const r = claimCheckin(S, mult);
  if (!r.ok) {
    renderDailyModal();
    return;
  }
  save();
  syncUI();
  sfx.goblinKill();
  showToast(`DAY ${r.day} check-in${mult === 2 ? ' (2×)' : ''}! +${formatCompactNum(r.rubies)} Royal Rubies · +${formatCompactNum(r.gold)} Gold`);
}

type ShopTab = 'cos' | 'special' | 'supply';
let shopTab: ShopTab = 'cos';
let shopRubyAdBusy = false;

function hexCol(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

function openShopModal(tab: ShopTab = 'cos'): void {
  if (syncDailyReset(S)) save();
  shopTab = tab;
  disarmUpgradeReset();
  hideIconPopover();
  $id('dailyModal')?.classList.add('hidden');
  renderShopModal();
  $id('shopModal')?.classList.remove('hidden');
}

function shopItemRow(
  kind: 'cannon' | 'soldier' | 'frame',
  id: string,
  name: string,
  cost: number,
  sub: string,
  swatch: string,
  owned: boolean,
  equipped: boolean,
): string {
  const btn = equipped
    ? '<button type="button" class="b-blue" disabled>Equipped</button>'
    : owned
      ? `<button type="button" class="b-wood" data-shop-equip="${kind}:${id}">Equip</button>`
      : `<button type="button" class="${S.rubies >= cost ? 'b-red' : 'b-off'}" data-shop-buy="${kind}:${id}">${RUBY_IC} ${cost}</button>`;
  const art =
    kind === 'frame' ? `ui/frame-${id}.webp` : kind === 'cannon' ? 'props/cannon-royal.webp' : 'units/blue-royal.webp';
  const prev = `<span class="shop-prev shop-prev-${kind}" style="--sw:${swatch}">${uiImg(art, 'shop-prev-img')}</span>`;
  const label = name.replace(/^[^A-Za-z0-9]+\s*/, '');
  return `<div class="shop-item${equipped ? ' is-equipped' : ''}">${prev}<div class="shop-item-main"><div>${label}</div><div class="shop-item-sub">${sub}</div></div>${btn}</div>`;
}

function renderShopModal(): void {
  setText('shopRubies', formatCompactNum(S.rubies));
  const tabs: [string, ShopTab][] = [
    ['btnShopTabCos', 'cos'],
    ['btnShopTabSpecial', 'special'],
    ['btnShopTabSupply', 'supply'],
  ];
  for (const [elId, t] of tabs) {
    const el = $id(elId);
    if (el) el.className = shopTab === t ? 'b-gold' : 'b-off';
  }
  const body = $id('shopBody');
  if (!body) return;
  if (shopTab === 'cos') {
    const resetBtn = (kind: string, isDefault: boolean): string =>
      isDefault ? '' : `<button type="button" class="b-wood" data-shop-equip="${kind}:default">Default</button>`;
    body.innerHTML = `
      <div class="shop-sec-title"><span>${uiImg('props/cannon-royal.webp', 'ui-ic')} Cannon Skins</span>${resetBtn('cannon', S.equippedCannonSkin === 'default')}</div>
      ${CANNON_SKINS.map((d) =>
        shopItemRow('cannon', d.id, d.name, d.cost, 'Cannon tint + muzzle ring color', d.ring, S.ownedCannonSkins.includes(d.id), S.equippedCannonSkin === d.id),
      ).join('')}
      <div class="shop-sec-title"><span>${uiImg('units/blue-royal.webp', 'ui-ic')} Army Themes</span>${resetBtn('soldier', S.equippedSoldierTheme === 'default')}</div>
      ${SOLDIER_THEMES.map((d) =>
        shopItemRow('soldier', d.id, d.name, d.cost, 'Troop color (battle buff colors take priority)', hexCol(d.tint), S.ownedSoldierThemes.includes(d.id), S.equippedSoldierTheme === d.id),
      ).join('')}
      <div class="shop-sec-title"><span>${uiImg('ui/frame-royal_gold.webp', 'ui-ic')} Frames · Titles</span>${resetBtn('frame', S.equippedFrame === 'default')}</div>
      ${PROFILE_FRAMES.map((d) =>
        shopItemRow('frame', d.id, d.name, d.cost, `Title “${d.title}” · shown on your Codex profile`, 'transparent', S.ownedFrames.includes(d.id), S.equippedFrame === d.id),
      ).join('')}
    `;
  } else if (shopTab === 'special') {
    const heroCard = (id: 'lancer' | 'bannerman', cost: number, label: string): string => {
      const def = HERO_MAP[id];
      const owned = (S.heroes ?? []).includes(id);
      const btn = owned
        ? '<button type="button" class="b-off" disabled>✅ Owned · equip & upgrade in the Forge</button>'
        : `<button type="button" class="${S.rubies >= cost ? 'b-red' : 'b-off'}" data-shop-hero="${id}">${RUBY_IC} ${cost} · Unlock</button>`;
      return `
      <div class="shop-item shop-special">
        <div class="shop-special-icon">${uiImg(HERO_ART[id], 'shop-hero-art')}</div>
        <div style="font-size:14px;font-weight:900">${def.name} · ${label}</div>
        ${renderChips(heroView(id, 1, false))}
        <div class="shop-item-sub">Gold upgrades Lv.1–10 · kept after upgrade resets</div>
        ${btn}
      </div>`;
    };
    body.innerHTML = heroCard('lancer', LANCER_RUBY_COST, 'Boss & elite breaker') + heroCard('bannerman', BANNERMAN_RUBY_COST, 'Army cloning · prop synergy');
  } else {
    const used = Math.min(SHOP_FREE_RUBY_DAILY_MAX, S.dailyRubyAdCnt);
    const adOk = AD_REWARD_ENABLED && canShowRewarded();
    const adLeft = used < SHOP_FREE_RUBY_DAILY_MAX && adOk;
    const gemFull = S.powerGems >= MAX_POWER_GEMS;
    const canGem = !gemFull && S.rubies >= SHOP_GEM_REFILL_RUBY;
    // The free-ruby ad row is left out entirely while ads can't be served (Basic Launch, AdBlock).
    const adRow = !adOk
      ? ''
      : `
      <div class="shop-item">${uiImg('ui/icon-ad.webp', 'shop-sup-ic')}<div class="shop-item-main"><div>Free Royal Rubies (+${SHOP_FREE_RUBY_AMT} ${RUBY_IC} · ${used}/${SHOP_FREE_RUBY_DAILY_MAX} today)</div><div class="shop-item-sub">Granted right after the ad · resets daily at midnight</div></div><button type="button" class="${adLeft && !shopRubyAdBusy ? 'b-gold' : 'b-off'}" data-shop-ruby-ad="1"${adLeft && !shopRubyAdBusy ? '' : ' disabled'}>${adLeft ? `${uiImg('ui/icon-ad.webp', 'ui-ic')} Get` : adOk ? 'Used up' : 'Ads unavailable'}</button></div>`;
    body.innerHTML = `${adRow}
      <div class="shop-item">${uiImg('ui/icon-gem-full.webp', 'shop-sup-ic')}<div class="shop-item-main"><div>Instant Power Gem refill (${S.powerGems}/${MAX_POWER_GEMS})</div><div class="shop-item-sub">${SHOP_GEM_REFILL_RUBY} Royal Rubies → ${MAX_POWER_GEMS}/${MAX_POWER_GEMS} instantly</div></div><button type="button" class="${canGem ? 'b-red' : 'b-off'}" data-shop-gem="1"${canGem ? '' : ' disabled'}>${gemFull ? 'Full' : `${RUBY_IC} ${SHOP_GEM_REFILL_RUBY}`}</button></div>
    `;
  }
}

function handleShopClick(btn: HTMLButtonElement): void {
  if (btn.disabled) return;
  const buy = btn.dataset.shopBuy;
  const equip = btn.dataset.shopEquip;
  if (buy || equip) {
    const [kind, id] = (buy ?? equip ?? '').split(':');
    if (kind === 'cannon') {
      const def = CANNON_SKINS.find((d) => d.id === id);
      const cid = (def ? def.id : 'default') as CannonSkinId;
      if (buy) {
        if (!def || S.ownedCannonSkins.includes(cid)) return;
        if (S.rubies < def.cost) return void showToast('Not enough Royal Rubies!');
        S.rubies -= def.cost;
        S.ownedCannonSkins.push(cid);
      }
      if (!S.ownedCannonSkins.includes(cid)) return;
      S.equippedCannonSkin = cid;
    } else if (kind === 'soldier') {
      const def = SOLDIER_THEMES.find((d) => d.id === id);
      const sid = (def ? def.id : 'default') as SoldierThemeId;
      if (buy) {
        if (!def || S.ownedSoldierThemes.includes(sid)) return;
        if (S.rubies < def.cost) return void showToast('Not enough Royal Rubies!');
        S.rubies -= def.cost;
        S.ownedSoldierThemes.push(sid);
      }
      if (!S.ownedSoldierThemes.includes(sid)) return;
      S.equippedSoldierTheme = sid;
    } else if (kind === 'frame') {
      const def = PROFILE_FRAMES.find((d) => d.id === id);
      const fid = (def ? def.id : 'default') as ProfileFrameId;
      if (buy) {
        if (!def || S.ownedFrames.includes(fid)) return;
        if (S.rubies < def.cost) return void showToast('Not enough Royal Rubies!');
        S.rubies -= def.cost;
        S.ownedFrames.push(fid);
      }
      if (!S.ownedFrames.includes(fid)) return;
      S.equippedFrame = fid;
    } else {
      return;
    }
    save();
    syncUI();
    if (buy) {
      sfx.goblinKill();
      showToast('🎨 Cosmetic purchased & equipped!');
    }
    renderShopModal();
    return;
  }
  const heroId = btn.dataset.shopHero;
  if (heroId === 'lancer' || heroId === 'bannerman') {
    if (!unlockRubyHero(heroId)) showToast('Not enough Royal Rubies!');
    renderShopModal();
    return;
  }
  if (btn.dataset.shopRubyAd) {
    if (shopRubyAdBusy) return;
    if (syncDailyReset(S)) save();
    if (S.dailyRubyAdCnt >= SHOP_FREE_RUBY_DAILY_MAX) return renderShopModal();
    shopRubyAdBusy = true;
    renderShopModal();
    void requestRewardedAd('shop_ruby', isDevAdSim()).then((res) => {
      shopRubyAdBusy = false;
      if (res.rewarded) {
        syncDailyReset(S);
        if (S.dailyRubyAdCnt < SHOP_FREE_RUBY_DAILY_MAX) {
          S.dailyRubyAdCnt++;
          S.rubies += SHOP_FREE_RUBY_AMT;
          save();
          syncUI();
          sfx.goblinKill();
          showToast(`📺 Free Royal Rubies +${SHOP_FREE_RUBY_AMT} (${S.dailyRubyAdCnt}/${SHOP_FREE_RUBY_DAILY_MAX})`);
        }
      }
      renderShopModal();
    });
    return;
  }
  if (btn.dataset.shopGem) {
    refillGemsWithRubies();
    renderShopModal();
  }
}

let toastTimer: number | null = null;
function showToast(msg: string): void {
  const el = $id('uiToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.add('hidden');
    toastTimer = null;
  }, 2200);
}

function showPortal(): void {
  hideIconPopover();
  sfx.setBgmDucked(false);
  sfx.setBgmTrack('lobby');
  resetArm = false;
  setText('btnReset', RESET_BTN_LABEL);
  $id('screenMainHome')?.classList.remove('hidden');
  $id('screenHome')?.classList.add('hidden');
  $id('screenUpgrade')?.classList.add('hidden');
  $id('bottomDock')?.classList.add('hidden');
  $id('mainShell')?.classList.add('in-portal');
  setText('homeLatestBadge', `STAGE ${S.unlocked}`);
  setText('homePlayLabel', `PLAY STAGE ${S.unlocked}`);
  syncUI();
  if (bootDone) maybeNotifyDailyOnHome();
}

function showStageSelect(jumpLatest = false): void {
  hideIconPopover();
  sfx.setBgmDucked(false);
  sfx.setBgmTrack('lobby');
  resetArm = false;
  setText('btnReset', RESET_BTN_LABEL);
  if (jumpLatest) {
    S.stage = S.unlocked;
    save();
    battleScene.startDemo(S.stage);
  }
  $id('screenMainHome')?.classList.add('hidden');
  $id('screenUpgrade')?.classList.add('hidden');
  $id('screenHome')?.classList.remove('hidden');
  $id('bottomDock')?.classList.remove('hidden');
  $id('mainShell')?.classList.remove('in-portal');
  const bP = $id('btnTabPortal');
  const bH = $id('btnTabHome');
  const bU = $id('btnTabUpg');
  if (bP) bP.className = 'b-wood';
  if (bH) bH.className = 'b-gold';
  if (bU) bU.className = 'b-off';
  syncUI();
}

function showUpgrade(): void {
  hideIconPopover();
  sfx.setBgmDucked(false);
  sfx.setBgmTrack('lobby');
  resetArm = false;
  setText('btnReset', RESET_BTN_LABEL);
  $id('screenMainHome')?.classList.add('hidden');
  $id('screenHome')?.classList.add('hidden');
  $id('screenUpgrade')?.classList.remove('hidden');
  $id('bottomDock')?.classList.remove('hidden');
  $id('mainShell')?.classList.remove('in-portal');
  const bP = $id('btnTabPortal');
  const bH = $id('btnTabHome');
  const bU = $id('btnTabUpg');
  if (bP) bP.className = 'b-wood';
  if (bH) bH.className = 'b-off';
  if (bU) bU.className = 'b-gold';
  syncUI();
}

type GimmickTipKey =
  | 'moving'
  | 'cursed'
  | 'goblin'
  | 'wind'
  | 'mutator'
  | 'raid'
  | 'heroStage'
  | 'golemStage'
  | 'bomber'
  | 'werewolf';
const HIDE_GIMMICK_KEY = 'cannon_rush_hidden_gimmicks_v1';
let memHiddenGimmicks: GimmickTipKey[] = [];
let pendingGimmickKeys: GimmickTipKey[] = [];

function loadHiddenGimmicks(): Set<GimmickTipKey> {
  try {
    const raw = storeGet(HIDE_GIMMICK_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        const valid = arr.filter(
          (k): k is GimmickTipKey =>
            k === 'moving' ||
            k === 'cursed' ||
            k === 'goblin' ||
            k === 'wind' ||
            k === 'mutator' ||
            k === 'raid' ||
            k === 'heroStage' ||
            k === 'golemStage' ||
            k === 'bomber' ||
            k === 'werewolf',
        );
        memHiddenGimmicks = valid;
        return new Set(valid);
      }
    }
  } catch {
    // fallback to memory
  }
  return new Set(memHiddenGimmicks);
}

function saveHiddenGimmicks(set: Set<GimmickTipKey>): void {
  memHiddenGimmicks = Array.from(set);
  try {
    storeSet(HIDE_GIMMICK_KEY, JSON.stringify(memHiddenGimmicks));
  } catch {
    // ignore storage errors
  }
}

interface GimmickTipMeta {
  file: string;
  fallback: string;
  head: string;
  tipTitle: string;
  tipBody: string;
  chips: Array<{ text: string; tone: 'is-buff' | 'is-warn' | 'is-gold' | 'is-mut' }>;
}

function movingTipMeta(n: number): GimmickTipMeta {
  return {
    ...GIMMICK_TIP_META.moving,
    head: `⚠️ -${n} Banner`,
    tipTitle: `⚠️ Hazard Banner -${n}`,
    tipBody: `Patrols the entrance · troops passing lose ${n} (aim around it)`,
    chips: [
      { text: `Troops -${n}`, tone: 'is-warn' },
      { text: 'Aim around it', tone: 'is-gold' },
    ],
  };
}

const GIMMICK_TIP_META: Record<GimmickTipKey, GimmickTipMeta> = {
  moving: {
    file: 'icon-gm-moving.webp',
    fallback: '⚠️',
    head: '⚠️ -1 Banner',
    tipTitle: '⚠️ Hazard Banner -1',
    tipBody: 'Patrols the entrance · troops passing lose 1 (aim around it)',
    chips: [
      { text: 'Troops -1', tone: 'is-warn' },
      { text: 'Aim around it', tone: 'is-gold' },
    ],
  },
  cursed: {
    file: 'icon-gm-cursed.webp',
    fallback: '💀',
    head: '💀 Cursed Banner',
    tipTitle: '💀 Cursed Banner',
    tipBody: 'Blocks a lane · purify it for a 4.5s x2 (moves if ignored)',
    chips: [
      { text: 'Blocks a lane', tone: 'is-warn' },
      { text: 'Purify: 4.5s x2', tone: 'is-gold' },
      { text: 'Moves if ignored', tone: 'is-mut' },
    ],
  },
  goblin: {
    file: 'icon-gm-goblin.webp',
    fallback: '💰',
    head: '💰 Gold Goblin',
    tipTitle: '💰 Gold Goblin',
    tipBody: 'Kill it to deploy a hero + 7s Gold Fever',
    chips: [
      { text: 'Instant hero', tone: 'is-gold' },
      { text: '7s Gold Fever', tone: 'is-buff' },
    ],
  },
  wind: {
    file: 'icon-gm-wind.webp',
    fallback: '🌪️',
    head: '🌪️ Wind Zone',
    tipTitle: '🌪️ Wind Zone',
    tipBody: 'Blue (+2 · HP +35% (min +2) · haste) / Red (÷2 · HP ÷2 · slow)',
    chips: [
      { text: 'Blue +2 · HP +35% · haste', tone: 'is-buff' },
      { text: 'Red ÷2 · weaken · slow', tone: 'is-warn' },
    ],
  },
  mutator: {
    file: 'icon-gm-mutator.webp',
    fallback: '🌀',
    head: '🌀 Mutators',
    tipTitle: '🌀 Battlefield Mutators',
    tipBody: 'ST 31+ special battlefield rules · ST 35+ twin bosses every 5 stages',
    chips: [
      { text: 'ST 31+ special rules', tone: 'is-mut' },
      { text: 'ST 35+ twin bosses', tone: 'is-warn' },
    ],
  },
  raid: {
    file: 'icon-mode-raid.webp',
    fallback: '👑',
    head: '👑 Colossus Raid',
    tipTitle: '👑 Colossus Raid',
    tipBody: 'Slay the Colossus in time · A Triple Bomb · D Hero Shrine · weak ×1.5',
    chips: [
      { text: 'Beat the clock', tone: 'is-gold' },
      { text: 'Weak ×1.5 after slam', tone: 'is-buff' },
    ],
  },
  heroStage: {
    file: 'icon-mode-hero.webp',
    fallback: '🔱',
    head: '🔱 Hero Arena',
    tipTitle: '🔱 Hero Arena',
    tipBody: 'Summon heroes from 3 shrines (max 8) · beat the 5-boss rush',
    chips: [
      { text: '3 shrines · max 8', tone: 'is-buff' },
      { text: '5-boss rush', tone: 'is-warn' },
    ],
  },
  golemStage: {
    file: 'icon-mode-golem.webp',
    fallback: '🗿',
    head: '🗿 Ancient Golem',
    tipTitle: '🗿 Ancient Stone Fortress (every 25)',
    tipBody: '50s, 5-lane all-out war · clear rubble · cracks ×1.35 for 3s after a roll!',
    chips: [
      { text: 'Boulders block 5 lanes', tone: 'is-warn' },
      { text: 'Cracks: ×1.35 for 3s', tone: 'is-gold' },
    ],
  },
  bomber: {
    file: 'icon-gm-moving.webp',
    fallback: '💣',
    head: '💣 Bomber Raider',
    tipTitle: '💣 Bomber Raider (ST 18+)',
    tipBody: 'Rushes your heroes · kill it during the 0.35s fuse to make it a dud!',
    chips: [
      { text: 'Targets heroes first', tone: 'is-warn' },
      { text: 'Kill while lit = dud', tone: 'is-buff' },
    ],
  },
  werewolf: {
    file: 'icon-gm-mutator.webp',
    fallback: '🐺',
    head: '🐺 Werewolf',
    tipTitle: '🐺 Werewolf (ST 40+ · HP 100+)',
    tipBody: 'Enemies with 100+ HP turn into beasts · speed +12% · 1.5× Gold',
    chips: [
      { text: 'Transforms at 100+ HP', tone: 'is-mut' },
      { text: 'Speed +12% · 1.5× Gold', tone: 'is-gold' },
    ],
  },
};

let lbTab: 'stage' | 'stars' = 'stage';
let lbReqSeq = 0;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function renderLeaderboard(): Promise<void> {
  const reqId = ++lbReqSeq;
  const prof = getPlayerProfile();
  const stageBtn = $id('btnLbTabStage');
  const starsBtn = $id('btnLbTabStars');
  if (stageBtn) stageBtn.className = lbTab === 'stage' ? 'b-gold' : 'b-off';
  if (starsBtn) starsBtn.className = lbTab === 'stars' ? 'b-gold' : 'b-off';

  const nickInput = $id('lbNickInput') as HTMLInputElement | null;
  if (nickInput && document.activeElement !== nickInput) {
    nickInput.value = prof.name;
  }

  setText('lbStatus', '⏳ Loading…');
  const { entries, myRank, remote } = await fetchLeaderboard(lbTab, 50);
  if (reqId !== lbReqSeq) return;

  // Without a live backend there is nobody to rank against, so the modal is "My Records", not a leaderboard.
  setText('lbRibbon', remote ? '🏆 Leaderboard' : '🏅 My Records');
  setText('lbMyRank', remote ? (myRank !== null ? `My rank #${myRank}` : 'My rank -') : '');
  $id('lbMyRank')?.classList.toggle('hidden', !remote);
  setText(
    'lbStatus',
    remote
      ? `🌐 Live leaderboard · top ${entries.length}`
      : '📱 Personal best (saved on this device)',
  );

  const listEl = $id('lbList');
  if (!listEl) return;
  if (entries.length === 0) {
    listEl.innerHTML = '<div class="lb-empty">No records yet.</div>';
    return;
  }

  listEl.innerHTML = entries
    .map((e, idx) => {
      const rank = idx + 1;
      const isMe = e.player_id === prof.id;
      const rankBadge = !remote ? '🏅' : rank <= 10 ? `👑 ${rank}` : `${rank}`;
      const rankCls = !remote
        ? 'lb-rank'
        : rank === 1
          ? 'lb-rank top-1'
          : rank === 2
            ? 'lb-rank top-2'
            : rank === 3
              ? 'lb-rank top-3'
              : rank <= 10
                ? 'lb-rank top-10'
                : 'lb-rank';
      const rowTierCls = !remote ? '' : rank <= 3 ? ` is-top-${rank}` : rank <= 10 ? ' is-top10' : '';
      const scoreHtml =
        lbTab === 'stage'
          ? `<span class="lb-score-main">ST ${e.max_stage}</span><span class="lb-score-sub"> · ⭐${e.stars}</span>`
          : `<span class="lb-score-main">⭐${e.stars}</span><span class="lb-score-sub"> · ST ${e.max_stage}</span>`;
      const meFrame = isMe ? getProfileFrame(S.equippedFrame) : null;
      const meTag = isMe
        ? ` <span style="color:#fde047;font-size:10px">(you)</span>${meFrame ? `<span class="title-chip">${escapeHtml(meFrame.title)}</span>` : ''}`
        : '';
      return `<div class="lb-row${rowTierCls}${isMe ? ' is-me' : ''}${meFrame ? ` frame-${meFrame.id}` : ''}"><span class="${rankCls}">${rankBadge}</span><span class="lb-name">${escapeHtml(e.nickname || 'Commander')}${meTag}</span><span class="lb-score">${scoreHtml}</span></div>`;
    })
    .join('');
}

function ensureAchieveTiers(): Record<AchieveTrackId, number> {
  if (!S.achieveTiers || typeof S.achieveTiers !== 'object') {
    S.achieveTiers = { stage: 0, star: 0, kills: 0, boss: 0, siege: 0, raid: 0, hero: 0 };
  }
  return S.achieveTiers;
}

function renderAchievements(): void {
  const listEl = $id('achList');
  if (!listEl) return;
  let totalPending = 0;
  const rows = ACHIEVE_TRACKS.map((def, idx) => {
    const st = getAchieveTrackState(S, def);
    totalPending += st.pendingSteps;
    const pct = st.maxed ? 100 : Math.min(100, Math.round((st.cur / Math.max(1, st.target)) * 100));
    const order = st.claimable ? 0 : st.maxed ? 2 : 1;
    return { def, st, pct, order, idx };
  });
  rows.sort((a, b) => a.order - b.order || (a.order === 1 ? b.pct - a.pct : 0) || a.idx - b.idx);

  setText('achSummary', `${totalClaimedAchieves(S).toLocaleString()} tiers completed`);
  const allBtn = $id('btnClaimAllAch');
  if (allBtn) {
    allBtn.className = totalPending > 0 ? 'b-gold' : 'b-off';
    const badgeStr = totalPending > 99 ? '99+' : String(totalPending);
    allBtn.innerHTML = totalPending > 0 ? `${COIN_IC} Claim all (${badgeStr})` : `${COIN_IC} Claim all`;
  }

  listEl.innerHTML = rows
    .map(({ def, st, pct }) => {
      const rowCls = st.maxed ? 'ach-row is-claimed' : st.claimable ? 'ach-row is-claimable' : 'ach-row';
      const stackHtml = st.pendingSteps >= 2 ? `<span class="ach-stack">+${st.pendingSteps} ready</span>` : '';
      const btnHtml = st.maxed
        ? '<button type="button" class="b-off ach-btn" disabled>✅ MAX</button>'
        : st.claimable
          ? `<button type="button" class="b-gold ach-btn" data-claim-ach="${escapeHtml(def.id)}">${COIN_IC} Claim</button>`
          : '<button type="button" class="b-off ach-btn" disabled>In progress</button>';
      return `<div class="${rowCls}"><div class="ach-ico">${def.icon}</div><div class="ach-body"><div class="ach-name"><span class="ach-name-txt">${escapeHtml(def.name)}</span><span class="ach-tier">Lv.${st.lv}</span></div><div class="ach-desc">${escapeHtml(st.desc)}</div><div class="ach-prog-row"><div class="ach-prog-track"><div class="ach-prog-fill" style="width:${pct}%"></div></div><span class="ach-prog-txt">${formatCompactNum(st.cur)} / ${formatCompactNum(st.target)}</span></div></div><div class="ach-act"><span class="ach-rew">+${formatGold(st.reward)} ${COIN_IC}</span>${stackHtml}${btnHtml}</div></div>`;
    })
    .join('');
}

function claimAchievement(id: string): void {
  if (isDevSandbox()) {
    showToast('🧪 Feat rewards are disabled in test mode.');
    return;
  }
  const def = ACHIEVE_TRACKS.find((a) => a.id === id);
  if (!def) return;
  const st = getAchieveTrackState(S, def);
  if (!st.claimable || st.maxed) return;
  const tiers = ensureAchieveTiers();
  tiers[def.id] = Math.min(ACHIEVE_MAX_TIER, st.tier + 1);
  S.gold += st.reward;
  save();
  syncUI();
  renderAchievements();
  sfx.goblinKill();
  showToast(`🏆 [${def.name} Lv.${st.lv}] claimed! +${formatGold(st.reward)} Gold`);
}

function claimAllAchieve(): void {
  if (isDevSandbox()) {
    showToast('🧪 Feat rewards are disabled in test mode.');
    return;
  }
  const tiers = ensureAchieveTiers();
  let totalRew = 0;
  let claimedSteps = 0;
  for (const def of ACHIEVE_TRACKS) {
    let tier = Math.max(0, Math.min(ACHIEVE_MAX_TIER, Math.floor(tiers[def.id] || 0)));
    const cur = Math.max(0, Math.floor(def.getCur(S) || 0));
    while (tier < ACHIEVE_MAX_TIER && cur >= def.getTarget(tier)) {
      totalRew += def.getReward(tier);
      tier++;
      claimedSteps++;
    }
    tiers[def.id] = tier;
  }
  if (claimedSteps <= 0) {
    showToast('No feat rewards to claim.');
    return;
  }
  S.gold += totalRew;
  save();
  syncUI();
  renderAchievements();
  sfx.goblinKill();
  showToast(`🏆 ${claimedSteps} feat tiers claimed! +${formatGold(totalRew)} Gold`);
}

let codexTab: 'boss' | 'synergy' | 'field' | 'stats' = 'boss';

function renderCodex(resetScroll = false): void {
  const tabMap: Array<[typeof codexTab, string]> = [
    ['boss', 'btnCodexBoss'],
    ['synergy', 'btnCodexSynergy'],
    ['field', 'btnCodexField'],
    ['stats', 'btnCodexStats'],
  ];
  for (const [key, btnId] of tabMap) {
    const btn = $id(btnId);
    if (btn) btn.className = codexTab === key ? 'b-gold' : 'b-off';
  }
  const body = $id('codexBody');
  if (!body) return;

  if (codexTab === 'boss') {
    body.innerHTML = CODEX_BOSSES.map((b) => {
      const unlocked = S.unlocked >= b.unlockStage;
      const imgCls = `codex-portrait-img${b.colossusTint ? ' is-colossus' : ''}${unlocked ? '' : ' codex-locked-img'}`;
      const badgeCls = unlocked ? 'codex-badge' : 'codex-badge is-locked';
      const badgeTxt = unlocked ? `✅ ${b.stageLabel}` : `🔒 ${b.stageLabel}`;
      const chipsHtml = b.chips
        .map((c) => `<span class="eff-chip ${c.tone}">${escapeHtml(c.text)}</span>`)
        .join('');
      return `<div class="codex-boss-card${unlocked ? '' : ' is-locked'}">
        <div class="codex-portrait-frame"><img class="${imgCls}" src="${base}assets/units/${b.file}" alt="" /></div>
        <div class="codex-info">
          <div class="codex-head-row">
            <span class="codex-name">${escapeHtml(b.name)}</span>
            <span class="${badgeCls}">${escapeHtml(badgeTxt)}</span>
          </div>
          <div class="gm-chip-row">${chipsHtml}</div>
        </div>
      </div>`;
    }).join('');
  } else if (codexTab === 'synergy') {
    const synOpen = S.unlocked >= 30;
    const synRows = CARD_SYNERGIES.map((syn) => {
      const cA = CARD_MAP[syn.pair[0]];
      const cB = CARD_MAP[syn.pair[1]];
      return `<div class="codex-syn-card">
        <div class="codex-formula">
          <span class="codex-f-pill">${cardArtHtml(cA.art, 'codex-f-ic')} ${escapeHtml(cA.name)}</span>
          <span class="codex-f-op">+</span>
          <span class="codex-f-pill">${cardArtHtml(cB.art, 'codex-f-ic')} ${escapeHtml(cB.name)}</span>
          <span class="codex-f-op">➔</span>
          <span class="codex-f-pill is-res">${cardArtHtml(syn.art, 'codex-f-ic')} ${escapeHtml(syn.name)}</span>
        </div>
        ${renderChips(synergyView(syn.id))}
        <div class="codex-desc">${escapeHtml(syn.desc)}</div>
      </div>`;
    }).join('');
    const cardRows = TACTICAL_CARDS.map(
      (c) => `<div class="codex-tcard tone-${c.tone}">
        <div class="codex-tcard-head">
          <span class="codex-tcard-name">${cardArtHtml(c.art, 'codex-tcard-ic')} ${escapeHtml(c.name)}</span>
          <span class="codex-tcard-tag">${escapeHtml(c.tag)}</span>
        </div>
        ${tacticView(c.id).chips.length || tacticView(c.id).badges.length ? renderChips(tacticView(c.id)) : ''}
        <div class="codex-desc">${escapeHtml(c.desc)}</div>
      </div>`,
    ).join('');
    body.innerHTML = `
      <div class="codex-sec-head">
        <span class="codex-sec-title">✨ Synergy Recipes</span>
        <span class="codex-sec-pill${synOpen ? ' is-open' : ''}">${synOpen ? '✅ Unlocked (ST 30+ · 4 drafts)' : '🔒 Unlocks at STAGE 30 (preview)'}</span>
      </div>
      ${synRows}
      <div class="codex-sec-head">
        <span class="codex-sec-title">🃏 Tactic Cards</span>
        <span class="codex-sec-pill${S.unlocked >= 10 ? ' is-open' : ''}">ST 10+ · ${TACTICAL_CARDS.length} cards</span>
      </div>
      <div class="codex-card-grid">${cardRows}</div>
    `;
  } else if (codexTab === 'field') {
    const modeRows = CODEX_MODES.map(
      (m) => `<div class="codex-field-card tone-${m.tone}">
        <div class="codex-ic-frame">${renderIconMedia(m.file, m.fallback)}</div>
        <div class="codex-info">
          <div class="codex-head-row">
            <span class="codex-name">${escapeHtml(m.name)}</span>
            <span class="codex-badge${m.tone === 'emerald' ? '' : ` is-${m.tone}`}">${escapeHtml(m.badge)}</span>
          </div>
          <div class="codex-desc">${escapeHtml(m.desc)}</div>
        </div>
      </div>`,
    ).join('');
    const gmRows = CODEX_GIMMICKS.map((g) => {
      const unlocked = S.unlocked >= g.unlockStage;
      const badgeCls = unlocked ? `codex-badge is-${g.tone}` : 'codex-badge is-locked';
      const badgeTxt = unlocked ? `✅ ${g.badge}` : `🔒 ${g.badge}`;
      return `<div class="codex-field-card tone-${g.tone}">
        <div class="codex-ic-frame">${renderIconMedia(g.file, g.fallback)}</div>
        <div class="codex-info">
          <div class="codex-head-row">
            <span class="codex-name">${escapeHtml(g.name)}</span>
            <span class="${badgeCls}">${escapeHtml(badgeTxt)}</span>
          </div>
          <div class="codex-desc">${escapeHtml(g.desc)}</div>
        </div>
      </div>`;
    }).join('');
    const mutOpen = S.unlocked >= 31;
    const mutRows = MUTATORS.map(
      (m) => `<div class="codex-field-card tone-purple">
        <div class="codex-ic-frame">${renderIconMedia('icon-gm-mutator.webp', m.icon)}</div>
        <div class="codex-info">
          <div class="codex-head-row">
            <span class="codex-name">${m.icon} ${escapeHtml(m.name)}</span>
            <span class="codex-badge ${mutOpen ? 'is-purple' : 'is-locked'}">${mutOpen ? 'ST 31+' : '🔒 ST 31+'}</span>
          </div>
          <div class="codex-desc">${escapeHtml(m.desc)}</div>
        </div>
      </div>`,
    ).join('');
    const twinOpen = S.unlocked >= 35;
    const twinRow = `<div class="codex-field-card tone-danger">
      <div class="codex-ic-frame">${renderIconMedia('icon-swords.webp', '⚔️')}</div>
      <div class="codex-info">
        <div class="codex-head-row">
          <span class="codex-name">⚔️ Twin Bosses</span>
          <span class="codex-badge ${twinOpen ? 'is-danger' : 'is-locked'}">${twinOpen ? 'ST 35+ · every 5' : '🔒 ST 35+ · every 5'}</span>
        </div>
        <div class="codex-desc">Two final bosses attack 4.5s apart · slay both for a huge Gold bonus</div>
      </div>
    </div>`;
    body.innerHTML = `
      <div class="codex-sec-head">
        <span class="codex-sec-title">⚔️ Battle Modes</span>
        <span class="codex-sec-pill is-open">${CODEX_MODES.length} modes</span>
      </div>
      ${modeRows}
      <div class="codex-sec-head">
        <span class="codex-sec-title">⚡ Battlefield Gimmicks</span>
        <span class="codex-sec-pill">4 types</span>
      </div>
      ${gmRows}
      <div class="codex-sec-head">
        <span class="codex-sec-title">🌀 Mutators</span>
        <span class="codex-sec-pill${mutOpen ? ' is-open' : ''}">ST 31+ · ${MUTATORS.length} types</span>
      </div>
      ${mutRows}
      ${twinRow}
    `;
  } else {
    const prof = getPlayerProfile();
    const threeStarCount = Object.values(S.stars ?? {}).filter((v) => v >= 3).length;
    const cannonOwned = S.cannons?.length ?? 1;
    const heroOwned = S.heroes?.length ?? 1;
    const skillOwned = S.skills?.length ?? 0;
    const eqFrame = getProfileFrame(S.equippedFrame);
    body.innerHTML = `
      <div class="codex-profile-card${eqFrame ? ` frame-${eqFrame.id}` : ''}">
        <div class="codex-prof-name">👑 ${escapeHtml(prof.name)}${eqFrame ? `<span class="title-chip">${eqFrame.name.split(' ')[0]} ${escapeHtml(eqFrame.title)}</span>` : ''}</div>
        <div class="codex-prof-meta">
          <span>⚔️ STAGE ${S.unlocked}</span>
          <span>⭐ ${totalStars(S).toLocaleString()}</span>
          <span>🏆 ${totalClaimedAchieves(S).toLocaleString()} tiers</span>
        </div>
      </div>
      <div class="codex-sec-head">
        <span class="codex-sec-title">📊 Battle Stats</span>
      </div>
      <div class="codex-stat-grid">
        <div class="codex-stat-cell"><span class="codex-stat-lbl">💀 Enemies defeated</span><span class="codex-stat-val">${formatCompactNum(S.stats?.totalKills ?? 0)}</span></div>
        <div class="codex-stat-cell"><span class="codex-stat-lbl">👹 Bosses slain</span><span class="codex-stat-val">${formatCompactNum(S.stats?.bossKills ?? 0)}</span></div>
        <div class="codex-stat-cell"><span class="codex-stat-lbl">🏰 Siege wins</span><span class="codex-stat-val">${(S.stats?.siegeClears ?? 0).toLocaleString()}</span></div>
        <div class="codex-stat-cell"><span class="codex-stat-lbl">👑 Colossus/Golem kills</span><span class="codex-stat-val">${(S.stats?.raidClears ?? 0).toLocaleString()}</span></div>
        <div class="codex-stat-cell"><span class="codex-stat-lbl">🔱 Hero Arena wins</span><span class="codex-stat-val">${(S.stats?.heroClears ?? 0).toLocaleString()}</span></div>
        <div class="codex-stat-cell"><span class="codex-stat-lbl">⭐ 3-star clears</span><span class="codex-stat-val">${threeStarCount.toLocaleString()}</span></div>
      </div>
      <div class="codex-sec-head">
        <span class="codex-sec-title">🛡️ Arsenal Collection</span>
      </div>
      <div class="codex-coll-grid">
        <div class="codex-coll-cell">
          <span class="codex-coll-lbl">🎯 Cannons</span>
          <span class="codex-coll-cnt">${cannonOwned} / 3</span>
          <div class="codex-coll-bar"><div class="codex-coll-fill" style="width:${Math.min(100, Math.round((cannonOwned / 3) * 100))}%"></div></div>
        </div>
        <div class="codex-coll-cell">
          <span class="codex-coll-lbl">🦸 Heroes</span>
          <span class="codex-coll-cnt">${heroOwned} / 4</span>
          <div class="codex-coll-bar"><div class="codex-coll-fill" style="width:${Math.min(100, Math.round((heroOwned / 4) * 100))}%"></div></div>
        </div>
        <div class="codex-coll-cell">
          <span class="codex-coll-lbl">✨ Skills</span>
          <span class="codex-coll-cnt">${skillOwned} / 4</span>
          <div class="codex-coll-bar"><div class="codex-coll-fill" style="width:${Math.min(100, Math.round((skillOwned / 4) * 100))}%"></div></div>
        </div>
      </div>
      <div class="grid2" style="margin-top:2px">
        <button type="button" data-act="copyRecord" class="b-blue" style="padding:8px 6px;font-size:11.5px">🏅 Copy record</button>
        <button type="button" data-act="resetGimmickTips" class="b-wood" style="padding:8px 6px;font-size:11.5px">💡 Show tips again</button>
      </div>
    `;
  }

  if (resetScroll) body.scrollTop = 0;
}

function launchBattleNow(): void {
  const gateSt = syncPowerGems(S);
  if (gateSt.changed) save();
  if (!globalInfiniteGems && gateSt.gems <= 0) {
    $id('gimmickModal')?.classList.add('hidden');
    $id('resultModal')?.classList.add('hidden');
    $id('pauseModal')?.classList.add('hidden');
    $id('mainShell')?.classList.remove('hidden');
    $id('game-root')?.classList.add('locked');
    syncUI();
    actions.openGemModal();
    showToast('💎 Out of Power Gems! (+1 every 5 min)');
    return;
  }
  clearTimers();
  hideBanner();
  hideIconPopover();
  resetArm = false;
  lastWin = false;
  setText('btnReset', RESET_BTN_LABEL);
  setText('btnPause', '⏸️');
  const spdBtn = $id('btnSpeed');
  if (spdBtn) {
    const spd = battleScene.getSpeed();
    spdBtn.textContent = spd > 1.2 ? '1.5x' : '1x';
    spdBtn.className = spd > 1.2 ? 'b-gold' : 'b-wood';
  }
  $id('game-root')?.classList.remove('locked');
  $id('mainShell')?.classList.add('hidden');
  $id('gimmickModal')?.classList.add('hidden');
  $id('leaderboardModal')?.classList.add('hidden');
  $id('achieveModal')?.classList.add('hidden');
  $id('codexModal')?.classList.add('hidden');
  $id('gemModal')?.classList.add('hidden');
  $id('resultModal')?.classList.add('hidden');
  $id('pauseModal')?.classList.add('hidden');
  $id('briefModal')?.classList.add('hidden');
  $id('cardModal')?.classList.add('hidden');
  resetHudCards();
  $id('hudBar')?.classList.remove('hidden');
  syncSkillDock(
    S.equippedSkills.map((id) => ({
      id,
      cd: 0,
      maxCd: SKILL_MAP[id].cd,
      active: 0,
      evolved: Boolean(S.skillEvo?.[id]),
    })),
  );
  void submitScore(S.unlocked, totalStars(S), 0);
  battleScene.startBattle(S.stage);
  syncUI();

  if (!S.tutDone) {
    tutActive = true;
    $id('tutOverlay')?.classList.remove('hidden');
    tutTimer = window.setTimeout(dismissTutorial, 6000);
  } else {
    tutActive = false;
    $id('tutOverlay')?.classList.add('hidden');
  }
}

let adRefillBusy = false;
const MIDGAME_MIN_UNLOCKED = 3;
let midgameBusy = false;

const actions: Record<string, () => void> = {
  adRevive: () => {
    if (reviveAdBusy || reviveTimer === null) return;
    reviveAdBusy = true;
    stopReviveTimer();
    void requestRewardedAd('battle_revive', isDevAdSim()).then((res) => {
      reviveAdBusy = false;
      if ($id('reviveModal')?.classList.contains('hidden')) return;
      if (res.rewarded) {
        $id('reviveModal')?.classList.add('hidden');
        reviveHost.apply();
      } else {
        startReviveTimer();
      }
    });
  },
  declineRevive: () => {
    if (reviveAdBusy) return;
    stopReviveTimer();
    $id('reviveModal')?.classList.add('hidden');
    reviveHost.decline();
  },
  adDoubleGold: () => {
    if (adDoubleGoldBusy || lastWinDoubled || !lastWin || lastWinGoldTotal <= 0) return;
    if (syncDailyReset(S)) save();
    if (S.dailyDoubleGoldCnt >= DAILY_DOUBLE_GOLD_MAX) {
      syncDoubleGoldBtn();
      return;
    }
    adDoubleGoldBusy = true;
    const amount = lastWinGoldTotal;
    void requestRewardedAd('double_gold', isDevAdSim()).then((res) => {
      adDoubleGoldBusy = false;
      if (!res.rewarded || lastWinDoubled) return;
      S.gold += amount;
      S.dailyDoubleGoldCnt++;
      lastWinDoubled = true;
      save();
      syncUI();
      setHtml('rcTotal', `+${formatGold(amount * 2)} ${COIN_IC}`);
      syncDoubleGoldBtn();
      sfx.goblinKill();
    });
  },
  tabPortal: () => showPortal(),
  openStageSelect: () => showStageSelect(true),
  playLatest: () => {
    S.stage = S.unlocked;
    save();
    actions.startGame();
  },
  startRunner: () => startRunner(),
  runnerPause: () => runnerSetPaused(!runnerScene.isPaused()),
  runnerResume: () => runnerSetPaused(false),
  runnerQuit: () => {
    if (!runnerActive) return;
    $id('runnerPauseModal')?.classList.add('hidden');
    runnerScene.quitRun();
  },
  runnerContinue: () => {
    const from = runnerFrom;
    runnerFrom = { kind: 'home' };
    endRunnerScene();
    if (from.kind === 'result') {
      lastWin = from.wasWin;
      actions.modalPrimary();
    } else {
      lastWin = false;
      actions.playLatest();
    }
  },
  runnerLobby: () => {
    runnerFrom = { kind: 'home' };
    endRunnerScene();
    lastWin = false;
    $id('mainShell')?.classList.remove('hidden');
    $id('game-root')?.classList.add('locked');
    showPortal();
    syncUI();
  },
  openUpgradeFromHome: () => showUpgrade(),
  tabHome: () => {
    const fromOther = Boolean($id('screenHome')?.classList.contains('hidden'));
    showStageSelect(fromOther);
  },
  tabUpg: () => showUpgrade(),
  openAchieve: () => {
    disarmUpgradeReset();
    renderAchievements();
    $id('achieveModal')?.classList.remove('hidden');
  },
  closeAchieve: () => {
    $id('achieveModal')?.classList.add('hidden');
  },
  openDaily: () => {
    disarmUpgradeReset();
    hideIconPopover();
    openDailyModal();
  },
  closeDaily: () => {
    $id('dailyModal')?.classList.add('hidden');
  },
  dailyTabCheckin: () => {
    dailyTab = 'checkin';
    renderDailyModal();
  },
  dailyTabQuest: () => {
    dailyTab = 'quest';
    renderDailyModal();
  },
  claimCheckin1x: () => {
    if (dailyCheckinBusy) return;
    doClaimCheckin(1);
  },
  claimCheckin2x: () => {
    if (dailyCheckinBusy || !getCheckinState(S).canClaim) return;
    dailyCheckinBusy = true;
    renderDailyModal();
    void requestRewardedAd('daily_checkin_2x', isDevAdSim()).then((res) => {
      dailyCheckinBusy = false;
      if (res.rewarded) doClaimCheckin(2);
      else renderDailyModal();
    });
  },
  openShop: () => openShopModal('cos'),
  closeShop: () => {
    $id('shopModal')?.classList.add('hidden');
  },
  shopTabCos: () => {
    shopTab = 'cos';
    renderShopModal();
  },
  shopTabSpecial: () => {
    shopTab = 'special';
    renderShopModal();
  },
  shopTabSupply: () => {
    shopTab = 'supply';
    renderShopModal();
  },
  claimAllAchieve: () => claimAllAchieve(),
  openCodex: () => {
    disarmUpgradeReset();
    hideIconPopover();
    renderCodex(true);
    $id('codexModal')?.classList.remove('hidden');
  },
  closeCodex: () => {
    $id('codexModal')?.classList.add('hidden');
  },
  openGemModal: () => {
    disarmUpgradeReset();
    hideIconPopover();
    const st = syncPowerGems(S);
    if (st.changed) save();
    renderGemModal(st);
    $id('gemModal')?.classList.remove('hidden');
  },
  closeGemModal: () => {
    $id('gemModal')?.classList.add('hidden');
  },
  adRefillGems: () => {
    if (adRefillBusy) return;
    const st = syncPowerGems(S);
    if (st.changed) save();
    if (st.gems >= MAX_POWER_GEMS) {
      renderGemModal(st);
      return;
    }
    if (!(AD_REWARD_ENABLED && canShowRewarded())) {
      refillGemsWithRubies();
      renderGemModal(syncPowerGems(S));
      return;
    }
    adRefillBusy = true;
    void requestRewardedAd('gem_refill', isDevAdSim())
      .then((res) => {
        if (res.rewarded) {
          refillPowerGemsFull(S);
          save();
          syncUI();
          sfx.goblinKill();
          showToast('💎 Power Gems fully refilled! (3/3)');
        } else if (res.reason === 'disabled') {
          showToast('📺 Ad refills are coming soon! (+1 every 5 min)');
        }
      })
      .finally(() => {
        adRefillBusy = false;
        // An ad that failed switches the button to the Ruby refill.
        if (!$id('gemModal')?.classList.contains('hidden')) renderGemModal(syncPowerGems(S));
      });
  },
  devToggleGlobalInfGems: () => {
    if (globalInfGemBusy) return;
    let pin = sessionStorage.getItem(DEV_ADMIN_PIN_KEY) ?? '';
    if (!pin) {
      pin = window.prompt('Enter the admin password to toggle global infinite Power Gems:') ?? '';
      if (!pin) return;
    }
    const targetEnabled = !globalInfiniteGems;
    globalInfGemBusy = true;
    syncDevUI();
    void setRemoteInfiniteGems(targetEnabled, pin)
      .then((res) => {
        if (res.ok) {
          sessionStorage.setItem(DEV_ADMIN_PIN_KEY, pin);
          globalInfiniteGems = targetEnabled;
          lastGlobalInfGemFetchAt = Date.now();
          syncGemUI();
          syncDevUI();
          showToast(targetEnabled ? '🌐 Global infinite Power Gems ON!' : '🌐 Global infinite Power Gems OFF!');
        } else if (res.reason === 'auth') {
          sessionStorage.removeItem(DEV_ADMIN_PIN_KEY);
          showToast('❌ Wrong admin password.');
        } else if (res.reason === 'missing_rpc') {
          showToast('⚠️ Register the set_global_infinite_gems RPC first.');
        } else {
          showToast('⚠️ Server unavailable (try again later)');
        }
      })
      .finally(() => {
        globalInfGemBusy = false;
        syncDevUI();
      });
  },
  devGemFull: () => {
    enterDevSandbox(S);
    refillPowerGemsFull(S);
    S.gemPending = false;
    S.gemPendingAt = 0;
    save();
    syncUI();
    syncDevUI();
    showToast('💎 Power Gems full (3/3)');
  },
  devGemZero: () => {
    enterDevSandbox(S);
    S.powerGems = 0;
    S.gemUpdatedAt = Date.now();
    S.gemPending = false;
    S.gemPendingAt = 0;
    save();
    syncUI();
    syncDevUI();
    showToast('💎 Power Gems set to 0 (5-min timer started)');
  },
  codexTabBoss: () => {
    codexTab = 'boss';
    renderCodex(true);
  },
  codexTabSynergy: () => {
    codexTab = 'synergy';
    renderCodex(true);
  },
  codexTabField: () => {
    codexTab = 'field';
    renderCodex(true);
  },
  codexTabStats: () => {
    codexTab = 'stats';
    renderCodex(true);
  },
  resetGimmickTips: () => {
    memHiddenGimmicks = [];
    try {
      storeRemove(HIDE_GIMMICK_KEY);
    } catch {
      // ignore storage errors
    }
    showToast('💡 Battlefield tips will show again!');
  },
  openLeaderboard: () => {
    // CrazyGames build: no remote ranking. Route to the local personal-record (Codex stats) tab.
    resetArm = false;
    setText('btnReset', RESET_BTN_LABEL);
    void submitScore(S.unlocked, totalStars(S), 0);
    codexTab = 'stats';
    actions.openCodex();
  },
  closeLeaderboard: () => {
    $id('leaderboardModal')?.classList.add('hidden');
  },
  lbTabStage: () => {
    lbTab = 'stage';
    void renderLeaderboard();
  },
  lbTabStars: () => {
    lbTab = 'stars';
    void renderLeaderboard();
  },
  lbRefresh: () => {
    void renderLeaderboard();
  },
  lbSaveNick: () => {
    const nickInput = $id('lbNickInput') as HTMLInputElement | null;
    const raw = nickInput?.value ?? '';
    if (!raw.trim()) {
      showToast('⚠️ Enter a commander name (1-12 chars).');
      return;
    }
    const updated = setPlayerNickname(raw);
    if (nickInput) nickInput.value = updated.name;
    showToast('✅ Commander name updated!');
    void submitScore(S.unlocked, totalStars(S), 0).then(() => renderLeaderboard());
  },
  gimmickStart: () => {
    const st = syncPowerGems(S);
    if (st.changed) save();
    if (!globalInfiniteGems && st.gems <= 0) {
      pendingGimmickKeys = [];
      hideIconPopover();
      $id('gimmickModal')?.classList.add('hidden');
      $id('mainShell')?.classList.remove('hidden');
      $id('game-root')?.classList.add('locked');
      syncUI();
      actions.openGemModal();
      return;
    }
    if (pendingGimmickKeys.length > 0) {
      const hidden = loadHiddenGimmicks();
      for (const k of pendingGimmickKeys) hidden.add(k);
      saveHiddenGimmicks(hidden);
    }
    pendingGimmickKeys = [];
    hideIconPopover();
    $id('gimmickModal')?.classList.add('hidden');
    launchBattleNow();
  },
  upgTabStat: () => {
    upgSubTab = 'stat';
    disarmUpgradeReset();
    syncUI();
  },
  upgTabCannon: () => {
    upgSubTab = 'cannon';
    disarmUpgradeReset();
    syncUI();
  },
  upgTabHero: () => {
    upgSubTab = 'hero';
    disarmUpgradeReset();
    syncUI();
  },
  upgTabSkill: () => {
    upgSubTab = 'skill';
    disarmUpgradeReset();
    syncUI();
  },
  cannon_royal: () => handleCannonAction('royal'),
  cannon_frost: () => handleCannonAction('frost'),
  cannon_siege: () => handleCannonAction('siege'),
  upgCannon_royal: () => upgradeCannon('royal'),
  upgCannon_frost: () => upgradeCannon('frost'),
  upgCannon_siege: () => upgradeCannon('siege'),
  hero_paladin: () => handleHeroAction('paladin'),
  hero_archmage: () => handleHeroAction('archmage'),
  hero_bannerman: () => handleHeroAction('bannerman'),
  hero_lancer: () => handleHeroAction('lancer'),
  upgHero_paladin: () => upgradeHero('paladin'),
  upgHero_archmage: () => upgradeHero('archmage'),
  upgHero_bannerman: () => upgradeHero('bannerman'),
  upgHero_lancer: () => upgradeHero('lancer'),
  skill_freeze: () => handleSkillAction('freeze'),
  skill_poison: () => handleSkillAction('poison'),
  masteryMult1: () => {
    masteryBuyMult = 1;
    syncUI();
  },
  masteryMult5: () => {
    masteryBuyMult = 5;
    syncUI();
  },
  masteryMult10: () => {
    masteryBuyMult = 10;
    syncUI();
  },
  upgMastery_atk: () => buyMastery('atk'),
  upgMastery_hp: () => buyMastery('hp'),
  upgMastery_gold: () => buyMastery('gold'),
  skill_snipe: () => handleSkillAction('snipe'),
  skill_meteor: () => handleSkillAction('meteor'),
  upgSkill_freeze: () => upgradeSkill('freeze'),
  upgSkill_poison: () => upgradeSkill('poison'),
  upgSkill_snipe: () => upgradeSkill('snipe'),
  upgSkill_meteor: () => upgradeSkill('meteor'),
  castSkill0: () => {
    battleScene.castSkill(0);
  },
  castSkill1: () => {
    battleScene.castSkill(1);
  },
  pickCard0: () => pickCardSlot(0),
  pickCard1: () => pickCardSlot(1),
  pickCard2: () => pickCardSlot(2),
  confirmBriefing: () => {
    hideIconPopover();
    $id('briefModal')?.classList.add('hidden');
    const goNow = (): void => {
      battleScene.confirmBriefing();
      if ($id('cardModal')?.classList.contains('hidden')) {
        $id('game-root')?.classList.remove('locked');
      }
    };
    // First visit to a map with new pieces: keep the battle frozen and spotlight them first.
    if (startPieceCoach(goNow)) return;
    goNow();
  },
  diffStd: () => {
    S.mode = 'std';
    S.hard = false;
    save();
    battleScene.startDemo(S.stage);
    syncUI();
  },
  diffHard: () => {
    S.mode = 'hard';
    S.hard = true;
    save();
    battleScene.startDemo(S.stage);
    syncUI();
  },
  toggleMute: () => {
    S.muted = !S.muted;
    applyAudioMute();
    if (!S.muted) {
      sfx.unlock();
      sfx.uiClick();
    }
    save();
    syncUI();
  },
  togglePause: () => {
    const next = !battleScene.isPaused();
    battleScene.setPaused(next);
    setText('btnPause', next ? '▶️' : '⏸️');
    if (next) {
      const note = $id('pauseGemNote');
      if (note) {
        if (globalInfiniteGems) {
          note.textContent = '♾️ Event · infinite Power Gems (no cost)';
          note.className = 'pause-gem-note is-safe';
        } else if (battleScene.getBattleTimeSec() > GEM_PENDING_SEC) {
          note.textContent = '⚠️ Retreat/restart after 3s costs 1 Power Gem';
          note.className = 'pause-gem-note is-warn';
        } else {
          note.textContent = '✅ Retreat/restart within 3s is free';
          note.className = 'pause-gem-note is-safe';
        }
      }
    }
    $id('pauseModal')?.classList.toggle('hidden', !next);
  },
  pauseResume: () => {
    battleScene.setPaused(false);
    setText('btnPause', '⏸️');
    $id('pauseModal')?.classList.add('hidden');
  },
  pauseRestart: () => {
    const elapsedBattle = battleScene.getBattleTimeSec();
    S.gemPending = false;
    S.gemPendingAt = 0;
    if (!globalInfiniteGems && elapsedBattle > GEM_PENDING_SEC && !isBeginnerProtected(S.stage)) {
      consumePowerGem(S);
      save();
    }
    const afterSt = syncPowerGems(S);
    if (afterSt.changed) save();
    $id('pauseModal')?.classList.add('hidden');
    if (!globalInfiniteGems && afterSt.gems <= 0) {
      clearTimers();
      hideBanner();
      sfx.setBgmDucked(false);
      sfx.setBgmTrack('lobby');
      tutActive = false;
      $id('tutOverlay')?.classList.add('hidden');
      $id('skillDock')?.classList.add('hidden');
      resetHudCards();
      resetArm = false;
      setText('btnReset', RESET_BTN_LABEL);
      setText('btnPause', '⏸️');
      $id('game-root')?.classList.add('locked');
      $id('hudBar')?.classList.add('hidden');
      $id('gimmickModal')?.classList.add('hidden');
      $id('leaderboardModal')?.classList.add('hidden');
      $id('achieveModal')?.classList.add('hidden');
      $id('codexModal')?.classList.add('hidden');
      $id('briefModal')?.classList.add('hidden');
      $id('cardModal')?.classList.add('hidden');
      $id('resultModal')?.classList.add('hidden');
        $id('mainShell')?.classList.remove('hidden');
      battleScene.startDemo(S.stage);
      syncUI();
      showStageSelect(false);
      actions.openGemModal();
      showToast('💎 You are out of Power Gems!');
      return;
    }
    launchBattleNow();
  },
  toggleSpeed: () => {
    const next = battleScene.getSpeed() > 1.2 ? 1 : 1.5;
    battleScene.setSpeed(next);
    const btn = $id('btnSpeed');
    if (btn) {
      btn.textContent = next > 1.2 ? '1.5x' : '1x';
      btn.className = next > 1.2 ? 'b-gold' : 'b-wood';
    }
  },
  prevStage: () => {
    if (S.stage > 1) {
      S.stage--;
      save();
      battleScene.startDemo(S.stage);
      syncUI();
    }
  },
  nextStage: () => {
    if (S.stage < S.unlocked) {
      S.stage++;
      save();
      battleScene.startDemo(S.stage);
      syncUI();
    }
  },
  upgMarch: () => buyKey('march'),
  upgMulti: () => buyKey('multi'),
  upgRope: () => buyKey('rope'),
  upgGold: () => buyKey('gold'),
  upgSoldierHp: () => buySoldierHp(),
  upgChargeCrit: () => buyChargeCrit(),
  upgEliteGuard: () => buyEliteGuard(),
  resetSave: () => {
    const refund = calcUpgradeRefund(S);
    if (refund <= 0) {
      disarmUpgradeReset();
      showToast('No upgrades to reset.');
      return;
    }
    if (!resetArm) {
      resetArm = true;
      setText('btnReset', `Tap again (+${formatGold(refund)} Gold refund)`);
      return;
    }
    const refunded = resetUpgradesWithRefund(S);
    disarmUpgradeReset();
    save();
    battleScene.startDemo(S.stage);
    syncUI();
    showToast(`🔄 Upgrades reset! +${formatGold(refunded)} Gold fully refunded!`);
  },
  applyUpdateNow: () => {
    if (!pendingUpdateVer || updateReloading) return;
    updateReloading = true;
    save();
    applyAppUpdate(pendingUpdateVer, true);
  },
  startGame: () => {
    if (!sdkSettled) {
      // Wait for the CrazyGames SDK (max 2.5s) so cloud progress is loaded before a battle starts.
      startAfterSdk = true;
      return;
    }
    reviveOfferedThisBattle = false;
    if (pendingUpdateVer && !S.gemPending && !isAutoReloadBlocked(pendingUpdateVer)) {
      triggerSafeAutoReload(pendingUpdateVer);
      return;
    }
    const gemSt = syncPowerGems(S);
    if (gemSt.changed) save();
    if (!globalInfiniteGems && gemSt.gems <= 0) {
      actions.openGemModal();
      return;
    }
    const gm = getStageGimmicks(S.stage);
    const activeKeys: GimmickTipKey[] = [];
    if (isGolemStage(S.stage)) activeKeys.push('golemStage');
    if (isHeroStage(S.stage)) activeKeys.push('heroStage');
    if (isRaidStage(S.stage)) activeKeys.push('raid');
    if (gm.cursedBanner) activeKeys.push('cursed');
    else if (gm.movingBanner) activeKeys.push('moving');
    if (gm.goldGoblin) activeKeys.push('goblin');
    if (gm.windZone) activeKeys.push('wind');
    if (getStageMutators(S.stage).length > 0) activeKeys.push('mutator');
    if (S.stage >= 18 && !isRaidStage(S.stage) && !isGolemStage(S.stage)) activeKeys.push('bomber');
    if (S.stage >= 40) activeKeys.push('werewolf');

    const hiddenSet = loadHiddenGimmicks();
    const pending = activeKeys.filter((k) => !hiddenSet.has(k));
    if (pending.length === 0) {
      pendingGimmickKeys = [];
      launchBattleNow();
      return;
    }

    const newMilestone =
      S.stage === 6 ||
      S.stage === 7 ||
      S.stage === 8 ||
      S.stage === 11 ||
      S.stage === 16 ||
      S.stage === 18 ||
      S.stage === 21 ||
      S.stage === 25 ||
      S.stage === 31 ||
      S.stage === 35 ||
      S.stage === 40;
    const newKey: GimmickTipKey | null = newMilestone
      ? S.stage === 6
        ? 'moving'
        : S.stage === 7
          ? 'raid'
          : S.stage === 8
            ? 'heroStage'
            : S.stage === 11
              ? 'cursed'
              : S.stage === 16
                ? 'goblin'
                : S.stage === 18
                  ? 'bomber'
                  : S.stage === 21
                    ? 'wind'
                    : S.stage === 25
                      ? 'golemStage'
                      : S.stage === 40
                        ? 'werewolf'
                        : 'mutator'
      : null;
    if (newKey) {
      pending.sort((a, b) => (a === newKey ? -1 : b === newKey ? 1 : 0));
    }
    pendingGimmickKeys = pending;
    hideIconPopover();

    setText('gmModalTitle', `STAGE ${S.stage} · Battlefield Briefing`);
    $id('gmModalNew')?.classList.toggle('hidden', !newMilestone);
    const listEl = $id('gmModalList');
    if (listEl) {
      listEl.innerHTML = pending
        .map((k) => {
          const meta = k === 'moving' ? movingTipMeta(getSpec(S.stage, S.hard, S.upg.gold).minusBannerDmg) : GIMMICK_TIP_META[k];
          const cls = k === newKey ? 'gm-tip-card is-new' : 'gm-tip-card';
          const chipsHtml = meta.chips
            .map((c) => `<span class="eff-chip ${c.tone}">${escapeHtml(c.text)}</span>`)
            .join('');
          return `<div class="${cls}"><div class="gm-ic-frame" data-tip-title="${escapeHtml(meta.tipTitle)}" data-tip-body="${escapeHtml(meta.tipBody)}">${renderIconMedia(meta.file, meta.fallback)}</div><div class="gm-tip-body"><div class="gm-tip-head">${meta.head}</div><div class="gm-chip-row">${chipsHtml}</div></div></div>`;
        })
        .join('');
    }
    $id('mainShell')?.classList.add('hidden');
    $id('resultModal')?.classList.add('hidden');
    $id('briefModal')?.classList.add('hidden');
    $id('pauseModal')?.classList.add('hidden');
    $id('cardModal')?.classList.add('hidden');
    $id('leaderboardModal')?.classList.add('hidden');
    $id('game-root')?.classList.add('locked');
    $id('gimmickModal')?.classList.remove('hidden');
  },
  retreat: () => {
    const elapsedBattle = battleScene.getBattleTimeSec();
    S.gemPending = false;
    S.gemPendingAt = 0;
    if (!globalInfiniteGems && elapsedBattle > GEM_PENDING_SEC) {
      if (isBeginnerProtected(S.stage)) {
        showToast('🛡️ Beginner Protection: no power gem lost (Stage 1-3)');
      } else {
        consumePowerGem(S);
        showToast('💎 Retreating cost 1 Power Gem.');
      }
    }
    clearTimers();
    hideBanner();
    sfx.setBgmDucked(false);
    sfx.setBgmTrack('lobby');
    tutActive = false;
    $id('tutOverlay')?.classList.add('hidden');
    $id('skillDock')?.classList.add('hidden');
    resetHudCards();
    resetArm = false;
    setText('btnReset', RESET_BTN_LABEL);
    setText('btnPause', '⏸️');
    $id('game-root')?.classList.add('locked');
    save();
    $id('hudBar')?.classList.add('hidden');
    $id('gimmickModal')?.classList.add('hidden');
    $id('leaderboardModal')?.classList.add('hidden');
    $id('achieveModal')?.classList.add('hidden');
    $id('codexModal')?.classList.add('hidden');
    $id('gemModal')?.classList.add('hidden');
    $id('pauseModal')?.classList.add('hidden');
    $id('briefModal')?.classList.add('hidden');
    $id('cardModal')?.classList.add('hidden');
    $id('resultModal')?.classList.add('hidden');
    $id('mainShell')?.classList.remove('hidden');
    battleScene.startDemo(S.stage);
    syncUI();
    showStageSelect(false);
    if (pendingUpdateVer && canAutoReloadSafely()) {
      if (triggerSafeAutoReload(pendingUpdateVer)) return;
    } else {
      void versionWatcher.checkNow();
    }
  },
  modalPrimary: () => {
    const st = syncPowerGems(S);
    if (st.changed) save();
    if (!globalInfiniteGems && st.gems <= 0) {
      actions.openGemModal();
      return;
    }
    const won = lastWin;
    lastWin = false;
    if (won) S.stage = Math.min(S.unlocked, S.stage + 1);
    save();
    // Midgame ad at the natural break between stages: not in the first stages, and not when a
    // rewarded revive was offered in the battle that just ended. The SDK limits it to one per 3 min.
    const offerMidgame = !reviveOfferedThisBattle && S.unlocked >= MIDGAME_MIN_UNLOCKED;
    reviveOfferedThisBattle = false;
    if (!offerMidgame) {
      actions.startGame();
      return;
    }
    if (midgameBusy) return;
    midgameBusy = true;
    void requestMidgameAd().finally(() => {
      midgameBusy = false;
      actions.startGame();
    });
  },
  modalUpgrade: () => {
    lastWin = false;
    $id('resultModal')?.classList.add('hidden');
    $id('mainShell')?.classList.remove('hidden');
    $id('game-root')?.classList.add('locked');
    battleScene.startDemo(S.stage);
    showUpgrade();
    if (pendingUpdateVer && canAutoReloadSafely()) {
      if (triggerSafeAutoReload(pendingUpdateVer)) return;
    } else {
      void versionWatcher.checkNow();
    }
  },
  modalHome: () => {
    lastWin = false;
    $id('resultModal')?.classList.add('hidden');
    $id('mainShell')?.classList.remove('hidden');
    $id('game-root')?.classList.add('locked');
    battleScene.startDemo(S.stage);
    showPortal();
    if (pendingUpdateVer && canAutoReloadSafely()) {
      if (triggerSafeAutoReload(pendingUpdateVer)) return;
    } else {
      void versionWatcher.checkNow();
    }
  },
  copyRecord: () => {
    copyStr(
      `🏰 [Cannon Rush]\nSTAGE ${S.unlocked} · ⭐${totalStars(S)}\nMarch Lv.${S.upg.march} / Multi Lv.${S.upg.multi}`,
    );
    showToast('🏅 Record copied to clipboard!');
  },
  openDev: () => {
    if (!devMenuAllowed()) return;
    void refreshGlobalInfiniteGems(true, false);
    devHardResetArm = false;
    devButtonsVisible = true;
    syncDevUI();
    $id('devModal')?.classList.remove('hidden');
  },
  closeDev: () => {
    devHardResetArm = false;
    $id('devModal')?.classList.add('hidden');
  },
  devGold100k: () => {
    enterDevSandbox(S);
    S.gold += 100_000;
    save();
    syncUI();
    syncDevUI();
    showToast('💰 +100K Gold');
  },
  devGold10m: () => {
    enterDevSandbox(S);
    S.gold += 10_000_000;
    save();
    syncUI();
    syncDevUI();
    showToast('💰 +10M Gold');
  },
  devGoldInf: () => {
    enterDevSandbox(S);
    S.gold = 999_999_999;
    save();
    syncUI();
    syncDevUI();
    showToast('♾️ Infinite Gold');
  },
  devStageGo: () => {
    const inp = $id('devStageInput') as HTMLInputElement | null;
    const target = Number(inp?.value ?? 1);
    applyDevStage(target);
  },
  devSt10: () => applyDevStage(10),
  devSt21: () => applyDevStage(21),
  devSt30: () => applyDevStage(30),
  devSt35: () => applyDevStage(35),
  devSt45: () => applyDevStage(45),
  devRunnerTicket: () => {
    enterDevSandbox(S);
    const st = Math.max(9, Math.floor(Math.max(1, S.unlocked) / 9) * 9);
    if (!S.runnerTickets.includes(st)) S.runnerTickets.push(st);
    save();
    syncUI();
    showToast(`🎯 Bonus Run ticket added (stage ${st} road)`);
  },
  devAddRubies: () => {
    enterDevSandbox(S);
    S.rubies += 1000;
    save();
    syncUI();
    showToast('+1,000 Royal Rubies');
  },
  devAllMax: () => {
    enterDevSandbox(S);
    S.rubies = Math.max(S.rubies, 9999);
    S.upg = { march: UPG_MAX_LV.march, multi: UPG_MAX_LV.multi, rope: UPG_MAX_LV.rope, gold: UPG_MAX_LV.gold };
    S.unlocked = Math.max(S.unlocked, 26);
    S.chargeCritLv = MAX_AWAKEN_UPG_LV;
    S.eliteGuardLv = MAX_AWAKEN_UPG_LV;
    S.soldierHpLv = SOLDIER_HP_MAX_LV;
    S.cannons = ['royal', 'frost', 'siege'];
    S.cannonLv = { royal: CANNON_MAX_LV, frost: CANNON_MAX_LV, siege: CANNON_MAX_LV };
    S.heroes = ['paladin', 'archmage', 'bannerman', 'lancer'];
    S.heroLv = { paladin: HERO_MAX_LV, archmage: HERO_MAX_LV, bannerman: HERO_MAX_LV, lancer: HERO_MAX_LV };
    S.skills = ['poison', 'freeze', 'snipe', 'meteor'];
    S.skillLv = { poison: SKILL_MAX_LV, freeze: SKILL_MAX_LV, snipe: SKILL_MAX_LV, meteor: SKILL_MAX_LV };
    S.skillEvo = { poison: true, freeze: true, snipe: true, meteor: true };
    S.gold = Math.max(S.gold, 999_999_999);
    save();
    battleScene.startDemo(S.stage);
    syncUI();
    syncDevUI();
    showToast('🔥 Everything maxed!');
  },
  devMaxStars: () => {
    enterDevSandbox(S);
    for (let i = 1; i <= S.unlocked; i++) {
      S.stars[starKey(i)] = 3;
    }
    save();
    syncUI();
    syncDevUI();
    showToast(`⭐ 3 stars on ST 1-${S.unlocked}!`);
  },
  devWin: () => {
    enterDevSandbox(S);
    $id('devModal')?.classList.add('hidden');
    battleScene.devForceWin();
    syncDevUI();
  },
  devDraft: () => {
    enterDevSandbox(S);
    $id('devModal')?.classList.add('hidden');
    battleScene.devTriggerCardDraft();
    syncDevUI();
  },
  devBoss: () => {
    enterDevSandbox(S);
    battleScene.devSpawnWaveBoss();
    syncDevUI();
    showToast('👹 Final boss summoned!');
  },
  devToggleGod: () => {
    enterDevSandbox(S);
    const next = !battleScene.getDevGodMode();
    battleScene.setDevGodMode(next);
    syncDevUI();
    showToast(next ? '🛡️ God mode ON' : '🛡️ God mode OFF');
  },
  devRestore: () => {
    const restored = restoreDevBackup();
    if (restored) {
      S = restored;
    }
    battleScene.setDevGodMode(false);
    devHardResetArm = false;
    save();
    battleScene.startDemo(S.stage);
    syncUI();
    syncDevUI();
    showToast('↩️ Original save restored!');
  },
  devHardReset: () => {
    if (!devHardResetArm) {
      devHardResetArm = true;
      syncDevUI();
      showToast('⚠️ Press again to wipe all data on this device.');
      return;
    }
    clearAllLocalData(SAVE_KEY);
    memHiddenGimmicks = [];
    S = defaultSave();
    battleScene.setDevGodMode(false);
    devHardResetArm = false;
    save();
    battleScene.startDemo(1);
    syncUI();
    syncDevUI();
    showToast('💣 All data on this device was wiped!');
  },
};

let devHardResetArm = false;
let devButtonsVisible = isDevUrlFlag() || isDevSandbox();

function syncDevUI(): void {
  const gInfBtn = $id('btnDevGlobalInfGems');
  if (gInfBtn) {
    if (globalInfGemBusy) {
      gInfBtn.textContent = '🌐 Syncing…';
      gInfBtn.className = 'b-off';
    } else if (globalInfiniteGems) {
      gInfBtn.textContent = '🌐 Global infinite gems: ON';
      gInfBtn.className = 'b-gold';
    } else {
      gInfBtn.textContent = '🌐 Global infinite gems: OFF';
      gInfBtn.className = 'b-off';
    }
  }
  const showBtn = devButtonsVisible || isDevSandbox();
  $id('btnDevLobby')?.classList.toggle('hidden', !showBtn);
  $id('btnDevHud')?.classList.toggle('hidden', !showBtn);

  const badge = $id('devSandboxBadge');
  if (badge) {
    const active = isDevSandbox();
    badge.textContent = active ? '🧪 Test mode active (score sync blocked)' : '🔒 Sandbox idle';
    badge.classList.toggle('is-active', active);
  }

  const godBtn = $id('btnDevGod');
  if (godBtn) {
    const god = battleScene.getDevGodMode();
    godBtn.textContent = god ? '🛡️ God ON' : '🛡️ God OFF';
    godBtn.className = god ? 'b-gold' : 'b-off';
  }

  const restoreBtn = $id('btnDevRestore');
  if (restoreBtn) {
    restoreBtn.className = hasDevBackup() || isDevSandbox() ? 'b-blue' : 'b-off';
  }

  const hrBtn = $id('btnDevHardReset');
  if (hrBtn) {
    hrBtn.textContent = devHardResetArm ? '⚠️ Press again to reset' : '💣 Hard reset this device';
  }
}

function applyDevStage(rawStage: number): void {
  const targetSt = Math.max(1, Math.min(999, Math.floor(rawStage) || 1));
  enterDevSandbox(S);
  S.unlocked = Math.max(S.unlocked, targetSt);
  S.stage = targetSt;
  S.mode = 'std';
  S.hard = false;
  save();
  battleScene.startDemo(S.stage);
  syncUI();
  syncDevUI();
  showToast(`🎯 Jumped to STAGE ${targetSt}!`);
}

/** The developer test menu never opens for players on CrazyGames; only in dev builds or with ?dev=1 off-portal. */
const devMenuAllowed = (): boolean =>
  import.meta.env.DEV || ((isDevUrlFlag() || isDevSandbox()) && getCgEnvironment() !== 'crazygames');

let devTapTimes: number[] = [];
$id('lobbyTitleTap')?.addEventListener('click', () => {
  if (!devMenuAllowed()) return;
  const now = Date.now();
  devTapTimes = devTapTimes.filter((t) => now - t <= 2500);
  devTapTimes.push(now);
  if (devTapTimes.length >= 7) {
    devTapTimes = [];
    sfx.unlock();
    sfx.uiClick();
    actions.openDev();
  }
});

let lastTap = 0;
let snipeSuppressClickUntil = 0;
{
  let ses: {
    pointerId: number;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    slotIdx: number;
    isTouch: boolean;
    btn: HTMLElement;
  } | null = null;
  let snipeDragging = false;
  let holdTimer: number | null = null;
  const clearHoldTimer = (): void => {
    if (holdTimer !== null) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  };
  const beginDrag = (): void => {
    if (!ses || snipeDragging) return;
    clearHoldTimer();
    snipeDragging = true;
    ses.btn.classList.add('is-dragging');
  };
  const finishSnipe = (fire: boolean): void => {
    if (!ses) return;
    const cur = ses;
    clearHoldTimer();
    try {
      cur.btn.releasePointerCapture(cur.pointerId);
    } catch {}
    battleScene.setSnipeHold(false);
    if (snipeDragging) {
      snipeSuppressClickUntil = Date.now() + 300;
      cur.btn.classList.remove('is-dragging');
      if (fire && battleScene.isSnipeAimValid()) {
        const pt = battleScene.getSnipeAimCoords();
        battleScene.fireSnipeAt(cur.slotIdx, pt.x, pt.y, true);
      } else {
        battleScene.cancelSnipeAim();
        showToast('🎯 Snipe cancelled');
      }
    }
    ses = null;
    snipeDragging = false;
  };
  const onMove = (e: PointerEvent): void => {
    if (!ses || e.pointerId !== ses.pointerId) return;
    e.preventDefault();
    ses.curX = e.clientX;
    ses.curY = e.clientY;
    if (!snipeDragging && Math.hypot(e.clientX - ses.startX, e.clientY - ses.startY) >= 6) beginDrag();
    if (snipeDragging) battleScene.updateSnipeAim(e.clientX, e.clientY, ses.isTouch);
  };
  const onEnd = (e: PointerEvent, fire: boolean): void => {
    if (!ses || e.pointerId !== ses.pointerId) return;
    finishSnipe(fire);
  };
  for (let i = 0; i < 2; i++) {
    const btn = $id(`skillBtn${i}`);
    if (!btn) continue;
    btn.addEventListener('pointerdown', (e) => {
      if (S.equippedSkills[i] !== 'snipe' || !battleScene.canStartSnipeDrag(i)) return;
      e.preventDefault();
      e.stopPropagation();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      battleScene.setSnipeHold(true);
      clearHoldTimer();
      snipeDragging = false;
      const cur = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
        slotIdx: i,
        isTouch: e.pointerType === 'touch',
        btn,
      };
      ses = cur;
      holdTimer = window.setTimeout(() => {
        holdTimer = null;
        if (ses !== cur || snipeDragging) return;
        beginDrag();
        battleScene.updateSnipeAim(cur.curX, cur.curY, cur.isTouch);
      }, 160);
    });
    btn.addEventListener('pointermove', (e) => {
      e.stopPropagation();
      onMove(e);
    });
    btn.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      onEnd(e, true);
    });
    btn.addEventListener('pointercancel', (e) => {
      e.stopPropagation();
      onEnd(e, false);
    });
    btn.addEventListener(
      'touchmove',
      (e) => {
        if (ses) e.preventDefault();
      },
      { passive: false },
    );
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', (e) => onEnd(e, true));
  window.addEventListener('pointercancel', (e) => onEnd(e, false));
  window.addEventListener('blur', () => finishSnipe(false));
}
// Forge cards: tap the stat chips to open a popup with the full description
const statInfoModal = document.getElementById('statInfoModal');
function closeStatInfo() {
  statInfoModal?.classList.add('hidden');
}
function openStatInfo(card: HTMLElement) {
  if (!statInfoModal) return;
  const row = card.closest('.row');
  const art = row?.querySelector('img.upg-ic') as HTMLImageElement | null;
  const titleEl = row?.querySelector('div[style*="font-weight:800"]');
  const artEl = document.getElementById('stInfoArt') as HTMLImageElement | null;
  if (artEl) {
    artEl.src = art?.src ?? '';
    artEl.classList.toggle('hidden', !art);
    artEl.classList.toggle('is-art', !!art?.classList.contains('upg-art'));
  }
  const t = document.getElementById('stInfoTitle');
  if (t) t.textContent = (titleEl?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const list = document.getElementById('stInfoList');
  if (list) {
    const items: string[] = [];
    card.querySelectorAll('.st-chip').forEach((ch) => {
      const ic = ch.querySelector('img')?.outerHTML ?? '';
      const val = ch.querySelector('span:not(.st-next)')?.textContent ?? '';
      const nx = ch.querySelector('.st-next')?.textContent ?? '';
      const label = (ch as HTMLElement).title || '';
      items.push(
        `<div class="stinfo-item">${ic}<span class="stinfo-lbl">${label}</span><span class="stinfo-val">${val}${
          nx ? ` <span class="st-next">${nx}</span>` : ''
        }</span></div>`,
      );
    });
    card.querySelectorAll('.fx-badge').forEach((bd) => {
      const cls = Array.from(bd.classList).find((c) => c.startsWith('fx-') && c !== 'fx-badge') ?? '';
      items.push(`<div class="stinfo-item stinfo-fx"><span class="fx-badge ${cls}">${bd.innerHTML}</span></div>`);
    });
    list.innerHTML = items.join('');
    list.classList.toggle('hidden', items.length === 0);
  }
  const d = document.getElementById('stInfoDesc');
  if (d) d.textContent = card.querySelector('.st-detail')?.textContent ?? '';
  statInfoModal.classList.remove('hidden');
}
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  if (target.id === 'statInfoModal' || target.closest('#btnStatInfoClose')) {
    closeStatInfo();
    return;
  }
  const card = target.closest?.('[data-upg-more]') as HTMLElement | null;
  if (card) openStatInfo(card);
});

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && target.id === 'leaderboardModal') {
    actions.closeLeaderboard();
    return;
  }
  if (target && target.id === 'devModal') {
    actions.closeDev();
    return;
  }
  if (target && target.id === 'achieveModal') {
    actions.closeAchieve();
    return;
  }
  if (target && target.id === 'codexModal') {
    actions.closeCodex();
    return;
  }
  if (target && target.id === 'gemModal') {
    actions.closeGemModal();
    return;
  }
  if (target && target.id === 'dailyModal') {
    actions.closeDaily();
    return;
  }
  if (target && target.id === 'shopModal') {
    actions.closeShop();
    return;
  }
  const shopBtn = target?.closest?.(
    'button[data-shop-buy],button[data-shop-equip],button[data-shop-hero],button[data-shop-ruby-ad],button[data-shop-gem]',
  ) as HTMLButtonElement | null;
  if (shopBtn) {
    handleShopClick(shopBtn);
    return;
  }
  const dqBtn = target?.closest?.('button[data-daily-quest],button[data-daily-bonus]') as HTMLButtonElement | null;
  if (dqBtn) {
    if (dqBtn.disabled) return;
    const r = dqBtn.dataset.dailyBonus ? claimDailyBonus(S) : claimDailyQuest(S, Number(dqBtn.dataset.dailyQuest));
    if (r.ok) {
      save();
      syncUI();
      sfx.goblinKill();
      showToast(`${dqBtn.dataset.dailyBonus ? '🎁 Completion chest' : '📋 Mission complete'}! +${formatCompactNum(r.rubies)} Royal Rubies · +${formatCompactNum(r.gold)} Gold`);
    } else {
      renderDailyModal();
    }
    return;
  }
  const claimBtn = target?.closest?.('button[data-claim-ach]') as HTMLButtonElement | null;
  if (claimBtn) {
    const achId = claimBtn.getAttribute('data-claim-ach');
    if (achId) {
      sfx.unlock();
      claimAchievement(achId);
    }
    return;
  }
  const btn = target?.closest?.('button[data-act]') as HTMLButtonElement | null;
  if (!btn) return;
  const act = btn.getAttribute('data-act');
  if (!act || !actions[act]) return;
  const isSkillCast = act === 'castSkill0' || act === 'castSkill1';
  if (isSkillCast && Date.now() < snipeSuppressClickUntil) return;
  const now = Date.now();
  if (!isSkillCast && now - lastTap < 120) return;
  lastTap = now;
  sfx.unlock();
  if (act !== 'toggleMute' && !isSkillCast) sfx.uiClick();
  hideIconPopover();
  actions[act]();
});

const ICON_TIP_SEL = '.ic-badge[data-tip-title], .gm-ic-frame[data-tip-title]';
const appRootEl = $id('app');
appRootEl?.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = (e.target as HTMLElement | null)?.closest?.(ICON_TIP_SEL) as HTMLElement | null;
  if (el) showIconPopover(el);
});
appRootEl?.addEventListener('pointerout', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = (e.target as HTMLElement | null)?.closest?.(ICON_TIP_SEL) as HTMLElement | null;
  if (!el) return;
  const rel = e.relatedTarget as HTMLElement | null;
  if (rel && el.contains(rel)) return;
  if (popActiveTarget === el) hideIconPopover();
});
appRootEl?.addEventListener('pointerdown', (e) => {
  const el = (e.target as HTMLElement | null)?.closest?.(ICON_TIP_SEL) as HTMLElement | null;
  if (!el) {
    if (popActiveTarget) hideIconPopover();
    return;
  }
  if (e.pointerType !== 'mouse') {
    popTouchStartMs = Date.now();
    showIconPopover(el);
  }
});
const handleTouchRelease = (e: PointerEvent): void => {
  if (e.pointerType === 'mouse' || !popActiveTarget) return;
  const heldMs = Date.now() - popTouchStartMs;
  if (heldMs < 380) {
    if (popHideTimer !== null) window.clearTimeout(popHideTimer);
    popHideTimer = window.setTimeout(() => {
      hideIconPopover();
    }, 1400);
  } else {
    hideIconPopover();
  }
};
window.addEventListener('pointerup', handleTouchRelease);
window.addEventListener('pointercancel', () => {
  if (popActiveTarget) hideIconPopover();
});
window.addEventListener('scroll', hideIconPopover, true);
window.addEventListener('blur', hideIconPopover);
function flushGemBeforeHide(): void {
  if (S.gemPending) S.gemPendingAt = Date.now();
  syncPowerGems(S);
  save();
}
function syncGemFromResume(fromStorage = false): void {
  if (syncDailyReset(S)) save();
  if (!isDevSandbox()) {
    const disk = loadSave();
    if (disk.powerGems !== S.powerGems || disk.gemUpdatedAt !== S.gemUpdatedAt) {
      S.powerGems = disk.powerGems;
      S.gemUpdatedAt = disk.gemUpdatedAt;
    }
  }
  void fromStorage;
  void refreshGlobalInfiniteGems(false, true);
  syncGemUI(true);
}
document.addEventListener('visibilitychange', () => {
  sfx.setBgmPausedByVisibility(document.hidden);
  if (document.hidden) flushGemBeforeHide();
  else syncGemFromResume(false);
});
window.addEventListener('pagehide', () => flushGemBeforeHide());
window.addEventListener('pageshow', () => syncGemFromResume(false));
window.addEventListener('focus', () => syncGemFromResume(false));
window.addEventListener('storage', (e) => {
  if (e.key === SAVE_KEY) syncGemFromResume(true);
});
setText('homeVersion', `v${__GAME_VERSION__}`);
window.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
// iOS can pause audio at any time (calls, Siri, other apps); resume on the next tap or click.
for (const ev of ['touchend', 'click'] as const) {
  window.addEventListener(ev, () => sfx.resumeIfNeeded(), { passive: true, capture: true });
}

// ───────────────────────── CrazyGames lifecycle · PC layout · keyboard ─────────────────────────
const SIDE_PANEL_MIN_W = 980;
const BLOCKING_MODALS = [
  'pauseModal',
  'cardModal',
  'briefModal',
  'resultModal',
  'reviveModal',
  'gimmickModal',
  'gemModal',
  'devModal',
  'runnerPauseModal',
  'runnerResultModal',
];
const isVisible = (id: string): boolean => {
  const el = $id(id);
  return Boolean(el && !el.classList.contains('hidden'));
};
const isInBattle = (): boolean => isVisible('hudBar') || isVisible('runnerHud');
const isMenuContext = (): boolean => isVisible('mainShell') || isVisible('resultModal');

function syncGameplayState(): void {
  if (isCgAdActive()) return;
  const paused = runnerActive ? runnerScene.isPaused() : battleScene.isPaused();
  const playing = isInBattle() && !paused && !BLOCKING_MODALS.some(isVisible);
  if (playing) cgGameplayStart();
  else cgGameplayStop();
}

function syncPcSidePanels(): void {
  const wide = document.body.classList.contains('is-desktop') && window.innerWidth >= SIDE_PANEL_MIN_W;
  const battle = isInBattle() && !runnerActive;
  // Basic Launch builds (AD_MODE 'disabled') must not touch the banner API at all: CrazyGames QA rejects any ad call.
  const adsOn = AD_MODE !== 'disabled';
  $id('pcBannerWrap')?.classList.toggle('hidden', !adsOn || isInBattle());
  $id('pcBattleSummary')?.classList.toggle('hidden', !battle);
  if (battle) {
    const sp = getSpec(S.stage, S.hard, S.upg.gold);
    setText('pcSumStage', `STAGE ${S.stage}${S.hard ? ' · HARD' : ''}`);
    setText('pcSumTheme', getThemeCopy(sp).name);
    setText('pcSumStars', renderStarsText(Math.min(3, S.stars[starKey(S.stage, S.hard)] ?? 0)));
    setText('pcSumGems', globalInfiniteGems ? '∞' : `${S.powerGems}/${MAX_POWER_GEMS}`);
  }
  if (!adsOn) return;
  if (wide && !battle && isMenuContext()) cgRequestBanner('cgSideBanner', 300, 250);
  else cgClearBanner('cgSideBanner');
}

let lastSideBattle: boolean | null = null;
window.setInterval(() => {
  if (kbSnipeSlot >= 0 && (!isInBattle() || battleScene.isPaused())) endKbSnipe(false);
  syncGameplayState();
  const battle = isInBattle();
  if (battle !== lastSideBattle) {
    lastSideBattle = battle;
    syncPcSidePanels();
  }
}, 400);

// PC 16:9 iframe: lock #app to its 420×760 logical size and scale it uniformly so nothing is clipped.
const APP_W = 420;
const APP_H = 760;
function applyStageScale(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const desktop = vw >= 600 && vw / Math.max(1, vh) >= 0.8;
  document.body.classList.toggle('is-desktop', desktop);
  document.body.classList.toggle('has-side-panels', desktop && vw >= SIDE_PANEL_MIN_W);
  if (desktop) {
    const scale = Math.min((vh - 12) / APP_H, (vw - 12) / APP_W);
    document.documentElement.style.setProperty('--app-scale', Math.max(0.3, scale).toFixed(4));
    // PC: the whole 420x760 stage is shrunk, so battle labels on the canvas get too small to read.
    setCanvasTextScale(Math.min(1.5, Math.max(1.25, 1.05 / Math.max(0.3, scale))));
  } else {
    document.documentElement.style.setProperty('--app-scale', '1');
    setCanvasTextScale(1);
  }
  try {
    phaserGame.scale.refresh();
  } catch {
    // scale manager not booted yet
  }
  syncPcSidePanels();
}
window.addEventListener('resize', applyStageScale);
applyStageScale();

// Keyboard (physical e.code → AZERTY-safe). Escape is intentionally NOT bound (exits fullscreen).
let lastMouseX: number | null = null;
let lastMouseY: number | null = null;
let kbSnipeSlot = -1;
window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse') return;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (kbSnipeSlot >= 0) battleScene.updateSnipeAim(e.clientX, e.clientY, false);
  },
  { passive: true },
);
function endKbSnipe(fire: boolean): void {
  if (kbSnipeSlot < 0) return;
  const slot = kbSnipeSlot;
  kbSnipeSlot = -1;
  battleScene.setSnipeHold(false);
  if (fire && battleScene.isSnipeAimValid()) {
    const pt = battleScene.getSnipeAimCoords();
    battleScene.fireSnipeAt(slot, pt.x, pt.y, true);
  } else {
    battleScene.cancelSnipeAim();
  }
}
window.addEventListener(
  'pointerdown',
  (e) => {
    if (kbSnipeSlot < 0) return;
    e.preventDefault();
    e.stopPropagation();
    endKbSnipe(e.button === 0);
  },
  true,
);
/** True when the wheel would scroll a scrollable list inside the game (e.g. the codex) rather than the page. */
function wheelScrollsInside(target: EventTarget | null, dx: number, dy: number): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const st = window.getComputedStyle(el);
    if (dy !== 0 && (st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
    }
    if (dx !== 0 && (st.overflowX === 'auto' || st.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1) {
      if ((dx < 0 && el.scrollLeft > 0) || (dx > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 1)) return true;
    }
    el = el.parentElement;
  }
  return false;
}
// Stop the mouse wheel from scrolling the CrazyGames parent page; in-game lists still scroll.
window.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !wheelScrollsInside(e.target, e.deltaX, e.deltaY)) e.preventDefault();
  },
  { passive: false },
);
// No browser right-click menu over the game (text fields keep theirs).
window.addEventListener('contextmenu', (e) => {
  const tgt = e.target as HTMLElement | null;
  if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
  e.preventDefault();
});
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
window.addEventListener(
  'keydown',
  (e) => {
    const tgt = e.target as HTMLElement | null;
    if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
    // Stop arrow/space from scrolling the CrazyGames parent page.
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!isInBattle() || e.repeat) return;
    if (runnerActive) {
      // Bonus Run: only pause here; steering and firing live in RunnerScene.
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!isVisible('runnerPauseModal') && BLOCKING_MODALS.some(isVisible)) return;
        runnerSetPaused(!runnerScene.isPaused());
      }
      return;
    }
    if (e.code === 'KeyP') {
      if (!isVisible('pauseModal') && BLOCKING_MODALS.some(isVisible)) return;
      endKbSnipe(false);
      actions.togglePause();
      return;
    }
    if (e.code === 'KeyX') {
      actions.toggleSpeed();
      return;
    }
    if (e.code === 'Digit1' || e.code === 'Digit2') {
      const slot = e.code === 'Digit1' ? 0 : 1;
      if (kbSnipeSlot === slot) {
        // second press fires at the current aim (or cancels if aim is invalid)
        e.stopImmediatePropagation();
        endKbSnipe(true);
        return;
      }
      if (S.equippedSkills[slot] === 'snipe' && lastMouseX !== null && lastMouseY !== null) {
        if (!battleScene.canStartSnipeDrag(slot)) return;
        // Snipe → aim mode: follow the mouse, click (or press the key again) to fire.
        e.stopImmediatePropagation();
        endKbSnipe(false);
        kbSnipeSlot = slot;
        battleScene.setSnipeHold(true);
        battleScene.updateSnipeAim(lastMouseX, lastMouseY, false);
      }
      // other skills (or no mouse yet): BattleScene's own Digit handler casts instantly
    }
  },
  true,
);

// Canvas text textures are drawn once; redraw them after the bundled fonts finish loading.
void document.fonts?.ready.then(() => {
  if (!isInBattle()) battleScene.startDemo(S.stage);
});

// CrazyGames SDK: init (2.5s guard), loading events, platform mute, ad pause/mute hooks.
let sceneReady = false;
phaserGame.events.once(Phaser.Core.Events.READY, () => {
  // scene systems (and their event emitter) exist only once the game has booted
  battleScene.events?.once(Phaser.Scenes.Events.CREATE, () => {
    sceneReady = true;
    cgLoadingStop();
  });
});
setAdLifecycleHooks({
  onAdStart: () => {
    endKbSnipe(false);
    adPausedBattle = false;
    runnerAdPaused = false;
    if (runnerActive && !runnerScene.isPaused()) {
      runnerScene.setPaused(true);
      runnerAdPaused = runnerScene.isPaused();
    } else if (!runnerActive && isInBattle() && !battleScene.isPaused()) {
      battleScene.setPaused(true);
      adPausedBattle = battleScene.isPaused();
    }
    adAudioMuted = true;
    applyAudioMute();
    cgGameplayStop();
  },
  onAdEnd: () => {
    adAudioMuted = false;
    applyAudioMute();
    if (adPausedBattle) {
      adPausedBattle = false;
      battleScene.setPaused(false);
    }
    if (runnerAdPaused) {
      runnerAdPaused = false;
      if (runnerActive && !isVisible('runnerPauseModal')) runnerScene.setPaused(false);
    }
    window.setTimeout(syncGameplayState, 0);
  },
  onAdUnavailable: () => showToast('📺 No ad available right now. Please try again later.'),
});
let adPausedBattle = false;
// After the SDK is ready, progress lives in the CrazyGames Data module (the player's account).
// Older local saves are copied in once; then the save is reloaded from the account.
function reloadProgressFromCloud(): void {
  if (!isCgDataActive() || isDevSandbox()) return;
  migrateLocalProgressToCg();
  S = loadSave();
  if (S.gemPending) {
    settlePendingGem(S);
  } else {
    syncPowerGems(S);
  }
  syncDailyReset(S);
  if (!S.rubyRetroGranted) {
    S.rubies += totalStars(S) * 10;
    S.rubyRetroGranted = true;
  }
  grantRunnerRetro();
  save();
  applyAudioMute();
  if (sceneReady && !isInBattle()) battleScene.startDemo(S.stage);
}

onRewardedAvailabilityChange(() => {
  syncUI();
  syncDoubleGoldBtn();
});

void initCrazySdk((muted) => {
  cgPlatformMuted = muted;
  applyAudioMute();
}).then(() => {
  if (!sceneReady) cgLoadingStart();
  try {
    reloadProgressFromCloud();
  } catch {
    // keep the local save if anything goes wrong
  }
  sdkSettled = true;
  syncPcSidePanels();
  syncUI();
  syncDevUI();
  if (startAfterSdk) {
    startAfterSdk = false;
    actions.startGame();
  }
});

showPortal();
if (syncDailyReset(S)) save();
let bootRubyRetro = 0;
if (!S.rubyRetroGranted) {
  bootRubyRetro = totalStars(S) * 10;
  S.rubies += bootRubyRetro;
  S.rubyRetroGranted = true;
  save();
}
if (grantRunnerRetro()) save();
syncUI();
syncDevUI();
window.setInterval(syncGemUI, 1000);
window.setInterval(() => void refreshGlobalInfiniteGems(false, true), 60_000);
void refreshGlobalInfiniteGems(true, false);
if (bootOfflineRecovered > 0) {
  showToast(`💎 +${bootOfflineRecovered} Power Gems recharged while you were away! (${S.powerGems}/${MAX_POWER_GEMS})`);
} else if (f5GemDeducted) {
  showToast('💎 Your last battle ended unexpectedly: 1 Power Gem used.');
}
{
  const bootToasts: string[] = [];
  if (bootRubyRetro > 0) bootToasts.push(`Star bonus: +${formatCompactNum(bootRubyRetro)} Royal Rubies granted!`);
  const hadGemToast = bootOfflineRecovered > 0 || f5GemDeducted;
  let delay = hadGemToast ? 2400 : 0;
  for (const msg of bootToasts) {
    window.setTimeout(() => showToast(msg), delay);
    delay += 2400;
  }
  window.setTimeout(() => {
    bootDone = true;
    maybeNotifyDailyOnHome();
  }, delay);
}

void fetchRemoteResetEpoch().then((remoteEpoch) => {
  if (remoteEpoch !== null && remoteEpoch > getLocalResetEpoch()) {
    clearAllLocalData(SAVE_KEY);
    memHiddenGimmicks = [];
    setLocalResetEpoch(remoteEpoch);
    S = defaultSave();
    battleScene.setDevGodMode(false);
    save();
    battleScene.startDemo(1);
    syncUI();
    syncDevUI();
    showToast('🔄 New season reset applied! (ST 1)');
  }
});
