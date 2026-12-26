// 雷公电母、龙王、土地公、福禄寿：画面。只读状态，不影响玩法。
import { P, T, W, H } from './state';
import { TAU, clamp, hash } from './util';
import { calm } from './dom';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, put, texOf, stamp, swirl } from './gfx';
import { SP } from './sprites';
import { qualNow } from './quality-ui';
import { G3_VIS, g3Hook } from './gods-3';
import { GD } from './gods-data';
import { note, noteSec, near, onScreen, need, spark, heal } from './stats';
import { hurt, lvD } from './combat';
import { add } from './spawn';
import { mapAt } from './map';
import { wpick } from './save';
import { FOOD, ITEM } from './data-world';
import { sfx } from './audio';

// ---------- 通用小件 ----------
// 填一条闭合曲线：起点，后面每六个数是一段贝塞尔
export const g3Blob = (c: string, x: number, y: number, ...p: number[]) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  g.closePath();
  g.fill();
};
// 一条曲线描几层，做彩带、胡须
export const g3Strip = (layers: [string, number][], x: number, y: number, ...p: number[]) => {
  g.lineCap = 'round';
  for (const [c, w] of layers) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
    g.stroke();
  }
};
// 笑弯的眼睛
export const g3Smile = (x: number, y: number, r: number, c = INK, w = 1.9) => arc(c, w, x, y + r * 0.6, r, 3.6, 5.82);
// 圆亮眼
export const g3Eye = (x: number, y: number, r: number) => {
  circ(x, y, r, INK);
  circ(x - r * 0.35, y - r * 0.4, r * 0.38, '#fff');
  circ(x + r * 0.4, y + r * 0.35, r * 0.18, '#fff');
};
export const g3Blush = (x: number, y: number, r = 3.4) => ell(x, y, r, r * 0.65, '#ff8f8099');
// 闪电小记号
const g3Bolt = (x: number, y: number, k: number, c = '#fff27a') =>
  poly(
    c,
    x + 2 * k,
    y - 9 * k,
    x - 5 * k,
    y + 1 * k,
    x - 0.5 * k,
    y + 1 * k,
    x - 2 * k,
    y + 9 * k,
    x + 5 * k,
    y - 2 * k,
    x + 0.5 * k,
    y - 2 * k,
  );

