// 长安上元夜的地面和灯光。花灯在 map-changan-lamp.ts，楼阁和坊墙在 map-changan-town.ts。
import { W, H, P } from './state';
import { g, circ, rect, line } from './gfx';
import { CA, CA_CANAL, CA_PALACE, CA_POND } from './map-changan-data';
import { CA_BOX, CA_BRIDGE, CA_WARD, caSd } from './map-changan';
import { caFoot, caKoiNear, caLampLights } from './map-changan-lamp';
import { caTexOf } from './map-changan-lamp-art';
import { caCity, caPattern, caSet, caTownLights, caWalls2 } from './map-changan-town';

// 坊里的地面：在青石板上盖一层颜色
const CA_LAND = { ward: 'rgba(120,92,80,.2)', market: 'rgba(168,108,58,.26)' };

export function caGround(cx: number, cy: number) {
  const see = (x0: number, y0: number, x1: number, y1: number) => x1 > cx && x0 < cx + W && y1 > cy && y0 < cy + H;
  const fill = (c: any, x0: number, y0: number, x1: number, y1: number) => {
    const a = Math.max(x0, cx - 2),
      b = Math.max(y0, cy - 2),
      w = Math.min(x1, cx + W + 2) - a,
      h = Math.min(y1, cy + H + 2) - b;
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c;
    g.fillRect(a, b, w, h);
  };
  // 城外
  g.fillStyle = '#1b2440';
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(-cx, -cy);
  fill(caPattern('stone'), CA.x0, CA.y0, CA.x1, CA.y1);
  const p = CA_PALACE;
  fill('rgba(94,52,44,.45)', p.x0, p.y0, p.x1, p.y1);
  // 朱雀大街：莲花纹方砖，两边压一道石条，中间是御道
  const r = CA.road - 20;
  fill(caPattern('tile'), -r, CA.south, r, CA.y1);
  for (const s of [-1, 1]) {
    fill('#8a7c78', s * r - 7, CA.south, s * r + 7, CA.y1);
    fill('#4a4150', s * r - 7 + (s < 0 ? 14 : -3), CA.south, s * r + 7 + (s < 0 ? 3 : -14), CA.y1);
    fill('#9a8a7c', s * 74 - 3, CA.south, s * 74 + 3, CA.y1);
  }
  fill('rgba(236,206,164,.13)', -71, CA.south, 71, CA.y1);
  for (const o of CA_WARD)
    if (see(o.x, o.y, o.x + o.w, o.y + o.h))
      fill(o.k === 'garden' || o.k === 'open' ? caPattern('grass') : CA_LAND[o.k], o.x, o.y, o.x + o.w, o.y + o.h);
  // 坊里的十字街：浅一点，看得出路通向坊门
  for (const o of CA_WARD)
    if (o.k === 'ward' && see(o.x, o.y, o.x + o.w, o.y + o.h)) {
      const x = o.x + o.w / 2,
        y = o.y + o.h / 2;
      fill('rgba(214,190,160,.12)', o.x, y - CA.lane + 14, o.x + o.w, y + CA.lane - 14);
      if (o.w > 600) fill('rgba(214,190,160,.12)', x - CA.lane + 14, o.y, x + CA.lane - 14, o.y + o.h);
    }
  // 两座羊灯底下的团花
  for (const y of [-80, 5440])
    if (see(-250, y - 180, 250, y + 180)) {
      g.globalAlpha = 0.5;
      caSet(caTexOf('medal'), 0, y);
      g.globalAlpha = 1;
    }
  // 水渠、池子和桥
  const w = CA.hw;
  for (const c of CA_CANAL)
    if (see(c.x - 70, c.y0, c.x + 70, c.y1)) {
      fill('#8f8a88', c.x - w - 12, c.y0, c.x + w + 12, c.y1);
      fill('#b8b2a8', c.x - w - 4, c.y0, c.x + w + 4, c.y1);
      fill('#17394e', c.x - w, c.y0, c.x + w, c.y1);
      fill('#205c78', c.x - w + 9, c.y0, c.x + w - 3, c.y1);
      fill('#2a708a', c.x - w + 26, c.y0, c.x + w - 22, c.y1);
      g.fillStyle = '#6a6668';
      for (let y = Math.max(c.y0, Math.floor(cy / 44) * 44); y < Math.min(c.y1, cy + H); y += 44)
        for (const s of [-1, 1]) g.fillRect(c.x + s * (w + 6) - 6, y, 12, 2);
    }
  for (const o of CA_POND)
    for (const [k, c] of [
      [13, '#8f8a88'],
      [5, '#b8b2a8'],
      [0, '#17394e'],
      [-9, '#205c78'],
      [-34, '#2a708a'],
    ] as [number, string][])
      for (const [x, y, q] of o.c) if (see(x - q - 14, y - q - 14, x + q + 14, y + q + 14)) circ(x, y, q + k, c);
  for (const b of CA_BRIDGE)
    if (see(b.x - 80, b.y - b.w - 40, b.x + 80, b.y + b.w + 20)) caSet(caTexOf('bridge-' + b.w), b.x, b.y);
  // 坊名刻在路口的地上
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,238,208,.34)';
  g.font = "400 34px 'Ma Shan Zheng', KaiTi, serif";
  for (const o of CA_WARD) {
    const x = o.x + o.w / 2,
      y = o.y + o.h / 2 + 11;
    if (o.n && see(x - 90, y - 40, x + 90, y + 10))
      g.fillText(o.k === 'ward' || o.n === '升平' ? o.n + '坊' : o.n, x, y);
  }
  caCity();
  caFoot();
  caWalls2();
  g.restore();
}
// 画在人和妖怪上面的：水花、落地扬的灰。画布已经挪到世界坐标
export function caTop() {
  for (const f of P.ca.fx) {
    const q = f.t / f.l,
      wet = f.k === 'splash',
      n = wet ? 7 : 5;
    g.globalAlpha = 1 - q;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.1 + (0.8 * i) / (n - 1)),
        r = (18 + 26 * Math.min(1.6, f.big)) * q;
      circ(f.x + Math.cos(a) * r, f.y - Math.sin(a) * r * 0.8 + 14 * q * q, wet ? 4 : 5, wet ? '#c8f4ff' : '#cdbfa8');
    }
  }
  g.globalAlpha = 1;
}
export function caLights(add: (x: number, y: number, r: number, a: number, red?: any) => void) {
  caLampLights(add);
  caTownLights(add);
  for (const o of CA_BOX)
    if (o.k === 'stall' && Math.abs(o.x - P.x) < W / 2 + 150 && Math.abs(o.y - P.y) < H / 2 + 150)
      add(o.x, o.y + 20, 150, 0.7);
}
export const caNoLamp = (x: number, y: number, w: number) =>
  caSd(x, y) < Math.min(100, w * 0.5 + 24) || caKoiNear(x, y, w * 0.5 + 60);
// 火车和巡游队横穿时，坊墙、屋舍和水渠上铺板
export function caRow(y: number, half: number) {
  for (let x = Math.floor((P.x - W / 2) / 40) * 40; x < P.x + W / 2 + 60; x += 40)
    if (x > CA.x0 && x < CA.x1 && caSd(x + 20, y) < half) {
      rect('#8a6a44', x, y - half - 6, 40, half * 2 + 12, 2);
      line('#5c4428', 2, x, y - half - 6, x, y + half + 6);
    }
}
