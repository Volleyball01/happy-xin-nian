// 五个角色的变身：条件和共用数值。这个文件不引用别的模块，说明文字和逻辑都从这里取数。
// 舞龙姑娘的金龙在 roles-data.ts 的 DRG.gold。目标：普通玩家 5 分钟左右变身，变了就一直到这局结束。
export const MORPH: Record<string, { n: string; hi: string; need: number }> = {
  lion: { n: '金狮王', hi: '金狮王登场！', need: 1850 },
  stilts: { n: '彩云仙人', hi: '彩云仙人下凡！', need: 285 },
  smith: { n: '火树银花', hi: '火树银花不夜天！', need: 2600 },
  chef: { n: '灶神附体', hi: '灶神附体，开大席！', need: 22 },
  cub: { n: '大年兽', hi: '年年长大啦！', need: 2400 },
};
// 每样东西算多少
export const MORPH_GAIN = {
  cai: 150, // 舞狮：采到一次青抵多少只
  calm: 4, // 高跷：挨打后停几秒不算
  iron: 2, // 打铁花匠：铁花打中一下抵多少只
  newDish: 2, // 厨子：没做过的菜多算几道
  pal: 12, // 小年兽：收一只跟班抵多少只
  soon: 0.8, // 攒到几成时提醒一声
};