// ---------- 贴纸：雷公 ----------
// 青蓝脸、短钩鹰嘴、火焰须发、红翅膀、身后一圈连鼓；虎皮短裤配战靴，左手凿子右手锤
const g3Wing = (f: number) => {
  g.save();
  g.scale(f * 0.95, 1);
  // 翼骨高高扬起，下沿是尖尖的翎
  g3Blob(
    '#6e0f26',
    8,
    0,
    18,
    -24,
    32,
    -40,
    51,
    -37,
    46,
    -31,
    48,
    -27,
    52,
    -19,
    45,
    -18,
    48,
    -10,
    51,
    -4,
    43,
    -5,
    44,
    3,
    45,
    9,
    36,
    6,
    34,
    13,
    32,
    19,
    24,
    13,
    8,
    13,
  );
  g3Blob(
    '#d9342f',
    9.6,
    0.4,
    19,
    -21,
    31,
    -35.6,
    46.6,
    -34.6,
    42,
    -29,
    44,
    -24,
    47.6,
    -21,
    41,
    -19,
    43,
    -12,
    46,
    -8,
    39,
    -8,
    40,
    -1,
    40.6,
    5,
    33.6,
    3,
    31.6,
    9,
    29,
    14,
    22,
    10,
    9.6,
    10.6,
  );
  g3Blob('#ff7a2e', 11, -2, 19, -20, 30, -31, 41, -32.4, 34, -24, 30, -16, 26, -10, 21, -6, 17, -2, 11, 4);
  for (const [x, y] of [
    [43, -20],
    [39, -9],
    [32, 3],
  ])
    g3Strip([['#ffc94a', 1.6]], 14, 0, 22, -10, 32, y - 3, x, y);
  g3Strip(
    [
      ['#8a4b12', 3.6],
      ['#ffd35e', 2],
    ],
    9,
    0,
    18,
    -22,
    31,
    -38,
    49,
    -36.4,
  );
  g.restore();
};
// 一撮往外窜的火苗：从 (x, y) 到尖 (tx, ty)
const g3Flame = (c: string, x: number, y: number, tx: number, ty: number, w: number) => {
  const dx = tx - x,
    dy = ty - y,
    l = Math.hypot(dx, dy) || 1,
    nx = (-dy / l) * w,
    ny = (dx / l) * w;
  g3Blob(
    c,
    x + nx,
    y + ny,
    x + dx * 0.4 + nx * 1.3,
    y + dy * 0.4 + ny * 1.3,
    tx - dx * 0.3,
    ty - dy * 0.3,
    tx,
    ty,
    tx - dx * 0.4,
    ty - dy * 0.2,
    x + dx * 0.4 - nx * 1.2,
    y + dy * 0.4 - ny * 1.2,
    x - nx,
    y - ny,
  );
};
const g3LeiArt = (hit: boolean) => {
  // 连鼓：红鼓身、金箍、铜钉
  arc('#8a4b12', 3.4, 0, -8, 40, Math.PI * 0.98, Math.PI * 2.02);
  arc(GOLD, 1.6, 0, -8, 40, Math.PI * 0.98, Math.PI * 2.02);
  g3Wing(-1);
  g3Wing(1);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.1 + i * 0.2),
      x = Math.cos(a) * 41,
      y = -8 + Math.sin(a) * 41;
    circ(x, y, 9.4, '#6e0f16');
    circ(x, y, 8.2, '#d9342f');
    circ(x, y, 6.2, GOLD);
    circ(x, y, 5, '#fff3da');
    for (let k = 0; k < 8; k++)
      circ(x + Math.cos((k / 8) * TAU) * 7.2, y + Math.sin((k / 8) * TAU) * 7.2, 0.8, '#ffe9a0');
    g3Bolt(x, y, 0.44, '#e8661a');
  }
  // 腿和战靴
  for (const f of [-1, 1]) {
    line('#27748e', 11.4, 7.6 * f, 28, 10 * f, 39);
    line('#4aa8c0', 8.8, 7.6 * f, 28, 10 * f, 39);
    g.save();
    g.scale(f, 1);
    g3Blob(
      '#1d1420',
      4.6,
      36,
      8,
      35,
      14,
      35,
      16,
      36,
      16,
      40,
      17,
      42,
      20,
      43,
      22,
      45,
      20,
      48,
      16,
      48,
      10,
      48,
      3,
      48,
      4,
      44,
      4.6,
      40,
      4.6,
      38,
      4.6,
      36,
    );
    line(GOLD, 2.6, 5, 37, 15.6, 37);
    line(RED, 1.6, 5.4, 40, 15.4, 40);
    line('#c8902a', 1.6, 5, 46.6, 19.6, 46.6);
    circ(10.4, 37, 1.8, RED);
    g.restore();
  }
  // 结实的上身
  g3Blob('#27748e', -12, 4, -20, 6, -20, 16, -14, 28, -6, 31, 6, 31, 14, 28, 20, 16, 20, 6, 12, 4, 4, 1, -4, 1, -12, 4);
  g3Blob(
    '#4aa8c0',
    -11,
    5.4,
    -18,
    8,
    -17.6,
    16,
    -12.6,
    26,
    -5,
    29,
    5,
    29,
    12.6,
    26,
    17.6,
    16,
    18,
    8,
    11,
    5.4,
    4,
    3,
    -4,
    3,
    -11,
    5.4,
  );
  for (const f of [-1, 1]) arc('#8fd6df', 1.8, 6 * f, 9, 5.4, 0.5, 2.5);
  // 斜披红巾
  g3Strip(
    [
      ['#8f1119', 6],
      [RED, 4],
    ],
    -13,
    4,
    -6,
    10,
    4,
    15,
    13,
    20,
  );
  // 虎皮短裤
  g3Blob(
    '#8a4a10',
    -15,
    19,
    -8,
    19,
    8,
    19,
    15,
    19,
    18,
    25,
    19,
    30,
    19,
    35,
    14,
    34,
    9,
    37,
    4,
    36,
    2,
    33,
    1,
    30,
    -1,
    30,
    -2,
    33,
    -4,
    36,
    -9,
    37,
    -14,
    34,
    -19,
    35,
    -19,
    30,
    -18,
    25,
    -15,
    19,
  );
  g3Blob(
    '#f5a832',
    -14,
    20.4,
    -8,
    20.4,
    8,
    20.4,
    14,
    20.4,
    16.6,
    25,
    17.6,
    29,
    17.6,
    33,
    13.6,
    32.4,
    9,
    35,
    5,
    34.4,
    3.4,
    31,
    2,
    28,
    -2,
    28,
    -3.4,
    31,
    -5,
    34.4,
    -9,
    35,
    -13.6,
    32.4,
    -17.6,
    33,
    -17.6,
    29,
    -16.6,
    25,
    -14,
    20.4,
  );
  for (const f of [-1, 1]) {
    for (const [x, y, a] of [
      [15.4, 26, 1],
      [15, 31, 1],
      [7, 31, 0],
    ])
      poly(
        '#4a2410',
        x * f - 2,
        y - 3 * (a ? 0.6 : 1),
        x * f + 2,
        y - 3 * (a ? 0.6 : 1),
        x * f - (a ? 4 * f : 0),
        y + 3,
      );
  }
  // 腰带和兽头扣
  rect('#8f1119', -17, 17.4, 34, 6.4, 2.6);
  line(GOLD, 1.4, -16, 18.6, 16, 18.6);
  circ(0, 20.6, 5.4, '#8a5a10');
  circ(0, 20.6, 4.2, '#ffd35e');
  g3Bolt(0, 20.6, 0.36, '#c9252d');
  // 肩甲
  for (const f of [-1, 1]) {
    circ(15 * f, 7, 7, '#8a5a10');
    circ(15 * f, 7, 5.6, '#ffc83e');
    circ(15 * f, 6, 2, RED);
  }
  // 火焰头发和鬓须
  for (const f of [-1, 1]) {
    for (const [x, y, tx, ty, w] of [
      [14, -20, 30, -32, 6],
      [9, -26, 18, -48, 6.6],
      [2, -28, 6, -52, 6],
      [16, -8, 29, -10, 5],
      [15, -1, 25, 6, 5],
      [10, 4, 17, 14, 5],
    ])
      g3Flame('#d9261e', x * f, y, tx * f, ty, w);
    for (const [x, y, tx, ty, w] of [
      [12, -21, 24, -30, 3.6],
      [7, -26, 13, -42, 4],
      [15, -6, 24, -7, 2.6],
      [13, 1, 19, 8, 3],
    ])
      g3Flame('#ff8a2e', x * f, y, tx * f, ty, w);
  }
  g3Flame('#d9261e', 0, -24, 0, -53, 7);
  g3Flame('#ffb52e', 0, -25, 0, -44, 3.6);
  g3Flame('#d9261e', 0, 4, 0, 17, 7);
  // 尖耳朵、金环和脸
  for (const f of [-1, 1]) {
    poly('#27748e', 14 * f, -15, 27 * f, -19, 17 * f, -2);
    poly('#6cc4d4', 15 * f, -13, 24 * f, -16.6, 17 * f, -5);
    arc(GOLD, 2.2, 20.6 * f, -3, 3.4, 0, TAU);
  }
  circ(0, -10, 19, '#27748e');
  circ(0, -10, 17.6, '#6cc4d4');
  ell(0, -4, 13, 9, '#7fd2de');
  // 金额箍
  line('#a86a10', 6, -16, -20, -8, -23.6, 0, -24.4, 8, -23.6, 16, -20);
  line('#ffd35e', 3.4, -16, -20, -8, -23.6, 0, -24.4, 8, -23.6, 16, -20);
  circ(0, -24, 4.6, GOLD);
  circ(0, -24, 2.6, RED);
  g3Bolt(0, -24, 0.28, '#fff27a');
  // 怒目和火焰眉
  for (const f of [-1, 1]) {
    ell(7.8 * f, -10.4, 5.6, 5, '#fff');
    circ(7.2 * f, -10, 3.8, '#f5a316');
    g3Eye(7.2 * f, -10, 2.5);
    line('#123c4c', 1.8, 2.4 * f, -13, 8 * f, -15.6, 13.8 * f, -14);
    g3Blob(
      '#d9261e',
      1.6 * f,
      -15,
      4 * f,
      -20,
      9 * f,
      -21,
      17 * f,
      -23.6,
      15 * f,
      -20,
      16 * f,
      -18,
      12 * f,
      -17.6,
      8 * f,
      -17.6,
      4 * f,
      -15.6,
      1.6 * f,
      -15,
    );
    line('#ff8a2e', 1.4, 4 * f, -17, 9 * f, -19.2, 14 * f, -20.8);
  }
  // 咧开的嘴和两颗小獠牙
  g3Blob('#6e141c', -9.4, -1, -4, 1, 4, 1, 9.4, -1, 8, 7, 3, 8.6, 0, 8.6, -3, 8.6, -8, 7, -9.4, -1);
  ell(0, hit ? 6.4 : 6.8, 3.4, 1.6, '#ff8a80');
  for (const f of [-1, 1]) poly('#fff', 7.8 * f, 0, 4.2 * f, 0.8, 5.8 * f, 5);
  // 鹰喙：鼻梁窄、尖头往下钩，钩尖发黑
  g3Blob(
    '#4a2806',
    -6,
    -6.4,
    -3.4,
    -11.6,
    3.4,
    -11.6,
    6,
    -6.4,
    5.4,
    -3.6,
    2.6,
    -1.4,
    1.6,
    1,
    1.2,
    3,
    0.6,
    5,
    0,
    6.6,
    -0.8,
    4,
    -1.6,
    1.4,
    -2.8,
    -1.4,
    -5.4,
    -3.6,
    -6,
    -6.4,
  );
  g3Blob(
    '#d98a14',
    -4.6,
    -6.4,
    -2.6,
    -10,
    2.6,
    -10,
    4.6,
    -6.4,
    4,
    -4.4,
    1.8,
    -2.4,
    0.8,
    0,
    0.5,
    2,
    0.2,
    3,
    0,
    3.8,
    -0.4,
    2,
    -0.8,
    0,
    -1.8,
    -2.4,
    -4,
    -4.4,
    -4.6,
    -6.4,
  );
  g3Blob('#4a2806', -1.4, 0.6, -0.4, 1.4, 0.8, 1.2, 1.4, 0.4, 1.2, 3, 0.6, 5, 0, 6.6, -0.6, 4.6, -1.2, 2.6, -1.4, 0.6);
  g3Strip([['#ffd35e', 1.8]], 0, -9, 0.3, -7, 0.3, -5, 0, -2.6);
  // 胳膊、凿子、锤子
  const arm = (x: number, y: number, hx: number, hy: number) => {
    line('#27748e', 10.4, x, y, hx, hy);
    line('#4aa8c0', 8, x, y, hx, hy);
    const at = (k: number) => [x + (hx - x) * k, y + (hy - y) * k];
    const [a, b] = at(0.45),
      [c, d] = at(0.75);
    line('#8a5a10', 10.6, a, b, c, d);
    line('#ffc83e', 8.4, a, b, c, d);
  };
  arm(-15, 9, -22, hit ? 27 : 18);
  // 凿子：尖头朝中间
  g.save();
  g.translate(hit ? -22 : -23, hit ? 30 : 17);
  g.rotate(hit ? 0.62 : -0.55);
  rect('#4a5568', -4, -18, 8, 21, 2);
  rect('#8a97a8', -2.8, -17, 5.6, 19, 1.5);
  poly('#dfe8f0', -3.4, -17, 0, -26, 3.4, -17);
  rect(GOLD, -4.8, -3, 9.6, 4.4, 1);
  rect('#8a4b2a', -3, 1.4, 6, 10, 2);
  g.restore();
  circ(hit ? -21 : -23, hit ? 29 : 19, 5.6, '#27748e');
  circ(hit ? -21 : -23, hit ? 29 : 19, 4.4, '#6cc4d4');
  arm(15, 9, hit ? 19 : 26, hit ? 21 : 7);
  g.save();
  g.translate(hit ? 17 : 27, hit ? 21 : 6);
  g.rotate(hit ? -1.45 : 0.35);
  line('#6a3418', 5, 0, 7, 0, -21);
  rect('#8a5a10', -13, -33, 26, 16, 4);
  rect('#ffc83e', -11, -32, 22, 13, 3);
  rect('#fff0a8', -8, -30.5, 16, 3, 1.5);
  rect('#c9252d', -3.4, -32, 6.8, 13);
  g3Bolt(0, -25.5, 0.4, '#fff27a');
  g.restore();
  circ(hit ? 18 : 27, hit ? 21 : 6, 5.8, '#27748e');
  circ(hit ? 18 : 27, hit ? 21 : 6, 4.6, '#6cc4d4');
  if (hit) {
    // 敲中的火花
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        r = i % 2 ? 7 : 11;
      line('#fff27a', 2.4, -9 + Math.cos(a) * 4, 13 + Math.sin(a) * 4, -9 + Math.cos(a) * r, 13 + Math.sin(a) * r);
    }
    circ(-9, 13, 4, '#fff');
  } else {
    g3Bolt(35, 31, 1);
    g3Bolt(-37, 34, 0.9);
  }
};

