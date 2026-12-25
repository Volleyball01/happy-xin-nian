// 来拍全家福（年俗见闻）：摄影师支起三脚架，倒数结束时把框里的你和妖怪拍下来。
// 只记数据（妖怪种类、相对位置、你的动作），不存图片；贺卡上照着数据重新画。
import { W, H, P, E } from './state';
import { clamp, TAU } from './util';
import { g, GOLD, RED, PAPER, INK, put } from './gfx';
import { calm } from './dom';
import { ac, tone } from './audio';
import { note, say, spark } from './stats';
import { PHOTO } from './parade-data';
import { coinPop } from './happen2';
import { SP } from './sprites';
import { mapAt } from './map';

export function phStart(s) {
  const a = s.r() * TAU,
    d = PHOTO.dist[0] + s.r() * (PHOTO.dist[1] - PHOTO.dist[0]);
  // 手机竖屏窄，框放在上下方向；都别伸出画面
  const mx = Math.max(0, W / 2 - PHOTO.w / 2 - 110),
    my = Math.max(0, H / 2 - PHOTO.h / 2 - 100);
  Object.assign(s, {
    x: P.x + clamp(Math.cos(a) * d, -mx, mx),
    y: P.y + clamp(Math.sin(a) * d, -my, my),
    sec: PHOTO.sec,
    snap: 0,
    res: null,
  });
  mapAt(s);
  note('来拍全家福！妖怪越多样越好', 24);
}
const phIn = (s, o, pad = 0) => Math.abs(o.x - s.x) < PHOTO.w / 2 + pad && Math.abs(o.y - s.y) < PHOTO.h / 2 + pad;
export const phKinds = s => [...new Set(E.filter(e => e.hp > 0 && phIn(s, e)).map(e => e.k as string))];
function phShoot(s) {
  if (ac) {
    const t = ac.currentTime;
    tone(1800, t, 0.04, 0.09, 'square', 600);
    tone(900, t + 0.09, 0.06, 0.08, 'square', 300);
  }
  const me = phIn(s, P),
    kinds = phKinds(s);
  if (!me) {
    s.res = '人没进框，白拍啦';
    note(s.res, 26);
    return;
  }
  const inside = E.filter(e => e.hp > 0 && phIn(s, e));
  for (const e of inside) if (!e.boss && !(e.el > 2)) e.stun = Math.max(e.stun || 0, PHOTO.stun);
  const coin = Math.min(PHOTO.max, kinds.length * PHOTO.coin);
  if (coin) {
    coinPop(P.x, P.y, coin);
    say('铜钱 +' + coin, P.x, P.y - 66, '#ffe08a', 18);
  }
  spark(P.x, P.y, 20, [GOLD, RED, PAPER], 240);
  s.res = kinds.length ? `咔嚓！框进了 ${kinds.length} 种妖怪` : '咔嚓！拍了张单人照';
  note(s.res, 28);
  // 一局拍了几次就留最热闹的一张
  if (P.photo && P.photo.kinds.length > kinds.length) return;
  // 每种先留一只，剩下的名额按顺序补
  const first = kinds.map(k => inside.find(e => e.k === k)),
    list = [...first, ...inside.filter(e => !first.includes(e))].slice(0, PHOTO.keep);
  P.photo = {
    kinds,
    list: list.map(e => [e.k, Math.round(e.x - s.x), Math.round(e.y - s.y)]),
    me: [Math.round(P.x - s.x), Math.round(P.y - s.y)],
    pose: P.dash > 0 ? 'roll' : P.walk ? 'walk' : 'stand',
  };
}
export function phStep(s, dt: number) {
  if (s.snap) return (s.snap += dt) > PHOTO.hold;
  const was = Math.ceil(s.sec);
  s.sec -= dt;
  if (s.sec > 0) {
    if (Math.ceil(s.sec) < was && ac) tone(s.sec < 3 ? 880 : 660, ac.currentTime, 0.09, 0.05, 'sine');
    return false;
  }
  s.snap = 0.001;
  phShoot(s);
  return false;
}

// ---------- 绘制 ----------
function phText(str: string, x: number, y: number, z: number, c = '#fff') {
  g.font = `800 ${z}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = z * 0.22;
  g.strokeStyle = INK;
  g.strokeText(str, x, y);
  g.fillStyle = c;
  g.fillText(str, x, y);
}
export function phGround(s) {
  const x = s.x - PHOTO.w / 2,
    y = s.y - PHOTO.h / 2;
  g.globalAlpha = 0.12;
  g.fillStyle = phIn(s, P) ? '#ffd35e' : '#fff';
  g.fillRect(x, y, PHOTO.w, PHOTO.h);
  g.globalAlpha = 1;
  // 四个角的取景线
  g.strokeStyle = phIn(s, P) ? GOLD : '#fff';
  g.lineWidth = 5;
  g.lineCap = 'round';
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const cx = x + dx * PHOTO.w,
      cy = y + dy * PHOTO.h;
    g.beginPath();
    g.moveTo(cx + (dx ? -44 : 44), cy);
    g.lineTo(cx, cy);
    g.lineTo(cx, cy + (dy ? -44 : 44));
    g.stroke();
  }
  put(SP.parCamera, s.x, s.y + PHOTO.h / 2 - 6, 0.9);
}
export function phTop(s) {
  if (s.snap) return;
  const n = phKinds(s).length,
    y = s.y - PHOTO.h / 2;
  phText(String(Math.ceil(s.sec)), s.x, y + 52, 46, s.sec < 3 ? '#ffe36e' : '#fff');
  phText(phIn(s, P) ? `框里有 ${n} 种妖怪` : '快站进框里！', s.x, y - 10, 17, phIn(s, P) ? '#ffe36e' : '#fff');
}
export function phScreen(s) {
  if (!s.snap) return;
  const a = 1 - s.snap / (calm ? 0.3 : 0.45);
  if (a <= 0) return;
  g.globalAlpha = a * (calm ? 0.35 : 0.9);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
}
