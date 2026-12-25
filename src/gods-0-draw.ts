// 最早那六位神明（菩萨、钟馗、祖宗、妈祖、老天、财神）的人物和请到时的亮相。只画画面，不碰规则、数值和随机。
import { P, T } from './state';
import { calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, put, texOf, stamp, swirl } from './gfx';
import { SP } from './sprites';
import { G3G, g3Blob, g3Strip, g3Smile, g3Eye, g3Blush, g3Robe, g3Spot, g3Still } from './gods-3-draw';

const G0_SKIN = '#ffd2aa';
const g0Mouth = (x: number, y: number, r = 3) => arc('#c9404a', 2, x, y, r, 0.4, 2.74);
// 金元宝：原点在元宝正中，k 是大小
const g0Ingot = (x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g3Blob('#a86a10', -23, -6, -19, 15, 19, 15, 23, -6, 14, 1, -14, 1, -23, -6);
  g3Blob('#ffd35e', -19.5, -3, -16, 11, 16, 11, 19.5, -3, 13, 3, -13, 3, -19.5, -3);
  ell(0, -1, 11.5, 8.5, '#a86a10');
  ell(0, -1.6, 9.5, 6.8, '#ffe27a');
  ell(-3.6, -3.8, 3.4, 2, '#fff8d0', -0.5);
  g.restore();
};
// 一团团圆凑成的云：先铺深色当轮廓
const g0Puffs = (list: number[][], rim: string, shade: string, main: string) => {
  for (const [c, dy, d] of [
    [rim, 0, 1.6],
    [shade, 0, 0],
    [main, -2, -1],
  ] as [string, number, number][])
    for (const [x, y, r] of list) circ(x, y + dy, r + d, c);
};

// ---------- 菩萨：白衣头纱、莲花座、净瓶杨柳 ----------
const g0Petal = (x: number, y: number, w: number, h: number, rot: number, c: string, lt: string) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g3Blob(c, 0, -h, w * 0.5, -h * 0.55, w * 1.2, -h * 0.2, 0, h * 0.35, -w * 1.2, -h * 0.2, -w * 0.5, -h * 0.55, 0, -h);
  g3Blob(
    lt,
    0,
    -h * 0.72,
    w * 0.25,
    -h * 0.45,
    w * 0.65,
    -h * 0.15,
    0,
    h * 0.12,
    -w * 0.65,
    -h * 0.15,
    -w * 0.25,
    -h * 0.45,
    0,
    -h * 0.72,
  );
  g.restore();
};
const g0Leaf = (x: number, y: number, rot: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  ell(0, 5 * k, 2.2 * k, 6 * k, '#3f9a4a');
  line('#a8e08a', 0.9, 0, 1.5 * k, 0, 8.5 * k);
  g.restore();
};
const g0GuanArt = () => {
  // 柔和的圆光
  circ(0, -19, 33, '#f7b83c');
  circ(0, -19, 30.5, '#ffdc7a');
  circ(0, -19, 26, '#ffeeb0');
  // 头纱后片
  g3Blob(
    '#9dbbd8',
    0,
    -46,
    -23,
    -46,
    -23,
    -18,
    -24,
    -4,
    -25,
    8,
    -31,
    18,
    -26,
    24,
    -10,
    18,
    10,
    18,
    26,
    24,
    31,
    18,
    25,
    8,
    24,
    -4,
    23,
    -18,
    23,
    -46,
    0,
    -46,
  );
  g3Blob(
    '#f6fbff',
    0,
    -43.5,
    -20,
    -43.5,
    -20.5,
    -18,
    -21.5,
    -4,
    -22.5,
    8,
    -27.5,
    17,
    -24.5,
    21,
    -10,
    15,
    10,
    15,
    24.5,
    21,
    27.5,
    17,
    22.5,
    8,
    21.5,
    -4,
    20.5,
    -18,
    20,
    -43.5,
    0,
    -43.5,
  );
  // 白衣，盘腿坐
  g3Blob(
    '#9dbbd8',
    -13,
    3,
    -21,
    10,
    -19,
    24,
    -24,
    28,
    -38,
    34,
    -37,
    44,
    -24,
    45,
    -8,
    47,
    8,
    47,
    24,
    45,
    37,
    44,
    38,
    34,
    24,
    28,
    19,
    24,
    21,
    10,
    13,
    3,
  );
  g3Blob(
    '#ffffff',
    -11.5,
    5,
    -18,
    11,
    -16,
    25,
    -22,
    30,
    -34,
    35,
    -34,
    42,
    -22,
    42.5,
    -8,
    44.5,
    8,
    44.5,
    22,
    42.5,
    34,
    42,
    34,
    35,
    22,
    30,
    16,
    25,
    18,
    11,
    11.5,
    5,
  );
  line('#c4d8ea', 1.6, -22, 34, -6, 42, 6, 35);
  line('#c4d8ea', 1.6, 22, 34, 6, 42, -6, 35);
  // 里衣和金领
  poly('#7fc4d8', -7, 4, 7, 4, 0, 19);
  line(GOLD, 2.2, -9, 3, 0, 20, 9, 3);
  // 璎珞
  arc(GOLD, 1.6, 0, -1, 11, 0.55, 2.6);
  for (const [x, y, c] of [
    [-7.5, 7, '#2f9e8f'],
    [0, 10.2, RED],
    [7.5, 7, '#2f9e8f'],
  ] as [number, number, string][]) {
    circ(x, y, 2.4, GOLD);
    circ(x, y, 1.4, c);
  }
  // 后发和脸
  ell(0, -18, 17, 18, '#2a1c2a');
  ell(0, -15, 14.5, 15, '#ffdcc4');
  g3Blob(
    '#2a1c2a',
    -15,
    -14,
    -16,
    -31,
    -6,
    -33,
    0,
    -26,
    6,
    -33,
    16,
    -31,
    15,
    -14,
    11,
    -24,
    4,
    -25,
    0,
    -25,
    -4,
    -25,
    -11,
    -24,
    -15,
    -14,
  );
  // 垂下的鬓发
  for (const f of [-1, 1]) {
    g3Strip([['#2a1c2a', 3.4]], 13 * f, -18, 16 * f, -8, 13 * f, 0, 17 * f, 8);
    circ(14.6 * f, -8, 1.8, GOLD);
  }
  // 头纱前檐：两边垂到肩
  for (const f of [-1, 1]) {
    g3Strip(
      [
        ['#9dbbd8', 8],
        ['#ffffff', 5.6],
      ],
      0,
      -40,
      13 * f,
      -41,
      21 * f,
      -28,
      19 * f,
      -12,
      18 * f,
      0,
      19 * f,
      8,
      24 * f,
      15,
    );
  }
  // 宝冠
  poly('#a86a10', -10, -33, -11.5, -42, -5.5, -38.5, 0, -47, 5.5, -38.5, 11.5, -42, 10, -33);
  poly('#ffd35e', -8.5, -34, -9.5, -39.5, -4.8, -36.5, 0, -44, 4.8, -36.5, 9.5, -39.5, 8.5, -34);
  circ(0, -37.5, 2.6, RED);
  circ(-0.8, -38.3, 0.8, '#ffc0c0');
  // 慈眉善目：眼帘低垂
  arc('#4a2a2a', 1.3, -6.2, -13.6, 5.2, 4.15, 5.3);
  arc('#4a2a2a', 1.3, 6.2, -13.6, 5.2, 4.12, 5.27);
  arc(INK, 1.9, -5.8, -15.4, 3.4, 0.55, 2.6);
  arc(INK, 1.9, 5.8, -15.4, 3.4, 0.55, 2.6);
  circ(0, -21.8, 1.7, RED);
  g3Blush(-9, -7.5, 3.6);
  g3Blush(9, -7.5, 3.6);
  circ(0.2, -8.6, 0.9, '#eca98a');
  g0Mouth(0, -7.6, 3.2);
  // 宽袖
  for (const f of [-1, 1]) {
    g.save();
    g.scale(f, 1);
    g3Blob('#9dbbd8', 8, 4, 22, 6, 30, 20, 34, 34, 26, 38, 14, 36, 4, 28, 8, 24, 10, 14, 8, 4);
    g3Blob('#eef6fd', 10, 6.5, 21, 9, 27.5, 21, 31, 32.5, 25, 35.5, 15, 34, 7, 28, 10, 24, 12, 14, 10, 6.5);
    line(GOLD, 2, 31, 33, 25, 35.6, 15, 34);
    g.restore();
  }
  // 净瓶（左手托着，插一小枝柳）
  line('#3f9a4a', 1.6, -15, 6, -18, -3, -25, -4);
  g0Leaf(-25, -4, 0.5, 0.85);
  g0Leaf(-19.5, -3, -0.2, 0.75);
  g3Blob('#5a92b8', -18, 4, -18, 10, -26, 14, -25, 21, -24, 30, -6, 30, -5, 21, -4, 14, -12, 10, -12, 4);
  g3Blob('#d8f4fa', -16.6, 5, -16.6, 11, -24, 15, -23, 21, -22, 28, -8, 28, -7, 21, -6, 15, -13.4, 11, -13.4, 5);
  rect(GOLD, -19.5, 3, 9, 3, 1.4);
  line('#5a92b8', 1.8, -22, 21, -18, 18.6, -15, 22, -12, 18.6, -8, 21);
  ell(-19.5, 17, 2, 3.4, '#fff', 0.5);
  // 杨柳枝（右手拈着）
  g3Strip(
    [
      ['#2f7a3a', 2.8],
      ['#7ec46a', 1.2],
    ],
    13,
    21,
    18,
    4,
    24,
    -14,
    36,
    -8,
  );
  g0Leaf(21.5, -3, -0.35);
  g0Leaf(27, -9, 0.12);
  g0Leaf(33, -9.5, -0.2);
  g0Leaf(37, -7.5, -0.6, 0.9);
  g0Leaf(24, -6, -0.9, 0.8);
  circ(-15, 28, 4.8, '#ffdcc4');
  circ(14, 22, 4.8, '#ffdcc4');
  // 莲花座
  for (const [x, rot] of [
    [-32, -0.75],
    [-18, -0.4],
    [0, 0],
    [18, 0.4],
    [32, 0.75],
  ])
    g0Petal(x, 47, 8, 13, rot, '#e8698e', '#ffb6c8');
  for (const [x, rot] of [
    [-25, -0.55],
    [-9, -0.18],
    [9, 0.18],
    [25, 0.55],
  ])
    g0Petal(x, 52, 9, 12, rot, '#f07fa0', '#ffd0dc');
  line('#2f9e8f', 4, -24, 54, -8, 56, 8, 56, 24, 54);
  line('#ffd35e', 1.4, -22, 53.6, -8, 55.4, 8, 55.4, 22, 53.6);
};

