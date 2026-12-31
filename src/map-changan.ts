// 长安上元夜：城墙、坊墙坊门、水渠、桥、两市和屋舍的规则。布局和数值在 map-changan-data.ts，绘制在 map-changan-draw.ts。
// 和别的图不一样的地方：有边界。镜头照样正对主角，墙外画成城外；出怪、掉落、事件都收在城里（见 map.ts 的 pull）。
// 坊墙矮，翻滚能翻过去；妖怪得从坊门绕。
import { P } from './state';
import { hash } from './util';
import { mapPut } from './map';
import type { MapDef } from './map';
import { sfx } from './audio';
import { wtSfx } from './map-water';
import { heal, note } from './stats';
import { CA, CA_COLS, CA_KOI, CA_REST, CA_CANAL, CA_PALACE, CA_POND, caRowY } from './map-changan-data';
import type { CaBox, CaWard } from './map-changan-data';
import { cmHud, cmNew, cmOpen, cmStep } from './map-changan-mini';
import { caAfloat, caLampList, caLampPut, caWarm } from './map-changan-lamp';
import { caLow } from './map-changan-town';
import { caGround, caTop, caLights, caNoLamp, caRow } from './map-changan-draw';

// ---------- 照史料把城搭起来：全部按坐标算，不用随机数 ----------
export const CA_BOX: CaBox[] = [],
  CA_WARD: CaWard[] = [],
  CA_BRIDGE: { x: number; y: number; w: number }[] = [], // w：桥面南北半宽
  CA_GATE: [number, number][] = []; // 坊门两边的柱子
const caPush = (k: CaBox['k'], n: string, x0: number, y0: number, x1: number, y1: number) =>
  CA_BOX.push({ k, n, x: (x0 + x1) / 2, y: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2 });
// 一圈坊墙。gx、gy：南北墙、东西墙上坊门的位置（0 到 1）
function caWalls(x: number, y: number, w: number, h: number, gx: number[], gy: number[]) {
  const t = CA.wall,
    cut = (len: number, at: number[]) => {
      const L: [number, number][] = [];
      let a = 0;
      for (const q of at) {
        L.push([a, q * len - CA.gate]);
        a = q * len + CA.gate;
      }
      L.push([a, len]);
      return L;
    };
  for (const q of gx)
    for (const s of [-1, 1]) for (const v of [y + t, y + h]) CA_GATE.push([x + q * w + s * (CA.gate + 5), v]);
  for (const q of gy)
    for (const s of [-1, 1])
      for (const u of [x, x + w - t]) CA_GATE.push([u + t / 2, y + q * h + s * CA.gate + (s < 0 ? 2 : 12)]);
  for (const [a, b] of cut(w, gx)) for (const v of [y, y + h - t]) caPush('wall', '', x + a, v, x + b, v + t);
  for (const [a, b] of cut(h, gy)) for (const u of [x, x + w - t]) caPush('wall', '', u, y + a, u + t, y + b);
}
function caBuild() {
  const p = CA_PALACE,
    t = CA.wall;
  caPush('palace', '皇城', p.x0, p.y0 - 200, p.x1, p.y1);
  for (const c of CA_COLS)
    c.n.forEach((n, i) => {
      const r = c.from + i,
        x = c.x,
        y = caRowY(r),
        w = c.w,
        id = Math.round(c.x / 10) * 31 + r;
      if (n === '+') return;
      if (n === '曲江' || n === '芙蓉园') {
        CA_WARD.push({ n, x, y, w, h: CA.h, k: 'open' });
        return;
      }
      if (n.endsWith('市')) {
        // 占两坊之地，四面各开二门，里面井字街
        const h = CA.h * 2 + CA.st,
          s = CA.lane * 2,
          bw = (w - t * 2 - s * 2) / 3,
          bh = (h - t * 2 - s * 2) / 3;
        CA_WARD.push({ n, x, y, w, h, k: 'market' });
        caWalls(x, y, w, h, [0.335, 0.665], [0.335, 0.665]);
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 3; b++)
            for (const q of [0.24, 0.76])
              if (a !== 1 || b !== 1) {
                const u = x + t + a * (bw + s),
                  v = y + t + b * (bh + s) + bh * q;
                caPush('stall', '', u + 4, v - 30, u + bw - 4, v + 30);
              }
        return;
      }
      const garden = n === '兴庆宫' || n === '升平';
      CA_WARD.push({ n, x, y, w, h: CA.h, k: garden ? 'garden' : 'ward' });
      caWalls(x, y, w, CA.h, c.four ? [0.5] : [], [0.5]);
      if (garden) return;
      // 屋舍贴着坊墙的角放，中间留出街；有的院子空着，好周旋
      const hy = CA.h / 2 - CA.lane - t;
      for (const b of [0, 1])
        for (const a of [0, 1]) {
          if (n === '晋昌' && a) continue; // 坊的东半边是大慈恩寺
          const q = hash(id * 3 + a, b * 7 + 5);
          if (q < 0.27) continue;
          const room = c.four ? w / 2 - CA.lane - t : w / 2 - t - 50,
            ww = room * (0.72 + 0.28 * hash(id + a * 5, b + 11)),
            hh = hy * (0.74 + 0.26 * hash(id + b * 9, a + 3)),
            u = a ? x + w - t - ww : x + t,
            v = b ? y + CA.h - t - hh : y + t;
          caPush('house', '', u, v, u + ww, v + hh);
        }
    });
  // 地标：都放在史料说的地方。两座羊灯是新设计的
  const mark = (n: string, x: number, front: number, hx: number, deep: number) =>
    caPush('mark', n, x - hx, front - deep, x + hx, front);
  mark('祥云羊灯', 0, -42, 134, 80); // 朱雀门前的横街正中，开局就看得到整只
  mark('安福门灯轮', -1530, -820, 80, 56); // 皇城西面，安福门外
  mark('沉香亭', 3820, -560, 95, 80); // 兴庆宫龙池东
  mark('百枝灯树', 2640, caRowY(9) + 190, 56, 40); // 升平坊，乐游原高处
  mark('大雁塔', 2110, caRowY(11) + 250, 84, 100); // 晋昌坊东半，大慈恩寺
  mark('三阳开泰', 0, 5480, 168, 80); // 明德门内
  // 桥：每条横街一座，正对坊门再各一座
  for (const c of CA_CANAL)
    for (let r = 1; r <= 13; r++) {
      const y = caRowY(r);
      for (const [v, w] of [
        [y + CA.h / 2, CA.gate],
        [r === 4 ? (CA.south + CA.top) / 2 : y + CA.h + CA.st / 2, 90],
      ])
        if (v > c.y0 + 60 && v < c.y1 - 60) CA_BRIDGE.push({ x: c.x, y: v, w });
    }
}
caBuild();

