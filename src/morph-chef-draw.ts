// 灶神附体的画面：主角贴纸 SP.chef2、脚下和头顶的效果。只读状态，不影响玩法。
import { P, T } from './state';
import { TAU, clamp } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, put, swirl } from './gfx';
import { SP } from './sprites';
import { face as chfFace } from './sprites-hero';
import type { Morph } from './morph';
import { calm } from './dom';
import { qualNow } from './quality-ui';
import { CHF } from './morph-chef';

// 金云纹：三朵小云加一条卷尾
const chfCloud = (x: number, y: number, s: number, f = 1, col = GOLD) => {
  circ(x - 3.2 * s * f, y, 2.4 * s, col);
  circ(x + 0.3 * s * f, y - 1.7 * s, 2.9 * s, col);
  circ(x + 3.6 * s * f, y, 2.3 * s, col);
  line(col, 2 * s, x - 5 * s * f, y + 2.6 * s, x + 5.5 * s * f, y + 2.6 * s);
  swirl(col, 1.6 * s, x + 4.8 * s * f, y + 3.6 * s, 2.4 * s, f);
};
// 背后的金色灶火圆光：外沿一圈火苗，里面写意火纹
const chfHalo = () => {
  const cy = -13,
    R = 35;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.06,
      len = R + (i % 2 ? 5.5 : 8.5),
      w = 0.17,
      sw = i % 3 === 0 ? 0.14 : -0.08;
    poly(
      '#e58a1c',
      Math.cos(a - w) * (R - 3),
      cy + Math.sin(a - w) * (R - 3),
      Math.cos(a + sw) * len,
      cy + Math.sin(a + sw) * len,
      Math.cos(a + w) * (R - 3),
      cy + Math.sin(a + w) * (R - 3),
    );
  }
  circ(0, cy, R, GOLD);
  circ(0, cy, R - 5, '#ffd75e');
  circ(0, cy, R - 11, '#ffe9a8');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.28,
      x = Math.cos(a) * 24.5,
      y = cy + Math.sin(a) * 24.5;
    swirl('#e8901c', 2.1, x, y, 5.5, i % 2 ? 1 : -1);
    circ(x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4, 1.7, '#fff3c4');
  }
};
// 红底金云纹的灶神袍、宽袖，左手金锅右手金勺
const chfRobes = (k: number) => {
  // 靴子：脚底仍在 y≈34，和原来的站位对齐
  for (const f of [-1, 1]) {
    const x = (f < 0 ? -14 : 2) + k;
    rect('#2b1a1c', x, 28, 12, 5.8, 2.8);
    rect(GOLD, x, 31.6, 12, 2.8, 1.4);
  }
  // 身后宽袍摆
  poly('#8f141c', -14, 6, 14, 6, 25 + k * 0.5, 29, 8, 27, 0, 31.5, -8, 27, -25 + k * 0.5, 29);
  // 红底金云纹的灶神袍
  poly(RED, -15, 4, 15, 4, 16, 14, 21 + k * 0.4, 29, 0, 31.5, -21 + k * 0.4, 29, -16, 14);
  // 下摆金边
  line(GOLD, 4.4, -20 + k * 0.4, 28, 0, 30.8, 20 + k * 0.4, 28);
  line('#ffe9a0', 1.7, -18 + k * 0.4, 27.8, 0, 30.1, 18 + k * 0.4, 27.8);
  // 金腰带
  rect(GOLD, -16, 13.5, 32, 4.4, 2);
  rect('#ffd75e', -13, 14.3, 26, 1.4, 0.7);
  circ(0, 15.7, 3.5, '#ffe9a0');
  circ(0, 15.7, 1.6, RED);
  // 胸前和裙摆的金云纹
  chfCloud(-7.2, 8.6, 1, 1);
  chfCloud(7.2, 8.6, 1, -1);
  chfCloud(-11.5, 23, 0.9, 1);
  chfCloud(11.5, 23, 0.9, -1);
  // 宽袍大袖和手
  for (const f of [-1, 1]) {
    poly('#a81a22', 13 * f, 3, 28 * f, 10, 26 * f, 20, 13 * f, 17);
    poly(RED, 13 * f, 3, 26.5 * f, 10, 24.5 * f, 19, 13 * f, 16);
    line(GOLD, 3, 26 * f, 10.5, 24 * f, 18.5);
    circ(26 * f, 16.2, 3.4, '#f7cfa8');
  }
  // 左手提金锅
  g.save();
  g.translate(-31, 19.5);
  g.rotate(-0.42);
  line('#a86a10', 4, 9, -4, 20, -8);
  line(GOLD, 2.2, 9, -4, 19, -7.6);
  g.fillStyle = '#e8a020';
  g.beginPath();
  g.arc(0, 0, 12.5, 0.1, Math.PI - 0.1);
  g.closePath();
  g.fill();
  ell(0, 0, 13.5, 4.8, '#ffe9a0');
  ell(0, 0.4, 10, 3, '#a86a10');
  arc('#ffd75e', 1.7, 0, 1.5, 8.5, 0.5, 2.6);
  g.restore();
  // 右手举金勺
  g.save();
  g.translate(26.5, 16);
  g.rotate(0.22);
  line('#a86a10', 4.8, 0, 0, 6, -17);
  line(GOLD, 2.5, 0, 0, 6, -17);
  ell(7, -21.5, 7.6, 5.6, '#ffe08a');
  ell(7, -21, 5.4, 3.6, '#a86a10');
  ell(7, -20.4, 4.2, 2.4, '#ffd75e');
  g.restore();
};
// 金冠厨师帽：三团帽顶打底，前面一顶三尖金冠，红帽圈，两鬓垂短穗。层与层之间描深金边，和身后的金光分开
const chfPuffs: [number, number, number][] = [
  [-10, -34, 8.4],
  [10, -34, 8.4],
  [0, -39.5, 10.4],
];
const chfHat = () => {
  for (const [x, y, r] of chfPuffs) {
    circ(x, y, r + 1.4, '#9a5a12');
    circ(x, y, r, '#eba41f');
    circ(x - 1.2, y - 1.3, r * 0.8, '#ffc93c');
    arc('#fff0b0', 1.7, x, y, r * 0.66, 3.55, 4.75);
  }
  // 帽顶的褶子
  line('#c9800f', 1.2, -5, -44, -6.4, -36);
  line('#c9800f', 1.2, 5, -44, 6.4, -36);
  // 金冠：矮一些，帽顶的三团白案师傅轮廓才看得出
  poly('#8a4a10', -15.4, -19, -16.4, -32.4, -8, -27.6, 0, -36, 8, -27.6, 16.4, -32.4, 15.4, -19);
  poly('#ffd75e', -13.8, -20, -14.5, -29.6, -7.6, -25.6, 0, -33.4, 7.6, -25.6, 14.5, -29.6, 13.8, -20);
  line('#fff3b8', 1.3, -12.8, -27, -7.6, -24, -2.4, -30);
  for (const [x, y] of [
    [-15.6, -32.2],
    [0, -35.6],
    [15.6, -32.2],
  ]) {
    circ(x, y, 2.4, '#8a4a10');
    circ(x, y, 1.6, '#e8352a');
    circ(x - 0.5, y - 0.6, 0.6, '#ffd0c4');
  }
  ell(0, -25.8, 4, 4.3, '#8a4a10');
  ell(0, -25.8, 2.9, 3.2, '#e8352a');
  circ(-0.9, -27.1, 1, '#ffd0c4');
  for (const x of [-8.8, 8.8]) {
    circ(x, -23.8, 1.9, '#8a4a10');
    circ(x, -23.8, 1.2, '#2f9e8f');
  }
  // 红帽圈
  rect('#8a4a10', -16.4, -22.4, 32.8, 7, 3);
  rect(RED, -15.2, -21.4, 30.4, 5, 2.2);
  line('#ffe08a', 1.3, -12.6, -18.9, 12.6, -18.9);
  // 两鬓的穗子，让开眉眼
  for (const f of [-1, 1]) {
    poly('#8f141c', 13.6 * f, -15, 18 * f, -15, 19.6 * f, -5.4, 15 * f, -5.4);
    poly(RED, 14.3 * f, -15, 17.3 * f, -15, 18.5 * f, -6.4, 15.8 * f, -6.4);
    line('#ff9a8a', 0.8, 15.8 * f, -13, 17 * f, -7.6);
    circ(15.9 * f, -15.4, 2.2, '#8a4a10');
    circ(15.9 * f, -15.4, 1.5, GOLD);
  }
};
// 脸：描一圈暖棕边从金光里托出来；浓眉、亮眼、红脸蛋、两撇翘胡子加山羊胡
const chfHead = () => {
  circ(0, -4, 14.2, '#b4602a');
  chfFace('#f7cfa8');
  // 帽檐投下的影子、下巴的暖色
  g.save();
  g.beginPath();
  g.arc(0, -4, 13, 0, TAU);
  g.clip();
  ell(0, -18.6, 17, 6, '#d9905e66');
  arc('#e9a87c99', 3, 0, -6.4, 13.6, 0.45, 2.69);
  g.restore();
  for (const f of [-1, 1]) {
    // 鬓发
    arc(INK, 2, 0, -4, 12.4, f < 0 ? 2.98 : -0.38, f < 0 ? 3.52 : 0.16);
    ell(8.8 * f, 0.8, 3.7, 2.7, '#f0806a');
    line('#ffd0bc', 0.9, 7.4 * f, -0.2, 9 * f, -0.8);
    // 眉：眉头粗、眉梢扬起
    poly(INK, 1.9 * f, -8.4, 3.2 * f, -10.6, 7 * f, -11.2, 10.8 * f, -9.4, 6.8 * f, -9.2);
    ell(5 * f, -3.4, 2.5, 2.9, INK);
    circ(5 * f - 0.8, -4.6, 1.05, '#fff');
    circ(5 * f + 0.9, -2.2, 0.5, '#fff');
  }
  // 眉心一点朱砂
  circ(0, -11.6, 1.9, '#e8352a');
  circ(-0.6, -12.3, 0.7, '#ffc2a8');
  // 山羊胡
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(-3, 7.6);
  g.quadraticCurveTo(0, 6.6, 3, 7.6);
  g.quadraticCurveTo(2.2, 11.6, 0, 14);
  g.quadraticCurveTo(-2.2, 11.6, -3, 7.6);
  g.fill();
  // 嘴
  ell(0, 5.6, 2.6, 1.7, '#b8382c');
  // 八字胡：中间鼓、梢上翘
  for (const f of [-1, 1]) {
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(0, 1.6);
    g.bezierCurveTo(3.4 * f, 0.4, 6 * f, 4, 10.8 * f, 2.6);
    g.bezierCurveTo(9.4 * f, 6.8, 3.4 * f, 6.8, 0, 4.2);
    g.closePath();
    g.fill();
  }
  // 鼻头
  ell(0, 0.6, 2.2, 1.7, '#eda57e');
  circ(-0.6, 0.1, 0.7, '#ffe0cc');
};
const chfArt = (k: number) => {
  chfHalo();
  chfRobes(k);
  chfHead();
  chfHat();
};
SP.chef2 = [0, 1].map(f => sprite(104, 124, () => chfArt(f ? 3 : -3)));
// 天上掉下来的金锅，画一次缓存
const chfWok = sprite(108, 72, () => {
  line('#8a4b12', 9, 26, -8, 48, -16);
  line(GOLD, 5, 26, -8, 48, -16);
  line(RED, 2.8, 40, -13.4, 44, -14.8);
  g.fillStyle = '#c98612';
  g.beginPath();
  g.arc(0, -6, 36, 0.08, Math.PI - 0.08);
  g.closePath();
  g.fill();
  g.fillStyle = GOLD;
  g.beginPath();
  g.arc(0, -7, 34, 0.08, Math.PI - 0.08);
  g.closePath();
  g.fill();
  arc('#ffe08a', 4.5, 0, -4, 28, 0.7, 2.44);
  chfCloud(0, 12, 1.25, 1, '#a86a10');
  ell(0, -6, 38, 9.5, '#ffe9a0');
  ell(0, -6, 32, 6.4, '#8a4b12');
  ell(0, -5, 27, 4.4, '#d99a20');
  arc('#fff3c4', 2.2, 0, -6, 35, Math.PI * 1.08, Math.PI * 1.92);
});

