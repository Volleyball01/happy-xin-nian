// 金狮王的画面：主角贴纸 SP.lion2、脚下和头顶的效果。只读状态，不影响玩法。
import { P, T } from './state';
import { TAU, clamp, hash } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, put, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { RIG, heroPose, rigDraw, rigJoint, rigUpper, type HeroPose } from './hero-rig';
import { LK_FACE, lkHeadBase, lkLimb } from './hero-lion';
import { rigFaceAt } from './hero-face';
import { zdPaper, zdPut, type ZdTex } from './zodiac-draw';
import { calm } from './dom';
import { qualNow } from './quality-ui';
import { LIONM, lionSweep } from './morph-lion';
import type { Morph } from './morph';

const LIONC = { deep: '#e0851a', cream: '#fff3da', fire: '#ef5a24', pale: '#ffd968' };
// 一圈往一边卷的蓬松鬃毛
const lionTuft = (c: string, r0: number, r1: number, n: number, off = 0) => {
  g.fillStyle = c;
  circ(0, -18, r0, c);
  const at = (a: number, r: number): [number, number] => [Math.cos(a) * r, -18 + Math.sin(a) * r * 0.95];
  for (let i = 0; i < n; i++) {
    const a = ((i + off) / n) * TAU,
      h = (TAU / n) * 0.72;
    g.beginPath();
    g.moveTo(...at(a - h, r0 - 2));
    g.quadraticCurveTo(...at(a - h * 0.6, r1 + 1), ...at(a + h * 0.55, r1));
    g.quadraticCurveTo(...at(a + h * 0.4, r1 - 5), ...at(a + h, r0 - 2));
    g.fill();
  }
};
const lionRuff = () => {
  lionTuft(LIONC.fire, 33, 41, 13);
  lionTuft(GOLD, 29, 37, 13, 0.5);
  lionTuft(LIONC.pale, 25, 32, 13);
};
// 下巴和白胡子
const lionJaw = (y: number) => {
  g.fillStyle = LIONC.deep;
  g.beginPath();
  g.moveTo(-21, y - 7);
  g.quadraticCurveTo(0, y + 17, 21, y - 7);
  g.quadraticCurveTo(0, y + 6, -21, y - 7);
  g.fill();
  for (let i = -3; i < 4; i++) circ(i * 5.2, y + 6 - Math.abs(i) * 2.2, 4, LIONC.cream);
  for (let i = -2; i < 3; i++) circ(i * 5, y + 3 - Math.abs(i) * 1.8, 2.6, RED);
};
// 眼睛以上的半个狮头
const lionBrow = () => {
  for (const f of [-1, 1]) {
    ell(25 * f, -38, 9, 6, RED, -0.7 * f);
    ell(25 * f, -38, 5.6, 3.2, LIONC.cream, -0.7 * f);
  }
  g.fillStyle = GOLD;
  g.beginPath();
  g.ellipse(0, -21, 27, 23, 0, Math.PI * 0.93, Math.PI * 2.07);
  g.quadraticCurveTo(0, -4, -26, -16);
  g.fill();
  // 额头红底金边
  g.fillStyle = RED;
  g.beginPath();
  g.moveTo(-15, -38);
  g.quadraticCurveTo(0, -50, 15, -38);
  g.quadraticCurveTo(8, -28, 0, -23);
  g.quadraticCurveTo(-8, -28, -15, -38);
  g.fill();
  // 独角
  poly('#1d7568', -6, -41, -3, -50, 3, -59, 4, -49, 6, -41);
  poly('#59c9a5', -3, -42, -1, -50, 2.4, -56, 2, -48, 3, -42);
  circ(0, -36, 6, LIONC.pale);
  circ(0, -36, 4.4, '#cfeef5');
  circ(-1.4, -37.4, 1.5, '#fff');
  for (const f of [-1, 1]) {
    // 眼窝一圈白绒，眉毛红绒
    circ(13 * f, -23, 10.4, LIONC.cream);
    circ(13 * f, -23, 8.2, '#fff');
    circ(12.4 * f, -22, 5.2, INK);
    circ(12.4 * f - 1.8, -24, 1.9, '#fff');
    circ(12.4 * f + 1.8, -20, 1, '#fff');
    for (let i = 0; i < 4; i++) circ((6 + i * 5) * f, -33 + (i - 1.2) ** 2 * 0.9, 3.4, i % 2 ? '#ff8a2e' : LIONC.fire);
    swirl(RED, 1.8, 23 * f, -12, 4, f);
  }
  // 上唇
  for (let i = -4; i < 5; i++) circ(i * 4.9, -11.5 + Math.abs(i) * 0.3, 3.3, LIONC.cream);
  ell(0, -16, 7, 4.4, RED);
  ell(-1.6, -17.4, 2.6, 1.4, '#ff9a7a');
};
// 狮头里露出少年的脸，和平时是同一颗头、同一套表情。open 是嘴张多大
const lionHead = (open: number, p: HeroPose) => {
  lionRuff();
  ell(0, -4 + open / 2, 22, 15 + open / 2, '#7a0f18');
  g.save();
  g.translate(-1.4, 0.6 + open * 0.3);
  g.scale(0.92, 0.92);
  g.translate(1.6, -4);
  g.scale(0.84, 0.84);
  lkHeadBase(p.lag);
  rigFaceAt(LK_FACE, p);
  g.restore();
  lionJaw(10.5 + open);
  lionBrow();
};
// 身后的大红披风：站着两边展开，走起来整片往后扬，下摆是一排火苗
function lionCloak(p: HeroPose) {
  const b = p.cape,
    walk = p.k === 'walk',
    wv = (i: number) => (walk ? Math.sin(p.wave - i * 1.25) * (0.8 + i * 0.3) : p.br * 0.8 * Math.sin(i * 1.7)),
    // 下摆从右到左的几个点：站着和走着两套，按 b 过渡
    hem = [
      [38, 26, 18, 28],
      [24, 33, 5, 33],
      [8, 34, -11, 32],
      [-8, 34, -27, 28],
      [-24, 33, -42, 22],
      [-38, 26, -53, 9],
    ].map(([x, y, xw, yw], i): [number, number] => [x + (xw - x) * b, y + (yw - y) * b + wv(i)]);
  const path = (lift: number) => {
    g.beginPath();
    g.moveTo(9, 4);
    g.quadraticCurveTo(30 - 14 * b, 6, hem[0][0], hem[0][1] - lift);
    for (let i = 1; i < hem.length; i++) {
      const [x0, y0] = hem[i - 1],
        [x1, y1] = hem[i];
      g.quadraticCurveTo((x0 + x1) / 2 + 1, (y0 + y1) / 2 - 7, x1, y1 - lift);
    }
    g.bezierCurveTo(-32 - 15 * b, 10 - 19 * b + wv(3), -28 + 2 * b, 2 - 10 * b - wv(2), -9, 3);
    g.closePath();
  };
  g.lineJoin = 'round';
  path(0);
  g.strokeStyle = '#8c1018';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = LIONC.pale;
  g.fill();
  path(2.4);
  g.fillStyle = LIONC.fire;
  g.fill();
  path(5.2);
  g.fillStyle = RED;
  g.fill();
  // 褶子和金鳞
  for (const i of [2, 3, 4])
    line('#a81722', 2.2, -8, 8, hem[i][0] * 0.62 - 2, hem[i][1] * 0.6, hem[i][0] + 2, hem[i][1] - 10);
  for (let i = 1; i < 5; i++) arc(LIONC.pale, 1.5, hem[i][0] + 5, hem[i][1] - 11.5, 3.4, 0.35, 2.8);
}
// 变身后的身子：虎虎生风的毛裤腿和红靴子
function lionLeg(p: HeroPose, i: number) {
  const near = i === 0,
    st = p.step[i],
    walk = p.k === 'walk',
    hx = near ? -5 : 5.4,
    hy = 20 + p.bob * 0.7,
    fx = walk ? (near ? -2.6 : 2.8) + st.x * 9 : near ? -7.6 : 7.8,
    fy = 28.8 - st.y * 6.5,
    [kx, ky] = rigJoint(hx, hy, fx, fy, walk ? 5.4 : 4.6, 1),
    gold = near ? GOLD : LIONC.deep;
  lkLimb(gold, '#8c4a08', 9, hx, hy, kx, ky, fx, fy - 1);
  g.save();
  g.translate(fx, fy);
  g.rotate(st.toe);
  rect('#8c1018', -7, -0.6, 15, 7.4, 3.4);
  rect(near ? RED : '#a81722', -6, 0.2, 13, 5.8, 2.8);
  rect(LIONC.pale, -5.4, 3.8, 12, 1.6, 0.8);
  // 靴口一圈白绒
  for (let j = -1; j < 2; j++) circ(j * 4.2, -0.8, 2.9, LIONC.cream);
  g.restore();
}
function lionTorso() {
  // 白褂和平时一样，外面套一件金毛坎肩
  rect('#8c4a08', -13, 4, 26, 21, 8);
  rect('#fffaf0', -12, 5, 24, 19, 7);
  for (const f of [-1, 1]) {
    poly(GOLD, 12 * f, 5, 4.6 * f, 5, 3.6 * f, 14, 6 * f, 23, 12 * f, 23);
    for (let i = 0; i < 4; i++) circ((5 + (i % 2) * 0.8) * f, 7 + i * 4.6, 2, LIONC.pale);
    line(LIONC.deep, 1.3, 10 * f, 9, 9 * f, 20);
  }
  for (const y of [8.6, 12.4]) {
    line('#951a22', 1.1, -2.6, y, 2.6, y);
    circ(-2.6, y, 1, RED);
    circ(2.6, y, 1, RED);
  }
  rect('#8c1018', -13, 15.4, 26, 6, 2.6);
  rect(RED, -12.4, 16, 24.8, 4.8, 2);
  line(LIONC.pale, 0.9, -11, 18.4, 11, 18.4);
  circ(0, 18.6, 3.8, '#8c4a08');
  circ(0, 18.6, 3, LIONC.pale);
  circ(0, 18.6, 1.4, RED);
}
function lionArms(p: HeroPose, open: number, lift: number) {
  // 两只手举着狮头
  for (const f of [-1, 1]) {
    const hx = 29 * f,
      hy = 4 + open * 0.6 + lift;
    lkLimb('#fffaf0', '#ddc9b4', 5, 10 * f, 13, 22 * f, 17 + lift * 0.4, hx - f, hy + 3);
    line(RED, 5, hx - 2.4 * f, hy + 7.6, hx - 1.7 * f, hy + 5.6);
    circ(hx, hy, 4.6, '#eeae84');
    circ(hx, hy, 3.7, '#ffd9b3');
  }
}
function lionRig(q: HeroPose) {
  // 狮头很大，走路的起伏再收一半，看着才稳
  const p = { ...q, bob: q.bob * 0.5, lean: q.lean * 0.6, sq: q.sq * 0.5, lag: q.lag * 0.5 },
    open = 2 + p.sq * 2.4 + (p.k === 'hurt' ? 1.6 : 0),
    lift = -p.br * 0.7 + p.lag * 0.9;
  rigUpper(p, 20, () => lionCloak(p));
  lionLeg(p, 1);
  lionLeg(p, 0);
  rigUpper(p, 20, () => {
    lionTorso();
    if (p.bare) return;
    g.save();
    g.translate(p.k === 'walk' ? 1 : 0, lift);
    lionHead(open, p);
    g.restore();
    lionArms(p, open, lift);
  });
}
RIG.lion2 = { w: 112, h: 122, stride: 84, bare: true, face: LK_FACE, draw: lionRig };
SP.lion2 = (['stand', 'walk'] as const).map(k => sprite(112, 122, () => lionRig(heroPose(k))));
// 甩头时身子和头分开画，头的正中在原点
SP.lionBody = sprite(112, 122, () => lionRig({ ...heroPose('stand'), bare: true }));
SP.lionHead = sprite(104, 104, () => {
  g.translate(0, 16);
  lionHead(7, heroPose('stand'));
});
// 扑出去的样子，朝右：只有狮头和两只前爪，后半身是 lionCape 画的披风
const leapCurve = (c: string, w: number, ...p: number[]) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
  g.stroke();
};
const leapPaw = (x: number, y: number, r: number, k: number, c: string) => {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(k, k);
  // 弯钩一样的爪子
  for (const i of [-1, 0, 1]) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(9, i * 6 - 3);
    g.quadraticCurveTo(20, i * 6 - 3, 20, i * 6 + 6);
    g.quadraticCurveTo(15, i * 6 + 2, 9, i * 6 + 3);
    g.fill();
  }
  ell(2, 0, 11, 10.5, c);
  for (const i of [-1, 0, 1]) circ(9, i * 6, 4.4, c);
  for (const i of [-0.5, 0.5]) line(LIONC.deep, 1.6, 6, i * 6.4, 11, i * 6.4);
  g.restore();
};
const leapArt = () => {
  // 远处的前腿，暗一点
  leapCurve(LIONC.deep, 15, 4, 18, 22, 46, 48, 46);
  leapPaw(55, 45, 0.1, 0.9, LIONC.deep);
  // 鬃毛：前短后长，全往后飘
  const hx = 26,
    hy = -16,
    mane = (c: string, n: number, r0: number, long: number, off: number) => {
      circ(hx, hy, r0, c);
      g.fillStyle = c;
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * TAU,
          away = (1 - Math.cos(a)) / 2, // 朝后的那边是 1
          r = r0 + 5 + long * away,
          h = 0.34,
          t = a + (a < Math.PI ? 0.22 : -0.22) * away;
        g.beginPath();
        g.moveTo(hx + Math.cos(a - h) * (r0 - 3), hy + Math.sin(a - h) * (r0 - 3));
        g.quadraticCurveTo(
          hx + Math.cos(a - h * 0.7) * r * 0.86,
          hy + Math.sin(a - h * 0.7) * r * 0.86,
          hx + Math.cos(t) * r,
          hy + Math.sin(t) * r,
        );
        g.quadraticCurveTo(
          hx + Math.cos(a + h * 0.7) * r * 0.8,
          hy + Math.sin(a + h * 0.7) * r * 0.8,
          hx + Math.cos(a + h) * (r0 - 3),
          hy + Math.sin(a + h) * (r0 - 3),
        );
        g.fill();
      }
    };
  mane('#c9400f', 15, 33, 30, 0);
  mane(LIONC.fire, 15, 31, 18, 0.5);
  mane(GOLD, 14, 27, 14, 0);
  mane(LIONC.pale, 13, 23, 9, 0.5);
  // 近处的前腿压在鬃毛上，直直探出去
  leapCurve(LIONC.deep, 18, 12, 20, 40, 34, 68, 24);
  leapCurve(GOLD, 14, 12, 19, 40, 32.5, 68, 22.5);
  for (let i = -1; i < 2; i++) circ(61, 24 + i * 6, 4.4, LIONC.cream);
  leapPaw(74, 22, -0.1, 1.1, GOLD);
  // 头：三分之二侧脸，嘴筒子往前伸
  ell(6, -40, 8, 10, RED, -0.7);
  ell(6.5, -39, 4.6, 6.4, LIONC.cream, -0.7);
  circ(30, -20, 23, GOLD);
  // 张开的大嘴
  g.fillStyle = '#7a0f18';
  g.beginPath();
  g.moveTo(28, -10);
  g.quadraticCurveTo(48, -14, 67, -14);
  g.quadraticCurveTo(66, 8, 47, 15);
  g.quadraticCurveTo(30, 12, 28, -10);
  g.fill();
  ell(46, 6, 11, 5, '#f0604e', 0.2);
  // 下巴和白胡子
  leapCurve(LIONC.deep, 9, 26, 0, 32, 19, 57, 13);
  leapCurve(GOLD, 5.5, 26, -1, 32, 17.5, 57, 11.5);
  for (let i = 0; i < 5; i++) circ(32 + i * 5.4, 17 + Math.sin(i * 0.8) * 2.4, 4, LIONC.cream);
  poly('#fff', 53, 10, 59, 9, 57.5, -1);
  poly('#fff', 43, 12, 48, 11.5, 45, 4);
  // 上颚、獠牙
  poly('#fff', 56, -12, 64, -13, 61.5, 2);
  poly('#fff', 43, -11, 49, -12, 46, -2);
  ell(51, -19, 18, 9.5, LIONC.cream, -0.06);
  ell(49, -23, 17, 7, GOLD, -0.06);
  for (let i = 0; i < 6; i++) circ(36 + i * 5.6, -11.5 - i * 0.3, 3, LIONC.cream);
  ell(66, -24, 6.4, 5, RED, 0.2);
  ell(64.6, -25.8, 2.4, 1.3, '#ff9a7a', 0.2);
  // 瞪圆的眼，眉毛往下压
  circ(52, -33, 7, '#fff');
  circ(54, -32.4, 3.8, INK);
  circ(53, -34, 1.3, '#fff');
  circ(33, -31, 9.6, LIONC.cream);
  circ(33.6, -31, 8, '#fff');
  circ(36.4, -30, 4.9, INK);
  circ(34.8, -32, 1.8, '#fff');
  for (let i = 0; i < 5; i++) circ(21 + i * 5.4, -42 + i * 1.5, 4, i % 2 ? '#ff8a2e' : LIONC.fire);
  for (let i = 0; i < 3; i++) circ(49 + i * 4.6, -39.5 - i * 0.6, 3, i % 2 ? LIONC.fire : '#ff8a2e');
  swirl(RED, 2, 22, -14, 4.6, 1);
  // 额头镜子和往后掠的独角
  circ(41, -46, 6, LIONC.pale);
  circ(41, -46, 4.4, '#cfeef5');
  circ(39.6, -47.4, 1.5, '#fff');
  poly('#1d7568', 24, -46, 18, -56, 8, -65, 23, -62, 34, -48);
  poly('#59c9a5', 27, -48, 21, -56, 13, -62, 23, -59.5, 32, -49);
};
SP.lionLeap = sprite(214, 150, leapArt);

