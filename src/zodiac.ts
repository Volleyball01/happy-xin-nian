// 生肖：开局选一个守护。大招永远先放醒狮吼，紧接着放这个生肖的招；另带一个小被动。
// 这里是数值、规则和声音，绘制在 zodiac-draw.ts。没选生肖时这里什么都不做，大招和以前完全一样。
// 位置和节奏用放招次数算（hash），不碰对局的随机序列，每日一局选同一个生肖的人招式一致。
import { W, H, P, E, EB, GEM, T, M } from './state';
import { TAU, clamp, hash } from './util';
import { ac, tone, hz, sfx } from './audio';
import { sayHit, near, heal, note, pw, onScreen } from './stats';
import { hurt, die, lvD } from './combat';
import { calm } from './dom';
import { pcNoise } from './papercut';

// 数值都在这里。写成数组的是 [没强化, 强化一次, 强化两次]；r 是范围，d 是对小怪的伤害（和醒狮吼一样随时间成长）
// elite 是每一下对精英按最大血量多加的比例，boss 是每一下让 Boss 掉的比例
export const ZD = {
  wait: 0.3, // 醒狮吼之后多久，生肖登场
  busy: 0.5, // 生肖的招还没放完时，击退妖怪攒大招只算这么多
  cap: 0.03, // 生肖的招放一次，每只 Boss 最多掉这么多比例的血（醒狮吼另算）
  hold: 3, // 放招时升级面板最多等几秒
  max: 2, // 局内最多强化几次
  from: 5, // 几级开始能抽到强化
  p: 0.15, // 每次升级有这么大机会多出一张强化牌：是第四张，不挤掉原来的三张
  tiger: { n: [6, 8, 8], r: [160, 160, 200], gap: 0.34, d: 260, elite: 0.07, boss: 0.007, last: 1.35, hard: 1.1 },
  monkey: {
    n: [6, 9, 9],
    sec: [5, 5, 6.5],
    d: [95, 95, 135],
    r: 58,
    cd: 0.36,
    sp: 430,
    elite: 0.02,
    boss: 0.002,
    slamR: 190,
    slamD: 220,
    roll: 0.88,
  },
  dragon: {
    n: [1, 1, 2],
    seg: [38, 50, 36],
    r: [80, 104, 104],
    sec: 3.4,
    laps: 1.4,
    d: 130,
    fw: 190,
    fwGap: 0.13,
    again: 0.45,
    elite: 0.025,
    boss: 0.006,
    rate: 1.15,
  },
  pig: {
    n: [9, 13, 13],
    waves: [1, 1, 2],
    sp: 680,
    r: 46,
    d: 250,
    fling: 950,
    coins: [24, 24, 36],
    coin: 0.5,
    xp: 0.5,
    elite: 0.07,
    boss: 0.012,
    money: 1.2,
  },
  sheep: {
    sec: [4, 5, 5],
    heal: [0.16, 0.24, 0.24],
    ring: 165,
    slow: 270,
    r: 380,
    d: [260, 260, 400],
    elite: 0.08,
    boss: 0.03,
    shield: [0, 0, 1],
    low: 0.35,
    tough: 0.8,
  },
};
export type ZdKey = 'tiger' | 'monkey' | 'dragon' | 'pig' | 'sheep';
const zdPct = (x: number) => `${Math.round(x * 100)}%`;
// 名字、招名和说明。说明里的数字都从上面取
export const ZOO: Record<
  ZdKey,
  { n: string; s: string; d: (L: number) => string; p: () => string; up: (() => string)[] }
