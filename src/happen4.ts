// 年俗见闻第二批：灶王爷记账、围炉火锅、灶台火候、抢花炮、滚雪球、亲戚来串门。
// 这里只有逻辑，数值在 happen4-data.ts，绘制在 happen4-draw.ts。影响玩法的随机只从事件的本局序列里取。
import { W, H, P, E, setE, T, FX, GEM } from './state';
import { TAU, clamp, pct } from './util';
import { RED, GOLD } from './gfx';
import { ac, tone, sfx } from './audio';
import { mul, shuf } from './save';
import { note, say, spark, size, speed, pw, bf, heal } from './stats';
import { die, hurt, push, lvD } from './combat';
import { add } from './spawn';
import { ask, close } from './panel';
import { moodAdd, MOOD } from './night';
import { hapSfx, hapAsk } from './happen';
import { coinPop } from './happen2';
import { runner } from './happen2-data';
import { mapAt, mapGo, mapOut, mapTurn } from './map';
import { ACCT, POT, STOVE, HUAPAO, SNOWBALL, KIN, KIN_ASK } from './happen4-data';

const h4Dist = (o, x = P.x, y = P.y) => Math.hypot(o.x - x, o.y - y);
// 在玩家周围摆一个点，别摆到画面外
export function h4Spot(r: () => number, lo: number, hi: number, a = r() * TAU, pad = 34) {
  const d = lo + r() * (hi - lo),
    mx = Math.max(130, W / 2 - 75),
    my = Math.max(150, H / 2 - 130);
  return mapAt({ x: P.x + clamp(Math.cos(a) * d, -mx, mx), y: P.y + clamp(Math.sin(a) * d, -my, my), a }, pad);
}
// 记一种吃过的东西，年夜饭攒菜用
export const dishAdd = (k: string) => {
  (P.dishes ||= {})[k] = 1;
};

