// 每帧绘制
import { foeRule, foeGround, foeTop } from './foes';
import { W, H, S, P, E, B, EB, HZ, FX, GEM, PT, TX, BS, ZN, AL, OB, T, mode } from './state';
import { leftDraw } from './leftover';
import { main, calm } from './dom';
import { R, clamp, TAU } from './util';
import { g, setG, GOLD, PAPER, circ, ell, rect, line, arc, put } from './gfx';
import { SP } from './sprites';
import { skinOf } from './sprites-skins';
import { FOOD } from './data-world';
import { bf, size, maxChg, rollCd } from './stats';
import { ground } from './scenery';
import { nightGround, scareDraw, scareShake } from './lights';
import { nianGround, nianTop, nianPose, nianSkinOf } from './nianfight-draw';
import { drawOverlay } from './draw-overlay';
import { finaleWorld } from './finale-draw';
import { quipDraw } from './quips';
import { cpWorld, cpPaper } from './couplet-draw';
import { happenGround, happenTop } from './happen-draw';
import { w2Ground, w2Top } from './weapons2-draw';
import { pcView, pcBusy, pcOnPaper, pcFull } from './papercut';
import { rivalList } from './rival';
import { rivalDraw, rivalGround, rivalTop } from './rival-draw';
import { pcGround, pcTop, pcFullDraw } from './papercut-draw';
import { doorGround, doorItems, doorDraw, sealDraw, sealTop } from './door-draw';
import { fuPaper, fuGround, fuDizzy } from './fu-draw';
import { fuAngle } from './fu';
import { zdGround, zdTop } from './zodiac-draw';
import { parList, parDraw } from './parade';
import { lfOn } from './lantern';
import { lfDraw } from './lantern-draw';
import { heroKey, roleHop, rollSec } from './roles';
import { rigDraw, rigWarm } from './hero-rig';
import { qualNow } from './quality-ui';
import { morphHero } from './morph-draw';
import { lootHigh, lootSpin } from './loot';
import { ironSparks } from './sparks';
import { markTop } from './mark-draw';
import { godGround, godTop } from './gods';
import { g0Top } from './gods-0-draw';
import { yanOn } from './gods-2';
import { iceDraw } from './ice';
import { roleGround, roleTop } from './roles-draw';
import { mapNow } from './map';
import { f1DrawWorld } from './foes-1-draw';
import { wetDraw } from './map-water-draw';
import { shanHop, suiSquash } from './shansui';
import { suiHandWarn, suiSlap } from './shansui-draw';
import { lpList } from './lionpet';
import { lpGround, lpDraw, lpFlat } from './lionpet-draw';

