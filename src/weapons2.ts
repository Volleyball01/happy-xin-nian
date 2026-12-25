// 糖葫芦串、一挂鞭、窜天猴、雷符电网、院里的鞭炮串和第二批连携。数值在 data-gear.ts，绘制在 weapons2-draw.ts。
// 院里鞭炮串的摆法按序号用 hash 算，不动对局的随机序列。
import { W, H, P, E, B, BS, FX, ZN, T } from './state';
import { R, hash, TAU } from './util';
import { TYPE } from './data-world';
import { WP, SKEWER, FUSE, MONKEY, NET, FCS, SYN2 } from './data-gear';
import { sfx } from './audio';
import { u, sk, syn, area, near, nearest, onScreen, spark } from './stats';
import { hurt, boom, lvD } from './combat';
import { qualNow } from './quality-ui';
import { mapAt } from './map';

// ---------- 糖葫芦串 ----------
export function skewerFire(O, L: number, ev: number) {
  const w = WP.skewer,
    n = (ev ? SKEWER.n : w.num[L]) + u('multi'),
    e = nearest(O.x, O.y),
    a0 = e ? Math.atan2(e.y - O.y, e.x - O.x) : Math.atan2(P.dy, P.dx);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i - (n - 1) / 2) * SKEWER.fan;
    B.push({
      k: 'skewer',
      x: O.x,
      y: O.y,
      vx: Math.cos(a) * SKEWER.sp,
      vy: Math.sin(a) * SKEWER.sp,
      r: (ev ? SKEWER.hitR * 1.4 : SKEWER.hitR) * area(),
      d: (ev ? SKEWER.dmg : w.dmg[L]) * O.m,
      br: (ev ? SKEWER.r : w.r[L]) * area(),
      cap: ev ? SKEWER.cap : w.cap[L],
      ev,
      lead: i === 0, // 连携每一轮只触发一次
      t: 0,
      l: (ev ? SKEWER.evoLife : SKEWER.life) * area(),
      rot: a,
      list: [],
      hit: new Set(),
    });
  }
  sfx('swish');
}
// 能串起来的只有普通小怪：精英、Boss 和事件里的角色串不动
const skewerable = e => !e.boss && !(e.el > 2) && !e.held && !!TYPE[e.k];
function skewerStep(b, dt: number) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  near(b.x, b.y, b.r, e => {
    if (b.hit.has(e.id)) return;
    b.hit.add(e.id);
    if (skewerable(e) && b.list.length < b.cap && !(e.skw > T - 0.1)) {
      b.list.push(e);
      e.skw = T;
      e.kx = e.ky = 0;
    } else hurt(e, b.d, 'skewer', b.vx * 0.2, b.vy * 0.2);
  });
  const c = Math.cos(b.rot),
    s = Math.sin(b.rot);
  b.list = b.list.filter(e => e.hp > 0 && E.includes(e));
  b.list.forEach((e, i) => {
    const back = 8 + i * Math.min(SKEWER.gap, SKEWER.len / b.list.length);
    e.x += (b.x - c * back - e.x) * Math.min(1, dt * 22);
    e.y += (b.y - s * back - e.y) * Math.min(1, dt * 22);
    e.skw = T;
  });
  if (b.t >= b.l) skewerFling(b);
}
// 到头一起甩爆
function skewerFling(b) {
  b.dead = true;
  const c = Math.cos(b.rot),
    s = Math.sin(b.rot);
  b.list.forEach((e, i) => {
    e.skw = 0;
    const a = b.rot + (i % 2 ? 1.5 : -1.5) + (i - b.list.length / 2) * 0.12;
    hurt(e, b.d, 'skewer', Math.cos(a) * SKEWER.fling, Math.sin(a) * SKEWER.fling);
  });
  // 甩爆只炸签子前半段那一团
  boom(b.x - c * 24, b.y - s * 24, b.br, b.d * SKEWER.burst, 'skewer');
  if (b.lead && syn(SYN2.candyBang))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + b.rot;
      B.push(cracker(b.x, b.y, a, b.d * 0.5, 0.45));
    }
  if (b.lead && syn(SYN2.candyFire)) boom(b.x + c * 20, b.y + s * 20, b.br * 1.3, b.d * 1.2, 'firework', true);
}
const cracker = (x, y, q, d, l) => ({
  k: 'cracker',
  x,
  y,
  vx: Math.cos(q) * 420,
  vy: Math.sin(q) * 420,
  r: 9,
  d,
  pc: 1,
  t: 0,
  l,
  rot: q + Math.PI / 2,
  hit: new Set(),
});
const ironDot = (x, y, q, v, d, l) => ({
  k: 'iron',
  x,
  y,
  vx: Math.cos(q) * v,
  vy: Math.sin(q) * v,
  r: 9,
  d,
  pc: 2,
  t: 0,
  l,
  rot: 0,
  z: 1.3,
  hit: new Set(),
});