// ---------- 场上的贴图，用到才画 ----------
const lionTexs: Record<string, ZdTex> = {};
const LION_ART: Record<string, () => ZdTex> = {
  glow: () =>
    zdPaper(200, 200, 0.6, 0, () => {
      const q = g.createRadialGradient(0, 0, 4, 0, 0, 98);
      q.addColorStop(0, '#ffe27a');
      q.addColorStop(0.55, '#ffc43e99');
      q.addColorStop(1, '#ffb02e00');
      circ(0, 0, 98, q);
    }),
  // 狮被的一节：横着是走向
  quilt: () =>
    zdPaper(46, 58, 2, 1, () => {
      // 一层压一层，露出来的是朝后（左）的半圈，所以花样都画在左边
      for (let i = -4; i < 5; i++) {
        const a = Math.PI + i * 0.36;
        circ(Math.cos(a) * 16.5, Math.sin(a) * 21.5, 4.4, Math.abs(i) > 2 ? LIONC.cream : i % 2 ? GOLD : LIONC.pale);
      }
      ell(0, 0, 17, 22, LIONC.deep);
      ell(1.2, 0, 16.4, 20.6, GOLD);
      for (const y of [-12, 12]) {
        circ(-7.4, y, 3.4, LIONC.pale);
        circ(-6.2, y, 2, LIONC.deep);
      }
      // 背脊上一排红绒球
      circ(-10.5, 0, 5, RED);
      circ(-11.6, -1.4, 1.7, '#ff8a6a');
    }),
  tail: () =>
    zdPaper(46, 40, 2, 2, () => {
      // 尖朝左，接在最后
      poly(LIONC.fire, 12, -8, -2, -18, -4, -10, -20, -12, -11, -3, -22, 2, -10, 5, -16, 14, -2, 11, 2, 18, 12, 8);
      poly(LIONC.pale, 12, -5, 0, -11, -2, -5, -12, -6, -6, 0, -12, 4, -3, 5, 0, 11, 12, 5);
      ell(12, 0, 7, 11, RED);
    }),
  // 落地的裂纹：半径 100
  crack: () =>
    zdPaper(216, 216, 1.2, 0, () => {
      // 地面震出的碎光：离开圆心一点，一长一短
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.2,
          at = (r: number, d: number) => [Math.cos(a + d) * r, Math.sin(a + d) * r],
          end = i % 2 ? 62 : 98,
          shard = (c: string, k: number) =>
            poly(
              c,
              ...at(34 + 6 * (1 - k), 0),
              ...at(48, -0.13 * k),
              ...at(end - 8 * (1 - k), 0.03),
              ...at(50, 0.13 * k),
            );
        shard('#c25a12', 1.3);
        shard(i % 2 ? '#ff8a2e' : GOLD, 0.95);
        shard('#fff6d0', 0.4);
        if (i % 2 === 0) continue;
        // 短的那道外头接一朵剪纸云
        const b = a,
          x = Math.cos(b) * 80,
          y = Math.sin(b) * 80;
        g.save();
        g.translate(x, y);
        g.rotate(b + Math.PI / 2);
        line('#ffd35e', 8, -13, 8, 13, 8);
        const red = i % 4 === 1 ? RED : '#e8352a';
        swirl(red, 4.2, -8, 0, 7, -1);
        swirl(red, 4.2, 8, 0, 7, 1);
        line(red, 4.2, -14, 8, 14, 8);
        g.restore();
      }
      arc('#ffd35e', 4, 0, 0, 104, 0, TAU);
    }),
  up: () =>
    zdPaper(94, 98, 3, 1.5, () => {
      g.translate(0, 18);
      lionRuff();
      ell(0, -5, 22, 10, '#7a0f18');
      lionBrow();
      for (const f of [-1, 1]) poly('#fff', 8 * f, -8, 15 * f, -8, 11 * f, 2);
    }),
  low: () =>
    zdPaper(56, 34, 3, 1.5, () => {
      for (const f of [-1, 1]) poly('#fff', 12 * f, 0, 18 * f, -4, 16 * f, -12);
      lionJaw(0);
    }),
};
const lionTex = (k: string) => (lionTexs[k] ??= LION_ART[k]());

