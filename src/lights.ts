// 天色和灯火的绘制：地面先照常画，再用两张低分辨率小画布压上“明暗”和“暖光”，最后画亮着的灯和烟花。
// 只影响地面和背景；怪、子弹、掉落物在这之后才画，颜色不变。数值和逻辑在 night.ts。
import { W, H, mode, P, HZ, FX, ZN, OB, T } from './state';
import { calm } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, circ, ell, rect, line, poly, arc, texOf, stamp } from './gfx';
import { sfx } from './audio';
import { skyAt } from './night';
import { yardHit } from './garden';
import { mapNow } from './map';
import { nianLights } from './nianfight-draw';
import { qualNow } from './quality-ui';

// ---------- 提前画好的贴图 ----------
// 圆形光斑：stops 是 [位置, 颜色]
const glowOf = (stops: [number, string][]) =>
  texOf(128, 128, 1, () => {
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 64);
    for (const [p, c] of stops) l.addColorStop(p, c);
    g.fillStyle = l;
    g.fillRect(-64, -64, 128, 128);
  });
const fade = (rgb: string, a: number[]) =>
  glowOf(a.map((v, i) => [i / (a.length - 1), `rgba(${rgb},${v})`] as [number, string]));
const GL = {
  // 照亮地面（乘法层）：暖光会把夜里的蓝换成金
  warm: fade('255,152,88', [1, 0.95, 0.82, 0.6, 0.38, 0.19, 0.06, 0]),
  soft: fade('214,226,255', [0.85, 0.8, 0.66, 0.46, 0.27, 0.12, 0.03, 0]),
  // 吼亮夜空的大圆，边缘软
  disc: fade('255,150,92', [1, 1, 1, 1, 0.98, 0.9, 0.55, 0]),
  discHot: fade('196,62,16', [1, 0.82, 0.68, 0.6, 0.62, 0.9, 0.6, 0]),
  dark: fade('0,0,0', [1, 1, 1, 1, 0.98, 0.8, 0.3, 0]),
  // 暖光（加法层）
  // 中间金、外圈红，叠在青砖上才不会发绿
  amber: glowOf([
    [0, 'rgba(222,104,24,1)'],
    [0.16, 'rgba(210,88,20,.82)'],
    [0.36, 'rgba(196,60,18,.5)'],
    [0.6, 'rgba(180,38,20,.22)'],
    [0.82, 'rgba(170,30,24,.06)'],
    [1, 'rgba(170,30,24,0)'],
  ]),
  red: glowOf([
    [0, 'rgba(222,82,24,1)'],
    [0.16, 'rgba(210,64,20,.82)'],
    [0.36, 'rgba(196,40,20,.52)'],
    [0.6, 'rgba(180,26,24,.24)'],
    [0.82, 'rgba(170,22,28,.07)'],
    [1, 'rgba(170,22,28,0)'],
  ]),
  sun: fade('255,86,38', [1, 0.9, 0.74, 0.54, 0.34, 0.18, 0.06, 0]),
  core: fade('255,196,96', [0.95, 0.6, 0.3, 0.15, 0.07, 0.03, 0.01, 0]),
};
const FWC = ['255,92,70', '255,200,84', '120,226,190', '255,140,190'];
const fwGlow = FWC.map(c => fade(c, [0.5, 0.42, 0.32, 0.22, 0.13, 0.06, 0.02, 0]));

