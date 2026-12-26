// 噩梦的“夜里变数”：什么时候来、来哪件、管多久。数值和文案在 omen-data.ts
import { P, T, GEM, rn } from './state';
import { DF } from './data-world';
import { OMEN, OMENS } from './omen-data';
import { note } from './stats';
import { sfx } from './audio';
import { use } from './items';
import { add, bossIn, edge, eliteKind } from './spawn';
import { mapPut } from './map';

const st = () => (P.om ||= { i: 0, k: '', end: 0, got: [] }) as { i: number; k: string; end: number; got: string[] };
export const omenOn = (k: string) => P.om?.k === k && T < P.om.end && !P.won;
export const omenSp = () => (omenOn('wind') ? OMEN.wind : 1);
export const omenHit = () => (omenOn('mad') ? OMEN.mad : 1);
export const omenCd = () => (omenOn('damp') ? OMEN.damp : 1);
export const omenMore = () => (omenOn('calm') ? OMEN.calm : 1);
export const omenLeft = (): [(typeof OMENS)[string], number] | null =>
  P.om && omenOn(P.om.k) ? [OMENS[P.om.k], P.om.end - T] : null;

// 下面三个求签（lot.ts）也用
export function omenElites(n: number) {
  for (let i = 0; i < n; i++) {
    let e = eliteKind();
    if (e === 'jing') e = 'stone'; // 镜妖自己带着一队，不凑这个热闹
    (add(e, ...edge(), { el: T > 440 ? 15 : 11, z: 2 }) as any).bare = 1;
  }
}
export function omenXi(times: number) {
  // 他也跟着长了本事，不然这时候一碰就倒
  const b = bossIn('xi', true);
  b.hp = b.mhp = b.hp * times;
  (b as any).bare = 1;
}
export function omenGift(n: number) {
  for (let i = 0; i < n; i++) {
    const gx = P.x + (i % 2 ? -90 : 90),
      [x, y] = P.map ? mapPut(gx, P.y) : [gx, P.y];
    GEM.push({ k: 'packet', x, y });
  }
}
function omenPick() {
  const s = st(),
    bad = rn.ev() < OMEN.bad ? 1 : 0,
    fresh = Object.keys(OMENS).filter(k => !s.got.includes(k)),
    side = fresh.filter(k => OMENS[k].bad === bad),
    pool = side.length ? side : fresh;
  return pool[(rn.ev() * pool.length) | 0];
}
export function omenGo(k = omenPick()) {
  const s = st(),
    o = OMENS[k];
  s.got.push(k);
  s.k = k;
  s.end = o.last ? T + OMEN.sec : 0;
  if (k === 'empty') P.nofood = Math.max(P.nofood, s.end);
  if (k === 'elites') omenElites(OMEN.elites);
  if (k === 'back') omenXi(OMEN.back);
  if (k === 'gift') omenGift(OMEN.gifts);
  if (k === 'feast') {
    P.hp = P.mhp;
    P.sh = Math.min(6, P.sh + 3);
  }
  if (k === 'pend') P.pend += 2;
  if (k === 'crowd') use('crowd');
  note(o.say, 32); // 放最后，盖住召怪时自己的提示
  sfx(o.bad ? 'gong' : 'evo');
}
export function omenTick() {
  if (P.df !== DF[2] || P.won || P.daily) return;
  const s = st(),
    at = OMEN.at[s.i];
  if (at === undefined || T < at) return;
  s.i++;
  if (T < at + OMEN.late) omenGo();
}
