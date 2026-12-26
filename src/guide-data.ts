// 攻略和推荐出装的内容。数值尽量从各数据表取，免得改了数值攻略还是旧的；出装练功房的预设也用
import { BOSS_AT, clock } from './util';
import { LOT } from './lot-data';
import { FEAR } from './nianfight';
import { SY, WP, WP_MAX, WP_SLOTS, PS_SLOTS } from './data-gear';

export type Build = { n: string; wp: string[]; evo?: Record<string, number>; ps: string[]; how: string };
// 每套四件武器，搭档宝物都在 ps 里；头两件宝物最先拿
export const BUILDS: Record<string, Build> = {
  fire: {
    n: '雷火灯笼',
    wp: ['thunder', 'firework', 'lantern', 'ironI'],
    evo: { firework: 2 },
    ps: ['bowl', 'dump', 'fu', 'lock', 'clock', 'rope'],
    how: '远处有天雷和窜天猴，近身有灯笼和铁花，没有短板，打年兽也快。拿不准就练这套。',
  },
  drum: {
    n: '敲锣打鼓',
    wp: ['thunder', 'gong', 'cracker', 'scissors'],
    ps: ['bowl', 'dump', 'fu', 'gourd', 'clock', 'shoes'],
    how: '锣声推开妖怪，剪刀剪断子弹，雷和爆竹负责输出。怕被围住的人用这套最踏实。',
  },
  yard: {
    n: '满院灯火',
    wp: ['lantern', 'ironI', 'firework', 'censer'],
    ps: ['bowl', 'dump', 'lock', 'wind', 'fu', 'clock'],
    how: '四件武器两两都能连携，烟、火、灯笼搅在一起。要贴着怪群绕圈，让它们踩进烟里。',
  },
  candy: {
    n: '糖里藏炮',
    wp: ['skewer', 'firework', 'cracker', 'lantern'],
    ps: ['bowl', 'dump', 'rope', 'clock', 'fu', 'gourd'],
    how: '糖葫芦串把小怪串成一串，甩开时又蹦爆竹又炸烟花。怪越多越过瘾。',
  },
};
// 这几件武器凑得出的连携
export const buildSyn = (wp: string[]) => SY.filter(([a, b]) => wp.includes(a) && wp.includes(b)).map(s => s[2]);

type Tip = [string, string]; // 标题、正文
export const GUIDE_BASIC = (): Tip[] => [
  ['先弄清目标', `撑到 ${clock(BOSS_AT)}，年兽登场，打赢它就过年了。武器会自己打，你只管走位、翻滚和放大招。`],
  ['铜钱就是经验', '妖怪掉的铜钱要走过去捡，捡了才升级。一直躲着不捡，等级上不去，后面会越来越难。'],
  ['开局别光躲', '沿着怪群的外圈绕，边打边捡。头两分钟妖怪不多，正是攒等级的时候，打得顺能到 14 级上下。'],
  ['翻滚用来穿出去', '翻滚那一下不会受伤。别一见妖怪就滚，留着在快被围住时朝空的地方冲。'],
  [
    '武器怎么进化',
    `最多带 ${WP_SLOTS} 件武器、${PS_SLOTS} 种宝物。武器升到 ${WP_MAX} 级，再有它的搭档宝物，升级时就会出现进化。搭档是谁，图鉴里写着。`,
  ],
  ['两道坎', `3:00 的“夕”和 ${clock(BOSS_AT)} 的年兽。“夕”来之前先把血补满，大招和翻滚都留好。`],
  ['看推荐标记', '升级、请神明、贴春联时，带“推荐”的是高手会选的。想自己琢磨，可以在操作设置里关掉。'],
];
export const GUIDE_PRO = (): Tip[] => [
  ['聚宝盆趁早拿', '捡得远、经验多，越早拿越赚。实测把它往后放，到 10 分钟会少十来级。'],
  ['别死守两把武器', '前期看到好武器就补上，四件都升起来，比只冲两件等级更高。宝物留好格子给搭档。'],
  ['连锁和多一发', '“连锁”和“多一发”对好几件武器都有用，见到就拿。换一批也别省，三张都一般就换。'],
  ['采青要站满', '采青得在圈里站满 8 秒，给两次强化。先清掉附近的妖怪，再进去站着。'],
  [
    '求签怎么选',
    `每局 ${LOT.at.map(clock).join('、')} 各求一次。提前留点铜钱，抽到下下签就换，第一次 ${LOT.cost} 铜钱。`,
  ],
  ['大招什么时候放', '妖怪挤成一堆、两只精英一起来、或者快没血又被围住时放。攒满了别一直捏着，打年兽时一好就用。'],
  ['打年兽靠吓', `去碰红灯笼、铜锣和鞭炮，离年兽越近吓得越狠，吓满 ${FEAR.layers} 次它就跑。比硬打平均快一分钟左右。`],
  ['噩梦看手气', '噩梦的后半夜会随机来事。起妖风、妖怪撒疯时先保命，别贪铜钱；来了好事就趁机多打。'],
];
