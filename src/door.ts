// 春联贴出来：身边落一道挡妖怪的门框；年兽在场时多一处“空门框”，贴上对联把它定住。
// 这里只有数值和逻辑，绘制在 door-draw.ts。全部不用随机数。
import { godStop } from './gods';
import { W, P, E, BS, T, M } from './state';
import { hash } from './util';
import { RED, GOLD } from './gfx';
import { sfx } from './audio';
import { say, note, near, spark } from './stats';
import { cpPair } from './couplet';
import { nianBosses, fearAdd, FEAR } from './nianfight';
import { zdStop } from './zodiac';
import { mapAt, mapSd, mapStop } from './map';
import { roleStop } from './roles';
import { w2Stop } from './weapons2';

export const DOOR = {
  first: 0.9, // 凑齐一副后多久落下第一道
  n: 5, // 之后：攒够几次触发、又隔了 gap 秒就再落一道
  gap: 25,
  late: 40, // 触发得慢的上联：隔了这么久，只要触发过一次也落
  sec: 5, // 立几秒
  land: 0.18, // 落地要多久，落地后才开始挡
  rx: 125, // 挡住的范围（椭圆半径）
  ry: 80,
  up: 30, // 椭圆中心比门槛高多少
  side: 190, // 落在玩家左右多远
  above: 120,
  below: 240, // 门有两百多高，下边要放远些，别把主角盖住
  push: 700, // 门里的小怪每秒被往外挤多远
  slow: 0.25, // 精英在门里持续减速
  blow: 320, // 散场时推开贴着门的小怪
};
export const SEAL = {
  wait: 2, // 年兽登场（或乱窜完）后几秒冒出空门框
  sec: 3, // 定住几秒
  fear: 15, // 涨多少恐惧（年味的加成照算）
  touch: FEAR.touch,
  dist: 240,
};

export const doorNew = () => ({
  on: null as null | { x: number; y: number; t: number; hit: boolean },
  last: 0, // 上一道什么时候落的
  n0: 0, // 那时春联触发了几次
  join: 0, // 见过第几次凑齐
  want: 0, // 凑齐后的倒计时
  seal: null as null | { x: number; y: number; t: number; st: 'ready' | 'fire' },
  wait: 0,
});

// 跨年演出、倒下、练功房跳时间时收场
export function festClear() {
  zdStop();
  roleStop();
  godStop();
  mapStop();
  w2Stop();
  const d = P.door;
  if (d) {
    d.on = d.seal = null;
    d.want = d.wait = 0;
  }
  if (P.fu) {
    P.fu.zone = null;
    P.fu.flip = 0;
  }
  if (P.yr) {
    P.yr.show = null;
    P.yr.q = [];
  }
}

// 朝妖怪最多的那一侧
function doorSide(): [number, number] {
  const sides: [number, number][] = [
    [P.face || 1, 0],
    [-(P.face || 1), 0],
    [0, -1],
    [0, 1],
  ];
  let best = sides[0],
    top = 0;
  for (const s of sides) {
    let q = 0;
    for (const e of E) {
      if (e.hp <= 0) continue;
      const dx = e.x - P.x,
        dy = e.y - P.y,
        m = Math.hypot(dx, dy) || 1;
      if (m < 460 && (dx * s[0] + dy * s[1]) / m > 0.7) q += 1.2 - m / 460;
    }
    if (q > top) {
      top = q;
      best = s;
    }
  }
  return best;
}
export function doorDrop() {
  const d = P.door,
    [sx, sy] = doorSide(),
    far = Math.min(DOOR.side, W / 2 - DOOR.rx); // 手机屏窄，左右近一点
  d.on = {
    x: P.x + sx * far,
    y: P.y + 30 + sy * (sy < 0 ? DOOR.above : DOOR.below),
    t: 0,
    hit: false,
  };
  mapAt(d.on);
  d.last = T;
  d.n0 = P.cp.n;
  d.want = 0;
  sfx('paper');
}
// 在门的范围里按椭圆算：小于 1 就是在里面
const doorIn = (o, x: number, y: number, pad = 0) =>
  ((x - o.x) / (DOOR.rx + pad)) ** 2 + ((y - (o.y - DOOR.up)) / (DOOR.ry + pad)) ** 2;