// ---------- 贴纸：电母 ----------
// 两个发环、粉紫衣裙，两手各举一面金边铜镜
const g3Mirror = (x: number, y: number, lit: boolean) => {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    circ(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 3, GOLD);
  }
  circ(x, y, 13.5, '#a86a10');
  circ(x, y, 12, '#ffd35e');
  circ(x, y, 9.2, lit ? '#fffdf0' : '#bfeaf5');
  if (lit) g3Bolt(x, y, 0.75, '#ffc81e');
  else {
    ell(x - 2.6, y - 3, 4.6, 2.2, '#fff', -0.7);
    ell(x + 3, y + 4, 2.4, 1.2, '#ffffffcc', -0.7);
  }
  poly(RED, x - 3, y + 14, x + 3, y + 14, x + 6, y + 26, x, y + 22, x - 6, y + 26);
  circ(x, y + 14.5, 2.6, GOLD);
};
const g3DianArt = (lit: boolean) => {
  // 头顶绕一圈的披帛
  g3Strip(
    [
      ['#2f9e8f', 8],
      ['#7fe0c8', 5],
      ['#e8fff6', 1.4],
    ],
    -20,
    12,
    -48,
    -6,
    -40,
    -52,
    0,
    -50,
    40,
    -52,
    48,
    -6,
    20,
    12,
  );
  g3Strip(
    [
      ['#2f9e8f', 6],
      ['#7fe0c8', 3.4],
    ],
    -20,
    12,
    -36,
    24,
    -30,
    36,
    -44,
    44,
  );
  g3Strip(
    [
      ['#2f9e8f', 6],
      ['#7fe0c8', 3.4],
    ],
    20,
    12,
    36,
    24,
    30,
    36,
    44,
    44,
  );
  // 长裙
  g3Blob('#8a5ac0', -10, 8, -15, 22, -18, 34, -25, 44, -10, 50, 10, 50, 25, 44, 18, 34, 15, 22, 10, 8);
  g3Blob('#c59cf0', -5, 16, -7, 28, -9, 38, -13, 45, -4, 48, 4, 48, 13, 45, 9, 38, 7, 28, 5, 16);
  for (const [x, y] of [
    [-16, 42],
    [0, 45],
    [16, 42],
  ]) {
    circ(x, y, 2.2, '#fff0a8');
    arc(GOLD, 1.1, x, y, 4, 0, TAU);
  }
  // 上衣、腰带
  rect('#f27aa8', -12, 6, 24, 17, 7);
  line('#fff3da', 3.4, -8, 8, 0, 17, 8, 8);
  rect(GOLD, -12.5, 19, 25, 4.6, 2);
  circ(0, 21.3, 3, RED);
  // 后发、发环
  for (const f of [-1, 1]) {
    arc('#2a1c34', 6, 12 * f, -30, 8, 0, TAU);
    ell(14 * f, -8, 7, 13, '#2a1c34', -0.15 * f);
  }
  circ(0, -12, 18, '#2a1c34');
  // 脸
  ell(0, -8, 14.5, 14, '#ffdcc4');
  g3Blob(
    '#2a1c34',
    -15,
    -10,
    -15,
    -24,
    -6,
    -28,
    0,
    -26,
    6,
    -28,
    15,
    -24,
    15,
    -10,
    9,
    -17,
    4,
    -20,
    0,
    -15,
    -4,
    -20,
    -9,
    -17,
    -15,
    -10,
  );
  poly('#ff5a4e', 0, -18, 2, -14.5, 0, -11.5, -2, -14.5);
  if (lit) {
    g3Smile(-6, -7, 3.6);
    g3Smile(6, -7, 3.6);
    ell(0, 0, 2.8, 2.4, '#c9404a');
  } else {
    g3Eye(-6, -6.5, 3.2);
    g3Eye(6, -6.5, 3.2);
    line(INK, 1.3, -9.4, -8.4, -11.4, -10);
    line(INK, 1.3, 9.4, -8.4, 11.4, -10);
    arc('#c9404a', 2, 0, -2.5, 3, 0.5, 2.6);
  }
  g3Blush(-9.5, -2);
  g3Blush(9.5, -2);
  // 金钗和小花
  line(GOLD, 2.2, -5, -30, 5, -26);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    circ(-9 + Math.cos(a) * 3.4, -26 + Math.sin(a) * 3.4, 2.6, '#ff9cbd');
  }
  circ(-9, -26, 2, '#fff0a8');
  circ(7, -27, 3.2, GOLD);
  circ(7, -27, 1.6, RED);
  // 胳膊和镜子
  for (const f of [-1, 1]) {
    line('#f27aa8', 8, 9 * f, 11, 22 * f, 10);
    line('#fff3da', 8.4, 21 * f, 9.6, 23 * f, 9);
    g3Mirror(32 * f, -3, lit);
    circ(27 * f, 8, 3.8, '#ffdcc4');
  }
};

