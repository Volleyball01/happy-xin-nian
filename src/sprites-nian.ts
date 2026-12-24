// 年兽撕掉一层剪纸以后的样子：底下是一层层旧年画，最后只剩一件红肚兜。只换样子，数值和行为不变
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { hash, TAU } from './util';

type NianLook = {
  mane: string[]; // 鬃毛轮流用的颜色
  leg: string;
  body: string;
  face: string;
  ear: string;
  brow: string;
  nose: string;
  cloth: () => void; // 身子上的花纹
  mask: () => void; // 脸上的花纹，画在五官底下
  scrap: string[]; // 上一层没撕干净的纸
};

// 只在这块形状里画花纹
const inside = (shape: () => void, fn: () => void) => {
  g.save();
  g.beginPath();
  shape();
  g.clip();
  fn();
  g.restore();
};
const petal5 = (x, y, r, c, c2, n = 5) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2;
    circ(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, c);
  }
  circ(x, y, r * 0.36, c2);
};
// 大牡丹：东北花布那种，一层套一层
const peony = (x, y, r) => {
  for (const [dx, dy, a] of [
    [-1.05, 0.5, 2.6],
    [1.05, 0.5, 0.5],
    [0.1, -1.15, -1.5],
  ])
    ell(x + dx * r, y + dy * r, r * 0.52, r * 0.26, '#1f9a5b', a);
  petal5(x, y, r * 1.08, '#fff0f3', '#fff', 7);
  petal5(x, y, r * 0.84, '#ff5d86', '#d81e4c', 6);
  petal5(x, y, r * 0.44, '#d81e4c', '#ffd23f');
};
const blueVine = (x, y, r, d = 1) => {
  swirl('#2c5fb8', 2.4, x, y, r, d);
  ell(x + d * r * 1.15, y - r * 0.7, r * 0.5, r * 0.24, '#2c5fb8', -0.7 * d);
  ell(x + d * r * 1.05, y + r * 0.8, r * 0.46, r * 0.22, '#6f9be0', 0.7 * d);
};
const fishScale = (c1, c2, y0, y1) => {
  let n = 0;
  for (let y = y0; y < y1; y += 9, n++)
    for (let x = -60 + (n % 2) * 8; x < 66; x += 16) {
      circ(x, y, 8.6, c2);
      circ(x, y - 1.8, 7.2, c1);
    }
};
const nianBlush = (c = '#ff8f8f') => {
  ell(-33, 9, 8, 5, c);
  ell(33, 9, 8, 5, c);
};
// 挂在边上的碎纸片，毛边是白的
const paperBit = (x, y, r, a, c) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  poly(
    '#fffaf0',
    -r - 2,
    -r * 0.7,
    -r * 0.2,
    -r - 1.6,
    r + 2,
    -r * 0.5,
    r * 0.7,
    r * 0.9,
    0,
    r * 0.45,
    -r * 0.6,
    r + 2,
  );
  poly(c, -r + 1, -r * 0.5, -r * 0.2, -r + 1.5, r - 0.5, -r * 0.4, r * 0.5, r * 0.5, 0, r * 0.1, -r * 0.5, r * 0.8);
  g.restore();
};

const LOOK: Record<string, NianLook[]> = {
  boss: [
    // 青花瓷
    {
      mane: ['#2c5fb8', '#eef3fb', '#5f8fdc', '#eef3fb'],
      leg: '#234c96',
      body: '#f3f5f7',
      face: '#fbfaf3',
      ear: '#2c5fb8',
      brow: '#2c5fb8',
      nose: '#5f8fdc',
      cloth: () => {
        petal5(0, 53, 12, '#2c5fb8', '#fff');
        blueVine(-32, 44, 8, -1);
        blueVine(32, 44, 8);
        arc('#2c5fb8', 2, 0, 18, 53, 0.2, Math.PI - 0.2);
      },
      mask: () => {
        petal5(0, -37, 11, '#2c5fb8', '#ffd23f');
        for (const d of [-1, 1]) {
          blueVine(d * 24, -34, 5.5, d);
          blueVine(d * 37, 21, 5.5, d);
        }
        arc('#2c5fb8', 1.8, 0, -6, 45.5, 0, TAU);
      },
      scrap: ['#8f3ba6', '#7a2f8f', '#e8762c'],
    },
    // 大花袄
    {
      mane: ['#ffd23f', '#1f9a5b'],
      leg: '#1f9a5b',
      body: '#e6325c',
      face: '#ff9fb4',
      ear: '#ffd23f',
      brow: '#a3123a',
      nose: '#ffd23f',
      cloth: () => {
        peony(-30, 40, 13);
        peony(30, 40, 13);
        peony(0, 52, 12);
      },
      mask: () => {
        peony(0, -40, 11);
        peony(-39, 18, 8);
        peony(39, 18, 8);
      },
      scrap: ['#fbfaf3', '#2c5fb8', '#5f8fdc'],
    },
  ],
  boss2: [
    // 金鳞锦鲤
    {
      mane: ['#0f8f86', GOLD, '#23b7a4', GOLD],
      leg: '#0b6b66',
      body: '#17a398',
      face: '#3cc4b0',
      ear: '#ffe08a',
      brow: '#0b5a56',
      nose: GOLD,
      cloth: () => fishScale('#2ab9a8', '#ffd873', 14, 64),
      mask: () => {
        fishScale('#48cdb9', '#ffe39a', -58, -28);
        ell(0, 2, 41, 26, '#4fd2bd');
      },
      scrap: ['#c02a34', '#8c1420', '#2b1a30'],
    },
    // 虎头帽
    {
      mane: ['#ff9d2e', '#fff3da', '#ff7a2e', '#fff3da'],
      leg: '#e0661c',
      body: '#ffb52e',
      face: '#ffcf4a',
      ear: '#ff7a2e',
      brow: INK,
      nose: '#e8476f',
      cloth: () => {
        for (const d of [-1, 1])
          for (let i = 0; i < 3; i++)
            line(INK, 5, d * 58, 22 + i * 12, d * 44, 27 + i * 11, d * (34 - i * 5), 26 + i * 12);
        petal5(0, 54, 9, RED, '#fff');
      },
      mask: () => {
        line(INK, 4.5, -11, -46, 11, -46);
        line(INK, 4.5, -8, -38, 8, -38);
        line(INK, 4.5, -11, -30, 11, -30);
        line(INK, 4.5, 0, -46, 0, -30);
        for (const d of [-1, 1]) {
          line(INK, 4.5, d * 47, -10, d * 38, -7);
          line(INK, 4.5, d * 46, 18, d * 40, 17);
        }
      },
      scrap: ['#3cc4b0', '#17a398', GOLD],
    },
  ],
};

