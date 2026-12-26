// 胆小鬼、倒霉鬼、赌鬼、酒鬼、瞌睡鬼、小气鬼，还有 5:30 的小鬼结伴：动作和骰子的画面，贴纸在 foes-1-art.ts。只读状态，不影响玩法。
import { P, T } from './state';
import { calm } from './dom';
import { g, GOLD, circ, ell, rect, poly, line, arc, sprite, put } from './gfx';
import { SP } from './sprites';
import { FOES } from './foes-data';
import { clamp } from './util';
import { jxDraw, jxTop, jxGround } from './jinx-draw';

// 骰子点数贴纸：1 到 3 是红点（坏点数），4 到 6 是绿点（好点数）
const f1PipPos = {
  1: [[0, 0]],
  2: [
    [-5, -5],
    [5, 5],
  ],
  3: [
    [-5, -5],
    [0, 0],
    [5, 5],
  ],
  4: [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ],
  5: [
    [-5, -5],
    [5, -5],
    [0, 0],
    [-5, 5],
    [5, 5],
  ],
  6: [
    [-5, -6],
    [5, -6],
    [-5, 0],
    [5, 0],
    [-5, 6],
    [5, 6],
  ],
};
// 好点数是象牙白金边的绿点，坏点数是通体大红的白点，老远就分得开
const f1DieArt = (n: number) => {
  const good = n > 3,
    edge = good ? '#8a5a10' : '#5c0f14';
  rect(edge, -14, -14, 28, 28, 7.5);
  // 下面露出一条侧面，看着是个方块
  rect(good ? '#e0a422' : '#8e1820', -12.4, -12.4, 24.8, 24.8, 6);
  rect(good ? '#fff6da' : '#e23a3a', -12.4, -12.4, 24.8, 21.6, 6);
  line(good ? '#ffffff' : '#ff8a80', 1.6, -8.4, -10, 4, -10);
  const big = n === 1 ? 5.6 : n > 4 ? 2.7 : 3.2;
  for (const [x, y] of f1PipPos[n as 1]) {
    const py = y * 0.95 - 1.6;
    circ(x * 1.08, py + 0.7, big, good ? '#14603a' : '#8e1820');
    circ(x * 1.08, py, big * 0.86, good ? '#24a45c' : '#fff8ee');
  }
};
SP.f1die = [1, 2, 3, 4, 5, 6].map(n => sprite(30, 30, () => f1DieArt(n), 2));
SP.f1z = sprite(18, 18, () => {
  for (const [c, w] of [
    ['#5a3a9a', 6],
    ['#e6d6ff', 2.8],
  ] as [string, number][])
    line(c, w, -5, -5.4, 5, -5.4, -5, 5.4, 5.4, 5.4);
});
SP.f1bang = sprite(14, 22, () => {
  poly('#d8262e', -4.8, -8, 4.8, -8, 2, 4, -2, 4);
  circ(0, -7.4, 4.8, '#d8262e');
  circ(0, 8.6, 3.4, '#d8262e');
  line('#ffb0a8', 1.6, -1.8, -8.4, -0.9, -1);
});
SP.f1drop = sprite(12, 16, () => {
  circ(0, 2.4, 4.6, '#63b6f2');
  poly('#63b6f2', -4.2, 0.4, 0, -7.6, 4.2, 0.4);
  circ(-1.5, 1.4, 1.4, '#fff');
});

