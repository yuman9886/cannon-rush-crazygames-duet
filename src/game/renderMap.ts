import {
  W,
  H,
  MAP_TOP,
  NECK_Y,
  SEAL_TOP,
  SEAL_BOT,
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
  FONT,
  projectPoint,
  wallBounds,
  rRect,
  formatGold,
  tpx,
  getCanvasTextScale,
} from './stages';
import { BARREL_19, HERO_WALL_Y, HERO_SHRINE_Y, DIV5_1, DIV5_2, DIV5_3, DIV5_4 } from './types';
import type { BoulderPile } from './types';

/** Enlarge a prop's counter plate and its text together around y = cy (PC only; no-op on mobile). */
function labelZoom(ctx: CanvasRenderingContext2D, cy: number): void {
  const k = getCanvasTextScale();
  if (k <= 1.001) return;
  ctx.translate(0, cy);
  ctx.scale(k, k);
  ctx.translate(0, -cy);
}

export interface UnderlayState {
  ti: number;
  turHP: number;
  turMax: number;
  shrine: number;
  shrineMax?: number;
  bombAHP: number;
  bombAMax: number;
  bombDHP: number;
  bombDMax: number;
  catapultHP: number;
  catapultMax: number;
  ramCharge: number;
  ramChargeMax: number;
  ramActiveCnt?: number;
  ramSpawnCD?: number;
  lRope: number;
  cRope: number;
  heroShrines?: [number, number, number];
  heroShrineMax?: [number, number, number];
  boulders?: BoulderPile[];
}

export interface PropImageMap {
  turret?: HTMLImageElement | null;
  shrine?: HTMLImageElement | null;
  bombSingle?: HTMLImageElement | null;
  bombTriple?: HTMLImageElement | null;
  catapult?: HTMLImageElement | null;
  ramWorkshop?: HTMLImageElement | null;
  rope?: HTMLImageElement | null;
  castle?: HTMLImageElement | null;
  gateArch?: HTMLImageElement | null;
  bannerMoving?: HTMLImageElement | null;
  bannerLane?: HTMLImageElement | null;
  bannerBoost?: HTMLImageElement | null;
}

