// 现代小区的绘制：地砖和马路、单元门、阳台腊肉、小卖部、停着的车、花坛、广场舞、物业大叔。大件第一次进小区时画成贴图，之后每帧只贴。
// 只读 map-town.ts 的状态，不改玩法。
import { W, H, P, BS, T } from './state';
import { calm } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, INK, circ, ell, rect, line, poly, arc, texOf, stamp, sprite, put } from './gfx';
import { SP } from './sprites';
import { face, body } from './sprites-hero';
import { skyAt } from './night';
import { qualNow } from './quality-ui';
import { fuSign } from './fu-draw';
// 不引用 papercut.ts：会打乱模块的初始化顺序。纸铺在地上的这两步要让开，再往后整个画面都是纸
const townCut = () => (['lay', 'cut', 'snap'].includes(P.pc?.show?.st) ? P.pc.show : null);
import { TWN } from './map-town-data';
import { townEach, townSd, townStage, townDance } from './map-town';
import type { TownBlock, TownBox, TownCar, TownGuard } from './map-town';

const TOWN_WALL = '#f3dcae', // 楼的外墙
  TOWN_WALL_D = '#dcb985',
  TOWN_BRICK = '#c96f52',
  TOWN_TILE_J = '#477a76',
  TOWN_ROAD = '#48597a',
  TOWN_CURB = '#efe3c6',
  TOWN_GLASS = '#a8dbe6',
  TOWN_LEAF = '#3f9a5c',
  TOWN_LEAF_D = '#2b7a49',
  TOWN_LEAF_L = '#6fc070';
