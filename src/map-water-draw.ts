// 江南水乡的绘制：石板地、河、驳岸、拱桥、粉墙黛瓦、灯船、水花。大件第一次进水乡时画成贴图，之后每帧只贴；河岸每帧几笔粗线。
// 只读 map-water.ts 的状态，不改玩法。
import { W, H, P, T } from './state';
import { calm } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, circ, ell, rect, line, poly, arc, texOf, stamp, sprite, put } from './gfx';
import { SP } from './sprites';
import { skyAt } from './night';
import { qualNow } from './quality-ui';
import { WT } from './map-water-data';
import { wtRiverY, wtCanalX, wtAt, wtRound, wtBridgeH, wtBridgeV, wtWater, wtBoatY, wtSd } from './map-water';
import type { Bridge, Boat } from './map-water';
import { MAPC, footOf } from './map';

const TILE = '#39484f',
  TILE_D = '#27343b',
  TILE_L = '#5d7076',
  LIME = '#ece8db', // 粉墙
  LIME_D = '#c9cbbf',
  WOOD = '#6b3d2a',
  STN = '#b9c2b5', // 驳岸和桥的青石
  STN_D = '#8d9a90',
  STN_L = '#dbe0d2',
  JADE = '#14917a', // 河水
  JADE_D = '#0c5f55',
  JADE_L = '#35b99c';