// ---------- 贴纸：龙王（龙头人身、蓝袍、珊瑚角、胡须） ----------
const g3Coral = (f: number) => {
  for (const [c, w] of [
    ['#a82038', 8],
    ['#ff6a62', 4.6],
  ] as [string, number][]) {
    line(c, w, 9 * f, -34, 17 * f, -46, 19 * f, -58);
    line(c, w * 0.8, 15 * f, -43, 28 * f, -47, 31 * f, -55);
    line(c, w * 0.7, 18 * f, -51, 11 * f, -57);
  }
  for (const [x, y] of [
    [19, -58],
    [31, -55],
    [11, -57],
  ])
    circ(x * f, y, 1.6, '#ffd0c8');
};
const g3Pearl = (x: number, y: number) => {
  circ(x, y, 14, '#ffe9a855');
  circ(x, y, 10, '#8fe4f0');
  circ(x + 1, y + 1.5, 7.4, '#d4fbff');
  circ(x - 3, y - 3.4, 3, '#fff');
  for (const [a, b] of [
    [-1.6, 0],
    [1, 1],
    [2.6, -1],
  ])
    swirl(GOLD, 2, x + Math.cos(a) * 13, y + Math.sin(a) * 13, 4.4, b || 1);
};
const g3LongArt = (blow: boolean) => {
  // 身后的鬃毛
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.82 + (i / 10) * 1.36);
    circ(Math.cos(a) * 27, -17 + Math.sin(a) * 23, 9, i % 2 ? '#e8f8ff' : '#bfe6f8');
  }
  // 蓝袍、宽袖、下摆水纹
  g3Blob('#1f4f9e', -16, 6, -22, 24, -30, 40, -40, 56, -14, 62, 14, 62, 40, 56, 30, 40, 22, 24, 16, 6);
  g3Blob('#2f72c8', -10, 10, -14, 26, -18, 42, -22, 55, -8, 59, 8, 59, 22, 55, 18, 42, 14, 26, 10, 10);
  for (let x = -28; x <= 28; x += 11.2) {
    arc('#bfe6ff', 2, x, 55, 6, Math.PI, TAU);
    arc(GOLD, 1.4, x, 55, 2.8, Math.PI, TAU);
  }
  rect('#e8f8ff', -5, 14, 10, 30, 3);
  for (let y = 18; y < 42; y += 7) arc('#5aa8d8', 1.2, 0, y, 3.6, 0.2, 2.9);
  // 玉带
  rect('#c9252d', -19, 27, 38, 7, 3);
  for (const x of [-12, 0, 12]) rect(GOLD, x - 3.4, 27.6, 6.8, 5.8, 2);
  // 两只大袖子
  for (const f of [-1, 1]) {
    g.save();
    g.scale(f, 1);
    g3Blob('#2a64b8', 13, 8, 28, 8, 40, 18, 40, 30, 32, 36, 22, 34, 14, 28, 13, 8, 13, 8, 13, 8);
    line('#ffd35e', 3.4, 40, 29, 31, 35, 22, 33);
    g.restore();
  }
  g3Coral(-1);
  g3Coral(1);
  // 耳朵（鱼鳍）
  for (const f of [-1, 1]) {
    poly('#ffb03e', 20 * f, -24, 38 * f, -34, 33 * f, -24, 40 * f, -17, 31 * f, -15, 34 * f, -6, 20 * f, -10);
    line('#e8761a', 1.4, 22 * f, -18, 33 * f, -26);
  }
  // 龙头：青绿脸
  ell(0, -20, 24, 21, '#2f9e8f');
  ell(0, -21, 22, 19, '#4cc4a8');
  // 额头金鳞和小金冠
  for (const [x, y] of [
    [-5, -31],
    [5, -31],
    [0, -26],
  ])
    arc('#2a8a7c', 1.6, x, y, 4, 0.3, 2.85);
  poly(GOLD, -11, -37, -12, -48, -6, -43, 0, -51, 6, -43, 12, -48, 11, -37);
  rect('#c9252d', -11, -40, 22, 4, 1.5);
  circ(0, -44, 2.6, RED);
  // 白眉、大眼
  for (const f of [-1, 1]) {
    ell(11 * f, -23, 8, 8.6, '#fff');
    g3Eye(10 * f, -22, 5);
    g3Blob('#fff', 2 * f, -30, 6 * f, -38, 17 * f, -38, 27 * f, -33, 19 * f, -33, 14 * f, -30, 2 * f, -30);
    g3Blush(18.5 * f, -12, 4);
  }
  // 长须
  for (const f of [-1, 1])
    g3Strip(
      [
        ['#b8761a', 4.4],
        ['#ffd968', 2.4],
      ],
      11 * f,
      -8,
      30 * f,
      -6,
      36 * f,
      6,
      46 * f,
      -4,
      52 * f,
      -10,
      46 * f,
      -16,
      43 * f,
      -11,
    );
  // 吻部
  if (blow) {
    ell(-14, -7, 9, 8, '#ffe0a0');
    ell(14, -7, 9, 8, '#ffe0a0');
  }
  g3Blob('#ffe7b0', -16, -8, -17, -18, -7, -16, 0, -15, 7, -16, 17, -18, 16, -8, 14, 3, -14, 3, -16, -8);
  for (const f of [-1, 1]) {
    ell(5.5 * f, -13.5, 3, 2.2, '#c8862a', 0.4 * f);
    circ(5.5 * f, -13.6, 1.2, '#7a4a10');
  }
  if (blow) {
    ell(0, -2, 5.4, 6, '#8a2a30');
    ell(0, -1, 2.8, 3.4, '#4a1016');
  } else {
    g3Blob('#8a2a30', -9, -6, -5, -4, 5, -4, 9, -6, 8, 3, -8, 3, -9, -6);
    ell(0, -0.6, 4.6, 2.2, '#ff8a80');
    poly('#fff', -7.4, -5, -4.4, -4.6, -6, -0.8);
    poly('#fff', 7.4, -5, 4.4, -4.6, 6, -0.8);
  }
  // 下巴白须
  for (const [x, y, r] of [
    [-9, 4, 5],
    [0, 7, 6],
    [9, 4, 5],
    [0, 13, 3.4],
  ])
    circ(x, y, r, '#f4fcff');
  if (blow) {
    // 喷出来的云气，托着龙珠的手放下面
    for (const [x, y, r] of [
      [0, 9, 5],
      [-7, 16, 6],
      [6, 17, 7],
      [-1, 23, 8],
    ])
      circ(x, y, r, '#f4fcffee');
    swirl('#6cc4e8', 2, -6, 17, 4.6);
    swirl('#6cc4e8', 2, 5, 20, 5, -1);
    g3Pearl(31, 20);
    circ(31, 31, 5, '#4cc4a8');
    circ(-31, 31, 5, '#4cc4a8');
  } else {
    g3Pearl(0, 24);
    for (const f of [-1, 1]) {
      circ(11 * f, 29, 5.6, '#4cc4a8');
      for (const d of [-3, 0, 3]) circ(7 * f, 29 + d, 1.8, '#6fd8bc');
    }
  }
};

// ---------- 贴纸：土地公（矮胖老头、拐杖、白胡子） ----------
const g3Staff = () => {
  line('#5a3016', 6.4, 0, 30, 0, -28, -4, -36, -12, -36, -14, -29);
  line('#a8682e', 3.6, 0, 30, 0, -28, -4, -36, -12, -36, -14, -29);
  for (const y of [-12, 6]) circ(0, y, 3, '#8a5020');
  // 挂个小葫芦
  line(RED, 1.6, -12, -35, -13, -24);
  circ(-13, -21, 3.4, '#f0b429');
  circ(-13, -14.5, 5.2, '#f0b429');
  circ(-14.6, -16, 1.6, '#fff0a8');
  line(RED, 2, -16, -18.6, -10, -18.6);
};
const g3TuArt = (dig: boolean) => {
  if (!dig) {
    g.save();
    g.translate(29, 8);
    g3Staff();
    g.restore();
  }
  // 脚
  ell(-11, 38, 10, 5.4, '#3a2620');
  ell(11, 38, 10, 5.4, '#3a2620');
  // 圆滚滚的身子
  g3Blob('#a85a1e', -20, 6, -32, 22, -30, 38, -16, 39, -6, 40, 6, 40, 16, 39, 30, 38, 32, 22, 20, 6);
  g3Blob('#d9862e', -17, 7, -27, 22, -25, 35, -13, 36, -5, 37, 5, 37, 13, 36, 25, 35, 27, 22, 17, 7);
  for (const [x, y] of [
    [-17, 24],
    [17, 24],
    [-10, 33],
    [10, 33],
  ]) {
    arc('#ffd35e', 1.6, x, y, 3.6, 0, TAU);
    circ(x, y, 1.2, '#ffd35e');
  }
  rect('#7a2a18', -24, 25, 48, 5.4, 2.6);
  rect(GOLD, -5, 23.4, 10, 9, 3);
  circ(0, 28, 2.4, RED);
  // 耳朵和脸
  for (const f of [-1, 1]) {
    ell(21 * f, -6, 5.4, 8, '#f2bc92');
    ell(21 * f, -6, 2.4, 4.4, '#e09a74');
  }
  circ(0, -8, 20, '#ffd2aa');
  // 帽子：像个小庙顶，两头翘檐
  g3Blob('#8a1f24', -19, -20, -18, -34, -10, -40, 0, -40, 10, -40, 18, -34, 19, -20, 8, -25, -8, -25, -19, -20);
  g3Blob(
    '#c9352d',
    -31,
    -30,
    -24,
    -22,
    -14,
    -24,
    0,
    -25,
    14,
    -24,
    24,
    -22,
    31,
    -30,
    27,
    -18,
    16,
    -17,
    0,
    -18,
    -16,
    -17,
    -27,
    -18,
    -31,
    -30,
  );
  line('#ffd35e', 2.6, -30, -29, -23, -21, -12, -20.5, 0, -21, 12, -20.5, 23, -21, 30, -29);
  rect('#ffd35e', -10, -43, 20, 5, 2.4);
  circ(0, -46, 4.6, GOLD);
  circ(-1.4, -47.4, 1.5, '#fff6c8');
  ell(0, -31, 6, 5, '#ffd35e');
  ell(0, -31, 3.4, 2.8, '#2f9e8f');
  // 白眉、笑眼、大鼻头
  g3Smile(-8.5, -10, 4.4, INK, 2.2);
  g3Smile(8.5, -10, 4.4, INK, 2.2);
  for (const f of [-1, 1]) {
    g3Blob('#fff', 3 * f, -15, 8 * f, -21, 18 * f, -18, 24 * f, -7, 19 * f, -12, 11 * f, -15, 3 * f, -15);
    g3Blush(13 * f, -2, 5);
  }
  // 大白胡子
  g3Blob(
    '#d8d2c8',
    -18,
    -2,
    -26,
    14,
    -14,
    18,
    -12,
    18,
    -10,
    28,
    -2,
    30,
    0,
    30,
    2,
    30,
    10,
    28,
    12,
    18,
    14,
    18,
    26,
    14,
    18,
    -2,
  );
  g3Blob(
    '#fff',
    -16,
    -2,
    -22,
    11,
    -12,
    15,
    -10,
    15,
    -8,
    24,
    -2,
    27,
    0,
    27,
    2,
    27,
    8,
    24,
    10,
    15,
    12,
    15,
    22,
    11,
    16,
    -2,
  );
  for (const x of [-7, 0, 7]) line('#d8d2c8', 1.4, x, 9, x * 0.8, 19);
  circ(0, -4, 4.6, '#f2a882');
  circ(-1.4, -5.4, 1.4, '#ffd9c2');
  g3Blob('#fff', 0, 0, -5, -4, -13, -1, -18, 7, -12, 3, -7, 8, 0, 3, 7, 8, 12, 3, 18, 7, 13, -1, 5, -4, 0, 0);
  ell(0, 6, 4.2, dig ? 3.4 : 2.4, '#a83a34');
  // 胳膊
  if (dig) {
    // 抡起拐杖往右下一刨
    line('#d9862e', 10, -17, 12, -6, 20);
    g.save();
    g.translate(12, 15);
    g.rotate(2.05);
    g.scale(0.82, 0.82);
    g3Staff();
    g.restore();
    line('#d9862e', 10, 17, 12, 17, 20);
    circ(16, 21, 5.4, '#ffd2aa');
    circ(3, 16, 5.4, '#ffd2aa');
  } else {
    line('#d9862e', 10, 17, 12, 27, 12);
    circ(29, 12, 5.6, '#ffd2aa');
    line('#d9862e', 10, -17, 12, -25, 19);
    // 托着个金元宝
    g3Blob('#c8860e', -39, 14, -34, 30, -18, 30, -13, 14, -20, 19, -32, 19, -39, 14);
    g3Blob('#ffd35e', -36.5, 16, -33, 26, -19, 26, -15.5, 16, -21, 20, -31, 20, -36.5, 16);
    ell(-26, 17, 8, 6, '#ffe58a');
    ell(-28.6, 15.4, 2.6, 1.8, '#fff8d0', -0.5);
    circ(-25, 25, 5, '#ffd2aa');
  }
};

