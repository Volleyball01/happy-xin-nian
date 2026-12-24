// 福字、福地、倒福和《元日》诗句的绘制。
import { W, H, P, E, GEM, T, BS } from './state';
import { calm } from './dom';
import { TAU, clamp } from './util';
import { g, RED, GOLD, PAPER, circ, rect, line, poly, arc, put, sprite, texOf, stamp, fontIn } from './gfx';
import { SP } from './sprites';
import { onScreen } from './stats';
import { cpPad } from './couplet-draw';
import { FU, fuFlipped } from './fu';
import { YR } from './yuanri';

const fuChar = (size: number, c = '#ffdf8a') => {
  g.font = `700 ${size}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText('福', 0, size * 0.04);
  g.textBaseline = 'alphabetic';
};
// 方形红纸斜着贴
const fuSquare = () => {
  poly(RED, 0, -22, 22, 0, 0, 22, -22, 0);
  line(GOLD, 2, 0, -18, 18, 0, 0, 18, -18, 0, 0, -18);
  fuChar(23);
};
const fuSp = [];
const fuIcon = () => (fuSp[fontIn('福')] ??= sprite(46, 46, fuSquare, 2.5));

export function fuPaper(q) {
  const y = q.y + Math.sin(T * 4) * 4,
    p = 0.5 + 0.5 * Math.sin(T * 5);
  g.globalAlpha = 0.3 + 0.2 * p;
  circ(q.x, y, 32 + 4 * p, '#ffd873');
  g.globalAlpha = 1;
  put(fuIcon(), q.x, y, 1.1, 1, q.flip ? Math.PI : Math.sin(T * 3) * 0.08);
}
// 屏幕外的福字：边上给个箭头
export function fuEdge(sign: number) {
  for (const q of GEM) {
    if (q.k !== 'fu') continue;
    const dx = (q.x - P.x) * sign,
      dy = (q.y - P.y) * sign;
    if (Math.abs(dx) < W / 2 - 6 && Math.abs(dy) < H / 2 - 6) continue;
    const k = Math.min((W / 2 - 46 - cpPad()) / Math.abs(dx || 1), (H / 2 - 90) / Math.abs(dy || 1)),
      x = W / 2 + dx * k,
      y = H / 2 + dy * k;
    g.save();
    g.translate(x, y);
    circ(0, 0, 22, '#ffe9a8');
    g.rotate(Math.atan2(dy, dx));
    poly(RED, 24, -9, 36, 0, 24, 9);
    g.restore();
    put(fuIcon(), x, y, 0.62);
  }
}
const zoneTex = [];
const zoneArt = () => {
  const r = FU.r;
  g.globalAlpha = 0.34;
  circ(0, 0, r, '#e8453c');
  g.globalAlpha = 0.9;
  arc(GOLD, 6, 0, 0, r - 3, 0, TAU);
  arc(RED, 4, 0, 0, r - 11, 0, TAU);
  arc('#ffe9a8', 2, 0, 0, r - 17, 0, TAU);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    circ(Math.cos(a) * (r - 27), Math.sin(a) * (r - 27), 4.5, i % 2 ? GOLD : '#fff3c4');
  }
  g.globalAlpha = 0.75;
  poly(RED, 0, -66, 66, 0, 0, 66, -66, 0);
  line(GOLD, 4, 0, -57, 57, 0, 0, 57, -57, 0, 0, -57);
  fuChar(68);
  g.globalAlpha = 1;
};
// 地上的福地
export function fuGround() {
  const z = P.fu?.zone;
  if (!z) return;
  const tex = (zoneTex[fontIn('福')] ??= texOf(FU.r * 2 + 8, FU.r * 2 + 8, 1.5, zoneArt));
  const q = Math.min(1, z.t / 0.22),
    k = calm ? 1 : q < 1 ? 1.35 - 0.35 * q : 1;
  g.globalAlpha = Math.min(q, (FU.sec - z.t) * 1.2, 1);
  stamp(g, tex, z.x, z.y, k);
  g.globalAlpha = 1;
}
// 倒福时小怪头顶转圈
export function fuDizzy() {
  if (!(P.fu?.flip > 0)) return;
  let n = 0;
  for (const e of E) {
    if (e.boss || !onScreen(e)) continue;
    if (++n > 30) break;
    for (let i = 0; i < 2; i++) {
      const a = T * 7 + i * Math.PI + e.id;
      circ(e.x + Math.cos(a) * 11, e.y - e.r - 7 + Math.sin(a) * 4, 3, '#ffdf5e');
    }
  }
}

// ---------- 《元日》 ----------
function plaque(x: number, y: number, w: number, h: number) {
  rect(GOLD, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 10);
  rect(RED, x - w / 2, y - h / 2, w, h, 7);
  for (const d of [-1, 1]) {
    rect('#8a4b2a', x + d * (w / 2 + 6) - 4, y - h / 2 - 9, 8, h + 18, 3);
    circ(x + d * (w / 2 + 6), y - h / 2 - 9, 5, GOLD);
    circ(x + d * (w / 2 + 6), y + h / 2 + 9, 5, GOLD);
  }
}
const verse = (s: string, x: number, y: number, z: number, c = '#ffe9a8') => {
  g.font = `400 ${z}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
};
export function yrBanner() {
  const s = P.yr?.show;
  if (!s) return;
  const a = clamp(Math.min(s.t * 5, (s.l - s.t) * 3), 0, 1),
    pop = calm ? 1 : 1 + 0.18 * Math.max(0, 1 - s.t * 5);
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a;
  const all = s.i === 4,
    z = Math.min(all ? 34 : 32, (W - 80) / 9, H / 22),
    w = z * 9,
    h = all ? z * 6.6 : z * 2.2,
    y = all ? H * 0.29 : H * (BS.length ? 0.3 : W > H ? 0.23 : 0.215);
  g.translate(W / 2, y);
  g.scale(pop, pop);
  plaque(0, 0, w, h);
  if (all) {
    verse('《元日》　王安石', 0, -z * 2.5, z * 0.72, '#ffd873');
    YR.poem.forEach((t, i) => verse(t, 0, -z * 1.15 + i * z * 1.2, z, i % 2 ? '#fff3c4' : '#ffe08a'));
  } else {
    verse(YR.poem[s.i], 0, -z * 0.28, z);
    verse(`彩蛋《元日》 ${P.yr.lit.filter(Boolean).length} / 4，暂停能看还差什么`, 0, z * 0.68, z * 0.48, '#ffc9a8');
  }
  g.restore();
}
export const fuSign = () => (fuFlipped() ? -1 : 1);
