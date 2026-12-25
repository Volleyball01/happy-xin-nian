// 月老、门神、哪吒、二郎神：画面。贴纸开局前画好，每帧只贴图和画几条线。只读状态，不影响玩法。
import { P, T } from './state';
import { calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, put } from './gfx';
import { body, face } from './sprites-hero';
import { size, pw, onScreen, near, note } from './stats';
import { sfx } from './audio';
import { mapAt } from './map';
import { hurt, lvD } from './combat';
import { gods1Use } from './gods-1';
import { GD } from './gods-data';
import { qualNow } from './quality-ui';
import type { GodSt } from './gods';

const godStill = () => calm || qualNow() >= 2;

// ---------- 贴纸 ----------
const yueHeart = sprite(
  16,
  15,
  () => {
    circ(-3, -2, 4, RED);
    circ(3, -2, 4, RED);
    poly(RED, -6.8, -0.6, 6.8, -0.6, 0, 7);
    circ(-3.6, -3.2, 1.3, '#ffc9cf');
  },
  1.5,
);
export const yueMan = sprite(72, 92, () => {
  body(0, '#d22c33', '#a31622');
  face('#ffd9bb');
  // 笑眯眯的白眉、长白胡子
  line('#fff', 3.2, -10, -7, -5, -10, -2, -7);
  line('#fff', 3.2, 10, -7, 5, -10, 2, -7);
  poly('#fff', -11, 2, -5, 0, 0, 3, 5, 0, 11, 2, 9, 13, 3, 23, 0, 27, -3, 23, -9, 13);
  line('#d8d2c8', 1, -4, 8, -2, 22);
  line('#d8d2c8', 1, 4, 8, 2, 22);
  ell(0, 3.4, 3.6, 2, '#c0564a');
  // 白发髻，红绳系着，插一弯小月亮
  circ(-11, -13, 5, '#fff');
  circ(11, -13, 5, '#fff');
  ell(0, -16, 12, 6, '#fff');
  circ(0, -23, 7, '#fff');
  line(RED, 3, -6, -19, 6, -19);
  circ(0, -33, 6.5, GOLD);
  circ(3, -35, 5.6, '#a31622');
  // 左手一团红线，右手姻缘簿
  circ(-21, 19, 8.5, '#e8343c');
  arc('#ffb0b0', 1.2, -21, 19, 5.5, 0.4, 2.8);
  arc('#ffb0b0', 1.2, -23, 17, 6, -0.6, 1.4);
  arc('#8f1119', 1.2, -20, 21, 6, 2.6, 5);
  line('#e8343c', 1.6, -15, 24, -10, 30, -16, 35);
  rect('#2f6f8f', 14, 8, 17, 21, 2);
  rect('#fff3da', 17, 10, 6, 17, 1);
  for (const y of [13, 17, 21]) line(INK, 1.2, 18.5, y, 21.5, y);
  line(GOLD, 1.6, 28, 9, 28, 28);
});

