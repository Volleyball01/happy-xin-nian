// 剪纸生成器：走过的路线 → 一瓣上的镂空形状。纯几何，不碰画布、不用 Math.random，同一条路线永远剪出同一张。
// 坐标以纸心为原点、纸的半径为 1。对称靠“折”：任何一点都折进 [0, π/份数] 的半瓣里。
// 连着不碎的办法：每个剪口都是一块没有洞的形状，剪口之间留出 PC_GAP 宽的纸。
// 函数写成生成器：每做一小段就让出一次，调用的人分到很多帧里算，免得卡住一帧。
import { TAU, clamp } from './util';
import { mul } from './save';

export type CutPt = [number, number];
export type CutPoly = number[][];
export type CutShape = {
  cut?: CutPoly[];
  keep?: CutPoly[]; // 大花瓣里留的一片纸
  mine?: number; // 玩家亲手剪的
  teeth?: number;
  dots?: number[][];
};
export type CutArt = {
  N: number;
  al: number;
  rC: number;
  shapes: CutShape[];
  deco: CutPoly[]; // 花边和花心
  decoDots: number[][];
  outline: (a: number) => number;
  sharp: number;
  corners: number;
  plen: number;
  still: boolean;
  zoom: number; // 路线放大了几倍（只在中间打转时）
  near: Float32Array; // 半瓣上每一格离最近的剪口多远
};

export const PC_BAND = 0.8; // 玩家的剪口到这里为止，外面是花边
const PC_GAP = 0.0135;
const PC_DS = 0.011;
// 程序美化的力度都在这里：数值越大越像机器剪的
const PC_FIX = {
  smooth: 9, // 路线修圆几遍（小样是 26）
  fill: 0.5, // 空处补的花纹，最多是玩家剪口面积的这么多倍
  floor: 0.17, // 剪得太少时，剪开的面积至少补到半瓣的这么多
  shy: 0.02, // 补的花纹离玩家的剪口至少这么远，线条才看得清
};
export const PC_NEAR = [56, 34]; // near 的格数：横、竖

const pcMix = (a: number, b: number, t: number) => a + (b - a) * t;
function pcResample(p: number[][], ds: number) {
  const o = [p[0].slice()];
  let [x, y] = p[0],
    need = ds;
  for (let i = 1; i < p.length; i++) {
    let dx = p[i][0] - x,
      dy = p[i][1] - y,
      d = Math.hypot(dx, dy);
    while (d >= need && d > 0) {
      x += (dx / d) * need;
      y += (dy / d) * need;
      o.push([x, y]);
      need = ds;
      dx = p[i][0] - x;
      dy = p[i][1] - y;
      d = Math.hypot(dx, dy);
    }
    need -= d;
    x = p[i][0];
    y = p[i][1];
    if (need <= 1e-6) need = ds;
  }
  return o;
}
const pcBlur = (a: number[][], n: number) => {
  for (let k = 0; k < n; k++) {
    const b = a.map(q => q.slice());
    for (let i = 1; i < a.length - 1; i++) {
      b[i][0] = (a[i - 1][0] + a[i][0] * 2 + a[i + 1][0]) / 4;
      b[i][1] = (a[i - 1][1] + a[i][1] * 2 + a[i + 1][1]) / 4;
    }
    a = b;
  }
  return a;
};
const pcBend = (a: number[], b: number[], c: number[], d: number[]) => {
  const k = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Math.abs(Math.atan2(Math.sin(k), Math.cos(k)));
};
// 修圆，但把真正的折角留下来。第三项为 1 表示折角
function pcSmooth(raw: number[][]) {
  const p = pcResample(raw, PC_DS);
  if (p.length < 5) return p.map(q => [q[0], q[1], 0]);
  const q = pcBlur(p, 2),
    K = 4,
    turn = q.map((_, i) => (i < K || i >= q.length - K ? 0 : pcBend(q[i - K], q[i], q[i], q[i + K]))),
    cs = [0];
  for (let i = K; i < q.length - K; i++) {
    if (turn[i] < 0.95 || i - cs[cs.length - 1] < 6) continue;
    let top = true;
    for (let j = i - K; j <= i + K; j++) if (turn[j] > turn[i] || (turn[j] === turn[i] && j < i)) top = false;
    if (top) cs.push(i);
  }
  cs.push(p.length - 1);
  const out: number[][] = [];
  for (let c = 0; c < cs.length - 1; c++) {
    const seg = pcBlur(p.slice(cs[c], cs[c + 1] + 1), PC_FIX.smooth);
    seg.forEach((s, i) => {
      if (i || !c) out.push([s[0], s[1], i === seg.length - 1 && c < cs.length - 2 ? 1 : 0]);
    });
  }
  return out;
}
type CutNode = { x: number; y: number; w: number; c?: number; tx?: number; ty?: number };
// 一串中心点加半宽 → 两侧轮廓；折角处外侧顶出尖
function pcRibbon(b: CutNode[], bias = 0): CutPoly {
  const n = b.length,
    L: CutPoly = [],
    Rt: CutPoly = [];
  for (let i = 0; i < n; i++) {
    const a = b[Math.max(0, i - 1)],
      c = b[Math.min(n - 1, i + 1)],
      d = Math.hypot(c.x - a.x, c.y - a.y) || 1,
      tx = (c.x - a.x) / d,
      ty = (c.y - a.y) / d;
    b[i].tx = tx;
    b[i].ty = ty;
    let l = b[i].w * (1 + bias),
      r = b[i].w * (1 - bias);
    if (b[i].c && i > 7 && i < n - 8) {
      const s = (b[i].x - a.x) * (c.y - b[i].y) - (b[i].y - a.y) * (c.x - b[i].x),
        k = Math.min(0.03, b[i].w * 1.9);
      if (s > 0) r += k;
      else l += k;
    }
    L.push([b[i].x - ty * l, b[i].y + tx * l]);
    Rt.push([b[i].x + ty * r, b[i].y - tx * r]);
  }
  return L.concat(Rt.reverse());
}
const pcArea = (p: CutPoly) => {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(s / 2);
};

