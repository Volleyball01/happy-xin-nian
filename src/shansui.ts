// 山臊和祟各自独有的脾气：山臊怕爆竹，祟怕铜钱。内部键沿用 stone、king，存档和图鉴不用动
import { P, BS, GEM, T } from './state';
import { TAU } from './util';
import { GOLD } from './gfx';
import { say, spark } from './stats';

export const SHAN = {
  fire: { cracker: 1, firework: 1, string: 1 }, // 爆竹、烟花、院里的鞭炮串
  cd: 5, // 同一只多久才会再吓一跳
  slow: 1.2,
  jump: 0.35,
};
export const SUI = {
  coinCd: 3, // 铜钱多久吓它一次
  coinMax: 12, // 一只最多被吓几次，免得靠捡钱把它按住
  slow: 1.2,
  back: 0.25, // 往后缩多久
  backSp: 140,
  seg: [0.75, 0.5, 0.25], // 血掉到这些比例时掉一串红绳铜钱
  strings: 5,
  xp: 3, // 每串值多少
  inNote: '祟来了！谁家小孩还没睡？',
  outNote: '祟裹紧小被子溜了：压岁钱，惹不起！',
};

// 山臊单脚蹦，吓着时再蹿高一下
export const shanHop = e => {
  const q = (T - e.boo) / SHAN.jump;
  return -Math.abs(Math.sin(e.t * 7)) * 7 - (q >= 0 && q < 1 ? Math.sin(q * Math.PI) * 16 : 0);
};
function shanScare(e) {
  if (T - e.boo < SHAN.cd) return;
  e.boo = T;
  e.slow = Math.max(e.slow, SHAN.slow);
  // 一串爆竹能吓到一片，字只冒一个
  if (!(T - P.booSay < 0.6)) {
    P.booSay = T;
    say('吓！', e.x, e.y - e.r - 10, '#ffe9a8', 17);
  }
}
function suiDrop(b) {
  for (let i = 0; i < SUI.strings; i++) {
    const a = ((i + 0.5) / SUI.strings) * TAU + b.sg,
      x = b.x + Math.cos(a) * 105,
      y = b.y + Math.sin(a) * 85;
    // air 和精英掉落同一套：先抛起来，落地才捡得到
    GEM.push({
      k: 'coin',
      str: 1,
      v: SUI.xp,
      cp: 1,
      x: b.x,
      y: b.y,
      air: { x: b.x, y: b.y, tx: x, ty: y, t: 0, l: 0.55 },
    });
  }
  spark(b.x, b.y, 18, [GOLD, '#e8453c'], 280);
}
export function shanSuiHit(e, src: string) {
  if (e.hp <= 0) return;
  if (e.k === 'stone' && SHAN.fire[src]) shanScare(e);
  if (e.k !== 'king') return;
  for (e.sg ||= 0; e.sg < SUI.seg.length && e.hp < e.mhp * SUI.seg[e.sg];) {
    e.sg++;
    suiDrop(e);
  }
}
export function suiCoin() {
  for (const b of BS) {
    if (b.k !== 'king' || b.hp <= 0 || b.coinN >= SUI.coinMax || T - b.coinT < SUI.coinCd) continue;
    b.coinN = (b.coinN || 0) + 1;
    b.coinT = T;
    b.slow = Math.max(b.slow, SUI.slow);
    spark(b.x, b.y - 30, 10, [GOLD, '#fff'], 180);
    say('怕铜钱！', b.x, b.y - b.r - 24, '#ffdf5e', 20);
  }
}
export function suiStep(dt: number) {
  for (const b of BS) {
    if (b.k !== 'king' || !(T - b.coinT < SUI.back) || b.st === 'rush') continue;
    const dx = b.x - P.x,
      dy = b.y - P.y,
      m = Math.hypot(dx, dy) || 1;
    b.x += (dx / m) * SUI.backSp * dt;
    b.y += (dy / m) * SUI.backSp * dt;
  }
}
// 吓着的那一下缩成一团
export const suiSquash = e => (T - e.coinT < 0.4 ? 0.86 : 1);