// ---------- 贴图：第一次用到才画，老地图不花这份钱 ----------
let tex: ReturnType<typeof wtTex>;
const WTX = () => (tex ||= wtTex());
const redLamp = (x: number, y: number, k = 1) => {
  line('#5a3324', 1.4 * k, x, y - 13 * k, x, y - 8 * k);
  ell(x, y, 8 * k, 7.2 * k, '#e2392b');
  ell(x, y, 4 * k, 7.2 * k, '#ff7d43');
  rect(GOLD, x - 4 * k, y - 8.6 * k, 8 * k, 2.4 * k, 1);
  rect(GOLD, x - 4 * k, y + 6.2 * k, 8 * k, 2.4 * k, 1);
  line('#e2392b', 1.6 * k, x, y + 8 * k, x, y + 14 * k);
};
// 一截黛瓦压顶：两头翘起
const cap = (x0: number, x1: number, y: number) => {
  rect(TILE_D, x0 - 5, y - 6, x1 - x0 + 10, 8, 1.5);
  for (let x = x0 - 2; x < x1 + 3; x += 6) circ(x, y + 1.5, 2.2, TILE_L);
  line(TILE_D, 3.4, x0 - 4, y - 5, x0 - 9, y - 11);
  line(TILE_D, 3.4, x1 + 4, y - 5, x1 + 9, y - 11);
};
const lattice = (x: number, y: number, w: number, h: number) => {
  rect(WOOD, x - w / 2 - 2.5, y - h / 2 - 2.5, w + 5, h + 5, 1);
  rect('#f0b45c', x - w / 2, y - h / 2, w, h);
  for (let i = 1; i < 4; i++) line(WOOD, 1.5, x - w / 2 + (w * i) / 4, y - h / 2, x - w / 2 + (w * i) / 4, y + h / 2);
  for (let i = 1; i < 3; i++) line(WOOD, 1.5, x - w / 2, y - h / 2 + (h * i) / 3, x + w / 2, y - h / 2 + (h * i) / 3);
};
const door = (x: number, y: number) => {
  rect('#4a2a20', x - 15, y - 42, 30, 42, 1);
  for (const d of [-1, 1]) {
    rect('#8a4a30', x + (d > 0 ? 1 : -13), y - 40, 12, 40);
    circ(x + d * 3.4, y - 19, 1.6, GOLD);
    // 春联
    rect('#d8342c', x + d * 21 - 3.6, y - 42, 7.2, 34, 0.5);
    for (let i = 0; i < 4; i++)
      line('#3a1416', 1.3, x + d * 21 - 1.8, y - 37 + i * 8, x + d * 21 + 1.8, y - 35 + i * 8);
  }
  rect('#d8342c', x - 15, y - 51, 30, 7, 0.5);
  poly('#d8342c', x, y - 34, x + 7, y - 27, x, y - 20, x - 7, y - 27);
  rect(STN_D, x - 20, y - 2, 40, 5, 1);
};
function wtTex() {
  // 石板地：错缝铺，大小深浅不一，四边接得上
  const FLOOR = texOf(512, 512, 1.25, () => {
    rect('#4c686c', -256, -256, 512, 512);
    const cs = ['#5f7f82', '#5a797d', '#648487', '#56757a', '#61817f'];
    for (let j = 0; j < 8; j++) {
      let x = -256 + (j % 2) * 40;
      const x0 = x;
      for (let i = 0; x < x0 + 512 - 1; i++) {
        let w = 72 + Math.floor(hash(i, j + 3) * 4) * 20;
        if (x + w > x0 + 512 - 60) w = x0 + 512 - x;
        for (const o of [0, -512]) {
          rect(cs[Math.floor(hash(i + 5, j) * 5)], x + o + 1.4, -256 + j * 64 + 1.4, w - 2.8, 61.2, 3);
          line('#71918f', 1.2, x + o + 5, -256 + j * 64 + 3, x + o + w - 6, -256 + j * 64 + 3);
          const h = hash(i + 31, j + 7);
          if (h < 0.3)
            line(
              '#4c686c',
              1.1,
              x + o + w * 0.3,
              -256 + j * 64 + 14,
              x + o + w * 0.42,
              -256 + j * 64 + 28,
              x + o + w * 0.38,
              -256 + j * 64 + 40,
            );
          if (h > 0.76)
            for (let q = 0; q < 4; q++) circ(x + o + 6 + q * 7, -256 + j * 64 + 60, 2.4 + 1.6 * hash(q, i), '#4f8069'); // 缝里的青苔
        }
        x += w;
      }
    }
  });
  // 地正中的小广场：石子拼的一朵莲花
  const PLAZA = texOf(260, 260, 1.5, () => {
    circ(0, 0, 118, '#48646a');
    circ(0, 0, 113, '#7f9c98');
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      circ(Math.cos(a) * 104, Math.sin(a) * 104, 4.2, i % 2 ? '#a9c0b6' : '#5f807f');
    }
    circ(0, 0, 94, '#648487');
    for (const [n, d, w, h, c] of [
      [12, 60, 30, 13, '#8fb0a6'],
      [8, 38, 24, 11, '#b7cdbf'],
    ] as [number, number, number, number, string][])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + (n === 8 ? 0.39 : 0);
        ell(Math.cos(a) * d, Math.sin(a) * d, w, h, c, a);
        line(
          '#5f807f',
          1.6,
          Math.cos(a) * (d - w * 0.6),
          Math.sin(a) * (d - w * 0.6),
          Math.cos(a) * (d + w * 0.7),
          Math.sin(a) * (d + w * 0.7),
        );
      }
    circ(0, 0, 15, '#d9c489');
    for (let i = 0; i < 6; i++) circ(Math.cos(i * 1.047) * 8, Math.sin(i * 1.047) * 8, 2, '#8a7a4c');
  });
  // 一片水纹
  const RIP = texOf(64, 16, 1.5, () => {
    for (const [x, y, w] of [
      [0, -2, 24],
      [6, 3, 13],
    ]) {
      g.strokeStyle = '#a4e6d2';
      g.lineWidth = 1.7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - w, y);
      g.quadraticCurveTo(x - w / 2, y - 4, x, y);
      g.quadraticCurveTo(x + w / 2, y + 4, x + w, y);
      g.stroke();
    }
  });
  const post = (x: number, y: number) => {
    rect(STN_D, x - 5, y - 9, 10, 13, 1);
    rect(STN_L, x - 5, y - 9, 7, 12, 1);
    circ(x, y - 12, 5.4, STN);
    circ(x - 1.4, y - 13.4, 2.6, '#f2f4ea');
  };
  const silk = (x: number, y: number) => {
    line(RED, 3, x - 5, y - 5, x + 5, y - 5);
    line(RED, 2, x + 2, y - 4, x + 5, y + 4);
  };
  // 南北走的桥（跨横河）：正对着看，一级级台阶上去又下来
  const L = WT.bl + 12,
    B = WT.bw;
  const BR_H = texOf(230, 240, 2, () => {
    // 桥身中间鼓出来一点，像拱起来离人更近
    const bow = (y: number) => 9 * Math.cos((clamp(y / L, -1, 1) * Math.PI) / 2);
    for (const d of [-1, 1]) {
      ell(d * (B + 12), 8, 24, 48, 'rgba(6,48,44,.5)'); // 桥影
      // 桥洞的券石，从侧面露出一弯
      ell(d * (B + 11), 4, 12, 40, STN_D);
      ell(d * (B + 13), 6, 9, 30, '#0b3f39');
    }
    const n = 11,
      hs = (2 * L) / n;
    for (let i = 0; i < n; i++) {
      const y = -L + i * hs,
        q = 1 - Math.abs((i + 0.5) / n - 0.5) * 2,
        c = Math.round(150 + 72 * q),
        a = B + 4 + bow(y),
        b = B + 4 + bow(y + hs);
      poly(`rgb(${c},${c + 6},${c - 8})`, -a, y, a, y, b, y + hs, -b, y + hs);
      // 每级一道亮边一道暗边，石板错缝
      line('rgba(244,248,236,.55)', 2, -a + 6, y + 2, a - 6, y + 2);
      line('rgba(52,70,66,.55)', 2, -b + 4, y + hs - 0.5, b - 4, y + hs - 0.5);
      for (let k = -2; k <= 2; k++)
        line('rgba(52,70,66,.3)', 1.2, k * 32 + (i % 2) * 16, y + 3, k * 32 + (i % 2) * 16, y + hs - 2);
    }
    // 桥心石：一朵莲花
    circ(0, 0, 24, '#ccd4c4');
    arc(STN_D, 2, 0, 0, 24, 0, TAU);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ell(Math.cos(a) * 12, Math.sin(a) * 12, 8, 4, '#97a698', a);
    }
    circ(0, 0, 5, '#e4c987');
    // 两边栏板，桥头八字撇开
    for (const d of [-1, 1]) {
      for (const [c, w, o] of [
        [STN_D, 10, 0],
        [STN_L, 5, -1.5],
      ] as [string, number, number][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(d * (B + 16) + o, -L - 9);
        for (let y = -L + 8; y <= L - 8; y += 8) g.lineTo(d * (B + 5 + bow(y)) + o, y);
        g.lineTo(d * (B + 16) + o, L + 9);
        g.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const y = -L - 2 + (i * (2 * L + 10)) / 6;
        post(d * (i === 0 || i === 6 ? B + 14 : B + 5 + bow(y)), y);
      }
      silk(d * (B + 13), 5);
    }
  });
  // 东西走的桥（跨竖河）：侧面看得见桥洞
  const BR_V = texOf(240, 260, 2, () => {
    const hump = (x: number) => -15 * Math.cos((clamp(x / L, -1, 1) * Math.PI) / 2);
    const curve = (y: number) => {
      for (let x = -L; x <= L; x += 6) g.lineTo(x, y + hump(x));
      g.lineTo(L, y + hump(L));
    };
    // 朝南的一面：石墙和半圆桥洞
    g.fillStyle = STN_D;
    g.beginPath();
    curve(B + 6);
    g.lineTo(L, B + 34);
    g.lineTo(-L, B + 34);
    g.fill();
    for (let i = 0; i < 3; i++) line('#75857c', 1.3, -L + 3, B + 14 + i * 8, L - 3, B + 14 + i * 8);
    ell(0, B + 34, 45, 33, '#0b3f39');
    ell(0, B + 42, 45, 25, JADE_D);
    g.strokeStyle = STN_L;
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(0, B + 35, 46, 34, 0, Math.PI, TAU);
    g.stroke();
    for (let i = 1; i < 9; i++) {
      const a = Math.PI + (i / 9) * Math.PI;
      line(STN_D, 1.3, Math.cos(a) * 43, B + 35 + Math.sin(a) * 31, Math.cos(a) * 49, B + 35 + Math.sin(a) * 37);
    }
    // 桥面
    g.fillStyle = STN;
    g.beginPath();
    curve(-B - 4);
    for (let x = L; x >= -L; x -= 6) g.lineTo(x, B + 5 + hump(x));
    g.fill();
    const n = 15;
    for (let i = 0; i < n; i++) {
      const x = -L + (i * 2 * L) / n,
        w = (2 * L) / n - 1.5,
        q = 1 - Math.abs((i + 0.5) / n - 0.5) * 2,
        c = Math.round(168 + 58 * q);
      poly(
        `rgb(${c},${c + 5},${c - 9})`,
        x,
        -B - 2 + hump(x),
        x + w,
        -B - 2 + hump(x + w),
        x + w,
        B + 3 + hump(x + w),
        x,
        B + 3 + hump(x),
      );
    }
    circ(0, -14, 23, '#c3ccbc');
    arc(STN_D, 2, 0, -14, 23, 0, TAU);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ell(Math.cos(a) * 11, -14 + Math.sin(a) * 11, 8, 4, '#97a698', a);
    }
    circ(0, -14, 5, '#e4c987');
    for (const y of [-B - 5, B + 5]) {
      for (const [c, w, o] of [
        [STN_D, 9, 0],
        [STN_L, 4.5, -2],
      ] as [string, number, number][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        curve(y + o);
        g.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const x = -L + (i * 2 * L) / 6;
        post(x, y + hump(x) + 1);
      }
      silk(0, y - 14);
    }
  });
  // 马头墙：正面看的粉墙，三级台阶，黛瓦压顶
  const GABLE = texOf(190, 190, 2, () => {
    ell(0, 74, 84, 9, 'rgba(20,44,44,.4)');
    const st = [
      [-74, 74, 0],
      [-50, 50, -22],
      [-25, 25, -44],
    ];
    for (const [a, b, y] of st) rect(LIME, a, y, b - a, 74 - y);
    rect(LIME_D, -74, 60, 148, 14);
    for (let i = 0; i < 9; i++) ell(-66 + i * 17, 59, 9, 2 + 3 * hash(i, 3), LIME_D); // 墙根受潮的痕
    rect(STN_D, -76, 70, 152, 6, 1);
    cap(-74, -50, 0);
    cap(50, 74, 0);
    cap(-50, -25, -22);
    cap(25, 50, -22);
    cap(-25, 25, -44);
    door(0, 72);
    lattice(-48, 32, 20, 22);
    lattice(48, 32, 20, 22);
    lattice(0, -14, 22, 16);
    for (const d of [-1, 1]) redLamp(d * 33, 12, 0.95);
  });
  // 临水的一排：黛瓦坡顶，两头小马头墙，檐下一串灯笼
  const ROW = texOf(200, 170, 2, () => {
    ell(0, 64, 88, 9, 'rgba(20,44,44,.4)');
    rect(LIME, -76, -6, 152, 70);
    rect(LIME_D, -76, 52, 152, 12);
    rect(STN_D, -78, 60, 156, 6, 1);
    // 瓦面
    poly(TILE, -80, 0, 80, 0, 64, -40, -64, -40);
    for (let i = 0; i <= 20; i++) {
      const q = i / 10 - 1;
      line(i % 2 ? TILE_L : TILE_D, 2.4, q * 63, -39, q * 79, -1);
    }
    line(TILE_D, 4, -80, 1, 80, 1);
    for (let i = 0; i <= 19; i++) circ(-77 + i * 8.1, 3, 2.7, TILE_L);
    line(TILE_D, 7, -60, -41, 60, -41);
    for (let i = -6; i <= 6; i++) line(TILE_L, 1.4, i * 9, -44, i * 9 + 3, -38);
    for (const d of [-1, 1]) {
      rect(LIME, d * 74 - 9, -44, 18, 108);
      rect(LIME_D, d * 74 - 9, 52, 18, 12);
      cap(d * 74 - 9, d * 74 + 9, -44);
    }
    door(0, 62);
    for (const x of [-42, 42]) lattice(x, 34, 30, 24);
    line('#5a3324', 1.5, -58, 9, 58, 9);
    for (const x of [-52, -26, 26, 52]) redLamp(x, 20, 0.8);
  });
  // 垂柳：刚冒芽
  const WILLOW = texOf(170, 190, 2, () => {
    ell(4, 80, 30, 7, 'rgba(20,44,44,.4)');
    g.strokeStyle = '#4d3b2c';
    g.lineCap = 'round';
    for (const [w, p] of [
      [13, [2, 80, -8, 40, 6, 4]],
      [8, [4, 14, 24, -18, 38, -36]],
      [8, [4, 10, -14, -22, -34, -36]],
      [6, [5, 6, 6, -26, 0, -50]],
    ] as [number, number[]][]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
      g.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const q = (i / 45) * 2 - 1,
        x = q * 56,
        y = -52 + 26 * q * q + 14 * hash(i, 2),
        l = 48 + 50 * hash(i, 5),
        o = q * 22 + 6;
      g.strokeStyle = ['#7d9f4e', '#97b862', '#648a48', '#b4cc78'][i & 3];
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x * 0.6, y - 8);
      g.quadraticCurveTo(x + o * 0.6, y - 6, x + o, y + l);
      g.stroke();
      for (let k = 2; k < 6; k++)
        ell(x + o * (0.55 + k * 0.08), y + (l * k) / 5.6, 1.7, 4, ['#a8c66e', '#8fb05a'][k & 1], 0.3);
    }
  });
  // 蜡梅：黄花，老枝
  const LAMEI = texOf(130, 130, 2, () => {
    ell(2, 52, 26, 6, 'rgba(20,44,44,.4)');
    const c = '#4a352a';
    line(c, 8, 0, 52, -5, 28, 6, 4);
    line(c, 5, 6, 6, 26, -16, 34, -40);
    line(c, 5, -4, 26, -28, 4, -34, -22);
    line(c, 4, 6, 6, -4, -22, 2, -46);
    line(c, 3, 26, -16, 46, -20);
    line(c, 3, -28, 4, -48, -2);
    for (let i = 0; i < 40; i++) {
      const b = [
          [34, -40, 26, -16],
          [-34, -22, -28, 4],
          [2, -46, -4, -22],
          [46, -20, 26, -16],
          [-48, -2, -28, 4],
        ][i % 5],
        q = hash(i, 4),
        x = b[0] + (b[2] - b[0]) * q + (hash(i, 8) - 0.5) * 18,
        y = b[1] + (b[3] - b[1]) * q + (hash(i, 12) - 0.5) * 18;
      for (let k = 0; k < 5; k++)
        circ(x + Math.cos(k * 1.257) * 2.8, y + Math.sin(k * 1.257) * 2.8, 2.5, i % 3 ? '#f4cf4a' : '#ffe28a');
      circ(x, y, 1.7, '#a33a2a');
    }
  });
  // 乌篷船，靠在岸边
  const WUPENG = texOf(150, 70, 2, () => {
    ell(0, 20, 64, 9, 'rgba(6,48,44,.5)');
    poly('#2c241f', -66, 0, -50, 18, 48, 18, 68, -3, 50, 7, -48, 8);
    line('#6d4c36', 3, -66, 0, -48, 8, 50, 7, 68, -3);
    g.fillStyle = '#23262a';
    g.beginPath();
    g.moveTo(-32, 9);
    g.bezierCurveTo(-32, -26, 34, -26, 34, 9);
    g.fill();
    for (let i = -2; i <= 2; i++) arc('#4b5257', 1.8, i * 13, 12, 22, -2.05, -1.1);
    poly('#d8342c', 1, -14, 9, -6, 1, 2, -7, -6);
    line('#3a1416', 1.6, -2, -7, 4, -7);
    line('#8a6a48', 3, 40, -14, 70, 18);
    redLamp(-46, -8, 0.7);
  });
  // 灯船：船身描金，中间一朵大莲花灯，前后各挑一盏
  const LBOAT = texOf(130, 110, 2, () => {
    ell(0, 30, 54, 10, 'rgba(6,48,44,.5)');
    poly('#8d2a1e', -58, 4, -42, 28, 42, 28, 60, 2, 44, 13, -42, 14);
    line(GOLD, 3, -58, 4, -42, 14, 44, 13, 60, 2);
    for (let i = -3; i <= 3; i++) circ(i * 12, 21, 2.4, GOLD);
    for (const [x, y] of [
      [-44, 12],
      [46, 11],
    ]) {
      line('#5a3324', 2.6, x, y, x, y - 40);
      redLamp(x, y - 30, 1);
    }
    for (const [d, a, c] of [
      [21, 0.75, '#e2566c'],
      [13, 0.42, '#ff8a92'],
    ] as [number, number, string][])
      for (const s of [-1, 1]) ell(s * d, 2, 9, 19, c, s * a);
    ell(0, -4, 10, 22, '#ffb4a4');
    ell(0, -3, 5.5, 15, '#ffe9a0');
  });
  // 漂在水上的小荷灯
  const LOTUS = texOf(30, 24, 2, () => {
    for (const d of [-1, 1]) {
      ell(d * 6, 2, 6.5, 3.2, '#e2566c', d * -0.4);
      ell(d * 3.4, 0, 5.6, 3.2, '#ff9d94', d * -0.95);
    }
    ell(0, -1, 3, 5.6, '#ffe9a0');
  });
  // 架桥的竹架子
  const FRAME = texOf(190, 190, 1.5, () => {
    for (let i = -3; i <= 3; i++) {
      line('#c9a35c', 4, i * 24, -74, i * 24, 74);
      line('#c9a35c', 4, -80, i * 22, 80, i * 22);
    }
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) circ(i * 24, j * 22, 3, '#7c5a30');
  });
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
  const POLE_LAMP = texOf(34, 74, 2, () => {
    line('#5a3324', 3.4, 0, 34, 0, -28);
    line('#5a3324', 2.4, 0, -28, 0, -30);
    redLamp(0, -14, 1.15);
  });
  return {
    FLOOR,
    PLAZA,
    RIP,
    BR_H,
    BR_V,
    GABLE,
    ROW,
    WILLOW,
    LAMEI,
    WUPENG,
    LBOAT,
    LOTUS,
    FRAME,
    POLE_LAMP,
    WARM: halo('255,150,62'),
    REDH: halo('255,84,46'),
  };
}

