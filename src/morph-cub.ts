// 大年兽：cub 的变身招数。跟班吼的时候跟着大吼，走一段路踏一脚。绘制在 morph-cub-draw.ts。
import { P } from './state';
import { near, spark } from './stats';
import { hurt, lvD } from './combat';
import { ac, tone } from './audio';
import { calm } from './dom';
import type { Morph } from './morph';

export const CUBM = {
  roar: { n: 3, r: 290, gap: 0.17, sec: 0.5, d: 115, push: 70, stun: 0.4 }, // 大吼：几层声浪、隔多久推一层
  walk: 260, // 走多远踏一脚
  stomp: { r: 118, d: 115, push: 90, sec: 0.6 },
};
export function cubStart(m: Morph) {
  m.o = { n: P.cub?.n || 0, x: P.x, y: P.y, go: 0, foot: 1, step: [] as any[], roar: null as any };
}
function cubBellow(m: Morph) {
  m.o.roar = { x: P.x, y: P.y, t: 0, hit: Array.from({ length: CUBM.roar.n }, () => new Set()) };
  if (!calm) P.shake = Math.max(P.shake, 0.3);
  if (ac) {
    // 长大了，嗓门也粗了
    tone(150, ac.currentTime, 0.75, 0.13, 'sawtooth', 70);
    tone(95, ac.currentTime + 0.08, 0.8, 0.12, 'triangle', 48);
  }
}
function cubBellowStep(m: Morph, dt: number) {
  const c = CUBM.roar,
    w = m.o.roar;
  w.t += dt;
  for (let i = 0; i < c.n; i++) {
    const q = (w.t - i * c.gap) / c.sec;
    if (q <= 0 || q > 1.1) continue;
    near(w.x, w.y, c.r * Math.min(1, q), e => {
      if (w.hit[i].has(e.id)) return;
      w.hit[i].add(e.id);
      const a = Math.atan2(e.y - w.y, e.x - w.x);
      if (!e.boss && !(e.el > 2)) e.stun = Math.max(e.stun, c.stun);
      hurt(e, c.d * lvD(), 'morph', Math.cos(a) * c.push, Math.sin(a) * c.push, 1);
    });
  }
  if (w.t > c.sec + c.gap * c.n) m.o.roar = null;
}
function cubStomp(m: Morph) {
  const c = CUBM.stomp,
    o = m.o,
    x = P.x + o.foot * 12,
    y = P.y + 26;
  o.step.push({ x, y, t: 0, f: o.foot, a: Math.atan2(P.dy, P.dx) });
  o.foot = -o.foot;
  near(x, y, c.r, e => {
    const a = Math.atan2(e.y - y, e.x - x);
    hurt(e, c.d * lvD(), 'morph', Math.cos(a) * c.push, Math.sin(a) * c.push, 1);
  });
  spark(x, y, 6, ['#d9b8ff', '#ffd35e', '#fff3da'], 170);
  if (ac) tone(92, ac.currentTime, 0.16, 0.09, 'sine', 45);
}
export function cubStepM(m: Morph, dt: number) {
  const o = m.o,
    d = Math.hypot(P.x - o.x, P.y - o.y);
  o.x = P.x;
  o.y = P.y;
  // 被挪走的不算走路
  if (d < 60) o.go += d;
  for (const q of o.step) q.t += dt;
  o.step = o.step.filter(q => q.t < CUBM.stomp.sec);
  if (o.go >= CUBM.walk && P.dash <= 0) {
    o.go = 0;
    cubStomp(m);
  }
  const n = P.cub?.n || 0;
  if (n > o.n) cubBellow(m);
  o.n = n;
  if (o.roar) cubBellowStep(m, dt);
}
export function cubStopM(m: Morph) {
  m.o.step = [];
  m.o.roar = null;
  m.o.go = 0;
  m.o.x = P.x;
  m.o.y = P.y;
  m.o.n = P.cub?.n || 0;
}
export const cubTip = () =>
  `跟班凑齐时年年自己也大吼，推出 ${CUBM.roar.n} 层声浪，小怪会愣 ${CUBM.roar.stun} 秒；平时每走一段路踏一脚，震开脚边的妖怪`;
