// 主角的动作系统：角色只写一个“按动作参数画出来”的函数，这里负责取样成帧、缓存、挑帧。
// 只改画面：不碰规则、碰撞、速度，不用随机数。帧贴图只为场上正在玩的那一个角色生成，换角色、换变身就释放。
import { g, setG, PAPER } from './gfx';
import { TAU, clamp } from './util';
import { calm } from './dom';
import { P, S, T } from './state';

export type HeroPose = {
  k: 'stand' | 'walk' | 'roll' | 'hurt';
  ph: number; // 步态走到哪，0 到 1
  br: number; // 呼吸，-1 到 1
  blink: boolean;
  bare: boolean; // 只画身子，头和手另外画（金狮王甩鬃）
  lean: number; // 上身前倾（弧度）
  bob: number; // 上身起伏，负的是往上
  sq: number; // 落脚压一下，0 到 1
  cape: number; // 披风往后飘多少，0 到 1
  wave: number; // 飘带上的波走到哪（弧度）
  lag: number; // 头发、帽饰比身子慢半拍的上下位移
  step: { x: number; y: number; toe: number }[]; // [近腿, 远腿]：x 前后 -1..1，y 抬脚 0..1，toe 脚尖角度
  arm: number[]; // [近手, 远手] 前后摆 -1..1
};
export type RigArt = {
  w: number; // 贴图大小，原点在正中，和 sprite() 一样
  h: number;
  stride: number; // 走完一整步（左右脚各一下）挪多远
  bare?: boolean; // 还要不带头的走路帧
  draw: (p: HeroPose) => void;
};
export const RIG: Record<string, RigArt> = {};

const RIG_STANCE = 0.42; // 一只脚踩在地上占一步的多少
const rigBobAt = (ph: number) => 1 - 1.3 * (1 - Math.cos((ph - 0.08) * TAU * 2));
function rigLegAt(ph: number) {
  const q = ((ph % 1) + 1) % 1;
  if (q < RIG_STANCE) {
    // 踩地：匀速往后走，脚不打滑
    const u = q / RIG_STANCE;
    return { x: 1 - 2 * u, y: 0, toe: u < 0.25 ? -0.3 * (1 - u * 4) : u > 0.7 ? (u - 0.7) * 1.2 : 0 };
  }
  const u = (q - RIG_STANCE) / (1 - RIG_STANCE);
  return { x: -1 + 2 * u * u * (3 - 2 * u), y: Math.sin(u * Math.PI), toe: 0.5 * (1 - u) ** 2 - 0.34 * u };
}
export function heroPose(k: HeroPose['k'], ph = 0, br = 0, blink = false, quiet = false): HeroPose {
  const rest = { x: 0, y: 0, toe: 0 },
    p: HeroPose = {
      k,
      ph,
      br,
      blink,
      bare: false,
      lean: 0,
      bob: 0,
      sq: 0,
      cape: 0,
      wave: 0,
      lag: -br * 0.5,
      step: [rest, rest],
      arm: [0, 0],
    };
  if (k !== 'walk') return p;
  const a = quiet ? 0.6 : 1,
    swing = -Math.cos(ph * TAU);
  p.lean = quiet ? 0.04 : 0.09;
  p.bob = rigBobAt(ph) * (quiet ? 0.3 : 1);
  p.sq = quiet ? 0 : Math.max(0, Math.cos((ph - 0.08) * TAU * 2)) ** 3;
  p.cape = quiet ? 0.55 : 1;
  p.wave = ph * TAU;
  p.lag = quiet ? 0 : rigBobAt(ph - 0.13) - rigBobAt(ph);
  p.step = [rigLegAt(ph), rigLegAt(ph + 0.5)];
  p.arm = [swing * a, -swing * a];
  return p;
}

