// 麻将牌、长腿红包、小毛贼、刮刮卡的绘制。静态部分先画成贴图。只看状态，不改玩法，不用随机数。
import { W, H, P, T } from './state';
import { $ } from './dom';
import { TAU, clamp } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite } from './gfx';
import { SP } from './sprites';
import { MJ, RUNNER, THIEF } from './happen2-data';

const h2Font = (n: number) => `400 ${n}px "Ma Shan Zheng",KaiTi,"Microsoft YaHei",serif`;
function h2Text(s: string, x: number, y: number, n: number, c: string, edge?: string) {
  g.font = h2Font(n);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = n / 4.5;
    g.lineJoin = 'round';
    g.strokeText(s, x, y);
  }
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
}

// ---------- 麻将牌 ----------
function mjFace(k: string) {
  rect('#1f8a5b', -18, -23, 36, 46, 6); // 绿背
  rect('#fffaf0', -18, -23, 36, 40, 6);
  g.strokeStyle = '#d8c9a4';
  g.lineWidth = 1.5;
  g.strokeRect(-16, -21, 32, 36);
  if (k === 'zhong') h2Text('中', 0, -2, 31, '#d0202a', '#d0202a55');
  if (k === 'fa') h2Text('發', 0, -2, 30, '#117a45', '#117a4555');
  if (k === 'bai') {
    g.strokeStyle = '#2a62a8';
    g.lineWidth = 3.5;
    g.strokeRect(-11, -17, 22, 28);
    g.lineWidth = 1.5;
    g.strokeRect(-6.5, -12.5, 13, 19);
  }
  if (k === 'tong') {
    circ(0, -3, 13, '#2a62a8');
    circ(0, -3, 9.5, '#fffaf0');
    circ(0, -3, 7.5, '#117a45');
    for (let i = 0; i < 8; i++) circ(Math.cos((i / 8) * TAU) * 5, -3 + Math.sin((i / 8) * TAU) * 5, 1.5, '#fffaf0');
    circ(0, -3, 3.2, '#d0202a');
  }
  if (k === 'wan') {
    h2Text('八', 0, -11, 19, INK);
    h2Text('萬', 0, 7, 19, '#d0202a');
  }
}
// 第一次用到再画，手写字体那时已经载好
const mjCache: Record<string, ReturnType<typeof sprite>> = {};
const mjTile = (k: string) => (mjCache[k] ||= sprite(36, 46, () => mjFace(k), 2));
SP.hapMj = sprite(36, 46, () => mjFace('zhong'), 2);

export function mjGround(s) {
  for (const q of s.tiles) {
    ell(q.x, q.y + 24, 19, 6, '#06302d77');
    if (q.t < 0) continue;
    // 手里已经有两张的牌，地上的亮一圈
    const two = s.hand[q.k] === 2;
    g.globalAlpha = two ? 0.55 + 0.25 * Math.sin(T * 9) : 0.22;
    circ(q.x, q.y, two ? 33 : 27, '#ffe08a');
    g.globalAlpha = 1;
  }
}
export function mjTop(s) {
  for (const q of s.tiles) {
    if (q.t > MJ.lie - 2 && Math.sin(q.t * 16) < 0) continue;
    const up = q.t < 0 ? -q.t / q.fall : 0;
    put(mjTile(q.k), q.x, q.y - up * 200 + Math.sin(T * 3 + q.x) * 2, 1, 1, Math.sin(q.x + q.t * 2) * 0.08 + up);
  }
  if (s.flash) h2Text('碰！', P.x, P.y - 128, 56, '#fff', RED);
}
// 手牌条排在顶上那一摞的下面：武器格子、Boss 血条、限时效果都可能把它往下推。量版面较慢，隔一会儿量一次
let mjY = 108,
  mjYAt = -1;
