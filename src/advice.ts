// “推荐”标记：给升级、起手武器、神明、春联的每个选项打分，最高的标出来。分数来自自动高手几百局的对照（tools/bot.js 是同一套，check-guide.js 盯着两边一致）
import { P, T, M } from './state';
import { WP } from './data-gear';
import { savePart } from './save';
import { $ } from './dom';

export const tipOn = () => M.tip !== 'off';
// 起手和补新武器看重哪件；宝物看重哪件；身手和小属性
const ADW = {
    lantern: 86,
    ironI: 94,
    thunder: 95,
    cracker: 80,
    scissors: 92,
    firework: 96,
    skewer: 90,
    gong: 74,
    censer: 74,
  },
  ADP = { dump: 83, bowl: 102, fu: 81, clock: 80, gourd: 72, lock: 65, rope: 67, wind: 46, shoes: 39 };
function adUp(k: string, a: any): number {
  const w = P.wp,
    l = w[k] || 0,
    free = 6 - Object.keys(P.ps).length;
  if (a.evo) return k === 'monkey' ? 126 : k === 'fuse' ? 110 : 120;
  if (k in ADW) {
    if (!l) {
      const n = Object.keys(w).length;
      return ADW[k] + (!n ? 0 : n === 1 ? 8 : n === 2 ? 2 : -3) + (P.ps[WP[k].pair] ? 4 : 0);
    }
    return 76 + (ADW[k] - 70) * 0.58 + l * 2 + (l === 5 ? 8 : 0) + (l === 2 && /触发/.test(a.hint || '') ? 7 : 0);
  }
  if (k in ADP) {
    let v = ADP[k],
      want = 0;
    // 哪件武器还缺搭档，搭档就值钱；格子要给它们留着
    for (const n in w)
      if (!P.evo[n] && !P.ps[WP[n].pair]) {
        want++;
        if (WP[n].pair === k) return Math.max(v, 76 + w[n] * 3 + (w[n] === 6 ? 21 : 0));
      }
    if (k === 'bowl') v = T < 330 ? 104 : T < 500 ? 81 : 35;
    if (k === 'dump' && P.hp < P.mhp * 0.6) v += 17;
    if (!P.ps[k] && free <= want + (P.ps.bowl ? 0 : 1) + (P.ps.dump ? 0 : 1) && k !== 'bowl' && k !== 'dump') v -= 65;
    return v;
  }
  return (
    {
      multi: 107,
      chain: 99,
      leech: T > 240 ? 94 : 76,
      ram: P.sk.ram ? 48 : 71,
      ramst: 52,
      roll2: P.sk.roll2 ? 43 : 67,
      rollcd: 54,
      root: 55,
      daze: 72,
      atk: 66,
      hp: P.hp < P.mhp * 0.6 ? 86 : 57,
      arm: 59,
      crit: 62,
      luck: 60,
      small: 33,
      big: T < 420 ? 71 : 42,
      kb: 48,
      spd: 40,
      dumpling: P.hp < P.mhp ? 99 : 0,
      packet: 10,
    }[k] ?? 55
  );
}
function adCouplet(k: string, tag: string): number {
  const tab = {
    u_run: 65,
    u_kill: T < 230 ? 76 : 94,
    u_coin: 54,
    u_hurt: 14,
    u_time: 49,
    u_roll: 39,
    l_coin: T < 450 ? 98 : 62,
    l_bolt: 71,
    l_fire: 63,
    l_gong: 68,
    l_heal: 62,
    l_snow: 46,
    twice: 105,
    easy: 64,
    more: 55,
    five: 51,
    fresh: 23,
  };
  const id = k.slice(3),
    kind = id.startsWith('u_') ? 'u' : id.startsWith('l_') ? 'l' : 'b',
    old = P.cp[kind],
    v = tab[id] ?? 0;
  if (!old) return v;
  return tag.includes('→') ? v * 0.42 : v - (tab[kind === 'b' ? old : kind + '_' + old] ?? 0);
}
function adGod(k: string): number {
  const hurt = 1 - P.hp / P.mhp,
    late = T >= 590;
  return (
    {
      mazu: P.rev ? 90 : 105,
      fulushou: 103,
      yanwang: P.gk?.yanwang >= 2 ? 0 : 85,
      zuzong: late ? 74 : 93,
      caishen: T < 270 ? 91 : 65,
      guanyin: 45 + 65 * hurt,
      laotian: late ? 97 : 75,
      erlang: late ? 99 : 79,
      shengshang: late ? 95 : 77,
      longwang: 74 + 21 * hurt,
      laojun: T < 210 ? 81 : 42,
      mengpo: 67,
      nezha: 54,
      huang: 63,
      wukong: 68,
      leigong: 69,
      yuelao: late ? 82 : 58,
      menshen: 52,
      tudi: 43,
    }[k] ?? 40
  );
}
export const TIP_REROLL = -2; // 三张都一般，推荐换一批
// 面板标题对应的推荐：选项下标；-1 是没有
export function adviceOf(title: string, opts: any[]): number {
  if (!tipOn() || opts.length < 2) return -1;
  const up = title === '升级了',
    rate =
      up || title === '选起手武器'
        ? a => adUp(a.k, a)
        : title === '请神明'
          ? a => adGod(a.k)
          : title === '捡到红纸'
            ? a => adCouplet(a.k, a.tag || '')
            : null;
  if (!rate) return -1;
  const v = opts.map(rate),
    best = Math.max(...v);
  if (up && P.rr > 0 && best < (T < 170 ? 79 : T < 390 ? 68 : 55)) return TIP_REROLL;
  if (title === '捡到红纸' && best <= 0) return -1; // 都不如门上现在的
  return v.indexOf(best);
}
export const tipHtml = () =>
  `<div class="pz-qual"><span>推荐标记</span><div class="seg">${[
    ['', '显示'],
    ['off', '关掉'],
  ]
    .map(
      ([k, n]) =>
        `<button type="button" data-tip="${k}" class="${(k === 'off') === !tipOn() ? 'on' : ''}">${n}</button>`,
    )
    .join('')}</div></div>`;
export function tipSet(k: string) {
  M.tip = k === 'off' ? 'off' : '';
  savePart('tip');
  for (const b of document.querySelectorAll('[data-tip]') as any)
    b.classList.toggle('on', (b.dataset.tip === 'off') === !tipOn());
}
$('menu').addEventListener('click', e => {
  const d = (e as any)?.target?.closest?.('button')?.dataset;
  if (d?.tip !== undefined) tipSet(d.tip);
});
