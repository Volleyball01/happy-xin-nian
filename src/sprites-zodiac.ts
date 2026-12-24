// 贴纸：五个生肖的头像、身子和大招用的道具。红金剪纸的样子：大块平涂，身上镂出云纹、花和锯齿
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, swirl, sprite } from './gfx';
import { TAU } from './util';
import { SP } from './sprites';

const DEEP = '#8f1d1a',
  LIT = '#ffd873',
  ORANGE = '#ee8a24';
const zsPath = (c: string, d: string) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
const zsAt = (x: number, y: number, k: number, fn: () => void, rot = 0, flip = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k * flip, k);
  fn();
  g.restore();
};
// 剪纸花：几片花瓣加花心
export const zsFlower = (x: number, y: number, r: number, c: string, mid: string, n = 6) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    ell(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.46, r * 0.3, c, a);
  }
  circ(x, y, r * 0.3, mid);
};
// 一弯月牙，剪纸里最常见的一刀
const zsMoon = (x: number, y: number, l: number, w: number, rot: number, c: string) =>
  zsAt(x, y, 1, () => zsPath(c, `M${-l / 2} 0Q0 ${-w * 1.9} ${l / 2} 0Q0 ${-w * 0.5} ${-l / 2} 0Z`), rot);
const zsEye = (x: number, y: number, r: number, look = 0) => {
  circ(x, y, r, '#fff');
  circ(x + look, y, r * 0.58, INK);
  circ(x + look - r * 0.2, y - r * 0.24, r * 0.2, '#fff');
};