export function drawBlueSoldier(ctx: CanvasRenderingContext2D, variant: 'normal' | 'frost' | 'siege' = 'normal'): void {
  const g = ctx;
  const isFrost = variant === 'frost';
  const isSiege = variant === 'siege';

  // Ground contact shadow (foreshortened 2.5D ellipse)
  g.fillStyle = 'rgba(0,0,0,0.34)';
  g.beginPath();
  g.ellipse(12, 25, isSiege ? 7.4 : 6.8, 3.0, 0, 0, Math.PI * 2);
  g.fill();

  // Armored boots
  g.fillStyle = isFrost ? '#0c4a6e' : isSiege ? '#1c1917' : '#0f172a';
  rRect(g, 8.2, 21.5, 3.1, 4.2, 1.2);
  g.fill();
  rRect(g, 12.7, 21.5, 3.1, 4.2, 1.2);
  g.fill();

  // Upright spear / blade tip on right side (facing up-field)
  g.strokeStyle = isFrost ? '#bae6fd' : isSiege ? '#fbbf24' : '#cbd5e1';
  g.lineWidth = isSiege ? 2.0 : 1.6;
  g.beginPath();
  g.moveTo(18.5, 20);
  g.lineTo(19.5, 5.5);
  g.stroke();
  g.fillStyle = isFrost ? '#f0f9ff' : isSiege ? '#fde047' : '#e0f2fe';
  g.beginPath();
  g.moveTo(19.5, 2.2);
  g.lineTo(21.6, 7.2);
  g.lineTo(17.5, 7.2);
  g.closePath();
  g.fill();

  // Buckler shield rim on left side
  g.fillStyle = isFrost ? '#38bdf8' : isSiege ? '#1e3a8a' : '#1d4ed8';
  g.strokeStyle = isFrost ? '#e0f2fe' : isSiege ? '#f59e0b' : '#fbbf24';
  g.lineWidth = isSiege ? 1.5 : 1.2;
  g.beginPath();
  g.ellipse(5.8, 17, isSiege ? 3.0 : 2.6, isSiege ? 4.8 : 4.4, -0.15, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // 2.5D rear-view torso & flowing cape
  const capeGrad = g.createLinearGradient(12, 11, 12, 23);
  if (isFrost) {
    capeGrad.addColorStop(0, '#bae6fd');
    capeGrad.addColorStop(0.55, '#0284c7');
    capeGrad.addColorStop(1, '#0c4a6e');
  } else if (isSiege) {
    capeGrad.addColorStop(0, '#2563eb');
    capeGrad.addColorStop(0.55, '#1e3a8a');
    capeGrad.addColorStop(1, '#0f172a');
  } else {
    capeGrad.addColorStop(0, '#3b82f6');
    capeGrad.addColorStop(0.55, '#1d4ed8');
    capeGrad.addColorStop(1, '#172554');
  }
  g.fillStyle = capeGrad;
  g.beginPath();
  g.moveTo(7.2, 12.2);
  g.lineTo(16.8, 12.2);
  g.lineTo(18.0, 22.8);
  g.lineTo(6.0, 22.8);
  g.closePath();
  g.fill();

  // Cape hem & shoulder armor pauldrons
  g.fillStyle = isFrost ? '#e0f2fe' : isSiege ? '#fbbf24' : '#93c5fd';
  g.fillRect(6.8, 21.2, 10.4, 1.2);
  g.fillStyle = isFrost ? '#e0f2fe' : isSiege ? '#fbbf24' : '#cbd5e1';
  g.beginPath();
  g.ellipse(7.5, 13.0, isSiege ? 3.1 : 2.7, 2.2, 0, 0, Math.PI * 2);
  g.ellipse(16.5, 13.0, isSiege ? 3.1 : 2.7, 2.2, 0, 0, Math.PI * 2);
  g.fill();

  // 3D Knight helmet (seen slightly from behind/top)
  g.fillStyle = isFrost ? '#0369a1' : isSiege ? '#172554' : '#1e3a8a';
  g.beginPath();
  g.arc(12, 9.8, 5.2, 0, Math.PI * 2);
  g.fill();
  const helmGrad = g.createRadialGradient(10.4, 7.6, 0.8, 12, 9.4, 5.2);
  if (isFrost) {
    helmGrad.addColorStop(0, '#ffffff');
    helmGrad.addColorStop(0.5, '#7dd3fc');
    helmGrad.addColorStop(1, '#0284c7');
  } else if (isSiege) {
    helmGrad.addColorStop(0, '#fde047');
    helmGrad.addColorStop(0.5, '#2563eb');
    helmGrad.addColorStop(1, '#1e3a8a');
  } else {
    helmGrad.addColorStop(0, '#e0f2fe');
    helmGrad.addColorStop(0.5, '#60a5fa');
    helmGrad.addColorStop(1, '#1e40af');
  }
  g.fillStyle = helmGrad;
  g.beginPath();
  g.arc(12, 9.1, 4.9, 0, Math.PI * 2);
  g.fill();

  // Crest plume / ice crystal ornament on top of helmet
  if (isFrost) {
    g.fillStyle = '#e0f2fe';
    g.beginPath();
    g.moveTo(12, 1.6);
    g.lineTo(14.2, 5.0);
    g.lineTo(12, 7.2);
    g.lineTo(9.8, 5.0);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = isSiege ? '#fbbf24' : '#fde047';
    g.beginPath();
    g.ellipse(12, 4.6, 1.6, 2.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(10.3, 7.3, 1.3, 0, Math.PI * 2);
  g.fill();
}

export function drawRedSoldier(ctx: CanvasRenderingContext2D, tier: 1 | 2 | 3 | 4): void {
  const g = ctx;

  const bodyDark = tier === 4 ? '#064e3b' : tier === 2 ? '#7c2d12' : '#450a0a';
  const bodyMain = tier === 4 ? '#16a34a' : tier === 2 ? '#f97316' : tier === 3 ? '#dc2626' : '#ef4444';
  const bodyHi = tier === 4 ? '#86efac' : tier === 2 ? '#fed7aa' : tier === 3 ? '#fde047' : '#fca5a5';
  const trim = tier === 4 ? '#4ade80' : tier === 3 ? '#facc15' : tier === 2 ? '#fdba74' : '#94a3b8';

  // Ground contact shadow
  g.fillStyle = 'rgba(0,0,0,0.36)';
  g.beginPath();
  g.ellipse(13, 27, 7.4, 3.2, 0, 0, Math.PI * 2);
  g.fill();

  // Tier 3 & 4 cape billowing behind
  if (tier >= 3) {
    g.fillStyle = tier === 4 ? '#14532d' : '#7f1d1d';
    g.beginPath();
    g.moveTo(6.5, 13);
    g.lineTo(19.5, 13);
    g.lineTo(22.2, 26);
    g.lineTo(3.8, 26);
    g.closePath();
    g.fill();
  }

  // Boots
  g.fillStyle = '#111827';
  rRect(g, 8.5, 22.8, 3.5, 4.5, 1.2);
  g.fill();
  rRect(g, 14.0, 22.8, 3.5, 4.5, 1.2);
  g.fill();

  // Weapon on right hand
  g.strokeStyle = tier === 4 ? '#86efac' : tier === 3 ? '#fde047' : '#cbd5e1';
  g.lineWidth = tier >= 3 ? 2.0 : 1.6;
  g.beginPath();
  g.moveTo(20.4, 21.5);
  g.lineTo(22.2, 10.5);
  g.stroke();
  g.fillStyle = tier === 4 ? '#bbf7d0' : tier === 3 ? '#fef08a' : '#e2e8f0';
  g.beginPath();
  g.moveTo(22.2, 8.2);
  g.lineTo(24.5, 12.6);
  g.lineTo(20.0, 12.6);
  g.closePath();
  g.fill();

  // 2.5D upright armored chestplate (front view facing player)
  const torsoGrad = g.createLinearGradient(8, 12, 18, 24);
  torsoGrad.addColorStop(0, bodyMain);
  torsoGrad.addColorStop(1, bodyDark);
  g.fillStyle = torsoGrad;
  rRect(g, 7.2, 13.0, 11.6, 10.6, 3.2);
  g.fill();
  g.strokeStyle = trim;
  g.lineWidth = tier >= 3 ? 1.4 : 1.0;
  g.stroke();

  // Belt buckle
  g.fillStyle = '#1e293b';
  g.fillRect(7.4, 20.4, 11.2, 2.0);
  g.fillStyle = trim;
  g.fillRect(11.6, 20.1, 2.8, 2.5);

  // Shoulder pauldrons
  g.fillStyle = tier === 4 ? '#22c55e' : tier === 3 ? '#f59e0b' : bodyDark;
  g.beginPath();
  g.ellipse(7.0, 14.6, 3.0, 2.4, 0, 0, Math.PI * 2);
  g.ellipse(19.0, 14.6, 3.0, 2.4, 0, 0, Math.PI * 2);
  g.fill();

  // Shield on left arm for tier 2, 3 & 4
  if (tier >= 2) {
    g.fillStyle = tier === 4 ? '#064e3b' : tier === 3 ? '#7f1d1d' : '#431407';
    g.strokeStyle = trim;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(3.2, 15.0);
    g.lineTo(8.8, 15.0);
    g.lineTo(8.4, 21.8);
    g.lineTo(6.0, 24.4);
    g.lineTo(3.6, 21.8);
    g.closePath();
    g.fill();
    g.stroke();
  }

  // Horns for tier 2, 3 & 4, iron spike for tier 1
  if (tier >= 2) {
    g.fillStyle = tier === 4 ? '#bbf7d0' : tier === 3 ? '#fef08a' : '#e2e8f0';
    g.beginPath();
    g.moveTo(8.6, 8.0);
    g.lineTo(4.4, 3.0);
    g.lineTo(10.6, 6.2);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(17.4, 8.0);
    g.lineTo(21.6, 3.0);
    g.lineTo(15.4, 6.2);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.moveTo(13, 2.2);
    g.lineTo(14.8, 6.6);
    g.lineTo(11.2, 6.6);
    g.closePath();
    g.fill();
  }

  // 3D Helmet head
  g.fillStyle = bodyDark;
  g.beginPath();
  g.arc(13, 10.2, 5.4, 0, Math.PI * 2);
  g.fill();
  const hGrad = g.createRadialGradient(11.4, 8.2, 0.8, 13, 9.8, 5.3);
  hGrad.addColorStop(0, bodyHi);
  hGrad.addColorStop(0.55, bodyMain);
  hGrad.addColorStop(1, bodyDark);
  g.fillStyle = hGrad;
  g.beginPath();
  g.arc(13, 9.7, 5.0, 0, Math.PI * 2);
  g.fill();
  if (tier >= 3) {
    g.strokeStyle = tier === 4 ? '#4ade80' : '#facc15';
    g.lineWidth = 1.2;
    g.stroke();
  }

  // Dark visor slit + glowing eyes looking toward player
  g.fillStyle = '#0f172a';
  rRect(g, 9.3, 9.4, 7.4, 2.8, 1.1);
  g.fill();
  g.fillStyle = tier === 4 ? '#bef264' : tier === 3 ? '#fef08a' : tier === 2 ? '#fdba74' : '#fee2e2';
  g.fillRect(10.4, 10.1, 1.9, 1.5);
  g.fillRect(13.7, 10.1, 1.9, 1.5);

}

export function draw3DWallStrip(
  ctx: CanvasRenderingContext2D,
  wx1: number,
  wy1: number,
  wx2: number,
  wy2: number,
  thick: number,
  height: number,
  topCol: string,
  frontCol: string,
  sideCol: string,
): void {
  const pTopL = projectPoint(wx1 - thick, wy1);
  const pTopR = projectPoint(wx2 + thick, wy1);
  const pBotL = projectPoint(wx1 - thick, wy2);
  const pBotR = projectPoint(wx2 + thick, wy2);
  const hTop = height * pTopL.s;
  const hBot = height * pBotL.s;

  // Ground drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.moveTo(pTopL.x + 3, pTopL.y + 2);
  ctx.lineTo(pTopR.x + 6, pTopR.y + 3);
  ctx.lineTo(pBotR.x + 8, pBotR.y + 5);
  ctx.lineTo(pBotL.x + 3, pBotL.y + 4);
  ctx.closePath();
  ctx.fill();

  // Left / right visible side wall faces
  ctx.fillStyle = sideCol;
  ctx.beginPath();
  ctx.moveTo(pTopL.x, pTopL.y - hTop);
  ctx.lineTo(pBotL.x, pBotL.y - hBot);
  ctx.lineTo(pBotL.x, pBotL.y);
  ctx.lineTo(pTopL.x, pTopL.y);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pTopR.x, pTopR.y - hTop);
  ctx.lineTo(pBotR.x, pBotR.y - hBot);
  ctx.lineTo(pBotR.x, pBotR.y);
  ctx.lineTo(pTopR.x, pTopR.y);
  ctx.closePath();
  ctx.fill();

  // Front face facing the player
  ctx.fillStyle = frontCol;
  ctx.beginPath();
  ctx.moveTo(pBotL.x, pBotL.y - hBot);
  ctx.lineTo(pBotR.x, pBotR.y - hBot);
  ctx.lineTo(pBotR.x, pBotR.y);
  ctx.lineTo(pBotL.x, pBotL.y);
  ctx.closePath();
  ctx.fill();

  // Beveled top cap
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(pTopL.x, pTopL.y - hTop);
  ctx.lineTo(pTopR.x, pTopR.y - hTop);
  ctx.lineTo(pBotR.x, pBotR.y - hBot);
  ctx.lineTo(pBotL.x, pBotL.y - hBot);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
}


/** Outer-field decoration images keyed by theme-local kind (e.g. pineSingle, tall, brazier). */
export type FieldDecoImages = Record<string, HTMLImageElement | null | undefined>;
/** @deprecated kept for compatibility: theme 0 decoration map. */
export type SnowDecoImages = FieldDecoImages;

/** Optional modular environment props baked into the static battlefield (theme 0: snow canyon). */
export interface EnvPropImages {
  wallSnow?: HTMLImageElement | null;
  decoSnowPine?: HTMLImageElement | null;
  decoSnowRock?: HTMLImageElement | null;
}

/**
 * Draws a decoration fully outside the road: anchored on the ground at world row wy, with its inner edge
 * kept at least 8 world units beyond wallBounds. side -1 = left shoulder, 1 = right shoulder (mirrored).
 * Called before the road floor is filled, so the road always covers any overlap.
 */
function drawShoulderDeco(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  ti: number,
  wy: number,
  side: -1 | 1,
  baseH: number,
  gap = 8,
): void {
  const wb = wallBounds(ti, wy);
  const edge = projectPoint(side < 0 ? wb[0] - gap : wb[1] + gap, wy);
  const h = baseH * (edge.s / 1.15);
  const w = h * (img.width / Math.max(1, img.height));
  const innerX = edge.x;
  const cx = innerX + side * w * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, edge.y - 2, w * 0.46, Math.max(3, h * 0.08), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(cx, edge.y);
  if (side > 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -w * 0.5, -h, w, h);
  ctx.restore();
}

/** Snow stone lane divider sprite laid along the projected collision line x = wx, DIV_TOP..DIV_BOT. */
function drawSnowDivider(ctx: CanvasRenderingContext2D, img: HTMLImageElement, wx: number): void {
  const pTop = projectPoint(wx, DIV_TOP);
  const pBot = projectPoint(wx, DIV_BOT);
  const rise = 11 * pTop.s;
  const topX = pTop.x;
  const topY = pTop.y - rise;
  const len = Math.hypot(pBot.x - topX, pBot.y - topY);
  const ang = Math.atan2(pBot.x - topX, pBot.y - topY);
  const w = 18;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.moveTo(pTop.x + 3, pTop.y + 2);
  ctx.lineTo(pTop.x + 3 + w * 0.6, pTop.y + 3);
  ctx.lineTo(pBot.x + 5 + w * 0.6, pBot.y + 6);
  ctx.lineTo(pBot.x + 3, pBot.y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.translate(topX, topY);
  ctx.rotate(-ang);
  ctx.drawImage(img, -w * 0.5, 0, w, len);
  ctx.restore();
}

/** One outer decoration: [kind, world row, gap, scale, flipX].
 * gap > 0: inner edge sits `gap` world units outside the wall; gap < 0: centred |gap| px from the canvas border. */
type DecoSpot = [string, number, number, number, boolean];

interface FieldDecoLayout {
  /** kind -> [image keys in fallback order, base height px] */
  kinds: Record<string, [string[], number]>;
  shadow: string;
  left: DecoSpot[];
  right: DecoSpot[];
}

/** Per-theme hand-placed, deliberately asymmetric outer decoration layouts (never inside the road). */
const FIELD_DECO_LAYOUTS: Record<number, FieldDecoLayout> = {
  0: {
    kinds: {
      single: [['pineSingle'], 90],
      cluster: [['pineCluster', 'pine'], 105],
      pine: [['pine', 'pineSingle'], 90],
      rock: [['rock'], 84],
    },
    shadow: 'rgba(15, 23, 42, 0.18)',
    left: [
    ['single', 132, 34, 0.74, false],
    ['cluster', 158, 104, 0.7, false],
    ['rock', 204, 18, 0.6, false],
    ['pine', 236, 74, 0.82, true],
    ['single', 278, 14, 0.9, false],
    ['rock', 300, 118, 0.72, true],
    ['single', 338, 56, 0.86, false],
    ['cluster', 392, 28, 0.9, false],
    ['rock', 428, 78, 0.74, false],
    ['cluster', NECK_Y - 28, 46, 0.95, false],
    ['single', 470, -16, 0.85, false],
    ['rock', 560, -14, 0.74, false],
    ['pine', 640, -18, 0.9, false],
    ['single', 722, -12, 1.0, true],
      ],
    right: [
    ['pine', 146, 62, 0.7, true],
    ['single', 188, 16, 0.8, true],
    ['cluster', 222, 98, 0.76, true],
    ['rock', 262, 38, 0.64, true],
    ['single', 306, 86, 0.92, false],
    ['single', 352, 18, 0.84, true],
    ['rock', 378, 92, 0.8, true],
    ['pine', 414, 44, 0.9, true],
    ['single', NECK_Y - 18, 64, 0.9, true],
    ['rock', 498, -16, 0.7, true],
    ['single', 588, -14, 0.9, true],
    ['pine', 668, -18, 0.95, true],
    ['rock', 742, -14, 0.82, false],
      ],
  },
  1: {
    kinds: {
      tall: [['tall'], 96],
      cluster: [['cluster'], 88],
      low: [['low'], 72],
      brazier: [['brazier'], 78],
    },
    shadow: 'rgba(62, 40, 16, 0.22)',
    left: [
      ['brazier', 178, 20, 0.72, false],
      ['low', 214, 70, 0.66, false],
      ['tall', 252, 16, 0.86, false],
      ['cluster', 300, 46, 0.8, false],
      ['tall', 346, 12, 0.92, true],
      ['low', 574, -20, 0.75, false],
      ['tall', 640, -14, 1.0, false],
      ['brazier', 706, -12, 0.66, false],
    ],
    right: [
      ['tall', 186, 14, 0.82, true],
      ['cluster', 236, 34, 0.74, true],
      ['low', 288, 64, 0.7, true],
      ['brazier', 334, 16, 0.86, true],
      ['low', 602, -16, 0.6, true],
      ['brazier', 690, -12, 0.7, true],
    ],
  },
};

/**
 * Outer decorations around the field-N road, drawn whole on top of the outline (anchored outside
 * the road edge), sorted top to bottom so lower props overlap higher ones for 2.5D depth.
 */
function drawFieldDecos(ctx: CanvasRenderingContext2D, ti: number, d: FieldDecoImages): void {
  const layout = FIELD_DECO_LAYOUTS[ti];
  if (!layout) return;
  type Spot = { img: HTMLImageElement; x: number; y: number; h: number; flip: boolean };
  const spots: Spot[] = [];
  const add = (kind: string, side: -1 | 1, wy: number, gap: number, scale: number, flip: boolean) => {
    const def = layout.kinds[kind];
    if (!def) return;
    let img: HTMLImageElement | null | undefined = null;
    for (const k of def[0]) {
      img = d[k];
      if (img) break;
    }
    if (!img) return;
    const baseH = def[1];
    const wb = wallBounds(ti, wy);
    const p = projectPoint(side < 0 ? wb[0] - Math.max(0, gap) : wb[1] + Math.max(0, gap), wy);
    const h = baseH * scale * (p.s / 1.15);
    const w = h * (img.width / Math.max(1, img.height));
    const cx = gap < 0 ? (side < 0 ? -gap : W + gap) : p.x + side * w * 0.5;
    if (cx + w * 0.5 < 0 || cx - w * 0.5 > W) return;
    spots.push({ img, x: cx, y: p.y, h, flip });
  };
  for (const [k, wy, gap, sc, fl] of layout.left) add(k, -1, wy, gap, sc, fl);
  for (const [k, wy, gap, sc, fl] of layout.right) add(k, 1, wy, gap, sc, fl);
  spots.sort((a, b) => a.y - b.y);

  ctx.save();
  for (const sp of spots) {
    const w = sp.h * (sp.img.width / Math.max(1, sp.img.height));
    ctx.fillStyle = layout.shadow;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y - 1, w * 0.42, Math.max(2.5, sp.h * 0.07), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (sp.flip) ctx.scale(-1, 1);
    ctx.drawImage(sp.img, -w * 0.5, -sp.h, w, sp.h);
    ctx.restore();
  }
  ctx.restore();
}

/** Outer ground palette per theme for the split (field-N) battlefield. */
const FIELD_GROUND_PALETTES: Record<
  number,
  { top: string; mid: string; bot: string; shade: string; patches: Array<[number, number, number, number]> }
> = {
  0: {
    top: '#cfe3f5',
    mid: '#d9eaf8',
    bot: '#c8ddf0',
    shade: '148, 179, 214',
    patches: [
      [40, 230, 90, 0.1],
      [380, 260, 90, 0.1],
      [30, 560, 120, 0.08],
      [392, 600, 120, 0.08],
      [210, 130, 160, 0.06],
    ],
  },
  1: {
    top: '#d8be8f',
    mid: '#c29f6c',
    bot: '#a37e4e',
    shade: '92, 61, 30',
    patches: [
      [36, 250, 96, 0.22],
      [392, 214, 84, 0.18],
      [24, 600, 120, 0.2],
      [400, 640, 110, 0.22],
      [210, 128, 160, 0.12],
    ],
  },
};

/** Sealed-bay cross walls per theme (exact collision spans at SEAL_TOP..SEAL_BOT) and their tones. */
const SEALED_BAYS: Record<number, { spans: Array<[number, number]>; top: string; front: string; side: string }> = {
  1: { spans: [[DIV_R, 376]], top: '#e2bf7e', front: '#6b4a26', side: '#a77c45' },
};

/** Draws the sealed-bay cross walls (with crenellation caps) for the split battlefield. */
function drawSealedBayWalls(ctx: CanvasRenderingContext2D, ti: number): void {
  const bay = SEALED_BAYS[ti];
  if (!bay) return;
  for (const [x1, x2] of bay.spans) {
    draw3DWallStrip(ctx, x1, SEAL_TOP, x2, SEAL_BOT, 2, 16, bay.top, bay.front, bay.side);
    for (let bx = x1 + 6; bx < x2 - 8; bx += 18) {
      const bp = projectPoint(bx, SEAL_TOP + 8);
      ctx.fillStyle = bay.top;
      ctx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      ctx.strokeStyle = 'rgba(58, 36, 14, 0.9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
    }
  }
}

/** Perspective breach line (BREACH_Y): defense line the red army must not cross. */
function drawBreachLine(bgCtx: CanvasRenderingContext2D, ti: number): void {
  const wbBr = wallBounds(ti, BREACH_Y);
  const pBrL = projectPoint(wbBr[0] + 4, BREACH_Y);
  const pBrR = projectPoint(wbBr[1] - 4, BREACH_Y);
  bgCtx.strokeStyle = 'rgba(239,68,68,0.28)';
  bgCtx.lineWidth = 7;
  bgCtx.beginPath();
  bgCtx.moveTo(pBrL.x, pBrL.y);
  bgCtx.lineTo(pBrR.x, pBrR.y);
  bgCtx.stroke();
  bgCtx.strokeStyle = 'rgba(248,113,113,0.92)';
  bgCtx.setLineDash([8, 6]);
  bgCtx.lineWidth = 2.4;
  bgCtx.beginPath();
  bgCtx.moveTo(pBrL.x, pBrL.y);
  bgCtx.lineTo(pBrR.x, pBrR.y);
  bgCtx.stroke();
  bgCtx.setLineDash([]);
}

export function drawBgMap(
  ctx: CanvasRenderingContext2D,
  ti: number,
  floorTileImg?: HTMLImageElement | null,
  backdropImg?: HTMLImageElement | null,
  hasThroneSprite = false,
  envProps?: EnvPropImages,
  fullMapImg?: HTMLImageElement | null,
  fieldMapImg?: HTMLImageElement | null,
  outerMapImg?: HTMLImageElement | null,
  decoProps?: FieldDecoImages,
): void {
  const bgCtx = ctx;

  // Split battlefield (ti 0..4): outer art everywhere, field art only inside the real collision outline
  if (fieldMapImg && ti >= 0 && ti <= 4) {
    const edgeL: Array<{ x: number; y: number }> = [];
    const edgeR: Array<{ x: number; y: number }> = [];
    for (let y = MAP_TOP; y <= H; y += 6) {
      const b = wallBounds(ti, y);
      edgeL.push(projectPoint(b[0], y));
      edgeR.push(projectPoint(b[1], y));
    }
    const strokeEdges = (style: string, width: number) => {
      bgCtx.strokeStyle = style;
      bgCtx.lineWidth = width;
      for (const pts of [edgeL, edgeR]) {
        bgCtx.beginPath();
        bgCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y);
        bgCtx.stroke();
      }
    };
    if (outerMapImg) {
      bgCtx.drawImage(outerMapImg, 0, 0, W, H);
    } else {
      // Clean theme ground outside the road (no cropped painted backdrop)
      const pal = FIELD_GROUND_PALETTES[ti] ?? FIELD_GROUND_PALETTES[0];
      const g = bgCtx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.top);
      g.addColorStop(0.5, pal.mid);
      g.addColorStop(1, pal.bot);
      bgCtx.fillStyle = g;
      bgCtx.fillRect(0, 0, W, H);
      // Soft ground shading patches
      for (const [dx, dy, dr, da] of pal.patches) {
        const rg = bgCtx.createRadialGradient(dx, dy, dr * 0.1, dx, dy, dr);
        rg.addColorStop(0, `rgba(${pal.shade}, ${da})`);
        rg.addColorStop(1, `rgba(${pal.shade}, 0)`);
        bgCtx.fillStyle = rg;
        bgCtx.fillRect(dx - dr, dy - dr, dr * 2, dr * 2);
      }
    }
    bgCtx.save();
    bgCtx.beginPath();
    bgCtx.moveTo(edgeL[0].x, edgeL[0].y);
    for (let i = 1; i < edgeL.length; i++) bgCtx.lineTo(edgeL[i].x, edgeL[i].y);
    for (let i = edgeR.length - 1; i >= 0; i--) bgCtx.lineTo(edgeR[i].x, edgeR[i].y);
    bgCtx.closePath();
    bgCtx.clip();
    bgCtx.drawImage(fieldMapImg, 0, 0, W, H);
    // Inner edge contact shadow (only the inside half of the stroke survives the clip)
    bgCtx.lineJoin = 'round';
    strokeEdges('rgba(10, 15, 28, 0.24)', 20);
    bgCtx.restore();
    bgCtx.save();
    bgCtx.lineJoin = 'round';
    bgCtx.lineCap = 'round';
    strokeEdges('rgba(10, 15, 28, 0.34)', 8);
    strokeEdges('rgba(15, 23, 42, 0.72)', 2.6);
    bgCtx.restore();
    drawSealedBayWalls(bgCtx, ti);
    if (decoProps) drawFieldDecos(bgCtx, ti, decoProps);
    drawBreachLine(bgCtx, ti);
    return;
  }

  // Hand-painted full battlefield (ti 0..4): one image replaces backdrop, road, cliffs, walls and bays.
  // Special modes (ti 5..7) and missing images fall through to the procedural renderer below.
  if (fullMapImg && ti >= 0 && ti <= 4) {
    bgCtx.drawImage(fullMapImg, 0, 0, W, H);
    // Edge reinforcement along the real collision walls so the playable road reads clearly
    const edgeL: Array<{ x: number; y: number }> = [];
    const edgeR: Array<{ x: number; y: number }> = [];
    for (let y = MAP_TOP; y <= H; y += 6) {
      const b = wallBounds(ti, y);
      edgeL.push(projectPoint(b[0], y));
      edgeR.push(projectPoint(b[1], y));
    }
    const strokeEdges = (style: string, width: number) => {
      bgCtx.strokeStyle = style;
      bgCtx.lineWidth = width;
      for (const pts of [edgeL, edgeR]) {
        bgCtx.beginPath();
        bgCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y);
        bgCtx.stroke();
      }
    };
    // Soft boundary: tone down everything outside the road instead of a hard dark outline,
    // plus a thin light lip just inside the edge so the border still reads.
    const EDGE_STYLE: Record<number, { dim: string; shade: string; lip: string }> = {
      1: { dim: 'rgba(70, 45, 20, 0.22)', shade: 'rgba(50, 30, 10, 0.16)', lip: 'rgba(255, 236, 190, 0.6)' },
      2: { dim: 'rgba(15, 10, 35, 0.28)', shade: 'rgba(10, 5, 25, 0.18)', lip: 'rgba(200, 180, 255, 0.45)' },
      3: { dim: 'rgba(30, 10, 5, 0.25)', shade: 'rgba(20, 5, 0, 0.18)', lip: 'rgba(255, 190, 140, 0.4)' },
      4: { dim: 'rgba(10, 15, 30, 0.28)', shade: 'rgba(5, 10, 20, 0.18)', lip: 'rgba(210, 220, 235, 0.45)' },
    };
    const es = EDGE_STYLE[ti];
    // Theme 0's painting already follows the collision outline: no drawn boundary at all
    if (!es) {
      drawBreachLine(bgCtx, ti);
      return;
    }
    const roadPath = () => {
      bgCtx.beginPath();
      bgCtx.moveTo(edgeL[0].x, 0);
      for (const p of edgeL) bgCtx.lineTo(p.x, p.y);
      for (let i = edgeR.length - 1; i >= 0; i--) bgCtx.lineTo(edgeR[i].x, edgeR[i].y);
      bgCtx.lineTo(edgeR[0].x, 0);
      bgCtx.closePath();
    };
    bgCtx.save();
    bgCtx.lineJoin = 'round';
    bgCtx.lineCap = 'round';
    // Outside: tint + soft contact shade hugging the edge
    bgCtx.save();
    bgCtx.beginPath();
    bgCtx.rect(0, 0, W, H);
    bgCtx.moveTo(edgeL[0].x, 0);
    for (const p of edgeL) bgCtx.lineTo(p.x, p.y);
    for (let i = edgeR.length - 1; i >= 0; i--) bgCtx.lineTo(edgeR[i].x, edgeR[i].y);
    bgCtx.lineTo(edgeR[0].x, 0);
    bgCtx.closePath();
    bgCtx.clip('evenodd');
    bgCtx.fillStyle = es.dim;
    bgCtx.fillRect(0, 0, W, H);
    strokeEdges(es.shade, 14);
    bgCtx.restore();
    // Inside: thin light lip along the edge
    bgCtx.save();
    roadPath();
    bgCtx.clip();
    strokeEdges(es.lip, 3);
    bgCtx.restore();
    bgCtx.restore();
    drawBreachLine(bgCtx, ti);
    return;
  }

  if (backdropImg) {
    const iw = backdropImg.width || W;
    const ih = backdropImg.height || H;
    const sc = Math.max((W + 8) / iw, (H + 8) / ih);
    const dw = iw * sc;
    const dh = ih * sc;
    bgCtx.save();
    bgCtx.filter = 'blur(0.6px) brightness(0.86) saturate(0.95)';
    bgCtx.drawImage(backdropImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);
    bgCtx.filter = 'none';
    bgCtx.restore();

    // Theme atmospheric mist + outer vignette so backdrop reads as recessed diorama
    const mistCol =
      ti === 0
        ? 'rgba(186,230,253,0.14)'
        : ti === 1 || ti === 6
          ? 'rgba(217,119,6,0.12)'
          : ti === 2 || ti === 5
            ? 'rgba(49,46,129,0.22)'
            : ti === 3
              ? 'rgba(124,45,18,0.20)'
              : 'rgba(15,23,42,0.22)';
    const mistGrad = bgCtx.createLinearGradient(0, 0, 0, H);
    mistGrad.addColorStop(0, mistCol);
    mistGrad.addColorStop(0.42, 'rgba(6,10,18,0.08)');
    mistGrad.addColorStop(1, 'rgba(4,8,16,0.34)');
    bgCtx.fillStyle = mistGrad;
    bgCtx.fillRect(0, 0, W, H);

    const vig = bgCtx.createRadialGradient(W * 0.5, H * 0.48, W * 0.24, W * 0.5, H * 0.52, H * 0.62);
    vig.addColorStop(0, 'rgba(4,8,16,0)');
    vig.addColorStop(1, 'rgba(4,8,16,0.28)');
    bgCtx.fillStyle = vig;
    bgCtx.fillRect(0, 0, W, H);
  } else {
  // 1. Atmospheric 3D horizon sky & surrounding valley/chasm backdrop
  const skyGrad = bgCtx.createLinearGradient(0, 0, 0, H);
  if (ti === 0) {
    skyGrad.addColorStop(0, '#0c1c36');
    skyGrad.addColorStop(0.14, '#1e40af');
    skyGrad.addColorStop(0.23, '#7dd3fc');
    skyGrad.addColorStop(0.28, '#e0f2fe');
    skyGrad.addColorStop(0.55, '#cbd5e1');
    skyGrad.addColorStop(1, '#94a3b8');
  } else if (ti === 1 || ti === 6) {
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(0.13, '#451a03');
    skyGrad.addColorStop(0.22, '#b45309');
    skyGrad.addColorStop(0.28, '#f59e0b');
    skyGrad.addColorStop(0.45, '#334155');
    skyGrad.addColorStop(1, '#0f172a');
  } else if (ti === 2 || ti === 5) {
    skyGrad.addColorStop(0, '#02040a');
    skyGrad.addColorStop(0.15, '#1e1b4b');
    skyGrad.addColorStop(0.25, '#312e81');
    skyGrad.addColorStop(0.36, '#0f172a');
    skyGrad.addColorStop(1, '#020617');
  } else if (ti === 4) {
    skyGrad.addColorStop(0, '#0a1024');
    skyGrad.addColorStop(0.14, '#1e293b');
    skyGrad.addColorStop(0.24, '#7c2d12');
    skyGrad.addColorStop(0.35, '#1e1b24');
    skyGrad.addColorStop(0.7, '#0f172a');
    skyGrad.addColorStop(1, '#090d16');
  } else {
    skyGrad.addColorStop(0, '#120408');
    skyGrad.addColorStop(0.14, '#450a0a');
    skyGrad.addColorStop(0.24, '#9a3412');
    skyGrad.addColorStop(0.34, '#291512');
    skyGrad.addColorStop(0.7, '#1c0c0a');
    skyGrad.addColorStop(1, '#0c0505');
  }
  bgCtx.fillStyle = skyGrad;
  bgCtx.fillRect(0, 0, W, H);

  // Distant horizon landscape silhouettes (mountains / citadel spires / abyssal moon / volcanic caldera / imperial siege ramparts)
  if (ti === 0) {
    bgCtx.fillStyle = '#334155';
    bgCtx.beginPath();
    bgCtx.moveTo(0, 172);
    bgCtx.lineTo(36, 114);
    bgCtx.lineTo(84, 146);
    bgCtx.lineTo(138, 96);
    bgCtx.lineTo(192, 134);
    bgCtx.lineTo(258, 92);
    bgCtx.lineTo(318, 138);
    bgCtx.lineTo(376, 108);
    bgCtx.lineTo(W, 158);
    bgCtx.lineTo(W, 180);
    bgCtx.lineTo(0, 180);
    bgCtx.closePath();
    bgCtx.fill();

    // Snow caps on distant peaks
    bgCtx.fillStyle = '#e0f2fe';
    const peaks = [
      [36, 114, 18],
      [138, 96, 22],
      [258, 92, 24],
      [376, 108, 20],
    ];
    for (const [px, py, pw] of peaks) {
      bgCtx.beginPath();
      bgCtx.moveTo(px, py);
      bgCtx.lineTo(px + pw, py + pw * 0.85);
      bgCtx.lineTo(px + pw * 0.25, py + pw * 0.62);
      bgCtx.lineTo(px - pw * 0.2, py + pw * 0.82);
      bgCtx.lineTo(px - pw, py + pw * 0.85);
      bgCtx.closePath();
      bgCtx.fill();
    }
  } else if (ti === 1) {
    // Sunset sun glow + distant desert mesas & battlements
    const sunGrad = bgCtx.createRadialGradient(W * 0.5, 136, 6, W * 0.5, 136, 115);
    sunGrad.addColorStop(0, 'rgba(254,240,138,0.65)');
    sunGrad.addColorStop(0.5, 'rgba(245,158,11,0.22)');
    sunGrad.addColorStop(1, 'rgba(245,158,11,0)');
    bgCtx.fillStyle = sunGrad;
    bgCtx.fillRect(0, 40, W, 160);

    bgCtx.fillStyle = '#451a03';
    bgCtx.beginPath();
    bgCtx.moveTo(0, 168);
    bgCtx.lineTo(24, 126);
    bgCtx.lineTo(76, 126);
    bgCtx.lineTo(96, 152);
    bgCtx.lineTo(324, 152);
    bgCtx.lineTo(346, 122);
    bgCtx.lineTo(396, 122);
    bgCtx.lineTo(W, 164);
    bgCtx.lineTo(W, 182);
    bgCtx.lineTo(0, 182);
    bgCtx.closePath();
    bgCtx.fill();
  } else if (ti === 2 || ti === 5) {
    // Abyssal night moon & glowing arcane chasm mist
    const moonGrad = bgCtx.createRadialGradient(W * 0.5, 116, 4, W * 0.5, 116, 95);
    moonGrad.addColorStop(0, 'rgba(196,181,253,0.75)');
    moonGrad.addColorStop(0.35, 'rgba(99,102,241,0.30)');
    moonGrad.addColorStop(1, 'rgba(30,27,75,0)');
    bgCtx.fillStyle = moonGrad;
    bgCtx.fillRect(0, 30, W, 170);

    // Stars
    bgCtx.fillStyle = 'rgba(224,231,255,0.6)';
    for (let st = 0; st < 28; st++) {
      const sx = ((st * 73 + 19) % (W - 20)) + 10;
      const sy = ((st * 37 + 11) % 125) + 12;
      bgCtx.fillRect(sx, sy, st % 3 === 0 ? 2 : 1.3, st % 3 === 0 ? 2 : 1.3);
    }

    // Deep chasm glowing mist lines on left & right of bridge
    const chasmL = bgCtx.createLinearGradient(0, 220, 0, H);
    chasmL.addColorStop(0, 'rgba(56,189,248,0.12)');
    chasmL.addColorStop(0.5, 'rgba(99,102,241,0.08)');
    chasmL.addColorStop(1, 'rgba(15,23,42,0)');
    bgCtx.fillStyle = chasmL;
    bgCtx.fillRect(0, 200, W, H - 200);
  } else if (ti === 4) {
    // Stormy siege twilight sky + flanking distant citadel towers & siege braziers
    const duskGrad = bgCtx.createRadialGradient(W * 0.5, 134, 12, W * 0.5, 134, 165);
    duskGrad.addColorStop(0, 'rgba(245,158,11,0.45)');
    duskGrad.addColorStop(0.5, 'rgba(153,27,27,0.24)');
    duskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    bgCtx.fillStyle = duskGrad;
    bgCtx.fillRect(0, 20, W, 180);

    bgCtx.fillStyle = '#1e293b';
    bgCtx.beginPath();
    bgCtx.moveTo(0, 174);
    bgCtx.lineTo(18, 120);
    bgCtx.lineTo(54, 120);
    bgCtx.lineTo(72, 150);
    bgCtx.lineTo(348, 150);
    bgCtx.lineTo(366, 120);
    bgCtx.lineTo(402, 120);
    bgCtx.lineTo(W, 174);
    bgCtx.lineTo(W, 186);
    bgCtx.lineTo(0, 186);
    bgCtx.closePath();
    bgCtx.fill();

    // Glowing siege braziers along outer chasm flanks
    for (const [bx, by] of [
      [24, 240],
      [396, 240],
      [20, 410],
      [400, 410],
    ]) {
      const bGlow = bgCtx.createRadialGradient(bx, by, 2, bx, by, 24);
      bGlow.addColorStop(0, 'rgba(251,191,36,0.72)');
      bGlow.addColorStop(0.5, 'rgba(234,88,12,0.3)');
      bGlow.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = bGlow;
      bgCtx.fillRect(bx - 24, by - 24, 48, 48);
      bgCtx.fillStyle = '#f97316';
      bgCtx.beginPath();
      bgCtx.arc(bx, by, 4, 0, Math.PI * 2);
      bgCtx.fill();
    }
  } else {
    // Volcanic ember glow + jagged obsidian volcanoes + lava fissures in chasm
    const caldera = bgCtx.createRadialGradient(W * 0.5, 130, 8, W * 0.5, 130, 150);
    caldera.addColorStop(0, 'rgba(251,146,60,0.55)');
    caldera.addColorStop(0.45, 'rgba(220,38,38,0.26)');
    caldera.addColorStop(1, 'rgba(0,0,0,0)');
    bgCtx.fillStyle = caldera;
    bgCtx.fillRect(0, 20, W, 180);

    bgCtx.fillStyle = '#271210';
    bgCtx.beginPath();
    bgCtx.moveTo(0, 172);
    bgCtx.lineTo(38, 108);
    bgCtx.lineTo(74, 142);
    bgCtx.lineTo(130, 102);
    bgCtx.lineTo(166, 102);
    bgCtx.lineTo(205, 146);
    bgCtx.lineTo(266, 98);
    bgCtx.lineTo(298, 98);
    bgCtx.lineTo(346, 138);
    bgCtx.lineTo(386, 112);
    bgCtx.lineTo(W, 162);
    bgCtx.lineTo(W, 184);
    bgCtx.lineTo(0, 184);
    bgCtx.closePath();
    bgCtx.fill();

    // Glowing magma veins along chasm flanks
    bgCtx.strokeStyle = 'rgba(249,115,22,0.45)';
    bgCtx.lineWidth = 3;
    const veins = [
      [18, 220, 44, 340, 16, 480],
      [402, 230, 376, 360, 404, 510],
      [14, 520, 34, 640, 10, 740],
      [406, 540, 386, 650, 410, 745],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of veins) {
      bgCtx.beginPath();
      bgCtx.moveTo(x1, y1);
      bgCtx.lineTo(x2, y2);
      bgCtx.lineTo(x3, y3);
      bgCtx.stroke();
    }
  }
  }

  // 2. Sample projected road edges along Y
  const leftPts: Array<{ x: number; y: number; s: number; wy: number }> = [];
  const rightPts: Array<{ x: number; y: number; s: number; wy: number }> = [];
  for (let y = MAP_TOP; y <= H; y += 6) {
    const b = wallBounds(ti, y);
    const pL = projectPoint(b[0], y);
    const pR = projectPoint(b[1], y);
    leftPts.push({ ...pL, wy: y });
    rightPts.push({ ...pR, wy: y });
  }

  // 3. 3D Extruded Outer Cliff / Bridge Drop Wall underneath road edges
  const dropPx = ti === 2 ? 34 : 20;
  bgCtx.fillStyle = ti === 0 ? '#475569' : ti === 1 ? '#2c221a' : '#0f172a';
  // Left outer cliff face
  bgCtx.beginPath();
  bgCtx.moveTo(leftPts[0].x - 6 * leftPts[0].s, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) {
    bgCtx.lineTo(leftPts[i].x - 6 * leftPts[i].s, leftPts[i].y);
  }
  for (let i = leftPts.length - 1; i >= 0; i--) {
    bgCtx.lineTo(leftPts[i].x - (14 + (ti === 2 ? 4 : 10)) * leftPts[i].s, leftPts[i].y + dropPx * leftPts[i].s);
  }
  bgCtx.closePath();
  bgCtx.fill();

  // Right outer cliff face
  bgCtx.beginPath();
  bgCtx.moveTo(rightPts[0].x + 6 * rightPts[0].s, rightPts[0].y);
  for (let i = 1; i < rightPts.length; i++) {
    bgCtx.lineTo(rightPts[i].x + 6 * rightPts[i].s, rightPts[i].y);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    bgCtx.lineTo(rightPts[i].x + (14 + (ti === 2 ? 4 : 10)) * rightPts[i].s, rightPts[i].y + dropPx * rightPts[i].s);
  }
  bgCtx.closePath();
  bgCtx.fill();

  // Theme 2 bridge support piers plunging into the abyss
  if (ti === 2) {
    for (const py of [235, 345, 455, 585]) {
      const b = wallBounds(ti, py);
      const pL = projectPoint(b[0] - 4, py);
      const pR = projectPoint(b[1] + 4, py);
      bgCtx.fillStyle = '#1e293b';
      bgCtx.fillRect(pL.x - 16 * pL.s, pL.y + 4, 14 * pL.s, 72 * pL.s);
      bgCtx.fillRect(pR.x + 2 * pR.s, pR.y + 4, 14 * pR.s, 72 * pR.s);
      bgCtx.fillStyle = '#334155';
      bgCtx.fillRect(pL.x - 16 * pL.s, pL.y + 4, 5 * pL.s, 72 * pL.s);
      bgCtx.fillRect(pR.x + 2 * pR.s, pR.y + 4, 5 * pR.s, 72 * pR.s);
    }
  }

  // Theme 0 snowy rocky embankments & layered 2.5D snow-dusted pine trees on sides (only in procedural fallback)
  if (!backdropImg && ti === 0) {
    const trees = [
      [32, 224, 0.72],
      [388, 236, 0.72],
      [28, 312, 0.8],
      [392, 322, 0.8],
      [48, 396, 0.9],
      [372, 408, 0.9],
      [22, 530, 1.02],
      [398, 540, 1.02],
    ];
    for (const [tx, ty, ts] of trees) {
      // Ground shadow
      bgCtx.fillStyle = 'rgba(30,58,95,0.22)';
      bgCtx.beginPath();
      bgCtx.ellipse(tx + 3 * ts, ty + 2 * ts, 11 * ts, 4.2 * ts, 0, 0, Math.PI * 2);
      bgCtx.fill();
      // Trunk
      bgCtx.fillStyle = '#4a2e18';
      bgCtx.fillRect(tx - 2.2 * ts, ty - 4 * ts, 4.4 * ts, 6 * ts);
      // 3 stacked pine tiers with snow caps
      const tiers = [
        { yOff: -3, w: 13, h: 12 },
        { yOff: -11, w: 10.5, h: 11 },
        { yOff: -18, w: 7.5, h: 10 },
      ];
      for (const tr of tiers) {
        bgCtx.fillStyle = '#14532d';
        bgCtx.beginPath();
        bgCtx.moveTo(tx, ty + (tr.yOff - tr.h) * ts);
        bgCtx.lineTo(tx + tr.w * ts, ty + tr.yOff * ts);
        bgCtx.lineTo(tx - tr.w * ts, ty + tr.yOff * ts);
        bgCtx.closePath();
        bgCtx.fill();
        bgCtx.fillStyle = '#1e3a5f';
        bgCtx.beginPath();
        bgCtx.moveTo(tx, ty + (tr.yOff - tr.h) * ts);
        bgCtx.lineTo(tx + tr.w * ts, ty + tr.yOff * ts);
        bgCtx.lineTo(tx, ty + tr.yOff * ts);
        bgCtx.closePath();
        bgCtx.fill();
        bgCtx.fillStyle = '#e0f2fe';
        bgCtx.beginPath();
        bgCtx.moveTo(tx, ty + (tr.yOff - tr.h) * ts);
        bgCtx.lineTo(tx + tr.w * 0.56 * ts, ty + (tr.yOff - tr.h * 0.45) * ts);
        bgCtx.lineTo(tx - tr.w * 0.56 * ts, ty + (tr.yOff - tr.h * 0.45) * ts);
        bgCtx.closePath();
        bgCtx.fill();
      }
    }
  }

  // 3b. Theme 0 modular snow-canyon shoulders (baked once; road floor below covers any overlap)
  if (ti === 0 && envProps) {
    const pine = envProps.decoSnowPine;
    const rock = envProps.decoSnowRock;
    const decos: Array<[HTMLImageElement | null | undefined, number, number, number]> = [
      [pine, 180, 90, 10],
      [rock, 260, 80, 6],
      [rock, NECK_Y - 18, 80, 2],
      [rock, NECK_Y + 18, 80, 2],
      [pine, 470, 90, 10],
      [rock, 580, 80, 6],
    ];
    for (const [img, wy, baseH, gap] of decos) {
      if (!img) continue;
      drawShoulderDeco(bgCtx, img, ti, wy, -1, baseH, Math.max(8, gap));
      drawShoulderDeco(bgCtx, img, ti, wy, 1, baseH, Math.max(8, gap));
    }
  }

  // 4. Playable 3D Perspective Road Floor Polygon
  const traceRoad = () => {
    bgCtx.beginPath();
    bgCtx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) bgCtx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = rightPts.length - 1; i >= 0; i--) bgCtx.lineTo(rightPts[i].x, rightPts[i].y);
    bgCtx.closePath();
  };

  // Multi-layer dark outer contact shadow grounding the road onto the backdrop
  bgCtx.save();
  bgCtx.lineJoin = 'round';
  traceRoad();
  bgCtx.strokeStyle = 'rgba(4,8,16,0.28)';
  bgCtx.lineWidth = 26;
  bgCtx.stroke();
  bgCtx.strokeStyle = 'rgba(4,8,16,0.42)';
  bgCtx.lineWidth = 14;
  bgCtx.stroke();
  bgCtx.restore();

  const floorGrad = bgCtx.createLinearGradient(0, leftPts[0].y, 0, H);
  if (ti === 0) {
    floorGrad.addColorStop(0, '#9e7d5e');
    floorGrad.addColorStop(0.35, '#c2996f');
    floorGrad.addColorStop(0.75, '#d8ae80');
    floorGrad.addColorStop(1, '#e3bc8f');
  } else if (ti === 1 || ti === 6) {
    floorGrad.addColorStop(0, '#8c765a');
    floorGrad.addColorStop(0.35, '#b69b75');
    floorGrad.addColorStop(0.75, '#cfb38a');
    floorGrad.addColorStop(1, '#dcc29a');
  } else if (ti === 2 || ti === 5) {
    floorGrad.addColorStop(0, '#4b5563');
    floorGrad.addColorStop(0.35, '#6b7280');
    floorGrad.addColorStop(0.75, '#9ca3af');
    floorGrad.addColorStop(1, '#aeb6c2');
  } else if (ti === 4) {
    floorGrad.addColorStop(0, '#3f3f46');
    floorGrad.addColorStop(0.35, '#52525b');
    floorGrad.addColorStop(0.75, '#71717a');
    floorGrad.addColorStop(1, '#78716c');
  } else {
    floorGrad.addColorStop(0, '#443330');
    floorGrad.addColorStop(0.35, '#5c433c');
    floorGrad.addColorStop(0.75, '#78574c');
    floorGrad.addColorStop(1, '#8c6658');
  }
  traceRoad();
  if (floorTileImg) {
    bgCtx.save();
    bgCtx.clip();
    const pat = bgCtx.createPattern(floorTileImg, 'repeat');
    if (pat) {
      const tileSc = 108 / Math.max(1, floorTileImg.width);
      bgCtx.scale(tileSc, tileSc);
      bgCtx.fillStyle = pat;
      bgCtx.fillRect(0, 0, W / tileSc, H / tileSc);
    }
    bgCtx.restore();
    bgCtx.save();
    traceRoad();
    bgCtx.globalAlpha = 0.26;
    bgCtx.fillStyle = floorGrad;
    bgCtx.fill();
    bgCtx.restore();
  } else {
    bgCtx.fillStyle = floorGrad;
    bgCtx.fill();
  }

  // Smooth horizon blend along top road spawn boundary when custom backdrop is active
  if (backdropImg && ti !== 5) {
    bgCtx.save();
    traceRoad();
    bgCtx.clip();
    const topY = leftPts[0].y;
    const fadeH = 42;
    const topFade = bgCtx.createLinearGradient(0, topY, 0, topY + fadeH);
    topFade.addColorStop(0, 'rgba(8,12,24,0.45)');
    topFade.addColorStop(0.55, 'rgba(8,12,24,0.14)');
    topFade.addColorStop(1, 'rgba(8,12,24,0)');
    bgCtx.fillStyle = topFade;
    bgCtx.fillRect(0, topY, W, fadeH);
    bgCtx.restore();
  }

  // Perspective ground tiling & converging tracks clipped to road
  bgCtx.save();
  traceRoad();
  bgCtx.clip();

  // Perspective horizontal stone/plank courses (spacing compresses toward top!)
  bgCtx.strokeStyle =
    ti === 2 || ti === 4 || ti === 5 ? 'rgba(15,23,42,0.24)' : ti === 3 ? 'rgba(24,10,8,0.28)' : 'rgba(69,36,12,0.16)';
  bgCtx.lineWidth = 1.2;
  for (let wy = MAP_TOP + 22; wy < H; wy += 28) {
    const b = wallBounds(ti, wy);
    const pL = projectPoint(b[0], wy);
    const pR = projectPoint(b[1], wy);
    bgCtx.beginPath();
    bgCtx.moveTo(pL.x, pL.y);
    bgCtx.lineTo(pR.x, pR.y);
    bgCtx.stroke();
  }

  // Converging perspective longitudinal lane seams
  const laneXs =
    ti === 7
      ? [DIV5_1, DIV5_2, DIV5_3, DIV5_4]
      : ti === 3 || ti === 4 || ti === 5
        ? [DIV4_1, DIV4_2, DIV4_3]
        : [95, DIV_L, 210, DIV_R, 325];
  bgCtx.strokeStyle =
    ti === 2 || ti === 5
      ? 'rgba(30,41,59,0.24)'
      : ti === 4
        ? 'rgba(251,191,36,0.18)'
        : ti === 3
          ? 'rgba(249,115,22,0.18)'
          : 'rgba(80,44,16,0.13)';
  bgCtx.lineWidth = 1.3;
  for (const lx of laneXs) {
    const pTop = projectPoint(lx, MAP_TOP);
    const pBot = projectPoint(lx, H);
    bgCtx.beginPath();
    bgCtx.moveTo(pTop.x, pTop.y);
    bgCtx.lineTo(pBot.x, pBot.y);
    bgCtx.stroke();
  }

  // Subtle glowing rune carpet along center of Stage 3 abyssal bridge & Abyssal Throne Raid
  if (ti === 2 || ti === 5) {
    const cTopL = projectPoint(188, MAP_TOP);
    const cTopR = projectPoint(232, MAP_TOP);
    const cBotL = projectPoint(188, H);
    const cBotR = projectPoint(232, H);
    bgCtx.fillStyle = ti === 5 ? 'rgba(139,92,246,0.18)' : 'rgba(99,102,241,0.13)';
    bgCtx.beginPath();
    bgCtx.moveTo(cTopL.x, cTopL.y);
    bgCtx.lineTo(cTopR.x, cTopR.y);
    bgCtx.lineTo(cBotR.x, cBotR.y);
    bgCtx.lineTo(cBotL.x, cBotL.y);
    bgCtx.closePath();
    bgCtx.fill();
  }

  // Subtle golden circular arena emblem in upper Hero Arena (ti === 6)
  if (ti === 6) {
    const ap = projectPoint(210, 290);
    const rx = 86 * ap.s;
    const ry = 48 * ap.s;
    bgCtx.save();
    bgCtx.fillStyle = 'rgba(251,191,36,0.08)';
    bgCtx.beginPath();
    bgCtx.ellipse(ap.x, ap.y, rx, ry, 0, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.strokeStyle = 'rgba(251,191,36,0.34)';
    bgCtx.lineWidth = 2.4;
    bgCtx.beginPath();
    bgCtx.ellipse(ap.x, ap.y, rx, ry, 0, 0, Math.PI * 2);
    bgCtx.stroke();
    bgCtx.strokeStyle = 'rgba(254,240,138,0.24)';
    bgCtx.lineWidth = 1.4;
    bgCtx.beginPath();
    bgCtx.ellipse(ap.x, ap.y, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
    bgCtx.stroke();
    bgCtx.beginPath();
    bgCtx.moveTo(ap.x - rx * 0.85, ap.y);
    bgCtx.lineTo(ap.x + rx * 0.85, ap.y);
    bgCtx.moveTo(ap.x, ap.y - ry * 0.85);
    bgCtx.lineTo(ap.x, ap.y + ry * 0.85);
    bgCtx.stroke();
    bgCtx.restore();
  }

  // Inner parapet ambient occlusion shadow along road edges
  bgCtx.strokeStyle = 'rgba(6,10,20,0.28)';
  bgCtx.lineWidth = 10;
  traceRoad();
  bgCtx.stroke();

  // Distant atmospheric haze gradient near enemy fortress
  const hazeGrad = bgCtx.createLinearGradient(0, leftPts[0].y, 0, leftPts[0].y + 85);
  hazeGrad.addColorStop(
    0,
    ti === 0
      ? 'rgba(186,230,253,0.24)'
      : ti === 1 || ti === 6
        ? 'rgba(251,191,36,0.18)'
        : ti === 2 || ti === 5
          ? 'rgba(139,92,246,0.22)'
          : ti === 4
            ? 'rgba(245,158,11,0.22)'
            : 'rgba(249,115,22,0.24)',
  );
  hazeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  bgCtx.fillStyle = hazeGrad;
  bgCtx.fillRect(0, leftPts[0].y, W, 90);

  bgCtx.restore();

  // 5. Raised 3D Left & Right Parapet Walls (2.5D cartoon stone / antique bronze)
  const wallDark =
    ti === 0 ? '#334155' : ti === 1 || ti === 6 ? '#5c4028' : ti === 2 || ti === 5 ? '#1e2433' : ti === 3 ? '#241614' : '#1f2937';
  const wallMid =
    ti === 0 ? '#64748b' : ti === 1 || ti === 6 ? '#8f6841' : ti === 2 || ti === 5 ? '#3b4459' : ti === 3 ? '#4a2d28' : '#475569';
  const wallTop =
    ti === 0 ? '#cbd5e1' : ti === 1 || ti === 6 ? '#cfa56a' : ti === 2 || ti === 5 ? '#7c8aa3' : ti === 3 ? '#9a4a2c' : '#a68344';

  const drawSideParapet = (pts: Array<{ x: number; y: number; s: number }>, dir: -1 | 1) => {
    // Base wall body
    bgCtx.beginPath();
    bgCtx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y);
    for (let i = pts.length - 1; i >= 0; i--) {
      bgCtx.lineTo(pts[i].x + dir * 9 * pts[i].s, pts[i].y - 7 * pts[i].s);
    }
    bgCtx.closePath();
    bgCtx.fillStyle = wallDark;
    bgCtx.fill();
    bgCtx.strokeStyle = '#0f172a';
    bgCtx.lineWidth = 1.5;
    bgCtx.stroke();

    // Raised bevel top coping
    bgCtx.beginPath();
    bgCtx.moveTo(pts[0].x, pts[0].y - 5 * pts[0].s);
    for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y - 5 * pts[i].s);
    for (let i = pts.length - 1; i >= 0; i--) {
      bgCtx.lineTo(pts[i].x + dir * 9 * pts[i].s, pts[i].y - 9 * pts[i].s);
    }
    bgCtx.closePath();
    bgCtx.fillStyle = wallMid;
    bgCtx.fill();
    bgCtx.strokeStyle = '#0f172a';
    bgCtx.lineWidth = 1.5;
    bgCtx.stroke();

    // Stone brick seam ticks along top coping
    bgCtx.strokeStyle = 'rgba(15,23,42,0.52)';
    bgCtx.lineWidth = 1.1;
    for (let i = 3; i < pts.length - 2; i += 4) {
      const pt = pts[i];
      bgCtx.beginPath();
      bgCtx.moveTo(pt.x, pt.y - 5 * pt.s);
      bgCtx.lineTo(pt.x + dir * 9 * pt.s, pt.y - 9 * pt.s);
      bgCtx.stroke();
    }

    // Highlight edge line
    bgCtx.beginPath();
    bgCtx.moveTo(pts[0].x, pts[0].y - 5 * pts[0].s);
    for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y - 5 * pts[i].s);
    bgCtx.strokeStyle = wallTop;
    bgCtx.lineWidth = 1.6;
    bgCtx.stroke();

    // Periodic 3D parapet pillars / posts
    for (let i = 4; i < pts.length - 4; i += 14) {
      const pt = pts[i];
      const pw = 6.5 * pt.s;
      const ph = 11 * pt.s;
      const px = pt.x + (dir < 0 ? -pw : 0);
      bgCtx.fillStyle = wallDark;
      bgCtx.fillRect(px, pt.y - ph, pw, ph);
      bgCtx.fillStyle = wallTop;
      bgCtx.fillRect(px, pt.y - ph, pw, 3 * pt.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1.2;
      bgCtx.strokeRect(px, pt.y - ph, pw, ph);
    }
  };
  drawSideParapet(leftPts, -1);
  drawSideParapet(rightPts, 1);

  // 5b. Road edge reinforcement (ti 0..4): soft contact shadow + crisp cartoon outline on the collision edge
  if (ti >= 0 && ti <= 4) {
    bgCtx.save();
    bgCtx.lineJoin = 'round';
    bgCtx.lineCap = 'round';
    for (const [style, width] of [
      ['rgba(10, 15, 28, 0.34)', 8],
      ['rgba(15, 23, 42, 0.72)', 2.6],
    ] as const) {
      bgCtx.strokeStyle = style;
      bgCtx.lineWidth = width;
      for (const pts of [leftPts, rightPts]) {
        bgCtx.beginPath();
        bgCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) bgCtx.lineTo(pts[i].x, pts[i].y);
        bgCtx.stroke();
      }
    }
    bgCtx.restore();
  }

  // 6. Siege Castle Base Strip (ti === 4), Abyssal Throne Dais (ti === 5), or Soft Fog-of-War Road Horizon Blend (ti 0..3)
  const nb = wallBounds(ti, MAP_TOP);
  const pFL = projectPoint(nb[0] - 8, MAP_TOP);
  const pFR = projectPoint(nb[1] + 8, MAP_TOP);
  const fortW = pFR.x - pFL.x;
  const fortY = pFL.y;

  if (ti === 4) {
    bgCtx.fillStyle = '#0f172a';
    bgCtx.fillRect(pFL.x, fortY - 6, fortW, 10);
    bgCtx.fillStyle = '#334155';
    bgCtx.fillRect(pFL.x + 2, fortY - 4, fortW - 4, 6);
  } else if (ti === 5) {
    // Abyssal Throne Dais & Canvas2D obsidian throne fallback when prop-throne sprite is absent
    const tp = projectPoint(210, 148);
    const ts = tp.s;
    bgCtx.save();
    bgCtx.translate(tp.x, tp.y);
    bgCtx.scale(ts, ts);
    // Runic obsidian dais shadow
    const daisGlow = bgCtx.createRadialGradient(0, 16, 12, 0, 16, 96);
    daisGlow.addColorStop(0, 'rgba(139,92,246,0.34)');
    daisGlow.addColorStop(0.6, 'rgba(88,28,135,0.16)');
    daisGlow.addColorStop(1, 'rgba(15,23,42,0)');
    bgCtx.fillStyle = daisGlow;
    bgCtx.beginPath();
    bgCtx.ellipse(0, 16, 96, 38, 0, 0, Math.PI * 2);
    bgCtx.fill();

    if (!hasThroneSprite) {
      // Stepped obsidian dais
      bgCtx.fillStyle = '#0f172a';
      rRect(bgCtx, -72, 2, 144, 24, 6);
      bgCtx.fill();
      bgCtx.strokeStyle = '#6d28d9';
      bgCtx.lineWidth = 1.8;
      bgCtx.stroke();
      bgCtx.fillStyle = '#1e1b4b';
      rRect(bgCtx, -54, -10, 108, 20, 5);
      bgCtx.fill();
      // Jagged obsidian throne backrest & twin spires
      const thGrad = bgCtx.createLinearGradient(0, -108, 0, 0);
      thGrad.addColorStop(0, '#312e81');
      thGrad.addColorStop(0.55, '#1e1b4b');
      thGrad.addColorStop(1, '#09090b');
      bgCtx.fillStyle = thGrad;
      bgCtx.beginPath();
      bgCtx.moveTo(-42, 0);
      bgCtx.lineTo(-48, -62);
      bgCtx.lineTo(-28, -94);
      bgCtx.lineTo(-14, -74);
      bgCtx.lineTo(0, -112);
      bgCtx.lineTo(14, -74);
      bgCtx.lineTo(28, -94);
      bgCtx.lineTo(48, -62);
      bgCtx.lineTo(42, 0);
      bgCtx.closePath();
      bgCtx.fill();
      bgCtx.strokeStyle = '#a855f7';
      bgCtx.lineWidth = 2;
      bgCtx.stroke();
      // Glowing violet rune eye at throne crest
      bgCtx.fillStyle = '#c084fc';
      bgCtx.beginPath();
      bgCtx.arc(0, -68, 7, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.fillStyle = '#fef08a';
      bgCtx.beginPath();
      bgCtx.arc(0, -68, 3, 0, Math.PI * 2);
      bgCtx.fill();
    }
    bgCtx.restore();
  } else if (ti !== 6) {
    // Hero stage (ti 6) has no fog of war
    const fogTint =
      ti === 0
        ? ['rgba(224,242,254,0.62)', 'rgba(186,230,253,0.22)', 'rgba(186,230,253,0)']
        : ti === 1
          ? ['rgba(253,230,180,0.58)', 'rgba(217,158,86,0.20)', 'rgba(217,158,86,0)']
          : ti === 2
            ? ['rgba(49,46,129,0.68)', 'rgba(139,92,246,0.24)', 'rgba(139,92,246,0)']
            : ['rgba(45,26,22,0.72)', 'rgba(234,88,12,0.18)', 'rgba(234,88,12,0)'];
    const baseFog = bgCtx.createLinearGradient(0, fortY - 34, 0, fortY + 52);
    baseFog.addColorStop(0, fogTint[2]);
    baseFog.addColorStop(0.36, fogTint[0]);
    baseFog.addColorStop(0.7, fogTint[1]);
    baseFog.addColorStop(1, fogTint[2]);
    bgCtx.fillStyle = baseFog;
    bgCtx.fillRect(pFL.x - 36, fortY - 34, fortW + 72, 86);
  }

  // 7. Sealed Bay 3D Bastion Walls & 8. 3D Extruded Lane Dividers
  if (ti === 6) {
    // Full-width sealed defensive wall at HERO_WALL_Y (460) separating Hero Arena & 3-Shrine zone
    draw3DWallStrip(bgCtx, 58, HERO_WALL_Y - 8, 362, HERO_WALL_Y + 8, 2, 18, wallTop, wallDark, wallMid);
    for (let bx = 66; bx <= 354; bx += 20) {
      const bp = projectPoint(bx, HERO_WALL_Y);
      bgCtx.fillStyle = wallTop;
      bgCtx.fillRect(bp.x - 4.5 * bp.s, bp.y - 22 * bp.s, 9 * bp.s, 5.5 * bp.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1;
      bgCtx.strokeRect(bp.x - 4.5 * bp.s, bp.y - 22 * bp.s, 9 * bp.s, 5.5 * bp.s);
    }
    // Golden defense warning line along HERO_WALL_Y
    const pWL = projectPoint(60, HERO_WALL_Y - 11);
    const pWR = projectPoint(360, HERO_WALL_Y - 11);
    bgCtx.strokeStyle = 'rgba(251,191,36,0.34)';
    bgCtx.lineWidth = 6;
    bgCtx.beginPath();
    bgCtx.moveTo(pWL.x, pWL.y);
    bgCtx.lineTo(pWR.x, pWR.y);
    bgCtx.stroke();
    bgCtx.strokeStyle = 'rgba(254,240,138,0.92)';
    bgCtx.setLineDash([8, 6]);
    bgCtx.lineWidth = 2.2;
    bgCtx.beginPath();
    bgCtx.moveTo(pWL.x, pWL.y);
    bgCtx.lineTo(pWR.x, pWR.y);
    bgCtx.stroke();
    bgCtx.setLineDash([]);
    // 2 bottom shrine dividers from HERO_WALL_Y to DIV_BOT
    draw3DWallStrip(bgCtx, DIV_L, HERO_WALL_Y, DIV_L, DIV_BOT, 3.5, 11, wallTop, wallDark, wallMid);
    draw3DWallStrip(bgCtx, DIV_R, HERO_WALL_Y, DIV_R, DIV_BOT, 3.5, 11, wallTop, wallDark, wallMid);
  } else if (ti === 7) {
    // Ancient Stone Altar Ring at top center (210, 198)
    const pAlt = projectPoint(210, 198);
    bgCtx.save();
    bgCtx.fillStyle = 'rgba(245,158,11,0.14)';
    bgCtx.beginPath();
    bgCtx.ellipse(pAlt.x, pAlt.y, 72 * pAlt.s, 36 * pAlt.s, 0, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.strokeStyle = 'rgba(251,146,60,0.55)';
    bgCtx.lineWidth = 2.4;
    bgCtx.stroke();
    bgCtx.strokeStyle = 'rgba(254,240,138,0.45)';
    bgCtx.lineWidth = 1.4;
    bgCtx.beginPath();
    bgCtx.ellipse(pAlt.x, pAlt.y, 48 * pAlt.s, 24 * pAlt.s, 0, 0, Math.PI * 2);
    bgCtx.stroke();
    bgCtx.restore();

    const bayTop = wallTop;
    const bayFront = wallDark;
    const baySide = wallMid;
    // Seal Bay A (50..DIV5_1), Bay D (DIV5_3..DIV5_4), and Bay E (DIV5_4..370)
    draw3DWallStrip(bgCtx, 50, SEAL_TOP, DIV5_1, SEAL_BOT, 2, 16, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV5_3, SEAL_TOP, 370, SEAL_BOT, 2, 16, bayTop, bayFront, baySide);
    for (let bx = 58; bx < DIV5_1 - 6; bx += 16) {
      const bp = projectPoint(bx, SEAL_TOP + 8);
      bgCtx.fillStyle = bayTop;
      bgCtx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1;
      bgCtx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
    }
    for (let bx = DIV5_3 + 6; bx < 364; bx += 16) {
      const bp = projectPoint(bx, SEAL_TOP + 8);
      bgCtx.fillStyle = bayTop;
      bgCtx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1;
      bgCtx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
    }
    // 4 inner vertical dividers separating 5 lanes: A | B | C | D | E
    draw3DWallStrip(bgCtx, DIV5_1, SEAL_TOP, DIV5_1, DIV_BOT, 3.0, 11, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV5_2, DIV_TOP, DIV5_2, DIV_BOT, 3.0, 11, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV5_3, SEAL_TOP, DIV5_3, DIV_BOT, 3.0, 11, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV5_4, SEAL_TOP, DIV5_4, DIV_BOT, 3.0, 11, bayTop, bayFront, baySide);
  } else if (ti === 3 || ti === 4 || ti === 5) {
    const bayTop = wallTop;
    const bayFront = wallDark;
    const baySide = wallMid;
    // Seal both Bay A (left bomb/catapult bay) and Bay D (right 3x bomb/ram/shrine bay) from bottleneck
    draw3DWallStrip(bgCtx, 54, SEAL_TOP, DIV4_1, SEAL_BOT, 2, 16, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV4_3, SEAL_TOP, 366, SEAL_BOT, 2, 16, bayTop, bayFront, baySide);
    for (let bx = 62; bx < DIV4_1 - 6; bx += 18) {
      const bp = projectPoint(bx, SEAL_TOP + 8);
      bgCtx.fillStyle = bayTop;
      bgCtx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1;
      bgCtx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
    }
    for (let bx = DIV4_3 + 6; bx < 360; bx += 18) {
      const bp = projectPoint(bx, SEAL_TOP + 8);
      bgCtx.fillStyle = bayTop;
      bgCtx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      bgCtx.strokeStyle = '#0f172a';
      bgCtx.lineWidth = 1;
      bgCtx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
    }
    // 3 inner dividers separating 4 routes: A | B | C | D
    draw3DWallStrip(bgCtx, DIV4_1, SEAL_TOP, DIV4_1, DIV_BOT, 3.2, 11, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV4_2, DIV_TOP, DIV4_2, DIV_BOT, 3.2, 11, bayTop, bayFront, baySide);
    draw3DWallStrip(bgCtx, DIV4_3, SEAL_TOP, DIV4_3, DIV_BOT, 3.2, 11, bayTop, bayFront, baySide);
  } else {
    if (ti === 1 || ti === 2) {
      const wallRight = ti === 1 ? 376 : 366;
      draw3DWallStrip(bgCtx, DIV_R, SEAL_TOP, wallRight, SEAL_BOT, 2, 16, wallTop, wallDark, wallMid);
      for (let bx = DIV_R + 6; bx < wallRight - 8; bx += 18) {
        const bp = projectPoint(bx, SEAL_TOP + 8);
        bgCtx.fillStyle = wallTop;
        bgCtx.fillRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
        bgCtx.strokeStyle = '#0f172a';
        bgCtx.lineWidth = 1;
        bgCtx.strokeRect(bp.x - 4 * bp.s, bp.y - 20 * bp.s, 8 * bp.s, 5 * bp.s);
      }
      draw3DWallStrip(bgCtx, DIV_R, SEAL_TOP, DIV_R, DIV_BOT, 3.5, 11, wallTop, wallDark, wallMid);
    }
    if (ti === 0 && envProps?.wallSnow) {
      drawSnowDivider(bgCtx, envProps.wallSnow, DIV_L);
      drawSnowDivider(bgCtx, envProps.wallSnow, DIV_R);
    } else {
      draw3DWallStrip(bgCtx, DIV_L, DIV_TOP, DIV_L, DIV_BOT, 3.5, 11, wallTop, wallDark, wallMid);
      if (ti === 0) {
        draw3DWallStrip(bgCtx, DIV_R, DIV_TOP, DIV_R, DIV_BOT, 3.5, 11, wallTop, wallDark, wallMid);
      }
    }
  }

  // 9. Perspective Breach Line (BREACH_Y) — ti === 6 uses HERO_WALL_Y instead
  if (ti !== 6) drawBreachLine(bgCtx, ti);

  // 10. Player Cannon Rail Track at CAN_Y
  const pCanL1 = projectPoint(60, CAN_Y - 12);
  const pCanR1 = projectPoint(360, CAN_Y - 12);
  const pCanL2 = projectPoint(60, CAN_Y + 12);
  const pCanR2 = projectPoint(360, CAN_Y + 12);
  bgCtx.strokeStyle = 'rgba(38,20,9,0.55)';
  bgCtx.lineWidth = 3.5;
  bgCtx.beginPath();
  bgCtx.moveTo(pCanL1.x, pCanL1.y);
  bgCtx.lineTo(pCanR1.x, pCanR1.y);
  bgCtx.moveTo(pCanL2.x, pCanL2.y);
  bgCtx.lineTo(pCanR2.x, pCanR2.y);
  bgCtx.stroke();
  bgCtx.strokeStyle = 'rgba(148,163,184,0.45)';
  bgCtx.lineWidth = 1.4;
  bgCtx.beginPath();
  bgCtx.moveTo(pCanL1.x, pCanL1.y - 1);
  bgCtx.lineTo(pCanR1.x, pCanR1.y - 1);
  bgCtx.moveTo(pCanL2.x, pCanL2.y - 1);
  bgCtx.lineTo(pCanR2.x, pCanR2.y - 1);
  bgCtx.stroke();
  // Wooden rail sleepers
  bgCtx.strokeStyle = 'rgba(69,36,12,0.45)';
  bgCtx.lineWidth = 3;
  for (let rx = 68; rx <= 352; rx += 22) {
    const rp1 = projectPoint(rx, CAN_Y - 15);
    const rp2 = projectPoint(rx, CAN_Y + 15);
    bgCtx.beginPath();
    bgCtx.moveTo(rp1.x, rp1.y);
    bgCtx.lineTo(rp2.x, rp2.y);
    bgCtx.stroke();
  }

}

export function drawGate(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  txt: string,
  c1: string,
  c2: string,
  bannerImg?: HTMLImageElement | null,
  gateArchImg?: HTMLImageElement | null,
): void {
  const p1 = projectPoint(x1, y);
  const p2 = projectPoint(x2, y);
  const s = p1.s;
  const gx1 = p1.x;
  const gx2 = p2.x;
  const gy = p1.y;
  const pillarH = 26 * s;
  const pillarW = Math.max(2.2, 3.4 * s);
  const signH = 19 * s;
  const signY = gy - pillarH - signH * 0.4;
  const bw = Math.max(16, gx2 - gx1 - 2);

  // Ground shadows under pillars & portal threshold
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.fillRect(gx1 + 1, gy - 2 * s, gx2 - gx1 - 2, 4.5 * s);

  // Translucent glowing energy curtain under the arch (units visibly pass through!)
  const fieldGrad = ctx.createLinearGradient(0, signY + signH, 0, gy);
  fieldGrad.addColorStop(0, c1);
  fieldGrad.addColorStop(1, 'rgba(255,255,255,0.04)');
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(gx1 + pillarW * 0.4, signY + signH * 0.85, gx2 - gx1 - pillarW * 0.8, gy - (signY + signH * 0.85));
  ctx.restore();

  const drawSlimPillar = (px: number) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px - pillarW * 0.5, gy - pillarH, pillarW, pillarH + 2 * s);
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - pillarW * 0.5, gy - pillarH, pillarW * 0.45, pillarH);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1.1 * s);
    ctx.strokeRect(px - pillarW * 0.5, gy - pillarH, pillarW, pillarH + 2 * s);
    // Small antique bronze finial cap
    ctx.fillStyle = '#cfa56a';
    ctx.fillRect(px - pillarW * 0.72, gy - pillarH - 2.2 * s, pillarW * 1.44, 2.8 * s);
    ctx.strokeRect(px - pillarW * 0.72, gy - pillarH - 2.2 * s, pillarW * 1.44, 2.8 * s);
  };

  if (bannerImg) {
    drawSlimPillar(gx1);
    drawSlimPillar(gx2);
    const imgW = bw + 4 * s;
    const imgH = Math.min(signH * 1.15, Math.max(signH, imgW * (bannerImg.height / Math.max(1, bannerImg.width))));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bannerImg, (gx1 + gx2) * 0.5 - imgW * 0.5, signY + signH * 0.5 - imgH * 0.5, imgW, imgH);
  } else {
    if (gateArchImg) {
      const archW = gx2 - gx1 + 12 * s;
      const archH = Math.min(pillarH + signH + 10 * s, archW * (gateArchImg.height / Math.max(1, gateArchImg.width)));
      ctx.drawImage(gateArchImg, gx1 - 6 * s, gy - archH + 3 * s, archW, archH);
    } else {
      drawSlimPillar(gx1);
      drawSlimPillar(gx2);
    }
    // Elevated 3D Beveled Arch Banner
    ctx.fillStyle = '#0f172a';
    rRect(ctx, gx1 + 1, signY + 3 * s, bw, signH, 5 * s);
    ctx.fill();

    const g = ctx.createLinearGradient(0, signY, 0, signY + signH);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    rRect(ctx, gx1 + 1, signY, bw, signH, 5 * s);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1.1, 1.5 * s);
    ctx.stroke();

    // Specular highlight strip on top edge of banner
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    rRect(ctx, gx1 + 3, signY + 1.5 * s, Math.max(6, bw - 4), 3.5 * s, 2 * s);
    ctx.fill();
  }

  const fontPx = tpx(Math.max(10, Math.round(13.5 * s)));
  ctx.font = `900 ${fontPx}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2.2, 3.2 * s);
  ctx.strokeText(txt, (gx1 + gx2) * 0.5, signY + signH * 0.72);
  ctx.fillStyle = '#fff';
  ctx.fillText(txt, (gx1 + gx2) * 0.5, signY + signH * 0.72);
}


export function drawStageGates(ctx: CanvasRenderingContext2D, ti: number, neck: number, imgs?: PropImageMap): void {
  if (ti === 6) return;
  const bImg = imgs?.bannerLane;
  const aImg = imgs?.gateArch;
  const nbG = wallBounds(ti, NECK_Y);
  drawGate(ctx, nbG[0], nbG[1], NECK_Y, 'x' + neck, '#a855f7', '#6b21a8', bImg, aImg);
  if (ti === 7) {
    drawGate(ctx, DIV5_2 + 3, DIV5_3 - 3, GATE_MID_Y, 'x4', '#a855f7', '#6b21a8', bImg, aImg);
    drawGate(ctx, DIV5_1 + 3, DIV5_2 - 3, GATE_SIDE_Y, 'x2', '#38bdf8', '#0284c7', bImg, aImg);
  } else if (ti === 3 || ti === 4 || ti === 5) {
    drawGate(ctx, DIV4_2 + 4, DIV4_3 - 4, GATE_MID_Y, 'x6', '#a855f7', '#6b21a8', bImg, aImg);
    drawGate(ctx, DIV4_1 + 4, DIV4_2 - 4, GATE_SIDE_Y, 'x3', '#38bdf8', '#0284c7', bImg, aImg);
  } else if (ti === 2) {
    drawGate(ctx, 58, DIV_L - 4, STAIR_Y[2], '+1', '#3b82f6', '#1d4ed8', bImg, aImg);
    drawGate(ctx, DIV_L + 4, DIV_R - 4, GATE_MID_Y, 'x6', '#a855f7', '#6b21a8', bImg, aImg);
    drawGate(ctx, 58, DIV_L - 4, STAIR_Y[1], '+1', '#3b82f6', '#1d4ed8', bImg, aImg);
    drawGate(ctx, 58, DIV_L - 4, STAIR_Y[0], '+1', '#3b82f6', '#1d4ed8', bImg, aImg);
  } else if (ti === 1) {
    drawGate(ctx, DIV_L + 4, DIV_R - 4, GATE_MID_Y, 'x6', '#a855f7', '#6b21a8', bImg, aImg);
    drawGate(ctx, 58, DIV_L - 4, GATE_SIDE_Y, 'x2', '#38bdf8', '#0284c7', bImg, aImg);
  } else {
    drawGate(ctx, DIV_L + 4, DIV_R - 4, GATE_MID_Y, 'x6', '#a855f7', '#6b21a8', bImg, aImg);
    drawGate(ctx, 58, DIV_L - 4, GATE_SIDE_Y, 'x4', '#3b82f6', '#1d4ed8', bImg, aImg);
    drawGate(ctx, DIV_R + 4, 366, GATE_SIDE_Y, 'x2', '#38bdf8', '#0284c7', bImg, aImg);
  }
}

export function drawRope(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  hp: number,
  ropeImg?: HTMLImageElement | null,
): void {
  if (hp <= 0) return;
  const p1 = projectPoint(x1, y);
  const p2 = projectPoint(x2, y);
  const s = p1.s;
  const postH = 12 * s;
  const midX = (p1.x + p2.x) * 0.5;
  const ry = p1.y - postH * 0.7;

  if (ropeImg) {
    const rw = p2.x - p1.x + 10 * s;
    const rh = Math.min(34 * s, rw * (ropeImg.height / Math.max(1, ropeImg.width)));
    ctx.drawImage(ropeImg, p1.x - 5 * s, p1.y - rh * 0.72, rw, rh);
  } else {
    // Ground shadow cast by rope
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = Math.max(3, 5.5 * s);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + 1);
    ctx.quadraticCurveTo(midX, p1.y + 4 * s, p2.x, p2.y + 1);
    ctx.stroke();

    // 3D wooden anchor stakes
    for (const px of [p1.x, p2.x]) {
      ctx.fillStyle = '#3b1e0a';
      rRect(ctx, px - 3.5 * s, p1.y - postH, 7 * s, postH + 2 * s, 2 * s);
      ctx.fill();
      ctx.fillStyle = '#b47b44';
      ctx.fillRect(px - 2.5 * s, p1.y - postH, 3 * s, 3 * s);
    }

    // Braided tension rope spanning stakes
    ctx.strokeStyle = '#291709';
    ctx.lineWidth = Math.max(5, 8 * s);
    ctx.beginPath();
    ctx.moveTo(p1.x, ry);
    ctx.quadraticCurveTo(midX, ry - 7 * s, p2.x, ry);
    ctx.stroke();
    ctx.strokeStyle = '#c48a4e';
    ctx.lineWidth = Math.max(3, 4.8 * s);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.setLineDash([4 * s, 5 * s]);
    ctx.lineWidth = Math.max(1.2, 1.8 * s);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const fontPx = tpx(Math.max(11, Math.round(14.5 * s)));
  ctx.font = `900 ${fontPx}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#1e1108';
  ctx.lineWidth = Math.max(3, 4 * s);
  ctx.strokeText(String(Math.ceil(hp)), midX, ry - 8 * s);
  ctx.fillStyle = '#fde047';
  ctx.fillText(String(Math.ceil(hp)), midX, ry - 8 * s);
}

function drawPropSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetH: number,
  cy: number,
  maxW = 68,
  skipImage = false,
): void {
  const aspect = img.width / Math.max(1, img.height);
  let dh = targetH;
  let dw = dh * aspect;
  if (dw > maxW) {
    dw = maxW;
    dh = dw / Math.max(0.1, aspect);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, cy + dh * 0.42, dw * 0.44, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!skipImage) {
    ctx.drawImage(img, -dw * 0.5, cy - dh * 0.5, dw, dh);
  }
}


export function drawUnderlayProps(
  uCtx: CanvasRenderingContext2D,
  st: UnderlayState,
  imgs?: PropImageMap,
  skipPropSprites = false,
): void {
  const ti = st.ti;
  uCtx.clearRect(0, 0, W, H);
  if (ti === 1) {
    const cap = st.turHP <= 0;
    const rt = 1 - st.turHP / Math.max(1, st.turMax);
    const pt = projectPoint(318, PROP_Y);
    const s = pt.s;

    uCtx.save();
    uCtx.translate(pt.x, pt.y);
    uCtx.scale(s, s);
    if (imgs?.turret) {
      if (cap) {
        const aura = uCtx.createRadialGradient(0, -10, 6, 0, -10, 36);
        aura.addColorStop(0, 'rgba(56,189,248,0.55)');
        aura.addColorStop(1, 'rgba(37,99,235,0)');
        uCtx.fillStyle = aura;
        uCtx.beginPath();
        uCtx.arc(0, -10, 36, 0, Math.PI * 2);
        uCtx.fill();
      }
      drawPropSprite(uCtx, imgs.turret, 62, -16, 66, skipPropSprites);
      labelZoom(uCtx, 19);
      uCtx.fillStyle = '#0f172a';
      rRect(uCtx, -24, 10, 48, 18, 5);
      uCtx.fill();
      if (cap || rt > 0.01) {
        uCtx.fillStyle = cap ? 'rgba(37,99,235,0.75)' : 'rgba(250,204,21,0.45)';
        rRect(uCtx, -23, 11, 46 * (cap ? 1 : Math.min(1, rt)), 16, 4);
        uCtx.fill();
      }
      uCtx.font = '900 11.5px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#1e1108';
      uCtx.lineWidth = 3;
      const tt = cap ? 'ONLINE!' : String(Math.ceil(st.turHP));
      uCtx.strokeText(tt, 0, 23);
      uCtx.fillStyle = '#fff';
      uCtx.fillText(tt, 0, 23);
    } else {
      // 3D ground shadow
      uCtx.fillStyle = 'rgba(0,0,0,0.38)';
      rRect(uCtx, -31, -12, 66, 40, 9);
      uCtx.fill();
      // 3D Front Masonry/Metal Base Face
      uCtx.fillStyle = cap ? '#172554' : '#78350f';
      rRect(uCtx, -32, -16, 64, 42, 10);
      uCtx.fill();
      // Top angled golden/blue turret housing
      const tGrad = uCtx.createLinearGradient(0, -28, 0, 14);
      tGrad.addColorStop(0, cap ? '#93c5fd' : '#fde047');
      tGrad.addColorStop(1, cap ? '#2563eb' : '#d97706');
      uCtx.fillStyle = tGrad;
      rRect(uCtx, -28, -26, 56, 38, 9);
      uCtx.fill();
      uCtx.strokeStyle = '#1e1108';
      uCtx.lineWidth = 2;
      uCtx.stroke();
      // 19-barrel cluster tilted upward in 2.5D
      for (let p = 0; p < 19; p++) {
        uCtx.beginPath();
        uCtx.ellipse(BARREL_19[p][0], -8 + BARREL_19[p][1], 2.7, 2.0, 0, 0, Math.PI * 2);
        uCtx.fillStyle = cap || p / 19 < rt ? '#1d4ed8' : '#451a03';
        uCtx.fill();
      }
      labelZoom(uCtx, 22);
      uCtx.font = '900 12px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#1e1108';
      uCtx.lineWidth = 3.5;
      const tt = cap ? 'ONLINE!' : String(Math.ceil(st.turHP));
      uCtx.strokeText(tt, 0, 26);
      uCtx.fillStyle = '#fff';
      uCtx.fillText(tt, 0, 26);
    }
    uCtx.restore();
  } else if (ti === 2) {
    const ps = projectPoint(316, PROP_Y);
    const s = ps.s;

    uCtx.save();
    uCtx.translate(ps.x, ps.y);
    uCtx.scale(s, s);
    if (imgs?.shrine) {
      drawPropSprite(uCtx, imgs.shrine, 70, -20, 68, skipPropSprites);
    } else {
      // 3D Stepped Marble Pedestal
      uCtx.fillStyle = 'rgba(0,0,0,0.36)';
      rRect(uCtx, -28, -8, 60, 34, 6);
      uCtx.fill();
      uCtx.fillStyle = '#475569';
      rRect(uCtx, -30, -10, 60, 32, 6);
      uCtx.fill();
      uCtx.fillStyle = '#cbd5e1';
      rRect(uCtx, -27, -20, 54, 30, 5);
      uCtx.fill();
      uCtx.strokeStyle = '#334155';
      uCtx.lineWidth = 1.8;
      uCtx.stroke();

      // 2.5D Upright Carved Silver-Gold Paladin Statue
      uCtx.fillStyle = '#e2e8f0';
      rRect(uCtx, -11, -36, 22, 22, 5);
      uCtx.fill();
      uCtx.fillStyle = '#f8fafc';
      uCtx.beginPath();
      uCtx.arc(0, -40, 8.5, 0, Math.PI * 2);
      uCtx.fill();
      uCtx.fillStyle = '#fbbf24';
      uCtx.fillRect(-5, -47, 10, 3.5);
      uCtx.fillStyle = '#38bdf8';
      uCtx.beginPath();
      uCtx.arc(0, -50, 3.2, 0, Math.PI * 2);
      uCtx.fill();
    }

    // Charge Counter Plaque
    labelZoom(uCtx, 15.5);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -24, 6, 48, 19, 5);
    uCtx.fill();
    uCtx.strokeStyle = '#fbbf24';
    uCtx.lineWidth = 1.2;
    uCtx.stroke();
    uCtx.fillStyle = '#fde047';
    uCtx.font = '900 12px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('⚡ ' + Math.ceil(st.shrine), 0, 20);
    uCtx.restore();
  } else if (ti === 3) {
    // Bay A: 2.5D Single Heavy Bomb Mortar (infinite refill)
    const pA = projectPoint(94.5, PROP_Y);
    const sA = pA.s;
    const pctA = 1 - st.bombAHP / Math.max(1, st.bombAMax);
    uCtx.save();
    uCtx.translate(pA.x, pA.y);
    uCtx.scale(sA, sA);
    if (imgs?.bombSingle) {
      drawPropSprite(uCtx, imgs.bombSingle, 58, -16, 62, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.4)';
      rRect(uCtx, -28, -10, 58, 36, 7);
      uCtx.fill();
      uCtx.fillStyle = '#291512';
      rRect(uCtx, -28, -14, 56, 36, 8);
      uCtx.fill();
      const aGrad = uCtx.createLinearGradient(0, -24, 0, 10);
      aGrad.addColorStop(0, '#fb923c');
      aGrad.addColorStop(1, '#9a3412');
      uCtx.fillStyle = aGrad;
      rRect(uCtx, -24, -22, 48, 32, 7);
      uCtx.fill();
      uCtx.strokeStyle = '#fde047';
      uCtx.lineWidth = 1.6;
      uCtx.stroke();
      // Big dark iron bomb orb + lit fuse
      uCtx.fillStyle = '#0f172a';
      uCtx.beginPath();
      uCtx.arc(0, -8, 10, 0, Math.PI * 2);
      uCtx.fill();
      uCtx.fillStyle = '#fb923c';
      uCtx.beginPath();
      uCtx.arc(-3, -11, 3, 0, Math.PI * 2);
      uCtx.fill();
      uCtx.fillStyle = '#fde047';
      uCtx.beginPath();
      uCtx.arc(4, -20, 3.2, 0, Math.PI * 2);
      uCtx.fill();
    }
    // Refill charge bar + HP label
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -22, 6, 44, 18, 5);
    uCtx.fill();
    if (pctA > 0.01) {
      uCtx.fillStyle = 'rgba(251,146,60,0.45)';
      rRect(uCtx, -21, 7, 42 * Math.min(1, pctA), 16, 4);
      uCtx.fill();
    }
    uCtx.fillStyle = '#fde047';
    uCtx.font = '900 11.5px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('💣 ' + Math.ceil(st.bombAHP), 0, 19);
    uCtx.restore();

    // Bay D: 2.5D Triple Staggered Bomb Battery (infinite refill)
    const pD = projectPoint(325.5, PROP_Y);
    const sD = pD.s;
    const pctD = 1 - st.bombDHP / Math.max(1, st.bombDMax);
    uCtx.save();
    uCtx.translate(pD.x, pD.y);
    uCtx.scale(sD, sD);
    if (imgs?.bombTriple) {
      drawPropSprite(uCtx, imgs.bombTriple, 58, -16, 66, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.4)';
      rRect(uCtx, -28, -10, 58, 36, 7);
      uCtx.fill();
      uCtx.fillStyle = '#3b0712';
      rRect(uCtx, -28, -14, 56, 36, 8);
      uCtx.fill();
      const dGrad = uCtx.createLinearGradient(0, -24, 0, 10);
      dGrad.addColorStop(0, '#fb7185');
      dGrad.addColorStop(1, '#9f1239');
      uCtx.fillStyle = dGrad;
      rRect(uCtx, -24, -22, 48, 32, 7);
      uCtx.fill();
      uCtx.strokeStyle = '#fde047';
      uCtx.lineWidth = 1.6;
      uCtx.stroke();
      // 3 mini bomb warheads
      for (const ox of [-11, 0, 11]) {
        uCtx.fillStyle = '#0f172a';
        uCtx.beginPath();
        uCtx.arc(ox, -8, 6.2, 0, Math.PI * 2);
        uCtx.fill();
        uCtx.fillStyle = '#fde047';
        uCtx.beginPath();
        uCtx.arc(ox + 1.5, -15.5, 2.2, 0, Math.PI * 2);
        uCtx.fill();
      }
    }
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -23, 6, 46, 18, 5);
    uCtx.fill();
    if (pctD > 0.01) {
      uCtx.fillStyle = 'rgba(244,63,94,0.5)';
      rRect(uCtx, -22, 7, 44 * Math.min(1, pctD), 16, 4);
      uCtx.fill();
    }
    uCtx.fillStyle = '#fef08a';
    uCtx.font = '900 11px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('🔥x3 ' + Math.ceil(st.bombDHP), 0, 19);
    uCtx.restore();
  } else if (ti === 4) {
    // Bay A: 2.5D Siege Catapult (infinite refill)
    const pA = projectPoint(94.5, PROP_Y);
    const sA = pA.s;
    const pctA = 1 - st.catapultHP / Math.max(1, st.catapultMax);
    uCtx.save();
    uCtx.translate(pA.x, pA.y);
    uCtx.scale(sA, sA);
    if (imgs?.catapult) {
      drawPropSprite(uCtx, imgs.catapult, 58, -16, 68, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.4)';
      rRect(uCtx, -28, -10, 58, 36, 7);
      uCtx.fill();
      uCtx.fillStyle = '#3b210e';
      rRect(uCtx, -28, -14, 56, 36, 8);
      uCtx.fill();
      const cGrad = uCtx.createLinearGradient(0, -24, 0, 10);
      cGrad.addColorStop(0, '#d97706');
      cGrad.addColorStop(1, '#78350f');
      uCtx.fillStyle = cGrad;
      rRect(uCtx, -24, -22, 48, 32, 7);
      uCtx.fill();
      uCtx.strokeStyle = '#fbbf24';
      uCtx.lineWidth = 1.6;
      uCtx.stroke();
      // Wooden catapult throwing arm & boulder cup
      uCtx.strokeStyle = '#451a03';
      uCtx.lineWidth = 5;
      uCtx.beginPath();
      uCtx.moveTo(-10, -2);
      uCtx.lineTo(8, -20);
      uCtx.stroke();
      uCtx.fillStyle = '#78716c';
      uCtx.beginPath();
      uCtx.arc(10, -20, 6.5, 0, Math.PI * 2);
      uCtx.fill();
      uCtx.fillStyle = '#f97316';
      uCtx.beginPath();
      uCtx.arc(11, -21, 2.5, 0, Math.PI * 2);
      uCtx.fill();
    }
    // Refill charge bar + HP label
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -22, 6, 44, 18, 5);
    uCtx.fill();
    if (pctA > 0.01) {
      uCtx.fillStyle = 'rgba(245,158,11,0.5)';
      rRect(uCtx, -21, 7, 42 * Math.min(1, pctA), 16, 4);
      uCtx.fill();
    }
    uCtx.fillStyle = '#fde047';
    uCtx.font = '900 11.5px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('🪨 ' + Math.ceil(st.catapultHP), 0, 19);
    uCtx.restore();

    // Bay D: 2.5D Battering Ram Workshop (infinite refill)
    const pD = projectPoint(325.5, PROP_Y);
    const sD = pD.s;
    const pctD = 1 - st.ramCharge / Math.max(1, st.ramChargeMax);
    uCtx.save();
    uCtx.translate(pD.x, pD.y);
    uCtx.scale(sD, sD);
    if (imgs?.ramWorkshop) {
      drawPropSprite(uCtx, imgs.ramWorkshop, 60, -16, 66, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.4)';
      rRect(uCtx, -28, -10, 58, 36, 7);
      uCtx.fill();
      uCtx.fillStyle = '#1e293b';
      rRect(uCtx, -28, -14, 56, 36, 8);
      uCtx.fill();
      const rGrad = uCtx.createLinearGradient(0, -24, 0, 10);
      rGrad.addColorStop(0, '#60a5fa');
      rGrad.addColorStop(1, '#1e3a8a');
      uCtx.fillStyle = rGrad;
      rRect(uCtx, -24, -22, 48, 32, 7);
      uCtx.fill();
      uCtx.strokeStyle = '#fde047';
      uCtx.lineWidth = 1.6;
      uCtx.stroke();
      // Iron ram log & golden ram head
      uCtx.fillStyle = '#78350f';
      rRect(uCtx, -13, -15, 26, 10, 3);
      uCtx.fill();
      uCtx.fillStyle = '#fbbf24';
      uCtx.beginPath();
      uCtx.arc(0, -18, 5.5, 0, Math.PI * 2);
      uCtx.fill();
    }
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -23, 6, 46, 18, 5);
    uCtx.fill();
    const isRamFull = (st.ramActiveCnt ?? 0) >= 2;
    const isRamCd = !isRamFull && (st.ramSpawnCD ?? 0) > 0;
    if (pctD > 0.01) {
      uCtx.fillStyle = isRamFull ? 'rgba(100,116,139,0.75)' : isRamCd ? 'rgba(245,158,11,0.55)' : 'rgba(96,165,250,0.5)';
      rRect(uCtx, -22, 7, 44 * Math.min(1, pctD), 16, 4);
      uCtx.fill();
    }
    uCtx.fillStyle = '#fef08a';
    uCtx.font = '900 11.5px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText(
      isRamFull ? '🐏 2/2' : isRamCd ? `⏳ ${(st.ramSpawnCD ?? 0).toFixed(1)}s` : `🐏 ${formatGold(Math.ceil(st.ramCharge))}`,
      0,
      19,
    );
    uCtx.restore();
  } else if (ti === 5) {
    // Bay A: 2.5D Triple Staggered Bomb Battery (infinite refill)
    const pA = projectPoint(94.5, PROP_Y);
    const sA = pA.s;
    const pctA = 1 - st.bombDHP / Math.max(1, st.bombDMax);
    uCtx.save();
    uCtx.translate(pA.x, pA.y);
    uCtx.scale(sA, sA);
    if (imgs?.bombTriple) {
      drawPropSprite(uCtx, imgs.bombTriple, 58, -16, 66, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.4)';
      rRect(uCtx, -28, -10, 58, 36, 7);
      uCtx.fill();
      uCtx.fillStyle = '#3b0712';
      rRect(uCtx, -28, -14, 56, 36, 8);
      uCtx.fill();
      const dGrad = uCtx.createLinearGradient(0, -24, 0, 10);
      dGrad.addColorStop(0, '#fb7185');
      dGrad.addColorStop(1, '#9f1239');
      uCtx.fillStyle = dGrad;
      rRect(uCtx, -24, -22, 48, 32, 7);
      uCtx.fill();
      uCtx.strokeStyle = '#fde047';
      uCtx.lineWidth = 1.6;
      uCtx.stroke();
      for (const ox of [-11, 0, 11]) {
        uCtx.fillStyle = '#0f172a';
        uCtx.beginPath();
        uCtx.arc(ox, -8, 6.2, 0, Math.PI * 2);
        uCtx.fill();
        uCtx.fillStyle = '#fde047';
        uCtx.beginPath();
        uCtx.arc(ox + 1.5, -15.5, 2.2, 0, Math.PI * 2);
        uCtx.fill();
      }
    }
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -23, 6, 46, 18, 5);
    uCtx.fill();
    if (pctA > 0.01) {
      uCtx.fillStyle = 'rgba(244,63,94,0.5)';
      rRect(uCtx, -22, 7, 44 * Math.min(1, pctA), 16, 4);
      uCtx.fill();
    }
    uCtx.fillStyle = '#fef08a';
    uCtx.font = '900 11px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('💥x3 ' + Math.ceil(st.bombDHP), 0, 19);
    uCtx.restore();

    // Bay D: Hero Shrine (infinite refill)
    const pD = projectPoint(325.5, PROP_Y);
    const sD = pD.s;
    const pctS = 1 - st.shrine / Math.max(1, st.shrineMax ?? 18);
    uCtx.save();
    uCtx.translate(pD.x, pD.y);
    uCtx.scale(sD, sD);
    if (imgs?.shrine) {
      drawPropSprite(uCtx, imgs.shrine, 64, -20, 68, skipPropSprites);
    } else {
      uCtx.fillStyle = 'rgba(0,0,0,0.36)';
      rRect(uCtx, -26, -8, 54, 34, 6);
      uCtx.fill();
      uCtx.fillStyle = '#475569';
      rRect(uCtx, -28, -10, 56, 32, 6);
      uCtx.fill();
      uCtx.fillStyle = '#cbd5e1';
      rRect(uCtx, -25, -20, 50, 30, 5);
      uCtx.fill();
      uCtx.strokeStyle = '#334155';
      uCtx.lineWidth = 1.8;
      uCtx.stroke();
      uCtx.fillStyle = '#e2e8f0';
      rRect(uCtx, -10, -36, 20, 22, 5);
      uCtx.fill();
      uCtx.fillStyle = '#f8fafc';
      uCtx.beginPath();
      uCtx.arc(0, -40, 8, 0, Math.PI * 2);
      uCtx.fill();
      uCtx.fillStyle = '#fbbf24';
      uCtx.fillRect(-5, -47, 10, 3.5);
    }
    labelZoom(uCtx, 15);
    uCtx.fillStyle = '#0f172a';
    rRect(uCtx, -23, 6, 46, 18, 5);
    uCtx.fill();
    if (pctS > 0.01) {
      uCtx.fillStyle = 'rgba(56,189,248,0.48)';
      rRect(uCtx, -22, 7, 44 * Math.min(1, pctS), 16, 4);
      uCtx.fill();
    }
    uCtx.strokeStyle = '#fbbf24';
    uCtx.lineWidth = 1.2;
    rRect(uCtx, -23, 6, 46, 18, 5);
    uCtx.stroke();
    uCtx.fillStyle = '#fde047';
    uCtx.font = '900 11.5px ' + FONT;
    uCtx.textAlign = 'center';
    uCtx.fillText('⚡ ' + Math.ceil(st.shrine), 0, 19);
    uCtx.restore();
  } else if (ti === 6) {
    const shrines = st.heroShrines ?? [14, 16, 12];
    const maxes = st.heroShrineMax ?? [14, 16, 12];
    const cfg = [
      { wx: 104, tag: '🛡️ Paladin', mainCol: '#3b82f6', rimCol: '#fde047', auraCol: 'rgba(59,130,246,0.42)' },
      { wx: 210, tag: '⚡ Archmage', mainCol: '#38bdf8', rimCol: '#c084fc', auraCol: 'rgba(168,85,247,0.42)' },
      { wx: 316, tag: '🔱 Lancer', mainCol: '#34d399', rimCol: '#e2e8f0', auraCol: 'rgba(52,211,153,0.42)' },
    ];
    for (let si = 0; si < 3; si++) {
      const c = cfg[si];
      const cur = Math.max(0, shrines[si] ?? 1);
      const mx = Math.max(1, maxes[si] ?? 1);
      const pct = Math.max(0, Math.min(1, 1 - cur / mx));
      const ps = projectPoint(c.wx, HERO_SHRINE_Y);
      const s = ps.s;

      uCtx.save();
      uCtx.translate(ps.x, ps.y);
      uCtx.scale(s, s);

      // Class-colored glowing floor aura
      const aura = uCtx.createRadialGradient(0, -4, 6, 0, -4, 38);
      aura.addColorStop(0, c.auraCol);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      uCtx.fillStyle = aura;
      uCtx.beginPath();
      uCtx.ellipse(0, 2, 36, 18, 0, 0, Math.PI * 2);
      uCtx.fill();

      const hasCustomShrine = Boolean(imgs?.shrine);
      if (hasCustomShrine) {
        if (!skipPropSprites) {
          drawPropSprite(uCtx, imgs!.shrine!, 60, -16, 60, false);
        }
      } else {
        uCtx.fillStyle = 'rgba(0,0,0,0.36)';
        rRect(uCtx, -24, -6, 48, 28, 6);
        uCtx.fill();
        uCtx.fillStyle = '#334155';
        rRect(uCtx, -24, -14, 48, 28, 6);
        uCtx.fill();
        uCtx.strokeStyle = c.rimCol;
        uCtx.lineWidth = 1.6;
        uCtx.stroke();
        uCtx.fillStyle = c.mainCol;
        uCtx.beginPath();
        uCtx.arc(0, -24, 11, 0, Math.PI * 2);
        uCtx.fill();
        uCtx.strokeStyle = c.rimCol;
        uCtx.lineWidth = 1.5;
        uCtx.stroke();
      }

      // Top class name tag
      uCtx.save();
      labelZoom(uCtx, -48);
      uCtx.fillStyle = 'rgba(9,13,22,0.88)';
      rRect(uCtx, -31, -56, 62, 16, 4);
      uCtx.fill();
      uCtx.strokeStyle = c.rimCol;
      uCtx.lineWidth = 1.1;
      uCtx.stroke();
      uCtx.font = '900 10px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.fillStyle = '#ffffff';
      uCtx.fillText(c.tag, 0, -44.5);
      uCtx.restore();

      // Bottom charge gauge bar + remaining count
      labelZoom(uCtx, 17);
      uCtx.fillStyle = '#0f172a';
      rRect(uCtx, -26, 8, 52, 18, 5);
      uCtx.fill();
      if (pct > 0.01) {
        uCtx.fillStyle = c.mainCol;
        rRect(uCtx, -25, 9, 50 * pct, 16, 4);
        uCtx.fill();
      }
      uCtx.strokeStyle = c.rimCol;
      uCtx.lineWidth = 1.2;
      rRect(uCtx, -26, 8, 52, 18, 5);
      uCtx.stroke();
      uCtx.font = '900 11.5px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#090d16';
      uCtx.lineWidth = 2.8;
      const cntTxt = String(Math.ceil(cur));
      uCtx.strokeText(cntTxt, 0, 21);
      uCtx.fillStyle = '#fef08a';
      uCtx.fillText(cntTxt, 0, 21);
      uCtx.restore();
    }
    return;
  } else if (ti === 7) {
    // 5-Lane Ancient Stone Fortress (A: Turret @82, B: x2 @146, C: x4+Rope @210, D: 3x Bomb @274, E: Hero Shrine @338)
    // Bay A: Golden Turret
    {
      const pTur = projectPoint(82, PROP_Y);
      const s = pTur.s;
      uCtx.save();
      uCtx.translate(pTur.x, pTur.y);
      uCtx.scale(s, s);
      if (!skipPropSprites) {
        uCtx.fillStyle = 'rgba(0,0,0,0.38)';
        uCtx.beginPath();
        uCtx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2);
        uCtx.fill();
      }
      const active = st.turHP <= 0;
      const pct = active ? 1 : Math.max(0, Math.min(1, 1 - st.turHP / Math.max(1, st.turMax)));
      if (!skipPropSprites) {
        if (imgs?.turret) {
          drawPropSprite(uCtx, imgs.turret, 54, -10, 52, false);
        } else {
          uCtx.fillStyle = active ? '#f59e0b' : '#78350f';
          rRect(uCtx, -20, -16, 40, 26, 6);
          uCtx.fill();
          uCtx.strokeStyle = '#fde047';
          uCtx.lineWidth = 1.5;
          uCtx.stroke();
        }
      }
      labelZoom(uCtx, 20);
      uCtx.fillStyle = '#0f172a';
      rRect(uCtx, -25, 11, 50, 18, 4.5);
      uCtx.fill();
      uCtx.strokeStyle = '#334155';
      uCtx.lineWidth = 1;
      uCtx.stroke();
      if (pct > 0.01) {
        uCtx.fillStyle = active ? '#22c55e' : '#f59e0b';
        rRect(uCtx, -24, 12, 48 * pct, 16, 3.5);
        uCtx.fill();
      }
      uCtx.font = '900 10.5px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#090d16';
      uCtx.lineWidth = 2.0;
      const turTxt = active ? 'ACTIVE!' : `🔥 ${Math.ceil(st.turHP)}`;
      uCtx.strokeText(turTxt, 0, 24);
      uCtx.fillStyle = active ? '#bbf7d0' : '#fef08a';
      uCtx.fillText(turTxt, 0, 24);
      uCtx.restore();
    }
    // Bay D: Triple Bomb Crate
    {
      const pBD = projectPoint(274, PROP_Y);
      const s = pBD.s;
      uCtx.save();
      uCtx.translate(pBD.x, pBD.y);
      uCtx.scale(s, s);
      if (!skipPropSprites) {
        uCtx.fillStyle = 'rgba(0,0,0,0.38)';
        uCtx.beginPath();
        uCtx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2);
        uCtx.fill();
      }
      const pct = Math.max(0, Math.min(1, 1 - st.bombDHP / Math.max(1, st.bombDMax)));
      if (!skipPropSprites) {
        if (imgs?.bombTriple) {
          drawPropSprite(uCtx, imgs.bombTriple, 52, -10, 50, false);
        } else {
          uCtx.fillStyle = '#9f1239';
          rRect(uCtx, -19, -15, 38, 25, 6);
          uCtx.fill();
          uCtx.strokeStyle = '#fb7185';
          uCtx.lineWidth = 1.5;
          uCtx.stroke();
        }
      }
      labelZoom(uCtx, 20);
      uCtx.fillStyle = '#0f172a';
      rRect(uCtx, -25, 11, 50, 18, 4.5);
      uCtx.fill();
      uCtx.strokeStyle = '#334155';
      uCtx.lineWidth = 1;
      uCtx.stroke();
      if (pct > 0.01) {
        uCtx.fillStyle = '#f43f5e';
        rRect(uCtx, -24, 12, 48 * pct, 16, 3.5);
        uCtx.fill();
      }
      uCtx.font = '900 10.5px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#090d16';
      uCtx.lineWidth = 2.0;
      const bTxt = `💥x3 ${Math.ceil(st.bombDHP)}`;
      uCtx.strokeText(bTxt, 0, 24);
      uCtx.fillStyle = '#fecdd3';
      uCtx.fillText(bTxt, 0, 24);
      uCtx.restore();
    }
    // Bay E: Hero Shrine
    {
      const pSh = projectPoint(338, PROP_Y);
      const s = pSh.s;
      uCtx.save();
      uCtx.translate(pSh.x, pSh.y);
      uCtx.scale(s, s);
      if (!skipPropSprites) {
        uCtx.fillStyle = 'rgba(0,0,0,0.38)';
        uCtx.beginPath();
        uCtx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2);
        uCtx.fill();
      }
      const mx = Math.max(1, st.shrineMax ?? 18);
      const pct = Math.max(0, Math.min(1, 1 - st.shrine / mx));
      if (!skipPropSprites) {
        if (imgs?.shrine) {
          drawPropSprite(uCtx, imgs.shrine, 56, -12, 50, false);
        } else {
          uCtx.fillStyle = '#1e3a8a';
          rRect(uCtx, -19, -16, 38, 26, 6);
          uCtx.fill();
          uCtx.strokeStyle = '#38bdf8';
          uCtx.lineWidth = 1.5;
          uCtx.stroke();
        }
      }
      labelZoom(uCtx, 20);
      uCtx.fillStyle = '#0f172a';
      rRect(uCtx, -25, 11, 50, 18, 4.5);
      uCtx.fill();
      uCtx.strokeStyle = '#334155';
      uCtx.lineWidth = 1;
      uCtx.stroke();
      if (pct > 0.01) {
        uCtx.fillStyle = '#38bdf8';
        rRect(uCtx, -24, 12, 48 * pct, 16, 3.5);
        uCtx.fill();
      }
      uCtx.font = '900 10.5px ' + FONT;
      uCtx.textAlign = 'center';
      uCtx.strokeStyle = '#090d16';
      uCtx.lineWidth = 2.0;
      const sTxt = `⚡ ${Math.ceil(st.shrine)}`;
      uCtx.strokeText(sTxt, 0, 24);
      uCtx.fillStyle = '#fef08a';
      uCtx.fillText(sTxt, 0, 24);
      uCtx.restore();
    }
    // Lane C Rope
    drawRope(uCtx, DIV5_2 + 3, DIV5_3 - 3, ROPE_Y, st.cRope, imgs?.rope);

    // Active Boulder Piles (HP bar + rock label + 2D fallback rock pile)
    const boulders = st.boulders;
    if (boulders && boulders.length > 0) {
      for (let bi = 0; bi < boulders.length; bi++) {
        const bp = boulders[bi];
        if (bp.hp <= 0) continue;
        const p = projectPoint(bp.wx, bp.wy);
        const s = p.s;
        uCtx.save();
        uCtx.translate(p.x, p.y);
        uCtx.scale(s, s);
        if (!skipPropSprites) {
          uCtx.fillStyle = 'rgba(0,0,0,0.42)';
          uCtx.beginPath();
          uCtx.ellipse(0, 5, 22, 9, 0, 0, Math.PI * 2);
          uCtx.fill();
          uCtx.fillStyle = '#57534e';
          uCtx.beginPath();
          uCtx.moveTo(-22, 4);
          uCtx.lineTo(-14, -15);
          uCtx.lineTo(2, -20);
          uCtx.lineTo(18, -12);
          uCtx.lineTo(22, 4);
          uCtx.closePath();
          uCtx.fill();
          uCtx.strokeStyle = '#292524';
          uCtx.lineWidth = 1.8;
          uCtx.stroke();
        }
        const ratio = Math.max(0, Math.min(1, bp.hp / Math.max(1, bp.maxHp)));
        labelZoom(uCtx, -40);
        uCtx.fillStyle = '#0f172a';
        rRect(uCtx, -24, -38, 48, 7, 3);
        uCtx.fill();
        uCtx.fillStyle = '#f97316';
        rRect(uCtx, -23, -37, 46 * ratio, 5, 2.5);
        uCtx.fill();
        uCtx.font = '900 10.5px ' + FONT;
        uCtx.textAlign = 'center';
        uCtx.strokeStyle = '#090d16';
        uCtx.lineWidth = 2.2;
        const rTxt = `🪨 ${Math.ceil(bp.hp)}`;
        uCtx.strokeText(rTxt, 0, -42);
        uCtx.fillStyle = '#fed7aa';
        uCtx.fillText(rTxt, 0, -42);
        uCtx.restore();
      }
    }
    return;
  }
  if (ti === 3 || ti === 4 || ti === 5) {
    drawRope(uCtx, DIV4_2 + 3, DIV4_3 - 3, ROPE_Y, st.cRope, imgs?.rope);
  } else {
    if (ti !== 2) drawRope(uCtx, 56, DIV_L - 3, ROPE_Y, st.lRope, imgs?.rope);
    drawRope(uCtx, DIV_L + 3, DIV_R - 3, ROPE_Y, st.cRope, imgs?.rope);
  }
}

