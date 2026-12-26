// 打铁花匠和火树银花：四十来岁，精瘦黝黑，方下巴、短络腮胡，眼神稳，嘴角带笑。
// 原点在贴图正中，脚底 y=34，朝右。
import { g, circ, ell, line, arc, poly, rect } from './gfx';
import { hash } from './util';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { rigFaceAt, rigFaceKit, type RigFace } from './hero-face';
import { HK, hkShape, hkBlob, hkCurve, hkDot, hkLimb, hkBlush, hkLeg, hkRoll } from './hero-kit';

const THC = {
  skin: '#e6a878',
  skinLn: '#b9784c',
  hair: '#2a1c1a',
  ink: '#1f1212',
  mouth: '#a03a36',
  vest: '#35506b',
  vestLn: '#213349',
  apron: '#9a5a30',
  apronLn: '#6b3a1c',
  straw: '#eec463',
  strawLn: '#ae7f2c',
  wood: '#8a5430',
};
const thKit = rigFaceKit({ x: [-6, 9], y: 0.6, my: 7.6, ink: THC.ink, brow: THC.hair, mouth: THC.mouth, browW: 3.4 });
// 沉稳：又平又粗的眉，小而圆的眼，嘴角一边带笑
export const TH_FACE: RigFace = {
  ...thKit,
  eye(k, blink) {
    if (blink || k !== 'bean') return thKit.eye(k, blink);
    for (const x of [-6, 9]) {
      ell(x, 0.8, 2.7, 3, THC.ink);
      circ(x - 0.8, -0.2, 0.95, '#fff');
    }
  },
  brow(k) {
    if (k !== 'flat') return thKit.brow(k);
    line(THC.hair, 3.4, -9.4, -5.6, -3, -5.4);
    line(THC.hair, 3.4, 5.8, -5.4, 12.2, -5.6);
  },
  mouth(k) {
    if (k !== 'open') return thKit.mouth(k);
    hkBlob(THC.mouth, '', -2.4, 7.4, 2, 8.8, 7, 6, 6, 10.8, 2.6, 11.2, -1, 11.4, -2.4, 7.4);
  },
};