export const f1DrawHooks = {
  coward(e, face) {
    const st = e.f1st,
      by = calm || st === 'cower' ? (st === 'cower' ? 5 : 0) : -Math.abs(Math.sin(e.t * 7)) * 3;
    const k = e.z * (e.scare > 0 ? 0.92 : 1),
      // 蹲下抱头、把面具推上去往前冲，各有一张
      sp = st === 'cower' ? SP.cowardCower : st === 'brave' || st === 'rush' ? SP.cowardBrave : SP.coward;
    let x = e.x,
      y = e.y + by,
      rot = e.stun > 0 ? 0.18 : calm ? 0 : Math.sin(e.t * 7) * 0.06;
    if (st === 'tremble') {
      x += calm ? 0 : Math.sin(e.t * 55) * 1.8;
      rot += calm ? 0 : Math.sin(e.t * 48) * 0.12;
    }
    if (st === 'brave') rot += calm ? 0 : Math.sin(e.t * 40) * 0.08;
    if (!e.boss && e.el > 2 && e.stand > 0) y += 5;
    put(sp, x, y, k, face, rot, e.fl > 0);
    return true;
  },
  cowardOver(e) {
    if (e.f1st === 'brave' && e.hp > 0) {
      const q = calm ? 0 : Math.sin(e.t * 18) * 2;
      put(SP.f1bang, e.x, e.y - e.r - 18 + q, 1, 1, 0);
    }
    if (e.f1st === 'tremble' && e.hp > 0) {
      const n = calm ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const q = calm ? 0.5 : (e.t * 2.4 + i * 0.33) % 1;
        g.globalAlpha = calm ? 0.6 : 0.85 * (1 - q);
        put(SP.f1drop, e.x + (i ? 9 : -10) + (calm ? 0 : q * 4), e.y - e.r - 6 - q * 16, 0.8, 1, 0);
      }
      g.globalAlpha = 1;
    }
  },
  // 倒霉鬼有两个长相，按编号挑，两种各一半
  jinx(e, face) {
    if (jxDraw(e, face)) return true;
    const s = e.id % 2 ? SP.jinx : SP.jinxB,
      by = calm ? 0 : -Math.abs(Math.sin(e.t * 7)) * 3,
      rot = e.stun > 0 ? 0.18 : calm ? 0 : Math.sin(e.t * 7) * 0.06;
    put((face < 0 && s.l) || s, e.x, e.y + by, e.z * (e.scare > 0 ? 0.92 : 1), face, rot, e.fl > 0);
    return true;
  },
  jinxGround(e) {
    jxGround(e);
    g.globalAlpha = 0.06;
    circ(e.x, e.y, FOES.jinx.r, '#5c6470');
    g.globalAlpha = 0.24;
    arc('#7b8494', 2.6, e.x, e.y, FOES.jinx.r, 0, Math.PI * 2);
    g.globalAlpha = 1;
  },
  drunk(e, face) {
    const by = calm ? 0 : -Math.abs(Math.sin(e.t * 7)) * 3,
      lean = e.f1dash > 0 ? (Math.cos(e.f1da) >= 0 ? 0.25 : -0.25) : 0,
      rot = e.stun > 0 ? 0.18 : calm ? 0 : Math.sin(e.t * 4.5 + (e.f1ph || 0)) * 0.16 + lean;
    put(SP.drunk, e.x, e.y + by, e.z * (e.scare > 0 ? 0.92 : 1), face, rot, e.fl > 0);
    return true;
  },
  sleepy(e, face) {
    if (!e.nap) return false;
    // 歪着睡，一呼一吸
    const q = calm ? 0 : Math.sin(e.t * 1.7) * 0.035;
    g.save();
    g.translate(e.x, e.y + e.r);
    g.scale(1 + q, 1 - q);
    put(SP.sleepy, 0, -e.r * 0.8, e.z, face, 0.42 * face, e.fl > 0);
    g.restore();
    return true;
  },
  sleepyOver(e) {
    if (e.hp <= 0) return;
    if (e.nap)
      for (let i = 0; i < (calm ? 1 : 3); i++) {
        const q = calm ? 0.4 : (e.t * 0.35 + i / 3) % 1;
        g.globalAlpha = Math.min(1, q * 5, (1 - q) * 2.5);
        put(SP.f1z, e.x + 16 + Math.sin(q * 5) * 5 + q * 8, e.y - e.r - 8 - q * 30, 0.55 + q * 0.6, 1, 0);
      }
    else if (e.f1up && T - e.f1up < FOES.sleepy.nap.up + FOES.sleepy.nap.mad)
      put(SP.f1bang, e.x, e.y - e.r - 20 + (calm ? 0 : Math.sin(e.t * 16) * 1.5), 0.85, 1, 0);
    g.globalAlpha = 1;
  },
  sleepyGround(e) {
    if (e.nap) return;
    g.globalAlpha = calm ? 0.065 : 0.055 + 0.015 * Math.sin(T * 2);
    circ(e.x, e.y, FOES.sleepy.r, '#b48cf0');
    g.globalAlpha = 0.2;
    arc('#b48cf0', 2.6, e.x, e.y, FOES.sleepy.r, 0, Math.PI * 2);
    g.globalAlpha = 1;
  },
  miser(e, face) {
    const run = e.hp < e.mhp * FOES.miser.run,
      by = calm ? 0 : -Math.abs(Math.sin(e.t * (run ? 12 : 7))) * (run ? 5 : 3),
      rot = e.stun > 0 ? 0.18 : calm ? 0 : Math.sin(e.t * (run ? 11 : 7)) * (run ? 0.14 : 0.06),
      // 逃跑时背对着你，脸朝前方；带字的贴纸朝左有单独一张
      f = run ? -face : face,
      sp = run ? SP.miserRun : SP.miser;
    put((f < 0 && sp.l) || sp, e.x, e.y + by, e.z * (e.scare > 0 ? 0.92 : 1), f, rot, e.fl > 0);
    return true;
  },
};

