// 长安上元夜的楼阁、坊墙、地砖和桥的画法。画布 g 是传进来的。什么东西画在哪一层，在 map-changan-town.ts。
import { TAU, clamp } from './util';
import {
  caAdd,
  caArt,
  caEll,
  caLantern,
  caLerp,
  caLin,
  caLotus,
  caPeony,
  caRad,
  caRng,
  caSheep,
  caString,
} from './map-changan-lamp-art';

// 屋顶：yb 檐口高度，w 檐宽，h 屋顶高，rw 正脊宽，lift 檐角起翘。瓦垄一条条画
// 屋瓦：[脊, 中, 檐, 瓦沟, 瓦楞高光, 边, 边高光]
const CA_ROOF = {
  teal: ['#1f5a54', '#34897c', '#55aa98', '#12403c', '#a4e0cc', '#174a46', '#64b4a2'],
  gold: ['#8a4e14', '#c8842a', '#ecb24e', '#6a3a0e', '#ffe09a', '#7c4510', '#f4c264'],
  slate: ['#33405a', '#52637f', '#7a8ba6', '#222c40', '#bccbe0', '#2b3750', '#8a9cb8'],
};
let caRP = CA_ROOF.teal;
function caRoof(g, yb, w, h, rw, lift, ridge = 1) {
  const eave = t => yb + 7 - (lift + 7) * Math.pow(Math.abs(t), 3.4),
    X = (t, v) => t * caLerp(rw / 2, w / 2, Math.pow(v, 1.7) * 0.75 + v * 0.25),
    Y = (t, v) => caLerp(yb - h, eave(t), v); // v：0 正脊，1 檐口
  const outline = () => {
    g.beginPath();
    g.moveTo(X(-1, 0), Y(-1, 0));
    for (let i = 1; i <= 14; i++) g.lineTo(X(-1, i / 14), Y(-1, i / 14));
    for (let i = 0; i <= 40; i++) {
      const t = -1 + i / 20;
      g.lineTo(X(t, 1), Y(t, 1));
    }
    for (let i = 14; i >= 0; i--) g.lineTo(X(1, i / 14), Y(1, i / 14));
    g.closePath();
  };
  outline();
  g.fillStyle = caLin(g, 0, yb - h, 0, yb + 7, [caRP[0], caRP[1], caRP[2]]);
  g.fill();
  g.save();
  outline();
  g.clip();
  const n = Math.max(9, Math.round(w / 11.5)) | 1;
  for (let i = 0; i <= n; i++) {
    const t = -1 + (i / n) * 2;
    for (const [o, c, l] of [
      [0, caRP[3], 4.2],
      [-0.5, caRP[4], 1.4],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.globalAlpha = o ? 0.75 : 0.55;
      g.beginPath();
      for (let j = 0; j <= 9; j++) {
        const v = j / 9,
          q = t + (+o / n) * 1.1;
        g[j ? 'lineTo' : 'moveTo'](X(q, v), Y(q, v));
      }
      g.stroke();
    }
  }
  g.globalAlpha = 0.28;
  g.strokeStyle = caRP[3];
  g.lineWidth = 1;
  for (let v = 0.12; v < 1; v += 9 / h) {
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = -1 + i / 12;
      g[i ? 'lineTo' : 'moveTo'](X(t, v), Y(t, v));
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = caLin(g, -w / 2, 0, w / 2, 0, [
    'rgba(5,14,20,.5)',
    'rgba(5,14,20,0)',
    'rgba(5,14,20,0)',
    'rgba(5,14,20,.5)',
  ]);
  g.fillRect(-w / 2 - 9, yb - h - 9, w + 18, h + 40);
  g.restore();
  for (const s of [-1, 1]) {
    // 戗脊和翘角
    for (const [c, l] of [
      [caRP[5], 7],
      [caRP[6], 3],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.beginPath();
      for (let i = 0; i <= 14; i++) g[i ? 'lineTo' : 'moveTo'](X(s, i / 14), Y(s, i / 14) - 1.5);
      g.stroke();
    }
    const x = X(s, 1),
      y = Y(s, 1);
    g.strokeStyle = '#b98b45';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x - s * 5, y);
    g.quadraticCurveTo(x + s * 5, y - 2, x + s * 7, y - 11);
    g.stroke();
  }
  for (let i = 0; i <= n; i++) {
    const t = -1 + (i / n) * 2;
    caEll(g, X(t, 1), Y(t, 1) + 1.5, 3.2, 3.2, caRP[5]);
    caEll(g, X(t, 1), Y(t, 1) + 1.5, 1.7, 1.7, '#b48f4c');
  } // 瓦当
  if (!ridge) return;
  const y = yb - h;
  g.fillStyle = caLin(g, 0, y - 9, 0, y + 5, [caRP[6], caRP[1], caRP[3]]);
  g.beginPath();
  g.moveTo(-rw / 2 - 5, y - 11);
  g.quadraticCurveTo(0, y - 4, rw / 2 + 5, y - 11);
  g.lineTo(rw / 2 + 2, y + 5);
  g.quadraticCurveTo(0, y + 7, -rw / 2 - 2, y + 5);
  g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = caRP[1];
    g.beginPath();
    g.moveTo(s * (rw / 2 - 8), y - 4);
    g.bezierCurveTo(s * (rw / 2 - 2), y - 14, s * (rw / 2 - 4), y - 24, s * (rw / 2 - 13), y - 27);
    g.bezierCurveTo(s * (rw / 2 + 6), y - 34, s * (rw / 2 + 14), y - 16, s * (rw / 2 + 7), y + 4);
    g.closePath();
    g.fill();
    g.strokeStyle = '#c0964e';
    g.lineWidth = 1.2;
    g.stroke();
  }
}
function caLattice(g, lit, x, y, w, h, st) {
  g.fillStyle = lit
    ? caRad(g, x + w / 2, y + h * 0.55, Math.max(w, h) * 0.8, ['#fff0b8', '#ffc464', '#e2812c'])
    : '#a59678';
  g.fillRect(x, y, w, h);
  g.strokeStyle = lit ? '#7a2c10' : '#4a231c';
  g.lineWidth = 1.3;
  g.beginPath();
  if (!st) {
    for (let i = 1; i < 4; i++) {
      g.moveTo(x + (w * i) / 4, y);
      g.lineTo(x + (w * i) / 4, y + h);
    }
    for (let j = 1; j < 5; j++) {
      g.moveTo(x, y + (h * j) / 5);
      g.lineTo(x + w, y + (h * j) / 5);
    }
  } else {
    g.moveTo(x, y);
    g.lineTo(x + w, y + h);
    g.moveTo(x + w, y);
    g.lineTo(x, y + h);
    g.moveTo(x + w / 2, y);
    g.lineTo(x + w, y + h / 2);
    g.lineTo(x + w / 2, y + h);
    g.lineTo(x, y + h / 2);
    g.closePath();
    g.rect(x + w * 0.3, y + h * 0.32, w * 0.4, h * 0.36);
  }
  g.stroke();
  g.lineWidth = 2.6;
  g.strokeRect(x, y, w, h);
}
function caStorey(g, lit, y, w, h, bays, R, door, rail) {
  const x0 = -w / 2,
    bw = w / bays,
    st = R() < 0.5 ? 0 : 1;
  g.globalAlpha = lit ? 0.5 : 1;
  g.fillStyle = caLin(
    g,
    0,
    y - h,
    0,
    y,
    lit ? ['#c8551c', '#7c260e', 'rgba(90,24,8,.55)'] : ['#2e1210', '#6d2a22', '#7a3126'],
  );
  g.fillRect(x0, y - h, w, h);
  g.globalAlpha = 1;
  for (let i = 0; i < bays; i++) {
    const x = x0 + i * bw + 7,
      ww = bw - 14;
    if (door && i === bays >> 1) {
      caLattice(g, lit, x, y - h + 24, ww / 2 - 1, h - 25, 0);
      caLattice(g, lit, x + ww / 2 + 1, y - h + 24, ww / 2 - 1, h - 25, 0);
      continue;
    }
    const n = ww > 44 ? 2 : 1;
    for (let j = 0; j < n; j++)
      caLattice(g, lit, x + (j * ww) / n + 1, y - h + 26, ww / n - 2, h - (rail ? 42 : 48), st);
    if (!lit && !rail) {
      g.fillStyle = '#5a211b';
      g.fillRect(x, y - 20, ww, 20);
      g.strokeStyle = '#a87c40';
      g.lineWidth = 1;
      g.strokeRect(x + 4, y - 16, ww - 8, 11);
    }
  }
  if (!lit) {
    // 额枋彩画、斗拱、立柱
    g.fillStyle = '#25595a';
    g.fillRect(x0 - 4, y - h + 9, w + 8, 12);
    g.fillStyle = '#b98f48';
    g.fillRect(x0 - 4, y - h + 8, w + 8, 1.6);
    g.fillRect(x0 - 4, y - h + 20, w + 8, 1.6);
    for (let i = 0; i < w / 15; i++) {
      const x = x0 + 7 + i * 15;
      g.fillStyle = i % 2 ? '#3d8579' : '#a8432f';
      g.fillRect(x - 4, y - h - 1, 8, 4);
      g.fillRect(x - 2.5, y - h + 3, 5, 5);
      caEll(g, x, y - h + 14.5, 3, 2.6, i % 2 ? '#c69d54' : '#9c3a2a');
    }
    for (let i = 0; i <= bays; i++) {
      const x = x0 + i * bw;
      g.fillStyle = caLin(g, x - 5.5, 0, x + 5.5, 0, ['#4d1512', '#c0402c', '#e06a48', '#8a2820', '#431110']);
      g.fillRect(x - 5.5, y - h + 20, 11, h - 20);
      g.fillStyle = '#8d8a84';
      g.fillRect(x - 7.5, y - 5, 15, 5);
    }
  }
  if (rail) {
    g.strokeStyle = lit ? 'rgba(120,34,10,.9)' : '#a8382a';
    g.lineWidth = 2.4;
    g.beginPath();
    for (const q of [0, 9, 17]) {
      g.moveTo(x0 - 9, y - q);
      g.lineTo(-x0 + 9, y - q);
    }
    g.stroke();
    g.lineWidth = 1.4;
    g.beginPath();
    for (let x = x0 - 9; x <= -x0 + 9; x += 9) {
      g.moveTo(x, y);
      g.lineTo(x, y - 17);
    }
    g.stroke();
  }
}
function caHouse(w, floors, seed, grand = 0, tint = 'teal', sign = '') {
  const top = grand ? 105 : 92,
    hs = [],
    ws = [];
  for (let i = 0; i < floors; i++) {
    ws.push(w * (1 - (grand ? 0.13 : 0.12) * i));
    hs.push(i ? 66 : 88);
  }
  const H = 14 + hs.reduce((a, b) => a + b, 0) + (floors - 1) * 36 + top + 46;
  return caArt(w + 130, H + 40, (w + 130) / 2, H + 10, (g, lit) => {
    const R = caRng(seed);
    let y = -14;
    caRP = CA_ROOF[tint];
    if (!lit) {
      g.fillStyle = caLin(g, 0, -16, 0, 8, ['#a5a49e', '#6b6d70']);
      g.fillRect(-w / 2 - 20, -14, w + 40, 18);
      g.fillStyle = '#c0bdb2';
      g.fillRect(-w / 2 - 22, -16, w + 44, 5);
      g.fillStyle = '#85868a';
      g.fillRect(-34, -8, 68, 14);
      g.fillStyle = '#b4b2aa';
      g.fillRect(-34, -8, 68, 3);
      g.fillRect(-38, -1, 76, 3);
    }
    for (let i = 0; i < floors; i++) {
      const W = ws[i],
        h = hs[i],
        last = i === floors - 1,
        ye = y - h,
        rh = last ? top : 44,
        e = W + 84;
      caStorey(g, lit, y, W, h, clamp(Math.round(W / 76), 3, 7) | 1, R, !i, i > 0);
      if (!lit) caRoof(g, ye + 6, e, rh, last ? W * 0.62 : ws[i + 1] + 16, last ? 26 : 20, +last);
      else {
        g.strokeStyle = '#ff9a3e';
        g.globalAlpha = 0.34;
        g.lineWidth = 2;
        g.beginPath();
        for (let j = 0; j <= 40; j++) {
          const t = -1 + j / 20;
          g[j ? 'lineTo' : 'moveTo']((t * e) / 2, ye + 16 - (last ? 33 : 27) * Math.pow(Math.abs(t), 3.4));
        }
        g.stroke();
        g.globalAlpha = 1;
      } // 檐下灯光勾出一道暖边
      const r = i ? 8.5 : 11,
        n = Math.round((W + 40) / (grand ? 34 : 46)),
        ks = grand ? ['gold', 'red', 'ivory'] : ['gold', 'coral', 'red'];
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * 2 - 1,
          x = (t * (W + 46)) / 2;
        if (!i && Math.abs(x) < (sign ? sign.length * 10.5 + 22 : 30)) continue;
        const m = Math.abs(t) > 0.93 ? (i ? 2 : 3) : 1;
        caString(
          g,
          lit,
          x,
          ye + 22 - 9 * Math.pow(Math.abs(t), 3),
          m,
          r,
          m > 1 ? ['gold', 'coral', 'gold'] : [ks[j % ks.length]],
        );
      }
      if (!i && !lit) {
        g.fillStyle = '#2a1512';
        g.fillRect(-28, ye + 8, 56, 19);
        g.strokeStyle = '#c79a4a';
        g.lineWidth = 2;
        g.strokeRect(-28, ye + 8, 56, 19);
      }
      if (!i && sign) {
        const sw = sign.length * 21 + 18;
        if (!lit) {
          g.fillStyle = caLin(g, 0, ye + 4, 0, ye + 32, ['#3b1a14', '#1e0d0b']);
          g.fillRect(-sw / 2, ye + 4, sw, 28);
          g.strokeStyle = '#e2b45e';
          g.lineWidth = 2.4;
          g.strokeRect(-sw / 2, ye + 4, sw, 28);
        }
        g.fillStyle = lit ? '#ffdc8a' : '#e6bd62';
        g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
        g.textAlign = 'center';
        g.fillText(sign, 0, ye + 25);
      }
      y = ye - rh + 8;
    }
    caRP = CA_ROOF.teal;
  });
}
// 小摊
const caStall = seed =>
  caArt(270, 250, 135, 232, (g, lit) => {
    const R = caRng(seed),
      cloth = seed % 2 ? ['#8e2420', '#c2402e'] : ['#7a3a1c', '#c07a34'];
    if (!lit) {
      for (const x of [-96, 96]) {
        g.fillStyle = '#4b2a1e';
        g.fillRect(x - 4, -160, 8, 162);
      }
      g.fillStyle = caLin(g, 0, -64, 0, 0, ['#8a5432', '#4a2a1c']);
      g.fillRect(-104, -62, 208, 62);
      g.strokeStyle = '#2d1710';
      g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) g.strokeRect(-100 + i * 33.5, -52, 31, 46);
      g.fillStyle = '#b07848';
      g.fillRect(-110, -70, 220, 10);
    }
    for (let i = 0; i < 6; i++) {
      const x = -86 + i * 34,
        q = R();
      if (q < 0.45) {
        g.save();
        g.translate(x, -70);
        g.scale(0.105, 0.105);
        caSheep(g, lit, ['ivory', 'coral', 'gold'][i % 3]);
        g.restore();
      } else if (q < 0.7) caLotus(g, lit, x, -74, 14, i % 2 ? 'coral' : 'violet');
      else caLantern(g, lit, x, -84, 11, ['gold', 'blue', 'red'][i % 3], 'round', 0);
    }
    if (!lit) {
      g.beginPath();
      g.moveTo(-98, -206);
      g.lineTo(98, -206);
      g.quadraticCurveTo(108, -176, 126, -152);
      g.lineTo(-126, -152);
      g.quadraticCurveTo(-108, -176, -98, -206);
      g.fillStyle = caLin(g, 0, -206, 0, -150, [cloth[1], cloth[0]]);
      g.fill();
      g.save();
      g.clip();
      g.strokeStyle = '#e0b060';
      g.lineWidth = 1.2;
      g.globalAlpha = 0.7;
      for (let i = -4; i <= 4; i++) {
        g.beginPath();
        for (let j = 0; j <= 22; j++) {
          const t = j / 22,
            a = t * 9;
          g[j ? 'lineTo' : 'moveTo'](i * 27 + Math.cos(a) * 9 * (1 - t), -178 + Math.sin(a) * 8 * (1 - t));
        }
        g.stroke();
      }
      g.restore();
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.arc(-115.5 + i * 21, -152, 10.5, 0, Math.PI);
        g.fillStyle = i % 2 ? cloth[1] : '#d8a24e';
        g.fill();
      }
    }
    for (const x of [-84, -28, 28, 84]) caLantern(g, lit, x, -126, 10, x > 0 ? 'gold' : 'coral');
  });
