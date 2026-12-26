// 8:30 的 Boss 穷神：招手吸钱、抡口袋、撒欠条、半血以后追着讨钱。拿走的钱都记在他的口袋上（b.bag），打跑了还你一倍半。
// 数值和文案在 poor4-data.ts，画面在 poor4-draw.ts。由 foes.ts 接入（挨打、打倒、画法），走路和出招由 enemies.ts 的 bossAI 转过来。
import type { FoeRule } from './foes';
import { P, BS, EB, GEM, HZ, FX, T } from './state';
import { TAU, R, clamp, hash } from './util';
import { RED, GOLD, PAPER } from './gfx';
import { MOVE } from './data-world';
import { sfx } from './audio';
import { wpick } from './save';
import { say, note, spark, size } from './stats';
import { endDmDmg } from './endless';
import { zdMoney } from './zodiac';
import { mapPut, mapSd } from './map';
import { shoot } from './enemies';
import { POOR, POOR_TXT } from './poor4-data';
import { poorDraw, poorGround, poorOver } from './poor4-draw';

// 整局的状态：拿走和还回的总数（简报用）、飞着的钱、正在被送走的穷神、欠条粘到什么时候
export const p4St = () =>
  (P.p4 ||= { took: 0, back: 0, beat: 0, fly: [], bye: [], pops: [], stick: 0, late: 0 }) as {
    took: number;
    back: number;
    beat: number;
    fly: any[];
    bye: any[];
    pops: any[];
    stick: number;
    late: number; // 地上还有喷出来的钱
  };
// 他用的随机只看“第几个 Boss、第几招”，每日一局人人一样，也不占出怪的随机数
const p4Rand = (b, i: number) => hash((b.no || 1) * 7.3 + (b.mv || 0) * 1.7, i);
const p4Line = (b, a: string[]) => a[Math.floor(p4Rand(b, 5) * a.length)];
// 他喊的话挂在头顶一会儿，飘字太快看不清
const p4Shout = (b, s: string, c = '#ffe9a8') => (b.cry = { s, c, t: T });

// 登场：记下你这时有多少钱，后面拿多少都按它算
export function poorIn(b) {
  Object.assign(b, { bag: 0, xpv: 0, took: 0, m0: Math.max(0, P.money), mv: 0, cd: 1.4 });
  p4St();
}
// 从玩家身上拿钱，返回真的拿到多少：不超过上限，也不会拿成负数
export function poorTake(b, want: number) {
  const n = Math.max(0, Math.min(want, b.m0 * POOR.cap - b.took, P.money));
  if (!(n > 0)) return 0;
  P.money -= n;
  b.took += n;
  b.bag += n;
  p4St().took += n;
  return n;
}
const p4Coin = (b, x: number, y: number, l = 0.45) => {
  const f = p4St().fly;
  if (f.length < 24) f.push({ x, y, b, t: 0, l });
};
// 把 money 分成 n 枚往四面抛。捡钱时有加成，这里先除掉，免得还的比说好的多
function p4Throw(x: number, y: number, n: number, money: number, xp: number, far: number, late: number) {
  p4St().late = 1;
  const k = (1 + 0.1 * (P.mu.coin || 0)) * zdMoney(),
    v = xp / n,
    m = money / k / n - v * 0.055;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(-0.2, 0.2),
      r = far * Math.sqrt((i + 0.6) / n);
    GEM.push({
      k: 'coin',
      v,
      m,
      cp: 1,
      p4: T,
      x,
      y,
      air: { x, y, tx: x + Math.cos(a) * r, ty: y + Math.sin(a) * r * 0.8, t: -late * (i / n), l: R(0.5, 0.75) },
    });
  }
}

