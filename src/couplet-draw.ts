// 春联的绘制：图标、地上的红纸、触发特效、屏幕两侧的挂联。数值和逻辑在 couplet.ts。
import { W, H, P, FX, GEM, T } from './state';
import { $ } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { qualNow } from './quality-ui';
import { CP_B, CP_L, CP_U, cpPair, cpRatio } from './couplet';

// ---------- 图标 ----------
// 梅花瓣，回春用
const cpBloom = (x: number, y: number, r: number, c = '#ff9bb0') => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    circ(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, c);
  }
  circ(x, y, r * 0.3, '#ffdf5e');
};
const cpFlake = (x: number, y: number, r: number, c: string, w: number) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      p = (k, d = 0): [number, number] => [x + Math.cos(a + d) * r * k, y + Math.sin(a + d) * r * k];
    line(c, w, x, y, ...p(1));
    line(c, w, ...p(0.92, 0.36), ...p(0.58), ...p(0.92, -0.36));
  }
};
// 上下联是一条挂轴，中间画触发或效果
const cpIcon = (fn: () => void) =>
  sprite(
    40,
    46,
    () => {
      rect(RED, -15, -20, 30, 40, 2);
      line(GOLD, 1.4, -12, -17, 12, -17, 12, 17, -12, 17, -12, -17);
      rect('#8a4b2a', -19, -22, 38, 5, 2);
      rect('#8a4b2a', -19, 17, 38, 5, 2);
      for (const x of [-19, 19]) for (const y of [-19.5, 19.5]) circ(x, y, 2.6, GOLD);
      circ(0, 0, 12, '#ffe9b8');
      fn();
    },
    2,
  );
// 横批是斗方，中间一个字
const cpTile = (s: string) =>
  sprite(
    46,
    46,
    () => {
      poly(RED, 0, -22, 22, 0, 0, 22, -22, 0);
      line(GOLD, 1.6, 0, -18, 18, 0, 0, 18, -18, 0, 0, -18);
      g.fillStyle = '#ffdf8a';
      g.font = '700 22px KaiTi,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, 0, 1);
    },
    2,
  );
Object.assign(SP, {
  // 地上的红纸：卷着边的洒金红纸，系一根金绳
  couplet: sprite(30, 42, () => {
    rect(RED, -11, -17, 22, 34, 2);
    line('#a81a22', 1.6, -8, -14, -8, 14);
    for (const [x, y] of [
      [-3, -12],
      [6, -10],
      [-5, 9],
      [5, 12],
      [0, 14],
    ])
      circ(x, y, 1.3, '#ffd873');
    ell(0, -17, 13, 3.6, '#e8453c');
    ell(0, 17, 13, 3.6, '#e8453c');
    line(GOLD, 3, -11, 0, 11, 0);
    poly(GOLD, 0, 0, -8, -5, -8, 5);
    poly(GOLD, 0, 0, 8, -5, 8, 5);
    circ(0, 0, 2.6, '#fff0b4');
  }),
  cp_u_run: cpIcon(() => put(SP.shoes, 0, 1, 0.6)),
  cp_u_kill: cpIcon(() => put(SP.nian, 0, 0, 0.62)),
  cp_u_roll: cpIcon(() => {
    arc(RED, 3.6, 0, 0, 7, 0.5, 5.4);
    poly(RED, 9.5, 3, 1.5, 4, 7, -3);
  }),
  cp_u_coin: cpIcon(() => put(SP.coin[0], 0, 0, 1.05)),
  cp_u_hurt: cpIcon(() => {
    circ(-3.7, -2.5, 4.5, RED);
    circ(3.7, -2.5, 4.5, RED);
    poly(RED, -7.8, -0.6, 7.8, -0.6, 0, 8.5);
    line('#fff', 1.8, 1, -5, -2, -1, 2, 1, -1, 5);
  }),
  cp_u_time: cpIcon(() => put(SP.clock, 0, 0, 0.55)),
  cp_l_fire: cpIcon(() => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      line(i % 2 ? '#e8762c' : RED, 2.4, Math.cos(a) * 3.5, Math.sin(a) * 3.5, Math.cos(a) * 9, Math.sin(a) * 9);
    }
    circ(0, 0, 2.4, GOLD);
  }),
  cp_l_gong: cpIcon(() => put(SP.gong, 0, 1, 0.58)),
  cp_l_bolt: cpIcon(() => poly('#e8762c', 3, -10, -6, 2, -1, 2, -3, 10, 7, -2, 1, -2, 5, -10)),
  cp_l_heal: cpIcon(() => cpBloom(0, 0, 10, '#f2708c')),
  cp_l_coin: cpIcon(() => put(SP.bowl, 0, 0, 0.6)),
  cp_l_snow: cpIcon(() => cpFlake(0, 0, 9, '#3d7fc4', 1.8)),
  cp_twice: cpTile('双'),
  cp_easy: cpTile('顺'),
  cp_more: cpTile('余'),
  cp_five: cpTile('福'),
  cp_fresh: cpTile('新'),
});

