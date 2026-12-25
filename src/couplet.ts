// 春联：上联决定什么时候触发，下联决定触发什么，横批给整副加规则。这里只有数值和逻辑，绘制在 couplet-draw.ts。
// 随机：开局从 rn.ev 取一个种子，第几张红纸出什么、第几只精英掉不掉都由它算。
// 每日一局里大家的种子相同，先升级还是先捡纸都不影响结果。
import { P, GEM, FX, E, T, M, rn } from './state';
import { clamp, pct, TAU } from './util';
import { RED, GOLD } from './gfx';
import { sfx } from './audio';
import { mul } from './save';
import { heal, maxChg, near, note, onScreen, spark } from './stats';
import { hurt, lvD, push } from './combat';
import { ask, close, opened } from './panel';

// 通用数值：改平衡只动这里和下面三张表
export const CPS = {
  step: 40, // 一步多远
  max: 3, // 上下联最高几级，横批不分级
  gap: 1.2, // 两次触发至少隔几秒
  at: [88, 172], // 保证掉红纸的时间（秒）
  near: 150, // 掉在玩家多远处
  elite: 0.5, // 精英怪掉红纸的机会
  boss: 1, // Boss 掉红纸的机会
  cap: 7, // 通关前一局最多几张
  late: 0.2, // 通关以后，精英和 Boss 都按这个机会
  skip: 15, // 不换时给的铜钱
  slowMax: 8, // 减速最多叠到几秒
  fx: 24, // 同时最多几个春联特效
};
const cpFmt = (n: number) => String(+n.toFixed(1));

// 上联。v 是各级数值：kind 为 need 时是攒多少触发一次，为 gap 时是最快几秒一次；q 是威力倍率
export type CpUpper = {
  s: string;
  n: string;
  kind: 'need' | 'gap';
  v: number[];
  whole?: boolean; // 需求取整
  q?: number;
  d: (v: string) => string;
  left: (v: string) => string;
};
export const CP_U: Record<string, CpUpper> = {
  run: {
    s: '脚踏东风行好运',
    n: '跑动',
    kind: 'need',
    v: [20, 16, 12],
    whole: true,
    d: v => `每跑 ${v} 步触发一次`,
    left: v => `再跑 ${v} 步`,
  },
  kill: {
    s: '手扫群妖开泰运',
    n: '击退',
    kind: 'need',
    v: [30, 24, 18],
    whole: true,
    d: v => `每击退 ${v} 只妖怪触发一次`,
    left: v => `再击退 ${v} 只`,
  },
  roll: {
    s: '身转乾坤添喜气',
    n: '翻滚',
    kind: 'gap',
    v: [4, 3.2, 2.4],
    d: v => `翻滚时触发，最快 ${v} 秒一次`,
    left: v => `${v} 秒后可再触发`,
  },
  coin: {
    s: '袋满铜钱增富贵',
    n: '捡钱',
    kind: 'need',
    v: [24, 18, 12],
    whole: true,
    d: v => `每捡 ${v} 枚铜钱触发一次`,
    left: v => `再捡 ${v} 枚`,
  },
  hurt: {
    s: '骨傲寒霜生胆气',
    n: '挨打',
    kind: 'gap',
    v: [6, 4.5, 3],
    q: 2,
    d: v => `挨打时触发，威力 ×${CP_U.hurt.q}，最快 ${v} 秒一次`,
    left: v => `${v} 秒后可再触发`,
  },
  time: {
    s: '钟报良辰传喜讯',
    n: '守时',
    kind: 'need',
    v: [7, 5.5, 4],
    d: v => `每隔 ${v} 秒触发一次`,
    left: v => `还差 ${v} 秒`,
  },
};