const TOWN_CARS = [
  ['#e2473a', '#b52f2a', '#ff8068'],
  ['#f6efe0', '#cfc4ae', '#ffffff'],
  ['#2fa59a', '#1f7d78', '#6fd3c4'],
  ['#f2b631', '#c98a1e', '#ffd978'],
  ['#5a8fd6', '#3c68a8', '#93bdf0'],
];
const townKai = (s: string, x: number, y: number, z: number, c: string) => {
  g.font = `700 ${z}px "Ma Shan Zheng",KaiTi,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
};
// 斜贴的福字
const townFuTag = (x: number, y: number, r: number) => {
  poly('#d8262b', x, y - r, x + r, y, x, y + r, x - r, y);
  line(
    GOLD,
    Math.max(0.8, r * 0.1),
    x,
    y - r * 0.82,
    x + r * 0.82,
    y,
    x,
    y + r * 0.82,
    x - r * 0.82,
    y,
    x,
    y - r * 0.82,
  );
  townKai('福', x, y + r * 0.05, r * 1.15, '#ffe08a');
};
const townLampOn = (x: number, y: number, k = 1) => {
  line('#5a3324', 1.4 * k, x, y - 13 * k, x, y - 8 * k);
  ell(x, y, 8 * k, 7.2 * k, '#e2392b');
  ell(x, y, 4 * k, 7.2 * k, '#ff7d43');
  rect(GOLD, x - 4 * k, y - 8.6 * k, 8 * k, 2.4 * k, 1);
  rect(GOLD, x - 4 * k, y + 6.2 * k, 8 * k, 2.4 * k, 1);
  line('#e2392b', 1.6 * k, x, y + 8 * k, x, y + 14 * k);
};
// 车头的大红花
const townBow = (x: number, y: number, k = 1) => {
  for (const d of [-1, 1]) poly('#b81c26', x, y, x + d * 13 * k, y + 13 * k, x + d * 6 * k, y + 15 * k);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    circ(x + Math.cos(a) * 6.5 * k, y + Math.sin(a) * 5.5 * k, 4.6 * k, i % 2 ? '#e8303a' : '#ff5a58');
  }
  circ(x, y, 3.8 * k, GOLD);
};

// ---------- 贴图：第一次用到才画，别的地图不花这份钱 ----------
let ttex: ReturnType<typeof townTex>;
const TTX = () => (ttex ||= townTex());
const townPane = (x: number, y: number, w: number, h: number, lit = false) => {
  rect('#fff6e0', x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 2);
  rect(lit ? '#ffd27a' : TOWN_GLASS, x - w / 2, y - h / 2, w, h, 1);
  if (!lit)
    poly('#d5f1f5', x - w / 2, y + h / 2, x - w / 2, y - h * 0.1, x - w * 0.05, y - h / 2, x + w * 0.2, y - h / 2);
  line('#fff6e0', 2, x, y - h / 2, x, y + h / 2);
};
// 阳台：挂着腊肉、香肠、鱼干和一件红毛衣
const townBalcony = (x: number, y: number, w: number, n: number) => {
  townPane(x, y - 14, w - 14, 30, n % 2 === 0);
  line('#8a6a4a', 2, x - w / 2 + 4, y - 26, x + w / 2 - 4, y - 26);
  const m = Math.floor((w - 12) / 9);
  for (let i = 0; i < m; i++) {
    const px = x - w / 2 + 11 + i * 9,
      q = hash(i + n * 5, n + 2);
    if (q < 0.4) {
      rect('#a8372a', px - 2.8, y - 25, 6, 15, 2);
      rect('#e7a58c', px - 0.6, y - 24, 2, 13, 1);
    } else if (q < 0.72) for (const d of [0, 7]) ell(px, y - 21 + d, 2.4, 4, '#c04a36');
    else if (q < 0.86) {
      ell(px, y - 18, 3, 7, '#c9b48a');
      poly('#c9b48a', px, y - 13, px - 3.4, y - 7, px + 3.4, y - 7);
    }
  }
  rect('#fff3da', x - w / 2, y - 2, w, 20, 2);
  rect(TOWN_BRICK, x - w / 2, y - 4, w, 5, 2);
  for (let i = 1; i < 6; i++) line('#e0c598', 1.6, x - w / 2 + (i * w) / 6, y + 3, x - w / 2 + (i * w) / 6, y + 16);
  if (n % 3 === 1) townFuTag(x, y + 8, 8.5);
};
// 一段楼：两层阳台，底下由 low 画
const townSlab = (seed: number, low: () => void) => {
  ell(0, 92, 122, 9, 'rgba(20,34,50,.38)');
  rect(TOWN_WALL, -116, -92, 232, 184, 2);
  rect(TOWN_WALL_D, -116, 74, 232, 18);
  rect(TOWN_BRICK, -116, -92, 232, 12);
  rect(TOWN_BRICK, -116, 8, 232, 7);
  for (const x of [-116, 108]) rect('#fff0cc', x, -80, 8, 154);
  for (const [n, x] of [
    [0, -72],
    [1, 0],
    [2, 72],
  ])
    townBalcony(x, -34, 62, seed + n);
  low();
  // 檐下一溜彩灯
  for (let i = 0; i < 19; i++)
    circ(-108 + i * 12, -76 + 3 * Math.sin(i * 1.05), 2.6, ['#ffdf5e', '#ff6a55', '#6fd3c4'][i % 3]);
};
function townTex() {
  // 地砖：大方砖，隔几块嵌一块红花砖，四边接得上
  const FLOOR = texOf(512, 512, 1.25, () => {
    rect(TOWN_TILE_J, -256, -256, 512, 512);
    const cs = ['#5a938c', '#568d87', '#5f9891', '#538983'];
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = -256 + i * 64,
          y = -256 + j * 64;
        rect(cs[Math.floor(hash(i + 3, j) * 4)], x + 1, y + 1, 62, 62, 3);
        line('#6ba69e', 1.2, x + 4, y + 3, x + 58, y + 3);
        if ((i + 2 * j) % 8 === 0) {
          poly('#c5775a', x + 32, y + 8, x + 56, y + 32, x + 32, y + 56, x + 8, y + 32);
          poly('#e0a06f', x + 32, y + 18, x + 46, y + 32, x + 32, y + 46, x + 18, y + 32);
          circ(x + 32, y + 32, 4.5, '#c5775a');
        }
        // 炮仗碎屑
        if (hash(i + 21, j + 8) < 0.16)
          for (let k = 0; k < 6; k++) {
            g.fillStyle = k % 2 ? '#d8262b' : '#ee7a6a';
            g.fillRect(x + 6 + 46 * hash(k, i), y + 6 + 46 * hash(j, k), 6, 3.6);
          }
      }
  });
  const UNIT = [0, 1].map(q =>
    texOf(252, 208, 2, () =>
      townSlab(q * 3, () => {
        // 单元门：红雨棚、春联、门禁、两盏灯笼
        rect('#6a4a3a', -27, 30, 54, 62, 1);
        for (const d of [-1, 1]) {
          rect('#3f8f88', d > 0 ? 1.5 : -24, 33, 22.5, 59, 1);
          rect(TOWN_GLASS, d > 0 ? 6 : -19.5, 39, 13.5, 24, 1);
          circ(d * 5, 72, 2, GOLD);
          rect('#d8262b', d * 36 - 6, 32, 12, 56, 1);
          for (let i = 0; i < 5; i++) line('#ffe08a', 1.8, d * 36 - 3, 39 + i * 10, d * 36 + 3, 42 + i * 10);
          townLampOn(d * 54, 42, 1.05);
        }
        townFuTag(0, 52, 11);
        poly('#e2473a', -48, 30, 48, 30, 40, 16, -40, 16);
        for (let i = -4; i <= 4; i++) line('#ffd9a0', 2, i * 9, 17, i * 11, 29);
        rect('#fff6e0', -22, 5, 44, 13, 3);
        townKai(q ? '二单元' : '一单元', 0, 12, 12, '#a8372a');
        for (const d of [-1, 1]) {
          townPane(d * 89, 48, 30, 26, q !== (d > 0 ? 1 : 0));
          for (let i = -1; i < 2; i++) line('#d9cbb0', 1.4, d * 89 + i * 8, 34, d * 89 + i * 8, 62);
          rect('#e9e4da', d * 89 - 13, 69, 26, 16, 2);
          arc('#a9b4b8', 1.6, d * 89, 77, 5.5, 0, TAU);
        }
        rect('#d9cdb4', -34, 90, 68, 6, 1);
      }),
    ),
  );
  const SHOP = texOf(252, 208, 2, () =>
    townSlab(7, () => {
      rect('#a8372a', -100, 16, 200, 20, 3);
      line(GOLD, 2, -97, 19, 97, 19);
      townKai('小 卖 部', 0, 27, 17, '#ffe9a8');
      rect('#7a4a34', -96, 38, 192, 54, 1);
      rect('#ffd98a', -91, 48, 92, 40, 1);
      // 货架
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 9; i++)
          rect(
            ['#e2473a', '#f2b631', '#2fa59a', '#fff3da', '#5a8fd6'][(i * 3 + r) % 5],
            -88 + i * 10,
            51 + r * 18,
            8,
            13,
            1.5,
          );
      line('#7a4a34', 2.4, -91, 66, 1, 66);
      rect('#3f8f88', 14, 46, 34, 46, 1);
      rect(TOWN_GLASS, 19, 51, 24, 30, 1);
      townFuTag(31, 65, 10);
      // 条纹雨棚
      for (let i = 0; i < 16; i++)
        poly(
          i % 2 ? '#fff6e0' : '#e2473a',
          -96 + i * 12,
          36,
          -84 + i * 12,
          36,
          -86.5 + i * 12.6,
          50,
          -99 + i * 12.6,
          50,
        );
      // 门口堆着年货礼盒和一筐橘子
      for (const [x, y, c] of [
        [66, 74, '#d8262b'],
        [86, 74, '#e2473a'],
        [76, 58, '#d8262b'],
      ] as [number, number, string][]) {
        rect(c, x - 10, y, 20, 17, 2);
        line(GOLD, 2, x, y, x, y + 17);
        line(GOLD, 2, x - 10, y + 7, x + 10, y + 7);
      }
      townLampOn(-108, 48, 0.9);
      townLampOn(108, 48, 0.9);
    }),
  );
  const LOCK = texOf(130, 110, 2, () => {
    ell(0, 46, 60, 7, 'rgba(20,34,50,.38)');
    rect('#2fa59a', -56, -38, 112, 84, 4);
    rect('#f2b631', -56, -46, 112, 14, 4);
    townKai('快 递 柜', 0, -38.5, 11, '#6a3a20');
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        if (i === 2 || i === 3) continue;
        rect('#e9f4ee', -52 + i * 17.8, -28 + j * 18, 15.5, 15.5, 1.5);
        circ(-39 + i * 17.8, -20 + j * 18, 1.3, '#1f7d78');
      }
    rect('#1f5f66', -16, -28, 32, 22, 2);
    rect('#8fe6d8', -13, -25, 26, 13, 1);
    townFuTag(0, 13, 12);
    rect('#e8b27a', 26, 34, 24, 16, 1);
    line('#b57a44', 2, 38, 34, 38, 50);
    rect('#d99a5e', 34, 22, 17, 13, 1);
  });
  const BINS = texOf(150, 124, 2, () => {
    ell(0, 52, 68, 7, 'rgba(20,34,50,.38)');
    for (const d of [-1, 1]) rect('#4a7f63', d * 58 - 3, -30, 6, 82);
    rect('#dff0d8', -56, -24, 112, 48);
    poly('#3f9a5c', -72, -26, 72, -26, 58, -50, -58, -50);
    for (let i = -5; i <= 5; i++) line('#6fc070', 2, i * 11, -49, i * 13, -27);
    townKai('垃圾分类', 0, -10, 17, '#2b7a49');
    ['#4a86d0', '#57a94f', '#df5146', '#7c8794'].forEach((c, i) => {
      const x = -42 + i * 28;
      rect(c, x - 11, 16, 22, 34, 3);
      rect('#fff', x - 6, 28, 12, 10, 2);
      rect(c, x - 13, 9, 26, 8, 3);
      line('rgba(255,255,255,.5)', 1.6, x - 9, 12, x + 9, 12);
    });
  });
  // 健身器材：扭腰盘和太空漫步机
  const GYM = texOf(190, 112, 2, () => {
    ell(-46, 44, 44, 7, 'rgba(20,34,50,.35)');
    ell(48, 44, 42, 7, 'rgba(20,34,50,.35)');
    const Y = '#f2b631',
      U = '#3f86c9';
    line(U, 7, -80, 42, -72, -36, -20, -36, -12, 42);
    for (const d of [-60, -34]) {
      line(Y, 5, d, -34, d + (d < -40 ? -10 : 10), 30);
      ell(d + (d < -40 ? -10 : 10), 32, 11, 4, '#d8262b');
    }
    line(U, 7, 48, 42, 48, -38);
    arc(Y, 5, 48, -38, 21, 0, TAU);
    line(Y, 4, 27, -38, 69, -38);
    for (const d of [-24, 24]) {
      ell(48 + d, 38, 15, 5.5, '#d8262b');
      ell(48 + d, 36, 15, 5.5, '#ff7a62');
    }
    townLampOn(-46, -24, 0.7);
  });
  const BANNER = texOf(330, 96, 2, () => {
    for (const d of [-1, 1]) {
      line('#8a94a4', 6, d * 150, 44, d * 150, -36);
      circ(d * 150, -39, 5, GOLD);
      ell(d * 150, 45, 12, 4, 'rgba(20,34,50,.4)');
    }
    g.fillStyle = '#d8262b';
    g.beginPath();
    g.moveTo(-148, -32);
    g.quadraticCurveTo(0, -20, 148, -32);
    g.lineTo(148, 6);
    g.quadraticCurveTo(0, 18, -148, 6);
    g.fill();
    line(GOLD, 2, -146, -28, -60, -22, 0, -21, 60, -22, 146, -28);
    [...'文明过年禁放烟花'].forEach((s, i) =>
      townKai(s, -119 + i * 31 + (i > 3 ? 21 : 0), -8 - Math.abs(i - 3.5) * 1.1, 27, '#fff3da'),
    );
  });
  // 跳舞的场地：彩砖拼的大圆，一圈彩灯
  const STAGE = texOf(330, 330, 1.5, () => {
    circ(0, 0, 158, '#3f6f78');
    circ(0, 0, 152, '#efc98a');
    circ(0, 0, 138, '#d9805f');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        b = ((i + 1) / 16) * TAU;
      if (i % 2) poly('#e79a70', 0, 0, Math.cos(a) * 136, Math.sin(a) * 136, Math.cos(b) * 136, Math.sin(b) * 136);
    }
    circ(0, 0, 86, '#efc98a');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ell(Math.cos(a) * 48, Math.sin(a) * 48, 32, 15, i % 2 ? '#d9545a' : '#e8776a', a);
    }
    circ(0, 0, 21, '#f2b631');
    townKai('舞', 0, 1, 26, '#a8372a');
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      circ(Math.cos(a) * 145, Math.sin(a) * 145, 4.4, ['#fff3b0', '#ff7a8a', '#8fe6d8', '#ffc14e'][i & 3]);
    }
  });
  const SPEAKER = texOf(64, 84, 2, () => {
    ell(0, 36, 24, 5, 'rgba(20,34,50,.4)');
    rect('#3a2f4a', -19, -30, 38, 66, 5);
    rect('#5a4a70', -16, -27, 32, 60, 4);
    for (const [y, r] of [
      [-13, 9],
      [13, 13],
    ]) {
      circ(0, y, r, '#251d33');
      circ(0, y, r * 0.55, '#8a78a8');
      circ(0, y, r * 0.25, '#251d33');
    }
    line('#8a94a4', 3, -10, -30, -10, -37, 10, -37, 10, -30);
    townFuTag(12, 28, 6);
  });
  const bush = (x: number, y: number, r: number, s: number) => {
    circ(x, y + 2, r, TOWN_LEAF_D);
    circ(x, y - 2, r * 0.92, TOWN_LEAF);
    circ(x - r * 0.3, y - r * 0.4, r * 0.42, TOWN_LEAF_L);
    for (let i = 0; i < 3; i++) circ(x + (hash(i, s) - 0.5) * r * 1.4, y - 2 + (hash(s, i) - 0.5) * r, 2.3, '#ff5a48');
  };
  // 花坛：白边红砖围一圈，里头一排矮冬青
  const bedTex = (hx: number, hy: number, r: number, n: number) =>
    texOf(hx * 2 + 30, hy * 2 + 54, 2, () => {
      rect('rgba(20,34,50,.35)', -hx - 3, -hy + 6, hx * 2 + 6, hy * 2 + 6, r);
      rect(TOWN_BRICK, -hx, -hy, hx * 2, hy * 2 + 7, r);
      for (let i = 0; i < hx / 7; i++)
        line('#a5533c', 1.4, -hx + r * 0.6 + i * 14, hy - 2, -hx + r * 0.6 + i * 14, hy + 6);
      rect('#fff0d2', -hx, -hy, hx * 2, hy * 2, r);
      rect('#6a4632', -hx + 9, -hy + 8, hx * 2 - 18, hy * 2 - 16, Math.max(6, r - 8));
      rect('#7d5a3c', -hx + 9, -hy + 12, hx * 2 - 18, hy * 2 - 22, Math.max(6, r - 8));
      for (let i = 0; i < n; i++) {
        const q = n > 1 ? i / (n - 1) : 0.5,
          x = -hx + 24 + q * (hx * 2 - 48);
        if (hx < 80) {
          const a = (i / n) * TAU;
          bush(Math.cos(a) * (hx - 25), Math.sin(a) * (hy - 21), 13, i);
        } else {
          bush(x, -hy + 21, 13.5, i);
          bush(x + 4, hy - 22, 14.5, i + 9);
        }
      }
    });
  // 树：圆圆的树冠，贴福字、挂小灯笼
  const TREE = [0, 1].map(q =>
    texOf(150, 170, 2, () => {
      line('#7a4d34', 13, 0, 78, 0, 16);
      line('#9a6844', 5, -3, 76, -3, 20);
      line('#d8262b', 6, -6, 52, 6, 52);
      const top = q
        ? [
            [0, -4, 48],
            [-30, 8, 28],
            [31, 6, 29],
            [-4, -34, 34],
          ]
        : [
            [-24, 2, 34],
            [25, 0, 35],
            [0, -26, 38],
            [0, 10, 32],
          ];
      for (const [x, y, r] of top) circ(x, y + 5, r, TOWN_LEAF_D);
      for (const [x, y, r] of top) circ(x, y - 1, r * 0.93, TOWN_LEAF);
      for (const [x, y, r] of top) circ(x - r * 0.28, y - r * 0.4, r * 0.4, '#58b068');
      for (let i = 0; i < 9; i++)
        circ((hash(i, 3) - 0.5) * 84, (hash(i, 7) - 0.6) * 66, 2.6, ['#ffdf5e', '#ff8a76'][i & 1]);
      townLampOn(-33, 28, 0.85);
      townLampOn(34, 26, 0.85);
      townFuTag(0, -4, 17);
    }),
  );
  const halo = (c: string) =>
    texOf(128, 128, 1, () => {
      const l = g.createRadialGradient(0, 0, 0, 0, 0, 64);
      l.addColorStop(0, `rgba(${c},.9)`);
      l.addColorStop(0.25, `rgba(${c},.45)`);
      l.addColorStop(0.6, `rgba(${c},.12)`);
      l.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = l;
      g.fillRect(-64, -64, 128, 128);
    });
  // 手电筒的光：从原点往右照
  const BEAM = texOf(420, 220, 1, () => {
    const l = g.createRadialGradient(-200, 0, 6, -200, 0, 400);
    l.addColorStop(0, 'rgba(255,240,180,.85)');
    l.addColorStop(0.5, 'rgba(255,236,170,.32)');
    l.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = l;
    g.beginPath();
    g.moveTo(-200, -5);
    g.lineTo(200, -100);
    g.quadraticCurveTo(222, 0, 200, 100);
    g.lineTo(-200, 5);
    g.fill();
  });
  // 夜里亮起来的窗户，盖在楼上
  const WINS = [0, 1].map(q =>
    texOf(252, 208, 1.5, () => {
      const lit = (x: number, y: number, w: number, h: number, c = '#ffd98a') => {
        rect(c, x - w / 2, y - h / 2, w, h, 1);
        line('#b5703a', 1.6, x, y - h / 2, x, y + h / 2);
      };
      for (const [n, x] of [
        [0, -72],
        [1, 0],
        [2, 72],
      ])
        if ((n + q) % 3 !== 2) lit(x, -56, 46, 12, n === 1 ? '#ffc46a' : '#ffe2a0');
      if (q) {
        rect('#ffe2a0', -91, 48, 92, 5);
        for (let i = 0; i < 9; i++)
          rect(['#ff6a55', '#ffd35e', '#5fd0c4', '#fff3da', '#8ab8f0'][(i * 3) % 5], -88 + i * 10, 53, 8, 11, 1.5);
        for (let i = 0; i < 9; i++)
          rect(['#ff6a55', '#ffd35e', '#5fd0c4', '#fff3da', '#8ab8f0'][(i * 3 + 1) % 5], -88 + i * 10, 70, 8, 12, 1.5);
      } else for (const d of [-1, 1]) lit(d * 89, 48, 28, 24);
    }),
  );
  return {
    FLOOR,
    WINS,
    UNIT,
    SHOP,
    LOCK,
    BINS,
    GYM,
    BANNER,
    STAGE,
    SPEAKER,
    BED: bedTex(116, 40, 26, 7),
    ROUND: bedTex(58, 50, 50, 8),
    ROUND2: bedTex(66, 57, 57, 9),
    TREE,
    WARM: halo('255,160,72'),
    REDH: halo('255,84,46'),
    YEL: halo('255,226,110'),
    BEAM,
  };
}

// ---------- 车 ----------
// 每种车按颜色画一次；n 是同样形状的一层夜色，天黑时盖上去
type CarTex = { d: any; n: any };
const townCarTexs: Record<string, CarTex> = {};
const townWheel = (x: number, y: number, r = 12) => {
  circ(x, y, r, '#2c2f3a');
  circ(x, y, r * 0.55, '#d9dde0');
  circ(x, y, r * 0.24, '#8a94a4');
};
const TOWN_CAR_ART: ((c: string[]) => void)[] = [
  // 小轿车侧面
  ([c, d, l]) => {
    ell(0, 25, 82, 9, 'rgba(20,30,50,.42)');
    g.fillStyle = d;
    g.beginPath();
    g.moveTo(-56, -10);
    g.quadraticCurveTo(-42, -47, -24, -48);
    g.lineTo(18, -48);
    g.quadraticCurveTo(38, -46, 52, -10);
    g.fill();
    rect(l, -26, -50, 46, 7, 3.5); // 车顶
    poly(TOWN_GLASS, -45, -13, -31, -40, -6, -40, -6, -13);
    poly(TOWN_GLASS, 0, -13, 0, -40, 17, -40, 40, -13);
    poly('#dff5f8', 6, -13, 14, -40, 19, -39, 16, -13);
    rect(c, -79, -14, 158, 32, 13);
    rect(l, -72, -13, 144, 6, 3);
    rect(d, -77, 8, 154, 10, 5);
    line(d, 1.6, -3, -10, -3, 12);
    rect('#fff6e0', 6, -4, 10, 3, 1.5);
    rect('#fff6e0', -26, -4, 10, 3, 1.5);
    ell(74, -3, 5, 6, '#fff3b0');
    rect('#ff6a55', -79, -8, 6, 11, 3);
    townWheel(-46, 16);
    townWheel(46, 16);
    // 红绸从车头拉到车门，车头一朵大红花
    line('#d8262b', 3.4, 8, -12, 58, -13);
    townBow(57, -17, 0.95);
    townFuTag(-25, -26, 10);
  },
  // 面包车侧面：车顶捆着年货
  ([c, d, l]) => {
    ell(0, 25, 82, 9, 'rgba(20,30,50,.42)');
    rect('#d8262b', -52, -72, 30, 19, 2);
    rect('#e8b27a', -19, -68, 26, 15, 2);
    rect('#2fa59a', 10, -70, 22, 17, 2);
    line(GOLD, 2, -37, -72, -37, -54);
    line(GOLD, 2, -52, -63, -22, -63);
    line('#7a4d34', 2.4, -58, -53, 38, -53);
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(-79, -52, 142, 70, 11);
    g.fill();
    poly(c, 40, -52, 56, -50, 78, -12, 79, 16, 40, 18);
    rect(l, -72, -51, 118, 6, 3);
    poly(TOWN_GLASS, 45, -42, 55, -41, 70, -14, 45, -14);
    for (const x of [-70, -32]) rect(TOWN_GLASS, x, -42, 32, 26, 3);
    rect(TOWN_GLASS, 6, -42, 32, 26, 3);
    line('#dff5f8', 4, 14, -20, 24, -38);
    rect('#fff3da', -79, -8, 157, 6);
    rect(d, -78, 8, 156, 10, 5);
    line(d, 1.8, 1, -46, 1, 10);
    line(d, 1.8, 41, -46, 41, 10);
    ell(76, 2, 4.4, 6, '#fff3b0');
    rect('#ff6a55', -80, -4, 6, 12, 3);
    townWheel(-46, 16);
    townWheel(48, 16);
    townBow(68, -12, 0.85);
    townFuTag(-16, -29, 11);
    townFuTag(-54, -29, 11);
  },
  // 三轮车侧面：后斗里拉着橘子树和礼盒
  ([c, d, l]) => {
    ell(0, 25, 66, 8, 'rgba(20,30,50,.42)');
    // 年橘
    line('#7a4d34', 5, -40, -14, -40, -34);
    circ(-40, -48, 21, TOWN_LEAF_D);
    circ(-41, -51, 19, TOWN_LEAF);
    for (let i = 0; i < 11; i++)
      circ(-41 + (hash(i, 4) - 0.5) * 32, -50 + (hash(i, 9) - 0.5) * 32, 3.6, i % 3 ? '#ff9a2e' : '#ffb84e');
    rect('#d8262b', -52, -28, 24, 14, 2);
    rect('#d8262b', -22, -34, 24, 20, 2);
    line(GOLD, 2.2, -10, -34, -10, -14);
    line(GOLD, 2.2, -22, -25, 2, -25);
    rect(c, -62, -16, 70, 26, 4);
    rect(l, -62, -17, 70, 6, 3);
    rect(d, -62, 4, 70, 7, 3);
    line('#4a5568', 5, 6, 8, 26, 10, 46, 12);
    line('#4a5568', 5, 24, 10, 22, -16);
    rect('#3a2f4a', 12, -21, 22, 7, 3.5);
    line('#4a5568', 5, 48, 15, 42, -26);
    line('#4a5568', 4, 42, -26, 30, -30);
    circ(47, -13, 5, '#fff3b0');
    townWheel(-34, 15);
    townWheel(48, 15);
    townBow(43, -27, 0.75);
    townFuTag(-27, -3, 10);
  },
  // 小轿车正面
  ([c, d, l]) => {
    ell(0, 42, 48, 10, 'rgba(20,30,50,.42)');
    for (const s of [-1, 1]) rect('#2c2f3a', s * 34 - 9, 24, 18, 24, 5);
    g.fillStyle = d;
    g.beginPath();
    g.roundRect(-33, -66, 66, 50, 12);
    g.fill();
    rect(l, -29, -67, 58, 18, 9); // 车顶
    poly(TOWN_GLASS, -29, -50, 29, -50, 37, -24, -37, -24);
    poly('#dff5f8', -8, -50, 5, -50, -7, -24, -24, -24);
    for (const s of [-1, 1]) ell(s * 44, -24, 7, 5, d);
    rect(c, -43, -26, 86, 66, 14);
    rect(l, -36, -25, 72, 22, 9);
    rect(d, -43, 24, 86, 17, 7);
    for (const s of [-1, 1]) {
      ell(s * 31, 11, 9.5, 8, '#fff6d0');
      ell(s * 31, 11, 5, 4.6, '#ffe27a');
      line('#d8262b', 3.4, 0, -10, s * 36, -22);
    }
    rect('#3a3f50', -17, 9, 34, 9, 4);
    rect('#d8262b', -13, 25, 26, 12, 2);
    townKai('平安', 0, 31.5, 10.5, '#ffe9a8');
    townBow(0, -9, 1.25);
    townFuTag(23, -37, 8);
  },
  // 面包车正面
  ([c, d, l]) => {
    ell(0, 42, 50, 10, 'rgba(20,30,50,.42)');
    for (const s of [-1, 1]) rect('#2c2f3a', s * 34 - 9, 24, 18, 24, 5);
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(-43, -80, 86, 118, 14);
    g.fill();
    rect(l, -37, -80, 74, 16, 8);
    rect(TOWN_GLASS, -36, -60, 72, 36, 7);
    poly('#dff5f8', -12, -60, 4, -60, -10, -24, -30, -24);
    for (const s of [-1, 1]) {
      rect(d, s * 47 - 4, -50, 8, 17, 3);
      circ(s * 29, 7, 9.5, '#fff6d0');
      circ(s * 29, 7, 5.4, '#ffe27a');
      line('#d8262b', 3.4, 0, -10, s * 40, -19);
    }
    rect('#fff3da', -43, 19, 86, 5);
    rect(d, -43, 24, 86, 15, 6);
    rect('#d8262b', -13, 25, 26, 12, 2);
    townKai('吉祥', 0, 31.5, 10.5, '#ffe9a8');
    townBow(0, -9, 1.25);
    townFuTag(0, -44, 13);
  },
];
function townCarTex(v: number, c: number): CarTex {
  const id = v + '_' + c;
  if (townCarTexs[id]) return townCarTexs[id];
  const w = v < 3 ? 186 : 118,
    h = 176,
    d = texOf(w, h, 2, () => TOWN_CAR_ART[v](TOWN_CARS[c]));
  return (townCarTexs[id] = { d, n: townShadeOf(d) });
}
// 把贴图染成一层夜色
function townShadeOf(t) {
  return texOf(t.w, t.h, 1, () => {
    g.drawImage(t.c, -t.w / 2, -t.h / 2, t.w, t.h);
    g.globalCompositeOperation = 'source-in';
    rect('#1b2458', -t.w / 2, -t.h / 2, t.w, t.h);
    g.globalCompositeOperation = 'source-over';
  });
}
let townTreeN: any[];
const townTreeShade = (q: number) => (townTreeN ||= TTX().TREE.map(townShadeOf))[q];
const townNightNow = () => skyAt(T, !!P.dawn, P.sun).night;

// ---------- 楼和小摆设：一个街区一份，位置按坐标算 ----------
type Stuff = { t: any; x: number; y: number; w: number; top: number; bot: number; lit: number };
const townStuffMemo = new Map<number, Stuff[]>();
function townStuffOf(b: TownBlock): Stuff[] {
  const id = (b.i + 5000) * 10000 + b.j + 5000;
  let L = townStuffMemo.get(id);
  if (L) return L;
  if (townStuffMemo.size > 200) townStuffMemo.clear();
  const X = TTX(),
    h = (n: number) => hash(b.i * 5 + n, b.j * 9 + n * 2);
  L = [];
  const add = (t: any, x: number, y: number, w: number, top: number, bot: number, lit = 0) =>
    L.push({ t, x: b.x + x, y: b.y + y, w, top, bot, lit });
  // 楼在北边，两段四户；中间的空当放快递柜或垃圾分类亭
  const shop = h(1) < 0.55 ? Math.floor(h(2) * 4) : -1;
  [-374, -142, 142, 374].forEach((x, n) =>
    add(n === shop ? X.SHOP : X.UNIT[n & 1], x, -346, 116, 92, 92, n === shop ? 2 : 1),
  );
  add(h(3) < 0.5 ? X.LOCK : X.BINS, 0, -302, 54, 46, 46);
  // 南边：横幅、健身器材
  const s = h(4) < 0.5 ? 1 : -1;
  if (h(5) < 0.8) add(X.BANNER, s * 30, 372, 150, 40, 40);
  add(X.GYM, b.k === 1 ? -s * 300 : -s * 330, 366, 84, 50, 42);
  townStuffMemo.set(id, L);
  return L;
}
// 院灯别立在车上、花坛里、马路上、楼门口和跳舞的场地里
export function townNoLamp(x: number, y: number, w: number) {
  if (townSd(x - w, y) < 26 || townSd(x + w, y) < 26 || townSd(x, y) < 26 || townSd(x, y - 60) < 6) return true;
  const rx = Math.abs(x / TWN.px + 0.5 - Math.round(x / TWN.px + 0.5)) * TWN.px,
    ry = Math.abs(y / TWN.py + 0.5 - Math.round(y / TWN.py + 0.5)) * TWN.py;
  if (rx < TWN.road + w || ry < TWN.road + 20) return true;
  // 灯串有 200 来宽，中间也别压着花坛
  if (w > 60 && (townSd(x - w / 2, y) < 26 || townSd(x + w / 2, y) < 26)) return true;
  let no = false;
  townEach(x, y, x, y, b => {
    for (const o of townStuffOf(b))
      if (Math.abs(o.x - x) < o.w + w && y > o.y - o.top - 10 && y < o.y + o.bot + 60) no = true;
    if (b.k === 1 && Math.abs(x - b.x) < 400 + w && Math.abs(y - b.y - 91) < 260) no = true;
    if (b.k === 2 && Math.hypot(x - b.x, y - b.y - 72) < 175 + w) no = true;
  });
  return no;
}

// ---------- 地面 ----------
const townInBox = (x: number, y: number, cx: number, cy: number, m: number) =>
  x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;
const townEachB = (cx: number, cy: number, fn: (b: TownBlock) => void) =>
  townEach(cx - 90, cy - 90, cx + W + 90, cy + H + 90, fn);
function townRoads(cx: number, cy: number) {
  const { px, py, road: R } = TWN,
    i0 = Math.floor((cx - R - 20) / px + 0.5),
    i1 = Math.ceil((cx + W + R + 20) / px - 0.5) + 1,
    j0 = Math.floor((cy - R - 20) / py + 0.5),
    j1 = Math.ceil((cy + H + R + 20) / py - 0.5) + 1,
    xs: number[] = [],
    ys: number[] = [];
  for (let i = i0; i <= i1; i++) xs.push((i - 0.5) * px - cx);
  for (let j = j0; j <= j1; j++) ys.push((j - 0.5) * py - cy);
  const bar = (c: string, r: number) => {
    g.fillStyle = c;
    for (const x of xs) if (x > -r && x < W + r) g.fillRect(x - r, 0, r * 2, H);
    for (const y of ys) if (y > -r && y < H + r) g.fillRect(0, y - r, W, r * 2);
  };
  bar('#3f6a6c', R + 13);
  bar(TOWN_CURB, R + 10);
  bar('#c9b996', R + 2);
  bar(TOWN_ROAD, R);
  // 中线：虚线，路口断开
  g.lineCap = 'butt';
  g.strokeStyle = '#f5c95a';
  g.lineWidth = 5;
  g.setLineDash([34, 26]);
  g.beginPath();
  for (const x of xs)
    for (const y of ys) {
      if (x > -20 && x < W + 20) {
        g.moveTo(x, y + R + 46);
        g.lineTo(x, y + py - R - 46);
      }
      if (y > -20 && y < H + 20) {
        g.moveTo(x + R + 46, y);
        g.lineTo(x + px - R - 46, y);
      }
    }
  g.stroke();
  g.setLineDash([]);
  // 斑马线
  g.fillStyle = '#f3ead2';
  for (const x of xs)
    for (const y of ys) {
      if (x < -R - 60 || x > W + R + 60 || y < -R - 60 || y > H + R + 60) continue;
      for (let k = -3; k <= 3; k++)
        for (const d of [-1, 1]) {
          g.fillRect(x + k * 24 - 7, y + d * (R + 20) - 17, 14, 34);
          g.fillRect(x + d * (R + 20) - 17, y + k * 24 - 7, 34, 14);
        }
    }
}
export function townGround(cx: number, cy: number) {
  const X = TTX();
  for (let x = Math.floor(cx / 512) * 512; x < cx + W; x += 512)
    for (let y = Math.floor(cy / 512) * 512; y < cy + H; y += 512) g.drawImage(X.FLOOR.c, x - cx, y - cy, 512.5, 512.5);
  townRoads(cx, cy);
  townEachB(cx, cy, b => {
    const x = b.x - cx,
      y = b.y - cy;
    // 楼前一条草坪
    rect(TOWN_LEAF_D, x - 494, y - 268, 988, 34, 8);
    rect('#58a562', x - 494, y - 270, 988, 30, 8);
    for (let i = -8; i <= 8; i++) if (i % 2) circ(x + i * 57, y - 256, 4, i % 4 === 1 ? '#ffd35e' : '#ff8a8a');
    if (b.k === 1) {
      // 停车场：柏油地，画白线
      rect(TOWN_CURB, x - 398, y - 140, 796, 462, 16);
      rect(TOWN_ROAD, x - 390, y - 132, 780, 446, 12);
      g.strokeStyle = '#f3ead2';
      g.lineWidth = 4;
      g.lineCap = 'butt';
      g.beginPath();
      for (const q of [-62, 232])
        for (let i = -3.5; i <= 3.5; i++) {
          g.moveTo(x + i * 98, y + q - 62);
          g.lineTo(x + i * 98, y + q + 64);
        }
      g.stroke();
      for (const d of [-1, 1]) poly('#f5c95a', x + d * 170, y + 85, x + d * 130, y + 65, x + d * 130, y + 105);
      g.fillStyle = '#f5c95a';
      for (const d of [-1, 1]) g.fillRect(x + (d > 0 ? 80 : -130), y + 79, 50, 12);
    }
    if (b.k === 2) stamp(g, X.STAGE, x, y + 72);
    // 路边的停车位
    g.strokeStyle = '#f3ead2';
    g.lineWidth = 4;
    g.lineCap = 'butt';
    g.beginPath();
    for (const d of [-1, 1]) g.rect(x + d * 285 - 130, y - 478, 260, 64);
    g.stroke();
    for (const o of townStuffOf(b)) if (townInBox(o.x, o.y, cx, cy, 170)) stamp(g, o.t, o.x - cx, o.y - cy);
    for (const o of b.box)
      if (o.k === 'bed' && townInBox(o.x, o.y, cx, cy, 140))
        stamp(g, o.hx > 80 ? X.BED : o.hx > 60 ? X.ROUND2 : X.ROUND, o.x - cx, o.y - cy);
  });
}
// 夜色压下来以后：窗户、灯笼、彩灯自己发亮
export function townGlow(cx: number, cy: number) {
  const X = TTX(),
    lv = qualNow(),
    n = townNightNow(),
    a = 0.3 + 0.7 * n,
    w = P.tw,
    g0: TownGuard = w.g;
  if (n > 0.05) {
    g.globalAlpha = 0.9 * n;
    townEachB(cx, cy, b => {
      for (const o of townStuffOf(b))
        if (o.lit && townInBox(o.x, o.y, cx, cy, 130)) stamp(g, X.WINS[o.lit - 1], o.x - cx, o.y - cy);
    });
  }
  g.globalCompositeOperation = 'lighter';
  townEachB(cx, cy, b => {
    if (lv < 2)
      for (const o of townStuffOf(b)) {
        if (!o.lit || !townInBox(o.x, o.y, cx, cy, 170)) continue;
        const x = o.x - cx,
          y = o.y - cy;
        g.globalAlpha = 0.55 * n;
        for (const d of [-72, 72]) stamp(g, X.WARM, x + d, y - 46, 0.7);
        if (o.lit > 1) stamp(g, X.WARM, x - 20, y + 62, 1.7);
        g.globalAlpha = 0.6 * a;
        for (const d of [-1, 1]) stamp(g, X.REDH, x + d * (o.lit > 1 ? 108 : 54), y + 44, 0.62);
      }
    if (b.k === 2 && townInBox(b.x, b.y + 72, cx, cy, 190)) {
      // 场地一圈彩灯跟着拍子轮流亮
      const s = townStage(b);
      for (let i = 0; i < 28; i += lv > 1 ? 4 : 2) {
        const q = (i / 28) * TAU,
          on = calm ? 1 : (i / 2 + Math.floor(T * 3)) % 3 === 0 ? 1 : 0.25;
        g.globalAlpha = 0.7 * a * on;
        stamp(g, i % 4 ? X.YEL : X.REDH, s.x + Math.cos(q) * 145 - cx, s.y + Math.sin(q) * 145 - cy, 0.34);
      }
    }
  });
  // 手电筒
  if (g0 && g0.st !== 'eat' && townInBox(g0.x, g0.y, cx, cy, 200)) {
    const tx = g0.st === 'chase' ? P.x : g0.x + g0.face * 100,
      ty = g0.st === 'chase' ? P.y : g0.y + 20;
    g.save();
    g.translate(g0.x - cx + g0.face * 16, g0.y - cy + 10);
    g.rotate(Math.atan2(ty - g0.y, tx - g0.x) + (calm ? 0 : Math.sin(T * 2.3) * 0.06));
    g.globalAlpha = 0.35 + 0.4 * n;
    stamp(g, X.BEAM, 200, 0);
    g.restore();
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
}
// 给夜色那一层加光
export function townLights(add: (x: number, y: number, r: number, a: number, red?: any) => void) {
  const cx = P.x - W / 2,
    cy = P.y - H / 2,
    w = P.tw;
  townEachB(cx, cy, b => {
    for (const o of townStuffOf(b))
      if (o.lit && townInBox(o.x, o.y, cx, cy, 150)) add(o.x, o.y + 50, o.lit > 1 ? 190 : 140, 0.75, o.lit < 2);
    if (b.k === 2 && townInBox(b.x, b.y, cx, cy, 200)) add(b.x, b.y + 72, 230, 0.85);
  });
  if (w.g) add(w.g.x, w.g.y, 130, 0.8);
}

// ---------- 和角色一起按前后排着画 ----------
// 排序看的是角色中心的 y，脚底大约在下面 27，所以贴地的东西往上挪这么多
export function townList(): any[] {
  const cx = P.x - W / 2,
    cy = P.y - H / 2,
    L: any[] = [],
    w = P.tw,
    pc = townCut(),
    // 剪窗花时红纸铺在上面，被盖住的不画
    ok = o => !pc || Math.hypot(o.x - pc.x, o.y - pc.y) > 330;
  townEachB(cx, cy, b => {
    for (const c of b.cars)
      if (townInBox(c.x, c.y, cx, cy, 110) && ok(c)) L.push({ mapo: 1, k: 'car', x: c.x, y: c.y - 27, c });
    for (const o of b.box)
      if (o.k === 'bed' && townInBox(o.x, o.y, cx, cy, 140) && ok(o))
        L.push({ mapo: 1, k: 'tree', x: o.x, y: o.y - 27, o });
    if (b.k === 2) {
      const s = townStage(b);
      if (!townInBox(s.x, s.y, cx, cy, 220) || !ok(s)) return;
      L.push({ mapo: 1, k: 'speaker', x: s.x, y: s.y - 118 });
      for (let i = 0; i < 6; i++)
        L.push({ mapo: 1, k: 'aunt', x: s.x + (i % 3) * 84 - 84 + (i > 2 ? 0 : 0), y: s.y + (i > 2 ? 78 : -58), i, s });
    }
  });
  if (w.g && !pc) L.push({ mapo: 1, k: 'guard', x: w.g.x, y: w.g.y });
  return L;
}
function townCarDraw(c: TownCar) {
  const t = townCarTex(c.v, c.c),
    al = P.tw.car.get(c.id),
    on = al && al.t < TWN.almSec,
    n = townNightNow(),
    x = c.x + (on && !calm ? Math.sin(al.t * 70) * 1.6 : 0),
    y = c.y;
  stamp(g, t.d, x, y);
  if (n > 0.05 && !on) {
    g.globalAlpha = 0.42 * n;
    stamp(g, t.n, x, y);
    g.globalAlpha = 1;
  }
  if (!on) return;
  // 车灯一闪一闪，音符乱冒
  const X = TTX(),
    side = c.v < 3,
    flash = Math.sin(al.t * (calm ? 6 : 15)) > 0;
  if (flash) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.95;
    for (const [dx, dy] of side
      ? [
          [c.hx - 4, -3],
          [-c.hx + 4, -2],
        ]
      : [
          [-30, 9],
          [30, 9],
        ])
      stamp(g, X.YEL, x + dx, y + dy, 0.95);
    g.globalCompositeOperation = 'source-over';
  }
  for (let i = 0; i < 5; i++) {
    const q = (al.t * 0.9 + i / 5) % 1,
      px = x + (i - 2) * 26 + Math.sin(al.t * 5 + i * 2) * 8,
      py = y - 56 - q * 54;
    g.globalAlpha = Math.min(1, (1 - q) * 2);
    townNoteIcon(px, py, 1.15, ['#ffdf5e', '#ff7a62', '#8fe6d8'][i % 3]);
  }
  g.globalAlpha = 1;
}
const townNoteIcon = (x: number, y: number, k: number, c: string) => {
  for (const [w, q] of [
    [4.6, INK],
    [2.4, c],
  ] as [number, string][]) {
    line(q, w * k, x + 4 * k, y + 5 * k, x + 4 * k, y - 8 * k, x + 10 * k, y - 5 * k);
    ell(x, y + 5 * k, (w > 4 ? 6 : 4.8) * k, (w > 4 ? 4.8 : 3.6) * k, q, -0.3);
  }
};
function townTreeDraw(o: TownBox) {
  const q = o.hx > 80 ? 0 : 1,
    X = TTX(),
    x = o.x,
    y = o.y - 62,
    // 主角走到树后面时，树冠变淡
    hide = Math.abs(P.x - x) < 74 && P.y > y - 100 && P.y < o.y - 14,
    n = townNightNow();
  g.globalAlpha = hide ? 0.45 : 1;
  stamp(g, X.TREE[q], x, y);
  if (n > 0.05) {
    g.globalAlpha *= 0.38 * n;
    stamp(g, townTreeShade(q), x, y);
  }
  g.globalAlpha = 1;
}
// 大妈跟着拍子跳：左右挪步、转圈、挥扇子
function townAuntDraw(o) {
  const w = P.tw,
    g0: TownGuard = w.g,
    busy = g0?.st === 'talk' && Math.hypot(g0.at.x - o.s.x, g0.at.y - o.s.y) < 5,
    b = T * 2.6,
    beat = Math.floor(b),
    q = b - beat,
    k = calm ? 0 : 1;
  let x = o.x + k * Math.sin(b * Math.PI * 0.5) * 13,
    y = o.y - k * Math.abs(Math.sin(b * Math.PI)) * 7,
    f = beat % 8 > 5 ? (beat % 2 ? 1 : -1) : beat % 4 < 2 ? 1 : -1;
  // 物业来了：三位围上去说理，后排照跳
  if (busy && o.i % 3 !== 1) {
    const e = clamp(g0.t * 2, 0, 1),
      s = o.i % 3 ? 1 : -1;
    x += (o.s.x + s * (o.i > 2 ? 62 : 56) - x) * e * 0.8;
    y += (o.s.y + (o.i > 2 ? 34 : -22) - y) * e * 0.8;
    f = -s;
  }
  ell(x, o.y + 33 + (busy ? y - o.y : 0), 17, 6, 'rgba(20,34,50,.4)');
  put(SP['aunt' + (o.i % 3)][beat % 2], x, y, 1, f, k * Math.sin(b * Math.PI) * 0.07);
}
function townGuardDraw() {
  const s: TownGuard = P.tw.g,
    move = s.st === 'chase' || s.st === 'leave' || s.st === 'smell' || (s.st === 'nian' && s.walk),
    f = s.stop > 0 ? 2 : s.st === 'eat' ? 3 : move ? ((s.walk * 7) | 0) % 2 : 0,
    fade = s.st === 'leave' ? clamp(14 - s.t, 0, 1) : 1;
  // 妖怪不敢靠近的那一圈
  if (s.st !== 'leave' && s.st !== 'nian') {
    g.globalAlpha = 0.5;
    g.strokeStyle = '#8fd0ff';
    g.lineWidth = 2.5;
    g.setLineDash([10, 9]);
    g.lineDashOffset = calm ? 0 : -T * 22;
    g.beginPath();
    g.ellipse(s.x, s.y + 24, TWN.shy, TWN.shy * 0.62, 0, 0, TAU);
    g.stroke();
    g.setLineDash([]);
  }
  g.globalAlpha = fade;
  ell(s.x, s.y + 37, 20, 7, 'rgba(10,40,44,.6)');
  put(
    SP.guardMan[f],
    s.x,
    s.y - (move && !(s.stop > 0) ? Math.abs(Math.sin(s.walk * 11)) * 4 : 0),
    1.06,
    s.face,
    move ? Math.sin(s.walk * 11) * 0.05 : 0,
  );
  g.globalAlpha = 1;
}
export function townPut(o) {
  if (o.k === 'car') townCarDraw(o.c);
  else if (o.k === 'tree') townTreeDraw(o.o);
  else if (o.k === 'aunt') townAuntDraw(o);
  else if (o.k === 'guard') townGuardDraw();
  else {
    const X = TTX(),
      q = calm ? 1 : 1 + 0.05 * Math.max(0, Math.sin(T * 2.6 * TAU));
    stamp(g, X.SPEAKER, o.x, o.y, q);
    for (let i = 0; i < 3; i++) {
      const e = (T * 0.55 + i / 3) % 1;
      g.globalAlpha = Math.min(1, (1 - e) * 2);
      townNoteIcon(
        o.x + (i - 1) * 34 + Math.sin(T * 2 + i) * 6,
        o.y - 36 - e * 46,
        1.05,
        ['#ffdf5e', '#ff8a9a', '#8fe6d8'][i],
      );
    }
    g.globalAlpha = 1;
  }
}

// ---------- 盖在上面的：气泡、罚单、警报的声圈 ----------
function townBubble(s: string, x: number, y: number, a = 1, c = '#fffaf0') {
  const z = 17,
    w = [...s].length * z + 22,
    // 别伸出画面
    m = Math.max(0, W / 2 - w / 2 - 8),
    bx = clamp(x, P.x - m, P.x + m);
  y = Math.max(y, P.y - H / 2 + H * (BS.length ? 0.38 : 0.27)); // 顶上是状态栏和 Boss 血条
  g.globalAlpha = a;
  g.save();
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(bx - w / 2, y - 33, w, 32, 13);
  g.stroke();
  poly(INK, x - 9, y - 3, x + 9, y - 3, x, y + 11);
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(bx - w / 2, y - 33, w, 32, 13);
  g.fill();
  poly(c, x - 6, y - 4, x + 6, y - 4, x, y + 6);
  g.font = `800 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = INK;
  g.fillText(s, bx, y - 11);
  g.restore();
  g.globalAlpha = 1;
}
export function townTop() {
  const w = P.tw,
    s: TownGuard = w.g;
  for (const f of w.fx) {
    const q = f.t / f.l;
    if (f.k === 'ring') {
      for (const d of [0, 0.25]) {
        const e = clamp(q * 1.25 - d, 0, 1);
        if (!e || e >= 1) continue;
        g.globalAlpha = (1 - e) * 0.85;
        g.strokeStyle = d ? '#ffdf5e' : '#fff';
        g.lineWidth = 7 * (1 - e) + 1.5;
        g.beginPath();
        g.ellipse(f.x, f.y + 14, TWN.almR * e, TWN.almR * 0.8 * e, 0, 0, TAU);
        g.stroke();
      }
    } else if (f.k === 'puff') {
      g.globalAlpha = 1 - q;
      const n = f.big > 0.6 ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + f.s,
          r = (14 + 30 * hash(i, f.s)) * q;
        ell(
          f.x + Math.cos(a) * r,
          f.y + Math.sin(a) * r * 0.6 - Math.sin(q * Math.PI) * 14,
          5,
          3,
          i % 2 ? TOWN_LEAF_L : '#fff3da',
          a + q * 5,
        );
      }
    } else if (f.k === 'ticket') {
      // 罚单：飞起来盖个章
      g.globalAlpha = Math.min(1, (1 - q) * 3);
      g.save();
      g.translate(P.x + 66, P.y - 14 - 26 * Math.min(1, q * 3));
      g.rotate(-0.12);
      const k = 1 + 0.5 * Math.max(0, 1 - q * 6);
      g.scale(k, k);
      rect(INK, -26, -34, 52, 68, 4);
      rect('#fffaf0', -23, -31, 46, 62, 3);
      townKai('罚 单', 0, -18, 16, INK);
      for (let i = 0; i < 3; i++) line('#c9b996', 2, -15, -5 + i * 8, 15, -5 + i * 8);
      arc('#d8262b', 2.6, 8, 17, 10, 0, TAU);
      townKai('阅', 8, 17.5, 12, '#d8262b');
      g.restore();
    } else if (f.k === 'aunt') townBubble(f.s, f.x, f.y - 30, Math.min(1, (1 - q) * 5, q * 8), '#ffe4e0');
    g.globalAlpha = 1;
  }
  if (s) {
    // 挨着主角时气泡往上让，别压住主角头上的牌子
    const y = s.y - (Math.abs(s.x - P.x) < 150 && Math.abs(s.y - P.y) < 50 ? 100 : 50);
    if (s.st === 'eat') townBubble('吧唧吧唧……', s.x, y, 1);
    else if (s.sayT > 0 && s.say) townBubble(s.say, s.x, y, Math.min(1, s.sayT * 4));
    // 还要躲几秒
    if (s.st === 'chase') {
      const q = clamp(1 - s.run / TWN.sec, 0, 1);
      rect(INK, s.x - 25, s.y + 45, 50, 8, 4);
      rect('#7ec8ff', s.x - 23, s.y + 47, 46 * q, 4, 2);
    }
  }
  // 火药武器哑了：头上一块禁放牌
  if (w.hush > 0) {
    const x = P.x,
      y = P.y - 66 - (calm ? 0 : Math.sin(T * 6) * 2),
      q = w.hush / TWN.hush;
    put(SP.townBan, x, y, 0.9);
    arc('#fff3da', 4, x, y, 20, -Math.PI / 2, -Math.PI / 2 + q * TAU);
  }
}
// 物业在画面外、或者他在追人而大妈在画面外时，屏幕边上指个方向
function townEdgeMark(x: number, y: number, icon: any, c: string, k: number) {
  const dx = (x - P.x) * fuSign(),
    dy = (y - P.y) * fuSign();
  if (Math.abs(dx) < W / 2 - 10 && Math.abs(dy) < H / 2 - 10) return;
  const q = Math.min((W / 2 - 44) / Math.abs(dx || 1), (H / 2 - 150) / Math.abs(dy || 1)),
    a = Math.atan2(dy, dx);
  g.save();
  g.translate(W / 2 + dx * q, H / 2 + dy * q);
  circ(0, 0, 23, INK);
  circ(0, 0, 21, '#fff3da');
  put(icon, 0, 1, k);
  g.rotate(a);
  poly(c, 25, -9, 37, 0, 25, 9);
  g.restore();
}
export function townScreen(_cx: number, _cy: number) {
  const s: TownGuard = P.tw.g;
  if (!s || P.winT > 0 || townCut() || s.st === 'leave') return;
  townEdgeMark(s.x, s.y, SP.townGuard, '#5a8fd6', 0.62);
  if (s.st !== 'chase') return;
  const d = townDance(P.x, P.y);
  townEdgeMark(d.x, d.y, SP.aunt0[0], '#ff7a8a', 0.5);
}