// 门神：秦叔宝白脸双锏，尉迟恭黑脸双鞭。靠旗、帅盔、铠甲，两帧：举起和劈下
const menFlags = (c: string) => {
  for (const f of [-1, 1]) {
    line('#8a5a2b', 2.4, f * 6, 6, f * 25, -36);
    poly(c, f * 25, -37, f * 36, -16, f * 14, -18);
    line(GOLD, 2, f * 25, -37, f * 36, -16, f * 14, -18);
    circ(f * 25, -39, 2.6, GOLD);
  }
};
const menArm = (dark: boolean, f: number, down: boolean) => {
  g.save();
  g.translate(f * 17, 17);
  g.rotate(f * (down ? 1.95 : 0.55));
  rect(GOLD, -2.6, -3, 5.2, 10, 2);
  rect(RED, -5.5, -6, 11, 4, 1);
  if (dark) {
    // 竹节鞭：一节一节的铁疙瘩
    line('#4d5866', 4, 0, -7, 0, -34);
    for (let i = 0; i < 5; i++) ell(0, -10 - i * 5.4, 4.6, 2.6, i % 2 ? '#8d9aab' : '#6b7787');
    circ(0, -36, 2.6, '#c9d3df');
  } else {
    // 锏：四棱长铜条
    rect('#d99a1e', -4, -36, 8, 30, 1);
    rect('#ffe28a', -2.8, -35, 2.6, 28, 1);
    poly('#d99a1e', -4, -35, 0, -42, 4, -35);
    for (const y of [-14, -23]) line('#8a5a10', 1.2, -4, y, 4, y);
  }
  g.restore();
  circ(f * 17, 17, 4, dark ? '#6e4a3e' : '#f7d2b4');
};
const menArt = (dark: boolean, down: boolean) => {
  const armor = dark ? '#1f6e5c' : '#c9252d',
    trim = dark ? '#c9252d' : '#1f8a70',
    skin = dark ? '#5b382f' : '#fbe4d4';
  menFlags(trim);
  poly(trim, -13, 8, 13, 8, 23, 30, 0, 27, -23, 30);
  line('#27323a', 8, -6, 23, -7, 33);
  line('#27323a', 8, 6, 23, 7, 33);
  rect(INK, -14, 31, 13, 6, 2);
  rect(INK, 1, 31, 13, 6, 2);
  rect(armor, -14, 6, 28, 22, 7);
  for (let y = 10; y < 26; y += 5) for (let x = -9; x <= 9; x += 6) arc(GOLD, 1.1, x + (y % 2 ? 3 : 0), y, 3, 0.2, 2.9);
  rect(GOLD, -14, 19, 28, 4.5, 1);
  circ(0, 21, 4.2, '#ffe28a');
  circ(-13, 9, 6, GOLD);
  circ(13, 9, 6, GOLD);
  line(armor, 6.5, -13, 11, -17, 17);
  line(armor, 6.5, 13, 11, 17, 17);
  menArm(dark, -1, down);
  menArm(dark, 1, down);
  circ(0, -4, 13, skin);
  if (dark) {
    // 黑脸要靠眼白和红嘴认表情
    circ(-5, -4, 3.4, '#fff');
    circ(5, -4, 3.4, '#fff');
    circ(-4.6, -3.6, 1.9, INK);
    circ(4.6, -3.6, 1.9, INK);
    line('#111', 3, -10, -9, -2, -8);
    line('#111', 3, 10, -9, 2, -8);
    poly('#111', -13, -1, -7, 3, 0, 1, 7, 3, 13, -1, 11, 12, 6, 9, 3, 15, 0, 10, -3, 15, -6, 9, -11, 12);
    ell(0, 4, 3.6, 1.8, '#e2554a');
  } else {
    ell(-8, 0, 3.4, 2.4, '#f6a593');
    ell(8, 0, 3.4, 2.4, '#f6a593');
    line(INK, 2.6, -9, -9, -2, -6.5);
    line(INK, 2.6, 9, -9, 2, -6.5);
    circ(-5, -3, 2, INK);
    circ(5, -3, 2, INK);
    // 三绺长须
    line(INK, 2.2, -2, 3, -10, 5, -12, 14);
    line(INK, 2.2, 2, 3, 10, 5, 12, 14);
    line(INK, 3, 0, 6, 0, 17);
    ell(0, 3, 3, 1.4, '#c0564a');
  }
  // 帅盔
  poly(GOLD, -15, -11, -12, -22, 0, -27, 12, -22, 15, -11);
  rect(armor, -15, -13, 30, 4.5, 2);
  circ(0, -17, 3.6, trim);
  circ(-15, -10, 3.6, trim);
  circ(15, -10, 3.6, trim);
  line(GOLD, 2.4, 0, -27, 0, -33);
  circ(0, -36, 5, RED);
};
export const menMen = [false, true].map(dark => [false, true].map(down => sprite(92, 96, () => menArt(dark, down))));

