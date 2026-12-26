// 亲手剪窗花：老婆婆的红纸摊。走进去就开剪，八秒里走的路就是剪刀的痕迹，抖开后变成法阵，最后全场一击。
// 这里是规则、节奏和声音；怎么剪在 papercut-gen.ts，怎么画在 papercut-draw.ts。
// 剪和展开的时候整场定住（T 不走、不出怪、不掉血），由 step() 整个交给 pcStep()；法阵阶段照常打，由 pcTick() 推进。
// 出摊时间用 rn.ev 派生的本局序列，每日一局人人相同；纸屑、金粉用自己的装饰序列。
import {
  W,
  H,
  P,
  E,
  BS,
  OB,
  GEM,
  T,
  rn,
  M,
  setEB,
  setHZ,
  setB,
  setZN,
  setFX,
  setOB,
  setPT,
  setTX,
  TX,
  setE,
} from './state';
import { TAU, clamp, BOSS_AT } from './util';
import { ac, master, tone, hz } from './audio';
import { mul, savePart, freshPart } from './save';
import { runner } from './happen2-data';
import { note, say, pw } from './stats';
import { THREAT } from './data-world';
import { die, hurt } from './combat';
import { pickups } from './loop';
import { skinOf } from './sprites-skins';
import { calm } from './dom';
import { qualNow } from './quality-ui';
import { zdStop } from './zodiac';
import { w2Stop } from './weapons2';
import { dragonFollow } from './dragon';
import { ironClear } from './sparks';
import { cutBuild, cutPack, cutUnpack, cutNear, cutName, PC_BAND, type CutArt, type CutPt } from './papercut-gen';

// 数值都在这里
export const PC = {
  from: [330, 375], // 第一次出摊的时间段（秒）；有 Boss 在就等它走
  to: 560, // 年兽来之前最晚几秒还能出摊
  soon: 12, // 这么多秒内有 Boss 要来就先不出
  life: 40, // 摆多久
  every: [170, 230], // 接着守岁时，隔多久再来一次
  dist: 235, // 摊子离玩家多远
  folds: { n: 8, snow: 6, evo: 12 }, // 折成几份：平常、下雪天、有龙凤剪
  sec: 8, // 剪几秒
  R: 262, // 红纸半径
  walk: 205, // 剪的时候走多快（人人一样）
  slow: 0.16, // 剪的时候妖怪的速度
  // 法阵
  big: 460, // 半径
  arr: 5, // 转几秒
  burn: 1.4, // 金边烧几秒
  tick: 0.3, // 多久剪一下
  spin: 0.17, // 每秒转多少弧度
  // 每一下掉多少比例的最大血量；最后一击同理。Boss 只有一点点，免得年兽被窗花包办
  cut: { small: 0.4, elite: 0.025, boss: 0.002 },
  last: { small: 1, elite: 0.35, boss: 0.015 },
  keep: 6, // 存档里最多留几张
};
// 节奏（秒）：第一次看完整演出，之后看短版。open 是每翻一下的时长，从最后一下往前数
export const PC_TIME = {
  long: { lay: 1.35, snap: 0.3, fold: 0.15, shake: 0.95, open: [1.15, 0.62, 0.46], gap: [0, 0.3, 0.09], hold: 2 },
  short: { lay: 0.85, snap: 0.25, fold: 0.08, shake: 0.6, open: [0.62, 0.36, 0.24], gap: [0, 0.08, 0.02], hold: 0.8 },
};
export type PcBit = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  f: number;
  s: number;
  t: number;
  l: number;
  g: number;
  d: number;
  c: number; // 颜色编号；4 以上是金粉
};
export type PcOpen = {
  a: number;
  b: number;
  m: number;
  hinge: number;
  side: number;
  na: number;
  nb: number;
  l: number;
  gap: number;
};
export type PcShow = {
  st: 'lay' | 'cut' | 'snap' | 'lift' | 'shake' | 'open' | 'hold' | 'array' | 'burn' | 'sweep';
  tt: number;
  x: number; // 纸心
  y: number;
  N: number;
  tm: typeof PC_TIME.long;
  long: boolean;
  track: number[][];
  route: string;
  gen: Generator<number, CutArt>;
  art: CutArt;
  name: string;
  dir: number; // 剪刀朝哪
  v: number;
  steps: PcOpen[];
  i: number;
  ot: number; // 当前这一翻走了多久
  spin: number;
  tick: number;
  slice: number;
  snip: number;
  sec: number;
  bits: PcBit[];
  rings: { r: number; l: number; w: number; c: string; t: number }[];
  halves: { sp: any; x: number; y: number; s: number; vx: number; vy: number; r: number; vr: number; t: number }[];
  flash: number;
  rot: number; // 展开完时纸转到的角度，法阵接着转
};