// ---------- 钟馗：虬髯、红官袍、软翅黑帽、宝剑，手里拎只小鬼 ----------
const g0Imp = () => {
  // 原点在小鬼脑袋正中
  for (const f of [-1, 1]) {
    line('#5a9a6a', 3, 3 * f, 14, 6 * f, 21);
    line('#5a9a6a', 2.8, 4 * f, 9, 11 * f, 14);
  }
  ell(0, 10, 6.4, 7, '#7ec48a');
  poly('#f2a23a', -7, 11, 7, 11, 8, 17, 3, 15, 0, 18, -3, 15, -8, 17);
  for (const f of [-1, 1]) {
    poly('#7ec48a', 7 * f, -3, 15 * f, -7, 9 * f, 4);
    poly('#fff0c8', 3 * f, -8, 6.5 * f, -15, 8 * f, -6);
  }
  circ(0, 0, 9.6, '#7ec48a');
  // 知道错了的小表情
  line(INK, 1.7, -6.4, -3, -3.2, -1.2, -6.4, 0.6);
  line(INK, 1.7, 6.4, -3, 3.2, -1.2, 6.4, 0.6);
  g3Blush(-6, 3.2, 2.6);
  g3Blush(6, 3.2, 2.6);
  arc('#2a5a3a', 1.6, 0, 6.4, 2.6, 3.6, 5.82);
  ell(7.6, -6.4, 1.6, 2.6, '#bfeaf5', 0.5);
};
const g0ZhongArt = () => {
  // 宝剑：斜举在右上
  g.save();
  g.translate(30, 8);
  g.rotate(0.36);
  poly('#6a7a90', -5.4, -2, -5.4, -48, 0, -58, 5.4, -48, 5.4, -2);
  poly('#e8f0f8', -3.8, -2, -3.8, -47, 0, -55, 3.8, -47, 3.8, -2);
  poly('#b8c8da', 0, -2, 0, -55, 3.8, -47, 3.8, -2);
  for (const y of [-14, -24, -34]) circ(0, y, 1.3, GOLD);
  rect('#a86a10', -10, -3, 20, 6, 3);
  rect('#ffd35e', -8.4, -2, 16.8, 3.6, 1.8);
  rect('#8a1a1a', -3, 3, 6, 13, 2);
  circ(0, 18, 3.6, GOLD);
  g3Strip([[RED, 3]], 0, 20, 6, 26, 2, 32, 8, 38);
  g3Strip([[RED, 2]], 0, 20, -1, 28, 4, 30, 2, 36);
  g.restore();
  g3Robe('#96141f', '#d9303a', GOLD);
  // 胸前圆补子：一只红蝙蝠（福）
  circ(0, 33, 8, GOLD);
  circ(0, 33, 6.4, '#fff3da');
  poly(
    RED,
    0,
    30,
    2,
    31.5,
    6,
    29.5,
    5.4,
    34,
    3,
    33.5,
    1.6,
    36,
    0,
    35,
    -1.6,
    36,
    -3,
    33.5,
    -5.4,
    34,
    -6,
    29.5,
    -2,
    31.5,
  );
  // 帽翅：平平伸出去的两片，圆头
  for (const f of [-1, 1]) {
    line('#1c1620', 3.6, 14 * f, -31, 26 * f, -33);
    ell(34 * f, -34, 12, 6.4, '#1c1620', -0.16 * f);
    ell(34 * f, -34, 8.4, 3.6, '#4a3e58', -0.16 * f);
    arc(GOLD, 1.2, 34 * f, -34, 2.6, 0, TAU);
  }
  // 脸
  for (const f of [-1, 1]) circ(16 * f, -13, 4.6, '#eea06e');
  circ(0, -15, 17, '#f4ac78');
  // 虬髯：两鬓炸开一圈，下巴一大把
  for (const f of [-1, 1]) {
    g.save();
    g.scale(f, 1);
    poly('#2a1c1a', 12, -17, 27, -18, 20, -12, 30, -7, 21, -5, 29, 2, 20, 3, 26, 11, 15, 10, 10, -4);
    g.restore();
  }
  g3Blob(
    '#2a1c1a',
    -16,
    -10,
    -23,
    0,
    -22,
    10,
    -20,
    18,
    -14,
    13,
    -11,
    16,
    -9,
    24,
    -5,
    19,
    -2,
    23,
    0,
    28,
    2,
    23,
    5,
    19,
    9,
    24,
    11,
    16,
    14,
    13,
    20,
    18,
    22,
    10,
    23,
    0,
    16,
    -10,
    8,
    -4,
    -8,
    -4,
    -16,
    -10,
  );
  for (const x of [-12, -5, 5, 12]) g3Strip([['#5a4650', 1.5]], x * 0.7, 2, x, 8, x * 1.1, 11, x * 0.95, 15);
  // 咧嘴大笑露白牙
  ell(0, -1.5, 6.6, 4.6, '#8a2a30');
  rect('#fff', -5, -5.4, 10, 3, 1.4);
  ell(0, 1.2, 3.4, 1.6, '#ff8a80');
  // 八字胡
  for (const f of [-1, 1])
    g3Blob('#2a1c1a', 0, -8, 5 * f, -11, 12 * f, -8, 19 * f, -10, 17 * f, -3, 9 * f, -2, 1 * f, -5);
  ell(0, -10.6, 4.6, 3.8, '#ee9a68');
  circ(-1.5, -11.8, 1.3, '#ffd2aa');
  // 怒目圆睁，亮晶晶的就不凶了
  for (const f of [-1, 1]) {
    circ(7.4 * f, -18, 5.8, INK);
    circ(7.4 * f, -18, 4.8, '#fff');
    g3Eye(6.8 * f, -17.6, 3.4);
    g3Blob(
      '#2a1c1a',
      1.6 * f,
      -23,
      5 * f,
      -29,
      12 * f,
      -31,
      19 * f,
      -31,
      16 * f,
      -27.5,
      18 * f,
      -24,
      10 * f,
      -26,
      6 * f,
      -23.5,
      1.6 * f,
      -23,
    );
    g3Blush(13.5 * f, -11.5, 3.6);
  }
  // 黑官帽
  g3Blob(
    '#1c1620',
    -17,
    -26,
    -18,
    -38,
    -12,
    -38,
    -11,
    -38,
    -11,
    -51,
    11,
    -51,
    11,
    -38,
    12,
    -38,
    18,
    -38,
    17,
    -26,
    7,
    -30,
    -7,
    -30,
    -17,
    -26,
  );
  line(GOLD, 3, -16, -28.5, -6, -31.5, 6, -31.5, 16, -28.5);
  rect('#4a3e58', -7, -46, 14, 3, 1.5);
  circ(0, -36, 4.6, GOLD);
  circ(0, -36, 2.6, RED);
  // 帽边簪一朵红花
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    circ(-14 + Math.cos(a) * 3.8, -35 + Math.sin(a) * 3.8, 3.2, '#ff5a6e');
  }
  circ(-14, -35, 2.4, '#ffd35e');
  // 握剑的手
  line('#d9303a', 11, 14, 11, 27, 13);
  line('#fff3da', 11.4, 24, 12.6, 25.6, 12.9);
  circ(30, 11, 5.6, G0_SKIN);
  line('#c9854e', 1.3, 27, 9.4, 33, 10.6);
  // 拎着小鬼后领
  line('#d9303a', 11, -13, 11, -28, 8);
  line('#fff3da', 11.4, -26, 8.4, -28, 8);
  g.save();
  g.translate(-37, 19);
  g.rotate(0.14);
  g0Imp();
  g.restore();
  circ(-33, 8, 5.6, G0_SKIN);
};

