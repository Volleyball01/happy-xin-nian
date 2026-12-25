// 年夜饭：这局吃过几种不同的东西，圆桌就从地里升起来。绕着桌子跑就转桌子，菜朝四面八方甩出去。
// 逻辑在这里，绘制在 feast-draw.ts，数值在 happen4-data.ts。
import { P, E, FX } from './state';
import { TAU, clamp } from './util';
import { RED, GOLD } from './gfx';
import { ac, tone, sfx } from './audio';
import { note, say, spark, pw, onScreen, heal } from './stats';
import { die, hurt, lvD } from './combat';
import { moodAdd, MOOD } from './night';
import { coinPop } from './happen2';
import { mapAt } from './map';
import { runner } from './happen2-data';
import { FEAST, FEAST_NAME } from './happen4-data';

export const dishCount = () => Object.keys(P.dishes || {}).filter(k => k in FEAST_NAME).length;
export function feastStart(s) {
  const eaten = Object.keys(P.dishes || {}).filter(k => k in FEAST_NAME),
    // 不够一桌的用别的菜凑齐
    all = [...eaten, ...Object.keys(FEAST_NAME).filter(k => !eaten.includes(k))].slice(0, 6);
  Object.assign(s, {
    x: P.x,
    y: P.y - FEAST.dist,
    dishes: all,
    a: 0,
    w: FEAST.base,
    turn: 0,
    th: null,
    next: 0,
    shots: [],
    n: 0,
    push: 0,
    pdir: 1,
    kick: 2.5,
    done: 0,
    out: 0,
  });
  mapAt(s, FEAST.R + 6);
  note('年夜饭开席啦！绕着圆桌跑，菜就甩出去', 32);
  sfx('full');
}
function feastFling(s, i: number) {
  const a = s.a + (i / s.dishes.length) * TAU,
    r = FEAST.R * 0.64;
  s.shots.push({
    x: s.x + Math.cos(a) * r,
    y: s.y + Math.sin(a) * r * 0.8,
    vx: Math.cos(a) * FEAST.speed,
    vy: Math.sin(a) * FEAST.speed,
    k: s.dishes[i],
    t: 0,
    hit: new Set(),
  });
  s.out++;
  if (ac && s.out % 2) tone([523, 587, 659, 784, 880][s.out % 5], ac.currentTime, 0.12, 0.04, 'triangle');
}
function feastShots(s, dt: number) {
  for (const q of s.shots) {
    q.t += dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    for (const e of [...E]) {
      if (e.boss || e.hp <= 0 || q.hit.has(e.id) || Math.hypot(e.x - q.x, e.y - q.y) > e.r + 16) continue;
      q.hit.add(e.id);
      hurt(e, runner(e) ? 1 : FEAST.d * lvD(), 'item', q.vx * 0.5, q.vy * 0.5, 1);
    }
  }
  s.shots = s.shots.filter(q => q.t < FEAST.life);
}
// 团圆：一桌子菜的福气
function feastEnd(s) {
  s.done = s.t;
  for (const e of [...E]) {
    if (e.boss || e.hp <= 0 || !onScreen(e)) continue;
    if (runner(e)) hurt(e, 1, 'item', 0, 0, 1);
    else if (e.el > 2) hurt(e, (e.mhp * FEAST.elite) / pw(), 'item', 0, 0, 1);
    else {
      e.hp = 0;
      die(e);
    }
  }
  heal(P.mhp * FEAST.heal);
  coinPop(s.x, s.y, FEAST.coin, 30);
  P.pend += FEAST.pend;
  moodAdd(MOOD.cai * 2);
  note('团团圆圆！年年有今日', 36);
  say('多选一次强化', P.x, P.y - 66, '#ffe08a', 19);
  FX.push({ k: 'wave', x: s.x, y: s.y, r: 700, t: 0, l: 0.9, c: GOLD });
  for (const c of [GOLD, RED, '#fff', '#8cc95f']) spark(s.x, s.y - 20, 22, [c], 460);
  P.shake = 0.6;
  sfx('evo');
}
export function feastStep(s, dt: number) {
  feastShots(s, dt);
  if (s.done) return s.t - s.done > 2;
  if (s.t < FEAST.rise) return false;
  const dx = P.x - s.x,
    dy = P.y - s.y,
    d = Math.hypot(dx, dy),
    th = Math.atan2(dy, dx);
  let turn = 0;
  if (s.th != null && d < FEAST.R + FEAST.ring && d > 20) turn = ((th - s.th + 3 * Math.PI) % TAU) - Math.PI;
  s.th = th;
  // 小年兽来帮倒忙：时不时抢着拨一把，朝哪边都照样甩菜
  s.kick -= dt;
  if (s.kick <= 0) {
    s.kick = 4;
    s.push = 1.2;
    s.pdir = s.r() < 0.5 ? -1 : 1;
    say('我来转！', s.x + s.pdir * FEAST.R, s.y - 40, '#ffd9a0', 18);
  }
  s.push = Math.max(0, s.push - dt);
  const want = clamp(
    FEAST.base + (turn / (dt || 1)) * FEAST.gear + (s.push > 0 ? s.pdir * 2.2 : 0),
    -FEAST.max,
    FEAST.max,
  );
  s.w += (want - s.w) * Math.min(1, dt * 3.5);
  s.a += s.w * dt;
  s.turn += Math.abs(s.w) * dt;
  while (s.turn >= FEAST.step) {
    s.turn -= FEAST.step;
    feastFling(s, s.n % s.dishes.length);
    if (Math.abs(s.w) > 3) feastFling(s, (s.n + 3) % s.dishes.length);
    s.n++;
  }
  if (s.t >= FEAST.rise + FEAST.sec) feastEnd(s);
  return false;
}