> = {
  tiger: {
    n: '虎',
    s: '猛虎下山',
    d: L => `猛虎朝妖怪最多的地方连扑 ${ZD.tiger.n[L]} 下，每一下拍出巨大虎爪`,
    p: () => `对精英和 Boss 的伤害 +${zdPct(ZD.tiger.hard - 1)}`,
    up: [
      () => `猛虎多扑 ${ZD.tiger.n[1] - ZD.tiger.n[0]} 下`,
      () => `虎爪范围 +${zdPct(ZD.tiger.r[2] / ZD.tiger.r[1] - 1)}`,
    ],
  },
  monkey: {
    n: '猴',
    s: '大闹天宫',
    d: L => `金箍棒从天而降，变出 ${ZD.monkey.n[L]} 只小猴，满院追着妖怪打 ${ZD.monkey.sec[L]} 秒`,
    p: () => `翻滚冷却 -${zdPct(1 - ZD.monkey.roll)}`,
    up: [
      () => `多变 ${ZD.monkey.n[1] - ZD.monkey.n[0]} 只小猴`,
      () =>
        `小猴多打 ${ZD.monkey.sec[2] - ZD.monkey.sec[1]} 秒，棒子伤害 +${zdPct(ZD.monkey.d[2] / ZD.monkey.d[1] - 1)}`,
    ],
  },
  dragon: {
    n: '龙',
    s: '神龙绕院',
    d: L => `${ZD.dragon.n[L] > 1 ? '两条' : ''}金龙绕着院子游一圈，撞开妖怪，一路炸烟花`,
    p: () => `大招攒得快 ${zdPct(ZD.dragon.rate - 1)}`,
    up: [() => `金龙更长，烟花范围 +${zdPct(ZD.dragon.r[1] / ZD.dragon.r[0] - 1)}`, () => '再来一条金龙，双龙一起绕院'],
  },
  pig: {
    n: '猪',
    s: '金猪拱门',
    d: L =>
      `${ZD.pig.n[L]} 头金猪冲过院子${ZD.pig.waves[L] > 1 ? '，再从对面冲回来' : ''}，拱飞妖怪，掉 ${ZD.pig.coins[L]} 枚铜钱`,
    p: () => `捡铜钱多得 ${zdPct(ZD.pig.money - 1)}`,
    up: [
      () => `多来 ${ZD.pig.n[1] - ZD.pig.n[0]} 头金猪`,
      () => `金猪再从对面冲回来一趟，铜钱多掉 ${ZD.pig.coins[2] - ZD.pig.coins[1]} 枚`,
    ],
  },
  sheep: {
    n: '羊',
    s: '三羊开泰',
    d: L =>
      `三只大羊围着你护 ${ZD.sheep.sec[L]} 秒，挡小怪和子弹，回 ${zdPct(ZD.sheep.heal[L])} 生命，最后一起顶出去${ZD.sheep.shield[L] ? `，再给 ${ZD.sheep.shield[L]} 层护盾` : ''}`,
    p: () => `生命低于 ${zdPct(ZD.sheep.low)} 时，受到的伤害 -${zdPct(1 - ZD.sheep.tough)}`,
    up: [
      () => `多护 ${ZD.sheep.sec[1] - ZD.sheep.sec[0]} 秒，多回 ${zdPct(ZD.sheep.heal[1] - ZD.sheep.heal[0])} 生命`,
      () => `顶出去的伤害 +${zdPct(ZD.sheep.d[2] / ZD.sheep.d[1] - 1)}，再给 ${ZD.sheep.shield[2]} 层护盾`,
    ],
  },
};
export const zdKeys = Object.keys(ZOO) as ZdKey[];
export const zdIcon = (k: string) => 'zd_' + k;
export const zdNorm = (k: any): ZdKey | '' =>
  typeof k === 'string' && zdKeys.includes(k as ZdKey) ? (k as ZdKey) : '';
// 打完过一局才让选，第一局别给新玩家添事
export const zdOpen = () =>
  Object.values(M.best || {}).some(b => !!b) || !!(M.day && (M.day as any).d) || (M.plays as any)?.n > 0;

// ---------- 状态 ----------
export type ZdFx = { k: string; x: number; y: number; t: number; l: number; [k: string]: any };
export type ZdBeast = { x: number; y: number; t: number; [k: string]: any };
export type ZdAct = {
  k: ZdKey;
  lv: number;
  t: number; // 从登场算起，醒狮吼期间是负数
  long: boolean; // 第一次放，题名停得久一点
  no: number; // 本局第几次放
  x: number; // 招的中心
  y: number;
  i: number; // 走到第几步
  done: boolean; // 招放完了，只剩余烟
  b: ZdBeast[];
  fx: ZdFx[];
  hit: Map<number, number>;
  cap: Record<number, number>;
  [k: string]: any;
};
export const zdNew = (k: any = '') => ({ k: zdNorm(k), lv: 0, n: 0, roll: 0, act: null as null | ZdAct });
export const zdAct = (): null | ZdAct => P?.zo?.act || null;
export const zdBusy = () => !!zdAct() && !zdAct().done;
export const zdHot = () => zdBusy() && zdAct().t < ZD.hold;
export function zdStop() {
  if (P?.zo) P.zo.act = null;
}

