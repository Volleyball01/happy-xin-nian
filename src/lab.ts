// 练功房：全开的体验和测试模式，所有改动都不进入正式存档
import {
  mode,
  setMode,
  P,
  E,
  setE,
  grid,
  GEM,
  setGEM,
  BS,
  setBS,
  setEB,
  setHZ,
  setB,
  setZN,
  T,
  setT,
  setOpts,
  rn,
  setRn,
  M,
} from './state';
import { $ } from './dom';
import { clamp, clock, BOSS_AT } from './util';
import { icon } from './sprites';
import { WP, PS, SK, UP, evoName } from './data-gear';
import { FOOD, ITEM, GOD, CH, DF, THREAT, FORT } from './data-world';
import { nextMarketAt } from './money';
import { reset, maxChg, need, note } from './stats';
import { setLabSnap, hasLabSnap, restoreLabSnap } from './save';
import { audio } from './audio';
import { panel, close } from './panel';
import { ult, use } from './items';
import { fortune, threat, bossIn } from './spawn';
import { levelUp } from './upgrades';
import { slots } from './hud';
import { menu, dexHtml } from './menu';
import { galDress } from './gallery';
import { pauseBoard } from './pause-board';
import { quipTrigger } from './quips';
import { MOOD, moodAdd, moodRoar } from './night';
import { END_CFG } from './endless';
import { setFast } from './speed';
import { Q } from './quality-ui';
import { finaleStart } from './finale';
import { lfStart } from './lantern';
import { pcStop, pcForce } from './papercut';
import { rivalStop, rivalForce } from './rival';
import { happenStop, happenForce, happenButtons, HAPS } from './happen';
import { side2Force } from './happen2';
import { FEAR, nianBosses, nianFear, nianGears, nianLayerTo } from './nianfight';
import { CPS, CP_B, CP_L, CP_U, cpDrop, cpLoad, cpNorm, cpPair, cpTextL, cpTextU } from './couplet';
import { doorDrop, festClear, SEAL } from './door';
import { fuDrop, FU } from './fu';
import { yrLight, yrNew } from './yuanri';
import { ZD, ZOO, zdIcon, zdKeys, zdNorm, zdSet } from './zodiac';
import { roleNew, roleLabBtns, roleLabDo } from './roles';
import { tourAll, tourGear, tourList } from './tour';
import { MAP_N, MAP_TIP, mapNorm, mapStart } from './map';
import { BUILDS } from './guide-data';

export const labBosses: [string, string][] = [
  ['xi', '夕'],
  ['king', '祟'],
  ['poor4', '穷神'],
  ['boss', '年兽'],
  ['boss2', '年兽真身'],
];

const labUpMax = (k: string) => (UP[k].m >= 99 ? 20 : UP[k].m);
const labEvo = (k: string, v: any) => (Number(v) === 2 && WP[k].ev2 ? 2 : 1);
const labCopy = (x: any) => JSON.parse(JSON.stringify(x));
const labInt = (v: any, lo: number, hi: number, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : fb;
};
const labNum = (v: any, lo: number, hi: number, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
};

function labDefaultCfg(): any {
  return {
    ch: 'lion',
    df: 0,
    startMin: 0,
    wp: {},
    evo: {},
    ps: {},
    sk: {},
    up: {},
    cp: cpNorm(null),
    zo: '',
    zl: 0,
    map: '',
  };
}
function labNormCfg(raw: any): any {
  const o: any = labDefaultCfg();
  if (!raw || typeof raw !== 'object') return o;
  if (CH[raw.ch]) o.ch = raw.ch;
  o.df = labInt(raw.df, 0, DF.length - 1, 0);
  o.startMin = labNum(raw.startMin, 0, 60, 0);
  for (const k in WP) {
    const v = labInt(raw.wp && raw.wp[k], 0, 6, 0);
    if (v > 0) {
      o.wp[k] = v;
      if (v === 6 && raw.evo && raw.evo[k]) o.evo[k] = labEvo(k, raw.evo[k]);
    }
  }
  for (const k in PS) {
    const v = labInt(raw.ps && raw.ps[k], 0, 5, 0);
    if (v > 0) o.ps[k] = v;
  }
  for (const k in SK) {
    const v = labInt(raw.sk && raw.sk[k], 0, SK[k].m, 0);
    if (v > 0) o.sk[k] = v;
  }
  for (const k in UP) {
    const v = labInt(raw.up && raw.up[k], 0, labUpMax(k), 0);
    if (v > 0) o.up[k] = v;
  }
  if (o.up.small && o.up.big) delete o.up.big;
  o.cp = cpNorm(raw.cp);
  o.zo = zdNorm(raw.zo);
  o.zl = o.zo ? labInt(raw.zl, 0, ZD.max, 0) : 0;
  o.map = mapNorm(raw.map); // 旧配置没有这一项，就是老家院子
  return o;
}

let labCfg: any = {
    ch: 'lion',
    df: 0,
    startMin: 0,
    wp: {},
    evo: {},
    ps: {},
    sk: {},
    up: {},
    cp: null,
    zo: '',
    zl: 0,
    map: '',
  },
  labCfgLoaded = false;
let labOpenFlag = false;
let labTab = 'when';
let labMsg = '';

function labEnsureCfg() {
  if (labCfgLoaded) return;
  labCfgLoaded = true;
  try {
    labCfg = labNormCfg(JSON.parse(localStorage.getItem('nian2lab') || 'null'));
  } catch {
    labCfg = labDefaultCfg();
  }
}
function labSaveCfg() {
  labCfgLoaded = true;
  try {
    localStorage.setItem('nian2lab', JSON.stringify(labCfg));
  } catch {}
}

export function labIsOpen() {
  return labOpenFlag;
}