// ---------- 提前画好的特效贴图 ----------
const CP_BURST = [
    [RED, '#ffd873'],
    [GOLD, '#fff3c4'],
    ['#ff7aa2', '#ffe0ea'],
    ['#2fb5a0', '#d5fff4'],
  ].map(([a, b]) =>
    texOf(120, 120, 1.5, () => {
      for (let i = 0; i < 16; i++) {
        const q = (i / 16) * TAU,
          c = Math.cos(q),
          s = Math.sin(q),
          r = i % 2 ? 54 : 42;
        line(i % 2 ? a : b, 4, c * 15, s * 15, c * r * 0.82, s * r * 0.82);
        circ(c * r, s * r, i % 2 ? 4 : 3, i % 2 ? b : a);
      }
      circ(0, 0, 8, '#fff');
    }),
  ),
  CP_PETAL = texOf(28, 28, 2, () => cpBloom(0, 0, 13)),
  CP_FLAKE = texOf(28, 28, 2, () => {
    cpFlake(0, 0, 12, '#3f78b0', 4);
    cpFlake(0, 0, 12, '#fff', 2.2);
  }),
  CP_SNOW = texOf(256, 256, 1, () => {
    const q = g.createRadialGradient(0, 0, 20, 0, 0, 126);
    q.addColorStop(0, 'rgba(235,248,255,0.06)');
    q.addColorStop(0.8, 'rgba(225,243,255,0.3)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(-128, -128, 256, 256);
  });

// ---------- 世界里的画面 ----------
export function cpPaper(q) {
  const y = q.y + Math.sin(T * 4) * 4,
    p = 0.5 + 0.5 * Math.sin(T * 5);
  g.globalAlpha = 0.3 + 0.2 * p;
  circ(q.x, y, 34 + 5 * p, '#ffd873');
  g.globalAlpha = 0.9;
  arc(GOLD, 2.5, q.x, y, 34 + 5 * p, 0, TAU);
  g.globalAlpha = 1;
  put(SP.couplet, q.x, y, 1.25, 1, Math.sin(T * 3) * 0.12);
}
// 屏幕外的红纸：边上给个箭头，免得忘了捡
export function cpEdge(sign = 1) {
  for (const q of GEM) {
    if (q.k !== 'couplet') continue;
    const dx = (q.x - P.x) * sign,
      dy = (q.y - P.y) * sign;
    if (Math.abs(dx) < W / 2 - 6 && Math.abs(dy) < H / 2 - 6) continue;
    const k = Math.min((W / 2 - 46 - cpPad()) / Math.abs(dx || 1), (H / 2 - 90) / Math.abs(dy || 1)),
      x = W / 2 + dx * k,
      y = H / 2 + dy * k;
    g.save();
    g.translate(x, y);
    circ(0, 0, 22, '#ffe9a8');
    g.rotate(Math.atan2(dy, dx));
    poly(RED, 24, -9, 36, 0, 24, 9);
    g.restore();
    put(SP.couplet, x, y, 0.75);
  }
}
const cpEase = (q: number) => 1 - (1 - q) ** 3;
// 画在妖怪上面。份数跟着省电档位减
export function cpWorld() {
  const lv = qualNow(),
    few = (n: number) => Math.max(3, Math.round(n * (lv >= 2 ? 0.45 : lv ? 0.7 : 1)));
  for (const f of FX) {
    if (!f.cp) continue;
    const q = f.t / f.l,
      big = f.big ? 1 : 0;
    if (f.k === 'cpFire') {
      const n = few(big ? 13 : 9);
      for (let i = 0; i < n; i++) {
        const p = clamp((f.t - i * 0.025) / 0.6, 0, 1);
        if (p <= 0 || p >= 1) continue;
        const a = (i / n) * TAU + f.s,
          d = f.r * (i % 2 ? 0.68 : 0.42);
        g.globalAlpha = Math.min(1, (1 - p) * 1.8);
        stamp(
          g,
          CP_BURST[(i + f.s) % 4],
          f.x + Math.cos(a) * d,
          f.y + Math.sin(a) * d,
          (f.r / 120) * (0.25 + 0.75 * cpEase(p)),
        );
      }
      g.globalAlpha = (1 - q) * 0.8;
      arc('#ffe08a', 4, f.x, f.y, f.r * cpEase(q), 0, TAU);
    } else if (f.k === 'cpGong') {
      const r = f.r * cpEase(q);
      g.globalAlpha = (1 - q) * 0.22;
      circ(f.x, f.y, r, '#ffe08a');
      g.globalAlpha = 1 - q;
      arc(RED, 14 * (1 - q) + 4, f.x, f.y, r, 0, TAU);
      arc('#ffdf5e', 8 * (1 - q) + 2, f.x, f.y, r, 0, TAU);
      arc('#fff3c4', 3, f.x, f.y, r * 0.7, 0, TAU);
      put(
        SP.gong,
        f.x,
        f.y - 74,
        1.2 + big * 0.5 + 0.5 * Math.sin(Math.min(1, q * 3) * Math.PI),
        1,
        0.2 * Math.sin(q * 40),
      );
    } else if (f.k === 'cpBolt') {
      g.globalAlpha = 1 - q * q;
      f.p.forEach(([x, y], i) => {
        const p: number[] = [];
        for (let j = 0; j < 7; j++) p.push(x + (j === 6 ? 0 : (hash(i * 7 + j, f.s) - 0.5) * 34), y - (6 - j) * 52);
        line('#e8453c', 11 + big * 5, ...p);
        line('#ffd23e', 7 + big * 3, ...p);
        line('#fff', 2.6, ...p);
        arc('#ffd873', 4, x, y, 12 + 22 * q, 0, TAU);
      });
    } else if (f.k === 'cpHeal') {
      const n = few(big ? 10 : 7);
      g.globalAlpha = (1 - q) * 0.6;
      arc('#8fe3a0', 5, P.x, P.y, 26 + 34 * cpEase(q), 0, TAU);
      g.globalAlpha = Math.min(1, (1 - q) * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + q * 2.2,
          d = 40 + 26 * cpEase(q);
        stamp(g, CP_PETAL, P.x + Math.cos(a) * d, P.y + Math.sin(a) * d * 0.8 - q * 30, 0.55 + big * 0.2);
      }
    } else if (f.k === 'cpCoin') {
      const n = few(18);
      g.globalAlpha = Math.min(1, (1 - q) * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + q * 0.9,
          d = 300 * (1 - cpEase(q)) + 34,
          c = Math.cos(a),
          s = Math.sin(a);
        line(
          '#ffd23e',
          4,
          P.x + c * d,
          P.y + s * d,
          P.x + Math.cos(a - 0.16) * (d + 52),
          P.y + Math.sin(a - 0.16) * (d + 52),
        );
      }
      arc('#ffe08a', 5, P.x, P.y, 40 + 120 * (1 - q), 0, TAU);
      put(SP.bowl, P.x, P.y - 66, 1.2 + big * 0.5);
    } else if (f.k === 'cpSnow') {
      const r = f.r * cpEase(Math.min(1, q * 2)),
        n = few(big ? 26 : 18);
      g.globalAlpha = Math.min(1, (1 - q) * 1.6);
      stamp(g, CP_SNOW, f.x, f.y, (r * 2) / 252);
      arc('#fff', 3, f.x, f.y, r, 0, TAU);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + q * 0.8,
          d = r * Math.sqrt((i + 0.5) / n);
        stamp(g, CP_FLAKE, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + q * 26, 0.6 + 0.5 * hash(i, f.s));
      }
    } else if (f.k === 'cpJoin') {
      g.globalAlpha = 1 - q;
      for (const [c, w, k] of [
        [RED, 16, 1],
        [GOLD, 8, 0.82],
        ['#fff3c4', 4, 0.6],
      ] as [string, number, number][])
        arc(c, w * (1 - q) + 2, P.x, P.y, 260 * k * cpEase(q), 0, TAU);
    }
    g.globalAlpha = 1;
  }
}