// ---------- 祖宗：太爷爷太奶奶并排坐着 ----------
const g0ZuArt = () => {
  // 木头长椅：云头靠背
  for (const [c, d] of [
    ['#6a3418', 0],
    ['#a8602c', 2.6],
  ] as [string, number][]) {
    g3Blob(
      c,
      -44 + d,
      34,
      -44 + d,
      -4 + d,
      -36,
      -12 + d,
      -26,
      -4 + d,
      -18,
      -20 + d,
      18,
      -20 + d,
      26,
      -4 + d,
      36,
      -12 + d,
      44 - d,
      -4 + d,
      44 - d,
      34,
    );
  }
  swirl('#ffd35e', 1.8, -36, 0, 5);
  swirl('#ffd35e', 1.8, 36, 0, 5, -1);
  circ(0, -10, 4, GOLD);
  rect('#6a3418', -48, 30, 96, 10, 4);
  rect('#c8843c', -46, 31, 92, 4, 2);
  for (const x of [-42, 42]) rect('#6a3418', x - 4, 38, 8, 14, 2);
  // 太爷爷：藏青长衫、枣红马褂、瓜皮帽、白胡子
  g.save();
  g.translate(-22, 0);
  ell(-9, 47, 8.4, 4.6, '#2a1c1a');
  ell(8, 47, 8.4, 4.6, '#2a1c1a');
  g3Blob('#1f3a6a', -12, 4, -20, 16, -22, 34, -20, 46, -8, 47, 8, 47, 20, 46, 22, 34, 20, 16, 12, 4);
  g3Blob('#2f559a', -10, 6, -17, 18, -18, 32, -16, 43, -6, 44, 6, 44, 16, 43, 18, 32, 17, 18, 10, 6);
  g3Blob('#8a2430', -12, 4, -19, 10, -19, 20, -18, 27, -6, 29, 6, 29, 18, 27, 19, 20, 19, 10, 12, 4);
  line('#f7cf6a', 1.2, 0, 7, 0, 27);
  for (const y of [11, 18, 25]) {
    line('#ffd35e', 2, -4, y, 4, y);
    circ(0, y, 1.7, '#fff0a8');
  }
  for (const x of [-11, 11]) {
    arc(GOLD, 1.1, x, 18, 4, 0, TAU);
    circ(x, 18, 1.3, GOLD);
  }
  for (const f of [-1, 1]) circ(14.5 * f, -13, 4, '#f7c09a');
  circ(0, -15, 15, G0_SKIN);
  for (const f of [-1, 1]) {
    circ(13 * f, -18, 4, '#fff');
    circ(14 * f, -13.5, 2.8, '#fff');
  }
  // 瓜皮帽
  g3Blob('#1c1620', -15, -23, -15, -38, -7, -39, 0, -39, 7, -39, 15, -38, 15, -23, 6, -27, -6, -27, -15, -23);
  line('#4a3e58', 1.2, -6, -36, -8, -28);
  line('#4a3e58', 1.2, 6, -36, 8, -28);
  line('#8a2430', 4.6, -14.5, -24.5, -6, -27.5, 6, -27.5, 14.5, -24.5);
  circ(0, -40, 3.8, RED);
  circ(-1.1, -41.1, 1.1, '#ffb0b0');
  rect('#4ad0b0', -3, -29.5, 6, 4.4, 1.6);
  // 长寿白眉、笑眼
  g3Smile(-6, -15.5, 3.2);
  g3Smile(6, -15.5, 3.2);
  for (const f of [-1, 1]) {
    g3Strip(
      [
        ['#cfc8bc', 4.6],
        ['#fff', 3],
      ],
      3 * f,
      -19.5,
      7 * f,
      -23,
      12 * f,
      -21,
      14.5 * f,
      -14,
    );
    g3Blush(9.6 * f, -9, 3.6);
  }
  g3Blob('#cfc8bc', -11, -7, -12, 3, -5, 8, 0, 15, 5, 8, 12, 3, 11, -7);
  g3Blob('#fff', -9.5, -7, -10, 1.5, -4, 6, 0, 12, 4, 6, 10, 1.5, 9.5, -7);
  circ(0, -9.6, 2.8, '#f2a882');
  g3Blob('#fff', 0, -7, -4, -10, -8, -7, -13, -6, -8, -1, -4, -2, 0, -4.6, 4, -2, 8, -1, 13, -6, 8, -7, 4, -10, 0, -7);
  ell(0, -2.4, 2.6, 1.8, '#a83a34');
  // 两手捧一盏热茶
  line('#8a2430', 9, -13, 12, -14, 23, -7, 25);
  line('#8a2430', 9, 13, 12, 14, 23, 7, 25);
  ell(0, 28, 10.5, 2.8, '#c8d8e8');
  g3Blob('#f6fbff', -7.5, 19, -7, 30, 7, 30, 7.5, 19);
  ell(0, 19, 7.5, 2.2, '#c8d8e8');
  ell(0, 19.2, 5.6, 1.3, '#c8902e');
  line('#2f72c8', 1.4, -6, 23, -2, 25, 2, 22.6, 6, 24);
  circ(-8.6, 24.5, 4.2, G0_SKIN);
  circ(8.6, 24.5, 4.2, G0_SKIN);
  g.restore();
  // 太奶奶：绛红大襟袄、深青裙、花白发髻、翠玉抹额
  g.save();
  g.translate(22, 0);
  ell(-8, 47, 7, 4.2, '#8a1a2a');
  ell(8, 47, 7, 4.2, '#8a1a2a');
  g3Blob('#1f5a50', -13, 22, -19, 32, -21, 40, -21, 46, -8, 48, 8, 48, 21, 46, 21, 40, 19, 32, 13, 22);
  for (const x of [-12, 0, 12]) line('#2f7a6a', 1.6, x * 0.8, 33, x, 44);
  line(GOLD, 2, -20, 43.6, -8, 45.6, 8, 45.6, 20, 43.6);
  g3Blob('#96203a', -12, 4, -19, 10, -20, 22, -21, 31, -7, 33, 7, 33, 21, 31, 20, 22, 19, 10, 12, 4);
  g3Blob('#c8344e', -10, 6, -16, 12, -17, 20, -18, 28, -6, 30, 6, 30, 18, 28, 17, 20, 16, 12, 10, 6);
  line(GOLD, 2.4, -6, 5, 3, 13, 13, 14);
  for (const [x, y] of [
    [3, 13],
    [9.6, 14.4],
  ])
    circ(x, y, 2, '#fff0a8');
  for (const [x, y] of [
    [-10, 16],
    [8, 24],
  ])
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      circ(x + Math.cos(a) * 2.8, y + Math.sin(a) * 2.8, 1.7, '#ffb0c0');
    }
  // 发髻和簪子
  circ(8, -33, 8.6, '#d9d6cf');
  swirl('#b8b4ac', 1.4, 8, -34, 5.6);
  line(GOLD, 2.4, 2, -40, 18, -31);
  circ(18.6, -30.6, 2.8, RED);
  circ(0, -17, 17, '#d9d6cf');
  for (const f of [-1, 1]) circ(14 * f, -12, 4, '#f7c09a');
  circ(0, -14, 14.4, G0_SKIN);
  g3Blob(
    '#e8e6e0',
    -15,
    -15,
    -16,
    -30,
    -6,
    -32,
    0,
    -28,
    6,
    -32,
    16,
    -30,
    15,
    -15,
    10,
    -23,
    5,
    -23,
    0,
    -23,
    -5,
    -23,
    -10,
    -23,
    -15,
    -15,
  );
  g3Blob('#7a1a30', -14.6, -23, -7, -28, 7, -28, 14.6, -23, 13, -20, 6, -24, -6, -24, -13, -20);
  ell(0, -25.6, 3.4, 2.6, '#4ad0b0');
  circ(-1, -26.4, 0.9, '#d8fff0');
  for (const f of [-1, 1]) {
    circ(15 * f, -7.4, 2, '#4ad0b0');
    line('#b8948a', 1.1, 10.4 * f, -14.6, 13 * f, -16.4);
  }
  g3Smile(-5.8, -14.6, 3.2);
  g3Smile(5.8, -14.6, 3.2);
  g3Blush(-9, -8, 3.8);
  g3Blush(9, -8, 3.8);
  circ(0, -9.6, 1.4, '#eca98a');
  g3Blob('#a83a34', -4, -6.6, -2, -5.6, 2, -5.6, 4, -6.6, 3, -1.6, -3, -1.6, -4, -6.6);
  // 手里递出一个压岁红包
  line('#c8344e', 9, -13, 12, -15, 22, -8, 23);
  line('#c8344e', 9, 13, 12, 15, 22, 8, 23);
  g.save();
  g.translate(0, 22);
  g.rotate(-0.12);
  rect('#a81a24', -8, -10, 16, 21, 2);
  rect('#e8343c', -6.6, -8.6, 13.2, 18.2, 1.4);
  poly('#a81a24', -6.6, -8.6, 6.6, -8.6, 0, -2);
  circ(0, 1.4, 4, GOLD);
  rect('#a81a24', -1.3, 0.1, 2.6, 2.6, 0.4);
  g.restore();
  circ(-9, 25, 4.2, G0_SKIN);
  circ(9, 22, 4.2, G0_SKIN);
  g.restore();
};