// ---------- 摆在岸边和地里的东西：位置按坐标算 ----------
type Prop = { k: 'GABLE' | 'ROW' | 'WILLOW' | 'LAMEI'; x: number; y: number };
const BASE = { GABLE: 74, ROW: 64, WILLOW: 80, LAMEI: 52 }, // 贴图中心到脚底
  HALF = { GABLE: 80, ROW: 84, WILLOW: 40, LAMEI: 34 },
  TALL = { GABLE: 132, ROW: 116, WILLOW: 150, LAMEI: 105 };
const HB = WT.px / 2;
const propMemo = new Map<number, Prop[]>();
// 第 j 条横河的第 k 段（中间是桥）两岸，加上北边那块地里的几样
function propsAt(j: number, k: number): Prop[] {
  const id = (j + 5000) * 10000 + k + 5000;
  let L = propMemo.get(id);
  if (L) return L;
  if (propMemo.size > 300) propMemo.clear();
  L = [];
  const bx = (k + 0.5) * HB,
    h = (n: number) => hash(k * 13 + n, j * 17 + n * 3);
  const put1 = (kd: Prop['k'], x: number, y: number) => {
    // 离竖河太近就不摆
    if (wtWater(x - HALF[kd], y) > 14 && wtWater(x + HALF[kd], y) > 14 && Math.hypot(x, y) > 170)
      L.push({ k: kd, x, y });
  };
  for (const d of [-1, 1]) {
    // 北岸：临水人家，或者柳树、蜡梅
    const q = h(d + 4),
      kd: Prop['k'] = q < 0.34 ? 'GABLE' : q < 0.66 ? 'ROW' : q < 0.86 ? 'WILLOW' : 'LAMEI',
      x = bx + d * (182 + 26 * h(d + 9));
    put1(kd, x, wtRiverY(j, x) - WT.hw - (kd === 'WILLOW' || kd === 'LAMEI' ? 26 : 34));
    // 南岸只种树，往里退，不挡河面
    if (h(d + 14) < 0.55) {
      const x2 = bx + d * (150 + 110 * h(d + 19)),
        t: Prop['k'] = h(d + 24) < 0.55 ? 'LAMEI' : 'WILLOW';
      put1(t, x2, wtRiverY(j, x2) + WT.hw + TALL[t] + 34);
    }
  }
  // 地中间：一两处
  for (let n = 0; n < 3; n++) {
    const q = h(n + 31);
    if (q < 0.78)
      put1(
        q < 0.16 ? 'GABLE' : q < 0.3 ? 'ROW' : q < 0.46 ? 'WILLOW' : 'LAMEI',
        bx + (h(n + 41) - 0.5) * 500,
        (j + 0.5) * WT.py - 300 - n * 240 - 130 * h(n + 51),
      );
  }
  propMemo.set(id, L);
  return L;
}
const eachSeg = (cx: number, cy: number, m: number, fn: (j: number, k: number) => void) => {
  for (let j = Math.floor((cy - m) / WT.py - 0.6); j <= Math.ceil((cy + H + m) / WT.py - 0.4); j++)
    for (let k = Math.floor((cx - m) / HB); k <= Math.floor((cx + W + m) / HB); k++) fn(j, k);
};
const inView = (x: number, y: number, cx: number, cy: number, m: number) =>
  x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;
