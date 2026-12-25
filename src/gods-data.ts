// 后加的 12 位神明：名称、说明、数值。只有数据，不引用别的模块。规则在 gods-1.ts、gods-2.ts、gods-3.ts，总管在 gods.ts。
// sec 有值的是限时神明；说明里的数字一律从这里取
export const GD = {
  yuelao: { sec: 40, n: 8, r: 380, share: 0.5, bossShare: 0.35, bossCap: 0.012 }, // bossCap：每秒最多传给 Boss 多少比例的血
  menshen: { sec: 35, gap: 74, r: 48, d: 46, tick: 0.5, push: 260 },
  nezha: { sec: 22, sp: 0.25, every: 0.1, r: 40, d: 26, life: 2.2 },
  erlang: { sec: 35, n: 3, weak: 1.5, dog: { d: 150, cd: 0.9, sp: 620 } },
  wukong: { sec: 32, every: 3.2, mul: 2.2 },
  mengpo: { more: 1 }, // 忘掉几级就重选几次，另外多送几次
  yanwang: { sec: 10, need: 40, hp: 0.4 },
  laojun: { up: 1 },
  leigong: { sec: 30, every: 3, n: 8, r: 62, d: 80 },
  longwang: { sec: 35, slow: 0.6, thunder: 1.5 },
  tudi: { n: 8, gap: 0.55, trap: 0.18 },
  fulushou: { luck: 0.25, money: 80, hp: 40 },
};
const pc = (x: number) => `${Math.round(x * 100)}%`;
type Info = { n: string; d: string; dur: string; seal: string };
export const GOD2: Record<keyof typeof GD, Info> = {
  yuelao: {
    n: '月老牵线',
    d: `${GD.yuelao.sec} 秒内红线拴住最多 ${GD.yuelao.n} 只妖怪，打一只，其他的也疼；有 Boss 就把它和小妖拴一起`,
    dur: `${GD.yuelao.sec} 秒`,
    seal: '月',
  },
  menshen: {
    n: '门神守护',
    d: `秦叔宝、尉迟恭一左一右护着你 ${GD.menshen.sec} 秒，挡住小怪和子弹`,
    dur: `${GD.menshen.sec} 秒`,
    seal: '门',
  },
  nezha: {
    n: '哪吒借轮',
    d: `踩上风火轮 ${GD.nezha.sec} 秒，跑得快 ${pc(GD.nezha.sp)}，跑过的地方一路着火`,
    dur: `${GD.nezha.sec} 秒`,
    seal: '哪',
  },
  erlang: {
    n: '二郎神开眼',
    d: `${GD.erlang.sec} 秒内天眼盯住最壮的 ${GD.erlang.n} 只，受到的伤害 +${pc(GD.erlang.weak - 1)}，哮天犬扑上去咬`,
    dur: `${GD.erlang.sec} 秒`,
    seal: '郎',
  },
  wukong: {
    n: '孙悟空来也',
    d: `${GD.wukong.sec} 秒内每隔 ${GD.wukong.every} 秒，变成你带的一件武器，放一记大的`,
    dur: `${GD.wukong.sec} 秒`,
    seal: '猴',
  },
  mengpo: {
    n: '孟婆端汤',
    d: `忘掉一样宝物、身手或小属性，有几级就重选几次，再多送 ${GD.mengpo.more} 次`,
    dur: '立即生效',
    seal: '汤',
  },
  yanwang: {
    n: '阎王宽限',
    d: `倒下时先不收你，${GD.yanwang.sec} 秒内打跑 ${GD.yanwang.need} 只就还阳，回 ${pc(GD.yanwang.hp)} 的血`,
    dur: '用掉才没',
    seal: '阎',
  },
  laojun: {
    n: '老君开炉',
    d: `随机一件武器直接升 ${GD.laojun.up} 级，满级又有搭档的直接进化`,
    dur: '立即生效',
    seal: '丹',
  },
  leigong: {
    n: '雷公电母',
    d: `${GD.leigong.sec} 秒内每隔 ${GD.leigong.every} 秒劈一轮雷，一轮 ${GD.leigong.n} 道`,
    dur: `${GD.leigong.sec} 秒`,
    seal: '雷',
  },
  longwang: {
    n: '龙王布雨',
    d: `下 ${GD.longwang.sec} 秒大雨，小怪速度只剩 ${pc(GD.longwang.slow)}，打雷的伤害 +${pc(GD.longwang.thunder - 1)}`,
    dur: `${GD.longwang.sec} 秒`,
    seal: '龙',
  },
  tudi: { n: '土地公刨宝', d: `在你身边连刨 ${GD.tudi.n} 个坑，多半是宝贝，偶尔刨出妖怪`, dur: '立即生效', seal: '土' },
  fulushou: {
    n: '福禄寿到',
    d: `得 ${GD.fulushou.money} 铜钱，生命上限 +${GD.fulushou.hp} 并回血，好运 +${pc(GD.fulushou.luck)}`,
    dur: '整局',
    seal: '福',
  },
};
