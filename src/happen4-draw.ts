// 年俗见闻第二批的绘制：人物和道具开头画成贴图。只看状态，不改玩法，不用随机数。
import { W, H, P, BS, T } from './state';
import { TAU, clamp, pct } from './util';
import { calm } from './dom';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite } from './gfx';
import { fuSign } from './fu-draw';
import { SP } from './sprites';
import { qualNow } from './quality-ui';
import { ACCT, POT, STOVE, HUAPAO, SNOWBALL, KIN, KIN_ASK, DUMP } from './happen4-data';
import { stoveBand } from './happen4';

export function h4Text(s: string, x: number, y: number, n: number, c = '#fff', edge = INK) {
  g.font = `400 ${n}px "Ma Shan Zheng",KaiTi,"Microsoft YaHei",serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = n / 4.5;
  g.strokeStyle = edge;
  g.strokeText(s, x, y);
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
}
// 画面外的目标，在边上指个方向
export function h4Arrow(x: number, y: number, sp: any) {
  const dx = (x - P.x) * fuSign(),
    dy = (y - P.y) * fuSign();
  if (Math.abs(dx) <= W / 2 - 10 && Math.abs(dy) <= H / 2 - 10) return;
  const k = Math.min((W / 2 - 46) / Math.abs(dx || 1), (H / 2 - 110) / Math.abs(dy || 1)),
    px = W / 2 + dx * k,
    py = H / 2 + dy * k;
  g.save();
  g.translate(px, py);
  circ(0, 0, 22, PAPER);
  g.rotate(Math.atan2(dy, dx));
  poly(RED, 24, -9, 36, 0, 24, 9);
  g.restore();
  put(sp, px, py, Math.min(0.8, 34 / sp.w));
}
const bob = (v = 3, f = 4) => (calm ? 0 : Math.sin(T * f) * v);
const shade = (x: number, y: number, r: number) => ell(x, y, r, r * 0.3, '#06302d66');
const halo = (x: number, y: number, r: number, c = '#ffe9a8') => {
  const a = g.globalAlpha;
  g.globalAlpha = a * (0.24 + bob(0.08, 5));
  circ(x, y, r, c);
  g.globalAlpha = a;
};
const fadeInOut = (t: number, len: number) => clamp(Math.min(t * 3, (len - t) * 2), 0, 1);
const bar = (x: number, y: number, w: number, v: number, c: string) => {
  rect('#3a1416', x - w / 2 - 2, y - 2, w + 4, 11, 5);
  rect(c, x - w / 2, y, w * clamp(v, 0, 1), 7, 3.5);
};

// ---------- 贴图 ----------
// 账本：图鉴、面板和灶王爷手里
const ledger = () => {
  rect('#8f1a22', -15, -18, 30, 36, 3);
  rect('#c9252d', -12, -18, 27, 36, 3);
  rect(PAPER, -5, -13, 12, 24, 2);
  for (const y of [-9, -3, 3]) line(INK, 1.4, -2, y, 4, y);
  for (const y of [-12, -2, 8]) line(GOLD, 1.6, -15, y, -9, y);
};
SP.acct = sprite(34, 40, ledger);
// 灶王爷：官帽、长胡子、红袍
SP.zaowang = sprite(76, 90, () => {
  poly('#c9252d', -28, 40, -20, -2, 0, -10, 20, -2, 28, 40);
  rect(GOLD, -28, 36, 56, 6, 2);
  line(GOLD, 3, 0, -4, 0, 36);
  circ(0, 14, 7, GOLD);
  circ(0, 14, 3.5, '#2f9e8f');
  circ(0, -18, 17, '#ffd9b0');
  rect(INK, -16, -40, 32, 14, 5);
  rect(INK, -32, -34, 64, 6, 3);
  circ(0, -40, 4.5, GOLD);
  for (const d of [-1, 1]) {
    line(INK, 2.4, d * 10, -24, d * 3, -22);
    circ(d * 7, -18, 2, INK);
    circ(d * 11, -12, 3.4, '#ff9d94');
  }
  // 长胡子
  poly('#4a3028', -12, -9, 0, -12, 12, -9, 8, 10, 0, 18, -8, 10);
  ell(0, -7, 4.5, 2.6, '#b4473f');
  g.save();
  g.translate(24, 14);
  g.rotate(0.18);
  g.scale(0.8, 0.8);
  ledger();
  g.restore();
});
// 糖瓜
SP.tanggua = sprite(26, 22, () => {
  ell(0, 2, 11, 8, '#f3c56a');
  for (const x of [-6, 0, 6]) ell(x, 2, 2, 8, '#e0a84a');
  ell(-4, -2, 3, 2, '#fff3da');
});
// 铜火锅
SP.hpPot = sprite(76, 66, () => {
  rect('#8a4b2a', -22, 20, 44, 10, 4);
  ell(0, 27, 14, 5, '#f0762c');
  poly('#d98a3d', -34, -6, 34, -6, 24, 22, -24, 22);
  ell(0, -6, 34, 11, '#f0b060');
  ell(0, -6, 29, 8.5, '#c9252d');
  rect('#b5733f', -7, -28, 14, 22, 3);
  ell(0, -28, 9, 3.5, '#5a3324');
  for (const [x, y, c] of [
    [-19, -7, '#8cc95f'],
    [-14, -3, PAPER],
    [16, -8, PAPER],
    [20, -4, '#d96a4a'],
    [10, -2, '#ffd75e'],
  ] as [number, number, string][])
    circ(x, y, 3.4, c);
  for (const d of [-1, 1]) arc(GOLD, 3.5, d * 35, 2, 7, 0, TAU);
  line('#fff3da88', 2.5, -22, 6, -18, 16);
});
// 土灶和大铁锅
SP.stoveFire = sprite(82, 70, () => {
  rect('#c96a48', -34, -2, 68, 34, 6);
  for (const y of [8, 20]) line('#a14c32', 1.6, -34, y, 34, y);
  for (const [x, y] of [
    [-18, -2],
    [14, -2],
    [-4, 8],
    [24, 8],
    [-24, 20],
    [6, 20],
  ])
    line('#a14c32', 1.6, x, y, x, y + 10);
  rect(INK, -13, 10, 26, 22, 9);
  rect('#b5532f', -38, -8, 76, 9, 3);
  ell(0, -12, 30, 12, '#3d4a52');
  ell(0, -17, 27, 8, '#1f282e');
  line('#7d8f9a', 2, -20, -12, -8, -7);
  rect(RED, 24, 2, 11, 22, 2);
  h4Text('福', 29.5, 13, 9, GOLD, RED);
});
const LID = sprite(56, 26, () => {
  ell(0, 4, 26, 8, '#c98b4a');
  ell(0, 0, 22, 8, '#e0a862');
  rect('#8a4b2a', -6, -10, 12, 8, 3);
});
// 花炮：大红筒，金箍，引线
SP.huapao = sprite(36, 58, () => {
  rect('#d92b2f', -13, -18, 26, 44, 6);
  rect('#ff6a55', -10, -15, 6, 38, 3);
  for (const y of [-18, 20]) rect(GOLD, -15, y, 30, 7, 3);
  circ(0, 4, 10, GOLD);
  h4Text('头彩', 0, 4.5, 9, RED, GOLD);
  line(INK, 2.4, 0, -18, 3, -26);
  poly('#ffd23f', 3, -32, 6, -27, 11, -28, 7, -24, 9, -20, 3, -23);
});
// 雪球
SP.sbBall = sprite(64, 64, () => {
  circ(0, 0, 31, '#eef7fb');
  ell(6, 9, 22, 18, '#cfe4ef');
  circ(-3, -3, 24, '#f8fdff');
  for (const [x, y, r] of [
    [-14, -10, 4],
    [10, -14, 3],
    [14, 8, 3.5],
    [-8, 14, 2.6],
    [-18, 6, 2],
  ])
    circ(x, y, r, '#dcebf3');
  ell(-12, -16, 6, 3.5, '#fff', -0.6);
});
// 亲戚：烫头的大姨、戴帽子的二舅
const kinArt = (who: number) => () => {
  const coat = who ? '#2f6f9e' : '#d0455a';
  for (const x of [-8, 8]) rect(INK, x - 5, 27, 11, 7, 3);
  poly(coat, -20, 29, -15, 0, 0, -6, 15, 0, 20, 29);
  line(GOLD, 2, 0, -2, 0, 28);
  for (const y of [6, 14, 22]) circ(0, y, 2, GOLD);
  for (const d of [-1, 1]) {
    line(coat, 8, d * 13, 2, d * 21, 16);
    circ(d * 22, 18, 4, '#ffd9b0');
  }
  rect(who ? GOLD : '#2f9e8f', -12, -5, 24, 7, 3);
  if (!who)
    for (let i = 0; i < 9; i++)
      circ(Math.cos(Math.PI + (i / 8) * Math.PI) * 15, -19 + Math.sin(Math.PI + (i / 8) * Math.PI) * 14, 7, '#4a3028');
  circ(0, -17, 14, '#ffd9b0');
  if (who) {
    ell(0, -28, 15, 9, '#5a5f66');
    rect('#5a5f66', -15, -29, 30, 6, 3);
    rect('#44494f', -17, -25, 24, 4, 2);
  } else {
    for (let i = 0; i < 5; i++) circ(-10 + i * 5, -29 + Math.abs(i - 2) * 1.5, 5, '#4a3028');
  }
  for (const d of [-1, 1]) {
    arc(INK, 1.8, d * 5.5, -17, 3, Math.PI, TAU);
    circ(d * 9, -12, 3, '#ff9d94');
  }
  arc('#a33', 2, 0, -12, 4.5, 0.2, Math.PI - 0.2);
};
const KIN_SP = [sprite(56, 78, kinArt(0)), sprite(56, 78, kinArt(1))];
SP.kin = sprite(44, 50, () => {
  g.scale(0.66, 0.66);
  kinArt(0)();
});
// 一盘饺子
const PLATE = sprite(66, 40, () => {
  ell(0, 6, 31, 13, '#e9f2ee');
  ell(0, 5, 25, 9, '#cfe0e6');
  for (const [x, y] of [
    [-13, 2],
    [2, -4],
    [13, 3],
    [-2, 7],
  ]) {
    ell(x, y, 10, 7, '#fff3da');
    for (const d of [-5, 0, 5]) line('#e0c896', 1.4, x + d, y - 6, x + d * 0.6, y - 2);
  }
});
SP.dgCoin = sprite(30, 30, () => {
  circ(0, 0, 13, GOLD);
  circ(0, 0, 9, '#ffd966');
  rect('#a8741a', -4, -4, 8, 8, 1);
});

// ---------- 灶王爷 ----------
export function acctGround(s) {
  g.globalAlpha = fadeInOut(s.t, ACCT.sec);
  halo(s.x, s.y, ACCT.touch);
  shade(s.x, s.y + 40, 34);
  put(SP.zaowang, s.x, s.y - 4 + bob(2));
  h4Text('灶王爷记账，走近看看', s.x, s.y - 62, 19, '#fff', RED);
  g.globalAlpha = 1;
}
export const acctScreen = s => h4Arrow(s.x, s.y, SP.acct);
// 嘴被糖瓜粘住的 Boss
export function sweetTop() {
  for (const b of BS) if (b.sweet && b.hp > 0) put(SP.tanggua, b.x, b.y + b.r * 0.25, b.r / 34);
}

// ---------- 火锅 ----------
export function potGround(s) {
  g.globalAlpha = fadeInOut(s.t, POT.sec);
  halo(s.x, s.y, POT.r, s.near ? '#ffc25c' : '#ffe9a8');
  arc(GOLD, 2.5, s.x, s.y, POT.r, 0, TAU);
  shade(s.x, s.y + 30, 40);
  put(SP.hpPot, s.x, s.y);
  const n = qualNow() ? 3 : 7;
  for (let i = 0; i < n; i++) {
    const u = calm ? i / n : (T * 0.55 + i / n) % 1;
    g.globalAlpha = fadeInOut(s.t, POT.sec) * (1 - u) * 0.55;
    circ(s.x + Math.sin(u * 5 + i * 2) * 14 + (i - n / 2) * 5, s.y - 16 - u * 58, 5 + u * 9, '#fff');
  }
  g.globalAlpha = 1;
}
export function potTop(s) {
  if (s.t > POT.sec - 0.4) return;
  h4Text(s.near ? `暖和！回血，伤害 +${pct(POT.atk - 1)}` : '围炉火锅，站过来', s.x, s.y - 92, 19, '#fff', RED);
  bar(s.x, s.y + 42, 56, 1 - s.t / POT.sec, GOLD);
  // 馋鬼挂着口水
  for (const e of s.gl)
    if (e.hp > 0) {
      ell(e.x + 8, e.y + 10 + bob(2, 9), 3, 5.5, '#bfe6ff');
      h4Text('馋', e.x, e.y - e.r - 12, 15, '#ffe08a');
    }
}
export const potScreen = s => h4Arrow(s.x, s.y, SP.hpPot);

// ---------- 灶台 ----------
export function stoveGround(s) {
  g.globalAlpha = clamp(Math.min(s.t * 3, s.out ? (s.at + 1.8 - s.t) * 3 : 1), 0, 1);
  const [a, b] = stoveBand(),
    ok = s.heat >= STOVE.lo && s.heat <= STOVE.hi;
  if (!s.out) {
    // 绿圈：站在这一圈里火候正好
    g.fillStyle = ok ? '#7fdc8a55' : '#7fdc8a2e';
    g.beginPath();
    g.arc(s.x, s.y, b, 0, TAU);
    g.arc(s.x, s.y, a, 0, TAU, true);
    g.fill();
    arc('#9df0b0', 2.5, s.x, s.y, a, 0, TAU);
    arc('#9df0b0', 2.5, s.x, s.y, b, 0, TAU);
    halo(s.x, s.y + 8, 30 + s.heat * 34, '#ff8a3a');
  }
  shade(s.x, s.y + 33, 44);
  put(SP.stoveFire, s.x, s.y);
  // 灶膛里的火，大小跟着火候
  const k = 0.25 + s.heat * 0.9 + bob(0.08, 14);
  if (!s.out) {
    poly(
      '#ff6a2a',
      s.x - 10 * k,
      s.y + 30,
      s.x - 4 * k,
      s.y + 30 - 14 * k,
      s.x,
      s.y + 30 - 6 * k,
      s.x + 3 * k,
      s.y + 30 - 19 * k,
      s.x + 10 * k,
      s.y + 30,
    );
    poly('#ffd23f', s.x - 5 * k, s.y + 30, s.x, s.y + 30 - 10 * k, s.x + 5 * k, s.y + 30);
  }
  if (s.out !== 'good') put(LID, s.x, s.y - 22 + (s.heat > STOVE.hi ? bob(2.5, 22) : 0));
  const n = qualNow() ? 3 : 7;
  if (s.out || s.cook > 0 || s.burn > 0)
    for (let i = 0; i < n; i++) {
      const u = calm ? i / n : (T * 0.6 + i / n) % 1,
        dark = s.out === 'burnt' || (!s.out && s.heat > STOVE.hi);
      const al = g.globalAlpha;
      g.globalAlpha = al * (1 - u) * 0.6;
      circ(s.x + Math.sin(u * 6 + i) * 16, s.y - 28 - u * 60, 6 + u * 12, dark ? '#4a3c36' : '#fff');
      g.globalAlpha = al;
    }
  if (s.out === 'good')
    put(SP[['feMeat', 'feFish', 'feRice'][s.dish]], s.x, s.y - 44 - Math.min(1, (s.t - s.at) * 3) * 18, 1.2);
  g.globalAlpha = 1;
}
export function stoveTop(s) {
  if (s.out) {
    h4Text({ good: '出锅啦！', burnt: '糊啦！', raw: '欠点火候' }[s.out], s.x, s.y - 98, 28, '#ffe36e', RED);
    return;
  }
  const hot = s.heat > STOVE.hi,
    ok = s.heat >= STOVE.lo && !hot,
    x = s.x - 62,
    y = s.y - 74;
  // 火候条：绿格是合适的区间
  rect(INK, x - 3, y - 3, 130, 16, 8);
  rect('#8a6a5a', x, y, 124, 10, 5);
  rect('#7fdc8a', x + STOVE.lo * 124, y, (STOVE.hi - STOVE.lo) * 124, 10);
  rect('#ff6a55', x + STOVE.hi * 124, y, (1 - STOVE.hi) * 124, 10, 3);
  poly('#fff', x + s.heat * 124, y + 3, x + s.heat * 124 - 7, y - 10, x + s.heat * 124 + 7, y - 10);
  h4Text(
    !s.on ? '走近灶台看火' : hot ? '太旺了，退一点' : ok ? '正好！别动' : '火小了，靠近点',
    s.x,
    y - 24,
    20,
    hot ? '#ffb0a0' : ok ? '#c8ffd0' : '#fff',
  );
  bar(s.x, s.y + 44, 64, s.cook, '#7fdc8a');
  if (s.burn > 0.02) bar(s.x, s.y + 57, 64, s.burn, '#8a5a4a');
}
export const stoveScreen = s => h4Arrow(s.x, s.y, SP.stoveFire);

// ---------- 抢花炮 ----------
export function hpkGround(s) {
  g.globalAlpha = clamp(Math.min(s.t * 3, s.won ? (s.won + 1.6 - s.t) * 2 : (HUAPAO.sec - s.t) * 2), 0, 1);
  halo(s.gx, s.gy, HUAPAO.goal, s.who === P ? '#ffd35e' : '#ffe9a8');
  arc(RED, 6, s.gx, s.gy, HUAPAO.goal, 0, TAU);
  arc(GOLD, 2, s.gx, s.gy, HUAPAO.goal, 0, TAU);
  for (const d of [-1, 1]) {
    const x = s.gx + d * HUAPAO.goal;
    line('#8a4b2a', 6, x, s.gy + 6, x, s.gy - 62);
    ell(x, s.gy - 64, 10, 11, RED);
    ell(x, s.gy - 64, 4, 11, '#ff7a4a');
  }
  rect(RED, s.gx - 32, s.gy - 88, 64, 24, 6);
  h4Text('终点', s.gx, s.gy - 76, 19, GOLD, RED);
  if (!s.who && !s.won) {
    const q = clamp(s.t / HUAPAO.drop, 0, 1);
    shade(s.x, s.y + 26, 8 + 18 * q);
    if (q >= 1) halo(s.x, s.y, HUAPAO.touch + 8, '#ffd35e');
    put(SP.huapao, s.x, s.y - (1 - q * q) * 260 + (q >= 1 ? bob(3, 6) : 0), 1, 1, calm || q >= 1 ? 0 : q * TAU);
  }
  g.globalAlpha = 1;
}
export function hpkTop(s) {
  if (s.won) {
    h4Text('头彩到手！', s.gx, s.gy - 110, 28, '#ffe36e', RED);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        r = 30 + Math.min(1, (s.t - s.won) * 2) * 60;
      circ(s.gx + Math.cos(a) * r, s.gy - 30 + Math.sin(a) * r, 4, i % 2 ? GOLD : '#ff6a55');
    }
    return;
  }
  if (s.who) {
    const o = s.who,
      y = o.y - (o === P ? 62 : 44) + bob(3, 9);
    put(SP.huapao, o.x, y, 0.8, 1, 0.3);
  }
  for (const e of s.gl) if (e.hp > 0) h4Text('抢', e.x, e.y - e.r - 14, 18, '#fff', RED);
  if (s.who !== P && s.t > HUAPAO.drop)
    h4Text(s.who ? '打中它，花炮就掉' : '快抢花炮！', s.x, s.y - (s.who ? 76 : 46), 18, '#fff', RED);
  if (s.who === P) h4Text('送进终点圈！', P.x, P.y - 96, 19, '#ffe36e', RED);
  bar(s.gx, s.gy + HUAPAO.goal + 10, 60, 1 - s.t / HUAPAO.sec, GOLD);
}
export function hpkScreen(s) {
  if (s.won) return;
  h4Arrow(s.gx, s.gy, SP.lantern);
  if (s.who !== P) h4Arrow(s.x, s.y, SP.huapao);
}

// ---------- 雪球 ----------
export function sbGround(s) {
  if (s.boom) return;
  const k = s.R / 31;
  ell(s.x + 3, s.y + s.R * 0.85, s.R, s.R * 0.34, '#06302d55');
  // 滚过的雪痕
  g.globalAlpha = 0.45;
  const m = Math.hypot(s.vx, s.vy);
  if (m > 30)
    for (let i = 1; i < 5; i++)
      ell(
        s.x - (s.vx / m) * i * s.R * 0.6,
        s.y - (s.vy / m) * i * s.R * 0.6 + s.R * 0.8,
        s.R * (0.6 - i * 0.1),
        s.R * 0.2,
        '#fff',
      );
  g.globalAlpha = 1;
  put(SP.sbBall, s.x, s.y, k, 1, s.roll / (s.R + 8));
}
export function sbTop(s) {
  if (s.boom) return;
  if (s.roll < 80) h4Text('推着它走！', s.x, s.y - s.R - 18, 20, '#fff', '#2f6f9e');
  bar(s.x, s.y + s.R + 8, 48, 1 - s.roll / SNOWBALL.dist, '#d8ecf5');
}
export const sbScreen = s => !s.boom && h4Arrow(s.x, s.y, SP.sbBall);

// ---------- 亲戚 ----------
export function kinGround(s) {
  for (const k of s.L) {
    g.globalAlpha = k.happy
      ? clamp((2.6 - (s.t - k.happy)) * 2, 0, 1)
      : clamp(Math.min(s.t * 3, KIN.sec + 3 - s.t), 0, 1);
    shade(k.x, k.y + 36, 24);
    put(KIN_SP[k.who], k.x, k.y + (calm ? 0 : -Math.abs(Math.sin(T * (k.happy ? 9 : 5))) * 4), 1, k.x > P.x ? -1 : 1);
  }
  g.globalAlpha = 1;
}
function bubble(x: number, y: number, text: string, edge: string) {
  g.font = '700 15px system-ui,"Microsoft YaHei",sans-serif';
  const w = g.measureText(text)?.width || text.length * 15,
    half = w / 2 + 12,
    // 气泡别伸出画面
    cx = clamp(x, P.x - W / 2 + half + 4, P.x + W / 2 - half - 4);
  rect(edge, cx - half - 3, y - 20, half * 2 + 6, 38, 14);
  rect(PAPER, cx - half, y - 17, half * 2, 32, 12);
  poly(PAPER, x - 6, y + 13, x + 6, y + 13, x, y + 27);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, cx, y);
  g.textBaseline = 'alphabetic';
}
export function kinTop(s) {
  s.L.forEach((k, i) => {
    if (s.t > KIN.sec + 2) return;
    if (k.happy) {
      const age = s.t - k.happy;
      if (age > 2.4) return;
      bubble(k.x, k.y - 70 - i * 6, k.back, GOLD);
      put(SP.hongbao, k.x + 26, k.y - 24 - Math.min(1, age * 3) * 16, 0.9, 1, bob(0.2, 7));
      return;
    }
    const shake = calm ? 0 : Math.sin(T * 40) * k.charge * 3;
    bubble(k.x + shake, k.y - 70 - i * 40 + bob(2), KIN_ASK[k.ask][0], RED);
    if (k.charge > 0.02) arc(GOLD, 5, k.x, k.y, 40, -Math.PI / 2, -Math.PI / 2 + k.charge * TAU);
  });
}
export function kinScreen(s) {
  for (const k of s.L) if (!k.happy) h4Arrow(k.x, k.y, SP.kin);
}

// ---------- 饺子盘 ----------
export function dumpGround(s) {
  g.globalAlpha = fadeInOut(s.t, DUMP.sec);
  halo(s.x, s.y, DUMP.touch);
  shade(s.x, s.y + 20, 32);
  put(PLATE, s.x, s.y + 2);
  put(SP.dgCoin, s.x, s.y - 34 + bob(4), 0.8);
  h4Text('饺子里有枚硬币', s.x, s.y - 62, 19, '#fff', RED);
  g.globalAlpha = 1;
}
export const dumpScreen = s => h4Arrow(s.x, s.y, SP.dumpling);