// 哪吒：两个丸子头、红肚兜、混天绫、乾坤圈
export const nezKid = sprite(72, 80, () => {
  line('#ff5a4e', 5, -28, 22, -24, 2, -13, 9, 0, 13, 13, 9, 24, 0, 30, -16);
  line('#27323a', 6, -5, 22, -8, 30);
  line('#27323a', 6, 5, 22, 8, 30);
  rect('#f7cfa8', -10, 6, 20, 19, 7);
  poly(RED, -10, 10, 0, 7, 10, 10, 8, 22, 0, 28, -8, 22);
  for (const a of [-0.7, 0, 0.7]) ell(Math.sin(a) * 5, 18 - Math.cos(a) * 3, 2.2, 4.4, '#ffb6c8', a);
  line('#f7cfa8', 5, -10, 11, -17, 17);
  line('#f7cfa8', 5, 10, 11, 17, 8);
  arc(GOLD, 3.6, 19, 2, 7.5, 0, TAU);
  face('#ffdcc0');
  circ(0, -12, 2, RED);
  // 齐刘海和两个丸子头
  g.fillStyle = INK;
  g.beginPath();
  g.arc(0, -7, 14, Math.PI * 1.05, Math.PI * 1.95);
  g.fill();
  for (const f of [-1, 1]) {
    circ(f * 12, -21, 7.5, INK);
    line(RED, 3, f * 7, -16, f * 15, -16);
    line(RED, 2.4, f * 14, -16, f * 20, -10);
    circ(f * 9, -16, 2.4, GOLD);
  }
});
// 风火轮：轮子本身会转，火苗另贴
const nezWheel = sprite(
  26,
  26,
  () => {
    arc('#e8561a', 4.6, 0, 0, 9.5, 0, TAU);
    arc(GOLD, 2.2, 0, 0, 9.5, 0, TAU);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      line(GOLD, 1.8, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9);
      circ(Math.cos(a + 0.5) * 11, Math.sin(a + 0.5) * 11, 1.8, '#ffe28a');
    }
    circ(0, 0, 3, RED);
  },
  1.2,
);
const nezFlame = [0, 1].map(f =>
  sprite(
    24,
    32,
    () => {
      const s = f ? 1 : -1;
      poly('#f0561c', -9, 10, -10, 0, -4, -4, s * 4, -15, 3, -3, 9, -6, 10, 6, 6, 12, 0, 14, -6, 13);
      poly('#ffb22e', -5, 10, -5, 3, s * 2, -6, 3, 3, 6, 2, 5, 10, 0, 13);
      ell(0, 8, 3, 4.5, '#fff0a0');
    },
    0,
  ),
);

