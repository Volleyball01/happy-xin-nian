// 后加的妖怪的总管：出怪比例、熊孩子和瞌睡鬼什么时候来、每只怎么走、打倒以后、画法。别的模块只从这里接入。
// 规则写在 foes-1.ts、foes-2.ts，画面写在同名的 -draw.ts，数值和文案在 foes-data.ts。
import { P, E, T, W, H, BS, rn } from './state';
import { shuf, wpick, mul } from './save';
import { add, edge } from './spawn';
import { mapSd } from './map';
import { FOE, FOES } from './foes-data';
import { foes1, foe1Tick } from './foes-1';
import { foes2, foe2Tick, foe2Slow, foe2Ground, foe2Top } from './foes-2';
import { poorRules, poorSlow, poorTick } from './poor4';
import { poorTop } from './poor4-draw';
import { jxSlow } from './jinx';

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

// 开局排个顺序：结伴、百鬼夜行、精英从里面挑，每日一局人人相同
export function foesNew() {
  P.foes = shuf(Object.keys(FOES), rn.en);
  P.napC = {};
  P.napAt = 0;
  // 骰子、土地公的坑、瞌睡鬼睡哪儿各有各的随机，不受别的事打乱，每日一局人人一样
  const a = (rn.en() * 4294967296) | 0;
  P.fr = { dice: mul(a), dig: mul(a ^ 0x5bd1e995), bolt: mul(a ^ 0x2545f491), nap: a, lot: mul(a ^ 0x1b873593), c: {} };
  P.bratAt = 0;
  P.foeFx = { cd: 0, luck: 0 };
}
// 这时候出的怪里鬼怪占多少
export function ghostShare(t: number) {
  const s = FOE.share;
  if (t <= s[0][0]) return 0;
  for (let i = 1; i < s.length; i++) {
    const [a, x] = s[i - 1],
      [b, y] = s[i];
    if (t < b) return x + ((y - x) * (t - a)) / (b - a);
  }
  return s[s.length - 1][1];
}
const ghostTab = Object.fromEntries(Object.entries(FOE.ghost).map(([k, w]) => [k, [w]]));
export const foeGhost = () => wpick(ghostTab, rn.en);

// 熊孩子隔一阵来一个
function bratTick() {
  const b = FOE.brat;
  if (T < b.from || P.winT > 0) return;
  P.bratAt ||= T + rn.en() * b.gap[0];
  if (T < P.bratAt) return;
  P.bratAt = T + b.gap[0] + rn.en() * (b.gap[1] - b.gap[0]);
  if (E.filter(e => e.k === 'brat' && e.hp > 0).length < b.max) add('brat', ...edge());
}
// 瞌睡鬼：把地图分成格子，屏幕外的格子靠近时决定这格睡不睡一只，走过去才看见
function napTick() {
  const n = FOE.nap;
  if (T < n.from || P.winT > 0 || T < (P.napT || 0)) return;
  P.napT = T + 0.25;
  if (T > P.napAt) {
    // 走过很久的格子不用记了
    P.napAt = T + 30;
    for (const k in P.napC) if (T - P.napC[k] >= n.again) delete P.napC[k];
  }
  const x0 = W / 2 + 60,
    y0 = H / 2 + 60,
    ci = Math.floor(P.x / n.cell),
    cj = Math.floor(P.y / n.cell),
    ri = Math.ceil(x0 / n.cell) + 1,
    rj = Math.ceil(y0 / n.cell) + 1;
  for (let i = ci - ri; i <= ci + ri; i++)
    for (let j = cj - rj; j <= cj + rj; j++) {
      const key = i + ',' + j,
        seen = P.napC[key];
      if (seen && T - seen < n.again) {
        // 还在身边的格子一直算刚走过，离开以后才重新计时
        P.napC[key] = T;
        continue;
      }
      const r = mul(P.fr.nap ^ Math.imul(i, 73856093) ^ Math.imul(j, 19349663)),
        x = (i + 0.15 + r() * 0.7) * n.cell,
        y = (j + 0.15 + r() * 0.7) * n.cell;
      if (Math.abs(x - P.x) < x0 && Math.abs(y - P.y) < y0) {
        P.napC[key] ||= T; // 已经在眼前的格子不凭空冒出来
        continue;
      }
      P.napC[key] = T;
      if (r() >= n.odds || (P.map && mapSd(x, y) < 24)) continue;
      const e = add('sleepy', x, y) as any;
      e.nap = 1;
    }
}
// 每只新怪有自己的一串随机，按“这一局第几只这种怪”定，每日一局人人一样
export const foeRnd = (e): number =>
  (e.rg ||= mul(
    (P.fr?.nap ?? 1) ^ Math.imul((e.no2 ||= 1) + e.k.charCodeAt(0) * 4099 + e.k.length * 131, 0x9e3779b1),
  ))();
export const foeR = (e, a: number, b: number) => a + foeRnd(e) * (b - a);
export const foeBorn = e => {
  const r = book()[e.k];
  if (!r) return;
  const c = (P.fr ||= { c: {}, nap: 1 }).c;
  e.no2 = c[e.k] = (c[e.k] || 0) + 1;
  r.born?.(e);
};
export const foeDie = e => book()[e.k]?.die?.(e);
export const foeHurt = (e, src: string) => book()[e.k]?.hurt?.(e, src) ?? 1;
export const foeHit = (e, d: number, src: string) => book()[e.k]?.hit?.(e, d, src);
// 光环类的影响每帧重新算：规则在 act 里把数写进 P.foeFx，取最大的那个
export const foeFrame = () => {
  if (P.foeFx) P.foeFx.cd = P.foeFx.luck = 0;
  // 平时出怪关着的时候（练功房、剧情）它们也不来
  if (P.spawn < 1e5 && !P.labNoSpawn) {
    bratTick();
    napTick();
  }
  foe1Tick();
  foe2Tick();
  poorTick();
};
export const foeCd = () => 1 + (P.foeFx?.cd || 0); // 武器冷却变长
export const foeLuck = () => -(P.foeFx?.luck || 0);
export const foeSpeed = () => foe2Slow() * poorSlow() * jxSlow(); // 被年糕、欠条粘脚
export const foeTop = () => {
  foe2Top();
  poorTop();
}; // 盖在最上面的：飞着的鞭炮、碎片、牌子
export const foeGround = () => {
  foe2Ground();
  for (const e of E) if (e.hp > 0) book()[e.k]?.ground?.(e);
};