// ---------- 离挡路的东西多远 ----------
const CA_FAR = 130, // 离得比这还远就不细算了
  CA_CELL = 150,
  CA_R = 7; // 墙角圆一点，贴着走不卡
const caBoxSd = (o: CaBox, x: number, y: number) => {
  const a = Math.abs(x - o.x) - o.hx + CA_R,
    b = Math.abs(y - o.y) - o.hy + CA_R;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - CA_R;
};
// 开头就把一千多个障碍分到小格子里，问得再多也不慢
const caKey = (a: number, b: number) => (a + 400) * 1000 + b + 400,
  caGrid = new Map<number, CaBox[]>(),
  caNone: CaBox[] = [];
for (const o of CA_BOX)
  for (let a = Math.floor((o.x - o.hx - CA_FAR) / CA_CELL); a <= (o.x + o.hx + CA_FAR) / CA_CELL; a++)
    for (let b = Math.floor((o.y - o.hy - CA_FAR) / CA_CELL); b <= (o.y + o.hy + CA_FAR) / CA_CELL; b++) {
      const k = caKey(a, b),
        L = caGrid.get(k);
      L ? L.push(o) : caGrid.set(k, [o]);
    }
export const caList = (x: number, y: number) =>
  caGrid.get(caKey(Math.floor(x / CA_CELL), Math.floor(y / CA_CELL))) || caNone;
// 离城墙多远：墙里是正数，墙外是负数
export const caWall = (x: number, y: number) => Math.min(x - CA.x0, CA.x1 - x, y - CA.y0, CA.y1 - y);
// 离水面多远；桥面算能走的地
export function caRiver(x: number, y: number) {
  let s = CA_FAR;
  for (const c of CA_CANAL) {
    let a = Math.max(Math.abs(x - c.x) - CA.hw, c.y0 - y, y - c.y1);
    if (a < 70) for (const b of CA_BRIDGE) if (b.x === c.x) a = Math.max(a, b.w - Math.abs(y - b.y));
    s = Math.min(s, a);
  }
  for (const p of CA_POND) for (const [u, v, r] of p.c) s = Math.min(s, Math.hypot(x - u, y - v) - r);
  return s;
}
export function caSd(x: number, y: number) {
  let s = Math.min(CA_FAR, caWall(x, y), caRiver(x, y));
  for (const o of caList(x, y)) s = Math.min(s, caBoxSd(o, x, y));
  return s;
}
// 翻滚也穿不过去的：城墙、宫城、屋舍、地标
export function caSolid(x: number, y: number) {
  let s = Math.min(CA_FAR, caWall(x, y));
  for (const o of caList(x, y)) if (o.k !== 'wall' && o.k !== 'stall') s = Math.min(s, caBoxSd(o, x, y));
  return s;
}
// 落在城外或皇城里的点，拉到最近的城里街上
function caPull(x: number, y: number, pad: number): [number, number] {
  x = Math.min(CA.x1 - pad, Math.max(CA.x0 + pad, x));
  y = Math.min(CA.y1 - pad, Math.max(CA.y0 + pad, y));
  const p = CA_PALACE;
  if (x > p.x0 - pad && x < p.x1 + pad && y < p.y1 + pad) {
    const d = p.y1 - y;
    if (d < x - p.x0 && d < p.x1 - x) y = p.y1 + pad;
    else x = x < 0 ? p.x0 - pad : p.x1 + pad;
  }
  return [x, y];
}
// 顶着渠边走、桥又在旁边：往桥口带一把
function caEdgeAt(x: number, y: number): [number, number] | null {
  for (const b of CA_BRIDGE) {
    const d = b.y - y,
      o = Math.abs(d) - b.w;
    if (Math.abs(x - b.x) < CA.hw + 40 && o > -9 && o < 90) return [0, Math.sign(d)];
  }
  return null;
}

