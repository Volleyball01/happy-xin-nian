// 现代小区：花坛、汽车、警报、物业和广场舞的规则。数值在 map-town-data.ts，绘制在 map-town-draw.ts。
// 街区按坐标算出来，不存、不用随机数，往哪边走都有。
import { W, H, P, B, BS, FX, GEM, T, setGEM } from './state';
import { hash, TAU } from './util';
import { FOOD } from './data-world';
import { note, say, near, spark, speed } from './stats';
import { ac, tone, sfx } from './audio';
import { nianBosses, nianSfx, fearAdd } from './nianfight';
import { TWN, TOWN_GUN, TOWN_TXT } from './map-town-data';
import { townFineMax } from './money';
import { mapSeen, mapPut, mapGo } from './map';
import type { MapDef } from './map';
import { townGround, townGlow, townTop, townLights, townNoLamp, townList, townPut, townScreen } from './map-town-draw';

// ---------- 街区 ----------
// 挡路的东西：圆角矩形，(x, y) 是贴地那一块的正中
export type TownBox = { k: 'bed' | 'car'; x: number; y: number; hx: number; hy: number; r: number };
// v：0 小轿车侧面，1 面包车侧面，2 三轮车侧面，3 小轿车正面，4 面包车正面
export type TownCar = { x: number; y: number; hx: number; hy: number; v: number; c: number; id: number };
export type TownBlock = {
  i: number;
  j: number;
  x: number; // 街区正中
  y: number;
  k: 0 | 1 | 2; // 花园、停车场、广场舞
  box: TownBox[];
  cars: TownCar[];
};
const townTmod = (a: number, n: number) => ((a % n) + n) % n;
export const TOWN_HX = [78, 78, 62, 44, 45]; // 每种车占地的半宽
const townTmemo = new Map<number, TownBlock>();
export function townBlock(i: number, j: number): TownBlock {
  const id = (i + 5000) * 10000 + j + 5000;
  let b = townTmemo.get(id);
  if (b) return b;
  if (townTmemo.size > 400) townTmemo.clear();
  const h = (n: number) => hash(i * 7 + n * 3 + 1, j * 11 + n),
    k = [0, 2, 1][townTmod(i + 2 * j, 3)] as TownBlock['k'];
  b = { i, j, x: i * TWN.px, y: j * TWN.py, k, box: [], cars: [] };
  const bx = b.x,
    by = b.y,
    bed = (x: number, y: number, round: boolean, r = 58) =>
      b.box.push({
        k: 'bed',
        x: bx + x,
        y: by + y,
        hx: round ? r : 116,
        hy: round ? r * 0.86 : 40,
        r: round ? r * 0.86 : 26,
      }),
    car = (x: number, y: number, v: number, n: number) => {
      const o = {
        x: bx + x,
        y: by + y,
        hx: TOWN_HX[v],
        hy: v > 2 ? 48 : 27,
        v,
        c: Math.floor(h(n + 60) * 5),
        id: id * 16 + b.cars.length,
      };
      b.cars.push(o);
      return o;
    },
    alone = (o: TownCar) => b.box.push({ k: 'car', x: o.x, y: o.y, hx: o.hx, hy: o.hy, r: 14 });
  if (k === 0) {
    // 花园：两长两圆，斜着错开；离出生点近的那种只用第一种摆法
    const v = i || j ? Math.floor(h(1) * 3) : 0,
      f = v === 1 ? -1 : 1;
    if (v < 2) {
      bed(-250 * f, -92, false);
      bed(270 * f, -84, true);
      bed(-262 * f, 215, true);
      bed(238 * f, 232, false);
    } else {
      bed(0, 66, true, 66);
      bed(-268, -96, false);
      bed(268, -96, false);
      bed(-262, 244, false);
      bed(262, 244, false);
    }
  } else if (k === 2) {
    // 广场舞：中间空出来，四角三个花坛
    const no = Math.floor(h(2) * 4);
    [
      [-318, -92],
      [318, -92],
      [-300, 270],
      [300, 270],
    ].forEach(([x, y], n) => n !== no && bed(x, y, y < 0));
  } else {
    // 停车场：两排，两头各停一对，中间停一辆
    const no = Math.floor(h(3) * 7); // 空一个位置，每片不一样
    let n = 0;
    for (const y of [-62, 232])
      for (const x of [-270, 0, 270]) {
        if (n++ === no) continue;
        const v = 3 + Math.floor(h(n + 10) * 2);
        if (!x) alone(car(x, y, v, n));
        else {
          car(x - 49, y, v, n);
          car(x + 49, y, 7 - v, n + 20);
          b.box.push({ k: 'car', x: bx + x, y: by + y, hx: 95, hy: 48, r: 14 });
        }
      }
  }
  // 街边：北边马路靠这边停一两辆，西边马路偶尔一辆
  for (const d of [-1, 1])
    if (h(d + 30) < 0.66)
      alone(car(d * 285 + (h(d + 34) - 0.5) * 80, -TWN.py / 2 + 58, Math.floor(h(d + 38) * 3), d + 5));
  if (h(41) < 0.5) alone(car(-TWN.px / 2 + 42, -160 + 330 * h(42), 3 + Math.floor(h(43) * 2), 9));
  townTmemo.set(id, b);
  return b;
}
export const townBi = (x: number) => Math.round(x / TWN.px);
export const townBj = (y: number) => Math.round(y / TWN.py);
// 矩形范围里的街区
export function townEach(x0: number, y0: number, x1: number, y1: number, fn: (b: TownBlock) => void) {
  for (let j = townBj(y0); j <= townBj(y1); j++) for (let i = townBi(x0); i <= townBi(x1); i++) fn(townBlock(i, j));
}
const townBoxSd = (o: TownBox, x: number, y: number) => {
  const a = Math.abs(x - o.x) - o.hx + o.r,
    b = Math.abs(y - o.y) - o.hy + o.r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - o.r;
};
// 小格子里记着附近有哪些障碍，问得再多也不慢
const TOWN_TC = 150,
  TOWN_FAR = 130; // 离得比这还远就不细算了