// 头：原点在脸正中。变身后也用这一颗
export function thHeadBase() {
  hkDot(-17.4, 1, 3.8, THC.skin, THC.skinLn);
  // 方下巴的脸
  hkShape(
    THC.skin,
    THC.skinLn,
    -17,
    -6,
    -17.6,
    6,
    -16,
    13,
    -8,
    16.6,
    -2,
    18,
    8,
    18,
    13,
    16,
    19,
    12,
    20,
    5,
    19.4,
    -6,
    18,
    -17,
    10,
    -18,
    0,
    -18,
    -9,
    -18,
    -16.4,
    -15,
    -17,
    -6,
  );
  // 短鬓角连着络腮胡，嘴周围留出来
  hkShape(
    THC.hair,
    '',
    -17.6,
    -8,
    -18.4,
    6,
    -15,
    15.6,
    -7,
    17.8,
    -1,
    19.6,
    8,
    19.6,
    13,
    17.6,
    18,
    15,
    20.4,
    9,
    19.8,
    -7,
    18,
    -6,
    17.6,
    2,
    16.6,
    8,
    12,
    13,
    7,
    17,
    -2,
    16.6,
    -8,
    15,
    -13,
    10,
    -15.6,
    4,
    -15.6,
    -1,
    -16,
    -5,
    -17.6,
    -8,
  );
  hkBlush(-10.8, 5.6, 2.8, '#d9604a66');
  hkBlush(13.8, 5.4, 2.2, '#d9604a66');
  // 短头发
  hkShape(
    THC.hair,
    '',
    -18,
    -5,
    -20,
    -20,
    -6,
    -22,
    2,
    -22,
    14,
    -22,
    21,
    -16,
    19.6,
    -5,
    16,
    -12,
    8,
    -13,
    0,
    -13,
    -8,
    -13,
    -14,
    -12,
    -18,
    -5,
  );
}
// 草帽：宽檐圆顶，编织纹，几个烧焦的小洞
function thHat(up: number) {
  g.save();
  g.translate(0.6, -12 + up * 0.5);
  g.rotate(-0.05);
  hkBlob(
    THC.straw,
    THC.strawLn,
    -25,
    0,
    -18,
    -4.6,
    -13,
    -5,
    -12,
    -18,
    1,
    -18,
    13.6,
    -18,
    14.6,
    -5,
    20,
    -4.6,
    26,
    0,
    14,
    4.6,
    0,
    4.2,
    -14,
    4.6,
    -25,
    0,
  );
  // 帽顶和帽檐的编织纹
  for (const y of [-13.4, -10]) hkCurve(THC.strawLn, 0.9, -11, y + 1.4, 0, y - 1.6, 12, y + 1.4);
  for (let i = -5; i <= 5; i++) line(THC.strawLn, 0.8, i * 4.4, -0.4, i * 4.8 + 1.6, 3);
  hkCurve('#8a2f20', 3.4, -13.4, -5, 0, -2, 15, -5);
  // 烧焦的小洞：不规则的焦斑带一圈焦边
  for (const [x, y, k] of [
    [-7, -12, 1],
    [-19, -0.4, 0.85],
    [16, 1, 0.6],
  ]) {
    ell(x, y, 2.6 * k, 1.9 * k, '#b0742c', 0.5);
    ell(x + 0.3, y, 1.4 * k, 0.9 * k, '#3a2014', -0.6);
    circ(x - 1.8 * k, y + 1.2 * k, 0.6 * k, '#3a2014');
  }
  g.restore();
}
// 长柄铁勺：木柄、铁勺头，勺里红亮的铁水。(x,y) 到 (x2,y2) 是柄，r 是勺头大小
function thLadle(x: number, y: number, x2: number, y2: number, r: number) {
  hkLimb(THC.wood, '#5a3218', 3.4, x, y, x2 - r * 0.6, y2 + r * 0.5);
  line('#4a5258', 4.6, x + (x2 - x) * 0.72, y + (y2 - y) * 0.72, x2 - r * 0.6, y2 + r * 0.5);
  hkBlob(
    '#4a5258',
    '#2a3034',
    x2 - r,
    y2 - r * 0.2,
    x2 - r * 0.9,
    y2 + r,
    x2,
    y2 + r,
    x2 + r * 0.9,
    y2 + r,
    x2 + r,
    y2 - r * 0.2,
  );
  ell(x2, y2 - r * 0.2, r, r * 0.46, '#2a3034');
  ell(x2, y2 - r * 0.24, r * 0.84, r * 0.34, '#ff6a1e');
  ell(x2 - r * 0.1, y2 - r * 0.3, r * 0.52, r * 0.2, '#ffd34a');
  ell(x2 - r * 0.2, y2 - r * 0.34, r * 0.22, r * 0.1, '#fffbe0');
  // 冒起来和滴下去的铁花
  for (const [dx, dy, s] of [
    [-0.5, -1.1, 0.16],
    [0.2, -1.6, 0.2],
    [0.8, -1, 0.13],
    [1.05, 0.9, 0.17],
  ]) {
    circ(x2 + dx * r, y2 + dy * r, r * s + 0.6, '#ff7a1e');
    circ(x2 + dx * r, y2 + dy * r, r * s * 0.6, '#fff0a0');
  }
}
// 胳膊：精瘦结实，露着
function thArm(p: HeroPose, i: number, hx: number, hy: number) {
  const near = i === 0,
    sx = near ? -9 : 9,
    sy = 11.6,
    [ex, ey] = rigJoint(sx, sy, hx, hy, 5.4, near ? -1 : 1);
  hkLimb(near ? THC.skin : '#d8986a', THC.skinLn, 6.2, sx, sy, ex, ey, hx, hy);
  ell((sx + ex) / 2, (sy + ey) / 2, 3.8, 3.4, near ? THC.skin : '#d8986a');
  line('#8a2f20', 6.4, ex + (hx - ex) * 0.55, ey + (hy - ey) * 0.55, ex + (hx - ex) * 0.72, ey + (hy - ey) * 0.72);
  hkDot(hx, hy, 3.5, near ? THC.skin : '#d8986a', THC.skinLn);
}
function thTorso(vest: string, vestLn: string, trim: string) {
  // 短褂敞着一点领口
  hkShape(
    vest,
    vestLn,
    -7,
    8,
    -11,
    9,
    -10,
    15,
    -11,
    24,
    -5,
    25.6,
    5,
    25.6,
    11,
    24,
    10,
    15,
    11,
    9,
    7,
    8,
    3,
    6,
    -3,
    6,
    -7,
    8,
  );
  poly(THC.skin, -4, 7.6, 1, 14, 6, 7.6);
  // 皮围裙：背带、缝线、口袋
  line(THC.apronLn, 2, -6, 8, -5.4, 16);
  line(THC.apronLn, 2, 7, 8, 6.4, 16);
  hkShape(
    THC.apron,
    THC.apronLn,
    -7.4,
    14,
    -3,
    15,
    3,
    15,
    8.4,
    14,
    10.4,
    20,
    11.6,
    25,
    11,
    28,
    4,
    30,
    -4,
    30,
    -10.6,
    28,
    -10.6,
    25,
    -10,
    20,
    -7.4,
    14,
  );
  hkCurve('#d9a066', 0.9, -8.4, 25.6, 0.4, 29, 9.4, 25.6);
  rect(THC.apronLn, -4.4, 19.4, 9.6, 5.6, 1.6);
  rect('#b06c3c', -3.6, 20.4, 8, 3.8, 1.2);
  hkLimb(trim, THC.apronLn, 2.6, -9.6, 17, 0, 18.4, 10, 17);
  circ(-5.6, 14.8, 1.1, HK.gold);
  circ(6.6, 14.8, 1.1, HK.gold);
}
const thLegs = {
  hip: 22,
  pants: '#4a3a36',
  far: '#3b2e2b',
  rim: '#2a201e',
  boot: '#3a2c2a',
  bootRim: '#20161a',
  trim: '#b98a5a',
  wide: 6.6,
};
// 稳重的走法：起伏和压扁都收一半
const thSteady = (p: HeroPose): HeroPose => ({ ...p, bob: p.bob * 0.5, sq: p.sq * 0.5, lean: p.lean * 0.7 });
function thRoll(p: HeroPose, o: Parameters<typeof hkRoll>[0], hat: () => void) {
  hkRoll(o, () => {
    thHeadBase();
    rigFaceAt(TH_FACE, { ...p, blink: true });
    hat();
  });
}
function thWhole(p0: HeroPose) {
  if (p0.k === 'roll')
    return thRoll(p0, { body: THC.vest, rim: THC.vestLn, trim: THC.apron, boot: '#3a2c2a', bootRim: '#20161a' }, () =>
      thHat(0),
    );
  const p = thSteady(p0),
    hurt = p.k === 'hurt',
    sw = p.k === 'walk' ? p.arm[0] : 0;
  rigUpper(p, 22, () => thArm(p, 1, 16.4, 17 - p.br * 0.5));
  hkLeg(p, 1, thLegs);
  hkLeg(p, 0, thLegs);
  rigUpper(p, 22, () => {
    thTorso(THC.vest, THC.vestLn, '#8a2f20');
    // 搭在肩上的毛巾
    hkShape(
      HK.white,
      HK.whiteLn,
      -12.6,
      9,
      -10,
      6,
      -5,
      7,
      -4.4,
      9,
      -5.4,
      14,
      -5.8,
      18,
      -5.6,
      21,
      -8,
      21.6,
      -10,
      21.6,
      -12.4,
      21,
      -12,
      16,
      -13.6,
      12,
      -12.6,
      9,
    );
    line('#3f77b8', 1.6, -11.6, 17.4, -6, 17.6);
    line('#3f77b8', 1, -11.6, 19.4, -6, 19.6);
    g.save();
    g.translate(0.4, -7 - p.br * 0.6 + p.lag * 0.5);
    if (hurt) g.rotate(-0.11);
    thHeadBase();
    rigFaceAt(TH_FACE, p);
    thHat(p.lag);
    g.restore();
    thLadle(10, 29, 28.4, -2 - p.br, 8);
    hkDot(16.4, 17 - p.br * 0.5, 3.5, THC.skin, THC.skinLn);
    thArm(p, 0, hurt ? -20 : -14.6 + sw * 6, hurt ? 11 : 21 - p.br * 0.6 - Math.max(0, sw) * 4);
  });
}

