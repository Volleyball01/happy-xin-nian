// 顶部状态栏和武器格子
import { skipTick } from './skip';
import { godLeft } from './gods';
import { yanOn } from './gods-2';
import { mode, P, BS, T } from './state';
import { $ } from './dom';
import { clamp, clock } from './util';
import { icon } from './sprites';
import { WP, PS, SY } from './data-gear';
import { BUFF } from './data-world';
import { teachHud } from './teach';
import { sfx } from './audio';
import { syn, bf, note, maxChg, rollCd } from './stats';
import { END_TXT } from './endless';
import { moodHint } from './night';
import { fearHud } from './nianfight-draw';
import { cpHud } from './couplet-draw';
import { pcBusy } from './papercut';
import { ZOO, zdIcon } from './zodiac';
import { lfOn } from './lantern';
import { mapNow } from './map';
import { SKIN_ART } from './skin-art';

let moodS = '',
  ultS: string = null,
  ultN = -1,
  dashS = '',
  dashP = '';
// 年味条：只有变了才动页面
function moodHud() {
  const n = Math.floor(P.mood),
    h = mode === 'menu' ? '' : moodHint(),
    s = n + (P.moodOn ? 'f' : '') + h;
  if (s === moodS) return;
  moodS = s;
  $('moodf').style.width = n + '%';
  $('mood').className = P.moodOn ? 'full' : '';
  $('mood').setAttribute('aria-label', '年味 ' + n);
  $('moodh').hidden = !h;
  $('moodh').textContent = h;
}
// 翻滚和大招：都只在数值变了时才动页面
function skillHud() {
  const max = maxChg(),
    cd = rollCd(),
    left = P.chg < max ? Math.max(0, P.dcd) : 0,
    fill = P.chg >= max ? 100 : Math.round((1 - left / cd) * 25) * 4,
    num = P.chg ? '' : left.toFixed(1),
    s = P.chg + '/' + max + ' ' + fill + ' ' + num;
  if (s !== dashS) {
    dashS = s;
    $('dash').className = P.chg ? (P.chg < max ? 're' : '') : 'cd';
    $('dashf').style.transform = `translateY(${clamp(100 - fill, 0, 100)}%)`;
    $('dashn').textContent = num;
    $('dash').setAttribute('aria-label', !P.chg ? '翻滚，冷却中' : max > 1 ? `翻滚，剩 ${P.chg} 次` : '翻滚');
    const pips = max > 1 ? P.chg + '/' + max : '';
    if (pips !== dashP) {
      dashP = pips;
      $('dashp').innerHTML = pips
        ? Array.from({ length: max }, (_, i) => (i < P.chg ? '<i class="on"></i>' : '<i></i>')).join('')
        : '';
    }
  }
  const u = Math.floor(clamp(P.ult, 0, 100)),
    full = P.ult >= 100;
  $('ult').className = (full ? 'full' : '') + (P.zo.k ? ' zd' : '');
  if (u !== ultN) {
    ultN = u;
    $('ultf').style.transform = `translateY(${100 - u}%)`;
    $('ultn').textContent = u < 100 ? u + '%' : '';
  }
  // 大招按钮上印着当前生肖，没选生肖就是狮头
  if (ultS !== P.zo.k) {
    ultS = P.zo.k;
    $('ultz').src = ultS ? icon(zdIcon(ultS)) : SKIN_ART.ult.url;
    $('ult').setAttribute('aria-label', ultS ? '大招：醒狮吼接' + ZOO[ultS].s : '大招');
  }
}
export let bfS = '';
export function hud() {
  teachHud();
  $('xp').firstChild.style.width = clamp((P.xp / P.need) * 100, 0, 100) + '%';
  // 手机血条窄，护盾和复活放到等级后面
  const kept = (P.sh ? `　盾 ${P.sh}` : '') + (P.rev ? `　复活 ${P.rev}` : ''),
    slim = innerWidth <= 620 && !(innerWidth > innerHeight && innerHeight <= 520); // 横屏时等级后面是经验条，照样写在血条里
  $('lv').textContent = P.lv + ' 级' + (slim ? kept : '');
  $('time').textContent = clock(T) + (P.dm ? ' ' + END_TXT.dmTag : '');
  $('time').className = P.dm ? 'dm' : '';
  $('kills').textContent = P.kills + ' 击退';
  $('cash').textContent = (P.money | 0) + ' 铜钱';
  moodHud();
  cpHud();
  $('hpf').style.width = clamp((P.hp / P.mhp) * 100, 0, 100) + '%';
  $('hpt').textContent = Math.ceil(P.hp) + ' / ' + Math.round(P.mhp) + (slim ? '' : kept);
  $('vig').className =
    P.sun > 0.5 ? 'sun' : mode !== 'menu' && !(P.winT > 0) && !yanOn() && P.hp < P.mhp * 0.3 ? 'low' : '';
  document.body.classList.toggle('finale', P.winT > 0 || pcBusy()); // 演出时收起翻滚和大招按钮
  skipTick();
  document.body.classList.toggle('lantern', lfOn()); // 逛灯会时只留声音和暂停
  skillHud();
  const lt = $('labtag'),
    lb = $('labbtn');
  if (lt) {
    lt.hidden = !P.lab;
    lt.textContent = P.lab ? '练功房' : '';
  }
  if (lb) lb.hidden = !P.lab || mode !== 'play';
  $('tourbtn').hidden = !P.lab || !P.tour || mode !== 'play';
  const b = BS.find(q => q.k === 'boss' || q.k === 'boss2') || BS.at(-1);
  $('boss').hidden = !b;
  fearHud(b);
  if (b) {
    $('bn').textContent = b.n + (b.k === 'poor4' ? `　口袋里 ${Math.floor(b.bag)} 铜钱` : '');
    $('bf').style.width = clamp((b.hp / b.mhp) * 100, 0, 100) + '%';
  }
  const s =
    Object.keys(P.bf)
      .filter(bf)
      .map(k => `<span><img alt="" src="${icon(k)}">${BUFF[k]} ${Math.ceil(P.bf[k])}</span>`)
      .join('') +
    godLeft()
      .map(([k, n, t]) => `<span><img alt="" src="${icon(k)}">${n} ${Math.ceil(t)}</span>`)
      .join('') +
    (P.clone ? `<span><img alt="" src="${icon('laotian')}">分身 ${Math.ceil(P.clone.t)}</span>` : '') +
    (P.wx ? `<span>${P.wx.k === 'snow' ? '下雪' : '子时'} ${Math.ceil(P.wx.t)}</span>` : '') +
    ((P.map && mapNow().chip?.(icon)) || '');
  if (s !== bfS) $('bfs').innerHTML = bfS = s;
  const mini = P.map && mode !== 'menu' && !P.dawn && mapNow().mini;
  if ($('camap').hidden !== !mini) $('camap').hidden = !mini;
  mini && mini();
}
export function slots() {
  const S1 = (k, n, l, e?) =>
    `<span class="${e ? 'evo' : ''}"><img alt="${n}" src="${icon(k)}"><small>${e ? '' : l}</small></span>`;
  $('slots').innerHTML =
    Object.keys(P.wp)
      .map(k => S1(k, WP[k].n, P.wp[k], P.evo[k]))
      .join('') +
    Object.keys(P.ps)
      .map(k => S1(k, PS[k].n, P.ps[k]))
      .join('');
  SY.forEach((s, i) => {
    if (syn(i) && !P.syn[i]) {
      P.syn[i] = 1;
      note('连携：' + s[2], 32);
      sfx('evo');
    }
  });
}