// ---------- 贴纸：福禄寿三星 ----------
// 三位共用的袍子：深浅两层、云纹下摆、玉带、靴子
export const g3Robe = (deep: string, c: string, trim: string) => {
  ell(-9, 45, 8, 4.4, '#2a1c1a');
  ell(9, 45, 8, 4.4, '#2a1c1a');
  g3Blob(deep, -15, 5, -20, 20, -25, 34, -31, 45, -12, 49, 12, 49, 31, 45, 25, 34, 20, 20, 15, 5);
  g3Blob(c, -12, 6, -17, 20, -20, 32, -25, 43, -10, 46, 10, 46, 25, 43, 20, 32, 17, 20, 12, 6);
  for (let x = -18; x <= 18; x += 9) {
    arc(trim, 1.8, x, 44, 4.6, Math.PI, TAU);
    arc('#fff3da', 1, x, 44, 2, Math.PI, TAU);
  }
  line(trim, 3, -9, 8, 0, 18, 9, 8);
  rect('#2a1c1a', -18, 23, 36, 5.6, 2.6);
  for (const x of [-11, 0, 11]) rect(GOLD, x - 3, 23.6, 6, 4.4, 1.6);
};
// 福星：大红袍、员外帽、黑长须，怀里抱个胖娃娃
const g3FuArt = () => {
  g3Robe('#96141f', '#d9303a', GOLD);
  // 帽翅垂带
  for (const f of [-1, 1]) {
    g3Strip(
      [
        ['#96141f', 6],
        ['#f0555a', 3],
      ],
      12 * f,
      -28,
      24 * f,
      -22,
      22 * f,
      -8,
      29 * f,
      0,
    );
  }
  circ(0, -16, 16, '#ffd2aa');
  g3Blob('#a81a24', -18, -22, -20, -40, -8, -36, 0, -45, 8, -36, 20, -40, 18, -22, 8, -27, -8, -27, -18, -22);
  line(GOLD, 3.6, -17, -23, -8, -27, 0, -28, 8, -27, 17, -23);
  circ(0, -35, 4.4, GOLD);
  circ(0, -35, 2.2, '#2f9e8f');
  g3Smile(-6.5, -17, 3.4);
  g3Smile(6.5, -17, 3.4);
  line(INK, 2.2, -11, -21, -4, -22.5);
  line(INK, 2.2, 11, -21, 4, -22.5);
  g3Blush(-10.5, -11, 4);
  g3Blush(10.5, -11, 4);
  // 三绺黑须
  g3Blob('#2a1c1a', -9, -8, -15, 2, -14, 8, -18, 13, -8, 10, -5, 0, -4, -6, -6, -8, -8, -8, -9, -8);
  g3Blob('#2a1c1a', -4, -5, -5, 6, -3, 12, 0, 17, 3, 12, 5, 6, 4, -5, 2, -6, -2, -6, -4, -5);
  g3Blob('#2a1c1a', 9, -8, 15, 2, 14, 8, 18, 13, 8, 10, 5, 0, 4, -6, 6, -8, 8, -8, 9, -8);
  line('#2a1c1a', 2.4, -10, -6, 0, -10, 10, -6);
  arc('#a83a34', 2, 0, -10, 3.4, 0.4, 2.74);
  // 胖娃娃
  g.save();
  g.translate(5, 6);
  g.scale(0.95, 0.95);
  ell(8, 20, 10, 11, '#ffdcc0');
  poly(RED, 1, 15, 15, 15, 17, 24, 8, 32, -1, 24);
  circ(8, 22, 3, GOLD);
  line('#ffdcc0', 5, 13, 28, 19, 33);
  line('#ffdcc0', 5, 3, 29, 0, 35);
  circ(8, 6, 10.5, '#ffdcc0');
  circ(8, -4.6, 3.6, '#2a1c1a');
  line(RED, 2.2, 5, -2.4, 11, -2.4);
  g3Smile(4.4, 5, 2.4, INK, 1.6);
  g3Smile(11.6, 5, 2.4, INK, 1.6);
  g3Blush(2, 9.4, 2.6);
  g3Blush(14, 9.4, 2.6);
  ell(8, 11, 2.6, 2, '#c9404a');
  line('#ffdcc0', 4.6, 13, 16, 20, 9);
  circ(21, 8, 3, '#ffdcc0');
  g.restore();
  // 大人的手兜着娃娃
  line('#d9303a', 10, -16, 13, -4, 32);
  line('#d9303a', 10, 17, 12, 22, 29);
  circ(1, 35, 4.8, '#ffd2aa');
  circ(21, 32, 4.8, '#ffd2aa');
};
// 禄星：绿官袍、乌纱帽两根长翅、捧一柄金如意
const g3LuArt = () => {
  g3Robe('#0f5a44', '#1f8a62', GOLD);
  rect('#fff3da', -8, 30, 16, 11, 2);
  swirl('#c9252d', 1.6, -2.6, 35.5, 4);
  swirl('#1f8a62', 1.6, 3.4, 35, 3.4, -1);
  // 帽翅
  for (const f of [-1, 1]) {
    line('#1c1620', 3.4, 12 * f, -28, 26 * f, -30);
    ell(33 * f, -30.5, 10, 5.4, '#1c1620', -0.1 * f);
    ell(33 * f, -30.5, 6.4, 2.8, '#4a3e58', -0.1 * f);
    arc(GOLD, 1.2, 33 * f, -30.5, 2.2, 0, TAU);
  }
  circ(0, -13, 15.5, '#ffd2aa');
  g3Blob(
    '#1c1620',
    -16,
    -21,
    -16,
    -33,
    -10,
    -35,
    -10,
    -35,
    -10,
    -46,
    10,
    -46,
    10,
    -35,
    10,
    -35,
    16,
    -33,
    16,
    -21,
    6,
    -25,
    -6,
    -25,
    -16,
    -21,
  );
  line(GOLD, 2.8, -15, -23, -6, -26.5, 6, -26.5, 15, -23);
  rect('#4a3e58', -7, -41, 14, 3, 1.5);
  ell(0, -31, 4, 4.6, '#5fd0b0');
  arc(GOLD, 1.6, 0, -31, 5, 0, TAU);
  g3Eye(-6, -13.5, 2.6);
  g3Eye(6, -13.5, 2.6);
  line(INK, 2, -10, -18.5, -3.4, -19);
  line(INK, 2, 10, -18.5, 3.4, -19);
  g3Blush(-10.5, -8, 3.6);
  g3Blush(10.5, -8, 3.6);
  g3Blob('#2a1c1a', -7, -5, -9, 6, -5, 12, 0, 18, 5, 12, 9, 6, 7, -5, 3, -2, -3, -2, -7, -5);
  line('#2a1c1a', 2.2, -12, -2, -5, -7, 0, -6, 5, -7, 12, -2);
  arc('#c9404a', 2, 0, -6.4, 2.8, 0.4, 2.74);
  // 金如意：云头朝右上
  g3Strip(
    [
      ['#a86a10', 7.4],
      ['#ffd35e', 4.4],
    ],
    -18,
    27,
    -8,
    12,
    4,
    32,
    19,
    6,
  );
  for (const [x, y, r] of [
    [17, 3, 6.4],
    [24, 1, 6],
    [23, 8, 5.6],
  ]) {
    circ(x, y, r + 1.4, '#a86a10');
  }
  for (const [x, y, r] of [
    [17, 3, 6.4],
    [24, 1, 6],
    [23, 8, 5.6],
  ])
    circ(x, y, r, '#ffd35e');
  circ(21.4, 4.4, 3, RED);
  circ(20.4, 3.4, 1, '#ffc0c0');
  circ(-19, 29, 3, GOLD);
  line(RED, 2, -19, 30, -22, 40);
  line('#1f8a62', 10, -16, 13, -12, 22);
  line('#1f8a62', 10, 16, 13, 10, 21);
  circ(-11, 22, 4.8, '#ffd2aa');
  circ(8, 20, 4.8, '#ffd2aa');
};
// 长寿纹：圆框里一个对称的简写纹样，不用字体，左右翻也不会反
const g3Longevity = (x: number, y: number, r: number, c: string) => {
  arc(c, 1.3, x, y, r, 0, TAU);
  line(c, 1.3, x, y - r * 0.65, x, y + r * 0.65);
  for (const [dy, w] of [
    [-0.45, 0.45],
    [0, 0.65],
    [0.45, 0.45],
  ])
    line(c, 1.3, x - r * w, y + r * dy, x + r * w, y + r * dy);
};
// 寿星的金黄寿桃帽：红帽口、寿字珠。戴在头顶尖上，鼓脑门要露出来
const g3ShouHat = () => {
  g.save();
  g.translate(0, -42);
  g.scale(0.82, 0.76);
  g.translate(0, 41);
  g3Blob('#a86a10', -19, -34, -24, -48, -10, -48, 0, -57, 10, -48, 24, -48, 19, -34, 8, -40, -8, -40, -19, -34);
  g3Blob('#ffd35e', -16.5, -37, -20, -46, -9, -45.5, 0, -54, 9, -45.5, 20, -46, 16.5, -37, 8, -42, -8, -42, -16.5, -37);
  line('#8f1620', 6, -18, -35, -8, -40, 0, -41, 8, -40, 18, -35);
  line('#d9342c', 3.6, -18, -35, -8, -40, 0, -41, 8, -40, 18, -35);
  circ(0, -40.8, 3.2, '#2f9e8f');
  circ(0, -46.6, 4.8, '#d9342c');
  g3Longevity(0, -46.6, 3.8, '#fff0a8');
  g.restore();
};
// 寿星：大脑门、长白眉白须、捧个大寿桃，拄葫芦杖
const g3ShouArt = () => {
  g.translate(0, 2);
  g.save();
  g.translate(36, 14);
  g3Staff();
  g.restore();
  g3Robe('#c8700e', '#f2a81e', '#c9252d');
  // 高高的大脑门
  g3Blob('#ffd2aa', -15, -8, -22, -22, -17, -47, 0, -47, 17, -47, 22, -22, 15, -8, 8, 4, -8, 4, -15, -8);
  ell(-11, -35, 3, 5, '#ffe8d2', 0.5);
  arc('#e09a74', 1.6, 0, -37.5, 6, 0.7, 2.44);
  arc('#e09a74', 1.4, 0, -34, 5, 0.8, 2.34);
  for (const f of [-1, 1]) {
    ell(17 * f, -12, 4, 8, '#f7c09a');
    // 鬓角白发
    circ(16 * f, -20, 4, '#fff');
  }
  g3ShouHat();
  g3Smile(-6.5, -18, 3.4, INK, 2);
  g3Smile(6.5, -18, 3.4, INK, 2);
  for (const f of [-1, 1]) {
    g3Strip(
      [
        ['#d8d2c8', 5.4],
        ['#fff', 3.6],
      ],
      3 * f,
      -23,
      10 * f,
      -29,
      20 * f,
      -23,
      22 * f,
      -5,
    );
    g3Blush(10.5 * f, -12, 4);
  }
  // 长白须
  g3Blob('#d8d2c8', -13, -9, -20, 6, -9, 18, -3, 30, 0, 24, 2, 28, 4, 30, 8, 16, 20, 6, 13, -9);
  g3Blob('#fff', -11.5, -9, -17, 5, -8, 15, -3, 25, 0, 18, 2, 24, 4, 25, 7, 14, 17, 5, 11.5, -9);
  circ(0, -12, 3.6, '#f2a882');
  g3Blob('#fff', 0, -9, -5, -12, -11, -9, -15, -2, -9, -5, -5, -1, 0, -5, 5, -1, 9, -5, 15, -2, 11, -9, 5, -12, 0, -9);
  ell(0, -2.6, 3, 1.9, '#a83a34');
  // 寿桃
  poly('#4f9a34', -6, 29, -23, 24, -18, 33);
  poly('#6fbf4a', -8, 30, 5, 39, -12, 38);
  g3Blob('#e8486a', -6, 9, 4, 15, 9, 22, 6, 29, 3, 36, -16, 37, -20, 29, -23, 21, -16, 15, -6, 9);
  g3Blob('#ff8a92', -7, 13, 0, 18, 4, 23, 2, 28, -1, 33, -13, 33, -16, 28, -18, 22, -13, 18, -7, 13);
  ell(-12, 21, 3, 4.6, '#ffd8d0', 0.6);
  arc('#e8486a', 1.4, -1, 24, 9, 2.4, 3.9);
  line('#f2a81e', 10, -17, 13, -20, 27);
  line('#f2a81e', 10, 17, 12, 27, 18);
  circ(-17, 30, 4.8, '#ffd2aa');
  circ(30, 18, 5.2, '#ffd2aa');
};