// ---------- 火树银花 ----------
// 一段由粗到细的枝
function thBranch(c: string, w0: number, w1: number, p: number[]) {
  const [x0, y0, cx, cy, x1, y1] = p;
  g.fillStyle = c;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48,
      u = 1 - t;
    circ(
      u * u * x0 + 2 * u * t * cx + t * t * x1,
      u * u * y0 + 2 * u * t * cy + t * t * y1,
      (w0 + (w1 - w0) * t) / 2,
      c,
    );
  }
}
// 铁水在夜空里炸开的一蓬：长短不一的金丝往外射，梢上往下坠
function thBurst(x: number, y: number, r: number, seed: number) {
  const n = Math.round(r * 0.9) + 5;
  for (let j = 0; j < n; j++) {
    const a = ((j + hash(seed, j) * 0.7) / n) * Math.PI * 2,
      l = r * (0.55 + 0.65 * hash(j, seed + 3)),
      ex = x + Math.cos(a) * l,
      ey = y + Math.sin(a) * l + l * 0.22;
    hkCurve(
      j % 3 ? '#ffb52e' : '#ff7a1e',
      1.3,
      x + Math.cos(a) * l * 0.25,
      y + Math.sin(a) * l * 0.25,
      x + Math.cos(a) * l * 0.75,
      y + Math.sin(a) * l * 0.7,
      ex,
      ey,
    );
    circ(ex, ey, 0.8 + hash(j, seed) * 1.1, j % 2 ? '#fff0a0' : '#ffc23a');
  }
  circ(x, y, r * 0.2, '#fff6c8');
}
// 一蓬蓬铁花的位置和大小；画面里枝头迸的火星也从这儿出（morph-smith-draw.ts）
const TH_BURSTS = [
  [-2, -48, 15],
  [-33, -35, 13],
  [29, -41, 14],
  [-19, -55, 8.6],
  [14, -59, 9.6],
  [-42, -10, 8],
  [41, -17, 9.4],
  [-14, -28, 6],
  [20, -22, 5],
];
// 整棵树放大多少、以哪儿为准
const TH_GROW = 1.22,
  TH_BASE = 16;