function labSyncCfgFromP() {
  const o = labNormCfg({ ...labCfg, wp: {}, evo: {}, ps: {}, sk: {}, up: {} });
  o.ch = labCfg.ch;
  o.df = labCfg.df;
  o.startMin = labCfg.startMin;
  for (const k in WP) {
    const v = labInt(P.wp && P.wp[k], 0, 6, 0);
    if (v > 0) {
      o.wp[k] = v;
      if (v === 6 && P.evo && P.evo[k]) o.evo[k] = labEvo(k, P.evo[k]);
    }
  }
  for (const k in PS) {
    const v = labInt(P.ps && P.ps[k], 0, 5, 0);
    if (v > 0) o.ps[k] = v;
  }
  for (const k in SK) {
    const v = labInt(P.sk && P.sk[k], 0, SK[k].m, 0);
    if (v > 0) o.sk[k] = v;
  }
  for (const k in UP) {
    const v = labInt(P.up && P.up[k], 0, labUpMax(k), 0);
    if (v > 0) o.up[k] = v;
  }
  if (o.up.small && o.up.big) delete o.up.big;
  o.cp = cpNorm(P.cp);
  o.zo = P.zo.k;
  o.zl = P.zo.lv;
  labCfg = o;
  labSaveCfg();
}

function labSetHpDelta(d: number) {
  P.mhp = Math.max(1, (Number.isFinite(P.mhp) ? P.mhp : 1) + d);
  if (d > 0) P.hp = (Number.isFinite(P.hp) ? P.hp : 0) + d;
  P.hp = Math.max(0, Math.min(P.mhp, Number.isFinite(P.hp) ? P.hp : 0));
}

export function labSetWp(k: string, v: any) {
  if (!WP[k] || !P) return;
  const nv = labInt(v, 0, 6, 0);
  if (nv <= 0) {
    delete P.wp[k];
    delete P.evo[k];
    if (P.cd) delete P.cd[k];
  } else {
    P.wp[k] = nv;
    if (nv < 6) delete P.evo[k];
  }
  labSyncCfgFromP();
}
export function labSetEvo(k: string, on: any) {
  if (!WP[k] || !P || P.wp[k] !== 6) return;
  if (Number(on)) P.evo[k] = labEvo(k, on);
  else delete P.evo[k];
  labSyncCfgFromP();
}
export function labSetPs(k: string, v: any) {
  if (!PS[k] || !P) return;
  const old = labInt(P.ps[k], 0, 5, 0),
    nv = labInt(v, 0, 5, 0);
  if (nv <= 0) delete P.ps[k];
  else P.ps[k] = nv;
  if (k === 'dump' && nv !== old) labSetHpDelta((nv - old) * 20);
  labSyncCfgFromP();
}
export function labSetSk(k: string, v: any) {
  if (!SK[k] || !P) return;
  const old = labInt(P.sk[k], 0, SK[k].m, 0),
    nv = labInt(v, 0, SK[k].m, 0);
  if (nv <= 0) delete P.sk[k];
  else P.sk[k] = nv;
  if (k === 'roll2' && nv !== old) {
    const next = (Number.isFinite(P.chg) ? P.chg : 0) + (nv - old);
    P.chg = Math.max(0, Math.min(maxChg(), next));
  }
  labSyncCfgFromP();
}
export function labSetUp(k: string, v: any) {
  if (!UP[k] || !P) return;
  const old = labInt(P.up[k], 0, labUpMax(k), 0),
    nv = labInt(v, 0, labUpMax(k), 0);
  if (nv <= 0) delete P.up[k];
  else P.up[k] = nv;
  if (k === 'hp' && nv !== old) labSetHpDelta((nv - old) * 15);
  if (nv > 0 && UP[k].no) delete P.up[UP[k].no];
  labSyncCfgFromP();
}

// 跳到某一刻接着玩：清掉场上的妖怪和旧阶段的状态。dm 为真时直接进死斗
let labWhenMin: any = null;
function labJump(t: number, dm?: any) {
  happenStop();
  pcStop();
  rivalStop();
  P.lf = null; // 正逛着元宵灯会也停
  P.q = []; // 旧场景排着队的开剪、刮奖、电话都不算了
  grid.clear();
  setE([]);
  setBS([]);
  setEB([]);
  setHZ([]);
  setB([]);
  setZN([]);
  setGEM(GEM.filter(q => q.k !== 'fu' && q.k !== 'couplet')); // 到点会再掉，别攒成两张
  festClear();
  Object.assign(P, {
    nian: null,
    nianAway: 0,
    note: null,
    show: null,
    sun: 0,
    end: null,
    dawn: false,
    dm: 0,
    winT: 0,
    wx: null,
    // 记着时刻的：愣神、粘脚、欠条、掉到一半的东西、睡着的瞌睡鬼
    jx: null,
    jxDaze: 0,
    f2: null,
    f1Dice: null,
    gang: null,
    p4: null,
    napC: {},
    napT: 0,
    napAt: 0,
    bratAt: 0,
    om: null,
    lot: null,
  });
  P.won = false;
  P.wonAt = 0;
  labSeek(t);
  // 记着时刻的冷却按新时间重算，往回跳才不用干等
  Object.assign(P, {
    moodHit: -1e9,
    qkt: -9,
    glow: null,
    nofood: 0,
    nf: Math.min(P.nf, t + 18),
    ni: Math.min(P.ni, t + 32),
    nm: Math.min(P.nm, t + 26),
  });
  if (dm) {
    P.dawn = true;
    P.dm = END_CFG.dawnAt;
  }
  labWhenMin = null;
  labResume();
}
export function labSeek(toT: any) {
  const t = labNum(toT, 0, 86400, T);
  setT(t);
  if (t > BOSS_AT) {
    if (!P.won) {
      P.won = true;
      P.wonAt = BOSS_AT;
    } else if (!(P.wonAt > 0)) P.wonAt = BOSS_AT;
    P.winT = 0;
  }
  const wonAt = P.won && P.wonAt > 0 && P.wonAt <= t ? P.wonAt : BOSS_AT;
  let n = 0;
  while (n < THREAT.length && THREAT[n][0] < t) n++;
  if (n < THREAT.length) P.th = n;
  else if (P.won) P.th = Math.max(THREAT.length, THREAT.length - 1 + Math.ceil((t - wonAt) / 32));
  else P.th = THREAT.length;
  let f = 0;
  while (f < FORT.length && FORT[f] < t) f++;
  if (f < FORT.length) P.fo = f;
  else if (P.won) P.fo = Math.max(FORT.length, FORT.length - 1 + Math.ceil((t - wonAt) / 55));
  else P.fo = FORT.length;
  P.mkAt = P.won ? nextMarketAt(t) : 0;
  P.spawn = 0.32;
}

