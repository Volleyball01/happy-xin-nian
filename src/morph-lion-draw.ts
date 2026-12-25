// 金狮王的画面：主角贴纸 SP.lion2、脚下和头顶的效果。只读状态，不影响玩法。
import { P, T } from './state';
import { TAU, clamp } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { face } from './sprites-hero';
import { zdPaper, zdPut, type ZdTex } from './zodiac-draw';
import { calm } from './dom';
import { qualNow } from './quality-ui';
import { LIONM } from './morph-lion';
import type { Morph } from './morph';

const LIONC = { deep: '#e0851a', cream: '#fff3da', fire: '#ef5a24', pale: '#ffd968' };
// 一圈往一边卷的蓬松鬃毛
const lionTuft = (c: string, r0: number, r1: number, n: number, off = 0) => {
  g.fillStyle = c;
  circ(0, -18, r0, c);
  const at = (a: number, r: number): [number, number] => [Math.cos(a) * r, -18 + Math.sin(a) * r * 0.95];
  for (let i = 0; i < n; i++) {
    const a = ((i + off) / n) * TAU,
      h = (TAU / n) * 0.72;
    g.beginPath();
    g.moveTo(...at(a - h, r0 - 2));
    g.quadraticCurveTo(...at(a - h * 0.6, r1 + 1), ...at(a + h * 0.55, r1));
    g.quadraticCurveTo(...at(a + h * 0.4, r1 - 5), ...at(a + h, r0 - 2));
    g.fill();
  }
};
const lionRuff = () => {
  lionTuft(LIONC.fire, 33, 41, 13);
  lionTuft(GOLD, 29, 37, 13, 0.5);
  lionTuft(LIONC.pale, 25, 32, 13);
};
// 下巴和白胡子
const lionJaw = (y: number) => {
  g.fillStyle = LIONC.deep;
  g.beginPath();
  g.moveTo(-21, y - 7);
  g.quadraticCurveTo(0, y + 17, 21, y - 7);
  g.quadraticCurveTo(0, y + 6, -21, y - 7);
  g.fill();
  for (let i = -3; i < 4; i++) circ(i * 5.2, y + 6 - Math.abs(i) * 2.2, 4, LIONC.cream);
  for (let i = -2; i < 3; i++) circ(i * 5, y + 3 - Math.abs(i) * 1.8, 2.6, RED);
};
// 眼睛以上的半个狮头
const lionBrow = () => {
  for (const f of [-1, 1]) {
    ell(25 * f, -38, 9, 6, RED, -0.7 * f);
    ell(25 * f, -38, 5.6, 3.2, LIONC.cream, -0.7 * f);
  }
  g.fillStyle = GOLD;
  g.beginPath();
  g.ellipse(0, -21, 27, 23, 0, Math.PI * 0.93, Math.PI * 2.07);
  g.quadraticCurveTo(0, -4, -26, -16);
  g.fill();
  // 额头红底金边
  g.fillStyle = RED;
  g.beginPath();
  g.moveTo(-15, -38);
  g.quadraticCurveTo(0, -50, 15, -38);
  g.quadraticCurveTo(8, -28, 0, -23);
  g.quadraticCurveTo(-8, -28, -15, -38);
  g.fill();
  // 独角
  poly('#1d7568', -6, -41, -3, -50, 3, -59, 4, -49, 6, -41);
  poly('#59c9a5', -3, -42, -1, -50, 2.4, -56, 2, -48, 3, -42);
  circ(0, -36, 6, LIONC.pale);
  circ(0, -36, 4.4, '#cfeef5');
  circ(-1.4, -37.4, 1.5, '#fff');
  for (const f of [-1, 1]) {
    // 眼窝一圈白绒，眉毛红绒
    circ(13 * f, -23, 10.4, LIONC.cream);
    circ(13 * f, -23, 8.2, '#fff');
    circ(12.4 * f, -22, 5.2, INK);
    circ(12.4 * f - 1.8, -24, 1.9, '#fff');
    circ(12.4 * f + 1.8, -20, 1, '#fff');
    for (let i = 0; i < 4; i++) circ((6 + i * 5) * f, -33 + (i - 1.2) ** 2 * 0.9, 3.4, i % 2 ? '#ff8a2e' : LIONC.fire);
    swirl(RED, 1.8, 23 * f, -12, 4, f);
  }
  // 上唇
  for (let i = -4; i < 5; i++) circ(i * 4.9, -11.5 + Math.abs(i) * 0.3, 3.3, LIONC.cream);
  ell(0, -16, 7, 4.4, RED);
  ell(-1.6, -17.4, 2.6, 1.4, '#ff9a7a');
};
const lionArt = (k: number) => {
  const open = k > 0 ? 4 : 0;
  // 身后的红披风
  poly(RED, -18, 6, 18, 6, 27 + k, 26, 18, 24, 11, 29, 0, 25, -11, 29, -18, 24, -27 + k, 26);
  line(LIONC.pale, 2.4, -26 + k, 24, -18, 22, -11, 27, 0, 23, 11, 27, 18, 22, 26 + k, 24);
  // 毛裤腿和红靴子
  for (const f of [-1, 1]) {
    const x = 7.5 * f + k;
    line(GOLD, 11, 6 * f, 20, x, 26);
    for (let i = -1; i < 2; i++) circ(x + i * 4.4, 26.5, 3, LIONC.cream);
    rect(RED, x - 7, 28, 14, 6, 3);
    rect(LIONC.pale, x - 7, 32, 14, 2, 1);
  }
  rect(LIONC.deep, -12, 7, 24, 18, 6);
  rect(GOLD, -12, 7, 24, 9, 5);
  rect(RED, -12, 17, 24, 4.5);
  circ(0, 19, 3.4, LIONC.pale);
  lionRuff();
  // 嘴里露出少年的脸
  ell(0, -5 + open / 2, 21, 13 + open / 2, '#7a0f18');
  g.save();
  g.translate(0, 0.5 + open * 0.3);
  g.scale(0.84, 0.84);
  face();
  g.restore();
  lionJaw(8 + open);
  lionBrow();
  // 两只手举着狮头
  for (const f of [-1, 1]) {
    line(GOLD, 6.5, 12 * f, 13, 24 * f, 9 + open * 0.6, 25 * f, 2 + open * 0.6);
    circ(25 * f, 1 + open * 0.6, 3.8, '#f7cfa8');
  }
};
SP.lion2 = [-3, 3].map(k => sprite(94, 122, () => lionArt(k)));

