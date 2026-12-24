// 年夜饭的绘制：圆桌、转盘、菜和飞出去的菜。静态的部分开头画成贴图。只看状态，不改玩法。
import { P, T } from './state';
import { TAU, clamp } from './util';
import { calm } from './dom';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { qualNow } from './quality-ui';
import { FEAST, FEAST_NAME } from './happen4-data';
import { h4Text, h4Arrow } from './happen4-draw';

const dishPlate = (rim = '#2f6f9e') => {
  ell(0, 4, 22, 14, '#e9f2ee');
  arc(rim, 1.6, 0, 1, 17, 0.2, Math.PI - 0.2);
  ell(0, 2, 16, 9, '#f8fbfa');
};
const bowl = (soup: string) => {
  poly('#e9f2ee', -19, -4, 19, -4, 12, 15, -12, 15);
  line('#2f6f9e', 2, -15, 5, 15, 5);
  ell(0, -4, 19, 8, '#cfe0e6');
  ell(0, -4, 15.5, 6, soup);
};
const DISH: Record<string, () => void> = {
  dumpling: () => {
    dishPlate();
    for (const [x, y] of [
      [-8, 1],
      [8, 1],
      [0, -5],
    ]) {
      ell(x, y, 9, 6.5, '#fff3da');
      line('#d9b97e', 1.4, x - 5, y - 3, x, y - 6, x + 5, y - 3);
    }
  },
  laba: () => {
    bowl('#8a4b2a');
    for (const [x, y, c] of [
      [-7, -5, '#d9622b'],
      [0, -3, PAPER],
      [7, -5, '#c9252d'],
      [3, -7, '#ffd75e'],
    ] as [number, number, string][])
      circ(x, y, 2.6, c);
  },
  candy: () => {
    dishPlate(RED);
    line('#b5733f', 2.4, -18, 10, 18, -12);
    for (const [x, y] of [
      [-9, 5],
      [0, -0.5],
      [9, -6],
    ]) {
      circ(x, y, 7, '#d92b2f');
      circ(x - 2, y - 2, 2, '#ff9d94');
    }
  },
  wine: () => {
    ell(-4, 4, 13, 14, '#2f9e8f');
    rect('#2f9e8f', -9, -16, 10, 10, 3);
    rect(RED, -11, -19, 14, 6, 3);
    circ(-4, 4, 7, PAPER);
    h4Text('酒', -4, 4.5, 10, RED, PAPER);
    ell(14, 11, 7, 6, '#e9f2ee');
    ell(14, 8, 7, 2.6, '#ffd75e');
  },
  cake: () => {
    dishPlate();
    for (const [x, y] of [
      [-9, 1],
      [4, -3],
      [8, 5],
    ]) {
      rect('#fff3da', x - 7, y - 6, 14, 10, 3);
      rect('#f0b429', x - 7, y - 6, 14, 3, 1.5);
    }
  },
  pot: () => {
    bowl('#c9252d');
    rect('#b5733f', -4, -18, 8, 14, 2);
    for (const x of [-10, 9]) circ(x, -5, 2.8, '#8cc95f');
  },
  stove: () => {
    dishPlate(RED);
    for (const [x, y] of [
      [-8, 2],
      [3, -3],
      [8, 4],
      [-2, 5],
    ]) {
      rect('#a0432c', x - 6, y - 6, 12, 10, 3);
      rect('#d9793d', x - 6, y - 6, 12, 3, 1.5);
    }
    circ(-12, -3, 3, '#8cc95f');
  },
  chef: () => {
    dishPlate('#f0b429');
    ell(0, 0, 13, 9, '#d9793d');
    for (const [x, y] of [
      [-7, 1],
      [1, -5],
      [7, 2],
    ]) {
      line('#d92b2f', 4, x - 4, y + 2, x + 3, y - 3);
      circ(x + 4, y - 4, 1.8, '#8cc95f');
    }
  },
};
const DISH_SP: Record<string, any> = Object.fromEntries(Object.keys(FEAST_NAME).map(k => [k, sprite(46, 40, DISH[k])]));
SP.feMeat = DISH_SP.stove;
SP.feFish = sprite(50, 36, () => {
  dishPlate(RED);
  ell(-2, 0, 17, 8.5, '#e07a3a');
  poly('#e07a3a', 12, 0, 23, -9, 23, 9);
  circ(-10, -2, 2.4, INK);
  for (const x of [-2, 5]) arc('#ffd75e', 1.5, x, 0, 6, -1, 1);
});
SP.feRice = sprite(46, 36, () => {
  dishPlate();
  ell(0, 0, 14, 10, '#fff3da');
  for (const [x, y, c] of [
    [0, -6, '#c9252d'],
    [-7, -1, '#8cc95f'],
    [7, -1, '#f0b429'],
    [-3, 4, '#c9252d'],
    [5, 4, '#8a4b2a'],
  ] as [number, number, string][])
    circ(x, y, 2.6, c);
});
// 桌子：垂下来的红桌布
const TABLE = texOf(230, 230, 2, () => {
  const R = FEAST.R;
  ell(0, 20, R + 12, R * 0.82, '#06302d66');
  ell(0, 12, R + 4, R * 0.82, '#8f1a22');
  for (let i = 0; i < 20; i++) {
    const a = (i / 19) * Math.PI;
    circ(Math.cos(a) * (R + 2), 12 + Math.sin(a) * R * 0.8, 9, '#8f1a22');
    circ(Math.cos(a) * (R + 2), 17 + Math.sin(a) * R * 0.8, 3, GOLD);
  }
  ell(0, 0, R, R * 0.8, '#c9252d');
  g.strokeStyle = GOLD;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(0, 0, R - 6, R * 0.8 - 6, 0, 0, TAU);
  g.stroke();
});
// 转盘，画成正圆，用的时候压扁
const LAZY = texOf(170, 170, 2, () => {
  const r = FEAST.R * 0.8;
  circ(0, 0, r, '#ffe3ae');
  circ(0, 0, r - 5, '#f7cf86');
  arc(GOLD, 2.5, 0, 0, r - 10, 0, TAU);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line('#e2ac55', 2, Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * (r - 14), Math.sin(a) * (r - 14));
  }
  circ(0, 0, 20, RED);
  h4Text('福', 0, 1, 24, GOLD, RED);
});
SP.feast = sprite(50, 46, () => {
  ell(0, 6, 23, 15, '#8f1a22');
  ell(0, 0, 23, 14, '#c9252d');
  ell(0, -1, 17, 9, '#f7cf86');
  for (const [x, y, c] of [
    [-9, -2, PAPER],
    [0, -6, '#d9793d'],
    [9, -2, '#8cc95f'],
    [0, 3, '#e07a3a'],
  ] as [number, number, string][])
    ell(x, y, 5, 3.5, c);
});

