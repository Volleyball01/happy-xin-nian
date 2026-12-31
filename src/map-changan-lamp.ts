// 长安上元夜的花灯：摆在哪、怎么动、什么时候变透明。画法在 map-changan-lamp-art.ts，位置在 map-changan-data.ts。
// 高的灯和人、妖怪一起按前后排着画，后面有人、妖怪或红圈就变透明；浮在水上的画在最底下，不挡打架。
import { W, H, P, E, HZ, T } from './state';
import { g } from './gfx';
import { calm } from './dom';
import { clamp, hash } from './util';
import { qualNow } from './quality-ui';
import { pcBusy, pcOnPaper } from './papercut';
import { CA_CANAL, CA_KOI, CA_POND, CA_REST, CA_SHOW } from './map-changan-data';
import { CA_BOX, CA_BRIDGE, caKoiAt } from './map-changan';
import { caSet, caTown } from './map-changan-town';
import { CA_ART, CA_INK, caHas, caIsLamp, caTexOf } from './map-changan-lamp-art';
import type { CaTex } from './map-changan-lamp-art';

const caStamp = (t: CaTex, x: number, y: number, k = 1) =>
  g.drawImage(t.c, x - t.ax * k, y - t.ay * k, t.w * k, t.h * k);
function caTurn(t: CaTex, x: number, y: number, rot: number, k = 1, fy = 1, fx = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k * fx, k * fy);
  g.drawImage(t.c, -t.ax, -t.ay, t.w, t.h);
  g.restore();
}
const caSee = (x: number, y: number, m: number) => Math.abs(x - P.x) < W / 2 + m && Math.abs(y - P.y) < H / 2 + m;

// 开局后一帧画好一张，走到跟前时不卡
let caWarmAt = 0;
export function caWarm() {
  while (caWarmAt < CA_ART.length && caHas(CA_ART[caWarmAt])) caWarmAt++;
  if (caWarmAt < CA_ART.length) caTexOf(CA_ART[caWarmAt++]);
}

// ---------- 有高度的 ----------
type CaShow = { mapo: 1; n: string; x: number; y: number; front: number; k: number; a: number };
let caShows: CaShow[] | null = null;
// 花灯、塔、亭、二层的楼和铺子。y 比站脚的线高 27：别人按身子的中心排，脚底在下面 27
export const caShowList = () =>
  (caShows ||= [
    ...CA_BOX.filter(o => o.k === 'mark').map(o => ({ n: o.n, x: o.x, front: o.y + o.hy, k: 1 })),
    ...caTown().tall,
  ].map(o => ({ ...o, mapo: 1 as const, y: o.front - 27, a: 1 })));
const caKois = CA_KOI.map(([x, y, koi, f], i) => ({ mapo: 1, i, koi, x, y: y - 27, f, a: 1 }));
let caFadeAt = 0;
// 后面有要看清的东西，就变透明
function caHide(o: CaShow, t: CaTex): number {
  const back = (x: number, y: number, r: number) =>
    y < o.y && y + r > o.front - t.h + 20 && Math.abs(x - o.x) < t.w * o.k * 0.42 + r * 0.6;
  if (back(P.x, P.y, 24)) return 0.3;
  for (const z of HZ) if (back(z.x, z.y, z.r)) return 0.35;
  for (const e of E) if (back(e.x, e.y, e.r)) return 0.45;
  return 1;
}
export function caLampList(): any[] {
  const L: any[] = [],
    dt = clamp(T - caFadeAt, 0, 0.1),
    cut = pcBusy();
  caFadeAt = T;
  for (const o of caShowList()) {
    if (!caSee(o.x, o.front, 480)) continue;
    const t = caTexOf(o.n);
    if (!caSee(o.x, o.front - t.h / 2, Math.max(t.w * o.k, t.h) / 2)) continue;
    // 剪窗花时红纸铺在上面，压着的先不画
    if (
      cut &&
      [-0.5, 0, 0.5].some(q => [0, 0.5, 1].some(v => pcOnPaper({ x: o.x + q * t.w * o.k, y: o.front - v * t.h })))
    )
      continue;
    const to = caHide(o, t);
    o.a += clamp(to - o.a, -dt * 5, dt * 2.5);
    L.push(o);
  }
  caKois.forEach(o => {
    if (!caSee(o.x, o.y - 73, 160) || (cut && pcOnPaper({ x: o.x, y: o.y + 27 }))) return;
    // 鱼身子后面有妖怪也变透明；鱼飘在半空，只看它盖住的那一块
    const [x, y] = [o.x - o.f * 24, o.y - 145],
      on = (e: any) => Math.abs(e.x - x) < 74 + e.r * 0.5 && Math.abs(e.y - y) < 40 + e.r * 0.6;
    const to = on({ x: P.x, y: P.y, r: 24 }) ? 0.3 : E.some(on) ? 0.45 : 1;
    o.a += clamp(to - o.a, -dt * 5, dt * 2.5);
    L.push(o);
  });
  return L;
}
export function caLampPut(o: any) {
  if (o.koi) {
    const y = o.y + 27,
      still = calm || qualNow() >= 2,
      w = still ? 0 : Math.sin(T * 1.1 + o.x * 0.7);
    caStamp(caTexOf('pole'), o.x, y);
    // 鱼挑在杆头，风一吹就摆
    g.globalAlpha = o.a;
    caTurn(
      caTexOf((P.ca.koi[o.i].rest > 0 ? 'koi-off-' : 'koi-') + o.koi),
      o.x,
      y - 172 + w * 3,
      (-0.1 + w * 0.08) * o.f,
      1,
      still ? 1 : 1 + 0.05 * Math.sin(T * 2.3 + o.x),
      o.f,
    );
    g.globalAlpha = 1;
    return;
  }
  g.globalAlpha = o.a;
  caSet(caTexOf(o.n), o.x, o.front, o.k);
  g.globalAlpha = 1;
}