// 院灯别立在水里、桥上、房子前
export function wtNoLamp(x: number, y: number, w: number) {
  if (wtWater(x - w, y) < 22 || wtWater(x + w, y) < 22 || wtWater(x, y) < 22) return true;
  const b = wtBridgeH(Math.floor(y / WT.py), Math.floor(x / HB));
  if (Math.abs(x - b.x) < WT.bw + w && Math.abs(y - b.y) < 130) return true;
  const { r, i } = wtAt(x, y),
    v = wtBridgeV(r, i);
  if (Math.abs(x - v.x) < 140 + w && Math.abs(y - v.y) < WT.bw + 20) return true;
  const k = Math.floor(x / HB);
  for (let j = Math.floor(y / WT.py) - 1; j <= Math.floor(y / WT.py) + 1; j++)
    for (let q = k - 1; q <= k + 1; q++)
      for (const p of propsAt(j, q))
        if (Math.abs(p.x - x) < HALF[p.k] + w && y > p.y - TALL[p.k] - 10 && y < p.y + 50) return true;
  return false;
}

// ---------- 河 ----------
type Lane = [number, number][];
let hRiv: Lane[] = [],
  vRiv: Lane[] = [];
function lanes(cx: number, cy: number) {
  hRiv = [];
  vRiv = [];
  const m = 80,
    C = 30;
  for (let j = Math.floor((cy - 140) / WT.py - 0.6); j <= Math.ceil((cy + H + 140) / WT.py - 0.4); j++) {
    const L: Lane = [];
    let see = false;
    for (let x = Math.floor((cx - m) / C) * C; x <= cx + W + m + C; x += C) {
      const y = wtRiverY(j, x);
      if (y > cy - 100 && y < cy + H + 100) see = true;
      L.push([x - cx, y - cy]);
    }
    if (see) hRiv.push(L);
  }
  for (let r = Math.floor((cy - 200) / WT.py); r <= Math.ceil((cy + H + 200) / WT.py); r++) {
    const o = r & 1 ? 0.5 : 0;
    for (let i = Math.floor((cx - 160) / WT.px - o - 0.5); i <= Math.ceil((cx + W + 160) / WT.px - o - 0.5); i++) {
      const mid = (i + 0.5 + o) * WT.px;
      if (mid < cx - 170 || mid > cx + W + 170) continue;
      // 两头各接到横河正中
      const at = (j: number) => {
          const guess = wtCanalX(r, i, (j + 0.5) * WT.py);
          return wtRiverY(j, guess);
        },
        y0 = at(r - 1),
        y1 = at(r),
        a = Math.max(y0, cy - 70),
        b = Math.min(y1, cy + H + 70);
      if (b - a < 4) continue;
      const L: Lane = [[wtCanalX(r, i, a) - cx, a - cy]];
      for (let y = Math.ceil((a + 1) / C) * C; y < b; y += C) L.push([wtCanalX(r, i, y) - cx, y - cy]);
      L.push([wtCanalX(r, i, b) - cx, b - cy]);
      vRiv.push(L);
    }
  }
}
const trace = (A: Lane[], dy = 0) => {
  g.beginPath();
  for (const L of A)
    for (let i = 0; i < L.length; i++) i ? g.lineTo(L[i][0], L[i][1] + dy) : g.moveTo(L[i][0], L[i][1] + dy);
};
const ink = (c: string, w: number) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
};
function rivers(cx: number, cy: number) {
  const w = WT.hw * 2;
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  // 岸：外圈一道影子，浅色压顶石，一条条石缝
  for (const A of [vRiv, hRiv]) {
    trace(A);
    ink('#4b605c', w + 40);
    ink(STN_D, w + 34);
    ink(STN, w + 28);
    ink(STN_L, w + 12);
  }
  g.beginPath();
  const C = 34;
  for (const L of hRiv)
    for (let x = Math.ceil((cx - 20) / C) * C; x < cx + W + 20; x += C) {
      const q = (x - cx - L[0][0]) / 30,
        i = clamp(Math.floor(q), 0, L.length - 2),
        y = L[i][1] + (L[i + 1][1] - L[i][1]) * (q - i);
      g.moveTo(x - cx, y - WT.hw - 14);
      g.lineTo(x - cx, y + WT.hw + 14);
    }
  for (const L of vRiv)
    for (let i = 1; i < L.length - 1; i++) {
      g.moveTo(L[i][0] - WT.hw - 14, L[i][1]);
      g.lineTo(L[i][0] + WT.hw + 14, L[i][1]);
    }
  ink('#7f8d83', 1.6);
  // 水：北岸露出一截石墙，水面压低一点，看得出是凹下去的
  trace(hRiv);
  ink('#4d645e', w);
  trace(vRiv);
  ink('#3f5a54', w);
  ink(JADE_D, w - 8);
  ink(JADE, w - 20);
  trace(hRiv, 8);
  ink(JADE_D, w - 16);
  trace(hRiv, 11);
  ink(JADE, w - 30);
  // 竖河口接进来的地方补一笔，免得横河的边线横在河口
  g.beginPath();
  for (const L of vRiv)
    for (const [e, d] of [
      [L[0], 1],
      [L[L.length - 1], -1],
    ] as [number[], number][]) {
      g.moveTo(e[0], e[1] + 6 * d);
      g.lineTo(e[0], e[1] + (WT.hw + 16) * d);
    }
  ink(JADE, w - 20);
  g.globalAlpha = 0.16;
  trace(vRiv);
  ink(JADE_L, 30);
  trace(hRiv, 10);
  ink(JADE_L, 30);
  g.globalAlpha = 1;
}
// 慢慢漂的水纹和小荷灯
function ripples(cx: number, cy: number, t: number) {
  const X = WTX(),
    C = 62;
  for (let j = Math.floor(cy / WT.py - 0.6); j <= Math.ceil((cy + H) / WT.py - 0.4); j++) {
    if (Math.abs((j + 0.5) * WT.py - cy - H / 2) > H / 2 + 120) continue;
    for (let i = Math.floor((cx - t * 9) / C) - 1; i <= (cx + W - t * 9) / C + 1; i++) {
      const x = i * C + t * 9 + 20 * hash(i, j + 2);
      const y = wtRiverY(j, x) + 8 + (hash(i + 3, j) - 0.5) * 52;
      g.globalAlpha = 0.28 + 0.3 * Math.sin(t * 1.1 + i * 2.1);
      if (g.globalAlpha > 0.05) stamp(g, X.RIP, x - cx, y - cy, 0.75 + 0.4 * hash(i, 9));
    }
  }
  for (const L of vRiv)
    for (let i = 1; i < L.length - 1; i += 2) {
      const q = Math.round(L[i][1] + cy);
      g.globalAlpha = 0.28 + 0.3 * Math.sin(t * 1.1 + q);
      if (g.globalAlpha > 0.05)
        stamp(g, X.RIP, L[i][0] + (hash(q, 4) - 0.5) * 44, L[i][1] + Math.sin(t * 0.7 + q) * 4, 0.8);
    }
  g.globalAlpha = 1;
}
const lotusAt = (j: number, k: number, n: number): [number, number] => {
  const x =
      (k + 0.5) * HB + (n ? 1 : -1) * (150 + 120 * hash(k + n * 7, j)) + (calm ? 0 : Math.sin(T * 0.3 + k + n) * 14),
    y = wtRiverY(j, x) + 24 + (calm ? 0 : Math.sin(T * 1.3 + n * 2 + k) * 1.6);
  return [x, y];
};

