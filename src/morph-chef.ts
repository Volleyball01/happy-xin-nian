// 灶神附体：chef 的变身招数。绘制在 morph-chef-draw.ts。
import type { Morph } from './morph';
import { P, E } from './state';
import { near, onScreen, spark } from './stats';
import { boom, hurt, lvD } from './combat';
import { calm } from './dom';

// 落锅和火弧的数值；伤害都乘 lvD()
export const CHF = {
  delay: 0.5, // 影子提示多久后落锅
  fall: 0.2, // 最后这一段从天上掉下来
  after: 0.32, // 落地后锅停留多久
  wokR: 136, // 落锅炸开半径
  wokD: 340, // 落锅基础伤害
  arcSp: 440, // 火弧速度
  arcDist: 260, // 火弧飞多远
  arcR: 30, // 火弧碰到的半径
  arcD: 200, // 火弧基础伤害
};

// 妖怪最扎堆的地方，只看画面里的
function chefTarget() {
  let bx = 0,
    by = 0,
    bn = -1,
    bd = 1e9,
    found = false;
  for (const e of E) {
    if (e.hp <= 0 || !onScreen(e)) continue;
    let n = 0;
    near(e.x, e.y, CHF.wokR, () => n++);
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (n > bn || (n === bn && d < bd)) {
      bn = n;
      bd = d;
      bx = e.x;
      by = e.y;
      found = true;
    }
  }
  // 屏幕上没妖怪就扣在面前，照样让玩家看见
  if (!found) {
    bx = P.x + (P.face || 1) * 84;
    by = P.y + 8;
  }
  return { x: bx, y: by };
}

export function chefStart(m: Morph) {
  const c = P.chef;
  m.o = {
    lastN: c?.n ?? 0,
    lastL: c?.ladle?.n ?? 0,
    woks: [] as any[],
    arcs: [] as any[],
  };
}
export function chefStepM(m: Morph, dt: number) {
  const o = m.o,
    c = P.chef;
  if (!o || !c) return;
  o.woks ??= [];
  o.arcs ??= [];
  // 每出一道菜，记一口锅
  const n = c.n ?? 0;
  if (n > o.lastN) {
    const k = Math.min(n - o.lastN, 3);
    for (let i = 0; i < k; i++) {
      const q = chefTarget();
      o.woks.push({ x: q.x, y: q.y, t: 0, hit: 0 });
    }
  }
  o.lastN = n;
  // 每颠一下勺，多甩一道火弧
  const ln = c.ladle?.n ?? 0;
  if (ln > o.lastL) {
    const a = c.ladle.a || 0,
      k = Math.min(ln - o.lastL, 2);
    for (let i = 0; i < k; i++)
      o.arcs.push({
        x: P.x + Math.cos(a) * 24,
        y: P.y + Math.sin(a) * 24,
        a,
        t: 0,
        life: CHF.arcDist / CHF.arcSp,
        hit: [] as number[],
      });
  }
  o.lastL = ln;
  // 金锅倒计时、落地 boom 一圈
  for (const w of o.woks) {
    w.t += dt;
    if (!w.hit && w.t >= CHF.delay) {
      w.hit = 1;
      boom(w.x, w.y, CHF.wokR, CHF.wokD * lvD(), 'morph');
      spark(w.x, w.y, 14, ['#ffdf5e', '#ff7a2e', '#f0b429'], 300);
      if (!calm) P.shake = Math.max(P.shake, 0.18);
    }
  }
  o.woks = o.woks.filter(w => w.t < CHF.delay + CHF.after);
  // 火弧往前飞，每只妖怪只伤一次
  for (const a of o.arcs) {
    a.t += dt;
    a.x += Math.cos(a.a) * CHF.arcSp * dt;
    a.y += Math.sin(a.a) * CHF.arcSp * dt;
    near(a.x, a.y, CHF.arcR, e => {
      if (e.hp <= 0 || a.hit.includes(e.id)) return;
      a.hit.push(e.id);
      hurt(e, CHF.arcD * lvD(), 'morph', 0, 0, 1);
    });
  }
  o.arcs = o.arcs.filter(a => a.t < a.life);
}
export function chefStopM(m: Morph) {
  const o = m.o,
    c = P?.chef;
  if (!o) return;
  // 场上临时东西清空，计数对上现在的位置，m.o 本身留着
  o.woks = [];
  o.arcs = [];
  if (c) {
    o.lastN = c.n ?? 0;
    o.lastL = c.ladle?.n ?? 0;
  }
}
export const chefTip = () =>
  `每出一道菜，天上落下一口金锅，${CHF.delay} 秒后扣在妖怪最多的地方炸开一圈；每颠一下勺，多甩出一道飞 ${CHF.arcDist} 远的火弧，碰到妖怪伤一次`;