export function labExit() {
  labOpenFlag = false;
  happenStop();
  pcStop();
  rivalStop();
  if (P) festClear();
  if (hasLabSnap()) {
    // 倍速和自动降过的画质不带进正式对局
    setFast(1);
    Q.level = 0;
  }
  if (P && P.lab) P.lab = 0;
  restoreLabSnap();
}

export function labSetup() {
  labPeek = '';
  labEnsureCfg();
  if (!hasLabSnap()) setLabSnap(labCopy(M));
  labOpenFlag = false;
  setMode('menu');
  setOpts([]);
  labMsg = '';
  panel('练功房', '随便配，随便试，不记入正式存档', {
    html: labSetupHtml(),
    acts: [
      ['开始练功', labStart],
      ['全图鉴', labDex, 1],
      ['返回主菜单', labToMenu, 1],
    ],
  });
}
function labDex() {
  panel('全图鉴', '这里全部显示，不影响正式图鉴', {
    html: dexHtml(true),
    back: labSetup,
    acts: [['返回', labSetup]],
  });
  galDress();
}
export function labToMenu() {
  labExit();
  reset();
  menu();
}
export function labReconfig() {
  labOpenFlag = false;
  labExit();
  labSetup();
}

export function labStart() {
  audio();
  labEnsureCfg();
  if (!hasLabSnap()) setLabSnap(labCopy(M));
  labCfg = labNormCfg(labCfg);
  const c = labCfg;
  setRn({ ev: Math.random, en: Math.random, up: Math.random });
  reset();
  P.lab = 1;
  P.labGod = false;
  P.labSlow = false;
  P.labNoSpawn = false;
  P.labUlt = false;
  P.ch = c.ch;
  P.df = DF[c.df];
  P.mu = {};
  roleNew(c.ch);
  P.rr = 3;
  P.wp = {};
  for (const k in WP) if (c.wp[k] > 0) P.wp[k] = c.wp[k];
  P.evo = {};
  for (const k in P.wp) if (P.wp[k] === 6 && c.evo[k]) P.evo[k] = c.evo[k];
  P.ps = {};
  for (const k in PS) if (c.ps[k] > 0) P.ps[k] = c.ps[k];
  P.sk = {};
  for (const k in SK) if (c.sk[k] > 0) P.sk[k] = c.sk[k];
  P.up = {};
  for (const k in UP) if (c.up[k] > 0) P.up[k] = c.up[k];
  // 等级按配置推算：每一级、每次进化都是升级换来的
  const got = o => Object.values(o as Record<string, number>).reduce((a, b) => a + b, 0);
  P.lv = Math.max(1, got(P.wp) + Object.keys(P.evo).length + got(P.ps) + got(P.sk) + got(P.up));
  P.need = need(P.lv);
  P.cd = {};
  P.syn = {};
  P.dmg = {};
  P.mhp = Math.max(1, CH[c.ch].hp + 20 * (P.ps.dump || 0) + 15 * (P.up.hp || 0));
  P.hp = P.mhp;
  P.chg = 1 + (P.sk.roll2 || 0);
  P.cp.noB = false;
  cpLoad(c.cp);
  zdSet(c.zo, c.zl);
  mapStart(c.map);
  labSeek(c.startMin * 60);
  P.lab = 1;
  labSaveCfg();
  labMsg = '';
  quipTrigger('start');
  close();
  slots();
}

function labStepper(kind: string, k: string, live: boolean) {
  const max = kind === 'wp' ? 6 : kind === 'ps' ? 5 : kind === 'sk' ? SK[k].m : labUpMax(k);
  const val = live
    ? labInt(kind === 'wp' ? P.wp[k] : kind === 'ps' ? P.ps[k] : kind === 'sk' ? P.sk[k] : P.up[k], 0, max, 0)
    : labInt(labCfg[kind] && labCfg[kind][k], 0, max, 0);
  const name = kind === 'wp' ? WP[k].n : kind === 'ps' ? PS[k].n : kind === 'sk' ? SK[k].n : UP[k].n;
  let evo = '';
  if (kind === 'wp') {
    const on = (live ? P.evo[k] : labCfg.evo[k]) || 0;
    const off = val === 6 ? '' : 'disabled';
    evo = WP[k].ev2
      ? `<div class="lab-evo two" role="group" aria-label="${name}的进化，二选一">${[1, 2].map(e => `<label><input type="checkbox" data-lab="evo" data-key="${k}" data-ev="${e}" ${e === on ? 'checked' : ''} ${off}>${evoName(k, e)}</label>`).join('')}</div>`
      : `<label class="lab-evo"><input type="checkbox" data-lab="evo" data-key="${k}" ${on ? 'checked' : ''} ${off}>已进化</label>`;
  }
  return `<div class="lab-it"><img alt="" src="${icon(k)}"><span class="lab-nm">${name}</span><div class="lab-st"><button type="button" data-lab="${kind}" data-key="${k}" data-dir="-1" ${val <= 0 ? 'disabled' : ''} aria-label="减">−</button><b>${val}</b><button type="button" data-lab="${kind}" data-key="${k}" data-dir="1" ${val >= max ? 'disabled' : ''} aria-label="加">+</button></div>${evo}</div>`;
}
function labSteppers(live: boolean) {
  return `<h2>武器</h2><div class="lab-list">${Object.keys(WP)
    .map(k => labStepper('wp', k, live))
    .join('')}</div>
<h2>宝物</h2><div class="lab-list">${Object.keys(PS)
    .map(k => labStepper('ps', k, live))
    .join('')}</div>
<h2>身手</h2><div class="lab-list">${Object.keys(SK)
    .map(k => labStepper('sk', k, live))
    .join('')}</div>
<h2>小属性</h2><div class="lab-list">${Object.keys(UP)
    .map(k => labStepper('up', k, live))
    .join('')}</div>`;
}

