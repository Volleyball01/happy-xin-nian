// 长安上元夜的楼阁、坊门、坊墙和宫城：哪一座用哪张画、画在哪一层。画法在 map-changan-town-art.ts。
// 坊墙画在地面层，跟着夜色变暗；平房和坊门画在夜色上面、人和妖怪下面，不会挡住谁；
// 二层的楼、铺子和地标跟人一起按前后排，挡住人或妖怪就变透明（见 map-changan-lamp.ts）。
import { W, H, P } from './state';
import { g } from './gfx';
import { hash } from './util';
import { CA, CA_PALACE } from './map-changan-data';
import type { CaBox } from './map-changan-data';
import { CA_BOX, CA_GATE } from './map-changan';
import { caTexOf } from './map-changan-lamp-art';
import type { CaTex } from './map-changan-lamp-art';
import { CA_HW, caHouseName } from './map-changan-town-art';

// n：画的名字；front：站脚的那条线；k：左右拉宽多少，正好盖住占的地
export type CaBuilt = { n: string; x: number; front: number; k: number };
let caMade: { low: CaBuilt[]; tall: CaBuilt[]; wall: CaBox[]; palace: CaBuilt[] } | null = null;
export function caTown() {
  if (caMade) return caMade;
  const low: CaBuilt[] = [],
    tall: CaBuilt[] = [],
    palace: CaBuilt[] = [],
    wall = CA_BOX.filter(o => o.k === 'wall').sort((a, b) => a.y + a.hy - b.y - b.hy),
    flat = wall.filter(o => o.hx > o.hy);
  for (const o of CA_BOX) {
    const front = o.y + o.hy,
      q = hash(Math.round(o.x), Math.round(o.y));
    if (o.k === 'stall') tall.push({ n: 'stall-' + Math.floor(q * 4), x: o.x, front, k: 1 });
    if (o.k !== 'house') continue;
    const w = o.hx * 2,
      two = q < 0.34,
      n = caHouseName(w, two ? 2 : 1, Math.floor(q * 97) % 3),
      // 紧贴南墙的往上让一点，露出墙头
      lean = flat.some(v => Math.abs(v.y - v.hy - front) < 3 && Math.abs(v.x - o.x) < v.hx + o.hx);
    (two ? tall : low).push({ n, x: o.x, front: front - (lean ? 11 : 0), k: w / CA_HW[+n[6]] });
  }
  for (const [x, y] of CA_GATE) low.push({ n: 'post', x, front: y, k: 1 });
  low.sort((a, b) => a.front - b.front);
  // 宫城里一排排殿宇，只看得到靠边的几排
  const p = CA_PALACE;
  for (let y = p.y1 - 150, r = 0; y > p.y0 + 60; y -= 250, r++)
    for (let i = -4; i <= 4; i++) {
      const x = i * 298;
      if (r === 0 && i === 0) continue; // 朱雀门后面空着
      palace.push({ n: i % 2 ? 'hall-1' : 'hall-0', x, front: y - (i % 2 ? 0 : 24), k: 1 });
    }
  palace.sort((a, b) => a.front - b.front);
  return (caMade = { low, tall, wall, palace });
}
const caIn = (x: number, y: number, a: number, b: number) =>
  Math.abs(x - P.x) < W / 2 + a && Math.abs(y - P.y) < H / 2 + b;
export const caSet = (t: CaTex, x: number, y: number, k = 1) => g.drawImage(t.c, x - t.ax * k, y - t.ay, t.w * k, t.h);
// 把一段能接上的图沿着横的或竖的铺过去
function caRun(t: CaTex, x: number, y: number, len: number, down = false, wide = 0) {
  const z = t.c.width / t.w,
    step = down ? t.h : t.w,
    from = Math.max(0, Math.floor(((down ? P.y - H / 2 - y : P.x - W / 2 - x) - 10) / step)) * step,
    to = Math.min(len, down ? P.y + H / 2 - y + 10 : P.x + W / 2 - x + 10);
  for (let a = from; a < to; a += step) {
    const l = Math.min(step, len - a);
    if (down) g.drawImage(t.c, 0, 0, t.c.width, l * z, x, y + a, wide || t.w, l);
    else g.drawImage(t.c, 0, 0, l * z, t.c.height, x + a, y, l, t.h);
  }
}
const caPats = new Map<string, any>();
export function caPattern(n: string) {
  let p = caPats.get(n);
  if (!p) {
    const t = caTexOf(n);
    p = g.createPattern(t.c, 'repeat');
    if (typeof DOMMatrix !== 'undefined') p?.setTransform?.(new DOMMatrix().scale(t.w / t.c.width));
    caPats.set(n, p);
  }
  return p;
}

