// 图鉴大图：贴纸按屏幕大小重画，背后一轮慢慢转的剪纸光晕，左右翻，下面换样子。关掉就把画布都放了。
import { $, calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, setG, GOLD, circ, ell, line, arc, swirl } from './gfx';
import { bigArt, bigFree, bigOn } from './bigart';
import { GAL_TABS, galTalk } from './gallery-data';
import type { GalItem } from './gallery-data';
import { sfx } from './audio';

// 每类一套衬底：边上、中间、光晕、地上的云
const GV_TONE: Record<string, [string, string, string, string]> = {
  foe: ['#17163f', '#4b3c90', '#8f7ae0', '#2b2766'],
  boss: ['#2c0714', '#a3202a', '#f2a63e', '#560f1c'],
  god: ['#6d0d16', '#dd4632', '#ffd569', '#8f1720'],
  role: ['#0b3f44', '#22958a', '#ffdc8f', '#12585a'],
  wp: ['#0f2d52', '#2c7aa6', '#ffcf70', '#173f68'],
  etc: ['#5b2410', '#cf7a30', '#ffe6ab', '#7d3716'],
};
type Gv = {
  el: any;
  cv: HTMLCanvasElement;
  L: GalItem[];
  i: number;
  f: number; // 第几个样子
  t: number;
  at: number; // 这一张什么时候换上的
  dir: number;
  hop: number;
  page: number; // “表情”翻到第几张
  art: any[];
  halo: any;
  back: any;
  tone: string;
  key: string;
  from: any;
  last: number;
  dirty: boolean;
};
let gv: Gv | null = null;
export const gvState = () => gv && { id: gv.L[gv.i].id, f: gv.f, n: gv.L.length, looks: gv.L[gv.i].look.length };