const pcRnd = mul(20270206);
const pcR = (a: number, b: number) => a + pcRnd() * (b - a);
export const pcEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// ---------- 状态 ----------
export const pcShow = (): PcShow | null => P?.pc?.show || null;
const PC_BUSY = ['lay', 'cut', 'snap', 'lift', 'shake', 'open', 'hold'];
const PC_FULL = ['lift', 'shake', 'open', 'hold'];
export const pcBusy = () => PC_BUSY.includes(pcShow()?.st); // 整场定住
export const pcFull = () => PC_FULL.includes(pcShow()?.st); // 整个画面都是纸
// 这个位置压在红纸上：剪的时候石狮子之类先不画
export const pcOnPaper = (o: { x: number; y: number }) =>
  pcBusy() && Math.hypot(o.x - pcShow().x, o.y - pcShow().y) < PC.R + 40;
export const pcHot = () => !!pcShow() && pcShow().st !== 'sweep'; // 从开剪到最后一击，升级面板先等等
// 镜头对着谁：剪的时候对着纸心
export const pcView = (): { x: number; y: number } => (pcBusy() ? pcShow() : P);
function pcState() {
  if (P.pc) return P.pc;
  const r = mul((rn.ev() * 4294967296) | 0);
  return (P.pc = {
    r,
    at: PC.from[0] + r() * (PC.from[1] - PC.from[0]),
    later: 0,
    show: null as PcShow | null,
    list: [] as string[], // 这一局剪过的路线
    last: T,
  });
}
const pcFolds = () => (P.evo.scissors ? PC.folds.evo : P.wx?.k === 'snow' ? PC.folds.snow : PC.folds.n);
// 存档里的窗花：只有路线，没有图片
export const cutSaved = (): string[] => (Array.isArray(M.cuts) ? M.cuts.filter(s => cutUnpack(s)) : []);

// ---------- 出摊 ----------
function pcStall(s) {
  const a0 = s.r() * TAU;
  let best = -1,
    x = 0,
    y = 0;
  for (let i = 0; i < 8; i++) {
    const a = a0 + (i / 8) * TAU,
      px = P.x + Math.cos(a) * Math.min(PC.dist, Math.max(170, W / 2 - 70)),
      py = P.y + Math.sin(a) * PC.dist,
      q = Math.min(240, ...OB.map(o => Math.hypot(o.x - px, o.y - py)));
    if (q > best + 1) {
      best = q;
      x = px;
      y = py;
    }
  }
  OB.push({ k: 'papercut', x, y, t: 0, l: PC.life, p: 0 });
  note('老婆婆铺开红纸，来剪窗花！', 30);
  pcSfx('fold');
}
const pcOnStall = () => OB.find(o => o.k === 'papercut');
function pcAuto(s) {
  const o = pcOnStall();
  if (o) {
    if (BS.length && !o.gone) {
      // Boss 来了：先收摊，等它走了再摆
      o.gone = 1;
      o.l = Math.min(o.l, o.t + 0.6);
      say('等会儿再剪！', o.x, o.y - 60, '#ffe9a8', 20);
      s.at = T + 3;
      s.later = s.later && T + 3;
    }
    return;
  }
  const later = P.won && T > BOSS_AT;
  if (later) {
    s.at = null;
    if (!s.later) s.later = T + PC.every[0] / 2 + s.r() * 40;
  } else if (T > PC.to) s.at = null;
  const at = later ? s.later : s.at;
  if (at == null || T < at || BS.length || P.dm || s.show || pcBossSoon()) return;
  if (later) s.later = T + PC.every[0] + s.r() * (PC.every[1] - PC.every[0]);
  else s.at = null;
  pcStall(s);
}
const pcBossSoon = () =>
  THREAT.some(([t, k]) => (k === 'xi' || k === 'king' || k === 'poor4' || k === 'boss') && t >= T && t < T + PC.soon);

