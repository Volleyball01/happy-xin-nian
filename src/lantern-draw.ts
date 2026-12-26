// 元宵大巡游的画面：夜空、翘檐小楼和彩门、挂灯、路灯、队伍。街景先画成贴图，一段一段接起来；每帧只贴图。
// 这局剪的窗花贴在彩门和楼上的大灯笼上。画面里的随机全用 hash。
import { heroKey } from './roles';
import { rigDraw, rigWarm } from './hero-rig';
import { qualNow } from './quality-ui';
import { lfRoleTail } from './roles-draw';
import { W, H, S, P } from './state';
import { calm, touch } from './dom';
import { clamp, hash, TAU } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp, fontIn } from './gfx';
import { SP } from './sprites';
import { fwDraw } from './lights';
import { WP, PS } from './data-gear';
import { parMember, parLantern } from './parade-draw';
import { LANTERN, lfArea, lfLampAt, lfHead } from './lantern';

// 没剪过窗花时用的团花
SP.tuanhua = sprite(
  120,
  120,
  () => {
    circ(0, 0, 58, '#cb2028');
    arc(GOLD, 3, 0, 0, 54, 0, TAU);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ell(Math.cos(a) * 33, Math.sin(a) * 33, 15, 8, '#ffd466', a);
      ell(Math.cos(a) * 31, Math.sin(a) * 31, 8, 3.5, '#cb2028', a);
      circ(Math.cos(a + TAU / 16) * 45, Math.sin(a + TAU / 16) * 45, 4.5, '#ffd466');
    }
    circ(0, 0, 17, '#ffd466');
    g.fillStyle = '#cb2028';
    g.font = '700 22px "Ma Shan Zheng",KaiTi,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('福', 0, 1);
    g.textBaseline = 'alphabetic';
  },
  0,
);
// 这局剪的窗花（画布或贴纸都行），没剪过就用团花
export const lfCuts = (): CanvasImageSource[] => {
  const l = (P.pc?.pics || []).map(q => q.pic);
  return l.length ? l : [SP.tuanhua.n];
};

