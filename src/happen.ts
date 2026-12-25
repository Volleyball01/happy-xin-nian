// 随机事件池和第一批事件（红包雨、绿皮火车、没打完的电话），以及灯谜连胜。这里只有逻辑和数值，绘制在 happen-draw.ts。
// 加新事件：在 HAPS 里加一项。随机全部从 rn.ev 派生的本局序列里取，每日一局人人相同；纯装饰不动它。
import { W, H, P, E, BS, OB, T, rn, M } from './state';
import { TAU, clamp, BOSS_AT } from './util';
import { RED, GOLD } from './gfx';
import { THREAT } from './data-world';
import { ac, tone } from './audio';
import { END_CFG } from './endless';
import { savePart, freshPart, mul, shuf } from './save';
import { note, say, spark, size, pw } from './stats';
import { die, hurt, push, boom, lvD } from './combat';
import { ask } from './panel';
import { icon } from './sprites';
import { skinOf } from './sprites-skins';
import {
  rainGround,
  rainTop,
  trainGround,
  trainTop,
  trainScreen,
  phoneGround,
  phoneScreen,
  TRAIN_ART,
} from './happen-draw';
import { MJ, RUNNER } from './happen2-data';
import { mjStart, mjStep, hbmanStart, hbmanStep, hbmanEnd, side2Tick, side2Stop } from './happen2';
import { mjGround, mjTop, mjScreen, hbmanGround, hbmanTop } from './happen2-draw';
import { WF } from './happen3-data';
import { wfStart, wfStep, wfGround } from './happen3';
import { PARADE, PHOTO } from './parade-data';
import { parStart, parStep, parEnd, parGround, parTop } from './parade';
import { phStart, phStep, phGround, phTop, phScreen } from './photo';
import { ACCT, POT, STOVE, HUAPAO, SNOWBALL, KIN, DUMP, FEAST } from './happen4-data';
import {
  acctStart,
  acctStep,
  potStart,
  potStep,
  potEnd,
  stoveStart,
  stoveStep,
  hpkStart,
  hpkStep,
  hpkEnd,
  sbStart,
  sbStep,
  kinStart,
  kinStep,
} from './happen4';
import { dumpStart, dumpStep } from './coin';
import { feastStart, feastStep, dishCount } from './feast';
import {
  acctGround,
  acctScreen,
  potGround,
  potTop,
  potScreen,
  stoveGround,
  stoveTop,
  stoveScreen,
  hpkGround,
  hpkTop,
  hpkScreen,
  sbGround,
  sbTop,
  sbScreen,
  kinGround,
  kinTop,
  kinScreen,
  dumpGround,
  dumpScreen,
} from './happen4-draw';
import { feastGround, feastTop, feastScreen } from './feast-draw';
import { DUR } from './data-world';
import { mapAt, mapRow } from './map';

