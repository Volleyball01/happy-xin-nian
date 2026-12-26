// 开局与属性计算
import {
  W,
  setW,
  H,
  setH,
  S,
  setS,
  P,
  setP,
  E,
  setE,
  setB,
  setEB,
  setHZ,
  setFX,
  setGEM,
  PT,
  setPT,
  TX,
  setTX,
  BS,
  setBS,
  setZN,
  setAL,
  setOB,
  T,
  setT,
  rn,
  grid,
  M,
} from './state';
import { cv } from './dom';
import { R, pick, TAU } from './util';
import { SY } from './data-gear';
import { CH, DF, ACH } from './data-world';
import { sfx } from './audio';
import { save, syncSave } from './save';
import { qualStartRun } from './quality';
import { Q, qualNow } from './quality-ui';
import { cpNew } from './couplet';
import { doorNew } from './door';
import { fuNew } from './fu';
import { yrNew } from './yuanri';
import { zdNew, zdOpen, zdCharge, zdRoll, zdTough } from './zodiac';
import { PARADE } from './parade-data';
import { POT } from './happen4-data';
import { roleNew, rolePw, roleSpeed } from './roles';
import { fortuneBag } from './money';
// 这两行要放在最后：神明和新怪会引用很多模块，放前面会打乱初始化顺序
import { foesNew, foeLuck, foeCd, foeSpeed } from './foes';
import { omenCd } from './omen';
import { lotCd } from './lot';
import { godLuck, godSpeed } from './gods';

export const syn = i => P.wp[SY[i][0]] >= 3 && P.wp[SY[i][1]] >= 3;
export function resize() {
  const d = Math.min(devicePixelRatio || 1, qualNow() >= 2 ? 1 : 2),
    w = innerWidth || 900,
    h = innerHeight || 700;
  setS(Math.sqrt(w * h) / 800);
  setW(w / S);
  setH(h / S);
  cv.width = w * d;
  cv.height = h * d;
  setS(S * d);
}
export function reset(daily?) {
  qualStartRun(Q);
  setT(0);
  setE([]);
  setB([]);
  setEB([]);
  setHZ([]);
  setFX([]);
  setGEM([]);
  setPT([]);
  setTX([]);
  setBS([]);
  setZN([]);
  setAL([]);
  setOB([]);
  const ch = daily ? 'lion' : M.ch,
    mu = daily ? {} : M.up,
    hp = CH[ch].hp + 10 * (mu.hp || 0);
  setP({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hp,
    mhp: hp,
    ch,
    mu,
    daily,
    df: DF[daily ? 0 : M.df],
    face: 1,
    walk: 0,
    inv: 0,
    dash: 0,
    dcd: 0,
    chg: 1,
    dx: 1,
    dy: 0,
    xp: 0,
    need: 5,
    lv: 1,
    pend: 0,
    kills: 0,
    rr: 3 + (mu.rr || 0),
    wp: {},
    ps: {},
    sk: {},
    up: {},
    cd: {},
    evo: {},
    dmg: {},
    bf: {},
    syn: {},
    m: 1,
    q: [],
    spawn: 0,
    th: 0,
    fo: 0,
    shake: 0,
    won: false,
    sh: 0,
    rev: 0,
    ult: 0,
    money: 0,
    nf: 18,
    ni: 32,
    nm: 26,
    nofood: 0,
    rage: 1,
    seg: [],
    rolls: 0,
    cai: 0,
    bossK: 0,
    paid: 0,
    shopSpent: 0,
    luxN: 0,
    mkAt: 0,
    maxW: 1,
    lan: [],
    dbuf: 0,
    eat: 0,
    runDone: 0,
    mood: 0, // 年味，数值见 night.ts
    moodOn: false,
    moodN: 0,
    moodHit: -1e9,
    gd: {}, // 场上的神明，见 gods.ts
    gk: {},
    map: '', // 当前地图，空串是老家院子，见 map.ts
  });
  P.bag = fortuneBag(rn.ev);
  foesNew(); // 这局会来哪几种小鬼，见 foes.ts
  P.cp = cpNew(daily); // 春联，见 couplet.ts
  P.door = doorNew();
  P.fu = fuNew();
  P.yr = yrNew();
  P.zo = zdNew(zdOpen() ? M.zo : ''); // 生肖，见 zodiac.ts
  roleNew(ch); // 龙身、灶具、跟班，见 roles.ts
}
// 从暂停或面板回来时的 0.6 秒保护；6 秒内只给一次，反复暂停刷不出无敌
export const guard = () => {
  if (T < (P.safeT || 0)) return;
  P.inv = Math.max(P.inv, 0.6);
  P.safeT = T + 6;
};
export const need = l => Math.round(3 + l * 1.9 + l * l * 0.13);
export const u = k => P.up[k] || 0,
  ps = k => P.ps[k] || 0,
  sk = k => P.sk[k] || 0,
  bf = k => P.bf[k] > 0;