// 大雁塔：方形砖塔，逐层收分，四面券门
const caPagoda = () =>
  caArt(560, 860, 280, 840, (g, lit) => {
    if (!lit)
      for (const [w, y, h] of [
        [430, 0, 26],
        [366, -26, 24],
      ]) {
        g.fillStyle = caLin(g, 0, y - h, 0, y, ['#c9c0ac', '#7f7a72']);
        g.fillRect(-w / 2, y - h, w, h);
        g.fillStyle = '#ded6c4';
        g.fillRect(-w / 2 - 4, y - h - 4, w + 8, 6);
      }
    let y = -52,
      w = 276;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const h = 98 - i * 5.5,
        w1 = w - 13,
        nw = w - 27,
        R = caRng(60 + i),
        body = () => {
          g.beginPath();
          g.moveTo(-w / 2, y);
          g.lineTo(w / 2, y);
          g.lineTo(w1 / 2, y - h);
          g.lineTo(-w1 / 2, y - h);
          g.closePath();
        };
      if (!lit) {
        body();
        g.fillStyle = caLin(g, -w / 2, 0, w / 2, 0, ['#8a6a4c', '#c39a6c', '#d2ab7c', '#b88e62', '#78583e']);
        g.fill();
        g.save();
        g.clip();
        g.strokeStyle = 'rgba(66,40,24,.36)';
        g.lineWidth = 0.8;
        for (let r = 0, q = y; q > y - h; q -= 5.4, r++) {
          g.beginPath();
          g.moveTo(-w / 2, q);
          g.lineTo(w / 2, q);
          for (let x = -w / 2 + (r % 2) * 7; x < w / 2; x += 14) {
            g.moveTo(x, q);
            g.lineTo(x, q - 5.4);
          }
          g.stroke();
          if (R() < 0.7) {
            g.fillStyle = R() < 0.5 ? 'rgba(60,34,20,.16)' : 'rgba(255,224,170,.14)';
            g.fillRect((R() - 0.5) * w, q - 5.4, 14 + R() * 26, 5.4);
          }
        }
        g.restore();
        const b = i < 2 ? 9 : i < 4 ? 7 : 5;
        for (let j = 0; j <= b; j++) {
          const x = (j / b - 0.5) * (w1 - 9);
          g.fillStyle = caLin(g, x - 4, 0, x + 4, 0, ['#9a7450', '#e2bd8c', '#8a6646']);
          g.fillRect(x - 3.5, y - h, 7, h);
        }
      }
      const dw = 15 - i * 0.9,
        dh = h * 0.5;
      g.beginPath();
      g.moveTo(-dw, y);
      g.lineTo(-dw, y - dh);
      g.arc(0, y - dh, dw, Math.PI, 0);
      g.lineTo(dw, y);
      g.closePath();
      g.fillStyle = lit ? caRad(g, 0, y - dh * 0.6, dh, ['#fff0b8', '#ffb850', '#e0661e']) : '#33211a';
      g.fill();
      g.strokeStyle = lit ? '#ffcf80' : '#6b4a32';
      g.lineWidth = 3;
      g.stroke();
      const e = y - h;
      if (!lit)
        for (let s = 0; s < 5; s++) {
          const ww = w1 + 8 + s * 9;
          g.fillStyle = s % 2 ? '#b98f62' : '#8f6b49';
          g.fillRect(-ww / 2, e - s * 3.6 - 3.6, ww, 3.8);
        }
      if (!lit)
        for (let s = 0; s < 4; s++) {
          const ww = w1 + 42 - s * 15;
          g.fillStyle = s % 2 ? '#a07a54' : '#7a5a40';
          g.fillRect(-ww / 2, e - 18 - s * 3.4 - 3.4, ww, 3.6);
        }
      const m = 8 - (i >> 1),
        W = w1 + 40;
      for (let j = 0; j <= m; j++) {
        const x = (j / m - 0.5) * W,
          edge = j === 0 || j === m;
        if (!i && Math.abs(x) < 16) continue;
        edge
          ? caString(g, lit, x, e - 2, 2, 8.5, ['gold', 'coral'])
          : caLantern(g, lit, x, e + 2, 8, j % 2 ? 'gold' : 'coral');
      }
      y = e - 28;
      w = nw - 6;
    }
    if (!lit) {
      g.fillStyle = '#7a5a40';
      g.beginPath();
      g.moveTo(-w / 2 - 6, y + 4);
      g.lineTo(w / 2 + 6, y + 4);
      g.lineTo(10, y - 34);
      g.lineTo(-10, y - 34);
      g.fill();
      g.fillStyle = '#c79a4a';
      for (const [q, r] of [
        [-40, 11],
        [-54, 8],
        [-66, 5],
      ])
        caEll(g, 0, y + q, r, 8, '#c79a4a');
      g.fillRect(-1.5, y - 86, 3, 22);
    } else caEll(g, 0, y - 56, 6, 6, '#ffe2a0');
  });