// ---------- 妈祖：冕冠垂珠、红袍金纹、手持如意、脚下海浪 ----------
// 年画浪花：一排往右卷的浪头，从 x0 起 n 个，每个宽 w 高 h，下面填到 bottom
const g0Wave = (c: string, foam: string, x0: number, y: number, n: number, w: number, h: number, bottom: number) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x0, bottom);
  g.lineTo(x0, y);
  for (let i = 0, x = x0; i < n; i++, x += w) {
    g.bezierCurveTo(x + w * 0.2, y - h * 0.3, x + w * 0.35, y - h, x + w * 0.7, y - h);
    g.bezierCurveTo(x + w * 1.02, y - h, x + w * 1.02, y - h * 0.35, x + w * 0.74, y - h * 0.4);
    g.quadraticCurveTo(x + w * 0.76, y - h * 0.05, x + w, y);
  }
  g.lineTo(x0 + n * w, bottom);
  g.closePath();
  g.fill();
  g.strokeStyle = foam;
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (let i = 0, x = x0; i < n; i++, x += w) {
    g.beginPath();
    g.moveTo(x + w * 0.16, y - h * 0.24);
    g.bezierCurveTo(x + w * 0.3, y - h * 0.66, x + w * 0.46, y - h * 0.86, x + w * 0.72, y - h * 0.84);
    g.bezierCurveTo(x + w * 0.9, y - h * 0.82, x + w * 0.9, y - h * 0.54, x + w * 0.76, y - h * 0.56);
    g.stroke();
  }
};
const g0MaArt = () => {
  g.translate(0, -5);
  // 冠后的红飘带
  for (const f of [-1, 1])
    g3Strip(
      [
        ['#a81a24', 5.4],
        ['#f0555a', 2.8],
      ],
      14 * f,
      -35,
      32 * f,
      -30,
      22 * f,
      -12,
      34 * f,
      -2,
      40 * f,
      4,
      40 * f,
      -6,
      36 * f,
      -5,
    );
  ell(0, -16, 19, 20, '#2a1c2a');
  g3Robe('#96141f', '#d9303a', GOLD);
  // 云肩和金纹
  g3Blob('#a86a10', -18, 7, -20, 16, -12, 17, -8, 13, -6, 20, 6, 20, 8, 13, 12, 17, 20, 16, 18, 7, 8, 2, -8, 2, -18, 7);
  g3Blob(
    '#ffd35e',
    -15.6,
    8,
    -17,
    13.6,
    -11,
    14,
    -7,
    10,
    -5,
    17,
    5,
    17,
    7,
    10,
    11,
    14,
    17,
    13.6,
    15.6,
    8,
    7,
    4,
    -7,
    4,
    -15.6,
    8,
  );
  for (const x of [-11, 0, 11]) circ(x, x ? 10.6 : 13, 1.8, x ? '#2f9e8f' : RED);
  swirl(GOLD, 1.6, -12, 36, 4.6);
  swirl(GOLD, 1.6, 12, 36, 4.6, -1);
  // 脸
  ell(0, -13, 14.6, 14.6, '#ffdcc4');
  g3Blob(
    '#2a1c2a',
    -15,
    -12,
    -17,
    -30,
    -6,
    -30,
    0,
    -30,
    6,
    -30,
    17,
    -30,
    15,
    -12,
    12,
    -21,
    5,
    -23,
    0,
    -21,
    -5,
    -23,
    -12,
    -21,
    -15,
    -12,
  );
  for (const f of [-1, 1]) {
    g3Eye(6 * f, -12.4, 3);
    line(INK, 1.3, 8.8 * f, -14.4, 11 * f, -15.8);
    arc('#4a2a2a', 1.3, 6 * f, -12.4, 6, 4.2, 5.22);
    g3Blush(9.4 * f, -6.6, 3.6);
  }
  poly(RED, 0, -22, 1.8, -19, 0, -16.4, -1.8, -19);
  circ(0, -7.6, 0.9, '#eca98a');
  g0Mouth(0, -6, 3);
  // 冕冠：金冠座、红顶、平板、两侧垂珠
  g3Blob('#a86a10', -16, -24, -17, -38, -8, -40, 0, -40, 8, -40, 17, -38, 16, -24, 8, -28, -8, -28, -16, -24);
  g3Blob(
    '#ffd35e',
    -13.8,
    -26.6,
    -14,
    -36,
    -7,
    -37.6,
    0,
    -37.6,
    7,
    -37.6,
    14,
    -36,
    13.8,
    -26.6,
    7,
    -30,
    -7,
    -30,
    -13.8,
    -26.6,
  );
  circ(0, -33, 4.2, RED);
  circ(-1.3, -34.3, 1.2, '#ffc0c0');
  for (const f of [-1, 1]) circ(8.6 * f, -32.4, 2.2, '#2f9e8f');
  rect('#a86a10', -6, -45, 12, 7, 1.5);
  rect('#2a1420', -27, -50, 54, 8, 2.4);
  rect('#c9252d', -25, -49, 50, 4, 1.4);
  line(GOLD, 1.8, -26, -43, 26, -43);
  circ(0, -52, 3.4, GOLD);
  for (const [x, n] of [
    [-24, 5],
    [-18.5, 4],
    [18.5, 4],
    [24, 5],
  ]) {
    line('#c8860e', 1, x, -42, x, -42 + n * 5);
    for (let i = 1; i <= n; i++) circ(x, -42 + i * 5, 2.2, [GOLD, '#ff5a5e', '#fff8e0'][i % 3]);
  }
  // 冠前短珠帘，不挡眼睛
  for (const x of [-10, -5, 0, 5, 10]) {
    circ(x, -25.4 - (x ? 0 : 0.6), 1.7, '#fff8e0');
    circ(x, -25.4 - (x ? 0 : 0.6), 0.6, '#e8b04a');
  }
  // 宽袖
  for (const f of [-1, 1]) {
    g.save();
    g.scale(f, 1);
    g3Blob('#a81a24', 12, 9, 26, 9, 33, 19, 32, 31, 24, 36, 14, 33, 6, 24, 8, 18, 10, 14, 12, 9);
    line('#ffd35e', 3, 31, 29, 24, 33, 15, 31);
    swirl(GOLD, 1.4, 24, 22, 4);
    g.restore();
  }
  // 翠玉如意
  g3Strip(
    [
      ['#a86a10', 7.4],
      ['#5fd0a8', 4.6],
    ],
    -14,
    31,
    -4,
    16,
    4,
    32,
    15,
    12,
  );
  for (const [c, d] of [
    ['#a86a10', 1.5],
    ['#7fe0bc', 0],
  ] as [string, number][])
    for (const [x, y, r] of [
      [13, 9, 5.6],
      [20, 8, 5],
      [18, 14, 4.8],
    ])
      circ(x, y, r + d, c);
  circ(17, 10, 2.6, RED);
  circ(16.2, 9.2, 0.9, '#ffc0c0');
  circ(-15, 32, 2.8, GOLD);
  line(RED, 2, -15, 33, -17, 41);
  circ(-7, 25, 4.6, '#ffdcc4');
  circ(8, 22, 4.6, '#ffdcc4');
  // 脚下海浪
  g0Wave('#1f5f9e', '#bfe6ff', -42, 51, 4, 21, 13, 62);
  g0Wave('#2f82c8', '#d8f2ff', -36, 57, 4, 18, 11, 64);
  g0Wave('#56b4e0', '#f4fcff', -44, 64, 5, 17.6, 10, 67);
  for (const [x, y, r] of [
    [-42, 44, 2.4],
    [43, 43, 2],
    [-37, 37, 1.4],
  ])
    circ(x, y, r, '#8fd6f0');
};

