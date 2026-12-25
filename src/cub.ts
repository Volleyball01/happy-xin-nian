// 小年兽：走近小年兽妖怪，它愣一下就跑来跟在身后，愣住起就不再是敌人；凑够了吼一声全撒出去。
// 它怕响，爆竹类武器让它一惊一乍，但威力更大。年兽战里来的是它爷爷。数值在 roles-data.ts，绘制在 roles-draw.ts。
// 解锁：累计把年兽吓跑几次（M.away），旧存档没有这个字段就从 0 数。
import { P, E, BS, FX, GEM, T, M } from './state';
import { TAU, clamp } from './util';
import { GOLD, PAPER } from './gfx';
import { CUB } from './roles-data';
import { ac, tone, sfx } from './audio';
import { near, nearest, say, spark } from './stats';
import { hurt, die, boom, push, lvD } from './combat';
import { icon } from './sprites';
import { morphPal } from './morph';

export const ELDER = {
  hi: '咦？这不是我家年年吗！',
  reply: '爷爷！我在守岁呢',
  hi2: '爷爷换了身新衣裳！',
  gift: ['拿着，压岁钱！', '瘦了，多吃点！', '作业写完了没有？', '天冷，多穿点！'],
  torn: ['别看，爷爷的新衣裳！', '哎哟，爷爷的老脸哟！'],
};
export function cubNew() {
  P.cub = {
    f: [] as any[], // 跟班
    come: [] as any[], // 愣住了、正跑过来的
    shot: [] as any[], // 撒出去的
    join: 0,
    jump: 0,
    scare: 3,
    used: 0, // 年兽战的机关响过几次
    elder: null as any,
    n: 0,
  };
}
export function cubStop() {
  const c = P.cub;
  for (const f of [...c.f, ...c.come]) spark(f.x, f.y, 3, [GOLD, PAPER], 120);
  c.f = [];
  c.come = [];
  c.shot = [];
  c.elder = null;
  c.join = c.jump = 0;
  c.scare = CUB.jump.every;
}
// 缠着隔壁狮子的、抢花炮的有自己的事，不跟着走
const cubKin = e => e.k === 'nian' && !e.boss && !(e.el > 2) && !e.held && !e.snatch && !(e.skw > T - 0.1);
const cubAdd = (x: number, y: number) => P.cub.f.push({ x, y, t: 0, cd: 0.3, face: 1 });
export const cubFill = () => {
  while (P.cub.f.length < CUB.need) cubAdd(P.x - 30 * P.cub.f.length, P.y + 10);
};
function cubMeet(dt: number) {
  const c = P.cub;
  c.join -= dt;
  // 正跑过来的：已经不是敌人，打不着也瞄不到，一定能入队
  c.come = c.come.filter(o => {
    o.t += dt;
    if (o.t < CUB.awe) return true;
    const dx = P.x - o.x,
      dy = P.y - o.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > 40 && o.t < CUB.awe + CUB.run.sec) {
      const go = Math.min(m, CUB.run.sp * dt);
      o.x += (dx / m) * go;
      o.y += (dy / m) * go;
      o.face = dx < 0 ? -1 : 1;
      return true;
    }
    cubAdd(o.x, o.y);
    morphPal();
    say('跟你走！', o.x, o.y - 26, '#d9b8ff', 15);
    return false;
  });
  if (c.join > 0 || c.f.length + c.come.length >= CUB.need) return;
  let q = 1e9,
    who = null;
  near(P.x, P.y, CUB.see, e => {
    if (!cubKin(e)) return;
    const m = Math.hypot(e.x - P.x, e.y - P.y);
    if (m < q) {
      q = m;
      who = e;
    }
  });
  if (!who) return;
  c.join = CUB.joinCd;
  // 一愣住就从敌人里摘出来；照样算打跑一只，经验铜钱不少
  who.hp = 0;
  die(who);
  c.come.push({ x: who.x, y: who.y, t: 0, face: P.x < who.x ? -1 : 1 });
}
function cubWalk(dt: number) {
  const c = P.cub,
    b = CUB.bump;
  let q: any = P;
  c.f.forEach((f, i) => {
    f.t += dt;
    f.cd -= dt;
    const gap = i ? CUB.gap : 34,
      dx = f.x - q.x,
      dy = f.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > gap) {
      const k = 1 - Math.exp(-dt * 13);
      f.x += (q.x + (dx / m) * gap - f.x) * k;
      f.y += (q.y + (dy / m) * gap - f.y) * k;
      if (Math.abs(dx) > 2) f.face = dx > 0 ? -1 : 1;
    }
    q = f;
    if (f.cd > 0) return;
    near(f.x, f.y, b.r, e => {
      f.cd = b.cd;
      const a = Math.atan2(e.y - f.y, e.x - f.x);
      hurt(e, b.d * lvD(), 'cub', Math.cos(a) * b.push, Math.sin(a) * b.push, 1);
    });
  });
  if (c.f.length >= CUB.need && (c.ready = (c.ready || 0) + dt) > 0.35 && (nearest(P.x, P.y, 420) || BS.length))
    cubRoar();
}
function cubRoar() {
  const c = P.cub,
    r = CUB.roar,
    used = new Set();
  c.ready = 0;
  c.n++;
  say('嗷呜！', P.x, P.y - 70, '#ffe08a', 30);
  FX.push({ k: 'wave', x: P.x, y: P.y, r: r.r, t: 0, l: 0.5, c: '#b98ad8' });
  near(P.x, P.y, r.r, e => push(e, r.push, r.stun));
  P.shake = Math.max(P.shake, 0.2);
  if (ac) {
    // 奶声奶气的一嗓子
    tone(430, ac.currentTime, 0.34, 0.12, 'sawtooth', 760);
    tone(300, ac.currentTime + 0.22, 0.4, 0.1, 'triangle', 170);
  }
  c.f.forEach((f, i) => {
    // 一人盯一只，没有就往四面八方
    let t = null,
      q = 420;
    for (const e of E) {
      if (e.hp <= 0 || (used.has(e.id) && !e.boss)) continue;
      const m = Math.hypot(e.x - f.x, e.y - f.y) - (e.boss ? 150 : e.el > 2 ? 90 : 0);
      if (m < q) {
        q = m;
        t = e;
      }
    }
    if (t) used.add(t.id);
    const a = t ? Math.atan2(t.y - f.y, t.x - f.x) : (i / c.f.length) * TAU;
    c.shot.push({ x: f.x, y: f.y, vx: Math.cos(a) * CUB.shot.sp, vy: Math.sin(a) * CUB.shot.sp, t: 0, hit: new Set() });
  });
  c.f = [];
}
function cubShots(dt: number) {
  const c = P.cub,
    s = CUB.shot;
  c.shot = c.shot.filter(b => {
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    near(b.x, b.y, s.r, e => {
      if (b.hit.has(e.id)) return;
      b.hit.add(e.id);
      hurt(e, s.d * lvD(), 'cub', b.vx * 0.5, b.vy * 0.5, 1);
    });
    if (b.t < s.life) return true;
    boom(b.x, b.y, s.boom, s.boomD * lvD(), 'cub');
    return false;
  });
}
// 一惊一乍：带着响的武器，或者年兽战的机关一响，就蹿一下
function cubScare(dt: number) {
  const c = P.cub,
    used = P.nian?.used || 0;
  c.jump = Math.max(0, c.jump - dt);
  c.scare -= dt;
  const gear = used > c.used;
  c.used = used;
  if (!gear && (c.scare > 0 || !CUB.loud.some(k => P.wp[k]) || !nearest(P.x, P.y, 300))) return;
  c.scare = CUB.jump.every;
  c.jump = CUB.jump.sec;
  c.jumps = (c.jumps || 0) + 1;
  say(['哇！', '呀！', '好响！'][c.jumps % 3], P.x, P.y - 56, '#ffe9a8', 17);
  if (ac) tone(700, ac.currentTime, 0.16, 0.05, 'triangle', 1300);
}
const cubSay = (s: string) => {
  P.quip = { s, t: T };
  P.quipAt = T;
};
// 爷爷来了：先愣一下，隔一阵塞点压岁钱
function cubElder() {
  const c = P.cub,
    k = CUB.elder,
    b = BS.find(q => q.fin && q.hp > 0);
  if (!b) {
    if (c.elder && T - c.elder.at > 2.6) c.elder = null;
    return;
  }
  let o = c.elder;
  if (o?.b !== b) o = c.elder = { b, at: -9, s: '', st: 0, n: 0, layer: b.layer || 0, next: T + 1.7 };
  const talk = (s: string) => {
    o.s = s;
    o.at = T;
  };
  if (o.st === 1 && T - o.at > 2.4) {
    o.st = 2;
    cubSay(b.k === 'boss2' ? ELDER.hi2 : ELDER.reply);
  }
  if ((b.layer || 0) > o.layer) {
    o.layer = b.layer;
    talk(ELDER.torn[(o.layer - 1) % ELDER.torn.length]);
    o.next = T + k.every;
    return;
  }
  if (T < o.next || b.flee > 0) return;
  o.next = T + k.every;
  if (!o.st) {
    o.st = 1;
    talk(ELDER.hi);
    b.stun = Math.max(b.stun, k.stun);
    return;
  }
  talk(ELDER.gift[o.n++ % ELDER.gift.length]);
  b.stun = Math.max(b.stun, 0.6);
  // 红包朝年年这边扔
  const a = Math.atan2(P.y - b.y, P.x - b.x);
  for (let i = 0; i < k.coins; i++) {
    const d = b.r + 40 + i * 20;
    GEM.push({ k: 'coin', v: 8, m: k.money, x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d + (i % 2) * 16 });
  }
  sfx('coin');
}
export function cubStep(dt: number) {
  cubMeet(dt);
  cubWalk(dt);
  cubShots(dt);
  cubScare(dt);
  cubElder();
}

// ---------- 解锁 ----------
export const cubAway = () => clamp(Math.floor(Number(M.away)) || 0, 0, 99);
// 赢的那次结算里调用：是吓跑的才算，一局只算一次，练功房不算
export function cubCount() {
  if (P.lab || !P.nianAway || P.cubSeen) return;
  P.cubSeen = 1;
  M.away = Math.min(99, cubAway() + 1);
  if (M.own.cub || M.away < CUB.away) return;
  M.own.cub = 1;
  P.cubNew = 1;
}
// 结算页上的小惊喜
export function cubCard() {
  if (P.cubNew)
    return `<div class="cubcard"><img alt="" src="${icon('cub')}"><p><b>门口留下一只小的！</b>年兽跑远了，它没跟上，抱着灯笼不肯走。村里人说：那就一起守岁吧。<em>解锁角色「守岁小年兽」</em></p></div>`;
  if (P.cubSeen && !M.own.cub)
    return '<p class="cubcard peek">年兽跑的时候，院墙上探出个小脑袋，看了看灯笼，又缩回去了。</p>';
  return '';
}
