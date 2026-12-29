// 全屏主界面：除夕夜的院门前面站着选中的角色。这里管状态、按钮和转场，布景在 title-art.ts，每帧的画在 title-draw.ts。
// 面板还是 panel.ts 那一套，主界面只是给它换了身打扮（#panel.home），所以入口和按钮的规矩不变。
import { mode, M } from './state';
import { $, calm, main } from './dom';
import { CH, DF } from './data-world';
import { MAP_N, mapNorm } from './map';
import { ZOO, zdIcon, zdNorm, zdOpen } from './zodiac';
import { icon } from './sprites';
import { qualNow } from './quality-ui';
import { TI_WORDS } from './title-art';
import { TI_GO, TI_OUT, tiDraw, tiFlash, tiFree, tiHeld, tiHeroHit, tiLayFor, tiNianAt, tiThumb } from './title-draw';
import type { TiSt } from './title-draw';
import { sfx } from './audio';

const TI: TiSt = {
  t: 0,
  map: '',
  ch: 'lion',
  shade: false,
  zo: '',
  from: 0,
  at: -9,
  boo: -9,
  joy: -9,
  px: -1,
  py: 0,
  go: -1,
  lv: 0,
};
let tiSee = '', // 正在看哪个角色，空就是选中的那个
  tiDrop = '', // 哪个抽屉开着：map、df、zo、more
  tiKey = '', // 重画面板以后，焦点回到哪个按钮
  tiLast = 0, // 上次画是什么时候
  tiDirty = true,
  tiFoot = 0,
  tiGlow = 0;
export const tiHid = (k: string) => CH[k].hide && !M.own[k];
export const tiSeen = () => (CH[tiSee] ? tiSee : M.ch);
export const tiHome = () => mode === 'menu' && String($('panel').className).includes('home');
export const titleBusy = () => TI.go >= 0;
export const titleDirty = () => {
  tiDirty = true;
};