export function feastGround(s) {
  const q = clamp(s.t / FEAST.rise, 0, 1),
    out = s.done ? clamp((s.done + 2 - s.t) * 1.5, 0, 1) : 1,
    // 从地里升起来，落定时弹一下
    pop = calm || q >= 1 ? q : q + Math.sin(q * Math.PI) * 0.18;
  g.save();
  g.translate(s.x, s.y);
  if (q < 1) {
    ell(0, 14, FEAST.R * 1.15, FEAST.R * 0.5 * (0.4 + q), '#06302d88');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      circ(Math.cos(a) * (FEAST.R + 18 * q), 14 + Math.sin(a) * FEAST.R * 0.5, 9 * (1 - q) + 3, '#d9c7a0');
    }
  }
  if (q >= 1 && !s.done) {
    g.globalAlpha = 0.16;
    circ(0, 0, FEAST.R + FEAST.ring * 0.45, '#ffe9a8');
    g.globalAlpha = 1;
    // 地上的转圈箭头
    const rr = FEAST.R + 34;
    for (let i = 0; i < 3; i++) {
      const a = (calm ? 0 : T * 0.9) + (i / 3) * TAU;
      arc(GOLD, 5, 0, 6, rr, a, a + 0.9);
      const x = Math.cos(a + 0.9) * rr,
        y = 6 + Math.sin(a + 0.9) * rr;
      g.save();
      g.translate(x, y);
      g.rotate(a + 0.9 + Math.PI / 2);
      poly(GOLD, -2, -9, 12, 0, -2, 9);
      g.restore();
    }
  }
  g.globalAlpha = out;
  g.translate(0, (1 - q) * 46);
  g.scale(0.3 + 0.7 * pop, 0.3 + 0.7 * pop);
  stamp(g, TABLE, 0, 0);
  g.save();
  g.scale(1, 0.8);
  g.rotate(s.a);
  stamp(g, LAZY, 0, 0);
  g.restore();
  const n = s.dishes.length;
  for (let i = 0; i < n; i++) {
    const a = s.a + (i / n) * TAU,
      r = FEAST.R * 0.57;
    put(DISH_SP[s.dishes[i]], Math.cos(a) * r, Math.sin(a) * r * 0.8 - 3, 0.92);
  }
  g.restore();
  g.globalAlpha = 1;
  // 帮倒忙的小年兽，扒着桌边跟着转
  if (q >= 1 && !s.done)
    for (let i = 0; i < 3; i++) {
      const a = s.a * 0.55 + (i / 3) * TAU,
        hop = calm ? 0 : -Math.abs(Math.sin(T * 9 + i * 2)) * 8,
        x = s.x + Math.cos(a) * (FEAST.R + 10),
        y = s.y + Math.sin(a) * (FEAST.R * 0.8 + 10) + 6;
      ell(x, y + 16, 12, 4, '#06302d66');
      put(SP.nian, x, y + hop, 0.85, Math.cos(a) > 0 ? -1 : 1, calm ? 0 : Math.sin(T * 9 + i) * 0.15);
    }
}
export function feastTop(s) {
  for (const q of s.shots) {
    const fade = clamp((FEAST.life - q.t) * 4, 0, 1);
    if (!qualNow()) {
      g.globalAlpha = fade * 0.45;
      line('#ffd35e', 9, q.x - q.vx * 0.09, q.y - q.vy * 0.09, q.x, q.y);
    }
    g.globalAlpha = fade;
    put(DISH_SP[q.k], q.x, q.y, 0.95, 1, calm ? 0 : q.t * 11);
  }
  g.globalAlpha = 1;
  if (s.done) {
    const k = Math.min(1, (s.t - s.done) * 3);
    h4Text('团团圆圆', s.x, s.y - 40 - k * 30, 30 + k * 16, '#ffe36e', RED);
    return;
  }
  // 两盏灯笼挑着横幅
  const y = s.y - FEAST.R - 52;
  if (s.t > FEAST.rise * 0.6) {
    rect(GOLD, s.x - 72, y - 19, 144, 38, 9);
    rect(RED, s.x - 68, y - 15, 136, 30, 7);
    h4Text('年夜饭', s.x, y + 1, 26, '#ffe36e', RED);
    for (const d of [-1, 1]) {
      const x = s.x + d * 90;
      line(GOLD, 2, x, y - 20, x, y - 12);
      ell(x, y, 13, 14, RED);
      ell(x, y, 6, 14, '#ff7a4a');
      rect(GOLD, x - 8, y - 15, 16, 4, 2);
      rect(GOLD, x - 8, y + 11, 16, 4, 2);
      line(GOLD, 2, x, y + 15, x, y + 24);
    }
    h4Text(Math.abs(s.w) > 2.5 ? '转得好！' : '绕着桌子跑！', s.x, s.y + FEAST.R + 46, 22, '#fff', RED);
    rect(INK, s.x - 47, s.y + FEAST.R + 62, 94, 9, 4);
    rect(GOLD, s.x - 45, s.y + FEAST.R + 64, 90 * clamp(1 - (s.t - FEAST.rise) / FEAST.sec, 0, 1), 5, 2);
  }
}
export const feastScreen = s => !s.done && h4Arrow(s.x, s.y, SP.feast);
