// 贴纸：穷神的各个姿势，还有他的口袋、欠条。破草帽、补丁衣裳、露脚趾的布鞋、漏底的钱袋，一脸愁又有点赖皮。
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { TAU } from './util';
import { g3Strip, g3Smile, g3Eye, g3Blush } from './gods-3-draw';

const PSKIN = '#f6c89c',
  PSKIN_LO = '#c98a5c',
  PROBE = '#7d90b4',
  PROBE_LO = '#46557a',
  PROBE_HI = '#a3b4d2',
  PBAG = '#c79a5e',
  PBAG_LO = '#7c5426',
  PBAG_HI = '#e6c48c',
  PSTRAW = '#e6c263',
  PSTRAW_LO = '#96691c',
  PSTRAW_HI = '#fae6a0',
  PHAIR = '#e9e5da',
  PHAIR_LO = '#a39b8b';

// 过这些点的圆滑闭合曲线：先描一圈深色当轮廓，再填颜色
const pShape = (fill: string, rim: string, w: number, ...p: number[]) => {
  const n = p.length / 2,
    X = (i: number) => p[((i + n) % n) * 2],
    Y = (i: number) => p[((i + n) % n) * 2 + 1];
  g.beginPath();
  g.moveTo(X(0), Y(0));
  for (let i = 0; i < n; i++)
    g.bezierCurveTo(
      X(i) + (X(i + 1) - X(i - 1)) / 6,
      Y(i) + (Y(i + 1) - Y(i - 1)) / 6,
      X(i + 1) - (X(i + 2) - X(i)) / 6,
      Y(i + 1) - (Y(i + 2) - Y(i)) / 6,
      X(i + 1),
      Y(i + 1),
    );
  g.closePath();
  if (w) {
    g.strokeStyle = rim;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.fillStyle = fill;
  g.fill();
};
const pAt = (x: number, y: number, rot: number, fn: () => void, k = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k, k);
  fn();
  g.restore();
};
const pCoin = (x: number, y: number, r: number, sq = 1) => {
  ell(x, y, r * sq, r, '#a86a10');
  ell(x, y, (r - 1.4) * sq, r - 1.4, '#ffd35e');
  rect('#a86a10', x - r * 0.3 * sq, y - r * 0.3, r * 0.6 * sq, r * 0.6, 0.4);
  arc('#fff3b0', 1, x, y, r * 0.72 * sq, 3, 4.6);
};
// 补丁：一块颜色、四周的粗针脚
const pPatch = (x: number, y: number, w: number, h: number, rot: number, c: string, dot = '') =>
  pAt(x, y, rot, () => {
    rect(c, -w / 2, -h / 2, w, h, 2);
    if (dot)
      for (const [a, b] of [
        [-0.25, -0.2],
        [0.22, 0.05],
        [-0.15, 0.27],
      ])
        circ(a * w, b * h, 1.5, dot);
    for (let i = 0; i < 3; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / 3,
        v = -h / 2 + ((i + 0.5) * h) / 3;
      for (const s of [-1, 1]) {
        line('#fff6e0', 1.3, u, (s * h) / 2 - 1.8, u, (s * h) / 2 + 1.8);
        line('#fff6e0', 1.3, (s * w) / 2 - 1.8, v, (s * w) / 2 + 1.8, v);
      }
    }
  });