// ---------- 画角色时用的小工具 ----------
// 两节肢体中间的关节：bend 为 1 时往前（膝盖），-1 往后（手肘）
export function rigJoint(ax: number, ay: number, bx: number, by: number, len: number, bend: number): [number, number] {
  const dx = bx - ax,
    dy = by - ay,
    d = Math.hypot(dx, dy) || 1,
    h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2)) * bend;
  return [(ax + bx) / 2 + (dy / d) * h, (ay + by) / 2 - (dx / d) * h];
}
// 上身：绕胯部起伏、前倾、落脚时压扁一点。腿不放在里面
export function rigUpper(p: HeroPose, hipY: number, fn: () => void) {
  g.save();
  g.translate(0, hipY + p.bob);
  g.rotate(p.lean);
  g.scale(1 + 0.05 * p.sq, 1 - 0.05 * p.sq);
  g.translate(0, -hipY);
  fn();
  g.restore();
}

// ---------- 成帧 ----------
const RIG_EDGE = 2.5;
let rigScratch: HTMLCanvasElement[] = [];
function rigBake(art: RigArt, pose: HeroPose, z: number) {
  const w = Math.ceil((art.w + 10) * z),
    h = Math.ceil((art.h + 10) * z),
    out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  if (!rigScratch.length) rigScratch = [document.createElement('canvas'), document.createElement('canvas')];
  for (const c of rigScratch) {
    c.width = w;
    c.height = h;
  }
  const [base, tint] = rigScratch,
    old = g;
  setG(base.getContext('2d'));
  try {
    g.setTransform(z, 0, 0, z, w / 2, h / 2);
    art.draw(pose);
  } finally {
    setG(old);
  }
  const x = tint.getContext('2d'),
    o = out.getContext('2d');
  x.drawImage(base, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = PAPER;
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++)
    o.drawImage(tint, Math.cos((i / 12) * TAU) * RIG_EDGE * z, Math.sin((i / 12) * TAU) * RIG_EDGE * z);
  o.drawImage(base, 0, 0);
  return out;
}
// 帧名：s0-s3 站着呼吸，k 眨眼，w0-w7 走路，r 翻滚，h 受伤；b 开头的是不带头的
const rigFrameList = (art: RigArt, low: boolean) => {
  const walk = low ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6, 7],
    list = [...(low ? ['s0', 's2'] : ['s0', 's1', 's2', 's3']), ...walk.map(i => 'w' + i), 'r', 'h', 'k'];
  if (art.bare) list.push('b', ...walk.map(i => 'b' + i));
  return list;
};
const RIG_BREATH = [-1, -0.35, 0.35, 1];
function rigFramePose(n: string, quiet: boolean): HeroPose {
  const i = +n.slice(1);
  if (n[0] === 's') return heroPose('stand', 0, quiet ? RIG_BREATH[i] * 0.5 : RIG_BREATH[i]);
  if (n === 'k') return heroPose('stand', 0, -0.35, true);
  if (n === 'r') return heroPose('roll');
  if (n === 'h') return heroPose('hurt');
  const p = n.length > 1 ? heroPose('walk', i / 8, 0, false, quiet) : heroPose('stand');
  if (n[0] === 'b') p.bare = true;
  return p;
}
type RigSet = {
  key: string;
  k: string;
  art: RigArt;
  z: number;
  quiet: boolean;
  todo: string[];
  last?: string; // 最近画的是哪一帧，检查时看
  f: Record<string, any>;
};
let rigNow: RigSet | null = null;
export function rigFree() {
  if (!rigNow) return;
  for (const c of Object.values(rigNow.f)) c.width = c.height = 0;
  for (const c of rigScratch) c.width = c.height = 0;
  rigNow = null;
}
// 场上的状态一换就调一次：备好这个角色的帧，一帧做一两张
export function rigWarm(k: string, low: boolean) {
  const art = RIG[k];
  if (!art) return rigFree();
  const z = clamp(Math.ceil(S * 2) / 2, 1.5, 2.5),
    quiet = calm || low,
    key = k + '|' + z + '|' + (quiet ? 1 : 0);
  if (rigNow?.key !== key) {
    rigFree();
    rigNow = { key, k, art, z, quiet, todo: rigFrameList(art, quiet), f: {} };
  }
  // 头两张（站姿）一起做，之后一帧一张
  for (let n = Object.keys(rigNow.f).length ? 1 : 2; n > 0 && rigNow.todo.length; n--) {
    const name = rigNow.todo.shift();
    rigNow.f[name] = rigBake(rigNow.art, rigFramePose(name, rigNow.quiet), rigNow.z);
    // 全做完了，打底用的两张画布也还回去
    if (!rigNow.todo.length) for (const c of rigScratch) c.width = c.height = 0;
  }
}
export const rigState = () =>
  rigNow && {
    key: rigNow.k,
    z: rigNow.z,
    last: rigNow.last,
    done: Object.keys(rigNow.f),
    todo: rigNow.todo.length,
    frames: rigNow.f,
  };

