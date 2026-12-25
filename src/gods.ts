// 后加的 12 位神明的总管：开始、每帧、结束、绘制和几个倍率。别的模块只从这里接入；每位神的规则写在 gods-1/2/3.ts，画面写在同名的 -draw.ts。
// 场上状态在 P.gd[神明]：t 已过几秒，l 一共几秒，o 归这位神自己用。整局留着的计数在 P.gk。数值和文案在 gods-data.ts。
import { P, T } from './state';
import { GD, GOD2, GOD_GUARD } from './gods-data';
import { gods1 } from './gods-1';
import { gods2 } from './gods-2';
import { gods3 } from './gods-3';

export type GodSt = { t: number; l: number; o: any };
export type GodRule = {
  can?: () => boolean; // 现在能不能出现在三选一里，不写就是能
  start: (s: GodSt) => void; // 请到的那一下。不限时的也会得到一个 s，按 end 或 sec 收掉
  step?: (s: GodSt, dt: number) => void;
  end?: (s: GodSt) => void; // 时间到、收场都会调用，要能重复调用
  sec?: number; // 不限时但要演几秒的，写这里
  hurt?: (s: GodSt, e: any, src: string) => number; // 这一下的伤害倍率
  hit?: (s: GodSt, e: any, d: number, src: string) => void; // 打中以后，d 是实际掉的血。在里面再调 hurt 要用来源 'god'，来源是 'god' 的不会再进来
  kill?: (s: GodSt, e: any) => void;
  ground?: (s: GodSt) => void; // 地面层，世界坐标
  top?: (s: GodSt) => void; // 盖在怪上面
  screen?: (s: GodSt) => void; // 屏幕坐标，例如雨丝
};
let ruleBook: Record<string, GodRule> = null;
const book = () => (ruleBook ||= { ...gods1(), ...gods2(), ...gods3() });
export const godOn = (k: string): GodSt | undefined => P.gd?.[k];
export const godKeep = (k: string): number => P.gk?.[k] || 0;
export const godCan = (k: string) => (k in GOD2 ? (book()[k].can?.() ?? true) : true);
const each = (fn: (r: GodRule, s: GodSt, k: string) => void) => {
  // 某一位在里面收了场（倒下结算）时，后面几位已经不在了
  for (const k in P.gd) if (P.gd[k]) fn(book()[k], P.gd[k], k);
};

// 最早那六位是立即生效的，这里只记“刚请了谁、什么时候（游戏时间）”，给亮相用
export function godHello(k: string) {
  P.g0 = { k, t: T };
}

export function godStart(k: string) {
  P.gd ||= {};
  P.gk ||= {};
  const r = book()[k],
    l = (GD as any)[k].sec && GOD2[k].dur !== '用掉才没' ? (GD as any)[k].sec : r.sec || 0,
    old = P.gd[k];
  if (old) {
    // 再请一次：时间补满，场上的东西留着
    old.l = old.t + l;
    if (!(GD as any)[k].sec || GOD2[k].dur === '用掉才没') r.start(old); // 宽限这类再请一次要再记一笔
    return;
  }
  const s = { t: 0, l, o: {} };
  if (l) P.gd[k] = s;
  r.start(s);
}
export function godStep(dt: number) {
  if (!P.gd) return;
  each((r, s, k) => {
    s.t += dt;
    r.step?.(s, dt);
    if (s.t >= s.l && P.gd[k] === s) {
      delete P.gd[k];
      r.end?.(s);
    }
  });
}
// 收场：跨年、倒下、练功房跳时间
export function godStop() {
  if (!P?.gd) return;
  const old = P.gd;
  P.gd = {};
  for (const k in old) book()[k].end?.(old[k]);
}
export function godHurt(e: any, src: string) {
  let q = 1;
  if (P.gd) each((r, s) => (q *= r.hurt?.(s, e, src) ?? 1));
  return q;
}
export function godHit(e: any, d: number, src: string) {
  if (P.gd && src !== 'god') each((r, s) => r.hit?.(s, e, d, src));
}
export function godKill(e: any) {
  if (P.gd) each((r, s) => r.kill?.(s, e));
}
export const godGuard = () => (P.gd && GOD_GUARD.who.some(k => P.gd[k]) ? GOD_GUARD.mul : 1);
export const godSpeed = () => (P.gd?.nezha ? 1 + GD.nezha.sp : 1);
export const godFoe = () => (P.gd?.longwang ? GD.longwang.slow : 1);
export const godLuck = () => GD.fulushou.luck * godKeep('fulushou');
export const godGround = () => P.gd && each((r, s) => r.ground?.(s));
export const godTop = () => P.gd && each((r, s) => r.top?.(s));
export const godScreen = () => P.gd && each((r, s) => r.screen?.(s));
// 顶栏和暂停面板：限时的神明还剩几秒
export const godLeft = (): [string, string, number, number][] =>
  Object.keys(P.gd || {})
    .filter(k => (GD as any)[k].sec && !P.gd[k].o.show) // show：只是亮个相，不倒数
    .map(k => [k, GOD2[k].n, P.gd[k].l - P.gd[k].t, P.gd[k].l]);
