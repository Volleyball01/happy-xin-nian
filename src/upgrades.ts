// 升级选项
import { P, opts, setOpts, rn, M } from './state';
import { touch } from './dom';
import { WP, PS, SK, UP, SY } from './data-gear';
import { sfx } from './audio';
import { u, ps, sk, note, ach } from './stats';
import { ask } from './panel';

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
  return {
    k,
    n: PS[k].n,
    tag: L ? `${L} → ${L + 1} 级` : '新宝物',
    d: PS[k].d,
    hint: !L && o ? `「${WP[o].n}」的进化搭档` : '',
    go() {
      P.ps[k] = L + 1;
      if (k === 'dump') {
        P.mhp += 20;
        P.hp += 20;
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
  go() {
    P.up[k] = u(k) + 1;
    if (k === 'hp') {
      P.mhp += 15;
      P.hp += 15;
    }
  },
});
export const haveW = k => !WP[k].cost || M.wp[k] || P.daily || (P.ch === 'smith' && k === 'ironI');
export function roll() {
  const evo = Object.keys(P.wp)
    .filter(k => P.wp[k] === 6 && !P.evo[k] && P.ps[WP[k].pair])
    .map(k => ({
      k,
      evo: 1,
      n: WP[k].ev,
      tag: '武器进化',
      d: WP[k].ed,
      hint: `由「${WP[k].n}」进化`,
      go() {
        P.evo[k] = 1;
        sfx('evo');
        note(WP[k].ev + '！', 32);
        if (Object.keys(P.evo).length >= 4) ach('evo');
      },
    }));
  const wn = Object.keys(P.wp).length,
    pn = Object.keys(P.ps).length,
    pool = [];
  for (const k in WP) {
    const L = P.wp[k] || 0;
    if (L ? L < 6 : wn < 4 && haveW(k)) pool.push([L ? 2.4 : 1.4, () => wOpt(k)]);
  }
  const want = new Set(
    Object.keys(P.wp)
      .filter(k => !P.evo[k])
      .map(k => WP[k].pair),
  );
  for (const k in PS) {
    const L = ps(k);
    if (L ? L < 5 : pn < 6) pool.push([L ? 1.1 : want.has(k) ? 2 : 0.8, () => pOpt(k)]);
  }
  if (P.lv > 4)
    for (const k in SK) if (sk(k) < SK[k].m && (!SK[k].req || sk(SK[k].req))) pool.push([0.75, () => kOpt(k)]);
  if (P.lv > 8) for (const k in UP) if (u(k) < UP[k].m && !(UP[k].no && u(UP[k].no))) pool.push([0.22, () => uOpt(k)]);
  const out = evo.slice(0, 3);
  while (out.length < 3 && pool.length) {
    let s = rn.up() * pool.reduce((a, b) => a + b[0], 0),
      i = 0;
    while ((s -= pool[i][0]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0][1]());
  }
  return out;
}
export function levelUp() {
  P.pend--;
  sfx('level');
  const show = () =>
    ask('升级了', touch ? '选一个' : '选一个，也可以按数字键 1 到 3', opts, {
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
