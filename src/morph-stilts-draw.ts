// 踩云仙人的画面：主角贴纸 SP.stilts2、脚下和头顶的效果。只读状态，不影响玩法。
import { P, T } from './state';
import { calm } from './dom';
import { TAU, clamp } from './util';
import { g, GOLD, INK, PAPER, circ, ell, rect, poly, line, arc, sprite, swirl, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { face } from './sprites-hero';
import { STM } from './morph-stilts';
import type { Morph } from './morph';

const STC = { pink: '#f2a0bf', rose: '#d9628f', teal: '#5dbdb8', deep: '#6d5bb0', lilac: '#b9a2e6', gold2: '#ffe08a' };
// 一朵祥云，朝左拖着尾巴；粉和青的卷线是中式云头纹
const stiltsCloud = (x: number, y: number, k: number, f = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k * f, k);
  const puff = (c: string, d: number) => {
    g.fillStyle = c;
    g.beginPath();
    for (const [a, b, r] of [
      [0, -4, 9],
      [-10, 1, 7],
      [10, 1, 7.5],
    ]) {
      g.moveTo(a + r, b + d);
      g.arc(a, b + d, r, 0, TAU);
    }
    g.moveTo(-26, 8 + d);
    g.quadraticCurveTo(-18, 1 + d, -10, 1 + d);
    g.lineTo(12, 1 + d);
    g.quadraticCurveTo(18, 5 + d, 12, 8.5 + d);
    g.closePath();
    g.fill();
  };
  puff(STC.pink, 1.6);
  puff('#fffafc', 0);
  swirl(STC.rose, 1.7, 1, -4, 6);
  swirl(STC.teal, 1.6, -10, 1.5, 4.4, -1);
  swirl(STC.teal, 1.6, 11, 1.5, 4.6);
  line(STC.pink, 1.5, -23, 7.6, -14, 6.6, 8, 7);
  g.restore();
};
// 桃花：五瓣
const stiltsBloom = (x: number, y: number, r: number, rot = 0) => {
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU;
    ell(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.56, r * 0.42, i % 2 ? '#ffb3cd' : '#ff9cbd', a);
  }
  circ(x, y, r * 0.3, '#ffe9a8');
  circ(x, y, r * 0.13, STC.rose);
};
const stiltsArt = (k: number) => {
  g.save();
  g.translate(0, -7); // 人踩高一截，露出金高跷
  // 身后的光环和垂发
  arc(GOLD, 2.6, 0, -16, 24, Math.PI * 0.86, Math.PI * 2.14);
  arc(STC.gold2, 1.2, 0, -16, 20.5, Math.PI * 0.9, Math.PI * 2.1);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.02 + (i / 6) * 0.96);
    circ(Math.cos(a) * 24, -16 + Math.sin(a) * 24, i % 2 ? 2 : 2.8, i % 2 ? STC.teal : STC.pink);
  }
  poly(INK, -14, -14, 14, -14, 16, 8, 10, 13, -10, 13, -16, 8);
  // 飘带的根：单独看贴纸时也有仙气，走起来由动态飘带接上
  for (const f of [-1, 1]) {
    const c = f < 0 ? STC.teal : STC.rose;
    g.lineCap = 'round';
    for (const [w, col] of [
      [6, c],
      [1.6, '#ffffffaa'],
    ] as [number, string][]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(9 * f, -4);
      g.bezierCurveTo(30 * f, -26, 40 * f, -4, 31 * f, 6);
      g.bezierCurveTo(24 * f, 14, 34 * f, 20, 41 * f, 14 + k * 0.6);
      g.stroke();
    }
  }
  g.restore();
  // 金高跷
  for (const f of [-1, 1]) {
    line('#b06f12', 5.4, 6 * f, 8, 8 * f + k, 31);
    line('#ffd45e', 3, 6 * f, 8, 8 * f + k, 31);
    line('#b06f12', 1.6, 4.5 * f + k * 0.5, 21, 10 * f + k * 0.5, 21);
  }
  stiltsCloud(-14 + k, 33, 0.82);
  stiltsCloud(14 + k, 33, 0.82, -1);
  g.save();
  g.translate(0, -7);
  // 层层的裙子
  poly(STC.deep, -8, 2, 8, 2, 19 + k, 21, 9, 24, 0, 21, -9, 24, -19 + k, 21);
  poly(STC.lilac, -7, 2, 7, 2, 14 + k, 18, 6, 21, 0, 17, -6, 21, -14 + k, 18);
  poly('#fff', -4, 4, 4, 4, 5 + k * 0.6, 19, 0, 22, -5 + k * 0.6, 19);
  line(GOLD, 1.7, -19 + k, 21, -9, 24, 0, 21, 9, 24, 19 + k, 21);
  // 广袖
  for (const f of [-1, 1]) {
    const s = f * k * 0.7;
    poly(STC.rose, 6 * f, -1, 12 * f, 0, 27 * f, 8 + s, 24 * f, 23 + s, 13 * f, 14 + s);
    poly(STC.pink, 6 * f, -1, 12 * f, 0, 27 * f, 8 + s, 20 * f, 16 + s, 11 * f, 9 + s);
    line(GOLD, 2, 27 * f, 8 + s, 24 * f, 23 + s, 13 * f, 14 + s);
    circ(22 * f, 12 + s, 3, '#f7cfa8');
  }
  rect(STC.pink, -9, -3, 18, 13, 5);
  poly('#fff', -6, -3, 6, -3, 0, 7);
  poly(STC.teal, -9, 7, 9, 7, 9, 11, -9, 11);
  circ(0, 9, 2.8, GOLD);
  line(STC.teal, 2.4, 0, 11, -2 + k * 0.4, 20);
  // 脸和冠
  g.save();
  g.translate(0, -12);
  face('#fbd9bd');
  poly(INK, -14, -5, -13, -13, 0, -19, 13, -13, 14, -5, 8, -11, 0, -13, -8, -11);
  ell(0, -9.4, 1.4, 2.6, '#e0395f');
  // 莲花金冠
  rect(GOLD, -10, -20, 20, 5, 2);
  for (const [x, h] of [
    [-8, 8],
    [8, 8],
    [-4.5, 13],
    [4.5, 13],
    [0, 19],
  ])
    poly(x ? GOLD : STC.gold2, x - 3.6, -19, x * 1.35 - 1, -20 - h, x * 1.35 + 1, -20 - h, x + 3.6, -19);
  circ(0, -26, 3.2, STC.rose);
  circ(-0.9, -27, 1, '#fff');
  circ(0, -40, 2.4, STC.teal);
  for (const f of [-1, 1]) {
    line(GOLD, 2, 9 * f, -18, 18 * f, -21);
    circ(18 * f, -21, 2.2, STC.pink);
    line(STC.teal, 1.5, 18 * f, -19, 18 * f + k * 0.3, -10);
    circ(18 * f + k * 0.3, -9, 1.7, GOLD);
  }
  g.restore();
  g.restore();
};
SP.stilts2 = [0, 1].map(f => sprite(92, 126, () => stiltsArt(f ? 2.5 : -2.5)));

