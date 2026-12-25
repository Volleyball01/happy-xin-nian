// 江南水乡：河网、桥、灯船的规则，数值在 map-water-data.ts。河和桥都是按坐标算出来的，不存、不用随机数，往哪边走都有。绘制在 map-water-draw.ts。
import { W, H, P, B, FX, T } from './state';
import { clamp, hash } from './util';
import { note, say, near, spark } from './stats';
import { boom, lvD } from './combat';
import { ac, tone, sfx } from './audio';
import { WT } from './map-water-data';
import { MAPC, mapDirty, mapSeen, mapWetAgain } from './map';
import type { MapDef } from './map';
import { wtGround, wtGlow, wtTop, wtLights, wtNoLamp, wtRow } from './map-water-draw';

export type Bridge = { v: boolean; x: number; y: number; id: number };
const fold = (q: number) => q * q * (3 - 2 * q);

// ---------- 河 ----------
// 横河：每隔半块地宽一个节点，节点上放桥，节点之间平滑过渡，所以桥那一段总是平直的
const HX = WT.px / 2;
const nodeY = (j: number, k: number) => (j + 0.5) * WT.py + (hash(k * 3 + 11, j * 7 + 5) - 0.5) * WT.bend;
let slope = 0;
export function wtRiverY(j: number, x: number) {
  const q = x / HX - 0.5,
    k = Math.floor(q),
    t = q - k,
    a = nodeY(j, k),
    b = nodeY(j, k + 1);
  slope = ((b - a) * 6 * t * (1 - t)) / HX;
  return a + (b - a) * fold(t);
}
// 竖河：接在上下两条横河之间，一行行错开，像砌砖
const canalOff = (r: number) => (r & 1 ? 0.5 : 0);
const canalN = (r: number, i: number, n: number) =>
  (i + 0.5 + canalOff(r)) * WT.px + (n ? (hash(i * 5 + n * 17, r * 3 + 29) - 0.5) * WT.bend : 0);
export function wtCanalX(r: number, i: number, y: number) {
  const q = clamp((y - r * WT.py) / (WT.py / 2), -1, 1),
    a = canalN(r, i, 0),
    b = canalN(r, i, q < 0 ? 1 : 2);
  slope = ((b - a) * 6 * Math.abs(q) * (1 - Math.abs(q)) * Math.sign(q)) / (WT.py / 2);
  return a + (b - a) * fold(Math.abs(q));
}
// 点在哪条横河旁边、哪一行、哪条竖河旁边
export function wtAt(x: number, y: number) {
  const j = Math.floor(y / WT.py),
    ry = wtRiverY(j, x),
    r = y < ry ? j : j + 1;
  return { j, ry, r, i: Math.floor(x / WT.px - canalOff(r)) };
}

// ---------- 桥 ----------
const bid = (v: number, a: number, b: number) => ((a + 5000) * 10000 + b + 5000) * 2 + v;
const broken = (id: number) => P.wt.brk.has(id);
export const wtBridgeH = (j: number, k: number): Bridge => ({
  v: false,
  x: (k + 0.5) * HX,
  y: nodeY(j, k),
  id: bid(0, j, k),
});
export const wtBridgeV = (r: number, i: number): Bridge => ({
  v: true,
  x: canalN(r, i, 0),
  y: r * WT.py,
  id: bid(1, r, i),
});
// 某一块地四周的六座桥：上下各两座，左右各一座
export function wtRound(r: number, i: number): Bridge[] {
  const k = Math.floor(((i + 1 + canalOff(r)) * WT.px) / HX - 0.5); // 地中心左边的那座
  return [
    wtBridgeH(r - 1, k),
    wtBridgeH(r - 1, k + 1),
    wtBridgeH(r, k),
    wtBridgeH(r, k + 1),
    wtBridgeV(r, i),
    wtBridgeV(r, i + 1),
  ];
}
// 这块地的编号：第 r 行、左边那条竖河是 i
export function wtLand(x: number, y: number): [number, number] {
  const { r, i } = wtAt(x, y);
  return [r, x < wtCanalX(r, i, y) ? i - 1 : i];
}
const bridgeIn = (b: Bridge, x: number, y: number) =>
  b.v
    ? Math.max(Math.abs(y - b.y) - WT.bw, Math.abs(x - b.x) - WT.bl)
    : Math.max(Math.abs(x - b.x) - WT.bw, Math.abs(y - b.y) - WT.bl);