// ---------- 灶王爷记账和糖瓜 ----------
export function acctStart(s) {
  const q = h4Spot(s.r, 130, 190);
  Object.assign(s, { x: q.x, y: q.y, seed: (s.r() * 4294967296) | 0 });
  // 手边没糖就在路上掉一串糖葫芦：捡不捡、吃了还是喂他都行
  if (!acctSugar()) GEM.push({ k: 'candy', x: (P.x + q.x) / 2, y: (P.y + q.y) / 2 });
  note('灶王爷翻开了小账本，过去瞧瞧', 28);
  hapSfx('get');
}
export function acctStep(s) {
  if (s.t > 0.8 && h4Dist(s) < ACCT.touch) {
    const seed = s.seed;
    hapAsk(() => acctAsk(seed));
    return true;
  }
  if (s.t < ACCT.sec) return false;
  note('灶王爷合上账本，回灶台去了', 24);
  return true;
}
type AcctRow = { id: string; ok: boolean; spare?: boolean; bad: string; good: string; get: string; go: () => void };
const acctUp = (k: string, n = ACCT.atk) => {
  P.up[k] = (P.up[k] || 0) + n;
};
const acctMoney = (n: number) => {
  P.money += n;
};
const acctHp = () => {
  P.mhp += ACCT.hp;
  P.hp += ACCT.hp;
};
// 这一局真发生过的糗事，加两条永远成立的垫底
export function acctRows(): AcctRow[] {
  const dumps = GEM.filter(q => q.k === 'dumpling').length,
    rolls = P.rolls | 0,
    cash = P.money | 0;
  return [
    {
      id: 'hurt',
      ok: P.hurtN > 0,
      bad: `挨了 ${P.hurtN} 下打`,
      good: '替全村挡了灾',
      get: `生命上限 +${ACCT.hp}`,
      go: acctHp,
    },
    {
      id: 'roll',
      ok: rolls >= 5,
      bad: `满院打滚 ${rolls} 回`,
      good: '闻鸡起舞，勤练身法',
      get: '走路快一点',
      go: () => acctUp('spd'),
    },
    {
      id: 'still',
      ok: !rolls && T > 60,
      bad: '一个跟头都不肯翻',
      good: '稳如泰山，有大将之风',
      get: '少受一点伤',
      go: () => acctUp('arm'),
    },
    {
      id: 'dump',
      ok: dumps > 0,
      bad: `地上撂着 ${dumps} 盘饺子不吃`,
      good: '勤俭持家，年年有余粮',
      get: '运气好一点',
      go: () => acctUp('luck'),
    },
    {
      id: 'kill',
      ok: P.kills >= 100,
      bad: `撵着 ${P.kills} 只妖怪闹了半宿`,
      good: '热热闹闹，年味十足',
      get: `年味 +${ACCT.mood}，伤害高一点`,
      go: () => {
        moodAdd(ACCT.mood);
        acctUp('atk');
      },
    },
    {
      id: 'broke',
      ok: cash < 15,
      bad: `兜里只剩 ${cash} 铜钱`,
      good: '两袖清风，为官清廉',
      get: `铜钱 +${ACCT.money}`,
      go: () => acctMoney(ACCT.money),
    },
    {
      id: 'riddle',
      ok: P.ridNo > 0,
      bad: `灯谜猜错 ${P.ridNo} 回`,
      good: '不耻下问，虚心好学',
      get: `换一批次数 +${ACCT.rr}`,
      go: () => {
        P.rr += ACCT.rr;
      },
    },
    {
      id: 'thief',
      ok: P.thiefGot > 0,
      bad: `让小毛贼摸走 ${P.thiefGot} 铜钱`,
      good: '散财积德，福气在后头',
      get: `铜钱 +${ACCT.money}`,
      go: () => acctMoney(ACCT.money),
    },
    {
      id: 'eat',
      ok: P.eat >= 6,
      bad: `一晚偷吃了 ${P.eat} 回`,
      good: '从不浪费一粒米',
      get: `生命上限 +${ACCT.hp}`,
      go: acctHp,
    },
    {
      id: 'hello',
      ok: false,
      spare: true,
      bad: '见了灶王爷也不请安',
      good: '不见外，像一家人',
      get: `铜钱 +${ACCT.money}`,
      go: () => acctMoney(ACCT.money),
    },
    {
      id: 'sweep',
      ok: false,
      spare: true,
      bad: '院子一晚上没扫',
      good: '财气一点没往外扫',
      get: `换一批次数 +${ACCT.rr}`,
      go: () => {
        P.rr += ACCT.rr;
      },
    },
    {
      id: 'soot',
      ok: false,
      spare: true,
      bad: '灶台上的灰三天没擦',
      good: '留着人间烟火气',
      get: `年味 +${ACCT.mood}`,
      go: () => moodAdd(ACCT.mood),
    },
  ];
}
// 手边有糖：正甜着、地上有糖葫芦、或者带着糖葫芦串
export const acctSugar = () =>
  bf('candy') ? 'buff' : GEM.some(q => q.k === 'candy') ? 'ground' : P.wp.skewer ? 'wp' : '';
