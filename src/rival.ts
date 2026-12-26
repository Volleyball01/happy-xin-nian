// 隔壁村的狮子：黑面白须，采青时翻墙进来抢圈。一局最多来三次，记得你怎么对它。这里只有规则、数值和声音，绘制在 rival-draw.ts。
// 帮过它或让过它，年兽来时它跳下来帮忙；头两次都撞它，第三次师徒三头来踢馆。
// 随机用 rn.ev 派生的本局序列，每日一局人人相同。
import { W, P, E, BS, OB, AL, T, FX, rn, M } from './state';
import { TAU, clamp } from './util';
import { GOLD } from './gfx';
import { FORT } from './data-world';
import { ac, tone } from './audio';
import { mul } from './save';
import { note, near, spark, size } from './stats';
import { hurt, push, lvD } from './combat';
import { add, bossIn } from './spawn';

// 数值都在这里
export const RIV = {
  max: 3, // 一局最多来几次
  after: 1.5, // 玩家在圈里撑了这么久，它才来
  wait: 14, // 或者采青摆出来这么久
  need: 8, // 采青要撑几秒（和 spawn.ts 一致）
  ring: 95, // 圈的半径（和 spawn.ts 一致）
  // 两头都在圈里时，玩家每秒领先多少：第一次、第二次、第三次、有交情
  both: [0.65, 0.4, 0.3],
  pal: 0.8,
  mate: 0.2, // 踢馆时每多一个徒弟在圈里，玩家少这么多
  help1: 0.2, // 圈里每有一个帮手（分身、官兵、街坊），玩家多这么多，最多算三个
  solo: [0.5, 0.65, 0.8], // 圈里只有它时，它每秒走多少
  walk: 150,
  dmg: 24, // 顺手打妖怪
  cd: 0.6,
  bump: [5, 4, 4], // 隔多久顶你一下
  shove: 88, // 顶开多远
  ko: 2.6, // 被撞出圈后晕多久
  lives: [3, 2], // 师父、徒弟被撞几次就认输
  stuck: 4, // 被缠住多久后自己挣脱
  grab: 5, // 几只小年兽缠住它
  save: 3, // 帮它打跑几只算人情
  close: 125, // 要走到这么近。它被缠在圈外，去帮忙就得离开圈
  // 踢馆赢了的彩头
  prize: { money: 40, pend: 1 },
  // 年兽战帮忙：力度参考官兵，对年兽打折
  help: { sec: 40, dmg: 80, cd: 0.35, big: 120, bigR: 125, bigCd: 2.6, boss: 0.12 },
};
export const RIV_TXT = {
  in: ['隔壁村的狮子也来采青！', '隔壁村的狮子又来了！'],
  inPal: '老朋友又来采青啦',
  first: '隔壁村的狮子来抢青！翻滚撞开它，或帮它打妖怪交个朋友',
  gang: '踢馆！隔壁村师徒三头来了',
  hi: ['借个青，不介意吧？', '这回可不让你！', '上回撞我，还记着呢！', '友谊第一，比赛第二！', '今天要讨个说法！'],
  ouch: ['哎哟！', '你撞我！', '我的须！'],
  bump: ['让一让！', '借过借过！', '挤一挤！'],
  thanks: '谢啦，这份情我记着！',
  free: '呼，总算脱身了',
  yield: '承让承让！',
  even: '赢你一回，扯平！',
  good: '好身手，服了！',
  mad: ['你等着，下回再来！', '气死我了，叫徒弟去！'],
  beat: '服了服了，彩头归你！',
  quit: '不玩了不玩了！',
  pal: '人情记下了：年兽来了，它会来帮你',
  gangSoon: '撞了它两回，下次它要带徒弟来踢馆',
  help: '墙头响起另一套锣鼓！',
  helpHi: '说好的，我来帮你！',
  helpBye: '我歇口气，看你的了！',
};
export type Lion = {
  k: 'rival';
  i: number; // 0 是师父
  z: number;
  x: number;
  y: number;
  st: 'jump' | 'stuck' | 'ring' | 'ko' | 'bow' | 'talk' | 'out' | 'help';
  t: number;
  from: number[]; // 跳进来、跳出去的起点和落点
  to: number[];
  next: Lion['st'];
  face: number;
  vx: number;
  vy: number;
  cd: number;
  cd2: number;
  bump: number;
  wind: number; // 要顶人的预兆
  lunge: number;
  hit: number; // 刚挥出一下
  hits: number; // 这次被撞了几回
  walk: number;
  slot: number;
  say: { s: string; t: number } | null;
};
type Rival = {
  r: () => number;
  visits: number;
  ram: number; // 有几次来访被撞过
  friend: boolean;
  gang: boolean;
  o: any; // 正在抢的那个采青
  L: Lion[];
  grab: any[];
  hitNow: number; // 这次来访撞了它几下
  helpT: number; // 年兽战里还能帮多久；0 是没来
  helpAt: number;
  helpNo: boolean; // 这一场已经帮过了
  shove: { x: number; y: number; t: number } | null;
  last: number;
};