// 离走不过去的地方多远；桥面算能走的地
export function wtSd(x: number, y: number) {
  const j = Math.floor(y / WT.py),
    ry = wtRiverY(j, x),
    a = Math.abs(y - ry) / Math.sqrt(1 + slope * slope) - WT.hw;
  let s = a;
  if (a < WT.bl) {
    const k = Math.floor(x / HX),
      id = bid(0, j, k);
    if (!broken(id)) {
      const q = -(Math.abs(x - (k + 0.5) * HX) - WT.bw);
      if (q > a) s = q;
    }
  }
  const r = y < ry ? j : j + 1,
    i = Math.floor(x / WT.px - canalOff(r));
  let c = Math.abs(x - wtCanalX(r, i, y)) / Math.sqrt(1 + slope * slope) - WT.hw;
  if (c < WT.bl && !broken(bid(1, r, i))) c = Math.max(c, WT.bw - Math.abs(y - r * WT.py));
  return Math.min(s, c);
}
// 只问是不是水面（桥底下也算）
export function wtWater(x: number, y: number) {
  const { j, ry, r, i } = wtAt(x, y);
  wtRiverY(j, x);
  const a = Math.abs(y - ry) / Math.sqrt(1 + slope * slope),
    c = Math.abs(x - wtCanalX(r, i, y)) / Math.sqrt(1 + slope * slope);
  return Math.min(a, c) - WT.hw;
}
// 脚下或旁边最近的桥
export function wtNear(x: number, y: number): Bridge {
  const { j, ry, r, i } = wtAt(x, y);
  return Math.abs(y - ry) < Math.abs(x - wtCanalX(r, i, y)) ? wtBridgeH(j, Math.floor(x / HX)) : wtBridgeV(r, i);
}
function wtEdgeAt(x: number, y: number): [number, number] | null {
  const b = wtNear(x, y);
  if (broken(b.id)) return null;
  const d = b.v ? b.y - y : b.x - x,
    o = Math.abs(d) - WT.bw;
  if (o < -MAPC.pad || o > 90) return null;
  return b.v ? [0, Math.sign(d)] : [Math.sign(d), 0];
}

// ---------- 开局和每帧 ----------
export type Boat = { x: number; j: number; y: number; d: number; t: number; fuse: number; s: number };
function wtStart() {
  P.wt = {
    brk: new Map<number, { b: Bridge; at: number }>(), // 塌了的桥，和哪一刻架好
    boats: [] as Boat[],
    next: 2.5,
    n: 0,
    fx: [] as any[], // 水花、塌桥的木头石块、漂在水上的灯
    kills: 0,
    booms: 0,
    tip: 0,
  };
}
export const wtFx = (k: string, x: number, y: number, l: number, o = {}) => {
  if (P.wt.fx.length < 90) P.wt.fx.push({ k, x, y, t: 0, l, s: ++P.wt.n, ...o });
};
export function wtSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime,
    L = (wtSfx as any).at || ((wtSfx as any).at = {});
  if (t - (L[k] ?? -9) < 0.09) return;
  L[k] = t;
  if (k === 'plop') {
    tone(420, t, 0.13, 0.12, 'sine', 90);
    tone(900, t + 0.07, 0.1, 0.035, 'sine', 380);
    tone(1300, t + 0.13, 0.08, 0.02, 'sine', 620);
  }
  if (k === 'wade') tone(210, t, 0.2, 0.07, 'sine', 70);
  if (k === 'crash') {
    tone(120, t, 0.6, 0.24, 'sawtooth', 30);
    tone(300, t + 0.05, 0.25, 0.1, 'square', 60);
  }
  if (k === 'mend')
    [67, 72, 79].forEach((n, i) => tone(440 * 2 ** ((n - 69) / 12), t + i * 0.08, 0.3, 0.06, 'triangle'));
}
function splash(x: number, y: number, big: number) {
  wtFx('splash', x, y, 0.45 + 0.3 * Math.min(1, big), { big });
  if (big >= 0.4) wtSfx(big > 1.2 ? 'wade' : 'plop');
}