function f1DrawDie(d) {
  const b = FOES.dice.boom,
    age = T - d.t0;
  if (!d.done) {
    // 滚过来：终点就是爆炸和掉东西的地方
    const u = clamp(age / d.roll, 0, 1),
      left = (1 - u) * (1 - u),
      hop = calm ? 0 : Math.abs(Math.sin(u * Math.PI * 3)) * 22 * (1 - u),
      x = d.x - d.dx * d.dist * left,
      y = d.y - d.dy * d.dist * left,
      // 滚的时候点数乱跳，快停时定下来
      face = u > 0.82 ? d.pips : 1 + ((Math.floor(age * 14) + d.pips) % 6);
    g.globalAlpha = 0.3;
    ell(x, y + 12, 13 - hop * 0.2, 5 - hop * 0.08, '#10201c');
    g.globalAlpha = 1;
    put(SP.f1die[face - 1], x, y - hop, 1, 1, calm ? 0 : d.tilt + left * d.spin);
    return;
  }
  const since = T - d.warnT;
  if (d.good) {
    // 金绿色一闪，冒几颗星
    const u = clamp(since / 0.35, 0, 1),
      pop = calm ? 1 : 1 + Math.sin(u * Math.PI) * 0.4;
    g.globalAlpha = 0.45 * (1 - u);
    circ(d.x, d.y, 16 + u * 26, '#8cf0a8');
    g.globalAlpha = 1 - u;
    arc('#fff2a0', 3.4, d.x, d.y, 15 + u * 26, 0, Math.PI * 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4,
        r = 20 + u * 24,
        x = d.x + Math.cos(a) * r,
        y = d.y + Math.sin(a) * r;
      poly('#ffe468', x - 5, y, x, y - 1.6, x + 5, y, x, y + 1.6);
      poly('#ffe468', x, y - 5, x + 1.6, y, x, y + 5, x - 1.6, y);
    }
    g.globalAlpha = 1 - u * u;
    put(SP.f1die[d.pips - 1], d.x, d.y - u * 10, 1.15 * pop);
    g.globalAlpha = 1;
    return;
  }
  // 变炸弹：红圈就是炸到的范围，里面一层红慢慢填满
  const u = clamp(since / b.warn, 0, 1),
    flash = !calm && Math.sin(since * (14 + u * 30)) > 0;
  g.globalAlpha = 0.1;
  circ(d.x, d.y, b.r, '#ff2a1e');
  g.globalAlpha = 0.16;
  circ(d.x, d.y, b.r * u, '#ff2a1e');
  g.globalAlpha = 0.9;
  arc(flash ? '#ffe468' : '#e8262a', 3, d.x, d.y, b.r, 0, Math.PI * 2);
  g.globalAlpha = 1;
  const x = d.x + (calm ? 0 : Math.sin(since * 60) * 2.6 * u),
    k = 1.15 + (calm ? 0 : u * 0.25);
  if (flash) circ(x, d.y, 21 * k, '#ffe46888');
  put(SP.f1die[d.pips - 1], x, d.y, k);
  // 引线和火星
  line('#3a1416', 2.4, x + 7 * k, d.y - 12 * k, x + 14 * k, d.y - 19 * k, x + 18 * k, d.y - 17 * k);
  const sx = x + 18 * k,
    sy = d.y - 17 * k,
    q = calm ? 1 : 0.8 + 0.4 * Math.abs(Math.sin(since * 23));
  poly(
    '#ff8a22',
    sx - 7 * q,
    sy,
    sx - 1.5,
    sy - 1.5,
    sx,
    sy - 7 * q,
    sx + 1.5,
    sy - 1.5,
    sx + 7 * q,
    sy,
    sx + 1.5,
    sy + 1.5,
    sx,
    sy + 7 * q,
    sx - 1.5,
    sy + 1.5,
  );
  circ(sx, sy, 2.4, '#fff6c4');
  put(SP.f1bang, x - 3, d.y - 34 - (calm ? 0 : Math.abs(Math.sin(since * 9)) * 4), 1);
}

// 画在角色上面的：地上滚的骰子、炸弹红圈，还有玩家被瞌睡鬼影响时头上的小 Z
export function f1DrawWorld() {
  const list = P.f1Dice;
  if (list) for (const d of list) f1DrawDie(d);
  jxTop();
  if (P.foeFx && P.foeFx.cd > 0 && P.hp > 0) {
    const q = calm ? 0.4 : (T * 0.55) % 1;
    g.globalAlpha = calm ? 0.65 : 0.9 * (1 - q * 0.6);
    put(
      SP.f1z,
      P.x + 18 + (calm ? 0 : q * 8),
      P.y - 44 - (calm ? 0 : q * 12),
      0.62,
      1,
      calm ? 0 : Math.sin(T * 3) * 0.12,
    );
    g.globalAlpha = 1;
  }
}