// ---------- 被动 ----------
const zdIs = (k: ZdKey) => P.zo?.k === k;
export const zdCharge = () => (P.zo?.k ? (zdBusy() ? ZD.busy : 1) * (zdIs('dragon') ? ZD.dragon.rate : 1) : 1);
export const zdRoll = () => (zdIs('monkey') ? ZD.monkey.roll : 1);
export const zdHard = e => (zdIs('tiger') && (e.boss || e.el > 2) ? ZD.tiger.hard : 1);
export const zdMoney = () => (zdIs('pig') ? ZD.pig.money : 1);
export const zdTough = () => (zdIs('sheep') && P.hp < P.mhp * ZD.sheep.low ? ZD.sheep.tough : 1);
// 结算和暂停里这份伤害叫什么
export const zdSrc = () => (P.zo?.k ? '醒狮吼和' + ZOO[P.zo.k].s : '');

// ---------- 局内强化 ----------
export const zdCanUp = () => !!P.zo?.k && P.zo.lv < ZD.max;
// 单独的随机：不动升级牌的本局序列，每日一局带不带生肖，大家抽到的武器宝物都一样
export const zdLuck = () => (P.daily ? hash((P.day || 0) % 9973, ++P.zo.roll) : Math.random());
export const zdOpt = () => {
  const z = P.zo,
    o = ZOO[z.k];
  return {
    k: zdIcon(z.k),
    n: o.s,
    tag: `大招强化 ${z.lv + 1}/${ZD.max}`,
    d: o.up[z.lv](),
    dur: '整局',
    hint: '不占武器格和宝物格',
    go() {
      z.lv = Math.min(ZD.max, z.lv + 1);
      sfx('evo');
    },
  };
};

// ---------- 放招 ----------
export const zdFx = (a: ZdAct, k: string, x: number, y: number, l: number, o: any = {}) => {
  if (a.fx.length > 90) a.fx.shift();
  a.fx.push({ k, x, y, t: 0, l, ...o });
};
const zdShake = (n: number) => {
  if (!calm) P.shake = Math.max(P.shake, n);
};
// 由 ult() 在醒狮吼之后调用
export function zdCast() {
  const z = P.zo;
  if (!z?.k) return;
  const key = zdIcon(z.k),
    a: ZdAct = (z.act = {
      k: z.k,
      lv: z.lv,
      t: -ZD.wait,
      long: !M.seen[key],
      no: ++z.n,
      x: P.x,
      y: P.y,
      i: 0,
      done: false,
      b: [],
      fx: [],
      hit: new Map(),
      cap: {},
    });
  M.seen[key] = 1;
  a.r = (i: number, j = 0) => hash(i + a.no * 17.3, j + 5.1);
}
// 打一下。Boss 按比例掉血，每次放招有上限，也不重复涨恐惧（醒狮吼已经涨过）
function zdHit(a: ZdAct, e, d: number, c: { elite: number; boss: number }, kx = 0, ky = 0, stun = 0) {
  if (e.hp <= 0) return;
  if (e.boss) {
    const q = Math.min(c.boss * zdHard(e), ZD.cap - (a.cap[e.id] || 0));
    if (q <= 1e-9) return;
    a.cap[e.id] = (a.cap[e.id] || 0) + q;
    const n = Math.min(e.hp, q * e.mhp);
    e.fl = 0.09;
    P.dmg.ult = (P.dmg.ult || 0) + n;
    e.hp -= q * e.mhp;
    if (onScreen(e)) sayHit(Math.round(n), e.x, e.y - e.r, '#ffdf5e', 20, true);
    if (e.hp <= 0) die(e);
    return;
  }
  hurt(e, d * lvD() + (e.el > 2 ? (e.mhp * c.elite) / pw() : 0), 'ult', kx, ky, 1);
  if (e.hp > 0 && stun) e.stun = Math.max(e.stun, stun);
}
function zdBlast(a: ZdAct, x: number, y: number, r: number, d: number, c, f: number, stun = 0) {
  near(x, y, r, e => {
    const m = Math.hypot(e.x - x, e.y - y) || 1;
    zdHit(a, e, d, c, ((e.x - x) / m) * f, ((e.y - y) / m) * f, stun);
  });
}
// 屏幕里妖怪最密的地方；没有妖怪就在主角身边转着圈找
function zdCrowd(a: ZdAct, r: number, i: number, lx = W / 2 - 110, ly = H / 2 - 110): [number, number] {
  const L = E.filter(e => e.hp > 0 && Math.abs(e.x - P.x) < lx && Math.abs(e.y - P.y) < ly),
    st = Math.max(1, Math.floor(L.length / 40));
  let best = 0,
    x = P.x + Math.cos(i * 2.4 + a.no) * Math.min(200, lx),
    y = P.y + Math.sin(i * 2.4 + a.no) * 190;
  for (let j = i % st; j < L.length; j += st) {
    let q = 0;
    const e = L[j];
    near(e.x, e.y, r * 0.8, o => (q += o.boss ? 7 : o.el > 2 ? 5 : 1));
    // 刚扑过的地方先让一让，满院都照顾到
    for (const p of a.spots || []) if (Math.hypot(p[0] - e.x, p[1] - e.y) < r) q *= 0.6;
    if (q > best) {
      best = q;
      x = e.x;
      y = e.y;
    }
  }
  (a.spots ??= []).push([x, y]);
  if (a.spots.length > 3) a.spots.shift();
  return [x, y];
}