const townTnear = new Map<number, TownBox[]>();
export function townSd(x: number, y: number) {
  const a = Math.floor(x / TOWN_TC),
    b = Math.floor(y / TOWN_TC),
    id = (a + 40000) * 100000 + b + 40000;
  let L = townTnear.get(id);
  if (!L) {
    if (townTnear.size > 3000) townTnear.clear();
    L = [];
    const x0 = a * TOWN_TC - TOWN_FAR,
      y0 = b * TOWN_TC - TOWN_FAR,
      x1 = x0 + TOWN_TC + 2 * TOWN_FAR,
      y1 = y0 + TOWN_TC + 2 * TOWN_FAR;
    townEach(x0 - 160, y0 - 100, x1 + 160, y1 + 100, q => {
      for (const o of q.box) if (o.x + o.hx > x0 && o.x - o.hx < x1 && o.y + o.hy > y0 && o.y - o.hy < y1) L.push(o);
    });
    townTnear.set(id, L);
  }
  let s = TOWN_FAR;
  for (const o of L) {
    const d = townBoxSd(o, x, y);
    if (d < s) s = d;
  }
  return s;
}

// ---------- 广场舞 ----------
export const townStage = (b: TownBlock) => ({ x: b.x, y: b.y + 72 });
// 最近的那块跳舞的场地
export function townDance(x: number, y: number) {
  let best = 1e9,
    at = { x: 0, y: 0 };
  townEach(x - TWN.px, y - TWN.py, x + TWN.px, y + TWN.py, b => {
    if (b.k !== 2) return;
    const s = townStage(b),
      d = Math.hypot(s.x - x, s.y - y);
    if (d < best) {
      best = d;
      at = s;
    }
  });
  return { ...at, d: best };
}

