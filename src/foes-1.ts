// 胆小鬼、倒霉鬼、赌鬼、酒鬼、瞌睡鬼、小气鬼，还有 5:30 的小鬼结伴：规则。画面在 foes-1-draw.ts，数值和文案在 foes-data.ts，接入在 foes.ts。
import type { FoeRule } from './foes';
import { foeR, foeRnd } from './foes';
import { P, T, W, H, BS, FX, GEM, rn, mode } from './state';
import { R, TAU } from './util';
import { FOE, FOES } from './foes-data';
import { shuf, wpick } from './save';
import { add } from './spawn';
import { hurt, ouch, drop } from './combat';
import { note, say, spark, size, near, luck } from './stats';
import { endDmDmg } from './endless';
import { mapSd, mapPut } from './map';
import { sfx } from './audio';
import { ITEM } from './data-world';
import { f1DrawHooks } from './foes-1-draw';
import { jxBorn, jxAct, jxMove, jxTick } from './jinx';

const f1Six = ['coward', 'jinx', 'dice', 'drunk', 'sleepy', 'miser'];

// 自己定方向时绕开水面和障碍：前方不能站就找最近能走的方向
function f1Safe(e, rx, ry): [number, number] {
  const m = Math.hypot(rx, ry);
  if (!P.map || !m) return [rx, ry];
  rx /= m;
  ry /= m;
  const foot = e.r * 0.75,
    ok = (x, y) => mapSd(x, y) >= 12;
  if (ok(e.x + rx * 26, e.y + foot + ry * 26)) return [rx, ry];
  const a0 = Math.atan2(ry, rx);
  for (const d of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) {
    const a = a0 + d,
      x = Math.cos(a),
      y = Math.sin(a);
    if (ok(e.x + x * 26, e.y + foot + y * 26) && ok(e.x + x * 12, e.y + foot + y * 12)) return [x, y];
  }
  let bx = rx,
    by = ry,
    bq = -1e9;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      x = Math.cos(a),
      y = Math.sin(a),
      q = mapSd(e.x + x * 26, e.y + foot + y * 26);
    if (q > bq) {
      bq = q;
      bx = x;
      by = y;
    }
  }
  return [bx, by];
}

// 结伴来的排好队往前走，靠近玩家或走太久就散开各打各的
function f1GangMarch(e, ux, uy, m, s): [number, number] | null {
  const g = e.f1g;
  if (!g) return null;
  if (!s) return [0, 0];
  if (m < 220 || T - g.t0 > 13) {
    e.f1g = null;
    return null;
  }
  const [rx, ry] = f1Safe(e, g.dx, g.dy),
    v = s * (g.v / e.sp);
  return [rx * v, ry * v];
}

function f1SpawnWave(g, idx) {
  const dir = g.a,
    q = Math.hypot(W, H) / 2 + 60,
    cx = P.x + Math.cos(dir) * q,
    cy = P.y + Math.sin(dir) * q,
    px = -Math.sin(dir),
    py = Math.cos(dir),
    k = g.types[idx],
    n = g.counts[idx],
    gap = FOES[k].type[3] * 2 + 2,
    es: any[] = [];
  for (let i = 0; i < n; i++) {
    const o = i - (n - 1) / 2;
    let x = cx + px * o * gap,
      y = cy + py * o * gap + (i % 2 ? 2 : -2);
    if (P.map) [x, y] = mapPut(x, y, 18);
    es.push(add(k, x, y));
  }
  // 同一波用平均速度，整排才不会走着走着散掉
  const v = es.reduce((a, e) => a + e.sp, 0) / es.length;
  for (const e of es) e.f1g = { t0: T, dx: -Math.cos(dir), dy: -Math.sin(dir), v };
}

function f1GangTick() {
  const g = P.gang;
  if (!g) return;
  if (mode !== 'play' || P.winT > 0) {
    P.gang = null;
    return;
  }
  // 有新的 Boss 登场就收队
  for (const b of BS)
    if (!g.seen.includes(b.id)) {
      P.gang = null;
      return;
    }
  let guard = 0;
  while (g.i < g.types.length && T - g.t0 >= g.i * g.gap && guard++ < 4) {
    f1SpawnWave(g, g.i);
    g.i++;
  }
  if (g.i >= g.types.length) P.gang = null;
}

function f1Coin(x, y, v) {
  if (GEM.length > 240) {
    const q = GEM.find(o => o.k === 'coin');
    if (q) {
      q.v += v;
      return;
    }
  }
  GEM.push({ k: 'coin', v, x: x + R(-7, 7), y: y + R(-7, 7) });
}

