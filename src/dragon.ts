// 舞龙接龙：吃东西接一节，武器挂到龙身上，翻滚甩尾、留纸龙，长满又有进化武器就化成金龙。
// 数值在 roles-data.ts，绘制在 roles-draw.ts。不用对局随机数。
import { P, FX, T, W } from './state';
import { TAU, clamp } from './util';
import { GOLD, RED } from './gfx';
import { WP, LANTERN } from './data-gear';
import { DRG } from './roles-data';
import { sfx } from './audio';
import { near, note, say, spark, area, cdr } from './stats';
import { hurt, boom } from './combat';
import { weapons } from './weapons';
import { calm } from './dom';

export type PaperDragon = { p: number[][]; t: number; tk: number; on: boolean };
export function dragonNew() {
  P.seg = Array.from({ length: DRG.start }, (_, i) => ({ x: -24 * i - 24, y: 0 }));
  P.drg = {
    ate: 0, // 已经算过几口
    rolls: 0,
    whip: null as any, // 正在甩尾：t、转向、起始角、打过谁
    loose: 0, // 刚甩完，龙身慢慢归位
    paper: [] as PaperDragon[],
    arm: {} as Record<string, any>, // 挂着的武器各自的冷却
    gold: 0,
    goldT: -9,
  };
}
export function dragonStop() {
  const d = P.drg;
  d.whip = null;
  d.loose = 0;
  d.paper = [];
  d.arm = {};
  d.ate = P.eat || 0;
  d.rolls = P.rolls;
  for (const s of P.seg) s.born = 0;
}
export const dragonMax = () => P.seg.length >= DRG.max;
// 现在挂上了哪几样
export const dragonHung = (): string[] =>
  Object.keys(P.wp)
    .filter(k => DRG.arm.k.includes(k))
    .filter((_, j) => j < DRG.arm.at.length && DRG.arm.at[j] < P.seg.length);
const drgGrow = () => 1 + Math.min(T, DRG.early) / DRG.grow + Math.max(0, T - DRG.early) / DRG.later;
export const whipR = () =>
  DRG.whip.r[0] +
  (DRG.whip.r[1] - DRG.whip.r[0]) * clamp((P.seg.length - DRG.start) / (DRG.max - DRG.start), 0, 1) +
  (P.drg.gold ? DRG.gold.r : 0);

