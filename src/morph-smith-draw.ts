// 火树银花的画面：脚下和头顶的效果（人在 hero-smith.ts）。只读状态，不影响玩法。
import { P, T, W } from './state';
import { calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, circ, ell, line, texOf, stamp } from './gfx';
import { SMITH_TIPS } from './hero-smith';
import { qualNow } from './quality-ui';
import { SMM } from './morph-smith';
import { treeSparks } from './sparks';
import type { Morph } from './morph';

const smithGlow = (rgb: string, a: number) =>
  texOf(128, 128, 1, () => {
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 64);
    l.addColorStop(0, `rgba(${rgb},${a})`);
    l.addColorStop(0.35, `rgba(${rgb},${a * 0.5})`);
    l.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = l;
    g.fillRect(-64, -64, 128, 128);
  });
const SMG = { halo: smithGlow('255,150,50', 0.55), hot: smithGlow('255,226,140', 0.95) };
// 落点的余烬：一地还亮着的铁渣，中间密外圈疏
const smithEmber = texOf(140, 104, 1.5, () => {
  ell(0, 0, 40, 26, '#e2401a30');
  ell(0, 0, 22, 14, '#ff7a1e55');
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      r = 5 + 60 * (i / 90) ** 0.8 * (0.8 + 0.4 * hash(i, 13)),
      x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.68,
      k = 1 - i / 130;
    if (i % 4) circ(x, y, (1.2 + hash(i, 17) * 2.2) * k, ['', '#ff6a1e', '#ffb03a', '#ffe08a'][i % 4]);
    else line('#ffb03a', 1.6 * k, x, y, x * 1.14, y * 1.14);
  }
});

// ---------- 漫天铁花 ----------
// 每颗铁花一条抛物线：从炸点往外洒，落到自己的地面位置，再蹦一两下。系数只算一次。
const SMP = 420,
  SMG_G = 430;
const smithP = Array.from({ length: SMP }, (_, i) => {
  const a = i * 2.39996 + hash(i, 1) * 0.5,
    r = Math.sqrt((i + 0.5) / SMP) * (0.8 + 0.35 * hash(i, 2)),
    vz = 30 + 190 * hash(i, 4) * (1.1 - r * 0.4),
    t = (vz + Math.sqrt(vz * vz + 2 * SMG_G * SMM.high)) / SMG_G; // 落地时刻
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.72, vz, t, h: hash(i, 6), w: i % 3 };
});
// 某颗铁花在 t 时刻的位置，写进 smxy，省得每次新建
let smx = 0,
  smy = 0;
