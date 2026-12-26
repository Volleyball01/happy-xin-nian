// 贴纸按需要的大小重画一张：原来的贴图只有两倍清晰度，放大会糊。用完把画布的 width 归零就还回内存。
import { g, setG, PAPER, artOf } from './gfx';
import { TAU } from './util';

export const bigCv = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};
export const bigFree = (c: any) => {
  if (c) c.width = c.height = 0;
};
// 在一张新画布上用全局画笔画，画完把画笔还回去。z 是清晰度倍数，原点在左上
export function bigOn(w: number, h: number, z: number, fn: () => void) {
  const c = bigCv(w * z, h * z),
    old = g;
  setG(c.getContext('2d'));
  try {
    g.setTransform(z, 0, 0, z, 0, 0);
    fn();
  } finally {
    setG(old);
  }
  return c;
}
// 贴纸里又贴了别的小图时（电话、火车、春联图标），那张小图也按放大后的尺寸重画，不然只是硬拉大
function bigSub(c: any) {
  const raw = c.drawImage;
  c.drawImage = function (im: any, ...a: number[]) {
    const s = artOf.get(im),
      m = s && a.length === 4 ? c.getTransform() : null,
      px = m ? Math.min(2000, Math.abs(a[3]) * Math.hypot(m.c, m.d)) : 0;
    if (px <= im.height) return raw.call(c, im, ...a);
    const b = bigArt(s, px);
    raw.call(c, b, ...a);
    bigFree(b);
  };
  return c;
}
// 高（含纸边）为 px 个实际像素；shade 填了就只要剪影
export function bigArt(s: any, px: number, shade = '') {
  const k = px / s.h,
    out = bigCv(s.w * k, px),
    o = out.getContext('2d');
  if (!s.fn && !shade) {
    o.drawImage(s.n, 0, 0, out.width, out.height);
    return out;
  }
  const base = bigCv(out.width, out.height),
    old = g,
    bx = base.getContext('2d'),
    raw = bx.drawImage;
  setG(bigSub(bx));
  try {
    if (s.fn) {
      g.setTransform(k, 0, 0, k, base.width / 2, base.height / 2);
      s.fn();
    } else g.drawImage(s.n, 0, 0, base.width, base.height);
  } finally {
    bx.drawImage = raw;
    setG(old);
  }
  const tint = (col: string) => {
    const c = bigCv(base.width, base.height),
      x = c.getContext('2d');
    x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  };
  if (s.edge && s.fn) {
    const p = tint(shade ? '#8d80b8' : PAPER),
      d = s.edge * k;
    for (let i = 0; i < 20; i++) o.drawImage(p, Math.cos((i / 20) * TAU) * d, Math.sin((i / 20) * TAU) * d);
    bigFree(p);
  }
  if (shade) {
    const p = tint(shade);
    o.drawImage(p, 0, 0);
    bigFree(p);
  } else o.drawImage(base, 0, 0);
  if (s.back && !shade) {
    const b = bigOn(out.width, out.height, 1, () => {
      g.setTransform(k, 0, 0, k, out.width / 2, out.height / 2);
      s.back();
    });
    o.globalCompositeOperation = 'destination-over';
    o.drawImage(b, 0, 0);
    o.globalCompositeOperation = 'source-over';
    bigFree(b);
  }
  bigFree(base);
  return out;
}