// 害怕的眼睛：平时瞪圆发虚，乱窜时挤成 > <
const wideEyes = () => {
  for (const d of [-1, 1]) {
    circ(d * 19, -8, 13.5, INK);
    circ(d * 19, -8, 12, '#fff');
    circ(d * 19 + 3, -5, 4.6, INK);
    circ(d * 19 + 1.4, -7, 1.7, '#fff');
  }
};
const shutEyes = (c = INK) => {
  for (const d of [-1, 1]) line(c, 5, d * 29, -17, d * 12, -8, d * 29, 0);
};
const wailMouth = (w = 21, h = 17) => {
  ell(0, 27, w, h, '#7a1430');
  ell(0, 36, w * 0.62, h * 0.42, '#ff7f93');
  for (const d of [-1, 1]) poly('#fff', d * w * 0.72, 16, d * w * 0.3, 11.5, d * w * 0.42, 22);
};

function nianLayer(o: NianLook, run: boolean) {
  const n = o.mane.length;
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * 0.9 + (i / 12) * Math.PI * 1.2,
      k = run ? 1.05 : 1; // 吓得炸毛
    circ(Math.cos(a) * 58 * k, -6 + Math.sin(a) * 52 * k, run ? 15.5 : 17, o.mane[i % n]);
  }
  if (run) {
    rect(o.leg, -54, 32, 26, 24, 9);
    rect(o.leg, 24, 44, 26, 26, 9);
  } else {
    rect(o.leg, -52, 38, 26, 30, 9);
    rect(o.leg, 26, 38, 26, 30, 9);
  }
  ell(0, 18, 56, 42, o.body);
  inside(() => g.ellipse(0, 18, 56, 42, 0, 0, TAU), o.cloth);
  poly(PAPER, -30, -42, -58, -70, -44, -28);
  poly(PAPER, 30, -42, 58, -70, 44, -28);
  poly(o.ear, -35, -42, -52, -62, -43, -34);
  poly(o.ear, 35, -42, 52, -62, 43, -34);
  circ(0, -6, 49, o.face);
  inside(() => g.arc(0, -6, 49, 0, TAU), o.mask);
  nianBlush();
  if (run) {
    shutEyes();
    ell(0, 5, 9, 6, o.nose);
    wailMouth();
    // 两只爪子抱着头
    for (const d of [-1, 1]) {
      line(PAPER, 21, d * 60, 18, d * 63, -18, d * 38, -44);
      line(o.leg, 16, d * 60, 18, d * 63, -18, d * 38, -44);
      ell(d * 33, -45, 16, 11.5, PAPER, d * 0.35);
      ell(d * 33, -45, 13.5, 9, o.leg, d * 0.35);
      // 爪尖按在脑门上
      for (const q of [-6.5, 0, 6.5]) ell(d * 21.5, -40 + q * 0.95, 4.6, 2.6, '#fff3da', d * -0.2);
    }
  } else {
    // 眉毛往上撇，一脸心虚
    line(o.brow, 6.5, -33, -24, -13, -31);
    line(o.brow, 6.5, 33, -24, 13, -31);
    wideEyes();
    ell(0, 8, 11, 7, o.nose);
    circ(-3.6, 9, 2.2, INK);
    circ(3.6, 9, 2.2, INK);
    // 嘴抿成波浪，露两颗小虎牙
    line('#7a1430', 5, -24, 27, -16, 22, -8, 28, 0, 22, 8, 28, 16, 22, 24, 27);
    poly('#fff', -20, 25, -12, 25, -16, 35);
    poly('#fff', 20, 25, 12, 25, 16, 35);
  }
  // 上一层没撕干净的边角
  const S = o.scrap;
  paperBit(-61, 30, 9, 0.4, S[0]);
  paperBit(57, 44, 8, 2.1, S[1]);
  paperBit(-24, 62, 7, 1.2, S[1]);
  paperBit(66, -20, 8, -0.5, S[2]);
  if (!run) paperBit(-54, -44, 7, 2.6, S[0]);
}
// 撕光了：没了鬃毛，光溜溜一只，只剩两只角、一撮毛和一件肚兜
function nianBare(dou: string, trim: string, step: number) {
  const skin = '#ffd3ad',
    dark = '#eda67a';
  // 甩开的胳膊
  for (const d of [-1, 1]) {
    const y = d === step ? -30 : -8;
    line(PAPER, 20, d * 38, 22, d * 66, y);
    line(skin, 15, d * 38, 22, d * 66, y);
    circ(d * 67, y - 1, 9.5, skin);
  }
  rect(dark, -40, step > 0 ? 38 : 50, 24, 22, 10);
  rect(dark, 16, step > 0 ? 50 : 38, 24, 22, 10);
  ell(0, 30, 46, 34, skin);
  // 肚兜
  poly(trim, -20, 8, 20, 8, 42, 34, 0, 69, -42, 34);
  poly(dou, -17, 12, 17, 12, 36, 34, 0, 63.5, -36, 34);
  poly('#fff3da', -24, -44, -46, -68, -39, -30);
  poly('#fff3da', 24, -44, 46, -68, 39, -30);
  circ(-39, -20, 8, dark);
  circ(39, -20, 8, dark);
  circ(0, -20, 39, skin);
  for (const [x, y, x2] of [
    [-7, -70, -11],
    [0, -74, 1],
    [8, -69, 12],
  ])
    line(INK, 3.2, x * 0.5, -57, x2, (y - 57) / 2, x, y);
  ell(-28, -6, 7, 4.6, '#ff9a8a');
  ell(28, -6, 7, 4.6, '#ff9a8a');
  line('#b8693f', 4.5, -28, -35, -12, -42);
  line('#b8693f', 4.5, 28, -35, 12, -42);
  for (const d of [-1, 1]) line(INK, 4.6, d * 25, -30, d * 10, -22, d * 25, -15);
  ell(0, -12, 7, 4.8, '#f08a6a');
  ell(0, 4, 15, 12, '#7a1430');
  ell(0, 10, 9, 5, '#ff7f93');
  for (const d of [-1, 1]) poly('#fff', d * 11, -4, d * 4, -8, d * 6, 1);
  g.fillStyle = trim;
  g.font = '700 27px KaiTi,serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('福', 0, 38);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'start';
}