// ---------- 按钮 ----------
// 角色名牌、换角色的箭头和头像
export function tiWho() {
  const k = tiSeen(),
    c = CH[k],
    hid = tiHid(k),
    own = M.own[k],
    gap = Math.ceil(c.cost - M.money);
  const buy =
    own || hid
      ? ''
      : `<button type="button" class="tibuy" data-ch="${k}" ${gap > 0 ? 'disabled' : ''}>${gap > 0 ? `${c.cost} 压岁钱解锁，还差 ${gap}` : `花 ${c.cost} 压岁钱解锁`}</button>`;
  return `<div class="tiwho"><button type="button" class="tiar" data-see="-1" aria-label="上一个角色"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button><div class="tinm" aria-live="polite"><b>${hid ? '？？？' : c.n}</b><p class="cd">${hid ? c.hide : c.d}</p>${buy}</div><button type="button" class="tiar" data-see="1" aria-label="下一个角色"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg></button><div class="chs">${Object.keys(
    CH,
  )
    .map(
      q =>
        `<button type="button" data-see="${q}" class="${q === k ? 'on' : ''} ${tiHid(q) ? 'hid' : M.own[q] ? '' : 'lk'}" aria-label="${tiHid(q) ? '？？？' : CH[q].n + (M.own[q] ? '' : '，还没解锁')}"><img alt="" src="${icon(q)}"></button>`,
    )
    .join('')}</div></div>`;
}
// 三个小牌子：地图、难度、生肖。点开是抽屉，再点收起
export function tiPick(map: string, df: string, zo: string) {
  const m = mapNorm(M.map),
    z = zdNorm(M.zo),
    chip = (k: string, t: string, n: string, img: string) =>
      `<button type="button" class="tichip" data-drop="${k}" aria-expanded="${tiDrop === k}" aria-label="${t}：${n}，点开可以换">${img}<span><small>${t}</small><b>${n}</b></span></button>`,
    drop = (k: string, h: string) => `<div class="tidrop" data-box="${k}" ${tiDrop === k ? '' : 'hidden'}>${h}</div>`;
  return `<div class="tipick">${chip('map', '地图', MAP_N[m], `<i class="tith" data-th="${m}"></i>`)}${chip('df', '难度', DF[M.df].n, '<i class="tidf">' + '<u></u>'.repeat(M.df + 1) + '</i>')}${
    zdOpen()
      ? chip('zo', '生肖', z ? ZOO[z].n : '不带', z ? `<img alt="" src="${icon(zdIcon(z))}">` : '<i class="tino"></i>')
      : ''
  }${drop('map', map)}${drop('df', df)}${zdOpen() ? drop('zo', zo) : ''}</div>`;
}
// 画完面板以后：把入口分成一排常用的和“更多”，再把焦点还回去
export function tiDress() {
  const all: any[] = Array.from($('acts').children),
    nav: any = document.createElement('div'),
    box: any = document.createElement('div'),
    more: any = document.createElement('button');
  nav.className = 'tinav';
  box.className = 'timore';
  box.hidden = tiDrop !== 'more';
  for (const b of all.slice(1)) (b.dataset.more ? box : nav).append(b);
  more.textContent = '更多';
  more.type = 'button';
  more.className = 'sub tim';
  more.setAttribute('aria-expanded', String(tiDrop === 'more'));
  more.dataset.drop = 'more';
  more.onclick = () => tiOpen('more');
  nav.append(more);
  $('acts').append(nav, box);
  tiShow();
  tiFit();
  for (const p of document.querySelectorAll('.tith') as any) {
    // 缩略图要现画，先让面板出来
    const m = p.dataset.th;
    setTimeout(() => {
      if (p.isConnected) p.style.backgroundImage = `url(${tiThumb(m)})`;
    }, 30);
  }
  if (tiKey) $('card').querySelector(tiKey)?.focus?.({ preventScroll: true });
  tiKey = '';
  tiDirty = true;
}
// 版式和门的位置告诉样式表：名牌要正对着大门
function tiFit() {
  const L = tiLayFor(innerWidth, innerHeight, innerHeight * 0.8);
  $('panel').dataset.ti = L.m;
  // 有刘海时卡片比屏幕窄，按卡片换算，名牌才对得准画布上的门
  const r = $('card').getBoundingClientRect?.(),
    x = r?.width ? (L.gx * (innerWidth / L.w) - r.left) / r.width : L.gx / L.w;
  $('card').style.setProperty?.('--gx', String(x * 100));
}
function tiShow() {
  const k = tiSeen();
  if (k !== TI.ch) TI.at = TI.t;
  TI.ch = k;
  TI.shade = !M.own[k];
  TI.map = mapNorm(M.map);
  TI.zo = zdOpen() ? zdNorm(M.zo) : '';
}
function tiOpen(k: string) {
  tiDrop = tiDrop === k ? '' : k;
  for (const b of document.querySelectorAll('.tidrop') as any) b.hidden = b.dataset.box !== tiDrop;
  for (const b of document.querySelectorAll('[data-drop]') as any)
    b.setAttribute('aria-expanded', String(b.dataset.drop === tiDrop));
  const q: any = document.querySelector('.timore');
  if (q) q.hidden = tiDrop !== 'more';
}
// 重画面板前记下焦点在谁身上
export function tiMark(d: any) {
  for (const k of ['see', 'drop', 'map', 'df', 'zo', 'ch']) if (d[k] !== undefined) tiKey = `[data-${k}="${d[k]}"]`;
}
export const tiReset = () => {
  tiSee = tiDrop = '';
};
// 点了就换：有的直接选中，没有的先看看剪影和价钱
export function tiTurn(v: string) {
  const L = Object.keys(CH),
    i = L.indexOf(tiSeen()),
    j = v === '1' || v === '-1' ? (i + +v + L.length) % L.length : L.indexOf(v);
  if (j < 0) return '';
  TI.from = v === '1' || v === '-1' ? +v : Math.sign(j - i);
  tiSee = L[j];
  return M.own[tiSee] ? tiSee : '';
}
// 主界面自己的按钮。返回真就不用往下走了
export function tiClick(d: any) {
  if (d.drop) {
    tiOpen(d.drop);
    return true;
  }
  return false;
}

// ---------- 转场 ----------
// 开局逻辑已经跑完，这里只是让画面晚一点跟上：开门、推进去，随便按一下就跳过
export function titleLeave() {
  if (mode !== 'menu') return;
  tiReset();
  TI.go = 0;
  document.body.classList.toggle('tigo', true);
}
const tiSkip = (e: any) => {
  if (TI.go < 0 || !tiHeld()) return;
  TI.go = TI_GO;
  e.stopPropagation();
  e.preventDefault();
};
addEventListener('keydown', tiSkip, true);
addEventListener('pointerdown', tiSkip, true);

