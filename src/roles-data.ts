// 舞龙姑娘、厨子、小年兽的数值都在这里。这个文件不引用别的模块，说明文字和逻辑都从这里取数。

// 舞龙姑娘：吃一样东西接一节，逻辑在 dragon.ts
export const DRG = {
  start: 8, // 开局几节
  max: 24, // 最多几节
  gap: 23, // 前 start 节隔多远
  gapBack: 17, // 后面的节挤紧一点，长龙不占太多地方
  dmg: 20, // 龙身碰一下的伤害，随时间成长
  grow: 45, // 前 early 秒每这么多秒涨一倍，之后慢一点，靠龙变长补上
  early: 45,
  later: 300,
  r: 15,
  again: 0.4,
  // 前几节碰到妖怪推开的力度，pushT 秒内慢慢减到 pushMin 倍；后接的节不推
  push: 6,
  pushMin: 0,
  pushT: 90,
  // 武器挂在第几节（从 0 数）、哪些能挂、伤害打几折、化龙后几折
  arm: {
    at: [2, 5, 8, 11],
    k: ['cracker', 'lantern', 'gong', 'scissors', 'firework', 'ironI', 'skewer'],
    m: 0.2,
    slow: 6, // 出手比主角手里的慢几倍
    gold: 0.35,
  },
  lamp: 27, // 挂在龙身上的一对灯笼离龙身多远
  // 翻滚甩尾：sec 甩多久、r 短龙和满长时的半径
  whip: { sec: 0.42, d: 12, r0: 46, r: [105, 165], push: 20, turns: 1.15 },
  // 翻滚路线留下的纸龙
  paper: { sec: 3, d: 6, r: 24, tick: 0.35, max: 3 },
  // 金龙：龙身伤害倍率、甩尾多远、甩尾时炸几朵烟花
  gold: { d: 1.3, r: 24, fire: 5, fireR: 58, fireD: 16 },
};
// 厨子：捡食材，凑够就炒，逻辑在 chef.ts
export const CHEF = {
  need: 5, // 几样食材开一锅
  every: 2.8, // 至少隔多久掉一样
  life: 14, // 食材在地上放多久
  max: 9,
  pick: 96, // 多近会飞过来
  // 颠勺：平时的攻击
  ladle: { cd: 1.2, d: 9, r: 92, arc: 2.1, push: 50 },
  // 支锅：炒 sec 秒，颠 toss 下，每下烫一圈
  wok: { sec: 1.35, toss: 3, r: 112, d: 13, push: 80 },
  heal: 0.06, // 红烧肉回血
  hot: { sec: 8, pw: 0.15, r: 0.3 }, // 辣子鸡：伤害和颠勺范围
  dump: { n: 12, d: 14, r: 50, sp: 430, life: 2.6 }, // 满院甩饺子
  fish: { r: 230, d: 28, stun: 0.4, push: 250, money: 6 }, // 年年有余
};
// 小年兽：小妖怪见了它会跟着走，逻辑在 cub.ts
export const CUB = {
  away: 2, // 累计吓跑年兽几次解锁
  see: 150, // 多近的小年兽妖怪会愣一下，愣住了就一定跟来
  awe: 0.25, // 愣多久
  run: { sp: 460, sec: 1.2 }, // 跑过来多快，最多跑多久
  joinCd: 3, // 至少隔多久收一只
  need: 6, // 几只跟班吼一声
  gap: 25,
  bump: { d: 7, r: 15, cd: 0.5, push: 90 }, // 跟班撞一下
  roar: { r: 160, push: 150, stun: 0 },
  shot: { d: 14, r: 24, sp: 500, life: 0.95, boom: 66, boomD: 14 }, // 撒出去的跟班
  loud: ['cracker', 'firework', 'gong'],
  loudMul: 1.1,
  jump: { every: 5, sec: 0.7, sp: 1.35 }, // 一惊一乍
  elder: { stun: 2.2, every: 14, coins: 5, money: 2 }, // 年兽战里的长辈
  hint: '院墙外头，好像有个小家伙在偷看灯笼',
};