// ---------- 开剪 ----------
// 纸的展开顺序：半瓣 → 1 瓣 → 2 → 4 → 8……每次绕一条边翻过去
export function pcPlan(N: number, tm = PC_TIME.long): PcOpen[] {
  const o: PcOpen[] = [];
  let a = 0,
    b = 1,
    side = -1;
  while (b - a < 2 * N) {
    const m = Math.min(b - a, 2 * N - (b - a)),
      s = { a, b, m, side, hinge: side > 0 ? b : a, na: a, nb: b, l: 0, gap: 0 };
    if (side > 0) b += m;
    else a -= m;
    s.na = a;
    s.nb = b;
    o.push(s);
    side = -side;
  }
  o.forEach((s, i) => {
    const q = Math.min(2, o.length - 1 - i);
    s.l = tm.open[q];
    s.gap = tm.gap[q];
  });
  return o;
}
const pcGo = (s: PcShow, st: PcShow['st']) => {
  s.st = st;
  s.tt = 0;
};
// 排队等开剪：轮到时要是 Boss 已经到场，就改天再剪。同时只排一个
export function pcAsk(long?: boolean) {
  P.q = P.q.filter(f => !f.pc);
  P.q.push(
    Object.assign(
      () => {
        if (!BS.length && !P.dm && !(P.winT > 0) && !P.pc?.show) return pcStart(long);
        const q = pcState();
        setOB(OB.filter(o => o.k !== 'papercut'));
        if (P.won) q.later = T + 3;
        else q.at = T + 3;
      },
      { pc: 1 },
    ),
  );
}
// 飞着的子弹、烟和特效收走，纸面才干净
function pcTidy() {
  setEB([]);
  setHZ([]);
  setB([]);
  setZN([]);
  setFX([]);
  setPT([]);
  setTX([]);
  P.lan = [];
  ironClear();
}
export function pcStart(long = !M.seen.cutShow) {
  const q = pcState(),
    tm = long ? PC_TIME.long : PC_TIME.short,
    N = pcFolds();
  M.seen.cutShow = 1;
  setOB(OB.filter(o => o.k !== 'papercut'));
  pcTidy();
  if (P.f1Dice) P.f1Dice = P.f1Dice.filter(d => d.good); // 坏骰子的炸弹跟着预警圈一起收走
  P.vx = P.vy = P.inv = P.dash = P.dbuf = P.shake = 0;
  P.note = P.quip = null;
  // 门框、福地和倒福先收走，免得盖住红纸
  P.door.on = P.fu.zone = null;
  P.fu.flip = 0;
  zdStop();
  w2Stop();
  for (const o of GEM) if (o.k !== 'fu' && Math.hypot(o.x - P.x, o.y - P.y) < PC.R + 40) o.fly = 700;
  q.show = {
    st: 'lay',
    tt: 0,
    x: P.x,
    y: P.y,
    N,
    tm,
    long,
    track: [],
    route: '',
    gen: null,
    art: null,
    name: '',
    dir: -1.57,
    v: 0,
    steps: pcPlan(N, tm),
    i: 0,
    ot: 0,
    spin: 0,
    tick: 0,
    slice: 0,
    snip: 0,
    sec: 0,
    bits: [],
    rings: [],
    halves: [],
    flash: 0,
    rot: 0,
  };
}
// 纸屑、金粉的坐标都从纸心算起
function pcBit(s: PcShow, x: number, y: number, sp: number, o: any = {}) {
  if (s.bits.length > (calm ? 90 : [260, 160, 90][qualNow()])) return;
  const a = o.a ?? pcR(0, TAU);
  s.bits.push({
    x,
    y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp - (o.up || 0),
    r: pcR(0, 6),
    vr: pcR(-7, 7),
    f: pcR(0, 6),
    s: o.s || pcR(4, 9),
    t: 0,
    l: o.l || pcR(0.8, 1.7),
    g: o.g ?? 240,
    d: o.d ?? 1.6,
    c: o.c ?? (pcRnd() * 3) | 0,
  });
}
const pcDust = (s: PcShow, x: number, y: number, sp: number, o: any = {}) =>
  pcBit(s, x, y, sp, { c: pcRnd() < 0.5 ? 4 : 5, s: pcR(1.6, 3.8), g: 40, d: 2.4, ...o });