// 沉香亭：重檐方亭，前面四色牡丹灯
const caPavi = () =>
  caArt(720, 620, 360, 600, (g, lit) => {
    if (!lit) {
      g.fillStyle = caLin(g, 0, -66, 0, -24, ['#d8d3c6', '#87868a']);
      g.fillRect(-250, -66, 500, 44);
      g.fillStyle = '#ece6d6';
      g.fillRect(-256, -70, 512, 7);
      g.fillStyle = '#a9a69e';
      g.fillRect(-64, -58, 128, 38);
      g.strokeStyle = '#6f6e70';
      for (let i = 0; i < 5; i++) g.strokeRect(-64 - i * 2, -56 + i * 8, 128 + i * 4, 8);
    }
    const y = -68;
    g.globalAlpha = lit ? 0.85 : 1;
    g.fillStyle = lit
      ? caLin(g, 0, y - 150, 0, y, ['#c8501a', '#ffb858', '#8a3410'])
      : caLin(g, 0, y - 150, 0, y, ['#22100e', '#4a1e18', '#5a2a20']);
    g.fillRect(-168, y - 148, 336, 148);
    g.globalAlpha = 1;
    for (const x of [-126, 86]) caLattice(g, lit, x, y - 122, 40, 92, 1); // 后屏
    g.strokeStyle = lit ? '#7a2410' : '#8a6a44';
    g.lineWidth = 3;
    g.fillStyle = lit ? '#ffe9b4' : '#a89a80';
    g.fillRect(-58, y - 116, 116, 76);
    g.strokeRect(-58, y - 116, 116, 76);
    g.save();
    g.translate(0, y - 74);
    g.scale(0.9, 0.9);
    caPeony(g, lit, -20, 4, 17, 'red');
    caPeony(g, lit, 20, -2, 15, 'ivory');
    g.restore();
    if (!lit) {
      g.fillStyle = '#5a2c1a';
      g.fillRect(-44, y - 26, 88, 9);
      g.fillRect(-38, y - 18, 6, 18);
      g.fillRect(32, y - 18, 6, 18);
      caEll(g, -14, y - 31, 5, 6, '#b8c4c0');
      caEll(g, 8, y - 29, 7, 3, '#d8c8a0');
      for (const x of [-200, -90, 90, 200]) {
        g.fillStyle = caLin(g, x - 9, 0, x + 9, 0, ['#4d1512', '#c0402c', '#ee8058', '#8a2820', '#431110']);
        g.fillRect(x - 8, y - 158, 16, 158);
        g.fillStyle = '#bdb8aa';
        g.fillRect(x - 12, y - 8, 24, 8);
      }
      g.fillStyle = '#25595a';
      g.fillRect(-212, y - 168, 424, 18);
      g.fillStyle = '#c79a4a';
      g.fillRect(-212, y - 169, 424, 2.4);
      g.fillRect(-212, y - 151, 424, 2.4);
      for (let x = -200; x <= 200; x += 25) {
        caEll(g, x, y - 159, 8, 5, '#a8432f');
        caEll(g, x, y - 159, 3.6, 2.6, '#e0b868');
      }
    }
    g.strokeStyle = lit ? 'rgba(130,40,12,.9)' : '#b23c2c';
    g.lineWidth = 3;
    for (const s of [-1, 1])
      for (const q of [4, 14, 26]) {
        g.beginPath();
        g.moveTo(s * 84, y - q);
        g.lineTo(s * 206, y - q);
        g.stroke();
      }
    caRP = CA_ROOF.gold;
    if (!lit) {
      caRoof(g, y - 162, 560, 62, 300, 30, 0);
      g.fillStyle = '#5a211b';
      g.fillRect(-140, y - 262, 280, 44);
      g.fillStyle = '#25595a';
      g.fillRect(-144, y - 264, 288, 12);
      caRoof(g, y - 256, 420, 118, 190, 32);
      g.fillStyle = '#2a1512';
      g.fillRect(-52, y - 250, 104, 30);
      g.strokeStyle = '#d6ab58';
      g.lineWidth = 2.4;
      g.strokeRect(-52, y - 250, 104, 30);
    }
    g.fillStyle = lit ? '#ffd27a' : '#b99a5a';
    g.font = '23px "Kaiti SC","STKaiti","KaiTi",serif';
    g.textAlign = 'center';
    g.fillText('沉香亭', 0, y - 227);
    caRP = CA_ROOF.teal;
    for (let i = 0; i <= 8; i++) {
      const t = i / 4 - 1;
      caLantern(g, lit, t * 236, y - 134 - 10 * Math.abs(t) ** 3, 12, i % 2 ? 'coral' : 'gold');
    }
    for (const s of [-1, 1]) caString(g, lit, s * 268, y - 158, 4, 10, ['gold', 'red']);
    ['red', 'violet', 'coral', 'ivory'].forEach((k, i) => {
      const x = [-285, -165, 165, 285][i];
      for (const [a, b, r] of [
        [-34, -34, 24],
        [34, -36, 24],
        [0, -56, 28],
        [-14, -10, 25],
        [26, -6, 22],
      ])
        caPeony(g, lit, x + a, b, r, k);
    });
  });