// 石子路：从每块地正中的小广场通到六座桥，跟着路走就能找到桥
function paths(cx: number, cy: number) {
  const X = WTX();
  g.lineCap = 'round';
  g.beginPath();
  const C: [number, number][] = [];
  for (let r = Math.floor((cy - 100) / WT.py); r <= Math.ceil((cy + H + 100) / WT.py); r++) {
    const o = r & 1 ? 0.5 : 0;
    if (Math.abs(r * WT.py - cy - H / 2) > H / 2 + WT.py / 2 + 60) continue;
    for (let i = Math.floor((cx - WT.px) / WT.px - o - 0.5); i <= Math.ceil((cx + W) / WT.px - o - 0.5); i++) {
      const mx = (i + 1 + o) * WT.px - cx,
        my = r * WT.py - cy;
      if (mx < -WT.px / 2 - 60 || mx > W + WT.px / 2 + 60) continue;
      C.push([mx, my]);
      for (const b of wtRound(r, i)) {
        const x = b.x - cx,
          y = b.y - cy;
        g.moveTo(mx, my);
        if (b.v) g.quadraticCurveTo((mx + x) / 2, my + 40, x, y);
        else g.quadraticCurveTo(x, my + (y - my) * 0.35, x, y);
      }
    }
  }
  g.globalAlpha = 0.5;
  ink('#48646a', 62);
  g.globalAlpha = 0.75;
  ink('#7f9c98', 54);
  g.globalAlpha = 0.5;
  g.setLineDash([3, 11]);
  ink('#a9c0b6', 44);
  g.setLineDash([5, 13]);
  ink('#6a8a88', 26);
  g.setLineDash([]);
  g.globalAlpha = 1;
  for (const [x, y] of C) if (x > -140 && x < W + 140 && y > -140 && y < H + 140) stamp(g, X.PLAZA, x, y);
}

