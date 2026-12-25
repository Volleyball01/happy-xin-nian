// 随机事件的绘制：红包雨、绿皮火车、红座机、灯谜小灯笼、回电卡片。静态部分先画成贴图。只看状态，不改玩法，不用随机数。
import { W, H, P, OB, T } from './state';
import { mapNow } from './map';
import { TAU, clamp } from './util';
import { g, RED, GOLD, PAPER, INK, circ, ell, rect, poly, line, arc, put, sprite, texOf, stamp } from './gfx';
import { SP } from './sprites';
import { HAP, HAPS, RAIN, TRAIN, PHONE, CALLS, STREAK } from './happen';
import { popsTop, thiefTop, huScreen } from './happen2-draw';
import { sweetTop } from './happen4-draw';

const hapFont = (n: number) => `400 ${n}px "Ma Shan Zheng",KaiTi,"Microsoft YaHei",serif`;
function hapText(s: string, x: number, y: number, n: number, c: string, edge?: string) {
  g.font = hapFont(n);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = n / 5;
    g.lineJoin = 'round';
    g.strokeText(s, x, y);
  }
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.textBaseline = 'alphabetic';
}

// ---------- 提前画好的贴图 ----------
SP.hongbao = sprite(30, 40, () => {
  rect('#d92b2f', -14, -19, 28, 38, 4);
  poly('#b01f26', -14, -15, 0, -1, 14, -15, 14, -19, -14, -19);
  line(GOLD, 1.5, -14, -15, 0, -1, 14, -15);
  circ(0, 0, 8, GOLD);
  hapText('福', 0, 1, 12, '#b01f26');
});
// 一挂小鞭炮捆在红包上
SP.hbBang = sprite(36, 46, () => {
  rect('#d92b2f', -13, -15, 26, 34, 4);
  circ(0, 2, 7, GOLD);
  hapText('福', 0, 3, 11, '#b01f26');
  for (const x of [-12, 12]) {
    rect('#ff6a55', x - 4, -12, 8, 22, 3);
    rect('#ffd23f', x - 4, -12, 8, 4, 1);
    rect('#ffd23f', x - 4, 6, 8, 4, 1);
  }
  line('#3a1416', 2, -12, -12, -2, -21, 4, -18);
});
const lampSmall = (on: boolean) =>
  sprite(26, 36, () => {
    line(GOLD, 2, 0, -17, 0, -12);
    ell(0, 0, 12, 11, on ? '#ff4a30' : '#9c4440');
    ell(0, 0, 7, 11, on ? '#ff8a4a' : '#ab524c');
    ell(0, 0, 2.5, 11, on ? '#ffd27a' : '#b96159');
    rect(on ? GOLD : '#b9914a', -7, -13, 14, 4, 2);
    rect(on ? GOLD : '#b9914a', -7, 9, 14, 4, 2);
    for (const x of [-3, 0, 3]) line(on ? '#ffd23f' : '#9c4440', 1.5, x, 13, x, 18);
  });
SP.hlOn = lampSmall(true);
SP.hlOff = lampSmall(false);
// 红色转盘座机（听筒单独画，响的时候会跳）
const HAP_PHONE_BODY = sprite(48, 34, () => {
  poly('#c9252d', -22, 15, -17, -6, 17, -6, 22, 15);
  rect('#8f1a22', -23, 12, 46, 5, 2);
  rect('#8f1a22', -15, -12, 5, 8, 1);
  rect('#8f1a22', 10, -12, 5, 8, 1);
  circ(0, 4, 10, PAPER);
  for (let i = 0; i < 8; i++) circ(Math.cos((i / 8) * TAU) * 7, 4 + Math.sin((i / 8) * TAU) * 7, 1.6, '#8f1a22');
  circ(0, 4, 3, GOLD);
});
const HAP_PHONE_HAND = sprite(56, 18, () => {
  g.strokeStyle = '#c9252d';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-20, 3);
  g.quadraticCurveTo(0, -12, 20, 3);
  g.stroke();
  ell(-20, 3, 8, 5.5, '#b01f26');
  ell(20, 3, 8, 5.5, '#b01f26');
  line(GOLD, 1.5, -9, -4, 9, -4);
});
// 图鉴和面板用的整机
SP.phone = sprite(60, 58, () => {
  g.drawImage(HAP_PHONE_BODY.n, -29, -12, HAP_PHONE_BODY.w, HAP_PHONE_BODY.h);
  g.drawImage(HAP_PHONE_HAND.n, -33, -24, HAP_PHONE_HAND.w, HAP_PHONE_HAND.h);
});
// 小木桌：红桌围，带回纹边
const HAP_TABLE = sprite(78, 46, () => {
  rect('#6b3318', -32, -8, 7, 30, 2);
  rect('#6b3318', 25, -8, 7, 30, 2);
  rect('#a85b2c', -38, -18, 76, 11, 3);
  rect('#c97a40', -38, -18, 76, 4, 2);
  poly('#c9252d', -24, -8, 24, -8, 22, 12, 0, 18, -22, 12);
  line(GOLD, 2, -22, -3, 22, -3);
  for (const x of [-12, 0, 12]) line(GOLD, 1.5, x - 3, 2, x + 3, 2, x + 3, 8, x - 1, 8, x - 1, 5);
});

