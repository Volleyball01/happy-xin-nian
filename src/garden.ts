// 院子里的中式布景：花街铺地、祥云、朱漆大门、月洞门粉墙、六角亭、太湖石。只是画，不挡路，位置由坐标算出
import { W, H } from './state';
import { TAU, hash } from './util';
import { g, circ, ell, rect, line, poly, arc, swirl, texOf, stamp } from './gfx';

const TILE = '#34525c',
  TILE_D = '#263f49',
  TILE_L = '#56757e',
  WALL = '#a3bfb4',
  WALL_D = '#83a499',
  STONE = '#86a09a',
  STONE_D = '#5f7c78',
  VERM = '#a8281f',
  VERM_D = '#7d1c19',
  GILT = '#d9a441';

// 五瓣梅花
const plum = (x: number, y: number, r: number, c: string, eye = GILT) => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - TAU / 4;
    circ(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, c);
  }
  circ(x, y, r * 0.42, eye);
};
// 四瓣海棠的轮廓
const crab = (c: string, w: number, x: number, y: number, r: number) => {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    arc(c, w, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.44, a - 2.36, a + 2.36);
  }
};
// 翘角屋顶：檐口两头高高翘起，瓦垄一条条，檐边一排瓦当，正脊两端起翘。top 是脊宽，lift 是翘多高
export function roof(w: number, y: number, h: number, top: number, lift: number, ridge = true) {
  const a = w / 2,
    b = top / 2;
  const eave = (x: number) => y - lift * Math.pow(Math.abs(x) / a, 3.2);
  g.fillStyle = TILE;
  g.beginPath();
  g.moveTo(-b, y - h);
  g.quadraticCurveTo(-b - (a - b) * 0.32, y - h * 0.3, -a, y - lift);
  for (let i = 1; i <= 24; i++) g.lineTo(-a + (w * i) / 24, eave(-a + (w * i) / 24));
  g.quadraticCurveTo(b + (a - b) * 0.32, y - h * 0.3, b, y - h);
  g.closePath();
  g.fill();
  g.save();
  g.clip();
  const n = Math.round(w / 13);
  for (let i = 0; i <= n; i++) {
    const q = (i / n) * 2 - 1,
      x0 = q * b,
      x1 = q * a;
    g.strokeStyle = i % 2 ? TILE_L : TILE_D;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(x0, y - h);
    g.quadraticCurveTo(x0 + (x1 - x0) * 0.36, y - h * 0.34, x1, eave(x1) + 2);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = TILE_D;
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= 24; i++) g.lineTo(-a + (w * i) / 24, eave(-a + (w * i) / 24));
  g.stroke();
  for (let i = 1; i < n; i += 2) {
    const x = (((i / n) * 2 - 1) * a * 98) / 100;
    circ(x, eave(x) + 0.5, 3.2, TILE_L);
    circ(x, eave(x) + 0.5, 1.3, TILE_D);
  }
  if (!ridge) return;
  g.strokeStyle = TILE_D;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-b - 5, y - h - 9);
  g.quadraticCurveTo(-b + 6, y - h, 0, y - h);
  g.quadraticCurveTo(b - 6, y - h, b + 5, y - h - 9);
  g.stroke();
  for (const d of [-1, 1]) swirl(TILE_L, 2, d * (b + 1), y - h - 9, 4, d);
}
const stalks = (x: number, y: number, h: number, c: string, leaf: string) => {
  for (const [dx, k] of [
    [-9, 0.8],
    [0, 1],
    [9, 0.7],
  ]) {
    line(c, 2.6, x + dx, y, x + dx * 1.5, y - h * k);
    for (let i = 1; i < 5; i++) {
      const yy = y - (h * k * i) / 4.4,
        xx = x + dx * (1 + i * 0.1);
      ell(xx + 7, yy - 3, 8, 2.4, leaf, -0.5);
      ell(xx - 7, yy, 8, 2.4, leaf, 0.5 + Math.PI);
    }
  }
};
// 太湖石：瘦、皱、漏、透
const taihu = (x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const p = (c: string, dx: number) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-26 + dx, 0);
    g.bezierCurveTo(-40 + dx, -18, -16 + dx, -26, -26 + dx, -44);
    g.bezierCurveTo(-34 + dx, -62, -10 + dx, -64, -12 + dx, -78);
    g.bezierCurveTo(-8 + dx, -98, 16 + dx, -94, 14 + dx, -74);
    g.bezierCurveTo(30 + dx, -66, 34 + dx, -48, 20 + dx, -38);
    g.bezierCurveTo(16 + dx, -26, 42 + dx, -18, 28 + dx, 0);
    g.closePath();
    g.fill();
  };
  p('#50706d', 3);
  p('#8eaaa3', 0);
  for (const [a, b, c, d, r] of [
    [-4, -58, 6, 9, 0.4],
    [8, -32, 8, 5, -0.5],
    [-12, -20, 6, 8, 0.3],
    [5, -80, 3.5, 5, 0.2],
  ])
    ell(a, b, c, d, '#2c4d4b', r);
  line('#b3cbc3', 2, -20, -48, -14, -60, -6, -70);
  line('#b3cbc3', 2, 16, -62, 20, -52, 12, -44);
  g.restore();
};