// 龙凤剪这样的大家伙：离主角越近越淡，别盖住自己和身边的妖怪
export const bigAlpha = (d: number) => 0.3 + 0.5 * clamp((d - 60) / 120, 0, 1);
export function draw() {
  if (pcFull()) return pcFullDraw(); // 剪好的窗花正在展开
  setG(main);
  g.setTransform(S, 0, 0, S, 0, 0);
  if (lfOn()) return lfDraw(); // 元宵大巡游是单独的一条街
  let cx = pcView().x - W / 2,
    cy = pcView().y - H / 2;
  // 震屏只在游戏走的时候有；暂停、选升级时它不会衰减，要停住
  if (P.shake && !calm && mode === 'play') {
    cx += R(-6, 6) * P.shake * 2;
    cy += R(-6, 6) * P.shake * 2;
  }
  // 倒福：整个场面绕屏幕中心转过去，界面文字另画，不跟着倒
  const spin = fuAngle();
  if (spin) {
    g.fillStyle = '#1b776f';
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(spin);
    g.translate(-W / 2, -H / 2);
  }
  ground(cx, cy);
  if (P.wx?.k === 'snow') {
    g.globalAlpha = 0.35;
    g.fillStyle = '#e9f2ee';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  nightGround(cx, cy);
  if (P.map) mapNow().glow(cx, cy);
  g.translate(-cx, -cy);
  const vis = (o, m = 60) => o.x > cx - m && o.x < cx + W + m && o.y > cy - m && o.y < cy + H + m;
  for (const z of ZN)
    if (vis(z, 160)) {
      const q = Math.min(1, z.t * 4, (z.l - z.t) * 2);
      g.globalAlpha = 0.42 * q;
      const c = { smoke: '#cfe0c8', poison: '#7ec850', fire: '#f0762c' }[z.k];
      circ(z.x, z.y, z.r, c);
      g.globalAlpha = 0.5 * q;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + z.t * (z.k === 'fire' ? 3 : 0.7);
        circ(
          z.x + Math.cos(a) * z.r * 0.55,
          z.y + Math.sin(a) * z.r * 0.55,
          z.r * 0.3,
          z.k === 'fire' ? '#ffd75e' : z.k === 'poison' ? '#4f9a34' : '#eef5ea',
        );
      }
      g.globalAlpha = 1;
    }
  for (const o of OB) {
    if (o.k === 'cai') {
      g.globalAlpha = 0.25;
      circ(o.x, o.y, 95, o.on ? '#ffe08a' : '#fff');
      g.globalAlpha = 1;
      arc('#fff', 3, o.x, o.y, 95, 0, TAU);
      if (o.p) arc(GOLD, 9, o.x, o.y, 95, -Math.PI / 2, -Math.PI / 2 + (o.p / 8) * TAU);
      line('#8a4b2a', 7, o.x, o.y, o.x, o.y - 112);
      line('#b5733f', 3, o.x - 1, o.y, o.x - 1, o.y - 112);
      put(SP.cai, o.x, o.y - 122 + Math.sin(T * 3) * 4);
    } else {
      ell(o.x, o.y + 42, 40, 10, '#0f4f4988');
      g.globalAlpha = 0.3 + 0.15 * Math.sin(T * 4);
      circ(o.x, o.y, 62, '#ffe9a8');
      g.globalAlpha = 1;
      put(SP[{ market: 'stall', gamble: 'stove', riddle: 'riddle', papercut: 'papercut' }[o.k]], o.x, o.y);
    }
  }
  nianGround();
  lpGround();
  rivalGround();
  if (!pcBusy()) happenGround();
  pcGround();
  fuGround();
  doorGround();
  zdGround();
  // 自己的特效（灯笼、铁花、弹道、爆炸、天雷、连锁）压在下层：主角、妖怪、危险圈和地上道具都画在它们上面，看得清
  for (const [x, y] of P.lan) {
    g.globalAlpha = 0.25;
    circ(x, y, 23, '#ffb35c');
    g.globalAlpha = 1;
    put(SP.lantern, x, y);
  }
  ironSparks(B.filter(q => q.k === 'iron' && q.t >= 0 && vis(q)));
  for (const q of B)
    if (q.t >= 0 && q.k !== 'skewer' && q.k !== 'iron' && vis(q)) {
      if (q.big) g.globalAlpha = bigAlpha(Math.hypot(q.x - P.x, q.y - P.y));
      put(SP[q.k], q.x, q.y, q.z || (q.small ? 0.55 : 1), 1, q.rot);
      if (q.big) g.globalAlpha = 1;
    }
  for (const f of FX) {
    const q = f.t / f.l;
    if (f.k === 'boom' && vis(f, f.r)) {
      g.globalAlpha = (1 - q) * 0.5;
      circ(f.x, f.y, f.r * (0.5 + q * 0.5), f.c);
      g.globalAlpha = 1 - q;
      // 同色的六条一笔画完，后期一屏上百个爆炸
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      const r0 = f.r * q * 0.65,
        r1 = f.r * (0.35 + q * 0.65);
      for (let k = 0; k < 2; k++) {
        g.strokeStyle = k ? '#ffe08a' : '#fff';
        g.beginPath();
        for (let i = k; i < 12; i += 2) {
          const c = Math.cos((i / 12) * TAU),
            s = Math.sin((i / 12) * TAU);
          g.moveTo(f.x + c * r0, f.y + s * r0);
          g.lineTo(f.x + c * r1, f.y + s * r1);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (f.k === 'zap') {
      const p = f.s.flatMap((s, i) => [f.x + (i === 6 ? 0 : s), f.y - (6 - i) * 62]);
      g.globalAlpha = 1 - q;
      ell(f.x, f.y, f.r, f.r * 0.55, '#fff2a866');
      line('#f0b429', 9, ...p);
      line('#fffbe0', 4, ...p);
      g.globalAlpha = 1;
    }
    if (f.k === 'chain') {
      g.globalAlpha = 1 - q;
      line('#c79bff', 6, ...f.p);
      line('#fff', 2.5, ...f.p);
      g.globalAlpha = 1;
    }
    if (f.k === 'ult') {
      g.globalAlpha = Math.min(0.6, (1 - q) * 1.4);
      put(SP.hero[0], f.x, f.y - 20, 4 + q * 7);
      g.globalAlpha = 1;
    }
  }
  // 春联的效果（吸铜钱的金圈、天雷、回血、下雪、凑齐）也是自己的，一起压在下层
  if (!pcBusy()) cpWorld();
  for (const h of HZ) {
    const q = clamp(h.t / h.l, 0, 1);
    if (h.t < 0) continue;
    g.globalAlpha = 0.28;
    circ(h.x, h.y, h.r, '#e23b1a');
    g.globalAlpha = 0.5;
    circ(h.x, h.y, h.r * q, '#e23b1a');
    g.globalAlpha = 1;
    arc('#ffd9a0', 2.5, h.x, h.y, h.r, 0, 7);
    if (h.hand) suiHandWarn(h, q);
  }
  for (const b of BS)
    if (b.st === 'aim') {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.a);
      g.globalAlpha = 0.38;
      rect('#e23b1a', 0, -48, 520, 96, 10);
      g.restore();
    }
  if (bf('cake') && !pcBusy()) {
    g.globalAlpha = 0.16;
    circ(P.x, P.y, 230, '#fffaf0');
    g.globalAlpha = 1;
  }
  for (const q of GEM)
    if (vis(q) && (q.fly || !pcOnPaper(q))) {
      const up = q.air ? lootHigh(q) : 0;
      if (up) {
        ell(q.x, q.y + 10, 10, 4, '#0f4f4966');
        g.save();
        g.translate(0, -up);
      }
      if (q.k === 'coin') put(q.str ? SP.coinStr : SP.coin[q.v >= 8 ? 2 : q.v >= 2 ? 1 : 0], q.x, q.y, 1, lootSpin(q));
      else if (q.k === 'couplet') cpPaper(q);
      else if (q.k === 'fu') fuPaper(q);
      else {
        const y = q.y + Math.sin(T * 4) * 3;
        g.globalAlpha = 0.4;
        circ(q.x, y, 26, FOOD[q.k] ? '#ffe9a8' : q.k === 'packet' || q.k === 'scratch' ? '#ff9d94' : '#a9d4ff');
        g.globalAlpha = 1;
        put(SP[q.k], q.x, y, 1.1);
      }
      if (up) g.restore();
    }
  if (P.wx?.k === 'snow') iceDraw();
  leftDraw();
  if (!pcBusy()) w2Ground();
  for (const e of E)
    if (vis(e) && !(e.wet > 0)) ell(e.x, e.y + e.r * (e.boss ? 1.25 : 1) + 4, e.r, e.r * 0.36, '#0f4f4988');
  const sz = size();
  ell(P.x, P.y + 33 * sz, 17 * sz, 6 * sz, '#0f4f49aa');
  for (const f of FX) {
    const q = f.t / f.l;
    if (f.k === 'gong' && f.t > 0) {
      g.globalAlpha = 1 - q;
      arc(GOLD, 9 * (1 - q) + 2, f.o.x, f.o.y, f.r * Math.min(1, q * 1.2), 0, 7);
      g.globalAlpha = 1;
    }
    if (f.k === 'wave') {
      g.globalAlpha = 1 - q;
      arc(f.c, 26 * (1 - q) + 3, f.x, f.y, f.r * q, 0, 7);
      g.globalAlpha = 1;
    }
  }
  if (!pcBusy()) godGround();
  if (!pcBusy()) foeGround();
  roleGround(sz, pcBusy());
  const L: any[] = E.filter(e => vis(e, 120));
  L.push(P, ...AL, ...(pcBusy() ? [] : [...rivalList(), ...parList()]), ...doorItems());
  if (P.map) L.push(...(mapNow().list?.() || []));
  if (P.clone) L.push(P.clone);
  for (const l of lpList()) if (vis(l, 90) && !pcOnPaper(l)) L.push({ lp: l, y: l.y - 8 });
  L.sort((a, c) => a.y - c.y);
  const hero = (o, al) => {
    g.globalAlpha = al;
    if (morphHero(o, sz)) {
      g.globalAlpha = 1;
      return;
    }
    const k = heroKey(),
      rot = P.dash > 0 ? P.face * (1 - P.dash / rollSec()) * TAU : 0;
    // 换了动作系统的角色走帧贴图；帧还没备好就照旧用两张站立图
    if (!rigDraw(k, o, sz, { rot, dy: roleHop() }))
      put(
        SP[k][P.walk ? ((P.walk * 9) | 0) % 2 : 0],
        o.x,
        o.y + (P.walk ? -Math.abs(Math.sin(P.walk * 14)) * 4 : 0) + roleHop(),
        sz,
        P.face,
        rot,
      );
    g.globalAlpha = 1;
  };
  if (mode === 'play') rigWarm(heroKey(), qualNow() >= 2);
  for (const e of L) {
    if (e.lp) {
      lpDraw(e.lp);
      continue;
    }
    if (e.mapo) {
      mapNow().put(e);
      continue;
    }
    if (e.gate) {
      doorDraw(e.gate);
      continue;
    }
    if (e.par) {
      parDraw(e);
      continue;
    }
    if (e.seal) {
      sealDraw(e.seal);
      continue;
    }
    if (e === P) {
      if (bf('gold')) {
        g.globalAlpha = 0.45;
        circ(P.x, P.y, 46 * sz, GOLD);
        g.globalAlpha = 1;
      }
      hero(P, bf('mist') || yanOn() ? 0.45 : P.inv > 0 && P.dash <= 0 && Math.sin(T * 45) > 0.3 ? 0.35 : 1);
      if (P.sh)
        for (let i = 0; i < P.sh; i++) {
          const a = T * 2 + (i / P.sh) * TAU;
          put(SP.shield, P.x + Math.cos(a) * 38, P.y + Math.sin(a) * 32, 0.5);
        }
      if (bf('mirror')) {
        g.globalAlpha = 0.5 + 0.2 * Math.sin(T * 9);
        arc('#cfeef5', 5, P.x, P.y, 54, 0, 7);
        g.globalAlpha = 1;
      }
      continue;
    }
    if (e === P.clone) {
      hero(e, 0.6);
      continue;
    }
    if (e.k === 'rival') {
      rivalDraw(e);
      continue;
    }
    if (e.k === 'guard' || e.k === 'villager') {
      if (e.k === 'guard') {
        const q = (e.hit || 0) / 0.2;
        put(SP[e.i ? 'guard' : 'general'], e.x, e.y - Math.abs(Math.sin(e.t * 9 + e.i)) * 4, 1, e.face || 1, q * 0.5);
        continue;
      }
      const who = e.k === 'villager' ? Math.round((e.a / TAU) * 6) % 3 : 0;
      put(SP[who ? e.k + who : e.k], e.x, e.y - Math.abs(Math.sin(e.t * 9)) * 4, 1, 1, e.hit ? 0.5 : 0);
      continue;
    }
    const by =
        e.k === 'bat' || e.k === 'ghost'
          ? Math.sin(e.t * 6) * 4
          : e.k === 'stone'
            ? shanHop(e)
            : -Math.abs(Math.sin(e.t * 7)) * 3,
      sq = e.k === 'bomber' && e.fuse ? 1 + Math.sin(e.t * 40) * 0.12 : 1;
    if (e.el > 2) {
      g.globalAlpha = 0.4;
      circ(e.x, e.y, e.r + 13, GOLD);
      g.globalAlpha = 1;
      if (e.stand > 0) {
        const fy = e.y + e.r * 0.78,
          rr = e.r + 9;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + (e.id % 7) * 0.08,
            c = Math.cos(a),
            s2 = Math.sin(a);
          line(GOLD, 3, e.x + c * rr, fy + s2 * rr * 0.38, e.x + c * (rr + 8), fy + s2 * (rr + 8) * 0.38);
        }
      }
    }
    if (e.fin && nianPose(e)) continue;
    const skin = e.fin ? nianSkinOf(e) : skinOf(e),
      face = P.x < e.x ? -1 : 1,
      rule = e.fin ? null : foeRule(e.k);
    if (e.wet > 0) {
      wetDraw(e, (face < 0 && skin.l) || skin, face);
      continue;
    }
    const flat = lpFlat(e);
    if (!rule?.draw?.(e, face))
      put(
        (face < 0 && skin.l) || skin,
        e.x + scareShake(e),
        e.y + by + (!e.boss && e.el > 2 && e.stand > 0 ? 5 : 0),
        e.z * sq * (e.scare > 0 ? 0.92 : 1) * (e.k === 'king' ? suiSquash(e) : 1),
        face,
        e.stun > 0 ? 0.18 : Math.sin(e.t * 7) * 0.06,
        e.fl > 0 || (e.fuse && Math.sin(e.t * 40) > 0),
      );
    if (flat) g.restore();
    rule?.over?.(e);
    if (e.stun > 0)
      for (let i = 0; i < 3; i++) {
        const a = T * 6 + i * 2.1;
        circ(e.x + Math.cos(a) * e.r * 0.8, e.y - e.r - 8 + Math.sin(a) * 4, 3.2, '#ffdf5e');
      }
    else if (e.scare > 0) scareDraw(e);
    else if (e.root > 0) put(SP.thunder, e.x, e.y - 2, 0.55);
    if (e.el > 2) {
      // 血条别压在脸上：小鬼的贴纸比身子高，按贴纸算
      const up = Math.max(e.r + 22, rule && e.k !== 'jing' ? (SP[e.k].h * e.z) / 2 + 6 : 0);
      rect('#06302d', e.x - 26, e.y - up, 52, 6, 3);
      rect(GOLD, e.x - 26, e.y - up, 52 * clamp(e.hp / e.mhp, 0, 1), 6, 3);
    }
  }
  if (!pcBusy()) f1DrawWorld();
  finaleWorld();
  if (!pcBusy()) w2Top();
  // 官兵的刀光画在妖怪上面，才看得见
  for (const a of AL)
    if (a.k === 'guard' && a.hit > 0) {
      const q = a.hit / 0.2,
        r = a.i ? 40 : 56,
        w = a.ang - 1.2 + (1 - q) * 1.1;
      g.globalAlpha = Math.min(1, q * 1.4);
      arc(GOLD, 9, a.x, a.y, r, w, w + 1.5);
      arc('#fff', 5, a.x, a.y, r, w + 0.1, w + 1.5);
      g.globalAlpha = 1;
    }
  // 祟的巴掌是妖怪的招，留在上层
  for (const f of FX) if (f.k === 'suihand') suiSlap(f);
  nianTop();
  rivalTop();
  if (!pcBusy()) happenTop();
  pcTop();
  sealTop();
  zdTop();
  if (P.map) mapNow().top();
  if (!pcBusy()) godTop();
  if (!pcBusy()) g0Top();
  roleTop(sz, pcBusy());
  fuDizzy();
  // 名字牌和箭头垫在子弹下面，别挡住要躲的东西
  if (!pcBusy() && !(P.winT > 0)) markTop(vis);
  for (const q of EB)
    if (vis(q) && !(q.iou && !q.own)) {
      circ(q.x, q.y, q.r + 3, PAPER);
      circ(q.x, q.y, q.r, q.own ? '#3d7fc4' : '#e23b1a');
      circ(q.x - 1.5, q.y - 1.5, q.r * 0.45, '#ffd75e');
    }
  if (!pcBusy()) foeTop();
  for (const p of PT) {
    const s = p.r * (1 - p.t / p.l);
    g.fillStyle = p.c;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a + p.t * 8);
    g.fillRect(-s, -s, s * 2, s * 2);
    g.restore();
  }
  if (spin) g.restore();
  if (spin) {
    // restore 把整套变换退回到转之前，补上镜头平移
    g.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  }
  quipDraw(sz);
  // 跨年演出时收起血条和翻滚条
  if (!(P.winT > 0)) {
    const by = P.y + 38 * sz + (P.gd?.nezha ? 12 : 0);
    rect('#06302d', P.x - 23, by, 46, 7, 3);
    rect(P.hp < P.mhp * 0.3 ? '#ff5a4d' : '#7fdc8a', P.x - 22, by + 1, 44 * clamp(P.hp / P.mhp, 0, 1), 5, 2);
    const mc = maxChg(),
      cw = 44 / mc;
    for (let i = 0; i < mc; i++) {
      const q = i < P.chg ? 1 : i === P.chg ? 1 - P.dcd / rollCd() : 0;
      if (q > 0) rect(q === 1 ? GOLD : '#a8873a', P.x - 22 + i * cw, by + 9, (cw - 2) * q, 3, 1);
    }
  }
  g.textAlign = 'center';
  g.lineJoin = 'round';
  // 飘字跟着转到新位置，但字是正的
  const cos = Math.cos(spin),
    sin = Math.sin(spin),
    mx = cx + W / 2,
    my = cy + H / 2;
  for (const t of TX) {
    const tx = spin ? mx + (t.x - mx) * cos - (t.y - my) * sin : t.x,
      ty = spin ? my + (t.x - mx) * sin + (t.y - my) * cos : t.y;
    g.globalAlpha = clamp((0.6 - t.t) * 5, 0, 1);
    g.font = `800 ${t.z}px system-ui,"Microsoft YaHei",sans-serif`;
    g.lineWidth = 3.5;
    g.strokeStyle = '#3a1416';
    g.strokeText(t.s, tx, ty);
    g.fillStyle = t.c;
    g.fillText(t.s, tx, ty);
  }
  g.globalAlpha = 1;
  g.translate(cx, cy);
  drawOverlay(cx, cy);
}
