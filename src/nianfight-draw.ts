// 年兽三怕的绘制：机关、撕纸、乱窜、逃跑、恐惧条和新手提示。只看状态，不改玩法；随机一律用 hash。
import { W, H, mode, P, T } from './state';
import { $, calm } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp } from './gfx';
import { scareDraw } from './lights';
import { FEAR, FEAR_TXT, crackPt, nianBosses, type Gear, type NianEv, type NianFight } from './nianfight';
import { NIAN_SP, nianLook, nianScrap, tearEdge } from './sprites-nian';
import { cpPad } from './couplet-draw';
import { SP } from './sprites';

// ---------- 提前画好的贴图 ----------
const lampBig = (on: boolean) =>
  sprite(104, 150, () => {
    // 木架子
    line('#7a3f22', 7, -40, 70, -40, -58);
    line('#7a3f22', 7, 40, 70, 40, -58);
    line('#9a5630', 8, -48, -60, 48, -60);
    poly(GOLD, -52, -64, -44, -70, 44, -70, 52, -64, 48, -60, -48, -60);
    rect('#6a6f6a', -48, 66, 16, 7, 2);
    rect('#6a6f6a', 32, 66, 16, 7, 2);
    const a = on ? '#ff4a30' : '#b53a34',
      b = on ? '#ff8a4a' : '#c9524a';
    line(GOLD, 3, 0, -60, 0, -44);
    ell(0, -8, 37, 32, a);
    ell(0, -8, 24, 32, b);
    ell(0, -8, 10, 32, on ? '#ffd27a' : '#d8685c');
    rect(GOLD, -19, -45, 38, 8, 3);
    rect(GOLD, -19, 21, 38, 8, 3);
    for (const x of [-12, -4, 4, 12]) line(on ? '#ff6a45' : '#b53a34', 3, x, 30, x, 50);
    poly('#ffe08a', 0, -26, 17, -8, 0, 10, -17, -8);
    g.fillStyle = RED;
    g.font = '700 21px KaiTi,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('春', 0, -7);
    g.textBaseline = 'alphabetic';
    g.textAlign = 'start';
  });
