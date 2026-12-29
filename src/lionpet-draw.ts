// 石狮子帮手的画法。是石头雕的看门狮子，和舞狮的彩狮头分开：灰石头、卷毛疙瘩、石座
import { g, RED, GOLD, INK, circ, ell, rect, line, arc, poly, sprite, swirl, put } from './gfx';
import { SP } from './sprites';
import { P, T, W, H } from './state';
import { cpPad } from './couplet-draw';
import { TAU } from './util';
import { calm } from './dom';
import { LP, lpList, type Lion } from './lionpet';

const LP_DARK = '#5f6f74',
  LP_MID = '#8b9a9f',
  LP_LIGHT = '#b6c2c4';
// awake 为假时闭着眼打盹
const lpArt = (awake: boolean) => {
  // 后腿、身子、卷尾巴
  swirl(LP_MID, 6, -23, 6, 9, -1);
  for (const s of [-1, 1]) ell(s * 16, 17, 11, 10, LP_DARK);
  ell(0, 10, 18, 17, LP_MID);
  ell(0, 12, 10, 13, LP_LIGHT);
  for (const s of [-1, 1]) {
    rect(LP_LIGHT, s * 9 - 5, 12, 10, 17, 4);
    ell(s * 9, 28, 7.5, 4.5, LP_LIGHT);
    for (const x of [-3, 0, 3]) line(LP_DARK, 1.2, s * 9 + x, 28, s * 9 + x, 31);
  }
  // 大脑袋和一圈卷毛
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5,
      x = Math.cos(a) * 21,
      y = -10 + Math.sin(a) * 19;
    circ(x, y, 7, LP_MID);
    swirl(LP_DARK, 1.6, x, y, 4.2, x < 0 ? -1 : 1);
  }
  ell(0, -8, 18, 16.5, LP_LIGHT);
  for (const s of [-1, 1]) {
    line(LP_DARK, 3, s * 13, -17, s * 3, -15);
    if (awake) {
      circ(s * 7, -10, 4.6, '#fff');
      circ(s * 6.5, -9.5, 2.8, INK);
      circ(s * 6.5 - 1, -10.5, 1, '#fff');
    } else arc(INK, 2, s * 7, -11, 4, 0.3, 2.8);
    ell(s * 12, -3, 3.4, 2.2, '#d99a8f');
  }
  ell(0, -4, 6.5, 4.5, LP_MID);
  if (awake) {
    ell(0, 3, 8, 4.8, '#4a3438');
    ell(0, 5, 4, 2.4, '#e0716a');
    poly('#fff', -6, 0, -3.5, 4, -2, 0);
    poly('#fff', 2, 0, 3.5, 4, 6, 0);
  } else arc(LP_DARK, 2, 0, -1, 6, 0.4, 2.7);
  // 石头的裂纹和青苔
  line(LP_DARK, 1.2, 11, 2, 15, 6, 13, 11);
  for (const [x, y] of [
    [-13, 3],
    [-17, 14],
    [5, -22],
  ])
    ell(x, y, 3.4, 2, '#6f9a6a');
};
SP.lionpet = sprite(62, 66, () => lpArt(true));
SP.lionnap = sprite(62, 66, () => lpArt(false));
SP.lionbase = sprite(64, 24, () => {
  rect('#6d8783', -30, -9, 60, 8, 3);
  rect('#8ea7a2', -26, -2, 52, 11, 2);
  rect('#6d8783', -31, 6, 62, 6, 2);
  for (const x of [-16, 0, 16]) swirl('#5a7470', 1.4, x, 3, 4);
});
SP.lionball = sprite(20, 20, () => {
  circ(0, 0, 8, '#e8453c');
  arc(GOLD, 1.4, -8, 0, 9, -0.75, 0.75);
  arc(GOLD, 1.4, 8, 0, 9, Math.PI - 0.75, Math.PI + 0.75);
  arc('#59d6a0', 1.4, 0, -8, 9, 0.85, Math.PI - 0.85);
  arc('#59d6a0', 1.4, 0, 8, 9, Math.PI + 0.85, -0.85);
  circ(0, 0, 2, '#fff3b0');
});