export function drawTopFogVeil(ctx: CanvasRenderingContext2D, ti: number, w: number, h: number): void {
  ctx.clearRect(0, 0, w, h);
  const pal =
    ti === 0
      ? { dense: 'rgba(224,242,254,0.88)', mid: 'rgba(186,230,253,0.48)', zero: 'rgba(186,230,253,0)' }
      : ti === 1
        ? { dense: 'rgba(253,230,180,0.84)', mid: 'rgba(217,158,86,0.44)', zero: 'rgba(217,158,86,0)' }
        : ti === 2
          ? { dense: 'rgba(49,46,129,0.90)', mid: 'rgba(139,92,246,0.46)', zero: 'rgba(139,92,246,0)' }
          : { dense: 'rgba(45,26,22,0.92)', mid: 'rgba(234,88,12,0.34)', zero: 'rgba(234,88,12,0)' };

  // Soft vertical mist curtain: dense from y = 0 (no top cut line) to 108, then fading to clear at h
  const solid = Math.min(108, h * 0.46);
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, pal.dense);
  vg.addColorStop(solid / Math.max(1, h), pal.dense);
  vg.addColorStop(Math.min(0.8, (solid + (h - solid) * 0.42) / Math.max(1, h)), pal.mid);
  vg.addColorStop(1, pal.zero);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // Overlapping volumetric fog cloud puffs across top horizon
  // Cloud puffs along the lower edge of the dense band, feathering it into the clear zone
  const puffs = [
    [0.06, 110, 62, 1.0],
    [0.16, 120, 70, 0.85],
    [0.27, 106, 66, 0.95],
    [0.38, 122, 74, 0.88],
    [0.49, 108, 72, 1.0],
    [0.60, 120, 74, 0.88],
    [0.71, 106, 66, 0.95],
    [0.82, 118, 68, 0.86],
    [0.93, 109, 62, 1.0],
    [0.32, 140, 58, 0.52],
    [0.68, 140, 58, 0.52],
  ].map(([rx, cy, rad, st]) => [rx, (cy * h) / 236, rad, st]);
  for (let i = 0; i < puffs.length; i++) {
    const [rx, cy, rad, strength] = puffs[i];
    const cx = w * rx;
    const rg = ctx.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad);
    rg.addColorStop(0, strength > 0.7 ? pal.dense : pal.mid);
    rg.addColorStop(0.55, pal.mid);
    rg.addColorStop(1, pal.zero);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

