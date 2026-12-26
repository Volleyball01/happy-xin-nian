// 数据表：补给、道具、神明、灯谜、角色、难度、成就、妖怪
import { FOES, FOE_EXTRA } from './foes-data';
import { P } from './state';
import { BOSS_AT } from './util';
import { heal } from './stats';
import { edict } from './items';
import { DRG, CHEF, CUB } from './roles-data';
import { GOD2 } from './gods-data';
import { godStart, godHello } from './gods';
import { eventMoney } from './money';
import { MONEY } from './money-data';

// 限时效果的总时长（秒）
export const DUR = {
  laba: 10,
  candy: 10,
  wine: 12,
  cake: 8,
  gold: 5,
  mirror: 9,
  mist: 6,
  shengshang: 40,
  zuzong: 40,
  clone: 35,
  guard: 40,
  villager: 10,
  wx: 32,
  nofood: 90,
};
// 官兵：第一个是将军。伤害都会随时间成长
export const GUARD = {
  n: 8,
  dmg: 60, // 每枪伤害
  cd: 0.35,
  big: 110, // 将军震地的伤害、范围、间隔
  bigR: 125,
  bigCd: 2.2,
  boss: 0.12, // 对 Boss 只有这么多，免得年兽被官兵包办
};
// 补给：[掉落权重, 名称, 说明]
export const FOOD = {
  dumpling: [5, '饺子', '立刻回 30 血'],
  laba: [2.4, '腊八粥', `${DUR.laba} 秒内持续回血`],
  candy: [2, '糖葫芦', '跑得飞快'],
  wine: [1.5, '屠苏酒', '伤害 +50%，但走路打晃'],
  cake: [1.6, '年糕', '粘住身边的敌人'],
};
// 道具：[掉落权重, 名称, 说明]
export const ITEM = {
  bomb: [3, '炸弹', '炸翻一大片'],
  poison: [2, '毒雾', '原地放毒'],
  crowd: [2, '街坊闹春', `六位街坊围着你放鞭炮，${DUR.villager} 秒`],
  shield: [3, '护盾', '挡 3 次伤害'],
  gold: [1, '金身', `${DUR.gold} 秒无敌`],
  mirror: [1.5, '照妖镜', '子弹弹回去'],
  mist: [1.6, '迷雾', '敌人找不到你'],
  dispel: [2.2, '驱散', '震退全场并清掉子弹'],
};
// 顶栏限时效果的显示名
export const BUFF = {
  laba: '腊八粥',
  candy: '糖葫芦',
  wine: '屠苏酒',
  cake: '年糕',
  gold: '金身',
  mirror: '照妖镜',
  mist: '迷雾',
  shengshang: '钟馗捉鬼',
  zuzong: '祖宗撑腰',
};
// 菩萨给几层护盾
export const GOD_SH = 2;
// 请过几位不同的神明算“诸神庇佑”
export const GOD_ACH = 7;
// 神明：名称、说明和效果 go()
export const GOD: Record<string, { n: string; d: string; dur: string; go: () => void }> = {
  guanyin: {
    n: '菩萨洒露',
    d: `回复 70% 生命，${DUR.laba} 秒内继续回血，护盾挡 ${GOD_SH} 次伤害`,
    dur: `${DUR.laba} 秒`,
    go() {
      heal(P.mhp * 0.7);
      P.bf.laba = DUR.laba;
      P.sh = Math.min(6, P.sh + GOD_SH);
    },
  },
  shengshang: {
    n: '钟馗捉鬼',
    d: `${DUR.shengshang} 秒内所有伤害翻倍`,
    dur: `${DUR.shengshang} 秒`,
    go() {
      P.bf.shengshang = DUR.shengshang;
    },
  },
  zuzong: {
    n: '祖宗撑腰',
    d: `${DUR.zuzong} 秒内受伤减半，经验 +60%，好运连连`,
    dur: `${DUR.zuzong} 秒`,
    go() {
      P.bf.zuzong = DUR.zuzong;
    },
  },
  mazu: {
    n: '妈祖渡海',
    d: '倒下时复活一次，回复一半生命',
    dur: '用掉才没',
    go() {
      if (!P.dm) P.rev++;
    },
  },
  laotian: {
    n: '老天显灵',
    d: `召来一个分身，和你一样能打，陪你 ${DUR.clone} 秒`,
    dur: `${DUR.clone} 秒`,
    go() {
      P.clone = { x: P.x - 60, y: P.y, dx: 1, dy: 0, cd: {}, t: DUR.clone, m: 1 };
    },
  },
  huang: {
    n: '皇上下旨',
    d: `圣旨清掉全场小怪，打晕 Boss，将军带 ${GUARD.n - 1} 个官兵护驾 ${DUR.guard} 秒`,
    dur: `护驾 ${DUR.guard} 秒`,
    go() {
      edict();
    },
  },
  caishen: {
    n: '财神送宝',
    get d() {
      return `得 ${eventMoney(MONEY.caishen)} 铜钱，多选一次强化`;
    },
    dur: '立即生效',
    go() {
      P.money += eventMoney(MONEY.caishen);
      P.pend++;
    },
  },
  // 后加的 12 位，见 gods-data.ts
  ...Object.fromEntries(
    Object.entries(GOD2).map(([k, o]) => [
      k,
      {
        n: o.n,
        get d() {
          return o.d;
        },
        dur: o.dur,
        go: () => godStart(k),
      },
    ]),
  ),
};
// 最早这几位请到时记一笔，亮相画面见 gods-0-draw.ts
for (const k of ['guanyin', 'shengshang', 'zuzong', 'mazu', 'laotian', 'caishen']) {
  const go = GOD[k].go;
  GOD[k].go = () => {
    go();
    godHello(k);
  };
}
// 灯谜：[谜面, 正确答案, 错误项, 错误项]
export const RID = [
  ['麻屋子，红帐子，里面住个白胖子', '花生', '核桃', '石榴'],
  ['千条线，万条线，掉到水里看不见', '雨', '柳条', '面条'],
  ['小小诸葛亮，稳坐军中帐，摆下八卦阵，专捉飞来将', '蜘蛛', '青蛙', '猫'],
  ['有面没有口，有脚没有手，虽有四只脚，自己不会走', '桌子', '镜子', '乌龟'],
  ['弟兄七八个，围着柱子坐，大家一分手，衣服就扯破', '大蒜', '橘子', '香蕉'],
  ['身穿绿衣裳，肚里水汪汪，生的儿子多，个个黑脸膛', '西瓜', '黄瓜', '葡萄'],
  ['一个小姑娘，生在水中央，身穿粉红衫，坐在绿船上', '荷花', '青蛙', '桃花'],
  ['有时落在山腰，有时挂在树梢，有时像面圆镜，有时像把镰刀', '月亮', '风筝', '太阳'],
  ['五个兄弟，住在一起，名字不同，高矮不齐', '手指', '筷子', '家人'],
  ['一加一不是二（打一字）', '王', '三', '田'],
  ['十五天（打一字）', '胖', '明', '朋'],
  ['上下一体（打一字）', '卡', '中', '串'],
  ['人在草木中（打一字）', '茶', '花', '苗'],
  ['有头没有尾，有角没有嘴，扳动它的角，嘴里直流水', '水龙头', '茶壶', '牛'],
];
// 角色：hp 生命，sp 移速倍率，cost 解锁所需压岁钱；hide 是隐藏角色，没解锁时只给一句提示
export const CH: Record<string, { n: string; d: string; hp: number; sp: number; cost: number; hide?: string }> = {
  lion: { n: '舞狮少年', d: '攻守均衡，生命 100', hp: 100, sp: 1, cost: 0 },
  dragon: {
    n: '舞龙姑娘',
    d: `吃东西龙就长一节，最长 ${DRG.max} 节，能挂武器，翻滚甩尾。生命 120，稍慢`,
    hp: 120,
    sp: 0.95,
    cost: 300,
  },
  stilts: { n: '高跷艺人', d: '普通小年兽和蝙蝠够不着，但子弹更疼。生命 80', hp: 80, sp: 1.05, cost: 500 },
  smith: { n: '打铁花匠', d: '自带铁花，攻击范围 +25%。生命 75', hp: 75, sp: 1, cost: 800 },
  chef: {
    n: '颠勺厨子',
    d: `捡够 ${CHEF.need} 样食材就支锅开炒，菜能回血也能打妖怪。生命 78`,
    hp: 78,
    sp: 1,
    cost: 1000,
  },
  cub: {
    n: '守岁小年兽',
    d: `小妖怪跟着它走，凑够 ${CUB.need} 只吼一声撒出去。怕响。生命 75，稍快`,
    hp: 75,
    sp: 1.05,
    cost: 0,
    hide: CUB.hint,
  },
};
// 难度：hp 血量、dmg 伤害、sp 速度、coin 压岁钱倍率
// 后半场小怪慢慢跑起来：from 秒开始，full 秒到顶，最多快 sp。不加血，逼人走位；年兽登场后不再算
// more 是同一段时间里多出多少怪
export const LATE = { from: 300, full: 420, sp: 0.3, more: 0.25 };
// late：困难和噩梦才有。过了“夕”之后慢慢加上去的倍数：hp 血（Boss 也加）、dmg 小怪伤害、more 怪的数量、boss Boss 伤害。from 秒开始，full 秒加满，打赢年兽后不再算
export const DF: {
  n: string;
  hp: number;
  dmg: number;
  sp: number;
  coin: number;
  late?: { from: number; full: number; hp: number; dmg: number; more: number; boss: number };
}[] = [
  { n: '普通', hp: 1.25, dmg: 1.18, sp: 1, coin: 1 },
  {
    n: '困难',
    hp: 1.9,
    dmg: 1.55,
    sp: 1.1,
    coin: 1.5,
    late: { from: 270, full: 480, hp: 1.5, dmg: 1.6, more: 1.25, boss: 1 },
  },
  {
    n: '噩梦',
    hp: 2.5,
    dmg: 1.85,
    sp: 1.14,
    coin: 2.2,
    late: { from: 270, full: 480, hp: 1.5, dmg: 1.6, more: 1.3, boss: 1.2 },
  },
];
// 庙会商店的永久强化：[名称, 每级效果]
export const META = {
  hp: ['强身', '开局生命 +10'],
  atk: ['练武', '所有伤害 +4%'],
  spd: ['腿功', '移动速度 +2%'],
  luck: ['福气', '幸运 +5%'],
  rr: ['嘴甜', '每局多换 1 批'],
  coin: ['会过日子', '铜钱 +10%'],
};
// 成就：[名称, 条件, 隐藏标记]；第三项为 1 表示图鉴里未解锁时隐藏
export const ACH: Record<string, [string, string, number?]> = {
  win: ['守岁成功', '打败年兽'],
  hard: ['艺高胆大', '困难难度通关'],
  night: ['年兽克星', '噩梦难度通关'],
  noroll: ['稳如泰山', '不翻滚通关'],
  one: ['一招鲜', '只带一种武器通关'],
  cai: ['采青高手', '一局内采青 3 次'],
  rid: ['灯谜状元', '累计猜对 10 个灯谜'],
  kill: ['横扫满院', '一局击退 10000 个'],
  evo: ['神兵齐备', '一局进化 4 件武器'],
  god: ['诸神庇佑', `请过 ${GOD_ACH} 位不同的神明`],
  dawn: ['守岁到天明', '撑到 30 分钟'],
  win2: ['年年有今日', '连续两局通关', 1],
  boom30: ['你管这叫鞭炮？', '一次爆炸击退 30 个', 1],
  ram1000: ['村口恶霸', '累计撞飞 1000 个', 1],
  poor1: ['一分钱难倒英雄汉', '在年货摊差 1 枚铜钱买不起', 1],
  eat30: ['我吃不下了', '一局吃 30 份吃的', 1],
  bossDie: ['除了年兽都打得过', '倒在年兽手里', 1],
  fastboss: ['来都来了', '年兽登场 10 秒内打败它', 1],
  boss5: ['明年一定', '连续五局倒在年兽手里', 1],
  day10: ['你该睡觉了', '同一天玩满十局', 1],
  yuanri: ['总把新桃换旧符', '一局内凑齐《元日》四句', 1],
};
// 小怪数值：[血, 速度, 伤害, 半径, 经验]
export const TYPE = {
  nian: [12, 54, 6, 14, 1],
  bat: [8, 92, 5, 12, 1],
  ghost: [26, 50, 8, 15, 2],
  stone: [95, 36, 13, 22, 4],
  bomber: [24, 84, 0, 14, 2],
  ...Object.fromEntries(Object.entries({ ...FOES, ...FOE_EXTRA }).map(([k, o]) => [k, o.type])),
};
// 妖怪显示名
export const ENAME = {
  nian: '小年兽',
  bat: '纸蝙蝠',
  ghost: '灯笼鬼',
  stone: '山臊',
  bomber: '爆竹精',
  ...Object.fromEntries(Object.entries({ ...FOES, ...FOE_EXTRA }).map(([k, o]) => [k, o.n])),
  xi: '夕',
  king: '祟',
  poor4: '穷神',
  boss: '年兽',
  boss2: '年兽真身',
};
// 固定事件时间表：[秒, 事件]
export const THREAT: [number, string][] = [
  [75, 'swarm'],
  [120, 'elite'],
  [180, 'xi'],
  [245, 'swarm'],
  [270, 'elite'],
  [312, 'ring'],
  [330, 'gang'],
  [360, 'king'],
  [420, 'night'],
  [450, 'elite'],
  [460, 'swarm'],
  [490, 'ring'],
  [510, 'poor4'],
  [528, 'elite'],
  [565, 'swarm'],
  [BOSS_AT, 'boss'],
];
// 奇遇出现的时间（秒）
export const FORT = [55, 105, 155, 212, 285, 335, 400, 470, 540];
// Boss 招式及抽取权重
export const MOVE = {
  xi: { rush: [5], bats: [2.5], ring: [2.5] },
  king: { stomp: [4.5], rush: [2], stones: [2.5] },
  poor4: { suck: [3], swing: [4.5], iou: [3], beg: [4] }, // 招式在 poor4.ts，beg 要半血以后
  boss: { rush: [3], ring: [2.5], stomp: [2.5], bats: [2] },
  boss2: { rush: [3], spiral: [3], stomp: [2.5], ring: [1.5] },
};
// 结算里非武器伤害来源的名称
export const SRC = {
  chain: '连锁',
  item: '道具和街坊',
  guard: '官兵',
  ult: '醒狮吼',
  ram: '翻滚撞击',
  lionpet: '门口石狮子',
  dragon: '龙身、甩尾和纸龙',
  chef: '颠勺和出锅的菜',
  cub: '跟班',
  morph: '变身',
  god: '神明',
  couplet: '春联',
  string: '鞭炮串',
  papercut: '窗花',
  rival: '隔壁村的狮子',
};