// ---------- 大口袋 ----------
// 原点在口袋肚子正中；扎口朝上
const pSack = (torn = false) => {
  // 扎口的褶子
  pShape(PBAG, PBAG_LO, 4, -9, -34, -15, -46, -6, -43, 0, -49, 7, -43, 15, -46, 9, -34);
  pShape(PBAG, PBAG_LO, 4.6, -10, -33, -28, -20, -37, 4, -33, 27, -14, 37, 10, 38, 31, 28, 37, 6, 28, -19, 10, -33);
  // 亮面和暗面
  pShape(PBAG_HI, '', 0, -10, -27, -24, -15, -31, 3, -27, 10, -20, -4, -12, -17);
  pShape('#a87c42', '', 0, 34, 4, 30, 25, 10, 35, -10, 34, 10, 28, 25, 17);
  line(PBAG_LO, 1.8, -5, -31, -9, -20);
  line(PBAG_LO, 1.8, 5, -31, 10, -18);
  line('#a87c42', 1.6, 18, -18, 23, -6);
  line(RED, 5, -10, -34, 10, -34);
  line('#ff7a6e', 1.6, -8, -35, 6, -35);
  g3Strip([[RED, 3]], 9, -34, 16, -32, 14, -24, 19, -22);
  pPatch(-14, 10, 20, 17, -0.18, '#b9566a', '#ffd0c8');
  pPatch(15, 1, 15, 14, 0.24, '#5f8f7c');
  if (torn) {
    // 底下撕开一道大口子
    pShape('#3a2412', PBAG_LO, 2.4, -14, 24, -6, 21, 2, 26, 11, 21, 19, 27, 12, 36, 2, 33, -8, 37);
  } else {
    // 漏钱的小洞，拿十字线缝了两针
    ell(12, 23, 7.4, 5.4, '#3a2412', 0.2);
    pCoin(13, 25, 4.6, 0.8);
    line('#fff6e0', 1.4, 3, 18, 8, 22);
    line('#fff6e0', 1.4, 8, 17, 4, 23);
  }
};

// ---------- 脚和腿 ----------
// 原点在脚脖子。破布鞋，大脚趾顶出来
const pShoe = () => {
  pShape('#4c4658', '#2b2735', 2.6, -8, -3, -9, 6, 4, 7, 14, 6, 13, 0, 4, -3);
  line('#e9dfc8', 2.4, -8, 7, 13, 7);
  pShape(PSKIN, PSKIN_LO, 1.6, 8, -2, 8, 5, 14, 5.6, 17, 2, 14, -2.4);
  arc('#fff', 1.4, 14, 0.6, 2, 4.4, 6);
  line('#e9dfc8', 1.4, 2, -2, 6, 1);
};
const pLeg = (x0: number, y0: number, x1: number, y1: number, rot = 0) => {
  line(PSKIN_LO, 10, x0, y0, x1, y1);
  line(PSKIN, 6.8, x0, y0, x1, y1);
  // 裤腿短一截，毛边
  const u = 0.45,
    kx = x0 + (x1 - x0) * u,
    ky = y0 + (y1 - y0) * u;
  line('#3c3a4c', 16, x0, y0, kx, ky);
  line('#5c5a72', 12, x0, y0, kx, ky);
  pAt(x1, y1, rot, pShoe);
};

// ---------- 衣裳 ----------
const pRobe = (sway = 0) => {
  pShape(
    PROBE,
    PROBE_LO,
    5,
    ...[-20, -2, -29, 16, -34 + sway, 42, -31 + sway, 53, -22 + sway, 48, -13 + sway, 56, -4 + sway, 49, 6 + sway, 56],
    ...[15 + sway, 49, 24 + sway, 55, 33 + sway, 50, 34 + sway, 40, 29, 14, 20, -2],
  );
  pShape(PROBE_HI, '', 0, -19, 4, -26, 18, -30 + sway, 38, -22 + sway, 40, -18, 20);
  pShape('#5f7197', '', 0, 24, 8, 30, 28, 31 + sway, 46, 22 + sway, 48, 22, 26);
  // 交领和里衣
  line('#e9dfc8', 6, -11, -2, 4, 16);
  line('#e9dfc8', 6, 15, -2, 3, 16);
  line(PROBE_LO, 2, -15, 0, 2, 19, 5, 30);
  pPatch(-17, 38, 16, 14, 0.12, '#d49a4e', '#8a4a1a');
  pPatch(17, 14, 13, 12, -0.2, '#b9566a');
  pPatch(9, 43, 12, 11, 0.16, '#5f8f7c', '#d8f0dc');
  // 草绳腰带
  line('#8a5f22', 7, -30, 27, -10, 31, 12, 31, 31, 26);
  line('#dcb868', 4, -30, 27, -10, 31, 12, 31, 31, 26);
  for (let i = 0; i < 9; i++) line('#8a5f22', 1.3, -27 + i * 7, 26.5 + Math.sin((i / 8) * 3.1) * 4, -24 + i * 7, 31);
  // 漏底的钱袋
  pAt(24, 40, 0.1, () => {
    line('#8a5f22', 2.4, 0, -12, 0, -6);
    pShape('#d8434c', '#7a1a24', 3, -5, -7, -10, 2, -7, 11, 7, 11, 10, 2, 5, -7);
    line('#ffd35e', 2.4, -5, -6, 5, -6);
    ell(1, 10, 5, 3.4, '#3a1416');
    circ(-3, 0, 1.6, '#ff9d94');
    pCoin(2, 17, 4.2, 0.75);
  });
};

