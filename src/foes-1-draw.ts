// 胆小鬼、倒霉鬼、赌鬼、酒鬼、瞌睡鬼、小气鬼，还有 5:30 的小鬼结伴：动作和骰子的画面，贴纸在 foes-1-art.ts。只读状态，不影响玩法。
import { P, T } from './state';
import { calm } from './dom';
import { g, GOLD, circ, ell, rect, poly, line, arc, sprite, put } from './gfx';
import { SP } from './sprites';
import { FOES } from './foes-data';
import { clamp } from './util';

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
SP.f1die = [1, 2, 3, 4, 5, 6].map(n =>
  sprite(30, 30, () => {
    rect('#7a5a3a', -13, -13, 26, 26, 6);
    rect('#fff8e8', -11, -11, 22, 22, 4);
    for (const [x, y] of f1PipPos[n]) circ(x, y, n <= 3 ? 3 : 2.7, n <= 3 ? '#c9252d' : '#1f8a5c');
  }),
);
SP.f1z = sprite(18, 18, () => {
  line('#fff3da', 5.5, -6, -6, 6, -6, -6, 6, 6, 6);
  line('#7b5fc7', 3, -6, -6, 6, -6, -6, 6, 6, 6);
});
SP.f1bang = sprite(14, 22, () => {
  poly(GOLD, 0, -9, 4.5, -1, -4.5, -1);
  circ(0, 5, 2.4, GOLD);
});
SP.f1drop = sprite(12, 16, () => {
  ell(0, 2, 4, 5, '#9fd8f0');
  poly('#9fd8f0', 0, -7, -3.4, -1, 3.4, -1);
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
  // 倒霉鬼有两个长相，按编号挑，三只里有一只是垂耳朵的
  jinx(e, face) {
    const s = e.id % 3 ? SP.jinx : SP.jinxB,
      by = calm ? 0 : -Math.abs(Math.sin(e.t * 7)) * 3,
      rot = e.stun > 0 ? 0.18 : calm ? 0 : Math.sin(e.t * 7) * 0.06;
    put((face < 0 && s.l) || s, e.x, e.y + by, e.z * (e.scare > 0 ? 0.92 : 1), face, rot, e.fl > 0);
    return true;
  },
  jinxGround(e) {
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
  sleepyGround(e) {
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
    age = T - d.t0,
    roll = d.roll,
    q = clamp(age / roll, 0, 1),
    ease = 1 - (1 - q) * (1 - q),
    x = d.x0 + d.dx * d.dist * ease,
    y = d.y0 + d.dy * d.dist * ease,
    hop = calm ? 0 : Math.abs(Math.sin(q * Math.PI * 3)) * (1 - q) * 10,
    face = 1 + (((age * 17) | 0) % 6);
  if (!d.done)
    put(
      SP.f1die[face - 1],
      x,
      y - 4 - hop,
      1 + (1 - q) * 0.08,
      1,
      d.tilt + (calm ? 0.3 : 1) * d.spin * (1 - q) * (1 - q) * 1.6,
      false,
    );
  else if (d.good) {
    const p = age - roll,
      pop = calm || p > 0.22 ? 1 : 1 + Math.sin((p / 0.22) * Math.PI) * 0.22;
    put(SP.f1die[d.pips - 1], x, y - 4, pop, 1, d.tilt, false);
  } else {
    const warned = (age - roll) / b.warn,
      w = clamp(warned, 0, 1);
    g.globalAlpha = 0.16;
    circ(x, y + 4, b.r, '#e23b1a');
    g.globalAlpha = 0.32;
    circ(x, y + 4, b.r * w, '#e23b1a');
    g.globalAlpha = 0.85;
    arc('#ffd9a0', 2.5, x, y + 4, b.r, 0, Math.PI * 2);
    g.globalAlpha = 1;
    const pulse = calm ? 1 : 1 + Math.sin(T * 28) * 0.1;
    put(SP.f1die[d.pips - 1], x, y - 4, pulse, 1, d.tilt + (calm ? 0 : Math.sin(T * 22) * 0.06), false);
    const sx = x + 3,
      sy = y - 18 * pulse;
    circ(sx, sy, 3.2, '#ffdf5e');
    if (!calm) {
      g.globalAlpha = 0.8;
      for (let i = 0; i < 3; i++) {
        const a = T * 21 + i * 2.1;
        circ(sx + Math.cos(a) * 5, sy + Math.sin(a) * 4, 1.4, i ? '#ff9d5c' : '#fff');
      }
      g.globalAlpha = 1;
    }
  }
}

// 画在角色上面的：地上滚的骰子、炸弹红圈，还有玩家被瞌睡鬼影响时头上的小 Z
export function f1DrawWorld() {
  const list = P.f1Dice;
  if (list) for (const d of list) f1DrawDie(d);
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