export function acctFeed() {
  const k = acctSugar();
  if (!k || P.sweet) return false;
  if (k === 'buff') P.bf.candy = 0;
  if (k === 'ground')
    GEM.splice(
      GEM.findIndex(q => q.k === 'candy'),
      1,
    );
  P.sweet = 1;
  say('糖瓜真甜，嘴都粘上啦', P.x, P.y - 66, '#ffe9a8', 20);
  sfx('level');
  return true;
}
export function acctAsk(seed: number) {
  const r = mul(seed),
    all = acctRows(),
    rows = shuf(
      all.filter(o => o.ok),
      r,
    )
      .concat(
        shuf(
          all.filter(o => o.spare),
          r,
        ),
      )
      .slice(0, 3);
  const acts: any[] = [];
  if (!P.sweet && acctSugar())
    acts.push([
      `先给他塞块糖瓜：下个 Boss 血少 ${pct(ACCT.sweet)}`,
      () => {
        acctFeed();
        acctAsk(seed);
      },
      1,
    ]);
  ask(
    '灶王爷记账',
    P.sweet ? '灶王爷嘴甜了：上天一定替你说好话。挑一条功劳' : '“这些事，我上天可以这么说……”挑一条功劳',
    rows.map(o => ({
      k: 'acct',
      n: o.good,
      tag: o.get,
      d: `账本原话：${o.bad}`,
      go: () => {
        o.go();
        say('记上功劳啦', P.x, P.y - 58, '#ffe9a8', 20);
        sfx('evo');
      },
    })),
    { acts },
  );
}

// ---------- 围炉火锅 ----------
export function potStart(s) {
  const q = h4Spot(s.r, 160, 230, undefined, 62);
  Object.assign(s, { x: q.x, y: q.y, wave: POT.first, stay: 0, gl: [], coins: 0, near: false });
  note('围炉火锅开锅啦！站过去回血，小心馋鬼', 28);
  hapSfx('get');
}
function potWave(s) {
  const a0 = s.r() * TAU;
  for (let i = 0; i < POT.n; i++) {
    const a = a0 + (i / POT.n) * TAU * 0.8,
      e: any = add('nian', s.x + Math.cos(a) * POT.from, s.y + Math.sin(a) * POT.from);
    e.glut = 1;
    e.dmg *= POT.dmg;
    s.gl.push(e);
  }
  say('好香啊！', s.x, s.y - 76, '#ffd9a0', 18);
}
export function potStep(s, dt: number) {
  s.near = h4Dist(s) < POT.r;
  P.warm = s.near;
  if (s.near) {
    s.stay += dt;
    P.hp = Math.min(P.mhp, P.hp + P.mhp * POT.heal * dt);
    if (s.stay >= POT.full) dishAdd('pot');
    s.wave -= dt;
    if (s.wave <= 0 && s.t < POT.sec - 3) {
      s.wave = POT.every;
      potWave(s);
    }
  }
  s.gl = s.gl.filter(e => {
    if (e.hp > 0) return true;
    if (s.coins < POT.coinMax) {
      s.coins++;
      coinPop(e.x, e.y, 1, 1);
    }
    return false;
  });
  if (s.t < POT.sec) return false;
  note(s.stay >= POT.full ? '火锅收摊啦，吃得浑身热乎' : '火锅收摊啦', 24);
  return true;
}
export function potEnd(s) {
  P.warm = false;
  // 锅一收，馋鬼就散了
  const mine = new Set(s.gl.filter(e => e.hp > 0));
  for (const e of mine as Set<any>) {
    e.hp = 0;
    spark(e.x, e.y, 5, ['#fff3d6'], 160);
  }
  setE(E.filter(e => !mine.has(e)));
  s.gl = [];
}