// ---------- 存路线 ----------
// 一张窗花只存份数和路线：第一个字是份数（三十六进制），后面每个点四个字
const pcCode = (v: number) =>
  Math.round(clamp((v + 1) / 2, 0, 1) * 1295)
    .toString(36)
    .padStart(2, '0');
export const PC_MAX_PT = 120;
export function cutPack(N: number, track: number[][]): string {
  let eps = 0.003,
    p = track.length ? track : [[0.3, 0.1]];
  const thin = (a: number[][], e: number) => {
    const keep = new Uint8Array(a.length),
      st = [[0, a.length - 1]];
    keep[0] = keep[a.length - 1] = 1;
    while (st.length) {
      const [i, j] = st.pop(),
        dx = a[j][0] - a[i][0],
        dy = a[j][1] - a[i][1],
        L = Math.hypot(dx, dy);
      let m = e,
        at = -1;
      for (let k = i + 1; k < j; k++) {
        const u = a[k][0] - a[i][0],
          v = a[k][1] - a[i][1],
          d = L < 1e-6 ? Math.hypot(u, v) : Math.abs(u * dy - v * dx) / L;
        if (d > m) {
          m = d;
          at = k;
        }
      }
      if (at > 0) {
        keep[at] = 1;
        st.push([i, at], [at, j]);
      }
    }
    return a.filter((_, i) => keep[i]);
  };
  p = thin(p, eps);
  while (p.length > PC_MAX_PT) p = thin(p, (eps *= 1.5));
  return N.toString(36) + p.map(q => pcCode(q[0]) + pcCode(q[1])).join('');
}
export function cutUnpack(s: any): { N: number; pts: CutPt[] } | null {
  if (typeof s !== 'string' || !/^[68c](?:[0-9a-z]{4})+$/.test(s) || s.length > PC_MAX_PT * 4 + 1) return null;
  const v = (i: number) => (parseInt(s.slice(i, i + 2), 36) / 1295) * 2 - 1,
    pts: CutPt[] = [];
  for (let i = 1; i < s.length; i += 4) pts.push([v(i), v(i + 2)]);
  return { N: parseInt(s[0], 36), pts };
}