Object.assign(SP, {
  g3Lei: sprite(100, 116, () => g3LeiArt(false)),
  g3LeiHit: sprite(100, 116, () => g3LeiArt(true)),
  g3Dian: sprite(104, 116, () => g3DianArt(false)),
  g3DianLit: sprite(104, 116, () => g3DianArt(true)),
  g3Long: sprite(112, 128, () => g3LongArt(false)),
  g3LongBlow: sprite(112, 128, () => g3LongArt(true)),
  g3Tu: sprite(92, 100, () => g3TuArt(false)),
  g3TuDig: sprite(92, 100, () => g3TuArt(true)),
  g3Fu: sprite(88, 104, g3FuArt),
  g3Lu: sprite(88, 104, g3LuArt),
  g3Shou: sprite(88, 104, g3ShouArt),
});

// ---------- 画好的底图 ----------
// 一团团圆凑成的祥云，原点在正中；先描一圈深色当轮廓
const g3CloudTex = (w: number, h: number, main: string, shade: string, rim: string, curl: string) =>
  texOf(w, h, 2, () => {
    const k = w / 100,
      puffs = [
        [-30, 3, 13],
        [-14, -5, 17],
        [7, -8, 18],
        [27, -1, 15],
        [37, 7, 9],
        [-39, 9, 8],
        [-12, 7, 15],
        [13, 7, 16],
      ];
    for (const [c, dy, d] of [
      [rim, 0, 1.8],
      [shade, 0, 0],
      [main, -2.6, -1],
    ] as [string, number, number][])
      for (const [x, y, r] of puffs) circ(x * k, (y + dy) * k, (r + d) * k, c);
    swirl(curl, 2 * k, -16 * k, 2 * k, 8 * k);
    swirl(curl, 2 * k, 14 * k, 0, 9 * k, -1);
    swirl(curl, 1.6 * k, 32 * k, 6 * k, 5 * k);
  });
const g3Cloud = {
  lei: g3CloudTex(96, 50, '#e6dcff', '#b9a6ec', '#7b66b8', '#9a84d8'),
  dian: g3CloudTex(96, 50, '#fff0f6', '#ffc4dc', '#d9729c', '#f08ab4'),
  long: g3CloudTex(170, 84, '#f4fcff', '#b4def4', '#4a8ac0', '#6cb4e0'),
};
const g3Glow = (rgb: string, a: number) =>
  texOf(128, 128, 1, () => {
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 64);
    l.addColorStop(0, `rgba(${rgb},${a})`);
    l.addColorStop(0.45, `rgba(${rgb},${a * 0.45})`);
    l.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = l;
    g.fillRect(-64, -64, 128, 128);
  });