// 春联：点一条就换上，再点一次取下；等级在每组后面选
function labCouplet(c) {
  const btn = (kind, k, name, on, dis = false) =>
      `<button type="button" data-lab="cp" data-key="${kind},${k}" class="${on ? 'on' : ''}" ${dis ? 'disabled' : ''}>${name}</button>`,
    group = (kind, what, tab, text) => {
      const cur = c[kind],
        lv = c[kind + 'l'];
      return `<h2>${what}</h2><div class="lab-btns lab-cp">${Object.keys(tab)
        .map(k => btn(kind, k, `<img alt="" src="${icon(`cp_${kind}_${k}`)}">${tab[k].s}`, cur === k))
        .join('')}</div><div class="lab-btns">${Array.from({ length: CPS.max }, (_, i) =>
        btn(kind + 'l', i + 1, `${i + 1} 级`, cur && lv === i + 1, !cur),
      ).join('')}</div><p class="labhint">${cur ? text(cur, lv) : '还没选'}</p>`;
    };
  return `${group('u', '春联 · 上联', CP_U, (k, v) => cpTextU(k, v, c.b))}${group('l', '春联 · 下联', CP_L, (k, v) => cpTextL(k, v))}<h2>春联 · 横批</h2><div class="lab-btns lab-cp">${Object.keys(
    CP_B,
  )
    .map(k => btn('b', k, `<img alt="" src="${icon('cp_' + k)}">${CP_B[k].s}`, c.b === k, !c.u || !c.l))
    .join('')}</div><p class="labhint">${c.b ? CP_B[c.b].d() : '上下联都选了才能贴横批'}</p>`;
}
const labCpNext = (c, key: string) => {
  const [kind, k] = key.split(','),
    n = { ...cpNorm(c) };
  if (kind === 'ul' || kind === 'll') n[kind] = Number(k);
  else n[kind] = n[kind] === k ? '' : k;
  return cpNorm(n);
};

// 生肖：选一个，再选强化几级；live 时多一个马上放大招
function labZodiac(k: string, lv: number, live: boolean) {
  const btn = (key, name, on, dis = false) =>
    `<button type="button" data-lab="zo" data-key="${key}" class="${on ? 'on' : ''}" ${dis ? 'disabled' : ''}>${name}</button>`;
  return `<h2>生肖</h2><div class="lab-btns lab-cp">${btn('k,', '不带', !k)}${zdKeys
    .map(q => btn('k,' + q, `<img alt="" src="${icon(zdIcon(q))}">${ZOO[q].n}`, k === q))
    .join('')}</div><div class="lab-btns">${Array.from({ length: ZD.max + 1 }, (_, i) =>
    btn('l,' + i, i ? `强化 ${i} 级` : '没强化', k && lv === i, !k),
  ).join(
    '',
  )}${live ? '<button type="button" class="on" data-lab="act" data-key="ultnow">马上放大招</button>' : ''}</div><p class="labhint">${k ? `${ZOO[k].s}：${ZOO[k].d(lv)}。平时${ZOO[k].p()}` : '大招只有醒狮吼'}</p>`;
}
const labZoNext = (k: string, lv: number, key: string): [string, number] => {
  const [a, v] = key.split(',');
  return a === 'k' ? [zdNorm(v), v ? lv : 0] : [k, labInt(v, 0, ZD.max, 0)];
};

// 正式存档里还没解锁的隐藏角色：先盖着，点了才亮出来
const labHid = (k: string) => CH[k].hide && !M.own[k] && labCfg.ch !== k;
let labPeek = ''; // 点了一次问号，等着再点一次
// 快速体验：点一段看一段，看完点“下一段”
const tourHtml = () =>
  `<h2>快速体验 <small>点一个直接看，自带装备和无敌</small></h2>${tourAll()
    .map(
      ([n, L]) =>
        `<p class="labhint">${n}</p><div class="lab-btns lab-tour">${L.map(s => `<button type="button" data-lab="tour" data-key="${s.k}" class="${P?.tour === s.k ? 'on' : ''} ${s.n() === '？？？' ? 'hid' : ''}"><img alt="" src="${icon(s.icon)}">${s.n()}</button>`).join('')}</div>`,
    )
    .join('')}`;
export function tourGo(k: string) {
  const s = tourList().find(q => q.k === k);
  if (!s) return;
  labEnsureCfg();
  const mine = labCfg; // 自己配的那份留着
  if (P?.lab) {
    // 正看着上一段：把它的场面收干净
    happenStop();
    pcStop();
    rivalStop();
    P.lf = null;
  }
  labCfg = labNormCfg(tourGear(s));
  labStart();
  labCfg = mine;
  labSaveCfg();
  P.labGod = true;
  P.noLv = true; // 不涨经验、不弹升级。别去改 P.need，年兽掉的铜钱按它折算
  P.tour = s.k;
  if (s.self) {
    labOpenFlag = true; // 这两段走练功台的入口，演完会自己收起
    labDo('show', s.k);
  } else {
    s.go();
    if (s.tip) note(s.tip, 24);
  }
}
export function tourNext() {
  if (!P?.lab || !P.tour || mode !== 'play') return false;
  const L = tourList(),
    i = L.findIndex(q => q.k === P.tour);
  tourGo(L[(i + 1) % L.length].k);
  return true;
}
$('tourbtn').onclick = e => {
  tourNext();
  e?.currentTarget?.blur?.();
};
function labSetupHtml() {
  const c = labCfg;
  return `<div class="lab-cfg">${tourHtml()}<h2>自己配 <small>往下选好，再点“开始练功”</small></h2><h2>预设</h2><div class="lab-presets"><button type="button" data-lab="preset" data-key="clear">清空</button><button type="button" data-lab="preset" data-key="max">一键满配</button></div><p class="cd">常见毕业配置，照高手打到年兽登场时的平均水平：</p><div class="lab-presets">${Object.entries(
    BUILDS,
  )
    .map(([k, b]) => `<button type="button" data-lab="preset" data-key="${k}">${b.n}</button>`)
    .join('')}</div>
<h2>角色</h2><div class="chs">${Object.keys(CH)
    .map(
      k =>
        `<button type="button" data-lab="ch" data-key="${k}" class="${c.ch === k ? 'on' : ''} ${labHid(k) ? 'hid' : ''}"><img alt="" src="${icon(k)}"><b>${labHid(k) ? '？？？' : CH[k].n}</b></button>`,
    )
    .join('')}</div><p class="cd">${labPeek ? '这是还没解锁的隐藏角色。想先试玩就再点一次' : CH[c.ch].d}</p>
<h2>地图</h2><div class="seg">${Object.keys(MAP_N)
    .map(
      k =>
        `<button type="button" data-lab="map" data-key="${k}" class="${c.map === k ? 'on' : ''}">${MAP_N[k]}</button>`,
    )
    .join('')}</div>${c.map ? `<p class="cd">${MAP_TIP[c.map]}</p>` : ''}
<h2>难度</h2><div class="seg">${DF.map((d, i) => `<button type="button" data-lab="df" data-key="${i}" class="${c.df === i ? 'on' : ''}">${d.n}</button>`).join('')}</div>
<h2>开始时间</h2><div class="seg lab-time">${[0, 3, 6, 9, 10, 20, 30]
    .map(
      m =>
        `<button type="button" data-lab="time" data-key="${m}" class="${Number(c.startMin) === m ? 'on' : ''}">${m} 分</button>`,
    )
    .join(
      '',
    )}</div><div class="lab-custom"><input type="number" min="0" max="60" step="1" data-lab="timemin" value="${c.startMin}"> 分钟（0–60）</div>
<p class="cd">死斗强度从 30 分钟起算，开局越晚妖怪越强，60 分钟基本一碰就倒</p>
${labZodiac(labCfg.zo, labCfg.zl, false)}${labCouplet(labCfg.cp)}${labSteppers(false)}</div>`;
}

