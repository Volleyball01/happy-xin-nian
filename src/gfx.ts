// 画笔与剪纸贴纸的绘图工具
import { main } from './dom';
import { TAU } from './util';

// 当前画布：画贴纸时临时换成离屏画布
export let g = main;
export function setG(v) {
  g = v;
}
export const RED = '#c9252d',
  GOLD = '#f0b429',
  PAPER = '#fff3da',
  INK = '#3a1416';
export const circ = (x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
export const ell = (x, y, a, b, c, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, rot, 0, TAU);
  g.fill();
};
export const rect = (c, x, y, w, h, r = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
export const poly = (c, ...p) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
};
export const line = (c, w, ...p) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
export const arc = (c, w, x, y, r, a, b) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
// 小图的画布记着自己是哪张贴图，拼进别的贴纸再放大时能照画法重画，见 bigart.ts
export const artOf = new WeakMap<any, any>();
// back 是垫在贴纸后面、不描纸边的东西（铁花、火光）
export function sprite(w, h, fn, edge = 2.5, back?: () => void) {
  // 画一次，自动加纸边，并生成受击闪白版
  const z = 2,
    mk = () => {
      const c = document.createElement('canvas');
      c.width = (w + 10) * z;
      c.height = (h + 10) * z;
      return c;
    };
  const base = mk(),
    n = mk(),
    f = mk(),
    old = g,
    cw = base.width,
    ch = base.height;
  setG(base.getContext('2d'));
  g.setTransform(z, 0, 0, z, cw / 2, ch / 2);
  fn();
  setG(old);
  const tint = col => {
    const c = mk(),
      x = c.getContext('2d');
    x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, cw, ch);
    return c;
  };
  const o = tint(PAPER),
    k = tint('#fff'),
    nx = n.getContext('2d'),
    fx = f.getContext('2d');
  if (edge)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        dx = Math.cos(a) * edge * z,
        dy = Math.sin(a) * edge * z;
      nx.drawImage(o, dx, dy);
      fx.drawImage(k, dx, dy);
    }
  nx.drawImage(base, 0, 0);
  fx.drawImage(k, 0, 0);
  if (back) {
    const b = mk();
    setG(b.getContext('2d'));
    g.setTransform(z, 0, 0, z, cw / 2, ch / 2);
    back();
    setG(old);
    nx.globalCompositeOperation = 'destination-over';
    nx.drawImage(b, 0, 0);
    nx.globalCompositeOperation = 'source-over';
  }
  const s = { n, f, w: w + 10, h: h + 10, url: n.toDataURL(), fn, edge, back }; // fn 留着，贺卡要按大尺寸重画
  artOf.set(n, s);
  return s;
}
export const put = (s, x, y, k = 1, flip = 1, rot = 0, fl?) => {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(k * flip, k);
  g.drawImage(fl ? s.f : s.n, -s.w / 2, -s.h / 2, s.w, s.h);
  g.restore();
};
export const swirl = (c, w, x, y, r, d = 1) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  for (let a = 0; a < 9; a += 0.4) {
    const q = r * (1 - a / 11);
    g.lineTo(x + Math.cos(a * d) * q, y + Math.sin(a * d) * q);
  }
  g.stroke();
};
// 提前画好、不加纸边的贴图（背景用），原点在正中；z 是清晰度倍数
export const texOf = (w, h, z, fn) => {
  const c = document.createElement('canvas'),
    old = g;
  c.width = w * z;
  c.height = h * z;
  setG(c.getContext('2d'));
  g.setTransform(z, 0, 0, z, (w * z) / 2, (h * z) / 2);
  fn();
  setG(old);
  artOf.set(c, { n: c, w, h, fn, edge: 0 });
  return { c, w, h };
};
// 字体内嵌在网页里，但浏览器要过一小会儿才解好：贴图等字好了重画一次，缓存的键里带上它
document.fonts?.load?.('20px "Ma Shan Zheng"').catch(() => {});
export const fontIn = (s: string) => (document.fonts?.check('20px "Ma Shan Zheng"', s) === false ? 0 : 1);
export const stamp = (c, t, x, y, k = 1) => c.drawImage(t.c, x - (t.w * k) / 2, y - (t.h * k) / 2, t.w * k, t.h * k);