// ---------- 开局 ----------
export type TownGuard = {
  x: number;
  y: number;
  r: number;
  el: number;
  id: number;
  k: string;
  // 追人、闻着香味去吃、吃、被大妈拉住、去追年兽、走了
  st: 'chase' | 'smell' | 'eat' | 'talk' | 'nian' | 'leave';
  t: number; // 这个状态过了几秒
  run: number; // 追了几秒
  face: number;
  walk: number;
  stop: number; // 掏本子，站住
  cool: number;
  notes: number;
  say: string;
  sayT: number;
  line: number;
  next: number;
  food: any;
  at: { x: number; y: number };
  a: number;
};
function townStart() {
  P.tw = {
    al: 0, // 警戒值
    n: 0, // 物业因为警戒值来过几次
    seen: {} as Record<string, number>, // 每种火药上次算的时间
    warn: 0,
    car: new Map<number, { t: number }>(), // 响过的车，t 是响了多久
    g: null as TownGuard | null,
    hush: 0,
    fx: [] as any[],
    s: 0,
    alarms: 0,
    out: {} as Record<string, number>, // 每次是怎么收场的，测试用
    fined: 0,
    when: [] as number[], // 几秒时来的
    nianT: 0,
  };
}
export const townFx = (k: string, x: number, y: number, l: number, o = {}) => {
  if (P.tw.fx.length < 60) P.tw.fx.push({ k, x, y, t: 0, l, s: ++P.tw.s, ...o });
};
function townSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime,
    L = (townSfx as any).at || ((townSfx as any).at = {});
  if (t - (L[k] ?? -9) < (k === 'alarm' ? 0.9 : 0.12)) return;
  L[k] = t;
  // 汽车警报：高低两个音来回，短短一串，声音压低
  if (k === 'alarm') for (let i = 0; i < 6; i++) tone(i % 2 ? 740 : 988, t + i * 0.13, 0.12, 0.035, 'triangle');
  if (k === 'whistle') for (const d of [0, 0.22]) tone(2100, t + d, 0.16, 0.03, 'sine', 2350);
  if (k === 'horn') [523, 659].forEach((f, i) => tone(f, t + i * 0.12, 0.2, 0.05, 'triangle'));
  if (k === 'pen') for (let i = 0; i < 4; i++) tone(2600 + 300 * (i % 2), t + i * 0.06, 0.04, 0.012, 'sawtooth', 1500);
  if (k === 'hop') tone(230, t, 0.12, 0.09, 'triangle', 90);
}
// 翻滚落在花坛或车上，蹦下来时扬一点叶子和灰
function townSplash(x: number, y: number, big: number) {
  townFx('puff', x, y, 0.4, { big });
  if (big >= 0.4) townSfx('hop');
}

// ---------- 警戒值 ----------
export const townNian = () => BS.some(b => b.fin && b.hp > 0);
function townHeat(n: number) {
  const w = P.tw;
  // 他已经来了，或者年兽在场，就不涨
  if (w.g || townNian()) return;
  w.al = Math.min(TWN.max, w.al + n * TWN.again ** w.n);
  if (w.al >= TWN.soon && !w.warn) {
    w.warn = 1;
    note(TOWN_TXT.soon, 22);
  }
}
const townHeatOnce = (k: string, n: number, gap: number) => {
  const L = P.tw.seen;
  if (T - (L[k] ?? -99) < gap && T >= L[k]) return;
  L[k] = T;
  townHeat(n);
};
// 离他太近，或者刚被罚过：火药武器不响。weapons.ts 每件武器开火前问一次
export function townHush(k: string) {
  if (!TOWN_GUN[k]) return false;
  const { hush, g } = P.tw as { hush: number; g: TownGuard };
  return hush > 0 || (!!g && g.st !== 'leave' && g.st !== 'nian' && Math.hypot(g.x - P.x, g.y - P.y) < TWN.quiet);
}