export function chefGroundM(m: Morph, sz: number) {
  const o = m?.o;
  if (!o) return;
  const tm = calm ? 0 : T;
  // 脚下的灶火圈
  const fx = P.x,
    fy = P.y + 32 * sz;
  if (qualNow() < 2) {
    g.globalAlpha = 0.2;
    ell(fx, fy, 32 * sz, 11 * sz, '#ff9a3e');
    g.globalAlpha = 1;
  }
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + tm * 0.8,
        back = Math.sin(a) < 0;
      if ((pass === 0) !== back) continue;
      const x = fx + Math.cos(a) * 24 * sz,
        y = fy + Math.sin(a) * 8.5 * sz,
        fh = (back ? 7.5 : 11.5) * sz * (1 + (calm ? 0.1 : 0.22 * Math.sin(tm * 13 + i * 1.7))),
        w = (back ? 3.4 : 4.8) * sz;
      poly('#ff7a2e', x - w, y, x + (i % 2 ? 1.2 : -1.2) * sz, y - fh, x + w, y);
      poly('#ffe08a', x - w * 0.45, y, x, y - fh * 0.55, x + w * 0.45, y);
    }
  // 落锅影子：0.5 秒圆形提示
  for (const w of o.woks ?? []) {
    if (w.t >= CHF.delay) continue;
    const q = clamp(w.t / CHF.delay, 0, 1);
    g.globalAlpha = 0.12 + 0.16 * q;
    circ(w.x, w.y, CHF.wokR, '#3a1416');
    g.globalAlpha = 0.72;
    arc('#ffd75e', 3, w.x, w.y, CHF.wokR, 0, TAU);
    g.globalAlpha = 0.62;
    arc('#fff3da', 2.4, w.x, w.y, CHF.wokR * (0.12 + 0.88 * (1 - q)), 0, TAU);
    g.globalAlpha = 1;
  }
  // 小火弧在贴地处往前飞
  for (const a of o.arcs ?? []) {
    const q = clamp(a.t / a.life, 0, 1);
    g.save();
    g.translate(a.x, a.y);
    g.rotate(a.a);
    if (qualNow() < 2) {
      g.globalAlpha = 0.22 * (1 - q);
      ell(-15, 0, 24, 8.5, '#ff9a3e');
      g.globalAlpha = 1;
    }
    g.lineCap = 'round';
    g.globalAlpha = 0.92 * (1 - q * 0.35);
    arc('#ff7a2e', 7.5 * (1 - q * 0.25), -4, 0, 11.5, -1.12, 1.12);
    g.globalAlpha = (1 - q * 0.35) * 0.95;
    arc('#ffe08a', 3.8 * (1 - q * 0.25), -4, 0, 12, -1.05, 1.05);
    g.globalAlpha = 0.9 * (1 - q * 0.6);
    arc('#fff6d8', 1.5, -4, 0, 12.4, -0.6, 0.6);
    g.globalAlpha = 0.85 * (1 - q);
    circ(-21 - q * 8, 0, 3.1 * (1 - q * 0.4), '#ffb03e');
    circ(-32 - q * 10, 0, 2 * (1 - q * 0.4), '#ffe08a');
    g.globalAlpha = 1;
    g.restore();
  }
  g.globalAlpha = 1;
}

