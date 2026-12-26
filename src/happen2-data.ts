// 麻将三刻、红包怪、小毛贼、刮刮乐的数值。事件表在开头就能用。
import { eventMoney } from './money';
export const MJ = {
  sec: 30,
  kinds: ['zhong', 'fa', 'bai', 'tong', 'wan'],
  names: ['红中', '发财', '白板', '一筒', '八万'],
  batch: 4, // 每一批牌从五种里挑几种，每种三张
  first: 8, // 开场先撒几张
  gap: 0.65, // 之后隔多久掉一张
  lie: 12, // 落地后躺几秒
  need: 3, // 碰几次胡
  r: 210, // “碰！”掀飞的半径
  d: 45, // 伤害，随时间成长
  pengCoin: 8, // 每碰一次掉多少铜钱
  elite: 0.25, // “胡了！”精英掉多少比例的最大血量
  huCoin: 20,
  huPend: 1,
  leftCoin: 5, // 时间到没胡，每碰过一次再给多少
};
export const RUNNER = {
  sec: 20,
  hits: 10, // 要打中几下
  cool: 0.25, // 两下之间至少隔多久
  sp: 0.82, // 速度是玩家的几成
  rest: [3.2, 0.9], // 每过几秒停下喘几秒
  drip: 1.2, // 隔多久掉 1 铜钱
  coin: 30,
  pend: 1,
  face: 1.4, // 跑掉前做几秒鬼脸
};
export const THIEF = {
  times: [185, 300, 430], // 出现时间，各再随机晚 0 到 jitter 秒
  jitter: 60,
  third: 0.5, // 第三只出现的几率
  hits: 6,
  cool: 0.2,
  sp: 150, // 靠近时的速度
  flee: 0.8, // 偷到后逃跑速度是玩家的几成
  run: 8, // 逃几秒就跑掉了
  wait: 20, // 一直没偷着，过多久自己走
  rate: 0.2, // 偷走手头铜钱的几成
  cap: 15, // 最多偷多少
  back: 2, // 打倒后几倍还
};
// 这两种血量是垫出来的，只数打中几下，别的地方不要按血量结算
export const runner = e => e.k === 'hbman' || e.k === 'thief';
export type ScratchOut = { p: number; money: number; pend?: number; miss?: boolean };
export const SCRATCH: { n: string; tag: string; out: ScratchOut[] }[] = [
  { n: '稳稳当当', tag: '肯定有奖', out: [{ p: 1, money: 15 }] },
  {
    n: '试试手气',
    tag: '中等',
    out: [
      { p: 0.5, money: 35 },
      { p: 0.5, money: 5 },
    ],
  },
  {
    n: '搏一搏',
    tag: '大奖或惠顾',
    out: [
      { p: 0.25, money: 20, pend: 1 },
      { p: 0.75, money: 5, miss: true },
    ],
  },
];
export const scratchPrize = (o: ScratchOut, money = eventMoney(o.money)) =>
  o.miss ? `谢谢惠顾，安慰奖 ${money} 铜钱` : (o.pend ? `多选 ${o.pend} 次强化 + ` : '') + `${money} 铜钱`;
export const scratchTxt = (i: number) =>
  SCRATCH[i].out.map(o => `${Math.round(o.p * 100)}%：${scratchPrize(o)}`).join('；');
export const SCRATCH_MISS = [
  '谢谢惠顾，福气先欠着',
  '谢谢惠顾，手气留给年夜饭',
  '谢谢惠顾，再接再厉过大年',
  '谢谢惠顾，这张刮得很圆',
];