export const SMITH_TIPS = TH_BURSTS.map(([x, y]) => [x * TH_GROW, TH_BASE + (y - TH_BASE) * TH_GROW]);
function thTree(sway: number) {
  const br = [
    [0, 8, -4, -22, -2, -44],
    [-1, -10, -18, -18, -31, -34],
    [1, -16, 18, -24, 27, -40],
    [-2, -28, -16, -40, -19, -54],
    [0, -32, 10, -44, 13, -58],
    [-1, 0, -24, -2, -40, -10],
    [1, -2, 24, -8, 39, -16],
  ];
  for (const [c, k] of [
    ['#8a3a1a', 1.6],
    ['#e8822a', 1],
    ['#ffd66a', 0.42],
  ] as [string, number][])
    br.forEach((b, i) => thBranch(c, (i ? 4.6 : 8.4) * k, 1.2 * k, b));
  TH_BURSTS.forEach(([x, y, r], i) => thBurst(x + sway * (i % 3 === 0 ? 1 : -0.6), y, r, i + 2));
  // 零星落下的金点
  for (let i = 0; i < 26; i++) {
    const x = -46 + hash(i, 71) * 92,
      y = -56 + hash(i, 72) * 56;
    circ(x, y, 0.6 + hash(i, 73) * 0.9, i % 2 ? '#ffd66a' : '#ff9a2e');
  }
}

