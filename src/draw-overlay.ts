// 屏幕层：天气、屏幕外指示、大字提示和摇杆
import { godScreen } from './gods';
import { noteSec } from './stats';
import { W, H, mode, P, BS, OB, T, joy, M } from './state';
import { clamp, TAU } from './util';
import { g, RED, GOLD, PAPER, circ, poly, put } from './gfx';
import { SP } from './sprites';
import { SNOW } from './scenery';
import { $, calm } from './dom';
import { nianOverlay } from './nianfight-draw';
import { skyAt } from './night';
import { finaleScreen } from './finale-draw';
import { cpEdge, cpPad } from './couplet-draw';
import { happenScreen } from './happen-draw';
import { pcScreen } from './papercut-draw';
import { pcBusy } from './papercut';
import { lpEdge } from './lionpet-draw';
import { fuEdge, fuSign, yrBanner } from './fu-draw';
import { nfArrow } from './nianfight-draw';
import { zdScreen } from './zodiac-draw';
import { mapNow } from './map';

// 顶上 DOM 状态栏最低到哪（CSS 像素）：提示字要画在它下面，免得被盖住
function hudLow() {
  let b = 0;
  for (const id of ['row', 'boss', 'bfs']) {
    const el = $(id);
    const r = el && !el.hidden && el.getBoundingClientRect?.(); // 自动玩家的桩环境里没有这个
    if (r?.height > 0) b = Math.max(b, r.bottom);
  }
  return b;
}
export function drawOverlay(cx: number, cy: number) {
  if (P.wx?.k === 'mid') {
    const l = g.createRadialGradient(W / 2, H / 2, 130, W / 2, H / 2, Math.max(W, H) * 0.55);
    l.addColorStop(0, '#160a3000');
    // 深夜本来就暗，少压一点
    l.addColorStop(1, `rgba(22,10,48,${0.78 - 0.4 * skyAt(T, !!P.dawn, P.sun).night})`);
    g.fillStyle = l;
    g.fillRect(0, 0, W, H);
  }
  godScreen();
  if (P.wx?.k === 'snow') {
    g.fillStyle = '#fff';
    for (const [x, y, r, o] of SNOW) {
      const fx = (((x * W - cx * 0.8 + Math.sin(T + o) * 20) % W) + W) % W,
        fy = (((y * H + T * 60 * r * 0.6 - cy * 0.8) % H) + H) % H;
      g.beginPath();
      g.arc(fx, fy, r, 0, TAU);
      g.fill();
    }
  }
  if (P.dawn) {
    const a = P.dm ? 0.1 : calm ? 0.24 : 0.2 + 0.06 * Math.sin(performance.now() / 650);
    const l = g.createLinearGradient(0, 0, 0, H);
    l.addColorStop(0, `rgba(255,226,150,${a})`);
    l.addColorStop(1, `rgba(255,242,205,${a * 0.3})`);
    g.fillStyle = l;
    g.fillRect(0, 0, W, H);
  }
  const sign = fuSign();
  for (const o of P.winT > 0 || P.show ? [] : [...OB, ...BS]) {
    const dx = (o.x - P.x) * sign,
      dy = (o.y - P.y) * sign;
    if (Math.abs(dx) > W / 2 - 10 || Math.abs(dy) > H / 2 - 10) {
      const k = Math.min((W / 2 - 46 - cpPad()) / Math.abs(dx || 1), (H / 2 - 90) / Math.abs(dy || 1)),
        x = W / 2 + dx * k,
        y = H / 2 + dy * k,
        a = Math.atan2(dy, dx);
      g.save();
      g.translate(x, y);
      circ(0, 0, 22, PAPER);
      g.rotate(a);
      poly(o.boss ? RED : GOLD, 24, -9, 36, 0, 24, 9);
      g.restore();
      put(
        SP[
          o.boss ? o.k : { cai: 'cai', market: 'stall', gamble: 'stove', riddle: 'riddle', papercut: 'papercut' }[o.k]
        ],
        x,
        y,
        o.boss ? 0.24 : 0.38,
      );
    }
  }
  if (!(P.winT > 0)) {
    cpEdge(sign);
    lpEdge(sign);
    fuEdge(sign);
    nianOverlay(sign);
    sealHint(cx, cy);
  }
  if (P.map) mapNow().screen?.(cx, cy);
  happenScreen(cx, cy);
  pcScreen();
  zdScreen();
  finaleScreen();
  if (!(P.winT > 0) && !pcBusy()) yrBanner(); // 剪窗花时先让开，剪完接着亮
  if (P.note && !(P.winT > 0)) {
    const n = P.note;
    g.globalAlpha = clamp(Math.min(n.t * 5, (noteSec(n.s) - n.t) * 3), 0, 1);
    // 长句子在标点处折成两行：手机上字看得清，电脑上不压到两边的春联
    const cut = n.s.length > (W < 900 ? 16 : 22) ? Math.max(n.s.indexOf('：'), n.s.indexOf('！')) + 1 : 0,
      ls = cut > 1 && cut < n.s.length ? [n.s.slice(0, cut), n.s.slice(cut)] : [n.s],
      fs = Math.min(n.z * 1.5, W / (Math.max(...ls.map(t => t.length)) + 1));
    // 小屏上 Boss 血条占着这一行，往下让一让；顶上的状态牌（下雪倒计时之类）排多了，也让到它们下面
    const y0 = Math.max(
      H * (BS.length && (innerWidth <= 620 || innerHeight <= 520) ? 0.42 : 0.34),
      hudLow() * (W / innerWidth) + fs * 1.15,
    );
    g.font = `400 ${fs}px "Ma Shan Zheng",KaiTi,serif`;
    g.lineWidth = 8;
    g.strokeStyle = RED;
    ls.forEach((t, i) => g.strokeText(t, W / 2, y0 + i * fs * 1.25));
    g.fillStyle = '#fff';
    ls.forEach((t, i) => g.fillText(t, W / 2, y0 + i * fs * 1.25));
    g.globalAlpha = 1;
  }
  if (joy && mode === 'play') {
    const k = W / innerWidth,
      m = Math.hypot(joy.dx, joy.dy) || 1,
      q = Math.min(m, 46);
    // 摇杆画淡：手指常按在主角附近，别再压住主角
    g.globalAlpha = 0.2;
    circ(joy.x * k, joy.y * k, 56, '#06302d');
    g.globalAlpha = 0.45;
    circ((joy.x + (joy.dx / m) * q) * k, (joy.y + (joy.dy / m) * q) * k, 24, PAPER);
    g.globalAlpha = 1;
  }
}
// 第一次见到空门框：从主角指过去。机关那条新手提示还在时不抢
function sealHint(cx: number, cy: number) {
  const s = P.door?.seal;
  if (!s || s.st !== 'ready' || M.seen.sealTip || P.nian?.tip || mode !== 'play') return;
  if (Math.hypot(s.x - P.x, s.y - P.y) < 90) return;
  g.save();
  g.translate(-cx, -cy);
  nfArrow(s);
  g.restore();
}
