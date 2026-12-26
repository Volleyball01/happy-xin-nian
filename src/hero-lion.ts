// 舞狮少年：十五六岁，浓眉大眼小虎牙，脑后一根小辫，狮头帽掀在额头上。
// 原点在贴图正中，脚底 y=34，朝右（往左走整张镜像）。动作由 hero-rig.ts 给。
import { g, RED, GOLD, INK, circ, ell, rect, line, arc } from './gfx';
import { RIG, rigJoint, rigUpper, type HeroPose } from './hero-rig';

export const LKC = {
  skin: '#fcd4ac',
  skinDk: '#e89c76',
  rim: '#7a3428',
  hair: '#2c1a20',
  hairHi: '#5a3a46',
  coat: '#fffaf0',
  coatDk: '#dcd5e6',
  red: '#d92f33',
  redDk: '#951a22',
  pale: '#ffe27a',
  goldDk: '#b97712',
  wrap: '#fff6e6',
  pants: '#33396a',
  pantsDk: '#252a50',
};
const HIPY = 20;

// ---------- 小工具 ----------
// 一段段贝塞尔围成的形状，先描深边再填色
const lkShape = (c: string, rim: string, w: number, x: number, y: number, ...p: number[]) => {
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  g.closePath();
  if (w) {
    g.strokeStyle = rim;
    g.lineWidth = w * 2;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.fillStyle = c;
  g.fill();
};
export const lkLimb = (c: string, rim: string, w: number, ...p: number[]) => {
  line(rim, w + 2.2, ...p);
  line(c, w, ...p);
};
const lkDot = (x: number, y: number, r: number, c: string, rim: string, w = 1) => {
  circ(x, y, r + w, rim);
  circ(x, y, r, c);
};

// ---------- 脸和头发（金狮王露出来的也是这张脸） ----------
export type LkMood = 'grin' | 'blink' | 'hurt' | 'roar';
const lkEye = (x: number, y: number, w: number) => {
  ell(x, y, w + 0.7, 5, LKC.rim);
  ell(x, y + 0.2, w, 4.5, '#fff');
  ell(x + 0.6, y + 0.5, w - 0.7, 3.8, '#4a2416');
  ell(x + 0.7, y + 0.6, w - 1.7, 2.6, '#170a0c');
  circ(x - 0.6, y - 1.3, 1.5, '#fff');
  circ(x + 1.7, y + 2, 0.7, '#fff');
  // 上眼线
  g.strokeStyle = INK;
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - w - 0.7, y - 1.6);
  g.quadraticCurveTo(x, y - 6.6, x + w + 0.8, y - 2);
  g.stroke();
};
const lkBrow = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => {
  // 一头粗一头细的浓眉
  g.fillStyle = LKC.hair;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy - 1.6, x1, y1);
  g.quadraticCurveTo(cx, cy + 1.6, x0 + 0.4, y0 + 1.6);
  g.closePath();
  g.fill();
  g.strokeStyle = LKC.hair;
  g.lineWidth = 0.9;
  g.lineJoin = 'round';
  g.stroke();
};
// 脑后的小辫。swing 是辫子往后扬多少，up 是颠起来的高度
export function lkBraid(swing: number, up: number) {
  // 小辫：三节加一个红绳结和发梢
  const x = -13.5,
    y = -1,
    ex = -20 - swing * 4,
    ey = 9 - swing * 5 + up * 1.4;
  const at = (t: number): [number, number] => [
    (1 - t) ** 2 * x + 2 * t * (1 - t) * (x - 8 - swing * 2) + t * t * ex,
    (1 - t) ** 2 * y + 2 * t * (1 - t) * (y + 3 - swing * 3) + t * t * ey,
  ];
  for (let i = 0; i < 4; i++) {
    const [a, b] = at(i / 3.6),
      [c, d] = at((i + 1) / 3.6),
      r = Math.atan2(d - b, c - a);
    ell((a + c) / 2, (b + d) / 2, 3.7 - i * 0.4, 3.4 - i * 0.35, LKC.hair, r + 0.4);
    line(LKC.hairHi, 0.9, a + 0.6, b - 1.2, (a + c) / 2 + 0.8, (b + d) / 2);
  }
  const [tx, ty] = at(1),
    [px, py] = at(0.85),
    r = Math.atan2(ty - py, tx - px);
  g.save();
  g.translate(tx, ty);
  g.rotate(r);
  lkShape(LKC.hair, LKC.hair, 0, 1, -2, 4, -5, 9, -3, 8, -1, 6, 0, 9, 1, 8, 4, 3, 3, 1, 2, 0, 1, 0, -1, 1, -2);
  rect(LKC.red, -1.6, -3, 3.6, 6, 1.4);
  rect(LKC.pale, -0.4, -3, 1, 6, 0.5);
  g.restore();
}
// 脸后面那层头发：小辫加后脑勺
export function lkBackHair(swing: number, up: number) {
  lkBraid(swing, up);
  ell(0, -10, 16.6, 15.6, LKC.hair);
}
export function lkFace(mood: LkMood) {
  // 耳朵
  lkDot(-13.2, -3, 3.4, LKC.skin, LKC.rim, 0.9);
  arc(LKC.skinDk, 1.1, -13.4, -3, 1.6, 1.2, 4.6);
  // 脸：额头宽、下巴圆里带点尖
  lkShape(
    LKC.skin,
    LKC.rim,
    1,
    -12.6,
    -12,
    -13.4,
    -2,
    -9.6,
    5.6,
    -2,
    8.2,
    1,
    9.3,
    4.6,
    9.4,
    8,
    8,
    14,
    5,
    16,
    -3,
    15,
    -12,
    12,
    -22,
    -9,
    -22,
    -12.6,
    -12,
  );
  // 额发投下的浅影
  ell(1.4, -13.6, 12.6, 3, '#f0b08466');
  ell(-8.6, 1.2, 3.4, 2.1, '#ff7d7077');
  ell(12.8, 0.8, 2.5, 1.9, '#ff7d7077');
  if (mood === 'hurt') {
    line(INK, 1.8, -6.4, -7, -2, -4.6, -6.4, -2.4);
    line(INK, 1.8, 11.4, -7, 7.4, -4.6, 11.4, -2.4);
  } else if (mood === 'blink') {
    arc(INK, 1.9, -3.8, -7.4, 4, 0.55, 2.6);
    arc(INK, 1.9, 9, -7.4, 3.6, 0.55, 2.6);
  } else {
    lkEye(-3.8, -4.4, 3.7);
    lkEye(9.2, -4.4, 3.2);
  }
  if (mood === 'hurt') {
    lkBrow(-8.6, -9, -4, -10.8, 0, -11.8);
    lkBrow(13.6, -9, 10, -10.8, 6, -11.8);
  } else {
    lkBrow(-9, -9.6, -4.4, -13.4, 0.8, -10.4);
    lkBrow(5.6, -11, 9.4, -14.4, 14, -10.8);
  }
  // 鼻子
  arc(LKC.skinDk, 1.3, 4.2, -1.1, 1.5, 0.2, 2.2);
  if (mood === 'hurt') {
    ell(3.6, 4.6, 2.8, 2.6, '#7a1a22');
    ell(3.6, 5.8, 1.8, 1, '#ff8a86');
    return;
  }
  // 咧嘴笑，右边一颗小虎牙
  const low = mood === 'roar' ? 1.2 : 0;
  lkShape(
    '#7c1c26',
    LKC.rim,
    0.7,
    -1.6,
    1.8,
    2,
    3.2,
    6,
    3,
    10.6,
    1,
    10.4,
    5,
    8,
    8 + low,
    4.4,
    8 + low,
    1,
    8 + low,
    -1.4,
    5,
    -1.6,
    1.8,
  );
  ell(4, 6.7 + low, 3, 1.3, '#ff7f7a');
  lkShape(
    '#fff',
    '#fff',
    0,
    -1,
    2.3,
    2,
    3.5,
    6,
    3.4,
    10,
    1.7,
    9.8,
    2.6,
    9.5,
    3,
    9,
    3.4,
    6,
    5,
    2,
    5,
    -0.4,
    3.8,
    -0.8,
    3.2,
    -1,
    2.8,
    -1,
    2.3,
  );
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(6.1, 4.4);
  g.lineTo(8.8, 4);
  g.lineTo(7.7, 6.9);
  g.closePath();
  g.fill();
}
// 额前碎发和鬓角，盖在脸上面
export function lkBangs(up: number) {
  lkShape(
    LKC.hair,
    LKC.hair,
    0,
    -15,
    -12,
    -16,
    -24,
    4,
    -28,
    14,
    -19,
    16,
    -16,
    16.6,
    -12,
    16,
    -7,
    15,
    -9,
    14,
    -11,
    13,
    -13,
    12.6,
    -12,
    11.6,
    -11,
    10,
    -10 + up * 0.4,
    9.6,
    -13,
    8,
    -15,
    6.4,
    -16.6,
    5,
    -14,
    3,
    -12,
    0,
    -10.6 + up * 0.5,
    0.6,
    -13,
    0,
    -15,
    -1,
    -17,
    -3,
    -14,
    -5,
    -12.4,
    -8,
    -12 + up * 0.4,
    -7.4,
    -13.4,
    -7.4,
    -15,
    -8,
    -16,
    -9,
    -13,
    -10,
    -9,
    -11.6,
    -4 + up * 0.5,
    -12.6,
    -7,
    -14,
    -9,
    -15,
    -12,
  );
  line(LKC.hairHi, 1.1, -8, -18.6, -10.4, -13.6);
  line(LKC.hairHi, 1.1, 2, -19, 0.4, -14.6);
  line(LKC.hairHi, 1.1, 10, -17.6, 11, -13.4);
}

