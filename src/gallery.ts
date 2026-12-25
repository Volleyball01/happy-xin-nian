// 图鉴：分页签的卡片，点一张进大图（gallery-view.ts）。条目在 gallery-data.ts。
import { M } from './state';
import { $ } from './dom';
import { ACH } from './data-world';
import { SY, WP } from './data-gear';
import { GAL_TABS, galFront, galItems, galTalk } from './gallery-data';
import type { GalItem } from './gallery-data';
import { bigArt, bigFree } from './bigart';
import { gvOpen } from './gallery-view';

let galTab = 'foe',
  galAll: any = false,
  galList: GalItem[] = [];

const galAch = () =>
  `<h2>成就（每个奖 100 压岁钱）</h2><div class="dex a">${Object.keys(ACH)
    .map(k => {
      const on = galAll || M.ach[k],
        hid = ACH[k][2] && !on;
      return `<div class="${on ? 'got' : 'no'}"><b>${hid ? '？？？' : ACH[k][0]}</b><span>${hid ? '隐藏成就' : ACH[k][1]}</span></div>`;
    })
    .join('')}</div>`;
const galSyn = () =>
  `<h2>连携（两件武器都到 3 级）</h2><div class="dex a">${SY.map(s => `<div><b>${s[2]}</b><span>${WP[s[0]].n} + ${WP[s[1]].n}：${s[3]}</span></div>`).join('')}</div>`;
const galCard = (o: GalItem) =>
  `<button type="button" class="gc ${o.ok ? '' : 'no'}" data-gi="${o.id}"><i class="ga"></i><b>${o.ok ? o.n : '？？？'}</b><span>${o.ok ? o.d || galTalk(o)[0] : o.how}</span></button>`;
const galNum = (t: string): [number, number] => {
  if (t === 'ach') return [Object.keys(ACH).filter(k => galAll || M.ach[k]).length, Object.keys(ACH).length];
  // 角色按解锁了几个算
  const L = galList.filter(o => o.g === t && o.count);
  return [L.filter(o => (t === 'role' ? galAll || M.own[o.id.slice(5)] : o.ok)).length, L.length];
};
export function galHtml(all?: any, ach = false) {
  galAll = all;
  galList = galItems(all);
  galTab = ach ? 'ach' : galTab === 'ach' ? 'foe' : galTab;
  const num = GAL_TABS.map(([k]) => galNum(k)),
    a = num.slice(0, -1).reduce((n, q) => n + q[0], 0),
    b = num.slice(0, -1).reduce((n, q) => n + q[1], 0),
    body = (t: string) => {
      if (t === 'ach') return galAch();
      const secs = [...new Set(galList.filter(o => o.g === t).map(o => o.sec))];
      return (
        secs
          .map(
            s =>
              `${s ? `<h2>${s.replace(/（(.*)）/, ' <small>$1</small>')}</h2>` : ''}<div class="gl-grid">${galList
                .filter(o => o.g === t && o.sec === s)
                .map(galCard)
                .join('')}</div>`,
          )
          .join('') + (t === 'wp' ? galSyn() : '')
      );
    };
  return `<div class="gl"><div class="gl-tabs" role="tablist">${GAL_TABS.map(
    ([k, n], i) =>
      `<button type="button" role="tab" data-gt="${k}" class="${k === galTab ? 'on' : ''}" aria-selected="${k === galTab}">${n}<small>${num[i][0]}/${num[i][1]}</small></button>`,
  ).join(
    '',
  )}</div><div class="gl-list" tabindex="-1"><p class="gl-sum">${all ? '点一张看大图' : `已经收集 ${a}/${b}，点一张看大图`}</p>${GAL_TABS.map(
    ([k]) => `<section data-gs="${k}" ${k === galTab ? '' : 'hidden'}>${body(k)}</section>`,
  ).join('')}</div></div>`;
}

// ---------- 卡片上的贴纸：只画正在看的这一页，几张几张地画 ----------
let galJob = 0;
export function galDress() {
  const job = ++galJob,
    box: any = $('menu').querySelector('.gl-list');
  if (!box?.isConnected) return;
  // 手机上页签一行放不下，把选中的那个挪到看得见的地方
  document.querySelector('[data-gt].on')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  const todo: any[] = [];
  for (const c of box.querySelectorAll('.gc')) {
    const show = !c.closest('section').hidden,
      p = c.querySelector('.ga'),
      cv = p.firstChild;
    if (show && !cv) todo.push(c);
    else if (!show && cv) {
      bigFree(cv);
      cv.remove();
    }
  }
  const z = Math.min(2, devicePixelRatio || 1),
    run = () => {
      if (job !== galJob || !box.isConnected) return;
      const end = performance.now() + 7;
      while (todo.length && performance.now() < end) {
        const c = todo.shift(),
          o = galList.find(q => q.id === c.dataset.gi),
          s = galFront(o),
          p = c.querySelector('.ga'),
          // 放进框里：宽的按宽，高的按高
          h = Math.min(p.clientHeight, (p.clientWidth * s.h) / s.w),
          a = bigArt(s, h * z, o.ok ? '' : '#b9a58e');
        a.style.height = h + 'px';
        p.append(a);
      }
      if (todo.length) requestAnimationFrame(run);
    };
  run();
}
export function galGo(t: string) {
  if (!GAL_TABS.some(q => q[0] === t)) return;
  galTab = t;
  for (const b of document.querySelectorAll('[data-gt]') as any) {
    b.classList.toggle('on', b.dataset.gt === t);
    b.setAttribute('aria-selected', String(b.dataset.gt === t));
  }
  for (const s of document.querySelectorAll('[data-gs]') as any) s.hidden = s.dataset.gs !== t;
  const l: any = document.querySelector('.gl-list');
  if (l) l.scrollTop = 0;
  galDress();
}
// 点在图鉴里的按钮上就处理掉，返回真
export function galClick(b: any) {
  const d = b.dataset;
  if (d.gt) galGo(d.gt);
  else if (d.gi) {
    const o = galList.find(q => q.id === d.gi);
    if (o)
      gvOpen(
        galList.filter(q => q.g === o.g),
        o,
      );
  } else return false;
  return true;
}
addEventListener('keydown', e => {
  // 页签上左右键换页
  const t: any = e.target;
  if (!t?.dataset?.gt || !/^Arrow(Left|Right)$/.test(e.code)) return;
  const i = GAL_TABS.findIndex(q => q[0] === t.dataset.gt),
    n = GAL_TABS[(i + (e.code === 'ArrowLeft' ? -1 : 1) + GAL_TABS.length) % GAL_TABS.length][0];
  galGo(n);
  (document.querySelector(`[data-gt="${n}"]`) as any)?.focus();
});
