// 火树银花：smith 的变身招数。隔几秒扬一勺铁水，在头顶炸开，落成一把铁花伞。绘制在 morph-smith-draw.ts。
import { P, E, W, H } from './state';
import { TAU } from './util';
import { sfx } from './audio';
import { near, onScreen } from './stats';
import { hurt, lvD } from './combat';
import type { Morph } from './morph';

export const SMM = {
  cd: 5,
  n: 7, // 几个落点
  up: 0.42, // 铁水扬到头顶要多久
  high: 155, // 在主角上方多高炸开
  land: 0.62, // 炸开后第一滴多久落地
  each: 0.11, // 后面每滴隔多久
  r: 85,
  d: 140,
  push: 110,
  far: 330, // 落点最远离主角多远
  sec: 3.2, // 整场铁花多久散尽
};

// 每个方向挑最近的一只，空着的方向补给还没人管的，再没有就落在空地上，凑满一把伞
function smithAim() {
  const n = SMM.n,
    fx = Math.min(SMM.far, W / 2 - 30),
    fy = Math.min(SMM.far, H / 2 - 40),
    L = E.filter(e => e.hp > 0 && onScreen(e) && Math.abs(e.x - P.x) < fx && Math.abs(e.y - P.y) < fy)
      .map(e => ({ e, d: Math.hypot(e.x - P.x, e.y - P.y), a: Math.atan2(e.y - P.y, e.x - P.x) }))
      .sort((a, b) => a.d - b.d || a.e.id - b.e.id);
  if (!L.length) return null;
  const out: any[] = Array(n).fill(null),
    free = q => out.every(o => !o || Math.hypot(o.x - q.e.x, o.y - q.e.y) > SMM.r * 0.9),
    set = (i, q) => (out[i] = { x: q.e.x, y: q.e.y });
  for (const q of L) {
    const i = Math.floor(((q.a + TAU) / TAU) * n) % n;
    if (!out[i] && free(q)) set(i, q);
  }
  for (const q of L) {
    const i = out.indexOf(null);
    if (i < 0) break;
    if (free(q)) set(i, q);
  }
  return out.map((o, i) => {
    const a = ((i + 0.5) / n) * TAU,
      r = i % 2 ? 0.72 : 0.5;
    return o || { x: P.x + Math.cos(a) * fx * r, y: P.y + Math.sin(a) * fy * r };
  });
}
export function smithStart(m: Morph) {
  m.o = { cd: 0.9, show: [], n: 0 };
}
export function smithStep(m: Morph, dt: number) {
  const o = m.o;
  o.cd -= dt;
  if (o.cd <= 0) {
    const p = smithAim();
    if (p) {
      o.cd = SMM.cd;
      o.show.push({ x: P.x, y: P.y, t: -SMM.up, p, i: 0, n: o.n++, f: P.face || 1 });
      sfx('whistle');
    } else o.cd = 0.3; // 没妖怪就先端着
  }
  for (const s of o.show) {
    const was = s.t;
    s.t += dt;
    if (was < 0 && s.t >= 0) sfx('pop');
    while (s.i < s.p.length && s.t >= SMM.land + s.i * SMM.each) {
      const q = s.p[s.i++];
      near(q.x, q.y, SMM.r, e => {
        const a = Math.atan2(e.y - q.y, e.x - q.x);
        hurt(e, SMM.d * lvD(), 'morph', Math.cos(a) * SMM.push, Math.sin(a) * SMM.push, 1);
      });
      sfx('boom');
    }
  }
  o.show = o.show.filter(s => s.t < SMM.sec);
}
export function smithStop(m: Morph) {
  m.o.show = [];
  m.o.cd = 0.9;
}
export const smithTip = () =>
  `每 ${SMM.cd} 秒扬一勺铁水，在头顶炸成漫天铁花，分 ${SMM.n} 处落在附近的妖怪堆里，落地炸伤一片`;
