// 长安的小地图：整座城一直看得到，走过的坊亮起来；点一下或按 G 展开，能看坊名。
// 走过哪些记在 P.ca.lit，只管这一局，不写存档。
import { P, BS, OB, T, mode, setMode, setOpts } from './state';
import { $ } from './dom';
import { panel } from './panel';
import { pause } from './results';
import { CA, CA_CANAL, CA_COLS, CA_PALACE, CA_POND, caRowY } from './map-changan-data';
import type { CaBox } from './map-changan-data';
import { CA_BOX, CA_BRIDGE, CA_WARD } from './map-changan';

// ---------- 把城分成格子：一坊一格，连着周围半条街；朱雀大街单独一列 ----------
const CM_X = (() => {
    const L = [CA.x0];
    CA_COLS.forEach((c, i) => {
      const r = c.x + c.w,
        n = CA_COLS[i + 1];
      if (i === 4) L.push(-CA.road, CA.road);
      else L.push(n ? (r + n.x) / 2 : CA.x1);
    });
    return L;
  })(),
  CM_Y = (() => {
    const L = [CA.y0];
    for (let r = 1; r < 13; r++) L.push((caRowY(r) + CA.h + caRowY(r + 1)) / 2);
    return [...L, CA.y1];
  })(),
  CM_N = CM_X.length - 1;
const cmAt = (L: number[], v: number) => {
  let i = 0;
  while (i < L.length - 2 && v >= L[i + 1]) i++;
  return i;
};
export const cmCell = (x: number, y: number) => cmAt(CM_Y, y) * CM_N + cmAt(CM_X, x);
// 每个坊、市占哪几格。用到时才算：和 map-changan.ts 互相引用，加载时城还没搭好
let cmMemo: number[][] = null;
const cmWard = () =>
  (cmMemo ||= CA_WARD.map(w => {
    const a = cmCell(w.x + w.w / 2, w.y + 60),
      b = cmCell(w.x + w.w / 2, w.y + w.h - 60);
    return a === b ? [a] : [a, b];
  }));
export const cmNew = () => ({ on: new Uint8Array(CM_N * 13), at: -1, last: [] as number[], t: -9, n: 0 });
// 每帧由 caStep 调用：走进一格就点亮；两市占两坊，一起亮
export function cmStep() {
  const c = cmCell(P.x, P.y),
    l = P.ca.lit;
  if (c === l.at) return;
  l.at = c;
  if (l.on[c]) return;
  l.last = cmWard().find(q => q.includes(c)) || [c];
  for (const q of l.last) l.on[q] = 1;
  l.t = T;
  l.n = cmWard().filter((q, i) => l.on[q[0]] && (CA_WARD[i].k === 'ward' || CA_WARD[i].k === 'garden')).length;
}
export const CM_ALL = 108; // 史料里的坊数，检查会核对

// ---------- 画 ----------
type Pen = CanvasRenderingContext2D;
const CM_W = CA.x1 - CA.x0,
  CM_H = CA.y1 - CA.y0;
const CM_LAND = { ward: '#f1e8d3', market: '#f3c48f', garden: '#b7d6a4', open: '#b7d6a4' },
  CM_BOX: Record<CaBox['k'], string> = {
    wall: '#927a5a',
    stall: '#c45a35',
    house: '#6aa193',
    mark: '#e8891a',
    palace: '#b5564a',
  };