const lpHome = (l: Lion) => l.st === 'sit' || l.st === 'done';
// 石座和两座之间的门槛石：画在地上，人和妖怪踩在上面
export function lpGround() {
  const L = lpList();
  if (!L.length) return;
  if (!P.map) {
    const y = L[0].hy + 34;
    for (let i = -1; i <= 1; i++) {
      rect('#557f7a', i * 30 - 14, y - 5, 28, 11, 3);
      line('#7ea39d', 1.2, i * 30 - 9, y - 1, i * 30 + 9, y - 1);
    }
  }
  for (const l of L) {
    ell(l.hx, l.hy + 40, 34, 9, '#0f4f4988');
    put(SP.lionbase, l.hx, l.hy + 30);
  }
}
export function lpDraw(l: Lion) {
  if (lpHome(l)) {
    const snore = l.st === 'done' && !calm ? Math.sin(T * 2 + l.side) * 0.8 : 0;
    put(SP[l.st === 'sit' && l.p > 0 ? 'lionpet' : 'lionnap'], l.x, l.y - 7 + snore, 1, l.face);
    const m = Math.hypot(P.x - l.x, P.y - l.y);
    if (l.st === 'sit' && l.p > 0) arc(GOLD, 6, l.x, l.y, 46, -Math.PI / 2, -Math.PI / 2 + (l.p / LP.touch) * TAU);
    else if (m < 190) {
      // 没摸过：走近摸一摸，每只每局帮一次；摸过的：走近告诉你下局再来
      const y = l.y - 52 + (calm || l.st !== 'sit' ? 0 : Math.sin(T * 5) * 3),
        sit = l.st === 'sit';
      rect(sit ? '#fff3da' : '#dfe6e3', l.x - 40, y - 13, 80, 34, 10);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = sit ? '#8a1b22' : '#4c5f5b';
      g.font = '700 13px system-ui,"Microsoft YaHei",sans-serif';
      g.fillText(sit ? '走近摸一摸' : '下局再来', l.x, y - 2);
      g.font = '400 10px system-ui,"Microsoft YaHei",sans-serif';
      g.fillText(sit ? `每局帮 ${LP.sec} 秒` : '这局歇了', l.x, y + 12);
      g.textBaseline = 'alphabetic';
    }
    return;
  }
  // 活过来：颠着走，扑起来走抛物线，落地一扁
  const q = l.act === 'jump' ? l.at / LP.jump.t : 0,
    up = l.act === 'jump' ? Math.sin(Math.min(1, q) * Math.PI) * 62 : calm ? 0 : Math.abs(Math.sin(T * 9 + l.side)) * 6,
    squash = T - l.land < 0.16 ? 0.3 : 0,
    rot = l.act === 'ram' ? 0.28 : l.act || calm ? 0 : Math.sin(T * 9 + l.side) * 0.08;
  ell(l.x, l.y + 30, 24 - up * 0.1, 7, '#0f4f4988');
  g.save();
  g.translate(l.x, l.y + 30);
  g.scale(1 + squash, 1 - squash);
  put(SP.lionpet, 0, -32 - up, 1, l.face, rot * l.face);
  put(SP.lionball, l.face * 2, -68 - up - (calm ? 0 : Math.abs(Math.sin(T * 6)) * 7), 1, 1, T * 4);
  g.restore();
  // 脚下一条剩余时间
  if (l.st === 'help') {
    rect('#06302d', l.x - 22, l.y + 38, 44, 5, 2);
    rect(LP_LIGHT, l.x - 21, l.y + 39, 42 * Math.max(0, 1 - l.t / LP.sec), 3, 1);
  }
  if (l.act === 'ram')
    for (const d of [-10, 4, 18]) line('#e9f2eecc', 2.5, l.x - l.face * 34, l.y + d, l.x - l.face * 58, l.y + d);
}
// 走远了找不到家：屏幕边上一个小狮子头指着门口，两只都摸过就不指了；打年兽时让位给机关
export const lpFar = (): Lion | null => {
  if (P.nian) return null;
  let o: Lion | null = null,
    d = 1e9;
  for (const l of lpList()) {
    const m = Math.hypot(l.x - P.x, l.y - P.y);
    if (l.st === 'sit' && m < d) [o, d] = [l, m];
  }
  return o && (Math.abs(o.x - P.x) > W / 2 + 20 || Math.abs(o.y - P.y) > H / 2 + 30) ? o : null;
};
// 不一直挂着：刚走出门口亮一次，血少了该叫帮手时再亮一次，每次几秒
export function lpTip() {
  const l = lpFar(),
    s = (P.lpTip ||= { until: 0, far: false, low: false, next: 0 }),
    low = P.hp < P.mhp * LP.tipHp;
  if (l && !s.far) s.until = T + LP.tipSec;
  if (l && low && !s.low && T >= s.next) {
    s.until = T + LP.tipSec;
    s.next = T + LP.tipGap;
  }
  s.far = !!l;
  s.low = low;
  return l && T < s.until ? l : null;
}
export function lpEdge(sign: number) {
  const l = lpTip();
  if (!l) return;
  const dx = (l.x - P.x) * sign,
    dy = (l.y - P.y) * sign,
    // 竖屏手机顶上有两排按钮，往下让一让
    k = Math.min(
      (W / 2 - 46 - cpPad()) / Math.abs(dx || 1),
      (H / 2 - (dy < 0 && W < H ? 205 : 90)) / Math.abs(dy || 1),
    ),
    x = W / 2 + dx * k,
    y = H / 2 + dy * k,
    left = P.lpTip.until - T;
  g.save();
  g.globalAlpha = Math.min(1, left * 2, (LP.tipSec - left) * 4 + 0.2);
  g.save();
  g.translate(x, y);
  circ(0, 0, 25, '#4c5f66');
  circ(0, 0, 22, '#ffe9a8');
  g.rotate(Math.atan2(dy, dx));
  poly('#ffe9a8', 27, -9, 39, 0, 27, 9);
  g.restore();
  put(SP.lionpet, x, y + 1, 0.55);
  g.restore();
}
// 被压扁的小怪：脚下为轴压扁。返回真表示画完贴纸要 restore
export function lpFlat(e) {
  if (!(T - e.flat < 0.45)) return false;
  g.save();
  g.translate(e.x, e.y + e.r);
  g.scale(1.3, 0.55);
  g.translate(-e.x, -e.y - e.r);
  return true;
}
