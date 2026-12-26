// 图鉴里的条目：贴纸有哪些样子、几句介绍、民俗出处。数值一律从各数据表取，这里只写闲话。
// 民俗只写有把握的，没把握就空着。
import { M } from './state';
import { SP } from './sprites';
import { sprite } from './gfx';
import { RIG, heroPose } from './hero-rig';
import { MOODS, type RigMood } from './hero-face';
import { SKIN, SKIN_RARE } from './sprites-skins';
import { NIAN_SP } from './sprites-nian';
import { FOES, FOE_EXTRA } from './foes-data';
import { WP, PS, SK, UP } from './data-gear';
import { FOOD, ITEM, GOD, CH, ENAME } from './data-world';
import { MORPH } from './morph-data';
import { CP_B, CP_L, CP_U, cpTextL, cpTextU } from './couplet';
import { HAPS } from './happen';
import { ZOO, zdIcon, zdKeys } from './zodiac';
import { roleDex } from './roles';

// 月老这几位的贴纸由 main.ts 交进来：在这里直接引 gods-1-draw.ts 会打乱全项目的初始化顺序
let galGod1: Record<'yueMan' | 'menMen' | 'nezKid' | 'erMan' | 'erDog', any>;
export const galUse = (o: typeof galGod1) => {
  galGod1 = o;
};

