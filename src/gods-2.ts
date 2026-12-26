// 孙悟空、孟婆、阎王、太上老君：规则。画面在 gods-2-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P, E, BS, FX, W, H, rn, setEB, setHZ } from './state';
import { GD, WK, LJ } from './gods-data';
import { WP, PS, SK, UP, WP_MAX, DUMP_HP, evoName } from './data-gear';
import { sfx } from './audio';
import { near, onScreen, area, note, say, spark, maxChg } from './stats';
import { hurt, push, lvD } from './combat';
import { wOpt, evoOpt } from './upgrades';
import { ask, close } from './panel';
import { slots } from './hud';
import { shuf } from './save';
import { over } from './results';
import { mapAt } from './map';
import { wkGround, wkTop, mpTop, ywTop, ywScreen, ljGround, ljTop } from './gods-2-draw';
import type { GodRule, GodSt } from './gods';

// ---------- 孙悟空 ----------
// 这一记总伤害：按这件武器现在的单下伤害乘“几发”，再乘 mul；进化过的按满级再加六成
export function wkPower(k: string) {
  if (k === 'staff') return 90 * GD.wukong.mul * lvD();
  const ev = P.evo[k],
    L = ev ? WP_MAX - 1 : P.wp[k] - 1,
    w: any = WP[k],
    n = w.num && k !== 'ironI' && k !== 'skewer' && k !== 'lantern' ? Math.max(3, w.num[L]) : 3;
  return w.dmg[L] * n * (ev ? 1.6 : 1) * GD.wukong.mul * lvD();
}
// 妖怪最扎堆的地方：抽十几只当中心数邻居，Boss 也算一个候选
function wkSpot() {
  const c = E.filter(e => e.hp > 0 && onScreen(e)),
    step = Math.max(1, Math.floor(c.length / 14)),
    pool = c.filter((_, i) => i % step === 0).concat(BS.filter(b => b.hp > 0 && onScreen(b)));
  let best = null,
    n = -1;
  for (const e of pool) {
    let m = 0;
    near(e.x, e.y, 100, o => (m += o.boss ? 8 : 1));
    if (m > n) {
      n = m;
      best = e;
    }
  }
  return best ? { x: best.x, y: best.y } : { x: P.x + (P.face || 1) * 150, y: P.y };
}
// 来源用 'god'：这是神明打的，不算进武器的伤害统计，也不让连锁、定身再滚雪球
function wkHit(a, e, d: number, fx: number, fy: number, f = 200) {
  if (a.hit.has(e.id)) return;
  a.hit.add(e.id);
  const q = Math.atan2(e.y - fy, e.x - fx);
  hurt(e, d, 'god', Math.cos(q) * f, Math.sin(q) * f, 1);
}
const wkRound = (a, x: number, y: number, r: number, d: number, f?: number) =>
  near(x, y, r, e => wkHit(a, e, d, x, y, f));
