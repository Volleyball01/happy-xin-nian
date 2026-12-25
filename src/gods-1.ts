// 月老、门神、哪吒、二郎神：规则。画面在 gods-1-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P, E, BS, EB, T } from './state';
import { GD } from './gods-data';
import type { GodRule, GodSt } from './gods';

// 这里只直接引 state 和数据两个底层模块：本文件很早就会经 gods.ts 被 stats 带进来，
// 再引 combat 这些会打乱全项目的模块初始化顺序（lab 早于 happen，直接报错）。
// 要用的函数和画面由 gods-1-draw.ts 在启动时交进来。
export type Gods1Dep = {
  hurt: typeof import('./combat').hurt;
  lvD: typeof import('./combat').lvD;
  pw: typeof import('./stats').pw;
  onScreen: typeof import('./stats').onScreen;
  near: typeof import('./stats').near;
  note: typeof import('./stats').note;
  size: typeof import('./stats').size;
  sfx: typeof import('./audio').sfx;
  mapAt: typeof import('./map').mapAt;
  art: Record<'yue' | 'men' | 'nezGround' | 'nezTop' | 'erGround' | 'erTop', (s: GodSt) => void>;
};
let godK1: Gods1Dep;
export function gods1Use(k: Gods1Dep) {
  godK1 = k;
}

// 还在场上：打死的 hp 归零，被清场的会从 E 里拿掉。只对手上拴着、盯着的那几只查
const godAlive = (e: any) => e.hp > 0 && E.includes(e);

// ---------- 月老牵线 ----------
// o.ties 是拴着的妖怪；o.boss 是 Boss（有它时 ties 只有 [Boss, 小妖]）
function yueTie(o: any) {
  const c = GD.yuelao,
    boss = BS.find(b => b.hp > 0) || null;
  if (boss !== o.boss) {
    o.boss = boss;
    o.ties = [];
    o.bud = 0;
  }
  o.ties = o.ties.filter(e => godAlive(e) && (e.boss || Math.hypot(e.x - P.x, e.y - P.y) < c.r * 1.4));
  const want = boss ? 2 : c.n;
  if (boss && !o.ties.includes(boss)) o.ties.unshift(boss);
  if (o.ties.length >= want) return;
  // 一遍扫过去留下最该拴的几只：精英优先，其次离得近。拴小妖配 Boss 时只看远近
  const best: [number, any][] = [],
    room = want - o.ties.length;
  for (const e of E) {
    if (e.boss || e.hp <= 0 || !godK1.onScreen(e) || o.ties.includes(e)) continue;
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (!boss && d > c.r) continue;
    const q = d - (!boss && e.el > 2 ? 1e4 : 0);
    if (best.length >= room && q >= best[room - 1][0]) continue;
    let i = best.length;
    while (i > 0 && best[i - 1][0] > q) i--;
    best.splice(i, 0, [q, e]);
    if (best.length > room) best.pop();
  }
  for (const [, e] of best) o.ties.push(e);
}
// d 是这一下实际掉的血；传过去用 'god'，不会再传第二次
function yuePass(s: GodSt, e: any, d: number) {
  const o = s.o,
    c = GD.yuelao;
  if (!o.ties.includes(e)) return;
  o.pulse = 0.25;
  for (const t of [...o.ties]) {
    if (t === e || t.hp <= 0) continue;
    if (t.boss) {
      // 传给 Boss 的有额度：每秒攒 bossCap 的血量，超了（含暴击超的）就等额度补回来
      if (o.bud <= 0) continue;
      const was = t.hp;
      godK1.hurt(t, Math.min(d * c.bossShare, o.bud) / godK1.pw(), 'god', 0, 0, 1);
      o.bud -= was - Math.max(0, t.hp);
    } else godK1.hurt(t, (d * c.share) / godK1.pw(), 'god', 0, 0, 1);
  }
}

