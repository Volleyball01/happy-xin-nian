// 长安上元夜的花灯画法：竹骨蒙绢，里面点着灯。每样画两遍：lit 为 0 是没点亮的本体，为 1 是透出来的光。
// 摆在哪、怎么动，在 map-changan-lamp.ts。这里的画布 g 是传进来的，不是全局那张。
import { S } from './state';
import { TAU } from './util';

// ---------- 贴图：本体压暗，再叠上发光的一层，合成一张 ----------
export type CaTex = { c: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };
type CaFn = (g: any, lit: number) => void;
type CaArt = { w: number; h: number; ax: number; ay: number; fn: CaFn };
// (ax, ay)：站脚的那一点在图里的位置
export const caArt = (w: number, h: number, ax: number, ay: number, fn: CaFn): CaArt => ({ w, h, ax, ay, fn });
// k：在地图上画多大
// dim：没点亮的部分压暗多少。画在地面层的给 0，夜色会去压
function caBake(o: CaArt, k: number, dim: number): CaTex {
  const z = k * Math.min(2, Math.max(1, S)),
    one = (lit: number) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(o.w * z);
      c.height = Math.ceil(o.h * z);
      const q: any = c.getContext('2d');
      q.setTransform(z, 0, 0, z, o.ax * z, o.ay * z);
      q.lineCap = q.lineJoin = 'round';
      o.fn(q, lit);
      return [c, q];
    },
    [c, q] = one(0),
    [l] = one(1);
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalAlpha = 1;
  q.globalCompositeOperation = 'source-atop'; // 只压有画的地方
  q.fillStyle = `rgba(46,22,48,${dim})`;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = 'source-over';
  q.drawImage(l, 0, 0);
  l.width = 0;
  return { c, w: o.w * k, h: o.h * k, ax: o.ax * k, ay: o.ay * k };
}
export const caRng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const caLerp = (a, b, t) => a + (b - a) * t;
const caStops = (q, st) => {
  st.forEach((c, i) => (Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(i / (st.length - 1), c)));
  return q;
};
export const caRad = (g, x, y, r, st) => caStops(g.createRadialGradient(x, y, 0, x, y, r), st);
export const caLin = (g, x0, y0, x1, y1, st) => caStops(g.createLinearGradient(x0, y0, x1, y1), st);
export const caEll = (g, x, y, rx, ry, f, a = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, TAU);
  g.fillStyle = f;
  g.fill();
};

// ---------- 绢纱配色：[最亮, 亮, 边缘, 竹骨]，l 点亮，d 没点亮 ----------
const CA_SILK = {
  ivory: { l: ['#ffe5b2', '#ffc67c', '#e88c3c', '#a84816'], d: ['#d8ccb4', '#bba98c', '#8a765e', '#54402f'] },
  gold: { l: ['#ffe9ae', '#ffb04a', '#e36f1a', '#9c350a'], d: ['#c9ac78', '#a98350', '#7b5632', '#4a2f1c'] },
  coral: { l: ['#ffe6b8', '#ff9a58', '#e2482a', '#8f1a10'], d: ['#c08a72', '#9c5a48', '#6f3630', '#40191a'] },
  red: { l: ['#ffd18a', '#ff6a34', '#cf2216', '#7c0c0c'], d: ['#b5594a', '#8f332c', '#641f20', '#381012'] },
  blue: { l: ['#e4f2ff', '#79a4ff', '#3550dc', '#18217c'], d: ['#8794ba', '#5b689a', '#3a436f', '#20264a'] },
  violet: { l: ['#f8e6ff', '#c08cff', '#6c3ce0', '#331480'], d: ['#9b8ab4', '#71609a', '#4a3c70', '#2a2148'] },
};
const caSilk = (k, lit) => CA_SILK[k][lit ? 'l' : 'd'];

// ---------- 小灯笼 ----------
export function caLantern(g, lit, x, y, r, k = 'gold', kind = 'round', tass = 1) {
  const p = caSilk(k, lit),
    tube = kind === 'tube',
    rx = tube ? r * 0.72 : r,
    ry = tube ? r * 1.25 : r * 0.86;
  g.save();
  g.translate(x, y);
  const shape = () => {
    g.beginPath();
    if (tube) g.roundRect(-rx, -ry, rx * 2, ry * 2, rx * 0.5);
    else g.ellipse(0, 0, rx, ry, 0, 0, TAU);
  };
  shape();
  g.fillStyle = caRad(g, 0, ry * 0.18, r * 1.25, [
    [0, p[0]],
    [0.45, p[1]],
    [1, p[2]],
  ]);
  g.fill();
  g.save();
  shape();
  g.clip();
  g.strokeStyle = p[3];
  g.globalAlpha = 0.55;
  g.lineWidth = Math.max(0.45, r * 0.045);
  if (tube)
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(-rx, (i / 3.4) * ry);
      g.quadraticCurveTo(0, (i / 3.4) * ry + r * 0.16, rx, (i / 3.4) * ry);
      g.stroke();
    }
  else
    for (const q of [0.26, 0.6, 0.88]) {
      g.beginPath();
      g.ellipse(0, 0, rx * q, ry, 0, 0, TAU);
      g.stroke();
    }
  g.restore();
  for (const s of [-1, 1]) {
    g.fillStyle = lit ? '#8a4312' : '#6d5130';
    g.fillRect(-rx * 0.42, s * ry - r * 0.09, rx * 0.84, r * 0.18);
    g.fillStyle = lit ? '#ffc464' : '#a08350';
    g.fillRect(-rx * 0.42, s * ry - r * 0.09, rx * 0.84, r * 0.05);
  }
  if (tass) {
    g.strokeStyle = lit ? '#e8591f' : '#6b2420';
    g.lineWidth = r * 0.07;
    for (const q of [-0.16, 0, 0.16]) {
      g.beginPath();
      g.moveTo(q * r * 0.6, ry + r * 0.1);
      g.lineTo(q * r, ry + r * 0.75);
      g.stroke();
    }
  }
  g.restore();
}
export const caString = (g, lit, x, y, n, r, ks, kind = 'round') => {
  if (!lit) {
    g.strokeStyle = '#2a1c18';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y - r * 1.4);
    g.lineTo(x, y + n * r * 2.05);
    g.stroke();
  }
  for (let i = 0; i < n; i++) caLantern(g, lit, x, y + i * r * 2.05, r, ks[i % ks.length], kind, +(i === n - 1));
};

