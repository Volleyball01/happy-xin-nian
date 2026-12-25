// 大年兽的画面：主角贴纸 SP.cub2、脚下和头顶的效果。只读状态，不影响玩法。
import { P, T } from './state';
import { TAU, clamp } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { zdPaper, zdPut, type ZdTex } from './zodiac-draw';
import { roleHop } from './roles';
import { calm } from './dom';
import { qualNow } from './quality-ui';
import { CUBM } from './morph-cub';
import type { Morph } from './morph';

const CUBC = { p: '#9a63c4', dark: '#6d3f96', lite: '#c9a0e4', horn: '#fff0cf', fire: '#ec5f22', amber: '#f59a26' };
// 火焰鬃毛：一撮撮往上飘的尖
const cubFire = (c: string, r0: number, len: number, n: number, off = 0) => {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 0.8 + ((i + off) / (n - 1)) * Math.PI * 1.4,
      x = Math.cos(a),
      y = Math.sin(a),
      l = len * (0.75 + 0.25 * Math.sin(i * 2.3)) * (y < 0.2 ? 1 : 0.7);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x * r0 - y * 9, -14 + y * r0 + x * 9);
    g.quadraticCurveTo(
      x * (r0 + l * 0.7) - y * 7,
      -14 + y * (r0 + l * 0.7) + x * 7,
      x * (r0 + l),
      -14 + y * (r0 + l) - 6,
    );
    g.quadraticCurveTo(
      x * (r0 + l * 0.4) + y * 9,
      -14 + y * (r0 + l * 0.4) - x * 9,
      x * r0 + y * 9,
      -14 + y * r0 - x * 9,
    );
    g.fill();
  }
};
const cubHorn = (f: number) => {
  // 粗壮的弯牛角：先往外再往上勾
  g.beginPath();
  g.moveTo(11 * f, -36);
  g.bezierCurveTo(20 * f, -46, 34 * f, -44, 31 * f, -62);
  g.bezierCurveTo(46 * f, -50, 42 * f, -30, 22 * f, -27);
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.strokeStyle = '#a8683a';
  g.stroke();
  g.fillStyle = CUBC.horn;
  g.fill();
  g.strokeStyle = '#c98a4a';
  g.lineWidth = 2.4;
  for (const [a, b, c, d] of [
    [17, -41, 25, -29],
    [24, -44, 32, -34],
    [30, -48, 38, -43],
  ]) {
    g.beginPath();
    g.moveTo(a * f, b);
    g.quadraticCurveTo(((a + c) / 2 + 2.5) * f, (b + d) / 2 - 2, c * f, d);
    g.stroke();
  }
};
// 小时候那盏灯笼
const cubLamp = (x: number, y: number) => {
  line('#8a4b2a', 1.6, x, y - 11, x, y - 6);
  ell(x, y, 8, 7, '#ff6a3a');
  ell(x, y, 3.6, 7, '#ffd873');
  rect(GOLD, x - 4.5, y - 8.5, 9, 3, 1);
  rect(GOLD, x - 4.5, y + 5.5, 9, 3, 1);
  line(GOLD, 1.8, x, y + 8, x, y + 12);
};
const cubBig = (k: number) => {
  // 尾巴，尖上一团火
  line(CUBC.dark, 8, 17, 18, 30, 16, 34, 4 + k);
  poly(CUBC.fire, 27, 4 + k, 28, -8 + k, 33, -5 + k, 37, -14 + k, 39, -4 + k, 43, -3 + k, 40, 6 + k, 33, 9 + k);
  poly('#ffd35e', 31, 4 + k, 33, -2 + k, 37, -6 + k, 38, 3 + k, 34, 6 + k);
  // 脚和爪
  for (const f of [-1, 1]) {
    line(CUBC.dark, 14, 10 * f, 17, 11 * f + k, 26);
    rect(CUBC.dark, 11 * f + k - 11, 23, 22, 10, 5);
    for (let i = -1; i < 2; i++) ell(11 * f + k + i * 6, 29.5, 2.2, 3, CUBC.horn);
  }
  // 肩上一圈毛
  ell(0, 13, 25, 16, CUBC.p);
  ell(0, 17, 15, 12, '#fff0d8');
  arc('#ecd3b0', 1.6, 0, 11, 11, 0.7, 2.44);
  for (const f of [-1, 1]) {
    line(CUBC.p, 12, 21 * f, 8, 27 * f, 18 + k * f);
    circ(27 * f, 20 + k * f, 7, CUBC.dark);
    for (let i = -1; i < 2; i++) ell(27 * f + i * 4, 23.4 + k * f, 1.6, 2.8, CUBC.horn);
  }
  cubFire(CUBC.fire, 27, 20, 12);
  cubFire(CUBC.amber, 27, 13, 13, 0);
  cubFire('#ffd35e', 26, 7, 14);
  // 大圆脑袋
  ell(0, -13, 29, 26, CUBC.p);
  cubHorn(-1);
  cubHorn(1);
  // 额前一撮火
  poly(CUBC.fire, -11, -33, -10, -44, -4, -39, 0, -51, 4, -39, 10, -44, 11, -33, 0, -28);
  poly('#ffd35e', -5, -34, -4, -39, 0, -44, 4, -39, 5, -34, 0, -31);
  // 脸
  ell(0, -1, 19, 11.5, CUBC.lite);
  for (const f of [-1, 1]) {
    line(CUBC.amber, 4.4, 5.5 * f, -26, 12 * f, -29, 19 * f, -25.5);
    circ(11 * f, -16, 8, '#fff');
    circ(10.4 * f, -15.4, 5.2, '#4a2350');
    circ(10.4 * f - 1.8, -17.6, 2, '#fff');
    circ(10.4 * f + 1.8, -13.4, 1.1, '#fff');
    ell(21 * f, -5, 5, 3.6, '#ff93a8');
  }
  ell(0, -7.5, 5.4, 3.6, INK);
  ell(-1.6, -8.6, 1.7, 0.9, '#a98aa8');
  // 咧嘴笑，两颗往上翘的獠牙
  g.fillStyle = '#7a1430';
  g.beginPath();
  g.moveTo(-12, -1);
  g.quadraticCurveTo(0, 3, 12, -1);
  g.quadraticCurveTo(9, 9, 0, 9);
  g.quadraticCurveTo(-9, 9, -12, -1);
  g.fill();
  ell(0, 6.4, 5, 2.4, '#ff7f93');
  for (const f of [-1, 1]) {
    poly('#fff', 5 * f, 0.8, 10 * f, 0, 7.6 * f, 4.6);
    poly('#fff', 9.4 * f, 6.4, 15 * f, 3.6, 15.6 * f, -6.4);
  }
  // 绿围脖还在，灯笼挂在上头
  g.fillStyle = '#2f9e8f';
  g.beginPath();
  g.moveTo(-23, 7);
  g.quadraticCurveTo(0, 19, 23, 7);
  g.lineTo(22, 12);
  g.quadraticCurveTo(0, 25, -22, 12);
  g.fill();
  cubLamp(0, 23);
};
SP.cub2 = [-3, 3].map(k => sprite(104, 134, () => cubBig(k)));