// 虎：一扑接一扑
function zdTiger(a: ZdAct, dt: number) {
  const c = ZD.tiger,
    n = c.n[a.lv],
    b = a.b[0];
  if (!b) {
    a.b.push({ x: P.x - W * 0.6, y: P.y - H * 0.55, t: c.gap, x0: 0, y0: 0, x1: 0, y1: 0, land: true, q: 1, face: 1 });
    return;
  }
  b.t += dt;
  if (b.t >= c.gap) {
    b.x0 = b.x;
    b.y0 = b.y;
    b.t -= c.gap;
    if (a.i >= n) {
      // 扑完最后一下，一跃出院
      if (b.out) {
        a.b = [];
        a.done = true;
        return;
      }
      b.out = true;
      b.x1 = b.x + b.face * W * 0.8;
      b.y1 = b.y - H * 0.75;
    } else {
      [b.x1, b.y1] = zdCrowd(a, c.r[a.lv], a.i);
      b.land = false;
      a.i++;
      zdSfx('leap');
    }
    if (Math.abs(b.x1 - b.x0) > 20) b.face = Math.sign(b.x1 - b.x0);
  }
  b.q = clamp(b.t / (c.gap * (b.out ? 1 : 0.62)), 0, 1);
  const e = b.out ? b.q : b.q * b.q * (3 - 2 * b.q);
  b.x = b.x0 + (b.x1 - b.x0) * e;
  b.y = b.y0 + (b.y1 - b.y0) * e;
  if (!b.land && b.q >= 1) {
    b.land = true;
    const last = a.i >= n,
      k = last ? c.last : 1,
      r = c.r[a.lv] * k;
    zdFx(a, 'claw', b.x, b.y, last ? 1 : 0.75, { r, f: b.face, i: a.i, last });
    zdBlast(a, b.x, b.y, r, c.d * k, c, 620, last ? 1.4 : 0.5);
    zdShake(last ? 0.8 : 0.38);
    zdSfx(last ? 'slam2' : 'slam');
  }
}