const lfRoof = (x: number, y: number, w: number) => {
  poly('#1d4f4a', x - w / 2 - 18, y - 4, x - w / 2 + 12, y - 30, x + w / 2 - 12, y - 30, x + w / 2 + 18, y - 4);
  poly('#1d4f4a', x - w / 2 - 18, y - 4, x - w / 2 - 24, y - 20, x - w / 2 - 2, y - 14);
  poly('#1d4f4a', x + w / 2 + 18, y - 4, x + w / 2 + 24, y - 20, x + w / 2 + 2, y - 14);
  rect('#2f7a70', x - w / 2 - 8, y - 6, w + 16, 7, 3);
  for (let i = x - w / 2 + 2; i < x + w / 2; i += 14) rect('#14403c', i, y - 28, 4, 22, 2);
  rect(GOLD, x - w / 2 + 8, y - 34, w - 16, 5, 2);
};
const LF_SEG = 640;
// 街景一段：左边一座小楼，右边一座彩门。高度按屏幕定
function lfSegment(h: number, n: number) {
  return texOf(LF_SEG, h, Math.min(S, 2), () => {
    const b = h / 2,
      k = Math.min(1, (h - 40) / 200);
    g.save();
    g.translate(0, b);
    g.scale(1, k);
    // 小楼
    rect('#5b2a2a', -300, -140, 260, 140, 4);
    lfRoof(-170, -140, 270);
    for (const x of [-290, -68]) rect(RED, x, -138, 14, 138, 3);
    for (const x of [-262, -130]) {
      rect('#ffcf77', x, -110, 58, 70, 8);
      rect('#8a1c22', x - 3, -113, 64, 6, 2);
      arc('#8a4b2a', 3, x + 29, -75, 20, 0, TAU);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        line('#8a4b2a', 2, x + 29, -75, x + 29 + Math.cos(a) * 28, -75 + Math.sin(a) * 33);
      }
      circ(x + 29, -75, 6, RED);
    }
    rect('#3d1c14', -188, -84, 40, 84, 16);
    circ(-156, -44, 3, GOLD);
    // 彩门：两根红柱，翘檐顶，中间挂匾
    for (const x of [62, 268]) {
      rect(RED, x - 9, -170, 18, 170, 3);
      rect(GOLD, x - 14, -8, 28, 8, 2);
    }
    rect('#8a1c22', 40, -150, 250, 46, 6);
    line(GOLD, 3, 50, -143, 280, -143, 280, -111, 50, -111, 50, -143);
    lfRoof(165, -170, 230);
    lfRoof(165, -196, 130);
    g.fillStyle = '#ffe9a8';
    g.font = '400 30px "Ma Shan Zheng",KaiTi,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(['元宵灯会', '五谷丰登', '万事如意'][n], 165, -127);
    g.textBaseline = 'alphabetic';
    for (const x of [78, 100, 230, 252]) parLantern(x, -84, 11);
    g.restore();
  });
}
function lfSkyTex() {
  return texOf(W, H, 1, () => {
    const l = g.createLinearGradient(0, -H / 2, 0, H / 2);
    l.addColorStop(0, '#141a4a');
    l.addColorStop(0.35, '#3a2466');
    l.addColorStop(0.55, '#7a2f55');
    l.addColorStop(1, '#3a1420');
    g.fillStyle = l;
    g.fillRect(-W / 2, -H / 2, W, H);
    for (let i = 0; i < 70; i++)
      circ((hash(i, 1) - 0.5) * W, -H / 2 + hash(i, 2) * H * 0.3, 0.7 + hash(i, 3), '#fff6d8aa');
    // 元宵的圆月亮
    const mx = W * 0.32,
      my = -H * 0.35,
      r = Math.min(W, H) * 0.075;
    circ(mx, my, r * 1.7, '#fff3c41c');
    circ(mx, my, r * 1.3, '#fff3c428');
    circ(mx, my, r, '#fff2bf');
    circ(mx - r * 0.3, my - r * 0.2, r * 0.22, '#f3dc9a88');
    circ(mx + r * 0.3, my + r * 0.3, r * 0.14, '#f3dc9a88');
  });
}
function lfGroundTex() {
  return texOf(240, 240, Math.min(S, 2), () => {
    g.fillStyle = '#6a4a55';
    g.fillRect(-120, -120, 240, 240);
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 4; i++) {
        const x = -120 + i * 80 + (j % 2) * 40,
          y = -120 + j * 40;
        rect(hash(i & 3, j) < 0.5 ? '#7a5862' : '#745360', x + 1.5, y + 1.5, 77, 37, 4);
      }
  });
}
// 街边低处的栏杆和灯市摊子
function lfFrontTex() {
  return texOf(320, 120, Math.min(S, 2), () => {
    g.fillStyle = '#2a0f18';
    g.fillRect(-160, 0, 320, 60);
    for (let x = -150; x < 160; x += 40) rect('#8a1c22', x, -14, 9, 46, 3);
    rect('#b5232c', -160, -10, 320, 7, 2);
    rect('#b5232c', -160, 12, 320, 7, 2);
    for (const x of [-105, 55]) {
      poly('#c9252d', x - 44, 24, x, -2, x + 44, 24);
      for (let i = -2; i <= 2; i++) circ(x + i * 17, 25, 8.5, i % 2 ? PAPER : RED);
      parLantern(x, 40, 9);
    }
  });
}
function lfStringTex() {
  return texOf(320, 90, Math.min(S, 2), () => {
    g.strokeStyle = '#2a0f18';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-160, -38);
    g.quadraticCurveTo(0, 14, 160, -38);
    g.stroke();
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5,
        x = -160 + u * 320,
        y = -38 + 104 * u * (1 - u);
      circ(x, y + 14, 20, '#ffb45c26');
      parLantern(x, y + 14, 12);
    }
  });
}
// 路灯：没点的也是红灯笼，点亮了发金光
const lfLampArt = (on: boolean) =>
  sprite(46, 96, () => {
    rect('#5a2f16', -3, -16, 6, 60, 2);
    rect('#3d1c14', -12, 40, 24, 7, 3);
    rect(GOLD, -9, -42, 18, 6, 2);
    ell(0, -25, 18, 15, on ? '#ff5a3a' : '#a8222a');
    ell(0, -25, 9, 15, on ? '#ffd35e' : '#c9353a');
    ell(0, -25, 3, 15, on ? '#fff3c4' : '#a8222a');
    rect(GOLD, -9, -13, 18, 6, 2);
    for (const x of [-4, 0, 4]) line(on ? '#ffd35e' : '#c98a1f', 1.6, x, -7, x, 2);
  });