const labTabs: [string, string][] = [
  ['tour', '快速体验'],
  ['when', '跳时间'],
  ['give', '拿东西'],
  ['event', '神明和事件'],
  ['boss', '召唤 Boss'],
  ['couplet', '春联'],
  ['config', '改配置'],
  ['toggle', '开关'],
  ['board', '现状'],
];
const labEvents: [string, string][] = [
  ['cai', '采青'],
  ['snow', '下雪'],
  ['mid', '子时'],
  ['market', '年货摊'],
  ['gamble', '灶王爷'],
  ['riddle', '灯谜'],
];
// 想看哪段点哪段：[按钮, 秒, 死斗]
const labWhen = (): [string, [string, number, number?][]][] => [
  [
    '通关前',
    [
      ['0:00 黄昏开局', 0],
      ['1:15 蝙蝠群', 75],
      ['3:00 夕', 180],
      ['5:12 小年兽包围', 312],
      ['6:00 祟', 360],
      ['8:00 月夜', 482],
      ['9:55 年兽前 5 秒', BOSS_AT - 5],
    ],
  ],
  [
    '守岁',
    [
      ['10:30 刚通关', BOSS_AT + 30],
      ...END_CFG.returnTimes.map((t, i): [string, number] => [
        `${clock(t)} 年兽第 ${i + 1} 次返场`,
        t - END_CFG.preview,
      ]),
      ['30:00 天亮', END_CFG.dawnAt - 3],
    ],
  ],
  [
    '死斗',
    [
      ['30:00 死斗开始', END_CFG.dawnAt + 1, 1],
      ['35:00 护盾失效', END_CFG.dawnAt + END_CFG.dm.shieldUntil - 3, 1],
      ['40:00 金身失效', END_CFG.dawnAt + END_CFG.dm.goldUntil - 3, 1],
      ['50:00', 3000, 1],
      ['60:00', 3600, 1],
    ],
  ],
];
const labThreats: [string, string][] = [
  ['swarm', '蝙蝠群'],
  ['ring', '包围'],
  ['elite', '精英'],
  ['mirror', '镜妖'],
];
function labConsHtml() {
  let h = `<div class="lab-cfg"><div class="lab-tabs">${labTabs
    .map(
      ([k, n]) =>
        `<button type="button" data-lab="tab" data-key="${k}" class="${labTab === k ? 'on' : ''}">${n}</button>`,
    )
    .join('')}</div>${labTab === 'board' ? '' : `<p class="labmsg">${labMsg || '点下面的按钮立即生效'}</p>`}`;
  if (labTab === 'tour') h += tourHtml();
  else if (labTab === 'when') {
    h += `<p class="labhint">现在 ${clock(T)}${P.dm ? ' 死斗' : ''}。点一下就跳过去接着玩，场上的妖怪会清掉，武器宝物不变。</p><div class="lab-btns"><button type="button" class="on" data-lab="show" data-key="win">看通关剧情</button><button type="button" data-lab="show" data-key="lantern">看元宵巡游</button></div><div class="lab-btns">${[
      ['-60', '退 1 分钟'],
      ['60', '进 1 分钟'],
      ['300', '进 5 分钟'],
    ]
      .map(([k, n]) => `<button type="button" data-lab="hop" data-key="${k}">${n}</button>`)
      .join(
        '',
      )}</div><div class="lab-custom">跳到第 <input type="number" min="0" max="60" step="0.5" inputmode="decimal" aria-label="跳到第几分钟" data-lab="whenmin" value="${Math.floor(T / 30) / 2}"> 分钟 <button type="button" data-lab="whengo">跳过去</button></div>${labWhen()
      .map(
        ([n, L], i) =>
          `<h2>${n}</h2><div class="lab-btns">${L.map((q, j) => `<button type="button" data-lab="when" data-key="${i},${j}">${q[0]}</button>`).join('')}</div>`,
      )
      .join('')}`;
  } else if (labTab === 'give') {
    h += `<h2>补给</h2><div class="lab-btns">${Object.keys(FOOD)
      .map(
        k => `<button type="button" data-lab="use" data-key="${k}"><img alt="" src="${icon(k)}">${FOOD[k][1]}</button>`,
      )
      .join('')}</div><h2>道具</h2><div class="lab-btns">${Object.keys(ITEM)
      .map(
        k => `<button type="button" data-lab="use" data-key="${k}"><img alt="" src="${icon(k)}">${ITEM[k][1]}</button>`,
      )
      .join(
        '',
      )}</div><h2>快捷</h2><div class="lab-btns"><button type="button" data-lab="act" data-key="money">加 100 铜钱</button><button type="button" data-lab="act" data-key="heal">回满血</button><button type="button" data-lab="act" data-key="ult">大招充满</button><button type="button" data-lab="act" data-key="ultnow">马上放大招</button><button type="button" data-lab="act" data-key="lv1">升 1 级</button><button type="button" data-lab="act" data-key="lv10">升 10 级</button>${roleLabBtns()
      .map(([n, k]) => `<button type="button" class="on" data-lab="role" data-key="${k}">${n}</button>`)
      .join(
        '',
      )}</div><h2>年味</h2><div class="lab-btns"><button type="button" data-lab="mood" data-key="zero">清零</button><button type="button" data-lab="mood" data-key="half">加到一半</button><button type="button" data-lab="mood" data-key="full">涨满</button><button type="button" data-lab="mood" data-key="roar">吼掉一次</button></div>`;
  } else if (labTab === 'event') {
    h += `<h2>神明</h2><div class="lab-btns">${Object.keys(GOD)
      .map(
        k => `<button type="button" data-lab="god" data-key="${k}"><img alt="" src="${icon(k)}">${GOD[k].n}</button>`,
      )
      .join('')}</div><h2>事件</h2><div class="lab-btns">${labEvents
      .map(([k, n]) => `<button type="button" data-lab="event" data-key="${k}">${n}</button>`)
      .join(
        '',
      )}</div><h2>年俗见闻</h2><div class="lab-btns">${happenButtons()}</div><h2>剪窗花</h2><div class="lab-btns"><button type="button" data-lab="papercut" data-key="long"><img alt="" src="${icon('papercut')}">完整演出</button><button type="button" data-lab="papercut" data-key="short">短版</button></div><h2>隔壁村的狮子</h2><div class="lab-btns"><button type="button" data-lab="rival" data-key="visit"><img alt="" src="${icon('rival')}">来抢青</button><button type="button" data-lab="rival" data-key="gang">师徒踢馆</button><button type="button" data-lab="rival" data-key="help">来帮忙打年兽</button></div><h2>妖怪</h2><div class="lab-btns">${labThreats
      .map(([k, n]) => `<button type="button" data-lab="threat" data-key="${k}">${n}</button>`)
      .join('')}</div>`;
  } else if (labTab === 'boss') {
    h += `<h2>召唤 Boss</h2><div class="lab-btns">${labBosses
      .map(([k, n]) => `<button type="button" data-lab="boss" data-key="${k}">${n}</button>`)
      .join(
        '',
      )}</div><p class="labhint">通关前，年兽登场会清掉场上的小怪和其他 Boss。</p><h2>年兽战</h2><div class="lab-btns"><button type="button" data-lab="nian" data-key="gears">机关马上冒出来</button><button type="button" data-lab="nian" data-key="fear">恐惧涨满</button><button type="button" data-lab="nian" data-key="1">撕到第二层</button><button type="button" data-lab="nian" data-key="2">撕到最后一层</button></div><p class="labhint">先召唤年兽，再点这几个才有用。</p>`;
  } else if (labTab === 'couplet') {
    h += `<div class="lab-btns"><button type="button" class="on" data-lab="act" data-key="paper">掉一张红纸</button><button type="button" data-lab="fest" data-key="door">落一道门框</button><button type="button" data-lab="fest" data-key="seal">年兽战空门框</button><button type="button" data-lab="fest" data-key="fu">掉一张福字</button><button type="button" data-lab="fest" data-key="daofu">掉一张倒福</button><button type="button" data-lab="fest" data-key="poem">《元日》亮一句</button></div><p class="labhint">门框和空门框要先配好上下联；空门框还要先召唤年兽。</p>${labCouplet(P.cp)}`;
  } else if (labTab === 'config') {
    h += labZodiac(P.zo.k, P.zo.lv, true) + labSteppers(true);
  } else if (labTab === 'toggle') {
    const tg = (k: string, n: string, on: any) =>
      `<button type="button" data-lab="toggle" data-key="${k}" class="${on ? 'on' : ''}">${n}：${on ? '开' : '关'}</button>`;
    h += `<h2>开关</h2><div class="lab-btns">${tg('invincible', '无敌', P.labGod)}${tg('nospawn', '停止出怪', P.labNoSpawn)}${tg('slow', '慢速 0.5 倍', P.labSlow)}${tg('ultcd', '大招无冷却', P.labUlt)}</div><h2>场面</h2><div class="lab-btns"><button type="button" data-lab="act" data-key="clear">清场</button></div>`;
  } else if (labTab === 'board') h += pauseBoard();
  return h + '</div>';
}