// ---------- 人物贴纸 ----------
// 物业大叔：深蓝制服、大檐帽、红袖章，一手手电一手喇叭；pose 2 掏本子，3 在吃饺子
const townGuardMan = (k: number, pose: number) => {
  body(k, '#3f69b0', '#2c4a86', '#26375e');
  rect('#fff', -3.5, 7, 7, 6);
  poly('#d8262b', -2.4, 7, 2.4, 7, 1.6, 17, 0, 19, -1.6, 17);
  rect('#ffdf8a', 5, 10, 5, 3.4, 1);
  // 红袖章
  g.save();
  g.translate(-15, 14);
  g.rotate(0.5);
  rect('#e2262b', -5, -4.5, 10, 9, 1.5);
  line('#ffdf5e', 1.6, -2.4, 0, 2.4, 0);
  g.restore();
  face('#f0c39a');
  // 胡子和浓眉
  line('#5a4030', 3, -5, 3.4, 0, 1.6, 5, 3.4);
  line('#5a4030', 2.2, -8, -8, -3, -7);
  line('#5a4030', 2.2, 8, -8, 3, -7);
  // 大檐帽
  ell(0, -20, 18, 8, '#2c4a86');
  ell(0, -22, 16, 6, '#3f69b0');
  rect('#e2262b', -14, -17, 28, 4.6, 2);
  g.fillStyle = '#26304a';
  g.beginPath();
  g.ellipse(0, -12, 13.5, 4.4, 0, Math.PI, TAU);
  g.fill();
  poly(GOLD, 0, -26, 2, -22, 5, -21, 2, -18.6, 0, -16, -2, -18.6, -5, -21, -2, -22);
  if (pose === 2) {
    // 小本子和笔
    rect('#d8262b', 6, 8, 20, 18, 2);
    rect('#fffaf0', 8, 10, 16, 14, 1);
    for (let i = 0; i < 3; i++) line('#8a94a4', 1.2, 10, 13 + i * 3.6, 20, 13 + i * 3.6);
    line('#f2b631', 3, 22, 20, 29, 8);
  } else if (pose === 3) {
    ell(0, 14, 13, 5, '#fff');
    ell(0, 12.4, 10, 4, '#f3dcae');
    for (const x of [-5, 1, 6]) ell(x, 10, 4.4, 3, '#fff6e0');
    line('#a8744a', 2, 10, 12, 17, -3);
  } else {
    // 手电筒、大喇叭
    rect('#3a3f50', 14, 14 + k, 13, 6, 2);
    rect('#ffdf5e', 26, 12.5 + k, 5, 9, 2);
    poly('#fff3da', -15, 13 - k, -28, 5 - k, -28, 24 - k);
    line('#e2262b', 3, -28, 5 - k, -28, 24 - k);
  }
};
const TOWN_HAIR = ['#4a3028', '#6a3a2a', '#3a2a30'],
  COAT = [
    ['#e2473a', '#a8262b'],
    ['#c95aa0', '#8f3a78'],
    ['#2fa59a', '#1f7d78'],
  ];