// 灯身，每种两张：没点亮的发灰，跟着地面一起变暗；点亮的自己发光。都不加纸边，免得像怪或掉落物
const lampBody = {
  // 杆子挑着的红灯笼，原点在杆脚
  pole: on => () => {
    const r = on ? '#f0402c' : '#6b4542',
      r2 = on ? '#ff8a3c' : '#7d5550',
      y = on ? '#ffd873' : '#857552';
    line(y, 1.6, 17, -66, 17, -61);
    ell(17, -48, 14, 13, r);
    ell(17, -48, 8.5, 13, r2);
    if (on) ell(17, -47, 5, 9, '#ffe9a0');
    else line('#6b4542', 1.2, 17, -60, 17, -36);
    rect(y, 10.5, -62, 13, 3.5, 1);
    rect(y, 10.5, -37, 13, 3.5, 1);
    for (const x of [14, 17, 20]) line(on ? '#ff6a45' : '#6b4542', 1.5, x, -33, x, -25);
  },
  // 落地大灯笼：圆滚滚坐在矮木架上，没点亮也看得出是红灯笼
  box: on => () => {
    const f = on ? '#8a2a1c' : '#7a4a34',
      p = on ? '#ff5a36' : '#c04a3c',
      y = on ? '#ffd873' : '#c79a4e';
    // 木架：一根横档，四条外撇的腿
    line(f, 3.4, -12, -9, -19, 0);
    line(f, 3.4, 12, -9, 19, 0);
    line(f, 3, -5, -8, -7, 1);
    line(f, 3, 5, -8, 7, 1);
    line(f, 4, -15, -8, 15, -8);
    // 灯身
    ell(0, -26, 23, 17, p);
    if (on) ell(0, -26, 15, 15, '#ff9a4a');
    if (on) ell(0, -26, 8, 13, '#ffe9a0');
    g.lineWidth = 1.5;
    g.strokeStyle = on ? '#d8391f' : '#94372f';
    for (const w of [8, 16]) {
      g.beginPath();
      g.ellipse(0, -26, w, 17, 0, 0, TAU);
      g.stroke();
    }
    rect(y, -10, -46, 20, 5, 2);
    rect(y, -10, -12, 20, 4.5, 2);
    arc(f, 2, 0, -47, 4, Math.PI, TAU);
    // 两边挂穗
    for (const x of [-25, 25]) {
      line(y, 1.2, x * 0.4, -43, x, -38, x, -32);
      line(on ? '#ff6a45' : '#a5453a', 2.8, x, -31, x, -22);
    }
  },
  // 纸莲花灯，三盏一组
  lotus: on => () => {
    for (const [x, y, k] of [
      [-15, -4, 0.85],
      [14, -7, 0.8],
      [1, 6, 1],
    ]) {
      const a = on ? '#e2566c' : '#71606a',
        b = on ? '#ffa08a' : '#8a7a80';
      for (const d of [-1, 1]) {
        ell(x + d * 8 * k, y - 3 * k, 6.5 * k, 3.6 * k, a, d * -0.55);
        ell(x + d * 4 * k, y - 5 * k, 6 * k, 3.6 * k, b, d * -1.05);
      }
      ell(x, y - 4 * k, 3.4 * k, 6.4 * k, b);
      if (on) {
        ell(x, y - 8 * k, 2.6 * k, 5 * k, '#ffd873');
        ell(x, y - 7 * k, 1.3 * k, 3 * k, '#fff8dc');
      }
    }
  },
  // 灯串上的小灯笼，原点在绳上
  mini: on => () => {
    line(on ? '#ffd873' : '#8a7a5a', 1.2, 0, 0, 0, 4);
    ell(0, 10, 6.5, 6, on ? '#f2452e' : '#6b4542');
    ell(0, 10, 3.4, 6, on ? '#ffc060' : '#7d5550');
    line(on ? '#ffd873' : '#8a7a5a', 1.6, -3, 16, 3, 16);
    line(on ? '#ff6a45' : '#6b4542', 1.2, 0, 16, 0, 21);
  },
};
const lampTex = Object.fromEntries(
  Object.entries(lampBody).map(([k, f]) => [k, [texOf(80, 150, 2, f(false)), texOf(80, 150, 2, f(true))]]),
) as Record<string, { c: HTMLCanvasElement; w: number; h: number }[]>;
// 灯杆和影子，永远跟着地面变暗
const POLE = texOf(80, 150, 2, () => {
  ell(3, 1, 20, 6, '#0e423d');
  line('#5a3324', 5, 0, 0, 0, -70);
  line('#5a3324', 3.6, 0, -69, 17, -66);
  line('#7a4a33', 1.6, -1, -2, -1, -68);
  rect('#6a6f6a', -9, -4, 18, 6, 2);
});
// 灯串：两根矮杆中间垂一条绳
const STR_N = 7,
  STR_W = 236,
  strAt = (i): [number, number] => {
    const q = (i + 0.5) / STR_N,
      x = (q - 0.5) * STR_W;
    return [x, -58 + 26 * (1 - (2 * q - 1) ** 2)];
  };
const STRING = texOf(280, 150, 2, () => {
  for (const d of [-1, 1]) {
    ell((d * STR_W) / 2 + 3, 1, 14, 5, '#0e423d');
    line('#5a3324', 4.5, (d * STR_W) / 2, 0, (d * STR_W) / 2, -62);
    rect('#6a6f6a', (d * STR_W) / 2 - 7, -4, 14, 5, 2);
  }
  g.strokeStyle = '#4a2c22';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = -0.5; i <= STR_N - 0.5; i += 0.25) {
    const [x, y] = strAt(i);
    g.lineTo(x, y);
  }
  g.stroke();
});
// 整串一次画完的版本：没亮的、亮的、光晕（正在一盏盏点亮时才逐盏画）
const eachMini = fn => () => {
  for (let i = 0; i < STR_N; i++) fn(...strAt(i));
};
const STR_OFF = texOf(280, 150, 2, () => {
    stamp(g, STRING, 0, 0);
    eachMini((x, y) => stamp(g, lampTex.mini[0], x, y))();
  }),
  STR_ON = texOf(
    280,
    150,
    2,
    eachMini((x, y) => stamp(g, lampTex.mini[1], x, y)),
  ),
  STR_HALO = texOf(320, 150, 1, () => {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.5;
    eachMini((x, y) => stamp(g, GL.core, x, y + 10, 0.42))();
  });