function rivState(): Rival {
  if (P.rv) return P.rv;
  const r = mul((rn.ev() * 4294967296) | 0);
  // 后两次采青排到前面，年兽来之前三次都碰得上；年货摊固定的位置不能动
  if (T < FORT[0] && Array.isArray(P.bag) && P.bag.length >= 12) {
    const slots = [0, 1, 3, 4, 6, 7],
      want = [6, 7];
    for (const w of want) {
      if (P.bag[w] === 'cai') continue;
      const k = P.bag.findIndex((q, i) => slots.includes(i) && q === 'cai' && !want.includes(i));
      if (k >= 0) [P.bag[w], P.bag[k]] = [P.bag[k], P.bag[w]];
    }
  }
  return (P.rv = {
    r,
    visits: 0,
    ram: 0,
    friend: false,
    gang: false,
    o: null,
    L: [],
    grab: [],
    hitNow: 0,
    helpT: 0,
    helpAt: 0,
    helpNo: false,
    shove: null,
    last: T,
  });
}
const rivSay = (a: Lion, s: string) => (a.say = { s, t: 0 });
const rivPick = (s: Rival, l: string[]) => l[(s.r() * l.length) | 0];
const rivFin = () => BS.some(b => b.fin && b.hp > 0);
const rivLion = (i: number, side: number, to: number[], next: Lion['st']): Lion => ({
  k: 'rival',
  i,
  z: i ? 0.78 : 1.12,
  x: P.x + side * (W / 2 + 50),
  y: to[1] - 90,
  st: 'jump',
  t: -i * 0.18,
  from: [P.x + side * (W / 2 + 50), to[1] - 90],
  to,
  next,
  face: -side,
  vx: 0,
  vy: 0,
  cd: 0.4,
  cd2: 1.2,
  bump: 3,
  wind: 0,
  lunge: 0,
  hit: 0,
  hits: 0,
  walk: 0,
  slot: i * 2.1,
  say: null,
});

