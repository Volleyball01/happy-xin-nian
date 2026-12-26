// 舞狮少年：十二三岁的机灵小子，Q 版两头身，圆脸豆豆眼，额前短发，狮头帽掀在额头上。
// 原点在贴图正中，脚底 y=34，朝右（往左走整张镜像）。动作由 hero-rig.ts 给，五官和表情走 hero-face.ts。
import { g, GOLD, circ, ell, rect, line, arc } from './gfx';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { rigFaceAt, rigFaceKit } from './hero-face';

const LKC = {
  skin: '#ffd9b3',
  skinLn: '#eeae84',
  hair: '#3d242c',
  ink: '#2a1418',
  blush: '#ff8f8288',
  mouth: '#b9404a',
  white: '#fffaf0',
  whiteLn: '#ddc9b4',
  red: '#d9303a',
  redLn: '#a81c2a',
  gold: GOLD,
  goldLn: '#c98a1c',
  navy: '#38406e',
};
export const LK_FACE = rigFaceKit({ x: [-6, 9.4], y: 1.2, my: 6.4, ink: LKC.ink, brow: LKC.hair, mouth: LKC.mouth });

// ---------- 小工具 ----------
// 一段段贝塞尔围成的形状；rim 是同色系深一点的细边，不给就不描
const lkShape = (c: string, rim: string, x: number, y: number, ...p: number[]) => {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  g.closePath();
  if (rim) {
    g.strokeStyle = rim;
    g.lineWidth = 1.5;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.fillStyle = c;
  g.fill();
};
const lkDot = (x: number, y: number, r: number, c: string, rim: string) => {
  circ(x, y, r + 0.7, rim);
  circ(x, y, r, c);
};
export const lkLimb = (c: string, rim: string, w: number, ...p: number[]) => {
  line(rim, w + 1.4, ...p);
  line(c, w, ...p);
};

// ---------- 头：原点在脸的正中（金狮王露出来的也是这颗头） ----------
// 脸、耳朵、腮红和额前几缕短发。五官另外画
export function lkHeadBase(up = 0) {
  lkDot(-16.6, 2, 3.4, LKC.skin, LKC.skinLn);
  // 脸：又圆又宽，下巴肉一点
  lkShape(
    LKC.skin,
    LKC.skinLn,
    -17,
    -4,
    -18,
    9,
    -10,
    16,
    2,
    16,
    14,
    16,
    21,
    9,
    20,
    -4,
    19,
    -16,
    11,
    -19,
    1,
    -19,
    -9,
    -19,
    -16,
    -15,
    -17,
    -4,
  );
  ell(-10.6, 6.4, 3.6, 2.3, LKC.blush);
  ell(13.6, 6.2, 2.8, 2.1, LKC.blush);
  // 短发：一整块，底边三个圆尖，鬓角一小撮
  g.fillStyle = LKC.hair;
  g.beginPath();
  g.moveTo(-18.4, 3 + up * 0.3);
  g.bezierCurveTo(-22, -20, -8, -24, 2, -23);
  g.bezierCurveTo(14, -23, 22, -15, 20.4, -3);
  g.quadraticCurveTo(17, -5, 16, -9);
  g.quadraticCurveTo(13, -5, 8.6, -6.6 + up * 0.4);
  g.quadraticCurveTo(8.4, -10, 7, -11.6);
  g.quadraticCurveTo(3.4, -4.8, -3.4, -6 + up * 0.5);
  g.quadraticCurveTo(-3, -10, -4.6, -12);
  g.quadraticCurveTo(-7.6, -6, -13.4, -6.8 + up * 0.3);
  g.quadraticCurveTo(-13.6, -3, -14.6, -1);
  g.quadraticCurveTo(-15.6, 2.6, -18.4, 3 + up * 0.3);
  g.fill();
}
// 掀到额头上的狮头帽，原点在帽子下沿正中。零件少而大，缩小了不糊
export function lkHat(up: number) {
  // 两只圆耳朵
  for (const f of [-1, 1]) {
    g.save();
    g.translate(15 * f, -12);
    g.rotate(f * (0.6 + up * 0.14));
    ell(1.6 * f, -2, 5.6, 7, LKC.redLn);
    ell(1.6 * f, -2, 4.8, 6.2, LKC.red);
    ell(1.6 * f, -1.4, 2.4, 3.6, LKC.white);
    g.restore();
  }
  // 脑门和独角
  lkShape(
    '#2f9e8f',
    '#1d6e62',
    -3.6,
    -18,
    -3,
    -22,
    0,
    -23,
    2,
    -23.6,
    1.6,
    -21,
    3.4,
    -20,
    3.6,
    -18,
    0,
    -19,
    0,
    -19,
    -3.6,
    -18,
  );
  lkShape(LKC.red, LKC.redLn, -17, -1, -19, -15, -10, -20, 0, -20, 10, -20, 19, -15, 17, -1, 8, -4, -8, -4, -17, -1);
  circ(0, -15.6, 2.8, LKC.gold);
  for (const f of [-1, 1]) {
    // 大眼睛配一道金眉
    circ(7.6 * f, -8.4, 5.4, LKC.white);
    circ(7.6 * f, -8.8, 3, LKC.ink);
    circ(7.6 * f - 1, -10, 1.1, '#fff');
    arc(LKC.gold, 2.6, 7.6 * f, -8, 7.2, 3.9, 5.5);
  }
  ell(0, -3.4, 4.6, 3, LKC.gold);
  // 一整条圆滚滚的白绒边
  for (const [c, r] of [
    [LKC.whiteLn, 4.6],
    [LKC.white, 3.8],
  ] as [string, number][])
    for (let i = -2; i <= 2; i++) circ(i * 7.2, 0.6 + Math.abs(i) * 0.5, r, c);
}

// ---------- 身子 ----------
const LK_HIP = 22.6;
function lkCape(p: HeroPose) {
  const b = p.cape,
    s = (i: number) => (p.k === 'walk' ? Math.sin(p.wave + i) * 1.3 * b : p.br * 0.5 * Math.sin(i)),
    lx = -19 - 14 * b,
    ly = 30 - 11 * b + s(0),
    mx = -5 - 8 * b,
    my = 31 - 4.5 * b + s(2),
    rx = 17 - 9 * b,
    ry = 30 - 4 * b + s(4);
  g.beginPath();
  g.moveTo(-7, 13);
  g.quadraticCurveTo(-15 - 6 * b, 17 - 2 * b, lx, ly);
  g.quadraticCurveTo((lx + mx) / 2, (ly + my) / 2 + 4, mx, my);
  g.quadraticCurveTo((mx + rx) / 2, my + 3, rx, ry);
  g.quadraticCurveTo(14, 19, 7, 13);
  g.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = LKC.redLn;
  g.lineWidth = 1.6;
  g.stroke();
  g.fillStyle = LKC.red;
  g.fill();
  g.strokeStyle = LKC.gold;
  g.lineWidth = 1.8;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(lx + 1.6, ly - 1.6);
  g.quadraticCurveTo((lx + mx) / 2, (ly + my) / 2 + 1.6, mx, my - 2.2);
  g.quadraticCurveTo((mx + rx) / 2, my + 0.6, rx - 1.4, ry - 1.8);
  g.stroke();
}
function lkLeg(p: HeroPose, i: number) {
  const near = i === 0,
    st = p.step[i],
    walk = p.k === 'walk',
    hx = near ? -4.6 : 5,
    hy = LK_HIP + p.bob * 0.7,
    fx = walk ? (near ? -2.4 : 2.6) + st.x * 9 : near ? -6 : 6.4,
    fy = 30 - st.y * 5.5,
    [kx, ky] = rigJoint(hx, hy, fx, fy, walk ? 4 : 3, 1);
  lkLimb(near ? LKC.navy : '#2b3158', '#252a4c', 7.6, hx, hy, kx, ky);
  lkLimb(near ? LKC.white : '#e4d8ca', near ? LKC.whiteLn : '#c9b8a6', 6, kx, ky, fx, fy);
  line(LKC.red, 1.8, (kx + fx) / 2 - 2.8, (ky + fy) / 2 - 0.6, (kx + fx) / 2 + 2.8, (ky + fy) / 2 + 0.6);
  g.save();
  g.translate(fx, fy);
  g.rotate(st.toe);
  g.scale(0.84, 0.86);
  g.translate(0, 0.6);
  lkShape(
    LKC.gold,
    LKC.goldLn,
    -5,
    1,
    -5,
    -3,
    2,
    -3.6,
    5,
    -1.6,
    9,
    -0.6,
    9,
    4,
    4,
    4,
    1,
    4,
    -3,
    4,
    -3,
    4,
    -5.6,
    4,
    -5,
    1,
    -5,
    1,
  );
  rect(LKC.red, -4.4, 2, 11.6, 1.7, 0.8);
  g.restore();
}
function lkArm(p: HeroPose, i: number) {
  const near = i === 0,
    sx = near ? -8 : 8,
    sy = 15.6 - p.br * 0.3;
  let hx = near ? -13.4 : 13.8,
    hy = 21 - p.br * 0.6,
    bend = near ? -1 : 1;
  if (p.k === 'walk') {
    const a = p.arm[i];
    hx = sx + (near ? -2.4 : 2.4) + a * 7.4;
    hy = 22 - Math.max(0, a) * 4;
    bend = -1;
  } else if (p.k === 'hurt') {
    hx = near ? -18 : 18;
    hy = 11;
  }
  const [ex, ey] = rigJoint(sx, sy, hx, hy, 4.6, bend);
  lkLimb(near ? LKC.white : '#eee4d8', LKC.whiteLn, 6.6, sx, sy, ex, ey, ex + (hx - ex) * 0.7, ey + (hy - ey) * 0.7);
  line(LKC.red, 6.6, ex + (hx - ex) * 0.55, ey + (hy - ey) * 0.55, ex + (hx - ex) * 0.7, ey + (hy - ey) * 0.7);
  lkDot(hx, hy, 3.3, LKC.skin, LKC.skinLn);
}
function lkTorso(p: HeroPose) {
  const w = p.k === 'walk' ? Math.sin(p.wave + 2) * 0.9 : p.br * 0.3,
    b = p.cape;
  lkShape(
    LKC.white,
    LKC.whiteLn,
    -8,
    12,
    -11,
    14,
    -11,
    20,
    -12,
    26.6,
    -5,
    28.6,
    5,
    28.6,
    12,
    26.6,
    11,
    20,
    11,
    14,
    8,
    12,
    3,
    10,
    -3,
    10,
    -8,
    12,
  );
  // 下摆红边、斜襟、两颗盘扣
  g.strokeStyle = LKC.red;
  g.lineCap = 'round';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-10.8, 25.6);
  g.quadraticCurveTo(0, 28.8, 10.8, 25.6);
  g.stroke();
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(1, 13);
  g.quadraticCurveTo(2.6, 18, 9.6, 17.4);
  g.stroke();
  for (const [x, y] of [
    [2.6, 16.4],
    [6.6, 20],
  ]) {
    line(LKC.redLn, 1.6, x - 2.4, y, x + 2.4, y);
    circ(x, y, 1.1, LKC.gold);
  }
  // 红腰带，左边打个结垂一条短穗
  lkLimb(LKC.red, LKC.redLn, 2.4, -6, 23.4, -8 - b * 4, 27.6 - b * 2 + w);
  lkLimb(LKC.red, LKC.redLn, 2.8, -9.8, 22.6, 0, 23.8, 10, 22.6);
  lkDot(-5.6, 23.2, 1.9, LKC.red, LKC.redLn);
}
function lkHead(p: HeroPose) {
  const up = p.lag;
  g.save();
  g.translate(0.4, -5 - p.br * 0.6 + up * 0.5);
  if (p.k === 'hurt') g.rotate(-0.13);
  lkHeadBase(up);
  rigFaceAt(LK_FACE, p);
  g.translate(0.6, -17.6 + up * 0.7);
  g.rotate(-0.06 - (p.k === 'hurt' ? 0.14 : 0));
  lkHat(up);
  g.restore();
}
function lkRoll(p: HeroPose) {
  g.save();
  g.translate(0, 5);
  circ(-2, 0, 20, LKC.redLn);
  circ(-2, 0, 19, LKC.red);
  arc(LKC.gold, 2, -2, 0, 16, 1.6, 4);
  g.save();
  g.translate(3, -1);
  g.rotate(0.55);
  g.scale(0.8, 0.8);
  lkHeadBase();
  rigFaceAt(LK_FACE, { ...p, blink: true });
  g.translate(0.6, -17.6);
  lkHat(0);
  g.restore();
  for (const [x, y, r] of [
    [-8, 17, 0.5],
    [6, 18, -0.2],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    ell(0, 0, 7, 4.6, LKC.goldLn);
    ell(0, -0.4, 6.2, 3.8, LKC.gold);
    g.restore();
  }
  g.restore();
}
// 整个人缩一点、脚底不动：个头和原来差不多，帽尖也不会出画布
function lkDraw(p: HeroPose) {
  g.save();
  g.translate(0, 34);
  g.scale(0.9, 0.9);
  g.translate(0, -34);
  lkWhole(p);
  g.restore();
}
function lkWhole(p: HeroPose) {
  if (p.k === 'roll') return lkRoll(p);
  rigUpper(p, LK_HIP, () => {
    lkCape(p);
    lkArm(p, 1);
  });
  lkLeg(p, 1);
  lkLeg(p, 0);
  rigUpper(p, LK_HIP, () => {
    g.save();
    g.translate(0, 10);
    g.scale(1, 0.74);
    g.translate(0, -10);
    lkTorso(p);
    g.restore();
    lkHead(p);
    lkArm(p, 0);
  });
}
RIG.lion = { w: 82, h: 82, stride: 84, face: LK_FACE, draw: lkDraw };
