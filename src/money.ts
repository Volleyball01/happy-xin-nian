// 局内铜钱的公用函数。数值在 money-data.ts。
import { T } from './state';
import { shuf } from './save';
import { MONEY } from './money-data';

export const moneyMinute = () => Math.floor(T / 60);
// 固定给钱的事件：max(底价, 底价 × 分钟数 / 6)，每分钟约涨底价的六分之一，前 6 分钟不变
export const eventMoney = (base: number) => Math.max(base, Math.round((base * moneyMinute()) / MONEY.eventTurns));
// 年货摊普通货的涨价倍率
export const shopGrow = () => 1 + T / MONEY.shopGrowSec;
export const shopPrice = (base: number) => Math.round(base * shopGrow());
// 豪华年货第 n+1 次的价格（n 从 0 数）
export const luxPrice = (n: number) => MONEY.luxBase + MONEY.luxStep * Math.max(0, n);
// 小毛贼偷钱上限、小区物业罚款上限
export const thiefCap = () => Math.max(MONEY.thiefCapBase, moneyMinute() * MONEY.thiefCapMin);
export const townFineMax = () => Math.max(MONEY.fineBase, moneyMinute() * MONEY.fineMin);
// 通关后下一个 3 分钟整点（12:00、15:00……）
export const nextMarketAt = (t: number) => (Math.floor(t / MONEY.afterWinSec) + 1) * MONEY.afterWinSec;
// 结算总额：剩下的钱 + 年货摊花掉的八成 + 额外奖励，再乘难度倍率
export const payTotal = (money: number, spent: number, extra: number, coin: number) =>
  Math.round((money + spent * MONEY.shopPayback + extra) * coin);
// 一局 12 次奇遇的袋子：第 3、6、9 分钟固定年货摊，其余时间不再随机出摊
export const fortuneBag = (r: () => number) => {
  const others = shuf(['snow', 'mid', 'gamble', 'riddle', 'snow', 'mid', 'gamble', 'riddle'], r).slice(0, 3),
    rest = shuf(['cai', 'cai', 'cai', ...others], r),
    pre = Array.from({ length: 9 }, (_, i) => (MONEY.fortMarket.includes(i) ? 'market' : rest.shift()!));
  return pre.concat(shuf(['snow', 'mid', 'gamble', 'riddle', 'cai'], r).slice(0, 3));
};