// 数值都在这里
export const HAP = {
  from: 95, // 开局这么多秒后才会有
  to: 555, // 9:15 以后不再开新的
  per: [3, 4], // 一局抽几个
  room: 50, // 相邻两个时间段末尾留的空
  afterWin: [60, 100], // 通关接着守岁后，过多久来第一个
  every: [170, 230], // 之后每隔多久一个
  card: 5.5, // 回电卡片停几秒
};
export const RAIN = {
  sec: 12, // 下几秒
  gap: 0.36, // 隔多久掉一个
  warn: 0.9, // 影子先出现几秒
  lie: 6, // 落地后躺几秒
  coin: 2, // 每个给几铜钱
  empty: 0.14, // 空包比例
  cracker: 0.14, // 鞭炮包比例
  fuse: 0.8,
  boomR: 105,
  boomD: 45, // 随时间成长
  thieves: 3, // 同时最多几只来抢
  see: 230, // 小年兽多远能看见红包
  run: 140, // 抢红包时额外的速度
};
export const TRAIN = {
  warn: 8, // 进站倒数
  late: 0.4, // 晚点几率
  lateAt: 3, // 数到几的时候跳回去
  lateTo: 6,
  half: 46, // 轨道半宽
  clear: 30, // 人被挤到轨道边线外多远
  speed: 1300,
  cars: 7, // 车厢节数（不算车头），车身尺寸见 happen-draw.ts
  elite: 0.45, // 精英掉多少比例的最大血量
};
export const PHONE = {
  sec: 30, // 响多久没人接就挂了
  touch: 56,
  dist: [200, 280],
  heal: 0.25, // 回电时回多少比例的血
  inv: 2,
  pushR: 260,
  push: 900,
};
// 灯谜连胜：第几连胜给 [铜钱, 多选几次强化]，超过表长按最后一档
export const STREAK: [number, number][] = [
  [20, 1],
  [30, 1],
  [45, 2],
];
export const RAIN_EMPTY = ['空的！心意到了', '里面是张“恭喜发财”', '只有一张超市小票', '忘装钱了', '抖三下还是空的'];
export const TRAIN_LATE = [
  '前方年货太多，列车晚点',
  '司机下车贴了个福字',
  '车上饺子还没下完',
  '临时停车，让一让舞龙队',
];
// 电话：a 接起时说的，r 能回的话，b 回电时接上的后半句
export const CALLS = [
  {
    a: '妈：没什么大事。锅里给你留了饺子，猜猜什么馅的——',
    r: ['韭菜鸡蛋！', '只要别是硬币馅'],
    b: '——是三鲜的！多放了两个虾仁。快起来吃，凉了妈再给你热。',
  },
  {
    a: '爸：那个……遥控器你上回放哪儿了？算了不急。跟你说个事——',
    r: ['沙发缝里找找', '爸，您直说吧'],
    b: '——给你买了挂最响的鞭炮。别告诉你妈多少钱。',
  },
  {
    a: '奶奶：穿秋裤了没有？没穿吧，我就知道。奶奶跟你说——',
    r: ['穿了穿了', '穿了两条呢！'],
    b: '——秋裤给你缝了个兜，里头塞着压岁钱。洗之前记得掏！',
  },
  {
    a: '爷爷：春联贴好啦，就是分不清哪边是上联。我念给你听——',
    r: ['您念，我听着', '贴反了也喜庆'],
    b: '——“平安二字值千金”！爷爷不图别的，就图你平安。站稳喽！',
  },
  {
    a: '姥姥：鱼炖上了，猫一直盯着我。我先说正事啊——',
    r: ['先把锅盖盖上', '给猫也来一口'],
    b: '——猫轰走了。鱼肚子那块给你留着，年年有余，少一口都不行！',
  },
  {
    a: '表弟：我把福字倒着贴了，大人还夸我！还有件事——',
    r: ['干得漂亮', '你是不是闯祸了'],
    b: '——我的摔炮分你一半。就一半啊，不能再多了！',
  },
  {
    a: '老舅：过年好！猜我给你带了啥？提示一下，圆的——',
    r: ['汤圆？', '大冬天的西瓜？'],
    b: '——是个大橘子！大吉大利。接好了，别掉地上！',
  },
  {
    a: '姑姑：我学会发红包啦！一不小心发到广场舞群里了，你听我说——',
    r: ['抢回来没有？', '下回发给我'],
    b: '——下回单发给你！这回先送一句：红红火火，摔一跤也爬得起来！',
  },
];

export type HapDef = {
  n: string;
  d: string;
  icon: string;
  span: number; // 大约占多少秒：这段时间里有 Boss 要来就先不开
  ok?: () => boolean; // 现在能不能抽到
  wait?: () => boolean; // 轮到了但场面不合适：先等等，不换别的
  own?: boolean; // 按自己的条件出现，不进抽签，也不占名额
  start: (s: any) => void;
  step: (s: any, dt: number) => boolean; // 返回 true 就收场
  end?: (s: any) => void;
  ground?: (s: any) => void; // 画在地上
  top?: (s: any) => void; // 画在角色上面
  screen?: (s: any, cx: number, cy: number) => void; // 屏幕层
};

// ---------- 声音 ----------
export function hapSfx(k: string) {
  if (!ac) return;
  const t = ac.currentTime;
  if (k === 'land') tone(720, t, 0.1, 0.05, 'triangle', 300);
  if (k === 'get') {
    tone(1047, t, 0.09, 0.06, 'triangle');
    tone(1568, t + 0.07, 0.14, 0.05, 'triangle');
  }
  if (k === 'empty') tone(330, t, 0.22, 0.07, 'triangle', 165);
  // 老座机：两串急促的铃
  if (k === 'ring')
    for (const d of [0, 0.42])
      for (let i = 0; i < 7; i++) tone(i % 2 ? 1320 : 1760, t + d + i * 0.04, 0.05, 0.035, 'square');
  if (k === 'tick') tone(660, t, 0.08, 0.05, 'sine', 620);
  // 汽笛：两个低音叠在一起，长长地拉一声
  if (k === 'horn')
    for (const [f, v] of [
      [277, 0.09],
      [349, 0.08],
      [554, 0.03],
    ]) {
      tone(f * 0.96, t, 0.18, v, 'sawtooth', f);
      tone(f, t + 0.16, 1.3, v, 'sawtooth', f * 0.985);
    }
  if (k === 'rumble') for (let i = 0; i < 10; i++) tone(i % 2 ? 90 : 70, t + i * 0.13, 0.11, 0.14, 'square', 45);
}

