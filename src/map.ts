// 地图：注册表，加上所有带障碍的地图共用的规则——主角贴着岸滑、落水送上岸、妖怪绕路（流场）、小怪落水、掉落和摊位挪到岸上。
// P.map 是当前地图的键，空串是老家院子，老地图不进这个文件的任何逻辑。每张图自己的地形写在 map-xxx.ts，绘制在 map-xxx-draw.ts。
import { P, E, GEM, OB, T, H, W } from './state';
import { clamp, TAU } from './util';
import { size, say, pw } from './stats';
import { hurt } from './combat';
import { edge } from './spawn';
import { waterMap } from './map-water';
import { townMap } from './map-town';
import { changanMap } from './map-changan';

export type MapDef = {
  n: string;
  // 离走不过去的地方还有多远：正数能走，负数是已经在里面。(x, y) 是脚底的位置
  sd: (x: number, y: number) => number;
  start: () => void;
  step: (dt: number) => void; // 每帧一次，机关和特效
  boss: (b: any, dt: number) => void; // Boss 不绕路，路过地形时做什么
  splash: (x: number, y: number, big: number) => void;
  edgeAt?: (x: number, y: number) => [number, number] | null; // 顶着岸走时往哪边偏能找到路口
  ground: (cx: number, cy: number) => void;
  glow: (cx: number, cy: number) => void;
  top: () => void;
  lights: (add: (x: number, y: number, r: number, a: number, red?: any) => void) => void;
  noLamp: (x: number, y: number, w: number) => boolean; // 院灯别立在这里
  // 下面这些不是每张图都有
  // 有边界的图才有。下面三个配合着用，见 map-changan.ts
  pull?: (x: number, y: number, pad: number) => [number, number]; // 落在城外、或者一大片进不去的地方里，拉到最近能走的边上
  lion?: [number, number]; // 开局的石狮子离出生点左右、上下多远；不写就和老地图一样
  mini?: () => void; // 小地图：hud() 每帧叫一次，自己掌握多久画一回
  open?: () => void; // 展开大地图，按 G 或点小地图
  solid?: (x: number, y: number) => number; // 翻滚也穿不过去的地方，算法和 sd 一样
  wet?: (x: number, y: number) => boolean; // 既有水又有墙的图：这里是不是水，不是就不会掉下去
  dry?: boolean; // 没有水：小怪被打退只会撞停，不会掉下去
  hush?: (k: string) => boolean; // 这件武器现在不让开火
  stop?: () => void; // 换场时把人和特效收走
  chip?: (icon: (k: string) => string) => string; // 顶栏的小牌子
  list?: () => any[]; // 和主角、妖怪一起按前后排着画的东西，每样带上 mapo: 1
  put?: (o: any) => void;
  screen?: (cx: number, cy: number) => void; // 屏幕层
  row?: (y: number, half: number) => void; // 火车和巡游队横穿时，过不去的地方铺上板
};
// 加新地图：写好 MapDef，在这里登记，练功房会自动多一个按钮
export const MAPS: Record<string, () => MapDef> = {
  water: () => waterMap,
  town: () => townMap,
  changan: () => changanMap,
};
export const MAP_N = { '': '老家院子', water: '江南水乡', town: '现代小区', changan: '长安上元夜' };
export const MAP_TIP = {
  water: '妖怪过不了河，要绕桥；你翻滚能跳过去。把小怪打进河里，把灯船打炸',
  town: '花坛和车挡妖怪，你翻滚能过去。炸响汽车能震晕妖怪，可爆竹烟花放多了，物业会来',
  changan:
    '照唐代长安缩小的棋盘城。坊墙和水渠你翻滚能过去，妖怪得绕坊门和桥。站在金鱼灯下慢慢回血。按 G 或点小地图看全城',
};
export const mapNorm = (k: any): string => (typeof k === 'string' && Object.hasOwn(MAPS, k) ? k : '');
export const mapNow = (): MapDef => MAPS[P.map]();
// 武器开火前问一次；老地图不走到这里
export const mapHush = (k: string) => !!mapNow().hush?.(k);
export const mapStop = () => P?.map && mapNow().stop?.();

