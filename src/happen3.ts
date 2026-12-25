// 满院写福：地上铺开一个大“福”字，踩着笔画走、在笔画边打跑妖怪，都算蘸墨。写完全院沾福气。
// 逻辑、数值和绘制都在这里。不用随机数。
import { W, H, P, E, T, FX } from './state';
import { clamp } from './util';
import { g, RED, GOLD, circ, sprite } from './gfx';
import { ac, tone, sfx } from './audio';
import { note, say, spark, pw, onScreen } from './stats';
import { die, hurt } from './combat';
import { SP } from './sprites';
import { hapState, hapSfx } from './happen';
import { coinPop } from './happen2';
import { WF } from './happen3-data';
import { mapFit } from './map';

const wfScale = () => clamp(Math.min(W - 80, H - 240), 260, WF.size) / 100;
// 点到折线的最近距离
function wfDist(s, i: number, x: number, y: number) {
  const q = WF.strokes[i];
  let best = 1e9;
  for (let k = 0; k < q.length - 1; k++) {
    const ax = s.x + (q[k][0] - 50) * s.z,
      ay = s.y + (q[k][1] - 50) * s.z,
      bx = s.x + (q[k + 1][0] - 50) * s.z - ax,
      by = s.y + (q[k + 1][1] - 50) * s.z - ay,
      u = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1);
    best = Math.min(best, Math.hypot(ax + bx * u - x, ay + by * u - y));
  }
  return best;
}
function wfNear(s, x: number, y: number, r: number) {
  let best = -1,
    d = r;
  for (let i = 0; i < WF.strokes.length; i++) {
    if (s.ink[i] >= 1) continue;
    const m = wfDist(s, i, x, y);
    if (m < d) {
      d = m;
      best = i;
    }
  }
  return best;
}
export const wfDone = s => s.ink.filter(v => v >= 1).length;
function wfInk(s, i: number, v: number) {
  s.ink[i] = Math.min(1, s.ink[i] + v);
  if (s.ink[i] < 1) return;
  if (wfDone(s) >= WF.strokes.length) return wfAll(s); // 当场兑现，换场也不会丢
  const n = wfDone(s);
  if (ac)
    tone(
      [523, 587, 659, 784, 880][(n - 1) % 5] * (n > 10 ? 2 : n > 5 ? 1.5 : 1),
      ac.currentTime,
      0.3,
      0.07,
      'triangle',
    );
  for (const [x, y] of WF.strokes[i]) spark(s.x + (x - 50) * s.z, s.y + (y - 50) * s.z, 5, [GOLD, RED], 130);
}
export function wfStart(s) {
  const z = wfScale(),
    [x, y] = mapFit(
      P.x,
      P.y,
      WF.strokes.flat().map(q => [(q[0] - 50) * z, (q[1] - 50) * z]),
    );
  Object.assign(s, { z, x, y, ink: WF.strokes.map(() => 0), full: 0 });
  note('满院写福：踩着笔画走，把福字写红', 28);
  hapSfx('get');
}
// 打倒妖怪时由 die() 调用
export function wfKill(e) {
  const s = P.hap?.cur;
  if (s?.k !== 'fuzi' || s.full) return;
  const i = wfNear(s, e.x, e.y, WF.near);
  if (i >= 0) wfInk(s, i, WF.kill);
}
function wfAll(s) {
  if (s.full) return;
  s.full = T;
  for (const e of [...E]) {
    if (e.boss || e.hp <= 0 || !onScreen(e)) continue;
    if (e.el > 2) hurt(e, (e.mhp * WF.elite) / pw(), 'item', 0, 0, 1);
    else if (e.k === 'hbman' || e.k === 'thief') hurt(e, 1, 'item', 0, 0, 1);
    else {
      e.hp = 0;
      die(e);
    }
  }
  P.hp = Math.min(P.mhp, P.hp + P.mhp * WF.heal);
  P.pend += WF.pend;
  P.shake = 0.5;
  coinPop(P.x, P.y, WF.coin, 20);
  FX.push({ k: 'wave', x: s.x, y: s.y, r: 700, t: 0, l: 0.9, c: GOLD });
  note('福满院！', 40);
  sfx('full');
}
export function wfStep(s, dt: number) {
  if (s.full) return T - s.full > WF.hold;
  const i = wfNear(s, P.x, P.y + 14, WF.foot);
  if (i >= 0) wfInk(s, i, WF.walk * dt);
  const n = wfDone(s);
  if (s.full || n >= WF.strokes.length) {
    wfAll(s);
    return false;
  }
  if (s.t < WF.sec) return false;
  if (n) {
    coinPop(P.x, P.y, n * WF.left);
    say('铜钱 +' + n * WF.left, P.x, P.y - 66, '#ffe08a', 18);
  }
  note(n ? `写了 ${n} 笔，福气也沾上了` : '墨干啦，下回再写', 26);
  return true;
}

// ---------- 绘制 ----------
// 画一笔的前 part 段（0 到 1）
function wfPath(q: number[][], part: number) {
  let all = 0;
  const seg = q.slice(1).map((b, i) => {
    const m = Math.hypot(b[0] - q[i][0], b[1] - q[i][1]);
    all += m;
    return m;
  });
  let left = all * part;
  g.beginPath();
  g.moveTo(q[0][0] - 50, q[0][1] - 50);
  for (let i = 0; i < seg.length && left > 0; i++) {
    const k = Math.min(1, left / seg[i]);
    g.lineTo(q[i][0] + (q[i + 1][0] - q[i][0]) * k - 50, q[i][1] + (q[i + 1][1] - q[i][1]) * k - 50);
    left -= seg[i];
  }
}
function wfChar(ink: number[], glow: number) {
  g.lineCap = g.lineJoin = 'round';
  WF.strokes.forEach((q, i) => {
    const v = ink[i];
    if (v < 1) {
      wfPath(q, 1);
      g.lineWidth = 9.6;
      g.strokeStyle = '#ffe9a855';
      g.stroke();
      g.lineWidth = 8;
      g.strokeStyle = '#3a141699';
      g.stroke();
    }
    if (v <= 0) return;
    wfPath(q, v);
    g.lineWidth = 10;
    g.strokeStyle = v >= 1 ? '#ffd35e' : '#ffd35e99';
    g.stroke();
    g.lineWidth = 7.6;
    g.strokeStyle = glow ? '#ff5a4a' : '#d0202a';
    g.stroke();
  });
  g.lineCap = g.lineJoin = 'miter' as any;
  g.lineCap = 'butt';
}
export function wfGround(s) {
  const out = s.full
    ? clamp((WF.hold - (T - s.full)) / 0.5, 0, 1)
    : clamp(Math.min(s.t * 2.5, (WF.sec - s.t) * 2), 0, 1);
  g.save();
  g.globalAlpha = out;
  g.translate(s.x, s.y);
  const k = s.z * (s.full ? 1 + Math.min(0.08, (T - s.full) * 0.3) : 1);
  g.scale(k, k);
  if (s.full) {
    g.globalAlpha = out * 0.35;
    circ(0, 0, 66, '#ffd35e');
    g.globalAlpha = out;
  }
  wfChar(s.ink, s.full);
  g.restore();
}
SP.hapFu = sprite(44, 44, () => {
  g.save();
  g.scale(0.44, 0.44);
  wfChar(
    WF.strokes.map(() => 1),
    0,
  );
  g.restore();
});
