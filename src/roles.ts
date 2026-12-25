// 三个有专门玩法的角色共用的入口：别的模块只认这里，具体规则在 dragon.ts、chef.ts、cub.ts。
import { LIONM } from './morph-lion';
import { P } from './state';
import { WP } from './data-gear';
import { DRG, CHEF, CUB } from './roles-data';
import { dragonNew, dragonStep, dragonStop, dragonHung, dragonMax } from './dragon';
import { chefNew, chefStep, chefStop, chefKill, chefLab, DISH, dishKeys } from './chef';
import { morphNew, morphNow, morphStep, morphStop, morphKill, morphSp, morphRow, morphDex } from './morph';
import { cubNew, cubStep, cubStop, cubFill } from './cub';

// 换角色、开局时调用：把角色自己的状态配齐
export function roleNew(ch: string) {
  P.seg = [];
  P.drg = P.chef = P.cub = null;
  P.mph = morphNew(ch);
  if (ch === 'dragon') dragonNew();
  if (ch === 'chef') chefNew();
  if (ch === 'cub') cubNew();
}
// 每帧由 step() 调用，排在武器后面、子弹前面
export function roleStep(dt: number) {
  if (P.drg) dragonStep(dt);
  if (P.chef) chefStep(dt);
  if (P.cub) cubStep(dt);
  morphStep(dt);
}
// 收场、跳时间：场上的东西收走，龙的长度和手里的食材留着
export function roleStop() {
  if (P?.drg) dragonStop();
  if (P?.chef) chefStop();
  if (P?.cub) cubStop();
  morphStop();
}
export const roleKill = e => {
  if (P.chef) chefKill(e);
  morphKill();
};
// 三个倍率，没有对应角色时都是 1
export const rolePw = () => (P.chef?.hot > 0 ? 1 + CHEF.hot.pw : 1);
export const roleSpeed = () => (P.cub?.jump > 0 ? CUB.jump.sp : 1);
export const roleLoud = (src: string) => (P.cub && CUB.loud.includes(src) ? CUB.loudMul : 1);
// 现在该画哪张主角贴纸
export const heroKey = () => (P.drg?.gold ? 'dragon2' : morphSp() || (P.cub?.jump > 0 ? 'cubJ' : P.ch));
// 翻滚多久、多快：金狮王的狮扑飞得更久更远
export const rollSec = () => (P.mph?.on && P.mph.k === 'lion' ? LIONM.pounce.air : 0.22);
export const rollV = () => (P.mph?.on && P.mph.k === 'lion' ? LIONM.pounce.v : 660);
export const roleHop = () => (P.cub?.jump > 0 ? -Math.sin((1 - P.cub.jump / CUB.jump.sec) * Math.PI) * 16 : 0);