// 共用的数值
export const MAPC = {
  pad: 9, // 主角脚底离岸至少多远
  foot: 27, // 主角脚底在中心下面多少
  hopSp: 430, // 落水后送上岸的速度
  hopMin: 0.14,
  hopFront: 76, // 前方这么近有岸，就送到前面
  hopInv: 0.35, // 上岸后再保护多久
  assist: 0.75, // 正对着岸走、桥就在旁边时，往桥那边带的速度比例
  // 小怪落水
  fallV: 42, // 被打退的速度朝水里有这么大才会掉下去
  fallD: 7, // 进水这么深算掉下去
  fallIn: 36, // 往水里漂到离岸这么远
  fallSec: 1.7, // 在水里待几秒
  fallOut: 0.4, // 最后这一段是爬上岸
  fallHp: 0.3, // 掉多少比例的最大血量
  // 流场
  cell: 36,
  n: 55, // 边长几格，要盖住 enemies() 里重新出怪的距离
  gap: 13, // 走路时离岸至少多远
  every: 0.2,
  lane: 78, // 过桥时左右错开多宽
  lost: 3, // 找不到路多少秒后换个地方出现
};
export const mapNew = () => ({
  hop: null as null | { x0: number; y0: number; x1: number; y1: number; t: number; l: number },
  ft: 0, // 离下次更新流场还有多久
  said: 0,
  falls: 0, // 本局几只小怪落过水
  warps: 0, // 本局有几只找不到路、换了地方
});
export function mapStart(k: string) {
  P.map = mapNorm(k);
  if (!P.map) return;
  P.mp = mapNew();
  ffReset();
  mapNow().start();
}

// ---------- 找能站的地方 ----------
export const footOf = e => (e.boss ? e.r : e.r * 0.75);
export const mapFlies = e => e.k === 'bat' || e.k === 'ghost';
export const mapSd = (x: number, y: number) => mapNow().sd(x, y);
// 离 (x, y) 不远、能站的点：已经能站就原样返回；否则挑近的，差不多近时挑靠近玩家的一侧
export function mapPut(x: number, y: number, pad = 18, own = 0.3): [number, number] {
  const { sd, pull } = mapNow();
  if (pull) [x, y] = pull(x, y, pad);
  if (sd(x, y) >= pad) return [x, y];
  let best = 1e9,
    bx = x,
    by = y;
  for (let r = 8; r < 420 && r < best; r += r < 150 ? 8 : 24)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        px = x + Math.cos(a) * r,
        py = y + Math.sin(a) * r,
        q = r + own * Math.hypot(px - P.x, py - P.y);
      if (q < best && sd(px, py) >= pad) {
        best = q;
        bx = px;
        by = py;
      }
    }
  return [bx, by];
}
// 有边界的图：这一点在不在城里（一大片进不去的地方也不算）。没有边界的图到处都算
export function mapIn(x: number, y: number, m = 20) {
  const d = P.map && mapNow();
  if (!d || !d.pull) return true;
  const [a, b] = d.pull(x, y, m);
  return a === x && b === y;
}
// 给摆东西的地方用：老地图原样返回
export function mapAt<O extends { x: number; y: number }>(o: O, pad = 34): O {
  if (P.map) [o.x, o.y] = mapPut(o.x, o.y, pad);
  return o;
}
// 横穿整个画面的一条（铁轨、巡游队）：在附近挑一行最不碍事的
export function mapRow(y: number, half = 20, span = 260) {
  if (!P.map) return y;
  const sd = mapNow().sd;
  let best = 1e9,
    at = y;
  for (let o = 0; o <= span; o += 20)
    for (const d of o ? [-1, 1] : [1]) {
      let q = o * 0.012;
      for (let x = P.x - W / 2 - 60; x <= P.x + W / 2 + 60; x += 40) if (sd(x, y + o * d) < half) q++;
      if (q < best) {
        best = q;
        at = y + o * d;
      }
    }
  return at;
}
// 摊开一大片的东西（满院写福）：挪一挪，让这些点尽量都踩得到
export function mapFit(x: number, y: number, pts: number[][], span = 260): [number, number] {
  if (!P.map) return [x, y];
  const sd = mapNow().sd;
  let best = 1e9,
    at: [number, number] = [x, y];
  for (let b = -span; b <= span; b += 40)
    for (let a = -span; a <= span; a += 40) {
      let q = Math.hypot(a, b) * 0.004;
      for (const p of pts) if (sd(x + a + p[0], y + b + p[1]) < 12) q++;
      if (q < best) {
        best = q;
        at = [x + a, y + b];
      }
    }
  return at;
}
// 朝着能走的方向的单位向量
const gOut = [0, 0];
function gradAt(sd: MapDef['sd'], x: number, y: number) {
  const a = sd(x + 2, y) - sd(x - 2, y),
    b = sd(x, y + 2) - sd(x, y - 2),
    m = Math.hypot(a, b);
  gOut[0] = m > 1e-6 ? a / m : 0;
  gOut[1] = m > 1e-6 ? b / m : -1;
  return gOut;
}

