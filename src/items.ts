// 道具、圣旨和大招
import { mode, P, E, setEB, setHZ, FX, GEM, ZN, AL, M } from './state';
import { TAU } from './util';
import { RED, GOLD } from './gfx';
import { FOOD, ITEM } from './data-world';
import { sfx } from './audio';
import { pw, say, near, onScreen, note, heal } from './stats';
import { hurt, die, push, boom, lvD } from './combat';
import { gods } from './events';

export function use(k) {
  M.seen[k] = 1;
  const it = FOOD[k] || ITEM[k];
  if (it) say(it[1], P.x, P.y - 58, '#ffe9a8', 20);
  sfx('level');
  if (k === 'dumpling') heal(30);
  if (k === 'laba') P.bf.laba = 10;
  if (k === 'candy') P.bf.candy = 10;
  if (k === 'wine') P.bf.wine = 12;
  if (k === 'cake') P.bf.cake = 8;
  if (k === 'gold') P.bf.gold = 5;
  if (k === 'mirror') P.bf.mirror = 9;
  if (k === 'mist') P.bf.mist = 6;
  if (k === 'shield') P.sh = Math.min(6, P.sh + 3);
  if (k === 'bomb') {
    boom(P.x, P.y, 300, 130 * lvD(), 'item', true);
    P.shake = 0.6;
  }
  if (k === 'poison') ZN.push({ k: 'poison', x: P.x, y: P.y, r: 150, t: 0, l: 9, d: 16 * lvD(), src: 'item', tk: 0 });
  if (k === 'crowd')
    for (let i = 0; i < 6; i++) AL.push({ k: 'villager', a: (i / 6) * TAU, x: P.x, y: P.y, t: 0, l: 10, cd: i * 0.15 });
  if (k === 'dispel') {
    setEB([]);
    near(P.x, P.y, 420, e => push(e, 1300, 1.6));
    FX.push({ k: 'wave', x: P.x, y: P.y, r: 420, t: 0, l: 0.6, c: '#ffb35c' });
  }
  if (k === 'horse') for (const o of GEM) if (o.k === 'coin') o.fly = 300;
  if (k === 'packet') P.q.push(gods);
}
export function edict() {
  setEB([]);
  setHZ([]);
  P.shake = 0.8;
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 700, t: 0, l: 0.8, c: GOLD });
  for (const e of [...E]) {
    if (e.boss) {
      e.stun = 5;
      hurt(e, (e.mhp * 0.08) / pw(), 'item', 0, 0, 1);
    } else if (e.el > 2) hurt(e, (e.mhp * 0.3) / pw(), 'item', 0, 0, 1);
    else if (onScreen(e)) die(Object.assign(e, { hp: 0 }));
  }
  for (let i = 0; i < 4; i++)
    AL.push({ k: 'guard', x: P.x + Math.cos(i * 1.57) * 50, y: P.y + Math.sin(i * 1.57) * 50, t: 0, l: 25, cd: 0 });
}
export function ult() {
  if (mode !== 'play' || P.ult < 100) return;
  P.ult = 0;
  P.inv = Math.max(P.inv, 1.6);
  P.shake = 1;
  setEB([]);
  setHZ([]);
  sfx('roar');
  note('醒狮吼！', 40);
  FX.push({ k: 'ult', x: P.x, y: P.y, t: 0, l: 0.9 });
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 620, t: 0, l: 0.7, c: RED });
  for (const e of [...E])
    if (onScreen(e)) {
      const q = Math.max(200 * lvD(), e.boss ? e.mhp * 0.035 : 0);
      hurt(e, q / (e.boss ? pw() : 1), 'ult', 0, 0, 1);
      if (e.hp > 0) push(e, 700, e.boss ? 3 : 2.5);
    }
}
