// 升级选项
import { P, opts, setOpts, rn, M } from './state';
import { touch } from './dom';
import { WP, PS, SK, UP, SY, WP_SLOTS, PS_SLOTS, WP_MAX, PS_MAX, DUMP_HP, evoName, evoDesc } from './data-gear';
import { sfx } from './audio';
import { u, ps, sk, note, ach, heal } from './stats';
import { ask } from './panel';
import { ZD, zdCanUp, zdLuck, zdOpt } from './zodiac';

export const wOpt = k => {
  const L = P.wp[k] || 0,
    w = WP[k],
    s = SY.find(
      a =>
        a.includes(k) &&
        P.wp[a[0] === k ? a[1] : a[0]] &&
        !P.syn[SY.indexOf(a)] &&
        a[0] !== a[1] &&
        (a[0] === k || a[1] === k),
    );
  return {
    k,
    n: w.n,
    tag: L ? `${L} → ${L + 1} 级` : '新武器',
    d: L ? w.up[L - 1] : w.d,
    dur: '整局',
    hint: s
      ? `与「${WP[s[0] === k ? s[1] : s[0]].n}」都到 3 级触发「${s[2]}」`
      : P.ps[w.pair]
        ? '已有进化搭档'
        : `满级配「${PS[w.pair].n}」可进化`,
    go() {
      P.wp[k] = L + 1;
      M.seen[k] = 1;
      P.maxW = Math.max(P.maxW, Object.keys(P.wp).length);
    },
  };
};
export const pOpt = k => {
  const L = ps(k),
    o = Object.keys(P.wp).find(w => WP[w].pair === k && !P.evo[w]);
  // 拿新宝物时提示剩余格子；最后一格又配不上现有武器时，说清谁还缺什么
  let slot = '';
  if (!L) {
    const free = PS_SLOTS - Object.keys(P.ps).length,
      miss = Object.keys(P.wp)
        .filter(w => !P.evo[w] && !ps(WP[w].pair))
        .map(w => `「${WP[w].n}」还缺「${PS[WP[w].pair].n}」`);
    slot = free === 1 && !o && miss.length ? '最后一格，' + miss.join('，') : `宝物格还剩 ${free} 格`;
  }
  return {
    k,
    n: PS[k].n,
    tag: L ? `${L} → ${L + 1} 级` : '新宝物',
    d: PS[k].d,
    dur: '整局',
    slot,
    hint: !L && o ? `「${WP[o].n}」的进化搭档` : '',
    go() {
      P.ps[k] = L + 1;
      if (k === 'dump') {
        P.mhp += DUMP_HP;
        P.hp += DUMP_HP;
      }
    },
  };
};
export const kOpt = k => {
  const L = sk(k);
  return {
    k,
    n: SK[k].n,
    tag: SK[k].m > 1 && L ? `${L} → ${L + 1} 级` : '身手',
    d: SK[k].d(L),
    dur: '整局',
    go() {
      P.sk[k] = L + 1;
      if (k === 'roll2') P.chg++;
    },
  };
};
export const uOpt = k => ({
  k,
  n: UP[k].n,
  tag: u(k) ? `已有 ${u(k)} 层` : '小属性',
  d: UP[k].d,
  dur: '整局',
  go() {
    P.up[k] = u(k) + 1;
    if (k === 'hp') {
      P.mhp += 15;
      P.hp += 15;
    }
  },
});
export const haveW = k => !WP[k].cost || M.wp[k] || P.daily || P.lab || (P.ch === 'smith' && k === 'ironI');
export const evoOpt = (k: string, e: number) => ({
  k: e === 2 ? WP[k].k2 : k,
  evo: e,
  n: evoName(k, e),
  tag: WP[k].ev2 ? '进化二选一' : '武器进化',
  d: evoDesc(k, e),
  dur: '整局',
  hint: `由「${WP[k].n}」进化`,
  go() {
    P.evo[k] = e;
    sfx('evo');
    note(evoName(k, e) + '！', 32);
    if (Object.keys(P.evo).length >= 4) ach('evo');
  },
});
export function roll() {
  // 有两种进化的武器两张卡一起给，选了就定下；放不下整组就下次再给
  const evo = [];
  for (const k of Object.keys(P.wp)) {
    if (!(P.wp[k] === 6 && !P.evo[k] && P.ps[WP[k].pair])) continue;
    const group = (WP[k].ev2 ? [1, 2] : [1]).map(e => evoOpt(k, e));
    if (evo.length + group.length <= 3) evo.push(...group);
  }
  const wn = Object.keys(P.wp).length,
    pn = Object.keys(P.ps).length,
    pool = [];
  for (const k in WP) {
    const L = P.wp[k] || 0;
    if (L ? L < WP_MAX : wn < WP_SLOTS && haveW(k)) pool.push([L ? 2.4 : 1.4, () => wOpt(k)]);
  }
  const want = new Set(
    Object.keys(P.wp)
      .filter(k => !P.evo[k])
      .map(k => WP[k].pair),
  );
  for (const k in PS) {
    const L = ps(k);
    if (L ? L < PS_MAX : pn < PS_SLOTS) pool.push([L ? 1.1 : want.has(k) ? 2 : 0.8, () => pOpt(k)]);
  }
  // 身手 5 级、小属性 9 级才出现；武器和宝物提前配满时（练功房）提前放开，别误报“都升满了”
  const few = () => evo.length + pool.length < 3;
  if (P.lv > 4 || few())
    for (const k in SK) if (sk(k) < SK[k].m && (!SK[k].req || sk(SK[k].req))) pool.push([0.75, () => kOpt(k)]);
  if (P.lv > 8 || few())
    for (const k in UP) if (u(k) < UP[k].m && !(UP[k].no && u(UP[k].no))) pool.push([0.22, () => uOpt(k)]);
  const out: any[] = evo.slice(0, 3);
  while (out.length < 3 && pool.length) {
    let s = rn.up() * pool.reduce((a, b) => a + b[0], 0),
      i = 0;
    while ((s -= pool[i][0]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0][1]());
  }
  // 生肖强化是额外的第四张，不影响武器和宝物出现的机会
  if (out.length && zdCanUp() && P.lv >= ZD.from && zdLuck() < ZD.p) out.push(zdOpt());
  return out.length ? out : fullOpts();
}
// 能升的都升满了：给两个实惠，免得面板空着关不掉
const fullOpts = () => [
  {
    k: 'dumpling',
    n: '热饺子',
    tag: '都升满了',
    d: '回复 30% 生命',
    dur: '立即生效',
    go() {
      heal(P.mhp * 0.3);
    },
  },
  {
    k: 'packet',
    n: '红包',
    tag: '都升满了',
    d: '得 30 铜钱',
    dur: '立即生效',
    go() {
      P.money += 30;
    },
  },
];
export function levelUp() {
  P.pend--;
  sfx('level');
  const show = () =>
    ask('升级了', touch ? '选一个' : `选一个，也可以按数字键 1 到 ${Math.max(3, opts.length)}`, opts, {
      acts:
        P.rr > 0
          ? [
              [
                `换一批（剩 ${P.rr} 次）`,
                () => {
                  P.rr--;
                  setOpts(roll());
                  show();
                },
                1,
              ],
            ]
          : [],
    });
  setOpts(roll());
  show();
}