// ---------- 汽车警报 ----------
// self 为真表示不是玩家弄响的（Boss 撞的），不涨警戒值
export function townAlarm(c: TownCar, self = false) {
  const w = P.tw;
  if (w.car.has(c.id)) return false;
  w.car.set(c.id, { t: 0 });
  w.alarms++;
  near(c.x, c.y, TWN.almR, e => {
    if (e.boss) return;
    if (e.el > 2) e.slow = Math.max(e.slow, TWN.almSlow);
    else e.stun = Math.max(e.stun, TWN.almStun);
  });
  townFx('ring', c.x, c.y - 20, 0.6);
  if (mapSeen(c.x, c.y, 80)) townSfx('alarm');
  if (!self) townHeatOnce('alarm', TWN.alarm, TWN.almEvery);
  return true;
}
const townCarHit = (c: TownCar, x: number, y: number, r: number) => {
  // 车身比占地的那一块高，往上多算一截
  const dx = Math.max(0, Math.abs(x - c.x) - c.hx),
    dy = Math.max(0, y > c.y ? y - c.y - c.hy : c.y - c.hy - 34 - y);
  return dx * dx + dy * dy < r * r;
};
function townCarsStep(dt: number) {
  const w = P.tw;
  for (const [id, o] of w.car) if ((o.t += dt) > TWN.almCd) w.car.delete(id);
  const L: TownCar[] = [];
  townEach(P.x - W / 2 - 200, P.y - H / 2 - 200, P.x + W / 2 + 200, P.y + H / 2 + 200, b => {
    for (const c of b.cars) if (mapSeen(c.x, c.y, 90) && !w.car.has(c.id)) L.push(c);
  });
  // 每次爆炸只看一遍；飞着的爆竹打到车也算
  for (const f of FX) {
    if (f.k !== 'boom' || f.tw) continue;
    f.tw = 1;
    if (f.l === 0.26) townHeatOnce('string', TWN.str, 3); // 院里的鞭炮串
    if (f.l === 0.3) townHeatOnce('cracker', TWN.gun, TWN.every); // 一挂鞭
    for (const c of L) if (townCarHit(c, f.x, f.y, f.r * 0.9)) townAlarm(c);
  }
  for (const b of B) {
    if ((b.k !== 'cracker' && b.k !== 'firework' && b.k !== 'monkey') || b.small) continue;
    if (!b.tw) {
      b.tw = 1;
      townHeatOnce(b.k === 'monkey' ? 'firework' : b.k, TWN.gun, TWN.every);
    }
    if (b.k === 'cracker') for (const c of L) if (townCarHit(c, b.x, b.y, 6)) townAlarm(c);
  }
}