// 狮被的位置只为了好看，记在画面这边；换场、换局时主角跳走了就重新排
const LION_GAP = 14;
let lionTrail: { x: number; y: number }[] = [];
function lionFollow(sz: number) {
  const a = { x: P.x - (P.face || 1) * 5 * sz, y: P.y + 13 * sz },
    h = lionTrail[0];
  if (!h || Math.hypot(h.x - a.x, h.y - a.y) > 160)
    lionTrail = Array.from({ length: 6 }, (_, i) => ({ x: a.x - (P.face || 1) * LION_GAP * (i + 1), y: a.y }));
  let q = a;
  lionTrail.forEach((s, i) => {
    const gap = (i ? LION_GAP : 15) * sz,
      dx = s.x - q.x,
      dy = s.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > gap) {
      s.x = q.x + (dx / m) * gap;
      s.y = q.y + (dy / m) * gap;
    }
    q = s;
  });
  return a;
}
// 起跳后 t 秒离地多高
const lionUp = (t: number) => {
  const q = t / LIONM.pounce.air;
  return q > 0 && q < 1 ? Math.sin(q * Math.PI) * LIONM.pounce.high * (calm ? 0.5 : 1) : 0;
};
export function lionGround(m: Morph, sz: number) {
  const since = T - m.at,
    boot = since < 0.9 && !calm ? 1 + (0.9 - since) * 1.2 : 1;
  if (qualNow() < 2) {
    g.globalAlpha = 0.5 + (calm ? 0 : 0.1 * Math.sin(T * 4));
    zdPut(lionTex('glow'), P.x, P.y + 20 * sz, 0.74 * sz * boot, 0, 1, 0.42 * sz * boot);
    g.globalAlpha = 1;
  }
  for (const o of m.o.land || []) {
    const q = o.t / LIONM.pounce.sec;
    g.globalAlpha = 0.85 * clamp((1 - q) * 1.6, 0, 1);
    zdPut(
      lionTex('crack'),
      o.x,
      o.y + 12,
      (LIONM.pounce.r / 104) * (calm ? 1 : 1 - 0.6 * (1 - Math.min(1, q * 5)) ** 2),
    );
    g.globalAlpha = 1;
  }
  const a = lionFollow(sz),
    L = lionTrail,
    go = P.walk > 0 && !calm,
    at = (i: number) => {
      const s = L[i],
        q = L[i - 1] || a,
        r = Math.atan2(q.y - s.y, q.x - s.x),
        w = go ? Math.sin(T * 9 - i * 0.9) * (1 + i * 0.5) : 0;
      return [s.x - Math.sin(r) * w, s.y + Math.cos(r) * w - lionUp(m.o.leap - 0.035 * (i + 1)) * sz, r];
    };
  if (P.dash > 0) return; // 狮扑腾空时换成披风
  // 后面那位搭档只露两只脚
  const [bx, by] = at(4),
    st = go ? Math.sin(P.walk * 28) * 3 : 0;
  ell(bx, by + 21 * sz, 14 * sz, 4 * sz, '#0f4f4988');
  for (const f of [-1, 1]) {
    line(GOLD, 8 * sz, bx + 5 * f * sz, by + 6 * sz, bx + 6 * f * sz, by + (15 + st * f * 0.6) * sz);
    ell(bx + 6 * f * sz, by + (18 + st * f * 0.6) * sz, 6 * sz, 3.4 * sz, RED);
  }
  const [tx, ty, tr] = at(5);
  zdPut(lionTex('tail'), tx, ty, 1.05 * sz, tr);
  for (let i = 4; i >= 0; i--) {
    const [x, y, r] = at(i);
    zdPut(lionTex('quilt'), x, y, (1 - i * 0.055) * sz, r);
  }
}
// 狮王披风：沿着刚飞过的弧线往后拖，红底金边，末尾三道火苗
const CAPE = { n: 10, gap: 0.019, long: 14 }; // 几节、每节隔多久、多长
function lionCape(m: Morph, o: any, k: number, tilt: number, f: number) {
  const n = CAPE.n,
    c = LIONM.pounce,
    t = m.o.leap,
    // 披风系在脖子后面
    ax = -4,
    ay = -4,
    nx = (ax * Math.cos(tilt) - ay * Math.sin(tilt)) * f * k,
    ny = (ax * Math.sin(tilt) + ay * Math.cos(tilt)) * k,
    mid: number[][] = [];
  // 每节一样长，方向顺着飞过的弧线；竖着扑时往身后斜一点，不挡在正前面
  let x = o.x + nx,
    y = o.y - lionUp(t) * k + ny;
  for (let i = 0; i <= n; i++) {
    const q = i / n,
      b = i * CAPE.gap,
      wave = calm ? 0 : Math.sin(T * 22 - i * 0.9) * 10 * q * k,
      vx = -P.dx * c.v * CAPE.gap - f * Math.abs(P.dy) * 9,
      vy = -P.dy * c.v * CAPE.gap * 0.8 + lionUp(t - b) - lionUp(t - b - CAPE.gap),
      l = Math.hypot(vx, vy) || 1;
    mid.push([x - (vy / l) * wave, y + (vx / l) * wave]);
    x += (vx / l) * CAPE.long * k;
    y += (vy / l) * CAPE.long * k;
  }
  capeArt(mid, k);
}
// mid 是披风中线上的点，从脖子到末尾
function capeArt(mid: number[][], k: number) {
  const n = CAPE.n;
  const at = (i: number, side: number): number[] => {
      const a = mid[Math.max(0, i - 1)],
        b = mid[Math.min(n, i + 1)],
        l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        w = side * k;
      return [mid[i][0] + ((a[1] - b[1]) / l) * w, mid[i][1] - ((a[0] - b[0]) / l) * w];
    },
    // 脖子那里收得窄，越往后越宽
    wide = (i: number) => 15 + 27 * Math.sin((i / n) * 2.05),
    // inset 是比外沿收进来多少
    shape = (inset: number) => {
      const L: number[][] = [],
        R2: number[][] = [];
      for (let i = 0; i <= n; i++) {
        L.push(at(i, wide(i) - inset));
        R2.push(at(i, -(wide(i) - inset)));
      }
      const [ex, ey] = mid[n],
        [px, py] = mid[n - 1],
        l = Math.hypot(ex - px, ey - py) || 1,
        ux = (ex - px) / l,
        uy = (ey - py) / l,
        tip = (side: number, out: number) => {
          const p = at(n, side);
          return [p[0] + ux * out * k, p[1] + uy * out * k];
        },
        w = wide(n) - inset;
      g.beginPath();
      const run = (a: number[][]) => {
        for (let i = 0; i < a.length - 1; i++)
          g.quadraticCurveTo(a[i][0], a[i][1], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2);
      };
      g.moveTo(L[0][0], L[0][1]);
      run(L);
      for (const [a, b] of [
        [w * 1.02, 40 - inset * 2.6],
        [w * 0.64, 6 - inset],
        [w * 0.42, 30 - inset * 2],
        [w * 0.2, 6 - inset],
        [0, 56 - inset * 3],
        [-w * 0.2, 6 - inset],
        [-w * 0.42, 30 - inset * 2],
        [-w * 0.64, 6 - inset],
        [-w * 1.02, 40 - inset * 2.6],
      ])
        g.lineTo(...(tip(a, b) as [number, number]));
      run(R2.reverse());
      g.closePath();
    };
  g.lineJoin = g.lineCap = 'round';
  // 两条软飘带从披风角上甩出去，比披风还长一截：一路起浪、往外卷，根宽梢细
  for (const side of [-1, 1]) {
    const a = at(n - 2, side * wide(n - 2) * 0.86),
      [ex, ey] = mid[n],
      [px, py] = mid[n - 1],
      l = Math.hypot(ex - px, ey - py) || 1,
      ux = (ex - px) / l,
      uy = (ey - py) / l,
      nx = -uy * side,
      ny = ux * side,
      pts = Array.from({ length: 13 }, (_, i) => {
        const u = i / 12,
          wave = Math.sin(u * 6 - (calm ? 0 : T * 9) + side) * 9 * u,
          out = 20 * u * u + wave;
        return [a[0] + ux * 92 * k * u + nx * out * k, a[1] + uy * 92 * k * u + ny * out * k];
      });
    for (const [col, fat] of [
      ['#fff8ea', 3],
      [LIONC.pale, 0],
      [LIONC.fire, -3.4],
    ] as [string, number][]) {
      const edge = (s: number) =>
        pts.map(([x, y], i) => {
          const [ax, ay] = pts[Math.max(0, i - 1)],
            [bx, by] = pts[Math.min(12, i + 1)],
            d = Math.hypot(bx - ax, by - ay) || 1,
            r = Math.max(0.4, 7.4 * (1 - (i / 12) * 0.8) + fat) * k * s;
          return [x - ((by - ay) / d) * r, y + ((bx - ax) / d) * r];
        });
      g.fillStyle = col;
      g.beginPath();
      for (const [x, y] of [...edge(1), ...edge(-1).reverse()]) g.lineTo(x, y);
      g.fill();
    }
  }
  g.lineJoin = 'round';
  shape(0);
  g.strokeStyle = '#fff8ea';
  g.lineWidth = 6 * k;
  g.stroke();
  g.fillStyle = LIONC.pale;
  g.fill();
  shape(3);
  g.fillStyle = LIONC.fire;
  g.fill();
  shape(6.5);
  g.fillStyle = RED;
  g.fill();
  // 一排排金鳞，越往后越疏
  g.strokeStyle = LIONC.pale;
  g.lineWidth = 2 * k;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 2; i < n; i++) {
    const back = Math.atan2(mid[i + 1][1] - mid[i][1], mid[i + 1][0] - mid[i][0]);
    for (const j of i % 2 ? [-1, -0.34, 0.34, 1] : [-0.67, 0, 0.67]) {
      const [x, y] = at(i, j * wide(i) * 0.62),
        r = 5.6 * k;
      g.moveTo(x + Math.cos(back - 1.25) * r, y + Math.sin(back - 1.25) * r);
      g.arc(x, y, r, back - 1.25, back + 1.25);
    }
  }
  g.stroke();
}
// 图鉴里的飞扑：身子加披风，和游戏里腾空那一下一样
SP.lionFly = sprite(390, 200, () => {
  g.translate(82, 0);
  capeArt(
    Array.from({ length: CAPE.n + 1 }, (_, i) => [-4 - i * CAPE.long, -4 + i * i * 0.3 - Math.sin(i * 0.8) * 4]),
    1,
  );
  leapArt();
});
// 主角换姿势：腾空、落地一顿、甩头。画了返回真
export function lionHero(m: Morph, o: any, sz: number) {
  const s = m.o,
    air = LIONM.pounce.air,
    f = P.face || 1,
    al = g.globalAlpha;
  if (P.dash > 0) {
    const q = clamp(s.leap / air, 0, 1),
      // 先昂头往上蹿，再低头往下扑；往上下扑时身子也跟着斜
      tilt = -0.5 + 1.05 * q + Math.atan2(P.dy, Math.abs(P.dx) + 0.6) * 0.45,
      pose = (back: number, k: number) => {
        const t = s.leap - back;
        if (t < 0) return;
        g.globalAlpha = al * k;
        put(
          SP.lionLeap,
          o.x - P.dx * LIONM.pounce.v * back,
          o.y - P.dy * LIONM.pounce.v * back - lionUp(t) * sz,
          sz * (0.9 + 0.16 * Math.sin(q * Math.PI)),
          f,
          tilt * f,
        );
      };
    if (!calm && qualNow() < 2) {
      pose(0.1, 0.16);
      pose(0.05, 0.3);
    }
    g.globalAlpha = al;
    lionCape(m, o, sz * (0.9 + 0.16 * Math.sin(q * Math.PI)), tilt, f);
    pose(0, 1);
    return true;
  }
  // 甩头时头在 lionTop 里画，压在鬃毛上面
  if (s.mane && o === P) {
    const w = s.mane,
      c = LIONM.mane,
      lean = w.t < c.back ? -w.d * 5 * (w.t / c.back) : w.d * 6 * lionSweep(w.t) * clamp((c.sec - w.t) * 4, 0, 1);
    if (!rigDraw('lion2', o, sz, { bare: true, dx: lean * sz })) put(SP.lionBody, o.x + lean * sz, o.y, sz, f);
    return true;
  }
  const down = s.leap - air;
  if (down >= 0 && down < 0.2 && !calm) {
    // 落地：压扁再弹回来，脚底不动
    const k = Math.cos((down / 0.2) * Math.PI * 0.5);
    if (!rigDraw('lion2', o, sz, { sx: 1 + 0.24 * k, sy: 1 - 0.26 * k, dy: 33 * sz * 0.26 * k })) {
      g.save();
      g.translate(o.x, o.y + 33 * sz);
      g.scale(1 + 0.24 * k, 1 - 0.26 * k);
      put(SP.lion2[0], 0, -33 * sz, sz, f);
      g.restore();
    }
    return true;
  }
  return false;
}
// 狮王甩头：先往后仰，长鬃毛跟着头抡过去，末了昂头一抖
function lionToss(w: any, sz: number) {
  const c = LIONM.mane,
    go = lionSweep(w.t),
    back = clamp(w.t / c.back, 0, 1),
    end = clamp((c.sec - w.t) / (c.sec - c.back - c.whip), 0, 1), // 扫完以后 1 到 0
    live = w.t > c.back,
    speed = live && end >= 1 ? Math.sin(go * Math.PI) : 0, // 甩得多快，鬃毛就拖得多弯
    push = (live ? 11 * Math.min(1, go * 2) * end : -7 * back) * sz,
    hx = P.x + Math.cos(w.a) * push,
    hy = P.y - 18 * sz + Math.sin(w.a) * push * 0.7,
    lead = w.a + w.d * c.arc * (go - 0.5);
  if (live && end > 0) {
    const n = qualNow() >= 2 ? 7 : 13,
      long = (0.35 + 0.65 * Math.min(1, go * 2.4)) * (0.3 + 0.7 * end),
      a = calm ? 0.8 : 1;
    // 外沿一道金光
    if (speed > 0.05) {
      g.globalAlpha = 0.5 * speed;
      g.strokeStyle = LIONC.pale;
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(hx, hy, c.r * 0.97, lead - w.d * 1.1 * Math.min(1, go * 2), lead, w.d < 0);
      g.stroke();
    }
    g.globalAlpha = a * Math.min(1, end * 1.8);
    for (let i = n - 1; i >= 0; i--) {
      // 一绺一绺的：根粗梢细，梢往后甩，后面的慢半拍
      const f = i / (n - 1),
        th = lead - w.d * f * (0.95 * Math.min(1, go * 2.2)),
        r = c.r * long * (0.98 - 0.3 * hash(i, 5)) * (1 - 0.18 * f),
        lag = w.d * (0.16 + 0.5 * speed + 0.12 * Math.sin(w.t * 22 - i)),
        at = (ang: number, d: number): [number, number] => [hx + Math.cos(ang) * d, hy + Math.sin(ang) * d],
        half = (22 - 5 * f) * sz,
        lock = (col: string, k: number, rr: number) => {
          const px = -Math.sin(th) * half * k,
            py = Math.cos(th) * half * k,
            [bx, by] = at(th, 20 * sz),
            [mx, my] = at(th - lag * 0.15, rr * 0.62),
            [ex, ey] = at(th - lag, rr);
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(bx + px, by + py);
          g.quadraticCurveTo(mx + px * 1.25, my + py * 1.25, ex, ey);
          g.quadraticCurveTo(mx - px * 0.95, my - py * 0.95, bx - px, by - py);
          g.fill();
        };
      lock('#b8400f', 1.18, r + 5);
      lock(i % 3 === 1 ? LIONC.fire : i % 3 ? LIONC.pale : GOLD, 0.94, r);
      lock(i % 3 === 1 ? '#ff9a4a' : '#fff0b0', 0.34, r * 0.8);
    }
    g.globalAlpha = 1;
  }
  const tip = live ? -0.6 + 1.35 * go : -0.6 * back,
    shake = live && end < 1 && !calm ? Math.sin(end * 18) * 0.12 * end : 0,
    big = 1.12 + (live ? 0.2 * end : 0.12 * back);
  g.save();
  g.translate(hx, hy + 14 * sz);
  g.rotate(w.d * (tip * (live ? end : 1) + shake));
  put(SP.lionHead, 0, -14 * sz, sz * big, P.face || 1);
  g.restore();
}
export function lionTop(m: Morph, sz: number) {
  const o = m.o;
  if (o.mane && P.dash <= 0) lionToss(o.mane, sz);
  for (const b of o.land || []) {
    // 大狮头虚影：张着嘴扑下来，咬合，散掉
    const t = b.t / 0.55;
    if (t >= 1) continue;
    const bite = calm ? 1 : clamp(t / 0.4, 0, 1) ** 2,
      k = 2.5 * (calm ? 1 : 1.25 - 0.25 * bite),
      y = b.y - 34 - (1 - bite) * 26;
    if (t < 0.7) {
      // 三道爪痕
      g.globalAlpha = 1 - t / 0.7;
      for (const i of [-1, 0, 1]) {
        const u = calm ? 1 : clamp(t * 5 - (i + 1) * 0.25, 0, 1),
          x = b.x + b.f * (34 + i * 22),
          p = [
            x - b.f * 16,
            b.y - 40,
            x + b.f * (4 - 16 * (1 - u)),
            b.y - 40 + 34 * u,
            x + b.f * (-2 - 14 * (1 - u)),
            b.y - 40 + 76 * u,
          ];
        line('#c8380f', 9, ...p);
        line('#fff3c0', 4, ...p);
      }
    }
    g.globalAlpha = 0.34 * clamp((1 - t) * 2.2, 0, 1);
    zdPut(lionTex('low'), b.x, y + (28 + (1 - bite) * 24) * k * 0.9, k, 0, b.f);
    zdPut(lionTex('up'), b.x, y - (1 - bite) * 14, k, 0, b.f);
    g.globalAlpha = 1;
  }
  if (calm || qualNow() >= 2 || P.dash > 0) return;
  // 鬃毛边上飘几点金光
  for (let i = 0; i < 5; i++) {
    const f = (T * 0.7 + i * 0.37) % 1,
      a = i * 2.4 + Math.floor(T * 0.7 + i * 0.37),
      s = 4.4 * Math.sin(f * Math.PI) * sz,
      x = P.x + Math.cos(a) * 42 * sz,
      y = P.y + (-14 + Math.sin(a) * 30 - f * 16) * sz;
    poly('#fff0a8', x - s, y, x, y - s * 1.7, x + s, y, x, y + s * 1.7);
  }
}