// ---------- 来抢青 ----------
function rivalIn(s: Rival, o) {
  const v = ++s.visits;
  s.gang = v >= RIV.max && s.ram >= RIV.max - 1 && !s.friend;
  s.o = o;
  s.hitNow = 0;
  o.riv = v;
  o.tug = 1;
  o.q = 0;
  const side = o.x >= P.x ? 1 : -1,
    // 第一次必定被缠住：让新玩家先多占一会儿，也教会他可以帮忙
    caught = !s.gang && !s.friend && (v === 1 || s.r() < 0.5);
  s.L = Array.from({ length: s.gang ? 3 : 1 }, (_, i) =>
    rivLion(
      i,
      side,
      caught ? [o.x + side * 145, o.y - 185] : [o.x + side * (62 - i * 8), o.y + [0, -48, 48][i]],
      caught ? 'stuck' : 'ring',
    ),
  );
  rivSay(s.L[0], RIV_TXT.hi[s.gang ? 4 : s.friend ? 3 : v === 1 ? 0 : s.ram ? 2 : 1]);
  // 头一回见到，说清楚能怎么对付它
  if (!M.seen.rivalTip) {
    if (!P.lab) M.seen.rivalTip = 1;
    note(RIV_TXT.first, 24);
  } else note(s.gang ? RIV_TXT.gang : s.friend ? RIV_TXT.inPal : RIV_TXT.in[v > 1 ? 1 : 0], 30);
  rivalSfx(s.gang ? 'gang' : 'in');
}
function rivFree(s: Rival) {
  for (const e of s.grab) if (e.hp > 0) e.held = 0;
  s.grab = [];
}
// 这次来访有了结果。how：lost 它抢到了，beat 玩家采到了，quit 被撞服了
function rivDone(s: Rival, how: 'lost' | 'beat' | 'quit') {
  const rammed = s.hitNow > 0,
    a = s.L[0];
  if (rammed) s.ram++;
  rivFree(s);
  if (s.o) s.o.tug = 0;
  s.o = null;
  if (!a) return;
  if (how === 'lost') {
    if (!rammed && !s.friend) {
      s.friend = true;
      note(RIV_TXT.pal, 24);
    }
    rivSay(a, rammed ? RIV_TXT.even : RIV_TXT.yield);
  } else if (s.gang) {
    P.money += RIV.prize.money;
    P.pend += RIV.prize.pend;
    note(`踢馆赢了！多得 ${RIV.prize.money} 铜钱、多选 ${RIV.prize.pend} 次强化`, 26);
    rivSay(a, RIV_TXT.beat);
  } else if (rammed && !s.friend) {
    rivSay(a, RIV_TXT.mad[Math.min(1, s.ram - 1)]);
    if (s.ram >= 2 && s.visits === RIV.max - 1) note(RIV_TXT.gangSoon, 24);
  } else rivSay(a, how === 'quit' ? RIV_TXT.quit : RIV_TXT.good);
  s.gang = false;
  for (const l of s.L)
    if (l.st !== 'out') {
      l.st = how === 'lost' && !l.i ? 'bow' : 'talk';
      l.t = 0;
      l.wind = l.lunge = 0;
    }
}
// 玩家采到了，由 director() 调用
export function rivalBeat(o) {
  if (P.rv?.o === o) rivDone(P.rv, 'beat');
}
const rivOut = (a: Lion) => {
  const side = a.x >= P.x ? 1 : -1;
  a.st = 'out';
  a.t = 0;
  a.from = [a.x, a.y];
  a.to = [P.x + side * (W / 2 + 90), a.y - 110];
  a.face = side;
};

// 圈里的拉锯：一根进度条，玩家的 o.p 和它的 o.q 此消彼长
function rivTug(s: Rival, dt: number) {
  const o = s.o,
    me = Math.hypot(o.x - P.x, o.y - P.y) < RIV.ring,
    them = s.L.filter(a => a.st === 'ring' && Math.hypot(a.x - o.x, a.y - o.y) < RIV.ring).length,
    v = Math.min(RIV.max, o.riv) - 1,
    pals = Math.min(
      3,
      [...AL, ...(P.clone ? [P.clone] : [])].filter(a => Math.hypot(a.x - o.x, a.y - o.y) < RIV.ring).length,
    );
  let d = me ? 1 : 0;
  if (them) d = me ? (s.friend ? RIV.pal : RIV.both[v]) - RIV.mate * (them - 1) + RIV.help1 * pals : -RIV.solo[v];
  d *= dt;
  if (d > 0) {
    const k = Math.min(o.q, d);
    o.q -= k;
    o.p += d - k;
  } else {
    const k = Math.min(o.p, -d);
    o.p -= k;
    o.q += -d - k;
  }
  o.lead = them && me ? 2 : them ? 1 : 0;
  o.l = Math.max(o.l, Math.min(100, o.t + 10)); // 正抢着呢，先别收摊
  if (o.q >= RIV.need) {
    o.done = 1;
    rivDone(s, 'lost');
    rivalSfx('win');
  }
}