// ---------- 脑袋 ----------
type PFace = 'sad' | 'suck' | 'sly' | 'yell' | 'cry' | 'joy' | 'daze' | 'pant';
// 原点在脸正中，脸朝右边一点
const pHead = (f: PFace, flower = false) => {
  // 帽子底下炸出来的乱头发
  for (const [x, y, a] of [
    [-27, -4, 2.7],
    [-28, 4, 3],
    [-26, 11, 3.4],
    [27, -4, 0.4],
    [28, 4, 0.1],
  ]) {
    line(PHAIR_LO, 8, x * 0.7, y, x + Math.cos(a) * 9, y + Math.sin(a) * 6);
    line(PHAIR, 5, x * 0.7, y, x + Math.cos(a) * 8, y + Math.sin(a) * 5);
  }
  for (const s of [-1, 1]) {
    circ(s * 26, 2, 7.4, PSKIN_LO);
    circ(s * 26, 2, 5.4, PSKIN);
    circ(s * 26.4, 2.6, 2.6, '#e8a67c');
  }
  const puff = f === 'suck' || f === 'daze' ? 5 : 0;
  pShape(PSKIN, PSKIN_LO, 3.4, -25, -10, -27 - puff, 8, -18, 23, 0, 28, 18, 23, 27 + puff, 8, 25, -10, 0, -22);
  ell(-14, -8, 7, 5, '#ffdfbd', -0.5);
  g3Blush(-17 - puff * 0.6, 9, 6.6);
  g3Blush(20 + puff * 0.6, 9, 6.6);
  // 眼睛
  const L = -8,
    Rr = 13;
  if (f === 'joy') {
    g3Smile(L, -3, 6, INK, 3.2);
    g3Smile(Rr, -3, 6, INK, 3.2);
  } else if (f === 'cry') {
    for (const [x, s] of [
      [L, 1],
      [Rr, -1],
    ]) {
      line(INK, 3, x - 5 * s, -6, x + 4 * s, -2, x - 5 * s, 2);
      // 两道眼泪哗哗的
      g3Strip(
        [
          ['#3f9ade', 8],
          ['#bfe8ff', 4.6],
        ],
        x,
        3,
        x - 4 * s,
        8,
        x - 6 * s,
        14,
        x - 13 * s,
        20,
      );
    }
  } else if (f === 'daze') {
    for (const x of [L, Rr]) {
      circ(x, -2, 7.6, '#fff');
      arc(INK, 1.4, x, -2, 7.6, 0, TAU);
      swirl(INK, 1.8, x, -2, 6);
    }
  } else {
    for (const x of [L, Rr]) {
      ell(x, -1, 7.8, f === 'sly' ? 6 : 8.4, INK);
      ell(x, -1, 6.4, f === 'sly' ? 4.8 : 7.2, '#fff');
      if (f === 'suck') {
        // 见钱眼开
        pCoin(x + 1, -0.5, 5.2, 0.9);
      } else g3Eye(x + (f === 'sly' ? 2.2 : 1.6), f === 'sad' ? 1 : -0.6, f === 'sly' ? 3.6 : 4.6);
    }
    // 耷拉的眼皮和眼袋
    if (f === 'sad' || f === 'pant' || f === 'sly')
      for (const [x, s] of [
        [L, -1],
        [Rr, 1],
      ]) {
        g.fillStyle = '#e8b284';
        g.beginPath();
        g.moveTo(x - 8.6, -4 + (s < 0 ? 2.4 : -1.6));
        g.quadraticCurveTo(x, -12, x + 8.6, -4 + (s < 0 ? -1.6 : 2.4));
        g.lineTo(x + 7, -9);
        g.lineTo(x - 7, -9);
        g.fill();
        line(PSKIN_LO, 2, x - 8, -3.4 + (s < 0 ? 2.2 : -1.8), x, -6, x + 8, -3.4 + (s < 0 ? -1.8 : 2.2));
        arc(PSKIN_LO, 1.6, x, 4, 7, 0.8, 2.3);
      }
  }
  // 长长的八字白眉
  const up = f === 'suck' || f === 'yell' || f === 'joy' ? -4 : 0;
  for (const [x, s] of [
    [L, -1],
    [Rr, 1],
  ]) {
    const a = f === 'yell' ? 5 : 0;
    g3Strip(
      [
        [PHAIR_LO, 7.6],
        [PHAIR, 5],
      ],
      x - s * 5,
      -15 + up + a,
      x + s * 3,
      -17 + up,
      x + s * 10,
      -12 + up - a * 0.6,
      x + s * 14,
      f === 'yell' ? -10 : f === 'sad' || f === 'cry' || f === 'pant' ? 6 : 0,
    );
  }
  // 嘴
  if (f === 'sad') {
    g3Strip([['#8a3a34', 3]], -5, 19, -1, 14.5, 3, 18, 6, 15.5, 9, 14, 11, 17, 12, 19);
    ell(4, 21.6, 4, 1.6, '#e8a67c');
  } else if (f === 'suck') {
    circ(3, 18, 7, '#8a3a34');
    circ(3, 18, 4.6, '#3a1416');
  } else if (f === 'sly') {
    pShape('#8a2a30', '#5a1a20', 1.6, -7, 13, 4, 16, 16, 11, 11, 21, 0, 21);
    rect('#fff', 2, 14, 5, 4.4, 1);
    rect('#ffd35e', 8, 13.4, 4, 4.2, 1);
  } else if (f === 'yell' || f === 'cry') {
    const h = f === 'cry' ? 6 : 3;
    pShape('#8a2a30', '#5a1a20', 1.6, -9, 13, 3, 11, 15, 13, 14, 19 + h, 3, 22 + h, -7, 19 + h);
    ell(4, 18 + h, 6, 3.4, '#ff8a80');
    rect('#fff', -2, 11.6, 5, 4.4, 1);
    rect('#fff', 7, 11.8, 4, 4, 1);
  } else if (f === 'joy') {
    pShape('#8a2a30', '#5a1a20', 1.6, -10, 11, 3, 14, 17, 11, 13, 22, 3, 26, -6, 22);
    ell(4, 21, 5.6, 3.4, '#ff8a80');
    rect('#fff', -1, 13, 5, 4.4, 1);
  } else if (f === 'pant') {
    ell(4, 18, 7, 5, '#8a2a30');
    pShape('#ff8a80', '#c9505a', 1.4, 2, 18, 1, 26, 6, 30, 11, 26, 9, 18);
  } else {
    g3Strip([['#8a3a34', 3]], -4, 18, 0, 14, 3, 21, 6, 17, 9, 14, 11, 20, 13, 17);
  }
  // 冻红的大鼻头、两撇稀胡子、下巴一小撮
  ell(4, 6.6, 7.4, 6, '#d9775e');
  ell(3.6, 5.8, 6, 4.8, '#f29a80');
  circ(1.6, 3.8, 1.8, '#ffd9cc');
  for (const s of [-1, 1])
    g3Strip(
      [
        [PHAIR_LO, 4.6],
        [PHAIR, 2.6],
      ],
      4 + s * 3,
      12,
      4 + s * 11,
      11,
      4 + s * 17,
      16,
      4 + s * 19,
      f === 'joy' ? 11 : 24,
    );
  if (f !== 'pant')
    for (const [x, l] of [
      [-1, 9],
      [4, 13],
      [9, 9],
    ]) {
      line(PHAIR_LO, 4, 4 + (x - 4) * 0.5, 27, x, 27 + l);
      line(PHAIR, 2.2, 4 + (x - 4) * 0.5, 27, x, 26 + l);
    }
  // 破草帽
  pHat(flower);
};
const pHat = (flower = false) => {
  pAt(1, -26, -0.06, () => {
    // 帽檐：豁了口子，毛边乱翘
    for (const [x, y, a] of [
      [-39, 3, 2.9],
      [-34, 7, 2.5],
      [-24, 10, 2.1],
      [30, 9, 0.9],
      [38, 5, 0.4],
      [41, 0, -0.1],
    ])
      line(PSTRAW_LO, 2.4, x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 7);
    pShape(
      PSTRAW,
      PSTRAW_LO,
      4,
      ...[-42, 0, -34, 8, -20, 7, -16, 13, -10, 8, 6, 10, 20, 9, 27, 14, 30, 7, 42, 2, 34, -8, 0, -13, -34, -9],
    );
    for (const [x, y, x2, y2] of [
      [-36, 0, -22, -3],
      [-30, 4, -14, 3],
      [16, 4, 34, 2],
      [20, -2, 36, -2],
      [-6, 5, 8, 5],
    ])
      line(PSTRAW_LO, 1.4, x, y, x2, y2);
    line(PSTRAW_HI, 2, -34, -4, -24, -7);
    // 帽顶
    pShape(PSTRAW, PSTRAW_LO, 4, -23, -4, -21, -21, -8, -31, 10, -30, 21, -19, 23, -4, 0, 0);
    pShape(PSTRAW_HI, '', 0, -18, -9, -16, -20, -6, -27, -8, -14);
    for (const y of [-22, -15]) g3Strip([[PSTRAW_LO, 1.4]], -20, y + 4, -8, y + 8, 8, y + 8, 21, y + 4);
    for (const x of [-12, -2, 9]) line(PSTRAW_LO, 1.2, x, -28, x * 1.2, -8);
    // 顶上破了个洞，钻出一撮头发
    ell(9, -26, 8, 5, '#6e4a12', 0.3);
    for (const [a, l] of [
      [-2, 13],
      [-1.5, 16],
      [-1, 12],
    ]) {
      line(PHAIR_LO, 4.4, 9, -25, 9 + Math.cos(a) * l, -25 + Math.sin(a) * l);
      line(PHAIR, 2.6, 9, -25, 9 + Math.cos(a) * (l - 1), -25 + Math.sin(a) * (l - 1));
    }
    // 褪色的帽带和一块补丁
    g3Strip(
      [
        ['#7a2a38', 6],
        ['#b9566a', 3.6],
      ],
      -23,
      -6,
      -10,
      -1,
      10,
      -1,
      23,
      -6,
    );
    pPatch(-10, -17, 11, 10, 0.2, '#5f8f7c');
    if (flower) {
      // 送走时给他别一朵大红花
      for (let i = 0; i < 7; i++)
        circ(20 + Math.cos((i / 7) * TAU) * 7, -8 + Math.sin((i / 7) * TAU) * 7, 5.4, i % 2 ? '#ff5a5e' : RED);
      circ(20, -8, 5, '#ffd35e');
      circ(20, -8, 2.4, '#e8861a');
    }
  });
};

