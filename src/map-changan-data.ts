// 长安上元夜的布局和数值，都在这里。规则在 map-changan.ts，绘制在 map-changan-draw.ts。
// 照徐松《唐两京城坊考》的棋盘格来：坊名、列宽（350、450、650 步）、开门、两市和水渠的位置都有出处；
// 城缩小了很多，街按比例放宽，好打架。坐标以朱雀门前的出生点为 (0, 0)，x 向东，y 向南。
export const CA = {
  x0: -4370, // 城墙里面的范围
  x1: 4170,
  y0: -2860,
  y1: 5790,
  road: 260, // 朱雀大街半宽
  st: 220, // 坊与坊之间的街
  h: 420, // 坊的南北
  top: 90, // 皇城以南第一排坊的北墙
  south: -360, // 皇城南墙
  wall: 16, // 坊墙厚
  gate: 75, // 坊门半宽
  lane: 75, // 坊里十字街半宽
  hw: 48, // 水渠半宽，翻滚跳得过去
};
// 坊名从北到南。空的是史料缺名；'市' 占两坊，'兴庆宫' '曲江' '芙蓉园' 另有画法
type CaCol = { x: number; w: number; from: number; four: boolean; n: string[] };
const caCol = (x: number, w: number, four: boolean, s: string): CaCol => {
  const n = s.split(' ').map(q => (q === '-' ? '' : q));
  return { x, w, four, n, from: 14 - n.length };
};
export const CA_COLS: CaCol[] = [
  caCol(-4210, 660, true, '修真 普宁 义宁 居德 群贤 怀德 崇化 丰邑 待贤 永和 常安 和平 永阳'),
  caCol(-3330, 660, true, '安定 休祥 金城 醴泉 西市 + 怀远 长寿 嘉会 永平 通轨 归义 昭行'),
  caCol(-2350, 660, true, '修德 辅兴 颁政 布政 延寿 光德 延康 崇贤 延福 永安 敦义 大通 大安'),
  // 皇城以南四列：只开东西两门
  caCol(-1370, 500, false, '太平 通义 兴化 崇德 怀贞 宣义 丰安 昌明 安乐'),
  caCol(-650, 390, false, '光禄 - 丰乐 安业 崇业 永达 道德 光行 延祚'),
  caCol(260, 390, false, '兴道 开化 安仁 光福 靖善 兰陵 开明 保宁 安义'),
  caCol(870, 500, false, '务本 崇义 长兴 永乐 靖安 安善 大业 昌乐 安德'),
  caCol(1590, 660, true, '光宅 来庭 永兴 崇仁 平康 宣阳 亲仁 永宁 永崇 昭国 晋昌 通善 通济'),
  caCol(2470, 660, true, '长乐 大宁 安兴 胜业 东市 + 安邑 宣平 升平 修行 修政 青龙 曲池'),
  caCol(3350, 660, true, '- 兴宁 永嘉 兴庆宫 道政 常乐 靖恭 新昌 升道 立政 敦化 曲江 芙蓉园'),
];
// 第 r 排坊的北墙。皇城以南从第 5 排起，中间隔着皇城前的横街
export const caRowY = (r: number) =>
  r > 4 ? CA.top + (CA.h + CA.st) * (r - 5) : CA.south - CA.h - (CA.h + CA.st) * (4 - r);
// 宫城和皇城：占四列、四排，不让进
export const CA_PALACE = { x0: -1370, x1: 1370, y0: CA.y0, y1: CA.south };
// 水渠：永安渠贯穿城西；清明渠在它东边，流进皇城
export const CA_CANAL = [
  { n: '永安渠', x: -2510, y0: CA.y0, y1: CA.y1 },
  { n: '清明渠', x: -1530, y0: CA.south, y1: CA.y1 },
];
// 池子：几个圆拼起来
export const CA_POND = [
  { n: '龙池', c: [[3560, -590, 92]] },
  {
    n: '曲江池',
    c: [
      [3560, 4760, 150],
      [3730, 4900, 175],
      [3640, 5090, 140],
      [3800, 5240, 110],
    ],
  },
] as { n: string; c: [number, number, number][] }[];
// k：wall 坊墙、stall 市里的铺子，翻滚能翻过去；house 屋舍、mark 地标、palace 宫城，翻滚也穿不过去
export type CaBox = {
  k: 'wall' | 'stall' | 'house' | 'mark' | 'palace';
  n: string;
  x: number;
  y: number;
  hx: number;
  hy: number;
};
export type CaWard = {
  n: string;
  x: number;
  y: number;
  w: number;
  h: number;
  k: 'ward' | 'market' | 'garden' | 'open';
};
// 挑在杆上的大尾金鱼灯：[x, y, 颜色, 头朝哪边]。只是摆设，不挡路
export const CA_KOI: [number, number, string, number][] = [];
{
  const ink = ['gold', 'coral', 'blue', 'violet'];
  let n = 0;
  const put = (x: number, y: number, f: number) => CA_KOI.push([x, y, ink[n++ % 4], f]);
  // 朱雀大街两边，每个路口一对
  for (let r = 5; r <= 13; r++) for (const s of [-1, 1]) put(s * 212, caRowY(r) + CA.h + CA.st / 2, -s);
  // 水渠的桥头
  for (const c of CA_CANAL)
    for (let r = c.y0 < CA.south ? 1 : 5; r <= 12; r++)
      for (const s of [-1, 1]) put(c.x + s * 84, caRowY(r) + CA.h + (s > 0 ? 24 : CA.st - 6), -s);
  // 东市、西市的门口，兴庆宫和曲江池边
  for (const x of [-3330, 2470])
    for (const u of [-26, 686]) put(x + u, caRowY(5) + CA.h + CA.st / 2 - 110, u > 0 ? -1 : 1);
  for (const [x, y, f] of [
    [3440, -470, 1],
    [3690, -470, -1],
    [3430, 4960, 1],
    [3940, 5060, -1],
    [3480, 5210, 1],
  ])
    put(x, y, f);
}
// 站在金鱼灯下慢慢回血。一盏灯能回的有限，用完暗下去歇一阵再亮，免得一直站着不走
export const CA_REST = {
  r: 100, // 离杆子多近算在灯下
  flat: 0.7, // 地上的圈是扁的，和画出来的一样
  every: 1, // 隔几秒回一口
  hp: 0.01, // 一口回多少比例的最大血量
  sips: 8, // 一盏灯能回几口
  rest: 45, // 歇几秒
};
// 花灯地标在灯影里的样子：台座多宽、多深，灯光从多高的地方照下来
export const CA_SHOW: Record<string, { foot: [number, number]; up: number[] }> = {
  祥云羊灯: { foot: [140, 46], up: [20, 140, 240] },
  三阳开泰: { foot: [180, 44], up: [20, 170] },
  安福门灯轮: { foot: [88, 30], up: [10, 190, 360] },
  百枝灯树: { foot: [62, 22], up: [10, 210, 340] },
  大雁塔: { foot: [92, 14], up: [10, 170, 290] },
  沉香亭: { foot: [104, 12], up: [10, 120] },
};