const pcRing = (s: PcShow, r: number, l: number, w: number, c = '#ffd975') => s.rings.push({ r, l, w, c, t: 0 });
function pcMotes(s: PcShow, dt: number) {
  for (const p of s.bits) {
    const k = Math.exp(-p.d * dt);
    p.t += dt;
    p.vy += p.g * dt;
    p.vx *= k;
    p.vy *= k;
    p.x += (p.vx + (p.c < 4 ? Math.sin(p.f) * 22 : 0)) * dt;
    p.y += p.vy * dt;
    p.r += p.vr * dt;
    p.f += 9 * dt;
  }
  s.bits = s.bits.filter(p => p.t < p.l);
  for (const r of s.rings) r.t += dt;
  s.rings = s.rings.filter(r => r.t < r.l);
  for (const h of s.halves) {
    h.t += dt;
    h.vy += 520 * dt;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.r += h.vr * dt;
  }
  s.halves = s.halves.filter(h => h.t < 0.8);
  s.flash = Math.max(0, s.flash - dt * 1.5);
}
// 老婆婆站在纸边（从纸心算起）
export const pcGranny = () => (W > H ? [PC.R * 1.16, PC.R * 0.62] : [PC.R * 0.78, PC.R * 1.17]);

// 剪和展开：整个主循环交给它
export function pcStep(dt: number, mv: number[]) {
  const s = pcShow();
  // 开剪那一帧后半段武器还会再打一轮：新冒出来的特效和刚倒下的妖怪再收一次，不然会跟着时间定在纸上
  if (s.st === 'lay' && !s.tt) {
    pcTidy();
    setE(E.filter(e => e.hp > 0));
  }
  s.tt += dt;
  P.clk = (P.clk || 0) + dt; // 人物的动作接着走
  P.shake = Math.max(0, P.shake - dt * 1.3);
  pcMotes(s, dt);
  for (const t of TX) t.t += dt;
  setTX(TX.filter(t => t.t < 0.6));
  if (GEM.some(o => o.fly)) pickups(dt);
  const { x: X, y: Y, tm } = s;
  if (s.st === 'lay' || s.st === 'cut') pcCrowd(s, dt);
  if (s.st === 'lay') {
    const slap = tm.lay * 0.46;
    if (s.tt >= slap && s.tt - dt < slap) {
      pcSfx('slap');
      if (!calm) P.shake = 0.25;
      for (let i = 0; i < 30; i++) {
        const a = pcR(0, TAU);
        pcBit(s, Math.cos(a) * PC.R, Math.sin(a) * PC.R, pcR(60, 240), { a, l: 0.7, g: 0, c: 3 });
      }
    }
    if (s.tt >= tm.lay) {
      pcGo(s, 'cut');
      pcSfx('tick', 1);
    }
  } else if (s.st === 'cut') {
    const f = 1 - Math.exp(-dt * 16);
    P.vx += (mv[0] * PC.walk - P.vx) * f;
    P.vy += (mv[1] * PC.walk - P.vy) * f;
    P.x += P.vx * dt;
    P.y += P.vy * dt;
    // 走到纸边会被轻轻挡住，永远剪得到
    const d = Math.hypot(P.x - X, P.y - Y),
      lim = PC.R * (PC_BAND - 0.01);
    if (d > lim) {
      P.x = X + ((P.x - X) / d) * lim;
      P.y = Y + ((P.y - Y) / d) * lim;
    }
    s.track.push([(P.x - X) / PC.R, (P.y - Y) / PC.R]);
    s.v = Math.hypot(P.vx, P.vy);
    if (s.v > 12) {
      const a = Math.atan2(P.vy, P.vx) - s.dir;
      s.dir += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 12);
      if (Math.abs(P.vx) > 12) P.face = Math.sign(P.vx);
      P.walk += dt;
    } else P.walk = 0;
    dragonFollow();
    if ((s.snip -= dt * Math.min(1, s.v / 120)) <= 0) {
      s.snip = 0.17;
      pcSfx('snip');
      const x = P.x - X + Math.cos(s.dir) * 30,
        y = P.y - Y + Math.sin(s.dir) * 30;
      for (let i = 0; i < 3; i++) pcBit(s, x, y, pcR(30, 130), { up: 70, l: pcR(0.5, 1) });
    }
    const n = Math.floor(s.tt);
    if (n > s.sec) {
      s.sec = n;
      pcSfx('tick', n >= PC.sec - 3 ? 1 : 0);
    }
    if (s.tt >= PC.sec) {
      s.route = cutPack(s.N, s.track);
      s.gen = cutBuild(cutUnpack(s.route).pts, s.N);
      P.walk = 0;
      pcGo(s, 'snap');
    }
  } else {
    if (!s.art) for (let i = 0; i < 2 && !s.art; i++) pcCompute(s);
    if (s.st === 'snap') {
      if (s.tt >= tm.snap) {
        pcGo(s, 'lift');
        s.i = s.steps.length - 1;
        s.ot = 0;
        pcSfx('fold');
      }
    } else if (s.st === 'lift') {
      // 摊开的纸一折一折收回去
      if ((s.ot += dt) >= tm.fold) {
        s.ot = 0;
        if (--s.i < 0) {
          pcGo(s, 'shake');
          pcSfx('rustle');
        } else pcSfx('fold');
      }
    } else if (s.st === 'shake') {
      if (s.tt >= tm.shake) {
        pcGo(s, 'open');
        s.i = 0;
        s.ot = 0;
        while (!s.art) pcCompute(s);
        pcSfx('whoosh', s.steps[0].l);
      }
    } else if (s.st === 'open') {
      const o = s.steps[s.i],
        was = s.ot;
      s.ot += dt;
      if (was < o.l && s.ot >= o.l) pcImpact(s, s.i, s.i === s.steps.length - 1);
      if (s.ot >= o.l + o.gap) {
        s.ot = 0;
        if (++s.i >= s.steps.length) pcGo(s, 'hold');
        else pcSfx('whoosh', s.steps[s.i].l * 0.9);
      }
    } else if (s.st === 'hold') {
      if (pcRnd() < dt * 40) {
        const a = pcR(0, TAU),
          r = 300 * pcR(0.1, 1);
        pcDust(s, Math.cos(a) * r, Math.sin(a) * r, 30, { up: 60 });
      }
      if (s.tt >= tm.hold) {
        pcGo(s, 'array');
        P.x = X;
        P.y = Y;
        P.vx = P.vy = 0;
        P.inv = 1.8;
        P.shake = calm ? 0 : 0.3;
        pcSfx('slap');
        pcRing(s, PC.big * 1.1, 0.8, 26, '#fff3da');
      }
    }
  }
}
// 算一小段；算完就记下这张窗花
function pcCompute(s: PcShow) {
  const r = s.gen.next();
  if (!r.done) return;
  s.art = r.value;
  s.name = cutName(s.art);
  s.gen = null;
  P.pc.list.push(s.route);
  if (P.lab) return;
  freshPart('cuts');
  M.cuts = [...cutSaved(), s.route].slice(-PC.keep);
  savePart('cuts');
}
// 剪的时候妖怪围在纸边看热闹，走得很慢
function pcCrowd(s: PcShow, dt: number) {
  const rim = PC.R + 26,
    [gx, gy] = pcGranny();
  for (const e of E) {
    if (e.hp <= 0) continue;
    e.t += dt * 0.5;
    e.fl = 0; // 挨打的闪白别一直亮着
    const dx = e.x - s.x,
      dy = e.y - s.y,
      d = Math.hypot(dx, dy) || 1,
      k = d < rim + e.r ? Math.min(420, 90 + (rim + e.r - d) * 6) : d > rim + e.r + 40 ? -e.sp * PC.slow : 0;
    e.x += (dx / d) * k * dt;
    e.y += (dy / d) * k * dt;
    const mx = e.x - s.x - gx,
      my = e.y - s.y - gy,
      m = Math.hypot(mx, my) || 1;
    if (m < 62) {
      e.x += (mx / m) * 160 * dt;
      e.y += (my / m) * 160 * dt;
    }
  }
}
function pcImpact(s: PcShow, i: number, last: boolean) {
  const n = s.steps.length,
    k = last ? 1 : ((i + 1) / n) * 0.5,
    f = Math.min(W, H) / 2;
  if (!calm) P.shake = 0.1 + k * 0.35;
  pcSfx('open', Math.min(4, i + 4 - (n - 1)));
  pcRing(s, f * (0.9 + k * 0.9), 0.7 + k * 0.4, 10 + 26 * k);
  for (let j = 0; j < 8 + 44 * k; j++) {
    const a = pcR(0, TAU),
      r = f * pcR(0.2, 0.95);
    pcBit(s, Math.cos(a) * r, Math.sin(a) * r, pcR(80, 300) * (0.6 + k), { a, up: 90 });
  }
  for (let j = 0; j < 12 + 56 * k; j++) {
    const a = pcR(0, TAU),
      r = f * pcR(0.3, 1);
    pcDust(s, Math.cos(a) * r, Math.sin(a) * r, pcR(60, 420) * (0.6 + k), { a });
  }
  if (last) {
    pcSfx('grand');
    if (!calm) s.flash = 0.5;
  }
}

