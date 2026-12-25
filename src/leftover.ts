// 剩菜：上一局掉在地上没吃的食物，最多三样带到下一局开局。按本机日期算放了几天：
// 当天照常；隔了几天换个名字、效果打折；放太久长出两条腿逃跑，追上还有好处。每日一局和练功房不带也不存。
import { mapAt } from './map';
import { dishAdd } from './happen4';
import { P, M, GEM, T } from './state';
import { g, INK, PAPER, line, put } from './gfx';
import { SP } from './sprites';
import { FOOD, DUR } from './data-world';
import { sfx } from './audio';
import { say, spark, heal, speed, size, note, near } from './stats';
import { use } from './items';
import { savePart } from './save';
import { hurt, lvD } from './combat';

export const LEFT = {
  max: 3,
  oldAt: 1, // 放了几天算剩菜
  legsAt: 4, // 放了几天长腿
  dist: 110, // 开局摆在多远
  eat: 26, // 走到多近算吃到
  scare: 100, // 长腿的见人靠多近就跑
  sp: 0.7, // 跑得有多快（玩家速度的几成）
  life: 20, // 一共能跑几秒，之后就跑没影了
  coin: 15, // 追上给的铜钱
  heal: 15, // 追上回的血
  // 剩菜的打折效果
  dumplingHeal: 18, // 原来回 30
  dumplingSplash: 14, // 煎饺溅油对身边妖怪的伤害（随时间变强）
  dumplingR: 110,
  buff: 0.6, // 限时效果只剩几成时间
  candyStick: 3, // 粘牙的糖葫芦顺带把身边妖怪粘住几秒
};

// 改过的名字和吃下去时说的话
export const LEFT_OLD: Record<string, [string, string]> = {
  dumpling: ['回锅煎饺', '滋啦——油星子溅到妖怪身上了'],
  laba: ['能立筷子的腊八粥', '稠得挂勺，劲儿也短了点'],
  candy: ['粘成一坨的糖葫芦', '跑是能跑，还粘住了一圈妖怪'],
  wine: ['跑了气的屠苏酒', '酒劲儿去了一半'],
  cake: ['硬得能当门钉的年糕', '嚼了半天，还是粘'],
};
export const LEFT_RUN: Record<string, string> = {
  dumpling: '长腿的饺子',
  laba: '溜达的腊八粥',
  candy: '撒丫子的糖葫芦',
  wine: '会走道的酒坛子',
  cake: '蹦跶的年糕',
};

export const dayNum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// 改过时钟、存档日期跑到将来的，一律当今天做的
export const leftAge = (d: number, today = dayNum()) => Math.max(0, today - d);
export const leftStage = (age: number) => (age >= LEFT.legsAt ? 2 : age >= LEFT.oldAt ? 1 : 0);

// 读存档里的剩菜：坏数据丢掉
export function leftRead(today = dayNum()): { k: string; d: number }[] {
  const f = (M.left as any)?.f;
  if (!Array.isArray(f)) return [];
  return f
    .filter(o => o && typeof o.k === 'string' && Object.hasOwn(FOOD, o.k) && Number.isInteger(o.d) && o.d > 0)
    .slice(0, LEFT.max)
    .map(o => ({ k: o.k, d: Math.min(o.d, today) }));
}

export const leftName = o => (o.st === 2 ? LEFT_RUN[o.k] : o.st === 1 ? LEFT_OLD[o.k][0] : '剩' + FOOD[o.k][1]);

// 开局摆到玩家身边，位置固定，不用随机数
export function leftSpawn() {
  const today = dayNum(),
    at = [-2.6, -0.54, 1.57];
  P.left = leftRead(today).map((o, i) => ({
    k: o.k,
    d: o.d,
    st: leftStage(leftAge(o.d, today)),
    ...mapAt({ x: P.x + Math.cos(at[i]) * LEFT.dist, y: P.y + Math.sin(at[i]) * LEFT.dist }),
    run: 0,
  }));
}

// 结算时打包：没吃的旧剩菜接着留（日期不变），再添上地上的新食物
export function leftPack() {
  if (P.daily || P.lab) return;
  const today = dayNum(),
    f = (P.left || []).map(o => ({ k: o.k, d: o.d }));
  for (let i = GEM.length - 1; i >= 0 && f.length < LEFT.max; i--)
    if (Object.hasOwn(FOOD, GEM[i].k) && !GEM[i].got) f.push({ k: GEM[i].k, d: today });
  M.left = { f: f.slice(0, LEFT.max) };
}