// 车头和车厢的长度
export const TRAIN_ART = { loco: 190, car: 176 };
// 绿皮车厢。原点在正中，车轮在下沿
const HAP_CAR = texOf(TRAIN_ART.car, 112, 2, () => {
  const w = TRAIN_ART.car - 8;
  rect('#1f3d2a', -w / 2 - 4, 18, w + 8, 12, 3); // 底盘
  for (const x of [-60, -36, 36, 60]) {
    circ(x, 34, 11, '#2a2a2e');
    circ(x, 34, 4, '#9a9a9a');
  }
  rect('#2f6b42', -w / 2, -40, w, 62, 9);
  rect('#24523a', -w / 2, -48, w, 12, 6); // 车顶
  rect('#f2c53d', -w / 2, -32, w, 4);
  rect('#f2c53d', -w / 2, 5, w, 6);
  for (const x of [-62, -34, -6, 22]) {
    rect('#f2c53d', x - 1.5, -23, 23, 24, 3);
    rect('#ffe6b0', x, -21.5, 20, 21, 2);
    // 窗花
    for (let i = 0; i < 4; i++) ell(x + 10 + Math.cos((i / 4) * TAU) * 4, -11 + Math.sin((i / 4) * TAU) * 4, 4, 4, RED);
    circ(x + 10, -11, 2, GOLD);
  }
  rect('#1f4a31', 53, -25, 24, 46, 3); // 车门
  poly(RED, 65, -17, 75, -7, 65, 3, 55, -7);
});
// 车头：朝右
const HAP_LOCO = texOf(TRAIN_ART.loco, 128, 2, () => {
  rect('#1f3d2a', -94, 26, 184, 12, 3);
  for (const x of [-72, -46, 30, 56]) {
    circ(x, 42, 12, '#2a2a2e');
    circ(x, 42, 4.5, '#c9252d');
  }
  poly('#2f6b42', -92, -40, 52, -40, 84, -12, 90, 30, -92, 30);
  rect('#24523a', -92, -50, 138, 14, 6);
  rect('#f2c53d', -92, -8, 178, 7);
  poly('#f2c53d', -92, 14, 90, 14, 90, 20, -92, 20);
  poly('#ffe6b0', 36, -34, 52, -34, 72, -14, 36, -14);
  for (const x of [-78, -50]) rect('#ffe6b0', x, -32, 20, 20, 3);
  circ(80, 2, 7, '#fff3c4');
  // 车头戴大红花
  for (let i = 0; i < 8; i++)
    ell(8 + Math.cos((i / 8) * TAU) * 11, 4 + Math.sin((i / 8) * TAU) * 11, 8, 8, i % 2 ? '#e8453c' : RED);
  circ(8, 4, 8, GOLD);
  line(RED, 6, 2, 12, -10, 34);
  line(RED, 6, 14, 12, 26, 34);
  rect(RED, -36, -34, 56, 18, 3);
});
SP.hapTrain = sprite(56, 48, () => {
  g.drawImage(HAP_LOCO.c, -28, -19, 56, 38);
});
// 一段铁轨（枕木加钢轨）
let hapRail: ReturnType<typeof texOf>;
// 要用轨道宽度这个数值，第一次画的时候再做
const hapRailTex = () =>
  (hapRail ||= texOf(120, TRAIN.half * 2 + 8, 2, () => {
    const h = TRAIN.half;
    g.fillStyle = '#5b5348cc';
    g.fillRect(-60, -h, 120, h * 2);
    for (let x = -54; x < 60; x += 24) rect('#6b3f22', x - 5, -h + 6, 11, h * 2 - 12, 2);
    for (const y of [-h + 18, h - 18]) {
      g.fillStyle = '#3a3a40';
      g.fillRect(-60, y - 3, 120, 7);
      g.fillStyle = '#d8dce0';
      g.fillRect(-60, y - 3, 120, 3);
    }
  }));