// 草帽烧成的火焰斗笠：宽檐圆顶，顶上几朵卷火，檐下一圈往下滴金火星
function thFireHat(up: number) {
  g.save();
  g.translate(0.6, -12 + up * 0.5);
  g.rotate(-0.05);
  for (const [x, h, c] of [
    [-9, 9, '#ff6a1e'],
    [10, 8, '#ff6a1e'],
    [-2, 12, '#ff8a2e'],
    [5, 10, '#ffa62e'],
  ] as [number, number, string][])
    hkBlob(
      c,
      '',
      x - 6,
      -13,
      x - 7,
      -18 - h * 0.4,
      x - 1,
      -15 - h,
      x - 1,
      -18 - h * 0.3,
      x + 3,
      -18,
      x + 7,
      -16,
      x + 6,
      -12,
    );
  // 檐下滴落的金火星
  for (let i = -6; i <= 6; i++) {
    const x = i * 4.7,
      y = 5.6 - Math.abs(i) * 0.5,
      l = (i % 2 ? 3 : 6) + hash(i + 9, 5) * 2;
    if (Math.abs(i) < 4) continue; // 脸前面不挂
    line('#ff9a2e', 1.3, x, y - 2, x, y + l);
    circ(x, y + l + 1, 1.6, '#ffd34a');
    circ(x, y + l + 0.6, 0.7, '#fffbe0');
  }
  hkBlob(
    '#d9952e',
    '#9a4a14',
    -29,
    0,
    -20,
    -5,
    -13.6,
    -5.6,
    -12,
    -19,
    1,
    -19,
    13.6,
    -19,
    15,
    -5.6,
    22,
    -5,
    30,
    0,
    16,
    5.4,
    0,
    4.6,
    -15,
    5.4,
    -29,
    0,
  );
  for (const y of [-14, -10.4]) hkCurve('#9a4a14', 0.9, -11, y + 1.4, 0, y - 1.6, 12, y + 1.4);
  for (let i = -5; i <= 5; i++) line('#9a4a14', 0.8, i * 5, -0.4, i * 5.4 + 1.6, 3);
  // 烧红的檐边
  hkCurve('#ff5a1e', 3.2, -28, 0.4, -14, 6, 0, 4.8, 15, 6, 29, 0.4);
  hkCurve('#ffd34a', 1.3, -28, 0.4, -14, 6, 0, 4.8, 15, 6, 29, 0.4);
  hkCurve('#a8261a', 3.6, -13.6, -5.6, 0, -2.6, 15, -5.6);
  circ(0.8, -4.2, 2.4, HK.gold);
  g.restore();
}
function thBloom(p0: HeroPose) {
  if (p0.k === 'roll')
    return thRoll(p0, { body: '#8a2418', rim: '#5a140c', trim: HK.gold, boot: '#7a2a1a', bootRim: '#48140c' }, () =>
      thFireHat(0),
    );
  const p = thSteady(p0),
    hurt = p.k === 'hurt',
    sw = p.k === 'walk' ? p.arm[0] : 0;
  rigUpper(p, 22, () => {
    thArm(p, 1, 17, 14 - p.br * 0.5);
  });
  // 火红短披风，下摆一圈火舌
  const sway = p.k === 'walk' ? Math.sin(p.wave) * 1.6 - p.cape * 3 : 0;
  rigUpper(p, 22, () => {
    for (const f of [-1, 1]) {
      hkBlob(
        '#c5281e',
        '#7a140c',
        7 * f,
        8,
        17 * f,
        11,
        21 * f + sway,
        27,
        17 * f + sway,
        25,
        16 * f + sway,
        32,
        12 * f + sway,
        27,
        8 * f,
        31,
        5 * f,
        20,
      );
      hkCurve('#ffb52e', 1.8, 10 * f, 11, 17 * f, 16, 19 * f + sway, 24);
    }
  });
  const legs = {
    ...thLegs,
    pants: '#5a2a20',
    far: '#48201a',
    rim: '#30140f',
    boot: '#7a2a1a',
    bootRim: '#48140c',
    trim: HK.gold,
  };
  hkLeg(p, 1, legs);
  hkLeg(p, 0, legs);
  rigUpper(p, 22, () => {
    thTorso('#8a2418', '#5a140c', HK.gold);
    hkCurve(HK.gold, 1.8, -10.6, 24, 0, 27, 10.6, 24);
    hkCurve(HK.gold, 2, -5, 7.6, -3, 11, 1, 14, 4, 11, 6.6, 7.6);
    g.save();
    g.translate(0.4, -7 - p.br * 0.6 + p.lag * 0.5);
    if (hurt) g.rotate(-0.11);
    thHeadBase();
    rigFaceAt(TH_FACE, p);
    thFireHat(p.lag);
    g.restore();
    // 更大更沉的勺，铁水甩出一道弧
    thLadle(8, 30, 31, -5 - p.br, 11.4);
    hkCurve('#ff8a1e', 3, 36, -12, 46, -24, 40, -36);
    hkCurve('#ffe27a', 1.3, 36, -12, 46, -24, 40, -36);
    for (const [x, y, r] of [
      [46, -20, 1.8],
      [44, -30, 1.3],
      [34, -36, 1.6],
    ])
      circ(x, y, r, '#ffd34a');
    hkDot(17, 14 - p.br * 0.5, 3.6, THC.skin, THC.skinLn);
    thArm(p, 0, hurt ? -22 : -15 + sw * 6, hurt ? 9 : 20 - p.br * 0.6 - Math.max(0, sw) * 4);
  });
}
function thBack(p: HeroPose) {
  if (p.k === 'roll') return;
  // 一层暖光，铁花才亮得起来
  const q = g.createRadialGradient(0, -26, 4, 0, -26, 54);
  q.addColorStop(0, 'rgba(255,170,50,.55)');
  q.addColorStop(1, 'rgba(255,120,30,0)');
  circ(0, -26, 54, q);
  rigUpper(thSteady(p), 22, () => {
    g.save();
    g.translate(0, TH_BASE);
    g.scale(TH_GROW, TH_GROW);
    g.translate(0, -TH_BASE);
    thTree(p.k === 'walk' ? Math.sin(p.wave) * 1.2 : p.br * 0.6);
    g.restore();
  });
}
RIG.smith = { w: 100, h: 96, still: [-43, 41], stride: 84, face: TH_FACE, draw: thWhole };
RIG.smith2 = { w: 136, h: 176, still: [-88, 41], stride: 84, face: TH_FACE, back: thBack, draw: thBloom };
