// 厨子：打跑妖怪掉食材，捡够了自动支锅开炒，哪样食材最多就出哪道菜；平时颠勺打身边的妖怪。
// 数值在 roles-data.ts，绘制在 roles-draw.ts。掉什么食材用自己的种子，不碰对局的随机序列。
import { P, E, FX, T, rn } from './state';
import { TAU, pct } from './util';
import { GOLD } from './gfx';
import { CHEF } from './roles-data';
import { mul } from './save';
import { ac, tone, sfx } from './audio';
import { near, nearest, say, spark, heal, pickMul, size, onScreen } from './stats';
import { hurt, boom, push, lvD } from './combat';
import { calm } from './dom';
import { dishAdd } from './happen4';
import { morphDish } from './morph';

export type DishKey = 'meat' | 'chili' | 'dough' | 'fish';
export const DISH: Record<DishKey, { ing: string; n: string; d: () => string; c: string }> = {
  meat: { ing: '肉', n: '红烧肉', d: () => `回 ${pct(CHEF.heal)} 生命，满血就给 1 层护盾`, c: '#e58a96' },
  chili: {
    ing: '辣椒',
    n: '辣子鸡',
    d: () => `${CHEF.hot.sec} 秒内伤害 +${pct(CHEF.hot.pw)}，颠勺范围 +${pct(CHEF.hot.r)}`,
    c: '#ff5a3d',
  },
  dough: { ing: '面团', n: '漫天饺子', d: () => `${CHEF.dump.n} 个饺子追着妖怪砸`, c: '#fff3da' },
  fish: {
    ing: '鲤鱼',
    n: '年年有余',
    d: () => `大鲤鱼甩尾，震晕一圈妖怪，得 ${CHEF.fish.money} 铜钱`,
    c: '#ff9a4a',
  },
};
export const dishKeys = Object.keys(DISH) as DishKey[];

