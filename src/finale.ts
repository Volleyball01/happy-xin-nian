// 跨年倒数和天亮：打赢年兽（P.winT 刚被设置）后的整段演出，以及 30 分钟天亮的短演出。这里只管时间和状态，画面在 finale-draw.ts。
// 打赢那一刻起 T 不再走，击退、铜钱、伤害都定住；不出怪、不掉血、不弹升级。全程不用随机数。
import {
  P,
  E,
  setE,
  BS,
  setBS,
  setEB,
  setHZ,
  setB,
  setZN,
  setAL,
  FX,
  setFX,
  PT,
  setPT,
  TX,
  setTX,
  M,
  W,
  H,
  mode,
  grid,
} from './state';
import { $ } from './dom';
import { hash } from './util';
import { ac, tone, hz, sfx } from './audio';
import { speed, note } from './stats';
import { moodAdd } from './night';
import { lightsFest } from './lights';
import { over, settle } from './results';
import { nianFight } from './nianfight';
import { labResume } from './lab';
import { happenStop, hapUnask } from './happen';
import { pcStop } from './papercut';
import { rivalStop } from './rival';
import { festClear } from './door';
import { lfOffer } from './lantern';

// 时长（秒）：改节奏只动这里。count 是每个数停多久，一下比一下快
export const FIN = {
  long: { slow: 1, count: Array.from({ length: 10 }, (_, i) => 0.72 - 0.048 * i), hello: 2, dawn: 4 },
  short: { slow: 0.7, count: [0.62, 0.56, 0.5, 0.45, 0.4], hello: 1.6, dawn: 3 }, // 以前通关过的玩家
  dawn30: 3.2, // 30 分钟天亮
  skipAfter: 0.8, // 开头这么久不能跳过，免得正在连按翻滚的人一下跳没了
  fade: 2.5, // 接着守岁后，天色几秒回到夜里
};

export const finaleOn = () => !!(P.show && !P.show.done);

// kind 为 'dawn' 时是 30 分钟天亮，after 是演完要弹的面板
export function finaleStart(kind: 'win' | 'dawn' = 'win', after?: () => void) {
  if (finaleOn()) return;
  happenStop();
  hapUnask();
  pcStop();
  rivalStop();
  festClear();
  // 练功房也演，只是不记成绩，演完接着练，年味退回原来的样子
  if (kind === 'win' && P.lab && !after) {
    const { mood, moodOn } = P;
    after = () => {
      Object.assign(P, { mood, moodOn });
      labResume();
      note('过关啦，接着练！');
    };
  }
  const short = P.lab ? !!P.labShown : Object.values(M.best || {}).some((b: any) => b?.w > 0),
    c = short ? FIN.short : FIN.long,
    marks: number[] = [];
  let hello = 0,
    dawn = 0,
    end = FIN.dawn30,
    slow = 0.5;
  if (kind === 'win') {
    slow = c.slow;
    let t = slow;
    for (const d of c.count) {
      marks.push(t);
      t += d;
    }
    hello = t;
    dawn = t + c.hello;
    end = dawn + c.dawn;
  }
  // 屏幕上剩下的妖怪记下来演“吓跑、变彩纸”，然后整场清空
  const near = o => Math.abs(o.x - P.x) < W / 2 + 40 && Math.abs(o.y - P.y) < H / 2 + 40;
  const runners = [...E, ...BS.filter(b => !E.includes(b))]
    .filter(e => near(e) && !(e.fin && P.nianAway)) // 被吓跑的年兽有自己的逃跑画面
    .slice(0, 140)
    .map(e => ({
      e,
      x: e.x,
      y: e.y,
      a: Math.atan2(e.y - P.y, e.x - P.x),
      // 打死的（包括年兽）原地变彩纸；还活着的小怪一半变彩纸一半逃跑，被吓跑的年兽只逃
      pop: e.hp <= 0 || (!e.boss && hash(e.id, 1) < 0.55),
    }));
  setE([]);
  setBS([]);
  setEB([]);
  setHZ([]);
  setB([]);
  setZN([]);
  setAL([]);
  setFX([]);
  grid.clear();
  Object.assign(P, { wx: null, glow: null, quip: null, note: null, dbuf: 0, dash: 0, inv: 0, shake: 0.35, sun: 0 });
  if (kind === 'win') {
    if (P.lab) P.labShown = 1; // 这次练功里第二回起看短版
    // 打赢就先记账存档，演出中关掉网页也不会白打；演完只弹面板
    if (!after) P.winPay = settle(true);
    moodAdd(100);
    P.note = null; // 倒数要独占画面
  }
  P.show = { kind, short, t: 0, slow, marks, hello, dawn, end, runners, cue: 0, done: false, bye: 0, after };
  P.winT = end;
}

