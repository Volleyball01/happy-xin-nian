// 铁花的火星：铁花武器的弹丸、火树枝头迸出来的火星。只管画，不影响玩法。
import { P, T } from './state';
import { TAU, hash } from './util';
import { g } from './gfx';
import { qualNow } from './quality-ui';

const SPARK_C: [string, number, number][] = [
  // 颜色、粗细、尾巴留几成：外层长而暗，芯子短而亮
  ['#d9430f', 1, 1],
  ['#ff9a2a', 0.62, 0.8],
  ['#fff3b8', 0.32, 0.45],
];
// 铁花武器：一道道拖尾的火星，快灭时在头上爆开几根细丝
export function ironSparks(list: any[]) {
  if (!list.length) return;
  g.lineCap = 'round';
  for (const [c, w, k] of SPARK_C) {
    g.strokeStyle = c;
    for (const big of [0, 1]) {
      g.beginPath();
      for (const b of list) {
        const z = b.z || 1;
        if (z > 1.25 !== !!big) continue;
        const f = 0.055 * k * Math.min(1, b.t * 14);
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - b.vx * f, b.y - b.vy * f);
      }
      g.lineWidth = (big ? 8.5 : 6) * w;
      g.stroke();
    }
  }
  if (qualNow() >= 2) return;
  g.strokeStyle = '#ffd873';
  g.lineWidth = 1.7;
  g.beginPath();
  for (const b of list) {
    const u = b.t / b.l,
      s = (b.z || 1) * 11 * Math.max(0, u - 0.35);
    if (s <= 0) continue;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + b.l * 90 + (b.z || 1) * 20,
        r = i % 2 ? 1 : 1.7;
      g.moveTo(b.x + Math.cos(a) * s * 0.5, b.y + Math.sin(a) * s * 0.5);
      g.lineTo(b.x + Math.cos(a) * s * r * 1.5, b.y + Math.sin(a) * s * r * 1.5);
    }
  }
  g.stroke();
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
  let dt = T - emberT;
  emberT = T;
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
      if (u < from || u >= to || (u > 0.55 && hash(Math.floor(T * 24), q.w * 99) < 0.3)) continue;
      g.moveTo(q.x, q.y);
      g.lineTo(q.x - q.vx * 0.045, q.y - q.vy * 0.045);
    }
    g.lineWidth = 2.9 - 1.6 * to;
    g.stroke();
    from = to;
  }
}