// ---------- 主角 ----------
const mapInv = (sec: number) => (P.inv = Math.max(P.inv, sec));
// 落水：前面不远有岸就往前送，否则送到最近的岸
function hopStart(sd: MapDef['sd'], fx: number, fy: number) {
  const m = Math.hypot(P.dx, P.dy) || 1,
    ux = P.dx / m,
    uy = P.dy / m,
    pad = MAPC.pad + 5;
  const d0 = mapNow();
  let tx = 0,
    ty = 0,
    ok = false;
  for (let s = 4; s <= MAPC.hopFront; s += 4) {
    if (d0.solid && d0.solid(fx + ux * s, fy + uy * s) < 0) break; // 前面是楼，不往那边跳
    if (sd(fx + ux * s, fy + uy * s) >= pad) {
      tx = fx + ux * s;
      ty = fy + uy * s;
      ok = true;
      break;
    }
  }
  if (!ok) [tx, ty] = mapPut(fx, fy, pad, 0);
  const d = Math.hypot(tx - fx, ty - fy);
  P.mp.hop = { x0: P.x, y0: P.y, x1: P.x + tx - fx, y1: P.y + ty - fy, t: 0, l: MAPC.hopMin + d / MAPC.hopSp };
  mapInv(P.mp.hop.l + MAPC.hopInv);
  mapNow().splash(fx, fy, 1);
}
function heroWalls(d: MapDef, dt: number) {
  const M0 = P.mp,
    f = MAPC.foot * size(),
    h = M0.hop;
  if (P.dash > 0) {
    M0.hop = null; // 二连翻：在水上又翻起来，接着飞
    // 楼和城墙翻不过去：推出来，顺着墙滑
    if (d.solid)
      for (let i = 0; i < 4; i++) {
        const w = d.solid(P.x, P.y + f);
        if (w >= MAPC.pad) break;
        const [nx, ny] = gradAt(d.solid, P.x, P.y + f);
        P.x += nx * (MAPC.pad - w + 0.01);
        P.y += ny * (MAPC.pad - w + 0.01);
      }
    return;
  }
  if (h) {
    h.t += dt;
    const q = clamp(h.t / h.l, 0, 1),
      e = 1 - (1 - q) * (1 - q);
    P.x = h.x0 + (h.x1 - h.x0) * e;
    P.y = h.y0 + (h.y1 - h.y0) * e;
    P.vx = P.vy = 0;
    if (q >= 1) {
      M0.hop = null;
      d.splash(P.x, P.y + f, 0.45);
    }
    return;
  }
  let s = d.sd(P.x, P.y + f);
  if (s >= MAPC.pad) return;
  if (s < -7) return hopStart(d.sd, P.x, P.y + f);
  // 贴着岸：沿最近的方向推出来，切向的速度留着，自然就滑过去了
  let room = (Math.hypot(P.vx, P.vy) + 220) * dt;
  for (let i = 0; i < 3 && s < MAPC.pad && room > 0; i++) {
    const [nx, ny] = gradAt(d.sd, P.x, P.y + f),
      k = Math.min(room, MAPC.pad - s + 0.01);
    P.x += nx * k;
    P.y += ny * k;
    room -= k;
    if (!i && P.walk) {
      // 正对着岸顶着走，桥又在旁边：往桥口带一把
      const v = Math.hypot(P.vx, P.vy) || 1,
        into = -(P.vx * nx + P.vy * ny) / v,
        to = into > 0.8 && d.edgeAt?.(P.x, P.y + f);
      if (to) {
        P.x += to[0] * v * MAPC.assist * dt;
        P.y += to[1] * v * MAPC.assist * dt;
      }
    }
    s = d.sd(P.x, P.y + f);
  }
}

