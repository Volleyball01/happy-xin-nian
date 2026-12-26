// 第二批：麻将三刻、会跑的红包、小毛贼、刮刮乐。这里只有逻辑，绘制在 happen2-draw.ts，数值在 happen2-data.ts。
// 影响玩法的随机只从事件的本局序列和本局种子里取。
import { W, H, P, E, BS, setE, T, FX } from './state';
import { $ } from './dom';
import { TAU, clamp } from './util';
import { GOLD, RED } from './gfx';
import { ac, tone, sfx } from './audio';
import { mul, shuf } from './save';
import { note, say, spark, size, speed, pw, onScreen } from './stats';
import { die, hurt, push, lvD } from './combat';
import { add } from './spawn';
import { ask } from './panel';
import { gods } from './events';
import { hapState, hapSfx } from './happen';
import { mapAt, mapGo, mapTurn } from './map';
import { MJ, RUNNER, THIEF, SCRATCH, SCRATCH_MISS, scratchPrize, scratchTxt } from './happen2-data';
import { eventMoney, thiefCap } from './money';

// 铜钱当场到账，蹦出来的只是样子
export function coinPop(x: number, y: number, money: number, n = 8) {
  P.money += money;
  const h = hapState();
  (h.pops ||= []).push({ x, y, t: T, n });
  if (h.pops.length > 24) h.pops.shift();
  sfx('coin');
}

// ---------- 麻将三刻 ----------
function mjDrop(s, fall: number, near: number, far: number) {
  if (!s.bag.length) {
    const kinds = shuf(MJ.kinds, s.r).slice(0, MJ.batch);
    s.bag = shuf([...kinds, ...kinds, ...kinds], s.r);
  }
  const a = s.r() * TAU,
    d = near + s.r() * (far - near),
    mx = clamp(W / 2 - 36, 120, 320),
    my = clamp(H / 2 - 110, 130, 270);
  s.tiles.push(
    mapAt({
      x: P.x + clamp(Math.cos(a) * d, -mx, mx),
      y: P.y + clamp(Math.sin(a) * d, -my, my),
      k: s.bag.pop(),
      t: -fall,
      fall,
    }),
  );
}
export function mjStart(s) {
  Object.assign(s, { tiles: [], bag: [], hand: {}, peng: 0, next: MJ.gap, flash: null });
  for (let i = 0; i < MJ.first; i++) mjDrop(s, 0.5 + i * 0.08, 80, 260);
  hapSfx('get');
}
function mjSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime;
  // 牌碰在一起的脆响
  if (k === 'clack') {
    tone(1900, t, 0.04, 0.05, 'square', 700);
    tone(1300, t + 0.03, 0.05, 0.035, 'triangle', 600);
  }
  if (k === 'peng') [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.05, 0.3, 0.09, 'square', f * 0.98));
  if (k === 'hu') {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.1, 0.35, 0.09, 'triangle'));
    for (let i = 0; i < 6; i++) tone(160, t + 0.2 + i * 0.22, 0.25, 0.12, 'sawtooth', 45);
  }
}
function mjClear(e, d: number, kx: number, ky: number) {
  hurt(e, d, 'item', kx, ky, 1);
}
function mjPeng(s, k: string) {
  s.hand[k] = 0;
  s.peng++;
  P.mjPeng = (P.mjPeng || 0) + 1;
  s.flash = { k, t: 0 };
  FX.push({ k: 'wave', x: P.x, y: P.y, r: MJ.r, t: 0, l: 0.5, c: GOLD });
  for (const e of [...E]) {
    const dx = e.x - P.x,
      dy = e.y - P.y,
      m = Math.hypot(dx, dy) || 1;
    if (e.boss || e.hp <= 0 || m > MJ.r + e.r) continue;
    mjClear(e, MJ.d * lvD(), (dx / m) * 300, (dy / m) * 300);
    if (e.hp > 0) push(e, 700, 0.6);
  }
  coinPop(P.x, P.y, MJ.pengCoin, 10);
  say('铜钱 +' + MJ.pengCoin, P.x, P.y - 66, '#ffe08a', 18);
  P.shake = Math.max(P.shake, 0.3);
  if (s.peng < MJ.need) {
    mjSfx('peng');
    return;
  }
  // 胡了：清掉画面里的小怪，精英掉血，Boss 不受影响
  mjSfx('hu');
  P.mjHu = 1;
  for (const e of [...E]) {
    if (e.boss || e.hp <= 0 || !onScreen(e)) continue;
    if (e.el > 2) mjClear(e, (e.mhp * MJ.elite) / pw(), 0, 0);
    else if (e.k === 'hbman' || e.k === 'thief') mjClear(e, 1, 0, 0);
    else {
      e.hp = 0;
      die(e);
    }
  }
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 700, t: 0, l: 0.8, c: RED });
  P.shake = 0.8;
  P.pend += MJ.huPend;
  coinPop(P.x, P.y, MJ.huCoin, 24);
  hapState().hu = T;
}
export function mjStep(s, dt: number) {
  if (s.flash && (s.flash.t += dt) > 0.7) s.flash = null;
  if (s.t < MJ.sec - 3) {
    s.next -= dt;
    while (s.next <= 0) {
      s.next += MJ.gap;
      mjDrop(s, 0.6, 60, 320);
    }
  }
  for (const q of s.tiles) {
    q.t += dt;
    if (q.t < 0 || s.peng >= MJ.need) continue;
    if (Math.hypot(q.x - P.x, q.y - P.y) < 26 + 14 * size()) {
      q.gone = true;
      s.hand[q.k] = (s.hand[q.k] || 0) + 1;
      say(MJ.names[MJ.kinds.indexOf(q.k)], q.x, q.y - 30, '#fff', 18);
      mjSfx('clack');
      if (s.hand[q.k] >= 3) mjPeng(s, q.k);
    } else if (q.t >= MJ.lie) q.gone = true;
  }
  s.tiles = s.tiles.filter(q => !q.gone);
  if (s.peng >= MJ.need) return true;
  if (s.t < MJ.sec) return false;
  if (s.peng) {
    coinPop(P.x, P.y, s.peng * MJ.leftCoin);
    note(`收摊啦，碰了 ${s.peng} 次，再得 ${s.peng * MJ.leftCoin} 铜钱`, 24);
  } else note('收摊啦，下回再摸两圈', 24);
  return true;
}

