// 拜年僵尸、年糕怪、熊孩子、镜妖，还有 7:00 的百鬼夜行：规则。画面在 foes-2-draw.ts，数值和文案在 foes-data.ts，接入在 foes.ts。
import type { FoeRule } from './foes';
import { foeR, foeRnd } from './foes';
import { W, H, P, E, EB, HZ, FX, T, rn } from './state';
import { R, pick, TAU } from './util';
import { FOES, FOE_EXTRA, PARADE_Q } from './foes-data';
import { calm } from './dom';
import { sfx } from './audio';
import { say, note, spark, size, bf } from './stats';
import { add, edge } from './spawn';
import { shoot } from './enemies';
import { ouch, boom, lvD } from './combat';
import { endDmDmg } from './endless';
import {
  jiangDraw,
  jiangGround,
  gaoDraw,
  bratDraw,
  mirrorDraw,
  mirrorGround,
  foe2Lower,
  foe2Upper,
} from './foes-2-draw';

// 整局里这几种妖怪自己的状态。都按 T 计时，不用另外累加
export const f2St = () =>
  (P.f2 ||= { toss: [], run: [], shard: [], gum: 0, gumSay: 0, par: null }) as {
    toss: any[]; // 飞在半空的鞭炮、烟花，和落地时要补的特效
    run: any[]; // 被打跑、正在逃的熊孩子
    shard: any[]; // 镜子碎片
    gum: number; // 粘脚到什么时候
    gumSay: number;
    par: any; // 正在走的百鬼夜行
  };

const jc = FOES.jiang.bow,
  bt = FOES.brat.toss,
  gm = FOES.gao,
  mr = FOE_EXTRA.jing.atk;
// 同时亮着的磕头圈、飞着的鞭炮有上限，一屏上百只时也躲得开
const JIANG_MAX = 3,
  TOSS_MAX = 5;
const dist = e => Math.hypot(e.x - P.x, e.y - P.y);

// ---------- 拜年僵尸 ----------
function jiangAct(e, dt: number, m: number) {
  e.bowCd = (e.bowCd ?? foeR(e, 0.6, 2)) - dt;
  if (e.rest > 0) e.rest -= dt;
  if (e.hz) {
    if ((e.bowT += dt) >= e.hz.l) {
      // 磕下去那一下：圈本身的伤害和爆开由 HZ 处理
      FX.push({ k: 'wave', x: e.x, y: e.y, r: jc.r, t: 0, l: 0.35, c: '#ffe08a' });
      e.hz = null;
      e.rest = jc.rest;
    }
    return;
  }
  if (e.bowCd > 0 || m > jc.near || e.air || bf('mist')) return;
  if (HZ.reduce((n, h: any) => n + (h.jg ? 1 : 0), 0) >= JIANG_MAX) return;
  e.bowCd = jc.cd;
  e.bowT = 0;
  e.hz = { x: e.x, y: e.y, r: jc.r, t: 0, l: jc.warn, d: endDmDmg(jc.d), jg: 1 };
  HZ.push(e.hz);
  if (Math.random() < 0.6) say('拜年啦', e.x, e.y - 40, '#ffe9a8', 16);
}
// 晕住、定住时这一拜作废
function jiangStop(e) {
  if (e.hz) {
    e.hz.done = true;
    e.hz = null;
  }
}
function jiangMove(e, dt: number, ux: number, uy: number, m: number, s: number): [number, number] {
  if (!s || e.hz || e.rest > 0) {
    if (!s) jiangStop(e);
    e.air = 0;
    e.ph = jc.hop;
    return [0, 0];
  }
  e.ph = ((e.ph ?? foeRnd(e)) + dt) % jc.gap;
  e.air = e.ph < jc.hop ? 1 : 0;
  // 只在腾空时走，均速和数值表一致
  const v = e.air ? (s * jc.gap) / jc.hop : 0;
  return [ux * v, uy * v];
}