// ---------- 地面 ----------
const LAY = '#268c82';
const laid = (fn: () => void) =>
  texOf(150, 150, 1, () => {
    g.beginPath();
    g.rect(-75, -75, 150, 150);
    g.clip();
    fn();
    g.strokeStyle = LAY;
    g.lineWidth = 2;
    g.strokeRect(-72, -72, 144, 144);
  });
// 花街铺地三种：芝花海棠、套方金钱、冰裂梅花
const PAVE = [
  laid(() => {
    for (const x of [-37.5, 37.5])
      for (const y of [-37.5, 37.5]) {
        crab(LAY, 2.4, x, y, 30);
        circ(x, y, 3.5, LAY);
      }
    for (const [x, y] of [
      [0, 0],
      [-75, 0],
      [75, 0],
      [0, -75],
      [0, 75],
    ])
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 4) * TAU;
        ell(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, 2.6, LAY, a);
      }
  }),
  laid(() => {
    for (let x = -100; x <= 100; x += 50)
      for (let y = -100; y <= 100; y += 50) {
        arc(LAY, 2.2, x, y, 35.4, 0, TAU);
        g.save();
        g.translate(x + 25, y + 25);
        g.rotate(TAU / 8);
        g.strokeStyle = LAY;
        g.strokeRect(-4, -4, 8, 8);
        g.restore();
      }
  }),
  laid(() => {
    for (const p of [
      [-75, -30, -28, -44, 6, -75],
      [-28, -44, -14, 2, -75, 26],
      [-14, 2, 30, -20, 22, -58, 75, -48],
      [22, -58, 6, -75],
      [30, -20, 75, 6],
      [-14, 2, 8, 40, 75, 30],
      [8, 40, -22, 75],
      [-46, 14, -30, 52, -75, 62],
      [-30, 52, 8, 40],
      [44, 34, 36, 75],
    ])
      line(LAY, 2.2, ...p);
    plum(-44, -8, 6, LAY, '#1f8078');
    plum(46, -34, 6, LAY, '#1f8078');
    plum(20, 60, 6, LAY, '#1f8078');
  }),
];
// 祥云：如意头加云尾
export const CLOUD = texOf(132, 64, 2, () => {
  const c = '#2f9c91';
  swirl(c, 4, 0, -6, 15);
  swirl(c, 3.6, 25, 4, 10);
  swirl(c, 3.6, -25, 4, 10, -1);
  g.strokeStyle = c;
  g.lineWidth = 3.6;
  g.beginPath();
  g.moveTo(-58, 18);
  g.bezierCurveTo(-34, 8, -20, 24, 4, 18);
  g.bezierCurveTo(24, 12, 40, 24, 58, 12);
  g.stroke();
});