// ---------- 屏幕两侧的挂联：真的网页文字，字体加载好自己会换，不逐帧重画 ----------
const cpSlim = () => innerWidth <= 620 || innerHeight <= 520;
// 挂联占掉的宽度，屏幕边上的箭头往里让
export const cpPad = () => (P.cp.u || P.cp.l ? ((cpSlim() ? 16 : 56) * W) / innerWidth : 0);
let cpS = '',
  cpP = -1,
  cpOn = '';
export function cpHud() {
  const c = P.cp,
    s = [c.u, c.ul, c.l, c.ll, c.b, c.slap.u, c.slap.l, c.slap.b, c.join].join();
  if (s !== cpS) {
    cpS = s;
    const strip = (id: string, k: string, lv: number, tab, what: string, slap: number) => {
      const o = $(id);
      o.hidden = !k;
      if (!k) return;
      o.querySelector('b').textContent = tab[k].s;
      o.querySelector('small').textContent = '●'.repeat(lv);
      o.setAttribute('aria-label', `${what}：${tab[k].s}，${lv} 级`);
      o.dataset.slap = String(slap % 2);
    };
    // 传统挂法：从对面看，上联在右，下联在左，横批从右往左读
    strip('cpr', c.u, c.ul, CP_U, '上联', c.slap.u + c.join);
    strip('cpl', c.l, c.ll, CP_L, '下联', c.slap.l);
    const b = $('cpb');
    b.hidden = !c.b;
    if (c.b) {
      b.textContent = [...CP_B[c.b].s].reverse().join('');
      b.setAttribute('aria-label', `横批：${CP_B[c.b].s}`);
      b.dataset.slap = String(c.slap.b % 2);
    }
  }
  // 触发一次亮一下：两份一样的动画轮流用，不用强制重排。刚凑齐时亮得久一点
  const v = c.n ? String(c.n % 2) : c.join ? 'join' : '';
  if (v !== cpOn) {
    cpOn = v;
    for (const id of ['cpr', 'cpl', 'cpb']) $(id).dataset.on = v;
  }
  const p = cpPair() ? Math.round(cpRatio() * 40) : 0;
  if (p !== cpP) {
    cpP = p;
    $('cpr').querySelector('i').style.transform = `scaleY(${p / 40})`;
  }
}