// ---------- 开局和每帧 ----------
export const caFx = (k: string, x: number, y: number, l: number, big = 1) => {
  if (P.ca.fx.length < 60) P.ca.fx.push({ k, x, y, t: 0, l, big });
};
function caSplash(x: number, y: number, big: number) {
  if (caRiver(x, y) > 14) {
    caFx('puff', x, y, 0.4, big); // 翻过坊墙、铺子落地
    return;
  }
  caFx('splash', x, y, 0.45 + 0.3 * Math.min(1, big), big);
  if (big >= 0.4) wtSfx(big > 1.2 ? 'wade' : 'plop');
}
// Boss 不绕路，直接迈过去；从墙外翻进来可以，进来以后就不再出城
function caBoss(b, dt: number) {
  const m = b.r + 6,
    out = caWall(b.x, b.y) < m;
  if (!out) b.caIn = 1;
  else if (b.caIn) {
    b.x = Math.min(CA.x1 - m, Math.max(CA.x0 + m, b.x));
    b.y = Math.min(CA.y1 - m, Math.max(CA.y0 + m, b.y));
  }
  const fy = b.y + b.r * 0.9;
  if (caRiver(b.x, fy) < -8 && (b.wade = (b.wade || 0) - dt) <= 0) {
    b.wade = 0.16;
    caSplash(b.x, fy, 1.7);
  }
}
function caStart() {
  P.ca = { fx: [] as any[], lit: cmNew(), koi: CA_KOI.map(() => ({ n: 0, rest: 0 })), sip: 0, said: 0 };
}
// 站在金鱼灯下慢慢回血
export const caKoiAt = () =>
  CA_KOI.findIndex(([x, y]) => Math.hypot(P.x - x, (P.y + 27 - y) / CA_REST.flat) < CA_REST.r);
function caRest(dt: number) {
  for (const k of P.ca.koi)
    if (k.rest > 0 && (k.rest -= dt) <= 0) {
      k.rest = 0;
      k.n = 0;
    }
  const k = P.ca.koi[caKoiAt()];
  if (!k || k.rest > 0 || P.hp <= 0 || P.hp >= P.mhp) {
    P.ca.sip = 0;
    return;
  }
  if ((P.ca.sip += dt) < CA_REST.every) return;
  P.ca.sip = 0;
  heal(Math.max(1, P.mhp * CA_REST.hp));
  if (!P.ca.said) {
    P.ca.said = 1;
    note('站在金鱼灯下，慢慢回血', 22);
  }
  if (++k.n >= CA_REST.sips) k.rest = CA_REST.rest;
}
function caStep(dt: number) {
  cmStep();
  caRest(dt);
  for (const f of P.ca.fx) f.t += dt;
  P.ca.fx = P.ca.fx.filter(f => f.t < f.l);
}
// 快速体验：站在朱雀大街边上，旁边就是坊门
export function caTour() {
  [P.x, P.y] = mapPut(-150, CA.top + CA.h / 2);
  sfx('dash');
}
export const changanMap: MapDef = {
  n: '长安上元夜',
  sd: caSd,
  pull: caPull,
  solid: caSolid,
  lion: [205, -42], // 蹲在祥云羊灯台座两边
  mini: () => cmHud(),
  open: () => cmOpen(),
  wet: (x, y) => caRiver(x, y) < 10,
  start: caStart,
  step: caStep,
  boss: caBoss,
  splash: caSplash,
  edgeAt: caEdgeAt,
  ground: (cx, cy) => {
    caWarm();
    caGround(cx, cy);
  },
  glow: (cx, cy) => {
    caAfloat(cx, cy);
    caLow(cx, cy);
  },
  list: () => caLampList(),
  put: o => caLampPut(o),
  top: () => caTop(),
  lights: add => caLights(add),
  noLamp: (x, y, w) => caNoLamp(x, y, w),
  row: (y, half) => caRow(y, half),
};
