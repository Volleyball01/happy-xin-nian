// 主界面的布景：三张地图各一套院门、围墙、远景和前景。都画成贴图，换地图或转屏时重画一次，进了对局就释放。
// 坐标以大门门槛正中为原点，往上是负；门洞宽 112、高 152。随机一律用 hash，不碰对局的随机数。
import { TAU, clamp, hash } from './util';
import { g, RED, GOLD, PAPER, circ, ell, rect, poly, line, arc, swirl } from './gfx';
import { roof } from './garden';
import { SP } from './sprites';
import { bigArt, bigFree } from './bigart';

export type TiLay = {
  w: number;
  h: number;
  m: 'wide' | 'tall' | 'flat';
  gx: number; // 大门正中
  gy: number; // 门槛
  k: number; // 布景放大几倍
  hy: number; // 主角脚底
  hh: number; // 主角多高
  nx: number; // 年兽在布景坐标里的位置和大小
  ns: number;
};
type TiSet = {
  sky: string[];
  far: (L: TiLay, hw: number) => void;
  gate: (hw: number, tall: boolean) => void;
  leaf: (d: number) => void;
  floor: (L: TiLay, hw: number, down: number) => void;
  front: (L: TiLay, hw: number, down: number) => void;
  head: number; // 竖屏时招牌要露在标题下面，这是招牌顶有多高
  top: number; // 墙头多高，年兽趴在上面
  lamp: [number, number, number]; // 两边灯笼挂在哪：横、竖，最后一个是竖屏时的横
  room: string[]; // 门里透出来的光
};
const SNOW_W = '#f4f8ff',
  SNOW_S = '#c3d0ec';