export const pw = () =>
  (1 + 0.1 * ps('fu') + 0.05 * u('atk') + 0.04 * (P.mu.atk || 0)) *
  (bf('shengshang') ? 2 : 1) *
  (bf('wine') ? 1.5 : 1) *
  (P.warm ? POT.atk : 1) * // 围着火锅
  P.rage *
  rolePw();
export const area = () => (1 + 0.09 * ps('gourd')) * (P.ch === 'smith' ? 1.25 : 1),
  cdr = () => (1 - 0.07 * ps('clock')) * (P.inParade ? 1 - PARADE.cd : 1) * foeCd() * Math.max(omenCd(), lotCd()); // 跟着庙会巡游队更快
export const luck = () =>
  1 + 0.12 * ps('rope') + 0.1 * u('luck') + 0.05 * (P.mu.luck || 0) + (bf('zuzong') ? 0.6 : 0) + godLuck() + foeLuck();
export const crit = () => 0.03 + 0.03 * ps('rope') + 0.04 * u('crit');
export const speed = () =>
  160 *
  CH[P.ch].sp *
  (1 + 0.1 * ps('shoes') + 0.03 * u('spd') + 0.02 * (P.mu.spd || 0)) *
  (bf('candy') ? 1.4 : 1) *
  roleSpeed() *
  godSpeed() *
  foeSpeed();
// 以下几项由宝物和神明决定，拾取、掉血回复和大招充能共用
export const ultRate = () => (1 + 0.08 * ps('wind')) * zdCharge(),
  pickMul = () => 1 + 0.3 * ps('bowl'),
  xpMul = () => (1 + 0.08 * ps('bowl')) * (bf('zuzong') ? 1.6 : 1),
  regen = () => 0.3 * ps('dump') + (bf('laba') ? P.mhp * 0.035 : 0);
export const size = () => 1 + 0.12 * (u('big') - u('small'));
export const maxChg = () => 1 + sk('roll2'),
  rollCd = () => 1.8 * (1 - 0.12 * sk('rollcd')) * (1 - 0.08 * ps('wind')) * zdRoll();
