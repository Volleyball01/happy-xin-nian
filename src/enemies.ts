// 敌人和 Boss 的行动
import { foeRule, foeFrame } from './foes';
import { W, H, mode, P, E, setE, EB, HZ, T, grid } from './state';
import { R, TAU, clamp } from './util';
import { MOVE, LATE } from './data-world';
import { omenHit, omenSp } from './omen';
import { lotHit, lotSp } from './lot';
import { sfx } from './audio';
import { wpick } from './save';
import { u, bf, size, key } from './stats';
import { add, edge } from './spawn';
import { ouch, KB_BUILD, KB_GAP, KB_STAND_T } from './combat';
import { endDmDmg } from './endless';
import { MOOD } from './night';
import { iceOn, iceFoe } from './ice';
import { godFoe } from './gods';
import { nianAct } from './nianfight';
import { mapEnemies, mapSteer } from './map';
import { poorAI } from './poor4';

export function shoot(x, y, a, v, d, r = 7) {
  EB.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, d: endDmDmg(d), t: 0 });
}
export function bossAI(b, dt, dx, dy, m) {
  if (b.k === 'poor4') return poorAI(b, dt, dx, dy, m);
  const rage = b.hp < b.mhp * 0.5,
    D = P.df.dmg,
    sc = b.scare > 0 ? MOOD.scareSp : 1;
  b.cd -= dt;
  if (b.st === 'aim') {
    if (b.cd <= 0) {
      b.st = 'rush';
      b.cd = 0.75;
      sfx('dash');
    }
    return;
  }
  if (b.st === 'rush') {
    b.x += Math.cos(b.a) * 620 * sc * dt;
    b.y += Math.sin(b.a) * 620 * sc * dt;
    if (b.cd <= 0) {
      b.st = 'walk';
      b.cd = rage ? 1.1 : 1.8;
    }
    return;
  }
  if (b.st === 'spin') {
    b.sa += dt * 3.1;
    if ((b.sc -= dt) <= 0) {
      b.sc = 0.09;
      for (let i = 0; i < 3; i++) shoot(b.x, b.y, b.sa + (i * TAU) / 3, 165, 15 * D, 9);
    }
    if (b.cd <= 0) {
      b.st = 'walk';
      b.cd = 1.4;
    }
    return;
  }
  const s = b.sp * (rage ? 1.35 : 1) * (b.slow > 0 ? 0.6 : 1) * sc * (P.fast || 1);
  b.x += (dx / m) * s * dt;
  b.y += (dy / m) * s * dt;
  if (b.cd <= 0) {
    b.cd = rage ? 1.7 : 2.5;
    const k = wpick(MOVE[b.k]);
    if (k === 'rush') {
      b.st = 'aim';
      b.a = Math.atan2(dy, dx);
      b.cd = 0.8;
    }
    if (k === 'ring') {
      const n = (b.k === 'xi' ? 10 : 16) + (rage ? 6 : 0),
        o = R(0, 1);
      for (let i = 0; i < n; i++) shoot(b.x, b.y, (i / n) * TAU + o, 150, (b.k === 'xi' ? 9 : 16) * D, 9);
      sfx('roar');
    }
    if (k === 'spiral') {
      b.st = 'spin';
      b.cd = 2.4;
      b.sa = 0;
      b.sc = 0;
    }
    if (k === 'stomp')
      for (let i = 0; i < (rage ? 7 : 4); i++)
        HZ.push({
          x: P.x + (i ? R(-190, 190) : 0),
          y: P.y + (i ? R(-190, 190) : 0),
          r: 68,
          t: -i * 0.12,
          l: 1,
          d: endDmDmg(b.k === 'king' ? 18 : 24),
          hand: b.k === 'king', // 祟的跺脚是白手从地里拍下来
        });
    if (k === 'bats') for (let i = 0; i < (b.k === 'xi' ? 6 : 9); i++) add('bat', b.x + R(-70, 70), b.y + R(-70, 70));
    if (k === 'stones') for (let i = 0; i < 4; i++) add('stone', b.x + R(-90, 90), b.y + R(-90, 90));
  }
}
const lateSp = () =>
  P.won || T < LATE.from ? 1 : 1 + LATE.sp * clamp((T - LATE.from) / (LATE.full - LATE.from), 0, 1);