// ---------- 门神守护 ----------
function menStep(s: GodSt, dt: number) {
  const c = GD.menshen,
    o = s.o;
  for (const q of o.g) {
    const to = godK1.mapAt({ x: P.x + q.side * c.gap, y: P.y }),
      k = Math.min(1, dt * 12);
    q.x += (to.x - q.x) * k;
    q.y += (to.y - q.y) * k;
    q.swing = Math.max(0, q.swing - dt);
    // 每只妖怪自己记冷却，撞上来的当场就挨打，不用等下一拍
    for (const e of E) {
      if (e.hp <= 0 || e.mgT > T) continue;
      const dx = e.x - q.x,
        dy = e.y - q.y,
        r = c.r + e.r;
      if (dx * dx + dy * dy > r * r) continue;
      e.mgT = T + c.tick;
      // 往远离主角的方向推；精英和 Boss 不推
      const a = Math.atan2(e.y - P.y, e.x - P.x),
        f = e.boss || e.el > 2 ? 0 : c.push;
      godK1.hurt(e, c.d * godK1.lvD(), 'god', Math.cos(a) * f, Math.sin(a) * f, 1);
      menDang(o, q, (q.x + e.x) / 2, (q.y + e.y) / 2);
    }
    for (const b of EB) {
      if (b.own || b.t >= 90 || (b.x - q.x) ** 2 + (b.y - q.y) ** 2 > (c.r + b.r) ** 2) continue;
      b.t = 99;
      menDang(o, q, b.x, b.y);
    }
  }
  for (const d of o.dang) d.t += dt;
  o.dang = o.dang.filter(d => d.t < 0.25);
}
function menDang(o: any, q: any, x: number, y: number) {
  if (q.swing < 0.06) q.swing = 0.22;
  if (o.dang.length < 8) o.dang.push({ x, y, t: 0 });
  if (T - (o.snd ?? -9) > 0.7) {
    o.snd = T;
    godK1.sfx('shield');
  }
}

// ---------- 哪吒借轮 ----------
// 火不放进 ZN：那边每团画一大片实心圆，脚后一串叠起来会把主角和妖怪糊住。这里自己记、自己烧
export const NEZ_MAX = 24; // 场上最多几团风火轮的火
function nezStep(s: GodSt, dt: number) {
  const c = GD.nezha,
    o = s.o;
  for (const z of o.fires) {
    z.t += dt;
    if ((z.tk -= dt) > 0) continue;
    z.tk = 0.4;
    godK1.near(z.x, z.y, c.r, e => godK1.hurt(e, c.d * godK1.lvD(), 'god', 0, 0, 1));
  }
  o.fires = o.fires.filter(z => z.t < c.life);
  o.cd -= dt;
  // 站着不动、落水送上岸的那一下都不留火
  if (o.cd > 0 || !P.walk || P.mp?.hop || o.fires.length >= NEZ_MAX) return;
  o.cd = c.every;
  const at = godK1.mapAt({ x: P.x - (P.dx || P.face) * 14, y: P.y + 27 * godK1.size() }, 10);
  o.fires.push({ x: at.x, y: at.y, t: 0, tk: 0 });
}

