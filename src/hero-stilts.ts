// 高跷艺人和彩云仙人：二十出头，旦角妆，鹅蛋脸，眼尾飞红、额心花钿、高髻插花。
// 原点在贴图正中，高跷脚底 y=34，朝右。左右两边颜色一样，转身不会对调。
import { g, circ, ell, line, arc, poly } from './gfx';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { rigFaceAt, rigFaceKit, type RigFace } from './hero-face';
import { HK, hkShape, hkBlob, hkCurve, hkDot, hkLimb, hkBlush, hkRoll } from './hero-kit';

const GQC = {
  hair: '#1f1a33',
  hairHi: '#453b66',
  ink: '#241424',
  mouth: '#d0334f',
  purple: '#8d5bb8',
  purpleLn: '#62388c',
  lilac: '#c3a2e6',
  pink: '#ff9fbc',
  pinkLn: '#d76a8c',
  rose: '#e8547c',
  wood: '#b8743c',
  woodLn: '#80491f',
};
const gqKit = rigFaceKit({ x: [-5.8, 8.6], y: 1.8, my: 8, ink: GQC.ink, brow: GQC.hair, mouth: GQC.mouth, browW: 1.6 });
// 旦角：细弯的柳叶眉，樱桃小口
export const GQ_FACE: RigFace = {
  ...gqKit,
  brow(k) {
    if (k !== 'flat') return gqKit.brow(k);
    hkCurve(GQC.hair, 1.6, -9.6, -5.2, -6.4, -8.6, -2.6, -6.6);
    hkCurve(GQC.hair, 1.6, 5.4, -6.6, 9.2, -8.6, 12.4, -5.2);
  },
  mouth(k) {
    if (k !== 'open') return gqKit.mouth(k);
    hkBlob(GQC.mouth, '', -0.8, 8.4, 0.2, 7, 1.7, 8.2, 3.2, 7, 4.2, 8.4, 3, 11.8, 1.7, 11.8, 0.4, 11.8, -0.8, 8.4);
  },
};