const caMedal = () =>
  caArt(1160, 830, 580, 415, (g, lit) => {
    if (lit) return;
    g.scale(1, 0.715);
    const ring = (r, w, c, a) => {
      g.globalAlpha = a;
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    };
    g.globalAlpha = 0.85;
    caEll(g, 0, 0, 570, 570, caRad(g, 0, 0, 570, ['#d8c6a4', '#c4b08c', '#ab977a']));
    for (const r of [566, 520, 400, 300]) {
      ring(r, 7, '#6e5432', 0.6);
      ring(r - 3, 2.5, '#fff0c2', 0.75);
    }
    const sp = (x, y, r, a, d) => {
      for (const [o, c, l] of [
        [2, '#6e5432', 6],
        [0, '#fbe2a4', 3],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = l;
        g.beginPath();
        for (let j = 0; j <= 40; j++) {
          const t = j / 40,
            b = a + d * t * 9.5,
            q = r * (1 - t * 0.9);
          g[j ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q + o, y + Math.sin(b) * q + o);
        }
        g.stroke();
      }
    };
    g.globalAlpha = 0.62;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      sp(Math.cos(a) * 460, Math.sin(a) * 460, 42, a, 1);
      sp(Math.cos(a + 0.157) * 478, Math.sin(a + 0.157) * 478, 24, a + 2, -1);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.save();
      g.rotate(a);
      for (const [o, c, l] of [
        [2, '#6e5432', 6],
        [0, '#fbe2a4', 2.6],
      ] as [number, string, number][]) {
        g.strokeStyle = c;
        g.lineWidth = l;
        g.beginPath();
        g.moveTo(306 + o, 0);
        g.bezierCurveTo(320 + o, 66, 374, 58, 392 + o, o);
        g.bezierCurveTo(374, -58, 320 + o, -66, 306 + o, 0);
        g.moveTo(322 + o, 0);
        g.lineTo(374 + o, 0);
        g.stroke();
      }
      g.restore();
    }
  });