// 二郎神：三山帽、额头竖眼、银甲、三尖两刃刀
export const erMan = sprite(80, 100, () => {
  line('#8a5a2b', 3.4, 23, 34, 23, -26);
  poly('#cfdbe8', 23, -46, 27, -34, 25, -26, 21, -26, 19, -34);
  poly('#cfdbe8', 21, -24, 13, -30, 11, -42, 16, -34, 22, -30);
  poly('#cfdbe8', 25, -24, 33, -30, 35, -42, 30, -34, 24, -30);
  line('#fff', 1.4, 23, -43, 23, -28);
  rect(GOLD, 18, -26, 10, 4, 1);
  line(RED, 4, 23, -20, 28, -12);
  body(0, '#dfe8f2', '#2f5f9e');
  for (const y of [11, 23]) line('#8fa6c2', 1.4, -8, y, 0, y + 3, 8, y);
  face();
  line(INK, 2.6, -10, -8, -2, -7);
  line(INK, 2.6, 10, -8, 2, -7);
  // 第三只眼
  ell(0, -10.5, 3.2, 5.4, GOLD);
  ell(0, -10.5, 1.9, 4, '#fff');
  ell(0, -10.5, 1, 2.6, RED);
  // 三山飞凤帽
  poly('#2f5f9e', -15, -14, -18, -28, -8, -22, 0, -36, 8, -22, 18, -28, 15, -14);
  line(GOLD, 2.6, -15, -15, -18, -28, -8, -22, 0, -36, 8, -22, 18, -28, 15, -15);
  line(GOLD, 3.4, -13, -16, 13, -16);
  circ(0, -25, 3.4, RED);
});
// 哮天犬：白色细犬，长嘴长腿、尾巴卷起，两帧跑动
export const erDog = [0, 1].map(f =>
  sprite(54, 40, () => {
    const k = f ? 4 : -2;
    for (const [x, d] of [
      [-12, -k],
      [-7, k],
      [8, -k],
      [13, k],
    ])
      line('#e4e0da', 3.6, x, 4, x + d, 16);
    line('#fff', 3.4, -15, -1, -23, -7, -20, -15, -15, -13);
    ell(-1, 1, 17, 7.5, '#fff');
    ell(7, 2, 9, 9, '#fff');
    line('#fff', 7, 10, -2, 15, -10);
    circ(16, -11, 7, '#fff');
    poly('#fff', 18, -15, 28, -9, 18, -6);
    circ(27.4, -9.4, 2, INK);
    poly('#e8c9a0', 11, -15, 9, -24, 17, -16);
    circ(18, -12.5, 1.7, INK);
    line(RED, 3.2, 9, -7, 16, -3);
    circ(14, -2.5, 2.4, GOLD);
  }),
);
const erEye = sprite(
  34,
  28,
  () => {
    for (const a of [-0.9, 0, 0.9])
      line(GOLD, 2, Math.sin(a) * 8, -Math.cos(a) * 8, Math.sin(a) * 12, -Math.cos(a) * 12);
    g.fillStyle = GOLD;
    g.beginPath();
    g.moveTo(-14, 0);
    g.quadraticCurveTo(0, -13, 14, 0);
    g.quadraticCurveTo(0, 13, -14, 0);
    g.fill();
    ell(0, 0, 8.5, 5, '#fff');
    circ(0, 0, 4, RED);
    circ(0, 0, 1.8, INK);
    circ(-1.4, -1.4, 1.1, '#fff');
  },
  1.5,
);

// ---------- 亮相 ----------
// 请到时在主角脚下方蹦出来，0.9 秒后淡掉。头顶留给大字提示和台词气泡，放上面会互相挡
const GOD_IN = 0.9,
  GOD_Y = 112;
function godShow(t: number, spr: any, k = 1.5) {
  if (t >= GOD_IN) return;
  const u = clamp(t / 0.22, 0, 1),
    pop = calm ? 1 : 1 + Math.sin(u * Math.PI) * 0.22,
    y = P.y + GOD_Y + (calm ? 0 : Math.max(0, t - 0.65) * 120);
  g.globalAlpha = 0.45 * Math.min(u, (GOD_IN - t) * 4);
  circ(P.x, y, 44 * u, '#ffe9a8');
  g.globalAlpha = clamp((GOD_IN - t) * 4, 0, 1);
  put(spr, P.x, y, k * pop * (0.4 + 0.6 * u));
  g.globalAlpha = 1;
}

