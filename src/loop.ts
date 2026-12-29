// 主循环：拾取、输入读取、翻滚、每帧推进
import { mode, P, E, GEM, setGEM, PT, setPT, TX, setTX, T, setT, joy, grid } from './state';
import { GOLD } from './gfx';
import { sfx } from './audio';
import {
  noteSec,
  need,
  ps,
  sk,
  bf,
  speed,
  size,
  maxChg,
  rollCd,
  key,
  near,
  pickMul,
  xpMul,
  regen,
  ramHit,
} from './stats';
import { director } from './spawn';
import { hurt, push, lvD } from './combat';
import { use } from './items';
import { weapons } from './weapons';
import { bullets, allies } from './projectiles';
import { enemies } from './enemies';
import { nianFight } from './nianfight';
import { w2Step } from './weapons2';
import { levelUp } from './upgrades';
import { finaleStart, finaleStep, finaleAfter } from './finale';
import { endRollInv } from './endless';
import { quipTick } from './quips';
import { pcBusy, pcHot, pcStep } from './papercut';
import { cpAsk, cpEvent, cpStep } from './couplet';
import { leftStep } from './leftover';
import { doorStep, festClear } from './door';
import { fuTurn, fuStep, fuTake } from './fu';
import { yrStep } from './yuanri';
import { zdHot, zdMoney, zdStep } from './zodiac';
import { lfOn, lfStep } from './lantern';
import { godStep } from './gods';
import { iceOn, iceMove } from './ice';
import { roleStep, rollSec, rollV } from './roles';
import { lootStep } from './loot';
import { mapStep } from './map';
import { suiCoin, suiStep } from './shansui';
import { lpStep } from './lionpet';
import { teachStep } from './teach';

export function pickups(dt) {
  const pr = 84 * pickMul() * size(),
    xm = xpMul() * (P.wx?.k === 'mid' ? 2 : 1);
  for (const q of GEM) {
    if (q.got) continue; // 已经进了穷神口袋的
    if (lootStep(q, dt)) continue;
    const dx = P.x - q.x,
      dy = P.y - q.y,
      m = Math.hypot(dx, dy) || 1;
    if (m < (q.k === 'coin' ? pr : Math.max(60, pr * 0.7))) q.fly = q.fly || 120;
    if (q.fly) {
      q.fly += 900 * dt;
      q.x += (dx / m) * Math.min(m, q.fly * dt);
      q.y += (dy / m) * Math.min(m, q.fly * dt);
    }
    if (m < 22) {
      q.got = true;
      if (q.k === 'coin') {
        if (!P.noLv) P.xp += q.v * xm;
        P.money += (q.v * 0.055 + (q.m || 0)) * (1 + 0.1 * (P.mu.coin || 0)) * zdMoney();
        if (!q.cp) cpEvent('coin');
        suiCoin();
        sfx('coin');
        while (P.xp >= P.need) {
          P.xp -= P.need;
          P.lv++;
          P.need = need(P.lv);
          P.pend++;
        }
      } else if (q.k === 'couplet') {
        P.q.push(cpAsk);
        sfx('paper');
      } else if (q.k === 'fu') fuTake(q);
      else use(q.k);
    }
  }
  setGEM(GEM.filter(q => !q.got));
}