function f1MiserDrop(e) {
  const lk = FOES.miser.leak;
  for (let i = 0; i < lk.n; i++) f1Coin(e.x, e.y, lk.v);
  spark(e.x, e.y, 4, ['#f0b429', '#ffe08a'], 110);
}

function f1Wake(e) {
  e.nap = 0;
  e.f1up = T;
  say('谁吵我！', e.x, e.y - 40, '#e6d4ff', 17);
}

// 幸运越高，越容易掷出好点数
export const f1Good = () =>
  Math.min(FOES.dice.goodMax, Math.max(0.1, 1 - (1 - FOES.dice.good) / Math.max(0.2, luck())));
function f1DiceDie(e) {
  const b = FOES.dice.boom,
    list = (P.f1Dice ||= []);
  if (list.length >= b.cap) return;
  const rnd = P.fr?.dice || Math.random,
    good = rnd() < f1Good(),
    pips = good ? 4 + ((rnd() * 3) | 0) : 1 + ((rnd() * 3) | 0),
    a = Math.atan2(e.y - P.y, e.x - P.x) + foeR(e, -0.7, 0.7);
  list.push({
    x: e.x,
    y: e.y,
    x0: e.x,
    y0: e.y,
    dx: Math.cos(a),
    dy: Math.sin(a),
    dist: foeR(e, 18, 34),
    pips,
    good,
    t0: T,
    roll: b.roll,
    spin: R(7, 11),
    tilt: R(-0.35, 0.35),
    done: 0,
    warnT: 0,
  });
  sfx('pop');
}

function f1DiceGood(d) {
  const p = d.pips;
  say(p === 6 ? '6 点！道具' : `${p} 点！铜钱`, d.x, d.y - 24, '#9df0b0', 18);
  sfx('coin');
  if (p === 6) drop(wpick(ITEM, P.fr?.dice), d.x, d.y);
  else for (let i = 0; i < p - 3; i++) f1Coin(d.x, d.y, 1);
}

function f1DiceBoom(d) {
  const b = FOES.dice.boom,
    r = b.r;
  FX.push({ k: 'boom', x: d.x, y: d.y, r, t: 0, l: 0.38, c: '#e8762c' });
  sfx('boom');
  spark(d.x, d.y, 14, ['#e8762c', '#f0b429', '#fff'], 240);
  if (Math.hypot(P.x - d.x, P.y - d.y) < r + 8 * size()) ouch(endDmDmg(b.d) * P.df.dmg, 0, 'dice');
  near(d.x, d.y, r, e => {
    if (e.hp <= 0) return;
    const a = Math.atan2(e.y - d.y, e.x - d.x);
    hurt(e, endDmDmg(b.foe) * (1 + T / 120), 'item', Math.cos(a) * 140, Math.sin(a) * 140, 1);
  });
}

function f1DiceTick() {
  const list = P.f1Dice;
  if (!list || !list.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i],
      age = T - d.t0,
      b = FOES.dice.boom;
    if (!d.done && age >= d.roll) {
      d.done = 1;
      d.warnT = T;
      if (d.good) f1DiceGood(d);
      else say(`${d.pips} 点！炸弹！`, d.x, d.y - 24, '#ff9d94', 18);
    }
    if (d.good) {
      if (age >= d.roll + 0.35) list.splice(i, 1);
    } else if (d.done && T - d.warnT >= b.warn) {
      f1DiceBoom(d);
      list.splice(i, 1);
    }
  }
}

export function foe1Tick() {
  f1GangTick();
  f1DiceTick();
  jxTick();
}