// ---------- 胳膊和手 ----------
const pArm = (...p: number[]) => {
  line(PROBE_LO, 17, ...p);
  line(PROBE, 12.4, ...p);
};
const pHand = (x: number, y: number, r = 7) => {
  circ(x, y, r, PSKIN_LO);
  circ(x, y, r - 1.7, PSKIN);
};
// 摊开的巴掌，手心朝上，指头朝右
const pPalm = (x: number, y: number, rot: number) =>
  pAt(x, y, rot, () => {
    for (const [a, l] of [
      [-0.75, 12],
      [-0.28, 15],
      [0.08, 16],
      [0.42, 14],
    ]) {
      line(PSKIN_LO, 6.4, 3, 0, Math.cos(a) * l, Math.sin(a) * l);
      line(PSKIN, 3.8, 3, 0, Math.cos(a) * l, Math.sin(a) * l);
    }
    circ(0, 0, 8, PSKIN_LO);
    circ(0, 0, 6.4, PSKIN);
    arc('#e8a67c', 1.4, 1, -1, 3.4, 0.3, 2.4);
  });
// 豁口的破碗
const pBowl = (x: number, y: number, rot = 0) =>
  pAt(x, y, rot, () => {
    ell(0, -3, 14, 5, '#4a5a6e');
    pShape('#dfe9f2', '#4a5a6e', 2.6, -14, -4, -11, 6, -5, 11, 5, 11, 11, 6, 14, -4, 9, -2, 6, 3, 2, -2, -6, -1);
    line('#3f78c2', 2, -10, 3, -4, 6, 4, 6, 10, 3);
    line('#4a5a6e', 1.4, -7, 0, -4, 5, -6, 9);
  });