// ---------- 剪 ----------
export function* cutBuild(raw: number[][], N: number): Generator<number, CutArt> {
  const al = Math.PI / N,
    fold = (x: number, y: number) => {
      const r = Math.hypot(x, y);
      let a = Math.atan2(y, x) % (2 * al);
      if (a < 0) a += 2 * al;
      if (a > al) a = 2 * al - a;
      return [r * Math.cos(a), r * Math.sin(a), a, r];
    },
    c2 = Math.cos(2 * al),
    s2 = Math.sin(2 * al);
  let pts = raw.map(p => [+p[0], +p[1]]).filter(p => isFinite(p[0] + p[1])),
    hs = 7;
  for (const p of pts) hs = (Math.imul(hs, 31) + Math.round(p[0] * 220) * 7 + Math.round(p[1] * 220)) | 0;
  const rnd = mul(hs ^ (N * 977));
  // 几乎没走：替他剪一条起手的弧
  let ext = 0;
  for (const p of pts) ext = Math.max(ext, Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]));
  const still = ext < 0.07;
  if (still) {
    const k = rnd() * 0.12;
    pts = Array.from({ length: 61 }, (_, i) => {
      const t = i / 60,
        a = pcMix(-0.05, 1.05, Math.sin(t * Math.PI)) * al,
        r = pcMix(0.3, 0.7 + k * 0.5, t);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
  }
  const rC = N >= 12 ? 0.215 : N >= 8 ? 0.185 : 0.165;
  // 只在中间一小圈打转：把路线整体放大，让它变成花的主体
  const rs = pts.map(p => Math.hypot(p[0], p[1])).sort((a, b) => a - b),
    hi = rs[(rs.length * 0.92) | 0] || 0.01;
  const zoom = hi < 0.55 ? Math.min(5, 0.58 / Math.max(0.05, hi)) : 1;
  pts = pts.map(p => [p[0] * zoom, p[1] * zoom]);
  const path = pcSmooth(pts);
  // 走法的脾气：0 圆润，1 尖锐
  let bend = 0,
    corners = 0;
  for (let i = 3; i < path.length - 3; i++)
    if (path[i][2]) corners++;
    else bend += Math.min(0.5, pcBend(path[i - 3], path[i], path[i], path[i + 3])) / 3;
  const plen = path.length * PC_DS,
    sharp = still ? 0.15 : clamp((corners * 1.5 + 0.5) / (corners * 1.5 + 0.5 + bend * 0.42), 0, 1);
  yield 1;

  // 已经剪开的地方，用一串圆点记着
  const dx: number[] = [],
    dy: number[] = [],
    dw: number[] = [],
    did: number[] = [],
    ds: number[] = [];
  let ids = 0;
  const clear = (px: number, py: number, id = -1, s = 0) => {
    let m = 9;
    const mx = px * c2 + py * s2,
      my = px * s2 - py * c2; // 把问的点翻到隔壁那一瓣，省得翻每个圆点
    for (let i = 0; i < dx.length; i++) {
      if (did[i] === id && Math.abs(ds[i] - s) < 0.13) continue;
      const w = dw[i],
        lim = m + w,
        x = dx[i],
        y = dy[i];
      let d = 9;
      const ax = px - x,
        ay = py - y,
        by = py + y,
        cx = mx - x,
        cy = my - y;
      d = Math.min(ax * ax + ay * ay, ax * ax + by * by, cx * cx + cy * cy);
      if (d < lim * lim) m = Math.sqrt(d) - w;
    }
    return m;
  };
  const add = (x: number, y: number, w: number, id: number, s = 0) => {
    const f = fold(x, y);
    dx.push(f[0]);
    dy.push(f[1]);
    dw.push(w);
    did.push(id);
    ds.push(s);
  };
  const shapes: CutShape[] = [];
  // 沿一条线剪：遇到别的剪口就收尖，太长就断开留一座小桥
  type Run = { p: CutNode[]; f: number[][]; max: number; seen: number; touch?: boolean; side?: number };
  function trace(line: number[][], W: number, o: { min: number; max: number; gap: number }) {
    const res: { p: CutNode[]; id: number; bias: number; poly: CutPoly; teeth?: number; ff?: number[][] }[] = [];
    let cur: Run = null;
    const end = () => {
      const b = cur;
      cur = null;
      if (!b) return;
      const L = (b.p.length - 1) * PC_DS;
      if (L < o.min) return;
      const n = b.p.length;
      for (let k = 0; k < 5; k++)
        for (let i = 1; i < n - 1; i++) b.p[i].w = Math.min(b.p[i].w, (b.p[i - 1].w + b.p[i + 1].w) / 2 + 0.0012);
      b.p.forEach((q, i) => {
        const t = i / (n - 1);
        q.w = Math.max(
          0.0012,
          q.w *
            Math.pow(Math.sin(Math.PI * clamp(pcMix(t, Math.pow(t, 0.8), 1), 0.001, 0.999)), 0.4) *
            Math.min(1, 0.5 + L * 2.6),
        );
      });
      let cv = 0;
      for (let i = 4; i < n - 4; i += 2) {
        const a = b.p[i - 4],
          c = b.p[i],
          e = b.p[i + 4];
        cv += (c.x - a.x) * (e.y - c.y) - (c.y - a.y) * (e.x - c.x) > 0 ? 1 : -1;
      }
      const id = ++ids,
        bias = (n > 12 ? clamp(cv / (n / 2 - 4), -1, 1) : 0) * -0.28;
      b.p.forEach((q, i) => add(q.x, q.y, q.w * 1.12 + (q.c ? 0.012 : 0), id, i * PC_DS));
      res.push({ p: b.p, id, bias, poly: pcRibbon(b.p, bias) });
    };
    for (const q of line) {
      const r = Math.hypot(q[0], q[1]);
      if (r < rC + 0.012 || r > PC_BAND + 0.001) {
        end();
        continue;
      }
      const f = fold(q[0], q[1]),
        edge = Math.min(f[3] * Math.sin(f[2]), f[3] * Math.sin(al - f[2])),
        side = f[2] < al / 2 ? 0 : 1,
        Wm = Math.min(W, r * Math.sin(al) * 0.26, (r - rC) * 0.6 + 0.006, (PC_BAND + 0.012 - r) * 0.6 + 0.005);
      let w = Math.min(Wm, clear(f[0], f[1]) - o.gap);
      const touch = edge < PC_GAP / 2 + w * 1.1;
      if (cur) {
        // 自己绕回来、第二次碰折线都要断开，免得剪出掉下来的孤岛
        for (let i = 0; i < cur.p.length - 12; i += 2) {
          const a = Math.hypot(cur.f[i][0] - f[0], cur.f[i][1] - f[1]) - cur.p[i].w - PC_GAP;
          if (a < w) w = a;
        }
        if (touch && ((!cur.touch && cur.seen) || (cur.touch && cur.side !== side))) w = 0;
      }
      if (w < 0.0042 || (cur && cur.p.length * PC_DS > cur.max)) {
        end();
        continue;
      }
      if (!cur) cur = { p: [], f: [], max: o.max * (0.72 + 0.5 * rnd()), seen: 0 };
      if (touch) {
        cur.seen = 1;
        cur.side = side;
      }
      cur.touch = touch;
      cur.p.push({ x: q[0], y: q[1], w, c: q[2] });
      cur.f.push(f);
    }
    end();
    return res;
  }
  const mine = trace(path, clamp(0.047 - plen * 0.0038, 0.027, 0.042), {
    min: 0.07,
    max: 1,
    gap: clamp(0.01 + plen * 0.002, PC_GAP, 0.02),
  });
  for (const b of mine) shapes.push({ cut: [b.poly], mine: 1 });
  yield 1;

  // 锯齿：沿玩家的剪口一侧剪出一排小尖牙，是窗花最有味道的地方
  for (const b of mine) {
    const n = b.p.length;
    if (n < 22) continue;
    type Tooth = { i: number; q: CutNode; nx: number; ny: number; e: number; tl: number };
    const go = (sd: number) => {
      const out: Tooth[] = [];
      let last: number[] = null;
      for (let i = 6; i < n - 6; i += 3) {
        const q = b.p[i],
          t = i / (n - 1),
          nx = -q.ty * sd,
          ny = q.tx * sd,
          e = q.w * (1 + b.bias * sd),
          fb = fold(q.x, q.y);
        for (let tl = 0.044 * Math.pow(Math.sin(Math.PI * t), 0.5); tl > 0.019; tl *= 0.8) {
          const lx = q.x + nx * (e + tl) + q.tx * tl * 0.35,
            ly = q.y + ny * (e + tl) + q.ty * tl * 0.35,
            f = fold(lx, ly),
            edge = Math.min(f[3] * Math.sin(f[2]), f[3] * Math.sin(al - f[2])),
            mx = q.x + nx * (e + tl / 2),
            my = q.y + ny * (e + tl / 2);
          if (f[3] > PC_BAND || f[3] < rC + 0.01 || edge < PC_GAP / 2 + 0.002) continue;
          if (Math.abs(Math.hypot(f[0] - fb[0], f[1] - fb[1]) - Math.hypot(lx - q.x, ly - q.y)) > 0.002) continue;
          if (clear(f[0], f[1], b.id, i * PC_DS) < PC_GAP) continue;
          // 相邻两颗牙尖要分得开，凹进去的一侧不能并成一团
          if (
            last &&
            (Math.hypot(lx - last[0], ly - last[1]) < 0.021 || Math.hypot(mx - last[2], my - last[3]) < 0.023)
          )
            continue;
          out.push({ i, q, nx, ny, e, tl });
          last = [lx, ly, mx, my];
          break;
        }
      }
      // 不成排的零星几颗不要
      const runs: Tooth[][] = [];
      for (const t of out) {
        const l = runs[runs.length - 1];
        if (l && t.i - l[l.length - 1].i <= 6) l.push(t);
        else runs.push([t]);
      }
      return runs.filter(l => l.length >= 5).flat();
    };
    const A = go(1),
      B = go(-1),
      sum = (a: Tooth[]) => a.reduce((s, t) => s + t.tl, 0);
    const ps = (sum(A) >= sum(B) ? A : B).map(t => {
      const q = t.q,
        h = 0.0076,
        bx = q.x + t.nx * t.e * 0.55,
        by = q.y + t.ny * t.e * 0.55,
        mx = q.x + t.nx * (t.e + t.tl * 0.5) + q.tx * t.tl * 0.06,
        my = q.y + t.ny * (t.e + t.tl * 0.5) + q.ty * t.tl * 0.06,
        lx = q.x + t.nx * (t.e + t.tl) + q.tx * t.tl * 0.35,
        ly = q.y + t.ny * (t.e + t.tl) + q.ty * t.tl * 0.35;
      add(mx, my, 0.004, b.id, t.i * PC_DS);
      add(lx, ly, 0.002, b.id, t.i * PC_DS);
      return [
        [bx - q.tx * h * 1.3, by - q.ty * h * 1.3],
        [mx - q.tx * h * 0.75, my - q.ty * h * 0.75],
        [lx, ly],
        [mx + q.tx * h * 0.75, my + q.ty * h * 0.75],
        [bx + q.tx * h * 1.3, by + q.ty * h * 1.3],
      ];
    });
    if (ps.length) shapes.push({ cut: ps, teeth: 1 });
    yield 1;
  }

  // ---------- 传统纹样填空：有上限，别抢了玩家的线条 ----------
  const half = (al * (PC_BAND ** 2 - rC ** 2)) / 2,
    own = shapes.reduce((s, q) => s + q.cut.reduce((a, p) => a + pcArea(p), 0), 0);
  let room = Math.max(own * PC_FIX.fill, half * PC_FIX.floor - own);
  const leaf = (x: number, y: number, a: number, L: number, w: number, kind: string, curve = 0): CutNode[] =>
    Array.from({ length: 23 }, (_, i) => {
      const t = i / 22,
        prof =
          kind === 'drop'
            ? Math.pow(Math.sin(Math.PI * Math.pow(t, 1.55)), 0.85)
            : kind === 'gem'
              ? 1 - Math.abs(t * 2 - 1) ** 1.12
              : Math.pow(Math.sin(Math.PI * t), 0.9),
        u = (t - 0.5) * L,
        v = curve * L * (1 - (2 * t - 1) ** 2);
      return {
        x: x + Math.cos(a) * u - Math.sin(a) * v,
        y: y + Math.sin(a) * u + Math.cos(a) * v,
        w: Math.max(0.0008, w * (prof || 0)),
      };
    });
  const fits = (b: CutNode[], axis: boolean) => {
    for (let i = 1; i < b.length; i += 3) {
      const q = b[i],
        f = fold(q.x, q.y);
      if (f[3] < rC + 0.008 + q.w * 0.5 || f[3] > PC_BAND - q.w * 0.3) return false;
      const e0 = f[3] * Math.sin(f[2]),
        e1 = f[3] * Math.sin(al - f[2]);
      if ((axis ? Math.max(e0, e1) : Math.min(e0, e1)) < q.w + PC_GAP / 2) return false;
      if (clear(f[0], f[1]) < q.w + PC_FIX.shy) return false;
    }
    return true;
  };
  const place = (b: CutNode[], big: boolean) => {
    const id = ++ids,
      poly = pcRibbon(b),
      wm = Math.max(...b.map(q => q.w)),
      s: CutShape = { cut: [poly] };
    b.forEach((q, i) => i % 2 || add(q.x, q.y, q.w, id));
    let a = pcArea(poly);
    if (big && wm > 0.026) {
      // 大花瓣里留一片连着根的小花瓣
      const wi = (wm - 0.0125) / wm,
        n = b.length - 1,
        k = b.map((_, i) => {
          const j = 0.86 * i,
            p = b[j | 0],
            c = b[Math.min(n, (j | 0) + 1)],
            u = j - (j | 0),
            t = i / n;
          return {
            x: pcMix(p.x, c.x, u),
            y: pcMix(p.y, c.y, u),
            w: Math.max(t < 0.3 ? 0.007 : 0.0008, b[i].w * wi),
          };
        });
      s.keep = [pcRibbon(k)];
      a -= pcArea(s.keep[0]);
    }
    shapes.push(s);
    room -= big ? a / 2 : a; // 折线上的花瓣有一半在隔壁
  };
  const kinds =
    sharp > 0.62 ? ['gem', 'gem', 'leaf'] : sharp > 0.4 ? ['leaf', 'gem', 'drop'] : ['drop', 'drop', 'leaf'];
  // 折线上的花瓣
  const axes = rnd() < 0.5 ? [0, al] : [al, 0];
  for (const L of [0.3, 0.24, 0.19, 0.15, 0.12, 0.09]) {
    for (const a of axes)
      for (let r = PC_BAND - L / 2 - 0.004; r > rC + L / 2 + 0.01 && room > 0; r -= 0.014)
        for (const k of L > 0.2 ? [0.3, 0.22] : [0.34, 0.24, 0.16]) {
          if (L * L * k * 0.36 > room) continue;
          const b = leaf(r * Math.cos(a), r * Math.sin(a), a, L, L * k, kinds[((L * 100 + (a ? 1 : 0)) % 3) | 0]);
          if (fits(b, true)) {
            place(b, true);
            break;
          }
        }
    yield 1;
  }
  // 其余空处：月牙、柳叶，最后是小圆孔
  const cand: number[][] = [];
  for (let r = rC + 0.02; r < PC_BAND; r += 0.021) {
    const m = Math.max(2, Math.ceil((r * al) / 0.021));
    for (let i = 0; i < m; i++) {
      const a = ((i + 0.5) / m) * al;
      cand.push([r * Math.cos(a), r * Math.sin(a), rnd()]);
    }
  }
  cand.sort((a, b) => a[2] - b[2]);
  const flow = mine.map(b =>
    b.p
      .filter((_, i) => i % 3 === 0)
      .map((q, i, l) => {
        const u = l[Math.min(l.length - 1, i + 1)],
          v = l[Math.max(0, i - 1)],
          F = fold(q.x, q.y),
          U = fold(u.x, u.y),
          V = fold(v.x, v.y);
        return [F[0], F[1], Math.atan2(U[1] - V[1], U[0] - V[0])];
      }),
  );
  const dirAt = (x: number, y: number) => {
    let m = 0.09,
      t = Math.atan2(y, x) + 1.2;
    for (const l of flow)
      for (const f of l) {
        const d = (f[0] - x) ** 2 + (f[1] - y) ** 2;
        if (d < m) {
          m = d;
          t = f[2];
        }
      }
    return t;
  };
  for (const L of [0.155, 0.12, 0.092]) {
    for (let i = 0; i < cand.length && room > 0; i++) {
      const c = cand[i];
      if (i % 40 === 39) yield 1;
      if (clear(c[0], c[1]) < PC_FIX.shy + L * 0.1) continue;
      const a0 = dirAt(c[0], c[1]);
      out: for (const da of [0, 0.4, -0.4, 0.8, -0.8])
        for (const [k, cv] of sharp > 0.62
          ? [
              [0.17, 0],
              [0.12, 0],
            ]
          : [
              [0.17, 0.12],
              [0.17, -0.12],
              [0.12, 0.15],
            ]) {
          const b = leaf(c[0], c[1], a0 + da, L, L * k, sharp > 0.62 ? 'gem' : 'leaf', cv);
          if (fits(b, false)) {
            place(b, false);
            break out;
          }
        }
    }
    yield 1;
  }
  const dots: number[][] = [];
  for (const s of [0.017, 0.013])
    for (const c of cand) {
      if (room <= 0 || dots.length >= 9) break;
      const r = Math.hypot(c[0], c[1]),
        a = Math.atan2(c[1], c[0]),
        e = Math.min(r * Math.sin(a), r * Math.sin(al - a));
      if (e < s + PC_GAP * 0.6 || r - s < rC + 0.008 || r + s > PC_BAND + 0.004) continue;
      if (clear(c[0], c[1]) < s + PC_FIX.shy) continue;
      add(c[0], c[1], s, ++ids);
      dots.push([c[0], c[1], s]);
      room -= Math.PI * s * s;
    }
  shapes.push({ dots });
  yield 1;

  // 每一格离最近的剪口多远：法阵靠它判断妖怪踩没踩在剪开的地方
  const [nx, ny] = PC_NEAR,
    near = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) / nx,
        y = ((j + 0.5) / ny) * 0.52,
        r = Math.hypot(x, y);
      near[j * nx + i] = Math.min(Math.max(0, r - rC * 0.8), clear(x, y));
    }
    if (j % 6 === 5) yield 1;
  }
  return { N, al, rC, shapes, sharp, corners, plen, still, zoom, near, ...pcOrnament(N, al, rC, sharp, rnd) };
}
// 某一点离剪口多远；花边那一圈算纸
export function cutNear(c: CutArt, x: number, y: number) {
  const r = Math.hypot(x, y);
  if (r >= 1) return 9;
  let a = Math.atan2(y, x) % (2 * c.al);
  if (a < 0) a += 2 * c.al;
  if (a > c.al) a = 2 * c.al - a;
  const [nx, ny] = PC_NEAR,
    i = Math.min(nx - 1, (r * Math.cos(a) * nx) | 0),
    j = Math.min(ny - 1, ((r * Math.sin(a)) / 0.52) * ny) | 0;
  return c.near[j * nx + i];
}

