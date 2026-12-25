// 年兽三怕：恐惧条、三个机关（灯笼、铜锣、鞭炮）、撕层乱窜、偶尔吼一声。这里只有数值和逻辑，绘制在 nianfight-draw.ts。
// 位置和节奏用 hash 算，不动对局的随机序列；年兽没登场时这里什么都不做。
import { W, H, P, E, EB, BS, OB, GEM, T, M, setEB, setHZ } from './state';
import { clamp, hash, TAU } from './util';
import { DF } from './data-world';
import { ac, master, sfx, tone } from './audio';
import { say, note, near } from './stats';
import { hurt, die, push, lvD } from './combat';
import { moodRoar } from './night';
import { mapAt, mapSd } from './map';

// 数值都在这里
export const FEAR = {
  max: 100,
  layers: 3, // 吓满几次就逃走
  mood: 0.3, // 年味 100 时恐惧多涨三成，按比例
  scare: 1.6, // 满院灯火的 20 秒里改成乘这个
  // 机关：离年兽 near 以内涨满额，far 以外只涨 floor 倍
  near: 240,
  far: 640,
  floor: 0.5,
  lamp: 12, // 灯笼亮起那一下
  lampSec: 1, // 年兽站在红光里每秒再涨
  lampT: 5, // 红光亮几秒
  lampR: 270,
  gong: 17,
  gongR: 520, // 声浪扩多大
  gongT: 0.75, // 声浪扩多久
  gongStun: 1.1, // 年兽被震住几秒
  crack: 17, // 一挂鞭全程合计
  crackN: 24, // 响多少下
  crackGap: 0.085,
  crackR: 56, // 每一响能炸到多远的小怪
  crackD: 26,
  touch: 66, // 走多近就启动
  back: 10, // 用完几秒后再冒出来
  dist: [215, 290], // 冒出来时离玩家多远
  lost: 600, // 离玩家太远就换个地方
  // 武器命中：每种武器每 hitGap 秒最多算一次
  hit: { lantern: 0.5, cracker: 0.5, gong: 1 } as Record<string, number>,
  hitGap: 0.5,
  ult: 20, // 醒狮吼
  // 撕层以后
  flee: 3.6, // 乱窜几秒
  fleeWait: 0.5, // 先愣住这么久（看清撕纸），再开跑
  fleeSp: 330,
  coins: 9,
  money: 12,
  // 吼：掉一点年味。预兆期间用任何一个机关都能打断
  roar: 8,
  roarAt: 15, // 登场多少秒后第一次
  roarGap: 26,
  roarMax: 3,
  roarWarn: 1.6,
};
export const FEAR_TXT = {
  tip: '去碰红灯笼、铜锣、鞭炮！恐惧涨满，撕它一层',
  torn: ['撕下一层！还剩两层', '又撕一层！再撕一层它就跑'],
  away: '年兽吓跑啦！',
  lamp: '怕红',
  gong: '怕响',
  crack: '怕火',
  choke: '吼不出来了！',
};
export type Gear = {
  k: 'lamp' | 'gong' | 'crack';
  x: number;
  y: number;
  a: number; // 鞭炮铺开的方向
  st: 'wait' | 'ready' | 'fire' | 'out';
  t: number;
  n: number; // 鞭炮响到第几下
  rev: boolean; // 从尾巴那头点着
  hit: any[];
  sum: Record<number, number>; // 鞭炮让每只年兽各涨了多少恐惧
};
export type NianEv = { k: string; x: number; y: number; t: number; l: number; [k: string]: any };
export type NianFight = { g: Gear[]; ev: NianEv[]; n: number; tip: boolean; used: number };

const KINDS: Gear['k'][] = ['lamp', 'gong', 'crack'];
export const nianBosses = () => BS.filter(b => b.fin && b.hp > 0);
export const nianEvent = (k: string, x: number, y: number, l: number, o: any = {}) => {
  const N: NianFight = P.nian;
  if (!N) return;
  if (N.ev.length > 90) N.ev.shift();
  N.ev.push({ k, x, y, t: 0, l, ...o });
};