// 猴：先落棒，再放一群小猴
function zdMonkey(a: ZdAct, dt: number) {
  const c = ZD.monkey,
    end = 0.62 + c.sec[a.lv];
  if (a.i === 0) {
    a.i = 1;
    [a.sx, a.sy] = zdCrowd(a, c.slamR, 0, 210, 210);
    zdSfx('leap');
  }
  if (a.i === 1 && a.t >= 0.34) {
    a.i = 2;
    zdFx(a, 'ring', a.sx, a.sy, 0.6, { r: c.slamR * 1.15 });
    zdFx(a, 'dust', a.sx, a.sy, 0.7, { r: c.slamR * 0.7 });
    zdBlast(a, a.sx, a.sy, c.slamR, c.slamD, c, 520, 0.8);
    zdShake(0.8);
    zdSfx('slam2');
  }
  if (a.i === 2 && a.t >= 0.62) {
    a.i = 3;
    zdSfx('poof');
    for (let i = 0; i < c.n[a.lv]; i++) {
      const g = ((i + 0.5) / c.n[a.lv]) * TAU;
      zdFx(a, 'puff', a.sx + Math.cos(g) * 46, a.sy - 30 + Math.sin(g) * 34, 0.45, { r: 40 });
      a.b.push({
        x: a.sx + Math.cos(g) * 30,
        y: a.sy + Math.sin(g) * 24,
        t: a.r(i) * 0.3,
        i,
        g,
        hop: 0.34, // 刚变出来，先翻出去站好
        cd: 0.1 + a.r(i, 2) * 0.2,
        hit: 0,
        f: Math.cos(g) < 0 ? -1 : 1,
        to: null,
        look: 0,
      });
    }
  }
  const out = a.t > end;
  if (out && a.i === 3) {
    a.i = 4;
    zdSfx('flip');
  }
  for (const b of a.b) {
    b.t += dt;
    b.hit -= dt;
    if (out) {
      // 踩着筋斗云翻走
      b.up = (b.up || 0) + dt;
      b.x += b.f * 330 * b.up * dt * 4;
      b.y -= 900 * b.up * dt * 1.6;
      continue;
    }
    if (b.hop > 0) {
      b.hop -= dt;
      b.x += Math.cos(b.g) * 380 * dt;
      b.y += Math.sin(b.g) * 300 * dt;
      continue;
    }
    b.cd -= dt;
    b.look -= dt;
    if (!b.to || b.to.hp <= 0 || b.look <= 0) {
      // 各找各的：别人盯上的往后排
      b.look = 0.5;
      let q = 1e9;
      b.to = null;
      for (const e of E) {
        if (e.hp <= 0 || !onScreen(e)) continue;
        let m = Math.hypot(e.x - b.x, e.y - b.y) - (e.boss ? 60 : e.el > 2 ? 120 : 0);
        for (const o of a.b) if (o !== b && o.to && Math.hypot(o.to.x - e.x, o.to.y - e.y) < c.r) m += 160;
        if (m < q) {
          q = m;
          b.to = e;
        }
      }
    }
    const tx = b.to ? b.to.x : P.x + Math.cos(b.g + a.t) * 150,
      ty = b.to ? b.to.y : P.y + Math.sin(b.g + a.t) * 110,
      m = Math.hypot(tx - b.x, ty - b.y) || 1,
      stop = b.to ? b.to.r + 24 : 6;
    if (m > stop) {
      const v = Math.min(m - stop, c.sp * dt);
      b.x += ((tx - b.x) / m) * v;
      b.y += ((ty - b.y) / m) * v;
    }
    if (Math.abs(tx - b.x) > 4) b.f = Math.sign(tx - b.x);
    if (b.to && b.cd <= 0 && m < stop + 16) {
      b.cd = c.cd;
      b.hit = 0.22;
      zdBlast(a, b.x + b.f * 26, b.y, c.r, c.d[a.lv], c, 420, 0.3);
      zdFx(a, 'pow', tx, ty, 0.24, { r: 34, i: (b.i + a.no) % 3 });
      zdSfx('tock');
    }
  }
  if (a.t > end + 0.9) {
    a.b = [];
    a.done = true;
  }
}

// 龙：第 w 条龙在第 t 秒的位置。身子就是同一条路晚几步走到的地方
export function zdDragonAt(a: ZdAct, t: number, w: number): [number, number] {
  const c = ZD.dragon,
    rx = Math.min(W * 0.37, 330),
    ry = Math.min(H * 0.34, 315),
    s = q => q * q * (3 - 2 * q),
    far = 1 + 2.4 * (1 - s(clamp(t / 0.75, 0, 1))) + 2.4 * s(clamp((t - c.sec) / 0.8, 0, 1)),
    g = a.r(1) * TAU + (w * TAU) / 2 + (t / c.sec) * c.laps * TAU,
    k = far * (1 + 0.075 * Math.sin(g * 5 + w));
  return [a.x + Math.cos(g) * rx * k, a.y + Math.sin(g) * ry * k];
}
// 整条龙每一节的 [x, y, 朝向]，从头往后，按路程隔开，快慢都不会断开
const ZD_LINK = 26;
export function zdDragonBody(a: ZdAct, w: number): [number, number, number][] {
  const L: [number, number, number][] = [],
    n = ZD.dragon.seg[a.lv];
  let t = a.t,
    left = 0,
    [x, y] = zdDragonAt(a, t, w);
  while (t > 0 && L.length <= n) {
    const [x2, y2] = zdDragonAt(a, t - 0.008, w),
      m = Math.hypot(x - x2, y - y2);
    left -= m;
    if (left <= 0) {
      L.push([x, y, Math.atan2(y - y2, x - x2)]);
      left += ZD_LINK;
    }
    x = x2;
    y = y2;
    t -= 0.008;
  }
  return L;
}
function zdDragon(a: ZdAct, dt: number) {
  const c = ZD.dragon,
    n = c.seg[a.lv];
  if (a.i === 0) {
    a.i = 1;
    a.tick = a.boom = 0;
    zdSfx('dragon');
  }
  // 圈子慢慢跟着主角，一直在画面里
  const f = 1 - Math.exp(-dt * 2.2);
  a.x += (P.x - a.x) * f;
  a.y += (P.y - a.y) * f;
  a.tick -= dt;
  if (a.tick <= 0) {
    a.tick = 0.07;
    for (let w = 0; w < c.n[a.lv]; w++) {
      const L = zdDragonBody(a, w);
      for (let j = 0; j < L.length; j += 2) {
        const [x, y] = L[j];
        if (Math.abs(x - P.x) > W / 2 + 60 || Math.abs(y - P.y) > H / 2 + 60) continue;
        near(x, y, j ? 34 : 60, e => {
          if (T - (a.hit.get(e.id) ?? -9) < c.again) return;
          a.hit.set(e.id, T);
          const m = Math.hypot(e.x - a.x, e.y - a.y) || 1;
          zdHit(a, e, c.d, c, ((e.x - a.x) / m) * 420, ((e.y - a.y) / m) * 420, 0.4);
        });
      }
    }
  }
  a.boom -= dt;
  if (a.boom <= 0 && a.t > 0.55 && a.t < c.sec + 0.35) {
    a.boom += c.fwGap;
    const i = a.i++,
      w = i % c.n[a.lv],
      j = Math.floor(a.r(i) * n * 0.8),
      [bx, by] = zdDragonAt(a, Math.max(0.5, a.t - j * 0.034), w),
      // 圈里圈外都炸到
      k = 0.45 + a.r(i, 1) * 0.85,
      x = a.x + (bx - a.x) * k,
      y = a.y + (by - a.y) * k;
    zdFx(a, 'fire', x, y, 0.95, { r: c.r[a.lv] * 1.35, c: i % 4, g: a.r(i, 2) * TAU });
    zdBlast(a, x, y, c.r[a.lv], c.fw, c, 260);
    zdSfx('fire');
    if (i % 4 === 0) zdShake(0.16);
  }
  if (a.t > c.sec + n * 0.03 + 0.6) a.done = true;
}