const LF_LAMP = [lfLampArt(false), lfLampArt(true)];
// Boss 花车的车台
const LF_CART = sprite(150, 62, () => {
  rect('#8a4b2a', -62, -2, 124, 18, 6);
  poly(RED, -68, -14, 68, -14, 60, 4, -60, 4);
  line(GOLD, 3, -66, -12, 66, -12);
  for (let i = -4; i <= 4; i++) ell(i * 14, 4, 7, 9, i % 2 ? '#ffd35e' : '#f7b7c0');
  for (const x of [-42, 42]) {
    circ(x, 17, 11, '#5a2f16');
    circ(x, 17, 7, '#b5733f');
    circ(x, 17, 3, GOLD);
  }
});
// 年兽身上的大红花和绸带
export const lfBow = sprite(70, 46, () => {
  poly(RED, -4, 2, -30, -12, -26, 14);
  poly(RED, 4, 2, 30, -12, 26, 14);
  poly('#e8453c', -3, 6, -18, 22, -6, 20);
  poly('#e8453c', 3, 6, 18, 22, 6, 20);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    circ(Math.cos(a) * 10, 2 + Math.sin(a) * 10, 7, '#c9252d');
  }
  circ(0, 2, 9, '#e8453c');
  circ(0, 2, 4.5, GOLD);
});

let lfKey = '',
  lfTex: Record<string, ReturnType<typeof texOf>> = {};