const NF_LAMP = [lampBig(false), lampBig(true)];
const NF_FRAME = sprite(130, 146, () => {
  for (const d of [-1, 1]) {
    line('#a3202a', 9, d * 52, 66, d * 48, -54);
    line('#d8393f', 3, d * 50, 60, d * 46, -50);
    rect('#7d1820', d * 52 - 13, 62, 26, 8, 3);
    circ(d * 55, -60, 6, GOLD);
  }
  line('#a3202a', 10, -58, -58, 58, -58);
  line('#d8393f', 3, -54, -60, 54, -60);
  for (const x of [-26, 26]) line('#7a4a2a', 2.5, x, -54, x * 0.8, -34);
});
const NF_GONG = sprite(96, 96, () => {
  circ(0, 0, 45, '#a86a14');
  circ(0, 0, 41, '#e8a92c');
  circ(0, 0, 33, '#c98a1e');
  circ(0, 0, 30, '#f3c04a');
  circ(0, 0, 15, '#ffe08a');
  arc('#fff3c4', 3, 0, 0, 36, 3.5, 4.6);
  for (let i = 0; i < 12; i++) circ(Math.cos((i / 12) * TAU) * 37, Math.sin((i / 12) * TAU) * 37, 1.8, '#8a5410');
});
const NF_MALLET = sprite(70, 26, () => {
  line('#8a4b2a', 6, -28, 0, 14, 0);
  rect('#c9252d', 10, -10, 20, 20, 7);
  rect('#ffd873', 14, -10, 4, 20);
});
// 一节鞭炮：左右两个红炮筒
const NF_CRACK = sprite(
  26,
  38,
  () => {
    for (const d of [-1, 1]) {
      g.save();
      g.rotate(d * 0.32);
      rect('#d92b2f', -4.5, d > 0 ? 2 : -17, 9, 15, 3);
      rect('#ff6a55', -2.5, d > 0 ? 2 : -17, 2.6, 15, 1);
      rect('#ffd23f', -4.5, d > 0 ? 13.5 : -17, 9, 3.4, 1);
      g.restore();
    }
    circ(0, 0, 3, '#ffd23f');
  },
  1.6,
);
const NF_HEAD = sprite(40, 40, () => {
  for (let i = 0; i < 8; i++)
    ell(Math.cos((i / 8) * TAU) * 11, Math.sin((i / 8) * TAU) * 11, 6, 6, i % 2 ? RED : '#ff6a3d');
  circ(0, 0, 9, GOLD);
  circ(0, 0, 4, '#fff3da');
});
// 屏幕外指示用的小图标
const NF_ICON = {
  lamp: sprite(44, 44, () => {
    line(GOLD, 3, 0, -20, 0, -12);
    ell(0, 0, 17, 14, '#f2452e');
    ell(0, 0, 8, 14, '#ffb055');
    rect(GOLD, -8, -16, 16, 4, 1);
    rect(GOLD, -8, 12, 16, 4, 1);
    line('#f2452e', 3, 0, 16, 0, 21);
  }),
  gong: sprite(44, 44, () => {
    circ(0, 0, 19, '#a86a14');
    circ(0, 0, 16, '#f3c04a');
    circ(0, 0, 7, '#ffe08a');
  }),
  crack: sprite(44, 44, () => {
    g.rotate(-0.6);
    for (const x of [-12, 0, 12]) {
      rect('#d92b2f', x - 4.5, -11, 9, 24, 3);
      rect('#ffd23f', x - 4.5, -11, 9, 5, 1);
    }
    line('#7a4a2a', 2.5, -15, -13, 15, -13);
  }),
};
// 灯笼照在地上的大窗花：一片红光，里面透出剪影
const NF_FLOWER = texOf(300, 300, 1.5, () => {
  const lace = (n, r, a, b, off = 0) => {
    for (let i = 0; i < n; i++) {
      const q = ((i + off) / n) * TAU;
      ell(Math.cos(q) * r, Math.sin(q) * r, a, b, '#fff', q);
    }
  };
  arc('#fff', 5, 0, 0, 142, 0, TAU);
  lace(24, 130, 6, 5);
  arc('#fff', 3, 0, 0, 118, 0, TAU);
  lace(12, 92, 20, 9);
  lace(12, 96, 5, 5, 0.5);
  arc('#fff', 4, 0, 0, 66, 0, TAU);
  lace(8, 44, 16, 8);
  lace(8, 53, 4, 4, 0.5);
  g.globalCompositeOperation = 'destination-out';
  lace(12, 94, 11, 3);
  lace(8, 45, 9, 2.6);
  g.globalCompositeOperation = 'source-over';
  circ(0, 0, 20, '#fff');
  g.globalCompositeOperation = 'destination-out';
  circ(0, 0, 9, '#fff');
  g.globalCompositeOperation = 'source-in';
  const l = g.createRadialGradient(0, 0, 0, 0, 0, 150);
  l.addColorStop(0, '#ffd27a');
  l.addColorStop(0.55, '#ff7a3a');
  l.addColorStop(1, '#ff3a2a');
  g.fillStyle = l;
  g.fillRect(-150, -150, 300, 300);
  // 垫一层红
  const m = g.createRadialGradient(0, 0, 0, 0, 0, 150);
  m.addColorStop(0, 'rgba(255,64,30,.62)');
  m.addColorStop(0.7, 'rgba(225,24,24,.52)');
  m.addColorStop(0.93, 'rgba(200,16,24,.38)');
  m.addColorStop(1, 'rgba(200,16,24,0)');
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = m;
  g.fillRect(-150, -150, 300, 300);
});

