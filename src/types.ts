// 核心对象的基本类型。只列出常用字段，其余按 any 放行。

export type Mode = 'menu' | 'pick' | 'play' | 'pause' | 'over';
export type Level = Record<string, number>;

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  mhp: number;
  ch: string;
  df: any;
  xp: number;
  lv: number;
  kills: number;
  money: number;
  ult: number;
  wp: Level;
  ps: Level;
  sk: Level;
  up: Level;
  [k: string]: any;
}

/** 敌人和 Boss 共用；Boss 带 boss: 1 */
export interface Enemy {
  k: string;
  x: number;
  y: number;
  hp: number;
  mhp: number;
  sp: number;
  dmg: number;
  r: number;
  id: number;
  boss?: number;
  [k: string]: any;
}

/** 玩家武器打出的子弹、剪刀和烟花 */
export interface Bullet {
  k: string;
  x: number;
  y: number;
  t: number;
  l: number;
  d: number;
  [k: string]: any;
}

export interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  d: number;
  t: number;
  own?: number;
  iou?: number; // 穷神的欠条
}

/** 地上的红圈预警（跺脚、爆竹精自爆） */
export interface Hazard {
  x: number;
  y: number;
  r: number;
  t: number;
  l: number;
  d: number;
  done?: boolean;
  hand?: boolean; // 祟的白手
}

export interface Effect {
  k: string;
  t: number;
  l: number;
  [k: string]: any;
}

/** 经验铜钱和掉落物 */
export interface Pickup {
  k: string;
  x: number;
  y: number;
  v?: number;
  [k: string]: any;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  c: string;
  t: number;
  l: number;
  a: number;
}

export interface FloatText {
  s: any;
  x: number;
  y: number;
  c: string;
  z: number;
  t: number;
  /** 伤害数字：1 普通，2 暴击 */
  hit?: number;
}

/** 毒烟、毒雾、火海 */
export interface Zone {
  k: string;
  x: number;
  y: number;
  r: number;
  t: number;
  l: number;
  d: number;
  [k: string]: any;
}

/** 村民和官兵 */
export interface Ally {
  k: string;
  x: number;
  y: number;
  t: number;
  l: number;
  cd: number;
  [k: string]: any;
}

/** 采青、年货摊、赌局、灯谜 */
export interface Structure {
  k: string;
  x: number;
  y: number;
  t: number;
  l: number;
  p: number;
  [k: string]: any;
}

/** 选择面板里的一个选项 */
export interface Option {
  k: string;
  n: string;
  go: () => void;
  [k: string]: any;
}

export interface Joystick {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface Rng {
  ev: () => number;
  en: () => number;
  up: () => number;
}

/** 存档（localStorage 键 nian2）。改结构要兼容旧数据。 */
export interface SaveData {
  lantern?: number; // 看过元宵大巡游没有
  money: number;
  up: Level;
  own: Level;
  wp: Level;
  ach: Level;
  seen: Level;
  god: Level;
  best: Record<string, { t: number; k: number; w: number }>;
  rid: number;
  day: { d?: number; s?: number };
  ch: string;
  /** 上次选的生肖，空着就是没选。旧存档没有 */
  zo: string;
  map: string;
  df: number;
  mute: boolean;
  qual: string;
  /** 触屏按钮在哪边：'l' 是左边，空着是右边。旧存档没有 */
  hand: string;
  /** 推荐标记：'off' 是关掉。旧存档没有，就是显示 */
  tip?: string;
  /** 新手教学：1 是教完或跳过了，2 是点了重看。旧存档没有 */
  teach?: number;
  /** 手机上问过横竖屏了。旧存档没有 */
  turnAsk?: number;
  /** 背景音乐、音效：'off' 是关掉。旧存档没有，就是开着 */
  mus?: string;
  sfx?: string;
  logVer: string;
  winStreak: number;
  bossStreak: number;
  ramSum: number;
  plays: { d: number; n: number };
  /** 随机事件池进度：见过的和本轮剩下的。旧存档没有 */
  hap?: { met: Level; left: string[] };
  /** 累计把年兽吓跑几次，隐藏角色用。旧存档没有 */
  away?: number;
  /** 选着的 flag，空串是不立 */
  flag?: string;
  /** 上一局剩下的菜：种类和做好的日子（本机日期的天数） */
  left?: { f: { k: string; d: number }[] };
  /** 最近剪的几张窗花：份数和路线，不是图片，见 papercut-gen.ts 的 cutPack。旧存档没有 */
  cuts?: string[];
  /** 年货单：on 带着第几张（0 是不带），l 是三张单子，见 shoplist.ts。旧存档没有 */
  yh?: { on: number; l: { w: string[]; x: string[] }[] };
}