export const G3G = {
  white: g3Glow('255,252,205', 0.95),
  gold: g3Glow('255,214,90', 0.85),
  green: g3Glow('120,255,150', 0.8),
};
export const g3Still = () => calm || qualNow() >= 2;
// 屏幕中上的大字提示（draw-overlay.ts）最高到哪儿，换成相对主角的高度。头顶的大家伙要让开它
const g3NoteTop = () => -H * 0.16 - 36;
// 请神亮相放哪儿，几位神明共用。平时站在主角头顶上方、台词气泡之上；有大字提示时再让高一些（气泡和顶栏的限时条之间很窄，
// 只有大字在的时候才值得往上挪）。手机横屏太矮，头顶被顶栏和大字占满，改站在主角左边
export function g3Spot() {
  const note = P.note && P.note.t < noteSec(P.note.s);
  if (innerHeight <= 520 && innerWidth > innerHeight) return { x: P.x - 235, y: P.y + (note ? 36 : -20) };
  return { x: P.x, y: P.y + Math.max(note ? Math.min(-96, g3NoteTop()) - 50 : -154, 116 - H / 2) };
}

// ---------- 雷公电母 ----------
// 头顶左右飘的两条短彩带，跟着时间摆
function g3Ribbon(x: number, y: number, f: number, c: string, lt: string) {
  const w = g3Still() ? 0 : Math.sin(T * 4 + f) * 9;
  g3Strip(
    [
      [c, 6],
      [lt, 2.4],
    ],
    x,
    y,
    x + f * 24,
    y + 8 - w,
    x + f * 26,
    y + 30 + w,
    x + f * 46,
    y + 20 + w * 0.6,
  );
}
export function g3LeiTop(s: any) {
  const o = s.o,
    inn = clamp(s.t / G3_VIS.leiIntro, 0, 1),
    ease = 1 - (1 - inn) ** 3,
    left = s.l - s.t,
    out = clamp(left / 0.6, 0, 1),
    hit = o.flash > 0,
    q = o.flash / G3_VIS.leiFlash;
  for (const f of [-1, 1]) {
    const lei = f < 0,
      x = P.x + f * (86 + (1 - ease) * 150),
      y = P.y - 96 - (1 - ease) * 40 - (1 - out) * 80 + (g3Still() ? 0 : Math.sin(T * 2.6 + f) * 4),
      k = 0.86 * (hit && !calm ? 1 + q * 0.1 : 1);
    g.globalAlpha = out * inn;
    if (hit) {
      g.globalAlpha = out * q * (calm ? 0.45 : 0.85);
      stamp(g, lei ? G3G.gold : G3G.white, x, y - 4, lei ? 1 : 1.25);
      g.globalAlpha = out;
    }
    g.globalAlpha = 0.92 * out * inn;
    g3Ribbon(x - f * 8, y + 4, f, lei ? '#e8661e' : '#e8548a', lei ? '#ffd35e' : '#ffd0e4');
    stamp(g, lei ? g3Cloud.lei : g3Cloud.dian, x, y + 38, 0.92);
    put(
      SP[lei ? (hit ? 'g3LeiHit' : 'g3Lei') : hit ? 'g3DianLit' : 'g3Dian'],
      x,
      y - 4,
      k,
      1,
      hit && lei && !calm ? q * 0.14 : 0,
    );
    // 电母两面镜子射出一下光
    if (hit && !lei)
      for (const m of [-1, 1]) {
        const mx = x + m * 32 * k,
          my = y - 7 * k;
        g.globalAlpha = q * out;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + m * 0.3,
            r = 16 + (1 - q) * 14;
          line(
            '#fffbd0',
            2.6,
            mx + Math.cos(a) * 13,
            my + Math.sin(a) * 13,
            mx + Math.cos(a) * r,
            my + Math.sin(a) * r,
          );
        }
      }
  }
  g.globalAlpha = 1;
}

// ---------- 龙王 ----------
// 雨的浓淡：开场慢慢起，收场慢慢停
const g3Wet = (s: any) => clamp((s.t - G3_VIS.lwIntro * 0.6) / 0.8, 0, 1) * clamp((s.l - s.t) / G3_VIS.lwOut, 0, 1);
// 回血那一下：0 到 1，1 是刚回
const g3Dew = (s: any) => (s.t >= GD.longwang.every && s.o.rain < 1.1 ? 1 - s.o.rain / 1.1 : 0);
export function g3LongGround(s: any) {
  const a = g3Wet(s);
  g.save();
  g.lineWidth = 1.8;
  for (const r of s.o.rings) {
    const u = r.t / r.l;
    g.globalAlpha = (1 - u) * 0.75 * clamp(a * 2, 0, 1);
    g.strokeStyle = '#dff6ff';
    g.beginPath();
    g.ellipse(r.x, r.y, 4 + u * 15, 2 + u * 7, 0, 0, TAU);
    g.stroke();
    // 刚落下时溅起两滴
    if (u < 0.3) {
      circ(r.x - 4 - u * 14, r.y - 8 + u * 22, 1.6, '#dff6ff');
      circ(r.x + 4 + u * 14, r.y - 8 + u * 22, 1.6, '#dff6ff');
    }
  }
  const d = g3Dew(s);
  if (d > 0) {
    g.globalAlpha = d * 0.9;
    stamp(g, G3G.green, P.x, P.y + 14, 1.1 + (1 - d) * 0.3);
  }
  g.restore();
}
export function g3LongTop(s: any) {
  const left = s.l - s.t,
    inn = clamp(s.t / G3_VIS.lwIntro, 0, 1),
    // 开场那句大字还在时，龙头整个在大字上面；挪到左上方、淡一点，别挡路，也躲开顶上的倒计时
    back = clamp((s.t - 2.5) / 0.7, 0, 1),
    out = clamp(left / G3_VIS.lwOut, 0, 1),
    still = g3Still(),
    pop = calm ? 1 : inn < 1 ? 1 + Math.sin(inn * Math.PI) * 0.16 : 1,
    k = (1.08 - back * 0.3) * (0.4 + 0.6 * inn) * pop,
    // 手机横屏太矮，大字上面放不下：直接从左边探出来
    low = H < 600 && W > 800,
    x = P.x - (low ? 250 : back * 118) + (still ? 0 : Math.sin(T * 0.7) * 10),
    hi = Math.max(g3NoteTop() - 10, 90 - H / 2),
    y = P.y + (low ? -110 : hi + (-130 - hi) * back) - (1 - out) * 70 + (still ? 0 : Math.sin(T * 1.8) * 4),
    blow = s.t < G3_VIS.lwIntro + 0.4 || s.t % 4 < 0.8,
    al = clamp(inn * 2, 0, 1) * out * (1 - back * 0.15);
  g.globalAlpha = al;
  put(SP[blow ? 'g3LongBlow' : 'g3Long'], x, y - 4, k);
  g.globalAlpha = al * 0.95;
  stamp(g, g3Cloud.long, x, y + 64 * k, k * (inn < 1 ? 1.1 - inn * 0.25 : 0.85));
  // 喷云：几团小云气往两边飘开
  if (blow && !calm)
    for (let i = 0; i < 6; i++) {
      const u = (s.t * 1.3 + i / 6) % 1,
        f = i % 2 ? 1 : -1;
      g.globalAlpha = al * (1 - u) * 0.85;
      circ(x + f * (10 + u * (60 + i * 6)) * k, y + (4 + u * 34) * k, (3 + u * 9) * k, '#f4fcff');
    }
  // 甘霖：绿色的光点和加号往上冒
  const d = g3Dew(s);
  if (d > 0) {
    const u = 1 - d;
    g.globalAlpha = clamp(d * 1.8, 0, 1);
    for (let i = 0; i < (still ? 4 : 7); i++) {
      const px = P.x + (hash(i, 31) - 0.5) * 64,
        py = P.y + 24 - hash(i, 37) * 30 - (calm ? 10 : u * 44),
        r = i % 2 ? 3.4 : 5;
      line('#eafff0', r * 0.95, px - r, py, px + r, py);
      line('#eafff0', r * 0.95, px, py - r, px, py + r);
      line('#38c860', r * 0.45, px - r, py, px + r, py);
      line('#38c860', r * 0.45, px, py - r, px, py + r);
    }
  }
  g.globalAlpha = 1;
}
// 雨丝的位置一次算好，每帧只挪
const g3Drops = Array.from({ length: 110 }, (_, i) => [hash(i, 41), hash(i, 43), 0.75 + 0.5 * hash(i, 47)]);
export function g3LongScreen(s: any) {
  const a = g3Wet(s);
  if (a <= 0) return;
  const still = g3Still(),
    n = Math.round(clamp((W * H) / 8500, 40, g3Drops.length) * (still ? 0.4 : 1)),
    v = calm ? 190 : 640,
    span = H + 40,
    wide = W + span * 0.2;
  g.save();
  g.globalAlpha = 0.09 * a;
  g.fillStyle = '#1d5a9a';
  g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const d = g3Drops[i],
      y = ((d[1] * span + T * v * d[2]) % span) - 20,
      x = d[0] * wide - y * 0.2,
      l = 13 * d[2];
    g.moveTo(x, y);
    g.lineTo(x - l * 0.2, y + l);
  }
  g.globalAlpha = 0.5 * a;
  g.strokeStyle = '#d8f2ff';
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();
}