// ---------- 红包雨 ----------
function rainDrop(s, x: number, y: number, kind: string, fall: number) {
  s.drops.push(mapAt({ x, y, k: kind, t: -fall, fall, a: (x * 7 + y * 3) % TAU }, 18));
}
function rainStart(s) {
  Object.assign(s, { drops: [], thieves: [], next: 0, grab: 1.5 });
  note('天上掉红包啦！', 34);
  hapSfx('get');
}
function rainOpen(s, q) {
  q.gone = true;
  if (q.k === 'cracker') {
    boom(q.x, q.y, RAIN.boomR, RAIN.boomD * lvD(), 'item', true);
    return;
  }
  if (q.k === 'empty') {
    // 文案按落点挑，不动本局序列：捡不捡都不影响后面掉什么。落点坐标可能是负的，取绝对值
    say(RAIN_EMPTY[((Math.abs(q.a) * 997) | 0) % RAIN_EMPTY.length], q.x, q.y - 26, '#ffd9a0', 17);
    hapSfx('empty');
    return;
  }
  P.money += RAIN.coin;
  say('铜钱 +' + RAIN.coin, q.x, q.y - 26, '#ffe08a', 17);
  spark(q.x, q.y, 7, [GOLD, RED], 120);
  hapSfx('get');
}
function rainStep(s, dt: number) {
  if (s.t < RAIN.sec) {
    s.next -= dt;
    while (s.next <= 0) {
      s.next += RAIN.gap;
      const c = s.r(),
        kind = c < RAIN.cracker ? 'cracker' : c < RAIN.cracker + RAIN.empty ? 'empty' : 'coin';
      rainDrop(
        s,
        P.x + (s.r() - 0.5) * clamp(W - 90, 280, 640),
        P.y + (s.r() - 0.5) * clamp(H - 260, 300, 540),
        kind,
        RAIN.warn,
      );
    }
  }
  for (const q of s.drops) {
    const was = q.t;
    q.t += dt;
    if (q.t < 0) continue;
    if (was < 0) hapSfx('land');
    if (Math.hypot(q.x - P.x, q.y - P.y) < 24 + 12 * size()) rainOpen(s, q);
    else if (q.k === 'cracker' && q.t >= RAIN.fuse) rainOpen(s, q);
    else if (q.t >= RAIN.lie) q.gone = true;
  }
  s.drops = s.drops.filter(q => !q.gone);
  // 小年兽来抢：挑一个落地的红包，冲过去叼走
  s.grab -= dt;
  if (s.grab <= 0 && s.thieves.length < RAIN.thieves) {
    s.grab = 1.1;
    let best = null,
      d = RAIN.see;
    for (const q of s.drops)
      if (q.t >= 0 && q.k !== 'cracker' && !s.thieves.some(a => a.q === q))
        for (const e of E) {
          if (e.k !== 'nian' || e.boss || e.el > 2 || e.hp <= 0 || s.thieves.some(a => a.e === e)) continue;
          const m = Math.hypot(e.x - q.x, e.y - q.y);
          if (m < d) {
            d = m;
            best = { e, q, has: false };
          }
        }
    if (best) s.thieves.push(best);
  }
  s.thieves = s.thieves.filter(a => {
    const e = a.e;
    if (e.hp <= 0) {
      if (a.has) {
        rainDrop(s, e.x, e.y, a.q.k, 0.25);
        say('掉出来了！', e.x, e.y - 30, '#ffe08a', 16);
      }
      return false;
    }
    if (a.has) return true;
    if (a.q.gone || !s.drops.includes(a.q)) return false;
    const dx = a.q.x - e.x,
      dy = a.q.y - e.y,
      m = Math.hypot(dx, dy) || 1;
    if (m < 18) {
      a.has = true;
      s.drops = s.drops.filter(q => q !== a.q);
      say('抢到啦！', e.x, e.y - 30, '#ff9d94', 16);
    } else if (!(e.stun > 0 || e.root > 0)) {
      e.x += (dx / m) * RAIN.run * dt;
      e.y += (dy / m) * RAIN.run * dt;
    }
    return true;
  });
  return s.t >= RAIN.sec && ((!s.drops.length && !s.thieves.some(a => a.has)) || s.t >= RAIN.sec + 10);
}