// ---------- 挑帧 ----------
// 每个画的对象（主角、分身）记一点只跟画面有关的事
type RigTrack = { x: number; y: number; d: number; face: number; turn: number; hp: number; hurt: number; at: number };
const rigTracks = new WeakMap<object, RigTrack>();
export const RIGT = { hurt: 0.3, turn: 0.1, blink: 3.4, shut: 0.13, breath: 0.4, pace: 2.3 }; // pace：一秒最多走几个来回（一个来回两步）
function rigTrack(o: any, sz: number, walking: boolean, stride: number) {
  let s = rigTracks.get(o);
  if (!s) rigTracks.set(o, (s = { x: o.x, y: o.y, d: 0, face: P.face || 1, turn: -9, hp: P.hp, hurt: -9, at: T }));
  const m = Math.hypot(o.x - s.x, o.y - s.y);
  s.x = o.x;
  s.y = o.y;
  // 步子跟着走过的路走，但有上限：腿短跑得快，严丝合缝地跟会快得像抽搐
  const dt = clamp(T - s.at, 0, 0.1);
  s.at = T;
  if (!walking) s.d = 0;
  else if (m < 60) s.d = (s.d + Math.min(m / (stride * sz), dt * RIGT.pace)) % 1;
  const face = P.face || 1;
  if (face !== s.face) {
    s.face = face;
    s.turn = T;
  }
  if (o === P) {
    if (P.hp < s.hp - 0.5) s.hurt = T;
    s.hp = P.hp;
  }
  return s;
}
function rigPickName(s: RigTrack, o: any, walking: boolean, bare: boolean) {
  const low = rigNow.quiet;
  if (walking) {
    const i = Math.floor(s.d * 8) % 8;
    return (bare ? 'b' : 'w') + (low ? i & ~1 : i);
  }
  if (bare) return 'b';
  if (o === P && T >= s.hurt && T - s.hurt < RIGT.hurt) return 'h';
  if (T % RIGT.blink < RIGT.shut) return 'k';
  const q = [0, 1, 2, 3, 2, 1][Math.floor(T / RIGT.breath) % 6];
  return 's' + (low ? q & 2 : q);
}
export type RigOpt = { rot?: number; dy?: number; sx?: number; sy?: number; dx?: number; bare?: boolean };
// 画一个换了系统的角色。帧还没做好就返回假，让调用的地方照旧画站立图
export function rigDraw(k: string, o: any, sz: number, opt: RigOpt = {}) {
  if (!rigNow || rigNow.k !== k) return false;
  const walking = P.walk > 0,
    s = rigTrack(o, sz, walking, rigNow.art.stride),
    rolling = P.dash > 0 && !opt.bare,
    name = rolling ? 'r' : rigPickName(s, o, walking, !!opt.bare),
    c = rigNow.f[name] || rigNow.f[opt.bare ? 'b' : 's0'];
  if (!c) return false;
  const turn = calm ? 1 : 0.6 + 0.4 * clamp((T - s.turn) / RIGT.turn, 0, 1),
    w = c.width / rigNow.z,
    h = c.height / rigNow.z;
  rigNow.last = name;
  g.save();
  g.translate(o.x + (opt.dx || 0), o.y + (opt.dy || 0));
  if (opt.rot) g.rotate(opt.rot);
  g.scale(sz * s.face * turn * (opt.sx || 1), sz * (opt.sy || 1));
  g.drawImage(c, -w / 2, -h / 2, w, h);
  g.restore();
  return true;
}
// 主界面大图要的另一张：闭着眼的
export const rigBlinkSp = (k: string, base: any) =>
  RIG[k] && { ...base, fn: () => RIG[k].draw(heroPose('stand', 0, 0, true)) };