// 桃花：五瓣
function gqBloom(x: number, y: number, r: number, c = GQC.pink, rot = 0) {
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2 - Math.PI / 2;
    circ(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, c);
  }
  circ(x, y, r * 0.36, '#ffe38a');
}
// 头：原点在脸正中。彩云仙人也用这一颗
export function gqHeadBase(up = 0) {
  // 高髻和两鬓
  ell(0.4, -23, 10.6, 10, GQC.hair);
  hkCurve(GQC.hairHi, 1.5, -6, -26, -1, -31, 6, -28.6);
  for (const f of [-1, 1]) ell(10.6 * f, -19, 6, 5.4, GQC.hair);
  ell(0, -3, 19.6, 19, GQC.hair);
  // 鹅蛋脸：比别人窄一点、下巴尖一点
  hkShape(
    HK.skin,
    HK.skinLn,
    -15.4,
    -4,
    -15.6,
    8,
    -7,
    17.6,
    2,
    18,
    11,
    17.6,
    18.8,
    8,
    18.2,
    -4,
    17.6,
    -15,
    10,
    -18.6,
    1,
    -18.6,
    -8,
    -18.6,
    -15,
    -15,
    -15.4,
    -4,
  );
  // 眼尾飞红
  ell(-10.4, 0.2, 4.6, 2.6, '#f2577a66', 0.5);
  ell(13.4, 0.2, 4, 2.6, '#f2577a66', -0.5);
  hkBlush(-9.6, 8, 3);
  hkBlush(12.6, 7.8, 2.6);
  // 额发：三个小弯，贴出旦角的轮廓
  g.fillStyle = GQC.hair;
  g.beginPath();
  g.moveTo(-17, 6);
  g.bezierCurveTo(-23, -18, -10, -22.4, 1, -22);
  g.bezierCurveTo(13, -22.4, 24, -16, 18.6, 6);
  g.quadraticCurveTo(13.6, 4, 15.4, -5);
  g.quadraticCurveTo(12.6, -12, 8, -10.6);
  g.quadraticCurveTo(5.4, -15.4, 1.2, -13.4);
  g.quadraticCurveTo(-3, -15.6, -6, -10.8);
  g.quadraticCurveTo(-11, -12, -12.6, -5);
  g.quadraticCurveTo(-13, 3, -17, 6);
  g.fill();
  // 鬓边垂下的两缕
  for (const f of [-1, 1]) hkCurve(GQC.hair, 2.6, 15.6 * f + 1, 0, 19 * f, 11, 15 * f + 0.6, 17 + up);
  // 额心花钿
  for (const [dx, dy, a] of [
    [0, -2.2, 0],
    [-2.2, 0, 1.57],
    [2.2, 0, 1.57],
  ])
    ell(1.4 + dx, -8.4 + dy, 1.1, 1.9, GQC.rose, a);
  circ(1.4, -8.4, 0.9, '#ffe38a');
}
// 平时的花簪：髻上一朵大桃花、两朵小的，一支步摇
function gqPins(up: number) {
  gqBloom(-10, -20.6, 6.4);
  gqBloom(9.6, -22.4, 4.6, '#ffd0de', 0.6);
  gqBloom(13.6, -16, 3.4, GQC.pink, 0.2);
  hkLimb(HK.gold, HK.goldLn, 2, 4, -28, 15, -31);
  hkDot(15.4, -31, 2.4, GQC.rose, HK.goldLn);
  for (const dx of [-2, 1.6]) {
    line(HK.gold, 1, 15.4 + dx * 0.4, -29, 15.4 + dx, -23 + up);
    circ(15.4 + dx, -22.4 + up, 1.5, HK.gold);
  }
}
// 高跷腿：人的小腿绑在木跷上，缠彩带。i 为 0 是靠前那条
function gqStilt(p: HeroPose, i: number, top: number) {
  const near = i === 0,
    st = p.step[i],
    walk = p.k === 'walk',
    hx = near ? -4.6 : 5.2,
    fx = walk ? (near ? -2.4 : 2.6) + st.x * 9 : near ? -7.4 : 8,
    fy = 31.6 - st.y * 6,
    hy = top + p.bob * 0.7,
    [kx, ky] = rigJoint(hx, hy, fx, fy, (fy - hy) / 2 + (walk ? 0.5 : 0.3), 1);
  hkLimb(near ? GQC.wood : '#9a5e30', GQC.woodLn, 3.6, hx, hy, kx, ky, fx, fy);
  // 一道一道缠上去的彩带
  for (const [t, c] of [
    [0.2, GQC.rose],
    [0.45, HK.gold],
    [0.7, GQC.rose],
  ] as [number, string][]) {
    const x = kx + (fx - kx) * t,
      y = ky + (fy - ky) * t;
    line(c, 2.4, x - 2.6, y - 1.2, x + 2.6, y + 1.2);
  }
  g.save();
  g.translate(fx, fy);
  g.rotate(st.toe);
  hkShape(
    GQC.wood,
    GQC.woodLn,
    -4,
    -0.8,
    -3,
    -2,
    4,
    -2,
    5.6,
    -0.8,
    6,
    2.4,
    5,
    2.4,
    0,
    2.4,
    -4,
    2.4,
    -4,
    2.4,
    -4.6,
    2.4,
    -4.4,
    0,
    -4,
    -0.8,
  );
  g.restore();
}
// 长水袖：从手里垂下去再甩开一道弯
function gqSleeve(p: HeroPose, f: number, hx: number, hy: number) {
  const w = p.k === 'walk' ? Math.sin(p.wave + (f > 0 ? 1 : 0)) * 2 : p.br * 0.6,
    b = p.k === 'walk' ? p.cape : 0,
    ex = hx + 13 * f - b * 9,
    ey = hy + 17 - b * 8 + w;
  hkBlob(
    HK.white,
    '#d9c4dd',
    hx - 2 * f,
    hy - 2,
    hx + 9 * f - b * 3,
    hy + 2,
    hx + 6 * f - b * 5,
    hy + 11,
    hx + 7 * f - b * 7,
    hy + 18,
    ex + 4 * f,
    ey,
    ex - 2 * f,
    ey - 8,
    hx + 2 * f,
    hy + 14,
    hx + 2 * f,
    hy + 9,
    hx - 4 * f,
    hy + 4,
    hx - 2 * f,
    hy - 2,
  );
  hkCurve(GQC.lilac, 2, hx + 7 * f - b * 7, hy + 17, ex + 2 * f, ey - 1, ex + 1 * f, ey - 2);
}
function gqArm(p: HeroPose, i: number, hx: number, hy: number) {
  const near = i === 0,
    f = near ? -1 : 1,
    sx = 8 * f,
    sy = -1,
    [ex, ey] = rigJoint(sx, sy, hx, hy, 4.6, f);
  hkLimb(GQC.purple, GQC.purpleLn, 6.4, sx, sy, ex, ey, hx, hy);
  gqSleeve(p, f, hx, hy);
  hkDot(hx, hy, 3, HK.skin, HK.skinLn);
}
// 踩跷的人重心高：整个人绕着脚下左右晃
function gqSway(p: HeroPose, k: number, fn: () => void) {
  g.save();
  g.translate(0, 34);
  g.rotate(p.k === 'walk' ? Math.sin(p.wave) * k : p.k === 'hurt' ? -0.09 : 0);
  g.translate(0, -34);
  fn();
  g.restore();
}
function gqWhole(p: HeroPose) {
  if (p.k === 'roll')
    return hkRoll(
      { body: GQC.purple, rim: GQC.purpleLn, trim: GQC.pink, boot: GQC.wood, bootRim: GQC.woodLn },
      () => {
        gqHeadBase();
        rigFaceAt(GQ_FACE, { ...p, blink: true });
        gqPins(0);
      },
      () => {
        for (const f of [-1, 1]) hkLimb(GQC.wood, GQC.woodLn, 3.6, 0, 6, 25 * f, 21);
      },
    );
  gqSway(p, 0.05, () => gqStand(p));
}
function gqStand(p: HeroPose) {
  const sw = p.k === 'walk' ? p.arm[0] : 0,
    hurt = p.k === 'hurt';
  gqStilt(p, 1, 1);
  gqStilt(p, 0, 1);
  rigUpper(p, 4, () => {
    g.translate(0, -8);
    // 短裙两层，露出高跷
    hkBlob(
      GQC.pink,
      GQC.pinkLn,
      -8,
      5,
      -13,
      10,
      -15.6,
      17,
      -9,
      15,
      -5.4,
      19.6,
      0,
      16.4,
      5.4,
      19.6,
      9,
      15,
      15.6,
      17,
      13,
      10,
      8,
      5,
    );
    hkBlob(GQC.lilac, GQC.purpleLn, -8, 4, -10, 7, -11.6, 12, -5.6, 10.4, 0, 13.6, 5.6, 10.4, 11.6, 12, 10, 7, 8, 4);
    // 上衣：紫褂粉领
    hkShape(
      GQC.purple,
      GQC.purpleLn,
      -6,
      -5,
      -9.6,
      -3,
      -9,
      2,
      -9.6,
      7,
      -4,
      8.4,
      4,
      8.4,
      9.6,
      7,
      9,
      2,
      9.6,
      -3,
      6,
      -5,
      3,
      -7,
      -3,
      -7,
      -6,
      -5,
    );
    hkBlob(HK.white, '', -5.4, -5.4, -1, -2, 1.4, 2.6, 4, -2, 6, -5.4, 0.4, -6.4, -5.4, -5.4);
    hkCurve(GQC.pink, 2, -5.6, -5, -1, -1.4, 1.4, 3.6);
    hkCurve(GQC.pink, 2, 6, -5, 4, -1.4, 1.4, 3.6);
    hkLimb(HK.gold, HK.goldLn, 3, -8.6, 4.8, 0, 6.2, 8.6, 4.8);
    hkDot(1, 6, 2.2, GQC.rose, HK.goldLn);
    g.save();
    g.translate(0.4, -22 - p.br * 0.6 + p.lag * 0.5);
    gqHeadBase(p.lag);
    rigFaceAt(GQ_FACE, p);
    gqPins(p.lag);
    g.restore();
    gqArm(p, 1, hurt ? 19 : 16 - sw * 4, hurt ? -11 : -3 - p.br * 0.5);
    gqArm(p, 0, hurt ? -19 : -15 + sw * 5, hurt ? -9 : 3 - p.br * 0.6 - Math.max(0, sw) * 3);
  });
}