const rolePct = (x: number) => `${Math.round(x * 100)}%`;
// 图鉴里的详细玩法
export const ROLE_MORE: Record<string, () => string> = {
  dragon: () =>
    `开局 ${DRG.start} 节，每吃一样东西接一节，最多 ${DRG.max} 节。爆竹、灯笼、铜锣、剪刀、烟花、铁花、糖葫芦串会挂到第 ${DRG.arm.at.map(i => i + 1).join('、')} 节上，慢慢地再发一份 ${rolePct(DRG.arm.m)} 伤害的攻击。翻滚时甩尾扫一圈，路上留下纸龙 ${DRG.paper.sec} 秒。长满 ${DRG.max} 节又有一件进化武器，就化成金龙`,
  chef: () =>
    `打跑妖怪掉食材，捡够 ${CHEF.need} 样自动支锅。哪样最多就出哪道菜：${dishKeys.map(k => `${DISH[k].ing}多出${DISH[k].n}（${DISH[k].d()}）`).join('，')}。颠勺会自动打身边的妖怪`,
  cub: () =>
    `走近小年兽妖怪，它会愣一下，然后跑来跟着走，愣住以后谁也伤不着它，每 ${CUB.joinCd} 秒最多来一只；凑够 ${CUB.need} 只，吼一声全撒出去。它怕响：爆竹、烟花、铜锣时不时吓得它一蹿，可是伤害 +${rolePct(CUB.loudMul - 1)}`,
};
// 图鉴里的一段：平时的玩法加上变身
export const roleDex = (k: string) => [ROLE_MORE[k]?.(), morphDex(k)].filter(Boolean).join('。');
export type RoleRow = { i: string; em: string; b: string; pip?: [number, number]; t: string };
// 暂停面板的“角色”一栏
export function roleRows(): RoleRow[] {
  return [...roleOwn(), ...morphRow()];
}
function roleOwn(): RoleRow[] {
  const d = P.drg,
    c = P.chef,
    b = P.cub;
  if (d) {
    const n = P.seg.length,
      hung = dragonHung(),
      evo = Object.keys(P.evo).length > 0;
    return [
      {
        i: 'scale',
        em: '接龙',
        b: `${n} / ${DRG.max} 节`,
        t: dragonMax() ? '龙已经长满了' : '每吃一样东西接一节，碰到就伤敌',
      },
      {
        i: hung[0] || 'lantern',
        em: '挂武器',
        b: hung.length ? hung.map(k => WP[k].n).join('、') : '还没挂上',
        t: `能挂的武器依次挂到第 ${DRG.arm.at.map(i => i + 1).join('、')} 节，出手慢一些，再发一份 ${rolePct(d.gold ? DRG.arm.gold : DRG.arm.m)} 伤害的攻击。雷符和香炉不能挂`,
      },
      {
        i: 'dragon',
        em: '翻滚',
        b: '甩尾留纸龙',
        t: `龙身甩一圈扫开妖怪，路上留下一段纸龙，伤敌 ${DRG.paper.sec} 秒`,
      },
      {
        i: 'dragon2',
        em: '化龙',
        b: d.gold
          ? '金龙现世'
          : `还差${[!dragonMax() && `${DRG.max - n} 节`, !evo && '一件进化武器'].filter(Boolean).join('和')}`,
        t: `长满 ${DRG.max} 节，又有一件进化武器，就化成金龙：龙身伤害 +${rolePct(DRG.gold.d - 1)}，挂着的武器伤害变成 ${rolePct(DRG.arm.gold)}，甩尾一路炸烟花`,
      },
    ];
  }
  if (c)
    return [
      {
        i: 'wok',
        em: '食材',
        b: `${c.got.length} / ${CHEF.need} 样`,
        t: `捡够 ${CHEF.need} 样自动支锅，哪样最多出哪道菜，一样多时听最后捡的。已经出锅 ${c.n} 道`,
      },
      ...dishKeys.map(k => ({ i: 'ing_' + k, em: DISH[k].ing, b: DISH[k].n, t: DISH[k].d() })),
      {
        i: 'ladle',
        em: '颠勺',
        b: '自动打身边的妖怪',
        t: `每 ${CHEF.ladle.cd} 秒颠一下，扫开一片；支锅时再颠 ${CHEF.wok.toss} 下，烫一圈`,
      },
    ];
  if (b)
    return [
      {
        i: 'nian',
        em: '跟班',
        b: `${b.f.length} / ${CUB.need} 只`,
        t: `走近小年兽妖怪，它愣一下就跑来跟着你，还会撞开别的妖怪。凑够 ${CUB.need} 只，吼一声全撒出去`,
      },
      {
        i: 'cracker',
        em: '怕响',
        b: `伤害 +${rolePct(CUB.loudMul - 1)}`,
        t: `爆竹、烟花、铜锣用起来更狠，就是时不时吓得一蹿，那 ${CUB.jump.sec} 秒跑得快 ${rolePct(CUB.jump.sp - 1)}`,
      },
    ];
  return [];
}
// 练功房的快捷按钮：[按钮名, 键]
export const roleLabBtns = (): [string, string][] => [
  ...roleLabOwn(),
  ...((P.mph && !P.mph.on ? [['马上变身', 'morph']] : []) as [string, string][]),
];
const roleLabOwn = (): [string, string][] =>
  P.drg
    ? [['龙身接满', 'full']]
    : P.chef
      ? dishKeys.map(k => [`来一锅${DISH[k].n}`, k])
      : P.cub
        ? [['跟班凑齐', 'full']]
        : [];
export function roleLabDo(k: string) {
  if (k === 'morph') return morphNow();
  if (P.drg) while (P.seg.length < DRG.max) P.seg.push({ ...(P.seg.at(-1) || { x: P.x, y: P.y }) });
  if (P.chef) chefLab(k);
  if (P.cub) cubFill();
}