function doorBlock(o, dt: number) {
  const cy = o.y - DOOR.up;
  for (const e of E) {
    if (e.hp <= 0 || e.boss) continue;
    const q = doorIn(o, e.x, e.y, e.r * 0.5);
    if (q >= 1) continue;
    if (e.el > 2) {
      e.slow = Math.max(e.slow, DOOR.slow);
      continue;
    }
    // 往外挤，不瞬移
    let dx = e.x - o.x,
      dy = e.y - cy;
    if (!dx && !dy) dy = 1;
    const out = 1 / Math.sqrt(Math.max(q, 0.04)) - 1,
      m = Math.hypot(dx, dy),
      step = Math.min(m * out, DOOR.push * dt);
    e.x += (dx / m) * step;
    e.y += (dy / m) * step;
  }
}
// 敌方子弹飞进门的范围就没了，由 bullets() 在判定命中之前问
export function doorStops(b) {
  const o = P.door.on;
  return !!o && o.t >= DOOR.land && doorIn(o, b.x, b.y, b.r) < 1;
}
function doorBurst(o) {
  for (const [dx, dy] of [
    [-100, -20],
    [100, -20],
    [-100, -90],
    [100, -90],
    [-45, -135],
    [45, -135],
  ])
    spark(o.x + dx, o.y + dy, 9, [RED, RED, '#e8453c', GOLD], 230);
  near(o.x, o.y - DOOR.up, DOOR.rx + 20, e => {
    if (e.boss || e.el > 2) return;
    const a = Math.atan2(e.y - (o.y - DOOR.up), e.x - o.x);
    e.kx += Math.cos(a) * DOOR.blow;
    e.ky += Math.sin(a) * DOOR.blow;
  });
  sfx('paper');
}

// ---------- 空门框 ----------
const sealLeft = () => nianBosses().filter(b => b.sealAt !== (b.layer || 0));
function sealPlace() {
  let best = -1e9,
    x = 0,
    y = 0;
  const gears = P.nian?.g || [];
  for (let i = 0; i < 12; i++) {
    const a = (((i + 0.5) / 12) * 1.2 - 0.1) * Math.PI, // 只放两侧和下边：上边有血条
      px = P.x + Math.cos(a) * Math.min(SEAL.dist, Math.max(170, W / 2 - 80)),
      py = P.y + Math.sin(a) * SEAL.dist * 0.85;
    let q = 40 * hash(i, P.cp.join + T);
    for (const o of gears) if (o.st !== 'wait') q += Math.min(320, Math.hypot(o.x - px, o.y - py));
    if (P.map && mapSd(px, py) < 40) q -= 1500;
    for (const b of BS) q += 0.8 * Math.min(300, Math.hypot(b.x - px, b.y - py));
    if (q > best) {
      best = q;
      x = px;
      y = py;
    }
  }
  P.door.seal = mapAt({ x, y, t: 0, st: 'ready' as const });
  sfx('paper');
}
export function sealFire() {
  const s = P.door.seal;
  s.st = 'fire';
  s.t = 0;
  if (!P.lab) M.seen.sealTip = 1;
  for (const b of sealLeft()) {
    b.sealAt = b.layer || 0;
    if (!(b.flee > 0)) {
      b.stun = Math.max(b.stun || 0, SEAL.sec);
      b.st = 'walk';
      b.cd = Math.max(b.cd, 1.2);
    }
    say(`春联镇住！恐惧 +${Math.round(fearAdd(b, SEAL.fear))}`, b.x, b.y - b.r - 40, '#ffdf5e', 22);
  }
  sfx('cpjoin');
  sfx('gong');
}
function sealStep(d, dt: number) {
  const s = d.seal;
  if (s?.st === 'fire') {
    s.t += dt;
    if (s.t >= SEAL.sec + 0.3) d.seal = null;
    return;
  }
  const can = cpPair() && sealLeft().some(b => !(b.flee > 0));
  if (!can) {
    d.seal = null;
    d.wait = 0;
    return;
  }
  if (!s) {
    if ((d.wait += dt) < SEAL.wait) return;
    d.wait = 0;
    sealPlace();
    note('空门框来了，走过去贴春联', 28);
    return;
  }
  s.t += dt;
  const m = Math.hypot(s.x - P.x, s.y - P.y);
  if (s.t > 0.35 && m < SEAL.touch) sealFire();
  else if (s.t > 2.5 && m > FEAR.lost) sealPlace();
}

// 每帧由 step() 调用
export function doorStep(dt: number) {
  const d = P.door,
    c = P.cp;
  if (d.last > T) d.last = T;
  if (cpPair()) {
    if (c.join !== d.join) {
      d.join = c.join;
      d.want = DOOR.first;
    } else if (d.want > 0) {
      if ((d.want -= dt) <= 0) doorDrop();
    } else if (!d.on) {
      const n = c.n - d.n0,
        since = T - d.last;
      if ((n >= DOOR.n && since >= DOOR.gap) || (n >= 1 && since >= DOOR.late)) doorDrop();
    }
  }
  const o = d.on;
  if (o) {
    o.t += dt;
    if (o.t >= DOOR.land) {
      if (!o.hit) {
        o.hit = true;
        sfx('slap');
        // 头一回见到，说清楚这门是干什么的
        if (!M.seen.doorTip) {
          if (!P.lab) M.seen.doorTip = 1;
          note('春联成对，落下一道门：挡妖怪和子弹，你能穿过去', 24);
        }
        P.shake = Math.max(P.shake, 0.14);
        spark(o.x - 100, o.y, 10, ['#ffe9a8', RED], 190);
        spark(o.x + 100, o.y, 10, ['#ffe9a8', RED], 190);
      }
      doorBlock(o, dt);
    }
    if (o.t >= DOOR.sec) {
      doorBurst(o);
      d.on = null;
    }
  }
  sealStep(d, dt);
}