// Boss 直接蹚水，踩到桥就塌；桥连着的两块地都还剩别的桥才塌
export function wtCanBreak(b: Bridge) {
  if (broken(b.id)) return false;
  const e = WT.hw + 30,
    A = b.v ? wtLand(b.x - e, b.y) : wtLand(b.x, b.y - e),
    C = b.v ? wtLand(b.x + e, b.y) : wtLand(b.x, b.y + e);
  return [A, C].every(([r, i]) => wtRound(r, i).some(o => o.id !== b.id && !broken(o.id)));
}
export function wtBreak(b: Bridge) {
  P.wt.brk.set(b.id, { b, at: T + WT.mend });
  wtFx('crash', b.x, b.y, 1.3, { v: b.v });
  for (const q of [-46, 0, 46]) splash(b.x + (b.v ? 0 : q), b.y + (b.v ? q : 0), 1.3);
  wtSfx('crash');
  P.shake = Math.max(P.shake, 0.4);
  if (mapSeen(b.x, b.y, 60)) say('桥踩塌了！', b.x, b.y - 60, '#ffe08a', 24);
  mapWetAgain(b.x, b.y, 170);
  mapDirty();
}
function wtBoss(b, dt: number) {
  const fy = b.y + b.r * 0.9,
    w = wtWater(b.x, fy);
  if (w > 0) {
    b.wade = 0;
    return;
  }
  if (w < -8) {
    const o = wtNear(b.x, fy);
    if (bridgeIn(o, b.x, fy) < b.r * 0.4 && wtCanBreak(o)) wtBreak(o);
    else if (!broken(o.id) && bridgeIn(o, b.x, fy) < -10) return; // 最后一座桥踩不塌，从桥面上走过去
  }
  if ((b.wade = (b.wade || 0) - dt) <= 0) {
    b.wade = 0.16;
    splash(b.x + b.r * 0.5 * Math.sin(T * 23), fy, 1.7);
  }
}
function wtMend() {
  for (const [id, o] of P.wt.brk)
    if (T >= o.at || o.at > T + WT.mend + 1) {
      P.wt.brk.delete(id);
      mapDirty();
      if (mapSeen(o.b.x, o.b.y, 60)) {
        say('桥架好了', o.b.x, o.b.y - 50, '#c8f4ff', 18);
        spark(o.b.x, o.b.y, 12, ['#ffe9a8', '#dfe8df'], 180);
        wtSfx('mend');
      }
    }
}

