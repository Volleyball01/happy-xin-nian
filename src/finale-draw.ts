// 跨年倒数和天亮的画面：吓跑的妖怪、端饺子的村民（世界层），倒数大字、烟花、彩纸和朝阳（屏幕层）。
// 画面里的随机全部用 hash，不影响对局。
import { W, H, S, P } from './state';
import { calm, touch } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { skinOf } from './sprites-skins';
import { fwDraw } from './lights';
import { FIN } from './finale';

// ---------- 村民 ----------
const dumplingAt = (x, y) => {
  g.fillStyle = '#fff1d0';
  g.beginPath();
  g.moveTo(x - 6.5, y + 2);
  g.quadraticCurveTo(x, y - 9, x + 6.5, y + 2);
  g.quadraticCurveTo(x, y + 6, x - 6.5, y + 2);
  g.fill();
  line('#c9a66a', 1, x - 3, y - 2, x - 2, y + 1);
  line('#c9a66a', 1, x + 3, y - 2, x + 2, y + 1);
};
// 衣服颜色、头发样子、头发颜色
const FOLK: [string, string, string][] = [
  ['#c9252d', 'bun', '#e8e4dc'], // 奶奶
  ['#2f6ea8', 'grandpa', '#e8e4dc'], // 爷爷
  ['#2f9e8f', 'bun', '#3a241c'], // 婶婶
  ['#e8762c', 'cap', '#3a241c'], // 大叔
  ['#e2566c', 'kid', '#3a241c'], // 丫头
  ['#7d4ea3', 'cap', '#5a3a2a'], // 大哥
];
const folkArt = ([coat, hair, hc]: [string, string, string], step: number) =>
  sprite(60, 70, () => {
    rect('#27323a', -10, 17 - step, 8, 13, 3);
    rect('#27323a', 2, 17 + step, 8, 13, 3);
    poly(coat, -12, -2, 12, -2, 17, 22, -17, 22);
    line(GOLD, 2, 0, -1, 0, 21);
    circ(0, -13, 12, '#f7cfa8');
    g.fillStyle = hc;
    g.beginPath();
    g.arc(0, -15, 12.6, Math.PI, 0);
    g.fill();
    if (hair === 'bun') circ(0, -29, 6, hc);
    if (hair === 'kid')
      for (const d of [-1, 1]) {
        circ(d * 11, -25, 5.5, hc);
        circ(d * 11, -20, 2.4, RED);
      }
    if (hair === 'grandpa') {
      rect(INK, -10, -30, 20, 6, 3);
      circ(0, -31, 2.6, RED);
      poly('#f4f0e8', -8, -8, 8, -8, 0, 6);
    }
    if (hair === 'cap') {
      rect(RED, -12, -27, 24, 6, 3);
      circ(0, -29, 3, GOLD);
    }
    for (const x of [-4.5, 4.5]) arc(INK, 1.7, x, -13, 2.4, Math.PI * 1.1, Math.PI * 1.9);
    circ(-8, -8, 2.4, '#f09a86');
    circ(8, -8, 2.4, '#f09a86');
    g.fillStyle = '#a8322a';
    g.beginPath();
    g.arc(0, -8.5, 3.6, 0, Math.PI);
    g.fill();
    // 端着一盘饺子
    ell(0, 11, 20, 6.5, '#3d7fc4');
    ell(0, 9.5, 18, 5.2, '#fff');
    for (const [x, y] of [
      [-9, 7],
      [9, 7],
      [0, 8],
      [-4.5, 2],
      [4.5, 2],
    ])
      dumplingAt(x, y);
    circ(-19, 10, 3.4, '#f7cfa8');
    circ(19, 10, 3.4, '#f7cfa8');
  });
const folk = FOLK.map(f => [folkArt(f, 2), folkArt(f, -2)]);

export const FOLK_SAY = ['过年好！', '快趁热吃！', '恭喜发财！', '身体健康！', '饺子来喽！', '年年有余！'];
// 站位（相对玩家）：左右各三个，气泡不互相挡
const SPOT = [
  [-90, -60],
  [94, -56],
  [-144, 24],
  [146, 28],
  [-76, 108],
  [80, 110],
];