export function caPeony(g, lit, x, y, r, k) {
  const p = caSilk(k, lit),
    R = caRng((x * 13 + y * 7) | 0);
  g.save();
  g.translate(x, y);
  g.fillStyle = lit ? '#3f8a4a' : '#2b4a35';
  for (const a of [-2.7, -0.45, 2.5, 0.65, 1.6]) {
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(r * 0.5, 0);
    g.quadraticCurveTo(r * 1.1, -r * 0.42, r * 1.6, 0);
    g.quadraticCurveTo(r * 1.1, r * 0.42, r * 0.5, 0);
    g.fill();
    g.restore();
  }
  for (const [n, d, s] of [
    [9, 0.66, 0.5],
    [7, 0.42, 0.42],
    [5, 0.2, 0.32],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + d * 5,
        px = Math.cos(a) * r * d,
        py = Math.sin(a) * r * d * 0.9;
      g.beginPath();
      for (let j = 0; j <= 22; j++) {
        const t = (j / 22) * TAU,
          q = r * s * (1 + 0.1 * Math.sin(t * 6 + R() * 0.6));
        g[j ? 'lineTo' : 'moveTo'](px + Math.cos(t) * q, py + Math.sin(t) * q);
      }
      g.closePath();
      g.fillStyle = caRad(g, px * 0.6, py * 0.6, r * (s + 0.42), [p[0], p[1], p[2]]);
      g.fill();
      g.strokeStyle = p[3];
      g.globalAlpha = 0.55;
      g.lineWidth = Math.max(0.6, r * 0.03);
      g.stroke();
      g.globalAlpha = 1;
    }
  for (let i = 0; i < 9; i++)
    caEll(g, (R() - 0.5) * r * 0.3, (R() - 0.5) * r * 0.26, r * 0.05, r * 0.05, lit ? '#fff0a8' : '#b99a50');
  g.restore();
}
// ---------- 祥云羊灯 ----------
// 羊角：一根由粗到细卷进去的管子，画成一节一节的绢纱格子
function caHorn(g, p, cx, cy, R, turns, w0, dir, start) {
  const N = 46,
    P = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = start + dir * t * turns * TAU,
      rr = R * (1 - 0.8 * Math.pow(t, 0.85));
    P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.96, Math.cos(a), Math.sin(a), w0 * (1 - 0.86 * t)]);
  }
  const at = (q, s) => [q[0] + q[2] * q[4] * s, q[1] + q[3] * q[4] * s];
  for (let i = N - 1; i >= 0; i--) {
    const a0 = at(P[i], 0.5),
      a1 = at(P[i], -0.5),
      b0 = at(P[i + 1], 0.5),
      b1 = at(P[i + 1], -0.5);
    g.beginPath();
    g.moveTo(...a0);
    g.lineTo(...b0);
    g.lineTo(...b1);
    g.lineTo(...a1);
    g.closePath();
    g.fillStyle = g.strokeStyle = caLin(g, a0[0], a0[1], a1[0], a1[1], [
      [0, p[2]],
      [0.38, p[0]],
      [0.7, p[1]],
      [1, p[2]],
    ]);
    g.fill();
    g.lineWidth = 0.8;
    g.stroke();
  }
  g.strokeStyle = p[3];
  for (const s of [0.5, 0.18, -0.16, -0.5]) {
    const e = Math.abs(s) === 0.5;
    g.globalAlpha = e ? 0.95 : 0.45;
    g.lineWidth = e ? 1.7 : 0.8;
    g.beginPath();
    P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...at(q, s)));
    g.stroke();
  }
  g.globalAlpha = 0.7;
  g.lineWidth = 1;
  for (let i = 1; i < N; i += i < 24 ? 2 : 3) {
    const a = at(P[i], 0.5),
      b = at(P[i], -0.5);
    g.beginPath();
    g.moveTo(...a);
    g.quadraticCurveTo((a[0] + b[0]) / 2 + P[i][3] * 4 * dir, (a[1] + b[1]) / 2 - P[i][2] * 4 * dir, ...b);
    g.stroke();
  }
  g.globalAlpha = 1;
}
function caCurl(g, p, x, y, r, dir, a0) {
  caEll(
    g,
    x,
    y,
    r,
    r * 0.96,
    caRad(g, x - r * 0.1, y - r * 0.12, r * 1.1, [
      [0, p[0]],
      [0.62, p[1]],
      [1, p[2]],
    ]),
  );
  g.strokeStyle = p[3];
  g.globalAlpha = 0.85;
  g.lineWidth = Math.max(0.9, r * 0.04);
  g.beginPath();
  g.ellipse(x, y, r, r * 0.96, 0, 0, TAU);
  g.stroke();
  g.lineWidth = Math.max(0.9, r * 0.055);
  g.globalAlpha = 0.75;
  g.beginPath();
  for (let i = 0; i <= 44; i++) {
    const t = i / 44,
      a = a0 + dir * t * TAU * 2.1,
      q = r * 0.82 * (1 - t * 0.93);
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * 0.96);
  }
  g.stroke();
  g.globalAlpha = 0.28;
  g.lineWidth = 0.7;
  for (let i = 0; i < 9; i++) {
    const a = a0 + (i / 9) * TAU;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.4);
    g.lineTo(x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.94);
    g.stroke();
  }
  g.globalAlpha = 1;
}
export function caSheep(g, lit, k = 'ivory', hk = 'gold', seed = 4) {
  const p = caSilk(k, lit),
    h = caSilk(hk, lit),
    R = caRng(seed),
    many = L => {
      for (const c of L) caCurl(g, p, c[0], c[1], c[2], R() < 0.5 ? 1 : -1, R() * TAU);
    };
  const leg = (x, y, far) => {
    g.beginPath();
    g.moveTo(x - 21, y - 86);
    g.bezierCurveTo(x - 20, y - 46, x - 13, y - 40, x - 14, y - 14);
    g.lineTo(x + 15, y - 14);
    g.bezierCurveTo(x + 14, y - 40, x + 22, y - 46, x + 23, y - 86);
    g.closePath();
    g.fillStyle = caLin(g, x - 20, 0, x + 22, 0, [p[2], far ? p[1] : p[0], p[1], p[2]]);
    g.fill();
    g.strokeStyle = p[3];
    g.lineWidth = 1.3;
    g.stroke();
    g.globalAlpha = 0.4;
    g.lineWidth = 0.8;
    for (const q of [26, 40, 54]) {
      g.beginPath();
      g.moveTo(x - 15, y - q);
      g.quadraticCurveTo(x, y - q + 5, x + 16, y - q);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.beginPath();
    g.moveTo(x - 15, y - 15);
    g.lineTo(x - 20, y);
    g.quadraticCurveTo(x, y + 6, x + 20, y);
    g.lineTo(x + 16, y - 15);
    g.closePath();
    g.fillStyle = caLin(g, 0, y - 15, 0, y, [h[1], h[2]]);
    g.fill();
    g.strokeStyle = h[3];
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.moveTo(x, y - 12);
    g.lineTo(x, y + 3);
    g.stroke();
  };
  leg(-38, -8, 1);
  leg(150, -10, 1);
  // 身子：先铺一层底，再从后往前叠云卷
  caEll(
    g,
    55,
    -152,
    172,
    104,
    caRad(g, 40, -165, 185, [
      [0, p[0]],
      [0.5, p[1]],
      [1, p[2]],
    ]),
  );
  caCurl(g, p, 232, -178, 25, 1, 0.5);
  const C = [];
  for (let t = 0; t < 2400 && C.length < 60; t++) {
    const a = R() * TAU,
      q = Math.sqrt(R()),
      x = 55 + Math.cos(a) * q * 158,
      y = -152 + Math.sin(a) * q * 92,
      r = caLerp(25, 43, R());
    if (C.every(c => Math.hypot(c[0] - x, c[1] - y) > (c[2] + r) * 0.71)) C.push([x, y, r]);
  }
  many(C.sort((a, b) => a[1] - b[1]));
  leg(-78, 2, 0);
  leg(104, 0, 0);
  many([
    [-108, -108, 31],
    [-52, -84, 27],
    [-4, -72, 27],
    [48, -68, 28],
    [98, -76, 29],
    [146, -90, 27],
    [-90, -152, 40],
    [-34, -128, 38],
  ]);
  caHorn(g, h, -168, -334, 42, 1.1, 30, 1, 0.5); // 远侧羊角
  many([
    [-96, -262, 34],
    [-66, -226, 38],
    [-128, -214, 40],
    [-118, -168, 38],
  ]); // 脖子
  // 脸：侧脸朝左
  const face = () => {
    g.beginPath();
    g.moveTo(-104, -330);
    g.bezierCurveTo(-138, -346, -176, -330, -196, -298);
    g.bezierCurveTo(-212, -274, -234, -258, -239, -238);
    g.bezierCurveTo(-242, -222, -226, -211, -208, -213);
    g.bezierCurveTo(-176, -214, -150, -222, -128, -238);
    g.bezierCurveTo(-104, -256, -92, -296, -104, -330);
    g.closePath();
  };
  face();
  g.fillStyle = caRad(g, -152, -284, 98, [
    [0, p[0]],
    [0.55, p[0]],
    [0.8, p[1]],
    [1, p[2]],
  ]);
  g.fill();
  g.strokeStyle = p[3];
  g.lineWidth = 1.8;
  g.stroke();
  g.save();
  face();
  g.clip();
  g.globalAlpha = 0.3;
  g.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(-238 + i * 3, -240 + i * 6);
    g.quadraticCurveTo(-176 + i * 6, -304 + i * 17, -88, -322 + i * 20);
    g.stroke();
    g.beginPath();
    g.moveTo(-216 + i * 21, -300 - i * 7);
    g.quadraticCurveTo(-198 + i * 20, -250, -206 + i * 21, -205);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = lit ? '#8c2f0c' : '#3a2a20';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-178, -286);
  g.quadraticCurveTo(-164, -300, -147, -287);
  g.quadraticCurveTo(-162, -278, -178, -286);
  g.fillStyle = lit ? '#fff3cc' : '#e0d4bc';
  g.fill();
  g.stroke();
  caEll(g, -164, -288, 5.4, 5.8, lit ? '#6e220a' : '#2a1a14');
  caEll(g, -166, -290, 1.8, 1.8, '#fff3d6');
  g.lineWidth = 2.8;
  g.beginPath();
  g.moveTo(-181, -285);
  g.quadraticCurveTo(-164, -303, -144, -287);
  g.stroke();
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(-184, -300);
  g.quadraticCurveTo(-166, -314, -146, -304);
  g.stroke();
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-234, -244);
  g.quadraticCurveTo(-226, -246, -224, -238);
  g.stroke();
  g.beginPath();
  g.moveTo(-237, -228);
  g.quadraticCurveTo(-214, -222, -196, -230);
  g.stroke();
  g.beginPath();
  g.moveTo(-112, -300);
  g.bezierCurveTo(-86, -314, -58, -300, -44, -278);
  g.bezierCurveTo(-66, -268, -98, -272, -112, -284);
  g.closePath();
  g.fillStyle = caLin(g, -112, 0, -44, 0, [p[1], p[0], p[2]]);
  g.fill();
  g.strokeStyle = p[3];
  g.lineWidth = 1.3;
  g.stroke();
  const red = caSilk('red', lit),
    au = caSilk('gold', lit); // 项圈、金铃、大红牡丹
  for (const [c, w] of [
    [red[3], 17],
    [red[1], 13],
    [au[1], 2],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(-134, -238);
    g.bezierCurveTo(-128, -206, -94, -194, -50, -214);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5,
      x = caLerp(-132, -54, t),
      y = -232 + Math.sin(t * 2.6) * 27;
    caEll(g, x, y, 3.6, 3.6, au[0]);
  }
  caEll(g, -98, -186, 13, 14, caRad(g, -102, -190, 17, [au[0], au[1], au[2]]));
  g.strokeStyle = au[3];
  g.lineWidth = 1.4;
  g.stroke();
  g.beginPath();
  g.moveTo(-110, -183);
  g.lineTo(-86, -183);
  g.moveTo(-98, -183);
  g.lineTo(-98, -174);
  g.stroke();
  caPeony(g, lit, -56, -222, 21, 'red');
  caHorn(g, h, -84, -318, 66, 1.45, 44, 1, -2.75); // 近侧大角
  many([
    [-128, -352, 19],
    [-152, -340, 17],
    [-104, -362, 17],
  ]);
}
// 雕花底座
function caPlinth(g, lit, rx, ry, hh) {
  const band = (y0, h0, s, c) => {
    g.beginPath();
    g.moveTo(-rx * s, y0);
    g.lineTo(-rx * s, y0 + h0);
    g.ellipse(0, y0 + h0, rx * s, ry * s, 0, Math.PI, 0, true);
    g.lineTo(rx * s, y0);
    g.ellipse(0, y0, rx * s, ry * s, 0, 0, Math.PI);
    g.closePath();
    g.fillStyle = caLin(g, -rx, 0, rx, 0, c);
    g.fill();
  };
  band(
    hh * 0.72,
    hh * 0.28,
    1.05,
    lit
      ? ['#7a2a08', '#f09a3a', '#ffd58a', '#f09a3a', '#7a2a08']
      : ['#3a2c22', '#7b6650', '#93806a', '#6b5743', '#33271f'],
  );
  band(
    0,
    hh * 0.74,
    1,
    lit
      ? ['#5a1d08', '#b85a1c', '#e8953e', '#b1521a', '#521a08']
      : ['#33251d', '#66503c', '#7d654d', '#5b4635', '#2d2019'],
  );
  g.strokeStyle = lit ? '#ffd27a' : '#a58a5c';
  g.lineWidth = 1.5;
  g.globalAlpha = 0.8;
  for (let i = 0; i < 17; i++) {
    // 缠枝纹
    const a = Math.PI * (0.06 + (i / 16) * 0.88),
      x = Math.cos(a) * rx,
      y = Math.sin(a) * ry + hh * 0.38,
      s = Math.max(0.2, Math.sin(a)) * rx * 0.07,
      q = i % 2 ? 1 : -1;
    g.beginPath();
    for (let j = 0; j <= 18; j++) {
      const t = j / 18,
        b = t * TAU * 1.4 * q,
        w = 1 - t * 0.85;
      g[j ? 'lineTo' : 'moveTo'](x + Math.cos(b) * s * w, y + Math.sin(b) * hh * 0.24 * w);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  caEll(
    g,
    0,
    0,
    rx,
    ry,
    caRad(g, 0, 0, rx, lit ? ['#f0ae5c', '#c8702a', '#74320f'] : ['#a08a6a', '#7a6248', '#4b3a2c']),
  );
  g.strokeStyle = lit ? '#ffe4a4' : '#b59a70';
  g.lineWidth = 2.4;
  g.beginPath();
  g.ellipse(0, 0, rx, ry, 0, 0, TAU);
  g.stroke();
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(0, 0, rx * 0.93, ry * 0.92, 0, 0, TAU);
  g.stroke();
}
export function caLotus(g, lit, x, y, r, k = 'coral') {
  const p = caSilk(k, lit);
  g.save();
  g.translate(x, y);
  if (!lit) caEll(g, 0, r * 0.18, r * 1.25, r * 0.42, '#27483c');
  for (const [n, w, h, s] of [
    [7, 0.36, 1, 0.98],
    [6, 0.34, 0.84, 0.7],
    [5, 0.3, 0.66, 0.42],
  ])
    for (const i of [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) {
      const a = ((i / (n - 1)) * 2 - 1) * 1.2;
      g.save();
      g.translate(Math.sin(a) * r * s * 0.35, 0);
      g.rotate(a * 0.92);
      g.beginPath();
      g.moveTo(0, r * 0.16);
      g.bezierCurveTo(-r * w, -r * 0.1, -r * w * 0.8, -r * h * 0.7, 0, -r * h);
      g.bezierCurveTo(r * w * 0.8, -r * h * 0.7, r * w, -r * 0.1, 0, r * 0.16);
      g.fillStyle = caLin(g, 0, r * 0.16, 0, -r * h, [p[0], p[1], p[2]]);
      g.fill();
      g.strokeStyle = p[3];
      g.globalAlpha = 0.6;
      g.lineWidth = Math.max(0.5, r * 0.025);
      g.stroke();
      g.restore();
    }
  g.restore();
}

// ---------- 鱼灯，头朝右；veil 是大尾金鱼 ----------
function caFish(g, lit, k, veil = 0) {
  const p = caSilk(k, lit),
    fin = (q, n = 7) => {
      g.beginPath();
      g.moveTo(q[0], q[1]);
      g.bezierCurveTo(...q.slice(2, 8));
      g.bezierCurveTo(...q.slice(8, 14));
      g.closePath();
      g.fillStyle = caRad(g, q[0], q[1], 78 + veil * 40, [
        [0, p[0]],
        [0.35, p[1]],
        [1, p[2]],
      ]);
      g.globalAlpha = 0.92;
      g.fill();
      g.strokeStyle = p[3];
      g.lineWidth = 1;
      g.stroke();
      g.save();
      g.clip();
      g.globalAlpha = 0.5;
      g.lineWidth = 0.8;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5,
          a = Math.atan2(q[7] - q[1], q[6] - q[0]) + t * 1.7;
        g.beginPath();
        g.moveTo(q[0], q[1]);
        g.quadraticCurveTo(
          q[0] + Math.cos(a) * 50,
          q[1] + Math.sin(a) * 50,
          q[0] + Math.cos(a + t * 0.5) * 140,
          q[1] + Math.sin(a + t * 0.5) * 140,
        );
        g.stroke();
      }
      g.restore();
      g.globalAlpha = 1;
    };
  const fan = (x, y, a0, a1, r, sq = 1) => {
    const edge = (t, q = 1) => {
      const b = caLerp(a0, a1, t),
        w = r * q * (0.8 + 0.2 * Math.sin(t * Math.PI) + 0.055 * Math.sin(t * 31) + 0.05 * Math.sin(t * 13 + r));
      return [x + Math.cos(b) * w, y + Math.sin(b) * w * sq + 14 * q * q * Math.sin(t * 5)];
    };
    const sh = () => {
      g.beginPath();
      g.moveTo(x, y);
      const s = edge(0),
        m = edge(0, 0.5);
      g.quadraticCurveTo(m[0], m[1] - 6, s[0], s[1]);
      for (let k = 1; k <= 48; k++) g.lineTo(...edge(k / 48));
      const n = edge(1, 0.5);
      g.quadraticCurveTo(n[0], n[1] + 6, x, y);
      g.closePath();
    };
    sh();
    g.globalAlpha = 0.9;
    g.fillStyle = caRad(g, x, y, r * 1.05, [
      [0, p[0]],
      [0.3, p[1]],
      [0.72, p[2]],
      [1, p[1]],
    ]);
    g.fill();
    g.globalAlpha = 0.65;
    g.strokeStyle = p[3];
    g.lineWidth = 1;
    g.stroke();
    g.save();
    g.clip();
    for (let k = 1; k < 13; k++) {
      const m = edge(k / 13, 0.55),
        n = edge(k / 13, 1.02);
      g.globalAlpha = 0.5;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(m[0], m[1], n[0], n[1]);
      g.stroke();
      g.globalAlpha = 0.2;
      g.strokeStyle = p[0];
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(m[0], m[1]);
      g.lineTo(n[0], n[1] + 3);
      g.stroke();
      g.strokeStyle = p[3];
    }
    g.restore();
    g.globalAlpha = 1;
  };
  if (veil) {
    fan(-32, 0, 2.75, 4.05, 104);
    fan(-32, 0, 2.2, 3.5, 122);
    fan(4, -14, 3.5, 4.75, 46);
    fan(6, 12, 1.5, 2.6, 44);
  } else {
    fin([-38, 0, -58, -14, -72, -34, -92, -32, -80, -18, -72, -6, -38, 3]);
    fin([-38, 0, -58, 12, -70, 32, -88, 32, -80, 18, -70, 6, -38, -3]);
  }
  if (!veil) fin([-6, -18, -14, -42, -34, -46, -44, -36, -34, -24, -28, -16, 10, -17]);
  fin([8, 15, 2, 30, -10, 38, -20, 34, -14, 26, -8, 18, 0, 13], 5);
  fin([-18, 12, -24, 22, -32, 27, -38, 24, -34, 18, -28, 12, -24, 8], 4);
  const body = () => {
    g.beginPath();
    g.moveTo(58, 2);
    g.bezierCurveTo(46, -20, 8, -27, -42, -4);
    g.quadraticCurveTo(-46, 0, -42, 4);
    g.bezierCurveTo(6, 25, 44, 21, 58, 2);
    g.closePath();
  };
  body();
  g.fillStyle = caRad(g, 14, 2, 60, [
    [0, p[0]],
    [0.4, p[1]],
    [1, p[2]],
  ]);
  g.fill();
  g.save();
  body();
  g.clip();
  g.strokeStyle = p[3];
  g.lineWidth = 0.8;
  g.globalAlpha = 0.55;
  for (let i = 0; i < 10; i++)
    for (let j = -3; j <= 3; j++) {
      g.beginPath();
      g.arc(24 - i * 7, j * 7.4 + (i % 2) * 3.7, 5, -1.7, 1.7);
      g.stroke();
    }
  g.restore();
  g.strokeStyle = p[3];
  g.lineWidth = 1.2;
  g.globalAlpha = 0.9;
  body();
  g.stroke();
  g.beginPath();
  g.arc(20, 0, 17, -1.05, 1.05);
  g.stroke();
  g.globalAlpha = 1;
  caEll(g, 43, -4, 4.3, 4.3, lit ? '#fff6da' : '#c9bfa8');
  caEll(g, 44, -4, 2.5, 2.5, lit ? '#4a1206' : '#1c1412');
  caEll(g, 44.8, -5, 0.8, 0.8, '#fff');
}
// 灯轮：高柱上横放一层层大轮，中间宽、上下收，像一棵开满灯的花树；轮边挂锦绮，顶上是莲花宝盖
const caWheelArt = () =>
  caArt(720, 860, 360, 840, (g, lit) => {
    g.save();
    g.translate(0, -88);
    caPlinth(g, lit, 140, 44, 42);
    g.restore();
    if (!lit) {
      g.fillStyle = caLin(g, -13, 0, 13, 0, ['#4d1512', '#d04a30', '#f08a5c', '#8a2820', '#431110']);
      g.fillRect(-12, -770, 24, 668);
      g.fillStyle = '#c79a4a';
      for (let y = -740; y < -110; y += 56) g.fillRect(-14, y, 28, 5);
    }
    const RX = [196, 286, 340, 346, 300, 214],
      N = RX.length,
      ks = ['gold', 'coral', 'ivory', 'gold', 'red'];
    for (let i = 0; i < N; i++) {
      const y = -196 - i * 90,
        rx = RX[i],
        ry = rx * 0.2,
        n = Math.round(rx / 12),
        r = 13;
      const hang = j => {
        const a = (j / n) * TAU;
        caLantern(
          g,
          lit,
          Math.cos(a) * rx,
          y + Math.sin(a) * ry + 30,
          r,
          ks[(j + i) % ks.length],
          j % 4 === 1 ? 'tube' : 'round',
        );
      };
      for (let j = 0; j < n; j++) if (Math.sin((j / n) * TAU) < 0) hang(j);
      g.beginPath();
      g.ellipse(0, y, rx, ry, 0, 0, TAU);
      g.globalAlpha = lit ? 0.22 : 0.4;
      g.fillStyle = lit ? '#ff8a30' : '#3a1a14';
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = lit ? '#b85a1e' : '#6a3222';
      g.lineWidth = 4;
      for (let j = 0; j < 12; j++) {
        const b = (j / 12) * TAU + 0.13;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(Math.cos(b) * rx, y + Math.sin(b) * ry);
        g.stroke();
      }
      // 轮辋：朱红宽边，金线，嵌团花
      g.beginPath();
      g.moveTo(-rx, y);
      g.ellipse(0, y, rx, ry, 0, Math.PI, 0, true);
      g.lineTo(rx, y + 15);
      g.ellipse(0, y + 15, rx, ry, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = caLin(
        g,
        -rx,
        0,
        rx,
        0,
        lit
          ? ['#7c1c0c', '#e2542a', '#ff9a50', '#e2542a', '#7c1c0c']
          : ['#3a1412', '#8a3024', '#a84a34', '#8a3024', '#3a1412'],
      );
      g.fill();
      g.strokeStyle = lit ? '#ffd27c' : '#c39a54';
      g.lineWidth = 2.4;
      for (const o of [0, 15]) {
        g.beginPath();
        g.ellipse(0, y + o, rx, ry, 0, o ? 0 : 0, o ? Math.PI : TAU);
        g.stroke();
      }
      for (let j = 1; j < 18; j++) {
        const b = (j / 18) * Math.PI,
          s = 0.35 + 0.65 * Math.sin(b);
        caEll(g, Math.cos(b) * rx, y + Math.sin(b) * ry + 7.5, 5 * s, 4.4, lit ? '#ffe2a0' : '#b8924e');
        caEll(g, Math.cos(b) * rx, y + Math.sin(b) * ry + 7.5, 2.2 * s, 2, lit ? '#d8481e' : '#6a241a');
      }
      for (let j = 0; j < n; j++) if (Math.sin((j / n) * TAU) >= 0) hang(j);
    }
    // 从宝盖垂到轮边的锦绮
    for (const s of [-1, 1])
      for (const [x, k] of [
        [330, 0],
        [205, 1],
      ]) {
        g.beginPath();
        g.moveTo(s * 20, -742);
        g.bezierCurveTo(s * x * 0.55, -735, s * x * 0.95, -640, s * x, -470);
        g.lineTo(s * (x - 17), -474);
        g.bezierCurveTo(s * x * 0.88, -625, s * x * 0.5, -712, s * 12, -722);
        g.closePath();
        g.fillStyle = caLin(
          g,
          0,
          -740,
          0,
          -470,
          lit
            ? k
              ? ['#ffd890', '#f09a3c']
              : ['#ff9a58', '#d8341c']
            : k
              ? ['#a8864e', '#7c5a34']
              : ['#96402e', '#5e1c18'],
        );
        g.globalAlpha = 0.9;
        g.fill();
        g.globalAlpha = 1;
        g.strokeStyle = lit ? '#ffe6ac' : '#b8924e';
        g.lineWidth = 1;
        g.stroke();
      }
    caLotus(g, lit, 0, -742, 66, 'coral');
    caLotus(g, lit, 0, -778, 34, 'ivory');
  });
// 灯树
const caTreeArt = seed =>
  caArt(860, 780, 430, 750, (g, lit) => {
    const R = caRng(seed),
      tips = [];
    const br = (x, y, a, l, w, d) => {
      const x1 = x + Math.cos(a) * l,
        y1 = y + Math.sin(a) * l * 0.86,
        cx = (x + x1) / 2 + (R() - 0.5) * l * 0.35,
        cy = (y + y1) / 2 + (R() - 0.5) * l * 0.2;
      if (!lit)
        for (const [o, c, k] of [
          [0, '#2c201c', 1],
          [-0.24, '#4d3c33', 0.3],
        ] as [number, string, number][]) {
          g.strokeStyle = c;
          g.lineWidth = w * k;
          g.beginPath();
          g.moveTo(x + o * w, y);
          g.quadraticCurveTo(cx + o * w, cy, x1 + o * w * 0.7, y1);
          g.stroke();
        }
      if (d < 1) return void tips.push([x1, y1]);
      const n = d > 4 ? 3 : R() < 0.35 ? 3 : 2;
      for (let i = 0; i < n; i++)
        br(x1, y1, a + (i / (n - 1) - 0.5) * 1.25 + (R() - 0.5) * 0.45, l * caLerp(0.66, 0.84, R()), w * 0.64, d - 1);
      if (d < 4 && R() < 0.6) tips.push([x1, y1]);
    };
    if (!lit) {
      caEll(g, 0, 0, 92, 26, '#5d5650');
      caEll(g, 0, -5, 84, 22, '#2b2722');
      g.fillStyle = '#33251f';
      g.beginPath();
      g.moveTo(-58, 4);
      g.quadraticCurveTo(-24, -30, -20, -110);
      g.lineTo(22, -110);
      g.quadraticCurveTo(26, -30, 62, 4);
      g.fill();
    }
    br(0, -80, -Math.PI / 2, 132, 44, 6);
    for (let i = 0; i < 620; i++) {
      const t = tips[(R() * tips.length) | 0],
        x = t[0] + (R() - 0.5) * 60,
        y = t[1] + (R() - 0.3) * 56,
        r = caLerp(0.8, 2, R());
      if (lit) {
        caEll(g, x, y, r * 3, r * 3, 'rgba(255,170,70,.14)');
        caEll(g, x, y, r, r, '#ffe6a0');
      }
    } // 细小的金色光点
    tips.sort((a, b) => a[1] - b[1]);
    const used = [];
    for (const t of tips) {
      if (used.some(u => Math.hypot(u[0] - t[0], (u[1] - t[1]) * 0.7) < 25)) continue;
      used.push(t);
      const q = R(),
        r = caLerp(8, 17, R()),
        k = ['gold', 'gold', 'ivory', 'coral', 'red', 'gold'][(R() * 6) | 0];
      if (q < 0.4) caString(g, lit, t[0], t[1] + r, 2 + ((R() * 3) | 0), r * 0.72, [k, 'gold', 'coral']);
      else if (q < 0.5) caLotus(g, lit, t[0], t[1] + r * 1.6, r * 1.3);
      else caLantern(g, lit, t[0], t[1] + r * 1.5, r, k, q > 0.8 ? 'tube' : 'round');
    }
  });
// 三阳开泰背后的金日
const caSunArt = () =>
  caArt(420, 420, 210, 400, (g, lit) => {
    const p = caSilk('gold', lit),
      q = caSilk('coral', lit);
    for (let i = 0; i < 24; i++) {
      g.save();
      g.translate(0, -215);
      g.rotate((i / 24) * TAU);
      g.beginPath();
      g.moveTo(-15, -136);
      g.quadraticCurveTo(-9, -160, 0, i % 2 ? -182 : -168);
      g.quadraticCurveTo(9, -160, 15, -136);
      g.fillStyle = i % 2 ? q[1] : p[1];
      g.fill();
      g.strokeStyle = p[3];
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
    caEll(
      g,
      0,
      -215,
      140,
      140,
      caRad(g, 0, -215, 140, [
        [0, p[0]],
        [0.5, p[1]],
        [1, p[2]],
      ]),
    );
    g.strokeStyle = p[3];
    g.lineWidth = 2;
    g.stroke();
    g.lineWidth = 1;
    g.globalAlpha = 0.6;
    for (const r of [120, 126, 74]) {
      g.beginPath();
      g.arc(0, -215, r, 0, TAU);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.beginPath();
      for (let j = 0; j <= 20; j++) {
        const t = j / 20,
          b = a + t * 7,
          r = 15 * (1 - t);
        g[j ? 'lineTo' : 'moveTo'](Math.cos(a) * 97 + Math.cos(b) * r, -215 + Math.sin(a) * 97 + Math.sin(b) * r);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
// ---------- 摆出来的成品 ----------
const caMain = () =>
  caArt(700, 680, 350, 655, (g, lit) => {
    g.save();
    g.translate(0, -160);
    caPlinth(g, lit, 290, 92, 58);
    g.translate(0, 16);
    g.scale(1.08, 1.08);
    g.translate(-22, 0);
    caSheep(g, lit);
    g.restore();
  });
// 三只羊，背后一轮金日，台前一排莲花
const caThree = () =>
  caArt(780, 520, 390, 500, (g, lit) => {
    g.save();
    g.translate(0, -118);
    caPlinth(g, lit, 340, 74, 40);
    g.restore();
    g.save();
    g.translate(0, -70);
    caSunArt().fn(g, lit);
    g.restore();
    for (const [x, y, k, f, c, h] of [
      [165, -112, 0.56, -1, 'gold', 'coral'],
      [-165, -108, 0.56, 1, 'coral', 'gold'],
      [8, -86, 0.74, 1, 'ivory', 'gold'],
    ] as [number, number, number, number, string, string][]) {
      g.save();
      g.translate(x, y);
      g.scale(k * f, k);
      caSheep(g, lit, c, h, 9 + f);
      g.restore();
    }
    for (let i = 0; i < 9; i++)
      caLotus(g, lit, -296 + i * 74, -42 + Math.sin((i / 8) * Math.PI) * 26, 24, i % 3 === 1 ? 'violet' : 'coral');
  });
const caPole = () =>
  caArt(60, 230, 30, 220, (g, lit) => {
    if (lit) return;
    caEll(g, 0, 0, 17, 6, '#6d6c6a');
    caEll(g, 0, -4, 13, 4.5, '#8d8b86');
    g.fillStyle = caLin(g, -4, 0, 4, 0, ['#2b1512', '#a8402c', '#3a1a16']);
    g.fillRect(-3.5, -204, 7, 201);
    g.fillStyle = '#c79a4a';
    for (const y of [-204, -150, -40]) g.fillRect(-5, y, 10, 4);
  });
const caGlow = () =>
  caArt(160, 160, 80, 80, (g, lit) => {
    if (lit)
      caEll(g, 0, 0, 80, 80, caRad(g, 0, 0, 80, ['rgba(255,170,80,.55)', 'rgba(255,130,50,.2)', 'rgba(255,110,40,0)']));
  });
const caFishArt = (k: string) => caArt(170, 110, 100, 55, (g, lit) => caFish(g, lit, k)),
  caKoiArt = (k: string) => caArt(230, 150, 150, 75, (g, lit) => caFish(g, lit, k, 1)),
  caLotusArt = (k: string) => caArt(70, 50, 35, 36, (g, lit) => caLotus(g, lit, 0, 0, 24, k));

// ---------- 用到才画，画好留着 ----------
export const CA_INK = ['gold', 'coral', 'blue', 'violet'];
const CA_MAKE: Record<string, [() => CaArt, number, number?]> = {
  祥云羊灯: [caMain, 0.46],
  三阳开泰: [caThree, 0.5],
  安福门灯轮: [caWheelArt, 0.56],
  百枝灯树: [() => caTreeArt(17), 0.62],
  pole: [caPole, 0.85],
  glow: [caGlow, 1],
};
for (const k of CA_INK) {
  CA_MAKE['fish-' + k] = [() => caFishArt(k), 0.62];
  CA_MAKE['koi-' + k] = [() => caKoiArt(k), 0.62];
  CA_MAKE['koi-off-' + k] = [() => caArt(230, 150, 150, 75, (g, lit) => lit || caFish(g, 0, k, 1)), 0.62]; // 歇着的
  CA_MAKE['lotus-' + k] = [() => caLotusArt(k), 0.8];
}
export const CA_ART = Object.keys(CA_MAKE);
const caMade = new Map<string, CaTex>();
// 楼阁、坊墙那边的也登记到这里来
export function caAdd(n: string, make: () => CaArt, k: number, dim = 0.4) {
  CA_MAKE[n] = [make, k, dim];
  CA_ART.push(n);
}
export const caHas = (n: string) => caMade.has(n);
export const caIsLamp = (n: string) => n in CA_MAKE;
export function caTexOf(n: string): CaTex {
  let t = caMade.get(n);
  if (!t) caMade.set(n, (t = caBake(CA_MAKE[n][0](), CA_MAKE[n][1], CA_MAKE[n][2] ?? 0.4)));
  return t;
}
