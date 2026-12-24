// 福字：2 分半以后偶尔掉一张，捡起来贴成一块福地；少数是“倒福”，画面颠倒几秒。绘制在 fu-draw.ts。
// 什么时候掉、是不是倒福都由春联的种子算出来：每日一局人人相同。
import { P, E, GEM, BS, T, rn, M } from './state';
import { TAU } from './util';
import { calm } from './dom';
import { sfx } from './audio';
import { mul } from './save';
import { note, say, spark, onScreen } from './stats';

export const FU = {
  first: 150, // 第一张最早什么时候掉（秒）
  jit: 30,
  gap: 150, // 之后隔多久
  gapJit: 40,
  cap: 4, // 通关前最多几张
  flip: 0.25, // 从第二张起，是倒福的机会
  near: 170,
  sec: 7, // 福地几秒
  r: 120,
  heal: 3, // 福地里每秒回血
  slow: 0.2, // 持续减速
  flipSec: 5, // 倒福几秒
  turn: 0.45, // 翻过去、翻回来各用多久
};

export const fuNew = () => ({
  i: 0, // 下一张是第几张
  zone: null as null | { x: number; y: number; t: number },
  flip: 0, // 倒福还剩几秒
  last: 0, // 上一帧画面转到哪儿
  spin: false, // 画面是不是真的翻过来（系统设了减少动态效果就不翻）
});
const fuRand = (tag: number) => mul((P.cp.seed + tag * 6151) | 0);
export function fuAt(i: number) {
  let t = FU.first + fuRand(100)() * FU.jit;
  for (let k = 1; k <= i; k++) t += FU.gap + fuRand(100 + k)() * FU.gapJit;
  return t;
}
export const fuIsFlip = (i: number) => i > 0 && fuRand(300 + i)() < FU.flip;

export function fuDrop(x: number, y: number, flip = false) {
  GEM.push({ k: 'fu', x, y, flip });
  sfx('paper');
}
export function fuTake(q) {
  const f = P.fu;
  // Boss 在场时不翻，免得添乱
  if (q.flip && !BS.length) {
    f.flip = FU.flipSec;
    f.spin = !calm;
    note('福到了！', 34);
    sfx('cpjoin');
    spark(P.x, P.y, 40, ['#ffd23e', '#c9252d', '#fff3c4'], 380);
    return;
  }
  f.zone = { x: P.x, y: P.y, t: 0 };
  if (!M.seen.fuTip) {
    if (!P.lab) M.seen.fuTip = 1;
    note(`福地：站在福字上每秒回 ${FU.heal} 血，挡子弹，妖怪进来变慢，${FU.sec} 秒`, 24);
  }
  say('福地！', P.x, P.y - 58, '#ffdf5e', 24);
  sfx('slap');
  spark(P.x, P.y, 24, ['#ffd23e', '#c9252d'], 300);
}
// 画面转了多少弧度
export function fuAngle() {
  const f = P?.fu;
  if (!f?.spin || !(f.flip > 0)) return 0;
  const q = Math.max(0, Math.min(1, (FU.flipSec - f.flip) / FU.turn, f.flip / FU.turn));
  return Math.PI * q * q * (3 - 2 * q);
}
// 屏幕上的方向换算成院子里的方向：画面转了多少就转回去多少
export function fuTurn(x: number, y: number, a = fuAngle()): [number, number] {
  if (!a) return [x, y];
  const c = Math.cos(a),
    s = Math.sin(a);
  return [x * c + y * s, y * c - x * s];
}
export const fuFlipped = () => fuAngle() > Math.PI / 2;
// 子弹飞进福地就没了，由 bullets() 在判定命中之前问
export function fuStops(b) {
  const z = P.fu.zone;
  return !!z && (b.x - z.x) ** 2 + (b.y - z.y) ** 2 < (FU.r + b.r) ** 2;
}

// 每帧由 step() 调用
export function fuStep(dt: number) {
  const f = P.fu;
  // 练功房跳时间：往回跳要能重新掉，往后跳过去的不补
  while (f.i > 0 && fuAt(f.i - 1) > T) f.i--;
  while (T > fuAt(f.i) + 3) f.i++;
  if (T >= fuAt(f.i)) {
    const i = f.i++;
    if (P.won || i < FU.cap) {
      const a = fuRand(500 + i)() * TAU;
      fuDrop(P.x + Math.cos(a) * FU.near, P.y + Math.sin(a) * FU.near, fuIsFlip(i));
      note('福字飘来了，捡起来贴福地', 28);
    }
  }
  const z = f.zone;
  if (z) {
    z.t += dt;
    const R2 = FU.r * FU.r,
      inside = (o, pad = 0) => (o.x - z.x) ** 2 + (o.y - z.y) ** 2 < (FU.r + pad) ** 2;
    for (const e of E) if (e.hp > 0 && !e.boss && inside(e, e.r * 0.5)) e.slow = Math.max(e.slow, FU.slow);
    if ((P.x - z.x) ** 2 + (P.y - z.y) ** 2 < R2) P.hp = Math.min(P.mhp, P.hp + FU.heal * dt);
    if (z.t >= FU.sec) f.zone = null;
  }
  if (f.flip > 0) {
    if (BS.length) f.flip = Math.min(f.flip, FU.turn); // Boss 来了就赶紧转正
    f.flip -= dt;
    for (const q of GEM) if (q.k === 'coin' && onScreen(q)) q.fly = Math.max(q.fly || 0, 300);
    for (const e of E) if (!e.boss && e.hp > 0) e.slow = Math.max(e.slow, FU.slow);
  }
  // 原地翻滚用的是上次走的方向：画面转了它也跟着转，屏幕上看还是那一边
  const a = fuAngle();
  if (a !== f.last) [P.dx, P.dy] = fuTurn(P.dx, P.dy, a - f.last);
  f.last = a;
}