// ---------- 每帧 ----------
let tiOn = false;
function tiSwitch(v: boolean) {
  if (tiOn === v) return;
  tiOn = v;
  document.body.classList.toggle('ti', v);
  if (!v) tiFree();
  else {
    tiLast = 0;
    tiDirty = true;
    document.fonts?.load('40px "Ma Shan Zheng"', TI_WORDS).then(titleDirty, () => {});
  }
}
// 返回真表示这一帧归主界面画，对局那套不用画
export function titleFrame(now: number) {
  if (mode !== 'menu' && TI.go < 0) {
    tiSwitch(false);
    return false;
  }
  tiSwitch(true);
  const home = tiHome(),
    lv = qualNow(),
    // 平时跟着屏幕刷新率画，省电一档约 60 帧，二档约 30 帧；减少动态时只有变了才画；盖着别的面板时一帧不画
    gap = lv >= 2 ? 31 : lv ? 14 : 0,
    dt = Math.min(0.1, (now - tiLast) / 1000);
  if (TI.go >= 0) {
    if (tiLast) TI.go += dt;
    if (TI.go >= TI_GO || !tiHeld()) {
      TI.go = -1;
      tiGlow = calm ? 0 : TI_OUT;
      document.body.classList.toggle('tigo', false);
      if (mode !== 'menu') {
        tiSwitch(false);
        return false;
      }
    }
  } else if (tiLast && !tiDirty && (!home || calm || now - tiLast < gap)) return true;
  tiLast = now;
  tiDirty = false;
  if (home || TI.go >= 0) TI.t += dt;
  TI.lv = lv;
  const w = innerWidth,
    h = innerHeight,
    r: any = home && document.querySelector('.tiwho')?.getBoundingClientRect();
  if (r?.height) tiFoot = Math.round(r.top) - (h <= 520 ? 2 : 8);
  if (!(tiFoot > h * 0.3 && tiFoot < h)) tiFoot = Math.round(h * 0.8);
  tiDraw(TI, w, h, tiFoot);
  return true;
}
// 进了对局，门里的光再淡一小会儿
export function titleGlow(dt: number) {
  if (tiGlow <= 0) return;
  tiFlash(tiGlow / TI_OUT);
  tiGlow -= dt;
}
addEventListener('resize', () => {
  tiFit();
  tiDirty = true;
});

// ---------- 键盘和点年兽 ----------
addEventListener('keydown', e => {
  if (!tiHome() || TI.go >= 0 || (e.target as any)?.closest?.('input, textarea')) return;
  const at: any = document.activeElement,
    inBox = at?.closest?.('.tidrop, .timore');
  if (e.code === 'Escape' && tiDrop) {
    const k = tiDrop;
    tiOpen(k);
    ($('card').querySelector(`[data-drop="${k}"]`) as any)?.focus();
    e.stopImmediatePropagation();
  } else if (!inBox && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault();
    ($('card').querySelector(`.tiar[data-see="${e.code === 'ArrowLeft' ? -1 : 1}"]`) as any)?.click();
  } else if (e.code === 'Enter' && !e.repeat && (!at || at === document.body)) $('acts').children[0]?.click();
});
$('panel').addEventListener('pointermove', (e: PointerEvent) => {
  TI.px = e.clientX;
  TI.py = e.clientY;
});
$('panel').addEventListener('pointerdown', (e: PointerEvent) => {
  if (!tiHome()) return;
  const el: any = e.target;
  if (tiDrop && !el.closest('.tidrop, .timore, [data-drop], #acts > button')) tiOpen(tiDrop);
  if (el.closest('button, .tidrop, .timore') || !tiHeld()) return;
  if (tiHeroHit(e.clientX, e.clientY) && TI.t - TI.joy > 1.4) {
    TI.joy = TI.t;
    sfx('pop');
    tiDirty = true;
    return;
  }
  const [x, y, h] = tiNianAt(TI);
  if (Math.abs(e.clientX - x) < h * 0.5 && e.clientY > y - h && e.clientY < y - h * 0.3 && TI.t - TI.boo > 2.4) {
    TI.boo = TI.t;
    sfx('pop');
    tiDirty = true;
  }
});
export const tiState = () => ({ ...TI, see: tiSeen(), drop: tiDrop, held: tiHeld(), cw: main.canvas?.width });