function labRender() {
  $('menu').innerHTML = labOpenFlag ? labConsHtml() : labSetupHtml();
}

export function labOpen(tab?: string) {
  if (!P || !P.lab) return;
  labOpenFlag = true;
  if (tab) labTab = tab;
  labMsg = '';
  setMode('pause');
  panel('练功台', '', {
    html: labConsHtml(),
    acts: [
      ['继续', labResume],
      ['重新配置', labReconfig, 1],
      ['回主菜单', labToMenu, 1],
    ],
  });
}
export function labResume() {
  labOpenFlag = false;
  close();
}
export function labResetCfg() {
  labCfg = labNormCfg(labDefaultCfg());
  labSaveCfg();
}
function labPreset(name: string) {
  const o = labDefaultCfg();
  o.ch = labCfg.ch;
  o.df = labCfg.df;
  o.startMin = labCfg.startMin;
  o.zo = labCfg.zo;
  o.map = labCfg.map;
  if (name === 'max') {
    o.zl = ZD.max;
    for (const k in WP) {
      o.wp[k] = 6;
      o.evo[k] = 1;
    }
    for (const k in PS) o.ps[k] = 5;
    for (const k in SK) o.sk[k] = SK[k].m;
    for (const k in UP) {
      if (k === 'big') continue;
      o.up[k] = labUpMax(k);
    }
    o.cp = { u: 'run', ul: CPS.max, l: 'fire', ll: CPS.max, b: 'twice' };
  } else if (BUILDS[name]) {
    // 照自动高手 24 局 10 分钟时的平均配置：武器全进化、宝物满级、身手 13 级、小属性 18 层，总共 89 级（实测平均 87 级）
    const b = BUILDS[name];
    for (const k of b.wp) {
      o.wp[k] = 6;
      o.evo[k] = b.evo?.[k] || 1;
    }
    for (const k of b.ps) o.ps[k] = 5;
    Object.assign(o.sk, { chain: 3, root: 2, daze: 3, ram: 2, ramst: 1, roll2: 1, rollcd: 1 });
    Object.assign(o.up, { multi: 2, leech: 4, crit: 3, atk: 3, luck: 2, hp: 2, arm: 2 });
    o.cp = { u: 'kill', ul: 2, l: 'coin', ll: 2, b: 'twice' };
  }
  labCfg = labNormCfg(o);
  labSaveCfg();
  labMsg = '';
  labRender();
}