export const armor = () => 0.94 ** ps('lock') * 0.96 ** u('arm') * (bf('zuzong') ? 0.5 : 1) * zdTough();
// 提示类飘字：一直显示
export const say = (s, x, y, c = '#fff', z = 15) => {
  TX.push({ s, x, y, c, z, t: 0 });
};
// 伤害数字：同屏最多 HIT_MAX 个，后期一秒几千次命中，全画出来又糊又卡。满了以后暴击顶掉最早的普通数字，普通的不再加
export const HIT_MAX = 60;
export const sayHit = (s, x, y, c, z, cr) => {
  let n = 0,
    old = -1;
  for (let i = 0; i < TX.length; i++)
    if (TX[i].hit) {
      n++;
      if (old < 0 && TX[i].hit === 1) old = i;
    }
  if (n >= HIT_MAX) {
    if (!cr || old < 0) return;
    TX.splice(old, 1);
  }
  TX.push({ s, x, y, c, z, t: 0, hit: cr ? 2 : 1 });
};
export const spark = (x, y, n, cols, v = 150) => {
  for (let i = 0; i < n && PT.length < 260; i++) {
    const a = R(0, TAU),
      q = R(v * 0.3, v);
    PT.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: R(2, 5), c: pick(cols), t: 0, l: R(0.25, 0.6), a });
  }
};
export const key = (x, y) => (Math.floor(x / 64) + 5e4) * 1e5 + Math.floor(y / 64) + 5e4;
export function near(x, y, r, fn) {
  for (let i = Math.floor((x - r - 30) / 64); i <= Math.floor((x + r + 30) / 64); i++)
    for (let j = Math.floor((y - r - 30) / 64); j <= Math.floor((y + r + 30) / 64); j++) {
      const c = grid.get((i + 5e4) * 1e5 + j + 5e4);
      if (c) for (const e of c) if (e.hp > 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) fn(e);
    }
  for (const b of [...BS]) if (b.hp > 0 && (b.x - x) ** 2 + (b.y - y) ** 2 < (r + b.r) ** 2) fn(b);
}
export const nearest = (x, y, m = 520) => {
  let q = null,
    d = m * m;
  for (const e of E) {
    const k = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (k < d && e.hp > 0 && !e.nap) {
      d = k;
      q = e;
    }
  }
  return q;
};
// 睡着的瞌睡鬼不算，免得还没走近就被武器盯上
export const onScreen = e => !e.nap && Math.abs(e.x - P.x) < W / 2 && Math.abs(e.y - P.y) < H / 2;
// 提示停几秒：长句子多留一会儿
export const noteSec = (s: string) => (s.length > 20 ? 4.5 : 2.6);
export const note = (s, z = 26) => {
  P.note = { s, z, t: 0 };
};
export const heal = n => {
  n = Math.round(n);
  const h = Math.min(P.mhp, P.hp + n) - P.hp;
  if (h <= 0) return;
  P.hp += h;
  say('+' + Math.round(h), P.x, P.y - 40, '#9df0b0', 20);
};
export const ach = k => {
  if (P.lab) return;
  if (!M.ach[k] && !P.daily) {
    syncSave();
    if (M.ach[k]) return save(); // 另一个标签页已经拿到了
    M.ach[k] = 1;
    M.money += 100;
    save();
    note('成就：' + ACH[k][0], 24);
    sfx('evo');
  }
};
const achDay = () => {
  const d = new Date();
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
// 一局正常结算时记一次：连胜、连续倒年兽手里、当天局数。每日局和练功房不算。
export function runRecord(win: boolean, bossDeath = false) {
  if (P.lab || P.daily || P.runDone) return;
  P.runDone = 1;
  if (win) {
    M.winStreak = (M.winStreak || 0) + 1;
    M.bossStreak = 0;
    if (M.winStreak >= 2) ach('win2');
  } else {
    M.winStreak = 0;
    if (bossDeath) {
      M.bossStreak = (M.bossStreak || 0) + 1;
      ach('bossDie');
      if (M.bossStreak >= 5) ach('boss5');
    } else M.bossStreak = 0;
  }
  const d = achDay();
  if (!M.plays || typeof M.plays !== 'object') M.plays = { d: 0, n: 0 };
  if (M.plays.d !== d) M.plays = { d, n: 0 };
  M.plays.n = (M.plays.n || 0) + 1;
  if (M.plays.n >= 10) ach('day10');
}
export function ramHit() {
  if (P.lab || P.daily) return;
  M.ramSum = (M.ramSum || 0) + 1;
  if (M.ramSum >= 1000) ach('ram1000');
}