// ---------- 二郎神开眼 ----------
// 一遍挑出最壮的几只：Boss、精英、其他依次，同档看血。已经盯上的按满血的两倍算，免得打掉点血就换人
function erPick(o: any) {
  const n = GD.erlang.n,
    best: [number, any][] = [];
  for (const e of E) {
    if (e.hp <= 0 || (!e.boss && !godK1.onScreen(e))) continue;
    const q = (e.boss ? 2e12 : e.el > 2 ? 1e12 : 0) + (o.marks.includes(e) ? e.mhp * 2 : e.hp);
    if (best.length >= n && q <= best[n - 1][0]) continue;
    let i = best.length;
    while (i > 0 && best[i - 1][0] < q) i--;
    best.splice(i, 0, [q, e]);
    if (best.length > n) best.pop();
  }
  o.marks = best.map(b => b[1]);
}
function erStep(s: GodSt, dt: number) {
  const c = GD.erlang,
    o = s.o,
    dog = o.dog;
  o.cd -= dt;
  if (o.cd <= 0 || o.marks.some(e => e.hp <= 0)) {
    o.cd = 0.3;
    o.marks = o.marks.filter(godAlive);
    erPick(o);
  }
  dog.cd -= dt;
  dog.bite = Math.max(0, dog.bite - dt);
  const t = o.marks.length ? o.marks[o.i % o.marks.length] : null,
    // 刚咬完在原地顿一下，没有目标就回到主角脚边
    tx = t ? t.x : P.x - P.face * 46,
    ty = t ? t.y : P.y + 22,
    m = Math.hypot(tx - dog.x, ty - dog.y),
    reach = t ? t.r + 14 : 4;
  if (dog.bite > 0.1) return;
  if (m > reach) {
    const v = Math.min(m - reach, c.dog.sp * dt);
    dog.x += ((tx - dog.x) / m) * v;
    dog.y += ((ty - dog.y) / m) * v;
    if (Math.abs(tx - dog.x) > 4) dog.face = Math.sign(tx - dog.x);
    dog.run += dt;
  }
  if (t && m <= reach + 6 && dog.cd <= 0) {
    dog.cd = c.dog.cd;
    dog.bite = 0.25;
    dog.bx = t.x;
    dog.by = t.y;
    o.i++;
    godK1.hurt(t, c.dog.d * godK1.lvD(), 'god', 0, 0, 1);
    godK1.sfx('pop');
  }
}

export const gods1 = (): Record<string, GodRule> => ({
  yuelao: {
    start: s => {
      s.o = { ties: [], boss: null, bud: 0, cd: 0, pulse: 0 };
      yueTie(s.o);
      godK1.note('月老牵线，一个都跑不掉！');
    },
    step: (s, dt) => {
      const o = s.o;
      o.pulse = Math.max(0, o.pulse - dt);
      if (o.boss) {
        const cap = o.boss.mhp * GD.yuelao.bossCap;
        o.bud = Math.min(cap, o.bud + cap * dt);
      }
      o.cd -= dt;
      if (o.cd <= 0 || o.ties.some(e => e.hp <= 0)) {
        o.cd = 0.2;
        yueTie(o);
      }
    },
    hit: (s, e, d) => yuePass(s, e, d),
    end: s => (s.o.ties = []),
    top: s => godK1.art.yue(s),
  },
  menshen: {
    start: s => {
      const g = [-1, 1].map(side => ({ side, ...godK1.mapAt({ x: P.x + side * GD.menshen.gap, y: P.y }), swing: 0.3 }));
      s.o = { g, dang: [] };
      godK1.note('门神到，小鬼莫近！');
    },
    step: menStep,
    end: s => (s.o.dang = []),
    top: s => godK1.art.men(s),
  },
  nezha: {
    start: s => {
      s.o = { cd: 0, fires: [] };
      godK1.note('哪吒借你风火轮，快跑！');
    },
    step: nezStep,
    end: s => (s.o.fires = []),
    ground: s => godK1.art.nezGround(s),
    top: s => godK1.art.nezTop(s),
  },
  erlang: {
    start: s => {
      s.o = { marks: [], cd: 0, i: 0, dog: { x: P.x - 40, y: P.y + 22, cd: 0.6, bite: 0, face: 1, run: 0 } };
      erPick(s.o);
      godK1.note('二郎神开天眼，哮天犬上！');
    },
    step: erStep,
    hurt: (s, e) => (s.o.marks.includes(e) ? GD.erlang.weak : 1),
    end: s => (s.o.marks = []),
    ground: s => godK1.art.erGround(s),
    top: s => godK1.art.erTop(s),
  },
});