function mjBarY(t: number) {
  if (Math.abs(t - mjYAt) > 0.3) {
    mjYAt = t;
    mjY = Math.max(108, ($('bfs').getBoundingClientRect?.().bottom || 0) + 8);
  }
  return mjY;
}
// 手牌条：按屏幕像素画，手机上也看得清
export function mjScreen(s) {
  const u = W / innerWidth,
    w = Math.min(innerWidth - 16, 340),
    x = innerWidth / 2 - w / 2,
    y = mjBarY(s.t);
  g.save();
  g.scale(u, u);
  rect(GOLD, x - 3, y - 3, w + 6, 92, 14);
  rect('#8f1a22', x, y, w, 86, 12);
  h2Text(`麻将三刻 ${Math.max(0, Math.ceil(MJ.sec - s.t))} 秒`, x + 72, y + 16, 19, '#ffe08a');
  h2Text(`碰 ${s.peng}/${MJ.need} 就胡`, x + w - 98, y + 16, 17, '#fff');
  for (let i = 0; i < MJ.need; i++) circ(x + w - 40 + i * 13, y + 16, 5, i < s.peng ? '#ffd23f' : '#ffffff40');
  const step = (w - 12) / MJ.kinds.length;
  MJ.kinds.forEach((k, i) => {
    const cx = x + 6 + step * (i + 0.5),
      n = s.flash?.k === k ? 3 : s.hand[k] || 0;
    if (!n) {
      g.globalAlpha = 0.25;
      put(mjTile(k), cx, y + 54, 0.82);
      g.globalAlpha = 1;
    }
    for (let j = 0; j < n; j++) put(mjTile(k), cx + (j - (n - 1) / 2) * 15, y + 54 - (s.flash?.k === k ? 6 : 0), 0.82);
    if (n === 2) h2Text('差一张', cx, y + 78, 12, '#ffe08a');
    if (s.flash?.k === k) h2Text('碰！', cx, y + 54, 27, '#fff', RED);
  });
  if (s.t < 5) h2Text('走过去捡牌，三张一样就碰！', innerWidth / 2, y + 104, 20, '#fff', RED);
  g.restore();
}

