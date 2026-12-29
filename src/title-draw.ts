// 主界面每帧的画面：布景是贴好的，每帧只贴图，再画烟花、年兽、灯笼、主角和雪。
// 不在主界面时 tiFree() 把贴图全放掉，这里的代码一行都不跑。
import { $, main, calm } from './dom';
import { TAU, clamp, hash } from './util';
import { g, setG, RED, circ, ell, line, fontIn } from './gfx';
import { SP } from './sprites';
import { RIGT, rigMoodSp } from './hero-rig';
import { fwDraw } from './lights';
import { bigArt, bigCv, bigFree, bigOn } from './bigart';
import { TI_WORDS, tiBackArt, tiFrontArt, tiRoomArt, tiSet, tiTitleArt } from './title-art';
import type { TiLay } from './title-art';

export type TiSt = {
  t: number; // 走了几秒
  map: string;
  ch: string;
  shade: boolean; // 还没解锁：只画剪影
  zo: string;
  from: number; // 换角色时新的从哪边进来
  at: number; // 什么时候换的
  boo: number; // 年兽被吓到的时刻
  joy: number; // 点了一下角色、他笑起来的时刻
  px: number; // 指针在哪，年兽的眼珠跟着看
  py: number;
  go: number; // 开门走了几秒，没开就是 -1
  lv: number; // 画质档位
};
export const TI_GO = 0.62, // 开门推进去多久
  TI_OUT = 0.22; // 进了对局，白光再淡多久

// 刘海占掉的高度（就是 #panel 的上边框）：竖屏的大字跟着右上角的按钮一起往下让
const tiTop = () => $('panel').clientTop || 0;
// 横屏手机左边那一栏（大字、小牌、按钮）从哪到哪，跟 style.css 的 data-ti='flat' 一致
const tiCol = (w: number) => {
  const x = ($('panel').clientLeft || 0) + 12;
  return [x, Math.min(w * 0.43, 380)];
};
// 排版。foot 是主角脚底该站的高度（页面上名字牌的上沿）
export function tiLayFor(w: number, h: number, foot: number, map = ''): TiLay {
  const m = w > h && h <= 520 ? 'flat' : w < 760 || w < h * 0.95 ? 'tall' : 'wide';
  if (m === 'tall') {
    const hy = foot,
      gy = hy - Math.min(40, h * 0.045),
      k = Math.min((gy - 58 - tiTop() - w * 0.29) / tiSet(map).head, w / 352);
    return { w, h, m, gx: w / 2, gy, k, hy, hh: 140 * k, nx: Math.min(204, w / 2 / k - 16), ns: 116 };
  }
  const [cx, cw] = tiCol(w),
    left = m === 'flat' ? cx + cw : Math.min(500, w * 0.37),
    hy = foot,
    gy = hy - h * 0.055,
    // 窗口不够宽时大门往右让，名牌左边的箭头才不会被按钮盖住
    gx = m === 'flat' ? (left + w - ($('panel').clientLeft || 0) * 0.6) / 2 : Math.max(left + (w - left) * 0.42, 680),
    k = Math.min((gy - h * 0.03) / 290, (w - left) / 400, (w - gx) / 222, 2.6);
  return { w, h, m, gx, gy, k, hy, hh: 141 * k, nx: Math.min(232, (w - gx) / k - (m === 'wide' ? 40 : 52)), ns: 136 };
}

type Tex = {
  key: string;
  heroKey: string;
  zoKey: string;
  L: TiLay;
  back: any;
  front: any;
  title: any;
  hero: any;
  shut: any; // 闭眼的那张，换了动作系统的角色才有
  faces: Record<string, any>; // 换表情用的几张，同上
  zo: any;
  nian: any;
  lamp: any;
  glow: any;
  leaf: any[];
  room: any;
  dpr: number;
};
let tiTex: Tex | null = null,
  tiOld: any = null, // 换地图时上一张的样子，慢慢淡掉
  tiOldAt = -9;
