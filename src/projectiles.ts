// 子弹、地面区域、特效和援军
import { P, B, setB, EB, setEB, HZ, setHZ, FX, setFX, ZN, setZN, AL, setAL, T } from './state';
import { R, clamp, TAU } from './util';
import { GOLD } from './gfx';
import { sfx } from './audio';
import { syn, bf, area, size, spark, near, nearest } from './stats';
import { hurt, ouch, push, boom, zap, lvD } from './combat';

export function bullets(dt) {
  for (const b of B) {
    b.t += dt;
    if (b.k === 'firework') {
      const q = clamp(b.t / b.l, 0, 1),
        ox = b.x,
        oy = b.y;
      b.x = b.sx + (b.tx - b.sx) * q;
      b.y = b.sy + (b.ty - b.sy) * q - Math.sin(q * Math.PI) * 110;
      b.rot = Math.atan2(b.y - oy, b.x - ox) + Math.PI / 2;
      if (q >= 1) {
        b.dead = true;
        boom(b.tx, b.ty, b.br, b.d, 'firework', !b.small);
        if (!b.small && syn(1) && ZN.length < 60)
          ZN.push({ k: 'fire', x: b.tx, y: b.ty, r: b.br * 0.75, t: 0, l: 3, d: b.d * 0.22, src: 'firework', tk: 0 });
        if (b.ev)
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + R(0, 1);
            B.push({
              k: 'firework',
              small: 1,
              x: b.tx,
              y: b.ty,
              sx: b.tx,
              sy: b.ty,
              tx: b.tx + Math.cos(a) * 105,
              ty: b.ty + Math.sin(a) * 105,
              t: 0,
              l: 0.4,
              d: b.d * 0.38,
              br: 48 * area(),
              rot: 0,
            });
          }
      }
      continue;
    }
    if (b.k === 'scissors') {
      b.rot += dt * 16;
      const O = b.o;
      if (b.t < 0.55) {
        const v = 1 - b.t / 0.55;
        b.x += b.vx * (0.35 + v) * dt;
        b.y += b.vy * (0.35 + v) * dt;
      } else {
        if (!b.back) {
          b.back = true;
          b.hit.clear();
        }
        const dx = O.x - b.x,
          dy = O.y - b.y,
          m = Math.hypot(dx, dy) || 1;
        b.x += (dx / m) * 560 * dt;
        b.y += (dy / m) * 560 * dt;
        if (m < 20) b.dead = true;
      }
      if (syn(2) && (b.sc += dt) > 0.26) {
        b.sc = 0;
        boom(b.x, b.y, 42 * area(), b.d * 0.35, 'scissors');
      }
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.k === 'iron') {
        const f = Math.pow(0.965, dt * 60);
        b.vx *= f;
        b.vy = b.vy * f + 90 * dt;
      }
    }
    near(b.x, b.y, b.r, e => {
      if (b.dead || b.hit.has(e.id)) return;
      b.hit.add(e.id);
      const f = b.k === 'cracker' || b.k === 'iron' ? 0.2 : 0;
      hurt(e, b.d, b.k === 'iron' ? 'ironI' : b.k, b.vx * f, b.vy * f);
      if (b.k === 'scissors' && e.hp > 0 && syn(4) && Math.random() < 0.3) zap(e, 45, 'thunder');
      if (--b.pc <= 0) b.dead = true;
    });
    if (b.k === 'iron' && syn(3))
      for (const z of ZN)
        if (z.k === 'smoke' && !z.lit && (z.x - b.x) ** 2 + (z.y - b.y) ** 2 < z.r * z.r) {
          z.lit = 1;
          z.t = z.l;
          boom(z.x, z.y, z.r * 1.25, z.d * 3.2, 'censer');
          break;
        }
    if (b.t > b.l) b.dead = true;
  }
  setB(B.filter(b => !b.dead));
  for (const z of ZN) {
    z.t += dt;
    if ((z.tk -= dt) <= 0) {
      z.tk = 0.4;
      near(z.x, z.y, z.r, e => {
        hurt(e, z.d, z.src, 0, 0, 1);
        if (z.slow) e.slow = 0.6;
      });
    }
  }
  setZN(ZN.filter(z => z.t < z.l));
  for (const f of FX) {
    f.t += dt;
    if (f.k === 'gong' && f.t > 0) {
      if (!f.on) {
        f.on = 1;
        sfx('gong');
      }
      const r = (f.now = f.r * Math.min(1, (f.t / f.l) * 1.2));
      near(f.o.x, f.o.y, r, e => {
        if (f.hit.has(e.id)) return;
        f.hit.add(e.id);
        const a = Math.atan2(e.y - f.o.y, e.x - f.o.x);
        hurt(e, f.d, 'gong', Math.cos(a) * 260, Math.sin(a) * 260);
        if (e.hp > 0 && syn(0) && Math.random() < 0.28) zap(e, f.d * 1.6, 'thunder');
      });
    }
  }
  setFX(FX.filter(f => f.t < f.l));
  const gs = FX.filter(f => f.k === 'gong' && f.now),
    sc = B.filter(b => b.k === 'scissors'),
    pr = 11 * size();
  for (const b of EB) {
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.own) {
      near(b.x, b.y, b.r, e => {
        if (b.t < 90) {
          hurt(e, b.d * 4, 'item');
          b.t = 99;
        }
      });
      continue;
    }
    if (
      gs.some(f => (f.o.x - b.x) ** 2 + (f.o.y - b.y) ** 2 < f.now ** 2) ||
      sc.some(s => (s.x - b.x) ** 2 + (s.y - b.y) ** 2 < (s.r + 8) ** 2) ||
      P.lan.some(l => (l[0] - b.x) ** 2 + (l[1] - b.y) ** 2 < 400)
    ) {
      b.t = 99;
      spark(b.x, b.y, 3, ['#ffd75e'], 90);
      continue;
    }
    const m = Math.hypot(b.x - P.x, b.y - P.y);
    if (bf('mirror') && m < 62) {
      const a = Math.atan2(b.y - P.y, b.x - P.x);
      b.own = 1;
      b.t = 0;
      b.vx = Math.cos(a) * 420;
      b.vy = Math.sin(a) * 420;
      continue;
    }
    if (m < b.r + pr) {
      if (P.dash <= 0 && P.inv <= 0) b.t = 99;
      ouch(b.d, 1);
    }
  }
  setEB(EB.filter(b => b.t < 6));
  for (const h of HZ) {
    h.t += dt;
    if (h.t >= h.l && !h.done) {
      h.done = true;
      if (h.d) {
        FX.push({ k: 'boom', x: h.x, y: h.y, r: h.r, t: 0, l: 0.38, c: '#e8762c' });
        sfx('boom');
        spark(h.x, h.y, 12, ['#e8762c', GOLD], 220);
        if (Math.hypot(h.x - P.x, h.y - P.y) < h.r + 8 * size()) ouch(h.d * P.df.dmg);
      }
    }
  }
  setHZ(HZ.filter(h => !h.done));
}
export function allies(dt) {
  if (P.clone) {
    const c = P.clone;
    c.t -= dt;
    const tx = P.x - P.face * 70,
      ty = P.y + 18;
    c.x += (tx - c.x) * Math.min(1, dt * 4);
    c.y += (ty - c.y) * Math.min(1, dt * 4);
    if (c.t <= 0) {
      spark(c.x, c.y, 20, ['#fff', GOLD], 200);
      P.clone = null;
    }
  }
  for (const a of AL) {
    a.t += dt;
    a.cd -= dt;
    if (a.k === 'villager') {
      const tx = P.x + Math.cos(a.a + T * 0.5) * 88,
        ty = P.y + Math.sin(a.a + T * 0.5) * 88;
      a.x += (tx - a.x) * Math.min(1, dt * 8);
      a.y += (ty - a.y) * Math.min(1, dt * 8);
      if (a.cd <= 0) {
        a.cd = 0.9;
        const q = a.a + T * 0.5,
          x = a.x + Math.cos(q) * 65,
          y = a.y + Math.sin(q) * 65;
        boom(x, y, 60, 20 * lvD(), 'item');
        near(x, y, 60, e => push(e, 380));
      }
    } else {
      const e = nearest(a.x, a.y, 360),
        tx = e ? e.x : P.x + 30,
        ty = e ? e.y : P.y + 30,
        m = Math.hypot(tx - a.x, ty - a.y) || 1;
      if (m > 26) {
        a.x += ((tx - a.x) / m) * 230 * dt;
        a.y += ((ty - a.y) / m) * 230 * dt;
      }
      if (e && m < 44 && a.cd <= 0) {
        a.cd = 0.4;
        a.hit = 0.15;
        near(e.x, e.y, 40, o => hurt(o, 34 * lvD(), 'item', (o.x - a.x) * 5, (o.y - a.y) * 5));
      }
      a.hit = Math.max(0, (a.hit || 0) - dt);
    }
  }
  setAL(AL.filter(a => a.t < a.l));
  let q = P;
  for (const s of P.seg) {
    const dx = s.x - q.x,
      dy = s.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m > 23) {
      s.x = q.x + (dx / m) * 23;
      s.y = q.y + (dy / m) * 23;
    }
    q = s;
    near(s.x, s.y, 15, e => {
      if (T - e.dh > 0.4) {
        e.dh = T;
        hurt(e, 20 * (1 + T / 45), 'dragon', (e.x - s.x) * 6, (e.y - s.y) * 6);
      }
    });
  }
}
