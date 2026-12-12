export type CardKey =
  | 'explosive'
  | 'rapid_fire'
  | 'extra_volley'
  | 'prop_breaker'
  | 'skill_haste'
  | 'instant_hero'
  | 'instant_barrage'
  | 'chill_aura'
  | 'gold_rush'
  | 'swift_march';

export interface TacticalCardDef {
  id: CardKey;
  icon: string;
  name: string;
  tag: string;
  desc: string;
  tone: 'atk' | 'util' | 'inst';
  /** Card art under public/assets/ ('@hero' = the equipped hero's sprite). */
  art: string;
}

export const TACTICAL_CARDS: TacticalCardDef[] = [
  {
    id: 'explosive',
    icon: '💥',
    name: 'Blast Troops',
    tag: 'ATTACK',
    desc: '18% chance on kill: 26px blast (40% troop HP dmg)',
    tone: 'atk',
    art: 'ui/tc-explosive.webp',
  },
  {
    id: 'rapid_fire',
    icon: '⚡',
    name: 'Rapid Fire',
    tag: 'ATTACK',
    desc: 'Cannon fire rate +15%',
    tone: 'atk',
    art: 'ui/tc-rapid_fire.webp',
  },
  {
    id: 'extra_volley',
    icon: '👥',
    name: 'Reinforcements',
    tag: 'ATTACK',
    desc: 'Multi-shot chance +35%',
    tone: 'atk',
    art: 'ui/tc-extra_volley.webp',
  },
  {
    id: 'prop_breaker',
    icon: '🪓',
    name: 'Siege Crusher',
    tag: 'ATTACK',
    desc: 'Prop dmg +30% · Castle dmg +15%',
    tone: 'atk',
    art: 'ui/tc-prop_breaker.webp',
  },
  {
    id: 'skill_haste',
    icon: '⏱️',
    name: 'Tactical Haste',
    tag: 'TACTIC',
    desc: 'Skill CD -20% · current CDs cut 35% now',
    tone: 'util',
    art: 'ui/tc-skill_haste.webp',
  },
  {
    id: 'instant_hero',
    icon: '🛡️',
    name: 'Hero Backup',
    tag: 'INSTANT',
    desc: 'Deploy your equipped hero to an open lane now',
    tone: 'inst',
    art: '@hero',
  },
  {
    id: 'instant_barrage',
    icon: '☄️',
    name: 'Air Strike',
    tag: 'INSTANT',
    desc: '3 staggered bombs on the densest crowd',
    tone: 'inst',
    art: 'ui/tc-instant_barrage.webp',
  },
  {
    id: 'chill_aura',
    icon: '❄️',
    name: 'Cold Front',
    tag: 'TACTIC',
    desc: 'All enemies permanently -12% speed',
    tone: 'util',
    art: 'ui/tc-chill_aura.webp',
  },
  {
    id: 'gold_rush',
    icon: '🪙',
    name: 'Gold Plunder',
    tag: 'TACTIC',
    desc: 'Gold from kills & castle +25%',
    tone: 'util',
    art: 'ui/tc-gold_rush.webp',
  },
  {
    id: 'swift_march',
    icon: '🏃',
    name: 'Forced March',
    tag: 'ATTACK',
    desc: 'Troop speed +15% · Hero & ram HP +20%',
    tone: 'atk',
    art: 'ui/tc-swift_march.webp',
  },
];

export const CARD_MAP: Record<CardKey, TacticalCardDef> = {
  explosive: TACTICAL_CARDS[0],
  rapid_fire: TACTICAL_CARDS[1],
  extra_volley: TACTICAL_CARDS[2],
  prop_breaker: TACTICAL_CARDS[3],
  skill_haste: TACTICAL_CARDS[4],
  instant_hero: TACTICAL_CARDS[5],
  instant_barrage: TACTICAL_CARDS[6],
  chill_aura: TACTICAL_CARDS[7],
  gold_rush: TACTICAL_CARDS[8],
  swift_march: TACTICAL_CARDS[9],
};

export type SynergyKey =
  | 'firestorm'
  | 'cavalry'
  | 'absolute_zero'
  | 'orbital_strike'
  | 'golden_crusade';