// ---------- 追着打的家伙：红包怪和小毛贼共用 ----------
const RUN_HP = 1e12; // 血量垫得很高，打中几下由这里数
function runnerAdd(k: string, x: number, y: number) {
  const e: any = add('nian', x, y);
  Object.assign(e, { k, hp: RUN_HP, mhp: RUN_HP, sp: 0, dmg: 0, r: 19 });
  return e;
}
function runnerGone(e) {
  e.hp = 0;
  setE(E.filter(q => q !== e));
}
// 打中一下返回 true（隔开一小段时间才算下一下）；踩到也算
function runnerHit(q, dt: number, cool: number) {
  const e = q.e;
  q.cool -= dt;
  const touched = e.hp < e.mhp || Math.hypot(e.x - P.x, e.y - P.y) < 24 + 12 * size();
  e.hp = e.mhp;
  e.kx = e.ky = e.wkx = e.wky = 0;
  if (!touched || q.cool > 0) return false;
  q.cool = cool;
  q.hits++;
  e.fl = 0.09;
  return true;
}
// 背着玩家跑，带一点左右乱窜
function runnerFlee(q, v: number, dt: number) {
  const e = q.e;
  if (e.stun > 0 || e.root > 0) return;
  const a = Math.atan2(e.y - P.y, e.x - P.x) + Math.sin(q.t * 1.7 + q.ph) * 0.8;
  if (e.slow > 0) v *= 0.5;
  const [vx, vy] = mapTurn(e, Math.cos(a) * v, Math.sin(a) * v); // 有障碍的地图：顺着边跑，不顶在岸上
  e.x += vx * dt;
  e.y += vy * dt;
}
// 跑到画面边上就停下来等人
const runnerFar = () => clamp(Math.min(W, H) / 2 - 70, 170, 300);