// ---------- 各个姿势 ----------
// 站着走：背着口袋，端着破碗
const pStand = (f: PFace, ph: number) => () => {
  g.translate(0, 5);
  pAt(-42, 2, -0.28, () => pSack(), 1.02);
  pLeg(-13, 48, -16 + ph * 7, 66 - Math.max(0, ph) * 5, ph > 0 ? -0.2 : 0);
  pLeg(12, 48, 13 - ph * 7, 66 - Math.max(0, -ph) * 5, ph < 0 ? -0.2 : 0);
  pRobe(ph * 2);
  // 左手拽着肩上的袋口
  pArm(-19, 6, -32, 10, -26, -8);
  pHand(-26, -10);
  pAt(5, -24, 0, () => pHead(f));
  pArm(20, 8, 32, 20, 43, 15);
  line('#e9dfc8', 3, 38, 9, 42, 21);
  pBowl(53, 9, -0.12);
  pHand(48, 15);
};
// 张开口袋往里吸
const pSuck = () => {
  g.translate(0, 7);
  pLeg(-18, 46, -26, 66);
  pLeg(18, 46, 24, 66);
  pRobe();
  pAt(3, -25, 0, () => pHead('suck'));
  pArm(-20, 4, -42, 8, -37, 20);
  pArm(21, 4, 45, 8, 41, 20);
  // 口袋：黑洞洞的口子朝着外面
  pShape(PBAG, PBAG_LO, 5, -36, 22, -43, 46, -34, 68, -12, 74, 14, 74, 36, 68, 45, 46, 40, 22);
  pShape(PBAG_HI, '', 0, -34, 36, -37, 50, -30, 62, -24, 48);
  pShape('#a87c42', '', 0, 40, 42, 34, 64, 12, 70, 26, 56);
  pPatch(-15, 60, 17, 14, -0.1, '#b9566a', '#ffd0c8');
  pPatch(20, 61, 14, 12, 0.2, '#5f8f7c');
  ell(2, 25, 42, 19, PBAG_LO);
  ell(2, 25, 39, 16.4, PBAG_HI);
  ell(2, 26, 34, 13.4, '#2c1a0c');
  ell(2, 29, 25, 8.6, '#120904');
  for (const [r, a, b] of [
    [27, 0.4, 2.2],
    [20, 3.4, 5.2],
    [12, 1, 3],
  ]) {
    g.strokeStyle = '#8a6a40';
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(2, 27, r, r * 0.38, 0, a, b);
    g.stroke();
  }
  pCoin(-11, 23, 5.4, 0.8);
  pCoin(13, 28, 5, 0.6);
  for (const s of [-1, 1]) {
    pHand(2 + s * 38, 23, 8);
    for (const d of [-3, 0, 3]) line(PSKIN_LO, 1.4, 2 + s * 38 + d, 21, 2 + s * 38 + d, 27);
  }
};
// 两手举过头顶：bag 为真连口袋一起画，否则口袋由画面另外甩
const pUp = (bag: boolean) => () => {
  g.translate(0, 8);
  pLeg(-15, 46, -24, 64, 0.1);
  pLeg(16, 46, 25, 64);
  pRobe(-3);
  pArm(-19, 6, -38, -14, -20, -58);
  pArm(20, 6, 42, -14, 14, -60);
  pAt(3, -20, 0.05, () => pHead('yell'));
  pArm(-34, -28, -20, -58);
  pArm(37, -28, 14, -60);
  if (bag) pAt(2, -78, 0.35, () => pSack(), 0.62);
  pHand(-11, -62, 8);
  pHand(8, -63, 8);
};
// 撒欠条：一手一沓，一手往外扬
let pBack = 1; // 贴纸要镜像着用时，字先反过来写
const pIou = () => {
  g.translate(0, 5);
  pAt(-42, 2, -0.28, () => pSack(), 1.02);
  pLeg(-13, 48, -18, 66);
  pLeg(13, 48, 20, 66);
  pRobe(2);
  pArm(-19, 8, -26, 26, -8, 30);
  pAt(4, 28, -0.12, () => {
    for (let i = 3; i >= 0; i--) rect(i ? '#d8c08c' : '#fff3da', -13 + i * 1.6, -9 - i * 2, 25, 18, 1.5);
    pOwe(0, 0, 0.62);
  });
  pHand(-8, 32);
  pAt(5, -24, 0, () => {
    pHead('sly');
    // 耳朵上夹支毛笔
    pAt(34, -9, -1, () => {
      line('#8a4b2a', 4, -14, 0, 13, 0);
      line('#c98a4e', 1.6, -13, -1, 12, -1);
      poly('#2a2030', 13, -3, 22, 0, 13, 3);
    });
  });
  pArm(20, 8, 38, 6, 46, -16);
  for (const [x, y, r] of [
    [57, -30, 0.4],
    [66, -10, 0.9],
    [44, -38, -0.1],
  ])
    pAt(x, y, r, pNote, 0.72);
  pPalm(47, -20, -0.9);
};
// 追着讨钱：前伸一只手，口袋在身后飘
const pBeg = (ph: number) => () => {
  g.translate(0, 5);
  pAt(-46, -6, -1.05, () => pSack(), 0.92);
  g.save();
  g.rotate(0.16);
  pLeg(-10, 44, ph ? -36 : -6, ph ? 52 : 66, ph ? 1.1 : 0.1);
  pLeg(12, 44, ph ? 26 : 38, ph ? 62 : 48, ph ? -0.1 : -0.7);
  pRobe(-8);
  pArm(-18, 6, -34, 4, -36, -12);
  pHand(-36, -13);
  pAt(9, -24, 0, () => pHead('cry'));
  pArm(20, 10, 38, 6, 54, -2);
  line('#e9dfc8', 3, 49, -8, 53, 5);
  pPalm(62, -4, -0.1);
  g.restore();
};
// 一屁股坐下耍赖
const pCry = () => {
  g.translate(0, 10);
  pAt(-46, 22, -0.5, () => pSack(), 0.86);
  pRobe();
  for (const s of [-1, 1]) {
    line('#3c3a4c', 18, s * 14, 46, s * 30, 52);
    line('#5c5a72', 14, s * 14, 46, s * 30, 52);
    line(PSKIN_LO, 10, s * 30, 52, s * 41, 48);
    line(PSKIN, 6.8, s * 30, 52, s * 41, 48);
    g.save();
    g.scale(s, 1);
    pAt(47, 45, -1.2, pShoe);
    g.restore();
  }
  // 两只拳头乱捶
  pArm(-20, 6, -42, 0, -44, -22);
  pArm(21, 6, 45, 4, 50, -16);
  pHand(-44, -25, 8);
  pHand(51, -20, 8);
  pAt(3, -22, -0.1, () => pHead('cry'));
  for (const [x, y, a] of [
    [-34, -36, 3.8],
    [42, -36, 5.6],
    [-36, -8, 3.2],
    [40, -4, 6],
  ])
    line('#8ad0ff', 3.4, x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 8);
};
// 欢欢喜喜被送走
const pBye = () => {
  g.translate(0, 5);
  pAt(-44, 4, -0.4, () => pSack(true), 1);
  for (const [x, y, r] of [
    [-34, 46, 5.4],
    [-46, 54, 4.8],
    [-26, 60, 5],
    [-40, 68, 4.6],
    [-54, 40, 4.4],
  ])
    pCoin(x, y, r, 0.8);
  pLeg(-11, 46, -20, 58, 0.7);
  pLeg(14, 46, 30, 54, -0.5);
  pRobe(5);
  pArm(-19, 6, -36, -4, -34, -24);
  pHand(-34, -27, 8);
  pAt(5, -24, 0.06, () => pHead('joy', true));
  // 挥着一串小鞭炮
  pArm(20, 8, 42, 0, 46, -26);
  g3Strip([['#8a5f22', 2.4]], 47, -30, 60, -34, 62, -18, 58, 6);
  for (let i = 0; i < 5; i++)
    pAt(60 + Math.sin(i * 1.4) * 2, -22 + i * 8, i % 2 ? 0.7 : -0.7, () => {
      rect('#8a1019', -4, -2, 8, 11, 2);
      rect('#e8343c', -3, -1, 6, 9, 1.4);
      rect(GOLD, -3, 0.4, 6, 2);
    });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    line('#ffd35e', 2.6, 58 + Math.cos(a) * 4, 22 + Math.sin(a) * 4, 58 + Math.cos(a) * 10, 22 + Math.sin(a) * 10);
  }
  circ(58, 22, 4, '#fff6c4');
  pHand(47, -29, 8);
};