// ---------- 正脸：图标、题名圆徽和身子共用，半径约 27 ----------
export const headTiger = () => {
  for (const d of [-1, 1]) {
    circ(d * 19, -19, 9.5, ORANGE);
    circ(d * 19, -19, 5, DEEP);
  }
  for (let i = 0; i < 14; i++) {
    const a = 0.2 + (i / 13) * (Math.PI - 0.4);
    poly(
      '#fff',
      Math.cos(a - 0.13) * 23,
      Math.sin(a - 0.13) * 21,
      Math.cos(a) * 31,
      Math.sin(a) * 28,
      Math.cos(a + 0.13) * 23,
      Math.sin(a + 0.13) * 21,
    );
  }
  ell(0, 0, 27, 24, ORANGE);
  // 王字
  line(DEEP, 3, -7, -19, 7, -19);
  line(DEEP, 3, -5.5, -14, 5.5, -14);
  line(DEEP, 3, -8, -8.5, 8, -8.5);
  line(DEEP, 3, 0, -19, 0, -9);
  for (const d of [-1, 1]) {
    zsMoon(d * 20, -7, 12, 3, d * 0.5, DEEP);
    zsMoon(d * 22, 1, 11, 3, d * 0.15, DEEP);
    line('#fff', 4, d * 6, -5, d * 16, -7);
    zsEye(d * 11, 0, 6.2, -d * 0.8);
    ell(d * 6.5, 11.5, 8, 6.4, '#fff');
    circ(d * 17, 11, 3.6, RED);
  }
  poly(RED, -4.5, 5, 4.5, 5, 0, 10);
  arc(INK, 1.8, -4, 11, 4, 0.2, 2.6);
  arc(INK, 1.8, 4, 11, 4, 0.5, 2.9);
  poly('#fff', -6.5, 16, -2.5, 16, -4.5, 21);
  poly('#fff', 6.5, 16, 2.5, 16, 4.5, 21);
};
export const headMonkey = () => {
  for (const d of [-1, 1]) {
    circ(d * 25, 0, 8.5, '#b5611f');
    circ(d * 25, 0, 4.6, '#ffc9a0');
  }
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    poly(
      '#b5611f',
      Math.cos(a - 0.16) * 20,
      Math.sin(a - 0.16) * 19,
      Math.cos(a) * 29,
      Math.sin(a) * 28,
      Math.cos(a + 0.16) * 20,
      Math.sin(a + 0.16) * 19,
    );
  }
  ell(0, 0, 24, 23, '#b5611f');
  // 桃心脸
  zsPath('#ffd2a6', 'M0 -9C-6 -19 -22 -15 -20 0C-19 13 -9 21 0 21C9 21 19 13 20 0C22 -15 6 -19 0 -9Z');
  zsPath(RED, 'M0 -9C-5 -15 -14 -14 -15 -6C-15 2 -7 4 -5 6L0 13L5 6C7 4 15 2 15 -6C14 -14 5 -15 0 -9Z');
  for (const d of [-1, 1]) zsEye(d * 8, -4, 5.4, -d * 0.6);
  ell(0, 5, 3, 2, DEEP);
  arc(INK, 2, 0, 9, 7, 0.35, 2.8);
  // 金箍
  g.strokeStyle = DEEP;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 8, 29, -2.42, -0.72);
  g.stroke();
  g.strokeStyle = GOLD;
  g.lineWidth = 4.4;
  g.stroke();
  circ(0, -21, 4.6, GOLD);
  circ(0, -21, 2.2, RED);
};
export const headDragon = () => {
  for (const d of [-1, 1]) {
    line(DEEP, 6.5, d * 9, -16, d * 15, -29, d * 24, -33);
    line(LIT, 4, d * 9, -16, d * 15, -29, d * 24, -33);
    line(LIT, 3.6, d * 14, -27, d * 11, -35);
    for (let i = 0; i < 4; i++) {
      const a = -0.5 + i * 0.42;
      poly(
        RED,
        d * Math.cos(a - 0.2) * 19,
        Math.sin(a - 0.2) * 19,
        d * Math.cos(a) * 33,
        Math.sin(a) * 29,
        d * Math.cos(a + 0.2) * 19,
        Math.sin(a + 0.2) * 19,
      );
    }
  }
  ell(0, -2, 21, 21, GOLD);
  ell(0, 11, 17, 11, GOLD);
  for (const d of [-1, 1]) {
    zsPath('#2f9e8f', `M${d * 3} -11Q${d * 12} -20 ${d * 21} -13Q${d * 13} -13 ${d * 4} -7Z`);
    zsEye(d * 9.5, -4, 6, -d * 0.7);
    swirl(DEEP, 1.8, d * 7, 8, 4.4, d);
    line(LIT, 2.4, d * 15, 11, d * 25, 14, d * 31, 8);
    circ(d * 16, 4, 3, '#f08a5c');
  }
  circ(0, -15, 4.2, RED);
  rect(DEEP, -11, 14, 22, 6, 3);
  for (let i = -2; i <= 2; i++) poly('#fff', i * 4 - 2, 14, i * 4 + 2, 14, i * 4, 18);
};
export const headPig = () => {
  for (const d of [-1, 1]) {
    zsPath('#e79a12', `M${d * 8} -20Q${d * 22} -34 ${d * 29} -22Q${d * 30} -8 ${d * 19} -9Z`);
    zsPath(RED, `M${d * 13} -19Q${d * 21} -27 ${d * 25} -20Q${d * 26} -13 ${d * 19} -13Z`);
  }
  ell(0, 0, 27, 24, GOLD);
  for (const d of [-1, 1]) {
    zsEye(d * 12, -5, 5, -d * 0.6);
    circ(d * 19, 7, 4.4, '#f0705a');
    zsMoon(d * 12, -12, 11, 2.6, d * 0.2, DEEP);
  }
  ell(0, 6, 11.5, 8.5, '#f7a35c');
  ell(-4, 6, 2.3, 3.4, DEEP);
  ell(4, 6, 2.3, 3.4, DEEP);
  arc(INK, 2, 0, 13, 6, 0.4, 2.74);
  zsFlower(0, -17, 6, RED, LIT, 5);
};
export const headSheep = () => {
  // 两只大盘角
  for (const d of [-1, 1]) {
    circ(d * 21, -5, 13.5, DEEP);
    circ(d * 21, -5, 11.8, GOLD);
    swirl(DEEP, 3, d * 21, -5, 8.6, d);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    circ(Math.cos(a) * 13, -13 + Math.sin(a) * 8, 6.4, '#fff');
  }
  zsPath('#ffe7c6', 'M-15 -11Q0 -20 15 -11Q17 6 9 17Q0 25 -9 17Q-17 6 -15 -11Z');
  for (const d of [-1, 1]) {
    zsEye(d * 7.5, -2, 4.8, -d * 0.5);
    circ(d * 9.5, 7, 3.2, '#f59a86');
  }
  poly(RED, -3.4, 7, 3.4, 7, 0, 10.5);
  arc(DEEP, 1.9, 0, 8, 6, 0.5, 2.64);
  zsPath('#fff', 'M-5 19Q0 34 5 19Z');
  zsFlower(0, -17, 6.4, RED, LIT, 5);
};
export const ZS_HEAD: Record<string, () => void> = {
  tiger: headTiger,
  monkey: headMonkey,
  dragon: headDragon,
  pig: headPig,
  sheep: headSheep,
};
for (const k in ZS_HEAD) SP['zd_' + k] = sprite(66, 70, () => zsAt(0, 2, 0.94, ZS_HEAD[k]));

