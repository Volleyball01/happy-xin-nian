// 铁花的火星：铁花武器的弹丸、火树枝头迸出来的火星。只管画，不影响玩法。
import { P, T, animT } from './state';
import { TAU, hash } from './util';
import { g } from './gfx';
import { qualNow } from './quality-ui';

// 铁花武器：铁水泼出去，一路洒下密密的铁水珠，往下坠，由白到黄到红，到头再炸开一朵。
// 珠子留在世界里自己飞，位置只为了好看，记在画面这边
type Drop = { x: number; y: number; vx: number; vy: number; t: number; l: number; w: number };
export const IRONP = { max: 900, low: 260, rate: 200, life: 0.42, g: 420, burst: 12 };
let drops: Drop[] = [],
  dropT = 0,
  dropN = 0,
  dropDue = 0,
  popped = new WeakSet<object>();
// 颜色、走到寿命的几成
const DROP_C: [string, number][] = [
  ['#fffbe6', 0.26],
  ['#ffe07a', 0.5],
  ['#ffa62e', 0.76],
  ['#ee5a14', 1],
];
const h01 = (k: number) => hash(dropN, k);
function dropAdd(x: number, y: number, vx: number, vy: number, l: number, w: number) {
  drops.push({ x, y, vx, vy, t: 0, l, w });
}
export const ironDropN = () => drops.length;
export const ironClear = () => (drops = []); // 开剪时收走，免得停在纸上
export function ironSparks(list: any[]) {
  let dt = T - dropT;
  dropT = T;
  // 换局、跳时间就重来
  if (dt < 0 || dt > 0.5) {
    drops = [];
    dt = 0;
  }
  if (!list.length && !drops.length) return;
  const cap = qualNow() >= 2 ? IRONP.low : IRONP.max,
    drag = Math.exp(-3.4 * dt);
  let n = 0;
  for (const q of drops) {
    if ((q.t += dt) >= q.l) continue;
    q.vx *= drag;
    q.vy = q.vy * drag + IRONP.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    drops[n++] = q;
  }
  drops.length = n;
  if (list.length && dt > 0) {
    // 场上铁花多的时候每道少洒一点，总数不超
    dropDue += dt * Math.min(IRONP.rate, cap / (list.length * IRONP.life));
    const each = Math.floor(dropDue);
    dropDue -= each;
    for (const b of list) {
      const z = b.z || 1;
      for (let i = 0; i < each && drops.length < cap; i++) {
        dropN = (dropN + 1) % 99991;
        const back = h01(1) * dt,
          a = h01(2) * TAU,
          v = (30 + 150 * h01(3) ** 2) * z,
          k = 0.25 + 0.6 * h01(4);
        dropAdd(
          b.x - b.vx * back,
          b.y - b.vy * back,
          b.vx * k + Math.cos(a) * v,
          b.vy * k + Math.sin(a) * v - 40,
          IRONP.life * (0.5 + h01(5)),
          (0.9 + 1.7 * h01(6) ** 2) * Math.min(1.3, z),
        );
      }
      // 快到头时炸开一朵
      if (b.t > b.l * 0.8 && !popped.has(b)) {
        popped.add(b);
        const m = Math.round(IRONP.burst * z);
        for (let i = 0; i < m && drops.length < cap; i++) {
          dropN = (dropN + 1) % 99991;
          const a = ((i + h01(7)) / m) * TAU,
            v = (120 + 190 * h01(8)) * z;
          dropAdd(b.x, b.y, Math.cos(a) * v, Math.sin(a) * v - 50, 0.28 + 0.3 * h01(9), 1.2 + 1.2 * h01(10));
        }
      }
    }
  }
  g.lineCap = 'round';
  // 底下一层暗红托着，浅色地面上也看得清
  g.strokeStyle = '#b8320a';
  g.globalAlpha = 0.6;
  for (const big of [0, 1]) {
    g.beginPath();
    for (const q of drops) {
      if (q.w > 1.7 !== !!big) continue;
      g.moveTo(q.x, q.y);
      g.lineTo(q.x - q.vx * 0.046, q.y - q.vy * 0.046);
    }
    g.lineWidth = big ? 4.4 : 2.9;
    g.stroke();
  }
  g.globalAlpha = 1;
  let from = 0;
  for (const [c, to] of DROP_C) {
    g.strokeStyle = c;
    for (const big of [0, 1]) {
      g.beginPath();
      for (const q of drops) {
        const u = q.t / q.l;
        if (u < from || u >= to || q.w > 1.7 !== !!big) continue;
        g.moveTo(q.x, q.y);
        g.lineTo(q.x - q.vx * 0.04, q.y - q.vy * 0.04);
      }
      g.lineWidth = (big ? 2.7 : 1.6) * (1.15 - 0.45 * to);
      g.stroke();
    }
    from = to;
  }
  // 打头的铁水团：又亮又短
  for (const [c, w, k] of [
    ['#e8480e', 6, 0.022],
    ['#ffb23a', 4.2, 0.018],
    ['#fffbe6', 2.6, 0.012],
  ] as [string, number, number][]) {
    g.strokeStyle = c;
    g.beginPath();
    for (const b of list) {
      const f = k * Math.min(1, b.t * 14) * (1 - 0.6 * (b.t / b.l));
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - b.vx * f, b.y - b.vy * f);
    }
    g.lineWidth = w;
    g.stroke();
  }
}

