import { W, H, MAP_TOP, FONT, projectPoint, unitPerspScale, wallBounds, rRect, formatCompactNum, tpx } from './stages';
import type { StageSpec } from './stages';
import { drawGate } from './renderMap';
import { SIEGE_GATE_Y } from './types';
import type {
  RedUnit,
  HeroUnit,
  RamUnit,
  PoisonCloud,
  CastleVolley,
  BombDropFx,
  TracerFx,
  RingFx,
  PopFx,
  GoldGoblinState,
} from './types';

export interface CastleRenderState {
  spec: StageSpec;
  castleHP: number;
  castleMaxHP: number;
  castleFlash: number;
  timeSec: number;
  castleImg?: HTMLImageElement | null;
  bossGuarded?: boolean;
}

export interface OverlayActor {
  y: number;
  kind: 'boss' | 'elite' | 'bomber' | 'miniGolem' | 'hero' | 'ram';
  boss?: RedUnit;
  hero?: HeroUnit;
  ram?: RamUnit;
}

export interface DynamicOverlayState {
  actors: OverlayActor[];
  poisonClouds: PoisonCloud[];
  castleVolleys: CastleVolley[];
  bombs: BombDropFx[];
  tracers: TracerFx[];
  rings: RingFx[];
  pops: PopFx[];
  freezeTimer: number;
  timeSec: number;
  movingBanner?: { x: number; halfW: number; y: number } | null;
  boostedGate?: { x1: number; x2: number; y: number; lbl: string } | null;
  goblin?: GoldGoblinState | null;
  skipGoblinBody?: boolean;
  skipActorBody?: {
    giant?: boolean;
    overlord?: boolean;
    behemoth?: boolean;
    summoner?: boolean;
    colossus?: boolean;
    golem?: boolean;
    miniGolem?: boolean;
    elite?: boolean;
    bomber?: boolean;
    paladin?: boolean;
    archmage?: boolean;
    bannerman?: boolean;
    lancer?: boolean;
    ram?: boolean;
  };
  bannerMovingImg?: HTMLImageElement | null;
  bannerBoostImg?: HTMLImageElement | null;
  gateArchImg?: HTMLImageElement | null;
}

