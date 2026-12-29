// 找得到：年货摊、赌局、灯谜这类能走过去的地方，和地上的道具（铜钱除外），加一个跳动的金箭头。
// 画在妖怪和特效上面、敌人子弹下面，挤满了也看得见，又不挡要躲的东西。只是画，不改规则
import { P, OB, GEM, T } from './state';
import { g, GOLD, PAPER, poly, rect, arc } from './gfx';
import { calm } from './dom';

export const MARK = {
  bob: 5, // 箭头上下跳多少
  itemUp: 34, // 道具上方多高
  spotUp: 78, // 摊位上方多高
};
const MARK_NAME: Record<string, string> = { market: '年货摊', gamble: '赌局', riddle: '灯谜', papercut: '剪窗花' };
// 朝下的小箭头，金色描边
function markArrow(x: number, y: number, s: number) {
  poly('#3a1416', x - 9 * s, y - 11 * s, x + 9 * s, y - 11 * s, x, y + 2 * s);
  poly(GOLD, x - 7 * s, y - 10 * s, x + 7 * s, y - 10 * s, x, y);
}
export function markTop(vis: (o: any, m?: number) => boolean) {
  const bob = calm ? 0 : Math.sin(T * 5) * MARK.bob;
  for (const o of OB) {
    const n = MARK_NAME[o.k];
    if (!n || o.gone || !vis(o, 120)) continue; // gone：收摊了，正在淡出
    const y = o.y - MARK.spotUp + bob;
    g.font = '700 13px system-ui,"Microsoft YaHei",sans-serif';
    const w = g.measureText(n).width + 16;
    rect('#3a1416', o.x - w / 2 - 2, y - 32, w + 4, 24, 12);
    rect(PAPER, o.x - w / 2, y - 30, w, 20, 10);
    g.fillStyle = '#8a1b22';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(n, o.x, y - 20);
    g.textBaseline = 'alphabetic';
    markArrow(o.x, y, 1);
  }
  for (const q of GEM) {
    if (q.k === 'coin' || q.fly || q.air || !vis(q)) continue; // 还在空中的等落地再标
    // 道具：脚下一圈金边，头上一个小箭头
    g.globalAlpha = 0.85;
    arc(GOLD, 2.5, q.x, q.y, 24 + (calm ? 0 : Math.sin(T * 6) * 2), 0, 7);
    g.globalAlpha = 1;
    markArrow(q.x, q.y - MARK.itemUp + bob * 0.6, 0.7);
  }
}
