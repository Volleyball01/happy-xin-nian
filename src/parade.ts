// 庙会巡游队（年俗见闻）：一队人敲锣打鼓横穿院子，跟在旁边武器更快，小怪被推开。队伍不挡路、不会被打。
import { W, P, E } from './state';
import { clamp, pct } from './util';
import { g, GOLD, RED, PAPER } from './gfx';
import { calm } from './dom';
import { ac, tone } from './audio';
import { note, say, spark, heal } from './stats';
import { PARADE, PAR_LINE } from './parade-data';
import { parMember } from './parade-draw';
import { coinPop } from './happen2';
import { mapNow, mapRow } from './map';

const PAR_LEN = PAR_LINE[PAR_LINE.length - 1][1];

export function parStart(s) {
  const dir = s.r() < 0.5 ? 1 : -1;
  Object.assign(s, {
    dir,
    y: mapRow(P.y + (s.r() - 0.5) * 140),
    x: P.x - dir * (W / 2 + 40),
    in: 0,
    near: false,
    beat: 0,
    n: 0,
  });
  note('庙会巡游队来啦！跟着走，武器更快', 28);
}
// 到队伍（队头到队尾这条线）的距离
export const parDist = (s, x: number, y: number) => {
  const back = clamp((s.x - x) * s.dir, 0, PAR_LEN);
  return Math.hypot(x - (s.x - s.dir * back), y - s.y);
};
function parBeat(n: number) {
  if (!ac) return;
  const t = ac.currentTime,
    step = n % 8;
  tone(step % 4 === 0 ? 98 : 140, t, 0.16, step % 4 === 0 ? 0.14 : 0.07, 'sine', 55); // 鼓
  if (step === 3 || step === 7) tone(392, t, 0.5, 0.045, 'sawtooth', 370); // 锣
  if (step % 2) tone(2400, t, 0.05, 0.012, 'square'); // 镲
  if (step % 2 === 0) tone([784, 880, 1047, 880][(n >> 1) % 4], t, 0.2, 0.025, 'triangle'); // 唢呐
}
export function parStep(s, dt: number) {
  s.x += s.dir * PARADE.v * dt;
  s.near = parDist(s, P.x, P.y) <= PARADE.r;
  P.inParade = s.near;
  if (s.near && s.t > PARADE.grace) s.in += dt;
  if ((s.beat -= dt) <= 0) {
    s.beat += PARADE.beat;
    parBeat(s.n++);
  }
  for (const e of E) {
    if (e.hp <= 0 || e.boss || e.el > 2 || e.k === 'thief' || e.k === 'hbman') continue;
    const back = (s.x - e.x) * s.dir,
      need = PARADE.half + e.r - Math.abs(e.y - s.y);
    if (need <= 0 || back < -60 || back > PAR_LEN + 40) continue;
    e.y += (e.y > s.y || (e.y === s.y && e.id % 2) ? 1 : -1) * Math.min(need, PARADE.push * dt);
  }
  if (s.t < PARADE.sec) return false;
  if (s.in >= (PARADE.sec - PARADE.grace) * PARADE.need) {
    coinPop(P.x, P.y, PARADE.coin);
    say('铜钱 +' + PARADE.coin, P.x, P.y - 66, '#ffe08a', 18);
    heal(P.mhp * PARADE.heal);
    spark(P.x, P.y, 26, [GOLD, RED, PAPER], 260);
    note('全程跟下来啦，沾了一身喜气！', 28);
  } else note('巡游队走远啦', 24);
  return true;
}
export function parEnd() {
  P.inParade = false;
}
const parFade = s => clamp(Math.min(s.t * 2, (PARADE.sec - s.t) / 1.2), 0, 1);

// 和妖怪、玩家一起按前后排着画
export function parList(): any[] {
  const s = P.hap?.cur;
  if (s?.k !== 'parade') return [];
  return PAR_LINE.map(([m, off], i) => ({
    par: { m, i, s },
    x: s.x - s.dir * off,
    y: s.y + (m === 'kid' ? (i % 2 ? -18 : 20) : 0),
  }));
}
export function parDraw(o) {
  const { m, i, s } = o.par;
  g.globalAlpha = parFade(s);
  parMember(m, o.x, o.y, s.t, i, s.dir);
  g.globalAlpha = 1;
}
// 地面上画出“跟着走”的范围
export function parGround(s) {
  const a = s.x,
    b = s.x - s.dir * PAR_LEN,
    x0 = Math.min(a, b),
    x1 = Math.max(a, b);
  g.globalAlpha = parFade(s);
  if (P.map) mapNow().row?.(s.y, 36);
  g.save();
  g.globalAlpha = parFade(s) * (s.near ? 0.2 : 0.12);
  g.fillStyle = s.near ? '#ffd35e' : '#fff3da';
  g.beginPath();
  g.roundRect(x0 - PARADE.r, s.y - PARADE.r, x1 - x0 + PARADE.r * 2, PARADE.r * 2, PARADE.r);
  g.fill();
  g.globalAlpha = parFade(s) * 0.85;
  g.strokeStyle = GOLD;
  g.lineWidth = 3;
  g.setLineDash?.([14, 12]);
  g.lineDashOffset = calm ? 0 : -s.t * 30 * s.dir;
  g.stroke();
  g.setLineDash?.([]);
  g.restore();
}
export function parTop(s) {
  if (s.t > PARADE.sec - 0.5) return;
  const str = s.near
    ? `跟着巡游：冷却 -${pct(PARADE.cd)}　${Math.floor(s.in)} / ${Math.ceil((PARADE.sec - PARADE.grace) * PARADE.need)} 秒`
    : '走进金圈，武器更快';
  g.font = '700 14px system-ui,"Microsoft YaHei",sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = 3.5;
  g.strokeStyle = '#3a1416';
  g.strokeText(str, P.x, P.y - 58);
  g.fillStyle = s.near ? '#ffe36e' : '#fff';
  g.fillText(str, P.x, P.y - 58);
}