// ---------- 坊门柱、桥、宫墙 ----------
const caPost = () =>
  caArt(60, 110, 30, 100, (g, lit) => {
    if (!lit) {
      g.fillStyle = '#7d7b76';
      g.fillRect(-13, -9, 26, 12);
      g.fillStyle = caLin(g, -8, 0, 8, 0, ['#4d1512', '#c0402c', '#e87450', '#8a2820', '#431110']);
      g.fillRect(-8, -66, 16, 58);
      g.fillStyle = '#c79a4a';
      g.fillRect(-9, -58, 18, 3);
      g.fillRect(-9, -16, 18, 3);
      g.fillStyle = '#25595a';
      g.fillRect(-12, -72, 24, 8);
      g.fillStyle = '#34897c';
      g.beginPath();
      g.moveTo(-24, -72);
      g.quadraticCurveTo(-10, -78, -6, -90);
      g.lineTo(6, -90);
      g.quadraticCurveTo(10, -78, 24, -72);
      g.closePath();
      g.fill();
      g.strokeStyle = '#12403c';
      g.lineWidth = 1.5;
      g.stroke();
    }
    caLantern(g, lit, 0, -40, 11, 'gold');
  });
// 横跨水渠的石桥：桥面东西向，栏杆在南北两边。h 是桥面南北半宽
const caBridge = (h: number) =>
  caArt(150, h * 2 + 50, 75, h + 32, (g, lit) => {
    if (lit) return;
    g.fillStyle = 'rgba(14,16,30,.55)';
    g.fillRect(-48, h, 96, 12);
    g.fillStyle = caLin(g, -66, 0, 66, 0, ['#98948a', '#c9c4b4', '#ded8c6', '#c9c4b4', '#98948a']);
    g.fillRect(-66, -h, 132, h * 2);
    // 错缝的石板
    g.fillStyle = 'rgba(60,54,58,.42)';
    for (let y = -h, r = 0; y < h; y += 20, r++) {
      g.fillRect(-66, y, 132, 1.6);
      for (let x = -66 + (r % 2 ? 22 : 44); x < 66; x += 44) g.fillRect(x, y, 1.6, 20);
    }
    for (const y of [-h, h]) {
      g.fillStyle = '#77736c';
      g.fillRect(-68, y - 5, 136, 9);
      g.fillStyle = '#b9b4a5';
      g.fillRect(-68, y - 17, 136, 12);
      g.fillStyle = '#ece6d5';
      g.fillRect(-68, y - 21, 136, 5);
      g.fillStyle = '#7d7a72';
      for (let x = -58; x < 56; x += 23) g.fillRect(x, y - 14, 16, 6);
      for (const x of [-66, -22, 22, 66]) {
        g.fillStyle = '#efe9d9';
        g.fillRect(x - 5, y - 26, 10, 29);
        g.fillStyle = '#a29d90';
        g.fillRect(x + 2, y - 26, 3, 29);
        caEll(g, x, y - 28, 6, 5, '#f7f1e2');
      }
    }
  });