// 中式花窗漏出来的暖光，斜着铺在地上。镂空的是木格，亮的是光。三款：八角灯笼锦、圆形海棠窗、扇面冰裂梅花窗
const WIN_LIT = 'rgba(255,170,72,.92)';
const winLight = (shape: () => void, bars: () => void, paper: () => void) =>
  texOf(270, 150, 1, () => {
    g.transform(1, 0, -0.32, 0.68, 0, 0);
    const l = g.createLinearGradient(0, -90, 0, 90);
    l.addColorStop(0, 'rgba(255,180,78,.95)');
    l.addColorStop(1, 'rgba(255,124,44,.5)');
    g.fillStyle = l;
    shape();
    g.globalCompositeOperation = 'destination-out';
    bars();
    g.globalCompositeOperation = 'source-over';
    paper(); // 正中贴一张窗花
  });
const octPath = (r: number) => {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    g.lineTo((Math.cos(a) * r) / 0.924, (Math.sin(a) * r) / 0.924);
  }
  g.closePath();
};
const winRing = (w: number, path: () => void) => {
  g.strokeStyle = '#000';
  g.lineWidth = w;
  g.lineJoin = 'miter';
  path();
  g.stroke();
};
// 扇面：上宽下窄的一段圆环
const fanPath = (r1: number, r0: number) => {
  g.beginPath();
  g.arc(0, 82, r1, -TAU / 4 - 0.72, -TAU / 4 + 0.72);
  g.arc(0, 82, r0, -TAU / 4 + 0.72, -TAU / 4 - 0.72, true);
  g.closePath();
};
const FAN_PLUM = [
  [-24, -22],
  [26, -28],
  [62, -10],
  [-58, -8],
];
const WINDOWS = [
  winLight(
    () => {
      octPath(84);
      g.fill();
    },
    () => {
      circ(0, 0, 30, '#000');
      winRing(4.5, () => octPath(74));
      winRing(4, () => octPath(50));
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i / 4) * TAU);
        // 每边一个“回”字，靠短木条和里外两圈连起来
        for (const x of [-15, 15]) line('#000', 3.6, x, -74, x, -50);
        line('#000', 3.6, -15, -62, 15, -62);
        line('#000', 3.6, 0, -50, 0, -30);
        g.rotate(TAU / 8);
        line('#000', 3.6, 0, -74, 0, -30);
        line('#000', 3.6, -13, -62, 13, -62);
        g.restore();
      }
    },
    () => {
      arc(WIN_LIT, 2.6, 0, 0, 26, 0, TAU);
      for (let i = 0; i < 5; i++) {
        // 五瓣梅花
        const a = (i / 5) * TAU - TAU / 4;
        circ(Math.cos(a) * 12, Math.sin(a) * 12, 7.6, WIN_LIT);
      }
      g.globalCompositeOperation = 'destination-out';
      circ(0, 0, 5.5, '#000');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - TAU / 4;
        line('#000', 1.4, Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 13, Math.sin(a) * 13);
      }
      g.globalCompositeOperation = 'source-over';
      circ(0, 0, 3, WIN_LIT);
    },
  ),
  winLight(
    () => {
      g.beginPath();
      g.arc(0, 0, 84, 0, TAU);
      g.fill();
    },
    () => {
      circ(0, 0, 30, '#000');
      arc('#000', 4.5, 0, 0, 74, 0, TAU);
      // 四瓣海棠套着外圈
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        arc('#000', 4, Math.cos(a) * 40, Math.sin(a) * 40, 34, a - 1.95, a + 1.95);
        const b = a + TAU / 8;
        line('#000', 4, Math.cos(b) * 30, Math.sin(b) * 30, Math.cos(b) * 74, Math.sin(b) * 74);
        for (const d of [-0.2, 0.2])
          line('#000', 3.2, Math.cos(b) * 52, Math.sin(b) * 52, Math.cos(b + d) * 74, Math.sin(b + d) * 74);
      }
    },
    () => {
      // 团寿
      arc(WIN_LIT, 2.6, 0, 0, 26, 0, TAU);
      line(WIN_LIT, 3.2, 0, -19, 0, 19);
      for (const [y, w] of [
        [-13, 11],
        [-6, 17],
        [6, 17],
        [13, 11],
      ])
        line(WIN_LIT, 3, -w, y, w, y);
      for (const d of [-1, 1]) line(WIN_LIT, 3, d * 17, -6, d * 17, 0, d * 7, 0);
    },
  ),
  winLight(
    () => {
      fanPath(152, 62);
      g.fill();
    },
    () => {
      winRing(4.5, () => fanPath(143, 71));
      g.save();
      fanPath(143, 71);
      g.clip();
      // 冰裂：碎成大小不一的多边形
      for (const p of [
        [-92, -20, -58, -8, -48, -52],
        [-58, -8, -52, 24, -84, 30],
        [-52, 24, -34, 40],
        [-58, -8, -24, -22, -48, -52],
        [-24, -22, -16, 10, -52, 24],
        [-24, -22, -4, -46, -12, -72],
        [-4, -46, 26, -28, 34, -70],
        [26, -28, 18, 6, -16, 10],
        [18, 6, 34, 42],
        [26, -28, 60, -14, 66, -58],
        [60, -14, 54, 18, 18, 6],
        [60, -14, 98, -16],
        [54, 18, 90, 34],
      ])
        line('#000', 3.2, ...p);
      g.restore();
      for (const [x, y] of FAN_PLUM) circ(x, y, 14, '#000');
    },
    () => {
      for (const [x, y] of FAN_PLUM) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - TAU / 4;
          circ(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 4.6, WIN_LIT);
        }
        g.globalCompositeOperation = 'destination-out';
        circ(x, y, 2.6, '#000');
        g.globalCompositeOperation = 'source-over';
      }
    },
  ),
];