export const tiLay = () => tiTex?.L || null;
export const tiHeld = () => !!tiTex;
export function tiFree() {
  if (tiTex) {
    const x = tiTex;
    for (const c of [
      x.back,
      x.front,
      x.title?.c,
      x.hero,
      x.shut,
      ...Object.values(x.faces),
      x.zo,
      x.nian,
      x.lamp,
      x.glow,
      x.room,
      ...x.leaf,
    ])
      bigFree(c);
    tiTex = null;
  }
  bigFree(tiOld);
  tiOld = null;
}
// 缺什么补什么；返回这一帧有没有重画过布景
function tiBake(s: TiSt, w: number, h: number, dpr: number, foot: number) {
  const key = [w, h, dpr, foot, s.map, fontIn(TI_WORDS)].join();
  let fresh = false;
  if (tiTex?.key !== key) {
    fresh = true;
    if (tiTex && tiTex.L.w === w && tiTex.L.h === h && !calm) {
      bigFree(tiOld);
      tiOld = bigCv(main.canvas.width / 2, main.canvas.height / 2);
      tiOld.getContext('2d').drawImage(main.canvas, 0, 0, tiOld.width, tiOld.height);
      tiOldAt = s.t;
    }
    const old = tiOld;
    tiOld = null;
    tiFree();
    tiOld = old;
    const L = tiLayFor(w, h, foot, s.map),
      z =
        L.m === 'wide'
          ? Math.min(168, h * 0.2, w * 0.135)
          : L.m === 'flat'
            ? Math.max(40, Math.min(84, w * 0.094, (h - 205) / 1.5))
            : Math.min(116, w * 0.212);
    tiTex = {
      key,
      heroKey: '',
      zoKey: '',
      L,
      dpr,
      back: bigOn(w, h, 1, () => tiBackArt(L, s.map)), // 远景本来就该虚一点，一倍清晰度够了
      front: bigOn(w, h, dpr, () => tiFrontArt(L, s.map)),
      title: tiTitleArt(L.m === 'wide' ? ['年兽', '来了'] : ['年兽来了'], z, dpr),
      hero: null,
      shut: null,
      faces: {},
      zo: null,
      nian: bigArt(SP.boss, L.ns * L.k * dpr),
      lamp: bigArt(SP.lantern, 58 * L.k * dpr),
      glow: bigOn(64, 64, 2, () => {
        const l = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        l.addColorStop(0, 'rgba(255,186,90,.75)');
        l.addColorStop(0.45, 'rgba(255,150,66,.25)');
        l.addColorStop(1, 'rgba(255,130,50,0)');
        g.fillStyle = l;
        g.fillRect(0, 0, 64, 64);
      }),
      leaf: [],
      room: null,
    };
  }
  const x = tiTex,
    hk = s.ch + s.shade;
  if (x.heroKey !== hk) {
    bigFree(x.hero);
    bigFree(x.shut);
    Object.values(x.faces).forEach(bigFree);
    x.faces = {};
    const a = SP[s.ch],
      stand = Array.isArray(a) ? a[0] : a,
      shut = !s.shade && rigMoodSp(s.ch, stand, 'base', true);
    x.hero = bigArt(stand, x.L.hh * dpr, s.shade ? '#2a1f49' : '');
    x.shut = shut ? bigArt(shut, x.L.hh * dpr) : null;
    if (shut)
      for (const m of ['happy', 'smirk', 'quiet'] as const)
        x.faces[m] = bigArt(rigMoodSp(s.ch, stand, m), x.L.hh * dpr);
    x.heroKey = hk;
  }
  if (x.zoKey !== s.zo) {
    bigFree(x.zo);
    x.zo = s.zo ? bigArt(SP['zd_' + s.zo], x.L.hh * 0.3 * dpr) : null;
    x.zoKey = s.zo;
  }
  if (s.go >= 0 && !x.leaf.length) {
    // 要开门了才画两扇门和门里的光
    const z = x.L.k * dpr,
      part = (dx: number, fn: () => void, w2 = 58) =>
        bigOn(w2, 166, z, () => {
          g.translate(dx, 164);
          fn();
        });
    x.leaf = [part(57, () => tiSet(s.map).leaf(-1)), part(1, () => tiSet(s.map).leaf(1))];
    x.room = part(57, () => tiRoomArt(s.map), 114);
  }
  return fresh;
}
const blit = (c: any, x: number, y: number, h: number, flip = 1, rot = 0, sx = 1, sy = 1) => {
  const w = (h * c.width) / c.height;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.scale(flip * sx, sy);
  g.drawImage(c, -w / 2, -h, w, h);
  g.restore();
};

