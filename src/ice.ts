// 雪天的冰面：起步照常，越跑越快，松手或掉头才滑出去；小怪也会冲过头。数值在 ICE。只管速度，不挡路。
import { P, T } from './state';
import { g } from './gfx';

export const ICE = {
  go: 9, // 顺着跑的跟手程度（平地是 22）
  turn: 2.6, // 掉头时
  stop: 1.9, // 松手后
  fast: 0.3, // 一直跑最多快多少
  ramp: 1.4, // 跑多久到最快
  foe: 2.2, // 小怪掉头有多慢
  foeSp: 1.15, // 小怪在冰上快多少
  mark: 1.5, // 冰痕留几秒
};
export const iceOn = () => P.wx?.k === 'snow';
// 主角这一步的速度，写进 P.vx、P.vy
export function iceMove(mx: number, my: number, v: number, dt: number) {
  const now = Math.hypot(P.vx, P.vy),
    dot = now > 1 ? (P.vx * mx + P.vy * my) / now : 1,
    held = !!(mx || my);
  P.iceRun = held && dot > 0.5 ? Math.min(1, (P.iceRun || 0) + dt / ICE.ramp) : Math.max(0, (P.iceRun || 0) - dt * 2);
  const top = v * (1 + ICE.fast * P.iceRun),
    k = !held ? ICE.stop : dot > 0.3 ? ICE.go : ICE.turn,
    f = 1 - Math.exp(-k * dt);
  P.vx += (mx * top - P.vx) * f;
  P.vy += (my * top - P.vy) * f;
  // 真的在滑（方向和按的对不上）才留冰痕
  const L = (P.iceTr ||= []);
  if (now > v * 0.3 && (!held || dot < 0.75 || P.iceRun > 0.6))
    L.push({ x: P.x, y: P.y + 20, a: Math.atan2(P.vy, P.vx), t: T });
  while (L.length && (T - L[0].t > ICE.mark || L.length > 90)) L.shift();
}
// 小怪想往 (sx, sy) 走，实际怎么走
export function iceFoe(e, sx: number, sy: number, dt: number): [number, number] {
  const f = 1 - Math.exp(-ICE.foe * dt);
  e.ix = (e.ix ?? sx) + (sx * ICE.foeSp - (e.ix ?? sx)) * f;
  e.iy = (e.iy ?? sy) + (sy * ICE.foeSp - (e.iy ?? sy)) * f;
  return [e.ix, e.iy];
}
// 冰痕：两道刮出来的白印
export function iceDraw() {
  const L = P.iceTr;
  if (!L?.length) return;
  g.save();
  g.lineCap = 'round';
  // 先压一道深蓝，再描白边，浅色雪地上也看得清
  for (const [c, w, up] of [
    ['#3f7f9c', 5, 0],
    ['#f4fdff', 2.5, -1.5],
  ] as const)
    for (const s of [-8, 8])
      for (let i = 1; i < L.length; i++) {
        const a = L[i - 1],
          b = L[i],
          q = 1 - (T - b.t) / ICE.mark;
        if (b.t - a.t > 0.1 || q <= 0) continue;
        g.strokeStyle = c;
        g.lineWidth = w;
        g.globalAlpha = Math.min(0.9, q * 1.4);
        g.beginPath();
        g.moveTo(a.x - Math.sin(a.a) * s, a.y + Math.cos(a.a) * s + up);
        g.lineTo(b.x - Math.sin(b.a) * s, b.y + Math.cos(b.a) * s + up);
        g.stroke();
      }
  g.restore();
}