// 下联。各级数值：dmg 伤害（随时间变强），r 几步内，n 几只，stun 晕几秒，hp 回血，xp 经验加成，sec 减速几秒
export type CpEffect = { dmg: number; r: number; n: number; stun: number; hp: number; xp: number; sec: number };
export type CpLower = { s: string; n: string; d: (v: CpEffect) => string } & {
  [K in 'dmg' | 'r' | 'num' | 'stun' | 'hp' | 'xp' | 'sec']?: number[];
};
export const CP_L: Record<string, CpLower> = {
  fire: {
    s: '花燃夜幕耀门庭',
    n: '烟花',
    dmg: [42, 60, 80],
    r: [4, 4.5, 5],
    d: v => `身边 ${cpFmt(v.r)} 步内炸开一圈烟花，每只 ${cpFmt(v.dmg)} 伤害起`,
  },
  gong: {
    s: '锣鸣巷陌震长街',
    n: '金锣',
    dmg: [20, 28, 38],
    r: [4, 4.5, 5],
    stun: [0.8, 1, 1.2],
    d: v => `震开 ${cpFmt(v.r)} 步内的小怪，晕 ${cpFmt(v.stun)} 秒，${cpFmt(v.dmg)} 伤害起`,
  },
  bolt: {
    s: '雷惊四野降祥光',
    n: '惊雷',
    dmg: [90, 130, 175],
    num: [4, 6, 8],
    d: v => `天雷劈最近的 ${v.n} 只，每只 ${cpFmt(v.dmg)} 伤害起`,
  },
  heal: { s: '春回大地保安康', n: '回春', hp: [2, 3, 4], d: v => `回 ${v.hp} 点血` },
  coin: {
    s: '财归宝库聚金银',
    n: '招财',
    xp: [0.1, 0.2, 0.3],
    d: v => `吸来全屏铜钱，经验多 ${pct(v.xp)}`,
  },
  snow: {
    s: '云飘瑞雪兆丰年',
    n: '瑞雪',
    r: [5, 6, 7],
    sec: [2.5, 3, 3.5],
    d: v => `${cpFmt(v.r)} 步内小怪走慢一半，Boss 慢四成，持续 ${cpFmt(v.sec)} 秒`,
  },
};

// 横批，上下联凑齐才会出现
export const CP_B: Record<string, { s: string; d: () => string; [k: string]: any }> = {
  twice: { s: '好事成双', wait: 0.35, d: () => '每次触发，下联的效果放两次' },
  easy: {
    s: '风调雨顺',
    cut: 0.3,
    d: () => `上联触发得更勤：需要的数量或间隔减少 ${pct(CP_B.easy.cut)}`,
  },
  more: { s: '年年有余', z: 1.3, d: () => `范围、只数、回血和经验加成都多 ${pct(CP_B.more.z - 1)}` },
  five: {
    s: '五福临门',
    every: 5,
    q: 2,
    z: 1.5,
    d: () => `每第 ${CP_B.five.every} 次触发是大号：威力 ×${CP_B.five.q}，范围和数量再 ×${CP_B.five.z}`,
  },
  fresh: { s: '万象更新', cut: 0.4, d: () => `每次触发，翻滚冷却减少 ${CP_B.fresh.cut} 秒` },
};

// 本局的春联。贴出来的门框以后可以接在 join（第几次凑齐）和 n（触发次数）上
export const cpNew = (daily?) => ({
  u: '',
  ul: 0,
  l: '',
  ll: 0,
  b: '',
  prog: 0, // 上联攒了多少
  cool: 0, // 几秒内不能再触发
  n: 0, // 触发次数
  due: [] as { t: number; big: boolean }[], // 好事成双的第二次
  lx: P.x,
  ly: P.y,
  seed: (rn.ev() * 2 ** 32) >>> 0,
  drops: 0, // 掉了几张
  picks: 0, // 打开过几张
  rolls: 0, // 掷过几次掉不掉
  gave: [0, 0],
  // 还没打完过一局的新玩家，这一局不出横批；每日一局人人相同，照常出
  noB: !daily && !Object.keys(M.best || {}).length && !M.day?.d,
  slap: { u: 0, l: 0, b: 0 }, // 给界面看：每条贴上几次
  join: 0,
});
export const cpPair = () => !!(P.cp.u && P.cp.l);
// 结算里写这局贴了什么
export const cpNames = () =>
  [CP_U[P.cp.u]?.s, CP_L[P.cp.l]?.s, CP_B[P.cp.b] && `横批「${CP_B[P.cp.b].s}」`].filter(Boolean).join('，');