const cmPen = (c: HTMLCanvasElement): Pen => c.getContext('2d');
function cmSheet(w: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round((w * CM_H) / CM_W);
  return c;
}
function cmCity(q: Pen, k: number) {
  const box = (c: string, x: number, y: number, w: number, h: number) => {
    q.fillStyle = c;
    q.fillRect((x - CA.x0) * k, (y - CA.y0) * k, w * k, h * k);
  };
  box('#dccfb6', CA.x0, CA.y0, CM_W, CM_H);
  box('#cdb78f', -CA.road + 20, CA.south, CA.road * 2 - 40, CA.y1 - CA.south);
  for (const w of CA_WARD) box(CM_LAND[w.k], w.x, w.y, w.w, w.h);
  for (const c of CA_CANAL) box('#4f9bbd', c.x - CA.hw - 12, c.y0, CA.hw * 2 + 24, c.y1 - c.y0);
  q.fillStyle = '#4f9bbd';
  for (const p of CA_POND)
    for (const [x, y, r] of p.c) {
      q.beginPath();
      q.arc((x - CA.x0) * k, (y - CA.y0) * k, r * k, 0, Math.PI * 2);
      q.fill();
    }
  for (const b of CA_BRIDGE) box('#a8323a', b.x - CA.hw - 18, b.y - b.w * 0.7, CA.hw * 2 + 36, b.w * 1.4);
  for (const o of CA_BOX) {
    // 墙画粗一点，缩小了还看得见
    const t = o.k === 'wall' ? Math.max(0, 0.9 / k - Math.min(o.hx, o.hy) * 2) / 2 : 0;
    box(CM_BOX[o.k], o.x - o.hx - t, o.y - o.hy - t, (o.hx + t) * 2, (o.hy + t) * 2);
  }
}
const cmRect = (c: number, k: number): [number, number, number, number] => {
  const i = c % CM_N,
    j = (c / CM_N) | 0,
    x = Math.round((CM_X[i] - CA.x0) * k),
    y = Math.round((CM_Y[j] - CA.y0) * k);
  return [x, y, Math.round((CM_X[i + 1] - CA.x0) * k) - x, Math.round((CM_Y[j + 1] - CA.y0) * k) - y];
};
// 三张底：亮的整城、暗的整城、按走过的拼起来的那张
function cmMake(w: number) {
  const day = cmSheet(w),
    now = cmSheet(w),
    k = w / CM_W;
  cmCity(cmPen(day), k);
  return { day, now, k, has: new Uint8Array(CM_N * 13), of: null as any };
}
type Sheet = ReturnType<typeof cmMake>;
function cmFresh(s: Sheet) {
  const q = cmPen(s.now),
    l = P.ca.lit;
  if (s.of !== l) {
    // 新的一局：全城先暗下来，皇城一直看得清
    s.of = l;
    s.has.fill(0);
    q.drawImage(s.day, 0, 0);
    q.fillStyle = 'rgba(38,24,56,.56)';
    q.fillRect(0, 0, s.now.width, s.now.height);
    const p = CA_PALACE;
    q.fillStyle = '#7d3a3f';
    q.fillRect((p.x0 - CA.x0) * s.k, 0, (p.x1 - p.x0) * s.k, (p.y1 - CA.y0) * s.k);
  }
  for (let c = 0; c < s.has.length; c++)
    if (l.on[c] && !s.has[c]) {
      s.has[c] = 1;
      const [x, y, w, h] = cmRect(c, s.k);
      if (w > 0 && h > 0) q.drawImage(s.day, x, y, w, h, x, y, w, h);
    }
}
const cmDot = (q: Pen, x: number, y: number, r: number, c: string, e = '#3a0f12') => {
  q.beginPath();
  q.arc(x, y, r, 0, Math.PI * 2);
  q.fillStyle = c;
  q.fill();
  q.lineWidth = r * 0.42;
  q.strokeStyle = e;
  q.stroke();
};
// 人、Boss、摊位。z 是点的大小
function cmMarks(q: Pen, k: number, z: number) {
  const X = (x: number) => (Math.min(CA.x1, Math.max(CA.x0, x)) - CA.x0) * k,
    Y = (y: number) => (Math.min(CA.y1, Math.max(CA.y0, y)) - CA.y0) * k;
  for (const o of OB) cmDot(q, X(o.x), Y(o.y), z * 0.8, '#ffd34d');
  for (const b of BS) if (b.hp > 0) cmDot(q, X(b.x), Y(b.y), z * 1.25, '#8a3bd8', '#fff3da');
  // 主角：红箭头，尖朝着走的方向
  const a = Math.atan2(P.dy, P.dx);
  q.save();
  q.translate(X(P.x), Y(P.y));
  q.rotate(a);
  q.beginPath();
  q.moveTo(z * 2.1, 0);
  q.lineTo(-z * 1.3, z * 1.3);
  q.lineTo(-z * 0.6, 0);
  q.lineTo(-z * 1.3, -z * 1.3);
  q.closePath();
  q.fillStyle = '#e3262e';
  q.lineJoin = 'round';
  q.lineWidth = z * 0.8;
  q.strokeStyle = '#fff8e8';
  q.stroke();
  q.fill();
  q.restore();
}
let cmSmall: Sheet = null,
  cmBig: Sheet = null,
  cmNext = 0,
  cmTxt = '';