// ---------- 掀到额头上的狮头帽。原点在帽子下沿正中 ----------
export function lkHat(up: number) {
  // 后面一圈鬃
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.96 + (i / 8) * 1.08),
      x = Math.cos(a) * 15.4,
      y = -5 + Math.sin(a) * 12.4;
    lkDot(x, y, 4.6, i % 2 ? '#ff8a2e' : GOLD, LKC.redDk, 0.9);
  }
  // 两只耳朵，颠起来会扇
  for (const f of [-1, 1]) {
    g.save();
    g.translate(15.4 * f, -10);
    g.rotate(f * (0.55 + up * 0.14));
    ell(2 * f, -2, 5.6, 7.6, LKC.redDk);
    ell(2 * f, -2, 4.6, 6.6, LKC.red);
    ell(2 * f, -1.4, 2.4, 4, '#fff3da');
    g.restore();
    lkDot(17.6 * f, -5, 2.3, '#fff', '#c9a37a', 0.7);
  }
  // 脑门
  lkShape(LKC.red, LKC.redDk, 1.2, -16, -1, -18, -15, -9, -19, 0, -19, 9, -19, 18, -15, 16, -1, 8, -4, -8, -4, -16, -1);
  arc('#ff7a62', 1.6, 0, -4, 13, 3.6, 4.35);
  // 独角
  lkShape(
    '#1f8a74',
    LKC.redDk,
    0.9,
    -3.4,
    -17.6,
    -3,
    -20.6,
    -1,
    -22,
    1.6,
    -23.4,
    1.4,
    -21,
    3,
    -19.6,
    3.4,
    -17.6,
    1,
    -18.4,
    -1,
    -18.4,
    -3.4,
    -17.6,
  );
  line('#72d8b4', 1.1, -1.6, -19, 0.6, -21.8);
  // 额头的照妖镜
  lkDot(0, -15, 2.6, '#cfeef5', GOLD, 1.3);
  circ(-0.8, -15.8, 0.9, '#fff');
  for (const f of [-1, 1]) {
    // 大眼睛朝上看
    circ(7.4 * f, -8, 5.8, GOLD);
    circ(7.4 * f, -8, 4.6, '#fff');
    circ(7.4 * f, -9.2, 2.9, INK);
    circ(7.4 * f - 1, -10.3, 1.1, '#fff');
    circ(7.4 * f + 1.1, -8, 0.5, '#fff');
    // 火红的绒眉
    for (let i = 0; i < 3; i++) circ((4 + i * 3.8) * f, -14.8 + i * i * 0.8, 2, i % 2 ? GOLD : '#ff8a2e');
    arc(LKC.pale, 1.3, 13 * f, -4, 2.4, f > 0 ? 3.4 : -0.3, f > 0 ? 7 : 3.4);
  }
  // 鼻头
  ell(0, -3.2, 5.2, 3.4, LKC.goldDk);
  ell(0, -3.6, 4.4, 2.8, GOLD);
  ell(-1.4, -4.6, 1.8, 0.9, '#fff0b0');
  // 下沿一排白绒
  for (let i = -3; i <= 3; i++) {
    const y = 0.6 + Math.abs(i) * 0.25 + (i % 2 ? 0.7 : 0);
    circ(i * 4.9, y + 0.6, 3.5, '#d9c3a8');
    circ(i * 4.9, y - 0.3, 3.2, '#fffdf6');
  }
}