// ---------- 绿皮火车 ----------
function trainStart(s) {
  Object.assign(s, {
    y: mapRow(P.y + (s.r() - 0.5) * 150, 30),
    dir: s.r() < 0.5 ? 1 : -1,
    late: s.r() < TRAIN.late,
    why: TRAIN_LATE[(s.r() * TRAIN_LATE.length) | 0],
    left: TRAIN.warn,
    x0: P.x,
    jumped: false,
    horn: false,
    go: false,
    head: 0,
    hit: new Set(),
    riders: [],
  });
  note('绿皮火车要进站了', 30);
  hapSfx('tick');
}
export const trainLen = () => TRAIN_ART.loco + TRAIN.cars * TRAIN_ART.car;
function trainStep(s, dt: number) {
  if (!s.go) {
    const was = Math.ceil(s.left);
    s.left -= dt;
    if (s.late && !s.jumped && s.left <= TRAIN.lateAt) {
      s.jumped = true;
      s.left = TRAIN.lateTo;
      note(s.why, 26);
      hapSfx('empty');
    } else if (Math.ceil(s.left) < was && s.left > 1) hapSfx('tick');
    if (!s.horn && s.left <= 1.3) {
      s.horn = true;
      hapSfx('horn');
    }
    if (s.left <= 0) {
      s.go = true;
      s.head = P.x - s.dir * (W / 2 + 60);
      hapSfx('rumble');
    }
    return false;
  }
  s.head += s.dir * TRAIN.speed * dt;
  P.shake = Math.max(P.shake, 0.12);
  // 车身从车头往后占 trainLen 长
  const back = (x: number) => (s.head - x) * s.dir,
    under = (x: number, pad: number) => back(x) > -pad && back(x) < trainLen() + pad;
  for (const e of [...E]) {
    if (e.hp <= 0 || e.boss || s.hit.has(e.id) || Math.abs(e.y - s.y) > TRAIN.half + e.r || !under(e.x, e.r)) continue;
    s.hit.add(e.id);
    spark(e.x, e.y, 5, [GOLD, '#fff'], 260);
    if (e.el > 2) {
      hurt(e, (e.mhp * TRAIN.elite) / pw(), 'item', 0, 0, 1);
      if (e.hp > 0) e.y = s.y + (e.y >= s.y ? 1 : -1) * (TRAIN.half + e.r + 4);
    } else {
      if (s.riders.length < 14)
        s.riders.push({ sp: skinOf(e), at: 14 + ((s.riders.length * 97) % (trainLen() - 120)) });
      e.hp = 0;
      die(e);
    }
  }
  // 玩家只是被轻轻挤到轨道外，不掉血
  if (under(P.x, 240)) {
    const side = P.y >= s.y ? 1 : -1,
      need = TRAIN.half + TRAIN.clear - Math.abs(P.y - s.y);
    if (need > 0) P.y += side * Math.min(need, 520 * dt);
  }
  return back(P.x) > trainLen() + W / 2 + 80;
}

// ---------- 没打完的电话 ----------
function phoneStart(s) {
  const a = s.r() * TAU,
    d = PHONE.dist[0] + s.r() * (PHONE.dist[1] - PHONE.dist[0]);
  Object.assign(s, {
    x: P.x + Math.cos(a) * Math.min(d, Math.max(160, W / 2 - 60)),
    y: P.y + Math.sin(a) * d,
    call: (s.r() * CALLS.length) | 0,
    ring: 0,
  });
  mapAt(s);
  note('哪儿来的电话铃？', 30);
}
function phoneAsk(i: number) {
  const c = CALLS[i];
  ask(
    '没打完的电话',
    c.a,
    c.r.map(t => ({
      k: 'phone',
      n: t,
      go() {
        P.hap.call = i;
        note('先忙吧，回头再打', 28);
      },
    })),
  );
}
function phoneStep(s, dt: number) {
  s.ring -= dt;
  if (s.ring <= 0) {
    s.ring = 1.7;
    hapSfx('ring');
  }
  if (s.t > 0.6 && Math.hypot(s.x - P.x, s.y - P.y) < PHONE.touch) {
    const i = s.call;
    P.q.push(() => phoneAsk(i));
    return true;
  }
  return s.t >= PHONE.sec;
}
// 血量第一次要归零时由 ouch() 调用：铃声再响，挡掉这一下
export function phoneSave() {
  const h = P.hap;
  if (!h || h.call == null || h.used || P.dm) return false;
  h.used = true;
  P.hp = Math.max(1, P.mhp * PHONE.heal);
  P.inv = Math.max(P.inv, PHONE.inv);
  for (const e of E) if (!e.boss && Math.hypot(e.x - P.x, e.y - P.y) < PHONE.pushR) push(e, PHONE.push, 1.2);
  h.card = { t: 0, i: h.call };
  spark(P.x, P.y, 24, [GOLD, RED, '#fff'], 300);
  hapSfx('ring');
  return true;
}

