// 画四个新角色共用的几样小东西：圆润的块面、同色系细边、腿和靴子。只是画，不带数值。
import { g, circ, ell, line, arc } from './gfx';
import { rigJoint, type HeroPose } from './hero-rig';

export const HK = {
  skin: '#ffd9b3',
  skinLn: '#eeae84',
  blush: '#ff8f8288',
  white: '#fffaf0',
  whiteLn: '#ddc9b4',
  gold: '#f7bd2e',
  goldLn: '#c98a1c',
  red: '#d9303a',
  redLn: '#a81c2a',
};
const hkFill = (c: string | CanvasGradient, rim: string, w: number) => {
  if (rim) {
    g.strokeStyle = rim;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.fillStyle = c;
  g.fill();
};
// 一段段三次贝塞尔围成的形状
export function hkShape(c: string | CanvasGradient, rim: string, x: number, y: number, ...p: number[]) {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  g.closePath();
  hkFill(c, rim, 1.5);
}
// 一段段二次曲线围成的形状
export function hkBlob(c: string | CanvasGradient, rim: string, x: number, y: number, ...p: number[]) {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
  g.closePath();
  hkFill(c, rim, 1.5);
}
// 不封口的一道曲线
export function hkCurve(c: string | CanvasGradient, w: number, x: number, y: number, ...p: number[]) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
  g.stroke();
}
export const hkDot = (x: number, y: number, r: number, c: string, rim: string) => {
  circ(x, y, r + 0.7, rim);
  circ(x, y, r, c);
};
export const hkLimb = (c: string, rim: string, w: number, ...p: number[]) => {
  line(rim, w + 1.4, ...p);
  line(c, w, ...p);
};
export const hkBlush = (x: number, y: number, rx = 3.4, c = HK.blush) => ell(x, y, rx, rx * 0.64, c);

export type HkLegs = {
  hip: number;
  pants: string;
  far: string; // 靠后那条腿的裤色
  rim: string;
  boot: string;
  bootRim: string;
  trim?: string;
  wide?: number; // 两脚分开多少
  w?: number; // 腿多粗
};
// 一条腿加鞋。i 为 0 是靠前那条
export function hkLeg(p: HeroPose, i: number, o: HkLegs) {
  const near = i === 0,
    st = p.step[i],
    walk = p.k === 'walk',
    wide = o.wide ?? 6,
    hx = near ? -wide * 0.75 : wide * 0.85,
    hy = o.hip + p.bob * 0.7,
    fx = walk ? (near ? -2.4 : 2.6) + st.x * 9 : near ? -wide : wide * 1.07,
    fy = 30 - st.y * 5.5,
    [kx, ky] = rigJoint(hx, hy, fx, fy, walk ? 4 : 3, 1);
  hkLimb(near ? o.pants : o.far, o.rim, o.w ?? 7.6, hx, hy, kx, ky, fx, fy - 1);
  g.save();
  g.translate(fx, fy);
  g.rotate(st.toe);
  hkShape(
    o.boot,
    o.bootRim,
    -4.4,
    0.4,
    -4.4,
    -3,
    1.6,
    -3.4,
    4,
    -1.6,
    7.6,
    -0.8,
    8,
    3.8,
    3.4,
    3.8,
    0,
    3.8,
    -3,
    3.8,
    -3,
    3.8,
    -5,
    3.8,
    -4.4,
    1,
    -4.4,
    0.4,
  );
  if (o.trim) line(o.trim, 1.5, -3.6, 2, 6.2, 2);
  g.restore();
}

// 翻滚：抱成一团，头埋着闭眼，两只鞋翘在外面
export type HkRoll = { body: string; rim: string; trim: string; boot: string; bootRim: string };
export function hkRoll(o: HkRoll, head: () => void, extra?: () => void) {
  g.save();
  g.translate(0, 5);
  extra?.();
  circ(-2, 0, 20, o.rim);
  circ(-2, 0, 19, o.body);
  arc(o.trim, 2.2, -2, 0, 15.6, 1.6, 4);
  g.save();
  g.translate(3, -1);
  g.rotate(0.55);
  g.scale(0.78, 0.78);
  head();
  g.restore();
  for (const [x, y, r] of [
    [-9, 17, 0.5],
    [6, 18, -0.2],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    ell(0, 0, 7, 4.6, o.bootRim);
    ell(0, -0.4, 6.2, 3.8, o.boot);
    g.restore();
  }
  g.restore();
}
