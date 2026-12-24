// 场地和飘雪
import { W, H } from './state';
import { R, TAU, hash } from './util';
import { g, GOLD, circ, ell, rect, line, swirl } from './gfx';

export function ground(cx, cy) {
  g.fillStyle = '#1b776f';
  g.fillRect(0, 0, W, H);
  const C = 150;
  for (let i = Math.floor(cx / C) - 1; i <= (cx + W) / C + 1; i++)
    for (let j = Math.floor(cy / C) - 1; j <= (cy + H) / C + 1; j++) {
      const h = hash(i, j),
        x = i * C - cx + hash(j, i) * 70 + 40,
        y = j * C - cy + hash(i + 9, j) * 70 + 40;
      if ((i + j) % 2 === 0) {
        g.fillStyle = '#1f8078';
        g.fillRect(i * C - cx, j * C - cy, C, C);
      }
      if (h < 0.2) {
        swirl('#2b958b', 4, x, y, 18);
        swirl('#2b958b', 4, x + 30, y + 6, 13, -1);
        line('#2b958b', 4, x - 30, y + 19, x + 50, y + 19);
      } else if (h < 0.34) {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU + h * 9;
          circ(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5.5, '#e58a96');
        }
        circ(x, y, 3.5, GOLD);
      } else if (h < 0.5) {
        for (let k = 0; k < 5; k++)
          rect(k % 2 ? '#c9252d' : '#e8655c', x + hash(k, i) * 60 - 30, y + hash(j, k) * 44 - 22, 7, 4, 1);
      } else if (h < 0.58) {
        ell(x, y + 20, 26, 8, '#125049');
        rect('#b5532f', x - 15, y, 30, 20, 4);
        rect('#d06a3e', x - 18, y - 3, 36, 7, 2);
        line('#5a3324', 5, x, y - 3, x - 4, y - 22, x + 8, y - 40);
        line('#5a3324', 4, x - 4, y - 22, x - 20, y - 34);
        for (const [a, b] of [
          [8, -42],
          [17, -34],
          [-20, -36],
          [-12, -28],
          [1, -31],
          [-26, -28],
        ])
          circ(x + a, y + b, 5.5, '#e5566a');
      } else if (h < 0.66) {
        ell(x, y, 34, 13, '#e9f2ee');
        ell(x + 17, y + 6, 20, 8, '#e9f2ee');
      }
    }
}
export const SNOW = Array.from({ length: 70 }, () => [Math.random(), Math.random(), R(1.5, 3.5), R(0, 6)]);