// ---------- 灯船 ----------
export const wtBoatY = (b: Boat) => wtRiverY(b.j, b.x) - 4;
function boatAt(j: number, x: number): Boat | null {
  if (P.wt.boats.some(b => b.j === j && Math.abs(b.x - x) < 200)) return null;
  const n = ++P.wt.n,
    old = P.wt.boats.find(b => b.j === j);
  // 同一条河上的船往一个方向漂，免得对撞
  return { x, j, y: wtRiverY(j, x) - 4, d: old ? old.d : hash(n, 5) < 0.5 ? -1 : 1, t: hash(n, 9) * 9, fuse: 0, s: n };
}
// 河还没进画面就先摆好几条；之后少了就从画面外漂进来补
function boatFill(dt: number) {
  const w = P.wt,
    j0 = Math.floor(P.y / WT.py);
  w.next -= dt;
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const off = Math.abs(wtRiverY(j, P.x) - P.y);
    if (off > H / 2 + 260) continue;
    const n = w.boats.filter(b => b.j === j).length;
    if (!n && off > H / 2 + 70) {
      for (let i = 0; i < WT.boats; i++) {
        const b = boatAt(j, P.x + ((i + 0.5) / WT.boats - 0.5) * Math.max(W, 760));
        if (b) w.boats.push(b);
      }
    } else if (n < WT.boats && w.next <= 0) {
      const d = w.boats.find(b => b.j === j)?.d ?? (hash(w.n, 7) < 0.5 ? -1 : 1),
        b = boatAt(j, P.x - d * (W / 2 + 70));
      if (b) {
        b.d = d;
        w.boats.push(b);
        w.next = WT.boatGap;
      }
    }
  }
}
// 玩家的武器碰到没有：子弹、爆炸、雷、锣声、灯笼
// 武器是自动开火的：怪不够多就先不炸，免得白白炸掉
function boatWorth(b) {
  let n = 0;
  near(b.x, b.y, WT.boomR, e => {
    n += e.boss || e.el > 2 ? WT.boatMin : 1;
  });
  return n >= WT.boatMin;
}
function boatHit(b: Boat) {
  const x = b.x,
    y = b.y - 8,
    r = WT.boatR,
    on = (o, q: number) => (o.x - x) ** 2 + (o.y - y) ** 2 < (r + q) ** 2;
  for (const q of B) if (q.t >= 0 && !q.dead && q.k !== 'firework' && on(q, q.r || 6)) return true;
  for (const f of FX) {
    if (f.k === 'boom' && f.c !== '#e8762c' && on(f, f.r * 0.9)) return true; // 橙色的是妖怪炸的
    if (f.k === 'zap' && on(f, f.r)) return true;
    if (f.k === 'gong' && f.now && on(f.o, f.now)) return true;
    if (f.k === 'ult' && on(f, 420)) return true;
  }
  return P.lan.some(l => (l[0] - x) ** 2 + (l[1] - y) ** 2 < (r + 14) ** 2);
}
export function wtBoatBoom(b: Boat) {
  const x = b.x,
    y = b.y - 6,
    was = P.kills;
  boom(x, y, WT.boomR, WT.boomD * lvD(), 'item', true);
  near(x, y, WT.boomR, e => {
    if (e.boss || e.el > 2) return;
    const a = Math.atan2(e.y - y, e.x - x);
    e.kx += Math.cos(a) * WT.boomPush;
    e.ky += Math.sin(a) * WT.boomPush;
  });
  P.wt.booms++;
  P.wt.kills += P.kills - was;
  wtFx('boat', x, y, 1.1);
  for (let i = 0; i < 5; i++) splash(x + (i - 2) * 34, y + 8 + (i % 2) * 14, 1.5);
  spark(x, y - 10, 26, ['#ffd75e', '#ff7a3c', '#ff5a6e', '#fff3da'], 420);
  sfx('evo');
  P.shake = Math.max(P.shake, 0.45);
}
function boatsStep(dt: number) {
  const w = P.wt;
  for (const b of w.boats) {
    b.t += dt;
    b.x += b.d * WT.boatV * dt * (b.fuse ? 0.3 : 1);
    b.y = wtBoatY(b);
    if (b.fuse) {
      if ((b.fuse -= dt) <= 0) {
        b.fuse = -1;
        wtBoatBoom(b);
      }
    } else if (mapSeen(b.x, b.y, -WT.boatIn) && boatWorth(b) && boatHit(b)) {
      b.fuse = WT.fuse;
      sfx('whistle');
      if (!w.tip) {
        w.tip = 1;
        note('灯船点着了！靠近岸边的妖怪要遭殃', 24);
      }
    }
  }
  w.boats = w.boats.filter(b => b.fuse >= 0 && Math.abs(b.x - P.x) < W / 2 + 460 && Math.abs(b.y - P.y) < H / 2 + 500);
  boatFill(dt);
}
function wtStep(dt: number) {
  wtMend();
  boatsStep(dt);
  for (const f of P.wt.fx) f.t += dt;
  P.wt.fx = P.wt.fx.filter(f => f.t < f.l);
}
// 快速体验：直接站到桥边上，马上来一条灯船
export function wtTour() {
  const b = wtBridgeH(0, 0);
  P.x = b.x - 190;
  P.y = b.y - WT.hw - 105;
  P.wt.boats = [{ x: P.x - 150, j: 0, y: 0, d: 1, t: 0, fuse: 0, s: 1 }];
  P.wt.next = WT.boatGap;
  mapDirty();
}
export const waterMap: MapDef = {
  n: '江南水乡',
  sd: wtSd,
  start: wtStart,
  step: wtStep,
  boss: wtBoss,
  splash,
  edgeAt: wtEdgeAt,
  ground: (cx, cy) => wtGround(cx, cy),
  glow: (cx, cy) => wtGlow(cx, cy),
  top: () => wtTop(),
  lights: add => wtLights(add),
  noLamp: (x, y, w) => wtNoLamp(x, y, w),
  row: (y, half) => wtRow(y, half),
};