// ---------- 年兽：趴在墙头往里看 ----------
// 平时露出上半张脸，隔一阵缩下去再探出来；烟花响、被点到就吓得一缩
export const tiPeek = (s: TiSt) => {
  if (calm) return 1;
  const c = s.t % 13,
    q = c > 10.6 ? clamp(1 - (c - 10.6) * 5, 0, 1) + clamp((c - 11.9) * 1.6, 0, 1) : 1,
    b = s.t - s.boo;
  return Math.min(q, b < 0 || b > 2.4 ? 1 : b < 1.5 ? clamp(1 - b * 8, 0, 1) : clamp((b - 1.5) * 1.6, 0, 1));
};
export const tiNianAt = (s: TiSt): [number, number, number] => {
  const L = tiTex.L,
    up = tiPeek(s),
    h = L.ns * L.k,
    top = tiSet(s.map).top * L.k;
  return [L.gx + L.nx * L.k, L.gy + top + h * (1.02 - 0.62 * up) + (calm ? 0 : Math.sin(s.t * 1.7) * h * 0.012), h];
};
function tiNian(s: TiSt) {
  const x = tiTex,
    [cx, by, h] = tiNianAt(s),
    k = h / 160;
  if (tiPeek(s) <= 0) return;
  g.save();
  g.translate(cx, by);
  g.rotate(calm ? 0 : Math.sin(s.t * 0.9) * 0.035);
  const w = (h * x.nian.width) / x.nian.height;
  g.drawImage(x.nian, -w / 2, -h, w, h);
  g.scale(k, k);
  g.translate(0, -80);
  // 眼珠跟着指针转，没有指针就看主角
  const tx = s.px >= 0 ? s.px : x.L.gx,
    ty = s.px >= 0 ? s.py : x.L.hy - x.L.hh * 0.6,
    a = Math.atan2(ty - (by - h * 0.55), tx - cx),
    c = s.t % 4.3,
    shut = !calm && (c < 0.13 || (c > 0.32 && c < 0.42)),
    wide = s.t - s.boo < 0.4 && s.t > s.boo;
  for (const d of [-1, 1]) {
    if (shut) {
      circ(d * 20, -8, 12.6, '#8f3ba6');
      line('#4a1a58', 3.4, d * 20 - 9, -7, d * 20, -3.5, d * 20 + 9, -7);
      continue;
    }
    circ(d * 20, -8, wide ? 14 : 12, '#fff');
    circ(d * 20 + Math.cos(a) * 5, -8 + Math.sin(a) * 5, wide ? 3.4 : 6, RED);
    circ(d * 20 + Math.cos(a) * 5 - 1.8, -10 + Math.sin(a) * 5, wide ? 1 : 1.9, '#fff');
  }
  g.restore();
}
// 两只爪子扒着墙头，画在墙的前面
function tiPaws(s: TiSt) {
  const up = tiPeek(s);
  if (up < 0.35) return;
  const L = tiTex.L,
    [cx, , h] = tiNianAt(s),
    y = L.gy + tiSet(s.map).top * L.k,
    r = h * 0.075;
  for (const d of [-1, 1]) {
    const px = cx + d * h * 0.33;
    ell(px, y + r * 0.25, r * 1.55, r * 1.3, '#fff3da');
    ell(px, y + r * 0.25, r * 1.32, r * 1.08, '#7a2f8f');
    for (const i of [-1, 0, 1]) {
      ell(px + i * r * 0.78, y + r * 0.95, r * 0.42, r * 0.5, '#8f3ba6');
      ell(px + i * r * 0.78, y + r * 1.28, r * 0.17, r * 0.24, '#fff3da');
    }
  }
}