// ---------- 灶台火候 ----------
export function stoveStart(s) {
  const q = h4Spot(s.r, 170, 210, undefined, 62);
  Object.assign(s, { x: q.x, y: q.y, heat: 0, cook: 0, burn: 0, on: false, dish: (s.r() * 3) | 0, out: '', at: 0 });
  note('灶台生火啦！走近火旺，走远火小，停在绿圈里', 28);
  hapSfx('get');
}
// 离多远火候正合适：绿圈的内外半径
export const stoveBand = () => [STOVE.hi, STOVE.lo].map(v => STOVE.far - v * (STOVE.far - STOVE.near));
function stoveServe(s, out: string) {
  s.out = out;
  s.at = s.t;
  if (out === 'good') {
    dishAdd('stove');
    if (s.dish === 0) {
      heal(P.mhp * STOVE.meatHeal);
      P.bf.laba = 10;
      note('红烧肉出锅！红红火火，回血', 30);
    } else if (s.dish === 1) {
      coinPop(s.x, s.y - 30, STOVE.fishCoin, 18);
      note(`清蒸鱼出锅！年年有余 +${STOVE.fishCoin} 铜钱`, 30);
    } else {
      P.pend += STOVE.riceP;
      note('八宝饭出锅！多选一次强化', 30);
    }
    spark(s.x, s.y - 30, 26, [GOLD, RED, '#fff'], 280);
    sfx('evo');
    return;
  }
  if (out === 'burnt') {
    for (const e of [...E]) {
      if (e.boss || e.hp <= 0 || h4Dist(e, s.x, s.y) > STOVE.smokeR) continue;
      hurt(e, runner(e) ? 1 : STOVE.smokeD * lvD(), 'item', 0, 0, 1);
      e.stun = Math.max(e.stun, STOVE.smokeStun);
    }
    FX.push({ k: 'wave', x: s.x, y: s.y, r: STOVE.smokeR, t: 0, l: 0.8, c: '#6b5a52' });
    coinPop(s.x, s.y - 30, STOVE.smokeCoin);
    note('糊啦！黑烟一冒，妖怪熏得找不着北', 28);
    hapSfx('empty');
    return;
  }
  coinPop(s.x, s.y - 30, STOVE.rawCoin);
  note('火候欠一点，也挺香的', 24);
}
export function stoveStep(s, dt: number) {
  if (s.out) return s.t - s.at > 1.8;
  const d = h4Dist(s);
  if (d < STOVE.far) s.on = true;
  s.heat += (clamp((STOVE.far - d) / (STOVE.far - STOVE.near), 0, 1) - s.heat) * Math.min(1, dt * 4);
  if (s.heat > STOVE.hi) s.burn += dt / STOVE.burn;
  else if (s.heat >= STOVE.lo) s.cook += dt / STOVE.need;
  if (s.cook >= 1) stoveServe(s, 'good');
  else if (s.burn >= 1) stoveServe(s, 'burnt');
  else if (s.t >= STOVE.sec) {
    if (!s.on) return true;
    stoveServe(s, 'raw');
  }
  return false;
}