// ---------- 窜天猴（烟花的第二种进化） ----------
// 先找最近的精英或 Boss，没有就追血最多的那只
export function monkeyTarget(x: number, y: number) {
  let best = null,
    d = 1e18;
  for (const e of [...E, ...BS]) {
    if (e.hp <= 0 || !(e.boss || e.el > 2) || !onScreen(e)) continue;
    const q = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (q < d) {
      d = q;
      best = e;
    }
  }
  if (best) return best;
  let hp = 0;
  for (const e of E)
    if (e.hp > hp && onScreen(e)) {
      hp = e.hp;
      best = e;
    }
  return best;
}
export function monkeyFire(O) {
  if (!monkeyTarget(O.x, O.y)) return false;
  const n = MONKEY.n + u('multi'),
    f = (P.mkN = (P.mkN || 0) + 1);
  for (let i = 0; i < n; i++)
    B.push({
      k: 'monkey',
      x: O.x,
      y: O.y - 6,
      vx: (i - (n - 1) / 2) * 90 + (hash(f, i + 11) - 0.5) * 40,
      lead: i === 0,
      vy: -MONKEY.up,
      d: MONKEY.dmg * O.m,
      br: MONKEY.r * area(),
      t: -i * 0.09,
      l: MONKEY.life,
      rot: 0,
      e: null,
    });
  sfx('whistle');
  return true;
}
function monkeyStep(b, dt: number) {
  if (b.t < 0) return;
  if (b.t < MONKEY.rise) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 700 * dt;
  } else {
    if (!b.e || b.e.hp <= 0 || !(b.e.boss ? BS : E).includes(b.e)) b.e = monkeyTarget(b.x, b.y);
    if (b.e) {
      const dx = b.e.x - b.x,
        dy = b.e.y - b.y,
        m = Math.hypot(dx, dy) || 1,
        v = MONKEY.sp * dt;
      b.vx = (dx / m) * MONKEY.sp;
      b.vy = (dy / m) * MONKEY.sp;
      if (m <= v + b.e.r) {
        monkeyBoom(b, b.e.x, b.e.y, true);
        return;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  b.rot = Math.atan2(b.vy, b.vx) + Math.PI / 2;
  if (qualNow() < 1 && (b.tr = (b.tr || 0) + dt) > 0.05) {
    b.tr = 0;
    spark(b.x, b.y, 1, ['#ffd75e', '#ff8a2e'], 50);
  }
  if (b.t > b.l) monkeyBoom(b, b.x, b.y);
}
// “火海”连携：每轮头一支炸完留一片火
const monkeyBoom = (b, x: number, y: number, big = false) => {
  b.dead = true;
  boom(x, y, b.br, b.d, 'firework', big);
  if (b.lead && syn(1) && ZN.length < 60)
    ZN.push({ k: 'fire', x, y, r: b.br * 0.75, t: 0, l: 3, d: b.d * 0.22, src: 'firework', tk: 0 });
};
// 由 bullets() 调用：这两种自己走
export function w2Bullet(b, dt: number) {
  if (b.k === 'skewer') skewerStep(b, dt);
  else if (b.k === 'monkey') monkeyStep(b, dt);
  else return false;
  return true;
}

// ---------- 一挂鞭（爆竹的第二种进化） ----------
// 跑过的路铺成引线，过几秒从起点一路炸到脚下
export function fuseStep(dt: number, O) {
  const f = O.fuse || (O.fuse = { p: [], t: 0, lit: false, c: 0 }),
    last = f.p.at(-1) || f.from;
  if (!last) f.from = [O.x, O.y];
  else if (Math.hypot(O.x - last[0], O.y - last[1]) >= FUSE.gap && f.p.length < FUSE.max) f.p.push([O.x, O.y]);
  if (!f.p.length) return;
  f.t += dt;
  if (!f.lit) {
    if (f.t < FUSE.delay) return;
    f.lit = true;
    f.c = 0;
    sfx('paper');
  }
  f.c += dt * FUSE.rate;
  while (f.c >= 1 && f.p.length) {
    f.c--;
    const [x, y] = f.p.shift(),
      end = !f.p.length;
    fusePop(x, y, end ? FUSE.r * FUSE.endR : FUSE.r, (end ? FUSE.endD : 1) * FUSE.dmg * O.m);
    if (end) {
      f.from = [x, y];
      f.t = 0;
      f.lit = false;
    }
  }
}
function fusePop(x: number, y: number, r: number, d: number) {
  r *= area();
  FX.push({ k: 'boom', x, y, r, t: 0, l: 0.3, c: '#c9252d' });
  near(x, y, r, e => {
    const a = Math.atan2(e.y - y, e.x - x);
    hurt(e, d, 'cracker', Math.cos(a) * 90, Math.sin(a) * 90);
  });
  fcBoom(x, y, r);
  if (qualNow() < 1) spark(x, y, 3, ['#c9252d', '#ffd75e'], 160);
  sfx('pop');
}

// ---------- 雷符电网 ----------
// 有“连锁”身手时，一轮雷的落点之间短暂连成网
export function netAdd(pts: number[][], d: number) {
  const L = sk('chain');
  if (!L || pts.length < 2) return;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
    cy = pts.reduce((a, p) => a + p[1], 0) / pts.length,
    p = pts.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  if (p.length > 2) p.push(p[0]);
  const nets = P.nets || (P.nets = []);
  if (nets.length >= NET.max) nets.shift();
  nets.push({ p, t: 0, l: NET.life[L - 1], d: d * NET.dmg[L - 1], tk: 0 });
}
const segD2 = (x, y, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return (x - a[0] - dx * k) ** 2 + (y - a[1] - dy * k) ** 2;
};
function netStep(dt: number) {
  if (!P.nets?.length) return;
  for (const n of P.nets) {
    n.t += dt;
    if ((n.tk -= dt) > 0) continue;
    n.tk = NET.tick;
    const done = new Set();
    for (let i = 1; i < n.p.length; i++) {
      const a = n.p[i - 1],
        b = n.p[i],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > NET.span) continue;
      near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len / 2 + NET.w, e => {
        if (done.has(e) || segD2(e.x, e.y, a, b) > (NET.w + e.r) ** 2) return;
        done.add(e);
        hurt(e, n.d, 'thunder', 0, 0, 1);
      });
    }
  }
  P.nets = P.nets.filter(n => n.t < n.l);
}