// ---------- 老天：云朵胡子的老天爷，坐在云上，日月在两边，挤一只眼 ----------
const g0TianArt = () => {
  // 太阳
  g.save();
  g.translate(-41, -33);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    poly(
      '#f58a1e',
      Math.cos(a - 0.22) * 10,
      Math.sin(a - 0.22) * 10,
      Math.cos(a) * 17,
      Math.sin(a) * 17,
      Math.cos(a + 0.22) * 10,
      Math.sin(a + 0.22) * 10,
    );
  }
  circ(0, 0, 11.4, '#f58a1e');
  circ(0, 0, 9.6, '#ffc83e');
  g3Smile(-3.6, -1.6, 2.2, INK, 1.4);
  g3Smile(3.6, -1.6, 2.2, INK, 1.4);
  g3Blush(-5.4, 2, 2.2);
  g3Blush(5.4, 2, 2.2);
  g0Mouth(0, 1.6, 2.2);
  g.restore();
  // 月牙
  g3Blob('#c8a02e', 40, -49, 60, -45, 60, -19, 38, -18, 34, -18, 30, -20, 29, -22, 49, -24, 50, -42, 40, -49);
  g3Blob(
    '#fff0a8',
    43,
    -45.6,
    56.6,
    -40,
    56,
    -22,
    39,
    -21,
    36,
    -21,
    34,
    -21.6,
    33,
    -22.4,
    52,
    -25,
    51.6,
    -39,
    43,
    -45.6,
  );
  arc(INK, 1.4, 49.6, -31.6, 2.4, 0.5, 2.6);
  g3Blush(49, -26, 2);
  for (const [x, y] of [
    [34, -40],
    [-26, -48],
  ]) {
    line('#fff0a8', 1.8, x - 3.4, y, x + 3.4, y);
    line('#fff0a8', 1.8, x, y - 3.4, x, y + 3.4);
  }
  // 天青色袍子
  g3Blob('#2a6aa8', -15, 2, -24, 12, -30, 30, -30, 40, -10, 44, 10, 44, 30, 40, 30, 30, 24, 12, 15, 2);
  g3Blob('#56a8e0', -12, 4, -19, 14, -25, 28, -25, 38, -8, 40, 8, 40, 25, 38, 25, 28, 19, 14, 12, 4);
  line(GOLD, 3, -12, 5, 0, 22, 12, 5);
  // 白发和耳朵
  for (const f of [-1, 1]) {
    for (const [x, y, r] of [
      [17, -22, 7],
      [20, -13, 6.4],
      [18, -4, 6],
    ]) {
      circ(x * f, y, r + 1.2, '#b8cce0');
      circ(x * f, y, r, '#fbfdff');
    }
  }
  circ(0, -19, 17, '#ffd2aa');
  ell(-7, -31, 4, 2.4, '#ffe8d2', -0.4);
  // 小金冠配红珠
  poly('#a86a10', -10, -34, -12, -44, -5, -40, 0, -49, 5, -40, 12, -44, 10, -34);
  poly('#ffd35e', -8.4, -35.4, -9.6, -41, -4.4, -38, 0, -45.6, 4.4, -38, 9.6, -41, 8.4, -35.4);
  rect('#c9252d', -10.5, -36, 21, 4, 1.6);
  circ(0, -40, 2.4, RED);
  // 一只眼睁着，一只眼调皮地挤起来
  g3Eye(-7, -18, 3.8);
  arc(INK, 2.4, 7.4, -15.6, 4.2, 3.6, 5.82);
  line(INK, 1.4, 11, -18.4, 13.4, -20);
  for (const f of [-1, 1]) {
    g3Blob('#b8cce0', 1.6 * f, -24, 4 * f, -32, 14 * f, -33, 21 * f, -24, 15 * f, -27, 9 * f, -27, 1.6 * f, -24);
    g3Blob('#fff', 2.6 * f, -25, 5 * f, -30.6, 13 * f, -31.4, 19 * f, -25.6, 14 * f, -28, 8 * f, -28, 2.6 * f, -25);
    g3Blush(12 * f, -10.6, 4.2);
  }
  // 云朵大胡子
  g0Puffs(
    [
      [-13, -1, 7.4],
      [13, -1, 7.4],
      [-9, 8, 8],
      [9, 8, 8],
      [0, 4, 9],
      [0, 15, 8.6],
      [-16, 7, 5],
      [16, 7, 5],
      [3, 23, 5],
    ],
    '#98b4d0',
    '#dbe8f6',
    '#ffffff',
  );
  swirl('#b8cce0', 1.5, -9, 8, 4.6);
  swirl('#b8cce0', 1.5, 9, 8, 4.6, -1);
  swirl('#b8cce0', 1.5, 1, 17, 4);
  circ(0, -9.4, 4, '#f2a882');
  circ(-1.2, -10.6, 1.2, '#ffd9c2');
  for (const f of [-1, 1]) g3Blob('#fff', 0, -6, 4 * f, -10, 10 * f, -6, 17 * f, -10, 17 * f, -3, 8 * f, 1, 0, -3);
  // 歪嘴笑，吐一点舌头
  g3Blob('#8a2a30', -5, -2.6, -2, -1.6, 2, -1.6, 6, -3.6, 5, 4.4, -3, 4.6, -5, -2.6);
  ell(1.6, 2.4, 2.8, 2.6, '#ff8a80');
  // 左手扶膝，右手比个“耶”
  line('#2a6aa8', 11, -17, 12, -27, 27);
  line('#56a8e0', 8, -17, 12, -27, 27);
  circ(-28, 29, 5.4, G0_SKIN);
  line('#2a6aa8', 11, 17, 13, 29, 20, 34, 10);
  line('#56a8e0', 8, 17, 13, 29, 20, 34, 10);
  line('#e8a878', 5.4, 34, 6, 31, -4);
  line('#e8a878', 5.4, 36, 6, 41, -3);
  line(G0_SKIN, 3.8, 34, 6, 31, -4);
  line(G0_SKIN, 3.8, 36, 6, 41, -3);
  circ(35, 9, 5.6, G0_SKIN);
  // 坐着的祥云
  g0Puffs(
    [
      [-37, 45, 9],
      [-24, 39, 12],
      [-7, 43, 13],
      [11, 42, 14],
      [28, 39, 11],
      [40, 45, 8],
      [-15, 49, 9],
      [21, 49, 9],
    ],
    '#5a92c0',
    '#bfe0f4',
    '#f6fcff',
  );
  swirl('#6cb4e0', 1.8, -23, 41, 7);
  swirl('#6cb4e0', 1.8, 27, 41, 6.4, -1);
  swirl('#6cb4e0', 1.6, 2, 46, 5.4);
};

