// 噩梦的“夜里变数”：过了“夕”以后，到点随机来一件事，坏的多、好的少，一夜不重样。数值和文案都在这里，规则在 omen.ts
export const OMEN = {
  at: [285, 345, 400, 440, 540, 625], // 第几秒来，和固定的大场面错开；最后一次在年兽战里
  late: 6, // 错过这么多秒就不补了（练功房跳时间）
  sec: 55, // 管一阵子的那几件事，管多久
  bad: 0.65, // 来的是坏事的机会
  wind: 1.7, // 妖风：妖怪快几倍
  mad: 2, // 借酒撒疯：碰到你疼几倍
  damp: 2.2, // 鞭炮受潮：武器出手间隔几倍
  elites: 6, // 一起上门的精英几只
  back: 14, // “夕”再来时血是头一回的几倍
  gifts: 2, // 好运上门：几个红包
  calm: 0.25, // 歇口气：出怪只剩几成
};
const pc = (x: number) => Math.round(Math.abs(x - 1) * 100) + '%';
type Row = { bad: 0 | 1; n: string; say: string; d: string; icon: string; last?: 1 };
export const OMENS: Record<string, Row> = {
  wind: { bad: 1, n: '妖风', say: '起妖风了：妖怪跑得飞快', d: `妖怪快 ${pc(OMEN.wind)}`, icon: 'mist', last: 1 },
  mad: {
    bad: 1,
    n: '借酒撒疯',
    say: '妖怪喝多了：碰一下更疼',
    d: `碰到妖怪疼 ${OMEN.mad} 倍`,
    icon: 'wine',
    last: 1,
  },
  empty: { bad: 1, n: '粮食被偷', say: '年货被偷光了：找不到吃的', d: '不掉吃的', icon: 'curse', last: 1 },
  damp: {
    bad: 1,
    n: '家伙受潮',
    say: '一阵雨气：家伙受潮了，出手变慢',
    d: `武器出手间隔变成 ${OMEN.damp} 倍`,
    icon: 'curse',
    last: 1,
  },
  elites: { bad: 1, n: '', say: `不请自来：${OMEN.elites} 只精英空着手上门`, d: '', icon: '' },
  back: { bad: 1, n: '', say: '回马枪：“夕”又回来了', d: '', icon: '' },
  calm: { bad: 0, n: '歇口气', say: '难得清静：妖怪来得少了', d: '妖怪来得少', icon: 'mist', last: 1 },
  gift: { bad: 0, n: '', say: `好运上门：天上掉下 ${OMEN.gifts} 个红包`, d: '', icon: '' },
  pend: { bad: 0, n: '', say: '灵光一闪：多选两次强化', d: '', icon: '' },
  crowd: { bad: 0, n: '', say: '街坊来帮忙：放着鞭炮护着你', d: '', icon: '' },
  feast: { bad: 0, n: '', say: '街坊送饺子：回满血，护盾 +3', d: '', icon: '' },
};