// ---------- 桥 ----------
const eachBridge = (cx: number, cy: number, fn: (b: Bridge, x: number, y: number, off: any) => void) => {
  const go = (b: Bridge) => {
    if (inView(b.x, b.y, cx, cy, 130)) fn(b, b.x - cx, b.y - cy, P.wt.brk.get(b.id));
  };
  eachSeg(cx, cy, 130, (j, k) => go(wtBridgeH(j, k)));
  for (let r = Math.floor((cy - 130) / WT.py); r <= Math.ceil((cy + H + 130) / WT.py); r++)
    for (let i = Math.floor((cx - 130) / WT.px - 1); i <= Math.ceil((cx + W + 130) / WT.px); i++) go(wtBridgeV(r, i));
};
function bridge(b: Bridge, x: number, y: number, off) {
  const X = WTX(),
    t = b.v ? X.BR_V : X.BR_H,
    z = t.c.width / t.w;
  if (!off) {
    stamp(g, t, x, y);
    return;
  }
  // 塌了：两头各剩一截，水里露着碎石
  const keep = b.v ? 64 : 66;
  for (const d of [0, 1])
    if (b.v)
      g.drawImage(
        t.c,
        d * (t.w - keep) * z,
        0,
        keep * z,
        t.h * z,
        x - t.w / 2 + d * (t.w - keep),
        y - t.h / 2,
        keep,
        t.h,
      );
    else
      g.drawImage(
        t.c,
        0,
        d * (t.h - keep) * z,
        t.w * z,
        keep * z,
        x - t.w / 2,
        y - t.h / 2 + d * (t.h - keep),
        t.w,
        keep,
      );
  for (let i = 0; i < 14; i++) {
    const a = (hash(i, b.id % 97) - 0.5) * 2,
      s = (hash(i + 9, b.id % 89) - 0.5) * 2,
      px = x + (b.v ? s * 46 : a * 74),
      py = y + (b.v ? a * 74 : s * 40) + Math.sin(T * 1.6 + i) * 1.5,
      r = 5 + 6 * hash(i, 5);
    ell(px, py + r * 0.5, r * 1.5, r * 0.6, 'rgba(6,48,44,.5)');
    poly(
      i % 3 ? STN : STN_D,
      px - r,
      py + r * 0.3,
      px - r * 0.4,
      py - r * 0.7,
      px + r * 0.8,
      py - r * 0.4,
      px + r,
      py + r * 0.4,
    );
  }
  const left = off.at - T;
  if (left < WT.soon) {
    g.globalAlpha = 0.25 + 0.55 * (1 - left / WT.soon);
    stamp(g, t, x, y);
    g.globalAlpha = 0.9;
    stamp(g, X.FRAME, x, y);
    g.globalAlpha = 1;
  }
}

// ---------- 灯船 ----------
const bob = (b: Boat) => (calm ? 0 : Math.sin(b.t * 2) * 1.8);
function boatDraw(b: Boat, x: number, y: number) {
  const k = b.fuse > 0 && Math.sin(T * 60) > 0 ? 1.06 : 1;
  g.save();
  g.translate(x, y + bob(b) - 12);
  g.rotate((calm ? 0 : Math.sin(b.t * 1.4) * 0.03) + (b.fuse > 0 ? Math.sin(T * 50) * 0.05 : 0));
  g.scale(b.d * k, k);
  stamp(g, WTX().LBOAT, 0, 0);
  g.restore();
}