export function chefNew() {
  P.chef = {
    r: mul(Math.floor(rn.ev() * 4294967296)),
    list: [] as any[], // 地上的食材
    got: [] as DishKey[],
    next: 0,
    wok: null as any,
    ladle: { cd: 0.6, t: 9, a: 0, n: 0 },
    hot: 0,
    dump: [] as any[],
    fish: null as any,
    out: null as any, // 出锅的菜飞向主角
    n: 0,
  };
}
export function chefStop() {
  const c = P.chef;
  c.list = [];
  c.dump = [];
  c.wok = c.fish = c.out = null;
  c.hot = c.next = 0;
}
export function chefKill(e) {
  const c = P.chef;
  if (c.next > 0 && !(e.el > 2) && !e.boss) return;
  c.next = CHEF.every;
  for (let i = 0; i < (e.el > 2 || e.boss ? 2 : 1) && c.list.length < CHEF.max; i++)
    c.list.push({ k: dishKeys[Math.floor(c.r() * dishKeys.length)], x: e.x + i * 24, y: e.y, t: 0, fly: 0 });
}
// 最多的那样；一样多时听最后捡的
export function chefDish(got: DishKey[]): DishKey {
  let best = got.at(-1),
    n = 0;
  for (let i = got.length - 1; i >= 0; i--) {
    const m = got.filter(k => k === got[i]).length;
    if (m > n) {
      n = m;
      best = got[i];
    }
  }
  return best;
}
function chefPick(dt: number) {
  const c = P.chef,
    pr = CHEF.pick * pickMul() * size();
  c.list = c.list.filter(q => {
    q.t += dt;
    if (q.t > CHEF.life) return false;
    if (c.got.length >= CHEF.need) return true; // 手里满了，先放地上
    const dx = P.x - q.x,
      dy = P.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m < pr) q.fly = q.fly || 140;
    if (q.fly) {
      q.fly += 900 * dt;
      q.x += (dx / m) * Math.min(m, q.fly * dt);
      q.y += (dy / m) * Math.min(m, q.fly * dt);
    }
    if (m > 24) return true;
    c.got.push(q.k);
    c.popT = T;
    sfx('coin');
    return false;
  });
}
function chefServe(k: DishKey) {
  const c = P.chef;
  c.n++;
  morphDish(k);
  dishAdd('chef'); // 年夜饭也算一样
  if (k !== 'fish') c.out = { k, x: c.wok?.x ?? P.x, y: (c.wok?.y ?? P.y) - 30, t: 0 };
  say(DISH[k].n + '！', P.x, P.y - 80, '#ffe9a8', 22);
  sfx('level');
  if (k === 'meat') {
    if (P.hp >= P.mhp - 0.5) P.sh = Math.max(P.sh, 1);
    else heal(P.mhp * CHEF.heal);
  }
  if (k === 'chili') c.hot = CHEF.hot.sec;
  if (k === 'dough')
    for (let i = 0; i < CHEF.dump.n; i++) {
      const a = (i / CHEF.dump.n) * TAU;
      c.dump.push({ x: P.x, y: P.y - 10, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, t: -0.02 * i, a, e: null });
    }
  if (k === 'fish') {
    const f = CHEF.fish;
    c.fish = { t: 0, x: P.x, y: P.y, d: P.face || 1 };
    P.money += f.money;
    FX.push({ k: 'wave', x: P.x, y: P.y, r: f.r, t: 0, l: 0.55, c: '#ff9a4a' });
    near(P.x, P.y, f.r, e => {
      hurt(e, f.d * lvD(), 'chef', 0, 0, 1);
      if (e.hp > 0) push(e, f.push, f.stun);
    });
    if (!calm) P.shake = Math.max(P.shake, 0.35);
    sfx('gong');
  }
}
function chefCook(dt: number) {
  const c = P.chef,
    k = CHEF.wok;
  if (!c.wok) {
    if (c.got.length < CHEF.need) return;
    c.wok = { x: P.x + (P.face || 1) * 34, y: P.y + 14, t: 0, n: 0, k: chefDish(c.got), got: c.got };
    c.got = [];
    spark(c.wok.x, c.wok.y, 8, ['#fff', '#cfd8d8'], 140);
    sfx('slap');
    return;
  }
  const w = c.wok;
  w.t += dt;
  while (w.n < k.toss && w.t >= (k.sec * (w.n + 0.6)) / k.toss) {
    w.n++;
    w.toss = T;
    near(w.x, w.y, k.r, e => {
      const a = Math.atan2(e.y - w.y, e.x - w.x);
      hurt(e, k.d * lvD(), 'chef', Math.cos(a) * k.push, Math.sin(a) * k.push, 1);
    });
    spark(w.x, w.y - 18, 9, ['#ff8a2e', '#ffdf5e', '#fff'], 230);
    chefSfx();
  }
  if (w.t < k.sec) return;
  chefServe(w.k);
  c.wok = null;
}
export const ladleR = () => CHEF.ladle.r * (P.chef.hot > 0 ? 1 + CHEF.hot.r : 1);
function chefLadle(dt: number) {
  const c = P.chef,
    l = c.ladle,
    k = CHEF.ladle;
  l.t += dt;
  l.cd -= dt;
  if (l.cd > 0) return;
  const r = ladleR(),
    e = nearest(P.x, P.y, r + 30);
  if (!e) return;
  l.cd = k.cd;
  l.t = 0;
  l.n++;
  l.a = Math.atan2(e.y - P.y, e.x - P.x);
  near(P.x, P.y, r, o => {
    const a = Math.atan2(o.y - P.y, o.x - P.x),
      d = Math.abs(Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)));
    if (d > k.arc / 2 && Math.hypot(o.x - P.x, o.y - P.y) > o.r + 22) return;
    hurt(o, k.d * lvD(), 'chef', Math.cos(a) * k.push, Math.sin(a) * k.push, 1);
  });
  chefSfx();
}
function chefDump(dt: number) {
  const c = P.chef,
    k = CHEF.dump;
  if (!c.dump.length) return;
  const taken = new Set(c.dump.map(b => b.e?.id));
  c.dump = c.dump.filter(b => {
    b.t += dt;
    if (b.t < 0) return true;
    if (b.t > 0.22) {
      if (!b.e || b.e.hp <= 0) {
        // 各找各的，分不够再扎堆
        let q = 1e9;
        b.e = null;
        for (const e of E) {
          if (e.hp <= 0 || !onScreen(e)) continue;
          const m = Math.hypot(e.x - b.x, e.y - b.y) + (taken.has(e.id) && !e.boss ? 260 : 0);
          if (m < q) {
            q = m;
            b.e = e;
          }
        }
        if (b.e) taken.add(b.e.id);
      }
      if (b.e) {
        const dx = b.e.x - b.x,
          dy = b.e.y - b.y,
          m = Math.hypot(dx, dy) || 1,
          f = 1 - Math.exp(-dt * 9);
        b.vx += ((dx / m) * k.sp - b.vx) * f;
        b.vy += ((dy / m) * k.sp - b.vy) * f;
        if (m < b.e.r + 12) {
          boom(b.x, b.y, k.r, k.d * lvD(), 'chef');
          return false;
        }
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += dt * 9;
    return b.t < k.life;
  });
}
export function chefStep(dt: number) {
  const c = P.chef;
  c.next -= dt;
  c.hot = Math.max(0, c.hot - dt);
  if (c.out && (c.out.t += dt) > 0.5) {
    c.out = null;
    spark(P.x, P.y - 20, 8, [GOLD, '#fff'], 150);
  }
  if (c.fish && (c.fish.t += dt) > 0.75) c.fish = null;
  chefPick(dt);
  chefCook(dt);
  chefLadle(dt);
  chefDump(dt);
}
// 练功房：直接来一锅
export function chefLab(k: string) {
  if (!dishKeys.includes(k as DishKey)) return;
  P.chef.wok = null;
  P.chef.got = Array(CHEF.need).fill(k);
}
let chefSnd = -9;
function chefSfx() {
  if (!ac || ac.currentTime - chefSnd < 0.08) return;
  const t = (chefSnd = ac.currentTime);
  tone(620, t, 0.12, 0.07, 'triangle', 940);
  tone(1480, t + 0.02, 0.09, 0.03, 'square', 1100);
}