// ---------- 场上的贴图，用到才画 ----------
const cubTexs: Record<string, ZdTex> = {};
const cubGlowTex = (c: string, c2: string) => () =>
  zdPaper(200, 200, 0.6, 0, () => {
    const q = g.createRadialGradient(0, 0, 4, 0, 0, 98);
    q.addColorStop(0, c);
    q.addColorStop(1, c2);
    circ(0, 0, 98, q);
  });
// 一层声浪：外沿是剪纸云头，半径 150
const cubWaveTex = (c: string, c2: string) => () =>
  zdPaper(316, 316, 1, 0, () => {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        x = Math.cos(a) * 132,
        y = Math.sin(a) * 132;
      arc(c, 7, x, y, 17, a - 1.5, a + 1.5);
      swirl(c2, 3, x, y, 8, i % 2 ? 1 : -1);
    }
    arc(c2, 4, 0, 0, 116, 0, TAU);
  });
const CUB_ART: Record<string, () => ZdTex> = {
  glow: cubGlowTex('#ffcf6ecc', '#b98ad800'),
  lamp: cubGlowTex('#ffe08aee', '#ff9a3e00'),
  wave0: cubWaveTex('#ffd35e', '#fff3da'),
  wave1: cubWaveTex('#f59a26', '#ffe08a'),
  wave2: cubWaveTex('#b98ad8', '#ecd6ff'),
  // 大脚印，半径 100 的一圈里踩一只爪
  paw: () =>
    zdPaper(212, 212, 1, 0, () => {
      arc('#b98ad8', 9, 0, 0, 98, 0, TAU);
      arc('#ffd35e', 3.5, 0, 0, 87, 0, TAU);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        line('#ffd35e', 5, Math.cos(a) * 62, Math.sin(a) * 62, Math.cos(a) * 76, Math.sin(a) * 76);
      }
      ell(0, 14, 30, 24, '#ffd35e');
      ell(0, 15, 23, 17, '#8a55b4');
      for (const [x, y] of [
        [-31, -12],
        [-11, -28],
        [11, -28],
        [31, -12],
      ]) {
        ell(x, y, 11, 13, '#ffd35e', x * 0.012);
        ell(x, y + 1, 7, 9, '#8a55b4', x * 0.012);
      }
    }),
  // 吼的时候盖在脸上的大嘴
  maw: () =>
    zdPaper(40, 36, 3, 0, () => {
      ell(0, 0, 17, 14, CUBC.dark);
      ell(0, 0, 15, 12, '#7a1430');
      ell(0, 6, 9, 5, '#ff7f93');
      for (const f of [-1, 1]) {
        poly('#fff', 4 * f, -11.6, 11 * f, -8.6, 8 * f, -2);
        poly('#fff', 6 * f, 11, 13 * f, 6, 12 * f, -2);
      }
    }),
};
const cubTex = (k: string) => (cubTexs[k] ??= CUB_ART[k]());