const tiKai = (s: string, x: number, y: number, z: number, c: string) => {
  g.font = `400 ${z}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
};
// 一条积雪：顶上鼓鼓的，底边一垂一垂；at 给出每个 x 处的高度
const snowOn = (x0: number, x1: number, at: (x: number) => number, h: number, seed: number) => {
  const n = Math.max(3, Math.round((x1 - x0) / 19)),
    P: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    P.push([x, at(x), h * (0.65 + 0.6 * hash(i, seed)) * Math.min(1, 0.45 + Math.min(i, n - i) * 0.4)]);
  }
  for (const [c, dy] of [
    [SNOW_S, 2],
    [SNOW_W, 0],
  ] as [string, number][]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0, at(x0) + dy);
    for (let i = 1; i <= n; i++) {
      const [a, b, e] = P[i - 1],
        [x, y, f] = P[i];
      g.quadraticCurveTo((a + x) / 2, (b + y) / 2 - (e + f) * 0.42, x, y - f * 0.62 + dy);
    }
    for (let i = n; i > 0; i--) {
      const [x, y] = P[i],
        [a, b] = P[i - 1];
      g.quadraticCurveTo((a + x) / 2, (b + y) / 2 + h * (0.2 + 0.75 * hash(i, seed + 7)) + dy, a, b + dy);
    }
    g.fill();
  }
};
const tiFu = (x: number, y: number, r: number, s = '福') => {
  poly('#7d0f16', x, y - r + 1.5, x + r, y + 1.5, x, y + r + 1.5, x - r, y + 1.5);
  poly('#d8262b', x, y - r, x + r, y, x, y + r, x - r, y);
  const q = r * 0.84;
  line(GOLD, r * 0.07, x, y - q, x + q, y, x, y + q, x - q, y, x, y - q);
  tiKai(s, x, y + r * 0.04, r * 1.15, '#ffe08a');
};
// 竖着贴的春联；d 为 1 在右边（上联）
const tiDui = (s: string, x: number, y: number, w: number, h: number) => {
  rect('#7d0f16', x - w / 2 + 1, y + 1.5, w, h, 1);
  rect('#d3242a', x - w / 2, y, w, h, 1);
  g.strokeStyle = '#f0b42988';
  g.lineWidth = 0.9;
  g.strokeRect(x - w / 2 + 1.6, y + 1.6, w - 3.2, h - 3.2);
  [...s].forEach((c, i, a) => tiKai(c, x, y + 4 + ((h - 8) * (i + 0.5)) / a.length, w * 0.82, '#ffe08a'));
};
const DUI = ['爆竹声中一岁除', '春风送暖入屠苏'];
// 亮着灯的格子窗
const tiWin = (x: number, y: number, w: number, h: number, c = '#ffc76a', bar = '#5b2a22', n = 3) => {
  rect(bar, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 1.5);
  rect(c, x - w / 2, y - h / 2, w, h, 1);
  for (let i = 1; i < n; i++) line(bar, 1.2, x - w / 2 + (w * i) / n, y - h / 2, x - w / 2 + (w * i) / n, y + h / 2);
  line(bar, 1.2, x - w / 2, y, x + w / 2, y);
};
const tiPut = (s: any, x: number, y: number, h: number, flip = 1) => {
  // 贴图落在布景里也按实际像素重画，不糊
  const m = g.getTransform(),
    c = bigArt(s, h * Math.hypot(m.a, m.b)),
    w = (h * c.width) / c.height;
  g.save();
  g.translate(x, y);
  g.scale(flip, 1);
  g.drawImage(c, -w / 2, -h, w, h);
  g.restore();
  bigFree(c);
};
// 地上的炮仗纸屑
const tiScrap = (hw: number, down: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const v = hash(i, 71) ** 1.3,
      y = 24 + v * Math.min(150, down - 30),
      x = (hash(i, 72) - 0.5) * 2 * Math.min(hw, 90 + y * 2.1),
      z = 1.5 + y * 0.016;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.55);
    g.rotate(hash(i, 73) * TAU);
    rect(['#d8262b', '#b3121f', '#ff6a5a', '#f0b429'][(hash(i, 74) * 3.4) | 0], -z, -z * 0.55, z * 2, z * 1.1, 0.4);
    g.restore();
  }
};
// 雪地：近处亮远处暗，几道软软的雪坡，门前一片暖光
const tiSnowField = (hw: number, down: number, far: string, near: string, pool: string) => {
  const l = g.createLinearGradient(0, 0, 0, Math.min(down, 260));
  l.addColorStop(0, far);
  l.addColorStop(1, near);
  g.fillStyle = l;
  g.fillRect(-hw - 5, 0, hw * 2 + 10, down + 5);
  for (let i = 0; i < 9; i++) {
    const y = 16 + i * i * 4.2 + hash(i, 5) * 8,
      x = (hash(i, 6) - 0.5) * 2 * hw,
      w = 70 + hash(i, 7) * 110 + y * 0.5;
    if (y > down) break;
    ell(x, y + 5, w, 5 + y * 0.05, '#6f7fb52e');
    ell(x, y, w, 5 + y * 0.05, '#ffffff38');
  }
  g.save();
  g.scale(1, 0.42);
  const r = g.createRadialGradient(0, 40, 8, 0, 60, 250);
  r.addColorStop(0, pool);
  r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r;
  g.fillRect(-260, 0, 520, 340);
  g.restore();
};
const tiLampGlow = (x: number, y: number, r: number, a = 0.5) => {
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, `rgba(255,186,92,${a})`);
  l.addColorStop(0.4, `rgba(255,140,60,${a * 0.38})`);
  l.addColorStop(1, 'rgba(255,120,50,0)');
  g.fillStyle = l;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
const tiLampSmall = (x: number, y: number, r: number) => {
  tiLampGlow(x, y, r * 4, 0.55);
  ell(x, y, r, r * 0.86, '#ef3b2c');
  ell(x, y, r * 0.5, r * 0.86, '#ff8a4a');
  rect(GOLD, x - r * 0.5, y - r * 1.05, r, r * 0.3, 0.5);
  rect(GOLD, x - r * 0.5, y + r * 0.76, r, r * 0.3, 0.5);
  line('#ef3b2c', r * 0.2, x, y + r, x, y + r * 1.8);
};
// 一根垂下来的灯绳，挂 n 盏小灯
const tiString = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number, r: number) => {
  g.strokeStyle = '#1d1230';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      v = 1 - u;
    tiLampSmall(x0 * v + x1 * u, v * v * y0 + 2 * u * v * ((y0 + y1) / 2 + sag * 2) + u * u * y1 + r * 1.2, r);
  }
};
// 一枝压着雪的红梅，从角上伸进来
const tiPlum = (x: number, y: number, k: number, f: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k * f, k);
  const B: number[][] = [
    [0, -6, -34, 8, -62, 6, -96, 26, -128, 30, 7],
    [-62, 6, -78, -6, -104, -8, 0, 0, 0, 0, 4],
    [-34, 8, -48, 30, -72, 46, -80, 64, 0, 0, 4.4],
    [-96, 26, -110, 44, -132, 52, 0, 0, 0, 0, 3],
  ];
  for (const b of B) {
    const p = b.slice(0, 10).filter((_, i) => i < 6 || b[(i >> 1) * 2] || b[(i >> 1) * 2 + 1]);
    line('#2b1622', b[10], ...p);
    line('#e9f0ff', b[10] * 0.42, ...p.map((v, i) => (i % 2 ? v - b[10] * 0.42 : v)));
  }
  const F = [
    [-20, 2, 7],
    [-40, 16, 8],
    [-60, -3, 8],
    [-88, -12, 7],
    [-104, -6, 5],
    [-84, 30, 8.5],
    [-108, 24, 7],
    [-128, 28, 6],
    [-54, 36, 7],
    [-72, 50, 8],
    [-80, 66, 5.5],
    [-116, 46, 6],
    [-134, 54, 4.6],
    [-30, -4, 5],
  ];
  F.forEach(([a, b, r], j) => {
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * TAU + j;
      circ(a + Math.cos(t) * r * 0.62, b + Math.sin(t) * r * 0.62, r * 0.5, j % 3 ? '#e8415c' : '#ff7088');
    }
    circ(a, b, r * 0.3, '#ffdc7a');
  });
  g.restore();
};

// ---------- 老家院子 ----------
// 远处的房子：坡顶压雪，窗户亮着。wall、top 是墙和屋顶的颜色
const tiHouse = (x: number, y: number, w: number, h: number, wall: string, top: string, lit: string, seed: number) => {
  const e = y - h * 0.46;
  rect(wall, x - w * 0.42, e - 2, w * 0.84, h);
  const n = Math.max(2, Math.round(w / 26));
  for (let i = 0; i < n; i++)
    if (hash(i, seed) > 0.3) {
      const px = x - w * 0.38 + ((i + 0.5) * w * 0.76) / n;
      tiLampGlow(px, e + h * 0.2, w * 0.17, 0.4);
      rect(lit, px - 4.5, e + h * 0.12, 9, 11, 1);
      line(wall, 1, px, e + h * 0.12, px, e + h * 0.12 + 11);
    }
  g.fillStyle = top;
  g.beginPath();
  g.moveTo(x - w * 0.32, y - h);
  g.quadraticCurveTo(x - w * 0.4, y - h * 0.62, x - w * 0.57, e - 5);
  g.quadraticCurveTo(x, e + 5, x + w * 0.57, e - 5);
  g.quadraticCurveTo(x + w * 0.4, y - h * 0.62, x + w * 0.32, y - h);
  g.fill();
  // 雪盖住大半个屋面，露出檐口；远处的雪发蓝，别抢了大门
  g.fillStyle = '#8b8cc6';
  g.beginPath();
  g.moveTo(x - w * 0.33, y - h - 3);
  g.quadraticCurveTo(x, y - h - 7, x + w * 0.33, y - h - 3);
  g.quadraticCurveTo(x + w * 0.38, y - h * 0.74, x + w * 0.46, e - h * 0.13);
  g.quadraticCurveTo(x + w * 0.3, e - h * 0.02, x + w * 0.16, e - h * 0.12);
  g.quadraticCurveTo(x, e + h * 0.02, x - w * 0.18, e - h * 0.13);
  g.quadraticCurveTo(x - w * 0.32, e, x - w * 0.46, e - h * 0.13);
  g.quadraticCurveTo(x - w * 0.38, y - h * 0.74, x - w * 0.33, y - h - 3);
  g.globalAlpha = 0.72;
  g.fill();
  g.globalAlpha = 1;
  line('#c6cbee', 3, x - w * 0.32, y - h - 3, x + w * 0.32, y - h - 3);
};

const yardSet: TiSet = {
  sky: ['#0b1236', '#221a55', '#5a2a63', '#b34a4c', '#f08a4e'],
  head: 196,
  top: -112,
  lamp: [143, -190, 135],
  room: ['#fff4c8', '#ffc65c', '#e8752c'],
  far(L, hw) {
    // 两层屋顶，远的淡近的深
    for (const [y, z, wall, top, n] of [
      [-128, 0.95, '#6a4478', '#4f3568', 0],
      [-84, 1.3, '#46305f', '#33244f', 40],
    ] as [number, number, string, string, number][])
      for (let i = Math.floor(-hw / (112 * z)) - 1; i <= hw / (112 * z) + 1; i++) {
        const q = hash(i, n + 1);
        tiHouse(
          i * 112 * z + q * 24,
          y + 14 * q,
          (96 + 26 * hash(i, n + 2)) * z,
          (62 + 20 * q) * z,
          wall,
          top,
          '#ffc877',
          i + n,
        );
      }
    // 屋顶中间冒出来的鼓楼
    const x = L.m === 'tall' ? -hw * 0.7 : -hw * 0.5;
    rect('#6a4478', x - 30, -190, 60, 80);
    tiHouse(x, -176, 104, 60, '#6a4478', '#4f3568', '#ffcf7c', 9);
    tiHouse(x, -224, 74, 54, '#6a4478', '#4f3568', '#ffcf7c', 14);
  },
  gate(hw) {
    // 青砖院墙，墙帽上压着雪
    const T = this.top;
    for (const d of [-1, 1]) {
      const a = 126,
        w = Math.max(20, hw - a + 8);
      const x0 = d > 0 ? a : -a - w;
      rect('#4c5f7a', x0, T + 8, w, -T);
      for (let j = 0; j < 9; j++) {
        const y = T + 16 + j * 13;
        line('#3d4e68', 1.2, x0, y, x0 + w, y);
        for (let i = 0; i < w / 22; i++)
          line('#3d4e68', 1.2, x0 + i * 22 + (j % 2) * 11, y, x0 + i * 22 + (j % 2) * 11, y + 13);
      }
      rect('#5f7490', x0, -16, w, 16);
      // 漏窗：海棠花形，里头透着灯
      for (let i = 0; i < 6; i++) {
        const x = d * (210 + i * 150);
        if (Math.abs(x) > hw + 40) break;
        tiLampGlow(x, -58, 64, 0.35);
        circ(x, -58, 25, '#33425a');
        circ(x, -58, 21, '#ffbe62');
        for (let q = 0; q < 4; q++) {
          const t = (q / 4) * TAU;
          arc('#7a3a24', 2.4, x + Math.cos(t) * 11, -58 + Math.sin(t) * 11, 9, t - 2.3, t + 2.3);
          line(
            '#7a3a24',
            2.2,
            x + Math.cos(t + 0.785) * 6,
            -58 + Math.sin(t + 0.785) * 6,
            x + Math.cos(t + 0.785) * 21,
            -58 + Math.sin(t + 0.785) * 21,
          );
        }
      }
      rect('#22314a', x0, T, w, 10, 2);
      for (let i = 0; i < w / 10; i++) circ(x0 + 5 + i * 10, T + 11, 3.4, i % 2 ? '#334863' : '#41587a');
      snowOn(x0 - 2, x0 + w + 2, () => T + 1, 11, d > 0 ? 3 : 5);
    }
    // 门楼：两侧厢板贴春联
    rect('#5d1215', -126, -196, 252, 196);
    rect('#7d1a1a', -122, -160, 244, 160);
    for (const d of [-1, 1]) {
      rect('#931f1c', d * 97 - 20, -152, 40, 150, 2);
      tiDui(DUI[d > 0 ? 0 : 1], d * 97, -148, 23, 138);
    }
    // 额枋彩画和斗拱
    rect('#1f5f66', -126, -196, 252, 28);
    rect(GOLD, -126, -170, 252, 2.4);
    rect(GOLD, -126, -197, 252, 2);
    for (let i = -5; i <= 5; i++)
      if (Math.abs(i) > 1) {
        poly(i % 2 ? '#3f9a96' : GOLD, i * 22 - 10, -183, i * 22, -192, i * 22 + 10, -183, i * 22, -174);
        poly('#1f5f66', i * 22 - 5, -183, i * 22, -187.5, i * 22 + 5, -183, i * 22, -178.5);
      }
    for (let i = -8; i <= 8; i++) {
      poly('#c98a2c', i * 15 - 6, -208, i * 15 + 6, -208, i * 15 + 3, -197, i * 15 - 3, -197);
      rect('#2f7d80', i * 15 - 5, -211, 10, 4, 1);
    }
    // 立柱
    for (const x of [-124, -68, 68, 124]) {
      rect('#8f1a18', x - 8, -168, 16, 166, 2);
      rect('#c93a2c', x - 6, -168, 5, 166, 2);
      rect(GOLD, x - 8, -164, 16, 4);
      rect('#8b97ad', x - 11, -9, 22, 11, 2);
      snowOn(x - 11, x + 11, () => -8, 3, x);
    }
    // 横批
    rect('#7d0f16', -38, -193.5, 76, 24, 1.5);
    rect(GOLD, -38, -195, 76, 24, 1.5);
    rect('#c61f27', -36, -193, 72, 20, 1);
    tiKai('岁岁平安', 0, -182.6, 17, '#ffe9a0');
    roof(322, -206, 66, 206, 25);
    const ev = (x: number) => -206 - 25 * Math.pow(Math.abs(x) / 161, 3.2);
    snowOn(-104, 104, () => -273, 13, 21);
    for (const [a, b, u, n] of [
      [-128, -70, -240, 23],
      [-52, 30, -250, 25],
      [66, 126, -238, 27],
    ])
      snowOn(a, b, x => u + Math.abs(x) * 0.1, 9, n);
    snowOn(-156, 156, x => ev(x) - 3, 8, 31);
    // 檐下的冰溜子
    for (let i = 0; i < 26; i++) {
      const x = -148 + i * 11.8,
        h = 4 + 9 * hash(i, 41);
      if (hash(i, 42) < 0.6) poly('#d9ecffcc', x - 1.6, ev(x) + 2, x + 1.6, ev(x) + 2, x, ev(x) + 2 + h);
    }
    // 门框、门簪
    rect('#4d0f12', -62, -158, 124, 158);
    for (const x of [-36, -12, 12, 36]) {
      circ(x, -163, 5.6, GOLD);
      circ(x, -163, 2.6, RED);
    }
  },
  leaf(d) {
    rect('#7d1512', d > 0 ? 0 : -56, -152, 56, 152);
    rect('#b3231d', d > 0 ? 1.5 : -54.5, -150, 53, 148, 1);
    rect('#cf3a2c', d > 0 ? 3 : -53, -149, 50, 3, 1);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 8; j++)
        if (j > 3) {
          circ(d * (9 + i * 9.6), -140 + j * 17.5 + 0.8, 3, '#7a3a10');
          circ(d * (9 + i * 9.6), -140 + j * 17.5, 2.8, GOLD);
          circ(d * (9 + i * 9.6) - 0.8, -141 + j * 17.5, 1, '#fff0b0');
        }
    tiFu(d * 28.5, -119, 24);
    circ(d * 10, -62, 6, '#c98a1c');
    circ(d * 10, -62, 4.2, GOLD);
    arc('#ffdf7a', 2, d * 10, -56, 5.4, 0, TAU);
  },
  floor(L, hw, down) {
    tiSnowField(hw, down, '#8593c9', '#d5e0f6', 'rgba(255,190,110,.72)');
    // 扫出来的一条石板路
    for (let i = 0; i < 8; i++) {
      const y = 18 + i * i * 3.4,
        n = 3,
        w = 40 + y * 0.62,
        z = 8 + i * 6.4;
      if (y > down) break;
      for (let q = 0; q < n; q++)
        rect(
          hash(i, q + 3) < 0.5 ? '#a99aa8' : '#b8a6ac',
          -w + ((q + (i % 2) * 0.12) * w * 2) / n + 1.5,
          y,
          (w * 2) / n - 3 - i * 0.4,
          z - 2,
          2 + i * 0.6,
        );
    }
    rect('#717f9c', -92, 0, 184, 8, 1);
    rect('#8a98b4', -104, 7, 208, 10, 2);
    snowOn(-104, -60, () => 8, 5, 51);
    snowOn(62, 104, () => 8, 5, 52);
  },
  front(L, hw, down) {
    tiScrap(hw, down, 90);
    for (const d of [-1, 1]) {
      // 石狮子蹲在墩子上，头上顶着雪
      ell(d * 152, 25, 36, 7, '#26305a66');
      rect('#64728f', d * 152 - 25, 2, 50, 24, 3);
      rect('#8794b0', d * 152 - 28, -2, 56, 8, 2);
      tiPut(SP.lionpet, d * 152, 4, 74, -d);
      snowOn(d * 152 - 15, d * 152 + 15, x => -62 + Math.abs(x - d * 152) * 0.35, 7, 60 + d);
      snowOn(d * 152 - 30, d * 152 + 30, () => 26, 7, 62 + d);
    }
  },
};

// ---------- 江南水乡 ----------
const wtCapUp = (x0: number, x1: number, y: number, seed: number, snow = 9) => {
  // 马头墙的黛瓦压顶，两头翘
  g.fillStyle = '#1c2a3d';
  g.beginPath();
  g.moveTo(x0 - 9, y - 9);
  g.quadraticCurveTo(x0 - 2, y - 3, x0 + 6, y - 5);
  g.lineTo(x1 - 6, y - 5);
  g.quadraticCurveTo(x1 + 2, y - 3, x1 + 9, y - 9);
  g.lineTo(x1 + 5, y + 5);
  g.lineTo(x0 - 5, y + 5);
  g.fill();
  for (let x = x0 - 1; x <= x1 + 1; x += 7) circ(x, y + 5, 2.7, '#3a4f69');
  snowOn(x0 - 4, x1 + 4, () => y - 4, snow, seed);
};
const wtHouse = (x: number, y: number, w: number, h: number, seed: number, near: boolean) => {
  const wall = near ? '#a9b7cc' : '#5d7396',
    st = near ? '#8a9ab4' : '#526789';
  rect(wall, x - w / 2, y - h, w, h);
  rect(st, x - w / 2, y - 10, w, 10);
  g.fillStyle = near ? '#22324a' : '#2a3f5f';
  g.beginPath();
  g.moveTo(x - w / 2 - 6, y - h);
  g.lineTo(x - w * 0.38, y - h - 26);
  g.lineTo(x + w * 0.38, y - h - 26);
  g.lineTo(x + w / 2 + 6, y - h);
  g.fill();
  snowOn(x - w * 0.39, x + w * 0.39, () => y - h - 26, 7, seed);
  snowOn(x - w / 2 - 6, x + w / 2 + 6, () => y - h, 5, seed + 1);
  const n = Math.max(1, Math.round(w / 40));
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + ((i + 0.5) * w) / n;
    if (hash(i, seed) > 0.2) tiLampGlow(px, y - h * 0.58, 26, 0.3);
    tiWin(px, y - h * 0.58, 15, 18, hash(i, seed) > 0.2 ? '#ffc86e' : '#41557a', '#3a2a34', 2);
  }
  if (near && hash(seed, 3) > 0.35) tiLampSmall(x + w / 2 - 6, y - h + 14, 5.5);
};
const waterSet: TiSet = {
  sky: ['#071a35', '#123258', '#2d4d78', '#8a6a7e', '#eba36a'],
  head: 236,
  top: -104,
  lamp: [112, -168, 112],
  room: ['#fff4c8', '#ffcb66', '#e07a34'],
  far(L, hw) {
    // 远山和宝塔
    for (const [c, a, y] of [
      ['#28446c', 60, -150],
      ['#1d3558', 44, -118],
    ] as [string, number, number][]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-hw - 5, 10);
      for (let x = -hw - 5; x <= hw + 8; x += 8)
        g.lineTo(x, y - a * (0.5 + 0.3 * Math.sin(x * 0.011 + a) + 0.2 * Math.sin(x * 0.027 + 1)));
      g.lineTo(hw + 8, 10);
      g.fill();
    }
    const px = L.m === 'tall' ? -hw * 0.62 : -hw * 0.42;
    for (let i = 0; i < 5; i++) {
      const w = 40 - i * 6,
        y = -168 - i * 25;
      rect('#33507c', px - w * 0.36, y - 22, w * 0.72, 24);
      rect('#ffce7a', px - 3.5, y - 16, 7, 11, 3);
      poly(
        '#182b49',
        px - w * 0.62,
        y - 24,
        px - w * 0.36,
        y - 31,
        px + w * 0.36,
        y - 31,
        px + w * 0.62,
        y - 24,
        px,
        y - 21,
      );
      snowOn(px - w * 0.44, px + w * 0.44, () => y - 29, 3, i);
    }
    line('#182b49', 2.4, px, -318, px, -298);
    for (let i = Math.floor(-hw / 96) - 1; i <= hw / 96 + 1; i++)
      wtHouse(i * 96 + 24 * hash(i, 2), -84, 88, 62 + 34 * hash(i, 1), i + 100, false);
    for (let i = Math.floor(-hw / 118) - 1; i <= hw / 118 + 1; i++)
      if (Math.abs(i * 118) > 60) wtHouse(i * 118 + 26 * hash(i, 5), -40, 100, 82 + 26 * hash(i, 4), i + 200, true);
  },
  gate(hw) {
    const T = this.top;
    for (const d of [-1, 1]) {
      const a = 126,
        w = Math.max(20, hw - a + 8),
        x0 = d > 0 ? a : -a - w;
      rect('#cdd8e6', x0, T, w, -T);
      rect('#a9b7cc', x0, -18, w, 18);
      for (let i = 0; i < 8; i++) {
        const x = d * (206 + i * 128);
        if (Math.abs(x) > hw + 30) break;
        tiLampGlow(x, -58, 60, 0.4);
        // 六角漏窗
        const p = Array.from({ length: 6 }, (_, q) => [
          x + Math.cos((q / 6) * TAU) * 24,
          -58 + Math.sin((q / 6) * TAU) * 21,
        ]).flat();
        poly('#53657e', ...p);
        poly('#ffc46a', ...p.map((v, q) => (q % 2 ? -58 + (v + 58) * 0.82 : x + (v - x) * 0.82)));
        for (let q = 0; q < 3; q++) {
          const t = (q / 3) * Math.PI;
          line(
            '#53657e',
            2,
            x - Math.cos(t) * 19,
            -58 - Math.sin(t) * 16,
            x + Math.cos(t) * 19,
            -58 + Math.sin(t) * 16,
          );
        }
        arc('#53657e', 2, x, -58, 9, 0, TAU);
      }
      wtCapUp(x0, x0 + w, T, d > 0 ? 3 : 5, 10);
    }
    // 粉墙门楼，三级马头墙
    rect('#dfe7f1', -126, -196, 252, 196);
    rect('#dfe7f1', -84, -246, 168, 60);
    rect('#b7c4d8', -126, -20, 252, 20);
    for (let i = 0; i < 12; i++) ell(-120 + i * 22, -20, 12, 3 + 4 * hash(i, 8), '#b7c4d8');
    wtCapUp(-128, -86, -196, 11);
    wtCapUp(86, 128, -196, 13);
    wtCapUp(-86, 86, -246, 15, 12);
    // 砖雕门额
    rect('#7f8fa8', -52, -234, 104, 30, 2);
    rect('#a9b7cc', -48, -230, 96, 22, 1);
    tiKai('小桥流水', 0, -218.4, 19, '#22324a');
    for (const d of [-1, 1]) {
      tiLampGlow(d * 104, -120, 40, 0.3);
      tiWin(d * 104, -122, 24, 30, '#ffc86e', '#3a2a34', 3);
      snowOn(d * 104 - 15, d * 104 + 15, () => -138, 4, 17 + d);
    }
    // 门罩：一小截翘檐
    rect('#6b3524', -74, -182, 148, 12, 1);
    for (let i = -4; i <= 4; i++) rect('#8a4a30', i * 16 - 4, -180, 8, 14, 1);
    roof(182, -178, 26, 128, 13);
    snowOn(-64, 64, () => -205, 8, 19);
    snowOn(-88, 88, x => -180 - 13 * Math.pow(Math.abs(x) / 91, 3.2), 6, 20);
    // 石门框，贴着春联
    rect('#75859e', -82, -164, 164, 164, 1);
    rect('#92a1b8', -80, -162, 160, 162, 1);
    rect('#28303c', -60, -156, 120, 156);
    for (const d of [-1, 1]) tiDui(DUI[d > 0 ? 0 : 1], d * 70, -152, 17, 134);
  },
  leaf(d) {
    rect('#191d27', d > 0 ? 0 : -56, -152, 56, 152);
    for (let i = 0; i < 4; i++) rect('#2f3644', d > 0 ? 1.5 + i * 13.6 : -54.5 + i * 13.6, -150, 12.4, 148, 0.5);
    rect('#3d4657', d > 0 ? 1.5 : -54.5, -150, 53, 2);
    tiFu(d * 28.5, -119, 24, d > 0 ? '春' : '福');
    circ(d * 10, -64, 6, '#8f6a1e');
    circ(d * 10, -64, 4, GOLD);
    arc('#ffdf7a', 2, d * 10, -58, 5.4, 0, TAU);
  },
  floor(L, hw, down) {
    // 石埠头，再往前是河
    const q = Math.max(34, Math.min(down * 0.42, (L.hy - L.gy) / L.k + 24));
    rect('#6d7d96', -hw - 5, 0, hw * 2 + 10, q);
    for (let j = 0, y = 2; y < q; j++) {
      const z = 9 + j * 4.5;
      for (let i = Math.floor(-hw / 58) - 1; i <= hw / 58; i++)
        rect(
          ['#8b9ab2', '#8292ac', '#94a2b8'][(hash(i, j) * 3) | 0],
          i * 58 + (j % 2) * 26 + 1,
          y,
          56,
          Math.min(z, q - y) - 1.6,
          2,
        );
      y += z;
    }
    for (let i = 0; i < hw / 26; i++)
      ell((hash(i, 21) - 0.5) * 2 * hw, 6 + hash(i, 22) * (q - 8), 16 + 26 * hash(i, 23), 3.5, '#f1f6ffb8');
    g.save();
    g.scale(1, 0.42);
    const r = g.createRadialGradient(0, 30, 8, 0, 60, 240);
    r.addColorStop(0, 'rgba(255,190,110,.7)');
    r.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = r;
    g.fillRect(-250, 0, 500, q / 0.42);
    g.restore();
    rect('#4a5a74', -hw - 5, q - 1, hw * 2 + 10, 9);
    snowOn(-hw - 5, hw + 5, () => q, 5, 24);
    // 河水和灯影
    const y0 = q + 8,
      l = g.createLinearGradient(0, y0, 0, down);
    l.addColorStop(0, '#16415c');
    l.addColorStop(1, '#0b2a45');
    g.fillStyle = l;
    g.fillRect(-hw - 5, y0, hw * 2 + 10, down - y0 + 5);
    for (let i = 0; i < hw / 18; i++) {
      const x = (i - hw / 36) * 38 + 14 * hash(i, 31),
        a = 0.16 + 0.3 * hash(i, 32);
      g.globalAlpha = a;
      for (let y = y0 + 6; y < Math.min(down, y0 + 90); y += 7)
        ell(x + 5 * Math.sin(y * 0.5 + i), y, (12 - (y - y0) * 0.08) * (0.6 + 0.6 * hash(i, y | 0)), 1.7, '#ffb45c');
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 40; i++)
      ell((hash(i, 33) - 0.5) * 2 * hw, y0 + 6 + hash(i, 34) * (down - y0), 14 + 20 * hash(i, 35), 1, '#7fc4d655');
  },
  front(L, hw, down) {
    tiScrap(hw * 0.8, 70, 40);
    // 乌篷船靠在埠头边
    const q = Math.max(34, Math.min(down * 0.42, (L.hy - L.gy) / L.k + 24)),
      x = L.m === 'tall' ? hw * 0.52 : Math.min(hw - 74, 172),
      y = q + (L.m === 'tall' ? 28 : 24);
    ell(x, y + 14, 84, 7, '#061a2e88');
    g.fillStyle = '#3b2430';
    g.beginPath();
    g.moveTo(x - 92, y - 8);
    g.quadraticCurveTo(x - 60, y + 18, x, y + 17);
    g.quadraticCurveTo(x + 60, y + 18, x + 92, y - 10);
    g.quadraticCurveTo(x, y + 6, x - 92, y - 8);
    g.fill();
    line('#7a4a3a', 2.4, x - 88, y - 6, x - 40, y + 3, x + 40, y + 3, x + 88, y - 8);
    tiLampGlow(x + 4, y - 14, 50, 0.45);
    rect('#ffc46a', x - 32, y - 20, 70, 22, 2);
    g.fillStyle = '#20202e';
    g.beginPath();
    g.moveTo(x - 44, y + 3);
    g.quadraticCurveTo(x - 44, y - 40, x + 2, y - 40);
    g.quadraticCurveTo(x + 48, y - 40, x + 48, y + 3);
    g.lineTo(x + 34, y + 3);
    g.quadraticCurveTo(x + 34, y - 26, x + 2, y - 26);
    g.quadraticCurveTo(x - 30, y - 26, x - 30, y + 3);
    g.fill();
    snowOn(x - 26, x + 32, v => y - 40 + (v - x - 2) ** 2 / 75, 7, 44);
    line('#5a3a34', 2.2, x + 72, y - 6, x + 72, y - 46);
    tiLampSmall(x + 72, y - 36, 7);
    tiFu(x + 2, y - 12, 9);
  },
};

// ---------- 现代小区 ----------
const twTower = (x: number, y: number, w: number, h: number, c: string, c2: string, seed: number, far: boolean) => {
  rect(c, x - w / 2, y - h, w, h);
  rect(c2, x + w * 0.24, y - h, w * 0.26, h);
  rect(c2, x - w * 0.2, y - h - 9, w * 0.3, 10);
  snowOn(x - w / 2 - 1, x + w / 2 + 1, () => y - h, far ? 4 : 6, seed);
  const nx = Math.max(2, Math.round(w / (far ? 11 : 17))),
    ny = Math.floor(h / (far ? 13 : 21));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const q = hash(i + seed * 7, j + seed),
        px = x - w / 2 + ((i + 0.5) * w) / nx,
        py = y - h + 12 + (j * (h - 8)) / ny,
        s = far ? 5 : 9;
      rect(
        q < 0.3 ? '#2a3462' : ['#ffd27a', '#ffbf5e', '#ffe6a8', '#ff9f6a', '#9fd8ff'][((q * 97) % 5) | 0],
        px - s / 2,
        py - s / 2,
        s,
        far ? 6 : 11,
        1,
      );
      if (!far && q > 0.86) tiLampSmall(px, py + 7, 3);
      else if (!far && q > 0.3 && q < 0.36) tiFu(px, py, 4.6);
    }
};
const townSet: TiSet = {
  sky: ['#0c1440', '#2b2468', '#6a3478', '#cf5a68', '#ffa06a'],
  head: 216,
  top: -84,
  lamp: [143, -150, 128],
  room: ['#fff6d8', '#ffd07a', '#f08a4a'],
  far(L, hw) {
    for (let i = Math.floor(-hw / 58) - 1; i <= hw / 58 + 1; i++)
      twTower(
        i * 58 + 14 * hash(i, 1),
        0,
        44 + 10 * hash(i, 2),
        180 + 90 * hash(i, 3),
        '#43407c',
        '#393470',
        i + 50,
        true,
      );
    for (let i = Math.floor(-hw / 104) - 1; i <= hw / 104 + 1; i++)
      twTower(
        i * 104 + 20 * hash(i, 5) + 40,
        0,
        82,
        128 + 70 * hash(i, 6),
        i % 2 ? '#7a5684' : '#5f5a92',
        i % 2 ? '#694a76' : '#524e84',
        i + 90,
        false,
      );
  },
  gate(hw, tall) {
    const T = this.top;
    for (const d of [-1, 1]) {
      const a = 112,
        w = Math.max(20, hw - a + 8),
        x0 = d > 0 ? a : -a - w;
      // 冬青绿篱上绕着彩灯，前面是矮砖墙和栏杆
      for (let i = 0; i < w / 17 + 1; i++)
        circ(x0 + i * 17, T + 24 + 5 * hash(i, 7), 19, i % 2 ? '#1f5f57' : '#27705f');
      rect('#1f5f57', x0, T + 24, w, 40);
      for (let i = 0; i < w / 17 + 1; i++)
        snowOn(x0 + i * 17 - 12, x0 + i * 17 + 12, () => T + 11 + 5 * hash(i, 7), 7, i + 3);
      for (let i = 0; i < w / 8; i++) {
        const c = ['#ffdf5e', '#ff6a55', '#7fe6d4', '#ffb0e0'][i % 4],
          y = T + 32 + 7 * Math.sin(i * 0.7);
        circ(x0 + i * 8, y, 4.6, c + '44');
        circ(x0 + i * 8, y, 1.9, c);
      }
      rect('#a9553f', x0, -40, w, 40);
      for (let j = 0; j < 4; j++) line('#8c4232', 1.1, x0, -40 + j * 10, x0 + w, -40 + j * 10);
      for (let i = 0; i < w / 16; i++)
        for (let j = 0; j < 4; j++)
          line('#8c4232', 1.1, x0 + i * 16 + (j % 2) * 8, -40 + j * 10, x0 + i * 16 + (j % 2) * 8, -30 + j * 10);
      rect('#e6d3bb', x0, -46, w, 8, 1);
      snowOn(x0, x0 + w, () => -45, 7, d + 9);
      for (let i = 0; i < 6; i++) {
        const x = d * (216 + i * 120);
        if (Math.abs(x) < hw + 20) tiFu(x, -20, 14);
      }
      // 路灯挂红灯笼
      if (tall) line('#2b2f4a', 3, d * 110, -152, d * 130, -152);
      else {
        line('#2b2f4a', 4, d * 166, 0, d * 166, -160);
        line('#2b2f4a', 3, d * 166, -158, d * 148, -152);
      }
    }
    // 两根门垛
    for (const d of [-1, 1]) {
      rect('#8c4232', d * 88 - 26, -190, 52, 190, 1);
      rect('#b9604a', d * 88 - 24, -190, 48, 190, 1);
      for (let j = 0; j < 19; j++) line('#9d4d3a', 1.1, d * 88 - 24, -188 + j * 10, d * 88 + 24, -188 + j * 10);
      rect('#e6d3bb', d * 88 - 30, -198, 60, 12, 2);
      rect('#e6d3bb', d * 88 - 28, -12, 56, 12, 1);
      snowOn(d * 88 - 30, d * 88 + 30, () => -196, 9, 14 + d);
      tiLampGlow(d * 88, -218, 58, 0.6);
      circ(d * 88, -217, 12, '#ffe9b0');
      circ(d * 88 - 3, -220, 4.5, '#fffbe8');
      tiDui(DUI[d > 0 ? 0 : 1], d * 88, -168, 25, 148);
    }
    // 招牌，一圈小灯泡
    rect('#5d0d14', -66, -214, 132, 38, 5);
    rect('#c61f27', -63, -211, 126, 32, 4);
    for (let i = 0; i <= 16; i++)
      for (const y of [-212, -178]) circ(-64 + i * 8, y, 2.1, i % 2 ? '#fff3b8' : '#ffcf4a');
    tiLampGlow(0, -195, 90, 0.35);
    tiKai('幸福小区', 0, -194.4, 27, '#fff0b0');
    snowOn(-68, 68, () => -213, 8, 33);
    // 门洞里看进去：楼门口亮着
    rect('#3a2c58', -62, -176, 124, 176);
    tiLampGlow(0, -60, 90, 0.8);
    rect('#ffcf7a', -20, -92, 40, 86, 2);
    rect('#fff0c0', -15, -86, 30, 80, 1);
    rect('#a33a34', -30, -104, 60, 13, 2);
    tiKai('三单元', 0, -97, 11, '#ffe9a0');
  },
  leaf(d) {
    const x0 = d > 0 ? 0 : -56;
    g.strokeStyle = '#1c3d3a';
    g.lineWidth = 5;
    g.strokeRect(x0 + 2.5, -149, 51, 147);
    for (let i = 1; i < 6; i++) line('#28524d', 3, x0 + i * 9.4, -147, x0 + i * 9.4, -4);
    rect('#1c3d3a', x0, -62, 56, 5);
    rect('#1c3d3a', x0, -30, 56, 4);
    for (let i = 0; i < 5; i++) poly(GOLD, x0 + 6 + i * 10, -152, x0 + 9 + i * 10, -162, x0 + 12 + i * 10, -152);
    swirl(GOLD, 2, d * 18, -44, 7, d);
    swirl(GOLD, 2, d * 40, -44, 7, -d);
    tiFu(d * 28, -117, 25);
  },
  floor(L, hw, down) {
    tiSnowField(hw, down, '#8c8fcb', '#dbe2f8', 'rgba(255,196,120,.66)');
    // 铲过雪的柏油路
    poly('#4b4d78', -62, 0, 62, 0, 62 + down * 1.1, down + 4, -62 - down * 1.1, down + 4);
    g.save();
    g.beginPath();
    g.moveTo(-62, 0);
    g.lineTo(62, 0);
    g.lineTo(62 + down * 1.1, down + 4);
    g.lineTo(-62 - down * 1.1, down + 4);
    g.clip();
    g.scale(1, 0.42);
    const r = g.createRadialGradient(0, 30, 8, 0, 60, 260);
    r.addColorStop(0, 'rgba(255,190,110,.75)');
    r.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = r;
    g.fillRect(-270, 0, 540, 400);
    g.restore();
    for (let i = 0; i < 6; i++) {
      const y = 10 + i * i * 7,
        w = 3 + i * 1.6;
      poly('#ffe9b8', -w, y, w, y, w * 1.25, y + 6 + i * 4, -w * 1.25, y + 6 + i * 4);
    }
    for (const d of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const y = i * i * 1.9;
        if (y > down) break;
        ell(d * (66 + y * 1.1), y + 3, 9 + y * 0.16, 4 + y * 0.05, '#f1f5ff');
      }
  },
  front(L, hw, down) {
    tiScrap(hw * 0.7, down, 70);
    // 停在路边的车，车头扎着大红花，顶上一层雪
    const x = L.m === 'tall' ? hw * 0.62 : Math.min(hw - 58, 196),
      y = 48;
    ell(x, y + 5, 72, 8, '#26285a77');
    g.fillStyle = '#d23b34';
    g.beginPath();
    g.moveTo(x - 66, y - 4);
    g.quadraticCurveTo(x - 70, y - 26, x - 46, y - 28);
    g.quadraticCurveTo(x - 30, y - 52, x - 2, y - 52);
    g.quadraticCurveTo(x + 30, y - 52, x + 42, y - 28);
    g.quadraticCurveTo(x + 68, y - 26, x + 66, y - 4);
    g.fill();
    poly('#ffd58a', x - 38, y - 29, x - 24, y - 46, x - 4, y - 47, x - 4, y - 29);
    poly('#bfe3f2', x + 1, y - 29, x + 1, y - 47, x + 18, y - 45, x + 34, y - 29);
    rect('#a82a28', x - 66, y - 12, 132, 5, 2);
    circ(x - 60, y - 19, 4.6, '#fff3b8');
    tiLampGlow(x - 60, y - 19, 30, 0.5);
    for (const d of [-38, 38]) {
      circ(x + d, y - 3, 12.5, '#20203a');
      circ(x + d, y - 3, 6, '#c9cfe4');
    }
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * TAU;
      circ(x - 48 + Math.cos(t) * 6, y - 30 + Math.sin(t) * 5, 4.4, i % 2 ? '#ff5a58' : '#ffd35e');
    }
    circ(x - 48, y - 30, 3.6, RED);
    snowOn(x - 28, x + 24, () => y - 51, 9, 71);
    snowOn(x + 38, x + 62, () => y - 26, 5, 72);
  },
};
export const TI_SETS: Record<string, TiSet> = { '': yardSet, water: waterSet, town: townSet };
export const tiSet = (m: string) => TI_SETS[m] || yardSet;

// ---------- 整层 ----------
const inGate = (L: TiLay, fn: (hw: number, down: number) => void) => {
  g.save();
  g.translate(L.gx, L.gy);
  g.scale(L.k, L.k);
  fn(Math.max(L.gx, L.w - L.gx) / L.k, (L.h - L.gy) / L.k);
  g.restore();
};
// 天空和远景
export function tiBackArt(L: TiLay, m: string) {
  const s = tiSet(m),
    l = g.createLinearGradient(0, 0, 0, L.gy);
  s.sky.forEach((c, i) => l.addColorStop([0, 0.34, 0.6, 0.82, 1][i], c));
  g.fillStyle = l;
  g.fillRect(0, 0, L.w, L.h);
  for (let i = 0; i < (L.w * L.h) / 6500; i++) {
    const y = hash(i, 82) ** 1.6 * L.gy * 0.7;
    g.globalAlpha = 0.35 + 0.65 * hash(i, 84);
    circ(hash(i, 81) * L.w, y, 0.5 + 0.9 * hash(i, 83) ** 3, '#fff3d0');
  }
  g.globalAlpha = 1;
  inGate(L, hw => s.far(L, hw));
  // 远处罩一层暖雾，和近处拉开
  const f = g.createLinearGradient(0, L.gy - 190 * L.k, 0, L.gy);
  f.addColorStop(0, 'rgba(255,140,90,0)');
  f.addColorStop(1, 'rgba(255,150,96,.42)');
  g.fillStyle = f;
  g.fillRect(0, 0, L.w, L.h);
}
// 墙、门、地面和近处的摆设
export function tiFrontArt(L: TiLay, m: string) {
  const s = tiSet(m);
  inGate(L, (hw, down) => {
    s.floor(L, hw, down);
    s.gate(hw, L.m === 'tall');
    s.leaf(-1);
    s.leaf(1);
    line('#00000066', 1.6, 0, -150, 0, -1);
    s.front(L, hw, down);
    // 夜色压两边，灯笼照亮门前：只染已经画了的地方
    g.globalCompositeOperation = 'source-atop';
    const n = g.createRadialGradient(0, -70, 120, 0, -70, Math.max(330, hw * 1.05));
    n.addColorStop(0, 'rgba(14,16,58,0)');
    n.addColorStop(1, 'rgba(14,16,58,.62)');
    g.fillStyle = n;
    g.fillRect(-hw - 5, -330, hw * 2 + 10, 340 + down);
    for (const d of [-1, 1]) tiLampGlow(d * s.lamp[L.m === 'tall' ? 2 : 0], s.lamp[1] + 44, 120, 0.42);
    g.globalCompositeOperation = 'source-over';
  });
  if (L.w > 200) {
    const k = clamp(Math.min(L.w, L.h) / 420, 0.75, 1.9);
    if (m === '') tiPlum(L.w + 6, L.h * (L.m === 'tall' ? 0.2 : L.m === 'flat' ? 0.2 : 0.11), k, 1);
    else if (m === 'town') tiString(L.w * 0.72, -8, L.w + 20, L.h * 0.12, 18 * k, 5, 7 * k);
    else tiWillow(L.w, k);
  }
}
// 柳条从右上角垂下来，挂着雪
function tiWillow(w: number, k: number) {
  for (let i = 0; i < 13; i++) {
    const x = w + 8 - i * 13 * k,
      h = (60 + 110 * hash(i, 91)) * k * (1 - i * 0.045),
      b = 9 * k * (hash(i, 92) - 0.3);
    g.strokeStyle = '#14293a';
    g.lineWidth = 1.6 * k;
    g.beginPath();
    g.moveTo(x, -4);
    g.quadraticCurveTo(x + b, h * 0.5, x - b, h);
    g.stroke();
    for (let y = 8 * k; y < h; y += 8 * k) {
      const u = y / h,
        px = x * (1 - u) ** 2 + 2 * u * (1 - u) * (x + b) + u * u * (x - b),
        f = (y / 8 / k) & 1 ? 1 : -1;
      ell(px + f * 4 * k, y, 5 * k, 1.5 * k, (y / 8 / k) % 3 < 1 ? '#e9f2ff' : '#2f6a5e', f * 0.9);
    }
  }
}
// 门里的光，开门时画在门洞里
export function tiRoomArt(m: string) {
  const c = tiSet(m).room,
    l = g.createRadialGradient(0, -60, 4, 0, -60, 120);
  c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v));
  g.fillStyle = l;
  g.fillRect(-56, -152, 112, 152);
}
export const TI_WORDS = '年兽来了福春岁平安小桥流水幸区三单元守' + DUI.join('');
// 标题：剪纸贴纸一样的四个大字，笔画顶上积着雪。z 是字号，dpr 是清晰度
export function tiTitleArt(rows: string[], z: number, dpr: number) {
  const pad = z * 0.24,
    step = z * 0.98,
    n = Math.max(...rows.map(r => r.length)),
    w = n * step + pad * 2 + (rows.length > 1 ? z * 0.5 : 0),
    h = rows.length * z * 0.98 + pad * 2,
    mk = () => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(h * dpr);
      const x = c.getContext('2d');
      x.scale(dpr, dpr);
      x.font = `400 ${z}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.lineJoin = 'round';
      return { c, x };
    },
    each = (x: CanvasRenderingContext2D, fn: (s: string) => void, dy = 0) => {
      let q = 0;
      rows.forEach((r, j) =>
        [...r].forEach((s, i) => {
          x.save();
          x.translate(
            pad + (i + 0.5) * step + (j ? z * 0.5 : 0),
            pad + (j + 0.5) * z * 0.98 + (rows.length > 1 ? 0 : (i % 2) * z * 0.07),
          );
          x.rotate([-0.07, 0.05, -0.04, 0.07][q++ % 4]);
          x.translate(0, dy);
          fn(s);
          x.restore();
        }),
      );
    },
    out = mk(),
    rim = mk(),
    x = out.x;
  each(
    x,
    s => {
      x.strokeStyle = x.fillStyle = 'rgba(20,8,40,.55)';
      x.lineWidth = z * 0.2;
      x.strokeText(s, 0, 0);
    },
    z * 0.06,
  );
  each(x, s => {
    x.strokeStyle = PAPER;
    x.lineWidth = z * 0.17;
    x.strokeText(s, 0, 0);
  });
  each(x, s => {
    const l = x.createLinearGradient(0, -z * 0.5, 0, z * 0.5);
    l.addColorStop(0, '#f2453a');
    l.addColorStop(0.55, '#cf1f28');
    l.addColorStop(1, '#96101c');
    x.fillStyle = l;
    x.strokeStyle = l;
    x.lineWidth = z * 0.03;
    x.strokeText(s, 0, 0);
    x.fillText(s, 0, 0);
  });
  // 笔画朝上的那条边：原字减去往下挪一点的自己
  each(rim.x, s => {
    rim.x.fillStyle = rim.x.strokeStyle = '#fff';
    rim.x.lineWidth = z * 0.03;
    rim.x.strokeText(s, 0, 0);
    rim.x.fillText(s, 0, 0);
  });
  rim.x.globalCompositeOperation = 'destination-out';
  each(
    rim.x,
    s => {
      rim.x.lineWidth = z * 0.03;
      rim.x.strokeText(s, 0, 0);
      rim.x.fillText(s, 0, 0);
    },
    z * 0.045,
  );
  x.drawImage(rim.c, 0, 0, w, h);
  rim.c.width = 0;
  return { c: out.c, w, h };
}