// ---------- 数值：说明文字和实际效果都从这里取 ----------
export function cpNeed(k = P.cp.u, lv = P.cp.ul, b = P.cp.b) {
  const o = CP_U[k],
    v = o.v[lv - 1] * (b === 'easy' ? 1 - CP_B.easy.cut : 1);
  return o.whole ? Math.ceil(v - 1e-9) : Math.max(CPS.gap, Math.round(v * 10) / 10);
}
// q 威力（伤害、回血、经验加成、晕和减速的时间），z 大小（范围、只数、回血、经验加成）
export function cpEffect(k = P.cp.l, lv = P.cp.ll, q = 1, z = 1): CpEffect {
  const o = CP_L[k],
    at = a => (a ? a[lv - 1] : 0);
  return {
    dmg: at(o.dmg) * q,
    r: at(o.r) * z,
    n: Math.round(at(o.num) * z),
    stun: at(o.stun) * q,
    hp: Math.round(at(o.hp) * q * z),
    xp: at(o.xp) * q * z,
    sec: at(o.sec) * q,
  };
}
export const cpMul = (big = false, u = P.cp.u, b = P.cp.b): [number, number] => [
  (CP_U[u]?.q || 1) * (big ? CP_B.five.q : 1),
  (b === 'more' ? CP_B.more.z : 1) * (big ? CP_B.five.z : 1),
];
export const cpTextU = (k = P.cp.u, lv = P.cp.ul, b = P.cp.b) => CP_U[k].d(cpFmt(cpNeed(k, lv, b)));
export const cpTextL = (k = P.cp.l, lv = P.cp.ll, q = 1, z = 1) => CP_L[k].d(cpEffect(k, lv, q, z));
// 离下次触发还差多少
export function cpLeft() {
  const c = P.cp,
    o = CP_U[c.u];
  if (o.kind === 'gap') return c.cool > 0 ? o.left(cpFmt(Math.ceil(c.cool * 10) / 10)) : '随时可以触发';
  const n = Math.max(0, cpNeed() - c.prog);
  return o.left(o.whole ? String(Math.ceil(n)) : cpFmt(n));
}
// 0 到 1，给界面画进度
export function cpRatio() {
  const c = P.cp;
  if (!cpPair()) return 0;
  return clamp(CP_U[c.u].kind === 'gap' ? 1 - c.cool / cpNeed() : c.prog / cpNeed(), 0, 1);
}

// ---------- 触发 ----------
let cpBusy = false; // 正在结算春联自己的伤害：这些击退和掉的铜钱都不再喂给上联
export const cpOwn = () => cpBusy;
// 翻滚、挨打、击退、捡铜钱时由各处调用；真正触发统一放在 cpStep
export function cpEvent(k: string, n = 1) {
  const c = P.cp;
  if (cpBusy || c.u !== k || !c.l) return;
  if (CP_U[k].kind === 'need') c.prog += n;
  else if (c.cool <= 0) c.prog = 1;
}
function cpFire() {
  const c = P.cp;
  c.n++;
  c.prog = 0;
  c.cool = CP_U[c.u].kind === 'gap' ? cpNeed() : CPS.gap;
  const big = c.b === 'five' && c.n % CP_B.five.every === 0;
  cpCast(big);
  if (c.b === 'twice') c.due.push({ t: CP_B.twice.wait, big });
  if (c.b === 'fresh' && P.chg < maxChg()) P.dcd = Math.max(0, P.dcd - CP_B.fresh.cut);
}
const cpFx = (k: string, l: number, o: any = {}) => {
  let n = 0;
  for (const f of FX) if (f.cp) n++;
  if (n < CPS.fx) FX.push({ k, cp: 1, x: P.x, y: P.y, t: 0, l, ...o });
};
// 放一次下联的效果
export function cpCast(big = false) {
  const c = P.cp,
    v = cpEffect(c.l, c.ll, ...cpMul(big)),
    r = v.r * CPS.step,
    hit = (e, kx = 0, ky = 0) => hurt(e, v.dmg * lvD(), 'couplet', kx, ky, 1);
  cpBusy = true;
  try {
    if (c.l === 'fire') {
      cpFx('cpFire', 0.85, { r, big, s: c.n });
      near(P.x, P.y, r, e => {
        const a = Math.atan2(e.y - P.y, e.x - P.x);
        hit(e, Math.cos(a) * 90, Math.sin(a) * 90);
      });
      sfx('boom');
    } else if (c.l === 'gong') {
      cpFx('cpGong', 0.6, { r, big });
      near(P.x, P.y, r, e => {
        const a = Math.atan2(e.y - P.y, e.x - P.x),
          small = !e.boss && !(e.el > 2);
        // 精英按武器击退算，照样能站稳；小怪才会被震飞打晕
        hit(e, small ? 0 : Math.cos(a) * 260, small ? 0 : Math.sin(a) * 260);
        if (small && e.hp > 0) push(e, 560, v.stun);
      });
      sfx('gong');
    } else if (c.l === 'bolt') {
      const d = e => (e.x - P.x) ** 2 + (e.y - P.y) ** 2,
        L = E.filter(e => e.hp > 0 && onScreen(e))
          .sort((a, b) => d(a) - d(b))
          .slice(0, v.n);
      if (L.length) cpFx('cpBolt', 0.42, { p: L.map(e => [e.x, e.y]), big, s: c.n });
      for (const e of L) hit(e);
      sfx('zap');
    } else if (c.l === 'heal') {
      cpFx('cpHeal', 0.9, { big });
      heal(v.hp);
      sfx('cpheal');
    } else if (c.l === 'coin') {
      cpFx('cpCoin', 0.6, { big });
      for (const q of GEM)
        if (q.k === 'coin' && onScreen(q)) {
          q.fly = Math.max(q.fly || 0, 300);
          q.v *= 1 + v.xp;
          q.cp = 1; // 吸来的不算“捡了几枚”
        }
      sfx('coin');
    } else if (c.l === 'snow') {
      cpFx('cpSnow', 1.1, { r, big, s: c.n });
      near(P.x, P.y, r, e => (e.slow = Math.min(CPS.slowMax, Math.max(0, e.slow) + v.sec)));
      sfx('cpsnow');
    }
  } finally {
    cpBusy = false;
  }
}
// 每帧由 step() 调用
export function cpStep(dt: number) {
  const c = P.cp;
  CPS.at.forEach((t, i) => {
    if (T < t) c.gave[i] = 0;
    else if (!c.gave[i]) {
      c.gave[i] = 1;
      if (T < t + 3) cpGift(i); // 练功房直接跳过去的不补
    }
  });
  const d = Math.hypot(P.x - c.lx, P.y - c.ly);
  c.lx = P.x;
  c.ly = P.y;
  c.cool = Math.max(0, c.cool - dt);
  if (!cpPair()) return;
  if (d < 60) cpEvent('run', d / CPS.step);
  cpEvent('time', dt);
  for (const q of c.due) if ((q.t -= dt) <= 0) cpCast(q.big);
  if (c.due.length) c.due = c.due.filter(q => q.t > 0);
  const need = CP_U[c.u].kind === 'gap' ? 1 : cpNeed();
  if (c.prog >= need) {
    c.prog = need;
    if (c.cool <= 0) cpFire();
  }
}