const chord = (ns: number[], gap: number, len: number, v: number) => {
  if (ac) ns.forEach((n, i) => tone(hz(n), ac.currentTime + i * gap, len, v, 'triangle'));
};
// 到点放声音、开烟花
function cues(s) {
  const n = s.marks.length;
  if (s.cue < n && s.t >= s.marks[s.cue]) {
    const i = s.cue++;
    if (ac) {
      tone(hz(64 + i + (10 - n)), ac.currentTime, 0.28, 0.16, 'triangle');
      tone(110, ac.currentTime, 0.3, 0.22, 'sine', 52); // 鼓
    }
    sfx('pop');
    P.shake = Math.max(P.shake, 0.08);
  } else if (s.cue === n && s.kind === 'win' && s.t >= s.hello) {
    s.cue++;
    chord([60, 64, 67, 72, 76, 79, 84], 0.08, 1.1, 0.11);
    sfx('gong');
    lightsFest(s.dawn - s.t + 2); // 天亮时底下的烟花收住
    P.shake = 0.3;
  } else if (s.cue === n + (s.kind === 'win' ? 1 : 0) && s.t >= s.dawn) {
    s.cue++;
    chord([67, 71, 74, 79, 83], 0.16, 1.4, 0.06);
  }
}

export function finaleStep(dt: number, mv: number[]) {
  if (!(P.winT > 0)) return; // 演完就不再重来
  finaleStart();
  const s = P.show;
  if (!finaleOn()) return;
  s.t += dt;
  P.winT = Math.max(0.001, s.end - s.t);
  P.shake = Math.max(0, P.shake - dt);
  cues(s);
  // 这时还能走动
  const v = speed(),
    f = 1 - Math.exp(-22 * dt);
  P.vx += (mv[0] * v - P.vx) * f;
  P.vy += (mv[1] * v - P.vy) * f;
  P.x += P.vx * dt;
  P.y += P.vy * dt;
  if (mv[0] || mv[1]) {
    if (Math.abs(mv[0]) > 0.1) P.face = Math.sign(mv[0]);
    P.walk += dt;
  } else P.walk = 0;
  let q = P;
  for (const g of P.seg) {
    const dx = g.x - q.x,
      dy = g.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > 23) {
      g.x = q.x + (dx / m) * 23;
      g.y = q.y + (dy / m) * 23;
    }
    q = g;
  }
  const slowK = s.t < s.slow ? 0.3 : 1; // 开头慢一下
  for (const p of PT) {
    p.t += dt * slowK;
    p.x += p.vx * dt * slowK;
    p.y += p.vy * dt * slowK;
  }
  setPT(PT.filter(p => p.t < p.l));
  for (const t of TX) {
    t.t += dt * slowK;
    t.y -= 34 * dt * slowK;
  }
  setTX(TX.filter(t => t.t < 0.6));
  setFX(FX.filter(f => (f.t += dt) < f.l));
  nianFight(dt); // 没用上的机关一起放响庆祝，场上已经没有妖怪，不影响成绩
  // 天慢慢亮
  const k = Math.max(0, Math.min(1, (s.t - s.dawn) / (s.kind === 'win' ? Math.min(2.8, s.end - s.dawn) : 2.4)));
  P.sun = k * k * (3 - 2 * k);
  if (s.t >= s.end) finaleEnd(true);
}

// 演完或跳过：只走一次
// whole：整段演完（不是跳过的），打赢的话接着去逛元宵灯会
function finaleEnd(whole = false) {
  const s = P.show;
  if (!finaleOn()) return;
  s.done = true;
  s.t = s.end;
  P.sun = 1;
  P.winT = 0;
  P.shake = 0;
  P.note = null;
  P.nian = null; // 没放完的机关收走，别带进守岁和死斗
  setPT([]);
  setTX([]);
  // 正连着点屏幕的人，别一下按到面板按钮上
  $('panel').classList.add('hold');
  setTimeout(() => $('panel').classList.remove('hold'), 450);
  if (s.after) s.after();
  else if (whole && s.kind === 'win') lfOffer(() => over(true));
  else over(true);
}

// 点屏幕、按空格、暂停里直接看结算。返回 true 表示这一下归演出管，别再当翻滚
export function finaleSkip(force = false) {
  if (!(P.winT > 0) || (!force && mode !== 'play')) return false;
  finaleStart();
  if (finaleOn() && (force || P.show.t >= FIN.skipAfter)) finaleEnd();
  return true;
}

// 从结算面板回到游戏以后：村民退场，天色回到夜里
export function finaleAfter(dt: number) {
  if (!P.show?.done) return;
  P.show.bye += dt;
  P.sun = Math.max(0, 1 - P.show.bye / FIN.fade);
  if (P.show.bye >= FIN.fade) P.show = null;
}
