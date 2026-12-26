// 年货单：开局前列好想凑的武器和宝物，进院子对着选。只做记号：不改出现的机会，也不影响“推荐”（advice.ts）
import { M, P } from './state';
import { $ } from './dom';
import { icon } from './sprites';
import { PS, PS_SLOTS, WP, WP_SLOTS } from './data-gear';
import { BUILDS, buildSyn } from './guide-data';
import { savePart } from './save';
import { panel } from './panel';
import { menu } from './menu';
import { pauseBoard } from './pause-board';
import { zdOpen } from './zodiac';

export type YhList = { w: string[]; x: string[] }; // w 武器，x 搭档以外自己挑的宝物
const YH_N = ['单子一', '单子二', '单子三'];
export const yhOpen = () => zdOpen(); // 打完过一局才出现，新玩家不用管
const yhData = () => (M.yh ||= { on: 0, l: [] });
// 存档和导入的内容不可信，只留认得的
export function yhNorm(v: any): { on: number; l: YhList[] } | undefined {
  const l = (Array.isArray(v?.l) ? v.l : []).slice(0, YH_N.length).map(q => {
    const pick = (a: any, tb: object, n: number) =>
        [...new Set((Array.isArray(a) ? a : []).filter(k => typeof k === 'string' && Object.hasOwn(tb, k)))].slice(
          0,
          n,
        ) as string[],
      w = pick(q?.w, WP, WP_SLOTS),
      pair = w.map(k => WP[k].pair);
    return {
      w,
      x: pick(q?.x, PS, PS_SLOTS)
        .filter(k => !pair.includes(k))
        .slice(0, PS_SLOTS - w.length),
    };
  });
  const on = Number.isInteger(v?.on) && v.on > 0 && v.on <= YH_N.length ? v.on : 0;
  return l.length || on ? { on, l } : undefined;
}
const yhAt = (i: number): YhList => yhData().l[i - 1] || { w: [], x: [] };
export const yhPs = (q: YhList) => [...q.w.map(k => WP[k].pair), ...q.x];
// 正带着的单子；没带或者是空的都算没有
export function yhNow(): YhList | null {
  if (!M.yh?.on) return null;
  const q = yhAt(M.yh.on);
  return q.w.length || q.x.length ? q : null;
}
const YH_ASK = ['升级了', '选起手武器', '换成哪一件？'];
export function yhMark(title: string, o: any): boolean {
  const q = YH_ASK.includes(title) ? yhNow() : null;
  if (!q) return false;
  return q.w.some(k => o.k === k || (o.evo && o.k === WP[k].k2)) || yhPs(q).includes(o.k);
}

// ---------- 列单子 ----------
const yhSeg = () =>
  `<div class="seg" role="group" aria-label="带哪张年货单">${['不带', ...YH_N]
    .map(
      (n, i) =>
        `<button type="button" data-yh="on" data-k="${i}" class="${(M.yh?.on || 0) === i ? 'on' : ''}">${n}</button>`,
    )
    .join('')}</div>`;
const yhCell = (a: string, k: string, n: string, on: boolean, sub: string, off = false) =>
  `<button type="button" data-yh="${a}" data-k="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off ? 'disabled' : ''}><img alt="" src="${icon(k)}"><b>${n}</b><small>${sub}</small></button>`;