export interface SynergyDef {
  id: SynergyKey;
  pair: [CardKey, CardKey];
  icon: string;
  name: string;
  desc: string;
  /** Synergy art under public/assets/. */
  art: string;
}

export const CARD_SYNERGIES: SynergyDef[] = [
  {
    id: 'firestorm',
    pair: ['explosive', 'rapid_fire'],
    icon: '🌋',
    name: 'Chain Firestorm',
    desc: 'Blast 35% · radius 38 · 70% troop HP dmg + 1 chain blast on kill',
    art: 'ui/syn-firestorm.webp',
  },
  {
    id: 'cavalry',
    pair: ['extra_volley', 'swift_march'],
    icon: '⚔️',
    name: 'Royal Cavalry Charge',
    desc: '20% +1 troop through the choke + 35% bonus dmg & knockback on first clash',
    art: 'ui/syn-cavalry.webp',
  },
  {
    id: 'absolute_zero',
    pair: ['chill_aura', 'skill_haste'],
    icon: '🧊',
    name: 'Absolute Zero Ward',
    desc: 'Enemy slow -30% + frost wave at the choke every 6s (stage-scaled dmg)',
    art: 'ui/syn-absolute_zero.webp',
  },
  {
    id: 'orbital_strike',
    pair: ['prop_breaker', 'instant_barrage'],
    icon: '💣',
    name: 'Orbital Bombardment',
    desc: 'Prop & castle dmg +20% + homing strike every 8.5s',
    art: 'ui/syn-orbital_strike.webp',
  },
  {
    id: 'golden_crusade',
    pair: ['instant_hero', 'gold_rush'],
    icon: '👑',
    name: 'Golden Crusade',
    desc: 'Awakened hero deploys + 2× gold & lifesteal + support every 20s',
    art: 'ui/syn-golden_crusade.webp',
  },
];

export function findNewSynergies(activeCards: CardKey[], activeSynergies: SynergyKey[]): SynergyDef[] {
  const out: SynergyDef[] = [];
  for (let i = 0; i < CARD_SYNERGIES.length; i++) {
    const syn = CARD_SYNERGIES[i];
    if (activeSynergies.includes(syn.id)) continue;
    if (activeCards.includes(syn.pair[0]) && activeCards.includes(syn.pair[1])) {
      out.push(syn);
    }
  }
  return out;
}

export function getSynergyMatchFor(
  cardId: CardKey,
  activeCards: CardKey[],
  activeSynergies: SynergyKey[],
): SynergyDef | null {
  for (let i = 0; i < CARD_SYNERGIES.length; i++) {
    const syn = CARD_SYNERGIES[i];
    if (activeSynergies.includes(syn.id)) continue;
    if (syn.pair[0] === cardId && activeCards.includes(syn.pair[1])) return syn;
    if (syn.pair[1] === cardId && activeCards.includes(syn.pair[0])) return syn;
  }
  return null;
}

export function pickTacticalCards(
  exclude: CardKey[],
  count = 3,
  synergyUnlocked = false,
  activeSynergies: SynergyKey[] = [],
): TacticalCardDef[] {
  const pool = TACTICAL_CARDS.filter((c) => !exclude.includes(c.id));
  const src = pool.length >= count ? pool.slice() : TACTICAL_CARDS.slice();

  const picked: TacticalCardDef[] = [];
  if (synergyUnlocked && exclude.length > 0) {
    const partners = src.filter((c) => getSynergyMatchFor(c.id, exclude, activeSynergies) !== null);
    if (partners.length > 0 && Math.random() < 0.7) {
      const chosen = partners[(Math.random() * partners.length) | 0];
      picked.push(chosen);
      const idx = src.indexOf(chosen);
      if (idx >= 0) src.splice(idx, 1);
    }
  }

  for (let i = src.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = src[i];
    src[i] = src[j];
    src[j] = tmp;
  }

  while (picked.length < count && src.length > 0) {
    const next = src.pop();
    if (next) picked.push(next);
  }

  // Shuffle final hand so the partner card is not always in slot 0
  for (let i = picked.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = picked[i];
    picked[i] = picked[j];
    picked[j] = tmp;
  }
  return picked;
}
