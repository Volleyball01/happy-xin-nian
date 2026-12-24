// 门框的绘制：朱红立柱贴着这副对联，门楣是横批（没有就贴“福”），上面翘檐小屋顶。
// 整座门按当前这副联画一次缓存成贴图，之后每帧只贴图。
import { P, T } from './state';
import { calm } from './dom';
import { TAU, hash, clamp } from './util';
import { g, RED, GOLD, circ, ell, rect, line, poly, arc, texOf, stamp, fontIn } from './gfx';
import { roof } from './garden';
import { CP_B, CP_L, CP_U } from './couplet';
import { DOOR, SEAL } from './door';
import { nianBosses } from './nianfight';
import { nfLabel } from './nianfight-draw';

const WOOD = '#8f1d1a',
  WOOD_D = '#64130f';
const doorText = (s: string, x: number, y: number, size: number, c = '#ffe08a') => {
  g.font = `700 ${size}px "Ma Shan Zheng",KaiTi,STKaiti,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.strokeStyle = '#6b0d13';
  g.strokeText(s, x, y);
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
};
// 宫灯：鼓肚子、金盖、流苏
const gongDeng = (x: number, y: number) => {
  line('#6b4a1e', 1.5, x, y - 17, x, y - 9);
  ell(x, y, 13, 11, '#e8362c');
  for (const k of [-6, 0, 6]) line('#ff8a5c', 1.2, x + k * 0.6, y - 10, x + k, y, x + k * 0.6, y + 10);
  rect(GOLD, x - 7, y - 13, 14, 4, 2);
  rect(GOLD, x - 7, y + 9, 14, 4, 2);
  line('#ffd873', 2, x, y + 13, x, y + 23);
  line('#e8362c', 3, x, y + 19, x, y + 26);
};
// 原点在贴图正中，门槛在 y = 100。u 和 l 为空时立柱上是空白的联位
function doorArt(u: string, l: string, b: string) {
  ell(0, 101, 128, 11, '#0f4a4488');
  // 门楣和屋顶
  rect(WOOD_D, -124, -84, 248, 38, 3);
  rect('#2f6b68', -124, -91, 248, 9);
  for (let i = -5; i <= 5; i++) poly(GOLD, i * 21 - 5, -91, i * 21 + 5, -91, i * 21 + 3, -83, i * 21 - 3, -83);
  roof(282, -90, 34, 172, 17);
  // 两根立柱
  for (const d of [-1, 1]) {
    rect(WOOD_D, d * 100 - 23, -48, 46, 146, 3);
    rect(u || l ? '#d8342c' : WOOD, d * 100 - 18, -44, 36, 138, 2);
    line(GOLD, 1.6, d * 100 - 18, -44, d * 100 + 18, -44, d * 100 + 18, 94, d * 100 - 18, 94, d * 100 - 18, -44);
    // 抱鼓石
    rect('#5f7c78', d * 100 - 27, 90, 54, 11, 2);
    circ(d * 127, 87, 11, '#86a09a');
    arc('#5f7c78', 2, d * 127, 87, 6, 0, TAU);
  }
  // 门槛
  rect(WOOD, -77, 92, 154, 8, 2);
  line(GOLD, 1.5, -77, 93, 77, 93);
  // 传统挂法：上联在右，下联在左
  const strip = (s: string, x: number) => {
    if (!s) {
      g.setLineDash([5, 5]);
      line('#ffd873', 2, x - 12, -37, x + 12, -37, x + 12, 87, x - 12, 87, x - 12, -37);
      g.setLineDash([]);
      return;
    }
    for (let i = 0; i < 24; i++) circ(x - 15 + 30 * hash(i, x), -40 + 130 * hash(x, i + 3), 1, '#ffd87399');
    [...s].forEach((c, i) => doorText(c, x, -34.5 + i * 19.7, 21));
  };
  strip(u, 100);
  strip(l, -100);
  // 横批从右往左读
  if (b) {
    rect(RED, -64, -81, 128, 32, 3);
    line(GOLD, 1.6, -64, -81, 64, -81, 64, -49, -64, -49, -64, -81);
    doorText([...b].reverse().join(' '), 0, -64, 24);
  } else if (u) {
    poly(RED, 0, -86, 24, -65, 0, -44, -24, -65);
    line(GOLD, 1.6, 0, -82, 20, -65, 0, -48, -20, -65, 0, -82);
    doorText('福', 0, -64, 25);
  }
  for (const d of [-1, 1]) gongDeng(d * 68, -27);
}
const doorTex: Record<string, ReturnType<typeof texOf>> = {};
function doorFor(full: boolean) {
  const c = P.cp,
    u = full ? CP_U[c.u]?.s || '' : '',
    l = full ? CP_L[c.l]?.s || '' : '',
    b = full ? CP_B[c.b]?.s || '' : '',
    k = [u, l, b, fontIn(u + l + b + '福')].join('|');
  // 只留最近几款，练功房里换来换去也不占内存
  const ks = Object.keys(doorTex);
  if (!doorTex[k] && ks.length >= 6) delete doorTex[ks[0]];
  return (doorTex[k] ??= texOf(300, 260, 2, () => doorArt(u, l, b)));
}
// 门槛对准 (x, y)
const put3 = (t, x: number, y: number, k = 1) => stamp(g, t, x, y - 100 * k, k);

// 地上的金光：挡得住的范围
export function doorGround() {
  const o = P.door?.on;
  if (!o || o.t < DOOR.land) return;
  const a = Math.min(1, (DOOR.sec - o.t) * 2);
  g.globalAlpha = 0.22 * a;
  ell(o.x, o.y - DOOR.up, DOOR.rx, DOOR.ry, '#ffd35e');
  g.globalAlpha = 0.85 * a;
  g.strokeStyle = '#ffe9a8';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(o.x, o.y - DOOR.up, DOOR.rx, DOOR.ry, 0, 0, TAU);
  g.stroke();
  g.globalAlpha = 1;
}
// 和妖怪一起按前后顺序画
export function doorItems(): any[] {
  const d = P.door,
    a = [];
  if (d?.on) a.push({ y: d.on.y, gate: d.on });
  if (d?.seal) a.push({ y: d.seal.y, seal: d.seal });
  return a;
}
// 主角走到立柱后面时门变淡
const hidden = (x: number, y: number) => P.y < y - 6 && P.y > y - 230 && Math.abs(P.x - x) < 135;
export function doorDraw(o) {
  const q = clamp(o.t / DOOR.land, 0, 1),
    lift = calm ? 0 : (1 - q) * (1 - q) * 130,
    k = 1 + (calm ? 0 : (1 - q) * 0.14),
    a = Math.min(q * 1.6, (DOOR.sec - o.t) * 4, 1);
  if (a <= 0) return;
  // 门洞里一层金光
  g.globalAlpha = a * (0.16 + (calm ? 0 : 0.05 * Math.sin(T * 6)));
  rect('#ffd35e', o.x - 77, o.y - 146 - lift, 154, 140, 4);
  g.globalAlpha = a * (hidden(o.x, o.y) ? 0.55 : 1);
  put3(doorFor(true), o.x, o.y - lift, k);
  g.globalAlpha = 1;
}
const SEAL_K = 0.66;
export function sealDraw(s) {
  const fire = s.st === 'fire',
    pop = fire ? 1 : clamp(s.t / 0.3, 0, 1),
    a = fire ? clamp((SEAL.sec + 0.3 - s.t) * 3, 0, 1) : pop,
    beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(T * 5);
  if (!fire) {
    g.globalAlpha = 0.24 + 0.14 * beat;
    ell(s.x, s.y + 2, SEAL.touch * pop, SEAL.touch * 0.6 * pop, '#ffd35e');
    g.globalAlpha = 0.95;
    g.strokeStyle = '#ffe9a8';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(s.x, s.y + 2, SEAL.touch * pop, SEAL.touch * 0.6 * pop, 0, 0, TAU);
    g.stroke();
  }
  g.globalAlpha = a * (hidden(s.x, s.y) ? 0.55 : 1);
  // 贴上那一下胀一胀
  put3(doorFor(fire), s.x, s.y, SEAL_K * (fire && !calm ? 1 + 0.22 * Math.max(0, 1 - s.t / 0.25) : 0.6 + 0.4 * pop));
  g.globalAlpha = 1;
  if (!fire) nfLabel(s.x, s.y - 190 * SEAL_K - 14, '贴春联', s.t, false);
}
// 画在妖怪上面：定住年兽的金光
export function sealTop() {
  const s = P.door?.seal;
  if (!s || s.st !== 'fire') return;
  const a = clamp(Math.min(s.t * 6, (SEAL.sec - s.t) * 3), 0, 1);
  if (a <= 0) return;
  for (const b of nianBosses()) {
    if (!(b.stun > 0)) continue;
    const r = b.r + 34,
      turn = calm ? 0 : s.t * 0.9;
    g.globalAlpha = a * 0.22;
    circ(b.x, b.y, r, '#ffe08a');
    g.globalAlpha = a * 0.9;
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU + turn,
        c = Math.cos(q),
        n = Math.sin(q);
      line(
        '#ffd23e',
        5,
        b.x + c * r,
        b.y + n * r,
        b.x + c * (r + (i % 2 ? 18 : 34)),
        b.y + n * (r + (i % 2 ? 18 : 34)),
      );
    }
    arc(GOLD, 6, b.x, b.y, r, 0, TAU);
    arc('#fff3c4', 2.5, b.x, b.y, r - 8, 0, TAU);
    // 从门框连过去的一道光
    g.globalAlpha = a * 0.6;
    line('#ffe9a8', 7, s.x, s.y - 60, b.x, b.y);
    line('#fff', 2, s.x, s.y - 60, b.x, b.y);
  }
  g.globalAlpha = 1;
}
