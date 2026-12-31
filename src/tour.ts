// 快速体验：每段直接跳到有看头的地方，配好装备、开无敌、不弹升级。只在练功房里用，不动正式存档。
import { P, GEM } from './state';
import { lpNew, lpWake } from './lionpet';
import { CH, GOD, THREAT } from './data-world';
import { HAPS, happenForce } from './happen';
import { pcForce } from './papercut';
import { rivalForce } from './rival';
import { doorDrop } from './door';
import { nianGears } from './nianfight';
import { bossIn } from './spawn';
import { roleLabDo } from './roles';
import { ult } from './items';
import { M } from './state';
import { wtTour } from './map-water';
import { townTour } from './map-town';
import { caTour } from './map-changan';
import { add } from './spawn';
import { lotAsk, lotDraw } from './lot';

// 自己召了 Boss，就把排期里同一只划掉，免得过几秒又来一只
const came = (k: string) => (P.th = Math.max(P.th, THREAT.findIndex(q => q[1] === k) + 1));

export type Stop = {
  k: string;
  n: () => string;
  tip: string;
  icon: string;
  cfg?: any; // 盖在默认装备上的练功房配置
  go: () => void;
  self?: 1; // 自己会换场，不用再补状态
};
const GEAR = {
  wp: { cracker: 5, lantern: 4, gong: 3 },
  evo: {},
  ps: { shoes: 3, bowl: 2 },
  sk: {},
  up: {},
  zo: '',
  zl: 0,
  ch: 'lion',
  df: 0,
  startMin: 2,
};
export const tourGear = (s: Stop) => ({ ...GEAR, ...s.cfg });
const CP = { u: 'run', ul: 3, l: 'fire', ll: 3, b: 'twice' };
const role = (ch: string, tip: string, k: string, more = {}): Stop => ({
  k: ch,
  n: () => (CH[ch].hide && !M.own[ch] ? '？？？' : CH[ch].n),
  tip,
  icon: ch,
  cfg: { ch, ...more },
  go: () => {
    roleLabDo(k);
    if (ch !== 'dragon') roleLabDo('morph');
  },
});
const TOUR: [string, Stop[]][] = [
  [
    '大场面',
    [
      {
        k: 'nian',
        n: () => '打年兽',
        tip: '去碰红灯笼、铜锣、长鞭炮，把它吓跑',
        icon: 'boss',
        cfg: { startMin: 9, cp: CP },
        go: () => {
          bossIn('boss');
          nianGears();
        },
      },
      { k: 'win', n: () => '跨年和天亮', tip: '倒数、烟花、街坊拜年', icon: 'firework', go: () => {}, self: 1 },
      { k: 'lantern', n: () => '元宵大巡游', tip: '走过去碰灯，灯会亮', icon: 'lantern', go: () => {}, self: 1 },
      {
        k: 'lot',
        n: () => '求签',
        tip: '三支签有好有坏，自己抽一支',
        icon: 'lot',
        cfg: { startMin: 5 },
        go: () => P.q.push(() => lotAsk(lotDraw())),
      },
      {
        k: 'papercut',
        n: () => '剪窗花',
        tip: '踩着红纸走，走过的路就是剪刀的路',
        icon: 'papercut',
        go: () => void pcForce(true),
      },
      {
        k: 'couplet',
        n: () => '春联和大门',
        tip: '跑起来就会触发春联，大门能挡妖怪',
        icon: 'couplet',
        cfg: { cp: CP },
        go: () => void doorDrop(),
      },
      {
        k: 'water',
        n: () => '江南水乡',
        tip: '妖怪过不了河，要绕桥。你翻滚能跳过去',
        icon: 'waterway',
        cfg: { map: 'water', startMin: 3.2, wp: { cracker: 4, gong: 5 } },
        go: () => {
          wtTour();
          for (let i = 0; i < 16; i++)
            add(i % 5 === 4 ? 'stone' : 'nian', P.x - 260 + i * 34, P.y + 330 + (i % 3) * 40);
        },
      },
      {
        k: 'sui',
        n: () => '打祟',
        tip: '它怕铜钱：捡到铜钱，它就往后缩',
        icon: 'king',
        cfg: { startMin: 6 },
        go: () => {
          bossIn('king');
          came('king');
          for (let i = 0; i < 16; i++)
            GEM.push({ k: 'coin', v: 2, x: P.x - 150 + (i % 8) * 43, y: P.y + 70 + (i >> 3) * 60 });
        },
      },
      {
        k: 'poor4',
        n: () => '送穷神',
        tip: '他张开口袋就跑远点，或者使劲打，打跑了钱还你一倍半',
        icon: 'poor4',
        cfg: { startMin: 8.4, wp: { cracker: 6, lantern: 6, gong: 6, firework: 5 }, evo: { cracker: 1 } },
        go: () => {
          P.money = Math.max(P.money, 300);
          const b = bossIn('poor4');
          b.y = P.y - 330;
          came('poor4');
          for (let i = 0; i < 16; i++)
            GEM.push({ k: 'coin', v: 2, x: P.x - 150 + (i % 8) * 43, y: P.y + 70 + (i >> 3) * 60 });
        },
      },
      {
        k: 'lionpet',
        n: () => '门口石狮子',
        tip: '走到另一只石狮子边上站一下，它也下来帮忙',
        icon: 'lionpet',
        go: () => {
          P.lions = lpNew();
          lpWake(P.lions[0]);
          P.y = P.lions[1].y + 75;
          for (let i = 0; i < 24; i++)
            add(i % 4 ? 'nian' : 'stone', P.x - 260 + (i % 12) * 46, P.y - 330 - (i >> 3) * 30);
        },
      },
      {
        k: 'town',
        n: () => '现代小区',
        tip: '爆竹烟花放多了，物业会来。炸响汽车能震晕妖怪',
        icon: 'townGuard',
        cfg: { map: 'town', startMin: 3.2, wp: { cracker: 5, firework: 3, gong: 3 } },
        go: () => {
          townTour();
          for (let i = 0; i < 16; i++)
            add(i % 5 === 4 ? 'stone' : 'nian', P.x - 260 + i * 34, P.y + 300 + (i % 3) * 40);
        },
      },
      {
        k: 'changan',
        n: () => '长安上元夜',
        tip: '棋盘街坊。坊墙和水渠翻滚能过去，妖怪得绕门',
        icon: 'lantern',
        cfg: { map: 'changan', startMin: 3.2, wp: { cracker: 4, gong: 5 } },
        go: () => {
          caTour();
          for (let i = 0; i < 16; i++)
            add(i % 5 === 4 ? 'stone' : 'nian', P.x - 330 - (i % 4) * 40, P.y - 90 + (i >> 2) * 60);
        },
      },
      { k: 'rival', n: () => '隔壁村的狮子', tip: '跟它抢青菜', icon: 'rival', go: () => void rivalForce('visit') },
    ],
  ],
  [
    '角色和武器',
    [
      role('dragon', '长满的金龙，翻滚试试甩尾', 'full', {
        wp: { cracker: 6, lantern: 4, gong: 4 },
        evo: { cracker: 1 },
      }),
      role('lion', '变身金狮王，翻滚试试', 'morph'),
      role('stilts', '变身彩云仙人，多走走', 'morph'),
      role('smith', '变身火树银花，看铁花', 'morph', { wp: { ironI: 5, cracker: 4 } }),
      role('chef', '灶神附体，先送你一锅饺子', 'dough'),
      role('cub', '年年变成大年兽，凑够 6 只跟班吼一声', 'full'),
      {
        k: 'zodiac',
        n: () => '生肖大招',
        tip: '大招没有冷却，按大招随便放。练功台里能换生肖',
        icon: 'zd_tiger',
        cfg: { zo: 'tiger', zl: 3 },
        go: () => {
          P.labUlt = true;
          P.ult = 100;
          ult();
        },
      },
      {
        k: 'weapons',
        n: () => '新武器',
        tip: '糖葫芦串、一挂鞭、窜天猴、雷符电网一起上',
        icon: 'skewer',
        cfg: {
          wp: { skewer: 6, cracker: 6, firework: 6, thunder: 6 },
          evo: { skewer: 1, cracker: 2, firework: 2, thunder: 1 },
          sk: { chain: 3 },
          startMin: 4,
        },
        go: () => {},
      },
    ],
  ],
  [
    '年俗见闻',
    Object.keys(HAPS).map((k): Stop => ({
      k,
      n: () => HAPS[k].n,
      tip: '',
      icon: HAPS[k].icon,
      go: () => {
        if (k === 'feast') P.dishes = { dumpling: 1, laba: 1, candy: 1, wine: 1, cake: 1 };
        happenForce(k);
      },
    })),
  ],
];
// 打开时才列：神明表比这个文件晚准备好
const godStops = (): Stop[] =>
  Object.keys(GOD).map(k => ({
    k: 'god_' + k,
    n: () => GOD[k].n,
    tip: '',
    icon: k,
    cfg: { startMin: 3.2 }, // 避开 3:00 的夕
    go: () => {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2,
          r = 260 + (i % 3) * 50;
        add(i % 5 ? 'nian' : 'stone', P.x + Math.cos(a) * r, P.y + Math.sin(a) * r);
      }
      GOD[k].go();
    },
  }));
export const tourAll = (): [string, Stop[]][] => [...TOUR.slice(0, 2), ['请神明', godStops()], ...TOUR.slice(2)];
export const tourList = (): Stop[] => tourAll().flatMap(([, L]) => L);