// ---------- 会跑的红包 ----------
export function hbmanStart(s) {
  const a = s.r() * TAU;
  Object.assign(s, {
    e: runnerAdd('hbman', P.x + Math.cos(a) * 170, P.y + Math.sin(a) * 170),
    ph: s.r() * TAU,
    hits: 0,
    cool: 0.6,
    drip: RUNNER.drip,
    moving: false,
    bye: 0,
  });
  note('大红包长腿了，快追！', 30);
  hapSfx('get');
}
export function hbmanStep(s, dt: number) {
  const e = s.e;
  if (e.hp > 0 && !E.includes(e)) return true;
  if (s.bye) {
    s.bye += dt;
    e.hp = e.mhp;
    e.kx = e.ky = e.wkx = e.wky = 0;
    if (s.bye < RUNNER.face) return false;
    spark(e.x, e.y, 14, ['#fff', GOLD], 160);
    return true;
  }
  const dead = e.hp <= 0;
  if (!dead && runnerHit(s, dt, RUNNER.cool)) spark(e.x, e.y, 6, [RED, GOLD], 200);
  if (dead || s.hits >= RUNNER.hits) {
    P.hbCaught = 1;
    coinPop(e.x, e.y, RUNNER.coin, 28);
    P.pend += RUNNER.pend;
    say('铜钱 +' + RUNNER.coin, e.x, e.y - 34, '#ffe08a', 20);
    note('追上啦！', 36);
    spark(e.x, e.y, 30, [RED, GOLD, '#fff'], 340);
    sfx('evo');
    return true;
  }
  if (s.t >= RUNNER.sec) {
    s.bye = 0.01;
    P.hbGone = 1;
    note('略略略，没追着！', 28);
    hapSfx('empty');
    return false;
  }
  const rest = s.t % (RUNNER.rest[0] + RUNNER.rest[1]) > RUNNER.rest[0];
  s.moving = !rest && Math.hypot(e.x - P.x, e.y - P.y) < runnerFar();
  if (!s.moving) return false;
  runnerFlee(s, speed() * RUNNER.sp, dt);
  s.drip -= dt;
  if (s.drip <= 0) {
    s.drip += RUNNER.drip;
    coinPop(e.x, e.y + 8, 1, 1);
  }
  return false;
}
export function hbmanEnd(s) {
  runnerGone(s.e);
}

// ---------- 小毛贼（不占事件名额） ----------
function thiefPlan(h) {
  const r = mul(h.seed ^ 0x7417),
    n = THIEF.times.length - (r() < THIEF.third ? 0 : 1);
  return { r, at: THIEF.times.slice(0, n).map(t => t + r() * THIEF.jitter) };
}
export function thiefSpawn(h) {
  const plan = (h.thiefPlan ||= thiefPlan(h)),
    a = plan.r() * TAU,
    d = clamp(Math.min(W, H) / 2 - 20, 220, 340);
  h.thief = {
    e: runnerAdd('thief', P.x + Math.cos(a) * d, P.y + Math.sin(a) * d),
    ph: plan.r() * TAU,
    hits: 0,
    cool: 0,
    t: 0,
    got: null,
  };
  note('小毛贼盯上你的铜钱了！', 26);
  hapSfx('tick');
}
function thiefStep(h, dt: number) {
  const q = h.thief,
    e = q.e;
  q.t += dt;
  if (e.hp > 0 && !E.includes(e)) {
    h.thief = null;
    return;
  }
  const dead = e.hp <= 0;
  if (!dead) runnerHit(q, dt, THIEF.cool);
  if (dead || q.hits >= THIEF.hits) {
    if (q.got) {
      const back = q.got * THIEF.back;
      P.thiefBack = 1;
      coinPop(e.x, e.y, back, 16);
      say(`还回来啦 +${back}`, e.x, e.y - 34, '#ffe08a', 20);
      sfx('evo');
    } else say('没偷成！', e.x, e.y - 34, '#ffe08a', 18);
    spark(e.x, e.y, 16, [GOLD, '#fff'], 260);
    runnerGone(e);
    h.thief = null;
    return;
  }
  const dx = P.x - e.x,
    dy = P.y - e.y,
    m = Math.hypot(dx, dy) || 1;
  if (q.got == null) {
    if (m < 40) {
      q.got = Math.max(0, Math.min(thiefCap(), Math.floor(P.money * THIEF.rate)));
      P.money -= q.got;
      q.t = 0;
      q.hits = 0;
      q.cool = 0.8;
      say(q.got ? `铜钱 -${q.got}` : '兜里比我还干净', P.x, P.y - 52, '#ff9d94', 19);
      hapSfx('empty');
    } else if (q.t > THIEF.wait) {
      runnerGone(e);
      h.thief = null;
    } else if (!(e.stun > 0 || e.root > 0)) {
      if (P.map) mapGo(e, P.x, P.y, THIEF.sp, dt, true);
      else {
        e.x += (dx / m) * THIEF.sp * dt;
        e.y += (dy / m) * THIEF.sp * dt;
      }
    }
    return;
  }
  if (q.t > THIEF.run || Math.abs(dx) > W / 2 + 80 || Math.abs(dy) > H / 2 + 80) {
    if (q.got) {
      say('小毛贼溜了', P.x, P.y - 52, '#ff9d94', 18);
      P.thiefGot = q.got;
    }
    spark(e.x, e.y, 10, ['#fff'], 140);
    runnerGone(e);
    h.thief = null;
  } else if (q.t % 2.6 < 2) runnerFlee(q, speed() * THIEF.flee, dt);
}