export function chefTopM(m: Morph, sz: number) {
  const o = m?.o;
  if (!o) return;
  const tm = calm ? 0 : T,
    hx = P.x,
    hy = P.y - 13 * sz;
  // 头顶往上飘的火星
  for (let i = 0; i < 5; i++) {
    const ph = calm ? (i + 0.5) / 5 : (((T * 0.6 + i / 5) % 1) + 1) % 1;
    const x = hx + Math.sin(i * 2.3 + tm * 1.4) * 15 * sz + (i - 2) * 3 * sz,
      y = P.y - 44 * sz - ph * 32 * sz;
    g.globalAlpha = (1 - ph * 0.9) * 0.95;
    poly(i % 2 ? '#ffdf5e' : '#ff9a3e', x - 2.4 * sz, y + 2 * sz, x, y - 4.5 * sz, x + 2.4 * sz, y + 2 * sz);
    g.globalAlpha = 1;
  }
  // 圆光外转动的火点，省电画质下省掉光晕
  if (qualNow() < 2) {
    g.globalAlpha = 0.42;
    arc('#ffd75e', 2.6 * sz, hx, hy, 45 * sz, tm * 0.8, tm * 0.8 + 2.1);
    arc('#fff3c4', 1.8 * sz, hx, hy, 45 * sz, tm * 0.8 + 3, tm * 0.8 + 4.5);
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + tm * 0.9,
      x = hx + Math.cos(a) * 45 * sz,
      y = hy + Math.sin(a) * 42 * sz;
    poly(i % 2 ? '#ff9a3e' : '#ffe08a', x - 2.6 * sz, y + 2.2 * sz, x, y - 5 * sz, x + 2.6 * sz, y + 2.2 * sz);
  }
  // 天上掉下来的金锅
  for (const w of o.woks ?? []) {
    if (w.t < CHF.delay - CHF.fall) continue;
    if (w.t < CHF.delay) {
      const q = clamp((w.t - (CHF.delay - CHF.fall)) / CHF.fall, 0, 1),
        yy = w.y - (1 - q * q) * 300,
        k = (0.78 + 0.27 * q) * sz;
      g.globalAlpha = 0.3 + 0.7 * q;
      put(chfWok, w.x, yy, k, 1, (1 - q) * -1.1);
      g.globalAlpha = 1;
    } else {
      const q = clamp((w.t - CHF.delay) / CHF.after, 0, 1);
      g.save();
      g.translate(w.x, w.y);
      g.scale(1.08 + 0.14 * q, 0.84 - 0.12 * q);
      g.globalAlpha = 1 - q * q;
      put(chfWok, 0, 0, 1.05 * sz);
      g.restore();
      g.globalAlpha = 1;
      if (q < 0.75) {
        g.globalAlpha = (1 - q / 0.75) * 0.85;
        arc('#ffe9a0', (1 - q * 0.7) * 5, w.x, w.y, CHF.wokR * (0.35 + q * 0.75), 0, TAU);
        g.globalAlpha = 1;
      }
    }
  }
  g.globalAlpha = 1;
}