// ---------- 法阵 ----------
// 妖怪踩在剪开的地方就挨剪。返回真表示这一处是剪开的
export function pcOver(s: PcShow, e) {
  const a = -(s.rot + s.spin),
    dx = (e.x - s.x) / PC.big,
    dy = (e.y - s.y) / PC.big;
  if (dx * dx + dy * dy > 0.95) return false;
  return (
    cutNear(s.art, dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)) < (e.r * 0.5) / PC.big
  );
}
function pcHit(s: PcShow, e, tab: { small: number; elite: number; boss: number }) {
  if (runner(e)) return hurt(e, 1, 'papercut', 0, 0, 1); // 长腿红包和小毛贼只数打中几下
  hurt(e, (e.mhp * (e.boss ? tab.boss : e.el > 2 ? tab.elite : tab.small)) / pw(), 'papercut', 0, 0, 1);
  if (e.hp > 0) return;
  pcSfx('cut');
  if (e.boss || s.halves.length >= [44, 26, 12][qualNow()]) return;
  for (const k of [-1, 1])
    s.halves.push({
      sp: skinOf(e),
      x: e.x,
      y: e.y,
      s: k,
      vx: k * pcR(50, 130),
      vy: pcR(-190, -90),
      r: 0,
      vr: k * pcR(1, 4),
      t: 0,
    });
}
// 每帧由 director() 调用
export function pcTick(dt: number) {
  const q = pcState();
  // 时间跳过了一大截（练功房、测试），重新排
  if (Math.abs(T - q.last) > 2) {
    if (q.at != null && T > PC.to) q.at = null;
    if (T < PC.from[0] && !q.list.length) q.at = PC.from[0] + q.r() * (PC.from[1] - PC.from[0]);
    q.later = 0;
  }
  q.last = T;
  if (!P.lab && !P.labNoSpawn) pcAuto(q);
  const s: PcShow = q.show;
  if (!s) return;
  s.tt += dt;
  pcMotes(s, dt);
  if (s.st === 'sweep') {
    if (s.tt > 2.6) q.show = null;
    return;
  }
  s.spin += dt * PC.spin * Math.min(1, s.st === 'burn' ? 1 : s.tt * 2);
  if (s.st === 'burn' || s.tt > 0.3) {
    // 分六批轮着剪，免得一帧里倒下一大片
    s.tick += (dt / PC.tick) * 6;
    while (s.tick >= 1) {
      s.tick--;
      s.slice = (s.slice + 1) % 6;
      for (const e of [...E]) if (e.id % 6 === s.slice && e.hp > 0 && pcOver(s, e)) pcHit(s, e, PC.cut);
    }
  }
  if (s.st === 'array') {
    if (s.tt >= PC.arr) {
      pcGo(s, 'burn');
      pcSfx('burn');
    }
    return;
  }
  const rad = PC.big * pcEase(clamp(s.tt / (PC.burn - 0.1), 0, 1));
  for (let i = 0; i < 2; i++) {
    const a = pcR(0, TAU);
    pcDust(s, Math.cos(a) * rad, Math.sin(a) * rad, pcR(40, 200), { a, up: 40 });
  }
  if (s.tt < PC.burn) return;
  // 全场一击
  pcGo(s, 'sweep');
  pcSfx('sweep');
  if (!calm) {
    P.shake = 0.6;
    s.flash = 0.6;
  }
  const far = Math.max(PC.big, Math.hypot(W, H) / 2 + 60);
  pcRing(s, far, 0.8, 50);
  pcRing(s, far * 0.9, 1.05, 22, '#ff6a55');
  for (const e of [...E])
    if (
      e.hp > 0 &&
      (Math.hypot(e.x - s.x, e.y - s.y) < PC.big ||
        (Math.abs(e.x - P.x) < W / 2 + 40 && Math.abs(e.y - P.y) < H / 2 + 40))
    ) {
      if (e.boss || e.el > 2 || runner(e)) pcHit(s, e, PC.last);
      else {
        P.dmg.papercut = (P.dmg.papercut || 0) + e.hp;
        e.hp = 0;
        die(e);
      }
    }
  s.bits.length = 0;
  for (let i = 0; i < 260; i++) {
    const a = pcR(0, TAU),
      r = PC.big * Math.sqrt(pcRnd());
    if (i % 3)
      pcBit(s, Math.cos(a) * r, Math.sin(a) * r, pcR(100, 900), { a, up: 160, l: pcR(1.2, 2.5), s: pcR(6, 17) });
    else pcDust(s, Math.cos(a) * r, Math.sin(a) * r, pcR(100, 700), { a, l: pcR(0.8, 2) });
  }
}