// ---------- 土地公 ----------
// 刨出来的坑：一圈翻起来的土块
const g3Pit = texOf(72, 46, 2, () => {
  ell(0, 2, 29, 15, '#8a5a3288');
  ell(0, 0, 24, 13, '#a8713e');
  ell(0, 1, 19, 10, '#6b4222');
  ell(0, 3, 14, 7, '#3f2412');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + hash(i, 51) * 0.3,
      r = 3 + hash(i, 53) * 3,
      x = Math.cos(a) * 24,
      y = Math.sin(a) * 13;
    circ(x, y, r, '#8a5a32');
    circ(x - 1, y - 1.4, r * 0.6, i % 3 ? '#c88a56' : '#e0b07a');
  }
});
export function g3TuGround(s: any) {
  for (const p of s.o.pits || []) {
    const al = clamp((p.l - p.t) / 1, 0, 1);
    g.globalAlpha = al;
    stamp(g, g3Pit, p.x, p.y, calm ? 1 : clamp(p.t * 8, 0.4, 1));
    // 坑里有货：金光闪一下；刨出妖怪的冒红光
    if (p.t < 0.6) {
      g.globalAlpha = (1 - p.t / 0.6) * 0.8;
      if (p.kind === 1) ell(p.x, p.y, 24, 12, '#ff4a3a');
      else stamp(g, G3G.gold, p.x, p.y - 6, 0.7);
    }
  }
  g.globalAlpha = 1;
}
export function g3TuTop(s: any) {
  const o = s.o;
  if (!o.init) return;
  // 土块往外蹦
  for (const p of o.pits) {
    if (p.t > 0.45 || calm) continue;
    const u = p.t / 0.45;
    g.globalAlpha = 1 - u * u;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.08 + (i / 6) * 0.84),
        v = 26 + 18 * hash(i, 57);
      circ(
        p.x + Math.cos(a) * v * u,
        p.y + Math.sin(a) * v * u * 1.5 + 40 * u * u,
        3.6 - u * 1.6,
        i % 2 ? '#8a5a32' : '#c88a56',
      );
    }
  }
  g.globalAlpha = 1;
  // 出土和回土：脚底线以下的部分剪掉
  let up = clamp(o.emerge / G3_VIS.tuIntro, 0, 1);
  if (o.stop) up = Math.min(up, clamp(1 - o.stopT / 0.6, 0, 1));
  else if (o.left <= 0) up = Math.min(up, clamp((s.l - s.t) / 0.45, 0, 1));
  if (up <= 0) return;
  const k = 0.95,
    base = o.y + 40 * k,
    dig = o.swing > 0,
    moving = up < 1;
  g.globalAlpha = 0.35;
  ell(o.x, base, 28 * (0.6 + 0.4 * up), 8, '#3f2412');
  g.globalAlpha = 1;
  g.save();
  if (moving) {
    g.beginPath();
    g.rect(o.x - 70, base - 130, 140, 133);
    g.clip();
  }
  const bob = moving || dig || g3Still() ? 0 : Math.sin(T * 3) * 1.5;
  put(SP[dig ? 'g3TuDig' : 'g3Tu'], o.x, o.y + (1 - up) * 88 + bob, k, 1, dig && !calm ? (o.swing / 0.28) * 0.1 : 0);
  g.restore();
  if (moving)
    for (let i = -3; i <= 3; i++) {
      const j = calm ? 0 : Math.sin(T * 14 + i * 2) * 3;
      circ(o.x + i * 9, base - 1 - Math.max(0, j), 7 - Math.abs(i), i % 2 ? '#8a5a32' : '#a8713e');
    }
}

// ---------- 福禄寿 ----------
// 外圆内方的铜钱
const g3Cash = texOf(20, 20, 3, () => {
  circ(0, 0, 9.4, '#a86a10');
  circ(0, 0, 8, '#ffd35e');
  arc('#fff3b0', 1.4, 0, 0, 6.2, 2.6, 4.6);
  rect('#a86a10', -3.2, -3.2, 6.4, 6.4, 0.8);
  rect('#7a2a10', -2, -2, 4, 4);
});
// 背后的光芒
const g3Rays = texOf(320, 320, 1, () => {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    poly(
      i % 2 ? '#ffe27a' : '#ff9a4a',
      0,
      0,
      Math.cos(a - 0.09) * 156,
      Math.sin(a - 0.09) * 156,
      Math.cos(a + 0.09) * 156,
      Math.sin(a + 0.09) * 156,
    );
  }
  g.globalCompositeOperation = 'destination-in';
  const l = g.createRadialGradient(0, 0, 20, 0, 0, 158);
  l.addColorStop(0, '#000');
  l.addColorStop(1, '#0000');
  g.fillStyle = l;
  g.fillRect(-160, -160, 320, 320);
  g.globalCompositeOperation = 'source-over';
});
export function g3FuTop(s: any) {
  const t = s.o.t,
    out = clamp((G3_VIS.fuShow - t) / 0.3, 0, 1),
    inn = clamp(t / 0.25, 0, 1),
    still = g3Still(),
    { x: cx, y: cy } = g3Spot();
  if (out <= 0) return;
  g.globalAlpha = 0.5 * inn * out;
  g.save();
  g.translate(cx, cy);
  if (!calm) g.rotate(t * 0.5);
  stamp(g, g3Rays, 0, 0, 0.55 + 0.45 * inn);
  g.restore();
  g.globalAlpha = 0.85 * inn * out;
  stamp(g, G3G.gold, cx, cy, 1.9);
  // 铜钱雨：后一半画在人后面
  const n = still ? 14 : 34,
    coin = (i: number) => {
      const u = calm ? hash(i, 61) : (t * (0.75 + 0.35 * hash(i, 63)) + hash(i, 61)) % 1,
        x = cx + (hash(i, 67) - 0.5) * 340,
        y = cy - 110 + u * 300,
        fl = calm ? 1 : Math.abs(Math.cos(t * 7 + i));
      g.globalAlpha = out * inn * clamp((1 - u) * 4, 0, 1);
      g.drawImage(g3Cash.c, x - 10 * Math.max(0.2, fl), y - 10, 20 * Math.max(0.2, fl), 20);
    };
  for (let i = 1; i < n; i += 2) coin(i);
  // 三位依次蹦出来
  for (const [key, dx, dy, d] of [
    ['g3Fu', -74, 4, 0],
    ['g3Shou', 74, 4, 0.16],
    ['g3Lu', 0, -2, 0.08],
  ] as [string, number, number, number][]) {
    const u = clamp((t - d) / 0.24, 0, 1);
    if (!u) continue;
    const pop = calm ? 1 : 1 + Math.sin(u * Math.PI) * 0.22,
      hop = still ? 0 : -Math.abs(Math.sin((t - d) * 7)) * 4;
    g.globalAlpha = out * u;
    put(SP[key], cx + dx, cy + dy + hop, (key === 'g3Lu' ? 1.02 : 0.92) * pop * (0.45 + 0.55 * u));
  }
  for (let i = 0; i < n; i += 2) coin(i);
  g.globalAlpha = 1;
}

// 把规则要用到的战斗、地图和绘制入口交给 gods-3.ts
Object.assign(g3Hook, {
  heal,
  note,
  near,
  onScreen,
  need,
  spark,
  hurt,
  lvD,
  add,
  mapAt,
  wpick,
  FOOD,
  ITEM,
  sfx,
  leiTop: g3LeiTop,
  longGround: g3LongGround,
  longTop: g3LongTop,
  longScreen: g3LongScreen,
  tuGround: g3TuGround,
  tuTop: g3TuTop,
  fuTop: g3FuTop,
});