function yhEdit() {
  const q = yhAt(M.yh.on),
    pair = q.w.map(k => WP[k].pair),
    ps = yhPs(q),
    syn = buildSyn(q.w);
  return `<p class="gd-note">套一套现成的，还能再改：</p><div class="lab-presets">${Object.entries(BUILDS)
    .map(([k, b]) => `<button type="button" data-yh="build" data-k="${k}">${b.n}</button>`)
    .join('')}<button type="button" data-yh="clear" data-k="">清空</button></div>
<h2>武器 <small>${q.w.length}/${WP_SLOTS}</small></h2><div class="yh-g">${Object.keys(WP)
    .map(k => {
      const on = q.w.includes(k);
      return yhCell(
        'wp',
        k,
        WP[k].n,
        on,
        WP[k].cost && !M.wp[k] ? '还没解锁' : `搭档 ${PS[WP[k].pair].n}`,
        !on && q.w.length >= WP_SLOTS,
      );
    })
    .join('')}</div>
<p class="gd-note">${syn.length ? `能凑出连携：${syn.join('、')}` : '选两件能搭的武器，这里会写出连携'}</p>
<h2>宝物 <small>${ps.length}/${PS_SLOTS}</small></h2><div class="yh-g">${Object.keys(PS)
    .map(k => {
      const by = q.w.find(w => WP[w].pair === k),
        on = ps.includes(k);
      return yhCell(
        'ps',
        k,
        PS[k].n,
        on,
        by ? `配${WP[by].n}` : on ? '自己挑的' : '',
        !!by || (!on && ps.length >= PS_SLOTS),
      );
    })
    .join('')}</div>${pair.length ? '<p class="gd-note">武器的搭档宝物会自动填上，剩下的格子自己挑。</p>' : ''}`;
}
export function yhPage() {
  yhData();
  panel('年货单', '列好想凑的，进院子对着选。只做记号，不影响东西怎么出现', {
    html: `<div class="gd yh">${yhSeg()}${M.yh.on ? yhEdit() : '<p class="gd-note">现在没带单子。选一张就能列，选了哪张就带哪张。</p>'}</div>`,
    back: () => menu(),
    acts: [['返回', () => menu()]],
  });
}
// 暂停面板里的进度。一张单子都没列过就不显示
export function yhBoard() {
  if (!M.yh?.l.some(q => q && (q.w.length || q.x.length))) return '';
  const q = yhNow(),
    cell = (k: string, n: string, L: number, full: boolean) =>
      `<span class="${L ? 'got' : full ? 'no' : ''}"><img alt="" src="${icon(k)}">${n} ${L ? L + ' 级' : full ? '没格子了' : '还没有'}</span>`,
    wf = Object.keys(P.wp).length >= WP_SLOTS,
    pf = Object.keys(P.ps).length >= PS_SLOTS;
  return `${yhSeg()}${
    q
      ? `<div class="yh-now">${q.w.map(k => cell(k, WP[k].n, P.wp[k] || 0, wf)).join('')}${yhPs(q)
          .map(k => cell(k, PS[k].n, P.ps[k] || 0, pf))
          .join('')}</div>`
      : `<p class="pz-none">${M.yh.on ? '这张还是空的' : '这局没带单子'}</p>`
  }`;
}
export function yhCopy(k: string) {
  const d = yhData(),
    b = BUILDS[k];
  if (!d.on) d.on = 1;
  while (d.l.length < d.on) d.l.push({ w: [], x: [] });
  const pair = b.wp.map(w => WP[w].pair);
  d.l[d.on - 1] = { w: [...b.wp], x: b.ps.filter(p => !pair.includes(p)) };
}
export function yhDo(a: string, k: string) {
  const d = yhData(),
    inGame = !!$('menu').querySelector('.pz');
  if (a === 'on') d.on = +k;
  else if (a === 'build') yhCopy(k);
  else {
    if (!d.on) return;
    while (d.l.length < d.on) d.l.push({ w: [], x: [] });
    const q = d.l[d.on - 1];
    if (a === 'clear') q.w = q.x = [];
    if (a === 'wp') {
      if (q.w.includes(k)) q.w = q.w.filter(w => w !== k);
      else if (q.w.length < WP_SLOTS) {
        q.w = [...q.w, k];
        q.x = q.x.filter(p => p !== WP[k].pair).slice(0, PS_SLOTS - q.w.length);
      }
    }
    if (a === 'ps') {
      if (q.x.includes(k)) q.x = q.x.filter(p => p !== k);
      else if (!yhPs(q).includes(k) && yhPs(q).length < PS_SLOTS) q.x = [...q.x, k];
    }
  }
  savePart('yh');
  // 重画以后还停在原来的位置
  const el = $('panel'),
    m = $('menu'),
    y = [el.scrollTop, m.scrollTop];
  if (inGame) m.innerHTML = pauseBoard();
  else yhPage();
  [el.scrollTop, m.scrollTop] = y;
}
$('menu').addEventListener('click', e => {
  const b = (e as any)?.target?.closest?.('button'),
    d = b?.dataset;
  if (d?.yh && !b.disabled) yhDo(d.yh, d.k);
});