// 一节跟一节地拖着走。剪窗花和跨年演出时也用它
export function dragonFollow(k = 1) {
  let q: any = P;
  for (let i = 0; i < P.seg.length; i++) {
    const s = P.seg[i],
      gap = i < DRG.start ? DRG.gap : DRG.gapBack,
      dx = s.x - q.x,
      dy = s.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > gap) {
      s.x += (q.x + (dx / m) * gap - s.x) * k;
      s.y += (q.y + (dy / m) * gap - s.y) * k;
    }
    q = s;
  }
}
function dragonEat() {
  const d = P.drg,
    n = Math.min((P.eat || 0) - d.ate, DRG.max - P.seg.length);
  d.ate = P.eat || 0;
  if (n <= 0) return;
  const end = P.seg.at(-1) || P;
  for (let i = 0; i < n; i++) P.seg.push({ x: end.x, y: end.y, born: T });
  say(`龙接上一节！${P.seg.length}/${DRG.max}`, P.x, P.y - 82, '#8ff0c8', 18);
  spark(end.x, end.y, 14, [GOLD, '#59c9a5', '#fff'], 200);
  if (dragonMax()) note(Object.keys(P.evo).length ? '龙长满了！' : '龙长满了！再进化一件武器就能化龙', 28);
}
function dragonGold() {
  const d = P.drg;
  d.gold = 1;
  d.goldT = T;
  note('金龙现世！', 40);
  sfx('evo');
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 420, t: 0, l: 0.8, c: GOLD });
  P.glow = { x: P.x, y: P.y, t: T };
  if (!calm) P.shake = Math.max(P.shake, 0.4);
  for (const s of P.seg) spark(s.x, s.y, 4, [GOLD, RED, '#fff'], 240);
}
// 甩尾：龙身绕着主角盘成一圈甩出去
function dragonWhip(dt: number) {
  const d = P.drg,
    w = d.whip,
    c = DRG.whip,
    R = whipR(),
    n = P.seg.length;
  w.t += dt;
  const q = Math.min(1, w.t / c.sec),
    turn = w.a + w.d * TAU * c.turns * (1 - (1 - q) ** 1.7),
    lag = Math.min(4.2, n * 0.17),
    k = 1 - Math.exp(-dt * 26);
  P.seg.forEach((s, i) => {
    const f = n > 1 ? i / (n - 1) : 1,
      r = c.r0 + (R - c.r0) * f,
      a = turn - w.d * lag * f;
    s.x += (P.x + Math.cos(a) * r - s.x) * k;
    s.y += (P.y + Math.sin(a) * r - s.y) * k;
  });
  w.r = R;
  w.turn = turn;
  near(P.x, P.y, R * Math.min(1, 0.35 + q * 1.1), e => {
    if (w.hit.has(e.id)) return;
    w.hit.add(e.id);
    const m = Math.hypot(e.x - P.x, e.y - P.y) || 1;
    hurt(
      e,
      c.d * drgGrow() * (d.gold ? DRG.gold.d : 1),
      'dragon',
      ((e.x - P.x) / m) * c.push,
      ((e.y - P.y) / m) * c.push,
      1,
    );
  });
  if (d.gold)
    while (w.n < DRG.gold.fire && q >= (w.n + 1) / (DRG.gold.fire + 1)) {
      const a = w.a + (w.d * w.n * TAU) / DRG.gold.fire;
      w.n++;
      boom(
        P.x + Math.cos(a) * R * 0.86,
        P.y + Math.sin(a) * R * 0.86,
        DRG.gold.fireR,
        DRG.gold.fireD * drgGrow(),
        'dragon',
      );
    }
  if (q >= 1) {
    d.whip = null;
    d.loose = 0.35;
  }
}
function dragonPaper(dt: number) {
  const d = P.drg,
    c = DRG.paper;
  for (const o of d.paper) {
    if (o.on) {
      const l = o.p.at(-1);
      if (Math.hypot(P.x - l[0], P.y - l[1]) >= 19) o.p.push([P.x, P.y]);
      if (P.dash <= 0) o.on = false;
    }
    o.t += dt;
    if ((o.tk -= dt) > 0) continue;
    o.tk = c.tick;
    const hit = new Set();
    for (const [x, y] of o.p)
      near(x, y, c.r, e => {
        if (hit.has(e.id)) return;
        hit.add(e.id);
        hurt(e, c.d * drgGrow(), 'dragon', 0, 0, 1);
      });
  }
  d.paper = d.paper.filter(o => o.t < c.sec);
}
// 挂在龙身上的一对灯笼，不转圈，免得挡视线
function dragonLamp(s, m: number) {
  const L = P.wp.lantern - 1,
    d = WP.lantern.dmg[L] * (P.evo.lantern ? LANTERN.evoDmg / WP.lantern.dmg[L] : 1) * m,
    r = DRG.lamp * area(),
    a = Math.atan2(s.y - P.y, s.x - P.x) + Math.PI / 2 + Math.sin(T * 3) * 0.3;
  for (const f of [-1, 1]) {
    const x = s.x + Math.cos(a) * r * f,
      y = s.y + Math.sin(a) * r * f;
    P.lan.push([x, y]);
    near(x, y, 18, e => {
      // 和主角手里的灯笼各记各的
      if (T - (e.dlh ?? -9) <= 0.32 * cdr()) return;
      e.dlh = T;
      hurt(e, d, 'lantern', (e.x - s.x) * 3, (e.y - s.y) * 3, 1);
    });
  }
}
function dragonArms(dt: number) {
  const d = P.drg,
    m = d.gold ? DRG.arm.gold : DRG.arm.m;
  dragonHung().forEach((k, j) => {
    const s = P.seg[DRG.arm.at[j]],
      O = (d.arm[k] ??= { cd: { [k]: 0.5 + j * 0.3 }, only: k });
    O.x = s.x;
    O.y = s.y;
    O.m = m;
    if (k === 'lantern') dragonLamp(s, m);
    else {
      const was = O.cd[k];
      weapons(dt, O);
      if (O.cd[k] > was) O.cd[k] *= DRG.arm.slow;
    }
  });
}
export function dragonStep(dt: number) {
  const d = P.drg;
  if ((P.eat || 0) !== d.ate) dragonEat();
  if (!d.gold && dragonMax() && Object.keys(P.evo).length) dragonGold();
  if (P.rolls !== d.rolls) {
    d.rolls = P.rolls;
    d.whip = { t: 0, a: Math.atan2(-P.dy, -P.dx), d: P.dx < 0 ? -1 : 1, hit: new Set(), n: 0 };
    d.paper.push({ p: [[P.x, P.y]], t: 0, tk: 0.1, on: true });
    if (d.paper.length > DRG.paper.max) d.paper.shift();
    sfx('swish');
  }
  if (d.whip) dragonWhip(dt);
  else {
    d.loose = Math.max(0, d.loose - dt);
    dragonFollow(d.loose > 0 ? 1 - Math.exp(-dt * (10 + (0.35 - d.loose) * 90)) : 1);
  }
  dragonPaper(dt);
  dragonArms(dt);
  // 龙身碰到就伤敌
  const dmg = DRG.dmg * drgGrow() * (d.gold ? DRG.gold.d : 1);
  P.seg.forEach((s, i) => {
    if (Math.abs(s.x - P.x) > W) return;
    const kb = i < DRG.start ? DRG.push * Math.max(DRG.pushMin, 1 - T / DRG.pushT) : 0;
    near(s.x, s.y, DRG.r, e => {
      if (T - e.dh > DRG.again) {
        e.dh = T;
        // 龙身不触发连锁、定身这些
        hurt(e, dmg, 'dragon', (e.x - s.x) * kb, (e.y - s.y) * kb, 1);
      }
    });
  });
}
