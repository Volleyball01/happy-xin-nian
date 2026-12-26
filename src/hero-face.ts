// 主角的表情：脸上的眼、眉、嘴和身体帧分开画。这里管有哪些表情、怎么组合、什么时候换。
// 只读游戏状态，不改规则，不用随机数。
import { g, circ, ell, line, arc } from './gfx';
import { P, T, BS } from './state';

export type RigEye = 'bean' | 'big' | 'arc' | 'squeeze';
export type RigBrow = 'flat' | 'raise' | 'up' | 'down' | 'sad';
export type RigMouth = 'open' | 'small' | 'smirk' | 'laugh' | 'tight' | 'oh' | 'wave';
export type RigMood = 'base' | 'quiet' | 'smirk' | 'happy' | 'serious' | 'hurt' | 'low';
export const MOODS: Record<RigMood, { n: string; eye: RigEye; brow: RigBrow; mouth: RigMouth; sweat?: boolean }> = {
  base: { n: '平时', eye: 'bean', brow: 'flat', mouth: 'open' },
  quiet: { n: '安静', eye: 'bean', brow: 'flat', mouth: 'small' },
  smirk: { n: '坏笑', eye: 'big', brow: 'raise', mouth: 'smirk' },
  happy: { n: '开心', eye: 'arc', brow: 'up', mouth: 'laugh' },
  serious: { n: '认真', eye: 'bean', brow: 'down', mouth: 'tight' },
  hurt: { n: '受伤', eye: 'squeeze', brow: 'flat', mouth: 'oh' },
  low: { n: '没血了', eye: 'bean', brow: 'sad', mouth: 'wave', sweat: true },
};
// 省电和减少动态时只留这几种
export const RIG_FEW: RigMood[] = ['base', 'hurt', 'low'];
// 睁着的眼睛才眨
export const rigCanBlink = (m: RigMood) => MOODS[m].eye === 'bean' || MOODS[m].eye === 'big';

// 一个角色的脸：w、h 是五官占的框（原点在正中），三个函数各画一种部件
export type RigFace = {
  w: number;
  h: number;
  eye: (k: RigEye, blink: boolean) => void;
  brow: (k: RigBrow) => void;
  mouth: (k: RigMouth) => void;
  sweat: () => void;
};
export type RigFaceOpt = {
  x: [number, number]; // 两只眼睛的横坐标
  y: number; // 眼睛的高度
  ink: string; // 眼睛和嘴线的颜色
  brow: string;
  mouth: string; // 张开的嘴里那一块颜色
  my?: number; // 嘴的高度
  browW?: number;
};
// 现成的一套眉眼嘴，按角色给位置和颜色；哪个部件想画得不一样，展开以后换掉那个函数
export function rigFaceKit(o: RigFaceOpt): RigFace {
  const [x0, x1] = o.x,
    y = o.y,
    mx = (x0 + x1) / 2 + 0.3,
    my = o.my ?? y + 6,
    bw = o.browW ?? 2.9;
  const fill = (...p: number[]) => {
    g.fillStyle = o.mouth;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
    g.fill();
  };
  const curve = (w: number, ...p: number[]) => {
    g.strokeStyle = o.ink;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
    g.stroke();
  };
  // 两道眉：传左眉的两端（相对左眼），右眉照着左右对称
  const brows = (w: number, out: number, inn: number) => {
    line(o.brow, w, x0 - 2.4, y + out, x0 + 2, y + inn);
    line(o.brow, w, x1 - 2, y + inn, x1 + 2.4, y + out);
  };
  return {
    w: 48,
    h: 40,
    eye(k, blink) {
      for (const [x, f] of [
        [x0, 1],
        [x1, -1],
      ]) {
        if (k === 'squeeze') line(o.ink, 2, x - 3 * f, y - 2.8, x + 1.6 * f, y - 0.2, x - 3 * f, y + 2.4);
        else if (k === 'arc') arc(o.ink, 2.3, x, y + 1.8, 3.7, Math.PI * 1.1, Math.PI * 1.9);
        else if (blink) arc(o.ink, 2, x, y - 2, 3.6, 0.55, 2.6);
        else {
          const big = k === 'big';
          ell(x, y, big ? 3.6 : 2.8, big ? 4.2 : 4.3, o.ink);
          circ(x - (big ? 1.1 : 0.8), y - 1.6, big ? 1.5 : 1.2, '#fff');
        }
      }
    },
    brow(k) {
      if (k === 'flat') brows(bw, -7.2, -8.2);
      else if (k === 'down') brows(bw, -8.6, -5.8);
      else if (k === 'sad') brows(bw - 0.5, -5.8, -8.8);
      else if (k === 'raise') {
        line(o.brow, bw - 0.3, x0 - 2.6, y - 6, x0 + 2, y - 6.8);
        g.strokeStyle = o.brow;
        g.lineWidth = bw - 0.3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x1 - 2, y - 7.8);
        g.quadraticCurveTo(x1 + 0.6, y - 10.4, x1 + 2.8, y - 8.4);
        g.stroke();
      } else
        for (const x of o.x) {
          g.strokeStyle = o.brow;
          g.lineWidth = bw - 0.5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 2.4, y - 6.4);
          g.quadraticCurveTo(x, y - 9, x + 2.4, y - 6.4);
          g.stroke();
        }
    },
    mouth(k) {
      if (k === 'open')
        fill(mx - 4.6, my, mx, my + 1, mx + 4.6, my, mx + 3.6, my + 6, mx, my + 6, mx - 3.6, my + 6, mx - 4.6, my);
      else if (k === 'laugh')
        fill(
          mx - 5.8,
          my - 0.8,
          mx,
          my + 0.6,
          mx + 5.8,
          my - 0.8,
          mx + 4.8,
          my + 7.4,
          mx,
          my + 7.4,
          mx - 4.8,
          my + 7.4,
          mx - 5.8,
          my - 0.8,
        );
      else if (k === 'small') curve(1.7, mx - 3, my + 1.2, mx, my + 4.2, mx + 3, my + 1.2);
      else if (k === 'smirk') curve(1.8, mx - 3.8, my + 1.8, mx + 1.2, my + 4.8, mx + 5.2, my - 0.2);
      else if (k === 'tight') curve(1.9, mx - 2.8, my + 2.4, mx, my + 1.8, mx + 2.8, my + 2.4);
      else if (k === 'oh') ell(mx, my + 3, 2.4, 2.6, o.mouth);
      else
        curve(
          1.6,
          mx - 4.4,
          my + 3,
          mx - 2.8,
          my + 1,
          mx - 1.4,
          my + 2.6,
          mx,
          my + 4.2,
          mx + 1.4,
          my + 2.6,
          mx + 2.8,
          my + 1,
          mx + 4.4,
          my + 3,
        );
    },
    sweat() {
      const x = x1 + 7.6,
        sy = y - 7;
      g.fillStyle = '#8fd6fa';
      g.beginPath();
      g.moveTo(x, sy - 5);
      g.quadraticCurveTo(x + 3.6, sy, x + 2.6, sy + 1.8);
      g.quadraticCurveTo(x, sy + 4.4, x - 2.6, sy + 1.8);
      g.quadraticCurveTo(x - 3.6, sy, x, sy - 5);
      g.fill();
      circ(x - 1, sy + 0.6, 0.9, '#fff');
    },
  };
}
export function rigFacePaint(face: RigFace, mood: RigMood, blink: boolean) {
  const m = MOODS[mood];
  face.eye(m.eye, blink);
  face.brow(m.brow);
  face.mouth(m.mouth);
  if (m.sweat) face.sweat();
}
// 做帧时不画五官，只记下脸在帧里的位置和角度
export const rigRec = { on: false, m: null as any, d: null as any };
// 角色的画法走到脸的地方调一次，原点是脸的正中。不做帧时（大图、图鉴、合影）就地画上
export function rigFaceAt(face: RigFace, p: { k: string; blink: boolean; mood?: RigMood }) {
  if (rigRec.on) rigRec.m = g.getTransform();
  else rigFacePaint(face, p.mood || (p.k === 'hurt' ? 'hurt' : 'base'), p.blink);
}