// ---------- 浮在水上的：莲花灯，还有一条跟一条的鱼灯 ----------
// 从桥底下过：离桥越近越淡
function caUnder(x: number, y: number): number {
  let a = 1;
  for (const b of CA_BRIDGE) if (b.x === x) a = Math.min(a, (Math.abs(y - b.y) - b.w - 6) / 26);
  return a;
}
const CA_FLOW = 13, // 莲花灯漂得多快
  CA_SWIM = 34, // 鱼灯游得多快
  CA_TEAM = 1500; // 每隔多远一队鱼灯
export function caAfloat(cx: number, cy: number) {
  const still = calm || qualNow() >= 2,
    t = still ? 0 : T,
    glow = caTexOf('glow');
  g.save();
  g.translate(-cx, -cy);
  const lotus = (x: number, y: number, k: string, s: number, a: number) => {
    g.globalAlpha = 0.75 * a;
    caStamp(glow, x, y, 0.62 * s);
    g.globalAlpha = a;
    caStamp(caTexOf('lotus-' + k), x, y + Math.sin(t * 1.3 + x + y * 0.02) * 1.5, s);
  };
  // 掉了血，能歇脚的金鱼灯底下亮一圈
  if (P.hp < P.mhp) {
    const at = caKoiAt();
    CA_KOI.forEach(([x, y], i) => {
      if (P.ca.koi[i].rest > 0 || !caSee(x, y, 60)) return;
      const on = i === at,
        left = 1 - P.ca.koi[i].n / CA_REST.sips;
      g.globalAlpha = on ? 0.95 : 0.4 + (still ? 0 : 0.12 * Math.sin(T * 2.4 + x));
      g.strokeStyle = on ? '#b8f5a8' : '#ffe09a';
      g.lineWidth = on ? 4 : 2.5;
      g.beginPath();
      g.ellipse(x, y, CA_REST.r, CA_REST.r * CA_REST.flat, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      g.stroke();
      if (on) {
        g.globalAlpha = 0.14;
        g.fillStyle = '#c8ffb4';
        g.fill();
      }
    });
  }
  for (const c of CA_CANAL) {
    if (Math.abs(c.x - P.x) > W / 2 + 110) continue;
    const y0 = Math.max(c.y0 + 20, cy - 60),
      y1 = Math.min(c.y1 - 20, cy + H + 60),
      end = (y: number) => Math.min((y - c.y0 - 14) / 40, (c.y1 - 14 - y) / 40);
    // 水光
    g.strokeStyle = '#bfe4ee';
    g.lineWidth = 1.4;
    g.globalAlpha = 0.22;
    g.beginPath();
    for (let i = Math.floor((y0 + t * 22) / 46); i <= (y1 + t * 22) / 46; i++) {
      const y = i * 46 - t * 22,
        x = c.x - 38 + hash(i, 5) * 58;
      if (y < y0 || y > y1 || caUnder(c.x, y) < 0.6) continue;
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 9, y - 3, x + 18, y);
    }
    g.stroke();
    // 永安渠、清明渠都往北流
    for (let i = Math.floor((y0 + t * CA_FLOW) / 118); i <= (y1 + t * CA_FLOW) / 118; i++) {
      const h = hash(i, c.x),
        y = (i + h * 0.6) * 118 - t * CA_FLOW,
        a = Math.min(1, caUnder(c.x, y), end(y));
      if (h > 0.18 && a > 0)
        lotus(
          c.x + (hash(i + 7, c.x) < 0.5 ? -1 : 1) * (22 + 10 * h),
          y,
          h < 0.6 ? 'coral' : h < 0.85 ? 'gold' : 'violet',
          0.8 + h * 0.35,
          a,
        );
    }
    for (let q = Math.floor((y0 + t * CA_SWIM) / CA_TEAM) - 1; q <= (y1 + t * CA_SWIM) / CA_TEAM; q++)
      for (let i = 12; i >= 0; i--) {
        const y = q * CA_TEAM + i * 54 + 300 - t * CA_SWIM,
          a = Math.min(1, caUnder(c.x, y), end(y));
        if (y < y0 || y > y1 || a <= 0) continue;
        const w = y * 0.021 + t * 0.4,
          x = c.x + Math.sin(w) * 15;
        g.globalAlpha = 0.6 * a;
        caStamp(glow, x, y, 0.6);
        g.globalAlpha = a;
        caTurn(
          caTexOf('fish-' + (i % 5 === 3 ? 'blue' : i % 7 === 5 ? 'violet' : CA_INK[i % 2])),
          x,
          y,
          -Math.PI / 2 - Math.cos(w) * 0.3 + (still ? 0 : Math.sin(t * 6 + i) * 0.08),
          i ? 0.92 - i * 0.022 : 1.12,
        );
      }
  }
  for (const p of CA_POND)
    p.c.forEach(([x, y, r], j) => {
      if (!caSee(x, y, r + 40)) return;
      for (let i = 0; i < r / 17; i++) {
        const a = i * 2.4 + j + t * 0.02,
          d = r * 0.8 * Math.sqrt((i + 0.6) / (r / 17));
        lotus(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d,
          ['coral', 'gold', 'coral', 'violet'][(i + j) % 4],
          0.85 + 0.3 * hash(i, j),
          1,
        );
      }
      // 池子里的鱼灯绕着圈游
      for (let i = 0; i < 4; i++) {
        const a = t * (14 / r) * 2 + i * 0.5 + j * 2,
          d = r * 0.62;
        g.globalAlpha = 0.6;
        caStamp(glow, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.6);
        g.globalAlpha = 1;
        caTurn(caTexOf('fish-' + CA_INK[(i + j) % 4]), x + Math.cos(a) * d, y + Math.sin(a) * d, a + Math.PI / 2, 0.85);
      }
    });
  g.globalAlpha = 1;
  g.restore();
}
// 台座底下的影子，跟地面一起变暗
export function caFoot() {
  g.fillStyle = 'rgba(12,10,24,.5)';
  for (const o of caShowList()) {
    if (!CA_SHOW[o.n] || !caSee(o.x, o.front, 260)) continue;
    const [a, b] = CA_SHOW[o.n].foot;
    g.beginPath();
    g.ellipse(o.x, o.front - b + 6, a + 14, b + 10, 0, 0, 7);
    g.fill();
  }
  for (const [x, y] of CA_KOI)
    if (caSee(x, y, 40)) {
      g.beginPath();
      g.ellipse(x, y + 2, 24, 8, 0, 0, 7);
      g.fill();
    }
}
export function caLampLights(add: (x: number, y: number, r: number, a: number, red?: any) => void) {
  for (const o of caShowList())
    if (CA_SHOW[o.n] && caSee(o.x, o.front, 480))
      for (const [i, u] of CA_SHOW[o.n].up.entries()) add(o.x, o.front - u, i ? 330 : 430, i ? 0.55 : 0.9);
  for (const [i, [x, y, k]] of CA_KOI.entries())
    if (caSee(x, y, 200) && !(P.ca.koi[i].rest > 0)) add(x, y - 30, 175, 0.75, k === 'coral' ? 1 : undefined);
}
export const caKoiNear = (x: number, y: number, r: number) => CA_KOI.some(k => Math.hypot(k[0] - x, k[1] - y) < r);