// ---------- 出招 ----------
const p4Go = (b, st: string, cd: number) => {
  b.st = st;
  b.cd = cd;
  b.sT = T; // 这个姿势从什么时候开始，画面用
  b.sL = cd;
};
const p4Rest = (b, rage) => p4Go(b, 'walk', POOR.rest[rage ? 1 : 0]);
function p4Suck(b) {
  p4Go(b, 'open', POOR.suck.open);
  b.hp0 = b.hp;
  b.got = 0;
  b.out = 0;
  b.acc = 0;
  p4Shout(b, p4Line(b, POOR_TXT.suck));
  sfx('swish');
}
function p4Swing(b, dx: number, dy: number, m: number, rage: boolean) {
  const c = POOR.swing,
    wind = c.wind * (rage ? 0.85 : 1);
  b.a = Math.atan2(dy, dx);
  b.spots = [];
  if (m < c.near) {
    p4Go(b, 'whirl', wind + c.whirl);
    HZ.push({ x: b.x, y: b.y, r: c.r, t: 0, l: wind, d: endDmDmg(c.d) });
  } else {
    const n = rage ? 4 : 3;
    p4Go(b, 'slam', wind + c.gap * (n - 1) + 0.35);
    for (let i = 0; i < n; i++) {
      const x = b.x + Math.cos(b.a) * c.at[i],
        y = b.y + Math.sin(b.a) * c.at[i];
      b.spots.push([x, y]);
      HZ.push({ x, y, r: c.slam, t: 0, l: wind + i * c.gap, d: endDmDmg(c.d) });
    }
  }
  b.wind = wind;
  b.hit = 0;
  p4Shout(b, p4Line(b, POOR_TXT.swing));
}
function p4Iou(b, rage: boolean) {
  const c = POOR.iou,
    n = c.n[rage ? 1 : 0],
    a0 = Math.atan2(P.y - b.y, P.x - b.x);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / (n - 1) - 0.5) * (rage ? 3.4 : 2.3);
    // 走 EB 这条路：锣声、灯笼、剪刀、大门、照妖镜照样能挡。碰到时由 poorStick 接手，不扣血
    shoot(b.x + Math.cos(a) * 40, b.y - 20 + Math.sin(a) * 30, a, c.v * (0.8 + 0.4 * p4Rand(b, i + 9)), 4, 11);
    const q = EB[EB.length - 1] as any;
    q.iou = 1;
    q.by = b;
    q.sw = Math.cos(a);
    q.sx = -Math.sin(a);
    q.ph = i * 1.9;
  }
  sfx('paper');
}
function p4Beg(b) {
  const c = POOR.beg;
  let x = P.x - b.x,
    y = P.y - b.y;
  const m = Math.hypot(x, y) || 1,
    l = Math.min(m + 90, c.sp * c.run);
  x = b.x + (x / m) * l;
  y = b.y + (y / m) * l;
  if (P.map) [x, y] = mapPut(x, y + b.r * 0.9, 20).map((v, i) => v - (i ? b.r * 0.9 : 0));
  b.tx = x;
  b.ty = y;
  b.a = Math.atan2(y - b.y, x - b.x);
  b.grab = 0;
  p4Go(b, 'begaim', c.aim);
  p4Shout(b, POOR_TXT.beg[(b.mv + b.legs) % POOR_TXT.beg.length]);
}
// 吸钱被打断：打个嗝，把这一口吐出来一半
function poorBurp(b) {
  const n = Math.min(b.bag, b.got * POOR.suck.spill);
  if (n >= 1) {
    b.bag -= n;
    p4St().back += n;
    p4Throw(b.x, b.y, Math.min(8, Math.ceil(n)), n, 0, 120, 0.1);
  }
  p4Shout(b, POOR_TXT.burp, '#9df0b0');
  spark(b.x, b.y - 20, 14, [GOLD, PAPER], 220);
  sfx('pop');
  p4Go(b, 'daze', POOR.suck.daze);
}
function p4SuckStep(b, dt: number, m: number, rage: boolean) {
  const c = POOR.suck;
  if (b.hp0 - b.hp > b.mhp * c.stop) return poorBurp(b);
  const near = m < c.r,
    ux = (b.x - P.x) / m,
    uy = (b.y - P.y) / m;
  if (near && m > b.r && !(P.dash > 0) && !P.mp?.hop) {
    P.x += ux * c.pull * dt;
    P.y += uy * c.pull * dt;
  }
  if (near && P.inv <= 0) {
    const n = poorTake(b, b.m0 * c.rate * dt);
    b.got += n;
    if (n > 0 && (b.acc += dt) > 0.13) {
      b.acc = 0;
      p4Coin(b, P.x + R(-8, 8), P.y - 10);
    }
  }
  if (!b.said && T - b.sT > 1 && near && P.money < 1 && b.took < 1) {
    b.said = 1;
    p4Shout(b, POOR_TXT.broke);
  }
  // 地上的铜钱：已经往玩家手里飞的不抢
  let k = 0;
  for (const q of GEM) {
    if (q.k !== 'coin' || q.fly || q.air || q.got || q.p4) continue;
    const dx = b.x - q.x,
      dy = b.y - 8 - q.y,
      d = Math.hypot(dx, dy) || 1;
    if (d > c.coin) continue;
    if (d < 34) {
      q.got = true;
      b.xpv += q.v || 0;
      b.bag += (q.v || 0) * 0.055 + (q.m || 0);
      if (!k++) sfx('coin');
      continue;
    }
    const v = Math.min(d, (130 + (c.coin - d) * 1.1) * dt);
    q.x += (dx / d) * v;
    q.y += (dy / d) * v;
  }
  // 跑出圈一会儿，他就收手
  b.out = near ? 0 : b.out + dt;
  if (b.cd <= 0 || b.out > 0.7) p4Rest(b, rage);
}
// 由 bossAI 转过来：b 还站着、没被打晕时每帧一次
export function poorAI(b, dt: number, dx: number, dy: number, m: number) {
  const rage = b.hp < b.mhp * 0.5;
  b.cd -= dt;
  if (rage && !b.floped && (b.st === 'walk' || b.st === 'daze')) {
    b.floped = 1;
    p4Go(b, 'flop', POOR.flop);
    p4Shout(b, POOR_TXT.flop, '#a9d4ff');
    sfx('slap');
    return;
  }
  switch (b.st) {
    case 'open':
      if (b.cd <= 0) {
        p4Go(b, 'suck', POOR.suck.sec);
        sfx('suck');
      }
      return;
    case 'suck':
      return p4SuckStep(b, dt, m, rage);
    case 'whirl':
    case 'slam': {
      // 落地那几下的声音和灰，伤害由 HZ 自己算
      const n = b.st === 'slam' ? b.spots.length : 1,
        q = T - b.sT - b.wind;
      while (b.hit < n && q >= b.hit * POOR.swing.gap) {
        const [x, y] = b.spots[b.hit] || [b.x, b.y];
        FX.push({ k: 'wave', x, y, r: b.st === 'slam' ? 66 : POOR.swing.r, t: 0, l: 0.3, c: '#e2c79a' });
        P.shake = Math.max(P.shake, 0.22);
        sfx('slap');
        b.hit++;
      }
      if (b.cd <= 0) p4Rest(b, rage);
      return;
    }
    case 'iou':
      if (b.cd <= 0) {
        p4Iou(b, rage);
        p4Go(b, 'threw', 0.35);
      }
      return;
    case 'begaim':
      if (b.cd <= 0) {
        p4Go(b, 'beg', POOR.beg.run);
        sfx('dash');
      }
      return;
    case 'beg': {
      const x = b.tx - b.x,
        y = b.ty - b.y,
        l = Math.hypot(x, y),
        v = POOR.beg.sp * (b.slow > 0 ? 0.6 : 1) * (P.fast || 1) * dt;
      if (l > 1) {
        b.x += (x / l) * Math.min(l, v);
        b.y += (y / l) * Math.min(l, v);
      }
      if (!b.grab && m < b.r + 13 * size() + 8 && !(P.dash > 0) && !(P.inv > 0)) {
        b.grab = 1;
        const n = poorTake(b, Math.max(1, b.m0 * POOR.beg.rate));
        if (n >= 1) {
          for (let i = 0; i < Math.min(6, n); i++) p4Coin(b, P.x + R(-14, 14), P.y + R(-14, 6), 0.3 + i * 0.05);
          say('-' + Math.round(n) + ' 铜钱', P.x, P.y - 62, '#ffd35e', 19);
        }
      }
      if (l < 4 || b.cd <= 0) {
        if (--b.legs > 0) p4Beg(b);
        else p4Go(b, 'tired', POOR.beg.tired);
      }
      return;
    }
    case 'threw':
    case 'daze':
    case 'tired':
    case 'flop':
      if (b.cd > 0) return;
      if (b.st === 'flop') {
        b.legs = POOR.beg.legs;
        return p4Beg(b);
      }
      return p4Rest(b, rage);
  }
  // 平时：拖着口袋慢慢跟过来，离得远就小跑
  const s = b.sp * (m > 360 ? POOR.far : 1) * (rage ? 1.3 : 1) * (b.slow > 0 ? 0.6 : 1) * (P.fast || 1);
  b.x += (dx / m) * s * dt;
  b.y += (dy / m) * s * dt;
  if (b.cd > 0 || m > 460) return;
  // 要站着不动的招，先走到岸上、走出楼再说
  if (P.map && mapSd(b.x, b.y + b.r * 0.9) < 0 && (b.wait = (b.wait || 0) + dt) < 4) return;
  b.wait = 0;
  const last = b.last,
    tab = { ...MOVE.poor4 } as any;
  if (!rage) delete tab.beg;
  delete tab[last]; // 不连着出同一招
  const k = b.mv ? wpick(tab, () => p4Rand(b, 1)) : 'suck'; // 第一招总是吸钱，一眼看懂他是来干什么的
  b.mv++;
  b.last = k;
  if (k === 'suck') p4Suck(b);
  if (k === 'swing') p4Swing(b, dx, dy, m, rage);
  if (k === 'iou') {
    p4Go(b, 'iou', POOR.iou.wind);
    p4Shout(b, p4Line(b, POOR_TXT.iou));
  }
  if (k === 'beg') {
    b.legs = POOR.beg.legs;
    p4Beg(b);
  }
}
// 欠条碰到玩家：由 bullets() 调用。翻滚、无敌时穿过去
export function poorStick(q) {
  if (P.dash > 0 || P.inv > 0) return;
  q.t = 99;
  const st = p4St(),
    b = q.by?.hp > 0 && BS.includes(q.by) ? q.by : null; // 谁撒的欠条，钱进谁的口袋
  if (T > st.stick) say(POOR_TXT.stuck, P.x, P.y - 58, '#ffe9a8', 17);
  st.stick = T + POOR.iou.stick;
  sfx('paper');
  if (b && poorTake(b, 1) > 0) p4Coin(b, P.x, P.y - 10, 0.6);
}
export const poorSlow = () => (P.p4 && T < P.p4.stick ? POOR.iou.slow : 1);

