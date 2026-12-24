// 隔壁村的狮子怎么画：黑面白须的狮头、抢圈的进度、头顶的话。只看状态，不改玩法，不用随机数。
import { W, H, P, T } from './state';
import { TAU, clamp } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, swirl } from './gfx';
import { SP } from './sprites';
import { pcBusy } from './papercut';
import { RIV, type Lion } from './rival';

// 两帧走路。徒弟穿灰布，师父披银边黑被
const rivArt = (young: boolean) =>
  [3, -3].map(k =>
    sprite(64, 72, () => {
      const coat = young ? '#4d5b66' : '#23262e',
        trim = young ? '#9fc4c9' : '#fff';
      // 腿和身上的狮被
      line(trim, 8, -8, 18, -9 + k, 28);
      line(trim, 8, 8, 18, 9 + k, 28);
      rect(RED, -16 + k, 26, 13, 6, 2);
      rect(RED, 3 + k, 26, 13, 6, 2);
      rect(coat, -16, 4, 32, 18, 8);
      for (const x of [-12, -4, 4, 12]) circ(x, 21, 4, trim);
      for (const x of [-9, 0, 9]) circ(x, 12, 2.2, GOLD);
      // 一圈白鬃，黑脸
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.94 + (i / 12) * 1.12);
        circ(Math.cos(a) * 23, -9 + Math.sin(a) * 20, 5.4, i % 2 ? '#dfe5e8' : '#fff');
      }
      circ(0, -9, 21, coat);
      poly('#dfe5e8', -21, -19, -19, -33, -8, -26);
      poly('#dfe5e8', 21, -19, 19, -33, 8, -26);
      poly(RED, -18, -22, -17, -29, -11, -25);
      poly(RED, 18, -22, 17, -29, 11, -25);
      // 独角和额前的镜子
      poly(young ? '#9fc4c9' : GOLD, -4, -27, 0, -37, 4, -27);
      circ(0, -23, 4.6, '#cfeef5');
      arc(GOLD, 1.8, 0, -23, 4.6, 0, 7);
      // 白眉、圆眼
      for (const s of [-1, 1]) {
        line('#fff', 4.6, s * 16, -17, s * 10, -20.5, s * 4.5, -17);
        circ(s * 9, -10, 6.4, '#fff');
        circ(s * 9 + 1.4, -10, 3.2, INK);
        circ(s * 9 + 2.4, -11.2, 1.1, '#fff');
        swirl('#8d9aa0', 1.7, s * 16.5, -1, 3.4, s);
      }
      ell(1, -2.5, 5.4, 3.6, RED);
      circ(-1, -3.6, 1.1, '#fff');
      rect('#7a0f18', -11, 2, 22, 7, 3.5);
      rect('#fff', -8, 2, 16, 2.8);
      // 长长的白须，徒弟还没长胡子
      if (young) for (const x of [-6, 0, 6]) circ(x, 11, 2.4, '#dfe5e8');
      else {
        poly('#fff', -13, 7, 13, 7, 9, 19, 4, 16, 0, 25, -4, 16, -9, 19);
        for (const x of [-6, 0, 6]) line('#c3ccd1', 1.4, x, 9, x * 0.7, 17);
      }
    }),
  );
SP.rival = rivArt(false);
SP.rivalKid = rivArt(true);

const rivFont = (n: number) => `400 ${n}px "Ma Shan Zheng",KaiTi,"Microsoft YaHei",serif`;
function rivBubble(s: string, x: number, y: number, a: number) {
  if (a <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, a);
  g.font = rivFont(20);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = (Number.isFinite(g.measureText(s).width) ? g.measureText(s).width : s.length * 20) + 22;
  poly(INK, x - 9, y - 2, x + 9, y - 2, x, y + 12);
  const tip = x;
  x = clamp(x, P.x - W / 2 + w / 2 + 8, P.x + W / 2 - w / 2 - 8); // 别伸出画面
  y = Math.max(y, P.y - H / 2 + 88);
  rect(INK, x - w / 2 - 2.5, y - 32.5, w + 5, 35, 11);
  rect(PAPER, x - w / 2, y - 30, w, 30, 9);
  poly(PAPER, tip - 6, y - 2, tip + 6, y - 2, tip, y + 7);
  g.fillStyle = INK;
  g.fillText(s, x, y - 14);
  g.restore();
}