// 瓦顶一段，左右能接上：坊墙横着的一段、宫墙的墙头都用它
const caCap = (tint: string) =>
  caArt(120, 20, 0, 0, (g, lit) => {
    if (lit) return;
    const c = CA_ROOF[tint];
    g.fillStyle = caLin(g, 0, 0, 0, 20, [c[2], c[0], c[1], c[2]]);
    g.fillRect(0, 0, 120, 20);
    g.fillStyle = c[3];
    for (let x = 0; x < 120; x += 10) g.fillRect(x, 0, 2.6, 20);
    g.fillStyle = c[4];
    g.globalAlpha = 0.45;
    for (let x = 0; x < 120; x += 10) g.fillRect(x + 5, 0, 1.4, 20);
    g.globalAlpha = 1;
    g.fillStyle = c[5];
    g.fillRect(0, 7, 120, 4);
    g.fillStyle = c[6];
    g.fillRect(0, 7, 120, 1.4);
    for (let x = 5; x < 120; x += 10) caEll(g, x, 18, 2.6, 2.4, c[5]);
  });
// 竖着的一段，上下能接上
const caCapV = (tint: string) =>
  caArt(24, 120, 0, 0, (g, lit) => {
    if (lit) return;
    const c = CA_ROOF[tint];
    g.fillStyle = caLin(g, 0, 0, 24, 0, [c[2], c[1], c[0], c[1], c[0]]);
    g.fillRect(0, 0, 24, 120);
    g.fillStyle = c[3];
    for (let y = 0; y < 120; y += 10) g.fillRect(0, y, 24, 2.4);
    g.fillStyle = c[5];
    g.fillRect(9, 0, 6, 120);
    g.fillStyle = c[6];
    g.fillRect(9, 0, 1.6, 120);
  });

