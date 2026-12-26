// 后加的妖怪的总管：每局抽几种、出怪权重、每只怎么走、打倒以后、画法。别的模块只从这里接入。
// 规则写在 foes-1.ts、foes-2.ts，画面写在同名的 -draw.ts，数值和文案在 foes-data.ts。
import { P, E, T, rn } from './state';
import { shuf } from './save';
import { FOE, FOES } from './foes-data';
import { foes1, foe1Tick } from './foes-1';
import { foes2, foe2Tick, foe2Slow, foe2Ground, foe2Top } from './foes-2';
import { poorRules, poorSlow, poorTick } from './poor4';
import { poorTop } from './poor4-draw';

export type FoeRule = {
  born?: (e: any) => void;
  // 每帧一次，做走路以外的事（喷东西、放圈）。被打晕、定住、串在签上时不调用
  act?: (e: any, dt: number, m: number) => void;
  // 想怎么走：(ux, uy) 是绕开地形后朝玩家的单位方向，m 是离玩家多远，s 是这一刻的速度（已算下雪、年糕、减速，晕住时是 0）。返回每秒位移；不写就直奔玩家
  move?: (e: any, dt: number, ux: number, uy: number, m: number, s: number) => [number, number];
  hurt?: (e: any, src: string) => number; // 受伤倍率
  hit?: (e: any, d: number, src: string) => void; // 挨打以后，d 是实际掉的血
  die?: (e: any) => void; // 真正打倒以后（清场不算）。要加新怪用 add()，别在这里改 E 数组
  draw?: (e: any, face: number) => boolean; // 自己画整只就返回 true；不写就用 SP[编号] 贴纸，会自动晃动、闪白
  over?: (e: any) => void; // 画在贴纸上面的，例如头顶的字、光圈
  ground?: (e: any) => void; // 画在脚下的圈
};
let foeBook: Record<string, FoeRule> = null;
const book = () => (foeBook ||= { ...foes1(), ...foes2(), ...poorRules() });
export const foeRule = (k: string): FoeRule | undefined => book()[k];

// 开局抽几种。每日一局人人相同
export function foesNew() {
  P.foes = shuf(Object.keys(FOES), rn.en).slice(0, FOE.pick);
  P.foeFx = { cd: 0, luck: 0 };
}
// 加进出怪权重表
export const foeWeights = (): Record<string, [number]> =>
  Object.fromEntries((P.foes || []).map((k, i) => [k, [T > FOE.from[i] ? FOES[k].w : 0]]));
export const foeBorn = e => book()[e.k]?.born?.(e);
export const foeDie = e => book()[e.k]?.die?.(e);
export const foeHurt = (e, src: string) => book()[e.k]?.hurt?.(e, src) ?? 1;
export const foeHit = (e, d: number, src: string) => book()[e.k]?.hit?.(e, d, src);
// 光环类的影响每帧重新算：规则在 act 里把数写进 P.foeFx，取最大的那个
export const foeFrame = () => {
  if (P.foeFx) P.foeFx.cd = P.foeFx.luck = 0;
  foe1Tick();
  foe2Tick();
  poorTick();
};
export const foeCd = () => 1 + (P.foeFx?.cd || 0); // 武器冷却变长
export const foeLuck = () => -(P.foeFx?.luck || 0);
export const foeSpeed = () => foe2Slow() * poorSlow(); // 被年糕、欠条粘脚
export const foeTop = () => {
  foe2Top();
  poorTop();
}; // 盖在最上面的：飞着的鞭炮、碎片、牌子
export const foeGround = () => {
  foe2Ground();
  for (const e of E) if (e.hp > 0) book()[e.k]?.ground?.(e);
};
