// 饺子里有枚硬币：盯住藏硬币的那只，交换几次后挑一个。停下来玩的面板，数值在 happen4-data.ts。
import { P } from './state';
import { $, calm } from './dom';
import { mul } from './save';
import { say, spark, note, heal } from './stats';
import { ac, tone, sfx } from './audio';
import { ask, pid } from './panel';
import { icon } from './sprites';
import { RED, GOLD } from './gfx';
import { hapSfx, hapAsk } from './happen';
import { h4Spot, dishAdd } from './happen4';
import { DUMP } from './happen4-data';

export function dumpStart(s) {
  const q = h4Spot(s.r, 130, 200);
  Object.assign(s, { x: q.x, y: q.y, seed: (s.r() * 4294967296) | 0 });
  note('有一盘饺子，里头藏着枚硬币', 28);
  hapSfx('get');
}
export function dumpStep(s) {
  if (s.t > 0.8 && Math.hypot(s.x - P.x, s.y - P.y) < DUMP.touch) {
    const seed = s.seed;
    hapAsk(() => dumpShow(seed));
    return true;
  }
  if (s.t < DUMP.sec) return false;
  note('饺子让小年兽端走啦', 24);
  return true;
}
// 硬币一开始在哪、怎么换、最后在哪（0 左 1 中 2 右）
export function dumpPlan(seed: number) {
  const r = mul(seed),
    start = (r() * 3) | 0,
    swaps: [number, number][] = [];
  let at = start,
    last = -1;
  for (let i = 0; i < DUMP.swaps; i++) {
    let k = (r() * 3) | 0;
    if (k === last) k = (k + 1) % 3; // 同一对连着换两次等于没换
    last = k;
    const [a, b] = (
      [
        [0, 1],
        [1, 2],
        [0, 2],
      ] as [number, number][]
    )[k];
    swaps.push([a, b]);
    at = at === a ? b : at === b ? a : at;
  }
  return { start, swaps, end: at };
}
const DUMP_SPOT = ['左边', '中间', '右边'];
const dumpHtml = (msg: string, coin = -1) =>
  `<div class="dg${calm ? ' calm' : ''}">${[0, 1, 2]
    .map(
      i =>
        `<div class="dg-d" style="--x:${i}">${i === coin ? `<i><img alt="硬币" src="${icon('dgCoin')}"></i>` : ''}<img alt="饺子" src="${icon('dumpling')}"></div>`,
    )
    .join('')}<p>${msg}</p></div>`;
export function dumpShow(seed: number) {
  const plan = dumpPlan(seed),
    gap = calm ? DUMP.calmGap : DUMP.gap;
  ask('硬币饺子', '盯住藏硬币的那只', [], {
    html: dumpHtml('硬币在这只里', plan.start),
    acts: [['不看了，直接猜', () => dumpPick(seed), 1]],
  });
  const mine = pid,
    spot = [0, 1, 2]; // 第 i 个元素现在站在哪个位置
  const box = () => Array.from(($('menu') as any).querySelectorAll('.dg-d')) as any[];
  const later = (ms: number, f: () => void) => setTimeout(() => pid === mine && f(), ms);
  later(DUMP.show, () => {
    const el = box();
    el.forEach(o => o.querySelector('i')?.remove());
    const p = $('menu').querySelector('p');
    if (p) p.textContent = '换啦换啦……';
  });
  plan.swaps.forEach(([a, b], n) =>
    later(DUMP.show + 300 + n * gap, () => {
      const el = box(),
        i = spot.indexOf(a),
        j = spot.indexOf(b);
      spot[i] = b;
      spot[j] = a;
      el[i]?.style.setProperty('--x', String(b));
      el[j]?.style.setProperty('--x', String(a));
      // 减少动态效果时不滑动，写明换了哪两只
      if (calm) {
        const p = $('menu').querySelector('p');
        if (p) p.textContent = `第 ${n + 1} 次：${DUMP_SPOT[a]} 和 ${DUMP_SPOT[b]} 对调`;
      }
      if (ac) tone(520 + n * 60, ac.currentTime, 0.08, 0.05, 'triangle');
    }),
  );
  later(DUMP.show + 300 + DUMP.swaps * gap + 200, () => dumpPick(seed));
}
export function dumpPick(seed: number) {
  const { end } = dumpPlan(seed);
  ask(
    '硬币在哪只里？',
    '挑一只咬下去',
    DUMP_SPOT.map((n, i) => ({
      k: 'dumpling',
      n: n + '这只',
      go: () => {
        if (i === end) {
          P.money += DUMP.coin;
          P.pend += DUMP.pend;
          note(`咬到硬币啦！财运到 +${DUMP.coin} 铜钱，多选一次强化`, 30);
          spark(P.x, P.y, 26, [GOLD, RED, '#fff'], 300);
          sfx('evo');
        } else {
          heal(DUMP.heal);
          dishAdd('dumpling');
          say('硬币让小年兽叼走啦', P.x, P.y - 74, '#ffd9a0', 17);
          note('没咬着硬币，饺子倒是真香', 26);
          sfx('level');
        }
      },
    })),
    { html: dumpHtml('手机点按钮，键盘按 1、2、3') },
  );
}