// ---------- 一头狮子的动作 ----------
const rivGo = (a: Lion, x: number, y: number, v: number, dt: number, reach = 4) => {
  const dx = x - a.x,
    dy = y - a.y,
    m = Math.hypot(dx, dy) || 1;
  if (m <= reach) return ((a.walk = 0), m);
  const k = Math.min(m, v * dt);
  a.x += (dx / m) * k;
  a.y += (dy / m) * k;
  a.walk += dt;
  if (Math.abs(dx) > 6) a.face = Math.sign(dx);
  return m;
};
function rivHit(a: Lion, r: number, d: number, boss: number) {
  near(a.x, a.y, r, e => {
    if (e.held) return;
    hurt(e, d * lvD() * (e.boss ? boss : 1), 'rival', (e.x - a.x) * 3, (e.y - a.y) * 3, 1);
  });
}
function rivRing(s: Rival, a: Lion, dt: number) {
  const o = s.o;
  if (!o) return;
  const d = Math.hypot(P.x - a.x, P.y - a.y) || 1;
  if (a.lunge > 0) {
    a.lunge -= dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    // 翻滚躲得开；顶到了只推开，不掉血
    if (d < 42 && P.dash <= 0) {
      a.lunge = 0;
      s.shove = { x: a.vx / 430, y: a.vy / 430, t: 0.2 };
      P.shake = Math.max(P.shake, 0.12);
      if (!a.i) rivSay(a, rivPick(s, RIV_TXT.bump));
      rivalSfx('bump');
    }
    return;
  }
  if (a.wind > 0) {
    if ((a.wind -= dt) <= 0) {
      a.lunge = 0.24;
      a.vx = ((P.x - a.x) / d) * 430;
      a.vy = ((P.y - a.y) / d) * 430;
    }
    return;
  }
  // 站在圈里离玩家远一点的那边
  const far = Math.atan2(o.y - P.y, o.x - P.x) + a.slot;
  rivGo(a, o.x + Math.cos(far) * 46, o.y + Math.sin(far) * 40, RIV.walk, dt, 10);
  if ((a.cd -= dt) <= 0) {
    a.cd = RIV.cd;
    a.hit = 0.2;
    rivHit(a, 62, RIV.dmg, RIV.help.boss);
  }
  const both = Math.hypot(o.x - P.x, o.y - P.y) < RIV.ring;
  if (both && !s.friend && (a.bump -= dt) <= 0 && d < 150) {
    a.bump = RIV.bump[Math.min(RIV.max, o.riv) - 1] * (0.85 + 0.3 * s.r()) + a.i;
    a.wind = 0.5;
    a.face = Math.sign(P.x - a.x) || 1;
  }
}
function rivStuck(s: Rival, a: Lion) {
  if (!s.grab.length && a.t < 0.1) {
    for (let i = 0; i < RIV.grab; i++) {
      const e: any = add('nian', a.x, a.y);
      e.held = 1;
      s.grab.push(e);
    }
    rivalSfx('stuck');
  }
  s.grab.forEach((e, i) => {
    const q = (i / RIV.grab) * TAU + a.t * 0.8;
    e.x = a.x + Math.cos(q) * 36;
    e.y = a.y + 4 + Math.sin(q) * 28;
    e.kx = e.ky = 0;
  });
  const gone = s.grab.filter(e => e.hp <= 0).length;
  if (gone >= RIV.save) {
    // 走近了才算人情，远处的流弹不算
    if (Math.hypot(a.x - P.x, a.y - P.y) < RIV.close) {
      rivSay(a, RIV_TXT.thanks);
      if (!s.friend) note(RIV_TXT.pal, 24);
      s.friend = true;
      rivalSfx('pal');
    } else rivSay(a, RIV_TXT.free);
  } else if (a.t < RIV.stuck) return;
  else rivSay(a, RIV_TXT.free);
  rivFree(s);
  near(a.x, a.y, 90, e => push(e, 200, 0.4));
  a.st = s.o ? 'ring' : 'talk';
  a.t = 0;
}
function rivStep(s: Rival, a: Lion, dt: number) {
  a.t += dt;
  a.hit = Math.max(0, a.hit - dt);
  if (a.say && (a.say.t += dt) > 2.6) a.say = null;
  if (a.st === 'jump' || a.st === 'out') {
    const q = clamp(a.t / 0.75, 0, 1);
    a.x = a.from[0] + (a.to[0] - a.from[0]) * q;
    a.y = a.from[1] + (a.to[1] - a.from[1]) * q;
    if (q >= 1 && a.st === 'jump') {
      a.st = a.next === 'ring' && !s.o ? 'talk' : a.next;
      a.t = 0;
      spark(a.x, a.y + 26, 8, ['#fff', GOLD], 160);
    }
    return;
  }
  // 翻滚撞飞
  if (P.dash > 0 && ['ring', 'stuck'].includes(a.st) && Math.hypot(a.x - P.x, a.y - P.y) < 26 * size() + 24) {
    if (a.st === 'stuck') rivFree(s);
    a.st = 'ko';
    a.t = 0;
    a.vx = P.dx * 760;
    a.vy = P.dy * 760;
    a.wind = a.lunge = 0;
    a.hits++;
    s.hitNow++;
    P.shake = Math.max(P.shake, 0.2);
    spark(a.x, a.y, 16, [GOLD, '#fff'], 280);
    rivSay(a, rivPick(s, RIV_TXT.ouch));
    rivalSfx('ram');
    return;
  }
  if (a.st === 'stuck') rivStuck(s, a);
  else if (a.st === 'ring') rivRing(s, a, dt);
  else if (a.st === 'ko') {
    const k = Math.exp(-dt * 4);
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vx *= k;
    a.vy *= k;
    if (a.t < RIV.ko) return;
    a.t = 0;
    if (!s.o) a.st = 'talk';
    else if (a.hits >= RIV.lives[a.i ? 1 : 0]) {
      if (s.L.some(q => q !== a && !['out', 'talk'].includes(q.st))) {
        rivSay(a, RIV_TXT.quit);
        a.st = 'talk';
      } else rivDone(s, 'quit');
    } else a.st = 'ring';
  } else if (a.st === 'bow') {
    if (a.t > 2.4) rivOut(a);
  } else if (a.st === 'talk') {
    if (a.t > 1.5 + a.i * 0.15) rivOut(a);
  } else if (a.st === 'help') rivHelp(s, a, dt);
}