// 字这类不能镜像的小图：做帧时记下位置，不做帧时就地画
export function rigDecalAt(d: { draw: () => void }) {
  if (rigRec.on) rigRec.d = g.getTransform();
  else d.draw();
}

// ---------- 什么时候换表情 ----------
export const RIGM = {
  hold: 0.8, // 一个表情最少停这么久（受伤和开心可以插进来）
  quiet: 3, // 站着不动几秒以后安静下来
  hurt: 0.8,
  hurtGap: 2.4, // 两次受伤表情的开头至少隔这么久
  happy: 1.6,
  joy: 2.6, // 打跑 Boss
  smirk: 1,
  smirkGap: 8,
  many: 12, // 一秒里打跑这么多算一大片
  low: 0.3, // 血量低于这个算没血了，回到 lowOff 以上才算缓过来
  lowOff: 0.36,
};
export type RigMoodState = { p: any; t: number; mood: RigMood; [k: string]: any };
export const rigMoodNew = (): RigMoodState => ({ p: null, t: 0, mood: 'base' });
const rigEvos = () => Object.values(P.evo || {}).filter(Boolean).length;
export function rigMoodStep(m: RigMoodState, few: boolean): RigMood {
  if (m.p !== P || T < m.t)
    Object.assign(m, {
      p: P,
      mood: 'base',
      since: -9,
      hurt: -9,
      happy: -9,
      smirk: -9,
      lv: P.lv,
      evo: rigEvos(),
      boss: P.bossK,
      kills: P.kills,
      k0: T,
      dash: 0,
      still: T,
      hp: P.hp,
      low: false,
    });
  m.t = T;
  const evo = rigEvos();
  if (P.hp < m.hp - 0.5 && T - m.hurt >= RIGM.hurtGap) m.hurt = T;
  if (P.lv > m.lv || evo > m.evo) m.happy = Math.max(m.happy, T + RIGM.happy);
  if (P.bossK > m.boss) m.happy = T + RIGM.joy;
  let smirk = m.dash > 0 && !(P.dash > 0);
  if (T - m.k0 >= 1) {
    if (P.kills - m.kills >= RIGM.many) smirk = true;
    m.kills = P.kills;
    m.k0 = T;
  }
  if (smirk && T - m.smirk >= RIGM.smirkGap) m.smirk = T;
  m.hp = P.hp;
  m.lv = P.lv;
  m.evo = evo;
  m.boss = P.bossK;
  m.dash = P.dash;
  if (P.walk > 0) m.still = T;
  m.low = P.hp < P.mhp * (m.low ? RIGM.lowOff : RIGM.low);
  const won = P.winT > 0 || (P.won && T - P.wonAt < 4);
  let want: RigMood =
    T - m.hurt < RIGM.hurt
      ? 'hurt'
      : won || T < m.happy
        ? 'happy'
        : m.low
          ? 'low'
          : T - m.smirk < RIGM.smirk
            ? 'smirk'
            : BS.length
              ? 'serious'
              : T - m.still >= RIGM.quiet
                ? 'quiet'
                : 'base';
  if (few && !RIG_FEW.includes(want)) want = 'base';
  if (want !== m.mood && (want === 'hurt' || want === 'happy' || T - m.since >= RIGM.hold)) {
    m.mood = want;
    m.since = T;
  }
  return m.mood;
}
