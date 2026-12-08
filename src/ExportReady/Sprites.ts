// ZERO WEB : ZAKOV - ExportReady 2D billboard character sprites (painterly, code-generated)
// Generates hi-res (128x192) painted-style characters on canvas at runtime. Replace with
// final PNG art by registering paths in manifest.ts -> ASSET_OVERRIDES.sprites.
import * as THREE from 'three';
import { ASSET_OVERRIDES } from './manifest';

export const SPRITE_IDS = [
  'player', 'bandit', 'bandit_gunner', 'army', 'army_heavy', 'crimson', 'loner', 'scientist', 'horizon',
  'ghoul', 'boar', 'wolf', 'boss_lazar', 'boss_arman', 'boss_horizon', 'boss_kibba', 'boss_valentin', 'target',
];

export interface CharacterCustom {
  body: string;
  armor: string;
  visor: string;
}

const W = 128;
const H = 192;
const OUTLINE = 'rgba(16,13,10,0.92)';

function shade(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  if (amt >= 0) c.lerp(new THREE.Color('#ffffff'), amt);
  else c.lerp(new THREE.Color('#000000'), -amt);
  return `#${c.getHexString()}`;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;

function paint(ctx: Ctx, path: () => void, base: string, opts: { pattern?: string[]; seed?: number; light?: boolean } = {}) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.closePath();
  const g = ctx.createLinearGradient(30, 20, 100, 190);
  g.addColorStop(0, shade(base, opts.light === false ? 0 : 0.18));
  g.addColorStop(0.55, base);
  g.addColorStop(1, shade(base, -0.35));
  ctx.fillStyle = g;
  ctx.fill();
  if (opts.pattern) {
    ctx.clip();
    const r = rng(opts.seed ?? 7);
    for (let i = 0; i < 38; i++) {
      ctx.fillStyle = opts.pattern[i % opts.pattern.length];
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(r() * W, r() * H, 4 + r() * 9, 3 + r() * 6, r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  path();
  ctx.closePath();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

const rr = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => () => ctx.roundRect(x, y, w, h, r);
const poly = (ctx: Ctx, pts: number[]) => () => {
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
};
const circ = (ctx: Ctx, x: number, y: number, r: number) => () => ctx.arc(x, y, r, 0, Math.PI * 2);
const ell = (ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);

interface HumanLook {
  skin: string;
  jacket: string;
  pants: string;
  boots: string;
  vest?: string;
  pack?: string;
  head?: 'helmet' | 'hood' | 'beret' | 'cap' | 'bald' | 'heavy';
  headColor?: string;
  face?: 'balaclava' | 'gasmask' | 'goggles' | 'visor' | 'none';
  faceColor?: string;
  camo?: string[];
  stripe?: string;
  bulk?: number;
  seed: number;
}

function drawHuman(ctx: Ctx, L: HumanLook) {
  const k = L.bulk ?? 1;
  const tx = (x: number) => 66 + (x - 66) * k;
  // back leg + boot
  paint(ctx, poly(ctx, [tx(56), 110, tx(68), 112, tx(62), 178, tx(50), 178]), shade(L.pants, -0.25), { pattern: L.camo, seed: L.seed + 1 });
  paint(ctx, rr(ctx, tx(44), 174, 22 * k, 13, 4), L.boots);
  // backpack
  if (L.pack) paint(ctx, rr(ctx, tx(32), 60, 22 * k, 50, 7), L.pack);
  // front leg + boot
  paint(ctx, poly(ctx, [tx(64), 110, tx(78), 110, tx(82), 178, tx(68), 178]), L.pants, { pattern: L.camo, seed: L.seed + 2 });
  paint(ctx, rr(ctx, tx(66), 174, 26 * k, 13, 4), L.boots);
  // back arm
  paint(ctx, poly(ctx, [tx(54), 64, tx(64), 62, tx(92), 92, tx(86), 100]), shade(L.jacket, -0.3), { pattern: L.camo, seed: L.seed + 3 });
  // torso
  paint(ctx, rr(ctx, tx(46), 56, 42 * k, 62, 10), L.jacket, { pattern: L.camo, seed: L.seed + 4 });
  if (L.stripe) {
    ctx.fillStyle = L.stripe;
    ctx.fillRect(tx(80), 60, 4, 56);
  }
  // belt
  paint(ctx, rr(ctx, tx(46), 108, 42 * k, 7, 2), '#2a241e');
  // vest with pouches
  if (L.vest) {
    paint(ctx, rr(ctx, tx(48), 64, 38 * k, 42, 6), L.vest);
    for (let i = 0; i < 3; i++) paint(ctx, rr(ctx, tx(52 + i * 11), 88, 9, 13, 2), shade(L.vest, -0.15));
  }
  // head
  const hx = tx(68);
  paint(ctx, rr(ctx, hx - 6, 46, 12, 12, 3), shade(L.skin, -0.2));
  if (L.head === 'hood') paint(ctx, ell(ctx, hx - 2, 36, 20, 21), L.headColor ?? L.jacket);
  paint(ctx, circ(ctx, hx, 36, 15), L.skin);
  // face
  switch (L.face) {
    case 'balaclava':
      paint(ctx, circ(ctx, hx, 36, 15.5), L.faceColor ?? '#1e1e1e');
      ctx.fillStyle = L.skin;
      ctx.fillRect(hx + 2, 31, 13, 6);
      ctx.fillStyle = '#111';
      ctx.fillRect(hx + 8, 32, 3, 3);
      break;
    case 'gasmask':
      paint(ctx, ell(ctx, hx + 6, 40, 10, 11), L.faceColor ?? '#3a3f38');
      paint(ctx, circ(ctx, hx + 15, 46, 6), '#252525');
      ctx.fillStyle = '#9ac0c0';
      ctx.beginPath();
      ctx.arc(hx + 9, 35, 3.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'goggles':
    case 'visor':
      paint(ctx, rr(ctx, hx + 1, 30, 15, 8, 3), L.faceColor ?? '#334');
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(hx + 4, 31, 4, 2);
      break;
    default:
      ctx.fillStyle = '#1a1410';
      ctx.fillRect(hx + 8, 33, 3, 3);
      ctx.strokeStyle = shade(L.skin, -0.4);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx + 7, 43);
      ctx.lineTo(hx + 12, 43);
      ctx.stroke();
  }
  // headgear
  const hc = L.headColor ?? '#3a4a30';
  if (L.head === 'helmet' || L.head === 'heavy') {
    paint(ctx, () => ctx.ellipse(hx, 30, 17.5, 13, 0, Math.PI, 0), hc);
    paint(ctx, rr(ctx, hx - 18, 28, 36, 5, 2), shade(hc, -0.2));
    if (L.head === 'heavy') paint(ctx, rr(ctx, hx + 2, 32, 16, 14, 3), shade(hc, -0.3));
  } else if (L.head === 'beret') {
    paint(ctx, ell(ctx, hx - 2, 23, 17, 7, -0.2), hc);
  } else if (L.head === 'cap') {
    paint(ctx, () => ctx.ellipse(hx, 27, 15.5, 10, 0, Math.PI, 0), hc);
    paint(ctx, rr(ctx, hx + 6, 25, 16, 4, 2), shade(hc, -0.2));
  }
  // front arm + hand
  paint(ctx, poly(ctx, [tx(70), 62, tx(82), 62, tx(104), 88, tx(96), 96]), L.jacket, { pattern: L.camo, seed: L.seed + 5 });
  paint(ctx, circ(ctx, tx(101), 93, 5.5), L.skin);
  // painterly rim light
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#fff6d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tx(49), 116);
  ctx.lineTo(tx(49), 62);
  ctx.moveTo(hx - 12, 28);
  ctx.quadraticCurveTo(hx - 6, 20, hx + 4, 21);
  ctx.stroke();
  ctx.restore();
}

function drawWolf(ctx: Ctx) {
  const fur = '#6a645a';
  // tail
  paint(ctx, poly(ctx, [34, 142, 14, 128, 10, 136, 30, 150]), shade(fur, -0.15));
  paint(ctx, rr(ctx, 36, 150, 8, 36, 3), shade(fur, -0.3));
  paint(ctx, rr(ctx, 80, 150, 8, 36, 3), shade(fur, -0.3));
  paint(ctx, ell(ctx, 62, 146, 34, 17), fur);
  paint(ctx, rr(ctx, 46, 152, 8, 34, 3), fur);
  paint(ctx, rr(ctx, 88, 150, 8, 36, 3), fur);
  paint(ctx, poly(ctx, [84, 138, 96, 122, 106, 128, 96, 150]), fur);
  paint(ctx, circ(ctx, 102, 126, 11), fur);
  paint(ctx, poly(ctx, [108, 122, 124, 130, 122, 136, 108, 134]), shade(fur, 0.1));
  paint(ctx, poly(ctx, [96, 118, 100, 104, 106, 118]), shade(fur, -0.2));
  ctx.fillStyle = '#ffd040';
  ctx.beginPath();
  ctx.arc(106, 123, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(121, 130, 3, 3);
}

function drawBoar(ctx: Ctx) {
  const hide = '#4a3a2e';
  paint(ctx, rr(ctx, 30, 160, 10, 26, 3), shade(hide, -0.3));
  paint(ctx, rr(ctx, 76, 160, 10, 26, 3), shade(hide, -0.3));
  paint(ctx, ell(ctx, 60, 150, 42, 26), hide);
  paint(ctx, rr(ctx, 40, 162, 11, 24, 3), hide);
  paint(ctx, rr(ctx, 86, 160, 11, 26, 3), hide);
  paint(ctx, poly(ctx, [88, 132, 118, 146, 122, 164, 94, 170]), shade(hide, 0.05));
  paint(ctx, rr(ctx, 116, 150, 9, 14, 3), '#8a6a5a');
  ctx.strokeStyle = '#efe6d0';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(114, 162);
  ctx.quadraticCurveTo(124, 160, 122, 148);
  ctx.stroke();
  ctx.strokeStyle = shade(hide, -0.5);
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(34 + i * 7, 128 + Math.abs(i - 4));
    ctx.lineTo(30 + i * 7, 118 + Math.abs(i - 4));
    ctx.stroke();
  }
  ctx.fillStyle = '#ff3a2a';
  ctx.beginPath();
  ctx.arc(104, 145, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawGhoul(ctx: Ctx) {
  const skin = '#8a9a7a';
  paint(ctx, poly(ctx, [48, 112, 60, 112, 54, 180, 42, 180]), '#4a4438');
  paint(ctx, poly(ctx, [62, 112, 76, 112, 82, 180, 68, 180]), '#5a5244');
  paint(ctx, poly(ctx, [52, 70, 60, 66, 72, 150, 62, 156]), shade(skin, -0.3));
  paint(ctx, poly(ctx, [40, 118, 46, 70, 76, 56, 92, 74, 80, 118]), skin);
  ctx.strokeStyle = shade(skin, -0.45);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(56, 80 + i * 8);
    ctx.lineTo(74, 76 + i * 8);
    ctx.stroke();
  }
  paint(ctx, circ(ctx, 92, 66, 14), skin);
  ctx.fillStyle = '#e0ff60';
  ctx.beginPath();
  ctx.arc(98, 62, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a14';
  ctx.fillRect(96, 71, 9, 4);
  paint(ctx, poly(ctx, [80, 70, 88, 72, 104, 150, 96, 154]), skin);
  ctx.strokeStyle = '#e8e0c8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(98 + i * 2, 152);
    ctx.lineTo(104 + i * 3, 162);
    ctx.stroke();
  }
}

function drawTarget(ctx: Ctx) {
  paint(ctx, rr(ctx, 60, 120, 8, 66, 2), '#6a5038');
  paint(ctx, poly(ctx, [40, 40, 88, 40, 96, 130, 32, 130]), '#d8d0b0');
  ctx.strokeStyle = '#a03030';
  ctx.lineWidth = 4;
  for (const r of [10, 22, 34]) {
    ctx.beginPath();
    ctx.arc(64, 80, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

const LOOKS: Record<string, (c?: CharacterCustom) => HumanLook> = {
  player: (c) => ({ skin: '#d8b090', jacket: c?.body ?? '#56603f', pants: '#3e4436', boots: '#2a241e', vest: c?.armor ?? '#3d4a32', pack: '#5a5040', head: 'hood', headColor: shade(c?.body ?? '#56603f', -0.1), face: 'goggles', faceColor: c?.visor ?? '#3a8aa0', seed: 1 }),
  bandit: () => ({ skin: '#c8a080', jacket: '#4a4038', pants: '#3a3a4a', boots: '#221e1a', head: 'bald', face: 'balaclava', seed: 2 }),
  bandit_gunner: () => ({ skin: '#c8a080', jacket: '#2a3a6a', pants: '#2a3a6a', boots: '#1e1e1e', vest: '#4a4a3a', face: 'gasmask', stripe: '#e8e8e8', seed: 3 }),
  army: () => ({ skin: '#c8a080', jacket: '#4f6040', pants: '#4f6040', boots: '#2a2a22', vest: '#3e4a32', pack: '#4a5038', head: 'helmet', headColor: '#4a5a3a', camo: ['#3a4a2e', '#6a7450', '#2e3426'], seed: 4 }),
  army_heavy: () => ({ skin: '#c8a080', jacket: '#4a5a3a', pants: '#4a5a3a', boots: '#22221c', vest: '#2f3a28', head: 'heavy', headColor: '#3a4a30', camo: ['#2e3a24', '#5a6a44'], bulk: 1.12, seed: 5 }),
  crimson: () => ({ skin: '#d0a888', jacket: '#26262a', pants: '#2e2e34', boots: '#151515', vest: '#3a2a2a', pack: '#2a2a2a', head: 'helmet', headColor: '#1e1e22', face: 'goggles', faceColor: '#c03030', stripe: '#a02828', seed: 6 }),
  loner: () => ({ skin: '#d0a888', jacket: '#6a5a3a', pants: '#4a4a3a', boots: '#2a241e', pack: '#5a4a32', head: 'hood', headColor: '#5a4a30', seed: 7 }),
  scientist: () => ({ skin: '#d0a888', jacket: '#c8b850', pants: '#b8a840', boots: '#3a3a3a', head: 'hood', headColor: '#c8b850', face: 'gasmask', faceColor: '#4a4a44', seed: 8 }),
  horizon: () => ({ skin: '#d0a888', jacket: '#3a4a5a', pants: '#34404c', boots: '#1a1a1e', vest: '#2a343e', head: 'helmet', headColor: '#2a3440', face: 'visor', faceColor: '#d0e8f0', seed: 9 }),
  boss_lazar: () => ({ skin: '#c89878', jacket: '#5a2a20', pants: '#2a2420', boots: '#1a1410', vest: '#3a3028', head: 'beret', headColor: '#a02020', face: 'none', bulk: 1.08, seed: 10 }),
  boss_arman: () => ({ skin: '#c89878', jacket: '#1e1e1e', pants: '#1e1e1e', boots: '#101010', vest: '#3a3a2a', head: 'cap', headColor: '#202020', face: 'none', stripe: '#d0a030', seed: 11 }),
  boss_horizon: () => ({ skin: '#d0a888', jacket: '#2a3a4a', pants: '#24303c', boots: '#121216', vest: '#e0e0e0', head: 'heavy', headColor: '#e8e8e8', face: 'visor', faceColor: '#40c0ff', bulk: 1.1, seed: 12 }),
  boss_kibba: () => ({ skin: '#c89878', jacket: '#5a4a2a', pants: '#3a3428', boots: '#1a1612', vest: '#2a2a22', head: 'cap', headColor: '#6a2a1a', face: 'balaclava', faceColor: '#3a2a1a', bulk: 1.15, seed: 13 }),
  boss_valentin: () => ({ skin: '#c89878', jacket: '#333333', pants: '#2a2a2a', boots: '#111', vest: '#552222', pack: '#222', head: 'heavy', headColor: '#2a2a2a', face: 'visor', faceColor: '#ff4030', bulk: 1.18, seed: 14 }),
};

export function spriteWorldSize(id: string): { w: number; h: number } {
  if (id === 'wolf' || id === 'boar') return { w: 1.7, h: 2.55 };
  return { w: 1.3, h: 1.95 };
}

const cache = new Map<string, THREE.Texture>();

export function paintSpriteCanvas(id: string, custom?: CharacterCustom): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  if (id === 'wolf') drawWolf(ctx);
  else if (id === 'boar') drawBoar(ctx);
  else if (id === 'ghoul') drawGhoul(ctx);
  else if (id === 'target') drawTarget(ctx);
  else drawHuman(ctx, (LOOKS[id] ?? LOOKS.bandit)(custom));
  return canvas;
}

export function getSpriteTexture(id: string, custom?: CharacterCustom): THREE.Texture {
  const key = custom ? `${id}|${custom.body}|${custom.armor}|${custom.visor}` : id;
  const hit = cache.get(key);
  if (hit) return hit;
  let tex: THREE.Texture;
  const override = ASSET_OVERRIDES.sprites[id];
  if (override) {
    tex = new THREE.TextureLoader().load(override);
  } else {
    tex = new THREE.CanvasTexture(paintSpriteCanvas(id, custom));
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
