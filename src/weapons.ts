// 武器（O 是发射者：主角或分身）
import { P, E, B, BS, FX, ZN, T } from './state';
import { R, pick, TAU } from './util';
import { WP, SKEWER, MONKEY, LANTERN, IRON_AIM } from './data-gear';
import { skewerFire, monkeyFire, fuseStep, netAdd, synLantern, synGong } from './weapons2';
import { sfx } from './audio';
import { u, area, cdr, near, nearest, onScreen } from './stats';
import { hurt } from './combat';
import { mapHush } from './map';

// 雷符和烟花挑目标：每轮第一发打最近的，护住身边；其余在视野里随机
export function aimAt(c, O, i: number) {
  if (i > 0) return pick(c);
  let best = c[0],
    d = 1e18;
  for (const e of c) {
    const q = (e.x - O.x) ** 2 + (e.y - O.y) ** 2;
    if (q < d) {
      d = q;
      best = e;
    }
  }
  return best;
}
export function weapons(dt, O) {
  const mu = u('multi');
  for (const k in P.wp) {
    if (O.only && O.only !== k) continue; // 挂在龙身上的，一节只发一样
    if (P.map && mapHush(k)) continue; // 小区里物业在旁边，火药不响
    const L = P.wp[k] - 1,
      w = WP[k],
      ev = P.evo[k],
      D = (d => d * O.m)(1);
    if (k === 'cracker' && ev === 2 && !O.only) fuseStep(dt, O);
    if (k === 'lantern') {
      const pos = [];
      const rings = ev
          ? [
              [6 + mu, 100, 1],
              [6 + mu, 165, -1],
            ]
          : [[w.num[L] + mu, w.r[L], 1]],
        d = (ev ? LANTERN.evoDmg : w.dmg[L]) * D;
      for (const [n, r, s] of rings)
        for (let i = 0; i < n; i++) {
          const a = T * 2.5 * s + (i / n) * TAU,
            x = O.x + Math.cos(a) * r * area(),
            y = O.y + Math.sin(a) * r * area();
          P.lan.push([x, y]);
          pos.push([x, y]);
          near(x, y, LANTERN.hitR, e => {
            if (T - e.lh > 0.32 * cdr()) {
              e.lh = T;
              const q = Math.atan2(e.y - O.y, e.x - O.x);
              hurt(e, d, k, Math.cos(q) * 110, Math.sin(q) * 110);
            }
          });
        }
      synLantern(dt, O, pos, d);
      continue;
    }
    O.cd[k] = (O.cd[k] ?? 0.4) - dt;
    if (O.cd[k] > 0) continue;
    let cd = 1;
    if (k === 'cracker') {
      const e = nearest(O.x, O.y);
      if (!e) {
        O.cd[k] = 0.1;
        continue;
      }
      const full = ev === 1,
        n = (full ? 2 : w.num[L]) + mu,
        a = Math.atan2(e.y - O.y, e.x - O.x);
      cd = full ? 0.13 : 0.85;
      for (let i = 0; i < n; i++) {
        const q = a + (full ? R(-0.16, 0.16) : (i - (n - 1) / 2) * 0.16);
        B.push({
          k,
          x: O.x,
          y: O.y - 4,
          vx: Math.cos(q) * 460,
          vy: Math.sin(q) * 460,
          r: 9,
          d: (full ? 30 : w.dmg[L]) * D,
          pc: full ? 4 : w.pc[L],
          t: 0,
          l: 1.2,
          rot: q + Math.PI / 2,
          hit: new Set(),
        });
      }
      sfx('shot');
    }
    if (k === 'gong') {
      cd = ev ? 1.7 : w.cd[L];
      const r = (ev ? 185 : w.r[L]) * area();
      for (let i = 0; i < (ev ? 3 : 1); i++)
        FX.push({
          k: 'gong',
          o: O,
          r: r * (1 + i * 0.18),
          t: -i * 0.2,
          l: 0.45,
          d: (ev ? 46 : w.dmg[L]) * D,
          hit: new Set(),
        });
      synGong(O, (ev ? 46 : w.dmg[L]) * D);
    }
    if (k === 'thunder') {
      cd = 1.55;
      const c = E.filter(onScreen),
        n = (ev ? 10 : w.num[L]) + mu;
      if (!c.length) {
        O.cd[k] = 0.2;
        continue;
      }
      const pts = [];
      for (let i = 0; i < n; i++) {
        const e = aimAt(c, O, i),
          r = (ev ? 62 : 34) * area();
        pts.push([e.x, e.y]);
        FX.push({ k: 'zap', x: e.x, y: e.y, r, t: 0, l: 0.28, s: Array.from({ length: 7 }, () => R(-14, 14)) });
        near(e.x, e.y, r, o => hurt(o, (ev ? 60 : w.dmg[L]) * D, k));
      }
      netAdd(pts, (ev ? 60 : w.dmg[L]) * D);
      sfx('zap');
    }
    if (k === 'scissors') {
      cd = 1.35;
      const e = nearest(O.x, O.y),
        a0 = e ? Math.atan2(e.y - O.y, e.x - O.x) : Math.atan2(P.dy, P.dx),
        n = (ev ? 4 : w.num[L]) + mu;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU;
        B.push({
          k,
          o: O,
          x: O.x,
          y: O.y,
          vx: Math.cos(a) * 430,
          vy: Math.sin(a) * 430,
          r: (ev ? 36 : 20) * area(),
          d: (ev ? 150 : w.dmg[L]) * D,
          pc: 1e9,
          t: 0,
          l: 3,
          rot: 0,
          sc: 0,
          hit: new Set(),
          z: (ev ? 1.5 : 1.15) * area(), // 龙凤剪画得和判定一样大，再大就挡视野
          big: !!ev,
        });
      }
    }
    if (k === 'skewer') {
      cd = ev ? SKEWER.cd : SKEWER.cd0;
      if (!nearest(O.x, O.y) && !BS.length) {
        O.cd[k] = 0.15;
        continue;
      }
      skewerFire(O, L, ev);
    }
    if (k === 'firework' && ev === 2) {
      cd = MONKEY.cd;
      if (!monkeyFire(O)) {
        O.cd[k] = 0.2;
        continue;
      }
    }
    if (k === 'firework' && ev !== 2) {
      cd = 2.3;
      const c = E.filter(onScreen),
        n = (ev ? 4 : w.num[L]) + mu;
      if (!c.length) {
        O.cd[k] = 0.2;
        continue;
      }
      for (let i = 0; i < n; i++) {
        const e = aimAt(c, O, i);
        B.push({
          k,
          x: O.x,
          y: O.y,
          sx: O.x,
          sy: O.y,
          tx: e.x,
          ty: e.y,
          r: 0,
          t: -i * 0.12,
          l: 0.55,
          d: (ev ? 90 : w.dmg[L]) * D,
          br: (ev ? 96 : w.r[L]) * area(),
          ev,
          rot: 0,
        });
      }
    }
    if (k === 'ironI') {
      cd = 0.95;
      const n = ev ? 14 : w.num[L],
        t = nearest(O.x, O.y, IRON_AIM),
        a = t ? Math.atan2(t.y - O.y, t.x - O.x) : Math.atan2(P.dy, P.dx);
      for (let s = 0; s < (ev ? 2 : 1); s++)
        for (let i = 0; i < n; i++) {
          const q = a + s * Math.PI + R(-0.5, 0.5),
            v = R(300, 520);
          B.push({
            k: 'iron',
            x: O.x,
            y: O.y,
            vx: Math.cos(q) * v,
            vy: Math.sin(q) * v,
            r: 9,
            d: (ev ? 64 : w.dmg[L]) * D,
            pc: ev ? 4 : 2,
            t: 0,
            l: (ev ? 0.62 : 0.45) * area(),
            rot: 0,
            z: R(0.8, 1.7),
            hit: new Set(),
          });
        }
      sfx('shot');
    }
    if (k === 'censer') {
      cd = ev ? 0.6 : 0.75;
      ZN.push({
        k: 'smoke',
        x: O.x + R(-14, 14),
        y: O.y + 14,
        r: (ev ? 98 : w.r[L]) * area(),
        t: 0,
        l: ev ? 4 : 3,
        d: (ev ? 48 : w.dmg[L]) * D,
        src: k,
        tk: R(0, 0.3),
        slow: ev,
      });
    }
    O.cd[k] = cd * cdr();
  }
}