// ---------- 流场：从玩家往外铺，全场共用 ----------
const FN = MAPC.n,
  FF = {
    x: 0, // 左上角是第几格
    y: 0,
    ok: false,
    cost: new Int32Array(FN * FN),
    par: new Int32Array(FN * FN), // 往玩家走的下一格
    see: new Int8Array(FN * FN), // 看得见玩家：0 没算，1 是，2 否
    wx: new Float32Array(FN * FN), // 看不见时先往哪走
    wy: new Float32Array(FN * FN),
    way: new Uint8Array(FN * FN),
    // 地形不会变（除了桥），按世界格子循环着记，走动时只补新露出来的那一条
    wall: new Uint8Array(FN * FN),
    kx: new Int32Array(FN * FN),
    ky: new Int32Array(FN * FN),
  };
export function ffReset() {
  FF.ok = false;
  FF.kx.fill(1e9);
}
// 桥塌了或架好了：下一帧就重算
export function mapDirty() {
  FF.kx.fill(1e9);
  P.mp.ft = 0;
}
const mod = (a: number) => ((a % FN) + FN) % FN;
const FD = [
  [1, 0, 5],
  [-1, 0, 5],
  [0, 1, 5],
  [0, -1, 5],
  [1, 1, 7],
  [1, -1, 7],
  [-1, 1, 7],
  [-1, -1, 7],
];
const FB: number[][] = Array.from({ length: 8 }, () => []);
const ffWall = new Uint8Array(FN * FN); // 这一次用的，按窗口排好
function ffBuild(sd: MapDef['sd']) {
  const C = MAPC.cell,
    h = P.mp.hop,
    px = h ? h.x1 : P.x,
    py = (h ? h.y1 : P.y) + MAPC.foot * size();
  FF.x = Math.floor(px / C) - (FN >> 1);
  FF.y = Math.floor(py / C) - (FN >> 1);
  for (let j = 0; j < FN; j++)
    for (let i = 0; i < FN; i++) {
      const X = FF.x + i,
        Y = FF.y + j,
        k = mod(Y) * FN + mod(X);
      if (FF.kx[k] !== X || FF.ky[k] !== Y) {
        FF.kx[k] = X;
        FF.ky[k] = Y;
        FF.wall[k] = sd((X + 0.5) * C, (Y + 0.5) * C) < MAPC.gap ? 1 : 0;
      }
      ffWall[j * FN + i] = FF.wall[k];
    }
  FF.cost.fill(1e9);
  FF.see.fill(0);
  FF.way.fill(0);
  const s = ffFree(px, py, false);
  FF.ok = s >= 0;
  if (s < 0) return;
  // 按距离分桶的最短路
  for (const b of FB) b.length = 0;
  FF.cost[s] = 0;
  FF.par[s] = s;
  FB[0].push(s);
  for (let c = 0, idle = 0; idle < 8; c++) {
    const b = FB[c & 7];
    if (!b.length) {
      idle++;
      continue;
    }
    idle = 0;
    for (let q = 0; q < b.length; q++) {
      const k = b[q];
      if (FF.cost[k] !== c) continue;
      const i = k % FN,
        j = (k / FN) | 0;
      for (const [a, d, w] of FD) {
        const x = i + a,
          y = j + d,
          o = y * FN + x;
        if (x < 0 || y < 0 || x >= FN || y >= FN || ffWall[o] || FF.cost[o] <= c + w) continue;
        if (a && d && (ffWall[j * FN + x] || ffWall[y * FN + i])) continue;
        FF.cost[o] = c + w;
        FF.par[o] = k;
        FB[(c + w) & 7].push(o);
      }
    }
    b.length = 0;
  }
}
// 离 (x, y) 最近、中间不隔水的能走的格子；reach 为真还要求通得到玩家
function ffFree(x: number, y: number, reach = true) {
  const C = MAPC.cell,
    i = Math.floor(x / C) - FF.x,
    j = Math.floor(y / C) - FF.y,
    sd = mapNow().sd;
  let best = 1e9,
    at = -1;
  for (let b = Math.max(0, j - 2); b <= Math.min(FN - 1, j + 2); b++)
    for (let a = Math.max(0, i - 2); a <= Math.min(FN - 1, i + 2); a++) {
      const k = b * FN + a;
      if (ffWall[k] || (reach && FF.cost[k] >= 1e9)) continue;
      const cx = (FF.x + a + 0.5) * C,
        cy = (FF.y + b + 0.5) * C,
        q = Math.hypot(cx - x, cy - y);
      if (q < best && sd((x + cx) / 2, (y + cy) / 2) > 0 && sd(x + (cx - x) * 0.25, y + (cy - y) * 0.25) > -2) {
        best = q;
        at = k;
      }
    }
  return at;
}
// 两格之间的直线上有没有水
function ffLine(a: number, b: number) {
  const ax = a % FN,
    ay = (a / FN) | 0,
    dx = (b % FN) - ax,
    dy = ((b / FN) | 0) - ay,
    n = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
  for (let i = 1; i < n; i++)
    if (ffWall[Math.round(ay + (dy * i) / n) * FN + Math.round(ax + (dx * i) / n)]) return false;
  return true;
}
function ffWay(k: number, me: number) {
  if (FF.way[k]) return;
  FF.way[k] = 1;
  let far = k;
  // 沿路往前看，直线走得到的最远那格就是眼下的目标
  for (let q = FF.par[k], n = 0; n < 60; n++) {
    if (!ffLine(k, q)) break;
    far = q;
    if (q === me || FF.par[q] === q) break;
    q = FF.par[q];
  }
  FF.wx[k] = (FF.x + (far % FN) + 0.5) * MAPC.cell;
  FF.wy[k] = (FF.y + ((far / FN) | 0) + 0.5) * MAPC.cell;
}
// 这只妖怪该往哪走：同一块地上直奔玩家，隔着河就去桥头。返回的向量和 (dx, dy) 一样长。共用一个数组，马上取走
const steer = [0, 0];
export function mapSteer(e, dx: number, dy: number, m: number) {
  steer[0] = dx;
  steer[1] = dy;
  if (!FF.ok || mapFlies(e) || e.wet > 0) return steer;
  const C = MAPC.cell,
    fx = e.x,
    fy = e.y + footOf(e),
    i = Math.floor(fx / C) - FF.x,
    j = Math.floor(fy / C) - FF.y;
  if (i < 0 || j < 0 || i >= FN || j >= FN) return steer;
  let k = j * FN + i;
  const wall = ffWall[k];
  if (wall) k = ffFree(fx, fy);
  if (k < 0 || FF.cost[k] >= 1e9) {
    e.lost = (e.lost || 0) + 1 / 60;
    return steer;
  }
  e.lost = 0;
  if (e.snag > T || wall) {
    // 刚蹭到岸角：一格一格走。直着去下一格会碰到水，就先回本格中间，免得顶着桥栏杆不动
    const nx = (FF.x + (FF.par[k] % FN) + 0.5) * C - fx,
      ny = (FF.y + ((FF.par[k] / FN) | 0) + 0.5) * C - fy,
      q = e.el > 2 ? 8 : 4,
      clear =
        mapSd(fx + nx * 0.2, fy + ny * 0.2) > q &&
        mapSd(fx + nx * 0.45, fy + ny * 0.45) > q &&
        mapSd(fx + nx * 0.75, fy + ny * 0.75) > q,
      to = clear ? FF.par[k] : k,
      ax = clear ? nx : (FF.x + (k % FN) + 0.5) * C - fx,
      ay = clear ? ny : (FF.y + ((k / FN) | 0) + 0.5) * C - fy,
      n = Math.hypot(ax, ay) || 1;
    if (to !== FF.par[to]) {
      steer[0] = (ax / n) * m;
      steer[1] = (ay / n) * m;
      return steer;
    }
  }
  const me = (FN >> 1) * FN + (FN >> 1);
  if (!FF.see[k]) FF.see[k] = ffLine(k, me) ? 1 : 2;
  if (FF.see[k] === 1 && !wall) return steer;
  ffWay(k, me);
  let tx = FF.wx[k] - fx,
    ty = FF.wy[k] - fy;
  const d = Math.hypot(tx, ty) || 1;
  // 各走各的道，别全挤在桥角上；快到拐角才错开，错到水里就不错
  const off = (((e.id * 0.618) % 1) - 0.5) * MAPC.lane,
    ox = FF.wx[k] - (ty / d) * off,
    oy = FF.wy[k] + (tx / d) * off;
  if (mapSd(ox, oy) > MAPC.gap) {
    tx = ox - fx;
    ty = oy - fy;
  }
  const l = Math.hypot(tx, ty) || 1;
  steer[0] = (tx / l) * m;
  steer[1] = (ty / l) * m;
  return steer;
}