function wkLine(a, len: number, w: number) {
  const c = Math.cos(a.a),
    s = Math.sin(a.a);
  near(a.px + (c * len) / 2, a.py + (s * len) / 2, len / 2 + w, e => {
    const dx = e.x - a.px,
      dy = e.y - a.py,
      along = dx * c + dy * s;
    if (along > -20 && along < len && Math.abs(dy * c - dx * s) < w + e.r) wkHit(a, e, a.d, a.px, a.py, 320);
  });
}
function wkAttack(a, dt: number) {
  const was = a.t;
  a.t += dt;
  const k = a.k,
    c: any = WK[k],
    at = (t: number) => was < t && a.t >= t,
    boomFx = (x, y, r, col) => {
      FX.push({ k: 'boom', x, y, r, t: 0, l: 0.4, c: col });
      spark(x, y, 14, ['#ffd75e', '#fff', '#c9252d'], 280);
      sfx('boom');
      P.shake = Math.max(P.shake, 0.18);
    };
  if (k === 'staff') {
    // 从面朝的方向起抡一整圈，棒扫到哪打到哪
    const swept = Math.min(1, Math.max(0, (a.t - 0.25) / 0.45)) * 6.2832;
    a.px = P.x;
    a.py = P.y;
    if (at(0.25)) sfx('swish');
    if (swept > 0)
      near(P.x, P.y, c.r * area(), e => {
        const q = (Math.atan2(e.y - P.y, e.x - P.x) - a.a + 12.5664) % 6.2832;
        if (q <= swept) wkHit(a, e, a.d, P.x, P.y, 600);
      });
  } else if (k === 'gong') {
    a.px = P.x;
    a.py = P.y;
    c.r.forEach((r, i) => {
      if (!at(c.t + i * c.gap)) return;
      a.hit.clear();
      wkRound(a, P.x, P.y, r * area(), a.d / 2, 520);
      FX.push({ k: 'wave', x: P.x, y: P.y, r: r * area(), t: 0, l: 0.45, c: '#ffd35e' });
      sfx('gong');
    });
  } else if (k === 'lantern') {
    const q = (a.t - c.t) / c.sec;
    if (q >= 0 && q <= 1) {
      const ang = a.a + q * 6.2832;
      a.lx = P.x + Math.cos(ang) * c.orbit * area();
      a.ly = P.y + Math.sin(ang) * c.orbit * area();
      wkRound(a, a.lx, a.ly, c.r * area(), a.d, 420);
    }
    if (at(c.t)) sfx('swish');
  } else if (k === 'censer') {
    for (let i = 0; i < c.n; i++)
      if (at(c.t + i * c.gap)) {
        a.hit.clear();
        wkRound(a, a.x, a.y, c.r * area(), a.d / 3, 60);
        if (!i) boomFx(a.x, a.y, 70, '#a9c7b8');
      }
  } else if (at(c.t)) {
    if (k === 'scissors' || k === 'skewer') {
      wkLine(a, c.len * area(), c.w * area());
      sfx('swish');
      P.shake = Math.max(P.shake, 0.15);
    } else if (k === 'ironI') {
      near(a.px, a.py, c.r * area(), e => {
        const q = Math.atan2(e.y - a.py, e.x - a.px) - a.a;
        if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < c.half) wkHit(a, e, a.d, a.px, a.py, 260);
      });
      sfx('boom');
    } else {
      wkRound(a, a.x, a.y, c.r * area(), a.d, 260);
      if (k === 'thunder') {
        near(a.x, a.y, c.r * area(), e => !e.boss && (e.stun = Math.max(e.stun, 0.8)));
        sfx('zap');
      }
      boomFx(a.x, a.y, c.r * area(), k === 'thunder' ? '#fff2a8' : '#f0762c');
    }
  }
}
// 变：轮流挑一件带着的武器
function wkChange(o) {
  const list = Object.keys(P.wp),
    k = list.length ? list[o.i++ % list.length] : 'staff',
    spot = wkSpot();
  o.atk = {
    k,
    t: 0,
    z: area(), // 画面按它放大，和判定一样大
    x: spot.x,
    y: spot.y,
    px: P.x,
    py: P.y,
    a: k === 'staff' ? (P.face < 0 ? Math.PI : 0) : Math.atan2(spot.y - P.y, spot.x - P.x),
    d: wkPower(k),
    hit: new Set(),
  };
  say(k === 'staff' ? '金箍棒！' : `变！大${WP[k].n}`, P.x, P.y - 70, '#ffe08a', 24);
  spark(o.x, o.y, 12, ['#fff', '#ffd75e'], 180);
  sfx('pop');
}
function wkStart(s: GodSt) {
  if (s.o.i === undefined) s.o = { i: 0, cd: 1.1, atk: null, x: P.x - 55 * (P.face || 1), y: P.y };
  note('齐天大圣来也！');
  sfx('whistle');
}
function wkStep(s: GodSt, dt: number) {
  const o = s.o,
    f = Math.min(1, dt * 6);
  o.x += (P.x - 55 * (P.face || 1) - o.x) * f;
  o.y += (P.y - 4 - o.y) * f;
  if (o.atk) {
    wkAttack(o.atk, dt);
    if (o.atk.t >= WK[o.atk.k].l) o.atk = null;
  }
  if ((o.cd -= dt) <= 0 && !o.atk) {
    o.cd = GD.wukong.every;
    wkChange(o);
  }
}

// ---------- 孟婆 ----------
// 能忘的：宝物、身手、小属性里有级数的
export const mpKnown = () =>
  [
    ...Object.keys(P.ps).map(k => ({ k, t: 'ps', n: PS[k].n, L: P.ps[k] })),
    ...Object.keys(P.sk).map(k => ({ k, t: 'sk', n: SK[k].n, L: P.sk[k] })),
    ...Object.keys(P.up).map(k => ({ k, t: 'up', n: UP[k].n, L: P.up[k] })),
  ].filter(x => x.L > 0);