// ---------- 抢花炮 ----------
function hpkAdd(s) {
  const a = s.r() * TAU,
    q = Math.min(Math.max(W, H) / 2, 340),
    e: any = add('nian', s.x + Math.cos(a) * q, s.y + Math.sin(a) * q);
  Object.assign(e, { snatch: 1, sp: 0, dmg: 0, z: 1.35, r: e.r * 1.3, hp: e.hp * HUAPAO.hp, mhp: e.hp * HUAPAO.hp });
  s.gl.push(e);
}
export function hpkStart(s) {
  const q = h4Spot(s.r, 170, 240),
    g = h4Spot(s.r, 220, 300, q.a + Math.PI + (s.r() - 0.5) * 1.2, HUAPAO.goal);
  Object.assign(s, { x: q.x, y: q.y, gx: g.x, gy: g.y, who: null, safe: 0, gl: [], wait: [], had: false, won: 0 });
  for (let i = 0; i < HUAPAO.n; i++) hpkAdd(s);
  note('花炮落下来啦！抢到手送进终点圈', 28);
  hapSfx('tick');
}
function hpkDrop(s, x: number, y: number) {
  s.who = null;
  s.x = x;
  s.y = y;
  s.safe = 0.7;
}
export function hpkStep(s, dt: number) {
  if (s.won) return s.t - s.won > 1.6;
  s.safe = Math.max(0, s.safe - dt);
  // 被清场带走的补上
  s.gl = s.gl.filter(e => {
    if (e.hp > 0 && E.includes(e)) return true;
    if (s.who === e) hpkDrop(s, e.x, e.y);
    s.wait.push(HUAPAO.again);
    return false;
  });
  s.wait = s.wait.map(v => v - dt);
  while (s.wait.length && s.wait[0] <= 0) {
    s.wait.shift();
    hpkAdd(s);
  }
  if (s.t >= HUAPAO.drop) {
    if (!s.who && h4Dist(s) < HUAPAO.touch + 10 * size() && !(s.safe > 0.3)) {
      s.who = P;
      s.had = true;
      s.safe = HUAPAO.safe;
      say('抢到啦！快送到终点', P.x, P.y - 66, '#ffe08a', 19);
      hapSfx('get');
    }
    if (s.who && s.who !== P) {
      const e = s.who;
      // 打中它或者撞上它，花炮就掉了
      if (e.hp < s.hp || e.skw > T - 0.1 || h4Dist(e) < e.r + 22) {
        hpkDrop(s, e.x, e.y);
        e.stun = Math.max(e.stun, 1.4);
        say('掉啦！', e.x, e.y - 34, '#ffe08a', 18);
      }
    }
  }
  for (const e of s.gl) {
    const hold = s.who === e;
    if (e.stun > 0 || e.root > 0 || e.skw > T - 0.1) continue;
    const tx = s.who === P || hold ? P.x : s.x,
      ty = s.who === P || hold ? P.y : s.y,
      m = Math.hypot(tx - e.x, ty - e.y) || 1,
      // 叼着的背着你跑，跑远了就停下喘气
      v = (hold ? (m < 250 && s.t % 3 < 2.2 ? -speed() * HUAPAO.flee : 0) : HUAPAO.sp) * (e.slow > 0 ? 0.5 : 1);
    if (P.map && v > 0) mapGo(e, tx, ty, v, dt, s.who === P);
    else {
      const [vx, vy] = mapTurn(e, ((tx - e.x) / m) * v, ((ty - e.y) / m) * v);
      e.x += vx * dt;
      e.y += vy * dt;
    }
    if (s.t < HUAPAO.drop || s.safe > 0) continue;
    if ((!s.who && h4Dist(e, s.x, s.y) < e.r + 12) || (s.who === P && P.dash <= 0 && m < e.r + 18)) {
      s.who = e;
      s.hp = e.hp;
      s.safe = 0.3;
      say('叼走啦！', e.x, e.y - 34, '#ff9d94', 18);
      hapSfx('empty');
    }
  }
  if (s.who) {
    s.x = s.who.x;
    s.y = s.who.y;
  }
  if (s.who === P && h4Dist(P, s.gx, s.gy) < HUAPAO.goal) {
    s.won = s.t;
    s.who = null;
    s.x = s.gx;
    s.y = s.gy;
    coinPop(s.gx, s.gy, HUAPAO.coin, 26);
    P.pend += HUAPAO.pend;
    heal(P.mhp * HUAPAO.heal);
    moodAdd(MOOD.cai);
    note('花炮进圈，头彩是你的！', 32);
    for (const c of [GOLD, RED, '#fff']) spark(s.gx, s.gy, 16, [c], 360);
    P.shake = 0.4;
    sfx('full');
    return false;
  }
  if (s.t < HUAPAO.sec) return false;
  if (s.had) coinPop(P.x, P.y, HUAPAO.miss);
  note('花炮散场啦，下回再抢', 24);
  return true;
}
export function hpkEnd(s) {
  const mine = new Set(s.gl.filter(e => e.hp > 0));
  for (const e of mine as Set<any>) e.hp = 0;
  setE(E.filter(e => !mine.has(e)));
  s.gl = [];
}