// ---------- 自己走路的角色：物业、小毛贼、红包怪、亲戚 ----------
// 前面挡住了就顺着边走；往哪边绕要记住一小会儿，不然会在墙前来回晃
const turn = [0, 0];
export function mapTurn(o, vx: number, vy: number) {
  turn[0] = vx;
  turn[1] = vy;
  const v = Math.hypot(vx, vy);
  if (!P.map || !v) return turn;
  const sd = mapNow().sd,
    x = o.x + (vx / v) * 14,
    y = o.y + footOf(o) + (vy / v) * 14;
  if (sd(x, y) >= 10) return turn;
  const [nx, ny] = gradAt(sd, x, y);
  if (vx * nx + vy * ny >= 0) return turn;
  const side = Math.sign(vy * nx - vx * ny) || 1;
  if (!(o.wt > T && o.wt < T + 1)) o.wd = side;
  o.wt = T + 0.4;
  turn[0] = -ny * o.wd * v;
  turn[1] = nx * o.wd * v;
  return turn;
}
// 朝 (x, y) 走一步；me 为真表示目标是玩家，跟妖怪一样按流场绕路
export function mapGo(o, x: number, y: number, v: number, dt: number, me = false) {
  let dx = x - o.x,
    dy = y - o.y;
  const m = Math.hypot(dx, dy) || 1,
    k = Math.min(v * dt, m);
  if (P.map) {
    o.r ??= 24;
    o.id ??= 1;
    if (me) [dx, dy] = mapSteer(o, dx, dy, m);
    [dx, dy] = mapTurn(o, dx, dy);
  }
  o.x += (dx / m) * k;
  o.y += (dy / m) * k;
  if (P.map) mapOut(o, 5, 300 * dt);
}
// 已经在走不过去的地方：往外推，一次最多 room 远
export function mapOut(o, pad: number, room: number, f = footOf(o)) {
  const sd = mapNow().sd,
    s = sd(o.x, o.y + f);
  if (s >= pad) return false;
  const [nx, ny] = gradAt(sd, o.x, o.y + f),
    k = Math.min(pad - s, room);
  o.x += nx * k;
  o.y += ny * k;
  o.snag = T + 0.7;
  return true;
}

