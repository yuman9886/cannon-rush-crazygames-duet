// Forge/Shop unified card view: up to 3 stat chips + up to 2 effect badges, full text behind a tap.
import {
  getCannonStats,
  getChargeCritChance,
  getEliteGuardChance,
  getGoldMult,
  getHeroAwakenBoost,
  getHeroStats,
  getLancerStats,
  getMarchMult,
  getMasteryBonus,
  getMultiChance,
  getRopeDmg,
  getSkillStats,
  SKILL_MAP,
  CANNON_MAX_LV,
  HERO_MAX_LV,
  SKILL_MAX_LV,
  MAX_AWAKEN_UPG_LV,
  MASTERY_MAX_LV,
  SOLDIER_HP_MAX_LV,
  UPG_MAX_LV,
} from './stages';
import type { CannonKey, HeroKey, MasteryKey, SkillKey, UpgradeKey } from './stages';
import type { CardKey, SynergyKey } from './cards';

export type StatKind = 'dmg' | 'hp' | 'spd' | 'rate' | 'troops' | 'prop' | 'boss' | 'gold' | 'dur' | 'cd';
export type FxKind = 'clone' | 'freeze' | 'blast' | 'chain' | 'charge' | 'warcry' | 'crit' | 'elite' | 'dot';

export interface Chip {
  k: StatKind;
  v: string;
  next?: string;
}
export interface Badge {
  k: FxKind;
  label: string;
}
export interface CardView {
  chips: Chip[];
  badges: Badge[];
}

const BASE: string = import.meta.env.BASE_URL || './';
export function uiImg(file: string, cls: string): string {
  return `<img class="${cls}" src="${BASE}assets/${file}" alt="" draggable="false" />`;
}

const STAT_TITLE: Record<StatKind, string> = {
  dmg: 'Damage',
  hp: 'Health',
  spd: 'Speed',
  rate: 'Fire rate',
  troops: 'Extra troops',
  prop: 'Props / castle',
  boss: 'Boss & elite',
  gold: 'Gold',
  dur: 'Duration',
  cd: 'Cooldown',
};

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const plusPct = (v: number): string => `+${Math.round(v * 100)}%`;
const plusPct1 = (v: number): string => `+${(v * 100).toFixed(1).replace(/\.0$/, '')}%`;
const secs = (v: number): string => `${v.toFixed(1).replace(/\.0$/, '')}s`;
const num1 = (v: number): string => v.toFixed(1).replace(/\.0$/, '');

/** Show `next` only when it differs (so maxed / locked items stay clean). */
function c(k: StatKind, v: string, next?: string | null): Chip {
  return next && next !== v ? { k, v, next } : { k, v };
}

export function renderChips(view: CardView): string {
  const chips = view.chips
    .slice(0, 3)
    .map(
      (ch) =>
        `<span class="st-chip" title="${STAT_TITLE[ch.k]}">${uiImg(`ui/stat-${ch.k}.webp`, 'st-ic')}<span>${ch.v}</span>${
          ch.next ? `<span class="st-next">▲${ch.next}</span>` : ''
        }</span>`,
    )
    .join('');
  const badges = view.badges
    .slice(0, 2)
    .map((b) => `<span class="fx-badge fx-${b.k}">${uiImg(`ui/fx-${b.k}.webp`, 'fx-ic')}<span>${b.label}</span></span>`)
    .join('');
  return `<div class="st-row">${chips}${badges}</div>`;
}