// ---------- 地面层：城墙、屋影、坊墙 ----------
export function caWalls2() {
  const T = caTown();
  g.fillStyle = 'rgba(12,10,26,.4)';
  for (const o of T.low)
    if (o.n !== 'post' && caIn(o.x, o.front, 160, 120))
      g.fillRect(o.x - (o.k * CA_HW[+o.n[6]]) / 2, o.front - 6, o.k * CA_HW[+o.n[6]], 13);
  const h = caTexOf('cap-teal'),
    v = caTexOf('capv-teal'),
    up = 12; // 墙头画高多少
  for (const o of T.wall) {
    if (!caIn(o.x, o.y, o.hx + 20, o.hy + 40)) continue;
    const x = o.x - o.hx,
      y = o.y - o.hy,
      w = o.hx * 2,
      d = o.hy * 2;
    if (w > d) {
      g.fillStyle = 'rgba(12,10,26,.35)';
      g.fillRect(x, y + d, w, 7);
      g.fillStyle = '#a08a72';
      g.fillRect(x, y + d - up - 4, w, up + 4);
      g.fillStyle = '#6d5a50';
      g.fillRect(x, y + d - 3, w, 3);
      caRun(h, x, y - up, w);
    } else {
      g.fillStyle = '#a08a72';
      g.fillRect(x, y + d - up - 4, w, up + 4);
      g.fillStyle = '#6d5a50';
      g.fillRect(x, y + d - 3, w, 3);
      caRun(v, x - 4, y - up, d - 2, true);
    }
  }
}
// 外郭城墙：北面看得到墙身，东西两面看得到墙顶，南面只看得到墙头
export function caCity() {
  const t = caTexOf('city'),
    top = 64,
    x = CA.x0 - top,
    w = CA.x1 - CA.x0 + top * 2;
  g.fillStyle = '#5d5250';
  for (const u of [x, CA.x1]) {
    if (!caIn(u + top / 2, P.y, top, 1)) continue;
    g.fillStyle = '#6b5e59';
    g.fillRect(u, CA.y0 - 60, top, CA.y1 - CA.y0 + 60);
    g.fillStyle = '#857468';
    for (let y = Math.max(CA.y0, Math.floor((P.y - H / 2) / 36) * 36); y < Math.min(CA.y1, P.y + H / 2 + 36); y += 36)
      for (const e of [0, top - 10]) g.fillRect(u + e, y, 10, 22);
  }
  if (P.y - H / 2 < CA.y0 + 10) caRun(t, x, CA.y0 - t.h, w);
  if (P.y + H / 2 > CA.y1 - 10) caRun(t, x, CA.y1 - 6, w);
}

// ---------- 夜色上面、人和妖怪下面 ----------
export function caLow(cx: number, cy: number) {
  const T = caTown(),
    p = CA_PALACE;
  g.save();
  g.translate(-cx, -cy);
  if (caIn(0, (p.y0 + p.y1) / 2, 1500, (p.y1 - p.y0) / 2 + 120)) {
    for (const o of T.palace) if (caIn(o.x, o.front - 80, 250, 170)) caSet(caTexOf(o.n), o.x, o.front);
    // 宫墙：东西两道只看得到墙头，南面看得到红墙
    const v = caTexOf('gongv'),
      s = caTexOf('gong');
    for (const x of [p.x0, p.x1 - v.w]) if (caIn(x, P.y, 60, 1)) caRun(v, x, p.y0, p.y1 - p.y0 - 60, true);
    if (caIn(P.x, p.y1, 1, 120)) {
      caRun(s, p.x0, p.y1 - s.h, p.x1 - p.x0);
      caSet(caTexOf('朱雀门'), 0, p.y1 - 4);
    }
  }
  for (const o of T.low) if (caIn(o.x, o.front - 50, 160, 90)) caSet(caTexOf(o.n), o.x, o.front, o.k);
  g.restore();
}
export function caTownLights(add: (x: number, y: number, r: number, a: number, red?: any) => void) {
  const T = caTown();
  for (const L of [T.low, T.tall])
    for (const o of L)
      if (o.n !== 'post' && o.n[0] === 'h' && caIn(o.x, o.front, 170, 170)) add(o.x, o.front + 12, 165, 0.55);
  const y = CA_PALACE.y1;
  if (caIn(P.x, y, 1, 240)) for (let x = -1320; x <= 1320; x += 240) if (caIn(x, y, 200, 240)) add(x, y + 10, 190, 0.6);
}