// ---------- 妖怪和水 ----------
const canFall = (d: MapDef, e) => !d.dry && !(e.el > 2) && (e.k === 'nian' || e.k === 'stone' || e.k === 'bomber');
function wetStart(d: MapDef, e) {
  e.wet = MAPC.fallSec;
  e.wx0 = e.x;
  e.wy0 = e.y;
  // 爬回原来那边的岸
  const [bx, by] = mapPut(e.lx ?? e.x, (e.ly ?? e.y) + footOf(e), 12, 0);
  e.bx = bx;
  e.by = by - footOf(e);
  // 往河心漂：离岸 fallIn 的地方
  const [nx, ny] = gradAt(d.sd, e.x, e.y + footOf(e)),
    go = Math.max(0, MAPC.fallIn + d.sd(e.x, e.y + footOf(e)));
  e.wx1 = e.x - nx * go;
  e.wy1 = e.y - ny * go;
  e.kx = e.ky = 0;
  if (e.fuse) e.fuse = 0; // 爆竹精的引信浇灭了
  P.mp.falls++;
  d.splash(e.x, e.y + footOf(e), 1);
  if (T > P.mp.said || T < P.mp.said - 1) {
    P.mp.said = T + 0.5;
    say('扑通！', e.x, e.y - e.r - 14, '#c8f4ff', 20);
  }
  hurt(e, (e.mhp * MAPC.fallHp) / pw(), 'item', 0, 0, 1);
}
function wetStep(d: MapDef, e, dt: number) {
  e.wet -= dt;
  e.stun = Math.max(e.stun, 0.05);
  e.kx = e.ky = 0;
  const out = MAPC.fallOut;
  if (e.wet > out) {
    const q = Math.min(1, (MAPC.fallSec - e.wet) * 3.2),
      f = 1 - (1 - q) * (1 - q);
    e.x = e.wx0 + (e.wx1 - e.wx0) * f;
    e.y = e.wy0 + (e.wy1 - e.wy0) * f;
  } else if (e.wet > 0) {
    if (!e.up) d.splash(e.x, e.y + footOf(e), 0.5);
    e.up = 1;
    const q = 1 - e.wet / out;
    e.x = e.wx1 + (e.bx - e.wx1) * q;
    e.y = e.wy1 + (e.by - e.wy1) * q;
  } else {
    e.wet = e.up = 0;
    e.x = e.bx;
    e.y = e.by;
  }
}
// 每帧由 enemies() 调用：妖怪走完、挤完、被打退以后，把不该在水里的弄出来
export function mapEnemies(dt: number) {
  const d = mapNow();
  for (const e of [...E]) {
    if (e.hp <= 0) continue;
    if (e.boss) {
      d.boss(e, dt);
      continue;
    }
    if (mapFlies(e) || e.held || e.skw > T - 0.1) continue;
    if (e.wet > 0) {
      wetStep(d, e, dt);
      continue;
    }
    if (e.lost > MAPC.lost) {
      e.lost = 0;
      P.mp.warps++;
      [e.x, e.y] = edge();
    }
    const fy = footOf(e),
      s = d.sd(e.x, e.y + fy),
      pad = e.el > 2 ? 7 : 3;
    if (s >= pad) {
      e.lx = e.x;
      e.ly = e.y;
      continue;
    }
    const [nx, ny] = gradAt(d.sd, e.x, e.y + fy);
    if (canFall(d, e) && (!d.wet || d.wet(e.x, e.y + fy))) {
      const v = -(e.kx * nx + e.ky * ny);
      if (s < -14 || (s < -MAPC.fallD && v > 0)) {
        wetStart(d, e);
        continue;
      }
      if (v > MAPC.fallV) continue; // 正被打进水里，别拦
    }
    if (!(e.snag > T)) e.snag = T + 0.7;
    const k = Math.min(pad - s, (420 + e.sp) * dt);
    e.x += nx * k;
    e.y += ny * k;
  }
}