// ---------- 场上的贴图，用到才画 ----------
const lionTexs: Record<string, ZdTex> = {};
const LION_ART: Record<string, () => ZdTex> = {
  glow: () =>
    zdPaper(200, 200, 0.6, 0, () => {
      const q = g.createRadialGradient(0, 0, 4, 0, 0, 98);
      q.addColorStop(0, '#ffe27a');
      q.addColorStop(0.55, '#ffc43e99');
      q.addColorStop(1, '#ffb02e00');
      circ(0, 0, 98, q);
    }),
  // 狮被的一节：横着是走向
  quilt: () =>
    zdPaper(46, 58, 2, 1, () => {
      // 一层压一层，露出来的是朝后（左）的半圈，所以花样都画在左边
      for (let i = -4; i < 5; i++) {
        const a = Math.PI + i * 0.36;
        circ(Math.cos(a) * 16.5, Math.sin(a) * 21.5, 4.4, Math.abs(i) > 2 ? LIONC.cream : i % 2 ? GOLD : LIONC.pale);
      }
      ell(0, 0, 17, 22, LIONC.deep);
      ell(1.2, 0, 16.4, 20.6, GOLD);
      for (const y of [-12, 12]) {
        circ(-7.4, y, 3.4, LIONC.pale);
        circ(-6.2, y, 2, LIONC.deep);
      }
      // 背脊上一排红绒球
      circ(-10.5, 0, 5, RED);
      circ(-11.6, -1.4, 1.7, '#ff8a6a');
    }),
  tail: () =>
    zdPaper(46, 40, 2, 2, () => {
      // 尖朝左，接在最后
      poly(LIONC.fire, 12, -8, -2, -18, -4, -10, -20, -12, -11, -3, -22, 2, -10, 5, -16, 14, -2, 11, 2, 18, 12, 8);
      poly(LIONC.pale, 12, -5, 0, -11, -2, -5, -12, -6, -6, 0, -12, 4, -3, 5, 0, 11, 12, 5);
      ell(12, 0, 7, 11, RED);
    }),
  // 落地的裂纹：半径 100
  crack: () =>
    zdPaper(216, 216, 1.2, 0, () => {
      // 地面震出的碎光：离开圆心一点，一长一短
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.2,
          at = (r: number, d: number) => [Math.cos(a + d) * r, Math.sin(a + d) * r],
          end = i % 2 ? 62 : 98,
          shard = (c: string, k: number) =>
            poly(
              c,
              ...at(34 + 6 * (1 - k), 0),
              ...at(48, -0.13 * k),
              ...at(end - 8 * (1 - k), 0.03),
              ...at(50, 0.13 * k),
            );
        shard('#c25a12', 1.3);
        shard(i % 2 ? '#ff8a2e' : GOLD, 0.95);
        shard('#fff6d0', 0.4);
        if (i % 2 === 0) continue;
        // 短的那道外头接一朵剪纸云
        const b = a,
          x = Math.cos(b) * 80,
          y = Math.sin(b) * 80;
        g.save();
        g.translate(x, y);
        g.rotate(b + Math.PI / 2);
        line('#ffd35e', 8, -13, 8, 13, 8);
        const red = i % 4 === 1 ? RED : '#e8352a';
        swirl(red, 4.2, -8, 0, 7, -1);
        swirl(red, 4.2, 8, 0, 7, 1);
        line(red, 4.2, -14, 8, 14, 8);
        g.restore();
      }
      arc('#ffd35e', 4, 0, 0, 104, 0, TAU);
    }),
  up: () =>
    zdPaper(94, 98, 3, 1.5, () => {
      g.translate(0, 18);
      lionRuff();
      ell(0, -5, 22, 10, '#7a0f18');
      lionBrow();
      for (const f of [-1, 1]) poly('#fff', 8 * f, -8, 15 * f, -8, 11 * f, 2);
    }),
  low: () =>
    zdPaper(56, 34, 3, 1.5, () => {
      for (const f of [-1, 1]) poly('#fff', 12 * f, 0, 18 * f, -4, 16 * f, -12);
      lionJaw(0);
    }),
};
const lionTex = (k: string) => (lionTexs[k] ??= LION_ART[k]());