// 宫墙一段：红墙黄瓦，挂一盏灯
const caGong = () =>
  caArt(240, 104, 0, 0, (g, lit) => {
    if (!lit) {
      g.fillStyle = caLin(g, 0, 18, 0, 104, ['#5e211c', '#8f3a2c', '#7c3026', '#5a221d']);
      g.fillRect(0, 14, 240, 90);
      g.fillStyle = '#8d8a84';
      g.fillRect(0, 92, 240, 12);
      g.fillStyle = '#b5b1a6';
      g.fillRect(0, 92, 240, 2);
      const c = caCap('gold').fn;
      c(g, 0);
      g.save();
      g.translate(120, 0);
      c(g, 0);
      g.restore();
    }
    caString(g, lit, 120, 38, 2, 9, ['gold', 'coral']);
  });
const caGongV = () =>
  caArt(34, 120, 0, 0, (g, lit) => {
    if (lit) return;
    g.save();
    g.scale(34 / 24, 1);
    caCapV('gold').fn(g, 0);
    g.restore();
  });
// 外郭城墙一段：夯土包砖，上面一排垛口
const caCityArt = () =>
  caArt(144, 96, 0, 0, (g, lit) => {
    if (lit) return;
    g.fillStyle = caLin(g, 0, 16, 0, 96, ['#8d7a6b', '#7a685d', '#574a4a']);
    g.fillRect(0, 16, 144, 80);
    g.strokeStyle = 'rgba(38,28,34,.4)';
    g.lineWidth = 1;
    g.beginPath();
    for (let r = 0; r < 8; r++) {
      const y = 18 + r * 10;
      g.moveTo(0, y);
      g.lineTo(144, y);
      for (let x = (r % 2) * 12; x < 144; x += 24) {
        g.moveTo(x, y);
        g.lineTo(x, y + 10);
      }
    }
    g.stroke();
    for (let x = 0; x < 144; x += 36) {
      g.fillStyle = '#8d7a6b';
      g.fillRect(x + 6, 0, 24, 18);
      g.fillStyle = '#b09a86';
      g.fillRect(x + 6, 0, 24, 4);
    }
    g.fillStyle = '#b09a86';
    g.fillRect(0, 16, 144, 3);
  });

