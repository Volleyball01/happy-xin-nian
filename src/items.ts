// 道具、圣旨和大招
import { W, mode, P, E, setEB, setHZ, FX, GEM, ZN, AL, T, M } from './state';
import { TAU } from './util';
import { RED, GOLD } from './gfx';
import { FOOD, ITEM, DUR, GUARD } from './data-world';
import { sfx } from './audio';
import { pw, say, near, onScreen, note, heal, ach } from './stats';
import { hurt, die, push, boom, lvD } from './combat';
import { gods } from './events';
import { scratchAsk } from './happen2';
import { quipTrigger } from './quips';
import { pcBusy } from './papercut';
import { zdCast, zdBusy } from './zodiac';
import { lfOn } from './lantern';
import { dishAdd } from './happen4';

export function use(k) {
  M.seen[k] = 1;
  if (k === 'wine') P.yr.wine = 1;
  const it = FOOD[k] || ITEM[k];
  if (FOOD[k]) {
    P.eat = (P.eat || 0) + 1;
    dishAdd(k);
    if (P.eat >= 30) ach('eat30');
    quipTrigger('eat');
  }
  if (it) say(it[1], P.x, P.y - 58, '#ffe9a8', 20);
  sfx('level');
  if (k === 'dumpling') heal(30);
  if (k === 'laba') P.bf.laba = DUR.laba;
  if (k === 'candy') P.bf.candy = DUR.candy;
  if (k === 'wine') P.bf.wine = DUR.wine;
  if (k === 'cake') P.bf.cake = DUR.cake;
  if (k === 'gold') P.bf.gold = DUR.gold;
  if (k === 'mirror') P.bf.mirror = DUR.mirror;
  if (k === 'mist') P.bf.mist = DUR.mist;
  if (k === 'shield') P.sh = Math.min(6, P.sh + 3);
  if (k === 'bomb') {
    boom(P.x, P.y, 300, 130 * lvD(), 'item', true);
    P.shake = 0.6;
  }
  if (k === 'poison') ZN.push({ k: 'poison', x: P.x, y: P.y, r: 150, t: 0, l: 9, d: 16 * lvD(), src: 'item', tk: 0 });
  if (k === 'crowd')
    for (let i = 0; i < 6; i++)
      AL.push({ k: 'villager', a: (i / 6) * TAU, x: P.x, y: P.y, t: 0, l: DUR.villager, cd: i * 0.15 });
  if (k === 'dispel') {
    setEB([]);
    near(P.x, P.y, 420, e => push(e, 1300, 1.6));
    FX.push({ k: 'wave', x: P.x, y: P.y, r: 420, t: 0, l: 0.6, c: '#ffb35c' });
  }
  if (k === 'horse') for (const o of GEM) if (o.k === 'coin') o.fly = 300;
  if (k === 'packet') P.q.push(gods);
  if (k === 'scratch') P.q.push(scratchAsk);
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
  // 从画面两边列队冲进来
  for (let i = 0; i < GUARD.n; i++) {
    const d = i % 2 ? 1 : -1;
    AL.push({
      k: 'guard',
      i,
      x: P.x + d * (Math.min(W / 2, 520) + (i >> 1) * 26),
      y: P.y + ((i >> 1) - 1.5) * 46,
      t: 0,
      l: DUR.guard,
      cd: 0,
      cd2: 1,
      face: -d,
    });
  }
}
export function ult() {
  if (mode !== 'play' || P.winT > 0 || pcBusy() || lfOn() || (!P.labUlt && P.ult < 100)) return;
  if (P.labUlt && zdBusy()) return; // 练功房无冷却时，等上一招放完
  quipTrigger('ult');
  P.ult = P.labUlt ? 100 : 0;
  P.inv = Math.max(P.inv, 1.6);
  P.shake = 1;
  setEB([]);
  setHZ([]);
  sfx('roar');
  if (!P.zo.k) note('醒狮吼！', 40);
  P.glow = { x: P.x, y: P.y, t: T }; // 吼亮夜空，lights.ts 画
  FX.push({ k: 'ult', x: P.x, y: P.y, t: 0, l: 0.9 });
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 620, t: 0, l: 0.7, c: RED });
  for (const e of [...E])
    if (onScreen(e)) {
      // 选了生肖，小怪只推开，留给紧接着的招
      if (!P.zo.k || e.boss || e.el > 2) {
        const q = Math.max(200 * lvD(), e.boss ? e.mhp * 0.035 : 0);
        hurt(e, q / (e.boss ? pw() : 1), 'ult', 0, 0, 1);
      }
      if (e.hp > 0) push(e, 700, e.boss ? 3 : 2.5);
    }
  zdCast();
}