// ---------- 财神：黑帽红袍，抱着大元宝笑得最开 ----------
const g0CaiArt = () => {
  // 帽翅：两头各挂一枚铜钱
  for (const f of [-1, 1]) {
    line('#1c1620', 4.4, 13 * f, -32, 30 * f, -35);
    circ(36 * f, -36, 10, '#a86a10');
    circ(36 * f, -36, 8.4, '#ffd35e');
    arc('#fff3b0', 1.3, 36 * f, -36, 6.2, 2.6, 4.6);
    rect('#a86a10', 36 * f - 3, -39, 6, 6, 1);
    rect('#7a2a10', 36 * f - 1.8, -37.8, 3.6, 3.6, 0.6);
  }
  // 比别的神仙胖一圈
  g.save();
  g.scale(1.18, 1);
  g3Robe('#96141f', '#d9303a', GOLD);
  g.restore();
  for (const f of [-1, 1]) {
    swirl(GOLD, 1.6, 21 * f, 35, 4.6, f);
    circ(17 * f, -13, 4.6, '#f7c09a');
  }
  ell(0, -15, 18.6, 17, G0_SKIN);
  // 笑眯眼、浓眉
  g3Smile(-7.4, -18.6, 4, INK, 2.3);
  g3Smile(7.4, -18.6, 4, INK, 2.3);
  for (const f of [-1, 1]) {
    g3Strip([['#2a1c1a', 3]], 3.6 * f, -23, 8 * f, -26.6, 12 * f, -26, 15 * f, -22);
    g3Blush(12.6 * f, -10.6, 4.6);
    // 鬓须
    g3Blob('#2a1c1a', 16 * f, -18, 22 * f, -10, 19 * f, -5, 23 * f, -2, 16 * f, 2, 12 * f, -1, 15 * f, -8);
  }
  // 下巴短须
  g3Blob(
    '#2a1c1a',
    -15,
    -6,
    -18,
    6,
    -9,
    5,
    -6,
    13,
    -3,
    10,
    -1,
    13,
    0,
    16,
    1,
    13,
    3,
    10,
    6,
    13,
    9,
    5,
    18,
    6,
    15,
    -6,
    6,
    2,
    -6,
    2,
    -15,
    -6,
  );
  // 张嘴大笑
  g3Blob('#8a2a30', -8.6, -8, -3, -6.4, 3, -6.4, 8.6, -8, 8, 4.6, -8, 4.6, -8.6, -8);
  ell(0, -0.8, 4.4, 2.4, '#ff8a80');
  for (const f of [-1, 1])
    g3Blob('#2a1c1a', 0, -8.6, 4 * f, -11.6, 10 * f, -7, 17 * f, -11, 15 * f, -4, 8 * f, -4, 0, -7);
  ell(0, -11.6, 4.2, 3.2, '#f2a882');
  circ(-1.3, -12.6, 1.1, '#ffd9c2');
  // 黑纱帽，正中一个小元宝
  g3Blob(
    '#1c1620',
    -18,
    -25,
    -20,
    -39,
    -13,
    -39,
    -12,
    -39,
    -12,
    -52,
    12,
    -52,
    12,
    -39,
    13,
    -39,
    20,
    -39,
    18,
    -25,
    7,
    -30,
    -7,
    -30,
    -18,
    -25,
  );
  line(GOLD, 3.2, -17, -27.6, -6, -31.4, 6, -31.4, 17, -27.6);
  rect('#4a3e58', -7.6, -47, 15.2, 3, 1.5);
  g0Ingot(0, -37.4, 0.52);
  circ(-14, -30, 2, '#5fd0b0');
  circ(14, -30, 2, '#5fd0b0');
  // 抱着大元宝
  for (const f of [-1, 1]) {
    g3Strip(
      [
        ['#96141f', 12],
        ['#e8404a', 9],
      ],
      15 * f,
      9,
      31 * f,
      14,
      32 * f,
      27,
      22 * f,
      26,
    );
  }
  for (const [x, y] of [
    [-8, 12],
    [8, 13],
  ]) {
    circ(x, y, 6.4, '#a86a10');
    circ(x, y, 5, '#ffd35e');
    rect('#a86a10', x - 1.8, y - 1.8, 3.6, 3.6, 0.5);
  }
  g0Ingot(0, 23, 1.18);
  for (const f of [-1, 1]) {
    line('#fff3da', 5, 23 * f, 22, 22 * f, 30);
    circ(20 * f, 26, 5.4, G0_SKIN);
  }
  // 元宝上的闪光、脚边的铜钱
  for (const [x, y, r] of [
    [-20, 13, 4],
    [17, 33, 2.8],
  ]) {
    poly(
      '#fff',
      x,
      y - r * 1.5,
      x + r * 0.35,
      y - r * 0.35,
      x + r * 1.5,
      y,
      x + r * 0.35,
      y + r * 0.35,
      x,
      y + r * 1.5,
      x - r * 0.35,
      y + r * 0.35,
      x - r * 1.5,
      y,
      x - r * 0.35,
      y - r * 0.35,
    );
  }
  for (const [x, y] of [
    [-35, 46],
    [33, 48],
    [42, 41],
  ]) {
    ell(x, y, 7.6, 6, '#a86a10');
    ell(x, y - 0.6, 6, 4.6, '#ffd35e');
    rect('#a86a10', x - 2, y - 2.4, 4, 3.6, 0.5);
  }
};