export function wtGround(cx: number, cy: number) {
  const X = WTX(),
    t = calm ? 0 : performance.now() / 1000,
    lv = qualNow();
  for (let x = Math.floor(cx / 512) * 512; x < cx + W; x += 512)
    for (let y = Math.floor(cy / 512) * 512; y < cy + H; y += 512) g.drawImage(X.FLOOR.c, x - cx, y - cy, 512.5, 512.5);
  // 地上散着些红纸屑，不至于光秃秃
  for (let i = Math.floor(cx / 230); i <= (cx + W) / 230; i++)
    for (let j = Math.floor(cy / 230); j <= (cy + H) / 230; j++) {
      if (hash(i + 2, j + 9) > 0.5) continue;
      const x = (i + 0.2 + 0.6 * hash(j, i)) * 230 - cx,
        y = (j + 0.2 + 0.6 * hash(i, j)) * 230 - cy;
      for (let k = 0; k < 5; k++) {
        g.fillStyle = k % 2 ? '#c9252d' : '#e8655c';
        g.fillRect(x + hash(k, i) * 60 - 30, y + hash(j, k) * 44 - 22, 7, 4);
      }
    }
  lanes(cx, cy);
  paths(cx, cy);
  rivers(cx, cy);
  if (lv < 2) ripples(cx, cy, t);
  eachSeg(cx, cy, 90, (j, k) => {
    for (const n of [0, 1]) {
      const [x, y] = lotusAt(j, k, n);
      if (inView(x, y, cx, cy, 30) && wtWater(x, y) < -12) stamp(g, X.LOTUS, x - cx, y - cy);
    }
    // 靠岸的乌篷船
    if (hash(k + 5, j + 21) < 0.5) {
      const x = (k + 0.5) * HB + (hash(k, j + 8) < 0.5 ? -1 : 1) * 300,
        y = wtRiverY(j, x) + 26;
      if (inView(x, y, cx, cy, 80)) stamp(g, X.WUPENG, x - cx, y - cy + (calm ? 0 : Math.sin(t * 1.3 + k) * 1.4));
    }
  });
  for (const b of P.wt.boats) if (inView(b.x, b.y, cx, cy, 90)) boatDraw(b, b.x - cx, wtBoatY(b) - cy);
  eachBridge(cx, cy, bridge);
  const L: Prop[] = [];
  eachSeg(cx, cy, 200, (j, k) => {
    for (const p of propsAt(j, k)) if (inView(p.x, p.y - 50, cx, cy, 120)) L.push(p);
  });
  // 地里的东西算在南边那条河名下，屏幕在一块地正中时也要画到
  const j1 = Math.ceil((cy + H + 200) / WT.py - 0.4) + 1;
  for (let k = Math.floor((cx - 200) / HB); k <= Math.floor((cx + W + 200) / HB); k++)
    for (const p of propsAt(j1, k)) if (inView(p.x, p.y - 50, cx, cy, 120)) L.push(p);
  L.sort((a, b) => a.y - b.y);
  for (const p of L) stamp(g, X[p.k], p.x - cx, p.y - cy - BASE[p.k]);
}

// ---------- 夜色压下来以后：灯自己发亮，岸线描一道月光 ----------
const lampPosts = (b: Bridge): [number, number][] =>
  b.v
    ? [
        [b.x - WT.bl - 14, b.y - WT.bw - 6],
        [b.x + WT.bl + 14, b.y - WT.bw - 6],
        [b.x - WT.bl - 14, b.y + WT.bw + 12],
        [b.x + WT.bl + 14, b.y + WT.bw + 12],
      ]
    : [
        [b.x - WT.bw - 18, b.y - WT.bl - 6],
        [b.x + WT.bw + 18, b.y - WT.bl - 6],
        [b.x - WT.bw - 18, b.y + WT.bl + 16],
        [b.x + WT.bw + 18, b.y + WT.bl + 16],
      ];
export function wtGlow(cx: number, cy: number) {
  const X = WTX(),
    lv = qualNow(),
    sky = skyAt(T, !!P.dawn, P.sun),
    n = sky.night,
    a = 0.35 + 0.65 * n;
  g.globalCompositeOperation = 'lighter';
  if (lv < 2) {
    // 灯影落在水里，拉成长长一条
    const streak = (x: number, y: number, k: number, al: number) => {
      g.globalAlpha = al;
      g.drawImage(X.REDH.c, x - 13 * k, y - 26 * k, 26 * k, 64 * k);
    };
    eachBridge(cx, cy, (b, x, y, off) => {
      if (off) return;
      const w = calm ? 0 : Math.sin(T * 1.7 + b.x) * 2;
      if (b.v) for (const d of [-1, 1]) streak(x + d * 30 + w, y + WT.bw + 62, 0.9, 0.5 * a);
      else for (const d of [-1, 1]) streak(x + d * (WT.bw + 26) + w, y + 10, 1, 0.6 * a);
    });
    eachSeg(cx, cy, 200, (j, k) => {
      for (const p of propsAt(j, k)) {
        if (p.k !== 'GABLE' && p.k !== 'ROW') continue;
        const x = p.x - cx,
          y = p.y - cy;
        if (!inView(p.x, p.y, cx, cy, 120)) continue;
        g.globalAlpha = 0.5 * n;
        stamp(g, X.WARM, x, y - 34, 1.25);
        if (wtWater(p.x, p.y + 60) < 0) for (const d of [-1, 1]) streak(x + d * 36, y + WT.hw + 26, 0.8, 0.45 * a);
      }
      for (const q of [0, 1]) {
        const [x, y] = lotusAt(j, k, q);
        if (!inView(x, y, cx, cy, 40) || wtWater(x, y) > -12) continue;
        g.globalAlpha = 0.75 * a;
        stamp(g, X.WARM, x - cx, y - cy, 0.55);
      }
    });
  }
  for (const b of P.wt.boats)
    if (inView(b.x, b.y, cx, cy, 120)) {
      const y = wtBoatY(b) - cy - 14;
      g.globalAlpha = (0.6 + 0.12 * Math.sin(T * 3)) * (0.5 + 0.5 * n) + (b.fuse > 0 ? 0.35 : 0);
      stamp(g, X.WARM, b.x - cx, y, b.fuse > 0 ? 2.6 : 1.9);
    }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  // 桥头四盏灯：不管天多黑都看得见桥在哪
  eachBridge(cx, cy, (b, x, y, off) => {
    if (off) return;
    for (const [lx, ly] of lampPosts(b)) stamp(g, X.POLE_LAMP, lx - cx, ly - cy - 26);
    if (lv >= 2) return;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55 * a;
    for (const [lx, ly] of lampPosts(b)) stamp(g, X.REDH, lx - cx, ly - cy - 40, 0.8);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  });
  // 灯船的身子再贴一遍，夜里也鲜亮；压在桥洞下面的不贴
  if (n > 0.1)
    for (const b of P.wt.boats) {
      const d = Math.abs(((((b.x / HB) % 1) + 1) % 1) - 0.5) * HB;
      if (d < WT.bw + 66 || !inView(b.x, b.y, cx, cy, 90)) continue;
      g.globalAlpha = 0.75 * n;
      boatDraw(b, b.x - cx, wtBoatY(b) - cy);
      g.globalAlpha = 1;
    }
}
// 给夜色那一层加光：照亮桥面、灯船四周和房前
export function wtLights(add: (x: number, y: number, r: number, a: number, red?: any) => void) {
  const cx = P.x - W / 2,
    cy = P.y - H / 2;
  eachBridge(cx, cy, (b, _x, _y, off) => {
    if (off) return;
    for (const d of [-1, 1]) add(b.x + (b.v ? d * 60 : 0), b.y + (b.v ? 0 : d * 56), 140, 0.5);
  });
  for (const b of P.wt.boats) add(b.x, b.y, 150, 0.9);
  eachSeg(cx, cy, 150, (j, k) => {
    for (const p of propsAt(j, k)) if (p.k === 'GABLE' || p.k === 'ROW') add(p.x, p.y, 135, 0.7, 1);
  });
}