export const foes1 = (): Record<string, FoeRule> => ({
  coward: {
    born(e) {
      e.f1st = 'follow';
      e.f1t = 0;
      e.f1side = foeRnd(e) < 0.5 ? -1 : 1;
      e.cd = foeR(e, 2.5, 4.5);
    },
    act(e, dt, m) {
      if (e.f1g) return;
      const c = FOES.coward;
      e.f1t += dt;
      // 玩家迎面走来或贴得很近，就吓得掉头跑；隔着河/障碍不算看见
      const pv = Math.hypot(P.vx, P.vy),
        toward = pv > 30 ? ((e.x - P.x) * P.vx + (e.y - P.y) * P.vy) / (m * pv) : 0,
        scared = m < 80 || toward > 0.35,
        open = !P.map || e.f1ux == null || (e.f1ux * (P.x - e.x) + e.f1uy * (P.y - e.y)) / m > 0.6;
      if (e.f1st === 'cower') {
        if (e.f1t >= c.cower.time) {
          e.f1st = 'flee';
          e.f1t = 0;
          e.f1near = 0;
        }
        return;
      }
      if (e.f1st === 'tremble') {
        if (e.f1t >= 0.7) {
          e.f1st = scared ? 'flee' : 'peek';
          e.f1t = 0;
          e.cd = c.rush.cd;
        }
        return;
      }
      if (e.f1st === 'brave') {
        if (e.f1t >= (e.el > 2 ? c.rush.windEl : c.rush.wind)) {
          e.f1st = 'rush';
          e.f1t = 0;
          e.f1a = Math.atan2(P.y - e.y, P.x - e.x);
        }
        return;
      }
      if (e.f1st === 'rush') {
        if (e.f1t >= c.rush.run) {
          e.f1st = 'tremble';
          e.f1t = 0;
        }
        return;
      }
      if (scared) {
        if (e.f1st !== 'flee') {
          e.f1st = 'flee';
          e.f1t = 0;
          e.f1near = 0;
        }
        if (m < c.cower.near + (e.r - c.type[3])) e.f1near = (e.f1near || 0) + dt;
        else e.f1near = Math.max(0, (e.f1near || 0) - dt * 0.6);
        if ((e.f1near || 0) >= c.cower.hold) {
          e.f1st = 'cower';
          e.f1t = 0;
        }
        return;
      }
      e.f1near = 0;
      if (e.f1st === 'flee') {
        e.f1st = 'peek';
        e.f1t = 0;
      }
      if (e.f1st === 'follow') {
        if (m <= c.back && open) {
          e.f1st = 'peek';
          e.f1t = 0;
        }
        return;
      }
      // 探头探脑，隔一阵鼓起勇气冲一下
      e.f1t += dt;
      e.cd -= dt;
      if (e.cd <= 0 && open && m > 85 && m < 420) {
        e.f1st = 'brave';
        e.f1t = 0;
      } else if (m > c.back + 60 || !open) {
        e.f1st = 'follow';
        e.f1t = 0;
      }
    },
    move(e, dt, ux, uy, m, s): [number, number] {
      e.f1ux = ux;
      e.f1uy = uy;
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      if (!s) return [0, 0];
      const c = FOES.coward,
        st = e.f1st;
      if (st === 'flee') {
        const [rx, ry] = f1Safe(e, -ux, -uy),
          v = Math.min(s * 1.5, e.el > 2 ? FOE.flee : c.flee);
        return [rx * v, ry * v];
      }
      if (st === 'follow') return [ux * s, uy * s];
      if (st === 'rush') {
        const [rx, ry] = f1Safe(e, Math.cos(e.f1a), Math.sin(e.f1a));
        return [rx * s * c.rush.sp, ry * s * c.rush.sp];
      }
      return [0, 0];
    },
    draw: f1DrawHooks.coward,
    over: f1DrawHooks.cowardOver,
  },
  jinx: {
    born: jxBorn,
    act(e, dt, m) {
      jxAct(e);
      if (e.hp <= 0) return;
      if (P.foeFx && m <= FOES.jinx.r) P.foeFx.luck = Math.max(P.foeFx.luck || 0, FOES.jinx.luck);
    },
    move(e, dt, ux, uy, m, s): [number, number] {
      const jm = jxMove(e);
      if (jm) return s ? jm : [0, 0];
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      return s ? [ux * s, uy * s] : [0, 0];
    },
    die(e) {
      e.jx = null;
      spark(e.x, e.y - e.r, 8, ['#7b8496', '#aab2bf', '#dfe4ec'], 130);
      if (foeRnd(e) < FOES.jinx.gift)
        drop(
          wpick(ITEM, () => foeRnd(e)),
          e.x,
          e.y,
        );
    },
    draw: f1DrawHooks.jinx,
    ground: f1DrawHooks.jinxGround,
  },
  dice: {
    move(e, dt, ux, uy, m, s): [number, number] {
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      return s ? [ux * s, uy * s] : [0, 0];
    },
    die: f1DiceDie,
  },
  drunk: {
    born(e) {
      e.f1ph = foeR(e, 0, TAU);
      e.cd = foeR(e, 1, 3);
      e.f1dash = 0;
      e.f1da = 0;
    },
    move(e, dt, ux, uy, m, s): [number, number] {
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      if (!s) return [0, 0];
      const w = FOES.drunk.weave;
      if (e.f1dash > 0) {
        e.f1dash -= dt;
        const [rx, ry] = f1Safe(e, Math.cos(e.f1da), Math.sin(e.f1da));
        return [rx * s * w.sp, ry * s * w.sp];
      }
      e.cd -= dt;
      if (e.cd <= 0 && m > 50) {
        e.cd = foeR(e, w.cd * 0.75, w.cd * 1.3);
        e.f1dash = w.time;
        e.f1da = Math.atan2(uy, ux) + (foeRnd(e) < 0.5 ? -1 : 1) * (Math.PI / 2 - 0.35);
        return [0, 0];
      }
      // S 形：朝玩家的方向左右摆，绕开了障碍也只在安全的方向上晃
      const a = Math.sin(e.t * 2.3 + e.f1ph) * w.sway,
        c = Math.cos(a),
        sn = Math.sin(a),
        [rx, ry] = f1Safe(e, ux * c - uy * sn, ux * sn + uy * c);
      return [rx * s, ry * s];
    },
    die(e) {
      if (foeRnd(e) < FOES.drunk.wine) drop('wine', e.x, e.y);
    },
    draw: f1DrawHooks.drunk,
  },
  sleepy: {
    act(e, dt, m) {
      if (e.nap) {
        if (m < FOES.sleepy.nap.wake) f1Wake(e);
        return;
      }
      if (P.foeFx && m <= FOES.sleepy.r) P.foeFx.cd = Math.max(P.foeFx.cd || 0, FOES.sleepy.cd);
    },
    move(e, dt, ux, uy, m, s): [number, number] {
      if (e.nap) return [0, 0];
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      const n = FOES.sleepy.nap,
        t = e.f1up ? T - e.f1up : 1e9;
      if (!s || t < n.up) return [0, 0];
      const v = t < n.up + n.mad ? s * n.sp : s;
      return [ux * v, uy * v];
    },
    hit(e) {
      if (e.nap && e.hp > 0) f1Wake(e);
    },
    die(e) {
      if (!e.f1up && !e.nap) return; // 只有睡在路边的那种带东西
      const n = FOES.sleepy.nap;
      for (let i = 0; i < n.coin; i++) f1Coin(e.x, e.y, 1);
      if (foeRnd(e) < n.gift)
        drop(
          wpick(ITEM, () => foeRnd(e)),
          e.x,
          e.y,
        );
    },
    draw: f1DrawHooks.sleepy,
    over: f1DrawHooks.sleepyOver,
    ground: f1DrawHooks.sleepyGround,
  },
  miser: {
    hit(e, d, src) {
      if (e.hp <= 0) return; // 这一下打倒了，留给 die 掉最后一把
      const c = FOES.miser.coins,
        step = e.mhp / c;
      e.f1lost = (e.f1lost || 0) + d;
      while ((e.f1hand || 0) < c - 1 && e.f1lost >= ((e.f1hand || 0) + 1) * step - 1e-6) {
        e.f1hand = (e.f1hand || 0) + 1;
        f1MiserDrop(e);
      }
    },
    move(e, dt, ux, uy, m, s): [number, number] {
      const gm = f1GangMarch(e, ux, uy, m, s);
      if (gm) return gm;
      if (!s) return [0, 0];
      if (e.hp < e.mhp * FOES.miser.run) {
        const [rx, ry] = f1Safe(e, -ux, -uy),
          v = Math.min(s * 1.8, e.el > 2 ? FOE.flee : 140);
        return [rx * v, ry * v];
      }
      return [ux * s, uy * s];
    },
    die(e) {
      const c = FOES.miser.coins;
      if ((e.f1hand || 0) < c) {
        e.f1hand = (e.f1hand || 0) + 1;
        f1MiserDrop(e);
      }
    },
    draw: f1DrawHooks.miser,
  },
});

// 5:30 小鬼结伴，由 threat('gang') 调用
export function foeGang() {
  const picked = (P.foes || []).filter(k => f1Six.includes(k)),
    rest = f1Six.filter(k => !picked.includes(k)),
    pool = shuf(picked, rn.en).concat(shuf(rest, rn.en)),
    nw = rn.en() < 0.55 ? 4 : 3,
    counts = nw === 4 ? [14, 14, 13, 13] : [18, 18, 18];
  P.gang = {
    a: R(0, TAU),
    t0: T,
    i: 0,
    types: pool.slice(0, nw),
    counts,
    gap: nw === 4 ? 8 : 11,
    seen: BS.map(b => b.id),
  };
  note('小鬼手拉手排成队，来讨压岁钱啦！', 30);
}