// 站牌：翘檐小顶的红木牌，字每帧写
const HAP_SIGN = texOf(216, 120, 2, () => {
  for (const x of [-70, 70]) rect('#7a3f22', x - 4, 20, 8, 38, 2);
  rect('#c9252d', -92, -30, 184, 62, 6);
  g.strokeStyle = GOLD;
  g.lineWidth = 3;
  g.strokeRect(-86, -24, 172, 50);
  g.fillStyle = '#2f6b5e';
  g.beginPath();
  g.moveTo(-106, -44);
  g.quadraticCurveTo(-84, -30, -70, -48);
  g.lineTo(70, -48);
  g.quadraticCurveTo(84, -30, 106, -44);
  g.quadraticCurveTo(100, -28, 90, -28);
  g.lineTo(-90, -28);
  g.quadraticCurveTo(-100, -28, -106, -44);
  g.fill();
  line(GOLD, 3, -68, -49, 68, -49);
  circ(0, -52, 5, GOLD);
});

// ---------- 红包雨 ----------
export function rainGround(s) {
  for (const q of s.drops) {
    if (q.t < 0) {
      const k = 1 + q.t / q.fall; // 0 到 1
      g.globalAlpha = 0.25 + 0.4 * k;
      ell(q.x, q.y + 14, 8 + 13 * k, 4 + 5 * k, '#06302d');
      g.globalAlpha = 1;
      arc(q.k === 'cracker' ? '#ffb35c' : '#ffe08a', 2, q.x, q.y + 8, 22 - 6 * k, 0, TAU);
    } else {
      ell(q.x, q.y + 17, 16, 5, '#06302d88');
      g.globalAlpha = 0.3 + 0.2 * Math.sin(T * 6 + q.a);
      circ(q.x, q.y, 25, '#ffe9a8');
      g.globalAlpha = 1;
    }
  }
}
export function rainTop(s) {
  for (const q of s.drops) {
    const sp = q.k === 'cracker' && q.t >= 0 ? SP.hbBang : SP.hongbao;
    if (q.t < 0) {
      const up = -q.t / q.fall;
      put(sp, q.x + Math.sin(q.t * 7 + q.a) * 12 * up, q.y - up * 340, 1, 1, Math.sin(q.t * 8 + q.a) * 0.4);
      continue;
    }
    // 快消失时闪一闪
    if (q.t > RAIN.lie - 1.5 && Math.sin(q.t * 18) < 0) continue;
    const shake = q.k === 'cracker' ? Math.sin(q.t * 60) * 0.12 : Math.sin(T * 3 + q.a) * 0.08;
    put(sp, q.x, q.y + Math.min(0, -12 * Math.sin(Math.min(1, q.t * 4) * Math.PI)), 1, 1, shake);
    if (q.k === 'cracker')
      for (let i = 0; i < 5; i++) {
        const a = q.t * 20 + i * 1.3;
        circ(q.x + 5 + Math.cos(a) * 7, q.y - 20 + Math.sin(a) * 6, 2.2, i % 2 ? '#fff' : '#ffdf5e');
      }
  }
  for (const a of s.thieves)
    if (a.has && a.e.hp > 0) put(SP.hongbao, a.e.x, a.e.y - a.e.r - 18 + Math.sin(T * 9) * 3, 0.75, 1, 0.25);
}