export function labDo(a: string, k?: any, v?: any) {
  if (a === 'tour') return tourGo(k);
  if (a === 'tab') {
    if (labOpenFlag) {
      labTab = k || 'give';
      $('menu').innerHTML = labConsHtml();
    }
    return;
  }
  if (!labOpenFlag) {
    if (a === 'ch') {
      if (!CH[k]) return;
      const ask = labHid(k) && labPeek !== k;
      labPeek = ask ? k : '';
      if (!ask) labCfg.ch = k;
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'df') {
      const i = labInt(k, 0, DF.length - 1, 0);
      labCfg.df = i;
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'map') {
      labCfg.map = mapNorm(k);
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'time') {
      labCfg.startMin = labNum(k, 0, 60, 0);
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'timemin') {
      labCfg.startMin = labNum(k, 0, 60, 0);
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'cp') {
      labCfg.cp = labCpNext(labCfg.cp, k);
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'zo') {
      [labCfg.zo, labCfg.zl] = labZoNext(labCfg.zo, labCfg.zl, k);
      labSaveCfg();
      labRender();
      return;
    }
    if (a === 'preset') {
      labPreset(k);
      return;
    }
    if (a === 'evo') {
      if (WP[k] && labCfg.wp[k] === 6) {
        if (Number(v)) labCfg.evo[k] = labEvo(k, v);
        else delete labCfg.evo[k];
        labSaveCfg();
        labRender();
      }
      return;
    }
    if (a === 'wp' || a === 'ps' || a === 'sk' || a === 'up') {
      const kind = a;
      const max = kind === 'wp' ? 6 : kind === 'ps' ? 5 : kind === 'sk' ? SK[k].m : labUpMax(k);
      const old = labInt(labCfg[kind] && labCfg[kind][k], 0, max, 0);
      const nv = labInt(old + Number(v || 0), 0, max, old);
      if (nv <= 0) delete labCfg[kind][k];
      else labCfg[kind][k] = nv;
      if (kind === 'wp' && nv < 6) delete labCfg.evo[k];
      if (kind === 'up' && nv > 0 && UP[k].no) delete labCfg.up[UP[k].no];
      labSaveCfg();
      labRender();
      return;
    }
    return;
  }
  if (a === 'wp' || a === 'ps' || a === 'sk' || a === 'up') {
    const kind = a;
    const max = kind === 'wp' ? 6 : kind === 'ps' ? 5 : kind === 'sk' ? SK[k].m : labUpMax(k);
    const cur = kind === 'wp' ? P.wp[k] : kind === 'ps' ? P.ps[k] : kind === 'sk' ? P.sk[k] : P.up[k];
    const nv = labInt(labInt(cur, 0, max, 0) + Number(v || 0), 0, max, 0);
    if (kind === 'wp') labSetWp(k, nv);
    else if (kind === 'ps') labSetPs(k, nv);
    else if (kind === 'sk') labSetSk(k, nv);
    else labSetUp(k, nv);
    labMsg = `已调整：${kind === 'wp' ? WP[k].n : kind === 'ps' ? PS[k].n : kind === 'sk' ? SK[k].n : UP[k].n}`;
    labRender();
    return;
  }
  if (a === 'evo') {
    if (P.wp[k] === 6) labSetEvo(k, v);
    labMsg = `${WP[k].n}：${P.evo[k] ? evoName(k, P.evo[k]) : '未进化'}`;
    labRender();
    return;
  }
  if (a === 'cp') {
    cpLoad(labCpNext(P.cp, k));
    P.cp.slap.u++;
    P.cp.slap.l++;
    P.cp.slap.b++;
    labSyncCfgFromP();
    labMsg = '春联换好了';
    labRender();
    return;
  }
  if (a === 'zo') {
    zdSet(...labZoNext(P.zo.k, P.zo.lv, k));
    labSyncCfgFromP();
    labMsg = P.zo.k ? `生肖：${ZOO[P.zo.k].n}` : '不带生肖';
    labRender();
    return;
  }
  if (a === 'use') {
    if (FOOD[k] || ITEM[k]) {
      use(k);
      labMsg = `拿到「${(FOOD[k] || ITEM[k])[1]}」`;
    }
    labRender();
    return;
  }
  if (a === 'god') {
    if (GOD[k]) {
      M.god[k] = 1;
      GOD[k].go();
      labMsg = `${GOD[k].n} 生效`;
    }
    labRender();
    return;
  }
  if (a === 'when') {
    const [i, j] = String(k).split(',').map(Number),
      q = labWhen()[i]?.[1][j];
    if (q) labJump(q[1], q[2]);
    return;
  }
  if (a === 'hop') {
    const t = Math.max(0, T + (Number(k) || 0));
    labJump(t, P.dm && t >= END_CFG.dawnAt);
    return;
  }
  if (a === 'whengo') {
    const t = labNum(labWhenMin ?? T / 60, 0, 60, T / 60) * 60;
    labJump(t, P.dm && t >= END_CFG.dawnAt);
    return;
  }
  if (a === 'whenmin') {
    labWhenMin = v;
    return;
  }
  if (a === 'show') {
    if (k === 'lantern') {
      labResume();
      lfStart(labResume);
      return;
    }
    labJump(BOSS_AT + 5);
    P.labShown = 0;
    finaleStart('win', labResume);
    return;
  }
  if (a === 'nian') {
    if (k === 'gears') nianGears();
    else if (k === 'fear') nianFear(FEAR.max);
    else nianLayerTo(Number(k));
    labResume();
    return;
  }
  if (a === 'fest') {
    if (k === 'fu' || k === 'daofu') {
      fuDrop(P.x + FU.near * 0.6, P.y, k === 'daofu');
      labResume();
    } else if (k === 'poem') {
      const i = P.yr.lit.indexOf(0);
      if (i >= 0) yrLight(i);
      else P.yr = yrNew();
      labResume();
    } else if (!cpPair()) {
      labMsg = '先在下面配好上联和下联';
      labRender();
    } else if (k === 'door') {
      doorDrop();
      labResume();
    } else if (!nianBosses().length) {
      labMsg = '先到「召唤 Boss」里叫年兽出来';
      labRender();
    } else {
      for (const b of nianBosses()) b.sealAt = -1;
      P.door.seal = null;
      P.door.wait = SEAL.wait;
      labResume();
    }
    return;
  }
  if (a === 'mood') {
    if (k === 'zero') {
      P.mood = 0;
      P.moodOn = false;
    } else if (k === 'half' || k === 'full') {
      P.mood = 0;
      P.moodOn = false;
      moodAdd(k === 'half' ? MOOD.max / 2 : MOOD.max);
    } else if (k === 'roar') moodRoar();
    labMsg = `年味：${Math.floor(P.mood)} / ${MOOD.max}`;
    labRender();
    return;
  }
  if (a === 'event') {
    if (labEvents.some(q => q[0] === k)) {
      fortune(k);
      labMsg = `触发：${labEvents.find(q => q[0] === k)[1]}`;
    }
    labRender();
    return;
  }
  if (a === 'happen') {
    if (HAPS[k]) labMsg = happenForce(k) ? `触发：${HAPS[k].n}，点“继续”看` : '年兽在场，先打完它';
    else labMsg = side2Force(k) || labMsg;
    labRender();
    return;
  }
  if (a === 'papercut') {
    labMsg = pcForce(k === 'long') ? '铺好红纸了，点“继续”开剪' : 'Boss 在场，先打完它';
    labRender();
    return;
  }
  if (a === 'rival') {
    labMsg = rivalForce(k) ? '点“继续”看' : '年兽在场，先打完它';
    labRender();
    return;
  }
  if (a === 'role') {
    roleLabDo(k);
    labResume();
    return;
  }
  if (a === 'threat') {
    if (labThreats.some(q => q[0] === k)) {
      threat(k);
      labMsg = `触发：${labThreats.find(q => q[0] === k)[1]}`;
    }
    labRender();
    return;
  }
  if (a === 'boss') {
    const b = labBosses.find(q => q[0] === k);
    if (b) {
      bossIn(b[0]);
      labMsg = `${b[1]} 登场`;
    }
    labRender();
    return;
  }
  if (a === 'toggle') {
    if (k === 'invincible') {
      P.labGod = !P.labGod;
      labMsg = `无敌：${P.labGod ? '开' : '关'}`;
    } else if (k === 'nospawn') {
      P.labNoSpawn = !P.labNoSpawn;
      labMsg = `停止出怪：${P.labNoSpawn ? '开' : '关'}`;
    } else if (k === 'slow') {
      P.labSlow = !P.labSlow;
      labMsg = `慢速：${P.labSlow ? '开' : '关'}`;
    } else if (k === 'ultcd') {
      P.labUlt = !P.labUlt;
      labMsg = `大招无冷却：${P.labUlt ? '开' : '关'}`;
    }
    labRender();
    return;
  }
  if (a === 'act') {
    if (k === 'money') {
      P.money = (Number.isFinite(P.money) ? P.money : 0) + 100;
      labMsg = '铜钱 +100';
    } else if (k === 'heal') {
      P.hp = P.mhp;
      labMsg = '生命回满';
    } else if (k === 'ult') {
      P.ult = 100;
      labMsg = '大招已充满';
    } else if (k === 'ultnow') {
      P.ult = 100;
      labResume();
      ult();
      return;
    } else if (k === 'lv1' || k === 'lv10') {
      const n = k === 'lv1' ? 1 : 10;
      P.noLv = false;
      P.lv += n;
      P.need = need(P.lv);
      P.pend = (P.pend || 0) + n;
      labOpenFlag = false;
      labMsg = '';
      levelUp();
      return;
    } else if (k === 'paper') {
      cpDrop(P.x + CPS.near * 0.8, P.y);
      labResume();
      return;
    } else if (k === 'clear') {
      setE([]);
      setBS([]);
      setEB([]);
      setHZ([]);
      labMsg = '清场了';
    }
    labRender();
    return;
  }
}

