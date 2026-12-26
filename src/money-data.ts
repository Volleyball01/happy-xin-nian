// 局内铜钱的数值：年货摊、时间加成、奖罚上限、结算回购都在这里。
export const MONEY = {
  // 奇遇时间表里第几次（从 0 数）必是年货摊：3、6、9 分钟附近
  fortMarket: [2, 5, 8],
  afterWinSec: 180, // 通关后每 3 分钟保证一次年货摊（按真实时间）
  // 年货摊普通货：价格随分钟涨，公式保留
  shopGrowSec: 240,
  shopPrice: {
    dumpling: 12,
    shield: 12,
    sharpen: 30,
    packet: 45,
    bowl: 9,
    swap: 10,
  },
  // 豪华年货：第 1 次 120，第 2 次 300，第 3 次 480，之后每次 +180
  luxOptions: ['weapon', 'pend', 'god', 'shield'],
  luxBase: 120,
  luxStep: 180,
  luxPickFrom: 3, // 每次从 3 样里
  luxPick: 2, // 任选 2 样
  luxShield: 3,
  luxFullHeal: true, // 护盾那项同时回满血
  luxPend: 1, // 多选几次强化
  luxWeaponAll: false, // 只升一件没满级的武器
  luxHp: 0.15, // 没武器可升时换成生命上限 +15%
  // 固定给钱的事：max(底价, 底价 × 分钟数 / 6)，前 6 分钟不变；60 的财神正好每分钟 +10
  eventTurns: 6,
  caishen: 60,
  fulushou: 80,
  nofood: 30,
  // 小毛贼、物业罚款：max(原上限, 分钟数 × 12)
  thiefCapBase: 15,
  thiefCapMin: 12,
  fineBase: 30,
  fineMin: 12,
  // 结算：年货摊花掉的按八成算压岁钱
  shopPayback: 0.8,
};