// ---------- 身子 ----------
// 红披风：cape 越大越往后飘，wave 让下摆一浪一浪的
function lkCape(p: HeroPose) {
  const b = p.cape,
    s = (i: number) => (p.k === 'walk' ? Math.sin(p.wave * 2 + i) * 2.4 * b : p.br * 0.6 * Math.sin(i)),
    lx = -20 - 14 * b,
    ly = 27 - 12 * b + s(0),
    m1x = -11 - 9 * b,
    m1y = 29.5 - 7.5 * b + s(1.6),
    m2y = 30 - 6.5 * b + s(3.2),
    rx = 17 - 9 * b,
    ry = 27 - 4 * b + s(4.4);
  g.beginPath();
  g.moveTo(-6, 5);
  g.bezierCurveTo(-14 - 3 * b, 8, -16 - 9 * b, 16 - 3 * b + s(1), lx, ly);
  g.quadraticCurveTo(lx + 5, ly - 1, m1x, m1y);
  g.quadraticCurveTo(m1x + 5, m1y - 4, -2 - 3 * b, m2y);
  g.quadraticCurveTo(5, m2y - 4, rx, ry);
  g.quadraticCurveTo(13, 15, 7, 5);
  g.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = LKC.redDk;
  g.lineWidth = 2.4;
  g.stroke();
  g.fillStyle = LKC.red;
  g.fill();
  // 两道褶子和金滚边
  line(LKC.redDk, 2, -8, 10, -13 - 7 * b, 20 - 3 * b, m1x, m1y - 3);
  line('#f25a4a', 1.4, -10, 10, -17 - 9 * b, 19 - 5 * b, lx + 4, ly - 3);
  g.strokeStyle = GOLD;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(lx + 1, ly - 1.6);
  g.quadraticCurveTo(lx + 6, ly - 2.6, m1x, m1y - 2);
  g.quadraticCurveTo(m1x + 5, m1y - 6, -2 - 3 * b, m2y - 2);
  g.quadraticCurveTo(5, m2y - 6, rx - 0.6, ry - 2);
  g.stroke();
}
// 腿和金靴。near 是靠前那条
export function lkLeg(p: HeroPose, i: number, pants: string, rim: string) {
  const near = i === 0,
    st = p.step[i],
    walk = p.k === 'walk',
    hx = near ? -4.6 : 5,
    hy = HIPY + p.bob * 0.7,
    fx = walk ? (near ? -2.4 : 2.6) + st.x * 9 : near ? -6.6 : 6.8,
    fy = 29.6 - st.y * 6.5,
    [kx, ky] = rigJoint(hx, hy, fx, fy, walk ? 5.6 : 4.9, 1);
  lkLimb(pants, rim, 8.2, hx, hy, kx, ky);
  lkLimb(near ? LKC.wrap : '#e2d6cc', '#161935', 6, kx, ky, fx, fy);
  // 绑腿上缠的两道金带
  const dx = fx - kx,
    dy = fy - ky,
    d = Math.hypot(dx, dy) || 1;
  for (const t of [0.25, 0.62]) {
    const x = kx + dx * t,
      y = ky + dy * t;
    line(LKC.red, 1.5, x - (dy / d) * 3, y + (dx / d) * 3 - 1, x + (dy / d) * 3, y - (dx / d) * 3 + 1);
  }
  g.save();
  g.translate(fx, fy);
  g.rotate(st.toe);
  g.scale(0.86, 0.9);
  g.translate(0, 0.4);
  lkShape(
    GOLD,
    '#8a520a',
    1,
    -4.6,
    -2,
    -2,
    -3,
    2,
    -3,
    3.4,
    -1.4,
    5,
    -0.6,
    7,
    -0.6,
    8.4,
    -1.6,
    9,
    0.6,
    8.4,
    4.4,
    4,
    4.4,
    0,
    4.4,
    -3,
    4.4,
    -5,
    4,
    -5.2,
    2,
    -5,
    -0.6,
    -4.6,
    -2,
  );
  rect(LKC.red, -4.8, 2.2, 12.6, 1.6, 0.8);
  line(LKC.pale, 1.2, -2.6, -0.6, 1.4, -1);
  lkDot(-0.6, -2.4, 0.9, '#fff3da', LKC.redDk, 0.6);
  g.restore();
}
// 胳膊：白袖红袖口加拳头
function lkArm(p: HeroPose, i: number) {
  const near = i === 0,
    sx = near ? -8.4 : 8.4,
    sy = 9.4 - p.br * 0.3;
  let hx = near ? -14.2 : 14.6,
    hy = 18.2 - p.br * 0.6,
    bend = near ? -1 : 1;
  if (p.k === 'walk') {
    const a = p.arm[i];
    hx = sx + (near ? -2.6 : 2.6) + a * 8;
    hy = 17 - Math.max(0, a) * 4.6;
    bend = -1;
  } else if (p.k === 'hurt') {
    hx = near ? -18 : 18;
    hy = 2;
  }
  const [ex, ey] = rigJoint(sx, sy, hx, hy, 6, bend);
  lkLimb(near ? LKC.coat : LKC.coatDk, LKC.rim, 6.4, sx, sy, ex, ey, ex + (hx - ex) * 0.75, ey + (hy - ey) * 0.75);
  line(LKC.red, 6.4, ex + (hx - ex) * 0.52, ey + (hy - ey) * 0.52, ex + (hx - ex) * 0.68, ey + (hy - ey) * 0.68);
  lkDot(hx, hy, 3.3, near ? LKC.skin : '#f3c094', LKC.rim, 1);
  arc(LKC.skinDk, 1, hx + 0.6, hy, 1.7, -1, 1.2);
}
// 腰带垂下来的两条绦子
function lkSashTail(p: HeroPose) {
  const b = p.cape,
    w = p.k === 'walk' ? Math.sin(p.wave * 2 + 2) * 1.8 : p.br * 0.4;
  for (const [dx, len] of [
    [-2.6, 8.4],
    [1.6, 9.6],
  ]) {
    const ex = -6 + dx - b * 6,
      ey = 15.5 + len - b * 3 + w;
    lkLimb(LKC.red, LKC.redDk, 2.6, -5.4, 15, -6.4 + dx - b * 2, 19.4, ex, ey);
    circ(ex, ey + 0.6, 1.7, GOLD);
  }
}
function lkTorso(p: HeroPose) {
  // 白褂
  lkShape(
    LKC.coat,
    LKC.rim,
    1.1,
    -7,
    5,
    -11,
    6,
    -11,
    12,
    -12.4,
    22.4,
    -5,
    24.6,
    5,
    24.6,
    12,
    22.4,
    11,
    12,
    11,
    6,
    7,
    5,
    3,
    3.6,
    -3,
    3.6,
    -7,
    5,
  );
  lkShape(
    LKC.coatDk,
    LKC.coatDk,
    0,
    -9,
    8,
    -10.6,
    12,
    -10.4,
    17,
    -11.4,
    21.6,
    -10,
    22.4,
    -8,
    23,
    -6.4,
    23,
    -7,
    18,
    -6.6,
    12,
    -9,
    8,
  );
  // 下摆红边
  g.strokeStyle = LKC.red;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-11.6, 21.4);
  g.quadraticCurveTo(0, 25, 11.4, 21.4);
  g.stroke();
  // 斜襟滚边和三颗盘扣
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(0.4, 5.4);
  g.quadraticCurveTo(1.6, 11, 9.6, 10.6);
  g.stroke();
  line(LKC.red, 1.8, 7, 10.8, 6.4, 16);
  for (const [x, y] of [
    [1.6, 9.2],
    [6.4, 11],
    [6.4, 14],
  ]) {
    line(LKC.redDk, 1.1, x - 2.4, y, x + 2.4, y);
    circ(x - 2.4, y, 1, LKC.redDk);
    circ(x + 2.4, y, 1, LKC.redDk);
    circ(x, y, 0.8, GOLD);
  }
  // 立领
  lkLimb(LKC.red, LKC.redDk, 2.2, -5.6, 5, 0.8, 6.4, 7, 5);
  // 红腰带
  lkShape(
    LKC.red,
    LKC.redDk,
    0.8,
    -11,
    16.2,
    -4,
    17.4,
    4,
    17.4,
    11.2,
    16,
    11.4,
    17,
    11.6,
    19,
    11.6,
    20,
    4,
    21.4,
    -4,
    21.4,
    -11.4,
    20.2,
    -11.4,
    19,
    -11.2,
    17,
    -11,
    16.2,
  );
  line(GOLD, 0.9, -10, 17.4, 0, 18.6, 10.4, 17.2);
  lkDot(-5.6, 18.8, 2.5, LKC.red, LKC.redDk, 0.9);
  circ(-6.2, 18.2, 0.9, '#ff8a7a');
}
function lkHead(p: HeroPose, mood: LkMood) {
  const up = p.lag;
  g.save();
  g.translate(0.6, -p.br * 0.6 + up * 0.5);
  if (p.k === 'hurt') g.rotate(-0.13);
  lkBackHair(p.k === 'walk' ? 0.42 + 0.14 * Math.sin(p.wave * 2 + 1) : 0.05 + p.br * 0.05, up);
  lkFace(mood);
  lkBangs(up);
  g.save();
  g.translate(0.4, -18.4 + up * 0.7);
  g.rotate(-0.07 - (p.k === 'hurt' ? 0.14 : 0));
  g.scale(0.94, 0.94);
  lkHat(up);
  g.restore();
  g.restore();
}
// 翻滚：抱成一团，披风裹在背上
function lkRoll(p: HeroPose) {
  g.save();
  g.translate(0, 4);
  lkShape(LKC.red, LKC.redDk, 1.4, -4, -22, -18, -20, -25, -4, -22, 8, -19, 21, -6, 25, 6, 23, 0, 16, -4, 10, -4, -22);
  arc(GOLD, 2, 0, 1, 20, 1.7, 3.9);
  g.save();
  g.translate(4, -1);
  g.rotate(0.55);
  g.scale(0.86, 0.86);
  g.translate(-1, 9);
  lkBackHair(1, 0);
  lkFace('blink');
  lkBangs(0);
  g.translate(0.4, -18.4);
  lkHat(0);
  g.restore();
  // 收起来的腿和靴子
  lkLimb(LKC.pants, '#161935', 8, -8, 12, 5, 17);
  lkLimb(LKC.wrap, '#161935', 6, 5, 17, -7, 20);
  for (const [x, y, r] of [
    [-10, 19.6, 0.5],
    [4, 20.4, -0.2],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    lkShape(GOLD, '#8a520a', 1, -6, -3, -2, -4.6, 6, -4, 7, 0, 7, 4, 2, 4, -2, 4, -6, 4, -7, 1, -6, -3);
    rect(LKC.red, -6, 1.4, 12.6, 1.6, 0.8);
    g.restore();
  }
  lkLimb(LKC.coat, LKC.rim, 6, -10, 4, -3, 13, 7, 12);
  lkDot(8.4, 11.6, 3.4, LKC.skin, LKC.rim, 1);
  g.restore();
}
function lkWhole(p: HeroPose) {
  if (p.k === 'roll') return lkRoll(p);
  rigUpper(p, HIPY, () => {
    lkCape(p);
    lkArm(p, 1);
  });
  lkLeg(p, 1, LKC.pantsDk, '#161935');
  lkLeg(p, 0, LKC.pants, '#161935');
  rigUpper(p, HIPY, () => {
    lkSashTail(p);
    g.save();
    g.translate(0, HIPY);
    g.scale(1, 0.83);
    g.translate(0, -24.6);
    lkTorso(p);
    g.restore();
    g.translate(0, -2.4);
    lkHead(p, p.k === 'hurt' ? 'hurt' : p.blink ? 'blink' : 'grin');
    g.translate(0, 2.4);
    lkArm(p, 0);
  });
}
// 整个人缩一点，脚底不动：个头和原来差不多，受击看着不变
const LK_SIZE = 0.93;
function lkDraw(p: HeroPose) {
  g.save();
  g.translate(0, 34);
  g.scale(LK_SIZE, LK_SIZE);
  g.translate(0, -34);
  lkWhole(p);
  g.restore();
}
RIG.lion = { w: 82, h: 82, stride: 84, draw: lkDraw };