// ---------- 院里的鞭炮串和身上挂串的小怪 ----------
const FIRE_SRC = { cracker: 1, firework: 1, ironI: 1, lantern: 1 };
export const fcList = (): any[] => P.fcs || (P.fcs = []);
export function fcIgnite(s) {
  if (s.lit) return;
  s.lit = 1;
  s.t = 0;
  s.n = 0;
}
// 挂串的小怪挨了火：串从它身上掉下来点着
export function fcHit(e, src: string) {
  if (!FIRE_SRC[src]) return;
  e.fc = 0;
  const s = { x: e.x, y: e.y, a: hash(e.id, 3) * TAU, lit: 0 };
  fcList().push(s);
  fcIgnite(s);
}
// 爆炸碰到就点着
export function fcBoom(x: number, y: number, r: number) {
  if (!P.fcs) return;
  for (const s of P.fcs) if (!s.lit && (s.x - x) ** 2 + (s.y - y) ** 2 < (r + 14) ** 2) fcIgnite(s);
}
function fcPop(s) {
  const c = Math.cos(s.a),
    q = Math.sin(s.a),
    i = s.n - (FCS.pops - 1) / 2,
    x = s.x + c * i * 9,
    y = s.y + q * i * 9;
  FX.push({ k: 'boom', x, y, r: FCS.r, t: 0, l: 0.26, c: '#e8453c' });
  near(x, y, FCS.r, e => {
    const a = Math.atan2(e.y - y, e.x - x);
    hurt(e, FCS.dmg * lvD() * (e.boss ? FCS.boss : 1), 'string', Math.cos(a) * 30, Math.sin(a) * 30, 1);
  });
  for (const o of P.fcs) if (!o.lit && (o.x - x) ** 2 + (o.y - y) ** 2 < FCS.link ** 2) fcIgnite(o);
  if (qualNow() < 1) spark(x, y, 3, ['#c9252d', '#ffd75e'], 170);
  sfx('pop');
}
// 每隔一阵在玩家附近挂出一小簇，数量和小怪身上的串都有上限
function fcSpawn(dt: number) {
  if (T < FCS.first || P.labNoSpawn || BS.some(b => b.fin)) return;
  const list = fcList();
  if (T >= (P.fcAt || FCS.first)) {
    P.fcAt = T + FCS.every;
    const n = (P.fcN = (P.fcN || 0) + 1),
      a = hash(n, 1) * TAU,
      far = Math.min(W, H) * (0.24 + 0.16 * hash(n, 2)),
      cx = P.x + Math.cos(a) * far,
      cy = P.y + Math.sin(a) * far,
      m = 2 + ((hash(n, 4) * 2) | 0);
    for (let i = 0; i < m && list.filter(s => !s.lit).length < FCS.max; i++) {
      const q = a + 1.6 + (hash(n, 5 + i) - 0.5);
      list.push(
        mapAt({
          x: cx + Math.cos(q) * (i - (m - 1) / 2) * 62,
          y: cy + Math.sin(q) * (i - (m - 1) / 2) * 62,
          a: (hash(n, 9 + i) - 0.5) * 1.2,
          lit: 0,
        }),
      );
    }
  }
  if (T >= (P.fcC || FCS.first)) {
    P.fcC = T + FCS.carrierEvery;
    if (E.filter(e => e.fc).length >= FCS.carriers) return;
    const c = E.filter(e => skewerable(e) && !e.fc && onScreen(e));
    if (c.length) c[(hash((P.fcM = (P.fcM || 0) + 1), 11) * c.length) | 0].fc = 1;
  }
}
function fcStep(dt: number) {
  fcSpawn(dt);
  if (!P.fcs?.length) return;
  for (const s of P.fcs) {
    if (!s.lit) {
      const hit = (x, y, r) => (s.x - x) ** 2 + (s.y - y) ** 2 < r * r;
      if (
        B.some(b => (b.k === 'cracker' || b.k === 'iron') && hit(b.x, b.y, 22)) ||
        P.lan?.some(l => hit(l[0], l[1], 26)) ||
        ZN.some(z => z.k === 'fire' && hit(z.x, z.y, z.r))
      )
        fcIgnite(s);
      continue;
    }
    s.t += dt;
    while (s.n < FCS.pops && s.t >= FCS.delay + s.n * FCS.gap) {
      fcPop(s);
      s.n++;
    }
    if (s.n >= FCS.pops) s.done = 1;
  }
  // 跑远了的就收掉
  const lim = Math.max(W, H) * 1.2;
  P.fcs = P.fcs.filter(s => !s.done && Math.hypot(s.x - P.x, s.y - P.y) < lim);
}

