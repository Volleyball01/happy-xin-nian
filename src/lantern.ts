// 元宵大巡游：打赢年兽、天亮以后的灯会长街。随便走走，碰灯会亮；不给奖励也不会输，随时能跳过。
// 这里只管时间和状态（在 P.lf），画面在 lantern-draw.ts。全程不用对局随机数。
import { P, M, W, H, mode, setMode, setOpts } from './state';
import { $ } from './dom';
import { clamp, hash } from './util';
import { ac, tone, hz, sfx } from './audio';
import { savePart } from './save';
import { panel } from './panel';
import { zdStop } from './zodiac';

export const LANTERN = {
  sec: 23, // 巡游多少秒
  skipAfter: 0.8, // 开头这么久点了不算，免得正按着翻滚的人一下跳没
  twice: 1.6, // 点一下之后，这么久内再点一下才跳
  walk: 230, // 逛街的速度
  scroll: 46, // 长街每秒往后退多少
  lamp: 118, // 路灯隔多远一盏
  lamp0: 160,
  touch: 46, // 离灯多近算碰到
  fade: 0.8,
  drift: [3, 4], // 开头几秒队伍不往前挪、结尾留几秒
};
export const lfOn = () => !!P?.lf && !P.lf.done;
// 街上能走的范围（游戏像素）
export const lfArea = () => ({ top: H * 0.43, mid: H * 0.6, bot: H * 0.86 });
export const lfLampAt = (i: number) => {
  const a = lfArea();
  return { x: LANTERN.lamp0 + i * LANTERN.lamp, y: i % 2 ? a.bot + 6 : a.top + 8 };
};

// 队伍：[样子, 占多宽]，从队头排到队尾
function lfColumn(): [string, number][] {
  const bosses = [...new Set((P.beaten || []) as string[])].filter(k => k === 'xi' || k === 'king' || k === 'poor4');
  const list: [string, number][] = [
    ['lion', 120],
    ['drum', 110],
    ['stilt', 90],
    ['float', 160],
    ['kid', 70],
    ['kid', 70],
    ...bosses.map(k => [k, 170] as [string, number]),
    ...(P.rv?.friend ? [['rival', 110] as [string, number]] : []),
    [P.beaten?.includes('boss2') ? 'boss2' : 'boss', 220], // 年兽打扮喜庆，跟在最后
  ];
  return list;
}
export function lfStart(after: () => void) {
  zdStop();
  setMode('play');
  setOpts([]);
  $('panel').hidden = true;
  if (!P.lab && !M.lantern) {
    M.lantern = 1;
    savePart('lantern');
  }
  let off = 0;
  const col = lfColumn().map(([k, w]) => {
    off += w / 2;
    const q = { k, off };
    off += w / 2;
    return q;
  });
  P.lfSeen = 1;
  P.lf = {
    t: 0,
    done: false,
    after,
    col,
    x: W * 0.5,
    y: lfArea().mid + 86,
    face: 1,
    walk: 0,
    gait: 0, // 步子走到第几个来回
    lit: {} as Record<number, number>, // 第几盏灯、什么时候点亮的
    n: 0,
    beat: 0,
    beatN: 0,
  };
}
// 第一次直接走起；看过的给个选择
export function lfOffer(after: () => void) {
  if (!M.lantern) return lfStart(after);
  setMode('pick');
  setOpts([]);
  panel('元宵大巡游', '灯会长街摆好啦，要去逛逛吗？', {
    acts: [
      ['看巡游', () => lfStart(after)],
      ['直接看结算', after, 1],
    ],
  });
  $('panel').classList.add('hold');
  setTimeout(() => $('panel').classList.remove('hold'), 450);
}
// 队头现在在屏幕哪里
export function lfHead() {
  const s = P.lf,
    tail = s.col[s.col.length - 1].off,
    a = W * 0.86,
    b = Math.max(a, tail + W * 0.3),
    [d0, d1] = LANTERN.drift,
    k = clamp((s.t - d0) / (LANTERN.sec - d0 - d1), 0, 1);
  return a + (b - a) * k;
}
function lfLight(s, i: number) {
  s.lit[i] = s.t + 0.001;
  const n = s.n++;
  if (ac) {
    tone(hz([72, 74, 76, 79, 81][n % 5] + (n % 10 > 4 ? 12 : 0)), ac.currentTime, 0.35, 0.07, 'triangle');
    sfx('pop');
  }
}
export function lfStep(dt: number, mv: number[]) {
  const s = P.lf,
    a = lfArea();
  s.t += dt;
  s.x = clamp(s.x + mv[0] * LANTERN.walk * dt, 30, W - 30);
  s.y = clamp(s.y + mv[1] * LANTERN.walk * dt, a.top, a.bot);
  if (Math.abs(mv[0]) > 0.1) s.face = Math.sign(mv[0]);
  s.walk = mv[0] || mv[1] ? s.walk + dt : 0;
  s.gait += dt * (s.walk ? 1.9 : 1.4);
  const cam = s.t * LANTERN.scroll,
    first = Math.max(0, Math.floor((cam - 100 - LANTERN.lamp0) / LANTERN.lamp));
  for (let i = first; i < first + W / LANTERN.lamp + 4; i++) {
    const q = lfLampAt(i);
    if (!s.lit[i] && Math.hypot(q.x - cam - s.x, q.y - (s.y + 24)) < LANTERN.touch) lfLight(s, i);
  }
  // 锣鼓点
  if (ac && (s.beat -= dt) <= 0) {
    s.beat += 0.45;
    const t = ac.currentTime,
      step = s.beatN++ % 8;
    tone(step % 4 === 0 ? 98 : 140, t, 0.16, step % 4 === 0 ? 0.11 : 0.055, 'sine', 55);
    if (step === 7) tone(392, t, 0.5, 0.035, 'sawtooth', 370);
    const song = [72, 74, 76, 79, 76, 79, 81, 79, 76, 74, 72, 74, 76, 74, 72, 69];
    tone(hz(song[s.beatN % song.length]), t, 0.3, 0.03 + 0.008 * hash(s.beatN, 2), 'triangle');
  }
  if (s.t >= LANTERN.sec) lfEnd();
}
function lfEnd() {
  if (!lfOn()) return;
  P.lf.done = true;
  P.lf.lit = {};
  // 正连着点屏幕的人，别一下按到面板按钮上
  $('panel').classList.add('hold');
  setTimeout(() => $('panel').classList.remove('hold'), 450);
  P.lf.after();
}
// 点屏幕、按空格或回车、暂停里直接结束。返回 true 表示这一下归巡游管
export function lfSkip(force = false, tap = false) {
  if (!lfOn() || (!force && mode !== 'play')) return false;
  if (!force && P.lf.t < LANTERN.skipAfter) return true;
  // 点灯笼的人容易误触：点屏幕要连点两下
  if (tap && !(P.lf.t - P.lf.ask < LANTERN.twice)) {
    P.lf.ask = P.lf.t;
    return true;
  }
  lfEnd();
  return true;
}
