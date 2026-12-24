// 生肖大招的绘制。贴图在选好生肖开局后一帧做一张，放招时只贴图，不现画。
// 三层：地上的（圆徽、护圈、爪痕）、怪上面的（压暗、生肖本体、烟花）、屏幕上的（题名）。
import { W, H, P, BS, T } from './state';
import { calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, setG, RED, GOLD, PAPER, circ, ell, arc, fontIn } from './gfx';
import { ZD, ZD_TITLE, ZOO, zdAct, zdDragonAt, zdDragonBody, type ZdAct, type ZdFx, type ZdKey } from './zodiac';
import { qualNow } from './quality-ui';
import {
  artCloud,
  artDragonHead,
  artDragonLeg,
  artDragonSeg,
  artDragonTail,
  artMedal,
  artMonkey,
  artPaw,
  artPearl,
  artPig,
  artRam,
  artRod,
  artSlash,
  artStaff,
  artTiger,
} from './sprites-zodiac';

export type ZdTex = { c: any; w: number; h: number };
const zdTexs: Record<string, ZdTex> = {};
// 画一张带纸边的贴图。和 sprite() 一个画法，但不做闪白版，也不转成图片地址
export function zdPaper(w: number, h: number, z: number, edge: number, fn: () => void): ZdTex {
  const mk = () => {
      const c = document.createElement('canvas');
      c.width = Math.ceil((w + 2 * edge + 4) * z);
      c.height = Math.ceil((h + 2 * edge + 4) * z);
      return c;
    },
    base = mk(),
    out = mk(),
    tint = mk(),
    old = g;
  setG(base.getContext('2d'));
  g.setTransform(z, 0, 0, z, base.width / 2, base.height / 2);
  fn();
  setG(old);
  if (edge) {
    const x = tint.getContext('2d'),
      o = out.getContext('2d');
    x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = PAPER;
    x.fillRect(0, 0, base.width, base.height);
    for (let i = 0; i < 14; i++)
      o.drawImage(tint, Math.cos((i / 14) * TAU) * edge * z, Math.sin((i / 14) * TAU) * edge * z);
    o.drawImage(base, 0, 0);
  }
  return { c: edge ? out : base, w: w + 2 * edge + 4, h: h + 2 * edge + 4 };
}
const ZD_FIRE = ['#ff5a4d', '#ffcf4a', '#ff8fb0', '#6fe0c8'];
// 一朵烟花：三层花瓣，末梢带亮点
function artFire(c: string) {
  g.lineCap = 'round';
  for (const [n, r0, r1, w, col] of [
    [26, 34, 94, 3.4, c],
    [20, 22, 66, 3, '#ffe9a8'],
    [12, 8, 38, 3, c],
  ] as [number, number, number, number, string][])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r1,
        k = 0.86 + 0.14 * hash(i, r1),
        x = Math.cos(a),
        y = Math.sin(a);
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x * r0, y * r0);
      g.lineTo(x * r1 * k, y * r1 * k);
      g.stroke();
      circ(x * r1 * k, y * r1 * k, w * 1.05, '#fff6d0');
    }
}
function artGlow(c: string) {
  const l = g.createRadialGradient(0, 0, 0, 0, 0, 100);
  l.addColorStop(0, c);
  l.addColorStop(1, c.slice(0, 7) + '00');
  g.fillStyle = l;
  g.fillRect(-100, -100, 200, 200);
}
function artRays() {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      w = i % 2 ? 0.05 : 0.085;
    g.fillStyle = i % 2 ? '#ffd87388' : '#ffb03c88';
    g.beginPath();
    g.moveTo(Math.cos(a - w * 0.4) * 60, Math.sin(a - w * 0.4) * 60);
    g.lineTo(Math.cos(a - w) * 200, Math.sin(a - w) * 200);
    g.lineTo(Math.cos(a + w) * 200, Math.sin(a + w) * 200);
    g.lineTo(Math.cos(a + w * 0.4) * 60, Math.sin(a + w * 0.4) * 60);
    g.fill();
  }
}
// 题名的一个字：红斗方，金边，大字
function artWord(s: string) {
  g.save();
  g.rotate(Math.PI / 4);
  for (const [r, c] of [
    [58, GOLD],
    [53, RED],
  ] as [number, string][]) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(-r, -r, r * 2, r * 2, 7);
    g.fill();
  }
  g.strokeStyle = '#ffd873';
  g.lineWidth = 2;
  g.strokeRect(-46, -46, 92, 92);
  g.restore();
  g.font = '400 98px "Ma Shan Zheng",KaiTi,STKaiti,serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 9;
  g.strokeStyle = '#6b0d13';
  g.strokeText(s, 0, 4);
  g.fillStyle = '#ffe9a8';
  g.fillText(s, 0, 4);
  g.textBaseline = 'alphabetic';
}
const ZD_ART: Record<string, () => ZdTex> = {
  tiger: () => zdPaper(330, 214, 1.6, 4.5, artTiger),
  paw: () => zdPaper(214, 270, 1.5, 5, artPaw),
  slash: () => zdPaper(260, 264, 1.4, 0, artSlash),
  monkey0: () => zdPaper(68, 90, 2, 2.5, () => artMonkey(0)),
  monkey1: () => zdPaper(68, 90, 2, 2.5, () => artMonkey(1)),
  rod: () => zdPaper(12, 88, 2, 2, artRod),
  staff: () => zdPaper(86, 604, 1.3, 5, artStaff),
  cloud: () => zdPaper(100, 48, 2, 2.5, () => artCloud()),
  dhead: () => zdPaper(278, 214, 1.6, 4, artDragonHead),
  dseg: () => zdPaper(84, 104, 1.5, 3, () => artDragonSeg()),
  dseg2: () => zdPaper(84, 104, 1.5, 3, () => artDragonSeg(true)),
  dtail: () => zdPaper(210, 96, 1.4, 3, () => artDragonTail()),
  dleg: () => zdPaper(70, 84, 1.5, 3, artDragonLeg),
  pearl: () => zdPaper(88, 88, 1.8, 3, artPearl),
  pig0: () => zdPaper(162, 124, 1.8, 3, () => artPig(0)),
  pig1: () => zdPaper(162, 124, 1.8, 3, () => artPig(1)),
  lead0: () => zdPaper(162, 158, 2.4, 3, () => artPig(0, true)),
  lead1: () => zdPaper(162, 158, 2.4, 3, () => artPig(1, true)),
  ram0: () => zdPaper(180, 134, 1.9, 3.5, () => artRam(0)),
  ram1: () => zdPaper(180, 134, 1.9, 3.5, () => artRam(1)),
  fire0: () => zdPaper(204, 204, 1.2, 0, () => artFire(ZD_FIRE[0])),
  fire1: () => zdPaper(204, 204, 1.2, 0, () => artFire(ZD_FIRE[1])),
  fire2: () => zdPaper(204, 204, 1.2, 0, () => artFire(ZD_FIRE[2])),
  fire3: () => zdPaper(204, 204, 1.2, 0, () => artFire(ZD_FIRE[3])),
  glow: () => zdPaper(200, 200, 0.7, 0, () => artGlow('#ffc45cdd')),
  rays: () => zdPaper(400, 400, 1, 0, artRays),
  puff: () => zdPaper(100, 48, 1.4, 0, () => artCloud('#fff4dc', '#f6d79a')),
};
const ZD_NEED: Record<ZdKey, string[]> = {
  tiger: ['tiger', 'paw', 'slash'],
  monkey: ['monkey0', 'monkey1', 'rod', 'staff', 'cloud', 'puff'],
  dragon: ['dhead', 'dseg', 'dseg2', 'dtail', 'dleg', 'pearl', 'fire0', 'fire1', 'fire2', 'fire3'],
  pig: ['pig0', 'pig1', 'lead0', 'lead1', 'puff'],
  sheep: ['ram0', 'ram1', 'rays'],
};
const zdTex = (k: string): ZdTex => (zdTexs[k] ??= ZD_ART[k]());
const zdMedal = (k: ZdKey) => (zdTexs['medal_' + k] ??= zdPaper(556, 556, 0.8, 6, () => artMedal(k)));
const zdWord = (s: string) => (zdTexs[`w_${s}${fontIn(s)}`] ??= zdPaper(172, 172, 1.7, 3.5, () => artWord(s)));
// 每帧最多做一张，做完返回 true
export function zdWarm(k: ZdKey) {
  for (const n of ZD_NEED[k]) if (!zdTexs[n]) return (zdTex(n), false);
  if (!zdTexs.glow) return (zdTex('glow'), false);
  if (!zdTexs['medal_' + k]) return (zdMedal(k), false);
  for (const s of ZOO[k].s) if (!zdTexs[`w_${s}${fontIn(s)}`]) return (zdWord(s), false);
  return true;
}
export function zdPut(t: ZdTex, x: number, y: number, k = 1, rot = 0, flip = 1, ky = k) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(k * flip, ky);
  g.drawImage(t.c, -t.w / 2, -t.h / 2, t.w, t.h);
  g.restore();
}
const zdBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const zdLite = () => calm || qualNow() >= 1; // 省电和减少动态效果时少画几样