// ---------- 灯的位置和点亮状态 ----------
const LAMP_Y = { pole: -48, box: -19, lotus: -4 }, // 灯芯离脚下多高
  LAMP_C = 186, // 每格一盏
  WIN_C = 460; // 窗光稀一些
type Lamp = {
  k: string;
  x: number;
  y: number;
  th: number;
  s: number;
  q: number;
  at: number;
  on: boolean;
  no?: boolean;
};
const lampMap = new Map<number, Lamp>();
let lampRun: any = null, // 换一局就清空
  lampClock = 0,
  lampLast = 0,
  lampSeen = 0, // 已经庆祝过几次满格
  lampTick = 0,
  festAt = -1e9,
  festLen = 0;
// 门槛用低差异序列：任意一屏里都是有的早亮有的晚亮，不会扎堆
const lampTh = (i, j) => {
  const v = i * 0.7548776662 + j * 0.569840291;
  return 4 + 90 * (v - Math.floor(v));
};
function lampAt(i, j): Lamp {
  const key = (i + 5e4) * 1e5 + j + 5e4;
  let o = lampMap.get(key);
  if (!o) {
    const h = hash(i * 3 + 1, j * 5 + 2);
    o = {
      k: h < 0.46 ? 'pole' : h < 0.68 ? 'box' : h < 0.83 ? 'string' : 'lotus',
      x: (i + 0.22 + 0.56 * hash(j + 7, i)) * LAMP_C,
      y: (j + 0.3 + 0.56 * hash(i, j + 13)) * LAMP_C,
      th: lampTh(i, j),
      s: h * 40,
      q: 0,
      at: -1e9,
      on: false,
    };
    // 走到新地方时，该亮的灯已经亮着，不重放动画
    if (P.mood >= o.th) {
      o.on = true;
      o.q = 1;
    }
    o.no = (P.map ? mapNow().noLamp : yardHit)(o.x, o.y, o.k === 'string' ? 100 : 20); // 别插在大门、亭子身上
    lampMap.set(key, o);
  }
  return o;
}
// 放一阵烟花（秒）。满格会自动放；跨年倒数、天亮结局也可以直接调用
export function lightsFest(sec = 6) {
  festAt = lampClock;
  festLen = sec;
}

// ---------- 明暗和暖光两张小画布 ----------
const LR = 6; // 一格代表多少游戏像素
const litC = document.createElement('canvas'),
  hotC = document.createElement('canvas'),
  litG = litC.getContext('2d'),
  hotG = hotC.getContext('2d');
const winL: [number, number, number, number][] = []; // x、y、亮度、哪一款
let hotNow = 0; // 满格的暖意，慢慢涨慢慢退
export const ROAR_LIGHT = 5; // 醒狮吼照亮几秒
const rgbOf = a => `rgb(${a.map(v => Math.round(clamp(v, 0, 1) * 255)).join()})`;
// 往两张小画布上点一盏光：t 照亮地面，h 是叠上去的颜色
function shine(x, y, r, a, t = GL.warm, h: any = GL.amber, ha = a) {
  if (a <= 0.01 || x < -r || y < -r || x > W + r || y > H + r) return;
  const k = (r * 2) / 128;
  litG.globalAlpha = Math.min(1, a);
  stamp(litG, t, x, y, k);
  if (h && ha > 0.01) {
    hotG.globalAlpha = Math.min(1, ha);
    stamp(hotG, h, x, y, k);
  }
}