export const K: Record<string, boolean> = {};
export function input() {
  let x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0),
    y = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
  if (joy) {
    const m = Math.hypot(joy.dx, joy.dy);
    if (m > 8) {
      x = joy.dx / m;
      y = joy.dy / m;
    }
  }
  const m = Math.hypot(x, y);
  return m ? fuTurn(x / m, y / m) : [0, 0]; // 倒福时画面倒着，方向按玩家看到的来
}
export function dash() {
  if (mode === 'play' && !pcBusy() && !lfOn()) {
    if (P.dash > 0) {
      if (P.chg > 0) P.dbuf = 1;
      return;
    }
    if (P.chg <= 0) return;
    P.dbuf = 0;
    if (P.chg === maxChg()) P.dcd = rollCd();
    P.chg--;
    P.dash = rollSec();
    P.rolls++;
    cpEvent('roll');
    P.rh = new Set();
    P.inv = Math.max(P.inv, endRollInv(0.5 + 0.06 * sk('rollcd')));
    sfx('dash');
  }
}
export function step(dt, mv = input()) {
  if (P.labSlow) dt *= 0.5;
  if (lfOn()) return lfStep(dt, mv); // 元宵大巡游
  // 打赢年兽：整个主循环交给跨年演出
  if (P.winT > 0) return finaleStep(dt, mv);
  finaleAfter(dt);
  if (pcBusy()) return pcStep(dt, mv); // 剪窗花时整场定住
  if (P.noLv) P.pend = 0;
  if ((P.q.length || P.pend > 0) && !pcHot() && !zdHot()) {
    if (P.pend > 0) levelUp();
    else P.q.shift()();
    return;
  }
  setT(T + dt);
  quipTick();
  for (const k of ['inv', 'dash', 'shake']) P[k] = Math.max(0, P[k] - dt);
  for (const k in P.bf) P.bf[k] = Math.max(0, P.bf[k] - dt);
  if (P.chg < maxChg()) {
    P.dcd -= dt;
    if (P.dcd <= 0) {
      P.chg++;
      P.dcd = rollCd();
    }
  }
  if (P.dash <= 0 && P.dbuf) {
    P.dbuf = 0;
    if (P.chg > 0) dash();
  }
  const snow = iceOn(),
    v = speed();
  if (P.dash > 0) {
    const q = rollV() * (snow ? 1.4 : 1);
    P.x += P.dx * q * dt;
    P.y += P.dy * q * dt;
    if (PT.length < 240 && rollSec() < 0.3)
      PT.push({ x: P.x, y: P.y + 8, vx: 0, vy: 0, r: 7, c: GOLD, t: 0, l: 0.3, a: 0 });
    P.vx = P.dx * v;
    P.vy = P.dy * v;
    if (sk('ram'))
      near(P.x, P.y, 30 * size(), e => {
        if (P.rh.has(e.id)) return;
        P.rh.add(e.id);
        if (!e.boss) ramHit();
        hurt(e, 45 * sk('ram') * lvD() * size(), 'ram', 0, 0, 1);
        if (e.hp > 0) push(e, 850, sk('ramst') ? 1.5 : 0);
        P.shake = Math.max(P.shake, 0.12);
      });
  } else {
    let [mx, my] = mv;
    if ((mx || my) && bf('wine')) {
      const a = Math.sin(T * 5) * 0.7,
        c = Math.cos(a),
        s = Math.sin(a);
      [mx, my] = [mx * c - my * s, mx * s + my * c];
    }
    if (snow) iceMove(mx, my, v, dt);
    else {
      const f = 1 - Math.exp(-22 * dt);
      P.vx += (mx * v - P.vx) * f;
      P.vy += (my * v - P.vy) * f;
    }
    P.x += P.vx * dt;
    P.y += P.vy * dt;
    if (mv[0] || mv[1]) {
      P.dx = mv[0];
      P.dy = mv[1];
      if (Math.abs(mv[0]) > 0.1) P.face = Math.sign(mv[0]);
      P.walk += dt;
    } else P.walk = 0;
  }
  if (P.map) mapStep(dt); // 有障碍的地图：贴岸滑、落水上岸、流场
  P.hp = Math.min(P.mhp, P.hp + regen() * dt);
  director(dt);
  if (mode !== 'play' || P.winT > 0) return;
  grid.clear();
  for (const e of E)
    if (!e.boss) {
      const k = key(e.x, e.y),
        c = grid.get(k);
      c ? c.push(e) : grid.set(k, [e]);
    }
  P.lan = [];
  weapons(dt, P);
  if (P.clone) weapons(dt, P.clone);
  godStep(dt);
  roleStep(dt); // 舞龙、厨子、小年兽
  allies(dt);
  lpStep(dt);
  teachStep(dt);
  suiStep(dt);
  bullets(dt);
  if (mode !== 'play') return;
  enemies(dt);
  if (mode !== 'play') return;
  nianFight(dt);
  cpStep(dt);
  w2Step(dt);
  doorStep(dt);
  fuStep(dt);
  yrStep(dt);
  zdStep(dt);
  pickups(dt);
  leftStep(dt);
  const pf = Math.pow(0.94, dt * 60);
  for (const p of PT) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= pf;
    p.vy *= pf;
  }
  setPT(PT.filter(p => p.t < p.l));
  for (const t of TX) {
    t.t += dt;
    t.y -= 34 * dt;
  }
  setTX(TX.filter(t => t.t < 0.6));
  if (P.note && (P.note.t += dt) > noteSec(P.note.s)) P.note = null;
  if (P.winT > 0) finaleStart();
}
