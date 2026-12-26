// 颠勺厨子和灶神：五十来岁，圆滚滚，双下巴，红脸蛋，翘八字胡，得意地眯一只眼。
// 原点在贴图正中，脚底 y=34，朝右。“福”字在朝左镜像时要另外处理，接进游戏时记得。
import { g, circ, ell, line, arc, poly, swirl } from './gfx';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { rigDecalAt, rigFaceAt, rigFaceKit, type RigFace } from './hero-face';
import { HK, hkShape, hkBlob, hkCurve, hkDot, hkLimb, hkBlush, hkLeg, hkRoll } from './hero-kit';

const CZC = {
  hair: '#3a2620',
  ink: '#24141a',
  mouth: '#b9404a',
  coatLn: '#d3bfa6',
  steel: '#565d66',
  steelLn: '#31363d',
};
const czKit = rigFaceKit({ x: [-7, 10], y: -0.6, my: 10, ink: CZC.ink, brow: CZC.hair, mouth: CZC.mouth, browW: 2.6 });
// 翘八字胡：画在嘴上面，跟着嘴的表情一起上下
function czStache(y: number) {
  for (const f of [-1, 1]) {
    const x = 1.5;
    hkBlob(
      CZC.hair,
      '',
      x,
      y - 1.6,
      x + 4 * f,
      y - 4,
      x + 9 * f,
      y - 0.6,
      x + 13 * f,
      y - 1,
      x + 14.4 * f,
      y - 6,
      x + 17 * f,
      y - 1,
      x + 13 * f,
      y + 3.4,
      x + 7 * f,
      y + 2.6,
      x + 3 * f,
      y + 2,
      x,
      y + 0.6,
    );
  }
}
// 得意：平时一只眼眯成弯，另一只圆豆眼，眉毛一高一低
export const CZ_FACE: RigFace = {
  ...czKit,
  eye(k, blink) {
    if (blink || k !== 'bean') return czKit.eye(k, blink);
    ell(-7, -0.6, 2.9, 3.3, CZC.ink);
    circ(-7.8, -1.8, 1, '#fff');
    hkCurve(CZC.ink, 2.2, 6.8, 0.4, 10, -4, 13.2, 0.4);
  },
  brow(k) {
    if (k !== 'flat') return czKit.brow(k);
    hkCurve(CZC.hair, 2.8, -11, -7.4, -7.4, -9.6, -3.4, -8);
    hkCurve(CZC.hair, 2.8, 6, -9.4, 10, -12.6, 14.4, -9);
  },
  mouth(k) {
    if (k === 'open') hkBlob(CZC.mouth, '', -3, 9.6, 1.5, 11, 6, 9.6, 5.4, 15, 1.5, 15, -2.4, 15, -3, 9.6);
    else {
      g.save();
      g.translate(0, 0.8);
      czKit.mouth(k);
      g.restore();
    }
    czStache(7.6);
  },
};
// 头：原点在脸正中，宽扁的圆脸带双下巴。灶神也用这一颗
export function czHeadBase() {
  // 双下巴垫在脸下面
  ell(1.2, 14.4, 15, 8, HK.skinLn);
  ell(1.2, 14, 14.2, 7.4, HK.skin);
  for (const f of [-1, 1]) hkDot(1 + 21 * f, 0, 4.2, HK.skin, HK.skinLn);
  // 两鬓
  for (const f of [-1, 1]) ell(1 + 19 * f, -6, 4.6, 8, CZC.hair);
  hkShape(
    HK.skin,
    HK.skinLn,
    -19.4,
    -4,
    -22,
    8,
    -13,
    16.4,
    1,
    16.4,
    15,
    16.4,
    24,
    8,
    21.6,
    -4,
    20,
    -15,
    12,
    -18,
    1,
    -18,
    -10,
    -18,
    -18,
    -15,
    -19.4,
    -4,
  );
  ell(-12.4, 5.6, 5, 3.6, '#ff6f7680');
  ell(15.2, 5.4, 4.2, 3.6, '#ff6f7680');
  ell(1.6, 4, 2.8, 2.2, '#f5b394');
}
// 高高的软厨师帽，歪一点
function czHat(up: number) {
  g.save();
  g.translate(0.6, -15 + up * 0.5);
  g.rotate(0.13);
  const puffs: [number, number, number][] = [
    [-10.4, -13 + up * 0.4, 8.4],
    [0.6, -18 + up * 0.6, 10.4],
    [11.4, -13 + up * 0.4, 8],
  ];
  for (const [x, y, r] of puffs) circ(x, y, r + 1.1, CZC.coatLn);
  hkShape(
    HK.white,
    CZC.coatLn,
    -13,
    0,
    -14,
    -6,
    -16,
    -12,
    -8,
    -13,
    -2,
    -15,
    8,
    -15,
    14,
    -12,
    16,
    -8,
    13,
    -3,
    13,
    0,
    4,
    2,
    -5,
    2,
    -13,
    0,
  );
  for (const [x, y, r] of puffs) circ(x, y, r, HK.white);
  for (const x of [-7, 0.6, 8]) hkCurve('#e6d6c2', 1.3, x, -3.4, x - 1.6, -8, x - 0.6, -12);
  hkShape(
    HK.white,
    CZC.coatLn,
    -13.6,
    -3.4,
    -5,
    -1.6,
    5,
    -1.6,
    13.6,
    -3.4,
    14,
    0,
    14,
    1,
    13.4,
    3,
    5,
    4.8,
    -5,
    4.8,
    -13.4,
    3,
    -14,
    1,
    -14,
    0,
    -13.6,
    -3.4,
  );
  g.restore();
}
// 红底黄字的“福”
function czFu(x: number, y: number, s: number, c = '#ffe27a') {
  g.fillStyle = c;
  g.font = `bold ${s}px "Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('福', x, y);
}
// 两件衣服上的“福”：朝左时照样正着
const czDecal = (c: string) => ({ w: 16, h: 16, draw: () => czFu(0, 0.4, 10, c) });
const CZ_FU = czDecal('#ffe27a'),
  CZ_FU2 = czDecal('#b81f2c');
function czFuAt(x: number, y: number, d: typeof CZ_FU) {
  g.save();
  g.translate(x, y);
  rigDecalAt(d);
  g.restore();
}
// 走起来摇摇摆摆
function czWaddle(p: HeroPose, k: number, fn: () => void) {
  g.save();
  g.translate(0, 34);
  g.rotate(p.k === 'walk' ? Math.sin(p.wave) * k : p.k === 'hurt' ? -0.1 : 0);
  g.translate(0, -34);
  fn();
  g.restore();
}
function czRoll(p: HeroPose, o: Parameters<typeof hkRoll>[0], hat: () => void) {
  hkRoll(o, () => {
    czHeadBase();
    rigFaceAt(CZ_FACE, { ...p, blink: true });
    hat();
  });
}
// 炒锅：斜着端在手里，锅里翻着菜。(x,y) 是握把处
function czWok(x: number, y: number, up: number, body: string, rim: string, food: boolean) {
  hkLimb('#8a5430', '#5a3218', 3.6, x, y, x + 7, y - 1.4);
  const cx = x + 17.6,
    cy = y - 3;
  hkBlob(body, rim, cx - 12, cy, cx - 10, cy + 10, cx, cy + 10.4, cx + 10, cy + 10, cx + 12, cy);
  ell(cx, cy, 12, 4, rim);
  ell(cx, cy - 0.2, 10.4, 2.9, body);
  if (!food) return;
  for (const [dx, dy, r, c] of [
    [-6, -7, 2.6, '#ff8a3a'],
    [0, -11, 2.2, '#4fb05a'],
    [6, -7.6, 2.4, '#ffd34a'],
    [2, -4, 2, '#e2473c'],
  ] as [number, number, number, string][])
    hkDot(cx + dx, cy + dy - up, r, c, '#8a4a20');
}
function czArm(p: HeroPose, i: number, hx: number, hy: number, c: string, ln: string, cuff: string) {
  const near = i === 0,
    sx = near ? -11.4 : 11.4,
    sy = 13,
    [ex, ey] = rigJoint(sx, sy, hx, hy, 4.4, near ? -1 : 1);
  hkLimb(c, ln, 7.6, sx, sy, ex, ey, hx, hy);
  line(cuff, 7.8, ex + (hx - ex) * 0.5, ey + (hy - ey) * 0.5, ex + (hx - ex) * 0.72, ey + (hy - ey) * 0.72);
  hkDot(hx, hy, 3.8, HK.skin, HK.skinLn);
}
const czLegs = {
  hip: 24,
  pants: '#4d5670',
  far: '#404860',
  rim: '#2e3448',
  boot: '#3a2c30',
  bootRim: '#20161a',
  trim: '#b98a5a',
  wide: 8,
  w: 8.4,
};
// 肚子一颤一颤
const czJiggle = (p: HeroPose) => (p.k === 'walk' ? Math.sin(p.wave * 2) * 0.9 : p.br * 0.7);
function czWhole(p: HeroPose) {
  if (p.k === 'roll')
    return czRoll(p, { body: HK.white, rim: CZC.coatLn, trim: HK.red, boot: '#3a2c30', bootRim: '#20161a' }, () =>
      czHat(0),
    );
  czWaddle(p, 0.055, () => czStand(p));
}
function czStand(p: HeroPose) {
  const sw = p.k === 'walk' ? p.arm[0] : 0,
    hurt = p.k === 'hurt',
    j = czJiggle(p);
  rigUpper(p, 24, () => czArm(p, 1, 17.4, 19 - p.br * 0.5, '#f1e6d6', CZC.coatLn, HK.red));
  hkLeg(p, 1, czLegs);
  hkLeg(p, 0, czLegs);
  rigUpper(p, 24, () => {
    // 圆滚滚的白褂
    hkShape(
      HK.white,
      CZC.coatLn,
      -8,
      8,
      -14,
      9,
      -16 - j,
      18,
      -14 - j,
      24,
      -10,
      30,
      10,
      30,
      14 + j,
      24,
      16 + j,
      18,
      14,
      9,
      8,
      8,
      3,
      7,
      -3,
      7,
      -8,
      8,
    );
    // 盘扣
    for (const y of [12, 16.4]) {
      line(HK.redLn, 1.3, -10.6, y, -6.6, y);
      circ(-8.6, y, 1.3, HK.red);
    }
    // 红围裙绣“福”
    hkShape(
      HK.red,
      HK.redLn,
      -7,
      12,
      -2,
      13.4,
      4,
      13.4,
      9,
      12,
      12 + j,
      20,
      12 + j,
      28,
      8,
      29.6,
      3,
      31,
      -2,
      31,
      -7,
      29.6,
      -11 - j,
      28,
      -10 - j,
      20,
      -7,
      12,
    );
    hkCurve(HK.gold, 1.2, -9 - j, 26.6, 1, 30.6, 11 + j, 26.6);
    ell(1, 21.4, 6.6, 6.2, '#b81f2c');
    czFuAt(1, 21.4, CZ_FU);
    g.save();
    g.translate(0, -8 - p.br * 0.6 + p.lag * 0.5);
    czHeadBase();
    rigFaceAt(CZ_FACE, p);
    czHat(p.lag);
    g.restore();
    czWok(13, 21 - p.br * 0.5, p.k === 'walk' ? Math.abs(Math.sin(p.wave)) * 3 : p.br, CZC.steel, CZC.steelLn, true);
    hkDot(15.4, 20.6 - p.br * 0.5, 3.8, HK.skin, HK.skinLn);
    czArm(
      p,
      0,
      hurt ? -23 : -18 + sw * 5,
      hurt ? 11 : 22 - p.br * 0.6 - Math.max(0, sw) * 3,
      HK.white,
      CZC.coatLn,
      HK.red,
    );
  });
}

// ---------- 灶神附体：年画里的灶王爷 ----------
// 灶膛里窜出来的一圈火云
function czCloudFire(sway: number) {
  const tongue = (x: number, y: number, a: number, l: number, w: number, c: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    hkBlob(
      c,
      '',
      -w,
      0,
      -w * 1.1,
      -l * 0.5,
      w * 0.5 + sway,
      -l,
      -w * 0.1,
      -l * 0.45,
      w,
      -l * 0.55,
      w * 1.3,
      -l * 0.2,
      w,
      0,
    );
    g.restore();
  };
  const at: [number, number, number, number][] = [
    [-30, 16, -1.5, 16],
    [-33, -2, -1.05, 20],
    [-28, -20, -0.7, 21],
    [-15, -33, -0.35, 18],
    [2, -37, 0.05, 16],
    [19, -32, 0.45, 18],
    [31, -19, 0.8, 21],
    [34, -1, 1.15, 20],
    [30, 17, 1.55, 16],
  ];
  for (const [x, y, a, l] of at) tongue(x, y, a, l, 8, '#e8432a');
  for (const [x, y, r] of [
    [-28, 14, 10],
    [-31, -3, 11],
    [-25, -18, 11.6],
    [-12, -29, 11],
    [4, -32, 11],
    [19, -27, 11.6],
    [30, -14, 11],
    [31, 3, 10.6],
    [27, 17, 9],
  ]) {
    circ(x, y, r, '#f4642a');
    circ(x * 0.94, y * 0.94 + 0.6, r * 0.66, '#ff962e');
    swirl('#ffd766', 1.8, x * 0.99, y * 0.99, r * 0.52, x < 0 ? -1 : 1);
  }
  for (const [x, y, a, l] of at) tongue(x * 0.95, y * 0.95, a, l * 0.6, 4, '#ffb52e');
}
// 软翅官帽：两片帽翅像两条火苗
function czGodHat(up: number) {
  g.save();
  g.translate(0.6, -15 + up * 0.4);
  for (const f of [-1, 1]) {
    g.save();
    g.translate(12 * f, -5);
    g.scale(f, 1);
    g.rotate(-up * 0.05);
    hkBlob(HK.red, HK.redLn, 0, -3, 9, -3, 16, -7, 21, -13, 26, -12, 25, -6, 29, -6, 26, 4, 15, 5, 7, 5, 0, 3);
    hkBlob('#ffb52e', '', 5, 0, 13, -0.4, 19, -6, 23, -9, 21, -3, 19, 2, 11, 2.4);
    circ(3, 0, 2.4, HK.gold);
    g.restore();
  }
  hkShape(HK.red, HK.redLn, -13, 0, -15, -14, -8, -19, 0, -19, 8, -19, 15, -14, 13, 0, 4, 2.6, -4, 2.6, -13, 0);
  hkCurve(HK.gold, 2.2, -12, -10, 0, -15.4, 12, -10);
  hkShape(
    HK.gold,
    HK.goldLn,
    -15,
    -3.4,
    -5,
    -0.6,
    5,
    -0.6,
    15,
    -3.4,
    15.4,
    -1,
    15.4,
    1,
    15,
    3,
    5,
    6,
    -5,
    6,
    -15,
    3,
    -15.4,
    1,
    -15.4,
    -1,
    -15,
    -3.4,
  );
  hkDot(0, 1.4, 3.4, '#3fc2a8', HK.goldLn);
  circ(-1, 0.4, 1.1, '#fff');
  hkDot(0, -13.4, 2.6, HK.gold, HK.goldLn);
  g.restore();
}
function czGod(p: HeroPose) {
  if (p.k === 'roll')
    return czRoll(p, { body: HK.red, rim: HK.redLn, trim: HK.gold, boot: '#35282c', bootRim: '#1c1215' }, () =>
      czGodHat(0),
    );
  czWaddle(p, 0.045, () => czGodStand(p));
}
function czGodStand(p: HeroPose) {
  const sw = p.k === 'walk' ? p.arm[0] : 0,
    hurt = p.k === 'hurt',
    j = czJiggle(p),
    legs = {
      ...czLegs,
      pants: '#8f1c28',
      far: '#741520',
      rim: '#5a0f18',
      boot: '#35282c',
      bootRim: '#1c1215',
      trim: HK.gold,
    };
  rigUpper(p, 24, () => czArm(p, 1, 19, 14 - p.br * 0.5, '#b8252f', HK.redLn, HK.gold));
  hkLeg(p, 1, legs);
  hkLeg(p, 0, legs);
  rigUpper(p, 24, () => {
    // 金红官袍
    hkShape(
      HK.red,
      HK.redLn,
      -8,
      8,
      -15,
      9,
      -17 - j,
      18,
      -15.6 - j,
      26,
      -14,
      32,
      14,
      32,
      15.6 + j,
      26,
      17 + j,
      18,
      15,
      9,
      8,
      8,
      3,
      7,
      -3,
      7,
      -8,
      8,
    );
    hkCurve(HK.gold, 2.8, -14, 30, 0, 34, 14, 30);
    for (const x of [-9.4, -3.2, 3.2, 9.4]) arc(HK.gold, 1.3, x, 29, 2.8, 3.3, 6.1);
    hkBlob(HK.gold, HK.goldLn, -6.4, 17, 1, 18.4, 8.4, 17, 9.4, 27.4, 1, 28.8, -7.4, 27.4, -6.4, 17);
    czFuAt(1, 22.6, CZ_FU2);
    // 玉带
    for (const f of [-1, 1]) {
      hkLimb(HK.gold, HK.goldLn, 3.6, f * (15 + j) + 1, 23.6, f * 8 + 1, 25.4);
      circ(f * 11.6 + 1, 24.6, 1.7, '#3fc2a8');
    }
    g.save();
    g.translate(0, -8 - p.br * 0.6 + p.lag * 0.5);
    // 长须从下巴垂到胸前
    hkBlob(CZC.hair, '', -9, 16, -8, 22, 1.4, 25.4, 10.6, 22, 11.4, 16, 1.2, 20, -9, 16);
    czHeadBase();
    rigFaceAt(CZ_FACE, p);
    czGodHat(p.lag);
    g.restore();
    // 金锅金勺
    czWok(14, 17 - p.br * 0.5, 0, HK.gold, HK.goldLn, false);
    ell(31.6, 14 - p.br * 0.5, 8, 2, '#ff8a2e');
    ell(30, 13.6 - p.br * 0.5, 3.6, 1.1, '#ffe27a');
    hkDot(16.4, 16.4 - p.br * 0.5, 3.8, HK.skin, HK.skinLn);
    const hx = hurt ? -23 : -20 + sw * 4,
      hy = hurt ? 9 : 17 - p.br * 0.6 - Math.max(0, sw) * 3;
    hkLimb(HK.gold, HK.goldLn, 3, hx + 2, hy + 7, hx - 3.4, hy - 12);
    hkDot(hx - 5, hy - 17, 5.4, HK.gold, HK.goldLn);
    circ(hx - 5, hy - 17, 3, '#e79a1c');
    circ(hx - 6.4, hy - 18.6, 1.2, '#fff3c4');
    czArm(p, 0, hx, hy, HK.red, HK.redLn, HK.gold);
  });
}
function czBack(p: HeroPose) {
  if (p.k === 'roll') return;
  rigUpper(p, 24, () => czCloudFire(p.k === 'walk' ? Math.sin(p.wave) * 2.4 : p.br * 1.2));
}
RIG.chef = { w: 100, h: 104, still: [-58, 41], stride: 84, face: CZ_FACE, decal: CZ_FU, draw: czWhole };
RIG.chef2 = {
  w: 112,
  h: 120,
  still: [-56, 41],
  stride: 84,
  face: CZ_FACE,
  decal: CZ_FU2,
  back: czBack,
  draw: czGod,
};
