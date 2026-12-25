// 变身总管：攒进度、变身那一下、把每帧和绘制分给各角色。每个角色的招数在 morph-角色.ts，画面在 morph-角色-draw.ts。
// 别的模块只从这里和 roles.ts 接入。不用对局随机数。
import { P, FX, T } from './state';
import { GOLD, RED } from './gfx';
import { MORPH, MORPH_GAIN } from './morph-data';
import { sfx } from './audio';
import { note, spark } from './stats';
import { calm } from './dom';
import { DISH } from './chef';
import { lionStart, lionStep, lionStop, lionTip } from './morph-lion';
import { stiltsStart, stiltsStep, stiltsStop, stiltsTip } from './morph-stilts';
import { smithStart, smithStep, smithStop, smithTip } from './morph-smith';
import { chefStart, chefStepM, chefStopM, chefTip } from './morph-chef';
import { cubStart, cubStepM, cubStopM, cubTip } from './morph-cub';

// v 是攒到多少，on 是变没变，at 是变身的时刻；o 归各角色自己用
export type Morph = { k: string; v: number; on: number; at: number; soon: number; seen: any; rolls: number; o: any };
type Rule = {
  start: (m: Morph) => void;
  step: (m: Morph, dt: number) => void;
  stop: (m: Morph) => void;
  tip: () => string;
};
// 放在函数里取，免得模块互相引用时还没准备好
const rule = (k: string): Rule =>
  ({
    lion: { start: lionStart, step: lionStep, stop: lionStop, tip: lionTip },
    stilts: { start: stiltsStart, step: stiltsStep, stop: stiltsStop, tip: stiltsTip },
    smith: { start: smithStart, step: smithStep, stop: smithStop, tip: smithTip },
    chef: { start: chefStart, step: chefStepM, stop: chefStopM, tip: chefTip },
    cub: { start: cubStart, step: cubStepM, stop: cubStopM, tip: cubTip },
  })[k];
export const morphNew = (ch: string): Morph | null =>
  MORPH[ch] ? { k: ch, v: 0, on: 0, at: -9, soon: 0, seen: { cai: 0, n: 0, dish: {} }, rolls: 0, o: {} } : null;
export const morphOn = () => !!P.mph?.on;
// 变身后该画哪张主角贴纸，没变就是空
export const morphSp = () => (P.mph?.on ? P.mph.k + '2' : '');

// ---------- 怎么攒 ----------
export function morphKill() {
  const m = P.mph;
  if (m && !m.on && (m.k === 'lion' || m.k === 'smith' || m.k === 'cub')) m.v++;
}
export function morphHit(src: string) {
  const m = P.mph;
  if (m && !m.on && m.k === 'smith' && src === 'ironI') m.v += MORPH_GAIN.iron;
}
export function morphDish(k: string) {
  const m = P.mph;
  if (!m || m.on) return;
  m.v += m.seen.dish[k] ? 1 : 1 + MORPH_GAIN.newDish;
  m.seen.dish[k] = 1;
}
export function morphPal() {
  const m = P.mph;
  if (m && !m.on) m.v += MORPH_GAIN.pal;
}
const HOW: Record<string, () => string> = {
  lion: () => `每打跑一只妖怪攒 1 点，采到一次青攒 ${MORPH_GAIN.cai} 点`,
  stilts: () => `走得稳就攒：每秒攒 1 点，挨打后 ${MORPH_GAIN.calm} 秒内不算`,
  smith: () => `每打跑一只妖怪攒 1 点，铁花每打中一下再攒 ${MORPH_GAIN.iron} 点`,
  chef: () => `每出锅一道菜攒 1 点，头一回做的菜多攒 ${MORPH_GAIN.newDish} 点（一共 ${Object.keys(DISH).length} 种）`,
  cub: () => `每打跑一只妖怪攒 1 点，收一只跟班再攒 ${MORPH_GAIN.pal} 点`,
};
export const morphTip = (k: string) => rule(k).tip();
// 图鉴里的一句
export const morphDex = (k: string) =>
  MORPH[k] ? `攒够 ${MORPH[k].need} 点变成「${MORPH[k].n}」：${HOW[k]()}。${rule(k).tip()}` : '';
// 暂停面板的一行
export function morphRow() {
  const m = P.mph;
  if (!m) return [];
  const d = MORPH[m.k];
  return [
    {
      i: m.k + '2',
      em: '变身',
      b: m.on ? d.n : `${d.n} ${Math.min(99, Math.floor((m.v / d.need) * 100))}%`,
      t: m.on ? rule(m.k).tip() : `${HOW[m.k]()}，攒够 ${d.need} 点就变。${rule(m.k).tip()}`,
    },
  ];
}

// ---------- 变身 ----------
export function morphNow() {
  const m = P.mph;
  if (!m || m.on) return;
  m.on = 1;
  m.at = T;
  m.v = MORPH[m.k].need;
  m.rolls = P.rolls;
  note(MORPH[m.k].hi, 40);
  sfx('evo');
  FX.push({ k: 'wave', x: P.x, y: P.y, r: 420, t: 0, l: 0.8, c: GOLD });
  P.glow = { x: P.x, y: P.y, t: T };
  if (!calm) P.shake = Math.max(P.shake, 0.4);
  spark(P.x, P.y, 40, [GOLD, RED, '#fff'], 320);
  rule(m.k).start(m);
}
export function morphStep(dt: number) {
  const m = P.mph;
  if (!m) return;
  if (m.on) return rule(m.k).step(m, dt);
  if (m.k === 'lion' && P.cai !== m.seen.cai) {
    m.v += Math.max(0, P.cai - m.seen.cai) * MORPH_GAIN.cai;
    m.seen.cai = P.cai;
  }
  if (m.k === 'stilts' && T - P.moodHit >= MORPH_GAIN.calm) m.v += dt;
  const need = MORPH[m.k].need;
  if (!m.soon && m.v >= need * MORPH_GAIN.soon) {
    m.soon = 1;
    if (m.v < need) note(`快要变身「${MORPH[m.k].n}」了！`, 28);
  }
  if (m.v >= need) morphNow();
}
// 收场、跳时间：场上的东西收走，变身留着
export function morphStop() {
  const m = P?.mph;
  if (m?.on) rule(m.k).stop(m);
}