// ---------- 事件表 ----------
export const HAPS: Record<string, HapDef> = {
  rain: {
    n: '红包雨',
    d: `天上掉 ${RAIN.sec} 秒红包。多半是铜钱，也有空的；冒烟的是鞭炮，只炸妖怪。小年兽会来抢，打倒就掉出来`,
    icon: 'hongbao',
    span: RAIN.sec + 6,
    start: rainStart,
    step: rainStep,
    ground: s => rainGround(s),
    top: s => rainTop(s),
  },
  train: {
    n: '绿皮火车',
    d: 'K1230 次横穿院子：带走小怪，重伤精英，只把你挤到一边。偶尔晚点',
    icon: 'hapTrain',
    span: TRAIN.warn + 6,
    start: trainStart,
    step: trainStep,
    ground: s => trainGround(s),
    top: s => trainTop(s),
    screen: (s, cx, cy) => trainScreen(s, cx, cy),
  },
  phone: {
    n: '没打完的电话',
    d: '路边的红座机响了，是家里打来的。走过去接一下吧',
    icon: 'phone',
    span: PHONE.sec,
    ok: () => !P.dm && P.hap?.call == null,
    start: phoneStart,
    step: phoneStep,
    ground: s => phoneGround(s),
    screen: (s, cx, cy) => phoneScreen(s, cx, cy),
  },
  mj: {
    n: '麻将三刻',
    d: `${MJ.sec} 秒满地麻将牌，走过去就捡。三张一样就“碰”，掀飞一圈妖怪；碰 ${MJ.need} 次“胡了”，清一大片还多一次强化`,
    icon: 'hapMj',
    span: MJ.sec + 6,
    start: s => mjStart(s),
    step: (s, dt) => mjStep(s, dt),
    ground: s => mjGround(s),
    top: s => mjTop(s),
    screen: s => mjScreen(s),
  },
  hbman: {
    n: '会跑的红包',
    d: `大红包长了腿，边跑边掉铜钱。${RUNNER.sec} 秒内追着打中 ${RUNNER.hits} 下，爆一地铜钱加一次强化`,
    icon: 'hbman',
    span: RUNNER.sec + 6,
    start: s => hbmanStart(s),
    step: (s, dt) => hbmanStep(s, dt),
    end: s => hbmanEnd(s),
    ground: s => hbmanGround(s),
    top: s => hbmanTop(s),
  },
  fuzi: {
    n: '满院写福',
    d: `地上铺开一个大福字，${WF.sec} 秒内踩着笔画走、在笔画边打跑妖怪，把 ${WF.strokes.length} 笔都写红。写完清一大片、回血 ${Math.round(WF.heal * 100)}%，还多一次强化`,
    icon: 'hapFu',
    span: WF.sec + 4,
    start: s => wfStart(s),
    step: (s, dt) => wfStep(s, dt),
    ground: s => wfGround(s),
  },
  parade: {
    n: '庙会巡游队',
    d: `舞狮锣鼓穿场走 ${PARADE.sec} 秒。走在金圈里武器冷却快 ${Math.round(PARADE.cd * 100)}%，小怪被推开。开头 ${PARADE.grace} 秒之后跟上 ${Math.ceil((PARADE.sec - PARADE.grace) * PARADE.need)} 秒，得 ${PARADE.coin} 铜钱、回血 ${Math.round(PARADE.heal * 100)}%`,
    icon: 'hapParade',
    span: PARADE.sec + 4,
    start: s => parStart(s),
    step: (s, dt) => parStep(s, dt),
    end: () => parEnd(),
    ground: s => parGround(s),
    top: s => parTop(s),
  },
  photo: {
    n: '来拍全家福',
    d: `摄影师倒数 ${PHOTO.sec} 秒，站进取景框，妖怪种类越多越好。框里小怪定住 ${PHOTO.stun} 秒，每种 ${PHOTO.coin} 铜钱，最多 ${PHOTO.max}`,
    icon: 'hapPhoto',
    span: PHOTO.sec + 4,
    start: s => phStart(s),
    step: (s, dt) => phStep(s, dt),
    ground: s => phGround(s),
    top: s => phTop(s),
    screen: s => phScreen(s),
  },
  account: {
    n: '灶王爷记账',
    d: `灶王爷把你这局的糗事说成功劳，三条挑一条。手边有糖还能粘他的嘴：下个 Boss 血少 ${Math.round(ACCT.sweet * 100)}%`,
    icon: 'acct',
    span: ACCT.sec,
    wait: () => OB.some(o => o.k === 'gamble'), // 灶王爷正忙着开赌局
    start: s => acctStart(s),
    step: s => acctStep(s),
    ground: s => acctGround(s),
    screen: s => acctScreen(s),
  },
  hotpot: {
    n: '围炉火锅',
    d: `站在锅边每秒回血 ${+(POT.heal * 100).toFixed(1)}%、伤害 +${Math.round((POT.atk - 1) * 100)}%。馋鬼一波波扑来抢，打跑掉铜钱，最多 ${POT.coinMax}。${POT.sec} 秒收摊`,
    icon: 'hpPot',
    span: POT.sec,
    start: s => potStart(s),
    step: (s, dt) => potStep(s, dt),
    end: s => potEnd(s),
    ground: s => potGround(s),
    top: s => potTop(s),
    screen: s => potScreen(s),
  },
  stove: {
    n: '灶台火候',
    d: `靠近火旺、走远火小。停在绿圈里攒够 ${STOVE.need} 秒出好菜；太旺会糊，黑烟把妖怪熏晕 ${STOVE.smokeStun} 秒`,
    icon: 'stoveFire',
    span: STOVE.sec,
    start: s => stoveStart(s),
    step: (s, dt) => stoveStep(s, dt),
    ground: s => stoveGround(s),
    top: s => stoveTop(s),
    screen: s => stoveScreen(s),
  },
  huapao: {
    n: '抢花炮',
    d: `花炮落下，抢到手送进终点圈，得 ${HUAPAO.coin} 铜钱和一次强化。小年兽会来抢，打中它就掉。限时 ${HUAPAO.sec} 秒`,
    icon: 'huapao',
    span: HUAPAO.sec,
    start: s => hpkStart(s),
    step: (s, dt) => hpkStep(s, dt),
    end: s => hpkEnd(s),
    ground: s => hpkGround(s),
    top: s => hpkTop(s),
    screen: s => hpkScreen(s),
  },
  coin: {
    n: '饺子里有枚硬币',
    d: `盯住藏硬币的饺子，交换 ${DUMP.swaps} 次后挑一只。猜中 ${DUMP.coin} 铜钱加一次强化；猜错也能吃饺子回 ${DUMP.heal} 血`,
    icon: 'dgCoin',
    span: DUMP.sec,
    start: s => dumpStart(s),
    step: s => dumpStep(s),
    ground: s => dumpGround(s),
    screen: s => dumpScreen(s),
  },
  kin: {
    n: '亲戚来串门',
    d: `亲戚头上冒问题气泡：走近敲锣、放大招震碎，或贴上去回一句俏皮话，都掉红包（${KIN.coin} 到 ${KIN.reply} 铜钱）。全哄高兴了回血 ${Math.round(KIN.heal * 100)}%`,
    icon: 'kin',
    span: KIN.sec,
    start: s => kinStart(s),
    step: (s, dt) => kinStep(s, dt),
    ground: s => kinGround(s),
    top: s => kinTop(s),
    screen: s => kinScreen(s),
  },
  snowball: {
    n: '滚雪球',
    d: `下雪时才有。推着雪球走越滚越大，滚进怪堆撞飞一片，最后碎开，撞飞的掉铜钱（最多 ${SNOWBALL.coinMax}）`,
    icon: 'sbBall',
    span: SNOWBALL.sec,
    own: true,
    start: s => sbStart(s),
    step: (s, dt) => sbStep(s, dt),
    ground: s => sbGround(s),
    top: s => sbTop(s),
    screen: s => sbScreen(s),
  },
  feast: {
    n: '年夜饭',
    d: `一局吃过 ${FEAST.need} 种不同的东西就开席，一局一次。绕着圆桌跑来转桌子，菜朝四面八方甩出去；吃完团圆：清小怪、回血 ${Math.round(FEAST.heal * 100)}%、${FEAST.coin} 铜钱和一次强化`,
    icon: 'feast',
    span: FEAST.sec + FEAST.rise,
    own: true,
    start: s => feastStart(s),
    step: (s, dt) => feastStep(s, dt),
    ground: s => feastGround(s),
    top: s => feastTop(s),
    screen: s => feastScreen(s),
  },
};