// ---------- 大件 ----------
const GATE = texOf(250, 220, 2, () => {
  ell(0, 92, 112, 13, '#0f4a44');
  // 两边青砖墙和墙帽
  for (const d of [-1, 1]) {
    rect('#6d8783', d * 92 - 27, 4, 54, 84);
    for (let i = 0; i < 6; i++) {
      line('#5a7470', 1.4, d * 92 - 27, 16 + i * 13, d * 92 + 27, 16 + i * 13);
      for (const x of [-14, 6, 22])
        line('#5a7470', 1.4, d * 92 + x - (i % 2) * 8, 4 + i * 13, d * 92 + x - (i % 2) * 8, 15 + i * 13);
    }
    rect(TILE_D, d * 92 - 31, -4, 62, 9, 3);
  }
  // 门楼
  rect(VERM_D, -64, -28, 128, 116);
  rect('#2f6b68', -64, -34, 128, 15); // 额枋彩画
  for (let i = -2; i <= 2; i++) {
    poly(i % 2 ? '#3f8f86' : GILT, i * 24 - 11, -26.5, i * 24, -32, i * 24 + 11, -26.5, i * 24, -21); // 方胜
    poly('#2f6b68', i * 24 - 5, -26.5, i * 24, -29, i * 24 + 5, -26.5, i * 24, -24);
  }
  for (let i = -5; i <= 5; i++) poly(GILT, i * 12 - 4, -41, i * 12 + 4, -41, i * 12 + 2.4, -34, i * 12 - 2.4, -34); // 斗拱
  // 门簪四枚
  for (const x of [-30, -10, 10, 30]) {
    circ(x, -9, 5, GILT);
    circ(x, -9, 2.4, VERM);
  }
  // 两扇朱门：门钉、铺首
  for (const d of [-1, 1]) {
    rect(VERM, d > 0 ? 1 : -45, 0, 44, 80, 1);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 5; j++) if (j !== 2) circ(d * (10 + i * 9), 9 + j * 15.5, 2.5, GILT);
    circ(d * 11, 40, 5, GILT);
    arc(GILT, 2, d * 11, 45, 4.6, 0, TAU);
    // 春联
    rect('#d8342c', d * 55 - 6.5, -4, 13, 74, 1);
    for (let i = 0; i < 5; i++) {
      line('#3a1416', 1.7, d * 55 - 3, 4 + i * 14, d * 55 + 3, 3 + i * 14);
      line('#3a1416', 1.7, d * 55, 1 + i * 14, d * 55 - 1, 9 + i * 14);
      line('#3a1416', 1.5, d * 55 - 3, 8 + i * 14, d * 55 + 3, 9 + i * 14);
    }
  }
  line('#4d1210', 2, 0, 0, 0, 80);
  // 台阶和抱鼓石
  rect(STONE_D, -68, 80, 136, 9, 1);
  rect(STONE, -56, 87, 112, 8, 1);
  for (const d of [-1, 1]) {
    rect(STONE_D, d * 50 - 9, 76, 18, 10, 1);
    circ(d * 50, 68, 10, STONE);
    arc(STONE_D, 1.8, d * 50, 68, 6, 0, TAU);
    circ(d * 50, 68, 2.2, STONE_D);
  }
  roof(184, -40, 46, 112, 17);
});
const MOON = texOf(310, 200, 2, () => {
  ell(0, 82, 146, 9, '#0f4a44');
  // 云墙：墙头一起一伏
  const top = (x: number) => -44 - 26 * Math.cos((x / 140) * Math.PI * 1.5) ** 2 * (Math.abs(x) < 47 ? 1 : 0.42);
  g.fillStyle = WALL;
  g.beginPath();
  g.moveTo(-140, 80);
  for (let x = -140; x <= 140; x += 7) g.lineTo(x, top(x));
  g.lineTo(140, 80);
  g.fill();
  rect(WALL_D, -140, 68, 280, 13);
  for (const [c, w, dy] of [
    [TILE_D, 13, -1],
    [TILE_L, 2, -5],
  ] as [string, number, number][]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    for (let x = -142; x <= 142; x += 4) g.lineTo(x, top(Math.max(-140, Math.min(140, x))) + dy);
    g.stroke();
  }
  for (let x = -136; x <= 136; x += 9) circ(x, top(x) + 5, 3, TILE_L);
  // 月洞门：里头看得见竹子和湖石
  circ(0, 20, 56, STONE_D);
  g.save();
  g.beginPath();
  g.arc(0, 20, 49, 0, TAU);
  g.clip();
  rect('#1c5b55', -60, -40, 120, 130);
  circ(20, 0, 16, '#e9e2b6'); // 门里一轮月
  stalks(-22, 70, 92, '#5fa06a', '#74b67a');
  taihu(22, 70, 0.66);
  rect('#2b7f76', -60, 60, 120, 20);
  g.restore();
  arc('#a9c0b8', 2, 0, 20, 53, 0, TAU);
  // 两边漏窗：海棠、冰裂梅花
  for (const d of [-1, 1]) {
    g.save();
    g.translate(d * 98, 14);
    circ(0, 0, 25, STONE_D);
    circ(0, 0, 21, '#235f59');
    g.beginPath();
    g.arc(0, 0, 21, 0, TAU);
    g.clip();
    if (d < 0) {
      crab(WALL, 2.6, 0, 0, 19);
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 4) * TAU;
        line(WALL, 2.4, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 22, Math.sin(a) * 22);
      }
    } else {
      line(WALL, 2.2, -21, -8, -6, -4, 4, -21);
      line(WALL, 2.2, -6, -4, -2, 9, -18, 14);
      line(WALL, 2.2, -2, 9, 8, 21);
      line(WALL, 2.2, -2, 9, 12, 2, 21, 8);
      line(WALL, 2.2, 12, 2, 9, -10, 20, -12);
      plum(1, -1, 4, '#e58a96');
    }
    g.restore();
  }
});
const PAVILION = texOf(230, 220, 2, () => {
  ell(0, 90, 88, 14, '#0f4a44');
  poly(STONE_D, -84, 74, 84, 74, 74, 92, -74, 92);
  rect(STONE, -84, 68, 168, 9, 2);
  // 后面两根柱、前面四根柱
  for (const x of [-30, 30]) rect(VERM_D, x - 3, -22, 6, 92);
  for (const x of [-68, 68]) rect(VERM, x - 5, -22, 10, 92);
  // 美人靠，中间留口
  for (const d of [-1, 1]) {
    rect(VERM_D, d * 48 - 16, 42, 32, 5, 1);
    rect(VERM_D, d * 48 - 16, 60, 32, 4, 1);
    for (let i = -2; i <= 2; i++) line(VERM_D, 2.4, d * 48 + i * 6.4, 45, d * 48 + i * 6.4, 62);
  }
  // 挂落：檐下一排回纹
  rect('#2f6b68', -70, -28, 140, 9);
  for (let i = -4; i <= 4; i++) {
    const x = i * 14;
    line(VERM, 2.2, x - 6, -19, x - 6, -7, x + 5, -7, x + 5, -15, x - 1, -15, x - 1, -11);
  }
  // 石桌
  ell(0, 50, 18, 6, STONE);
  rect(STONE_D, -5, 51, 10, 17, 2);
  roof(212, -26, 62, 16, 34, false);
  // 垂脊和宝顶
  for (const d of [-1, 1]) {
    g.strokeStyle = TILE_D;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(d * 6, -88);
    g.quadraticCurveTo(d * 40, -46, d * 56, -28);
    g.stroke();
  }
  rect(TILE_D, -10, -94, 20, 8, 3);
  circ(0, -98, 6.5, GILT);
  poly(GILT, -4, -102, 4, -102, 0, -109);
});
const ROCK = texOf(150, 140, 2, () => {
  ell(4, 58, 52, 11, '#0f4a44');
  // 一枝老梅从石后探出来
  line('#4c3029', 6, 14, 54, 26, 18, 18, -8, 38, -34);
  line('#4c3029', 4, 20, 0, 44, -10, 58, -4);
  line('#4c3029', 3, 32, -26, 20, -46);
  taihu(-14, 58, 1.1);
  for (const [x, y, r] of [
    [38, -36, 5],
    [26, -22, 4],
    [58, -6, 5],
    [46, -13, 4],
    [18, -50, 5],
    [30, 6, 4],
    [48, -28, 3.6],
  ])
    plum(x, y, r, '#e5566a');
});
// 贴图、半宽、上下范围：灯不会插在它们身上
const BIG: [any, number, number, number][] = [
    [GATE, 125, -100, 100],
    [ROCK, 66, -60, 66],
    [MOON, 152, -80, 90],
    [ROCK, 66, -60, 66],
    [PAVILION, 112, -112, 100],
  ],
  BIG_C = 640;