// “撞晕”靠“撞飞”，忘了撞飞就一起忘
const mpLevels = x => x.L + (x.k === 'ram' ? P.sk.ramst || 0 : 0);
// 长命每层加的生命上限，和 upgrades.ts 的 uOpt 一致
const MP_HPUP = 15;
export function mpForget(x) {
  const got = mpLevels(x),
    cut = x.k === 'dump' ? DUMP_HP * x.L : x.t === 'up' && x.k === 'hp' ? MP_HPUP * x.L : 0;
  delete P[x.t][x.k];
  if (x.k === 'ram') delete P.sk.ramst;
  if (cut) {
    // 上限和当初加的血一起收回，但不能把人喝没了
    P.mhp = Math.max(1, P.mhp - cut);
    P.hp = Math.max(1, Math.min(P.mhp, P.hp - cut));
  }
  if (x.k === 'roll2') P.chg = Math.min(P.chg, maxChg());
  P.pend += got + GD.mengpo.more;
  slots();
  sfx('level');
  note(`忘掉了「${x.n}」，重选 ${got + GD.mengpo.more} 次`);
}
function mpAsk() {
  const all = mpKnown(),
    drink = () => {
      P.pend += GD.mengpo.more;
    };
  if (!all.length) return drink(); // 没什么可忘的，白送
  const list = shuf(all, rn.up)
    .slice(0, 3)
    .map(x => ({
      k: x.k,
      n: x.n,
      tag: `忘掉 ${mpLevels(x)} 级`,
      d:
        `重选 ${mpLevels(x) + GD.mengpo.more} 次` +
        (x.k === 'ram' && P.sk.ramst ? '；「撞晕」也一起忘' : '') +
        (x.t === 'ps' && Object.keys(P.wp).some(w => WP[w].pair === x.k && !P.evo[w]) ? '；有武器要靠它进化' : ''),
      dur: '立即生效',
      go: () => mpForget(x),
    }));
  ask('孟婆汤', '“喝一口，忘一样，重新来过。” 忘掉哪个？', list, {
    acts: [
      [
        `不喝了（照样送 ${GD.mengpo.more} 次重选）`,
        () => {
          drink();
          close();
        },
        1,
      ],
    ],
  });
}
const MP_SHOW = 0.8;
function mpStart(s: GodSt) {
  const at = mapAt({ x: P.x + 74 * (P.face || 1), y: P.y - 6 });
  s.o = { n: (s.o.n || 0) + 1, x: at.x, y: at.y, t0: s.t };
  note('孟婆：趁热喝，忘了就轻松了');
  sfx('paper');
}
function mpStep(s: GodSt) {
  const o = s.o;
  if (s.t - o.t0 < MP_SHOW) return;
  for (; o.n > 0; o.n--) P.q.push(mpAsk);
}