// ---------- 红纸 ----------
const cpRand = (tag: number) => mul((P.cp.seed + tag * 7919) | 0);
export function cpDrop(x: number, y: number) {
  P.cp.drops++;
  const q = { k: 'couplet', x, y };
  GEM.push(q);
  sfx('paper');
  return q;
}
function cpGift(i: number) {
  const a = cpRand(5000 + i)() * TAU;
  cpDrop(P.x + Math.cos(a) * CPS.near, P.y + Math.sin(a) * CPS.near);
  note('红纸飘来了，捡起来贴春联', 28);
}
// 精英怪和 Boss 被打倒时掉不掉，掉了就返回那张纸，由 loot.ts 炸出去
export function cpLoot(e) {
  const c = P.cp;
  if (!P.won && c.drops + c.gave.filter(g => !g).length >= CPS.cap) return null; // 留出保证掉的那两张
  const r = cpRand(9000 + c.rolls++)();
  if (r < (P.won ? CPS.late : e.boss ? CPS.boss : CPS.elite)) return cpDrop(e.x, e.y);
  return null;
}

// 练功房：直接配好一副。配置是 { u, ul, l, ll, b }，不认识的键当没有
export function cpNorm(o: any) {
  const lv = v => clamp(Math.floor(Number(v)) || 1, 1, CPS.max),
    k = (t, v) => (Object.hasOwn(t, v ?? '') ? v : ''),
    u = k(CP_U, o?.u),
    l = k(CP_L, o?.l);
  return { u, ul: u ? lv(o.ul) : 0, l, ll: l ? lv(o.ll) : 0, b: u && l ? k(CP_B, o?.b) : '' };
}
export function cpLoad(o: any) {
  const c = P.cp;
  Object.assign(c, cpNorm(o), { prog: 0, cool: CPS.gap, due: [] });
}

