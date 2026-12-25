// 场地和飘雪
import { W, H, P } from './state';
import { R, TAU, hash } from './util';
import { g, GOLD, circ, ell, rect, line, texOf, stamp } from './gfx';
import { CLOUD, pave, yard } from './garden';
import { mapNow } from './map';

// 地上的花纹提前画好，每帧只贴图，省下的时间留给灯光
const DECO = {
  flower: [0, 1, 2, 3].map(n =>
    texOf(28, 28, 2, () => {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + n * 0.314;
        circ(Math.cos(a) * 7, Math.sin(a) * 7, 5.5, '#e58a96');
      }
      circ(0, 0, 3.5, GOLD);
    }),
  ),
  pot: texOf(68, 104, 2, () => {
    ell(0, 20, 26, 8, '#125049');
    rect('#b5532f', -15, 0, 30, 20, 4);
    rect('#d06a3e', -18, -3, 36, 7, 2);
    line('#5a3324', 5, 0, -3, -4, -22, 8, -40);
    line('#5a3324', 4, -4, -22, -20, -34);
    for (const [a, b] of [
      [8, -42],
      [17, -34],
      [-20, -36],
      [-12, -28],
      [1, -31],
      [-26, -28],
    ])
      circ(a, b, 5.5, '#e5566a');
  }),
  snow: texOf(80, 32, 2, () => {
    ell(0, 0, 34, 13, '#e9f2ee');
    ell(17, 6, 20, 8, '#e9f2ee');
  }),
};

export function ground(cx, cy) {
  if (P.map) return mapNow().ground(cx, cy);
  g.fillStyle = '#1b776f';
  g.fillRect(0, 0, W, H);
  const C = 150,
    i0 = Math.floor(cx / C) - 1,
    j0 = Math.floor(cy / C) - 1;
  g.fillStyle = '#1f8078';
  for (let i = i0; i <= (cx + W) / C + 1; i++)
    for (let j = j0; j <= (cy + H) / C + 1; j++) if ((i + j) % 2 === 0) g.fillRect(i * C - cx, j * C - cy, C, C);
  pave(cx, cy);
  for (let i = i0; i <= (cx + W) / C + 1; i++)
    for (let j = j0; j <= (cy + H) / C + 1; j++) {
      const h = hash(i, j);
      if (h >= 0.66) continue;
      const x = i * C - cx + hash(j, i) * 70 + 40,
        y = j * C - cy + hash(i + 9, j) * 70 + 40;
      if (h < 0.14) stamp(g, CLOUD, x, y);
      else if (h < 0.2) continue;
      else if (h < 0.34) stamp(g, DECO.flower[(h * 100) & 3], x, y);
      else if (h < 0.5)
        for (let k = 0; k < 5; k++) {
          g.fillStyle = k % 2 ? '#c9252d' : '#e8655c';
          g.fillRect(x + hash(k, i) * 60 - 30, y + hash(j, k) * 44 - 22, 7, 4);
        }
      else if (h < 0.58) stamp(g, DECO.pot, x, y);
      else stamp(g, DECO.snow, x, y);
    }
  yard(cx, cy);
}
export const SNOW = Array.from({ length: 70 }, () => [Math.random(), Math.random(), R(1.5, 3.5), R(0, 6)]);