// ---------- 抽取和排期 ----------
// 存档字段 M.hap：met 见过的，left 这一轮还没轮到的。旧存档没有这个字段
function hapSave(): { met: Record<string, number>; left: string[] } {
  const h: any = M.hap && typeof M.hap === 'object' ? M.hap : (M.hap = {} as any);
  if (!h.met || typeof h.met !== 'object') h.met = {};
  if (!Array.isArray(h.left)) h.left = [];
  return h;
}
// 进抽签的事件
export const hapPool = () => Object.keys(HAPS).filter(k => !HAPS[k].own);
function hapLeft(): string[] {
  const h = hapSave(),
    left = h.left.filter(k => k in HAPS && !HAPS[k].own);
  for (const k of hapPool()) if (!h.met[k] && !left.includes(k)) left.push(k);
  return left.length ? left : hapPool();
}
// 没见过的优先，其次这一轮还没轮到的；同一局尽量不重样
export function hapPick(had: Record<string, number>, r: () => number): string | null {
  const all = hapPool().filter(k => HAPS[k].ok?.() ?? true),
    met = hapSave().met;
  let c = hapLeft().filter(k => all.includes(k) && !had[k]);
  if (!c.length) c = all.filter(k => !had[k]);
  if (!c.length) c = all;
  const fresh = c.filter(k => !met[k]);
  if (fresh.length) c = fresh;
  return c.length ? c[(r() * c.length) | 0] : null;
}
export function hapMark(k: string) {
  freshPart('hap'); // 别的标签页见过的也算
  const h = hapSave();
  h.left = hapLeft().filter(q => q !== k);
  h.met[k] = 1;
  savePart('hap');
}
const hapBetween = (r: () => number, [a, b]: number[]) => a + r() * (b - a);
export function hapState(): any {
  if (P.hap) return P.hap;
  const r = mul((rn.ev() * 4294967296) | 0),
    n = HAP.per[0] + ((r() * (HAP.per[1] - HAP.per[0] + 1)) | 0),
    seg = (HAP.to - HAP.from) / n;
  return (P.hap = {
    r,
    plan: Array.from({ length: n }, (_, i) => HAP.from + seg * i + r() * Math.max(0, seg - HAP.room)).filter(
      at => at >= T,
    ),
    order: P.daily ? shuf(hapPool(), r) : null, // 每日一局的顺序按日期固定，不看个人进度
    nth: 0,
    had: {},
    cur: null,
    later: 0,
    last: T,
    call: null,
    used: false,
    card: null,
    streak: 0,
    seed: (r() * 4294967296) | 0, // 小毛贼和刮刮乐用
  });
}
export function happenStart(k: string) {
  const h = hapState(),
    // 按条件出现的事件另起随机序列，出没出现都不影响抽签那条
    s: any = { k, t: 0, r: mul(HAPS[k].own ? h.seed ^ (k.length * 7919) : (h.r() * 4294967296) | 0) };
  h.cur = s;
  h.had[k] = 1;
  HAPS[k].start(s);
}
// 收场：年兽登场、跨年演出、死亡、练功房跳时间都走这里。重开和退出练功房会整个换掉 P
export function happenStop() {
  const h = P?.hap;
  if (!h) return;
  if (h.cur) HAPS[h.cur.k].end?.(h.cur);
  if (h.cur?.k === 'feast' && !h.cur.done) delete h.had.feast; // 没吃完就被打断，回头再开一桌
  h.cur = null;
  h.card = null;
  side2Stop(h);
}
// 练功房直接触发
export function happenForce(k: string) {
  if (!HAPS[k] || P.winT > 0 || BS.some(b => b.fin)) return false;
  happenStop();
  const h = hapState();
  if (k === 'phone') {
    h.call = null;
    h.used = false;
  }
  happenStart(k);
  return true;
}
// 事件里要弹的面板。换场（跨年、天亮）时没弹的就不弹了
export const hapAsk = (f: () => void) => P.q.push(Object.assign(f, { hap: 1 }));
export const hapUnask = () => (P.q = P.q.filter(f => !f.hap));
const bossSoon = (span: number) =>
  [...END_CFG.returnTimes, END_CFG.dawnAt].some(t => P.won && t >= T && t < T + span) ||
  THREAT.some(([t, k]) => (k === 'xi' || k === 'king' || k === 'boss') && t >= T && t < T + span);