function leftEat(o) {
  P.leftAte = (P.leftAte || 0) + 1;
  P.leftName = leftName(o);
  if (o.st === 0) {
    use(o.k);
    return;
  }
  P.eat = (P.eat || 0) + 1;
  dishAdd(o.k);
  sfx('level');
  say(leftName(o), P.x, P.y - 74, '#ffe9a8', 20);
  say(LEFT_OLD[o.k][1], P.x, P.y - 52, '#fff', 15);
  if (o.k === 'dumpling') {
    heal(LEFT.dumplingHeal);
    spark(P.x, P.y, 16, ['#ffdf5e', '#fff'], 260);
    near(P.x, P.y, LEFT.dumplingR, e => hurt(e, LEFT.dumplingSplash * lvD(), 'item', 0, 0, 1));
    return;
  }
  const long = Math.round(DUR[o.k] * LEFT.buff);
  P.bf[o.k] = Math.max(P.bf[o.k] || 0, long);
  if (o.k === 'candy') P.bf.cake = Math.max(P.bf.cake || 0, LEFT.candyStick);
}
function leftCatch(o) {
  P.leftCaught = (P.leftCaught || 0) + 1;
  P.leftName = leftName(o);
  P.money += LEFT.coin;
  heal(LEFT.heal);
  say(`逮住了！铜钱 +${LEFT.coin}`, o.x, o.y - 34, '#ffe08a', 19);
  spark(o.x, o.y, 18, ['#ffdf5e', '#fff'], 260);
  sfx('evo');
}

export function leftStep(dt: number) {
  // 通关时已经记过一次剩菜：之后又吃掉或跑掉的，跟着改
  const n = (P.left?.length || 0) + (P.eat || 0) * 100;
  if (P.won && !P.daily && !P.lab && P.leftN !== undefined && P.leftN !== n) {
    leftPack();
    savePart('left');
  }
  P.leftN = n;
  if (!P.left?.length) return;
  P.left = P.left.filter(o => {
    const dx = o.x - P.x,
      dy = o.y - P.y,
      m = Math.hypot(dx, dy) || 1;
    if (m < LEFT.eat + 10 * size()) {
      if (o.st === 2) leftCatch(o);
      else leftEat(o);
      return false;
    }
    if (o.st === 2 && (o.run > 0 || m < LEFT.scare)) {
      if (!o.run) note(`${leftName(o)}跑了！`, 26);
      o.run += dt;
      if (m < LEFT.scare) {
        const a = Math.atan2(dy, dx) + Math.sin(o.run * 2.3) * 0.7,
          v = speed() * LEFT.sp;
        o.x += Math.cos(a) * v * dt;
        o.y += Math.sin(a) * v * dt;
      }
      if (o.run >= LEFT.life) {
        say('跑没影了，拜拜', o.x, o.y - 30, '#fff', 17);
        spark(o.x, o.y, 10, ['#fff'], 140);
        return false;
      }
    }
    return true;
  });
}

export function leftDraw() {
  for (const o of P.left || []) {
    const legs = o.st === 2,
      moving = legs && o.run > 0,
      sw = moving ? Math.sin(o.run * 16) * 6 : 0,
      y = o.y - (legs ? 10 : 0) + (moving ? -Math.abs(Math.sin(o.run * 16)) * 3 : 0);
    // 底下垫一张红纸
    g.save();
    g.translate(o.x, o.y + 12);
    if (!legs) {
      g.fillStyle = '#c9252d';
      g.beginPath();
      g.moveTo(-20, 0);
      g.lineTo(0, -8);
      g.lineTo(20, 0);
      g.lineTo(0, 9);
      g.closePath();
      g.fill();
    }
    g.restore();
    if (legs) {
      line(INK, 3.5, o.x - 6, y + 8, o.x - 7 - sw, o.y + 18, o.x - 12 - sw, o.y + 18);
      line(INK, 3.5, o.x + 6, y + 8, o.x + 7 + sw, o.y + 18, o.x + 12 + sw, o.y + 18);
    }
    put(SP[o.k], o.x, y, 1.15);
    if (o.st === 1) {
      // 两缕馊气
      const t = T * 3;
      for (const s of [-9, 9])
        line(
          '#b7e07a',
          2,
          o.x + s,
          y - 16,
          o.x + s + Math.sin(t + s) * 4,
          y - 23,
          o.x + s - Math.sin(t + s) * 3,
          y - 30,
        );
    }
    g.font = '700 13px system-ui,"Microsoft YaHei",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 4;
    g.strokeStyle = INK;
    g.strokeText(leftName(o), o.x, o.y + 32);
    g.fillStyle = PAPER;
    g.fillText(leftName(o), o.x, o.y + 32);
  }
}
