// 弹出面板和选项点击
import { setMode, P, opts, setOpts, setJoy } from './state';
import { $ } from './dom';
import { icon } from './sprites';
import { slots } from './hud';
import { guard } from './stats';
import { END_TXT } from './endless';
import { adviceOf, TIP_REROLL } from './advice';
import { yhMark } from './shoplist';

const tagHtml = (tip: boolean, yh: boolean) =>
  tip || yh
    ? `<b class="tags">${tip ? '<i class="tip">推荐</i>' : ''}${yh ? '<i class="yhtag">单上有</i>' : ''}</b>`
    : '';

export let opened = 0,
  pid = 0,
  after = null;
// back：右上角一直看得见的关闭按钮，长页面不用拉到底才能返回；Esc 也走它
export function panel(t, l, { info = [], acts = [], html = '', back = null, home = false }: any = {}) {
  pid++;
  $('shut').hidden = !back;
  $('shut').onclick = back;
  // 全屏主界面和普通面板共用一套按钮，只是换了身打扮
  $('panel').classList.toggle('home', !!home);
  $('panel').classList.toggle('dawn', t === END_TXT.dawnTitle || !!P.show?.done);
  $('title').textContent = t;
  $('lead').textContent = l;
  $('lead').hidden = !l;
  $('menu').innerHTML = html;
  $('info').innerHTML = info.map(([a, b]) => `<li><span>${a}</span><strong>${b}</strong></li>`).join('');
  $('acts').innerHTML = '';
  const tip = adviceOf(t, opts);
  for (const [n, f, sub, x] of acts) {
    const b = document.createElement('button');
    b.textContent = tip === TIP_REROLL && n.startsWith('换一批') ? n + ' · 推荐' : n;
    if (sub) b.className = 'sub';
    if (x) {
      // 主界面的入口：带图标，不常用的收进“更多”
      const i = document.createElement('img');
      i.alt = '';
      i.src = icon(x.i);
      b.append(i);
      if (x.s) {
        const s = document.createElement('small');
        s.textContent = x.s;
        b.append(s);
      }
      if (x.more) b.dataset.more = '1';
    }
    b.onclick = f;
    $('acts').append(b);
  }
  $('opts').innerHTML = opts
    .map(
      (o, i) =>
        `<button class="opt ${o.evo ? 'evo' : ''} ${o.cls || ''}" data-i="${i}" ${o.cost > P.money ? 'disabled' : ''}>${tagHtml(i === tip, yhMark(t, o))}<img alt="" src="${icon(o.k)}"><strong>${o.n}</strong><em>${o.cost ? o.cost + ' 铜钱' : o.tag || ''}${o.dur ? `<i class="dur">${o.dur}</i>` : ''}</em><span>${o.d || ''}</span>${o.hint ? `<u>${o.hint}</u>` : ''}${o.slot ? `<s class="slot">${o.slot}</s>` : ''}</button>`,
    )
    .join('');
  $('panel').hidden = false;
  $('panel').scrollTop = 0;
  $('menu').scrollTop = 0;
  opened = performance.now();
  setJoy(null);
  P.dbuf = 0;
}
export const panelBack = () => {
  if ($('panel').hidden || $('shut').hidden || !$('shut').onclick) return false;
  $('shut').onclick();
  return true;
};
export const close = () => {
  setMode('play');
  setOpts([]);
  $('panel').hidden = true;
  if (P.dm) guard();
  else P.inv = Math.max(P.inv, 0.6);
  slots();
};
export function take(i) {
  const o = opts[i];
  if (!o || performance.now() - opened < 250 || o.cost > P.money) return;
  if (o.cost && !o.swap) P.money -= o.cost;
  const id = pid;
  o.go();
  slots();
  if (id === pid) close();
}
export const ask = (t, l, o, x?) => {
  setMode('pick');
  setOpts(o);
  panel(t, l, x);
};