// 省电二档：不画小画布，天色压一层半透明纯色，灯只画灯身不画光晕
function nightLite(cx, cy, L, ck, sky, fest, lv) {
  for (const o of L) {
    const x = o.x - cx,
      y = o.y - cy;
    if (o.k === 'string') stamp(g, o.q < 1 || ck - o.at < 1 ? STR_OFF : STRING, x, y);
    else {
      if (o.k === 'pole') stamp(g, POLE, x, y);
      else ell(x + 2, y, o.k === 'box' ? 21 : 27, o.k === 'box' ? 7 : 10, '#0e423d');
      if (o.q < 1) stamp(g, lampTex[o.k][0], x, y);
    }
  }
  const n = sky.night,
    d = sky.dusk,
    a = Math.min(0.68, 0.3 * d + 0.55 * n);
  if (a > 0.005) {
    const c = [255, 160, 84].map((v, k) => Math.round(v * (1 - n) + [26, 42, 96][k] * n));
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    g.fillRect(0, 0, W, H);
  }
  g.globalCompositeOperation = 'source-over';
  for (const o of L) {
    if (o.q <= 0) continue;
    const x = o.x - cx,
      y = o.y - cy,
      age = ck - o.at;
    g.globalAlpha = Math.min(1, o.q);
    if (o.k === 'string') {
      if (!o.on || age > 1) stamp(g, STR_ON, x, y);
      else
        for (let k = 0; k < STR_N; k++) {
          const [sx, sy] = strAt(k),
            kq = clamp((age - k * 0.07) * 6, 0, 1);
          if (kq <= 0) continue;
          g.globalAlpha = kq;
          stamp(g, lampTex.mini[1], x + sx, y + sy);
        }
      continue;
    }
    stamp(g, lampTex[o.k][1], x, y);
  }
  g.globalAlpha = 1;
  const burst = fest > 0 ? fwList(ck - festAt, festLen, lv) : [];
  if (burst.length) fwDraw(burst);
}