// ---------- 年兽来了，来帮忙 ----------
function rivHelp(s: Rival, a: Lion, dt: number) {
  s.helpT -= dt;
  if (s.helpT <= 0 || !rivFin()) {
    if (rivFin()) rivSay(a, RIV_TXT.helpBye);
    s.helpT = 0;
    a.st = 'talk';
    a.t = 0;
    return;
  }
  const H = RIV.help;
  let e = BS.find(b => b.fin && b.hp > 0 && Math.hypot(b.x - P.x, b.y - P.y) < 440),
    best = 320 ** 2;
  if (!e)
    for (const o of E) {
      const d = (o.x - a.x) ** 2 + (o.y - a.y) ** 2;
      if (o.hp > 0 && d < best && Math.hypot(o.x - P.x, o.y - P.y) < 420) {
        best = d;
        e = o;
      }
    }
  const m = rivGo(
      a,
      e ? e.x : P.x + 80 * -P.face,
      e ? e.y : P.y + 10,
      Math.hypot(a.x - P.x, a.y - P.y) > 460 ? 620 : 320,
      dt,
      e ? 30 + e.r : 12,
    ),
    close = e && m < 60 + e.r;
  a.cd -= dt;
  a.cd2 -= dt;
  if (!close) return;
  if (a.cd <= 0) {
    a.cd = H.cd;
    a.hit = 0.2;
    rivHit(a, 66, H.dmg, H.boss);
  }
  if (a.cd2 <= 0) {
    a.cd2 = H.bigCd;
    FX.push({ k: 'wave', x: a.x, y: a.y, r: H.bigR, t: 0, l: 0.45, c: '#fff' });
    rivHit(a, H.bigR, H.big, H.boss);
    near(a.x, a.y, H.bigR, o => {
      if (!o.boss) o.stun = Math.max(o.stun || 0, 0.8);
    });
  }
}