export function enemies(dt) {
  const far = Math.hypot(W, H) / 2 + 260,
    mist = bf('mist'),
    cake = bf('cake'),
    wx = (P.wx?.k === 'mid' ? 1.2 : 1) * (P.fast || 1) * godFoe() * lateSp() * Math.max(omenSp(), lotSp()),
    pr = 13 * size(),
    ice = iceOn();
  foeFrame();
  // 规则里会加新怪，先记住这一帧有谁
  for (const e of [...E]) {
    if (e.hp <= 0) continue;
    e.t += dt;
    e.fl -= dt;
    if (e.skw > T - 0.1) continue; // 串在糖葫芦签上，动不了也咬不到人
    const px = P.x - e.x,
      py = P.y - e.y,
      m = Math.hypot(px, py) || 1;
    let dx = px,
      dy = py;
    if (mist) {
      dx = Math.cos(e.id * 2.4 + e.t * 0.4) * m;
      dy = Math.sin(e.id * 2.4 + e.t * 0.4) * m;
    }
    if (P.map && !e.boss && !mist) [dx, dy] = mapSteer(e, dx, dy, m); // 有障碍的地图：绕路
    const fz = e.stun > 0;
    e.stun -= dt;
    e.root -= dt;
    e.slow -= dt;
    if (!e.boss && e.el > 2) {
      if (e.stand > 0) {
        e.stand -= dt;
        e.wkx = e.wky = 0;
        if (e.stand <= 0) {
          e.stand = 0;
          e.kbc = 0;
        }
      } else if (T - e.kbh <= KB_GAP) {
        e.kbc += dt;
        if (e.kbc >= KB_BUILD) {
          e.stand = KB_STAND_T[Math.min(5, Math.max(0, u('kb') | 0))];
          e.kbc = 0;
          e.kbh = -1e9;
          e.wkx = e.wky = 0;
        }
      } else e.kbc = 0;
    }
    if (e.boss) {
      if (e.scare > 0) e.scare -= dt;
      if (!(e.fin && nianAct(e, dt, dx, dy, m)) && !fz) bossAI(e, dt, dx, dy, m);
    } else {
      let s = e.sp * wx * (e.slow > 0 ? 0.5 : 1) * (cake && m < 230 ? 0.25 : 1);
      if (fz || e.root > 0) s = 0;
      if (e.vx != null) {
        if (s) {
          const ff = (P.fast || 1) * (e.slow > 0 ? 0.5 : 1);
          e.x += e.vx * dt * ff;
          e.y += e.vy * dt * ff;
        } else {
          e.x += e.kx * dt;
          e.y += e.ky * dt;
        }
        if (e.t > 16) e.vx = null;
      } else {
        if (e.k === 'ghost' && !fz && !mist) {
          e.cd -= dt;
          if (m < 230) s = e.el > 2 ? 0 : m < 170 ? -s * 0.7 : 0;
          if (e.cd <= 0 && m < 420) {
            e.cd = 3;
            const a = Math.atan2(dy, dx),
              n = e.el > 2 ? 7 : 1;
            for (let i = 0; i < n; i++) shoot(e.x, e.y, a + (i - (n - 1) / 2) * 0.22, 150, (9 + T / 80) * P.df.dmg);
          }
        }
        if (e.k === 'bomber' && !fz) {
          if (e.fuse) {
            e.fuse -= dt;
            s = 0;
            if (e.fuse <= 0) {
              e.hp = 0;
              HZ.push({ x: e.x, y: e.y, r: 66, t: 0, l: 0.01, d: endDmDmg(22) });
            }
          } else if (m < 52 && !mist) {
            e.fuse = 0.75;
            HZ.push({ x: e.x, y: e.y, r: 66, t: 0, l: 0.75, d: 0 });
          }
        }
        if (e.k === 'bat' && s) e.x += Math.sin(e.t * 5) * 22 * dt;
        const rule = foeRule(e.k);
        if (rule?.act && !fz && !(e.root > 0)) rule.act(e, dt, m);
        let sx = (dx / m) * s,
          sy = (dy / m) * s;
        if (rule?.move) [sx, sy] = rule.move(e, dt, dx / m, dy / m, m, s);
        if (ice && !(e.el > 2) && !(e.root > 0)) [sx, sy] = iceFoe(e, sx, sy, dt);
        e.x += (sx + e.kx + e.wkx) * dt;
        e.y += (sy + e.ky + e.wky) * dt;
      }
      const f = Math.exp(-7 * dt);
      e.kx *= f;
      e.ky *= f;
      e.wkx *= f;
      e.wky *= f;
      const c = grid.get(key(e.x, e.y));
      if (c)
        for (let i = 0, n = 0; i < c.length && n < 5; i++) {
          const o = c[i];
          if (o === e) continue;
          n++;
          const ax = e.x - o.x,
            ay = e.y - o.y,
            q = ax * ax + ay * ay,
            rr = (e.r + o.r) * 0.85;
          if (q < rr * rr && q > 0.01) {
            const l = Math.sqrt(q),
              p = (((rr - l) * 6 * dt) / l) * (e.el > 2 ? 0.1 : 1);
            e.x += ax * p;
            e.y += ay * p;
          }
        }
      if (m > far && e.nap) {
        if (m > far * 1.7) e.hp = 0;
        continue;
      }
      if (m > far) {
        if (e.vx != null && e.t > 5) {
          e.hp = 0;
          continue;
        }
        if (e.vx == null) [e.x, e.y] = edge();
      }
    }
    if (
      e.dmg &&
      m < e.r + pr &&
      e.hp > 0 &&
      !(e.flee > 0) &&
      !e.jx &&
      !mist &&
      !fz &&
      !(P.ch === 'stilts' && !(e.el > 2) && (e.k === 'nian' || e.k === 'bat'))
    )
      ouch(e.dmg * (P.wx?.k === 'mid' ? 1.2 : 1) * Math.max(omenHit(), lotHit()), 0, e.el > 2 ? 'elite:' + e.k : e.k);
    if (mode !== 'play') return;
  }
  if (P.map) mapEnemies(dt);
  setE(E.filter(e => e.hp > 0));
}