const smithAt = (p, t: number, R: number) => {
  const out = (1 - Math.exp(-t * 0.9)) / (1 - Math.exp(-p.t * 0.9));
  let z = 0,
    q = out;
  if (t < p.t) z = SMM.high + p.vz * t - (SMG_G * t * t) / 2;
  else {
    const u = t - p.t,
      v = 95 + 70 * p.h,
      l = (2 * v) / SMG_G;
    if (u < l) z = v * u - (SMG_G * u * u) / 2;
    q = 1 + Math.min(u, l) * 0.3;
  }
  smx = p.x * R * q;
  smy = p.y * R * q - z;
};
const SMC: [string, string, number][] = [
  ['#ffe07a', '#f5891e', 1.7],
  ['#fff6c4', '#ffae34', 1.3],
  ['#ffb648', '#e0501a', 2],
];
function smithShow(s: any, low: boolean) {
  const R = Math.min(380, W * 0.62),
    step = low ? 2 : 1;
  g.save();
  g.lineCap = 'round';
  if (s.t < 0) {
    // 扬勺：一道铁水从手里甩上去
    const q = 1 + s.t / SMM.up,
      y1 = SMM.high * (1 - (1 - q) ** 2),
      y0 = SMM.high * Math.max(0, 1 - (1.5 - q) ** 2),
      bend = z => s.f * 34 * Math.sin((z / SMM.high) * Math.PI) + s.f * 31 * (1 - z / SMM.high);
    for (const [c, w] of [
      ['#e2501a', 13],
      ['#ffb03a', 7.5],
      ['#fff6cf', 3],
    ] as [string, number][]) {
      g.strokeStyle = c;
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const z = Math.min(y0, y1) + (Math.abs(y1 - y0) * i) / 8;
        g.lineTo(s.x + bend(z), s.y - 8 - z);
      }
      g.lineWidth = w;
      g.stroke();
    }
    // 甩出来的碎火星
    g.strokeStyle = '#ffd35e';
    g.lineWidth = 2.4;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const z = y1 * hash(i, 8),
        d = (hash(i, 9) - 0.5) * 60 * q,
        x = s.x + bend(z) + d,
        y = s.y - 8 - z + q * 14;
      g.moveTo(x, y);
      g.lineTo(x + d * 0.1, y - 5);
    }
    g.stroke();
    g.restore();
    return;
  }
  const t = s.t,
    cy = s.y;
  // 七道粗的铁水，奔着落点去
  const heads = s.p.map((p, i) => ({ p, l: SMM.land + i * SMM.each })).filter(o => t < o.l);
  for (const [c, w] of [
    ['#e8561a', 9],
    ['#ffc04a', 5],
    ['#fffbe0', 2.2],
  ] as [string, number][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    for (const { p, l } of heads)
      for (let j = 0; j <= 4; j++) {
        const u = clamp((t - j * 0.035) / l, 0, 1),
          z = SMM.high * (1 - u) + 150 * u * (1 - u) * 2,
          x = s.x + (p.x - s.x) * u,
          y = cy + (p.y - cy) * u - z;
        j ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    g.stroke();
  }
  // 细碎的金弧：三种颜色各合成一条路径
  const end = clamp((SMM.sec - 0.2 - t) * 1.1, 0, 1),
    seed = calm ? 0 : Math.floor(t * 14);
  // 拖尾长而暗，前头短而亮，看着就是一道道细弧
  for (let c = 0; c < 3; c++) {
    const [hi, lo, w] = SMC[c];
    for (const head of [0, 1]) {
      g.beginPath();
      for (let i = c; i < SMP; i += 3 * step) {
        const p = smithP[i];
        if (t > p.t + 0.35 + p.h * 0.7 || (t > p.t && hash(i, seed) < 0.3)) continue;
        const len = (t < p.t ? 0.17 + 0.1 * p.h : 0.05) * (head ? 0.3 : 1);
        for (let j = 0; j < 4; j += head ? 3 : 1) {
          smithAt(p, Math.max(0, t - (len * j) / 3), R);
          j ? g.lineTo(s.x + smx, cy + smy) : g.moveTo(s.x + smx, cy + smy);
        }
      }
      g.globalAlpha = (head ? 1 : 0.75) * end;
      g.strokeStyle = head ? hi : lo;
      g.lineWidth = head ? w * 1.25 : w;
      g.stroke();
    }
  }
  // 炸开那一下的白热
  if (t < 0.4 && !low) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = (1 - t / 0.4) * (calm ? 0.4 : 0.85);
    stamp(g, SMG.hot, s.x, cy - 20 - SMM.high, 0.8 + t * 3.5);
    g.globalCompositeOperation = 'source-over';
  }
  // 落地迸溅：一圈低低的金弧
  for (let i = 0; i < s.p.length; i++) {
    const u = t - SMM.land - i * SMM.each,
      p = s.p[i];
    if (u < 0 || u > 0.55) continue;
    const q = u / 0.55,
      n = low ? 12 : 22;
    g.beginPath();
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + i,
        v = SMM.r * (0.65 + 0.6 * hash(j, i + 20)),
        h = 30 + 50 * hash(j, i + 30);
      for (const e of [0, 0.09, 0.18]) {
        const k = Math.max(0, q - e),
          o = 1 - (1 - k) ** 2,
          x = p.x + Math.cos(a) * v * o,
          y = p.y + Math.sin(a) * v * 0.75 * o - 4 * h * k * (1 - k);
        e ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    }
    const al = Math.min(1, (1 - q) * 1.8);
    g.globalAlpha = 0.5 * al;
    g.strokeStyle = '#f0661a';
    g.lineWidth = 5.5;
    g.stroke();
    g.globalAlpha = al;
    g.strokeStyle = '#ffe48a';
    g.lineWidth = 2.2;
    g.stroke();
  }
  g.restore();
}
export function smithGround(m: Morph, sz: number) {
  const low = qualNow() >= 2;
  if (!low) {
    g.globalAlpha = 0.5 + (calm ? 0 : 0.06 * Math.sin(T * 4));
    stamp(g, SMG.halo, P.x, P.y - 8 * sz, 1.35 * sz);
  }
  // 落点的余烬留一小会儿
  for (const s of m.o.show || [])
    s.p.forEach((p, i) => {
      const u = s.t - SMM.land - i * SMM.each;
      if (u < 0 || u > 1.5) return;
      const a = Math.min(1, (1.5 - u) * 1.1);
      if (!low) {
        g.globalAlpha = a * 0.6;
        stamp(g, SMG.halo, p.x, p.y, 1.3);
      }
      g.globalAlpha = a * 0.85;
      stamp(g, smithEmber, p.x, p.y, Math.min(1, 0.4 + u * 6) * 1.1);
    });
  g.globalAlpha = 1;
}
export function smithTop(m: Morph, sz: number) {
  const low = qualNow() >= 2;
  // 枝头一直往外迸火星。人朝哪边，树就朝哪边
  const f = P.face || 1,
    tips = SMITH_TIPS.map(([x, y]) => [x * f, y]);
  if (!calm) treeSparks(tips, P.y, sz, P.dash <= 0);
  if (!calm && !low && P.dash <= 0) {
    // 枝头轮流闪
    g.beginPath();
    tips.forEach(([x, y], i) => {
      const q = Math.sin(T * 5 + i * 2.3);
      if (q < 0.2) return;
      const X = P.x + x * sz,
        Y = P.y + y * sz,
        r = 7.5 * q * sz;
      g.moveTo(X - r, Y);
      g.lineTo(X + r, Y);
      g.moveTo(X, Y - r);
      g.lineTo(X, Y + r);
    });
    g.strokeStyle = '#fff6cf';
    g.lineWidth = 1.5;
    g.stroke();
  }
  for (const s of m.o.show || []) smithShow(s, low);
}