// 跳舞的大妈：卷发、花棉袄、两把红扇子
const townAunt = (i: number, k: number) => {
  body(k, COAT[i][0], COAT[i][1], '#2d3550');
  for (const [x, y] of [
    [-6, 11],
    [5, 13],
    [-3, 22],
    [7, 22],
  ])
    circ(x, y, 1.9, '#ffe08a');
  for (let q = 0; q < 9; q++) {
    const a = Math.PI * 0.92 + (q / 8) * Math.PI * 1.16;
    circ(Math.cos(a) * 13.5, -8 + Math.sin(a) * 13, 6, TOWN_HAIR[i]);
  }
  face();
  for (let q = -2; q <= 2; q++) circ(q * 5, -15 + Math.abs(q), 4.4, TOWN_HAIR[i]);
  circ(12, -16, 4, ['#ffd35e', '#ff6a55', '#ff8ab0'][i]);
  arc('#c9252d', 2, 0, 0, 3.8, 0.2, 2.9);
  for (const d of [-1, 1]) {
    const up = d * k > 0 ? -17 : 2;
    line(COAT[i][0], 6, d * 10, 11, d * 18, up + 13);
    g.save();
    g.translate(d * 19, up + 11);
    g.rotate(d * (up < 0 ? 0.35 : 1.15));
    for (let q = 0; q < 6; q++) {
      const a = -Math.PI / 2 + (q - 2.5) * 0.36;
      poly(
        q % 2 ? '#ff6a58' : '#e2262b',
        0,
        0,
        Math.cos(a - 0.19) * 17,
        Math.sin(a - 0.19) * 17,
        Math.cos(a + 0.19) * 17,
        Math.sin(a + 0.19) * 17,
      );
    }
    arc(GOLD, 2, 0, 0, 16.5, -Math.PI / 2 - 1.08, -Math.PI / 2 + 1.08);
    circ(0, 0, 3, '#f7cfa8');
    g.restore();
  }
};
Object.assign(SP, {
  guardMan: [
    [-3, 0],
    [3, 0],
    [0, 2],
    [0, 3],
  ].map(([k, p]) => sprite(66, 78, () => townGuardMan(k, p))),
  aunt0: [-3, 3].map(k => sprite(78, 80, () => townAunt(0, k))),
  aunt1: [-3, 3].map(k => sprite(78, 80, () => townAunt(1, k))),
  aunt2: [-3, 3].map(k => sprite(78, 80, () => townAunt(2, k))),
  // 顶栏图标：物业的脑袋；禁放牌
  townGuard: sprite(44, 44, () => {
    g.save();
    g.translate(0, 10);
    g.scale(1.1, 1.1);
    face('#f0c39a');
    line('#5a4030', 3, -5, 3.4, 0, 1.6, 5, 3.4);
    ell(0, -20, 18, 8, '#2c4a86');
    ell(0, -22, 16, 6, '#3f69b0');
    rect('#e2262b', -14, -17, 28, 4.6, 2);
    poly(GOLD, 0, -26, 2, -22, 5, -21, 2, -18.6, 0, -16, -2, -18.6, -5, -21, -2, -22);
    g.restore();
  }),
  townBan: sprite(46, 46, () => {
    circ(0, 0, 20, '#fffaf0');
    rect('#d8262b', -5, -8, 10, 19, 2);
    line(GOLD, 2, -5, -3, 5, -3);
    line(GOLD, 2, -5, 6, 5, 6);
    line(INK, 2, 0, -8, 4, -14);
    circ(5, -15, 2.6, '#ffb35c');
    arc('#e2262b', 5, 0, 0, 19, 0, TAU);
    line('#e2262b', 5, -13, -13, 13, 13);
  }),
});
