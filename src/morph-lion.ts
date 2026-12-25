// 金狮王：lion 的变身招数。翻滚落地是狮扑，隔几秒甩一次金鬃。绘制在 morph-lion-draw.ts。
import { P, BS } from './state';
import { TAU } from './util';
import { GOLD, RED } from './gfx';
import { near, nearest, spark } from './stats';
import { hurt, lvD } from './combat';
import { sfx } from './audio';
import { calm } from './dom';
import type { Morph } from './morph';

export const LIONM = {
  pounce: { air: 0.4, v: 500, high: 62, r: 150, d: 100, push: 170, sec: 0.75 }, // 狮扑：腾空多久、多快、多高，落地震一圈；sec 是画面停留
  mane: { cd: 6, r: 200, arc: 2.4, d: 210, push: 110, back: 0.24, whip: 0.3, sec: 0.86 }, // 甩金鬃：先往后仰 back 秒，再用 whip 秒扫过去，扫到谁打谁
};
export function lionStart(m: Morph) {
  m.o = { rolls: P.rolls, fly: 0, leap: 9, land: [] as any[], cd: 1.5, mane: null as any };
}
function lionPounce(m: Morph) {
  const c = LIONM.pounce;
  m.o.land.push({ x: P.x, y: P.y, t: 0, f: P.face || 1 });
  near(P.x, P.y, c.r, e => {
    const a = Math.atan2(e.y - P.y, e.x - P.x);
    hurt(e, c.d * lvD(), 'morph', Math.cos(a) * c.push, Math.sin(a) * c.push, 1);
  });
  spark(P.x, P.y + 16, 10, [GOLD, '#fff3da', RED], 260);
  if (!calm) P.shake = Math.max(P.shake, 0.14);
  sfx('boom');
}
function lionMane(m: Morph) {
  const c = LIONM.mane,
    q = nearest(P.x, P.y, c.r),
    boss = BS.find(b => Math.hypot(b.x - P.x, b.y - P.y) < c.r + b.r),
    to = q || boss;
  // 玩家多半在跑，前面常常没有妖怪，所以朝最近的甩；一只都没有就先憋着
  if (!to) return;
  const a = Math.atan2(to.y - P.y, to.x - P.x);
  m.o.cd = c.cd;
  m.o.mane = { a, t: 0, d: Math.cos(a) < 0 ? -1 : 1, hit: new Set(), go: 0 };
}
// 扫到哪了：0 到 1，先慢后快再收住
export const lionSweep = (t: number) => {
  const q = Math.min(1, Math.max(0, (t - LIONM.mane.back) / LIONM.mane.whip));
  return q * q * (3 - 2 * q);
};
function lionWhip(w, dt: number) {
  const c = LIONM.mane,
    was = w.t;
  w.t += dt;
  if (w.t < c.back || was > c.back + c.whip) return;
  if (was < c.back) {
    // 仰头这一会儿妖怪又走近了，出手前再瞄一次
    const to = nearest(P.x, P.y, c.r);
    if (to) w.a = Math.atan2(to.y - P.y, to.x - P.x);
    sfx('swish');
  }
  w.go = lionSweep(w.t);
  near(P.x, P.y, c.r, e => {
    if (w.hit.has(e)) return;
    const b = Math.atan2(e.y - P.y, e.x - P.x),
      off = (((((b - w.a) * w.d + Math.PI) % TAU) + TAU) % TAU) - Math.PI + c.arc / 2;
    if (off < 0 || off > c.arc * w.go) return;
    w.hit.add(e);
    hurt(e, c.d * lvD(), 'morph', Math.cos(b) * c.push, Math.sin(b) * c.push, 1);
    spark(e.x, e.y, 3, [GOLD, '#fff3da'], 200);
  });
}
export function lionStep(m: Morph, dt: number) {
  const o = m.o;
  for (const q of o.land) q.t += dt;
  o.land = o.land.filter(q => q.t < LIONM.pounce.sec);
  o.leap += dt;
  if (o.mane) {
    lionWhip(o.mane, dt);
    if (o.mane.t > LIONM.mane.sec) o.mane = null;
  }
  if (P.rolls !== o.rolls) {
    // 连着翻时上一扑也要落地
    if (o.fly) lionPounce(m);
    o.rolls = P.rolls;
    o.fly = 1;
    o.leap = 0;
  }
  if (o.fly && P.dash <= 0) {
    o.fly = 0;
    lionPounce(m);
  }
  if ((o.cd -= dt) <= 0) lionMane(m);
}
export function lionStop(m: Morph) {
  m.o.land = [];
  m.o.mane = null;
  m.o.fly = 0;
  m.o.leap = 9;
  m.o.rolls = P.rolls;
}
export const lionTip = () =>
  `翻滚变成狮扑，腾空扑出去，落地震开身边一圈妖怪；每 ${LIONM.mane.cd} 秒朝最近的妖怪猛甩一次鬃毛，扫到的都受伤、被掀开`;