export function cubGroundM(m: Morph, sz: number) {
  const o = m.o,
    lite = qualNow() >= 2;
  ell(P.x, P.y + 34 * sz, 27 * sz, 8 * sz, '#0f4f4977');
  for (const s of o.step || []) {
    const q = s.t / CUBM.stomp.sec;
    g.globalAlpha = 0.8 * clamp((1 - q) * 1.5, 0, 1);
    zdPut(
      cubTex('paw'),
      s.x,
      s.y,
      (CUBM.stomp.r / 100) * (calm ? 1 : 1 - 0.5 * (1 - Math.min(1, q * 4)) ** 2),
      s.a + Math.PI / 2,
    );
    g.globalAlpha = 1;
  }
  const w = o.roar;
  if (w)
    for (let i = 0; i < CUBM.roar.n; i++) {
      const q = (w.t - i * CUBM.roar.gap) / CUBM.roar.sec;
      if (q <= 0 || q >= 1.25) continue;
      g.globalAlpha = 0.8 * clamp((1.25 - q) * 1.8, 0, 1);
      zdPut(cubTex('wave' + (i % 3)), w.x, w.y, (CUBM.roar.r / 152) * (calm ? 1 : Math.min(1, q)), calm ? 0 : i * 0.16);
      g.globalAlpha = 1;
    }
  if (!lite) {
    const since = T - m.at,
      boot = since < 0.9 && !calm ? 1 + (0.9 - since) * 1.2 : 1;
    g.globalAlpha = 0.5 + (calm ? 0 : 0.08 * Math.sin(T * 3));
    zdPut(cubTex('glow'), P.x, P.y + 14 * sz, 0.72 * sz * boot, 0, 1, 0.5 * sz * boot);
    g.globalAlpha = 1;
  }
  if (calm || lite || P.inv > 0 || P.dash > 0) return;
  // 鬃毛外沿窜着的小火苗，画在身后
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.95 + (i / 8) * Math.PI * 1.1,
      l = (45 + 7 * Math.sin(T * 9 + i * 2.1)) * sz,
      c = Math.cos(a),
      s = Math.sin(a),
      y = P.y - 14 * sz;
    poly(
      i % 2 ? '#ffb53e' : '#ff7a2e',
      P.x + (c * 32 - s * 8) * sz,
      y + (s * 32 + c * 8) * sz,
      P.x + c * l,
      y + s * l - 7 * sz,
      P.x + (c * 32 + s * 8) * sz,
      y + (s * 32 - c * 8) * sz,
    );
  }
}
export function cubTopM(m: Morph, sz: number) {
  if (P.dash > 0) return;
  const f = P.face || 1,
    y = P.y + (P.walk ? -Math.abs(Math.sin(P.walk * 14)) * 4 : 0) + roleHop(),
    w = m.o.roar;
  if (w && w.t < 0.62) zdPut(cubTex('maw'), P.x, y + 1 * sz, sz * (calm ? 1 : 1 + 0.07 * Math.sin(w.t * 50)), 0, f);
  if (qualNow() >= 2) return;
  g.globalAlpha = 0.3 + (calm ? 0 : 0.06 * Math.sin(T * 5));
  zdPut(cubTex('lamp'), P.x, y + 23 * sz, 0.22 * sz);
  g.globalAlpha = 1;
}
