// 出怪与事件
import { ghostShare, foeGhost, foeBorn } from './foes';
import { FOE } from './foes-data';
import { foeGang } from './foes-1';
import { foeNight, foeMirror } from './foes-2';
import { W, H, mode, P, E, setE, BS, setBS, OB, setOB, T, rn, nextId, M } from './state';
import { R, pick, TAU, pct } from './util';
import { ACCT } from './happen4-data';
import { RED, GOLD } from './gfx';
import { TYPE, THREAT, LATE, FORT, DUR } from './data-world';
import { sfx } from './audio';
import { wpick } from './save';
import { spark, note, heal, ach, luck } from './stats';
import { quipTrigger } from './quips';
import { moodAdd, moodBossIn, MOOD } from './night';
import { shop, gamble, riddle } from './events';
import { happenTick } from './happen';
import { cardHp } from './card';
import { rivalTick, rivalBeat } from './rival';
import { pcTick, pcAsk } from './papercut';
import { mapFlies, mapIn, mapPut } from './map';
import { SUI } from './shansui';
import { poorIn, poorScram } from './poor4';
import { POOR, POOR_TXT } from './poor4-data';
import { endlessTick, endBossHp, endBossDmg, endDmHpMul, endDmDmgMul } from './endless';
import { nextMarketAt } from './money';
import { omenMore, omenTick } from './omen';
import { lotMore, lotTick } from './lot';