// ---------- 物业 ----------
export const townSay = (g: TownGuard, s: string, sec = 2.6) => {
  g.say = s;
  g.sayT = sec;
};
const townGuardGo = (g: TownGuard, st: TownGuard['st']) => {
  g.st = st;
  g.t = 0;
};
export function townGuardIn(st: TownGuard['st'] = 'chase') {
  const w = P.tw,
    n = ++w.s,
    // 从大妈那一头的反面来，好让人把他往那边引
    d = townDance(P.x, P.y),
    a = Math.atan2(P.y - d.y, P.x - d.x) + (hash(n, 3) - 0.5) * 1.2,
    [x, y] = mapPut(P.x + Math.cos(a) * (W / 2 + 50), P.y + Math.sin(a) * (H / 2 + 60));
  const g: TownGuard = (w.g = {
    x,
    y,
    r: 34,
    el: 0,
    id: n,
    k: 'guard',
    st,
    t: 0,
    run: 0,
    face: 1,
    walk: 0,
    stop: 0,
    cool: 2,
    notes: 0,
    say: '',
    sayT: 0,
    line: 0,
    next: 3.4,
    food: null,
    at: d,
    a: hash(n, 5) * TAU,
  });
  townSfx('horn');
  if (st === 'nian') townSay(g, TOWN_TXT.nian, 4);
  else {
    townSay(g, TOWN_TXT.first, 3);
    note(TOWN_TXT.come, 24);
  }
  return g;
}
function townGuardLeave(g: TownGuard, why: string, s: string) {
  P.tw.out[why] = (P.tw.out[why] || 0) + 1;
  townGuardGo(g, 'leave');
  g.a = Math.atan2(g.y - P.y, g.x - P.x);
  townSay(g, s, 3);
}
// 追上了：罚一点钱，火药停一会儿
function townGuardCatch(g: TownGuard) {
  const w = P.tw,
    pay = Math.floor(Math.min(townFineMax(), P.money * TWN.fine + g.notes * TWN.note, P.money));
  w.hush = TWN.hush;
  w.fined++;
  townFx('ticket', P.x, P.y - 40, 1.6);
  townSfx('pen');
  const ban = Object.keys(P.wp).some(k => TOWN_GUN[k]) ? `，爆竹烟花停 ${TWN.hush} 秒` : '';
  if (pay > 0) {
    P.money -= pay;
    note(`罚款 ${pay} 铜钱${ban}`, 26);
    townGuardLeave(g, 'fined', TOWN_TXT.fined);
  } else {
    note(`没钱，写检讨${ban}`, 26);
    townGuardLeave(g, 'fined', TOWN_TXT.poor);
  }
}
// 打不了他：碰到了他就掏出本子
function townGuardHit(g: TownGuard) {
  if (g.cool > 0 || g.st === 'leave' || g.st === 'talk') return;
  const x = g.x,
    y = g.y - 6,
    on = (o, r: number) => (o.x - x) ** 2 + (o.y - y) ** 2 < r * r;
  if (
    !B.some(b => b.t >= 0 && !b.dead && b.k !== 'firework' && b.k !== 'monkey' && on(b, 20 + (b.r || 6))) &&
    !FX.some(f => (f.k === 'boom' && on(f, f.r)) || (f.k === 'zap' && on(f, f.r + 14))) &&
    !P.lan.some(l => (l[0] - x) ** 2 + (l[1] - y) ** 2 < 34 ** 2)
  )
    return;
  g.cool = TWN.noteGap;
  g.stop = TWN.noteStop;
  g.notes++;
  townSay(g, TOWN_TXT.note[(g.notes - 1) % TOWN_TXT.note.length], 1.8);
  townSfx('pen');
}
function townGuardMove(g: TownGuard, x: number, y: number, v: number, dt: number, me = false) {
  const ox = g.x;
  mapGo(g, x, y, v, dt, me);
  if (Math.abs(g.x - ox) > 0.3 && Math.abs(x - g.x) > 8) g.face = Math.sign(x - g.x);
  g.walk += dt;
}
function townGuardNian(g: TownGuard, dt: number) {
  const b = nianBosses()[0];
  if (!b) {
    townGuardLeave(g, 'nian', TOWN_TXT.nianBye);
    return;
  }
  // 围着它转
  g.a += dt * 0.7;
  const R = b.r + 78,
    tx = b.x + Math.cos(g.a) * R,
    ty = b.y + Math.sin(g.a) * R * 0.8,
    m = Math.hypot(tx - g.x, ty - g.y);
  if (m > 10) townGuardMove(g, tx, ty, Math.min(TWN.nianSp * (m > 420 ? 1.7 : 1), m / dt), dt);
  g.face = Math.sign(b.x - g.x) || 1;
  if (m < 130 && !(b.flee > 0) && (g.next -= dt) <= 0) {
    g.next = TWN.nianEvery;
    const L = TOWN_TXT.nianMore;
    if (g.line) townSay(g, L[(g.line - 1) % L.length], 2.6);
    g.line++;
    const n = fearAdd(b, TWN.nianFear);
    say(`怕登记！恐惧 +${Math.round(n)}`, b.x, b.y - b.r - 40, '#ffe08a', 20);
    townSfx('whistle');
    townFx('ring', g.x, g.y - 20, 0.5);
  }
}
function townGuardStep(dt: number) {
  const w = P.tw,
    g: TownGuard = w.g;
  // 年兽登场：他总算看见了
  if (townNian()) {
    w.nianT += dt;
    if (g && g.st !== 'nian') {
      townGuardGo(g, 'nian');
      g.next = 2;
      g.line = 0;
      townSay(g, TOWN_TXT.nian, 4);
      note(`“${TOWN_TXT.nian}”`, 26);
    } else if (!g && w.nianT > TWN.nianIn) {
      townGuardIn('nian').next = 2;
      note(`“${TOWN_TXT.nian}”`, 26);
    }
  } else w.nianT = 0;
  if (!w.g) {
    if (w.al >= TWN.max) {
      w.al = 0;
      w.warn = 0;
      w.n++;
      w.when.push(Math.round(T));
      townGuardIn();
    }
    return;
  }
  if (!g) return;
  g.t += dt;
  g.sayT -= dt;
  g.cool -= dt;
  g.stop -= dt;
  townGuardHit(g);
  // 妖怪也怕他：一圈里的都绕着走，不受伤
  near(g.x, g.y, TWN.shy, e => {
    if (e.boss || townMapFixed(e)) return;
    const dx = e.x - g.x,
      dy = e.y - g.y,
      m = Math.hypot(dx, dy) || 1,
      k = Math.min(TWN.shy + e.r - m, TWN.shyV * dt),
      s = e.id % 2 ? 0.5 : -0.5;
    if (k <= 0) return;
    e.x += (dx / m - (dy / m) * s) * k;
    e.y += (dy / m + (dx / m) * s) * k;
  });
  if (g.st === 'nian') return townGuardNian(g, dt);
  const m = Math.hypot(P.x - g.x, P.y - g.y),
    v = speed() * TWN.sp;
  if (g.st === 'leave') {
    // 腿脚快一点，别赖在画面里
    if (g.t > 0.7) townGuardMove(g, g.x + Math.cos(g.a) * 200, g.y + Math.sin(g.a) * 200, 190, dt);
    if ((!mapSeen(g.x, g.y, 50) && g.t > 1) || g.t > 14) w.g = null;
    return;
  }
  if (g.st === 'talk') {
    if (g.t > TWN.talk) {
      townGuardLeave(g, 'dance', TOWN_TXT.talkBye);
      return;
    }
    const tx = g.at.x + 6,
      ty = g.at.y + 4;
    if (Math.hypot(tx - g.x, ty - g.y) > 8) townGuardMove(g, tx, ty, 170, dt);
    if ((g.next -= dt) <= 0) {
      g.next = 1.5;
      const i = g.line++;
      if (i % 2) townSay(g, TOWN_TXT.talkMe[(i >> 1) % 3], 1.4);
      else {
        g.sayT = 0;
        townFx('aunt', g.at.x + (i % 4 ? 84 : -84), g.at.y - 58, 1.4, { s: TOWN_TXT.talkAunt[(i >> 1) % 3] });
      }
    }
    return;
  }
  if (g.st === 'eat') {
    if (g.t > TWN.eat) townGuardLeave(g, 'food', TOWN_TXT.eat);
    return;
  }
  g.run += dt;
  // 路过广场舞就走不掉了
  const d = townDance(g.x, g.y);
  if (d.d < TWN.danceR) {
    townGuardGo(g, 'talk');
    g.at = { x: d.x, y: d.y };
    g.next = 0;
    g.line = 0;
    note('大妈把物业拉住了！', 26);
    return;
  }
  // 地上有吃的，先去吃
  if (g.st === 'chase') {
    let best = TWN.smell;
    for (const q of GEM) {
      const k = Math.hypot(q.x - g.x, q.y - g.y);
      if (FOOD[q.k] && !q.air && !q.fly && k < best) {
        best = k;
        g.food = q;
      }
    }
    if (best < TWN.smell) {
      townGuardGo(g, 'smell');
      townSay(g, TOWN_TXT.smell, 2);
    }
  }
  if (g.st === 'smell') {
    const q = g.food;
    if (!GEM.includes(q) || q.fly || g.t > 6) townGuardGo(g, 'chase');
    else {
      townGuardMove(g, q.x, q.y, v, dt);
      if (Math.hypot(q.x - g.x, q.y - g.y) < 24) {
        setGEM(GEM.filter(o => o !== q));
        townGuardGo(g, 'eat');
        g.sayT = 0;
        spark(q.x, q.y, 8, ['#ffe9a8', '#fff'], 120);
      }
    }
    return;
  }
  if (m < TWN.catchR && !(P.dash > 0) && !P.mp.hop) {
    townGuardCatch(g);
    return;
  }
  if (g.run >= TWN.sec) {
    townGuardLeave(g, 'away', TOWN_TXT.give[w.n % 2]);
    note('物业走了', 24);
    return;
  }
  if ((g.next -= dt) <= 0) {
    g.next = 4.2;
    townSay(g, TOWN_TXT.chase[g.line++ % TOWN_TXT.chase.length]);
    if (g.line % 2) townSfx('whistle');
  }
  if (!(g.stop > 0)) townGuardMove(g, P.x, P.y, m > 480 ? Math.max(v, speed()) : v, dt, true);
}
// 事件里的角色自己走，不归物业管
const townMapFixed = e => e.held || e.skw > T - 0.1 || e.snatch;