// ---------- 滚雪球 ----------
export function sbStart(s) {
  Object.assign(s, {
    x: P.x + P.dx * 60,
    y: P.y + P.dy * 60,
    R: SNOWBALL.r0,
    vx: 0,
    vy: 0,
    roll: 0,
    hit: new Map(),
    n: 0,
    boom: 0,
  });
  mapAt(s);
  note('下雪啦！推着雪球滚起来，越滚越大', 28);
  hapSfx('get');
}
function sbHit(e, d: number) {
  if (runner(e)) hurt(e, 1, 'item', 0, 0, 1);
  else if (e.el > 2) hurt(e, (e.mhp * SNOWBALL.elite) / pw(), 'item', 0, 0, 1);
  else hurt(e, d, 'item', 0, 0, 1);
}
function sbBreak(s) {
  s.boom = s.t || 0.01;
  if (s.roll < 80) return;
  for (const e of [...E]) {
    if (e.boss || e.hp <= 0 || h4Dist(e, s.x, s.y) > SNOWBALL.burst) continue;
    if (!s.hit.has(e.id)) s.n++;
    if (e.el <= 2 || !s.hit.has(e.id)) sbHit(e, SNOWBALL.d * lvD() * 1.5);
    if (e.hp > 0) push(e, 700, 0.8);
  }
  const c = Math.min(SNOWBALL.coinMax, s.n);
  if (c) coinPop(s.x, s.y, c, c);
  heal(P.mhp * SNOWBALL.heal);
  FX.push({ k: 'wave', x: s.x, y: s.y, r: SNOWBALL.burst, t: 0, l: 0.6, c: '#ffffff' });
  spark(s.x, s.y, 40, ['#fff', '#d8ecf5'], 420);
  note(`雪球开花！撞飞 ${s.n} 只`, 30);
  P.shake = 0.5;
  sfx('boom');
}
export function sbStep(s, dt: number) {
  if (s.boom) return s.t - s.boom > 0.8;
  const reach = s.R + 18,
    d = h4Dist(s),
    ox = s.x,
    oy = s.y;
  if (d < reach) {
    const ux = d > 0.1 ? (s.x - P.x) / d : P.dx,
      uy = d > 0.1 ? (s.y - P.y) / d : P.dy;
    s.x = P.x + ux * reach;
    s.y = P.y + uy * reach;
    s.vx = clamp((s.x - ox) / (dt || 1), -300, 300);
    s.vy = clamp((s.y - oy) / (dt || 1), -300, 300);
  } else {
    // 松手后还能溜一段
    const f = Math.exp(-1.6 * dt);
    s.vx *= f;
    s.vy *= f;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  // 滚到水边、车边就停住，顺着边还能推
  if (P.map && mapOut(s, s.R * 0.5, 9, 0)) {
    s.vx *= 0.8;
    s.vy *= 0.8;
  }
  const moved = Math.hypot(s.x - ox, s.y - oy);
  s.roll += moved;
  s.R = Math.min(SNOWBALL.r1, SNOWBALL.r0 + s.roll * SNOWBALL.grow);
  if (s.R >= SNOWBALL.hitR && moved > 20 * dt)
    for (const e of [...E]) {
      if (e.boss || e.hp <= 0 || h4Dist(e, s.x, s.y) > s.R + e.r || s.t - (s.hit.get(e.id) ?? -9) < 1) continue;
      if (!s.hit.has(e.id)) s.n++;
      s.hit.set(e.id, s.t);
      sbHit(e, (SNOWBALL.d * lvD() * s.R) / SNOWBALL.r1);
      if (e.hp > 0) {
        const a = Math.atan2(e.y - s.y, e.x - s.x);
        e.kx += Math.cos(a) * 900;
        e.ky += Math.sin(a) * 900;
        e.stun = Math.max(e.stun, 0.6);
      }
      spark(e.x, e.y, 5, ['#fff'], 220);
    }
  if (s.roll >= SNOWBALL.dist || s.t >= SNOWBALL.sec) sbBreak(s);
  return false;
}

// ---------- 亲戚来串门 ----------
export function kinStart(s) {
  const n = s.r() < 0.4 ? 1 : 2,
    a = s.r() * TAU,
    asks = shuf(
      KIN_ASK.map((_, i) => i),
      s.r,
    ),
    first = (s.r() * 2) | 0;
  Object.assign(s, {
    glow: P.glow?.t ?? -1,
    L: Array.from({ length: n }, (_, i) => {
      const q = h4Spot(s.r, 210, 280, a + i * 2.4);
      return { x: q.x, y: q.y, who: (first + i) % 2, ask: asks[i], charge: 0, asked: false, happy: 0, back: '' };
    }),
  });
  note('亲戚来串门啦！走近敲锣，或放大招，震碎问题气泡', 30);
  hapSfx('get');
}
// 气泡碎了，掉红包
export function kinPop(s, k, coin: number, line?: string) {
  if (k.happy) return;
  k.happy = s.t || 0.01;
  k.back = line || KIN_ASK[k.ask][3];
  coinPop(k.x, k.y - 20, coin, 14);
  say('红包 +' + coin, k.x, k.y - 62, '#ffe08a', 19);
  spark(k.x, k.y - 80, 18, ['#fff', GOLD, RED], 260);
  sfx('evo');
  if (s.L.every(q => q.happy)) {
    heal(P.mhp * KIN.heal);
    note('亲戚高高兴兴走啦', 24);
  }
}
export function kinAsk(s, k) {
  if (k.happy) return close();
  const [q, a, b] = KIN_ASK[k.ask];
  ask(
    '亲戚问你话呢',
    `“${q}”`,
    [a, b].map(t => ({
      k: 'kin',
      n: t,
      tag: '俏皮回嘴',
      d: `逗乐了，红包 ${KIN.reply} 铜钱`,
      go: () => kinPop(s, k, KIN.reply),
    })),
    { acts: [['敲锣打个哈哈', () => (close(), kinPop(s, k, KIN.coin, '热闹！热闹！')), 1]] },
  );
}
function kinGong() {
  if (!ac) return;
  const t = ac.currentTime;
  tone(196, t, 0.9, 0.14, 'sawtooth', 185);
  tone(392, t, 0.6, 0.05, 'triangle');
}
export function kinStep(s, dt: number) {
  const roared = P.glow && P.glow.t > s.glow;
  if (roared) s.glow = P.glow.t;
  for (const k of s.L) {
    const d = h4Dist(k),
      m = d || 1;
    if (k.happy) {
      // 高高兴兴往外走
      if (P.map) mapGo(k, k.x * 2 - P.x, k.y * 2 - P.y, 90, dt);
      else {
        k.x += ((k.x - P.x) / m) * 90 * dt;
        k.y += ((k.y - P.y) / m) * 90 * dt;
      }
      continue;
    }
    if (d > 74 && s.t < KIN.sec) {
      if (P.map) mapGo(k, P.x, P.y, KIN.sp, dt, true);
      else {
        k.x += ((P.x - k.x) / m) * KIN.sp * dt;
        k.y += ((P.y - k.y) / m) * KIN.sp * dt;
      }
    }
    if (roared && Math.abs(k.x - P.x) < W / 2 && Math.abs(k.y - P.y) < H / 2)
      kinPop(s, k, KIN.coin, '这嗓门，有福气！');
    else if (d < KIN.touch && !k.asked && s.t > 0.8) {
      k.asked = true;
      hapAsk(() => kinAsk(s, k));
    } else if (d < KIN.near) {
      k.charge += dt / KIN.gong;
      if (k.charge >= 1) {
        kinGong();
        FX.push({ k: 'wave', x: P.x, y: P.y, r: KIN.near, t: 0, l: 0.5, c: GOLD });
        kinPop(s, k, KIN.coin, '锣敲得真响，喜庆！');
      }
    } else k.charge = Math.max(0, k.charge - dt);
  }
  if (s.L.every(k => k.happy && s.t - k.happy > 2.6)) return true;
  if (s.t < KIN.sec + 3) return false;
  return true;
}