export const grow = () => {
  const m = T / 60;
  return 1 + m * 0.24 + m * m * 0.07 + m * m * m * 0.02;
};
// 困难和噩梦后半程的倍数，普通是 1
export const dfLate = (w: 'hp' | 'dmg' | 'more' | 'boss') => {
  const l = P.df.late;
  return !l || P.won ? 1 : 1 + (l[w] - 1) * Math.min(1, Math.max(0, (T - l.from) / (l.full - l.from)));
};
export function add(k, x, y, o: any = {}) {
  const [h, s, d, r, xp] = TYPE[k],
    m = T / 60,
    q = grow() * (o.el || 1) * P.df.hp * dfLate('hp') * endDmHpMul();
  if (mode === 'play') M.seen[k] = 1;
  // 有边界的图：本来要在画面外、又落到墙外的，换个城里的方向出，别被拉到眼前
  if (P.map && !mapFlies({ k }))
    [x, y] = !mapIn(x, y) && Math.hypot(x - P.x, y - P.y) > Math.hypot(W, H) / 2 ? edge() : mapPut(x, y);
  const e = {
    k,
    x,
    y,
    hp: h * q,
    mhp: h * q,
    sp: s * R(0.88, 1.12) * (1 + m * 0.03) * P.df.sp,
    dmg: d * (1 + m * 0.16) * P.df.dmg * dfLate('dmg') * endDmDmgMul(),
    r: r * (o.z || 1),
    xp,
    z: o.z || 1,
    el: o.el || 0,
    fl: 0,
    kx: 0,
    ky: 0,
    wkx: 0,
    wky: 0,
    kbc: 0,
    kbh: -1e9,
    stand: 0,
    t: R(0, 9),
    cd: R(1, 3),
    lh: 0,
    dh: 0,
    stun: 0,
    root: 0,
    slow: 0,
    id: nextId(),
    lk: luck(),
    vx: o.vx,
    vy: o.vy,
  };
  E.push(e);
  foeBorn(e);
  return e;
}
export function edge(): [number, number] {
  const a = R(0, TAU),
    q = Math.hypot(W, H) / 2 + 40;
  let x = P.x + Math.cos(a) * q,
    y = P.y + Math.sin(a) * q;
  // 靠着城墙时只从城里那几面来。没有边界的图一次就过，不多用随机数
  // 缩在墙角时能来的方向很窄，随机没碰上就挨个方向找
  for (let i = 0; i < 72 && !mapIn(x, y); i++) {
    const b = i < 24 ? R(0, TAU) : a + (i / 48) * TAU;
    x = P.x + Math.cos(b) * q;
    y = P.y + Math.sin(b) * q;
  }
  return P.map ? mapPut(x, y) : [x, y];
}
export function choose() {
  const t = T;
  if (rn.en() < ghostShare(t)) return foeGhost();
  return wpick(
    {
      nian: [10],
      bat: [t > 50 ? 5 + t / 120 : 0],
      ghost: [t > 130 ? 2 + t / 200 : 0],
      stone: [t > 210 ? (t - 150) / 130 : 0],
      bomber: [t > 300 ? 2.4 : 0],
      gao: [t > FOE.gaoAt ? FOE.gao : 0],
    },
    rn.en,
  );
}
export function bossIn(k, keep?) {
  const c = {
    xi: ['夕', 4500, 86, 15, 44],
    king: ['祟', 24000, 62, 22, 54],
    poor4: ['穷神', POOR.hp, POOR.sp, POOR.dmg, POOR.r],
    boss: ['年兽', 110000, 76, 26, 56],
    boss2: ['年兽真身', 70000, 98, 30, 56],
  }[k];
  M.seen[k] = 1;
  if (k === 'boss' && !keep && !P.won) {
    poorScram(); // 穷神还没走就把钱还了
    setE([]);
    setBS([]);
  }
  const hp = endBossHp(c[1] * P.df.hp * dfLate('hp'), grow()) * endDmHpMul() * cardHp(k),
    b = {
      k,
      n: c[0],
      boss: 1,
      fin: k === 'boss' || k === 'boss2',
      x: P.x,
      y: P.y - H / 2 - 110,
      hp,
      mhp: hp,
      sp: c[2] * P.df.sp,
      dmg: endBossDmg(c[3] * P.df.dmg * dfLate('boss')) * endDmDmgMul(),
      r: c[4],
      xp: 0,
      z: 1,
      fl: 0,
      kx: 0,
      ky: 0,
      t: 0,
      cd: 2.4,
      lh: 0,
      dh: 0,
      stun: 0,
      root: 0,
      slow: 0,
      id: nextId(),
      no: (P.bossN = (P.bossN || 0) + 1), // 本局第几个 Boss：乱窜方向按它算，每日一局人人相同
      st: 'walk',
      bt: T,
    };
  BS.push(b);
  E.push(b);
  if (k === 'poor4') poorIn(b);
  // 灶王爷吃过糖瓜，替你说了好话
  if (P.sweet) {
    P.sweet = 0;
    (b as any).sweet = 1;
    b.hp = b.mhp = hp * (1 - ACCT.sweet);
    note(`${c[0]}来了！嘴被糖瓜粘住，血少 ${pct(ACCT.sweet)}`, 30);
  } else note({ king: SUI.inNote, poor4: POOR_TXT.in }[k] || c[0] + '来了！', 34);
  moodBossIn(b);
  sfx('roar');
  P.shake = 0.8;
  if (k === 'boss' || k === 'boss2') quipTrigger('bossIn');
  return b;
}
export const ring = (n = 26, r = 300) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    add('nian', P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, { el: 1.6 });
  }
};
// 精英从哪些怪里抽：老三样、各种小鬼，7:30 以后加上镜妖。一局里抽过的先不再抽，抽完一轮再来
const MIRROR_AT = 450;
export function eliteKind() {
  const all = ['stone', 'nian', 'ghost', ...(P.foes || []), ...(T >= MIRROR_AT ? ['jing'] : [])];
  let left = all.filter(k => !(P.elGot ||= []).includes(k));
  if (!left.length) {
    P.elGot = [];
    left = all;
  }
  const k = left[(rn.en() * left.length) | 0];
  P.elGot.push(k);
  return k;
}
export function threat(k) {
  if (k === 'swarm') {
    note('蝙蝠群来了');
    const a = R(0, TAU),
      q = Math.hypot(W, H) / 2 + 60;
    for (let i = 0; i < 18 + T / 18; i++) {
      const s = R(-190, 190),
        b = q + R(0, 170);
      add('bat', P.x + Math.cos(a) * b - Math.sin(a) * s, P.y + Math.sin(a) * b + Math.cos(a) * s, {
        vx: -Math.cos(a) * 165,
        vy: -Math.sin(a) * 165,
      });
    }
  } else if (k === 'ring') {
    note('被包围了');
    ring();
  } else if (k === 'elite') {
    note('精英出现，打败它请神明');
    const k = eliteKind();
    if (k === 'jing') foeMirror();
    else add(k, ...edge(), { el: T > 440 ? 15 : T > 240 ? 11 : 6, z: 2 });
  } else if (k === 'gang') foeGang();
  else if (k === 'night') foeNight();
  else if (k === 'mirror') foeMirror();
  else bossIn(k);
}
export function fortune(k) {
  if (k === 'snow') {
    P.wx = { k, t: DUR.wx };
    note('下雪了！越跑越快，刹不住脚');
    return;
  }
  if (k === 'mid') {
    P.wx = { k, t: DUR.wx };
    note('子时到，妖怪更凶，经验翻倍');
    return;
  }
  const a = rn.ev() * TAU,
    o = { k, x: P.x + Math.cos(a) * 290, y: P.y + Math.sin(a) * 290, t: 0, l: 45, p: 0 };
  OB.push(o);
  note({ cai: '采青！站进圈里撑 8 秒', market: '年货摊开张了', gamble: '灶王爷摆了赌局', riddle: '有人挂出了灯谜' }[k]);
}
const ENDLESS_THREAT = ['swarm', 'ring', 'elite', 'elite', 'xi', 'king', 'poor4'];
// 出怪和定时事件
function spawnTick(dt) {
  P.spawn -= dt;
  const fin = BS.some(b => b.fin),
    cai = OB.some(o => o.k === 'cai' && o.on);
  const cap =
    Math.min(330, (9 + T * 0.36 + Math.max(0, T - 300) * 0.5) * dfLate('more')) * (fin ? 0.35 : 1) * (cai ? 1.35 : 1);
  if (P.spawn <= 0) {
    P.spawn = cai ? 0.2 : 0.32;
    const late = P.won ? 0 : Math.min(1, Math.max(0, (T - LATE.from) / (LATE.full - LATE.from))),
      n =
        ((1 + T / 95 + Math.max(0, T - 300) / 55) *
          (1 + LATE.more * late) *
          dfLate('more') *
          Math.min(omenMore(), lotMore())) |
        0;
    for (let i = 0; i < n && E.length < cap; i++) add(choose(), ...edge());
  }
  const ev = THREAT[P.th],
    at = ev ? ev[0] : P.won ? P.wonAt + (P.th - THREAT.length + 1) * 32 : 1e9;
  if (T >= at) {
    P.th++;
    threat(ev ? ev[1] : ENDLESS_THREAT[(rn.en() * ENDLESS_THREAT.length) | 0]);
  }
  // 通关后奇遇照旧每 55 秒一次，年货摊单独按 3 分钟整点来
  const f = FORT[P.fo] ?? (P.won ? P.wonAt + (P.fo - FORT.length + 1) * 55 : 1e9),
    bag = P.fo < FORT.length ? P.bag : P.bag.filter(k => k !== 'market'),
    evk = bag[P.fo % bag.length];
  if (P.won && T >= (P.mkAt ||= nextMarketAt(P.wonAt))) {
    fortune('market');
    P.mkAt = nextMarketAt(T);
  }
  // 灶王爷记账时，他的赌局晚点摆
  if (T >= f && !(P.hap?.cur?.k === 'account' && evk === 'gamble')) {
    fortune(evk);
    P.fo++;
  }
}
export function director(dt) {
  endlessTick(dt, bossIn);
  if (mode !== 'play' || P.winT > 0) return;
  if (!P.labNoSpawn) {
    spawnTick(dt);
    omenTick();
    lotTick();
  }
  happenTick(dt);
  pcTick(dt);
  rivalTick(dt);
  if (P.wx && (P.wx.t -= dt) <= 0) P.wx = null;
  for (const o of OB) {
    o.t += dt;
    const m = Math.hypot(o.x - P.x, o.y - P.y);
    if (o.k === 'cai') {
      o.on = m < 95;
      if (o.on) {
        if (!o.tug) o.p += dt; // 隔壁村的狮子在场时，进度由 rival.ts 拉锯
        if (o.p >= 8) {
          o.done = 1;
          P.cai++;
          P.pend += 2;
          P.money += 25;
          heal(25);
          note('采青成功！', 34);
          moodAdd(MOOD.cai);
          sfx('evo');
          spark(o.x, o.y - 60, 40, [RED, GOLD, '#8cc95f'], 380);
          rivalBeat(o);
          if (P.cai >= 3) ach('cai');
        }
      }
    } else if (m < 62 && !o.gone) {
      o.done = 1;
      if (o.k === 'papercut') pcAsk();
      else P.q.push({ market: shop, gamble: gamble, riddle: riddle }[o.k]);
    }
  }
  setOB(OB.filter(o => !o.done && o.t < o.l));
}