// 收场：年兽登场以外的换场都走这里（跨年、死亡、练功房跳时间）
export function pcStop() {
  if (!P?.pc) return;
  P.pc.show = null;
  setOB(OB.filter(o => o.k !== 'papercut'));
}
// 练功房直接开剪；long 为真放完整演出
export function pcForce(long: boolean) {
  if (P.winT > 0 || BS.length) return false;
  pcStop();
  pcState();
  pcAsk(long);
  return true;
}
// 只给测试和绘制用：把一条路线直接变成剪好的几何
export function cutDone(pts: CutPt[], N: number): CutArt {
  const it = cutBuild(pts, N);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value as CutArt;
}

// ---------- 声音 ----------
let pcNoiseBuf: AudioBuffer;
const pcSnd: Record<string, number> = {};
export function pcNoise(t: number, l: number, v: number, f: number, to = f, q = 1, at = 0.004) {
  if (!pcNoiseBuf) {
    pcNoiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = pcNoiseBuf.getChannelData(0),
      r = mul(9);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  }
  const s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    a = ac.createGain();
  s.buffer = pcNoiseBuf;
  s.loop = true;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + l);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(v, t + at);
  a.gain.exponentialRampToValueAtTime(0.0001, t + l);
  s.connect(b).connect(a).connect(master);
  s.start(t, (t * 7.3) % 0.9);
  s.stop(t + l + 0.02);
}
export function pcSfx(k: string, n = 0) {
  if (!ac) return;
  const t = ac.currentTime;
  if (t - (pcSnd[k] ?? -9) < 0.05) return;
  pcSnd[k] = t;
  const bell = (ns: number[], gap: number, l: number, v: number, at = 0) =>
    ns.forEach((m, i) => tone(hz(m), t + at + i * gap, l, v, 'triangle'));
  if (k === 'snip') {
    pcNoise(t, 0.045, 0.35, 5200, 3000, 2);
    pcNoise(t + 0.055, 0.035, 0.5, 7600, 5200, 3);
    tone(2600, t + 0.055, 0.03, 0.03, 'triangle', 1800);
  }
  if (k === 'slap') {
    pcNoise(t, 0.22, 0.9, 1800, 300, 0.6);
    tone(120, t, 0.25, 0.4, 'sine', 45);
  }
  if (k === 'tick') tone(n ? 980 : 720, t, 0.07, 0.12, 'triangle', n ? 700 : 520);
  if (k === 'fold') pcNoise(t, 0.13, 0.4, 900, 2600, 1.2);
  if (k === 'rustle') for (let i = 0; i < 5; i++) pcNoise(t + i * 0.09, 0.09, 0.25 + i * 0.05, 2400 + i * 500, 4200);
  if (k === 'whoosh') pcNoise(t, n, 0.5, 260, 2300, 0.8, n * 0.7);
  if (k === 'open') {
    tone(110 - n * 9, t, 0.4 + n * 0.12, 0.3 + n * 0.07, 'sine', 40);
    pcNoise(t, 0.16 + n * 0.05, 0.5 + n * 0.1, 1500, 240, 0.6);
    bell(
      [0, 4, 7].map(d => [60, 64, 67, 72, 76][n] + d),
      0.03,
      0.8,
      0.09,
    );
  }
  if (k === 'grand') {
    for (const [f, v, l] of [
      [98, 0.3, 3],
      [147, 0.16, 2.6],
      [233, 0.09, 2.2],
      [311, 0.05, 1.6],
    ])
      tone(f, t, l, v);
    bell([60, 64, 67, 72, 76, 79, 84, 88], 0.07, 1.4, 0.1, 0.08);
  }
  if (k === 'cut') {
    pcNoise(t, 0.05, 0.3, 6500, 4000, 3);
    tone(240, t, 0.09, 0.05, 'triangle', 90);
  }
  if (k === 'burn') {
    pcNoise(t, 1.2, 0.3, 500, 5200, 1, 1);
    bell([72, 74, 76, 79, 81, 84, 86, 88], 0.13, 0.4, 0.05);
  }
  if (k === 'sweep') {
    pcNoise(t, 0.7, 1, 3800, 180, 0.5);
    tone(140, t, 0.9, 0.5, 'sine', 30);
    tone(196, t, 2, 0.16);
    tone(293, t, 1.5, 0.08);
    bell([67, 72, 76, 79, 84], 0.05, 1.6, 0.09);
  }
}
