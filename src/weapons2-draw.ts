// 糖葫芦串、引线、电网和鞭炮串的贴图与绘制
import { W, H, P, E, B, T } from './state';
import { TAU } from './util';
import { g, RED, GOLD, circ, rect, poly, line, arc, sprite, put } from './gfx';
import { SP } from './sprites';
import { qualNow } from './quality-ui';

const haw = (x, y, r) => {
  circ(x, y, r, '#d5202b');
  arc('#ff8f7a', 1.6, x, y, r - 2.6, 3.4, 4.6);
  circ(x - r * 0.35, y - r * 0.38, r * 0.18, '#fff');
};
// 一小挂鞭炮：红筒金箍，拴在一根绳上
const bangs = (n: number, gap: number) => {
  line('#3a1416', 1.6, 0, -n * gap * 0.5 - 5, 0, n * gap * 0.5);
  for (let i = 0; i < n; i++)
    for (const d of [-1, 1]) {
      const y = (i - (n - 1) / 2) * gap;
      g.save();
      g.translate(d * 4.5, y);
      g.rotate(d * -0.7);
      rect(RED, -2.8, -5, 5.6, 11, 1.5);
      rect(GOLD, -2.8, -5, 5.6, 2.2, 1);
      g.restore();
    }
  poly(GOLD, -5, -n * gap * 0.5 - 6, 0, -n * gap * 0.5 - 11, 5, -n * gap * 0.5 - 6, 0, -n * gap * 0.5 - 2);
};
Object.assign(SP, {
  skewer: sprite(
    34,
    44,
    () => {
      line('#c99a5b', 3, -9, 20, 9, -20);
      haw(-4, 9, 6.5);
      haw(1, -1, 7);
      haw(6, -11, 6);
    },
    2,
  ),
  haw: sprite(18, 18, () => haw(0, 0, 7), 1.5),
  fuse: sprite(
    38,
    38,
    () => {
      line('#3a1416', 2.5, -15, 14, -6, 8, -10, -1, 2, -6, 12, -12);
      for (const [x, y] of [
        [-6, 8],
        [-9, -1],
        [2, -6],
      ]) {
        rect(RED, x - 3, y - 6, 7, 13, 2);
        rect(GOLD, x - 3, y - 6, 7, 2.5, 1);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        line(GOLD, 2, 12, -12, 12 + Math.cos(a) * 7, -12 + Math.sin(a) * 7);
      }
    },
    2,
  ),
  monkey: sprite(
    24,
    42,
    () => {
      line('#7a5a3a', 2.4, 0, 8, 0, 20);
      rect(RED, -6, -6, 12, 16, 3);
      rect(GOLD, -6, 1, 12, 3.5);
      // 猴脸
      circ(-7, -11, 3.5, '#8a4b2a');
      circ(7, -11, 3.5, '#8a4b2a');
      circ(0, -11, 7.5, '#8a4b2a');
      circ(-2.4, -11, 3.2, '#ffd9a8');
      circ(2.4, -11, 3.2, '#ffd9a8');
      circ(0, -8, 3.6, '#ffd9a8');
      circ(-2.4, -11.5, 1.3, '#3a1416');
      circ(2.4, -11.5, 1.3, '#3a1416');
      poly(GOLD, -4, -18, 0, -22, 4, -18);
    },
    2,
  ),
  fcstr: sprite(22, 52, () => bangs(4, 8.5), 1.5),
  fctag: sprite(16, 26, () => bangs(2, 7), 1.5),
});

const seen = (x, y, m = 80) => Math.abs(x - P.x) < W / 2 + m && Math.abs(y - P.y) < H / 2 + m;
// 画在妖怪脚下：引线和院里挂着的鞭炮串
export function w2Ground() {
  for (const O of [P, P.clone]) {
    const f = O?.fuse;
    if (!f?.p.length || !(P.evo.cracker === 2)) continue;
    const pts = (f.from ? [f.from, ...f.p] : f.p).flat();
    line('#3a1416', 3.5, ...pts);
    line(f.lit ? '#ffd75e' : '#c9252d', 1.8, ...pts);
    if (qualNow() < 1) for (let i = 0; i < f.p.length; i += 3) rect(RED, f.p[i][0] - 3, f.p[i][1] - 5, 6, 10, 2);
    const [x, y] = f.p[0];
    if (f.lit) {
      circ(x, y, 7 + Math.sin(T * 40) * 2, '#ffd75e');
      circ(x, y, 3.5, '#fff');
    }
  }
  if (P.fcs)
    for (const s of P.fcs)
      if (seen(s.x, s.y)) {
        const k = s.lit ? Math.max(0.35, 1 - s.n * 0.14) : 1;
        put(SP.fcstr, s.x, s.y, k, 1, s.a + Math.PI / 2 + (s.lit ? Math.sin(T * 50) * 0.15 : 0));
        if (s.lit) circ(s.x, s.y - 18 * k, 5, '#ffd75e');
      }
}
// 画在妖怪身上面：竹签、挂串的记号和电网
export function w2Top() {
  for (const e of E)
    if (e.fc && seen(e.x, e.y)) put(SP.fctag, e.x + e.r * 0.7, e.y + 4, 1, 1, Math.sin(T * 6 + e.id) * 0.2);
  for (const b of B)
    if (b.k === 'skewer') {
      const c = Math.cos(b.rot),
        s = Math.sin(b.rot),
        len = 62 + (b.list.length ? Math.min(180, b.list.length * 22) : 0);
      line('#3a1416', b.ev ? 7 : 5.5, b.x + c * 26, b.y + s * 26, b.x - c * len, b.y - s * len);
      line('#e3b877', b.ev ? 4 : 3, b.x + c * 26, b.y + s * 26, b.x - c * len, b.y - s * len);
      for (let i = 0; i < 3; i++) put(SP.haw, b.x + c * (14 - i * 13), b.y + s * (14 - i * 13), b.ev ? 1.25 : 1);
    }
  if (P.nets)
    for (const n of P.nets) {
      const a = Math.min(1, (n.l - n.t) * 3);
      g.globalAlpha = a;
      const pts = [];
      for (let i = 1; i < n.p.length; i++) {
        const [x0, y0] = n.p[i - 1],
          [x1, y1] = n.p[i],
          dx = x1 - x0,
          dy = y1 - y0,
          m = Math.hypot(dx, dy) || 1;
        if (m > 420) continue;
        pts.length = 0;
        const k = qualNow() < 1 ? 5 : 1;
        for (let j = 0; j <= k; j++) {
          const o = j && j < k ? Math.sin(j * 37 + i * 11 + ((T * 14) | 0) * 5) * 9 : 0;
          pts.push(x0 + (dx * j) / k - (dy / m) * o, y0 + (dy * j) / k + (dx / m) * o);
        }
        line('#f0b429', 4.5, ...pts);
        line('#fffbe0', 1.8, ...pts);
      }
      for (const [x, y] of n.p) circ(x, y, 5, '#fff2a8');
      g.globalAlpha = 1;
    }
}