const NF_FONT = z => `400 ${z}px "Ma Shan Zheng",KaiTi,serif`;
// 毛笔大字：先放大再落定
function brush(
  s: string,
  x: number,
  y: number,
  z: number,
  t: number,
  l: number,
  col: string,
  edge: string,
  rot = -0.12,
) {
  const k = calm ? 1 : t < 0.12 ? 1.7 - (t / 0.12) * 0.8 : 1 - 0.1 * Math.max(0, 1 - (t - 0.12) * 8) * -1,
    a = clamp(Math.min(t * 16, (l - t) * 4), 0, 1);
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k, k);
  g.font = NF_FONT(z);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = z * 0.2;
  g.strokeStyle = edge;
  g.strokeText(s, 0, 0);
  g.fillStyle = col;
  g.fillText(s, 0, 0);
  g.restore();
}
function bubble(s: string, x: number, y: number, z = 17) {
  g.font = `700 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  const w = s.length * z + 20;
  rect(RED, x - w / 2 - 2, y - z - 11, w + 4, z + 16, 12);
  poly(RED, x - 9, y + 3, x + 9, y + 3, x, y + 15);
  rect(PAPER, x - w / 2, y - z - 9, w, z + 12, 10);
  poly(PAPER, x - 6, y + 2, x + 6, y + 2, x, y + 11);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y - z / 2 - 2.5);
  g.textBaseline = 'alphabetic';
}

// ---------- 演出用的钟：暂停和弹窗时不走 ----------
let nfClock = 0,
  nfLast = 0;
function nfTick(N: NianFight) {
  const now = performance.now(),
    dt = mode === 'play' || mode === 'over' ? clamp((now - nfLast) / 1000, 0, 0.05) : 0;
  nfLast = now;
  nfClock += dt;
  if (!N.ev.length) return;
  for (const e of N.ev) e.t += dt;
  N.ev = N.ev.filter(e => e.t < e.l);
}
const outBack = q => (q >= 1 ? 1 : 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2);

// 机关给地面打的光，lights.ts 的 nightGround() 调用
export function nianLights(add: (x: number, y: number, r: number, a: number, red: boolean) => void) {
  const N: NianFight = P.nian;
  if (!N) return;
  for (const o of N.g) {
    if (o.st === 'ready') add(o.x, o.y, o.k === 'crack' ? 190 : 130, 0.75, o.k !== 'gong');
    if (o.st === 'fire' && o.k === 'lamp') {
      const q = Math.min(1, o.t * 5, (FEAR.lampT - o.t) * 1.6);
      add(o.x, o.y, FEAR.lampR * 1.25, q, true);
      add(o.x, o.y, FEAR.lampR * 0.8, q, true);
    }
    if (o.st === 'fire' && o.k === 'gong' && o.t < 1) add(o.x, o.y, 330, 1 - o.t, false);
  }
  let c = 6;
  for (let i = N.ev.length - 1; i >= 0 && c > 0; i--) {
    const e = N.ev[i];
    if (e.k !== 'pop') continue;
    c--;
    add(e.x, e.y, e.big ? 260 : 150, (1 - e.t / e.l) * (calm ? 0.4 : 0.9), true);
  }
}

// ---------- 地上的部分：碎红纸、机关 ----------
export function nianGround() {
  const N: NianFight = P.nian;
  if (!N) return;
  nfTick(N);
  for (const e of N.ev) if (e.k === 'paper') paperDraw(e);
  for (const o of N.g) if (o.st === 'ready' || o.st === 'fire' || o.st === 'out') gearDraw(N, o);
  g.globalAlpha = 1;
}
// 一小把碎红纸共 5 种摆法，q 是飞出去的进度；落定以后换成画好的贴图，满地都是也不卡
const PAPER_V = 5,
  paperTex: any[] = [];
function paperBits(v: number, q: number, x0: number, y0: number) {
  const d = 1 - (1 - q) ** 3;
  for (let i = 0; i < 6; i++) {
    const a = hash(i, v) * TAU,
      r = (14 + 44 * hash(v, i + 9)) * d,
      x = x0 + Math.cos(a) * r,
      y = y0 + Math.sin(a) * r * 0.7 - (calm ? 0 : Math.sin(q * Math.PI) * 34 * hash(i, v + 5)),
      z = 3.4 + 3 * hash(i + 3, v),
      c = Math.cos(a * 3 + q * 9) * z,
      s = Math.sin(a * 3 + q * 9) * z * 0.7;
    poly(
      i % 5 ? (i % 2 ? '#e2322f' : '#b81f27') : '#ffcf4a',
      x - c,
      y - s,
      x + s * 0.8,
      y - c * 0.6,
      x + c,
      y + s,
      x - s * 0.8,
      y + c * 0.6,
    );
  }
}
function paperDraw(e: NianEv) {
  if (Math.abs(e.x - P.x) > W / 2 + 70 || Math.abs(e.y - P.y) > H / 2 + 70) return;
  const v = e.i % PAPER_V;
  g.globalAlpha = Math.min(1, (e.l - e.t) / 3);
  if (e.t < 0.5) paperBits(v, e.t / 0.5, e.x, e.y);
  else stamp(g, (paperTex[v] ??= texOf(136, 104, 2, () => paperBits(v, 1, 0, 0))), e.x, e.y);
}
function gearDraw(N: NianFight, o: Gear) {
  const pop = o.st === 'ready' ? outBack(clamp(o.t / 0.32, 0, 1)) : o.st === 'out' ? clamp(1 - o.t / 0.3, 0, 1) : 1,
    ready = o.st === 'ready';
  if (pop <= 0) return;
  const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(nfClock * 5);
  if (ready && o.k !== 'crack') {
    // 脚下一圈金光：走进来就启动
    g.globalAlpha = 0.24 + 0.14 * beat;
    ell(o.x, o.y + 34, FEAR.touch * pop, FEAR.touch * 0.6 * pop, '#ffd35e');
    g.globalAlpha = 0.95;
    g.strokeStyle = '#ffe9a8';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(o.x, o.y + 34, FEAR.touch * pop, FEAR.touch * 0.6 * pop, 0, 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
  }
  if (o.k === 'lamp') lampDraw(o, pop);
  if (o.k === 'gong') gongDraw(o, pop);
  if (o.k === 'crack') crackDraw(o, pop, beat);
  if (ready) {
    nfLabel(o.x, o.y - (o.k === 'crack' ? 34 : 88), FEAR_TXT[o.k], o.t, N.tip);
  }
}
// 机关头上的红牌子；空门框也用它
export function nfLabel(x: number, top: number, s: string, t: number, tip: boolean) {
  const y = top - (calm ? 0 : 3 * Math.sin(nfClock * 3 + x)),
    w = s.length * 19 + 14;
  g.globalAlpha = clamp(t * 4 - 0.6, 0, 1);
  rect(PAPER, x - w / 2 - 3, y - 17, w + 6, 30, 8);
  rect(RED, x - w / 2, y - 14, w, 24, 6);
  g.fillStyle = '#ffe9a8';
  g.font = '800 19px system-ui,"Microsoft YaHei",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y - 1);
  g.textBaseline = 'alphabetic';
  if (tip) {
    // 头一回：箭头指着机关
    const b = calm ? 0 : 9 * Math.abs(Math.sin(nfClock * 4.4));
    poly(PAPER, x - 21, y - 47 - b, x + 21, y - 47 - b, x, y - 19 - b);
    poly(GOLD, x - 15, y - 44 - b, x + 15, y - 44 - b, x, y - 24 - b);
  }
  g.globalAlpha = 1;
}
function lampDraw(o: Gear, pop: number) {
  const lit = o.st === 'fire',
    t = o.t,
    end = FEAR.lampT - t;
  if (lit) {
    // 地上的大窗花：一下子铺开，慢慢转
    const q = 1 - Math.exp(-t * 7),
      a = Math.min(1, t * 6, end * 1.6);
    g.save();
    g.translate(o.x, o.y + 20);
    g.scale(1, 0.72);
    g.globalAlpha = 0.68 * a;
    g.rotate(calm ? 0 : t * 0.22);
    stamp(g, NF_FLOWER, 0, 0, (FEAR.lampR / 142) * q);
    g.restore();
    if (t < 0.5) {
      g.globalAlpha = 1 - t * 2;
      g.strokeStyle = '#ffd27a';
      g.lineWidth = 10 * (1 - t * 2) + 2;
      g.beginPath();
      g.ellipse(o.x, o.y + 20, FEAR.lampR * q, FEAR.lampR * 0.72 * q, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  ell(o.x, o.y + 72, 50 * pop, 11 * pop, '#0f4f4999');
  const k = pop * (lit && t < 0.3 && !calm ? 1 + 0.16 * Math.sin((t / 0.3) * Math.PI) : 1),
    on = lit && end > 0.25;
  put(NF_LAMP[on ? 1 : 0], o.x, o.y, k, 1, calm ? 0 : Math.sin(nfClock * 2.2) * 0.02);
}
function gongDraw(o: Gear, pop: number) {
  const lit = o.st === 'fire',
    t = o.t,
    sw = lit && !calm ? Math.sin(t * 34) * 7 * Math.exp(-t * 2.4) : 0;
  ell(o.x, o.y + 70, 62 * pop, 12 * pop, '#0f4f4999');
  put(NF_FRAME, o.x, o.y, pop);
  put(NF_GONG, o.x + sw, o.y + 4, pop * (lit ? 1 + 0.1 * Math.exp(-t * 9) : 1), 1, sw * 0.012);
  // 锤子：平时靠在边上，启动时抡上去
  const a = lit ? (t < 0.08 ? -0.9 + (t / 0.08) * 0.9 : -0.9 * Math.min(1, (t - 0.08) * 3)) : -0.9;
  put(NF_MALLET, o.x + 62 - (lit ? 12 * Math.exp(-t * 8) : 0), o.y + 18, pop, -1, -a);
}
// 整挂鞭炮和它的光边：只有左斜、右斜两种摆法，头一次用到时画好
const strTex: Record<string, any[]> = {};
const stringTex = (o: Gear) =>
  (strTex[o.a] ??= [
    texOf(440, 260, 1, () => {
      g.strokeStyle = '#ffd35e';
      g.lineWidth = 62;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      for (let i = 0; i < FEAR.crackN; i++) g.lineTo(...crackPt({ ...o, x: 0, y: 0 }, i));
      g.stroke();
    }),
    texOf(440, 260, 2, () => crackDraw({ ...o, x: 0, y: 0, st: 'fire', n: 0, t: 0, still: true } as any, 1, 0)),
  ]);
function crackDraw(o: Gear, pop: number, beat: number) {
  const n = FEAR.crackN,
    L = Array.from({ length: n }, (_, i) => crackPt(o, i)),
    left = i => o.st !== 'fire' || (o.rev ? n - 1 - i : i) >= o.n,
    show = Math.ceil(n * clamp(pop, 0, 1));
  if (o.st === 'ready' && show === n) {
    // 摆着没点的时候整挂一张贴图
    const [glow, body] = stringTex(o);
    g.globalAlpha = 0.2 + 0.14 * beat;
    stamp(g, glow, o.x, o.y);
    g.globalAlpha = 1;
    stamp(g, body, o.x, o.y);
    return;
  }
  g.strokeStyle = '#7a4a2a';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i < show; i++) if (left(i)) g.lineTo(L[i][0], L[i][1] + 1);
  g.stroke();
  for (let i = 0; i < show; i++) {
    if (!left(i)) continue;
    const [x, y] = L[i],
      [ax, ay] = L[Math.max(0, i - 1)],
      [bx, by] = L[Math.min(n - 1, i + 1)];
    // 点着以后，快轮到的几节先抖起来
    const near =
      o.st === 'fire' && !calm && !(o as any).still && (o.rev ? n - 1 - i : i) - o.n < 5
        ? Math.sin(nfClock * 60 + i) * 2
        : 0;
    ell(x, y + 9, 12, 4, '#0f4f4966');
    put(NF_CRACK, x, y + near, 1.05, 1, Math.atan2(by - ay, bx - ax));
  }
  for (const i of [0, n - 1]) if (i < show && left(i)) put(NF_HEAD, ...L[i], 1.1);
  if (o.st === 'fire' && o.n < n && !(o as any).still) {
    // 引信的火花
    const [x, y] = L[o.rev ? n - 1 - o.n : o.n];
    for (let i = 0; i < 7; i++) {
      const a = hash(i, Math.floor(nfClock * 30)) * TAU,
        r = 8 + 15 * hash(Math.floor(nfClock * 30), i);
      line(
        i % 2 ? '#fff3c4' : '#ffb03a',
        2.6,
        x + Math.cos(a) * 4,
        y + Math.sin(a) * 4,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
      );
    }
    circ(x, y, 6, '#fff8dc');
  }
}

const TEAR_AT = 0.24; // 前这么多秒纸还贴在身上，裂口从头顶往下走
// ---------- 年兽本身：乱窜和憋着要吼。返回 true 表示已经画好 ----------
export const nianSkinOf = e => nianLook(e.k, e.layer || 0);
export function nianPose(e): boolean {
  if (e.flee > 0) {
    const s = FEAR.flee - e.flee,
      go = s > FEAR.fleeWait,
      hop = calm || !go ? 0 : Math.abs(Math.sin(s * 15)) * 15,
      step = Math.floor(s * 9.5) % 2 ? 1 : -1,
      jump = s > TEAR_AT && !go && !calm ? Math.sin(((s - TEAR_AT) / (FEAR.fleeWait - TEAR_AT)) * Math.PI) * 30 : 0;
    if (go && !calm)
      // 身后一溜尘土
      for (let i = 1; i < 5; i++) {
        const q = (s * 6 + i) % 1,
          d = 26 + (i - 1 + q) * 24;
        g.globalAlpha = 0.5 * (1 - (i - 1 + q) / 4);
        circ(
          e.x - Math.cos(e.fa) * d + 9 * (hash(i, Math.floor(s * 6 + i)) - 0.5),
          e.y + 60 - Math.sin(e.fa) * d * 0.8,
          15 - i * 2 + 5 * q,
          '#fff3da',
        );
      }
    g.globalAlpha = 1;
    put(
      nianLook(e.k, e.layer, true),
      e.x,
      e.y - hop - jump,
      1,
      step,
      (go ? Math.cos(e.fa || 0) * 0.16 : 0) + (calm ? 0 : Math.sin(s * 15) * 0.07),
      e.fl > 0,
    );
    weep(e.x, e.y - hop - jump, s, 24, 12);
    if (s > 0.25 && s < 2) bubble(e.layer > 1 ? '别过来别过来！' : '哎哟妈呀！', e.x, e.y - e.r - 48 - jump);
    return true;
  }
  if (e.wind > 0) {
    const q = 1 - e.wind / FEAR.roarWarn,
      k = 1 + 0.2 * q + (calm ? 0 : Math.sin(q * 60) * 0.015 * q);
    put(nianSkinOf(e), e.x, e.y - 8 * q, k, 1, 0, e.fl > 0);
    if (e.scare > 0) scareDraw(e);
    // 四周的气往嘴里吸
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + hash(i, 4),
        p = (q * 3.2 + hash(i, 8)) % 1,
        r = 150 - 88 * p;
      g.globalAlpha = 0.85 * p;
      line(
        '#cfeef5',
        4,
        e.x + Math.cos(a) * (r + 20),
        e.y + 12 + Math.sin(a) * (r + 20) * 0.85,
        e.x + Math.cos(a) * r,
        e.y + 12 + Math.sin(a) * r * 0.85,
      );
    }
    g.globalAlpha = 1;
    bubble('要吼了……', e.x, e.y - e.r * k - 36);
    arc('#06302d', 8, e.x, e.y + 8, 84, -Math.PI / 2, -Math.PI / 2 + TAU);
    arc('#9fdcf2', 5, e.x, e.y + 8, 84, -Math.PI / 2, -Math.PI / 2 + TAU * q);
    return true;
  }
  return false;
}
// 眼泪往两边飙
function weep(x: number, y: number, t: number, ex: number, up: number) {
  for (let i = 0; i < 10; i++) {
    const d = i % 2 ? 1 : -1,
      q = (t * 2.1 + i * 0.1) % 1,
      px = x + d * (ex + 62 * q),
      py = y - up - 60 * q * (1 - q) * 1.7 + 46 * q * q;
    g.globalAlpha = Math.min(1, (1 - q) * 2);
    ell(px, py, 5.4 - q * 1.5, 7.6 - q * 2, '#fff', d * (0.9 - q));
    ell(px, py, 3.8 - q * 1.2, 5.8 - q * 1.8, '#5cc0f2', d * (0.9 - q));
  }
  g.globalAlpha = 1;
}

// ---------- 盖在怪上面的演出 ----------
export function nianTop() {
  const N: NianFight = P.nian;
  if (!N) return;
  for (const o of N.g) if (o.st === 'fire' && o.k === 'gong') gongWave(o);
  for (const e of N.ev) {
    if (e.k === 'pop') popDraw(e);
    if (e.k === 'roar') roarDraw(e);
    if (e.k === 'away') awayDraw(e);
  }
  for (const e of N.ev) if (e.k === 'tear') tearDraw(e);
  g.globalAlpha = 1;
  if (N.tip && mode === 'play') tipArrow(N);
}
// 三圈云头纹的声浪
function gongWave(o: Gear) {
  for (let i = 0; i < 3; i++) {
    const t = o.t - i * 0.13,
      q = t / FEAR.gongT;
    if (q <= 0 || q >= 1.25) continue;
    const r = FEAR.gongR * Math.min(1.1, q),
      a = clamp((1.25 - q) * 1.6, 0, 1);
    g.beginPath();
    for (let k = 0; k <= 72; k++) {
      const an = (k / 72) * TAU,
        rr = r * (1 + 0.035 * Math.abs(Math.sin(an * 12)));
      g.lineTo(o.x + Math.cos(an) * rr, o.y + Math.sin(an) * rr);
    }
    g.lineJoin = 'round';
    if (!i) {
      g.globalAlpha = a * 0.8;
      g.strokeStyle = '#a8480f';
      g.lineWidth = 17 * (1 - q * 0.4);
      g.stroke();
    }
    g.globalAlpha = a;
    g.strokeStyle = i ? '#f7c548' : '#ffe9a0';
    g.lineWidth = (i ? 4 : 9) * (1 - q * 0.4);
    g.stroke();
  }
  brush('咣！', o.x, o.y - 96 - 14 * o.t, 74, o.t, 1.1, '#ffe08a', '#9c1c22');
}
// 剪纸的爆炸花：红底黄芯，四种样子轮着用
const popTex: any[] = [];
const popStar = (v: number) => {
  for (const [k, c] of [
    [1, '#e2322f'],
    [0.74, '#ffb52e'],
    [0.42, '#fff8dc'],
  ] as [number, string][]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + v,
        rr = 52 * k * (i % 2 ? 0.58 : 0.9 + 0.3 * hash(i, v));
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.fill();
  }
};
function popDraw(e: NianEv) {
  const q = e.t / e.l,
    z = e.big ? 2.1 : 1,
    r = (17 + 25 * Math.sqrt(q)) * z;
  // 烟
  g.globalAlpha = 0.35 * (1 - q);
  circ(e.x + 6, e.y - 10 - 26 * q, r * 0.8, '#e9ddcc');
  g.globalAlpha = 1 - q;
  stamp(g, (popTex[e.i % 4] ??= texOf(150, 150, 2, () => popStar(e.i % 4))), e.x, e.y, (r * (1 - q * 0.25)) / 52);
  if (e.i % 6 === 2)
    brush('啪', e.x + 20, e.y - 34 - 20 * q, 30, e.t, e.l, '#fff3c4', '#b81f27', (e.i % 4) * 0.1 - 0.15);
  if (e.big) brush('砰！', e.x, e.y - 60, 60, e.t, e.l, '#ffe08a', '#b81f27');
}
function roarDraw(e: NianEv) {
  const q = e.t / e.l;
  for (let i = 0; i < 4; i++) {
    const p = q * 1.3 - i * 0.12;
    if (p <= 0 || p >= 1) continue;
    g.globalAlpha = (1 - p) * 0.75;
    arc('#8fb9e8', 12 * (1 - p) + 2, e.x, e.y, 60 + 420 * p, 0, TAU);
  }
  brush('吼！', e.x, e.y - 100, 64, e.t, e.l, '#dff2ff', '#28466e', 0.08);
}
// 哭着逃出院子
function awayDraw(e: NianEv) {
  const t = e.t,
    run = Math.max(0, t - 0.42),
    x = e.x + e.d * (330 * run + 260 * run * run),
    hop = calm ? 0 : run ? Math.abs(Math.sin(run * 14)) * 20 : Math.sin(Math.min(1, t / 0.42) * Math.PI) * 36,
    y = e.y - hop - 26 * run;
  ell(x, e.y - 26 * run + 66, 46 - hop * 0.6, 12, '#0f4f4988');
  if (!calm)
    for (let i = 1; run > 0 && i < 6; i++) {
      const q = (run * 7) % 1,
        d = 30 + (i + q) * 30;
      if (d > 330 * run + 40) break;
      g.globalAlpha = 0.6 * (1 - (i + q) / 7);
      circ(x - e.d * d, e.y - 26 * run + 60 - 5 * hash(i, 3), 8 + i * 2.4, '#fff3da');
    }
  g.globalAlpha = 1;
  put(
    NIAN_SP[e.b].bare[Math.floor(t * 10) % 2],
    x,
    y,
    1,
    1,
    e.d * (run ? 0.2 : 0) + (calm ? 0 : Math.sin(t * 20) * 0.05),
  );
  weep(x, y, t, 20, 24);
  if (t > 0.3) bubble(t < 1.3 ? '呜呜，年画很贵的！' : '我只想一起守岁！', x, y - 88);
}
// 刺啦一声：旧的一层从中间裂成两半，翻着落下
function tearDraw(e: NianEv) {
  const t = e.t,
    s = nianLook(e.b, e.from),
    z = tearEdge(11, e.s),
    h = s.h,
    w = s.w,
    ty = i => -h / 2 + (h * i) / 11;
  const half = (d: number) => {
    g.beginPath();
    g.moveTo((d * w) / 2, -h / 2);
    for (let i = 0; i <= 11; i++) g.lineTo(z[i], ty(i));
    g.lineTo((d * w) / 2, h / 2);
    g.closePath();
  };
  const edge = (upto: number, wd: number) => {
    g.beginPath();
    for (let i = 0; i <= upto; i++) g.lineTo(z[i], ty(i));
    g.strokeStyle = '#fffaf0';
    g.lineWidth = wd;
    g.lineJoin = 'round';
    g.stroke();
  };
  if (t < TEAR_AT) {
    const q = t / TEAR_AT,
      sh = calm ? 0 : Math.sin(t * 90) * 4;
    put(s, e.x + sh, e.y, 1.03);
    g.save();
    g.translate(e.x + sh, e.y);
    edge(Math.ceil(q * 11), 9);
    g.restore();
  } else {
    const p = t - TEAR_AT,
      q = p / (e.l - TEAR_AT);
    for (const d of [-1, 1]) {
      g.save();
      g.globalAlpha = clamp((1 - q) * 2.4, 0, 1);
      // 先往两边掀开，再像纸一样晃着落
      const o = 1 - Math.exp(-p * 5);
      g.translate(e.x + d * (14 + 92 * o) + (calm ? 0 : Math.sin(p * 7) * 9), e.y - 46 * o + 190 * p * p);
      g.rotate(d * (0.12 + 0.95 * o + 0.3 * p));
      g.scale(calm ? 1 : Math.cos(p * 3.4) * 0.35 + 0.65, 1);
      g.save();
      half(d);
      g.clip();
      g.drawImage(s.n, -w / 2, -h / 2, w, h);
      g.restore();
      edge(11, 6);
      g.restore();
    }
    // 碎纸片
    const cols = nianScrap(e.b, e.from);
    for (let i = 0; i < 34; i++) {
      const a = hash(i, e.s) * TAU,
        v = 70 + 170 * hash(e.s, i),
        o = 1 - Math.exp(-p * 4),
        x = e.x + Math.cos(a) * v * o + Math.sin(p * 6 + i) * 6,
        y = e.y + Math.sin(a) * v * o * 0.8 - 40 * o + 120 * p * p,
        r = 4 + 6 * hash(i, 77),
        c = Math.cos(a + p * 7) * r,
        n = Math.sin(a + p * 7) * r;
      g.globalAlpha = clamp((1 - q) * 2.5, 0, 1);
      poly(i % 4 ? cols[i % cols.length] : '#fffaf0', x - c, y - n, x + n * 0.7, y - c * 0.7, x + c, y + n * 0.6);
    }
  }
  brush('刺啦！', e.x + 6, e.y - 122, 72, t, 1.15, '#fff', RED, -0.1);
}
// 新手箭头：从玩家指向最近的机关
function tipArrow(N: NianFight) {
  let o: Gear = null,
    d = 1e9;
  for (const q of N.g) {
    if (q.st !== 'ready') continue;
    const m = Math.hypot(q.x - P.x, q.y - P.y);
    if (m < d) {
      d = m;
      o = q;
    }
  }
  if (!o || d < 90) return;
  nfArrow(o);
}
export function nfArrow(o: { x: number; y: number }) {
  g.save();
  g.translate(P.x, P.y);
  g.rotate(Math.atan2(o.y - P.y, o.x - P.x));
  g.translate(62 + (calm ? 0 : 9 * Math.abs(Math.sin(nfClock * 4.4))), 0);
  poly(PAPER, -5, -13, 14, -13, 14, -25, 44, 0, 14, 25, 14, 13, -5, 13);
  poly(RED, 0, -8, 19, -8, 19, -15, 36, 0, 19, 15, 19, 8, 0, 8);
  g.restore();
}

// ---------- 屏幕层：机关在屏幕外时的指示、新手提示 ----------
export function nianOverlay(sign = 1) {
  const N: NianFight = P.nian;
  if (!N) return;
  const seal = P.door?.seal;
  for (const o of seal?.st === 'ready' ? [...N.g, { ...seal, k: 'seal' }] : N.g) {
    if (o.k !== 'seal' && o.st !== 'ready') continue;
    const dx = (o.x - P.x) * sign,
      dy = (o.y - P.y) * sign;
    if (Math.abs(dx) < W / 2 - 6 && Math.abs(dy) < H / 2 - 6) continue;
    const k = Math.min((W / 2 - 46 - cpPad()) / Math.abs(dx || 1), (H / 2 - 90) / Math.abs(dy || 1)),
      x = W / 2 + dx * k,
      y = H / 2 + dy * k;
    g.save();
    g.translate(x, y);
    circ(0, 0, 25, RED);
    circ(0, 0, 21, '#ffe9b0');
    g.rotate(Math.atan2(dy, dx));
    poly(GOLD, 27, -10, 41, 0, 27, 10);
    g.restore();
    put(o.k === 'seal' ? SP.couplet : NF_ICON[o.k], x, y, 0.7);
  }
  if (!N.tip || mode !== 'play' || !N.g.some(o => o.st === 'ready')) return;
  const s = FEAR_TXT.tip,
    z = Math.min(24, W / (s.length + 3)),
    w = z * (s.length + 1.4),
    y = H * (W < H ? 0.65 : 0.86); // 手机右下角有按钮，往上让一让
  rect(PAPER, W / 2 - w / 2 - 3, y - z * 0.95 - 3, w + 6, z * 1.9 + 6, 12);
  rect(RED, W / 2 - w / 2, y - z * 0.95, w, z * 1.9, 10);
  g.fillStyle = '#ffe9a8';
  g.font = `800 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, W / 2, y + 1);
  g.textBaseline = 'alphabetic';
}

// ---------- 血条下面的恐惧条：变了才动页面 ----------
let fearS = '';
export function fearHud(b) {
  const on = !!b?.fin,
    n = on ? Math.floor(clamp(b.fear || 0, 0, FEAR.max)) : 0,
    lay = on ? b.layer || 0 : 0,
    t = !on ? '' : b.flee > 0 ? '吓坏了！' : b.scare > 0 ? `恐惧 ${n}%　×${FEAR.scare}` : `恐惧 ${n}%`,
    s = [on, n, lay, t].join();
  if (s === fearS) return;
  fearS = s;
  $('fear').hidden = !on;
  if (!on) return;
  $('feart').textContent = t;
  $('fearf').style.transform = `scaleX(${n / FEAR.max})`;
  $('fear').className = b.flee > 0 ? 'run' : n >= 75 ? 'hot' : '';
  $('fearn').textContent = `已撕 ${lay}/${FEAR.layers} 层`;
  $('fear').setAttribute('aria-label', `恐惧 ${n}%，涨满撕一层，已撕 ${lay} 层，撕满 ${FEAR.layers} 层就逃走`);
}