// ---------- 地上 ----------
export function zdGround() {
  const k: ZdKey | '' = P.zo?.k;
  if (k) zdWarm(k);
  const a = zdAct();
  if (!a) return;
  // 登场那一下压暗，只暗地面，妖怪和生肖都看得清
  const dl = a.long ? 1.15 : 0.7,
    dt = a.t + 0.15,
    dim = clamp(dt * 8, 0, 1) * clamp((dl - dt) * 2.6, 0, 1) * (calm ? 0.3 : 0.55);
  if (dim > 0) {
    g.globalAlpha = dim;
    g.fillStyle = '#2a0510';
    const m = Math.hypot(W, H);
    g.fillRect(P.x - m, P.y - m, m * 2, m * 2);
    g.globalAlpha = 1;
  }
  // 登场的圆徽在脚下转开
  const l = a.long ? 1.15 : 0.75,
    t = a.t + 0.12;
  if (t > 0 && t < l) {
    const q = zdBack(clamp(t / 0.32, 0, 1)),
      fit = (Math.min(W, H) * 0.86) / 556;
    g.globalAlpha = clamp((l - t) * 2.6, 0, 1) * 0.94;
    zdPut(zdMedal(a.k), P.x, P.y, fit * q * (1 + 0.05 * t), calm ? 0 : (1 - q) * -1.6 + (t - 0.3) * 0.12);
    g.globalAlpha = 1;
  }
  for (const f of a.fx) {
    const q = f.t / f.l;
    if (f.k === 'claw') {
      const r = f.r / 118;
      g.globalAlpha = clamp((1 - q) * 2.2, 0, 1) * 0.95;
      zdPut(zdTex('slash'), f.x, f.y, r, f.f * 0.35, f.f);
      g.globalAlpha = 1;
    }
  }
  if (a.k === 'sheep' && a.b.length && a.i < 3 && a.i > 0) {
    // 护圈：一层暖光，一圈回纹
    const o = clamp(a.t / 0.35, 0, 1),
      r = ZD.sheep.ring * o;
    g.globalAlpha = 0.85;
    zdPut(zdTex('glow'), P.x, P.y, r / 74);
    if (!zdLite()) {
      g.globalAlpha = 0.7;
      zdPut(zdTex('rays'), P.x, P.y, (r / 200) * 1.35, T * 0.35);
    }
    g.globalAlpha = 1;
    arc('#fff3da', 9, P.x, P.y, r, 0, TAU);
    arc(RED, 5, P.x, P.y, r, 0, TAU);
    g.setLineDash([2, 22]);
    g.lineDashOffset = -T * 26;
    arc(GOLD, 11, P.x, P.y, r, 0, TAU);
    g.setLineDash([]);
    g.lineDashOffset = 0;
  }
  if (a.k === 'tiger')
    for (const b of a.b)
      if (b.q != null) {
        g.globalAlpha = 0.4;
        ell(b.x, b.y + 62, 110, 24, '#0a2f2c');
        g.globalAlpha = 1;
      }
  if (a.k === 'pig') for (const b of a.b) ell(b.x, b.y + 52 * b.z, 52 * b.z, 11 * b.z, '#0f4f4999');
}

