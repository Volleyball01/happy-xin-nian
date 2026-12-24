// 剪窗花的绘制。卡顿全在“把整张花画出来”那一步，所以拆成很多小任务，趁收纸和抖纸的一秒里每帧做一点；
// 画好的都是贴图，展开、法阵和收尾只是贴图。只看状态，不改玩法，不用对局随机数。
import { W, H, S, P, T } from './state';
import { TAU, clamp } from './util';
import { g, setG, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite } from './gfx';
import { main, calm } from './dom';
import { mul } from './save';
import { qualNow } from './quality-ui';
import { SP } from './sprites';
import { face } from './sprites-hero';
import { PC, pcShow, pcFull, pcBusy, pcEase, pcGranny, type PcShow, type PcOpen } from './papercut';
import { cutPolyPath, cutNum, type CutArt } from './papercut-gen';

type Cv = HTMLCanvasElement;
const pcCv = (w: number, h = w): Cv => {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
};
const pcMixN = (a: number, b: number, t: number) => a + (b - a) * t;
const pcBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
// 大字先写到贴图上再放大缩小：毛笔字每帧换字号重描边很慢，展开那一下会卡
const pcWords = new Map<string, { c: Cv; w: number; h: number }>();
function pcWord(t: string, n: number, c: string, edge: string) {
  const key = [t, n, c, edge].join('|');
  let q = pcWords.get(key);
  if (q) return q;
  const z = Math.min(n > 60 ? 1.2 : 2, S),
    w = n * (t.length + 0.6),
    h = n * 1.5,
    m = pcCv(w * z, h * z),
    x = m.getContext('2d');
  x.setTransform(z, 0, 0, z, (w * z) / 2, (h * z) / 2);
  x.font = `400 ${n}px "Ma Shan Zheng",KaiTi,serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = n * 0.16;
  x.strokeStyle = edge;
  x.strokeText(t, 0, 0);
  x.fillStyle = c;
  x.fillText(t, 0, 0);
  pcWords.set(key, (q = { c: m, w, h }));
  return q;
}
function pcText(t: string, x: number, y: number, n: number, k = 1, c = PAPER, a = 1, edge = '#5a0a12') {
  if (!(a > 0)) return;
  const q = pcWord(t, n, c, edge);
  g.globalAlpha = Math.min(1, a);
  g.drawImage(q.c, x - (q.w * k) / 2, y - (q.h * k) / 2, q.w * k, q.h * k);
  g.globalAlpha = 1;
}

// ---------- 贴纸 ----------
const pcBlade = (open: number, c = '#e9eff0') => {
  for (const s of [-1, 1]) {
    g.save();
    g.rotate(s * open);
    poly(c, -3.4, 2, -2.6, -20, 0.6, -27, 3.2, -18, 3.4, 2);
    line('#9fb0b5', 1.2, s * 1.4, 0, s, -20);
    arc(RED, 4.4, s * 1.5, 12, 6.5, 0, 7);
    g.restore();
  }
  circ(0, 1, 3, GOLD);
};
const PC_SCISSOR = [0.1, 0.24, 0.4].map(o => sprite(44, 60, () => pcBlade(o)));
const pcBun = (x: number, y: number, r: number, c: string) => {
  for (let k = 0; k < 5; k++) circ(x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.78, c);
  circ(x, y, r * 0.55, GOLD);
};
const pcGrannyArt = () => {
  circ(0, -30, 9, '#e8e4e0');
  circ(0, -30, 4, '#cfc8c4');
  poly('#5a3480', -15, 8, 15, 8, 21, 36, -21, 36);
  rect(GOLD, -20, 30, 40, 4, 1);
  rect(INK, -13, 35, 10, 5, 2);
  rect(INK, 3, 35, 10, 5, 2);
  pcBun(-8, 18, 2.6, '#e58a96');
  pcBun(8, 22, 2.6, '#e58a96');
  line('#7d4ea3', 8, -14, 13, -20, 24);
  line('#7d4ea3', 8, 14, 13, 21, 6);
  circ(-20, 26, 4, '#f3c9a0');
  circ(22, 3, 4, '#f3c9a0');
  circ(0, -8, 17, '#e8e4e0');
  face('#f3c9a0');
  g.fillStyle = '#e8e4e0';
  g.beginPath();
  g.arc(0, -8, 14, Math.PI * 1.02, -0.06);
  g.quadraticCurveTo(0, -18, -14, -8);
  g.fill();
  arc(INK, 1.4, -5, -3, 4.6, 0, 7);
  arc(INK, 1.4, 5, -3, 4.6, 0, 7);
  line(INK, 1.4, -0.6, -3, 0.6, -3);
  pcBun(12, -21, 3.2, RED);
  g.save();
  g.translate(25, -8);
  g.rotate(0.3);
  g.scale(0.8, 0.8);
  pcBlade(0.3);
  g.restore();
};
const PC_GRANNY = sprite(66, 84, pcGrannyArt);
// 红纸摊：老婆婆、小桌和一叠红纸，桌前贴着一张小窗花
SP.papercut = sprite(112, 92, () => {
  g.save();
  g.translate(-22, -6);
  pcGrannyArt();
  g.restore();
  rect('#6b3318', -2, 14, 6, 28, 2);
  rect('#6b3318', 44, 14, 6, 28, 2);
  rect('#a85b2c', -8, 6, 62, 10, 3);
  poly('#c9252d', 0, 16, 47, 16, 44, 33, 24, 39, 3, 33);
  line(GOLD, 1.8, 2, 20, 45, 20);
  poly('#e8453c', 4, 5, 34, 5, 40, -3, 12, -3);
  poly('#c9252d', 6, 2, 36, 2, 42, -6, 14, -6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ell(24 + Math.cos(a) * 5, 28 + Math.sin(a) * 5, 3.4, 1.6, '#ffd466', a);
  }
  circ(24, 28, 2, '#ffd466');
});

// ---------- 一张花的全部贴图 ----------
type Face = { front: Cv; back: Cv; dark: Cv; shade: Cv };
type Flap = { f: Cv; b: Cv; d: Cv; key: string };
type PcArt = {
  own: PcShow;
  sheet: Cv;
  live: Cv;
  at: number; // 路线画到第几个点了
  len: number;
  paper: Face | null; // 剪过的红纸，收起来时用
  flower: Face | null; // 成品
  glow: Cv;
  rays: Cv;
  flap: Flap[];
  job: Generator<number | void, void>;
  ready: boolean;
};
let pcA: PcArt | null = null;
let pcFibre: Cv;
function* pcFibreJob() {
  if (pcFibre) return;
  const c = pcCv(256),
    x = c.getContext('2d'),
    r = mul(42);
  for (let i = 0; i < 700; i++) {
    x.strokeStyle = r() < 0.5 ? 'rgba(255,190,160,.10)' : 'rgba(70,0,8,.10)';
    x.lineWidth = 0.6 + r();
    const a = r() * 256,
      b = r() * 256,
      t = r() * 6.3,
      l = 4 + r() * 16;
    x.beginPath();
    x.moveTo(a, b);
    x.quadraticCurveTo(
      a + Math.cos(t) * l,
      b + Math.sin(t) * l,
      a + Math.cos(t + 0.5) * l * 1.7,
      b + Math.sin(t + 0.5) * l * 1.7,
    );
    x.stroke();
    if (i % 120 === 119) yield;
  }
  pcFibre = c;
}
// 画布的活要等它被用到才真正交给显卡。每做完一步就往主画面贴一个看不见的点，让这一帧就把它做掉，别攒到展开那一下
const pcFlush = (c: Cv) => {
  main.globalAlpha = 0.004;
  main.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1);
  main.globalAlpha = 1;
};
const pcTint = (src: Cv, n: number, col: string) => {
  const c = pcCv(n),
    x = c.getContext('2d');
  x.drawImage(src, 0, 0, n, n);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = col;
  x.fillRect(0, 0, n, n);
  return c;
};
function pcSoft(src: Cv, n: number, col: string, k: number, a: number, times: number) {
  const m = pcTint(src, n, col),
    c = pcCv(n),
    x = c.getContext('2d');
  x.globalAlpha = a;
  for (let i = 0; i < times; i++)
    x.drawImage(m, Math.cos(i * 2.4) * Math.sqrt(i) * k, Math.sin(i * 2.4) * Math.sqrt(i) * k);
  return c;
}
const PC_INSET = 0.965; // 成品图四周留一圈，影子和光晕不会被画布边切断
const pcFold = (x: CanvasRenderingContext2D, n: number, N: number, i: number, k = 1) => {
  const h = n / 2,
    a = ((i >> 1) * TAU) / N,
    m = i & 1 ? -1 : 1,
    c = Math.cos(a) * h * k,
    s = Math.sin(a) * h * k;
  x.setTransform(c, s, -s * m, c * m, h, h);
};
// 铺在地上的整张红纸，带折痕
function* pcSheetJob(A: PcArt) {
  pcWords.clear(); // 字体可能刚下载好，每次重写
  yield* pcFibreJob();
  const n = A.sheet.width,
    x = A.sheet.getContext('2d'),
    N = A.own.N;
  x.setTransform(n / 2, 0, 0, n / 2, n / 2, n / 2);
  x.fillStyle = '#cb2028';
  x.beginPath();
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * TAU,
      r = 0.985 + 0.004 * Math.sin(a * 37) + 0.003 * Math.sin(a * 91);
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x.fill();
  x.globalCompositeOperation = 'source-atop';
  const q = x.createRadialGradient(-0.2, -0.3, 0, 0, 0, 1);
  q.addColorStop(0, 'rgba(255,96,70,.4)');
  q.addColorStop(1, 'rgba(110,4,18,.3)');
  x.fillStyle = q;
  x.fillRect(-1, -1, 2, 2);
  yield;
  // 折起来再摊开的纸，折面一明一暗
  for (let i = 0; i < N * 2; i++) {
    const a = (i * Math.PI) / N,
      c = Math.cos(a),
      s = Math.sin(a);
    x.fillStyle = i % 2 ? 'rgba(90,0,12,.13)' : 'rgba(255,150,120,.07)';
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, 1.02, a, a + Math.PI / N);
    x.fill();
    for (const [w, col, d] of [
      [0.004, 'rgba(80,0,10,.5)', 0],
      [0.003, 'rgba(255,170,140,.4)', 0.004],
    ] as [number, string, number][]) {
      x.lineWidth = w;
      x.strokeStyle = col;
      x.beginPath();
      x.moveTo(-s * d, c * d);
      x.lineTo(c - s * d, s + c * d);
      x.stroke();
    }
  }
  x.lineWidth = 0.006;
  x.strokeStyle = 'rgba(240,180,41,.75)';
  x.setLineDash([0.03, 0.022]);
  x.beginPath();
  x.arc(0, 0, 0.83, 0, TAU);
  x.stroke();
  x.setLineDash([]);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = x.createPattern(pcFibre, 'repeat');
  x.fillRect(0, 0, n, n);
  pcFlush(A.sheet);
  yield;
  A.live.getContext('2d').drawImage(A.sheet, 0, 0);
  A.at = 1;
  pcFlush(A.live);
  for (const t of ['开剪！', '剪好啦！']) {
    yield;
    pcFlush(t === '开剪！' ? pcWord(t, 84, PAPER, '#5a0a12').c : pcWord(t, 80, '#ffe9a8', '#5a0a12').c);
  }
  for (let i = PC.sec; i > 0; i--) {
    yield;
    pcFlush(pcWord(String(i), 96, i <= 3 ? '#ffb27a' : PAPER, '#5a0a12').c);
  }
}
// 边剪边看：只画新走的那一小段。脚下是真剪开的口子，别的瓣上透出影子
function pcSnip(A: PcArt) {
  const p = A.own.track,
    n = A.live.width,
    N = A.own.N;
  if (!A.at || p.length - A.at < 2) return;
  const from = Math.max(0, A.at - 2),
    x = A.live.getContext('2d'),
    q = new Path2D();
  let d = 0;
  q.moveTo(p[from][0], p[from][1]);
  for (let i = from + 1; i < p.length; i++) {
    q.lineTo(p[i][0], p[i][1]);
    d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  }
  A.at = p.length;
  if (d < 1e-4) return;
  A.len += d;
  const w = 0.04 + 0.009 * Math.sin(A.len * 9);
  x.lineCap = x.lineJoin = 'round';
  x.globalCompositeOperation = 'source-atop';
  x.lineWidth = w;
  x.strokeStyle = '#93161f';
  for (let i = 1; i < N * 2; i++) {
    pcFold(x, n, N, i);
    x.stroke(q);
  }
  pcFold(x, n, N, 0);
  x.strokeStyle = '#ffd466';
  x.lineWidth = w + 0.014;
  x.stroke(q);
  x.globalCompositeOperation = 'destination-out';
  x.lineWidth = w;
  x.stroke(q);
  x.setTransform(1, 0, 0, 1, 0, 0);
}
function* pcPaperJob(A: PcArt) {
  const n = A.live.width,
    f = { front: A.live } as Face;
  f.back = pcTint(A.live, n >> 1, '#e58273');
  pcFlush(f.back);
  yield;
  f.dark = pcTint(A.live, n >> 1, '#6d0812');
  f.shade = pcTint(A.live, n >> 2, '#1c0507');
  pcFlush(f.dark);
  A.paper = f;
}
// 成品：花纹 → 镂空 → 金边 → 正反面、厚度、影子、光
function* pcFlowerJob(A: PcArt, c: CutArt) {
  const lv = qualNow(),
    n = Math.round(clamp(Math.min(W, H) * S * 1.02, 560, [1152, 896, 640][lv]) / 8) * 8,
    u = n / 1600,
    N = c.N,
    all = new Path2D(),
    keep = new Path2D(),
    own = new Path2D(),
    // 三张草稿纸轮着用
    scr = [pcCv(n), pcCv(n), pcCv(n)],
    ctx = scr.map(q => q.getContext('2d'));
  const wipe = (i: number) => {
    const x = ctx[i];
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.clearRect(0, 0, n, n);
    return x;
  };
  for (const s of c.shapes) {
    for (const p of s.cut || []) cutPolyPath(all, p);
    for (const p of s.keep || []) cutPolyPath(keep, p);
    if (s.mine) for (const p of s.cut) cutPolyPath(own, p);
  }
  for (const p of c.deco) cutPolyPath(all, p);
  for (const d of [...c.shapes.flatMap(s => s.dots || []), ...c.decoDots]) {
    all.moveTo(d[0] + d[2], d[1]);
    all.arc(d[0], d[1], d[2], 0, TAU);
  }
  yield;
  const mask = pcCv(n),
    m = mask.getContext('2d'),
    [holes, sa, sb] = scr,
    hx = ctx[0];
  m.fillStyle = '#fff';
  m.beginPath();
  for (let i = 0; i < 960; i++) {
    const a = (i / 960) * TAU,
      r = (c.outline(a) * n * PC_INSET) / 2;
    m.lineTo(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r);
  }
  m.fill();
  yield;
  hx.fillStyle = '#fff';
  for (let i = 0; i < N * 2; i++) {
    hx.globalCompositeOperation = 'source-over';
    pcFold(hx, n, N, i, PC_INSET);
    hx.fill(all, 'nonzero');
    if (i % 2) {
      pcFlush(holes);
      yield;
    }
  }
  hx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < N * 2; i++) {
    pcFold(hx, n, N, i, PC_INSET);
    hx.fill(keep);
  }
  m.globalCompositeOperation = 'destination-out';
  m.drawImage(holes, 0, 0);
  pcFlush(mask);
  yield;
  // 金边：剪口往纸里扩一圈，再裁到纸上
  const gold = pcCv(n),
    gx = gold.getContext('2d');
  let x = wipe(1);
  x.fillStyle = '#f0b429';
  x.fillRect(0, 0, n, n);
  x.globalCompositeOperation = 'destination-out';
  x.drawImage(mask, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    gx.drawImage(sa, Math.cos(a) * 2.4 * u, Math.sin(a) * 2.4 * u);
    if (i === 3) {
      pcFlush(gold);
      yield;
    }
  }
  pcFlush(gold);
  yield;
  // 玩家亲手剪的那几刀，金边描得更粗，一眼认得出来
  x = wipe(2);
  x.fillStyle = '#ffd466';
  for (let i = 0; i < N * 2; i++) {
    pcFold(x, n, N, i, PC_INSET);
    x.fill(own);
    if (i % 4 === 3) {
      pcFlush(sb);
      yield;
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    gx.drawImage(sb, Math.cos(a) * 6 * u, Math.sin(a) * 6 * u);
    if (i === 4) {
      pcFlush(gold);
      yield;
    }
  }
  gx.globalCompositeOperation = 'destination-in';
  gx.drawImage(mask, 0, 0);
  pcFlush(gold);
  yield;
  const front = pcTint(mask, n, '#cb2028'),
    f = front.getContext('2d');
  f.globalCompositeOperation = 'source-atop';
  const q = f.createRadialGradient(n * 0.42, n * 0.36, 0, n / 2, n / 2, n * 0.52);
  q.addColorStop(0, 'rgba(255,96,70,.42)');
  q.addColorStop(0.55, 'rgba(220,40,40,.05)');
  q.addColorStop(1, 'rgba(110,4,18,.38)');
  f.fillStyle = q;
  f.fillRect(0, 0, n, n);
  f.fillStyle = f.createPattern(pcFibre, 'repeat');
  f.fillRect(0, 0, n, n);
  pcFlush(front);
  yield;
  // 纸边的高光和暗边，显出厚度
  for (const [d, col, a] of [
    [2.4, '#ff9a80', 0.75],
    [-2.6, '#6a0712', 0.7],
  ] as [number, string, number][]) {
    x = wipe(1);
    x.drawImage(mask, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, n, n);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(mask, d * u, d * u);
    f.globalAlpha = a;
    f.drawImage(sa, 0, 0);
    pcFlush(front);
    yield;
  }
  f.globalAlpha = 0.9;
  f.drawImage(gold, 0, 0);
  pcFlush(front);
  yield;
  const back = pcTint(mask, n >> 1, '#e58273'),
    dark = pcTint(mask, n >> 1, '#6d0812');
  pcFlush(back);
  pcFlush(dark);
  yield;
  const shade = pcSoft(mask, n >> 2, '#1c0507', 1.3, 0.14, 12);
  pcFlush(shade);
  yield;
  // 发光的金边
  A.glow = pcCv(n >> 1);
  x = A.glow.getContext('2d');
  x.globalCompositeOperation = 'lighter';
  x.globalAlpha = 0.11;
  for (let i = 0; i < 10; i++)
    x.drawImage(gold, Math.cos(i * 2.4) * Math.sqrt(i) * 1.7, Math.sin(i * 2.4) * Math.sqrt(i) * 1.7, n >> 1, n >> 1);
  x.globalAlpha = 1;
  x.drawImage(gold, 0, 0, n >> 1, n >> 1);
  pcFlush(A.glow);
  yield;
  // 从镂空里透出来的光：反复放大叠加，叠五遍就很柔
  let r0 = pcCv(400),
    r1 = pcCv(400);
  r0.getContext('2d').drawImage(pcTint(holes, 200, '#ffb43c'), 100, 100);
  for (let i = 0, k = 1.02; i < 5; i++, k *= k) {
    const y = r1.getContext('2d');
    y.globalCompositeOperation = 'copy';
    y.globalAlpha = 0.62;
    y.drawImage(r0, 0, 0);
    y.globalCompositeOperation = 'lighter';
    y.globalAlpha = 0.5;
    y.drawImage(r0, 200 - 200 * k, 200 - 200 * k, 400 * k, 400 * k);
    [r0, r1] = [r1, r0];
  }
  A.rays = r0;
  pcFlush(r0);
  yield;
  // 结算页用的小图
  const pic = pcCv(360);
  pic.getContext('2d').drawImage(front, 0, 0, 360, 360);
  if (P.pc) (P.pc.pics ||= []).push({ pic, name: A.own.name });
  A.flower = { front, back, dark, shade };
  yield;
  pcFlap(A, 0, A.flower);
  for (const [t, , , size, zoom] of pcTitles(A.own)) {
    yield;
    pcFlush(pcWord(t, size, zoom ? '#ffe9a8' : PAPER, '#5a0a12').c);
  }
}
function* pcJobs(A: PcArt): Generator<number | void, void> {
  yield* pcSheetJob(A);
  while (A.own.st === 'lay' || A.own.st === 'cut') yield 1;
  pcSnip(A);
  yield* pcPaperJob(A);
  while (!A.own.art) yield 1;
  yield* pcFlowerJob(A, A.own.art);
}
// 每帧做一点。平常每帧几毫秒；离要用的时候越近做得越急，保证不缺图
function pcWork(s: PcShow) {
  if (pcA?.own !== s) {
    const n = Math.round(clamp(PC.R * 2 * S * 1.02, 400, [1100, 860, 640][qualNow()]) / 4) * 4;
    pcA = {
      own: s,
      sheet: pcCv(n),
      live: pcCv(n),
      at: 0,
      len: 0,
      paper: null,
      flower: null,
      glow: null,
      rays: null,
      flap: [],
      job: null,
      ready: false,
    };
    pcA.job = pcJobs(pcA);
  }
  const A = pcA;
  if (s.st === 'cut') pcSnip(A);
  if (A.ready) return A;
  const must = () =>
      (s.st === 'cut' && !A.at) ||
      (s.st === 'lift' && !A.paper) ||
      (['open', 'hold', 'array', 'burn', 'sweep'].includes(s.st) && !A.flower),
    ms = s.st === 'shake' && s.tm.shake - s.tt < 0.3 ? 9 : 4,
    t0 = performance.now();
  // 前面先把手上的做完，再看时间
  for (let i = 0; i < 400 && !A.ready; i++) {
    const r = A.job.next();
    A.ready = !!r.done;
    if (r.value) break; // 在等玩家剪完，或等几何算好
    if (!must() && performance.now() - t0 > ms) break;
  }
  return A;
}

// ---------- 翻纸 ----------
const pcFit = () => Math.min(W, H) / 2;
type Pose = { r: number; rot: number; y: number };
// 某一段扇形该怎么摆：弧朝上，重心在屏幕正中，小扇形拉近看
function pcPose(a: number, b: number, N: number): Pose {
  const al = Math.PI / N,
    h = Math.min(Math.PI, ((b - a) * al) / 2),
    f = pcFit(),
    whole = h > 3.1,
    w = h > Math.PI / 2 ? 2 : 2 * Math.sin(h),
    t = h > Math.PI / 2 ? 1 - Math.cos(h) : 1,
    r = whole ? f : Math.min(f * 2.1, (H * 0.74) / t, (W * 0.92) / w);
  const rot = -Math.PI / 2 - ((a + b) / 2) * al;
  // 全展开时转到整瓣数，花和剪的时候方向一致
  return { r, rot: whole ? Math.round(rot / (2 * al)) * 2 * al : rot, y: whole ? 0 : r * (1 - t / 2) };
}
const pcLerp = (a: Pose, b: Pose, t: number): Pose => ({
  r: pcMixN(a.r, b.r, t),
  rot: pcMixN(a.rot, b.rot, t),
  y: pcMixN(a.y, b.y, t),
});
// 把要翻的那一扇先画正、铰链放平，之后只切横条。备两份：上一扇还在翻时就把下一扇准备好
function pcFlap(A: PcArt, i: number, src: Face): Flap {
  const s = A.own.steps[i],
    key = (src === A.flower ? 'f' : 'p') + i,
    k = i % 2,
    old = A.flap[k];
  if (old?.key === key) return old;
  const n = src.front.width,
    al = Math.PI / A.own.N,
    q: Flap =
      old && old.f.width === n ? old : { f: pcCv(n, n / 2), b: pcCv(n / 2, n / 4), d: pcCv(n / 4, n / 8), key: '' };
  for (const [c, im] of [
    [q.f, src.front],
    [q.b, src.back],
    [q.d, src.dark],
  ] as [Cv, Cv][]) {
    const x = c.getContext('2d'),
      h = c.width / 2;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.save();
    x.translate(h, 0);
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, h * 1.01, 0, s.m * al);
    x.closePath();
    x.clip();
    x.scale(1, s.side);
    x.rotate(-s.hinge * al);
    x.drawImage(im, -h, -h, 2 * h, 2 * h);
    x.restore();
    pcFlush(c);
  }
  q.key = key;
  return (A.flap[k] = q);
}
function pcFan(A: PcArt, src: Face, p: Pose, a: number, b: number, layers: number) {
  const al = Math.PI / A.own.N,
    r = p.r,
    part = b - a < 2 * A.own.N;
  const one = (im: Cv, dx: number, dy: number) => {
    g.save();
    g.translate(dx, dy);
    if (part) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r * 1.02, p.rot + a * al, p.rot + b * al);
      g.closePath();
      g.clip();
    }
    g.rotate(p.rot);
    g.drawImage(im, -r, -r, 2 * r, 2 * r);
    g.restore();
  };
  const u = r / 340;
  g.globalAlpha = 0.5;
  one(src.shade, 9 * u, 16 * u + layers * u);
  g.globalAlpha = 1;
  for (let i = layers; i > 0; i--) one(i % 2 ? src.dark : src.back, 0, i * 1.7 * u);
  one(src.front, 0, 0);
}
// 翻纸：切成横条，离铰链越远越慢，就有了纸的弯曲
function pcTurn(A: PcArt, src: Face, i: number, q: number, p: Pose) {
  const s = A.own.steps[i],
    fl = pcFlap(A, i, src),
    al = Math.PI / A.own.N,
    n = [40, 30, 22][qualNow()],
    r = p.r,
    dh = r / n,
    lag = 0.42,
    es: { i: number; y0: number; y1: number; k: number; z: number; psi: number }[] = [];
  let y = 0,
    z = 0;
  for (let j = 0; j < n; j++) {
    const w = clamp(q * (1 + lag) - lag * (j / n), 0, 1),
      psi = Math.PI * (1 - pcEase(w)),
      y1 = y + Math.cos(psi) * dh,
      z1 = z + Math.sin(psi) * dh,
      k0 = 1 + z / (r * 2.3),
      k1 = 1 + z1 / (r * 2.3);
    es.push({ i: j, y0: y * k0, y1: y1 * k1, k: (k0 + k1) / 2, z: z + z1, psi });
    y = y1;
    z = z1;
  }
  g.save();
  g.rotate(p.rot + s.hinge * al);
  g.scale(1, s.side);
  // 影子
  const lift = Math.min(1, z / r + 0.15);
  g.save();
  g.globalAlpha = 0.34;
  g.translate(r * 0.03 * lift, r * 0.06 * lift * s.side);
  g.scale(1 + lift * 0.06, y / r || 0.001);
  g.drawImage(fl.d, -r, 0, 2 * r, r);
  g.restore();
  es.sort((a, b) => a.z - b.z);
  const strip = (im: Cv, e: (typeof es)[0], hh: number) => {
    const h = im.height / n;
    g.drawImage(im, 0, e.i * h, im.width, h, -r * e.k, 0, 2 * r * e.k, hh);
  };
  for (const e of es) {
    const up = Math.cos(e.psi) >= 0,
      d = e.y1 - e.y0,
      hh = Math.abs(d) + 0.9;
    if (Math.abs(d) < 0.02) continue;
    g.save();
    g.translate(0, e.y0);
    g.scale(1, d >= 0 ? 1 : -1);
    strip(up ? fl.f : fl.b, e, hh);
    const dk = Math.sin(e.psi) * (up ? 0.55 : 0.4);
    if (dk > 0.04) {
      g.globalAlpha = dk;
      strip(fl.d, e, hh);
      g.globalAlpha = 1;
    }
    g.restore();
  }
  g.restore();
}
const pcImg = (im: Cv, r: number, rot = 0, a = 1, op?: GlobalCompositeOperation) => {
  if (!im || !(a > 0)) return;
  g.save();
  g.globalAlpha = Math.min(1, a);
  if (op) g.globalCompositeOperation = op;
  if (rot) g.rotate(rot);
  g.drawImage(im, -r, -r, 2 * r, 2 * r);
  g.restore();
};

// ---------- 纸屑和光圈（坐标从纸心算起） ----------
const PC_COLS = ['#c9252d', '#e23b3a', '#a8141f', '#cfe3dc', '#ffd975', '#fff0b8'];
function pcBits(s: PcShow) {
  for (const r of s.rings) {
    const q = r.t / r.l;
    g.globalAlpha = (1 - q) * 0.85;
    arc(r.c, Math.max(0.5, r.w * (1 - q)), 0, 0, r.r * (1 - (1 - q) ** 3), 0, TAU);
  }
  g.globalAlpha = 1;
  // 同色的一笔画完
  PC_COLS.forEach((c, i) => {
    let n = 0;
    g.beginPath();
    for (const p of s.bits) {
      if (p.c !== i) continue;
      n++;
      const z = p.s * Math.min(1, (p.l - p.t) * 3);
      if (i > 3) {
        g.rect(p.x - z / 2, p.y - z / 2, z, z);
        continue;
      }
      const cx = Math.cos(p.r) * z,
        sx = Math.sin(p.r) * z,
        k = Math.cos(p.f),
        at = (a: number, b: number, f: 'moveTo' | 'lineTo') =>
          g[f](p.x + cx * a - sx * b * k, p.y + sx * a + cx * b * k);
      at(-0.6, -0.4, 'moveTo');
      at(0.5, -0.55, 'lineTo');
      at(0.65, 0.3, 'lineTo');
      at(-0.35, 0.55, 'lineTo');
    }
    if (!n) return;
    g.fillStyle = c;
    g.fill();
  });
}

// ---------- 地面层：铺着的红纸、转着的法阵 ----------
export function pcGround() {
  const s = pcShow();
  if (!s) {
    if (pcA) pcA = null; // 用完就放掉，省内存
    return;
  }
  const A = pcWork(s);
  g.save();
  g.translate(s.x, s.y);
  if (s.st === 'lay') {
    const a = s.tm.lay * 0.22,
      b = s.tm.lay * 0.46;
    if (s.tt > a && A.at) {
      const q = clamp((s.tt - a) / (b - a), 0, 1),
        after = s.tt - b,
        k = (1 + (1 - q) ** 2 * 0.9) * (q >= 1 ? 1 + 0.035 * Math.sin(after * 24) * Math.exp(-after * 8) : 1);
      g.globalAlpha = 0.3 * q;
      circ(60 * (1 - q), 110 * (1 - q) + 6, PC.R * k, '#02201e');
      g.translate(0, -90 * (1 - q));
      pcImg(A.sheet, PC.R * k, (1 - q) * 0.5, q * 3);
    }
  } else if (s.st === 'cut' || s.st === 'snap') {
    g.globalAlpha = 0.35;
    circ(3, 7, PC.R, '#02201e');
    g.globalAlpha = 1;
    pcImg(A.live, PC.R);
    // 倒计时：纸边的金圈一点点烧短
    const q = s.st === 'cut' ? 1 - s.tt / PC.sec : 0;
    arc('#06302d88', 9, 0, 0, PC.R + 9, 0, TAU);
    if (q > 0) arc(s.tt > PC.sec - 3 ? '#ff7a4a' : GOLD, 6, 0, 0, PC.R + 9, -Math.PI / 2, -Math.PI / 2 + q * TAU);
  } else if (s.st === 'array' || s.st === 'burn') pcArray(s, A);
  g.restore();
  if (s.st === 'lay' || s.st === 'cut') {
    const [x, y] = pcGranny(),
      q = s.st === 'lay' ? pcBack(clamp(s.tt / 0.35, 0, 1)) : 1;
    ell(s.x + x, s.y + y + 48, 24, 7, '#0f4f4988');
    put(PC_GRANNY, s.x + x, s.y + y, 1.25 * q, -1, Math.sin(s.tt * 3) * 0.03);
  }
}
function pcArray(s: PcShow, A: PcArt) {
  const F = A.flower;
  if (!F) return;
  const lv = qualNow(),
    burn = s.st === 'burn',
    q = burn ? 1 : pcBack(clamp(s.tt / 0.4, 0, 1)),
    r = pcMixN(pcFit(), PC.big, q),
    h = burn ? 0 : clamp(1 - s.tt / 0.4, 0, 1),
    rot = s.rot + s.spin,
    k = clamp(s.tt / (PC.burn - 0.1), 0, 1);
  g.fillStyle = `rgba(42,6,16,${0.6 * h + 0.24 + (burn ? 0.4 * k : 0)})`;
  g.fillRect(P.x - s.x - W, P.y - s.y - H, W * 2, H * 2);
  if (lv < 2) {
    g.save();
    g.translate(5 + 14 * h, 9 + 26 * h);
    pcImg(F.shade, r, rot, 0.55);
    g.restore();
  }
  pcImg(F.front, r, rot);
  if (lv < 1 || burn) pcImg(A.glow, r, rot, burn ? 0.12 : 0.2 + 0.16 * Math.sin(s.tt * 4), 'lighter');
  if (!burn) return;
  const f = r * pcEase(k);
  g.save();
  g.beginPath();
  g.arc(0, 0, Math.max(0.1, f), 0, TAU);
  g.clip();
  pcImg(A.glow, r, rot, 0.5, 'lighter');
  g.restore();
  g.save();
  g.beginPath();
  g.arc(0, 0, f + r * 0.02, 0, TAU);
  g.arc(0, 0, Math.max(0, f - r * 0.12), 0, TAU, true);
  g.clip();
  pcImg(A.glow, r, rot, 1, 'lighter');
  g.restore();
  if (lv < 2) pcImg(A.rays, r * 2, rot, 0.45 * k, 'lighter');
}

// ---------- 角色上面：剪刀、剪成两半的妖怪、纸屑 ----------
export function pcTop() {
  const s = pcShow();
  if (!s || pcFull()) return;
  if (s.st === 'lay' || s.st === 'cut') {
    const k = s.st === 'cut' && s.v > 12 ? [0, 1, 2, 1][Math.floor(s.tt * 16) % 4] : 1;
    put(PC_SCISSOR[k], P.x + Math.cos(s.dir) * 42, P.y + 6 + Math.sin(s.dir) * 42, 1.1, 1, s.dir + Math.PI / 2);
    if (s.st === 'lay' || s.tt < 2.4) {
      const [x, y] = pcGranny(),
        t = '来，踩着纸剪！',
        w = 176,
        bx = s.x + clamp(x, -W / 2 + w / 2 + 8, W / 2 - w / 2 - 8);
      poly(PAPER, s.x + x - 8, s.y + y - 64, s.x + x + 8, s.y + y - 64, s.x + x, s.y + y - 52);
      rect(PAPER, bx - w / 2, s.y + y - 98, w, 36, 10);
      pcText(t, bx, s.y + y - 79, 21, 1, INK, 1, PAPER);
    }
  }
  for (const h of s.halves) {
    const p = h.sp;
    g.save();
    g.globalAlpha = 1 - (h.t / 0.8) ** 2;
    g.translate(h.x, h.y);
    g.rotate(h.r);
    const w = p.n.width / 2,
      l = h.s < 0;
    g.drawImage(p.n, l ? 0 : w, 0, w, p.n.height, l ? -p.w / 2 : 0, -p.h / 2, p.w / 2, p.h);
    g.restore();
  }
  g.save();
  g.translate(s.x, s.y);
  if (s.st === 'sweep' && s.tt < 0.5 && pcA?.flower) {
    // 整张花化成金光散开
    const q = s.tt / 0.5;
    pcImg(pcA.glow, PC.big * (1 + q * 0.35), s.rot + s.spin, 1 - q, 'lighter');
  }
  pcBits(s);
  g.restore();
}

// ---------- 屏幕层 ----------
const pcWide = () => W > H;
export function pcScreen() {
  const s = pcShow();
  if (!s || P.winT > 0) return;
  if (s.st === 'lay' && s.tt > s.tm.lay * 0.5)
    pcText('开剪！', W / 2, H / 2 - 120, 84, pcBack(clamp((s.tt - s.tm.lay * 0.5) / 0.3, 0, 1)));
  if (s.st === 'cut') {
    const left = PC.sec - s.tt,
      n = Math.ceil(left),
      k = 1 + 0.5 * Math.max(0, 1 - (n - left) * 5);
    // 横屏写在纸的左边，竖屏写在纸下面，都避开顶栏
    pcText(
      String(n),
      pcWide() ? W / 2 - PC.R - 78 : W / 2,
      pcWide() ? H / 2 : H / 2 + PC.R + 76,
      96,
      k,
      n <= 3 ? '#ffb27a' : PAPER,
    );
    if (s.tt < 3)
      pcText('走到哪，剪到哪', W / 2, pcWide() ? H - 34 : H / 2 + PC.R + 158, 30, 1, PAPER, (3 - s.tt) * 2, '#06302d');
  }
  if (s.st === 'snap') pcText('剪好啦！', W / 2, H / 2 - 60, 80, 1, '#ffe9a8');
  if (s.flash > 0) {
    g.globalAlpha = s.flash * 0.42;
    g.fillStyle = '#ffe2a0';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
}
let pcBg: Cv;
function pcBackdrop(k: number) {
  if (!pcBg) {
    pcBg = pcCv(160);
    const x = pcBg.getContext('2d'),
      q = x.createRadialGradient(80, 80, 0, 80, 80, 84);
    q.addColorStop(0, '#6e1a1c');
    q.addColorStop(0.5, '#430c18');
    q.addColorStop(1, '#22040d');
    x.fillStyle = q;
    x.fillRect(0, 0, 160, 160);
  }
  g.drawImage(pcBg, 0, 0, W, H);
  // 两边挂着的红灯笼，跟着响动轻轻晃
  for (const [x, len] of pcWide()
    ? [
        [0.07, 130],
        [0.93, 130],
      ]
    : [
        [0.12, 270],
        [0.88, 270],
      ]) {
    const a = (calm ? 0 : Math.sin(k * 1.7 + x * 9)) * 0.07;
    g.save();
    g.translate(W * x, 0);
    g.rotate(a);
    line(GOLD, 2.5, 0, 0, 0, len - 20);
    g.globalAlpha = 0.25;
    circ(0, len, 46, '#ffb35c');
    g.globalAlpha = 1;
    put(SP.lantern, 0, len, 1.5);
    g.restore();
  }
}
// 收纸、抖纸、展开：整个画面都由这里画，底下的战场这几秒不画
export function pcFullDraw() {
  const s = pcShow(),
    A = pcWork(s),
    N = s.N;
  setG(main);
  g.setTransform(S, 0, 0, S, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  const k = P.shake * 18;
  pcBackdrop(s.tt + s.i);
  g.save();
  g.translate(W / 2 + Math.sin(s.tt * 71) * k, H / 2 + Math.cos(s.tt * 83) * k);
  g.save();
  if (s.st === 'lift') {
    const o = s.steps[s.i],
      q = pcEase(clamp(s.ot / s.tm.fold, 0, 1)),
      to = pcPose(o.a, o.b, N);
    let from = pcPose(o.na, o.nb, N);
    if (s.i === s.steps.length - 1) from = { r: PC.R, rot: from.rot * Math.min(1, q), y: 0 };
    const p = pcLerp(from, to, q);
    g.translate(0, p.y);
    if (A.paper) {
      pcFan(A, A.paper, p, o.a, o.b, Math.min(6, 1 + (s.steps.length - 1 - s.i) * 2));
      pcTurn(A, A.paper, s.i, 1 - q, p);
    }
  } else if (s.st === 'shake') {
    // 老婆婆拿起来一抖
    const q = s.tt / s.tm.shake,
      w = Math.sin(clamp(q, 0, 1) * Math.PI),
      p = pcPose(0, 1, N);
    g.translate(0, p.y);
    p.rot += calm ? 0 : Math.sin(s.tt * 46) * 0.05 * w;
    p.r *= 1 - 0.06 * w;
    const src = A.flower && q > 0.5 ? A.flower : A.paper;
    if (src) pcFan(A, src, p, 0, 1, 6);
  } else if (s.st === 'open' && A.flower) {
    const o: PcOpen = s.steps[s.i],
      q = clamp(s.ot / o.l, 0, 1),
      p = pcLerp(pcPose(o.a, o.b, N), pcPose(o.na, o.nb, N), pcEase(q)),
      rest = clamp(Math.round(N / (o.b - o.a)), 1, 6);
    s.rot = p.rot;
    g.translate(0, p.y);
    if (q >= 1) pcFan(A, A.flower, p, o.na, o.nb, Math.max(1, rest - 1));
    else {
      pcFan(A, A.flower, p, o.a, o.b, rest);
      pcTurn(A, A.flower, s.i, q, p);
    }
    if (q > 0.35 && s.i + 1 < s.steps.length) pcFlap(A, s.i + 1, A.flower);
  } else if (s.st === 'hold' && A.flower) {
    const e = s.steps[s.steps.length - 1],
      p = pcPose(e.na, e.nb, N),
      pop = 1 + 0.07 * Math.exp(-s.tt * 5) * Math.cos(s.tt * 14);
    s.rot = p.rot;
    if (qualNow() < 2)
      pcImg(A.rays, p.r * 2 * (1 + 0.1 * Math.min(1, s.tt)), p.rot, clamp(s.tt * 4, 0, 1) * 0.8, 'lighter');
    p.r *= pop;
    pcFan(A, A.flower, p, 0, 2 * N, 1);
    pcMine(s, p.r);
    // 一道光从纸面上扫过去
    const w = clamp((s.tt - 0.2) / 0.8, 0, 1);
    if (w > 0 && w < 1) {
      const x = p.r * (w * 3 - 1.5),
        d = p.r * 0.3,
        t = p.r * 0.5;
      g.save();
      g.beginPath();
      g.moveTo(x - d, -p.r);
      g.lineTo(x + d, -p.r);
      g.lineTo(x + d - t, p.r);
      g.lineTo(x - d - t, p.r);
      g.clip();
      pcImg(A.glow, p.r, p.rot, 0.95, 'lighter');
      g.restore();
    }
  }
  g.restore();
  pcBits(s);
  g.restore();
  if (s.st === 'hold') pcTitle(s);
  if (s.flash > 0) {
    g.globalAlpha = s.flash * 0.42;
    g.fillStyle = '#ffe2a0';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
}
// 展开以后，一道亮光照着自己走过的路描一遍：这一笔是我剪的
function pcMine(s: PcShow, r: number) {
  const q = clamp(s.tt / (s.tm.hold * 0.62), 0, 1),
    a = clamp((s.tm.hold - s.tt) * 3, 0, 1),
    p = s.track,
    n = Math.floor(p.length * q);
  if (s.art.still || n < 3) return;
  const k = r * PC_INSET * s.art.zoom;
  g.save();
  g.beginPath();
  for (let i = 0; i < n; i += 2) g.lineTo(p[i][0] * k, p[i][1] * k);
  g.lineCap = g.lineJoin = 'round';
  g.globalCompositeOperation = 'lighter';
  for (const [w, c, b] of [
    [15, '#ff9a3c', 0.45],
    [5, '#fff3c4', 0.95],
  ] as [number, string, number][]) {
    g.globalAlpha = a * b;
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = a;
  circ(p[n - 1][0] * k, p[n - 1][1] * k, 9, '#fff');
  g.restore();
}
// 展开后的大字。宽屏像对联一样竖着分列两边。先准备好贴图，用的时候只贴
type Title = [t: string, x: number, y: number, n: number, zoom: boolean];
function pcTitles(s: PcShow): Title[] {
  const f = pcFit(),
    side = W / 2 - f,
    open = `开${cutNum(s.N)}方`;
  if (side <= 110)
    return [
      ['一剪' + open, W / 2, H / 2 + f + 66, 74, true],
      [s.name, W / 2, H / 2 + f + 134, 40, false],
    ];
  const n = Math.round(Math.min(104, side * 0.5, H * 0.15)),
    col = (t: string, x: number) =>
      [...t].map((c, i): Title => [c, x, H * 0.56 + (i - (t.length - 1) / 2) * n * 1.08, n, true]);
  return [
    ...col('一剪', W / 2 - f - side * 0.48),
    ...col(open, W / 2 + f + side * 0.48),
    [s.name, W / 2, H - 42, 42, false],
  ];
}
function pcTitle(s: PcShow) {
  const q = clamp(s.tt / 0.3, 0, 1),
    a = Math.min(q, clamp((s.tm.hold - s.tt) * 4, 0, 1)),
    z = 1.7 - 0.7 * pcBack(q);
  for (const [t, x, y, n, zoom] of pcTitles(s)) pcText(t, x, y, n, zoom ? z : 1, zoom ? '#ffe9a8' : PAPER, a);
}

// ---------- 结算页 ----------
export function pcInfo(): [string, string][] {
  const l: { pic: Cv; name: string }[] = (P.pc?.pics || []).slice(-3);
  if (!l.length) return [];
  return [
    [
      '亲手剪的窗花',
      `<span class="cutpics">${l.map(q => `<span><img alt="${q.name}" src="${q.pic.toDataURL()}">${q.name}</span>`).join('')}</span>`,
    ],
  ];
}