// 鞭炮第 i 响的位置：一条蜿蜒的长龙，(x, y) 在正中
export function crackPt(o: Gear, i: number): [number, number] {
  const s = (i - (FEAR.crackN - 1) / 2) * 14.5,
    v = Math.sin(i * 0.62) * 17,
    c = Math.cos(o.a),
    n = Math.sin(o.a);
  return [o.x + c * s - n * v, o.y + (n * s + c * v) * 0.8];
}

// ---------- 恐惧 ----------
export const fearMul = b => (b.scare > 0 ? FEAR.scare : 1 + (FEAR.mood * P.mood) / 100);
export function fearAdd(b, n: number) {
  if (!b.fin || b.hp <= 0) return 0;
  const o = b.fear || 0;
  b.fear = Math.min(FEAR.max, o + n * fearMul(b));
  return b.fear - o;
}
const fearFar = d => 1 - (1 - FEAR.floor) * clamp((d - FEAR.near) / (FEAR.far - FEAR.near), 0, 1);
// 武器命中年兽，由 hurt() 调用
export function fearHit(b, src: string) {
  if (src === 'ult') {
    fearAdd(b, FEAR.ult);
    chokeRoar(b);
    return;
  }
  const n = FEAR.hit[src];
  if (!n) return;
  const c = b.fcd || (b.fcd = {});
  if (T - (c[src] ?? -9) < FEAR.hitGap) return;
  c[src] = T;
  fearAdd(b, n);
}
function chokeRoar(b) {
  if (!(b.wind > 0)) return;
  b.wind = 0;
  b.roarNext = T + FEAR.roarGap;
  say(FEAR_TXT.choke, b.x, b.y - b.r - 62, '#ffe9a8', 22);
}

// ---------- 撕层、乱窜、逃走 ----------
function nianTear(b) {
  const from = b.layer || 0;
  b.layer = from + 1;
  b.fear = 0;
  b.wind = b.stun = 0;
  b.st = 'walk';
  b.cd = 1.6;
  setEB([]);
  setHZ([]);
  P.shake = Math.max(P.shake, 0.45);
  nianEvent('tear', b.x, b.y, 1.5, { b: b.k, from, s: b.no + from });
  nianSfx('rip');
  // 撒一圈铜钱
  const v = Math.max(2, Math.round((P.need * 0.7) / FEAR.coins));
  for (let i = 0; i < FEAR.coins; i++) {
    const a = (i / FEAR.coins) * TAU + from,
      r = 46 + 40 * hash(i, b.no);
    GEM.push({ k: 'coin', v, x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r });
  }
  P.money += FEAR.money;
  P.nianTorn = (P.nianTorn || 0) + 1;
  if (b.layer < FEAR.layers) {
    b.flee = FEAR.flee;
    b.fa = Math.atan2(b.y - P.y, b.x - P.x);
    note(FEAR_TXT.torn[from] || FEAR_TXT.torn[0], 30);
    return;
  }
  // 第三次：算打赢，走和打空血条一样的流程
  const real = b.k === 'boss' && P.df === DF[2]; // 噩梦：底下是真身
  if (!real) {
    P.nianAway = 1;
    nianEvent('away', b.x, b.y, 3.2, { b: b.k, d: b.x < P.x ? -1 : 1 });
    nianSfx('cry');
    note(FEAR_TXT.away, 38);
  }
  b.hp = 0;
  die(b);
}
// 每帧由 enemies() 调用；返回 true 表示这一帧它顾不上攻击
export function nianAct(b, dt: number, dx: number, dy: number, m: number): boolean {
  if (b.flee > 0) {
    b.flee -= dt;
    b.stun = 0;
    if (FEAR.flee - b.flee < FEAR.fleeWait) return true;
    // 离得近就往外跑，跑远了绕着圈乱窜，一直留在画面里
    const lim = Math.min(W, H) / 2 - 70,
      out = m < lim * 0.75 ? 1 : m > lim ? -0.9 : 0,
      k = Math.floor((FEAR.flee - b.flee) / 0.62),
      side = (hash(k, b.no) < 0.5 ? -1 : 1) * (out > 0 ? 0.75 : 1);
    const vx = (-dx / m) * out - (dy / m) * side,
      vy = (-dy / m) * out + (dx / m) * side,
      a = Math.atan2(vy, vx),
      turn = Math.atan2(Math.sin(a - b.fa), Math.cos(a - b.fa));
    b.fa += turn * Math.min(1, dt * 9);
    b.x += Math.cos(b.fa) * FEAR.fleeSp * dt;
    b.y += Math.sin(b.fa) * FEAR.fleeSp * dt;
    if (b.flee <= 0) {
      b.st = 'walk';
      b.cd = 1.5;
    }
    return true;
  }
  if (b.fear >= FEAR.max) {
    nianTear(b);
    return true;
  }
  if (b.wind > 0) {
    if (b.stun > 0) {
      chokeRoar(b);
      return false;
    }
    b.wind -= dt;
    if (b.wind <= 0) {
      b.roarN = (b.roarN || 0) + 1;
      b.roarNext = T + FEAR.roarGap;
      moodRoar(FEAR.roar);
      sfx('roar');
      P.shake = Math.max(P.shake, 0.35);
      nianEvent('roar', b.x, b.y, 0.9);
      b.cd = 1;
    }
    return true;
  }
  // 灯火全亮时它不敢吼，免得把满格吼没了
  b.roarNext ??= T + FEAR.roarAt;
  if (T >= b.roarNext && b.st === 'walk' && !(b.stun > 0)) {
    if ((b.roarN || 0) >= FEAR.roarMax || P.moodOn || b.scare > 0 || P.mood < FEAR.roar) b.roarNext = T + 5;
    else b.wind = FEAR.roarWarn;
  }
  return false;
}