// s 是贴纸，给一组就轮着放；roll 是“一张一张慢慢翻”，里面是每张的名字
export type GalLook = { n: string; s: any; roll?: string[] };
// 换了动作系统的角色多一项“表情”，用到才画
const galMoodSps: Record<string, any[]> = {};
const galMoodLook = (k: string): GalLook => {
  const moods = Object.keys(MOODS) as RigMood[];
  galMoodSps[k] ||= moods.map(mood => sprite(RIG[k].w, RIG[k].h, () => RIG[k].draw({ ...heroPose('stand'), mood })));
  return { n: '表情', s: galMoodSps[k], roll: moods.map(m => MOODS[m].n) };
};
export type GalItem = {
  id: string;
  g: string; // 哪个页签
  sec: string; // 页签里的小节
  n: string;
  d: string;
  folk?: string;
  ok: boolean;
  how: string; // 没点亮时怎么点亮
  count: boolean; // 算不算进收集进度
  look: GalLook[];
};
export const GAL_TABS: [string, string][] = [
  ['foe', '妖怪'],
  ['boss', 'Boss'],
  ['god', '神明'],
  ['role', '角色'],
  ['wp', '武器'],
  ['etc', '其他'],
  ['ach', '成就'],
];
// 闲话：[介绍, 民俗]
const TALK: Record<string, [string, string?]> = {
  nian: [
    '年兽家的小辈，成群结队来凑热闹。个头不大，衣服倒是一人一身。',
    '传说年兽怕红、怕火、怕响，所以过年贴红纸、点灯笼、放鞭炮。',
  ],
  bat: ['从房梁上剪下来的，翅膀一扇就飘过来，院墙拦不住它。', '“蝠”和“福”同音，老年画里常画五只蝙蝠，叫五福临门。'],
  ghost: ['挂了一年没人摘的灯笼，自己下来找你了。嘴张着，是它先被你吓了一跳。'],
  stone: [
    '山里来的馋猴子，一条腿蹦着走，手里抱着刚偷来的东西，挨打也不肯放。',
    '《荆楚岁时记》说，正月初一鸡一叫就起来，在院子里放爆竹，为的就是赶走山臊。',
  ],
  bomber: ['一脸不高兴的爆竹，走到你跟前就要炸，谁劝都不听。', '最早的爆竹真是竹子：把竹节扔进火里烧，“啪”一声爆开。'],
  coward: ['胆子比米粒还小，被追急了蹲下抱头。可你要是背过身去，它马上就觉得自己又行了。'],
  jinx: ['咦，倒霉熊不是停播了吗？它也不想的，瓦片、花盆、招牌、被子，天上掉什么它接什么。'],
  dice: ['临走还要跟你赌最后一把。', '骰子上的一点和四点，按老规矩是涂成红色的。'],
  drunk: ['从年夜饭桌上晃出来，怀里还抱着没喝完的那坛。'],
  sleepy: [
    '守岁守到一半就不行了，走到哪儿睡到哪儿。你要是把它吵醒，它能追你半条街。',
    '除夕夜一家人不睡觉，等着新年到，就叫守岁。',
  ],
  miser: ['一个铜板都舍不得掉。跑起来钱袋子叮当响，比它自己还慌。'],
  jiang: ['讲究礼数的僵尸，跳过来就是一个大礼，震得地都抖。', '拱手作揖是老式的拜年礼。'],
  gao: ['软乎乎的，一巴掌下去变三个，个个都想粘着你。', '“年糕”听着像“年高”，吃了图个一年比一年高。'],
  gao2: ['年糕怪散开的小块，跑得比大的快，照样粘人。', '“年糕”听着像“年高”，吃了图个一年比一年高。'],
  brat: ['亲戚家的孩子，兜里永远有鞭炮，扔的时候从来不看人。'],
  jing: ['一面成了精的老铜镜，照见谁就变成谁，学得还挺像。', '古人相信镜子能照出妖怪的原形，照妖镜就是这么来的。'],
  xi: ['一只眼的大块头，横冲直撞，除夕夜头一个上门捣乱的。', '民间有个说法：“夕”是只妖怪，把它除掉的那一晚就叫除夕。'],
  king: [
    '黑乎乎胖墩墩，披着小花被，专挑除夕夜来摸小孩的头。其实它怕铜钱。',
    '压岁钱早先有个说法叫“压祟钱”：枕头边放几枚铜钱，祟就不敢来了。',
  ],
  poor4: [
    '走到哪儿穷到哪儿的倒霉老头，口袋是漏的，装多少漏多少。他也不想的。给他放挂鞭炮，他就高高兴兴地走了。',
    '正月初五叫“破五”，不少地方这天大扫除、放鞭炮，把穷神送出门，叫“送穷”。',
  ],
  boss: [
    '年画里的胖娃娃也想守岁，大人总催他睡觉。他把历年的旧年画一层层糊在身上，装成年兽出来闹腾。红灯笼、铜锣、长鞭炮一吓，就露馅了。',
    '传说年兽怕红、怕火、怕响，贴春联、放鞭炮都是用来吓它的。',
  ],
  boss2: ['换了一身真家伙回来的年兽，更凶，也更爱面子。撕开看看，它还有别的衣裳。'],
  guanyin: ['一片柳叶，一点清水，身上的伤就好了大半。'],
  shengshang: [
    '专捉小鬼的大胡子，妖怪见了他的像都绕着走。',
    '传说唐玄宗梦见钟馗捉鬼，醒来叫吴道子照着画了一张，后来家家都贴。',
  ],
  zuzong: ['太爷爷太奶奶都在天上看着呢，谁敢欺负自家孩子。', '不少人家除夕要摆供，请祖宗回家一起过年。'],
  mazu: ['海上的人都信她，掉进浪里也有她伸手拉一把。', '妈祖本名林默，传说是福建湄洲岛人，农历三月二十三是她的生日。'],
  laotian: ['抬头三尺有神明，老天爷今晚站在你这边。', '闽南和台湾，正月初九要拜天公。'],
  huang: ['圣旨一到，闲杂妖等退下。将军带着官兵把你围在中间护着。', '明清的圣旨，开头常写“奉天承运皇帝诏曰”。'],
  caishen: ['推门就笑，进门就给，哪家都抢着接。', '好多地方正月初五放鞭炮，迎财神。'],
  yuelao: [
    '手里一团红线，见谁都想牵一对，连妖怪也不放过。',
    '唐代故事《定婚店》里，月下老人用红绳拴住两个人的脚，他俩就成了一家。',
  ],
  menshen: [
    '一个白脸使锏，一个黑脸使鞭，往门口一站，谁也别想进。',
    '秦叔宝和尉迟恭是唐太宗的大将，传说替他守过夜，后来就被画在了门上。',
  ],
  nezha: ['两个丸子头，一对风火轮，跑到哪儿烧到哪儿。', '《封神演义》里，哪吒的身子是用莲花重新做的。'],
  erlang: [
    '额头上那只眼睛一睁，什么都藏不住。哮天犬先扑上去了。',
    '戏台和小说里的二郎神，多半有第三只眼，身边跟着哮天犬。',
  ],
  wukong: ['吹口气，变成你手里的家伙，照着妖怪就是一下大的。', '《西游记》里，金箍棒原是东海龙宫的定海神针。'],
  mengpo: ['“喝了吧，趁热。”喝完就忘掉一样本事，好重新挑。', '传说人走过奈何桥，喝一碗孟婆汤，前世的事就都忘了。'],
  yanwang: ['翻了翻生死簿，叹口气：先别来，再给你一会儿工夫。', '民间说，谁能活多久都记在阎王的生死簿上。'],
  laojun: [
    '炉子一开，丹香满院，你手里的家伙自己就长了本事。',
    '《西游记》里，孙悟空偷吃过他的金丹，还在他的炼丹炉里被烧了四十九天。',
  ],
  leigong: ['一个敲，一个照，配合了几千年，从来没劈歪过。', '民间说雷公管打雷，电母拿着镜子照出闪电。'],
  longwang: ['打个喷嚏就是一场雨。大年三十被请出来，还有点不好意思。', '从前天旱，各地的人会去龙王庙求雨。'],
  tudi: ['矮个子老头，拐杖往地上一戳，哪儿埋着宝贝他全知道。', '不少地方在农历二月二给土地公过生日。'],
  fulushou: [
    '三位一块儿来，福气、官运、长寿一样不落。',
    '福星管福气，禄星管官运，寿星管长寿；大脑门、捧着仙桃的就是寿星。',
  ],
  lion: [
    '顶着狮头满院子跑，人小胆子大，红灯笼底下就数他最精神。',
    '采青是南狮的拿手戏：狮子把生菜叼下来再吐出去，图个“生财”。',
  ],
  dragon: ['一个人就敢舞一条龙。龙是吃出来的，越吃越长。', '舞龙的龙身，节数多半是单数。'],
  stilts: ['站得高，看得远，脚底下的小妖怪够都够不着。', '踩高跷在北方的庙会和秧歌队里最常见。'],
  smith: ['话不多，手里一勺铁水泼出去，半个天都亮了。', '打铁花是河南确山一带的老手艺，已经是国家级的非物质文化遗产。'],
  chef: ['妖怪来了也得等他把这锅炒完。年夜饭，天大的事。', '年夜饭上的鱼常常要留一点，图个年年有余。'],
  cub: ['年兽家最小的那个。被吓跑两回以后想通了：想守岁，直接来敲门不就得了。'],
  cracker: ['过年头一样要备的东西，见谁炸谁。', '最早的爆竹真是竹子，扔进火里烧，“啪”一声爆开。'],
  lantern: ['绕着你转的几团红火，靠近的都烫一下。'],
  gong: ['一声震出老远，妖怪最怕这个响。', '年兽的传说里，敲锣打鼓就是用来吓它的。'],
  thunder: ['一张黄纸画几笔，天上就劈下来。'],
  scissors: ['剪窗花的那把，剪起妖怪来也利索。', '不少地方有正月里不动剪刀的老讲究。'],
  firework: ['抬头看，好看；底下的妖怪可不这么想。', '南宋的临安城，过节就已经有人放烟火了。'],
  ironI: ['一勺滚烫的铁水，泼出去满天开花。', '打铁花是河南确山一带的老手艺。'],
  censer: ['烟慢悠悠的，走过的地方谁也别想好好待着。', '过年抢着烧新年第一炷香，叫烧头香。'],
  skewer: ['一签子出去串上一串，酸的甜的都有，还有几个嗷嗷叫的。'],
  dumpling: ['刚出锅，小心烫。', '饺子包得像元宝，吃了图个招财。'],
  laba: ['熬了一早上，稠得能立住勺子。', '腊月初八喝腊八粥，喝完就算进了年关。'],
  wine: ['一口下去浑身是劲，就是路有点歪。', '古人正月初一喝屠苏酒，从年纪最小的先喝。'],
  cake: ['粘牙，也粘妖怪。', '“年糕”听着像“年高”，吃了图个一年比一年高。'],
  packet: ['红纸包着，捏一捏，厚的。'],
};
const SKIN_NAME: Record<string, string[]> = {
  nian: ['原样', '虎头帽', '红围巾', '顶小鞭炮', '瓜皮帽', '提小灯笼', '举福字'],
  bat: ['原样', '梅花', '铜钱', '祥云', '回纹', '倒贴福'],
  ghost: ['原样', '宫灯', '鲤鱼灯', '兔子灯', '莲花灯', '冬瓜灯'],
  stone: ['抱盐罐', '抱鲤鱼', '戴瓜皮帽', '拿糖葫芦', '抱元宝', '抱腊肠'],
  bomber: ['原样', '二踢脚', '窜天猴', '贴春字', '麻雷子', '挂小鞭'],
};
const FOE_LOOK: Record<string, () => GalLook[]> = {
  coward: () => [
    { n: '原样', s: SP.coward },
    { n: '蹲下抱头', s: SP.cowardCower },
    { n: '又行了', s: SP.cowardBrave },
  ],
  jinx: () => [
    { n: '原样', s: SP.jinx },
    { n: '换张倒霉脸', s: SP.jinxB },
  ],
  miser: () => [
    { n: '原样', s: SP.miser },
    { n: '抱着钱跑', s: SP.miserRun },
  ],
  poor4: () => [
    { n: '原样', s: SP.poor4 },
    { n: '招手吸钱', s: SP.poor4Suck },
    { n: '抡口袋', s: SP.poor4Up },
    { n: '撒欠条', s: SP.poor4Iou },
    { n: '追着讨钱', s: SP.poor4Beg },
    { n: '坐地上耍赖', s: SP.poor4Cry },
    { n: '欢欢喜喜送走', s: SP.poor4Bye },
  ],
  boss: () => nianLooks('boss', '原样', ['青花瓷', '大花袄'], '红肚兜'),
  boss2: () => nianLooks('boss2', '真身', ['锦鲤', '虎头帽'], '绿肚兜'),
};
const nianLooks = (k: string, first: string, mid: string[], last: string): GalLook[] => [
  { n: first, s: SP[k] },
  ...NIAN_SP[k].lay.flatMap((o, i) => [
    { n: mid[i], s: o.idle },
    { n: mid[i] + '，抱头跑', s: o.run },
  ]),
  { n: last, s: NIAN_SP[k].bare },
];
const foeLooks = (k: string): GalLook[] => {
  if (FOE_LOOK[k]) return FOE_LOOK[k]();
  const L = SKIN[k];
  if (!L) return [{ n: '原样', s: SP[k] }];
  return [...L.map((s, i) => ({ n: SKIN_NAME[k]?.[i] || `第 ${i + 1} 款`, s })), { n: '稀罕的金款', s: SKIN_RARE[k] }];
};
// 神明的人物贴纸；印章排在最后
const GOD_LOOK: Record<string, () => GalLook[]> = {
  guanyin: () => [{ n: '观音菩萨', s: SP.g0Guan }],
  shengshang: () => [{ n: '钟馗', s: SP.g0Zhong }],
  zuzong: () => [{ n: '太爷爷太奶奶', s: SP.g0Zu }],
  mazu: () => [{ n: '妈祖', s: SP.g0Ma }],
  laotian: () => [{ n: '老天爷', s: SP.g0Tian }],
  caishen: () => [{ n: '财神', s: SP.g0Cai }],
  huang: () => [
    { n: '将军', s: SP.general },
    { n: '官兵', s: SP.guard },
  ],
  yuelao: () => [{ n: '月老', s: galGod1.yueMan }],
  menshen: () => [
    { n: '秦叔宝', s: galGod1.menMen[0][0] },
    { n: '秦叔宝挥锏', s: galGod1.menMen[0] },
    { n: '尉迟恭', s: galGod1.menMen[1][0] },
    { n: '尉迟恭挥鞭', s: galGod1.menMen[1] },
  ],
  nezha: () => [{ n: '哪吒', s: galGod1.nezKid }],
  erlang: () => [
    { n: '二郎神', s: galGod1.erMan },
    { n: '哮天犬', s: galGod1.erDog },
  ],
  wukong: () => [
    { n: '齐天大圣', s: SP.g2wk },
    { n: '手搭凉棚', s: SP.g2wkLook },
    { n: '抡金箍棒', s: SP.g2wkSwing },
  ],
  mengpo: () => [{ n: '孟婆', s: SP.g2mp }],
  yanwang: () => [{ n: '阎王', s: SP.g2yw }],
  laojun: () => [
    { n: '太上老君', s: SP.g2lj },
    { n: '炼丹炉', s: SP.g2lu },
  ],
  leigong: () => [
    { n: '雷公', s: SP.g3Lei },
    { n: '电母', s: SP.g3Dian },
  ],
  longwang: () => [{ n: '龙王', s: SP.g3Long }],
  tudi: () => [{ n: '土地公', s: SP.g3Tu }],
  fulushou: () => [
    { n: '福星', s: SP.g3Fu },
    { n: '禄星', s: SP.g3Lu },
    { n: '寿星', s: SP.g3Shou },
  ],
};
const roleLooks = (k: string): GalLook[] => [
  { n: '平时', s: SP[k] },
  ...(RIG[k]?.face ? [galMoodLook(k)] : []),
  ...(k === 'cub' ? [{ n: '吓一跳', s: SP.cubJ }] : []),
  ...(k === 'lion'
    ? [
        { n: '变身：' + MORPH.lion.n, s: SP.lion2 },
        { n: '狮王飞扑', s: SP.lionFly },
      ]
    : []),
  ...(k === 'dragon' ? [{ n: '化成金龙', s: SP.dragon2 }] : []),
  ...(k !== 'lion' && MORPH[k] ? [{ n: '变身：' + MORPH[k].n, s: SP[k + '2'] }] : []),
];