// ---------- 年糕怪 ----------
function gaoAct(e, dt: number, m: number) {
  const st = f2St();
  if (m >= e.r + 13 * size() || P.dash > 0 || bf('mist')) return;
  // 只续时间，不叠加
  st.gum = T + gm.stick.sec;
  if (T > st.gumSay) {
    st.gumSay = T + 3;
    say('粘脚啦', P.x, P.y - 58, '#fffaf0', 17);
  }
}
function gaoDie(e) {
  // 出怪上限和 spawnTick 一样算，场上挤的时候少裂
  const cap = Math.min(330, 9 + T * 0.36 + Math.max(0, T - 300) * 0.5),
    n = (E.length >= cap ? 0 : E.length > cap * 0.8 ? 1 : gm.split) * (e.el > 2 ? 2 : 1), // 精英散得多
    a0 = foeR(e, 0, TAU);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU,
      q = add('gao2', e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 8);
    q.kx = Math.cos(a) * 260;
    q.ky = Math.sin(a) * 260;
  }
}

// ---------- 熊孩子 ----------
function bratMove(e, dt: number, ux: number, uy: number, m: number, s: number): [number, number] {
  if (m > bt.near) return [ux * s, uy * s];
  // 有河的地图不绕圈，走到位就站住，免得拐进水里
  if (P.map) return m > 210 ? [ux * s, uy * s] : [0, 0];
  const dir = e.id % 2 ? 1 : -1,
    k = Math.max(-1, Math.min(1, (m - 210) / 80)),
    x = -uy * dir + ux * k,
    y = ux * dir + uy * k,
    l = Math.hypot(x, y) || 1;
  return [(x / l) * s, (y / l) * s];
}
function bratAct(e, dt: number, m: number) {
  e.tc = (e.tc ?? foeR(e, 1, 2.4)) - dt;
  if (e.tc > 0 || m > bt.near || bf('mist')) return;
  const st = f2St();
  if (st.toss.filter(q => q.foe).length >= TOSS_MAX) return;
  e.tc = bt.cd;
  e.throwAt = T;
  const h = {
    x: P.x + (P.vx || 0) * 0.3 + foeR(e, -55, 55),
    y: P.y + (P.vy || 0) * 0.3 + foeR(e, -55, 55),
    r: bt.r,
    t: 0,
    l: bt.warn,
    d: 0, // 只画预警，炸由下面的 tossTick 来
  };
  HZ.push(h);
  st.toss.push({ h, sx: e.x, sy: e.y - 12, sp: 'cracker', foe: bt.foe, d: bt.d });
}
const BRAT_CRY = ['我告诉我妈！', '你等着！', '呜哇——', '不跟你玩了！'];
function bratDie(e) {
  const run = f2St().run;
  if (run.length >= 6) run.shift();
  const a = Math.atan2(e.y - P.y, e.x - P.x);
  run.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, t0: T, s: pick(BRAT_CRY), z: e.z });
}
// 鞭炮和烟花飞到头
function tossTick() {
  const st = f2St();
  st.toss = st.toss.filter(q => {
    const h = q.h;
    if (!h.done) return HZ.includes(h); // 预警圈被清掉（驱散、Boss 倒下），这一发也作废
    if (q.zap) {
      FX.push({ k: 'zap', x: h.x, y: h.y, r: h.r, t: 0, l: 0.28, s: Array.from({ length: 7 }, () => R(-14, 14)) });
      sfx('zap');
    }
    if (q.foe) {
      boom(h.x, h.y, h.r, q.foe * lvD(), 'item');
      if (Math.hypot(h.x - P.x, h.y - P.y) < h.r + 8 * size()) ouch(endDmDmg(q.d) * P.df.dmg, 0, 'ring');
    }
    return false;
  });
}

// ---------- 镜妖 ----------
export const mirrorWeapon = () =>
  Object.keys(P.wp).sort((a, b) => (P.dmg[b] || 0) - (P.dmg[a] || 0) || P.wp[b] - P.wp[a])[0] || 'cracker';