export function labToggleKey() {
  if (!P || !P.lab) return false;
  if (mode === 'play') {
    labOpen();
    return true;
  }
  if (mode === 'pause' && labOpenFlag) {
    labResume();
    return true;
  }
  return false;
}
export function labEscape() {
  if (P && P.lab && mode === 'pause' && labOpenFlag) {
    labResume();
    return true;
  }
  return false;
}

function labMenuClick(e: any) {
  const b = e && e.target && e.target.closest ? e.target.closest('button') : null;
  if (!b || b.disabled) return;
  const d = b.dataset || {};
  if (d.lab === undefined) return;
  if (d.lab === 'wp' || d.lab === 'ps' || d.lab === 'sk' || d.lab === 'up') labDo(d.lab, d.key, d.dir);
  else if (d.lab === 'timemin') labDo('timemin', b.value);
  else if (d.lab === 'whenmin') return;
  else labDo(d.lab, d.key);
}
function labMenuChange(e: any) {
  const t = e && e.target;
  if (!t || !t.dataset || t.dataset.lab === undefined) return;
  const d = t.dataset;
  if (d.lab === 'evo')
    labDo('evo', d.key, t.checked ? Number(d.ev) || 1 : 0); // 两条进化二选一：勾一个，重画时另一个自动取消
  else if (d.lab === 'timemin') labDo('timemin', t.value);
  else if (d.lab === 'whenmin') labDo('whenmin', '', t.value);
}
$('menu').addEventListener('click', labMenuClick);
$('menu').addEventListener('change', labMenuChange);
$('labbtn').onclick = e => {
  labOpen();
  if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
};