// 剪窗花的摊子或隔壁的狮子在场时，不再往上叠
const hapCrowded = () => !!(P.pc?.show || P.rv?.L.length || OB.some(o => o.k === 'papercut'));
export const sbLucky = (seed: number) => mul(seed ^ 40503)() < SNOWBALL.p;
// 年夜饭和滚雪球按自己的条件出现，一局各一次
function ownAuto(h) {
  if (h.cur || BS.length || P.dm || hapCrowded()) return;
  let k = '';
  if (
    !h.had.feast &&
    dishCount() >= FEAST.need &&
    !bossSoon(HAPS.feast.span) &&
    (P.won || (T >= FEAST.from && T < FEAST.to))
  )
    k = 'feast';
  else if (!h.had.snowball && sbLucky(h.seed) && P.wx?.k === 'snow' && P.wx.t > 10 && DUR.wx - P.wx.t >= SNOWBALL.wait)
    k = 'snowball';
  if (!k) return;
  if (!h.order) hapMark(k);
  happenStart(k);
}
function hapAuto(h) {
  const later = P.won && T > BOSS_AT;
  if (later) {
    h.plan.length = 0;
    if (!h.later) h.later = T + hapBetween(h.r, HAP.afterWin);
  } else if (T > HAP.to) h.plan.length = 0;
  const due = later ? T >= h.later : h.plan.length && T >= h.plan[0];
  if (!due || h.cur || BS.length || hapCrowded()) return;
  let k: string;
  if (h.order) {
    const ok = h.order.filter(q => HAPS[q].ok?.() ?? true);
    k = ok.find(q => !h.had[q]) ?? ok[h.nth % ok.length];
  } else k = h.next || hapPick(h.had, h.r);
  h.next = k && HAPS[k].wait?.() ? k : ''; // 抽中了但要等的，记着别换
  if (!k || h.next || bossSoon(HAPS[k].span)) return;
  h.nth++;
  if (later) h.later = T + hapBetween(h.r, HAP.every);
  else h.plan.shift();
  if (!h.order) hapMark(k);
  happenStart(k);
}
// 每帧由 director() 调用
export function happenTick(dt: number) {
  const h = hapState();
  // 时间跳过了一大截（练功房、测试），错过的不补
  if (Math.abs(T - h.last) > 2) {
    h.plan = h.plan.filter(at => at >= T);
    h.later = 0;
  }
  h.last = T;
  if (h.card && (h.card.t += dt) > HAP.card) h.card = null;
  if (BS.some(b => b.fin)) {
    const card = h.card;
    happenStop();
    h.card = card; // 回电卡片照放完
    return;
  }
  const s = h.cur;
  if (s) {
    s.t += dt;
    if (HAPS[s.k].step(s, dt)) {
      HAPS[s.k].end?.(s);
      h.cur = null;
    }
  }
  side2Tick(h, dt);
  if (!P.lab && !P.labNoSpawn) {
    ownAuto(h);
    hapAuto(h);
  }
}

