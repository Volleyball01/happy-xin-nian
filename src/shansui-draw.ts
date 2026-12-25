// 祟的白手和掉下来的红绳铜钱
import { g, RED, GOLD, circ, ell, rect, line, arc, sprite, put } from './gfx';
import { SP } from './sprites';
import { clamp } from './util';

SP.suiHand = sprite(
  90,
  96,
  () => {
    rect('#2b2436', -17, 26, 34, 20, 8);
    ell(0, 12, 26, 24, '#fff');
    for (const [x, y] of [
      [-22, -24],
      [-7, -34],
      [9, -34],
      [23, -24],
    ])
      line('#fff', 14, x * 0.6, 2, x, y);
    line('#fff', 15, -16, 18, -36, 4);
    arc('#d5cfe2', 2.5, 0, 12, 14, 0.5, 2.6);
  },
  3,
);
SP.coinStr = sprite(
  30,
  30,
  () => {
    line(RED, 3, -12, -10, -8, -2, 0, 0, 8, 2, 12, 10);
    line(RED, 2, -12, -10, -15, -4);
    line(RED, 2, 12, 10, 14, 14);
    for (const [x, y] of [
      [-6, -3],
      [0, 0],
      [6, 3],
    ]) {
      circ(x, y, 7.5, GOLD);
      arc('#a86a10', 1.3, x, y, 5.8, 0, 7);
      rect('#a86a10', x - 2, y - 2, 4, 4);
    }
  },
  1.5,
);
// 预警圈里白手慢慢从地里冒出来
export function suiHandWarn(h, q: number) {
  ell(h.x, h.y + 14, 20 * (0.4 + q), 7 * (0.4 + q), '#2b2436');
  put(SP.suiHand, h.x, h.y + 18 - q * 22, 0.25 + q * 0.3);
}
// 拍下来：从大到小砸在圈里
export function suiSlap(f) {
  const q = f.t / f.l,
    hit = clamp(q * 4, 0, 1);
  g.globalAlpha = clamp((1 - q) * 2, 0, 1);
  ell(f.x, f.y + 8, f.r * (0.5 + 0.5 * hit), f.r * 0.4 * (0.5 + 0.5 * hit), '#2b2436aa');
  put(SP.suiHand, f.x, f.y - (1 - hit) * 50, (f.r / 45) * (1.3 - 0.3 * hit));
  g.globalAlpha = 1;
}
