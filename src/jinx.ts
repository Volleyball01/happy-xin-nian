// 倒霉鬼的倒霉事：被天上掉的东西砸倒、自己绊倒、脚滑铲出去放倒一圈小怪。数值在 foes-data.ts 的 JINX，画面在 jinx-draw.ts。
import { P, E, T } from './state';
import { TAU } from './util';
import { foeR, foeRnd } from './foes';
import { JINX } from './foes-data';
import { near, onScreen, say, size, spark } from './stats';
import { hurt, ouch, die } from './combat';
import { mapSd } from './map';
import { sfx } from './audio';

// 同一时间出事的不超过 JINX.most 个，免得满屏都在掉东西
type JxFall = { x: number; y: number; i: number; t0: number; id: number; z: number; face: number; trip: number };
export const jxSt = () => (P.jx ||= { busy: [], fall: [] }) as { busy: any[]; fall: JxFall[] };

export const jxBorn = e => (e.jxAt = T + foeR(e, ...JINX.first));
const end = e => {
  e.jx = null;
  e.jxAt = T + foeR(e, ...JINX.gap);
};
// 栽倒：普通的当场倒下，精英只掉一截血、愣一会儿
function jxDown(e, i: number, trip: number) {
  if (e.el > 2) {
    hurt(e, e.mhp * JINX.elite, 'item');
    e.stun = Math.max(e.stun, 1);
    end(e);
    return;
  }
  jxSt().fall.push({ x: e.x, y: e.y, i, t0: T, id: e.id, z: e.z, face: e.x < P.x ? 1 : -1, trip });
  e.hp = 0;
  die(e);
}
export function jxAct(e) {
  const s = jxSt(),
    q = e.jx;
  if (!q) {
    if (T < e.jxAt || e.f1g || !onScreen(e)) return;
    if (s.busy.length >= JINX.most) {
      e.jxAt = T + foeR(e, 1, 3);
      return;
    }
    const r = foeRnd(e),
      k = r < JINX.odds.drop ? 'drop' : r < JINX.odds.drop + JINX.odds.trip ? 'trip' : 'slide';
    e.jx = { k, t0: T, i: Math.floor(foeRnd(e) * JINX.things.length), hit: [], a: 0 };
    s.busy.push(e);
    say(k === 'drop' ? '欸？' : '欸——', e.x, e.y - e.r - 26, '#dfe4ec', 18);
    // 脚滑多半朝着你那边去
    if (k === 'slide')
      e.jx.a = foeRnd(e) < 0.6 ? Math.atan2(P.y - e.y, P.x - e.x) + foeR(e, -0.5, 0.5) : foeR(e, 0, TAU);
    return;
  }
  const t = T - q.t0;
  if (q.k === 'drop') {
    if (t < JINX.warn) return;
    sfx('pop');
    spark(e.x, e.y, 8, ['#b8bfcc', '#e8ddc8', '#8a5a3a'], 170);
    near(e.x, e.y, JINX.splash, o => {
      if (o !== e && !o.boss) hurt(o, JINX.foe * (1 + T / 120), 'item', (o.x - e.x) * 3, (o.y - e.y) * 3);
    });
    jxDown(e, q.i, 0);
  } else if (q.k === 'trip') {
    if (t >= JINX.trip) jxDown(e, -1, 1);
  } else if (t < JINX.slide.sec) {
    near(e.x, e.y, JINX.slide.r, o => {
      if (o === e || o.boss || o.nap || q.hit.includes(o.id)) return;
      q.hit.push(o.id);
      const a = Math.atan2(o.y - e.y, o.x - e.x);
      hurt(o, JINX.foe * (1 + T / 120), 'item', Math.cos(a) * 260, Math.sin(a) * 260);
      if (!(o.el > 2)) o.stun = Math.max(o.stun, JINX.slide.stun);
    });
    if (!q.me && Math.hypot(P.x - e.x, P.y - e.y) < e.r + 14 * size() && !(P.inv > 0 || P.dash > 0)) {
      q.me = 1;
      ouch(JINX.me * P.df.dmg, 0, 'jinx');
      P.jxDaze = T + JINX.daze;
    }
  } else if (t > JINX.slide.sec + JINX.slide.lie) end(e);
}
// 出事的时候不自己走路；铲出去那一段直线滑。返回空表示照常走
export function jxMove(e): [number, number] | null {
  const q = e.jx;
  if (!q) return null;
  const t = T - q.t0;
  if (q.k !== 'slide' || t >= JINX.slide.sec) return [0, 0];
  const v = JINX.slide.v * (1 - (0.6 * t) / JINX.slide.sec),
    x = Math.cos(q.a) * v,
    y = Math.sin(q.a) * v;
  if (P.map && mapSd(e.x + x * 0.06, e.y + e.r * 0.75 + y * 0.06) < 12) return [0, 0];
  return [x, y];
}
export const jxTick = () => {
  const s = jxSt();
  if (s.busy.length) s.busy = s.busy.filter(o => o.jx && o.hp > 0 && E.includes(o)); // 清场带走的也让出名额
  if (s.fall.length) s.fall = s.fall.filter(q => T - q.t0 < JINX.lie);
};
// 被铲到愣神的那一下走不动
export const jxSlow = () => (T < (P.jxDaze || 0) ? 0 : 1);