// ---------- 机关 ----------
function gearPlace(N: NianFight, o: Gear) {
  let best = -1e9;
  const s = ++N.n;
  for (let i = 0; i < 12; i++) {
    const a = ((i + hash(s, 7)) / 12) * TAU,
      r = FEAR.dist[0] + (FEAR.dist[1] - FEAR.dist[0]) * hash(i, s),
      // 手机屏窄，横向近一点，尽量一眼看得见
      x = P.x + Math.cos(a) * Math.min(r, Math.max(170, W / 2 - 70)),
      y = P.y + Math.sin(a) * r;
    let q = 60 * hash(s, i + 20);
    const apart = (p, k, lim) => (q += k * Math.min(lim, Math.hypot(p.x - x, p.y - y)));
    for (const p of N.g) if (p !== o && p.st !== 'wait') apart(p, 1, 380);
    for (const p of OB) apart(p, 1, 220);
    for (const b of BS) apart(b, 0.6, 260);
    if (P.map && mapSd(x, y) < 40) q -= 1200; // 别冒在水里
    if (q > best) {
      best = q;
      o.x = x;
      o.y = y;
      o.a = Math.cos(a) > 0 === Math.sin(a) > 0 ? -0.35 : 0.35;
    }
  }
  mapAt(o);
  o.st = 'ready';
  o.t = 0;
  o.n = 0;
  o.hit = [];
  nianSfx('up');
}
const gearNew = (k: Gear['k'], t: number): Gear => ({
  k,
  x: P.x,
  y: P.y,
  a: 0,
  st: 'wait',
  t: -t,
  n: 0,
  rev: false,
  hit: [],
  sum: {},
});
function gearFear(o: Gear, b, n: number, x = o.x, y = o.y) {
  const d = fearAdd(b, n * fearFar(Math.hypot(b.x - x, b.y - y)));
  chokeRoar(b);
  return d;
}
export function gearFire(o: Gear) {
  o.st = 'fire';
  o.t = 0;
  o.n = 0;
  o.hit = [];
  o.sum = {};
  const N: NianFight = P.nian;
  N.used++;
  if (N.tip && nianBosses().length) {
    N.tip = false;
    M.seen.fearTip = 1;
  }
  if (o.k === 'lamp') {
    nianSfx('lamp');
    for (const b of nianBosses())
      say(`${FEAR_TXT.lamp} +${Math.round(gearFear(o, b, FEAR.lamp))}`, b.x, b.y - b.r - 40, '#ff9d94', 22);
  }
  if (o.k === 'gong') nianSfx('gong');
  if (o.k === 'crack') {
    const [ax, ay] = crackPt(o, 0),
      [bx, by] = crackPt(o, FEAR.crackN - 1);
    o.rev = Math.hypot(bx - P.x, by - P.y) < Math.hypot(ax - P.x, ay - P.y);
  }
}
const gearTouch = (o: Gear) => {
  if (o.k !== 'crack') return Math.hypot(o.x - P.x, o.y - P.y) < FEAR.touch;
  for (let i = 0; i < FEAR.crackN; i++) {
    const [x, y] = crackPt(o, i);
    if (Math.hypot(x - P.x, y - P.y) < FEAR.touch * 0.7) return true;
  }
  return false;
};
function gearRun(N: NianFight, o: Gear, dt: number) {
  const bs = nianBosses();
  if (o.k === 'lamp') {
    for (const b of bs) if (Math.hypot(b.x - o.x, b.y - o.y) < FEAR.lampR) fearAdd(b, FEAR.lampSec * dt);
    return o.t >= FEAR.lampT;
  }
  if (o.k === 'gong') {
    const r = FEAR.gongR * Math.min(1, o.t / FEAR.gongT);
    if (o.t <= FEAR.gongT) {
      for (const e of [...E]) {
        if (e.hp <= 0 || o.hit.includes(e.id) || Math.hypot(e.x - o.x, e.y - o.y) > r + e.r) continue;
        o.hit.push(e.id);
        if (!e.fin) {
          if (!e.boss) push(e, 620, 0.7);
          continue;
        }
        say(`${FEAR_TXT.gong} +${Math.round(gearFear(o, e, FEAR.gong))}`, e.x, e.y - e.r - 40, '#ffdf5e', 22);
        if (!(e.flee > 0)) e.stun = Math.max(e.stun, FEAR.gongStun);
        if (e.st !== 'walk') {
          e.st = 'walk';
          e.cd = 1.2;
        }
      }
      for (const q of EB) if (!q.own && Math.hypot(q.x - o.x, q.y - o.y) < r) q.t = 99; // 声浪震掉子弹
    }
    // 声浪扩完还没碰到，也算听见了
    if (o.t > FEAR.gongT && o.n === 0) {
      o.n = 1;
      for (const b of bs) if (!o.hit.includes(b.id)) gearFear(o, b, FEAR.gong);
    }
    return o.t >= 1.7;
  }
  while (o.n < FEAR.crackN && o.t >= 0.35 + o.n * FEAR.crackGap) {
    const i = o.rev ? FEAR.crackN - 1 - o.n : o.n,
      [x, y] = crackPt(o, i),
      big = o.n === FEAR.crackN - 1;
    o.n++;
    for (const b of bs) o.sum[b.id] = (o.sum[b.id] || 0) + gearFear(o, b, FEAR.crack / FEAR.crackN, x, y);
    near(x, y, big ? FEAR.crackR * 1.6 : FEAR.crackR, e => {
      if (e.boss) return;
      const a = Math.atan2(e.y - y, e.x - x);
      hurt(e, FEAR.crackD * lvD(), 'item', Math.cos(a) * 150, Math.sin(a) * 150, 1);
    });
    nianEvent('pop', x, y, big ? 0.6 : 0.42, { i: o.n, big });
    nianEvent('paper', x, y, 14, { i: o.n + N.used * 40 });
    nianSfx('pop');
    if (big) {
      sfx('boom');
      for (const b of bs) say(`${FEAR_TXT.crack} +${Math.round(o.sum[b.id] || 0)}`, b.x, b.y - b.r - 40, '#ffb35c', 22);
    }
  }
  return o.n >= FEAR.crackN && o.t >= 0.35 + FEAR.crackN * FEAR.crackGap + 0.5;
}