// ---------- 怪上面 ----------
const zdFxTop: Record<string, (f: ZdFx, q: number) => void> = {
  claw(f, q) {
    // 巨掌从上面拍下来，停一瞬就散
    const t = f.t,
      k = f.r / 104,
      s = t < 0.08 ? 1.75 - (t / 0.08) * 0.75 : 1 + 0.04 * Math.sin(Math.min(1, (t - 0.08) / 0.12) * Math.PI);
    if (t < 0.36) {
      g.globalAlpha = clamp((0.36 - t) * 7, 0, 1);
      zdPut(zdTex('paw'), f.x, f.y, k * s, f.f * 0.28, f.f);
    }
    g.globalAlpha = 1 - q;
    arc(PAPER, 16 * (1 - q) + 2, f.x, f.y, f.r * (0.5 + 0.75 * Math.sqrt(q)), 0, TAU);
    arc(GOLD, 8 * (1 - q) + 1, f.x, f.y, f.r * (0.5 + 0.75 * Math.sqrt(q)), 0, TAU);
    zdChips(f, q, f.last ? 26 : 15, f.r * 1.35);
  },
  ring(f, q) {
    const x = f.on ? P.x : f.x,
      y = f.on ? P.y : f.y;
    g.globalAlpha = (1 - q) * (f.soft ? 0.7 : 1);
    arc(PAPER, (f.soft ? 8 : 26) * (1 - q) + 2, x, y, f.r * Math.sqrt(q), 0, TAU);
    arc(f.soft ? '#8fe0a0' : GOLD, (f.soft ? 5 : 14) * (1 - q) + 1, x, y, f.r * Math.sqrt(q), 0, TAU);
  },
  sun(f, q) {
    g.globalAlpha = (1 - q) * 0.95;
    zdPut(zdTex('rays'), f.x, f.y, (f.r / 200) * (0.5 + 0.8 * Math.sqrt(q)), q * 0.5);
    zdChips(f, q, 34, f.r * 1.1);
  },
  dust(f, q) {
    g.globalAlpha = 1 - q;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.2,
        r = f.r * (0.5 + 1 * Math.sqrt(q));
      zdPut(
        zdTex('puff'),
        f.x + Math.cos(a) * r,
        f.y + Math.sin(a) * r * 0.62,
        0.85 * (1 - q * 0.4),
        0,
        i % 2 ? 1 : -1,
      );
    }
    zdChips(f, q, 26, f.r * 1.9);
  },
  puff(f, q) {
    g.globalAlpha = (1 - q) * 0.9;
    zdPut(zdTex('puff'), f.x, f.y - q * 12, (f.r / 46) * (0.6 + 0.6 * q));
  },
  pow(f, q) {
    // 打中的一下：八角花
    g.globalAlpha = 1 - q * q;
    const r = f.r * (0.5 + 0.7 * Math.sqrt(q));
    g.fillStyle = ['#fff6d0', '#ffcf4a', '#ff7a4d'][f.i];
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + f.i,
        v = i % 2 ? r * 0.42 : r;
      g.lineTo(f.x + Math.cos(a) * v, f.y + Math.sin(a) * v);
    }
    g.fill();
  },
  fire(f, q) {
    // 先是一团亮，再撑开成一朵花，最后往下坠着散
    const o = 1 - Math.exp(-f.t * 9),
      k = (f.r / 100) * (0.25 + 0.75 * o);
    g.globalCompositeOperation = 'lighter';
    if (f.t < 0.3) {
      g.globalAlpha = (1 - f.t / 0.3) * 0.7;
      zdPut(zdTex('glow'), f.x, f.y, (f.r / 100) * 1.3);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = clamp((1 - q) * 1.9, 0, 1);
    zdPut(zdTex('fire' + f.c), f.x, f.y + 26 * q * q, k, f.g);
  },
};
// 崩开的红金纸屑，位置按时间算，不占粒子
function zdChips(f: ZdFx, q: number, n: number, r: number) {
  if (zdLite()) n >>= 1;
  g.globalAlpha = clamp((1 - q) * 2, 0, 1);
  for (let i = 0; i < n; i++) {
    const a = hash(i, f.x) * TAU,
      v = r * (0.35 + 0.75 * hash(i, 9)) * (1 - (1 - q) ** 3),
      s = 5 + 6 * hash(i, 4),
      w = Math.cos(q * 9 + i);
    g.fillStyle = [RED, GOLD, PAPER][i % 3];
    g.beginPath();
    const x = f.x + Math.cos(a) * v,
      y = f.y + Math.sin(a) * v * 0.86 + 60 * q * q - 40 * q;
    g.moveTo(x - s * w, y - s * 0.6);
    g.lineTo(x + s * w, y - s * 0.3);
    g.lineTo(x + s * w * 0.8, y + s * 0.7);
    g.lineTo(x - s * w, y + s * 0.4);
    g.fill();
  }
}
const ZD_BODY: Record<ZdKey, (a: ZdAct) => void> = {
  tiger(a) {
    for (const b of a.b) {
      if (b.q == null) continue;
      const up = Math.sin(b.q * Math.PI),
        far = Math.hypot(b.x1 - b.x0, b.y1 - b.y0),
        y = b.y - 78 - up * Math.min(150, 50 + far * 0.25),
        rot = b.face * ((b.q - 0.5) * 0.75);
      // 残影
      if (!zdLite() && up > 0.15)
        for (let i = 2; i > 0; i--) {
          g.globalAlpha = 0.16 * (3 - i);
          zdPut(zdTex('tiger'), b.x - (b.x1 - b.x0) * 0.09 * i, y - (b.y1 - b.y0) * 0.09 * i, 1.08, rot, b.face);
        }
      g.globalAlpha = 1;
      const sq = b.land && !b.out ? 1 - 0.12 * Math.max(0, 1 - (b.t - ZD.tiger.gap * 0.62) * 9) : 1;
      zdPut(zdTex('tiger'), b.x, y, 1.12 * (2 - sq), rot, b.face, 1.12 * sq);
    }
  },
  monkey(a) {
    const c = ZD.monkey;
    if (a.sx != null && a.t < 1) {
      // 棒子砸下来，立一会儿，再缩成一点金光
      const q = clamp(a.t / 0.34, 0, 1),
        s = clamp((a.t - 0.62) / 0.3, 0, 1),
        y = a.sy - 250 - (1 - q * q) * (H + 200),
        k = 1 - s;
      if (k > 0.02)
        zdPut(
          zdTex('staff'),
          a.sx,
          y + 270 * s,
          1.05 * k,
          a.t > 0.34 ? Math.sin(a.t * 60) * 0.02 * Math.max(0, 0.6 - a.t) : 0,
        );
    }
    const end = 0.62 + c.sec[a.lv];
    for (const b of a.b) {
      const out = b.up > 0,
        flip = b.hop > 0 ? (1 - b.hop / 0.34) * TAU * b.f : out ? b.up * 9 * b.f : 0,
        jump = b.hop > 0 ? Math.sin((1 - b.hop / 0.34) * Math.PI) * 70 : Math.abs(Math.sin(b.t * 11)) * 9,
        y = b.y - 12 - jump;
      if (!out) ell(b.x, b.y + 34, 20, 6, '#0f4f4999');
      else zdPut(zdTex('cloud'), b.x, y + 34, 1.15, 0, b.f);
      // 抡棒：从背后抡到身前
      const h = b.hit > 0 ? 1 - b.hit / 0.22 : 0,
        ang = b.f * (b.hit > 0 ? -1.5 + 3.3 * h : -0.5 + 0.12 * Math.sin(b.t * 11));
      if (b.hit > 0) {
        g.globalAlpha = 1 - h;
        const c0 = b.f > 0 ? -2.3 : Math.PI + 2.3,
          c1 = c0 + b.f * 2.9 * (0.25 + 0.75 * h);
        g.strokeStyle = '#ffe9a8';
        g.lineWidth = 15 * (1 - h) + 3;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(b.x + b.f * 8, y, 60, c0, c1, b.f < 0);
        g.stroke();
        g.globalAlpha = 1;
      }
      const z = 1.25;
      zdPut(zdTex(Math.sin(b.t * 11) > 0 ? 'monkey0' : 'monkey1'), b.x, y, z, flip, b.f);
      if (!flip) zdPut(zdTex('rod'), b.x + b.f * 20 + Math.sin(ang) * 34, y + 4 - Math.cos(ang) * 34, 1.28, ang);
    }
  },
  dragon(a) {
    const c = ZD.dragon,
      n = c.seg[a.lv],
      f = n > 38 ? 1.12 : 1;
    for (let w = 0; w < c.n[a.lv]; w++) {
      const seg = zdTex(w ? 'dseg2' : 'dseg'),
        L = zdDragonBody(a, w);
      // 从尾巴画到头，前一节压后一节
      for (let j = L.length - 1; j >= 1; j--) {
        const [x, y0, r] = L[j],
          q = j / n,
          k = f * (j < 4 ? 0.86 + 0.04 * j : 1.02 - 0.62 * Math.max(0, q - 0.25) ** 1.2),
          y = y0 + Math.sin((a.t - j * 0.034) * 16) * 5;
        // 顺着圈子往前，背鳍一直朝外
        if (j === n) {
          zdPut(zdTex('dtail'), x, y, k * 1.25, r);
          continue;
        }
        if (j === 7 || j === Math.round(n * 0.52))
          zdPut(zdTex('dleg'), x - Math.sin(r) * 38 * k, y + Math.cos(r) * 38 * k, k * 1.1, r);
        zdPut(seg, x, y, k, r);
      }
      if (!L.length) continue;
      const [x, y, r] = L[0],
        up = Math.cos(r) < 0 ? -1 : 1,
        [px, py] = zdDragonAt(a, a.t + 0.2, w);
      // 头永远正着，不倒着飞
      zdPut(zdTex('dhead'), x, y, 0.98 * f, r + (up < 0 ? Math.PI : 0), up);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.8;
      zdPut(zdTex('glow'), px, py, 0.75);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      zdPut(zdTex('pearl'), px, py, 0.95, T * 5);
    }
  },
  pig(a) {
    for (const b of a.b) {
      const s = Math.sin(b.t * 20 + b.i * 1.7),
        y = b.y - Math.abs(s) * 15 * b.z;
      zdPut(zdTex((b.lead ? 'lead' : 'pig') + (s > 0 ? 0 : 1)), b.x, y, b.z, b.d * s * 0.07, b.d);
    }
  },
  sheep(a) {
    const L = [...a.b].sort((p, q) => p.y - q.y);
    for (const b of L) {
      const s = Math.sin(b.t * (a.i === 1 ? 8 : 20)),
        k = 0.92 + 0.35 * (b.q || 0),
        y = b.y - 14 - Math.abs(s) * 8;
      ell(b.x, b.y + 42, 48 * k, 11, '#0f4f4999');
      zdPut(zdTex('ram' + (s > 0 ? 0 : 1)), b.x, y, k, a.i >= 2 ? b.f * 0.16 : 0, b.f);
    }
  },
};
export function zdTop() {
  const a = zdAct();
  if (!a) return;
  g.save();
  for (const f of a.fx)
    if (f.k === 'puff' || f.k === 'dust' || f.k === 'ring' || f.k === 'sun' || f.k === 'claw' || f.k === 'fire')
      zdFxTop[f.k](f, f.t / f.l);
  g.globalAlpha = 1;
  if (a.t >= 0) ZD_BODY[a.k](a);
  for (const f of a.fx) if (f.k === 'pow') zdFxTop[f.k](f, f.t / f.l);
  g.restore();
}

// ---------- 屏幕上：题名，倒福时也是正的 ----------
export function zdScreen() {
  const a = zdAct();
  if (!a || a.t < 0) return;
  const end = a.long ? ZD_TITLE.long : ZD_TITLE.short;
  if (a.t > end) return;
  // Boss 在场时让开顶上的血条
  const s = ZOO[a.k].s,
    n = Math.min(124, (W - 24) / 4.1),
    k = n / 172,
    y = H * (W > H ? (BS.length ? 0.33 : 0.19) : BS.length ? 0.35 : 0.2),
    out = clamp((end - a.t) / 0.22, 0, 1);
  for (let i = 0; i < s.length; i++) {
    const q = clamp((a.t - i * 0.075) / 0.17, 0, 1);
    if (q <= 0) continue;
    g.globalAlpha = Math.min(1, q * 2) * out;
    zdPut(
      zdWord(s[i]),
      W / 2 + (i - 1.5) * n,
      y - (1 - out) * 30,
      k * 1.12 * (calm ? 1 : 2.1 - 1.1 * zdBack(q)),
      i % 2 ? 0.04 : -0.04,
    );
  }
  g.globalAlpha = 1;
}