// 地上的云和花、飞散的花瓣，各做一张
const stiltsTex = [
  texOf(76, 56, 2, () => {
    ell(0, 10, 32, 13, '#ffd3e233');
    stiltsCloud(0, 4, 1.2);
    stiltsBloom(21, 14, 6.5, 0.4);
    stiltsBloom(-20, -9, 5, 1);
  }),
  texOf(76, 56, 2, () => {
    ell(0, 6, 32, 16, '#ffd3e233');
    stiltsBloom(-14, 5, 10, 0.2);
    stiltsBloom(12, -5, 12, 0.7);
    stiltsBloom(15, 15, 7.5, 1.1);
    for (const [x, y, a] of [
      [-28, -6, 0.6],
      [-6, -15, 2],
      [29, 5, 1.2],
      [-3, 19, 2.6],
    ])
      ell(x, y, 4.4, 2.6, '#ff9cbd', a);
  }),
];
const stiltsPetal = ['#ff9cbd', '#ffd0e0', '#8fdcd6'].map(c =>
  texOf(16, 12, 3, () => {
    ell(0, 0, 6.4, 3.8, c);
    line('#ffffffbb', 1.1, -3.6, 0, 3, 0);
  }),
);
const stiltsPuff = texOf(60, 34, 2, () => stiltsCloud(4, 2, 1));
const petal = (i: number, x: number, y: number, k: number, r: number) => {
  const t = stiltsPetal[i % 3];
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.drawImage(t.c, (-t.w * k) / 2, (-t.h * k) / 2, t.w * k, t.h * k);
  g.restore();
};

