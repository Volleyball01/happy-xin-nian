// 后加的妖怪：名称、图鉴说明、数值。只有数据，不引用别的模块。规则在 foes-1.ts、foes-2.ts，总管在 foes.ts。
// type 和 TYPE 一样：[血, 速度, 伤害, 半径, 经验]；w 出怪权重（小年兽是 10）
export const FOES = {
  coward: {
    n: '胆小鬼',
    d: '你追它就跑，你一转身它又跟上来',
    type: [20, 88, 7, 13, 2],
    w: 6,
    back: 230,
    flee: 142,
    rush: { cd: 4.5, wind: 0.42, windEl: 0.7, run: 0.5, sp: 2.3 },
    cower: { near: 55, hold: 0.9, time: 1.1 },
  },
  jinx: {
    n: '倒霉鬼',
    d: '一靠近你，好运就往下掉',
    type: [30, 52, 7, 14, 2],
    w: 4,
    r: 170,
    luck: 0.4,
    gift: 0.28,
  },
  dice: {
    n: '赌鬼',
    d: '打倒它开骰子：好点数掉铜钱或道具，坏点数变炸弹',
    type: [28, 56, 8, 14, 2],
    w: 4,
    good: 0.62,
    boom: { roll: 0.7, warn: 0.9, cap: 6, r: 88, d: 22, foe: 55 },
  },
  drunk: {
    n: '酒鬼',
    d: '走路东倒西歪，撞人很疼，常掉屠苏酒',
    type: [34, 62, 13, 15, 2],
    w: 4.8,
    wine: 0.12,
    weave: { cd: 3.4, sway: 0.62, sp: 1.9, time: 0.46 },
  },
  sleepy: {
    n: '瞌睡鬼',
    d: '身边一圈让人犯困，武器出手变慢',
    type: [42, 40, 7, 16, 3],
    w: 3.6,
    r: 190,
    cd: 0.4,
  },
  miser: {
    n: '小气鬼',
    d: '抱着铜钱不撒手，越打掉得越多',
    type: [110, 58, 7, 17, 3],
    w: 2.4,
    coins: 6,
    leak: { n: 2, v: 1 },
    run: 0.35,
  },
  jiang: {
    n: '拜年僵尸',
    d: '一跳一跳过来磕头拜年，震出一圈波',
    type: [60, 60, 11, 17, 3],
    w: 4,
    bow: { cd: 3.4, near: 150, r: 110, d: 14, warn: 0.7, rest: 0.6, hop: 0.45, gap: 0.7 },
  },
  gao: {
    n: '年糕怪',
    d: '打散了变成几块小年糕，还粘人',
    type: [64, 40, 9, 20, 2],
    w: 4,
    split: 3,
    stick: { sec: 0.8, sp: 0.65 },
  },
  brat: {
    n: '熊孩子',
    d: '到处乱扔鞭炮，连妖怪一起炸',
    type: [36, 74, 6, 14, 3],
    w: 3.2,
    toss: { cd: 2.8, near: 330, r: 70, d: 14, foe: 90, warn: 0.7 },
  },
};
// 不进普通抽签的：小年糕由年糕怪散开，镜妖当精英
export const FOE_EXTRA = {
  gao2: { n: '小年糕', type: [14, 78, 6, 10, 1] },
  jing: {
    n: '镜妖',
    d: '照出一个你，用你最强的武器打你',
    type: [60, 70, 10, 24, 6],
    atk: { cd: 2.8, aim: 0.7, d: 13, see: 460, daze: 260 },
  },
};
export const FOE = {
  pick: 4, // 每局抽几种
  from: [270, 270, 345, 345], // 抽中的第几种从第几秒开始出
  flee: 95, // 当了精英还想跑的（胆小鬼、小气鬼）最多跑这么快，免得追不上
};
// 7:00 百鬼夜行：rows 排、隔 every 秒进一排、速度 v、排内间距 lane、蜿蜒幅度 amp 和波长 len、走满 sec 秒没走完就散开；wing 是镜妖两翼每边几只
export const PARADE_Q = { rows: 28, every: 0.75, v: 95, lane: 40, amp: 60, len: 520, sec: 38, wing: 7 };