// 这一格放什么、放在哪；空着返回 null。开局脚下留空
function bigIn(i: number, j: number): [(typeof BIG)[0], number, number] | null {
  if (hash(i + 13, j + 29) > 0.72) return null;
  const x = (i + 0.28 + 0.44 * hash(j + 5, i + 41)) * BIG_C,
    y = (j + 0.28 + 0.44 * hash(i + 7, j + 53)) * BIG_C;
  return Math.hypot(x, y) < 230 ? null : [BIG[(((i * 2 + j * 3) % 5) + 5) % 5], x, y];
}
// 宽 w 的灯放在 (x, y) 会不会压到大件
export function yardHit(x: number, y: number, w: number) {
  const b = bigIn(Math.floor(x / BIG_C), Math.floor(y / BIG_C));
  return !!b && Math.abs(x - b[1]) < b[0][1] + w && y > b[2] + b[0][2] && y < b[2] + b[0][3] + 45;
}

export function pave(cx: number, cy: number) {
  const C = 150;
  for (let i = Math.floor(cx / C); i <= (cx + W) / C; i++)
    for (let j = Math.floor(cy / C); j <= (cy + H) / C; j++)
      if ((i + j) % 2 === 0)
        stamp(g, PAVE[Math.floor(hash(i + 3, j + 71) * PAVE.length)], (i + 0.5) * C - cx, (j + 0.5) * C - cy);
}
// 大件稀稀落落
export function yard(cx: number, cy: number) {
  const m = 160,
    L: [any, number, number][] = [];
  for (let i = Math.floor((cx - m) / BIG_C); i <= (cx + W + m) / BIG_C; i++)
    for (let j = Math.floor((cy - m) / BIG_C); j <= (cy + H + m) / BIG_C; j++) {
      const b = bigIn(i, j);
      if (b) L.push([b[0][0], b[1] - cx, b[2] - cy]);
    }
  L.sort((a, b) => a[2] - b[2]);
  for (const [t, x, y] of L) stamp(g, t, x, y);
}