// 火车和巡游队从水面上过：搭一排木板，底下露着桩子
export function wtRow(y: number, half: number) {
  for (let x = Math.floor((P.x - W / 2 - 80) / 20) * 20; x < P.x + W / 2 + 80; x += 20) {
    if (wtSd(x + 10, y) > 8 && wtSd(x + 10, y - half) > 0 && wtSd(x + 10, y + half) > 0) continue;
    rect('#3f2a1e', x + 6, y + half - 4, 7, 18, 1);
    rect(Math.abs(Math.round(x / 20)) % 2 ? '#a8784c' : '#94673f', x, y - half - 4, 18.5, half * 2 + 8, 2);
    line('#c79a68', 1.4, x + 3, y - half, x + 3, y + half);
  }
}

// ---------- 水花 ----------
export function wtTop() {
  for (const f of P.wt.fx) {
    const q = f.t / f.l,
      x = f.x,
      y = f.y;
    if (f.k === 'splash') {
      const b = f.big,
        r = 14 + 30 * b * q;
      g.globalAlpha = 1 - q;
      for (const k of [1, 0.6]) {
        g.strokeStyle = '#e4fff6';
        g.lineWidth = 3 * (1 - q) + 0.6;
        g.beginPath();
        g.ellipse(x, y, r * k, r * k * 0.42, 0, 0, TAU);
        g.stroke();
      }
      // 水柱和水珠
      const up = Math.sin(Math.min(1, q * 1.5) * Math.PI) * 34 * Math.sqrt(b);
      if (up > 1 && b >= 0.4)
        for (const [d, k] of [
          [-0.5, 0.7],
          [0, 1],
          [0.5, 0.75],
        ])
          ell(x + d * 22 * b, y - (up * k) / 2, 5 * b, (up * k) / 2, k === 1 ? '#f2fffb' : '#a8e8d8', d * 0.5);
      const n = Math.round(5 + 5 * Math.min(1.6, b));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + f.s,
          v = (18 + 26 * hash(i, f.s)) * Math.sqrt(b);
        circ(
          x + Math.cos(a) * v * q * 1.5,
          y + Math.sin(a) * v * q * 0.5 - Math.sin(q * Math.PI) * v * 1.25,
          (3.4 * (1 - q) + 0.5) * Math.min(1.3, 0.6 + b * 0.5),
          i & 1 ? '#c8f7ea' : '#fff',
        );
      }
    } else if (f.k === 'crash') {
      g.globalAlpha = Math.min(1, (1 - q) * 2);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU,
          v = 50 + 90 * hash(i, f.s),
          px = x + Math.cos(a) * v * q,
          py = y + Math.sin(a) * v * q * 0.6 - Math.sin(Math.min(1, q * 1.25) * Math.PI) * 70 * hash(i, 7);
        g.save();
        g.translate(px, py);
        g.rotate(q * 9 * (hash(i, 3) - 0.5));
        rect(i % 3 ? STN_L : STN_D, -7, -5, 14 + 6 * hash(i, 1), 10, 2);
        g.restore();
      }
    } else if (f.k === 'boat') {
      g.globalAlpha = (1 - q) * 0.85;
      g.strokeStyle = '#ffe08a';
      g.lineWidth = 12 * (1 - q) + 1;
      g.beginPath();
      g.ellipse(x, y + 6, WT.boomR * Math.sqrt(q), WT.boomR * 0.62 * Math.sqrt(q), 0, 0, TAU);
      g.stroke();
      // 莲花瓣漫天飞
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU,
          v = 70 + 130 * hash(i, f.s),
          e = 1 - (1 - q) ** 2;
        ell(
          x + Math.cos(a) * v * e,
          y + Math.sin(a) * v * e * 0.6 - Math.sin(q * Math.PI) * 60,
          8,
          4,
          ['#ff9d94', '#ffd75e', '#e2566c'][i % 3],
          a + q * 6,
        );
      }
    }
    g.globalAlpha = 1;
  }
}
// 泡在水里的小怪：只露上半身，边上一圈水纹。返回真表示画过了
export function wetDraw(e, skin, face: number) {
  const f = footOf(e),
    y = e.y + f * 0.5 + Math.sin(e.t * 9) * 2;
  if (e.wet <= MAPC.fallOut) {
    // 一骨碌爬上来
    const q = 1 - e.wet / MAPC.fallOut;
    put(skin, e.x, e.y - Math.sin(q * Math.PI) * 26, e.z, face, 0.2 * Math.sin(q * 9), e.fl > 0);
    return;
  }
  ell(e.x, y + 1, e.r * 1.35, e.r * 0.5, 'rgba(6,48,44,.55)');
  g.save();
  g.beginPath();
  g.rect(e.x - 70, y - 130, 140, 131);
  g.clip();
  put(skin, e.x, e.y - 3 + Math.sin(e.t * 9) * 2, e.z, face, Math.sin(e.t * 12) * 0.22, e.fl > 0);
  g.restore();
  const q = (e.t * 1.6) % 1;
  g.strokeStyle = '#e4fff6';
  for (const [k, a] of [
    [1 + q * 0.6, 1 - q],
    [1, 0.9],
  ]) {
    g.globalAlpha = a * 0.8;
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(e.x, y + 1, e.r * 1.25 * k, e.r * 0.46 * k, 0, 0, TAU);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const a = T * 6 + i * 2.1;
    circ(e.x + Math.cos(a) * e.r * 0.8, e.y - e.r * 0.6 + Math.sin(a) * 4, 3.2, '#ffdf5e');
  }
}

// 练功房和快速体验的小图标：一座石拱桥，桥下一条小船
Object.assign(SP, {
  waterway: sprite(60, 52, () => {
    rect(JADE, -28, 6, 56, 18, 5);
    g.strokeStyle = STN_D;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(0, 18, 21, Math.PI, TAU);
    g.stroke();
    g.strokeStyle = STN_L;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 17, 22, Math.PI, TAU);
    g.stroke();
    poly('#8d2a1e', -12, 12, -7, 20, 7, 20, 12, 12);
    ell(0, 7, 6, 6, '#ff5a36');
    circ(0, 7, 3, '#ffe9a0');
    line('#a4e6d2', 1.6, -24, 21, -15, 21);
    line('#a4e6d2', 1.6, 14, 22, 23, 22);
  }),
});