// ---------- 第二批连携 ----------
// 红灯笼转出来的几样：溅铁花、点毒烟、放爆竹
export function synLantern(dt: number, O, pos: number[][], d: number) {
  if (syn(SYN2.lanSmoke))
    for (const z of ZN)
      if (z.k === 'smoke' && !z.lit && pos.some(([x, y]) => (z.x - x) ** 2 + (z.y - y) ** 2 < (z.r * 0.6) ** 2)) {
        z.k = 'fire';
        z.d *= 1.8;
        z.lit = 1;
      }
  const iron = syn(SYN2.lanIron),
    bang = syn(SYN2.lanBang);
  if (iron && (O.cd.lanI = (O.cd.lanI ?? 0) - dt) <= 0) {
    O.cd.lanI = 0.32;
    const [x, y] = pos[(O.lanN = (O.lanN || 0) + 1) % pos.length],
      a = Math.atan2(y - O.y, x - O.x);
    for (let i = -1; i <= 1; i++) B.push(ironDot(x, y, a + i * 0.28, 330, d * 1.1, 0.4));
  }
  if (bang && (O.cd.lanB = (O.cd.lanB ?? 0) - dt) <= 0) {
    O.cd.lanB = 0.75;
    for (const [x, y] of pos.slice(0, 6)) B.push(cracker(x, y, Math.atan2(y - O.y, x - O.x), d * 0.9, 0.7));
  }
}
// 铜锣一响，四周迸铁花
export function synGong(O, d: number) {
  if (!syn(SYN2.gongIron)) return;
  for (let i = 0; i < 14; i++) B.push(ironDot(O.x, O.y, (i / 14) * TAU + T, 440, d, 0.45));
}

// 换场时收走：引线、电网、院里的鞭炮串
export function w2Stop() {
  P.nets = [];
  P.fcs = [];
  P.fuse = null;
  if (P.clone) P.clone.fuse = null;
}
export function w2Step(dt: number) {
  netStep(dt);
  fcStep(dt);
}