function lfBake() {
  const key = [W | 0, H | 0, S, fontIn('元宵灯会五谷丰登万事如意福')].join();
  if (key === lfKey) return;
  lfKey = key;
  const a = lfArea();
  lfTex = {
    sky: lfSkyTex(),
    seg0: lfSegment(Math.round(a.top * 0.72), 0),
    seg1: lfSegment(Math.round(a.top * 0.72), 1),
    seg2: lfSegment(Math.round(a.top * 0.72), 2),
    ground: lfGroundTex(),
    front: lfFrontTex(),
    string: lfStringTex(),
  };
}
const lfText = (s: string, x: number, y: number, z: number, c = '#fff3da', brush = true) => {
  g.font = brush ? `400 ${z}px "Ma Shan Zheng",KaiTi,serif` : `700 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = z * 0.18;
  g.strokeStyle = '#5c0d12';
  g.strokeText(s, x, y);
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
};

function lfHero(s) {
  const bob = s.walk && !calm ? -Math.abs(Math.sin(s.walk * 14)) * 5 : 0,
    t = s.t,
    wp = Object.keys(P.wp || {}),
    ps = Object.keys(P.ps || {});
  ell(s.x, s.y + 40, 24, 8, '#0c3d3999');
  circ(s.x, s.y, 52, '#ffd35e22');
  // 整套装备绕着走：外圈武器，内圈宝物
  const ring = (list: string[], r: number, k: number, speed: number, evo: boolean, behind: boolean) =>
    list.forEach((key, i) => {
      const a = (i / list.length) * TAU + (calm ? 0 : t * speed),
        y = Math.sin(a) * r * 0.42;
      if (y < 0 !== behind || !SP[key]?.n) return;
      const x = s.x + Math.cos(a) * r,
        yy = s.y + y - 4;
      if (evo && P.evo?.[key]) circ(x, yy, 17, '#ffd35e66');
      put(SP[key], x, yy, k);
    });
  for (const behind of [true, false]) {
    ring(
      ps.filter(k => k in PS),
      46,
      0.5,
      -0.7,
      false,
      behind,
    );
    ring(
      wp.filter(k => k in WP),
      74,
      0.8,
      0.9,
      true,
      behind,
    );
    if (behind) lfRoleTail(s);
    if (!behind) continue;
    const k = heroKey(),
      show = { ph: s.gait % 1, face: s.face, mood: 'happy' as const };
    rigWarm(k, qualNow() >= 2);
    if (!rigDraw(k, s, 1.3, { show })) put(SP[k][s.walk ? ((s.walk * 9) | 0) % 2 : 0], s.x, s.y + bob, 1.3, s.face);
  }
}
function lfMember(k: string, x: number, y: number, t: number, i: number) {
  if (k === 'rival') {
    ell(x, y + 34, 24, 8, '#0c3d3977');
    put(SP.rival[((t * 5) | 0) % 2], x, y + (calm ? 0 : -Math.abs(Math.sin(t * 7)) * 5), 1.15);
    return;
  }
  if (k === 'xi' || k === 'king' || k === 'poor4') {
    // 打过的 Boss 变成憨憨的彩灯花车
    const bob = calm ? 0 : Math.sin(t * 3 + i) * 3;
    ell(x, y + 40, 70, 10, '#0c3d3977');
    circ(x, y - 30 + bob, 66, '#ffb45c2a');
    put(SP[k], x, y - 26 + bob, Math.min(1, 108 / SP[k].w), 1, calm ? 0 : Math.sin(t * 2.4 + i) * 0.05);
    put(LF_CART, x, y + 14);
    for (const d of [-1, 1]) {
      line('#8a4b2a', 3, x + d * 66, y + 6, x + d * 66, y - 48);
      parLantern(x + d * 66, y - 44, 11);
    }
    return;
  }
  if (k === 'boss' || k === 'boss2') {
    const hop = calm ? 0 : -Math.abs(Math.sin(t * 5)) * 8,
      z = Math.min(1.1, 190 / SP[k].w);
    ell(x, y + 42, 78, 12, '#0c3d3977');
    put(SP[k], x, y - 26 + hop, z, 1, calm ? 0 : Math.sin(t * 5) * 0.05);
    put(lfBow, x + 6, y + 8 + hop, 1.25);
    parLantern(x + SP[k].w * z * 0.42, y + 6 + hop, 11);
    return;
  }
  parMember(k, x, y, t, i, 1, 1.12);
}

export function lfDraw() {
  const s = P.lf,
    a = lfArea(),
    t = s.t,
    cam = t * LANTERN.scroll,
    k = W / innerWidth;
  lfBake();
  stamp(g, lfTex.sky, W / 2, H / 2);
  // 天上的烟花
  const list = [];
  for (let i = 0; i < 40; i++) {
    const age = t - 0.4 - i * (calm ? 1.6 : 0.75);
    if (age < -0.4 || age > 1.9) continue;
    list.push({
      x: W * (0.1 + 0.8 * ((i * 0.618) % 1)),
      y: H * (0.06 + 0.16 * hash(i, 3)),
      t: age,
      c: i % 4,
      r: Math.min(W, H) * (0.12 + 0.08 * hash(i, 5)),
      w: i % 3,
      s: i,
    });
  }
  if (list.length) fwDraw(list);
  // 地面
  for (let x = -(cam % 240); x < W; x += 240)
    for (let y = a.top - 20; y < H; y += 240) stamp(g, lfTex.ground, x + 120, y + 120);
  // 街边的楼和彩门，贴上窗花
  const cuts = lfCuts(),
    seg = lfTex.seg0,
    k2 = Math.min(1, (seg.h - 40) / 200),
    base = a.top - 18;
  for (let i = Math.floor(cam / LF_SEG); i * LF_SEG - cam < W; i++) {
    const x = i * LF_SEG - cam + LF_SEG / 2;
    stamp(g, lfTex['seg' + (i % 3)], x, base - seg.h / 2);
    // 彩门正中一张大的，小楼两扇门上各一张
    const pic = (j: number) => cuts[(i * 3 + j) % cuts.length],
      sway = calm ? 0 : Math.sin(t * 1.4 + i) * 0.04;
    for (const [dx, dy, r, j] of [
      [165, -68, 34, 0],
      [-233, -75, 23, 1],
      [-101, -75, 23, 2],
    ]) {
      const y = base + dy * k2;
      g.save();
      g.translate(x + dx, y);
      if (!j) {
        line(INK, 2, 0, -r - 8, 0, -r);
        g.rotate(sway);
        circ(0, 0, r * 1.5, '#ffd35e40');
      }
      ell(0, 0, r * 1.14, r * 1.14 * k2, '#ffe9b0'); // 透着光的灯面，红窗花才看得清
      g.drawImage(pic(j), -r, -r * k2, r * 2, r * 2 * k2);
      g.restore();
    }
  }
  for (let x = -((cam * 1.15) % 320); x < W; x += 320) stamp(g, lfTex.string, x + 160, a.top * 0.17 + 45);
  // 路灯、队伍和自己按前后排着画
  const items: [number, () => void][] = [];
  const first = Math.max(0, Math.floor((cam - 100 - LANTERN.lamp0) / LANTERN.lamp));
  for (let i = first; i < first + W / LANTERN.lamp + 4; i++) {
    const q = lfLampAt(i),
      x = q.x - cam,
      on = s.lit[i];
    items.push([
      q.y - 30,
      () => {
        if (on) circ(x, q.y - 52, 40 + (calm ? 0 : Math.sin(t * 5 + i) * 3), '#ffc25c3a');
        ell(x, q.y + 6, 16, 5, '#0c3d3966');
        put(LF_LAMP[on ? 1 : 0], x, q.y - 42);
      },
    ]);
  }
  const head = lfHead();
  s.col.forEach((q, i) => {
    const x = head - q.off;
    if (x > -130 && x < W + 130) items.push([a.mid, () => lfMember(q.k, x, a.mid, t, i)]);
  });
  items.push([s.y, () => lfHero(s)]);
  items.sort((p, q) => p[0] - q[0]);
  for (const [, f] of items) f();
  for (let x = -((cam * 1.3) % 320); x < W; x += 320) stamp(g, lfTex.front, x + 160, Math.max(a.bot + 76, H - 36));
  // 碰亮的灯放一朵小烟花
  const bursts = [];
  for (const key in s.lit) {
    const i = +key,
      age = t - s.lit[i],
      q = lfLampAt(i);
    if (age < 1.5) bursts.push({ x: q.x - cam, y: q.y - 96, t: age, c: i % 4, r: 62, w: i % 3, s: i });
  }
  if (bursts.length) fwDraw(bursts);
  // 字
  const z = Math.min(W / 8, H * 0.08),
    ty = a.top * 0.17 + 92;
  if (t < 5) {
    g.globalAlpha = clamp(Math.min(t * 2, (5 - t) * 2), 0, 1);
    // 竖屏的右上角有声音和暂停两个按钮，标题放低一点
    const y0 = H > W ? H * 0.245 : Math.min(ty, H * 0.19);
    lfText('元宵大巡游', W / 2, y0, z, '#ffe9a8');
    lfText(touch ? '拖动逛一逛，碰灯会亮' : '方向键逛一逛，碰灯会亮', W / 2, y0 + z * 0.95, 14 * k, '#fff', false);
    g.globalAlpha = 1;
  }
  if (t >= LANTERN.skipAfter) rect('#2a0f18cc', W / 2 - 92 * k, H - 27 * k, 184 * k, 24 * k, 12 * k);
  if (t >= LANTERN.skipAfter)
    lfText(
      P.lf.t - P.lf.ask < LANTERN.twice ? '再点一下就跳过' : touch ? '连点两下跳过' : '连点两下或按空格跳过',
      W / 2,
      H - 14 * k,
      13 * k,
      '#fff',
      false,
    );
  const fade = Math.max(1 - t / LANTERN.fade, (t - (LANTERN.sec - LANTERN.fade)) / LANTERN.fade);
  if (fade > 0) {
    g.globalAlpha = Math.min(1, fade);
    g.fillStyle = '#3a1420';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
}