Object.assign(SP, {
  g0Guan: sprite(100, 120, g0GuanArt),
  g0Zhong: sprite(100, 116, g0ZhongArt),
  g0Zu: sprite(108, 108, g0ZuArt),
  g0Ma: sprite(100, 126, g0MaArt),
  g0Tian: sprite(116, 112, g0TianArt),
  g0Cai: sprite(100, 112, g0CaiArt),
});

// ---------- 亮相 ----------
export const G0_SHOW = 1.6; // 秒

// 亮相里撒的小东西，预先画好
const g0Drop = texOf(14, 22, 3, () => {
  g3Blob('#3a9ac8', 0, -10, 3, -4, 6, 0, 6, 4, 6, 12, -6, 12, -6, 4, -6, 0, -3, -4, 0, -10);
  g3Blob('#d8f6ff', 0, -6, 2, -2, 4, 1, 4, 4, 4, 9, -4, 9, -4, 4, -4, 1, -2, -2, 0, -6);
  circ(-1.6, 4, 1.4, '#fff');
});
const g0Packet = texOf(20, 26, 3, () => {
  rect('#8f1119', -9, -12, 18, 24, 2.4);
  rect('#e8343c', -7.6, -10.6, 15.2, 21.2, 1.6);
  poly('#b81f2a', -7.6, -10.6, 7.6, -10.6, 0, -3);
  circ(0, 0.6, 4.4, GOLD);
  rect('#8f1119', -1.4, -0.8, 2.8, 2.8, 0.4);
});
const g0Gold = texOf(34, 24, 3, () => g0Ingot(0, -1, 0.72));
const g0Coin = texOf(16, 16, 3, () => {
  circ(0, 0, 7.6, '#a86a10');
  circ(0, 0, 6.2, '#ffd35e');
  rect('#a86a10', -2.4, -2.4, 4.8, 4.8, 0.6);
});
const g0Slash = texOf(200, 200, 2, () => {
  for (const [c, r, d] of [
    ['#c9252d', 92, 30],
    ['#ffd35e', 88, 22],
    ['#fffdf0', 85, 13],
  ] as [string, number, number][]) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, r, -2.5, 0.35);
    g.quadraticCurveTo(r - d * 2.2, -r * 0.3, Math.cos(-2.5) * r, Math.sin(-2.5) * r);
    g.closePath();
    g.fill();
  }
});
const g0Foam = texOf(38, 26, 3, () => g0Wave('#2f82c8', '#f4fcff', -17, 7, 1, 32, 17, 10));
const g0Cloud = texOf(100, 56, 2, () => {
  g0Puffs(
    [
      [-28, 6, 13],
      [-12, -3, 17],
      [8, -5, 17],
      [26, 4, 14],
      [36, 10, 9],
      [-38, 11, 8],
      [-2, 8, 15],
    ],
    '#5a92c0',
    '#c4e2f6',
    '#ffffff',
  );
  swirl('#8ac4ea', 2, -13, 2, 8);
  swirl('#8ac4ea', 2, 13, 1, 8, -1);
});
const g0Rays = texOf(280, 280, 1, () => {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    poly(
      '#fff0a0',
      0,
      0,
      Math.cos(a - 0.1) * 138,
      Math.sin(a - 0.1) * 138,
      Math.cos(a + 0.1) * 138,
      Math.sin(a + 0.1) * 138,
    );
  }
  g.globalCompositeOperation = 'destination-in';
  const l = g.createRadialGradient(0, 0, 20, 0, 0, 140);
  l.addColorStop(0, '#000');
  l.addColorStop(1, '#0000');
  g.fillStyle = l;
  g.fillRect(-140, -140, 280, 280);
  g.globalCompositeOperation = 'source-over';
});

