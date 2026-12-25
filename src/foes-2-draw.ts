// 拜年僵尸、年糕怪、熊孩子、镜妖，还有 7:00 的百鬼夜行：画面。只读状态，不影响玩法。
import { P, E, EB, T } from './state';
import { calm } from './dom';
import { TAU, clamp } from './util';
import { g, RED, GOLD, INK, PAPER, circ, ell, rect, poly, line, arc, sprite, put, texOf, stamp, fontIn } from './gfx';
import { SP } from './sprites';
import { bf } from './stats';
import { heroKey } from './roles';

// ---------- 贴纸 ----------
const text = (s: string, x: number, y: number, px: number, c: string) => {
  g.fillStyle = c;
  g.font = `700 ${px}px "Ma Shan Zheng",KaiTi,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
};
// flip 为 -1 时身子镜像，红纸条上的字单独正着写
const jiangArt = (flip: number) =>
  sprite(74, 66, () => {
    g.save();
    g.scale(flip, 1);
    // 靴子
    rect(INK, -13, 25, 11, 7, 3);
    rect(INK, 2, 25, 11, 7, 3);
    // 后面那只胳膊
    rect('#7a1220', 4, 0, 27, 8, 4);
    circ(32, 4, 4.4, '#8fc9a8');
    // 红袍
    poly('#b01c30', -12, 1, 11, 1, 17, 27, -17, 27);
    rect(GOLD, -17, 23, 34, 4, 1);
    line('#f0b429', 1.6, 0, 8, 0, 23);
    circ(-6, 15, 4.6, GOLD);
    circ(-6, 15, 2.2, '#b01c30');
    // 脸：青绿、红脸蛋、一颗门牙
    circ(0, -8, 13.5, '#bfe8c8');
    circ(-3, -5, 3.2, '#f09a86');
    circ(12, -5, 2.6, '#f09a86');
    circ(3, -9, 2.6, INK);
    circ(10, -9, 2.6, INK);
    circ(3.8, -9.8, 0.9, '#fff');
    circ(10.8, -9.8, 0.9, '#fff');
    arc(INK, 1.6, 6, -4, 3.6, 0.3, 2.8);
    rect('#fff', 4.5, -1.2, 3, 3.6, 0.8);
    // 官帽
    ell(0, -18, 19, 5, '#1d2a33');
    g.fillStyle = '#27323a';
    g.beginPath();
    g.arc(0, -19, 12, Math.PI, 0);
    g.fill();
    rect('#b01c30', -12, -22, 24, 3.5, 1);
    circ(0, -31, 3.8, RED);
    line(RED, 2, 0, -30, -9, -26);
    g.restore();
    // 额头上垂下来的红纸条
    const px = -8 * flip;
    rect('#e8352c', px - 5, -19, 10, 32, 1);
    [...'恭喜发财'].forEach((c, i) => text(c, px, -15 + i * 7.8, 8, '#ffe08a'));
    g.save();
    g.scale(flip, 1);
    // 前面那只胳膊平举
    rect('#d6303f', 3, 9, 27, 10, 4);
    rect(GOLD, 26, 9, 5, 10, 1.5);
    circ(34, 14, 4.8, '#bfe8c8');
    g.restore();
  });
const gaoArt = (s: number) =>
  sprite(56 * s, 48 * s, () => {
    g.scale(s, s);
    const blob = (c: string, k: number) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-24 * k, 16 * k);
      g.bezierCurveTo(-26 * k, -6 * k, -14 * k, -22 * k, 0, -21 * k);
      g.bezierCurveTo(15 * k, -22 * k, 26 * k, -4 * k, 24 * k, 16 * k);
      g.bezierCurveTo(16 * k, 23 * k, -16 * k, 23 * k, -24 * k, 16 * k);
      g.fill();
    };
    blob('#9a7b55', 1.08);
    blob('#fffdf4', 1);
    ell(0, 14, 19, 5, '#eee0c2');
    ell(-9, -12, 5, 3, '#fff', -0.6);
    // 红枣眼睛
    for (const x of [-8, 8]) {
      ell(x, -2, 4.4, 5.6, '#8e2a1e', x > 0 ? -0.25 : 0.25);
      circ(x - 1.4, -4, 1.4, '#ffd9c8');
    }
    ell(-15, 6, 3.6, 2.4, '#f6b3a4');
    ell(15, 6, 3.6, 2.4, '#f6b3a4');
    arc('#8e2a1e', 2, 0, 5, 4, 0.2, 2.9);
    ell(3, -22, 7, 3.4, '#4f9a34', -0.4);
  });
const bratArt = () =>
  sprite(46, 58, () => {
    // 书包
    rect('#2456a6', -20, -1, 13, 20, 5);
    rect('#3d7fd0', -19, 8, 8, 8, 2);
    // 腿和鞋
    line('#f7cfa8', 5, -5, 18, -8, 25);
    line('#f7cfa8', 5, 5, 18, 9, 24);
    rect(INK, -13, 23, 10, 5, 2);
    rect(INK, 4, 22, 10, 5, 2);
    rect('#4a5a6a', -10, 12, 20, 9, 3);
    rect('#3f9a4a', -11, 2, 22, 14, 6);
    line('#2456a6', 3, -8, 3, -6, 14);
    // 举起来扔东西的手
    line('#3f9a4a', 6, 9, 7, 17, -1);
    circ(18, -3, 3.6, '#f7cfa8');
    // 脑袋
    circ(1, -8, 14, '#f7cfa8');
    circ(-7, -3, 2.8, '#f09a86');
    circ(12, -3, 2.8, '#f09a86');
    // 一只眼挤着
    circ(-1, -8, 2.2, INK);
    line(INK, 2, 6, -8, 8.5, -9.5, 11, -8);
    line(INK, 2, -5, -13, 1, -11);
    line(INK, 2, 6, -11, 11, -13);
    // 坏笑和糖棍
    arc(INK, 1.8, 3, -4, 5, 0.3, 2.6);
    line('#fff', 2, 7, 0, 16, 3);
    circ(18, 4, 4.6, '#ff7aa2');
    arc('#fff', 1.4, 18, 4, 2.4, 0, 4.5);
    // 虎头帽
    g.fillStyle = '#f28a1e';
    g.beginPath();
    g.arc(1, -14, 15, Math.PI, 0);
    g.fill();
    rect('#f28a1e', -14, -15, 30, 4, 2);
    for (const x of [-11, 13]) {
      circ(x, -25, 5.5, '#f28a1e');
      circ(x, -25, 2.6, '#ffe0c0');
    }
    for (const x of [-5, 1, 7]) line(INK, 2.2, x, -28, x, -23);
    circ(-3, -18, 2.6, '#fff');
    circ(7, -18, 2.6, '#fff');
    circ(-3, -18, 1.3, INK);
    circ(7, -18, 1.3, INK);
  });
const J = [jiangArt(1), jiangArt(-1)];
SP.jiang = J[0];
SP.gao = gaoArt(1);
SP.gao2 = gaoArt(0.6);
SP.brat = bratArt();

// 铜镜：圆镜面照出玩家当前角色，下面的镜座长着一张脸。hero 是角色贴纸的键
const mirrorArt = (hero?: string) =>
  sprite(64, 82, () => {
    // 红绸
    poly(RED, -4, -36, -22, -30, -17, -26, -26, -18, -8, -30);
    poly(RED, 4, -36, 22, -30, 17, -26, 26, -18, 8, -30);
    arc('#a8752e', 4, 0, -36, 5, 0, TAU);
    circ(0, -10, 28, '#8a5a20');
    circ(0, -10, 25, '#c8923c');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      circ(Math.cos(a) * 22.5, -10 + Math.sin(a) * 22.5, 2.2, i % 2 ? '#3f8f7e' : '#ffe0a0');
    }
    circ(0, -10, 19.5, '#24545e');
    const s = hero && SP[hero];
    if (s) {
      const f = Array.isArray(s) ? s[0] : s;
      g.save();
      g.beginPath();
      g.arc(0, -10, 19.5, 0, TAU);
      g.clip();
      g.drawImage(f.n, -f.w * 0.36, -10 - f.h * 0.32, f.w * 0.72, f.h * 0.72);
      // 压暗、偏青
      g.fillStyle = 'rgba(24,110,120,.5)';
      g.fillRect(-20, -30, 40, 40);
      g.restore();
    }
    line('rgba(255,255,255,.75)', 2.6, -14, -16, -6, -25);
    line('rgba(255,255,255,.5)', 1.6, -15, -8, -13, -11);
    // 镜座和脸
    rect('#8a5a20', -20, 16, 40, 19, 9);
    rect('#c8923c', -17, 18, 34, 15, 7);
    circ(-7, 23, 3.4, '#fff');
    circ(7, 23, 3.4, '#fff');
    circ(-6, 23.5, 1.8, INK);
    circ(8, 23.5, 1.8, INK);
    line('#6a4216', 2.2, -12, 18, -4, 20);
    line('#6a4216', 2.2, 12, 18, 4, 20);
    arc('#6a4216', 2, 0, 25, 5, 0.3, 2.8);
    rect('#6a4216', -14, 34, 9, 6, 2);
    rect('#6a4216', 5, 34, 9, 6, 2);
  });
SP.jing = mirrorArt();
const seen: Record<string, any> = {};
const mirrorOf = () => {
  const k = heroKey();
  return (seen[k] ||= mirrorArt(k));
};

// ---------- 每只怎么画 ----------
const still = (e: any) => e.stun > 0 || e.root > 0;
const shake = (e: any) => (e.stun > 0 ? 0.18 : 0);
export function jiangDraw(e: any, face: number) {
  const hc = 0.45,
    bow = e.hz ? clamp(e.hz.t / e.hz.l, 0, 1) : 0;
  let up = 0,
    rot = shake(e),
    drop = 0;
  if (e.hz) {
    // 前八成慢慢弯腰作揖，最后猛地磕下去
    const q = bow < 0.8 ? (bow / 0.8) * 0.3 : 0.3 + ((bow - 0.8) / 0.2) * 0.75;
    rot = q * face;
    drop = q * 9;
  } else if (e.rest > 0) {
    rot = 0.12 * face;
  } else if (!still(e)) {
    // 队伍里的走直线，照样一跳一跳
    const ph = e.march ? (e.t + e.id * 0.17) % 0.7 : (e.ph ?? 1);
    if (ph < hc) up = Math.sin((ph / hc) * Math.PI) * (calm ? 6 : 15);
  }
  put(J[face < 0 ? 1 : 0], e.x, e.y - 4 - up + drop, e.z, 1, rot, e.fl > 0);
  return true;
}
// 落地扬起的小灰
export function jiangGround(e: any) {
  if (e.hz || e.march || still(e) || calm) return;
  const q = ((e.ph ?? 1) - 0.45) / 0.16;
  if (q < 0 || q > 1 || e.rest > 0) return;
  g.globalAlpha = 0.6 * (1 - q);
  for (const s of [-1, 1]) circ(e.x + s * (13 + q * 12), e.y + e.r + 6 - q * 4, 5 + q * 3, '#f3e6c8');
  g.globalAlpha = 1;
}
export function gaoDraw(e: any, face: number) {
  // 走起来一压一拉，脚底不动
  const w = still(e) || calm ? 0 : Math.sin(e.t * 6 + e.id) * 0.11,
    s = SP[e.k],
    foot = e.y + e.r;
  g.save();
  g.translate(e.x, foot);
  g.scale(1 + w, 1 - w);
  put(s, 0, -e.r * (e.k === 'gao' ? 0.95 : 0.8), e.z, face, shake(e), e.fl > 0);
  g.restore();
  return true;
}
export function bratDraw(e: any, face: number) {
  const since = T - (e.throwAt ?? -9),
    hop = still(e) ? 0 : Math.abs(Math.sin(e.t * 9)) * (calm ? 1 : 4);
  put(SP.brat, e.x, e.y - 4 - hop, e.z, face, since < 0.25 ? 0.3 * face : shake(e), e.fl > 0);
  return true;
}
export function mirrorDraw(e: any) {
  const daze = bf('mirror') && e.stun > 0,
    bob = still(e) ? 0 : Math.sin(e.t * 3) * (calm ? 1 : 4),
    k = e.el > 2 ? 1.12 : 1;
  put(mirrorOf(), e.x, e.y - 14 + bob, k, 1, daze ? Math.sin(T * 30) * 0.12 : shake(e), e.fl > 0);
  return true;
}
// 出手前：头顶亮出要用的武器，子弹类的再画瞄准线
const AIM: Record<string, number[]> = {
  cracker: [-0.2, 0, 0.2],
  scissors: [-0.12, 0.12],
  ironI: [-0.42, -0.14, 0.14, 0.42],
  censer: [0],
  skewer: [0],
};
export function mirrorGround(e: any) {
  if (!(e.aim > 0)) return;
  const lines = AIM[e.mk];
  if (lines) {
    g.globalAlpha = 0.3;
    for (const d of lines) {
      const a = e.ma + d;
      line('#e23b1a', e.mk === 'skewer' ? 14 : 8, e.x, e.y, e.x + Math.cos(a) * 330, e.y + Math.sin(a) * 330);
    }
  } else {
    g.globalAlpha = 0.5;
    arc('#e23b1a', 3, e.x, e.y, 34 + e.aim * 40, 0, TAU);
  }
  g.globalAlpha = 1;
}
const icon2 = (k: string) => (Array.isArray(SP[k]) ? SP[k][0] : SP[k]);

// ---------- 不挂在某一只身上的 ----------
export function foe2Lower() {
  const st = P.f2;
  if (!st) return;
  for (const q of st.toss)
    if (q.smoke && q.h.t > 0) {
      g.globalAlpha = 0.45 * clamp(q.h.t / q.h.l, 0, 1);
      for (let i = 0; i < 4; i++) circ(q.h.x + Math.cos(i * 1.7) * 18, q.h.y + Math.sin(i * 1.7) * 14, 18, '#cfe0c8');
      g.globalAlpha = 1;
    }
}
let board: any = null,
  boardFont = -1;
const signBoard = () => {
  const f = fontIn('百鬼夜行');
  if (!board || boardFont !== f) {
    boardFont = f;
    board = texOf(34, 98, 2, () => {
      line('#8a4b2a', 4, 0, -34, 0, 48);
      rect(GOLD, -15, -48, 30, 72, 5);
      rect('#b01c30', -12, -45, 24, 66, 3);
      [...'百鬼夜行'].forEach((c, i) => text(c, 0, -36 + i * 16, 15, '#ffe9a8'));
    });
  }
  return board;
};
export function foe2Upper() {
  // 队首的牌子
  for (const e of E as any[]) if (e.sign && e.hp > 0) stamp(g, signBoard(), e.x, e.y - 46);
  // 镜妖头顶的武器图标
  for (const e of E as any[])
    if (e.k === 'jing' && e.hp > 0 && e.mk) {
      const y = e.y - 66 * (e.el > 2 ? 1.1 : 1) - 8,
        on = e.aim > 0;
      g.globalAlpha = 0.85;
      circ(e.x, y, on ? 19 : 13, on && Math.sin(T * 24) > 0 ? '#ffd75e' : '#1f6a75');
      g.globalAlpha = 1;
      const s = icon2(e.mk);
      put(s, e.x, y, (on ? 30 : 20) / Math.max(s.w, s.h));
    }
  // 敌方版的武器子弹：红点上套个青圈和武器小图，看得出是照出来的
  for (const b of EB as any[])
    if (b.mk && !b.own) {
      const s = icon2(b.mk),
        spin = b.mk === 'scissors' ? b.t * 16 : Math.atan2(b.vy, b.vx) + Math.PI / 2;
      arc('#2fb5c4', 2.5, b.x, b.y, b.r + 5, 0, TAU);
      put(s, b.x, b.y, (b.r * 2.8) / Math.max(s.w, s.h), 1, b.mk === 'lantern' ? 0 : spin);
    }
  const st = P.f2;
  if (!st || P.winT > 0) return;
  for (const q of st.toss) {
    if (!q.sp || q.h.t < 0) continue;
    const h = q.h,
      u = clamp(h.t / h.l, 0, 1),
      x = q.sx + (h.x - q.sx) * u,
      y = q.sy + (h.y - q.sy) * u - Math.sin(u * Math.PI) * 90;
    put(icon2(q.sp), x, y, q.sp === 'cracker' ? 1.3 : 0.9, 1, u * 9);
    circ(x + Math.sin(T * 40) * 3, y - 16, 3, '#ffdf5e');
  }
  for (const q of st.run) {
    const t = T - q.t0,
      x = q.x + q.vx * t,
      y = q.y + q.vy * t;
    g.globalAlpha = clamp((1.6 - t) * 2.5, 0, 1);
    put(SP.brat, x, y - Math.abs(Math.sin(t * 16)) * 6, q.z, q.vx < 0 ? -1 : 1, 0.25 * Math.sign(q.vx || 1));
    // 两滴眼泪
    for (const s of [-1, 1]) ell(x + s * 16, y - 14 + ((t * 40) % 12), 2.4, 3.6, '#7db4ff');
    g.font = '800 15px system-ui,"Microsoft YaHei",sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 3.5;
    g.strokeStyle = INK;
    g.strokeText(q.s, x, y - 42);
    g.fillStyle = PAPER;
    g.fillText(q.s, x, y - 42);
    g.globalAlpha = 1;
  }
  for (const q of st.shard) {
    const t = T - q.t0,
      x = q.x + q.vx * t,
      y = q.y + q.vy * t + 300 * t * t,
      a = q.a + t * 9;
    g.globalAlpha = clamp((0.8 - t) * 3, 0, 1);
    const p = (d: number, r: number) => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r];
    poly('#cfeef5', ...p(0, q.r), ...p(2.3, q.r * 0.7), ...p(4, q.r * 0.9));
    line('#2f7f8a', 1.4, ...p(0, q.r), ...p(2.3, q.r * 0.7));
    g.globalAlpha = 1;
  }
}
