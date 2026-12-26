// 求签：什么时候求、三支是哪三支、面板、抽中以后发生什么。数值和签文在 lot-data.ts
import { P, T, M, rn } from './state';
import { DF } from './data-world';
import { $, calm } from './dom';
import { note, say } from './stats';
import { ask, close } from './panel';
import { sfx } from './audio';
import { use } from './items';
import { hud } from './hud';
import { omenElites, omenGift, omenOn, omenXi } from './omen';
import { LOT, LOTS, LOT_RANK } from './lot-data';

// i 求过几次，k 正在管着的，end 管到几时，got 摆出来过的签，all 一局里抽中的，at 打赢年兽后下一次的时刻
type LotSt = { i: number; k: string; end: number; got: string[]; all: string[]; at: number };
export const lotSt = () => (P.lot ||= { i: 0, k: '', end: 0, got: [], all: [], at: 0 }) as LotSt;
const lotLv = () => Math.max(0, DF.indexOf(P.df));
export const lotOn = (k: string) => !!k && P.lot?.k === k && T < P.lot.end;
export const lotSp = () => (lotOn('wind') ? LOT.wind[lotLv()] : 1);
export const lotHit = () => (lotOn('mad') ? LOT.mad[lotLv()] : 1);
export const lotCd = () => (lotOn('damp') ? LOT.damp[lotLv()] : 1);
export const lotMore = () => (lotOn('calm') ? LOT.calm : 1);
// 暂停面板用：[图标, 名字, 还剩, 总长, 说明, 是不是坏事]
export function lotLeft(): [string, string, number, number, string, number] | null {
  const k = P.lot?.k;
  if (!lotOn(k) || k === 'empty') return null; // 没吃的那条由暂停面板统一写
  const o = LOTS[k];
  return [o.icon, o.n, P.lot.end - T, LOT.sec, o.d(lotLv()), +lotBad(k)];
}

export const lotBad = (k: string) => LOTS[k].r < 2;
export const lotCost = () => LOT.cost * Math.max(1, lotSt().i);
const lotSay = (k: string) => (LOTS[k].icon ? `${LOT.sec} 秒内，` : '') + LOTS[k].d(lotLv());
// 摆三支：一定有好有坏。摆出来过的先不再来，和抽了哪支无关，所以每日一局人人看到的一样
export function lotDraw(): string[] {
  const s = lotSt(),
    r = P.fr?.lot || rn.ev,
    bad = r() < LOT.bad[lotLv()] ? 2 : 1,
    pull = (isBad: boolean, n: number) => {
      const side = Object.keys(LOTS).filter(k => lotBad(k) === isBad && !omenOn(k)); // 噩梦里正管着的那件不重复
      let pool = side.filter(k => !s.got.includes(k));
      if (pool.length < n) {
        s.got = s.got.filter(k => lotBad(k) !== isBad);
        pool = side;
      }
      return Array.from({ length: n }, () => pool.splice((r() * pool.length) | 0, 1)[0]);
    },
    set = [...pull(true, bad), ...pull(false, 3 - bad)];
  s.got.push(...set);
  for (let i = 2; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [set[i], set[j]] = [set[j], set[i]];
  }
  return set;
}
// 抽定了：该来的来
export function lotGo(k: string) {
  const s = lotSt(),
    lv = lotLv();
  s.all.push(k);
  if (LOTS[k].icon) {
    s.k = k;
    s.end = T + LOT.sec;
  }
  if (k === 'empty') P.nofood = Math.max(P.nofood, s.end);
  if (k === 'elites') omenElites(LOT.elites[lv]);
  if (k === 'back') omenXi(LOT.back[lv]);
  if (k === 'gift') omenGift(LOT.gifts);
  if (k === 'feast') {
    P.hp = P.mhp;
    P.sh = Math.min(6, P.sh + LOT.shield);
  }
  if (k === 'pend') P.pend += LOT.pend;
  if (k === 'crowd') use('crowd');
  note(`${LOT_RANK[LOTS[k].r]}：${LOTS[k].n}`, 34); // 放最后，盖住召怪时自己的提示
  sfx(lotBad(k) ? 'gong' : 'evo');
}
export function lotTick() {
  if (P.tour) return; // 快速体验各段只看自己那一件
  const s = lotSt(),
    at = P.won ? (s.at ||= P.wonAt + LOT.after[0]) : LOT.at[s.i];
  if (at === undefined || T < at) return;
  s.i++;
  if (P.won) s.at = T + LOT.after[1];
  if (T >= at + LOT.late) return;
  const set = lotDraw(); // 到点就摆好，等别的面板时也不会变
  P.q.push(() => lotAsk(set));
}

const WHICH = ['左边', '中间', '右边'];
const slip = (k: string, cls = '') => {
  const o = LOTS[k];
  return `<div class="lot ${lotBad(k) ? 'bad' : 'good'} ${cls}"><b>${LOT_RANK[o.r]}</b><p><span>${o.p[0]}</span><span>${o.p[1]}</span></p>${cls ? '' : `<i>${o.n}</i>`}</div>`;
};
export function lotAsk(set: string[]) {
  if (!P.lab) M.seen.hap_lot = 1;
  sfx('paper');
  ask(
    '求签',
    '三支里有好有坏，抽一支，今晚就听它的',
    set.map((_, i) => ({ k: 'lotStick', n: WHICH[i], cls: 'lotpick', go: () => lotShow(set, i, false) })),
  );
}
// again：已经花钱换过了，只能认
function lotShow(set: string[], i: number, again: boolean) {
  const k = set[i],
    o = LOTS[k],
    cost = lotCost(),
    can = !again && P.money >= cost,
    rest = set.filter((_, j) => j !== i),
    done = () => {
      close();
      lotGo(k);
      // 没抽的两支也让人知道，差一点才有意思
      if (can) say(`另外两支是${rest.map(q => LOT_RANK[LOTS[q].r]).join('、')}`, P.x, P.y - 78, '#ffe9a8', 17);
    };
  ask(o.n, lotSay(k), [], {
    html: `<div class="lots ${calm ? 'calm' : ''}">${slip(k, 'big')}</div>${can ? '' : `<div class="lots rest"><small>另外两支</small>${rest.map(q => slip(q)).join('')}</div>`}`,
    acts: [
      [lotBad(k) ? '认了' : '收下', done],
      ...(can
        ? [
            [
              `换一支（${cost} 铜钱）`,
              () => {
                P.money -= cost;
                hud();
                lotSwap(set, i);
              },
              1,
            ],
          ]
        : []),
    ],
    info: !again && !can ? [['换一支', `要 ${cost} 铜钱，手里不够`]] : [],
  });
  lotHold();
  sfx(lotBad(k) ? 'gong' : 'evo');
}
function lotSwap(set: string[], old: number) {
  ask(
    '换一支',
    '这回抽到什么就是什么',
    [0, 1, 2]
      .filter(i => i !== old)
      .map(i => ({ k: 'lotStick', n: WHICH[i], cls: 'lotpick', go: () => lotShow(set, i, true) })),
  );
  sfx('paper');
}
// 刚翻开那一下别让连点的人按到按钮
function lotHold() {
  $('panel').classList.add('hold');
  setTimeout(() => $('panel').classList.remove('hold'), 450);
}