// 猪：排成一片冲过去
function zdPig(a: ZdAct, dt: number) {
  const c = ZD.pig,
    n = c.n[a.lv],
    waves = c.waves[a.lv];
  if (a.i < waves && a.t >= a.i * 1.25) {
    if (!a.i) {
      // 从妖怪少的一侧冲向多的一侧，拱得最远
      let q = 0;
      for (const e of E) if (onScreen(e)) q += e.x > P.x ? 1 : -1;
      a.d = q < 0 ? -1 : 1;
      a.drop = 0;
    }
    const d = a.i % 2 ? -a.d : a.d,
      mid = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const lead = i === Math.round(mid),
        off = Math.abs(i - mid) * 34 + a.r(i, a.i) * 90;
      a.b.push({
        x: a.x - d * (W / 2 + (lead ? 90 : 110 + off)),
        y: a.y + ((i + 0.5) / n - 0.5) * (H + 40) + (lead ? 0 : (a.r(i, 7) - 0.5) * 34),
        t: a.r(i, 3),
        d,
        i,
        lead,
        w: a.i,
        z: lead ? 1.9 : 0.86 + a.r(i, 4) * 0.3,
        at: 0,
      });
    }
    a.b.sort((p, q) => p.y - q.y);
    a.i++;
    zdSfx('pig');
    zdShake(0.4);
  }
  const each = c.coins[a.lv] / (n * waves),
    v = Math.max(1, Math.round((P.need * c.xp) / c.coins[a.lv]));
  for (const b of a.b) {
    b.t += dt;
    b.x += b.d * c.sp * dt;
    const r = c.r * (b.lead ? 1.8 : 1);
    near(b.x + b.d * 14, b.y, r, e => {
      const id = e.id * 2 + b.w;
      if (a.hit.has(id) && !e.boss) return;
      if (e.boss && T - (a.hit.get(id) ?? -9) < 0.12) return;
      a.hit.set(id, T);
      const up = e.y < b.y ? -1 : 1;
      zdHit(a, e, c.d, c, b.d * c.fling, up * 320, 0.9);
      zdFx(a, 'pow', e.x, e.y, 0.28, { r: 30, i: b.i % 3 });
      zdSfx('bonk');
    });
    // 一路掉铜钱，总数封顶
    const q = (b.x - a.x) * b.d + W / 2;
    b.at = clamp(q / W, 0, 1);
    if ((b.due ??= 0) < b.at * each - 0.25 && a.drop < c.coins[a.lv]) {
      b.due++;
      a.drop++;
      GEM.push({ k: 'coin', v, m: c.coin, cp: 1, x: b.x - b.d * 30, y: b.y + 16 });
    }
    if (Math.floor(b.t * 9) !== Math.floor((b.t - dt) * 9) && !(b.i % 2))
      zdFx(a, 'puff', b.x - b.d * 46 * b.z, b.y + 30 * b.z, 0.4, { r: 20 * b.z });
  }
  a.b = a.b.filter(b => (b.x - a.x) * b.d < W / 2 + 240 + Math.abs(P.x - a.x));
  if (a.i >= waves && !a.b.length) a.done = true;
}