function bubble(s: string, x: number, y: number, a: number) {
  // 手机上按网页像素放大，至少看得清
  const z = Math.max(16, (13 * W) / innerWidth),
    h = z + 10;
  g.globalAlpha = a;
  g.font = `700 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  const m = g.measureText(s).width,
    w = (Number.isFinite(m) ? m : s.length * z) + 16;
  rect(RED, x - w / 2 - 2, y - h - 2, w + 4, h + 4, 13);
  rect(PAPER, x - w / 2, y - h, w, h, 11);
  poly(PAPER, x - 6, y - 1, x + 6, y - 1, x, y + 8);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y - h / 2 + 1);
  g.textBaseline = 'alphabetic';
  g.globalAlpha = 1;
}

function villagers(s) {
  const t = s.t - s.dawn;
  if (t < 0) return;
  const len = s.end - s.dawn,
    run = Math.min(1.4, len * 0.4),
    fade = 1 - clamp(s.bye / 1.2, 0, 1);
  if (!fade) return;
  const say: [string, number, number, number][] = [];
  SPOT.map((p, i) => [p, i] as [number[], number])
    .sort((a, b) => a[0][1] - b[0][1])
    .forEach(([[dx, dy], i]) => {
      const q = clamp((t - i * 0.07) / run, 0, 1),
        out = 1 - (1 - q) ** 3,
        side = dx < 0 ? -1 : 1,
        x = P.x + dx + side * (W / 2 + 60 - Math.abs(dx)) * (1 - out),
        y = P.y + dy,
        moving = q < 1,
        hop = calm ? 0 : moving ? -Math.abs(Math.sin(t * 13 + i)) * 7 : -Math.abs(Math.sin(t * 4 + i * 1.7)) * 3;
      g.globalAlpha = fade;
      ell(x, y + 42, 26, 8, '#0f4f4966');
      put(folk[i][moving ? ((t * 9 + i) | 0) % 2 : 0], x, y + hop, 1.32, side < 0 ? 1 : -1);
      // 热气
      g.globalAlpha = 0.6 * fade;
      for (const d of [-9, 2, 12]) {
        const u = (t * 0.9 + hash(i, d)) % 1,
          sx = x + d + Math.sin(u * 7 + d) * 3,
          sy = y + hop - 2 - u * 24;
        g.globalAlpha = 0.65 * (1 - u) * fade;
        line('#fff', 2.6, sx, sy, sx + Math.sin(u * 9) * 3, sy - 7);
      }
      g.globalAlpha = 1;
      const age = t - run - i * (len - run > 2 ? 0.28 : 0.12);
      if (age > -0.3 && !s.done) say.push([FOLK_SAY[i], x, y - 50 + hop, clamp((age + 0.3) * 5, 0, 1)]);
    });
  for (const b of say) bubble(...b);
}

// ---------- 彩纸 ----------
const PAPERS = [RED, GOLD, '#2fb5a0', '#ff7aa2', PAPER, '#ff8a3c'];
function scrap(x, y, i, t) {
  const w = 4 + 6 * Math.abs(Math.cos(t * 7 + i));
  g.fillStyle = PAPERS[i % PAPERS.length];
  g.fillRect(x - w / 2, y - 3.5, w, 7);
}
// 妖怪：一部分原地“噗”地变彩纸，其他的掉头就跑
function runners(s) {
  if (s.done) return;
  // 时间先慢后快
  const t = s.t < s.slow ? s.t * 0.2 + (0.4 * s.t * s.t) / s.slow : s.t - s.slow * 0.4;
  for (const r of s.runners) {
    const e = r.e,
      skin = skinOf(e),
      big = r.pop && e.boss, // 年兽倒下：晃一会儿，炸成一大团彩纸
      popAt = big ? 0.75 : 0.2 + hash(e.id, 2) * 0.9;
    if (r.pop && t >= popAt) {
      const a = t - popAt;
      const life = big ? 2.4 : 1.3;
      if (a > life) continue;
      const out = (1 - Math.exp(-a * 4)) / 2;
      g.globalAlpha = clamp((life - a) * 2, 0, 1);
      if (big && a < 0.5) arc(GOLD, 14 * (1 - a * 2) + 1, r.x, r.y, 40 + 420 * a, 0, TAU);
      for (let i = 0; i < (big ? 90 : 9); i++) {
        const q = hash(e.id + i, 5) * TAU,
          v = (50 + 110 * hash(i, e.id)) * (big ? 2.6 : 1);
        scrap(r.x + Math.cos(q) * v * out, r.y + Math.sin(q) * v * out - 50 * a + 90 * a * a, i + e.id, a);
      }
      g.globalAlpha = 1;
      continue;
    }
    const go = r.pop ? 0 : Math.max(0, t - 0.2 - hash(e.id, 3) * 0.25),
      d = go * (e.boss ? 260 : 190) + go * go * 190,
      x = r.x + Math.cos(r.a) * d + (go ? 0 : Math.sin(t * 50 + e.id) * (big ? 7 : 2)),
      y = r.y + Math.sin(r.a) * d - (go ? Math.abs(Math.sin(go * 13 + e.id)) * 9 : 0),
      face = go ? (Math.cos(r.a) < 0 ? -1 : 1) : P.x < x ? -1 : 1;
    if (Math.abs(x - P.x) > W / 2 + 60 || Math.abs(y - P.y) > H / 2 + 60) continue;
    put((face < 0 && skin.l) || skin, x, y, e.z || 1, face, go ? 0.18 * face : big ? t * t * 0.5 : 0);
    if (t < 0.7) {
      // 吓一跳
      const u = y - e.r - 14;
      line('#fff', 6, x, u - 8, x, u);
      circ(x, u + 8, 3, '#fff');
      line(RED, 3, x, u - 8, x, u);
      circ(x, u + 8, 1.8, RED);
    }
  }
}

export function finaleWorld() {
  const s = P.show;
  if (!s) return;
  runners(s);
  villagers(s);
}

// ---------- 屏幕层 ----------
const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const brush = (z: number) => `400 ${z}px "Ma Shan Zheng",KaiTi,serif`;
// 喜字招牌：深红描边、金边、亮字。大字描边很费，画一次存成贴图，蹦跳缩放只缩放贴图
const signs = new Map<string, ReturnType<typeof texOf>>();
function sign(s: string, x: number, y: number, z: number, fill = '#fff3da', k = 1) {
  z = Math.round(z);
  const key = s + fill + z;
  let t = signs.get(key);
  if (!t) {
    if (signs.size > 60) signs.clear(); // 改窗口大小后旧尺寸用不上了
    t = texOf(Math.ceil(z * (s.length + 0.6)), Math.ceil(z * 1.5), Math.min(S, 2.5), () => {
      g.font = brush(z);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (const [w, c] of [
        [0.2, '#5c0d12'],
        [0.13, GOLD],
        [0.07, RED],
      ] as [number, string][]) {
        g.lineWidth = z * w;
        g.strokeStyle = c;
        g.strokeText(s, 0, 0);
      }
      g.fillStyle = fill;
      g.fillText(s, 0, 0);
    });
    // 网页字体还没下载好时先不存，下一帧重画
    if (!document.fonts || document.fonts.check(brush(z), s)) signs.set(key, t);
  }
  stamp(g, t, x, y, k);
}

function sunshine(a: number, t: number) {
  if (a <= 0.01) return;
  const x = W * 0.06,
    y = -H * 0.04,
    R = Math.hypot(W, H);
  g.save();
  // 青砖地本身偏冷，先刷一层暖色
  g.fillStyle = `rgba(255,150,76,${0.22 * a})`;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const l = g.createRadialGradient(x, y, 0, x, y, R * 0.8);
  l.addColorStop(0, `rgba(255,190,90,${0.5 * a})`);
  l.addColorStop(0.25, `rgba(255,150,60,${0.2 * a})`);
  l.addColorStop(1, 'rgba(255,120,60,0)');
  g.fillStyle = l;
  g.fillRect(0, 0, W, H);
  // 几道慢慢转的光
  g.fillStyle = `rgba(255,205,120,${0.075 * a})`;
  for (let i = 0; i < 6; i++) {
    const q = 0.1 + i * 0.27 + (calm ? 0 : Math.sin(t * 0.35 + i) * 0.04);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R);
    g.lineTo(x + Math.cos(q + 0.09) * R, y + Math.sin(q + 0.09) * R);
    g.fill();
  }
  g.restore();
}

// 倒数每下一朵，“新年好”漫天开
function fireworks(s) {
  const list = [],
    n = s.marks.length,
    add = (at: number, x: number, y: number, i: number, r: number) => {
      const t = s.t - at;
      if (t > -0.25 && t < 1.9) list.push({ x, y, t: t < 0 ? t * 1.8 : t, c: i % 4, r, w: i % 3, s: i });
    },
    base = Math.min(W, H);
  for (let i = 0; i < n; i++)
    add(
      s.marks[i],
      W * (i % 2 ? 0.8 : 0.2) + W * 0.1 * (hash(i, 7) - 0.5),
      H * (0.2 + 0.2 * hash(i, 9)),
      i,
      base * 0.25,
    );
  if (s.kind === 'win') {
    const gap = calm ? 0.55 : 0.2;
    for (let i = 0; s.hello + i * gap < s.dawn; i++)
      add(
        s.hello + i * gap,
        W * (0.12 + 0.76 * ((i * 0.618) % 1)),
        H * (0.12 + 0.55 * hash(i, 31)),
        i + 1,
        base * (0.2 + 0.14 * hash(i, 33)),
      );
  }
  if (list.length) fwDraw(list);
}

export function finaleScreen() {
  const s = P.show;
  if (!s || (s.done && P.sun <= 0.01)) return;
  sunshine(P.sun || 0, s.t);
  if (s.done) return;
  const k = W / innerWidth; // 一个网页像素是多少游戏像素
  fireworks(s);
  // 彩纸雨
  if (s.kind === 'win' && s.t >= s.hello) {
    const t = s.t - s.hello;
    for (let i = 0; i < (calm ? 40 : 130); i++) {
      const y = t * (170 + 150 * hash(i, 2)) - hash(i, 4) * H * 0.7;
      if (y < -10) continue;
      scrap(((hash(i, 6) * W + Math.sin(t * 2 + i) * 24 + W) % W) | 0, y % (H + 40), i, t);
    }
  }
  const big = Math.min(W * 0.4, H * 0.25);
  let i = s.marks.length - 1;
  while (i >= 0 && s.t < s.marks[i]) i--;
  if (s.kind === 'win' && i >= 0 && s.t < s.hello) {
    const age = s.t - s.marks[i],
      num = s.marks.length - i,
      pop = calm ? 1 : 1 + 0.7 * Math.exp(-age * 16),
      x = W / 2,
      y = H * 0.31;
    g.globalAlpha = clamp(1 - age / 0.45, 0, 1) * 0.8;
    arc(GOLD, 7, x, y, big * (0.55 + age * 0.9), 0, TAU);
    g.globalAlpha = Math.min(1, age * 14 + 0.3);
    sign(CN[num - 1], x, y, big, num <= 3 ? '#ffe36e' : '#fff3da', pop);
    g.globalAlpha = 1;
    sign('新年倒数', x, y - big * 0.72, big * 0.2);
  }
  if (s.kind === 'win' && s.t >= s.hello) {
    // 四个大字一个个蹦出来，天亮时缩到上面
    const age = s.t - s.hello,
      up = clamp((s.t - s.dawn) / 0.7, 0, 1),
      e = up * up * (3 - 2 * up),
      z = Math.min(W / 4.6, H * 0.2),
      sm = 1 - 0.45 * e,
      y = H * (0.3 - 0.14 * e),
      s4 = '新年好！';
    for (let j = 0; j < 4; j++) {
      const a = age - j * 0.11;
      if (a < 0) continue;
      const pop = calm ? 1 : 1 + 0.9 * Math.exp(-a * 11) - 0.12 * Math.sin(a * 14) * Math.exp(-a * 4),
        wob = calm ? 0 : Math.sin(age * 5 - j * 1.1) * z * 0.04;
      sign(s4[j], W / 2 + (j - 1.5) * z * sm * 0.98, y + wob * sm, z, j === 3 ? '#ffe36e' : '#fff3da', sm * pop);
    }
  }
  const d = s.t - s.dawn;
  if (d > 0.6) {
    g.globalAlpha = clamp((d - 0.6) * 2, 0, 1);
    const win = s.kind === 'win',
      str = win ? '大年初一，天亮啦' : '天亮了',
      z = Math.min(W / (str.length + 1), H * (win ? 0.065 : 0.14));
    sign(str, W / 2, H * (win ? (H > W ? 0.23 : 0.84) : H > W ? 0.21 : 0.17), z, '#ffe9a8');
    g.globalAlpha = 1;
  }
  // 跳过提示，小小一行
  if (s.t >= FIN.skipAfter) {
    const str = touch ? '点一下跳过' : '点一下或按空格跳过';
    g.font = `600 ${13 * k}px system-ui,"Microsoft YaHei",sans-serif`;
    g.textAlign = 'center';
    g.globalAlpha = 0.85;
    g.lineWidth = 3 * k;
    g.strokeStyle = '#3a1416';
    g.strokeText(str, W / 2, H - 14 * k);
    g.fillStyle = '#fff';
    g.fillText(str, W / 2, H - 14 * k);
    g.globalAlpha = 1;
  }
}