// 地面层：抢圈的进度。金色是你，黑白是它
export function rivalGround() {
  const s = P.rv,
    o = s?.o;
  if (!s || pcBusy()) return;
  for (const a of s.L) if (a.st !== 'jump' && a.st !== 'out') ell(a.x, a.y + 33 * a.z, 22 * a.z, 7 * a.z, '#0f4f4999');
  for (const a of s.L)
    if (a.st === 'help') {
      // 来帮忙的脚下有一圈光，人堆里也找得到
      g.globalAlpha = 0.3 + 0.12 * Math.sin(T * 6);
      ell(a.x, a.y + 30, 46, 20, '#fff3c4');
      g.globalAlpha = 1;
      arc(GOLD, 3, a.x, a.y + 4, 44, T * 3, T * 3 + 4.4);
    }
  if (!o) return;
  if (o.q > 0) {
    const e = -Math.PI / 2 - (o.q / RIV.need) * TAU;
    arc(INK, 13, o.x, o.y, RIV.ring, e, -Math.PI / 2);
    arc('#fff', 5, o.x, o.y, RIV.ring, e, -Math.PI / 2);
  }
  const t = o.lead === 1 ? '它在抢！快回圈里' : o.lead === 2 ? '翻滚撞它出圈！' : '';
  if (!t) return;
  g.font = rivFont(21);
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = 5;
  g.strokeStyle = o.lead === 1 ? RED : INK;
  g.strokeText(t, o.x, o.y + RIV.ring + 30);
  g.fillStyle = '#fff';
  g.fillText(t, o.x, o.y + RIV.ring + 30);
}

// 和妖怪、玩家一起按前后排着画
export function rivalDraw(a: Lion) {
  const sp = SP[a.i ? 'rivalKid' : 'rival'][a.walk ? ((a.walk * 9) | 0) % 2 : 0],
    q = clamp(a.t / 0.75, 0, 1);
  let y = a.y,
    rot = 0,
    k = a.z;
  if (a.st === 'jump' || a.st === 'out') {
    // 翻墙：一道弧线，落地前翻个身
    y -= Math.sin(q * Math.PI) * 130;
    rot = -a.face * (1 - q) * TAU * (a.st === 'jump' ? 1 : 0);
    if (a.t < 0) return;
  } else if (a.st === 'ko') {
    const f = clamp(a.t / 0.55, 0, 1);
    y -= Math.sin(f * Math.PI) * 46;
    rot = f < 1 ? f * TAU * 2 : 0.35 * Math.sin(a.t * 7);
  } else if (a.st === 'bow')
    // 叼着青菜晃三下头
    rot = Math.sin(clamp((a.t - 0.2) / 1.8, 0, 1) * TAU * 3) * 0.32;
  else if (a.wind > 0) {
    rot = -a.face * 0.28 + Math.sin(T * 60) * 0.05;
    k *= 0.94;
  } else if (a.lunge > 0) rot = a.face * 0.35;
  else if (a.st === 'stuck') rot = Math.sin(a.t * 22) * 0.12;
  else rot = Math.sin(a.walk * 14) * 0.07 + (a.hit > 0 ? a.face * (a.hit / 0.2) * 0.4 : 0);
  y -= a.walk ? Math.abs(Math.sin(a.walk * 14)) * 4 : 0;
  put(sp, a.x, y, k, a.face, rot);
  if (a.st === 'bow') {
    g.save();
    g.translate(a.x, y);
    g.rotate(rot);
    put(SP.cai, a.face * 6, 10, 0.55);
    g.restore();
  }
  if (a.st === 'ko' && a.t > 0.5)
    for (let i = 0; i < 3; i++) {
      const c = T * 6 + i * 2.1;
      circ(a.x + Math.cos(c) * 20 * a.z, y - 42 * a.z + Math.sin(c) * 5, 3.6, '#ffdf5e');
    }
  if (a.hit > 0) {
    const w = T * 9;
    g.globalAlpha = a.hit / 0.2;
    arc('#fff', 5, a.x, a.y, 48 * a.z, w, w + 2.2);
    g.globalAlpha = 1;
  }
  if (a.wind > 0) {
    g.font = rivFont(34);
    g.textAlign = 'center';
    g.lineWidth = 6;
    g.strokeStyle = RED;
    g.strokeText('！', a.x + 4, a.y - 50 * a.z);
    g.fillStyle = '#fff';
    g.fillText('！', a.x + 4, a.y - 50 * a.z);
  }
}
// 头顶的话画在妖怪上面
export function rivalTop() {
  const s = P.rv;
  if (!s || pcBusy()) return;
  for (const a of s.L as Lion[]) {
    if (a.t < 0) continue;
    const y = a.y - 48 * a.z;
    if (a.st === 'stuck' && !(a.say && a.say.t < 1.2)) {
      const left = RIV.save - s.grab.filter(e => e.hp <= 0).length;
      rivBubble(`搭把手！帮我打跑 ${Math.max(1, left)} 只`, a.x, y - 6, 1);
    } else if (a.say) rivBubble(a.say.s, a.x, y - 6, Math.min(a.say.t * 8, (2.6 - a.say.t) * 4));
  }
}
