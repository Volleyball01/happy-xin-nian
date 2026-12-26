// 彩云仙人：stilts 的变身招数。走过的地方落桃花和祥云，翻滚起落各散一圈花瓣。绘制在 morph-stilts-draw.ts。
import { P } from './state';
import { sfx } from './audio';
import { near, nearest } from './stats';
import { hurt, lvD } from './combat';
import type { Morph } from './morph';

export const STM = {
  gap: 54, // 走这么远落一朵
  max: 12,
  sec: 2.5, // 在地上留几秒
  r: 62,
  d: 50,
  tick: 0.5, // 站在上面每隔多久再疼一下
  slow: 0.6, // 踩到后慢几秒
  roll: { r: 120, d: 70, push: 160, sec: 0.8 },
  fly: { sec: 0.55, far: 460, r: 54, d: 62 }, // 花落时乘风去追一只妖怪
  rib: { n: 9, gap: 13 }, // 飘带：几个跟随点，相隔多远
};

// 飘带跟在肩后：先往身后飘，再按固定间距拉回来
function stiltsRib(m: Morph, dt: number) {
  const k = STM.rib;
  if (!m.o.rib)
    m.o.rib = [-1, 1].map(s =>
      Array.from({ length: k.n }, (_, i) => ({ x: P.x + s * (8 + i * k.gap * 0.8), y: P.y - 12 + i * 4 })),
    );
  m.o.rib.forEach((L, j) => {
    const s = j ? 1 : -1;
    let q = { x: P.x + s * 9, y: P.y - 12 };
    L.forEach((o, i) => {
      o.x += s * 46 * dt;
      o.y += (i < 3 ? -34 : 26) * dt;
      const dx = o.x - q.x,
        dy = o.y - q.y,
        d = Math.hypot(dx, dy) || 1,
        f = d > k.gap ? k.gap / d : 1;
      o.x = q.x + dx * f;
      o.y = q.y + dy * f;
      q = o;
    });
  });
}
function stiltsBurst(m: Morph) {
  const k = STM.roll;
  m.o.ring.push({ x: P.x, y: P.y, t: 0, n: m.o.n++ });
  near(P.x, P.y, k.r, e => {
    const a = Math.atan2(e.y - P.y, e.x - P.x);
    hurt(e, k.d * lvD(), 'morph', Math.cos(a) * k.push, Math.sin(a) * k.push, 1);
  });
  sfx('swish');
}
export function stiltsStart(m: Morph) {
  m.o = { list: [], ring: [], fly: [], rib: null, n: 0, x: P.x, y: P.y, hop: 0 };
  stiltsBurst(m);
}
export function stiltsStep(m: Morph, dt: number) {
  const o = m.o;
  stiltsRib(m, dt);
  if (P.rolls !== m.rolls) {
    m.rolls = P.rolls;
    o.hop = 1;
    stiltsBurst(m);
  } else if (o.hop && P.dash <= 0) {
    o.hop = 0;
    stiltsBurst(m);
  }
  if (Math.hypot(P.x - o.x, P.y - o.y) >= STM.gap) {
    o.x = P.x;
    o.y = P.y;
    o.list.push({ x: P.x, y: P.y + 26, t: 0, n: o.n++, next: 0 });
    if (o.list.length > STM.max) o.list.shift();
  }
  for (const c of o.list) {
    c.t += dt;
    const bite = c.t >= c.next;
    if (bite) c.next += STM.tick;
    near(c.x, c.y, STM.r, e => {
      if (!e.boss) e.slow = Math.max(e.slow || 0, STM.slow);
      if (!bite) return;
      c.bump = c.t;
      hurt(e, STM.d * lvD(), 'morph', 0, 0, 1);
    });
  }
  o.list = o.list.filter(c => {
    if (c.t < STM.sec) return true;
    const e = nearest(c.x, c.y, STM.fly.far);
    if (e) o.fly.push({ x: c.x, y: c.y, e, tx: e.x, ty: e.y, t: 0, n: c.n });
    return false;
  });
  o.fly = o.fly.filter(f => {
    f.t += dt;
    if (f.e.hp > 0) {
      f.tx = f.e.x;
      f.ty = f.e.y;
    }
    if (f.t < STM.fly.sec) return true;
    near(f.tx, f.ty, STM.fly.r, e => hurt(e, STM.fly.d * lvD(), 'morph', 0, 0, 1));
    return false;
  });
  for (const c of o.ring) c.t += dt;
  o.ring = o.ring.filter(c => c.t < STM.roll.sec);
}
export function stiltsStop(m: Morph) {
  Object.assign(m.o, { list: [], ring: [], fly: [], rib: null, x: P.x, y: P.y, hop: 0 });
}
export const stiltsTip = () =>
  `走过的地方落下桃花和祥云，留 ${STM.sec} 秒，妖怪踩上去会受伤、变慢，花谢时花瓣还会去追附近的妖怪；翻滚时乘云一跃，起点和落点各散开一圈花瓣伤妖怪`;