// ---------- 身子和道具：只画图形，贴图由 zodiac-draw.ts 在开局后一帧一张地做 ----------
// 下山虎，朝右扑，约 330×210
export const artTiger = () => {
  // 尾巴
  line(ORANGE, 19, -104, 6, -138, -12, -146, -46, -124, -72);
  line(ORANGE, 23, -124, -72, -118, -76);
  for (const [x, y, r] of [
    [-123, -4, 0.5],
    [-143, -24, 1.3],
    [-141, -50, 1.9],
  ])
    zsMoon(x, y, 22, 6, r + 1.2, DEEP);
  // 后腿蹬出去
  zsPath('#d9701a', 'M-60 8Q-92 40 -132 58Q-148 62 -146 76Q-140 86 -118 80Q-82 72 -36 40Z');
  zsPath('#d9701a', 'M20 24Q58 58 92 64Q112 66 112 78Q106 90 82 86Q36 78 0 46Z');
  // 身子
  zsPath(ORANGE, 'M-112 -8Q-110 -46 -66 -54Q-20 -62 24 -58Q70 -56 88 -30Q96 10 58 34Q10 48 -38 38Q-104 40 -112 -8Z');
  zsPath(ORANGE, 'M-104 4Q-128 40 -150 48Q-164 54 -160 68Q-152 80 -130 72Q-92 62 -58 34Z');
  zsPath(ORANGE, 'M40 6Q92 26 128 30Q150 30 152 44Q148 58 122 56Q70 56 26 36Z');
  zsPath('#fff', 'M-70 34Q-20 50 40 36Q4 28 -20 28Q-46 26 -70 34Z');
  // 爪
  for (const [x, y] of [
    [140, 44],
    [102, 77],
  ])
    for (let i = 0; i < 3; i++) poly('#fff', x + 2, y - 10 + i * 8, x + 18, y - 4 + i * 8, x + 3, y - 3 + i * 8);
  // 斑纹
  for (const [x, y, l, r] of [
    [-84, -34, 40, 1.9],
    [-58, -36, 46, 1.75],
    [-30, -39, 44, 1.6],
    [-2, -40, 40, 1.5],
    [24, -40, 34, 1.4],
    [-96, 30, 30, 0.6],
    [-118, 44, 26, 0.7],
    [70, 30, 28, 1.9],
    [94, 38, 24, 1.8],
  ])
    zsMoon(x, y, l, 9, r, DEEP);
  zsFlower(-74, 6, 20, RED, LIT, 8);
  zsFlower(-26, 6, 13, RED, LIT, 6);
  swirl(LIT, 4, 26, 6, 15);
  zsAt(88, -34, 1.86, headTiger, 0.1);
};
// 虎掌，掌心朝下拍，约 230×240，爪尖朝上
export const artPaw = () => {
  const toes: [number, number, number][] = [
    [-70, -18, -0.5],
    [-27, -58, -0.16],
    [27, -58, 0.16],
    [70, -18, 0.5],
  ];
  for (const [x, y, r] of toes) zsAt(x, y, 1, () => zsPath('#fff', 'M-15 -18Q-9 -62 6 -72Q14 -46 14 -18Z'), r);
  for (const [x, y, r] of toes) ell(x, y, 29, 39, RED, r);
  zsPath(RED, 'M-62 34Q-60 -14 0 -16Q60 -14 62 34Q74 84 34 88Q0 78 -34 88Q-74 84 -62 34Z');
  for (const [x, y, r] of toes) {
    ell(x, y + 3, 15, 22, GOLD, r);
    ell(x, y + 5, 7, 11, RED, r);
  }
  zsPath(GOLD, 'M-40 40Q-36 6 0 4Q36 6 40 40Q46 68 26 66Q0 56 -26 66Q-46 68 -40 40Z');
  zsFlower(0, 38, 22, RED, LIT, 8);
  swirl(RED, 3.4, -27, 50, 9);
  swirl(RED, 3.4, 27, 50, 9, -1);
};
// 四道爪痕，约 260×260
export const artSlash = () => {
  for (let i = 0; i < 4; i++) {
    const x = -84 + i * 54,
      k = [0.8, 1, 1, 0.8][i];
    zsAt(x, i % 2 ? 6 : -4, k, () => {
      zsPath(DEEP, 'M30 -128Q-20 -20 -28 126Q14 20 44 -112Z');
      zsPath(GOLD, 'M30 -114Q-12 -18 -20 104Q12 16 37 -100Z');
      zsPath('#fff8dc', 'M28 -92Q-2 -16 -11 74Q10 12 32 -82Z');
    });
  }
};
// 小猴两个动作，约 64×82；棒子另画
export const artMonkey = (f: number) => {
  const k = f ? 6 : -6;
  line('#b5611f', 5, -10, 20, -26, 22, -30, 6, -22, 0);
  line('#b5611f', 8, -6, 22, -8 - k, 34);
  line('#b5611f', 8, 6, 22, 8 + k, 34);
  ell(-9 - k, 36, 7, 4, DEEP);
  ell(9 + k, 36, 7, 4, DEEP);
  // 虎皮裙
  poly(GOLD, -12, 14, 12, 14, 16, 28, 8, 25, 2, 30, -4, 25, -10, 30, -15, 26);
  for (const x of [-8, 0, 8]) line(DEEP, 2, x, 17, x - 1, 22);
  rect(RED, -12, 2, 24, 14, 6);
  line(LIT, 2.4, 0, 3, 0, 14);
  line('#b5611f', 6.5, -11, 6, -18, 12 + k * 0.6);
  line('#b5611f', 6.5, 11, 6, 20, 4 - k * 0.4);
  zsAt(0, -14, 0.8, headMonkey);
};
export const artRod = () => {
  // 小棒，竖着，约 12×84
  rect(RED, -3.6, -38, 7.2, 76, 3);
  rect(GOLD, -4.6, -42, 9.2, 15, 3);
  rect(GOLD, -4.6, 27, 9.2, 15, 3);
};
// 如意金箍棒，竖着，约 92×620
export const artStaff = () => {
  rect(RED, -31, -300, 62, 600, 12);
  for (const d of [-1, 1]) {
    const y = d * 232;
    rect(GOLD, -41, y - 68, 82, 136, 16);
    rect(DEEP, -41, y - d * 62 - 5, 82, 10, 4);
    for (const s of [-1, 1]) {
      swirl(DEEP, 5, s * 19, y + 22, 15, s);
      swirl(DEEP, 5, s * 19, y - 26, 13, -s);
    }
  }
  for (let i = -2; i <= 2; i++) {
    zsFlower(0, i * 62, 21, GOLD, RED, 8);
    if (i < 2) {
      zsMoon(-1, i * 62 + 34, 40, 8, 0, LIT);
      zsMoon(1, i * 62 + 29, 40, 8, Math.PI, LIT);
    }
  }
};
export const artCloud = (c = '#fff', in1 = '#f2b24a') => {
  // 筋斗云，约 104×50
  for (const [x, y, r] of [
    [-34, 6, 14],
    [-14, -4, 18],
    [12, -5, 19],
    [35, 6, 13],
  ])
    circ(x, y, r, c);
  rect(c, -44, 4, 88, 16, 8);
  swirl(in1, 3.4, -20, 2, 10);
  swirl(in1, 3.4, 14, 1, 11, -1);
  swirl(in1, 2.8, 35, 9, 6, -1);
};
// 龙头，朝右，约 230×190，脖子在左边中间
export const artDragonHead = () => {
  // 后颈的鬃毛
  for (const [a, l, c] of [
    [2.25, 108, RED],
    [2.6, 122, '#2f9e8f'],
    [2.95, 126, RED],
    [3.3, 124, '#2f9e8f'],
    [3.65, 118, RED],
    [4, 100, '#2f9e8f'],
  ] as [number, number, string][])
    zsAt(-14, -6, 1, () => zsPath(c, `M0 -17Q${l * 0.55} -24 ${l} 0Q${l * 0.5} 3 0 17Z`), a);
  // 角
  for (const [dx, dy, c] of [
    [0, 0, DEEP],
    [0, -1, LIT],
  ] as [number, number, string][]) {
    const w = c === DEEP ? 15 : 9;
    line(c, w, -4 + dx, -42 + dy, -26, -74 + dy, -56, -86 + dy);
    line(c, w * 0.85, -25, -72 + dy, -22, -92 + dy);
    line(c, w, 20, -46 + dy, 6, -78 + dy, -18, -96 + dy);
  }
  // 下颌、舌头、上颌
  zsPath(GOLD, 'M-34 26Q10 66 62 58Q86 54 88 42Q56 40 30 22Z');
  zsPath(DEEP, 'M4 14Q46 34 84 42Q92 26 96 12Z');
  zsPath('#ff6a4d', 'M20 26Q58 30 78 46Q96 40 104 50Q88 58 70 50Q44 44 20 26Z');
  zsPath(
    GOLD,
    'M-52 -8Q-50 -52 0 -56Q30 -56 46 -34Q74 -34 100 -28Q118 -20 112 2Q104 16 82 14Q40 16 18 24Q-10 44 -36 32Q-54 18 -52 -8Z',
  );
  for (const [x, y, s] of [
    [36, 15, 1],
    [52, 12, 1.2],
    [70, 13, 1],
    [90, 13, 1.7],
  ])
    poly('#fff', x - 6 * s, y, x + 6 * s, y, x + 1, y + 13 * s);
  for (const [x, y, s] of [
    [48, 46, 1],
    [66, 48, 1.1],
  ])
    poly('#fff', x - 5 * s, y, x + 5 * s, y, x, y - 12 * s);
  // 鼻子和卷须
  circ(98, -22, 14, GOLD);
  swirl(DEEP, 4, 98, -20, 10, -1);
  line(DEEP, 8, 96, -2, 124, 8, 132, 30, 118, 44);
  line(LIT, 4.6, 96, -2, 124, 8, 132, 30, 118, 44);
  // 眉、眼、腮
  zsPath(RED, 'M4 -34Q22 -62 52 -48Q38 -44 34 -30Z');
  circ(24, -22, 17, DEEP);
  zsEye(24, -22, 14, 3);
  swirl(RED, 5, -18, 6, 18);
  zsMoon(-22, -34, 34, 9, -0.3, RED);
  for (let i = 0; i < 3; i++) zsMoon(52 + i * 15, -22 - i, 15, 5, 0.1, RED);
  // 胡子
  for (const [x, l] of [
    [8, 40],
    [26, 48],
    [44, 38],
  ])
    zsPath('#fff', `M${x - 9} 48Q${x - 16} ${48 + l * 0.7} ${x - 24} ${48 + l}Q${x + 6} ${50 + l * 0.6} ${x + 9} 54Z`);
};
// 龙身的一节，约 84×104：背鳍朝上，肚皮朝下
export const artDragonSeg = (red = false) => {
  const a = red ? '#d8342c' : GOLD,
    b = red ? GOLD : RED;
  zsPath('#2f9e8f', 'M-20 -26Q-26 -46 -40 -52Q-8 -58 22 -26Z');
  zsPath(LIT, 'M-12 -28Q-18 -42 -26 -47Q-4 -48 14 -28Z');
  ell(0, 0, 33, 35, a);
  // 肚皮
  zsPath('#fff0c4', 'M-28 18Q0 32 28 18Q18 36 0 36Q-18 36 -28 18Z');
  for (const x of [-14, 0, 14]) line(b, 2.4, x, 25, x, 33);
  // 鳞片：三排月牙
  for (const [y, n] of [
    [-20, 2],
    [-6, 3],
    [9, 3],
  ])
    for (let i = 0; i < n; i++) zsMoon((i - (n - 1) / 2) * 20, y, 19, 7, Math.PI, b);
};
export const artDragonTail = (red = false) => {
  const c = red ? '#d8342c' : GOLD;
  for (const [a, l, k] of [
    [2.6, 74, '#2f9e8f'],
    [2.9, 92, RED],
    [3.15, 104, LIT],
    [3.4, 92, RED],
    [3.7, 74, '#2f9e8f'],
  ] as [number, number, string][])
    zsAt(4, 0, 1, () => zsPath(k, `M0 -10Q${l * 0.5} -20 ${l} 0Q${l * 0.5} 4 0 10Z`), a);
  ell(8, 0, 22, 17, c);
};
export const artDragonLeg = () => {
  // 龙爪，肩在上，约 60×70
  line(DEEP, 17, 0, -24, -10, -2, 6, 14);
  line(GOLD, 12, 0, -24, -10, -2, 6, 14);
  for (const [x, y] of [
    [-10, 32],
    [6, 36],
    [22, 30],
    [25, 14],
  ]) {
    line(GOLD, 8, 6, 14, x * 0.8, y * 0.86);
    circ(x, y, 4, '#fff');
  }
};
export const artPearl = () => {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    zsAt(0, 0, 1, () => zsPath(i % 2 ? RED : ORANGE, 'M16 -9Q34 -13 42 3Q30 4 16 9Z'), a);
  }
  circ(0, 0, 21, LIT);
  circ(0, 0, 16, '#fff6d8');
  swirl(RED, 3.4, 0, 0, 11);
};
// 金猪，朝右跑，约 150×116；gold 为真时背一堆元宝
export const artPig = (f: number, gold = false) => {
  const k = f ? 13 : -13;
  for (const [x, d, c] of [
    [-32, 1, '#d98c0e'],
    [30, -1, '#d98c0e'],
    [-20, -1, GOLD],
    [42, 1, GOLD],
  ] as [number, number, string][]) {
    line(c, 14, x, 24, x + k * d, 44);
    ell(x + k * d + 2, 49, 9, 5, DEEP);
  }
  line(RED, 5, -54, -4, -66, -10, -66, -20, -58, -20, -58, -12);
  if (gold) {
    // 元宝堆在背上
    for (const [x, y, s] of [
      [-30, -44, 1],
      [6, -46, 1],
      [-12, -58, 1.15],
    ])
      zsAt(x, y, s, () => {
        zsPath(LIT, 'M-20 -6Q-16 11 0 11Q16 11 20 -6Q10 -1 0 -1Q-10 -1 -20 -6Z');
        ell(0, -3, 9.5, 6.5, '#ffe9a8');
        line('#c77f10', 1.8, -13, 4, 13, 4);
      });
  }
  ell(-6, 0, 54, 36, GOLD);
  // 红鞍毯
  zsPath(RED, 'M-34 -32Q-10 -42 12 -34Q18 -8 10 12Q-12 20 -34 10Q-40 -10 -34 -32Z');
  zsFlower(-12, -10, 17, LIT, RED, 8);
  for (let i = 0; i < 5; i++) circ(-32 + i * 10, 14 - Math.abs(i - 2) * -0.6, 3.4, LIT);
  zsMoon(-48, 4, 22, 6, 1.6, RED);
  zsAt(44, -8, 1.12, headPig);
};
// 大羊，朝右，约 170×150
export const artRam = (f: number) => {
  const k = f ? 9 : -9;
  for (const [x, d] of [
    [-34, 1],
    [-16, -1],
    [18, 1],
    [34, -1],
  ]) {
    line(DEEP, 13, x, 24, x + k * d, 52);
    rect(GOLD, x + k * d - 8, 50, 17, 8, 3);
  }
  // 一身云朵毛
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    circ(-6 + Math.cos(a) * 44, 2 + Math.sin(a) * 27, 16, '#fff');
  }
  ell(-6, 2, 46, 30, '#fff');
  circ(-62, -4, 11, '#fff');
  for (const [x, y, r, d] of [
    [-42, 12, 11, 1],
    [-46, -14, 9, -1],
    [22, 22, 9, -1],
    [-18, 26, 9, 1],
  ])
    swirl('#eeb04a', 3.2, x, y, r, d);
  zsPath(RED, 'M-34 -26Q-10 -36 12 -28Q18 -4 10 14Q-10 22 -30 14Q-38 -8 -34 -26Z');
  for (let i = 0; i < 5; i++) line(LIT, 3, -28 + i * 9, 17, -28 + i * 9, 23);
  zsFlower(-11, -7, 17, LIT, RED, 8);
  zsAt(42, -20, 1.42, headSheep, 0.05);
};
// 登场的圆徽：一圈花瓣、一圈云纹，中间是生肖头像，约 560×560
export const artMedal = (k: string) => {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    zsAt(
      0,
      0,
      1,
      () => {
        zsPath(RED, 'M196 -46Q276 -34 274 0Q276 34 196 46Z');
        zsPath(LIT, 'M214 -20Q250 -14 250 0Q250 14 214 20Q228 0 214 -20Z');
      },
      a,
    );
  }
  circ(0, 0, 214, RED);
  g.strokeStyle = GOLD;
  g.lineWidth = 7;
  for (const r of [204, 142]) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    zsAt(
      Math.cos(a) * 173,
      Math.sin(a) * 173,
      1,
      () => {
        if (i % 2) zsFlower(0, 0, 21, LIT, RED, 6);
        else {
          swirl(GOLD, 5.5, -11, 0, 14);
          swirl(GOLD, 5.5, 13, 0, 11, -1);
        }
      },
      a + Math.PI / 2,
    );
  }
  circ(0, 0, 136, PAPER);
  zsAt(0, 8, 3.7, ZS_HEAD[k]);
};