const eShot = (e, a: number, v: number, r: number, k: string) => {
  shoot(e.x, e.y, a, v, mr.d * P.df.dmg, r);
  (EB[EB.length - 1] as any).mk = k;
};
const eRing = (x: number, y: number, r: number, delay = 0) => {
  const h = { x, y, r, t: -delay, l: mr.aim, d: endDmDmg(mr.d) };
  HZ.push(h);
  return h;
};
// 九种武器各一个简化版。出手前 mr.aim 秒已经亮过图标和瞄准线
function mirrorFire(e) {
  const k = e.mk,
    a = e.ma,
    st = f2St();
  if (k === 'cracker') for (let i = -1; i <= 1; i++) eShot(e, a + i * 0.2, 250, 7, k);
  if (k === 'lantern') for (let i = 0; i < 10; i++) eShot(e, a + (i / 10) * TAU, 130, 8, k);
  if (k === 'gong') eRing(e.x, e.y, 170);
  if (k === 'thunder')
    for (let i = 0; i < 3; i++) {
      const h = eRing(P.x + (i ? foeR(e, -120, 120) : 0), P.y + (i ? foeR(e, -120, 120) : 0), 55, i * 0.15);
      st.toss.push({ h, zap: 1 });
    }
  if (k === 'scissors') for (const i of [-0.12, 0.12]) eShot(e, a + i, 300, 10, k);
  if (k === 'firework')
    for (let i = 0; i < 3; i++) {
      const h = eRing(P.x + (i ? foeR(e, -140, 140) : 0), P.y + (i ? foeR(e, -140, 140) : 0), 68, i * 0.12);
      st.toss.push({ h, sx: e.x, sy: e.y - 20, sp: 'firework' });
    }
  if (k === 'ironI')
    for (let i = 0; i < 7; i++) eShot(e, a + (i - 3) * 0.14 + foeR(e, -0.05, 0.05), foeR(e, 160, 260), 5, k);
  if (k === 'censer')
    for (let i = 0; i < 4; i++) {
      const d = 80 + i * 85,
        h = eRing(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 46, i * 0.2);
      st.toss.push({ h, smoke: 1 });
    }
  // 一根签子：五颗排成一条线
  if (k === 'skewer') for (let i = 0; i < 5; i++) eShot(e, a, 270 + i * 22, 6, k);
  sfx(k === 'gong' ? 'gong' : 'shot');
}
function mirrorAct(e, dt: number, m: number) {
  // 照妖镜照着它：愣住
  if (bf('mirror') && m < mr.daze) {
    e.stun = Math.max(e.stun, 0.3);
    e.aim = 0;
    if (T > (e.dazeSay || 0)) {
      e.dazeSay = T + 2;
      say('照出原形了', e.x, e.y - 50, '#cfeef5', 17);
    }
    return;
  }
  e.mcd = (e.mcd ?? 1.6) - dt;
  if (e.aim > 0) {
    if ((e.aim -= dt) <= 0) mirrorFire(e);
    return;
  }
  e.mk = mirrorWeapon();
  if (e.mcd > 0 || m > mr.see || bf('mist')) return;
  e.mcd = mr.cd;
  e.aim = mr.aim;
  e.ma = Math.atan2(P.y - e.y, P.x - e.x);
}
function mirrorMove(e, dt: number, ux: number, uy: number, m: number, s: number): [number, number] {
  if (e.aim > 0) return [0, 0];
  if (m > 260) return [ux * s, uy * s];
  return m < 170 && !P.map ? [-ux * s * 0.6, -uy * s * 0.6] : [0, 0];
}
function mirrorDie(e) {
  sfx('glass');
  P.shake = Math.max(P.shake, 0.4);
  spark(e.x, e.y, 30, ['#cfeef5', '#7ab8c4', '#fff'], 320);
  say('哗啦——', e.x, e.y - 30, '#cfeef5', 24);
  const sh = f2St().shard;
  for (let i = 0; i < (calm ? 6 : 14); i++) {
    const a = R(0, TAU),
      v = R(60, 240);
    sh.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t0: T, a, r: R(6, 12) });
  }
}

export const foes2 = (): Record<string, FoeRule> => ({
  jiang: {
    act: jiangAct,
    move: jiangMove,
    die: e => jiangStop(e),
    draw: jiangDraw,
    ground: jiangGround,
  },
  gao: { act: gaoAct, die: gaoDie, draw: gaoDraw },
  gao2: { act: gaoAct, draw: gaoDraw },
  brat: { act: bratAct, move: bratMove, die: bratDie, draw: bratDraw },
  jing: { act: mirrorAct, move: mirrorMove, die: mirrorDie, draw: mirrorDraw, ground: mirrorGround },
});