// ---------- 选联 ----------
type CpPick = ['u' | 'l' | 'b', string];
export function cpSet(kind: CpPick[0], k: string, lv = 0) {
  const c = P.cp,
    had = cpPair();
  if (kind === 'b') c.b = k;
  else {
    c[kind + 'l'] = clamp(lv || c[kind + 'l'] || 1, 1, CPS.max);
    if (kind === 'u' && c.u !== k) c.prog = 0;
    c[kind] = k;
  }
  c.slap[kind]++;
  if (!had && cpPair()) {
    c.join++;
    c.cool = CPS.gap;
    note('一副春联贴好啦！', 34);
    spark(P.x, P.y, 46, [RED, GOLD, '#ffe9a8'], 420);
    cpFx('cpJoin', 0.9);
    sfx('cpjoin');
  } else sfx('slap');
}
const cpKindN = { u: '上联', l: '下联', b: '横批' };
function cpOpt([kind, k]: CpPick) {
  const c = P.cp;
  if (kind === 'b')
    return {
      k: 'cp_' + k,
      n: CP_B[k].s,
      tag: c.b ? '横批 · 替换' : '新横批',
      d: CP_B[k].d(),
      dur: '整局',
      cls: 'cp',
      hint: c.b ? `替换掉「${CP_B[c.b].s}」` : '',
      go: () => cpSet('b', k),
    };
  const L = c[kind + 'l'],
    own = c[kind] === k,
    lv = own ? L + 1 : L || 1,
    tab = kind === 'u' ? CP_U : CP_L,
    text = (x, v) => (kind === 'u' ? cpTextU(x, v, '') : cpTextL(x, v));
  return {
    k: `cp_${kind}_${k}`,
    n: tab[k].s,
    tag: own ? `${cpKindN[kind]} ${L} → ${lv} 级` : L ? `${cpKindN[kind]} · 替换` : `新${cpKindN[kind]}`,
    d: text(k, lv),
    dur: '整局',
    cls: 'cp',
    hint: own ? `现在：${text(k, L)}` : L ? `替换掉「${tab[c[kind]].s}」，还是 ${lv} 级` : '',
    go: () => cpSet(kind, k, lv),
  };
}
// 第一张保证上联，第二张保证下联，之后升级、替换、横批混着出。别的联永远能换，所以不会空
export function cpRoll() {
  const c = P.cp,
    r = cpRand(c.picks),
    out: CpPick[] = [],
    all = (kind: CpPick[0], tab): CpPick[] =>
      Object.keys(tab)
        .filter(k => k !== c[kind])
        .map(k => [kind, k]),
    grab = (a: CpPick[]) => a.splice((r() * a.length) | 0, 1)[0];
  if (!c.u || !c.l) {
    const a = c.u ? all('l', CP_L) : all('u', CP_U);
    while (out.length < 3 && a.length) out.push(grab(a));
    return out.map(cpOpt);
  }
  const up: CpPick[] = [];
  if (c.ul < CPS.max) up.push(['u', c.u]);
  if (c.ll < CPS.max) up.push(['l', c.l]);
  const bs = c.noB ? [] : all('b', CP_B);
  // 还没有横批时留一格给横批；能升级时留一格给升级
  if (!c.b && bs.length) out.push(grab(bs));
  if (up.length) out.push(grab(up));
  const pool: [number, CpPick][] = [
    ...up.map((o): [number, CpPick] => [3, o]),
    ...[...all('u', CP_U), ...all('l', CP_L), ...bs].map((o): [number, CpPick] => [0.6, o]),
  ];
  while (out.length < 3 && pool.length) {
    let s = r() * pool.reduce((a, b) => a + b[0], 0),
      i = 0;
    while ((s -= pool[i][0]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0][1]);
  }
  return out.map(cpOpt);
}
export function cpAsk() {
  const c = P.cp,
    o = cpRoll(),
    now = [
      c.u && [`上联 ${c.ul} 级`, CP_U[c.u].s, cpTextU()],
      c.l && [`下联 ${c.ll} 级`, CP_L[c.l].s, cpTextL()],
      c.b && ['横批', CP_B[c.b].s, CP_B[c.b].d()],
    ].filter(Boolean),
    lead = !c.u ? '挑一条上联，它决定什么时候触发' : !c.l ? '再挑一条下联，它决定触发什么' : '升一级、换一条，都行';
  c.picks++;
  ask('捡到红纸', lead, o, {
    html: now.length
      ? `<div class="cp-now"><b>门上现在贴着</b>${now.map(([a, s, d]) => `<p><span>${a}</span><strong>${s}</strong>${d}</p>`).join('')}</div>`
      : '',
    acts: cpPair()
      ? [
          [
            `先不换（得 ${CPS.skip} 铜钱）`,
            () => {
              if (performance.now() - opened < 250) return; // 和选项一样防误触
              P.money += CPS.skip;
              close();
            },
            1,
          ],
        ]
      : [],
  });
}