// ---------- 月老：红线 ----------
function yueDraw(s: GodSt) {
  const o = s.o,
    a = o.ties.filter(e => e.hp > 0);
  godShow(s.t, yueMan);
  if (a.length < 2) return;
  // 按绕圆心的方向排一圈，线不乱穿
  let cx = 0,
    cy = 0;
  for (const e of a) {
    cx += e.x / a.length;
    cy += e.y / a.length;
  }
  a.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
  const n = a.length > 2 ? a.length : 1,
    mid: number[] = [],
    grow = clamp(s.t / 0.35, 0, 1),
    // 快到时间了闪一闪
    fade = s.l - s.t < 2 && Math.sin(s.t * 14) < 0 && !calm ? 0.45 : 1;
  g.save();
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const p = a[i],
      q = a[(i + 1) % a.length],
      d = Math.hypot(q.x - p.x, q.y - p.y),
      sag = Math.min(46, 10 + d * 0.16) + (godStill() ? 0 : Math.sin(T * 3 + i * 1.7) * 5),
      mx = (p.x + q.x) / 2,
      my = (p.y + q.y) / 2 + sag;
    g.moveTo(p.x, p.y);
    g.quadraticCurveTo(
      p.x + (mx - p.x) * grow,
      p.y + (my - p.y) * grow,
      p.x + (q.x - p.x) * grow,
      p.y + (q.y - p.y) * grow,
    );
    mid.push(mx, (p.y + q.y) / 2 + sag / 2);
  }
  g.globalAlpha = 0.85 * fade;
  g.strokeStyle = '#fff3da';
  g.lineWidth = 5;
  g.stroke();
  g.strokeStyle = o.pulse > 0 ? '#ff6a72' : '#d61f2c';
  g.lineWidth = o.pulse > 0 ? 3.6 : 2.6;
  g.stroke();
  g.globalAlpha = fade;
  if (grow >= 1) for (let i = 0; i < mid.length; i += 2) put(yueHeart, mid[i], mid[i + 1], 1 + o.pulse * 1.6);
  // 两头打结
  for (const e of a) {
    circ(e.x, e.y, 4.4, '#d61f2c');
    line('#d61f2c', 2.2, e.x - 8, e.y - 5, e.x, e.y, e.x + 8, e.y - 5);
    line('#d61f2c', 2.2, e.x - 4, e.y + 9, e.x, e.y, e.x + 4, e.y + 9);
    circ(e.x, e.y, 1.6, '#ff9aa0');
  }
  // 年兽和小妖头上冒爱心
  if (o.boss)
    for (const e of a)
      for (let i = 0; i < 3; i++) {
        const u = calm ? i / 3 : (T * 0.7 + i / 3) % 1;
        g.globalAlpha = (1 - u) * fade;
        put(
          yueHeart,
          e.x + Math.sin(u * 5 + i * 2) * 12,
          e.y - e.r - 10 - u * 36,
          (e.boss ? 1.7 : 1) * (0.7 + u * 0.5),
        );
      }
  g.restore();
}

// ---------- 门神 ----------
function menDraw(s: GodSt) {
  const o = s.o,
    // 快走了先闪几下
    fade = s.l - s.t < 2 && Math.sin(s.t * 14) < 0 && !calm ? 0.5 : 1,
    drop = calm ? 0 : Math.max(0, 1 - s.t / 0.3) * 90;
  o.g.forEach((q, i) => {
    const y = q.y - 4 - drop + (P.walk && !calm ? -Math.abs(Math.sin(P.walk * 11 + i * 1.6)) * 4 : 0);
    g.globalAlpha = 0.3;
    ell(q.x, q.y + 36, 24, 8, '#0f4f49');
    // 请到的那一下身后亮一圈，充当亮相
    if (s.t < GOD_IN) {
      g.globalAlpha = 0.5 * (1 - s.t / GOD_IN);
      circ(q.x, y - 4, 40 + s.t * 30, '#ffe9a8');
    }
    g.globalAlpha = 0.95 * fade;
    const k = s.t < GOD_IN && !calm ? 1.05 + Math.sin((s.t / GOD_IN) * Math.PI) * 0.25 : 1.05;
    put(menMen[i][q.swing > 0.06 ? 1 : 0], q.x, y, k, 1, q.swing > 0 && !calm ? q.side * q.swing * 0.7 : 0);
  });
  g.globalAlpha = 1;
  // “当”的一下：十字火星
  for (const d of o.dang) {
    const u = d.t / 0.25,
      r = 8 + u * 14;
    g.globalAlpha = 1 - u;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + d.x;
      line(
        '#fff3b0',
        3,
        d.x + Math.cos(a) * r * 0.4,
        d.y + Math.sin(a) * r * 0.4,
        d.x + Math.cos(a) * r,
        d.y + Math.sin(a) * r,
      );
    }
    circ(d.x, d.y, 5 * (1 - u), '#fff');
  }
  g.globalAlpha = 1;
}