// 每帧由 step() 调用
export function nianFight(dt: number) {
  const on = nianBosses().length > 0;
  let N: NianFight = P.nian;
  if (!on && !N) return;
  if (!N) N = P.nian = { g: [], ev: [], n: Math.round(T), tip: true, used: 0 };
  // 三样缺哪样补哪样：上一场的灯笼可能还亮着
  if (on && N.g.length < KINDS.length)
    KINDS.forEach((k, i) => N.g.some(o => o.k === k) || N.g.push(gearNew(k, 0.5 + i * 0.35)));
  for (const o of N.g) {
    o.t += dt;
    if (o.st === 'wait') {
      if (on && o.t >= 0) gearPlace(N, o);
    } else if (o.st === 'ready') {
      if (!on) {
        // 赢了：没用上的一起热闹一下；其他情况（换场、清场）收走
        if (P.winT > 0 && o.t > 0.3) gearFire(o);
        else if (!(P.winT > 0)) {
          o.st = 'out';
          o.t = 0;
        }
      } else if (o.t > 0.35 && gearTouch(o)) gearFire(o);
      else if (o.t > 2.5 && Math.hypot(o.x - P.x, o.y - P.y) > FEAR.lost) {
        o.st = 'out';
        o.t = 0;
      }
    } else if (o.st === 'fire') {
      if (gearRun(N, o, dt)) {
        o.st = 'wait';
        o.t = -FEAR.back;
      }
    } else if (o.t > 0.3) {
      o.st = 'wait';
      o.t = -0.1;
    }
  }
  if (!on) N.g = N.g.filter(o => o.st !== 'wait');
}