/** Chips row + full description (hidden; shown in the stat info popup on tap). `key` identifies the row. */
export function renderCard(view: CardView, detail: string, key: string): string {
  const esc = detail.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<div class="st-card" data-upg-more="${key}">${renderChips(view)}<span class="st-more" aria-hidden="true">ⓘ</span><div class="st-detail">${esc}</div></div>`;
}

// ── Stats tab ──
export function basicStatView(k: UpgradeKey, lv: number): CardView {
  const max = lv >= UPG_MAX_LV[k];
  const nx = (fn: (l: number) => string): string | null => (max ? null : fn(lv + 1));
  if (k === 'march') return { chips: [c('spd', plusPct(getMarchMult(lv) - 1), nx((l) => plusPct(getMarchMult(l) - 1)))], badges: [] };
  if (k === 'multi') return { chips: [c('troops', plusPct(getMultiChance(lv)), nx((l) => plusPct(getMultiChance(l))))], badges: [] };
  if (k === 'rope') return { chips: [c('prop', plusPct(getRopeDmg(lv) - 1), nx((l) => plusPct(getRopeDmg(l) - 1)))], badges: [] };
  return { chips: [c('gold', plusPct(getGoldMult(lv) - 1), nx((l) => plusPct(getGoldMult(l) - 1)))], badges: [] };
}

export function soldierHpView(lv: number): CardView {
  const max = lv >= SOLDIER_HP_MAX_LV;
  return { chips: [c('hp', `HP ${lv}`, max ? null : `${lv + 1}`)], badges: [] };
}

export function chargeCritView(lv: number): CardView {
  return {
    chips: [c('spd', plusPct1(getHeroAwakenBoost(lv)), lv >= MAX_AWAKEN_UPG_LV ? null : plusPct1(getHeroAwakenBoost(lv + 1)))],
    badges: [{ k: 'crit', label: `Crit ${pct(getChargeCritChance(lv))}` }],
  };
}

export function eliteGuardView(lv: number): CardView {
  return { chips: [], badges: [{ k: 'elite', label: `Elite ${pct(getEliteGuardChance(lv))}` }] };
}

/** `steps` = levels bought by one tap (×1 / ×5 / ×10), so the green value shows the total after that purchase. */
export function masteryView(k: MasteryKey, lv: number, steps = 1): CardView {
  const kind: StatKind = k === 'atk' ? 'dmg' : k === 'hp' ? 'hp' : 'gold';
  const max = lv >= MASTERY_MAX_LV;
  const to = Math.min(MASTERY_MAX_LV, lv + Math.max(1, Math.floor(steps)));
  return { chips: [c(kind, plusPct1(getMasteryBonus(k, lv)), max ? null : plusPct1(getMasteryBonus(k, to)))], badges: [] };
}

// ── Cannons ──
export function cannonView(id: CannonKey, lv: number, owned: boolean): CardView {
  const st = getCannonStats(id, lv);
  const nt = owned && lv < CANNON_MAX_LV ? getCannonStats(id, lv + 1) : null;
  const rate = c('rate', pct(st.rateMult), nt && pct(nt.rateMult));
  if (id === 'frost') {
    return {
      chips: [rate, c('troops', plusPct(st.bonusMulti), nt && plusPct(nt.bonusMulti))],
      badges: [{ k: 'freeze', label: `Slow -${pct(st.frostSlow)}` }],
    };
  }
  if (id === 'siege') {
    return {
      chips: [rate, c('hp', '×2'), c('prop', pct(st.propMult), nt && pct(nt.propMult))],
      badges: [{ k: 'blast', label: `Blast ${pct(st.siegeExplodeChance)}` }],
    };
  }
  const chips = [rate, c('prop', pct(st.propMult), nt && pct(nt.propMult))];
  if (st.bonusMulti > 0 || (nt && nt.bonusMulti > 0)) chips.push(c('troops', plusPct(st.bonusMulti), nt && plusPct(nt.bonusMulti)));
  const badges: Badge[] = st.royalCritChance > 0 ? [{ k: 'elite', label: `Elite ${pct(st.royalCritChance)}` }] : [];
  return { chips, badges };
}

// ── Heroes ──
export function heroView(id: HeroKey, lv: number, owned: boolean): CardView {
  const up = owned && lv < HERO_MAX_LV;
  if (id === 'lancer') {
    const ls = getLancerStats(lv);
    const ln = up ? getLancerStats(lv + 1) : null;
    return {
      chips: [
        c('hp', pct(ls.hpMult), ln && pct(ln.hpMult)),
        c('dmg', `+${num1(ls.dmgAdd)}`, ln && `+${num1(ln.dmgAdd)}`),
        c('boss', `×${ls.bossDmgMult.toFixed(2)}`),
      ],
      badges: [{ k: 'charge', label: 'Charge' }],
    };
  }
  const st = getHeroStats(id, lv);
  const nt = up ? getHeroStats(id, lv + 1) : null;
  if (id === 'archmage') {
    return {
      chips: [
        c('hp', pct(st.hpMult), nt && pct(nt.hpMult)),
        c('dmg', `+${num1(st.dmgAdd)}`, nt && `+${num1(nt.dmgAdd)}`),
        c('boss', `×${num1(st.bossDmgMult)}`),
      ],
      badges: [{ k: 'chain', label: `Chain ${st.chainCount}` }],
    };
  }
  if (id === 'bannerman') {
    return {
      chips: [
        c('dur', secs(st.bannerLifeSec), nt && secs(nt.bannerLifeSec)),
        c('prop', plusPct(st.propAuraBonus), nt && plusPct(nt.propAuraBonus)),
      ],
      badges: [
        { k: 'clone', label: `Clone ×${st.cloneCount}` },
        { k: 'warcry', label: 'War cry' },
      ],
    };
  }
  return {
    chips: [c('hp', pct(st.hpMult), nt && pct(nt.hpMult)), c('dmg', `+${num1(st.dmgAdd)}`, nt && `+${num1(nt.dmgAdd)}`)],
    badges: [],
  };
}

// ── Skills ──
export function skillView(id: SkillKey, lv: number, owned: boolean, evo: boolean): CardView {
  const def = SKILL_MAP[id];
  const st = getSkillStats(id, lv);
  const nt = owned && lv < SKILL_MAX_LV ? getSkillStats(id, lv + 1) : null;
  const evoBadge = (b: Badge): Badge[] => (evo ? [b] : []);
  if (id === 'freeze') {
    return {
      chips: [c('dur', secs(st.dur), nt && secs(nt.dur)), c('cd', secs(def.cd))],
      badges: [{ k: 'freeze', label: `Slow -${pct(st.freezeSlow)}` }, ...evoBadge({ k: 'blast', label: 'Shatter' })],
    };
  }
  if (id === 'poison') {
    return {
      chips: [c('dur', secs(st.dur)), c('dmg', `${num1(st.poisonTickDmg)}/tick`, nt && num1(nt.poisonTickDmg)), c('cd', secs(def.cd))],
      badges: [{ k: 'dot', label: evo ? 'Acid +20%' : 'Poison' }],
    };
  }
  if (id === 'snipe') {
    return {
      chips: [
        c('boss', `${(st.snipeBossPct * 100).toFixed(1)}%`, nt && `${(nt.snipeBossPct * 100).toFixed(1)}%`),
        c('cd', secs(st.snipeCd), nt && secs(nt.snipeCd)),
      ],
      badges: evoBadge({ k: 'chain', label: 'Follow-up' }),
    };
  }
  return {
    chips: [c('dmg', `×${st.meteorCount}`, nt && `×${nt.meteorCount}`), c('boss', '×2'), c('cd', secs(def.cd))],
    badges: evoBadge({ k: 'dot', label: 'Burn' }),
  };
}

// ── Tactic cards (battle draft, HUD, codex) ──
// Values mirror BattleScene.applyCard; keep them in sync when tuning a card.
export interface TacticView extends CardView {
  /** One short line for what the chips can't say. */
  note: string;
}

export function tacticView(id: CardKey): TacticView {
  switch (id) {
    case 'explosive':
      return { chips: [c('dmg', '40%')], badges: [{ k: 'blast', label: 'Blast 18%' }], note: 'On kill: small blast hits nearby enemies' };
    case 'rapid_fire':
      return { chips: [c('rate', '+15%')], badges: [], note: 'Cannon fires faster' };
    case 'extra_volley':
      return { chips: [c('troops', '+35%')], badges: [], note: 'Multi-shot chance' };
    case 'prop_breaker':
      return { chips: [c('prop', '+30%')], badges: [], note: 'Castle damage +15%' };
    case 'skill_haste':
      return { chips: [c('cd', '-20%')], badges: [], note: 'Skills on cooldown recharge 35% now' };
    case 'instant_hero':
      return { chips: [], badges: [], note: 'Your equipped hero joins an open lane now' };
    case 'instant_barrage':
      return { chips: [], badges: [{ k: 'blast', label: '3 bombs' }], note: 'Drops on the densest crowd' };
    case 'chill_aura':
      return { chips: [], badges: [{ k: 'freeze', label: 'Slow -12%' }], note: 'All enemies, for the whole battle' };
    case 'gold_rush':
      return { chips: [c('gold', '+25%')], badges: [], note: 'Gold from kills and the castle' };
    default:
      return { chips: [c('spd', '+15%'), c('hp', '+20%')], badges: [], note: 'Troops move faster · heroes & rams get HP' };
  }
}

export function synergyView(id: SynergyKey): TacticView {
  switch (id) {
    case 'firestorm':
      return { chips: [c('dmg', '70%')], badges: [{ k: 'blast', label: 'Blast 35%' }, { k: 'chain', label: 'Chain 1' }], note: 'Bigger blasts that chain once' };
    case 'cavalry':
      return { chips: [c('troops', '+20%'), c('dmg', '+35%')], badges: [{ k: 'charge', label: 'Knockback' }], note: 'Extra troop through the choke · first clash hits hard' };
    case 'absolute_zero':
      return { chips: [], badges: [{ k: 'freeze', label: 'Slow -30%' }], note: 'Frost wave at the choke every 6s' };
    case 'orbital_strike':
      return { chips: [c('prop', '+20%')], badges: [{ k: 'blast', label: 'Every 8.5s' }], note: 'Castle +20% · homing strike' };
    default:
      return { chips: [c('gold', '×2')], badges: [{ k: 'elite', label: 'Awakened' }], note: 'Hero with lifesteal · support every 20s' };
  }
}