// all 为真时不管有没有见过都给看（练功房的全图鉴）
export function galItems(all?: any): GalItem[] {
  const S = M.seen,
    out: GalItem[] = [],
    foeD = { ...FOES, ...FOE_EXTRA } as any,
    add = (
      g: string,
      sec: string,
      k: string,
      n: string,
      d: string,
      ok: any,
      how: string,
      look: GalLook[],
      count = true,
    ) => out.push({ id: `${g}.${k}`, g, sec, n, d, folk: '', ok: !!(all || ok), how, look, count });
  for (const k of Object.keys(ENAME)) {
    const big = ['xi', 'king', 'poor4', 'boss', 'boss2'].includes(k);
    add(
      big ? 'boss' : 'foe',
      '',
      k,
      ENAME[k],
      foeD[k]?.d || '',
      S[k],
      k === 'boss2' ? '噩梦难度打败年兽后现身' : '遇到一次就点亮',
      foeLooks(k),
    );
  }
  for (const k of Object.keys(GOD))
    add('god', '', k, GOD[k].n, GOD[k].d, M.god[k], '请神明时选它一次', [
      ...(GOD_LOOK[k]?.() || []),
      { n: '印章', s: SP[k] },
    ]);
  for (const k of Object.keys(CH)) {
    // 隐藏角色没解锁时只给一句提示，别的一个字不说
    const hid = CH[k].hide && !M.own[k],
      more = k === 'dragon' || k === 'chef' || k === 'cub';
    add(
      'role',
      '',
      k,
      CH[k].n,
      more ? `${roleDex(k)}。生命 ${CH[k].hp}` : `${CH[k].d}。${roleDex(k)}`,
      !hid,
      CH[k].hide || '',
      hid && !all ? [{ n: '', s: SP[k] }] : roleLooks(k),
    );
  }
  for (const k of Object.keys(WP)) {
    const w = WP[k];
    add(
      'wp',
      '',
      k,
      w.n,
      `${w.d}。配${PS[w.pair].n}进化成${w.ev}${w.ev2 ? `或${w.ev2}` : ''}`,
      S[k],
      '拿到一次就点亮',
      [{ n: '', s: SP[k] }],
    );
  }
  for (const k of zdKeys)
    add(
      'etc',
      '生肖（开局选一个，大招多一招）',
      k,
      `${ZOO[k].n} · ${ZOO[k].s}`,
      `${ZOO[k].d(0)}。平时：${ZOO[k].p()}`,
      1,
      '',
      [{ n: '', s: SP[zdIcon(k)] }],
      false,
    );
  add(
    'etc',
    '年俗见闻',
    'hap_lot',
    '求签',
    `一局里到点求几次：三支签有好有坏，自己抽一支。不满意能花铜钱换一次`,
    M.seen.hap_lot,
    '还没求过',
    [{ n: '', s: SP.lot }],
  );
  const met = M.hap?.met || {};
  for (const [k, v] of Object.entries(HAPS))
    add('etc', '年俗见闻', 'hap_' + k, v.n, v.d, met[k], '还没碰上', [{ n: '', s: SP[v.icon] }]);
  for (const [k, v] of Object.entries({ ...FOOD, ...ITEM }) as [string, any][])
    add('etc', '补给和道具', k, v[1], v[2], S[k], '吃到或捡到一次就点亮', [{ n: '', s: SP[k] }]);
  for (const [t, o, f] of [
    ['上联', CP_U, k => cpTextU(k, 1, '')],
    ['下联', CP_L, k => cpTextL(k, 1)],
    ['横批', CP_B, k => CP_B[k].d()],
  ] as [string, any, (k: string) => string][])
    for (const k of Object.keys(o)) {
      const s = SP[(t === '上联' ? 'cp_u_' : t === '下联' ? 'cp_l_' : 'cp_') + k];
      add(
        'etc',
        '春联（捡红纸，自己配）',
        t + k,
        o[k].s,
        `${t}：${f(k)}`,
        1,
        '',
        [{ n: '', s: s || SP.couplet }],
        false,
      );
    }
  if (all) {
    for (const k of Object.keys(PS))
      add('etc', '宝物', 'ps_' + k, PS[k].n, PS[k].d, 1, '', [{ n: '', s: SP[k] }], false);
    for (const k of Object.keys(SK))
      add('etc', '身手', 'sk_' + k, SK[k].n, SK[k].d(0), 1, '', [{ n: '', s: SP[k] }], false);
    for (const k of Object.keys(UP))
      add('etc', '小属性', 'up_' + k, UP[k].n, UP[k].d, 1, '', [{ n: '', s: SP[k] }], false);
  }
  return out;
}
// 大图里的介绍：闲话在前，本事在后
export const galTalk = (o: GalItem): [string, string] => {
  const t = TALK[o.id.slice(o.id.indexOf('.') + 1)];
  return [t?.[0] || '', t?.[1] || ''];
};
export const galFront = (o: GalItem) => {
  const s = o.look[0].s;
  return Array.isArray(s) ? s[0] : s;
};