// ---------- 哪吒 ----------
function nezGround(s: GodSt) {
  const still = godStill(),
    life = GD.nezha.life;
  for (const z of s.o.fires) {
    const q = Math.min(1, z.t * 6, (life - z.t) * 1.6, (s.l - s.t) * 2),
      f = still ? 0 : ((T * 9 + z.x) | 0) & 1;
    // 地上一小块暖光，上面一簇火苗
    g.globalAlpha = 0.2 * q;
    ell(z.x, z.y + 3, GD.nezha.r * 0.7, GD.nezha.r * 0.38, '#ff8a2a');
    g.globalAlpha = 0.85 * q;
    put(nezFlame[f], z.x, z.y - 6, 0.65 + 0.35 * q + hash(z.x, z.y) * 0.25);
  }
  g.globalAlpha = 1;
}
function nezTop(s: GodSt) {
  const sz = size(),
    y = P.y + 33 * sz,
    still = godStill(),
    fade = s.l - s.t < 2 && Math.sin(s.t * 14) < 0 && !calm ? 0.45 : 1,
    rot = calm ? 0 : T * (P.walk ? 14 : 5) * (P.face || 1);
  for (const f of [-1, 1]) {
    const x = P.x + f * 13 * sz;
    g.globalAlpha = 0.9 * fade;
    put(
      nezFlame[still ? 0 : ((T * 10 + f) | 0) & 1],
      x - (P.walk ? (P.face || 1) * 9 : 0),
      y - 5,
      0.6 * sz,
      1,
      P.walk ? -(P.face || 1) * 1.1 : 0,
    );
    g.globalAlpha = fade;
    put(nezWheel, x, y + 1, 0.95 * sz, 1, rot);
  }
  g.globalAlpha = 1;
  godShow(s.t, nezKid);
}

// ---------- 二郎神 ----------
function erGround(s: GodSt) {
  // 盯上的脚下一圈金环
  g.save();
  g.globalAlpha = 0.75;
  for (const e of s.o.marks)
    if (e.hp > 0) {
      g.strokeStyle = GOLD;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(e.x, e.y + e.r * 0.85, e.r * 1.25, e.r * 0.5, 0, 0, TAU);
      g.stroke();
    }
  g.restore();
}
function erTop(s: GodSt) {
  const o = s.o,
    dog = o.dog,
    sz = size();
  // 亮相时天眼射出金光照到目标
  if (s.t < GOD_IN) {
    g.save();
    g.lineCap = 'round';
    g.globalAlpha = 0.5 * clamp((GOD_IN - s.t) * 3, 0, 1) * clamp((s.t - 0.2) * 6, 0, 1);
    for (const e of o.marks) line('#ffe27a', 5, P.x, P.y + GOD_Y - 16, e.x, e.y);
    g.restore();
  }
  for (const e of o.marks)
    if (e.hp > 0) put(erEye, e.x, e.y - e.r - 20 + (calm ? 0 : Math.sin(T * 5 + e.x) * 2), e.boss ? 1.5 : 1.05);
  const running = dog.bite <= 0 && !calm,
    hop = dog.bite > 0 ? Math.sin((dog.bite / 0.25) * Math.PI) * 14 : 0;
  g.globalAlpha = 0.3;
  ell(dog.x, dog.y + 16 * sz, 18, 5, '#0f4f49');
  g.globalAlpha = 1;
  put(
    erDog[running ? ((dog.run * 12) | 0) & 1 : 0],
    dog.x,
    dog.y - hop,
    1.05,
    dog.face,
    dog.bite > 0 ? -0.25 * dog.face : 0,
  );
  // 咬中：上下两排牙印合上
  if (dog.bite > 0) {
    const u = dog.bite / 0.25;
    g.globalAlpha = u;
    for (const f of [-1, 1]) {
      const y = dog.by + f * (5 + u * 12);
      for (let i = -1; i <= 1; i++)
        poly('#fff', dog.bx + i * 9 - 4, y, dog.bx + i * 9 + 4, y, dog.bx + i * 9, y - f * 8);
    }
    g.globalAlpha = 1;
  }
  godShow(s.t, erMan);
}

// 把规则要用的函数和画面交给 gods-1.ts（为什么这么接见那边开头）
gods1Use({
  hurt,
  lvD,
  pw,
  onScreen,
  near,
  note,
  size,
  sfx,
  mapAt,
  art: { yue: yueDraw, men: menDraw, nezGround, nezTop, erGround, erTop },
});
