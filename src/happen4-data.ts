// 年俗见闻第二批的数值和文案。单独放一个不引用别人的模块，事件表在开头就能用。
export const ACCT = {
  sec: 35, // 灶王爷等多久
  touch: 58,
  sweet: 0.18, // 糖瓜粘嘴：下个 Boss 血少几成
  atk: 1, // 各条功劳给几级小属性
  money: 30,
  hp: 10,
  rr: 2,
  mood: 15,
};
export const POT = {
  sec: 28,
  r: 92, // 离锅多近算烤着
  heal: 0.025, // 每秒回几成血
  atk: 1.2, // 锅边伤害倍率
  first: 1.5, // 站过去几秒后第一波馋鬼到
  every: 5,
  n: 7, // 一波几只
  from: 330, // 馋鬼从多远扑来
  dmg: 0.6, // 馋鬼咬人轻一些
  coinMax: 25, // 打跑馋鬼最多掉多少铜钱
  full: 6, // 吃够几秒算尝过
};
export const STOVE = {
  sec: 32,
  near: 60, // 这么近火最大
  far: 240, // 这么远就没火了
  lo: 0.42, // 火候合适的区间
  hi: 0.72,
  need: 6, // 合适的火候一共要几秒
  burn: 4, // 火太旺一共几秒就糊
  meatHeal: 0.3,
  fishCoin: 30,
  riceP: 1,
  rawCoin: 8, // 半生不熟
  smokeR: 290, // 糊了的黑烟
  smokeStun: 3,
  smokeD: 30,
  smokeCoin: 10,
};
export const HUAPAO = {
  sec: 35,
  drop: 1.2, // 花炮落下要几秒
  touch: 34,
  goal: 56, // 终点圈半径
  n: 2, // 几只小年兽来抢
  hp: 5, // 它们血量是普通小年兽的几倍
  sp: 112,
  flee: 0.55, // 叼走后逃跑速度是玩家的几成
  again: 5, // 打跑一只，几秒后再来
  safe: 1.2, // 刚拿到手的保护时间
  coin: 35,
  pend: 1,
  heal: 0.15,
  miss: 8, // 摸到过但没送到
};
export const SNOWBALL = {
  sec: 20,
  r0: 22,
  r1: 64,
  grow: 0.055, // 每滚 1 远，大多少
  dist: 1500, // 滚这么远就碎
  hitR: 22, // 长到这么大才撞得飞
  d: 80,
  elite: 0.25,
  burst: 180,
  coinMax: 20,
  heal: 0.1,
  wait: 2, // 下雪几秒后出现
  p: 0.55, // 一局里有雪球的机会，由本局种子定
};
export const KIN = {
  sec: 28,
  near: 135, // 这么近就开始敲锣
  gong: 1.6, // 敲几秒震碎气泡
  touch: 46,
  sp: 46,
  coin: 12,
  reply: 16, // 回嘴逗乐了给多一点
  heal: 0.15, // 亲戚全哄高兴了
};
// [问题, 回嘴, 回嘴, 亲戚的反应]
export const KIN_ASK: [string, string, string, string][] = [
  ['啥时候放假呀？', '年兽放了我就放', '您一发红包我就放', '这孩子嘴真甜！'],
  ['又长高啦？', '是福气长高了', '是您看我的眼光高了', '哎哟，说得好！'],
  ['吃了没呀？', '就等您这顿呢', '吃了，还能再吃三碗', '能吃是福！'],
  ['还认得我不？', '认得！发红包最大方那位', '认得，越活越年轻那位', '哈哈哈算你认得！'],
  ['穿这么少不冷啊？', '心里热乎', '院里打妖怪打热了', '真精神！'],
  ['春联贴了没？', '贴了，可正了', '就等您来夸呢', '好好好，都好！'],
];
export const DUMP = {
  sec: 30,
  touch: 50,
  swaps: 5,
  show: 900, // 开头硬币亮多久（毫秒）
  gap: 460, // 两次交换隔多久
  calmGap: 900, // 减少动态效果时慢一点
  coin: 40,
  pend: 1,
  heal: 30, // 猜错也吃到一只饺子
};
export const FEAST = {
  need: 5, // 攒够几种吃的
  from: 300, // 最早几秒开席：放在中后段
  to: 560, // 通关前最晚几秒开席
  sec: 22,
  rise: 1.6,
  dist: 155, // 桌子升在离你多远
  R: 96, // 桌子半径
  ring: 190, // 绕桌跑，离桌边这么远都算推得动
  base: 0.55, // 自己慢慢转（弧度每秒）
  gear: 3.6, // 你绕一弧度，桌子转几弧度
  max: 7,
  step: 0.62, // 转多少弧度甩一道菜
  speed: 430,
  life: 0.95,
  d: 42,
  elite: 0.25, // 团圆时精英掉几成血
  heal: 0.3,
  coin: 25,
  pend: 1,
};
// 吃食的名字：FOOD 里的五样，加火锅、灶台菜和厨子的拿手菜
export const FEAST_NAME: Record<string, string> = {
  dumpling: '饺子',
  laba: '腊八粥',
  candy: '糖葫芦',
  wine: '屠苏酒',
  cake: '年糕',
  pot: '火锅',
  stove: '灶台菜',
  chef: '拿手菜', // 厨子自己炒的
};