// ---------- 火树枝头的火星 ----------
// 留在世界里不跟着人走，跑起来身后就是一串。位置只为了好看，记在画面这边
type Ember = { x: number; y: number; vx: number; vy: number; t: number; l: number; w: number };
let embers: Ember[] = [],
  emberT = 0,
  emberN = 0,
  emberDue = 0;
const EMBER = { rate: 70, max: 80, g: 300 };
const EMBER_C: [string, number][] = [
  ['#fff6cf', 0.3],
  ['#ffcf5a', 0.6],
  ['#ff8a24', 0.82],
  ['#d9430f', 1],
];
// tips 是枝头位置（相对主角），by 是主角这一帧画在多高
export function treeSparks(tips: number[][], by: number, sz: number, emit: boolean) {
  let dt = animT() - emberT;
  emberT = animT();
  // 换局、跳时间就重来
  if (dt < 0 || dt > 0.5) {
    embers = [];
    dt = 0;
  }
  for (const q of embers) {
    q.t += dt;
    q.vx *= 1 - 1.6 * dt;
    q.vy += EMBER.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
  }
  embers = embers.filter(q => q.t < q.l);
  emberDue = Math.min(4, emberDue + dt * EMBER.rate * (qualNow() >= 2 ? 0.4 : 1));
  while (emberDue >= 1) {
    emberDue--;
    if (!emit || embers.length >= EMBER.max) continue;
    const n = ++emberN % 9973,
      [x, y] = tips[Math.floor(hash(n, 3) * tips.length)],
      // 从枝头朝外、朝上迸，不往脸上掉
      a = Math.atan2(y + 14, x) + (hash(n, 5) - 0.5) * 1.5,
      v = 60 + 130 * hash(n, 7);
    embers.push({
      x: P.x + x * sz,
      y: by + y * sz,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 45,
      t: 0,
      l: 0.35 + 0.4 * hash(n, 11),
      w: 1.3 + 1.5 * hash(n, 13),
    });
  }
  // 由白到黄到红，越来越细，忽明忽暗
  g.lineCap = 'round';
  let from = 0;
  for (const [c, to] of EMBER_C) {
    g.strokeStyle = c;
    g.beginPath();
    for (const q of embers) {
      const u = q.t / q.l;
      if (u < from || u >= to || (u > 0.55 && hash(Math.floor(animT() * 24), q.w * 99) < 0.3)) continue;
      g.moveTo(q.x, q.y);
      g.lineTo(q.x - q.vx * 0.045, q.y - q.vy * 0.045);
    }
    g.lineWidth = 2.9 - 1.6 * to;
    g.stroke();
    from = to;
  }
}
