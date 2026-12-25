// 孙悟空、孟婆、阎王、太上老君：画面。只读状态，不影响玩法。
import { P, T, W, H } from './state';
import { calm } from './dom';
import { TAU, clamp } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, poly, line, arc, sprite, texOf, put } from './gfx';
import { SP } from './sprites';
import { face, body } from './sprites-hero';
import { GD, WK, LJ } from './gods-data';
import type { GodSt } from './gods';

// ---------- 人物贴纸 ----------
const g2Text = (t: string, x: number, y: number, size: number, c: string) => {
  g.fillStyle = c;
  g.font = `700 ${size}px KaiTi,"Microsoft YaHei",serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
function g2Monkey(k: number) {
  // 尾巴、金箍棒、身子、虎皮裙
  arc('#8a4b2a', 4.5, -17, 20, 10, 0.3, 4.4);
  body(k, '#e8a21e', RED, '#7a3a1a');
  poly('#f2a23a', -13, 19, 13, 19, 16 + k, 30, 8, 27, 3, 31, -3, 27, -9, 31, -16 + k, 29);
  for (const [x, y] of [
    [-9, 20],
    [0, 21],
    [9, 20],
    [-4, 25],
    [7, 25],
  ])
    line('#4a2410', 2.2, x, y, x + 2, y + 5);
  rect(RED, -12, 16, 24, 4, 1);
  line('#8a1a1a', 6.5, 24, 32, 12, -30);
  line(GOLD, 6.5, 24, 32, 22, 22);
  line(GOLD, 6.5, 14, -20, 12, -30);
  // 猴脸：棕毛一圈、桃心脸
  circ(-15, -6, 6, '#8a4b2a');
  circ(15, -6, 6, '#8a4b2a');
  circ(-15, -6, 2.8, '#f7cfa8');
  circ(15, -6, 2.8, '#f7cfa8');
  circ(0, -6, 15, '#8a4b2a');
  poly('#8a4b2a', -7, -18, -2, -28, 1, -20, 6, -27, 7, -17);
  circ(-5.5, -7, 7, '#ffdcae');
  circ(5.5, -7, 7, '#ffdcae');
  ell(0, 1, 10.5, 8, '#ffdcae');
  circ(-5, -6, 2.8, INK);
  circ(5, -6, 2.8, INK);
  circ(-4.2, -7, 1, '#ffe27a');
  circ(5.8, -7, 1, '#ffe27a');
  circ(-1.5, -1, 1, '#8a4b2a');
  circ(1.5, -1, 1, '#8a4b2a');
  arc(INK, 1.8, 0, 1, 4.6, 0.4, 2.7);
  // 金箍
  line('#a86a10', 5, -14, -13, -7, -15.5, 0, -14, 7, -15.5, 14, -13);
  line('#ffd35e', 2.8, -14, -13, -7, -15.5, 0, -14, 7, -15.5, 14, -13);
  arc('#ffd35e', 2.6, -4, -18, 4, 2.6, 6.6);
  arc('#ffd35e', 2.6, 4, -18, 4, 2.8, 6.8);
}
function g2Granny() {
  poly('#3f6f8c', -12, 8, 12, 8, 21, 34, -21, 34);
  poly('#5b8fae', -5, 10, 5, 10, 8, 34, -8, 34);
  rect('#2c4f66', -21, 32, 42, 4, 2);
  // 花白头发盘个髻，插一根红簪
  circ(0, -22, 8, '#d9d6cf');
  line(RED, 2.6, -10, -26, 10, -19);
  circ(11, -18.5, 2.6, GOLD);
  circ(0, -6, 16, '#d9d6cf');
  circ(0, -3, 13, '#f7cfa8');
  poly('#d9d6cf', -14, -6, -8, -17, 0, -13, 8, -17, 14, -6, 7, -11, 0, -9, -7, -11);
  // 眯眯笑眼、红脸蛋
  arc(INK, 1.8, -5, -2, 3, 3.5, 5.9);
  arc(INK, 1.8, 5, -2, 3, 3.5, 5.9);
  circ(-8.5, 2, 2.8, '#f09a86');
  circ(8.5, 2, 2.8, '#f09a86');
  arc(INK, 1.6, 0, 1.5, 4, 0.3, 2.8);
  line('#b9836a', 1, -10, -5, -12, -7);
  line('#b9836a', 1, 10, -5, 12, -7);
  // 两手端着一大碗汤
  line('#3f6f8c', 6, -12, 13, -12, 22);
  line('#3f6f8c', 6, 12, 13, 12, 22);
  g.fillStyle = '#f4f7fb';
  g.beginPath();
  g.arc(0, 18, 14, 0, Math.PI);
  g.fill();
  line('#2f5f9e', 2, -10, 25, -5, 22, 0, 26, 5, 22, 10, 25);
  ell(0, 18, 14, 4.6, '#f4f7fb');
  ell(0, 18, 11.5, 3.2, '#d99a3a');
  circ(-4, 17.6, 1.6, '#c9252d');
  circ(5, 18.4, 1.4, '#6fbf5a');
  circ(-12, 21, 3.4, '#f7cfa8');
  circ(12, 21, 3.4, '#f7cfa8');
  g2Text('汤', 0, 41, 9, '#3a1416');
}
function g2Judge() {
  poly('#2b2a3a', -14, 8, 14, 8, 22, 34, -22, 34);
  rect('#2b2a3a', -15, 7, 30, 18, 7);
  rect(RED, -14, 19, 28, 4);
  rect(GOLD, -5, 18, 10, 6, 2);
  // 红脸
  circ(0, -4, 15, '#d94a34');
  // 大黑胡子
  poly(
    '#1c1216',
    -14,
    -2,
    -9,
    4,
    0,
    2,
    9,
    4,
    14,
    -2,
    17,
    12,
    9,
    10,
    8,
    22,
    2,
    15,
    0,
    25,
    -2,
    15,
    -8,
    22,
    -9,
    10,
    -17,
    12,
  );
  line('#1c1216', 3.4, -11, -12, -3, -8);
  line('#1c1216', 3.4, 11, -12, 3, -8);
  circ(-5.5, -5, 3.2, '#fff');
  circ(5.5, -5, 3.2, '#fff');
  circ(-5, -4.6, 1.8, INK);
  circ(5, -4.6, 1.8, INK);
  circ(0, -1, 2.6, '#b73524');
  ell(0, 7, 4, 2, '#f08a7a');
  // 判官帽：黑帽两根帽翅
  line('#1c1216', 4, -14, -19, -30, -22);
  line('#1c1216', 4, 14, -19, 30, -22);
  ell(-30, -22, 7, 4.5, '#1c1216', -0.2);
  ell(30, -22, 7, 4.5, '#1c1216', 0.2);
  rect('#1c1216', -15, -22, 30, 8, 2);
  rect('#1c1216', -10, -33, 20, 14, 6);
  circ(0, -18, 3.2, GOLD);
  line(GOLD, 1.6, -13, -15.5, 13, -15.5);
  // 生死簿和朱笔
  g.save();
  g.translate(-20, 20);
  g.rotate(-0.16);
  rect('#f4e2b8', -11, -13, 21, 27, 2);
  rect('#2f4f8c', -11, -13, 6, 27, 1);
  for (const [i, c] of [...'生死簿'].entries()) g2Text(c, 2, -6 + i * 8, 8, '#3a1416');
  g.restore();
  line('#7a5a3a', 3, 16, 24, 26, 4);
  poly(RED, 24, 7, 29, -4, 28, 8);
  circ(-13, 27, 3.6, '#d94a34');
  circ(17, 21, 3.6, '#d94a34');
}
function g2Sage() {
  poly('#5a6fb0', -13, 8, 13, 8, 21, 34, -21, 34);
  rect('#5a6fb0', -13, 7, 26, 18, 7);
  line('#f4e2b8', 3, -8, 8, 0, 18, 8, 8);
  // 阴阳鱼
  circ(0, 27, 5.5, '#fff');
  g.fillStyle = INK;
  g.beginPath();
  g.arc(0, 27, 5.5, Math.PI / 2, Math.PI * 1.5);
  g.fill();
  circ(0, 24.3, 2.7, INK);
  circ(0, 29.7, 2.7, '#fff');
  circ(0, -5, 13.5, '#f7cfa8');
  // 白发髻、长眉、长白胡子
  circ(0, -22, 6.5, '#eef0f2');
  rect(GOLD, -7, -19, 14, 3.5, 1);
  g.fillStyle = '#eef0f2';
  g.beginPath();
  g.arc(0, -9, 13.5, Math.PI, 0);
  g.fill();
  circ(0, -13, 4, '#f7cfa8');
  line('#eef0f2', 3, -3, -7, -10, -9, -16, -2);
  line('#eef0f2', 3, 3, -7, 10, -9, 16, -2);
  arc(INK, 1.6, -5, -2, 2.6, 3.5, 5.9);
  arc(INK, 1.6, 5, -2, 2.6, 3.5, 5.9);
  circ(-9, 1, 2.6, '#f09a86');
  circ(9, 1, 2.6, '#f09a86');
  circ(0, 1, 2.2, '#eca98a');
  poly('#fbfcfd', -10, 3, 0, 5, 10, 3, 8, 14, 3, 12, 0, 24, -3, 12, -8, 14);
  line('#cdd3da', 1, -3, 8, -1, 18);
  line('#cdd3da', 1, 3, 8, 1, 18);
  // 拂尘
  line('#7a4a2a', 3.4, 17, 28, 22, -4);
  circ(22, -5, 3, GOLD);
  for (let i = 0; i < 6; i++) line('#fbfcfd', 2, 22, -6, 26 + i * 2.2, -18 + i * 5, 23 + i * 2.6, -4 + i * 5.5);
  circ(17, 20, 3.4, '#f7cfa8');
}
function g2Furnace() {
  for (const [x, a] of [
    [-19, -0.3],
    [19, 0.3],
  ])
    ell(x, 27, 5, 10, '#8a5a1a', -a);
  ell(0, 30, 4.5, 7, '#8a5a1a');
  ell(0, 8, 29, 22, '#b9822a');
  ell(-9, 1, 9, 11, '#e0ab45', 0.4);
  rect('#8a5a1a', -31, -10, 62, 8, 4);
  // 炉门里的火
  circ(0, 10, 11.5, '#3a1416');
  circ(0, 10, 9, '#ff7a1e');
  poly('#ffd75e', -6, 15, -3, 6, 0, 11, 3, 3, 6, 15);
  arc(GOLD, 3, 0, 10, 12, 0, TAU);
  // 盖子和两只耳朵
  poly('#8a5a1a', -22, -10, -14, -23, 14, -23, 22, -10);
  circ(0, -26, 5.5, GOLD);
  arc('#8a5a1a', 4.5, -31, -14, 6, 1.4, 5);
  arc('#8a5a1a', 4.5, 31, -14, 6, -1.8, 1.8);
}
// ---------- 悟空变的大家伙：都套着金箍，认得出是他变的 ----------
const g2Hoop = (y: number, w: number, h = 9) => {
  rect('#a86a10', -w / 2 - 2, y - h / 2 - 1.5, w + 4, h + 3, h / 2);
  rect('#ffd35e', -w / 2, y - h / 2, w, h, h / 2);
  line('#fff3b8', 2, -w / 2 + 6, y - h / 5, w / 2 - 6, y - h / 5);
};
const g2Big: Record<string, [number, number, () => void]> = {
  staff: [
    250,
    34,
    () => {
      line('#8a1a1a', 20, -110, 0, 110, 0);
      line('#d9342a', 9, -106, -3, 106, -3);
      for (const s of [-1, 1]) {
        rect(GOLD, s * 108 - 16, -13, 32, 26, 5);
        line('#a86a10', 3, s * 108 - 6, -12, s * 108 - 6, 12);
        line('#a86a10', 3, s * 108 + 6, -12, s * 108 + 6, 12);
      }
    },
  ],
  cracker: [
    80,
    172,
    () => {
      line('#3a1416', 4, 0, -54, 8, -68, -2, -76);
      rect(RED, -30, -54, 60, 126, 10);
      rect('#e8452e', -22, -52, 12, 122, 5);
      g2Hoop(-42, 62, 14);
      g2Hoop(60, 62, 14);
      rect('#ffe9b8', -17, -18, 34, 40, 6);
      g2Text('爆', 0, 3, 28, RED);
    },
  ],
  firework: [
    84,
    176,
    () => {
      line('#7a5a3a', 8, 0, 40, 0, 82);
      rect(RED, -24, -38, 48, 92, 8);
      poly('#2f9e8f', -34, -34, 0, -82, 34, -34);
      g2Hoop(-36, 66, 11);
      for (let i = 0; i < 3; i++) rect(GOLD, -24, -16 + i * 24, 48, 9);
      circ(0, 4, 15, '#ffe9b8');
      g2Text('花', 0, 5, 19, RED);
    },
  ],
  gong: [
    150,
    160,
    () => {
      line(RED, 5, -34, -52, 0, -74, 34, -52);
      circ(0, 6, 66, '#a86a10');
      circ(0, 6, 58, GOLD);
      arc('#c98a1a', 4, 0, 6, 44, 0, TAU);
      circ(0, 6, 25, '#e8a21e');
      circ(-8, -2, 9, '#ffe9a0');
      g2Hoop(-60, 40);
    },
  ],
  thunder: [
    96,
    168,
    () => {
      rect('#ffd75e', -38, -74, 76, 148, 6);
      line(RED, 3, -31, -66, 31, -66, 31, 66, -31, 66, -31, -66);
      g2Text('敕令', 0, -48, 22, RED);
      poly(RED, 6, -30, -20, 12, -2, 10, -12, 52, 22, -4, 4, -2, 18, -30);
      g2Hoop(-72, 82, 10);
    },
  ],
  lantern: [
    140,
    160,
    () => {
      line(GOLD, 4, 0, -74, 0, -56);
      ell(0, 0, 62, 54, RED);
      for (const a of [20, 42]) {
        g.strokeStyle = '#ff7a5a';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(0, 0, a, 52, 0, 0, TAU);
        g.stroke();
      }
      g2Hoop(-52, 62, 14);
      g2Hoop(52, 62, 14);
      for (let i = -2; i < 3; i++) line(GOLD, 4, i * 9, 58, i * 11, 76);
      g2Text('福', 0, 3, 38, '#ffe9b8');
    },
  ],
  skewer: [
    240,
    84,
    () => {
      line('#c99a5b', 10, -114, 0, 100, 0);
      poly('#c99a5b', 96, -6, 116, 0, 96, 6);
      for (let i = 0; i < 4; i++) {
        const x = -46 + i * 40;
        circ(x, 0, 24, '#d5202b');
        arc('#ff8f7a', 5, x, 0, 16, 3.4, 4.6);
        circ(x - 9, -10, 4, '#fff');
      }
      g.save();
      g.rotate(Math.PI / 2);
      g2Hoop(78, 26, 12);
      g.restore();
    },
  ],
  ironI: [
    170,
    110,
    () => {
      line('#5a2a1c', 13, -78, 34, -14, 6);
      line('#d9542a', 5, -76, 33, -16, 7);
      ell(26, -4, 50, 34, '#a82a12', -0.25);
      ell(26, -11, 43, 24, '#ff7a1e', -0.25);
      ell(24, -13, 28, 14, '#ffe27a', -0.25);
      ell(20, -15, 12, 6, '#fffbe6', -0.25);
      for (const [x, y, r] of [
        [66, -36, 7],
        [44, -46, 5],
        [76, -12, 4],
        [12, -44, 4],
      ])
        circ(x, y, r, '#ffb03a');
      circ(-48, 21, 9, '#ffd35e');
    },
  ],
  censer: [
    150,
    150,
    () => {
      for (const x of [-34, 26]) rect('#a86a10', x, 46, 12, 18, 3);
      ell(0, 30, 56, 32, GOLD);
      ell(-18, 22, 14, 12, '#ffd97a', 0.3);
      for (const s of [-1, 1]) arc('#a86a10', 7, s * 56, 14, 13, 0, TAU);
      g2Hoop(6, 116, 14);
      for (const x of [-22, 0, 22]) {
        line(RED, 6, x, 0, x, -42);
        circ(x, -46, 5, '#ff9a2e');
      }
      g2Text('香', 0, 36, 24, '#7a3a10');
    },
  ],
};
// 剪刀分两片画，好让它张合
function g2Blade() {
  poly('#cfd8dc', -8, -6, 96, -3, 112, 4, -6, 9);
  poly('#eef3f5', -4, -4, 96, -2, -4, 1);
  arc(RED, 12, -54, 20, 22, 0, TAU);
  line(RED, 13, -36, 8, -4, 1);
}
Object.assign(SP, {
  g2wk: [3, -3].map(k => sprite(72, 84, () => g2Monkey(k), 2.2)),
  g2mp: sprite(58, 92, g2Granny, 2.2),
  g2yw: sprite(78, 86, g2Judge, 2.2),
  g2lj: sprite(74, 80, g2Sage, 2.2),
  g2lu: sprite(78, 76, g2Furnace, 2.2),
  g2pill: sprite(
    34,
    34,
    () => {
      circ(0, 0, 13, '#e8a21e');
      circ(-1, -1, 10, '#ffd35e');
      circ(-4.5, -5, 3.6, '#fffbe0');
      g2Text('丹', 1, 2, 11, '#a85a10');
    },
    2,
  ),
  g2blade: sprite(230, 130, g2Blade, 2.5),
});
for (const k in g2Big) {
  const [w, h, fn] = g2Big[k];
  SP['g2b_' + k] = sprite(w, h, fn, 3);
}

// ---------- 孙悟空 ----------
const g2Pop = (t: number, sec = 0.25) => {
  const q = clamp(t / sec, 0, 1);
  return 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2; // 弹一下
};
const g2Puff = (x: number, y: number, t: number, r: number) => {
  if (t < 0 || t > 0.4) return;
  g.globalAlpha = 0.8 * (1 - t / 0.4);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU,
      d = r * (0.4 + t * 2);
    circ(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, r * 0.42, '#fff6e0');
  }
  g.globalAlpha = 1;
};
export function wkGround(s: GodSt) {
  const a = s.o.atk;
  if (!a) return;
  const c: any = WK[a.k],
    q = clamp(a.t / (c.t || 0.3), 0, 1);
  // 要打到哪先在地上画个金圈、金道道
  if (a.k === 'cracker' || a.k === 'firework' || a.k === 'thunder' || a.k === 'censer') {
    if (a.t > c.t + 0.3) return;
    g.globalAlpha = 0.16;
    circ(a.x, a.y, c.r * a.z * q, GOLD);
    g.globalAlpha = 0.7;
    arc(GOLD, 3, a.x, a.y, c.r * a.z, 0, TAU);
    g.globalAlpha = 1;
  } else if (a.k === 'scissors' || a.k === 'skewer') {
    if (a.t > c.t) return;
    g.save();
    g.translate(a.px, a.py);
    g.rotate(a.a);
    g.globalAlpha = 0.2;
    rect(GOLD, 0, -c.w * a.z, c.len * a.z * q, c.w * a.z * 2, 20);
    g.restore();
    g.globalAlpha = 1;
  }
}
function g2Strike(a) {
  const k = a.k,
    c: any = WK[k],
    t = a.t,
    fade = clamp((c.l - t) * 3.5, 0, 1),
    sp = SP['g2b_' + k],
    pop = g2Pop(t);
  g.globalAlpha = 0.9 * fade;
  if (k === 'staff') {
    const q = clamp((t - 0.25) / 0.45, 0, 1),
      ang = a.a + q * TAU,
      r = (c.r * a.z) / 220;
    if (q > 0 && q < 1) {
      g.globalAlpha = 0.28;
      g.fillStyle = '#ffe08a';
      g.beginPath();
      g.moveTo(P.x, P.y);
      g.arc(P.x, P.y, c.r * a.z, Math.max(a.a, ang - 1.5), ang);
      g.fill();
      g.globalAlpha = 0.9 * fade;
    }
    put(sp, P.x + Math.cos(ang) * 110 * r, P.y + Math.sin(ang) * 110 * r, r * pop, 1, ang);
  } else if (k === 'cracker') {
    // 从天上墩下来，引线嗤嗤响，炸掉
    if (t < c.t) {
      const drop = clamp(t / 0.3, 0, 1),
        wob = calm ? 0 : Math.sin(t * 40) * 0.07 * (t > 0.3 ? 1 : 0);
      put(sp, a.x, a.y - 60 - 220 * (1 - drop * drop), pop, 1, wob);
      circ(a.x - 2, a.y - 138 - 220 * (1 - drop * drop), 6 + (calm ? 0 : Math.sin(t * 50) * 3), '#ffe27a');
    }
  } else if (k === 'firework') {
    if (t < c.t) {
      const q = t / c.t;
      put(
        sp,
        a.px + (a.x - a.px) * q,
        a.py + (a.y - a.py) * q - 40 - Math.sin(q * Math.PI) * 190,
        0.85 * pop,
        1,
        (q - 0.5) * 2,
      );
    } else {
      const q = (t - c.t) / (c.l - c.t),
        R = c.r * a.z * (1 - (1 - q) ** 3) * 1.1;
      g.globalAlpha = 1 - q;
      for (const [n, m, col] of [
        [20, 1, '#ffd75e'],
        [14, 0.68, '#ff6a8a'],
        [9, 0.38, '#7fe0d0'],
      ] as [number, number, string][])
        for (let i = 0; i < n; i++) {
          const v = (i / n) * TAU + m * 3,
            x = a.x + Math.cos(v) * R * m,
            y = a.y - 30 + Math.sin(v) * R * m + q * q * 34;
          line(col, 4, a.x + (x - a.x) * 0.7, a.y - 30 + (y - a.y + 30) * 0.7, x, y);
          circ(x, y, 4.5, '#fff6cf');
        }
    }
  } else if (k === 'gong') {
    const hit = [0, 1, 2].some(i => t > c.t + i * c.gap && t < c.t + i * c.gap + 0.07);
    put(sp, P.x, P.y - 118, pop * (hit ? 1.12 : 1), 1, calm ? 0 : Math.sin(t * 22) * 0.07);
  } else if (k === 'thunder') {
    put(sp, a.x, a.y - 215, pop * 0.95);
    if (t >= c.t && t < c.t + 0.35) {
      g.globalAlpha = 1 - (t - c.t) / 0.35;
      const p = [a.x, a.y - 150, a.x - 30, a.y - 105, a.x + 22, a.y - 70, a.x - 18, a.y - 30, a.x, a.y];
      line('#f0b429', 34, ...p);
      line('#fffbe0', 16, ...p);
      ell(a.x, a.y, c.r * a.z * 0.8, c.r * a.z * 0.45, '#fff2a866');
    }
  } else if (k === 'scissors') {
    const q = clamp((t - 0.25) / (c.t - 0.25), 0, 1),
      open = t < c.t ? 0.5 * Math.min(1, t / 0.2) : 0.04,
      d = 50 + q * q * (c.len * a.z - 150),
      x = a.px + Math.cos(a.a) * d,
      y = a.py + Math.sin(a.a) * d;
    put(SP.g2blade, x, y, pop * 1.05, 1, a.a - open);
    g.save();
    g.translate(x, y);
    g.rotate(a.a + open);
    g.scale(pop * 1.05, -pop * 1.05);
    g.drawImage(SP.g2blade.n, -SP.g2blade.w / 2, -SP.g2blade.h / 2, SP.g2blade.w, SP.g2blade.h);
    g.restore();
    circ(x, y, 9, GOLD);
    circ(x, y, 3.5, '#a86a10');
    if (t >= c.t && t < c.t + 0.3) {
      g.globalAlpha = 1 - (t - c.t) / 0.3;
      const L = c.len * a.z;
      line('#fff', 10, a.px, a.py, a.px + Math.cos(a.a) * L, a.py + Math.sin(a.a) * L);
    }
  } else if (k === 'lantern') {
    const on = t >= c.t && a.lx !== undefined,
      x = on ? a.lx : P.x,
      y = on ? a.ly : P.y - 90;
    g.globalAlpha = 0.22 * fade;
    circ(x, y, c.r * a.z * 1.2, '#ffb35c');
    g.globalAlpha = 0.9 * fade;
    put(sp, x, y, pop * 0.9 * a.z, 1, calm ? 0 : Math.sin(t * 9) * 0.15);
  } else if (k === 'ironI') {
    const swing = t < c.t ? -0.7 : -0.7 + Math.min(1, (t - c.t) * 5) * 1.1,
      f = Math.cos(a.a) < 0 ? -1 : 1;
    put(sp, P.x + f * 34, P.y - 78, pop, f, swing * f);
    if (t >= c.t) {
      const q = (t - c.t) / (c.l - c.t);
      g.globalAlpha = 1 - q;
      for (let i = 0; i < (calm ? 30 : 64); i++) {
        const v = a.a + (((i * 0.618) % 1) - 0.5) * 2 * c.half,
          d = c.r * a.z * (0.3 + ((i * 0.377) % 1) * 0.7) * (1 - (1 - q) ** 2),
          x = a.px + Math.cos(v) * d,
          y = a.py + Math.sin(v) * d + q * q * 40;
        line('#ff9a2e', 4, x - Math.cos(v) * 20, y - Math.sin(v) * 20, x, y);
        circ(x, y, i % 3 ? 3.5 : 5.5, i % 2 ? '#ffe27a' : '#fff6cf');
      }
    }
  } else if (k === 'censer') {
    const drop = clamp(t / c.t, 0, 1);
    if (t > c.t) {
      // 烟很淡，看得清底下的妖怪
      g.globalAlpha = 0.24 * fade;
      for (let i = 0; i < 9; i++) {
        const v = i * 2.4 + t * (calm ? 0 : 1.2),
          d = c.r * a.z * (0.25 + (i % 3) * 0.28);
        circ(a.x + Math.cos(v) * d, a.y + Math.sin(v) * d * 0.8, c.r * 0.34, i % 2 ? '#e4f0dc' : '#bcd6c4');
      }
      g.globalAlpha = 0.75 * fade;
    }
    put(sp, a.x, a.y - 40 - 200 * (1 - drop * drop), pop * 0.85);
  } else if (k === 'skewer') {
    const q = clamp((t - 0.2) / (c.t - 0.2), 0, 1),
      d = 10 + q ** 3 * (c.len * a.z - 120);
    put(sp, a.px + Math.cos(a.a) * d, a.py + Math.sin(a.a) * d, pop, 1, a.a);
  }
  g.globalAlpha = 1;
}
export function wkTop(s: GodSt) {
  const o = s.o,
    a = o.atk;
  if (a) g2Strike(a);
  const gone = a && a.t > 0.05 && a.t < WK[a.k].l - 0.1; // 变成武器的时候人不在
  if (a) {
    g2Puff(o.x, o.y, a.t, 26);
    g2Puff(o.x, o.y, a.t - WK[a.k].l + 0.35, 22);
  }
  // 出场：踩着筋斗云从天上翻下来
  const come = clamp(s.t / 0.7, 0, 1),
    lift = (1 - come) ** 2 * 260,
    leave = clamp((s.l - s.t) * 2, 0, 1),
    bob = calm ? 0 : Math.sin(T * 5) * 3,
    y = o.y - 14 - lift + bob;
  if (gone && s.t < s.l - 0.5) return;
  g.globalAlpha = leave;
  for (const [x, dy, r] of [
    [-15, 34, 10],
    [0, 38, 13],
    [15, 34, 10],
    [-27, 37, 6],
  ])
    circ(o.x + x, y + dy, r, '#fff6e0');
  arc(GOLD, 2.5, o.x - 6, y + 38, 6, 0, 4.2);
  arc(GOLD, 2.5, o.x + 12, y + 36, 5, 1, 5);
  put(SP.g2wk[calm ? 0 : ((T * 4) | 0) % 2], o.x, y, s.t < 0.7 ? 1.15 : 1, P.face || 1, (1 - come) * 9);
  g.globalAlpha = 1;
}

// ---------- 孟婆 ----------
const g2Steam = (x: number, y: number) => {
  g.globalAlpha = 0.75;
  for (let i = 0; i < 3; i++) {
    const q = calm ? 0.4 : (T * 0.8 + i / 3) % 1;
    g.globalAlpha = 0.8 * (1 - q);
    circ(x - 9 + i * 9 + Math.sin(q * 7 + i) * 4, y - q * 30, 3 + q * 5, '#fff');
  }
  g.globalAlpha = 1;
};
export function mpTop(s: GodSt) {
  const o = s.o,
    t = s.t - o.t0,
    fade = clamp((s.l - s.t) * 4, 0, 1),
    face = o.x > P.x ? -1 : 1;
  g.globalAlpha = fade;
  ell(o.x, o.y + 40, 26, 7, '#0f4f4966');
  put(SP.g2mp, o.x, o.y - 4, 1.15 * g2Pop(t, 0.3), face);
  g.globalAlpha = 1;
  if (t > 0.25 && fade > 0.5) g2Steam(o.x, o.y + 10);
}

// ---------- 阎王 ----------
export function ywTop(s: GodSt) {
  if (s.o.borrow) {
    // 脚下一圈青气，头顶飘个小阎王盯着数
    g.globalAlpha = 0.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + (calm ? 0 : T * 3);
      circ(P.x + Math.cos(a) * 30, P.y + 22 + Math.sin(a) * 11, 5, '#5fe0d0');
    }
    g.globalAlpha = 0.9;
    put(SP.g2yw, P.x - 56, P.y - 58 + (calm ? 0 : Math.sin(T * 4) * 4), 0.72 * g2Pop(s.t, 0.3));
    g.globalAlpha = 1;
    return;
  }
  const fade = clamp((s.l - s.t) * 4, 0, 1);
  g.globalAlpha = fade;
  ell(s.o.x, s.o.y + 44, 30, 8, '#0f4f4966');
  put(SP.g2yw, s.o.x, s.o.y - 2, 1.2 * g2Pop(s.t, 0.3));
  g.globalAlpha = 1;
}
// 借命时屏幕四周泛青
const g2Edge = texOf(128, 128, 1, () => {
  const l = g.createRadialGradient(0, 0, 36, 0, 0, 90);
  l.addColorStop(0, 'rgba(40,210,190,0)');
  l.addColorStop(0.55, 'rgba(40,210,190,0.28)');
  l.addColorStop(1, 'rgba(10,120,130,0.85)');
  g.fillStyle = l;
  g.fillRect(-64, -64, 128, 128);
});
export function ywScreen(s: GodSt) {
  if (!s.o.borrow) return;
  g.drawImage(g2Edge.c, 0, 0, W, H);
  const left = Math.max(0, Math.ceil(s.l - s.t)),
    need = Math.max(0, GD.yanwang.need - s.o.n),
    y = H * 0.66, // 放在主角下面，不和顶栏、大字提示挤
    beat = calm ? 1 : 1 + 0.18 * Math.max(0, 1 - (s.t % 1) * 4);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.strokeStyle = '#06302d';
  for (const [t, dy, size, col] of [
    [String(left), 0, 70 * beat, left <= 3 ? '#ff8a7a' : '#d8fff6'],
    [`还差 ${need} 只`, 52, 27, '#ffe08a'],
  ] as [string, number, number, string][]) {
    g.font = `800 ${size}px system-ui,"Microsoft YaHei",sans-serif`;
    g.lineWidth = 7;
    g.strokeText(t, W / 2, y + dy);
    g.fillStyle = col;
    g.fillText(t, W / 2, y + dy);
  }
  g.textBaseline = 'alphabetic';
}

// ---------- 太上老君 ----------
export function ljGround(s: GodSt) {
  g.globalAlpha = clamp((s.l - s.t) * 4, 0, 1);
  ell(s.o.x, s.o.y + 30, 40, 11, '#0f4f4966');
  g.globalAlpha = 1;
}
export function ljTop(s: GodSt) {
  const o = s.o,
    t = s.t - o.t0,
    fade = clamp((s.l - s.t) * 4, 0, 1),
    side = o.x > P.x ? 1 : -1,
    shaking = !o.popped && !calm,
    jx = shaking ? Math.sin(t * 46) * 4 * clamp(t, 0, 1) : 0;
  g.globalAlpha = fade;
  put(SP.g2lj, o.x + side * 54, o.y - 8, 1.05 * g2Pop(t, 0.3), -side);
  put(SP.g2lu, o.x + jx, o.y, 1.05 * g2Pop(t, 0.3), 1, shaking ? Math.sin(t * 31) * 0.07 : 0);
  // 炉烟
  if (!o.popped)
    for (let i = 0; i < 5; i++) {
      const q = (t * 1.4 + i / 5) % 1;
      g.globalAlpha = 0.7 * (1 - q) * clamp(t * 2, 0, 1);
      circ(o.x + Math.sin(q * 6 + i * 2) * 10, o.y - 32 - q * 52, 5 + q * 11, '#e6ecef');
    }
  g.globalAlpha = 1;
  const f = (t - LJ.pop) / LJ.fly;
  if (f < 0) return;
  g2Puff(o.x, o.y - 34, t - LJ.pop, 30);
  if (f <= 1) {
    const x = o.x + (P.x - o.x) * f,
      y = o.y - 34 + (P.y - 10 - o.y + 34) * f - Math.sin(f * Math.PI) * 90;
    g.globalAlpha = 0.35;
    circ(x, y, 25, '#ffe9a0');
    g.globalAlpha = 1;
    put(SP.g2pill, x, y, 1.2, 1, f * TAU);
  } else if (f < 2) {
    g.globalAlpha = 2 - f;
    arc(GOLD, 5, P.x, P.y, 18 + (f - 1) * 44, 0, TAU);
    g.globalAlpha = 1;
  }
}