// 每帧：清蹦完的铜钱，按时间放小毛贼
export function side2Tick(h, dt: number) {
  if (h.pops?.length) h.pops = h.pops.filter(p => T - p.t < 1);
  if (h.thief) thiefStep(h, dt);
  if (P.lab || P.labNoSpawn || P.won) return;
  const plan = (h.thiefPlan ||= thiefPlan(h));
  // 时间跳过了一大截，错过的不补
  while (plan.at.length && T > plan.at[0] + 5) plan.at.shift();
  if (plan.at.length && T >= plan.at[0] && !h.thief) {
    plan.at.shift();
    thiefSpawn(h);
  }
}
export function side2Stop(h) {
  if (h.thief) runnerGone(h.thief.e);
  h.thief = null;
  h.pops = [];
  h.hu = null;
}

// ---------- 刮刮乐 ----------
function scratchSfx() {
  if (!ac) return;
  const t = ac.currentTime;
  for (let i = 0; i < 9; i++) tone(i % 2 ? 2600 : 3200, t + i * 0.09, 0.06, 0.012, 'sawtooth', 1500);
}
// 第 n 个红包、第 i 张卡刮出什么：只看本局种子，和点得快慢、别的选择都无关
export function scratchRoll(seed: number, n: number, i: number) {
  let u = mul((seed ^ Math.imul(n * SCRATCH.length + i + 1, 0x9e3779b1)) | 0)();
  const out = SCRATCH[i].out;
  return out.find(o => (u -= o.p) < 0) ?? out[out.length - 1];
}
function scratchOpen(n: number, i: number) {
  const h = hapState(),
    o = scratchRoll(h.seed, n, i),
    m = eventMoney(o.money);
  P.money += m;
  P.pend += o.pend || 0;
  const head = o.miss ? SCRATCH_MISS[n % SCRATCH_MISS.length] : o.pend ? '大奖！' : '中啦！',
    body = o.miss ? `安慰奖 ${m} 铜钱` : scratchPrize(o, m);
  ask(
    '刮刮乐',
    `「${SCRATCH[i].n}」这张，点卡片可以直接看结果`,
    [{ k: 'packet', n: '收下', tag: '然后请神明', d: '红包里原来的那位神明照请', go: gods }],
    {
      html: `<div class="hsc${o.miss ? '' : ' hsc-win'}"><b>${head}</b><span>${body}</span><div>恭喜发财　刮开有喜</div><i></i></div>`,
    },
  );
  const el: any = $('menu').querySelector('.hsc');
  if (el) el.onclick = () => el.classList.add('done');
  scratchSfx();
}
export function scratchAsk() {
  const h = hapState(),
    n = (h.scratchN = (h.scratchN || 0) + 1);
  ask(
    '开红包！',
    '三张刮刮乐挑一张，刮完照常请神明',
    SCRATCH.map((c, i) => ({
      k: 'hs' + i,
      n: c.n,
      tag: c.tag,
      d: scratchTxt(i),
      go: () => scratchOpen(n, i),
    })),
  );
}

// ---------- 练功房 ----------
export function side2Force(k: string) {
  if (k === 'scratch') {
    P.q.push(scratchAsk);
    return '红包到手，点“继续”开刮';
  }
  if (k === 'thief') {
    if (BS.some(b => b.fin)) return '年兽在场，先打完它';
    const h = hapState();
    side2Stop(h);
    thiefSpawn(h);
    return '小毛贼来了，点“继续”看';
  }
  return '';
}