// 一条飘带：沿跟随点铺一条两头细的带子，边上留一道纸边
function stiltsRibbon(L: { x: number; y: number }[], ax: number, ay: number, c: string, j: number, sz: number) {
  const n = L.length,
    px: number[] = [],
    py: number[] = [];
  let lx = ax,
    ly = ay;
  for (let i = 0; i <= n; i++) {
    const o = i ? L[i - 1] : { x: ax, y: ay },
      q = L[Math.min(n - 1, i)],
      dx = q.x - lx,
      dy = q.y - ly,
      d = Math.hypot(dx, dy) || 1,
      w = calm ? 0 : Math.sin(T * 5.5 - i * 0.85 + j * 1.7) * Math.min(7, i * 1.4),
      h = 5.2 * sz * (i === n ? 0.25 : 1 - (i / n) * 0.35);
    const x = o.x - (dy / d) * w,
      y = o.y + (dx / d) * w;
    px.push(x - (dy / d) * h);
    py.push(y + (dx / d) * h);
    px.unshift(x + (dy / d) * h);
    py.unshift(y - (dx / d) * h);
    lx = o.x;
    ly = o.y;
  }
  g.beginPath();
  g.moveTo(px[0], py[0]);
  for (let i = 1; i < px.length - 1; i++)
    g.quadraticCurveTo(px[i], py[i], (px[i] + px[i + 1]) / 2, (py[i] + py[i + 1]) / 2);
  g.lineTo(px.at(-1), py.at(-1));
  g.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = PAPER;
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = c;
  g.fill();
  // 一侧的亮边
  g.beginPath();
  for (let i = 1; i <= n; i++)
    g.lineTo(px[i] * 0.72 + px[px.length - 1 - i] * 0.28, py[i] * 0.72 + py[px.length - 1 - i] * 0.28);
  g.strokeStyle = '#ffffff99';
  g.lineWidth = 1.6;
  g.stroke();
}
export function stiltsGround(m: Morph, sz: number) {
  const o = m.o;
  for (const c of o.list || []) {
    const a = clamp((STM.sec - c.t) * 1.6, 0, 1),
      pop = 1 + (calm ? 0 : 0.35 * Math.max(0, 1 - c.t * 5)),
      hit = c.bump !== undefined && c.t - c.bump < 0.2 ? 1.12 : 1;
    g.globalAlpha = a * 0.95;
    stamp(g, stiltsTex[c.n % 2], c.x, c.y, 1.25 * Math.min(1, 0.5 + c.t * 5) * pop * hit);
    // 几片花瓣慢慢往上飘
    if (!calm)
      for (let i = 0; i < 2; i++) {
        const q = (c.t * 0.55 + i * 0.5) % 1;
        g.globalAlpha = a * Math.sin(q * Math.PI) * 0.9;
        petal(c.n + i, c.x - 14 + i * 30 + Math.sin(q * 6 + c.n) * 8, c.y - q * 34, 0.75, q * 5 + c.n);
      }
  }
  g.globalAlpha = 1;
  if (P.dash > 0) {
    // 乘云一跃：身下一大朵云，后面拖两朵
    const f = P.face || 1;
    for (let i = 2; i >= 0; i--) {
      g.globalAlpha = 0.9 - i * 0.28;
      g.save();
      g.translate(P.x - P.dx * i * 34, P.y + 28 * sz - P.dy * i * 34);
      g.scale(f, 1);
      stamp(g, stiltsPuff, 0, 0, (1.7 - i * 0.35) * sz);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  if (o.rib) {
    stiltsRibbon(o.rib[0], P.x - 9 * sz, P.y - 12 * sz, STC.teal, 0, sz);
    stiltsRibbon(o.rib[1], P.x + 9 * sz, P.y - 12 * sz, STC.rose, 1, sz);
  }
}
export function stiltsTop(m: Morph, sz: number) {
  // 花谢后乘风飞走的一串花瓣，走一道弯弧
  for (const f of m.o.fly || []) {
    const dx = f.tx - f.x,
      dy = f.ty - f.y,
      side = f.n % 2 ? 0.28 : -0.28;
    for (let i = 0; i < 6; i++) {
      const q = clamp(f.t / STM.fly.sec - i * 0.055, 0, 1),
        u = q * q * (3 - 2 * q),
        b = Math.sin(u * Math.PI) * side;
      g.globalAlpha = 1 - i * 0.13;
      petal(f.n + i, f.x + dx * u - dy * b, f.y + dy * u + dx * b, 1.35 - i * 0.1, q * 9 + i);
    }
  }
  for (const c of m.o.ring || []) {
    const q = c.t / STM.roll.sec,
      out = 1 - (1 - q) ** 3,
      r = STM.roll.r * (0.42 + 0.58 * out), // 从身边一圈起，不糊在主角脸上
      a = Math.min(1, (1 - q) * 1.8);
    g.globalAlpha = a * 0.3;
    arc('#ffd0e0', 10 * (1 - q) + 2, c.x, c.y + 14, r, 0, TAU);
    g.globalAlpha = a;
    for (let i = 0; i < 26; i++) {
      const b = (i / 26) * TAU + c.n + out * 0.9,
        d = r * (i % 2 ? 1 : 0.78);
      petal(i, c.x + Math.cos(b) * d, c.y + 14 + Math.sin(b) * d - Math.sin(q * Math.PI) * 14, 1.15, b + q * 6);
    }
    for (let i = 0; i < 6; i++) {
      const b = (i / 6) * TAU + c.n;
      stamp(g, stiltsPuff, c.x + Math.cos(b) * r * 0.86, c.y + 14 + Math.sin(b) * r * 0.86, 0.72);
    }
  }
  g.globalAlpha = 1;
}