// 羊：围一圈护着，最后顶出去
function zdSheep(a: ZdAct, dt: number) {
  const c = ZD.sheep,
    sec = c.sec[a.lv];
  if (a.i === 0) {
    a.i = 1;
    a.fed = 0;
    zdSfx('sheep');
    for (let i = 0; i < 3; i++) a.b.push({ x: P.x, y: P.y, t: i * 0.2, g: -Math.PI / 2 + (i * TAU) / 3, i, f: 1 });
  }
  if (a.i < 3) {
    a.x = P.x;
    a.y = P.y;
  }
  const open = clamp(a.t / 0.35, 0, 1);
  if (a.i === 1) {
    const r = c.ring * open;
    for (const e of E) {
      if (e.hp <= 0 || e.boss) continue;
      const dx = e.x - P.x,
        dy = e.y - P.y,
        m = Math.hypot(dx, dy) || 1;
      if (m < c.slow) e.slow = Math.max(e.slow, 0.3);
      if (m < r + e.r * 0.4) {
        const v = Math.min(r + e.r * 0.4 - m, (e.el > 2 ? 150 : 900) * dt);
        e.x += (dx / m) * v;
        e.y += (dy / m) * v;
      }
    }
    for (const q of EB)
      if (!q.own && q.t < 90 && Math.hypot(q.x - P.x, q.y - P.y) < r) {
        q.t = 99;
        zdFx(a, 'pow', q.x, q.y, 0.2, { r: 16, i: 0 });
      }
    // 分几口回血
    const bites = 5,
      due = Math.floor((a.t / sec) * bites);
    if (due > a.fed && a.fed < bites) {
      a.fed++;
      // 每口取整，差的补在后面，总数和说明一致
      const all = P.mhp * c.heal[a.lv];
      heal(Math.round((all * a.fed) / bites) - Math.round((all * (a.fed - 1)) / bites));
      zdFx(a, 'ring', 0, 0, 0.6, { r: c.ring, soft: 1, on: 1 });
    }
    if (a.t >= sec) {
      a.i = 2;
      a.go = 0;
      zdSfx('sheep');
    }
  }
  if (a.i >= 2) a.go += dt;
  // 往后退一步蓄力，再冲
  const wind = 0.28,
    q = a.i >= 2 ? clamp((a.go - wind) / 0.42, 0, 1) : 0;
  for (const b of a.b) {
    b.t += dt;
    b.g += a.i === 1 ? dt * 1.1 : 0;
    const back = a.i >= 2 ? Math.sin(clamp(a.go / wind, 0, 1) * Math.PI * 0.5) * 34 * (1 - q) : 0,
      r = 122 * open - back + q * (c.r + 120);
    b.x = a.x + Math.cos(b.g) * r;
    b.y = a.y + Math.sin(b.g) * r * 0.86;
    b.f = Math.cos(b.g + (a.i === 1 ? Math.PI / 2 : 0)) < 0 ? -1 : 1;
    b.q = q;
  }
  if (a.i === 2 && a.go >= wind) {
    a.i = 3;
    a.x = P.x;
    a.y = P.y;
    zdFx(a, 'ring', a.x, a.y, 0.65, { r: c.r * 1.1 });
    zdFx(a, 'sun', a.x, a.y, 1.1, { r: c.r });
    zdShake(0.9);
    zdSfx('slam2');
    P.sh = Math.max(P.sh, Math.min(6, P.sh + c.shield[a.lv]));
  }
  if (a.i === 3) {
    // 一圈往外推，碰到谁顶谁
    const r = c.r * Math.min(1, q * 1.15);
    near(a.x, a.y, r, e => {
      if (a.hit.has(e.id)) return;
      a.hit.set(e.id, T);
      const m = Math.hypot(e.x - a.x, e.y - a.y) || 1;
      zdHit(a, e, c.d[a.lv], c, ((e.x - a.x) / m) * 1000, ((e.y - a.y) / m) * 1000, 1.2);
    });
    if (q >= 1) {
      a.b = [];
      a.done = true;
    }
  }
}