// 地面画完后调用；此时画布原点在屏幕左上角，cx、cy 是镜头位置
export function nightGround(cx: number, cy: number) {
  const now = performance.now(),
    dt = clamp((now - lampLast) / 1000, 0, 0.05);
  lampLast = now;
  if (mode !== 'pause' && mode !== 'pick') lampClock += dt;
  const lv = qualNow();
  let force = false;
  if (lampRun !== P) {
    lampRun = P;
    lampSeen = P.moodN;
    hotNow = 0;
    festAt = -1e9;
    lampMap.clear();
    force = true;
  }
  const born = P.moodN > lampSeen;
  if (born) {
    lampSeen = P.moodN;
    if (!(P.winT > 0)) lightsFest(P.moodN > 1 ? 4.5 : 7); // 跨年时烟花按倒数来放
  }
  if (lampMap.size > 400) lampMap.clear();
  const sky = skyAt(T, !!P.dawn, P.sun),
    ck = lampClock,
    heat = clamp(P.mood / 100, 0, 1),
    fest = ck - festAt < festLen ? Math.min(1, (ck - festAt) * 1.6, festLen - (ck - festAt)) : 0;
  hotNow += ((P.moodOn ? 1 : 0) - hotNow) * Math.min(1, dt * 2.2);
  const lr = lv >= 1 ? 12 : LR,
    nw = Math.ceil(W / lr) + 1,
    nh = Math.ceil(H / lr) + 1;
  let resized = false;
  if (lv < 2 && (litC.width !== nw || litC.height !== nh)) {
    litC.width = hotC.width = nw;
    litC.height = hotC.height = nh;
    resized = true;
  }
  lampTick++;
  const upd = lv === 0 || force || resized || lampTick % 2 === 0;

  // 1. 灯身（没点亮的样子）先画在地上，跟地面一起变暗
  const L: Lamp[] = [];
  for (let i = Math.floor((cx - 190) / LAMP_C); i <= (cx + W + 190) / LAMP_C; i++)
    for (let j = Math.floor((cy - 150) / LAMP_C); j <= (cy + H + 190) / LAMP_C; j++) {
      const o = lampAt(i, j);
      if (o.no) continue;
      const want = P.mood >= o.th;
      if (want !== o.on) {
        o.on = want;
        // 满格那一下从身边一圈圈亮出去
        o.at = ck + (born || !want ? Math.hypot(o.x - P.x, o.y - P.y) / (want ? 700 : 1400) : 0);
        if (want && !born) sfx('lamp');
      }
      const age = ck - o.at;
      if (o.on && age > 0)
        o.q = calm ? Math.min(1, age * 1.5) : age < 0.16 ? (age / 0.16) * 1.5 : 1 + 0.5 * Math.exp(-(age - 0.16) * 6);
      else if (!o.on && age > 0) o.q = Math.max(0, o.q - dt * 2.2);
      L.push(o);
    }
  L.sort((a, b) => a.y - b.y);
  if (lv >= 2) {
    nightLite(cx, cy, L, ck, sky, fest, lv);
    return;
  }
  for (const o of L) {
    const x = o.x - cx,
      y = o.y - cy;
    if (o.k === 'string') stamp(g, o.q < 1 || ck - o.at < 1 ? STR_OFF : STRING, x, y);
    else {
      if (o.k === 'pole') stamp(g, POLE, x, y);
      else ell(x + 2, y, o.k === 'box' ? 21 : 27, o.k === 'box' ? 7 : 10, '#0e423d');
      if (o.q < 1) stamp(g, lampTex[o.k][0], x, y);
    }
  }

  const burst = fest > 0 ? fwList(ck - festAt, festLen, lv) : [];
  if (upd) {
    // 2. 底色：天色加上年味带来的一点暖意
    const n = sky.night,
      up = 0.1 * heat + 0.1 * hotNow;
    litG.setTransform(1, 0, 0, 1, 0, 0);
    hotG.setTransform(1, 0, 0, 1, 0, 0);
    litG.globalAlpha = hotG.globalAlpha = 1;
    litG.fillStyle = rgbOf([sky.amb[0] + 2 * up * n, sky.amb[1] - 0.25 * up * n, sky.amb[2] - 0.5 * up * n]);
    litG.fillRect(0, 0, nw, nh);
    const warm = hotNow * n;
    hotG.fillStyle = rgbOf([0.05 * sky.dusk + 0.25 * warm, 0.015 * sky.dusk + 0.03 * warm, 0.045 * warm]);
    hotG.fillRect(0, 0, nw, nh);
    litG.setTransform(1 / lr, 0, 0, 1 / lr, 0, 0);
    hotG.setTransform(1 / lr, 0, 0, 1 / lr, 0, 0);
    // 夕阳从左上斜照，入夜后换成右上的月光
    if (sky.dusk > 0.01) {
      litG.globalAlpha = sky.dusk * 0.75;
      stamp(litG, GL.warm, W * 0.04, -H * 0.08, (Math.hypot(W, H) * 1.9) / 128);
      hotG.globalAlpha = sky.dusk * 0.8;
      stamp(hotG, GL.sun, W * 0.04, -H * 0.08, (Math.hypot(W, H) * 1.9) / 128);
    }
    if (n > 0.01) {
      litG.globalAlpha = n * 0.3;
      stamp(litG, GL.soft, W * 0.92, -H * 0.02, (Math.max(W, H) * 1.7) / 128);
    }

    // 3. 光源：玩家身边、院灯、窗光、爆炸和火
    shine(P.x - cx, P.y - cy, 165, 0.75 * n, GL.soft, null);
    const day = 0.35 + 0.65 * n, // 天还亮时灯光淡一些
      big = 1 + 0.22 * hotNow;
    for (const o of L) {
      if (o.q <= 0) continue;
      const x = o.x - cx,
        y = o.y - cy,
        br = calm || lv >= 1 ? 1 : 1 + 0.045 * Math.sin(ck * 2.1 + o.s) + 0.03 * Math.sin(ck * 5.3 + o.s * 3),
        a = o.q * day;
      if (o.k === 'string')
        for (const d of [-78, 0, 78]) shine(x + d, y - 14, 128 * br * big, 0.8 * a, GL.warm, GL.amber, 0.62 * a);
      else if (o.k === 'pole') shine(x + 12, y - 20, 185 * br * big, 0.95 * a, GL.warm, GL.red, 0.85 * a);
      else if (o.k === 'box') shine(x, y - 10, 165 * br * big, 0.95 * a, GL.warm, GL.amber, 0.9 * a);
      else shine(x, y - 4, 130 * br * big, 0.85 * a, GL.warm, GL.red, 0.7 * a);
    }
    if (lv < 1)
      for (let i = Math.floor((cx - 130) / WIN_C); i <= (cx + W + 130) / WIN_C; i++)
        for (let j = Math.floor((cy - 130) / WIN_C); j <= (cy + H + 130) / WIN_C; j++) {
          const th = 30 + 62 * hash(i + 31, j + 17),
            q = clamp((P.mood - th) / 4, 0, 1) * day;
          if (q <= 0) continue;
          const x = (i + 0.2 + 0.6 * hash(i, j + 3)) * WIN_C - cx,
            y = (j + 0.2 + 0.6 * hash(j, i + 5)) * WIN_C - cy;
          if (P.map && mapNow().noLamp(x + cx, y + cy, 90)) continue;
          winL.push([x, y, q, Math.floor(hash(i + 61, j + 7) * WINDOWS.length)]);
          shine(x, y, 130, 0.5 * q, GL.warm, GL.amber, 0.3 * q);
        }
    let cap = 26;
    for (const z of ZN) if (z.k === 'fire' && cap-- > 0) shine(z.x - cx, z.y - cy, z.r * 1.9, 0.7 * n, GL.warm, GL.red);
    if (n > 0.01) for (const o of OB) shine(o.x - cx, o.y - cy, 150, 0.7 * n, GL.warm, GL.amber, 0.4 * n);
    for (const f of FX) {
      if (cap <= 0) break;
      if (f.k !== 'boom' && f.k !== 'zap') continue;
      cap--;
      const q = clamp(1 - f.t / f.l, 0, 1) * (calm ? 0.35 : 0.8) * n;
      shine(
        f.x - cx,
        f.y - cy,
        f.r * 1.5 + 60,
        q,
        f.k === 'zap' ? GL.soft : GL.warm,
        f.k === 'zap' ? null : GL.amber,
        q * 0.6,
      );
    }
    // 年兽战的机关：红灯笼、铜锣、鞭炮
    nianLights((x, y, r, a, red) => shine(x - cx, y - cy, r, a * day, GL.warm, red ? GL.red : GL.amber));
    if (P.map)
      mapNow().lights((x, y, r, a, red) => shine(x - cx, y - cy, r, a * day, GL.warm, red ? GL.red : GL.amber));
    // 醒狮吼：暖光从吼的地方扩开，把夜色推开，再慢慢收回
    const gl = P.glow;
    if (gl && T >= gl.t && T - gl.t < ROAR_LIGHT) {
      const t = T - gl.t,
        r = 90 + 900 * (1 - Math.exp(-t * 3.4)),
        a = Math.min(1, t * 8) * clamp((ROAR_LIGHT - t) / 3, 0, 1);
      shine(gl.x - cx, gl.y - cy, r, a * (0.25 + 0.75 * n), GL.disc, GL.discHot, a);
    }
    for (const b of burst) {
      const q = clamp(1 - b.t / 1.1, 0, 1) * (calm ? 0.25 : 0.55);
      if (b.t > 0 && q > 0) {
        hotG.globalAlpha = q * (0.4 + 0.6 * n);
        stamp(hotG, fwGlow[b.c], b.x, b.y, 5.4);
      }
    }

    // 危险圈底下把灯光收掉，红圈在满院金光里也一眼看得见
    for (const h of HZ) {
      if (h.t < 0) continue;
      const x = h.x - cx,
        y = h.y - cy,
        k = (h.r * 2.7) / 128;
      litG.globalAlpha = 0.45 * n;
      hotG.globalAlpha = 0.9;
      stamp(litG, GL.dark, x, y, k);
      stamp(hotG, GL.dark, x, y, k);
    }
  }

  // 4. 压到主画布上：先乘明暗，再加暖光
  const n = sky.night;
  g.imageSmoothingEnabled = true;
  if (n > 0 || sky.dusk > 0 || P.dawn) {
    g.globalCompositeOperation = 'multiply';
    g.drawImage(litC, 0, 0, nw * lr, nh * lr);
  }
  g.globalCompositeOperation = 'lighter';
  g.drawImage(hotC, 0, 0, nw * lr, nh * lr);
  for (const [x, y, q, k] of winL) {
    g.globalAlpha = 0.42 * q;
    stamp(g, WINDOWS[k], x, y);
  }
  winL.length = 0;

  // 5. 亮着的灯，自己发光不受夜色影响：先一起画光晕，再一起画灯身，少切换混合方式
  for (const o of L) {
    if (o.q <= 0) continue;
    const x = o.x - cx,
      y = o.y - cy;
    if (o.k !== 'string') {
      g.globalAlpha = Math.min(1, 0.5 * o.q);
      stamp(g, GL.core, x + (o.k === 'pole' ? 17 : 0), y + LAMP_Y[o.k], 0.95 * Math.max(1, o.q));
    } else if (!o.on || ck - o.at > 1) {
      g.globalAlpha = Math.min(1, o.q);
      stamp(g, STR_HALO, x, y);
    }
  }
  g.globalCompositeOperation = 'source-over';
  for (const o of L) {
    if (o.q <= 0) continue;
    const x = o.x - cx,
      y = o.y - cy,
      age = ck - o.at;
    g.globalAlpha = Math.min(1, o.q);
    if (o.k === 'string') {
      if (!o.on || age > 1) stamp(g, STR_ON, x, y);
      else
        for (let k = 0; k < STR_N; k++) {
          const [sx, sy] = strAt(k),
            kq = clamp((age - k * 0.07) * 6, 0, 1);
          if (kq <= 0) continue;
          g.globalAlpha = kq;
          stamp(g, lampTex.mini[1], x + sx, y + sy);
        }
      continue;
    }
    stamp(g, lampTex[o.k][1], x, y);
    // “噗”地亮起来：几点火星往上飘
    if (!calm && o.on && age > 0 && age < 0.9) {
      const p = age / 0.9,
        lx = x + (o.k === 'pole' ? 17 : 0),
        ly = y + LAMP_Y[o.k];
      g.globalAlpha = (1 - p) * 0.9;
      for (let k = 0; k < 6; k++) {
        const d = (k / 6) * TAU + o.s;
        circ(
          lx + Math.cos(d) * 34 * Math.sqrt(p),
          ly + Math.sin(d) * 24 * Math.sqrt(p) - 26 * p,
          2.2 * (1 - p) + 0.4,
          '#ffe08a',
        );
      }
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (burst.length) fwDraw(burst);
}

// ---------- 烟花：在“天上”，跟着屏幕走，画在怪的下面 ----------
type Burst = { x: number; y: number; t: number; c: number; r: number; w: number; s: number };
let popped = -1;
function fwList(t: number, len: number, lv = 0): Burst[] {
  const a: Burst[] = [],
    gap = calm ? 0.9 : 0.34,
    step = lv >= 2 ? 4 : lv >= 1 ? 2 : 1;
  if (t < 0.1) popped = -1;
  for (let n = 0; n * step * gap < len - 1.8; n++) {
    const i = n * step,
      at = 0.45 + n * step * gap + 0.2 * hash(i, 3),
      q = t - at;
    if (q < -0.45 || q > 1.9) continue;
    if (q > 0 && i > popped) {
      popped = i;
      sfx('pop');
    }
    // 左右轮流，免得挤在一起
    a.push({
      x: W * ((i % 2 ? 0.54 : 0.06) + 0.4 * hash(i + festAt, 11)),
      y: H * (0.1 + 0.62 * hash(i, 23 + festAt)),
      t: q,
      c: i % 4,
      r: 120 + 80 * hash(i, 41),
      w: i % 3,
      s: i,
    });
  }
  return a;
}
export function fwDraw(L: Burst[]) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (const b of L) {
    const col = `rgb(${FWC[b.c]})`;
    if (b.t < 0) {
      // 升空的一道光
      const q = 1 + b.t / 0.45,
        y = b.y + 230 * (1 - q) ** 2;
      g.globalAlpha = 0.7 * q;
      line('#ffd98a', 2.6, b.x, y + 34, b.x, y);
      continue;
    }
    const q = b.t / 1.9,
      out = 1 - Math.exp(-b.t * 3.6),
      tail = 1 - Math.exp(-Math.max(0, b.t - 0.3) * 2.6),
      al = Math.min(1, (1 - q) * 1.7);
    // 每层花瓣合成一条路径，一次画完
    for (const [n, k, wd] of b.w === 1
      ? [
          [36, 1, 2],
          [22, 0.8, 1.8],
          [14, 0.42, 1.8],
        ]
      : [
          [30, 1, 2],
          [22, 0.66, 1.8],
          [12, 0.34, 1.8],
        ]) {
      const drop = (b.w === 1 ? 62 : 26) * b.t * b.t;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + b.s,
          v = b.r * k * (0.8 + 0.26 * hash(i + k * 9, b.s)),
          c = Math.cos(a) * v,
          s = Math.sin(a) * v;
        g.moveTo(b.x + c * tail, b.y + s * tail + drop * 0.7);
        g.lineTo(b.x + c * out, b.y + s * out + drop);
      }
      g.strokeStyle = b.w === 2 && k < 1 ? '#ffd35e' : col;
      g.globalAlpha = 0.3 * al;
      g.lineWidth = wd * 3.4;
      g.stroke();
      g.globalAlpha = 0.72 * al;
      g.lineWidth = wd;
      g.stroke();
      // 末梢一点亮
      g.beginPath();
      for (let i = 0; i < n; i++) {
        if (b.t > 0.7 && hash(i, b.s + Math.floor(b.t * 9)) < 0.45) continue;
        const a = (i / n) * TAU + b.s,
          v = b.r * k * (0.8 + 0.26 * hash(i + k * 9, b.s)),
          x = b.x + Math.cos(a) * v * out,
          y = b.y + Math.sin(a) * v * out + drop;
        g.moveTo(x, y);
        g.lineTo(x + 0.1, y);
      }
      g.globalAlpha = al;
      g.strokeStyle = '#ffe9b8';
      g.lineWidth = wd * 2;
      g.stroke();
    }
    if (b.t < 0.5) {
      g.globalAlpha = (1 - b.t / 0.5) * 0.4;
      stamp(g, GL.core, b.x, b.y, 1.3);
    }
  }
  g.restore();
}

