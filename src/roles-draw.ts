// 舞龙姑娘的龙、厨子的灶具、小年兽的跟班：场上、元宵巡游和合影贺卡里的画法。只读状态，不影响玩法。
import { W, P, T } from './state';
import { TAU, clamp } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, line, arc, poly, put } from './gfx';
import { SP } from './sprites';
import { drgPaper } from './sprites-roles';
import { artDragonHead, artDragonSeg, artDragonTail } from './sprites-zodiac';
import { zdPaper, zdPut, type ZdTex } from './zodiac-draw';
import { DRG, CHEF, CUB } from './roles-data';
import { dragonHung } from './dragon';
import { ladleR } from './chef';
import { heroKey } from './roles';
import { rigMoodSp } from './hero-rig';
import { morphGround, morphTop } from './morph-draw';
import { calm } from './dom';
import { qualNow } from './quality-ui';

// ---------- 龙 ----------
const drgTexs: Record<string, ZdTex> = {};
const DRG_ART: Record<string, () => ZdTex> = {
  head: () => zdPaper(278, 214, 1, 6, artDragonHead),
  seg0: () => zdPaper(84, 104, 0.9, 4, () => artDragonSeg()),
  seg1: () => zdPaper(84, 104, 0.9, 4, () => artDragonSeg(true)),
  tail: () => zdPaper(210, 96, 0.9, 4, () => artDragonTail()),
  fish: () => zdPaper(36, 26, 5, 1, SP.ing_fish.fn), // 年年有余那条大鱼
};
const drgTex = (k: string) => (drgTexs[k] ??= DRG_ART[k]());
// 青龙三样：龙头、身节、龙尾，都朝右画
const drgGreen = (s: any): ZdTex => ({ c: s.n, w: s.w, h: s.h });
const drgWave = (i: number) => (calm ? 0 : Math.sin(T * 8 - i * 0.7) * 3);
// 贴着走向转，背鳍一直朝上
const drgPut = (t: ZdTex, x: number, y: number, k: number, r: number) => {
  const up = Math.cos(r) < 0 ? -1 : 1;
  zdPut(t, x, y, k, r + (up < 0 ? Math.PI : 0), up);
};
function dragonChain(
  L: { x: number; y: number; born?: number }[],
  head: { x: number; y: number },
  sz: number,
  gold: any,
) {
  const n = L.length,
    narrow = W < 700; // 手机：后半截收细一点、淡一点
  for (let i = n - 1; i >= 0; i--) {
    const s = L[i],
      q = L[i - 1] || head,
      f = i / Math.max(8, n - 1),
      pop = s.born && T - s.born < 0.5 ? 1 + Math.sin(((T - s.born) / 0.5) * Math.PI) * 0.7 : 1,
      r = Math.atan2(q.y - s.y, q.x - s.x),
      y = s.y + 6 + drgWave(i),
      k = (1.05 - 0.4 * f) * sz * pop * (narrow && i >= DRG.start ? 0.86 : 1);
    if (narrow && i >= DRG.start) g.globalAlpha = 0.86;
    if (gold) {
      if (i === n - 1) drgPut(drgTex('tail'), s.x, y, k * 0.52, r);
      else drgPut(drgTex('seg' + (i % 4 === 3 ? 1 : 0)), s.x, y, k * 0.5, r);
    } else if (i > 1) drgPut(drgGreen(i === n - 1 ? SP.dgTail : SP.scale), s.x, y, k, r);
    // 青龙的头画在第二节、朝着姑娘：第一节整个被人挡着，头放那儿看不见（只挪画面，碰撞照旧）
    else if (i === 1) drgPut(drgGreen(SP.dgHead), s.x, y - 5 * sz, k * 1.12, r);
    g.globalAlpha = 1;
  }
}
export function dragonBody(sz: number) {
  const d = P.drg;
  if (!d) {
    return;
  }
  // 翻滚留下的纸龙
  for (const o of d.paper) {
    const a = clamp((DRG.paper.sec - o.t) * 2, 0, 1);
    g.globalAlpha = 0.9 * a;
    const at = (j: number) => {
      // 一条扭着的纸龙：两点之间补一节，左右摆一摆
      const p = o.p[Math.floor(j / 2)],
        q = o.p[Math.min(o.p.length - 1, Math.ceil(j / 2))],
        l = o.p.at(-1),
        r = Math.atan2(l[1] - o.p[0][1], l[0] - o.p[0][0]) || 0,
        w = Math.sin(j * 0.85 - (calm ? 0 : T * 7)) * 7;
      return [(p[0] + q[0]) / 2 - Math.sin(r) * w, (p[1] + q[1]) / 2 + Math.cos(r) * w, r];
    };
    const n = (o.p.length - 1) * 2;
    for (let j = 0; j < n; j++) {
      const [x, y, r] = at(j);
      if (j) put(drgPaper, x, y, 0.72 + (0.4 * j) / n, 1, r);
      else drgPut(drgTex('tail'), x, y, 0.3, r);
    }
    const [x, y, r] = at(n);
    drgPut(drgTex('head'), x, y, 0.26, r);
    g.globalAlpha = 1;
  }
  if (d.whip?.r) {
    // 甩出去的那道弧
    const w = d.whip,
      q = clamp(w.t / DRG.whip.sec, 0, 1),
      a1 = w.turn - w.d * (Math.min(4.2, P.seg.length * 0.17) + 0.25),
      a0 = a1 - w.d * 1.9; // 跟在龙尾后面
    g.globalAlpha = 0.55 * (1 - q * 0.7);
    g.strokeStyle = d.gold ? '#ffe08a' : '#a8f0d8';
    g.lineCap = 'round';
    for (const [f, lw] of [
      [0.98, 20],
      [0.86, 9],
    ]) {
      g.lineWidth = lw * (1 - q * 0.6);
      g.beginPath();
      g.arc(P.x, P.y, w.r * f, a0, a1, w.d < 0);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  dragonChain(P.seg, P, sz, d.gold);
  // 挂在身上的武器：灯笼有自己的画法，其余挑一面小旗
  dragonHung().forEach((k, j) => {
    const s = P.seg[DRG.arm.at[j]],
      y = s.y - 13 + drgWave(DRG.arm.at[j]);
    circ(s.x, y, 13, d.gold ? '#ffe08a' : PAPER);
    arc(RED, 2, s.x, y, 13, 0, TAU);
    put(SP[k], s.x, y, 0.55);
  });
  if (d.gold) {
    // 踩着龙头：头在脚下，朝着走的方向
    const f = P.face || 1,
      y = P.y + 27 * sz + drgWave(0) * 0.6,
      boot = T - d.goldT < 0.9 ? 1 + (0.9 - (T - d.goldT)) * 1.1 : 1;
    if (qualNow() < 2) {
      g.globalAlpha = 0.28 + (calm ? 0 : 0.07 * Math.sin(T * 5));
      circ(P.x, P.y, 58 * sz * boot, '#ffd35e');
      g.globalAlpha = 1;
    }
    zdPut(drgTex('head'), P.x + f * 14 * sz, y, 0.43 * sz * boot, 0, f);
  }
}

// ---------- 厨子 ----------
const chefFlame = (x: number, y: number, r: number, i: number) => {
  const h = r * (1.5 + (calm ? 0 : 0.4 * Math.sin(T * 17 + i * 2)));
  poly('#ff7a2e', x - r * 0.7, y, x + (i % 2 ? 2 : -2), y - h, x + r * 0.7, y);
  poly('#ffdf5e', x - r * 0.35, y, x, y - h * 0.55, x + r * 0.35, y);
};
function chefGround() {
  const c = P.chef;
  for (const q of c.list) {
    if (q.t > CHEF.life - 3 && Math.sin(q.t * 14) > 0.3) continue;
    const y = q.y + (calm ? 0 : Math.sin(T * 4 + q.x) * 3);
    g.globalAlpha = 0.45;
    circ(q.x, y, 19, '#fff3da');
    g.globalAlpha = 1;
    put(SP['ing_' + q.k], q.x, y, 1);
  }
  const w = c.wok;
  if (!w) return;
  const since = T - (w.toss ?? -9);
  if (since < 0.4) {
    g.globalAlpha = (1 - since / 0.4) * 0.5;
    circ(w.x, w.y, CHEF.wok.r * (0.5 + since * 1.25), '#ff9a3e');
    g.globalAlpha = 1 - since / 0.4;
    arc('#ffe08a', 7, w.x, w.y, CHEF.wok.r * (0.5 + since * 1.25), 0, TAU);
    g.globalAlpha = 1;
  }
}
function chefTop() {
  const c = P.chef,
    w = c.wok;
  if (w) {
    const pop = Math.min(1, w.t * 7),
      since = T - (w.toss ?? -9),
      up = since < 0.42 ? Math.sin((since / 0.42) * Math.PI) : 0;
    ell(w.x, w.y + 27, 30, 8, '#0f4f4988');
    for (let i = -1; i < 2; i++) chefFlame(w.x + i * 13, w.y + 10, 9, i + 1);
    put(SP.wok, w.x, w.y - up * 6, pop, 1, up * -0.18);
    w.got.forEach((k, i) => {
      const a = (i / w.got.length) * TAU + w.t * 5;
      put(
        SP['ing_' + k],
        w.x + Math.cos(a) * 14,
        w.y - 14 - up * (34 + (i % 3) * 13) + Math.sin(a) * 3,
        0.62,
        1,
        up * 5 + i,
      );
    });
  }
  const l = c.ladle;
  if (l.t < 0.26) {
    const q = l.t / 0.26,
      r = ladleR(),
      d = l.n % 2 ? 1 : -1,
      a0 = l.a - (d * CHEF.ladle.arc) / 2,
      a = a0 + d * CHEF.ladle.arc * (1 - (1 - q) ** 2),
      hot = c.hot > 0;
    g.lineCap = 'round';
    for (const [f, lw, col] of [
      [0.82, 26, hot ? '#ff6a2e' : '#ffe9c0'],
      [0.86, 11, hot ? '#ffdf5e' : '#fff'],
    ] as [number, number, string][]) {
      g.globalAlpha = (1 - q) * 0.75;
      g.strokeStyle = col;
      g.lineWidth = lw * (1 - q * 0.5);
      g.beginPath();
      g.arc(P.x, P.y, r * f, a0, a, d < 0);
      g.stroke();
    }
    g.globalAlpha = 1;
    put(SP.ladle, P.x + Math.cos(a) * r * 0.62, P.y + Math.sin(a) * r * 0.62, 1.45, 1, a);
    if (hot && qualNow() < 2)
      for (let i = 0; i < 4; i++) {
        const b = a0 + (a - a0) * (i / 3);
        chefFlame(P.x + Math.cos(b) * r * 0.86, P.y + Math.sin(b) * r * 0.86 + 8, 11 * (1 - q * 0.5), i);
      }
  }
  if (c.fish) {
    // 一条大鲤鱼从身边跃过去
    const f = c.fish,
      q = clamp(f.t / 0.75, 0, 1),
      a = Math.PI * (1.05 + q * 0.9);
    g.globalAlpha = clamp((1 - q) * 4, 0, 1);
    zdPut(drgTex('fish'), f.x + f.d * Math.cos(a) * 165, f.y + 40 + Math.sin(a) * 150, 5, f.d * (q - 0.5) * 2.1, -f.d);
    for (let i = 0; i < 8; i++) {
      const b = Math.PI * (1.1 + (i / 7) * 0.8);
      circ(f.x + Math.cos(b) * 210 * q, f.y + 50 + Math.sin(b) * 90 * Math.sin(q * 3), 6 * (1 - q) + 2, '#8fd8f0');
    }
    g.globalAlpha = 1;
  }
  for (const b of c.dump) if (b.t >= 0) put(SP.dumpling, b.x, b.y, 0.95, 1, b.a);
  if (c.out) {
    const q = clamp(c.out.t / 0.5, 0, 1);
    put(
      SP['dish_' + c.out.k],
      c.out.x + (P.x - c.out.x) * q * q,
      c.out.y - Math.sin(q * Math.PI) * 60 + (P.y - 46 - c.out.y) * q,
      1.35,
    );
  }
}
// 血条下面的一小盘：手里攒了几样食材
function chefTray(sz: number) {
  const c = P.chef,
    n = CHEF.need,
    y = P.y + 38 * sz + 26,
    pop = T - (c.popT ?? -9) < 0.18 ? 1.25 : 1;
  rect('#fff3dae6', P.x - n * 9 - 3, y - 9, n * 18 + 6, 19, 9);
  for (let i = 0; i < n; i++) {
    const x = P.x + (i - (n - 1) / 2) * 18;
    if (c.got[i]) put(SP['ing_' + c.got[i]], x, y, 0.56 * (i === c.got.length - 1 ? pop : 1));
    else circ(x, y, 3, '#d9b98a');
  }
}

// ---------- 小年兽 ----------
function cubBuddy(x: number, y: number, t: number, f: number, k = 1, rot = 0) {
  put(SP.nian, x, y - (calm ? 0 : Math.abs(Math.sin(t * 9)) * 4), k, f, rot);
  // 跟班都系一条绿围脖
  if (!rot) {
    const by = y - (calm ? 0 : Math.abs(Math.sin(t * 9)) * 4);
    rect('#2f9e8f', x - 9 * k, by + 11 * k, 18 * k, 4 * k, 2);
    circ(x, by + 14 * k, 2.2 * k, GOLD);
  }
}
function cubGround() {
  for (const f of P.cub.f) {
    ell(f.x, f.y + 17, 13, 5, '#0f4f4988');
    cubBuddy(f.x, f.y, f.t, f.face);
  }
  for (const o of P.cub.come) {
    ell(o.x, o.y + 17, 13, 5, '#0f4f4988');
    cubBuddy(o.x, o.y, o.t < CUB.awe ? 0 : o.t, o.face);
    if (o.t < CUB.awe) cubAsk(o.x, o.y - 26);
  }
}
function cubBubble(s: string, x: number, y: number) {
  g.font = '700 15px system-ui,"Microsoft YaHei",sans-serif';
  const w = s.length * 15 + 22;
  g.fillStyle = PAPER;
  g.strokeStyle = '#7d4ea3';
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(x - w / 2, y - 30, w, 30, 13);
  g.fill();
  g.stroke();
  poly(PAPER, x - 7, y - 2, x + 7, y - 2, x, y + 9);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y - 14);
  g.textBaseline = 'alphabetic';
}
function cubTop() {
  const c = P.cub;
  for (const b of c.shot) {
    const a = Math.atan2(b.vy, b.vx);
    g.globalAlpha = 0.5;
    line('#d9b8ff', 14, b.x - Math.cos(a) * 46, b.y - Math.sin(a) * 46, b.x, b.y);
    g.globalAlpha = 1;
    cubBuddy(b.x, b.y, 0, b.vx < 0 ? -1 : 1, 1.25, b.t * 17 * (b.vx < 0 ? -1 : 1));
  }
  const o = c.elder;
  if (o?.s && T - o.at < 2.4) cubBubble(o.s, o.b.x, o.b.y - o.b.r - 44);
}
// 发愣的小年兽妖怪头上冒个问号
function cubAsk(x: number, y: number) {
  g.font = '800 20px system-ui,sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = INK;
  g.strokeText('?', x, y);
  g.fillStyle = '#ffdf5e';
  g.fillText('?', x, y);
}

// ---------- 由 draw() 调用 ----------
export function roleGround(sz: number, busy: boolean) {
  if (P.drg) dragonBody(sz);
  if (busy) return;
  if (P.chef) chefGround();
  if (P.cub) cubGround();
  morphGround(sz);
}
export function roleTop(sz: number, busy: boolean) {
  if (busy) return;
  if (P.chef) {
    chefTop();
    if (!(P.winT > 0)) chefTray(sz);
  }
  if (P.cub) cubTop();
  morphTop(sz);
}

// ---------- 元宵巡游：龙身和跟班也跟着逛 ----------
export function lfRoleTail(s) {
  if (!P.drg && !P.cub) return;
  const n = P.drg ? Math.min(P.seg.length, 14) : 3,
    gap = P.drg ? 24 : 34,
    L: any[] = (s.tail ??= Array.from({ length: n }, (_, i) => ({ x: s.x - (i + 1) * gap * s.face, y: s.y + 12 })));
  let q = { x: s.x - (P.cub ? s.face * 14 : 0), y: s.y + 14 };
  for (const o of L) {
    const dx = o.x - q.x,
      dy = o.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > gap) {
      o.x = q.x + (dx / m) * gap;
      o.y = q.y + (dy / m) * gap;
    }
    q = o;
  }
  if (P.drg) dragonChain(L, s, 1.2, P.drg.gold);
  else L.forEach((o, i) => cubBuddy(o.x, o.y + 8, s.walk ? s.t + i : 0, s.face, 1.1));
}
// ---------- 合影贺卡：按大尺寸重画 ----------
type KsPut = (s: any, x: number, y: number, h: number, flip?: number, rot?: number) => void;
export function ksRole(put2: KsPut, front: boolean) {
  if (P.drg && !front) {
    // 龙身从背后绕半圈
    const n = Math.min(P.seg.length, 16),
      gold = P.drg.gold,
      seg = { fn: () => artDragonSeg(), w: 90, h: 110, edge: 4 },
      red = { fn: () => artDragonSeg(true), w: 90, h: 110, edge: 4 };
    for (let i = n - 1; i >= 0; i--) {
      const a = 0.42 + (i / n) * 4.4 * (n / 16),
        r = 175 + i * 3,
        x = 540 + Math.cos(a) * r,
        y = 770 + Math.sin(a) * r * 0.62;
      if (gold) put2(i % 4 === 3 ? red : seg, x, y, 104 - i * 2.4, 1, a - Math.PI / 2);
      else {
        const s = i ? (i === n - 1 ? SP.dgTail : SP.scale) : SP.dgHead,
          r = a - Math.PI / 2; // 朝着龙头那一侧
        put2(s, x, y, (i ? 78 : 112) - i * 1.6, Math.cos(r) < 0 ? -1 : 1, Math.cos(r) < 0 ? r + Math.PI : r);
      }
    }
  }
  if (!front) return;
  if (P.cub) [380, 700, 304].forEach((x, i) => put2(SP.nian, x, 850 + (i % 2) * 12, 92, i === 1 ? -1 : 1));
  if (P.chef) {
    put2(SP.wok, 384, 850, 128);
    put2(SP.dish_fish, 700, 862, 84);
  }
}
export const ksHeroSp = () => {
  // 赢了笑着照相，输了是没血的脸
  const k = heroKey(),
    base = SP[k]?.[0];
  return (base && rigMoodSp(k, base, P.won || P.winT > 0 ? 'happy' : 'low')) || base;
};