// ---------- 阎王 ----------
export const yanOn = (): boolean => !!P.gd?.yanwang?.o.borrow;
const YAN_SHOW = 1;
function yanStart(s: GodSt) {
  P.gk.yanwang = Math.min(GD.yanwang.max, (P.gk.yanwang || 0) + 1);
  if (s.o.borrow) {
    s.l = GD.yanwang.sec; // 借命中又请了一次（只有练功房会这样）：倒数照旧
    return;
  }
  const at = mapAt({ x: P.x + 70 * (P.face || 1), y: P.y - 20 });
  s.t = 0;
  s.o = { show: true, x: at.x, y: at.y };
  note('阎王：行，给你记上一笔宽限');
  sfx('paper');
}
// 倒下的那一下由 ouch() 调用：手里有宽限就先不判输
export const yanSave = (): boolean => {
  if (yanOn()) {
    P.hp = 0; // 已经在借命：这一下不算数，也不再扣一次宽限
    return true;
  }
  if (P.dm || !(P.gk?.yanwang > 0)) return false;
  P.gk.yanwang--;
  P.hp = 0;
  P.inv = Math.max(P.inv, 0.5);
  (P.gd ||= {}).yanwang = { t: 0, l: GD.yanwang.sec, o: { borrow: true, n: 0 } };
  note(`阎王：时辰没到，再给你 ${GD.yanwang.sec} 秒！`, 30);
  sfx('gong');
  return true;
};
function yanBack(s: GodSt) {
  s.o.borrow = false;
  P.hp = P.mhp * GD.yanwang.hp;
  P.inv = Math.max(P.inv, 2.5);
}
function yanStep(s: GodSt) {
  if (!s.o.borrow) return;
  // 年兽已经打跑了，正等着接跨年：人撑到了，算还阳
  if (P.winT > 0) {
    yanBack(s);
    delete P.gd.yanwang;
    return;
  }
  if (s.o.n >= GD.yanwang.need) {
    yanBack(s);
    delete P.gd.yanwang;
    note('打够了，还阳！', 32);
    sfx('evo');
    setEB([]);
    setHZ([]);
    near(P.x, P.y, 260, e => push(e, 900, 1.5));
    FX.push({ k: 'wave', x: P.x, y: P.y, r: 300, t: 0, l: 0.6, c: '#5fe0d0' });
    return;
  }
  if (s.t >= s.l) {
    s.o.borrow = false; // 先解除，免得收场时被当成还阳
    P.hp = 0;
    over(false);
    return;
  }
  // 回血道具照样能捡，但解除不了借命
  P.hp = 0;
  P.inv = Math.max(P.inv, 0.25);
}
function yanKill(s: GodSt, e) {
  if (s.o.borrow) s.o.n += e.boss ? GD.yanwang.boss : e.el > 2 ? GD.yanwang.elite : 1;
}
// 跨年、天亮这类收场时还在借命：人撑到了，直接算还阳。练功房和结算时调到也没关系
function yanEnd(s: GodSt) {
  if (s.o.borrow) yanBack(s);
}

// ---------- 太上老君 ----------
const ljCan = () => Object.keys(P.wp).filter(k => P.wp[k] < WP_MAX || (!P.evo[k] && P.ps[WP[k].pair] > 0));
function ljGive() {
  const list = ljCan();
  if (!list.length) return;
  const k = list[(rn.up() * list.length) | 0];
  let text: string;
  if (P.wp[k] < WP_MAX) {
    for (let i = 0; i < GD.laojun.up && P.wp[k] < WP_MAX; i++) wOpt(k).go();
    text = `金丹下肚：「${WP[k].n}」升到 ${P.wp[k]} 级！`;
    sfx('level');
  } else {
    const e = WP[k].ev2 && rn.up() < 0.5 ? 2 : 1;
    evoOpt(k, e).go();
    text = `金丹下肚：进化出「${evoName(k, e)}」！`;
  }
  slots(); // 顺带点亮连携
  note(text, 28);
}
function ljStart(s: GodSt) {
  if (s.o.n > 0) {
    s.o.n++; // 上一炉还没出丹又请了一次，两颗一起给
    return;
  }
  const at = mapAt({ x: P.x + 78 * (P.face || 1), y: P.y });
  s.o = { n: 1, x: at.x, y: at.y, t0: s.t };
  note('太上老君：开炉喽');
  sfx('whistle');
}
function ljFlush(s: GodSt) {
  for (; s.o.n > 0; s.o.n--) ljGive();
}
function ljStep(s: GodSt) {
  const o = s.o,
    t = s.t - o.t0;
  if (o.n > 0 && t >= LJ.pop) {
    o.popped = true;
    spark(o.x, o.y - 30, 16, ['#ffd75e', '#fff', '#ff8a2e'], 240);
    sfx('boom');
    ljFlush(s);
  }
}

export const gods2 = (): Record<string, GodRule> => ({
  wukong: { start: wkStart, step: wkStep, ground: wkGround, top: wkTop },
  mengpo: { can: () => mpKnown().length > 0, sec: MP_SHOW + 0.8, start: mpStart, step: mpStep, top: mpTop },
  yanwang: {
    can: () => !P.dm && !yanOn() && (P.gk?.yanwang || 0) < GD.yanwang.max,
    sec: YAN_SHOW,
    start: yanStart,
    step: yanStep,
    kill: yanKill,
    end: yanEnd,
    top: ywTop,
    screen: ywScreen,
  },
  laojun: {
    can: () => ljCan().length > 0,
    sec: LJ.l,
    start: ljStart,
    step: ljStep,
    end: ljFlush,
    ground: ljGround,
    top: ljTop,
  },
});