// 每帧由 director() 调用
export function rivalTick(dt: number) {
  const s = rivState();
  if (Math.abs(T - s.last) > 2) {
    // 练功房跳时间：人散了，交情还在
    rivFree(s);
    s.L = [];
    s.o = null;
  }
  s.last = T;
  const fin = rivFin();
  if (s.o && (s.o.done || !OB.includes(s.o))) {
    // 采青到点收走了：这次不分输赢
    rivFree(s);
    s.o = null;
    for (const a of s.L)
      if (a.st !== 'out') {
        a.st = 'talk';
        a.t = 0;
      }
  }
  if (fin) {
    if (s.o) {
      s.o.tug = 0;
      rivFree(s);
      s.o = null;
      s.L.forEach(rivOut);
    }
    if (s.friend && !s.helpNo) {
      s.helpNo = true;
      s.helpAt = T + 3;
    }
    if (s.helpAt && T >= s.helpAt) {
      s.helpAt = 0;
      s.helpT = RIV.help.sec;
      const side = BS.find(b => b.fin).x >= P.x ? -1 : 1;
      s.L = [rivLion(0, side, [P.x + side * 90, P.y - 10], 'help')];
      rivSay(s.L[0], RIV_TXT.helpHi);
      note(RIV_TXT.help, 32);
      rivalSfx('gang');
    }
  } else {
    s.helpAt = 0;
    s.helpNo = false;
    if (!s.o && !s.L.length && s.visits < RIV.max) {
      const o = OB.find(q => q.k === 'cai' && !q.riv && !q.done && (q.p >= RIV.after || q.t > RIV.wait || q.now));
      if (o) rivalIn(s, o);
    }
  }
  for (const a of s.L) rivStep(s, a, dt);
  s.L = s.L.filter(a => a.st !== 'out' || a.t < 0.75);
  if (s.shove) {
    const q = s.shove;
    if (!(P.dash > 0)) {
      P.x += (q.x * RIV.shove * dt) / 0.2;
      P.y += (q.y * RIV.shove * dt) / 0.2;
    }
    if ((q.t -= dt) <= 0) s.shove = null;
  }
  if (s.o) rivTug(s, dt);
}
// 画面里要按前后遮挡排队的狮子
export const rivalList = (): Lion[] => P.rv?.L || [];
export function rivalStop() {
  const s: Rival = P?.rv;
  if (!s) return;
  rivFree(s);
  if (s.o) s.o.tug = 0;
  Object.assign(s, { L: [], o: null, shove: null, helpT: 0, helpAt: 0 });
}

// 暂停面板里一句话说清现在的交情
export function rivalLine() {
  const s: Rival = P.rv;
  if (!s || !s.visits) return '';
  if (s.friend) return `它欠你人情：年兽来了，它会来帮你打 ${RIV.help.sec} 秒`;
  if (s.ram >= 2) return s.visits < RIV.max ? '撞了它两回，下次它带两个徒弟来踢馆，赢了彩头更多' : '你把它撞服了';
  const how = `在它被妖怪缠住时走近打跑 ${RIV.save} 只，或者让它采一回`;
  return s.visits < RIV.max
    ? `${s.ram ? '撞过它一回，再撞一回它就带徒弟来踢馆。想和好：' : '还没什么交情。想让它来帮忙打年兽：'}${how}`
    : '打过照面，没攒下交情';
}

// ---------- 练功房 ----------
export function rivalForce(k: 'visit' | 'gang' | 'help') {
  if (P.winT > 0) return false;
  const s = rivState();
  if (k === 'help') {
    rivalStop();
    s.friend = true;
    s.helpNo = false;
    if (!rivFin()) bossIn('boss');
    return true;
  }
  if (rivFin()) return false;
  rivalStop();
  for (const o of OB) if (o.k === 'cai') o.done = 1;
  s.friend = false;
  s.visits = s.ram = k === 'gang' ? RIV.max - 1 : 0;
  OB.push({ k: 'cai', x: P.x + 190, y: P.y, t: 0, l: 45, p: 0, now: 1 });
  return true;
}

// ---------- 声音：另一套锣鼓，比院里的更脆 ----------
export function rivalSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime,
    drum = (d: number, hi = false) => {
      tone(hi ? 330 : 165, t + d, 0.12, 0.2, 'sine', hi ? 180 : 70);
      tone(hi ? 1800 : 900, t + d, 0.03, 0.04, 'square', 400);
    },
    clang = (d: number) => {
      for (const f of [1180, 1730, 2540]) tone(f, t + d, 0.28, 0.025, 'square', f * 0.98);
    };
  if (k === 'in') [0, 0.14, 0.28, 0.35, 0.42].forEach((d, i) => drum(d, i > 2));
  if (k === 'gang') {
    [0, 0.12, 0.24, 0.36, 0.42, 0.48, 0.66, 0.78, 0.9].forEach((d, i) => drum(d, i % 3 === 2));
    for (const d of [0, 0.36, 0.66, 0.9]) clang(d);
  }
  if (k === 'ram') {
    drum(0);
    clang(0);
  }
  if (k === 'bump') drum(0, true);
  if (k === 'stuck') tone(420, t, 0.3, 0.07, 'triangle', 260);
  if (k === 'pal')
    [72, 76, 79, 84].forEach((n, i) => tone(440 * 2 ** ((n - 69) / 12), t + i * 0.07, 0.3, 0.07, 'triangle'));
  if (k === 'win') {
    [0, 0.6, 1.2].forEach(d => drum(d + 0.2, true));
    clang(0.2);
  }
}