// ---------- 年兽害怕的样子：冒汗，头顶一个“怕”字 ----------
export const scareShake = e => (e.scare > 0 && !calm ? Math.sin(T * 46) * 2.6 : 0);
export function scareDraw(e) {
  if (!(e.scare > 0)) return;
  for (let i = 0; i < 4; i++) {
    const q = (T * 1.3 + i * 0.25) % 1,
      d = i % 2 ? 1 : -1,
      x = e.x + d * (e.r * 0.55 + 34 * q + i * 4),
      y = e.y - e.r * 0.75 - 26 * Math.sin(q * Math.PI) + 14 * q;
    g.globalAlpha = 1 - q * q;
    ell(x, y, 5.6, 8.4, '#fff', d * -0.5);
    ell(x, y + 0.6, 3.8, 6.4, '#6cc4ee', d * -0.5);
  }
  g.globalAlpha = Math.min(1, e.scare * 2);
  const y = e.y - e.r - 46 + (calm ? 0 : Math.sin(T * 9) * 2);
  circ(e.x, y, 19, '#fff3da');
  poly('#fff3da', e.x - 7, y + 14, e.x + 7, y + 14, e.x, y + 27);
  arc(RED, 2, e.x, y, 16, 0, TAU);
  g.fillStyle = RED;
  g.font = '400 23px "Ma Shan Zheng",KaiTi,serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('怕', e.x, y + 1);
  g.textBaseline = 'alphabetic';
  g.globalAlpha = 1;
}