// ---------- 灯谜连胜 ----------
export const streakPrize = (n: number) => STREAK[Math.min(n, STREAK.length) - 1];
const streakTxt = ([money, pend]: [number, number]) => `${money} 铜钱、多选 ${pend} 次强化`;
export function riddleWin() {
  const h = hapState(),
    [money, pend] = streakPrize(++h.streak);
  P.money += money;
  P.pend += pend;
  P.ridOk = (P.ridOk || 0) + 1;
  note((h.streak > 1 ? `${h.streak} 连胜！` : '猜对了！') + '得' + streakTxt([money, pend]));
}
export function riddleLose() {
  P.ridNo = (P.ridNo || 0) + 1;
  hapState().streak = 0;
}
// 灯谜面板上的小灯笼
export function riddleBar(on: string, off: string) {
  const n = hapState().streak,
    lamps = STREAK.map((_, i) => `<img alt="" src="${i < n ? on : off}">`).join('');
  return `<div class="streak"><div>${lamps}</div><p>${n ? `已经连对 ${n} 次，` : ''}猜对这题是第 ${n + 1} 连胜：${streakTxt(streakPrize(n + 1))}</p><small>${STREAK.map(
    (p, i) => `${i + 1}${i === STREAK.length - 1 ? ' 连胜起' : ' 连胜'}：${streakTxt(p)}`,
  ).join('；')}</small></div>`;
}

// ---------- 图鉴和练功房 ----------
export function happenDex(all?: any) {
  const met = M.hap?.met || {};
  return `<h2>年俗见闻</h2><div class="dex">${Object.entries(HAPS)
    .map(([k, v]) => {
      const on = all || met[k];
      return `<div class="${on ? '' : 'no'}"><img alt="" src="${icon(v.icon)}"><b>${on ? v.n : '？？？'}</b><span>${on ? v.d : '还没碰上'}</span></div>`;
    })
    .join('')}</div>`;
}
export const happenButtons = () =>
  Object.entries(HAPS)
    .map(
      ([k, v]) =>
        `<button type="button" data-lab="happen" data-key="${k}"><img alt="" src="${icon(v.icon)}">${v.n}</button>`,
    )
    .join('') +
  [
    ['thief', '小毛贼'],
    ['scratch', '刮刮乐'],
  ]
    .map(
      ([k, n]) => `<button type="button" data-lab="happen" data-key="${k}"><img alt="" src="${icon(k)}">${n}</button>`,
    )
    .join('');
