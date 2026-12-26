// 跨模块共享、会被重新赋值的状态。其他模块只读；要重新赋值就调用对应的 setter。
import type {
  Ally,
  Bullet,
  Effect,
  Enemy,
  EnemyBullet,
  FloatText,
  Hazard,
  Joystick,
  Mode,
  Option,
  Particle,
  Pickup,
  Player,
  Rng,
  SaveData,
  Structure,
  Zone,
} from './types';

export let W: number = 900;
export function setW(v: number) {
  W = v;
}
export let H: number = 700;
export function setH(v: number) {
  H = v;
}
export let S: number = 1;
export function setS(v: number) {
  S = v;
}
export let mode: Mode = 'menu';
export function setMode(v: Mode) {
  mode = v;
}
export let P: Player;
export function setP(v: Player) {
  P = v;
}
export let E: Enemy[];
export function setE(v: Enemy[]) {
  E = v;
}
export let B: Bullet[];
export function setB(v: Bullet[]) {
  B = v;
}
export let EB: EnemyBullet[];
export function setEB(v: EnemyBullet[]) {
  EB = v;
}
export let HZ: Hazard[];
export function setHZ(v: Hazard[]) {
  HZ = v;
}
export let FX: Effect[];
export function setFX(v: Effect[]) {
  FX = v;
}
export let GEM: Pickup[];
export function setGEM(v: Pickup[]) {
  GEM = v;
}
export let PT: Particle[];
export function setPT(v: Particle[]) {
  PT = v;
}
export let TX: FloatText[];
export function setTX(v: FloatText[]) {
  TX = v;
}
export let BS: Enemy[];
export function setBS(v: Enemy[]) {
  BS = v;
}
export let ZN: Zone[];
export function setZN(v: Zone[]) {
  ZN = v;
}
export let AL: Ally[];
export function setAL(v: Ally[]) {
  AL = v;
}
export let OB: Structure[];
export function setOB(v: Structure[]) {
  OB = v;
}
export let T: number = 0;
export function setT(v: number) {
  T = v;
}
export let opts: Option[] = [];
export function setOpts(v: Option[]) {
  opts = v;
}
export let joy: Joystick | null = null;
export function setJoy(v: Joystick | null) {
  joy = v;
}
export let rn: Rng = { ev: Math.random, en: Math.random, up: Math.random };
export function setRn(v: Rng) {
  rn = v;
}

// 给人物动作用的钟：剪窗花时 T 停着，人还在走，靠 P.pc.clk 接着数
export const animT = () => T + (P?.pc?.clk || 0);

export const grid = new Map<number, Enemy[]>();
let uid = 0;
export const nextId = () => ++uid;

// 存档（localStorage 键 nian2）。旧存档缺的字段用这里的默认值补齐。
export const M: SaveData = {
  money: 0,
  up: {},
  own: { lion: 1 },
  wp: {},
  ach: {},
  seen: {},
  god: {},
  best: {},
  rid: 0,
  day: {},
  ch: 'lion',
  zo: '',
  map: '', // 上次选的地图，见 map.ts
  df: 0,
  mute: false,
  qual: 'auto',
  hand: '',
  logVer: '',
  winStreak: 0,
  bossStreak: 0,
  ramSum: 0,
  plays: { d: 0, n: 0 },
};
// 全满试玩（见 fullsave.ts）：只有本机打开的版本才认，另存一份，不碰正式存档
export const FULL_KEY = 'nian2full';
export const fullLocal =
  typeof location !== 'undefined' &&
  (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
const isFull = () => {
  try {
    return fullLocal && localStorage.getItem(FULL_KEY) === '1';
  } catch {
    return false;
  }
};
export const fullOn = isFull();
export const SAVE_KEY = fullOn ? 'nian2fulldata' : 'nian2';
export let hadSave = false;
try {
  const raw = localStorage.getItem(SAVE_KEY),
    d = raw ? JSON.parse(raw) : null;
  if (d && typeof d === 'object') {
    hadSave = true;
    Object.assign(M, d);
  }
} catch {}
// 全新玩家不提示“新”，之后存档也直接记住当前版本
if (!hadSave) M.logVer = __GAME_VER__;
