// 倒霉鬼的倒霉事的画面：掉下来的瓦片、花盆、垃圾袋、招牌、被褥，摔倒和铲出去的样子。只读状态，不影响玩法。
import { P, T } from './state';
import { calm } from './dom';
import { g, circ, ell, rect, poly, line, arc, sprite, put } from './gfx';
import { SP } from './sprites';
import { JINX } from './foes-data';
import { clamp } from './util';

// 顺序和 JINX.things 一样
SP.jxThing = [
  // 瓦片
  sprite(38, 26, () => {
    poly('#4d5b6b', -16, 7, -13, -7, 13, -7, 16, 7);
    ell(0, 7, 16, 5, '#3a4654');
    ell(0, -7, 13, 4, '#75879a');
    for (const x of [-8, 0, 8]) line('#3a4654', 2, x * 0.85, -4, x, 6);
  }),
  // 花盆
  sprite(38, 48, () => {
    poly('#c4633a', -12, 2, 12, 2, 8, 20, -8, 20);
    rect('#dd7f4e', -14, -3, 28, 8, 2.5);
    line('#e9a273', 2, -7, 9, -5.5, 16);
    line('#2f8a55', 3, 0, -3, 0, -12);
    ell(-7, -7, 6.5, 3.4, '#3fae6b', 0.5);
    ell(7, -7, 6.5, 3.4, '#3fae6b', -0.5);
    for (let i = 0; i < 5; i++) circ(Math.cos(i * 1.257) * 5, -15 + Math.sin(i * 1.257) * 5, 3.8, '#ff8fb0');
    circ(0, -15, 3, '#ffd24a');
  }),
  // 垃圾袋
  sprite(42, 42, () => {
    ell(0, 5, 17, 14, '#3c4152');
    poly('#3c4152', -7, -6, 7, -6, 4, -11, 10, -17, 0, -14, -10, -17, -4, -11);
    line('#e2b23c', 3, -5, -9, 5, -9);
    arc('#6b7390', 2.6, -3, 4, 10, 3.4, 4.6);
    poly('#e9e2cf', 9, -2, 18, -8, 15, 3);
    line('#b9523a', 1.8, 12, -2.5, 15.5, -4.5);
  }),
  // 店铺招牌
  sprite(58, 34, () => {
    line('#6a4326', 2.6, -17, -15, -17, -9);
    line('#6a4326', 2.6, 17, -15, 17, -9);
    rect('#8e1820', -26, -11, 52, 25, 4);
    rect('#ffdf6e', -23, -8, 46, 19, 3);
    g.font = '900 14px "Microsoft YaHei", "PingFang SC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#c9252d';
    g.fillText('大甩卖', 0, 2);
  }),
  // 被褥
  sprite(56, 38, () => {
    rect('#d8455a', -25, -12, 50, 27, 9);
    rect('#ffe9d2', -25, -14, 50, 10, 5);
    for (const [x, y] of [
      [-14, 5],
      [1, 8],
      [15, 3],
    ]) {
      for (let i = 0; i < 5; i++) circ(x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.3, '#ffc2cb');
      circ(x, y, 1.9, '#ffd24a');
    }
    arc('#a82c42', 1.8, 0, 28, 24, 4.1, 5.3);
  }),
];
const body = (id: number) => (id % 2 ? SP.jinx : SP.jinxB);
const flip = (s, face: number) => (face < 0 && s.l) || s;
const stars = (x: number, y: number, t: number) => {
  for (let i = 0; i < 3; i++) {
    const a = (calm ? 0 : t * 5) + i * 2.1,
      px = x + Math.cos(a) * 15,
      py = y + Math.sin(a) * 5;
    poly('#ffe468', px - 4, py, px, py - 1.4, px + 4, py, px, py + 1.4);
    poly('#ffe468', px, py - 4, px + 1.4, py, px, py + 4, px - 1.4, py);
  }
};
// 出事时的身子。返回假就照平时画
export function jxDraw(e, face: number) {
  const q = e.jx;
  if (!q) return false;
  const t = T - q.t0,
    s = body(e.id);
  if (q.k === 'drop') {
    // 抬头愣住，发抖
    put(flip(s, face), e.x + (calm ? 0 : Math.sin(t * 50) * 1.2), e.y, e.z, face, -0.1 * face, e.fl > 0);
    return true;
  }
  const side = q.k === 'slide' ? (Math.cos(q.a) >= 0 ? 1 : -1) : face,
    u = clamp(t / (q.k === 'slide' ? 0.12 : JINX.trip), 0, 1);
  if (q.k === 'slide' && t < JINX.slide.sec)
    for (let i = 1; i < 4; i++) {
      g.globalAlpha = 0.4 - i * 0.1;
      ell(e.x - Math.cos(q.a) * i * 17, e.y + e.r - Math.sin(q.a) * i * 17, 11 - i * 2, 5 - i, '#e8ddc8');
    }
  g.globalAlpha = 1;
  // 铲出去是脚朝前往后仰，绊倒是脸朝下
  put(flip(s, side), e.x, e.y + e.r * 0.4 * u, e.z, side, (q.k === 'slide' ? -1.25 : 1.4) * side * u, e.fl > 0);
  if (q.k === 'slide' && t >= JINX.slide.sec) stars(e.x, e.y - e.r - 4, t);
  return true;
}
// 脚下越来越大的影子
export function jxGround(e) {
  if (e.jx?.k !== 'drop') return;
  const u = clamp((T - e.jx.t0) / JINX.warn, 0, 1);
  g.globalAlpha = 0.2 + 0.25 * u;
  ell(e.x, e.y + e.r + 3, 14 + 18 * u, 6 + 6 * u, '#10201c');
  g.globalAlpha = 1;
}
// 画在最上面的：正在往下掉的东西，和砸倒以后留下的一摊
export function jxTop() {
  const st = P.jx;
  if (!st) return;
  for (const e of st.busy) {
    const q = e.jx;
    if (!q || q.k !== 'drop' || e.hp <= 0) continue;
    const u = clamp((T - q.t0) / JINX.warn, 0, 1);
    g.globalAlpha = Math.min(1, u * 6);
    put(SP.jxThing[q.i], e.x, e.y - e.r - 6 - 170 * (1 - u * u), 1, 1, calm ? 0 : (1 - u) * 1.6);
    g.globalAlpha = 1;
  }
  for (const f of st.fall) {
    const t = T - f.t0,
      fade = clamp((JINX.lie - t) / 0.35, 0, 1),
      s = body(f.id);
    g.globalAlpha = fade;
    if (f.trip) put(flip(s, f.face), f.x, f.y + 6, f.z, f.face, 1.4 * f.face);
    else {
      // 压扁在下面，东西弹一下停住
      g.save();
      g.translate(f.x, f.y + 14);
      g.scale(1.25, 0.42);
      put(flip(s, f.face), 0, -10, f.z, f.face);
      g.restore();
      put(
        SP.jxThing[f.i],
        f.x,
        f.y - 2 - (calm ? 0 : Math.abs(Math.sin(t * 11)) * 12 * Math.max(0, 1 - t * 3)),
        1,
        1,
        0.12,
      );
    }
    stars(f.x, f.y - 24, t);
    g.globalAlpha = 1;
  }
}