const nianSheet = fn => sprite(172, 156, fn, 3.5);
// NIAN_SP[Boss][第几层]：idle 平时，run 抱头乱窜；bare 是最后哭着逃走的两帧
export const NIAN_SP: Record<string, { lay: { idle: any; run: any }[]; bare: any[] }> = Object.fromEntries(
  Object.entries(LOOK).map(([k, L]) => [
    k,
    {
      lay: L.map(o => ({ idle: nianSheet(() => nianLayer(o, false)), run: nianSheet(() => nianLayer(o, true)) })),
      bare: [-1, 1].map(s =>
        nianSheet(() => (k === 'boss' ? nianBare(RED, GOLD, s) : nianBare('#1f9a5b', '#ffd23f', s))),
      ),
    },
  ]),
);
// 撕过几层就给哪一张；没撕过用原版
export const nianLook = (k: string, layer: number, run = false) => {
  const L = NIAN_SP[k]?.lay;
  if (!L || !layer) return SP[k];
  const o = L[Math.min(layer, L.length) - 1];
  return run ? o.run : o.idle;
};
// 碎纸用的颜色：撕下来的那一层
export const nianScrap = (k: string, layer: number): string[] =>
  layer < 1
    ? k === 'boss2'
      ? ['#c02a34', '#8c1420', GOLD]
      : ['#8f3ba6', '#e8762c', GOLD]
    : LOOK[k][Math.min(layer, 2) - 1].mane.concat(LOOK[k][Math.min(layer, 2) - 1].body);
// 撕口的锯齿：从上到下 n 段，每段左右偏多少
export const tearEdge = (n: number, seed: number) =>
  Array.from({ length: n + 1 }, (_, i) => (i % 2 ? 1 : -1) * (5 + 8 * hash(i, seed)) + 10 * Math.sin(i * 0.9 + seed));