// ---------- 百鬼夜行 ----------
const PQ = PARADE_Q;
export function foeNight() {
  const dir = rn.en() < 0.5 ? 1 : -1;
  f2St().par = { dir, y: P.y, x0: P.x, n: 0, next: T, end: T + PQ.sec, boss: P.bossN || 0, list: [] };
  note('百鬼夜行！', 34);
  sfx('gong');
}
// 一排：中间打灯笼，两边混蝙蝠和这局抽中的小鬼
function paradeRow(p) {
  const x = P.x - p.dir * (W / 2 + 50),
    row = p.n++;
  for (let lane = -1; lane <= 1; lane++) {
    if (lane && row % 5 === 4) continue; // 队伍里留缺口，钻得过去
    if (!row && lane) continue; // 打头的只有举牌的一个
    const k = !row ? 'nian' : !lane ? (row % 2 ? 'ghost' : 'nian') : rn.en() < 0.5 ? 'bat' : pick2(P.foes),
      y = p.y + wave(p, x) + lane * PQ.lane,
      e = add(k, x - p.dir * Math.abs(lane) * 16, y) as any;
    // add 在有河的地图上会把怪挪上岸，队伍照样按路线走
    e.x = x;
    e.y = y;
    e.vx = p.dir * PQ.v;
    e.vy = 0;
    e.t = 0;
    e.march = { lane };
    if (!row) e.sign = 1;
    p.list.push(e);
  }
}
const pick2 = (a: string[]) => (a?.length ? a[(rn.en() * a.length) | 0] : 'nian');
const wave = (p, x: number) => Math.sin(((x - p.x0) / PQ.len) * TAU) * PQ.amp;
function paradeTick() {
  const st = f2St(),
    p = st.par;
  if (!p) return;
  // Boss 登场或收场：不再进人，队伍就地散开
  const stop = (P.bossN || 0) !== p.boss || P.winT > 0;
  if (!stop && p.n < PQ.rows && T >= p.next) {
    p.next = T + PQ.every;
    paradeRow(p);
  }
  p.list = p.list.filter(e => {
    if (e.hp <= 0) return false;
    // 挨了打、队伍散了、走过了头：离队追人
    if (stop || e.hp < e.mhp || T > p.end) {
      e.vx = e.vy = null;
      e.march = e.sign = null;
      return false;
    }
    e.t = Math.min(e.t, 15); // enemies() 里直线走满 16 秒会自己离队
    const ty = p.y + wave(p, e.x) + e.march.lane * PQ.lane;
    e.vy = Math.max(-90, Math.min(90, (ty - e.y) * 3));
    return true;
  });
  if (stop || (p.n >= PQ.rows && !p.list.length)) st.par = null;
}

// ---------- 镜妖带队 ----------
export function foeMirror() {
  const [x, y] = edge(),
    d = Math.hypot(x - P.x, y - P.y) || 1,
    ux = (x - P.x) / d,
    uy = (y - P.y) / d;
  // el 和同一时刻的精英一样
  add('jing', x, y, { el: T > 440 ? 15 : T > 240 ? 11 : 6, z: 1.5 });
  for (const side of [-1, 1])
    for (let i = 1; i <= PQ.wing; i++)
      add(
        i % 3 ? 'nian' : 'bat',
        x - uy * side * (i * 46 + 30) + ux * i * 10,
        y + ux * side * (i * 46 + 30) + uy * i * 10,
      );
  note('镜子里那位，咋跟你长得一模一样？！', 26);
  sfx('roar');
}

// 每帧一次
export function foe2Tick() {
  if (!P.f2) return;
  tossTick();
  paradeTick();
  // 回旋的剪刀：飞一段掉头
  for (const b of EB as any[])
    if (b.mk === 'scissors' && !b.turned && !b.own && b.t > 0.9) {
      b.turned = 1;
      b.vx *= -1;
      b.vy *= -1;
    }
  const st = f2St();
  st.run = st.run.filter(q => T - q.t0 < 1.6);
  st.shard = st.shard.filter(q => T - q.t0 < 0.8);
}
export const foe2Slow = () => (P.f2 && T < P.f2.gum ? gm.stick.sp : 1);
export const foe2Ground = () => foe2Lower();
export const foe2Top = () => foe2Upper();