// 花边、花心、外轮廓
function pcOrnament(N: number, al: number, rC: number, sharp: number, rnd: () => number) {
  const pol = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)],
    deco: CutPoly[] = [],
    dots: number[][] = [],
    m = { 6: 4, 8: 3, 12: 2 }[N] || 3,
    st = (2 * al) / m,
    spike = sharp > 0.62,
    soft = sharp < 0.4;
  const outline = (a: number) => {
    const v = Math.abs(((((a / st) % 1) + 1.5) % 1) - 0.5) * 2, // 0 在尖上，1 在谷里
      small = spike ? 1 - v : soft ? Math.sqrt(Math.max(0, 1 - v * v)) : 1 - Math.pow(v, 1.5);
    return 0.888 + 0.046 * (Math.cos(a * N) * 0.5 + 0.5) + (spike ? 0.064 : 0.054) * small;
  };
  const leafP = (r0: number, r1: number, a: number, w: number, kind: string) =>
    pcRibbon(
      Array.from({ length: 19 }, (_, i) => {
        const t = i / 18,
          r = pcMix(r0, r1, t),
          k =
            kind === 'gem'
              ? 1 - Math.abs(t * 2 - 1)
              : Math.pow(Math.sin(Math.PI * t ** (kind === 'drop' ? 1.5 : 1)), 0.85);
        return { x: r * Math.cos(a), y: r * Math.sin(a), w: Math.max(0.0008, w * (k || 0)) };
      }),
    );
  const kind = spike ? 'gem' : soft ? 'drop' : 'leaf',
    tw = Math.min(0.034, st * 0.2);
  // 每个小花瓣：中间一滴，两边各一撇
  for (let i = 0; i <= m; i++) {
    const a = i * st;
    if (a <= al + 1e-6) deco.push(leafP(0.862, outline(a) - 0.02, a, tw, kind));
    for (const s of [-1, 1]) {
      const b = a + s * st * 0.29;
      if (b >= 0 && b <= al) deco.push(leafP(0.866, outline(b) - 0.018, b + s * st * 0.015, tw * 0.42, 'leaf'));
    }
    const c = (i + 0.5) * st;
    if (c <= al + 1e-6) dots.push([...pol(0.878, c), 0.0088]);
  }
  // 一圈锯齿
  const tn = Math.round((2 * al * 0.83) / 0.034),
    ts = (2 * al) / tn;
  for (let i = 0; i * ts <= al + 1e-6; i++) {
    const a = i * ts;
    if (!soft) deco.push([pol(0.819, a - ts * 0.33), pol(0.819, a + ts * 0.33), pol(0.848, a)]);
    else
      deco.push(
        Array.from({ length: 9 }, (_, k) =>
          pol(0.819 + 0.027 * Math.sin((Math.PI * k) / 8), a + (k / 8 - 0.5) * ts * 0.68),
        ),
      );
  }
  // 花心
  const v = (rnd() * 3) | 0,
    fit = (r: number) => r * Math.sin(al);
  if (v === 0 || N >= 12) {
    // 梅花心
    deco.push(leafP(0.05, rC - 0.012, 0, Math.min(0.03, fit(rC * 0.68) - 0.007), spike ? 'gem' : 'drop'));
    dots.push([...pol(rC - 0.012, al), Math.min(0.0085, fit(rC) * 0.4)], [0, 0, 0.024]);
  } else if (v === 1) {
    // 铜钱心
    const q = 0.036;
    if (N % 4) dots.push([0, 0, 0.03]);
    else
      deco.push([
        [q, 0],
        [0, q],
        [-q, 0],
        [0, -q],
      ]);
    deco.push(leafP(0.066, rC - 0.03, al, Math.min(0.02, fit(0.11) - 0.007), 'leaf'));
    deco.push(leafP(0.085, rC - 0.006, 0, Math.min(0.022, fit(0.13) - 0.0085), spike ? 'gem' : 'drop'));
  } else {
    // 星心
    deco.push(Array.from({ length: N * 2 }, (_, i) => pol(i % 2 ? 0.026 : 0.062, (i * TAU) / (N * 2) + al)));
    deco.push(leafP(0.078, rC - 0.008, 0, Math.min(0.026, fit(0.125) - 0.007), spike ? 'gem' : 'leaf'));
    dots.push([...pol(rC - 0.02, al), Math.min(0.009, fit(rC) * 0.35)]);
  }
  return { deco, decoDots: dots, outline };
}

const PC_NUM: Record<number, string> = { 6: '六', 8: '八', 12: '十二' };
export const cutNum = (N: number) => PC_NUM[N] || String(N);
// 名字：按走法来
export function cutName(c: CutArt) {
  const n = cutNum(c.N);
  if (c.still) return '一步生花';
  if (c.sharp > 0.62) return c.corners > 3 ? `${n}角雪花` : `${n}方剑花`;
  if (c.sharp < 0.4) return c.plen > 2.6 ? `${n}瓣牡丹` : `${n}瓣梅花`;
  return `${n}面来风`;
}
export const cutPolyPath = (P: Path2D, p: CutPoly) => {
  P.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) P.lineTo(p[i][0], p[i][1]);
  P.closePath();
};