// 狮被的位置只为了好看，记在画面这边；换场、换局时主角跳走了就重新排
const LION_GAP = 14;
let lionTrail: { x: number; y: number }[] = [];
function lionFollow(sz: number) {
  const a = { x: P.x - (P.face || 1) * 5 * sz, y: P.y + 13 * sz },
    h = lionTrail[0];
  if (!h || Math.hypot(h.x - a.x, h.y - a.y) > 160)
    lionTrail = Array.from({ length: 6 }, (_, i) => ({ x: a.x - (P.face || 1) * LION_GAP * (i + 1), y: a.y }));
  let q = a;
  lionTrail.forEach((s, i) => {
    const gap = (i ? LION_GAP : 15) * sz,
      dx = s.x - q.x,
      dy = s.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > gap) {
      s.x = q.x + (dx / m) * gap;
      s.y = q.y + (dy / m) * gap;
    }
    q = s;
  });
  return a;
}
export function lionGround(m: Morph, sz: number) {
  const since = T - m.at,
    boot = since < 0.9 && !calm ? 1 + (0.9 - since) * 1.2 : 1;
  if (qualNow() < 2) {
    g.globalAlpha = 0.5 + (calm ? 0 : 0.1 * Math.sin(T * 4));
    zdPut(lionTex('glow'), P.x, P.y + 20 * sz, 0.74 * sz * boot, 0, 1, 0.42 * sz * boot);
    g.globalAlpha = 1;
  }
  for (const o of m.o.land || []) {
    const q = o.t / LIONM.pounce.sec;
    g.globalAlpha = 0.85 * clamp((1 - q) * 1.6, 0, 1);
    zdPut(
      lionTex('crack'),
      o.x,
      o.y + 12,
      (LIONM.pounce.r / 104) * (calm ? 1 : 1 - 0.6 * (1 - Math.min(1, q * 5)) ** 2),
    );
    g.globalAlpha = 1;
  }
  const a = lionFollow(sz),
    L = lionTrail,
    go = P.walk > 0 && !calm,
    at = (i: number) => {
      const s = L[i],
        q = L[i - 1] || a,
        r = Math.atan2(q.y - s.y, q.x - s.x),
        w = go ? Math.sin(T * 9 - i * 0.9) * (1 + i * 0.5) : 0;
      return [s.x - Math.sin(r) * w, s.y + Math.cos(r) * w, r];
    };
  // 后面那位搭档只露两只脚
  const [bx, by] = at(4),
    st = go ? Math.sin(P.walk * 28) * 3 : 0;
  ell(bx, by + 21 * sz, 14 * sz, 4 * sz, '#0f4f4988');
  for (const f of [-1, 1]) {
    line(GOLD, 8 * sz, bx + 5 * f * sz, by + 6 * sz, bx + 6 * f * sz, by + (15 + st * f * 0.6) * sz);
    ell(bx + 6 * f * sz, by + (18 + st * f * 0.6) * sz, 6 * sz, 3.4 * sz, RED);
  }
  const [tx, ty, tr] = at(5);
  zdPut(lionTex('tail'), tx, ty, 1.05 * sz, tr);
  for (let i = 4; i >= 0; i--) {
    const [x, y, r] = at(i);
    zdPut(lionTex('quilt'), x, y, (1 - i * 0.055) * sz, r);
  }
}
export function lionTop(m: Morph, sz: number) {
  const o = m.o;
  if (o.mane) {
    // 甩出去的金鬃：一缕追一缕
    const c = LIONM.mane,
      q = clamp(o.mane.t / c.sec, 0, 1),
      go = calm ? 1 : 1 - (1 - q) ** 2,
      a0 = o.mane.a - (o.mane.d * c.arc) / 2;
    for (let i = 0; i < 9; i++) {
      const f = go - i * 0.075;
      if (f < 0) continue;
      const a = a0 + o.mane.d * c.arc * f,
        r = c.r * (1 - 0.05 * (i % 3)),
        lag = o.mane.d * 0.22;
      g.globalAlpha = (1 - q * q) * (0.8 - i * 0.06);
      line(
        [LIONC.pale, GOLD, LIONC.fire][i % 3],
        12 - i * 0.8,
        P.x + Math.cos(a - lag * 2) * r * 0.45,
        P.y + Math.sin(a - lag * 2) * r * 0.45,
        P.x + Math.cos(a - lag * 0.7) * r * 0.75,
        P.y + Math.sin(a - lag * 0.7) * r * 0.75,
        P.x + Math.cos(a) * r,
        P.y + Math.sin(a) * r,
      );
    }
    g.globalAlpha = 1;
  }
  for (const b of o.land || []) {
    // 大狮头虚影：张着嘴扑下来，咬合，散掉
    const t = b.t / 0.55;
    if (t >= 1) continue;
    const bite = calm ? 1 : clamp(t / 0.4, 0, 1) ** 2,
      k = 2.5 * (calm ? 1 : 1.25 - 0.25 * bite),
      y = b.y - 34 - (1 - bite) * 26;
    g.globalAlpha = 0.28 * clamp((1 - t) * 2.2, 0, 1);
    zdPut(lionTex('low'), b.x, y + (28 + (1 - bite) * 24) * k * 0.9, k, 0, b.f);
    zdPut(lionTex('up'), b.x, y - (1 - bite) * 14, k, 0, b.f);
    g.globalAlpha = 1;
  }
  if (calm || qualNow() >= 2 || P.dash > 0) return;
  // 鬃毛边上飘几点金光
  for (let i = 0; i < 5; i++) {
    const f = (T * 0.7 + i * 0.37) % 1,
      a = i * 2.4 + Math.floor(T * 0.7 + i * 0.37),
      s = 4.4 * Math.sin(f * Math.PI) * sz,
      x = P.x + Math.cos(a) * 42 * sz,
      y = P.y + (-14 + Math.sin(a) * 30 - f * 16) * sz;
    poly('#fff0a8', x - s, y, x, y - s * 1.7, x + s, y, x, y + s * 1.7);
  }
}