// ---------- 烟花：升空、炸开，一朵接一朵 ----------
const tiGap = 1.9;
export function tiBursts(s: TiSt) {
  const L = tiTex.L,
    out: any[] = [];
  if (calm || s.lv >= 2) return out;
  const n = Math.floor(s.t / tiGap);
  for (let i = Math.max(0, n - 1); i <= n + 1; i++) {
    const t = s.t - i * tiGap - 0.6 * hash(i, 61);
    if (t < -0.45 || t > 1.9) continue;
    const u = hash(i, 62);
    out.push({
      x: L.m === 'tall' ? L.w * (0.1 + 0.8 * u) : L.w * (0.4 + 0.58 * u),
      y: L.gy * (L.m === 'tall' ? 0.3 : 0.1) + L.gy * 0.24 * hash(i, 63),
      t,
      c: i % 4,
      r: Math.min(L.w, L.h) * (0.12 + 0.1 * hash(i, 64)),
      w: i % 3,
      s: i,
    });
  }
  return out;
}
function tiSnow(s: TiSt) {
  const L = tiTex.L,
    n = s.lv >= 1 ? 24 : L.m === 'wide' ? 80 : 40;
  // 同样深浅的一笔画完
  for (let q = 0; q < 2; q++) {
    g.fillStyle = q ? '#ffffffe0' : '#dfe8ff99';
    g.beginPath();
    for (let i = q; i < n; i += 2) {
      const v = q ? 34 + 26 * hash(i, 51) : 16 + 14 * hash(i, 51),
        y = ((hash(i, 52) * L.h + s.t * v) % (L.h + 20)) - 10,
        x = hash(i, 53) * (L.w + 60) - 30 + Math.sin(s.t * 0.7 + i) * 14,
        r = q ? 1.6 + 1.9 * hash(i, 54) : 0.9 + hash(i, 54);
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    g.fill();
  }
}
function tiLamps(s: TiSt) {
  const L = tiTex.L,
    [aw, ay, at] = tiSet(s.map).lamp,
    ax = L.m === 'tall' ? at : aw;
  for (const d of [-1, 1]) {
    const x = L.gx + d * ax * L.k,
      y = L.gy + ay * L.k,
      h = 58 * L.k,
      a = calm ? 0 : Math.sin(s.t * 1.5 + d) * 0.09 + Math.sin(s.t * 0.63) * 0.04;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    line('#2a1020', 1.6 * L.k, 0, 0, 0, 14 * L.k);
    g.globalAlpha = 0.75 + (calm ? 0 : 0.12 * Math.sin(s.t * 5.3 + d * 2));
    g.drawImage(tiTex.glow, -h * 1.5, h * 0.62 - h * 1.5, h * 3, h * 3);
    g.globalAlpha = 1;
    const w = (h * tiTex.lamp.width) / tiTex.lamp.height;
    g.drawImage(tiTex.lamp, -w / 2, 6 * L.k, w, h);
    g.restore();
  }
}
// 主界面上角色换哪张脸：刚换到他、点了他、进门时笑；平时隔一阵换个小表情
function tiFace(s: TiSt, go: number) {
  const x = tiTex;
  if (!x.shut || calm) return x.hero;
  if (go > 0 || s.t - s.at < 1.3 || s.t - s.joy < 1.4) return x.faces.happy;
  const u = s.t % 17;
  if (u > 7 && u < 8.8) return x.faces.smirk;
  if (u > 13 && u < 15.4) return x.faces.quiet;
  return s.t % RIGT.blink < RIGT.shut ? x.shut : x.hero;
}
// 点的是不是角色
export const tiHeroHit = (px: number, py: number) => {
  const L = tiTex?.L;
  return !!L && Math.abs(px - L.gx) < L.hh * 0.34 && py > L.hy - L.hh && py < L.hy;
};
function tiHero(s: TiSt, go: number) {
  const L = tiTex.L,
    q = calm ? 1 : clamp((s.t - s.at) / 0.32, 0, 1),
    e = 1 - (1 - q) ** 3,
    // 开门时往门里跑，越跑越小
    x = L.gx + s.from * (1 - e) * L.hh * 0.7,
    y = L.hy + (L.gy + 4 - L.hy) * go,
    h = L.hh * (1 - 0.42 * go),
    hop = calm ? 0 : Math.sin(q * Math.PI) * L.hh * 0.09 + (go > 0 ? Math.abs(Math.sin(go * 9)) * L.hh * 0.05 : 0),
    br = calm || go ? 0 : Math.sin(s.t * 2.1) * 0.012,
    land = q > 0.75 && q < 1 ? Math.sin(((q - 0.75) / 0.25) * Math.PI) * 0.05 : 0;
  ell(x, y - h * 0.045, h * 0.27, h * 0.05, '#1d1a4a66');
  g.globalAlpha = e;
  blit(tiFace(s, go), x, y - hop, h, 1, s.from * (1 - e) * 0.2, 1 - br + land, 1 + br - land);
  if (tiTex.zo && !go) {
    const zx = x + L.hh * 0.45,
      zh = L.hh * 0.3,
      up = calm ? 0 : Math.abs(Math.sin(s.t * 1.6)) * zh * 0.07;
    ell(zx, y - zh * 0.02, zh * 0.36, zh * 0.08, '#1d1a4a55');
    blit(tiTex.zo, zx, y - up, zh, 1, calm ? 0 : Math.sin(s.t * 1.6) * 0.05);
  }
  g.globalAlpha = 1;
}

export function tiDraw(s: TiSt, w: number, h: number, foot: number) {
  const dpr = main.canvas.width / w;
  setG(main);
  // 重画贴图要先存下旧画面，所以放在清屏前面
  tiBake(s, w, h, dpr, foot);
  const x = tiTex,
    L = x.L,
    go = s.go < 0 ? 0 : clamp(s.go / TI_GO, 0, 1),
    in3 = go * go * go,
    zoom = calm ? 1 : 1 + 2.6 * in3,
    fx = L.gx,
    fy = L.gy - 62 * L.k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  const cam = (z: number) => g.setTransform(dpr * z, 0, 0, dpr * z, dpr * fx * (1 - z), dpr * fy * (1 - z));
  if (go) cam(1 + (zoom - 1) * 0.35);
  g.drawImage(x.back, 0, 0, L.w, L.h);
  const b = tiBursts(s);
  if (b.length) fwDraw(b);
  if (go) cam(zoom);
  tiNian(s);
  g.drawImage(x.front, 0, 0, L.w, L.h);
  tiPaws(s);
  if (go) {
    // 门开了：门洞里的光，两扇门往里转
    const open = calm ? 1 : 1 - (1 - clamp(go * 1.7, 0, 1)) ** 2,
      k = L.k,
      dh = 166 * k;
    g.drawImage(x.room, L.gx - 57 * k, L.gy - 164 * k, 114 * k, dh);
    for (const d of [-1, 1]) {
      const c = Math.max(0.12, Math.cos(open * 1.42));
      g.save();
      g.translate(L.gx + d * 56 * k, L.gy - 164 * k);
      g.scale(c, 1);
      g.drawImage(x.leaf[d > 0 ? 1 : 0], d > 0 ? -57 * k : -k, 0, 58 * k, dh);
      g.restore();
    }
    g.globalAlpha = 0.5 * open;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(x.glow, L.gx - 200 * k * open, L.gy - 60 * k - 200 * k * open, 400 * k * open, 400 * k * open);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  tiLamps(s);
  tiHero(s, calm ? 0 : go);
  if (go) g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (s.lv < 2 || !calm) tiSnow(s);
  // 标题
  const T = x.title,
    tx =
      L.m === 'wide'
        ? Math.max(20, L.w * 0.026)
        : L.m === 'flat'
          ? tiCol(L.w)[0] + (tiCol(L.w)[1] - T.w) / 2
          : (L.w - T.w) / 2,
    ty = L.m === 'wide' ? Math.max(16, L.h * 0.055) : L.m === 'flat' ? L.h * 0.03 : 50 + tiTop();
  if (go < 0.6) {
    g.globalAlpha = 1 - go / 0.6;
    g.drawImage(T.c, tx, ty - go * 30, T.w, T.h);
    g.globalAlpha = 1;
  }
  // 换地图：旧画面淡出去
  if (tiOld) {
    const q = (s.t - tiOldAt) / 0.4;
    if (q >= 1) {
      bigFree(tiOld);
      tiOld = null;
    } else {
      g.globalAlpha = 1 - q;
      g.drawImage(tiOld, 0, 0, L.w, L.h);
      g.globalAlpha = 1;
    }
  }
  if (go > 0.55) tiFlash((go - 0.55) / 0.45);
}
// 门里的光漫出来；进了对局再淡掉
export function tiFlash(a: number) {
  setG(main);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = clamp(a, 0, 1);
  g.fillStyle = '#ffe3a6';
  g.fillRect(0, 0, main.canvas.width, main.canvas.height);
  g.restore();
}
// 地图的小缩略图：同一套布景缩小画一张，记在内存里
const tiThumbs: Record<string, string> = {};
export function tiThumb(m: string) {
  const key = m + fontIn(TI_WORDS);
  if (tiThumbs[key]) return tiThumbs[key];
  const w = 176,
    h = 108,
    L: TiLay = { w, h, m: 'wide', gx: w / 2, gy: h * 0.86, k: 0.33, hy: h * 0.9, hh: 0, nx: 0, ns: 0 },
    c = bigOn(w, h, 2, () => tiBackArt(L, m)),
    f = bigOn(w, h, 2, () => tiFrontArt(L, m));
  c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0);
  c.getContext('2d').drawImage(f, 0, 0);
  bigFree(f);
  tiThumbs[key] = c.toDataURL('image/jpeg', 0.86);
  bigFree(c);
  return tiThumbs[key];
}
