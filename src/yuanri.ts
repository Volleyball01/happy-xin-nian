// 彩蛋：一局里做到四件事，对上王安石《元日》的四句。绘制在 fu-draw.ts。
import { P, E, setE, setEB } from './state';
import { sfx } from './audio';
import { die } from './combat';
import { ach, onScreen } from './stats';
import { lightsFest } from './lights';
import { cpPair } from './couplet';

export const YR = {
  boom: 66, // 爆竹、烟花累计打倒多少只
  show: 2.6, // 一句亮几秒
  all: 4.5, // 四句齐了亮几秒
  poem: ['爆竹声中一岁除', '春风送暖入屠苏', '千门万户曈曈日', '总把新桃换旧符'],
  hint: ['让爆竹和烟花多响几回', '还差一杯暖酒', '等满院灯火通明', '门上要贴成一对'],
};
export const yrNew = () => ({
  boom: 0,
  wine: 0,
  lit: [0, 0, 0, 0],
  q: [] as number[],
  show: null as null | { i: number; t: number; l: number },
  done: 0,
  owe: 0, // 欠着的强化：诗亮完再给，中途开演跨年也不丢
});
// 打倒一只小怪时记一下是不是爆竹或烟花干的（下联的烟花也算）
export function yrKill(e, src: string) {
  if (!e.boss && (src === 'cracker' || src === 'firework' || (src === 'couplet' && P.cp.l === 'fire'))) P.yr.boom++;
}
export function yrLight(i: number) {
  const y = P.yr;
  if (y.lit[i]) return;
  y.lit[i] = 1;
  y.q.push(i);
}
// 四句齐了：清掉满屏小怪，放烟花；强化等这首诗亮完再给
function yrAll() {
  const y = P.yr;
  y.done = 1;
  y.owe = 1;
  y.show = { i: 4, t: 0, l: YR.all };
  for (const e of [...E]) if (e.hp > 0 && !e.boss && !(e.el > 2) && onScreen(e)) die(Object.assign(e, { hp: 0 }));
  setE(E.filter(e => e.hp > 0));
  setEB([]);
  P.shake = 0.5;
  lightsFest(7);
  sfx('full');
  ach('yuanri');
}
export function yrStep(dt: number) {
  const y = P.yr;
  if (y.boom >= YR.boom) yrLight(0);
  if (y.wine) yrLight(1);
  if (P.moodOn) yrLight(2);
  if (cpPair()) yrLight(3);
  if (y.show && (y.show.t += dt) >= y.show.l) {
    y.show = null;
  }
  if (y.owe && y.show?.i !== 4) {
    y.owe = 0;
    P.pend++;
  }
  if (!y.show && y.q.length) {
    y.show = { i: y.q.shift(), t: 0, l: YR.show };
    sfx('cpheal');
  }
  if (!y.done && !y.show && !y.q.length && y.lit.every(Boolean)) yrAll();
}
