// 除夕夜的数值和逻辑：天色只跟时间走，年味跟打得好不好走。这里不画东西，绘制在 lights.ts。
// 全部不用随机数，不影响对局的随机序列。
import { P, BS, T } from './state';
import { clamp } from './util';
import { sfx } from './audio';
import { note, say } from './stats';

// 年味数值：改快慢只动这里
export const MOOD = {
  max: 100,
  // 击退一只小怪涨 kill / (1 + (T / killT) ^ killP)：后期怪多，每只涨得少
  kill: 0.057,
  killT: 200,
  killP: 1.8,
  hitRest: 10, // 挨打后这么多秒内，击退小怪不涨年味（写 0 就是没有这条）
  elite: 2,
  boss: 6,
  cai: 6,
  riddle: 6,
  roar: 15, // Boss 登场吼一声掉多少
  scareT: 20, // 年兽害怕几秒（这段时间恐惧也涨得更快，见 nianfight.ts 的 FEAR.scare）
  scareSp: 0.8, // 害怕时的移速倍率
  scareHurt: 1.2, // 害怕时受到的伤害倍率
};
export const MOOD_TXT = {
  full: ['灯火满院，红红火火！', '满院灯火，年年有余！', '家家灯火，岁岁平安！', '灯火通明，喜气洋洋！'],
  scare: '灯火满院，年兽更怕了！',
  hint: '打妖怪，院子就亮',
};

export const moodFull = () => !!P.moodOn;
export function moodAdd(n: number) {
  if (P.moodOn || !(n > 0)) return;
  P.mood = Math.min(MOOD.max, P.mood + n);
  if (P.mood >= MOOD.max) moodFill();
}
// 涨满：记一次、报喜，年兽在场就吓它。绘制层看到 moodN 变了就放烟花。
function moodFill() {
  P.moodOn = true;
  P.moodN++;
  note(MOOD_TXT.full[(P.moodN - 1) % MOOD_TXT.full.length], 32);
  sfx('full');
  for (const b of BS) if (b.fin && b.hp > 0) scareBoss(b);
}
// 掉年味。年兽战里的吼叫也用这个；返回实际掉了多少
export function moodRoar(n = MOOD.roar) {
  const d = Math.min(P.mood, n);
  if (d <= 0) return 0;
  P.mood -= d;
  P.moodOn = false;
  say('年味 -' + Math.round(d), P.x, P.y - 58, '#ffb35c', 20);
  return d;
}
export function scareBoss(b, sec = MOOD.scareT) {
  b.scare = Math.max(b.scare || 0, sec);
  note(MOOD_TXT.scare, 32);
}
// Boss 登场：满格迎来年兽就吓住它，不掉年味；其他情况都被吼掉一点
export function moodBossIn(b) {
  if (b.fin && P.moodOn) scareBoss(b);
  else moodRoar();
}
export function moodKill(e) {
  if (e.boss) moodAdd(MOOD.boss);
  else if (e.el > 2) moodAdd(MOOD.elite);
  else if (T - P.moodHit >= MOOD.hitRest) moodAdd(MOOD.kill / (1 + (T / MOOD.killT) ** MOOD.killP));
}

// 顶栏小字：开局先说明年味是什么
export const moodHint = () => (T < 12 ? MOOD_TXT.hint : '');

// 天色：[秒, 地面乘上的颜色 0-1, 夜有多深 0-1, 夕阳余晖 0-1]
export const SKY: [number, number[], number, number][] = [
  [0, [1, 0.88, 0.86], 0, 1],
  [100, [0.96, 0.78, 0.76], 0.15, 0.95],
  [200, [0.74, 0.6, 0.76], 0.45, 0.55],
  [320, [0.46, 0.5, 0.82], 0.78, 0.15],
  [450, [0.33, 0.44, 0.8], 0.94, 0],
  [600, [0.28, 0.4, 0.78], 1, 0],
];
const SKY_DAWN: [number[], number, number] = [[1, 0.95, 0.86], 0, 0.35];
// sun 是日出进度 0-1（跨年和天亮演出时用），0 就是按时间走
export function skyAt(t: number, dawn = false, sun = 0): { amb: number[]; night: number; dusk: number } {
  if (dawn) return { amb: SKY_DAWN[0], night: SKY_DAWN[1], dusk: SKY_DAWN[2] };
  let i = 0;
  while (i < SKY.length - 2 && t >= SKY[i + 1][0]) i++;
  const a = SKY[i],
    b = SKY[i + 1],
    q = clamp((t - a[0]) / (b[0] - a[0]), 0, 1),
    mix = (x, y) => x + (y - x) * q;
  const sky = { amb: a[1].map((v, k) => mix(v, b[1][k])), night: mix(a[2], b[2]), dusk: mix(a[3], b[3]) };
  if (!(sun > 0)) return sky;
  const up = (x, y) => x + (y - x) * Math.min(1, sun);
  return {
    amb: sky.amb.map((v, k) => up(v, SKY_DAWN[0][k])),
    night: up(sky.night, SKY_DAWN[1]),
    dusk: up(sky.dusk, SKY_DAWN[2]),
  };
}