// ---------- 绿皮火车 ----------
export function trainGround(s) {
  const appear = clamp(s.t * 2, 0, 1),
    x0 = P.x - W / 2 - 140,
    x1 = P.x + W / 2 + 140;
  g.globalAlpha = appear;
  if (P.map) mapNow().row?.(s.y, TRAIN.half);
  for (let x = Math.floor(x0 / 120) * 120; x < x1; x += 120) stamp(g, hapRailTex(), x + 60, s.y);
  if (!s.go) {
    // 危险带一闪一闪，越近闪得越快
    const q = 0.5 + 0.5 * Math.sin(s.t * (s.left < 3 ? 14 : 6));
    g.globalAlpha = appear * (0.1 + 0.16 * q);
    g.fillStyle = '#ff3b24';
    g.fillRect(x0, s.y - TRAIN.half, x1 - x0, TRAIN.half * 2);
    g.globalAlpha = appear;
    for (const y of [s.y - TRAIN.half, s.y + TRAIN.half]) {
      g.fillStyle = '#ffd23f';
      for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) g.fillRect(x, y - 3, 20, 6);
    }
    // 来车方向的箭头
    const k = (s.t * 90) % 90;
    for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) {
      const ax = x + k * s.dir;
      line('#fff3daaa', 6, ax - 10 * s.dir, s.y - 13, ax + 6 * s.dir, s.y, ax - 10 * s.dir, s.y + 13);
    }
  }
  g.globalAlpha = 1;
}
const trainWords = s => (s.jumped && s.left > TRAIN.lateAt ? '晚点啦' : 'K1230 次');
function trainSign(s, x: number, y: number, k = 1) {
  stamp(g, HAP_SIGN, x, y, k);
  hapText(trainWords(s), x, y - 11 * k, 20 * k, '#ffe08a');
  hapText(`还有 ${Math.max(1, Math.ceil(s.left))} 秒进站`, x, y + 13 * k, 23 * k, '#fff');
}
export function trainTop(s) {
  if (!s.go) {
    // 站牌沿着站台挪，一直留在画面里
    const x = clamp(s.x0 - 120, P.x - W / 2 + 112, P.x + W / 2 - 112);
    trainSign(s, x, s.y - TRAIN.half - 56);
    return;
  }
  g.save();
  g.translate(s.head, s.y - 10);
  g.scale(s.dir, 1);
  const bob = (i: number) => Math.sin(T * 30 + i * 2) * 1.5;
  for (let i = TRAIN.cars - 1; i >= 0; i--) stamp(g, HAP_CAR, -TRAIN_ART.loco - TRAIN_ART.car * (i + 0.5), 4 + bob(i));
  stamp(g, HAP_LOCO, -TRAIN_ART.loco / 2, bob(9));
  g.restore();
  // 字单独写，车往哪边开都是正的
  const word = (t: string, back: number, dx: number, dy: number, n: number, c: string) =>
    hapText(t, s.head - s.dir * (back - dx), s.y - 10 + dy, n, c);
  word('迎春号', TRAIN_ART.loco / 2, -8, -24 + bob(9), 14, '#ffe08a');
  for (let i = 0; i < TRAIN.cars; i++) {
    const back = TRAIN_ART.loco + TRAIN_ART.car * (i + 0.5);
    word('福', back, 65, -2 + bob(i), 13, '#ffe08a');
    word('K1230', back, -20, 19 + bob(i), 12, '#f2e6b8');
  }
  // 被捎上车顶的小怪
  for (const q of s.riders)
    put(q.sp, s.head - s.dir * q.at, s.y - 62 + Math.sin(T * 14 + q.at) * 6, 0.9, 1, -0.3 * s.dir);
  // 蒸腾的热气
  for (let i = 0; i < 7; i++) {
    const k = (T * 3 + i / 7) % 1;
    g.globalAlpha = 0.7 * (1 - k);
    circ(s.head - s.dir * (130 + k * 190), s.y - 66 - k * 44 - (i % 2) * 8, 9 + k * 20, PAPER);
  }
  g.globalAlpha = 1;
}
// 走远了看不见轨道时，在屏幕边上提醒
export function trainScreen(s, cx: number, cy: number) {
  const sy = s.y - cy;
  if (s.go || (sy > 60 && sy < H - 40)) return;
  const y = sy <= 60 ? 190 : H - 150;
  trainSign(s, W / 2, y, 0.8);
  poly('#ffd23f', W / 2 + 92, y - 10, W / 2 + 112, y - 10, W / 2 + 102, y + (sy <= 60 ? -28 : 8));
}

