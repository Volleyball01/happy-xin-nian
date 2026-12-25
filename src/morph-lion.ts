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
  pounce: { r: 150, d: 100, push: 170, sec: 0.75 }, // 狮扑：落地震一圈；sec 是画面停留
  mane: { cd: 6, r: 200, arc: 2.2, d: 210, push: 110, sec: 0.42 }, // 甩金鬃
};
export function lionStart(m: Morph) {
  m.o = { rolls: P.rolls, fly: 0, land: [] as any[], cd: 1.5, mane: null as any };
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
const lionOff = (e, a: number) => Math.abs(((Math.atan2(e.y - P.y, e.x - P.x) - a + TAU * 1.5) % TAU) - Math.PI);
function lionMane(m: Morph) {
  const c = LIONM.mane,
    q = nearest(P.x, P.y, c.r),
    boss = BS.find(b => Math.hypot(b.x - P.x, b.y - P.y) < c.r + b.r),
    to = q || boss;
  // 玩家多半在跑，前面常常没有妖怪，所以朝最近的甩；一只都没有就先憋着
  if (!to) return;
  const a = Math.atan2(to.y - P.y, to.x - P.x),
    hit = [];
  near(P.x, P.y, c.r, e => {
    if (lionOff(e, a) < c.arc / 2) hit.push(e);
  });
  m.o.cd = c.cd;
  m.o.mane = { a, t: 0, d: Math.cos(a) < 0 ? -1 : 1 };
  for (const e of hit) {
    const b = Math.atan2(e.y - P.y, e.x - P.x);
    hurt(e, c.d * lvD(), 'morph', Math.cos(b) * c.push, Math.sin(b) * c.push, 1);
  }
  sfx('swish');
}
export function lionStep(m: Morph, dt: number) {
  const o = m.o;
  for (const q of o.land) q.t += dt;
  o.land = o.land.filter(q => q.t < LIONM.pounce.sec);
  if (o.mane && (o.mane.t += dt) > LIONM.mane.sec) o.mane = null;
  if (P.rolls !== o.rolls) {
    // 连着翻时上一扑也要落地
    if (o.fly) lionPounce(m);
    o.rolls = P.rolls;
    o.fly = 1;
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
  m.o.rolls = P.rolls;
}
export const lionTip = () =>
  `翻滚变成狮扑，落地震开身边一圈妖怪；每 ${LIONM.mane.cd} 秒朝最近的妖怪甩一次金鬃，扫开一片`;
