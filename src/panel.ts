// 弹出面板和选项点击
import { setMode, P, opts, setOpts, setJoy } from './state';
import { $ } from './dom';
import { icon } from './sprites';
import { slots } from './hud';
import { guard } from './stats';
import { END_TXT } from './endless';

export let opened = 0,
  pid = 0,
  after = null;
// back：右上角一直看得见的关闭按钮，长页面不用拉到底才能返回；Esc 也走它
export function panel(t, l, { info = [], acts = [], html = '', back = null } = {}) {
  pid++;
  $('shut').hidden = !back;
  $('shut').onclick = back;
  $('panel').classList.toggle('dawn', t === END_TXT.dawnTitle || !!P.show?.done);
  $('title').textContent = t;
  $('lead').textContent = l;
  $('lead').hidden = !l;
  $('menu').innerHTML = html;
  $('info').innerHTML = info.map(([a, b]) => `<li><span>${a}</span><strong>${b}</strong></li>`).join('');
  $('acts').innerHTML = '';
  for (const [n, f, sub] of acts) {
    const b = document.createElement('button');
    b.textContent = n;
    if (sub) b.className = 'sub';
    b.onclick = f;
    $('acts').append(b);
  }
  $('opts').innerHTML = opts
    .map(
      (o, i) =>
        `<button class="opt ${o.evo ? 'evo' : ''} ${o.cls || ''}" data-i="${i}" ${o.cost > P.money ? 'disabled' : ''}><img alt="" src="${icon(o.k)}"><strong>${o.n}</strong><em>${o.cost ? o.cost + ' 铜钱' : o.tag || ''}${o.dur ? `<i class="dur">${o.dur}</i>` : ''}</em><span>${o.d || ''}</span>${o.hint ? `<u>${o.hint}</u>` : ''}${o.slot ? `<s class="slot">${o.slot}</s>` : ''}</button>`,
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
