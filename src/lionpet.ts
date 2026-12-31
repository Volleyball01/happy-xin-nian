// 院门口的一对石狮子：玩家站近摸一下，它就活过来帮着打一阵，然后蹲回去。每只每局一次
import { P, E, FX, T } from './state';
import { GOLD } from './gfx';
import { sfx } from './audio';
import { near, note, spark } from './stats';
import { hurt } from './combat';
import { mapAt, mapNow } from './map';

export const LP = {
  dx: 78, // 两只离出生点左右、上方多远
  dy: -150,
  near: 58, // 站多近算在摸
  touch: 1, // 摸几秒
  wake: 0.6,
  sec: 25, // 帮多久
  see: 270, // 只打玩家身边这么远以内的
  leash: 430, // 离玩家太远就蹦回来
  rest: 0.7, // 两招之间歇多久
  walk: 210,
  jump: { t: 0.5, max: 230, r: 68, d: 40, push: 200, stun: 0.5 },
  ram: { t: 0.34, v: 560, r: 26, d: 30, push: 420 },
  tipSec: 5, // 走远后屏幕边上指路，亮几秒
  tipHp: 0.35, // 血低于几成再提醒一次
  tipGap: 60, // 血少的提醒至少隔多久
};
export type Lion = {
  x: number;
  y: number;
  hx: number; // 蹲的位置
  hy: number;
  side: number;
  st: 'sit' | 'help' | 'back' | 'done';
  p: number; // 摸了多久
  t: number;
  cd: number;
  n: number; // 出过几招
  face: number;
  act: '' | 'jump' | 'ram';
  at: number; // 这一招进行了多久
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  land: number; // 上次落地的时间
  hit: Set<number>;
};
export const lpNew = (): Lion[] =>
  [-1, 1].map(side => {
    const [dx, dy] = (P.map && mapNow().lion) || [LP.dx, LP.dy],
      { x, y } = mapAt({ x: side * dx, y: dy });
    return {
      x,
      y,
      hx: x,
      hy: y,
      side,
      st: 'sit',
      p: 0,
      t: 0,
      cd: 0,
      n: 0,
      face: -side,
      act: '',
      at: 0,
      sx: 0,
      sy: 0,
      tx: 0,
      ty: 0,
      land: -9,
      hit: new Set(),
    };
  });
export const lpList = (): Lion[] => P.lions || [];
export function lpWake(l: Lion) {
  l.st = 'help';
  l.t = 0;
  l.cd = LP.wake;
  sfx('level');
  spark(l.x, l.y - 10, 24, ['#cfd8da', GOLD, '#fff'], 240);
  note(`石狮子醒了：帮你打 ${LP.sec} 秒！`, 24);
}
// 挑离它最近的，但只在玩家身边找
function lpPick(l: Lion) {
  let q = null,
    d = 1e18;
  for (const e of E) {
    if (e.hp <= 0 || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > LP.see ** 2) continue;
    const k = (e.x - l.x) ** 2 + (e.y - l.y) ** 2;
    if (k < d) {
      d = k;
      q = e;
    }
  }
  return q;
}
function lpAim(l: Lion, act: 'jump' | 'ram', x: number, y: number) {
  const dx = x - l.x,
    dy = y - l.y,
    m = Math.hypot(dx, dy) || 1,
    far = act === 'ram' ? LP.ram.t * LP.ram.v : Math.min(m, LP.jump.max);
  l.act = act;
  l.at = 0;
  l.sx = l.x;
  l.sy = l.y;
  l.tx = l.x + (dx / m) * far;
  l.ty = l.y + (dy / m) * far;
  l.face = dx < 0 ? -1 : 1;
  l.hit.clear();
}
function lpHit(l: Lion, c: { r: number; d: number; push: number }) {
  near(l.x, l.y, c.r, e => {
    if (l.hit.has(e.id)) return;
    l.hit.add(e.id);
    const a = Math.atan2(e.y - l.y, e.x - l.x);
    hurt(e, c.d, 'lionpet', Math.cos(a) * c.push, Math.sin(a) * c.push);
    if (l.act === 'jump' && !e.boss && !(e.el > 2)) {
      e.flat = T; // 压扁一会儿
      e.stun = Math.max(e.stun, LP.jump.stun);
    }
  });
}
function lpAct(l: Lion, dt: number) {
  const c = l.act === 'ram' ? LP.ram : LP.jump;
  l.at += dt;
  const q = Math.min(1, l.at / c.t);
  l.x = l.sx + (l.tx - l.sx) * q;
  l.y = l.sy + (l.ty - l.sy) * q;
  if (l.act === 'ram') lpHit(l, LP.ram);
  if (q < 1) return;
  if (l.act === 'jump') {
    lpHit(l, LP.jump);
    l.land = T;
    FX.push({ k: 'wave', x: l.x, y: l.y + 18, r: LP.jump.r, t: 0, l: 0.3, c: '#e9f2ee' });
    spark(l.x, l.y + 20, 8, ['#cfd8da', '#8d9aa0'], 150);
    sfx('pop');
  }
  l.act = '';
  l.cd = LP.rest;
}
// 走向某处，到了返回真
function lpWalk(l: Lion, x: number, y: number, v: number, dt: number) {
  const dx = x - l.x,
    dy = y - l.y,
    m = Math.hypot(dx, dy),
    s = Math.min(m, v * dt);
  if (m > 2) {
    l.x += (dx / m) * s;
    l.y += (dy / m) * s;
    if (Math.abs(dx) > 4) l.face = dx < 0 ? -1 : 1;
  }
  return m <= 2;
}
function lpHelp(l: Lion, dt: number) {
  l.t += dt;
  if (l.act) return lpAct(l, dt);
  if (l.t >= LP.sec) {
    l.st = 'back';
    // 说清这只本局不再来；另一只还没摸过就顺带提醒
    const other = lpList().find(o => o !== l && o.st === 'sit');
    note(other ? '石狮子回去歇着了：这局不再来，门口还有一只能摸' : '石狮子回去歇着了：这局不再来', 22);
    return;
  }
  l.cd -= dt;
  const bx = P.x + l.side * 66,
    by = P.y + 10;
  const off = Math.hypot(P.x - l.x, P.y - l.y);
  if (off > 700)
    [l.x, l.y] = [bx, by]; // 早跑出画面了，直接跟上
  else if (off > LP.leash) return lpAim(l, 'jump', bx, by);
  const e = lpPick(l);
  // 扑两下撞一下
  if (e && l.cd <= 0) return lpAim(l, l.n++ % 3 === 2 ? 'ram' : 'jump', e.x, e.y);
  lpWalk(l, e ? e.x : bx, e ? e.y : by, LP.walk, dt);
}
export function lpStep(dt: number) {
  for (const l of (P.lions ||= lpNew()) as Lion[]) {
    if (l.st === 'sit') {
      l.p = Math.hypot(P.x - l.x, P.y - l.y) < LP.near ? l.p + dt : Math.max(0, l.p - dt * 2);
      if (l.p >= LP.touch) lpWake(l);
    } else if (l.st === 'help') lpHelp(l, dt);
    else if (l.st === 'back') {
      // 早跑出画面了就直接回去，不让它穿过整个院子
      if (Math.hypot(l.x - l.hx, l.y - l.hy) > 700) [l.x, l.y] = [l.hx, l.hy];
      if (lpWalk(l, l.hx, l.hy, LP.walk * 1.6, dt)) {
        l.st = 'done';
        l.face = -l.side;
      }
    }
  }
}