// ---------- 红座机 ----------
export function phoneGround(s) {
  const ringing = s.t % 1.7 < 0.85,
    fade = s.t > PHONE.sec - 5 ? 0.55 + 0.45 * Math.sin(T * 10) : 1;
  g.globalAlpha = fade;
  ell(s.x, s.y + 30, 42, 10, '#06302d88');
  g.globalAlpha = fade * (0.25 + 0.15 * Math.sin(T * 5));
  circ(s.x, s.y, PHONE.touch, '#ffe9a8');
  g.globalAlpha = fade;
  put(HAP_TABLE, s.x, s.y + 12);
  put(HAP_PHONE_BODY, s.x, s.y - 17);
  const j = ringing ? Math.sin(s.t * 55) : 0;
  put(HAP_PHONE_HAND, s.x + j * 2, s.y - 32 - Math.abs(j) * 4, 1, 1, j * 0.18);
  if (ringing)
    for (const d of [-1, 1])
      for (const r of [36, 46])
        arc('#ffe08a', 3, s.x, s.y - 22, r, d > 0 ? -0.55 : Math.PI - 0.55, d > 0 ? 0.55 : Math.PI + 0.55);
  hapText(ringing ? '叮铃铃！' : '有电话', s.x, s.y - 62, 22, '#fff', RED);
  g.globalAlpha = 1;
}
export function phoneScreen(s, cx: number, cy: number) {
  const dx = s.x - P.x,
    dy = s.y - P.y;
  if (Math.abs(dx) <= W / 2 - 10 && Math.abs(dy) <= H / 2 - 10) return;
  const k = Math.min((W / 2 - 46) / Math.abs(dx || 1), (H / 2 - 90) / Math.abs(dy || 1)),
    x = W / 2 + dx * k,
    y = H / 2 + dy * k;
  g.save();
  g.translate(x, y);
  circ(0, 0, 22, PAPER);
  g.rotate(Math.atan2(dy, dx));
  poly(RED, 24, -9, 36, 0, 24, 9);
  g.restore();
  put(SP.phone, x, y, 0.65);
}

// ---------- 回电卡片 ----------
function phoneCard(c) {
  const fs = 23,
    w = Math.min(W - 36, 520),
    n = Math.max(8, Math.floor((w - 56) / fs)),
    text = CALLS[c.i].b,
    lines: string[] = [];
  for (let i = 0; i < text.length;) {
    let j = i + n;
    while (j < text.length && '，。！？：”'.includes(text[j])) j++; // 标点不放行首
    lines.push(text.slice(i, j));
    i = j;
  }
  const h = 62 + lines.length * (fs + 8),
    x = W / 2 - w / 2,
    y = Math.min(H * 0.58, H - h - 24);
  g.globalAlpha = clamp(Math.min(c.t * 5, (HAP.card - c.t) * 2), 0, 1);
  rect(RED, x - 4, y - 4, w + 8, h + 8, 16);
  rect(PAPER, x, y, w, h, 13);
  put(SP.phone, x + 36, y + 26, 0.8);
  hapText('铃声又响了', W / 2, y + 28, 27, RED);
  lines.forEach((s, i) => hapText(s, W / 2, y + 62 + i * (fs + 8), fs, INK));
  g.globalAlpha = 1;
}

// ---------- 画笔入口 ----------
const hapCur = () => (P.hap?.cur ? HAPS[P.hap.cur.k] : null);
export function happenGround() {
  // 灯谜摊上挂小灯笼：连胜几次亮几盏
  const n = P.hap?.streak || 0;
  for (const o of OB)
    if (o.k === 'riddle') {
      line('#7a3f22', 3, o.x - 40, o.y - 96, o.x + 40, o.y - 96);
      STREAK.forEach((_, i) =>
        put(i < n ? SP.hlOn : SP.hlOff, o.x + (i - (STREAK.length - 1) / 2) * 30, o.y - 81, 0.9),
      );
    }
  hapCur()?.ground?.(P.hap.cur);
}
export function happenTop() {
  hapCur()?.top?.(P.hap.cur);
  sweetTop();
  if (P.hap?.thief) thiefTop(P.hap.thief);
  if (P.hap?.pops) popsTop(P.hap.pops);
}
export function happenScreen(cx: number, cy: number) {
  if (P.winT > 0) return;
  hapCur()?.screen?.(P.hap.cur, cx, cy);
  if (P.hap?.card) phoneCard(P.hap.card);
  if (P.hap?.hu != null) huScreen(T - P.hap.hu);
}