// ---------- 彩云仙人：同一张脸、同样的发髻花钿，花簪长成花冠 ----------
function gqCloud(x: number, y: number, k: number, c: string) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const puffs: [number, number, number][] = [
    [-10, 1, 6.4],
    [0, -2.6, 8.4],
    [10, 1, 6.8],
    [-18, 4, 4],
    [18, 4, 4.4],
  ];
  for (const [a, b, r] of puffs) circ(a, b, r + 1.3, '#d99ac0');
  ell(0, 4.6, 22, 5.4, '#d99ac0');
  for (const [a, b, r] of puffs) circ(a, b, r, c);
  ell(0, 4.4, 21, 4.4, c);
  for (const [a, f] of [
    [-10, -1],
    [1, 1],
    [11, 1],
  ]) {
    g.strokeStyle = '#d77fb0';
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        q = f * (Math.PI + t * Math.PI * 2.4),
        r = 4.2 * (1 - t * 0.75);
      g.lineTo(a + Math.cos(q) * r, 1 + Math.sin(q) * r);
    }
    g.stroke();
  }
  g.restore();
}
// 云霞色：上下渐变，左右一样
function gqSky(y0: number, y1: number, ...c: string[]) {
  const q = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v));
  return q;
}
// 一段披帛：沿一条三次曲线铺开，宽窄按起、中、末三处变。f 为 -1 时左右翻过去
function gqRibbon(f: number, c: number[], w: number[]) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = c,
    up: number[][] = [],
    down: number[][] = [],
    mid: number[][] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14,
      u = 1 - t,
      x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
      dx = u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2),
      dy = u * u * (y1 - y0) + 2 * u * t * (y2 - y1) + t * t * (y3 - y2),
      l = Math.hypot(dx, dy) || 1,
      h = (t < 0.5 ? w[0] + (w[1] - w[0]) * t * 2 : w[1] + (w[2] - w[1]) * (t * 2 - 1)) / 2;
    up.push([(x - (dy / l) * h) * f, y + (dx / l) * h]);
    down.push([(x + (dy / l) * h) * f, y - (dx / l) * h]);
    mid.push([x * f, y]);
  }
  g.beginPath();
  for (const [x, y] of up.concat(down.reverse())) g.lineTo(x, y);
  g.closePath();
  g.strokeStyle = '#c06fa6';
  g.lineWidth = 1.3;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = gqSky(-14, 30, '#ffd9a8', '#ffaac6', '#b7a1ee', '#8fd8e0');
  g.fill();
  g.strokeStyle = '#ffffffb0';
  g.lineWidth = 1;
  g.beginPath();
  for (const [x, y] of mid.slice(1, -3)) g.lineTo(x, y);
  g.stroke();
}
// 花冠：中间平时那朵桃花长大，两边金枝带花
function gqCrown(up: number) {
  for (const f of [-1, 1]) {
    hkCurve(HK.goldLn, 3.4, 4 * f, -22, 17 * f, -22, 19 * f, -33);
    hkCurve(HK.gold, 2, 4 * f, -22, 17 * f, -22, 19 * f, -33);
    gqBloom(19 * f, -33, 4.6, '#ffd0de', f * 0.5);
    gqBloom(13.6 * f, -17.6, 4.2, GQC.pink, f);
    line(HK.gold, 1.1, 17.4 * f, -24, 19.4 * f, -12 + up);
    circ(19.4 * f, -11 + up, 1.8, '#7fd6cf');
  }
  gqBloom(0.4, -28.4, 10.4, GQC.pink);
  gqBloom(0.4, -28.4, 5, '#ffd0de', 0.63);
}
function gqFairy(p0: HeroPose) {
  if (p0.k === 'roll')
    return hkRoll(
      { body: '#c6adf0', rim: '#c583b4', trim: '#fff0d8', boot: GQC.pink, bootRim: GQC.pinkLn },
      () => {
        gqHeadBase();
        rigFaceAt(GQ_FACE, { ...p0, blink: true });
        gqCrown(0);
      },
      () => gqCloud(0, 17, 1.05, '#fff3f8'),
    );
  // 驾云：脚下高跷只轻轻换一换，人跟着云起伏
  const fly = p0.k === 'walk',
    p: HeroPose = fly
      ? {
          ...p0,
          step: p0.step.map(q => ({ x: q.x * 0.25, y: q.y * 0.3, toe: 0 })),
          bob: Math.sin(p0.wave) * 1.8,
          sq: 0,
          lean: 0.07,
        }
      : p0,
    hurt = p.k === 'hurt',
    sw = fly ? Math.sin(p.wave) * 2.6 : p.br * 0.8;
  // 披帛搭在肩后的那一截
  rigUpper(p, 2, () => {
    g.translate(0, -10);
    for (const f of [-1, 1]) gqRibbon(f, [0, -9, 18, -22, 39, -15, 26, 4], [3, 6.4, 4.6]);
  });
  // 祥云后面隐约的高跷
  g.globalAlpha = 0.85;
  gqStilt(p, 1, 2);
  gqStilt(p, 0, 2);
  g.globalAlpha = 1;
  gqCloud(0, 32.6 + sw * 0.3, 0.92, '#fff3f8');
  rigUpper(p, 2, () => {
    g.translate(0, -10);
    // 云霞长裙，下摆几道云边
    hkBlob(
      gqSky(2, 24, '#ffb3c9', '#ffd2a8', '#c6adf0'),
      '#c583b4',
      -8,
      3,
      -11,
      13,
      -21 + sw * 0.4,
      22,
      -14,
      20.4,
      -10.6,
      25,
      -5,
      21.6,
      0,
      25.6,
      5,
      21.6,
      10.6,
      25,
      14,
      20.4,
      21 + sw * 0.4,
      22,
      11,
      13,
      8,
      3,
    );
    hkBlob('#fff6fa', '', -3.4, 7, -5, 14, -7.6, 21, 0, 23.4, 7.6, 21, 5, 14, 3.4, 7);
    for (const y of [13.6, 18.4]) hkCurve(HK.gold, 1.3, -6, y, -3, y + 3, 0, y, 3, y + 3, 6, y);
    hkShape(
      gqSky(-6, 8, '#fff0d8', '#ffb9cf'),
      '#c583b4',
      -6,
      -5,
      -9.6,
      -3,
      -9,
      2,
      -9.6,
      7,
      -4,
      8.4,
      4,
      8.4,
      9.6,
      7,
      9,
      2,
      9.6,
      -3,
      6,
      -5,
      3,
      -7,
      -3,
      -7,
      -6,
      -5,
    );
    hkCurve(GQC.purple, 2, -5.6, -5, -1, -1.4, 1.4, 3.6);
    hkCurve(GQC.purple, 2, 6, -5, 4, -1.4, 1.4, 3.6);
    hkLimb(HK.gold, HK.goldLn, 3.2, -8.6, 4.8, 0, 6.2, 8.6, 4.8);
    hkLimb(GQC.purple, GQC.purpleLn, 2.4, 0.4, 7, -0.4, 14, 1 + sw * 0.4, 19);
    hkDot(1, 6, 2.6, '#7fd6cf', HK.goldLn);
    g.save();
    g.translate(0.4, -22 - p.br * 0.6 + p.lag * 0.5);
    gqHeadBase(p.lag);
    rigFaceAt(GQ_FACE, p);
    gqCrown(p.lag);
    g.restore();
    // 两手广袖
    for (const f of [-1, 1]) {
      hkBlob(
        gqSky(-4, 18, '#ffb9cf', '#c6adf0'),
        '#c583b4',
        6 * f,
        -3,
        15 * f,
        -4,
        21 * f,
        1,
        23 * f,
        8,
        22 * f,
        17 + sw,
        14 * f,
        15,
        10 * f,
        6,
        7 * f,
        4,
        6 * f,
        -3,
      );
      hkCurve(HK.gold, 1.8, 22.6 * f, 9, 22 * f, 16 + sw, 14.6 * f, 14.6);
      hkDot(20 * f, hurt ? -5 : 2.4, 3, HK.skin, HK.skinLn);
    }
    // 从臂弯绕到前面垂下来，再往外飘
    for (const f of [-1, 1]) {
      gqRibbon(f, [26, 4, 23, 9, 18, 6, 17, 10], [4.6, 3.4, 3]);
      gqRibbon(f, [17, 10, 17, 22, 30, 12 + sw, 37, 21 + sw], [3, 5.6, 6.2]);
      gqRibbon(f, [37, 21 + sw, 43, 29 + sw, 47, 20 + sw * 1.6, 55, 25 + sw * 1.8], [6.2, 3.8, 0.3]);
      hkDot(20 * f, hurt ? -5 : 2.4, 3, HK.skin, HK.skinLn);
    }
  });
  gqCloud(-17, 35.6, 0.5, '#ffe4ee');
  gqCloud(18, 36, 0.46, '#e9e0ff');
}
RIG.stilts = { w: 92, h: 144, still: [-70, 41], stride: 84, face: GQ_FACE, draw: gqWhole };
RIG.stilts2 = { w: 124, h: 148, still: [-78, 47], stride: 84, face: GQ_FACE, draw: gqFairy };