// ---------- 每帧 ----------
// 由 step() 在主角走完之后调用
export function mapStep(dt: number) {
  const d = mapNow(),
    m = P.mp;
  heroWalls(d, dt);
  if ((m.ft -= dt) <= 0) {
    m.ft = MAPC.every;
    ffBuild(d.sd);
  }
  d.step(dt);
  // 掉在水里的东西蹦到岸上，靠玩家近的一边优先
  for (const q of GEM) {
    if (q.dry || q.air || q.fly) continue;
    q.dry = 1;
    const y = q.y + 10;
    if (d.sd(q.x, y) >= 12) continue;
    const [tx, ty] = mapPut(q.x, y, 22);
    q.air = { x: q.x, y: q.y, tx, ty: ty - 10, t: 0, l: 0.45 };
    d.splash(q.x, y, 0.3);
  }
  for (const o of OB)
    if (!o.dry) {
      o.dry = 1;
      [o.x, o.y] = mapPut(o.x, o.y, 46);
    }
}
// 桥塌了：附近的东西重新看一遍还在不在岸上
export function mapWetAgain(x: number, y: number, r: number) {
  for (const q of GEM) if (Math.hypot(q.x - x, q.y - y) < r) q.dry = 0;
  for (const o of OB) if (Math.hypot(o.x - x, o.y - y) < r) o.dry = 0;
}
// 跨年演出里还能走动，只管别走进水里
export function mapFinale(dt: number) {
  heroWalls(mapNow(), dt);
}
export const mapSeen = (x: number, y: number, m = 0) => Math.abs(x - P.x) < W / 2 + m && Math.abs(y - P.y) < H / 2 + m;
