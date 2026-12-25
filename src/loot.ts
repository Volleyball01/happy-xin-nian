// 精英怪和 Boss 倒下时，红包、红纸、铜钱、小道具往四面炸开，落地前捡不到。越厉害的炸得越多。
import { W, H, P, FX, GEM, T } from './state';
import { TAU, R } from './util';
import { GOLD, RED, PAPER } from './gfx';
import { FOOD, ITEM } from './data-world';
import { wpick } from './save';
import { need, spark } from './stats';
import { sfx } from './audio';

// coins 几枚铜钱，xp 合计抵升一级的几成，item 几样道具，food 几样吃的，r 最远炸到哪
export const LOOT = {
  elite: { coins: 6, xp: 0.1, item: 1, food: 0, r: 150 },
  boss: { coins: 14, xp: 0.3, item: 2, food: 1, r: 210 },
  nian: { coins: 22, xp: 0.5, item: 3, food: 2, r: 260 },
  sec: 0.55, // 飞多久
  high: 95, // 抛多高
  late: 0.18, // 最晚的一件迟多久出来
  full: 14, // 地上的道具到这么多就不再添
};
export type LootTier = 'elite' | 'boss' | 'nian';

const lootThrow = (q, x: number, y: number, a: number, r: number, late = 0) => {
  q.x = x;
  q.y = y;
  q.air = { x, y, tx: x + Math.cos(a) * r, ty: y + Math.sin(a) * r, t: -late, l: LOOT.sec * R(0.85, 1.2) };
};
// main 是红包或刮刮红包，paper 是这次掉的红纸（没掉就是空）
export function lootBurst(e, tier: LootTier, main: string, paper: any) {
  const c = LOOT[tier],
    far = Math.min(c.r, Math.min(W, H) * 0.42), // 手机上别炸出屏幕
    // 红包和红纸一左一右，都不往主角脸上飞，免得一口气全捡了
    side = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / 2,
    q = { k: main, x: e.x, y: e.y };
  GEM.push(q);
  lootThrow(q, e.x, e.y, side, far * 0.9);
  if (paper) lootThrow(paper, e.x, e.y, side + Math.PI, far * 0.9);
  const room = LOOT.full - GEM.reduce((n, o) => n + (ITEM[o.k] || FOOD[o.k] ? 1 : 0), 0),
    more: string[] = [];
  for (const [tab, n] of [
    [ITEM, c.item],
    [FOOD, c.food],
  ] as [any, number][]) {
    const left = { ...tab };
    for (let i = 0; i < n && more.length < room; i++) {
      const k = wpick(left);
      delete left[k]; // 一次不炸两样一样的
      more.push(k);
    }
  }
  // 小道具落在另外两边，离红包和红纸远一点
  const turn = R(0, TAU),
    aim = (i: number) => side + (i % 2 ? -1 : 1) * (Math.PI / 2) + [0, 0.75, -0.75][(i >> 1) % 3] + R(-0.15, 0.15);
  more.forEach((k, i) => {
    const o = { k, x: e.x, y: e.y };
    GEM.push(o);
    lootThrow(o, e.x, e.y, aim(i), far * R(0.6, 0.95), R(0, LOOT.late));
  });
  const v = Math.max(1, (need(P.lv) * c.xp) / c.coins);
  for (let i = 0; i < c.coins; i++) {
    const o = { k: 'coin', v, x: e.x, y: e.y, cp: 1 };
    GEM.push(o);
    lootThrow(o, e.x, e.y, turn + ((i + R(-0.3, 0.3)) / c.coins) * TAU, far * R(0.4, 1), R(0, LOOT.late));
  }
  FX.push({ k: 'wave', x: e.x, y: e.y, r: far, t: 0, l: 0.5, c: GOLD });
  spark(e.x, e.y, tier === 'elite' ? 16 : 36, [GOLD, RED, PAPER], far * 2.4);
  sfx('coin');
}
// 还在天上就往前飞一步，返回真；落地后和别的掉落一样
export function lootStep(q, dt: number) {
  const a = q.air;
  if (!a) return false;
  a.t += dt;
  const u = Math.min(1, Math.max(0, a.t / a.l)),
    f = 1 - (1 - u) ** 1.6;
  q.x = a.x + (a.tx - a.x) * f;
  q.y = a.y + (a.ty - a.y) * f;
  if (u >= 1) delete q.air;
  return true;
}
// 离地多高：先高高抛起，落地再弹一小下。跨年演出时整场停住，就当已经落地
export function lootHigh(q, back = 0) {
  const a = q.air;
  if (!a || P.winT > 0) return 0;
  const u = Math.min(1, Math.max(0, (a.t - back) / a.l));
  return u < 0.75
    ? Math.sin((u / 0.75) * Math.PI) * LOOT.high
    : Math.sin(((u - 0.75) / 0.25) * Math.PI) * LOOT.high * 0.16;
}
export const lootSpin = q => (q.air ? Math.cos(T * 16 + q.air.l * 40) : 1);