function townStep(dt: number) {
  const w = P.tw;
  w.hush = Math.max(0, w.hush - dt);
  townCarsStep(dt);
  townGuardStep(dt);
  for (const f of w.fx) f.t += dt;
  w.fx = w.fx.filter(f => f.t < f.l);
}
// Boss 直接从车上踩过去，把警报踩响
function townBoss(b) {
  const fy = b.y + b.r * 0.9;
  if (townSd(b.x, fy) > 6) return;
  townEach(b.x - 100, b.y - 100, b.x + 100, b.y + 200, q => {
    for (const c of q.cars) if (townCarHit(c, b.x, fy, 10)) townAlarm(c, true);
  });
}
// 跨年、倒下、练功房跳时间：人和警报都收走
export function townStop() {
  if (!P?.tw) return;
  P.tw.g = null;
  P.tw.car.clear();
  P.tw.fx = [];
  P.tw.hush = P.tw.al = P.tw.warn = P.tw.nianT = 0;
}
// 顶栏的小牌子：警戒值，或者火药还要停几秒
const townChip = (icon: (k: string) => string) => {
  const w = P.tw;
  if (w.hush > 0) return `<span class="twban"><img alt="" src="${icon('townBan')}">火药停 ${Math.ceil(w.hush)}</span>`;
  if (w.g) return `<span class="twhot"><img alt="" src="${icon('townGuard')}">物业来了</span>`;
  const n = Math.floor(w.al);
  return `<span class="${n >= TWN.soon ? 'twhot' : ''}"><img alt="" src="${icon('townGuard')}">警戒 <i class="twbar"><u style="width:${n - (n % 4)}%"></u></i></span>`;
};
// 快速体验：站在花园和广场舞之间，警戒值快满了
export function townTour() {
  P.x = 640;
  P.y = 40;
  P.tw.al = 97;
  P.tw.warn = 1;
}
export const townMap: MapDef = {
  n: '现代小区',
  dry: true,
  sd: townSd,
  start: townStart,
  step: townStep,
  boss: townBoss,
  splash: townSplash,
  hush: townHush,
  stop: townStop,
  chip: townChip,
  ground: (cx, cy) => townGround(cx, cy),
  glow: (cx, cy) => townGlow(cx, cy),
  top: () => townTop(),
  lights: add => townLights(add),
  noLamp: (x, y, w) => townNoLamp(x, y, w),
  list: () => townList(),
  put: o => townPut(o),
  screen: (cx, cy) => townScreen(cx, cy),
};