// ---------- 欠条 ----------
// “欠”字拿笔画写，不等字体下载
const pOwe = (x: number, y: number, k: number) =>
  pAt(
    x,
    y,
    0,
    () => {
      g.scale(pBack, 1);
      line(INK, 2.6, -1, -9, -7, -2);
      line(INK, 2.6, -4, -5, 7, -6, 5, -2);
      line(INK, 2.6, 0, -3, -2, 4, -8, 9);
      line(INK, 2.6, 0, 1, 4, 6, 9, 9);
    },
    k,
  );
const pNote = () => {
  poly('#b48a4e', -12, -16, 13, -16, 12, 17, 6, 15, 0, 17, -7, 15, -12, 17);
  poly('#fff6de', -10.4, -14.4, 11.4, -14.4, 10.4, 14.6, 5, 13, 0, 15, -6, 13, -10.4, 14.6);
  pOwe(0, -3, 0.82);
  line('#b9a884', 1.4, -7, 9, 1, 9);
  // 红手印
  ell(6, 9.4, 3, 3.8, '#e2483f', 0.3);
  arc('#fff6de', 0.8, 6, 9.6, 1.4, 3.4, 6);
};

const PS4 = 176;
Object.assign(SP, {
  poor4: sprite(PS4, PS4, pStand('sad', 0), 3.5),
  poor4Walk: [sprite(PS4, PS4, pStand('sad', -1), 3.5), sprite(PS4, PS4, pStand('sad', 1), 3.5)],
  poor4Daze: sprite(PS4, PS4, pStand('daze', 0), 3.5),
  poor4Pant: sprite(PS4, PS4, pStand('pant', 0), 3.5),
  poor4Suck: sprite(PS4, PS4, pSuck, 3.5),
  poor4Up: sprite(PS4, 224, pUp(true), 3.5),
  poor4Arm: sprite(PS4, 224, pUp(false), 3.5),
  poor4Iou: sprite(PS4, PS4, pIou, 3.5),
  poor4IouL: sprite(
    PS4,
    PS4,
    () => {
      pBack = -1;
      pIou();
      pBack = 1;
    },
    3.5,
  ),
  poor4Beg: sprite(PS4, PS4, pBeg(0), 3.5),
  poor4Beg2: sprite(PS4, PS4, pBeg(1), 3.5),
  poor4Cry: sprite(PS4, PS4, pCry, 3.5),
  poor4Bye: sprite(PS4, PS4, pBye, 3.5),
  poor4Sack: sprite(92, 100, () => pSack(), 3.5),
  poor4Note: sprite(30, 38, pNote, 2),
});
