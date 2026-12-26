// 舞龙姑娘：十七八岁，英气，刘海两条麻花辫，龙角发带，青绿短打绣龙鳞，手举龙珠杆。
// 原点在贴图正中，脚底 y=34，朝右。身子和脸分开：五官走 DG_FACE。
import { g, circ, ell, line, arc, poly, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { rigFaceAt, rigFaceKit, type RigFace } from './hero-face';
import { HK, hkShape, hkBlob, hkCurve, hkDot, hkLimb, hkBlush, hkLeg, hkRoll } from './hero-kit';

const DGC = {
  hair: '#2b2340',
  hairHi: '#4a3f68',
  ink: '#241424',
  mouth: '#c2414e',
  teal: '#22a08c',
  tealLn: '#127063',
  teal2: '#63d0ba',
  dark: '#1d5560',
  darkLn: '#123a44',
};
const dgKit = rigFaceKit({ x: [-6.2, 9], y: 1.6, my: 7.4, ink: DGC.ink, brow: DGC.hair, mouth: DGC.mouth, browW: 2.1 });
// 英气：细长的眉往外扬一点，杏核形的眼，嘴小而自信
export const DG_FACE: RigFace = {
  ...dgKit,
  eye(k, blink) {
    if (blink || (k !== 'bean' && k !== 'big')) return dgKit.eye(k, blink);
    const big = k === 'big' ? 0.6 : 0;
    for (const [x, f] of [
      [-6.2, -1],
      [9, 1],
    ]) {
      ell(x, 1.6, 3.3 + big, 3.7 + big, DGC.ink, -f * 0.3);
      circ(x - 0.8, 0.2, 1.2, '#fff');
    }
  },
  brow(k) {
    if (k !== 'flat') return dgKit.brow(k);
    line(DGC.hair, 2.1, -3.6, -5.8, -9.8, -7.2);
    line(DGC.hair, 2.1, 6.4, -5.8, 12.6, -7.2);
  },
  mouth(k) {
    if (k !== 'open') return dgKit.mouth(k);
    hkBlob(DGC.mouth, '', -2, 7.2, 1.6, 8.6, 6, 6.6, 4.8, 11.4, 1.8, 11.4, -1.2, 11.4, -2, 7.2);
  },
};

// 一条麻花辫：一节节叠下去，末了红绳和发梢
function dgBraid(x: number, y: number, mx: number, my: number, ex: number, ey: number) {
  const at = (t: number) => [
    (1 - t) ** 2 * x + 2 * t * (1 - t) * mx + t * t * ex,
    (1 - t) ** 2 * y + 2 * t * (1 - t) * my + t * t * ey,
  ];
  for (let i = 0; i < 5; i++) {
    const [a, b] = at(i / 5.2),
      [c, d] = at((i + 1) / 5.2),
      r = Math.atan2(d - b, c - a);
    ell((a + c) / 2, (b + d) / 2, 4.6 - i * 0.25, 4 - i * 0.22, DGC.hair, r + (i % 2 ? 0.5 : -0.5));
    arc(DGC.hairHi, 1, (a + c) / 2, (b + d) / 2, 2.2, 3.4, 5);
  }
  const [tx, ty] = at(1),
    [px, py] = at(0.86),
    r = Math.atan2(ty - py, tx - px) - Math.PI / 2;
  g.save();
  g.translate(tx, ty);
  g.rotate(r);
  hkBlob(DGC.hair, '', -2.4, 1, -4, 7, -1, 9.6, 0, 6, 2.6, 9, 3.4, 5, 2.4, 1);
  ell(0, 0, 3.8, 2.2, HK.red);
  poly(HK.red, -2, 0, -6, 4.4, -2.4, 4.6);
  circ(0, 0, 1.2, HK.gold);
  g.restore();
}
// 头：原点在脸正中。变身后也用这一颗
export function dgHeadBase(up = 0, fly = 0, sway = 0) {
  // 后脑勺的头发
  ell(0, -4, 21, 19, DGC.hair);
  hkShape(
    HK.skin,
    HK.skinLn,
    -16.4,
    -4,
    -17,
    7,
    -9,
    14,
    2,
    17.4,
    12,
    15,
    19.6,
    8,
    19.4,
    -4,
    18.6,
    -15,
    11,
    -19,
    1,
    -19,
    -9,
    -19,
    -16,
    -15,
    -16.4,
    -4,
  );
  hkBlush(-10.6, 7);
  hkBlush(13.6, 6.8, 2.8);
  // 齐整又带中分的刘海，鬓发贴着脸
  g.fillStyle = DGC.hair;
  g.beginPath();
  g.moveTo(-17.6, 8);
  g.bezierCurveTo(-24, -16, -10, -23, 1, -22.6);
  g.bezierCurveTo(14, -23, 24, -15, 19.4, 7);
  g.quadraticCurveTo(15.6, 1, 16.4, -8);
  g.quadraticCurveTo(10, -7, 6, -14);
  g.quadraticCurveTo(2, -6.4 + up * 0.4, -8, -8 + up * 0.4);
  g.quadraticCurveTo(-7.4, -10, -8.4, -11);
  g.quadraticCurveTo(-11, -7.4, -14.4, -6);
  g.quadraticCurveTo(-14, 2, -17.6, 8);
  g.fill();
  hkCurve(DGC.hairHi, 1.4, -12, -16, -6, -20, 1, -19);
  dgBraid(
    -16.4,
    4,
    -26 - fly * 6 + sway * 0.6,
    14 - fly * 8,
    -19 - fly * 14 + sway * 1.6,
    25 - fly * 14 + up - Math.abs(sway) * 0.5,
  );
  dgBraid(
    17.6,
    4,
    24 - fly * 2 + sway * 0.5,
    15 - fly * 4,
    19 - fly * 6 + sway * 1.3,
    25 - fly * 6 + up - Math.abs(sway) * 0.4,
  );
}
// 龙角发带
function dgBand(up: number) {
  for (const f of [-1, 1]) {
    g.save();
    g.translate(9 * f, -20);
    g.rotate(f * (0.34 + up * 0.04));
    hkLimb(HK.gold, HK.goldLn, 3.4, 0, 0, 0.6 * f, -6, 2 * f, -10.6);
    hkLimb(HK.gold, HK.goldLn, 2.4, 0.6 * f, -5.4, -3 * f, -8.4);
    circ(2 * f, -10.6, 1.4, '#fff3c4');
    g.restore();
  }
  hkCurve(HK.redLn, 6, -17.6, -13, 0, -24.6, 18, -13);
  hkCurve(HK.red, 4.4, -17.6, -13, 0, -24.6, 18, -13);
  hkDot(0.4, -19, 3.4, HK.gold, HK.goldLn);
  circ(0.4, -19, 1.7, '#3fc2a8');
}
function dgHead(p: HeroPose) {
  g.save();
  g.translate(0.4, -7 - p.br * 0.6 + p.lag * 0.5);
  if (p.k === 'hurt') g.rotate(-0.12);
  // 走起来两条辫子一左一右地甩
  const walk = p.k === 'walk';
  dgHeadBase(p.lag, walk ? p.cape * 0.3 : 0, walk ? Math.sin(p.wave) * 3.4 : 0);
  rigFaceAt(DG_FACE, p);
  dgBand(p.lag);
  g.restore();
}
// 龙珠杆：红金杆子，顶上一颗带火苗的龙珠
export function dgPearl(x: number, y: number, x2: number, y2: number, r = 6.4) {
  hkLimb(HK.red, HK.redLn, 3.4, x, y, x2, y2);
  for (const t of [0.3, 0.55, 0.8]) {
    const a = x + (x2 - x) * t,
      b = y + (y2 - y) * t;
    line(HK.gold, 3.4, a - 0.4, b + 1.2, a + 0.4, b - 1.2);
  }
  // 火苗
  for (const [dx, dy, s] of [
    [-1, -1, 1],
    [1, -0.5, 0.8],
    [0, -1.4, 1.1],
  ])
    hkBlob(
      '#ff8a2e',
      '',
      x2 + dx * r * 0.9,
      y2 + dy * r * 0.3,
      x2 + dx * r * 2.1 * s,
      y2 + dy * r * 0.9 * s,
      x2 + dx * r * 1.1,
      y2 + dy * r * 2 * s,
      x2 + dx * r * 0.2,
      y2 - r * 0.6,
    );
  hkDot(x2, y2, r, HK.gold, HK.goldLn);
  swirl('#e8602a', 1.6, x2 + 0.4, y2 + 0.4, r * 0.62, 1);
  circ(x2 - r * 0.4, y2 - r * 0.45, r * 0.24, '#fff');
}
// 一片龙鳞：下半圆加亮边
function dgScale(x: number, y: number, r: number, c: string, ln: string) {
  g.beginPath();
  g.arc(x, y - 0.6, r, 0, Math.PI);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  arc(ln, 1.2, x, y - 0.6, r, 0, Math.PI);
}
// 青绿短打：下摆绣一排排龙鳞，红腰带
function dgTorso(p: HeroPose) {
  hkShape(
    DGC.teal,
    DGC.tealLn,
    -7,
    9,
    -11,
    11,
    -10,
    16,
    -12.6,
    25,
    -6,
    27,
    6,
    27,
    12.6,
    25,
    10,
    16,
    11,
    11,
    7,
    9,
    3,
    7,
    -3,
    7,
    -7,
    9,
  );
  // 大片的龙鳞：缩小了也认得出
  for (const [y, xs] of [
    [25.6, [-9, -3, 3, 9]],
    [22.4, [-6, 0, 6]],
    [19.6, [-9, -3, 3, 9]],
  ] as [number, number[]][])
    for (const x of xs) dgScale(x, y, 3.4, '#8ae6cf', '#0d5a4e');
  hkCurve(HK.gold, 2, -12, 24.8, 0, 28.4, 12, 24.8);
  hkCurve(HK.gold, 2, -5.4, 9.4, 0, 14, 8.6, 16.6);
  for (const [x, y] of [
    [0.4, 12.6],
    [5, 15.2],
  ]) {
    line(HK.gold, 1.6, x - 2, y + 1.2, x + 2, y - 1.2);
    circ(x, y, 1.1, '#fff3c4');
  }
  hkLimb(HK.red, HK.redLn, 3.4, -10.4, 17.6, 0, 19.2, 10.4, 17.6);
}
// 胳膊：窄袖加护腕
function dgArm(p: HeroPose, i: number, hx: number, hy: number, bone = 4.8, bend = 1) {
  const near = i === 0,
    sx = near ? -8.4 : 9.4,
    sy = 12.6,
    [ex, ey] = rigJoint(sx, sy, hx, hy, bone, bend);
  hkLimb(near ? DGC.teal : '#1c8c7a', DGC.tealLn, 6.2, sx, sy, ex, ey, hx, hy);
  line(HK.red, 6.2, ex + (hx - ex) * 0.45, ey + (hy - ey) * 0.45, ex + (hx - ex) * 0.72, ey + (hy - ey) * 0.72);
  hkDot(hx, hy, 3.2, HK.skin, HK.skinLn);
}
const dgLegs = {
  hip: 22,
  pants: DGC.dark,
  far: '#17444e',
  rim: DGC.darkLn,
  boot: HK.red,
  bootRim: HK.redLn,
  trim: HK.gold,
  wide: 6.6,
};
function dgWhole(p: HeroPose) {
  if (p.k === 'roll')
    return hkRoll({ body: DGC.teal, rim: DGC.tealLn, trim: DGC.teal2, boot: HK.red, bootRim: HK.redLn }, () => {
      dgHeadBase(0, 0.4);
      rigFaceAt(DG_FACE, { ...p, blink: true });
      dgBand(0);
    });
  const walk = p.k === 'walk',
    hurt = p.k === 'hurt',
    sw = walk ? p.arm[0] : 0;
  hkLeg(p, 1, dgLegs);
  hkLeg(p, 0, dgLegs);
  rigUpper(p, 22, () => {
    dgTorso(p);
    dgHead(p);
    // 右手在身侧举杆，肘往下弯一点；胳膊压在辫子上面才接得上
    const up = p.br + (walk ? Math.sin(p.wave) * 1.2 : 0);
    dgArm(p, 1, 22.6, 14 - up * 0.5, 7.8, -1);
    dgPearl(18.5, 30 - up * 0.5, 31 + (hurt ? 2 : 0), -18 - up);
    hkDot(22.6, 14 - up * 0.5, 3.2, HK.skin, HK.skinLn);
    dgArm(p, 0, hurt ? -22 : -19 + sw * 6, hurt ? 10 : 21 - p.br * 0.6 - Math.max(0, sw) * 4);
  });
}

// ---------- 化成金龙时：金红战袍、龙鳞披肩、金龙角冠、辫子扬起 ----------
function dgCrown(up: number) {
  for (const f of [-1, 1]) {
    g.save();
    g.translate(10 * f, -20);
    g.rotate(f * (0.5 + up * 0.04));
    hkLimb('#ffd75e', '#b9781a', 4.2, 0, 0, 0, -8, 2.6 * f, -15);
    hkLimb('#ffd75e', '#b9781a', 3, 0, -6.4, -5 * f, -11.4);
    hkLimb('#ffd75e', '#b9781a', 2.6, 1.2 * f, -10.6, 6.4 * f, -12.4);
    g.restore();
  }
  // 冠面：一排往上蹿的金红鳞尖
  for (const [x, h, c] of [
    [-12, 8, HK.red],
    [12, 8, HK.red],
    [-6.4, 11, '#ff8a2e'],
    [6.4, 11, '#ff8a2e'],
    [0.4, 14, HK.red],
  ] as [number, number, string][])
    hkBlob(c, '', x - 4.6, -18, x - 2, -20 - h * 0.6, x, -20 - h, x + 2, -20 - h * 0.6, x + 4.6, -18);
  hkShape(
    HK.gold,
    HK.goldLn,
    -18,
    -12,
    -14,
    -21,
    -6,
    -23,
    0.4,
    -23,
    7,
    -23,
    15,
    -21,
    18.6,
    -12,
    10,
    -16.6,
    -9,
    -16.6,
    -18,
    -12,
  );
  hkDot(0.4, -20, 4, HK.red, HK.goldLn);
  circ(-0.8, -21.2, 1.3, '#ffd0c4');
  for (const f of [-1, 1]) circ(9 * f, -18.2, 2, '#3fc2a8');
}
function dgGold(p0: HeroPose) {
  if (p0.k === 'roll')
    return hkRoll({ body: HK.red, rim: HK.redLn, trim: HK.gold, boot: HK.gold, bootRim: HK.goldLn }, () => {
      dgHeadBase(0, 0.6);
      rigFaceAt(DG_FACE, { ...p0, blink: true });
      dgCrown(0);
    });
  // 踩着龙头走：腿不迈步，身子跟着龙一起一伏，战袍和辫子往后飘
  const ride = p0.k === 'walk',
    rest = { x: 0, y: 0, toe: 0 },
    p: HeroPose = ride ? { ...p0, step: [rest, rest], bob: Math.sin(p0.wave) * 1.6, sq: 0, lean: 0.09, k: 'walk' } : p0,
    hurt = p.k === 'hurt',
    b = ride ? p.cape : 0.25,
    sw = ride ? Math.sin(p.wave) * 1.6 : 0;
  // 身后两片往外扬的战袍后摆
  rigUpper(p, 22, () => {
    for (const f of [-1, 1])
      hkBlob(
        HK.red,
        HK.redLn,
        6 * f,
        12,
        20 * f,
        14,
        (25 + b * 4) * f - b * 8,
        30 - b * 6 + sw,
        16 * f - b * 6,
        27,
        11 * f - b * 4,
        33,
        4 * f,
        25,
      );
  });
  const legs = {
    hip: 22,
    pants: '#8f1c28',
    far: '#741520',
    rim: '#5a0f18',
    boot: HK.gold,
    bootRim: HK.goldLn,
    trim: HK.red,
    wide: 6.6,
  };
  const stand: HeroPose = ride ? { ...p, k: 'stand' } : p;
  hkLeg(stand, 1, legs);
  hkLeg(stand, 0, legs);
  rigUpper(p, 22, () => {
    // 战袍：红底金边，前襟一片鳞甲
    hkShape(
      HK.red,
      HK.redLn,
      -7,
      9,
      -11,
      11,
      -11,
      17,
      -14.6,
      27.6,
      -7,
      29.6,
      7,
      29.6,
      14.6,
      27.6,
      11,
      17,
      11,
      11,
      7,
      9,
      3,
      7,
      -3,
      7,
      -7,
      9,
    );
    hkCurve(HK.gold, 2.4, -14, 27, 0, 31.6, 14, 27);
    hkBlob(HK.gold, HK.goldLn, -5.4, 18, 0, 19.6, 6.2, 18, 7.6, 26, 0.4, 29.4, -6.8, 26, -5.4, 18);
    for (const [x, y] of [
      [-2.6, 21.4],
      [3.4, 21.4],
      [0.4, 25],
    ])
      dgScale(x, y, 3.2, '#ffe68a', '#a8690f');
    hkLimb(HK.gold, HK.goldLn, 3.6, -10.6, 16.6, 0, 18.4, 10.6, 16.6);
    hkDot(0.4, 18, 2.6, '#3fc2a8', HK.goldLn);
    // 龙鳞披肩
    for (const f of [-1, 1]) {
      for (const [dx, dy, r] of [
        [15, 13.4, 4],
        [11.4, 11.6, 4.8],
        [6.8, 9.8, 4.6],
      ])
        hkDot(dx * f, dy, r, HK.gold, HK.goldLn);
      arc('#b9781a', 1.2, 11.4 * f, 10.6, 2.8, 0.3, 2.85);
      arc('#b9781a', 1.2, 15 * f, 12.4, 2.4, 0.3, 2.85);
    }
    g.save();
    g.translate(0.4, -7 - p.br * 0.6 + p.lag * 0.5);
    if (hurt) g.rotate(-0.12);
    dgHeadBase(p.lag, 0.55 + (ride ? p.cape * 0.25 : 0), ride ? Math.sin(p.wave) * 3 : 0);
    rigFaceAt(DG_FACE, p);
    dgCrown(p.lag);
    g.restore();
    dgArm2(p, 1, 25, 11 - p.br * 0.6, 8.4, -1);
    dgPearl(20, 30, 34, -23 - p.br, 7.4);
    hkDot(25, 11 - p.br * 0.6, 3.2, HK.skin, HK.skinLn);
    dgArm2(p, 0, hurt ? -23 : -19, hurt ? 9 : 21 - p.br * 0.6);
  });
}
function dgArm2(p: HeroPose, i: number, hx: number, hy: number, bone = 5, bend = 1) {
  const near = i === 0,
    sx = near ? -10 : 10,
    sy = 13,
    [ex, ey] = rigJoint(sx, sy, hx, hy, bone, bend);
  hkLimb(HK.red, HK.redLn, 6.6, sx, sy, ex, ey, hx, hy);
  line(HK.gold, 7, ex + (hx - ex) * 0.4, ey + (hy - ey) * 0.4, ex + (hx - ex) * 0.74, ey + (hy - ey) * 0.74);
  hkDot(hx, hy, 3.3, HK.skin, HK.skinLn);
}

// ---------- 跟在身后的青龙（太素）：小龙头、背鳍、龙尾 ----------
const DGD = { body: '#2aa891', ln: '#127063', belly: '#ffe9b0', fin: '#ef5a3c', finLn: '#b8361f' };
// 身子一节，朝右。圆点在原点
function dgSeg() {
  hkBlob(DGD.fin, DGD.finLn, -8, -9, -8, -19, -2, -19, -1, -14, 6, -18, 7, -9);
  // 身节横着长一点，前后两节咬得住，拐弯不露缝
  ell(0, 0, 16.2, 13.2, DGD.ln);
  ell(0, 0, 15.4, 12.4, DGD.body);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 15.4, 12.4, 0, 0, Math.PI * 2);
  g.clip();
  ell(0, 11, 17, 6.6, DGD.belly);
  g.restore();
  for (const [x, y] of [
    [-5, -4],
    [4, -4],
    [-0.5, 2],
  ])
    arc(DGC.teal2, 1.5, x, y - 2, 4, 0.3, 2.85);
}
// 龙头，朝右
function dgDragonHead() {
  // 鬃和角
  for (const [x, y, r] of [
    [-13, -8, 7],
    [-16, 2, 6.4],
    [-12, 11, 5.6],
  ])
    hkDot(x, y, r, DGD.fin, DGD.finLn);
  for (const [x, k] of [
    [-7, -0.5],
    [3, 0.1],
  ]) {
    g.save();
    g.translate(x, -14);
    g.rotate(k - 0.2);
    hkLimb(HK.gold, HK.goldLn, 3.6, 0, 0, -1, -7, -5, -12);
    hkLimb(HK.gold, HK.goldLn, 2.6, -0.8, -6.4, 3.4, -10.4);
    g.restore();
  }
  // 脑袋和往前伸的圆嘴
  hkShape(
    DGD.body,
    DGD.ln,
    -15,
    0,
    -16,
    -16,
    4,
    -20,
    10,
    -9,
    16,
    -8,
    25,
    -7,
    24.6,
    1,
    24,
    7,
    16,
    6,
    10,
    6,
    8,
    16,
    -15,
    16,
    -15,
    0,
  );
  hkBlob(DGD.belly, DGD.ln, -6, 9, 4, 15, 14, 12, 20, 9, 18, 7, 8, 7, -6, 9);
  hkCurve('#8f2430', 2.2, 5, 7.4, 13, 9.6, 20, 6.4);
  poly('#fff', 14.5, 8.4, 17.5, 7.6, 16.6, 11.4);
  hkDot(21.4, -4, 2.6, DGD.body, DGD.ln);
  circ(21.8, -4.4, 1, DGD.ln);
  // 眼睛、眉、须
  hkDot(1.6, -7, 5, '#fff', DGD.ln);
  circ(3, -6.6, 2.9, DGC.ink);
  circ(2, -7.8, 1, '#fff');
  hkCurve(DGD.fin, 3, -5, -13, 1, -16.6, 9, -12.6);
  hkCurve(HK.gold, 1.6, 17, 3, 28, 6, 27, 15);
  hkCurve(HK.gold, 1.6, 11, 3.6, 12, 16, 4, 20);
  ell(-2, 3.4, 3.4, 2, HK.blush);
}
function dgDragonTail() {
  for (const [a, l] of [
    [-0.7, 1],
    [0, 1.3],
    [0.7, 1],
  ]) {
    g.save();
    g.rotate(a);
    hkBlob(DGD.fin, DGD.finLn, -2, -5, -12 * l, -9, -21 * l, 0, -12 * l, 3, -2, 5);
    g.restore();
  }
  hkDot(2, 0, 8, DGD.body, DGD.ln);
  arc(DGC.teal2, 1.5, 3, -2, 4, 0.3, 2.85);
}
// 朝右画，原点在身子正中；接龙在 roles-draw.ts
SP.scale = sprite(36, 44, dgSeg);
SP.dgHead = sprite(64, 60, dgDragonHead);
SP.dgTail = sprite(52, 40, dgDragonTail);
RIG.dragon = { w: 100, h: 100, still: [-45, 41], stride: 84, face: DG_FACE, draw: dgWhole };
RIG.dragon2 = { w: 116, h: 116, still: [-49, 41], stride: 84, face: DG_FACE, draw: dgGold };
