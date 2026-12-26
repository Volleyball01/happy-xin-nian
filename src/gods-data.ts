// 后加的 12 位神明：名称、说明、数值。规则在 gods-1.ts、gods-2.ts、gods-3.ts，总管在 gods.ts。
// sec 有值的是限时神明；说明里的数字一律从这里取
import { eventMoney } from './money';
import { MONEY } from './money-data';
export const GD = {
  yuelao: { sec: 40, n: 8, r: 380, share: 0.5, bossShare: 0.35, bossCap: 0.012 }, // bossCap：每秒最多传给 Boss 多少比例的血
  menshen: { sec: 35, gap: 74, r: 54, d: 70, tick: 0.5, push: 260 },
  nezha: { sec: 22, sp: 0.25, every: 0.1, r: 44, d: 45, life: 2.6 },
  erlang: { sec: 35, n: 3, weak: 1.8, dog: { d: 220, cd: 0.9, sp: 620 } },
  wukong: { sec: 32, every: 2.6, mul: 3.5 },
  mengpo: { more: 1 }, // 忘掉几级就重选几次，另外多送几次
  yanwang: { sec: 10, need: 60, hp: 0.4, boss: 10, elite: 5, max: 2 }, // boss、elite：顶几只；max：宽限最多攒几次
  laojun: { up: 1 },
  leigong: { sec: 30, every: 3, n: 10, r: 70, d: 130 },
  longwang: { sec: 35, slow: 0.7, thunder: 1.5, heal: 0.06, every: 5 },
  tudi: { n: 8, gap: 0.55, trap: 0.1 },
  fulushou: { luck: 0.25, money: 80, hp: 40 },
};
// 打怪型的神在场时你受伤打几折。光加伤害帮不上忙：多半是一点点被磨掉血倒下的。几位同时在也只算一次
export const GOD_GUARD = { mul: 0.7, who: ['wukong', 'nezha', 'erlang', 'leigong', 'longwang'] };
// 孙悟空变的各样家伙：t 开打时刻（秒），l 整段多长，r/len/w 打多大
export const WK = {
  staff: { l: 0.9, r: 190 },
  cracker: { l: 1.1, t: 0.65, r: 165 },
  firework: { l: 1.3, t: 0.6, r: 190 },
  gong: { l: 1.2, t: 0.35, gap: 0.2, r: [150, 220, 290] },
  thunder: { l: 1.1, t: 0.55, r: 155 },
  scissors: { l: 1.1, t: 0.55, len: 390, w: 80 },
  lantern: { l: 1.4, t: 0.3, sec: 0.9, orbit: 135, r: 68 },
  ironI: { l: 1.2, t: 0.5, r: 320, half: 1.1 },
  censer: { l: 1.6, t: 0.5, gap: 0.3, n: 4, r: 165 },
  skewer: { l: 1.1, t: 0.5, len: 440, w: 55 },
};
// 老君：pop 几秒出丹，fly 丹飞多久，l 整段
export const LJ = { pop: 1, fly: 0.4, l: 1.8 };
const pc = (x: number) => `${Math.round(x * 100)}%`;
type Info = { n: string; d: string; dur: string; seal: string };
export const GOD2: Record<keyof typeof GD, Info> = {
  yuelao: {
    n: '月老牵线',
    d: `${GD.yuelao.sec} 秒内红线拴住最多 ${GD.yuelao.n} 只，打一只，其他掉 ${pc(GD.yuelao.share)}；有 Boss 就和小妖拴一起，打小妖它掉 ${pc(GD.yuelao.bossShare)}`,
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
    d: `踩上风火轮 ${GD.nezha.sec} 秒，跑得快 ${pc(GD.nezha.sp)}，跑过的地方一路着火，你受伤少 ${pc(1 - GOD_GUARD.mul)}`,
    dur: `${GD.nezha.sec} 秒`,
    seal: '哪',
  },
  erlang: {
    n: '二郎神开眼',
    d: `${GD.erlang.sec} 秒内天眼盯住最壮的 ${GD.erlang.n} 只，它们受伤 +${pc(GD.erlang.weak - 1)}，哮天犬扑上去咬，你受伤少 ${pc(1 - GOD_GUARD.mul)}`,
    dur: `${GD.erlang.sec} 秒`,
    seal: '郎',
  },
  wukong: {
    n: '大圣来也',
    d: `${GD.wukong.sec} 秒内每隔 ${GD.wukong.every} 秒，变成你带的一件武器放一记大的；没带武器就抡金箍棒，你受伤少 ${pc(1 - GOD_GUARD.mul)}`,
    dur: `${GD.wukong.sec} 秒`,
    seal: '猴',
  },
  mengpo: {
    n: '孟婆端汤',
    d: `忘掉一样宝物、身手或小属性，有几级就重选几次，再多送 ${GD.mengpo.more} 次；不想喝也照样送 ${GD.mengpo.more} 次`,
    dur: '立即生效',
    seal: '汤',
  },
  yanwang: {
    n: '阎王宽限',
    d: `倒下时先不收你，${GD.yanwang.sec} 秒内打跑 ${GD.yanwang.need} 只就还阳，回 ${pc(GD.yanwang.hp)} 的血（Boss 算 ${GD.yanwang.boss} 只，精英算 ${GD.yanwang.elite} 只；最多攒 ${GD.yanwang.max} 次）`,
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
    d: `${GD.leigong.sec} 秒内每隔 ${GD.leigong.every} 秒劈一轮雷，一轮 ${GD.leigong.n} 道；龙王也在时，雷劈得更狠，你受伤少 ${pc(1 - GOD_GUARD.mul)}`,
    dur: `${GD.leigong.sec} 秒`,
    seal: '雷',
  },
  longwang: {
    n: '龙王布雨',
    d: `下 ${GD.longwang.sec} 秒大雨，小怪速度只剩 ${pc(GD.longwang.slow)}，打雷的伤害 +${pc(GD.longwang.thunder - 1)}，每 ${GD.longwang.every} 秒回 ${pc(GD.longwang.heal)} 的血，你受伤少 ${pc(1 - GOD_GUARD.mul)}`,
    dur: `${GD.longwang.sec} 秒`,
    seal: '龙',
  },
  tudi: {
    n: '土地公刨宝',
    d: `在你身边连刨 ${GD.tudi.n} 个坑，多半是铜钱、吃的和小道具，偶尔刨出妖怪`,
    dur: '立即生效',
    seal: '土',
  },
  fulushou: {
    n: '福禄寿到',
    get d() {
      return `得 ${eventMoney(MONEY.fulushou)} 铜钱，生命上限 +${GD.fulushou.hp} 并回血，好运 +${pc(GD.fulushou.luck)}；再请还能叠加`;
    },
    dur: '整局',
    seal: '福',
  },
};