// 由 hud() 调用。一秒画八次就够
export function cmHud() {
  const now = performance.now();
  if (now < cmNext && now > cmNext - 1000) return;
  cmNext = now + 125;
  const c = $('camapc');
  cmSmall ||= cmMake(360);
  if (c.width !== cmSmall.now.width) {
    c.width = cmSmall.now.width;
    c.height = cmSmall.now.height;
  }
  cmFresh(cmSmall);
  const q = cmPen(c),
    l = P.ca.lit,
    f = 1 - (T - l.t) / 1.1;
  q.drawImage(cmSmall.now, 0, 0);
  if (f > 0 && f <= 1) {
    q.fillStyle = `rgba(255,236,150,${0.75 * f})`;
    for (const o of l.last) q.fillRect(...cmRect(o, cmSmall.k));
  }
  cmMarks(q, cmSmall.k, 7);
  const s = `${l.n} / ${CM_ALL} 坊`;
  if (s !== cmTxt) $('camapn').textContent = cmTxt = s;
}
// 展开：整张城图，写上坊名。游戏暂停
export function cmOpen() {
  if (mode !== 'play' || P.winT > 0) return;
  setMode('pause');
  setOpts([]);
  const l = P.ca.lit;
  panel('长安城', `逛过 ${l.n} / ${CM_ALL} 坊，走过的地方会亮`, {
    html: '<canvas id="cabig" class="cabig" aria-label="长安全图"></canvas>',
    acts: [['继续', pause]],
    back: pause,
  });
  const c = $('cabig');
  if (!c?.getContext) return;
  cmBig ||= cmMake(1500);
  cmFresh(cmBig);
  c.width = cmBig.now.width;
  c.height = cmBig.now.height;
  const q = cmPen(c),
    k = cmBig.k;
  q.drawImage(cmBig.now, 0, 0);
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.lineJoin = 'round';
  // 大字用毛笔，坊名这样的小字用黑体，缩小了也认得出
  const tag = (s: string, x: number, y: number, z: number, on: boolean, col = '#3a2012') => {
    q.font =
      z > 45 ? `400 ${z}px 'Ma Shan Zheng', KaiTi, serif` : `700 ${z}px system-ui, 'Microsoft YaHei', sans-serif`;
    q.lineWidth = z * 0.26;
    q.strokeStyle = on ? '#fff6e0' : 'rgba(30,16,44,.8)';
    q.fillStyle = on ? col : 'rgba(255,244,222,.86)';
    q.strokeText(s, (x - CA.x0) * k, (y - CA.y0) * k);
    q.fillText(s, (x - CA.x0) * k, (y - CA.y0) * k);
  };
  CA_WARD.forEach((w, i) => {
    if (w.n)
      tag(w.n, w.x + w.w / 2, w.y + w.h / 2, w.k === 'market' ? 60 : w.w < 420 ? 31 : 36, !!l.on[cmWard()[i][0]]);
  });
  tag('皇城', 0, -1500, 96, false);
  [...'朱雀大街'].forEach((s, i) => tag(s, 0, 1500 + i * 420, 54, !!l.on[cmCell(0, 1500 + i * 420)], '#8a4a18'));
  for (const o of CA_BOX)
    if (o.k === 'mark')
      tag(o.n, o.x, o.y + (o.y > 0 && o.y < 4000 ? -150 : 235), 32, !!l.on[cmCell(o.x, o.y)], '#c0390f');
  cmMarks(q, k, 13);
}