// ---------- 给练功房用 ----------
// 直接涨恐惧
export const nianFear = (n: number) => {
  for (const b of nianBosses()) b.fear = clamp((b.fear || 0) + n, 0, FEAR.max);
};
// 三个机关马上重新冒出来
export const nianGears = () => {
  if (P.nian) P.nian.g = nianBosses().length ? KINDS.map((k, i) => gearNew(k, 0.1 + i * 0.1)) : [];
};
// 跳到撕掉第 n 层以后的样子（0 到 2）
export const nianLayerTo = (n: number) => {
  for (const b of nianBosses()) {
    b.layer = clamp(n, 0, FEAR.layers - 1);
    b.fear = b.flee = 0;
  }
};

// ---------- 声音 ----------
let noiseBuf: AudioBuffer;
const nianSnd: Record<string, number> = {};
// 一段沙沙声：撕纸、鞭炮用
function hiss(t: number, l: number, v: number, f: number, to = f, q = 0.8) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = hash(i, 3) * 2 - 1;
  }
  const s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    a = ac.createGain();
  s.buffer = noiseBuf;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + l);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + l);
  s.connect(b).connect(a).connect(master);
  s.start(t, hash(t, 1) * 0.4);
  s.stop(t + l);
}
export function nianSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime;
  if (t - (nianSnd[k] ?? -9) < 0.05) return;
  nianSnd[k] = t;
  if (k === 'up') tone(520, t, 0.16, 0.05, 'triangle', 1040);
  if (k === 'lamp') {
    hiss(t, 0.5, 0.3, 300, 1500);
    [67, 74, 79].forEach((n, i) => tone(440 * 2 ** ((n - 69) / 12), t + 0.05 + i * 0.07, 0.7, 0.08, 'triangle'));
  }
  if (k === 'gong') {
    // 大铜锣：几个不成调的泛音，慢慢散
    for (const [f, v, l] of [
      [98, 0.26, 2.2],
      [147, 0.18, 2],
      [233, 0.13, 1.7],
      [311, 0.1, 1.3],
      [466, 0.07, 0.9],
    ])
      tone(f, t, l, v, 'sine', f * 1.04);
    hiss(t, 0.25, 0.25, 2600, 900);
  }
  if (k === 'pop') {
    hiss(t, 0.07, 0.5, 1500 + 1800 * hash(t * 100, 2), 500, 0.6);
    tone(190, t, 0.06, 0.12, 'square', 60);
  }
  if (k === 'rip') {
    // 刺啦：先慢后快
    hiss(t, 0.16, 0.45, 1400, 2600, 1.4);
    hiss(t + 0.13, 0.4, 0.75, 2200, 5200, 1.1);
  }
  if (k === 'cry')
    for (let i = 0; i < 5; i++) tone(620 - i * 34, t + 0.2 + i * 0.26, 0.24, 0.09, 'triangle', 400 - i * 24);
}
