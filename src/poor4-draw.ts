// 穷神的动作、吸钱的旋风、讨钱的路线、飞舞的欠条、送走的那一幕。只读状态，不影响玩法。
import { P, EB, T } from './state';
import { calm } from './dom';
import { TAU, clamp } from './util';
import { g, GOLD, INK, circ, ell, rect, line, arc, put } from './gfx';
import { SP } from './sprites';
import { size } from './stats';
import { POOR } from './poor4-data';

const p4Text = (s: string, x: number, y: number, px: number, c: string) => {
  g.font = `800 ${px}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = 4;
  g.strokeStyle = INK;
  g.strokeText(s, x, y);
  g.fillStyle = c;
  g.fillText(s, x, y);
};
const p4Since = b => T - (b.sT ?? T);
// 贴纸中心比脚下高多少：各姿势画布不一样高
const P4_UP = 24;

// 口袋从头顶砸到第 i 处的位置
function p4SackAt(b): [number, number, number] {
  const q = p4Since(b) - b.wind,
    c = POOR.swing;
  if (b.st === 'whirl') {
    // 最后一刻抡满一圈
    const u = clamp((q + 0.22) / 0.45, 0, 1),
      a = (b.a || 0) - 2 + u * (TAU + 1.2),
      r = c.r * 0.8 * Math.sin(Math.min(1, u * 2.2) * 1.57);
    return [b.x + Math.cos(a) * r, b.y - 10 + Math.sin(a) * r * 0.8, a + 1.57];
  }
  // 一蹦一蹦地往前砸
  const n = b.spots.length,
    f = q / c.gap;
  let i = clamp(Math.ceil(f), 0, n - 1);
  const to = b.spots[i],
    from = i ? b.spots[i - 1] : [b.x, b.y - 96],
    u = i ? clamp(f - i + 1, 0, 1) : clamp(1 + q / 0.26, 0, 1),
    back = clamp((q - c.gap * (n - 1) - 0.12) / 0.22, 0, 1), // 砸完扯回来
    x = from[0] + (to[0] - from[0]) * u,
    y = from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * (i ? 46 : 20);
  return [x + (b.x - x) * back, y - 12 + (b.y - 84 - y) * back, u * 2 + i];
}
export function poorDraw(b, face: number) {
  const st = b.st,
    s = p4Since(b),
    fl = b.fl > 0 && T % 0.4 < 0.09; // 后期一直在挨打，闪得太密就看不清他在干什么
  let sp = SP.poor4,
    x = b.x,
    y = b.y - P4_UP,
    rot = 0,
    k = 1;
  if (b.stun > 0) {
    sp = SP.poor4Daze;
    rot = 0.1;
  } else if (st === 'open' || st === 'suck') {
    sp = SP.poor4Suck;
    // 吸得越起劲，抖得越厉害；挨打快打断时涨得鼓鼓的
    const full = st === 'suck' ? clamp((b.hp0 - b.hp) / (b.mhp * POOR.suck.stop), 0, 1) : 0;
    k = (st === 'open' ? 0.92 + 0.08 * clamp(s / 0.3, 0, 1) : 1) + full * 0.1;
    if (!calm && st === 'suck') {
      x += Math.sin(T * 38) * (1 + full * 2.4);
      k += Math.sin(T * 13) * 0.018;
    }
    face = 1;
  } else if (st === 'whirl' || st === 'slam') {
    const q = s - b.wind;
    face = Math.cos(b.a) < 0 ? -1 : 1;
    if (q < -0.26) {
      // 举着口袋蓄力
      sp = SP.poor4Up;
      rot = calm ? 0 : Math.sin(s * 14) * 0.05;
      y -= 14;
    } else {
      const [bx, by, r] = p4SackAt(b);
      put(SP.poor4Arm, x, y - 14, 1, face, st === 'slam' ? 0.16 * face : Math.sin(q * 16) * 0.12, fl);
      line('#8a5f22', 6, x, y - 72, bx, by);
      line('#dcb868', 3, x, y - 72, bx, by);
      put(SP.poor4Sack, bx, by, 0.95, 1, r, fl);
      return true;
    }
  } else if (st === 'iou' || st === 'threw') {
    sp = face < 0 ? SP.poor4IouL : SP.poor4Iou; // 朝左的那张，“欠”字先反着写
    rot = (st === 'iou' ? -0.12 : 0.12) * face;
  } else if (st === 'begaim') {
    sp = SP.poor4Beg;
    face = Math.cos(b.a) < 0 ? -1 : 1;
    rot = calm ? 0 : Math.sin(T * 30) * 0.04;
    x -= Math.cos(b.a) * 8 * clamp(s / 0.4, 0, 1);
  } else if (st === 'beg') {
    face = Math.cos(b.a) < 0 ? -1 : 1;
    sp = ((s * 11) | 0) % 2 ? SP.poor4Beg2 : SP.poor4Beg;
    y -= calm ? 0 : Math.abs(Math.sin(s * 17)) * 9;
  } else if (st === 'flop') {
    sp = SP.poor4Cry;
    rot = calm ? 0 : Math.sin(T * 17) * 0.09;
    y -= calm ? 0 : Math.abs(Math.sin(T * 17)) * 4;
  } else if (st === 'daze') {
    sp = SP.poor4Daze;
    rot = calm ? 0.06 : Math.sin(s * 7) * 0.12;
  } else if (st === 'tired') {
    sp = SP.poor4Pant;
    y += calm ? 0 : Math.sin(s * 11) * 2.5;
  } else {
    sp = SP.poor4Walk[((b.t * 3.4) | 0) % 2];
    y -= calm ? 0 : Math.abs(Math.sin(b.t * 10.7)) * 4;
    rot = calm ? 0 : Math.sin(b.t * 5.3) * 0.04;
  }
  put(sp, x, y, k, face, rot, fl);
  return true;
}
// 画在脚下的：吸钱的圈、讨钱的路线
export function poorGround(b) {
  const s = p4Since(b);
  if (b.st === 'open' || b.st === 'suck') {
    const c = POOR.suck,
      on = b.st === 'suck',
      q = on ? 1 : clamp(s / c.open, 0, 1),
      R0 = c.r * (0.3 + 0.7 * q);
    g.globalAlpha = 0.13;
    circ(b.x, b.y, R0, '#3a2412');
    g.globalAlpha = 0.85;
    g.setLineDash([16, 12]);
    g.lineDashOffset = calm ? 0 : T * 40;
    arc('#ffd35e', 3, b.x, b.y, R0, 0, TAU);
    g.setLineDash([]);
    // 往里转的风：三道弧，一圈圈缩进口袋
    if (on || q > 0.4)
      for (let i = 0; i < 5; i++) {
        const u = calm ? (i + 0.5) / 5 : (T * 0.75 + i / 5) % 1,
          r = R0 * (1 - u) + 24,
          a = u * 4 + i * 1.3;
        g.globalAlpha = 0.55 * Math.sin(u * Math.PI);
        for (let j = 0; j < 3; j++) arc('#fff3da', 4 * (1 - u) + 1.5, b.x, b.y, r, a + j * 2.1, a + j * 2.1 + 0.7);
      }
    g.globalAlpha = 1;
  }
  if (b.st === 'begaim' || b.st === 'beg') {
    const dx = b.tx - b.x,
      dy = b.ty - b.y,
      l = Math.hypot(dx, dy);
    if (l > 8) {
      g.save();
      g.translate(b.x, b.y + 8);
      g.rotate(Math.atan2(dy, dx));
      g.globalAlpha = 0.3;
      rect('#e23b1a', 0, -44, l + 40, 88, 40);
      g.globalAlpha = 0.6;
      for (let i = 0, n = Math.floor(l / 46); i < n; i++) {
        const u = 40 + i * 46 + (calm ? 0 : (T * 90) % 46);
        if (u < l + 10) line('#ffd9a0', 6, u - 9, -16, u + 7, 0, u - 9, 16);
      }
      g.restore();
      g.globalAlpha = 1;
    }
  }
}
// 头顶：口袋里有多少钱；吸钱时下面一条，打满就打断
export function poorOver(b) {
  const y = b.y - (b.st === 'whirl' || b.st === 'slam' ? 196 : 146),
    s = `口袋里 ${Math.floor(b.bag)} 铜钱`,
    w = 26 + s.length * 13;
  rect(GOLD, b.x - w / 2 - 2, y - 14, w + 4, 28, 14);
  rect('#5a2a14', b.x - w / 2, y - 12, w, 24, 12);
  put(SP.coin[0], b.x - w / 2 + 14, y, 0.8);
  g.font = '800 15px system-ui,"Microsoft YaHei",sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.fillText(s, b.x + 9, y + 5.5);
  if (b.st === 'suck') {
    const q = clamp((b.hp0 - b.hp) / (b.mhp * POOR.suck.stop), 0, 1);
    rect(INK, b.x - 42, y + 18, 84, 11, 5);
    rect('#7fdc8a', b.x - 40, y + 20, 80 * q, 7, 3);
    if (!(b.cry && T - b.cry.t < POOR.cry)) p4Text('使劲打！', b.x, y - 24, 18, '#9df0b0');
  }
  if (b.cry && T - b.cry.t < POOR.cry) {
    const t = T - b.cry.t;
    g.globalAlpha = clamp((POOR.cry - t) * 4, 0, 1);
    p4Text(b.cry.s, b.x, y - 26, 16 + 6 * clamp(t / 0.15, 0, 1), b.cry.c);
    g.globalAlpha = 1;
  }
}
// 盖在最上面的
export function poorTop() {
  const st = P.p4;
  if (!st) return;
  for (const q of EB as any[])
    if (q.iou && !q.own && q.t < 90)
      put(SP.poor4Note, q.x, q.y, 1, Math.cos(q.t * 4 + q.ph) * 0.35 + 0.72, Math.sin(q.t * 3.2 + q.ph) * 0.45);
  if (P.winT > 0) return;
  // 飞进口袋的铜钱
  for (const q of st.fly) {
    const u = clamp((T - (q.t0 ?? T)) / q.l, 0, 1),
      e = u * u;
    put(SP.coin[0], q.x + (q.b.x - q.x) * e, q.y + (q.b.y - 6 - q.y) * e - Math.sin(u * Math.PI) * 38, 1.1 - 0.4 * u);
  }
  // 粘在脚上的欠条
  if (T < st.stick) {
    const k = size();
    for (const s of [-1, 1])
      put(SP.poor4Note, P.x + s * 11 * k, P.y + 25 * k, 0.62, 1, s * 0.5 + (calm ? 0 : Math.sin(T * 9) * 0.12));
  }
  for (const q of st.bye) p4ByeDraw(q);
}
// 送走：先原地蹦两下，再颠颠地跑远，边跑边漏钱
function p4ByeDraw(q) {
  const t = T - q.t0,
    run = Math.max(0, t - (q.n ? 0.9 : 0)),
    x = q.x + q.f * (run * 120 + run * run * 90),
    hop = calm ? 0 : Math.abs(Math.sin(t * (run ? 9 : 7))) * (run ? 20 : 30),
    y = q.y - P4_UP - hop,
    al = clamp((POOR.bye - t) * 2, 0, 1);
  g.globalAlpha = al * 0.5;
  ell(x, q.y + 56, 44 - hop * 0.5, 13 - hop * 0.16, '#0f4f49');
  g.globalAlpha = al;
  put(q.n ? SP.poor4Bye : SP.poor4Beg, x, y, 1, q.f, calm ? 0 : Math.sin(t * 9) * 0.07);
  if (q.s && t > 0.25) p4Text(q.s, x, y - 104, 21, '#ffe9a8');
  if (q.sum >= 1 && t < 2.2) {
    const u = clamp(t / 0.25, 0, 1);
    p4Text(`还你 ${q.sum} 铜钱`, q.x, q.y - 168 - t * 14, 20 + 10 * u, '#ffd35e');
  }
  g.globalAlpha = 1;
}