export function drawSiegeBoss(ctx: CanvasRenderingContext2D, bs: RedUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(bs.x, bs.y);
  const s = unitPerspScale(p.s);
  if (!skipBody) {
  const bob = Math.abs(Math.sin(timeSec * 6.5)) * 2.2;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // Foreshortened ground shadow & pulsing crimson war-ring
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 19, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(239,68,68,0.68)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const pr = 21 + Math.sin(timeSec * 8) * 1.8;
  ctx.ellipse(0, 2, pr, pr * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(0, -bob);

  // Heavy armored legs/boots
  ctx.fillStyle = '#111827';
  rRect(ctx, -11, -7, 8, 9, 2.5);
  ctx.fill();
  rRect(ctx, 3, -7, 8, 9, 2.5);
  ctx.fill();

  // Massive war-hammer held on right side
  ctx.save();
  ctx.translate(15, -16);
  ctx.rotate(0.28 + Math.sin(timeSec * 6.5) * 0.12);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-2, -16, 4, 24);
  ctx.fillStyle = '#334155';
  rRect(ctx, -8, -22, 16, 10, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // Barrel-chested 2.5D armored torso
  const chestGrad = ctx.createLinearGradient(-15, -26, 15, -4);
  chestGrad.addColorStop(0, '#ef4444');
  chestGrad.addColorStop(0.55, '#b91c1c');
  chestGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = chestGrad;
  rRect(ctx, -15, -25, 30, 21, 7);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Iron belt & skull buckle
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-15, -10, 30, 4.5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-4, -11, 8, 6);

  // Spiked shoulder pauldrons
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.ellipse(-15, -21, 6.5, 5.2, -0.25, 0, Math.PI * 2);
  ctx.ellipse(15, -21, 6.5, 5.2, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brutal horned head
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(-9, -31);
  ctx.lineTo(-19, -42);
  ctx.lineTo(-4, -36);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, -31);
  ctx.lineTo(19, -42);
  ctx.lineTo(4, -36);
  ctx.closePath();
  ctx.fill();

  const headGrad = ctx.createRadialGradient(-3, -34, 1.5, 0, -31, 11);
  headGrad.addColorStop(0, '#f87171');
  headGrad.addColorStop(0.6, '#b91c1c');
  headGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -31, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Glowing eyes
  ctx.fillStyle = '#0f172a';
  rRect(ctx, -7, -33, 14, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-5.2, -32, 3.6, 2.8);
  ctx.fillRect(1.6, -32, 3.6, 2.8);

  ctx.restore();
  }

  // Boss HP Bar
  const barW = 42 * s;
  const barH = Math.max(5, 6.5 * s);
  const by = Math.max(96, p.y - 50 * s);
  ctx.fillStyle = '#0f172a';
  rRect(ctx, p.x - barW * 0.5 - 1, by - 1, barW + 2, barH + 2, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(p.x - barW * 0.5, by, barW * Math.max(0, Math.min(1, bs.hp / Math.max(1, bs.maxHp))), barH);
}


export function drawOverlordBoss(ctx: CanvasRenderingContext2D, bs: RedUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(bs.x, bs.y);
  const s = unitPerspScale(p.s);
  const t = timeSec;
  if (!skipBody) {
  const floatBob = Math.sin(t * 4.6) * 2.4;
  const wingFlare = Math.sin(t * 5.2) * 3.2;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // 1. Foreshortened Dark Void Runic Ground Circle
  ctx.fillStyle = 'rgba(15, 6, 32, 0.56)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 27, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, 3);
  ctx.scale(1, 0.5);
  ctx.rotate(t * 1.45);
  ctx.strokeStyle = 'rgba(192,132,252,0.85)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(244,63,94,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  // 4 glowing arcane diamonds orbiting the sigil
  ctx.fillStyle = '#f0abfc';
  for (let k = 0; k < 4; k++) {
    const ang = k * Math.PI * 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * 29, Math.sin(ang) * 29, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.translate(0, -floatBob);

  // 2. Twin Jagged Obsidian-Crimson Spectral Wings / War Mantle
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    // Crimson-violet glowing wing membrane
    const wGrad = ctx.createLinearGradient(8, -32, 34, -12);
    wGrad.addColorStop(0, '#581c87');
    wGrad.addColorStop(0.5, '#be123c');
    wGrad.addColorStop(1, '#f43f5e');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(8, -28);
    ctx.lineTo(31 + wingFlare, -44 - wingFlare * 0.4);
    ctx.lineTo(25 + wingFlare * 0.6, -24);
    ctx.lineTo(34 + wingFlare * 0.8, -19);
    ctx.lineTo(19, -9);
    ctx.lineTo(10, -14);
    ctx.closePath();
    ctx.fill();
    // Sharp obsidian wing spine rim
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(10, -28);
    ctx.lineTo(30 + wingFlare, -43 - wingFlare * 0.4);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Flowing Tattered Obsidian Cloak behind legs
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.lineTo(14, -18);
  ctx.lineTo(19, 3);
  ctx.lineTo(8, -1);
  ctx.lineTo(0, 5);
  ctx.lineTo(-8, -1);
  ctx.lineTo(-19, 3);
  ctx.closePath();
  ctx.fill();

  // 4. Armored Greaves
  ctx.fillStyle = '#1e1b4b';
  rRect(ctx, -10.5, -9, 7.2, 11, 2.2);
  ctx.fill();
  rRect(ctx, 3.3, -9, 7.2, 11, 2.2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(-10, -8, 6.2, 5);
  ctx.strokeRect(3.8, -8, 6.2, 5);

  // 5. Runic Crimson-Plasma Greatsword angled menacingly forward
  ctx.save();
  ctx.translate(18, -18);
  ctx.rotate(0.42 + Math.sin(t * 4.5) * 0.08);
  // Glowing plasma aura around blade (fast outer stroke instead of CPU shadowBlur)
  const bladeGrad = ctx.createLinearGradient(0, -34, 0, 2);
  bladeGrad.addColorStop(0, '#fef08a');
  bladeGrad.addColorStop(0.35, '#fb7185');
  bladeGrad.addColorStop(1, '#7e22ce');
  ctx.fillStyle = bladeGrad;
  ctx.beginPath();
  ctx.moveTo(0, -35);
  ctx.lineTo(5.5, -25);
  ctx.lineTo(3.8, 0);
  ctx.lineTo(-3.8, 0);
  ctx.lineTo(-5.5, -25);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(244,63,94,0.45)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fill();
  // Inner obsidian rune fuller
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(-1.4, -27, 2.8, 25);
  // Gold ornate crossguard & grip
  ctx.fillStyle = '#fbbf24';
  rRect(ctx, -8.5, -1.5, 17, 4, 1.5);
  ctx.fill();
  ctx.fillStyle = '#312e81';
  ctx.fillRect(-2, 2.5, 4, 9);
  ctx.restore();

  // 6. Sleek Sculpted Obsidian-Gold Plate Torso
  const armorGrad = ctx.createLinearGradient(0, -33, 0, -6);
  armorGrad.addColorStop(0, '#312e81');
  armorGrad.addColorStop(0.45, '#1e1b4b');
  armorGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = armorGrad;
  ctx.beginPath();
  ctx.moveTo(-16, -30);
  ctx.lineTo(16, -30);
  ctx.lineTo(12, -7);
  ctx.lineTo(0, -3);
  ctx.lineTo(-12, -7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Glowing Molten Abyssal Chest Core
  const corePulse = 0.78 + Math.sin(t * 9) * 0.22;
  ctx.fillStyle = `rgba(244,63,94,${corePulse})`;
  ctx.beginPath();
  ctx.moveTo(0, -25.5);
  ctx.lineTo(5.5, -19.5);
  ctx.lineTo(0, -13.5);
  ctx.lineTo(-5.5, -19.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -19.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 7. Layered Spiked Royal Shoulder Pauldrons
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(10, -32);
    ctx.lineTo(24, -36);
    ctx.lineTo(22, -23);
    ctx.lineTo(11, -21);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Shoulder crimson gem
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(17, -28.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Crowned Demon-Knight Obsidian Helm & Sweeping Curved Horns
  // Twin sweeping curved horns (obsidian base -> crimson-gold tips)
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    const hornGrad = ctx.createLinearGradient(7, -38, 22, -55);
    hornGrad.addColorStop(0, '#1e1b4b');
    hornGrad.addColorStop(0.6, '#be123c');
    hornGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = hornGrad;
    ctx.beginPath();
    ctx.moveTo(7, -39);
    ctx.quadraticCurveTo(21, -42, 23, -55);
    ctx.quadraticCurveTo(15, -49, 10, -45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Crown centerpiece crest
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(4.5, -43);
  ctx.lineTo(-4.5, -43);
  ctx.closePath();
  ctx.fill();

  // Angular obsidian helmet face
  const helmGrad = ctx.createLinearGradient(0, -47, 0, -29);
  helmGrad.addColorStop(0, '#312e81');
  helmGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -41);
  ctx.lineTo(0, -47);
  ctx.lineTo(10, -41);
  ctx.lineTo(8.5, -31);
  ctx.lineTo(0, -27.5);
  ctx.lineTo(-8.5, -31);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Blazing V-shaped Visor Eyes
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.moveTo(-7.5, -38);
  ctx.lineTo(0, -35.2);
  ctx.lineTo(7.5, -38);
  ctx.lineTo(6.5, -33.8);
  ctx.lineTo(0, -32.2);
  ctx.lineTo(-6.5, -33.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(-6.2, -37.2);
  ctx.lineTo(-1.4, -35.5);
  ctx.lineTo(-5.2, -34.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6.2, -37.2);
  ctx.lineTo(1.4, -35.5);
  ctx.lineTo(5.2, -34.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  }

  // 9. Styled Boss Nameplate & Gradient HP Bar
  const isColossus = bs.bossType === 'colossus';
  const isGolem = bs.bossType === 'golem';
  const isBigRaid = isColossus || isGolem;
  const isBehemoth = bs.bossType === 'behemoth';
  const isSummoner = bs.bossType === 'summoner';
  const barW = isBigRaid ? Math.min(176, 152 * s) : (isBehemoth ? 76 : 54) * s;
  const barH = isBigRaid ? Math.max(8, 9.5 * s) : Math.max(6, 7.2 * s);
  // Colossus/Golem (fixed) labels sit below their feet to avoid the top HUD
  const footTop = p.y + 8 * s;
  const titleY = isBigRaid ? footTop + 10 * s : 0;
  const by = isBigRaid
    ? footTop + 14 * s
    : isBehemoth
      ? Math.max(96, p.y - 142 * s)
      : Math.max(102, p.y - (isSummoner ? 74 : 62) * s);
  const title = isGolem
    ? bs.bossPhase === 'crack'
      ? `💥 CRACK! ${Math.max(0, bs.bossPhaseT ?? 0).toFixed(1)}s · ×1.35`
      : '🗿 Ancient Golem'
    : isColossus
      ? bs.bossPhase === 'recover'
        ? `⚡ WEAK! ${Math.max(0, bs.bossPhaseT ?? 0).toFixed(1)}s · ×1.5`
        : '👁️ Abyss Colossus'
      : isBehemoth
        ? bs.bossPhase === 'recover'
          ? '🌋 Lava Behemoth (WEAK!)'
          : '🌋 Lava Behemoth'
        : isSummoner
          ? '🔮 Void Summoner'
          : '👑 Abyss Overlord';
  const titleCol = isGolem
    ? bs.bossPhase === 'crack'
      ? '#fde047'
      : '#fdba74'
    : isColossus
      ? bs.bossPhase === 'recover'
        ? '#fef08a'
        : '#e9d5ff'
      : isBehemoth
        ? bs.bossPhase === 'recover'
          ? '#fef08a'
          : '#fdba74'
        : isSummoner
          ? '#e9d5ff'
          : '#f5d0fe';

  if (isBigRaid) {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.58)';
    rRect(ctx, p.x - barW * 0.5 - 8, footTop - 2 * s, barW + 16, barH + 28 * s, 6);
    ctx.fill();
  }
  const tY = isBigRaid ? titleY : by - 5 * s;
  ctx.font = `900 ${tpx(Math.max(isBigRaid ? 11 : 9.5, Math.round((isBigRaid ? 12.5 : 11) * s)))}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3.2;
  ctx.strokeText(title, p.x, tY);
  ctx.fillStyle = titleCol;
  ctx.fillText(title, p.x, tY);

  ctx.fillStyle = '#09090b';
  rRect(ctx, p.x - barW * 0.5 - 1.5, by - 1.5, barW + 3, barH + 3, 3.5);
  ctx.fill();
  ctx.strokeStyle = isGolem
    ? bs.bossPhase === 'crack'
      ? '#fde047'
      : '#f97316'
    : isColossus
      ? bs.bossPhase === 'recover'
        ? '#fde047'
        : '#c084fc'
      : isBehemoth
        ? '#f97316'
        : isSummoner
          ? '#c084fc'
          : '#fbbf24';
  ctx.lineWidth = isBigRaid ? 1.6 : 1.2;
  ctx.stroke();

  const fillW = barW * Math.max(0, Math.min(1, bs.hp / Math.max(1, bs.maxHp)));
  if (fillW > 0.5) {
    const hpGrad = ctx.createLinearGradient(p.x - barW * 0.5, by, p.x + barW * 0.5, by);
    if (isGolem) {
      if (bs.bossPhase === 'crack') {
        hpGrad.addColorStop(0, '#f59e0b');
        hpGrad.addColorStop(0.55, '#fde047');
        hpGrad.addColorStop(1, '#fef9c3');
      } else {
        hpGrad.addColorStop(0, '#78350f');
        hpGrad.addColorStop(0.55, '#d97706');
        hpGrad.addColorStop(1, '#fb923c');
      }
    } else if (isColossus) {
      if (bs.bossPhase === 'recover') {
        hpGrad.addColorStop(0, '#f59e0b');
        hpGrad.addColorStop(0.55, '#fde047');
        hpGrad.addColorStop(1, '#fef9c3');
      } else {
        hpGrad.addColorStop(0, '#581c87');
        hpGrad.addColorStop(0.55, '#a855f7');
        hpGrad.addColorStop(1, '#f43f5e');
      }
    } else if (isBehemoth) {
      hpGrad.addColorStop(0, '#dc2626');
      hpGrad.addColorStop(0.55, '#f97316');
      hpGrad.addColorStop(1, '#fde047');
    } else if (isSummoner) {
      hpGrad.addColorStop(0, '#581c87');
      hpGrad.addColorStop(0.55, '#a855f7');
      hpGrad.addColorStop(1, '#f0abfc');
    } else {
      hpGrad.addColorStop(0, '#a855f7');
      hpGrad.addColorStop(0.55, '#e11d48');
      hpGrad.addColorStop(1, '#fbbf24');
    }
    ctx.fillStyle = hpGrad;
    rRect(ctx, p.x - barW * 0.5, by, fillW, barH, 2);
    ctx.fill();
  }

  if (isBigRaid) {
    const hpTxt = `${formatCompactNum(Math.max(0, Math.ceil(bs.hp)))} / ${formatCompactNum(Math.max(0, Math.ceil(bs.maxHp)))}`;
    ctx.font = `900 ${tpx(Math.max(9.5, Math.round(10.5 * s)))}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.8;
    ctx.strokeText(hpTxt, p.x, by + barH + 10.5 * s);
    ctx.fillStyle = bs.bossPhase === 'recover' || bs.bossPhase === 'crack' ? '#fef08a' : '#f8fafc';
    ctx.fillText(hpTxt, p.x, by + barH + 10.5 * s);
  }
}


export function drawPaladinHero(ctx: CanvasRenderingContext2D, hr: HeroUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(hr.x, hr.y);
  const s = unitPerspScale(p.s);
  const t = timeSec;
  const bob = Math.abs(Math.sin(t * 7.2)) * 2.2;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // Foreshortened holy aura ground ring
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, 2);
  ctx.scale(1, 0.52);
  ctx.rotate(t * 2.4);
  ctx.strokeStyle = hr.awk ? '#fde047' : '#60a5fa';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Golden sweeping cleave slash arc
  if (hr.sw > 0) {
    ctx.save();
    ctx.scale(1, 0.65);
    ctx.strokeStyle = `rgba(254,240,138,${hr.sw})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, -18, 42, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.restore();
  }

  if (!skipBody) {
  ctx.translate(0, -bob);

  // Greatsword swinging ahead
  ctx.save();
  ctx.translate(10, -20);
  ctx.rotate(-0.85 + (1 - hr.sw) * 1.45);
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(3.5, -26);
  ctx.lineTo(2.8, -4);
  ctx.lineTo(-2.8, -4);
  ctx.lineTo(-3.5, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-7, -5, 14, 3.5);
  ctx.restore();

  // Boots
  ctx.fillStyle = '#1e293b';
  rRect(ctx, -8.5, -6, 6, 7.5, 2);
  ctx.fill();
  rRect(ctx, 2.5, -6, 6, 7.5, 2);
  ctx.fill();

  // 2.5D Royal Blue Flowing Cape (rear view charging up-field!)
  const capeWave = Math.sin(t * 9) * 2.5;
  const capeGrad = ctx.createLinearGradient(0, -24, 0, 2);
  capeGrad.addColorStop(0, '#3b82f6');
  capeGrad.addColorStop(0.5, '#1d4ed8');
  capeGrad.addColorStop(1, '#172554');
  ctx.fillStyle = capeGrad;
  ctx.beginPath();
  ctx.moveTo(-12, -23);
  ctx.lineTo(12, -23);
  ctx.lineTo(15 + capeWave, 1);
  ctx.lineTo(-15 + capeWave * 0.5, 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Silver-Gold Armored Shoulders & Kite Shield
  ctx.fillStyle = '#e2e8f0';
  rRect(ctx, -12, -26, 24, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(-13, -22, 5.2, 4.4, 0, 0, Math.PI * 2);
  ctx.ellipse(13, -22, 5.2, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kite shield on left arm
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-18, -22);
  ctx.lineTo(-9, -22);
  ctx.lineTo(-9.5, -10);
  ctx.lineTo(-13.5, -6);
  ctx.lineTo(-17.5, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (hr.heroType === 'archmage') {
    // Fallback Storm Archmage wizard silhouette + glowing lightning staff
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(-8, -24);
    ctx.lineTo(8, -24);
    ctx.lineTo(12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-11, -26);
    ctx.lineTo(0, -44);
    ctx.lineTo(11, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(11, 2);
    ctx.lineTo(14, -36);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(14, -38, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (hr.heroType === 'bannerman') {
    // Fallback Royal Bannerman armored body + tall royal golden standard
    ctx.fillStyle = '#1d4ed8';
    rRect(ctx, -10, -24, 20, 24, 4);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.lineTo(10, -52);
    ctx.stroke();
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(10, -50, 16, 14);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(10, -50, 16, 14);
  } else if (hr.heroType === 'lancer') {
    // Fallback Gale Lancer emerald-silver armor + long charging spear
    ctx.fillStyle = '#065f46';
    rRect(ctx, -10, -24, 20, 24, 4);
    ctx.fill();
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(13, -52);
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.moveTo(13, -60);
    ctx.lineTo(17, -48);
    ctx.lineTo(9, -48);
    ctx.closePath();
    ctx.fill();
  } else {
  // 3D Plumed Paladin Helmet
  const helmGrad = ctx.createRadialGradient(-2.5, -33, 1.2, 0, -30, 9.5);
  helmGrad.addColorStop(0, '#ffffff');
  helmGrad.addColorStop(0.6, '#cbd5e1');
  helmGrad.addColorStop(1, '#475569');
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(0, -30, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-5.5, -36, 11, 3.5);
  ctx.fillStyle = hr.awk ? '#fde047' : '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, -40, 3.2, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  }

  }
  ctx.restore();

  const barW = 38 * s;
  const hy = hr.heroType === 'bannerman' ? Math.max(94, p.y - 58 * s) : Math.max(98, p.y - 49 * s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(p.x - barW * 0.5 - 1, hy - 1, barW + 2, 6);
  const ratio = Math.max(0, Math.min(1, hr.hp / Math.max(1, hr.max)));
  if (hr.heroType === 'archmage') {
    ctx.fillStyle = '#38bdf8';
  } else if (hr.heroType === 'bannerman') {
    if (ratio <= 0.3) {
      ctx.fillStyle = '#fb923c';
    } else {
      const g = ctx.createLinearGradient(p.x - barW * 0.5, hy, p.x + barW * 0.5, hy);
      g.addColorStop(0, '#2563eb');
      g.addColorStop(0.55, '#f59e0b');
      g.addColorStop(1, '#fef08a');
      ctx.fillStyle = g;
    }
  } else if (hr.heroType === 'lancer') {
    const g = ctx.createLinearGradient(p.x - barW * 0.5, hy, p.x + barW * 0.5, hy);
    g.addColorStop(0, '#10b981');
    g.addColorStop(1, '#6ee7b7');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = '#facc15';
  }
  ctx.fillRect(p.x - barW * 0.5, hy, barW * ratio, 4);
  if (hr.furyTimer && hr.furyTimer > 0) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x - barW * 0.5 - 1.5, hy - 1.5, barW + 3, 7);
  }
}


export function drawSiegeCastle(ctx: CanvasRenderingContext2D, st: CastleRenderState): void {
  const nb = wallBounds(4, MAP_TOP);
  const pFL = projectPoint(nb[0] - 8, MAP_TOP);
  const pFR = projectPoint(nb[1] + 8, MAP_TOP);
  const pGate = projectPoint(210, SIEGE_GATE_Y);
  const fortW = pFR.x - pFL.x;
  const fortY = pGate.y + 4;
  const fortH = 44;
  const isSiege = st.spec.isSiege;
  const ratio = isSiege ? Math.max(0, Math.min(1, st.castleHP / Math.max(1, st.castleMaxHP))) : 1;

  let drawX = pFL.x;
  let drawY = fortY - fortH;
  let drawW = fortW;
  let drawH = fortH + 4;

  ctx.save();
  if (st.castleImg) {
    const img = st.castleImg;
    drawW = Math.min(W - 4, fortW + 84);
    drawH = Math.min(126, drawW * (img.height / Math.max(1, img.width)));
    drawX = W * 0.5 - drawW * 0.5;
    drawY = Math.max(88, pGate.y + 4 - drawH);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    // Main Citadel Wall
    const wallGrad = ctx.createLinearGradient(0, fortY - fortH, 0, fortY);
    wallGrad.addColorStop(0, '#64748b');
    wallGrad.addColorStop(0.5, '#334155');
    wallGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(pFL.x, fortY - fortH, fortW, fortH + 4);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(pFL.x, fortY - fortH, fortW, fortH + 4);

    // Golden-bronze Battlement Crenellations
    ctx.fillStyle = '#94a3b8';
    for (let bx = pFL.x + 2; bx < pFR.x - 6; bx += 13) {
      ctx.fillRect(bx, fortY - fortH - 7, 8, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bx, fortY - fortH - 7, 8, 2);
      ctx.fillStyle = '#94a3b8';
    }

    // Twin Citadel Keep Towers
    for (const tx of [pFL.x + 4, pFR.x - 4]) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx - 16, fortY - fortH - 22, 32, fortH + 26);
      ctx.fillStyle = '#475569';
      ctx.fillRect(tx - 14, fortY - fortH - 20, 22, fortH + 22);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(tx, fortY - fortH - 42);
      ctx.lineTo(tx + 19, fortY - fortH - 20);
      ctx.lineTo(tx - 19, fortY - fortH - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(tx, fortY - fortH - 42);
      ctx.lineTo(tx + 4, fortY - fortH - 20);
      ctx.lineTo(tx - 19, fortY - fortH - 20);
      ctx.closePath();
      ctx.fill();
    }

    // Center Imperial Iron Gate (cracks visually as castleHP drops)
    const gx = W * 0.5;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(gx, fortY - 14, 24, Math.PI, 0);
    ctx.lineTo(gx + 24, fortY + 4);
    ctx.lineTo(gx - 24, fortY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, fortY - 14, 24, Math.PI, 0);
    ctx.stroke();
  }

  // Structural damage cracks & embers aligned to castle lower wall
  const gx = W * 0.5;
  const baseY = drawY + drawH;
  if (isSiege && ratio < 0.72) {
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(gx - 38, baseY - 38);
    ctx.lineTo(gx - 28, baseY - 22);
    ctx.lineTo(gx - 34, baseY - 8);
    ctx.stroke();
  }
  if (isSiege && ratio < 0.42) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx + 34, baseY - 42);
    ctx.lineTo(gx + 24, baseY - 26);
    ctx.lineTo(gx + 32, baseY - 7);
    ctx.stroke();
    const ember = 0.55 + Math.sin(st.timeSec * 12) * 0.3;
    ctx.fillStyle = `rgba(249,115,22,${ember})`;
    ctx.beginPath();
    ctx.arc(gx - 28, baseY - 24, 6, 0, Math.PI * 2);
    ctx.arc(gx + 26, baseY - 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // White-gold hit flash when damaged
  if (isSiege && st.castleFlash > 0.02) {
    ctx.fillStyle = `rgba(254,240,138,${Math.min(0.42, st.castleFlash * 0.42)})`;
    rRect(ctx, drawX + 10, drawY + 12, Math.max(40, drawW - 20), Math.max(24, drawH - 16), 10);
    ctx.fill();
  }

  // Compact Castle Boss HP Bar positioned cleanly above gate crest
  if (isSiege) {
    const barW = Math.min(132, fortW * 0.56);
    const barX = W * 0.5 - barW * 0.5;
    const barY = Math.max(66, drawY + 4);
    ctx.fillStyle = '#0f172a';
    rRect(ctx, barX - 1.5, barY - 1.5, barW + 3, 11, 4);
    ctx.fill();
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    hpGrad.addColorStop(0, '#f59e0b');
    hpGrad.addColorStop(1, '#ef4444');
    ctx.fillStyle = hpGrad;
    rRect(ctx, barX, barY, barW * ratio, 8, 3);
    ctx.fill();
    const guarded = Boolean(st.bossGuarded);
    ctx.strokeStyle = guarded ? '#c084fc' : '#fbbf24';
    ctx.lineWidth = 1.2;
    rRect(ctx, barX - 1.5, barY - 1.5, barW + 3, 11, 4);
    ctx.stroke();

    ctx.font = `900 ${tpx(9.5)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    const label = guarded
      ? `🛡️ BOSS GUARD -25% · Castle ${formatCompactNum(Math.max(0, Math.ceil(st.castleHP)))} / ${formatCompactNum(Math.max(0, Math.ceil(st.castleMaxHP)))}`
      : `🏰 Enemy Castle ${formatCompactNum(Math.max(0, Math.ceil(st.castleHP)))} / ${formatCompactNum(Math.max(0, Math.ceil(st.castleMaxHP)))}`;
    ctx.strokeText(label, W * 0.5, barY - 3.5);
    ctx.fillStyle = guarded ? '#c084fc' : '#fef08a';
    ctx.fillText(label, W * 0.5, barY - 3.5);
  }
  ctx.restore();
}


export function drawCleaveElite(ctx: CanvasRenderingContext2D, el: RedUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(el.x, el.y);
  const s = unitPerspScale(p.s);
  const bob = Math.abs(Math.sin(timeSec * 8 + el.animPhase)) * 1.8;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // Dark crimson aura shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 13, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,63,94,0.68)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Sweeping Crimson Cleave Crescent Arc when swinging!
  if ((el.cleaveSw ?? 0) > 0) {
    const sw = el.cleaveSw!;
    ctx.save();
    ctx.globalAlpha = Math.min(1, sw * 1.2);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 5 * sw;
    ctx.beginPath();
    ctx.arc(0, -10, 32, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2 * sw;
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(0, -bob);

  if (!skipBody) {
  // Tattered dark crimson cape
  ctx.fillStyle = '#4c0519';
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.lineTo(10, -20);
  ctx.lineTo(14, 0);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();

  // Heavy Greaves
  ctx.fillStyle = '#0f172a';
  rRect(ctx, -7, -6, 5, 7, 1.5);
  ctx.fill();
  rRect(ctx, 2, -6, 5, 7, 1.5);
  ctx.fill();

  // Giant Executioner Halberd / Cleaver
  ctx.save();
  const swAng = (el.cleaveSw ?? 0) > 0 ? Math.sin((1 - el.cleaveSw!) * Math.PI) * 1.4 : 0;
  ctx.translate(10, -14);
  ctx.rotate(-0.35 + swAng);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-1.5, -18, 3, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(1.5, -20);
  ctx.lineTo(12, -14);
  ctx.lineTo(10, -4);
  ctx.lineTo(1.5, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Heavy Obsidian-Crimson Chestplate
  const tGrad = ctx.createLinearGradient(0, -23, 0, -4);
  tGrad.addColorStop(0, '#9f1239');
  tGrad.addColorStop(1, '#1f2937');
  ctx.fillStyle = tGrad;
  rRect(ctx, -9.5, -22, 19, 17, 4);
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Spiked Pauldrons
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(-10.5, -18, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(10.5, -18, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horned Dark Knight Helm
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-5, -26);
  ctx.lineTo(-10, -34);
  ctx.lineTo(-2, -29);
  ctx.moveTo(5, -26);
  ctx.lineTo(10, -34);
  ctx.lineTo(2, -29);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, -24.5, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(-3.6, -24.8, 2.4, 1.8);
  ctx.fillRect(1.2, -24.8, 2.4, 1.8);

  }
  ctx.restore();

  // Elite HP bar
  const barW = 28 * s;
  const by = Math.max(96, p.y - 38 * s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(p.x - barW * 0.5 - 1, by - 1, barW + 2, 5);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(p.x - barW * 0.5, by, barW * Math.max(0, Math.min(1, el.hp / Math.max(1, el.maxHp))), 3);
}

export function drawBomberUnit(ctx: CanvasRenderingContext2D, bm: RedUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(bm.x, bm.y);
  const s = unitPerspScale(p.s);
  const fusing = (bm.bomberFuse ?? 0) > 0;
  const flash = fusing && Math.floor(timeSec * 22) % 2 === 0;

  if (!skipBody) {
    const bob = fusing ? 0 : Math.abs(Math.sin(timeSec * 14 + bm.animPhase)) * 2.2;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s * 2, s * 2);
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    // Red powder-keg silhouette
    ctx.fillStyle = flash ? '#fef08a' : '#dc2626';
    rRect(ctx, -9, -22, 18, 20, 6);
    ctx.fill();
    ctx.strokeStyle = flash ? '#ef4444' : '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Metal barrel bands
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-9, -16, 18, 2.5);
    ctx.fillRect(-9, -8, 18, 2.5);
    // Sparking fuse
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(4, -28, 7, -26);
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#fde047';
    ctx.beginPath();
    ctx.arc(7, -26, fusing ? 3.8 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Raised & widened HP bar above 2x bomber sprite
  const barW = 36 * s;
  const by = Math.max(94, p.y - 76 * s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(p.x - barW * 0.5 - 1, by - 1, barW + 2, 5.5);
  ctx.fillStyle = fusing ? (flash ? '#fef08a' : '#f97316') : '#fb923c';
  ctx.fillRect(p.x - barW * 0.5, by, barW * Math.max(0, Math.min(1, bm.hp / Math.max(1, bm.maxHp))), 3.5);
}

export function drawMiniGolemUnit(ctx: CanvasRenderingContext2D, mg: RedUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(mg.x, mg.y);
  const s = unitPerspScale(p.s);
  if (!skipBody) {
    const bob = Math.abs(Math.sin(timeSec * 6.5 + mg.animPhase)) * 1.6;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    ctx.fillStyle = '#78716c';
    rRect(ctx, -12, -26, 24, 24, 6);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-5, -18, 3.5, 2.5);
    ctx.fillRect(1.5, -18, 3.5, 2.5);
    ctx.restore();
  }

  // Brown-amber mini golem HP bar
  const barW = 28 * s;
  const by = Math.max(96, p.y - 42 * s);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(p.x - barW * 0.5 - 1, by - 1, barW + 2, 5.2);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(p.x - barW * 0.5, by, barW * Math.max(0, Math.min(1, mg.hp / Math.max(1, mg.maxHp))), 3.2);
}


export function drawBatteringRam(ctx: CanvasRenderingContext2D, ram: RamUnit, timeSec: number, skipBody = false): void {
  const p = projectPoint(ram.x, ram.y);
  const s = unitPerspScale(p.s);
  if (!skipBody) {
  const bob = Math.abs(Math.sin(timeSec * 12)) * 1.4;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 21, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);

  // Wooden wheels
  ctx.fillStyle = '#291709';
  for (const wx of [-15, 11]) {
    for (const wy of [-6, 4]) {
      rRect(ctx, wx, wy - 4, 4, 8, 1.5);
      ctx.fill();
    }
  }

  // Iron-plated timber battering ram log pointing upward
  ctx.fillStyle = '#78350f';
  rRect(ctx, -6, -34, 12, 34, 4);
  ctx.fill();
  // Golden-steel ram snout
  const snoutGrad = ctx.createLinearGradient(-8, -42, 8, -28);
  snoutGrad.addColorStop(0, '#fde047');
  snoutGrad.addColorStop(0.5, '#f59e0b');
  snoutGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = snoutGrad;
  ctx.beginPath();
  ctx.moveTo(0, -43);
  ctx.lineTo(8, -32);
  ctx.lineTo(-8, -32);
  ctx.closePath();
  ctx.fill();

  // Pitched Blue-Gold Shield Canopy Roof
  ctx.fillStyle = '#1e3a8a';
  rRect(ctx, -14, -22, 28, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(-1.5, -22, 3, 22);

  ctx.restore();
  }

  const barW = 34 * s;
  const hy = Math.max(98, p.y - 46 * s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(p.x - barW * 0.5 - 1, hy - 1, barW + 2, 5.5);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(p.x - barW * 0.5, hy, barW * Math.max(0, Math.min(1, ram.hp / Math.max(1, ram.max))), 3.5);
}


export function drawCannonBody(
  ctx: CanvasRenderingContext2D,
  wheelRot: number,
  barrels: [number, number, number],
  cannonId: 'royal' | 'frost' | 'siege' = 'royal',
): void {
  const isFrost = cannonId === 'frost';
  const isSiege = cannonId === 'siege';

  ctx.save();
  ctx.translate(48, 66);

  // 3D Ground Shadow under cannon carriage
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 9, isSiege ? 29 : 27, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D Carriage Wheels (4 wheels seen in 3/4 rear perspective)
  const wy = [-11, 7];
  const wx = [-22, 16];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = isFrost ? '#0c4a6e' : '#1c0f06';
      rRect(ctx, wx[i], wy[j], 6.5, 12.5, 2.5);
      ctx.fill();
      ctx.fillStyle = isFrost ? '#38bdf8' : isSiege ? '#57534e' : '#8b5732';
      rRect(ctx, wx[i] + 1, wy[j] + 1, 4.5, 10.5, 1.5);
      ctx.fill();
      ctx.fillStyle = isFrost ? '#e0f2fe' : '#f59e0b';
      ctx.fillRect(wx[i] + 1.5, wy[j] + 1 + ((Math.abs(wheelRot * 8) | 0) % 7), 3.5, 2.6);
    }
  }

  // Forward-Pointing Artillery Barrel(s)
  if (isSiege) {
    const rec = Math.max(barrels[0], barrels[1], barrels[2]) * 6.5;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(-9, -30 + rec, 18, 20);
    const brlGrad = ctx.createLinearGradient(-10, 0, 10, 0);
    brlGrad.addColorStop(0, '#1c1917');
    brlGrad.addColorStop(0.45, '#57534e');
    brlGrad.addColorStop(1, '#0c0a09');
    ctx.fillStyle = brlGrad;
    ctx.beginPath();
    ctx.moveTo(-7.2, -40 + rec);
    ctx.lineTo(7.2, -40 + rec);
    ctx.lineTo(9.8, -11 + rec);
    ctx.lineTo(-9.8, -11 + rec);
    ctx.closePath();
    ctx.fill();
    // Golden siege reinforcement bands & muzzle ring
    ctx.fillStyle = '#fbbf24';
    rRect(ctx, -8.8, -41 + rec, 17.6, 4.6, 1.6);
    ctx.fill();
    rRect(ctx, -9.2, -25 + rec, 18.4, 3.2, 1.2);
    ctx.fill();
    if (rec > 3.2) {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(0, -54 + rec);
      ctx.lineTo(9, -43 + rec);
      ctx.lineTo(0, -37 + rec);
      ctx.lineTo(-9, -43 + rec);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let bIdx = 0; bIdx < 3; bIdx++) {
      const bx2 = (bIdx - 1) * 9.5;
      const rec = barrels[bIdx] * 5.5;
      // Barrel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(bx2 - 3, -24 + rec, 7, 16);
      // Tapered 3D gun barrel (narrower at top muzzle for perspective!)
      const brlGrad = ctx.createLinearGradient(bx2 - 4, 0, bx2 + 4, 0);
      if (isFrost) {
        brlGrad.addColorStop(0, '#0369a1');
        brlGrad.addColorStop(0.45, '#bae6fd');
        brlGrad.addColorStop(1, '#0c4a6e');
      } else {
        brlGrad.addColorStop(0, '#334155');
        brlGrad.addColorStop(0.45, '#94a3b8');
        brlGrad.addColorStop(1, '#1e293b');
      }
      ctx.fillStyle = brlGrad;
      ctx.beginPath();
      ctx.moveTo(bx2 - 3.0, -34 + rec);
      ctx.lineTo(bx2 + 3.0, -34 + rec);
      ctx.lineTo(bx2 + 4.2, -12 + rec);
      ctx.lineTo(bx2 - 4.2, -12 + rec);
      ctx.closePath();
      ctx.fill();
      // Muzzle ring
      ctx.fillStyle = isFrost ? '#e0f2fe' : '#fbbf24';
      rRect(ctx, bx2 - 3.8, -35 + rec, 7.6, 3.6, 1.2);
      ctx.fill();
      if (barrels[bIdx] > 0.55) {
        ctx.fillStyle = isFrost ? '#7dd3fc' : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(bx2, -45 + rec);
        ctx.lineTo(bx2 + 5, -37 + rec);
        ctx.lineTo(bx2, -33 + rec);
        ctx.lineTo(bx2 - 5, -37 + rec);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 3D Vertical Rear Armor Plate (visible because camera looks from behind!)
  ctx.fillStyle = isFrost ? '#082f49' : isSiege ? '#1c1917' : '#0f172a';
  rRect(ctx, -18, 4, 36, 13, 5);
  ctx.fill();
  ctx.fillStyle = isFrost ? '#0369a1' : isSiege ? '#7f1d1d' : '#1e3a8a';
  rRect(ctx, -16.5, 4, 33, 10.5, 4);
  ctx.fill();

  // Main Top Deck Chassis (beveled 2.5D armor box)
  const deckGrad = ctx.createLinearGradient(0, -16, 0, 10);
  if (isFrost) {
    deckGrad.addColorStop(0, '#7dd3fc');
    deckGrad.addColorStop(0.6, '#0284c7');
    deckGrad.addColorStop(1, '#0c4a6e');
  } else if (isSiege) {
    deckGrad.addColorStop(0, '#dc2626');
    deckGrad.addColorStop(0.6, '#7f1d1d');
    deckGrad.addColorStop(1, '#1c1917');
  } else {
    deckGrad.addColorStop(0, '#3b82f6');
    deckGrad.addColorStop(0.6, '#1d4ed8');
    deckGrad.addColorStop(1, '#172554');
  }
  ctx.fillStyle = deckGrad;
  rRect(ctx, -18, -16, 36, 25, 7);
  ctx.fill();
  ctx.strokeStyle = isFrost ? '#e0f2fe' : '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Inner deck plate & rivets
  ctx.fillStyle = isFrost ? '#38bdf8' : isSiege ? '#450a0a' : '#2563eb';
  rRect(ctx, -13, -12, 26, 17, 4.5);
  ctx.fill();
  ctx.fillStyle = isFrost ? '#f0f9ff' : '#fde047';
  ctx.fillRect(-14.5, -13, 2.6, 2.6);
  ctx.fillRect(11.9, -13, 2.6, 2.6);
  ctx.fillRect(-14.5, 3, 2.6, 2.6);
  ctx.fillRect(11.9, 3, 2.6, 2.6);

  // Glowing Power Core Gem on top deck
  const coreGrad = ctx.createRadialGradient(-1.5, -5, 1, 0, -3.5, 6.5);
  if (isFrost) {
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.55, '#bae6fd');
    coreGrad.addColorStop(1, '#0284c7');
  } else if (isSiege) {
    coreGrad.addColorStop(0, '#fef08a');
    coreGrad.addColorStop(0.55, '#f97316');
    coreGrad.addColorStop(1, '#991b1b');
  } else {
    coreGrad.addColorStop(0, '#e0f2fe');
    coreGrad.addColorStop(0.55, '#38bdf8');
    coreGrad.addColorStop(1, '#0284c7');
  }
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, -3.5, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isFrost ? '#e0f2fe' : '#fde047';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}


export function drawDynamicOverlay(ctx: CanvasRenderingContext2D, st: DynamicOverlayState): void {
  if (st.movingBanner) {
    drawGate(
      ctx,
      st.movingBanner.x - st.movingBanner.halfW,
      st.movingBanner.x + st.movingBanner.halfW,
      st.movingBanner.y,
      '✨ x2',
      '#f59e0b',
      '#b45309',
      st.bannerMovingImg,
      st.gateArchImg,
    );
  }
  if (st.boostedGate) {
    drawGate(
      ctx,
      st.boostedGate.x1,
      st.boostedGate.x2,
      st.boostedGate.y,
      st.boostedGate.lbl,
      '#fde047',
      '#d97706',
      st.bannerBoostImg,
      st.gateArchImg,
    );
  }
  if (st.goblin && st.goblin.active) {
    const gb = st.goblin;
    const p = projectPoint(gb.x, gb.y);
    const s = unitPerspScale(p.s);
    const bounce = Math.abs(Math.sin(gb.anim)) * 3.5;
    const hpRatio = Math.max(0, Math.min(1, gb.hp / Math.max(1, gb.maxHp)));
    const pulse = 0.65 + Math.sin(st.timeSec * 8) * 0.25;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);

    // Golden ground shadow & coin aura
    ctx.fillStyle = 'rgba(15,23,42,0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(250,204,21,${0.55 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Canvas2D fallback body if custom sprite not loaded
    if (!st.skipGoblinBody) {
      ctx.save();
      ctx.translate(0, -bounce);
      ctx.scale(gb.dir < 0 ? -1 : 1, 1);

      // Bulging gold sack on back
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.ellipse(-7, -18, 10, 11, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-9, -22, 3.2, 0, Math.PI * 2);
      ctx.arc(-4, -20, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Goblin body & tunic
      ctx.fillStyle = gb.flash > 0.15 ? '#fef9c3' : '#65a30d';
      ctx.beginPath();
      ctx.ellipse(3, -12, 7.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Head & pointy ears
      ctx.fillStyle = gb.flash > 0.15 ? '#ffffff' : '#84cc16';
      ctx.beginPath();
      ctx.arc(6, -24, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(-7, -29);
      ctx.lineTo(1, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gleaming yellow eyes
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(9, -25, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Compact overhead gold HP bar
    const bw = 34;
    const barY = -44 - bounce * 0.5;
    ctx.fillStyle = '#0f172a';
    rRect(ctx, -bw * 0.5 - 1, barY, bw + 2, 6.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    rRect(ctx, -bw * 0.5, barY + 1, bw * hpRatio, 4.5, 2);
    ctx.fill();
    ctx.font = `900 ${tpx(9.5)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    const lbl = `💰 ${Math.ceil(gb.hp)}`;
    ctx.strokeText(lbl, 0, barY - 2.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(lbl, 0, barY - 2.5);

    ctx.restore();
  }
  const { actors, skipActorBody } = st;
  actors.sort((a, b) => a.y - b.y);
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (a.kind === 'boss' && a.boss) {
      if (a.boss.bossType === 'colossus') drawOverlordBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.colossus);
      else if (a.boss.bossType === 'golem') drawOverlordBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.golem);
      else if (a.boss.bossType === 'behemoth') drawOverlordBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.behemoth);
      else if (a.boss.bossType === 'summoner') drawOverlordBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.summoner);
      else if (a.boss.bossType === 'overlord') drawOverlordBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.overlord);
      else drawSiegeBoss(ctx, a.boss, st.timeSec, !!skipActorBody?.giant);
    } else if (a.kind === 'elite' && a.boss) {
      drawCleaveElite(ctx, a.boss, st.timeSec, !!skipActorBody?.elite);
    } else if (a.kind === 'bomber' && a.boss) {
      drawBomberUnit(ctx, a.boss, st.timeSec, !!skipActorBody?.bomber);
    } else if (a.kind === 'miniGolem' && a.boss) {
      drawMiniGolemUnit(ctx, a.boss, st.timeSec, !!skipActorBody?.miniGolem);
    } else if (a.kind === 'hero' && a.hero) {
      const skipH =
        a.hero.heroType === 'archmage'
          ? !!skipActorBody?.archmage
          : a.hero.heroType === 'bannerman'
            ? !!skipActorBody?.bannerman
            : a.hero.heroType === 'lancer'
              ? !!skipActorBody?.lancer
              : !!skipActorBody?.paladin;
      drawPaladinHero(ctx, a.hero, st.timeSec, skipH);
    } else if (a.kind === 'ram' && a.ram) {
      drawBatteringRam(ctx, a.ram, st.timeSec, !!skipActorBody?.ram);
    }
  }

  // Active Poison Gas Clouds (ground-plane toxic fog + rising bubbles)
  for (let i = 0; i < st.poisonClouds.length; i++) {
    const pc = st.poisonClouds[i];
    const p = projectPoint(pc.x, pc.y);
    const s = p.s;
    const rad = pc.radius * s;
    const fade = Math.min(1, pc.rem / 0.7);
    const pulse = 1 + Math.sin(st.timeSec * 6 + i) * 0.04;
    ctx.save();
    ctx.globalAlpha = fade;
    const fogGrad = ctx.createRadialGradient(p.x, p.y, rad * 0.12, p.x, p.y, rad * pulse);
    fogGrad.addColorStop(0, 'rgba(132,204,22,0.44)');
    fogGrad.addColorStop(0.62, 'rgba(34,197,94,0.28)');
    fogGrad.addColorStop(1, 'rgba(21,128,61,0.04)');
    ctx.fillStyle = fogGrad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rad * pulse, rad * 0.54 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(163,230,53,0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Rising toxic bubbles
    for (let bi = 0; bi < 6; bi++) {
      const ang = bi * 1.05 + st.timeSec * 1.4;
      const dist = (0.28 + ((bi * 0.37) % 0.58)) * rad;
      const bx = p.x + Math.cos(ang) * dist;
      const rise = ((st.timeSec * 22 + bi * 13) % 24) * s;
      const by = p.y + Math.sin(ang) * dist * 0.48 - rise;
      const br = (2.6 + (bi % 3) * 1.2) * s;
      ctx.fillStyle = 'rgba(190,242,100,0.65)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Falling Castle Defense Volleys (Siege mode telegraph circles & fireballs)
  for (let i = 0; i < st.castleVolleys.length; i++) {
    const cv = st.castleVolleys[i];
    const prog = Math.max(0, Math.min(1, cv.t / Math.max(0.01, cv.dur)));
    const p = projectPoint(cv.tx, cv.ty);
    const s = p.s;
    const rad = cv.radius * s;
    ctx.save();
    ctx.fillStyle = `rgba(239,68,68,${0.14 + prog * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rad, rad * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Filling inner charge ring
    ctx.fillStyle = 'rgba(249,115,22,0.34)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rad * prog, rad * 0.52 * prog, 0, 0, Math.PI * 2);
    ctx.fill();
    // Incoming siege fireball from fortress rampart
    const alt = (1 - prog * prog) * 190 * s;
    const fy = p.y - alt;
    const fRad = (7.5 + 3 * prog) * s;
    const fGrad = ctx.createRadialGradient(p.x, fy, 1, p.x, fy, fRad);
    fGrad.addColorStop(0, '#fef08a');
    fGrad.addColorStop(0.55, '#f97316');
    fGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.arc(p.x, fy, fRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Falling 2.5D Bombs & Siege Catapult Boulders (target danger reticle + shrinking shadow + descending projectile)
  for (let i = 0; i < st.bombs.length; i++) {
    const bm = st.bombs[i];
    const isPoison = !!(bm.poisonDur && bm.poisonDur > 0);
    const isBoulder = !!(bm.siegeCastleDmg && bm.siegeCastleDmg > 0);
    const prog = Math.max(0, Math.min(1, bm.t / Math.max(0.01, bm.dur)));
    const p = projectPoint(bm.tx, bm.ty);
    const s = p.s;
    const rad = bm.radius * s;

    // Ground danger zone blast preview
    ctx.save();
    ctx.fillStyle = isPoison
      ? 'rgba(34,197,94,0.22)'
      : bm.triple
        ? 'rgba(244,63,94,0.18)'
        : 'rgba(251,146,60,0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rad, rad * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isPoison ? '#84cc16' : bm.triple ? '#fb7185' : '#fb923c';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shrinking ground shadow as projectile approaches
    const shR = (16 - 9 * prog) * s;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, shR, shR * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Descending 2.5D heavy bomb or flaming boulder body
    const alt = (1 - prog * prog) * 165 * s;
    const by = p.y - alt;
    const bRad = (isBoulder ? 12 + 3 * (1 - prog) : 10.5 + 3 * (1 - prog)) * s;
    // Fire/toxic trail behind bomb
    const trailGrad = ctx.createLinearGradient(p.x, by - bRad * 3.2, p.x, by);
    trailGrad.addColorStop(0, isPoison ? 'rgba(190,242,100,0)' : 'rgba(254,240,138,0)');
    trailGrad.addColorStop(
      1,
      isPoison ? 'rgba(74,222,128,0.82)' : bm.triple ? 'rgba(244,63,94,0.75)' : 'rgba(251,146,60,0.75)',
    );
    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.moveTo(p.x - bRad * 0.7, by);
    ctx.lineTo(p.x, by - bRad * 3.4);
    ctx.lineTo(p.x + bRad * 0.7, by);
    ctx.closePath();
    ctx.fill();

    // Bomb or boulder casing
    const orbGrad = ctx.createRadialGradient(p.x - bRad * 0.3, by - bRad * 0.3, bRad * 0.15, p.x, by, bRad);
    if (isPoison) {
      orbGrad.addColorStop(0, '#bef264');
      orbGrad.addColorStop(0.55, '#16a34a');
      orbGrad.addColorStop(1, '#052e16');
    } else if (isBoulder) {
      orbGrad.addColorStop(0, '#fed7aa');
      orbGrad.addColorStop(0.45, '#c2410c');
      orbGrad.addColorStop(1, '#431407');
    } else {
      orbGrad.addColorStop(0, '#64748b');
      orbGrad.addColorStop(0.55, '#1e293b');
      orbGrad.addColorStop(1, '#020617');
    }
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(p.x, by, bRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isPoison ? '#a3e635' : bm.triple ? '#fb7185' : '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Glowing spark fuse
    ctx.fillStyle = isPoison ? '#d9f99d' : '#fef08a';
    ctx.beginPath();
    ctx.arc(p.x, by - bRad * 1.15, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Perspective parabolic artillery tracers
  for (let i = 0; i < st.tracers.length; i++) {
    const tr = st.tracers[i];
    const p1 = projectPoint(tr.x1, tr.y1);
    const p2 = projectPoint(tr.x2, tr.y2);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.max(0, tr.t / Math.max(0.01, tr.maxT));
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - 16 * p1.s);
    ctx.quadraticCurveTo((p1.x + p2.x) * 0.5, Math.min(p1.y, p2.y) - 42, p2.x, p2.y);
    ctx.stroke();
  }

  // Perspective ground-plane shockwave ellipses
  for (let i = 0; i < st.rings.length; i++) {
    const rg = st.rings[i];
    const pr = projectPoint(rg.x, rg.y);
    ctx.strokeStyle = rg.col;
    ctx.lineWidth = Math.max(1.5, 2.2 * pr.s);
    ctx.globalAlpha = Math.max(0, 1 - rg.r / rg.max);
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y, rg.r * pr.s, rg.r * pr.s * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Floating combat pop text (projected)
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (let i = 0; i < st.pops.length; i++) {
    const pp = st.pops[i];
    const pt = projectPoint(pp.x, pp.y);
    const fp = tpx(Math.max(10, Math.round(12.5 * pt.s)));
    ctx.font = `800 ${fp}px ${FONT}`;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText(pp.txt, pt.x, pt.y - 14 * pt.s);
    ctx.fillStyle = pp.col;
    ctx.fillText(pp.txt, pt.x, pt.y - 14 * pt.s);
  }

  if (st.freezeTimer > 0) {
    const fa = Math.min(0.28, st.freezeTimer * 0.14);
    const fGrad = ctx.createRadialGradient(W * 0.5, H * 0.48, 120, W * 0.5, H * 0.48, 360);
    fGrad.addColorStop(0, 'rgba(56,189,248,0)');
    fGrad.addColorStop(1, `rgba(56,189,248,${fa})`);
    ctx.fillStyle = fGrad;
    ctx.fillRect(0, 0, W, H);
  }
}