type G0Ctx = { t: number; a: number; x: number; y: number; still: boolean };
type G0Look = { key: string; back?: (c: G0Ctx) => void; front?: (c: G0Ctx) => void };

// 从亮相处往下飘落的小东西：撒红包、撒元宝都用它。spin 是翻转的快慢
function g0Rain(c: G0Ctx, tex: any[], n: number, spin: number) {
  const m = c.still ? Math.ceil(n / 2) : n;
  for (let i = 0; i < m; i++) {
    const u = calm ? hash(i, 71) * 0.8 + 0.1 : clamp((c.t - hash(i, 73) * 0.55) / (0.8 + 0.3 * hash(i, 75)), 0, 1),
      x = c.x + (hash(i, 77) - 0.5) * 210 + (calm ? 0 : Math.sin(c.t * 5 + i) * 7),
      y = c.y + (-50 + u * 180 + (calm ? (hash(i, 79) - 0.5) * 60 : 0));
    if (u <= 0 || u >= 1) continue;
    g.globalAlpha = c.a * clamp(Math.min(u * 6, (1 - u) * 4), 0, 1);
    g.save();
    g.translate(x, y);
    if (!calm) {
      g.rotate(Math.sin(c.t * spin + i * 2) * 0.6);
      g.scale(0.55 + 0.45 * Math.abs(Math.cos(c.t * spin * 0.7 + i)), 1);
    }
    stamp(g, tex[i % tex.length], 0, 0, 0.85 + 0.3 * hash(i, 81));
    g.restore();
  }
  g.globalAlpha = 1;
}

const G0_LOOK: Record<string, G0Look> = {
  // 洒甘露：水滴洒向主角，脚下荡开水纹
  guanyin: {
    key: 'g0Guan',
    front(c) {
      const n = c.still ? 7 : 16;
      for (let i = 0; i < n; i++) {
        const u = calm ? (i + 0.5) / n : clamp((c.t - 0.2 - (i / n) * 0.7) / 0.6, 0, 1);
        if (u <= 0 || u >= 1) continue;
        const sx = c.x + 36,
          sy = c.y - 8,
          tx = P.x + (hash(i, 83) - 0.5) * 90,
          ty = P.y + (hash(i, 85) - 0.3) * 30;
        g.globalAlpha = c.a * clamp(Math.min(u * 6, (1 - u) * 5), 0, 1);
        stamp(g, g0Drop, sx + (tx - sx) * u, sy + (ty - sy) * u - Math.sin(u * Math.PI) * 34, 0.6 + 0.4 * hash(i, 87));
      }
      if (!calm)
        for (let i = 0; i < 2; i++) {
          const u = (c.t - 0.6 - i * 0.3) / 0.6;
          if (u <= 0 || u >= 1) continue;
          g.globalAlpha = c.a * (1 - u);
          g.strokeStyle = '#d8f6ff';
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(P.x, P.y + 30, 16 + u * 46, 6 + u * 17, 0, 0, TAU);
          g.stroke();
        }
      g.globalAlpha = 1;
    },
  },
  // 挥一剑：一道月牙剑光从亮相处扫过主角身前
  shengshang: {
    key: 'g0Zhong',
    front(c) {
      const u = (c.t - 0.45) / 0.5;
      if (calm || u <= 0 || u >= 1) return;
      const e = 1 - (1 - u) ** 3;
      g.save();
      g.globalAlpha = c.a * clamp((1 - u) * 3, 0, 1);
      g.translate(P.x, P.y - 8);
      g.rotate(-1.3 + e * 3.1);
      stamp(g, g0Slash, 0, 0, 0.75 + 0.45 * e);
      g.restore();
    },
  },
  // 发压岁红包
  zuzong: { key: 'g0Zu', front: c => g0Rain(c, [g0Packet], 12, 4) },
  // 一圈海浪从脚下漫开
  mazu: {
    key: 'g0Ma',
    back(c) {
      const u = calm ? 0.55 : clamp((c.t - 0.1) / 1.2, 0, 1),
        n = c.still ? 10 : 18;
      if (u <= 0) return;
      const r = 24 + (1 - (1 - u) ** 2) * 120,
        a = c.a * clamp((1 - u) * 2.5, 0, 1);
      g.globalAlpha = a * 0.7;
      g.strokeStyle = '#bfe6ff';
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(P.x, P.y + 20, r, r * 0.52, 0, 0, TAU);
      g.stroke();
      g.globalAlpha = a;
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU;
        stamp(g, g0Foam, P.x + Math.cos(q) * r, P.y + 18 + Math.sin(q) * r * 0.52, 0.7 + 0.35 * u);
      }
      g.globalAlpha = 1;
    },
  },
  // 云开见光：两团云从正中往两边让开，露出身后的光
  laotian: {
    key: 'g0Tian',
    back(c) {
      const u = calm ? 1 : clamp(c.t / 0.5, 0, 1);
      g.save();
      g.globalAlpha = c.a * 0.75 * u;
      g.translate(c.x, c.y - 8);
      if (!calm) g.rotate(c.t * 0.35);
      stamp(g, g0Rays, 0, 0, 0.6 + 0.4 * u);
      g.restore();
    },
    front(c) {
      if (calm) return;
      const u = clamp((c.t - 0.12) / 0.7, 0, 1),
        e = u * u * (3 - 2 * u);
      g.globalAlpha = c.a * (1 - e);
      for (const f of [-1, 1]) stamp(g, g0Cloud, c.x + f * (26 + e * 100), c.y + 6, 1.15);
      g.globalAlpha = 1;
    },
  },
  // 撒元宝
  caishen: { key: 'g0Cai', front: c => g0Rain(c, [g0Gold, g0Coin, g0Coin], 20, 7) },
};
export const G0_KEYS = Object.keys(G0_LOOK);

export function g0Top() {
  const h = P.g0;
  if (!h) return;
  const t = T - h.t;
  if (t < 0 || t >= G0_SHOW || P.winT > 0) {
    P.g0 = null;
    return;
  }
  const look = G0_LOOK[h.k],
    inn = clamp(t / 0.24, 0, 1),
    a = clamp((G0_SHOW - t) / 0.3, 0, 1),
    spot = g3Spot(),
    still = g3Still(),
    bob = still ? 0 : Math.sin(t * 4) * 3,
    c: G0Ctx = { t, a, still, x: spot.x, y: spot.y + bob },
    pop = calm ? 1 : 1 + Math.sin(inn * Math.PI) * 0.18;
  g.globalAlpha = 0.85 * inn * a;
  stamp(g, G3G.gold, c.x, c.y, 1.55);
  g.globalAlpha = 1;
  look.back?.(c);
  g.globalAlpha = a * inn;
  put(SP[look.key], c.x, c.y, 1.05 * pop * (calm ? 1 : 0.5 + 0.5 * inn));
  g.globalAlpha = 1;
  look.front?.(c);
  g.globalAlpha = 1;
}