// ---------- 地面的花纹，四方连续 ----------
// 青石板：一块一块深浅不一，缝里暗，上沿亮
const caStone = () =>
  caArt(600, 600, 0, 0, (g, lit) => {
    if (lit) return;
    const R = caRng(11),
      rh = 40;
    g.fillStyle = '#3c3b4c';
    g.fillRect(0, 0, 600, 600);
    for (let r = 0; r < 15; r++) {
      const off = R() * 90;
      for (let x = -off; x < 600;) {
        const w = 58 + R() * 52,
          v = R(),
          c = `hsl(${238 + v * 22} ${10 + R() * 5}% ${31.5 + (R() - 0.5) * 5}%)`;
        // 右边出界的一块从左边补上，接缝处看不出来
        for (const o of x + w > 600 ? [0, -600] : [0]) {
          if (x < 0 || o) g.save();
          g.fillStyle = c;
          g.fillRect(
            Math.max(0, x + o) + 0.8,
            r * rh + 0.8,
            Math.min(600, x + o + w) - Math.max(0, x + o) - 1.6,
            rh - 1.6,
          );
          g.fillStyle = 'rgba(226,222,255,.07)';
          g.fillRect(Math.max(0, x + o) + 0.8, r * rh + 0.8, Math.min(600, x + o + w) - Math.max(0, x + o) - 1.6, 2);
          if (x < 0 || o) g.restore();
        }
        x += w;
        if (x > 600) break;
      }
    }
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(20,18,34,.13)' : 'rgba(230,220,250,.06)';
      g.fillRect(R() * 598, R() * 598, 1 + R() * 2.4, 1 + R() * 1.4);
    }
  });
// 莲花纹方砖：朱雀大街
const caTile = () =>
  caArt(96, 96, 0, 0, (g, lit) => {
    if (lit) return;
    g.fillStyle = '#5b5058';
    g.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = i * 48 + 24,
          y = j * 48 + 24,
          odd = (i + j) % 2;
        g.fillStyle = odd ? '#7d7074' : '#776a70';
        g.fillRect(x - 23, y - 23, 46, 46);
        g.fillStyle = 'rgba(255,240,220,.1)';
        g.fillRect(x - 23, y - 23, 46, 1.6);
        if (!odd) continue;
        g.save();
        g.translate(x, y);
        g.strokeStyle = 'rgba(52,38,48,.42)';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(0, 0, 4, 0, TAU);
        g.moveTo(18, 0);
        g.arc(0, 0, 18, 0, TAU);
        for (let n = 0; n < 8; n++) {
          const a = (n / 8) * TAU,
            p = (r: number, b: number) => [Math.cos(a + b) * r, Math.sin(a + b) * r] as [number, number];
          g.moveTo(...p(5, 0));
          g.quadraticCurveTo(...p(11, -0.5), ...p(16, 0));
          g.quadraticCurveTo(...p(11, 0.5), ...p(5, 0));
        }
        g.stroke();
        g.restore();
      }
  });
// 园子里的草地
const caGrass = () =>
  caArt(400, 400, 0, 0, (g, lit) => {
    if (lit) return;
    const R = caRng(23);
    g.fillStyle = '#43604c';
    g.fillRect(0, 0, 400, 400);
    g.lineWidth = 1.5;
    for (let i = 0; i < 520; i++) {
      const x = 8 + R() * 384,
        y = 10 + R() * 380,
        h = 4 + R() * 5;
      g.strokeStyle = R() < 0.5 ? 'rgba(112,152,104,.42)' : 'rgba(28,52,44,.4)';
      g.beginPath();
      g.moveTo(x - 3, y - h);
      g.lineTo(x, y);
      g.lineTo(x + 3, y - h * 0.8);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) caEll(g, 8 + R() * 384, 8 + R() * 384, 2, 1.6, R() < 0.5 ? '#c89aa6' : '#c9b878');
  });

// ---------- 登记 ----------
// 屋舍按宽窄分三档，每档几种样子；k 是画多大
export const CA_HW = [120, 170, 232],
  CA_HK = 0.5;
export const caHouseName = (w: number, floors: number, v: number): string => {
  let i = 0;
  while (i < 2 && w > (CA_HW[i] + CA_HW[i + 1]) / 2) i++;
  return `house-${i}-${floors}-${v}`;
};
CA_HW.forEach((w, i) => {
  for (const f of [1, 2])
    for (let v = 0; v < 3; v++)
      caAdd(
        `house-${i}-${f}-${v}`,
        () => caHouse((w + 8) / CA_HK - 84, f, 7 + i * 11 + v * 5 + f, 0, v === 2 ? 'slate' : 'teal'),
        CA_HK,
      );
});
for (const i of [0, 1, 2, 3]) caAdd('stall-' + i, () => caStall(40 + i), 0.46);
caAdd('大雁塔', caPagoda, 0.42);
caAdd('沉香亭', caPavi, 0.38);
caAdd('朱雀门', () => caHouse(520, 3, 77, 1, 'gold', '朱雀门'), 0.62);
caAdd('hall-0', () => caHouse(430, 2, 31, 1, 'gold'), 0.6);
caAdd('hall-1', () => caHouse(330, 1, 37, 1, 'gold'), 0.6);
caAdd('post', caPost, 0.72);
caAdd('gong', caGong, 1);
caAdd('gongv', caGongV, 1);
caAdd('city', caCityArt, 1, 0);
// 下面这些画在地面层，跟着夜色变暗，自己不压暗
caAdd('bridge-75', () => caBridge(75), 1, 0);
caAdd('bridge-90', () => caBridge(90), 1, 0);
caAdd('medal', caMedal, 0.42, 0);
for (const t of ['teal', 'gold']) {
  caAdd('cap-' + t, () => caCap(t), 1, 0);
  caAdd('capv-' + t, () => caCapV(t), 1, 0);
}
caAdd('stone', caStone, 1, 0);
caAdd('tile', caTile, 1, 0);
caAdd('grass', caGrass, 1, 0);