// ---------- 收场 ----------
// 年兽来了他还没走：扔下口袋就跑，原数还你。由 bossIn 在清场之前调用
export function poorScram() {
  for (const b of BS) {
    if (b.k !== 'poor4' || b.hp <= 0) continue;
    P.money += b.bag;
    p4St().back += b.bag;
    p4St().bye.push({ x: b.x, y: b.y, f: b.x < P.x ? -1 : 1, t0: T, n: 0 });
    say(POOR_TXT.scram, P.x, P.y - 84, '#9df0b0', 20);
    b.bag = 0;
  }
}
// 打跑他喷出来、还没捡的钱：结算前先算进手里，免得没飞回来就丢了。地上那几枚只剩经验
export function poorSettle() {
  const k = (1 + 0.1 * (P.mu.coin || 0)) * zdMoney();
  for (const q of GEM)
    if (q.p4 && !q.got) {
      P.money += ((q.v || 0) * 0.055 + (q.m || 0)) * k;
      q.m = -(q.v || 0) * 0.055;
    }
}
function poorDie(b) {
  const st = p4St(),
    n = b.bag * POOR.back,
    f = b.x < P.x ? -1 : 1;
  st.beat++;
  st.back += n;
  // 钱多就多喷几枚，封顶 coins；一枚一枚地往外涌
  const c = Math.round(clamp(12 + n * 0.12, 12, POOR.coins));
  p4Throw(b.x, b.y - 10, c, n, b.xpv, Math.min(230, 150 + n * 0.2), 0.75);
  b.bag = 0;
  st.bye.push({ x: b.x, y: b.y, f, t0: T, n: 1, s: p4Line(b, POOR_TXT.bye), sum: Math.round(n) });
  // 送穷神的鞭炮：绕着他噼里啪啦一圈
  for (let i = 0; i < 12; i++)
    st.pops.push({
      at: T + i * 0.13,
      x: b.x + Math.cos(i * 1.9) * (40 + (i % 3) * 26),
      y: b.y + 20 + Math.sin(i * 1.9) * 46,
    });
  sfx('boom');
  note(POOR_TXT.out, 34);
}
// 每帧一次，由 foes.ts 的 foeFrame 调用
export function poorTick() {
  const st = P.p4;
  if (!st) return;
  for (const q of EB as any[])
    if (q.iou && !q.own) {
      // 欠条左右飘，越飘越慢
      const s = Math.cos(q.t * 3.2 + q.ph) * POOR.iou.sway,
        v = POOR.iou.v * (1 - q.t * 0.09);
      q.vx = q.sw * v + q.sx * s;
      q.vy = -q.sx * v + q.sw * s;
    }
  st.fly = st.fly.filter(q => T - (q.t0 ??= T) < q.l && q.b.hp > 0);
  st.pops = st.pops.filter(q => {
    if (T < q.at) return true;
    FX.push({ k: 'boom', x: q.x, y: q.y, r: 34, t: 0, l: 0.32, c: RED });
    spark(q.x, q.y, 5, [RED, GOLD, PAPER], 200);
    sfx('crack');
    return false;
  });
  st.bye = st.bye.filter(q => T - q.t0 < POOR.bye);
  if (st.late) {
    let left = 0;
    // 喷出来的钱在地上亮一会儿，自己飞回来
    for (const q of GEM)
      if (q.p4) {
        left = 1;
        if (!q.fly && !q.air && T - q.p4 > POOR.fly) q.fly = 260;
      }
    st.late = left;
  }
}
export const poorRules = (): Record<string, FoeRule> => ({
  poor4: { die: poorDie, draw: poorDraw, ground: poorGround, over: poorOver },
});