// 剪纸光晕：一圈花瓣、一圈如意云、一圈光芒
const gvHalo = (c: string, bg: string) => {
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU,
      r = i % 2 ? 96 : 90;
    g.globalAlpha = 0.5;
    ell(Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 7 : 4.6, 2.6, c, a);
  }
  g.globalAlpha = 0.34;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    circ(Math.cos(a) * 78, Math.sin(a) * 78, 10.6, c);
  }
  circ(0, 0, 78, c);
  g.globalAlpha = 1;
  arc(bg, 1.6, 0, 0, 80, 0, TAU);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.save();
    g.rotate(a);
    g.translate(0, -68);
    g.globalAlpha = 0.85;
    swirl(bg, 1.7, -5, 0, 5.4);
    swirl(bg, 1.7, 5, 0, 5.4, -1);
    line(bg, 1.7, 0, 5, 0, 10);
    circ(0, -8, 1.7, bg);
    g.restore();
  }
  g.globalAlpha = 0.55;
  arc(bg, 1.2, 0, 0, 55, 0, TAU);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TAU;
    ell(Math.cos(a) * 49, Math.sin(a) * 49, 4.6, 1.5, bg, a);
  }
  g.globalAlpha = 1;
  const l = g.createRadialGradient(0, 0, 0, 0, 0, 60);
  l.addColorStop(0, '#fffbe6f0');
  l.addColorStop(0.45, '#fff2c0a0');
  l.addColorStop(1, '#fff2c000');
  g.fillStyle = l;
  g.fillRect(-60, -60, 120, 120);
};
// 祥云堆在脚下
const gvCloud = (x: number, y: number, k: number, c: string, e: string) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (const [a, b, r] of [
    [-54, 8, 20],
    [-28, -6, 26],
    [6, -14, 32],
    [38, -2, 25],
    [62, 10, 18],
  ])
    circ(a, b, r, c);
  g.fillStyle = c;
  g.fillRect(-74, 6, 154, 60);
  for (const [a, b, r, d] of [
    [-28, -4, 15, 1],
    [8, -11, 20, -1],
    [40, 0, 14, 1],
  ])
    swirl(e, 2.2, a, b, r, d);
  g.restore();
};
// 贴纸摆在哪：text 是文字那张卡片占的地方
function gvLay(w: number, h: number) {
  const r = gv.el.querySelector('.gv-txt').getBoundingClientRect(),
    side = r.width < w * 0.7;
  const aw = side ? r.left : w,
    ah = side ? h : r.top;
  return { x: aw / 2, y: ah * (side ? 0.5 : 0.53), aw, ah, r: Math.min(aw * 0.46, ah * 0.44) };
}
function gvArtFree() {
  gv.art.forEach(bigFree);
  gv.art = [];
}
function gvBake(w: number, h: number, z: number) {
  const o = gv.L[gv.i],
    q = gvLay(w, h),
    size = [w, h, z, q.aw | 0, q.ah | 0].join(),
    // 平时自己一张张翻；减少动态时再点一下“表情”翻一张
    look = o.look[gv.f],
    page = look.roll ? (calm ? gv.page : ((gv.t - gv.at) / 1.3) | 0) % look.roll.length : 0,
    key = [size, o.id, gv.f, o.ok, page].join();
  const tone = size + o.g;
  if (gv.tone !== tone) {
    gv.tone = tone;
    bigFree(gv.halo);
    bigFree(gv.back);
    const [edge, mid, c, cl] = GV_TONE[o.g] || GV_TONE.etc,
      hr = Math.min(q.r * 1.28, 520);
    gv.halo = bigOn(210, 210, (hr * 2 * Math.min(z, 1.5)) / 210, () => {
      g.translate(105, 105);
      gvHalo(c, mid);
    });
    gv.back = bigOn(w, h, Math.min(z, 1.5), () => {
      const l = g.createRadialGradient(q.x, q.y, 10, q.x, q.y, Math.max(w, h) * 0.75);
      l.addColorStop(0, mid);
      l.addColorStop(1, edge);
      g.fillStyle = l;
      g.fillRect(0, 0, w, h);
      // 放射的光
      g.save();
      g.translate(q.x, q.y);
      g.globalAlpha = 0.07;
      g.fillStyle = c;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU,
          R = Math.max(w, h) * 1.2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
        g.lineTo(Math.cos(a + 0.13) * R, Math.sin(a + 0.13) * R);
        g.fill();
      }
      g.restore();
      // 洒金
      for (let i = 0; i < (w * h) / 9000; i++) {
        g.globalAlpha = 0.18 + 0.4 * hash(i, 9);
        g.save();
        g.translate(hash(i, 1) * w, hash(i, 2) * h);
        g.rotate(hash(i, 3) * TAU);
        g.fillStyle = '#ffd98a';
        g.fillRect(-2, -1.2, 2 + 4 * hash(i, 4), 2.4);
        g.restore();
      }
      g.globalAlpha = 1;
      const k = clamp(q.r / 170, 0.6, 1.7),
        fy = q.y + q.r * 0.98;
      gvCloud(q.x - q.r * 1.02, fy + 6 * k, k * 0.95, cl, c + '88');
      gvCloud(q.x + q.r * 1.02, fy + 12 * k, k * 1.05, cl, c + '88');
      g.fillStyle = cl;
      g.fillRect(0, fy + 40 * k, w, h);
      // 四角回纹
      if (w > 600 && h > 420)
        for (const [x, y, dx, dy] of [
          [16, 16, 1, 1],
          [16, h - 16, 1, -1],
          [w - 16, 16, -1, 1],
          [w - 16, h - 16, -1, -1],
        ])
          line(
            GOLD,
            2.4,
            x,
            y + dy * 46,
            x,
            y,
            x + dx * 46,
            y,
            x + dx * 46,
            y + dy * 20,
            x + dx * 20,
            y + dy * 20,
            x + dx * 20,
            y + dy * 32,
          );
    });
  }
  if (gv.key !== key) {
    gvArtFree();
    gv.key = key;
    const s = look.s,
      L = look.roll ? [s[page]] : (Array.isArray(s) ? s : [s]).slice(0, o.ok ? 2 : 1),
      ph = Math.min(q.r * 1.72, (q.r * 1.95 * L[0].h) / L[0].w);
    gv.art = L.map(a => bigArt(a, Math.min(1500, ph * z), o.ok ? '' : '#1c1736'));
    if (look.roll && o.ok) {
      const p = gv.el.querySelector('.gv-look');
      if (p) p.textContent = `${look.n}：${look.roll[page]}`;
    }
  }
  return q;
}
function gvDraw(now: number) {
  if (!gv) return;
  requestAnimationFrame(gvDraw);
  const w = innerWidth,
    h = innerHeight,
    z = Math.min(2, devicePixelRatio || 1);
  if (!gv.dirty && (calm || now - gv.last < 31)) return;
  gv.t += gv.last ? Math.min(0.1, (now - gv.last) / 1000) : 0;
  gv.last = now;
  gv.dirty = false;
  if (gv.cv.width !== Math.round(w * z) || gv.cv.height !== Math.round(h * z)) {
    gv.cv.width = Math.round(w * z);
    gv.cv.height = Math.round(h * z);
  }
  const old = g,
    o = gv.L[gv.i],
    q = gvBake(w, h, z);
  setG(gv.cv.getContext('2d'));
  try {
    g.setTransform(z, 0, 0, z, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(gv.back, 0, 0, w, h);
    const R = Math.min(q.r * 1.28, 520),
      t = gv.t;
    g.save();
    g.translate(q.x, q.y);
    g.rotate(calm ? 0 : t * 0.07);
    g.globalAlpha = o.ok ? 1 : 0.4;
    g.drawImage(gv.halo, -R, -R, R * 2, R * 2);
    g.restore();
    // 飘着的金屑
    if (!calm)
      for (let i = 0; i < 16; i++) {
        const u = (t * (0.05 + 0.04 * hash(i, 21)) + hash(i, 22)) % 1;
        g.globalAlpha = Math.sin(u * Math.PI) * 0.8;
        circ(
          q.x + (hash(i, 23) - 0.5) * q.r * 2.6 + Math.sin(t + i) * 9,
          q.y + q.r * (1 - 2.1 * u),
          1.4 + 2 * hash(i, 24),
          '#ffe6a0',
        );
      }
    g.globalAlpha = 1;
    // 贴纸：换上来时弹一下，平时轻轻呼吸，点它会蹦
    const e = calm ? 1 : clamp((t - gv.at) / 0.34, 0, 1),
      pop = 1 - (1 - e) ** 3 * (1 - e * 1.6),
      j = calm ? 0 : clamp((t - gv.hop) / 0.5, 0, 1),
      up = Math.sin(j * Math.PI) * q.r * 0.24,
      br = calm ? 0 : Math.sin(t * 2) * 0.012,
      two = gv.art.length > 1 && !calm ? ((t * 3.4) | 0) % 2 : 0,
      c = gv.art[two],
      ch = c.height / z,
      cw = c.width / z,
      foot = q.y + ch / 2;
    ell(q.x, foot - ch * 0.015, cw * (0.36 - up / q.r / 4), ch * 0.045, '#00000040');
    g.save();
    g.translate(q.x + gv.dir * (1 - e) ** 2 * q.r * 0.6, foot - up);
    g.rotate(calm ? 0 : Math.sin(t * 1.1) * 0.018 + gv.dir * (1 - e) * 0.12);
    g.scale((0.7 + 0.3 * pop) * (1 - br), (0.7 + 0.3 * pop) * (1 + br));
    g.globalAlpha = clamp(e * 2, 0, 1);
    g.drawImage(c, -cw / 2, -ch, cw, ch);
    if (!o.ok) {
      g.font = `400 ${ch * 0.42}px "Ma Shan Zheng",KaiTi,serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffe3a0';
      g.fillText('？', 0, -ch * 0.48);
      g.textBaseline = 'alphabetic';
    }
    g.restore();
    g.globalAlpha = 1;
  } finally {
    setG(old);
  }
}
const gvEsc = (s: string) => s.replace(/</g, '&lt;');
function gvText() {
  const o = gv.L[gv.i],
    [say, folk] = o.ok ? galTalk(o) : ['', ''],
    box = gv.el.querySelector('.gv-txt'),
    tab = GAL_TABS.find(q => q[0] === o.g)[1];
  box.innerHTML = `<small>${tab}　${gv.i + 1} / ${gv.L.length}</small><h2>${o.ok ? gvEsc(o.n) : '？？？'}</h2>${
    o.ok && o.look.length > 1
      ? `<div class="gv-looks" role="group" aria-label="换个样子看">${o.look.map((q, i) => `<button type="button" data-gf="${i}" class="${i === gv.f ? 'on' : ''}" aria-pressed="${i === gv.f}" aria-label="${q.n}" title="${q.n}"><img alt="" src="${(Array.isArray(q.s) ? q.s[0] : q.s).url}"></button>`).join('')}</div><p class="gv-look" aria-live="polite">${o.look[gv.f].n}</p>`
      : ''
  }${o.ok ? `${say ? `<p class="gv-say">${say}</p>` : ''}${o.d ? `<p>${o.d}${/[。！？]$/.test(o.d) ? '' : '。'}</p>` : ''}${folk ? `<p class="gv-folk"><b>民俗</b>${folk}</p>` : ''}` : `<p class="gv-say">${o.how}</p>`}`;
  box.scrollTop = 0;
}
export function gvTurn(d: number) {
  if (!gv) return;
  gv.i = (gv.i + d + gv.L.length) % gv.L.length;
  gv.f = 0;
  gv.dir = d;
  gv.at = gv.t;
  gv.dirty = true;
  gvText();
  sfx('paper');
}
export function gvLook(i: number) {
  const L = gv?.L[gv.i].look;
  if (!L?.[i] || !gv.L[gv.i].ok) return;
  gv.page = i === gv.f ? gv.page + 1 : 0;
  gv.f = i;
  gv.dir = 0;
  gv.at = gv.t;
  gv.dirty = true;
  // 只改选中的，横着滚到哪儿不动
  for (const b of gv.el.querySelectorAll('[data-gf]')) {
    b.classList.toggle('on', +b.dataset.gf === i);
    b.setAttribute('aria-pressed', String(+b.dataset.gf === i));
    if (+b.dataset.gf === i) b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  const p = gv.el.querySelector('.gv-look');
  if (p) p.textContent = L[i].n;
}
export function gvClose() {
  if (!gv) return;
  const o = gv.L[gv.i];
  gvArtFree();
  bigFree(gv.halo);
  bigFree(gv.back);
  bigFree(gv.cv);
  gv.el.remove();
  gv = null;
  ($('panel') as any).inert = false;
  // 焦点回到刚看完的那张卡片
  const c: any = document.querySelector(`[data-gi="${o.id}"]`);
  c?.focus?.({ preventScroll: true });
  c?.scrollIntoView?.({ block: 'nearest' });
}
export function gvOpen(L: GalItem[], o: GalItem) {
  gvClose();
  const el: any = document.createElement('div'),
    cv: any = document.createElement('canvas'),
    txt: any = document.createElement('div'),
    btn = (cls: string, t: string, path: string, fn: () => void) => {
      const b: any = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.setAttribute('aria-label', t);
      b.title = t;
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`;
      b.onclick = fn;
      return b;
    };
  el.id = 'gv';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', '图鉴大图');
  txt.className = 'gv-txt';
  txt.onclick = e => {
    const b = e.target.closest('[data-gf]');
    if (b) gvLook(+b.dataset.gf);
  };
  const shut = btn('gv-x', '返回图鉴（Esc）', 'M6 6l12 12M18 6L6 18', gvClose);
  el.append(
    cv,
    btn('gv-l', '上一个', 'M15 4l-8 8 8 8', () => gvTurn(-1)),
    btn('gv-r', '下一个', 'M9 4l8 8-8 8', () => gvTurn(1)),
    txt,
    shut,
  );
  // 左右滑翻页，轻点一下它会蹦
  let down: any = null;
  cv.addEventListener('pointerdown', e => (down = { x: e.clientX, y: e.clientY }));
  cv.addEventListener('pointerup', e => {
    if (!down || !gv) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) gvTurn(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 12 && gv.L[gv.i].ok) {
      gv.hop = gv.t;
      sfx('pop');
    }
  });
  document.body.append(el);
  ($('panel') as any).inert = true;
  gv = {
    el,
    cv,
    L,
    i: Math.max(0, L.indexOf(o)),
    f: 0,
    t: 0,
    at: 0,
    dir: 0,
    hop: -9,
    page: 0,
    art: [],
    halo: null,
    back: null,
    tone: '',
    key: '',
    from: null,
    last: 0,
    dirty: true,
  };
  gvText();
  shut.focus();
  requestAnimationFrame(gvDraw);
}
addEventListener('resize', () => {
  if (gv) gv.dirty = true;
});
// 抢在别的快捷键前面：Esc 只关大图，不退出图鉴
addEventListener(
  'keydown',
  e => {
    if (!gv) return;
    if (e.code === 'Escape') gvClose();
    else if (e.code === 'ArrowLeft') gvTurn(-1);
    else if (e.code === 'ArrowRight') gvTurn(1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      const n = gv.L[gv.i].look.length;
      gvLook((gv.f + (e.code === 'ArrowUp' ? n - 1 : 1)) % n);
    } else {
      // 回车、空格、Tab 留给按钮；别的键不往下传
      if (!['Tab', 'Enter', 'Space', 'KeyM', 'KeyF'].includes(e.code)) e.stopImmediatePropagation();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true,
);