// ---------- 长腿红包和小毛贼 ----------
function hbBody(back: boolean) {
  rect('#d92b2f', -19, -26, 38, 50, 6);
  poly('#b01f26', -19, -22, 0, -5, 19, -22, 19, -26, -19, -26);
  line(GOLD, 2, -19, -22, 0, -5, 19, -22);
  for (const x of [-8, 8]) {
    circ(x, -15, 4.5, '#fff');
    circ(x + 1.5, -15, 2.4, INK);
  }
  circ(0, 8, 11, GOLD);
  g.save();
  if (back) g.scale(-1, 1);
  h2Text('福', 0, 9, 17, '#b01f26');
  g.restore();
}
// .l 是朝左时用的那张：游戏画的时候会左右翻，这里先把福字反着画一次
SP.hbman = Object.assign(
  sprite(40, 54, () => hbBody(false)),
  { l: sprite(40, 54, () => hbBody(true)) },
);
// 小毛贼：青灰小兽，黑眼罩，背一个大布袋
SP.thief = sprite(52, 44, () => {
  circ(-13, -2, 14, '#c99a5b');
  poly('#c99a5b', -19, -14, -13, -22, -7, -14);
  line('#7a5a3a', 3, -18, -14, -8, -14);
  circ(-13, -1, 6, GOLD);
  rect('#8a6410', -15, -3, 4, 4);
  ell(6, 3, 14, 14, '#4b6478');
  poly('#4b6478', -4, -5, -2, -18, 6, -9);
  poly('#4b6478', 10, -10, 18, -18, 19, -5);
  rect(INK, -5, -5, 26, 9, 4);
  for (const x of [3, 14]) {
    circ(x, -1, 3, '#fff');
    circ(x + 1, -1, 1.6, INK);
  }
  line('#fff', 1.6, 4, 9, 9, 11, 14, 9);
  for (const x of [0, 12]) rect('#35485a', x - 3, 15, 7, 6, 2);
});
function legs(e, run: boolean, dy: number, c: string) {
  const k = run ? Math.sin(e.t * 18) : 0;
  for (const s of [-1, 1]) {
    const x = e.x + s * 8,
      fx = x + s * k * 10,
      fy = e.y + dy + 16 - Math.max(0, s * k) * 7;
    line(c, 4, x, e.y + dy, fx, fy);
    ell(fx + s * 3, fy + 1, 6, 3.5, c);
  }
}
export function hbmanGround(s) {
  if (s.e.hp > 0) legs(s.e, s.moving, 21, INK);
}
export function hbmanTop(s) {
  const e = s.e;
  if (e.hp <= 0) return;
  if (s.bye) {
    // 鬼脸：吐舌头、比手势
    ell(e.x, e.y - 2, 6, 8, '#ff8aa0');
    line('#d65a74', 1.5, e.x, e.y - 6, e.x, e.y + 3);
    h2Text('略略略～', e.x, e.y - 50, 24, '#fff', RED);
    return;
  }
  const w = 64,
    y = e.y - 44;
  rect('#06302d', e.x - w / 2 - 2, y - 2, w + 4, 11, 4);
  rect(GOLD, e.x - w / 2, y, w * (1 - s.hits / RUNNER.hits), 7, 3);
  h2Text(`追我呀 ${Math.max(0, Math.ceil(RUNNER.sec - s.t))}`, e.x, y - 14, 20, '#ffe08a', INK);
}
export function thiefTop(q) {
  const e = q.e;
  if (e.hp <= 0) return;
  const run = q.got != null;
  h2Text('小毛贼', e.x, e.y - 40, 19, '#fff', '#35485a');
  if (run) {
    h2Text(q.got ? `偷了 ${q.got}，快追！` : '白跑一趟', e.x, e.y - 60, 18, '#ffe08a', INK);
    for (let i = 0; i < THIEF.hits; i++)
      circ(e.x + (i - (THIEF.hits - 1) / 2) * 8, e.y - 26, 2.8, i < THIEF.hits - q.hits ? GOLD : '#06302d99');
  }
}
// 蹦出来再飞向玩家的铜钱
export function popsTop(list) {
  for (const p of list) {
    const k = clamp(T - p.t, 0, 1);
    for (let i = 0; i < p.n; i++) {
      const a = i * 2.4 + p.x,
        d = 26 + ((i * 37) % 55),
        out = Math.min(1, k * 2.6),
        back = clamp((k - 0.55) / 0.45, 0, 1) ** 2,
        x = p.x + Math.cos(a) * d * out,
        y = p.y + Math.sin(a) * d * 0.6 * out - Math.sin(out * Math.PI) * 34;
      put(SP.coin[0], x + (P.x - x) * back, y + (P.y - y) * back, 1.25);
    }
  }
}
// 胡了之后的满屏烟花
export function huScreen(since: number) {
  if (since < 0 || since > 2.2) return;
  h2Text('胡了！', W / 2, H * 0.42, 70 + 30 * Math.max(0, 1 - since * 5), '#ffe08a', RED);
  for (let i = 0; i < 11; i++) {
    const k = (since - i * 0.13) / 0.8;
    if (k < 0 || k > 1) continue;
    const x = W * (0.12 + ((i * 0.618) % 1) * 0.76),
      y = H * (0.16 + ((i * 0.377) % 1) * 0.55),
      r = 26 + 80 * Math.sqrt(k),
      c = [GOLD, '#ff5a4a', '#ff9ac0', '#7fe0c8'][i % 4];
    g.globalAlpha = 1 - k;
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * TAU + i,
        cx = Math.cos(a),
        cy = Math.sin(a);
      line(c, 3.5, x + cx * r * 0.55, y + cy * r * 0.55 + k * k * 24, x + cx * r, y + cy * r + k * k * 34);
      circ(x + cx * r * 1.12, y + cy * r * 1.12 + k * k * 38, 2.5, PAPER);
    }
    g.globalAlpha = 1;
  }
}

// ---------- 刮刮卡和红包 ----------
const scratchArt = (word: string, c: string) =>
  sprite(46, 46, () => {
    rect(c, -21, -21, 42, 42, 8);
    g.strokeStyle = GOLD;
    g.lineWidth = 2.5;
    g.strokeRect(-17, -17, 34, 34);
    circ(0, 0, 13, '#ffe08a');
    h2Text(word, 0, 1, 19, '#8f1a22');
    for (const x of [-17, 17]) for (const y of [-17, 17]) arc(GOLD, 1.5, x, y, 4, 0, TAU);
  });
SP.hs0 = scratchArt('稳', '#1f8a5b');
SP.hs1 = scratchArt('试', '#d9772b');
SP.hs2 = scratchArt('搏', '#c9252d');
// 夕和石狮王掉的红包：比精英的多一圈金边和一个“刮”字
SP.scratch = sprite(30, 40, () => {
  rect(GOLD, -15, -19, 30, 38, 5);
  rect('#d92b2f', -12, -16, 24, 32, 3);
  poly('#a81a22', -12, -16, 12, -16, 0, -4);
  circ(0, 2, 8.5, GOLD);
  h2Text('刮', 0, 3, 13, '#a81a22');
});