const ZD_RUN: Record<ZdKey, (a: ZdAct, dt: number) => void> = {
  tiger: zdTiger,
  monkey: zdMonkey,
  dragon: zdDragon,
  pig: zdPig,
  sheep: zdSheep,
};
// 每帧由 step() 调用
export function zdStep(dt: number) {
  const a = zdAct();
  if (!a) return;
  const t0 = a.t;
  a.t += dt;
  if (t0 < 0 && a.t >= 0) {
    zdSfx('title');
    P.note = null; // 题名要独占画面
  }
  for (const f of a.fx) f.t += dt;
  a.fx = a.fx.filter(f => f.t < f.l);
  if (a.t >= 0 && !a.done) ZD_RUN[a.k](a, dt);
  if (a.done && !a.fx.length && a.t > (a.long ? ZD_TITLE.long : ZD_TITLE.short)) P.zo.act = null;
}
export const ZD_TITLE = { long: 1.9, short: 1.15 }; // 题名从登场起亮几秒，不挡操作

// 练功房：换生肖、调强化、马上放一次
export function zdSet(k: any, lv = P.zo.lv) {
  zdStop();
  P.zo.k = zdNorm(k);
  P.zo.lv = P.zo.k ? clamp(Math.floor(Number(lv) || 0), 0, ZD.max) : 0;
}

// ---------- 声音 ----------
const zdSnd: Record<string, number> = {};
export function zdSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime;
  if (t - (zdSnd[k] ?? -9) < (k === 'fire' ? 0.1 : 0.055)) return;
  zdSnd[k] = t;
  if (k === 'title') {
    // 四声鼓，一字一声，锣收尾
    for (let i = 0; i < 4; i++) {
      tone(150 - i * 8, t + i * 0.075, 0.2, 0.3, 'sine', 50);
      pcNoise(t + i * 0.075, 0.05, 0.25, 1600, 500, 0.8);
    }
    for (const [f, v, l] of [
      [98, 0.16, 1.8],
      [196, 0.1, 1.5],
      [311, 0.05, 1.1],
    ])
      tone(f, t + 0.3, l, v, 'sine', f * 1.03);
  }
  if (k === 'leap') pcNoise(t, 0.22, 0.35, 500, 2400, 0.9, 0.12);
  if (k === 'slam' || k === 'slam2') {
    const b = k === 'slam2' ? 1.5 : 1;
    pcNoise(t, 0.2 * b, 0.6 * b, 2600, 240, 0.6);
    tone(130, t, 0.3 * b, 0.32 * b, 'sine', 36);
    pcNoise(t + 0.02, 0.09, 0.3, 5200, 2600, 2);
  }
  if (k === 'slam2') tone(88, t, 0.7, 0.2, 'sawtooth', 40);
  if (k === 'poof') pcNoise(t, 0.3, 0.45, 900, 3800, 0.7, 0.03);
  if (k === 'tock') {
    tone(760, t, 0.05, 0.1, 'triangle', 420);
    tone(1320, t, 0.03, 0.05, 'square', 700);
  }
  if (k === 'flip')
    for (let i = 0; i < 4; i++) tone(520 + i * 120, t + i * 0.07, 0.14, 0.06, 'triangle', 980 + i * 160);
  if (k === 'dragon') {
    // 低沉的长吟，叠一串上行的铃
    tone(70, t, 1.5, 0.26, 'sawtooth', 150);
    tone(105, t + 0.08, 1.4, 0.14, 'triangle', 226);
    pcNoise(t, 1.3, 0.3, 300, 1900, 0.8, 0.5);
    [62, 67, 69, 74, 79, 81, 86].forEach((n, i) => tone(hz(n), t + 0.2 + i * 0.08, 0.6, 0.06, 'triangle'));
  }
  if (k === 'fire') {
    pcNoise(t, 0.2, 0.34, 1900, 300, 0.7);
    tone(170, t, 0.18, 0.1, 'triangle', 46);
    pcNoise(t + 0.1, 0.25, 0.08, 6000, 3500, 2);
  }
  if (k === 'pig') {
    for (let i = 0; i < 3; i++) {
      tone(250 + i * 40, t + i * 0.16, 0.1, 0.09, 'sawtooth', 130);
      tone(330, t + 0.06 + i * 0.16, 0.07, 0.05, 'square', 210);
    }
    pcNoise(t, 1.5, 0.35, 120, 260, 0.6, 0.5);
  }
  if (k === 'bonk') tone(210, t, 0.12, 0.13, 'triangle', 420);
  if (k === 'sheep') {
    // 咩：一串抖着的短音
    for (let i = 0; i < 7; i++) tone(i % 2 ? 392 : 440, t + i * 0.055, 0.07, 0.07, 'sawtooth', i % 2 ? 370 : 415);
    [67, 71, 74].forEach((n, i) => tone(hz(n), t + 0.1 + i * 0.09, 0.7, 0.06, 'triangle'));
  }
}
